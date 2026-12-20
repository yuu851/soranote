import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Area, PublicPlane, SceneTag, SkyKind, SkySpot, TakenBucket } from './types.js';

export const AUTO_HIDE_REPORT_THRESHOLD = 3;
export const MAX_RECENT_DIRECTIONS = 8;
export const MIN_KEEP_RECENT_PLANES = 4;
export const MAX_RECENT_PLANES = 8;
export const PLANE_TRAIL_MAX_AGE_MS = 24 * 60 * 60 * 1000;
export const MAX_SUMMARY_PLANE_IDS = 20;
const STORAGE_BUCKET = 'spot-images';
const SPOT_SELECT_COLUMNS =
  'id, kind, image_url, area, country, scene_tag, taken_bucket, created_at, release_count, recent_directions, wind_count, report_count, is_hidden';
const PLANES_SELECT_COLUMNS = 'id, spot_id, direction, wind_count, created_at';

interface PlaneRow {
  id: string;
  spot_id: string;
  direction: number;
  wind_count: number | null;
  created_at: string;
}

function rowToPlane(row: PlaneRow): PublicPlane {
  return {
    id: row.id,
    spotId: row.spot_id,
    direction: typeof row.direction === 'number' ? row.direction : 0,
    windCount: typeof row.wind_count === 'number' ? row.wind_count : 0,
    createdAt: row.created_at,
  };
}

/**
 * 時系列昇順（古い順→新しい順）の飛行機リストに対し、
 * 合計が4本を超えた場合のみ、24時間以上経過した古いものから順に取り除く。
 * それでも8本を超える場合は新しい8本に絞る。
 */
export function pruneVisiblePlanes<T extends { createdAt?: string }>(
  planesAsc: T[],
  nowMs = Date.now()
): T[] {
  const result = planesAsc.slice();
  const cutoffMs = nowMs - PLANE_TRAIL_MAX_AGE_MS;
  while (result.length > MIN_KEEP_RECENT_PLANES) {
    const oldest = result[0];
    const ts = oldest?.createdAt ? Date.parse(oldest.createdAt) : NaN;
    if (!Number.isFinite(ts) || ts <= cutoffMs) {
      result.shift();
    } else {
      break;
    }
  }
  if (result.length > MAX_RECENT_PLANES) {
    return result.slice(-MAX_RECENT_PLANES);
  }
  return result;
}

export function sanitizePlaneId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^[a-zA-Z0-9_-]{4,64}$/.test(trimmed)) return null;
  return trimmed;
}

const memoryPlanes: Array<PublicPlane & { createdAt: string }> = [];

interface SpotRow {
  id: string;
  kind: SkyKind;
  image_url: string;
  area: string;
  country: string | null;
  scene_tag: string;
  taken_bucket: string | null;
  created_at: string;
  release_count: number;
  recent_directions: number[] | null;
  wind_count: number | null;
  report_count: number;
  is_hidden: boolean;
}

export function normalizeDirection(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
  const clamped = Math.max(-1, Math.min(1, raw));
  return Math.round(clamped * 100) / 100;
}

export function sanitizeCountry(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/[0-9０-９\r\n\t<>]/g, '')
    .trim()
    .slice(0, 20);
}

function rowToSpot(row: SpotRow): SkySpot {
  return {
    id: row.id,
    kind: row.kind,
    imageUrl: row.image_url,
    area: row.area,
    country: row.country || '',
    sceneTag: row.scene_tag as SceneTag,
    takenBucket: (row.taken_bucket || '') as TakenBucket,
    createdAt: row.created_at,
    releaseCount: row.release_count,
    recentDirections: Array.isArray(row.recent_directions)
      ? row.recent_directions.slice(-MAX_RECENT_DIRECTIONS)
      : [],
    windCount: typeof row.wind_count === 'number' ? row.wind_count : 0,
    reportCount: row.report_count,
    isHidden: row.is_hidden,
  };
}

export interface SupabaseEnv {
  url?: string;
  key?: string;
}

const clientCache = new Map<string, SupabaseClient>();

function resolveEnv(env?: SupabaseEnv): { url: string; key: string } {
  const nodeEnv = typeof process !== 'undefined' && process.env ? process.env : undefined;
  const url = (env?.url ?? nodeEnv?.SUPABASE_URL ?? '').trim();
  const key = (
    env?.key ??
    nodeEnv?.SUPABASE_SECRET_KEY ??
    nodeEnv?.SUPABASE_SERVICE_ROLE_KEY ??
    ''
  ).trim();
  return { url, key };
}

function getSupabaseClient(env?: SupabaseEnv): SupabaseClient | null {
  const { url, key } = resolveEnv(env);
  if (!url || !key) return null;

  const cacheKey = `${url}|${key}`;
  const existing = clientCache.get(cacheKey);
  if (existing) return existing;

  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  clientCache.set(cacheKey, client);
  return client;
}

export function isSupabaseEnabled(env?: SupabaseEnv): boolean {
  return getSupabaseClient(env) !== null;
}

// Supabase未設定時（ローカル単体テストなど）のフォールバック用データ
const memorySpots: SkySpot[] = [
  {
    id: 'spot-sky-blue',
    kind: 'blue',
    imageUrl: '/samples/blue.jpg',
    area: '海外のどこか',
    country: '',
    sceneTag: '',
    takenBucket: '',
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    releaseCount: 4,
    recentDirections: [],
    windCount: 0,
    reportCount: 0,
    isHidden: false,
  },
  {
    id: 'spot-sky-dawn',
    kind: 'sunset',
    imageUrl: '/samples/dawn.jpg',
    area: '海外のどこか',
    country: '',
    sceneTag: '',
    takenBucket: '3〜6時',
    createdAt: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
    releaseCount: 3,
    recentDirections: [],
    windCount: 0,
    reportCount: 0,
    isHidden: false,
  },
  {
    id: 'spot-sky-sunset',
    kind: 'sunset',
    imageUrl: '/samples/sunset.jpg',
    area: '海外のどこか',
    country: '',
    sceneTag: '',
    takenBucket: '15〜18時',
    createdAt: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
    releaseCount: 7,
    recentDirections: [],
    windCount: 0,
    reportCount: 0,
    isHidden: false,
  },
  {
    id: 'spot-sky-afterrain',
    kind: 'cloudy',
    imageUrl: '/samples/after-rain.jpg',
    area: '海外のどこか',
    country: '',
    sceneTag: '雨上がり',
    takenBucket: '',
    createdAt: new Date(Date.now() - 1000 * 60 * 200).toISOString(),
    releaseCount: 2,
    recentDirections: [],
    windCount: 0,
    reportCount: 0,
    isHidden: false,
  },
  {
    id: 'spot-sky-cloudy',
    kind: 'cloudy',
    imageUrl: '/samples/cloudy.jpg',
    area: '海外のどこか',
    country: '',
    sceneTag: 'ベランダ',
    takenBucket: '',
    createdAt: new Date(Date.now() - 1000 * 60 * 320).toISOString(),
    releaseCount: 5,
    recentDirections: [],
    windCount: 0,
    reportCount: 0,
    isHidden: false,
  },
  {
    id: 'spot-sky-night',
    kind: 'night',
    imageUrl: '/samples/night.jpg',
    area: '海外のどこか',
    country: '',
    sceneTag: '',
    takenBucket: '21〜24時',
    createdAt: new Date(Date.now() - 1000 * 60 * 480).toISOString(),
    releaseCount: 6,
    recentDirections: [],
    windCount: 0,
    reportCount: 0,
    isHidden: false,
  },
];

// Node.js / Cloudflare Workers 両方で動く Base64 → Uint8Array 変換
function dataUrlToBytes(dataUrl: string): Uint8Array {
  const prefix = 'data:image/jpeg;base64,';
  const base64 = dataUrl.startsWith(prefix) ? dataUrl.slice(prefix.length) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function listVisibleSpots(env?: SupabaseEnv): Promise<SkySpot[]> {
  const supabase = getSupabaseClient(env);
  if (!supabase) {
    return memorySpots.filter((s) => !s.isHidden);
  }

  const { data, error } = await supabase
    .from('spots')
    .select(SPOT_SELECT_COLUMNS)
    .eq('is_hidden', false)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    throw new Error(`Failed to fetch spots: ${error.message}`);
  }
  return (data as SpotRow[]).map(rowToSpot);
}

export async function createSpot(
  input: {
    kind: SkyKind;
    imageUrl: string;
    area: Area;
    country?: string;
    sceneTag: SceneTag;
    takenBucket?: TakenBucket;
  },
  env?: SupabaseEnv
): Promise<SkySpot> {
  const id = `spot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const country = sanitizeCountry(input.country || '');
  const takenBucket: TakenBucket = input.takenBucket || '';
  const supabase = getSupabaseClient(env);

  if (!supabase) {
    const newSpot: SkySpot = {
      id,
      kind: input.kind,
      imageUrl: input.imageUrl,
      area: input.area,
      country,
      sceneTag: input.sceneTag,
      takenBucket,
      createdAt: new Date().toISOString(),
      releaseCount: 0,
      recentDirections: [],
      windCount: 0,
      reportCount: 0,
      isHidden: false,
    };
    memorySpots.unshift(newSpot);
    return newSpot;
  }

  const filePath = `${id}.jpg`;
  const bytes = dataUrlToBytes(input.imageUrl);
  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, bytes, {
      contentType: 'image/jpeg',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Failed to upload image: ${uploadError.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(filePath);

  const { data, error } = await supabase
    .from('spots')
    .insert({
      id,
      kind: input.kind,
      image_url: publicUrlData.publicUrl,
      area: input.area,
      country,
      scene_tag: input.sceneTag,
      taken_bucket: takenBucket,
    })
    .select(SPOT_SELECT_COLUMNS)
    .single();

  if (error) {
    await supabase.storage.from(STORAGE_BUCKET).remove([filePath]).catch(() => {});
    throw new Error(`Failed to insert spot: ${error.message}`);
  }

  return rowToSpot(data as SpotRow);
}

export async function listRecentPlanesBySpotIds(
  spotIds: string[],
  env?: SupabaseEnv
): Promise<Map<string, PublicPlane[]>> {
  const result = new Map<string, PublicPlane[]>();
  const uniqueIds = Array.from(new Set(spotIds.filter((id) => typeof id === 'string' && id.length > 0)));
  if (uniqueIds.length === 0) return result;

  const supabase = getSupabaseClient(env);
  if (!supabase) {
    const idSet = new Set(uniqueIds);
    for (let i = memoryPlanes.length - 1; i >= 0; i--) {
      const p = memoryPlanes[i];
      if (!idSet.has(p.spotId)) continue;
      const list = result.get(p.spotId) || [];
      if (list.length < MAX_RECENT_PLANES) {
        list.push({
          id: p.id,
          spotId: p.spotId,
          direction: p.direction,
          windCount: p.windCount,
          createdAt: p.createdAt,
        });
        result.set(p.spotId, list);
      }
    }
    const nowMs = Date.now();
    for (const [spotId, list] of result.entries()) {
      result.set(spotId, pruneVisiblePlanes(list.reverse(), nowMs));
    }
    return result;
  }

  const { data, error } = await supabase
    .from('planes')
    .select(PLANES_SELECT_COLUMNS)
    .in('spot_id', uniqueIds)
    .order('created_at', { ascending: false })
    .limit(Math.min(500, uniqueIds.length * MAX_RECENT_PLANES * 2));

  if (error) {
    console.error('Failed to fetch recent planes:', error.message);
    return result;
  }

  for (const row of (data as PlaneRow[]) || []) {
    const list = result.get(row.spot_id) || [];
    if (list.length < MAX_RECENT_PLANES) {
      list.push(rowToPlane(row));
      result.set(row.spot_id, list);
    }
  }
  const nowMs = Date.now();
  for (const [spotId, list] of result.entries()) {
    result.set(spotId, pruneVisiblePlanes(list.reverse(), nowMs));
  }
  return result;
}

export async function getPlanesSummary(
  rawIds: string[],
  env?: SupabaseEnv
): Promise<PublicPlane[]> {
  const sanitized = Array.from(
    new Set(
      rawIds
        .map((id) => sanitizePlaneId(id))
        .filter((id): id is string => id !== null)
    )
  ).slice(0, MAX_SUMMARY_PLANE_IDS);

  if (sanitized.length === 0) return [];

  const supabase = getSupabaseClient(env);
  if (!supabase) {
    const idSet = new Set(sanitized);
    return memoryPlanes
      .filter((p) => idSet.has(p.id))
      .map((p) => ({
        id: p.id,
        spotId: p.spotId,
        direction: p.direction,
        windCount: p.windCount,
      }));
  }

  const { data, error } = await supabase
    .from('planes')
    .select(PLANES_SELECT_COLUMNS)
    .in('id', sanitized);

  if (error) {
    throw new Error(`Failed to fetch planes summary: ${error.message}`);
  }
  return ((data as PlaneRow[]) || []).map(rowToPlane);
}

export async function incrementReleaseCount(
  id: string,
  rawDirection?: unknown,
  env?: SupabaseEnv
): Promise<{ spot: SkySpot; planeId: string } | null> {
  const direction = normalizeDirection(rawDirection);
  const planeId = `plane-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const supabase = getSupabaseClient(env);
  if (!supabase) {
    const target = memorySpots.find((s) => s.id === id && !s.isHidden);
    if (!target) return null;
    target.releaseCount += 1;
    if (direction !== null) {
      target.recentDirections = [...target.recentDirections, direction].slice(
        -MAX_RECENT_DIRECTIONS
      );
    }
    memoryPlanes.push({
      id: planeId,
      spotId: id,
      direction: direction ?? 0,
      windCount: 0,
      createdAt: new Date().toISOString(),
    });
    return { spot: target, planeId };
  }

  const { data: current, error: fetchError } = await supabase
    .from('spots')
    .select(SPOT_SELECT_COLUMNS)
    .eq('id', id)
    .eq('is_hidden', false)
    .maybeSingle();

  if (fetchError) {
    throw new Error(`Failed to load spot: ${fetchError.message}`);
  }
  if (!current) return null;

  const currentRow = current as SpotRow;
  const existingDirs = Array.isArray(currentRow.recent_directions)
    ? currentRow.recent_directions
    : [];
  const nextDirs =
    direction !== null
      ? [...existingDirs, direction].slice(-MAX_RECENT_DIRECTIONS)
      : existingDirs;

  const { data: updated, error: updateError } = await supabase
    .from('spots')
    .update({
      release_count: currentRow.release_count + 1,
      recent_directions: nextDirs,
    })
    .eq('id', id)
    .select(SPOT_SELECT_COLUMNS)
    .single();

  if (updateError) {
    throw new Error(`Failed to update release count: ${updateError.message}`);
  }

  const { error: planeInsertError } = await supabase.from('planes').insert({
    id: planeId,
    spot_id: id,
    direction: direction ?? 0,
    wind_count: 0,
  });

  if (planeInsertError) {
    console.error('Failed to insert plane record:', planeInsertError.message);
  }

  return { spot: rowToSpot(updated as SpotRow), planeId: planeInsertError ? '' : planeId };
}

export async function incrementWindCount(
  id: string,
  rawPlaneId?: unknown,
  env?: SupabaseEnv
): Promise<{ spot: SkySpot; planeWindCount?: number } | null> {
  const planeId = sanitizePlaneId(rawPlaneId);
  const supabase = getSupabaseClient(env);
  if (!supabase) {
    const target = memorySpots.find((s) => s.id === id && !s.isHidden);
    if (!target) return null;
    target.windCount += 1;

    let planeWindCount: number | undefined;
    if (planeId) {
      const plane = memoryPlanes.find((p) => p.id === planeId && p.spotId === id);
      if (plane) {
        plane.windCount += 1;
        planeWindCount = plane.windCount;
      }
    }
    return { spot: target, planeWindCount };
  }

  const { data: current, error: fetchError } = await supabase
    .from('spots')
    .select(SPOT_SELECT_COLUMNS)
    .eq('id', id)
    .eq('is_hidden', false)
    .maybeSingle();

  if (fetchError) {
    throw new Error(`Failed to load spot for wind: ${fetchError.message}`);
  }
  if (!current) return null;

  const currentRow = current as SpotRow;
  const nextWind = (typeof currentRow.wind_count === 'number' ? currentRow.wind_count : 0) + 1;

  const { data: updated, error: updateError } = await supabase
    .from('spots')
    .update({ wind_count: nextWind })
    .eq('id', id)
    .select(SPOT_SELECT_COLUMNS)
    .single();

  if (updateError) {
    throw new Error(`Failed to update wind count: ${updateError.message}`);
  }

  let planeWindCount: number | undefined;
  if (planeId) {
    const { data: planeRow, error: planeFetchErr } = await supabase
      .from('planes')
      .select('id, spot_id, wind_count')
      .eq('id', planeId)
      .eq('spot_id', id)
      .maybeSingle();

    if (!planeFetchErr && planeRow) {
      const nextPlaneWind =
        (typeof (planeRow as { wind_count: number | null }).wind_count === 'number'
          ? (planeRow as { wind_count: number }).wind_count
          : 0) + 1;
      const { error: planeUpdateErr } = await supabase
        .from('planes')
        .update({ wind_count: nextPlaneWind })
        .eq('id', planeId)
        .eq('spot_id', id);
      if (!planeUpdateErr) {
        planeWindCount = nextPlaneWind;
      }
    }
  }

  return { spot: rowToSpot(updated as SpotRow), planeWindCount };
}

export async function reportSpot(
  id: string,
  reason = '',
  env?: SupabaseEnv
): Promise<{ found: boolean; hidden: boolean; reportCount: number }> {
  const sanitizedReason = reason.trim().slice(0, 80);
  const supabase = getSupabaseClient(env);
  if (!supabase) {
    const target = memorySpots.find((s) => s.id === id);
    if (!target) return { found: false, hidden: false, reportCount: 0 };
    target.reportCount += 1;
    if (target.reportCount >= AUTO_HIDE_REPORT_THRESHOLD) {
      target.isHidden = true;
    }
    return { found: true, hidden: target.isHidden, reportCount: target.reportCount };
  }

  const { data: current, error: fetchError } = await supabase
    .from('spots')
    .select('report_count')
    .eq('id', id)
    .maybeSingle();

  if (fetchError) {
    throw new Error(`Failed to load spot for report: ${fetchError.message}`);
  }
  if (!current) {
    return { found: false, hidden: false, reportCount: 0 };
  }

  const nextCount = (current as { report_count: number }).report_count + 1;
  const hidden = nextCount >= AUTO_HIDE_REPORT_THRESHOLD;

  const { error: updateError } = await supabase
    .from('spots')
    .update({
      report_count: nextCount,
      is_hidden: hidden,
      last_report_reason: sanitizedReason,
    })
    .eq('id', id);

  if (updateError) {
    throw new Error(`Failed to report spot: ${updateError.message}`);
  }

  return { found: true, hidden, reportCount: nextCount };
}
