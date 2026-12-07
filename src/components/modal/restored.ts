"use client";

import { createContext } from "react";

/**
 * 뒤로 가기로 다시 연 팝업 안에서 처음부터 펼쳐 둘 카드 id(RouteDialog가 history.state에 적어 둔 것, 12/7).
 * 팝업 밖이나 새로 연 팝업에서는 null. CardSurface가 읽는다.
 */
export const RestoredOpenCards = createContext<ReadonlySet<string> | null>(null);
