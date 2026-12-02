import type { Metadata } from "next";
import { FeedbackForm } from "@/components/feedback/FeedbackForm";

export const metadata: Metadata = {
  title: "의견 보내기",
  description: "불편한 점, 틀린 내용, 바라는 점을 짧게 남겨 주세요",
  robots: { index: false },
};

/** 의견 보내기(2026-12-03). 글 상자 하나 + 어느 화면(선택) + 보내기. 이름·이메일은 받지 않는다. */
export default function FeedbackPage() {
  return (
    <div className="max-w-prose">
      <h1 className="text-3xl font-semibold">의견 보내기</h1>
      <p className="mt-4 leading-relaxed text-muted">
        혼자 만드는 사이트라 읽는 분의 한마디가 가장 큰 도움이 돼요. 짧아도 괜찮아요.
      </p>
      <FeedbackForm />
    </div>
  );
}
