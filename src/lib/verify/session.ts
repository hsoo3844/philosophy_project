/**
 * 지인 검증 참여 표시와 쓰던 설문(이 탭의 sessionStorage에만, 서버로 보내지 않음. 탭을 닫으면 사라짐).
 * 참여 표시가 있으면 다른 화면 아래에 '테스트 하기 / 설문 하기' 띠가 보여, 테스트를 마치고 설문으로 돌아오는 길이 끊기지 않는다.
 */
import { EMPTY_DRAFT, type SurveyDraft } from "./survey";

export const VERIFY_KEY = "verify:v1";
export const VERIFY_DRAFT_KEY = "verify-draft:v1";
const EVENT = "verify-change";

/** null = 참여 중 아님, "start" = 아직 결과 전, "result" = 결과 화면을 봄. */
export type VerifyStage = "start" | "result";

export function readStage(): VerifyStage | null {
  try {
    const v = sessionStorage.getItem(VERIFY_KEY);
    return v === "start" || v === "result" ? v : null;
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // 저장이 막힌 브라우저: 띠와 임시 저장만 안 된다(안내 화면에서 설문으로 갈 수 있음).
  }
}

/** 참여 표시를 남긴다. 결과까지 본 표시는 뒤로 돌리지 않는다. */
export function setStage(stage: VerifyStage) {
  if (stage === "start" && readStage() === "result") return;
  write(VERIFY_KEY, stage);
  window.dispatchEvent(new Event(EVENT));
}

/** 제출 뒤: 표시와 쓰던 글을 지운다. */
export function finishVerify() {
  write(VERIFY_KEY, null);
  write(VERIFY_DRAFT_KEY, null);
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeStage(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

export function readDraft(): SurveyDraft {
  try {
    const saved = JSON.parse(sessionStorage.getItem(VERIFY_DRAFT_KEY) ?? "null") as Partial<SurveyDraft> | null;
    if (!saved || typeof saved !== "object") return EMPTY_DRAFT;
    return { ...EMPTY_DRAFT, ...saved, stuck: Array.isArray(saved.stuck) ? saved.stuck : [] };
  } catch {
    return EMPTY_DRAFT;
  }
}

export const saveDraft = (draft: SurveyDraft) => write(VERIFY_DRAFT_KEY, JSON.stringify(draft));
