import { Hono } from 'hono';
import { toFuzzyTimeJst } from './privacy.js';
import { classifySkyKind, isPhotoTooDark } from './skyAlgorithm.js';
import {
  createSpot,
  getPlanesSummary,
  incrementReleaseCount,
  incrementWindCount,
  isSupabaseEnabled,
  listRecentPlanesBySpotIds,
  listVisibleSpots,
  reportSpot,
  type SupabaseEnv,
} from './store.js';
import {
  AREAS,
  OVERSEAS_AREAS,
  REPORT_REASONS,
  SCENE_TAGS,
  SKY_KINDS,
  TAKEN_BUCKETS,
  type Area,
  type PublicPlane,
  type PublicSkySpot,
  type SceneTag,
  type SkyKind,
  type SkySpot,
  type TakenBucket,
} from './types.js';
import { renderHomePage } from './views/home.js';

export type WorkerBindings = {
  SUPABASE_URL?: string;
  SUPABASE_SECRET_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
};

const VALID_AREAS = new Set<string>(AREAS);
const VALID_OVERSEAS_AREAS = new Set<string>(OVERSEAS_AREAS);
const VALID_SCENE_TAGS = new Set<string>(SCENE_TAGS);
const VALID_TAKEN_BUCKETS = new Set<string>(TAKEN_BUCKETS);
const VALID_SKY_KINDS = new Set<string>(SKY_KINDS.map((k) => k.id));
const VALID_REPORT_REASONS = new Set<string>(REPORT_REASONS);

function getStoreEnv(bindings?: WorkerBindings): SupabaseEnv {
  return {
    url: bindings?.SUPABASE_URL,
    key: bindings?.SUPABASE_SECRET_KEY || bindings?.SUPABASE_SERVICE_ROLE_KEY,
  };
}

function toPublicSpot(spot: SkySpot, recentPlanes?: PublicPlane[]): PublicSkySpot {
  return {
    id: spot.id,
    kind: spot.kind,
    imageUrl: spot.imageUrl,
    area: spot.area,
    country: spot.country,
    sceneTag: spot.sceneTag,
    fuzzyTime: spot.takenBucket || toFuzzyTimeJst(spot.createdAt),
    releaseCount: spot.releaseCount,
    recentDirections: spot.recentDirections,
    recentPlanes: recentPlanes || [],
    windCount: spot.windCount,
  };
}

export function createApp(): Hono<{ Bindings: WorkerBindings }> {
  const app = new Hono<{ Bindings: WorkerBindings }>();

  app.get('/', (c) => {
    return c.html(renderHomePage());
  });

  app.get('/api/health', (c) => {
    const env = getStoreEnv(c.env);
    return c.json({
      status: 'ok',
      storage: isSupabaseEnabled(env) ? 'supabase' : 'memory',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/spots', async (c) => {
    try {
      const env = getStoreEnv(c.env);
      const list = await listVisibleSpots(env);
      const recentPlanesMap = await listRecentPlanesBySpotIds(
        list.map((s) => s.id),
        env
      );
      return c.json({
        spots: list.map((s) => toPublicSpot(s, recentPlanesMap.get(s.id))),
      });
    } catch (err) {
      console.error(err);
      return c.json({ error: 'データの取得に失敗しました。' }, 500);
    }
  });

  // 自分が飛ばした紙飛行機（匿名IDのみ）が受け取った追い風回数を取得する
  app.get('/api/planes/summary', async (c) => {
    try {
      const idsParam = c.req.query('ids') || '';
      const ids = idsParam
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (ids.length === 0) {
        return c.json({ planes: [] });
      }
      const planes = await getPlanesSummary(ids, getStoreEnv(c.env));
      return c.json({ planes });
    } catch (err) {
      console.error(err);
      return c.json({ error: '記録の取得に失敗しました。' }, 500);
    }
  });

  // 色(RGB)から空の種類（青空/夕空・朝焼け/曇り空/夜空）と暗さを判定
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
    const kind = classifySkyKind(rgb.r, rgb.g, rgb.b);
    const tooDark = isPhotoTooDark(rgb.r, rgb.g, rgb.b);
    return c.json({ kind, tooDark });
  });

  // 新しい「空」を投稿する
  app.post('/api/spots', async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return c.json({ error: 'リクエスト形式が正しくありません。' }, 400);
    }

    const { imageUrl, kind, area, country, sceneTag, takenBucket, rgb } = body as {
      imageUrl?: unknown;
      kind?: unknown;
      area?: unknown;
      country?: unknown;
      sceneTag?: unknown;
      takenBucket?: unknown;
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
      return c.json({ error: '場所の指定が正しくありません。' }, 400);
    }

    let resolvedKind: SkyKind;
    if (typeof kind === 'string' && VALID_SKY_KINDS.has(kind)) {
      resolvedKind = kind as SkyKind;
    } else if (
      rgb &&
      typeof rgb.r === 'number' &&
      typeof rgb.g === 'number' &&
      typeof rgb.b === 'number'
    ) {
      resolvedKind = classifySkyKind(rgb.r, rgb.g, rgb.b);
    } else {
      resolvedKind = 'blue';
    }

    const resolvedSceneTag: SceneTag =
      typeof sceneTag === 'string' && VALID_SCENE_TAGS.has(sceneTag)
        ? (sceneTag as SceneTag)
        : '';

    const resolvedCountry =
      VALID_OVERSEAS_AREAS.has(area) && typeof country === 'string' ? country : '';

    const resolvedTakenBucket: TakenBucket =
      typeof takenBucket === 'string' && VALID_TAKEN_BUCKETS.has(takenBucket)
        ? (takenBucket as TakenBucket)
        : '';

    try {
      const created = await createSpot(
        {
          kind: resolvedKind,
          imageUrl,
          area: area as Area,
          country: resolvedCountry,
          sceneTag: resolvedSceneTag,
          takenBucket: resolvedTakenBucket,
        },
        getStoreEnv(c.env)
      );
      return c.json({ spot: toPublicSpot(created) }, 201);
    } catch (err) {
      console.error(err);
      return c.json({ error: '投稿の保存に失敗しました。' }, 500);
    }
  });

  // 誰かがそっと手放したカウントと飛び立った方向（-1〜1）を記録する（言葉テキストは一切受け取らない）
  app.post('/api/spots/:id/release', async (c) => {
    try {
      const body = await c.req.json().catch(() => null);
      const rawDirection =
        body && typeof body === 'object' ? (body as { direction?: unknown }).direction : undefined;
      const result = await incrementReleaseCount(
        c.req.param('id'),
        rawDirection,
        getStoreEnv(c.env)
      );
      if (!result) {
        return c.json({ error: '対象の空が見つかりません。' }, 404);
      }
      return c.json({
        ok: true,
        releaseCount: result.spot.releaseCount,
        recentDirections: result.spot.recentDirections,
        planeId: result.planeId,
      });
    } catch (err) {
      console.error(err);
      return c.json({ error: '更新に失敗しました。' }, 500);
    }
  });

  // 誰かが飛ばした名残の空（または特定の紙飛行機）に、そっと追い風を送る（言葉は一切受け取らない）
  app.post('/api/spots/:id/wind', async (c) => {
    try {
      const body = await c.req.json().catch(() => null);
      const rawPlaneId =
        body && typeof body === 'object' ? (body as { planeId?: unknown }).planeId : undefined;
      const result = await incrementWindCount(
        c.req.param('id'),
        rawPlaneId,
        getStoreEnv(c.env)
      );
      if (!result) {
        return c.json({ error: '対象の空が見つかりません。' }, 404);
      }
      return c.json({
        ok: true,
        windCount: result.spot.windCount,
        planeWindCount: result.planeWindCount,
      });
    } catch (err) {
      console.error(err);
      return c.json({ error: '更新に失敗しました。' }, 500);
    }
  });

  // 写真の報告（3回で自動非表示・理由も保存）
  app.post('/api/spots/:id/report', async (c) => {
    try {
      const body = await c.req.json().catch(() => null);
      const rawReason =
        body && typeof body === 'object' && typeof (body as { reason?: unknown }).reason === 'string'
          ? (body as { reason: string }).reason
          : '';
      const reason = VALID_REPORT_REASONS.has(rawReason) ? rawReason : '';

      const result = await reportSpot(c.req.param('id'), reason, getStoreEnv(c.env));
      if (!result.found) {
        return c.json({ error: '対象の空が見つかりません。' }, 404);
      }
      return c.json({ ok: true, hidden: result.hidden, reportCount: result.reportCount });
    } catch (err) {
      console.error(err);
      return c.json({ error: '報告の送信に失敗しました。' }, 500);
    }
  });

  return app;
}
