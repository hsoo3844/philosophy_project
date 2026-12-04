// 미리보기(staging·drafts) 배포 직전에 out/을 고친다: 검색 제외(robots.txt·X-Robots-Tag) + 방문 통계 비콘 차단.
// 본 사이트 빌드에는 쓰지 않는다. 쓰는 법: next build 뒤 `npm run mark:preview`.
import { readFileSync, writeFileSync } from "node:fs";
import { PREVIEW_ROBOTS, previewHeaders } from "./mark-preview-lib";

writeFileSync("out/robots.txt", PREVIEW_ROBOTS);
writeFileSync("out/_headers", previewHeaders(readFileSync("out/_headers", "utf8")));
console.log("미리보기 표시: robots.txt 전체 차단, X-Robots-Tag noindex, 바깥 스크립트 차단");
