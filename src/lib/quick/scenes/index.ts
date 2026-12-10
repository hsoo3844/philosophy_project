/**
 * 장면 컷 목록: 카드 파일 하나에 한 줄. 새 카드 파일을 만들면 여기 한 줄(import)과 LIST에 이름 하나만 더한다.
 * 몸짓 id가 두 파일에 겹치면 빌드 때 바로 멈춘다.
 */
import type { Pose } from "./kit";
import q01 from "./q01";
import q02 from "./q02";
import q03 from "./q03";
import q04a from "./q04a";
import q04b from "./q04b";
import q05 from "./q05";
import q06a from "./q06a";
import q06b from "./q06b";
import q07 from "./q07";
import q08 from "./q08";
import q09 from "./q09";
import q10 from "./q10";
import q11 from "./q11";
import q12a from "./q12a";
import q12b from "./q12b";
import q13 from "./q13";
import q14 from "./q14";
import q15a from "./q15a";
import q15b from "./q15b";

const LIST: Record<string, Pose>[] = [
  q01,
  q02,
  q03,
  q04a,
  q04b,
  q05,
  q06a,
  q06b,
  q07,
  q08,
  q09,
  q10,
  q11,
  q12a,
  q12b,
  q13,
  q14,
  q15a,
  q15b,
];

export const POSES: Record<string, Pose> = {};
for (const file of LIST)
  for (const [id, pose] of Object.entries(file)) {
    if (POSES[id]) throw new Error(`몸짓 id 겹침: ${id}`);
    POSES[id] = pose;
  }
