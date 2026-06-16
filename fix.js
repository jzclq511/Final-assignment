const fs = require('fs');
const file = 'public/index.html';
const content = fs.readFileSync(file, 'utf-8');

// Split strictly by the exact marker pattern.
const parts = content.split('  <!-- ===== ');

const blocks = {};
let header = parts[0];
let footerRest = ''; // Everything after the footer or last known block

for (let i = 1; i < parts.length; i++) {
  const p = parts[i];
  const nameEnd = p.indexOf(' ===== -->');
  if (nameEnd === -1) continue;
  const name = p.slice(0, nameEnd).trim();
  
  // We only keep the FIRST occurrence of each block.
  if (!blocks[name]) {
    blocks[name] = '  <!-- ===== ' + p;
  }
}

// Ensure we have the basic blocks
const new_order = [
  "NAV",
  "HERO",
  "SCHEDULE",
  "SIMULATOR",
  "CALCULATOR",
  "PROBLEMS",
  "SOLUTIONS",
  "METHODOLOGY",
  "BENEFITS",
  "ANALYSIS",
  "FOOTER",
  "甘特圖編輯覆蓋層",
  "協作入口覆蓋層"
];

let final_content = header;
for (const name of new_order) {
  if (blocks[name]) {
    final_content += blocks[name];
  } else {
    console.error("Missing block: " + name);
  }
}

// We also need to fix the nav menu.
const navStart = final_content.indexOf('<ul class="nav-links">');
const navEnd = final_content.indexOf('</ul>', navStart) + 5;
const navUl = final_content.slice(navStart, navEnd);

const lis = navUl.match(/<li>.*?<\/li>/g);
const liDict = {};
if (lis) {
  for (const li of lis) {
    if (li.includes('#problems')) liDict['PROBLEMS'] = li;
    if (li.includes('#solutions')) liDict['SOLUTIONS'] = li;
    if (li.includes('#benefits')) liDict['BENEFITS'] = li;
    if (li.includes('#analysis')) liDict['ANALYSIS'] = li;
    if (li.includes('#schedule')) liDict['SCHEDULE'] = li;
    if (li.includes('#methodology')) liDict['METHODOLOGY'] = li;
    if (li.includes('#calculator')) liDict['CALCULATOR'] = li;
    if (li.includes('#simulator')) liDict['SIMULATOR'] = li;
  }
}

let newNavUl = '<ul class="nav-links">\n';
const navOrder = ["SCHEDULE", "SIMULATOR", "CALCULATOR", "PROBLEMS", "SOLUTIONS", "METHODOLOGY", "BENEFITS", "ANALYSIS"];
for (const name of navOrder) {
  if (liDict[name]) newNavUl += `        ${liDict[name]}\n`;
}
newNavUl += '      </ul>';

final_content = final_content.slice(0, navStart) + newNavUl + final_content.slice(navEnd);

// There might be some script tags at the very end of "協作入口覆蓋層" block because we split by '<!-- ===== ' and the last block has the end of html.
// Actually, '協作入口覆蓋層' has the `</html>` at the end of it! Let's verify.
// Wait, is there a '<!-- ===== ' after '協作入口覆蓋層'? No. So the last block contains `</html>`.

fs.writeFileSync(file, final_content, 'utf-8');
console.log("Cleanup and reordering successful.");
