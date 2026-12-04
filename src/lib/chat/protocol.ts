/**
 * 채팅 주고받기 형식(우리 화면 ↔ /api/chat ↔ 친구 서버). 명세서: docs/ai/integration.md.
 * 브라우저와 서버 함수가 함께 쓰므로 콘텐츠 로딩(fs)을 불러오지 않는다.
 *
 * 스트림은 NDJSON(줄마다 JSON 하나, content-type: application/x-ndjson)으로 정했다.
 * SSE보다 단순하고(POST 본문 + fetch 스트림으로 바로 읽음), 친구 서버와 우리 중계가 같은 형식을 쓴다.
 */
import type { Card } from "../content/schema";

export const CHAT_MAX = 500;
/** 우리가 친구 서버에 넘기는 최근 대화 수(사용자·답 합쳐서). 그보다 앞은 버린다. */
export const HISTORY_MAX = 10;
/** 지난 답 한 개의 최대 글자 수(넘기는 대화가 너무 길어지지 않게). */
export const ANSWER_MAX = 2000;

export type ChatRole = "user" | "assistant";
export type ChatTurn = { role: ChatRole; content: string };

/** 화면 → /api/chat. */
export type ClientRequest = {
  messages: ChatTurn[];
  /** 'all' 또는 철학자 id. */
  philosopher: string;
  /** 선택: 결과에서 온 사람의 닮은 철학자 id와 생각의 결 비율(0~100). */
  profile?: { match?: string; schools?: Record<string, number> };
};

/** 친구 서버가 돌려주는 근거(우리가 공개 카드 목록으로 검증한다). */
export type UpstreamCitation = { cardId: string; quoteType?: Card["quoteType"] };

/**
 * 스트림 이벤트(친구 서버 → 우리). 한 응답 안에 철학자별 말풍선이 여러 개 올 수 있다.
 *  message: 새 말풍선 시작(philosopher = 철학자 id, null이면 진행 안내)
 *  delta:   지금 말풍선에 이어 붙일 글
 *  citations: 지금 말풍선의 근거 카드(말풍선 끝에서 한 번)
 *  done:    응답 끝
 *  error:   오류(code는 명세서의 오류 코드)
 */
export type UpstreamEvent =
  | { type: "message"; philosopher: string | null; /** 우리 예시 모드 전용(친구 서버는 보내지 않음). */ link?: { title: string; href: string } }
  | { type: "delta"; text: string }
  | { type: "citations"; cards: UpstreamCitation[] }
  | { type: "done" }
  | { type: "error"; code: string; message?: string };

/** 우리가 화면에 넘기는 근거(공개 카드로 검증하고 우리 데이터로 채움). */
export type Citation = {
  cardId: string;
  href: string;
  quoteType: Card["quoteType"];
  source: Card["source"];
};

/**
 * 스트림 이벤트(/api/chat → 화면).
 *  message: 새 말풍선(철학자면 이름·결 id 포함)
 *  delta: 글 조각
 *  citations: 검증한 근거 카드(없는 id·다른 철학자 카드는 버린 뒤)
 *  unsupported: 이 말풍선은 근거 카드가 하나도 맞지 않아 숨긴다(설명 가능성: 근거 없는 답은 보이지 않는다)
 *  crisis: 위기 표현 → 철학자 답 대신 고정 위기 안내
 *  notice: 안내 문구(시간 초과·오류·준비 중 등). 사용자에게 그대로 보인다
 *  done
 */
export type ClientEvent =
  | { type: "message"; philosopher: string | null; name?: string; school?: string; link?: { title: string; href: string } }
  | { type: "delta"; text: string }
  | { type: "citations"; cards: Citation[] }
  | { type: "unsupported" }
  | { type: "crisis" }
  | { type: "notice"; code: string; text: string }
  | { type: "done"; mode: "upstream" | "example" };

/** /api/chat이 쓰는 카드 정보(빌드 때 /data/chat-cards.json으로 내보냄, 공개 카드만). */
export type ChatCard = {
  id: string;
  question: string;
  questionTitle: string;
  philosopher: string;
  name: string;
  school: string;
  hook: string;
  quoteType: Card["quoteType"];
  source: Card["source"];
};

/** 위기 표현(간단 낱말). 걸리면 친구 서버를 부르지 않고 고정 위기 안내를 보낸다. 실제 연결 전 더 넓게 다시 정한다. */
export const CRISIS_WORDS = ["죽고 싶", "죽고싶", "자살", "살고 싶지 않", "살기 싫", "사라지고 싶", "죽어 버리", "죽어버리", "끝내고 싶", "끝내버리", "없어지고 싶", "사라져서 편해"] as const;
export const isCrisis = (t: string) => CRISIS_WORDS.some((w) => t.replace(/\s+/g, " ").includes(w));

/** 위기 안내(고정 문구). */
export const CRISIS_LINES = [
  { name: "자살예방상담전화", number: "109" },
  { name: "정신건강위기상담전화", number: "1577-0199" },
] as const;

/** NDJSON 한 줄. */
export const ndjson = (e: unknown) => `${JSON.stringify(e)}\n`;

/** 바이트 스트림을 NDJSON 줄 단위로 읽는다(깨진 줄은 건너뜀). */
export async function* readNdjson<T>(body: ReadableStream<Uint8Array>): AsyncGenerator<T> {
  const reader = body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line) continue;
      try {
        yield JSON.parse(line) as T;
      } catch {
        // 깨진 줄은 버린다
      }
    }
  }
  const rest = (buf + dec.decode()).trim();
  if (rest) {
    try {
      yield JSON.parse(rest) as T;
    } catch {
      // 무시
    }
  }
}
