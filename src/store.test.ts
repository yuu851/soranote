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
  isSupabaseEnabled,
  listVisibleSpots,
  reportSpot,
} = await import('./store.js');

describe('store (memory fallback mode)', () => {
  it('uses memory mode when Supabase env vars are unset', () => {
    assert.equal(isSupabaseEnabled(), false);
  });

  it('creates a new spot and lists it as visible', async () => {
    const before = await listVisibleSpots();
    const created = await createSpot({
      kind: 'soil',
      imageUrl: 'data:image/jpeg;base64,test',
      area: '長野県',
      sceneTag: '雨上がり',
    });

    assert.equal(created.kind, 'soil');
    assert.equal(created.area, '長野県');
    assert.equal(created.sceneTag, '雨上がり');
    assert.equal(created.releaseCount, 0);
    assert.equal(created.isHidden, false);

    const after = await listVisibleSpots();
    assert.equal(after.length, before.length + 1);
    assert.equal(after[0].id, created.id);
  });

  it('increments release count without exposing or storing text', async () => {
    const created = await createSpot({
      kind: 'sky',
      imageUrl: 'data:image/jpeg;base64,test2',
      area: '北海道',
      sceneTag: '朝早く',
    });

    const updated = await incrementReleaseCount(created.id);
    assert.ok(updated);
    assert.equal(updated.releaseCount, 1);

    const missing = await incrementReleaseCount('non-existent-id');
    assert.equal(missing, null);
  });

  it('auto-hides a spot when reports reach the threshold', async () => {
    const created = await createSpot({
      kind: 'soil',
      imageUrl: 'data:image/jpeg;base64,test3',
      area: '日本のどこか',
      sceneTag: '',
    });

    for (let i = 1; i < AUTO_HIDE_REPORT_THRESHOLD; i++) {
      const res = await reportSpot(created.id);
      assert.equal(res.found, true);
      assert.equal(res.hidden, false);
      assert.equal(res.reportCount, i);
    }

    const finalRes = await reportSpot(created.id);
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
