/** 원어 언어 코드 → 화면 이름(카드 원문·오늘의 한 문장·개념 풀이). */
const LANG_NAMES: Record<string, string> = {
  grc: "고대 그리스어",
  la: "라틴어",
  lzh: "고전 중국어",
  zh: "중국어",
  pi: "팔리어",
  sa: "산스크리트어",
  de: "독일어",
  fr: "프랑스어",
  da: "덴마크어",
  en: "영어",
};

export function langName(lang: string) {
  return LANG_NAMES[lang] ?? lang;
}
