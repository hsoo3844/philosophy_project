// 배포 뒤 실사이트 확인(계획서 A2, 2026-12-04).
// 방금 배포한 out/의 빌드 ID(.next/BUILD_ID)가 실사이트 주요 주소(홈·질문·테스트·결과·의견)의 HTML에
// 그대로 들어 있는지 본다. 배포가 조용히 실패하거나 옛 판이 남아 있으면 주소를 찍고 실패(종료 코드 1).
// Cloudflare 반영에 몇 초 걸려 VERIFY_TRIES번(기본 12)까지 VERIFY_WAIT_MS(기본 10초) 간격으로 다시 본다.
// 쓰는 법: npm run build(또는 deploy) 직후 `npm run verify:deploy` (주소는 SITE_URL, 기본 실사이트)
import { readFileSync } from "node:fs";
import { buildIdInHtml, mismatches, pagesToVerify, type PageResult } from "./verify-deploy-lib";

const site = (process.env.SITE_URL ?? "https://philosophy-project.pages.dev").replace(/\/$/, "");
const tries = Number(process.env.VERIFY_TRIES ?? 12);
const waitMs = Number(process.env.VERIFY_WAIT_MS ?? 10_000);
const ci = process.env.GITHUB_ACTIONS === "true";

const expected = readFileSync(".next/BUILD_ID", "utf8").trim();
const pages = pagesToVerify("out");

async function check(p: string, attempt: number): Promise<PageResult> {
  const url = site + p;
  try {
    // 캐시를 피하려고 매번 다른 쿼리(정적 페이지라 내용은 같음)
    const res = await fetch(`${url}?verify=${expected}-${attempt}`, { headers: { "cache-control": "no-cache" } });
    const html = await res.text();
    return { url, status: res.status, buildId: buildIdInHtml(html) };
  } catch (e) {
    return { url, status: 0, buildId: null, error: e instanceof Error ? e.message : String(e) };
  }
}

async function main() {
  let bad: string[] = [];
  for (let i = 1; i <= tries; i++) {
    const results = await Promise.all(pages.map((p) => check(p, i)));
    bad = mismatches(results, expected);
    if (bad.length === 0) {
      console.log(`배포 확인 통과: ${site} 주소 ${pages.length}개 모두 빌드 ${expected} (${i}번째 시도)`);
      for (const p of pages) console.log(`  ✓ ${p}`);
      process.exit(0);
    }
    console.log(`(${i}/${tries}) 아직 다름: ${bad.length}개`);
    if (i < tries) await new Promise((r) => setTimeout(r, waitMs));
  }

  const msg = `배포 뒤 확인 실패 — 실사이트가 방금 배포한 빌드(${expected})와 다릅니다:\n${bad.join("\n")}`;
  console.error(ci ? `::error title=배포 뒤 확인 실패::${msg.replace(/\n/g, "%0A")}` : msg);
  process.exit(1);
}

void main();
