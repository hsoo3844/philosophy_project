"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { RouteDialogFrame, plainClick, useRouteDialog } from "@/components/modal/RouteDialog";
import { PhilosopherBody } from "@/components/philosopher/PhilosopherBody";
import { LazyQuestionDetail, loadQuestion } from "@/components/question/LazyQuestionDetail";
import { TrackQuestionView } from "@/components/TrackView";
import type { PhilosopherPayload } from "@/lib/content/philosopher-payload";
import { philosopherPayloadUrl } from "@/lib/content/philosopher-url";
import type { School } from "@/lib/content/schema";

/**
 * 결과 화면의 카드·질문·철학자 링크는 페이지를 옮기지 않고 팝업으로 연다(12/7 사용자 결정 ①).
 * - 카드·질문 → 홈과 같은 질문 팝업(그 카드를 펼친 채로). 주소는 /q/<질문>/#<카드>.
 * - 철학자('더 알아보기'·비교 카드·실천 카드) → 철학자 팝업(철학자 페이지와 같은 본문). 주소는 /philosophers/<id>/.
 * - 새로 시작하는 버튼(질문 카드 둘러보기·테스트 다시·의견·나도 테스트)은 그대로 이동.
 * - 팝업 안에서 또 팝업을 열지 않는다: 팝업 안의 링크는 일반 페이지 이동(팝업은 결과 화면과 함께 내려가고 스크롤 잠금도 풀린다).
 * 팝업은 종류마다 하나만 두고(같은 철학자를 여는 링크가 여럿이어도 겹치지 않게) 여는 링크가 내용을 정한다.
 */
export type ModalTarget =
  | { kind: "question"; question: string; card?: string }
  | { kind: "philosopher"; id: string; name: string; section?: string };

type Opened = { target: ModalTarget; href: string };
type Ctx = { open: (target: ModalTarget) => void };
const ModalContext = createContext<Ctx | null>(null);

export const targetHref = (t: ModalTarget) =>
  t.kind === "question" ? `/q/${t.question}/${t.card ? `#${t.card}` : ""}` : `/philosophers/${t.id}/${t.section ? `#${t.section}` : ""}`;

// 한 번 받은 철학자는 이 탭 동안 다시 받지 않는다. 실패하면 지워서 다시 시도할 수 있게.
const people = new Map<string, Promise<PhilosopherPayload>>();
export function loadPhilosopher(id: string): Promise<PhilosopherPayload> {
  let p = people.get(id);
  if (!p) {
    p = fetch(philosopherPayloadUrl(id)).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<PhilosopherPayload>;
    });
    p.catch(() => people.delete(id));
    people.set(id, p);
  }
  return p;
}

const prefetch = (t: ModalTarget) => void (t.kind === "question" ? loadQuestion(t.question) : loadPhilosopher(t.id)).catch(() => {});

export function ResultModals({ schools, questionTitles, children }: { schools: School[]; questionTitles: Record<string, string>; children: React.ReactNode }) {
  // 이름을 주면 팝업 안 링크로 옮겨 갔다가 뒤로 와도 팝업이 다시 열린다(RouteDialog).
  const q = useRouteDialog<Opened>("result:q");
  const p = useRouteDialog<Opened>("result:p");
  const { show: showQ } = q;
  const { show: showP } = p;
  const open = useCallback(
    (target: ModalTarget) => {
      const href = targetHref(target);
      (target.kind === "question" ? showQ : showP)({ target, href }, href);
    },
    [showQ, showP],
  );
  const value = useMemo(() => ({ open }), [open]);
  const qt = q.item?.target.kind === "question" ? q.item.target : null;
  const pt = p.item?.target.kind === "philosopher" ? p.item.target : null;

  return (
    <ModalContext.Provider value={value}>
      {children}
      <RouteDialogFrame dialog={q} href={q.item?.href ?? "/"} labelledBy={qt ? `q-${qt.question}-title` : undefined}>
        {qt && (
          <>
            <TrackQuestionView question={qt.question} />
            <LazyQuestionDetail questionId={qt.question} title={questionTitles[qt.question] ?? ""} href={q.item!.href} />
            {qt.card && <ScrollTo dialog={q.ref} id={qt.card} />}
          </>
        )}
      </RouteDialogFrame>
      <RouteDialogFrame dialog={p} href={p.item?.href ?? "/"} labelledBy={pt ? `p-${pt.id}-title` : undefined}>
        {pt && (
          <>
            <LazyPhilosopher id={pt.id} name={pt.name} schools={schools} href={p.item!.href} />
            {pt.section && <ScrollTo dialog={p.ref} id={pt.section} />}
          </>
        )}
      </RouteDialogFrame>
    </ModalContext.Provider>
  );
}

/** 내용을 받아 그린 뒤 팝업 안에서 그 요소(펼친 카드·'오늘 해 볼 것')로 스크롤한다. 맨 위 띠에 가리지 않게 띠 높이만큼 덜 내려간다. */
function ScrollTo({ dialog, id }: { dialog: React.RefObject<HTMLDialogElement | null>; id: string }) {
  useEffect(() => {
    const box = dialog.current;
    if (!box) return;
    const go = () => {
      const el = box.querySelector(`[id="${CSS.escape(id)}"]`);
      if (!el) return false;
      const band = box.firstElementChild?.getBoundingClientRect().height ?? 0;
      box.scrollBy({ top: el.getBoundingClientRect().top - box.getBoundingClientRect().top - band - 8 });
      return true;
    };
    if (go()) return;
    const mo = new MutationObserver(() => go() && mo.disconnect());
    mo.observe(box, { childList: true, subtree: true });
    const stop = window.setTimeout(() => mo.disconnect(), 10_000);
    return () => {
      mo.disconnect();
      window.clearTimeout(stop);
    };
  }, [dialog, id]);
  return null;
}

type State = { id: string; data: PhilosopherPayload } | { id: string; error: true } | null;

/** 철학자 팝업 내용: 열 때 /data/p/<id>.json을 받아 철학자 페이지와 같은 PhilosopherBody로. 받는 동안에도 이름(팝업 제목)은 보인다. */
function LazyPhilosopher({ id, name, schools, href }: { id: string; name: string; schools: School[]; href: string }) {
  const [state, setState] = useState<State>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    loadPhilosopher(id).then(
      (data) => alive && setState({ id, data }),
      () => alive && setState({ id, error: true }),
    );
    return () => {
      alive = false;
    };
  }, [id, attempt]);
  const current = state?.id === id ? state : null;
  if (current && "data" in current) return <PhilosopherBody data={current.data} schools={schools} inModal />;
  return (
    <>
      <h2 id={`p-${id}-title`} className="text-3xl font-bold tracking-tight">
        {name}
      </h2>
      {current && "error" in current ? (
        <p role="alert" className="mt-5 text-sm leading-relaxed text-draft">
          내용을 불러오지 못했어요.{" "}
          <button
            type="button"
            onClick={() => {
              setState(null);
              setAttempt((n) => n + 1);
            }}
            className="underline underline-offset-4"
          >
            다시 시도
          </button>{" "}
          ·{" "}
          <a href={href} className="underline underline-offset-4">
            페이지로 열기
          </a>
        </p>
      ) : (
        <div role="status" className="mt-5 space-y-3" aria-label="불러오는 중">
          <div className="h-24 animate-pulse rounded-3xl bg-line motion-reduce:animate-none" />
          <div className="h-40 animate-pulse rounded-xl border border-line bg-surface motion-reduce:animate-none" />
        </div>
      )}
    </>
  );
}

/**
 * 결과 화면에서 팝업을 여는 링크. 요소는 링크 그대로(새 탭·주소 복사·자바스크립트 없음은 그 페이지로).
 * ResultModals 밖에서는(팝업 안 등) 평범한 링크로 이동한다.
 */
export function ModalLink({ to, className, children, ...rest }: { to: ModalTarget; className?: string; children: React.ReactNode } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "onClick">) {
  const ctx = useContext(ModalContext);
  return (
    <a
      {...rest}
      href={targetHref(to)}
      className={className}
      onPointerEnter={(e) => e.pointerType === "mouse" && prefetch(to)}
      onPointerDown={() => prefetch(to)}
      onClick={(e) => {
        if (!ctx || !plainClick(e)) return;
        e.preventDefault();
        ctx.open(to);
      }}
    >
      {children}
    </a>
  );
}
