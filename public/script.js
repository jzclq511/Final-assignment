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

  // Schedule state
  let materialSchedules = {
    steel: { arrivalDay: 1, arrivalQty: 2, dailyConsume: 0.5 },
    concrete: { arrivalDay: 2, arrivalQty: 2, dailyConsume: 1.0 },
    formwork: { arrivalDay: 3, arrivalQty: 2, dailyConsume: 0.5 },
    pipe: { arrivalDay: 5, arrivalQty: 2, dailyConsume: 0.5 }
  };
  let currentDay = 1;
  let timelineDays = 10;

  function makeDefault() {
    const g = Array.from({length:ROWS}, () => Array(COLS).fill(T.FREE));
    for (let c=0;c<COLS;c++) g[ROWS-1][c] = (c===0||c===COLS-1) ? T.EXIT : T.WORK;
    for (let r=0;r<ROWS-1;r++) { g[r][0]=T.CORR; g[r][COLS-1]=T.CORR; }
    return g;
  }

  let cellTypes = makeDefault();
  const cellsByDay = Array.from({length: 100}, () => Array.from({length:ROWS}, () => Array(COLS).fill(null)));
  let cells = cellsByDay[1];
  const inv = { steel:2, concrete:2, formwork:2, pipe:2 };
  let simMode = 'layout', selType = T.WORK, painting = false, dragType = null, dragSource = null;
  
  // Undo/Redo stack
  const undoStack = [];
  const redoStack = [];
  let _restoring = false;
  function saveSnapshot() {
    if (_restoring) return; // don't save during undo/redo restore
    undoStack.push({ cellsByDay: cellsByDay.map(day => day.map(r => [...r])), inv: {...inv} });
    if (undoStack.length > 50) undoStack.shift();
    redoStack.length = 0;
  }
  function undo() {
    if (!undoStack.length) return;
    redoStack.push({ cellsByDay: cellsByDay.map(day => day.map(r => [...r])), inv: {...inv} });
    const snap = undoStack.pop();
    _restoring = true;
    for(let d=1; d<100; d++) for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cellsByDay[d][r][c]=snap.cellsByDay[d][r][c];
    cells = cellsByDay[currentDay];
    Object.assign(inv, snap.inv);
    _restoring = false;
    buildGrid(); updateCounters(); updateScores();
    if (heatmapVisible) drawHeatmap();
  }
  function redo() {
    if (!redoStack.length) return;
    undoStack.push({ cellsByDay: cellsByDay.map(day => day.map(r => [...r])), inv: {...inv} });
    const snap = redoStack.pop();
    _restoring = true;
    for(let d=1; d<100; d++) for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cellsByDay[d][r][c]=snap.cellsByDay[d][r][c];
    cells = cellsByDay[currentDay];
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
    
    const quickSel = document.getElementById('quickAddMatSelect');
    if (quickSel) {
      quickSel.innerHTML = '<option value="" disabled selected style="background: #1e293b; color: #fff;">快速新增常用...</option>';
    }

    for (const key in matLabel) {
      if (quickSel) {
        quickSel.innerHTML += `<option value="${key}" style="background: #1e293b; color: #fff;">${matLabel[key]}</option>`;
      }
      const tool = document.createElement('div');
      tool.className = 'mat-tool';
      tool.dataset.type = key;
      tool.draggable = true;
      const freqCls = matFreq[key]>=3 ? 'freq-high' : (matFreq[key]===2 ? 'freq-mid' : 'freq-low');
      const freqTxt = matFreq[key]>=3 ? '高頻' : (matFreq[key]===2 ? '中頻' : '低頻');
      tool.innerHTML = '<div class="mt-swatch" style="background: ' + matColor[key] + '"></div>' +
        '<span class="mt-name">' + matLabel[key] + '</span>' +
        '<span class="mt-cnt" id="cnt_' + key + '">已擺放:0</span>' +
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
    
    const schedPanel = document.getElementById('schedulePanel');
    const timePlayer = document.getElementById('timelinePlayer');
    const trendChartEl = document.getElementById('trendChartCard');
    
    if (timePlayer) timePlayer.style.display = m === 'place' ? 'flex' : 'none';
    if (trendChartEl) trendChartEl.style.display = m === 'place' ? '' : 'none';

    if (tipEl) tipEl.textContent = m==='layout'
      ? '先繪製工地格網配置，再放置材料'
      : '點擊下方材料，拖曳至格網中放置';
    if (m==='place') { 
      for(let d=1; d<100; d++) for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cellsByDay[d][r][c]=null;
      cells = cellsByDay[currentDay];
      for(const k in inv) inv[k]=2;
      currentDay = 1;
      stopPlayback();
      const slider = document.getElementById('tpSlider');
      if (slider) slider.value = currentDay;
      const dayLbl = document.getElementById('tpCurrentDay');
      if (dayLbl) dayLbl.textContent = currentDay;
      renderSchedulePanel();
      drawTrendChart();
    } else {
      stopPlayback();
    }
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

  // ---------- BUILD GRID ----------
  const cellLbl = { work:'施工區', exit:'安全出口', corridor:'安全走廊', free:'' };

  function buildGrid() {
    const grid = document.getElementById('siteGrid');
    if (!grid) return;
    grid.innerHTML = '';
    
    const renderedCount = {};
    for (const key in matLabel) renderedCount[key] = 0;
    const dailyState = simMode === 'place' ? calcDailyInventory(currentDay) : null;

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
            if (cells[r][c]) {
              const mat = cells[r][c];
              renderedCount[mat]++;
              const stock = dailyState ? (dailyState.stock[mat] || 0) : 999;
              const isInactive = renderedCount[mat] > stock;
              addChip(cell, mat, isInactive);
            }
          }
        }
        grid.appendChild(cell);
      }
    }
  }

  // ---------- LAYOUT PAINT ----------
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
    if (window.socket && window.currentRoomId) {
      window.socket.emit('cell:paint', { r, c, ctype: selType });
    }
  }

  // ---------- CHIP ----------
  function addChip(el, mat, isInactive) {
    const chip = document.createElement('div');
    chip.className = `chip chip-${mat}`;
    if (matColor[mat]) {
      chip.style.background = matColor[mat];
      chip.style.boxShadow = `0 0 10px ${matColor[mat]}40`;
    }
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
    buildGrid();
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

    if (cells[r][c]) {
      if (cells[r][c] === dragType) return;
      window.__simState.removeAt(r, c);
    }
    window.__simState.place(r,c,dragType);
  }
  function onRemove() {
    const r=+this.dataset.r, c=+this.dataset.c;
    if (!cells[r][c]) return;
    saveSnapshot();
    for (let d = currentDay; d < 100; d++) cellsByDay[d][r][c] = null;
    cells = cellsByDay[currentDay];
    renderChip(r,c); updateCounters(); updateScores();
    if (heatmapVisible) drawHeatmap();
  }
  function place(r,c,type) {
    const dailyState = calcDailyInventory(currentDay);
    const stock = dailyState.stock[type] || 0;
    
    let currentPlaced = 0;
    for(let i=0; i<ROWS; i++) for(let j=0; j<COLS; j++) if(cells[i][j]===type) currentPlaced++;
    
    if (currentPlaced >= stock || stock <= 0) {
      showToast('⚠️ 庫存不足或尚未進場，無法擺放該材料！', 'error');
      return;
    }

    saveSnapshot();
    const sched = materialSchedules[type] || { arrivalDay: 1, arrivalQty: 2, dailyConsume: 1 };
    const gantt = window.__ganttState ? window.__ganttState.getPhases() : null;
    let pIdx = sched.phaseIdx !== undefined ? sched.phaseIdx : (type === 'pipe' ? 3 : 2);
    const phaseData = (gantt && gantt.before && gantt.before[pIdx]) ? gantt.before[pIdx] : null;
    const phaseDuration = phaseData ? phaseData[1] : Math.ceil(parseInt(sched.arrivalQty) / (parseFloat(sched.dailyConsume) || 1));
    const arrivalStart  = phaseData ? (phaseData[0] + 1) : parseInt(sched.arrivalDay);
    const leaveDay = Math.min(arrivalStart + phaseDuration, timelineDays + 1);
    for (let d = currentDay; d < leaveDay && d < 100; d++) {
      cellsByDay[d][r][c] = type;
    }
    cells = cellsByDay[currentDay];
    renderChip(r,c);
    const el=getCellEl(r,c);
    el?.classList.add('placing'); setTimeout(()=>el?.classList.remove('placing'),400);
    updateCounters(); updateScores();
    if (heatmapVisible) drawHeatmap();
    if (window.socket && window.currentRoomId) {
      window.socket.emit('cell:place', { r, c, matType: type, cellsByDay });
    }
  }
  function updateCounters() {
    const placed = {};
    for (const key in matLabel) placed[key] = 0;
    for(let r=0; r<ROWS; r++) {
      for(let c=0; c<COLS; c++) {
        if(cells[r][c]) placed[cells[r][c]]++;
      }
    }
    const dailyState = calcDailyInventory(currentDay);
    const stock = dailyState.stock;
    for (const k in placed) {
      const el = document.getElementById("cnt_" + k);
      const currentStock = stock[k] || 0;
      if (el) el.textContent = "已放:" + placed[k] + " / 庫存:" + Number(currentStock.toFixed(1));
      
      const toolEl = document.querySelector(`.mat-tool[data-type="${k}"]`);
      if (toolEl) {
        if (placed[k] >= currentStock || currentStock <= 0) {
          toolEl.classList.add('exhausted');
        } else {
          toolEl.classList.remove('exhausted');
        }
      }
    }
  }

  // ?? SCORING ??
  function workCells() {
    const w=[];
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if(cellTypes[r][c]===T.WORK) w.push({r,c});
    return w;
  }
  function minDist(r,c,wc) { return wc.length ? Math.min(...wc.map(w=>Math.abs(r-w.r)+Math.abs(c-w.c))) : 0; }

  // ─── DAILY SCHEDULING CALCULATIONS ───
  function calcDailyInventory(day) {
    const dailyInv = {};
    const dailyConsumeQty = {};
    for (const key in matLabel) {
      dailyInv[key] = 0;
      dailyConsumeQty[key] = 0;
    }
    for (let d = 1; d <= day; d++) {
      for (const key in matLabel) {
        const sched = materialSchedules[key] || { arrivalDay: 1, arrivalQty: 2, dailyConsume: 0 };
        const gantt = window.__ganttState ? window.__ganttState.getPhases() : null;
        let pIdx = sched.phaseIdx !== undefined ? sched.phaseIdx : (key === 'pipe' ? 3 : 2);
        let duration = (gantt && gantt.before && gantt.before[pIdx]) ? gantt.before[pIdx][1] : 1;
        const consumeRate = parseFloat(sched.dailyConsume) || 0;
        
        // JIT Batched Arrival: arrives every day during the phase!
        if (d >= parseInt(sched.arrivalDay) && d < parseInt(sched.arrivalDay) + duration) {
          dailyInv[key] += consumeRate;
        }
        
        if (d >= parseInt(sched.arrivalDay)) {
          if (consumeRate > 0) {
            const actualConsumed = Math.min(dailyInv[key], consumeRate);
            if (d === day) {
              dailyConsumeQty[key] = actualConsumed;
            } else {
              dailyInv[key] -= actualConsumed;
            }
          }
        }
      }
    }
    return { stock: dailyInv, consume: dailyConsumeQty };
  }

  function calcScoresForDay(d) {
    const oldCells = cells;
    cells = cellsByDay[d];
    const wc = workCells();
    const placed=[];
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if(cells[r][c]&&cellTypes[r][c]===T.FREE) placed.push({r,c,type:cells[r][c]});
    if (!placed.length) { cells = oldCells; return {dist:0,conflict:0,safety:0,eff:0,overall:0}; }
    
    const dailyState = calcDailyInventory(d);
    const consume = dailyState.consume;
    const stock = dailyState.stock;
    
    const maxMD = ROWS+COLS-2;
    const totalDist = placed.reduce((s,p)=>s+minDist(p.r,p.c,wc)*(consume[p.type]||0), 0);
    // Use 0.6 multiplier to make the theoretical max distance more realistic, making the penalty steeper
    const maxDist   = placed.reduce((s,p)=>s+(maxMD * 0.6)*(consume[p.type]||0), 0);
    const distScore = maxDist > 0 ? Math.max(0, Math.round(100-(totalDist/maxDist)*100)) : 100;
    
    let conflicts=0;
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS-1;c++) {
      if(cells[r][c]&&cells[r][c+1]&&cells[r][c]!==cells[r][c+1]) {
        const active = (consume[cells[r][c]] > 0 ? 1 : 0) + (consume[cells[r][c+1]] > 0 ? 1 : 0);
        conflicts += active * 0.5;
      }
    }
    const conflictScore = Math.max(0,100-Math.round(conflicts*22));
    
    let blocked=0;
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if((cellTypes[r][c]===T.CORR||cellTypes[r][c]===T.EXIT)&&cells[r][c]) blocked++;
    
    let overflowSum = 0;
    for(const key in matLabel) {
      const allocated = placed.filter(p => p.type === key).length;
      const currentStock = stock[key] || 0;
      if (currentStock > allocated) overflowSum += (currentStock - allocated);
    }
    const safetyScore = Math.max(0, 100 - blocked * 35 - overflowSum * 15);
    
    let clBonus=0;
    placed.forEach(p=>{ if(p.c>0&&cells[p.r][p.c-1]===p.type) clBonus+=10; if(Math.abs(p.c-COLS/2)<2) clBonus+=3; });
    
    let stockoutCount = 0;
    for(const key in matLabel) {
      const sched = materialSchedules[key];
      if (sched) {
        const gantt = window.__ganttState ? window.__ganttState.getPhases() : null;
        let pIdx = sched.phaseIdx !== undefined ? sched.phaseIdx : (key === 'pipe' ? 3 : 2);
        const duration = (gantt && gantt.before && gantt.before[pIdx]) ? gantt.before[pIdx][1] : 1;
        const isPhaseActive = d >= parseInt(sched.arrivalDay) && d < parseInt(sched.arrivalDay) + duration;
        
        if (isPhaseActive) {
          const currentStock = stock[key] || 0;
          const consumeRate = parseFloat(sched.dailyConsume) || 0;
          if (currentStock <= 0 && consumeRate > 0) stockoutCount++;
        }
      }
    }
    const baseEff = Math.min(100, 40+clBonus);
    const effScore = Math.max(0, baseEff - stockoutCount * 20 - overflowSum * 10);
    
    // Calculate overall score
    let overall = Math.round(distScore*.40 + conflictScore*.20 + safetyScore*.25 + effScore*.15);
    
    // Bottleneck penalty: if transport pressure is terrible, it drastically drags down the whole site's rating
    if (distScore < 50) {
       overall -= (50 - distScore) * 0.8; // Heavy penalty for bad transport logic
    }
    
    overall = Math.max(0, Math.round(overall));
    
    return {dist:distScore,conflict:conflictScore,safety:safetyScore,eff:effScore,overall};
  }

  function calcScores() {
    if (simMode === 'layout') {
      const wc = workCells();
      const placed=[];
      for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if(cells[r][c]&&cellTypes[r][c]===T.FREE) placed.push({r,c,type:cells[r][c]});
      if (!placed.length) return null;
      const maxMD = ROWS+COLS-2;
      const totalDist = placed.reduce((s,p)=>s+minDist(p.r,p.c,wc)*matFreq[p.type], 0);
      const maxDist   = placed.reduce((s,p)=>s+(maxMD * 0.6)*matFreq[p.type], 0);
      const distScore = Math.max(0, Math.round(100-(totalDist/Math.max(maxDist,1))*100));
      
      let conflicts=0;
      for(let r=0;r<ROWS;r++) for(let c=0;c<COLS-1;c++) if(cells[r][c]&&cells[r][c+1]&&cells[r][c]!==cells[r][c+1]) conflicts++;
      const conflictScore = Math.max(0,100-conflicts*22);
      
      let blocked=0;
      for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if((cellTypes[r][c]===T.CORR||cellTypes[r][c]===T.EXIT)&&cells[r][c]) blocked++;
      const safetyScore = Math.max(0,100-blocked*35);
      
      let clBonus=0;
      placed.forEach(p=>{ if(p.c>0&&cells[p.r][p.c-1]===p.type) clBonus+=10; if(Math.abs(p.c-COLS/2)<2) clBonus+=3; });
      const effScore = Math.min(100,40+clBonus);
      
      let overall = Math.round(distScore*.40 + conflictScore*.20 + safetyScore*.25 + effScore*.15);
      
      if (distScore < 50) {
         overall -= (50 - distScore) * 0.8;
      }
      
      overall = Math.max(0, Math.round(overall));
      
      return {dist:distScore,conflict:conflictScore,safety:safetyScore,eff:effScore,overall};
    } else {
      const placed=[];
      for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if(cells[r][c]&&cellTypes[r][c]===T.FREE) placed.push({r,c,type:cells[r][c]});
      if (!placed.length) return null;
      return calcScoresForDay(currentDay);
    }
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
      drawTrendChart();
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
    drawTrendChart();
  }

  function setBar(k,v){ document.getElementById(`num${k}`).textContent=v; document.getElementById(`bar${k}`).style.width=v+'%'; }
  function animNum(el,target){ const s=performance.now(),from=+el.textContent||0; (function step(now){ const t=Math.min((now-s)/400,1); el.textContent=Math.round(from+(target-from)*t); if(t<1) requestAnimationFrame(step); })(s); }

  function generateAdvice(s) {
    const aiMsg = document.getElementById('aiMsg');
    if (!aiMsg) return;

    // Check for global shortages
    const shortages = [];
    let canAdvance = false;
    for (const key in materialSchedules) {
      const sched = materialSchedules[key];
      const gantt = window.__ganttState ? window.__ganttState.getPhases() : null;
      let pIdx = sched.phaseIdx !== undefined ? sched.phaseIdx : (key === 'pipe' ? 3 : 2);
      const currentDuration = (gantt && gantt.before && gantt.before[pIdx]) ? gantt.before[pIdx][1] : 1;
      const currentStart = (gantt && gantt.before && gantt.before[pIdx]) ? gantt.before[pIdx][0] : 0;
      const currentEnd = currentStart + currentDuration;
      const totalQty = sched.arrivalQty || 2;
      
      let existingCount = 0;
      // Note: currentStart is 0-indexed, but cellsByDay is populated from day 1, so add 1
      for (let d = currentStart + 1; d <= currentEnd; d++) {
        if (!cellsByDay[d]) continue;
        let dayCount = 0;
        for (let r=0; r<ROWS; r++) {
          for (let c=0; c<COLS; c++) {
            if (cellsByDay[d][r][c] === key) dayCount++;
          }
        }
        if (dayCount > existingCount) existingCount = dayCount;
      }
      
      const minCells = Math.ceil(totalQty / currentDuration);
      if (existingCount < minCells) {
        shortages.push(matLabel[key] || key);
        if (currentStart > 0) {
          canAdvance = true;
        }
      }
    }

    if (shortages.length > 0) {
      if (canAdvance) {
        aiMsg.innerHTML = `<div><span style="color:#ef4444; font-weight:bold;">⚠️ ${shortages.join('、')} 空間不足！</span><br>建議利用時間差自動調配進場時間：</div>
        <button class="lp-btn" style="margin-top:8px; padding:4px 8px; font-size:12px; background:#f59e0b; color:#fff; border:none; border-radius:4px; cursor:pointer;" onclick="if(window.__simState && window.__simState.autoOptimize) window.__simState.autoOptimize()">⚡ 自動提前進場 (AI 最佳化)</button>`;
      } else {
        aiMsg.innerHTML = `<div><span style="color:#ef4444; font-weight:bold;">🚨 ${shortages.join('、')} 空間嚴重不足！</span><br>已達排程極限（無法再提前），請手動降低「日消耗」或擴建場地。</div>`;
      }
      return;
    }

    const tips=[];
    if(s.dist<60)     tips.push('建議將高頻使用的材料盡量靠近施工區，以大幅縮短搬運距離。');
    if(s.conflict<60) tips.push('不同材料的搬運路徑出現交叉，容易造成動線衝突。');
    if(s.safety<70)   tips.push('現場庫存超出格網容量（超載）或通道受阻，會顯著提升安全風險！');
    if(s.eff<60)      tips.push('工地正面臨材料短缺（缺料）或分散放置，將嚴重降低施工效率。');
    if(s.overall>=80) tips.push('您的配置非常優秀！兼顧了搬運距離、庫存安全與防撞動線。');
    aiMsg.textContent=tips.length?tips[0]:'目前的配置表現良好，可嘗試微調材料位置以達到更高評分。';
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
    if (window.__simState && window.__simState.autoOptimize) {
      window.__simState.autoOptimize();
    }
  });

  // ?€?€ RESET ?€?€
  document.getElementById('resetBtn')?.addEventListener('click', doReset);
  function doReset(){ for(let d=1; d<100; d++) for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cellsByDay[d][r][c]=null;
    cells = cellsByDay[currentDay]; for(const k in matLabel) inv[k]=2; buildGrid();updateCounters();updateScores(); 
    if (window.socket && window.currentRoomId) window.socket.emit('sim:reset');
  }

  // ---------- INIT ----------
  renderMatTools();
  initTimelinePlayer();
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
    const consume = simMode === 'place' ? calcDailyInventory(currentDay).consume : null;
    const currentCells = cellsByDay[currentDay];
    for(let r=0;r<ROWS;r++) {
      heat[r]=[];
      for(let c=0;c<COLS;c++) {
        const mat = currentCells ? currentCells[r][c] : null;
        if (mat) {
          // Calculate transport pressure: higher dailyConsume AND further distance = Higher Pressure (Hot/Deep)
          // Lower dailyConsume or closer distance = Lower Pressure (Light/Cool)
          let baseWeight = (consume && consume[mat] !== undefined) ? consume[mat] : (matFreq[mat] || 1);
          if (baseWeight < 0.2) baseWeight = 0.2; // Keep at least a little visibility
          
          // Distance factor: furthest away = 1.0, closest = 0.0 (plus a small base to show it exists)
          let distFactor = Math.max(0.1, minDist(r,c,wc) / maxMD);
          heat[r][c] = baseWeight * distFactor;
        } else {
          heat[r][c] = 0;
        }
      }
    }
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




  // ─── TIMELINE AND SCHEDULING UI ───
  var playInterval = null;

  function renderSchedulePanel() {
    const list = document.getElementById('schedList');
    if (!list) return;
    list.innerHTML = '';
    
    const dailyState = calcDailyInventory(currentDay);
    const placed = [];
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if(cells[r][c]&&cellTypes[r][c]===T.FREE) placed.push({r,c,type:cells[r][c]});

    for (const key in matLabel) {
      const name = matLabel[key];
      const sched = materialSchedules[key] || { arrivalDay: 1, arrivalQty: 2, dailyConsume: 0.5 };
      const color = matColor[key] || '#888';
      const allocated = placed.filter(p => p.type === key).length;
      const stock = dailyState.stock[key] || 0;
      
      const gantt = window.__ganttState ? window.__ganttState.getPhases() : null;
      const phases = gantt ? gantt.phases : [];
      let defaultPhaseIdx = (key === 'pipe') ? 3 : 2;
      let phaseIdx = sched.phaseIdx !== undefined ? sched.phaseIdx : defaultPhaseIdx;
      if (phaseIdx >= phases.length) phaseIdx = phases.length - 1;
      
      const isCustom = !['steel', 'concrete', 'formwork', 'pipe'].includes(key);
      const delBtnHTML = isCustom ? `<button class="sched-del-btn" data-id="${key}" style="background:transparent; border:none; color:#ff4757; cursor:pointer; margin-left:auto;" title="刪除材料">🗑️</button>` : '';
      
      const item = document.createElement('div');
      item.className = 'sched-item';
      item.innerHTML = `
        <div class="sched-item-header">
          <span class="sched-item-dot" style="background: ${color}"></span>
          <strong>${name}</strong>
          <span class="sched-item-stock" id="stock_${key}">庫存: ${Number(stock.toFixed(1))} / 容量: ${allocated}</span>
          ${delBtnHTML}
        </div>
        <div class="sched-item-inputs">
          <div style="flex: 1.5;">
            <label>關聯工項</label>
            <select class="sched-arr-phase" data-id="${key}" style="width:100%; padding:4px; background:rgba(255,255,255,0.08); border:1px solid var(--border-glow); color:#fff; border-radius:4px;">
              ${phases.map((p, i) => `<option value="${i}" style="background:#1e293b; color:#fff;" ${phaseIdx === i ? 'selected' : ''}>${p.name}</option>`).join('')}
            </select>
          </div>
          <div style="flex: 0.8;">
            <label>進場日</label>
            <div style="padding:4px; font-weight:bold; color:#00d68f; text-align:center;">第 ${sched.arrivalDay} 天</div>
          </div>
          <div style="flex: 0.8;">
            <label>數量</label>
            <input type="number" class="sched-arr-qty" data-id="${key}" value="${sched.arrivalQty}" min="0" max="999" readonly style="background: rgba(255,255,255,0.05); color: #888; cursor: not-allowed; border: 1px solid #444;">
          </div>
          <div style="flex: 0.8;">
            <label>日消耗</label>
            <input type="number" class="sched-arr-consume" data-id="${key}" value="${sched.dailyConsume}" min="0" max="10" step="0.5">
          </div>
        </div>
      `;
      list.appendChild(item);
    }
    
    // Wire events
    list.querySelectorAll('input, select').forEach(input => {
      input.addEventListener('input', function() {
        const id = this.dataset.id;
        const sched = materialSchedules[id];
        let needsFullRender = false;
        
        if (this.classList.contains('sched-arr-phase')) {
          sched.phaseIdx = parseInt(this.value);
          const gantt = window.__ganttState ? window.__ganttState.getPhases() : null;
          if (gantt && gantt.before && gantt.before[sched.phaseIdx]) {
            sched.arrivalDay = gantt.before[sched.phaseIdx][0] + 1;
            const phaseDuration = gantt.before[sched.phaseIdx][1];
            sched.arrivalQty = Math.ceil(phaseDuration * (sched.dailyConsume || 0));
          }
          needsFullRender = true;
        }
        if (this.classList.contains('sched-arr-qty')) {
           sched.arrivalQty = Math.max(0, parseInt(this.value)||0);
        }
        if (this.classList.contains('sched-arr-consume')) {
          // Allow empty string while typing, fallback to 0 only for calculations
          let rawValue = this.value; 
          sched.dailyConsume = rawValue === '' ? 0 : Math.max(0, parseFloat(rawValue) || 0);
          
          const gantt = window.__ganttState ? window.__ganttState.getPhases() : null;
          let pIdx = sched.phaseIdx !== undefined ? sched.phaseIdx : (id === 'pipe' ? 3 : 2);
          if (gantt && gantt.before && gantt.before[pIdx]) {
            const phaseDuration = gantt.before[pIdx][1];
            sched.arrivalQty = Math.ceil(phaseDuration * sched.dailyConsume);
            
            // Dynamically update the visual quantity input without re-rendering the whole list
            const qtyInput = list.querySelector(`.sched-arr-qty[data-id="${id}"]`);
            if (qtyInput) qtyInput.value = sched.arrivalQty;
          }
        }
        
        // Notify server/collab
        if (window.socket && window.currentRoomId) {
          window.socket.emit('schedule:update', { materialSchedules, timelineDays });
        }
        
        updateCounters();
        updateScores();
        if (heatmapVisible) drawHeatmap();
        if (needsFullRender) renderSchedulePanel();
        drawTrendChart();
      });
    });

    list.querySelectorAll('.sched-del-btn').forEach(btn => {
      btn.addEventListener('click', function(e) {
        const id = this.dataset.id;
        if (confirm(`確定要刪除材料「${matLabel[id]}」嗎？`)) {
          // 強制拔除 DOM 元素，保證畫面立刻消失
          const itemDiv = e.target.closest('.sched-item');
          if (itemDiv) itemDiv.remove();
          
          try {
            window.__simState.removeCustomMaterial(id); // 在本地刪除資料
          } catch(err) {}
          
          if (window.socket && window.currentRoomId) {
            window.socket.emit('sim:remove_material', id);
          }
        }
      });
    });
    
    renderWarnings(dailyState, placed);
  }

  function renderWarnings(dailyState, placed) {
    const container = document.getElementById('schedWarnings');
    if (!container) return;
    container.innerHTML = '';
    
    for (const key in matLabel) {
      const sched = materialSchedules[key];
      if (!sched) continue;
      const allocated = placed.filter(p => p.type === key).length;
      const stock = dailyState.stock[key] || 0;
      const consumeRate = parseFloat(sched.dailyConsume) || 0;
      
      const gantt = window.__ganttState ? window.__ganttState.getPhases() : null;
      let pIdx = sched.phaseIdx !== undefined ? sched.phaseIdx : (key === 'pipe' ? 3 : 2);
      const duration = (gantt && gantt.before && gantt.before[pIdx]) ? gantt.before[pIdx][1] : 1;
      const isPhaseActive = currentDay >= parseInt(sched.arrivalDay) && currentDay < parseInt(sched.arrivalDay) + duration;
      
      if (currentDay < parseInt(sched.arrivalDay)) {
        const item = document.createElement('div');
        item.className = 'sched-warning-item info';
        item.innerHTML = `<span>ℹ️</span> <span>${matLabel[key]}將於第 ${sched.arrivalDay} 天進場</span>`;
        container.appendChild(item);
      } else if (isPhaseActive) {
        if (Math.ceil(stock) > allocated) {
          // 不在左側顯示空間不足警告，移至右側 AI 即時評估
        }
        if (Math.ceil(stock) <= 0 && consumeRate > 0) {
          const item = document.createElement('div');
          item.className = 'sched-warning-item';
          item.innerHTML = `<span>⚠️</span> <span>${matLabel[key]}材料短缺：今日有消耗需求，但現場無庫存！</span>`;
          container.appendChild(item);
        }
      }
    }
  }

  function initTimelinePlayer() {
    const slider = document.getElementById('tpSlider');
    const playBtn = document.getElementById('tpPlayBtn');
    const prevBtn = document.getElementById('tpPrevBtn');
    const nextBtn = document.getElementById('tpNextBtn');
    const schedDaysInput = document.getElementById('schedTotalDays');
    
    if (schedDaysInput) {
      schedDaysInput.value = timelineDays;
      schedDaysInput.addEventListener('input', function() {
        timelineDays = Math.max(5, Math.min(30, parseInt(this.value)||10));
        if (currentDay > timelineDays) {
          currentDay = timelineDays;
        }
        if (slider) {
          slider.max = timelineDays;
          slider.value = currentDay;
        }
        const totalLbl = document.getElementById('tpTotalDays');
        if (totalLbl) totalLbl.textContent = timelineDays;
        
        if (window.socket && window.currentRoomId) {
          window.socket.emit('schedule:update', { materialSchedules, timelineDays });
        }
        
        updateScores();
        if (heatmapVisible) drawHeatmap();
        renderSchedulePanel();
        drawTrendChart();
      });
    }

    // 滑鼠滾輪快速增減數值
    const schedPanel = document.getElementById('schedulePanel');
    if (schedPanel) {
      schedPanel.addEventListener('wheel', function(e) {
        if (e.target.tagName === 'INPUT' && e.target.type === 'number') {
          if (e.target.readOnly) return;
          e.preventDefault();
          const step = parseFloat(e.target.step) || 1;
          let min = parseFloat(e.target.min); if (isNaN(min)) min = -Infinity;
          let max = parseFloat(e.target.max); if (isNaN(max)) max = Infinity;
          let val = parseFloat(e.target.value) || 0;
          
          if (e.deltaY < 0) val += step; // up
          else val -= step; // down
          
          if (val < min) val = min;
          if (val > max) val = max;
          
          e.target.value = parseFloat(val.toFixed(2));
          e.target.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }, { passive: false });
    }
    
    if (slider) {
      slider.max = timelineDays;
      slider.value = currentDay;
      slider.addEventListener('input', function() {
        currentDay = parseInt(this.value);
        onDayChanged();
        if (window.socket && window.currentRoomId) {
          window.socket.emit('timeline:change-day', { day: currentDay });
        }
      });
    }
    
    renderTimelineMilestones();

    
    prevBtn?.addEventListener('click', () => {
      if (currentDay > 1) {
        currentDay--;
        if (slider) slider.value = currentDay;
        onDayChanged();
        if (window.socket && window.currentRoomId) {
          window.socket.emit('timeline:change-day', { day: currentDay });
        }
      }
    });
    
    nextBtn?.addEventListener('click', () => {
      if (currentDay < timelineDays) {
        currentDay++;
        if (slider) slider.value = currentDay;
        onDayChanged();
        if (window.socket && window.currentRoomId) {
          window.socket.emit('timeline:change-day', { day: currentDay });
        }
      }
    });
    
    playBtn?.addEventListener('click', () => {
      if (playInterval) {
        stopPlayback();
      } else {
        playBtn.textContent = '⏸ 暫停';
        playBtn.classList.add('playing');
        playInterval = setInterval(() => {
          if (currentDay < timelineDays) {
            currentDay++;
          } else {
            currentDay = 1;
          }
          if (slider) slider.value = currentDay;
          onDayChanged();
          if (window.socket && window.currentRoomId) {
            window.socket.emit('timeline:change-day', { day: currentDay });
          }
        }, 1200);
      }
    });
  }

  function stopPlayback() {
    const playBtn = document.getElementById('tpPlayBtn');
    if (playInterval) {
      clearInterval(playInterval);
      playInterval = null;
    }
    if (playBtn) {
      playBtn.textContent = '▶ 播放';
      playBtn.classList.remove('playing');
    }
  }

  function onDayChanged() {
    cells = cellsByDay[currentDay];
    const dayLbl = document.getElementById('tpCurrentDay');
    if (dayLbl) dayLbl.textContent = currentDay;
    buildGrid();
    updateScores();
    if (heatmapVisible) drawHeatmap();
    renderSchedulePanel();
    renderTimelineMilestones();
  }

  function renderTimelineMilestones() {
    const container = document.getElementById('tpMilestones');
    if (!container) return;
    container.innerHTML = '';
    
    const total = timelineDays;
    if (total <= 0) return;
    
    const gantt = window.__ganttState ? window.__ganttState.getPhases() : null;
    const phaseDots = new Map(); // day -> label
    
    // ── 甘特工項開始日（橘色）
    if (gantt && gantt.before) {
      gantt.before.forEach((phase, idx) => {
        if (!phase) return;
        const startDay = parseInt(phase[0]) + 1; // 1-indexed
        const label = gantt.phases && gantt.phases[idx] ? gantt.phases[idx][0] : `P${idx+1}`;
        if (startDay >= 1 && startDay <= total) {
          if (!phaseDots.has(startDay)) phaseDots.set(startDay, { type: 'phase', label });
        }
      });
    }
    
    // ── 材料進場日（藍色）
    for (const key in materialSchedules) {
      const sched = materialSchedules[key];
      if (!sched) continue;
      const day = parseInt(sched.arrivalDay);
      if (day >= 1 && day <= total) {
        if (!phaseDots.has(day)) {
          phaseDots.set(day, { type: 'arrival', label: matLabel[key] });
        } else if (phaseDots.get(day).type === 'phase') {
          // 同一天：兩者都標
          phaseDots.set(day, { type: 'both', label: phaseDots.get(day).label });
        }
      }
    }
    
    // ── 繪製每個刻度點
    phaseDots.forEach((info, day) => {
      const pct = ((day - 1) / Math.max(total - 1, 1)) * 100;
      
      const dot = document.createElement('div');
      dot.className = 'tp-milestone-dot';
      dot.style.left = pct + '%';
      dot.title = `第 ${day} 天 — ${info.label}`;
      
      const dotEl = document.createElement('div');
      dotEl.className = 'dot ' + info.type;
      
      const lblEl = document.createElement('div');
      lblEl.className = 'dot-label';
      lblEl.textContent = 'D' + day;
      
      dot.appendChild(dotEl);
      dot.appendChild(lblEl);
      container.appendChild(dot);
    });
    
    // ── 目前日期（藍色閃爍）
    if (currentDay >= 1 && currentDay <= total) {
      const todayPct = ((currentDay - 1) / Math.max(total - 1, 1)) * 100;
      const todayDot = document.createElement('div');
      todayDot.className = 'tp-milestone-dot';
      todayDot.style.left = todayPct + '%';
      todayDot.style.zIndex = '10';
      todayDot.title = `目前：第 ${currentDay} 天`;
      const dotEl2 = document.createElement('div');
      dotEl2.className = 'dot today';
      dotEl2.style.width = '11px';
      dotEl2.style.height = '11px';
      todayDot.appendChild(dotEl2);
      container.appendChild(todayDot);
    }
  }

  function drawTrendChart() {
    if (simMode !== 'place') return;
    const canvas = document.getElementById('trendChart');
    if (!canvas) return;
    const W = canvas.offsetWidth;
    if (W <= 0) return; // 元素不可見時跳過，避免清空畫布
    canvas.width = W;
    const H = canvas.height;
    const ctx = canvas.getContext('2d');
    
    const daysData = [];
    const scoresData = [];
    const stockData = [];
    
    for (let d = 1; d <= timelineDays; d++) {
      daysData.push('D' + d);
      const dailyInv = calcDailyInventory(d);
      let totalStock = 0;
      for (const key in matLabel) {
        totalStock += dailyInv.stock[key] || 0;
      }
      stockData.push(totalStock);
      
      const scores = calcScoresForDay(d);
      scoresData.push(scores.overall);
    }
    
    const maxStock = Math.max(...stockData, 1);
    const pad = { top: 16, right: 36, bottom: 30, left: 44 };
    const cW  = W - pad.left - pad.right;
    const cH  = H - pad.top  - pad.bottom;
    const n   = timelineDays;
    const step = cW / Math.max(n - 1, 1);
    
    ctx.clearRect(0, 0, W, H);
    
    const GRID_COLOR = 'rgba(0,180,255,0.07)';
    const TEXT_COLOR = '#4a6080';
    const FONT  = "500 11px 'Inter', sans-serif";
    
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + cH - (i / 4) * cH;
      ctx.strokeStyle = GRID_COLOR; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + cW, y); ctx.stroke();
      
      ctx.fillStyle = TEXT_COLOR; ctx.font = FONT; ctx.textAlign = 'right';
      ctx.fillText(Math.round(100 * i / 4), pad.left - 6, y + 4);
      
      ctx.textAlign = 'left';
      ctx.fillText(Math.round(maxStock * i / 4), pad.left + cW + 6, y + 4);
    }
    
    daysData.forEach((dVal, i) => {
      ctx.fillStyle = TEXT_COLOR; ctx.font = FONT; ctx.textAlign = 'center';
      ctx.fillText(dVal, pad.left + step * i, pad.top + cH + 18);
    });
    
    function drawLine(data, maxVal, color, fillColor) {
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
    
    drawLine(scoresData, 100, '#00b4ff', 'rgba(0,180,255,0.06)');
    drawLine(stockData, maxStock, '#8b5cf6', 'rgba(139,92,246,0.06)');
    
    if (currentDay >= 1 && currentDay <= timelineDays) {
      const cx = pad.left + step * (currentDay - 1);
      ctx.strokeStyle = 'rgba(0, 255, 208, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, pad.top);
      ctx.lineTo(cx, pad.top + cH);
      ctx.stroke();
      ctx.setLineDash([]);
      
      const scoreY = pad.top + cH - (scoresData[currentDay - 1] / 100) * cH;
      ctx.fillStyle = '#00ffd0';
      ctx.beginPath();
      ctx.arc(cx, scoreY, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // expose __simState for collab.js
  window.__simState = window.__simState || {};
  Object.defineProperties(window.__simState, {
    cellTypes: { get: () => cellTypes, set: (v) => { for(let rr=0;rr<ROWS;rr++) for(let cc=0;cc<COLS;cc++) { if (v && v[rr]) cellTypes[rr][cc]=v[rr][cc]; } } },
    cellsByDay: { get: () => cellsByDay, set: (v) => { for(let d=1;d<100;d++) for(let rr=0;rr<ROWS;rr++) for(let cc=0;cc<COLS;cc++) { if (v && v[d] && v[d][rr]) cellsByDay[d][rr][cc]=v[d][rr][cc]; } cells = cellsByDay[currentDay]; } },
    inventory: { get: () => inv, set: (v) => { Object.assign(inv, v); } },
    simMode: { get: () => simMode },
    materialSchedules: { get: () => materialSchedules, set: (v) => { 
      Object.assign(materialSchedules, v); 
      if (typeof window.__simState.syncMaterialsWithGantt === 'function') window.__simState.syncMaterialsWithGantt();
      else renderSchedulePanel(); 
    } },
    currentDay: { get: () => currentDay, set: (v) => { currentDay = v; onDayChanged(); } },
    timelineDays: { get: () => timelineDays, set: (v) => { timelineDays = v; } }
  });
  Object.assign(window.__simState, {
    syncTimelineWithGantt: function(totalDays) {
      if (timelineDays !== totalDays) {
        timelineDays = Math.max(5, Math.min(100, totalDays));
        const schedDaysInput = document.getElementById('schedTotalDays');
        if (schedDaysInput) schedDaysInput.value = timelineDays;
        const slider = document.getElementById('tpSlider');
        if (slider) slider.max = timelineDays;
        const totalLbl = document.getElementById('tpTotalDays');
        if (totalLbl) totalLbl.textContent = timelineDays;
        if (currentDay > timelineDays) currentDay = timelineDays;
        if (slider) slider.value = currentDay;
        
        if (window.socket && window.currentRoomId) {
          window.socket.emit('schedule:update', { materialSchedules, timelineDays });
        }
        updateScores();
        if (typeof drawHeatmap === 'function' && heatmapVisible) drawHeatmap();
        renderSchedulePanel();
      }
    },

    paint: function(r,c,ctype){
      cellTypes[r][c]=ctype;
      var el=getCellEl(r,c);
      if(el){ el.className="grid-cell "+ctype; if(matColor[ctype]) el.style.background = matColor[ctype]; else el.style.background = ""; el.textContent=cellLbl[ctype]||''; el.classList.add('just-painted'); setTimeout(function(){el.classList.remove('just-painted');},300); }
    },
    place: function(r,c,type){ place(r,c,type); },
    removeAt: function(r,c){
      if(!cells[r][c]) return;
      inv[cells[r][c]]++; for(let d=currentDay;d<100;d++) cellsByDay[d][r][c]=null; cells=cellsByDay[currentDay];
      renderChip(r,c); updateCounters(); updateScores();
      if (window.socket && window.currentRoomId) {
        window.socket.emit('cell:remove', { r, c, cellsByDay });
      }
    },
    setMode: function(m){ setMode(m); },
    setModeExternal: function(m){
      simMode = m;
      // 同步更新所有 UI 面板的顯示狀態（與 setMode 保持一致）
      if (palette)   palette.style.display   = m === 'layout' ? '' : 'none';
      if (toolboxEl) toolboxEl.style.display = m === 'place'  ? '' : 'none';
      if (actionsEl) actionsEl.style.display = m === 'place'  ? '' : 'none';
      const timePlayer  = document.getElementById('timelinePlayer');
      const trendChartEl = document.getElementById('trendChartCard');
      if (timePlayer)    timePlayer.style.display    = m === 'place' ? 'flex' : 'none';
      if (trendChartEl)  trendChartEl.style.display  = m === 'place' ? '' : 'none';
      if (btnLayout) { btnLayout.classList.toggle('active', m === 'layout'); }
      if (btnPlace)  { btnPlace.classList.toggle('active',  m === 'place'); }
      if (tipEl) tipEl.textContent = m === 'layout'
        ? '先繪製工地格網配置，再放置材料'
        : '點擊下方材料，拖曳至格網中放置';
      buildGrid(); updateCounters(); updateScores();
    },
    autoOptimize: function(){
      doReset();
      const wc = workCells();
      const materials = Object.keys(matLabel).sort((a,b) => matFreq[b] - matFreq[a]);
      
      let ganttUpdated = false;

      for (const mat of materials) {
        const schedule = materialSchedules[mat] || { arrivalDay: 1, arrivalQty: 2, dailyConsume: 1 };
        const gantt = window.__ganttState ? window.__ganttState.getPhases() : null;
        let pIdx = schedule.phaseIdx !== undefined ? schedule.phaseIdx : (mat === 'pipe' ? 3 : 2);
        let phaseData = (gantt && gantt.before && gantt.before[pIdx]) ? gantt.before[pIdx] : null;
        
        let arrival = phaseData ? (phaseData[0] + 1) : parseInt(schedule.arrivalDay) || 1;
        let duration = phaseData ? phaseData[1] : 1;
        let leave = Math.min(arrival + duration, timelineDays + 1);
        
        let totalQty = schedule.arrivalQty || 2;
        let qty = Math.ceil(schedule.dailyConsume || 1);
        
        function getValidCells(arr, lev) {
          const cells = [];
          for (let r=0; r<ROWS; r++) {
            for (let c=0; c<COLS; c++) {
              if (cellTypes[r][c] === 'free') {
                let isFree = true;
                for (let d = arr; d < lev; d++) {
                  if (d < 100 && cellsByDay[d][r][c] !== null) { isFree = false; break; }
                }
                if (isFree) cells.push({ r, c, d: minDist(r, c, wc), cdist: Math.abs(c - COLS/2) });
              }
            }
          }
          return cells;
        }

        let validCells = getValidCells(arrival, leave);

        // 如果空間不夠，自動遞迴提前進場 (Auto Advance Iteratively)
        let advanced = false;
        while (validCells.length < qty) {
          const currentEnd = (phaseData ? phaseData[0] : 0) + duration;
          let newStart = (arrival - 1) - 1; // 往前提早一天
          if (newStart < 0) break; // 不能早於第一天
          
          let actualDuration = currentEnd - newStart;
          
          arrival = newStart + 1;
          duration = actualDuration;
          leave = Math.min(arrival + duration, timelineDays + 1);
          
          validCells = getValidCells(arrival, leave);
          advanced = true;
        }
        
        if (advanced && gantt && gantt.before && gantt.before[pIdx]) {
          gantt.before[pIdx][0] = arrival - 1;
          gantt.before[pIdx][1] = duration;
          window.__ganttState.update(gantt.phases, gantt.before, gantt.after);
          ganttUpdated = true;
          schedule.arrivalDay = arrival;
        }
        
        // 如果依然找不到足夠空間，強制使用所有可配置區 (允許重疊/覆蓋)
        // 這是為了在畫面上格子太少時，至少能把材料放上去，避免使用者覺得 AI 沒做事
        if (validCells.length < qty) {
          validCells = []; // 先清空，再重新加入所有可配置區
          for (let r=0; r<ROWS; r++) {
            for (let c=0; c<COLS; c++) {
              if (cellTypes[r][c] === 'free') {
                validCells.push({ r, c, d: minDist(r, c, wc), cdist: Math.abs(c - COLS/2) });
              }
            }
          }
        }
        
        // 放置材料：相同材料盡量放一起 (Grouping)
        let placed = 0;
        const used = new Set();
        const selectedCells = [];
        
        while (placed < qty && validCells.length > used.size) {
          let avail = validCells.map((f, idx) => ({f, idx})).filter(x => !used.has(x.idx));
          if (selectedCells.length === 0) {
            avail.sort((a,b) => a.f.d - b.f.d || a.f.cdist - b.f.cdist);
          } else {
            avail.sort((a,b) => {
              let distA = Math.min(...selectedCells.map(sc => Math.abs(sc.r - a.f.r) + Math.abs(sc.c - a.f.c)));
              let distB = Math.min(...selectedCells.map(sc => Math.abs(sc.r - b.f.r) + Math.abs(sc.c - b.f.c)));
              return distA - distB || a.f.d - b.f.d;
            });
          }
          
          const item = avail[0];
          used.add(item.idx);
          selectedCells.push(item.f);
          
          for (let d = arrival; d < leave; d++) {
            if (d < 100) cellsByDay[d][item.f.r][item.f.c] = mat;
          }
          placed++;
        }
      }
      
      cells = cellsByDay[currentDay];
      buildGrid(); 
      updateCounters(); 
      updateScores();
      if (typeof renderSchedulePanel === 'function') renderSchedulePanel();
      if (typeof drawHeatmap === 'function' && heatmapVisible) drawHeatmap();
      
      if (ganttUpdated && window.socket && window.currentRoomId) {
        window.socket.emit('schedule:update', { materialSchedules, timelineDays });
      }
      
      if (window.socket && window.currentRoomId) {
        window.socket.emit('sim:auto_optimize', { cellsByDay });
      }
      
      // 跳轉到第一個材料進場的日子，並自動播放時間軸讓使用者看見動態變化
      if (typeof window.__simState.syncDay === 'function') {
         let firstArrival = timelineDays;
         for (const m in materialSchedules) {
            let arr = parseInt(materialSchedules[m].arrivalDay) || 1;
            if (arr < firstArrival) firstArrival = arr;
         }
         window.__simState.syncDay(firstArrival);
         setTimeout(() => {
            const playBtn = document.getElementById('tpPlayBtn');
            if (playBtn && !playBtn.classList.contains('playing')) {
               playBtn.click();
            }
         }, 500);
      }
      
      showToast('🤖 AI 最佳化完成！為您自動播放材料進場排程！', 'success');
      return true;
    },
    syncMaterialsWithGantt: function() {
      const gantt = window.__ganttState ? window.__ganttState.getPhases() : null;
      if (!gantt || !gantt.phases || !gantt.before) return;
      
      for (const key in materialSchedules) {
        const sched = materialSchedules[key];
        let pIdx = sched.phaseIdx !== undefined ? sched.phaseIdx : (key === 'pipe' ? 3 : 2);
        if (pIdx >= gantt.phases.length) pIdx = gantt.phases.length - 1;
        sched.phaseIdx = pIdx;
        sched.arrivalDay = gantt.before[pIdx][0] + 1; // gantt start is 0-indexed
        
        const phaseDuration = gantt.before[pIdx][1];
        sched.arrivalQty = Math.ceil(phaseDuration * (sched.dailyConsume || 0));
      }
      renderSchedulePanel();
      renderTimelineMilestones();

      renderMatTools();
      if (window.socket && window.currentRoomId) {
        window.socket.emit('schedule:update', { materialSchedules, timelineDays });
      }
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
    syncSchedule: function(ms, td) {
      if (ms) {
        Object.keys(materialSchedules).forEach(k => delete materialSchedules[k]);
        Object.assign(materialSchedules, ms);
      }
      if (td !== undefined) timelineDays = td;
      renderSchedulePanel();
      drawTrendChart();
    },
    syncDay: function(d) {
      currentDay = d;
      const slider = document.getElementById('tpSlider');
      if (slider) {
         slider.value = d;
         if (typeof updateTimelineUI === 'function') updateTimelineUI(d);
      }
      onDayChanged();
    },
    updateCounters: function(){ updateCounters(); },
    updateScores: function(){ updateScores(); },
    drawTrendChart: function(){ drawTrendChart(); },
    fixStorageShortage: function(key) {
      const sched = materialSchedules[key];
      if (!sched) return;
      const gantt = window.__ganttState ? window.__ganttState.getPhases() : null;

      let pIdx = sched.phaseIdx !== undefined ? sched.phaseIdx : (key === 'pipe' ? 3 : 2);
      const currentDuration = (gantt && gantt.before && gantt.before[pIdx]) ? gantt.before[pIdx][1] : 1;
      const currentStart   = (gantt && gantt.before && gantt.before[pIdx]) ? gantt.before[pIdx][0] : 1;
      const currentEnd     = currentStart + currentDuration;
      const totalQty       = sched.arrivalQty || 2;
      const wc             = workCells();

      // Step 1: 尋找該材料在其進場期間內，最大佔用的格子數
      let existingCount = 0;
      for (let d = currentStart; d < currentEnd; d++) {
        if (!cellsByDay[d]) continue;
        let dayCount = 0;
        for (let r=0; r<ROWS; r++) {
          for (let c=0; c<COLS; c++) {
            if (cellsByDay[d][r][c] === key) dayCount++;
          }
        }
        if (dayCount > existingCount) existingCount = dayCount;
      }
      // ── Step 2: 計算「最少需要幾格」才能在工期內消化掉總量 ───
      const minCells = Math.ceil(totalQty / currentDuration);
      const neededExtra = Math.max(0, minCells - existingCount);

      // ── Step 3: 若需補格子，從空閒格中自動挑選最近的格子 ────
      if (neededExtra > 0) {
        // 找出在整個工期範圍都空閒、且 cellType === 'free' 的格子
        const validCells = [];
        for (let r=0; r<ROWS; r++) {
          for (let c=0; c<COLS; c++) {
            if (cellTypes[r][c] !== 'free') continue;
            if (cells[r][c] && cells[r][c] !== key) continue; // 被別的材料佔用
            let isFree = true;
            for (let d = currentStart; d < currentEnd; d++) {
              if (d < 100 && cellsByDay[d][r][c] && cellsByDay[d][r][c] !== key) {
                isFree = false; break;
              }
            }
            if (isFree) validCells.push({ r, c, dist: minDist(r, c, wc) });
          }
        }
        // 依距離排序，挑最近的
        validCells.sort((a, b) => a.dist - b.dist);

        let placed = 0;
        for (const cell of validCells) {
          if (placed >= neededExtra) break;
          // 把這格寫入工期每一天
          for (let d = currentStart; d < currentEnd; d++) {
            if (d < 100) cellsByDay[d][cell.r][cell.c] = key;
          }
          cells[cell.r][cell.c] = key; // 同步當天
          placed++;
        }

        if (placed < neededExtra) {
          // 若工地真的沒有空間，才回退改排程：往前拉長工期
          const maxAvail = existingCount + placed;
          if (maxAvail <= 0) {
            alert('工地可配置區已全滿，無法自動放置！請先清除部分材料。');
            return;
          }
          const requiredDuration = Math.ceil(totalQty / maxAvail);
          let newStart = currentEnd - requiredDuration;
          if (newStart < 0) newStart = 0;
          const actualDuration = currentEnd - newStart;

          if (gantt && gantt.before && gantt.before[pIdx]) {
            gantt.before[pIdx][0] = newStart;
            gantt.before[pIdx][1] = actualDuration;
            // Removed sched.dailyConsume recalculation to preserve user input
            if (window.__ganttState && window.__ganttState.update)
              window.__ganttState.update(gantt.phases, gantt.before, gantt.before);
            if (window.socket && window.currentRoomId)
              window.socket.emit('gantt:update', { phases: gantt.phases, before: gantt.before, after: gantt.before });
          }
          setTimeout(() => alert(`空間有限！已自動將 ${matLabel[key]} 進場日提前至第 ${newStart+1} 天，並調整日消耗量為 ${sched.dailyConsume}。`), 200);
        }
      }

      // ── Step 4: 同步日消耗量 → 格子數 ───────────────────────
      let finalCount = 0;
      for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++)
        if(cells[r][c] === key) finalCount++;
      if (finalCount > 0) {
        // Removed sched.dailyConsume recalculation to preserve user input
      }

      // ── Step 5: 刷新全部 UI ──────────────────────────────────
      buildGrid();
      updateCounters();
      updateScores();
      if (typeof window.__simState.syncMaterialsWithGantt === 'function')
        window.__simState.syncMaterialsWithGantt();
      else renderSchedulePanel();
      drawTrendChart();
    }
  });

  window.__simState.remapMaterialPhases = function(oldToNewMap) {
    for (const key in materialSchedules) {
      const sched = materialSchedules[key];
      if (sched.phaseIdx !== undefined && oldToNewMap[sched.phaseIdx] !== undefined) {
        sched.phaseIdx = oldToNewMap[sched.phaseIdx];
      }
    }
  };

  window.__simState.removeCustomMaterial = function(matId) {
    delete matLabel[matId];
    delete matFreq[matId];
    delete matColor[matId];
    delete inv[matId];
    if (materialSchedules[matId]) delete materialSchedules[matId];
    
    for (let d = 1; d < 100; d++) {
      if (!cellsByDay[d]) continue;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (cellsByDay[d][r][c] === matId) cellsByDay[d][r][c] = null;
        }
      }
    }
    cells = cellsByDay[currentDay];
    
    renderMatTools();
    if (simMode === 'place') renderSchedulePanel();
    buildGrid();
    updateCounters();
    updateScores();
  };

  window.__simState.addCustomMaterial = function(mat) {
    matLabel[mat.id] = mat.name;
    matFreq[mat.id] = mat.freq;
    matColor[mat.id] = mat.color;
    if (!(mat.id in inv)) inv[mat.id] = 2;
    if (!(mat.id in materialSchedules)) {
      materialSchedules[mat.id] = { arrivalDay: 1, arrivalQty: 2, dailyConsume: 1.0 };
    }
    renderMatTools();
    if (simMode === 'place') {
      renderSchedulePanel();
      drawTrendChart();
    }
  };

  document.getElementById('addCustomMatBtn')?.addEventListener('click', () => {
    const name = prompt('請輸入自訂材料名稱：');
    if (!name) return;
    const id = 'mat_' + Date.now();
    const color = '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0');
    const mat = { id, name, freq: 1, color };
    if (window.socket && window.currentRoomId) {
      window.socket.emit('sim:add_material', mat);
    } else {
      window.__simState.addCustomMaterial(mat);
    }
  });

  document.getElementById('quickAddMatSelect')?.addEventListener('change', (e) => {
    const type = e.target.value;
    if (!type) return;
    
    e.target.value = "";
    
    let baseName = matLabel[type] || '自訂材料';
    let baseColor = matColor[type] || '#888';
    
    const name = prompt(`請輸入新的${baseName}名稱 (例如: 基礎${baseName})：`, `新的${baseName}`);
    if (!name) return;
    
    const id = 'mat_' + Date.now();
    const color = baseColor;
    const mat = { id, name, freq: 2, color };
    
    if (window.socket && window.currentRoomId) {
      window.socket.emit('sim:add_material', mat);
    } else {
      window.__simState.addCustomMaterial(mat);
    }
  });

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
    const W = canvas.offsetWidth || canvas.parentElement?.offsetWidth || 0;
    if (W <= 0) return; // 元素不可見時跳過，避免清空畫布
    canvas.width = W;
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
    const W = canvas.offsetWidth || canvas.parentElement?.offsetWidth || 0;
    if (W <= 0) return; // 元素不可見時跳過
    canvas.width = W;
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
    const W = canvas.offsetWidth || canvas.parentElement?.offsetWidth || 0;
    if (W <= 0) return; // 元素不可見時跳過
    canvas.width = W;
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

  // --- 重繪所有統計圖表（可安全呼叫多次） ---
  function redrawAllCharts() {
    drawDistChart();
    drawTimeChart();
    drawRiskChart();
    if (window.__simState && window.__simState.drawTrendChart) {
      window.__simState.drawTrendChart();
    }
  }

  // 確保 canvas 可取得有效寬度後才繪製
  function tryRedrawCharts() {
    const distCanvas = document.getElementById('distChart');
    const effectiveW = distCanvas
      ? (distCanvas.offsetWidth || distCanvas.parentElement?.offsetWidth || 0)
      : 0;
    if (effectiveW > 0) {
      redrawAllCharts();
    } else {
      setTimeout(tryRedrawCharts, 150);
    }
  }

  // 捲動到 #analysis 區塊時觸發繪製（不鎖定，可多次觸發）
  let chartDrawTimer = null;
  const io = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) {
      clearTimeout(chartDrawTimer);
      chartDrawTimer = setTimeout(() => {
        tryRedrawCharts();
      }, 100);
    }
  }, { threshold: 0.05 });

  const analysisEl = document.getElementById('analysis');
  if (analysisEl) {
    io.observe(analysisEl);
    // 用 ResizeObserver 監聽 analysis section 的尺寸變化
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => {
        clearTimeout(chartDrawTimer);
        chartDrawTimer = setTimeout(() => {
          tryRedrawCharts();
        }, 100);
      });
      ro.observe(analysisEl);
    }
  }

  // resize 時重繪
  window.addEventListener('resize', () => {
    clearTimeout(window._chartTimer);
    window._chartTimer = setTimeout(redrawAllCharts, 200);
  });

  // 頁面首次載入多次嘗試（給 scroll-snap 時間完成 layout）
  [400, 800, 1500].forEach(delay => setTimeout(tryRedrawCharts, delay));

  // Wire filter checkboxes
  document.querySelectorAll('.cf-check').forEach(cb => {
    cb.addEventListener('change', () => drawDistChart());
  });

  // 暴露給外部使用（例如 simMode 切換後重繪）
  window.__redrawAnalyticsCharts = redrawAllCharts;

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

  function drawGantt(data) {
    const total = Math.max(...data.map(x => x[0] + x[1]));
    const td = document.getElementById("ganttTotalDays");
    if(td) td.innerHTML = `預估總工期：<strong>${total} 天</strong>`;
    
    if (window.__simState && window.__simState.syncTimelineWithGantt) {
      window.__simState.syncTimelineWithGantt(total);
    }

    const canvas = document.getElementById('ganttCanvas');
    if (!canvas) return;
    const parentW = canvas.parentElement?.offsetWidth
      || canvas.parentElement?.parentElement?.offsetWidth
      || 0;
    const W = parentW - 28;
    if (W <= 0) return; // 元素不可見時跳過，避免清空畫布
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
        ctx.fillText('D' + (w + 1), x + weekW / 2, padT - 10);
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
      if (bw > 30) ctx.fillText(d + 'D', x1 + bw / 2, by + bh / 2 + 4);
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
    const total = Math.max(...BEFORE.map(x => x[0] + x[1]));
    const td = document.getElementById('ganttTotalDays');
    if (td) td.innerHTML = `預估總工期：<strong>${total} 天</strong>`;
  }

  function buildPhaseLegend() {
    const wrap = document.getElementById('ganttPhases');
    if (!wrap) return;
    wrap.innerHTML = PHASES.map(p =>
      `<span class="gphase"><span class="gphase-dot" style="background:${p.color}"></span>${p.name}</span>`
    ).join('');
  }

  function render() {
    drawGantt(BEFORE);
  }

  // 捲動到排程區塊時觸發繪製（不鎖定，可多次觸發）
  let ganttDrawTimer = null;

  function tryRenderGantt() {
    const canvas = document.getElementById('ganttCanvas');
    if (canvas && canvas.parentElement && canvas.parentElement.offsetWidth > 0) {
      render();
    } else {
      setTimeout(tryRenderGantt, 150);
    }
  }

  const io = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      clearTimeout(ganttDrawTimer);
      ganttDrawTimer = setTimeout(() => { tryRenderGantt(); }, 100);
    }
  }, { threshold: 0.05 });

  const schedEl = document.getElementById('schedule');
  if (schedEl) {
    io.observe(schedEl);
    buildPhaseLegend();
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => {
        clearTimeout(ganttDrawTimer);
        ganttDrawTimer = setTimeout(() => tryRenderGantt(), 100);
      });
      ro.observe(schedEl);
    }
  }

  // 頁面載入後多次嘗試繪製
  [500, 1000, 1800].forEach(delay => setTimeout(() => { buildPhaseLegend(); tryRenderGantt(); }, delay));

  window.addEventListener('resize', () => {
    clearTimeout(window._ganttTimer);
    window._ganttTimer = setTimeout(render, 200);
  });

  // Editor Logic
  const ganttModal = document.getElementById('ganttModalOverlay');
  const ganttEditorList = document.getElementById('ganttEditorList');
  let editItems = []; // Temporary state for editor

  function updateEditItemsFromDOM() {
    const rows = ganttEditorList.querySelectorAll('.g-edit-row');
    rows.forEach((row, i) => {
      if (editItems[i]) {
        editItems[i].phase.name = row.querySelector('.g-name').value || '未命名';
        editItems[i].phase.color = row.querySelector('.g-color').value || '#ffffff';
        editItems[i].before[0] = parseInt(row.querySelector('.g-b-start').value)||0;
        editItems[i].before[1] = parseInt(row.querySelector('.g-b-dur').value)||1;
      }
    });
  }

  document.getElementById('editGanttBtn')?.addEventListener('click', () => {
    editItems = PHASES.map((p, i) => ({
      originalIndex: i,
      phase: { ...p },
      before: [...(BEFORE[i] || [0, 1])]
    }));
    renderGanttEditor();
    ganttModal.style.display = 'flex';
    // 確保 modal 顯示後甘特圖重繪（避免 offsetWidth=0）
    setTimeout(() => render(), 50);
  });
  
  document.getElementById('cancelGanttBtn')?.addEventListener('click', () => {
    ganttModal.style.display = 'none';
  });
  
  document.getElementById('addGanttPhaseBtn')?.addEventListener('click', () => {
    updateEditItemsFromDOM();
    editItems.push({
      originalIndex: -1,
      phase: { name: '新施工項目', color: '#8aa8c8' },
      before: [0, 1]
    });
    renderGanttEditor();
  });
  
  document.getElementById('saveGanttBtn')?.addEventListener('click', () => {
    updateEditItemsFromDOM();
    
    // 依據起始天數進行排序
    editItems.sort((a, b) => a.before[0] - b.before[0]);
    
    // 建立新舊索引對照表，供材料排程連動使用
    const oldToNewMap = {};
    editItems.forEach((item, newIdx) => {
      if (item.originalIndex !== -1) {
        oldToNewMap[item.originalIndex] = newIdx;
      }
    });
    
    if (window.__simState && window.__simState.remapMaterialPhases) {
      window.__simState.remapMaterialPhases(oldToNewMap);
    }

    PHASES = editItems.map(item => item.phase);
    BEFORE = editItems.map(item => item.before);
    
    if (window.socket && window.currentRoomId) {
      window.socket.emit('gantt:update', { phases: PHASES, before: BEFORE, after: BEFORE });
    }
    
    ganttModal.style.display = 'none';
    buildPhaseLegend();
    render();
    if (window.__simState && window.__simState.syncMaterialsWithGantt) {
      window.__simState.syncMaterialsWithGantt();
    }
  });
  
  function renderGanttEditor() {
    ganttEditorList.innerHTML = '';
    editItems.forEach((item, i) => {
      const p = item.phase;
      const b = item.before;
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
          <label style="font-size:0.7rem; color:#ff4757;">開始天數</label>
          <input type="number" class="g-b-start" value="${b[0]}" min="0" style="width:100%; padding:6px; background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:4px; margin-top:4px;">
        </div>
        <div style="flex:1; min-width:60px;">
          <label style="font-size:0.7rem; color:#ff4757;">預估工期(天)</label>
          <input type="number" class="g-b-dur" value="${b[1]}" min="1" style="width:100%; padding:6px; background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:4px; margin-top:4px;">
        </div>
        <div>
          <button class="g-del-btn" style="background:rgba(255,71,87,0.2); color:#ff4757; border:none; padding:8px 12px; border-radius:4px; cursor:pointer; margin-bottom: 2px;">刪除</button>
        </div>
      `;
      row.querySelector('.g-del-btn').addEventListener('click', () => {
        updateEditItemsFromDOM();
        editItems.splice(i, 1);
        renderGanttEditor();
      });
      
      row.querySelectorAll('input[type="number"]').forEach(input => {
        input.addEventListener('wheel', (e) => {
          e.preventDefault();
          const step = parseFloat(input.step) || 1;
          const min = !isNaN(parseFloat(input.min)) ? parseFloat(input.min) : -Infinity;
          const max = !isNaN(parseFloat(input.max)) ? parseFloat(input.max) : Infinity;
          let val = parseFloat(input.value) || 0;
          if (e.deltaY < 0) val += step;
          else val -= step;
          if (val < min) val = min;
          if (val > max) val = max;
          input.value = val;
        });
      });

      ganttEditorList.appendChild(row);
    });
  }

  // Expose global interface for collab.js
  window.__ganttState = {
    update: function(p, b, a) {
      PHASES = p; BEFORE = b; // ignoring 'a'
      buildPhaseLegend();
      render();
      if (window.__simState && window.__simState.syncMaterialsWithGantt) {
        window.__simState.syncMaterialsWithGantt();
      }
    },
    getPhases: function() {
      return { phases: PHASES, before: BEFORE };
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
    // 也監聽 change 事件（補強相容性）
    el.addEventListener('change', () => { updateSlider(cfg); calc(); });
  });

  // PDF export
  document.getElementById('exportReportBtn')?.addEventListener('click', () => {
    window.print();
  });

  // 初始計算：立即執行一次，並在 section 進入視野時重新執行
  function runInitCalc() {
    sliders.forEach(cfg => updateSlider(cfg));
    calc();
  }
  runInitCalc();

  // 用 IntersectionObserver 監聽 calculator section 進入視野時重新計算
  const calcSection = document.getElementById('calculator');
  if (calcSection && window.IntersectionObserver) {
    const calcIo = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        runInitCalc();
      }
    }, { threshold: 0.1 });
    calcIo.observe(calcSection);
  }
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


