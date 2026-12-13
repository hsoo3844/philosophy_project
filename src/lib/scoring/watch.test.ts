import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { wrap } from "@/lib/share/image";
import { watchShort } from "./watch";

const c = loadContent();

describe("조심할 점: 결론 카드 앞문장 / 전체 문장", () => {
  it("앞문장만 떼고 끝 마침표는 뺌, 한 문장이면 그대로", () => {
    expect(watchShort("가 수 있어요. 괜찮아요")).toBe("가 수 있어요");
    expect(watchShort("가 수 있어요")).toBe("가 수 있어요");
  });

  it("결 7개: 한다체(특징 줄과 같은 말투, 12/14), 결론 카드 앞문장은 두 줄 안(lead 포함 41자 이내, 375px 측정 기준), 공유 이미지는 잘리지 않음(2줄 × 29자)", () => {
    for (const s of c.schools) {
      expect(s.watchOut, s.id).toMatch(/다$/);
      expect(`조심할 점: ${watchShort(s.watchOut)}`.length, s.id).toBeLessThanOrEqual(41);
      const full = `조심할 점: ${s.watchOut}`;
      expect(wrap(full, 29, 2).join(" ").replace(/\s+/g, ""), s.id).toBe(full.replace(/\s+/g, ""));
    }
  });
});
