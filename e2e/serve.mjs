// E2E용 정적 서버: out/을 Cloudflare Pages와 비슷하게 내보낸다(의존성 없음).
// - /q/x/ → out/q/x/index.html, /q/x → /q/x/ 로 308, 없는 주소 → 404.html(상태 404)
// - /api/* 는 여기서 404(테스트가 page.route로 대신 응답한다)
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve(process.argv[2] ?? "out");
const port = Number(process.argv[3] ?? 4173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
};

async function isFile(p) {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const path = normalize(decodeURIComponent(url.pathname));
  const file = join(root, path);
  if (!file.startsWith(root)) {
    res.writeHead(400).end();
    return;
  }
  let target = null;
  if (path.endsWith("/")) {
    if (await isFile(join(file, "index.html"))) target = join(file, "index.html");
  } else if (await isFile(file)) {
    target = file;
  } else if (await isFile(join(file, "index.html"))) {
    res.writeHead(308, { location: `${url.pathname}/${url.search}` }).end();
    return;
  } else if (await isFile(`${file}.html`)) {
    target = `${file}.html`;
  }
  const status = target ? 200 : 404;
  target ??= join(root, "404.html");
  try {
    const body = await readFile(target);
    res.writeHead(status, { "content-type": types[extname(target)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end("not found");
  }
}).listen(port, "127.0.0.1", () => console.log(`serving ${root} on http://127.0.0.1:${port}`));
