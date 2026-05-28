/* ============================================================
   SmartSite Pro — Backend Server
   Node.js + Express + Socket.IO 即時協作伺服器
   ============================================================ */

const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const path       = require('path');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// ─── 靜態檔案 ───────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// ─── 伺服器端狀態 ────────────────────────────────────────────
const COLS = 8, ROWS = 6;
const T = { FREE:'free', WORK:'work', EXIT:'exit', CORR:'corridor' };

function makeDefaultLayout() {
  const g = Array.from({ length: ROWS }, () => Array(COLS).fill(T.FREE));
  for (let c = 0; c < COLS; c++)
    g[ROWS - 1][c] = (c === 0 || c === COLS - 1) ? T.EXIT : T.WORK;
  for (let r = 0; r < ROWS - 1; r++) {
    g[r][0]       = T.CORR;
    g[r][COLS - 1] = T.CORR;
  }
  return g;
}

function getInitialInventory(room) {
  const inv = { steel: 2, concrete: 2, formwork: 2, pipe: 2 };
  if (room && room.customMaterials) {
    room.customMaterials.forEach(m => inv[m.id] = 2);
  }
  return inv;
}

// 房間狀態 Map：roomId → RoomState
const rooms = new Map();

function getRoomState(roomId) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, {
      id: roomId,
      name: `工地 ${roomId.slice(0, 6)}`,
      cellTypes: makeDefaultLayout(),
      cells: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
      inventory: (typeof room !== "undefined" ? getInitialInventory(room) : getInitialInventory(null)),
      simMode: 'layout',
      history: [],
      customMaterials: [], // 操作歷史 (最近50筆)
      users: new Map(),     // socketId → UserInfo
      createdAt: Date.now(),
      gantt: {
        phases: [
          { name: '現場調查 & BIM 建置', color: '#3d8bff' },
          { name: '基礎工程',             color: '#8b5cf6' },
          { name: '結構工程',             color: '#ff6b35' },
          { name: '機電工程',             color: '#ffc947' },
          { name: '裝修工程',           color: '#00d68f' },
        ],
        before: [[0,2],[1,4],[4,3],[6,3],[8,4]],
        after:  [[0,2],[1,3],[3,3],[5,2],[7,3]]
      }
    });
  }
  return rooms.get(roomId);
}

function getRoomUsers(roomId) {
  const room = rooms.get(roomId);
  if (!room) return [];
  return Array.from(room.users.values());
}

function sanitizeRoomForClient(room) {
  return {
    id:        room.id,
    name:      room.name,
    cellTypes: room.cellTypes,
    cells:     room.cells,
    inventory: room.inventory,
    simMode:   room.simMode,
    history: room.history.slice(-20),
    customMaterials: room.customMaterials,
    users:     Array.from(room.users.values()),
    gantt:     room.gantt
  };
}

// ─── 顏色分配 ─────────────────────────────────────────────────
const USER_COLORS = [
  '#00b4ff', '#ff6b35', '#00d68f', '#ffc947',
  '#8b5cf6', '#ff4757', '#2ed573', '#ff6b81',
  '#1e90ff', '#ff7f50', '#7bed9f', '#eccc68'
];
const colorUsage = new Map(); // roomId → Set of used color indices

function assignColor(roomId) {
  if (!colorUsage.has(roomId)) colorUsage.set(roomId, new Set());
  const used = colorUsage.get(roomId);
  for (let i = 0; i < USER_COLORS.length; i++) {
    if (!used.has(i)) { used.add(i); return { idx: i, hex: USER_COLORS[i] }; }
  }
  const idx = Math.floor(Math.random() * USER_COLORS.length);
  return { idx, hex: USER_COLORS[idx] };
}

function releaseColor(roomId, idx) {
  colorUsage.get(roomId)?.delete(idx);
}

// ─── REST API ─────────────────────────────────────────────────
// 取得所有現有房間列表
app.get('/api/rooms', (req, res) => {
  const list = [];
  rooms.forEach((room, id) => {
    list.push({
      id,
      name:       room.name,
      userCount:  room.users.size,
      simMode:    room.simMode,
      createdAt:  room.createdAt
    });
  });
  res.json(list.sort((a, b) => b.createdAt - a.createdAt));
});

// 取得特定房間完整狀態
app.get('/api/rooms/:id', (req, res) => {
  const room = rooms.get(req.params.id);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json(sanitizeRoomForClient(room));
});

// 重置特定房間
app.post('/api/rooms/:id/reset', (req, res) => {
  const room = rooms.get(req.params.id);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  room.cellTypes = makeDefaultLayout();
  room.cells     = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  room.inventory = (typeof room !== "undefined" ? getInitialInventory(room) : getInitialInventory(null));
  room.simMode   = 'layout';
  room.history   = [];
  io.to(req.params.id).emit('room:state', sanitizeRoomForClient(room));
  io.to(req.params.id).emit('room:notification', {
    type: 'warning',
    msg:  '管理員已重置房間狀態'
  });
  res.json({ ok: true });
});

// ─── Socket.IO ────────────────────────────────────────────────
io.on('connection', (socket) => {
  let currentRoomId = null;
  let currentUser   = null;

  // 【加入房間】
  socket.on('room:join', ({ roomId, nickname }) => {
    // 離開舊房間
    if (currentRoomId) leaveRoom();

    currentRoomId = roomId || generateRoomId();
    const room = getRoomState(currentRoomId);

    // 建立使用者資訊
    const color = assignColor(currentRoomId);
    currentUser = {
      id:         socket.id,
      nickname:   nickname || `訪客${Math.floor(Math.random() * 999)}`,
      color:      color.hex,
      colorIdx:   color.idx,
      cursor:     { r: -1, c: -1 },
      joinedAt:   Date.now(),
      isOnline:   true
    };

    room.users.set(socket.id, currentUser);
    socket.join(currentRoomId);

    // 推送完整狀態給新加入者
    socket.emit('room:joined', {
      roomId:   currentRoomId,
      roomName: room.name,
      self:     currentUser,
      state:    sanitizeRoomForClient(room)
    });

    // 通知其他人有人加入
    socket.to(currentRoomId).emit('room:user_joined', {
      user: currentUser,
      users: getRoomUsers(currentRoomId)
    });
    socket.to(currentRoomId).emit('room:notification', {
      type: 'join',
      msg:  `${currentUser.nickname} 加入了工地`
    });

    console.log(`[${new Date().toLocaleTimeString()}] ${currentUser.nickname} 加入房間 ${currentRoomId} (共 ${room.users.size} 人)`);
  });

  // 【格子類型更新 (Layout 模式)】
  socket.on('cell:paint', ({ r, c, ctype }) => {
    if (!currentRoomId) return;
    const room = getRoomState(currentRoomId);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
    room.cellTypes[r][c] = ctype;
    // 清除材料（如果有）
    if (room.cells[r][c]) {
      room.inventory[room.cells[r][c]]++;
      room.cells[r][c] = null;
    }
    pushHistory(room, 'paint', { r, c, ctype, by: currentUser?.nickname });
    socket.to(currentRoomId).emit('cell:painted', { r, c, ctype, by: socket.id });
    broadcastInventory(room, currentRoomId);
  });

  // 【放置材料 (Place 模式)】
  socket.on('cell:place', ({ r, c, matType }) => {
    if (!currentRoomId) return;
    const room = getRoomState(currentRoomId);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
    if (room.cellTypes[r][c] !== T.FREE) return;
    if (room.cells[r][c]) return;
    if (room.inventory[matType] <= 0) return;
    room.cells[r][c] = matType;
    room.inventory[matType]--;
    pushHistory(room, 'place', { r, c, matType, by: currentUser?.nickname });
    io.to(currentRoomId).emit('cell:placed', { r, c, matType, by: socket.id });
    broadcastInventory(room, currentRoomId);
  });

  // 【移除材料】
  socket.on('cell:remove', ({ r, c }) => {
    if (!currentRoomId) return;
    const room = getRoomState(currentRoomId);
    if (!room.cells[r][c]) return;
    const matType = room.cells[r][c];
    room.cells[r][c] = null;
    room.inventory[matType]++;
    pushHistory(room, 'remove', { r, c, matType, by: currentUser?.nickname });
    io.to(currentRoomId).emit('cell:removed', { r, c, by: socket.id });
    broadcastInventory(room, currentRoomId);
  });


  // 【新增自定義材料】
  socket.on('sim:add_material', (mat) => {
    if (!currentRoomId) return;
    const room = getRoomState(currentRoomId);
    if (!room.customMaterials) room.customMaterials = [];
    room.customMaterials.push(mat);
    room.inventory[mat.id] = 2; // Default 2 pieces
    
    pushHistory(room, 'add_material', { mat, by: currentUser?.nickname });
    io.to(currentRoomId).emit('room:material_added', { mat, by: socket.id });
    io.to(currentRoomId).emit('inventory:update', room.inventory);
    
    socket.to(currentRoomId).emit('room:notification', {
      type: 'success',
      msg: `${currentUser?.nickname || '某人'} 新增了材料：${mat.name}`
    });
  });

  // 【更新甘特圖】
  socket.on('gantt:update', (data) => {
    if (!currentRoomId) return;
    const room = getRoomState(currentRoomId);
    room.gantt = { phases: data.phases, before: data.before, after: data.after };
    pushHistory(room, 'gantt_update', { by: currentUser?.nickname });
    socket.to(currentRoomId).emit('gantt:updated', room.gantt);
  });

  // 【切換模式】
  socket.on('mode:change', ({ mode }) => {
    if (!currentRoomId) return;
    const room = getRoomState(currentRoomId);
    if (mode === 'place') {
      // 重置材料
      room.cells     = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
      room.inventory = (typeof room !== "undefined" ? getInitialInventory(room) : getInitialInventory(null));
    }
    room.simMode = mode;
    io.to(currentRoomId).emit('mode:changed', { mode, by: socket.id, cells: room.cells, inventory: room.inventory });
    socket.to(currentRoomId).emit('room:notification', {
      type: 'info',
      msg:  `${currentUser?.nickname || '某人'} 切換至${mode === 'layout' ? '佈局設定' : '材料放置'}模式`
    });
  });

  // 【AI 自動最佳化】
  socket.on('sim:auto_optimize', ({ plan }) => {
    if (!currentRoomId) return;
    const room = getRoomState(currentRoomId);
    // 重置後套用計畫
    room.cells     = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    room.inventory = (typeof room !== "undefined" ? getInitialInventory(room) : getInitialInventory(null));
    plan.forEach(({ r, c, matType }) => {
      if (room.inventory[matType] > 0 && room.cellTypes[r][c] === T.FREE && !room.cells[r][c]) {
        room.cells[r][c] = matType;
        room.inventory[matType]--;
      }
    });
    pushHistory(room, 'auto_optimize', { by: currentUser?.nickname });
    io.to(currentRoomId).emit('sim:optimized', {
      cells: room.cells, inventory: room.inventory, by: socket.id
    });
    socket.to(currentRoomId).emit('room:notification', {
      type: 'success',
      msg:  `${currentUser?.nickname || '某人'} 執行了 AI 自動最佳化！`
    });
  });

  // 【重置模擬器】
  socket.on('sim:reset', () => {
    if (!currentRoomId) return;
    const room = getRoomState(currentRoomId);
    room.cells     = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    room.inventory = (typeof room !== "undefined" ? getInitialInventory(room) : getInitialInventory(null));
    pushHistory(room, 'reset', { by: currentUser?.nickname });
    io.to(currentRoomId).emit('sim:resetted', { cells: room.cells, inventory: room.inventory, by: socket.id });
    socket.to(currentRoomId).emit('room:notification', {
      type: 'warning',
      msg:  `${currentUser?.nickname || '某人'} 重置了模擬器`
    });
  });

  // 【游標位置更新】
  socket.on('cursor:move', ({ r, c }) => {
    if (!currentRoomId || !currentUser) return;
    currentUser.cursor = { r, c };
    socket.to(currentRoomId).emit('cursor:moved', {
      userId: socket.id,
      color:  currentUser.color,
      nickname: currentUser.nickname,
      r, c
    });
  });

  // 【聊天訊息】
  socket.on('chat:send', ({ msg }) => {
    if (!currentRoomId || !currentUser) return;
    const trimmed = (msg || '').trim().slice(0, 200);
    if (!trimmed) return;
    io.to(currentRoomId).emit('chat:message', {
      userId:   socket.id,
      nickname: currentUser.nickname,
      color:    currentUser.color,
      msg:      trimmed,
      ts:       Date.now()
    });
  });

  // 【改名】
  socket.on('user:rename', ({ nickname }) => {
    if (!currentUser) return;
    const old = currentUser.nickname;
    currentUser.nickname = (nickname || '').trim().slice(0, 20) || old;
    if (currentRoomId) {
      io.to(currentRoomId).emit('room:users_update', getRoomUsers(currentRoomId));
      socket.to(currentRoomId).emit('room:notification', {
        type: 'info',
        msg:  `${old} 改名為 ${currentUser.nickname}`
      });
    }
  });

  // 【斷線】
  socket.on('disconnect', leaveRoom);

  function leaveRoom() {
    if (!currentRoomId || !currentUser) return;
    const room = rooms.get(currentRoomId);
    if (room) {
      releaseColor(currentRoomId, currentUser.colorIdx);
      room.users.delete(socket.id);
      socket.to(currentRoomId).emit('room:user_left', {
        userId: socket.id,
        users:  getRoomUsers(currentRoomId)
      });
      socket.to(currentRoomId).emit('room:notification', {
        type: 'leave',
        msg:  `${currentUser.nickname} 離開了工地`
      });
      console.log(`[${new Date().toLocaleTimeString()}] ${currentUser.nickname} 離開房間 ${currentRoomId} (剩 ${room.users.size} 人)`);
      // 若房間空了且超過1小時，清理記憶體
      if (room.users.size === 0) {
        setTimeout(() => {
          const r = rooms.get(currentRoomId);
          if (r && r.users.size === 0) {
            rooms.delete(currentRoomId);
            colorUsage.delete(currentRoomId);
            console.log(`[GC] 清理空房間 ${currentRoomId}`);
          }
        }, 3600_000);
      }
    }
    currentRoomId = null;
    currentUser   = null;
  }
});

// ─── 工具函式 ──────────────────────────────────────────────────
function generateRoomId() {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

function pushHistory(room, type, data) {
  room.history.push({ type, data, ts: Date.now() });
  if (room.history.length > 50) room.history.shift();
}

function broadcastInventory(room, roomId) {
  io.to(roomId).emit('inventory:update', room.inventory);
}

// ─── 啟動 ──────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n🏗️  SmartSite Pro 協作伺服器啟動`);
  console.log(`📡  http://localhost:${PORT}`);
  console.log(`🔌  Socket.IO 即時協作已啟用\n`);
});
