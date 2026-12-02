import { writeFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Avatar } from "../src/components/avatar/Avatar";
import { PencilDefs } from "../src/components/avatar/PencilDefs";
import { loadContent } from "../src/lib/content/load";

// npm run avatars -- [출력 경로] : 철학자 61명 캐릭터를 한 장의 HTML로 그려 본다(검수용).
const out = process.argv[2] ?? "avatars-preview.html";
const c = loadContent();
const cells = c.philosophers
  .map(
    (p) =>
      `<figure>${renderToStaticMarkup(<Avatar spec={p.avatar} name={p.name} size={112} />)}<figcaption>${p.name}</figcaption></figure>`,
  )
  .join("");
writeFileSync(
  out,
  `<!doctype html><meta charset="utf-8"><style>
body{font-family:'Apple SD Gothic Neo',sans-serif;background:#f6f6f3;margin:24px}
main{display:grid;grid-template-columns:repeat(8,1fr);gap:16px}
figure{margin:0;text-align:center}figcaption{font-size:13px;margin-top:6px}
</style>${renderToStaticMarkup(<PencilDefs />)}<main>${cells}</main>`,
);
console.log(`${c.philosophers.length}명 → ${out}`);
