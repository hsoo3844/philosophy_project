import { existsSync, readdirSync, readFileSync } from "node:fs";
import portraits from "../content/portraits.json";
import { portraitPath } from "../src/components/avatar/Avatar";
import { loadCorrections, validateCorrections } from "../src/lib/content/corrections-data";
import { visibleQuestionIds } from "../src/lib/content/data";
import { loadMyths, validateMyths } from "../src/lib/content/myths-data";
import { pendingSchema, validatePending } from "./approve-lib";
import { staleImageErrors } from "./image-manifest";
import { loadContent, visibleCards } from "../src/lib/content/load";
import type { Content } from "../src/lib/content/schema";
import { validateContent } from "../src/lib/content/validate";
import { loadQuickTest } from "../src/lib/quick/load";
import { validateQuickTest } from "../src/lib/quick/validate";
import { verdictProblems } from "../src/lib/verdict/verdict";

const QUOTE_TEXT = { direct: "직접 인용", paraphrase: "의역", interpretation: "해석" } as const;

/**
 * SNS 마케팅 재료 검사(Chrome 없이 정의·문서만 본다).
 * - 오류: scripts/carousel.tsx의 게시물 정의(POSTS)와 설명 카드(GUIDE_CARD)는 공개 카드만, 그 질문의 카드만 가리켜야 한다.
 * - 경고: docs/marketing/*.md의 후킹·인용 수준·발췌·출처·놓친 것이 카드(초안 포함 — 승인 전 게시물 초안도 대조)와 글자 그대로 같아야 한다.
 */
function checkMarketing(content: Content, errors: string[], warnings: string[]) {
  const published = new Map(visibleCards(content).map((c) => [c.id, c]));
  const src = readFileSync("scripts/carousel.tsx", "utf8");
  const block = src.slice(src.indexOf("const POSTS"), src.indexOf("];", src.indexOf("const POSTS")));
  const posts = [...block.matchAll(/id: "([^"]+)", question: "([^"]+)", cards: \[([^\]]*)\]/g)];
  if (posts.length === 0) errors.push("scripts/carousel.tsx: 게시물 정의(POSTS)를 읽지 못함(형식이 바뀌었으면 check-content.ts도 고칠 것)");
  for (const [, id, question, list] of posts) {
    for (const [, cardId] of list.matchAll(/"([^"]+)"/g)) {
      const card = published.get(cardId);
      if (!card) errors.push(`캐러셀 ${id}: 공개 카드가 아님 ${cardId}(빠졌거나 초안)`);
      else if (card.question !== question) errors.push(`캐러셀 ${id}: ${cardId}는 ${question} 질문의 카드가 아님`);
    }
  }
  const guide = src.match(/const GUIDE_CARD = "([^"]+)"/)?.[1];
  if (guide && !published.has(guide)) errors.push(`캐러셀 고정 게시물: 설명 카드 ${guide}가 공개 카드가 아님`);

  const hooks = new Map(content.cards.map((c) => [c.hook, QUOTE_TEXT[c.quoteType]]));
  const excerpts = new Set(content.cards.map((c) => c.excerpt.ko));
  const sources = new Set(content.cards.map((c) => `『${c.source.book}』 ${c.source.location}`));
  const limits = new Set(content.cards.map((c) => c.limits));
  const dir = "docs/marketing";
  for (const f of existsSync(dir) ? readdirSync(dir).filter((x) => x.endsWith(".md")) : []) {
    const text = readFileSync(`${dir}/${f}`, "utf8");
    for (const [, hook, label] of text.matchAll(/후킹: \*\*(.+?)\*\* (?:\/ ① )?\[(.+?)\]/g)) {
      const want = hooks.get(hook);
      if (!want) warnings.push(`${f}: 카드에 없는 후킹 '${hook}'`);
      else if (want !== label) warnings.push(`${f}: '${hook}' 인용 수준이 카드(${want})와 다름(${label})`);
    }
    for (const [, ex] of text.matchAll(/발췌: "(.+)"\s*$/gm)) {
      if (!excerpts.has(ex)) warnings.push(`${f}: 카드에 없는 발췌 "${ex.slice(0, 30)}…"`);
    }
    for (const [, s] of text.matchAll(/^ {3}- (?:③ )?출처: (『.+)$/gm)) {
      if (!sources.has(s)) warnings.push(`${f}: 카드와 다른 출처 ${s.slice(0, 40)}`);
    }
    for (const [, l] of text.matchAll(/^ {3}- (?:④ )?이 요약이 놓친 것: (.+)$/gm)) {
      if (!limits.has(l)) warnings.push(`${f}: 카드와 다른 '이 요약이 놓친 것' ${l.slice(0, 30)}…`);
    }
  }
}

// npm run check:content — content/ 폴더 검사. 오류가 있으면 종료 코드 1.
try {
  const content = loadContent();
  const { errors, warnings } = validateContent(content);
  // 링크 미리보기 이미지(public/og/)가 철학자마다 있어야 한다. 없으면 npm run og로 다시 만든다.
  for (const p of content.philosophers) {
    if (!existsSync(`public/og/${p.id}.jpg`)) errors.push(`철학자 ${p.id}: 링크 미리보기 이미지 없음(npm run og)`);
    // 초상(출처가 content/portraits.json에 있으면 소묘, 없으면 실루엣) 파일. scripts/portraits/sketch.py로 만든다.
    if (!existsSync(`public${portraitPath(p.id)}`)) errors.push(`철학자 ${p.id}: 초상 파일 없음 public${portraitPath(p.id)}`);
  }
  // 초상 원본은 퍼블릭 도메인·CC0만(2026-12-03 감사). 근거(basis)와 작가·출처가 비어 있으면 실패.
  for (const [id, v] of Object.entries(portraits as Record<string, Record<string, string>>)) {
    if (!content.philosophers.some((p) => p.id === id)) errors.push(`content/portraits.json: 철학자 목록에 없는 id ${id}`);
    for (const k of ["file", "artist", "license", "basis", "source"]) if (!v[k]?.trim()) errors.push(`content/portraits.json ${id}: ${k} 없음`);
    // 예외: 사용자가 직접 지정한 원본(userApproved = 지정 날짜)은 위험 메모(risk)가 있으면 PD·CC0가 아니어도 통과(12/7 푸코).
    const userApproved = /^\d{4}-\d{2}-\d{2}$/.test(v.userApproved ?? "") && !!v.risk?.trim();
    if (v.userApproved !== undefined && !userApproved) errors.push(`content/portraits.json ${id}: userApproved는 날짜(YYYY-MM-DD)와 risk(위험 메모)가 함께 있어야 함`);
    if (v.license && !userApproved && !["Public domain", "CC0"].includes(v.license)) errors.push(`content/portraits.json ${id}: 라이선스 ${v.license}(퍼블릭 도메인·CC0만, 아니면 출처 표기가 필요)`);
    if (/Unknown author|Unknown artist/i.test(v.artist ?? "")) errors.push(`content/portraits.json ${id}: 작가 칸 정리 필요(${v.artist})`);
  }
  // 질문 페이지 링크 미리보기(public/og/q/). 질문을 새로 넣으면 npm run og로 함께 그린다.
  // 배포 기준 공개 질문(공개 카드가 있는 질문)만 그린다. 초안뿐인 질문의 이미지가 남아 있으면 배포 빌드에 새어 나가므로 오류.
  const visibleQ = visibleQuestionIds(content, false);
  for (const q of content.topics.flatMap((t) => t.questions)) {
    const has = existsSync(`public/og/q/${q.id}.jpg`);
    if (visibleQ.has(q.id) && !has) errors.push(`질문 ${q.id}: 링크 미리보기 이미지 없음(npm run og)`);
    if (!visibleQ.has(q.id) && has) errors.push(`질문 ${q.id}: 공개 카드가 없는데 링크 미리보기 이미지가 있음(public/og/q/${q.id}.jpg 삭제)`);
  }
  // 정정 기록(content/corrections.json): 대상이 콘텐츠에 있어야 한다.
  errors.push(...validateCorrections(content, loadCorrections()));
  // '그 말, 진짜?'(content/myths.json): 철학자·카드가 있는지, 글자 수
  errors.push(...validateMyths(content, loadMyths()));
  // 1단계 테스트(content/quick-test.json, 12/8 초안): 갈래·점수 합·글자 수·결말이 빠짐없는지
  errors.push(...validateQuickTest(loadQuickTest(), content.schools));
  // 결과 단정 문장(content/school-verdict.json, 12/16): 결 7개 모두·'다.'로 끝남·금지 표현·길이
  errors.push(
    ...verdictProblems(
      JSON.parse(readFileSync("content/school-verdict.json", "utf8")),
      content.schools.map((s) => s.id),
      loadQuickTest().endings.map((e) => e.id),
    ),
  );
  // 승인되면 함께 적용할 변경(npm run approve가 적용·삭제)
  if (existsSync("content/pending-on-approve.json")) {
    const pending = pendingSchema.parse(JSON.parse(readFileSync("content/pending-on-approve.json", "utf8")));
    errors.push(...validatePending(content, pending));
  }
  // 손으로 그린 이미지(카드 '원문 한 장'·OG)가 지금 콘텐츠와 맞는지(장부 해시 비교)
  errors.push(...staleImageErrors(content));
  checkMarketing(content, errors, warnings);
  // 경고는 마케팅 대조까지 모은 뒤 한 번에 찍는다(전에는 마케팅 경고가 찍히기 전에 출력돼 묻혔음).
  for (const w of warnings) console.log(`· ${w}`);
  if (errors.length) {
    for (const e of errors) console.error(`✗ ${e}`);
    console.error(`\n콘텐츠 오류 ${errors.length}개`);
    process.exit(1);
  }
  console.log("✓ 콘텐츠 검사 통과");
} catch (e) {
  console.error(`✗ 스키마 오류\n${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
}
