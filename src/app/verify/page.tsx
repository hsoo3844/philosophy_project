import type { Metadata } from "next";
import Link from "next/link";
import { VerifyActions } from "@/components/verify/VerifyActions";
import { getContent } from "@/lib/content/data";
import { minutesFor } from "@/components/test/minutes";

export const metadata: Metadata = {
  title: "써 보고 알려 주세요",
  description: "링크를 받은 분이 혼자 써 보고 짧은 설문을 남기는 화면",
  robots: { index: false, follow: false },
};

/**
 * 지인 검증 참여 안내(사용자 요청 2026-12-04: 링크를 보내 혼자 휴대폰에서 끝까지).
 * 검색 제외, 메뉴·꼬리말·사이트맵에 없음. 링크를 받은 사람만 들어온다.
 */
export default function VerifyPage() {
  const total = getContent().test.questions.length;
  const steps: [string, string][] = [
    ["질문 카드 읽기", "끌리는 질문 하나를 골라 철학자 카드 두 장."],
    ["테스트", `나와 닮은 철학자 찾기, ${total}문항 약 ${minutesFor(total)}분.`],
    ["결과 둘러보기", "왜 그 사람인지 찾아보고, 친구에게 보낸다 치고 저장·공유도."],
    ["설문", "5분 안. 화면 아래 버튼으로 언제든 넘어가요."],
  ];
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-semibold leading-snug">써 보고 알려 주세요</h1>
      <p className="mt-2 leading-relaxed text-muted">설명 없이 혼자 써 봐 주세요. 막히면 막힌 것도 답이에요.</p>
      <ol className="mt-5 space-y-3">
        {steps.map(([title, body], i) => (
          <li key={title} className="flex gap-3">
            <span aria-hidden className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line text-sm tabular-nums">
              {i + 1}
            </span>
            <span className="leading-relaxed">
              <strong className="font-semibold">{title}</strong>
              <span className="block text-sm text-muted">{body}</span>
            </span>
          </li>
        ))}
      </ol>
      <VerifyActions />
      <p className="mt-4 text-xs leading-relaxed text-muted">
        설문 답과 보낸 시각만 저장해요. 이름·이메일·IP 주소, 테스트에서 고른 답과 닉네임은 저장하지 않아요.{" "}
        <Link href="/privacy/" className="underline underline-offset-4 hover:text-ink">
          개인정보처리방침
        </Link>
      </p>
    </div>
  );
}
