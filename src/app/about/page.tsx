import type { Metadata } from "next";
import { DEFAULT_OG, pageMeta } from "@/lib/seo/meta";
import Link from "next/link";
import portraits from "../../../content/portraits.json";
import { getContent } from "@/lib/content/data";
import { INSTAGRAM } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "소개",
  description: "카드를 만드는 방식(AI 초안, 운영자 검수), 원어에서 직접 옮기는 번역 원칙, 출처·인용 수준 표기, 초상 이미지 출처를 설명합니다.",
  path: "/about/",
  ...DEFAULT_OG,
});

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-semibold">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed">{children}</div>
    </section>
  );
}

export default function AboutPage() {
  const names = new Map(getContent().philosophers.map((p) => [p.id, p.name]));
  return (
    <div className="max-w-prose">
      <h1 className="text-3xl font-semibold">소개</h1>
      <p className="mt-4 leading-relaxed">
        일, 관계, 불안에 대한 질문 하나를 두고 철학자들이 어디서 갈리는지 나란히 보는 개인 프로젝트입니다. 이름 &lsquo;갈림길&rsquo;은 같은 질문에서 생각이 갈라지는 그 지점을 보여준다는 뜻입니다. 정답을 고르는
        곳이 아니라, 내 생각이 어느 쪽에 가까운지와 그 이유를 확인하는 곳입니다.
      </p>

      <Section title="카드는 이렇게 만듭니다">
        <p>
          카드 초안과 번역은 AI가 원어에서 직접 만듭니다. 운영자가 읽고 승인한 카드만 사이트에 올라가고, 카드마다 승인한
          날짜가 기록됩니다. 다만 운영자는 철학 전공자가 아니고, 모든 원문을 한 문장씩 대조하지는 못했습니다. 그래서 카드마다
          원문과 책·위치를 함께 적어 누구나 직접 확인할 수 있게 했고, 틀린 곳은 &lsquo;의견 보내기&rsquo;로 알려 주시면
          고칩니다. 고친 내역은{" "}
          <Link href="/corrections/" className="underline underline-offset-4">
            정정 기록
          </Link>
          에 모두 공개합니다.
        </p>
        <p>
          카드 맨 위 문장에는 <strong>직접 인용</strong>, <strong>의역</strong>, <strong>해석</strong> 중 하나가 붙습니다.
          철학자가 실제로 한 말인지, 우리가 풀어 쓴 말인지 구분하기 위해서입니다. 카드마다 &lsquo;이 요약이 놓친
          것&rsquo;을 적어 짧은 요약의 한계를 밝힙니다.
        </p>
      </Section>

      <Section title="번역과 출처">
        <p>
          시중 번역본의 문장을 그대로 옮기지 않습니다. 저작권이 끝난 원전은 원어에서 직접 옮기고, 원문과 책·위치를 함께
          보여줍니다.
        </p>
        <p>저작권이 있는 저작물(프롬 등)은 한 문장 이내로만 인용하고 출처를 밝힙니다.</p>
      </Section>

      <Section title="성향 테스트">
        <p>
          고른 답마다 가까운 &lsquo;생각의 결&rsquo;(생각하는 방식 7가지)에 점수를 주고, 그 비율이 철학자들의 성향과 얼마나 닮았는지 견줘 가장 닮은
          사람을 보여줍니다. 결과 화면에서 나와 그 사람의 비율을 나란히 볼 수 있고, &ldquo;왜?&rdquo;를 누르면 어떤 답이 몇
          점을 줬는지 그대로 볼 수 있습니다. 몇 개의 질문으로 한 사람의 생각을 단정할 수는 없으니, 대화의
          출발점으로만 봐 주세요.
        </p>
      </Section>

      <Section title="철학자 초상">
        <p>
          초상은 저작권이 끝난 그림·조각·사진, 또는 촬영자가 권리를 포기한(CC0·퍼블릭 도메인) 사진(위키미디어 공용)을
          연필 소묘처럼 바꾼 것입니다. 권리가 확실하지 않거나 본인 초상이 아닌 원본만 있는 철학자는 실루엣으로 둡니다.
          원본과 퍼블릭 도메인 근거는 아래와 같습니다.
        </p>
        <details className="group text-sm">
          <summary className="btn-quiet">
            <span className="btn-quiet-face">
              이미지 출처 {Object.keys(portraits).length}건 보기
              <span aria-hidden className="btn-quiet-mark text-[0.625rem] group-open:hidden">
                ▼
              </span>
              <span aria-hidden className="btn-quiet-mark hidden text-[0.625rem] group-open:inline">
                ▲
              </span>
            </span>
          </summary>
          <ul className="mt-2 space-y-1 text-xs leading-relaxed text-muted">
            {Object.entries(portraits as Record<string, { file: string; artist: string; license: string; basis: string; source: string }>).map(
              ([id, v]) => (
                <li key={id} className="py-1.5">
                  {names.get(id)}: {v.artist || "작자 미상"}, <a href={v.source} className="underline underline-offset-2">{v.file}</a> ({v.license} · {v.basis})
                </li>
              ),
            )}
          </ul>
        </details>
      </Section>

      <Section title="개인정보">
        <p>
          회원가입이 없고 실명·연락처를 받지 않습니다. 테스트를 시작할 때 받는 닉네임과 고른 답은 서버로 보내지 않고, 결과
          링크 주소에만 담깁니다. 링크를 공유하면 받은 사람도 같은 닉네임과 답을 볼 수 있습니다.
        </p>
        <p>
          카드의 &lsquo;나랑 비슷해 / 나랑 달라&rsquo; 버튼은 카드별 누른 횟수만 저장합니다. 누가 눌렀는지는 저장하지
          않고, 같은 브라우저에서 두 번 누르지 않도록 그 브라우저에만 표시를 남깁니다.
        </p>
        <p>
          &lsquo;의견 보내기&rsquo;는 적은 글, 고른 화면, 받은 시각만 저장하고 1년 뒤 지웁니다. 이름·이메일·IP 주소는
          저장하지 않습니다. 공감 수·하루 합계 부풀리기와 의견 도배를 막으려고, 공감·의견·하루 합계를 보낼 때 인터넷 연결을 그날만 쓰는 비밀값과
          섞은 값(가명값)으로 바꿔 횟수를 세고, 그날이 지나면 비밀값과 함께 지웁니다.
        </p>
        <p>
          어떤 화면이 많이 읽히는지 보려고 Google Analytics를 씁니다. 쿠키로 방문 횟수와 본 화면, 테스트를 끝냈는지 같은
          이용 기록을 모으며, 이름·연락처나 테스트 답의 내용은 보내지 않습니다. 자세한 내용은{" "}
          <Link href="/privacy/" className="underline underline-offset-4">
            개인정보처리방침
          </Link>
          에 있습니다.
        </p>
      </Section>

      <Section title="소식">
        <p>
          새 질문과 카드 소식은{" "}
          <a href={INSTAGRAM.url} target="_blank" rel="noopener" className="inline-flex min-h-6 items-center underline underline-offset-4">
            인스타그램 {INSTAGRAM.handle}
            <span className="sr-only"> (새 탭에서 열림)</span>
          </a>
          에 올립니다.
        </p>
      </Section>
    </div>
  );
}
