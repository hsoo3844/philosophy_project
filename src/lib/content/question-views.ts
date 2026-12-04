import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * 빌드 때 읽는 질문별 열람 합계(scripts/fetch-question-views.ts가 배포 직전에 D1에서 받아 둔 파일, 저장소에는 넣지 않음).
 * 파일이 없거나 깨졌으면 null → 고정 무작위 순서(question-order.ts). 로컬·PR·E2E 빌드는 늘 null.
 */
export const QUESTION_VIEWS_FILE = ".question-views.json";

export function parseQuestionViews(raw: unknown): Record<string, number> | null {
  const views = (raw as { views?: unknown } | null)?.views;
  if (!views || typeof views !== "object" || Array.isArray(views)) return null;
  const out: Record<string, number> = {};
  for (const [id, n] of Object.entries(views)) {
    if (/^[a-z0-9-]{1,60}$/.test(id) && Number.isFinite(n) && (n as number) >= 0) out[id] = Math.floor(n as number);
  }
  return out;
}

export function loadQuestionViews(): Record<string, number> | null {
  const file = join(process.cwd(), process.env.QUESTION_VIEWS_FILE ?? QUESTION_VIEWS_FILE);
  if (!existsSync(file)) return null;
  try {
    return parseQuestionViews(JSON.parse(readFileSync(file, "utf8")));
  } catch {
    return null;
  }
}
