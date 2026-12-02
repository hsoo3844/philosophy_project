import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "소개",
  description: "이 사이트가 카드를 만드는 방식, 번역·출처 원칙, 개인정보 처리",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-semibold">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed">{children}</div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <div className="max-w-prose">
      <h1 className="text-3xl font-semibold">소개</h1>
      <p className="mt-4 leading-relaxed">
        일, 관계, 불안에 대한 질문 하나를 두고 철학자들이 어디서 갈리는지 나란히 보는 개인 프로젝트입니다. 이름 &lsquo;갈림길&rsquo;은 같은 질문에서 생각이 갈라지는 그 지점을 보여준다는 뜻입니다. 정답을 고르는
        곳이 아니라, 내 생각이 어느 쪽에 가까운지와 그 이유를 확인하는 곳입니다.
      </p>

      <Section title="카드는 이렇게 만듭니다">
        <p>
          카드 초안은 AI가 쓰고, 사람이 원문과 대조해 검수합니다. 검수를 통과한 카드만 사이트에 올라갑니다. 카드마다
          검수한 날짜가 기록됩니다.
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
          고른 답마다 가까운 사상 계열에 점수를 주고, 그 비율이 철학자들의 성향과 얼마나 닮았는지 견줘 가장 닮은
          사람을 보여줍니다. 결과 화면에서 나와 그 사람의 비율을 나란히 볼 수 있고, &ldquo;왜?&rdquo;를 누르면 어떤 답이 몇
          점을 줬는지 그대로 볼 수 있습니다. 몇 개의 질문으로 한 사람의 생각을 단정할 수는 없으니, 대화의
          출발점으로만 봐 주세요.
        </p>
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
          어떤 화면이 많이 읽히는지 보려고 Google Analytics를 씁니다. 쿠키로 방문 횟수와 본 화면, 테스트를 끝냈는지 같은
          이용 기록을 모으며, 이름·연락처나 테스트 답의 내용은 보내지 않습니다. 자세한 내용은{" "}
          <Link href="/privacy/" className="underline underline-offset-4">
            개인정보처리방침
          </Link>
          에 있습니다.
        </p>
      </Section>
    </div>
  );
}
