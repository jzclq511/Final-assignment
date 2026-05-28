const fs = require('fs');
let text = fs.readFileSync('public/script.js', 'utf8');

// Replace autoOptBtn click listener
const oldBtn = `  document.getElementById('autoOptBtn')?.addEventListener('click', ()=>{
    doReset();
    const wc=workCells();
    const free=[];
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if(cellTypes[r][c]==='free') free.push({r,c,d:minDist(r,c,wc)});
    free.sort((a,b)=>a.d-b.d||Math.abs(a.c-COLS/2)-Math.abs(b.c-COLS/2));
    const order=['steel','steel','concrete','concrete','formwork','formwork','pipe','pipe'];
    const plan=[]; let fi=0;
    order.forEach(type=>{ if(fi<free.length) plan.push({...free[fi++],type}); });
    let i=0; const tmr=setInterval(()=>{ if(i>=plan.length){clearInterval(tmr);return;} const p=plan[i++]; if(inv[p.type]>0) place(p.r,p.c,p.type); },280);
  });`;

const newBtn = `  function generateBestPlan() {
    const wc = workCells();
    const free = [];
    for (let r=0; r<ROWS; r++) {
      for (let c=0; c<COLS; c++) {
        if (cellTypes[r][c] === 'free') {
          free.push({ r, c, d: minDist(r, c, wc), cdist: Math.abs(c - COLS/2) });
        }
      }
    }
    const plan = [];
    const used = new Set();
    const materials = ['steel', 'concrete', 'formwork', 'pipe'];
    for (const mat of materials) {
      let bestPair = null;
      let bestScore = Infinity;
      for (let i=0; i<free.length; i++) {
        if (used.has(i)) continue;
        for (let j=i+1; j<free.length; j++) {
          if (used.has(j)) continue;
          if (free[i].r === free[j].r && Math.abs(free[i].c - free[j].c) === 1) {
            let score = free[i].d + free[j].d + (free[i].cdist + free[j].cdist) * 0.1;
            if (score < bestScore) {
              bestScore = score;
              bestPair = [i, j];
            }
          }
        }
      }
      if (bestPair) {
        used.add(bestPair[0]); used.add(bestPair[1]);
        plan.push({ ...free[bestPair[0]], type: mat, matType: mat });
        plan.push({ ...free[bestPair[1]], type: mat, matType: mat });
      } else {
        let count = 0;
        const avail = free.map((f, i) => ({f, i})).filter(x => !used.has(x.i)).sort((a,b) => a.f.d - b.f.d || a.f.cdist - b.f.cdist);
        for (const item of avail) {
          used.add(item.i);
          plan.push({ ...item.f, type: mat, matType: mat });
          count++;
          if (count === 2) break;
        }
      }
    }
    return plan;
  }

  document.getElementById('autoOptBtn')?.addEventListener('click', () => {
    const plan = generateBestPlan();
    if (window.__simState && window.__simState.autoOptimize) {
      window.__simState.autoOptimize(plan);
    }
  });`;

text = text.replace(oldBtn, newBtn);

// Replace autoOptimize inside __simState
const oldAuto = `    autoOptimize: function(){
      doReset();
      var wc=workCells(), free=[];
      for(var rr=0;rr<ROWS;rr++) for(var cc=0;cc<COLS;cc++)
        if(cellTypes[rr][cc]==='free') free.push({r:rr,c:cc,d:minDist(rr,cc,wc)});
      free.sort(function(a,b){ return a.d-b.d||Math.abs(a.c-COLS/2)-Math.abs(b.c-COLS/2); });
      var order=['steel','steel','concrete','concrete','formwork','formwork','pipe','pipe'],plan=[],fi=0;
      order.forEach(function(type){ if(fi<free.length) plan.push(Object.assign({},free[fi++],{type:type})); });
      return plan;
    },`;

const newAuto = `    autoOptimize: function(plan){
      doReset();
      plan.forEach(function(p){
        if(inv[p.type]>0) place(p.r,p.c,p.type);
      });
      return plan;
    },`;

text = text.replace(oldAuto, newAuto);

fs.writeFileSync('public/script.js', text, 'utf8');
