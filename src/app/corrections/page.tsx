import type { Metadata } from "next";
import Link from "next/link";
import { getContent } from "@/lib/content/data";
import { correctionMeta } from "@/lib/content/corrections";
import { correctionTarget, loadCorrections, visibleCorrections } from "@/lib/content/corrections-data";
import { DEFAULT_OG, pageMeta } from "@/lib/seo/meta";

export const metadata: Metadata = pageMeta({
  title: "정정 기록",
  description: "공개한 카드와 철학자 페이지의 원문·번역·출처를 고친 내역을 날짜순으로 모두 공개합니다",
  path: "/corrections/",
  ...DEFAULT_OG,
});

/**
 * 정정 기록: content/corrections.json 가운데 대상이 공개된 것만, 최신순.
 * 원문·출처가 이 사이트의 차별점이라 고친 내역을 숨기지 않는다(백로그 CNT-3).
 */
export default function CorrectionsPage() {
  const content = getContent();
  const list = visibleCorrections(content, loadCorrections());
  return (
    <div className="max-w-prose">
      <h1 className="text-3xl font-semibold">정정 기록</h1>
      <p className="mt-4 leading-relaxed">
        공개한 카드와 철학자 페이지에서 틀린 곳을 찾아 고친 내역입니다. 원문을 원전과 다시 대조하거나 독자 제보를 받아 고치면,
        무엇을 왜 고쳤는지 여기에 남깁니다.
      </p>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        틀린 원문·번역·출처를 보셨다면{" "}
        <Link href="/feedback/?from=%2Fcorrections%2F" className="inline-flex min-h-6 items-center underline underline-offset-4 hover:text-ink">
          의견 보내기
        </Link>
        로 알려 주세요. 확인해서 고치고 이곳에 적습니다(보낸 분의 정보는 적지 않습니다).
      </p>

      {list.length === 0 ? (
        <p className="mt-8 text-sm text-muted">아직 고친 내역이 없습니다.</p>
      ) : (
        <ol className="mt-8 space-y-4">
          {list.map((x, i) => {
            const target = correctionTarget(content, x);
            return (
              <li key={i} className="rounded-xl border border-line bg-surface p-4">
                <p className="text-xs text-muted">
                  <time dateTime={x.date} className="tabular-nums">
                    {x.date.replaceAll("-", ".")}
                  </time>{" "}
                  · {correctionMeta(x)}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed">{x.summary}</p>
                <Link href={target.href} className="btn-quiet mt-1 -mb-2.5">
                  <span className="btn-quiet-face">
                    {target.label}
                    <span aria-hidden className="btn-quiet-mark">
                      ›
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
