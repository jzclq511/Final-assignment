const fs = require('fs');
let html = fs.readFileSync('public/index.html', 'utf8');

// 1. Problems Section
html = html.replace(/<div class="problem-card reveal" data-index="0">[\s\S]*?<\/div><!-- end \.problems-grid -->/, `<div class="problem-card reveal" data-index="0">
          <div class="card-icon-wrap icon-red">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/></svg>
          </div>
          <div class="card-body">
            <h3>排程與空間脫鉤</h3>
            <p>傳統排程缺乏與平面配置連動，導致材料在尚未施工前就提早進場，堆滿工地阻礙動線，引發嚴重空間衝突。</p>
          </div>
          <div class="card-metric">
            <span class="metric-val">+30%</span>
            <span class="metric-label">無效閒置空間</span>
          </div>
        </div>

        <div class="problem-card reveal" data-index="1">
          <div class="card-icon-wrap icon-orange">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </div>
          <div class="card-body">
            <h3>無法量化搬運壓力</h3>
            <p>材料擺放依賴經驗，缺乏數據佐證，導致高日耗材料被放置於遠處，二次搬運成本隨之激增。</p>
          </div>
          <div class="card-metric">
            <span class="metric-val">+45%</span>
            <span class="metric-label">二次搬運工時</span>
          </div>
        </div>

        <div class="problem-card reveal" data-index="2">
          <div class="card-icon-wrap icon-yellow">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
          </div>
          <div class="card-body">
            <h3>施工動線未經預測</h3>
            <p>無法在實作前進行 2D 模擬預演，直到機具進場後才發現路徑被佔用，引發等工與進度延宕。</p>
          </div>
          <div class="card-metric">
            <span class="metric-val">+28%</span>
            <span class="metric-label">現場衝突停工</span>
          </div>
        </div>

        <div class="problem-card reveal" data-index="3">
          <div class="card-icon-wrap icon-red">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          </div>
          <div class="card-body">
            <h3>缺乏協作共識風險</h3>
            <p>各包商與營造廠各行其是，資訊不透明，導致工地現場溝通成本高昂與安全風險增加。</p>
          </div>
          <div class="card-metric">
            <span class="metric-val">+60%</span>
            <span class="metric-label">資訊落差風險</span>
          </div>
        </div>

      </div><!-- end .problems-grid -->`);

// 2. Solutions Section
html = html.replace(/<div class="solutions-grid">[\s\S]*?<!-- Before \/ After -->/, `<div class="solutions-grid">
        <div class="solution-card reveal">
          <div class="sol-number">01</div>
          <div class="sol-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>
          </div>
          <h3>互動式 2D 模擬器</h3>
          <p>支援拖曳式網格配置，讓工地主任直覺設定材料位置，並內建碰撞偵測與即時庫存驗證防呆機制。</p>
          <ul class="sol-tags">
            <li>拖曳配置</li><li>防呆驗證</li><li>空間分級</li>
          </ul>
        </div>

        <div class="solution-card reveal">
          <div class="sol-number">02</div>
          <div class="sol-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 12h18M3 6h18M3 18h18"/></svg>
          </div>
          <h3>AI 自動排程與最佳化</h3>
          <p>演算法依據距離、衝突點與日消耗量自動找出最佳擺放點，甚至主動建議「提早進場」以舒緩庫存壓力。</p>
          <ul class="sol-tags">
            <li>自動排位</li><li>時間差調度</li><li>瓶頸懲罰</li>
          </ul>
        </div>

        <div class="solution-card reveal">
          <div class="sol-number">03</div>
          <div class="sol-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
          </div>
          <h3>搬運壓力熱度圖分析</h3>
          <p>將「距離 x 日消耗量」視覺化，透過深紅色漸層即時呈現高壓力區域，精準抓出動線瓶頸。</p>
          <ul class="sol-tags">
            <li>視覺化監控</li><li>即時重算</li><li>壓力預警</li>
          </ul>
        </div>

        <div class="solution-card reveal">
          <div class="sol-number">04</div>
          <div class="sol-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
          </div>
          <h3>多人即時協作系統</h3>
          <p>結合 Socket.IO 打造營造業的 Google Docs，支援專案房間隔離與即時操作廣播，達成零延遲決策。</p>
          <ul class="sol-tags">
            <li>即時同步</li><li>權限審核</li><li>狀態廣播</li>
          </ul>
        </div>
      </div>

      <!-- Before / After -->`);

// 3. Methodology Section
html = html.replace(/<div class="method-flow">[\s\S]*?<\/div>\s*<\/div>\s*<\/section>\s*<!-- ===== BENEFITS ===== -->/, `<div class="method-flow">
        <div class="mflow-step reveal" data-index="0">
          <div class="mf-icon" style="--c:#3d8bff">📊</div>
          <div class="mf-num">01</div>
          <h4>排程參數定義</h4>
          <p>輸入各工項的起始日、工期，以及每日材料消耗量，由系統推算總需求。</p>
          <div class="mf-tags"><span>日消耗</span><span>甘特排程</span></div>
        </div>
        <div class="mflow-arrow">➡️</div>
        <div class="mflow-step reveal" data-index="1">
          <div class="mf-icon" style="--c:#8b5cf6">🏗️</div>
          <div class="mf-num">02</div>
          <h4>空間網格化佈局</h4>
          <p>將 2D 平面切分為微型矩陣，定義障礙物、施工區與可用之放置空間。</p>
          <div class="mf-tags"><span>2D 矩陣</span><span>空間標記</span></div>
        </div>
        <div class="mflow-arrow">➡️</div>
        <div class="mflow-step reveal" data-index="2">
          <div class="mf-icon" style="--c:#ff6b35">⏱️</div>
          <div class="mf-num">03</div>
          <h4>CPM 動態連動</h4>
          <p>當甘特圖工期變動時，系統自動同步推算各材料的「最佳進場日」與數量。</p>
          <div class="mf-tags"><span>關鍵路徑</span><span>時間連動</span></div>
        </div>
        <div class="mflow-arrow">➡️</div>
        <div class="mflow-step reveal" data-index="3">
          <div class="mf-icon" style="--c:#ffc947">🧠</div>
          <div class="mf-num">04</div>
          <h4>最佳化演算</h4>
          <p>結合貪婪演算法與時間差調度，在空間不足時建議「提前進場」以分散壓力。</p>
          <div class="mf-tags"><span>時間差調配</span><span>自動排位</span></div>
        </div>
        <div class="mflow-arrow">➡️</div>
        <div class="mflow-step reveal" data-index="4">
          <div class="mf-icon" style="--c:#00d68f">✅</div>
          <div class="mf-num">05</div>
          <h4>即時評分回饋</h4>
          <p>每次配置變更皆會觸發評分機制，針對距離、衝突與空間效率進行多維度重算。</p>
          <div class="mf-tags"><span>熱度圖</span><span>多維度評分</span></div>
        </div>
      </div>

      <div class="algo-cards">
        <div class="algo-card reveal">
          <div class="ac-header">
            <span class="ac-icon">📉</span>
            <h4>搬運壓力函數</h4>
          </div>
          <div class="ac-formula">
            <code>min Σ (d<sub>ij</sub> × q<sub>i</sub>)</code>
          </div>
          <p>最小化「材料至施工點距離」與「日消耗量」之乘積總和。</p>
          <ul class="ac-vars">
            <li><code>d<sub>ij</sub></code>：材料 i 至施工點 j 之距離</li>
            <li><code>q<sub>i</sub></code>：材料 i 之每日消耗數量</li>
          </ul>
        </div>
        <div class="algo-card reveal">
          <div class="ac-header">
            <span class="ac-icon">⏱️</span>
            <h4>動態排程公式</h4>
          </div>
          <div class="ac-formula">
            <code>ArrivalQty = D<sub>phase</sub> × q<sub>i</sub></code>
          </div>
          <p>總進場數量隨甘特圖工期動態計算，確保不堆積多餘材料。</p>
          <ul class="ac-vars">
            <li><code>D<sub>phase</sub></code>：該工項於甘特圖的工期天數</li>
            <li><code>ArrivalQty</code>：排定進場之總數量</li>
          </ul>
        </div>
        <div class="algo-card reveal">
          <div class="ac-header">
            <span class="ac-icon">⚠️</span>
            <h4>瓶頸懲罰機制</h4>
          </div>
          <div class="ac-formula">
            <code>Penalty = (d<sub>ij</sub> / d<sub>max</sub>)<sup>2</sup></code>
          </div>
          <p>若擺放位置過遠，將觸發指數型懲罰扣分，避免 AI 產生不合邏輯的遠距配置。</p>
          <ul class="ac-vars">
            <li><code>d<sub>max</sub></code>：場地理論最大對角線距離</li>
          </ul>
        </div>
      </div>
    </div>
  </section>

  <!-- ===== BENEFITS ===== -->`);

// 4. Benefits Section
html = html.replace(/<div class="metrics-grid">[\s\S]*?<!-- Timeline -->/, `<div class="metrics-grid">
        <div class="metric-card reveal" id="mc-1">
          <div class="metric-ring">
            <svg viewBox="0 0 120 120">
              <circle class="ring-bg" cx="60" cy="60" r="52"/>
              <circle class="ring-fill ring-blue" cx="60" cy="60" r="52" data-pct="38" style="--pct:38"/>
            </svg>
            <div class="ring-center">
              <span class="ring-num counter" data-target="38">0</span><span class="ring-unit">%</span>
            </div>
          </div>
          <h4>搬運距離縮短</h4>
          <p>透過 AI 演算法與熱度圖輔助，高日耗材料被精準配置於施工區旁，平均搬運距離大幅下降。</p>
        </div>

        <div class="metric-card reveal" id="mc-2">
          <div class="metric-ring">
            <svg viewBox="0 0 120 120">
              <circle class="ring-bg" cx="60" cy="60" r="52"/>
              <circle class="ring-fill ring-cyan" cx="60" cy="60" r="52" data-pct="45" style="--pct:45"/>
            </svg>
            <div class="ring-center">
              <span class="ring-num counter" data-target="45">0</span><span class="ring-unit">%</span>
            </div>
          </div>
          <h4>二次搬運減少</h4>
          <p>結合甘特圖排程，確保材料 JIT 進場，避免提早堆積引發的無效搬運。</p>
        </div>

        <div class="metric-card reveal" id="mc-3">
          <div class="metric-ring">
            <svg viewBox="0 0 120 120">
              <circle class="ring-bg" cx="60" cy="60" r="52"/>
              <circle class="ring-fill ring-green" cx="60" cy="60" r="52" data-pct="60" style="--pct:60"/>
            </svg>
            <div class="ring-center">
              <span class="ring-num counter" data-target="60">0</span><span class="ring-unit">%</span>
            </div>
          </div>
          <h4>空間利用率提升</h4>
          <p>透過 2D 模擬器即時防呆與空間網格化配置，大幅提升現場坪效與動線順暢度。</p>
        </div>

        <div class="metric-card reveal" id="mc-4">
          <div class="metric-ring">
            <svg viewBox="0 0 120 120">
              <circle class="ring-bg" cx="60" cy="60" r="52"/>
              <circle class="ring-fill ring-orange" cx="60" cy="60" r="52" data-pct="52" style="--pct:52"/>
            </svg>
            <div class="ring-center">
              <span class="ring-num counter" data-target="52">0</span><span class="ring-unit">%</span>
            </div>
          </div>
          <h4>協作決策加速</h4>
          <p>藉由 Socket.IO 即時同步技術，讓主任與包商能線上進行零延遲溝通，圖面修改瞬間同步。</p>
        </div>
      </div>

      <!-- Timeline -->`);

// Update implementation roadmap
html = html.replace(/<div class="tl-track">[\s\S]*?<\/div>\s*<\/div>\s*<\/section>\s*<!-- ===== DATA ANALYSIS ===== -->/, `<div class="tl-track">
          <div class="tl-step">
            <div class="tl-dot">1</div>
            <div class="tl-content">
              <strong>建立協作房間</strong>
              <p>創建工地專案房間，分享連結並核准包商加入系統。</p>
            </div>
          </div>
          <div class="tl-step">
            <div class="tl-dot">2</div>
            <div class="tl-content">
              <strong>匯入甘特排程</strong>
              <p>定義各工項時間與日消耗量，由系統自動推算材料需求。</p>
            </div>
          </div>
          <div class="tl-step">
            <div class="tl-dot">3</div>
            <div class="tl-content">
              <strong>2D 模擬與最佳化</strong>
              <p>多人線上拖曳材料，或透過 AI 自動找出無衝突最佳配置。</p>
            </div>
          </div>
          <div class="tl-step">
            <div class="tl-dot">4</div>
            <div class="tl-content">
              <strong>匯出報告與實施</strong>
              <p>根據最佳化後的材料位置與熱度圖，匯出 2D 平面圖作為現場施工依據。</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ===== DATA ANALYSIS ===== -->`);

// Fix section desc in Problem Analysis
html = html.replace(/<div class="section-tag">PROBLEM ANALYSIS<\/div>\s*<h2 class="section-title">.*?<\/h2>\s*<p class="section-desc">.*?<\/p>/, `<div class="section-tag">PROBLEM ANALYSIS</div>
        <h2 class="section-title">傳統工地空間管理的<span class="accent">四大痛點</span></h2>
        <p class="section-desc">缺乏排程與空間連動，導致嚴重的隱性成本與安全風險</p>`);

// Fix section desc in Solutions
html = html.replace(/<div class="section-tag">OPTIMIZATION SYSTEM<\/div>\s*<h2 class="section-title">.*?<\/h2>\s*<p class="section-desc">.*?<\/p>/, `<div class="section-tag">OPTIMIZATION SYSTEM</div>
        <h2 class="section-title">SmartSite Pro <span class="accent">最佳化解決方案</span></h2>
        <p class="section-desc">結合 CPM 排程、2D 互動模擬與 Socket 即時協作的全方位系統</p>`);

fs.writeFileSync('public/index.html', html);
console.log('Update Complete');