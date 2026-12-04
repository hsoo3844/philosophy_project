/**
 * 이 탭에서 마지막으로 본 테스트 결과 주소(경로 + `#r=…`)를 sessionStorage에 둔다(서버로 보내지 않음, 탭을 닫으면 사라짐).
 *
 * 왜(2026-12-04 사용자 보고): 테스트 도중 새 배포가 나가면 Next가 결과 화면을 새로 불러오면서 주소의 해시(답)를 떨어뜨린다
 * (Next 16 fetch-server-response의 빌드 불일치 분기). 이동은 `location.assign`으로 바꿨지만, 해시가 다른 경로로 빠져도
 * 같은 탭이면 내 결과를 되살릴 수 있게 안전망으로 남긴다.
 */
const KEY = "last-result:v1";

/** 결과 주소를 저장한다. path는 `/result/<id>/`, hash는 `#r=…`. */
export function saveLastResult(path: string, hash: string) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ path, hash }));
  } catch {
    // 저장이 막힌 브라우저에서는 되살리기만 안 된다.
  }
}

/** 이 경로로 저장된 결과 해시. 없거나 다른 철학자 결과면 null. */
export function lastResultHash(path: string): string | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { path?: unknown; hash?: unknown } | null;
    if (saved?.path !== path || typeof saved.hash !== "string" || !saved.hash.startsWith("#")) return null;
    return saved.hash;
  } catch {
    return null;
  }
}

/**
 * 이 탭에서 테스트를 끝내고 본 결과(같은 경로·같은 해시)인가. 아니면 공유받은 링크이거나 다른 탭에서 연 것(계획서 C4).
 * 저장소가 막혀 있으면 false(남의 결과처럼 '나도 해 보기'가 보일 뿐 결과는 그대로).
 */
export function isOwnResult(path: string, hash: string): boolean {
  return hash !== "" && lastResultHash(path) === hash;
}
