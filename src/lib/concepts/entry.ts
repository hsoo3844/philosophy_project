/**
 * 개념 사전 항목 모양·주소. 브라우저 코드(목록 팝업)도 쓰므로 콘텐츠 읽기(node:fs)를 가져오지 않는다. 만드는 곳은 catalog.ts.
 */

/** 개념 사전 한 항목(목록·팝업·단독 페이지가 같이 쓴다). 브라우저로 넘기므로 직렬화되는 값만. */
export type ConceptEntry = {
  id: string;
  term: string;
  original: { text: string; lang: string };
  /** 철학자 id·이름. */
  philosopher: string;
  who: string;
  note?: string;
  definition: string;
  example: string;
  /** '책, 위치' 한 줄. */
  source: string;
  reviewedAt: string | null;
  draft: boolean;
  /** 이 개념이 나오는 공개 카드(본문에서 이 말을 누를 수 있는 카드 먼저, 다음 관련 카드). */
  cards: { id: string; href: string; hook: string; name: string; question: string }[];
};

/** 개념 사전 주소. 목록에서 누르면 팝업이 열리고 주소창은 이 주소로 바뀐다(질문·'그 말, 진짜?' 팝업과 같은 방식). */
export const conceptHref = (id: string) => `/concepts/${id}/`;

