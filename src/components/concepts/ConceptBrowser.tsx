"use client";

import { RouteDialogFrame, plainClick, useRouteDialog } from "@/components/modal/RouteDialog";
import { type ConceptEntry, conceptHref } from "@/lib/concepts/entry";
import { ConceptDetail } from "./ConceptDetail";

/**
 * 개념 사전 목록(사용자 12/7 "추가 컨텐츠는 숨겨놓지 말고 추가 탭을 만들어"). 항목을 누르면 '그 말, 진짜?'와 같은 방식의 팝업:
 * 주소는 /concepts/<id>/로 바뀌고(복사해 공유하면 단독 페이지), 뒤로 가기·Esc·바깥 누르기로 닫힌다.
 * 팝업 안 카드 링크로 갔다가 뒤로 오면 팝업이 다시 열린다(RouteDialog). 항목이 20개 안팎이라 내용은 페이지에 함께 싣는다.
 */
export function ConceptBrowser({ entries }: { entries: ConceptEntry[] }) {
  const dialog = useRouteDialog<string>("concept");
  const current = entries.find((e) => e.id === dialog.item);

  return (
    <>
      <ul className="mt-6 divide-y divide-line rounded-2xl border border-line bg-surface shadow-sm">
        {entries.map((e) => (
          <li key={e.id}>
            <a
              href={conceptHref(e.id)}
              onClick={(ev) => {
                if (!plainClick(ev)) return;
                ev.preventDefault();
                dialog.show(e.id, conceptHref(e.id));
              }}
              className="block px-4 py-3.5 hover:bg-accent-soft"
            >
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-semibold leading-snug">{e.term}</span>
                <span lang={e.original.lang} className="text-xs text-muted">
                  {e.original.text}
                </span>
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-muted">{e.definition}</span>
              <span className="mt-1 block text-xs text-muted">
                {e.who} · 카드 {e.cards.length}장
              </span>
            </a>
          </li>
        ))}
      </ul>
      <RouteDialogFrame dialog={dialog} href={current ? conceptHref(current.id) : "/concepts/"} labelledBy={current ? `concept-${current.id}-title` : undefined}>
        {current && <ConceptDetail entry={current} as="h2" />}
      </RouteDialogFrame>
    </>
  );
}
