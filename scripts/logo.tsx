import { writeFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { iconSvg, LOGO_COLORS, logoFileSvg, logoInline } from "../src/lib/logo";

/**
 * npm run logo — src/lib/logo.ts에서 로고 파일을 만든다(PNG는 이 컴퓨터의 Chrome으로 그린다).
 * public/logo.svg(머리글), src/app/icon.svg(파비콘), src/app/favicon.ico(16·32·48, SVG 파비콘을 못 쓰는 브라우저),
 * src/app/apple-icon.png(180, 홈 화면 아이콘: 투명하면 검게 채워지므로 원본 배경색을 깐다).
 */
writeFileSync("public/logo.svg", logoFileSvg());
writeFileSync("src/app/icon.svg", iconSvg());

/** PNG 여러 장을 담은 .ico. */
function ico(images: { size: number; png: Buffer }[]) {
  const head = Buffer.alloc(6 + images.length * 16);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, png }, i) => {
    const at = 6 + i * 16;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(png.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...images.map((x) => x.png)]);
}

async function main() {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage();
  const shot = async (size: number, inner: string, background: string) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<body style="margin:0;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;background:${background}">${inner}</body>`);
    return page.screenshot({ omitBackground: background === "transparent" });
  };
  const icon = (size: number) => iconSvg().replace("<svg ", `<svg width="${size}" height="${size}" style="display:block" `);
  const images = [];
  for (const size of [16, 32, 48]) images.push({ size, png: await shot(size, icon(size), "transparent") });
  writeFileSync("src/app/favicon.ico", ico(images));
  writeFileSync("src/app/apple-icon.png", await shot(180, logoInline(94), LOGO_COLORS.paper));
  await browser.close();
  console.log("로고 파일: public/logo.svg, src/app/{icon.svg,favicon.ico,apple-icon.png}");
}

main();
