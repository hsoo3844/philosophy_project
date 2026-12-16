import { findMark, overlaps, type ConceptMark } from "../concepts/marks";
import { CONCEPT_LIMITS, GROWTH_LIMITS as G, LIMITS, type Content } from "./schema";

export type ValidationResult = { errors: string[]; warnings: string[] };

/** 글자 수(한글 한 글자 = 1, 이모지·결합 문자도 1). */
export const charCount = (s: string) => [...s].length;

function duplicates(ids: string[]) {
  return ids.filter((x, i) => ids.indexOf(x) !== i);
}

/**
 * 스키마로는 못 잡는 것을 검사한다: 서로 가리키는 id가 실제로 있는지, 글자 수, 테스트 점수 균형.
 * errors가 하나라도 있으면 빌드·검사를 실패시킨다. warnings는 진행 상황 안내다.
 */
export function validateContent(c: Content): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const schoolIds = new Set(c.schools.map((s) => s.id));
  const philosopherById = new Map(c.philosophers.map((p) => [p.id, p]));
  const questions = c.topics.flatMap((t) => t.questions);
  const questionById = new Map(questions.map((q) => [q.id, q]));
  const cardIds = new Set(c.cards.map((card) => card.id));

  for (const [label, ids] of [
    ["계열", c.schools.map((s) => s.id)],
    ["철학자", c.philosophers.map((p) => p.id)],
    ["대주제", c.topics.map((t) => t.id)],
    ["쟁점", questions.map((q) => q.id)],
    ["카드", c.cards.map((card) => card.id)],
    ["테스트 문항", c.test.questions.map((q) => q.id)],
    [
      "테스트 선택지",
      c.test.questions.flatMap((q) => q.options.map((o) => o.id)),
    ],
  ] as const) {
    for (const d of duplicates([...ids])) errors.push(`${label} id 중복: ${d}`);
  }

  // 계열 ↔ 철학자
  for (const s of c.schools) {
    for (const pid of s.philosophers) {
      const p = philosopherById.get(pid);
      if (!p) errors.push(`계열 ${s.id}: 없는 철학자 ${pid}`);
      else if (p.school !== s.id)
        errors.push(`계열 ${s.id}: ${pid}의 school은 ${p.school}`);
    }
  }
  for (const p of c.philosophers) {
    if (!schoolIds.has(p.school))
      errors.push(`철학자 ${p.id}: 없는 계열 ${p.school}`);
    else if (
      !c.schools.find((s) => s.id === p.school)!.philosophers.includes(p.id)
    ) {
      errors.push(
        `철학자 ${p.id}: 계열 ${p.school}의 philosophers 목록에 없음`,
      );
    }
    // 성향 프로필: 계열 7개에 100점, school은 가장 높은 계열(라벨과 프로필이 어긋나지 않게)
    const sum = Object.values(p.profile).reduce((a, b) => a + b, 0);
    if (sum !== 100)
      errors.push(`철학자 ${p.id}: 성향 점수 합 ${sum} (100이어야 함)`);
    for (const sid of Object.keys(p.profile)) {
      if (!schoolIds.has(sid))
        errors.push(`철학자 ${p.id}: 성향에 없는 계열 ${sid}`);
    }
    const top = Math.max(...Object.values(p.profile));
    if ((p.profile[p.school] ?? 0) < top) {
      errors.push(
        `철학자 ${p.id}: school(${p.school})이 성향에서 가장 높은 계열이 아님`,
      );
    }
  }

  // 결과 주소 /result/[id]/는 철학자와 (예전) 계열을 함께 쓰므로 id가 겹치면 안 된다.
  for (const p of c.philosophers) {
    if (schoolIds.has(p.id))
      errors.push(`철학자 ${p.id}: 계열 id와 같음(결과 주소가 겹침)`);
  }

  // 성향이 똑같은 철학자가 있으면, 동점 규칙 때문에 뒷사람은 결과로 영영 안 나온다.
  const seen = new Map<string, string>();
  for (const p of c.philosophers) {
    const key = JSON.stringify(
      Object.entries(p.profile)
        .filter(([, v]) => v > 0)
        .sort(),
    );
    const other = seen.get(key);
    if (other)
      errors.push(
        `철학자 ${p.id}: 성향이 ${other}와 똑같음(결과로 나올 수 없음)`,
      );
    else seen.set(key, p.id);
  }

  // 관점 축의 철학자
  for (const q of questions) {
    for (const axis of q.axes) {
      for (const pid of axis.philosophers) {
        if (!philosopherById.has(pid))
          errors.push(`쟁점 ${q.id}/${axis.id}: 없는 철학자 ${pid}`);
      }
    }
  }

  // 카드
  for (const card of c.cards) {
    const where = `카드 ${card.id}`;
    const q = questionById.get(card.question);
    if (!q) {
      errors.push(`${where}: 없는 쟁점 ${card.question}`);
    } else {
      const axis = q.axes.find((a) => a.id === card.axis);
      if (!axis)
        errors.push(`${where}: 쟁점 ${q.id}에 없는 관점 축 ${card.axis}`);
      else if (!axis.philosophers.includes(card.philosopher)) {
        errors.push(
          `${where}: 관점 축 ${axis.id}에 없는 철학자 ${card.philosopher}`,
        );
      }
    }
    const p = philosopherById.get(card.philosopher);
    if (!p) errors.push(`${where}: 없는 철학자 ${card.philosopher}`);
    else if (p.copyright !== card.copyright) {
      warnings.push(
        `${where}: 저작권 구분(${card.copyright})이 철학자(${p.copyright})와 다름`,
      );
    }
    if (card.id !== `${card.question}-${card.philosopher}`) {
      errors.push(
        `${where}: id는 '${card.question}-${card.philosopher}' 형식이어야 함`,
      );
    }
    for (const [field, value, max] of [
      ["hook", card.hook, LIMITS.hook],
      ["background", card.background, LIMITS.background],
      ["explanation", card.explanation, LIMITS.explanation],
      ["excerpt.ko", card.excerpt.ko, LIMITS.excerptKo],
    ] as const) {
      const n = charCount(value);
      if (n > max) errors.push(`${where}: ${field} ${n}자 (최대 ${max}자)`);
    }
  }

  // 명단 다양성(사용자 결정 2026-12-03): 한 철학자의 카드는 최대 MAX_CARDS_PER_PHILOSOPHER장(초안 포함)
  const cardsPer = new Map<string, number>();
  for (const card of c.cards)
    cardsPer.set(card.philosopher, (cardsPer.get(card.philosopher) ?? 0) + 1);
  for (const [pid, n] of cardsPer) {
    if (n > MAX_CARDS_PER_PHILOSOPHER)
      errors.push(
        `철학자 ${pid}: 카드 ${n}장 (최대 ${MAX_CARDS_PER_PHILOSOPHER}장)`,
      );
  }

  // 철학자별 응원 한 문장(content/cheer.json)
  for (const ch of c.cheers ?? []) {
    if (!philosopherById.has(ch.thinker)) errors.push(`응원 문장 ${ch.thinker}: 명단에 없는 철학자`);
    if (ch.status === "approved" && !ch.reviewedAt) errors.push(`응원 문장 ${ch.thinker}: approved인데 reviewedAt 없음`);
  }
  const cheerIds = (c.cheers ?? []).map((x) => x.thinker);
  for (const d of duplicates(cheerIds)) errors.push(`응원 문장 중복: ${d}`);

  // 철학자 페이지 심화
  for (const t of c.thinkers) {
    const where = `철학자 심화 ${t.id}`;
    if (!c.philosophers.some((p) => p.id === t.id))
      errors.push(`${where}: 명단에 없는 철학자`);
    t.claims.forEach((cl, i) => {
      for (const [field, value, max] of [
        [`claims[${i}].why`, cl.why, LIMITS.claimWhy],
        [`claims[${i}].limits`, cl.limits, LIMITS.claimLimits],
        [`claims[${i}].quote.ko`, cl.quote?.ko ?? "", LIMITS.excerptKo],
      ] as const) {
        const n = charCount(value);
        if (n > max) errors.push(`${where}: ${field} ${n}자 (최대 ${max}자)`);
      }
    });
  }

  // 홈 질문 순서(2026-12-03): priority가 있으면 근거 한 줄도, 같은 priority는 경고
  for (const q of questions) {
    if (q.priority !== undefined && !q.priorityReason) errors.push(`쟁점 ${q.id}: priority가 있으면 priorityReason(근거 한 줄)도 있어야 함`);
  }
  for (const d of duplicates(questions.flatMap((q) => (q.priority === undefined ? [] : [String(q.priority)]))))
    warnings.push(`질문 순서 priority ${d}가 둘 이상(원래 순서로 정렬됨)`);
  const noPriority = questions.filter((q) => q.priority === undefined).map((q) => q.id);
  if (noPriority.length) warnings.push(`priority 없는 질문 ${noPriority.length}개(홈 맨 뒤): ${noPriority.join(", ")}`);

  // 성장 콘텐츠(2026-12-03): 철학자가 명단에 있는지, 철학자당 파일 하나, id 중복, 글자 수, 이어지는 카드가 있는지
  const tooLong = (where: string, pairs: [string, string | undefined, number][]) => {
    for (const [field, value, max] of pairs) {
      const n = charCount(value ?? "");
      if (n > max) errors.push(`${where}: ${field} ${n}자 (최대 ${max}자)`);
    }
  };
  for (const [kind, list] of [
    ["practices", c.practices.map((x) => x.thinker)],
    ["ask", c.asks.map((x) => x.thinker)],
    ["crisis", c.crises.map((x) => x.thinker)],
  ] as const) {
    for (const t of list) if (!philosopherById.has(t)) errors.push(`${kind}/${t}: 명단에 없는 철학자`);
    for (const d of duplicates([...list])) errors.push(`${kind}: 철학자 ${d}의 파일이 둘 이상`);
  }
  for (const pr of c.practices) {
    const where = `practices/${pr.thinker}`;
    for (const d of duplicates(pr.items.map((x) => x.id))) errors.push(`${where}: id 중복 ${d}`);
    if (pr.items.length < 2) warnings.push(`${where}: 실천 ${pr.items.length}개(2~3개 권장)`);
    for (const it of pr.items)
      tooLong(`${where}/${it.id}`, [
        ["title", it.title, G.practiceTitle],
        ["how", it.how, G.practiceHow],
        ["why", it.why, G.practiceWhy],
        ["ko", it.ko, G.practiceKo],
        ["limits", it.limits, G.practiceLimits],
      ]);
  }
  for (const a of c.asks) {
    const where = `ask/${a.thinker}`;
    for (const d of duplicates(a.askYou.map((x) => x.id))) errors.push(`${where}: id 중복 ${d}`);
    if (a.askYou.length !== 3) warnings.push(`${where}: 질문 ${a.askYou.length}개(3개 권장)`);
    for (const q of a.askYou) {
      tooLong(`${where}/${q.id}`, [["question", q.question, G.askQuestion]]);
      if (q.cardId && !cardIds.has(q.cardId)) errors.push(`${where}/${q.id}: 없는 카드 ${q.cardId}`);
    }
    if (a.toOpposite)
      tooLong(`${where}/toOpposite`, [
        ["text", a.toOpposite.text, G.oppositeText],
        ["why", a.toOpposite.why, G.oppositeWhy],
      ]);
  }
  for (const cr of c.crises)
    tooLong(`crisis/${cr.thinker}`, [
      ["title", cr.title, G.crisisTitle],
      ["story", cr.story, G.crisisStory],
      ["heldOnto", cr.heldOnto, G.crisisHeldOnto],
      ["uncertain", cr.uncertain, G.crisisUncertain],
    ]);

  // 인용 수준 라벨(외부 감사 2026-12-03): '직접 인용'이면 후킹의 어절이 원문 발췌 번역에 같은 순서로 모두 있어야 한다
  // (줄이기만 하고 말을 바꾸지 않은 경우, 어미 1~2자 차이는 허용). 아니면 '의역'이나 '해석'으로 표시한다.
  for (const card of c.cards) {
    if (
      card.quoteType === "direct" &&
      !isDirectQuote(card.hook, card.excerpt.ko)
    ) {
      errors.push(
        `카드 ${card.id}: '직접 인용'인데 후킹이 원문 발췌 번역에 그대로 없음 → '의역'이나 '해석'으로`,
      );
    }
  }

  // 진행 상황: 관점 축마다 철학자 1명 = 카드 1장
  const expected = questions.flatMap((q) =>
    q.axes.flatMap((a) => a.philosophers.map((pid) => `${q.id}-${pid}`)),
  );
  const missing = expected.filter((cid) => !cardIds.has(cid));
  if (missing.length)
    warnings.push(
      `카드 ${expected.length - missing.length}/${expected.length}장 작성됨`,
    );
  const approved = c.cards.filter((card) => card.status === "approved").length;
  warnings.push(`검수 통과 ${approved}/${expected.length}장`);

  // 테스트
  for (const tq of c.test.questions) {
    if (!questionById.has(tq.relatedQuestion)) {
      errors.push(`테스트 ${tq.id}: 없는 쟁점 ${tq.relatedQuestion}`);
    }
    for (const o of tq.options) {
      const total = Object.values(o.scores).reduce((a, b) => a + b, 0);
      if (total !== 2)
        errors.push(`테스트 ${o.id}: 점수 합 ${total} (2여야 함)`);
      for (const sid of Object.keys(o.scores)) {
        if (!schoolIds.has(sid))
          errors.push(`테스트 ${o.id}: 없는 계열 ${sid}`);
      }
      if (o.echo && !cardIds.has(o.echo))
        errors.push(`테스트 ${o.id}: 없는 카드 ${o.echo}`);
    }
  }

  // 계열별 최대 점수 균형: 어느 계열도 평균의 ±15%를 벗어나지 않게 한다.
  // 한 계열만 고를 기회가 많으면, 사람의 성향이 아니라 문항 설계가 결과를 정하게 된다.
  const balance = testBalance(c);
  const nq = c.test.questions.length;
  if (nq > TEST_QUESTION_MAX) errors.push(`테스트 문항 ${nq}개 (최대 ${TEST_QUESTION_MAX}개)`);
  if (nq >= TEST_QUESTION_TARGET) {
    for (const s of c.schools) {
      const m = balance.max[s.id] ?? 0;
      if (m < balance.low || m > balance.high) {
        errors.push(
          `테스트 균형: ${s.name} 최대 ${m}점 (평균 ${balance.mean.toFixed(1)}점의 ±15%인 ${balance.low}~${balance.high}점이어야 함)`,
        );
      }
    }
  } else {
    warnings.push(
      `테스트 문항 ${nq}개 (${TEST_QUESTION_TARGET}~${TEST_QUESTION_MAX}개여야 균형 검사)`,
    );
  }

  // 개념 풀이(content/concepts.json): 가리키는 카드·철학자가 있는지, 본문에 그 말이 실제로 있는지, 카드마다 개수·겹침
  const conceptList = c.concepts ?? [];
  const cardById = new Map(c.cards.map((card) => [card.id, card]));
  for (const d of duplicates(conceptList.map((x) => x.id))) errors.push(`개념 풀이 id 중복: ${d}`);
  const marksByCard = new Map<string, { id: string; mark: ConceptMark }[]>();
  for (const x of conceptList) {
    const where = `개념 풀이 ${x.id}`;
    if (!philosopherById.has(x.philosopher)) errors.push(`${where}: 없는 철학자 ${x.philosopher}`);
    for (const [field, max] of [
      ["term", CONCEPT_LIMITS.term],
      ["definition", CONCEPT_LIMITS.definition],
      ["example", CONCEPT_LIMITS.example],
      ["note", CONCEPT_LIMITS.note],
    ] as const) {
      const v = x[field];
      if (v && charCount(v) > max) errors.push(`${where}: ${field} ${charCount(v)}자 (최대 ${max}자)`);
    }
    for (const id of x.cards) {
      const card = cardById.get(id);
      if (!card) {
        errors.push(`${where}: 없는 카드 ${id}`);
        continue;
      }
      const mark = findMark(card, x.match);
      if (!mark) errors.push(`${where}: 카드 ${id} 본문(배경·해설·놓친 것)에 ${x.match.map((m) => `'${m}'`).join("·")}이 없음`);
      else marksByCard.set(id, [...(marksByCard.get(id) ?? []), { id: x.id, mark }]);
    }
    for (const id of x.related) {
      if (!cardIds.has(id)) errors.push(`${where}: 없는 관련 카드 ${id}`);
      if (x.cards.includes(id)) errors.push(`${where}: ${id}가 cards와 related에 모두 있음`);
    }
  }
  for (const [id, list] of marksByCard) {
    if (list.length > CONCEPT_LIMITS.perCard)
      errors.push(`카드 ${id}: 개념 풀이 ${list.length}개 (카드 한 장에 최대 ${CONCEPT_LIMITS.perCard}개, 본문이 어수선해지지 않게)`);
    for (const [i, a] of list.entries())
      for (const b of list.slice(i + 1))
        if (overlaps(a.mark, b.mark)) errors.push(`카드 ${id}: 개념 풀이 ${a.id}와 ${b.id}의 표시 글자가 겹침`);
  }

  return { errors, warnings };
}

/**
 * 한 철학자당 카드 상한(사용자 결정 2026-12-03: 특정 철학자 쏠림 방지, 원래 5장).
 * 2026-12-16 숨은 질문 되살리기로 9장(붓다 9장이 최대), 사용자 결정 대기 — 이 커밋만 되돌리면 5장.
 */
export const MAX_CARDS_PER_PHILOSOPHER = 9;

/**
 * 성향 테스트 문항 수 범위(사용자 결정 2026-11-30: 10 → 25, 변별력. 2026-12-03 선지 4개 재작성: 약 28, 24~32).
 * 이 범위 안이면 문항 수와 상관없이 계열별 최대 점수 균형(±15%)을 검사한다.
 */
export const TEST_QUESTION_TARGET = 24;
export const TEST_QUESTION_MAX = 32;

/** 계열별 최대 점수와 허용 범위(평균의 ±15%, 정수로 내림·올림). */
export function testBalance(c: Content) {
  const max = maxPointsBySchool(c);
  const values = c.schools.map((s) => max[s.id] ?? 0);
  const mean = values.reduce((a, b) => a + b, 0) / Math.max(values.length, 1);
  return {
    max,
    mean,
    low: Math.floor(mean * 0.85),
    high: Math.ceil(mean * 1.15),
  };
}

/** 계열마다, 문항별로 그 계열 점수가 가장 높은 선택지를 고를 때의 합. */
export function maxPointsBySchool(c: Content): Record<string, number> {
  const result: Record<string, number> = {};
  for (const s of c.schools) {
    result[s.id] = c.test.questions.reduce(
      (sum, q) =>
        sum + Math.max(0, ...q.options.map((o) => o.scores[s.id] ?? 0)),
      0,
    );
  }
  return result;
}

const QUOTE_PUNCT = /[.,!?'"“”‘’·…\-—()「」『』:;]/g;

/** 후킹이 발췌 번역을 줄이기만 한 것인지: 어절마다(어미 1~2자 허용) 같은 순서로 발췌에 있는가. */
export function isDirectQuote(hook: string, ko: string): boolean {
  const words = hook.replace(QUOTE_PUNCT, " ").split(/\s+/).filter(Boolean);
  const text = ko.replace(QUOTE_PUNCT, " ");
  let pos = 0;
  for (const w of words) {
    const stem = w.length <= 2 ? w : w.slice(0, Math.max(2, w.length - 2));
    const i = text.indexOf(stem, pos);
    if (i < 0) return false;
    pos = i + stem.length;
  }
  return true;
}
