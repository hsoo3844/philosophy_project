/**
 * '그 말, 진짜?' 화면 글자·주소. 브라우저 코드(팝업)도 쓰므로 zod를 가져오지 않는다(스키마는 myths.ts).
 */

/** 판정 4가지. */
export const MYTH_VERDICT_IDS = ["original", "distorted", "unsourced", "other"] as const;
export type MythVerdict = (typeof MYTH_VERDICT_IDS)[number];

export const MYTH_VERDICTS: Record<MythVerdict, { text: string; meaning: string }> = {
  original: { text: "원문 있음", meaning: "그 사람의 글에 거의 그대로 있는 문장입니다" },
  distorted: { text: "뜻이 바뀜", meaning: "비슷한 문장은 있지만 잘리거나 바뀌어 뜻이 달라졌습니다" },
  unsourced: { text: "출처 없음", meaning: "그 사람의 글 전체를 찾아봐도 없고, 처음 나온 곳도 분명하지 않습니다" },
  other: { text: "다른 사람 말", meaning: "실제로는 다른 사람이 쓴 문장입니다" },
};

/** 항목 주소. 목록에서 누르면 팝업이 열리고 주소창은 이 주소로 바뀐다(질문 팝업과 같은 방식). */
export const mythHref = (id: string) => `/myths/${id}/`;

/** 탭(메뉴)·목록 제목. 후보: '그 말, 진짜?'(채택) · '명언 팩트체크' · '진짜 출처'. */
export const MYTHS_TITLE = "그 말, 진짜?";
