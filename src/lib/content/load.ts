import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { expectedBars } from "../scoring/people";
import {
  cheersSchema,
  askSchema,
  cardSchema,
  conceptSchema,
  crisisSchema,
  philosopherSchema,
  practicesSchema,
  schoolSchema,
  testSchema,
  thinkerSchema,
  topicSchema,
  type Content,
} from "./schema";

export const CONTENT_DIR = path.join(process.cwd(), "content");

/** 파일 하나를 읽어 스키마로 검사한다. 실패하면 파일 이름을 붙여 던진다. */
function readJson<T>(file: string, schema: z.ZodType<T>): T {
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`${path.relative(process.cwd(), file)}\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}

/** content/ 폴더 전체를 읽는다. 빌드·스크립트·테스트에서만 쓴다(브라우저 X). */
function jsonFiles(d: string) {
  return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith(".json")).sort().map((f) => path.join(d, f)) : [];
}

/**
 * 성장 콘텐츠 예시(content/_examples/<종류>/): 화면·E2E 확인용 가짜 데이터. GROWTH_EXAMPLES=1일 때만 읽고(build:e2e),
 * 배포 빌드(npm run deploy·CI deploy)에는 절대 들어가지 않는다. 같은 철학자의 실제 파일이 있으면 실제 파일이 이긴다.
 */
function growthFiles(dir: string, kind: string) {
  const real = jsonFiles(path.join(dir, kind));
  if (process.env.GROWTH_EXAMPLES !== "1") return real;
  const names = new Set(real.map((f) => path.basename(f)));
  return [...real, ...jsonFiles(path.join(dir, "_examples", kind)).filter((f) => !names.has(path.basename(f)))];
}

/** 개념 풀이: content/concepts.json + (GROWTH_EXAMPLES=1, build:e2e만) content/_examples/concepts.json의 화면 확인용 예시. */
function conceptFiles(dir: string) {
  const files = [path.join(dir, "concepts.json")];
  if (process.env.GROWTH_EXAMPLES === "1") files.push(path.join(dir, "_examples", "concepts.json"));
  return files.filter((f) => fs.existsSync(f));
}

export function loadContent(dir: string = CONTENT_DIR): Content {
  const cardDir = path.join(dir, "cards");
  const cardFiles = fs.existsSync(cardDir)
    ? fs.readdirSync(cardDir).filter((f) => f.endsWith(".json")).sort()
    : [];

  const schools = readJson(path.join(dir, "schools.json"), z.array(schoolSchema));
  const test = readJson(path.join(dir, "test.json"), testSchema);
  return {
    schools,
    // 막대 표시값(bars)은 빌드 때 한 번 계산해 붙인다(런타임 계산 없음, 사용자 12/7 "막대는 기대 비율로 통일")
    philosophers: readJson(path.join(dir, "philosophers.json"), z.array(philosopherSchema)).map((p) => ({
      ...p,
      bars: expectedBars(p.profile, test, schools),
    })),
    topics: readJson(path.join(dir, "topics.json"), z.array(topicSchema)),
    cards: cardFiles.map((f) => readJson(path.join(cardDir, f), cardSchema)),
    test,
    thinkers: jsonFiles(path.join(dir, "thinkers")).map((f) => readJson(f, thinkerSchema)),
    practices: growthFiles(dir, "practices").map((f) => readJson(f, practicesSchema)),
    asks: growthFiles(dir, "ask").map((f) => readJson(f, askSchema)),
    crises: growthFiles(dir, "crisis").map((f) => readJson(f, crisisSchema)),
    cheers: fs.existsSync(path.join(dir, "cheer.json")) ? readJson(path.join(dir, "cheer.json"), cheersSchema) : [],
    concepts: conceptFiles(dir).flatMap((f) => readJson(f, z.array(conceptSchema))),
  };
}

/** 사이트에 보여줄 카드: 검수를 통과한(approved) 카드만. */
export function visibleCards(content: Content) {
  return content.cards.filter((card) => card.status === "approved");
}
