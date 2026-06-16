const fs = require('fs');
let html = fs.readFileSync('public/index.html', 'utf8');

html = html.replace(/<div class="section-tag">ROI CALCULATOR<\/div>\s*<h2 class="section-title">.*?<\/h2>\s*<p class="section-desc">.*?<\/p>/, `<div class="section-tag">ROI CALCULATOR</div>
        <h2 class="section-title">成本節省<span class="accent">試算表</span></h2>
        <p class="section-desc">結合甘特排程與 2D 最佳化模擬，立即試算導入系統後可省下的隱性搬運成本</p>`);

html = html.replace(/<div class="calc-note">.*?<\/div>/, `<div class="calc-note">※ 計算基於 2D 模擬器平均減少 38% 搬運距離與甘特圖縮短 5% 無效工時之研究數據</div>`);

fs.writeFileSync('public/index.html', html);
console.log('Calculator updated');
