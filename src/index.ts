import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { classifyNatureKind, isPhotoTooDark } from './natureAlgorithm.js';
import {
  createSpot,
  incrementReleaseCount,
  listVisibleSpots,
  reportSpot,
} from './store.js';
import {
  AREAS,
  SCENE_TAGS,
  type Area,
  type NatureSpot,
  type PublicNatureSpot,
  type SceneTag,
  type SpotKind,
} from './types.js';
import { renderHomePage } from './views/home.js';

const app = new Hono();
const VALID_AREAS = new Set<string>(AREAS);
const VALID_SCENE_TAGS = new Set<string>(SCENE_TAGS);

app.use('/samples/*', serveStatic({ root: './public' }));
app.use('/sounds/*', serveStatic({ root: './public' }));

function toFuzzyTimeJst(iso: string): string {
  const date = new Date(iso);
  const jst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const month = jst.getUTCMonth() + 1;
  const day = jst.getUTCDate();
  const startHour = Math.floor(jst.getUTCHours() / 3) * 3;
  return `${month}/${day} ${startHour}〜${startHour + 3}時`;
}

function toPublicSpot(spot: NatureSpot): PublicNatureSpot {
  return {
    id: spot.id,
    kind: spot.kind,
    imageUrl: spot.imageUrl,
    area: spot.area,
    sceneTag: spot.sceneTag,
    fuzzyTime: toFuzzyTimeJst(spot.createdAt),
    releaseCount: spot.releaseCount,
  };
}

app.get('/', (c) => {
  return c.html(renderHomePage());
});

app.get('/api/health', (c) => {
  return c.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/spots', (c) => {
  return c.json({ spots: listVisibleSpots().map(toPublicSpot) });
});

// 色(RGB)から「空」か「土」かを自力アルゴリズムで自動判定
app.post('/api/classify', async (c) => {
  const body = await c.req.json().catch(() => null);
  const rgb = body?.rgb as { r?: unknown; g?: unknown; b?: unknown } | undefined;
  if (
    !rgb ||
    typeof rgb.r !== 'number' ||
    typeof rgb.g !== 'number' ||
    typeof rgb.b !== 'number'
  ) {
    return c.json({ error: 'RGB値が不正です。' }, 400);
  }
  const kind = classifyNatureKind(rgb.r, rgb.g, rgb.b);
  const tooDark = isPhotoTooDark(rgb.r, rgb.g, rgb.b);
  return c.json({ kind, tooDark });
});

// 新しい「空」または「土」を差し出す
app.post('/api/spots', async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return c.json({ error: 'リクエスト形式が正しくありません。' }, 400);
  }

  const { imageUrl, kind, area, sceneTag, rgb } = body as {
    imageUrl?: unknown;
    kind?: unknown;
    area?: unknown;
    sceneTag?: unknown;
    rgb?: { r?: unknown; g?: unknown; b?: unknown };
  };

  if (
    typeof imageUrl !== 'string' ||
    !imageUrl.startsWith('data:image/jpeg;base64,') ||
    imageUrl.length > 2_000_000
  ) {
    return c.json({ error: 'JPEG形式の画像（2MB以内）を指定してください。' }, 400);
  }

  if (typeof area !== 'string' || !VALID_AREAS.has(area)) {
    return c.json({ error: 'エリアの指定が正しくありません。' }, 400);
  }

  let resolvedKind: SpotKind;
  if (kind === 'sky' || kind === 'soil') {
    resolvedKind = kind;
  } else if (
    rgb &&
    typeof rgb.r === 'number' &&
    typeof rgb.g === 'number' &&
    typeof rgb.b === 'number'
  ) {
    resolvedKind = classifyNatureKind(rgb.r, rgb.g, rgb.b);
  } else {
    resolvedKind = 'sky';
  }

  const resolvedSceneTag: SceneTag =
    typeof sceneTag === 'string' && VALID_SCENE_TAGS.has(sceneTag)
      ? (sceneTag as SceneTag)
      : '';

  const created = createSpot({
    kind: resolvedKind,
    imageUrl,
    area: area as Area,
    sceneTag: resolvedSceneTag,
  });

  return c.json({ spot: toPublicSpot(created) }, 201);
});

// 誰かがそっと手放したカウントを増やす（悩みテキスト自体は一切受け取らない）
app.post('/api/spots/:id/release', (c) => {
  const updated = incrementReleaseCount(c.req.param('id'));
  if (!updated) {
    return c.json({ error: '対象のスポットが見つかりません。' }, 404);
  }
  return c.json({ ok: true, releaseCount: updated.releaseCount });
});

// 写真の報告（3回で自動非表示）
app.post('/api/spots/:id/report', (c) => {
  const result = reportSpot(c.req.param('id'));
  if (!result.found) {
    return c.json({ error: '対象のスポットが見つかりません。' }, 404);
  }
  return c.json({ ok: true, hidden: result.hidden, reportCount: result.reportCount });
});

const port = Number(process.env.PORT) || 3000;

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  }
);
