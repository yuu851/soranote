import type { SpotKind } from './types.js';

/**
 * 【自力アルゴリズム】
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
 * 【自力アルゴリズム】
 * 写真の平均RGB値から「空(sky)」か「土(soil)」か、さらに暗すぎないかを判定する。
 */
export function classifyNatureKind(r: number, g: number, b: number): SpotKind {
  const { h, s, v } = rgbToHsv(r, g, b);

  // 暖色〜黄土色・茶色系の色相で、明度が中〜低めなら「土」
  const isEarthHue = h >= 12 && h <= 75;
  if (isEarthHue && s >= 0.14 && v <= 0.68) {
    return 'soil';
  }

  // 赤みが青より強く、全体的に暗め〜くすんだトーンも「土」
  if (r > b + 12 && g >= b && v <= 0.52) {
    return 'soil';
  }

  return 'sky';
}

/** 写真が暗すぎるかどうかをHSVの明度(V)から判定 */
export function isPhotoTooDark(r: number, g: number, b: number): boolean {
  const { v } = rgbToHsv(r, g, b);
  return v < 0.14;
}
