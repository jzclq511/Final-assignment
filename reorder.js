const fs = require('fs');

const content = fs.readFileSync('public/index.html', 'utf-8');

const sections_names = [
  "NAV", "HERO", "PROBLEMS", "SOLUTIONS", "BENEFITS", 
  "ANALYSIS", "SCHEDULE", "METHODOLOGY", "CALCULATOR", "SIMULATOR", "FOOTER"
];

let indices = {};
for (const name of sections_names) {
  const marker = `  <!-- ===== ${name} ===== -->`;
  const idx = content.indexOf(marker);
  if (idx === -1) {
    console.error(`Cannot find ${name}`);
    process.exit(1);
  }
  indices[name] = idx;
}

const blocks = {};
for (let i = 0; i < sections_names.length; i++) {
  const name = sections_names[i];
  const start = indices[name];
  let end;
  if (i + 1 < sections_names.length) {
    end = indices[sections_names[i+1]];
  } else {
    // FOOTER -> end of doc 
    // wait, actually there are modals and overlays after footer?
    // Let's check where the next section would be or just use end of file.
    // Wait, after FOOTER there is "Back to top" and other stuff. We should keep footer where it is, and all the stuff after it.
    end = content.length;
  }
  blocks[name] = content.slice(start, end);
}

const new_order = [
  "NAV",
  "HERO",
  "SCHEDULE",
  "SIMULATOR",
  "CALCULATOR",
  "PROBLEMS",
  "SOLUTIONS",
  "BENEFITS",
  "ANALYSIS",
  "METHODOLOGY",
  "FOOTER"
];

let new_content = content.slice(0, indices["NAV"]);
for (const name of new_order) {
  new_content += blocks[name];
}

const navStart = new_content.indexOf('<ul class="nav-links">');
const navEnd = new_content.indexOf('</ul>', navStart) + 5;
const navUl = new_content.slice(navStart, navEnd);

const liRegex = /<li>.*?<\/li>/g;
const lis = navUl.match(liRegex);
const liDict = {};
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

let newNavUl = '<ul class="nav-links">\n';
const navOrder = ["SCHEDULE", "SIMULATOR", "CALCULATOR", "PROBLEMS", "SOLUTIONS", "BENEFITS", "ANALYSIS", "METHODOLOGY"];
for (const name of navOrder) {
  newNavUl += `        ${liDict[name]}\n`;
}
newNavUl += '      </ul>';

new_content = new_content.slice(0, navStart) + newNavUl + new_content.slice(navEnd);

fs.writeFileSync('public/index.html', new_content, 'utf-8');
console.log("Reordering successful.");
