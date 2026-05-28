/* ============================================================
   SmartSite Pro — Client-Side Collaboration (collab.js)
   Socket.IO 即時協作前端控制器
   注意：此腳本依賴 script.js 中的模擬器已初始化完畢
   ============================================================ */

(function () {
  'use strict';

  /* ── 常數 ─────────────────────────────────────────────────── */
  const COLLAB_ENABLED = typeof io !== 'undefined';
  if (!COLLAB_ENABLED) {
    console.warn('[Collab] Socket.IO 未載入，協作功能停用');
    document.getElementById('collabOverlay')?.remove();
    return;
  }

  const MAT_LABEL = { steel:'鋼筋', concrete:'混凝土', formwork:'模板', pipe:'管線' };
  const ACTION_LABEL = {
    paint: '繪製格子',
    place: '放置材料',
    remove: '移除材料',
    mode_change: '切換模式',
    auto_optimize: 'AI 自動最佳化',
    reset: '重置模擬器'
  };
  const HISTORY_COLOR = {
    paint: '#3d8bff',
    place: '#00d68f',
    remove: '#ff4757',
    mode_change: '#ffc947',
    auto_optimize: '#8b5cf6',
    reset: '#ff6b35'
  };
  const TOAST_ICON = {
    join: '🟢', leave: '🔴', success: '✅', info: 'ℹ️', warning: '⚠️', error: '❌'
  };

  /* ── 狀態 ─────────────────────────────────────────────────── */
  let socket = null;
  let selfInfo = null;
  let currentRoomId = null;
  let currentRoomName = null;
  let onlineUsers = [];         // 房間內所有使用者
  let chatMsgCount = 0;
  const remoteCursors = new Map(); // socketId → { r, c, el }

  /* ── 入口覆蓋層 UI ─────────────────────────────────────────── */
  const overlay    = document.getElementById('collabOverlay');
  const coNick     = document.getElementById('coNickname');
  const coOptNew   = document.getElementById('coOptNew');
  const coOptJoin  = document.getElementById('coOptJoin');
  const coRoomCode = document.getElementById('coRoomCode');
  const coJoinBtn  = document.getElementById('coJoinBtn');

  let joinMode = 'new'; // 'new' | 'join'

  function selectJoinMode(mode) {
    joinMode = mode;
    coOptNew.classList.toggle('selected',  mode === 'new');
    coOptJoin.classList.toggle('selected', mode === 'join');
  }
  selectJoinMode('new'); // 預設建立新房間

  coOptNew.addEventListener('click',  () => selectJoinMode('new'));
  coOptJoin.addEventListener('click', () => selectJoinMode('join'));

  // 按下「進入工地」
  coJoinBtn.addEventListener('click', () => {
    const nickname = coNick.value.trim() || `訪客${Math.floor(Math.random()*999)}`;
    const roomId   = joinMode === 'join'
      ? (coRoomCode.value.trim().toUpperCase() || null)
      : null;
    initSocket(nickname, roomId);
  });

  // Enter 鍵快速進入
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && overlay && !overlay.classList.contains('hidden')) {
      coJoinBtn.click();
    }
  });

  // 從 URL 參數自動帶入房間代碼
  (function () {
    const params = new URLSearchParams(window.location.search);
    const room   = params.get('room');
    if (room) {
      selectJoinMode('join');
      coRoomCode.value = room;
    }
  })();

  /* ── Socket.IO 初始化 ──────────────────────────────────────── */
  function initSocket(nickname, roomId) {
    socket = io();

    socket.on('connect', () => {
      console.log('[Collab] 已連線，socket.id =', socket.id);
      socket.emit('room:join', { roomId, nickname });
    });

    socket.on('disconnect', () => {
      showToast('與伺服器斷線，嘗試重新連線…', 'warning');
      updateNavCollab([]);
      updateCollabBar([]);
    });

    /* ── 房間事件 ────────────────────────────────────────────── */
    socket.on('room:joined', ({ roomId: rid, roomName, self, state }) => {
      selfInfo        = self;
      currentRoomId   = rid;
      currentRoomName = roomName;

      // 從服務端同步完整狀態（格子類型、材料）
      syncStateFromServer(state);

      // 關閉覆蓋層
      overlay.classList.add('hidden');
      overlay.style.display = 'none';

      // 更新 UI
      updateCollabBar(state.users);
      updateNavCollab(state.users);
      updateHistoryDrawer(state.history);
      showChatPanel();

      showToast(`✅ 進入房間 ${currentRoomId}`, 'success');
      // 更新 URL 讓他人可以複製
      updateUrlRoomParam(rid);
    });

    socket.on('room:user_joined', ({ users }) => {
      onlineUsers = users;
      updateCollabBar(users);
      updateNavCollab(users);
    });

    socket.on('room:user_left', ({ userId, users }) => {
      onlineUsers = users;
      updateCollabBar(users);
      updateNavCollab(users);
      // 移除其游標
      removeRemoteCursor(userId);
    });

    socket.on('room:notification', ({ type, msg }) => {
      showToast(msg, type);
      appendSystemMsg(msg);
    });

    socket.on('room:users_update', (users) => {
      onlineUsers = users;
      updateCollabBar(users);
      updateNavCollab(users);
    });

    socket.on('room:state', (state) => {
      syncStateFromServer(state);
      updateCollabBar(state.users);
    });

    /* ── 格子操作事件（來自其他人）────────────────────────────── */
    socket.on('cell:painted', ({ r, c, ctype }) => {
      // 更新本地 cellTypes 狀態並重繪該格
      if (window.__simState) {
        window.__simState.cellTypes[r][c] = ctype;
        window.__simState.rebuildGridCell(r, c, 'remote');
      }
      addHistoryItem('paint', `繪製 [${r},${c}] → ${ctype}`, HISTORY_COLOR.paint);
    });

    socket.on('cell:placed', ({ r, c, matType, by }) => {
      if (window.__simState) {
        window.__simState.cells[r][c] = matType;
        window.__simState.syncInventoryFromServer(window.__simState.inventory);
        window.__simState.renderChip(r, c);
        window.__simState.updateScores();
      }
      addHistoryItem('place', `放置 ${MAT_LABEL[matType]} 至 [${r},${c}]`, HISTORY_COLOR.place);
    });

    socket.on('cell:removed', ({ r, c }) => {
      if (window.__simState) {
        window.__simState.cells[r][c] = null;
        window.__simState.renderChip(r, c);
        window.__simState.updateScores();
      }
      addHistoryItem('remove', `移除 [${r},${c}] 的材料`, HISTORY_COLOR.remove);
    });

    socket.on('mode:changed', ({ mode, cells, inventory }) => {
      if (window.__simState) {
        window.__simState.cells = cells;
        window.__simState.inventory = inventory;
        window.__simState.setModeExternal(mode);
      }
      addHistoryItem('mode_change', `切換至${mode === 'layout' ? '佈局設定' : '材料放置'}模式`, HISTORY_COLOR.mode_change);
    });

    socket.on('sim:optimized', ({ cells, inventory }) => {
      if (window.__simState) {
        window.__simState.cells = cells;
        window.__simState.inventory = inventory;
        window.__simState.buildGrid();
        window.__simState.updateCounters();
        window.__simState.updateScores();
      }
      addHistoryItem('auto_optimize', 'AI 自動最佳化執行完畢', HISTORY_COLOR.auto_optimize);
    });

    socket.on('sim:resetted', ({ cells, inventory }) => {
      if (window.__simState) {
        window.__simState.cells = cells;
        window.__simState.inventory = inventory;
        window.__simState.buildGrid();
        window.__simState.updateCounters();
        window.__simState.updateScores();
      }
      addHistoryItem('reset', '模擬器已重置', HISTORY_COLOR.reset);
    });

    
    socket.on('room:material_added', ({ mat, by }) => {
      if (window.__simState) {
        window.__simState.addCustomMaterial(mat);
      }
      addHistoryItem('add_material', `新增材料：${mat.name}`, '#ffc947');
    });
    socket.on('inventory:update', (inventory) => {
      if (window.__simState) {
        window.__simState.inventory = inventory;
        window.__simState.updateCounters();
      }
    });
    
    socket.on('gantt:updated', ({ phases, before, after }) => {
      if (window.__ganttState) {
        window.__ganttState.update(phases, before, after);
      }
      addHistoryItem('gantt', `排程與工期已更新`, '#00b4ff');
    });

    /* ── 游標事件 ────────────────────────────────────────────── */
    socket.on('cursor:moved', ({ userId, color, nickname, r, c }) => {
      updateRemoteCursor(userId, color, nickname, r, c);
    });

    /* ── 聊天事件 ────────────────────────────────────────────── */
    socket.on('chat:message', ({ userId, nickname, color, msg, ts }) => {
      appendChatMsg(userId, nickname, color, msg, ts, userId === socket?.id);
    });
  }

  /* ── 同步伺服器狀態到前端模擬器 ─────────────────────────────── */
  function syncStateFromServer(state) {
    if (!window.__simState) return;
    window.__simState.cellTypes  = state.cellTypes.map(row => [...row]);
    window.__simState.cells      = state.cells.map(row => [...row]);
    window.__simState.inventory  = { ...state.inventory };
    
      window.__simState.inventory  = { ...state.inventory };
      if (state.customMaterials) {
        state.customMaterials.forEach(mat => window.__simState.addCustomMaterial(mat));
      }
      window.__simState.setModeExternal(state.simMode);
      
      if (state.gantt && window.__ganttState) {
        window.__ganttState.update(state.gantt.phases, state.gantt.before, state.gantt.after);
      }
    // 更新歷史記錄
    if (state.history?.length) {
      state.history.forEach(h => {
        const label = buildHistoryLabel(h);
        addHistoryItem(h.type, label, HISTORY_COLOR[h.type] || '#888');
      });
    }
  }

  function buildHistoryLabel(h) {
    const by = h.data?.by ? `[${h.data.by}] ` : '';
    switch (h.type) {
      case 'paint':         return `${by}繪製 [${h.data.r},${h.data.c}] → ${h.data.ctype}`;
      case 'place':         return `${by}放置 ${MAT_LABEL[h.data.matType] || h.data.matType} 至 [${h.data.r},${h.data.c}]`;
      case 'remove':        return `${by}移除 [${h.data.r},${h.data.c}] 的材料`;
      case 'auto_optimize': return `${by}執行 AI 自動最佳化`;
      case 'reset':         return `${by}重置模擬器`;
      default: return `${by}${ACTION_LABEL[h.type] || h.type}`;
    }
  }

  /* ── UI 更新：協作狀態列 ─────────────────────────────────────── */
  function updateCollabBar(users) {
    onlineUsers = users || [];
    const nameEl    = document.getElementById('cbRoomName');
    const countEl   = document.getElementById('cbOnline');
    const usersEl   = document.getElementById('cbUsers');
    if (nameEl)  nameEl.textContent  = currentRoomId ? `#${currentRoomId}` : '未連線';
    if (countEl) countEl.textContent = onlineUsers.length;
    if (usersEl) {
      usersEl.innerHTML = onlineUsers.slice(0, 8).map(u => {
        const initials = (u.nickname || '?').slice(0, 2);
        return `<div class="cb-avatar" style="background:${u.color}" title="${u.nickname}">${initials}</div>`;
      }).join('');
      if (onlineUsers.length > 8) {
        usersEl.innerHTML += `<div class="cb-avatar" style="background:#444">+${onlineUsers.length-8}</div>`;
      }
    }
  }

  /* ── UI 更新：Navbar 協作資訊 ───────────────────────────────── */
  function updateNavCollab(users) {
    const el = document.getElementById('navCollab');
    if (!el) return;
    el.style.display = currentRoomId ? 'flex' : 'none';
    const room  = document.getElementById('ncRoom');
    const count = document.getElementById('ncCount');
    if (room)  room.textContent  = currentRoomId ? `#${currentRoomId}` : '--';
    if (count) count.textContent = (users || []).length;
  }

  /* ── 邀請分享 ────────────────────────────────────────────────── */
  function copyInviteLink() {
    if (!currentRoomId) return;
    const url = `${location.origin}${location.pathname}?room=${currentRoomId}`;
    navigator.clipboard.writeText(url).then(() => {
      showToast(`🔗 邀請連結已複製！分享給隊友一起協作`, 'success');
    });
  }

  document.getElementById('ncShareBtn')?.addEventListener('click', copyInviteLink);
  document.getElementById('cbShareBtn')?.addEventListener('click', copyInviteLink);

  /* ── 操作記錄側欄 ────────────────────────────────────────────── */
  const historyDrawer   = document.getElementById('historyDrawer');
  const historyBackdrop = document.getElementById('historyBackdrop');
  const hdList          = document.getElementById('hdList');
  const hdCloseBtn      = document.getElementById('hdCloseBtn');
  const cbHistoryBtn    = document.getElementById('cbHistoryBtn');

  function openHistoryDrawer() {
    historyDrawer?.classList.add('open');
    historyBackdrop?.classList.add('open');
  }
  function closeHistoryDrawer() {
    historyDrawer?.classList.remove('open');
    historyBackdrop?.classList.remove('open');
  }
  cbHistoryBtn?.addEventListener('click', openHistoryDrawer);
  hdCloseBtn?.addEventListener('click', closeHistoryDrawer);
  historyBackdrop?.addEventListener('click', closeHistoryDrawer);

  function addHistoryItem(type, text, color) {
    if (!hdList) return;
    const empty = hdList.querySelector('.hd-empty');
    if (empty) empty.remove();
    const item = document.createElement('div');
    item.className = 'hd-item';
    const time = new Date().toLocaleTimeString('zh-TW', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
    item.innerHTML = `
      <div class="hd-dot" style="background:${color || '#888'}"></div>
      <div class="hd-content">
        <div class="hd-action">${text}</div>
        <div class="hd-time">${time}</div>
      </div>`;
    hdList.prepend(item);
    // 最多保留 60 筆
    const items = hdList.querySelectorAll('.hd-item');
    if (items.length > 60) items[items.length - 1].remove();
  }

  function updateHistoryDrawer(history) {
    if (!hdList || !history?.length) {
      if (hdList) hdList.innerHTML = '<div class="hd-empty">尚無操作記錄</div>';
      return;
    }
    hdList.innerHTML = '';
    [...history].reverse().forEach(h => {
      addHistoryItem(h.type, buildHistoryLabel(h), HISTORY_COLOR[h.type] || '#888');
    });
  }

  /* ── 聊天室 ──────────────────────────────────────────────────── */
  const chatMessages = document.getElementById('chatMessages');
  const chatInput    = document.getElementById('chatInput');
  const chatSendBtn  = document.getElementById('chatSendBtn');
  const chatCount    = document.getElementById('chatCount');
  const chatPanel    = document.getElementById('chatPanel');

  function showChatPanel() {
    chatPanel?.classList.add('active');
  }

  function sendChat() {
    const msg = chatInput?.value.trim();
    if (!msg || !socket) return;
    socket.emit('chat:send', { msg });
    chatInput.value = '';
  }

  chatSendBtn?.addEventListener('click', sendChat);
  chatInput?.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); }
  });

  function appendChatMsg(userId, nickname, color, msg, ts, isOwn) {
    if (!chatMessages) return;
    chatMsgCount++;
    if (chatCount) chatCount.textContent = chatMsgCount;
    const initials = (nickname || '?').slice(0, 2);
    const time = new Date(ts).toLocaleTimeString('zh-TW', { hour:'2-digit', minute:'2-digit' });
    const div = document.createElement('div');
    div.className = `chat-msg${isOwn ? ' own' : ''}`;
    div.innerHTML = `
      <div class="msg-avatar" style="background:${color}">${initials}</div>
      <div class="msg-body">
        <div class="msg-meta">${nickname} · ${time}</div>
        <div class="msg-text">${escHtml(msg)}</div>
      </div>`;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function appendSystemMsg(msg) {
    if (!chatMessages) return;
    const div = document.createElement('div');
    div.className = 'msg-system';
    div.textContent = msg;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  /* ── Toast 通知 ──────────────────────────────────────────────── */
  const toastStack = document.getElementById('toastStack');

  function showToast(msg, type = 'info') {
    if (!toastStack) return;
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `<span class="toast-icon">${TOAST_ICON[type] || 'ℹ️'}</span><span>${escHtml(msg)}</span>`;
    toastStack.appendChild(t);
    setTimeout(() => {
      t.classList.add('toast-out');
      setTimeout(() => t.remove(), 300);
    }, 3200);
  }

  /* ── 游標追蹤 ────────────────────────────────────────────────── */
  function getGridWrap() {
    return document.querySelector('.grid-wrap');
  }
  function getCursorOverlay() {
    let ol = document.querySelector('.cursor-overlay');
    if (!ol) {
      const gw = getGridWrap();
      if (!gw) return null;
      gw.style.position = 'relative';
      ol = document.createElement('div');
      ol.className = 'cursor-overlay';
      gw.appendChild(ol);
    }
    return ol;
  }

  function updateRemoteCursor(userId, color, nickname, r, c) {
    const overlay = getCursorOverlay();
    if (!overlay) return;
    // 移除舊游標高亮
    const prev = remoteCursors.get(userId);
    if (prev) {
      const prevCell = document.querySelector(`#siteGrid .grid-cell[data-r="${prev.r}"][data-c="${prev.c}"]`);
      if (prevCell) prevCell.classList.remove('cursor-here');
    }
    // 高亮新格子
    const newCell = document.querySelector(`#siteGrid .grid-cell[data-r="${r}"][data-c="${c}"]`);
    if (newCell) {
      newCell.style.setProperty('--cursor-color', color);
      newCell.classList.add('cursor-here');
    }

    let el = prev?.el;
    if (!el) {
      el = document.createElement('div');
      el.className = 'remote-cursor';
      el.innerHTML = `
        <div class="remote-cursor-label" style="background:${color}">${nickname}</div>
        <div class="remote-cursor-dot" style="background:${color};box-shadow:0 0 8px ${color}"></div>`;
      el.style.setProperty('--cursor-color', color);
      overlay.appendChild(el);
    }

    // 定位到格子中心
    const grid = document.getElementById('siteGrid');
    if (grid && r >= 0 && c >= 0) {
      const cell = grid.querySelector(`.grid-cell[data-r="${r}"][data-c="${c}"]`);
      if (cell) {
        const gRect = grid.getBoundingClientRect();
        const cRect = cell.getBoundingClientRect();
        el.style.top  = (cRect.top  - gRect.top  + cRect.height/2) + 'px';
        el.style.left = (cRect.left - gRect.left + cRect.width/2)  + 'px';
      }
    }
    remoteCursors.set(userId, { r, c, el });
  }

  function removeRemoteCursor(userId) {
    const prev = remoteCursors.get(userId);
    if (!prev) return;
    if (prev.r >= 0) {
      const cell = document.querySelector(`#siteGrid .grid-cell[data-r="${prev.r}"][data-c="${prev.c}"]`);
      if (cell) cell.classList.remove('cursor-here');
    }
    prev.el?.remove();
    remoteCursors.delete(userId);
  }

  /* ── 攔截模擬器格子互動，發送至伺服器 ─────────────────────────── */
  // 等模擬器初始化完成後再掛鉤
  function hookSimulator() {
    const sim = window.__simState;
    if (!sim) { setTimeout(hookSimulator, 300); return; }

    /* 覆蓋 sim 的 paint/place/remove/setMode 方法，在執行本地邏輯後發送事件 */
    const origPaint   = sim.paint.bind(sim);
    const origPlace   = sim.place.bind(sim);
    const origRemove  = sim.removeAt.bind(sim);
    const origSetMode = sim.setMode.bind(sim);
    const origAutoOpt = sim.autoOptimize.bind(sim);
    const origReset   = sim.doReset.bind(sim);

    sim.paint = function(r, c, ctype) {
      origPaint(r, c, ctype);
      socket?.emit('cell:paint', { r, c, ctype });
    };
    sim.place = function(r, c, type) {
      origPlace(r, c, type);
      socket?.emit('cell:place', { r, c, matType: type });
    };
    sim.removeAt = function(r, c) {
      socket?.emit('cell:remove', { r, c });
      origRemove(r, c);
    };
    sim.setMode = function(m) {
      origSetMode(m);
      socket?.emit('mode:change', { mode: m });
    };
    sim.autoOptimize = function(plan) {
      origAutoOpt(plan);
      socket?.emit('sim:auto_optimize', { plan });
    };
    sim.doReset = function() {
      origReset();
      socket?.emit('sim:reset');
    };

    // 游標移動：hover 格子時發送
    document.getElementById('siteGrid')?.addEventListener('mouseover', e => {
      const cell = e.target.closest('.grid-cell');
      if (!cell) return;
      const r = +cell.dataset.r, c = +cell.dataset.c;
      socket?.emit('cursor:move', { r, c });
    });

    console.log('[Collab] 模擬器攔截完成');
  }
  hookSimulator();

  /* ── URL 更新 ────────────────────────────────────────────────── */
  function updateUrlRoomParam(roomId) {
    const url = new URL(location.href);
    url.searchParams.set('room', roomId);
    history.replaceState({}, '', url);
  }

  /* ── 工具函式 ─────────────────────────────────────────────────── */
  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

})();

  document.getElementById('addCustomMatBtn')?.addEventListener('click', () => {
    const name = prompt('請輸入自定義材料名稱：');
    if (!name) return;
    const colors = ['linear-gradient(135deg, #ff9a9e, #fecfef)', 'linear-gradient(135deg, #a18cd1, #fbc2eb)', 'linear-gradient(135deg, #84fab0, #8fd3f4)', 'linear-gradient(135deg, #fccb90, #d57eeb)'];
    const mat = {
      id: 'custom_' + Date.now(),
      name,
      freq: 2,
      color: colors[Math.floor(Math.random() * colors.length)]
    };
    if (window.__simState) {
      window.__simState.addCustomMaterial(mat);
      socket?.emit('sim:add_material', mat);
    }
  });