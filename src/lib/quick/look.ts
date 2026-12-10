import type { WalkerState } from "./flow";

/**
 * 길 위 캐릭터 모습(사용자 12/8 "답변한 그 내용에 맞춰서 변화"):
 * 1차 = 고른 답의 이야기에 나온 물건·흔적. 카드 한쪽마다 `look`(부위 → 아이템)을 두고, 넘긴 차례대로 덮어쓴다.
 * 성향(lift)으로 바뀌는 부분은 없다(답과 무관한 변화 금지, 12/8). 나이는 키·흰머리·노년 지팡이만.
 * 넘긴 직후엔 그 답의 몸짓(poses.ts, 카드 한쪽의 `pose`)을 1초 보여 준 뒤 걷는다.
 * 순수 함수 → 모든 길을 세어 조합 수·변화 비율을 확인할 수 있고, '이전 카드'도 정확히 되돌아간다.
 */
export const LOOK_STEPS = [0.5, 1.25, 2.25] as const;

/** 카드가 정할 수 있는 부위와 아이템(이름은 결말 화면 '이 사람이 지닌 것'에 쓴다). */
export const ITEMS = {
  head: {
    sleepcap: "수면 모자",
    strawhat: "밀짚모자",
    glasses: "머리 위 안경",
    headphones: "헤드폰",
  },
  neck: {
    tie: "교복 넥타이",
    "loose-tie": "느슨해진 넥타이",
    lanyard: "사원증 줄",
    scarf: "목도리",
  },
  top: { apron: "작업 앞치마", blanket: "어깨에 두른 담요" },
  arm: {
    bandage: "손등의 큰 반창고",
    ribbon: "응원 리본",
    watch: "손목시계",
    nametag: "봉사 이름표",
    bracelet: "우정 팔찌",
  },
  back: { mat: "돌돌 만 운동 매트", schoolbag: "새 책가방" },
  hand: {
    candy: "반쪽 사탕",
    magnifier: "돋보기",
    speech: "연설문",
    book: "다 읽은 책",
    pencil: "몽당연필",
    gimbap: "김밥 한 줄",
    notebook: "수첩",
    treat: "단골집 디저트 상자",
    piggybank: "돼지 저금통",
    coffee: "테이크아웃 커피",
    letter: "주고받은 쪽지",
    flowers: "병문안 꽃다발",
    envelope: "이력서 봉투",
    handkerchief: "손수건",
    memo: "할 일 쪽지",
    tangerines: "귤 봉지",
    teacup: "찻잔",
  },
  companion: {
    friend: "친구",
    friends: "동네 친구들",
    partner: "짝",
    "partner-close": "꼭 잡은 짝의 손",
    none: "혼자",
  },
  fx: { wind: "빈자리로 드는 바람" },
} as const;

/**
 * 유효 기간(사용자 12/8 "수면 모자를 직장인이 되어서도 씀"): 물건이 생긴 뒤 **몇 장의 카드 동안 더 남는지**.
 * 1 = 다음 카드까지(그 카드를 넘기면 사라짐). 표에 없으면 끝까지 남는다. 원칙: 그 나이·장소에 어울리는가.
 * 사라진 부위는 그 나이 기본값(age.ts)으로 돌아가고, 손은 남아 있는 그 전 물건이 다시 잡힌다. 결말 '지닌 것'도 지금 지닌 것만.
 */
export const LASTS: Partial<Record<string, number>> = {
  // 아이·학교: 그 시절에만
  bandage: 1,
  candy: 1,
  magnifier: 3,
  sleepcap: 1,
  speech: 1,
  ribbon: 1,
  book: 2,
  bracelet: 3,
  pencil: 1,
  tie: 1,
  // 일: 먹을 것·쪽지는 금방, 일터 물건은 노년 전까지
  gimbap: 1,
  treat: 1,
  coffee: 1,
  tangerines: 1,
  flowers: 1,
  envelope: 1,
  notebook: 3,
  "loose-tie": 3,
  piggybank: 2,
  blanket: 2,
  letter: 2,
  handkerchief: 2,
  memo: 2,
  apron: 7,
  lanyard: 7,
};

/** 넘긴 카드 수 n일 때 i번째 답(0부터)의 물건이 아직 남아 있는가. */
export const stillHeld = (item: string, i: number, n: number) =>
  n - 1 - i < (LASTS[item] ?? Infinity);

export type CardSlot = keyof typeof ITEMS;
export type Slot =
  | "hair"
  | "pattern"
  | "fx"
  | "head"
  | "neck"
  | "top"
  | "arm"
  | "back"
  | "handR"
  | "handL"
  | "companion";
export type Look = Record<Slot, string>;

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

/** 2위 결이 정하는 옷 무늬. */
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
  return lift >= LOOK_STEPS[2]
    ? 3
    : lift >= LOOK_STEPS[1]
      ? 2
      : lift >= LOOK_STEPS[0]
        ? 1
        : 0;
}

/** 바탕 모습을 정하는 결(lift 순, 단계 1 이상, 위 2개). */
export function lookSchools(state: WalkerState, order: string[]) {
  return order
    .filter((id) => lookLevel(state.lift[id] ?? 0) > 0)
    .sort(
      (a, b) =>
        state.lift[b] - state.lift[a] || order.indexOf(a) - order.indexOf(b),
    )
    .slice(0, 2);
}

export type Origin = { slot: Slot; item: string; name: string; mark: number };

const HAND_SLOTS = new Set<Slot>(["handR", "handL"]);

/** 모습 + 부위마다 어느 답(state.marks 번호)에서 왔는지. */
export function buildLook(
  state: WalkerState,
  order: string[],
): { look: Look; origins: Origin[] } {
  // 바탕(머리 모양·옷 무늬)은 답과 무관하게 바꾸지 않는다(사용자 12/8 "답과 무관한 변화 금지"). order는 호환용
  void order;
  const look: Look = {
    hair: "plain",
    pattern: "",
    fx: "",
    head: "",
    neck: "",
    top: "",
    arm: "",
    back: "",
    handR: "",
    handL: "",
    companion: "",
  };
  const from: Partial<Record<Slot, number>> = {};
  const hands: { item: string; mark: number }[] = [];
  const n = state.marks.length;
  state.marks.forEach((m, i) => {
    for (const [slot, item] of Object.entries(m.look)) {
      const live = stillHeld(item, i, n);
      if (slot === "hand") {
        if (live) hands.push({ item, mark: i });
      } else if (slot === "companion") {
        look.companion = item === "none" ? "" : item;
        from.companion = i;
        if (item !== "none" && look.fx === "wind") look.fx = "";
      } else if (live) {
        look[slot as Slot] = item;
        from[slot as Slot] = i;
      } else {
        // 유효 기간이 지난 물건: 그 부위를 비운다(이 답이 덮어쓴 더 오래된 물건도 돌아오지 않음)
        look[slot as Slot] = "";
        delete from[slot as Slot];
      }
    }
  });
  // 손: 가장 최근 것이 오른손, 그 전 것이 왼손. 짝이 있으면 왼손은 짝의 손. 노년엔 빈손에 지팡이
  const partner = look.companion.startsWith("partner");
  const held = hands.slice(partner ? -1 : -2).reverse();
  if (held[0]) [look.handR, from.handR] = [held[0].item, held[0].mark];
  if (partner) look.handL = "hold";
  else if (held[1]) [look.handL, from.handL] = [held[1].item, held[1].mark];
  // 노년: 지팡이는 늘 보이게. 짝이 있으면 짝이 짚고(그림에서), 없으면 주인공 왼손(가장 최근 물건은 오른손에 남음)
  if (state.age === 3 && !partner) {
    look.handL = "cane";
    delete from.handL;
  }
  const origins: Origin[] = [];
  for (const slot of Object.keys(from) as Slot[]) {
    const mark = from[slot]!;
    const item = slot === "companion" ? look.companion || "none" : look[slot];
    const group = (HAND_SLOTS.has(slot) ? "hand" : slot) as CardSlot;
    const name = (ITEMS[group] as Record<string, string> | undefined)?.[item];
    if (name) origins.push({ slot, item, name, mark });
  }
  origins.sort((a, b) => a.mark - b.mark);
  return { look, origins };
}

export function walkerLook(state: WalkerState, order: string[]): Look {
  return buildLook(state, order).look;
}

export const SLOTS: Slot[] = [
  "hair",
  "pattern",
  "fx",
  "head",
  "neck",
  "top",
  "arm",
  "back",
  "handR",
  "handL",
  "companion",
];

/** 모습 견줌 값(나이 포함). */
export function lookKey(look: Look, age: number) {
  return [age, ...SLOTS.map((s) => look[s] || "-")].join("|");
}

/** 두 모습에서 바뀐 부위. */
export function changedSlots(a: Look, b: Look): Slot[] {
  return SLOTS.filter((s) => a[s] !== b[s]);
}
