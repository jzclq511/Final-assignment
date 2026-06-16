const fs = require('fs');

// --- 1. PATCH INDEX.HTML ---
let html = fs.readFileSync('public/index.html', 'utf8');

const overlayStart = html.indexOf('<div class="co-overlay" id="collabOverlay">');
const skipBtnEnd = html.indexOf('<p class="co-note">* 同一房間內所有操作', overlayStart);

if (overlayStart > -1 && skipBtnEnd > -1) {
  const newContent = `<div class="co-overlay" id="collabOverlay">
  <div class="co-box" id="authBox">
    <h2><span class="co-icon">🔒</span> 登入系統</h2>
    <div class="co-field">
      <label>帳號</label>
      <input type="text" id="authUsername" placeholder="請輸入帳號" />
    </div>
    <div class="co-field">
      <label>密碼</label>
      <input type="password" id="authPassword" placeholder="請輸入密碼" />
    </div>
    <div class="co-field" id="authRoleField" style="display:none;">
      <label>註冊身分</label>
      <select id="authRole">
        <option value="工地主任">工地主任</option>
        <option value="建築師">建築師</option>
        <option value="工班領班">工班領班</option>
        <option value="機電工程師">機電工程師</option>
        <option value="營造廠">營造廠</option>
      </select>
    </div>
    <button class="co-join-btn" id="authLoginBtn" style="margin-top: 1rem;">登入</button>
    <button class="co-join-btn" id="authRegisterBtn" style="display:none; margin-top: 1rem;">送出註冊申請</button>
    <p style="text-align:center; margin-top:1rem;"><a href="#" id="authToggleLink" style="color:#00b4ff;">沒有帳號？點此註冊</a></p>
  </div>

  <div class="co-box" id="siteSelectionBox" style="display:none;">
    <h2><span class="co-icon">🏗️</span> SmartSite Pro 協作</h2>
    <p style="color:var(--text-sec); margin-bottom: 1.5rem; text-align: center;">登入身分：<span id="loggedInUser" style="color:#00d68f; font-weight:bold;"></span></p>
    
    <div class="co-field">
      <label>選擇專案工地</label>
      <div style="display:flex; gap:10px;">
        <select id="coSiteSelect" style="flex:1; padding:0.8rem; background:rgba(0,0,0,0.2); border:1px solid var(--border); color:#fff; border-radius:6px; font-size:0.95rem; outline:none;">
          <option value="" style="color:#000;">載入中...</option>
        </select>
        <button id="coRefreshSitesBtn" style="padding:0 15px; border-radius:6px; border:1px solid var(--border); background:rgba(255,255,255,0.1); color:#fff; cursor:pointer;" title="重新整理工地列表">🔄</button>
      </div>
    </div>

    <div id="coGcPanel" style="display:none; margin-bottom:1.5rem; padding:1rem; background:rgba(255,255,255,0.05); border-radius:6px; border:1px dashed #ffc947;">
      <label style="color:#ffc947; margin-bottom:0.5rem; display:block; font-weight:bold;">營造廠專用：工地管理</label>
      <div style="display:flex; gap:10px; margin-bottom:10px;">
        <input type="text" id="coNewSiteName" placeholder="輸入新工地名稱" maxlength="30" style="flex:1; padding:0.6rem; border-radius:4px; border:none; outline:none;" />
        <button id="coAddSiteBtn" style="padding:0 15px; border-radius:4px; background:#00d68f; color:#fff; border:none; cursor:pointer; font-weight:bold;">➕ 新增工地</button>
      </div>
      <button id="coDeleteSiteBtn" style="width:100%; padding:0.6rem; border-radius:4px; background:rgba(255,71,87,0.2); color:#ff4757; border:1px solid #ff4757; cursor:pointer; margin-bottom:15px;">🗑️ 刪除目前選中的工地</button>
      
      <label style="color:#ffc947; margin-bottom:0.5rem; display:block; font-weight:bold; border-top:1px dashed #ffc947; padding-top:10px;">營造廠專用：待審核帳號</label>
      <div id="pendingUsersList" style="max-height:150px; overflow-y:auto; font-size:0.9rem; margin-bottom:10px;">載入中...</div>
      <button id="coRefreshUsersBtn" style="width:100%; padding:0.4rem; border-radius:4px; background:rgba(255,255,255,0.1); color:#fff; border:1px solid var(--border); cursor:pointer;">🔄 重新整理審核列表</button>
    </div>

    <button class="co-join-btn" id="coJoinBtn">🚀 進入工地</button>
    <button class="co-skip-btn" id="coSkipBtn" style="margin-top:10px; background:rgba(255,255,255,0.1);">🚪 登出</button>
    
    `;
  
  html = html.substring(0, overlayStart) + newContent + html.substring(skipBtnEnd);
  fs.writeFileSync('public/index.html', html);
} else {
  console.log("Could not find overlay section in index.html");
}


// --- 2. PATCH SERVER.JS ---
let server = fs.readFileSync('server.js', 'utf8');

const authLogic = \`
const fs = require('fs');
const usersFile = path.join(__dirname, 'users.json');

function loadUsers() {
  if (fs.existsSync(usersFile)) {
    try {
      return JSON.parse(fs.readFileSync(usersFile, 'utf8'));
    } catch (e) {
      return {};
    }
  }
  return {};
}

function saveUsers(users) {
  fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
}

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const users = loadUsers();
  const user = users[username];
  if (!user || user.password !== password) {
    return res.status(401).json({ error: '帳號或密碼錯誤' });
  }
  if (!user.approved) {
    return res.status(403).json({ error: '帳號尚未通過營造廠審核' });
  }
  res.json({ ok: true, username, role: user.role });
});

app.post('/api/register', (req, res) => {
  const { username, password, role } = req.body;
  const users = loadUsers();
  if (users[username]) {
    return res.status(400).json({ error: '帳號已存在' });
  }
  users[username] = { password, role, approved: false };
  saveUsers(users);
  res.json({ ok: true });
});

app.get('/api/users/pending', (req, res) => {
  const users = loadUsers();
  const pending = Object.keys(users).filter(u => !users[u].approved).map(u => ({ username: u, role: users[u].role }));
  res.json(pending);
});

app.post('/api/users/approve', (req, res) => {
  const { username } = req.body;
  const users = loadUsers();
  if (users[username]) {
    users[username].approved = true;
    saveUsers(users);
    res.json({ ok: true });
  } else {
    res.status(404).json({ error: 'User not found' });
  }
});
\`;

if (!server.includes('/api/login')) {
  server = server.replace("app.get('/api/rooms', (req, res) => {", authLogic + "\\napp.get('/api/rooms', (req, res) => {");
  fs.writeFileSync('server.js', server);
}


// --- 3. PATCH COLLAB.JS ---
let collab = fs.readFileSync('public/collab.js', 'utf8');

const authJS = \`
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
      try {
        const res = await fetch('/api/register', {
          method: 'POST',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({username, password, role})
        });
        const data = await res.json();
        if (data.ok) {
          alert('註冊成功！請等待營造廠審核通過即可登入。');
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
          
          authBox.style.display = 'none';
          siteSelectionBox.style.display = 'block';
          loggedInUser.textContent = \`\${currentUsername} (\${currentRole})\`;
          
          if (currentRole === '營造廠') {
            document.getElementById('coGcPanel').style.display = 'block';
            loadPendingUsers();
          } else {
            document.getElementById('coGcPanel').style.display = 'none';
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
          text.textContent = \`\${u.username} (\${u.role})\`;
          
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

  document.getElementById('coSkipBtn')?.addEventListener('click', () => {
    // 登出：回到登入畫面
    currentUsername = null;
    currentRole = null;
    authPassword.value = '';
    siteSelectionBox.style.display = 'none';
    authBox.style.display = 'block';
  });

  // 修改 coJoinBtn 邏輯
`;

const collabJoinStart = collab.indexOf("  // 按下「進入工地」");
const initSocketLine = collab.indexOf("initSocket(nickname, roomId, role, siteName);", collabJoinStart);
const collabJoinEnd = collab.indexOf("});", initSocketLine) + 3;

if (collabJoinStart > -1 && collabJoinEnd > -1) {
  // Remove the old login UI references
  const lines = collab.split('\\n');
  const newLines = lines.filter(l => !l.includes("const coNick     = document.getElementById('coNickname');") 
    && !l.includes("const coRoleSelect = document.getElementById('coRole');")
    && !l.includes("if (coRoleSelect) {")
    && !l.includes("coRoleSelect.addEventListener")
    && !l.includes("if (e.target.value === '營造廠') {")
    && !l.includes("coGcPanel.style.display = 'block';")
    && !l.includes("coGcPanel.style.display = 'none';")
  );
  collab = newLines.join('\\n');

  // Insert authJS
  collab = collab.replace("  // 初始載入\\n  loadSites();", authJS + "\\n  // 初始載入不用呼叫 loadSites，登入後才呼叫");

  // Replace coJoinBtn
  const newJoinBtn = \`
  // 按下「進入工地」
  const coJoinBtn = document.getElementById('coJoinBtn');
  coJoinBtn.addEventListener('click', () => {
    const roomId   = coSiteSelect?.value;
    const siteName = coSiteSelect?.options[coSiteSelect.selectedIndex]?.text.split(' (')[0];
    
    if (!roomId) {
      if (currentRole === '營造廠') return alert('目前沒有任何工地，請先新增工地！');
      return alert('目前沒有工地可以加入，請聯絡營造廠建立工地。');
    }
    
    initSocket(currentUsername, roomId, currentRole, siteName);
  });
  \`;
  
  collab = collab.replace(collab.substring(collab.indexOf("  // 按下「進入工地」"), collab.indexOf("});", collab.indexOf("initSocket(")) + 3), newJoinBtn);

  fs.writeFileSync('public/collab.js', collab);
}
console.log("Auth Patch Done!");
