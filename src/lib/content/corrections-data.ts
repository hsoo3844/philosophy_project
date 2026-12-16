import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { publishedCards, publishedThinker, visibleQuestionIds } from "./data";
import { CONTENT_DIR } from "./load";
import { correctionsSchema, type Correction } from "./corrections";
import type { Content } from "./schema";

/** content/corrections.json을 읽는다(없으면 빈 목록). 빌드·스크립트에서만. */
export function loadCorrections(dir: string = CONTENT_DIR): Correction[] {
  const file = path.join(dir, "corrections.json");
  if (!fs.existsSync(file)) return [];
  const parsed = correctionsSchema.safeParse(JSON.parse(fs.readFileSync(file, "utf8")));
  if (!parsed.success) throw new Error(`content/corrections.json\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

/** 대상이 콘텐츠에 있는지(콘텐츠 검사). 빠진 카드(_excluded) 등을 가리키면 오류. */
export function validateCorrections(c: Content, list: Correction[], today = new Date().toISOString().slice(0, 10)): string[] {
  const errors: string[] = [];
  const has = {
    card: new Set(c.cards.map((x) => x.id)),
    philosopher: new Set(c.philosophers.map((x) => x.id)),
    question: new Set(c.topics.flatMap((t) => t.questions.map((q) => q.id))),
    school: new Set([...c.schools.map((s) => s.id), "all"]),
  };
  list.forEach((x, i) => {
    const where = `정정 기록 ${i + 1}번(${x.target.type} ${x.target.id})`;
    if (!has[x.target.type].has(x.target.id)) errors.push(`${where}: 콘텐츠에 없는 대상`);
    if (x.date > today) errors.push(`${where}: 앞날 날짜 ${x.date}`);
    if (new Set(x.kinds).size !== x.kinds.length) errors.push(`${where}: '무엇을'이 겹침`);
  });
  return errors;
}

/** 배포 사이트에 보일 정정: 대상이 공개된 것만, 최신순(같은 날은 파일 순서). */
export function visibleCorrections(c: Content, list: Correction[], drafts?: boolean): Correction[] {
  const cards = new Set(publishedCards(c, drafts).map((x) => x.id));
  const questions = visibleQuestionIds(c, drafts);
  const visible = (x: Correction) =>
    x.target.type === "card"
      ? cards.has(x.target.id)
      : x.target.type === "question"
        ? questions.has(x.target.id)
        : x.target.type === "school"
          ? true
          : publishedThinker(c, x.target.id, drafts) !== null;
  return list
    .map((x, i) => ({ x, i }))
    .filter(({ x }) => visible(x))
    .sort((a, b) => (a.x.date === b.x.date ? a.i - b.i : a.x.date < b.x.date ? 1 : -1))
    .map(({ x }) => x);
}

/** 정정 대상의 이름과 링크. */
export function correctionTarget(c: Content, x: Correction): { href: string; label: string } {
  const { type, id } = x.target;
  if (type === "card") {
    const card = c.cards.find((k) => k.id === id)!;
    const q = c.topics.flatMap((t) => t.questions).find((qq) => qq.id === card.question)!;
    const p = c.philosophers.find((pp) => pp.id === card.philosopher)!;
    return { href: `/q/${q.id}/#${id}`, label: `${p.name} 카드 · ${q.title}` };
  }
  if (type === "question") {
    const q = c.topics.flatMap((t) => t.questions).find((qq) => qq.id === id)!;
    return { href: `/q/${id}/`, label: `질문 · ${q.title}` };
  }
  if (type === "school") {
    if (id === "all") return { href: "/philosophers/", label: `생각의 결 ${c.schools.length}가지` };
    const s = c.schools.find((ss) => ss.id === id)!;
    // 링크 글자는 가는 곳(철학자 목록의 그 결 묶음)을 말한다. '생각의 결 · ○○' 라벨 꼴은 쓰지 않는다(사용자 12/9)
    return { href: `/philosophers/#school-${id}`, label: `철학자 목록 · ${s.persona}` };
  }
  const p = c.philosophers.find((pp) => pp.id === id)!;
  return { href: `/philosophers/${id}/`, label: `${p.name} 페이지` };
}
