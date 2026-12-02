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
  name: z.string().min(1),
  summary: z.string().min(1),
  philosophers: z.array(id).min(1),
  /** 결과 맨 위 '생각 스타일'(재미 요소): 이 계열이 두드러진 사람의 별명. */
  persona: z.string().min(1),
  /** 이런 사람이 생각하는 방식 3줄. */
  thinking: z.array(z.string().min(1)).length(3),
  strength: z.string().min(1),
  watchOut: z.string().min(1),
  /** 이 계열이 어떤 사상인지 2~3문장. */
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

export const testOptionSchema = z.strictObject({
  id,
  text: z.string().min(1),
  /** 계열 id → 점수(주 계열 2, 보조 계열 1). */
  scores: z.record(id, z.union([z.literal(1), z.literal(2)])),
  /** 이 선택지와 가까운 철학자 문장 카드 id. '닮은 철학자' 설명에 쓴다. */
  echo: id.nullable(),
});

export const testQuestionSchema = z.strictObject({
  id,
  prompt: z.string().min(1),
  relatedQuestion: id,
  /** 선택지 5개(사용자 결정 2026-12-02: 4 → 5, 더 정확한 결과). */
  options: z.array(testOptionSchema).length(5),
});

export const testSchema = z.strictObject({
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

export type Thinker = z.infer<typeof thinkerSchema>;
export type School = z.infer<typeof schoolSchema>;
export type Philosopher = z.infer<typeof philosopherSchema>;
export type Axis = z.infer<typeof axisSchema>;
export type Question = z.infer<typeof questionSchema>;
export type Topic = z.infer<typeof topicSchema>;
export type Card = z.infer<typeof cardSchema>;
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
};
