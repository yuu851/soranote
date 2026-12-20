import { AREA_GROUPS, REPORT_REASONS, SCENE_TAGS } from '../types.js';

export function renderHomePage(): string {
  const areaOptionsHtml = AREA_GROUPS.map(
    (group) =>
      `<optgroup label="${group.label}">${group.items
        .map((area) => `<option value="${area}">${area}</option>`)
        .join('')}</optgroup>`
  ).join('');
  const sceneTagOptionsHtml = SCENE_TAGS.map((tag) =>
    tag === ''
      ? `<option value="">指定しない</option>`
      : `<option value="${tag}">${tag}</option>`
  ).join('');
  const reportReasonsJson = JSON.stringify(REPORT_REASONS);

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sora to Tsuchi</title>
  <style>
    :root {
      --bg: #ffffff;
      --surface: #ffffff;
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

    body.dragging-lock {
      user-select: none;
      -webkit-user-select: none;
    }

    header {
      max-width: 820px;
      margin: 0 auto;
      padding: 18px 20px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      border-bottom: 1px solid var(--border);
    }
    .brand h1 {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 600;
      letter-spacing: 0.06em;
    }
    .brand-sub {
      margin: 3px 0 0;
      font-size: 0.74rem;
      color: var(--muted);
    }
    .header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .my-spots-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .my-spot-row {
      display: flex;
      gap: 12px;
      align-items: center;
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px;
      cursor: pointer;
    }
    .my-spot-row:hover { background: var(--subtle); }
    .my-spot-row img {
      width: 84px;
      height: 54px;
      object-fit: cover;
      border-radius: 6px;
      flex-shrink: 0;
    }
    .my-spot-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 0.82rem;
    }
    .my-spot-count {
      font-size: 0.76rem;
      color: var(--muted);
    }
    .primary-btn {
      background: var(--text);
      color: #ffffff;
      border: 1px solid var(--text);
      padding: 8px 16px;
      border-radius: 999px;
      font-size: 0.83rem;
      cursor: pointer;
    }
    .primary-btn:hover { background: #262626; }
    .primary-btn:disabled { opacity: 0.45; cursor: not-allowed; }

    .ghost-btn {
      background: var(--bg);
      color: var(--text);
      border: 1px solid var(--border);
      padding: 7px 13px;
      border-radius: 999px;
      font-size: 0.78rem;
      cursor: pointer;
    }
    .ghost-btn:hover { background: var(--subtle); border-color: #a3a3a3; }
    .ghost-btn.active {
      border-color: var(--text);
      background: #f5f5f5;
      font-weight: 600;
    }

    main {
      max-width: 820px;
      margin: 0 auto;
      padding: 16px 20px 56px;
    }

    /* 初回のみの短い案内バナー */
    .intro-banner {
      display: none;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      margin-bottom: 14px;
      background: var(--subtle);
      border: 1px solid var(--border);
      border-radius: 10px;
      font-size: 0.8rem;
      color: #404040;
      line-height: 1.5;
    }
    .intro-banner.visible { display: flex; }
    .intro-close {
      background: transparent;
      border: none;
      color: var(--muted);
      font-size: 1rem;
      cursor: pointer;
      padding: 2px 6px;
    }

    /* ツールバー */
    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 12px;
    }
    .filter-group {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .chip {
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--muted);
      padding: 5px 13px;
      border-radius: 999px;
      font-size: 0.8rem;
      cursor: pointer;
    }
    .chip.active {
      border-color: var(--text);
      background: var(--text);
      color: #ffffff;
    }

    /* 場所のヘッダー（遠くの誰かの地域と時間帯） */
    .place-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 13px 18px;
      border-bottom: 1px solid var(--border);
      font-size: 0.82rem;
      color: var(--muted);
      flex-wrap: wrap;
      gap: 6px;
    }
    .place-main {
      color: var(--text);
      font-size: 0.9rem;
      font-weight: 600;
      letter-spacing: 0.03em;
    }
    .place-sub {
      font-size: 0.72rem;
      color: #9ca3af;
    }

    /* メインステージ */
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
      min-height: 260px;
      max-height: 480px;
      background: #111111;
      overflow: hidden;
      user-select: none;
      -webkit-user-select: none;
    }
    .canvas-stage.interactive {
      cursor: grab;
      touch-action: none;
    }
    .canvas-stage.interactive:active {
      cursor: grabbing;
    }
    .canvas-stage img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      pointer-events: none;
      -webkit-user-drag: none;
      transition: transform 0.8s ease, filter 0.8s ease;
    }
    .canvas-stage.immersed img {
      transform: scale(1.03);
    }
    .stage-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        180deg,
        rgba(30, 26, 22, 0.24) 0%,
        rgba(30, 26, 22, 0) 28%,
        rgba(30, 26, 22, 0.04) 58%,
        rgba(30, 26, 22, 0.56) 100%
      );
      pointer-events: none;
    }
    .stage-top {
      position: absolute;
      top: 12px;
      left: 14px;
      right: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      z-index: 5;
    }
    .pill {
      background: rgba(0, 0, 0, 0.34);
      backdrop-filter: blur(6px);
      color: #ffffff;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.74rem;
    }

    /* 控えめな三点リーダーメニュー */
    .menu-wrap { position: relative; }
    .more-btn {
      background: rgba(0, 0, 0, 0.3);
      backdrop-filter: blur(6px);
      border: none;
      color: rgba(255, 255, 255, 0.85);
      width: 28px;
      height: 28px;
      border-radius: 50%;
      font-size: 0.95rem;
      cursor: pointer;
    }
    .more-btn:hover { background: rgba(0, 0, 0, 0.55); color: #fff; }
    .more-menu {
      position: absolute;
      right: 0;
      top: 34px;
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

    /* Canvas 2D レイヤー */
    .effect-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 10;
    }

    /* スワイプ操作ガイド（インタラクティブ中） */
    .swipe-hud {
      position: absolute;
      left: 16px;
      right: 16px;
      bottom: 14px;
      display: none;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      z-index: 15;
    }
    .swipe-hud.visible { display: flex; }
    .swipe-guide-text {
      color: #ffffff;
      font-size: 0.82rem;
      letter-spacing: 0.04em;
      text-shadow: 0 1px 8px rgba(0, 0, 0, 0.65);
    }
    .progress-track {
      width: 180px;
      height: 3px;
      background: rgba(255, 255, 255, 0.3);
      border-radius: 999px;
      overflow: hidden;
    }
    .progress-fill {
      height: 100%;
      width: 0%;
      background: #ffffff;
      transition: width 0.08s linear;
    }
    .swipe-hud-actions {
      display: flex;
      gap: 8px;
      align-items: center;
      flex-wrap: wrap;
      justify-content: center;
    }
    .bury-now-btn {
      background: rgba(255, 255, 255, 0.94);
      color: #111111;
      border: none;
      padding: 7px 18px;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 600;
      cursor: pointer;
      display: none;
    }
    .bury-now-btn.visible { display: inline-block; }
    .bury-now-btn:hover { background: #ffffff; }
    .auto-finish-btn {
      background: rgba(0, 0, 0, 0.35);
      backdrop-filter: blur(4px);
      color: rgba(255, 255, 255, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.32);
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 0.72rem;
      cursor: pointer;
    }

    /* 完了後の静かな余韻オーバーレイ */
    .after-message {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      color: #ffffff;
      text-align: center;
      padding: 20px;
      text-shadow: 0 2px 14px rgba(0, 0, 0, 0.6);
      opacity: 0;
      transition: opacity 0.8s ease;
      pointer-events: none;
      z-index: 12;
    }
    .after-message.visible { opacity: 1; }
    .after-main { font-size: 1rem; letter-spacing: 0.08em; }
    .after-breath { font-size: 0.8rem; opacity: 0.88; letter-spacing: 0.06em; }

    /* 手放す入力エリア */
    .release-box {
      padding: 16px 18px;
      border-top: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .release-row {
      display: flex;
      gap: 10px;
      align-items: flex-end;
    }
    .release-row textarea {
      flex: 1;
      padding: 10px 13px;
      border: 1px solid var(--border);
      border-radius: 12px;
      font-size: 0.9rem;
      line-height: 1.5;
      font-family: inherit;
      color: var(--text);
      background: var(--bg);
      resize: vertical;
      min-height: 44px;
      max-height: 130px;
    }
    .release-row textarea:focus {
      outline: none;
      border-color: var(--text);
    }
    .release-hint {
      font-size: 0.73rem;
      color: var(--muted);
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px;
    }

    /* 完了後の「余韻の間」フッター（すぐ入力欄へ戻さない） */
    .after-panel {
      display: none;
      padding: 18px;
      border-top: 1px solid var(--border);
      text-align: center;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }
    .after-panel.visible { display: flex; }
    .after-panel p {
      margin: 0;
      font-size: 0.82rem;
      color: var(--muted);
    }
    .after-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      justify-content: center;
    }

    /* スマホで写真＋入力欄＋ボタンが見やすく、演出中は画面いっぱいに没入 */
    @media (max-width: 600px) {
      header { padding: 14px 16px 10px; }
      main { padding: 12px 16px 40px; }
      .canvas-stage {
        aspect-ratio: 4 / 3;
        min-height: 250px;
        max-height: 44dvh;
      }
      .release-row { flex-direction: column; align-items: stretch; }
      .release-box { padding: 12px 14px; }

      body.stage-fullscreen {
        overflow: hidden;
      }
      body.stage-fullscreen .canvas-stage {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100dvh;
        min-height: 0;
        max-height: none;
        aspect-ratio: auto;
        z-index: 90;
      }
      body.stage-fullscreen .stage-top {
        top: max(16px, env(safe-area-inset-top));
        left: 16px;
        right: 16px;
      }
      body.stage-fullscreen .swipe-hud {
        bottom: max(28px, env(safe-area-inset-bottom));
        left: 20px;
        right: 20px;
        gap: 12px;
      }
      body.stage-fullscreen .swipe-guide-text {
        font-size: 0.9rem;
        text-align: center;
      }
      body.stage-fullscreen .after-panel.visible {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 95;
        background: rgba(15, 15, 15, 0.42);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        border-top: none;
        padding: 20px 20px max(28px, env(safe-area-inset-bottom));
      }
      body.stage-fullscreen .after-panel p {
        color: rgba(255, 255, 255, 0.92);
      }
      body.stage-fullscreen .after-panel .primary-btn {
        background: #ffffff;
        color: #111111;
        border-color: #ffffff;
      }
      body.stage-fullscreen .after-panel .ghost-btn {
        background: rgba(255, 255, 255, 0.16);
        color: #ffffff;
        border-color: rgba(255, 255, 255, 0.35);
      }
    }

    /* 下部：他の場所サムネイル（普段は折りたたんで情報量を抑える） */
    .strip-toggle-wrap {
      margin-top: 20px;
      display: flex;
      justify-content: center;
    }
    .strip-toggle-btn {
      background: transparent;
      border: 1px solid var(--border);
      color: var(--muted);
      padding: 7px 16px;
      border-radius: 999px;
      font-size: 0.78rem;
      cursor: pointer;
    }
    .strip-toggle-btn:hover { color: var(--text); border-color: #a3a3a3; }
    .spot-strip {
      margin-top: 14px;
      display: none;
      grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
      gap: 10px;
    }
    .spot-strip.open { display: grid; }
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
    .spot-thumb.active { border-color: var(--text); }
    .spot-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .spot-thumb-badge {
      position: absolute;
      left: 6px;
      bottom: 6px;
      background: rgba(0, 0, 0, 0.45);
      color: #fff;
      font-size: 0.66rem;
      padding: 2px 6px;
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
      margin-bottom: 14px;
    }
    .modal-header h2 { margin: 0; font-size: 1rem; font-weight: 600; }

    /* 動きを減らす設定（アクセシビリティ・疲れている人向け） */
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        transition-duration: 0.01ms !important;
        animation-duration: 0.01ms !important;
      }
    }
    .close-btn {
      background: transparent;
      border: none;
      font-size: 1.25rem;
      color: var(--muted);
      cursor: pointer;
    }
    .field { margin-bottom: 14px; }
    .field label { display: block; font-size: 0.82rem; font-weight: 600; margin-bottom: 6px; }
    .field-hint { font-size: 0.74rem; color: var(--muted); margin-top: 5px; line-height: 1.45; }
    .warn-box {
      background: var(--subtle);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 0.76rem;
      color: #404040;
      line-height: 1.5;
      margin-bottom: 14px;
    }
    .dark-warn {
      color: var(--danger);
      font-size: 0.76rem;
      margin-top: 6px;
      display: none;
    }
    .dark-warn.visible { display: block; }
    select {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 0.88rem;
      background: #fff;
      color: var(--text);
    }
    .kind-toggle { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .kind-btn {
      border: 1px solid var(--border);
      background: #fff;
      color: var(--text);
      padding: 9px;
      border-radius: 8px;
      font-size: 0.84rem;
      cursor: pointer;
    }
    .kind-btn.selected { border-color: var(--text); background: var(--text); color: #fff; }
    .preview-img {
      width: 100%;
      max-height: 170px;
      object-fit: cover;
      border-radius: 8px;
      border: 1px solid var(--border);
      margin-top: 10px;
      display: none;
    }
    .preview-img.visible { display: block; }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <h1>Sora to Tsuchi</h1>
      <p class="brand-sub">誰かの空に飛ばし、土に埋めて手放す場所</p>
    </div>
    <div class="header-actions">
      <button type="button" class="ghost-btn hidden" id="openMySpotsBtn">自分の場所</button>
      <button type="button" class="ghost-btn" id="soundToggleBtn" aria-pressed="false">音 OFF</button>
      <button type="button" class="primary-btn" id="openUploadBtn">＋ 写真を投稿する</button>
    </div>
  </header>

  <main>
    <div class="intro-banner" id="introBanner">
      <span>誰かが撮った空や土に、言葉を預けて手放す場所です。書いた言葉は保存されません。</span>
      <button type="button" class="intro-close" id="closeIntroBtn" aria-label="閉じる">×</button>
    </div>

    <div class="toolbar">
      <div class="filter-group" id="kindFilters">
        <button class="chip active" data-kind="soil">土</button>
        <button class="chip" data-kind="sky">空</button>
        <button class="chip" data-kind="all">すべて</button>
      </div>
      <div class="filter-group">
        <button
          class="ghost-btn hidden"
          id="lastSpotBtn"
          type="button"
          title="前回の言葉は残らず、前に手放した場所だけもう一度開きます"
        >前回使った場所</button>
        <button class="ghost-btn" id="nextSpotBtn" type="button">別の場所へ →</button>
      </div>
    </div>

    <section class="stage-card">
      <div class="place-bar">
        <span class="place-main" id="placeMain">--</span>
        <span class="place-sub" id="placeSub"></span>
      </div>

      <div class="canvas-stage" id="canvasStage">
        <img id="stageImg" alt="誰かが撮った空や土" draggable="false" />
        <div class="stage-overlay"></div>

        <div class="stage-top">
          <span class="pill" id="stageKindPill">土</span>
          <div class="menu-wrap">
            <button type="button" class="more-btn" id="stageMoreBtn" aria-label="その他">⋯</button>
            <div class="more-menu" id="stageMoreMenu">
              <button type="button" class="more-menu-item" id="openReportFromMenuBtn">この写真を報告する</button>
            </div>
          </div>
        </div>

        <canvas class="effect-canvas" id="effectCanvas"></canvas>

        <div class="swipe-hud" id="swipeHud">
          <div class="swipe-guide-text" id="swipeGuideText">土をタップして穴を掘る</div>
          <div class="progress-track" id="progressTrack"><div class="progress-fill" id="progressFill"></div></div>
          <div class="swipe-hud-actions">
            <button type="button" class="bury-now-btn" id="buryNowBtn">この深さに埋める</button>
            <button type="button" class="auto-finish-btn" id="autoFinishBtn">自動で進める</button>
          </div>
        </div>

        <div class="after-message" id="afterMessage">
          <div class="after-main" id="afterMainText"></div>
          <div class="after-breath">少しだけ、深呼吸</div>
        </div>
      </div>

      <form class="release-box" id="releaseForm">
        <div class="release-row">
          <textarea
            id="worryInput"
            rows="2"
            maxlength="250"
            placeholder="いま手放したい言葉"
          ></textarea>
          <button type="submit" class="primary-btn" id="releaseSubmitBtn">この土に埋める</button>
        </div>
        <div class="release-hint">
          <span>この言葉はブラウザ内だけで消え、サーバーには一切送信されません。</span>
          <span id="charCount">0 / 250</span>
        </div>
      </form>

      <div class="after-panel" id="afterPanel">
        <p id="afterPanelCaption">言葉はここに残らず、静かに手放されました。</p>
        <div class="after-actions">
          <button type="button" class="primary-btn" id="afterNextSpotBtn">別の場所へ →</button>
          <button type="button" class="ghost-btn" id="afterWriteAgainBtn">ここでまた手放す</button>
        </div>
      </div>
    </section>

    <div class="strip-toggle-wrap">
      <button type="button" class="strip-toggle-btn" id="toggleStripBtn">他の場所を一覧で見る ▾</button>
    </div>
    <section class="spot-strip" id="spotStrip"></section>
  </main>

  <!-- 写真を投稿するモーダル -->
  <div class="modal-backdrop" id="uploadModal">
    <div class="modal">
      <div class="modal-header">
        <h2>空や土の写真を投稿する</h2>
        <button class="close-btn" id="closeUploadBtn" aria-label="閉じる">×</button>
      </div>
      <div class="warn-box">
        投稿前の確認：人が写り込んでいないか、自宅や学校など正確な場所が特定できるものが写っていないかご確認ください。位置情報（EXIF）は自動で削除され、地域単位のみ表示されます。
      </div>
      <form id="uploadForm">
        <div class="field">
          <label for="photoInput">1. 空または土の写真（必須）</label>
          <input type="file" id="photoInput" accept="image/*" required />
          <img id="previewImg" class="preview-img" alt="プレビュー" />
          <div class="field-hint" id="detectStatus"></div>
          <div class="dark-warn" id="darkWarn">写真がかなり暗いようです。もう少し明るい写真だと見やすくなります。</div>
        </div>

        <div class="field">
          <label>2. 種類（色から自動判定・変更も可）</label>
          <div class="kind-toggle">
            <button type="button" class="kind-btn selected" data-upload-kind="soil">土（埋める場所）</button>
            <button type="button" class="kind-btn" data-upload-kind="sky">空（飛ばす場所）</button>
          </div>
        </div>

        <div class="field">
          <label for="areaSelect">3. 場所の公開範囲（非公開・地方・都道府県から選択）</label>
          <select id="areaSelect">${areaOptionsHtml}</select>
        </div>

        <div class="field">
          <label for="sceneTagSelect">4. 風景の気配（任意）</label>
          <select id="sceneTagSelect">${sceneTagOptionsHtml}</select>
        </div>

        <button type="submit" class="primary-btn" style="width:100%;" id="uploadSubmitBtn">この写真を投稿する</button>
      </form>
    </div>
  </div>

  <!-- 自分が投稿した場所モーダル（投稿者本人にだけ静かな感謝数を表示） -->
  <div class="modal-backdrop" id="mySpotsModal">
    <div class="modal">
      <div class="modal-header">
        <h2>自分が差し出した場所</h2>
        <button class="close-btn" id="closeMySpotsBtn" aria-label="閉じる">×</button>
      </div>
      <div class="field-hint" style="margin-bottom: 14px;">
        ※ 手放された件数は他の人には公開されず、投稿したご本人のブラウザだけに静かに届きます。
      </div>
      <div class="my-spots-list" id="mySpotsList"></div>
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
    const KEY_INTRO_SEEN = 'sora_tsuchi_intro_seen';
    const KEY_MY_SPOTS = 'sora_tsuchi_my_spot_ids';
    const KEY_LAST_RELEASED_SPOT = 'sora_tsuchi_last_spot_id';

    let allSpots = [];
    let filterKind = 'soil';
    let currentIndex = 0;
    let soundEnabled = false;
    let audioCtx = null;

    // 状態: 'idle' | 'interactive' | 'finishing' | 'after'
    let stageState = 'idle';
    let activeSession = null;

    let uploadImageDataUrl = null;
    let uploadDetectedRgb = null;
    let uploadKind = 'soil';

    // LocalStorage ヘルパー
    function getMySpotIds() {
      try { return JSON.parse(localStorage.getItem(KEY_MY_SPOTS) || '[]'); }
      catch { return []; }
    }
    function addMySpotId(id) {
      const ids = getMySpotIds();
      if (!ids.includes(id)) {
        ids.push(id);
        localStorage.setItem(KEY_MY_SPOTS, JSON.stringify(ids));
      }
    }
    function getLastReleasedSpotId() {
      return localStorage.getItem(KEY_LAST_RELEASED_SPOT) || '';
    }
    function setLastReleasedSpotId(id) {
      localStorage.setItem(KEY_LAST_RELEASED_SPOT, id);
    }

    // 演出時のみの控えめな環境音（Web Audio API・ファイル不要・任意ON）
    async function ensureAudio() {
      if (!soundEnabled) return null;
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') {
        try {
          await audioCtx.resume();
        } catch {
          return null;
        }
      }
      return audioCtx;
    }

    async function playConfirmChime() {
      // 音ON時はごく控えめなクリック音のみ（驚かせない極小音量）
      const ctx = await ensureAudio();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.035, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    }

    // リアルなMP3音源（演出全体に合わせて控えめ・自然にフェード再生）
    const mp3Sounds = {
      soil: '/sounds/dig.mp3',
      slam: '/sounds/slam.mp3',
      bury: '/sounds/bury.mp3',
      sky: '/sounds/wind.mp3',
    };
    let activeSoilAudio = null;

    function fadeOutAndStop(audio, holdMs, fadeMs) {
      setTimeout(() => {
        const startVol = audio.volume;
        const steps = 16;
        let step = 0;
        const timer = setInterval(() => {
          step += 1;
          audio.volume = Math.max(0, startVol * (1 - step / steps));
          if (step >= steps) {
            clearInterval(timer);
            audio.pause();
            if (activeSoilAudio === audio) activeSoilAudio = null;
          }
        }, Math.max(25, Math.round(fadeMs / steps)));
      }, holdMs);
    }

    async function tryPlayMp3(kind, volume = 0.25) {
      const url = mp3Sounds[kind];
      if (!url) return false;
      try {
        if (kind === 'soil') {
          if (activeSoilAudio && !activeSoilAudio.paused) return true;
          const audio = new Audio(url);
          audio.volume = 0.22;
          activeSoilAudio = audio;
          await audio.play();
          audio.addEventListener('ended', () => {
            if (activeSoilAudio === audio) activeSoilAudio = null;
          });
          return true;
        }
        if (kind === 'slam') {
          const thud = new Audio(url);
          thud.volume = 0.28;
          await thud.play();
          return true;
        }
        if (kind === 'bury') {
          const fill = new Audio(url);
          fill.volume = 0.22;
          await fill.play();
          fadeOutAndStop(fill, 450, 350);
          return true;
        }
        // 空：7秒の飛翔に合わせて、静かな風をゆっくりフェードアウト
        const audio = new Audio(url);
        audio.volume = 0.26;
        await audio.play();
        fadeOutAndStop(audio, 4200, 2600);
        return true;
      } catch {
        return false;
      }
    }

    async function playSubtleTextureSound(kind, intensity = 0.5) {
      if (!soundEnabled) return;
      const played = await tryPlayMp3(kind, kind === 'slam' ? 0.65 : 0.45);
      if (played) return;

      const ctx = await ensureAudio();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (kind === 'slam') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(54, now + 0.28);
        gain.gain.setValueAtTime(0.45, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      }

      const dur = kind === 'soil' ? 0.15 : kind === 'slam' ? 0.45 : 0.95;
      const sampleRate = ctx.sampleRate;
      const buffer = ctx.createBuffer(1, Math.floor(sampleRate * dur), sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      if (kind === 'soil') {
        filter.type = 'bandpass';
        filter.frequency.value = 720 + Math.random() * 420;
        filter.Q.value = 0.7;
      } else if (kind === 'slam') {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(950, now);
        filter.frequency.exponentialRampToValueAtTime(220, now + dur);
      } else {
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(520, now);
        filter.frequency.exponentialRampToValueAtTime(1700, now + 0.24);
        filter.frequency.exponentialRampToValueAtTime(340, now + dur);
        filter.Q.value = 1.0;
      }

      const gain = ctx.createGain();
      const peak =
        kind === 'slam'
          ? 0.45
          : kind === 'sky'
            ? 0.34
            : Math.min(0.34, 0.16 + intensity * 0.18);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    }

    function getFilteredSpots() {
      if (filterKind === 'all') return allSpots;
      return allSpots.filter((s) => s.kind === filterKind);
    }

    function getCurrentSpot() {
      const list = getFilteredSpots();
      if (!list.length) return null;
      return list[currentIndex % list.length];
    }

    function resetToIdle() {
      stageState = 'idle';
      activeSession = null;
      document.body.classList.remove('dragging-lock', 'stage-fullscreen');
      const stage = document.getElementById('canvasStage');
      stage.classList.remove('interactive', 'immersed');
      document.getElementById('swipeHud').classList.remove('visible');
      document.getElementById('buryNowBtn').classList.remove('visible');
      document.getElementById('afterMessage').classList.remove('visible');
      document.getElementById('afterPanel').classList.remove('visible');
      document.getElementById('releaseForm').classList.remove('hidden');

      const canvas = document.getElementById('effectCanvas');
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    function renderStage() {
      resetToIdle();
      const spot = getCurrentSpot();
      const stageImg = document.getElementById('stageImg');
      const kindPill = document.getElementById('stageKindPill');
      const placeMain = document.getElementById('placeMain');
      const placeSub = document.getElementById('placeSub');
      const submitBtn = document.getElementById('releaseSubmitBtn');

      const lastId = getLastReleasedSpotId();
      const lastBtn = document.getElementById('lastSpotBtn');
      const hasLast = lastId && allSpots.some((s) => s.id === lastId);
      lastBtn.classList.toggle('hidden', !hasLast);

      if (!spot) {
        stageImg.removeAttribute('src');
        kindPill.textContent = '--';
        placeMain.textContent = '表示できる場所がありません';
        placeSub.textContent = '';
        submitBtn.disabled = true;
        return;
      }

      submitBtn.disabled = false;
      stageImg.src = spot.imageUrl;
      const isSky = spot.kind === 'sky';
      document.body.dataset.theme = isSky ? 'sky' : 'soil';
      kindPill.textContent = isSky ? '空' : '土';
      const placePrefix = spot.sceneTag ? spot.area + '・' + spot.sceneTag + 'の' : spot.area + 'の';
      placeMain.textContent = placePrefix + (isSky ? '空' : '土') + ' ・ ' + spot.fuzzyTime;

      const myIds = getMySpotIds();
      const mySpotsBtn = document.getElementById('openMySpotsBtn');
      const hasMySpots = myIds.some((id) => allSpots.some((s) => s.id === id));
      mySpotsBtn.classList.toggle('hidden', !hasMySpots);

      const isMine = myIds.includes(spot.id);
      if (isMine && spot.releaseCount > 0) {
        placeSub.textContent =
          'あなたの' + (isSky ? '空' : '土') + 'で、' + spot.releaseCount + 'つの言葉が手放されました';
      } else if (isMine) {
        placeSub.textContent = 'あなたが差し出した場所';
      } else {
        placeSub.textContent = '';
      }

      submitBtn.textContent = isSky ? 'この空に飛ばす' : 'この土に埋める';
      renderStrip();
    }

    function renderStrip() {
      const strip = document.getElementById('spotStrip');
      strip.innerHTML = '';
      const list = getFilteredSpots();
      const current = getCurrentSpot();
      const toggleBtn = document.getElementById('toggleStripBtn');
      const isOpen = strip.classList.contains('open');
      toggleBtn.textContent = isOpen
        ? '一覧を閉じる ▴'
        : '他の場所を一覧で見る（' + list.length + '件） ▾';

      list.forEach((spot, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'spot-thumb' + (current && current.id === spot.id ? ' active' : '');

        const img = document.createElement('img');
        img.src = spot.imageUrl;
        img.alt = spot.area + 'の' + (spot.kind === 'sky' ? '空' : '土');

        const badge = document.createElement('span');
        badge.className = 'spot-thumb-badge';
        badge.textContent = spot.area + '・' + (spot.kind === 'sky' ? '空' : '土');

        btn.appendChild(img);
        btn.appendChild(badge);
        btn.addEventListener('click', () => {
          currentIndex = idx;
          renderStage();
        });
        strip.appendChild(btn);
      });
    }

    // 改行と最大幅を考慮して複数行に折り返す
    function wrapText(ctx, text, maxWidth, maxLines = 7) {
      const lines = [];
      const paragraphs = text.split(/\\r?\\n/);
      for (const para of paragraphs) {
        if (!para) { lines.push(''); continue; }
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

    function samplePhotoColors(imgEl) {
      const fallback = [
        { r: 72, g: 58, b: 48 },
        { r: 102, g: 84, b: 68 },
        { r: 46, g: 36, b: 28 },
      ];
      try {
        const w = 64, h = 64;
        const off = document.createElement('canvas');
        off.width = w; off.height = h;
        const octx = off.getContext('2d');
        octx.drawImage(imgEl, 0, 0, w, h);
        const data = octx.getImageData(0, 0, w, h).data;
        const colors = [];
        for (let i = 0; i < 48; i++) {
          const idx = (Math.floor(Math.random() * h) * w + Math.floor(Math.random() * w)) * 4;
          colors.push({ r: data[idx], g: data[idx + 1], b: data[idx + 2] });
        }
        return colors.length ? colors : fallback;
      } catch {
        return fallback;
      }
    }

    function lerp(a, b, t) { return a + (b - a) * t; }

    // インタラクティブな手放しセッション開始
    // 土: phase 'dig'(タップで上限なく掘る・5回以上で「この深さに埋める」が出現) -> 'slam'(深さに応じて落下＆じっくり埋め戻し)
    // 空: phase 'pull'(下に引っ張って紙飛行機へ) -> 'launch'(7秒かけて空の彼方へ飛翔) ※空はそのまま維持
    function startInteractiveRelease(text, spot) {
      stageState = 'interactive';
      document.body.classList.remove('dragging-lock');
      document.body.classList.add('stage-fullscreen');
      const stage = document.getElementById('canvasStage');
      const canvas = document.getElementById('effectCanvas');
      const hud = document.getElementById('swipeHud');
      const guide = document.getElementById('swipeGuideText');
      const fill = document.getElementById('progressFill');
      const buryNowBtn = document.getElementById('buryNowBtn');

      document.getElementById('releaseForm').classList.add('hidden');
      document.getElementById('afterPanel').classList.remove('visible');
      document.getElementById('afterMessage').classList.remove('visible');
      buryNowBtn.classList.remove('visible');
      stage.classList.add('interactive', 'immersed');
      hud.classList.add('visible');
      fill.style.width = '0%';

      const isSky = spot.kind === 'sky';
      guide.textContent = isSky
        ? '下に引っ張って離すと、空の彼方へ弾き飛びます'
        : '土をタップして穴を掘る（5回以上で埋められます・もっと深くもOK）';

      const dpr = window.devicePixelRatio || 1;
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const palette = samplePhotoColors(document.getElementById('stageImg'));
      const avg = palette.reduce(
        (acc, c) => ({ r: acc.r + c.r, g: acc.g + c.g, b: acc.b + c.b }),
        { r: 0, g: 0, b: 0 }
      );
      avg.r = Math.round(avg.r / palette.length);
      avg.g = Math.round(avg.g / palette.length);
      avg.b = Math.round(avg.b / palette.length);

      const charLen = Array.from(text).length;
      const fontSize = charLen > 90 ? 15 : charLen > 45 ? 17 : 19;
      const lineH = Math.round(fontSize * 1.6);
      const fontSpec =
        '500 ' + fontSize + 'px -apple-system, BlinkMacSystemFont, "Hiragino Sans", sans-serif';
      ctx.font = fontSpec;
      const lines = wrapText(ctx, text, Math.min(400, W * 0.74), 7);

      activeSession = {
        spot,
        isSky,
        phase: isSky ? 'pull' : 'dig',
        ctx,
        W,
        H,
        palette,
        avg,
        lines,
        lineH,
        fontSpec,
        digCount: 0,
        digDepthCm: 0,
        digVisualDepth: 0,
        moundClods: [], // 掘るたびに穴のフチに実際に積もっていく盛り土の粒
        coverProgress: 0, // 0 -> 1（自分の手で土を被せて埋め戻す進捗）
        lastDigPulseAt: 0,
        pullX: 0,
        pullY: 0,
        pullStartPos: null,
        dragging: false,
        lastPos: null,
        particles: [],
        windStreaks: [],
        shakePower: 0,
        lastSoundAt: 0,
        autoFinishing: false,
        lastAutoDigAt: 0,
        actionStartAt: 0,
        launchVx: 0,
        launchVy: 0,
        slamDoneSent: false,
      };

      requestAnimationFrame(renderInteractiveFrame);
    }

    function spawnSoilParticles(s, x, y, count, speedScale = 1, burstOut = false) {
      const cx = s.W * 0.5;
      const cy = s.H * 0.6;
      for (let i = 0; i < count; i++) {
        const col = s.palette[Math.floor(Math.random() * s.palette.length)];
        const shade = 0.75 + Math.random() * 0.42;
        const angle = burstOut
          ? Math.atan2(y - cy, x - cx) + (Math.random() - 0.5) * 1.8
          : Math.random() * Math.PI * 2;
        const spd = (1.5 + Math.random() * 4.2) * speedScale;
        s.particles.push({
          x: x + (Math.random() - 0.5) * 28,
          y: y + (Math.random() - 0.5) * 18,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - (1.8 + Math.random() * 2.2) * speedScale,
          gravity: 0.14,
          rx: 1.8 + Math.random() * 3.8,
          ry: 1.4 + Math.random() * 3.0,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.2,
          color:
            'rgb(' +
            Math.min(255, Math.round(col.r * shade)) + ',' +
            Math.min(255, Math.round(col.g * shade)) + ',' +
            Math.min(255, Math.round(col.b * shade)) + ')',
          life: 1,
          decay: 0.015 + Math.random() * 0.014,
        });
      }
      if (s.particles.length > 340) s.particles.splice(0, s.particles.length - 340);
    }

    function notifyServerRelease(spot) {
      setLastReleasedSpotId(spot.id);
      fetch('/api/spots/' + encodeURIComponent(spot.id) + '/release', { method: 'POST' })
        .then((r) => r.json())
        .then((data) => {
          if (typeof data.releaseCount === 'number') {
            spot.releaseCount = data.releaseCount;
            const isMine = getMySpotIds().includes(spot.id);
            const isSky = spot.kind === 'sky';
            document.getElementById('placeSub').textContent = isMine
              ? 'あなたの' + (isSky ? '空' : '土') + 'で、' + spot.releaseCount + 'つの言葉が手放されました'
              : '';
          }
        })
        .catch(() => {});
    }

    function startSlamOrLaunch(s) {
      if (stageState !== 'interactive') return;

      if (s.isSky) {
        stageState = 'finishing';
        s.actionStartAt = performance.now();
        document.getElementById('swipeHud').classList.remove('visible');
        document.getElementById('canvasStage').classList.remove('interactive');
        s.phase = 'launch';
        s.launchVx = -s.pullX * 0.16;
        s.launchVy = -Math.max(11, Math.abs(s.pullY) * 0.22);
        playSubtleTextureSound('sky', 1);
        if (navigator.vibrate) navigator.vibrate(20);
        for (let i = 0; i < 16; i++) {
          s.windStreaks.push({
            x: s.W * 0.5 + (Math.random() - 0.5) * 140,
            y: s.H * 0.55 + (Math.random() - 0.5) * 60,
            len: 28 + Math.random() * 55,
            speed: 7 + Math.random() * 9,
            alpha: 0.25 + Math.random() * 0.35,
          });
        }
        notifyServerRelease(s.spot);
      } else {
        // 土：言葉を穴の底へ落とす -> 着地瞬間に音を鳴らす
        s.phase = 'drop';
        s.actionStartAt = performance.now();
        document.getElementById('buryNowBtn').classList.remove('visible');
        document.getElementById('swipeGuideText').textContent = '言葉を穴へ預けています…';
        document.getElementById('progressFill').style.width = '0%';
      }
    }

    function formatDepth(cm) {
      if (cm >= 100) return (cm / 100).toFixed(1) + 'm';
      return cm + 'cm';
    }

    // 土を1回ザクッと掘る処理（上限なし・掘るたびにフチに盛り土が積もり、穴が深く変化する）
    function performDigTap(s, tapX, tapY) {
      s.digCount += 1;
      s.digDepthCm += 3 + Math.floor(Math.random() * 3);
      s.lastDigPulseAt = performance.now();
      s.shakePower = Math.min(11, 5 + s.digCount * 0.22);

      const cx = s.W * 0.5;
      const pitY = Math.min(s.H - 96, s.H * 0.54);
      const emitX = tapX ?? cx + (Math.random() - 0.5) * 40;
      const emitY = tapY ?? pitY + (Math.random() - 0.5) * 20;
      spawnSoilParticles(s, emitX, emitY, 20 + Math.min(18, s.digCount), 1.1, true);

      // 掘り出した土を穴のフチに「盛り土」として実際に積み上げる（最大220粒）
      const depthScale = Math.min(1.6, 0.5 + s.digCount * 0.06);
      const rx = Math.min(s.W * 0.36, 95 + depthScale * 50);
      const ry = Math.min(s.H * 0.16, 26 + depthScale * 18);
      for (let i = 0; i < 10; i++) {
        if (s.moundClods.length >= 220) break;
        const col = s.palette[Math.floor(Math.random() * s.palette.length)];
        const shade = 0.72 + Math.random() * 0.38;
        const angle = Math.random() * Math.PI * 2;
        const dist = 0.92 + Math.random() * 0.42;
        s.moundClods.push({
          homeX: cx + Math.cos(angle) * rx * dist,
          homeY: pitY + Math.sin(angle) * ry * dist,
          inX: cx + Math.cos(angle) * rx * (Math.random() * 0.65),
          inY: pitY + Math.sin(angle) * ry * (Math.random() * 0.65),
          rx: 2.2 + Math.random() * 4.0,
          ry: 1.6 + Math.random() * 3.0,
          rot: Math.random() * Math.PI,
          color:
            'rgb(' +
            Math.min(255, Math.round(col.r * shade)) + ',' +
            Math.min(255, Math.round(col.g * shade)) + ',' +
            Math.min(255, Math.round(col.b * shade)) + ')',
        });
      }

      playSubtleTextureSound('soil', 0.85);
      if (navigator.vibrate) navigator.vibrate(18);

      const fill = document.getElementById('progressFill');
      const guide = document.getElementById('swipeGuideText');
      const buryNowBtn = document.getElementById('buryNowBtn');

      const minPct = Math.min(100, Math.round((s.digCount / 5) * 100));
      fill.style.width = minPct + '%';

      const depthLabel = formatDepth(s.digDepthCm);
      if (s.digCount < 5) {
        guide.textContent = '掘っています… 深さ ' + depthLabel + '（あと ' + (5 - s.digCount) + ' 回）';
      } else {
        guide.textContent = '深さ ' + depthLabel + '（さらにタップで深く掘れます）';
        buryNowBtn.textContent = 'ここに言葉を入れる（' + depthLabel + '）';
        buryNowBtn.classList.add('visible');
      }
    }

    // 言葉を穴へ落としたあと、自分の手で土を被せて埋め戻すステップ
    function performCoverTap(s, tapX, tapY) {
      const step = Math.max(0.14, 0.26 - Math.min(0.1, s.digCount * 0.005));
      s.coverProgress = Math.min(1, s.coverProgress + step);
      s.shakePower = 3.5;

      const cx = s.W * 0.5;
      const pitY = Math.min(s.H - 96, s.H * 0.54);
      // 外側から穴の中央へ向かって土粒を飛ばす
      for (let i = 0; i < 24; i++) {
        const col = s.palette[Math.floor(Math.random() * s.palette.length)];
        const side = Math.random() < 0.5 ? -1 : 1;
        const startX = (tapX ?? cx) + side * (55 + Math.random() * 65);
        const startY = (tapY ?? pitY) + (Math.random() - 0.5) * 45;
        s.particles.push({
          x: startX,
          y: startY,
          vx: (cx - startX) * (0.06 + Math.random() * 0.05),
          vy: (pitY - startY) * 0.05 - 1.4,
          gravity: 0.12,
          rx: 2 + Math.random() * 3.4,
          ry: 1.6 + Math.random() * 2.6,
          rot: Math.random() * Math.PI,
          vrot: 0.1,
          color: 'rgb(' + col.r + ',' + col.g + ',' + col.b + ')',
          life: 1,
          decay: 0.018,
        });
      }

      playSubtleTextureSound('bury', 0.65);
      if (navigator.vibrate) navigator.vibrate(14);

      const pct = Math.round(s.coverProgress * 100);
      document.getElementById('progressFill').style.width = pct + '%';

      if (s.coverProgress >= 1) {
        s.phase = 'settle';
        s.actionStartAt = performance.now();
        stageState = 'finishing';
        document.getElementById('swipeHud').classList.remove('visible');
        document.getElementById('canvasStage').classList.remove('interactive');
        playSubtleTextureSound('bury', 0.5);
        notifyServerRelease(s.spot);
      }
    }

    function enterAfterPause(isSky, depthCm = 0) {
      stageState = 'after';
      document.getElementById('afterMainText').textContent = isSky
        ? '空の彼方へ放たれました'
        : '深さ ' + formatDepth(depthCm) + ' の土の下へ埋めました';
      document.getElementById('afterMessage').classList.add('visible');
      document.getElementById('afterPanelCaption').textContent = isSky
        ? '言葉は空へ放たれ、ここには残りません。'
        : '言葉は土の奥へ還り、ここには残りません。';

      setTimeout(() => {
        if (stageState !== 'after') return;
        document.getElementById('afterMessage').classList.remove('visible');
        document.getElementById('afterPanel').classList.add('visible');
        document.getElementById('lastSpotBtn').classList.remove('hidden');
      }, 4000);
    }

    function renderInteractiveFrame(now) {
      const s = activeSession;
      if (!s) return;
      const { ctx, W, H, avg, lines, lineH, fontSpec } = s;
      ctx.clearRect(0, 0, W, H);

      // カメラシェイク（prefers-reduced-motion がONのときは揺らさない）
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      ctx.save();
      if (!prefersReducedMotion && s.shakePower > 0.3) {
        const sx = (Math.random() - 0.5) * s.shakePower;
        const sy = (Math.random() - 0.5) * s.shakePower;
        ctx.translate(sx, sy);
        s.shakePower *= 0.86;
      } else {
        s.shakePower = 0;
      }

      // 「自動で進める」モードの進行
      if (s.autoFinishing && stageState === 'interactive') {
        if (!s.isSky && s.phase === 'dig') {
          if (now - s.lastAutoDigAt > 260) {
            s.lastAutoDigAt = now;
            performDigTap(s);
            if (s.digCount >= 6) {
              startSlamOrLaunch(s);
            }
          }
        } else if (!s.isSky && s.phase === 'cover') {
          if (now - s.lastAutoDigAt > 360) {
            s.lastAutoDigAt = now;
            performCoverTap(s);
          }
        } else if (s.isSky && s.phase === 'pull') {
          s.pullY = Math.min(95, s.pullY + 4.5);
          document.getElementById('progressFill').style.width = Math.min(100, Math.round((s.pullY / 72) * 100)) + '%';
          if (s.pullY >= 72) {
            startSlamOrLaunch(s);
          }
        }
      }

      const cx = W * 0.5;

      if (s.isSky) {
        // ====== 空：下に引っ張ると文字が折りたたまれ紙飛行機に → 離すと空の彼方へ飛翔 ======
        // 下部のHUDと重ならないよう、少し上寄りを基準位置にする
        const baseY = H * 0.44;
        const maxPullDist = Math.max(42, Math.min(72, H * 0.24));

        function drawSleekPlane(px, py, angle, scale, alpha, blendToSky = 0) {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(px, py);
          ctx.rotate(angle);
          ctx.scale(scale, scale);

          const wr = Math.round(lerp(255, avg.r, blendToSky * 0.65));
          const wg = Math.round(lerp(255, avg.g, blendToSky * 0.65));
          const wb = Math.round(lerp(255, avg.b, blendToSky * 0.65));
          const sr = Math.round(lerp(185, avg.r, blendToSky * 0.7));
          const sg = Math.round(lerp(195, avg.g, blendToSky * 0.7));
          const sb = Math.round(lerp(210, avg.b, blendToSky * 0.7));

          ctx.shadowColor = 'rgba(0,0,0,' + (0.34 * (1 - blendToSky)).toFixed(3) + ')';
          ctx.shadowBlur = 12;
          ctx.shadowOffsetY = 3;

          // 上の翼
          ctx.beginPath();
          ctx.moveTo(32, 0);
          ctx.lineTo(-24, -15);
          ctx.lineTo(-14, 0);
          ctx.closePath();
          ctx.fillStyle = 'rgba(' + wr + ',' + wg + ',' + wb + ',0.95)';
          ctx.fill();

          // 折り目（影）
          ctx.beginPath();
          ctx.moveTo(32, 0);
          ctx.lineTo(-14, 0);
          ctx.lineTo(-19, 9);
          ctx.closePath();
          ctx.fillStyle = 'rgba(' + sr + ',' + sg + ',' + sb + ',0.9)';
          ctx.fill();

          // 下の翼
          ctx.beginPath();
          ctx.moveTo(32, 0);
          ctx.lineTo(-19, 9);
          ctx.lineTo(-24, 15);
          ctx.closePath();
          ctx.fillStyle = 'rgba(' + wr + ',' + wg + ',' + wb + ',0.85)';
          ctx.fill();

          ctx.restore();
        }

        if (s.phase === 'pull') {
          const pullRatio = Math.min(1, Math.max(0, s.pullY) / maxPullDist);
          const drawX = cx + s.pullX * 0.35;
          const drawY = Math.min(H - 88, baseY + Math.max(-8, s.pullY * 0.45));
          const aimAngle = Math.atan2(-(120 + pullRatio * 80), -s.pullX * 1.25);

          // 放つ方向を示す淡い風のガイドライン
          if (pullRatio > 0.08) {
            ctx.save();
            ctx.setLineDash([4, 6]);
            ctx.beginPath();
            ctx.moveTo(drawX, drawY - 12);
            ctx.lineTo(cx - s.pullX * 1.2, Math.max(16, baseY - 100 - pullRatio * 70));
            ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.3 + pullRatio * 0.5).toFixed(2) + ')';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.restore();
          }

          // 引っ張るにつれて文字が折りたたまれて細くなり、紙飛行機へ姿を変える
          const textAlpha = Math.max(0, 1 - pullRatio * 1.35);
          if (textAlpha > 0.02) {
            ctx.save();
            ctx.globalAlpha = textAlpha;
            ctx.translate(drawX, drawY);
            ctx.scale(1 - pullRatio * 0.4, 1 - pullRatio * 0.65);
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = 'rgba(0,0,0,0.65)';
            ctx.shadowBlur = 12;
            ctx.font = fontSpec;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const startY = -((lines.length - 1) * lineH) / 2;
            lines.forEach((line, idx) => ctx.fillText(line, 0, startY + idx * lineH));
            ctx.restore();
          }

          if (pullRatio > 0.18) {
            const planeAlpha = Math.min(1, (pullRatio - 0.18) / 0.5);
            const planeScale = 0.65 + pullRatio * 0.5;
            drawSleekPlane(drawX, drawY, aimAngle, planeScale, planeAlpha, 0);
          }
        } else if (s.phase === 'launch') {
          const elapsed = now - s.actionStartAt;
          const totalMs = 7000;
          const rawT = Math.min(1, elapsed / totalMs);
          // 最初はすっと飛び出し、中盤は風に乗って優雅に漂い、遠く小さく空へ溶ける
          const easeOut = 1 - Math.pow(1 - rawT, 2.2);

          // 3次ベジェ曲線＋途中でわずかに風で揺らぐS字の軌道
          const startX = cx + s.pullX * 0.35;
          const startY = Math.min(H - 88, baseY + s.pullY * 0.45);
          const dirX = s.launchVx * 20;
          const p0 = { x: startX, y: startY };
          const p1 = { x: startX + dirX * 0.5 - 45, y: startY - H * 0.36 };
          const p2 = { x: startX + dirX * 1.15 + 65, y: H * 0.24 };
          const p3 = { x: Math.max(W * 0.14, Math.min(W * 0.86, startX + dirX * 1.35 + 80)), y: H * 0.06 };

          function evalCurve(t) {
            const u = 1 - t;
            const waveX = Math.sin(t * Math.PI * 2.2) * 14 * (1 - t);
            const waveY = Math.sin(t * Math.PI * 3.0) * 6 * (1 - t);
            return {
              x: u*u*u*p0.x + 3*u*u*t*p1.x + 3*u*t*t*p2.x + t*t*t*p3.x + waveX,
              y: u*u*u*p0.y + 3*u*u*t*p1.y + 3*u*t*t*p2.y + t*t*t*p3.y + waveY,
            };
          }

          const pos = evalCurve(easeOut);
          const nextPos = evalCurve(Math.min(1, easeOut + 0.012));
          const angle = Math.atan2(nextPos.y - pos.y, nextPos.x - pos.x);

          if (!s.planeTrail) s.planeTrail = [];
          s.planeTrail.push({ x: pos.x, y: pos.y });
          if (s.planeTrail.length > 68) s.planeTrail.shift();

          // 長く淡い風跡（飛行機雲のようにゆっくり消えていく）
          for (let i = 1; i < s.planeTrail.length; i++) {
            const a = s.planeTrail[i - 1];
            const b = s.planeTrail[i];
            const r = i / s.planeTrail.length;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = 'rgba(255,255,255,' + (r * 0.42 * (1 - rawT * 0.7)).toFixed(3) + ')';
            ctx.lineWidth = Math.max(0.5, r * 2.1 * (1 - easeOut * 0.7));
            ctx.stroke();
          }

          // 奥行き：7秒かけて豆粒ほど小さく、空の色に溶けていく
          const scale = Math.max(0.08, 1.18 * Math.pow(1 - easeOut, 1.55));
          const alpha = rawT > 0.78 ? Math.max(0, (1 - rawT) / 0.22) : 1;
          drawSleekPlane(pos.x, pos.y, angle, scale, alpha, rawT);

          if (rawT >= 1) {
            ctx.restore();
            ctx.clearRect(0, 0, W, H);
            enterAfterPause(true);
            return;
          }
        }
      } else {
        // ====== 土：①タップで上限なく深く掘る(地層＆盛り土が増える・文字はまだ隠す) -> ②穴へ落ちる -> ③自分でタップして土を被せて閉じる ======
        const pitY = Math.min(H - 96, H * 0.54);
        // 掘るほど 0 -> 2.4 まで段階的に伸び続ける（5回で頭打ちにしない）
        const targetDepth = Math.min(2.4, s.digCount * 0.14);
        s.digVisualDepth = lerp(s.digVisualDepth, targetDepth, 0.14);

        const pitRx = Math.min(W * 0.42, 85 + s.digVisualDepth * 48);
        const pitRy = Math.min(H * 0.21, 24 + s.digVisualDepth * 22);

        // 埋め戻し進捗に応じて穴が閉じていく
        let coverRatio = s.coverProgress;
        let settleT = 0;
        if (s.phase === 'settle') {
          settleT = Math.min(1, (now - s.actionStartAt) / 2200);
          coverRatio = 1;
        }
        const pitOpen = Math.max(0, Math.min(1, s.digVisualDepth * 0.9) * (1 - coverRatio * 0.85) * (1 - settleT));

        // 写真に馴染む落ち着いた文字色（真っ白に浮かせない）
        const softTextR = Math.round(lerp(236, avg.r, 0.24));
        const softTextG = Math.round(lerp(230, avg.g, 0.24));
        const softTextB = Math.round(lerp(222, avg.b, 0.24));

        // 1. 掘られた穴を描画（深く掘るほど内側に暗い地層リングが増えて奥行きが出る）
        if (pitOpen > 0.02) {
          const rx = pitRx * (0.28 + 0.72 * pitOpen);
          const ry = pitRy * (0.28 + 0.72 * pitOpen);

          // 穴の外側の柔らかい影
          const rimGrad = ctx.createRadialGradient(cx, pitY, rx * 0.68, cx, pitY, rx * 1.32);
          rimGrad.addColorStop(0, 'rgba(' + avg.r + ',' + avg.g + ',' + avg.b + ',' + (0.48 * pitOpen).toFixed(3) + ')');
          rimGrad.addColorStop(1, 'rgba(' + avg.r + ',' + avg.g + ',' + avg.b + ',0)');
          ctx.fillStyle = rimGrad;
          ctx.beginPath();
          ctx.ellipse(cx, pitY, rx * 1.35, ry * 1.38, 0, 0, Math.PI * 2);
          ctx.fill();

          // 穴の本体（基本の窪み）
          const holeGrad = ctx.createRadialGradient(cx, pitY - ry * 0.1, 2, cx, pitY, rx);
          holeGrad.addColorStop(0, 'rgba(' + Math.round(avg.r * 0.06) + ',' + Math.round(avg.g * 0.05) + ',' + Math.round(avg.b * 0.04) + ',' + (0.94 * pitOpen).toFixed(3) + ')');
          holeGrad.addColorStop(0.65, 'rgba(' + Math.round(avg.r * 0.24) + ',' + Math.round(avg.g * 0.21) + ',' + Math.round(avg.b * 0.18) + ',' + (0.78 * pitOpen).toFixed(3) + ')');
          holeGrad.addColorStop(1, 'rgba(' + avg.r + ',' + avg.g + ',' + avg.b + ',0)');
          ctx.fillStyle = holeGrad;
          ctx.beginPath();
          ctx.ellipse(cx, pitY, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          // 深く掘るほど増える「奥の段差（地層リング）」
          const layers = Math.min(5, Math.floor(s.digCount / 4));
          for (let l = 1; l <= layers; l++) {
            const lr = Math.max(0.18, 1 - l * 0.18);
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(cx, pitY + l * 3, rx * lr, ry * lr, 0, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(10, 7, 5, ' + (0.22 * pitOpen).toFixed(3) + ')';
            ctx.fill();
            ctx.restore();
          }

          // タップ直後の衝撃リング
          const pulseElapsed = now - s.lastDigPulseAt;
          if (pulseElapsed < 340 && s.phase === 'dig') {
            const pt = pulseElapsed / 340;
            ctx.save();
            ctx.strokeStyle = 'rgba(' + Math.min(255, avg.r + 65) + ',' + Math.min(255, avg.g + 55) + ',' + Math.min(255, avg.b + 45) + ',' + ((1 - pt) * 0.45).toFixed(3) + ')';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(cx, pitY, rx * (0.72 + pt * 0.48), ry * (0.72 + pt * 0.48), 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }

        // 2. 掘り出してフチに積もった盛り土（埋め戻すときは穴の中央へ戻っていく）
        if (s.moundClods.length > 0 && settleT < 1) {
          const moundAlpha = (1 - settleT) * 0.88;
          s.moundClods.forEach((c) => {
            const mx = lerp(c.homeX, c.inX, coverRatio);
            const my = lerp(c.homeY, c.inY, coverRatio);
            ctx.save();
            ctx.globalAlpha = moundAlpha;
            ctx.translate(mx, my);
            ctx.rotate(c.rot);
            ctx.fillStyle = c.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, c.rx, c.ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });
        }

        // 3. 言葉の描画（掘っている間は出さず、穴へ落とすフェーズから自然に登場）
        if (s.phase === 'drop') {
          const elapsed = now - s.actionStartAt;
          const fallMs = Math.min(950, 480 + s.digCount * 18);
          const dropT = Math.min(1, elapsed / fallMs);
          const easeIn = dropT * dropT;
          const y = lerp(H * 0.14, pitY + 4, easeIn);
          const endScale = Math.max(0.45, 0.78 - s.digCount * 0.012);
          const scale = lerp(0.95, endScale, easeIn);

          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, W, pitY + pitRy * 0.78);
          ctx.clip();
          ctx.globalAlpha = Math.min(0.88, dropT * 2.2);
          ctx.translate(cx, y);
          ctx.scale(scale, scale);
          ctx.fillStyle = 'rgb(' + softTextR + ',' + softTextG + ',' + softTextB + ')';
          ctx.shadowColor = 'rgba(0,0,0,0.4)';
          ctx.shadowBlur = 8;
          ctx.font = fontSpec;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const startY = -((lines.length - 1) * lineH) / 2;
          lines.forEach((line, idx) => ctx.fillText(line, 0, startY + idx * lineH));
          ctx.restore();

          if (elapsed >= fallMs && !s.slamDoneSent) {
            s.slamDoneSent = true;
            s.shakePower = Math.min(12, 8 + s.digCount * 0.18);
            spawnSoilParticles(s, cx, pitY, 55, 1.1, true);
            playSubtleTextureSound('slam', 0.85);
            if (navigator.vibrate) navigator.vibrate([20, 30, 35]);
          }

          // 穴の底に落ち着いたら「自分で土を被せる」フェーズへ移行
          if (elapsed >= fallMs + 650) {
            s.phase = 'cover';
            document.getElementById('swipeGuideText').textContent = '土をタップして言葉を埋め戻す';
            document.getElementById('progressFill').style.width = '0%';
          }
        } else if (s.phase === 'cover') {
          // 穴の底にある言葉が、土を被せるたびに土色へ沈んで隠れていく
          const alpha = Math.max(0, 0.85 * (1 - coverRatio * 1.1));
          if (alpha > 0.02) {
            const endScale = Math.max(0.45, 0.78 - s.digCount * 0.012);
            const tr = Math.round(lerp(softTextR, avg.r * 0.55, coverRatio));
            const tg = Math.round(lerp(softTextG, avg.g * 0.55, coverRatio));
            const tb = Math.round(lerp(softTextB, avg.b * 0.55, coverRatio));

            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, W, pitY + pitRy * 0.78);
            ctx.clip();
            ctx.globalAlpha = alpha;
            if (coverRatio > 0.1) ctx.filter = 'blur(' + (coverRatio * 3.2).toFixed(1) + 'px)';
            ctx.translate(cx, pitY + 4 + coverRatio * 10);
            ctx.scale(endScale, endScale);
            ctx.fillStyle = 'rgb(' + tr + ',' + tg + ',' + tb + ')';
            ctx.font = fontSpec;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const startY = -((lines.length - 1) * lineH) / 2;
            lines.forEach((line, idx) => ctx.fillText(line, 0, startY + idx * lineH));
            ctx.restore();
          }
        } else if (s.phase === 'settle') {
          if (settleT >= 1) {
            ctx.restore();
            ctx.clearRect(0, 0, W, H);
            enterAfterPause(false, s.digDepthCm);
            return;
          }
        }

        // 3. 土粒パーティクルの物理更新
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const pt = s.particles[i];
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.vy += pt.gravity;
          pt.vx *= 0.98;
          pt.rot += pt.vrot;
          pt.life -= pt.decay;
          if (pt.life <= 0) {
            s.particles.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = Math.min(1, pt.life * 1.4) * 0.92;
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.rx, pt.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 初見でも操作が分かる控えめな動きのヒント（まだ触っていないときだけ表示）
      if (stageState === 'interactive' && !s.dragging && !s.autoFinishing) {
        const pulse = (now % 1600) / 1600;
        const hintAlpha = Math.sin(pulse * Math.PI) * 0.72;
        ctx.save();
        ctx.globalAlpha = hintAlpha;
        ctx.strokeStyle = '#ffffff';
        ctx.fillStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        if (!s.isSky && s.phase === 'dig' && s.digCount === 0) {
          // タップして掘る波紋のヒント
          const hy = Math.min(H - 96, H * 0.56);
          ctx.beginPath();
          ctx.arc(cx, hy, 8 + pulse * 18, 0, Math.PI * 2);
          ctx.stroke();
        } else if (s.isSky && s.phase === 'pull' && Math.abs(s.pullY) < 4) {
          // 下へ引っ張る動きのヒント
          const baseHintY = H * 0.44 + 28;
          const hy = baseHintY + pulse * 36;
          ctx.beginPath();
          ctx.moveTo(cx, baseHintY);
          ctx.lineTo(cx, hy);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, hy, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore();
      requestAnimationFrame(renderInteractiveFrame);
    }

    // ポインター（スマホの指＆PCマウス両対応）
    const canvasStageEl = document.getElementById('canvasStage');
    function getStagePoint(e) {
      const rect = canvasStageEl.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    canvasStageEl.addEventListener('pointerdown', (e) => {
      if (stageState !== 'interactive' || !activeSession) return;
      if (e.target.closest('button')) return;
      e.preventDefault();
      const s = activeSession;
      const pt = getStagePoint(e);

      if (!s.isSky && s.phase === 'dig') {
        performDigTap(s, pt.x, pt.y);
        return;
      }
      if (!s.isSky && s.phase === 'cover') {
        performCoverTap(s, pt.x, pt.y);
        return;
      }

      document.body.classList.add('dragging-lock');
      s.dragging = true;
      s.lastPos = pt;
      s.pullStartPos = pt;
      try {
        canvasStageEl.setPointerCapture(e.pointerId);
      } catch {}
    });

    canvasStageEl.addEventListener('pointermove', (e) => {
      if (stageState !== 'interactive' || !activeSession || !activeSession.dragging) return;
      const s = activeSession;
      const pos = getStagePoint(e);
      s.lastPos = pos;

      if (s.isSky && s.phase === 'pull') {
        const maxPull = Math.max(42, Math.min(72, s.H * 0.24));
        const start = s.pullStartPos || pos;
        s.pullX = Math.max(-100, Math.min(100, pos.x - start.x));
        s.pullY = Math.max(-100, Math.min(110, pos.y - start.y));
        const power = Math.min(1, Math.max(0, s.pullY) / maxPull);
        document.getElementById('progressFill').style.width = Math.round(power * 100) + '%';
      }
    });

    function finishPointerDrag() {
      document.body.classList.remove('dragging-lock');
      if (!activeSession || stageState !== 'interactive') return;
      const s = activeSession;
      if (!s.dragging) return;
      s.dragging = false;

      if (s.isSky && s.phase === 'pull') {
        const threshold = Math.max(26, Math.min(44, s.H * 0.14));
        if (s.pullY >= threshold) {
          startSlamOrLaunch(s);
        } else {
          s.pullX = 0;
          s.pullY = 0;
          document.getElementById('progressFill').style.width = '0%';
        }
      }
    }

    canvasStageEl.addEventListener('pointerup', finishPointerDrag);
    canvasStageEl.addEventListener('pointercancel', finishPointerDrag);

    document.getElementById('buryNowBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      if (activeSession && stageState === 'interactive' && !activeSession.isSky && activeSession.digCount >= 5) {
        startSlamOrLaunch(activeSession);
      }
    });

    document.getElementById('autoFinishBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      if (activeSession && stageState === 'interactive') {
        activeSession.autoFinishing = true;
      }
    });

    function pickRandomIndex(list, excludeIndex = -1) {
      if (list.length <= 1) return 0;
      let next = excludeIndex;
      while (next === excludeIndex) {
        next = Math.floor(Math.random() * list.length);
      }
      return next;
    }

    async function fetchSpots({ pickRandom = false } = {}) {
      const res = await fetch('/api/spots');
      const data = await res.json();
      allSpots = data.spots || [];
      if (pickRandom) {
        currentIndex = pickRandomIndex(getFilteredSpots());
      }
      renderStage();
    }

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
            canvas.width = w; canvas.height = h;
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

    // 初回案内
    if (!localStorage.getItem(KEY_INTRO_SEEN)) {
      document.getElementById('introBanner').classList.add('visible');
    }
    document.getElementById('closeIntroBtn').addEventListener('click', () => {
      localStorage.setItem(KEY_INTRO_SEEN, '1');
      document.getElementById('introBanner').classList.remove('visible');
    });

    // 音トグル（自動再生なし・任意ON）
    const soundBtn = document.getElementById('soundToggleBtn');
    soundBtn.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      soundBtn.textContent = soundEnabled ? '音 ON' : '音 OFF';
      soundBtn.classList.toggle('active', soundEnabled);
      soundBtn.setAttribute('aria-pressed', String(soundEnabled));
      if (soundEnabled) playConfirmChime();
    });

    // フィルター・場所移動（タブ切替や「別の場所へ」は毎回ランダムに別の場所と出会う）
    document.querySelectorAll('#kindFilters .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        filterKind = chip.dataset.kind;
        currentIndex = pickRandomIndex(getFilteredSpots());
        document.querySelectorAll('#kindFilters .chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        renderStage();
      });
    });

    function moveNextSpot() {
      const list = getFilteredSpots();
      if (!list.length) return;
      currentIndex = pickRandomIndex(list, currentIndex % list.length);
      renderStage();
    }

    document.getElementById('nextSpotBtn').addEventListener('click', moveNextSpot);
    document.getElementById('toggleStripBtn').addEventListener('click', () => {
      const strip = document.getElementById('spotStrip');
      strip.classList.toggle('open');
      renderStrip();
    });
    document.getElementById('afterNextSpotBtn').addEventListener('click', moveNextSpot);
    document.getElementById('afterWriteAgainBtn').addEventListener('click', resetToIdle);

    document.getElementById('lastSpotBtn').addEventListener('click', () => {
      const lastId = getLastReleasedSpotId();
      if (!lastId) return;
      filterKind = 'all';
      document.querySelectorAll('#kindFilters .chip').forEach((c) =>
        c.classList.toggle('active', c.dataset.kind === 'all')
      );
      const idx = allSpots.findIndex((s) => s.id === lastId);
      if (idx >= 0) {
        currentIndex = idx;
        renderStage();
      }
    });

    document.getElementById('worryInput').addEventListener('input', (e) => {
      document.getElementById('charCount').textContent = e.target.value.length + ' / 250';
    });

    document.getElementById('releaseForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (stageState !== 'idle') return;
      const spot = getCurrentSpot();
      const input = document.getElementById('worryInput');
      const text = input.value.trim();
      if (!spot || !text) return;

      input.value = '';
      document.getElementById('charCount').textContent = '0 / 250';
      startInteractiveRelease(text, spot);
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

    // 自分が投稿した場所モーダル
    function renderMySpotsModal() {
      const listEl = document.getElementById('mySpotsList');
      listEl.innerHTML = '';
      const myIds = getMySpotIds();
      const mine = allSpots.filter((s) => myIds.includes(s.id));

      if (!mine.length) {
        listEl.textContent = 'まだこの端末から投稿した写真がありません。';
        return;
      }

      mine.forEach((spot) => {
        const row = document.createElement('div');
        row.className = 'my-spot-row';
        const img = document.createElement('img');
        img.src = spot.imageUrl;
        img.alt = spot.area;

        const info = document.createElement('div');
        info.className = 'my-spot-info';
        const title = document.createElement('div');
        const isSky = spot.kind === 'sky';
        const prefix = spot.sceneTag ? spot.area + '・' + spot.sceneTag + 'の' : spot.area + 'の';
        title.textContent = prefix + (isSky ? '空' : '土') + '（' + spot.fuzzyTime + '）';

        const count = document.createElement('div');
        count.className = 'my-spot-count';
        count.textContent =
          spot.releaseCount > 0
            ? 'ここで ' + spot.releaseCount + ' つの言葉が静かに手放されました'
            : 'まだ誰も手放していません（ここで自分でも使えます）';

        info.appendChild(title);
        info.appendChild(count);
        row.appendChild(img);
        row.appendChild(info);

        row.addEventListener('click', () => {
          document.getElementById('mySpotsModal').classList.remove('open');
          filterKind = 'all';
          document.querySelectorAll('#kindFilters .chip').forEach((c) =>
            c.classList.toggle('active', c.dataset.kind === 'all')
          );
          const idx = allSpots.findIndex((s) => s.id === spot.id);
          if (idx >= 0) {
            currentIndex = idx;
            renderStage();
          }
        });
        listEl.appendChild(row);
      });
    }

    document.getElementById('openMySpotsBtn').addEventListener('click', () => {
      renderMySpotsModal();
      document.getElementById('mySpotsModal').classList.add('open');
    });
    document.getElementById('closeMySpotsBtn').addEventListener('click', () => {
      document.getElementById('mySpotsModal').classList.remove('open');
    });

    // 投稿モーダル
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
        document.getElementById('darkWarn').classList.toggle('visible', Boolean(data.tooDark));
      } catch {
        alert('画像の読み込みに失敗しました。');
      }
    });

    document.getElementById('uploadForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!uploadImageDataUrl) return;
      const btn = document.getElementById('uploadSubmitBtn');
      btn.disabled = true;
      btn.textContent = '投稿中...';
      try {
        const res = await fetch('/api/spots', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageUrl: uploadImageDataUrl,
            kind: uploadKind,
            area: document.getElementById('areaSelect').value,
            sceneTag: document.getElementById('sceneTagSelect').value,
            rgb: uploadDetectedRgb,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || '投稿に失敗しました。');
          return;
        }
        if (data.spot?.id) addMySpotId(data.spot.id);
        document.getElementById('uploadForm').reset();
        document.getElementById('previewImg').classList.remove('visible');
        document.getElementById('detectStatus').textContent = '';
        document.getElementById('darkWarn').classList.remove('visible');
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
        btn.textContent = 'この写真を投稿する';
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

    fetchSpots({ pickRandom: true });
  </script>
</body>
</html>`;
}
