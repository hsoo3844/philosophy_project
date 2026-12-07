"use client";

import { RouteDialogFrame, plainClick, useRouteDialog } from "@/components/modal/RouteDialog";
import { TrackQuestionView } from "@/components/TrackView";
import { LazyQuestionDetail, loadQuestion } from "./LazyQuestionDetail";

type Props = {
  questionId: string;
  /** 팝업 대신 열 페이지(/q/[id]/). 새 탭·자바스크립트 없음·링크 복사는 이 주소로. */
  href: string;
  /** 홈의 질문 카드(누르는 곳). */
  trigger: React.ReactNode;
  triggerClassName: string;
  /** 질문 제목. 내용을 받는 동안 팝업 제목으로 먼저 보인다. */
  title: string;
  /** 홈 카드 넘기기의 로빙 tabindex(지금 카드만 0, 나머지 -1). 없으면 기본. */
  tabIndex?: number;
  /** 뒤로 가기로 돌아왔을 때 다시 열 팝업을 가리키는 이름(같은 화면에 같은 질문 팝업이 둘이면 구분). 기본 "q:<질문 id>". */
  restoreKey?: string;
};

/**
 * 홈에서 질문 카드를 누르면 페이지를 옮기지 않고 상세를 팝업으로 연다(사용자 요청 2026-12-02).
 * - 주소는 /q/[id]/로 바꿔 둔다: 그대로 복사해 공유하면 받은 사람은 쟁점 페이지가 열린다.
 * - 뒤로 가기·Esc·바깥 누르기·닫기 버튼으로 닫힌다. 포커스 가두기는 <dialog>가 한다(공통 동작은 RouteDialog).
 * - Ctrl/⌘/가운데 클릭은 그대로 새 탭으로.
 * - 내용은 열 때 질문별 JSON으로 받아 그린다(홈 HTML·DOM을 줄이려고, 외부 감사 2026-12-03). 닫으면 내용을 내린다.
 *   카드에 마우스를 올리거나 누르기 시작하면 미리 받아 두어 대개 바로 열린다.
 */
export function QuestionModal({ questionId, href, trigger, triggerClassName, title, tabIndex, restoreKey }: Props) {
  const dialog = useRouteDialog<true>(restoreKey ?? `q:${questionId}`);

  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!plainClick(e)) return;
    e.preventDefault();
    dialog.show(true, href);
  };

  return (
    <>
      <a
        href={href}
        onClick={onClick}
        onPointerEnter={(e) => e.pointerType === "mouse" && void loadQuestion(questionId).catch(() => {})}
        onPointerDown={() => void loadQuestion(questionId).catch(() => {})}
        className={triggerClassName}
        tabIndex={tabIndex}
      >
        {trigger}
      </a>
      <RouteDialogFrame dialog={dialog} href={href} labelledBy={`q-${questionId}-title`}>
        {dialog.item && (
          <>
            <TrackQuestionView question={questionId} />
            <LazyQuestionDetail questionId={questionId} title={title} href={href} />
          </>
        )}
      </RouteDialogFrame>
    </>
  );
}
