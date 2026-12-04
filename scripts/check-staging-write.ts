/**
 * staging 쓰기 API가 staging D1에만 들어가는지 확인한다(check.yml deploy-staging). CLOUDFLARE_API_TOKEN(또는 wrangler 로그인) 필요.
 * 1) staging 주소에 표시 문자열이 든 의견을 보내 201을 받고 2) staging D1에 그 행이 1개 3) 본 D1에는 0개(읽기만)인지 본 뒤
 * 4) staging의 시험 행을 지운다. 본 D1에는 SELECT만 한다.
 */
import { execFileSync } from "node:child_process";
import { STAGING_HOST } from "../src/lib/deploy-host";
import { postWhenDeployed } from "./staging-post";

const site = `https://${STAGING_HOST}`;
const marker = `staging-check-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

function d1(database: string, command: string, preview: boolean) {
  const args = ["--yes", "wrangler@4", "d1", "execute", database, "--remote", "--json", ...(preview ? ["--env", "preview"] : []), "--command", command];
  const out = execFileSync("npx", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  return (JSON.parse(out) as { results?: { n?: number }[] }[])[0]?.results ?? [];
}
const count = (database: string, preview: boolean) =>
  Number(d1(database, `SELECT COUNT(*) AS n FROM feedback WHERE body LIKE '%${marker}%'`, preview)[0]?.n ?? 0);

async function main() {
  const { status, text } = await postWhenDeployed(() =>
    fetch(`${site}/api/feedback`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: site },
      body: JSON.stringify({ body: `자동 확인용 의견 ${marker}`, page: "" }),
    }),
  );
  if (status !== 201) throw new Error(`staging 의견 API 응답 ${status}: ${text.slice(0, 500)}`);
  try {
    const staging = count("philosophy-empathy-staging", true);
    const production = count("philosophy-empathy", false);
    if (staging !== 1 || production !== 0) throw new Error(`쓰기 위치가 다릅니다: staging D1 ${staging}건(기대 1), 본 D1 ${production}건(기대 0)`);
    console.log("staging 쓰기 확인 통과: staging D1 1건, 본 D1 0건");
  } finally {
    d1("philosophy-empathy-staging", `DELETE FROM feedback WHERE body LIKE '%${marker}%'`, true);
  }
}

main().catch((e) => {
  console.error(`::error title=staging 쓰기 확인 실패::${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
});
