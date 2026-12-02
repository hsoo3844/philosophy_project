import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { getContent } from "@/lib/content/data";

/**
 * 어드민(사용자 요청 2026-12-02): 별도 서브도메인(admin.<프로젝트>.pages.dev)에서 기본 인증으로만 연다.
 * 정식 사이트 빌드에는 들어가지 않는다(ADMIN_SITE=1일 때만 만들어지고, 아니면 404).
 * 인증: functions/admin/_middleware.ts. 배포: npm run deploy:admin.
 */
export const metadata: Metadata = { title: "어드민", robots: { index: false, follow: false } };

const SITE = "https://philosophy-project.pages.dev";
const DRAFTS = "https://drafts.philosophy-project.pages.dev";

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-10 break-inside-avoid">
      <h2 id={id} className="text-xl font-semibold">
        {title}
      </h2>
      <div className="mt-3 space-y-3 leading-relaxed">{children}</div>
    </section>
  );
}

export default function AdminPage() {
  if (process.env.ADMIN_SITE !== "1") notFound();
  const c = getContent();
  const questions = c.topics.flatMap((t) => t.questions);
  const approved = c.cards.filter((x) => x.status === "approved").length;
  const thinkersOk = c.thinkers.filter((t) => t.status === "approved").length;
  const options = c.test.questions.flatMap((q) => q.options);
  const echoed = options.filter((o) => o.echo).length;
  const names = new Map(c.philosophers.map((p) => [p.id, p.name]));
  const titles = new Map(questions.map((q) => [q.id, q.title]));
  const cardNames = Object.fromEntries(
    c.cards.map((x) => [x.id, `${titles.get(x.question) ?? x.question} · ${names.get(x.philosopher) ?? x.philosopher}`]),
  );

  const stats: [string, string][] = [
    ["대주제 · 질문", `${c.topics.length}개 · ${questions.length}개`],
    ["카드", `${c.cards.length}장 (공개 ${approved}, 검수 대기 ${c.cards.length - approved})`],
    ["철학자", `${c.philosophers.length}명 (심화 공개 ${thinkersOk}명)`],
    ["테스트", `${c.test.questions.length}문항 × 선택지 ${c.test.questions[0]?.options.length ?? 0}개`],
    ["카드와 이어진 선택지", `${echoed} / ${options.length}`],
  ];

  return (
    <div className="print:text-sm">
      <p className="text-sm text-muted">갈림길 · 관리자 전용</p>
      <h1 className="mt-1 text-3xl font-semibold">어드민</h1>
      <nav aria-label="어드민 목차" className="mt-4 flex flex-wrap gap-2 text-sm print:hidden">
        {[
          ["status", "현황"],
          ["live", "의견·공감"],
          ["kit", "지인 검증"],
          ["questions", "질문지"],
          ["record", "기록 양식"],
          ["criteria", "계속 여부 기준"],
          ["decisions", "결정 기록"],
        ].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="rounded-full border border-line px-3 py-1.5 hover:border-accent hover:text-accent">
            {label}
          </a>
        ))}
      </nav>

      <Section id="status" title="현황">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl border border-line bg-surface p-4 text-sm">
          {stats.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd className="tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm">
          정식 사이트 <a className="text-accent underline" href={SITE}>{SITE.replace("https://", "")}</a> · 검토용 미리보기(초안 포함){" "}
          <a className="text-accent underline" href={DRAFTS}>{DRAFTS.replace("https://", "")}</a>
        </p>
        <p className="text-xs text-muted">이 숫자는 어드민을 배포한 시점의 콘텐츠 기준이다(npm run deploy:admin으로 갱신).</p>
      </Section>

      <Section id="live" title="의견·공감">
        <p className="text-sm text-muted">
          D1에서 지금 값을 읽어 온다(읽기만). 의견은 사이트의 &lsquo;의견 보내기&rsquo;로, 공감은 카드 상세의 버튼으로 들어온다.
        </p>
        <AdminDashboard cards={cardNames} />
      </Section>

      <Section id="kit" title="지인 검증 키트">
        <p>
          <strong>목적</strong>: 이 서비스의 차별점인 &lsquo;설명 가능성&rsquo;(결과와 카드마다 왜 그런지 보이는 것)이 실제로 전달되는지,
          그리고 처음 쓰는 사람이 어디서 막히는지 확인한다.
        </p>
        <p>
          <strong>대상·방법</strong>: 2030 지인 5~10명, 1명당 20분 안팎. 본인 휴대폰으로 사이트를 열게 하고, 옆에서 지켜보며
          &ldquo;생각나는 걸 말하면서 해 달라&rdquo;고 부탁한다. 진행자는 도와주거나 설명하지 않는다(막히면 막힌 곳을 기록).
        </p>
        <h3 className="pt-2 font-semibold">과제 (순서대로)</h3>
        <ol className="list-decimal space-y-1 pl-5">
          <li>홈에서 끌리는 질문 하나를 골라, 그 안의 철학자 카드 두 장을 읽는다.</li>
          <li>그중 한 카드에서 &lsquo;왜?&rsquo; 근거(인용 수준, 원문)를 열어 본다. — 스스로 여는지 본다.</li>
          <li>&lsquo;나와 닮은 철학자 찾기&rsquo; 테스트를 끝까지 한다.</li>
          <li>결과 화면에서 &ldquo;왜 이 사람이 나왔는지&rdquo;를 찾아본다.</li>
          <li>결과를 친구에게 보낸다고 생각하고 공유 버튼을 눌러 본다.</li>
        </ol>
        <h3 className="pt-2 font-semibold">진행자가 관찰할 것</h3>
        <ul className="list-disc space-y-1 pl-5">
          <li>첫 화면에서 무엇을 먼저 눌렀나 · 카드를 옆으로 넘길 수 있다는 걸 알아챘나</li>
          <li>&lsquo;왜?&rsquo; 버튼을 시키지 않아도 눌렀나 · 누르고 나서 읽었나, 바로 닫았나</li>
          <li>테스트 중 오래 머문 문항, 고르기 어려워한 문항</li>
          <li>결과 화면을 어디까지 내려 봤나 · 공유 버튼을 바로 찾았나</li>
        </ul>
      </Section>

      <Section id="questions" title="질문지 (끝나고 5분)">
        <ol className="list-decimal space-y-2 pl-5">
          <li>결과가 왜 그 철학자로 나왔는지 본인 말로 설명해 줄 수 있어요? <span className="text-xs text-muted">(설명 가능성)</span></li>
          <li>카드 속 문장이 철학자가 실제로 한 말인지, 우리가 해석한 것인지 구분됐어요? <span className="text-xs text-muted">(인용 수준)</span></li>
          <li>같은 고민을 ChatGPT 같은 AI에게 물었을 때와 뭐가 달랐어요? <span className="text-xs text-muted">(차별점)</span></li>
          <li>가장 기억에 남는 카드나 철학자는 누구예요? 왜요?</li>
          <li>결과를 친구에게 보낸다면 뭐라고 하면서 보낼 것 같아요?</li>
          <li>헷갈리거나 귀찮았던 순간이 있었어요?</li>
          <li>다시 들어온다면 무엇을 보러 올 것 같아요?</li>
          <li>
            1~5점으로: ① 결과가 나와 닮았다고 느낀 정도 ② 결과를 공유하고 싶은 정도 ③ 다시 쓰고 싶은 정도
          </li>
        </ol>
      </Section>

      <Section id="record" title="기록 양식">
        <p className="text-sm text-muted">참가자 1명당 한 줄. 인쇄하거나 표 계산 앱으로 옮겨 쓴다.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                {["참가자", "나이대", "결과 철학자", "이유 설명(예·부분·아니오)", "인용·해석 구분(예·아니오)", "닮음·공유·재방문(1~5)", "막힌 곳", "인상적인 말"].map((h) => (
                  <th key={h} scope="col" className="px-2 py-2 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 5 }, (_, i) => (
                <tr key={i} className="h-10 border-b border-line">
                  <td className="px-2 tabular-nums text-muted">{i + 1}</td>
                  {Array.from({ length: 7 }, (_, j) => (
                    <td key={j} className="px-2" />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="criteria" title="계속 여부 기준 (제안)">
        <p className="text-sm text-muted">Claude 제안이다. 검증 전에 확정하거나 바꿔 두면 결과를 보고 흔들리지 않는다.</p>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>설명 가능성</strong>: 절반 이상이 결과 이유를 자기 말로 설명하면 통과. 못 하면 결과 화면의 근거 배치를 먼저 고친다.</li>
          <li><strong>인용 수준</strong>: 절반 이상이 &lsquo;실제 말 / 해석&rsquo;을 구분하면 통과. 못 하면 라벨을 더 눈에 띄게.</li>
          <li><strong>공유 의향</strong>: 평균 3.5점 이상이면 공개 준비로, 미만이면 결과 화면과 공유 이미지부터 손본다.</li>
          <li><strong>막힘</strong>: 같은 곳에서 3명 이상 막히면 그 화면을 최우선으로 고친다.</li>
        </ul>
      </Section>

      <Section id="decisions" title="결정 기록">
        <ul className="space-y-1.5 text-sm">
          {[
            ["2026-12-02", "서비스 이름 '갈림길' 확정. 도메인·GA4는 나중에."],
            ["2026-12-02", "철학자 20명(유명도 순, 20번째 세네카). 빠진 사람과 카드는 보관."],
            ["2026-12-02", "테스트 결과는 계열이 아니라 '가장 닮은 철학자' 한 사람. 선택지 5개, 성향 100점."],
            ["2026-12-02", "홈: 카테고리 팝업 + 카드 넘기기, 전체보기·철학자 보기, 햄버거 메뉴. 질문 상세는 팝업."],
            ["2026-12-02", "철학자 초상은 저작권이 끝난 그림을 연필 소묘로. 시각 방향은 Claude에 위임(무채색 + 파랑 하나)."],
            ["2026-12-02", "카뮈는 국내 저작권 확인 전까지 제외."],
            ["2026-11-30", "호스팅 Cloudflare Pages, 공감 수 D1, 공감 문구 '나랑 비슷해 / 나랑 달라'. 테마는 기기 설정 + 선택."],
          ].map(([d, t]) => (
            <li key={t} className="flex gap-3">
              <span className="shrink-0 tabular-nums text-muted">{d}</span>
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
