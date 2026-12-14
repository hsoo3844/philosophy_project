"use client";

import { useId, useState } from "react";
import { quickEndingPath, quickShareText } from "@/lib/quick/share";
import { tryWebShare } from "@/lib/share/web-share";
import { SITE_NAME } from "@/lib/site";

/**
 * 이지선다 결말 [공유](사용자 12/14). 주소는 결말 공유 페이지(결말 id만, 답·닉네임 없음).
 * 휴대폰(손가락 입력)은 공유 창, 그 밖·공유가 막히면 `문장 주소`를 클립보드에 복사하고 버튼 글자를 '복사됨'으로.
 * 공유 창을 그냥 닫으면 아무것도 하지 않는다(결과 화면 ShareButtons와 같은 규칙). 기록·이벤트 없음(이지선다는 아직 초안).
 */
export function QuickShareButton({ endingId, title, className = "" }: { endingId: string; title: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const fallbackId = useId();

  async function share() {
    const text = quickShareText(title);
    const url = `${window.location.origin}${quickEndingPath(endingId)}`;
    setFailed(null);
    if (window.matchMedia("(pointer: coarse)").matches && navigator.share) {
      const r = await tryWebShare(() => navigator.share({ title: SITE_NAME, text, url }));
      if (r !== "unavailable") return;
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
    } catch {
      setCopied(false);
      setFailed(`${text} ${url}`);
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={share} data-quick-share>
        {copied ? "복사됨" : "공유"}
      </button>
      <p role="status" className="sr-only">
        {copied ? "링크를 복사했습니다" : ""}
      </p>
      {failed && (
        <div role="alert" className="col-span-2 basis-full rounded-lg border border-draft bg-draft-soft p-3 text-sm">
          <label className="text-ink" htmlFor={fallbackId}>
            복사하지 못했습니다. 아래 링크를 길게 눌러 복사해 주세요.
          </label>
          <input
            id={fallbackId}
            readOnly
            value={failed}
            onFocus={(e) => e.currentTarget.select()}
            className="mt-2 w-full rounded border border-line bg-surface px-2 py-1.5 text-xs text-ink"
          />
        </div>
      )}
    </>
  );
}
