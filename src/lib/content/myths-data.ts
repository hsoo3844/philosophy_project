import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { MythLink } from "@/components/myths/MythDetail";
import { isActivePerson } from "../people/active";
import { publishedCards, showDrafts } from "./data";
import { CONTENT_DIR } from "./load";
import { MYTH_LIMITS, mythsSchema, type Myth } from "./myths";
import type { Content } from "./schema";
import { charCount } from "./validate";

function read(file: string): Myth[] {
  if (!fs.existsSync(file)) return [];
  const parsed = mythsSchema.safeParse(JSON.parse(fs.readFileSync(file, "utf8")));
  if (!parsed.success) throw new Error(`${path.relative(process.cwd(), file)}\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

/**
 * content/myths.json을 읽는다(없으면 빈 목록). 빌드·스크립트에서만.
 * GROWTH_EXAMPLES=1(build:e2e)이면 화면 확인용 예시 content/_examples/myths.json을 뒤에 붙인다(배포 빌드에는 절대 안 들어감).
 */
export function loadMyths(dir: string = CONTENT_DIR): Myth[] {
  const real = read(path.join(dir, "myths.json"));
  if (process.env.GROWTH_EXAMPLES !== "1") return real;
  const ids = new Set(real.map((m) => m.id));
  return [...real, ...read(path.join(dir, "_examples", "myths.json")).filter((m) => !ids.has(m.id))];
}

/** 화면에 보일 항목: approved만(초안 미리보기·개발 서버는 전부), 숨긴 철학자(people/active.ts)의 항목은 뺀다. 파일 순서 그대로. */
export function publishedMyths(list: Myth[], drafts = showDrafts()): Myth[] {
  return list.filter((m) => (m.status === "approved" || drafts) && isActivePerson(m.philosopher));
}

/** 콘텐츠 검사: 가리키는 철학자·카드가 있는지, id 중복, 글자 수, 자료 주소. */
export function validateMyths(c: Content, list: Myth[]): string[] {
  const errors: string[] = [];
  const people = new Set(c.philosophers.map((p) => p.id));
  const cards = new Map(c.cards.map((k) => [k.id, k]));
  const seen = new Set<string>();
  for (const m of list) {
    const where = `가짜 명언 ${m.id}`;
    if (seen.has(m.id)) errors.push(`${where}: id 중복`);
    seen.add(m.id);
    if (!people.has(m.philosopher)) errors.push(`${where}: 명단에 없는 철학자 ${m.philosopher}`);
    for (const id of m.cards) {
      const card = cards.get(id);
      if (!card) errors.push(`${where}: 없는 카드 ${id}`);
      else if (card.philosopher !== m.philosopher) errors.push(`${where}: ${id}는 ${m.philosopher}의 카드가 아님`);
    }
    for (const [field, value, max] of [
      ["claim", m.claim, MYTH_LIMITS.claim],
      ["summary", m.summary, MYTH_LIMITS.summary],
      ["quote.ko", m.quote.ko, MYTH_LIMITS.quoteKo],
      ["quote.where", m.quote.where, MYTH_LIMITS.where],
      ["meaning", m.meaning, MYTH_LIMITS.meaning],
    ] as const) {
      const n = charCount(value);
      if (n > max) errors.push(`${where}: ${field} ${n}자(최대 ${max}자)`);
    }
    for (const s of m.sources) if (!s.url.startsWith("https://") && !s.url.startsWith("http://")) errors.push(`${where}: 자료 주소가 웹 주소가 아님 ${s.url}`);
  }
  return errors;
}

/** 항목 아래 '함께 보기': 공개 카드(그 카드의 질문 페이지 위치) + 철학자 페이지. */
export function mythLinks(c: Content, m: Myth, drafts = showDrafts()): MythLink[] {
  const cards = new Map(publishedCards(c, drafts).map((k) => [k.id, k]));
  const questions = new Map(c.topics.flatMap((t) => t.questions).map((q) => [q.id, q]));
  const name = c.philosophers.find((p) => p.id === m.philosopher)?.name ?? m.philosopher;
  const out: MythLink[] = [];
  for (const id of m.cards) {
    const k = cards.get(id);
    if (k) out.push({ href: `/q/${k.question}/#${k.id}`, label: k.hook, note: `카드 · ${questions.get(k.question)?.title ?? ""}` });
  }
  out.push({ href: `/philosophers/${m.philosopher}/`, label: `${name} 페이지`, note: "소개·생각·원문 더 보기" });
  return out;
}
