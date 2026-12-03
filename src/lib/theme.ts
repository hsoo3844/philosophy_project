/**
 * 테마 선택. system = 기기 설정을 따름(기본), light/dark = 고정.
 * 선택은 이 브라우저의 localStorage에만 저장한다. 서버로 보내지 않는다.
 */
export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_KEY = "theme";

export const THEME_LABELS: Record<Theme, string> = { system: "기기 설정", light: "밝게", dark: "어둡게" };

export function isTheme(v: unknown): v is Theme {
  return typeof v === "string" && (THEMES as readonly string[]).includes(v);
}

/** <html data-theme>을 맞춘다. system이면 속성을 지워 CSS의 prefers-color-scheme이 정하게 한다. */
export function applyTheme(theme: Theme, root: HTMLElement = document.documentElement) {
  if (theme === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", theme);
}

/**
 * 페이지가 그려지기 전에 <head>에서 실행하는 스크립트. 저장된 선택을 바로 적용해,
 * 밝게 그렸다가 어둡게 바뀌는 깜빡임을 막는다. 저장소가 막힌 브라우저에서는 기기 설정을 따른다.
 */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}`;
