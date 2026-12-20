import type { SkyKind } from './types.js';

/**
 * RGB値(0〜255)をHSV色空間(色相H: 0-360, 彩度S: 0-1, 明度V: 0-1)へ変換する。
 */
export function rgbToHsv(r: number, g: number, b: number): {
  h: number;
  s: number;
  v: number;
} {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const diff = max - min;

  let h = 0;
  if (diff !== 0) {
    if (max === rn) {
      h = 60 * (((gn - bn) / diff) % 6);
    } else if (max === gn) {
      h = 60 * ((bn - rn) / diff + 2);
    } else {
      h = 60 * ((rn - gn) / diff + 4);
    }
  }
  if (h < 0) h += 360;

  const s = max === 0 ? 0 : diff / max;
  const v = max;

  return { h, s, v };
}

/**
 * 写真の平均RGB値から空の種類（青空 / 夕空・朝焼け / 曇り空 / 夜空）を自動判定する。
 * ※投稿画面ではこの自動判定を初期値にしつつ、投稿者がボタンで手動修正も可能。
 */
export function classifySkyKind(r: number, g: number, b: number): SkyKind {
  const { h, s, v } = rgbToHsv(r, g, b);

  // 1. 全体が暗い場合は「夜空」
  if (v < 0.32) {
    return 'night';
  }

  // 2. 暖色系（赤・オレンジ・ピンク・茜色）の彩度がある場合は「夕空・朝焼け」
  const isWarmHue = h <= 65 || h >= 300;
  if ((isWarmHue && s >= 0.16) || r - b >= 24) {
    return 'sunset';
  }

  // 3. 青〜水色系で一定の鮮やかさがある場合は「青空」
  const isBlueHue = h >= 175 && h <= 265;
  if (isBlueHue && s >= 0.18 && b > r) {
    return 'blue';
  }

  // 4. 彩度が低いグレー・白系などは「曇り空」
  return 'cloudy';
}

/** 真っ黒（レンズ塞ぎ等）に近いかどうかを判定（夜空は許容するしきい値） */
export function isPhotoTooDark(r: number, g: number, b: number): boolean {
  const { v } = rgbToHsv(r, g, b);
  return v < 0.08;
}
