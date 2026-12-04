/**
 * Cloudflare Pages Function: POST /api/chat — 화면과 친구 서버(AI) 사이의 중계. 로직은 src/lib/chat/relay.ts, 명세는 docs/ai/integration.md.
 * 환경 변수: CHAT_ENABLED(기본 꺼짐), CHAT_UPSTREAM_URL·CHAT_UPSTREAM_SECRET(비밀값). 없으면 예시 답 모드.
 * 미리보기 주소(*.philosophy-project.pages.dev, 본 주소 제외)는 예시 답 모드로 늘 켜진다.
 * 미리보기 주소는 본 사이트와 같은 D1이라 남용 제한 횟수를 쓰지 않는다(db 없음). 대신 상한 없이 바깥 서버를 부르지 않도록
 * 미리보기에서는 친구 서버 설정을 빼고 늘 예시 답 모드로 둔다(src/lib/deploy-host.ts).
 * 공개 카드 = 빌드 때 내보낸 /data/chat-cards.json. 대화 내용은 저장하지 않고 횟수만 센다(D1, IP는 저장 안 함).
 */
import { isPreviewDeployment } from "../../src/lib/deploy-host";
import type { ChatCard } from "../../src/lib/chat/protocol";
import { handleChat, type ChatEnv } from "../../src/lib/chat/relay";
import type { LimitDb } from "../../src/lib/ratelimit/limit";

type Env = ChatEnv & { DB?: LimitDb; ASSETS: { fetch(input: Request | string): Promise<Response> } };
type Context = { request: Request; env: Env };

let cards: Promise<Map<string, ChatCard>> | null = null;

function loadCards(env: Env, request: Request) {
  cards ??= env.ASSETS.fetch(new Request(new URL("/data/chat-cards.json", request.url)))
    .then((r) => (r.ok ? (r.json() as Promise<ChatCard[]>) : []))
    .then((list) => new Map(list.map((c) => [c.id, c])))
    .catch(() => {
      cards = null;
      return new Map<string, ChatCard>();
    });
  return cards;
}

export async function onRequest({ request, env }: Context) {
  const preview = isPreviewDeployment(request.url);
  const chatEnv: ChatEnv = preview ? { ...env, CHAT_UPSTREAM_URL: undefined, CHAT_UPSTREAM_SECRET: undefined } : env;
  return handleChat(request, { env: chatEnv, db: preview ? undefined : env.DB, cards: () => loadCards(env, request) });
}
