import { loadContent } from "../src/lib/content/load";
import { validateContent } from "../src/lib/content/validate";

// npm run check:content — content/ 폴더 검사. 오류가 있으면 종료 코드 1.
try {
  const content = loadContent();
  const { errors, warnings } = validateContent(content);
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
