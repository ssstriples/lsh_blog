import crypto from "crypto";

/**
 * IP 주소를 그대로 저장하지 않고 **키가 있는 해시(HMAC-SHA256)** 로 저장한다 (개인정보 보호 + 조회수 중복 방지 용도).
 *
 * 🔐 그냥 SHA-256을 쓰면 안 되는 이유: IPv4 주소는 약 43억 개뿐이라, DB가 유출되면 모든 주소를 해시해 보는 것만으로
 * 원래 IP를 복원할 수 있다("솔트 없는 해시 = 가명화일 뿐"). 서버만 아는 비밀 키로 HMAC을 하면 DB만 유출돼서는 복원할 수 없다.
 *
 * 키: `IP_HASH_SECRET`(선택). 없으면 JWT_ACCESS_SECRET에서 용도 라벨로 파생한 값을 쓴다 (토큰 서명과 같은 키를 그대로 재사용하지 않기 위해).
 * ⚠️ 키를 바꾸면 기존 post_views 해시와 맞지 않아, 각 방문자의 조회가 한 번씩 다시 집계된다.
 */
let cachedKey: Buffer | null = null;

function getKey(): Buffer {
  if (!cachedKey) {
    const explicit = process.env.IP_HASH_SECRET;
    cachedKey = explicit
      ? Buffer.from(explicit)
      : crypto.createHmac("sha256", process.env.JWT_ACCESS_SECRET ?? "dev-only-fallback").update("lsh_blog:ip-hash:v1").digest();
  }
  return cachedKey;
}

export function hashIp(ip: string): string {
  return crypto.createHmac("sha256", getKey()).update(ip).digest("hex");
}
