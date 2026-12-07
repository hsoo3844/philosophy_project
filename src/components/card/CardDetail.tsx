import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { LimitsNote } from "@/components/explain/LimitsNote";
import { quoteTypeMeaning } from "@/components/explain/QuoteTypeLabel";
import { WhyButton } from "@/components/explain/WhyButton";
import Link from "next/link";
import type { CardCorrection } from "@/lib/content/corrections";
import { correctionMeta } from "@/lib/content/corrections-label";
import type { ConceptView } from "@/lib/concepts/marks";
import type { Axis, Card } from "@/lib/content/schema";
import { ConceptScope, ConceptText } from "./Concepts";
import { langName } from "@/lib/lang";
import { SITE_NAME } from "@/lib/site";

/** 공개 카드의 '원문 한 장' 이미지(npm run card-images가 public/card/에 미리 그림). 초안은 이미지가 없다. */
export const cardImagePath = (id: string) => `/card/${id}.jpg`;

export { langName };

const COPYRIGHT_NOTES: Record<Card["copyright"], string> = {
  expired: "저작권이 끝난 원전입니다. 번역본을 옮기지 않고 원어에서 직접 옮겼습니다.",
  protected: "저작권이 있는 저작물이라 한 문장 이내로만 인용했습니다.",
  check: "저작권 보호 기간을 확인하고 있습니다.",
};

/** 카드 상세: 왜 이 관점인지, 배경, 풀이, 원문 발췌와 위치, 이 요약이 놓친 것. */
export function CardDetail({
  card,
  axis,
  corrections = [],
  concepts = [],
}: {
  card: Card;
  axis: Axis;
  corrections?: CardCorrection[];
  /** 이 카드 본문에서 누를 수 있는 개념 풀이(카드마다 최대 2개, src/lib/concepts). */
  concepts?: ConceptView[];
}) {
  const axisPanel = `${card.id}-axis`;
  const correctionPanel = `${card.id}-corrections`;
  const excerptPanel = `${card.id}-excerpt`;
  return (
    <ConceptScope cardId={card.id} concepts={concepts}>
    <div className="space-y-5">
      <div>
        <WhyButton panelId={axisPanel} kind="axis" card={card.id}>
          왜 &lsquo;{axis.name}&rsquo; 쪽에 놓였나?
        </WhyButton>
        <ExplainPanel id={axisPanel}>{card.axisReason}</ExplainPanel>
      </div>

      <section>
        <h4 className="text-xs font-semibold text-muted">어떤 사람이었나</h4>
        <p className="mt-1 text-sm leading-relaxed">
          <ConceptText text={card.background} field="background" concepts={concepts} />
        </p>
      </section>

      <section>
        <h4 className="text-xs font-semibold text-muted">무슨 말인가</h4>
        <p className="mt-1 leading-relaxed">
          <ConceptText text={card.explanation} field="explanation" concepts={concepts} />
        </p>
      </section>

      <section>
        <h4 className="text-xs font-semibold text-muted">원문</h4>
        <figure className="mt-2">
          <blockquote className="border-l-2 border-line pl-3 leading-relaxed">{card.excerpt.ko}</blockquote>
          <figcaption className="mt-2 text-xs text-muted">
            {card.source.book}, {card.source.location}
          </figcaption>
        </figure>
        <div className="mt-2">
          <WhyButton panelId={excerptPanel} kind="excerpt" card={card.id}>
            원어로 보기 · 누구의 말인가?
          </WhyButton>
          <ExplainPanel id={excerptPanel}>
            {/* 표면의 인용 수준 라벨(직접 인용·의역·해석)이 무슨 뜻인지: 원문 바로 옆에서 굵은 한 줄과 견줘 보게 */}
            <p className="mb-2">{quoteTypeMeaning(card.quoteType)}.</p>
            <p lang={card.excerpt.lang} className="text-base">
              {card.excerpt.original}
            </p>
            <p className="mt-2 text-xs text-muted">
              {langName(card.excerpt.lang)} 원문. {COPYRIGHT_NOTES[card.copyright]}
            </p>
          </ExplainPanel>
        </div>
      </section>

      <LimitsNote>
        <ConceptText text={card.limits} field="limits" concepts={concepts} />
      </LimitsNote>

      {corrections.length > 0 && (
        // 이 카드를 고친 내역. 기본 접힘, 다른 "왜?"와 함께 한 번에 하나만 열린다.
        <div>
          <WhyButton panelId={correctionPanel} kind="correction" card={card.id}>
            {`고친 기록 ${corrections.length}건`}
          </WhyButton>
          <ExplainPanel id={correctionPanel}>
            <ul className="space-y-2">
              {corrections.map((x, i) => (
                <li key={i}>
                  <span className="text-xs text-muted">
                    <time dateTime={x.date}>{x.date.replaceAll("-", ".")}</time> · {correctionMeta(x)}
                  </span>
                  <br />
                  {x.summary}
                </li>
              ))}
            </ul>
            <Link href="/corrections/" className="btn-quiet mt-1 -mb-2.5">
              <span className="btn-quiet-face">
                모든 정정 기록
                <span aria-hidden className="btn-quiet-mark">
                  ›
                </span>
              </span>
            </Link>
          </ExplainPanel>
        </div>
      )}

      {card.status === "approved" && (
        // 굵은 한 줄·인용 수준·원문·출처·놓친 것이 한 장에 함께 저장된다. 이미지 직접 링크라 모바일은 길게 눌러 저장도 된다.
        <a
          href={cardImagePath(card.id)}
          download={`${SITE_NAME}-${card.id}.jpg`}
          className="btn-quiet -my-2.5"
        >
          <span className="btn-quiet-face">이미지로 저장</span>
        </a>
      )}
    </div>
    </ConceptScope>
  );
}
