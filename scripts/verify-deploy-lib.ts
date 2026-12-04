// 배포 뒤 확인(계획서 A2)에 쓰는 순수 함수. 실제 요청은 verify-deploy.ts가 한다.
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

/** Next가 HTML 안 RSC 자료에 넣는 빌드 ID(`"b":"<id>"`, 스크립트 문자열 안이면 `\"b\":\"<id>\"`). */
export function buildIdInHtml(html: string): string | null {
  const m = html.match(/\\?"b\\?":\\?"([A-Za-z0-9_-]{8,})\\?"/);
  return m ? m[1] : null;
}

/** out/<dir>/ 아래 index.html이 있는 첫 하위 폴더(이름순). 없으면 null. */
export function firstPage(outDir: string, dir: string): string | null {
  const base = path.join(outDir, dir);
  if (!existsSync(base)) return null;
  const names = readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(path.join(base, d.name, "index.html")))
    .map((d) => d.name)
    .sort();
  return names.length ? `/${dir}/${names[0]}/` : null;
}

/** 확인할 주요 주소: 홈·질문·테스트·결과·의견. preferred가 out/에 있으면 그것을, 없으면 이름순 첫 페이지. */
export function pagesToVerify(
  outDir: string,
  preferred: { q?: string; result?: string } = { q: "work-late", result: "seneca" },
): string[] {
  const pick = (dir: string, want?: string) =>
    want && existsSync(path.join(outDir, dir, want, "index.html")) ? `/${dir}/${want}/` : firstPage(outDir, dir);
  const pages = ["/", pick("q", preferred.q), "/test/", pick("result", preferred.result), "/feedback/"];
  return pages.filter((p): p is string => p !== null);
}

export type PageResult = { url: string; status: number; buildId: string | null; error?: string };

/** 기대한 빌드 ID와 다르거나 200이 아닌 주소만 사람이 읽을 문장으로. */
export function mismatches(results: PageResult[], expected: string): string[] {
  return results
    .filter((r) => r.status !== 200 || r.buildId !== expected)
    .map((r) =>
      r.error
        ? `${r.url} — 요청 실패: ${r.error}`
        : r.status !== 200
          ? `${r.url} — 응답 ${r.status}`
          : `${r.url} — 빌드 ID ${r.buildId ?? "(없음)"} ≠ 기대 ${expected}`,
    );
}
