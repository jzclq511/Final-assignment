const fs = require('fs');
let code = fs.readFileSync('public/collab.js', 'utf8');

const updatedPlaced = `    socket.on('cell:placed', ({ r, c, matType, cellsByDay, by }) => {
      if (window.__simState) {
        if (cellsByDay) window.__simState.cellsByDay = cellsByDay;
        window.__simState.cells[r][c] = matType;
        window.__simState.syncInventoryFromServer(window.__simState.inventory);
        window.__simState.renderChip(r, c);
        window.__simState.updateScores();
      }
      addHistoryItem('place', \`放置 \${matType} 於 [\${r},\${c}]\`, HISTORY_COLOR.place);
    });`;

const updatedRemoved = `    socket.on('cell:removed', ({ r, c, cellsByDay }) => {
      if (window.__simState) {
        if (cellsByDay) window.__simState.cellsByDay = cellsByDay;
        window.__simState.cells[r][c] = null;
        window.__simState.syncInventoryFromServer(window.__simState.inventory);
        window.__simState.renderChip(r, c);
        window.__simState.updateScores();
      }
      addHistoryItem('remove', \`移除 [\${r},\${c}] 的材料\`, HISTORY_COLOR.remove);
    });`;

code = code.replace(/socket\.on\('cell:placed'[\s\S]*?HISTORY_COLOR\.place\);\s*\}\);/, updatedPlaced);
code = code.replace(/socket\.on\('cell:removed'[\s\S]*?HISTORY_COLOR\.remove\);\s*\}\);/, updatedRemoved);

fs.writeFileSync('public/collab.js', code);
console.log('Fixed collab.js handlers');
