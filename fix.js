const fs = require('fs');

let scr = fs.readFileSync('public/script.js', 'utf8');

// 1. Remove matColor & renderMatTools from Canvas IIFE
const toRemove = /let matColor = \{[\s\S]*?renderMatTools\(\);\n  };\n/;
scr = scr.replace(toRemove, '');

// 2. Insert into Simulator IIFE
const toInsert = `let matColor = {
  steel: 'linear-gradient(135deg, #a1b0c0, #7a8b9e)',
  concrete: 'linear-gradient(135deg, #e0e5ec, #b8c4d1)',
  formwork: 'linear-gradient(135deg, #e7b57b, #c58e4e)',
  pipe: 'linear-gradient(135deg, #7b9ee7, #4e7bc5)'
};

  function renderMatTools() {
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
      tool.innerHTML = '<div class="mt-swatch" style="background: ' + matColor[key] + '"></div>' +
        '<span class="mt-name">' + matLabel[key] + '</span>' +
        '<span class="mt-cnt" id="cnt_' + key + '">×' + (inv[key]||0) + '</span>' +
        '<span class="mt-freq ' + freqCls + '">' + freqTxt + '</span>';
      
      tool.addEventListener('dragstart', e => {
        e.dataTransfer.setData('text/plain', key);
        e.target.style.opacity = '0.6';
        dragType = key;
      });
      tool.addEventListener('dragend', e => {
        e.target.style.opacity = '1';
        dragType = null;
      });
      tool.addEventListener('click', () => {
        document.querySelectorAll('.mat-tool').forEach(el=>el.classList.remove('active'));
        tool.classList.add('active');
        dragType = key;
      });
      box.appendChild(tool);
    }
  }

  window.__simState.addCustomMaterial = function(mat) {
    matLabel[mat.id] = mat.name;
    matFreq[mat.id] = mat.freq;
    matColor[mat.id] = mat.color;
    if (!(mat.id in inv)) inv[mat.id] = 2;
    renderMatTools();
  };\n\n`;

scr = scr.replace(/let simMode = 'layout', selType = T\.WORK, painting = false, dragType = null;/, "let simMode = 'layout', selType = T.WORK, painting = false, dragType = null;\n\n" + toInsert);

// 3. Fix updateSummary and sliders
const summaryRegex = /function updateSummary\(\) \{[\s\S]*?\} \}/;
const newSummary = `function updateSummary() {
    const data = mode === 'before' ? BEFORE : AFTER;
    const total = Math.max(...data.map(x => x[0] + x[1]));
    const saved = 14 - total;
    const ts = document.getElementById('ganttSaved');
    if (ts) {
      ts.innerHTML = '節省：<strong class="danger">' + (Math.max(0, saved) * 7) + '天</strong>';
    }
  }`;
scr = scr.replace(summaryRegex, newSummary);

fs.writeFileSync('public/script.js', scr, 'utf8');

// Fix index.html
let html = fs.readFileSync('public/index.html', 'utf8');
if (!html.includes('addCustomMatBtn')) {
  html = html.replace(/<div class="toolbox-note">💡 雙擊格內材料可移除<\/div>/, '<div class="toolbox-note">💡 雙擊格內材料可移除</div>\\n            <button id="addCustomMatBtn" class="lp-confirm-btn" style="margin-top: 10px; background: rgba(0,255,208,0.1); color: #00ffd0; border: 1px dashed #00ffd0; cursor: pointer; width: 100%; padding: 8px;">+ 新增自定義材料</button>');
}
fs.writeFileSync('public/index.html', html, 'utf8');

// Fix collab.js
let col = fs.readFileSync('public/collab.js', 'utf8');
if (col.includes("if (state.customMaterials) {")) {
    col = col.replace(/if \(state\.customMaterials\) \{[\s\S]*?window\.__simState\.setModeExternal\(state\.simMode\);/, "window.__simState.inventory  = { ...state.inventory };\n      if (state.customMaterials) {\n        state.customMaterials.forEach(mat => window.__simState.addCustomMaterial(mat));\n      }\n      window.__simState.setModeExternal(state.simMode);");
}

fs.writeFileSync('public/collab.js', col, 'utf8');
console.log("Fixes applied");
