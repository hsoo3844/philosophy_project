"use client";

import { useEffect, useId, useRef, useState } from "react";
import { quickEndingPath, quickShareText, quickStoryImagePath } from "@/lib/quick/share";
import { tryWebShare } from "@/lib/share/web-share";
import { SITE_NAME } from "@/lib/site";

/**
 * 이지선다 결말 [공유](사용자 12/14). 주소는 결말 공유 페이지(결말 id만, 답·닉네임 없음).
 * 휴대폰(손가락 입력)은 공유 창, 그 밖·공유가 막히면 `문장 주소`를 클립보드에 복사하고 버튼 글자를 '복사됨'으로.
 * 공유 창을 그냥 닫으면 아무것도 하지 않는다(결과 화면 ShareButtons와 같은 규칙). 기록·이벤트 없음(이지선다는 아직 초안).
 *
 * 인스타 스토리 이미지(사용자 12/16): 휴대폰에서 파일 공유가 되면(navigator.canShare({files})) 결말 스토리 이미지
 * (`/og/quick-story/<결말 id>.jpg`, 미리 그린 1080×1920)를 파일로 문장·주소와 함께 보낸다. 안 되면 예전처럼 주소만.
 * 공유 창은 누른 직후에 열어야 해서(Safari는 기다리면 막음) 휴대폰이면 화면이 뜰 때 이미지를 미리 받아 둔다. 버튼은 그대로 하나.
 */

/** 결말 스토리 이미지를 받아 File로. 못 받으면 null(주소만 공유). */
async function storyFile(endingId: string): Promise<File | null> {
  try {
    const r = await fetch(quickStoryImagePath(endingId));
    if (!r.ok) return null;
    return new File([await r.blob()], `${endingId}.jpg`, { type: "image/jpeg" });
  } catch {
    return null;
  }
}

const coarse = () => window.matchMedia("(pointer: coarse)").matches;
export function QuickShareButton({ endingId, title, className = "" }: { endingId: string; title: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const fallbackId = useId();
  const file = useRef<Promise<File | null> | null>(null);

  // 휴대폰이고 파일 공유 기능이 있으면 이미지를 미리 받아 둔다(결말 화면이 뜰 때 한 번).
  useEffect(() => {
    file.current = coarse() && typeof navigator.canShare === "function" ? storyFile(endingId) : null;
  }, [endingId]);

  async function share() {
    const text = quickShareText(title);
    const url = `${window.location.origin}${quickEndingPath(endingId)}`;
    setFailed(null);
    if (coarse() && navigator.share) {
      const f = file.current ? await file.current : null;
      if (f && navigator.canShare?.({ files: [f] })) {
        const r = await tryWebShare(() => navigator.share({ title: SITE_NAME, text, url, files: [f] }));
        if (r !== "unavailable") return;
      }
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
