const fs = require('fs');
const jsdom = require("jsdom");
const { JSDOM } = jsdom;

const html = fs.readFileSync('g:/Final assignment/public/index.html', 'utf8');
const scriptContent = fs.readFileSync('g:/Final assignment/public/script.js', 'utf8');

const dom = new JSDOM(html, { runScripts: "dangerously" });
const window = dom.window;
const document = window.document;

// Mock socket
window.socket = { emit: () => {} };
window.currentRoomId = "123";
window.__ganttState = { getPhases: () => ({ phases: [], before: [[1,4],[4,3],[6,3]], after: [] }), update: () => {} };

// Run script
const scriptEl = document.createElement("script");
scriptEl.textContent = scriptContent;
document.body.appendChild(scriptEl);

// Initialize some state
setTimeout(() => {
  try {
    console.log("simMode:", window.simMode);
    
    // Draw some free cells
    window.cellTypes[5][5] = 'free';
    window.cellTypes[5][6] = 'free';
    
    // Run autoOptimize
    console.log("Running autoOptimize...");
    window.__simState.autoOptimize();
    
    // Check placed cells
    let placed = 0;
    for(let d=1; d<20; d++) {
       for(let r=0; r<15; r++) {
          for(let c=0; c<25; c++) {
             if (window.cellsByDay[d][r][c]) placed++;
          }
       }
    }
    console.log("Total placed blocks across days:", placed);
    
  } catch(e) {
    console.error("ERROR:", e);
  }
}, 500);
