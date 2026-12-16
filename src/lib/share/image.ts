import { josa } from "@/lib/ko/josa";
import { logoInline, logoWidth } from "@/lib/logo";
import { schoolColors } from "./school-colors";

/**
 * 공유 이미지(9:16, 1080×1920) = 결과 화면의 결론 카드와 같은 구성(2026-12-03, 결과 4묶음 후속):
 * 닮은 철학자(초상·이름·등급·점수) → '당신은 ○○형이다'·한 문장 정의 → 응원 한 문장 → 특징 줄(장면 3 + 흔들리는 지점 또는 겉과 속) → 자주 듣는 말 → 서비스 이름·주소(12/16 단정형).
 * 결 색은 은은하게만: 카드 테두리(내 스타일 결의 중간 색), 별명 글자(진한 색), 초상 고리(그 철학자 결의 중간 색).
 * 화면에 이미 있는 초상을 넣어 SVG 한 장을 만들고 기기에서 PNG로 바꾼다(서버 없음, 닉네임은 기기 밖으로 나가지 않는다).
 */
export type ShareImageData = {
  me: string;
  personName: string;
  /** '아주 가까움 · 82점'(등급 먼저). */
  grade: string;
  persona: string;
  /** 단정 주어('당신'·'OO님'·'이 사람'). */
  you: string;
  /** 한 문장 정의(content/school-verdict.json verdict). */
  verdict: string;
  /** 주변에서 자주 듣는 말(따옴표 없이). */
  heard: string;
  /** 응원 한 문장(생각의 결 '이럴 때 빛나요'). */
  cheer: string;
  /** 특징 줄(결론 카드와 같은 줄, lead는 굵게). `**구절**`은 굵게. */
  features: { lead?: string; text: string }[];
  /** 내 생각 스타일의 결 id, 닮은 철학자의 결 id(색). */
  mainSchool: string;
  personSchool: string;
  siteHost: string;
  /** 초상 SVG 마크업 + 연필 필터 정의(PencilDefs). */
  avatarSvg: string;
  defsSvg: string;
};

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** 한 줄 글자 수로 끊는다(한글 위주라 글자 수 기준이면 충분). 넘치면 마지막 줄 끝을 '…'로. */
export function wrap(text: string, max: number, lines = 2): string[] {
  const out: string[] = [];
  let rest = text;
  while (rest && out.length < lines) {
    if (rest.length <= max) {
      out.push(rest);
      rest = "";
      break;
    }
    let cut = rest.lastIndexOf(" ", max);
    if (cut < max * 0.6) cut = max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out[lines - 1] = out[lines - 1].slice(0, max - 1).replace(/\s+$/, "") + "…";
  return out;
}

const FONT = `font-family="Pretendard, Apple SD Gothic Neo, Noto Sans KR, Malgun Gothic, sans-serif"`;
const INK = "#1E1D1B";
const MUTED = "#5E5A54";
const LINE = "#E3E1DF";
const ACCENT = "#51525B";

/** 굵은 구간(**…**·lead)을 tspan으로. 한 줄 안의 구간만 다룬다. */
function rich(line: string, boldPrefix = 0) {
  const parts: string[] = [];
  // 줄바꿈으로 **…** 짝이 갈라졌으면 표시만 지운다
  if ((line.match(/\*\*/g)?.length ?? 0) % 2) line = line.replace(/\*\*/g, "");
  if (boldPrefix > 0) {
    parts.push(`<tspan font-weight="700">${esc(line.slice(0, boldPrefix))}</tspan>`);
    line = line.slice(boldPrefix);
  }
  line.split(/\*\*(.+?)\*\*/g).forEach((t, i) => parts.push(i % 2 ? `<tspan font-weight="700">${esc(t)}</tspan>` : esc(t)));
  return parts.join("");
}

/** 이미지 바닥 글(서비스 주소)이 시작하는 높이. 본문은 이 위에서 멈춘다. */
export const SHARE_BODY_LIMIT = 1690;

export function buildShareSvg(d: ShareImageData): string {
  const main = schoolColors(d.mainSchool);
  const person = schoolColors(d.personSchool);
  const out: string[] = [];
  const text = (x: number, y: number, size: number, body: string, attrs = "") =>
    out.push(`<text x="${x}" y="${y}" font-size="${size}" ${FONT} ${attrs}>${body}</text>`);

  // 머리: 로고 + 서비스 이름
  const nameX = 120 + logoWidth(64) + 20;
  out.push(logoInline(64, { x: 120, y: 164 }));
  text(nameX, 210, 40, "갈림길", `font-weight="700" fill="${ACCENT}"`);
  text(nameX + 142, 210, 30, "같은 질문, 다른 철학자", `fill="${MUTED}"`);

  // 결론: 초상 + 가장 닮은 철학자 · 등급 · 점수
  const avatar = d.avatarSvg.replace(/<svg[^>]*>/, '<svg x="130" y="290" width="240" height="240" viewBox="0 0 120 120">');
  out.push(`<circle cx="250" cy="410" r="128" fill="${person.soft}" stroke="${person.line}" stroke-width="8"/>`);
  out.push(`<clipPath id="share-avatar"><circle cx="250" cy="410" r="120"/></clipPath><g clip-path="url(#share-avatar)">${avatar}</g>`);
  // 닉네임이 길면 오른쪽 칸(약 19자)을 넘으므로 '가장 닮은 철학자'만(닉네임은 아래 '생각 스타일' 줄에 남는다)
  const who = `${josa(d.me, "과")} 가장 닮은 철학자`;
  text(420, 345, 32, esc(who.length > 19 ? "가장 닮은 철학자" : who), `fill="${MUTED}"`);
  text(420, 440, d.personName.length > 6 ? 64 : 84, esc(d.personName), `font-weight="700" fill="${INK}"`);
  text(420, 505, 36, esc(d.grade), `fill="${MUTED}"`);
  out.push(`<line x1="120" y1="590" x2="960" y2="590" stroke="${LINE}" stroke-width="3"/>`);

  // 단정: '당신은' + 'ㅇㅇ형이다'(별명만 결 색) → 한 문장 정의
  let y = 670;
  text(120, y, 36, esc(wrap(josa(d.you, "은"), 26, 1)[0]), `fill="${MUTED}"`);
  y += 100;
  text(120, y, 80, `<tspan fill="${main.sc}">${esc(d.persona)}</tspan>이다`, `font-weight="700" fill="${INK}"`);
  y += 80;
  for (const l of wrap(d.verdict, 24, 2)) {
    text(120, y, 40, esc(l), `font-weight="700" fill="${INK}"`);
    y += 56;
  }
  y += 30;
  for (const l of wrap(d.cheer.replace(/\*\*/g, ""), 25, 2)) {
    text(120, y, 42, esc(l), `fill="${INK}"`);
    y += 60;
  }

  // 특징 줄: 결론 카드처럼 위아래 얇은 선, lead는 굵게. 넘치면 거기서 멈춘다. 그 아래 자주 듣는 말 한 줄.
  y += 10;
  out.push(`<line x1="120" y1="${y}" x2="960" y2="${y}" stroke="${LINE}" stroke-width="2"/>`);
  for (const f of d.features.slice(0, 4)) {
    const full = (f.lead ? `${f.lead}: ` : "") + f.text;
    const ls = wrap(full, 29, 2);
    const h = 30 + ls.length * 52;
    if (y + h > SHARE_BODY_LIMIT) break;
    ls.forEach((l, i) => text(120, y + 64 + i * 52, 36, rich(l, i === 0 && f.lead ? f.lead.length + 1 : 0), `fill="${INK}"`));
    y += h + 14;
    out.push(`<line x1="120" y1="${y}" x2="960" y2="${y}" stroke="${LINE}" stroke-width="2"/>`);
  }
  const heard = wrap(`자주 듣는 말 “${d.heard}”`, 29, 1)[0];
  if (y + 80 <= SHARE_BODY_LIMIT) text(120, y + 70, 36, esc(heard), `fill="${MUTED}"`);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
${d.defsSvg.replace(/<svg[^>]*>|<\/svg>/g, "")}
<rect width="1080" height="1920" fill="#F5F4F3"/>
<rect x="60" y="100" width="960" height="1720" rx="48" fill="#FDFDFD" stroke="${main.line}" stroke-width="4"/>
${out.join("\n")}
<text x="540" y="1760" font-size="32" text-anchor="middle" ${FONT} fill="${MUTED}">닮은 철학자 테스트 · ${esc(d.siteHost)}</text>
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
