import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { classifySkyKind, isPhotoTooDark, rgbToHsv } from './skyAlgorithm.js';

describe('rgbToHsv', () => {
  it('converts black and white correctly', () => {
    assert.deepEqual(rgbToHsv(0, 0, 0), { h: 0, s: 0, v: 0 });
    assert.deepEqual(rgbToHsv(255, 255, 255), { h: 0, s: 0, v: 1 });
  });

  it('converts primary blue to ~240 degrees', () => {
    const hsv = rgbToHsv(0, 0, 255);
    assert.equal(Math.round(hsv.h), 240);
    assert.equal(hsv.s, 1);
    assert.equal(hsv.v, 1);
  });

  it('converts primary red to 0 degrees', () => {
    const hsv = rgbToHsv(255, 0, 0);
    assert.equal(Math.round(hsv.h), 0);
    assert.equal(hsv.s, 1);
    assert.equal(hsv.v, 1);
  });
});

describe('classifySkyKind', () => {
  it('classifies bright blue sky as blue', () => {
    assert.equal(classifySkyKind(85, 165, 235), 'blue');
  });

  it('classifies overcast gray sky as cloudy', () => {
    assert.equal(classifySkyKind(205, 210, 215), 'cloudy');
  });

  it('classifies warm orange/pink sunset sky as sunset', () => {
    assert.equal(classifySkyKind(245, 145, 95), 'sunset');
  });

  it('classifies soft dawn peach sky as sunset', () => {
    assert.equal(classifySkyKind(238, 188, 178), 'sunset');
  });

  it('classifies deep navy night sky as night', () => {
    assert.equal(classifySkyKind(20, 32, 60), 'night');
  });
});

describe('isPhotoTooDark', () => {
  it('returns true for nearly pitch-black photos', () => {
    assert.equal(isPhotoTooDark(10, 10, 12), true);
  });

  it('returns false for a visible night sky photo', () => {
    assert.equal(isPhotoTooDark(20, 32, 60), false);
  });
});
