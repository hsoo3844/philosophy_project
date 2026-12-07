"use client";

import Link from "next/link";
import { useEffect } from "react";
import { setStage } from "@/lib/verify/session";

/** 안내 화면의 시작 버튼. 이 화면을 열면 참여 표시를 남겨 다른 화면에서 돌아오는 띠가 보인다. */
export function VerifyActions() {
  useEffect(() => setStage("start"), []);
  return (
    <div className="mt-6 space-y-3">
      <Link href="/" className="btn-primary sm:w-full">
        시작하기: 질문 고르러 가기 →
      </Link>
      <p className="text-center">
        <Link href="/verify/survey/" className="btn-quiet">
          <span className="btn-quiet-face">
            다 해 봤어요, 설문 하기
            <span aria-hidden className="btn-quiet-mark">
              ›
            </span>
          </span>
        </Link>
      </p>
    </div>
  );
}
