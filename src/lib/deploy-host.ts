/**
 * 배포 주소 구분(2026-12-04, 사용자 승인: 미리보기가 실서비스 D1에 쓰지 않게).
 *
 * 미리보기(drafts 브랜치 별칭 https://drafts.philosophy-project.pages.dev, 배포마다 생기는 <해시>.philosophy-project.pages.dev)는
 * 본 사이트와 같은 Pages 프로젝트의 preview 환경이다. 12/4 Cloudflare API로 확인해 보니 preview·production 모두
 * 같은 D1(philosophy-empathy)에 바인딩돼 있었다. 그래서 새 D1을 만들지 않고, 미리보기 주소에서는 쓰기 API가
 * 요청 검사만 하고 D1에 쓰지 않는다(공감 수·의견·카운터·남용 제한 행·집계 모두). 읽기(공감 수 조회)는 실서비스 값을 그대로 보여 준다.
 * 로컬(localhost, wrangler pages dev)은 로컬 D1이라 그대로 쓴다.
 */
export const PRODUCTION_HOST = "philosophy-project.pages.dev";

/** 본 주소가 아닌 Pages 미리보기 주소(drafts.·<해시>.philosophy-project.pages.dev)인지. */
export function isPreviewDeployment(url: string | URL): boolean {
  const host = new URL(url).hostname.toLowerCase();
  return host !== PRODUCTION_HOST && host.endsWith(`.${PRODUCTION_HOST}`);
}
