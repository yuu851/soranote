import { AREAS, REPORT_REASONS } from '../types.js';

export function renderHomePage(): string {
  const areaOptionsHtml = AREAS.map(
    (area) => `<option value="${area}">${area}</option>`
  ).join('');
  const reportReasonsJson = JSON.stringify(REPORT_REASONS);

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>空に飛ばす、土に埋める</title>
  <style>
    :root {
      --bg: #ffffff;
      --subtle: #fafafa;
      --text: #111111;
      --muted: #737373;
      --border: #e5e5e5;
      --danger: #b91c1c;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Noto Sans JP", sans-serif;
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
      -webkit-font-smoothing: antialiased;
    }

    header {
      max-width: 820px;
      margin: 0 auto;
      padding: 22px 20px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      border-bottom: 1px solid var(--border);
    }
    .brand h1 {
      margin: 0;
      font-size: 1.08rem;
      font-weight: 600;
      letter-spacing: 0.06em;
    }
    .brand p {
      margin: 4px 0 0;
      font-size: 0.78rem;
      color: var(--muted);
    }
    .primary-btn {
      background: var(--text);
      color: #ffffff;
      border: 1px solid var(--text);
      padding: 9px 18px;
      border-radius: 999px;
      font-size: 0.84rem;
      cursor: pointer;
    }
    .primary-btn:hover { background: #262626; }
    .primary-btn:disabled { opacity: 0.45; cursor: not-allowed; }

    .ghost-btn {
      background: var(--bg);
      color: var(--text);
      border: 1px solid var(--border);
      padding: 7px 14px;
      border-radius: 999px;
      font-size: 0.8rem;
      cursor: pointer;
    }
    .ghost-btn:hover { background: var(--subtle); border-color: #a3a3a3; }

    main {
      max-width: 820px;
      margin: 0 auto;
      padding: 20px 20px 64px;
    }

    /* フィルターバー */
    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 16px;
    }
    .filter-group {
      display: flex;
      gap: 6px;
    }
    .chip {
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--muted);
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 0.82rem;
      cursor: pointer;
    }
    .chip.active {
      border-color: var(--text);
      background: var(--text);
      color: #ffffff;
    }

    /* メインステージ：誰かの空・土の写真 */
    .stage-card {
      border: 1px solid var(--border);
      border-radius: 14px;
      overflow: hidden;
      background: var(--bg);
    }
    .canvas-stage {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 10;
      min-height: 300px;
      max-height: 520px;
      background: #111111;
      overflow: hidden;
    }
    .canvas-stage img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.6s ease, filter 0.6s ease;
    }
    .canvas-stage.animating img {
      transform: scale(1.03);
    }
    .stage-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        180deg,
        rgba(0, 0, 0, 0.28) 0%,
        rgba(0, 0, 0, 0) 30%,
        rgba(0, 0, 0, 0) 68%,
        rgba(0, 0, 0, 0.52) 100%
      );
      pointer-events: none;
    }
    .stage-top {
      position: absolute;
      top: 14px;
      left: 16px;
      right: 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      z-index: 5;
    }
    .pill {
      background: rgba(0, 0, 0, 0.36);
      backdrop-filter: blur(6px);
      color: #ffffff;
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 0.76rem;
    }

    /* 控えめな三点リーダーメニュー */
    .menu-wrap { position: relative; }
    .more-btn {
      background: rgba(0, 0, 0, 0.32);
      backdrop-filter: blur(6px);
      border: none;
      color: rgba(255, 255, 255, 0.85);
      width: 30px;
      height: 30px;
      border-radius: 50%;
      font-size: 1rem;
      cursor: pointer;
    }
    .more-btn:hover { background: rgba(0, 0, 0, 0.55); color: #fff; }
    .more-menu {
      position: absolute;
      right: 0;
      top: 36px;
      background: #ffffff;
      border: 1px solid var(--border);
      border-radius: 8px;
      min-width: 145px;
      padding: 4px;
      display: none;
      z-index: 30;
    }
    .more-menu.open { display: block; }
    .more-menu-item {
      width: 100%;
      text-align: left;
      background: transparent;
      border: none;
      padding: 8px 10px;
      border-radius: 6px;
      font-size: 0.8rem;
      color: var(--muted);
      cursor: pointer;
    }
    .more-menu-item:hover { background: #fafafa; color: var(--danger); }

    /* Canvas 2D アニメーションレイヤー */
    .effect-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 10;
    }

    .after-message {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      font-size: 0.96rem;
      letter-spacing: 0.08em;
      text-shadow: 0 2px 12px rgba(0, 0, 0, 0.55);
      opacity: 0;
      transition: opacity 0.6s ease;
      pointer-events: none;
      z-index: 12;
    }
    .after-message.visible { opacity: 1; }

    .stage-bottom-meta {
      position: absolute;
      bottom: 12px;
      left: 16px;
      right: 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.76rem;
      color: rgba(255, 255, 255, 0.88);
      z-index: 5;
      pointer-events: none;
    }

    /* 手放す入力エリア */
    .release-box {
      padding: 20px;
      border-top: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .release-row {
      display: flex;
      gap: 10px;
      align-items: flex-end;
    }
    @media (max-width: 560px) {
      .release-row { flex-direction: column; align-items: stretch; }
    }
    .release-row textarea {
      flex: 1;
      padding: 11px 14px;
      border: 1px solid var(--border);
      border-radius: 14px;
      font-size: 0.92rem;
      line-height: 1.55;
      font-family: inherit;
      color: var(--text);
      background: var(--bg);
      resize: vertical;
      min-height: 48px;
      max-height: 140px;
    }
    .release-row textarea:focus {
      outline: none;
      border-color: var(--text);
    }
    .release-hint {
      font-size: 0.75rem;
      color: var(--muted);
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px;
    }

    /* 下部：他の場所サムネイル */
    .strip-head {
      margin-top: 28px;
      margin-bottom: 12px;
      font-size: 0.82rem;
      color: var(--muted);
    }
    .spot-strip {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
      gap: 10px;
    }
    .spot-thumb {
      position: relative;
      border: 1.5px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
      padding: 0;
      background: #f5f5f5;
      cursor: pointer;
      aspect-ratio: 16 / 10;
    }
    .spot-thumb.active {
      border-color: var(--text);
    }
    .spot-thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .spot-thumb-badge {
      position: absolute;
      left: 6px;
      bottom: 6px;
      background: rgba(0, 0, 0, 0.45);
      color: #fff;
      font-size: 0.68rem;
      padding: 2px 7px;
      border-radius: 999px;
    }

    /* モーダル */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.35);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 100;
    }
    .modal-backdrop.open { display: flex; }
    .modal {
      background: #ffffff;
      border: 1px solid var(--border);
      width: 100%;
      max-width: 460px;
      max-height: 90vh;
      overflow-y: auto;
      border-radius: 14px;
      padding: 24px;
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    .modal-header h2 { margin: 0; font-size: 1rem; font-weight: 600; }
    .close-btn {
      background: transparent;
      border: none;
      font-size: 1.25rem;
      color: var(--muted);
      cursor: pointer;
    }
    .field { margin-bottom: 16px; }
    .field label { display: block; font-size: 0.82rem; font-weight: 600; margin-bottom: 6px; }
    .field-hint { font-size: 0.74rem; color: var(--muted); margin-top: 5px; }
    select {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 0.88rem;
      background: #fff;
      color: var(--text);
    }
    .kind-toggle {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .kind-btn {
      border: 1px solid var(--border);
      background: #fff;
      color: var(--text);
      padding: 10px;
      border-radius: 8px;
      font-size: 0.86rem;
      cursor: pointer;
    }
    .kind-btn.selected {
      border-color: var(--text);
      background: var(--text);
      color: #fff;
    }
    .preview-img {
      width: 100%;
      max-height: 180px;
      object-fit: cover;
      border-radius: 8px;
      border: 1px solid var(--border);
      margin-top: 10px;
      display: none;
    }
    .preview-img.visible { display: block; }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <h1>Sora to Tsuchi（仮）</h1>
      <p>誰かが差し出した空に飛ばし、土に埋めて、静かに手放す場所</p>
    </div>
    <button class="primary-btn" id="openUploadBtn">＋ 空・土を差し出す</button>
  </header>

  <main>
    <div class="toolbar">
      <div class="filter-group" id="kindFilters">
        <button class="chip active" data-kind="soil">土に埋める</button>
        <button class="chip" data-kind="sky">空（調整中）</button>
        <button class="chip" data-kind="all">すべて</button>
      </div>
      <button class="ghost-btn" id="nextSpotBtn" type="button">別の場所へ →</button>
    </div>

    <section class="stage-card">
      <div class="canvas-stage" id="canvasStage">
        <img id="stageImg" alt="誰かが差し出した空や土" />
        <div class="stage-overlay"></div>

        <div class="stage-top">
          <span class="pill" id="stageKindPill">空</span>
          <div class="menu-wrap">
            <button type="button" class="more-btn" id="stageMoreBtn" aria-label="その他">⋯</button>
            <div class="more-menu" id="stageMoreMenu">
              <button type="button" class="more-menu-item" id="openReportFromMenuBtn">この写真を報告する</button>
            </div>
          </div>
        </div>

        <canvas class="effect-canvas" id="effectCanvas"></canvas>
        <div class="after-message" id="afterMessage"></div>

        <div class="stage-bottom-meta">
          <span id="stageMetaLeft">--</span>
          <span id="stageMetaRight"></span>
        </div>
      </div>

      <form class="release-box" id="releaseForm">
        <div class="release-row">
          <textarea
            id="worryInput"
            rows="2"
            maxlength="250"
            placeholder="いま手放したいモヤモヤや言葉（誰にも見られず、ここで消えます）"
          ></textarea>
          <button type="submit" class="primary-btn" id="releaseSubmitBtn">土に埋める</button>
        </div>
        <div class="release-hint">
          <span>※ 入力した言葉はサーバーに送信・保存されません。</span>
          <span id="charCount">0 / 250</span>
        </div>
      </form>
    </section>

    <div class="strip-head">みんなが差し出した場所</div>
    <section class="spot-strip" id="spotStrip"></section>
  </main>

  <!-- 空・土を差し出すモーダル -->
  <div class="modal-backdrop" id="uploadModal">
    <div class="modal">
      <div class="modal-header">
        <h2>空や土を差し出す</h2>
        <button class="close-btn" id="closeUploadBtn" aria-label="閉じる">×</button>
      </div>
      <form id="uploadForm">
        <div class="field">
          <label for="photoInput">1. 空または土の写真（必須）</label>
          <input type="file" id="photoInput" accept="image/*" required />
          <div class="field-hint">EXIF（位置情報など）は自動削除され、色から「空／土」を自動判定します。</div>
          <img id="previewImg" class="preview-img" alt="プレビュー" />
          <div class="field-hint" id="detectStatus"></div>
        </div>

        <div class="field">
          <label>2. 種類（自動判定・変更もできます）</label>
          <div class="kind-toggle">
            <button type="button" class="kind-btn selected" data-upload-kind="sky">空（飛ばす場所）</button>
            <button type="button" class="kind-btn" data-upload-kind="soil">土（埋める場所）</button>
          </div>
        </div>

        <div class="field">
          <label for="areaSelect">3. ざっくりしたエリア</label>
          <select id="areaSelect">${areaOptionsHtml}</select>
        </div>

        <button type="submit" class="primary-btn" style="width:100%;" id="uploadSubmitBtn">この場所を差し出す</button>
      </form>
    </div>
  </div>

  <!-- 報告モーダル -->
  <div class="modal-backdrop" id="reportModal">
    <div class="modal">
      <div class="modal-header">
        <h2>この写真を報告する</h2>
        <button class="close-btn" id="closeReportBtn" aria-label="閉じる">×</button>
      </div>
      <form id="reportForm">
        <div class="field">
          <label for="reportReasonSelect">理由</label>
          <select id="reportReasonSelect"></select>
          <div class="field-hint">複数の報告が集まった写真は自動的に非表示になります。</div>
        </div>
        <button type="submit" class="primary-btn" style="width:100%;">報告を送信する</button>
      </form>
    </div>
  </div>

  <script>
    const REPORT_REASONS = ${reportReasonsJson};

    let allSpots = [];
    let filterKind = 'soil';
    let currentIndex = 0;
    let isAnimating = false;

    let uploadImageDataUrl = null;
    let uploadDetectedRgb = null;
    let uploadKind = 'sky';

    function getFilteredSpots() {
      if (filterKind === 'all') return allSpots;
      return allSpots.filter((s) => s.kind === filterKind);
    }

    function getCurrentSpot() {
      const list = getFilteredSpots();
      if (!list.length) return null;
      return list[currentIndex % list.length];
    }

    function renderStage() {
      const spot = getCurrentSpot();
      const stageImg = document.getElementById('stageImg');
      const kindPill = document.getElementById('stageKindPill');
      const metaLeft = document.getElementById('stageMetaLeft');
      const metaRight = document.getElementById('stageMetaRight');
      const submitBtn = document.getElementById('releaseSubmitBtn');

      if (!spot) {
        stageImg.removeAttribute('src');
        kindPill.textContent = '--';
        metaLeft.textContent = '表示できる場所がありません';
        metaRight.textContent = '';
        submitBtn.disabled = true;
        return;
      }

      submitBtn.disabled = false;
      stageImg.src = spot.imageUrl;
      const isSky = spot.kind === 'sky';
      kindPill.textContent = isSky ? '空 ・ 飛ばす場所' : '土 ・ 埋める場所';
      metaLeft.textContent = spot.area + ' ・ ' + spot.fuzzyTime;
      metaRight.textContent =
        spot.releaseCount > 0 ? 'ここで ' + spot.releaseCount + ' 件の言葉が手放されました' : '';
      submitBtn.textContent = isSky ? '空に飛ばす' : '土に埋める';

      renderStrip();
    }

    function renderStrip() {
      const strip = document.getElementById('spotStrip');
      strip.innerHTML = '';
      const list = getFilteredSpots();
      const current = getCurrentSpot();

      list.forEach((spot, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'spot-thumb' + (current && current.id === spot.id ? ' active' : '');

        const img = document.createElement('img');
        img.src = spot.imageUrl;
        img.alt = spot.area + 'の' + (spot.kind === 'sky' ? '空' : '土');

        const badge = document.createElement('span');
        badge.className = 'spot-thumb-badge';
        badge.textContent = spot.kind === 'sky' ? '空' : '土';

        btn.appendChild(img);
        btn.appendChild(badge);
        btn.addEventListener('click', () => {
          currentIndex = idx;
          renderStage();
        });
        strip.appendChild(btn);
      });
    }

    // 改行と最大幅を考慮して複数行に折り返すヘルパー
    function wrapText(ctx, text, maxWidth, maxLines = 7) {
      const lines = [];
      const paragraphs = text.split(/\\r?\\n/);
      for (const para of paragraphs) {
        if (!para) {
          lines.push('');
          continue;
        }
        let current = '';
        for (const ch of Array.from(para)) {
          const test = current + ch;
          if (ctx.measureText(test).width > maxWidth && current) {
            lines.push(current);
            current = ch;
            if (lines.length >= maxLines) break;
          } else {
            current = test;
          }
        }
        if (current && lines.length < maxLines) lines.push(current);
        if (lines.length >= maxLines) break;
      }
      return lines.slice(0, maxLines);
    }

    function drawNotePaper(ctx, x, y, w, h, lines, alpha, foldRatio, tone = 'sky') {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);

      // 折りたたみ演出：高さと幅を紙飛行機へ向けて絞る
      const scaleX = 1 - foldRatio * 0.45;
      const scaleY = 1 - foldRatio * 0.72;
      ctx.scale(scaleX, scaleY);

      // 写真から浮かないよう、空は透ける薄紙・土は生成りの落ち着いた紙色にする
      if (tone === 'soil') {
        ctx.fillStyle = 'rgba(240, 233, 222, 0.82)';
        ctx.strokeStyle = 'rgba(214, 202, 186, 0.55)';
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
      }
      ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 3;

      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 6);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = tone === 'soil' ? '#2c221b' : '#1e293b';
      ctx.font = '500 15px -apple-system, BlinkMacSystemFont, "Hiragino Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const lineH = 22;
      const startY = -((lines.length - 1) * lineH) / 2;
      lines.forEach((line, idx) => {
        ctx.fillText(line, 0, startY + idx * lineH);
      });
      ctx.restore();
    }

    function drawPaperPlane(ctx, x, y, angle, scale, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(scale, scale);

      ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;

      // 上の翼（わずかに透け感のある白）
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.lineTo(-24, -15);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fill();

      // 胴体の折り目
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.lineTo(-14, 0);
      ctx.lineTo(-19, 10);
      ctx.closePath();
      ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
      ctx.fill();

      // 下の翼
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.lineTo(-19, 10);
      ctx.lineTo(-24, 15);
      ctx.closePath();
      ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
      ctx.fill();

      ctx.restore();
    }

    // 空へ飛ばす（紙メモ → 紙飛行機 → 風に乗って空の奥へ）
    function animateFlyToSky(ctx, W, H, text, onDone) {
      const start = performance.now();
      const totalMs = 4000;
      ctx.font = '500 15px -apple-system, BlinkMacSystemFont, "Hiragino Sans", sans-serif';
      const lines = wrapText(ctx, text, Math.min(260, W * 0.56));
      const cardW = Math.min(300, Math.max(170, W * 0.62));
      const cardH = Math.max(66, lines.length * 24 + 30);

      // 紙飛行機の飛翔軌道（3次ベジェ曲線：中央から大きく弧を描いて右上の空の奥へ）
      const p0 = { x: W * 0.48, y: H * 0.62 };
      const p1 = { x: W * 0.22, y: H * 0.48 };
      const p2 = { x: W * 0.72, y: H * 0.24 };
      const p3 = { x: W * 0.88, y: H * 0.08 };

      const trail = [];

      function bezier(t) {
        const u = 1 - t;
        const x =
          u * u * u * p0.x +
          3 * u * u * t * p1.x +
          3 * u * t * t * p2.x +
          t * t * t * p3.x;
        const y =
          u * u * u * p0.y +
          3 * u * u * t * p1.y +
          3 * u * t * t * p2.y +
          t * t * t * p3.y;
        return { x, y };
      }

      function frame(now) {
        const elapsed = now - start;
        ctx.clearRect(0, 0, W, H);

        if (elapsed < 950) {
          // フェーズ1：言葉が白い紙になって中央にふわりと浮かぶ
          const t = Math.min(1, elapsed / 450);
          const ease = 1 - Math.pow(1 - t, 3);
          const y = H * 0.72 - ease * (H * 0.1);
          drawNotePaper(ctx, p0.x, y, cardW, cardH, lines, ease, 0);
        } else if (elapsed < 1500) {
          // フェーズ2：紙が折りたたまれ、白い紙飛行機へ変形する
          const t = (elapsed - 950) / 550;
          const ease = t * t * (3 - 2 * t);
          if (t < 0.75) {
            drawNotePaper(ctx, p0.x, p0.y, cardW, cardH, lines, 1 - t, ease);
          }
          if (t > 0.35) {
            const pt = (t - 0.35) / 0.65;
            drawPaperPlane(ctx, p0.x, p0.y, -0.35, 0.7 + pt * 0.55, pt);
          }
        } else if (elapsed < totalMs) {
          // フェーズ3：風に乗って遠く小さく空の彼方へ飛んでいく
          const rawT = (elapsed - 1500) / (totalMs - 1500);
          // 最初はぐっと加速し、遠くへ行くほどゆっくり小さくなる
          const t = 1 - Math.pow(1 - rawT, 2.2);
          const pos = bezier(t);
          const nextPos = bezier(Math.min(1, t + 0.015));
          const angle = Math.atan2(nextPos.y - pos.y, nextPos.x - pos.x);

          trail.push({ x: pos.x, y: pos.y, life: 1 });
          if (trail.length > 36) trail.shift();

          // 風の軌跡（白い細いライン）
          for (let i = 1; i < trail.length; i++) {
            const prev = trail[i - 1];
            const curr = trail[i];
            const ratio = i / trail.length;
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(curr.x, curr.y);
            ctx.strokeStyle = 'rgba(255, 255, 255, ' + (ratio * 0.42 * (1 - rawT * 0.7)).toFixed(3) + ')';
            ctx.lineWidth = Math.max(0.6, ratio * 2.2 * (1 - t * 0.7));
            ctx.stroke();
          }

          // 奥行き感：遠ざかるほど小さく薄くなる
          const scale = Math.max(0.12, 1.25 * Math.pow(1 - t, 1.35));
          const alpha = rawT > 0.75 ? Math.max(0, (1 - rawT) / 0.25) : 1;
          drawPaperPlane(ctx, pos.x, pos.y, angle, scale, alpha);
        }

        if (elapsed < totalMs) {
          requestAnimationFrame(frame);
        } else {
          ctx.clearRect(0, 0, W, H);
          onDone();
        }
      }

      requestAnimationFrame(frame);
    }

    // 表示中の写真から実際のピクセル色（複数地点）をサンプリングする自力処理
    function samplePhotoColors(imgEl) {
      const fallback = [
        { r: 58, g: 43, b: 32 },
        { r: 82, g: 62, b: 46 },
        { r: 38, g: 28, b: 21 },
        { r: 102, g: 80, b: 60 },
      ];
      try {
        const w = 64;
        const h = 64;
        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const octx = off.getContext('2d');
        octx.drawImage(imgEl, 0, 0, w, h);
        const data = octx.getImageData(0, 0, w, h).data;
        const colors = [];
        for (let i = 0; i < 48; i++) {
          const px = Math.floor(Math.random() * w);
          const py = Math.floor(Math.random() * h);
          const idx = (py * w + px) * 4;
          colors.push({ r: data[idx], g: data[idx + 1], b: data[idx + 2] });
        }
        return colors.length ? colors : fallback;
      } catch {
        return fallback;
      }
    }

    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    // 土を掘る → 言葉が窪みへ沈む → 土を被せて埋め戻す（すべて写真の実色を使用）
    function animateBuryToSoil(ctx, W, H, text, onDone) {
      const start = performance.now();
      const charLen = Array.from(text).length;
      const weightRatio = Math.min(1, charLen / 180);

      // 4フェーズの時間設計（合計 約4.6秒〜7.2秒）
      const digEndMs = 1150;
      const placeEndMs = digEndMs + Math.round(900 + weightRatio * 750);
      const sinkEndMs = placeEndMs + Math.round(1100 + weightRatio * 900);
      const totalMs = sinkEndMs + 1450;

      const stageImg = document.getElementById('stageImg');
      const palette = samplePhotoColors(stageImg);

      // 写真の平均的な土の色
      const avgSoil = palette.reduce(
        (acc, c) => ({ r: acc.r + c.r, g: acc.g + c.g, b: acc.b + c.b }),
        { r: 0, g: 0, b: 0 }
      );
      avgSoil.r = Math.round(avgSoil.r / palette.length);
      avgSoil.g = Math.round(avgSoil.g / palette.length);
      avgSoil.b = Math.round(avgSoil.b / palette.length);

      const fontSize = charLen > 90 ? 15 : charLen > 45 ? 17 : 19;
      const lineH = Math.round(fontSize * 1.6);
      const fontSpec =
        '500 ' + fontSize + 'px -apple-system, BlinkMacSystemFont, "Hiragino Sans", sans-serif';
      ctx.font = fontSpec;

      const lines = wrapText(ctx, text, Math.min(400, W * 0.72), 7);
      const textBlockW = Math.min(
        W * 0.78,
        Math.max(170, ...lines.map((l) => ctx.measureText(l).width)) + 44
      );
      const textBlockH = lines.length * lineH;

      const cx = W * 0.5;
      const cy = H * 0.54;
      const pitRx = Math.min(W * 0.42, textBlockW * 0.62);
      const pitRy = Math.min(H * 0.24, Math.max(46, textBlockH * 0.58));

      // 掘るときに中央から外側へかき出され、後で埋め戻すときに中央へ戻る土粒
      const grainCount = Math.round(170 + weightRatio * 140);
      const grains = Array.from({ length: grainCount }, () => {
        const col = palette[Math.floor(Math.random() * palette.length)];
        const shade = 0.78 + Math.random() * 0.4;
        const r = Math.min(255, Math.round(col.r * shade));
        const g = Math.min(255, Math.round(col.g * shade));
        const b = Math.min(255, Math.round(col.b * shade));

        const angle = Math.random() * Math.PI * 2;
        const innerDist = Math.random() * 0.65;
        const outerDist = 1.05 + Math.random() * 0.45;
        return {
          inX: cx + Math.cos(angle) * pitRx * innerDist,
          inY: cy + Math.sin(angle) * pitRy * innerDist,
          outX: cx + Math.cos(angle) * pitRx * outerDist,
          outY: cy + Math.sin(angle) * pitRy * outerDist,
          rx: 1.5 + Math.random() * 3.0,
          ry: 1.2 + Math.random() * 2.4,
          rot: Math.random() * Math.PI,
          color: 'rgb(' + r + ',' + g + ',' + b + ')',
          digDelay: Math.random() * 0.45,
          fillDelay: Math.random() * 0.45,
          arcHeight: 10 + Math.random() * 24,
        };
      });

      function frame(now) {
        const elapsed = now - start;
        ctx.clearRect(0, 0, W, H);

        // 穴の深さ・開き具合（0 -> 1 -> 0）
        let pitDepth = 0;
        if (elapsed < digEndMs) {
          const t = elapsed / digEndMs;
          pitDepth = 1 - Math.pow(1 - t, 2.5);
        } else if (elapsed < sinkEndMs) {
          pitDepth = 1;
        } else {
          const t = Math.min(1, (elapsed - sinkEndMs) / (totalMs - sinkEndMs));
          pitDepth = Math.max(0, 1 - Math.pow(t, 1.4));
        }

        // 1. 掘られた土の窪み（写真の実色の暗いグラデーションで自然な陰影を作る）
        if (pitDepth > 0.01) {
          const curRx = pitRx * (0.3 + 0.7 * pitDepth);
          const curRy = pitRy * (0.3 + 0.7 * pitDepth);

          // フチに盛り上がった土のやわらかい影
          ctx.save();
          const rimGrad = ctx.createRadialGradient(cx, cy, curRx * 0.75, cx, cy, curRx * 1.22);
          rimGrad.addColorStop(0, 'rgba(' + avgSoil.r + ',' + avgSoil.g + ',' + avgSoil.b + ',' + (0.35 * pitDepth).toFixed(3) + ')');
          rimGrad.addColorStop(1, 'rgba(' + avgSoil.r + ',' + avgSoil.g + ',' + avgSoil.b + ',0)');
          ctx.fillStyle = rimGrad;
          ctx.beginPath();
          ctx.ellipse(cx, cy, curRx * 1.25, curRy * 1.28, 0, 0, Math.PI * 2);
          ctx.fill();

          // 窪みの内側（奥ほど暗い自然な土の穴）
          const holeGrad = ctx.createRadialGradient(cx, cy - curRy * 0.12, 4, cx, cy, curRx);
          holeGrad.addColorStop(0, 'rgba(' + Math.round(avgSoil.r * 0.22) + ',' + Math.round(avgSoil.g * 0.2) + ',' + Math.round(avgSoil.b * 0.18) + ',' + (0.86 * pitDepth).toFixed(3) + ')');
          holeGrad.addColorStop(0.75, 'rgba(' + Math.round(avgSoil.r * 0.42) + ',' + Math.round(avgSoil.g * 0.38) + ',' + Math.round(avgSoil.b * 0.34) + ',' + (0.65 * pitDepth).toFixed(3) + ')');
          holeGrad.addColorStop(1, 'rgba(' + avgSoil.r + ',' + avgSoil.g + ',' + avgSoil.b + ',0)');
          ctx.fillStyle = holeGrad;
          ctx.beginPath();
          ctx.ellipse(cx, cy, curRx, curRy, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 2. 掘るフェーズ：中央から外側へ土の粒をパラパラかき出す
        if (elapsed < digEndMs + 300) {
          const phaseT = elapsed / (digEndMs + 300);
          grains.forEach((g) => {
            const localT = Math.max(0, Math.min(1, (phaseT - g.digDelay) / 0.55));
            if (localT <= 0) return;
            const ease = 1 - Math.pow(1 - localT, 2.2);
            const x = lerp(g.inX, g.outX, ease);
            const arc = Math.sin(localT * Math.PI) * -g.arcHeight;
            const y = lerp(g.inY, g.outY, ease) + arc;
            const alpha = localT < 0.8 ? 0.9 : Math.max(0, (1 - localT) / 0.2) * 0.9;

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(x, y);
            ctx.rotate(g.rot + localT * 1.8);
            ctx.fillStyle = g.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, g.rx, g.ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });
        }

        // 3. 言葉が掘られた穴の中へ降りて沈み込む
        if (elapsed >= digEndMs - 250 && elapsed < sinkEndMs + 450) {
          const enterT = Math.max(0, Math.min(1, (elapsed - (digEndMs - 250)) / 550));
          const enterEase = 1 - Math.pow(1 - enterT, 3);
          const startY = cy - ((lines.length - 1) * lineH) / 2;

          lines.forEach((line, idx) => {
            const reverseIdx = lines.length - 1 - idx;
            const lineStagger = reverseIdx * Math.min(160, 650 / Math.max(1, lines.length));
            const lineSinkStart = placeEndMs + lineStagger;
            const lineSinkEnd = sinkEndMs + 250;

            let sinkT = 0;
            if (elapsed > lineSinkStart) {
              sinkT = Math.min(1, (elapsed - lineSinkStart) / Math.max(300, lineSinkEnd - lineSinkStart));
            }
            const sinkEase = sinkT * sinkT;

            const y = startY + idx * lineH - (1 - enterEase) * 26 + sinkEase * 18;
            const scale = 1 - sinkEase * 0.14;
            const blend = Math.min(1, sinkT * 1.15);
            const alpha = enterEase * Math.max(0, 1 - Math.pow(sinkT, 1.45));
            if (alpha <= 0.01) return;

            const tr = Math.round(lerp(248, avgSoil.r * 0.55, blend));
            const tg = Math.round(lerp(245, avgSoil.g * 0.55, blend));
            const tb = Math.round(lerp(240, avgSoil.b * 0.55, blend));

            ctx.save();
            ctx.globalAlpha = alpha;
            if (sinkEase > 0.08) ctx.filter = 'blur(' + (sinkEase * 3.2).toFixed(1) + 'px)';
            ctx.translate(cx, y);
            ctx.scale(scale, scale);
            ctx.fillStyle = 'rgb(' + tr + ',' + tg + ',' + tb + ')';
            ctx.shadowColor = 'rgba(0, 0, 0, ' + (0.45 * (1 - blend)).toFixed(3) + ')';
            ctx.shadowBlur = 8;
            ctx.font = fontSpec;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(line, 0, 0);
            ctx.restore();
          });
        }

        // 4. 埋め戻しフェーズ：外側にあった土粒が穴の中央へサラサラと戻って覆い隠す
        const fillStartMs = placeEndMs + 250;
        if (elapsed >= fillStartMs && elapsed < totalMs) {
          const phaseT = (elapsed - fillStartMs) / (totalMs - fillStartMs);
          const fadeOut = phaseT > 0.7 ? Math.max(0, (1 - phaseT) / 0.3) : 1;

          grains.forEach((g) => {
            const localT = Math.max(0, Math.min(1, (phaseT - g.fillDelay) / 0.42));
            if (localT <= 0) return;
            const ease = 1 - Math.pow(1 - localT, 2.2);
            const x = lerp(g.outX, g.inX, ease);
            const arc = Math.sin(localT * Math.PI) * -(g.arcHeight * 0.7);
            const y = lerp(g.outY, g.inY, ease) + arc;

            ctx.save();
            ctx.globalAlpha = Math.min(1, localT * 2.2) * fadeOut * 0.94;
            ctx.translate(x, y);
            ctx.rotate(g.rot - localT * 1.5);
            ctx.fillStyle = g.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, g.rx, g.ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });
        }

        if (elapsed < totalMs) {
          requestAnimationFrame(frame);
        } else {
          ctx.clearRect(0, 0, W, H);
          onDone();
        }
      }

      requestAnimationFrame(frame);
    }

    // アニメーション起動コントローラー
    function playReleaseAnimation(text, kind) {
      const stage = document.getElementById('canvasStage');
      const canvas = document.getElementById('effectCanvas');
      const afterMsg = document.getElementById('afterMessage');
      afterMsg.classList.remove('visible');
      stage.classList.add('animating');

      const dpr = window.devicePixelRatio || 1;
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const finish = () => {
        afterMsg.textContent =
          kind === 'sky' ? '空の彼方へ飛んでいきました' : '静かに土の下へ埋めました';
        afterMsg.classList.add('visible');
        setTimeout(() => {
          afterMsg.classList.remove('visible');
          stage.classList.remove('animating');
          isAnimating = false;
        }, 1600);
      };

      if (kind === 'sky') {
        animateFlyToSky(ctx, W, H, text, finish);
      } else {
        animateBuryToSoil(ctx, W, H, text, finish);
      }
    }

    async function fetchSpots() {
      const res = await fetch('/api/spots');
      const data = await res.json();
      allSpots = data.spots || [];
      renderStage();
    }

    // EXIF削除＆平均RGB抽出
    function processPhoto(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => {
          const img = new Image();
          img.onerror = reject;
          img.onload = () => {
            const maxW = 960;
            const scale = Math.min(1, maxW / img.width);
            const w = Math.round(img.width * scale);
            const h = Math.round(img.height * scale);
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);

            const data = ctx.getImageData(0, 0, w, h).data;
            let r = 0, g = 0, b = 0, n = 0;
            for (let i = 0; i < data.length; i += 24) {
              r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
            }
            resolve({
              dataUrl: canvas.toDataURL('image/jpeg', 0.82),
              rgb: { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n) },
            });
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    function selectUploadKind(kind) {
      uploadKind = kind;
      document.querySelectorAll('[data-upload-kind]').forEach((btn) => {
        btn.classList.toggle('selected', btn.dataset.uploadKind === kind);
      });
    }

    // イベント登録
    document.querySelectorAll('#kindFilters .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        filterKind = chip.dataset.kind;
        currentIndex = 0;
        document.querySelectorAll('#kindFilters .chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        renderStage();
      });
    });

    document.getElementById('nextSpotBtn').addEventListener('click', () => {
      const list = getFilteredSpots();
      if (!list.length) return;
      currentIndex = (currentIndex + 1) % list.length;
      renderStage();
    });

    document.getElementById('worryInput').addEventListener('input', (e) => {
      document.getElementById('charCount').textContent = e.target.value.length + ' / 250';
    });

    document.getElementById('releaseForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isAnimating) return;
      const spot = getCurrentSpot();
      const input = document.getElementById('worryInput');
      const text = input.value.trim();
      if (!spot || !text) return;

      isAnimating = true;
      input.value = '';
      document.getElementById('charCount').textContent = '0 / 250';
      playReleaseAnimation(text, spot.kind);

      // 悩みテキスト自体は一切送らず、匿名の手放しカウントのみサーバーへ送信
      const res = await fetch('/api/spots/' + encodeURIComponent(spot.id) + '/release', {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        spot.releaseCount = data.releaseCount;
        document.getElementById('stageMetaRight').textContent =
          'ここで ' + spot.releaseCount + ' 件の言葉が手放されました';
      }
    });

    // 三点リーダーメニュー
    const moreBtn = document.getElementById('stageMoreBtn');
    const moreMenu = document.getElementById('stageMoreMenu');
    moreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      moreMenu.classList.toggle('open');
    });
    document.addEventListener('click', () => moreMenu.classList.remove('open'));
    document.getElementById('openReportFromMenuBtn').addEventListener('click', () => {
      moreMenu.classList.remove('open');
      document.getElementById('reportModal').classList.add('open');
    });

    // モーダル制御
    document.getElementById('openUploadBtn').addEventListener('click', () => {
      document.getElementById('uploadModal').classList.add('open');
    });
    document.getElementById('closeUploadBtn').addEventListener('click', () => {
      document.getElementById('uploadModal').classList.remove('open');
    });
    document.getElementById('closeReportBtn').addEventListener('click', () => {
      document.getElementById('reportModal').classList.remove('open');
    });

    document.querySelectorAll('[data-upload-kind]').forEach((btn) => {
      btn.addEventListener('click', () => selectUploadKind(btn.dataset.uploadKind));
    });

    document.getElementById('photoInput').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const { dataUrl, rgb } = await processPhoto(file);
        uploadImageDataUrl = dataUrl;
        uploadDetectedRgb = rgb;
        const img = document.getElementById('previewImg');
        img.src = dataUrl;
        img.classList.add('visible');

        // サーバーの自力アルゴリズムで「空か土か」を自動判定
        const res = await fetch('/api/classify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rgb }),
        });
        const data = await res.json();
        if (data.kind) {
          selectUploadKind(data.kind);
          document.getElementById('detectStatus').textContent =
            'EXIF削除済み ・ 自動判定：' + (data.kind === 'sky' ? '空' : '土');
        }
      } catch {
        alert('画像の読み込みに失敗しました。');
      }
    });

    document.getElementById('uploadForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!uploadImageDataUrl) return;
      const btn = document.getElementById('uploadSubmitBtn');
      btn.disabled = true;
      btn.textContent = '送信中...';
      try {
        const res = await fetch('/api/spots', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageUrl: uploadImageDataUrl,
            kind: uploadKind,
            area: document.getElementById('areaSelect').value,
            rgb: uploadDetectedRgb,
          }),
        });
        if (!res.ok) {
          const err = await res.json();
          alert(err.error || '投稿に失敗しました。');
          return;
        }
        document.getElementById('uploadForm').reset();
        document.getElementById('previewImg').classList.remove('visible');
        document.getElementById('detectStatus').textContent = '';
        uploadImageDataUrl = null;
        document.getElementById('uploadModal').classList.remove('open');
        filterKind = 'all';
        currentIndex = 0;
        document.querySelectorAll('#kindFilters .chip').forEach((c) =>
          c.classList.toggle('active', c.dataset.kind === 'all')
        );
        await fetchSpots();
      } finally {
        btn.disabled = false;
        btn.textContent = 'この場所を差し出す';
      }
    });

    const reasonSelect = document.getElementById('reportReasonSelect');
    REPORT_REASONS.forEach((r) => {
      const opt = document.createElement('option');
      opt.value = r;
      opt.textContent = r;
      reasonSelect.appendChild(opt);
    });

    document.getElementById('reportForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const spot = getCurrentSpot();
      if (!spot) return;
      const res = await fetch('/api/spots/' + encodeURIComponent(spot.id) + '/report', {
        method: 'POST',
      });
      const data = await res.json();
      document.getElementById('reportModal').classList.remove('open');
      if (res.ok) {
        alert(
          data.hidden
            ? '報告を受け付けました。規定回数に達したため非表示になりました。'
            : '報告を受け付けました。'
        );
        await fetchSpots();
      }
    });

    fetchSpots();
  </script>
</body>
</html>`;
}
