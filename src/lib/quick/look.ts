import type { WalkerState } from "./flow";

/**
 * 길 위 캐릭터 모습(사용자 12/8 "시기별이 아니라 성향에 맞게 최대한 많이 바뀌게").
 * 결마다 lift를 단계(0~3)로 나누고, lift 순 위 3개 결이 부위(슬롯)를 차례로 채운다(먼저 채운 결이 이김).
 * 나이는 은은하게만(키·굽은 등·노년 지팡이). 순수 함수 → 모든 길을 세어 조합 수·변화 비율을 확인할 수 있다.
 */
export const LOOK_STEPS = [0.5, 1.25, 2.25] as const;

export type Slot = "hair" | "pattern" | "head" | "neck" | "top" | "back" | "shoulder" | "handR" | "handL" | "posture" | "companion";
export type Look = Record<Slot, string>;

type Grant = Partial<Record<Exclude<Slot, "handR" | "handL" | "hair" | "companion">, string>> & { hands?: string[] };

/** 결 × 단계 → 부위. 같은 결은 단계가 오를수록 같은 계열이 진화한다. */
export const GRANTS: Record<string, [Grant, Grant, Grant]> = {
  // 통제와 받아들임: 단정한 깃 → 코트 → 코트·우산·곧은 자세
  stoic: [{ neck: "collar" }, { neck: "collar", top: "coat" }, { neck: "collar", top: "coat", hands: ["umbrella"], posture: "upright" }],
  // 소박한 즐거움: 도시락 → 도시락·찻잔·스웨터 → 작은 화분·찻잔·앞치마
  epicurean: [{ hands: ["lunch"] }, { hands: ["lunch", "teacup"], top: "sweater" }, { hands: ["flowerpot", "teacup"], top: "apron" }],
  // 선택과 책임: 지도 → 배낭·지도 → 큰 배낭·등산 지팡이·앞으로 기운 자세
  existential: [{ hands: ["map"] }, { hands: ["map"], back: "backpack" }, { hands: ["stick"], back: "bigpack", head: "cap", posture: "forward" }],
  // 기대 내려놓기: 가벼운 가방 → 가방·조끼·느슨한 어깨 → + 어깨 위 고양이
  pessimist: [{ back: "pouch" }, { back: "pouch", top: "vest", posture: "loose" }, { back: "pouch", top: "vest", shoulder: "cat", posture: "loose" }],
  // 흐름에 맡기기: 밀짚모자 → 모자·헐렁한 셔츠 → + 기타 케이스·어깨 위 작은 새·흔들리는 걸음
  taoist: [{ head: "strawhat" }, { head: "strawhat", top: "loose" }, { head: "strawhat", top: "loose", back: "guitar", shoulder: "bird", posture: "sway" }],
  // 비움과 알아차림: 목도리 → 빈손·편한 후드 → 담백한 긴 옷·하늘 보는 자세
  buddhist: [{ neck: "scarf" }, { neck: "scarf", top: "hoodie", hands: ["open"] }, { neck: "scarf", top: "long", hands: ["open"], posture: "skyward" }],
  // 함께와 관계: 동행이 늘어남(친구 → 친구 둘·목걸이 → 무리·건넬 꽃)
  community: [{}, { neck: "necklace" }, { neck: "necklace", hands: ["flower"] }],
};

/** 1위 결이 정하는 머리 모양. */
export const HAIR: Record<string, string> = {
  stoic: "neat",
  epicurean: "curly",
  existential: "short",
  pessimist: "messy",
  taoist: "bun",
  buddhist: "crop",
  community: "bob",
};

/** 2위 결이 정하는 옷 무늬(두 결이 섞인 모습). */
export const PATTERN: Record<string, string> = {
  stoic: "pinstripe",
  epicurean: "dots",
  existential: "check",
  pessimist: "patch",
  taoist: "wave",
  buddhist: "band",
  community: "stripe",
};

export function lookLevel(lift: number): 0 | 1 | 2 | 3 {
  return lift >= LOOK_STEPS[2] ? 3 : lift >= LOOK_STEPS[1] ? 2 : lift >= LOOK_STEPS[0] ? 1 : 0;
}

/** 모습을 정하는 결(lift 순 위 3개, 단계 1 이상). 같으면 결 순서. */
export function lookSchools(state: WalkerState, order: string[]) {
  return order
    .filter((id) => lookLevel(state.lift[id] ?? 0) > 0)
    .sort((a, b) => state.lift[b] - state.lift[a] || order.indexOf(a) - order.indexOf(b))
    .slice(0, 3);
}

export function walkerLook(state: WalkerState, order: string[]): Look {
  const top = lookSchools(state, order);
  const level = (id: string) => lookLevel(state.lift[id] ?? 0);
  const look: Look = {
    hair: top[0] ? HAIR[top[0]] : "plain",
    pattern: top[1] ? PATTERN[top[1]] : "",
    head: "",
    neck: "",
    top: "plain",
    back: "",
    shoulder: "",
    handR: "",
    handL: "",
    posture: "",
    companion: "",
  };
  const hands: string[] = [];
  for (const id of top) {
    const g = GRANTS[id][level(id) - 1];
    for (const slot of ["head", "neck", "top", "back", "shoulder", "posture"] as const) {
      const v = g[slot];
      if (v && (!look[slot] || (slot === "top" && look.top === "plain"))) look[slot] = v;
    }
    for (const h of g.hands ?? []) if (!hands.includes(h)) hands.push(h);
  }
  // 동행: 짝(partner) · 함께와 관계 단계 → 친구/둘/무리 · 혼자(alone)면 관계 3단계일 때만 친구 하나
  const c = level("community");
  const flags = new Set(state.flags);
  const crowd = c >= 3 ? "group" : c === 2 ? "friends" : c === 1 || (flags.has("together") && state.stage <= 1) ? "friend" : "";
  if (flags.has("partner")) look.companion = crowd ? "partner+friend" : "partner";
  else if (flags.has("alone")) look.companion = c >= 3 ? "friend" : "";
  else look.companion = crowd;
  // 손: 빈손(open)이 먼저면 두 손을 다 비운다. 노년 지팡이(등산 지팡이가 있으면 그것으로 대신)가 오른손, 짝이 왼손을 먼저 차지
  if (hands[0] === "open") {
    look.handR = look.handL = "open";
  } else {
    const items = hands.filter((h) => h !== "open");
    const free: ("handR" | "handL")[] = [];
    if (state.age === 3 && !items.includes("stick")) look.handR = "cane";
    else free.push("handR");
    if (look.companion.startsWith("partner")) look.handL = "hold";
    else free.push("handL");
    free.forEach((slot, k) => {
      if (items[k]) look[slot] = items[k];
    });
  }
  if (!look.posture && state.age === 3) look.posture = "hunch";
  return look;
}

export const SLOTS: Slot[] = ["hair", "pattern", "head", "neck", "top", "back", "shoulder", "handR", "handL", "posture", "companion"];

/** 모습 견줌 값(나이 포함). */
export function lookKey(look: Look, age: number) {
  return [age, ...SLOTS.map((s) => look[s] || "-")].join("|");
}

/** 두 모습에서 바뀐 부위. */
export function changedSlots(a: Look, b: Look): Slot[] {
  return SLOTS.filter((s) => a[s] !== b[s]);
}
