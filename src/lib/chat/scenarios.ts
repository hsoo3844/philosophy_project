/**
 * 예시 답 모드(가짜 응답, 친구 서버 연결 전)에서 쓰는 빠른 질문과 근거 카드.
 * 답 문장은 카드의 굵은 한 줄로 만든다(새 철학 문장을 짓지 않음, src/lib/chat/example.ts).
 * 브라우저(빠른 질문 칩)와 서버 함수가 함께 쓴다.
 */
export type Scenario = {
  id: string;
  /** 빠른 질문 칩 문구. */
  chip: string;
  /** 입력에 이 낱말 가운데 하나가 있으면 이 예시를 쓴다. */
  keywords: string[];
  /** 근거 카드 id(공개 카드만 쓰이고, 없는 카드는 빠진다). */
  cards: string[];
};

export const SCENARIOS: Scenario[] = [
  {
    id: "quit",
    chip: "퇴사하고 싶어요",
    keywords: ["퇴사", "그만두", "회사", "직장", "출근"],
    cards: ["work-quit-marcus-aurelius", "work-quit-marx", "work-quit-simone-weil"],
  },
  {
    id: "breakup",
    chip: "이별 후가 힘들어요",
    keywords: ["이별", "헤어", "전 애인", "연애", "차였"],
    cards: ["relation-breakup-marcus-aurelius", "relation-breakup-seneca", "relation-breakup-plato"],
  },
  {
    id: "anger",
    chip: "화가 나는데 참아야 할까요?",
    keywords: ["화가", "화나", "분노", "짜증", "열받"],
    cards: ["anxiety-anger-seneca", "anxiety-anger-aristotle"],
  },
  {
    id: "compare",
    chip: "자꾸 남과 비교하게 돼요",
    keywords: ["비교", "시선", "남들", "부러"],
    cards: ["relation-gaze-laozi", "relation-gaze-nietzsche"],
  },
];

/** 입력에 맞는 예시(칩 문구 그대로 또는 낱말). */
export function findScenario(text: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.chip === text) ?? SCENARIOS.find((s) => s.keywords.some((k) => text.includes(k)));
}
