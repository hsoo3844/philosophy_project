import type { PortraitResult } from "./portrait";
import type { QuickTest } from "./schema";

/**
 * 이지선다 결말 공유(사용자 12/14 "테스트 결과 페이지에 공유 버튼이 없네"): 결말마다 정적 페이지 하나(/test/quick/ending/<결말 id>/).
 * 주소에는 결말 id만 담는다(답·닉네임·지닌 것은 넣지 않음, 서버 전송 없음). 받는 사람은 결말 제목·이야기·그림(지닌 것 없는 기본 모습)을 본다.
 */
export const quickEndingPath = (id: string) => `/test/quick/ending/${id}/`;

/**
 * 결말 인스타 스토리 이미지(1080×1920, 사용자 12/16). `npm run og`가 결말마다 미리 그린다(scripts/og-sheet.tsx, 장부 public/og/manifest.json).
 * 휴대폰 [공유]가 파일 공유를 지원하면 이 이미지를 파일로 함께 보낸다. 결말 id로만 그려 답·닉네임은 없다.
 */
export const quickStoryImagePath = (id: string) => `/og/quick-story/${id}.jpg`;

/** 공유 문장(담백하게, 감탄·권유 없이). 클립보드에는 `문장 주소`로 붙인다. */
export const quickShareText = (title: string) => `이지선다 테스트 결말: ${title}`;

/**
 * 결말 id로 그림에 필요한 값(결말·단계·결)을 되짚는다(flow.ts endingId의 거꾸로).
 * mix-<결> · lean-<1위>-<2위> · deep-<결> · 그 밖은 히든. 결 id에는 '-'가 없다.
 */
export function endingShape(quick: QuickTest, id: string): PortraitResult {
  const ending = quick.endings.find((e) => e.id === id);
  if (!ending) throw new Error(`없는 결말: ${id}`);
  const [kind, ...rest] = id.split("-");
  if (quick.hidden.some((h) => h.id === id)) return { ending, tier: "hidden", schools: [] };
  if (kind === "mix" || kind === "lean" || kind === "deep") return { ending, tier: kind, schools: rest };
  throw new Error(`결말 id 규칙 밖: ${id}`);
}
