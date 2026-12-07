import { z } from "zod";
import { MYTH_VERDICT_IDS } from "./myth-labels";

/**
 * '그 말, 진짜?'(가짜 명언 팩트체크, 사용자 요청 2026-12-07): 인터넷에 철학자 이름으로 도는 문장의 진짜 출처·원문·실제 뜻.
 * 콘텐츠는 content/myths.json(배열). 항목마다 status: approved만 배포 빌드에 나온다(초안 미리보기·개발 서버는 전부).
 * 파일 읽기는 myths-data.ts, 화면 글자·주소(브라우저도 씀)는 myth-labels.ts.
 */

/** 글자 수 상한(한 화면에 볼 양, 콘텐츠 검사가 확인). */
export const MYTH_LIMITS = { claim: 80, summary: 160, quoteKo: 160, where: 90, meaning: 360 } as const;

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "소문자·숫자·하이픈만");

export const mythSchema = z
  .strictObject({
    id: slug,
    /** 이 문장이 누구의 말로 도는지(content/philosophers.json id). */
    philosopher: slug,
    /** 떠도는 문장(한국어로 흔히 보이는 모양). */
    claim: z.string().min(1),
    verdict: z.enum(MYTH_VERDICT_IDS),
    /** 판정이 '다른 사람 말'일 때 실제로 쓴 사람. */
    speaker: z.string().min(1).optional(),
    /** 판정 이유 한두 문장. */
    summary: z.string().min(1),
    /** 실제 원문(철학자 본인의 글이거나, '다른 사람 말'이면 그 사람의 글). 원어에서 직접 옮긴다. */
    quote: z.strictObject({
      text: z.string().min(1),
      /** 원문 언어(lang 속성): grc·de·zh-Hant·en 등. */
      lang: z.string().min(2),
      ko: z.string().min(1),
      /** 책·위치(저자 포함). */
      where: z.string().min(1),
    }),
    /** 실제 뜻(앞뒤 맥락). */
    meaning: z.string().min(1),
    /** 판정 근거로 직접 열어 확인한 자료. */
    sources: z.array(z.strictObject({ label: z.string().min(1), url: z.url() })).min(1),
    /** 함께 볼 카드 id(공개 카드만 화면에 나온다). */
    cards: z.array(z.string()),
    /** 자료를 열어 확인한 날. */
    checkedAt: z.iso.date(),
    status: z.enum(["draft", "approved"]),
    reviewedAt: z.iso.date().nullable(),
  })
  .refine((m) => m.status !== "approved" || m.reviewedAt !== null, {
    message: "approved는 reviewedAt(검수일)이 있어야 한다",
    path: ["reviewedAt"],
  })
  .refine((m) => (m.verdict === "other") === Boolean(m.speaker), {
    message: "speaker는 판정이 '다른 사람 말'(other)일 때만, 그리고 반드시 적는다",
    path: ["speaker"],
  });

export const mythsSchema = z.array(mythSchema);
export type Myth = z.infer<typeof mythSchema>;
