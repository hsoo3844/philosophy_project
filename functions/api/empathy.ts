/**
 * Cloudflare Pages Function: /api/empathy
 * D1 바인딩 이름은 DB(wrangler.toml). 로직은 src/lib/empathy/handler.ts.
 * 회선당 하루 상한은 src/lib/ratelimit/limit.ts(IP는 저장하지 않음). 선택 비밀값 RATE_SECRET이 있으면 솔트에 섞는다.
 * 미리보기 주소(drafts 등)는 쓰지 않는다. staging(develop 주소)만 staging D1에 쓴다(readOnly, src/lib/deploy-host.ts).
 * 공감을 받을 수 있는 카드 = 빌드 때 내보낸 /empathy-cards.json(검수 통과 카드만).
 */
import { isReadOnlyDeployment } from "../../src/lib/deploy-host";
import { handleEmpathy, type EmpathyDb } from "../../src/lib/empathy/handler";

type Env = { DB: EmpathyDb; RATE_SECRET?: string; D1_ENV?: string; ASSETS: { fetch(input: Request | string): Promise<Response> } };
type Context = { request: Request; env: Env };

let published: Promise<Set<string>> | null = null;

function publishedCards(env: Env, request: Request) {
  published ??= env.ASSETS.fetch(new Request(new URL("/empathy-cards.json", request.url)))
    .then((r) => (r.ok ? (r.json() as Promise<string[]>) : []))
    .then((ids) => new Set(ids))
    .catch(() => {
      published = null;
      return new Set<string>();
    });
  return published;
}

export async function onRequest({ request, env }: Context) {
  return handleEmpathy(request, env.DB, async (card) => (await publishedCards(env, request)).has(card), {
    secret: env.RATE_SECRET,
    readOnly: isReadOnlyDeployment(request.url, env.D1_ENV),
  });
}
