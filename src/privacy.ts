/**
 * プライバシー保護のため、日時を日本時間(JST)の3時間ごとの括りに丸める。
 * 例: 2026-12-20T00:49:00+09:00 -> "12/20 0〜3時"
 */
export function toFuzzyTimeJst(iso: string): string {
  const date = new Date(iso);
  const jst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const month = jst.getUTCMonth() + 1;
  const day = jst.getUTCDate();
  const startHour = Math.floor(jst.getUTCHours() / 3) * 3;
  return `${month}/${day} ${startHour}〜${startHour + 3}時`;
}
