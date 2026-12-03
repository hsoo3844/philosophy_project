/**
 * 의견 보내기의 '어느 화면에 대한 의견?' 값. 브라우저(폼)·서버(검사)·어드민(표시)이 함께 쓴다.
 * 값은 셋 중 하나: ""(고르지 않음) · "area:<키>"(고른 영역) · "/경로/"(들어온 화면).
 * 경로에는 '?'와 '#' 뒤를 절대 담지 않는다(테스트 결과 주소의 #a=…에 답과 닉네임이 있다).
 */
export const FEEDBACK_AREAS = {
  all: "사이트 전체",
  home: "홈",
  question: "질문·카드",
  test: "성향 테스트",
  result: "테스트 결과",
  philosopher: "철학자 페이지",
  idea: "새 질문 제안",
  etc: "기타",
} as const;
export type FeedbackArea = keyof typeof FEEDBACK_AREAS;

/** 고른 항목에 따라 글 상자 안내를 바꿀 때의 문구. 없으면 null(기본 안내). 입력 칸은 늘리지 않는다. */
const BODY_PROMPTS: Partial<Record<FeedbackArea, string>> = {
  idea: "어떤 고민을 철학자들에게 묻고 싶나요?",
};
export function bodyPrompt(page: string): string | null {
  const key = page.startsWith("area:") ? page.slice(5) : "";
  return Object.hasOwn(BODY_PROMPTS, key) ? BODY_PROMPTS[key as FeedbackArea]! : null;
}

export const PAGE_MAX = 200;
const PATH = /^\/(?!\/)[A-Za-z0-9\-._~/%]*$/;

/** 들어온 주소를 경로만 남겨 다듬는다. 쓸 수 없으면 null. */
export function normalizePath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const path = raw.split(/[?#]/, 1)[0];
  if (!path || path.length > PAGE_MAX || !PATH.test(path)) return null;
  return path;
}

/** 경로가 어느 영역인지(폼 문구·어드민 표시용). */
export function areaOfPath(path: string): FeedbackArea {
  if (path === "/") return "home";
  if (path.startsWith("/q/") || path.startsWith("/topics/")) return "question";
  if (path.startsWith("/test")) return "test";
  if (path.startsWith("/result/")) return "result";
  if (path.startsWith("/philosophers")) return "philosopher";
  return "etc";
}

export function isValidPage(page: unknown): page is string {
  if (page === "") return true;
  if (typeof page !== "string") return false;
  if (page.startsWith("area:")) return Object.hasOwn(FEEDBACK_AREAS, page.slice(5));
  return normalizePath(page) === page;
}

/** 사람이 읽는 이름. 예: "테스트 결과 (/result/seneca/)" */
export function pageLabel(page: string): string {
  if (!page) return "고르지 않음";
  if (page.startsWith("area:")) {
    const key = page.slice(5);
    return Object.hasOwn(FEEDBACK_AREAS, key) ? FEEDBACK_AREAS[key as FeedbackArea] : page;
  }
  return `${FEEDBACK_AREAS[areaOfPath(page)]} (${page})`;
}
