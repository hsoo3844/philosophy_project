/**
 * 조심할 점(schools.json watchOut). 12/14부터 한 문장(다독이는 뒷문장 삭제). 두 문장이면 결론 카드는 앞문장만.
 * 결론 카드는 두 줄 안에 들도록 앞문장만(말줄임 없이), 전체 문장은 '왜 이 결과?'·공유 이미지·홈 생각 스타일 팝업에서 보인다(사용자 결정 12/4).
 */
export function watchShort(watchOut: string): string {
  return watchOut.split(/(?<=\.)\s+/)[0].replace(/\.$/, "");
}
