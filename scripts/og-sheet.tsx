import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { LifePortrait } from "../src/components/quick/LifePortrait";
import { portraitPath } from "../src/components/avatar/Avatar";
import { visibleTopics } from "../src/lib/content/data";
import type { Content, Question } from "../src/lib/content/schema";
import { logoInline } from "../src/lib/logo";
import { loadQuickTest } from "../src/lib/quick/load";
import type { QuickTest } from "../src/lib/quick/schema";
import { lookFromNames } from "../src/lib/quick/portrait";
import { endingShape } from "../src/lib/quick/share";
import { questionPeopleIds } from "../src/lib/seo/meta";
import { schoolColor } from "../src/lib/school-colors";
import { SITE_NAME, SITE_TAGLINE } from "../src/lib/site";
import { T } from "./card-sheet";

/**
 * 링크 미리보기(OG) 이미지의 HTML 조각. scripts/og.tsx가 캡처하고, 콘텐츠 검사가 이 HTML의 해시로
 * 이미지가 낡았는지 본다(scripts/image-manifest.ts). 초상 파일은 data URL로 들어가므로 초상이 바뀌어도 해시가 바뀐다.
 *
 * - key "default", "<철학자>" → public/og/<key>.jpg (사이트·철학자·결과 페이지)
 * - key "q/<질문>" → public/og/q/<질문>.jpg (배포 기준 공개 질문만. 얼굴은 카드가 있는 철학자, 초안 포함)
 * - key "quick/<결말>" → public/og/quick/<결말>.jpg (이지선다 결말 공유 페이지, 결말 62개. 결말 그림 + 제목 + 이야기)
 * - key "quick-story/<결말>" → public/og/quick-story/<결말>.jpg (이지선다 결말 인스타 스토리 1080×1920, 결말 62개. 휴대폰 [공유]가 파일로 함께 보냄)
 */
export type OgSection = { key: string; selector: string; quality: number; html: string; size?: { width: number; height: number } };

/** 인스타 스토리 세로 이미지 크기(9:16). 위 250px·아래 300px은 스토리 화면의 이름·답장 칸에 가려지므로 비워 둔다. */
/** 스토리 이미지에 작게 넣는 사이트 주소(사용자 12/16 요청). 이미지는 미리 그려 커밋하므로 빌드 환경(staging 주소)과 상관없이 정식 주소로 고정. */
const STORY_HOST = "gallimgil.com";

export const STORY = { width: 1080, height: 1920, top: 250, bottom: 300 } as const;

/** 초상은 파일을 data URL로 넣고(캡처할 때 경로를 못 찾으므로), 없으면 실루엣. */
const face = (id: string, size: number) =>
  `<img src="data:image/webp;base64,${readFileSync(`public${portraitPath(id)}`).toString("base64")}" width="${size}" height="${size}" style="border-radius:50%;object-fit:cover;display:block">`;
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const card = (id: string, inner: string) =>
  `<section id="og-${id}" style="width:1200px;height:630px;position:relative;background:${T.bg};display:flex;align-items:center;gap:56px;padding:0 80px;box-sizing:border-box;overflow:hidden">${inner}</section>`;
/** 아래쪽 이름표: 로고 + 서비스 이름 · 부제. */
const brandLine = (left: number, bottom: number, size: number) =>
  `<div style="position:absolute;left:${left}px;bottom:${bottom}px;display:flex;align-items:center;gap:14px;font-size:${size}px;color:${T.muted}">${logoInline(44)}<span><b style="color:${T.accent}">${SITE_NAME}</b> · ${SITE_TAGLINE}</span></div>`;
const brand = brandLine(80, 36, 28);

/** 질문 카드: 위에 대주제·질문, 아래에 갈래마다 이름 + 얼굴 + 이름들, 갈래 사이에 'vs'. */
function questionCard(c: Content, topicName: string, q: Question) {
  const people = new Map(c.philosophers.map((p) => [p.id, p]));
  const withCard = new Set(questionPeopleIds(c, q, true));
  const axes = q.axes.map((a) => ({ name: a.name, ids: a.philosophers.filter((id) => withCard.has(id)) })).filter((a) => a.ids.length);
  const most = Math.max(...axes.map((a) => a.ids.length));
  const size = axes.length > 4 ? 64 : axes.length > 2 || most > 3 ? 84 : 104;
  // 갈래가 4개 이상이면 칸이 좁아 얼굴을 사이트 카드처럼 살짝 겹친다(예전엔 칸 밖으로 넘쳐 'vs'와 겹쳤다, 12/3)
  const step = axes.length > 3 ? -Math.round(size * 0.28) : 14;
  const titleSize = q.title.length > 30 ? 54 : q.title.length > 20 ? 62 : 70;
  const axisBox = (a: (typeof axes)[number]) =>
    // 갈래 이름은 장식이 아니라 본문이라 ink(파랑은 누를 수 있는 것에만, 12/3 시각 보강). 얼굴엔 결 색 고리.
    `<div style="flex:1;min-width:0;background:${T.surface};border:2px solid ${T.line};border-radius:24px;padding:22px 24px">
       <div style="font-size:${axes.length > 2 ? 24 : 28}px;font-weight:700;color:${T.ink};line-height:1.3">${esc(a.name)}</div>
       <div style="display:flex;margin-top:16px;padding:4px">${a.ids.map((id, i) => `<div style="border-radius:50%;width:${size}px;height:${size}px;flex:none;margin-left:${i ? step : 0}px;box-shadow:0 0 0 4px ${schoolColor(people.get(id)!.school).line}${step < 0 ? `,0 0 0 7px ${T.surface}` : ""}">${face(id, size)}</div>`).join("")}</div>
       <div style="font-size:22px;color:${T.muted};margin-top:12px;line-height:1.35">${a.ids.map((id) => esc(people.get(id)!.name)).join(" · ")}</div>
     </div>`;
  const vs = `<div style="flex:none;align-self:center;font-size:26px;font-weight:700;color:${T.muted}">vs</div>`;
  return `<section id="og-q-${q.id}" style="width:1200px;height:630px;position:relative;background:${T.bg};padding:0 64px 96px;box-sizing:border-box;overflow:hidden;display:flex;flex-direction:column;justify-content:center">
    <div style="font-size:26px;color:${T.muted}">${esc(topicName)} · 철학자들은 어디서 갈릴까</div>
    <div style="font-size:${titleSize}px;font-weight:700;color:${T.ink};line-height:1.22;margin-top:10px;max-height:${titleSize * 1.22 * 2}px;overflow:hidden">${esc(q.title)}</div>
    <div style="display:flex;gap:16px;margin-top:30px;align-items:stretch">${axes.map(axisBox).join(vs)}</div>
    ${brandLine(64, 26, 26)}
  </section>`;
}

/**
 * 이지선다 결말 공유(12/14): 왼쪽에 결말 화면과 같은 그림(LifePortrait, 지닌 것 없는 기본 모습, 연필 소묘 그대로), 오른쪽에 결말 제목·이야기.
 * 그림의 색 토큰(--bg·--ink·--muted)과 글자색 클래스만 이 조각 안에서 채운다(밝은 톤).
 */
function quickEndingCard(id: string, shape: ReturnType<typeof endingShape>) {
  const svg = renderToStaticMarkup(<LifePortrait result={shape} look={lookFromNames([])} nickname={null} />);
  const e = shape.ending;
  const titleSize = e.title.length > 14 ? 52 : 60;
  return `<section id="og-quick-${id}" style="width:1200px;height:630px;position:relative;background:${T.bg};display:flex;align-items:center;gap:48px;padding:0 64px 70px 40px;box-sizing:border-box;overflow:hidden;--bg:${T.bg};--ink:${T.ink};--muted:${T.muted};--line:${T.line}">
    <style>.ogq figure{margin:0}.ogq svg{display:block;width:560px;height:412px}.ogq .text-ink{color:${T.ink}}.ogq .text-muted{color:${T.muted}}</style>
    <div class="ogq" style="flex:none;width:560px">${svg}</div>
    <div style="min-width:0">
      <div style="font-size:28px;color:${T.muted}">이지선다 테스트 결말</div>
      <div style="font-size:${titleSize}px;font-weight:700;color:${T.ink};line-height:1.2;margin-top:10px">${esc(e.title)}</div>
      <div style="font-size:26px;color:${T.muted};margin-top:22px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden">${esc(e.story)}</div>
    </div>${brandLine(64, 28, 26)}
  </section>`;
}

/**
 * 이지선다 결말 인스타 스토리(사용자 12/16): 1080×1920 세로. 위 250px·아래 300px 안전 여백(스토리 UI에 가리지 않게) 안에
 * 위에서부터 '이지선다 테스트 결말' · 제목 · 결말 그림(OG와 같은 LifePortrait, 연필 소묘) · 이야기 · 로고 + 사이트 주소(작게, 사용자 요청).
 * 결말 id로만 그리므로 답·닉네임은 담기지 않는다.
 */
function quickStoryCard(id: string, shape: ReturnType<typeof endingShape>) {
  const svg = renderToStaticMarkup(<LifePortrait result={shape} look={lookFromNames([])} nickname={null} />);
  const e = shape.ending;
  const titleSize = e.title.length > 12 ? 70 : 80;
  return `<section id="og-quick-story-${id}" style="width:${STORY.width}px;height:${STORY.height}px;position:relative;background:${T.bg};padding:${STORY.top}px 80px ${STORY.bottom}px;box-sizing:border-box;overflow:hidden;display:flex;flex-direction:column;--bg:${T.bg};--ink:${T.ink};--muted:${T.muted};--line:${T.line}">
    <style>.ogs figure{margin:0}.ogs svg{display:block;width:920px;height:676px}.ogs .text-ink{color:${T.ink}}.ogs .text-muted{color:${T.muted}}</style>
    <div style="flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center">
    <div style="font-size:36px;color:${T.muted}">이지선다 테스트 결말</div>
    <div style="font-size:${titleSize}px;font-weight:700;color:${T.ink};line-height:1.2;margin-top:14px">${esc(e.title)}</div>
    <div class="ogs" style="flex:none;width:920px;margin-top:36px">${svg}</div>
    <div style="font-size:36px;color:${T.ink};margin-top:28px;line-height:1.55;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden">${esc(e.story)}</div>
    </div>
    <div style="flex:none;display:flex;align-items:center;justify-content:space-between;font-size:30px;color:${T.muted}">
      <div style="display:flex;align-items:center;gap:14px">${logoInline(48)}<b style="color:${T.accent}">${SITE_NAME}</b></div>
      <span>${STORY_HOST}</span>
    </div>
  </section>`;
}

/** quick: 이지선다 결말(기본은 content/quick-test.json). 테스트가 결말 문구를 바꿔 낡음 검사를 확인할 때 넘긴다. */
export function ogSections(c: Content, quick: QuickTest = loadQuickTest()): OgSection[] {
  const school = new Map(c.schools.map((s) => [s.id, s.persona])); // 결 라벨은 별명(12/16 B1)
  // 질문 이미지는 배포 기준 공개 질문(공개 카드가 있는 질문)만 그린다. 초안뿐인 질문의 이미지가 public/에 있으면 배포 빌드 out/에 복사되기 때문.
  const questions = visibleTopics(c, false).flatMap((t) => t.questions.map((q) => ({ topic: t, q })));
  return [
    {
      key: "default",
      selector: "#og-default",
      quality: 68,
      html: card(
        "default",
        `<div><div style="display:flex;align-items:center;gap:22px;font-size:40px;color:${T.accent};font-weight:700">${logoInline(96)}${SITE_NAME}</div>
     <div style="font-size:76px;font-weight:700;color:${T.ink};margin-top:12px;line-height:1.15">${SITE_TAGLINE}</div>
     <div style="font-size:32px;color:${T.muted};margin-top:20px">일·관계·불안에 대한 질문 하나, 철학자들은 어디서 갈릴까</div>
     <div style="display:flex;gap:22px;margin-top:40px;padding:5px">${["socrates", "kant", "nietzsche", "sartre", "plato", "confucius"]
       .map((pid) => {
         const p = c.philosophers.find((x) => x.id === pid)!;
         return `<div style="border-radius:50%;width:110px;height:110px;box-shadow:0 0 0 5px ${schoolColor(p.school).line}">${face(p.id, 110)}</div>`;
       })
       .join("")}</div></div>`,
      ),
    },
    ...c.philosophers.map((p) => ({
      key: p.id,
      selector: `#og-${p.id}`,
      quality: 68,
      html: card(
        p.id,
        `<div style="flex:none;width:420px;height:420px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 14px ${schoolColor(p.school).soft},0 0 0 18px ${schoolColor(p.school).line}">${face(p.id, 420)}</div>
       <div style="min-width:0">
         <div style="font-size:30px;color:${T.muted}">닮은 철학자 테스트</div>
         <div style="font-size:92px;font-weight:700;color:${T.ink};line-height:1.1;margin-top:8px">${esc(p.name)}</div>
         <div style="font-size:30px;color:${T.muted};margin-top:12px">${esc(p.years)}</div>
         <div style="font-size:28px;color:${T.muted};margin-top:6px;display:flex;align-items:center;gap:10px">생각의 결 · <span style="display:inline-flex;align-items:center;gap:10px;color:${schoolColor(p.school).fg};font-weight:700"><span style="width:14px;height:14px;border-radius:50%;background:${schoolColor(p.school).fg}"></span>${esc(school.get(p.school)!)}</span></div>
         <div style="font-size:36px;color:${T.ink};margin-top:28px;line-height:1.4">“${esc(p.ideas[0].text)}”</div>
       </div>${brand}`,
      ),
    })),
    ...questions.map(({ topic, q }) => ({
      key: `q/${q.id}`,
      selector: `#og-q-${q.id}`,
      quality: 72,
      html: questionCard(c, topic.name, q),
    })),
    ...quick.endings.map((e) => ({
      key: `quick/${e.id}`,
      selector: `#og-quick-${e.id}`,
      quality: 72,
      html: quickEndingCard(e.id, endingShape(quick, e.id)),
    })),
    ...quick.endings.map((e) => ({
      key: `quick-story/${e.id}`,
      selector: `#og-quick-story-${e.id}`,
      quality: 70,
      size: { width: STORY.width, height: STORY.height },
      html: quickStoryCard(e.id, endingShape(quick, e.id)),
    })),
  ];
}
