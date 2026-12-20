import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

// テスト実行時は本番Supabaseに接続せず、メモリ保存モードで検証する
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SECRET_KEY;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;

const {
  AUTO_HIDE_REPORT_THRESHOLD,
  PLANE_TRAIL_MAX_AGE_MS,
  createSpot,
  getPlanesSummary,
  incrementReleaseCount,
  incrementWindCount,
  isSupabaseEnabled,
  listRecentPlanesBySpotIds,
  listVisibleSpots,
  pruneVisiblePlanes,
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
    assert.equal(updated.spot.releaseCount, 1);
    assert.deepEqual(updated.spot.recentDirections, [0.42]);
    assert.ok(updated.planeId.startsWith('plane-'));

    // クランプと直近8件制限の確認
    await incrementReleaseCount(created.id, -2.5);
    await incrementReleaseCount(created.id, 0);
    await incrementReleaseCount(created.id, 0.75);
    const fifth = await incrementReleaseCount(created.id, 1.9);
    assert.ok(fifth);
    assert.equal(fifth.spot.releaseCount, 5);
    assert.deepEqual(fifth.spot.recentDirections, [0.42, -1, 0, 0.75, 1]);

    // listRecentPlanesBySpotIds returns up to 8 latest planes
    const recentMap = await listRecentPlanesBySpotIds([created.id]);
    const recent = recentMap.get(created.id) || [];
    assert.equal(recent.length, 5);
    assert.equal(recent[4].id, fifth.planeId);

    const missing = await incrementReleaseCount('non-existent-id', 0.2);
    assert.equal(missing, null);
  });

  it('prunes trails older than 24h only when more than 4 exist, capped at 8', () => {
    const now = Date.parse('2026-12-21T00:00:00Z');
    const oldIso = (h: number) => new Date(now - h * 60 * 60 * 1000).toISOString();

    // 4本以下なら24時間以上経っていても残す
    const fourOld = [
      { id: '1', createdAt: oldIso(48) },
      { id: '2', createdAt: oldIso(40) },
      { id: '3', createdAt: oldIso(30) },
      { id: '4', createdAt: oldIso(25) },
    ];
    assert.deepEqual(
      pruneVisiblePlanes(fourOld, now).map((p) => p.id),
      ['1', '2', '3', '4']
    );

    // 5本以上なら24時間経過した古いものから4本になるまで消去
    const sixMixed = [
      { id: '1', createdAt: oldIso(48) },
      { id: '2', createdAt: oldIso(30) },
      { id: '3', createdAt: oldIso(10) },
      { id: '4', createdAt: oldIso(5) },
      { id: '5', createdAt: oldIso(2) },
      { id: '6', createdAt: oldIso(1) },
    ];
    assert.deepEqual(
      pruneVisiblePlanes(sixMixed, now).map((p) => p.id),
      ['3', '4', '5', '6']
    );

    // すべて24時間以内なら最大8本まで残す
    const tenFresh = Array.from({ length: 10 }, (_, i) => ({
      id: String(i + 1),
      createdAt: oldIso(10 - i),
    }));
    assert.deepEqual(
      pruneVisiblePlanes(tenFresh, now).map((p) => p.id),
      ['3', '4', '5', '6', '7', '8', '9', '10']
    );
    assert.equal(PLANE_TRAIL_MAX_AGE_MS, 24 * 60 * 60 * 1000);
  });

  it('increments wind count anonymously and per plane without storing text', async () => {
    const created = await createSpot({
      kind: 'sunset',
      imageUrl: 'data:image/jpeg;base64,test-wind',
      area: '海外のどこか',
      sceneTag: '',
    });

    assert.equal(created.windCount, 0);
    const released = await incrementReleaseCount(created.id, 0.3);
    assert.ok(released);

    const updated = await incrementWindCount(created.id, released.planeId);
    assert.ok(updated);
    assert.equal(updated.spot.windCount, 1);
    assert.equal(updated.planeWindCount, 1);

    // 別の空IDと組み合わせた場合は飛行機側の回数は増えない
    const otherSpot = await createSpot({
      kind: 'blue',
      imageUrl: 'data:image/jpeg;base64,test-wind-other',
      area: '日本のどこか',
      sceneTag: '',
    });
    const mismatched = await incrementWindCount(otherSpot.id, released.planeId);
    assert.ok(mismatched);
    assert.equal(mismatched.spot.windCount, 1);
    assert.equal(mismatched.planeWindCount, undefined);

    const summary = await getPlanesSummary([released.planeId, 'invalid!', 'non-existent-id']);
    assert.equal(summary.length, 1);
    assert.equal(summary[0].id, released.planeId);
    assert.equal(summary[0].windCount, 1);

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
