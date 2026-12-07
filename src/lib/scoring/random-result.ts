import { isPreviewDeployment } from "@/lib/deploy-host";

/**
 * 개발용 랜덤 결과(사용자 12/7 "결과 페이지 보려고 계속 답변 누르는 거 귀찮음").
 * 테스트 시작 화면의 '랜덤 결과' 버튼은 주소에 `?dev`가 있거나 미리보기 배포(develop·drafts·<해시> 주소)에서만 보인다.
 * 답은 무작위지만 결과는 실제 계산 그대로다. 이 탭에서 이 경로로 만든 결과 주소를 sessionStorage에 표시해 두고,
 * 결과 화면은 그 결과를 지난 결과 기록·이벤트·하루 합계(D1)에 남기지 않는다(화면에 '랜덤 결과(기록 안 됨)').
 */
const KEY = "random-result:v1";

/** 랜덤 결과 버튼을 보일지(브라우저에서만 판단). */
export function devToolsVisible(href: string): boolean {
  const url = new URL(href);
  return url.searchParams.has("dev") || isPreviewDeployment(url);
}

/** 이번에 만든 랜덤 결과 주소(경로 + `#r=…`)를 표시한다. */
export function markRandomResult(path: string, hash: string) {
  try {
    sessionStorage.setItem(KEY, path + hash);
  } catch {
    // 저장이 막힌 브라우저: 표시만 안 될 뿐(이 경로는 원래 내 결과로 저장하지 않아 기록에도 남지 않는다)
  }
}

/** 이 결과(경로 + 해시)가 이 탭에서 만든 랜덤 결과인가. */
export function isRandomResult(path: string, hash: string): boolean {
  try {
    return hash !== "" && sessionStorage.getItem(KEY) === path + hash;
  } catch {
    return false;
  }
}

/** 지금 화면이 랜덤 결과인가(결과 화면이 표시 요소에 data-random-result를 둔다). 이벤트·하루 합계를 보내지 않는 데 쓴다. */
export const onRandomResult = () => typeof document !== "undefined" && document.querySelector("[data-random-result]") !== null;
