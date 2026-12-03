import type { Metadata } from "next";
import { DEFAULT_OG, pageMeta } from "@/lib/seo/meta";
import Link from "next/link";
import { Avatar } from "@/components/avatar/Avatar";
import { getContent, publishedCards } from "@/lib/content/data";

export const metadata: Metadata = pageMeta({
  title: "철학자",
  description: `철학자 ${getContent().philosophers.length}명을 사상 계열 ${getContent().schools.length}개로 묶었습니다. 사람마다 어떤 질문에 답했는지, 남긴 생각을 출처와 함께 봅니다.`,
  path: "/philosophers/",
  ...DEFAULT_OG,
});

/** 철학자 목록: 사상 계열별로. 카드가 있는 사람은 장 수를 함께 보여준다. */
export default function PhilosophersPage() {
  const content = getContent();
  const cards = publishedCards(content);
  const byId = new Map(content.philosophers.map((p) => [p.id, p]));

  return (
    <div>
      <h1 className="text-3xl font-semibold">철학자</h1>
      <p className="mt-3 leading-relaxed text-muted">
        {content.philosophers.length}명을 가장 가까운 사상 계열로 묶었습니다. 성향 테스트 결과는 이 가운데 내 답과 가장
        닮은 사람으로 나옵니다.
      </p>
      {content.schools.map((s) => (
        <section key={s.id} aria-labelledby={`school-${s.id}`} className="mt-10">
          <h2 id={`school-${s.id}`} className="font-semibold">
            {s.name} <span className="text-sm font-normal text-muted">· {s.summary}</span>
          </h2>
          <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-surface">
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
