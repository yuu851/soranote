import type { Area, NatureSpot, SceneTag, SpotKind } from './types.js';

const initialSpots: NatureSpot[] = [
  {
    id: 'spot-sky-blue',
    kind: 'sky',
    imageUrl: '/samples/blue.jpg',
    area: '北海道',
    sceneTag: '朝早く',
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    releaseCount: 4,
    reportCount: 0,
    isHidden: false,
  },
  {
    id: 'spot-soil-forest',
    kind: 'soil',
    imageUrl: '/samples/soil-forest.jpg',
    area: '長野県',
    sceneTag: '雨上がり',
    createdAt: new Date(Date.now() - 1000 * 60 * 65).toISOString(),
    releaseCount: 3,
    reportCount: 0,
    isHidden: false,
  },
  {
    id: 'spot-sky-sunset',
    kind: 'sky',
    imageUrl: '/samples/sunset.jpg',
    area: '京都府',
    sceneTag: '帰り道',
    createdAt: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
    releaseCount: 7,
    reportCount: 0,
    isHidden: false,
  },
  {
    id: 'spot-soil-earth',
    kind: 'soil',
    imageUrl: '/samples/soil-earth.jpg',
    area: '静岡県',
    sceneTag: '公園',
    createdAt: new Date(Date.now() - 1000 * 60 * 210).toISOString(),
    releaseCount: 2,
    reportCount: 0,
    isHidden: false,
  },
  {
    id: 'spot-sky-cloudy',
    kind: 'sky',
    imageUrl: '/samples/cloudy.jpg',
    area: '神奈川県',
    sceneTag: 'ベランダ',
    createdAt: new Date(Date.now() - 1000 * 60 * 320).toISOString(),
    releaseCount: 5,
    reportCount: 0,
    isHidden: false,
  },
  {
    id: 'spot-sky-night',
    kind: 'sky',
    imageUrl: '/samples/night.jpg',
    area: '日本のどこか',
    sceneTag: '静かな夜',
    createdAt: new Date(Date.now() - 1000 * 60 * 480).toISOString(),
    releaseCount: 6,
    reportCount: 0,
    isHidden: false,
  },
];

const spots: NatureSpot[] = [...initialSpots];

export const AUTO_HIDE_REPORT_THRESHOLD = 3;

export function listVisibleSpots(): NatureSpot[] {
  return spots.filter((s) => !s.isHidden);
}

export function createSpot(input: {
  kind: SpotKind;
  imageUrl: string;
  area: Area;
  sceneTag: SceneTag;
}): NatureSpot {
  const newSpot: NatureSpot = {
    id: `spot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind: input.kind,
    imageUrl: input.imageUrl,
    area: input.area,
    sceneTag: input.sceneTag,
    createdAt: new Date().toISOString(),
    releaseCount: 0,
    reportCount: 0,
    isHidden: false,
  };
  spots.unshift(newSpot);
  return newSpot;
}

export function incrementReleaseCount(id: string): NatureSpot | null {
  const target = spots.find((s) => s.id === id && !s.isHidden);
  if (!target) return null;
  target.releaseCount += 1;
  return target;
}

export function reportSpot(
  id: string
): { found: boolean; hidden: boolean; reportCount: number } {
  const target = spots.find((s) => s.id === id);
  if (!target) return { found: false, hidden: false, reportCount: 0 };
  target.reportCount += 1;
  if (target.reportCount >= AUTO_HIDE_REPORT_THRESHOLD) {
    target.isHidden = true;
  }
  return { found: true, hidden: target.isHidden, reportCount: target.reportCount };
}
