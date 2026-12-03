import Link from "next/link";
import { josa } from "@/lib/ko/josa";

/**
 * 결과 → 홈 주소. 홈이 해시를 읽어 '{그 철학자}가 답한 질문 n개' 띠를 보여 준다.
 * 해시라 서버·통계로 가지 않고 저장도 안 한다.
 */
export const homeHref = (personId: string) => `/#me=${personId}`;

/**
 * 결과 화면의 '다음 행동'(사용자 요청 2026-12-03: 홈으로 가는 버튼이 잘 보이게 + 짧은 안내 문구).
 * 홈은 테스트를 마친 사람이 들어와 탐색하는 곳이라(design.md), 결과에서 와닿은 철학자를 출발점으로 다른 철학자의 생각까지
 * 넓혀 보게 한다. 결과 화면의 주요 버튼(채움)은 이것 하나, 공유는 보조(회색 테두리).
 */
export function HomeCta({ personId, name, children }: { personId: string; name: string; children?: React.ReactNode }) {
  return (
    <section aria-labelledby="home-cta-title" className="rounded-2xl border border-line bg-surface p-5">
      <h2 id="home-cta-title" className="font-semibold">
        다른 철학자들의 생각도 궁금하다면
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        {josa(name, "이")} 답한 질문부터, 같은 고민에 철학자들이 어디서 갈리는지 나란히 볼 수 있어요.
      </p>
      <Link href={homeHref(personId)} className="btn-primary mt-4">
        질문 카드 둘러보기 →
      </Link>
      {/* 공유(보조 버튼)는 같은 '다음 행동' 묶음 안에 */}
      {children && <div className="mt-5 border-t border-line pt-5">{children}</div>}
    </section>
  );
}
