export type SpotKind = 'sky' | 'soil';

export const AREAS = [
  '北海道',
  '東北',
  '関東',
  '中部',
  '関西',
  '中国・四国',
  '九州・沖縄',
  '海外',
] as const;

export type Area = (typeof AREAS)[number];

export const REPORT_REASONS = [
  '空・土以外の不適切な画像',
  '個人情報や特定できる要素が写っている',
  'スパム・宣伝',
] as const;

export interface NatureSpot {
  id: string;
  kind: SpotKind;
  imageUrl: string;
  area: Area;
  /** サーバー内部用の正確な日時（他ユーザーには3時間単位でぼかして公開） */
  createdAt: string;
  /** この場所で誰かがそっと手放した回数（悩みの中身は一切保存しない） */
  releaseCount: number;
  reportCount: number;
  isHidden: boolean;
}

export interface PublicNatureSpot {
  id: string;
  kind: SpotKind;
  imageUrl: string;
  area: Area;
  fuzzyTime: string;
  releaseCount: number;
}
