import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { toFuzzyTimeJst } from './privacy.js';

describe('toFuzzyTimeJst', () => {
  it('rounds early morning JST timestamps to 0〜3時', () => {
    // 2026-12-19T15:49:00Z === 2026-12-20 00:49 JST
    assert.equal(toFuzzyTimeJst('2026-12-19T15:49:00.000Z'), '12/20 0〜3時');
  });

  it('rounds afternoon JST timestamps to 12〜15時', () => {
    // 2026-12-20T05:15:00Z === 2026-12-20 14:15 JST
    assert.equal(toFuzzyTimeJst('2026-12-20T05:15:00.000Z'), '12/20 12〜15時');
  });

  it('rounds late night JST timestamps to 21〜24時', () => {
    // 2026-12-20T14:59:59Z === 2026-12-20 23:59 JST
    assert.equal(toFuzzyTimeJst('2026-12-20T14:59:59.000Z'), '12/20 21〜24時');
  });

  it('handles date rollover across UTC midnight to JST', () => {
    // 2026-12-31T15:00:00Z === 2027-01-01 00:00 JST
    assert.equal(toFuzzyTimeJst('2026-12-31T15:00:00.000Z'), '1/1 0〜3時');
  });
});
