import { describe, expect, it } from "vitest";
import { loadContent } from "../src/lib/content/load";
import { cardHashes, ogHashes, staleImageErrors, staleKeys } from "./image-manifest";

const c = loadContent();

describe("이미지 장부(manifest.json)", () => {
  it("지금 커밋된 이미지 장부는 콘텐츠와 맞다", () => {
    expect(staleImageErrors(c)).toEqual([]);
  });

  it("카드 문구를 고치면 그 카드 이미지만 낡음으로 잡힌다", () => {
    const target = c.cards.find((k) => k.status === "approved")!;
    const edited = { ...c, cards: c.cards.map((k) => (k.id === target.id ? { ...k, limits: k.limits + " (정정)" } : k)) };
    expect(staleKeys(cardHashes(edited), cardHashes(c))).toEqual([target.id]);
    expect(staleImageErrors(edited, cardHashes(c), ogHashes(c))).toEqual([
      `이미지 낡음: ${target.id} — npm run card-images -- ${target.id}`,
    ]);
  });

  it("철학자 이름을 바꾸면 그 철학자 OG와 그가 나오는 질문 OG가 낡음", () => {
    const p = c.philosophers[0];
    const edited = { ...c, philosophers: c.philosophers.map((x) => (x.id === p.id ? { ...x, name: x.name + "*" } : x)) };
    const stale = staleKeys(ogHashes(edited), ogHashes(c));
    expect(stale).toContain(p.id);
    expect(stale.some((k) => k.startsWith("q/"))).toBe(true);
    expect(stale).not.toContain("default");
  });

  it("장부에 없는 이미지도 낡음", () => {
    expect(staleKeys({ a: "1", b: "2" }, { a: "1" })).toEqual(["b"]);
  });
});
