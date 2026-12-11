/**
 * LIKE/ILIKE 패턴용 이스케이프.
 * Prisma의 `contains`는 값을 `%값%`로 감쌀 뿐 `%`·`_`를 이스케이프하지 않는다 → 검색어 `%`가 "모든 글"에 매치되고,
 * `%a%b%c%…` 같은 패턴으로 DB가 불필요하게 비싼 매칭을 하게 만들 수 있다. 검색어는 항상 "글자 그대로"여야 한다.
 * (Postgres의 기본 이스케이프 문자는 백슬래시다.)
 */
export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}
