import { ExplainPanel } from "./ExplainPanel";
import { WhyButton } from "./WhyButton";

/** 카드 목록 위 정렬 기준 문구. 공감 데이터로 정렬하게 되면 문구도 함께 바꾼다. */
export function SortNote({ id = "sort-why" }: { id?: string }) {
  return (
    <div>
      <p className="text-xs text-muted">
        관점마다 철학자를 나란히 놓았습니다. 공감 수로 순서를 바꾸지 않습니다.{" "}
        <WhyButton panelId={id} kind="sort">
          왜 이 순서?
        </WhyButton>
      </p>
      <ExplainPanel id={id}>
        칸은 &lsquo;어디서 갈리나&rsquo;에서 갈린 관점 하나에 하나씩입니다. 칸 안의 순서는 편집하면서 정한 순서일 뿐,
        어느 철학자가 더 옳거나 인기 있다는 뜻이 아닙니다. 많이 공감받은 카드를 위로 올리면 한쪽 관점만 눈에 띄어
        비교가 어려워지므로, 공감 수는 순서에 쓰지 않습니다.
      </ExplainPanel>
    </div>
  );
}
