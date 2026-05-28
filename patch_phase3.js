const fs = require('fs');
let c = fs.readFileSync('public/script.js', 'utf8');

// Find the exact bytes in the file
const idx = c.indexOf('const labels');
const snippet = c.slice(idx, idx+200);
console.log('snippet:', JSON.stringify(snippet));

// Extract the exact strings from the file itself and use them
const m = c.match(/const labels\s*=\s*\[('[^']+',\s*'[^']+',\s*'[^']+',\s*'[^']+')\]/);
if (!m) { console.log('MATCH FAILED'); process.exit(1); }
const existingArr = m[1]; // e.g. "'鋼筋', '混凝土', '模板', '管線'"
console.log('existingArr:', existingArr);

const oldBlock = `const labels   = [${existingArr}];
    const before   = [92, 88, 78, 65];
    const after    = [54, 50, 48, 43];
    const maxVal   = 110;`;

const newBlock = `const allLabels = [${existingArr}];
    const allBefore = [92, 88, 78, 65];
    const allAfter  = [54, 50, 48, 43];
    const active = getCheckedMaterials();
    const labels = allLabels.filter(l => active.includes(l));
    const before = allBefore.filter((_, i) => active.includes(allLabels[i]));
    const after  = allAfter.filter((_, i) => active.includes(allLabels[i]));
    if (!labels.length) { ctx.clearRect(0, 0, W, H); return; }
    const maxVal = 110;`;

if (c.includes(oldBlock)) {
  c = c.replace(oldBlock, newBlock);
  console.log('dist chart patched');
} else {
  console.log('NOT FOUND');
}

// Fix filter helper default to use same strings
const mBad = c.match(/if \(!checks\.length\) return \[([^\]]+)\];/);
if (mBad) {
  c = c.replace(mBad[0], `if (!checks.length) return [${existingArr}];`);
  console.log('filter default fixed');
}

// Wire filter checkboxes to redraw
const filterWire = `
  // Wire filter checkboxes
  document.querySelectorAll('.cf-check').forEach(cb => {
    cb.addEventListener('change', () => {
      if (chartsDrawn) drawDistChart();
    });
  });
`;
const resizeBlock = `  window.addEventListener('resize', () => {
    clearTimeout(window._chartTimer);
    window._chartTimer = setTimeout(() => {
      if (chartsDrawn) { drawDistChart(); drawTimeChart(); drawRiskChart(); }
    }, 200);
  });
})();`;
if (c.includes(resizeBlock)) {
  c = c.replace(resizeBlock, resizeBlock.replace('})();', `${filterWire}\n})();`));
  console.log('filter wired');
}

fs.writeFileSync('public/script.js', c, 'utf8');
console.log('all done');
