"use client";

import { useEffect, useRef, useState } from "react";
import { ExplainProvider } from "@/components/explain/ExplainContext";
import type { Philosopher, School, Test } from "@/lib/content/schema";
import { track } from "@/lib/analytics/events";
import { ActiveTimer, watchVisibility } from "@/lib/analytics/timing";
import { logTiming, newRun } from "@/lib/timing/client";
import { cleanNickname, decodeAnswers, encodeAnswers, resultHash } from "@/lib/scoring/answers";
import { saveLastResult } from "@/lib/scoring/last-result";
import { markRandomResult } from "@/lib/scoring/random-result";
import { rankPeople } from "@/lib/scoring/people";
import { scoreTest, type Answers } from "@/lib/scoring/score";
import { QuestionStep } from "./QuestionStep";
import { TestIntro, TestPick } from "./TestIntro";

type Props = {
  test: Test;
  schools: School[];
  philosophers: Philosopher[];
  /** 이지선다 테스트 카드 수(시작 화면 안내 줄). */
  quickTotal: number;
};

/** 자세한 테스트(닉네임 → 문항) 화면을 여는 주소 해시. /test/ 기본은 이지선다 시작 화면(사용자 12/10 "테스트 기본을 이지선다로"). */
export const FULL_HASH = "#full";

/** 진행 중인 답·닉네임을 이 탭에만 임시 저장한다(새로고침해도 이어서). 탭을 닫으면 사라지고, 서버로 보내지 않는다. */
const PROGRESS_KEY = "test-progress:v3"; // 3판(선지 4개 새 문항 세트): 옛 진행 기록은 다른 문항이라 버린다

type Progress = { answers: Answers; step: number; nickname: string; ms: number; run: string | null };

function readProgress(test: Test): Progress | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(PROGRESS_KEY) ?? "null") as
      | { a?: string; step?: number; n?: string; t?: number; r?: string }
      | null;
    const nickname = cleanNickname(saved?.n);
    if (!nickname) return null;
    const answers = decodeAnswers(test, saved?.a) ?? {};
    const step = Math.min(Math.max(0, Number(saved?.step) || 0), test.questions.length - 1);
    const run = typeof saved?.r === "string" && /^[0-9a-f]{16}$/.test(saved.r) ? saved.r : null;
    return { answers, step, nickname, ms: Number(saved?.t) || 0, run };
  } catch {
    return null;
  }
}

/**
 * 성향 테스트: 시작 화면(닉네임·동의) → 문항 → 결과 링크.
 * 답과 닉네임은 서버로 보내지 않고 결과 링크의 '#' 뒤에만 담는다.
 */
export function TestFlow({ test, schools, philosophers, quickTotal }: Props) {
  const [nickname, setNickname] = useState<string | null>(null);
  // 시작 화면: 기본은 이지선다 안내(주 버튼 → /test/quick/), '#full'이면 자세한 테스트 닉네임 화면. 뒤로 가기(해시 바뀜)도 따른다.
  const [full, setFull] = useState(false);
  useEffect(() => {
    const sync = () => setFull(window.location.hash === FULL_HASH);
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  // 첫 문항에서 '이전'으로 시작 화면에 돌아가도 닉네임을 그대로 채워 둔다(지인 테스트 피드백 12/3)
  const [draftNickname, setDraftNickname] = useState("");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const question = test.questions[step];
  const last = step === test.questions.length - 1;
  const chosen = answers[question.id];
  // 시간 기록(12/9, D1 /api/timing, docs/analytics.md): 테스트 전체(시작하기 → 결과 보기)와 지금 문항의 활성 시간. 답 내용은 담지 않는다.
  // run = 이번 회차 무작위 값(새로고침해도 이 탭 진행 기록에서 이어 씀, 끝나면 진행 기록과 함께 사라짐).
  const testTimer = useRef<ActiveTimer | null>(null);
  const restoredMs = useRef(0);
  const run = useRef<string | null>(null);
  const qTimer = useRef<{ id: string; timer: ActiveTimer; changes: number; revisit: boolean } | null>(null);
  const passed = useRef(new Set<string>());

  // 저장된 진행 상황 복원(시작 화면을 이미 지났다면 건너뛴다). sessionStorage는 마운트 뒤에 읽는다.
  useEffect(() => {
    const saved = readProgress(test);
    if (!saved) return;
    queueMicrotask(() => {
      restoredMs.current = saved.ms;
      run.current = saved.run;
      setNickname(saved.nickname);
      setAnswers(saved.answers);
      setStep(saved.step);
    });
  }, [test]);

  useEffect(() => {
    if (!nickname) return;
    try {
      const t = testTimer.current?.elapsed() ?? restoredMs.current;
      sessionStorage.setItem(PROGRESS_KEY, JSON.stringify({ a: encodeAnswers(test, answers), step, n: nickname, t, r: run.current ?? undefined }));
    } catch {
      // 저장이 막힌 브라우저(사생활 보호 모드 등)에서는 이어하기만 안 된다.
    }
  }, [answers, step, nickname, test]);

  // 문항이 보이기 시작하면 그 문항 타이머를 새로 건다(새로고침으로 이어 하면 테스트 타이머도 이어서).
  const questionId = question.id;
  useEffect(() => {
    if (!nickname) return;
    testTimer.current ??= new ActiveTimer(undefined, restoredMs.current);
    run.current ??= newRun();
    qTimer.current = { id: questionId, timer: new ActiveTimer(), changes: 0, revisit: passed.current.has(questionId) };
  }, [nickname, questionId]);
  useEffect(() => watchVisibility(() => [testTimer.current, qTimer.current?.timer]), []);

  function choose(optionId: string) {
    if (chosen && chosen !== optionId && qTimer.current) qTimer.current.changes += 1;
    setAnswers({ ...answers, [question.id]: optionId });
  }

  /** 지금 문항을 '다음'·'결과 보기'로 지나갈 때 한 번(모아 두었다가 묶어 보냄). */
  function sendQuestionTime() {
    const q = qTimer.current;
    if (!q || q.id !== question.id) return;
    passed.current.add(q.id);
    logTiming(
      { e: "question_time", t: q.id, ms: q.timer.elapsed(), pos: step + 1, changes: q.changes, revisit: q.revisit },
      { run: run.current ?? undefined },
    );
  }

  function next() {
    if (!chosen) return;
    sendQuestionTime();
    if (!last) {
      setStep(step + 1);
      return;
    }
    const result = scoreTest(test, schools, answers);
    const person = rankPeople(result, test, schools, philosophers)[0].id;
    track("test_complete", { top: result.top });
    // 문서 이동 직전이라 모아 둔 문항 시간과 함께 바로 보낸다(sendBeacon은 이동해도 끊기지 않음)
    logTiming({ e: "test_complete", t: "full", ms: testTimer.current?.elapsed() ?? 0 }, { run: run.current ?? undefined, now: true });
    try {
      sessionStorage.removeItem(PROGRESS_KEY);
    } catch {}
    const path = `/result/${person}/`;
    const hash = resultHash(test, answers, nickname);
    saveLastResult(path, hash);
    // router.push가 아니라 문서 이동: 테스트 도중 새 배포가 나가면 Next가 결과로 가며 해시(답)를 떨어뜨린다
    // (Next 16 빌드 불일치 → 해시 없는 하드 이동, 2026-12-04 사용자 보고). 문서 이동은 해시를 지키고 늘 최신 빌드를 받는다.
    window.location.assign(path + hash);
  }

  // 랜덤 결과(12/7): 문항마다 무작위로 고른 답을 실제 계산 그대로. 내 결과로 저장하지 않고(saveLastResult 없음)
  // test_complete도 세지 않는다. 결과 화면은 표시를 보고 기록·이벤트를 남기지 않는다.
  function randomResult() {
    const random: Answers = Object.fromEntries(
      test.questions.map((q) => [q.id, q.options[Math.floor(Math.random() * q.options.length)].id]),
    );
    const person = rankPeople(scoreTest(test, schools, random), test, schools, philosophers)[0].id;
    const path = `/result/${person}/`;
    const hash = resultHash(test, random, null);
    markRandomResult(path, hash);
    window.location.assign(path + hash);
  }

  if (!nickname && !full) {
    return <TestPick quickTotal={quickTotal} total={test.questions.length} onRandom={randomResult} />;
  }

  if (!nickname) {
    return (
      <ExplainProvider>
        <TestIntro
          total={test.questions.length}
          initialNickname={draftNickname}
          onStart={(n) => {
            track("test_start", {});
            setNickname(n);
          }}
        />
      </ExplainProvider>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        next();
      }}
    >
      <QuestionStep
        question={question}
        index={step}
        total={test.questions.length}
        value={chosen}
        onChange={choose}
      />
      <div className="mt-8 flex gap-3">
        {/* 첫 문항에서도 '이전': 시작 화면으로(닉네임·고른 답 유지). 지인 테스트 피드백 12/3 */}
        <button
          type="button"
          onClick={() => {
            if (step > 0) return setStep(step - 1);
            setDraftNickname(nickname);
            setFull(true);
            setNickname(null);
          }}
          className="btn-secondary"
        >
          이전
        </button>
        <button
          type="submit"
          disabled={!chosen}
          className="btn-primary flex-1"
        >
          {last ? "결과 보기" : "다음"}
        </button>
      </div>
      <p className="mt-6 text-xs leading-relaxed text-muted">정답은 없어요. 가장 가까운 것 하나를 고르세요.</p>
    </form>
  );
}
