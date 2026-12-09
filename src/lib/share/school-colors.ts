/**
 * 공유 이미지에 쓰는 생각의 결 색(밝은 테마 값). 이미지는 기기 테마와 상관없이 늘 밝은 종이 톤이라
 * 화면의 CSS 변수(어두운 테마면 어두운 값)를 읽지 않고 이 표를 쓴다. globals.css :root 값과 같은지 school-colors.test.ts가 지킨다.
 */
export const SCHOOL_COLORS: Record<string, { sc: string; soft: string; line: string }> = {
  stoic: { sc: "#5b6767", soft: "#eff1f1", line: "#b8c0c0" },
  epicurean: { sc: "#685c63", soft: "#f1eff0", line: "#c1b9bd" },
  existential: { sc: "#685e5c", soft: "#f0eeee", line: "#c0b9b8" },
  pessimist: { sc: "#645e6a", soft: "#f0eff1", line: "#bebac2" },
  taoist: { sc: "#63675b", soft: "#f1f1f0", line: "#bdc0b8" },
  buddhist: { sc: "#66625a", soft: "#f1f0ef", line: "#c0bdb8" },
  community: { sc: "#5d6966", soft: "#f0f1f1", line: "#bbc2c0" },
};

/** 표에 없는 결이면 무채색으로. */
export const schoolColors = (id: string) => SCHOOL_COLORS[id] ?? { sc: "#1e1d1b", soft: "#f5f4f3", line: "#e3e1df" };
