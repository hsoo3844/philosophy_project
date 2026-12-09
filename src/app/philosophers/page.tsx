import type { Metadata } from "next";
import { DEFAULT_OG, pageMeta } from "@/lib/seo/meta";
import Link from "next/link";
import { Avatar } from "@/components/avatar/Avatar";
import { getContent, publishedCards, resultCandidates } from "@/lib/content/data";

export const metadata: Metadata = pageMeta({
  title: "철학자",
  description: `철학자 ${getContent().philosophers.length}명을 생각하는 방식이 닮은 사람끼리 '생각의 결' ${getContent().schools.length}가지로 묶었습니다. 사람마다 어떤 질문에 답했는지, 남긴 생각을 출처와 함께 봅니다.`,
  path: "/philosophers/",
  ...DEFAULT_OG,
});

/** 철학자 목록: 생각의 결마다. 카드가 있는 사람은 장 수를 함께 보여준다. */
export default function PhilosophersPage() {
  const content = getContent();
  const cards = publishedCards(content);
  const byId = new Map(content.philosophers.map((p) => [p.id, p]));
  // 결과 후보는 공개 카드가 있는 사람만(resultCandidates). 명단 수와 다르면 그 이유를 한 줄 덧붙인다(감사 3차).
  const candidates = resultCandidates(content).length;

  return (
    <div>
      <h1 className="text-3xl font-semibold">철학자</h1>
      <p className="mt-3 leading-relaxed text-muted">
        {content.philosophers.length}명을 생각하는 방식이 가장 가까운 &lsquo;생각의 결&rsquo;로 묶었습니다. 학파 이름이 아니라서, 같은 결에
        있다고 같은 학파라는 뜻은 아닙니다. 성향 테스트 결과는{" "}
        {candidates === content.philosophers.length
          ? "이 가운데 내 답과 가장 닮은 사람으로 나옵니다."
          : `카드가 공개된 ${candidates}명 가운데 내 답과 가장 닮은 사람으로 나옵니다.`}{" "}
        이름을 누르면 그 사람의 생각과 근거, 원문 출처가 달린 카드를 볼 수 있어요.
      </p>
      {/* 명단을 줄여(people/active.ts) 사람이 없는 결은 목록에서 뺀다 */}
      {content.schools.filter((s) => s.philosophers.length > 0).map((s) => (
        // data-school: 결 이름 글자·점과 초상 고리를 결 색으로(정체성 표시, 2026-12-03 시각 보강)
        <section key={s.id} aria-labelledby={`school-${s.id}`} data-school={s.id} className="mt-10">
          <h2 id={`school-${s.id}`} className="text-lg font-bold">
            <span className="inline-flex items-center gap-1.5 text-sc">
              <span aria-hidden className="size-2 rounded-full bg-sc" />
              {s.name}
            </span>{" "}
            <span className="text-sm font-normal text-muted">· {s.summary}</span>
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">뿌리: {s.roots}</p>
          <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface shadow-sm">
            {s.philosophers.map((pid) => {
              const p = byId.get(pid)!;
              const n = cards.filter((c) => c.philosopher === pid).length;
              return (
                <li key={pid}>
                  <Link href={`/philosophers/${pid}/`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-accent-soft">
                    <span className="flex items-center gap-3">
                      <Avatar id={p.id} name={p.name} size={36} />
                      {p.name} <span className="text-xs text-muted">· {p.years}</span>
                    </span>
                    {n > 0 && <span className="shrink-0 text-xs text-muted tabular-nums">카드 {n}장</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
