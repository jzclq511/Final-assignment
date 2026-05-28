const fs = require('fs');

// 1. UPDATE SERVER.JS
let srv = fs.readFileSync('server.js', 'utf8');

// Replace hardcoded inventory initializations
srv = srv.replace(/{ steel: 2, concrete: 2, formwork: 2, pipe: 2 }/g, 'getInitialInventory(room)');

// Add getInitialInventory function and customMaterials logic
if (!srv.includes('function getInitialInventory')) {
  const helper = `function getInitialInventory(room) {
  const inv = { steel: 2, concrete: 2, formwork: 2, pipe: 2 };
  if (room && room.customMaterials) {
    room.customMaterials.forEach(m => inv[m.id] = 2);
  }
  return inv;
}\n\n// 房間狀態 Map`;
  srv = srv.replace('// 房間狀態 Map', helper);
}

// Add room.customMaterials
if (!srv.includes('customMaterials: []')) {
  srv = srv.replace(/history:\s*\[\],\s*\/\//, 'history: [],\n      customMaterials: [], //');
}

// Pass customMaterials to sanitizeRoomForClient
if (!srv.includes('customMaterials: room.customMaterials')) {
  srv = srv.replace(/history:\s*room\.history\.slice\(-20\),/, 'history: room.history.slice(-20),\n    customMaterials: room.customMaterials,');
}

// Add socket.on('sim:add_material')
if (!srv.includes("socket.on('sim:add_material'")) {
  const addMatHandler = `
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
      msg: \`\${currentUser?.nickname || '某人'} 新增了材料：\${mat.name}\`
    });
  });\n\n  // 【切換模式】`;
  srv = srv.replace('  // 【切換模式】', addMatHandler);
}

// Fix getInitialInventory calls where room is not available directly (e.g. initial setup)
srv = srv.replace(/getInitialInventory\(room\)/g, '(typeof room !== "undefined" ? getInitialInventory(room) : getInitialInventory(null))');

fs.writeFileSync('server.js', srv, 'utf8');

// 2. UPDATE SCRIPT.JS
let scr = fs.readFileSync('public/script.js', 'utf8');

// Replace const matLabel and matFreq with let
scr = scr.replace(/const matLabel = \{.*?\};/, 'let matLabel = { steel:"鋼筋", concrete:"混凝土", formwork:"模板", pipe:"管線" };');
scr = scr.replace(/const matFreq\s*= \{.*?\};/, 'let matFreq  = { steel:3, concrete:3, formwork:2, pipe:1 };');
scr = scr.replace(/let inv = \{.*?\};/g, 'let inv = { steel:2, concrete:2, formwork:2, pipe:2 };');

// Add global matColor map and dynamic tool rendering
const matColorDef = `let matColor = {
  steel: 'linear-gradient(135deg, #a1b0c0, #7a8b9e)',
  concrete: 'linear-gradient(135deg, #e0e5ec, #b8c4d1)',
  formwork: 'linear-gradient(135deg, #e7b57b, #c58e4e)',
  pipe: 'linear-gradient(135deg, #7b9ee7, #4e7bc5)'
};\n\n  function renderMatTools() {
    const box = document.getElementById('matTools');
    if (!box) return;
    box.innerHTML = '';
    for (const key in matLabel) {
      const tool = document.createElement('div');
      tool.className = 'mat-tool';
      tool.dataset.type = key;
      tool.draggable = true;
      const freqCls = matFreq[key]>=3 ? 'freq-high' : (matFreq[key]===2 ? 'freq-mid' : 'freq-low');
      const freqTxt = matFreq[key]>=3 ? '高頻' : (matFreq[key]===2 ? '中頻' : '低頻');
      tool.innerHTML = \`<div class="mt-swatch" style="background: \${matColor[key]}"></div>
        <span class="mt-name">\${matLabel[key]}</span>
        <span class="mt-cnt" id="cnt_\${key}">×\${inv[key]||0}</span>
        <span class="mt-freq \${freqCls}">\${freqTxt}</span>\`;
      
      tool.addEventListener('dragstart', e => {
        e.dataTransfer.setData('text/plain', key);
        e.target.style.opacity = '0.6';
      });
      tool.addEventListener('dragend', e => e.target.style.opacity = '1');
      tool.addEventListener('click', () => {
        document.querySelectorAll('.mat-tool').forEach(el=>el.classList.remove('active'));
        tool.classList.add('active');
        dragMat = key;
      });
      box.appendChild(tool);
    }
  }

  window.__simState.addCustomMaterial = function(mat) {
    matLabel[mat.id] = mat.name;
    matFreq[mat.id] = mat.freq;
    matColor[mat.id] = mat.color;
    inv[mat.id] = 2;
    renderMatTools();
  };
`;

if (!scr.includes('let matColor = {')) {
  scr = scr.replace('  function buildGrid() {', matColorDef + '  function buildGrid() {');
}

// Update doReset to use dynamic inv reset
scr = scr.replace(/inv\.steel=2;inv\.concrete=2;inv\.formwork=2;inv\.pipe=2;/g, 'for(const k in matLabel) inv[k]=2;');

// Update place tool updateCounters
scr = scr.replace(/document\.getElementById\('cntSteel'\).*?;/g, '');
scr = scr.replace(/document\.getElementById\('cntConcrete'\).*?;/g, '');
scr = scr.replace(/document\.getElementById\('cntFormwork'\).*?;/g, '');
scr = scr.replace(/document\.getElementById\('cntPipe'\).*?;/g, 'for (const k in inv) { const el = document.getElementById("cnt_" + k); if(el) el.textContent = "×" + inv[k]; }');

// Update cell rendering to use dynamic matColor
scr = scr.replace(/el\.className='grid-cell '\+ct;/g, 'el.className="grid-cell "+ct; if(matColor[ct]) el.style.background = matColor[ct]; else el.style.background = "";');
scr = scr.replace(/el\.className='grid-cell '\+ctype;/g, 'el.className="grid-cell "+ctype; if(matColor[ctype]) el.style.background = matColor[ctype]; else el.style.background = "";');

// Initial render
if (!scr.includes('renderMatTools();')) {
  scr = scr.replace("setMode('layout');", "setMode('layout'); renderMatTools();");
}

fs.writeFileSync('public/script.js', scr, 'utf8');

// 3. UPDATE INDEX.HTML
let html = fs.readFileSync('public/index.html', 'utf8');
if (!html.includes('addCustomMatBtn')) {
  html = html.replace(/<\/div>\s*<\/div>\s*<div class="panel-section"/, '</div><button id="addCustomMatBtn" class="lp-confirm-btn" style="margin-top: 10px; background: rgba(0,255,208,0.1); color: #00ffd0; border: 1px dashed #00ffd0;">+ 新增自定義材料</button></div>\n\n          <div class="panel-section"');
}
fs.writeFileSync('public/index.html', html, 'utf8');

// 4. UPDATE COLLAB.JS
let col = fs.readFileSync('public/collab.js', 'utf8');
if (!col.includes('room:material_added')) {
  const colAdd = `
    socket.on('room:material_added', ({ mat, by }) => {
      if (window.__simState) {
        window.__simState.addCustomMaterial(mat);
      }
      addHistoryItem('add_material', \`新增材料：\${mat.name}\`, '#ffc947');
    });
`;
  col = col.replace("socket.on('inventory:update'", colAdd + "    socket.on('inventory:update'");
  
  const colSync = `
      if (state.customMaterials) {
        state.customMaterials.forEach(mat => window.__simState.addCustomMaterial(mat));
      }
      window.__simState.setModeExternal(state.simMode);`;
  col = col.replace('window.__simState.setModeExternal(state.simMode);', colSync);
  
  const colBtn = `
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
  });`;
  col += colBtn;
}
fs.writeFileSync('public/collab.js', col, 'utf8');
