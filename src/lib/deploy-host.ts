/**
 * 배포 주소 구분.
 *
 * 본 사이트(philosophy-project.pages.dev)만 본 D1(philosophy-empathy)을 쓴다. 같은 Pages 프로젝트의 preview 환경
 * (develop = staging, drafts, 배포마다 생기는 <해시> 주소)은 wrangler.toml의 [env.preview]로 staging D1에 바인딩한다
 * (2026-12-04, 브랜치 운영 main · develop · feat).
 *
 * 본 D1 보호 장치(#174, 사용자 승인)는 그대로 둔다: 미리보기 주소의 쓰기 API는 요청 검사만 하고 D1에 쓰지 않는다.
 * 예외는 staging 주소이면서 그 배포의 바인딩이 staging이라고 표시된 경우(변수 D1_ENV="staging") 하나뿐이다.
 * 옛 설정(preview도 본 D1)으로 올린 배포에는 D1_ENV가 없어 계속 읽기 전용이다.
 * 로컬(localhost, wrangler pages dev)은 로컬 D1이라 그대로 쓴다.
 */
export const PRODUCTION_HOST = "philosophy-project.pages.dev";
export const STAGING_HOST = `develop.${PRODUCTION_HOST}`;

/** 본 주소가 아닌 Pages 미리보기 주소(develop.·drafts.·<해시>.philosophy-project.pages.dev)인지. */
export function isPreviewDeployment(url: string | URL): boolean {
  const host = new URL(url).hostname.toLowerCase();
  return host !== PRODUCTION_HOST && host.endsWith(`.${PRODUCTION_HOST}`);
}

/** 쓰기 API가 D1에 쓰지 않아야 하는 배포인지. d1Env는 Pages 함수의 env.D1_ENV(wrangler.toml [env.preview.vars]). */
export function isReadOnlyDeployment(url: string | URL, d1Env?: string): boolean {
  if (!isPreviewDeployment(url)) return false;
  return !(new URL(url).hostname.toLowerCase() === STAGING_HOST && d1Env === "staging");
}
