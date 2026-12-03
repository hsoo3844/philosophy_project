/** 받침 유무에 따라 조사를 고른다. 한글이 아닌 끝 글자(숫자·문장부호)는 받침 없음으로 본다. */
function hasFinal(word: string) {
  const last = word.replace(/[\s'"‘’“”.,!?…)\]]+$/u, "").at(-1);
  if (!last) return false;
  const code = last.charCodeAt(0) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0;
}

/** 이래: "플라톤이래요 / 루소래요"처럼 서술격 조사 '이다'를 전하는 말. */
/** 이었: "…것이었어요 / …였어요"(서술격 조사 과거). */
const PAIRS = { 은: ["은", "는"], 이: ["이", "가"], 을: ["을", "를"], 과: ["과", "와"], 이래: ["이래", "래"], 이었: ["이었", "였"], 이라면: ["이라면", "라면"] } as const;

/** josa("에픽테토스", "은") → "에픽테토스는" */
export function josa(word: string, kind: keyof typeof PAIRS) {
  const [withFinal, without] = PAIRS[kind];
  return word + (hasFinal(word) ? withFinal : without);
}

/** 조사만 돌려준다. 단어와 조사 사이에 따옴표 같은 다른 글자가 들어갈 때 쓴다. */
export function josaOnly(word: string, kind: keyof typeof PAIRS) {
  return josa(word, kind).slice(word.length);
}
