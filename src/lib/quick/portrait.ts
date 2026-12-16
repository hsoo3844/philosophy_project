import type { QuickResult } from "./flow";

/** 그림에 쓰는 결말 값만(결말 공유 페이지는 답 없이 결말 id로 만든다, lib/quick/share.ts). */
export type PortraitResult = Pick<QuickResult, "ending" | "tier" | "schools">;
import { ITEMS, type Look } from "./look";

/**
 * 결말 화면 맨 위 그림(사용자 12/11 "결과에는 해당 캐릭터가 그 삶에 해당하는 모습을 보여주는 이미지를 상단에"):
 * 그 사람의 실제 답으로 만든 여든 살 모습(look.ts, 결말 때 남아 있는 물건만)을 앞모습으로, 결말 성격에 맞는 배경·자세로.
 * 규칙(설명 가능성, docs/content/quick-portrait.md):
 * - 배경·자세 = 결말을 정한 1위 결(SETTING). 히든 결말은 결말 이야기의 장면 그대로(HIDDEN).
 * - 단계: 섞인 삶(mix)은 배경을 옅게(차이가 크지 않음), 뚜렷한 삶(lean)은 2위 결의 곁 소품 하나(ACCENT), 짙은 삶(deep)은 1위 결 장면을 끝까지(이야기의 한 장면을 더).
 * - 결말마다 근거 = 결말 이야기에서 그 모습이 나온 구절(CUE, 단위 테스트가 이야기 안에 있는지 확인).
 * 순수 함수: 같은 답 → 같은 결말·모습 → 같은 그림(sessionStorage로 되살려도 같음).
 */

export type Setting =
  | "wind"
  | "table"
  | "crossroad"
  | "eaves"
  | "river"
  | "cushion"
  | "neighbors"
  | "doors"
  | "tree"
  | "window"
  | "desk"
  | "seven";
export type Pose = "stand" | "sit" | "floor";
export type Accent =
  | "rock"
  | "bowl"
  | "sign"
  | "umbrella"
  | "stream"
  | "emptybowl"
  | "waver";
export type Strength = "faint" | "normal" | "full";

/** 1위 결 → 배경·자세와 그 근거(결의 이름·결말 이야기에서 되풀이되는 장면). */
export const SETTING: Record<
  string,
  { setting: Setting; pose: Pose; why: string }
> = {
  stoic: {
    setting: "wind",
    pose: "stand",
    why: "통제와 받아들임: 큰일(바람)이 닥쳐도 제자리에 똑바로 선 모습",
  },
  epicurean: {
    setting: "table",
    pose: "sit",
    why: "소박한 즐거움: 이야기마다 나오는 저녁·식탁에 앉은 모습",
  },
  existential: {
    setting: "crossroad",
    pose: "stand",
    why: "선택과 책임: 갈림길에서 스스로 고른 쪽에 선 모습",
  },
  pessimist: {
    setting: "eaves",
    pose: "sit",
    why: "기대 내려놓기: 비가 와도 처마 밑에서 담담히 기다리는 모습(우산·비 이야기)",
  },
  taoist: {
    setting: "river",
    pose: "stand",
    why: "흐름에 맡기기: 굽이 흐르는 강(물길) 곁에 힘 빼고 선 모습",
  },
  buddhist: {
    setting: "cushion",
    pose: "floor",
    why: "비움과 알아차림: 멈춰 앉아 마음을 들여다보는 모습",
  },
  community: {
    setting: "neighbors",
    pose: "stand",
    why: "함께와 관계: 고비마다 곁에 있던 사람들 사이에 선 모습",
  },
};

/** 2위 결 → 곁에 놓는 작은 소품 하나(뚜렷한 삶만). */
export const ACCENT: Record<string, { accent: Accent; why: string }> = {
  stoic: { accent: "rock", why: "흔들려도 제자리로 돌아오는 단단함 → 바위" },
  epicurean: { accent: "bowl", why: "나눠 먹은 저녁·국 한 그릇 → 김 나는 그릇" },
  existential: { accent: "sign", why: "스스로 고른 길 → 작은 표지판" },
  pessimist: { accent: "umbrella", why: "최악을 먼저 생각해 챙긴 우산 → 접은 우산" },
  taoist: { accent: "stream", why: "흐르게 둠·물길 → 발치의 물줄기" },
  buddhist: { accent: "emptybowl", why: "욕심을 덜어 냄 → 빈 그릇" },
  community: { accent: "waver", why: "곁의 사람들 → 멀리서 손 흔드는 이웃" },
};

/** 히든 결말: 결말 이야기의 장면 그대로. */
export const HIDDEN: Record<string, { setting: Setting; pose: Pose; why: string }> = {
  "h-all-yes": {
    setting: "doors",
    pose: "stand",
    why: "거의 늘 나서는 쪽을 고름 → 활짝 열린 문들 앞",
  },
  "h-all-no": {
    setting: "tree",
    pose: "sit",
    why: "거의 늘 머무는 쪽을 고름 → 한자리 의자에서 계절(지는 잎)을 지켜봄",
  },
  "h-cloud": {
    setting: "window",
    pose: "sit",
    why: "서두르지 않음 → 창가에서 차를 우리며 구름을 봄",
  },
  "h-late-bloom": {
    setting: "desk",
    pose: "sit",
    why: "예순에 다시 펼친 꿈 → 등불 켠 책상과 펼친 책",
  },
  "h-village": {
    setting: "neighbors",
    pose: "stand",
    why: "동네 사람을 모으고 곁을 지킴 → 동네 이웃이 둘러선 가운데",
  },
  "h-rainbow": {
    setting: "seven",
    pose: "stand",
    why: "7개 결이 거의 같은 크기 → 일곱 갈래 길이 모이는 한가운데",
  },
};

/** 결말마다 그 모습이 나온 이야기 구절(결말 이야기에 그대로 있어야 함). */
export const CUE: Record<string, string> = {
  "mix-stoic": "큰일이 닥칠 때마다",
  "mix-epicurean": "누군가와 나눠 먹은 저녁들",
  "mix-existential": "몇 번의 중요한 순간에는 당신이 직접 골랐다",
  "mix-pessimist": "기대를 조금씩 덜어 내는 법을 배웠다",
  "mix-taoist": "나머지 절반은 어쩌다 그렇게 됐고",
  "mix-buddhist": "가끔 걸음을 멈추고 내 마음이 지금 어떤지 들여다봤다",
  "mix-community": "고비마다 누군가 옆에 있었고",
  "lean-stoic-epicurean": "그 일을 끝낸 저녁엔 꼭 좋아하는 걸 먹었다",
  "lean-stoic-existential": "갈 길은 스스로 정했고",
  "lean-stoic-pessimist": "가방엔 우산이 있었다",
  "lean-stoic-taoist": "어쩔 수 없는 일 앞에선 미련 없이 손을 놓았다",
  "lean-stoic-buddhist": "잠깐 앉아 마음을 들여다봤다",
  "lean-stoic-community": "힘든 일이 생기면 사람들은 당신부터 찾았다",
  "lean-epicurean-stoic": "더 높은 자리를 권해도 고개를 저었다",
  "lean-epicurean-existential": "내가 좋은 것을 골랐다",
  "lean-epicurean-pessimist": "인생에 큰 기대를 걸지 않았다",
  "lean-epicurean-taoist": "날이 좋으면 길을 돌아갔다",
  "lean-epicurean-buddhist": "무엇을 먹든 천천히 먹었다",
  "lean-epicurean-community": "당신의 집엔 늘 누군가 밥을 먹으러 왔다",
  "lean-existential-stoic": "고르고 나면 결과가 어떻든 끝까지 책임졌다",
  "lean-existential-epicurean": "좋아하는 일을 직업으로 골랐다",
  "lean-existential-pessimist": "그래도 걸었다",
  "lean-existential-taoist": "계획이 틀어지면 그 자리에서 할 수 있는 일을 찾았다",
  "lean-existential-buddhist": "결정하기 전에 늘 내 마음부터 들여다봤다",
  "lean-existential-community": "내가 고른 일에 사람들을 불러 모았고",
  "lean-pessimist-stoic": "'올 게 왔구나' 하며 우산을 폈다",
  "lean-pessimist-epicurean": "따뜻한 국 한 그릇",
  "lean-pessimist-existential": "안 될 거라고 생각하면서도 해 봤다",
  "lean-pessimist-taoist": "어떻게든 되겠지, 하며 살았다",
  "lean-pessimist-buddhist": "아프면 아픈 대로 바라보고",
  "lean-pessimist-community": "혼자 버티지 않고 사람들과 어깨를 붙였다",
  "lean-taoist-stoic": "바꿀 수 없는 것엔 힘을 빼고",
  "lean-taoist-epicurean": "낮잠 잘 틈, 하늘 볼 틈을 남겨 두었다",
  "lean-taoist-existential": "사정이 바뀌면 그때 자리를 옮겼다",
  "lean-taoist-pessimist": "어차피 세상은 내 뜻대로 안 된다고 여겼기에",
  "lean-taoist-buddhist": "생각이 지나가는 걸 지켜보며",
  "lean-taoist-community": "어디에 가도 금방 섞였다",
  "lean-buddhist-stoic": "주변이 아무리 시끄러워도 당신은 중심을 잃지 않았다",
  "lean-buddhist-epicurean": "매일 차 한 잔을 천천히 마셨다",
  "lean-buddhist-existential": "며칠씩 혼자 앉아 생각한 뒤에 골랐다",
  "lean-buddhist-pessimist": "그 아픔을 지우려 하지 않고 가만히 바라봤다",
  "lean-buddhist-taoist": "떠나는 사람은 보냈고",
  "lean-buddhist-community": "판단 없이 끝까지 들었다",
  "lean-community-stoic": "한 번 한 약속은 끝까지 지켰다",
  "lean-community-epicurean": "나눠 먹는 것이었다",
  "lean-community-existential": "해야 할 일이 보이면 먼저 나섰다",
  "lean-community-pessimist": "실망해도 다시 밥 먹자고 했고",
  "lean-community-taoist": "우연히 만난 이웃이 가족처럼 되었다",
  "lean-community-buddhist": "슬픔엔 조용히 머물렀다",
  "deep-stoic": "매번 제자리로 돌아왔을 뿐이다",
  "deep-epicurean": "마지막 날 식탁에도 좋아하는 반찬이 올라와 있었다",
  "deep-existential": "남들이 안 하는 일도 직접 시작했고",
  "deep-pessimist": "무엇도 당신을 크게 무너뜨리지 못했다",
  "deep-taoist": "길이 막히면 돌아가고",
  "deep-buddhist": "쥐는 법보다 놓는 법을 먼저 익혔다",
  "deep-community": "작은 동네가 하루 종일 조용했다",
  "h-all-yes": "갈림길마다 거의 늘 먼저 움직였다",
  "h-all-no": "당신은 그 자리에서 누구보다 많은 것을 겪고 보았다",
  "h-cloud": "노년의 창가에서 차를 우리며",
  "h-late-bloom": "예순, 아무도 기대하지 않던 나이에 그 꿈을 다시 펼쳤다",
  "h-village": "동네 사람들은 당신 이름을 오래 기억했다",
  "h-rainbow": "당신은 어느 한쪽으로 기울지 않았다",
};

/** 짙은 삶에서 1위 결 장면에 더하는 이야기의 한 장면(그림·대체 글). */
export const DEEP_EXTRA: Record<string, string> = {
  stoic: "폭풍 치는 바다 너머 등대",
  epicurean: "식탁 가득한 반찬",
  existential: "길 없는 풀밭에 제 발자국으로 낸 길",
  pessimist: "그치지 않는 굵은 비",
  taoist: "몸을 지나가는 바람",
  buddhist: "앞에 놓인 빈 그릇",
  community: "온 동네 이웃",
};

/** 대체 글에 쓰는 장면 설명(자세 포함). */
export const SETTING_TEXT: Record<Setting, string> = {
  wind: "바람 부는 언덕에 똑바로 서 있어요",
  table: "식탁에 앉아 있어요",
  crossroad: "갈림길 표지판 앞, 고른 길 위에 서 있어요",
  eaves: "비 오는 날 처마 밑 의자에 앉아 있어요",
  river: "굽이 흐르는 강가에 서 있어요",
  cushion: "방석에 앉아 있어요",
  neighbors: "이웃들 사이에 서 있어요",
  doors: "활짝 열린 문들 앞에 서 있어요",
  tree: "잎 지는 나무 아래 늘 앉던 의자에 앉아 있어요",
  window: "창가에 앉아 구름을 보며 차를 우리고 있어요",
  desk: "등불 켠 책상에 책을 펼쳐 두고 앉아 있어요",
  seven: "일곱 갈래 길이 모이는 한가운데 서 있어요",
};

export const ACCENT_TEXT: Record<Accent, string> = {
  rock: "곁에 단단한 바위",
  bowl: "곁에 김 나는 그릇",
  sign: "곁에 작은 표지판",
  umbrella: "곁에 접은 우산",
  stream: "발치에 흐르는 물줄기",
  emptybowl: "곁에 빈 그릇",
  waver: "멀리 손 흔드는 이웃",
};

export type PortraitPlan = {
  setting: Setting;
  pose: Pose;
  accent: Accent | null;
  strength: Strength;
  /** 짙은 삶이면 1위 결(장면 하나 더). */
  deep: string | null;
  cue: string;
};

export function portraitPlan(result: PortraitResult): PortraitPlan {
  const id = result.ending.id;
  const cue = CUE[id] ?? "";
  if (result.tier === "hidden") {
    const h = HIDDEN[id];
    return { ...h, accent: null, strength: "normal", deep: null, cue };
  }
  const [first, second] = result.schools;
  const s = SETTING[first];
  return {
    setting: s.setting,
    pose: s.pose,
    accent:
      result.tier === "lean" && second ? (ACCENT[second]?.accent ?? null) : null,
    strength:
      result.tier === "mix" ? "faint" : result.tier === "deep" ? "full" : "normal",
    deep: result.tier === "deep" ? first : null,
    cue,
  };
}

/**
 * 결말 화면이 받는 '이 사람이 지닌 것' 이름들(buildLook의 origins 이름)로 여든 살 모습을 다시 만든다.
 * 이름은 부위마다 하나뿐이라(ITEMS) 거꾸로 찾을 수 있다. 손: 물건은 오른손, 왼손은 짝이 있으면 잡은 손·없으면 지팡이(노년, buildLook과 같음).
 * 결말 화면 밖(QuickFlow)을 바꾸지 않고 같은 답 → 같은 모습. 단위 테스트가 모든 길에서 buildLook과 같은지 확인.
 */
export function lookFromNames(names: string[]): Look {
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
  const hands: string[] = [];
  for (const n of names) {
    for (const [group, items] of Object.entries(ITEMS)) {
      const item = Object.entries(items as Record<string, string>).find(
        ([, v]) => v === n,
      )?.[0];
      if (!item) continue;
      if (group === "hand") hands.push(item);
      else if (group === "companion") look.companion = item === "none" ? "" : item;
      else look[group as "fx" | "head" | "neck" | "top" | "arm" | "back"] = item;
    }
  }
  const partner = look.companion.startsWith("partner");
  if (partner) {
    look.handR = hands.at(-1) ?? "";
    look.handL = "hold";
  } else {
    look.handR = hands.at(-1) ?? "";
    look.handL = "cane";
  }
  if (look.companion && look.fx === "wind") look.fx = "";
  return look;
}

/** 그림에 보이는 지닌 것(여든 살 모습 그대로, 순서 고정). */
export function portraitItems(look: Look): string[] {
  const out: string[] = [];
  const name = (group: keyof typeof ITEMS, item: string) =>
    (ITEMS[group] as Record<string, string>)[item];
  if (look.head) out.push(name("head", look.head));
  if (look.neck) out.push(name("neck", look.neck));
  if (look.top) out.push(name("top", look.top));
  if (look.arm) out.push(name("arm", look.arm));
  if (look.back) out.push(name("back", look.back));
  for (const h of [look.handR, look.handL])
    if (h === "cane") out.push("지팡이");
    else if (h && h !== "hold") out.push(name("hand", h));
  return out.filter(Boolean);
}

/** 곁의 사람(짝·친구) 설명. */
export function companionText(look: Look): string {
  if (look.companion === "partner-close") return "곁에서 짝이 손을 꼭 잡고 있어요";
  if (look.companion === "partner") return "곁에서 짝이 손을 잡고 있어요";
  if (look.companion === "friend") return "곁에 친구가 있어요";
  if (look.companion === "friends") return "곁에 동네 친구들이 있어요";
  return "";
}

/** 그림 대체 글: 결말 이름 · 장면 · 지닌 것 · 곁의 사람. */
export function portraitAlt(
  result: PortraitResult,
  look: Look,
  nickname: string | null,
): string {
  const p = portraitPlan(result);
  const who = nickname ?? "당신";
  const parts = [
    `${result.ending.title}: 여든 살 ${who}, ${SETTING_TEXT[p.setting]}.`,
  ];
  const extra = [
    p.deep ? DEEP_EXTRA[p.deep] : "",
    p.accent ? ACCENT_TEXT[p.accent] : "",
  ].filter(Boolean);
  if (extra.length) parts.push(`${extra.join(", ")}.`);
  const items = portraitItems(look);
  if (items.length) parts.push(`지닌 것: ${items.join(", ")}.`);
  const c = companionText(look);
  if (c) parts.push(`${c}.`);
  if (look.fx === "wind") parts.push("빈자리로 바람이 들어요.");
  return parts.join(" ");
}

/** 같은 그림인지 견주는 값(e2e·되살리기 확인용). */
export function portraitKey(result: PortraitResult, look: Look): string {
  const p = portraitPlan(result);
  return [
    result.ending.id,
    p.setting,
    p.pose,
    p.accent ?? "-",
    p.strength,
    look.fx || "-",
    look.head || "-",
    look.neck || "-",
    look.top || "-",
    look.arm || "-",
    look.back || "-",
    look.handR || "-",
    look.handL || "-",
    look.companion || "-",
  ].join("|");
}
