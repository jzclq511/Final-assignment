/* ============================================================
   SmartSite Pro — Client-Side Collaboration (collab.js)
   Socket.IO 即時協作前端控制器
   注意：此腳本依賴 script.js 中的模擬器已初始化完畢
   ============================================================ */

(function () {
  'use strict';

  /* ── 常數 ─────────────────────────────────────────────────── */
  const COLLAB_ENABLED = typeof io !== 'undefined';

  // 取得 overlay 元素
  const overlay = document.getElementById('collabOverlay');

  if (!COLLAB_ENABLED) {
    console.warn('[Collab] Socket.IO 未載入，協作功能停用');
    if (overlay) overlay.style.display = 'none';
    return;
  }

  // 網頁載入時立刻顯示 overlay，強迫登入
  if (overlay) overlay.style.display = 'flex';

  let soloMode = false; // 是否選擇了單機模式
  let hasJoined = false; // 是否已加入協作房間

  const MAT_LABEL = { steel:'鋼筋', concrete:'混凝土', formwork:'模板', pipe:'管線' };
  const ACTION_LABEL = {
    paint: '繪製格子',
    place: '放置材料',
    remove: '移除材料',
    mode_change: '切換模式',
    auto_optimize: 'AI 自動最佳化',
    reset: '重置模擬器',
    schedule: '更新排程設定'
  };
  const HISTORY_COLOR = {
    paint: '#3d8bff',
    place: '#00d68f',
    remove: '#ff4757',
    mode_change: '#ffc947',
    auto_optimize: '#8b5cf6',
    reset: '#ff6b35',
    schedule: '#8b5cf6'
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
  let currentUsername = null;
  let currentRole = null;

  const authBox = document.getElementById('authBox');
  const siteSelectionBox = document.getElementById('siteSelectionBox');
  const authUsername = document.getElementById('authUsername');
  const authPassword = document.getElementById('authPassword');
  const authRoleField = document.getElementById('authRoleField');
  const authRole = document.getElementById('authRole');
  const authLoginBtn = document.getElementById('authLoginBtn');
  const authRegisterBtn = document.getElementById('authRegisterBtn');
  const authToggleLink = document.getElementById('authToggleLink');
  const loggedInUser = document.getElementById('loggedInUser');
  
  const coGcPanel = document.getElementById('coGcPanel');
  const coSiteSelect = document.getElementById('coSiteSelect');
  const coRefreshSitesBtn = document.getElementById('coRefreshSitesBtn');
  const coJoinBtn  = document.getElementById('coJoinBtn');

  let isRegisterMode = false;
  
  if (authToggleLink) {
    authToggleLink.addEventListener('click', (e) => {
      e.preventDefault();
      isRegisterMode = !isRegisterMode;
      if (isRegisterMode) {
        authRoleField.style.display = 'block';
        authLoginBtn.style.display = 'none';
        authRegisterBtn.style.display = 'block';
        authToggleLink.textContent = '已有帳號？點此登入';
      } else {
        authRoleField.style.display = 'none';
        authLoginBtn.style.display = 'block';
        authRegisterBtn.style.display = 'none';
        authToggleLink.textContent = '沒有帳號？點此註冊';
      }
    });
  }

  if (authRegisterBtn) {
    authRegisterBtn.addEventListener('click', async () => {
      const username = authUsername.value.trim();
      const password = authPassword.value;
      const role = authRole.value;
      
      if (!username || !password) return alert('請填寫帳號密碼！');
      if (!/^[A-Za-z0-9]+$/.test(username)) {
        return alert('註冊失敗：帳號只能包含「純英文」與「數字」，不能有特殊符號或中文！');
      }
      
      try {
        const res = await fetch('/api/register', {
          method: 'POST',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({username, password, role})
        });
        const data = await res.json();
        if (data.ok) {
          alert(`註冊成功！您的專屬帳號為「${data.formattedUsername}」，請等待營造廠審核通過即可登入。`);
          authUsername.value = data.formattedUsername;
          authToggleLink.click();
        } else {
          alert(data.error || '註冊失敗');
        }
      } catch (e) { alert('伺服器錯誤'); }
    });
  }

  if (authLoginBtn) {
    authLoginBtn.addEventListener('click', async () => {
      const username = authUsername.value.trim();
      const password = authPassword.value;
      if (!username || !password) return alert('請填寫帳號密碼！');
      try {
        const res = await fetch('/api/login', {
          method: 'POST',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({username, password})
        });
        const data = await res.json();
        if (data.ok) {
          currentUsername = data.username;
          currentRole = data.role;
          localStorage.setItem('smartSiteUser', JSON.stringify({username: currentUsername, password, role: currentRole}));
          
          authBox.style.display = 'none';
          siteSelectionBox.style.display = 'block';
          loggedInUser.textContent = `${currentUsername} (${currentRole})`;
          
          if (currentRole === '營造廠') {
            coGcPanel.style.display = 'block';
            loadPendingUsers();
          } else {
            coGcPanel.style.display = 'none';
          }
          loadSites();
        } else {
          alert(data.error || '登入失敗');
        }
      } catch (e) { alert('伺服器錯誤'); }
    });
  }

  async function loadPendingUsers() {
    const list = document.getElementById('pendingUsersList');
    if (!list) return;
    try {
      const res = await fetch('/api/users/pending');
      const users = await res.json();
      list.innerHTML = '';
      if (users.length === 0) {
        list.innerHTML = '無待審核帳號';
      } else {
        users.forEach(u => {
          const div = document.createElement('div');
          div.style.display = 'flex';
          div.style.justifyContent = 'space-between';
          div.style.alignItems = 'center';
          div.style.marginBottom = '5px';
          div.style.padding = '5px';
          div.style.background = 'rgba(0,0,0,0.3)';
          div.style.borderRadius = '4px';
          
          const text = document.createElement('span');
          text.textContent = `${u.username} (${u.role})`;
          
          const btn = document.createElement('button');
          btn.textContent = '✅ 批准';
          btn.style.background = '#00d68f';
          btn.style.color = '#fff';
          btn.style.border = 'none';
          btn.style.borderRadius = '3px';
          btn.style.cursor = 'pointer';
          
          btn.onclick = async () => {
            const r = await fetch('/api/users/approve', {
              method: 'POST',
              headers: {'Content-Type':'application/json'},
              body: JSON.stringify({username: u.username})
            });
            if (r.ok) { alert('已批准！'); loadPendingUsers(); }
          };
          
          div.appendChild(text);
          div.appendChild(btn);
          list.appendChild(div);
        });
      }
    } catch(e) { list.innerHTML = '載入錯誤'; }
  }

  document.getElementById('coRefreshUsersBtn')?.addEventListener('click', loadPendingUsers);

  // 載入工地列表
  async function loadSites() {
    if (!coSiteSelect) return;
    try {
      const res = await fetch('/api/rooms');
      const rooms = await res.json();
      coSiteSelect.innerHTML = '';
      if (rooms.length === 0) {
        coSiteSelect.innerHTML = '<option value="">目前無工地，請營造廠新增</option>';
      } else {
        rooms.forEach(r => {
          const opt = document.createElement('option');
          opt.value = r.id;
          opt.textContent = `${r.name} (${r.userCount}人在線)`;
          opt.style.color = '#000';
          coSiteSelect.appendChild(opt);
        });
      }
    } catch (e) {
      console.error(e);
      coSiteSelect.innerHTML = '<option value="">無法載入工地列表</option>';
    }
  }

  if (coRefreshSitesBtn) coRefreshSitesBtn.addEventListener('click', loadSites);

  // 營造廠新增工地
  const coAddSiteBtn = document.getElementById('coAddSiteBtn');
  const coNewSiteName = document.getElementById('coNewSiteName');
  if (coAddSiteBtn && coNewSiteName) {
    coAddSiteBtn.addEventListener('click', async () => {
      const name = coNewSiteName.value.trim();
      if (!name) return alert('請輸入工地名稱！');
      try {
        const res = await fetch('/api/rooms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name })
        });
        const data = await res.json();
        await loadSites();
        coSiteSelect.value = data.id;
        coNewSiteName.value = '';
        alert(`工地「${data.name}」建立成功！`);
      } catch (e) {
        alert('建立失敗，請稍後再試。');
      }
    });
  }

  // 營造廠刪除工地
  const coDeleteSiteBtn = document.getElementById('coDeleteSiteBtn');
  if (coDeleteSiteBtn) {
    coDeleteSiteBtn.addEventListener('click', async () => {
      const roomId = coSiteSelect.value;
      if (!roomId) return alert('請先選擇一個工地！');
      if (!confirm('確定要刪除這個工地嗎？這會中斷該工地所有人的連線且無法恢復。')) return;
      try {
        const res = await fetch(`/api/rooms/${roomId}`, { method: 'DELETE' });
        if (res.ok) {
          alert('工地刪除成功！');
          loadSites();
        } else {
          alert('刪除失敗！可能該工地不存在。');
        }
      } catch (e) {
        alert('刪除失敗，請檢查連線。');
      }
    });
  }

  // 按下「進入工地」
  coJoinBtn.addEventListener('click', () => {
    const roomId   = coSiteSelect?.value;
    const siteName = coSiteSelect?.options[coSiteSelect.selectedIndex]?.text.split(' (')[0];
    
    if (!roomId) {
      if (currentRole === '營造廠') return alert('目前沒有任何工地，請先新增工地！');
      return alert('目前沒有工地可以加入，請聯絡營造廠建立工地。');
    }
    
    initSocket(currentUsername, roomId, currentRole, siteName);
  });

  // 登出按鈕
  const coSkipBtn = document.getElementById('coSkipBtn');
  if (coSkipBtn) {
    coSkipBtn.addEventListener('click', () => {
      currentUsername = null;
      currentRole = null;
      authPassword.value = '';
      localStorage.removeItem('smartSiteUser');
      siteSelectionBox.style.display = 'none';
      authBox.style.display = 'block';
    });
  }
  
  const ncLogoutBtn = document.getElementById('ncLogoutBtn');
  if (ncLogoutBtn) {
    ncLogoutBtn.addEventListener('click', () => {
      if (confirm('確定要登出系統嗎？')) {
        localStorage.removeItem('smartSiteUser');
        window.location.href = window.location.pathname;
      }
    });
  }

  // Enter 鍵快速登入/進入
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && overlay && !overlay.classList.contains('hidden')) {
      if (authBox.style.display !== 'none') {
        if (isRegisterMode) authRegisterBtn.click();
        else authLoginBtn.click();
      } else if (siteSelectionBox.style.display !== 'none') {
        coJoinBtn.click();
      }
    }
  });

  // 從 URL 參數自動帶入房間代碼及自動登入
  (function () {
    const savedUser = localStorage.getItem('smartSiteUser');
    let autoLoginSuccess = false;
    if (savedUser) {
      try {
        const u = JSON.parse(savedUser);
        if (u.username && u.password) {
          authUsername.value = u.username;
          authPassword.value = u.password;
          setTimeout(() => authLoginBtn.click(), 100);
          autoLoginSuccess = true;
        }
      } catch(e){}
    }

    const params = new URLSearchParams(window.location.search);
    const room   = params.get('room');
    if (room) {
      setTimeout(() => {
        if (coSiteSelect) coSiteSelect.value = room;
        
        if (autoLoginSuccess) {
           setTimeout(() => {
             const coJoinBtn = document.getElementById('coJoinBtn');
             if (coJoinBtn) coJoinBtn.click();
           }, 800);
        }
      }, 500); // 延遲等待 loadSites 完成
    }
  })();

  /* ── Socket.IO 初始化 ──────────────────────────────────────── */
  function initSocket(nickname, roomId, role, siteName) {
    socket = io();
    window.socket = socket;

    socket.on('connect', () => {
      console.log('[Collab] 已連線，socket.id =', socket.id);
      socket.emit('room:join', { roomId, nickname, role, siteName });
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
      window.currentRoomId = rid;
      currentRoomName = roomName;
      hasJoined       = true;

      // 從服務端同步完整狀態（格子類型、材料）
      syncStateFromServer(state);

      // 關閉覆蓋層
      overlay.classList.add('hidden');
      overlay.style.display = 'none';

      // 自動滾動到施工排程甘特圖
      const scheduleSection = document.getElementById('schedule');
      if (scheduleSection) {
        scheduleSection.scrollIntoView({ behavior: 'smooth' });
      } else {
        const simulatorSection = document.getElementById('simulator');
        if (simulatorSection) simulatorSection.scrollIntoView({ behavior: 'smooth' });
      }

      updateCollabBar(state.users);
      updateNavCollab(state.users);
      updateHistoryDrawer(state.history);
      showChatPanel();

      showToast(`✅ 進入房間 ${currentRoomId}`, 'success');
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

        socket.on('cell:placed', ({ r, c, matType, cellsByDay, by }) => {
      if (window.__simState) {
        if (cellsByDay) window.__simState.cellsByDay = cellsByDay;
        window.__simState.cells[r][c] = matType;
        window.__simState.syncInventoryFromServer(window.__simState.inventory);
        window.__simState.renderChip(r, c);
        window.__simState.updateScores();
      }
      addHistoryItem('place', `放置 ${matType} 於 [${r},${c}]`, HISTORY_COLOR.place);
    });

        socket.on('cell:removed', ({ r, c, cellsByDay }) => {
      if (window.__simState) {
        if (cellsByDay) window.__simState.cellsByDay = cellsByDay;
        window.__simState.cells[r][c] = null;
        window.__simState.syncInventoryFromServer(window.__simState.inventory);
        window.__simState.renderChip(r, c);
        window.__simState.updateScores();
      }
      addHistoryItem('remove', `移除 [${r},${c}] 的材料`, HISTORY_COLOR.remove);
    });

    socket.on('mode:changed', ({ mode, cellsByDay, inventory }) => {
      if (window.__simState) {
        if(cellsByDay) window.__simState.cellsByDay = cellsByDay;
        window.__simState.inventory = inventory;
        window.__simState.setModeExternal(mode);
      }
      addHistoryItem('mode_change', `切換至${mode === 'layout' ? '佈局設定' : '材料放置'}模式`, HISTORY_COLOR.mode_change);
    });

    socket.on('sim:optimized', ({ cellsByDay, inventory }) => {
      if (window.__simState) {
        if(cellsByDay) window.__simState.cellsByDay = cellsByDay;
        window.__simState.inventory = inventory;
        window.__simState.buildGrid();
        window.__simState.updateCounters();
        window.__simState.updateScores();
      }
      addHistoryItem('auto_optimize', 'AI 自動最佳化執行完畢', HISTORY_COLOR.auto_optimize);
    });

    socket.on('sim:resetted', ({ cellsByDay, inventory }) => {
      if (window.__simState) {
        if(cellsByDay) window.__simState.cellsByDay = cellsByDay;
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

    socket.on('room:material_removed', ({ matId, by }) => {
      if (window.__simState) {
        window.__simState.removeCustomMaterial(matId);
      }
      addHistoryItem('remove_material', `刪除材料：${matId}`, '#ff4757');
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

    socket.on('schedule:updated', ({ materialSchedules, timelineDays, by }) => {
      if (by === socket.id) return; // 忽略自己發出的更新回音，避免打字時失焦
      if (window.__simState && window.__simState.syncSchedule) {
        window.__simState.syncSchedule(materialSchedules, timelineDays);
      }
      addHistoryItem('schedule', '材料排程與天數設定已更新', '#8b5cf6');
    });

    socket.on('timeline:changed-day', ({ day }) => {
      if (window.__simState && window.__simState.syncDay) {
        window.__simState.syncDay(day);
      }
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
    if (state.cellsByDay) window.__simState.cellsByDay = state.cellsByDay.map(day => day.map(r => [...r]));
    window.__simState.inventory  = { ...state.inventory };
    
      window.__simState.inventory  = { ...state.inventory };
      if (state.customMaterials) {
        state.customMaterials.forEach(mat => window.__simState.addCustomMaterial(mat));
      }
      window.__simState.setModeExternal(state.simMode);
      
      // 同步排程與時間軸狀態 (MUST be synced before Gantt update to prevent phaseIdx overwrite)
      if (state.materialSchedules && window.__simState.syncSchedule) {
        window.__simState.syncSchedule(state.materialSchedules, state.timelineDays);
      }
      
      if (state.gantt && window.__ganttState) {
        window.__ganttState.update(state.gantt.phases, state.gantt.before, state.gantt.after);
      }
      if (state.currentDay !== undefined && window.__simState.syncDay) {
        window.__simState.syncDay(state.currentDay);
      }

      // ── 格子淨化：移除所有超出工期範圍的材料 ──────────────────
      setTimeout(() => {
        if (!window.__simState || !window.__ganttState) return;
        const simState = window.__simState;
        const gantt    = window.__ganttState.getPhases();
        if (!gantt || !gantt.before) return;

        const cellsByDay = simState.cellsByDay;
        const matSched   = simState.materialSchedules;
        const totalDays  = simState.timelineDays || 30;

        // 建立每種材料的「合法天數範圍」
        const validRange = {};
        for (const key in matSched) {
          const sched = matSched[key];
          if (!sched) continue;
          let pIdx = sched.phaseIdx !== undefined ? sched.phaseIdx : 2;
          const phaseData = (gantt.before[pIdx]) ? gantt.before[pIdx] : null;
          if (!phaseData) { validRange[key] = { start: 1, end: 0 }; continue; }
          validRange[key] = {
            start: phaseData[0] + 1,              // 1-indexed
            end:   phaseData[0] + phaseData[1]    // inclusive last day
          };
        }

        let dirty = false;
        for (let d = 1; d <= Math.max(totalDays, 30); d++) {
          if (!cellsByDay[d]) continue;
          for (let r = 0; r < cellsByDay[d].length; r++) {
            for (let c = 0; c < cellsByDay[d][r].length; c++) {
              const mat = cellsByDay[d][r][c];
              if (!mat) continue;
              const range = validRange[mat];
              if (!range) continue;
              // 超出工期或在進場前 → 清除
              if (d < range.start || d > range.end) {
                cellsByDay[d][r][c] = null;
                dirty = true;
              }
            }
          }
        }

        if (dirty) {
          // 刷新當天格子顯示
          if (simState.buildGrid) simState.buildGrid();
          if (simState.updateCounters) simState.updateCounters();
          if (simState.updateScores) simState.updateScores();
        }
      }, 300); // 等甘特圖載入完畢後再執行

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
      case 'schedule_update': return `${by}更新材料排程與天數設定`;
      default: return `${by}${ACTION_LABEL[h.type] || h.type}`;
    }
  }

  /* ── UI 更新：協作狀態列 ─────────────────────────────────────── */
  function updateCollabBar(users) {
    onlineUsers = users || [];
    const nameEl    = document.getElementById('cbRoomName');
    const countEl   = document.getElementById('cbOnline');
    const usersEl   = document.getElementById('cbUsers');
    if (nameEl)  nameEl.textContent  = currentRoomId ? `${currentRoomName} (#${currentRoomId})` : '未連線';
    if (countEl) countEl.textContent = onlineUsers.length;
    if (usersEl) {
      usersEl.innerHTML = onlineUsers.slice(0, 8).map(u => {
        const initials = (u.nickname || '?').slice(0, 2);
        const tooltip = `${u.nickname} (${u.role || '未定'})`;
        return `<div class="cb-avatar" style="background:${u.color}" title="${tooltip}">${initials}</div>`;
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
    if (room)  room.textContent  = currentRoomId ? `${currentRoomName} (#${currentRoomId})` : '--';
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
      socket?.emit('cell:place', { r, c, matType: type, day: window.__simState.currentDay });
    };
    sim.removeAt = function(r, c) {
      socket?.emit('cell:remove', { r, c, day: window.__simState.currentDay });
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