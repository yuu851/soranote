import {
  AREA_GROUPS,
  OVERSEAS_AREAS,
  REPORT_REASONS,
  SCENE_TAGS,
  SKY_KINDS,
  TAKEN_BUCKETS,
} from '../types.js';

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
  const takenBucketOptionsHtml = TAKEN_BUCKETS.map((b) =>
    b === ''
      ? `<option value="">指定しない（投稿した今の時間帯）</option>`
      : `<option value="${b}">${b}</option>`
  ).join('');
  const skyFilterChipsHtml = [
    `<button class="chip active" data-kind="all">すべて</button>`,
    ...SKY_KINDS.map(
      (k) => `<button class="chip" data-kind="${k.id}">${k.label}</button>`
    ),
  ].join('');
  const uploadKindButtonsHtml = SKY_KINDS.map(
    (k) =>
      `<button type="button" class="kind-btn" data-upload-kind="${k.id}">${k.label}</button>`
  ).join('');
  const skyLabelsJson = JSON.stringify(
    Object.fromEntries(SKY_KINDS.map((k) => [k.id, k.label]))
  );
  const overseasAreasJson = JSON.stringify(OVERSEAS_AREAS);
  const reportReasonsJson = JSON.stringify(REPORT_REASONS);

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sora Note</title>
  <style>
    :root {
      --bg: #ffffff;
      --subtle: #fafafa;
      --text: #171717;
      --muted: #737373;
      --border: #e5e5e5;
      --accent: #171717;
      --accent-hover: #2f2f2f;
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
      font-size: 1.06rem;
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
    .primary-btn {
      background: var(--accent);
      color: #ffffff;
      border: 1px solid var(--accent);
      padding: 8px 16px;
      border-radius: 4px;
      font-size: 0.82rem;
      letter-spacing: 0.02em;
      cursor: pointer;
      transition: background 0.18s ease, border-color 0.18s ease;
    }
    .primary-btn:hover { background: var(--accent-hover); border-color: var(--accent-hover); }
    .primary-btn:disabled { opacity: 0.45; cursor: not-allowed; }

    .ghost-btn {
      background: transparent;
      color: var(--text);
      border: 1px solid var(--border);
      padding: 7px 12px;
      border-radius: 4px;
      font-size: 0.78rem;
      cursor: pointer;
    }
    .ghost-btn:hover { background: var(--subtle); border-color: #a3a3a3; }
    .ghost-btn.active {
      border-color: var(--accent);
      color: var(--accent);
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
      gap: 14px;
      flex-wrap: wrap;
      align-items: center;
    }
    .chip {
      border: none;
      border-bottom: 1.5px solid transparent;
      background: transparent;
      color: var(--muted);
      padding: 4px 2px;
      border-radius: 0;
      font-size: 0.82rem;
      cursor: pointer;
      transition: color 0.16s ease, border-color 0.16s ease;
    }
    .chip:hover { color: var(--text); }
    .chip.active {
      border-bottom-color: var(--accent);
      color: var(--text);
      font-weight: 600;
    }

    /* メイン領域（外枠カードを外し、写真と演出を主役にする） */
    .stage-card {
      border: none;
      border-radius: 0;
      overflow: visible;
      background: transparent;
    }
    .place-bar {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      padding: 8px 0 10px;
      border-bottom: none;
      font-size: 0.8rem;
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
      color: #8c8c8c;
    }

    /* 空のステージ（ショート動画風の縦長 9:16 フレーム） */
    .canvas-stage {
      position: relative;
      width: min(360px, calc(58dvh * 9 / 16), 100%);
      height: auto;
      margin: 0 auto;
      aspect-ratio: 9 / 16;
      background: #ececec;
      overflow: hidden;
      user-select: none;
      -webkit-user-select: none;
    }
    /* PCでは左に大きめの縦長9:16の空・右に場所情報と入力欄の2カラム配置 */
    @media (min-width: 720px) {
      .stage-card {
        display: grid;
        grid-template-columns: auto minmax(260px, 1fr);
        grid-template-rows: 1fr auto auto 1fr;
        column-gap: 40px;
        max-width: 820px;
        margin: 8px auto 0;
        align-items: stretch;
      }
      .canvas-stage {
        grid-column: 1;
        grid-row: 1 / 5;
        height: min(72vh, 620px);
        width: calc(min(72vh, 620px) * 9 / 16);
        max-width: 380px;
        margin: 0;
      }
      .stage-card .place-bar {
        grid-column: 2;
        grid-row: 2;
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
        padding: 0 0 14px;
      }
      .stage-card .release-box {
        grid-column: 2;
        grid-row: 3;
        border-top: none;
        padding: 0;
      }
      .stage-card .release-row {
        flex-direction: column;
        align-items: stretch;
      }
      .stage-card .release-row textarea {
        min-height: 96px;
      }
      body.stage-active .stage-card {
        grid-template-columns: 1fr;
        grid-template-rows: auto;
        justify-items: center;
      }
      body.stage-active .place-bar,
      body.stage-active .release-box {
        display: none;
      }
      body.stage-active .canvas-stage {
        grid-column: 1;
        grid-row: 1;
        height: min(78vh, 680px);
        width: calc(min(78vh, 680px) * 9 / 16);
        max-width: min(420px, 100%);
      }
    }
    .canvas-stage.interactive {
      cursor: grab;
      touch-action: none;
    }
    .canvas-stage.interactive:active {
      cursor: grabbing;
    }
    .stage-photo {
      position: relative;
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      pointer-events: none;
      -webkit-user-drag: none;
      z-index: 1;
      opacity: 0;
      transition: opacity 0.14s ease;
    }
    .stage-photo.loaded { opacity: 1; }
    .stage-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        180deg,
        rgba(0, 0, 0, 0.36) 0%,
        rgba(0, 0, 0, 0) 30%,
        rgba(0, 0, 0, 0) 58%,
        rgba(0, 0, 0, 0.54) 100%
      );
      pointer-events: none;
      z-index: 2;
    }

    .stage-top {
      position: absolute;
      top: 12px;
      left: 14px;
      right: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      z-index: 16;
    }
    .stage-top-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .pill {
      background: none;
      color: rgba(255, 255, 255, 0.96);
      padding: 2px 0;
      font-size: 0.76rem;
      letter-spacing: 0.08em;
      text-shadow: 0 1px 8px rgba(0, 0, 0, 0.72);
    }
    .cancel-stage-btn {
      display: none;
      background: rgba(0, 0, 0, 0.34);
      backdrop-filter: blur(6px);
      border: none;
      color: #ffffff;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      font-size: 1.05rem;
      line-height: 1;
      cursor: pointer;
    }
    .cancel-stage-btn.visible { display: inline-flex; align-items: center; justify-content: center; }

    /* 控えめな三点リーダーメニュー */
    .menu-wrap { position: relative; }
    .more-btn {
      background: rgba(0, 0, 0, 0.3);
      backdrop-filter: blur(6px);
      border: none;
      color: rgba(255, 255, 255, 0.88);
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
      min-width: 148px;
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
    .contrail-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 3;
    }
    .effect-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 10;
    }

    /* スワイプ操作ガイド */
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
      text-align: center;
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
    .auto-finish-btn {
      background: rgba(0, 0, 0, 0.35);
      backdrop-filter: blur(4px);
      color: rgba(255, 255, 255, 0.9);
      border: 1px solid rgba(255, 255, 255, 0.34);
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 0.72rem;
      cursor: pointer;
    }

    /* 完了後の静かな余韻オーバーレイ */
    .stage-meta-mini {
      position: absolute;
      left: 14px;
      bottom: 12px;
      display: none;
      color: rgba(255, 255, 255, 0.88);
      font-size: 0.72rem;
      letter-spacing: 0.03em;
      text-shadow: 0 1px 6px rgba(0, 0, 0, 0.55);
      pointer-events: none;
      z-index: 14;
      max-width: calc(100% - 28px);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .after-message {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      background: rgba(0, 0, 0, 0.36);
      color: #ffffff;
      text-align: center;
      padding: 24px;
      text-shadow: 0 2px 10px rgba(0, 0, 0, 0.65);
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.45s ease;
      pointer-events: none;
      z-index: 12;
    }
    .after-message.visible {
      opacity: 1;
      visibility: visible;
    }
    .after-main { font-size: 1.08rem; font-weight: 500; letter-spacing: 0.08em; }
    .after-breath { font-size: 0.86rem; opacity: 0.94; letter-spacing: 0.06em; }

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
    .release-error {
      display: none;
      font-size: 0.78rem;
      color: var(--danger);
    }
    .release-error.visible { display: block; }
    .file-picker {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .file-input-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .file-name {
      font-size: 0.78rem;
      color: var(--muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      max-width: 240px;
    }

    /* 完了後の余韻と次アクション（写真の中央オーバーレイにまとめて視線を迷わせない） */
    .after-panel {
      display: none;
      margin-top: 14px;
      text-align: center;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      pointer-events: auto;
    }
    .after-panel.visible { display: flex; }
    .after-panel p {
      margin: 0;
      font-size: 0.78rem;
      color: rgba(255, 255, 255, 0.9);
      text-shadow: 0 1px 6px rgba(0, 0, 0, 0.55);
    }
    .after-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      justify-content: center;
    }
    .after-panel .primary-btn {
      background: #ffffff;
      color: #111111;
      border-color: #ffffff;
    }
    .after-panel .primary-btn:hover { background: #f2f2f2; }
    .after-panel .ghost-btn {
      background: rgba(255, 255, 255, 0.16);
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.45);
    }
    .after-panel .ghost-btn:hover { background: rgba(255, 255, 255, 0.26); }

    /* スマホ表示（通常時は縦長表示・手放す操作時は 9:16 フルスクリーン） */
    @media (max-width: 600px) {
      header { padding: 14px 16px 10px; }
      main { padding: 12px 16px 40px; }
      .canvas-stage {
        width: min(340px, calc(58dvh * 9 / 16), 100%);
        height: auto;
        aspect-ratio: 9 / 16;
        margin: 0 auto;
      }
      .release-row { flex-direction: column; align-items: stretch; }
      .release-box { padding: 12px 14px; }

      body.stage-active { overflow: hidden; }
      body.stage-active header,
      body.stage-active .place-bar,
      body.stage-active .toolbar,
      body.stage-active .intro-banner,
      body.stage-active .strip-toggle-wrap,
      body.stage-active .spot-strip {
        display: none;
      }
      body.stage-active .canvas-stage {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100dvh;
        max-width: none;
        min-height: 0;
        max-height: none;
        aspect-ratio: auto;
        z-index: 90;
      }
      body.stage-active .stage-top {
        top: max(16px, env(safe-area-inset-top));
        left: 16px;
        right: 16px;
      }
      body.stage-active .stage-meta-mini {
        display: block;
        bottom: max(16px, env(safe-area-inset-bottom));
      }
      body.stage-active .swipe-hud {
        bottom: calc(max(16px, env(safe-area-inset-bottom)) + 30px);
        gap: 10px;
      }
      body.stage-active .swipe-guide-text { font-size: 0.84rem; }
    }

    /* 他の空サムネイル一覧（初期状態は閉じる） */
    .strip-toggle-wrap {
      margin-top: 20px;
      display: flex;
      justify-content: center;
    }
    .strip-toggle-btn {
      background: transparent;
      border: none;
      border-bottom: 1px solid var(--border);
      color: var(--muted);
      padding: 6px 4px;
      border-radius: 0;
      font-size: 0.78rem;
      cursor: pointer;
    }
    .strip-toggle-btn:hover { color: var(--text); border-bottom-color: var(--accent); }
    .spot-strip {
      margin-top: 14px;
      display: none;
      grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
      gap: 10px;
    }
    .spot-strip.open { display: grid; }
    .spot-thumb {
      position: relative;
      border: 1px solid var(--border);
      border-radius: 4px;
      overflow: hidden;
      padding: 0;
      background: #f5f5f5;
      cursor: pointer;
      aspect-ratio: 9 / 16;
    }
    .spot-thumb.active { border: 2px solid var(--accent); }
    .spot-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .spot-thumb-badge {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      padding: 20px 6px 6px;
      background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.62) 100%);
      color: #fff;
      font-size: 0.65rem;
      line-height: 1.32;
      text-align: left;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.6);
    }
    .spot-thumb-badge span {
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* 自分が投稿した空の一覧 */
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
      width: 48px;
      height: 84px;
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
    select,
    .modal input[type="text"] {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid var(--border);
      border-radius: 8px;
      font-size: 0.88rem;
      background: #fff;
      color: var(--text);
      font-family: inherit;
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
      width: 150px;
      aspect-ratio: 9 / 16;
      object-fit: cover;
      border-radius: 8px;
      border: 1px solid var(--border);
      margin: 10px auto 0;
      display: none;
    }
    .preview-img.visible { display: block; }
    .hidden { display: none !important; }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        transition-duration: 0.01ms !important;
        animation-duration: 0.01ms !important;
      }
    }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <h1>Sora Note</h1>
      <p class="brand-sub">誰かの空に、紙飛行機で言葉を手放す場所</p>
    </div>
    <div class="header-actions">
      <button type="button" class="ghost-btn hidden" id="openMySpotsBtn">自分の空</button>
      <button type="button" class="ghost-btn" id="soundToggleBtn" aria-pressed="false">音 OFF</button>
      <button type="button" class="primary-btn" id="openUploadBtn">＋ 空を投稿する</button>
    </div>
  </header>

  <main>
    <div class="intro-banner" id="introBanner">
      <span>誰かが撮った空に、言葉を紙飛行機にして飛ばす場所です。書いた言葉は保存されません。</span>
      <button type="button" class="intro-close" id="closeIntroBtn" aria-label="閉じる">×</button>
    </div>

    <div class="toolbar">
      <div class="filter-group" id="kindFilters">${skyFilterChipsHtml}</div>
      <div class="filter-group">
        <button
          class="ghost-btn hidden"
          id="lastSpotBtn"
          type="button"
          title="前回の言葉は残らず、前に手放した空だけもう一度開きます"
        >前回使った空</button>
        <button class="ghost-btn" id="nextSpotBtn" type="button">別の空へ →</button>
      </div>
    </div>

    <section class="stage-card">
      <div class="place-bar">
        <span class="place-main" id="placeMain">空を読み込んでいます…</span>
        <span class="place-sub" id="placeSub"></span>
      </div>

      <div class="canvas-stage" id="canvasStage">
        <img id="stageImg" class="stage-photo" alt="誰かが撮った空" draggable="false" />
        <div class="stage-overlay"></div>
        <canvas class="contrail-canvas" id="contrailCanvas"></canvas>

        <div class="stage-top">
          <div class="stage-top-left">
            <button type="button" class="cancel-stage-btn" id="cancelStageBtn" aria-label="戻る">×</button>
            <span class="pill" id="stageKindPill">…</span>
          </div>
          <div class="menu-wrap">
            <button type="button" class="more-btn" id="stageMoreBtn" aria-label="その他">⋯</button>
            <div class="more-menu" id="stageMoreMenu">
              <button type="button" class="more-menu-item" id="openReportFromMenuBtn">この写真を報告する</button>
            </div>
          </div>
        </div>

        <canvas class="effect-canvas" id="effectCanvas"></canvas>

        <div class="swipe-hud" id="swipeHud">
          <div class="swipe-guide-text" id="swipeGuideText">下に引っ張って紙飛行機に折り、離すと飛び立ちます</div>
          <div class="progress-track"><div class="progress-fill" id="progressFill"></div></div>
          <button type="button" class="auto-finish-btn" id="autoFinishBtn">自動で飛ばす</button>
        </div>

        <div class="stage-meta-mini" id="stageMetaMini"></div>

        <div class="after-message" id="afterMessage">
          <div class="after-main">空の彼方へ放たれました</div>
          <div class="after-breath">少しだけ、深呼吸</div>
          <div class="after-panel" id="afterPanel">
            <p>言葉は空へ放たれ、ここには残りません。</p>
            <div class="after-actions">
              <button type="button" class="primary-btn" id="afterNextSpotBtn">別の空へ →</button>
              <button type="button" class="ghost-btn" id="afterWriteAgainBtn">ここでまた手放す</button>
            </div>
          </div>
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
          <button type="submit" class="primary-btn" id="releaseSubmitBtn">この空に飛ばす</button>
        </div>
        <div class="release-error" id="releaseError" role="alert"></div>
        <div class="release-hint">
          <span>言葉は一切送信・保存せず、紙飛行機が飛び立った回数と方向だけを匿名で記録します。</span>
          <span id="charCount">0 / 250</span>
        </div>
      </form>
    </section>

    <div class="strip-toggle-wrap">
      <button type="button" class="strip-toggle-btn" id="toggleStripBtn">他の空を一覧で見る ▾</button>
    </div>
    <section class="spot-strip" id="spotStrip"></section>
  </main>

  <!-- 空を投稿するモーダル -->
  <div class="modal-backdrop" id="uploadModal">
    <div class="modal">
      <div class="modal-header">
        <h2>空の写真を投稿する</h2>
        <button class="close-btn" id="closeUploadBtn" aria-label="閉じる">×</button>
      </div>
      <div class="warn-box">
        投稿前の確認：空が上半分〜7割ほど入った風景写真も投稿できます。人・看板・自宅や学校など正確な場所が特定できるものが写っていないかご確認ください。位置情報（EXIF）はブラウザ経由の投稿時に自動で削除され、選んだ範囲のみ表示されます。
      </div>
      <form id="uploadForm">
        <div class="field">
          <label for="photoInput">1. 空が見える写真（必須・風景も可）</label>
          <div class="file-picker">
            <label for="photoInput" class="ghost-btn" style="display:inline-block;margin:0;font-weight:400;">写真を選ぶ</label>
            <span class="file-name" id="fileNameLabel">選択されていません</span>
            <input type="file" id="photoInput" class="file-input-hidden" accept="image/*" />
          </div>
          <img id="previewImg" class="preview-img" alt="プレビュー" />
          <div class="field-hint">縦向きで撮った「上半分〜7割が空」の写真がおすすめです。横長の写真は中央が 9:16 に切り抜かれます。</div>
          <div class="field-hint" id="detectStatus">写真を選ぶと、色から空の種類を自動判定します。</div>
          <div class="dark-warn" id="darkWarn">写真が真っ暗に近いようです。もう少し空の色が見える写真をお試しください。</div>
        </div>

        <div class="field">
          <label>2. 空の種類（色から自動判定・変更も可）</label>
          <div class="kind-toggle">${uploadKindButtonsHtml}</div>
        </div>

        <div class="field">
          <label for="areaSelect">3. 場所の公開範囲（非公開・地方・海外・都道府県）</label>
          <select id="areaSelect">${areaOptionsHtml}</select>
        </div>

        <div class="field hidden" id="countryField">
          <label for="countryInput">国名（任意・最大20文字）</label>
          <input type="text" id="countryInput" maxlength="20" placeholder="例：フランス、台湾、カナダ" />
          <div class="field-hint">海外エリアを選んだときのみ入力できます。都市名や番地は書かないでください。</div>
        </div>

        <div class="field">
          <label for="takenBucketSelect">4. 撮影時間帯（任意・3時間単位）</label>
          <select id="takenBucketSelect">${takenBucketOptionsHtml}</select>
        </div>

        <div class="field">
          <label for="sceneTagSelect">5. 風景の気配（任意）</label>
          <select id="sceneTagSelect">${sceneTagOptionsHtml}</select>
        </div>

        <button type="submit" class="primary-btn" style="width:100%;" id="uploadSubmitBtn">この空を投稿する</button>
      </form>
    </div>
  </div>

  <!-- 自分が投稿した空モーダル -->
  <div class="modal-backdrop" id="mySpotsModal">
    <div class="modal">
      <div class="modal-header">
        <h2>自分が差し出した空</h2>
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
    const SKY_LABELS = ${skyLabelsJson};
    const OVERSEAS_AREAS = ${overseasAreasJson};
    const REPORT_REASONS = ${reportReasonsJson};

    function formatSpotArea(spot) {
      if (spot.country) {
        return spot.area === '海外のどこか'
          ? spot.country
          : spot.country + '（' + spot.area + '）';
      }
      return spot.area;
    }
    const KEY_INTRO_SEEN = 'sora_note_intro_seen';
    const KEY_MY_SPOTS = 'sora_note_my_spot_ids';
    const KEY_LAST_RELEASED_SPOT = 'sora_note_last_spot_id';
    const KEY_REPORTED_SPOTS = 'sora_note_reported_spot_ids';

    let allSpots = [];
    let filterKind = 'all';
    let currentIndex = 0;
    let soundEnabled = false;
    let audioCtx = null;

    // 状態: 'idle' | 'interactive' | 'finishing' | 'after'
    let stageState = 'idle';
    let activeSession = null;
    let afterTimer = null;

    let uploadImageDataUrl = null;
    let uploadDetectedRgb = null;
    let uploadKind = null;

    // LocalStorage ヘルパー
    function readJsonArray(key) {
      try {
        const parsed = JSON.parse(localStorage.getItem(key) || '[]');
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    function addUniqueId(key, id) {
      const list = readJsonArray(key);
      if (!list.includes(id)) {
        list.push(id);
        localStorage.setItem(key, JSON.stringify(list));
      }
    }
    function getMySpotIds() { return readJsonArray(KEY_MY_SPOTS); }
    function addMySpotId(id) { addUniqueId(KEY_MY_SPOTS, id); }
    function getReportedSpotIds() { return readJsonArray(KEY_REPORTED_SPOTS); }
    function addReportedSpotId(id) { addUniqueId(KEY_REPORTED_SPOTS, id); }
    function getLastReleasedSpotId() { return localStorage.getItem(KEY_LAST_RELEASED_SPOT) || ''; }
    function setLastReleasedSpotId(id) { localStorage.setItem(KEY_LAST_RELEASED_SPOT, id); }

    // 控えめな風の音（自動再生なし・任意ON）
    async function ensureAudio() {
      if (!soundEnabled) return null;
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') {
        try { await audioCtx.resume(); } catch { return null; }
      }
      return audioCtx;
    }

    async function playConfirmChime() {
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
          }
        }, Math.max(25, Math.round(fadeMs / steps)));
      }, holdMs);
    }

    async function playWindSound() {
      if (!soundEnabled) return;
      try {
        const audio = new Audio('/sounds/wind.mp3');
        audio.volume = 0.24;
        await audio.play();
        fadeOutAndStop(audio, 4200, 2600);
      } catch {
        // 音声再生できない環境では静かに続行
      }
    }

    // 文字列から決定的な疑似乱数を生成（空ごとの飛行機雲の名残の位置を固定するため）
    function hashString(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return Math.abs(h);
    }

    // 誰かが先にこの空で手放した「うっすら残る飛行機雲（最大4本）」を描画
    function drawContrailRemnants(spot) {
      const stage = document.getElementById('canvasStage');
      const canvas = document.getElementById('contrailCanvas');
      const dpr = window.devicePixelRatio || 1;
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (!W || !H) return;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      if (!spot || !spot.releaseCount) return;
      const dirs = Array.isArray(spot.recentDirections) ? spot.recentDirections.slice(-3) : [];
      const trailCount = Math.min(3, Math.max(spot.releaseCount, dirs.length));
      const baseSeed = hashString(spot.id);
      const isNight = spot.kind === 'night';
      const isSunset = spot.kind === 'sunset';

      for (let i = 0; i < trailCount; i++) {
        const seed = (baseSeed + i * 7919) % 10000;
        const r1 = (seed % 100) / 100;
        const r2 = ((seed * 3) % 100) / 100;
        const r3 = ((seed * 7) % 100) / 100;

        const hasDir = i < dirs.length && typeof dirs[i] === 'number';
        let sx;
        let sy;
        let ex;
        let ey;
        let cx1;
        let cy1;

        if (hasDir) {
          const dir = Math.max(-1, Math.min(1, dirs[i]));
          sx = W * (0.44 + (r1 - 0.5) * 0.14 + (i - 1.5) * 0.03);
          sy = H * (0.44 + (r2 - 0.5) * 0.14);
          const spanX = dir * W * (0.28 + r3 * 0.12) + (Math.abs(dir) < 0.08 ? (r1 - 0.5) * W * 0.1 : 0);
          ex = Math.max(W * 0.06, Math.min(W * 0.94, sx + spanX));
          ey = Math.max(H * 0.06, sy - H * (0.2 + r1 * 0.1));
          cx1 = (sx + ex) / 2 - dir * W * 0.03;
          cy1 = (sy + ey) / 2 - H * (0.04 + r2 * 0.05);
        } else {
          sx = W * (0.1 + r1 * 0.65);
          sy = H * (0.28 + r2 * 0.36);
          ex = Math.min(W * 0.94, sx + W * (0.16 + r3 * 0.2));
          ey = Math.max(H * 0.06, sy - H * (0.14 + r1 * 0.16));
          cx1 = (sx + ex) / 2 - W * 0.04;
          cy1 = (sy + ey) / 2 - H * (0.04 + r2 * 0.06);
        }

        const grad = ctx.createLinearGradient(sx, sy, ex, ey);
        const alphaBase = isNight ? 0.11 : isSunset ? 0.24 : 0.22;
        const rgb = isNight ? '220,232,255' : isSunset ? '255,238,224' : '255,255,255';
        grad.addColorStop(0, 'rgba(' + rgb + ',0)');
        grad.addColorStop(0.45, 'rgba(' + rgb + ',' + alphaBase + ')');
        grad.addColorStop(1, 'rgba(' + rgb + ',0)');

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cx1, cy1, ex, ey);
        ctx.strokeStyle = grad;
        ctx.lineWidth = isNight ? 2.8 : 3.2;
        ctx.lineCap = 'round';
        ctx.shadowColor = isNight ? 'rgba(210,228,255,0.4)' : 'rgba(255,255,255,0.45)';
        ctx.shadowBlur = isNight ? 9 : 6;
        ctx.stroke();

        // 夜空だけ終点にごく淡い星のような余韻を添える
        if (isNight) {
          ctx.beginPath();
          ctx.arc(ex, ey, 1.4, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(' + rgb + ',0.32)';
          ctx.fill();
        }
        ctx.restore();
      }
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

    function pickRandomIndex(list, excludeIndex = -1) {
      if (list.length <= 1) return 0;
      let next = excludeIndex;
      while (next === excludeIndex) {
        next = Math.floor(Math.random() * list.length);
      }
      return next;
    }

    function resetToIdle() {
      stageState = 'idle';
      activeSession = null;
      if (afterTimer) {
        clearTimeout(afterTimer);
        afterTimer = null;
      }
      document.body.classList.remove('dragging-lock', 'stage-active');
      document.getElementById('canvasStage').classList.remove('interactive');
      document.getElementById('swipeHud').classList.remove('visible');
      const afterMsg = document.getElementById('afterMessage');
      afterMsg.style.transition = 'none';
      afterMsg.classList.remove('visible');
      void afterMsg.offsetWidth;
      afterMsg.style.transition = '';
      document.getElementById('afterPanel').classList.remove('visible');
      document.getElementById('cancelStageBtn').classList.remove('visible');
      document.getElementById('releaseForm').classList.remove('hidden');

      const canvas = document.getElementById('effectCanvas');
      canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);

      const spot = getCurrentSpot();
      if (spot) requestAnimationFrame(() => drawContrailRemnants(spot));
    }

    function renderStage() {
      resetToIdle();
      const spot = getCurrentSpot();
      const stageImg = document.getElementById('stageImg');
      const kindPill = document.getElementById('stageKindPill');
      const placeMain = document.getElementById('placeMain');
      const placeSub = document.getElementById('placeSub');
      const stageMetaMini = document.getElementById('stageMetaMini');
      const submitBtn = document.getElementById('releaseSubmitBtn');

      const lastId = getLastReleasedSpotId();
      const lastBtn = document.getElementById('lastSpotBtn');
      lastBtn.classList.toggle('hidden', !(lastId && allSpots.some((s) => s.id === lastId)));

      const myIds = getMySpotIds();
      document.getElementById('openMySpotsBtn').classList.toggle(
        'hidden',
        !myIds.some((id) => allSpots.some((s) => s.id === id))
      );

      if (!spot) {
        stageImg.classList.remove('loaded');
        stageImg.removeAttribute('src');
        kindPill.textContent = '';
        placeMain.textContent = '該当する空がまだありません';
        placeSub.textContent = '';
        stageMetaMini.textContent = '';
        submitBtn.disabled = true;
        drawContrailRemnants(null);
        renderStrip();
        return;
      }

      submitBtn.disabled = false;
      stageImg.onload = () => {
        stageImg.classList.add('loaded');
      };
      if (stageImg.getAttribute('src') !== spot.imageUrl) {
        stageImg.classList.remove('loaded');
        stageImg.src = spot.imageUrl;
      } else if (stageImg.complete) {
        stageImg.classList.add('loaded');
      }
      kindPill.textContent = SKY_LABELS[spot.kind] || '空';
      const areaLabel = formatSpotArea(spot);
      const placePrefix = spot.sceneTag ? areaLabel + '・' + spot.sceneTag + 'の空' : areaLabel + 'の空';
      placeMain.textContent = placePrefix + ' ・ ' + spot.fuzzyTime;
      stageMetaMini.textContent = placePrefix + ' ・ ' + spot.fuzzyTime;

      const isMine = myIds.includes(spot.id);
      if (isMine && spot.releaseCount > 0) {
        placeSub.textContent = 'あなたの空から、' + spot.releaseCount + '機の紙飛行機が飛び立ちました';
      } else if (isMine) {
        placeSub.textContent = 'あなたが差し出した空';
      } else if (spot.releaseCount > 0) {
        placeSub.textContent = 'この空に、誰かの飛行機雲の名残が残っています';
      } else {
        placeSub.textContent = '';
      }

      requestAnimationFrame(() => drawContrailRemnants(spot));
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
        : '他の空を一覧で見る（' + list.length + '件） ▾';

      list.forEach((spot, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'spot-thumb' + (current && current.id === spot.id ? ' active' : '');

        const img = document.createElement('img');
        img.src = spot.imageUrl;
        img.alt = (spot.country || spot.area) + 'の空';
        img.loading = 'lazy';
        img.decoding = 'async';

        const badge = document.createElement('div');
        badge.className = 'spot-thumb-badge';
        const shortLabel = (SKY_LABELS[spot.kind] || '空').replace('・朝焼け', '');
        const kindLine = document.createElement('span');
        kindLine.textContent = shortLabel;
        const areaLine = document.createElement('span');
        areaLine.textContent = spot.country || spot.area;
        badge.appendChild(kindLine);
        badge.appendChild(areaLine);

        btn.appendChild(img);
        btn.appendChild(badge);
        btn.addEventListener('click', () => {
          currentIndex = idx;
          renderStage();
        });
        strip.appendChild(btn);
      });
    }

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

    function samplePhotoColor(imgEl) {
      try {
        const w = 32, h = 32;
        const off = document.createElement('canvas');
        off.width = w; off.height = h;
        const octx = off.getContext('2d');
        octx.drawImage(imgEl, 0, 0, w, h);
        const data = octx.getImageData(0, 0, w, h).data;
        let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < data.length; i += 16) {
          r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
        }
        return { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n) };
      } catch {
        return { r: 120, g: 160, b: 205 };
      }
    }

    function lerp(a, b, t) { return a + (b - a) * t; }

    function notifyServerRelease(spot, direction) {
      setLastReleasedSpotId(spot.id);
      fetch('/api/spots/' + encodeURIComponent(spot.id) + '/release', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ direction }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (typeof data.releaseCount === 'number') {
            spot.releaseCount = data.releaseCount;
            if (Array.isArray(data.recentDirections)) {
              spot.recentDirections = data.recentDirections;
            }
            const isMine = getMySpotIds().includes(spot.id);
            document.getElementById('placeSub').textContent = isMine
              ? 'あなたの空から、' + spot.releaseCount + '機の紙飛行機が飛び立ちました'
              : 'この空に、誰かの飛行機雲の名残が残っています';
            drawContrailRemnants(spot);
          }
        })
        .catch(() => {});
    }

    // 空の種類（青空/夕空・朝焼け/曇り空/夜空）に合わせた紙飛行機の色味を返す
    function getPlanePalette(kind) {
      if (kind === 'night') {
        return {
          wingTop: [228, 236, 255],
          wingFold: [165, 182, 215],
          trail: [220, 232, 255],
          glow: 'rgba(205, 224, 255, 0.65)',
          textRgb: [232, 240, 255],
        };
      }
      if (kind === 'sunset') {
        return {
          wingTop: [255, 242, 230],
          wingFold: [224, 194, 178],
          trail: [255, 232, 214],
          glow: 'rgba(80, 40, 25, 0.3)',
          textRgb: [255, 246, 238],
        };
      }
      return {
        wingTop: [255, 255, 255],
        wingFold: [190, 200, 214],
        trail: [255, 255, 255],
        glow: 'rgba(0, 0, 0, 0.28)',
        textRgb: [250, 252, 255],
      };
    }

    function getMaxPull(H) {
      // 折る過程をゆっくり見せるため、引っ張る距離は画面の高さの約42%
      return Math.max(150, Math.min(360, H * 0.42));
    }

    function foldClamp(v) {
      return Math.max(0, Math.min(1, v));
    }

    function foldEase(v) {
      const t = foldClamp(v);
      return t * t * (3 - 2 * t);
    }

    function tintRgb(base, avg, amount) {
      return [
        Math.round(lerp(base[0], avg.r, amount)),
        Math.round(lerp(base[1], avg.g, amount)),
        Math.round(lerp(base[2], avg.b, amount)),
      ];
    }

    // 言葉を空色にわずかに馴染ませた小さな紙片に書く（真っ白＋真っ黒で浮かないように）
    function buildPaperSheet(text, W, avg) {
      const dpr = window.devicePixelRatio || 1;
      const pw = Math.round(Math.min(186, W * 0.5));
      const pad = 14;
      const charLen = Array.from(text).length;
      const fontSize = charLen > 50 ? 12 : 12.5;
      const lineH = 19;
      const font = '400 ' + fontSize + 'px -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Noto Sans JP", sans-serif';
      const measure = document.createElement('canvas').getContext('2d');
      measure.font = font;
      const lines = wrapText(measure, text, pw - pad * 2, 7);
      const ph = Math.max(Math.round(pw * 0.54), lines.length * lineH + pad * 2);

      const paperRgb = tintRgb([248, 246, 241], avg, 0.18);
      const backRgb = tintRgb([232, 230, 224], avg, 0.2);
      const flapRgb = tintRgb([218, 215, 208], avg, 0.22);
      const inkRgb = tintRgb([58, 58, 60], avg, 0.12);

      const pc = document.createElement('canvas');
      pc.width = Math.round(pw * dpr);
      pc.height = Math.round(ph * dpr);
      const p = pc.getContext('2d');
      p.scale(dpr, dpr);
      p.fillStyle = 'rgba(' + paperRgb[0] + ',' + paperRgb[1] + ',' + paperRgb[2] + ',0.88)';
      p.fillRect(0, 0, pw, ph);
      p.strokeStyle = 'rgba(0, 0, 0, 0.06)';
      p.lineWidth = 1;
      p.strokeRect(0.5, 0.5, pw - 1, ph - 1);
      p.fillStyle = 'rgb(' + inkRgb[0] + ',' + inkRgb[1] + ',' + inkRgb[2] + ')';
      p.font = font;
      p.textBaseline = 'top';
      const top = (ph - lines.length * lineH) / 2 + 2;
      lines.forEach((line, i) => p.fillText(line, pad, top + i * lineH));

      return {
        canvas: pc,
        pw,
        ph,
        backColor: 'rgba(' + backRgb[0] + ',' + backRgb[1] + ',' + backRgb[2] + ',0.9)',
        flapColor: 'rgba(' + flapRgb[0] + ',' + flapRgb[1] + ',' + flapRgb[2] + ',0.92)',
      };
    }

    // 引っ張り量 p（0〜1）に応じて、紙が3段階でゆっくり折られていく様子を描く
    function drawFoldingPaper(ctx, s, x, y, p, aim) {
      const pc = s.paper.canvas;
      const pw = s.paper.pw;
      const ph = s.paper.ph;
      const f1 = foldEase(p / 0.38);
      const f2 = foldEase((p - 0.38) / 0.34);
      const f3 = foldEase((p - 0.72) / 0.24);
      const fade = 1 - foldEase((p - 0.82) / 0.16);
      if (fade <= 0.01) return;

      const shrink = lerp(1, 0.88, f1 * 0.5 + f2 * 0.5) * lerp(1, 44 / ph, f3);
      // 最初はほんの少し傾け（-1.5°）、折れるにつれて飛ぶ方向へ自然に向く
      const idleTilt = -0.026;
      const tilt = lerp(idleTilt, aim + Math.PI / 2, f2);
      const halfW = pw / 2;
      const halfH = ph / 2;

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(x, y);
      ctx.rotate(tilt);
      ctx.scale(shrink * (1 - 0.52 * f3), shrink);

      if (f2 <= 0) {
        // 1段階目：縦の中心線で半分に折る（右半分が裏返って左に重なる）
        ctx.translate((pw / 4) * f1, 0);

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.12)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 2;
        ctx.drawImage(pc, 0, 0, pc.width / 2, pc.height, -halfW, -halfH, halfW, ph);
        ctx.restore();

        const sx = Math.cos(f1 * Math.PI);
        ctx.save();
        ctx.scale(sx, 1);
        if (sx > 0) {
          if (f1 < 0.02) {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.12)';
            ctx.shadowBlur = 8;
            ctx.shadowOffsetY = 2;
          }
          ctx.drawImage(pc, pc.width / 2, 0, pc.width / 2, pc.height, 0, -halfH, halfW, ph);
          ctx.shadowColor = 'transparent';
          ctx.fillStyle = 'rgba(0, 0, 0, ' + ((1 - sx) * 0.14).toFixed(3) + ')';
          ctx.fillRect(0, -halfH, halfW, ph);
        } else {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
          ctx.shadowBlur = 6;
          ctx.fillStyle = s.paper.backColor;
          ctx.fillRect(0, -halfH, halfW, ph);
          ctx.shadowColor = 'transparent';
          ctx.fillStyle = 'rgba(0, 0, 0, ' + ((1 + sx) * 0.07).toFixed(3) + ')';
          ctx.fillRect(0, -halfH, halfW, ph);
        }
        ctx.restore();

        ctx.strokeStyle = 'rgba(0, 0, 0, ' + (0.03 + f1 * 0.09).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -halfH);
        ctx.lineTo(0, halfH);
        ctx.stroke();
      } else {
        // 2〜3段階目：上の両角を中心線へ折り込み、先を尖らせる
        const w2 = pw / 4;
        const d = f2 * w2;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.12)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = s.paper.backColor;
        ctx.beginPath();
        ctx.moveTo(-w2 + d, -halfH);
        ctx.lineTo(w2 - d, -halfH);
        ctx.lineTo(w2, -halfH + d);
        ctx.lineTo(w2, halfH);
        ctx.lineTo(-w2, halfH);
        ctx.lineTo(-w2, -halfH + d);
        ctx.closePath();
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.fillStyle = s.paper.flapColor;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.07)';
        ctx.lineWidth = 1;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(side * (w2 - d), -halfH);
          ctx.lineTo(side * w2, -halfH + d);
          ctx.lineTo(side * (w2 - d), -halfH + d);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.moveTo(0, -halfH + d * 0.6);
        ctx.lineTo(0, halfH);
        ctx.stroke();
      }

      ctx.restore();
    }

    function startPaperPlaneSession(text, spot) {
      stageState = 'interactive';
      document.body.classList.remove('dragging-lock');
      document.body.classList.add('stage-active');
      const stage = document.getElementById('canvasStage');
      const canvas = document.getElementById('effectCanvas');
      const hud = document.getElementById('swipeHud');
      const fill = document.getElementById('progressFill');

      document.getElementById('releaseForm').classList.add('hidden');
      document.getElementById('afterPanel').classList.remove('visible');
      document.getElementById('afterMessage').classList.remove('visible');
      document.getElementById('cancelStageBtn').classList.add('visible');
      stage.classList.add('interactive');
      hud.classList.add('visible');
      fill.style.width = '0%';

      const dpr = window.devicePixelRatio || 1;
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      drawContrailRemnants(spot);

      const avg = samplePhotoColor(document.getElementById('stageImg'));
      const palette = getPlanePalette(spot.kind);

      activeSession = {
        spot,
        phase: 'pull',
        ctx,
        W,
        H,
        avg,
        palette,
        paper: buildPaperSheet(text, W, avg),
        pullX: 0,
        pullY: 0,
        visualP: 0,
        launchPending: false,
        pullStartPos: null,
        dragging: false,
        autoFinishing: false,
        springBack: false,
        foldStage: 0,
        curX: W * 0.5,
        curY: H * 0.36,
        actionStartAt: 0,
        launchVx: 0,
        launchX: W * 0.5,
        launchY: H * 0.7,
        planeTrail: [],
      };

      requestAnimationFrame(renderPlaneFrame);
    }

    function launchPlane(s) {
      if (stageState !== 'interactive') return;
      stageState = 'finishing';
      s.phase = 'launch';
      s.actionStartAt = performance.now();
      s.launchVx = -s.pullX * 0.16;
      s.launchX = s.curX;
      s.launchY = s.curY;
      document.getElementById('swipeHud').classList.remove('visible');
      document.getElementById('canvasStage').classList.remove('interactive');
      playWindSound();
      if (navigator.vibrate) navigator.vibrate(18);
      const direction = Math.max(-1, Math.min(1, Math.round((-s.pullX / 100) * 100) / 100));
      notifyServerRelease(s.spot, direction);
    }

    function drawSleekPlane(ctx, px, py, angle, scale, alpha, blendToSky, avg, palette) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(px, py);
      ctx.rotate(angle);
      ctx.scale(scale, scale);

      const wr = Math.round(lerp(palette.wingTop[0], avg.r, blendToSky * 0.65));
      const wg = Math.round(lerp(palette.wingTop[1], avg.g, blendToSky * 0.65));
      const wb = Math.round(lerp(palette.wingTop[2], avg.b, blendToSky * 0.65));
      const sr = Math.round(lerp(palette.wingFold[0], avg.r, blendToSky * 0.7));
      const sg = Math.round(lerp(palette.wingFold[1], avg.g, blendToSky * 0.7));
      const sb = Math.round(lerp(palette.wingFold[2], avg.b, blendToSky * 0.7));

      ctx.shadowColor = palette.glow;
      ctx.shadowBlur = blendToSky < 0.8 ? 10 : 3;
      ctx.shadowOffsetY = 1.5;

      // 翼を約68%サイズ・鋭めのシルエットに調整
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(-17, -10);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fillStyle = 'rgba(' + wr + ',' + wg + ',' + wb + ',0.95)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(-10, 0);
      ctx.lineTo(-13, 6);
      ctx.closePath();
      ctx.fillStyle = 'rgba(' + sr + ',' + sg + ',' + sb + ',0.9)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(-13, 6);
      ctx.lineTo(-17, 10);
      ctx.closePath();
      ctx.fillStyle = 'rgba(' + wr + ',' + wg + ',' + wb + ',0.86)';
      ctx.fill();

      ctx.restore();
    }

    function renderPlaneFrame(now) {
      const s = activeSession;
      if (!s) return;
      const { ctx, W, H, avg, palette } = s;
      ctx.clearRect(0, 0, W, H);

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const maxPull = getMaxPull(H);
      const fillEl = document.getElementById('progressFill');

      if (s.autoFinishing && stageState === 'interactive') {
        s.pullY = Math.min(maxPull, Math.max(0, s.pullY) + maxPull / 160);
        s.launchPending = s.pullY >= maxPull;
      }

      if (s.springBack && !s.dragging && !s.launchPending && stageState === 'interactive') {
        s.pullY *= 0.88;
        s.pullX *= 0.88;
        if (Math.abs(s.pullY) < 0.6 && Math.abs(s.pullX) < 0.6) {
          s.pullY = 0;
          s.pullX = 0;
          s.springBack = false;
        }
      }

      const cx = W * 0.5;
      const topY = H * 0.36;
      const bottomY = Math.max(topY + 40, Math.min(H * 0.7, H - 170));

      if (s.phase === 'pull') {
        // 急に引っ張っても一瞬で折り終わらないよう、視覚上の進み具合をゆっくり追従させる
        const targetP = foldClamp(s.pullY / maxPull);
        s.visualP += (targetP - s.visualP) * (s.launchPending ? 0.08 : 0.095);
        if (Math.abs(targetP - s.visualP) < 0.002) s.visualP = targetP;
        const p = foldClamp(s.visualP);
        fillEl.style.width = Math.round(p * 100) + '%';

        if (s.launchPending && p >= 0.96) {
          s.launchPending = false;
          launchPlane(s);
          requestAnimationFrame(renderPlaneFrame);
          return;
        }

        // 折りの段階が進むたびに軽く振動（対応端末のみ）
        const foldStage = p >= 0.92 ? 3 : p >= 0.72 ? 2 : p >= 0.38 ? 1 : 0;
        if (foldStage > s.foldStage && navigator.vibrate) navigator.vibrate(8);
        s.foldStage = foldStage;

        const idleFloat =
          !s.dragging && !s.autoFinishing && !prefersReduced && p < 0.02
            ? Math.sin(now * 0.0022) * 3
            : 0;
        const x = Math.max(W * 0.2, Math.min(W * 0.8, cx + s.pullX * 0.35));
        const y = lerp(topY, bottomY, p) + idleFloat;
        s.curX = x;
        s.curY = y;
        const aimAngle = Math.atan2(-(120 + p * 80), -s.pullX * 1.25);

        // 折り終わりが近づいたら、紙飛行機の先端（頂点）から飛ぶ方向へまっすぐ点線ガイドを出す
        if (p > 0.7) {
          const guideAlpha = ((p - 0.7) / 0.3) * 0.6;
          const noseDist = 22 * 0.95 + 2;
          const noseX = x + Math.cos(aimAngle) * noseDist;
          const noseY = y + Math.sin(aimAngle) * noseDist;
          const guideLen = Math.min(H * 0.34, Math.max(90, (y - topY) * 1.1));
          const endX = Math.max(W * 0.08, Math.min(W * 0.92, noseX + Math.cos(aimAngle) * guideLen));
          const endY = Math.max(18, noseY + Math.sin(aimAngle) * guideLen);
          ctx.save();
          ctx.setLineDash([3, 6]);
          ctx.beginPath();
          ctx.moveTo(noseX, noseY);
          ctx.lineTo(endX, endY);
          ctx.strokeStyle =
            'rgba(' + palette.trail[0] + ',' + palette.trail[1] + ',' + palette.trail[2] + ',' +
            guideAlpha.toFixed(2) + ')';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.restore();
        }

        // 紙に書いた言葉 → 半分に折る → 角を折る → 紙飛行機
        drawFoldingPaper(ctx, s, x, y, p, aimAngle);
        const planeAlpha = foldEase((p - 0.78) / 0.2);
        if (planeAlpha > 0.01) {
          drawSleekPlane(ctx, x, y, aimAngle, 0.95, planeAlpha, 0, avg, palette);
        }

        // 未操作時の控えめな引っ張りヒント（紙のすぐ下）
        if (!s.dragging && !s.autoFinishing && p < 0.02) {
          const pulse = (now % 1700) / 1700;
          const hintAlpha = Math.sin(pulse * Math.PI) * 0.62;
          const baseHintY = y + s.paper.ph / 2 + 16;
          const hy = baseHintY + pulse * 26;
          ctx.save();
          ctx.globalAlpha = hintAlpha;
          ctx.strokeStyle = '#ffffff';
          ctx.fillStyle = '#ffffff';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(cx, baseHintY);
          ctx.lineTo(cx, hy);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, hy, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (s.phase === 'launch') {
        const elapsed = now - s.actionStartAt;
        const totalMs = prefersReduced ? 1800 : 7000;
        const rawT = Math.min(1, elapsed / totalMs);
        const easeOut = 1 - Math.pow(1 - rawT, 2.2);

        const startX = s.launchX;
        const startY = s.launchY;
        const dirNorm = Math.max(-1, Math.min(1, s.launchVx / 16));
        const marginX = W * 0.14;
        const clampX = (v) => Math.max(marginX, Math.min(W - marginX, v));
        const p0 = { x: startX, y: startY };
        const p1 = { x: clampX(startX + dirNorm * W * 0.2 - W * 0.08), y: Math.max(H * 0.12, startY - H * 0.32) };
        const p2 = { x: clampX(startX + dirNorm * W * 0.34 + W * 0.1), y: H * 0.24 };
        const p3 = { x: clampX(startX + dirNorm * W * 0.4 + (Math.abs(dirNorm) < 0.08 ? W * 0.06 : 0)), y: H * 0.08 };

        function evalCurve(t) {
          const u = 1 - t;
          const waveX = prefersReduced ? 0 : Math.sin(t * Math.PI * 2.2) * (W * 0.03) * (1 - t);
          const waveY = prefersReduced ? 0 : Math.sin(t * Math.PI * 3.0) * (H * 0.01) * (1 - t);
          const rawX = u*u*u*p0.x + 3*u*u*t*p1.x + 3*u*t*t*p2.x + t*t*t*p3.x + waveX;
          const rawY = u*u*u*p0.y + 3*u*u*t*p1.y + 3*u*t*t*p2.y + t*t*t*p3.y + waveY;
          return {
            x: Math.max(W * 0.08, Math.min(W * 0.92, rawX)),
            y: Math.max(H * 0.06, Math.min(H * 0.94, rawY)),
          };
        }

        const pos = evalCurve(easeOut);
        const nextPos = evalCurve(Math.min(1, easeOut + 0.012));
        const angle = Math.atan2(nextPos.y - pos.y, nextPos.x - pos.x);

        s.planeTrail.push({ x: pos.x, y: pos.y });
        if (s.planeTrail.length > 68) s.planeTrail.shift();

        for (let i = 1; i < s.planeTrail.length; i++) {
          const a = s.planeTrail[i - 1];
          const b = s.planeTrail[i];
          const r = i / s.planeTrail.length;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle =
            'rgba(' + palette.trail[0] + ',' + palette.trail[1] + ',' + palette.trail[2] + ',' +
            (r * 0.44 * (1 - rawT * 0.68)).toFixed(3) + ')';
          ctx.lineWidth = Math.max(0.5, r * 1.8 * (1 - easeOut * 0.7));
          ctx.stroke();
        }

        const scale = Math.max(0.07, 0.98 * Math.pow(1 - easeOut, 1.55));
        const alpha = rawT > 0.78 ? Math.max(0, (1 - rawT) / 0.22) : 1;
        drawSleekPlane(ctx, pos.x, pos.y, angle, scale, alpha, rawT, avg, palette);

        if (rawT >= 1) {
          ctx.clearRect(0, 0, W, H);
          stageState = 'after';
          document.getElementById('afterMessage').classList.add('visible');
          afterTimer = setTimeout(() => {
            afterTimer = null;
            if (stageState !== 'after') return;
            document.getElementById('afterPanel').classList.add('visible');
            document.getElementById('lastSpotBtn').classList.remove('hidden');
          }, 1400);
          return;
        }
      }

      requestAnimationFrame(renderPlaneFrame);
    }

    // ポインター操作
    const canvasStageEl = document.getElementById('canvasStage');
    function getStagePoint(e) {
      const rect = canvasStageEl.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    canvasStageEl.addEventListener('pointerdown', (e) => {
      if (stageState !== 'interactive' || !activeSession) return;
      if (e.target.closest('button')) return;
      e.preventDefault();
      document.body.classList.add('dragging-lock');
      const s = activeSession;
      const pos = getStagePoint(e);
      s.dragging = true;
      s.springBack = false;
      // 戻り途中から掴み直しても紙が跳ねないよう、現在の引っ張り量を基準に含める
      s.pullStartPos = { x: pos.x - s.pullX, y: pos.y - s.pullY };
      try { canvasStageEl.setPointerCapture(e.pointerId); } catch {}
    });

    canvasStageEl.addEventListener('pointermove', (e) => {
      if (stageState !== 'interactive' || !activeSession || !activeSession.dragging) return;
      const s = activeSession;
      const pos = getStagePoint(e);
      const start = s.pullStartPos || pos;
      const maxPull = getMaxPull(s.H);
      s.pullX = Math.max(-100, Math.min(100, pos.x - start.x));
      s.pullY = Math.max(-30, Math.min(maxPull * 1.05, pos.y - start.y));
      const power = Math.min(1, Math.max(0, s.pullY) / maxPull);
      document.getElementById('progressFill').style.width = Math.round(power * 100) + '%';
    });

    function finishPointerDrag() {
      document.body.classList.remove('dragging-lock');
      if (!activeSession || stageState !== 'interactive') return;
      const s = activeSession;
      if (!s.dragging) return;
      s.dragging = false;

      const maxPull = getMaxPull(s.H);
      if (s.pullY >= maxPull * 0.85) {
        // 十分に引っ張って離したら、残りの折り演出を最後までゆっくり見せてから飛び立つ
        s.pullY = maxPull;
        s.launchPending = true;
      } else {
        // 途中で離すと紙がゆっくり開いて元に戻る
        s.springBack = true;
      }
    }

    canvasStageEl.addEventListener('pointerup', finishPointerDrag);
    canvasStageEl.addEventListener('pointercancel', finishPointerDrag);

    document.getElementById('autoFinishBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      if (activeSession && stageState === 'interactive') {
        activeSession.autoFinishing = true;
      }
    });

    document.getElementById('cancelStageBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      resetToIdle();
    });

    window.addEventListener('resize', () => {
      const spot = getCurrentSpot();
      if (spot) drawContrailRemnants(spot);
      if (activeSession && stageState === 'interactive') {
        const stage = document.getElementById('canvasStage');
        const canvas = document.getElementById('effectCanvas');
        const dpr = window.devicePixelRatio || 1;
        activeSession.W = stage.clientWidth;
        activeSession.H = stage.clientHeight;
        canvas.width = Math.round(activeSession.W * dpr);
        canvas.height = Math.round(activeSession.H * dpr);
        activeSession.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    });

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
            // 9:16 の縦長で中央を切り抜く（横長写真の拡大ぼやけを防ぐ）
            const targetRatio = 9 / 16;
            const imgRatio = img.width / img.height;
            let sx = 0, sy = 0, sw = img.width, sh = img.height;
            if (imgRatio > targetRatio) {
              sw = img.height * targetRatio;
              sx = (img.width - sw) / 2;
            } else {
              sh = img.width / targetRatio;
              sy = (img.height - sh) / 2;
            }
            const outW = Math.min(1080, Math.round(sw));
            const outH = Math.round(outW / targetRatio);
            const canvas = document.createElement('canvas');
            canvas.width = outW; canvas.height = outH;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

            // 風景写真（下部に木々・海・街並み等）でも空の種類を正しく判定できるよう、上半分のみの色を平均する
            const sampleH = Math.max(1, Math.round(outH * 0.5));
            const data = ctx.getImageData(0, 0, outW, sampleH).data;
            let r = 0, g = 0, b = 0, n = 0;
            for (let i = 0; i < data.length; i += 24) {
              r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
            }
            resolve({
              dataUrl: canvas.toDataURL('image/jpeg', 0.8),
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

    // 音トグル
    const soundBtn = document.getElementById('soundToggleBtn');
    soundBtn.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      soundBtn.textContent = soundEnabled ? '音 ON' : '音 OFF';
      soundBtn.classList.toggle('active', soundEnabled);
      soundBtn.setAttribute('aria-pressed', String(soundEnabled));
      if (soundEnabled) playConfirmChime();
    });

    // フィルター・移動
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
    document.getElementById('afterNextSpotBtn').addEventListener('click', moveNextSpot);
    document.getElementById('afterWriteAgainBtn').addEventListener('click', resetToIdle);

    document.getElementById('toggleStripBtn').addEventListener('click', () => {
      document.getElementById('spotStrip').classList.toggle('open');
      renderStrip();
    });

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
      const errEl = document.getElementById('releaseError');
      errEl.textContent = '';
      errEl.classList.remove('visible');
    });

    document.getElementById('releaseForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (stageState !== 'idle') return;
      const spot = getCurrentSpot();
      const input = document.getElementById('worryInput');
      const text = input.value.trim();
      const errEl = document.getElementById('releaseError');
      if (!spot) return;
      if (!text) {
        errEl.textContent = '手放したい言葉を1文字以上入力してください。';
        errEl.classList.add('visible');
        input.focus();
        return;
      }
      errEl.textContent = '';
      errEl.classList.remove('visible');
      input.value = '';
      document.getElementById('charCount').textContent = '0 / 250';
      startPaperPlaneSession(text, spot);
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
      const spot = getCurrentSpot();
      if (!spot) return;
      if (getReportedSpotIds().includes(spot.id)) {
        alert('この写真はすでに報告済みです。');
        return;
      }
      document.getElementById('reportModal').classList.add('open');
    });

    // 自分の空モーダル
    function renderMySpotsModal() {
      const listEl = document.getElementById('mySpotsList');
      listEl.innerHTML = '';
      const myIds = getMySpotIds();
      const mine = allSpots.filter((s) => myIds.includes(s.id));

      if (!mine.length) {
        listEl.textContent = 'まだこの端末から投稿した空がありません。';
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
        const prefix = spot.sceneTag
          ? formatSpotArea(spot) + '・' + spot.sceneTag + 'の空'
          : formatSpotArea(spot) + 'の空';
        title.textContent = prefix + '（' + (SKY_LABELS[spot.kind] || '空') + '・' + spot.fuzzyTime + '）';

        const count = document.createElement('div');
        count.className = 'my-spot-count';
        count.textContent =
          spot.releaseCount > 0
            ? 'ここから ' + spot.releaseCount + ' 機の紙飛行機が飛び立ちました'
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

    const areaSelectEl = document.getElementById('areaSelect');
    const countryFieldEl = document.getElementById('countryField');
    function syncCountryFieldVisibility() {
      const isOverseas = OVERSEAS_AREAS.includes(areaSelectEl.value);
      countryFieldEl.classList.toggle('hidden', !isOverseas);
      if (!isOverseas) document.getElementById('countryInput').value = '';
    }
    areaSelectEl.addEventListener('change', syncCountryFieldVisibility);
    syncCountryFieldVisibility();

    document.getElementById('photoInput').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      const nameEl = document.getElementById('fileNameLabel');
      if (!file) {
        nameEl.textContent = '選択されていません';
        return;
      }
      nameEl.textContent = file.name;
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
            'EXIF削除済み ・ 自動判定：' + (SKY_LABELS[data.kind] || data.kind);
        }
        document.getElementById('darkWarn').classList.toggle('visible', Boolean(data.tooDark));
      } catch {
        alert('画像の読み込みに失敗しました。');
      }
    });

    document.getElementById('uploadForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!uploadImageDataUrl) {
        alert('空の写真を選択してください。');
        return;
      }
      const btn = document.getElementById('uploadSubmitBtn');
      btn.disabled = true;
      btn.textContent = '投稿中...';
      try {
        const res = await fetch('/api/spots', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageUrl: uploadImageDataUrl,
            kind: uploadKind || undefined,
            area: document.getElementById('areaSelect').value,
            country: document.getElementById('countryInput').value,
            sceneTag: document.getElementById('sceneTagSelect').value,
            takenBucket: document.getElementById('takenBucketSelect').value,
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
        syncCountryFieldVisibility();
        document.getElementById('previewImg').classList.remove('visible');
        document.getElementById('fileNameLabel').textContent = '選択されていません';
        document.getElementById('detectStatus').textContent = '写真を選ぶと、色から空の種類を自動判定します。';
        document.getElementById('darkWarn').classList.remove('visible');
        selectUploadKind(null);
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
        btn.textContent = 'この空を投稿する';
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
      const reason = reasonSelect.value;
      const res = await fetch('/api/spots/' + encodeURIComponent(spot.id) + '/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      document.getElementById('reportModal').classList.remove('open');
      if (res.ok) {
        addReportedSpotId(spot.id);
        alert(
          data.hidden
            ? '報告を受け付けました。規定回数に達したため非表示になりました。'
            : '報告を受け付けました。'
        );
        await fetchSpots();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      document.getElementById('stageMoreMenu').classList.remove('open');
      document.getElementById('uploadModal').classList.remove('open');
      document.getElementById('mySpotsModal').classList.remove('open');
      document.getElementById('reportModal').classList.remove('open');
    });

    fetchSpots({ pickRandom: true });
  </script>
</body>
</html>`;
}
