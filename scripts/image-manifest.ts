import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { Content } from "../src/lib/content/schema";
import type { QuickTest } from "../src/lib/quick/schema";
import { cardImage, getQuestion } from "./card-sheet";
import { ogSections } from "./og-sheet";

/**
 * 손으로 그려 커밋하는 이미지(카드 '원문 한 장', 링크 미리보기 OG)가 지금 콘텐츠와 맞는지 확인하는 장부.
 * 이미지를 그릴 때 그 이미지의 HTML(이미지에 들어가는 글 + data URL로 넣은 초상 파일 + 모양) 해시를
 * public/card/manifest.json, public/og/manifest.json에 적는다. 콘텐츠 검사는 지금 콘텐츠로 HTML을 다시 만들어
 * 해시가 다르면 '이미지 낡음'으로 실패한다. 카드를 정정했는데 옛 문장이 박힌 이미지가 남는 일을 막는다(정정 기록과 같은 취지).
 */
export const CARD_MANIFEST = "public/card/manifest.json";
export const OG_MANIFEST = "public/og/manifest.json";

export type Manifest = Record<string, string>;

export const hashHtml = (html: string) => createHash("sha256").update(html).digest("hex").slice(0, 16);

/** 공개(approved) 카드마다 지금 콘텐츠 기준 이미지 HTML 해시. */
export function cardHashes(c: Content): Manifest {
  return Object.fromEntries(
    c.cards.filter((k) => k.status === "approved").map((k) => [k.id, hashHtml(cardImage(c, getQuestion(c, k.question), k))]),
  );
}

/** OG 이미지마다(default, 철학자, q/<질문>, quick/<결말>, quick-story/<결말>) 지금 콘텐츠 기준 HTML 해시. */
export function ogHashes(c: Content, quick?: QuickTest): Manifest {
  return Object.fromEntries(ogSections(c, quick).map((s) => [s.key, hashHtml(s.html)]));
}

export function readManifest(file: string): Manifest {
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Manifest) : {};
}

export function writeManifest(file: string, m: Manifest) {
  const sorted = Object.fromEntries(Object.entries(m).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(file, JSON.stringify(sorted, null, 2) + "\n");
}

/** 지금 해시와 장부가 다른 이미지(장부에 없는 것 포함). */
export function staleKeys(current: Manifest, recorded: Manifest): string[] {
  return Object.keys(current).filter((k) => recorded[k] !== current[k]);
}

/** 콘텐츠 검사용 오류 문구. */
export function staleImageErrors(c: Content, card = readManifest(CARD_MANIFEST), og = readManifest(OG_MANIFEST)): string[] {
  return [
    ...staleKeys(cardHashes(c), card).map((id) => `이미지 낡음: ${id} — npm run card-images -- ${id}`),
    ...staleKeys(ogHashes(c), og).map((key) => `이미지 낡음: og/${key} — npm run og`),
  ];
}
