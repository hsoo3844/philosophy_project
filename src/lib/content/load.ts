import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  cardSchema,
  philosopherSchema,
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

export function loadContent(dir: string = CONTENT_DIR): Content {
  const cardDir = path.join(dir, "cards");
  const cardFiles = fs.existsSync(cardDir)
    ? fs.readdirSync(cardDir).filter((f) => f.endsWith(".json")).sort()
    : [];

  return {
    schools: readJson(path.join(dir, "schools.json"), z.array(schoolSchema)),
    philosophers: readJson(path.join(dir, "philosophers.json"), z.array(philosopherSchema)),
    topics: readJson(path.join(dir, "topics.json"), z.array(topicSchema)),
    cards: cardFiles.map((f) => readJson(path.join(cardDir, f), cardSchema)),
    test: readJson(path.join(dir, "test.json"), testSchema),
    thinkers: jsonFiles(path.join(dir, "thinkers")).map((f) => readJson(f, thinkerSchema)),
  };
}

/** 사이트에 보여줄 카드: 검수를 통과한(approved) 카드만. */
export function visibleCards(content: Content) {
  return content.cards.filter((card) => card.status === "approved");
}
