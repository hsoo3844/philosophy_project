/** 사용자가 공유 창을 그냥 닫은 경우. 이때는 아무것도 하지 않는다(몰래 복사·내려받기 금지). */
export function isShareCancel(e: unknown) {
  return (e as { name?: unknown } | null)?.name === "AbortError";
}

/**
 * navigator.share 결과를 셋으로 나눈다.
 * shared: 공유함 · cancelled: 사용자가 창을 닫음(아무것도 하지 않기) · unavailable: 막힘·오류(복사·내려받기로 대신)
 */
export async function tryWebShare(share: () => Promise<void>): Promise<"shared" | "cancelled" | "unavailable"> {
  try {
    await share();
    return "shared";
  } catch (e) {
    return isShareCancel(e) ? "cancelled" : "unavailable";
  }
}
