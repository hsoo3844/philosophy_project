import { z } from "zod";

/**
 * 1단계 테스트(스와이프 카드, 2026-12-08 사용자 요청 초안): content/quick-test.json.
 * 인생 단계(stages) → 자리(slots) → 그 자리에 나올 카드 후보. 후보 중 앞에서부터 `if` 플래그가 켜진 첫 카드, 없으면 마지막(기본) 카드.
 * 카드 한 장 = 짧은 상황 문장 + 오른쪽(yes)·왼쪽(no) 행동 문장 각각의 이어지는 이야기 한 줄·생각의 결 점수·켜는 플래그.
 * 사용자 12/9: '맞다/아니다' 라벨 대신 양쪽에 행동 문장(버튼·끌기 힌트에 그대로). 오른쪽 = 나서는(상황을 바꾸러 움직이는) 쪽, 왼쪽 = 머무는(상황을 그대로 겪는) 쪽.
 * 점수는 2단계 테스트(content/test.json)와 같은 규칙: 한쪽 합 2점(+2 하나 또는 +1·+1).
 * 글자 수: 카드 문장 QUICK_LIMITS.text, 행동 QUICK_LIMITS.action(' / ' 뺀 글자 수, 양쪽 길이 비슷하게, 375px 버튼 두 줄 안), 이야기 한 줄 QUICK_LIMITS.story(375px 한 화면에 들어가게).
 */
export const QUICK_LIMITS = {
  text: 45,
  /** 행동 문장 글자 수(공백 포함) 아래·위 한도. */
  actionMin: 12,
  action: 18,
  story: 40,
  endingStory: 200,
  endingTitle: 16,
} as const;

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/);

export const quickSideSchema = z.strictObject({
  /** 이쪽으로 넘기는 행동(버튼 글자·끌기 힌트·화면 읽기 프로그램 라벨). ' / '는 버튼에서 줄을 나누는 자리(어절·구 단위, 12/9 '말을 / 건다' 신고). 예: '무릎을 털고 / 다시 일어난다'. */
  action: z.string().min(1),
  story: z.string().min(1),
  scores: z.record(id, z.union([z.literal(1), z.literal(2)])),
  sets: z.array(id).optional(),
  /** 길 위 캐릭터에 남는 흔적(부위 → 아이템, look.ts의 ITEMS). 이야기에 나온 물건과 맞춘다. */
  look: z.record(z.string(), id),
  /** 넘긴 직후 캐릭터의 몸짓(poses.ts의 POSES). 카드 질문 + 고른 답을 그대로 연기. */
  pose: id,
});

/** 행동 문장(줄 나눔 표시 ' / ' 뺀 것): 화면 읽기·안내·글자 수에 쓴다. */
export const actionText = (action: string) => action.replace(/ \/ /g, " ");
/** 버튼에 줄마다 보일 조각(' / ' 자리에서 나눔). */
export const actionLines = (action: string) => action.split(" / ");

export const quickCardSchema = z.strictObject({
  id,
  /** 이 플래그가 켜졌을 때만 나오는 갈래 카드. 자리의 마지막 카드(기본)에는 두지 않는다. */
  if: id.optional(),
  text: z.string().min(1),
  yes: quickSideSchema,
  no: quickSideSchema,
});

export const quickStageSchema = z.strictObject({
  id,
  name: z.string().min(1),
  slots: z.array(z.array(quickCardSchema).min(1)).min(1),
});

/**
 * 결말(사용자 12/8 "결말이 최대한 많게, 대부분은 정규 분포처럼, 히든 엔딩으로 희소성"). id 규칙은 flow.ts endingId:
 * mix-<결>(섞인 삶 7) · lean-<1위>-<2위>(뚜렷한 삶 42) · deep-<결>(짙은 삶 7) · 히든은 hidden 목록의 id.
 */
export const quickEndingSchema = z.strictObject({
  id,
  title: z.string().min(1),
  story: z.string().min(1),
});

/** 히든 결말 조건. 위에서부터 처음 맞는 것 하나. note는 결과 화면 '왜 이 결말?'과 문서에 쓰는 조건 설명. */
export const quickHiddenSchema = z.strictObject({
  id,
  note: z.string().min(1),
  rule: z.discriminatedUnion("type", [
    z.strictObject({
      type: z.literal("yesAtLeast"),
      n: z.number().int().min(1),
    }),
    z.strictObject({
      type: z.literal("noAtLeast"),
      n: z.number().int().min(1),
    }),
    /** 7개 결의 lift(기대보다 높은 만큼) 최댓값 − 최솟값이 spread 이하: 거의 고르게 섞임. */
    z.strictObject({ type: z.literal("balanced"), spread: z.number().min(0) }),
    /** 이 카드들을 모두 이렇게 넘김(갈래 카드를 넣으면 그 갈래로 간 길에서만). */
    z.strictObject({
      type: z.literal("path"),
      swipes: z.record(id, z.enum(["yes", "no"])),
    }),
  ]),
});

export const quickTestSchema = z.strictObject({
  /** 사용자 검수 전 초안. 진입 링크를 어디에도 두지 않는다. */
  status: z.enum(["draft", "approved"]),
  intro: z.string().min(1),
  stages: z.array(quickStageSchema).min(1),
  /** 1위 결 lift가 lean 미만이면 섞인 삶(mix). 1위 결 쪽을 모든 카드에서 골랐고 lift가 deep 이상이면 짙은 삶(deep). 나머지는 뚜렷한 삶(lean). */
  tiers: z.strictObject({ lean: z.number(), deep: z.number() }),
  hidden: z.array(quickHiddenSchema),
  endings: z.array(quickEndingSchema).min(1),
});

export type QuickSide = z.infer<typeof quickSideSchema>;
export type QuickCard = z.infer<typeof quickCardSchema>;
export type QuickStage = z.infer<typeof quickStageSchema>;
export type QuickEnding = z.infer<typeof quickEndingSchema>;
export type QuickHidden = z.infer<typeof quickHiddenSchema>;
export type QuickTest = z.infer<typeof quickTestSchema>;
