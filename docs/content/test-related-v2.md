# 테스트 문항과 질문 연결 넓히기 v2

`content/test.json`의 `relatedQuestion`은 결과 화면 '계열별 비율' 근거 목록에서 각 답 옆 '→ 관련 질문 보기' 링크가 된다(`src/components/test/ResultBars.tsx`). 처음 만든 질문 9개에만 걸려 있어서, 새 질문 10개 가운데 문항 주제와 더 잘 맞는 질문이 있는 것만 옮겼다.

- 점수·선택지 문장·문항은 그대로다. 이어진 카드(echo)는 1개만 더 맞는 카드로 바꿨다(표 마지막 줄).
- `npm run check` 통과, `npm run simulate` 출력은 바꾸기 전과 같다(20/20명, 최대 9.7%).
- 연결된 질문: 9개 → 14개(19개 중).

## 바꾼 것

| 문항 | 원래 relatedQuestion | 새 relatedQuestion | 이유 |
| --- | --- | --- | --- |
| t6 입사 동기가 나보다 먼저 승진했다. 나는… | work-success | work-late | 동기가 먼저 승진 = '나만 뒤처지나'라는 고민. 선택지 b의 이어진 카드도 work-late-seneca |
| t7 부모님이 바라는 진로와 내가 원하는 진로가 다르다면? | work-success | relation-family | 부모님이 바라는 진로와 내 진로가 다른 상황 그대로. 이어진 카드도 공자·사르트르의 가족 카드 |
| t12 친한 친구들과 연락이 뜸해졌다면? | relation-alone | relation-friends | 친구와 연락이 뜸해진 상황은 '친구는 많을수록 좋을까'에 더 가까움 |
| t17 회의에서 내 의견이 공개적으로 반박당했다. 나는… | relation-gaze | anxiety-anger | 공개적으로 반박당했을 때의 반응(받아친다·참는다)은 '화가 날 때 참아야 할까'의 장면. 이어진 카드에 세네카 분노 카드 |
| t25 죽음을 떠올리면 나는… | anxiety-anxiety | life-death | 죽음을 떠올리는 문항이라 죽음 질문으로. 이어진 카드 2개가 이미 죽음 카드 |
| t25c (echo) 계절이 바뀌는 것처럼 자연스러운 일이다 | anxiety-control-zhuangzi | life-death-zhuangzi | '계절이 바뀌는 것처럼'이 장자 죽음 카드(사계절이 도는 것과 같다)와 그대로 맞음. 원래 anxiety-control-zhuangzi |

## 질문별 연결 수

| 질문 | 문항 수 | 문항 |
| --- | --- | --- |
| work-meaning 일은 나를 실현하는 것일까, 먹고살기 위한 수단일 뿐일까? | 2 | t1, t4 |
| work-success 남들이 말하는 성공을 따라가야 할까? | 1 | t8 |
| work-rest 아무것도 안 하고 쉬는 것도 가치가 있을까? | 2 | t9, t10 |
| work-late 취업이 늦어지면 내 인생이 뒤처지는 걸까? | 1 | t6 |
| work-money 돈은 많을수록 좋을까? | 0 | - |
| relation-alone 타인 없이도 행복할 수 있을까? | 2 | t3, t11 |
| relation-love 사랑은 빠지는 것일까, 배워야 하는 것일까? | 3 | t13, t14, t15 |
| relation-gaze 남의 시선에서 자유로울 수 있을까? | 2 | t16, t18 |
| relation-friends 친구는 많을수록 좋을까? | 1 | t12 |
| relation-family 가족의 기대와 내가 원하는 길이 다르다면? | 1 | t7 |
| relation-forgive 나에게 상처 준 사람을 용서해야 할까? | 0 | - |
| anxiety-anxiety 불안은 없애야 할 것일까? | 2 | t19, t20 |
| anxiety-control 내 뜻대로 안 되는 일 앞에서 어떻게 해야 할까? | 3 | t2, t5, t21 |
| anxiety-anger 화가 날 때 참아야 할까? | 1 | t17 |
| life-happiness 행복은 즐거운 것일까, 잘 사는 것일까? | 0 | - |
| anxiety-meaning 삶에 정해진 의미가 없다면? | 3 | t22, t23, t24 |
| life-death 죽음이 두려울 때 어떻게 해야 할까? | 1 | t25 |
| life-human 사람은 본래 선할까? | 0 | - |
| life-freedom 자유는 하고 싶은 대로 하는 걸까? | 0 | - |

## 연결하지 않은 질문 5개
돈(work-money), 용서(relation-forgive), 행복(life-happiness), 사람 본성(life-human), 자유(life-freedom)는 지금 25문항 중 주제가 맞는 문항이 없어 억지로 걸지 않았다.
- t8 '성공한 삶'은 선택지가 행복 쪽에 가깝지만, 문항 문장이 성공 질문 그대로라 work-success에 두었다(옮기면 work-success 연결이 0이 된다).
- 이 5개까지 이으려면 문항을 새로 쓰거나 바꿔야 한다. 그러면 점수 균형을 다시 맞춰야 해서 따로 정할 일로 남긴다.
