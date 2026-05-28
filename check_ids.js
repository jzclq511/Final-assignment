const fs = require('fs');
const h = fs.readFileSync('public/index.html', 'utf8');
const ids = ['numHours','numCost','numConflict','numSafety','totalSave','ringHours','ringCost','ringConflict','ringSafety','exportReportBtn'];
ids.forEach(id => {
  const count = (h.match(new RegExp('id="' + id + '"', 'g')) || []).length;
  console.log(id + ': ' + count + ' occurrence(s)');
});
