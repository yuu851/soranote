export type SkyKind = 'blue' | 'sunset' | 'cloudy' | 'night';

export const SKY_KINDS: readonly { id: SkyKind; label: string }[] = [
  { id: 'blue', label: '青空' },
  { id: 'sunset', label: '夕空・朝焼け' },
  { id: 'cloudy', label: '曇り空' },
  { id: 'night', label: '夜空' },
] as const;

export const AREA_GROUPS = [
  {
    label: '場所をぼかす（非公開）',
    items: ['日本のどこか', '海外のどこか'],
  },
  {
    label: '地方で選ぶ',
    items: ['北海道', '東北', '関東', '中部', '関西', '中国・四国', '九州・沖縄'],
  },
  {
    label: '海外で選ぶ',
    items: ['アジア', 'ヨーロッパ', '北アメリカ', '南アメリカ', 'オセアニア', '中東・アフリカ'],
  },
  {
    label: '都道府県で選ぶ（北海道は上の「地方」）',
    items: [
      '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県',
      '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県',
      '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県',
      '三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県',
      '鳥取県', '島根県', '岡山県', '広島県', '山口県',
      '徳島県', '香川県', '愛媛県', '高知県',
      '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県',
    ],
  },
] as const;

export const OVERSEAS_AREAS: readonly string[] = [
  '海外のどこか',
  'アジア',
  'ヨーロッパ',
  '北アメリカ',
  '南アメリカ',
  'オセアニア',
  '中東・アフリカ',
];

export const AREAS: readonly string[] = AREA_GROUPS.flatMap((g) => [...g.items]);

export type Area = string;

export const TAKEN_BUCKETS = [
  '',
  '0〜3時',
  '3〜6時',
  '6〜9時',
  '9〜12時',
  '12〜15時',
  '15〜18時',
  '18〜21時',
  '21〜24時',
] as const;

export type TakenBucket = (typeof TAKEN_BUCKETS)[number];

export const SCENE_TAGS = [
  '',
  '帰り道',
  '公園',
  '海沿い',
  '川べり',
  'ベランダ',
  '雨上がり',
  '朝早く',
  '夕暮れ',
  '静かな夜',
] as const;

export type SceneTag = (typeof SCENE_TAGS)[number];

export const REPORT_REASONS = [
  '空以外の不適切な画像',
  '個人情報や特定できる要素が写っている',
  'スパム・宣伝',
] as const;

export interface SkySpot {
  id: string;
  kind: SkyKind;
  imageUrl: string;
  area: Area;
  /** 海外選択時の任意国名（最大20文字） */
  country: string;
  /** 風景の気配タグ（任意・選択式） */
  sceneTag: SceneTag;
  /** 撮影時間帯（任意・3時間単位。空ならcreatedAtを丸めて表示） */
  takenBucket: TakenBucket;
  /** サーバー内部用の正確な日時（他ユーザーには3時間単位でぼかして公開） */
  createdAt: string;
  /** この空で誰かがそっと手放した回数（言葉の中身は一切保存しない） */
  releaseCount: number;
  /** 直近の飛び立った横方向（-1: 左 〜 0: 中央 〜 1: 右） */
  recentDirections: number[];
  /** 誰かがそっと追い風を送った回数（中身や個人情報は一切記録しない） */
  windCount: number;
  reportCount: number;
  isHidden: boolean;
}

export interface PublicPlane {
  id: string;
  spotId: string;
  direction: number;
  windCount: number;
  createdAt?: string;
}

export interface PublicSkySpot {
  id: string;
  kind: SkyKind;
  imageUrl: string;
  area: Area;
  country: string;
  sceneTag: SceneTag;
  fuzzyTime: string;
  releaseCount: number;
  recentDirections: number[];
  windCount: number;
  recentPlanes?: PublicPlane[];
}
