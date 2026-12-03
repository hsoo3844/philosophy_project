"use client";

import Link from "next/link";
import { useState } from "react";
import { portraitPath } from "@/components/avatar/Avatar";
import { track } from "@/lib/analytics/events";
import { josa } from "@/lib/ko/josa";
import { buildShareSvg, svgToPng } from "@/lib/share/image";
import { tryWebShare } from "@/lib/share/web-share";

type Props = {
  /** 이 결과를 다시 열 수 있는 링크(짧은 형식). */
  resultUrl: string;
  personName: string;
  nickname: string | null;
  school: string;
  /** 공유 이미지(9:16)에 넣을 내용. */
  personId: string;
  image: { persona: string; styleLine: string; meta: string; idea: string; because: string | null };
};

type Kind = "result" | "test";

/**
 * 공유 버튼 둘(사용자 요청 2026-12-02): 내 결과를 보여주는 '결과 공유'와, 친구가 직접 해 보는 '테스트 공유'.
 * 모양은 채움 1(결과 공유) + 회색 테두리 2(테스트 공유·이미지 저장)로 무게를 나눈다(디자인 리뷰 12/3).
 * 붙여 넣었을 때 무슨 링크인지 알 수 있게 한 줄 소개를 앞에 붙인다.
 * 휴대폰(손가락 입력)에서는 공유 창을 띄우고, 그 밖에는 클립보드에 복사한다.
 */
export function ShareButtons({ resultUrl, personName, personId, nickname, school, image }: Props) {
  const [done, setDone] = useState<Kind | "image" | null>(null);
  const [busy, setBusy] = useState(false);
  // 복사가 막힌 경우(권한·오래된 브라우저): 링크를 보여 주고 직접 복사하게 한다.
  const [copyFailed, setCopyFailed] = useState<{ text: string; url: string } | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  /** 9:16 결과 이미지. 휴대폰은 공유 창(인스타 스토리 등), 그 밖에는 PNG 내려받기. */
  async function saveImage() {
    setBusy(true);
    setImageFailed(false);
    try {
      const defs = document.getElementById("pencil-dark")?.closest("svg")?.outerHTML ?? "";
      // 초상(없으면 연필 실루엣) 파일을 data URL로 넣는다(이미지로 바꿀 때 바깥 경로를 못 읽으므로).
      const portrait = await (await fetch(portraitPath(personId))).blob();
      const data = await new Promise<string>((ok) => {
        const fr = new FileReader();
        fr.onload = () => ok(String(fr.result));
        fr.readAsDataURL(portrait);
      });
      const avatarSvg = `<svg viewBox="0 0 120 120"><image href="${data}" width="120" height="120" preserveAspectRatio="xMidYMid slice"/></svg>`;
      const svg = buildShareSvg({
        me: nickname ? `${nickname}님` : "나",
        personName,
        siteHost: window.location.host,
        avatarSvg,
        defsSvg: defs,
        ...image,
      });
      const blob = await svgToPng(svg);
      const file = new File([blob], `galimgil-${personName}.png`, { type: "image/png" });
      const touch = window.matchMedia("(pointer: coarse)").matches;
      if (touch && navigator.canShare?.({ files: [file] })) {
        const r = await tryWebShare(() => navigator.share({ files: [file] }));
        if (r === "shared") track("share", { method: "image", target: "result", school });
        // 공유 창을 그냥 닫았으면 끝(내려받기로 넘어가지 않는다). 공유가 막혔을 때만 내려받기.
        if (r !== "unavailable") return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      URL.revokeObjectURL(a.href);
      track("share", { method: "image", target: "result", school });
      setDone("image");
    } catch {
      setImageFailed(true);
    } finally {
      setBusy(false);
    }
  }

  function message(kind: Kind) {
    if (kind === "result") {
      const who = nickname ? `${nickname}님과` : "나와";
      return { text: `${who} 가장 닮은 철학자는 ${josa(personName, "이래")}요. 결과 보기 →`, url: resultUrl };
    }
    return { text: "나와 닮은 철학자는 누구일까? 25문항 사유 성향 테스트 →", url: `${window.location.origin}/test/` };
  }

  async function share(kind: Kind) {
    const { text, url } = message(kind);
    const touch = window.matchMedia("(pointer: coarse)").matches;
    setCopyFailed(null);
    if (touch && navigator.share) {
      const r = await tryWebShare(() => navigator.share({ text, url }));
      if (r === "shared") track("share", { method: "web_share", target: kind, school });
      // 공유 창을 그냥 닫았으면 아무것도 하지 않는다(외부 감사 2026-12-03: 몰래 복사되던 문제). 막혔을 때만 복사로.
      if (r !== "unavailable") return;
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
    } catch {
      setDone(null);
      setCopyFailed({ text, url });
      return;
    }
    track("share", { method: "link_copy", target: kind, school });
    setDone(kind);
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => share("result")}
          className="rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-surface"
        >
          {done === "result" ? "복사했어요" : "결과 공유"}
        </button>
        <button
          type="button"
          onClick={() => share("test")}
          className="rounded-lg border border-line bg-surface px-4 py-3 text-sm font-semibold hover:border-accent"
        >
          {done === "test" ? "복사했어요" : "테스트 공유"}
        </button>
      </div>
      <button
        type="button"
        onClick={saveImage}
        disabled={busy}
        className="mt-3 w-full rounded-lg border border-line bg-surface px-4 py-3 text-sm font-semibold hover:border-accent disabled:opacity-50"
      >
        {busy ? "이미지를 만드는 중…" : done === "image" ? "이미지를 저장했어요" : "결과 이미지 저장(스토리용)"}
      </button>
      {copyFailed && (
        <div role="alert" className="mt-3 rounded-lg border border-draft bg-draft-soft p-3 text-sm">
          <p className="text-ink">복사하지 못했어요. 아래 링크를 길게 눌러(또는 선택해) 직접 복사해 주세요.</p>
          <label className="sr-only" htmlFor="share-fallback">
            공유할 링크
          </label>
          <input
            id="share-fallback"
            readOnly
            value={`${copyFailed.text} ${copyFailed.url}`}
            onFocus={(e) => e.currentTarget.select()}
            className="mt-2 w-full rounded border border-line bg-surface px-2 py-1.5 text-xs text-ink"
          />
        </div>
      )}
      {imageFailed && (
        <p role="alert" className="mt-2 text-sm text-draft">
          이미지를 만들지 못했어요. 잠시 뒤 다시 눌러 주세요.
        </p>
      )}
      <p className="mt-2 text-xs leading-relaxed text-muted">
        결과 공유는 내 결과를, 테스트 공유는 친구가 직접 해 볼 수 있는 링크를 보내요. 이미지는 인스타 스토리 크기(9:16)예요.
      </p>
      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        <Link href="/test/" className="text-sm text-muted underline underline-offset-4 hover:text-ink">
          테스트 다시 하기
        </Link>
        {/* 홈이 해시를 읽어 '그 철학자가 답한 질문' 띠를 보여 준다(해시라 서버·통계로 안 감, 저장 안 함) */}
        <Link href={`/#me=${personId}`} className="text-sm text-muted underline underline-offset-4 hover:text-ink">
          홈으로
        </Link>
      </p>
      <p role="status" className="sr-only">
        {done === "result" ? "결과 링크를 복사했어요" : done === "test" ? "테스트 링크를 복사했어요" : ""}
      </p>
    </div>
  );
}
