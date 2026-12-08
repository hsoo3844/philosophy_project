import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { CONTENT_DIR } from "@/lib/content/load";
import { quickTestSchema, type QuickTest } from "./schema";

/** content/quick-test.json을 읽어 스키마로 검사한다(빌드·스크립트·테스트에서만). */
export function loadQuickTest(dir: string = CONTENT_DIR): QuickTest {
  const file = path.join(dir, "quick-test.json");
  const parsed = quickTestSchema.safeParse(
    JSON.parse(fs.readFileSync(file, "utf8")),
  );
  if (!parsed.success)
    throw new Error(
      `content/quick-test.json\n${z.prettifyError(parsed.error)}`,
    );
  return parsed.data;
}
