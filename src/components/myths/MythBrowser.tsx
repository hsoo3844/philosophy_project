"use client";

import { RouteDialogFrame, plainClick, useRouteDialog } from "@/components/modal/RouteDialog";
import { mythHref } from "@/lib/content/myth-labels";
import type { Myth } from "@/lib/content/myths";
import { MythDetail, VerdictChip, type MythLink } from "./MythDetail";

export type MythItem = { myth: Myth; who: string; links: MythLink[] };

/**
 * '그 말, 진짜?' 목록. 항목을 누르면 페이지를 옮기지 않고 팝업으로 연다(사용자 12/7 "따로 탭 만들어서 진행(모달도 ㄱㅊ)").
 * 홈 질문 팝업(QuestionModal)과 같은 방식:
 * - 주소는 /myths/<id>/로 바꿔 둔다. 복사해 공유하면 받은 사람은 그 항목 페이지가 열린다.
 * - 뒤로 가기·Esc·바깥 누르기·닫기 버튼으로 닫힌다. 포커스 가두기는 <dialog>가 한다.
 * - Ctrl/⌘/가운데 클릭은 그대로 새 탭으로.
 * 항목이 10개 안팎이고 글이 짧아 내용은 페이지에 함께 싣는다(따로 받지 않음).
 */
export function MythBrowser({ items }: { items: MythItem[] }) {
  // 공통 팝업(RouteDialog): 뒤로 가기·Esc·바깥 누르기로 닫힘, 스크롤 잠금, 팝업 안 링크로 갔다가 뒤로 오면 다시 열림(12/7).
  const dialog = useRouteDialog<string>("myth");

  const open = (id: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!plainClick(e)) return;
    e.preventDefault();
    dialog.show(id, mythHref(id));
  };

  const current = items.find((x) => x.myth.id === dialog.item);

  return (
    <>
      <ul className="mt-6 divide-y divide-line rounded-2xl border border-line bg-surface shadow-sm">
        {items.map(({ myth, who }) => (
          <li key={myth.id}>
            <a href={mythHref(myth.id)} onClick={open(myth.id)} className="block px-4 py-3.5 hover:bg-accent-soft">
              <span className="block font-semibold leading-snug">&ldquo;{myth.claim}&rdquo;</span>
              <span className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                <span>{who}의 말로 도는 문장</span>
                <span className="sr-only">· 판정:</span>
                <VerdictChip verdict={myth.verdict} short />
              </span>
            </a>
          </li>
        ))}
      </ul>
      <RouteDialogFrame
        dialog={dialog}
        href={current ? mythHref(current.myth.id) : "/myths/"}
        labelledBy={current ? `myth-${current.myth.id}-title` : undefined}
      >
        {current && <MythDetail myth={current.myth} who={current.who} links={current.links} as="h2" />}
      </RouteDialogFrame>
    </>
  );
}
