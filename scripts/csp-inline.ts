// 빌드 뒤 out/의 모든 HTML에 script-src CSP <meta>를 넣는다(계획서 H5, 규칙은 csp-lib.ts).
// npm run build·build:e2e 뒤에 자동으로 돈다(package.json postbuild). 어드민 빌드(deploy-admin.sh)는 쓰지 않는다.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { withCspMeta } from "./csp-lib";

const OUT = process.argv[2] ?? "out";
let files = 0;
for (const entry of readdirSync(OUT, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
  const path = join(entry.parentPath, entry.name);
  const html = readFileSync(path, "utf8");
  const next = withCspMeta(html);
  if (next !== html) writeFileSync(path, next);
  files += 1;
}
console.log(`CSP script-src: HTML ${files}개에 인라인 스크립트 해시를 넣었습니다`);
