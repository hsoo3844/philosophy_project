/** 설명 패널 상태. 화면 전체에서 한 번에 하나만 열린다. */
export type ExplainState = { openId: string | null };

export type ExplainAction = { type: "toggle"; id: string } | { type: "close" };

export function explainReducer(state: ExplainState, action: ExplainAction): ExplainState {
  switch (action.type) {
    case "toggle":
      return { openId: state.openId === action.id ? null : action.id };
    case "close":
      return { openId: null };
  }
}

/** 카드 상세 딥링크: `#카드id` 해시에서 카드 id를 꺼낸다. 형식이 아니면 null. */
export function cardIdFromHash(hash: string): string | null {
  let id: string;
  try {
    id = decodeURIComponent(hash.replace(/^#/, ""));
  } catch {
    return null;
  }
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) ? id : null;
}
