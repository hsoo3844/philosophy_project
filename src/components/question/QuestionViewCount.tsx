"use client";

import { useEffect } from "react";
import { countQuestionView } from "@/lib/analytics/events";

/** 질문이 화면에 열리면 열람 수 하나(같은 탭에서 같은 질문은 한 번만). 화면에는 아무것도 그리지 않는다. */
export function QuestionViewCount({ id }: { id: string }) {
  useEffect(() => countQuestionView(id), [id]);
  return null;
}
