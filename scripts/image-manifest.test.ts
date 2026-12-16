import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadContent } from "../src/lib/content/load";
import { loadQuickTest } from "../src/lib/quick/load";
import { cardHashes, OG_MANIFEST, ogHashes, readManifest, staleImageErrors, staleKeys } from "./image-manifest";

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

  it("이지선다 결말 62개마다 OG(quick/)와 인스타 스토리(quick-story/) 이미지가 장부에 있고 파일도 있다", () => {
    const quick = loadQuickTest();
    const og = readManifest(OG_MANIFEST);
    expect(quick.endings).toHaveLength(62);
    for (const e of quick.endings) {
      for (const key of [`quick/${e.id}`, `quick-story/${e.id}`]) {
        expect(og[key], key).toBeTruthy();
        expect(existsSync(`public/og/${key}.jpg`), key).toBe(true);
      }
    }
    expect(Object.keys(og).filter((k) => k.startsWith("quick-story/"))).toHaveLength(62);
  });

  // 그림(LifePortrait)은 svg가 HTML에 그대로 들어가므로 그림 코드가 바뀌어도 해시가 바뀐다.
  it("결말 제목·이야기를 바꾸면 그 결말의 OG와 스토리 이미지만 낡음", () => {
    const quick = loadQuickTest();
    const base = ogHashes(c, quick);
    const [a, b] = quick.endings;
    const edit = (patch: Partial<(typeof quick.endings)[number]>, id: string) => ({
      ...quick,
      endings: quick.endings.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    });
    expect(staleKeys(ogHashes(c, edit({ title: a.title + "*" }, a.id)), base).sort()).toEqual([`quick-story/${a.id}`, `quick/${a.id}`]);
    expect(staleKeys(ogHashes(c, edit({ story: b.story + "*" }, b.id)), base).sort()).toEqual([`quick-story/${b.id}`, `quick/${b.id}`]);
    expect(staleImageErrors(c, cardHashes(c), base)).toEqual([]);
  });

  it("장부에 없는 이미지도 낡음", () => {
    expect(staleKeys({ a: "1", b: "2" }, { a: "1" })).toEqual(["b"]);
  });
});
