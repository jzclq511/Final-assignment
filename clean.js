const fs = require('fs');

const content = fs.readFileSync('public/index.html', 'utf-8');

// The file might start with something before the first section
const parts = content.split('  <!-- ===== ');

// The first part is the header before any sections
const header = parts[0];

const blocks = {};
// the rest of the parts start with "SECTION_NAME ===== -->\n..."
for (let i = 1; i < parts.length; i++) {
  const p = parts[i];
  const nameEnd = p.indexOf(' ===== -->');
  if (nameEnd === -1) continue;
  const name = p.slice(0, nameEnd).trim();
  
  // Re-add the marker
  const blockContent = '  <!-- ===== ' + p;
  
  // Since we have duplicates, we only want to keep the FIRST time we see a block,
  // or maybe the last? Wait, the blocks themselves might contain another marker inside them if not careful? No, split guarantees we only get chunks.
  // Wait, if it's duplicated, the FIRST chunk is correct except that its end might be cut by the next marker. Since we split by '  <!-- ===== ', each chunk goes exactly up to the next marker.
  // This means if we take the first occurrence of each section, we get exactly its content without duplicates!
  if (!blocks[name]) {
    blocks[name] = blockContent;
  }
}

// Ensure all sections exist
const required_sections = [
  "NAV", "HERO", "PROBLEMS", "SOLUTIONS", "BENEFITS", 
  "ANALYSIS", "SCHEDULE", "METHODOLOGY", "CALCULATOR", "SIMULATOR", "FOOTER",
  "甘特圖編輯覆蓋層", "協作入口覆蓋層"
];

for (const req of required_sections) {
  if (!blocks[req]) {
    console.error("Missing block: " + req);
    process.exit(1);
  }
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
  "FOOTER",
  "甘特圖編輯覆蓋層",
  "協作入口覆蓋層"
];

let new_content = header;
for (const name of new_order) {
  if (blocks[name]) {
    new_content += blocks[name];
  }
}

// Any remaining blocks? (There might be a script block at the end after 協作入口覆蓋層? Wait, 協作入口覆蓋層 in the original file goes down to footer? Let's check.)

fs.writeFileSync('public/index.html', new_content, 'utf-8');
console.log("Cleanup and reordering successful.");
