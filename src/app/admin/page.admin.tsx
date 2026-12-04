import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { COUNT_PERIODS } from "@/lib/admin/dashboard";
import { getContent } from "@/lib/content/data";

/**
 * 어드민(사용자 요청 2026-12-02): 별도 서브도메인(admin.<프로젝트>.pages.dev)에서 기본 인증으로만 연다.
 * 정식 사이트 빌드에는 들어가지 않는다(ADMIN_SITE=1일 때만 만들어지고, 아니면 404).
 * 인증: functions/admin/_middleware.ts. 배포: npm run deploy:admin.
 */
export const metadata: Metadata = { title: "어드민", robots: { index: false, follow: false } };

const SITE = "https://philosophy-project.pages.dev";
const DRAFTS = "https://drafts.philosophy-project.pages.dev";
/** 지인 검증 1차 기간(어드민 하루 합계의 기간 버튼과 같은 값). */
const VERIFY_PERIOD = COUNT_PERIODS[0];
/** 지인 검증 질문지에서 1~5점을 묻는 문항 번호(계속 여부 기준이 이 번호를 가리킨다). */
const SCORE_Q = 9;
/** 기록 양식 열(참가자 1명당 한 줄). */
const RECORD_COLUMNS = [
  "참가자",
  "나이대",
  "결과 철학자",
  "이유 설명(예·부분·아니오)",
  "인용·해석 구분(예·아니오)",
  "특징 줄·흔들리는 지점 맞음(예·부분·아니오·안 나옴)",
  "공유 행동(이미지·링크·안 함)",
  "닮음(1~5)",
  "공유(1~5)",
  "재방문(1~5)",
  "막힌 곳",
  "인상적인 말",
];

type Decision = { date: string; text: string; who?: "사용자" | "메인"; why?: string };

/** 결정 기록. 새 결정은 맨 위에. 12/3부터 자율 진행 모드라 누가 정했는지와 이유를 함께 적는다. */
const DECISIONS: Decision[] = [
  {
    date: "2026-12-04",
    who: "사용자",
    text: "홈 질문 배치를 조회수(질문을 연 횟수) 순으로. 처음엔 한 번 섞은 고정 무작위 순서, 최근 14일 합계가 질문당 평균 20회를 넘으면 많이 연 순. 12/3의 2030 고민 중요도(priority) 순서를 대체(데이터는 남김).",
    why: "사용자 결정. 열람 수는 하루 합계 카운터에 날짜×질문 숫자만(식별자 없음), 같은 탭의 같은 질문은 한 번. 정적 사이트라 배포 빌드 때 D1에서 읽고, 매일 새벽 3시(KST) 예약 배포로 반영.",
  },
  {
    date: "2026-12-04",
    who: "사용자",
    text: "AI 채팅(철학자에게 물어보기)은 위치·사용 상한·개인정보·켜는 마감 모두 미정으로 둔다.",
    why: "사용자 '다 미정으로 냅둬, 껍데기 만들었으니 그만'. 연결부(#158)와 미리보기 화면까지만, 본 사이트에서는 꺼진 채.",
  },
  {
    date: "2026-12-04",
    who: "사용자",
    text: "지인 검증 계속 여부 기준 확정: 기존 4개(설명·인용 구분 절반 이상, 공유 3.5점, 같은 곳 3명 막힘) + '결과 철학자가 나와 닮았다고 느낀 정도' 평균 3.5점.",
    why: "검증 전에 기준을 정해 둬야 결과를 보고 흔들리지 않는다. 닮음 점수는 서비스 목적의 '내 성향과 맞는지'를 직접 잰다.",
  },
  {
    date: "2026-12-04",
    who: "사용자",
    text: "아퀴나스 변별(그 사람처럼 답하면 아리스토텔레스): 테스트 문항 하나를 더해 가른다.",
    why: "아퀴나스·아리스토텔레스의 7결 성향이 거의 같아 기존 문항으로는 못 가름. 별도 작업(test-q29-aquinas)으로 진행.",
  },
  {
    date: "2026-12-04",
    who: "사용자",
    text: "결과 화면에 '흔들리는 지점'(서로 당기는 결이 함께 두드러질 때 한 줄)과 '지난 결과와 비교'(이 기기에만 저장)를 둘 다 지금 넣는다.",
    why: "서비스 목적의 '내 상태가 어떤지'를 강점만이 아니라 흔들리는 곳까지, 다시 했을 때 달라진 결로 보여 준다. 결과 화면 단계는 늘리지 않음.",
  },
  {
    date: "2026-12-04",
    who: "사용자",
    text: "결과 화면의 [이미지 저장][결과 공유]는 늘 보이게. 공유받은 결과에는 '나도 테스트 해 보기'를 추가로.",
    why: "내 결과를 새 탭·다른 기기에서 다시 열 때도 공유 버튼이 사라지면 안 된다는 사용자 지적.",
  },
  {
    date: "2026-12-04",
    who: "사용자",
    text: "공개 뒤 측정: D1 하루 합계 카운터(테스트 완주·결과 공유·이미지 저장, 식별자 없음, 날짜별 숫자만) + Cloudflare Web Analytics(쿠키 없음, 대시보드에서 사용자가 켬).",
    why: "GA4 없이도 3/15 점검에서 '결과까지 갔나'를 숫자로 보려고. 개인정보는 늘리지 않는다.",
  },
  {
    date: "2026-12-04",
    who: "사용자",
    text: "공개 전 새 질문은 더하지 않는다. '사람은 본래 선할까?'(life-human)는 공개 때 그대로 둔다.",
    why: "공개 전에는 원문 정확성과 카드 적은 철학자 보강이 목적에 더 가깝다. 새 질문은 공개 뒤 '새 질문 제안'을 보고 고른다.",
  },
  {
    date: "2026-12-04",
    who: "사용자",
    text: "개인정보처리방침 시행일은 2027-02-15 유지. 하루 합계 카운터·Web Analytics·기기 저장(지난 결과)을 방침에 반영.",
  },
  {
    date: "2026-12-04",
    who: "사용자",
    text: "RATE_SECRET(하루 상한 해시용 비밀값)을 등록한다. 사용자가 본인 터미널에서 직접.",
    why: "회선 해시를 추측하기 어렵게. 저장소에는 두지 않는다.",
  },
  {
    date: "2026-12-03",
    who: "사용자",
    text: "테스트 v3: 선택지 4개 × 28문항, 일상 언어로 다시 씀.",
    why: "철학을 아는 지인이 '선지가 철학 용어 같다'고 피드백. 4개로 줄이고 상황 문장을 일상어로 바꿔 고르기 쉽게.",
  },
  {
    date: "2026-12-03",
    who: "사용자",
    text: "결과 화면 정리: 홈 이동 버튼, 중복 그래프 삭제, 4묶음 구성, 펼침은 한 번에 하나, 카드는 2열.",
    why: "결과 화면이 길고 같은 정보가 두 번 나왔다. 설명 가능성은 유지하면서 단계를 줄임.",
  },
  {
    date: "2026-12-03",
    who: "사용자",
    text: "학파 재검토: 시몬 베유 불교→공동체, 칸트 공동체→스토아, 플라톤·키르케고르·쇼펜하우어·붓다·정약용 성향 조정.",
    why: "사용자 지시. 독립 검수자 2명(SEP 등 근거)이 일치한 것만 반영. '그 사람처럼 답하면 그 사람' 19→20/21, 무작위 최다 9.7%.",
  },
  {
    date: "2026-12-03",
    who: "사용자",
    text: "철학자 3명 추가: 토마스 아퀴나스·프로이트·푸코.",
    why: "사용자 '가'. 명단 폭(중세·정신분석·현대 비판)을 넓힘.",
  },
  {
    date: "2026-12-03",
    who: "사용자",
    text: "'남의 시선'과 '비교' 질문을 하나로 합침(남의 시선과 비교에서 자유로울 수 있을까?). 옛 주소는 새 질문으로 안내.",
    why: "두 질문이 같은 고민을 다뤄 겹친다는 질문 점검 결과. 갈래 4개·카드 6장.",
  },
  {
    date: "2026-12-03",
    who: "메인",
    text: "새 질문 5개 추가.",
    why: "공개 질문 22개 점검(2030 고민 데이터 대비 빠진 고민) 근거.",
  },
  {
    date: "2026-12-03",
    who: "메인",
    text: "홈 질문 순서를 중요도(2030 고민 데이터) 기준으로.",
    why: "질문 점검 결과. 공감 수가 아니라 편집 기준이라 비교 원칙과 맞음.",
  },
  {
    date: "2026-12-03",
    who: "사용자",
    text: "디자인 리프레시: '생각의 결'마다 색을 하나씩.",
    why: "사용자 '밋밋함' 피드백. 방향은 메인(무채색 + 결 색, 대비 확인).",
  },
  {
    date: "2026-12-03",
    who: "사용자",
    text: "연락처를 네이버 메일로, 인스타그램 @gal.lim.gil.",
    why: "사용자 지정.",
  },
  {
    date: "2026-12-03",
    who: "사용자",
    text: "인스타그램 업로드는 사용자가 직접(방법 2). Claude는 캐러셀 이미지·문구까지.",
    why: "계정 권한을 외부에 주지 않음.",
  },
  {
    date: "2026-12-03",
    who: "메인",
    text: "의견 보내기 Turnstile(봇 방지)은 보류.",
    why: "지금 스팸이 없고, 외부 서비스·스크립트가 늘어남. 스팸이 생기면 다시.",
  },
  {
    date: "2026-12-03",
    who: "사용자",
    text: "계열 이름을 학파명에서 생각하는 방식 이름('생각의 결')으로: 통제와 받아들임·소박한 즐거움·선택과 책임·기대 내려놓기·흐름에 맡기기·비움과 알아차림·함께와 관계. 학파는 '뿌리'로만.",
    why: "철학을 아는 지인이 '니체는 실존주의라 하기 애매', '몽테뉴는 에피쿠로스 학파가 아니다'라고 지적. 원래 성향 분류인데 학파명이라 소속처럼 읽혔다.",
  },
  {
    date: "2026-12-03",
    who: "사용자",
    text: "홈 히어로의 테스트 버튼 제거. 홈은 테스트를 이미 한 사람이 결과 링크로 들어오는 곳이 기본, 테스트 진입은 아래쪽 섹션.",
    why: "사용자는 보통 테스트(공유된 결과)를 통해 들어온다. 감사 지적으로 넣었던 버튼보다 사용자 결정이 우선.",
  },
  {
    date: "2026-12-03",
    who: "사용자",
    text: "결과 화면 맨 위 = 가장 닮은 철학자(이름 · 등급 · 점수 + 초상). 생각 스타일은 그 아래 근거로.",
    why: "12/2 결정(결과는 '가장 닮은 철학자' 한 사람)에 화면 위계를 맞춤. 디자인 리뷰 지적.",
  },
  {
    date: "2026-12-03",
    who: "사용자",
    text: "시장 조사 P1 진행: 새 질문 3개(이별·퇴사·비교), 카드 이미지 저장, 새 질문 제안, 캐러셀 정리.",
    why: "사용자 지시.",
  },
  {
    date: "2026-12-03",
    who: "메인",
    text: "모바일 '오늘의 한 문장'은 접힌 형태(문장 2줄 + 이름 + 더 보기). 라벨·출처는 접혀도 보이게 홈 팀이 보완 중.",
    why: "카드가 홈의 중심. 375×812에서 첫 카드 위끝 656px → 450px 이하가 목표.",
  },
  {
    date: "2026-12-03",
    who: "메인",
    text: "테스트와 연결되지 않은 질문 5개를 위해 테스트 문항을 더하지 않음.",
    why: "25문항 균형·변별을 흔들고 테스트가 길어진다(단계 늘리지 않기).",
  },
  {
    date: "2026-12-03",
    who: "메인",
    text: "철학자당 카드 5장 상한, 시몬 베유를 21번째 철학자로.",
    why: "몇 사람에게 카드가 몰리지 않게 하고, 빈 관점을 채울 사람이 필요.",
  },
  {
    date: "2026-12-03",
    who: "메인",
    text: "시몬 베유·원효 초상은 실루엣.",
    why: "베유는 저작권이 남은 사진뿐, 원효는 본인 초상인지 불확실.",
  },
  {
    date: "2026-12-03",
    who: "메인",
    text: "카드가 1장뿐인 철학자 보강. 원효는 원문을 확인하지 못해 보류.",
    why: "원문·위치를 확인할 수 없는 카드는 만들지 않는다(번역·출처 원칙).",
  },
  {
    date: "2026-12-03",
    who: "메인",
    text: "초안 카드의 철학자 얼굴이 링크 미리보기(OG)에 나오는 것은 그대로 둠.",
    why: "홈 카드 표면(갈래의 얼굴)과 일관되고, 철학 문장은 공개 카드만 쓴다.",
  },
  {
    date: "2026-12-03",
    who: "메인",
    text: "디자인 리뷰 중 '보기 전환 하나로 합치기'·'메뉴에서 질문 카드 빼기'는 반영하지 않음.",
    why: "12/2 사용자 결정(홈 보기 방식 카드·전체보기·철학자, 햄버거 메뉴 구성)과 충돌.",
  },
  {
    date: "2026-12-03",
    who: "메인",
    text: "맞대결·인기 투표·이메일 뉴스레터는 하지 않음.",
    why: "한쪽 관점만 눈에 띄게 하는 순위·투표는 비교 원칙과 충돌, 뉴스레터는 이메일 수집(개인정보 최소)과 충돌.",
  },
  {
    date: "2026-12-03",
    who: "메인",
    text: "SNS 계정 이름 @gallimgil 추천, 소개글 2안 준비. 사용자 확인 대기.",
    why: "서비스 이름 로마자와 같아 찾기 쉽다. 이름은 사용자 몫이라 추천만.",
  },
  { date: "2026-12-02", text: "서비스 이름 '갈림길' 확정. 도메인·GA4는 나중에." },
  { date: "2026-12-02", text: "철학자 20명(유명도 순, 20번째 세네카). 빠진 사람과 카드는 보관." },
  { date: "2026-12-02", text: "테스트 결과는 계열이 아니라 '가장 닮은 철학자' 한 사람. 선택지 5개, 성향 100점." },
  { date: "2026-12-02", text: "홈: 카테고리 팝업 + 카드 넘기기, 전체보기·철학자 보기, 햄버거 메뉴. 질문 상세는 팝업." },
  { date: "2026-12-02", text: "철학자 초상은 저작권이 끝난 그림을 연필 소묘로. 시각 방향은 Claude에 위임(무채색 + 파랑 하나)." },
  { date: "2026-12-02", text: "카뮈는 국내 저작권 확인 전까지 제외." },
  { date: "2026-11-30", text: "호스팅 Cloudflare Pages, 공감 수 D1, 공감 문구 '나랑 비슷해 / 나랑 달라'. 테마는 기기 설정 + 선택." },
];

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

  const testCount = c.test.questions.length;
  // 테스트 시작 화면(src/components/test/TestIntro.tsx의 minutesFor)과 같은 셈: 문항당 12초.
  const testMinutes = Math.max(1, Math.round((testCount * 12) / 60));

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
        <AdminDashboard cards={cardNames} questions={Object.fromEntries(titles)} />
      </Section>

      <Section id="kit" title="지인 검증 키트">
        <p>
          <strong>기간</strong>: 1차 {VERIFY_PERIOD.from} ~ {VERIFY_PERIOD.to}. 끝나면 위 &lsquo;의견·공감&rsquo;의 기간 버튼(&lsquo;
          {VERIFY_PERIOD.label}&rsquo;)으로 그 기간의 테스트 완주·결과 공유·이미지 저장·질문별 열람 합계를 기록 양식 옆에 둔다.
        </p>
        <p>
          <strong>목적</strong>: 이 서비스의 차별점인 &lsquo;설명 가능성&rsquo;(결과와 카드마다 왜 그런지 보이는 것)이 실제로 전달되는지,
          결과 철학자가 정말 나와 닮았다고 느끼는지, 그리고 처음 쓰는 사람이 어디서 막히는지 확인한다.
        </p>
        <p>
          <strong>대상·방법</strong>: 2030 지인 5~10명, 1명당 20분 안팎. 본인 휴대폰으로 사이트를 열게 하고, 옆에서 지켜보며
          &ldquo;생각나는 걸 말하면서 해 달라&rdquo;고 부탁한다. 진행자는 도와주거나 설명하지 않는다(막히면 막힌 곳을 기록).
        </p>
        <h3 className="pt-2 font-semibold">과제 (순서대로)</h3>
        <ol className="list-decimal space-y-1 pl-5">
          <li>홈에서 끌리는 질문 하나를 골라, 그 안의 철학자 카드 두 장을 읽는다.</li>
          <li>그중 한 카드에서 &lsquo;자세히&rsquo;를 눌러 근거(인용 수준, 원문)를 열어 본다. — 스스로 여는지 본다.</li>
          <li>
            &lsquo;나와 닮은 철학자 찾기&rsquo; 테스트를 끝까지 한다({testCount}문항, 시작 화면 안내 약 {testMinutes}분).
          </li>
          <li>
            결과 첫 화면(결론 카드)에서 &ldquo;왜 이 사람이 나왔는지&rdquo;를 찾아본다. — &lsquo;왜 이 결과?&rsquo;를 스스로 여는지 본다.
          </li>
          <li>결과를 친구에게 보낸다고 생각하고 결론 카드의 [이미지 저장] 또는 [결과 공유]를 눌러 본다.</li>
          <li className="text-muted">
            (시간이 남으면) 같은 휴대폰으로 테스트를 한 번 더 해서, 결과 아래 &lsquo;지난 결과와 비교&rsquo; 줄을 읽게 한다. 기록은 그
            휴대폰에만 남고 &lsquo;지난 결과 지우기&rsquo;로 지울 수 있다고 끝나고 알려 준다.
          </li>
        </ol>
        <h3 className="pt-2 font-semibold">진행자가 관찰할 것</h3>
        <ul className="list-disc space-y-1 pl-5">
          <li>첫 화면에서 무엇을 먼저 눌렀나 · 카드를 옆으로 넘길 수 있다는 걸 알아챘나</li>
          <li>&lsquo;자세히&rsquo;·&lsquo;왜?&rsquo;를 시키지 않아도 눌렀나 · 누르고 나서 읽었나, 바로 닫았나</li>
          <li>테스트 중 오래 머문 문항, 고르기 어려워한 문항, 중간에 그만두려 했나</li>
          <li>
            결론 카드(첫 화면)만 보고 끝냈나, 아래 &lsquo;○○이 당신에게&rsquo;·&lsquo;다른 철학자와 비교&rsquo; 카드도 눌렀나
          </li>
          <li>&lsquo;흔들리는 지점&rsquo; 줄이 나왔다면 읽고 어떻게 반응했나(맞다·아니다·그냥 지나침). 안 나오는 사람도 있다</li>
          <li>공유 줄에서 [이미지 저장]과 [결과 공유] 중 무엇을 골랐나, 바로 찾았나</li>
          <li>다른 참가자의 결과 링크를 받아 연 경우 &lsquo;나도 테스트 해 보기&rsquo;를 눌렀나</li>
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
            결론 카드의 특징 줄(&lsquo;흔들리는 지점&rsquo;이 나왔다면 그 줄도)이 요즘 내 상태와 맞았어요? 어디가 맞고 어디가 아니었어요?{" "}
            <span className="text-xs text-muted">(내 상태 알아차림)</span>
          </li>
          <li>
            1~5점으로: ① 결과가 나와 닮았다고 느낀 정도 ② 결과를 공유하고 싶은 정도 ③ 다시 쓰고 싶은 정도
          </li>
        </ol>
      </Section>

      <Section id="record" title="기록 양식">
        <p className="text-sm text-muted">참가자 1명당 한 줄. 인쇄하거나 표 계산 앱으로 옮겨 쓴다.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[64rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                {RECORD_COLUMNS.map((h) => (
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
                  {Array.from({ length: RECORD_COLUMNS.length - 1 }, (_, j) => (
                    <td key={j} className="px-2" />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="criteria" title="계속 여부 기준 (확정 2026-12-04)">
        <p className="text-sm text-muted">사용자 확정(2026-12-04). 검증 결과를 보고 기준을 바꾸지 않는다. 점수는 질문지 {SCORE_Q}번(1~5점) 평균. 하루 합계 숫자는 참고값이고 기준이 아니다.</p>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>설명 가능성</strong>: 절반 이상이 결과 이유를 자기 말로 설명하면 통과. 못 하면 결과 화면의 근거 배치를 먼저 고친다.</li>
          <li><strong>인용 수준</strong>: 절반 이상이 &lsquo;실제 말 / 해석&rsquo;을 구분하면 통과. 못 하면 라벨을 더 눈에 띄게.</li>
          <li><strong>닮음</strong>: &lsquo;결과 철학자가 나와 닮았다고 느낀 정도&rsquo;(질문지 {SCORE_Q}번 ①) 평균 3.5점 이상이면 통과. 미만이면 결과 설명(&lsquo;왜 이 결과?&rsquo;)과 테스트 문항부터 본다.</li>
          <li><strong>공유 의향</strong>: 평균 3.5점 이상(질문지 {SCORE_Q}번 ②)이면 공개 준비로, 미만이면 결과 화면과 공유 이미지부터 손본다.</li>
          <li><strong>막힘</strong>: 같은 곳에서 3명 이상 막히면 그 화면을 최우선으로 고친다.</li>
        </ul>
      </Section>

      <Section id="decisions" title="결정 기록">
        <p className="text-sm text-muted">누가: 사용자 = 사용자가 직접 정함, 메인 = 자율 진행 중 메인 담당이 원칙(CLAUDE.md·docs)에 따라 정함(사용자가 바꿀 수 있음).</p>
        <ul className="space-y-2.5 text-sm">
          {DECISIONS.map(({ date, text, who, why }) => (
            <li key={date + text} className="flex gap-3">
              <span className="shrink-0 tabular-nums text-muted">{date}</span>
              <span>
                {who && (
                  <span className="mr-1.5 whitespace-nowrap rounded-full border border-line px-1.5 text-xs text-muted">{who}</span>
                )}
                {text}
                {why && <span className="block text-xs leading-relaxed text-muted">이유: {why}</span>}
              </span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
