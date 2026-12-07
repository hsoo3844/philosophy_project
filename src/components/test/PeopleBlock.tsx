"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { useExplain } from "@/components/explain/ExplainContext";
import { Avatar } from "@/components/avatar/Avatar";
import { QUOTE_LABEL } from "@/components/growth/Growth";
import { track } from "@/lib/analytics/events";
import { josa, josaOnly } from "@/lib/ko/josa";
import type { Cheer, Philosopher, School, Test } from "@/lib/content/schema";
import { tiedWithTop, contrastFor, echoesFor, farthestPerson, sharedHigh, type PersonMatch, closeness } from "@/lib/scoring/people";
import type { Answers, ScoreResult } from "@/lib/scoring/score";
import type { ResultGrowth } from "@/lib/content/data";
import type { ThinkingStyle } from "@/lib/scoring/style";
import { findTension, tensionSentence } from "@/lib/scoring/tension";
import { watchShort } from "@/lib/scoring/watch";
import { CompareBars } from "./CompareBars";
import { ModalLink, ResultModals, type ModalTarget } from "./ResultModals";

/** 결과 화면에 필요한 카드 정보(공개 카드만 넘어온다. 목록에 없는 카드는 링크하지 않는다). */
export type ResultCardRef = { id: string; philosopher: string; question: string; hook: string | null };

type Props = {
  result: ScoreResult;
  ranking: PersonMatch[];
  nickname: string | null;
  schools: School[];
  philosophers: Philosopher[];
  cards: ResultCardRef[];
  test: Test;
  answers: Answers;
  /** 성장 콘텐츠(승인 항목만, 철학자 id → 항목). 없으면 그 카드를 그리지 않는다. */
  growth?: ResultGrowth;
  /** 생각 스타일(평균 대비 %p·결론 결). */
  style: ThinkingStyle;
  /** 가장 닮은 철학자의 응원 한 문장(승인된 것만). 없으면 생각의 결 공통 문장(schools[].strength). */
  cheer?: Cheer | null;
  /** 결론 카드 바로 아래(카드 바깥) 공유 줄(이미지 저장·결과 공유, 사용자 12/7). */
  share?: React.ReactNode;
  /** 이 기기에서 방금 한 내 결과가 아님(공유받은 링크 등). 닉네임이 없으면 '나' 대신 '이 사람'으로 쓴다(계획서 C4). */
  others?: boolean;
  /** 결론 카드 안 '왜 이 결과?' 바로 아래 작은 줄(공유받은 결과의 '나도 테스트 해 보기', 지난 결과 비교 등). */
  afterShare?: React.ReactNode;
  /** 질문 id → 제목. 질문 팝업이 내용을 받는 동안 제목으로 먼저 보인다. */
  questionTitles?: Record<string, string>;
};

/**
 * 특징 줄: 생각 방식 3줄 + 한 스푼 1줄 + 조심할 점 1줄(최대 5줄). 결론 카드와 공유 이미지가 같이 쓴다.
 * 조심할 점은 결론 카드에선 앞문장만(두 줄 안), 공유 이미지(full)는 다독이는 뒷문장까지.
 */
export function featureLines(main: School, extra: School | null, full = false): { key: string; lead?: string; text: string }[] {
  return [
    ...main.thinking.map((t) => ({ key: t, text: t })),
    ...(extra ? [{ key: "extra", lead: `‘${extra.name}’ 한 스푼`, text: extra.thinking[0] }] : []),
    { key: "watch", lead: "이럴 땐 조심", text: full ? main.watchOut : watchShort(main.watchOut) },
  ];
}

/** `**구절**`로 표시한 핵심 구절만 굵게(콘텐츠에 표시가 없으면 그대로). 색은 쓰지 않는다(design.md: 파랑은 장식 금지). */
function Emph({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {parts.map((t, i) =>
        i % 2 ? (
          <strong key={i} className="font-semibold">
            {t}
          </strong>
        ) : (
          <Fragment key={i}>{t}</Fragment>
        ),
      )}
    </>
  );
}

/**
 * 결과 화면 본문(2026-12-03 4묶음 재구성, 사용자 요청 "요소 종류가 너무 많다 · 펼치는 액션이 너무 많다 · 2열 직사각형").
 * ① 결론 카드(전체 폭): 가장 닮은 철학자(h1, 등급 먼저) + 생각 스타일(제목 없이 바로: 별명·한 줄·응원 한 문장·특징 줄).
 *    접힘은 '왜 이 결과?' 하나뿐(설명 가능성: 근거는 지우지 않고 접는다). 그 안에서 줄별 근거는 "왜?"로 한 번에 하나.
 * ② '{이름}이 당신에게': 오늘 이렇게·지금 묻는 질문을 2열 링크 카드로(펼침 없음). 묶음마다 제목(h3) 하나, 카드엔 라벨 없음(12/7).
 * ③ '다른 철학자와 비교': 그다음 2명 + 가장 먼 1명, 링크 카드. 역시 묶음 제목 h3 두 개.
 * ④ 다음 행동(ResultView): 질문 카드 둘러보기 + 공유.
 * 결 색(디자이너 팀의 `--school-<id>` 토큰) 자리는 `school-card`·`school-chip` 클래스와 `data-school`로 표시만 해 둔다.
 */
export function PeopleBlock({ result, ranking, nickname, schools, philosophers, cards, test, answers, growth = {}, style, cheer = null, share, others = false, afterShare, questionTitles = {} }: Props) {
  const byId = new Map(philosophers.map((p) => [p.id, p]));
  const schoolById = new Map(schools.map((s) => [s.id, s]));
  const me = nickname ? `${nickname}님` : others ? "이 사람" : "나";
  const top = byId.get(ranking[0].id)!;
  const main = schoolById.get(style.main)!;
  const extra = style.extra ? schoolById.get(style.extra)! : null;
  const tied = tiedWithTop(ranking).map((m) => byId.get(m.id)!.name);
  const next = ranking.slice(1, 3);
  const farMatch = farthestPerson(ranking, philosophers);
  const far = byId.get(farMatch.id)!;
  const word = growth[far.id]?.opposite ?? null;

  return (
    <ResultModals schools={schools} questionTitles={questionTitles}>
    <div className="space-y-8">
      <div>
        <Conclusion
          {...{ result, ranking, me, schools, philosophers, cards, test, answers, style, top, main, extra, tied, far, farMatch, cheer, afterShare }}
        />
        {/* 공유 줄은 결론 카드(섹션) 바로 아래, 카드 바깥(사용자 12/7 "저장 및 공유는 해당 섹션 바로 밑에 별도의 버튼으로") */}
        {share && <div className="mt-3">{share}</div>}
      </div>
      {/* 그래프는 '왜 이 결과?' 펼침 밖 별도 섹션으로 처음부터(사용자 12/7 "펼쳐서 보이는 거 말고 처음부터, 다른 섹션으로").
          줄을 누르면 그 점수를 준 내 답(한 번에 하나, Esc로 그 줄로).
          철학자 막대 = 그 사람이 이 테스트를 성향대로 답했을 때의 기대 비율(bars, 사용자 12/7). 닮은 순서는 대표 성향(profile) 그대로. */}
      <section id="result-bars" aria-labelledby="bars-title">
        <h2 id="bars-title" className="font-semibold">
          생각의 결 비율
        </h2>
        <div className="mt-3">
          <CompareBars
            result={result}
            schools={schools}
            test={test}
            style={style}
            me={me}
            person={{ name: top.name, school: top.school, profile: top.bars }}
          />
        </div>
      </section>
      <ForYou top={top} growth={growth} cards={cards} test={test} answers={answers} />

      <section aria-labelledby="compare-title">
        <h2 id="compare-title" className="font-semibold">
          다른 철학자와 비교
        </h2>
        {/* 카드마다 붙던 같은 라벨은 묶음 제목(h3) 하나로(사용자 12/7). 모바일: 닮은 2명 2열 + 가장 먼 1명 전체 폭, sm 이상: 한 줄 3칸 */}
        <div className="mt-3 grid gap-4 sm:grid-cols-3 sm:gap-3">
          <div className="flex flex-col sm:col-span-2">
            <GroupTitle id="next-title">그다음으로 닮은 사람</GroupTitle>
            <ul aria-labelledby="next-title" className="mt-2 grid flex-1 grid-cols-2 gap-3">
              {next.map((m) => {
                const p = byId.get(m.id)!;
                return (
                  <li key={m.id}>
                    <Tile to={{ kind: "philosopher", id: p.id, name: p.name }} school={p.school}>
                      <span className="flex items-center gap-2">
                        <Avatar id={p.id} name={p.name} size={36} />
                        <span className="font-semibold leading-snug">{p.name}</span>
                      </span>
                      <span className="mt-1.5 block text-sm tabular-nums text-muted">
                        {closeness(m.similarity)} · {m.similarity}점
                      </span>
                    </Tile>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="flex flex-col">
            <GroupTitle id="far-title">가장 먼 사람</GroupTitle>
            <ul aria-labelledby="far-title" className="mt-2 grid flex-1">
              <li>
                <Tile to={{ kind: "philosopher", id: far.id, name: far.name }} school={far.school}>
                  <span className="flex items-center gap-2">
                    <Avatar id={far.id} name={far.name} size={36} />
                    <span className="font-semibold leading-snug">{far.name}</span>
                    <span className="ml-auto text-sm tabular-nums text-muted">
                      {closeness(farMatch.similarity)} · {farMatch.similarity}점
                    </span>
                  </span>
                  {word ? (
                    <>
                      <span className="mt-2 line-clamp-3 text-sm leading-relaxed">&ldquo;{word.text}&rdquo;</span>
                      <span className="mt-1.5 block text-xs text-muted">
                        {josa(far.name, "이")} 건네는 한마디 · {QUOTE_LABEL[word.quoteType]} · {word.basis.work}
                      </span>
                    </>
                  ) : (
                    <span className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{far.intro}</span>
                  )}
                </Tile>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
    </ResultModals>
  );
}

type ConclusionProps = {
  result: ScoreResult;
  ranking: PersonMatch[];
  me: string;
  schools: School[];
  philosophers: Philosopher[];
  cards: ResultCardRef[];
  test: Test;
  answers: Answers;
  style: ThinkingStyle;
  top: Philosopher;
  main: School;
  extra: School | null;
  tied: string[];
  far: Philosopher;
  farMatch: PersonMatch & { tied: number };
  cheer: Cheer | null;
  afterShare?: React.ReactNode;
};

/** ① 결론 카드. 휴대폰 한 화면(캡처 한 장)에 들어오게 짧게: 수식어(별명) + 이름 → 응원 한 문장 → 특징 줄 → '왜 이 결과?'. */
function Conclusion({ result, ranking, me, schools, philosophers, cards, test, answers, style, top, main, extra, tied, far, farMatch, cheer, afterShare }: ConclusionProps) {
  // '왜 이 결과?'는 안의 줄별 "왜?"(한 번에 하나)와 따로 여닫는다: 줄 근거를 열어도 이 묶음은 닫히지 않게.
  const [open, setOpen] = useState(false);
  const whyButton = useRef<HTMLButtonElement>(null);
  const explain = useExplain();
  // Esc(감사 4차): 안쪽 "왜?"가 열려 있으면 그것부터(ExplainProvider가 닫음), 없으면 이 묶음을 닫고 버튼으로 포커스를 돌린다.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || explain.openId || document.querySelector("dialog[open]")) return;
      setOpen(false);
      whyButton.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, explain.openId]);
  const toggleWhy = () => {
    if (!open) track("explain_open", { kind: "match" });
    // 묶음을 닫으면 그 안에서 펼친 "왜?"도 함께 닫는다(다시 열 때 하나도 펼쳐지지 않은 상태로).
    else if (explain.openId && document.getElementById("why-result")?.contains(document.getElementById(explain.openId))) explain.close();
    setOpen(!open);
  };
  const schoolName = new Map(schools.map((s) => [s.id, s.name]));
  const shared = sharedHigh(result, top, test, schools).map((id) => `‘${schoolName.get(id)!}’`);
  const echoes = echoesFor(top.id, test, cards, answers);
  const contrast = contrastFor(far, test, answers);
  // 흔들리는 지점(C1): 있으면 '이럴 땐 조심' 줄 자리를 대신한다(같은 높이라 첫 화면 그대로). 조심할 점은 '왜 이 결과?' 안으로.
  const tension = findTension(result, style, schools);
  const lines = featureLines(main, extra).map((l) =>
    l.key === "watch" && tension ? { key: "tension", lead: "흔들리는 지점", text: tensionSentence(tension) } : l,
  );

  return (
    <section aria-labelledby="top-person" data-school={style.main} className="school-card rounded-2xl border border-sc-line bg-surface px-3.5 pb-5 pt-3 shadow-sm sm:px-5 sm:pt-4">
      {/* 초상 고리는 그 철학자의 결 색(가까운 data-school이 이긴다), 카드 테두리·별명은 내 생각 스타일의 결 색 */}
      <div className="flex items-center gap-2.5 sm:gap-4" data-school={top.school}>
        <Avatar id={top.id} name={top.name} size={56} />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted">{josa(me, "과")} 가장 닮은 철학자</p>
          {/* 이름 줄 오른쪽 끝에 '더 알아보기'(사용자 12/7). 이름과 같은 기준선, 링크는 줄바꿈 없이 그대로 두고 좁으면 이름이 줄바꿈.
              첫 화면 안에 '왜 이 결과?'까지(375×812, 결과 전원): 이름은 길이에 따라 크기를 줄인다 */}
          <div className="mt-0.5 flex items-baseline gap-2">
            <h1
              id="top-person"
              className={`min-w-0 flex-1 font-bold leading-tight tracking-tight ${top.name.length > 8 ? "text-xl" : top.name.length > 5 ? "text-2xl" : "text-3xl"}`}
            >
              <ModalLink to={{ kind: "philosopher", id: top.id, name: top.name }} className="hover:text-accent">
                {top.name}
              </ModalLink>{" "}
              <span className="mt-1 block text-base font-normal tabular-nums text-muted">
                {closeness(ranking[0].similarity)} · {ranking[0].similarity}점
              </span>
            </h1>
            <MoreLink to={{ kind: "philosopher", id: top.id, name: top.name }} name={top.name} />
          </div>
        </div>
      </div>
      {tied.length > 0 && (
        <p className="mt-1.5 truncate text-xs text-muted">
          {tied.length > 2 ? `${tied.slice(0, 2).join(", ")} 외 ${tied.length - 2}명` : tied.join(", ")}도 {ranking[0].similarity}점으로 같아요
        </p>
      )}
      <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-muted" title={`${top.years} · ${top.intro}`}>
        {top.years} · {top.intro}.
      </p>

      {/* 생각 스타일: 제목 없이 바로(사용자 요청 12/3 '이 스타일 자세히' 제목 제거). 수식어 → 이름 → 응원 → 특징 줄 */}
      <div className="mt-2.5 border-t border-line pt-2.5">
        <p className="text-sm text-muted">{me}의 생각 스타일</p>
        <p className="mt-0.5">
          <span className="school-chip text-2xl font-bold leading-tight tracking-tight text-sc">{main.persona}</span>
        </p>
        <p className="mt-0.5 text-sm">
          <strong className="font-semibold">&lsquo;{main.name}&rsquo;</strong> 쪽이 가장 두드러져요
          {/* '한 스푼'은 아래 특징 줄('‘△△’ 한 스푼: …')에 있다 */}
        </p>
        {/* 응원 한 문장: 그 철학자의 승인된 문장이 있으면 그것(인용 수준 라벨은 늘 보임), 없으면 생각의 결 공통 문장 */}
        <p className="mt-1.5 line-clamp-2 leading-snug">
          <Emph text={cheer?.text ?? main.strength} />
          {cheer && <span className="ml-1.5 whitespace-nowrap text-xs text-muted">{QUOTE_LABEL[cheer.quoteType]}</span>}
        </p>
        <ul className="mt-1.5 divide-y divide-line border-y border-line" aria-label="내 생각의 특징">
          {lines.map((l) => (
            <li key={l.key} className="line-clamp-2 py-0.5 text-sm leading-snug">
              {l.lead && <strong className="font-semibold">{l.lead}: </strong>}
              <Emph text={l.text} />
            </li>
          ))}
        </ul>
      </div>

      {/* [이미지 저장][결과 공유]는 카드 바깥 바로 아래 따로(사용자 12/7). 카드 안 이 줄은 '왜 이 결과?' 하나 */}
      <div className="flex items-center">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="why-result"
          ref={whyButton}
          onClick={toggleWhy}
          className="btn-quiet"
        >
          <span className="btn-quiet-face">
            왜 이 결과?
            <span aria-hidden className="btn-quiet-mark text-[0.625rem]">
              {open ? "▲" : "▼"}
            </span>
          </span>
        </button>
      </div>
      {afterShare}
      <div id="why-result" role="region" aria-label="왜 이 결과?" hidden={!open} className="mt-2 space-y-5 border-t border-line pt-4">
        <div>
          <h2 className="text-sm font-semibold">
            {josa(me, "과")} {top.name}, 얼마나 닮았나
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            {closeness(ranking[0].similarity)} · {ranking[0].similarity}점
            {shared.length > 0 && ` · 둘 다 평균보다 ${shared.join(", ")} 쪽이 두드러져요.`} {top.profileNote}
          </p>
          {echoes.length > 0 && (
            <ul className="mt-2 space-y-1 text-sm">
              {echoes.map((e) => {
                const card = cards.find((c) => c.id === e.cardId);
                return (
                  <li key={e.questionId}>
                    내가 고른 &lsquo;{e.optionText}&rsquo;{josaOnly(e.optionText, "은")} {top.name}의 생각과 이어져요.
                    {card?.hook && (
                      <>
                        {" "}
                        <ModalLink to={{ kind: "question", question: card.question, card: card.id }} className="text-accent underline underline-offset-4">
                          &lsquo;{card.hook}&rsquo; 카드 보기
                        </ModalLink>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {cheer
              ? `응원 문장은 ${top.name}의 『${cheer.basis.work}』 ${cheer.basis.locus}에 기댄 문장이에요(${QUOTE_LABEL[cheer.quoteType]}).`
              : `응원 문장은 ‘${main.name}’ 결의 공통 설명이에요.`}
          </p>
        </div>

        <div>
          <h2 className="text-sm font-semibold">왜 이 생각 스타일?</h2>
          <p className="mt-1 text-sm leading-relaxed">
            {`‘${main.name}’에서 평균적인 답은 ${style.baseline[main.id]}%인데, ${josa(me, "은")} ${result.percents[main.id]}%예요(+${style.gap[main.id]}%p).`}{" "}
            생각의 결 {schools.length}가지 가운데 평균보다 가장 많이 높아요.
            {extra && ` ‘${extra.name}’도 +${style.gap[extra.id]}%p로 두드러져 '한 스푼'으로 넣었어요.`}
            {style.because.length > 0 && " 가장 크게 기여한 내 답:"}
          </p>
          {style.because.length > 0 && (
            <ul className="mt-1.5 space-y-1 text-sm">
              {style.because.map((c) => (
                <li key={c.questionId}>
                  &lsquo;{c.optionText}&rsquo; <span className="tabular-nums">+{c.points}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {tension && (
          <div>
            <h2 className="text-sm font-semibold">왜 흔들리는 지점?</h2>
            <p className="mt-1 text-sm leading-relaxed">
              {`‘${schoolName.get(tension.pair[0])}’${josaOnly(schoolName.get(tension.pair[0])!, "과")} ‘${schoolName.get(tension.pair[1])}’${josaOnly(schoolName.get(tension.pair[1])!, "이")} 둘 다 평균보다 높아요(+${tension.gaps[0]}%p, +${tension.gaps[1]}%p). 서로 다른 쪽으로 당기는 결이라, 둘 다 높으면 고를 때 마음이 이쪽저쪽 오가기 쉬워요. 그렇게 나온 내 답:`}
            </p>
            <ul className="mt-1.5 space-y-1 text-sm">
              {tension.because.map((c, i) => (
                <li key={c.questionId}>
                  &lsquo;{c.optionText}&rsquo; <span className="text-muted">→ &lsquo;{schoolName.get(tension.pair[i])}&rsquo;</span>{" "}
                  <span className="tabular-nums">+{c.points}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              ‘{main.name}’ 결은 이럴 땐 조심: {main.watchOut}
            </p>
          </div>
        )}
        {/* 흔들리는 지점이 없으면 결론 카드엔 조심할 점 앞문장만 보이므로, 다독이는 뒷문장까지 여기서 */}
        {!tension && watchShort(main.watchOut) !== main.watchOut && (
          <p className="text-sm leading-relaxed text-muted">
            ‘{main.name}’ 결은 이럴 땐 조심: {main.watchOut}
          </p>
        )}

        <div>
          <h2 className="text-sm font-semibold">왜 {josa(far.name, "이")} 가장 먼 사람?</h2>
          <p className="mt-1 text-sm leading-relaxed">
            {philosophers.length}명 가운데 내 비율과 방향이 가장 다른 사람이에요({closeness(farMatch.similarity)} · {farMatch.similarity}점).
            {farMatch.tied > 1 && ` 같은 점수인 사람이 ${farMatch.tied}명이라, 그중 명단 순서가 앞선 ${josa(far.name, "을")} 골랐어요.`}
            {contrast && (
              <>
                {" "}
                &lsquo;{contrast.prompt}&rsquo;에서 {josa(me, "은")} &lsquo;{contrast.chosenText}&rsquo;
                {josaOnly(contrast.chosenText, "을")} 골랐지만, {far.name}에 가까운 답은 &lsquo;{contrast.altText}&rsquo;
                {josaOnly(contrast.altText, "이었")}어요.
              </>
            )}{" "}
            틀렸다는 뜻이 아니라, 가장 먼 생각도 한 번쯤 들어 보라는 뜻이에요.
          </p>
        </div>

        <div>
          <h2 className="text-sm font-semibold">어떻게 골랐나요?</h2>
          {tied.length > 0 && (
            <p className="mt-1 text-sm leading-relaxed">
              {tied.join(", ")}도 닮음 {ranking[0].similarity}점으로 같아요. 같을 때는 이 결과 링크에 담긴 사람을 먼저 보여 줘요.
            </p>
          )}
          <p className="mt-1 text-sm leading-relaxed">
            답마다 생각의 결 {schools.length}가지에 점수가 붙어요. 누구나 고르기 쉬운 평균적인 답(막대의 세로선)을 조금 덜어 낸 내 모양을
            철학자 {philosophers.length}명의 성향과 견줘, 모양이 가장 비슷한 사람을 골랐어요. 닮음은 0~100점이고 50점이 &lsquo;닮지도 다르지도
            않음&rsquo;이라, 80점이 80% 같다는 뜻은 아니에요.
          </p>
        </div>

      </div>

      {/* '이 요약이 놓친 것'은 접지 않는 근거(design.md 1장). 따로 상자를 두지 않고 결론 카드 맨 아래 한 줄로. */}
      <aside aria-label="이 요약이 놓친 것" className="mt-3 border-t border-dashed border-line pt-3 text-xs leading-relaxed text-muted">
        <span className="font-semibold">이 요약이 놓친 것</span> · {Object.keys(answers).length}개 질문의 답과 철학자 성향을 숫자로 거칠게
        견준 결과예요. 별명은 재미로 붙였고, 한 사람을 단정하지 않아요.
      </aside>
    </section>
  );
}

/** ② '{이름}이 당신에게': 오늘 이렇게(실천 최대 2) + 지금 묻는 질문(최대 2). 모자라면 그 사람의 공개 카드로 채운다. */
function ForYou({ top, growth, cards, test, answers }: { top: Philosopher; growth: ResultGrowth; cards: ResultCardRef[]; test: Test; answers: Answers }) {
  const practices = (growth[top.id]?.practices ?? []).slice(0, 2);
  const asks = (growth[top.id]?.ask ?? []).slice(0, 2);
  const echoIds = new Set(echoesFor(top.id, test, cards, answers).map((e) => e.cardId));
  const asked = new Set(asks.map((a) => a.cardHref));
  const fill = cards
    .filter((c) => c.philosopher === top.id && c.hook && !asked.has(`/q/${c.question}/#${c.id}`))
    .sort((a, b) => Number(echoIds.has(b.id)) - Number(echoIds.has(a.id)))
    .slice(0, Math.max(0, 4 - practices.length - asks.length));
  if (practices.length + asks.length + fill.length === 0) return null;

  // 카드마다 붙던 같은 라벨('세네카라면 오늘 이렇게' ×2 등)은 묶음 제목(h3) 하나로 올린다(사용자 12/7). 순서·링크는 그대로.
  const groups = [
    {
      key: "practice",
      title: `${josa(top.name, "이라면")} 오늘 이렇게`,
      items: practices.map((it) => (
        <Tile key={it.id} to={{ kind: "philosopher", id: top.id, name: top.name, section: "practice-title" }}>
          <span className="block font-semibold leading-snug">{it.title}</span>
          <span className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{it.how}</span>
          {/* 인용 수준은 원문 발췌 옆에만(감사 4차 #2): 행동 지시문 카드에는 근거의 출처만 */}
          <span className="mt-1.5 block text-xs text-muted">근거: 『{it.source.work}』</span>
        </Tile>
      )),
    },
    {
      key: "ask",
      title: "지금 당신에게 묻는 질문",
      items: asks.map((q) => (
        <Tile key={q.id} to={askTarget(q.cardHref, top)}>
          <span className="line-clamp-3 font-semibold leading-snug">&ldquo;{q.question}&rdquo;</span>
          {/* 직접 한 질문이 아님을 늘 보이게(근거를 접지 않음) */}
          <span className="mt-1.5 block text-xs text-muted">{q.basis.work}의 생각을 옮긴 질문</span>
        </Tile>
      )),
    },
    {
      key: "card",
      title: `${top.name}의 카드`,
      items: fill.map((c) => (
        <Tile key={c.id} to={{ kind: "question", question: c.question, card: c.id }}>
          <span className="line-clamp-3 font-semibold leading-snug">&lsquo;{c.hook}&rsquo;</span>
          {echoIds.has(c.id) && <span className="mt-1.5 block text-xs text-muted">내 답과 이어진 카드</span>}
        </Tile>
      )),
    },
  ].filter((g) => g.items.length > 0);

  return (
    <section aria-labelledby="for-you-title">
      <h2 id="for-you-title" className="font-semibold">
        {josa(top.name, "이")} 당신에게
      </h2>
      <div className="mt-3 space-y-4">
        {groups.map((g) => (
          <div key={g.key}>
            <GroupTitle id={`for-you-${g.key}`}>{g.title}</GroupTitle>
            <ul aria-labelledby={`for-you-${g.key}`} className="mt-2 grid grid-cols-2 gap-3">
              {g.items.map((tile) => (
                <li key={tile.key}>{tile}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/** 2열 링크 카드 묶음의 제목(h3). 섹션 제목(h2)보다 작고 조용하게: 카드 안 라벨을 대신한다. */
function GroupTitle({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h3 id={id} className="text-sm font-medium text-muted">
      {children}
    </h3>
  );
}

/**
 * 결론 카드 이름 줄의 '더 알아보기'(사용자 12/7 "하이퍼링크로 두지 말고 버튼 이쁘게"). 철학자 페이지로 가는 이동이라 요소는 링크 그대로, 모양만 작은 버튼.
 * 모양은 공유 버튼과 같은 계열의 보조 버튼(회색 테두리·은은한 종이 바탕·둥근 모서리) + 파란 화살표 하나: 파란 채움은 화면당 주요 버튼 하나
 * ('질문 카드 둘러보기')에만 쓰고, 파랑은 '누를 수 있다'는 표시(화살표·hover 테두리)로만(design.md 2장, Tile의 → 와 같은 규칙).
 * 보이는 크기는 작게 두고 누르는 영역은 44px(위아래 음수 여백이라 이름 줄 높이는 그대로). 모양은 공용 '조용한 버튼'(globals.css `btn-quiet`).
 */
function MoreLink({ to, name }: { to: ModalTarget; name: string }) {
  return (
    <ModalLink to={to} aria-label={`더 알아보기: ${name}`} className="btn-quiet -my-2.5 [&_.btn-quiet-face]:px-2">
      <span className="btn-quiet-face">
        더 알아보기
        <span aria-hidden className="btn-quiet-mark">
          ›
        </span>
      </span>
    </ModalLink>
  );
}

/** '지금 묻는 질문'의 이어지는 카드 주소(/q/<질문>/#<카드>) → 질문 팝업, 공개 카드가 없으면 철학자 팝업. */
function askTarget(cardHref: string | null, top: Philosopher): ModalTarget {
  const m = cardHref?.match(/^\/q\/([^/]+)\/#(.+)$/);
  return m ? { kind: "question", question: m[1], card: m[2] } : { kind: "philosopher", id: top.id, name: top.name };
}

/**
 * 2열 격자의 크지 않은 직사각형 링크 카드(펼침 없음, 누르면 이동). 결 색 자리는 school-tile + data-school.
 * 무슨 카드인지는 묶음 제목(h3, 목록 이름)이 알려 준다. 링크 이름은 카드 글(실천 제목·질문·철학자 이름)이라 라벨 없이도 뜻이 통한다.
 */
function Tile({ to, school, children }: { to: ModalTarget; school?: string; children: React.ReactNode }) {
  return (
    <ModalLink
      to={to}
      data-school={school}
      className="school-tile flex h-full min-h-28 flex-col rounded-xl border border-line bg-surface p-3.5 shadow-sm transition hover:border-accent"
    >
      <span className="block flex-1">{children}</span>
      <span aria-hidden className="mt-2 block text-right text-sm text-accent">
        →
      </span>
    </ModalLink>
  );
}
