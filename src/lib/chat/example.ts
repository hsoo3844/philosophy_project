/**
 * 예시 답 모드: 친구 서버 대신 미리 정한 예시(src/lib/chat/scenarios.ts)로 친구 서버와 같은 이벤트를 만든다.
 * 중계(relay.ts)는 친구 서버 응답과 똑같이 검증·전달하므로, 연결 전에도 화면·검증 경로를 그대로 시험할 수 있다.
 * 답은 공개 카드의 굵은 한 줄을 3인칭으로 전한다(새 철학 문장을 짓지 않음).
 */
import { josa, josaOnly } from "../ko/josa";
import type { ChatCard, UpstreamEvent } from "./protocol";
import { findScenario } from "./scenarios";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 3인칭 한 문장: "세네카는 '…'라고 봤어요." */
export const exampleSentence = (c: ChatCard) =>
  `${josa(c.name, "은")} '${c.hook}'${josaOnly(c.hook, "이") === "이" ? "이라고" : "라고"} 봤어요.`;

/** 글을 몇 글자씩 나눠 흘려 보낸다(스트리밍 흉내). */
async function* chunks(text: string, delayMs: number): AsyncGenerator<UpstreamEvent> {
  for (let i = 0; i < text.length; i += 3) {
    if (delayMs) await sleep(delayMs);
    yield { type: "delta", text: text.slice(i, i + 3) };
  }
}

export async function* exampleUpstream(
  text: string,
  philosopher: string,
  cards: Map<string, ChatCard>,
  delayMs = 25,
): AsyncGenerator<UpstreamEvent> {
  const s = findScenario(text);
  const found = (s?.cards ?? []).map((id) => cards.get(id)).filter((c): c is ChatCard => !!c);
  const picked = philosopher === "all" ? found : found.filter((c) => c.philosopher === philosopher);
  if (picked.length === 0) {
    const who = philosopher !== "all" ? [...cards.values()].find((c) => c.philosopher === philosopher)?.name : undefined;
    yield { type: "message", philosopher: null };
    yield* chunks(
      who
        ? `${josa(who, "은")} 이 고민에 대한 예시 답이 아직 없어요. 철학자를 '전체'로 바꾸면 다른 철학자의 생각을 볼 수 있어요.`
        : "이 고민에는 아직 예시 답이 없어요. 위의 빠른 질문으로 어떻게 답하는지 볼 수 있어요.",
      delayMs,
    );
    yield { type: "done" };
    return;
  }
  const q = picked[0];
  yield { type: "message", philosopher: null, link: { title: q.questionTitle, href: `/q/${q.question}/` } };
  yield* chunks("이 고민은 사이트의 이 질문과 닿아 있어요. 철학자들의 생각이 이렇게 갈려요.", delayMs);
  for (const c of picked) {
    yield { type: "message", philosopher: c.philosopher };
    yield* chunks(exampleSentence(c), delayMs);
    yield { type: "citations", cards: [{ cardId: c.id, quoteType: c.quoteType }] };
  }
  yield { type: "done" };
}
