import { existsSync } from "node:fs";
import { loadContent } from "../src/lib/content/load";
import { validateContent } from "../src/lib/content/validate";

// npm run check:content — content/ 폴더 검사. 오류가 있으면 종료 코드 1.
try {
  const content = loadContent();
  const { errors, warnings } = validateContent(content);
  for (const w of warnings) console.log(`· ${w}`);
  // 링크 미리보기 이미지(public/og/)가 철학자마다 있어야 한다. 없으면 npm run og로 다시 만든다.
  for (const p of content.philosophers) {
    if (!existsSync(`public/og/${p.id}.jpg`)) errors.push(`철학자 ${p.id}: 링크 미리보기 이미지 없음(npm run og)`);
  }
  // 질문 페이지 링크 미리보기(public/og/q/). 질문을 새로 넣으면 npm run og로 함께 그린다.
  for (const q of content.topics.flatMap((t) => t.questions)) {
    if (!existsSync(`public/og/q/${q.id}.jpg`)) errors.push(`질문 ${q.id}: 링크 미리보기 이미지 없음(npm run og)`);
  }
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
