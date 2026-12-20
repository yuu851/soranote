import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { classifyNatureKind, isPhotoTooDark, rgbToHsv } from './natureAlgorithm.js';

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

describe('classifyNatureKind', () => {
  it('classifies blue sky as sky', () => {
    assert.equal(classifyNatureKind(85, 165, 235), 'sky');
  });

  it('classifies overcast cloudy sky as sky', () => {
    assert.equal(classifyNatureKind(205, 210, 215), 'sky');
  });

  it('classifies bright sunset sky as sky', () => {
    assert.equal(classifyNatureKind(245, 145, 95), 'sky');
  });

  it('classifies deep navy night sky as sky', () => {
    assert.equal(classifyNatureKind(20, 32, 60), 'sky');
  });

  it('classifies dark damp forest soil as soil', () => {
    assert.equal(classifyNatureKind(68, 52, 38), 'soil');
  });

  it('classifies warm dry garden soil as soil', () => {
    assert.equal(classifyNatureKind(135, 102, 72), 'soil');
  });
});

describe('isPhotoTooDark', () => {
  it('returns true for very dark photos', () => {
    assert.equal(isPhotoTooDark(15, 15, 18), true);
  });

  it('returns false for normally lit photos', () => {
    assert.equal(isPhotoTooDark(120, 140, 170), false);
  });
});
