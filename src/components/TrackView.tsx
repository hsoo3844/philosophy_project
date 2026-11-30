"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics/events";

/** 쟁점 화면을 본 것을 한 번 기록한다. */
export function TrackQuestionView({ question }: { question: string }) {
  useEffect(() => track("question_view", { question }), [question]);
  return null;
}
