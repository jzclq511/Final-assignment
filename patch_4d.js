const fs = require('fs');

// 1. UPDATE SCRIPT.JS
let script = fs.readFileSync('public/script.js', 'utf8');

// Replace cells initialization
script = script.replace(
  "const cells = Array.from({length:ROWS}, () => Array(COLS).fill(null));",
  "const cellsByDay = Array.from({length: 100}, () => Array.from({length:ROWS}, () => Array(COLS).fill(null)));\n  let cells = cellsByDay[1];"
);

// Update undo/redo
script = script.replace(
  "undoStack.push({ cells: cells.map(r => [...r]), inv: {...inv} });",
  "undoStack.push({ cellsByDay: cellsByDay.map(day => day.map(r => [...r])), inv: {...inv} });"
).replace(
  "redoStack.push({ cells: cells.map(r => [...r]), inv: {...inv} });",
  "redoStack.push({ cellsByDay: cellsByDay.map(day => day.map(r => [...r])), inv: {...inv} });"
).replace(
  "undoStack.push({ cells: cells.map(r => [...r]), inv: {...inv} });",
  "undoStack.push({ cellsByDay: cellsByDay.map(day => day.map(r => [...r])), inv: {...inv} });"
).replace(
  "for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cells[r][c]=snap.cells[r][c];\n    Object.assign(inv, snap.inv);",
  "for(let d=1; d<100; d++) for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cellsByDay[d][r][c]=snap.cellsByDay[d][r][c];\n    cells = cellsByDay[currentDay];\n    Object.assign(inv, snap.inv);"
).replace(
  "for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cells[r][c]=snap.cells[r][c];\n    Object.assign(inv, snap.inv);",
  "for(let d=1; d<100; d++) for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cellsByDay[d][r][c]=snap.cellsByDay[d][r][c];\n    cells = cellsByDay[currentDay];\n    Object.assign(inv, snap.inv);"
);

// Update mode change / clear grid
script = script.replace(
  "for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cells[r][c]=null;\n      for(const k in inv) inv[k]=2;",
  "for(let d=1; d<100; d++) for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cellsByDay[d][r][c]=null;\n      cells = cellsByDay[currentDay];\n      for(const k in inv) inv[k]=2;"
);

// Update place
script = script.replace(
  "cells[r][c]=type;",
  "for (let d = currentDay; d < 100; d++) cellsByDay[d][r][c] = type;\n    cells = cellsByDay[currentDay];"
);

// Update removeAt
script = script.replace(
  "cells[r][c]=null;",
  "for (let d = currentDay; d < 100; d++) cellsByDay[d][r][c] = null;\n    cells = cellsByDay[currentDay];"
);

// Update doReset
script = script.replace(
  "function doReset(){ for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cells[r][c]=null;",
  "function doReset(){ for(let d=1; d<100; d++) for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) cellsByDay[d][r][c]=null;\n    cells = cellsByDay[currentDay];"
);

// Update __simState
script = script.replace(
  "cells: { get: () => cells, set: (v) => { for(let rr=0;rr<ROWS;rr++) for(let cc=0;cc<COLS;cc++) cells[rr][cc]=v[rr][cc]; } },",
  "cellsByDay: { get: () => cellsByDay, set: (v) => { for(let d=1;d<100;d++) for(let rr=0;rr<ROWS;rr++) for(let cc=0;cc<COLS;cc++) cellsByDay[d][rr][cc]=v[d][rr][cc]; cells = cellsByDay[currentDay]; } },"
);
script = script.replace(
  "inv[cells[r][c]]++; cells[r][c]=null;",
  "inv[cells[r][c]]++; for(let d=currentDay;d<100;d++) cellsByDay[d][r][c]=null; cells=cellsByDay[currentDay];"
);

// Update calcScoresForDay
script = script.replace(
  "function calcScoresForDay(d) {\n    const wc = workCells();\n    const placed=[];\n    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if(cells[r][c]&&cellTypes[r][c]===T.FREE) placed.push({r,c,type:cells[r][c]});\n    if (!placed.length) return {dist:0,conflict:0,safety:0,eff:0,overall:0};",
  "function calcScoresForDay(d) {\n    const oldCells = cells;\n    cells = cellsByDay[d];\n    const wc = workCells();\n    const placed=[];\n    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if(cells[r][c]&&cellTypes[r][c]===T.FREE) placed.push({r,c,type:cells[r][c]});\n    if (!placed.length) { cells = oldCells; return {dist:0,conflict:0,safety:0,eff:0,overall:0}; }"
);
script = script.replace(
  "const overall = Math.round(distScore*.35+conflictScore*.25+safetyScore*.25+effScore*.15);\n    return { dist: distScore, conflict: conflictScore, safety: safetyScore, eff: effScore, overall };",
  "const overall = Math.round(distScore*.35+conflictScore*.25+safetyScore*.25+effScore*.15);\n    const res = { dist: distScore, conflict: conflictScore, safety: safetyScore, eff: effScore, overall };\n    cells = oldCells;\n    return res;"
);

// Update onDayChanged
script = script.replace(
  "function onDayChanged() {\n    const dayLbl = document.getElementById('tpCurrentDay');",
  "function onDayChanged() {\n    cells = cellsByDay[currentDay];\n    const dayLbl = document.getElementById('tpCurrentDay');"
);

fs.writeFileSync('public/script.js', script);

// 2. UPDATE SERVER.JS
let server = fs.readFileSync('server.js', 'utf8');

server = server.replace(
  "cells: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),",
  "cellsByDay: Array.from({ length: 100 }, () => Array.from({ length: ROWS }, () => Array(COLS).fill(null))),"
);
server = server.replace(
  "cells:     room.cells,",
  "cellsByDay: room.cellsByDay,"
);
server = server.replace(
  "room.cells     = Array.from({ length: ROWS }, () => Array(COLS).fill(null));",
  "room.cellsByDay = Array.from({ length: 100 }, () => Array.from({ length: ROWS }, () => Array(COLS).fill(null)));"
);
server = server.replace(
  "room.cells     = Array.from({ length: ROWS }, () => Array(COLS).fill(null));",
  "room.cellsByDay = Array.from({ length: 100 }, () => Array.from({ length: ROWS }, () => Array(COLS).fill(null)));"
);
server = server.replace(
  "room.cells     = Array.from({ length: ROWS }, () => Array(COLS).fill(null));",
  "room.cellsByDay = Array.from({ length: 100 }, () => Array.from({ length: ROWS }, () => Array(COLS).fill(null)));"
);
server = server.replace(
  "room.cells     = Array.from({ length: ROWS }, () => Array(COLS).fill(null));",
  "room.cellsByDay = Array.from({ length: 100 }, () => Array.from({ length: ROWS }, () => Array(COLS).fill(null)));"
);

// Update cell:place in server.js
server = server.replace(
  "if (room.cells[r][c]) return;\n    room.cells[r][c] = matType;",
  "const day = room.currentDay || 1;\n    for (let d = day; d < 100; d++) room.cellsByDay[d][r][c] = matType;"
);
// Update cell:remove in server.js
server = server.replace(
  "if (!room.cells[r][c]) return;\n    const matType = room.cells[r][c];\n    room.cells[r][c] = null;",
  "const day = room.currentDay || 1;\n    const matType = room.cellsByDay[day][r][c];\n    if (!matType) return;\n    for (let d = day; d < 100; d++) room.cellsByDay[d][r][c] = null;"
);
server = server.replace(
  "if (room.cells[r][c]) {\n      room.inventory[room.cells[r][c]]++;\n      room.cells[r][c] = null;\n    }",
  "const day = room.currentDay || 1;\n    if (room.cellsByDay[day][r][c]) {\n      room.inventory[room.cellsByDay[day][r][c]]++;\n      for (let d = day; d < 100; d++) room.cellsByDay[d][r][c] = null;\n    }"
);

// Update sim:auto_optimize and mode:changed
server = server.replace(
  "cells: room.cells",
  "cellsByDay: room.cellsByDay"
);
server = server.replace(
  "cells: room.cells",
  "cellsByDay: room.cellsByDay"
);
server = server.replace(
  "cells: room.cells",
  "cellsByDay: room.cellsByDay"
);
server = server.replace(
  "if (room.inventory[matType] > 0 && room.cellTypes[r][c] === T.FREE && !room.cells[r][c]) {\n        room.cells[r][c] = matType;",
  "if (room.inventory[matType] > 0 && room.cellTypes[r][c] === T.FREE && !room.cellsByDay[room.currentDay||1][r][c]) {\n        for(let d=(room.currentDay||1); d<100; d++) room.cellsByDay[d][r][c] = matType;"
);

fs.writeFileSync('server.js', server);

// 3. UPDATE COLLAB.JS
let collab = fs.readFileSync('public/collab.js', 'utf8');
collab = collab.replace(
  "window.__simState.cells      = state.cells.map(row => [...row]);",
  "if (state.cellsByDay) window.__simState.cellsByDay = state.cellsByDay.map(day => day.map(r => [...r]));"
);
collab = collab.replace(
  "socket.on('mode:changed', ({ mode, cells, inventory }) => {\n      if (window.__simState) {\n        window.__simState.cells = cells;",
  "socket.on('mode:changed', ({ mode, cellsByDay, inventory }) => {\n      if (window.__simState) {\n        if(cellsByDay) window.__simState.cellsByDay = cellsByDay;"
);
collab = collab.replace(
  "socket.on('sim:optimized', ({ cells, inventory }) => {\n      if (window.__simState) {\n        window.__simState.cells = cells;",
  "socket.on('sim:optimized', ({ cellsByDay, inventory }) => {\n      if (window.__simState) {\n        if(cellsByDay) window.__simState.cellsByDay = cellsByDay;"
);
collab = collab.replace(
  "socket.on('sim:resetted', ({ cells, inventory }) => {\n      if (window.__simState) {\n        window.__simState.cells = cells;",
  "socket.on('sim:resetted', ({ cellsByDay, inventory }) => {\n      if (window.__simState) {\n        if(cellsByDay) window.__simState.cellsByDay = cellsByDay;"
);
collab = collab.replace(
  "sim.place = function(r, c, type) {\n      origPlace(r, c, type);\n      socket?.emit('cell:place', { r, c, matType: type });\n    };",
  "sim.place = function(r, c, type) {\n      origPlace(r, c, type);\n      socket?.emit('cell:place', { r, c, matType: type, day: window.__simState.currentDay });\n    };"
);
collab = collab.replace(
  "sim.removeAt = function(r, c) {\n      socket?.emit('cell:remove', { r, c });",
  "sim.removeAt = function(r, c) {\n      socket?.emit('cell:remove', { r, c, day: window.__simState.currentDay });"
);
fs.writeFileSync('public/collab.js', collab);
console.log('Done!');
