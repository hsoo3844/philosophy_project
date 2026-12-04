/**
 * 하루 합계 카운터 API(사용자 결정 2026-12-04, 결정 9-c: 공개 뒤 측정). functions/api/count.ts가 D1을 넘겨 호출한다.
 *
 * POST /api/count  { name }  → 204
 * 저장: 한국 날짜·이름별 합계 숫자 하나(daily_count). 누가 눌렀는지, 어떤 결과·닉네임인지는 받지도 저장하지도 않는다.
 * 남용 방지(공감·의견과 같은 기준, src/lib/ratelimit/limit.ts 재사용):
 *  - Origin이 없거나 다른 사이트면 거부(403).
 *  - 한 회선(IPv4 하나·IPv6 /56)에서 이름마다 하루 COUNT_PER_NETWORK_DAY번, IPv6 /48에서 그 10배까지만 센다.
 *    넘으면 세지 않고 204로 답한다(화면 동작과 무관한 숫자라 오류를 보이지 않는다). 막힌 횟수는 rate_stats에 묶어 남는다(막힌 요청마다 쓰지 않음).
 *  - 질문 열람(사용자 결정 2026-12-04, 홈 질문을 조회수 순으로): name = 'q:<질문 id>'(topics.json에 있는 id만). 상한은 질문을 모두 합쳐
 *    한 회선 하루 QUESTION_VIEWS_PER_NETWORK_DAY번(같은 탭의 같은 질문은 브라우저가 한 번만 보낸다).
 */
import topics from "../../../content/topics.json";
import { kstDay, overLimit, recordBlocked, type LimitDb, type LimitOptions } from "../ratelimit/limit";

/** 셀 수 있는 이름(이 밖의 이름은 400). */
export const COUNT_NAMES = ["test_complete", "result_share", "image_save"] as const;
export type CountName = (typeof COUNT_NAMES)[number];
export const COUNT_PER_NETWORK_DAY = 30;
export const COUNT_PER_WIDE_DAY = 300;
export const QUESTION_VIEWS_PER_NETWORK_DAY = 200;
export const QUESTION_VIEWS_PER_WIDE_DAY = 2000;

/** 셀 수 있는 질문 id(숨은 질문 포함, 없는 id로 표를 채우지 못하게). */
const QUESTION_IDS = new Set((topics as { questions: { id: string }[] }[]).flatMap((t) => t.questions.map((q) => q.id)));
export const questionViewName = (id: string) => `q:${id}`;
export const isQuestionViewName = (x: unknown): x is string =>
  typeof x === "string" && x.startsWith("q:") && QUESTION_IDS.has(x.slice(2));

export const isCountName = (x: unknown): x is CountName => typeof x === "string" && (COUNT_NAMES as readonly string[]).includes(x);

const noContent = () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
const fail = (error: string, status: number) =>
  new Response(JSON.stringify({ error }), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export async function handleCount(request: Request, db: LimitDb, opts: LimitOptions = {}): Promise<Response> {
  const now = opts.now ?? new Date();
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return fail("forbidden", 403);
  if (Number(request.headers.get("content-length") ?? 0) > 200) return fail("too large", 413);

  let name: unknown;
  try {
    name = ((await request.json()) as { name?: unknown } | null)?.name;
  } catch {
    return fail("bad json", 400);
  }
  const question = isQuestionViewName(name);
  if (!question && !isCountName(name)) return fail("bad name", 400);
  // 미리보기: 실서비스 D1에 세지 않는다.
  if (opts.readOnly) return noContent();

  const limited = await overLimit(
    db,
    request,
    question
      ? [
          { scope: "count:q", name: "network", max: QUESTION_VIEWS_PER_NETWORK_DAY },
          { scope: "count-wide:q", name: "network-wide", max: QUESTION_VIEWS_PER_WIDE_DAY, wide: true },
        ]
      : [
          { scope: `count:${name}`, name: "network", max: COUNT_PER_NETWORK_DAY },
          { scope: `count-wide:${name}`, name: "network-wide", max: COUNT_PER_WIDE_DAY, wide: true },
        ],
    { ...opts, now },
  );
  if (limited) {
    await recordBlocked(db, question ? `count-q:${limited}` : `count:${limited}`, now);
    return noContent();
  }
  await db
    .prepare("INSERT INTO daily_count (day, name, n) VALUES (?, ?, 1) ON CONFLICT(day, name) DO UPDATE SET n = n + 1")
    .bind(kstDay(now), name)
    .run();
  return noContent();
}
