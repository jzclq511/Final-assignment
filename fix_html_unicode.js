const fs = require('fs');
let html = fs.readFileSync('public/index.html', 'utf8');

// The ROI cards were written with escaped unicode like \u5373 instead of actual chars.
// Fix the escaped text in the cr-badge and buttons
const fixes = [
  ['\\u5373\\u6642\\u8a66\\u7b97\\u7d50\\u679c', '即時試算結果'],
  ['\\ud83d\\udcc4 \\u532f\\u51fa\\u5831\\u544a', '📄 匯出報告'],
  ['\\u23f1\\ufe0f', '⏱️'],
  ['\\u5de5\\u6642', '工時'],
  ['\\u7bc0\\u7701\\u641c\\u904b\\u5de5\\u6642', '節省搬運工時'],
  ['\\ud83d\\udcb0', '💰'],
  ['\\u5143', '元'],
  ['\\u7bc0\\u7701\\u52de\\u52d9\\u6210\\u672c', '節省勞務成本'],
  ['\\ud83d\\udd00', '🔀'],
  ['\\u6b21', '次'],
  ['\\u6e1b\\u5c11\\u52d5\\u7dda\\u885d\\u7a81', '減少動線衝突'],
  ['\\ud83d\\udee1\\ufe0f', '🛡️'],
  ['\\u4ef6', '件'],
  ['\\u9810\\u9632\\u5b89\\u5168\\u4e8b\\u6545', '預防安全事故'],
  ['\\u9810\\u4f30\\u7e3d\\u7bc0\\u7701\\u6548\\u76ca', '預估總節省效益'],
  ['\\uff08\\u542b\\u76f4\\u63a5\\u4eba\\u5de5\\u6210\\u672c + \\u505c\\u5de5\\u640d\\u5931\\u4f30\\u7b97\\uff09', '（含直接人工成本 + 停工損失估算）'],
];

for (const [from, to] of fixes) {
  html = html.split(from).join(to);
}

fs.writeFileSync('public/index.html', html, 'utf8');
console.log('HTML fixed');
