/**
 * 공유 이미지에 쓰는 생각의 결 색(밝은 테마 값). 이미지는 기기 테마와 상관없이 늘 밝은 종이 톤이라
 * 화면의 CSS 변수(어두운 테마면 어두운 값)를 읽지 않고 이 표를 쓴다. globals.css :root 값과 같은지 school-colors.test.ts가 지킨다.
 */
export const SCHOOL_COLORS: Record<string, { sc: string; soft: string; line: string }> = {
  stoic: { sc: "#3f6c6c", soft: "#e5f4f3", line: "#a5c5c5" },
  epicurean: { sc: "#8b4a70", soft: "#feeaf4", line: "#e0acc8" },
  existential: { sc: "#944b40", soft: "#ffeae6", line: "#e7ada3" },
  pessimist: { sc: "#715391", soft: "#f4ecff", line: "#c8b3e3" },
  taoist: { sc: "#566d27", soft: "#ecf4e1", line: "#b3c695" },
  buddhist: { sc: "#815c0a", soft: "#faefdd", line: "#d6b98a" },
  community: { sc: "#00755a", soft: "#e0f6ed", line: "#90cdb7" },
};

/** 표에 없는 결이면 무채색으로. */
export const schoolColors = (id: string) => SCHOOL_COLORS[id] ?? { sc: "#1f1d1a", soft: "#f7f4ee", line: "#e7e1d6" };
