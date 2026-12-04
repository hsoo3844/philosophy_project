/**
 * 지인 검증 설문(사용자 요청 2026-12-04: 옆에서 기록하는 대신 링크를 보내 혼자 휴대폰에서 끝까지).
 * 화면(/verify/survey/)·API(src/lib/verify/handler.ts)·어드민이 같은 문항 정의를 쓴다.
 * 받지 않는 것: 이름·이메일·IP, 테스트에서 고른 답·닉네임·결과 주소.
 */
export const VERIFY_TEXT_MAX = 500;

export const SCORE_VALUES = [1, 2, 3, 4, 5] as const;

export const QUOTE_CHOICES = { yes: "구분됐어요", no: "구분이 안 됐어요" } as const;
export const STATE_CHOICES = { yes: "맞아요", part: "일부만 맞아요", no: "아니에요" } as const;

/** 막힌 곳(여러 개). '없었어요'는 빈 목록 + stuckNone으로 보낸다. */
export const STUCK_AREAS = {
  home: "질문 고르기·넘기기",
  card: "카드 읽기",
  test: "테스트 문항",
  result: "결과 화면",
  share: "저장·공유 버튼",
  other: "그 밖",
} as const;
export const STUCK_NONE_LABEL = "없었어요";

/** 문항 글. 번호는 화면 순서(어드민의 통과 기준이 이 번호를 가리킨다). */
export const QUESTIONS = {
  why: "결과가 왜 그 철학자로 나왔는지 본인 말로 적어 주세요.",
  alike: "결과 철학자가 나와 닮았다고 느꼈나요?",
  quote: "카드의 문장이 철학자가 실제로 한 말인지, 갈림길의 해석인지 구분됐나요?",
  state: "결과의 특징 설명이 요즘 내 상태와 맞았나요?",
  share: "이 결과를 친구에게 공유하고 싶나요?",
  again: "갈림길을 다시 쓰고 싶나요?",
  stuck: "헷갈리거나 귀찮았던 곳이 있었나요?",
  note: "더 하고 싶은 말",
} as const;

export type QuoteChoice = keyof typeof QUOTE_CHOICES;
export type StateChoice = keyof typeof STATE_CHOICES;
export type StuckArea = keyof typeof STUCK_AREAS;

export type SurveyAnswer = {
  why: string;
  alike: number;
  quote: QuoteChoice;
  /** 선택 문항: 안 고르면 "". */
  state: StateChoice | "";
  share: number;
  again: number;
  stuck: StuckArea[];
  stuckNone: boolean;
  stuckNote: string;
  note: string;
};

/** 화면에서 채우는 중인 값(아직 안 고른 칸은 0·""). */
export type SurveyDraft = Omit<SurveyAnswer, "quote"> & { quote: QuoteChoice | "" };

export const EMPTY_DRAFT: SurveyDraft = {
  why: "",
  alike: 0,
  quote: "",
  state: "",
  share: 0,
  again: 0,
  stuck: [],
  stuckNone: false,
  stuckNote: "",
  note: "",
};

const isScore = (x: unknown): x is number => (SCORE_VALUES as readonly unknown[]).includes(x);
const has = <T extends object>(o: T, k: unknown): k is keyof T => typeof k === "string" && Object.hasOwn(o, k);

function text(x: unknown): string | null {
  if (x === undefined) return "";
  if (typeof x !== "string") return null;
  const t = x.replace(/\r\n?/g, "\n").trim();
  return t.length > VERIFY_TEXT_MAX ? null : t;
}

export type SurveyProblem = "why" | "alike" | "quote" | "share" | "again" | "stuck" | "state" | "text";

/** 받은 값을 검사해 정리한 응답, 또는 처음 걸린 칸. */
export function parseSurvey(input: unknown): { ok: true; answer: SurveyAnswer } | { ok: false; problem: SurveyProblem } {
  const x = (input ?? {}) as Record<string, unknown>;
  const why = text(x.why);
  const stuckNote = text(x.stuckNote);
  const note = text(x.note);
  if (why === null || stuckNote === null || note === null) return { ok: false, problem: "text" };
  if (why === "") return { ok: false, problem: "why" };
  if (!isScore(x.alike)) return { ok: false, problem: "alike" };
  if (!has(QUOTE_CHOICES, x.quote)) return { ok: false, problem: "quote" };
  const state = x.state === undefined || x.state === "" ? "" : has(STATE_CHOICES, x.state) ? x.state : null;
  if (state === null) return { ok: false, problem: "state" };
  if (!isScore(x.share)) return { ok: false, problem: "share" };
  if (!isScore(x.again)) return { ok: false, problem: "again" };
  const list = Array.isArray(x.stuck) ? x.stuck : [];
  if (!list.every((k) => has(STUCK_AREAS, k))) return { ok: false, problem: "stuck" };
  const stuck = (Object.keys(STUCK_AREAS) as StuckArea[]).filter((k) => list.includes(k));
  const stuckNone = x.stuckNone === true;
  // 곳을 고르거나 '없었어요' 중 하나만.
  if (stuckNone === stuck.length > 0) return { ok: false, problem: "stuck" };
  return {
    ok: true,
    answer: { why, alike: x.alike, quote: x.quote, state, share: x.share, again: x.again, stuck, stuckNone, stuckNote, note },
  };
}
