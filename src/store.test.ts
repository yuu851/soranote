import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// テスト実行時は本番Supabaseに接続せず、メモリ保存モードで検証する
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SECRET_KEY;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;

const {
  AUTO_HIDE_REPORT_THRESHOLD,
  createSpot,
  incrementReleaseCount,
  incrementWindCount,
  isSupabaseEnabled,
  listVisibleSpots,
  reportSpot,
} = await import('./store.js');

describe('store (memory fallback mode)', () => {
  it('uses memory mode when Supabase env vars are unset', () => {
    assert.equal(isSupabaseEnabled(), false);
  });

  it('creates a new sky spot and lists it as visible', async () => {
    const before = await listVisibleSpots();
    const created = await createSpot({
      kind: 'sunset',
      imageUrl: 'data:image/jpeg;base64,test',
      area: 'ヨーロッパ',
      country: 'フランス 123',
      sceneTag: '',
      takenBucket: '18〜21時',
    });

    assert.equal(created.kind, 'sunset');
    assert.equal(created.area, 'ヨーロッパ');
    assert.equal(created.country, 'フランス');
    assert.equal(created.sceneTag, '');
    assert.equal(created.takenBucket, '18〜21時');
    assert.equal(created.releaseCount, 0);
    assert.equal(created.isHidden, false);

    const after = await listVisibleSpots();
    assert.equal(after.length, before.length + 1);
    assert.equal(after[0].id, created.id);
  });

  it('increments release count without exposing or storing text', async () => {
    const created = await createSpot({
      kind: 'blue',
      imageUrl: 'data:image/jpeg;base64,test2',
      area: '北海道',
      sceneTag: '朝早く',
    });

    const updated = await incrementReleaseCount(created.id, 0.42);
    assert.ok(updated);
    assert.equal(updated.releaseCount, 1);
    assert.deepEqual(updated.recentDirections, [0.42]);

    // クランプと直近4件制限の確認
    await incrementReleaseCount(created.id, -2.5);
    await incrementReleaseCount(created.id, 0);
    await incrementReleaseCount(created.id, 0.75);
    const fifth = await incrementReleaseCount(created.id, 1.9);
    assert.ok(fifth);
    assert.equal(fifth.releaseCount, 5);
    assert.deepEqual(fifth.recentDirections, [-1, 0, 0.75, 1]);

    const missing = await incrementReleaseCount('non-existent-id', 0.2);
    assert.equal(missing, null);
  });

  it('increments wind count anonymously without storing text', async () => {
    const created = await createSpot({
      kind: 'sunset',
      imageUrl: 'data:image/jpeg;base64,test-wind',
      area: '海外のどこか',
      sceneTag: '',
    });

    assert.equal(created.windCount, 0);
    const updated = await incrementWindCount(created.id);
    assert.ok(updated);
    assert.equal(updated.windCount, 1);

    const missing = await incrementWindCount('does-not-exist');
    assert.equal(missing, null);
  });

  it('auto-hides a spot when reports reach the threshold', async () => {
    const created = await createSpot({
      kind: 'cloudy',
      imageUrl: 'data:image/jpeg;base64,test3',
      area: '日本のどこか',
      sceneTag: '',
    });

    for (let i = 1; i < AUTO_HIDE_REPORT_THRESHOLD; i++) {
      const res = await reportSpot(created.id, 'スパム・宣伝');
      assert.equal(res.found, true);
      assert.equal(res.hidden, false);
      assert.equal(res.reportCount, i);
    }

    const finalRes = await reportSpot(created.id, '空以外の不適切な画像');
    assert.equal(finalRes.found, true);
    assert.equal(finalRes.hidden, true);
    assert.equal(finalRes.reportCount, AUTO_HIDE_REPORT_THRESHOLD);

    const visible = await listVisibleSpots();
    assert.equal(
      visible.some((s) => s.id === created.id),
      false
    );
  });

  it('returns found=false when reporting an unknown spot', async () => {
    const res = await reportSpot('does-not-exist');
    assert.deepEqual(res, { found: false, hidden: false, reportCount: 0 });
  });
});
