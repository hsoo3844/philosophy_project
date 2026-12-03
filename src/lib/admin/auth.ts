/**
 * 어드민 HTTP 기본 인증(사용자 요청 2026-12-02: 별도 서브도메인 + 아이디·비밀번호).
 * 비밀번호는 코드·저장소에 두지 않고 Cloudflare Pages 비밀값(ADMIN_USER, ADMIN_PASSWORD)으로만 받는다.
 */

/** 길이가 달라도 같은 시간 동안 비교한다(비교 시간으로 정답이 새지 않게). */
export function safeEqual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

/** Authorization 헤더(Basic …)가 맞는지. 비밀값이 비어 있으면 늘 거부한다. */
export function checkBasicAuth(header: string | null, user: string | undefined, password: string | undefined): boolean {
  if (!user || !password || !header?.startsWith("Basic ")) return false;
  let decoded: string;
  try {
    decoded = atob(header.slice(6).trim());
  } catch {
    return false;
  }
  const i = decoded.indexOf(":");
  if (i < 0) return false;
  // 둘 다 끝까지 비교(앞이 틀려도 뒤를 건너뛰지 않음)
  const okUser = safeEqual(decoded.slice(0, i), user);
  const okPass = safeEqual(decoded.slice(i + 1), password);
  return okUser && okPass;
}

/** 어드민 응답 공통 보안 헤더(틀 넣기 금지·MIME 추측 금지·리퍼러 안 보냄). 401에도 붙인다(12/3: 401에는 빠져 있었다). */
export const SECURITY_HEADERS = {
  "X-Frame-Options": "DENY",
  "Content-Security-Policy": "frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
} as const;

export const UNAUTHORIZED_HEADERS = {
  "WWW-Authenticate": 'Basic realm="galimgil-admin", charset="UTF-8"',
  "Cache-Control": "no-store",
  ...SECURITY_HEADERS,
};
