import { z } from "zod";

/** 글자 수 제한(상세 계획 > 카드 규격). 한글 한 글자 = 1. */
export const LIMITS = {
  hook: 25,
  background: 200,
  explanation: 400,
  excerptKo: 60,
  /** 철학자 페이지 '주장 펼쳐보기'. */
  claimWhy: 260,
  claimLimits: 160,
} as const;

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "id는 소문자·숫자·하이픈만 쓴다");

export const copyrightSchema = z.enum(["expired", "protected", "check"]);

export const schoolSchema = z.strictObject({
  id,
  code: z.string().regex(/^[A-G]$/),
  /**
   * 화면 이름 = 생각하는 방식(성향) 이름, 화면 낱말은 '생각의 결'(사용자 결정 2026-12-03: 학파명을 붙이면
   * 명단의 철학자가 그 학파 소속처럼 읽힘). 학파는 roots로만 말한다. id는 링크·점수 호환 때문에 그대로.
   */
  name: z.string().min(1),
  summary: z.string().min(1),
  /** 이 결의 뿌리(학파·전통) 한 줄. 화면에 "뿌리: …"로 나온다. 명단의 철학자가 그 학파라는 뜻은 아니다. */
  roots: z.string().min(1),
  /** 이 결로 생각한 사람들(같은 학파라는 뜻은 아님). */
  philosophers: z.array(id).min(1),
  /** 결과 맨 위 '생각 스타일'(재미 요소): 이 계열이 두드러진 사람의 별명. */
  persona: z.string().min(1),
  /** 이런 사람이 생각하는 방식 3줄. */
  thinking: z.array(z.string().min(1)).length(3),
  strength: z.string().min(1),
  watchOut: z.string().min(1),
  /** 이 결의 뿌리가 된 사상 2~3문장. */
  about: z.string().min(1),
});

export const philosopherSchema = z.strictObject({
  id,
  name: z.string().min(1),
  years: z.string().min(1),
  school: id,
  copyright: copyrightSchema,
  intro: z.string().min(1),
  /** 성향: 사상 계열 7개에 10점을 나눈 것. 테스트 결과를 '사람'으로 보여줄 때 내 비율과 견준다. */
  /** 계열 7개에 100점(사용자 2026-12-02: 10점은 80·20처럼 딱 떨어져 불명확). */
  profile: z.record(id, z.number().int().min(0).max(100)),
  /** 그 성향으로 본 이유 한 줄(결과 화면·철학자 페이지의 "왜?"). */
  profileNote: z.string().min(1),
  /** 핵심 주장 2개(결과 화면·철학자 페이지). */
  /** 남긴 생각 3개, 생각마다 출처(책·장). 2026-12-02: 2 → 3개 + 출처. */
  ideas: z.array(z.strictObject({ text: z.string().min(1), source: z.string().min(1) })).length(3),
});

export const axisSchema = z.strictObject({
  id,
  name: z.string().min(1),
  philosophers: z.array(id).min(1),
});

export const questionSchema = z.strictObject({
  id,
  title: z.string().min(1),
  /** 홈 카테고리 팝업에 대주제 옆으로 작게 보이는 키워드(한두 낱말, 예: "퇴사"). 2026-12-03 */
  keyword: z.string().min(1).max(6).optional(),
  /**
   * 홈 질문 순서(작을수록 앞, 10 단위라 사이에 끼워 넣기 쉽다). 2030이 실제로 많이 꺼내는 고민 순으로 정한다
   * (docs/marketing/question-audit-2026-12.md ④, 2026-12-03). 없으면 맨 뒤. 공감 수로 정하지 않는다.
   */
  priority: z.number().int().min(1).optional(),
  /** 그 순서의 근거 한 줄(조사·수치·출처). 홈 전체보기의 '왜 이 순서?'에 보인다. priority가 있으면 필수. */
  priorityReason: z.string().min(1).max(80).optional(),
  /** 관점이 어디서 갈리는지 한 문장. 쟁점 화면 상단에 항상 보인다. */
  divide: z.string().min(1),
  axes: z.array(axisSchema).min(2),
});

export const topicSchema = z.strictObject({
  id,
  name: z.string().min(1),
  questions: z.array(questionSchema).min(1),
});

export const cardSchema = z
  .strictObject({
    id,
    question: id,
    axis: id,
    philosopher: id,
    /** 이 카드가 왜 이 관점 축에 놓였는지 한 문장. */
    axisReason: z.string().min(1),
    hook: z.string().min(1),
    /** 인용 수준: 직접 인용 / 의역 / 해석. 카드 표면에 항상 보인다. */
    quoteType: z.enum(["direct", "paraphrase", "interpretation"]),
    tags: z.array(z.string().min(1)).min(2).max(3),
    background: z.string().min(1),
    explanation: z.string().min(1),
    /** '이 요약이 놓친 것' 한 줄. */
    limits: z.string().min(1),
    source: z.strictObject({ book: z.string().min(1), location: z.string().min(1) }),
    excerpt: z.strictObject({
      ko: z.string().min(1),
      original: z.string().min(1),
      lang: z.string().min(2),
    }),
    copyright: copyrightSchema,
    status: z.enum(["draft", "review", "approved", "changes"]),
    reviewedAt: z.iso.date().nullable(),
  })
  .refine((card) => card.status !== "approved" || card.reviewedAt !== null, {
    message: "approved 카드는 reviewedAt(검수일)이 있어야 한다",
    path: ["reviewedAt"],
  });

/**
 * 개념 풀이(사용자 승인 2026-12-07, 계획서 G2 · 백로그 DEV-4): 카드 본문에 이미 나오는 개념어를 누르면 작은 창으로
 * 한 줄 정의 + 쉬운 예시 한 줄 + 누구의 말인지·원어·출처 + 관련 카드를 보여 준다. 파일은 content/concepts.json 하나.
 * - match: 카드 본문(어떤 사람이었나 → 무슨 말인가 → 이 요약이 놓친 것 순서)에서 찾을 글자. 카드마다 처음 나온 곳 한 군데만 누를 수 있다.
 * - cards: 그 글자를 누를 수 있게 할 카드(본문에 match가 실제로 있어야 함, validate.ts가 검사).
 * - related: 본문에 그 말은 없지만 같은 생각을 다루는 카드(풀이 창의 '관련 카드'에 함께 보임).
 * - 카드처럼 approved일 때만 배포 빌드에 나온다(SHOW_DRAFTS면 전부). 글자 수는 CONCEPT_LIMITS.
 */
export const CONCEPT_LIMITS = { term: 16, definition: 80, example: 70, note: 40, perCard: 2 } as const;

export const conceptSchema = z
  .strictObject({
    id,
    term: z.string().min(1),
    /** 원어 표기와 언어 코드(카드 excerpt.lang과 같은 코드). */
    original: z.strictObject({ text: z.string().min(1), lang: z.string().min(2) }),
    philosopher: id,
    /** 누구의 말인지 한 줄을 더 밝혀야 할 때만(예: 벤담이 설계, 푸코가 분석). */
    note: z.string().min(1).optional(),
    definition: z.string().min(1),
    example: z.string().min(1),
    source: z.strictObject({ book: z.string().min(1), location: z.string().min(1) }),
    match: z.array(z.string().min(1)).min(1),
    cards: z.array(id).min(1),
    related: z.array(id).default([]),
    status: z.enum(["draft", "approved"]),
    reviewedAt: z.iso.date().nullable(),
  })
  .refine((x) => x.status !== "approved" || x.reviewedAt !== null, {
    message: "approved는 reviewedAt(검수일)이 있어야 한다",
    path: ["reviewedAt"],
  });

/** 문항마다 선택지 수(짧은 결과 링크 3판 진법 = 이 값 + 1). */
export const TEST_OPTION_COUNT = 4;

export const testOptionSchema = z.strictObject({
  id,
  text: z.string().min(1),
  /** 계열 id → 점수(주 계열 2, 보조 계열 1). */
  scores: z.record(id, z.union([z.literal(1), z.literal(2)])),
  /** 이 선택지와 가까운 철학자 문장 카드 id. '닮은 철학자' 설명에 쓴다. */
  echo: id.nullable(),
  /** 왜 이 계열 점수인지 작가 메모(검수용, 화면에는 쓰지 않는다). */
  reason: z.string().min(1).optional(),
});

export const testQuestionSchema = z.strictObject({
  id,
  prompt: z.string().min(1),
  relatedQuestion: id,
  /** 선택지 4개(사용자 결정 2026-12-03: 지인 피드백 "선지가 너무 많음" → 5 → 4, 일상 언어로 전면 재작성). */
  options: z.array(testOptionSchema).length(TEST_OPTION_COUNT),
});

export const testSchema = z.strictObject({
  /** 문항 수는 고정하지 않는다(24~32는 validate.ts에서 검사). 시작 화면·진행 표시는 이 길이로 계산. */
  questions: z.array(testQuestionSchema).min(1),
});

/**
 * 철학자 페이지 심화(사용자 결정 2026-12-02: 주장 펼쳐보기 + 핵심 개념·생애).
 * claims[i]는 philosophers.json의 ideas[i]를 펼친 것: 왜 그렇게 봤나 → 원문 한 문장(확실할 때만) → 반론·한계.
 * 카드처럼 approved일 때만 배포 사이트에 보인다.
 */
export const thinkerSchema = z
  .strictObject({
    id,
    claims: z
      .array(
        z.strictObject({
          why: z.string().min(1),
          quote: z
            .strictObject({ ko: z.string().min(1), original: z.string().min(1), lang: z.string().min(2), location: z.string().min(1) })
            .nullable(),
          limits: z.string().min(1),
        }),
      )
      .length(3),
    concepts: z.array(z.strictObject({ term: z.string().min(1), meaning: z.string().min(1) })).min(1).max(3),
    life: z.array(z.strictObject({ when: z.string().min(1), what: z.string().min(1) })).min(2).max(5),
    status: z.enum(["draft", "approved"]),
    reviewedAt: z.iso.date().nullable(),
  })
  .refine((t) => t.status !== "approved" || t.reviewedAt !== null, {
    message: "approved는 reviewedAt(검수일)이 있어야 한다",
    path: ["reviewedAt"],
  });

/*
 * ── 성장 콘텐츠(사용자 승인 2026-12-03) ──────────────────────────────────────────
 * 서비스 최종 목적: 혼란스러운 청년이 내 상태와 와닿는 철학자를 깨닫고, 삶을 이끌어 갈 기반과 힘을 얻는 것.
 * 그래서 결과·철학자 페이지에 '오늘 해 볼 것'(practices)·'지금 당신에게 묻는 질문'(ask)·'이 사람도 흔들렸다'(crisis)를 둔다.
 * 파일은 철학자별로 나눈다(content/practices|ask|crisis/<철학자id>.json, 콘텐츠 팀끼리 충돌 방지).
 * 항목마다 status: approved만 배포 빌드에 나온다(SHOW_DRAFTS면 전부). 글자 수는 GROWTH_LIMITS(validate.ts가 검사).
 * 문서: docs/content/growth-schema.md
 */
export const GROWTH_LIMITS = {
  practiceTitle: 20,
  practiceHow: 140,
  practiceWhy: 140,
  practiceKo: 80,
  practiceLimits: 160,
  askQuestion: 60,
  oppositeText: 90,
  oppositeWhy: 140,
  crisisTitle: 30,
  crisisStory: 320,
  crisisHeldOnto: 140,
  crisisUncertain: 120,
} as const;

const growthStatus = z.enum(["draft", "approved"]);
const quoteType = z.enum(["direct", "paraphrase", "interpretation"]);
/** 출처: 저작(책·편지 등)과 위치(권·장·절·쪽). */
export const basisSchema = z.strictObject({ work: z.string().min(1), locus: z.string().min(1) });
const reviewed = <T extends { status: string; reviewedAt?: string | null }>(x: T) => x.status !== "approved" || !!x.reviewedAt;
const reviewedMsg = { message: "approved는 reviewedAt(검수일)이 있어야 한다", path: ["reviewedAt"] };

export const practiceSchema = z
  .strictObject({
    id,
    title: z.string().min(1),
    /** 오늘 실제로 할 것(구체 행동). */
    how: z.string().min(1),
    /** 이 사람이 왜 이걸 권했나. */
    why: z.string().min(1),
    source: basisSchema,
    /** 원어 발췌(있을 때). */
    original: z.string().min(1).optional(),
    /** 발췌 번역. */
    ko: z.string().min(1).optional(),
    quoteType,
    /** 이 실천이 놓친 것·주의. */
    limits: z.string().min(1),
    status: growthStatus,
    reviewedAt: z.iso.date().nullable().optional(),
  })
  .refine(reviewed, reviewedMsg);

export const practicesSchema = z.strictObject({
  thinker: id,
  items: z.array(practiceSchema).min(1).max(3),
});

export const askSchema = z.strictObject({
  thinker: id,
  /** 이 사람이 지금 당신에게 물을 질문(답 입력·저장 없음). */
  askYou: z
    .array(
      z
        .strictObject({
          id,
          question: z.string().min(1),
          /** 이어지는 카드(공개 카드일 때만 링크). */
          cardId: id.optional(),
          basis: basisSchema,
          status: growthStatus,
          reviewedAt: z.iso.date().nullable().optional(),
        })
        .refine(reviewed, reviewedMsg),
    )
    .min(1)
    .max(3),
  /** 성향이 가장 먼 사람(결과의 '가장 먼 1명')에게 건네는 한마디. */
  toOpposite: z
    .strictObject({
      text: z.string().min(1),
      why: z.string().min(1),
      basis: basisSchema,
      quoteType,
      status: growthStatus,
      reviewedAt: z.iso.date().nullable().optional(),
    })
    .refine(reviewed, reviewedMsg)
    .optional(),
});

export const crisisSchema = z
  .strictObject({
    thinker: id,
    /** 그때 나이(예: "29세", "20대 후반"). */
    age: z.string().min(1),
    title: z.string().min(1),
    /** 무엇에 흔들렸나(사실만). */
    story: z.string().min(1),
    /** 그때 붙잡은 생각. */
    heldOnto: z.string().min(1),
    sources: z.array(basisSchema).min(1),
    /** 전기적 논란·불확실한 점. */
    uncertain: z.string().min(1).optional(),
    status: growthStatus,
    reviewedAt: z.iso.date().nullable().optional(),
  })
  .refine(reviewed, reviewedMsg);

/**
 * 철학자별 응원 한 문장(content/cheer.json, 2026-12-03 제안). 결과 화면 결론 카드의 응원 문장이 지금은 생각의 결 공통
 * 문장(schools[].strength)이라, 철학자마다 그 사람의 실제 생각에 기댄 한 문장을 둔다. 근거 없는 칭찬은 쓰지 않고
 * 의역은 '~다고 했다', 해석은 '~다고 봤다'로 쓴다(12/14 문구 정리, 옛 '~다고 그는 봤어요'). approved만 배포 화면에 쓰고(없으면 결 공통 문장), 초안 미리보기에서는 초안도.
 */
export const CHEER_MAX = 50;
export const cheerSchema = z.strictObject({
  thinker: id,
  text: z.string().min(1).max(CHEER_MAX),
  basis: basisSchema,
  quoteType: z.enum(["direct", "paraphrase", "interpretation"]),
  status: z.enum(["draft", "approved"]),
  reviewedAt: z.iso.date().nullable(),
});
export const cheersSchema = z.array(cheerSchema);
export type Cheer = z.infer<typeof cheerSchema>;

export type Basis = z.infer<typeof basisSchema>;
export type Practice = z.infer<typeof practiceSchema>;
export type Practices = z.infer<typeof practicesSchema>;
export type Ask = z.infer<typeof askSchema>;
export type AskYou = Ask["askYou"][number];
export type ToOpposite = NonNullable<Ask["toOpposite"]>;
export type Crisis = z.infer<typeof crisisSchema>;

export type Thinker = z.infer<typeof thinkerSchema>;
export type School = z.infer<typeof schoolSchema>;
export type PhilosopherInput = z.infer<typeof philosopherSchema>;
/**
 * bars: 화면 막대용 결별 %(그 사람이 테스트를 성향대로 답했을 때의 기대 비율, scoring/people.ts expectedBars).
 * 파일에 쓰지 않고 loadContent가 빌드 때 계산해 붙인다(사용자 12/7). profile은 대표 성향으로 닮은 순서 계산에만.
 */
export type Philosopher = PhilosopherInput & { bars: Record<string, number> };
export type Axis = z.infer<typeof axisSchema>;
export type Question = z.infer<typeof questionSchema>;
export type Topic = z.infer<typeof topicSchema>;
export type Card = z.infer<typeof cardSchema>;
export type Concept = z.infer<typeof conceptSchema>;
export type TestQuestion = z.infer<typeof testQuestionSchema>;
export type TestOption = z.infer<typeof testOptionSchema>;
export type Test = z.infer<typeof testSchema>;

export type Content = {
  schools: School[];
  philosophers: Philosopher[];
  topics: Topic[];
  cards: Card[];
  test: Test;
  /** 철학자 페이지 심화(없는 철학자도 있다). */
  thinkers: Thinker[];
  /** 성장 콘텐츠(없는 철학자도 있다). 파일 하나 = 철학자 한 명. */
  practices: Practices[];
  asks: Ask[];
  crises: Crisis[];
  /** 철학자별 응원 한 문장(content/cheer.json, 없으면 생략). */
  cheers?: Cheer[];
  /** 개념 풀이(content/concepts.json, 없으면 생략). */
  concepts?: Concept[];
};
