import { ExplainPanel } from "./ExplainPanel";
import { WhyButton } from "./WhyButton";

/** 카드 목록 위 정렬 기준 문구. 공감 데이터로 정렬하게 되면 문구도 함께 바꾼다. */
export function SortNote({ id = "sort-why" }: { id?: string }) {
  return (
    <div>
      <p className="text-xs text-muted">
        카드 순서는 공감 수와 상관없어요.{" "}
        <WhyButton panelId={id} kind="sort" inline>
          왜 이 순서?
        </WhyButton>
      </p>
      <ExplainPanel id={id}>
        칸 하나가 &lsquo;어디서 갈리나&rsquo;의 관점 하나예요. 칸 안의 순서는 편집하며 정한 것일 뿐, 더 옳거나 인기 있다는
        뜻이 아니에요. 공감을 많이 받은 카드를 위로 올리면 한쪽 관점만 눈에 띄어 비교가 어려워져요.
      </ExplainPanel>
    </div>
  );
}
