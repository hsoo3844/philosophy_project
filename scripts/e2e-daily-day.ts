/**
 * e2e 빌드(`npm run build:e2e`)가 쓸 '오늘의 한 문장' 기준일(E2E_DAILY_DAY)을 한 줄로 찍는다.
 * 왜: 홈 HTML에는 빌드한 날의 문장이 들어가고 e2e(home-content.spec.ts)는 '1일·5일 지난 HTML'의 레이아웃 흔들림(CLS)을 잰다.
 * 기준일이 빌드하는 날이면 문장 쌍이 매일 달라져, 한 줄짜리 문장(줄 수가 달라지는 날)이 끼면 Linux CI에서만 기준(0.01)을 넘었다(2026-12-07).
 * 그래서 기준일, +1일, +5일 문장이 모두 '두 줄 이상으로 접히는 길이(40자 이상)'이고 출처 줄이 짧은(40자 이하) 첫 날로 고정한다.
 * 카드가 늘면 같은 규칙으로 다시 고른다. 본 빌드·배포 빌드는 이 값을 쓰지 않는다(환경변수가 없으면 빌드 시각).
 */
import { dailyIndex } from "../src/lib/content/daily";
import { dailyPayload } from "../src/lib/content/daily-payload";
import { loadContent } from "../src/lib/content/load";
import { activeContent } from "../src/lib/people/active";

const DAY = 86_400_000;
const list = dailyPayload(activeContent(loadContent())); // 사이트(/data/daily.json)와 같은 목록
const key = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const steady = (ms: number) => {
  const it = list[dailyIndex(list.length, key(ms))];
  const source = `${it.philosopher} · ${it.source.book}, ${it.source.location}`;
  return [...it.excerpt.ko].length >= 40 && [...source].length <= 40;
};

const start = Date.UTC(2026, 11, 7);
for (let i = 0; i < 400; i++) {
  const t = start + i * DAY;
  if ([0, 1, 5].every((d) => steady(t + d * DAY))) {
    console.log(key(t));
    process.exit(0);
  }
}
console.error("기준일을 찾지 못했다: 조건을 완화해야 한다");
process.exit(1);
