import { loadContent } from "@/lib/content/load";
import { totalSteps, walkerState, type Swipe } from "@/lib/quick/flow";
import { loadQuickTest } from "@/lib/quick/load";
import { lookKey, walkerLook, changedSlots } from "@/lib/quick/look";
const c = loadContent(); const q = loadQuickTest(); const n = totalSteps(q); const order = c.schools.map((s) => s.id);
const ends = new Set<string>(); let swipes = 0, changed = 0; const perStep = Array(n).fill(0); const T = 1 << n;
for (let m = 0; m < T; m++) {
  const sw: Swipe[] = Array.from({ length: n }, (_, i) => ((m >> i) & 1 ? "yes" : "no"));
  let prev = walkerState(q, c.schools, []); let pl = walkerLook(prev, order);
  for (let k = 1; k <= n; k++) {
    const s = walkerState(q, c.schools, sw.slice(0, k)); const l = walkerLook(s, order); swipes++;
    if (changedSlots(pl, l).length || s.age !== prev.age) { changed++; perStep[k - 1]++; }
    prev = s; pl = l;
  }
  ends.add(lookKey(pl, prev.age));
}
console.log("끝 모습 조합", ends.size, "/ 스와이프당 변화", ((changed / swipes) * 100).toFixed(2) + "%");
console.log("카드별", perStep.map((v) => ((v / T) * 100).toFixed(1) + "%").join(" "));
