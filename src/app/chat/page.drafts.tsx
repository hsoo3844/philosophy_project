import type { Metadata } from "next";
import { ChatDraft } from "@/components/chat/ChatDraft";
import { getContent } from "@/lib/content/data";
import { SCENARIOS } from "@/lib/chat/scenarios";

/**
 * /chat/ — '철학자에게 물어보기' 메신저형 미리보기(사용자 지시 2026-12-04: "진짜 채팅처럼").
 * 파일 이름이 page.drafts.tsx라 미리보기 빌드(SHOW_DRAFTS=1)·개발 서버에서만 라우트가 된다(next.config.ts pageExtensions).
 * 배포 빌드에는 이 페이지가 없고, check:built가 확인한다.
 * 보내면 /api/chat(functions/api/chat.ts)이 답을 흘려 준다. 친구 서버(AI) 연결 전에는 예시 답 모드(승인 카드 근거).
 */
export const metadata: Metadata = {
  title: "철학자에게 물어보기(미리보기)",
  robots: { index: false, follow: false },
};

export default function ChatPage() {
  const content = getContent();
  return (
    <ChatDraft
      philosophers={content.philosophers.map((p) => ({ id: p.id, name: p.name, school: p.school }))}
      chips={SCENARIOS.map((s) => ({ id: s.id, chip: s.chip }))}
    />
  );
}
