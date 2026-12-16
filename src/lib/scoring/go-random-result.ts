import type { Philosopher, School, Test } from "@/lib/content/schema";
import { resultHash } from "./answers";
import { rankPeople } from "./people";
import { markRandomResult } from "./random-result";
import { scoreTest, type Answers } from "./score";

/**
 * 랜덤 결과로 이동(12/7): 문항마다 무작위로 고른 답을 실제 계산 그대로. 내 결과로 저장하지 않고(saveLastResult 없음)
 * test_complete도 세지 않는다. 결과 화면은 표시(markRandomResult)를 보고 기록·이벤트를 남기지 않는다.
 * 테스트 시작 화면의 '랜덤 결과'와 결과 화면의 '다른 랜덤 결과'가 함께 쓴다(점검 12/16 A2: 결과 화면에서 바로 다음 결과로).
 * avoid: 지금 보고 있는 철학자 id. 같은 사람이 연달아 나오지 않게 다른 사람이 나올 때까지 다시 뽑는다.
 */
export function goRandomResult(test: Test, schools: School[], philosophers: Philosopher[], avoid?: string) {
  let person = "";
  let random: Answers = {};
  for (let i = 0; i < 50 && (person === "" || person === avoid); i++) {
    random = Object.fromEntries(
      test.questions.map((q) => [q.id, q.options[Math.floor(Math.random() * q.options.length)].id]),
    );
    person = rankPeople(scoreTest(test, schools, random), test, schools, philosophers)[0].id;
  }
  const path = `/result/${person}/`;
  const hash = resultHash(test, random, null);
  markRandomResult(path, hash);
  // 문서 이동: 결과 화면은 주소의 답으로 다시 계산한다(TestFlow의 결과 이동과 같은 이유)
  window.location.assign(path + hash);
}
