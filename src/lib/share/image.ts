/**
 * 공유 이미지(9:16, 1080×1920): 생각 스타일 + 닮은 철학자 소묘 캐릭터 + '주로 이 답 때문'.
 * 화면에 이미 그려진 SVG 캐릭터를 그대로 넣어 SVG 한 장을 만들고, 브라우저에서 PNG로 바꾼다(서버 없음).
 */
export type ShareImageData = {
  me: string;
  persona: string;
  /** 생각 스타일 한두 줄: '○○ 쪽이 가장 두드러져요', '+ △△ 한 스푼'(생각의 결 이름이 길어 한 줄에 다 안 들어감, 12/3). */
  styleLines: string[];
  personName: string;
  meta: string;
  idea: string;
  because: string | null;
  siteHost: string;
  /** 캐릭터 SVG 마크업(화면의 Avatar) + 빗금·필터 정의(PencilDefs). */
  avatarSvg: string;
  defsSvg: string;
};

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** 한 줄 글자 수로 끊는다(한글 위주라 글자 수 기준이면 충분). */
function wrap(text: string, max: number, lines = 2): string[] {
  const out: string[] = [];
  let rest = text;
  while (rest && out.length < lines) {
    if (rest.length <= max) {
      out.push(rest);
      break;
    }
    let cut = rest.lastIndexOf(" ", max);
    if (cut < max * 0.6) cut = max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest && out.length === lines && out.join("").length < text.replace(/ /g, "").length) {
    out[lines - 1] = out[lines - 1].replace(/.$/, "…");
  }
  return out;
}

function lines(texts: string[], x: number, y: number, size: number, gap: number, attrs: string) {
  return texts.map((t, i) => `<text x="${x}" y="${y + i * gap}" font-size="${size}" ${attrs}>${esc(t)}</text>`).join("");
}

export function buildShareSvg(d: ShareImageData): string {
  const font = `font-family="Apple SD Gothic Neo, Noto Sans KR, Malgun Gothic, sans-serif"`;
  const ink = `fill="#2B2A33" ${font}`;
  const muted = `fill="#6B6A72" ${font}`;
  const accent = `fill="#3446B8" ${font}`;
  // 캐릭터 SVG의 크기를 이미지 안 크기로 바꿔 끼운다.
  const avatar = d.avatarSvg.replace(/<svg[^>]*>/, '<svg x="290" y="560" width="500" height="500" viewBox="0 0 120 120">');
  const idea = wrap(`“${d.idea}”`, 20, 2);
  const because = d.because ? wrap(`‘${d.because}’`, 22, 2) : [];
  // 별명: 12자까지는 한 줄(12자는 글자를 줄여서), 넘으면 두 줄. 스타일 두 줄이 아래 원(위 끝 y=540)에 닿지 않게 한다.
  const personaOneLine = d.persona.length <= 12;
  const personaSvg = personaOneLine
    ? `<text x="90" y="390" font-size="${d.persona.length > 10 ? 72 : 84}" font-weight="700" ${ink}>${esc(d.persona)}</text>`
    : lines(wrap(d.persona, 11, 2), 90, 390, 84, 100, `font-weight="700" ${ink}`);
  const styleY = personaOneLine ? 460 : 560;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
${d.defsSvg.replace(/<svg[^>]*>|<\/svg>/g, "")}
<rect width="1080" height="1920" fill="#F6F3EC"/>
<text x="90" y="150" font-size="44" font-weight="700" ${accent}>갈림길</text>
<text x="250" y="150" font-size="34" ${muted}>같은 질문, 다른 철학자</text>
<text x="90" y="300" font-size="40" ${muted}>${esc(d.me)}의 생각 스타일</text>
${personaSvg}
${lines(d.styleLines.slice(0, 2), 90, styleY, 38, 52, accent)}
<circle cx="540" cy="810" r="270" fill="#EDE7DA"/>
<clipPath id="share-avatar"><circle cx="540" cy="810" r="250"/></clipPath>
<g clip-path="url(#share-avatar)">${avatar}</g>
<text x="540" y="1180" font-size="38" text-anchor="middle" ${muted}>${esc(d.me)}과 가장 닮은 철학자</text>
<text x="540" y="1280" font-size="96" font-weight="700" text-anchor="middle" ${ink}>${esc(d.personName)}</text>
<text x="540" y="1350" font-size="36" text-anchor="middle" ${accent}>${esc(d.meta)}</text>
${lines(idea, 540, 1450, 42, 60, `text-anchor="middle" ${ink}`)}
${
  because.length
    ? `<rect x="90" y="1560" width="900" height="${because.length === 2 ? 190 : 140}" rx="28" fill="#FFFFFF"/>
<text x="130" y="1615" font-size="30" font-weight="700" ${accent}>주로 이 답 때문</text>
${lines(because, 130, 1670, 36, 52, ink)}`
    : ""
}
<text x="540" y="1850" font-size="32" text-anchor="middle" ${muted}>나와 닮은 철학자는? ${esc(d.siteHost)}</text>
</svg>`;
}

/** SVG 문자열 → PNG Blob(브라우저). */
export async function svgToPng(svg: string): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    canvas.getContext("2d")!.drawImage(img, 0, 0, 1080, 1920);
    return await new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("png"))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}
