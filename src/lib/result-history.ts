/**
 * 지난 테스트 결과(계획서 C2, 사용자 결정 2026-12-04): 다시 하면 지난번보다 어느 결이 늘고 줄었는지 보여 주려고
 * 이 브라우저(localStorage)에만 결과 요약을 남긴다. 서버로 보내지 않는다.
 * 남기는 것: 같은 결과인지 알아보는 짧은 값(주소 해시의 지문, 답·닉네임으로 되돌릴 수 없음), 닮은 철학자 id, 결 비율, 날짜.
 * 저장소가 막힌 브라우저(사생활 보호 창 등)에서는 비교만 안 보이고 결과는 그대로.
 */
export const HISTORY_KEY = "result-history:v1";
/** 최근 몇 개까지 남기나. */
export const HISTORY_MAX = 10;
/** 같은 탭의 다른 컴포넌트에 바뀜을 알리는 이벤트(storage 이벤트는 다른 탭에서만 온다). */
const EVENT = "result-history-change";

export type PastResult = {
  /** 결과 주소 해시(#r=…)의 지문. */
  id: string;
  person: string;
  /** 결 id → 정수 %. */
  percents: Record<string, number>;
  /** 기기 시간 기준 YYYY-MM-DD. */
  date: string;
};

/** FNV-1a 32비트 → 36진수. 같은 해시면 같은 값, 해시를 되살릴 수는 없다. */
export function fingerprint(hash: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < hash.length; i++) {
    h ^= hash.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/** 저장된 글을 안전하게 읽는다(모양이 이상한 항목은 버림). */
export function parseHistory(raw: string | null): PastResult[] {
  if (!raw) return [];
  try {
    const list = JSON.parse(raw) as unknown;
    if (!Array.isArray(list)) return [];
    return list.filter(
      (x): x is PastResult =>
        !!x &&
        typeof x.id === "string" &&
        typeof x.person === "string" &&
        typeof x.date === "string" &&
        !!x.percents &&
        typeof x.percents === "object",
    );
  } catch {
    return [];
  }
}

/** 새 결과를 더한 목록(이미 있는 결과면 그대로, 최근 HISTORY_MAX개). */
export function withResult(list: PastResult[], entry: PastResult): PastResult[] {
  if (list.some((x) => x.id === entry.id)) return list;
  return [...list, entry].slice(-HISTORY_MAX);
}

/** 이 결과 바로 전의 결과. 이 결과가 목록에 없으면 가장 최근 것. */
export function previousOf(list: PastResult[], id: string): PastResult | null {
  const i = list.findIndex((x) => x.id === id);
  if (i === -1) return list.at(-1) ?? null;
  return i > 0 ? list[i - 1] : null;
}

export type SchoolChange = { school: string; delta: number };

/** 지난번 대비 크게 바뀐 결(|변화| ≥ min %p) 최대 n개, 변화 큰 순 → 결 순서. */
export function biggestChanges(prev: Record<string, number>, cur: Record<string, number>, order: string[], n = 2, min = 3): SchoolChange[] {
  return order
    .map((school) => ({ school, delta: (cur[school] ?? 0) - (prev[school] ?? 0) }))
    .filter((c) => Math.abs(c.delta) >= min)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta) || order.indexOf(a.school) - order.indexOf(b.school))
    .slice(0, n);
}

/** 기기 시간 기준 오늘(YYYY-MM-DD). */
export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** 12/20처럼 짧게. */
export function shortDate(date: string): string {
  const [, m, d] = date.split("-");
  return `${Number(m)}/${Number(d)}`;
}

// ── 브라우저 저장소(모두 try/catch: 막혀 있어도 결과 화면은 정상) ──

export function readHistoryRaw(): string | null {
  try {
    return localStorage.getItem(HISTORY_KEY);
  } catch {
    return null;
  }
}

export function recordResult(entry: PastResult) {
  try {
    const list = parseHistory(readHistoryRaw());
    const next = withResult(list, entry);
    if (next === list) return;
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // 저장이 막힌 브라우저: 비교만 안 보인다.
  }
}

export function clearHistory() {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // 무시
  }
  window.dispatchEvent(new Event(EVENT));
}

/** useSyncExternalStore용 구독: 같은 탭(EVENT)과 다른 탭(storage) 모두. */
export function subscribeHistory(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
