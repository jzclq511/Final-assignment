const fs = require('fs');
let code = fs.readFileSync('public/collab.js', 'utf8');

const brokenBlock = `        socket.on('cell:placed', ({ r, c, matType, cellsByDay, by }) => {
      if (window.__simState) {
        if (cellsByDay) window.__simState.cellsByDay = cellsByDay;
        window.__simState.cells[r][c] = matType;
        window.__simState.syncInventoryFromServer(window.__simState.inventory);
        window.__simState.renderChip(r, c);
        window.__simState.updateScores();
      }
      addHistoryItem('place', \`在 \${MAT_LABEL[matType]} 放 [\${r},\${c}]\`, HISTORY_COLOR.place);
    });

    socket.on('cell:removed', ({ r, c, cellsByDay }) => {
      if (window.__simState) {
        if (cellsByDay) window.__simState.cellsByDay = cellsByDay;
        window.__simState.cells[r][c] = null;
        window.__simState.syncInventoryFromServer(window.__simState.inventory);
        window.__simState.renderChip(r, c);
        window.__simState.updateScores();
      }
      addHistoryItem('remove', \`移除 [\${r},\${c}]\`, HISTORY_COLOR.remove);
    });left', ({ userId, users }) => {`;

const fixedBlock = `        scheduleSection.scrollIntoView({ behavior: 'smooth' });
      } else {
        const simulatorSection = document.getElementById('simulator');
        if (simulatorSection) simulatorSection.scrollIntoView({ behavior: 'smooth' });
      }

      updateCollabBar(state.users);
      updateNavCollab(state.users);
      updateHistoryDrawer(state.history);
      showChatPanel();

      showToast(\`✅ 進入房間 \${currentRoomId}\`, 'success');
      updateUrlRoomParam(rid);
    });

    socket.on('room:user_joined', ({ users }) => {
      onlineUsers = users;
      updateCollabBar(users);
      updateNavCollab(users);
    });

    socket.on('room:user_left', ({ userId, users }) => {`;

code = code.replace(brokenBlock, fixedBlock);

// Now update the REAL cell:placed and cell:removed
const realPlaced = `    socket.on('cell:placed', ({ r, c, matType, by }) => {
      if (window.__simState) {
        window.__simState.cells[r][c] = matType;
        window.__simState.syncInventoryFromServer(window.__simState.inventory);
        window.__simState.renderChip(r, c);
        window.__simState.updateScores();
      }
      addHistoryItem('place', \`放置 \${MAT_LABEL[matType]} 於 [\${r},\${c}]\`, HISTORY_COLOR.place);
    });`;

const updatedPlaced = `    socket.on('cell:placed', ({ r, c, matType, cellsByDay, by }) => {
      if (window.__simState) {
        if (cellsByDay) window.__simState.cellsByDay = cellsByDay;
        window.__simState.cells[r][c] = matType;
        window.__simState.syncInventoryFromServer(window.__simState.inventory);
        window.__simState.renderChip(r, c);
        window.__simState.updateScores();
      }
      addHistoryItem('place', \`放置 \${MAT_LABEL[matType] || '材料'} 於 [\${r},\${c}]\`, HISTORY_COLOR.place);
    });`;

const realRemoved = `    socket.on('cell:removed', ({ r, c }) => {
      if (window.__simState) {
        window.__simState.cells[r][c] = null;
        window.__simState.renderChip(r, c);
        window.__simState.updateScores();
      }
      addHistoryItem('remove', \`移除 [\${r},\${c}] 的材料\`, HISTORY_COLOR.remove);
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

// Fallback regex if precise matching fails due to encoding
code = code.replace(/socket\.on\('cell:placed'[\s\S]*?addHistoryItem.*?place'\);\s*\}\);/, updatedPlaced);
code = code.replace(/socket\.on\('cell:removed'[\s\S]*?addHistoryItem.*?remove'\);\s*\}\);/, updatedRemoved);

fs.writeFileSync('public/collab.js', code);
console.log('Fixed collab.js');
