import { josa } from "@/lib/ko/josa";
import { NICKNAME_MAX, cleanNickname } from "@/lib/scoring/answers";

/** 1단계 닉네임(사용자 12/8): 선택, 최대 10자. 2단계와 같은 정리 함수(cleanNickname)를 쓰되 길이는 10자로 자른다. */
export const QUICK_NICKNAME_MAX = Math.min(10, NICKNAME_MAX);
/** 기기에만 저장(서버 전송·기록 없음). 2단계 닉네임(결과 링크·탭 진행 기록)과는 따로 둔다. */
export const QUICK_NICKNAME_KEY = "quick-nickname:v1";

export function cleanQuickNickname(
  v: string | null | undefined,
): string | null {
  const c = cleanNickname(v);
  return c ? Array.from(c).slice(0, QUICK_NICKNAME_MAX).join("") : null;
}

const KIND = {
  이었: "이었",
  은: "은",
  는: "은",
  이: "이",
  가: "이",
  을: "을",
  를: "을",
  과: "과",
  와: "과",
} as const;

/**
 * 결말 문장의 '당신'을 닉네임으로(조사는 받침에 맞게: 당신은 → 민지는, 당신이었다 → 민지였다).
 * '당신들'(여럿을 가리킴)은 그대로 둔다. 닉네임이 없으면 원문 그대로.
 */
export function withName(text: string, name: string | null): string {
  if (!name) return text;
  return text.replace(
    /당신(?!들)(이었|은|는|이|가|을|를|과|와)?/g,
    (_, p?: keyof typeof KIND) => (p ? josa(name, KIND[p]) : name),
  );
}
