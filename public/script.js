/* ============================================================
   SmartSite Pro ??Main JavaScript
   撌亙????雿喳? 繚 鈭???
   ============================================================ */

/* ---------- 1. NAVBAR SCROLL ---------- */
(function () {
  const nav = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });
})();


/* ---------- 2. TECH GRID CANVAS ---------- */
(function () {
  const canvas = document.getElementById('gridCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W, H, nodes, raf;

  const GRID = 80;           // grid cell size
  const NODE_COUNT = 28;     // floating nodes
  const LINK_DIST = 200;
  const ACCENT = '#00b4ff';

  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
    buildGrid();
  }

  function buildGrid() {
    // reset node positions
    nodes = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      nodes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: 2 + Math.random() * 2,
      });
    }
  }

  function drawGrid() {
    ctx.clearRect(0, 0, W, H);

    // background static grid lines
    ctx.strokeStyle = 'rgba(0,180,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += GRID) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += GRID) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // grid intersections dots
    ctx.fillStyle = 'rgba(0,180,255,0.12)';
    for (let x = 0; x < W; x += GRID) {
      for (let y = 0; y < H; y += GRID) {
        ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    // links between nearby floating nodes
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < LINK_DIST) {
          const alpha = (1 - dist / LINK_DIST) * 0.4;
          ctx.strokeStyle = `rgba(0,180,255,${alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }

    // floating nodes
    nodes.forEach(n => {
      ctx.fillStyle = ACCENT;
      ctx.shadowColor = ACCENT;
      ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    });
  }

  function update() {
    nodes.forEach(n => {
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < 0 || n.x > W) n.vx *= -1;
      if (n.y < 0 || n.y > H) n.vy *= -1;
    });
  }

  function loop() {
    update();
    drawGrid();
    raf = requestAnimationFrame(loop);
  }

  window.addEventListener('resize', () => { clearTimeout(window._resizeTimer); window._resizeTimer = setTimeout(resize, 150); });
  resize();
  loop();
})();


/* ---------- 3. HERO STAT COUNTER (on load) ---------- */
(function () {
  function animateCount(el, target, duration = 1800) {
    const start = performance.now();
    function step(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased);
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // hero numbers run after a short delay
  window.addEventListener('load', () => {
    setTimeout(() => {
      document.querySelectorAll('.hero-stats .stat-num').forEach(el => {
        animateCount(el, +el.dataset.target, 2000);
      });
    }, 600);
  });
})();


/* ---------- 4. SCROLL REVEAL ---------- */
(function () {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
})();


/* ---------- 5. METRIC RING + COUNTER ---------- */
(function () {
  const CIRCUMFERENCE = 2 * Math.PI * 52; // r=52 => ~326.7

  function animateRing(card) {
    const fill = card.querySelector('.ring-fill');
    const counter = card.querySelector('.counter');
    if (!fill || !counter) return;

    const pct = +fill.dataset.pct;
    const target = +counter.dataset.target;

    // ring
    const offset = CIRCUMFERENCE - (pct / 100) * CIRCUMFERENCE;
    fill.style.strokeDashoffset = offset;

    // number
    const start = performance.now();
    const duration = 1600;
    function step(now) {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      counter.textContent = Math.round(target * eased);
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateRing(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  document.querySelectorAll('.metric-card').forEach(c => observer.observe(c));
})();


/* ---------- 6. SMOOTH ACTIVE NAV ---------- */
(function () {
  const sections = document.querySelectorAll('section[id], footer[id]');
  const links    = document.querySelectorAll('.nav-links a');

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        links.forEach(a => {
          a.style.color = a.getAttribute('href') === `#${id}`
            ? 'var(--accent)' : '';
        });
      }
    });
  }, { threshold: 0.4 });

  sections.forEach(s => io.observe(s));
})();


/* ---------- 7. CURSOR GLOW (desktop only) ---------- */
(function () {
  if (window.matchMedia('(pointer: coarse)').matches) return;

  const glow = document.createElement('div');
  glow.style.cssText = `
    pointer-events:none;
    position:fixed; top:0; left:0;
    width:180px; height:180px;
    border-radius:50%;
    background: radial-gradient(circle, rgba(0,180,255,0.06) 0%, transparent 65%);
    transform: translate(-50%,-50%);
    transition: transform 0.08s linear;
    z-index:9998;
  `;
  document.body.appendChild(glow);

  window.addEventListener('mousemove', e => {
    glow.style.left = e.clientX + 'px';
    glow.style.top  = e.clientY + 'px';
  }, { passive: true });
})();


/* ---------- 8. INTERACTIVE SIMULATOR ---------- */
(function () {
  const COLS = 8, ROWS = 6;
  const T = { FREE:'free', WORK:'work', EXIT:'exit', CORR:'corridor' };
  let matLabel = { steel:"鋼筋", concrete:"混凝土", formwork:"模板", pipe:"管線" };
  let matFreq  = { steel:3, concrete:3, formwork:2, pipe:1 };

  function makeDefault() {
    const g = Array.from({length:ROWS}, () => Array(COLS).fill(T.FREE));
    for (let c=0;c<COLS;c++) g[ROWS-1][c] = (c===0||c===COLS-1) ? T.EXIT : T.WORK;
    for (let r=0;r<ROWS-1;r++) { g[r][0]=T.CORR; g[r][COLS-1]=T.CORR; }
    return g;
  }

  let cellTypes = makeDefault();
  const cells = Array.from({length:ROWS}, () => Array(COLS).fill(null));
  const inv = { steel:2, concrete:2, formwork:2, pipe:2 };
  let simMode = 'layout', selType = T.WORK, painting = false, dragType = null, dragSource = null;
  
  // Undo/Redo stack
  const undoStack = [];
  const redoStack = [];
  let _restoring = false;
  function saveSnapshot() {
    if (_restoring) return; // don't save during undo/redo restore
    undoStack.push({ cells: cells.map(r => [...r]), inv: {...inv} });
    if (undoStack.length > 50) undoStack.shift();
    redoStack.length = 0;
  }
  function undo() {
    if (!undoStack.length) return;
    redoStack.push({ cells: cells.map(r => [...r]), inv: {...inv} });
    const snap = undoStack.pop();
    _restoring = true;
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cells[r][c]=snap.cells[r][c];
    Object.assign(inv, snap.inv);
    _restoring = false;
    buildGrid(); updateCounters(); updateScores();
    if (heatmapVisible) drawHeatmap();
  }
  function redo() {
    if (!redoStack.length) return;
    undoStack.push({ cells: cells.map(r => [...r]), inv: {...inv} });
    const snap = redoStack.pop();
    _restoring = true;
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cells[r][c]=snap.cells[r][c];
    Object.assign(inv, snap.inv);
    _restoring = false;
    buildGrid(); updateCounters(); updateScores();
    if (heatmapVisible) drawHeatmap();
  }
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
  });
  
  // Heatmap state
  let heatmapVisible = false;

let matColor = {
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
        dragSource = null;
      });
      tool.addEventListener('dragend', e => {
        e.target.style.opacity = '1';
        dragType = null;
        dragSource = null;
      });
      tool.addEventListener('click', () => {
        document.querySelectorAll('.mat-tool').forEach(el=>el.classList.remove('active'));
        tool.classList.add('active');
        dragType = key;
      });
      box.appendChild(tool);
    }
  }


  // ?? MODE BAR ??
  const btnLayout  = document.getElementById('modeLayoutBtn');
  const btnPlace   = document.getElementById('modePlaceBtn');
  const palette    = document.getElementById('layoutPalette');
  const toolboxEl  = document.querySelector('.sim-left .toolbox');
  const actionsEl  = document.querySelector('.sim-actions');
  const tipEl      = document.getElementById('modeTip');

  function setMode(m) {
    simMode = m;
    btnLayout.classList.toggle('active', m==='layout');
    btnPlace.classList.toggle('active',  m==='place');
    if (palette)   palette.style.display   = m==='layout' ? '' : 'none';
    if (toolboxEl) toolboxEl.style.display = m==='place'  ? '' : 'none';
    if (actionsEl) actionsEl.style.display = m==='place'  ? '' : 'none';
    if (tipEl) tipEl.textContent = m==='layout'
      ? '先繪製工地格網配置，再放置材料'
      : '點擊下方材料，拖曳至格網中放置';
    if (m==='place') { for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cells[r][c]=null;
      for(const k in matLabel) inv[k]=2; }
    buildGrid();
    updateCounters();
    updateScores();
  }

  btnLayout?.addEventListener('click', () => setMode('layout'));
  btnPlace?.addEventListener('click', () => {
    const hasWork = cellTypes.some(row=>row.some(t=>t===T.WORK));
    const hasFree = cellTypes.some(row=>row.some(t=>t===T.FREE));
    if (!hasWork) { alert('請至少設定一個施工區'); return; }
    if (!hasFree) { alert('請至少設定一個可配置區'); return; }
    setMode('place');
  });

  document.querySelectorAll('.lp-btn').forEach(b => b.addEventListener('click', () => {
    selType = b.dataset.ctype;
    document.querySelectorAll('.lp-btn').forEach(x=>x.classList.remove('lp-active'));
    b.classList.add('lp-active');
  }));

  document.getElementById('resetLayoutBtn')?.addEventListener('click', () => {
    cellTypes = makeDefault(); buildGrid();
  });
  document.getElementById('confirmLayoutBtn')?.addEventListener('click', () => {
    const hasWork = cellTypes.some(row=>row.some(t=>t===T.WORK));
    const hasFree = cellTypes.some(row=>row.some(t=>t===T.FREE));
    if (!hasWork) { alert('請至少設定一個施工區'); return; }
    if (!hasFree) { alert('請至少設定一個可配置區'); return; }
    setMode('place');
  });

  // ?? BUILD GRID ??
  const cellLbl = { work:'施工區', exit:'安全出口', corridor:'安全走廊', free:'' };

  function buildGrid() {
    const grid = document.getElementById('siteGrid');
    if (!grid) return;
    grid.innerHTML = '';
    for (let r=0;r<ROWS;r++) {
      for (let c=0;c<COLS;c++) {
        const ct = cellTypes[r][c];
        const cell = document.createElement('div');
        cell.className = 'grid-cell ' + ct;
        cell.dataset.r = r; cell.dataset.c = c;
        if (simMode==='layout') {
          cell.textContent = cellLbl[ct]||'';
          cell.addEventListener('mousedown', onPaintStart);
          cell.addEventListener('mouseenter', onPaintDrag);
        } else {
          if (ct!==T.FREE) { cell.textContent = cellLbl[ct]||''; }
          else {
            cell.addEventListener('dragover',  onDragOver);
            cell.addEventListener('dragleave', onDragLeave);
            cell.addEventListener('drop',      onDrop);
            cell.addEventListener('dblclick',  onRemove);
            if (cells[r][c]) addChip(cell, cells[r][c]);
          }
        }
        grid.appendChild(cell);
      }
    }
  }

  // ?? LAYOUT PAINT ??
  function onPaintStart(e) { e.preventDefault(); painting=true; paint(this); }
  function onPaintDrag()   { if (painting) paint(this); }
  document.addEventListener('mouseup', ()=>{ painting=false; });

  function paint(el) {
    const r=+el.dataset.r, c=+el.dataset.c;
    cellTypes[r][c] = selType;
    el.className = 'grid-cell ' + selType;
    el.textContent = cellLbl[selType]||'';
    el.classList.add('just-painted');
    setTimeout(()=>el.classList.remove('just-painted'), 300);
  }

  // ?? CHIP ??
  function addChip(el, mat) {
    const chip = document.createElement('div');
    chip.className = `chip chip-${mat}`;
    chip.innerHTML = `<span>${matLabel[mat]}</span>`;
    chip.draggable = true;
    chip.addEventListener('dragstart', e => {
      dragType = mat;
      dragSource = { r: +el.dataset.r, c: +el.dataset.c };
      e.dataTransfer.setData('text/plain', mat);
      e.dataTransfer.effectAllowed = 'move';
      e.stopPropagation();
      setTimeout(() => chip.style.opacity = '0.5', 0);
    });
    chip.addEventListener('dragend', e => {
      chip.style.opacity = '1';
      dragType = null;
      dragSource = null;
    });
    el.appendChild(chip);
  }
  function getCellEl(r,c) {
    return document.querySelector(`#siteGrid .grid-cell[data-r="${r}"][data-c="${c}"]`);
  }
  function renderChip(r,c) {
    const el=getCellEl(r,c); if(!el) return;
    el.innerHTML=''; if(cells[r][c]) addChip(el, cells[r][c]);
  }

  // ?? DRAG ??
  document.querySelectorAll('.mat-tool').forEach(t => {
    t.addEventListener('dragstart', e=>{ dragType=t.dataset.type; e.dataTransfer.effectAllowed='copy'; });
    t.addEventListener('dragend',   ()=>{ dragType=null; });
  });
  function onDragOver(e) {
    const r=+this.dataset.r, c=+this.dataset.c;
    if (!dragSource && cells[r][c]) return; // Cannot drop new items on occupied cells
    e.preventDefault(); 
    e.dataTransfer.dropEffect = dragSource ? 'move' : 'copy'; 
    this.classList.add('drag-over'); 
  }
  function onDragLeave() { this.classList.remove('drag-over'); }
  function onDrop(e) {
    e.preventDefault(); this.classList.remove('drag-over');
    const r=+this.dataset.r, c=+this.dataset.c;
    if (!dragType) return;

    if (dragSource) {
      if (dragSource.r === r && dragSource.c === c) return;
      const sMat = cells[dragSource.r][dragSource.c];
      const tMat = cells[r][c];
      
      if (tMat) {
        window.__simState.removeAt(dragSource.r, dragSource.c);
        window.__simState.removeAt(r, c);
        window.__simState.place(dragSource.r, dragSource.c, tMat);
        window.__simState.place(r, c, sMat);
      } else {
        window.__simState.removeAt(dragSource.r, dragSource.c);
        window.__simState.place(r, c, sMat);
      }
      return;
    }

    if (cells[r][c] || inv[dragType]<=0) return;
    window.__simState.place(r,c,dragType);
  }
  function onRemove() {
    const r=+this.dataset.r, c=+this.dataset.c;
    if (!cells[r][c]) return;
    saveSnapshot();
    inv[cells[r][c]]++; cells[r][c]=null;
    renderChip(r,c); updateCounters(); updateScores();
    if (heatmapVisible) drawHeatmap();
  }
  function place(r,c,type) {
    saveSnapshot();
    cells[r][c]=type; inv[type]--;
    renderChip(r,c);
    const el=getCellEl(r,c);
    el?.classList.add('placing'); setTimeout(()=>el?.classList.remove('placing'),400);
    updateCounters(); updateScores();
    if (heatmapVisible) drawHeatmap();
  }
  function updateCounters() {
    for (const k in inv) {
      const el = document.getElementById("cnt_" + k);
      if (el) el.textContent = "×" + inv[k];
    }
    document.querySelectorAll('.mat-tool').forEach(t=>t.classList.toggle('exhausted',inv[t.dataset.type]<=0));
  }

  // ?? SCORING ??
  function workCells() {
    const w=[];
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if(cellTypes[r][c]===T.WORK) w.push({r,c});
    return w;
  }
  function minDist(r,c,wc) { return wc.length ? Math.min(...wc.map(w=>Math.abs(r-w.r)+Math.abs(c-w.c))) : 0; }

  function calcScores() {
    const wc = workCells();
    const placed=[];
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if(cells[r][c]&&cellTypes[r][c]===T.FREE) placed.push({r,c,type:cells[r][c]});
    if (!placed.length) return null;
    const maxMD = ROWS+COLS-2;
    const totalDist = placed.reduce((s,p)=>s+minDist(p.r,p.c,wc)*matFreq[p.type], 0);
    const maxDist   = placed.reduce((s,p)=>s+maxMD*matFreq[p.type], 0);
    const distScore = Math.round(100-(totalDist/Math.max(maxDist,1))*100);
    let conflicts=0;
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS-1;c++) if(cells[r][c]&&cells[r][c+1]&&cells[r][c]!==cells[r][c+1]) conflicts++;
    const conflictScore = Math.max(0,100-conflicts*22);
    let blocked=0;
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if((cellTypes[r][c]===T.CORR||cellTypes[r][c]===T.EXIT)&&cells[r][c]) blocked++;
    const safetyScore = Math.max(0,100-blocked*35);
    let clBonus=0;
    placed.forEach(p=>{ if(p.c>0&&cells[p.r][p.c-1]===p.type) clBonus+=10; if(Math.abs(p.c-COLS/2)<2) clBonus+=3; });
    const effScore = Math.min(100,40+clBonus);
    const overall = Math.round(distScore*.35+conflictScore*.25+safetyScore*.25+effScore*.15);
    return {dist:distScore,conflict:conflictScore,safety:safetyScore,eff:effScore,overall};
  }

  function updateScores() {
    const s=calcScores(); const CIRC=314.16;
    if (!s) {
      document.getElementById('overallNum').textContent='0';
      document.getElementById('ovStatus').textContent='尚未配置材料';
      document.getElementById('orProg').style.strokeDashoffset=CIRC;
      document.getElementById('gradeChip').className='grade-chip';
      document.getElementById('gradeChip').textContent='—';
      ['Dist','Conf','Safe','Eff'].forEach(k=>{
        document.getElementById(`num${k}`).textContent='0';
        document.getElementById(`bar${k}`).style.width='0%';
      });
      document.getElementById('aiMsg').textContent='請拖曳材料至工地格網，AI 將即時分析您的配置方案並給出優化建議。';
      return;
    }
    const prog=document.getElementById('orProg');
    prog.style.strokeDashoffset=CIRC-(s.overall/100)*CIRC;
    prog.style.stroke=s.overall>=80?'#00d68f':s.overall>=60?'#00b4ff':s.overall>=40?'#ffc947':'#ff4757';
    animNum(document.getElementById('overallNum'),s.overall);
    const chip=document.getElementById('gradeChip');
    if(s.overall>=80){chip.textContent='A 優秀';chip.className='grade-chip grade-a';}
    else if(s.overall>=60){chip.textContent='B 良好';chip.className='grade-chip grade-b';}
    else if(s.overall>=40){chip.textContent='C 尚可';chip.className='grade-chip grade-c';}
    else{chip.textContent='D 需改善';chip.className='grade-chip grade-d';}
    document.getElementById('ovStatus').textContent=['配置極度危險','配置不甚理想','配置良好','配置優秀！'][Math.min(3,Math.floor(s.overall/25))];
    setBar('Dist',s.dist); setBar('Conf',s.conflict); setBar('Safe',s.safety); setBar('Eff',s.eff);
    generateAdvice(s);
  }

  function setBar(k,v){ document.getElementById(`num${k}`).textContent=v; document.getElementById(`bar${k}`).style.width=v+'%'; }
  function animNum(el,target){ const s=performance.now(),from=+el.textContent||0; (function step(now){ const t=Math.min((now-s)/400,1); el.textContent=Math.round(from+(target-from)*t); if(t<1) requestAnimationFrame(step); })(s); }

  function generateAdvice(s) {
    const tips=[];
    if(s.dist<60)     tips.push('建議將高頻使用的材料盡量靠近施工區，以大幅縮短搬運距離。');
    if(s.conflict<60) tips.push('不同材料的搬運路徑出現交叉，容易造成動線衝突。');
    if(s.safety<70)   tips.push('安全走廊或出口受到材料阻擋，這會顯著提升安全風險！');
    if(s.eff<60)      tips.push('同類材料分散放置會降低尋找效率，建議集中放置。');
    if(s.overall>=80) tips.push('您的配置非常優秀！兼顧了搬運距離、動線衝突與安全規範。');
    document.getElementById('aiMsg').textContent=tips.length?tips[0]:'目前的配置表現良好，可嘗試微調材料位置以達到更高評分。';
  }

  // ?? AUTO-OPTIMIZE ??
  function generateBestPlan() {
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
    const materials = Object.keys(matLabel).sort((a,b) => matFreq[b] - matFreq[a]);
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
        const avail = free.map((f, idx) => ({f, idx})).filter(x => !used.has(x.idx)).sort((a,b) => a.f.d - b.f.d || a.f.cdist - b.f.cdist);
        for (const item of avail) {
          used.add(item.idx);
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
  });

  // ?€?€ RESET ?€?€
  document.getElementById('resetBtn')?.addEventListener('click', doReset);
  function doReset(){ for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cells[r][c]=null; for(const k in matLabel) inv[k]=2; buildGrid();updateCounters();updateScores(); }

  // ?€?€ INIT ?€?€
  renderMatTools();
  setMode('layout');

  // HEATMAP
  function drawHeatmap() {
    const grid = document.getElementById('siteGrid');
    if (!grid) return;
    let existing = document.getElementById('heatmapCanvas');
    if (!existing) {
      existing = document.createElement('canvas');
      existing.id = 'heatmapCanvas';
      existing.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:12px;z-index:10;';
      const wrap = document.querySelector('.grid-wrap');
      if (wrap) { wrap.style.position = 'relative'; wrap.appendChild(existing); }
    }
    const wc = workCells();
    const maxMD = ROWS + COLS - 2;
    let heat = [];
    for(let r=0;r<ROWS;r++) { heat[r]=[]; for(let c=0;c<COLS;c++) { const mat=cells[r][c]; heat[r][c] = mat ? (matFreq[mat]||1) * (1 - minDist(r,c,wc)/maxMD) : 0; } }
    const W = grid.offsetWidth, H = grid.offsetHeight;
    existing.width = W; existing.height = H;
    const ctx = existing.getContext('2d');
    ctx.clearRect(0,0,W,H);
    const cellW = W/COLS, cellH = H/ROWS;
    const maxH = Math.max(...heat.flat(), 0.001);
    for(let r=0;r<ROWS;r++) { for(let c=0;c<COLS;c++) {
      if(heat[r][c]<=0) continue;
      const intensity = heat[r][c]/maxH;
      const alpha = intensity * 0.55;
      const h = Math.round(120 - intensity*120); // green->yellow->red
      ctx.fillStyle = `hsla(${h},100%,55%,${alpha})`;
      ctx.fillRect(c*cellW+4, r*cellH+4, cellW-8, cellH-8);
    }}
  }
  function clearHeatmap() {
    const c = document.getElementById('heatmapCanvas');
    if (c) c.getContext('2d').clearRect(0,0,c.width,c.height);
  }
  document.getElementById('heatmapBtn')?.addEventListener('click', function() {
    heatmapVisible = !heatmapVisible;
    this.classList.toggle('active', heatmapVisible);
    this.textContent = heatmapVisible ? '🔥 隱藏熱度圖' : '🔥 熱度圖';
    heatmapVisible ? drawHeatmap() : clearHeatmap();
  });




  // expose __simState for collab.js
  window.__simState = window.__simState || {};
  Object.defineProperties(window.__simState, {
    cellTypes: { get: () => cellTypes, set: (v) => { for(let rr=0;rr<ROWS;rr++) for(let cc=0;cc<COLS;cc++) cellTypes[rr][cc]=v[rr][cc]; } },
    cells: { get: () => cells, set: (v) => { for(let rr=0;rr<ROWS;rr++) for(let cc=0;cc<COLS;cc++) cells[rr][cc]=v[rr][cc]; } },
    inventory: { get: () => inv, set: (v) => { Object.assign(inv, v); } },
    simMode: { get: () => simMode }
  });
  Object.assign(window.__simState, {

    paint: function(r,c,ctype){
      cellTypes[r][c]=ctype;
      var el=getCellEl(r,c);
      if(el){ el.className="grid-cell "+ctype; if(matColor[ctype]) el.style.background = matColor[ctype]; else el.style.background = ""; el.textContent=cellLbl[ctype]||''; el.classList.add('just-painted'); setTimeout(function(){el.classList.remove('just-painted');},300); }
    },
    place: function(r,c,type){ place(r,c,type); },
    removeAt: function(r,c){
      if(!cells[r][c]) return;
      inv[cells[r][c]]++; cells[r][c]=null;
      renderChip(r,c); updateCounters(); updateScores();
    },
    setMode: function(m){ setMode(m); },
    setModeExternal: function(m){ simMode=m; buildGrid(); updateCounters(); updateScores(); },
    autoOptimize: function(plan){
      doReset();
      plan.forEach(function(p){
        if(inv[p.type]>0) place(p.r,p.c,p.type);
      });
      return plan;
    },
    doReset: function(){ doReset(); },
    buildGrid: function(){ buildGrid(); },
    rebuildGridCell: function(r,c,reason){
      var ct=cellTypes[r][c], el=getCellEl(r,c);
      el.className="grid-cell "+ct; if(matColor[ct]) el.style.background = matColor[ct]; else el.style.background = ""; el.textContent=cellLbl[ct]||'';
      if(reason==='remote'){ el.classList.add('remote-painted'); setTimeout(function(){el.classList.remove('remote-painted');},500); }
    },
    renderChip: function(r,c){ renderChip(r,c); },
    syncInventoryFromServer: function(v){ Object.assign(inv,v); },
    updateCounters: function(){ updateCounters(); },
    updateScores: function(){ updateScores(); },
  });

  window.__simState.addCustomMaterial = function(mat) {
    matLabel[mat.id] = mat.name;
    matFreq[mat.id] = mat.freq;
    matColor[mat.id] = mat.color;
    if (!(mat.id in inv)) inv[mat.id] = 2;
    renderMatTools();
  };

  document.getElementById('undoBtn')?.addEventListener('click', undo);
  document.getElementById('redoBtn')?.addEventListener('click', redo);
})();




/* ---------- 9. DATA ANALYTICS CHARTS ---------- */
(function () {
  const BG    = '#111a28';
  const GRID_COLOR = 'rgba(0,180,255,0.07)';
  const TEXT_COLOR = '#4a6080';
  const FONT  = "500 11px 'Inter', sans-serif";

  // --- Chart filter helper ---
  function getCheckedMaterials() {
    const checks = document.querySelectorAll('.cf-check:checked');
    if (!checks.length) return ['鋼筋', '混凝土', '模板', '管線'];
    return Array.from(checks).map(c => c.value);
  }

  // --- Chart 1: Grouped Bar — Transport Distance ---
  function drawDistChart() {
    const canvas = document.getElementById('distChart');
    if (!canvas) return;
    const W = canvas.offsetWidth; canvas.width = W;
    const H = canvas.height;
    const ctx = canvas.getContext('2d');

    const allLabels = ['鋼筋', '混凝土', '模板', '管線'];
    const allBefore = [92, 88, 78, 65];
    const allAfter  = [54, 50, 48, 43];
    const active = getCheckedMaterials();
    const labels = allLabels.filter(l => active.includes(l));
    const before = allBefore.filter((_, i) => active.includes(allLabels[i]));
    const after  = allAfter.filter((_, i) => active.includes(allLabels[i]));
    if (!labels.length) { ctx.clearRect(0, 0, W, H); return; }
    const maxVal = 110;

    const pad = { top: 20, right: 20, bottom: 36, left: 48 };
    const cW  = W - pad.left - pad.right;
    const cH  = H - pad.top  - pad.bottom;
    const groupW = cW / labels.length;
    const barW   = groupW * 0.3;

    ctx.clearRect(0, 0, W, H);

    // Grid lines
    for (let i = 0; i <= 5; i++) {
      const y = pad.top + cH - (cH * i / 5);
      ctx.strokeStyle = GRID_COLOR; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + cW, y); ctx.stroke();
      ctx.fillStyle = TEXT_COLOR; ctx.font = FONT; ctx.textAlign = 'right';
      ctx.fillText((maxVal * i / 5) + 'm', pad.left - 6, y + 4);
    }

    // Bars
    labels.forEach((lbl, i) => {
      const cx = pad.left + groupW * i + groupW / 2;
      const xB = cx - barW - 3;
      const xA = cx + 3;

      // Before
      const hB = (before[i] / maxVal) * cH;
      const gB = ctx.createLinearGradient(0, pad.top + cH - hB, 0, pad.top + cH);
      gB.addColorStop(0, 'rgba(255,71,87,0.9)');
      gB.addColorStop(1, 'rgba(255,71,87,0.2)');
      ctx.fillStyle = gB;
      roundRect(ctx, xB, pad.top + cH - hB, barW, hB, 4);
      ctx.fill();

      // After
      const hA = (after[i] / maxVal) * cH;
      const gA = ctx.createLinearGradient(0, pad.top + cH - hA, 0, pad.top + cH);
      gA.addColorStop(0, 'rgba(0,180,255,0.9)');
      gA.addColorStop(1, 'rgba(0,180,255,0.2)');
      ctx.fillStyle = gA;
      roundRect(ctx, xA, pad.top + cH - hA, barW, hA, 4);
      ctx.fill();

      // Label
      ctx.fillStyle = TEXT_COLOR; ctx.font = FONT; ctx.textAlign = 'center';
      ctx.fillText(lbl, cx, pad.top + cH + 18);

      // Value labels
      ctx.fillStyle = 'rgba(255,71,87,0.9)'; ctx.font = '500 10px Inter';
      ctx.fillText(before[i]+'m', xB + barW / 2, pad.top + cH - hB - 5);
      ctx.fillStyle = 'rgba(0,180,255,0.9)';
      ctx.fillText(after[i]+'m', xA + barW / 2, pad.top + cH - hA - 5);
    });
  }

  // --- Chart 2: Horizontal Bar — Time Savings ---
  function drawTimeChart() {
    const canvas = document.getElementById('timeChart');
    if (!canvas) return;
    const W = canvas.offsetWidth; canvas.width = W;
    const H = canvas.height;
    const ctx = canvas.getContext('2d');

    const phases = ['基礎工程', '結構工程', '機電工程', '裝修工程', '完工點交'];
    const savings = [28, 45, 52, 38, 22]; // percent
    const pad = { top: 10, right: 60, bottom: 10, left: 70 };
    const cW  = W - pad.left - pad.right;
    const cH  = H - pad.top  - pad.bottom;
    const barH  = (cH / phases.length) * 0.45;
    const gapH  = cH / phases.length;

    ctx.clearRect(0, 0, W, H);

    phases.forEach((ph, i) => {
      const y = pad.top + gapH * i + (gapH - barH) / 2;
      const pct = savings[i];
      const barLen = (pct / 60) * cW;

      // Track
      ctx.fillStyle = 'rgba(0,255,208,0.05)';
      roundRect(ctx, pad.left, y, cW, barH, 4); ctx.fill();

      // Bar
      const g = ctx.createLinearGradient(pad.left, 0, pad.left + barLen, 0);
      g.addColorStop(0, 'rgba(0,255,208,0.8)');
      g.addColorStop(1, 'rgba(0,180,255,0.9)');
      ctx.fillStyle = g;
      roundRect(ctx, pad.left, y, barLen, barH, 4); ctx.fill();

      // Phase label
      ctx.fillStyle = TEXT_COLOR; ctx.font = FONT; ctx.textAlign = 'right';
      ctx.fillText(ph, pad.left - 8, y + barH / 2 + 4);

      // Percentage
      ctx.fillStyle = '#00ffd0'; ctx.font = '700 12px Inter'; ctx.textAlign = 'left';
      ctx.fillText(pct + '%', pad.left + barLen + 8, y + barH / 2 + 4);
    });
  }

  // --- Chart 3: Area Line — Risk Index ---
  function drawRiskChart() {
    const canvas = document.getElementById('riskChart');
    if (!canvas) return;
    const W = canvas.offsetWidth; canvas.width = W;
    const H = canvas.height;
    const ctx = canvas.getContext('2d');

    const weeks  = ['W1','W2','W3','W4','W5','W6','W7','W8','W9','W10','W11','W12'];
    const before = [30, 42, 58, 72, 68, 80, 85, 78, 70, 65, 55, 48];
    const after  = [20, 25, 22, 18, 16, 14, 12, 13, 11, 10,  9,  8];
    const maxVal = 100;

    const pad = { top: 16, right: 20, bottom: 30, left: 44 };
    const cW  = W - pad.left - pad.right;
    const cH  = H - pad.top  - pad.bottom;
    const n   = weeks.length;
    const step = cW / (n - 1);

    ctx.clearRect(0, 0, W, H);

    // Grid
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + cH - (i / 4) * cH;
      ctx.strokeStyle = GRID_COLOR; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + cW, y); ctx.stroke();
      ctx.fillStyle = TEXT_COLOR; ctx.font = FONT; ctx.textAlign = 'right';
      ctx.fillText(maxVal * i / 4, pad.left - 6, y + 4);
    }

    // Week labels
    weeks.forEach((w, i) => {
      if (i % 2 === 0) {
        ctx.fillStyle = TEXT_COLOR; ctx.font = FONT; ctx.textAlign = 'center';
        ctx.fillText(w, pad.left + step * i, pad.top + cH + 18);
      }
    });

    function drawArea(data, color, fillColor) {
      ctx.beginPath();
      ctx.moveTo(pad.left, pad.top + cH - (data[0] / maxVal) * cH);
      data.forEach((v, i) => ctx.lineTo(pad.left + step * i, pad.top + cH - (v / maxVal) * cH));
      ctx.lineTo(pad.left + step * (n - 1), pad.top + cH);
      ctx.lineTo(pad.left, pad.top + cH);
      ctx.closePath();
      ctx.fillStyle = fillColor; ctx.fill();
      
      ctx.beginPath();
      data.forEach((v, i) => {
        const x = pad.left + step * i;
        const y = pad.top + cH - (v / maxVal) * cH;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
    }

    drawArea(before, '#ff4757', 'rgba(255,71,87,0.12)');
    drawArea(after,  '#00d68f', 'rgba(0,214,143,0.12)');
  }

  // Helper: rounded rectangle
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  // Trigger on scroll
  let chartsDrawn = false;
  const io = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting) && !chartsDrawn) {
      chartsDrawn = true;
      setTimeout(() => {
        drawDistChart();
        drawTimeChart();
        drawRiskChart();
      }, 200);
    }
  }, { threshold: 0.2 });

  const analysisEl = document.getElementById('analysis');
  if (analysisEl) io.observe(analysisEl);

  window.addEventListener('resize', () => {
    clearTimeout(window._chartTimer);
    window._chartTimer = setTimeout(() => {
      if (chartsDrawn) { drawDistChart(); drawTimeChart(); drawRiskChart(); }
    }, 200);
  });

  // Wire filter checkboxes
  document.querySelectorAll('.cf-check').forEach(cb => {
    cb.addEventListener('change', () => {
      if (chartsDrawn) drawDistChart();
    });
  });

})();


/* ---------- 10. GANTT CHART ---------- */
(function () {
  let PHASES = [
    { name: '現場調查 & BIM 建置', color: '#3d8bff' },
    { name: '基礎工程',             color: '#8b5cf6' },
    { name: '結構工程',             color: '#ff6b35' },
    { name: '機電工程',             color: '#ffc947' },
    { name: '裝修工程',           color: '#00d68f' },
  ];

  // [start_week, duration_weeks] — 0-indexed, out of 12 weeks
  let BEFORE = [[0,2],[1,4],[4,3],[6,3],[8,4]];
  let AFTER  = [[0,2],[1,3],[3,3],[5,2],[7,3]];

  let mode = 'before';

  function drawGantt(data) {
    const total = Math.max(...data.map(x => x[0] + x[1]));
    const saved = 14 - total; // Assume original was 14 weeks or whatever, we can just say 14
    const td = document.getElementById("ganttTotalDays");
    if(td) td.innerHTML = `總工期：<strong>${total * 7}天 (${total}週)</strong>`;
    const ts = document.getElementById("ganttSaved");
    if(ts) ts.innerHTML = `節省：<strong class="danger">${Math.max(0, saved) * 7}天</strong>`;

    const canvas = document.getElementById('ganttCanvas');
    if (!canvas) return;
    const W = canvas.parentElement.offsetWidth - 28;
    canvas.width  = Math.max(W, 500);
    canvas.height = PHASES.length * 52 + 50;
    const H = canvas.height;
    const ctx = canvas.getContext('2d');

    const WEEKS  = 12;
    const padL   = 140;
    const padR   = 20;
    const padT   = 40;
    const padB   = 10;
    const cW     = canvas.width - padL - padR;
    const cH     = H - padT - padB;
    const rowH   = cH / PHASES.length;
    const weekW  = cW / WEEKS;

    ctx.clearRect(0, 0, canvas.width, H);

    // Week headers
    for (let w = 0; w <= WEEKS; w++) {
      const x = padL + weekW * w;
      ctx.strokeStyle = 'rgba(0,180,255,0.08)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, H - padB); ctx.stroke();
      if (w < WEEKS) {
        ctx.fillStyle = '#4a6080';
        ctx.font = "500 10px 'Inter', sans-serif";
        ctx.textAlign = 'center';
        ctx.fillText('W' + (w + 1), x + weekW / 2, padT - 10);
      }
    }

    // Phase rows
    PHASES.forEach((ph, i) => {
      const y    = padT + rowH * i;
      const [s, d] = data[i];
      const x1   = padL + s * weekW;
      const bw   = d * weekW;
      const bh   = 16;
      const by   = y + (rowH - bh) / 2;

      // Row bg
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,180,255,0.02)' : 'transparent';
      ctx.fillRect(0, y, canvas.width, rowH);

      // Phase name
      ctx.fillStyle = '#8aa8c8';
      ctx.font = "500 11px 'Inter','Noto Sans TC',sans-serif";
      ctx.textAlign = 'right';
      ctx.fillText(ph.name, padL - 10, by + bh / 2 + 4);

      // Bar gradient
      const g = ctx.createLinearGradient(x1, 0, x1 + bw, 0);
      g.addColorStop(0, ph.color);
      g.addColorStop(1, ph.color + '99');
      ctx.fillStyle = g;
      ctx.shadowColor = ph.color;
      ctx.shadowBlur  = 8;
      roundRect(ctx, x1, by, bw, bh, 5);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Duration label
      ctx.fillStyle = '#fff';
      ctx.font = "700 10px 'Inter', sans-serif";
      ctx.textAlign = 'center';
      if (bw > 30) ctx.fillText(d + 'W', x1 + bw / 2, by + bh / 2 + 4);
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function updateSummary() {
    const data = mode === 'before' ? BEFORE : AFTER;
  const sliders = [
    { id: 'rArea',    valId: 'vArea',    unit: ' m²',   fmt: v => v },
    { id: 'rWorkers', valId: 'vWorkers', unit: ' 人',   fmt: v => v },
    { id: 'rDays',    valId: 'vDays',    unit: ' 天',   fmt: v => v },
    { id: 'rWage',    valId: 'vWage',    unit: ' 元',   fmt: v => (+v).toLocaleString() },
  ];
    document.getElementById('ganttSaved').innerHTML =
      `蝭??<strong class="danger">${Math.max(0, saved) * 7}憭?/strong>`;
  }

  function buildPhaseLegend() {
    const wrap = document.getElementById('ganttPhases');
    if (!wrap) return;
    wrap.innerHTML = PHASES.map(p =>
      `<span class="gphase"><span class="gphase-dot" style="background:${p.color}"></span>${p.name}</span>`
    ).join('');
  }

  function render() {
    drawGantt(mode === 'before' ? BEFORE : AFTER);
  }

  // Tab buttons
  document.querySelectorAll('.gtab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.gtab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      mode = btn.dataset.mode;
      render();
    });
  });

  // Scroll trigger
  const io = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) { render(); io.disconnect(); }
  }, { threshold: 0.15 });

  const schedEl = document.getElementById('schedule');
  if (schedEl) { io.observe(schedEl); buildPhaseLegend(); }

  window.addEventListener('resize', () => {
    clearTimeout(window._ganttTimer);
    window._ganttTimer = setTimeout(render, 200);
  });

  // Editor Logic
  const ganttModal = document.getElementById('ganttModalOverlay');
  const ganttEditorList = document.getElementById('ganttEditorList');
  document.getElementById('editGanttBtn')?.addEventListener('click', () => {
    renderGanttEditor();
    ganttModal.style.display = 'flex';
  });
  document.getElementById('cancelGanttBtn')?.addEventListener('click', () => {
    ganttModal.style.display = 'none';
  });
  document.getElementById('addGanttPhaseBtn')?.addEventListener('click', () => {
    PHASES.push({ name: '新施工項目', color: '#8aa8c8' });
    BEFORE.push([0, 1]);
    AFTER.push([0, 1]);
    renderGanttEditor();
  });
  
  document.getElementById('saveGanttBtn')?.addEventListener('click', () => {
    const rows = ganttEditorList.querySelectorAll('.g-edit-row');
    const newPhases = [];
    const newBefore = [];
    const newAfter = [];
    rows.forEach(row => {
      newPhases.push({
        name: row.querySelector('.g-name').value || '未命名',
        color: row.querySelector('.g-color').value || '#ffffff'
      });
      newBefore.push([
        parseInt(row.querySelector('.g-b-start').value)||0,
        parseInt(row.querySelector('.g-b-dur').value)||1
      ]);
      newAfter.push([
        parseInt(row.querySelector('.g-a-start').value)||0,
        parseInt(row.querySelector('.g-a-dur').value)||1
      ]);
    });
    PHASES = newPhases;
    BEFORE = newBefore;
    AFTER = newAfter;
    
    if (window.socket && window.currentRoomId) {
      window.socket.emit('gantt:update', { phases: PHASES, before: BEFORE, after: AFTER });
    }
    
    ganttModal.style.display = 'none';
    buildPhaseLegend();
    render();
  });
  
  function renderGanttEditor() {
    ganttEditorList.innerHTML = '';
    PHASES.forEach((p, i) => {
      const b = BEFORE[i] || [0,1];
      const a = AFTER[i] || [0,1];
      const row = document.createElement('div');
      row.className = 'g-edit-row';
      row.style.cssText = 'display:flex; gap:10px; align-items:flex-end; background:rgba(0,180,255,0.05); padding:10px; border-radius:8px; flex-wrap:wrap;';
      row.innerHTML = `
        <div style="flex:2; min-width:120px;">
          <label style="font-size:0.7rem; color:#00b4ff;">項目名稱</label>
          <input type="text" class="g-name" value="${p.name}" style="width:100%; padding:6px; background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:4px; margin-top:4px;">
        </div>
        <div>
          <label style="font-size:0.7rem; color:#00b4ff;">顏色</label>
          <input type="color" class="g-color" value="${p.color}" style="width:36px; height:36px; border:none; background:transparent; display:block; margin-top:4px; cursor:pointer;">
        </div>
        <div style="flex:1; min-width:60px;">
          <label style="font-size:0.7rem; color:#ff4757;">傳統: 開始</label>
          <input type="number" class="g-b-start" value="${b[0]}" min="0" style="width:100%; padding:6px; background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:4px; margin-top:4px;">
        </div>
        <div style="flex:1; min-width:60px;">
          <label style="font-size:0.7rem; color:#ff4757;">傳統: 工期</label>
          <input type="number" class="g-b-dur" value="${b[1]}" min="1" style="width:100%; padding:6px; background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:4px; margin-top:4px;">
        </div>
        <div style="flex:1; min-width:60px;">
          <label style="font-size:0.7rem; color:#00d68f;">最佳: 開始</label>
          <input type="number" class="g-a-start" value="${a[0]}" min="0" style="width:100%; padding:6px; background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:4px; margin-top:4px;">
        </div>
        <div style="flex:1; min-width:60px;">
          <label style="font-size:0.7rem; color:#00d68f;">最佳: 工期</label>
          <input type="number" class="g-a-dur" value="${a[1]}" min="1" style="width:100%; padding:6px; background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:4px; margin-top:4px;">
        </div>
        <div>
          <button class="g-del-btn" style="background:rgba(255,71,87,0.2); color:#ff4757; border:none; padding:8px 12px; border-radius:4px; cursor:pointer; margin-bottom: 2px;">刪除</button>
        </div>
      `;
      row.querySelector('.g-del-btn').addEventListener('click', () => {
        PHASES.splice(i, 1);
        BEFORE.splice(i, 1);
        AFTER.splice(i, 1);
        renderGanttEditor();
      });
      ganttEditorList.appendChild(row);
    });
  }

  // Expose global interface for collab.js
  window.__ganttState = {
    update: function(p, b, a) {
      PHASES = p; BEFORE = b; AFTER = a;
      buildPhaseLegend();
      render();
    }
  };
})();


/* ---------- 11. ROI CALCULATOR ---------- */
(function () {
  const sliders = [
    { id: 'rArea',    valId: 'vArea',    unit: ' m²',   fmt: v => v },
    { id: 'rWorkers', valId: 'vWorkers', unit: ' 人',   fmt: v => v },
    { id: 'rDays',    valId: 'vDays',    unit: ' 天',   fmt: v => v },
    { id: 'rWage',    valId: 'vWage',    unit: ' 元',   fmt: v => (+v).toLocaleString() },
  ];

  // Animate a number from current to target
  function animateTo(el, target, decimals = 0) {
    const from = parseFloat(el.textContent.replace(/,/g, '')) || 0;
    const start = performance.now();
    const dur = 500;
    function step(now) {
      const t = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = from + (target - from) * eased;
      el.textContent = decimals
        ? val.toFixed(decimals)
        : Math.round(val).toLocaleString();
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function calc() {
    const area    = +document.getElementById('rArea').value;
    const workers = +document.getElementById('rWorkers').value;
    const days    = +document.getElementById('rDays').value;
    const wage    = +document.getElementById('rWage').value;

    // Transport hours per worker per day (scales with site area)
    const transportHrPerDay = 1.2 + (area / 5000) * 1.8;
    const totalTransportHr  = workers * days * transportHrPerDay;

    // Savings based on research: 45% time reduction
    const savedHours = Math.round(totalTransportHr * 0.45);

    // Hourly rate
    const hourlyRate = wage / 8;
    const savedCost  = Math.round(savedHours * hourlyRate);

    // Conflicts: ~1 per 10 worker-days, reduced by 52%
    const totalConflicts  = Math.round(workers * days / 10);
    const savedConflicts  = Math.round(totalConflicts * 0.52);

    // Safety incidents: ~1 per 500 worker-days, reduced by 60%
    const totalIncidents  = Math.round(workers * days / 500);
    const savedIncidents  = Math.round(totalIncidents * 0.60);

    // Total: labor savings + estimated downtime cost per conflict ($500/conflict)
    const totalSaved = savedCost + savedConflicts * 500;

    // Update ring arcs (SVG circle: circumference = 2*PI*32 ≈ 201)
    const CIRC = 201;
    function setRing(id, pct) {
      const el = document.getElementById(id);
      if (el) { el.style.strokeDasharray = CIRC; el.style.strokeDashoffset = CIRC * (1 - Math.min(pct, 1)); }
    }

    // Update UI numbers
    animateTo(document.getElementById('numHours'),    savedHours);
    animateTo(document.getElementById('numCost'),     savedCost);
    animateTo(document.getElementById('numConflict'), savedConflicts);
    animateTo(document.getElementById('numSafety'),   savedIncidents);

    // Update rings
    const maxHours = workers * days * 3 * 0.45 || 1;
    setRing('ringHours',    savedHours / maxHours);
    setRing('ringCost',     Math.min(savedCost / 1000000, 1));
    setRing('ringConflict', Math.min(savedConflicts / (workers * days / 10 || 1), 1));
    setRing('ringSafety',   Math.min(savedIncidents / 10, 1));

    // Total with gradient effect
    const totalEl = document.getElementById('totalSave');
    if (totalEl) {
      const prevNum = parseFloat(totalEl.textContent.replace(/[^0-9]/g, '')) || 0;
      const start = performance.now();
      const dur = 600;
      function stepTotal(now) {
        const t = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        const v = Math.round(prevNum + (totalSaved - prevNum) * eased);
        totalEl.textContent = 'NT$ ' + v.toLocaleString();
        if (t < 1) requestAnimationFrame(stepTotal);
      }
      requestAnimationFrame(stepTotal);
    }

    // Result cards coloring has been removed for better legibility against the rings
  }

  // Update slider track fill and display value
  function updateSlider(cfg) {
    const slider = document.getElementById(cfg.id);
    if (!slider) return;
    const pct = ((slider.value - slider.min) / (slider.max - slider.min)) * 100;
    slider.style.setProperty('--pct', pct + '%');
    const valEl = document.getElementById(cfg.valId);
    if (valEl) valEl.textContent = cfg.fmt(slider.value) + cfg.unit;
  }

  sliders.forEach(cfg => {
    const el = document.getElementById(cfg.id);
    if (!el) return;
    updateSlider(cfg);
    el.addEventListener('input', () => { updateSlider(cfg); calc(); });
  });

  // PDF export
  document.getElementById('exportReportBtn')?.addEventListener('click', () => {
    window.print();
  });

  // Initial calculation
  calc();
})();


/* ---------- 12. BACK TO TOP ---------- */
(function () {
  const btn = document.getElementById('backTop');
  if (!btn) return;

  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 400);
  }, { passive: true });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();


