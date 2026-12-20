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
    `<button type="button" class="chip active" data-kind="all">すべて</button>`,
    ...SKY_KINDS.map(
      (k) => `<button type="button" class="chip" data-kind="${k.id}">${k.label}</button>`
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
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>Sora Note</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@400;500&display=swap" />
  <style>
    :root {
      --text: #171717;
      --muted: #666666;
      --border: #e5e5e5;
      --danger: #b91c1c;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100dvh;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Noto Sans JP", sans-serif;
      background: #141920;
      color: #ffffff;
      -webkit-font-smoothing: antialiased;
    }
    body.dragging-lock {
      user-select: none;
      -webkit-user-select: none;
    }

    /* 最初から画面いっぱいに敷く空のステージ（キーボード表示時も背景の拡大ズレを防ぐ） */
    .canvas-stage {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100svh;
      background: #141920;
      overflow: hidden;
      user-select: none;
      -webkit-user-select: none;
      z-index: 1;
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
      transition: opacity 0.2s ease;
    }
    .stage-photo.loaded { opacity: 1; }
    .stage-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        180deg,
        rgba(0, 0, 0, 0.42) 0%,
        rgba(0, 0, 0, 0.06) 24%,
        rgba(0, 0, 0, 0.08) 50%,
        rgba(0, 0, 0, 0.72) 100%
      );
      pointer-events: none;
      z-index: 2;
    }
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

    /* 上部フローティングバー */
    .top-bar {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      padding: max(16px, env(safe-area-inset-top)) 20px 12px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      z-index: 20;
      pointer-events: none;
    }
    .top-bar > * { pointer-events: auto; }
    .brand {
      min-width: 0;
      text-shadow: 0 1px 8px rgba(0, 0, 0, 0.55);
    }
    .brand h1 {
      margin: 0;
      font-family: "Shippori Mincho", "Hiragino Mincho ProN", "Yu Mincho", "YuMincho", "Noto Serif JP", serif;
      font-size: 1.06rem;
      font-weight: 400;
      letter-spacing: 0.12em;
      color: #ffffff;
    }
    .brand-sub {
      margin: 2px 0 0;
      font-size: 0.7rem;
      color: rgba(255, 255, 255, 0.82);
      letter-spacing: 0.02em;
    }
    .place-main {
      margin: 4px 0 0;
      font-size: 0.78rem;
      color: rgba(255, 255, 255, 0.94);
      letter-spacing: 0.03em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: min(56vw, 420px);
    }
    .place-sub {
      margin: 2px 0 0;
      font-size: 0.7rem;
      color: rgba(255, 255, 255, 0.74);
    }
    .header-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }
    .glass-btn {
      background: rgba(15, 20, 28, 0.36);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      color: rgba(255, 255, 255, 0.94);
      border: 1px solid rgba(255, 255, 255, 0.24);
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 0.78rem;
      cursor: pointer;
      white-space: nowrap;
    }
    .glass-btn:hover { background: rgba(15, 20, 28, 0.56); border-color: rgba(255, 255, 255, 0.42); }
    .glass-btn.active {
      background: rgba(255, 255, 255, 0.9);
      color: #111111;
      border-color: #ffffff;
    }
    .glass-primary-btn {
      background: rgba(255, 255, 255, 0.92);
      color: #111111;
      border: 1px solid rgba(255, 255, 255, 0.95);
      padding: 7px 14px;
      border-radius: 6px;
      font-size: 0.8rem;
      font-weight: 500;
      cursor: pointer;
      white-space: nowrap;
    }
    .glass-primary-btn:hover { background: #ffffff; }
    .glass-primary-btn:disabled { opacity: 0.45; cursor: not-allowed; }

    /* 三点リーダーメニュー */
    .menu-wrap { position: relative; }
    .more-btn {
      background: rgba(15, 20, 28, 0.36);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.22);
      color: rgba(255, 255, 255, 0.92);
      width: 30px;
      height: 30px;
      border-radius: 6px;
      font-size: 1rem;
      line-height: 1;
      cursor: pointer;
    }
    .more-btn:hover { background: rgba(15, 20, 28, 0.58); }
    .more-menu {
      position: absolute;
      right: 0;
      top: 36px;
      background: #ffffff;
      border: 1px solid var(--border);
      border-radius: 8px;
      min-width: 152px;
      padding: 4px;
      display: none;
      z-index: 40;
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
    .more-menu-item:hover { background: #f5f5f5; color: var(--danger); }

    /* 初回ガイドモーダル */
    .guide-modal { max-width: 440px; }
    .guide-lead {
      margin: 0 0 16px;
      font-size: 0.86rem;
      color: var(--muted);
      line-height: 1.6;
    }
    .guide-steps {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin: 0 0 16px;
      padding: 0;
      list-style: none;
    }
    .guide-step {
      display: flex;
      gap: 12px;
      align-items: flex-start;
    }
    .guide-num {
      flex-shrink: 0;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      border: 1px solid #d4d4d4;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.72rem;
      color: var(--text);
      margin-top: 2px;
    }
    .guide-step-body {
      display: flex;
      flex-direction: column;
      gap: 2px;
      font-size: 0.84rem;
      line-height: 1.55;
      color: var(--text);
    }
    .guide-step-title { font-weight: 600; }
    .guide-step-desc { font-size: 0.8rem; color: var(--muted); }
    .guide-note {
      margin: 0 0 18px;
      padding: 10px 12px;
      border-radius: 6px;
      background: #f6f6f6;
      font-size: 0.76rem;
      line-height: 1.55;
      color: #555;
    }
    .guide-title-serif {
      font-family: "Shippori Mincho", "Hiragino Mincho ProN", "Yu Mincho", "YuMincho", "Noto Serif JP", serif;
      font-weight: 400;
      letter-spacing: 0.08em;
    }

    /* 操作中の左上（戻る × ＋ 空の種類テキスト） */
    .active-top {
      position: fixed;
      top: max(16px, env(safe-area-inset-top));
      left: 16px;
      display: none;
      align-items: center;
      gap: 10px;
      z-index: 25;
    }
    body.stage-active .active-top { display: flex; }
    .cancel-stage-btn {
      background: rgba(15, 20, 28, 0.42);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.28);
      color: #ffffff;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      font-size: 1.1rem;
      line-height: 1;
      cursor: pointer;
    }
    .active-kind-label {
      color: rgba(255, 255, 255, 0.92);
      font-size: 0.78rem;
      letter-spacing: 0.08em;
      text-shadow: 0 1px 8px rgba(0, 0, 0, 0.7);
    }

    /* 下部フローティング操作ドック */
    .bottom-dock {
      position: fixed;
      left: 50%;
      bottom: max(18px, env(safe-area-inset-bottom));
      transform: translateX(-50%);
      width: min(calc(100vw - 28px), 560px);
      display: flex;
      flex-direction: column;
      gap: 10px;
      z-index: 20;
    }
    body.stage-active .top-bar,
    body.stage-active .bottom-dock {
      display: none;
    }
    .dock-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .filter-group {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .chip {
      border: none;
      border-bottom: 1.5px solid transparent;
      background: transparent;
      color: rgba(255, 255, 255, 0.88);
      padding: 3px 1px;
      font-size: 0.8rem;
      cursor: pointer;
      text-shadow: 0 1px 8px rgba(0, 0, 0, 0.8);
    }
    .chip:hover { color: #ffffff; }
    .chip.active {
      border-bottom-color: #ffffff;
      color: #ffffff;
      font-weight: 600;
    }
    .dock-links {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .release-box {
      background: rgba(12, 16, 22, 0.42);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid rgba(255, 255, 255, 0.22);
      border-radius: 12px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .release-row {
      display: flex;
      gap: 10px;
      align-items: flex-end;
    }
    .release-row textarea {
      flex: 1;
      padding: 8px 10px;
      border: none;
      background: transparent;
      font-size: 16px;
      line-height: 1.5;
      font-family: "Shippori Mincho", "Hiragino Mincho ProN", "Yu Mincho", "YuMincho", "Noto Serif JP", serif;
      letter-spacing: 0.04em;
      color: #ffffff;
      resize: none;
      min-height: 44px;
      max-height: 112px;
    }
    .release-row textarea::placeholder { color: rgba(255, 255, 255, 0.68); }
    .release-row textarea:focus { outline: none; }
    .release-error {
      display: none;
      font-size: 0.76rem;
      color: #fecaca;
      padding: 0 4px;
    }
    .release-error.visible { display: block; }
    .release-hint {
      font-size: 0.72rem;
      color: rgba(255, 255, 255, 0.88);
      text-shadow: 0 1px 6px rgba(0, 0, 0, 0.72);
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px;
      padding: 0 4px;
    }

    /* 引っ張りガイド（操作中） */
    .swipe-hud {
      position: fixed;
      left: 20px;
      right: 20px;
      bottom: calc(max(18px, env(safe-area-inset-bottom)) + 30px);
      display: none;
      flex-direction: column;
      align-items: center;
      gap: 9px;
      z-index: 22;
      pointer-events: none;
    }
    .swipe-hud.visible { display: flex; }
    .swipe-hud button { pointer-events: auto; }
    .swipe-guide-text {
      color: rgba(255, 255, 255, 0.95);
      font-size: 0.84rem;
      letter-spacing: 0.04em;
      text-align: center;
      text-shadow: 0 1px 8px rgba(0, 0, 0, 0.72);
    }
    .progress-track {
      width: 180px;
      height: 2.5px;
      background: rgba(255, 255, 255, 0.3);
      border-radius: 999px;
      overflow: hidden;
    }
    .progress-fill {
      height: 100%;
      width: 0%;
      background: #ffffff;
    }
    .auto-finish-btn {
      background: rgba(15, 20, 28, 0.42);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      color: rgba(255, 255, 255, 0.92);
      border: 1px solid rgba(255, 255, 255, 0.32);
      padding: 5px 12px;
      border-radius: 6px;
      font-size: 0.72rem;
      cursor: pointer;
    }

    .stage-meta-mini {
      position: fixed;
      left: 16px;
      bottom: max(16px, env(safe-area-inset-bottom));
      display: none;
      color: rgba(255, 255, 255, 0.88);
      font-size: 0.72rem;
      letter-spacing: 0.03em;
      text-shadow: 0 1px 6px rgba(0, 0, 0, 0.65);
      pointer-events: none;
      z-index: 22;
      max-width: calc(100% - 32px);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    body.stage-active .stage-meta-mini { display: block; }

    /* 完了後の静かな余韻オーバーレイ */
    .after-message {
      position: fixed;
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
      z-index: 24;
    }
    .after-message.visible { opacity: 1; visibility: visible; }
    .after-main {
      font-family: "Shippori Mincho", "Hiragino Mincho ProN", "Yu Mincho", "YuMincho", "Noto Serif JP", serif;
      font-size: 1.16rem;
      font-weight: 400;
      letter-spacing: 0.12em;
    }
    .after-breath {
      font-family: "Shippori Mincho", "Hiragino Mincho ProN", "Yu Mincho", "YuMincho", "Noto Serif JP", serif;
      font-size: 0.9rem;
      font-weight: 400;
      opacity: 0.94;
      letter-spacing: 0.1em;
    }
    .after-panel {
      display: none;
      margin-top: 14px;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      pointer-events: auto;
    }
    .after-panel.visible { display: flex; }
    .after-panel p { margin: 0; font-size: 0.78rem; color: rgba(255, 255, 255, 0.9); }
    .after-actions { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }

    /* モーダル（投稿・一覧・自分の空・報告） */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 100;
    }
    .modal-backdrop.open { display: flex; }
    .modal {
      background: #ffffff;
      color: var(--text);
      border: 1px solid var(--border);
      width: 100%;
      max-width: 480px;
      max-height: 90dvh;
      overflow-y: auto;
      border-radius: 12px;
      padding: 22px;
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
    .primary-btn {
      background: var(--text);
      color: #ffffff;
      border: 1px solid var(--text);
      padding: 9px 16px;
      border-radius: 6px;
      font-size: 0.84rem;
      cursor: pointer;
    }
    .primary-btn:hover { background: #303030; }
    .primary-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .ghost-btn {
      background: #ffffff;
      color: var(--text);
      border: 1px solid var(--border);
      padding: 7px 12px;
      border-radius: 6px;
      font-size: 0.8rem;
      cursor: pointer;
    }
    .ghost-btn:hover { background: #f5f5f5; border-color: #a3a3a3; }

    .field { margin-bottom: 14px; }
    .field label { display: block; font-size: 0.82rem; font-weight: 600; margin-bottom: 6px; }
    .field-hint { font-size: 0.74rem; color: var(--muted); margin-top: 5px; line-height: 1.45; }
    .warn-box {
      background: #fafafa;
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
      border-radius: 6px;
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
      border-radius: 6px;
      font-size: 0.84rem;
      cursor: pointer;
    }
    .kind-btn.selected { border-color: var(--text); background: var(--text); color: #fff; }

    /* カメラ＆ファイル選択 */
    .photo-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      align-items: center;
    }
    .file-input-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .file-name {
      font-size: 0.76rem;
      color: var(--muted);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      max-width: 180px;
    }
    .camera-box {
      display: none;
      margin-top: 10px;
      border: 1px solid var(--border);
      border-radius: 8px;
      overflow: hidden;
      background: #111111;
    }
    .camera-box.open { display: block; }
    .camera-video {
      width: 100%;
      max-height: 280px;
      object-fit: cover;
      display: block;
    }
    .camera-controls {
      display: flex;
      gap: 8px;
      justify-content: center;
      padding: 10px;
      background: #161616;
    }
    .camera-error {
      color: var(--danger);
      font-size: 0.76rem;
      margin-top: 6px;
      display: none;
    }
    .camera-error.visible { display: block; }
    .preview-img {
      width: 100%;
      max-height: 200px;
      object-fit: cover;
      border-radius: 8px;
      border: 1px solid var(--border);
      margin-top: 10px;
      display: none;
    }
    .preview-img.visible { display: block; }

    /* 空の一覧モーダル内グリッド */
    .spot-strip {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
      gap: 10px;
    }
    .spot-thumb {
      position: relative;
      border: 1.5px solid var(--border);
      border-radius: 6px;
      overflow: hidden;
      padding: 0;
      background: #ececec;
      cursor: pointer;
      aspect-ratio: 4 / 3;
    }
    .spot-thumb.active { border-color: var(--text); }
    .spot-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .spot-thumb-badge {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      padding: 18px 6px 6px;
      background: linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.78) 100%);
      color: #fff;
      font-size: 0.72rem;
      line-height: 1.3;
      text-align: left;
      text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
    }
    .spot-thumb-badge span {
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* 自分の記録 */
    .my-spots-list { display: flex; flex-direction: column; gap: 10px; }
    .record-section-title {
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--muted);
      margin: 14px 0 8px;
      letter-spacing: 0.02em;
    }
    .record-section-title:first-of-type { margin-top: 0; }
    .record-summary-card {
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 12px;
      background: #fafafa;
      font-size: 0.84rem;
      line-height: 1.6;
      color: var(--text);
    }
    .record-new-badge {
      display: inline-block;
      margin-left: 6px;
      padding: 1px 6px;
      border-radius: 999px;
      background: #1f2328;
      color: #fff;
      font-size: 0.68rem;
      font-weight: 600;
      vertical-align: middle;
    }
    .record-dot {
      display: inline-block;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #f5b971;
      margin-left: 5px;
      vertical-align: middle;
    }
    .my-spot-row {
      display: flex;
      gap: 12px;
      align-items: center;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 10px;
      cursor: pointer;
    }
    .my-spot-row:hover { background: #fafafa; }
    .my-spot-row img { width: 84px; height: 56px; object-fit: cover; border-radius: 4px; flex-shrink: 0; }
    .my-spot-info { display: flex; flex-direction: column; gap: 4px; font-size: 0.82rem; }
    .my-spot-count { font-size: 0.75rem; color: var(--muted); }

    .hidden { display: none !important; }

    @media (max-width: 600px) {
      .top-bar { padding: max(12px, env(safe-area-inset-top)) 14px 10px; }
      .place-main { max-width: 58vw; font-size: 0.76rem; }
      .glass-btn, .glass-primary-btn { padding: 6px 10px; font-size: 0.74rem; }
      .release-row { flex-direction: column; align-items: stretch; }
      .dock-toolbar { gap: 6px; }
      .filter-group { gap: 10px; }
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        transition-duration: 0.01ms !important;
        animation-duration: 0.01ms !important;
      }
    }
  </style>
</head>
<body>
  <!-- 全画面の空ステージ -->
  <div class="canvas-stage" id="canvasStage">
    <img id="stageImg" class="stage-photo" alt="誰かが撮った空" draggable="false" />
    <div class="stage-overlay"></div>
    <canvas class="contrail-canvas" id="contrailCanvas"></canvas>
    <canvas class="effect-canvas" id="effectCanvas"></canvas>
  </div>

  <!-- 通常時の上部バー -->
  <header class="top-bar">
    <div class="brand">
      <h1>Sora Note</h1>
      <p class="brand-sub">誰かの空に、紙飛行機で言葉を手放す場所</p>
      <p class="place-main" id="placeMain">空を読み込んでいます…</p>
      <p class="place-sub" id="placeSub"></p>
    </div>
    <div class="header-actions">
      <button type="button" class="glass-btn hidden" id="openMySpotsBtn">自分の記録<span class="record-dot hidden" id="myRecordDot"></span></button>
      <button type="button" class="glass-btn" id="soundToggleBtn" aria-pressed="false">音 OFF</button>
      <button type="button" class="glass-primary-btn" id="openUploadBtn">＋ 空を投稿する</button>
      <div class="menu-wrap">
        <button type="button" class="more-btn" id="stageMoreBtn" aria-label="その他">⋯</button>
        <div class="more-menu" id="stageMoreMenu">
          <button type="button" class="more-menu-item" id="openGuideFromMenuBtn">使い方を見る</button>
          <button type="button" class="more-menu-item" id="openReportFromMenuBtn">この写真を報告する</button>
        </div>
      </div>
    </div>
  </header>

  <!-- 操作中の左上 -->
  <div class="active-top">
    <button type="button" class="cancel-stage-btn" id="cancelStageBtn" aria-label="戻る">×</button>
    <span class="active-kind-label" id="activeKindLabel">空</span>
  </div>

  <!-- 操作中のガイド -->
  <div class="swipe-hud" id="swipeHud">
    <div class="swipe-guide-text" id="swipeGuideText">下に引っ張って紙飛行機に折り、離すと飛び立ちます</div>
    <div class="progress-track"><div class="progress-fill" id="progressFill"></div></div>
    <button type="button" class="auto-finish-btn" id="autoFinishBtn">自動で飛ばす</button>
  </div>

  <div class="stage-meta-mini" id="stageMetaMini"></div>

  <!-- 完了後のオーバーレイ -->
  <div class="after-message" id="afterMessage">
    <div class="after-main">空の彼方へ放たれました</div>
    <div class="after-breath">少しだけ、深呼吸</div>
    <div class="after-panel" id="afterPanel">
      <p>言葉は空へ放たれ、ここには残りません。</p>
      <div class="after-actions">
        <button type="button" class="glass-primary-btn" id="afterNextSpotBtn">別の空へ →</button>
        <button type="button" class="glass-btn" id="afterWriteAgainBtn">ここでまた手放す</button>
      </div>
    </div>
  </div>

  <!-- 下部フローティング操作ドック -->
  <section class="bottom-dock">
    <div class="dock-toolbar">
      <div class="filter-group" id="kindFilters">${skyFilterChipsHtml}</div>
      <div class="dock-links">
        <button class="glass-btn hidden" id="sendWindBtn" type="button" title="誰かが飛ばした飛行機雲に、そっと追い風を送ります">風を送る</button>
        <button class="glass-btn hidden" id="lastSpotBtn" type="button">前回</button>
        <button class="glass-btn" id="openStripBtn" type="button">一覧</button>
        <button class="glass-btn" id="nextSpotBtn" type="button">別の空へ →</button>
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
        <button type="submit" class="glass-primary-btn" id="releaseSubmitBtn">この空に飛ばす</button>
      </div>
      <div class="release-error" id="releaseError" role="alert"></div>
      <div class="release-hint">
        <span>言葉は送信・保存せず、飛び立った回数と方向だけを匿名で記録します。</span>
        <span id="charCount">0 / 250</span>
      </div>
    </form>
  </section>

  <!-- 空の一覧モーダル -->
  <div class="modal-backdrop" id="stripModal">
    <div class="modal" style="max-width: 580px;">
      <div class="modal-header">
        <h2 id="stripModalTitle">空の一覧</h2>
        <button class="close-btn" id="closeStripBtn" aria-label="閉じる">×</button>
      </div>
      <section class="spot-strip" id="spotStrip"></section>
    </div>
  </div>

  <!-- 空を投稿するモーダル -->
  <div class="modal-backdrop" id="uploadModal">
    <div class="modal">
      <div class="modal-header">
        <h2>空が見える写真を投稿する</h2>
        <button class="close-btn" id="closeUploadBtn" aria-label="閉じる">×</button>
      </div>
      <div class="warn-box">
        投稿前の確認：空が上半分〜7割ほど入った風景写真も投稿できます。人・看板・自宅や学校など正確な場所が特定できるものが写っていないかご確認ください。位置情報（EXIF）はブラウザ経由の投稿時に自動で削除され、選んだ範囲のみ表示されます。
      </div>
      <form id="uploadForm">
        <div class="field">
          <label>1. 空が見える写真（必須・風景も可）</label>
          <div class="photo-actions">
            <button type="button" class="primary-btn" id="startCameraBtn">カメラで撮る</button>
            <label for="photoInput" class="ghost-btn" style="display:inline-block;margin:0;font-weight:400;">写真を選ぶ</label>
            <span class="file-name" id="fileNameLabel"></span>
            <input type="file" id="photoInput" class="file-input-hidden" accept="image/*" />
          </div>
          <div class="camera-box" id="cameraBox">
            <video id="cameraVideo" class="camera-video" autoplay playsinline muted></video>
            <div class="camera-controls">
              <button type="button" class="glass-primary-btn" id="capturePhotoBtn">撮影する</button>
              <button type="button" class="glass-btn" id="stopCameraBtn">キャンセル</button>
            </div>
          </div>
          <div class="camera-error" id="cameraError"></div>
          <img id="previewImg" class="preview-img" alt="プレビュー" />
          <div class="field-hint" id="detectStatus">撮影または選択すると、上半分（空）の色から種類を自動判定します。</div>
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

  <!-- 自分の記録モーダル -->
  <div class="modal-backdrop" id="mySpotsModal">
    <div class="modal">
      <div class="modal-header">
        <h2>自分の記録</h2>
        <button class="close-btn" id="closeMySpotsBtn" aria-label="閉じる">×</button>
      </div>
      <div class="field-hint" style="margin-bottom: 14px;">
        ※ この端末の匿名IDだけで回数のみ集計されます。書いた言葉は保存されません。
      </div>
      <div id="myPlanesSection" class="hidden">
        <div class="record-section-title">飛ばした紙飛行機</div>
        <div class="record-summary-card" id="myPlanesSummary">読み込み中…</div>
      </div>
      <div id="mySpotsSection">
        <div class="record-section-title">差し出した空</div>
        <div class="my-spots-list" id="mySpotsList"></div>
      </div>
    </div>
  </div>

  <!-- 初回ガイドモーダル -->
  <div class="modal-backdrop" id="guideModal">
    <div class="modal guide-modal">
      <div class="modal-header">
        <h2 class="guide-title-serif">Sora Note の使い方</h2>
        <button class="close-btn" id="closeGuideBtn" aria-label="閉じる">×</button>
      </div>
      <p class="guide-lead">誰かが撮った空に、いま手放したい言葉を紙飛行機にして飛ばす場所です。</p>
      <ol class="guide-steps">
        <li class="guide-step">
          <span class="guide-num">1</span>
          <div class="guide-step-body">
            <span class="guide-step-title">言葉を書く</span>
            <span class="guide-step-desc">下の欄に少しだけ書いて「この空に飛ばす」を押すと、空の色になじむ紙に映ります。</span>
          </div>
        </li>
        <li class="guide-step">
          <span class="guide-num">2</span>
          <div class="guide-step-body">
            <span class="guide-step-title">折って飛ばす</span>
            <span class="guide-step-desc">紙をゆっくり下へ引っ張ると紙飛行機に折れます。離すと空へ飛んで消え、飛行機雲が薄く残ります。</span>
          </div>
        </li>
        <li class="guide-step">
          <span class="guide-num">3</span>
          <div class="guide-step-body">
            <span class="guide-step-title">そっと追い風を送る</span>
            <span class="guide-step-desc">空に残った飛行機雲の丸をタップするか「風を送る」を押すと、誰かの1機に応援の回数だけが届きます。空を投稿するか1機飛ばすと、右上の「自分の記録」から回数を見られます。</span>
          </div>
        </li>
      </ol>
      <div class="guide-note">※書いた言葉やGPS等の位置情報は、サーバーには一切送信・保存されません。</div>
      <button type="button" class="primary-btn" id="startGuideBtn" style="width: 100%; padding: 11px;">はじめる</button>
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

    const KEY_INTRO_SEEN = 'sora_note_guide_seen_v1';
    const KEY_MY_SPOTS = 'sora_note_my_spot_ids';
    const KEY_MY_PLANES = 'sora_note_my_plane_ids';
    const KEY_SEEN_SPOT_WINDS = 'sora_note_seen_spot_winds';
    const KEY_SEEN_PLANE_WINDS = 'sora_note_seen_plane_winds';
    const KEY_LAST_RELEASED_SPOT = 'sora_note_last_spot_id';
    const KEY_REPORTED_SPOTS = 'sora_note_reported_spot_ids';
    const MAX_MY_PLANES = 20;

    let allSpots = [];
    let filterKind = 'all';
    let currentIndex = 0;
    let soundEnabled = false;
    let audioCtx = null;

    let stageState = 'idle';
    let activeSession = null;
    let afterTimer = null;
    let contrailTargets = [];
    let boostedTrailIndices = new Set();
    let boostingTrails = new Map();
    let fadingInTrails = new Map();
    let localLaunchedTrailBySpot = new Map();
    let contrailPulseRaf = null;

    let uploadImageDataUrl = null;
    let uploadDetectedRgb = null;
    let uploadKind = null;
    let cameraStream = null;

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
    function readJsonObject(key) {
      try {
        const parsed = JSON.parse(localStorage.getItem(key) || '{}');
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
      } catch {
        return {};
      }
    }
    function writeJsonObject(key, obj) {
      try {
        localStorage.setItem(key, JSON.stringify(obj));
      } catch {}
    }
    function getMySpotIds() { return readJsonArray(KEY_MY_SPOTS); }
    function addMySpotId(id) { addUniqueId(KEY_MY_SPOTS, id); }
    function getMyPlaneIds() { return readJsonArray(KEY_MY_PLANES); }
    function addMyPlaneId(id) {
      if (!id) return;
      const list = readJsonArray(KEY_MY_PLANES).filter((x) => x !== id);
      list.push(id);
      const trimmed = list.slice(-MAX_MY_PLANES);
      try {
        localStorage.setItem(KEY_MY_PLANES, JSON.stringify(trimmed));
      } catch {}
    }
    let hasUnseenPlaneWind = false;
    function updateMyRecordButton() {
      const mySpotIds = getMySpotIds();
      const myPlaneIds = getMyPlaneIds();
      const hasAnySpot = mySpotIds.some((id) => allSpots.some((s) => s.id === id));
      const hasAnyPlane = myPlaneIds.length > 0;
      document.getElementById('openMySpotsBtn').classList.toggle('hidden', !(hasAnySpot || hasAnyPlane));

      const seenSpots = readJsonObject(KEY_SEEN_SPOT_WINDS);
      const hasUnseenSpotWind = allSpots.some(
        (s) => mySpotIds.includes(s.id) && (s.windCount || 0) > (Number(seenSpots[s.id]) || 0)
      );
      const dot = document.getElementById('myRecordDot');
      if (dot) dot.classList.toggle('hidden', !(hasUnseenSpotWind || hasUnseenPlaneWind));
    }
    async function refreshMyPlanesUnseenDot() {
      const myPlaneIds = getMyPlaneIds();
      if (!myPlaneIds.length) {
        hasUnseenPlaneWind = false;
        updateMyRecordButton();
        return;
      }
      try {
        const res = await fetch('/api/planes/summary?ids=' + encodeURIComponent(myPlaneIds.join(',')));
        if (!res.ok) return;
        const data = await res.json();
        const planes = Array.isArray(data.planes) ? data.planes : [];
        const seen = readJsonObject(KEY_SEEN_PLANE_WINDS);
        hasUnseenPlaneWind = planes.some((p) => (p.windCount || 0) > (Number(seen[p.id]) || 0));
        updateMyRecordButton();
      } catch {}
    }
    function getReportedSpotIds() { return readJsonArray(KEY_REPORTED_SPOTS); }
    function addReportedSpotId(id) { addUniqueId(KEY_REPORTED_SPOTS, id); }
    function getLastReleasedSpotId() { return localStorage.getItem(KEY_LAST_RELEASED_SPOT) || ''; }
    function setLastReleasedSpotId(id) { localStorage.setItem(KEY_LAST_RELEASED_SPOT, id); }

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
      } catch {}
    }

    function hashString(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return Math.abs(h);
    }

    function renderContrailFrame(spot, now) {
      const canvas = document.getElementById('contrailCanvas');
      const stage = document.getElementById('canvasStage');
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (!W || !H) return;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, W, H);

      const isNight = spot.kind === 'night';
      const isSunset = spot.kind === 'sunset';
      const rgb = isNight ? '220,232,255' : isSunset ? '255,244,234' : '255,255,255';
      const alphaBase = isNight ? 0.24 : isSunset ? 0.4 : 0.38;
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const pulse = prefersReduced ? 0.5 : (Math.sin(now * 0.002) + 1) * 0.5;

      for (const tr of contrailTargets) {
        let { sx, sy, ex, ey, cx1, cy1 } = tr;
        let trailFade = 1;
        let disperse = 0;
        let isBoosting = false;
        let fadeInAlpha = 1;

        if (tr.key && fadingInTrails.has(tr.key)) {
          const finfo = fadingInTrails.get(tr.key);
          const ft = Math.min(1, (now - finfo.startedAt) / finfo.durationMs);
          if (ft >= 1) {
            fadingInTrails.delete(tr.key);
          } else {
            fadeInAlpha = 1 - Math.pow(1 - ft, 2);
          }
        }
        trailFade *= fadeInAlpha;
        // 古い跡ほど薄くし、空が線でうるさくならないようにする
        if (typeof tr.ageAlpha === 'number') {
          trailFade *= tr.ageAlpha;
        }

        if (boostingTrails.has(tr.idx)) {
          const info = boostingTrails.get(tr.idx);
          const bt = Math.min(1, (now - info.startedAt) / info.durationMs);
          if (bt >= 1) {
            boostingTrails.delete(tr.idx);
            boostedTrailIndices.add(tr.idx);
            continue;
          }
          isBoosting = true;
          // 線ごと固まったまま動かさず、その場で幅を広げ・ぼかしを強めながら空へ溶かす
          disperse = 1 - Math.pow(1 - bt, 2);
          trailFade = Math.max(0, 1 - Math.pow(bt, 1.35));
        } else if (boostedTrailIndices.has(tr.idx)) {
          continue;
        }

        ctx.save();
        ctx.globalAlpha = trailFade;

        // A: 明るい雲・朝焼けの上でも同化しないよう、背後にごく薄い暗めの影を敷く
        if (!isNight) {
          const shadowGrad = ctx.createLinearGradient(sx, sy, ex, ey);
          shadowGrad.addColorStop(0, 'rgba(25,35,50,0)');
          shadowGrad.addColorStop(0.45, 'rgba(25,35,50,0.16)');
          shadowGrad.addColorStop(1, 'rgba(25,35,50,0)');
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(cx1, cy1, ex, ey);
          ctx.strokeStyle = shadowGrad;
          ctx.lineWidth = 5.2 + disperse * 10;
          ctx.lineCap = 'round';
          ctx.shadowColor = 'rgba(20,30,45,0.22)';
          ctx.shadowBlur = 7 + disperse * 12;
          ctx.stroke();
        }

        const grad = ctx.createLinearGradient(sx, sy, ex, ey);
        grad.addColorStop(0, 'rgba(' + rgb + ',0)');
        grad.addColorStop(0.45, 'rgba(' + rgb + ',' + alphaBase + ')');
        grad.addColorStop(1, 'rgba(' + rgb + ',0)');
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cx1, cy1, ex, ey);
        ctx.strokeStyle = grad;
        ctx.lineWidth = (isNight ? 2.6 : 3.0) + disperse * 11;
        ctx.lineCap = 'round';
        ctx.shadowColor = isNight ? 'rgba(210,228,255,0.45)' : 'rgba(255,255,255,0.35)';
        ctx.shadowBlur = (isNight ? 8 : 5) + disperse * 14;
        ctx.stroke();

        // C: タップして応援できる終点の丸と輪（応援開始と同時に両方消す／出現直後や古い線は出さない）
        if (!isBoosting && fadeInAlpha > 0.35 && tr.showDot !== false) {
          ctx.shadowColor = isNight ? 'rgba(210,228,255,0.55)' : 'rgba(20,30,45,0.48)';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.arc(ex, ey, 2.7, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(' + rgb + ',' + (isNight ? 0.72 : 0.8) + ')';
          ctx.fill();

          const ringR = 6.5 + pulse * 3.8;
          const ringAlpha = 0.16 + (1 - pulse) * 0.24;
          ctx.beginPath();
          ctx.arc(ex, ey, ringR, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(' + rgb + ',' + ringAlpha.toFixed(3) + ')';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function drawContrailRemnants(spot) {
      if (contrailPulseRaf) {
        cancelAnimationFrame(contrailPulseRaf);
        contrailPulseRaf = null;
      }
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
      contrailTargets = [];

      if (!spot || !spot.releaseCount) return;
      const minKeep = 4;
      const maxVisible = 8;
      const maxAgeMs = 24 * 60 * 60 * 1000;
      const nowMs = Date.now();
      const rawPlanes = Array.isArray(spot.recentPlanes) ? spot.recentPlanes.slice() : [];
      // 4本を超えたときのみ、24時間経過した古いものから順に取り除く
      while (rawPlanes.length > minKeep) {
        const oldest = rawPlanes[0];
        const ts = oldest && oldest.createdAt ? Date.parse(oldest.createdAt) : NaN;
        if (!Number.isFinite(ts) || nowMs - ts >= maxAgeMs) {
          rawPlanes.shift();
        } else {
          break;
        }
      }
      const planes = rawPlanes.slice(-maxVisible);
      const dirs = Array.isArray(spot.recentDirections) ? spot.recentDirections.slice(-maxVisible) : [];
      const trailCount = Math.min(maxVisible, Math.max(planes.length, dirs.length, Math.min(minKeep, spot.releaseCount)));
      const baseSeed = hashString(spot.id);
      const localArc = localLaunchedTrailBySpot.get(spot.id) || null;

      for (let i = 0; i < trailCount; i++) {
        const planeOffset = i - (trailCount - planes.length);
        const plane = planeOffset >= 0 && planeOffset < planes.length ? planes[planeOffset] : null;
        const stableKey = plane && plane.id ? plane.id : (spot.id + '-slot-' + i);
        const seed = plane && plane.id ? hashString(plane.id) : (baseSeed + i * 7919) % 10000;
        const r1 = (seed % 100) / 100;
        const r2 = ((seed * 3) % 100) / 100;
        const r3 = ((seed * 7) % 100) / 100;

        // 最新3本は濃さそのまま、それより古いものは段階的に薄くする。丸は最新4本のみ。
        const fromNewest = trailCount - 1 - i;
        const ageAlpha = fromNewest < 3 ? 1 : Math.max(0.26, 1 - (fromNewest - 2) * 0.18);
        const showDot = fromNewest < 4;

        const isLocalMatch =
          localArc &&
          ((plane && localArc.planeId && plane.id === localArc.planeId) ||
            (!plane && i === trailCount - 1) ||
            (i === trailCount - 1 && !localArc.planeId));

        let sx, sy, ex, ey, cx1, cy1;
        if (isLocalMatch) {
          sx = localArc.sx * W;
          sy = localArc.sy * H;
          cx1 = localArc.cx1 * W;
          cy1 = localArc.cy1 * H;
          ex = localArc.ex * W;
          ey = localArc.ey * H;
        } else if (plane && typeof plane.direction === 'number') {
          const dir = Math.max(-1, Math.min(1, plane.direction));
          sx = W * (0.5 + (r1 - 0.5) * 0.1);
          sy = H * (0.48 + (r2 - 0.5) * 0.1);
          const marginX = W * 0.14;
          const rawEx = W * 0.5 + dir * W * (0.32 + r3 * 0.08) + (Math.abs(dir) < 0.08 ? (r1 - 0.5) * W * 0.08 : 0);
          ex = Math.max(marginX, Math.min(W - marginX, rawEx));
          ey = Math.max(H * 0.09, Math.min(H * 0.24, sy - H * (0.24 + r1 * 0.1)));
          cx1 = (sx + ex) / 2 + dir * W * 0.04;
          cy1 = (sy + ey) / 2 - H * (0.04 + r2 * 0.04);
        } else if (i < dirs.length && typeof dirs[i] === 'number') {
          const dir = Math.max(-1, Math.min(1, dirs[i]));
          sx = W * (0.5 + (r1 - 0.5) * 0.1);
          sy = H * (0.48 + (r2 - 0.5) * 0.1);
          const marginX = W * 0.14;
          const rawEx = W * 0.5 + dir * W * (0.32 + r3 * 0.08) + (Math.abs(dir) < 0.08 ? (r1 - 0.5) * W * 0.08 : 0);
          ex = Math.max(marginX, Math.min(W - marginX, rawEx));
          ey = Math.max(H * 0.09, Math.min(H * 0.24, sy - H * (0.24 + r1 * 0.1)));
          cx1 = (sx + ex) / 2 + dir * W * 0.04;
          cy1 = (sy + ey) / 2 - H * (0.04 + r2 * 0.04);
        } else {
          sx = W * (0.18 + r1 * 0.54);
          sy = H * (0.32 + r2 * 0.28);
          ex = Math.min(W * 0.88, sx + W * (0.14 + r3 * 0.16));
          ey = Math.max(H * 0.09, sy - H * (0.14 + r1 * 0.14));
          cx1 = (sx + ex) / 2 - W * 0.02;
          cy1 = (sy + ey) / 2 - H * (0.04 + r2 * 0.04);
        }

        if (boostedTrailIndices.has(i)) continue;
        const resolvedKey = isLocalMatch ? localArc.key : stableKey;
        contrailTargets.push({
          idx: i,
          key: resolvedKey,
          sx,
          sy,
          ex,
          ey,
          cx1,
          cy1,
          ageAlpha,
          showDot,
          planeId: plane ? plane.id : (isLocalMatch ? localArc.planeId : null),
        });
      }

      if (!contrailTargets.length) return;
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      renderContrailFrame(spot, performance.now());

      if (!prefersReduced) {
        function pulseLoop(now) {
          const current = getCurrentSpot();
          if (!current || current.id !== spot.id || !contrailTargets.length) {
            contrailPulseRaf = null;
            return;
          }
          renderContrailFrame(spot, now);
          contrailPulseRaf = requestAnimationFrame(pulseLoop);
        }
        contrailPulseRaf = requestAnimationFrame(pulseLoop);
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

      const canvas = document.getElementById('effectCanvas');
      canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);

      const spot = getCurrentSpot();
      if (spot) requestAnimationFrame(() => drawContrailRemnants(spot));
    }

    function renderStage() {
      boostedTrailIndices = new Set();
      boostingTrails = new Map();
      fadingInTrails = new Map();
      resetToIdle();
      const spot = getCurrentSpot();
      const stageImg = document.getElementById('stageImg');
      const activeKindLabel = document.getElementById('activeKindLabel');
      const placeMain = document.getElementById('placeMain');
      const placeSub = document.getElementById('placeSub');
      const stageMetaMini = document.getElementById('stageMetaMini');
      const submitBtn = document.getElementById('releaseSubmitBtn');

      const lastId = getLastReleasedSpotId();
      document.getElementById('lastSpotBtn').classList.toggle(
        'hidden',
        !(lastId && allSpots.some((s) => s.id === lastId))
      );

      const sendWindBtn = document.getElementById('sendWindBtn');
      sendWindBtn.classList.toggle('hidden', !(spot && spot.releaseCount > 0));
      sendWindBtn.disabled = false;

      updateMyRecordButton();

      if (!spot) {
        stageImg.classList.remove('loaded');
        stageImg.removeAttribute('src');
        activeKindLabel.textContent = '';
        placeMain.textContent = '該当する空がまだありません';
        placeSub.textContent = '';
        stageMetaMini.textContent = '';
        submitBtn.disabled = true;
        drawContrailRemnants(null);
        renderStrip();
        return;
      }

      submitBtn.disabled = false;
      stageImg.onload = () => stageImg.classList.add('loaded');
      if (stageImg.getAttribute('src') !== spot.imageUrl) {
        stageImg.classList.remove('loaded');
        stageImg.src = spot.imageUrl;
      } else if (stageImg.complete) {
        stageImg.classList.add('loaded');
      }

      const kindLabel = SKY_LABELS[spot.kind] || '空';
      activeKindLabel.textContent = kindLabel;
      const areaLabel = formatSpotArea(spot);
      const placePrefix = spot.sceneTag ? areaLabel + '・' + spot.sceneTag + 'の空' : areaLabel + 'の空';
      placeMain.textContent = placePrefix + ' · ' + spot.fuzzyTime + '（' + kindLabel + '）';
      stageMetaMini.textContent = placePrefix + ' · ' + spot.fuzzyTime;

      const isMine = myIds.includes(spot.id);
      const windSuffix = spot.windCount > 0 ? '・追い風 ' + spot.windCount + '回' : '';
      if (isMine && spot.releaseCount > 0) {
        placeSub.textContent = 'あなたの空から、' + spot.releaseCount + '機の紙飛行機が飛び立ちました' + windSuffix;
      } else if (isMine) {
        placeSub.textContent = 'あなたが差し出した空';
      } else if (spot.releaseCount > 0) {
        placeSub.textContent = '誰かの飛行機雲の名残が残っています' + windSuffix;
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
      document.getElementById('stripModalTitle').textContent = '空の一覧（' + list.length + '件）';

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
          document.getElementById('stripModal').classList.remove('open');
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

    function notifyServerRelease(spot, direction, session) {
      setLastReleasedSpotId(spot.id);
      fetch('/api/spots/' + encodeURIComponent(spot.id) + '/release', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ direction }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!data) return;
          if (typeof data.releaseCount === 'number') {
            spot.releaseCount = data.releaseCount;
            if (Array.isArray(data.recentDirections)) {
              spot.recentDirections = data.recentDirections;
            }
            if (typeof data.planeId === 'string' && data.planeId) {
              addMyPlaneId(data.planeId);
              if (!Array.isArray(spot.recentPlanes)) spot.recentPlanes = [];
              spot.recentPlanes = [
                ...spot.recentPlanes,
                { id: data.planeId, spotId: spot.id, direction, windCount: 0, createdAt: new Date().toISOString() },
              ].slice(-8);
              if (session) session.launchedPlaneId = data.planeId;
              const localArc = localLaunchedTrailBySpot.get(spot.id);
              if (localArc && !localArc.planeId) {
                localArc.planeId = data.planeId;
              }
              updateMyRecordButton();
            }
            const isMine = getMySpotIds().includes(spot.id);
            document.getElementById('placeSub').textContent = isMine
              ? 'あなたの空から、' + spot.releaseCount + '機の紙飛行機が飛び立ちました'
              : '誰かの飛行機雲の名残が残っています';
            // 飛行中は急に出現させず、飛び終えた後に薄く浮かび上がらせる
            if (stageState !== 'finishing') {
              drawContrailRemnants(spot);
            }
          }
        })
        .catch(() => {});
    }

    function getPlanePalette(kind) {
      if (kind === 'night') {
        return { wingTop: [228, 236, 255], wingFold: [165, 182, 215], trail: [220, 232, 255], glow: 'rgba(205, 224, 255, 0.65)' };
      }
      if (kind === 'sunset') {
        return { wingTop: [255, 242, 230], wingFold: [224, 194, 178], trail: [255, 232, 214], glow: 'rgba(80, 40, 25, 0.3)' };
      }
      return { wingTop: [255, 255, 255], wingFold: [190, 200, 214], trail: [255, 255, 255], glow: 'rgba(0, 0, 0, 0.28)' };
    }

    function getMaxPull(H) {
      return Math.max(120, Math.min(250, H * 0.3));
    }
    function foldClamp(v) { return Math.max(0, Math.min(1, v)); }
    function foldEase(v) { const t = foldClamp(v); return t * t * (3 - 2 * t); }
    function tintRgb(base, avg, amount) {
      return [
        Math.round(lerp(base[0], avg.r, amount)),
        Math.round(lerp(base[1], avg.g, amount)),
        Math.round(lerp(base[2], avg.b, amount)),
      ];
    }

    function buildPaperSheet(text, W, avg) {
      const dpr = window.devicePixelRatio || 1;
      const pw = Math.round(Math.min(220, Math.max(176, W * 0.48)));
      const pad = 15;
      const charLen = Array.from(text).length;
      const fontSize = charLen > 50 ? 14 : 15;
      const lineH = 24;
      const font = '500 ' + fontSize + 'px "Shippori Mincho", "Hiragino Mincho ProN", "Yu Mincho", "YuMincho", "Noto Serif JP", serif';
      const measure = document.createElement('canvas').getContext('2d');
      measure.font = font;
      const lines = wrapText(measure, text, pw - pad * 2, 7);
      const ph = Math.max(Math.round(pw * 0.54), lines.length * lineH + pad * 2);

      const paperRgb = tintRgb([250, 248, 243], avg, 0.14);
      const backRgb = tintRgb([232, 230, 224], avg, 0.18);
      const flapRgb = tintRgb([218, 215, 208], avg, 0.2);
      const inkRgb = tintRgb([36, 40, 48], avg, 0.08);

      const pc = document.createElement('canvas');
      pc.width = Math.round(pw * dpr);
      pc.height = Math.round(ph * dpr);
      const p = pc.getContext('2d');
      p.scale(dpr, dpr);
      p.fillStyle = 'rgba(' + paperRgb[0] + ',' + paperRgb[1] + ',' + paperRgb[2] + ',0.96)';
      p.fillRect(0, 0, pw, ph);
      p.strokeStyle = 'rgba(0, 0, 0, 0.05)';
      p.lineWidth = 1;
      p.strokeRect(0.5, 0.5, pw - 1, ph - 1);
      p.fillStyle = 'rgba(' + inkRgb[0] + ',' + inkRgb[1] + ',' + inkRgb[2] + ',0.96)';
      p.font = font;
      p.textBaseline = 'top';
      const top = (ph - lines.length * lineH) / 2 + 2;
      lines.forEach((line, i) => p.fillText(line, pad, top + i * lineH));

      return {
        canvas: pc,
        pw,
        ph,
        paperRgb,
        backRgb,
        flapRgb,
        backColor: 'rgba(' + backRgb[0] + ',' + backRgb[1] + ',' + backRgb[2] + ',0.92)',
        flapColor: 'rgba(' + flapRgb[0] + ',' + flapRgb[1] + ',' + flapRgb[2] + ',0.94)',
      };
    }

    function drawFoldingPaper(ctx, s, x, y, p, aim) {
      const pc = s.paper.canvas;
      const pw = s.paper.pw;
      const ph = s.paper.ph;
      const f1 = foldEase(p / 0.38);
      const f2 = foldEase((p - 0.38) / 0.34);
      const f3 = foldEase((p - 0.72) / 0.23);
      if (p >= 0.95) return;

      const shrink = lerp(1, 0.88, f1 * 0.5 + f2 * 0.5) * lerp(1, 37 / ph, f3);
      const idleTilt = -0.026;
      const tilt = lerp(idleTilt, aim + Math.PI / 2, f2);
      const halfW = pw / 2;
      const halfH = ph / 2;

      ctx.save();
      ctx.globalAlpha = 1;
      ctx.translate(x, y);
      ctx.rotate(tilt);
      ctx.scale(shrink * (1 - 0.68 * f3), shrink);

      if (f2 <= 0) {
        ctx.translate((pw / 4) * f1, 0);
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 2;
        ctx.drawImage(pc, 0, 0, pc.width / 2, pc.height, -halfW, -halfH, halfW, ph);
        ctx.restore();

        const sx = Math.cos(f1 * Math.PI);
        ctx.save();
        ctx.scale(sx, 1);
        if (sx > 0) {
          if (f1 < 0.02) {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
            ctx.shadowBlur = 10;
            ctx.shadowOffsetY = 2;
          }
          ctx.drawImage(pc, pc.width / 2, 0, pc.width / 2, pc.height, 0, -halfH, halfW, ph);
          ctx.shadowColor = 'transparent';
          ctx.fillStyle = 'rgba(0, 0, 0, ' + ((1 - sx) * 0.08).toFixed(3) + ')';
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
        const w2 = pw / 4;
        const d = f2 * w2;
        // 最終段階（f3）で底辺の両端を少し内へ絞り、飛ぶ紙飛行機の尾翼シルエットへ滑らかに繋ぐ
        const tailNotch = f3 * (ph * 0.2);
        const wingPinch = f3 * (w2 * 0.08);
        ctx.shadowColor = 'rgba(0, 0, 0, 0.12)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = s.paper.backColor;
        ctx.beginPath();
        ctx.moveTo(-w2 + d, -halfH);
        ctx.lineTo(w2 - d, -halfH);
        ctx.lineTo(w2, -halfH + d);
        ctx.lineTo(w2 - wingPinch, halfH);
        ctx.lineTo(0, halfH - tailNotch);
        ctx.lineTo(-w2 + wingPinch, halfH);
        ctx.lineTo(-w2, -halfH + d);
        ctx.closePath();
        ctx.fill();

        ctx.shadowColor = 'transparent';
        // 紙を折り込んだ後も、完成直前まで言葉が内側からうっすら透けて見えるようにする
        const ghostAlpha = Math.max(0, 0.44 * (1 - f2 * 0.45) * (1 - f3 * 0.88));
        if (ghostAlpha > 0.02) {
          ctx.save();
          ctx.clip();
          ctx.globalAlpha = ghostAlpha;
          ctx.drawImage(pc, 0, 0, pc.width / 2, pc.height, -w2, -halfH, w2 * 2, ph);
          ctx.restore();
        }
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

      document.getElementById('afterPanel').classList.remove('visible');
      document.getElementById('afterMessage').classList.remove('visible');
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
      const sessionRef = activeSession;
      if (document.fonts && document.fonts.load) {
        const fontSpec = '500 15px "Shippori Mincho"';
        Promise.race([
          document.fonts.load(fontSpec, text),
          new Promise((resolve) => setTimeout(resolve, 350)),
        ])
          .then(() => {
            if (activeSession === sessionRef && sessionRef.phase === 'pull' && document.fonts.check(fontSpec, text)) {
              sessionRef.paper = buildPaperSheet(text, W, avg);
            }
          })
          .catch(() => {});
      }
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
      localLaunchedTrailBySpot.delete(s.spot.id);
      notifyServerRelease(s.spot, direction, s);
    }

    function drawSleekPlane(ctx, px, py, angle, scale, alpha, blendToSky, avg, palette, paper) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(px, py);
      ctx.rotate(angle);
      ctx.scale(scale, scale);

      // 折っていた紙と同じ色を使い、飛び立つ瞬間だけすり替わって見える違和感をなくす
      const baseTop = paper ? paper.backRgb : palette.wingTop;
      const baseFold = paper ? paper.flapRgb : palette.wingFold;
      const wr = Math.round(lerp(baseTop[0], avg.r, blendToSky * 0.65));
      const wg = Math.round(lerp(baseTop[1], avg.g, blendToSky * 0.65));
      const wb = Math.round(lerp(baseTop[2], avg.b, blendToSky * 0.65));
      const sr = Math.round(lerp(baseFold[0], avg.r, blendToSky * 0.7));
      const sg = Math.round(lerp(baseFold[1], avg.g, blendToSky * 0.7));
      const sb = Math.round(lerp(baseFold[2], avg.b, blendToSky * 0.7));

      ctx.shadowColor = palette.glow;
      ctx.shadowBlur = blendToSky < 0.8 ? 10 : 3;
      ctx.shadowOffsetY = 1.5;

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
        s.pullY = Math.min(maxPull, Math.max(0, s.pullY) + maxPull / 140);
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

        // 折り切るまで紙のアニメーションだけを100%で描き、二重に重なるシルエットを出さない
        if (p < 0.95) {
          drawFoldingPaper(ctx, s, x, y, p, aimAngle);
        } else {
          drawSleekPlane(ctx, x, y, aimAngle, 0.95, 1, 0, avg, palette, s.paper);
        }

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
        drawSleekPlane(ctx, pos.x, pos.y, angle, scale, alpha, rawT, avg, palette, s.paper);

        if (rawT >= 1) {
          ctx.clearRect(0, 0, W, H);
          const midPt = evalCurve(0.42);
          const ctrlPt = evalCurve(0.7);
          const endPt = evalCurve(0.96);
          const localKey = 'local-' + s.spot.id + '-' + Date.now();
          localLaunchedTrailBySpot.set(s.spot.id, {
            key: localKey,
            planeId: s.launchedPlaneId || null,
            sx: midPt.x / W,
            sy: midPt.y / H,
            cx1: ctrlPt.x / W,
            cy1: ctrlPt.y / H,
            ex: endPt.x / W,
            ey: endPt.y / H,
          });
          fadingInTrails.set(localKey, {
            startedAt: performance.now(),
            durationMs: prefersReduced ? 400 : 1800,
          });
          drawContrailRemnants(s.spot);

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
    });

    function finishPointerDrag() {
      document.body.classList.remove('dragging-lock');
      if (!activeSession || stageState !== 'interactive') return;
      const s = activeSession;
      if (!s.dragging) return;
      s.dragging = false;

      const maxPull = getMaxPull(s.H);
      if (s.pullY >= maxPull * 0.85) {
        s.pullY = maxPull;
        s.launchPending = true;
      } else {
        s.springBack = true;
      }
    }

    canvasStageEl.addEventListener('pointerup', finishPointerDrag);
    canvasStageEl.addEventListener('pointercancel', finishPointerDrag);

    document.getElementById('autoFinishBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      if (activeSession && stageState === 'interactive') activeSession.autoFinishing = true;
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
      if (pickRandom) currentIndex = pickRandomIndex(getFilteredSpots());
      renderStage();
      refreshMyPlanesUnseenDot();
    }

    function encodeSourceToPhoto(source, srcW, srcH) {
      const maxSide = 1600;
      const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
      const outW = Math.max(1, Math.round(srcW * scale));
      const outH = Math.max(1, Math.round(srcH * scale));
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(source, 0, 0, outW, outH);

      // 上半分（空がある領域）のみの色から空の種類を自動判定
      const sampleH = Math.max(1, Math.round(outH * 0.5));
      const data = ctx.getImageData(0, 0, outW, sampleH).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < data.length; i += 24) {
        r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
      }
      return {
        dataUrl: canvas.toDataURL('image/jpeg', 0.82),
        rgb: { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n) },
      };
    }

    function processPhoto(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => {
          const img = new Image();
          img.onerror = reject;
          img.onload = () => resolve(encodeSourceToPhoto(img, img.width, img.height));
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    async function applyPreparedPhoto(dataUrl, rgb) {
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
    }

    function stopCamera() {
      if (cameraStream) {
        cameraStream.getTracks().forEach((t) => t.stop());
        cameraStream = null;
      }
      const video = document.getElementById('cameraVideo');
      video.srcObject = null;
      document.getElementById('cameraBox').classList.remove('open');
    }

    document.getElementById('startCameraBtn').addEventListener('click', async () => {
      const errEl = document.getElementById('cameraError');
      errEl.textContent = '';
      errEl.classList.remove('visible');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        errEl.textContent = 'この環境ではカメラを起動できません。「写真を選ぶ」をお使いください。';
        errEl.classList.add('visible');
        return;
      }
      try {
        stopCamera();
        cameraStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        const video = document.getElementById('cameraVideo');
        video.srcObject = cameraStream;
        document.getElementById('cameraBox').classList.add('open');
      } catch {
        errEl.textContent = 'カメラの利用が許可されませんでした。ブラウザ設定を確認するか、「写真を選ぶ」をお使いください。';
        errEl.classList.add('visible');
      }
    });

    document.getElementById('stopCameraBtn').addEventListener('click', stopCamera);

    document.getElementById('capturePhotoBtn').addEventListener('click', async () => {
      const video = document.getElementById('cameraVideo');
      if (!video.videoWidth || !video.videoHeight) return;
      const { dataUrl, rgb } = encodeSourceToPhoto(video, video.videoWidth, video.videoHeight);
      stopCamera();
      document.getElementById('fileNameLabel').textContent = 'カメラで撮影';
      try {
        await applyPreparedPhoto(dataUrl, rgb);
      } catch {
        alert('画像の処理に失敗しました。');
      }
    });

    function selectUploadKind(kind) {
      uploadKind = kind;
      document.querySelectorAll('[data-upload-kind]').forEach((btn) => {
        btn.classList.toggle('selected', btn.dataset.uploadKind === kind);
      });
    }

    function openGuideModal() {
      document.getElementById('guideModal').classList.add('open');
    }
    function closeGuideModal() {
      try { localStorage.setItem(KEY_INTRO_SEEN, '1'); } catch {}
      document.getElementById('guideModal').classList.remove('open');
    }
    if (!localStorage.getItem(KEY_INTRO_SEEN)) {
      openGuideModal();
    }
    document.getElementById('closeGuideBtn').addEventListener('click', closeGuideModal);
    document.getElementById('startGuideBtn').addEventListener('click', closeGuideModal);
    document.getElementById('openGuideFromMenuBtn').addEventListener('click', () => {
      document.getElementById('stageMoreMenu').classList.remove('open');
      openGuideModal();
    });

    const soundBtn = document.getElementById('soundToggleBtn');
    soundBtn.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      soundBtn.textContent = soundEnabled ? '音 ON' : '音 OFF';
      soundBtn.classList.toggle('active', soundEnabled);
      soundBtn.setAttribute('aria-pressed', String(soundEnabled));
      if (soundEnabled) playConfirmChime();
    });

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

    document.getElementById('openStripBtn').addEventListener('click', () => {
      renderStrip();
      document.getElementById('stripModal').classList.add('open');
    });
    document.getElementById('closeStripBtn').addEventListener('click', () => {
      document.getElementById('stripModal').classList.remove('open');
    });

    function playTailwindBreeze(spot, target) {
      const stage = document.getElementById('canvasStage');
      const canvas = document.getElementById('effectCanvas');
      const dpr = window.devicePixelRatio || 1;
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (!W || !H) return;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const totalMs = prefersReduced ? 600 : 2400;
      const startAt = performance.now();
      const rgb = spot.kind === 'night' ? '220,232,255' : spot.kind === 'sunset' ? '255,240,226' : '255,255,255';
      // 選んだ飛行機雲の終点（または中央上部）へ、手前（下）から奥へ吹き抜ける
      const vx = target ? target.ex : W * 0.5;
      const vy = target ? target.ey : H * 0.12;
      const startSpread = target ? 0.24 : 0.36;
      const baseCenter = target ? Math.max(0.2, Math.min(0.8, target.sx / W)) : 0.5;
      const streams = [
        { x0: baseCenter - startSpread, delay: 0.0, w: 2.2, len: 0.24 },
        { x0: baseCenter - startSpread * 0.55, delay: 0.06, w: 1.9, len: 0.28 },
        { x0: baseCenter - startSpread * 0.18, delay: 0.12, w: 2.4, len: 0.30 },
        { x0: baseCenter + startSpread * 0.18, delay: 0.04, w: 2.0, len: 0.26 },
        { x0: baseCenter + startSpread * 0.55, delay: 0.15, w: 1.8, len: 0.27 },
        { x0: baseCenter + startSpread, delay: 0.09, w: 2.2, len: 0.23 },
      ];

      function pointAt(x0, z) {
        const p = 1 - Math.pow(1 - z, 1.85);
        return {
          x: lerp(W * x0, vx, p * 0.88),
          y: lerp(H * 0.94, vy, p),
        };
      }

      const avg = samplePhotoColor(document.getElementById('stageImg'));
      const palette = getPlanePalette(spot.kind);
      const miniTrail = [];
      const miniTotalMs = prefersReduced ? 700 : 3000;
      const dx = target ? target.ex - target.sx : 0;
      const dy = target ? target.ey - target.sy : -H * 0.2;
      const dirLen = Math.hypot(dx, dy) || 1;
      const ux = dx / dirLen;
      const uy = Math.min(-0.35, dy / dirLen);
      const mp0 = target ? { x: target.ex, y: target.ey } : null;
      const mp1 = mp0 ? { x: Math.max(W * 0.08, Math.min(W * 0.92, mp0.x + ux * W * 0.12)), y: Math.max(H * 0.08, mp0.y + uy * H * 0.18) } : null;
      const mp2 = mp0 ? { x: Math.max(W * 0.08, Math.min(W * 0.92, mp0.x + ux * W * 0.22 - W * 0.02)), y: Math.max(H * 0.04, mp0.y + uy * H * 0.34) } : null;

      function evalMini(u) {
        const inv = 1 - u;
        return {
          x: inv * inv * mp0.x + 2 * inv * u * mp1.x + u * u * mp2.x,
          y: inv * inv * mp0.y + 2 * inv * u * mp1.y + u * u * mp2.y,
        };
      }

      function frame(now) {
        if (stageState !== 'idle') return;
        const t = Math.min(1, (now - startAt) / totalMs);
        const mt = Math.min(1, (now - startAt) / miniTotalMs);
        ctx.clearRect(0, 0, W, H);

        for (const st of streams) {
          const lt = (t - st.delay) / (1 - st.delay);
          if (lt <= 0 || lt >= 1) continue;
          const headZ = Math.min(1, lt * 1.15);
          const tailZ = Math.max(0, headZ - st.len * (1 - lt * 0.45));
          const a = pointAt(st.x0, tailZ);
          const b = pointAt(st.x0, headZ);
          const alpha = Math.sin(lt * Math.PI) * 0.4;

          const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
          grad.addColorStop(0, 'rgba(' + rgb + ',0)');
          grad.addColorStop(0.55, 'rgba(' + rgb + ',' + alpha.toFixed(3) + ')');
          grad.addColorStop(1, 'rgba(' + rgb + ',0)');

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(
            lerp(a.x, b.x, 0.5) + (st.x0 - baseCenter) * 18 * (1 - lt),
            lerp(a.y, b.y, 0.5),
            b.x,
            b.y
          );
          ctx.strokeStyle = grad;
          ctx.lineWidth = Math.max(0.6, st.w * (1 - lt * 0.65));
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.restore();
        }

        // 丸の位置から小さな紙飛行機が出て、もう一度空の奥へ飛び立つ
        if (mp0 && mt < 1) {
          const ease = 1 - Math.pow(1 - mt, 2.0);
          const pos = evalMini(ease);
          const next = evalMini(Math.min(1, ease + 0.02));
          const angle = Math.atan2(next.y - pos.y, next.x - pos.x);
          miniTrail.push({ x: pos.x, y: pos.y });
          if (miniTrail.length > 42) miniTrail.shift();

          for (let i = 1; i < miniTrail.length; i++) {
            const pA = miniTrail[i - 1];
            const pB = miniTrail[i];
            const r = i / miniTrail.length;
            ctx.beginPath();
            ctx.moveTo(pA.x, pA.y);
            ctx.lineTo(pB.x, pB.y);
            ctx.strokeStyle =
              'rgba(' + palette.trail[0] + ',' + palette.trail[1] + ',' + palette.trail[2] + ',' +
              (r * 0.42 * (1 - mt * 0.72)).toFixed(3) + ')';
            ctx.lineWidth = Math.max(0.5, r * 1.6 * (1 - ease * 0.65));
            ctx.stroke();
          }

          const miniScale = Math.max(0.06, 0.58 * Math.pow(1 - ease, 1.35));
          const miniAlpha = mt > 0.75 ? Math.max(0, (1 - mt) / 0.25) : Math.min(1, mt / 0.1);
          drawSleekPlane(ctx, pos.x, pos.y, angle, miniScale, miniAlpha, mt, avg, palette, null);
        }

        if (t < 1 || (mp0 && mt < 1)) {
          requestAnimationFrame(frame);
        } else {
          ctx.clearRect(0, 0, W, H);
        }
      }

      requestAnimationFrame(frame);
    }

    function triggerWindForTrail(spot, target) {
      if (stageState !== 'idle' || !spot || !spot.releaseCount) return;
      const btn = document.getElementById('sendWindBtn');
      btn.disabled = true;
      if (target) {
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        boostingTrails.set(target.idx, {
          startedAt: performance.now(),
          durationMs: prefersReduced ? 600 : 2400,
        });
        if (!contrailPulseRaf) drawContrailRemnants(spot);
      }
      playWindSound();
      playTailwindBreeze(spot, target);
      document.getElementById('placeSub').textContent = target
        ? 'その1機に、そっと追い風を送りました'
        : 'そっと追い風を送りました';

      const windOpts = target && target.planeId
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ planeId: target.planeId }),
          }
        : { method: 'POST' };
      fetch('/api/spots/' + encodeURIComponent(spot.id) + '/wind', windOpts)
        .then((r) => r.json())
        .then((data) => {
          if (typeof data.windCount === 'number') {
            spot.windCount = data.windCount;
            if (target && target.planeId && typeof data.planeWindCount === 'number' && Array.isArray(spot.recentPlanes)) {
              const p = spot.recentPlanes.find((x) => x.id === target.planeId);
              if (p) p.windCount = data.planeWindCount;
            }
            updateMyRecordButton();
            const isMine = getMySpotIds().includes(spot.id);
            document.getElementById('placeSub').textContent = isMine
              ? 'あなたの空から、' + spot.releaseCount + '機の紙飛行機が飛び立ちました・追い風 ' + spot.windCount + '回'
              : (target ? 'その1機に追い風を送りました' : 'そっと追い風を送りました') + '（合計 ' + spot.windCount + '回）';
          }
        })
        .catch(() => {})
        .finally(() => {
          setTimeout(() => { btn.disabled = false; }, 1200);
        });
    }

    document.getElementById('sendWindBtn').addEventListener('click', () => {
      const spot = getCurrentSpot();
      const target =
        contrailTargets.find((tr) => !boostedTrailIndices.has(tr.idx) && !boostingTrails.has(tr.idx)) ||
        null;
      triggerWindForTrail(spot, target);
    });

    canvasStageEl.addEventListener('click', (e) => {
      if (stageState !== 'idle' || !contrailTargets.length) return;
      const pt = getStagePoint(e);
      let closest = null;
      let minDist = 42;
      for (const tr of contrailTargets) {
        if (boostedTrailIndices.has(tr.idx) || boostingTrails.has(tr.idx)) continue;
        const dEnd = Math.hypot(pt.x - tr.ex, pt.y - tr.ey);
        const midX = (tr.sx + tr.ex) * 0.5;
        const midY = (tr.sy + tr.ey) * 0.5;
        const dMid = Math.hypot(pt.x - midX, pt.y - midY);
        const d = Math.min(dEnd, dMid);
        if (d < minDist) {
          minDist = d;
          closest = tr;
        }
      }
      if (closest) {
        triggerWindForTrail(getCurrentSpot(), closest);
      }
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

    async function renderMySpotsModal() {
      const planesSection = document.getElementById('myPlanesSection');
      const planesSummary = document.getElementById('myPlanesSummary');
      const spotsSection = document.getElementById('mySpotsSection');
      const listEl = document.getElementById('mySpotsList');
      listEl.innerHTML = '';

      const myPlaneIds = getMyPlaneIds();
      if (myPlaneIds.length > 0) {
        planesSection.classList.remove('hidden');
        planesSummary.textContent = '読み込み中…';
        try {
          const res = await fetch('/api/planes/summary?ids=' + encodeURIComponent(myPlaneIds.join(',')));
          const data = res.ok ? await res.json() : { planes: [] };
          const planes = Array.isArray(data.planes) ? data.planes : [];
          const seenPlanes = readJsonObject(KEY_SEEN_PLANE_WINDS);
          const totalWinds = planes.reduce((sum, p) => sum + (p.windCount || 0), 0);
          let newWinds = 0;
          const nextSeenPlanes = { ...seenPlanes };
          planes.forEach((p) => {
            const cur = p.windCount || 0;
            const prev = Number(seenPlanes[p.id]) || 0;
            if (cur > prev) newWinds += cur - prev;
            nextSeenPlanes[p.id] = cur;
          });
          planesSummary.innerHTML = '';
          const text = document.createElement('span');
          text.textContent = totalWinds > 0
            ? 'これまでに飛ばした紙飛行機（直近' + myPlaneIds.length + '機）に、合計 ' + totalWinds + ' 回の追い風が届きました。'
            : 'これまでに飛ばした紙飛行機（直近' + myPlaneIds.length + '機）は、まだ追い風を待っています。';
          planesSummary.appendChild(text);
          if (newWinds > 0) {
            const badge = document.createElement('span');
            badge.className = 'record-new-badge';
            badge.textContent = '新着 +' + newWinds;
            planesSummary.appendChild(badge);
          }
          writeJsonObject(KEY_SEEN_PLANE_WINDS, nextSeenPlanes);
          hasUnseenPlaneWind = false;
        } catch {
          planesSummary.textContent = '記録の読み込みに失敗しました。';
        }
      } else {
        planesSection.classList.add('hidden');
      }

      const myIds = getMySpotIds();
      const mine = allSpots.filter((s) => myIds.includes(s.id));
      if (!mine.length) {
        spotsSection.classList.toggle('hidden', myPlaneIds.length > 0);
        if (!myPlaneIds.length) {
          listEl.textContent = 'まだこの端末から投稿した空や飛ばした紙飛行機がありません。';
        }
        updateMyRecordButton();
        return;
      }
      spotsSection.classList.remove('hidden');
      const seenSpots = readJsonObject(KEY_SEEN_SPOT_WINDS);
      const nextSeenSpots = { ...seenSpots };
      mine.forEach((spot) => {
        const curWind = spot.windCount || 0;
        const prevWind = Number(seenSpots[spot.id]) || 0;
        const diffWind = Math.max(0, curWind - prevWind);
        nextSeenSpots[spot.id] = curWind;

        const row = document.createElement('div');
        row.className = 'my-spot-row';
        const img = document.createElement('img');
        img.src = spot.imageUrl;
        img.alt = formatSpotArea(spot);
        const info = document.createElement('div');
        info.className = 'my-spot-info';
        const title = document.createElement('div');
        const prefix = spot.sceneTag
          ? formatSpotArea(spot) + '・' + spot.sceneTag + 'の空'
          : formatSpotArea(spot) + 'の空';
        title.textContent = prefix + '（' + (SKY_LABELS[spot.kind] || '空') + '・' + spot.fuzzyTime + '）';
        const count = document.createElement('div');
        count.className = 'my-spot-count';
        const windText = curWind > 0 ? '・追い風 ' + curWind + ' 回' : '';
        count.textContent =
          spot.releaseCount > 0
            ? 'ここから ' + spot.releaseCount + ' 機の紙飛行機が飛び立ちました' + windText
            : 'まだ誰も手放していません';
        if (diffWind > 0) {
          const badge = document.createElement('span');
          badge.className = 'record-new-badge';
          badge.textContent = '新着 +' + diffWind;
          count.appendChild(badge);
        }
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
      writeJsonObject(KEY_SEEN_SPOT_WINDS, nextSeenSpots);
      updateMyRecordButton();
    }

    document.getElementById('openMySpotsBtn').addEventListener('click', () => {
      renderMySpotsModal();
      document.getElementById('mySpotsModal').classList.add('open');
    });
    document.getElementById('closeMySpotsBtn').addEventListener('click', () => {
      document.getElementById('mySpotsModal').classList.remove('open');
    });

    function closeUploadModal() {
      stopCamera();
      document.getElementById('uploadModal').classList.remove('open');
    }
    document.getElementById('openUploadBtn').addEventListener('click', () => {
      document.getElementById('uploadModal').classList.add('open');
    });
    document.getElementById('closeUploadBtn').addEventListener('click', closeUploadModal);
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
        nameEl.textContent = '';
        return;
      }
      stopCamera();
      nameEl.textContent = file.name;
      try {
        const { dataUrl, rgb } = await processPhoto(file);
        await applyPreparedPhoto(dataUrl, rgb);
      } catch {
        alert('画像の読み込みに失敗しました。');
      }
    });

    document.getElementById('uploadForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!uploadImageDataUrl) {
        alert('空の写真を撮影または選択してください。');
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
        document.getElementById('fileNameLabel').textContent = '';
        document.getElementById('detectStatus').textContent = '撮影または選択すると、上半分（空）の色から種類を自動判定します。';
        document.getElementById('darkWarn').classList.remove('visible');
        selectUploadKind(null);
        uploadImageDataUrl = null;
        closeUploadModal();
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

    document.getElementById('guideModal').addEventListener('click', (e) => {
      if (e.target.id === 'guideModal') closeGuideModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      moreMenu.classList.remove('open');
      closeUploadModal();
      if (document.getElementById('guideModal').classList.contains('open')) {
        closeGuideModal();
      }
      document.getElementById('stripModal').classList.remove('open');
      document.getElementById('mySpotsModal').classList.remove('open');
      document.getElementById('reportModal').classList.remove('open');
    });

    // スマホでキーボードが出たときに下部ドックをキーボードの直上へ寄せ、空が上に見えるようにする
    const bottomDockEl = document.querySelector('.bottom-dock');
    function syncKeyboardOffset() {
      if (!window.visualViewport || !bottomDockEl) return;
      const kbHeight = Math.max(0, window.innerHeight - window.visualViewport.height - window.visualViewport.offsetTop);
      if (kbHeight > 80) {
        bottomDockEl.style.bottom = (kbHeight + 10) + 'px';
      } else {
        bottomDockEl.style.bottom = '';
      }
    }
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncKeyboardOffset);
      window.visualViewport.addEventListener('scroll', syncKeyboardOffset);
    }

    fetchSpots({ pickRandom: true });
  </script>
</body>
</html>`;
}
