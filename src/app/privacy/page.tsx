import type { Metadata } from "next";
import { DEFAULT_OG, pageMeta } from "@/lib/seo/meta";
import { CONTACT_EMAIL, PRIVACY_EFFECTIVE_DATE } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "개인정보처리방침",
  description: "이 사이트가 처리하는 정보와 그 이유, 거부하는 방법",
  path: "/privacy/",
  ...DEFAULT_OG,
});

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-semibold">
        {n}. {title}
      </h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

/**
 * 개인정보처리방침. Claude 초안 → 운영자 확인(할 일 탭 '정책·고지').
 * 수집 항목이 바뀌면(광고, 새 분석 도구 등) 이 페이지와 소개 페이지를 함께 고친다.
 */
export default function PrivacyPage() {
  return (
    <div className="max-w-prose">
      <h1 className="text-3xl font-semibold">개인정보처리방침</h1>
      <p className="mt-4 text-sm leading-relaxed text-muted">
        이 사이트는 개인이 운영하는 비영리 프로젝트입니다. 회원가입이 없고, 이름·연락처·이메일처럼 누군지 알 수 있는
        정보를 받지 않습니다. 아래는 사이트를 쓰는 동안 처리되는 정보와 그 이유입니다.
      </p>

      <Section n={1} title="처리하는 정보와 목적">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>이용 통계(Google Analytics 4)</strong>: 본 화면, 누른 버튼(카드 펼치기, &ldquo;왜?&rdquo; 설명 열기,
            테스트 시작·완료, 공유, 공감), 들어온 경로, 기기·브라우저 종류, 대략적인 지역(시·도 수준). 어떤 화면이
            도움이 되는지 보고 콘텐츠를 고치기 위해 씁니다. 테스트에서 고른 답과 닉네임은 주소의 &lsquo;#&rsquo; 뒤와 이
            기기(sessionStorage)에만 담겨 서버나 통계로 보내지 않습니다.
          </li>
          <li>
            <strong>공감 수</strong>: 카드별로 &lsquo;나랑 비슷해 / 나랑 달라&rsquo;를 누른 합계만 저장합니다. 누가
            눌렀는지는 저장하지 않습니다. 같은 브라우저에서 두 번 세지 않도록 그 브라우저 안(localStorage)에만 표시를
            남깁니다.
          </li>
          <li>
            <strong>지난 테스트 결과(이 기기에만)</strong>: 테스트를 다시 하면 지난번과 비교해 보여 주려고, 결과 요약(닮은
            철학자, 생각의 결 비율, 날짜, 같은 결과인지 알아보는 짧은 값)을 최근 10개까지 이 브라우저 안(localStorage)에만
            남깁니다. 고른 답과 닉네임은 남기지 않고 서버로 보내지 않습니다. 결과 화면의 &lsquo;지난 결과 지우기&rsquo;나
            브라우저의 사이트 데이터 삭제로 바로 지울 수 있습니다.
          </li>
          <li>
            <strong>남용 방지 기록</strong>: 한 사람이 공감 수·하루 합계 숫자를 부풀리거나 의견·설문을 대량으로 보내지 못하도록,
            공감·의견·하루 합계·지인 검증 설문·머문 시간 기록을 보낼 때만 인터넷 연결(IPv4 주소, IPv6는 회선 단위인 앞부분 56비트·48비트)을 그날 무작위로 만든 비밀값과 섞은
            값(해시)으로 바꾸고, 그 값과 그날 보낸 횟수만 저장합니다. IP 주소 자체와 어느 카드에 무엇을 눌렀는지는 이 기록에
            남지 않습니다. 이 값은 가명정보입니다: 비밀값이 같은 데이터베이스에 있어, 그날 안에는 운영자가 가능한 IP 주소를
            모두 넣어 보는 방식으로 되찾을 수 있습니다. 날이 바뀌어 비밀값을 지우면 운영자도 되찾을 수 없습니다. 이 값으로
            한 연결에서 같은 카드의 공감은 하루 50번, 모든 카드의 공감은 하루 500번, 의견과 지인 검증 설문은 각각 하루 10건까지 받습니다. 하루 합계는
            한 연결에서 항목마다 하루 30번, 질문 열람은 모두 합쳐 하루 200번까지 셉니다. 머문 시간 기록은 한 연결에서 하루 60번까지 받습니다. 이와
            별도로 날짜별 통과·거부 횟수와 짧은 시간에 공감이 몰린 카드를 숫자로만 집계합니다(누구인지와 무관).
          </li>
          <li>
            <strong>의견 보내기</strong>: &lsquo;의견 보내기&rsquo;에 적은 의견 글, 고른 화면(예: 테스트 결과 화면의 주소
            경로), 받은 시각만 저장합니다. 사이트를 고치는 데 참고하기 위해 씁니다. 이름·이메일을 받지 않고, 보낸 사람의 IP
            주소·쿠키·브라우저 정보도 저장하지 않습니다(보낸 횟수를 세는 위의 남용 방지 기록은 의견과 따로 두고, 서로
            잇지 않습니다). 테스트 결과 주소의 &lsquo;#&rsquo; 뒤(고른 답과 닉네임)는 화면
            경로에 담기지 않습니다. 의견 글에 스스로 개인정보를 적지 않도록 부탁드립니다.
          </li>
          <li>
            <strong>지인 검증 설문</strong>: 링크를 받아 써 본 분이 설문을 보내면 설문 답(점수, 고른 항목, 직접 적은 글)과 받은
            시각만 저장합니다. 서비스를 계속할지와 고칠 곳을 정하는 데 씁니다. 이름·이메일을 받지 않고, IP 주소·쿠키·브라우저
            정보와 테스트에서 고른 답·닉네임·결과 주소는 저장하지 않습니다. 참여 중이라는 표시와 쓰던 설문 답은 이 브라우저
            안(sessionStorage)에만 두고, 설문을 보내거나 탭을 닫으면 사라집니다. 설문 글에 개인정보를 적지 않도록
            부탁드립니다.
          </li>
          <li>
            <strong>하루 합계 숫자</strong>: 테스트를 끝낸 횟수, 결과를 공유한 횟수, 결과 이미지를 저장한 횟수, 질문별로 질문을 연
            횟수(질문 열람 수, 홈 질문 순서에 씀)를 한국 날짜별 합계 숫자로만 셉니다. 사이트가 실제로 쓰이는지 보려는 것이고, 누가 눌렀는지·어떤 결과인지·닉네임은 보내지도
            저장하지도 않습니다. 한 사람이 숫자를 부풀리지 못하도록 위의 남용 방지 기록을 함께 씁니다.
          </li>
          <li>
            <strong>머문 시간 기록</strong>: 화면마다 머문 시간, 결과 화면을 어디까지 내려 봤는지(네 구간), 테스트 문항마다 답하는
            데 걸린 시간과 답을 바꾼 횟수, 테스트 전체에 걸린 시간을 날짜(한국 날짜, 시각 없음)와 함께 저장합니다. 어떤 화면이
            읽히는지, 어느 문항이 오래 걸리거나 헷갈리는지 보고 콘텐츠를 고치기 위해 씁니다. 탭이 화면에 보이는 동안만 재고, 30분이
            넘으면 30분으로 기록합니다. 테스트 한 번의 기록끼리 묶으려고 테스트를 시작할 때마다 새로 만드는 무작위 번호를 함께
            남깁니다. 이 번호는 다른 테스트·기기·결과와 잇지 않습니다. 어느 문항인지(문항 번호)만 담고, 고른 답·닉네임·결과·IP
            주소·브라우저 정보는 보내지도 저장하지도 않습니다. 한 사람이 기록을 대량으로 보내지 못하도록 위의 남용 방지 기록을 함께
            씁니다.
          </li>
          <li>
            <strong>방문 통계(Cloudflare Web Analytics)</strong>: 본 화면 주소, 들어온 경로, 기기·브라우저 종류, 나라 수준의
            지역, 화면이 뜨는 속도. 쿠키나 기기 저장소를 쓰지 않고 방문자를 구분하는 식별자도 만들지 않습니다. 어떤 화면이
            읽히는지와 느린 곳을 찾으려고 씁니다.
          </li>
          <li>
            <strong>접속 기록</strong>: 사이트를 전송하는 Cloudflare가 보안과 장애 대응을 위해 IP 주소 등 접속 기록을
            처리합니다. 운영자는 이 기록을 따로 모으거나 보관하지 않습니다.
          </li>
        </ul>
      </Section>

      <Section n={2} title="보유 기간">
        <p>
          Google Analytics의 이용자 단위 데이터 보존 기간은 2개월로 설정합니다. 그 뒤에는 화면별 조회 수처럼 개인을 알 수
          없는 합계만 남습니다. 공감 수는 카드별 합계라 사이트를 운영하는 동안 보관합니다. 의견과 지인 검증 설문 답은 받은 날부터 1년 동안 보관하고, 그 뒤에는 자동으로 지웁니다. 머문 시간 기록은 기록한 날부터 90일 동안 보관하고, 그 뒤에는 자동으로 지웁니다. 남용 방지 기록(해시·횟수)과 그날의 비밀값은 그날(한국 시간 자정)까지만 쓰고, 날이 바뀐 뒤 처음 공감·의견·하루 합계·설문·시간 기록을 받을
          때 함께 지웁니다. 날짜별 횟수 집계는 14일 뒤 지웁니다. 하루 합계 숫자는 누구와도 이어지지 않는 날짜별 숫자라 사이트를 운영하는 동안 보관합니다. 방문 통계는 Cloudflare가 정한 기간 동안 합계로만 보관합니다.
        </p>
      </Section>

      <Section n={3} title="제3자 제공">
        <p>처리한 정보를 다른 곳에 팔거나 제공하지 않습니다.</p>
      </Section>

      <Section n={4} title="처리 위탁과 국외 이전">
        <p>사이트 운영에 아래 서비스를 씁니다. 두 회사 모두 미국에 있어, 정보가 국외로 전송됩니다.</p>
        <div className="overflow-x-auto">
          <table className="mt-2 w-full text-left text-xs">
            <thead className="text-muted">
              <tr>
                <th className="py-1 pr-3 font-normal">받는 곳</th>
                <th className="py-1 pr-3 font-normal">맡기는 일</th>
                <th className="py-1 pr-3 font-normal">전송되는 정보</th>
                <th className="py-1 font-normal">시기·방법</th>
              </tr>
            </thead>
            <tbody className="align-top">
              <tr className="border-t border-line">
                <td className="py-2 pr-3">Google LLC(미국)</td>
                <td className="py-2 pr-3">이용 통계 분석</td>
                <td className="py-2 pr-3">1번의 이용 통계 항목, 쿠키 식별자</td>
                <td className="py-2">사이트를 쓸 때 인터넷으로 전송</td>
              </tr>
              <tr className="border-t border-line">
                <td className="py-2 pr-3">Cloudflare, Inc.(미국)</td>
                <td className="py-2 pr-3">사이트 호스팅, 공감 수·의견·설문 답·하루 합계·머문 시간 기록 저장, 방문 통계</td>
                <td className="py-2 pr-3">접속 기록, 공감 합계, 의견(글·화면·받은 시각), 지인 검증 설문 답과 받은 시각, 하루 합계 숫자, 머문 시간 기록, 남용 방지 기록(하루 동안의 해시·횟수), 날짜별 횟수 집계, 1번의 방문 통계 항목</td>
                <td className="py-2">사이트를 쓸 때 인터넷으로 전송</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>이용 통계 전송을 원하지 않으면 아래 6번의 방법으로 거부할 수 있고, 거부해도 사이트를 그대로 쓸 수 있습니다.</p>
      </Section>

      <Section n={5} title="파기">
        <p>보유 기간이 지나면 Google Analytics가 자동으로 지웁니다. 1년이 지난 의견과 설문 답, 90일이 지난 머문 시간 기록, 남용 방지 기록과 비밀값, 14일이 지난 날짜별 횟수 집계는 날이 바뀐 뒤 처음 공감·의견·하루 합계·설문·시간 기록을 받을 때 데이터베이스에서 지웁니다. 사이트 운영을 끝내면 공감 수·의견·설문 답·하루 합계·머문 시간 기록 데이터베이스를 삭제합니다.</p>
      </Section>

      <Section n={6} title="쿠키와 거부 방법">
        <p>
          Google Analytics는 재방문을 구분하려고 쿠키(_ga 등)를 씁니다. 브라우저 설정에서 쿠키를 막거나, Google이
          제공하는 &lsquo;Google Analytics 차단 브라우저 부가기능&rsquo;을 설치하면 통계에서 빠집니다. 방문 통계(Cloudflare
          Web Analytics), 하루 합계 숫자, 머문 시간 기록은 쿠키를 쓰지 않습니다.
        </p>
      </Section>

      <Section n={7} title="이용자의 권리">
        <p>
          운영자는 누군지 알 수 있는 정보를 보관하지 않아, 특정인의 기록을 골라 열람·삭제하기 어렵습니다. 보낸 의견이나 설문 답을 지우고 싶다면 보낸 날짜와 내용을 알려 주시면 찾아서 지웁니다. 궁금한 점이나
          요청은 아래 연락처로 보내 주시면 확인해 답하겠습니다.
        </p>
      </Section>

      <Section n={8} title="개인정보 보호 책임자와 연락처">
        <p>
          책임자: 사이트 운영자(개인)
          <br />
          연락처: {CONTACT_EMAIL ? <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">{CONTACT_EMAIL}</a> : "공개 전에 적습니다"}
        </p>
      </Section>

      <Section n={9} title="시행일과 변경">
        <p>
          이 방침은 {PRIVACY_EFFECTIVE_DATE}부터 적용합니다. 처리하는 정보가 바뀌면(예: 광고를 붙이는 경우) 바뀌기 전에 이
          페이지에 먼저 알립니다.
        </p>
      </Section>
    </div>
  );
}
