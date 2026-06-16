const http = require('http');
http.get('http://localhost:3000/api/rooms/OX9HQDUV/state', res => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    try {
      const state = JSON.parse(data);
      if (!state.cellsByDay) { console.log("NO CELLS"); return; }
      let timelineDays = state.timelineDays || 12;
      console.log("Timeline days:", timelineDays);
      let d = timelineDays;
      console.log(`Day ${d}:`);
      let found = false;
      for (let r=0; r<state.cellsByDay[d].length; r++) {
         for (let c=0; c<state.cellsByDay[d][r].length; c++) {
            if (state.cellsByDay[d][r][c] !== null) {
               console.log(`[${r},${c}] = ${state.cellsByDay[d][r][c]}`);
               found = true;
            }
         }
      }
      if (!found) console.log("EMPTY GRID");
    } catch(e) {
      console.error(e);
    }
  });
});
