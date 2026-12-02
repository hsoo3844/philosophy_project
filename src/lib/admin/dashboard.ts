/**
 * 어드민 대시보드 API(읽기 전용). 기본 인증을 통과한 요청만 여기에 온다(어드민 프로젝트: 루트 미들웨어 scripts/admin-site-middleware.ts).
 * GET /admin/api/feedback → { items: [{ id, created_at, page, body }] }  최신순 100개
 * GET /admin/api/empathy  → { items: [{ card, near, far }] }              합계 많은 순
 * 어드민 배포(scripts/deploy-admin.sh)에 이 파일만 복사하므로 다른 src 파일을 불러오지 않는다.
 */
type Stmt = { all<T>(): Promise<{ results: T[] }> };
export type ReadOnlyDb = { prepare(sql: string): Stmt };

export type FeedbackItem = { id: number; created_at: string; page: string; body: string };
export type EmpathyItem = { card: string; near: number; far: number };

export const FEEDBACK_LIMIT = 100;

const FEEDBACK_SQL = `SELECT id, created_at, page, body FROM feedback ORDER BY id DESC LIMIT ${FEEDBACK_LIMIT}`;
const EMPATHY_SQL =
  "SELECT card, SUM(CASE WHEN kind = 'near' THEN count ELSE 0 END) AS near, SUM(CASE WHEN kind = 'far' THEN count ELSE 0 END) AS far " +
  "FROM empathy GROUP BY card ORDER BY (near + far) DESC, near DESC, card LIMIT 1000";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

async function list(request: Request, db: ReadOnlyDb | undefined, sql: string) {
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { allow: "GET" } });
  if (!db) return json({ error: "no db" }, 503);
  try {
    const { results } = await db.prepare(sql).all();
    return json({ items: results });
  } catch {
    // 테이블이 아직 없을 때(마이그레이션 전) 등
    return json({ error: "db" }, 500);
  }
}

export const handleAdminFeedback = (request: Request, db: ReadOnlyDb | undefined) => list(request, db, FEEDBACK_SQL);
export const handleAdminEmpathy = (request: Request, db: ReadOnlyDb | undefined) => list(request, db, EMPATHY_SQL);
