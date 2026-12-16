"use client";

import Link from "next/link";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { ExplainProvider } from "@/components/explain/ExplainContext";
import { feedbackEnabled, feedbackHref } from "@/components/feedback/FeedbackForm";
import { TrackPageTime } from "@/components/PageTime";
import type { ResultGrowth } from "@/lib/content/data";
import type { Cheer, Philosopher, School, Test } from "@/lib/content/schema";
import { hasAnswerCode, parseResultHash, resultHash } from "@/lib/scoring/answers";
import { isOwnResult, lastResultHash } from "@/lib/scoring/last-result";
import { goRandomResult } from "@/lib/scoring/go-random-result";
import { isRandomResult } from "@/lib/scoring/random-result";
import { josa } from "@/lib/ko/josa";
import {
  biggestChanges,
  clearHistory,
  fingerprint,
  parseHistory,
  previousOf,
  readHistoryRaw,
  recordResult,
  shortDate,
  subscribeHistory,
  today,
  type PastResult,
} from "@/lib/result-history";
import { closeness, rankPeople } from "@/lib/scoring/people";
import { scoreTest } from "@/lib/scoring/score";
import { thinkingStyle } from "@/lib/scoring/style";
import { PeopleBlock, verdictLines, type ResultCardRef } from "./PeopleBlock";
import { findTension, tensionSentence } from "@/lib/scoring/tension";
import { schoolVerdict } from "@/lib/verdict/verdict";
import { HomeCta } from "./HomeCta";
import { ShareButtons } from "./ShareButtons";

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

const noSubscribe = () => () => {};

// 결과 화면의 팝업(12/7)은 주소를 /q/…/#카드, /philosophers/…/로 바꿔 둔다(pushState). 그동안 주소의 해시는 결과 답이 아니므로
// 결과 주소(/result/…)일 때만 읽고, 아니면 마지막으로 읽은 결과 해시를 그대로 쓴다(팝업을 여닫아도 결과가 사라지지 않게).
let seenResultHash = "";
function resultHashSnapshot() {
  if (window.location.pathname.startsWith("/result/")) seenResultHash = window.location.hash;
  return seenResultHash;
}

/** 랜덤 결과 표시. data-random-result가 있는 동안 이벤트·하루 합계를 보내지 않는다(lib/analytics/events). */
function RandomNote({ onNext }: { onNext: () => void }) {
  return (
    <p data-random-result className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted">
      <span>랜덤 결과(기록 안 됨)</span>
      {/* 점검 12/16 A2: /test/로 돌아가지 않고 그 자리에서 다음 랜덤 결과로(테스트 시작 화면과 같은 함수) */}
      <button type="button" onClick={onNext} className="btn-quiet -my-2.5">
        <span className="btn-quiet-face">
          다른 랜덤 결과
          <span aria-hidden className="btn-quiet-mark">
            ›
          </span>
        </span>
      </button>
    </p>
  );
}

function BrokenLink() {
  return (
    <section aria-labelledby="broken-title">
      <p className="text-sm text-muted">성향 테스트 결과</p>
      <h1 id="broken-title" className="mt-1 text-2xl font-semibold leading-snug">
        다시 계산할 수 없는 결과 링크
      </h1>
      <p className="mt-3 leading-relaxed text-muted">
        테스트 문항이 바뀌었거나 링크 일부가 잘려 같은 결과를 다시 만들 수 없습니다. 잘못된 결과를 보이지 않으려고 계산하지
        않았습니다.
      </p>
      <Link href="/test/" className="mt-6 inline-block rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-surface">
        테스트 다시 하기
      </Link>
    </section>
  );
}

/**
 * 공유받은 결과(이 탭에서 끝낸 내 결과가 아님)에 더하는 한 줄: 바로 내 테스트로(계획서 C4).
 * 공유 버튼은 늘 그대로 둔다(내 결과를 새 탭·다른 기기에서 다시 열어도 저장·공유할 수 있게, 12/4 사용자 지적).
 */
function TryItYourself() {
  return (
    <p className="mt-2 border-t border-line pt-2 text-sm">
      <Link href="/test/" className="btn-quiet -my-2.5">
        <span className="btn-quiet-face">
          나도 테스트하기
          <span aria-hidden className="btn-quiet-mark">
            ›
          </span>
        </span>
      </Link>
    </p>
  );
}

/**
 * 지난 결과와 비교(계획서 C2): 다시 하면 지난번 닮은 철학자와, 크게 늘고 준 생각의 결(±%p, 최대 2개).
 * 이 기기에만 저장한 요약으로 계산하고 서버로 보내지 않는다. '지난 결과 지우기'로 바로 지운다.
 */
function PastCompare({
  prev,
  current,
  schools,
  philosophers,
}: {
  prev: PastResult | null;
  current: Record<string, number>;
  schools: School[];
  philosophers: Philosopher[];
}) {
  if (!prev) return null;
  const name = philosophers.find((p) => p.id === prev.person)?.name;
  const order = schools.map((s) => s.id);
  const changes = biggestChanges(prev.percents, current, order);
  const schoolName = (id: string) => schools.find((s) => s.id === id)!.persona;
  const was = name ? `${name}${josa(name, "이").endsWith("이") ? "이었어요" : "였어요"}` : null;
  return (
    <div className="mt-2 border-t border-line pt-2 text-sm leading-relaxed text-muted" aria-label="지난 결과와 비교">
      <p>
        {was ? `지난번(${shortDate(prev.date)})엔 ${was}.` : `지난번(${shortDate(prev.date)}) 결과와 비교하면`}{" "}
        {changes.length > 0 ? (
          <>
            그때보다{" "}
            {changes.map((c, i) => (
              <span key={c.school} className="whitespace-nowrap">
                {i > 0 && " · "}&lsquo;{schoolName(c.school)}&rsquo;{" "}
                <span className="tabular-nums font-semibold text-ink">
                  {c.delta > 0 ? "+" : "−"}
                  {Math.abs(c.delta)}%p
                </span>
              </span>
            ))}
          </>
        ) : (
          "생각의 결 비율은 거의 같아요."
        )}
      </p>
      <button
        type="button"
        onClick={clearHistory}
        className="btn-quiet -my-2.5"
      >
        <span className="btn-quiet-face">
          지난 결과 지우기<span className="sr-only">(이 기기에만 저장돼 있어요)</span>
        </span>
      </button>
    </div>
  );
}

type Props = {
  /** 주소의 철학자 id(/result/[person]/). */
  personId: string;
  test: Test;
  schools: School[];
  philosophers: Philosopher[];
  cards: ResultCardRef[];
  /** 성장 콘텐츠(승인 항목만): 오늘 해 볼 것·지금 묻는 질문·건네는 한마디. */
  growth: ResultGrowth;
  /** 질문 id → 제목(결과 화면의 질문 팝업이 내용을 받는 동안 보이는 제목). */
  questionTitles?: Record<string, string>;
  /** 이 주소 철학자의 응원 한 문장(승인된 것만, 없으면 null → 생각의 결 공통 문장). */
  cheer?: Cheer | null;
  /** 답이 없는 링크에서 보여줄 화면(철학자 소개). 정적 HTML·하이드레이션 전에도 쓴다. */
  fallback: React.ReactNode;
  /** 브라우저에서 주소에 답이 없다고 확인된 뒤(되살릴 결과도 없음) 보여줄 화면. 없으면 fallback. */
  noAnswer?: React.ReactNode;
};

/**
 * 결과 링크(`#a=`)의 답으로 결과를 다시 계산해 보여준다. 같은 링크면 누가 열어도 같은 사람과 설명이 나온다.
 * 답이 없거나 잘못된 링크면 fallback을 보여준다.
 */
export function ResultView({ personId, test, schools, philosophers, cards, growth, questionTitles, cheer = null, fallback, noAnswer }: Props) {
  const hash = useSyncExternalStore(subscribeHash, resultHashSnapshot, () => "");
  const parsed = useMemo(() => parseResultHash(test, hash), [test, hash]);
  const answers = parsed?.answers ?? null;
  const nickname = parsed?.nickname ?? null;
  const result = useMemo(() => (answers ? scoreTest(test, schools, answers) : null), [answers, test, schools]);
  const ranking = useMemo(
    () => (result ? rankPeople(result, test, schools, philosophers, personId) : null),
    [result, test, schools, philosophers, personId],
  );
  const topId = ranking?.[0].id;
  // 해시 없이 들어왔는데 이 탭에 같은 철학자 결과가 저장돼 있으면(배포 엇갈림 등으로 해시가 빠짐) 그 해시로 되살린다.
  // 서버·하이드레이션 때는 null(정적 HTML과 같게), 브라우저에서만 읽는다.
  const path = `/result/${personId}/`;
  const restorable = useSyncExternalStore(noSubscribe, () => (hasAnswerCode(hash) ? null : lastResultHash(path)), () => null);
  const isClient = useSyncExternalStore(noSubscribe, () => true, () => false);
  // 내 결과(이 탭에서 테스트를 끝냄)가 아니면 공유받은 링크로 보고 공유 줄 아래에 '나도 테스트 해 보기'를 더한다(계획서 C4, 12/4).
  const ownTab = useSyncExternalStore(subscribeHash, () => isOwnResult(path, resultHashSnapshot()), () => true);
  // 지난 결과(C2): 이 기기 localStorage에만. 기록에 있는 결과면 다른 탭·다음 날 다시 열어도 내 결과로 본다.
  const historyRaw = useSyncExternalStore(subscribeHistory, readHistoryRaw, () => null);
  const history = useMemo(() => parseHistory(historyRaw), [historyRaw]);
  // 랜덤 결과(12/7): 지난 결과 기록·이벤트·하루 합계에 남기지 않고 '랜덤 결과(기록 안 됨)'만 작게
  const random = useSyncExternalStore(subscribeHash, () => isRandomResult(path, resultHashSnapshot()), () => false);
  const resultId = fingerprint(hash);
  const own = !random && (ownTab || history.some((x) => x.id === resultId));
  const isTop = !!answers && topId === personId;

  // 이 탭에서 방금 끝낸 내 결과만 기록한다(공유받은 결과는 남기지 않음).
  useEffect(() => {
    if (isTop && ownTab && !random && result && isOwnResult(path, resultHashSnapshot())) {
      recordResult({ id: fingerprint(resultHashSnapshot()), person: personId, percents: result.percents, date: today() });
    }
  }, [isTop, ownTab, random, result, path, personId]);

  useEffect(() => {
    // 같은 문서 안의 해시 이동이라 다시 불러오지 않고 hashchange로 결과가 그려진다.
    if (restorable) window.location.replace(path + restorable);
  }, [restorable, path]);

  // 주소의 철학자와 계산한 1위가 다르면(주소를 손으로 고친 경우 등) 맞는 결과 주소로 옮긴다.
  // 문서 이동(location.replace): router.replace는 배포가 엇갈리면 해시(답)를 떨어뜨린다(2026-12-04).
  useEffect(() => {
    if (answers && topId && topId !== personId) {
      window.location.replace(`/result/${topId}/${resultHash(test, answers, nickname)}`);
    }
  }, [answers, topId, personId, test, nickname]);

  // 주소에 답 코드(#r= 또는 #a=)가 있는데 풀 수 없으면(테스트가 바뀌었거나 링크가 잘림) '답이 없는 링크'와 구분한다.
  // 이때는 주소의 철학자를 결과처럼 보여 주지 않는다(감사 2차 12/3: 거짓 안내 '답이 담겨 있지 않아').
  if (!answers && hasAnswerCode(hash)) return <BrokenLink />;
  if (restorable) return null;
  if (!answers || !result || !ranking) return isClient && noAnswer ? noAnswer : fallback;
  if (topId !== personId) return null;
  const style = thinkingStyle(result, test, schools);
  const person = philosophers.find((p) => p.id === personId)!;
  const mainSchool = schools.find((s) => s.id === style.main)!;
  const verdict = schoolVerdict(mainSchool.id)!;
  const tension = findTension(result, style, schools);
  const total = test.questions.length;
  // 공유 버튼 두 자리(결론 카드 바로 아래 '결과', 아래 '테스트')가 같은 값을 쓴다
  const shareProps = {
    resultUrl: `${typeof window === "undefined" ? "" : window.location.origin}/result/${personId}/${resultHash(test, answers, nickname)}`,
    personName: person.name,
    personId,
    nickname,
    school: result.top,
    questionCount: total,
    image: {
      grade: `${closeness(ranking[0].similarity)} · ${ranking[0].similarity}점`,
      persona: mainSchool.persona,
      you: nickname ? `${nickname}님` : !own && !random ? "이 사람" : "당신",
      verdict: verdict.verdict,
      heard: verdict.heard[0],
      cheer: cheer?.text ?? mainSchool.strength,
      // 결론 카드와 같은 특징 줄: 장면 3 + 흔들리는 지점(있으면) 또는 겉과 속(12/16 단정형)
      features: verdictLines(mainSchool, tension ? tensionSentence(tension) : null),
      mainSchool: mainSchool.id,
      personSchool: person.school,
    },
  };

  return (
    <ExplainProvider>
      {/* 모바일은 위 여백을 조금 줄여 결론 카드가 '왜 이 결과?'까지 아래 탭 바 위에 들어오게(사용자 12/7 결정 C) */}
      <div className="space-y-8 max-sm:-mt-2">
        {/* 결과 화면 체류 시간 + 스크롤 구간(page_time, 12/9). 답으로 계산한 결과일 때만, 랜덤 결과는 안 남김 */}
        <TrackPageTime page="result" scroll disabled={random} />
        {/* 4묶음(12/3): 결론 카드 → 이 사람이 당신에게 → 다른 철학자와 비교 → 다음 행동(홈 + 공유) */}
        <PeopleBlock
          result={result}
          ranking={ranking}
          nickname={nickname}
          schools={schools}
          philosophers={philosophers}
          cards={cards}
          growth={growth}
          questionTitles={questionTitles}
          cheer={cheer}
          style={style}
          test={test}
          answers={answers}
          others={!own && !random}
          share={<ShareButtons part="result" {...shareProps} />}
          afterShare={
            random ? (
              <RandomNote onNext={() => goRandomResult(test, schools, philosophers, personId)} />
            ) : own ? (
              <PastCompare prev={previousOf(history, resultId)} current={result.percents} schools={schools} philosophers={philosophers} />
            ) : (
              <TryItYourself />
            )
          }
        />

        <HomeCta personId={personId} name={person.name}>
          <ShareButtons part="test" {...shareProps} />
        </HomeCta>

        {feedbackEnabled && (
          <p className="text-sm text-muted">
            {/* 경로만 넘긴다: 주소의 #a=…(답·닉네임)는 의견에 담기지 않는다 */}
            <Link href={feedbackHref(`/result/${personId}/`)} className="inline-flex min-h-6 items-center underline underline-offset-4 hover:text-ink">
              의견 보내기
            </Link>
          </p>
        )}
      </div>
    </ExplainProvider>
  );
}
