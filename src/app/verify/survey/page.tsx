import type { Metadata } from "next";
import Link from "next/link";
import { SurveyForm } from "@/components/verify/SurveyForm";

export const metadata: Metadata = {
  title: "써 본 뒤 설문",
  description: "써 본 뒤 남기는 짧은 설문",
  robots: { index: false, follow: false },
};

export default function VerifySurveyPage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-semibold leading-snug">써 본 뒤 설문</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        5분 안에 끝나요. 아직 안 써 봤다면{" "}
        <Link href="/verify/" className="underline underline-offset-4 hover:text-ink">
          안내부터
        </Link>
        .
      </p>
      <SurveyForm />
    </div>
  );
}
