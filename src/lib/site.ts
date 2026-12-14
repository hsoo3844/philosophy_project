/**
 * 사이트 전체 설정. 이름·주소·연락처는 여기서만 정한다.
 * - NEXT_PUBLIC_SITE_URL: 정식 주소(2026-12-14 사용자 결정 "주소 gallimgil.com 통일". 본 pages.dev 주소는 functions/_middleware.ts가 301)
 */

/** 서비스 이름(초안, 2026-12-02 사용자: "확정은 아니지만 초안으로는 갈림길"). 바뀌면 여기만 고친다. */
export const SITE_NAME = "갈림길";

/** 부제. 이름만으로는 무엇을 하는 곳인지 모르니 늘 함께 보여준다. */
export const SITE_TAGLINE = "같은 질문, 다른 철학자";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://gallimgil.com").replace(/\/$/, "");

/** 공식 인스타그램(사용자가 만든 계정, 2026-12-03). 꼬리말·소개 페이지 링크와 JSON-LD sameAs에 쓴다. 추적 스크립트·임베드는 넣지 않는다. */
export const INSTAGRAM = { handle: "@gal.lim.gil", url: "https://www.instagram.com/gal.lim.gil/" } as const;

/** 개인정보처리방침의 연락처(사용자가 연락용으로 준 주소. 2026-12-03 사용자 요청으로 Gmail → 네이버 메일). */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hsoo3844@naver.com";

/** 개인정보처리방침 시행일. 공개일에 맞춘다. */
export const PRIVACY_EFFECTIVE_DATE = "2027-02-15";
