# 명단 다양성: 카드 5장 상한 + 시몬 베유 (2026-12-03)

배경: 외부 감사에서 두 가지를 지적했다. 철학자 20명이 모두 남성이고, 카드 59장 가운데 아리스토텔레스 9장·쇼펜하우어 7장으로 몇 사람에게 쏠려 있다.

사용자 결정: 한 철학자당 카드는 최대 5장으로 하고, 시몬 베유를 추가한다.

## 규칙

- 한 철학자당 카드는 **최대 5장**이다(초안 포함). 콘텐츠 검사(`validate.ts`의 `MAX_CARDS_PER_PHILOSOPHER`)가 이를 확인한다.
- 카드를 뺄 때는 같은 갈래에 다른 철학자가 남아 있는 곳을 먼저 고른다. 이렇게 하면 카드를 빼도 갈래가 비지 않는다.

## 뺀 카드 7장

뺀 카드는 `content/_excluded/cards/`에 보관한다.

| 카드 | 갈래 | 남는 철학자 | 이유 |
|---|---|---|---|
| work-rest-aristotle | 쉬는 것이 목적 | 장자·몽테뉴·세네카 | 같은 갈래에 3명이 남는다 |
| work-success-aristotle | 공동체 속의 탁월성 | 정약용 | 같은 생각을 가진 사람이 남는다 |
| relation-alone-aristotle | 관계가 행복의 핵심 | 에피쿠로스 | 같은 생각을 가진 사람이 남는다 |
| relation-gaze-aristotle | 남의 시선은 성장의 신호 | 공자 | 같은 생각을 가진 사람이 남는다 |
| relation-gaze-schopenhauer | 평판은 내 것이 아니다 | 루소·칸트 | 같은 갈래에 2명이 남는다 |
| relation-love-schopenhauer | 사랑은 충동·집착 | 붓다 | 같은 생각을 가진 사람이 남는다. '혼자 있기' 카드는 테스트 선택지 2개가 가리키고 있어서 남겼다 |
| anxiety-anxiety-epicurus | 불안 없는 평정 | 붓다·원효 | 에피쿠로스도 6장이라 상한에 걸렸다. 같은 갈래에 2명이 남는다 |

카드 수 변화: 아리스토텔레스 9→5, 쇼펜하우어 7→5, 에피쿠로스 6→5. 비게 된 갈래는 없다.

## 테스트 선택지 연결 (echo) 다시 잇기

| 선택지 | 예전 카드 | 새 카드 |
|---|---|---|
| t2e (맛있는 걸 먹으며 딴 데로) | anxiety-anxiety-epicurus | life-happiness-epicurus |
| t19b (야식·쇼핑으로 기분 풀기) | anxiety-anxiety-epicurus | life-happiness-epicurus |
| t3a (함께한 시간이 가장 좋은 부분) | relation-alone-aristotle | relation-alone-epicurus |
| t11e (혼자 먹으면 외롭다) | relation-alone-aristotle | relation-alone-epicurus |
| t12a (내가 먼저 연락해 이어 간다) | relation-alone-aristotle | relation-friends-aristotle |
| t6d (나도 빨리 인정받고 싶다) | work-success-aristotle | work-success-jeong-yakyong |
| t9b (읽고 싶던 책·배우고 싶던 것) | work-rest-aristotle | work-rest-seneca |
| t13b (끌림은 내 뜻대로 안 된다) | relation-love-schopenhauer | relation-love-buddha |
| t16a (남의 반응은 내가 정할 수 없다) | relation-gaze-schopenhauer | anxiety-control-marcus-aurelius |
| t16b (사람들은 남한테 별 관심 없다) | relation-gaze-schopenhauer | 없음(맞는 카드 없음) |
| t16d (왜 반응이 없었는지 돌아본다) | relation-gaze-aristotle | relation-gaze-confucius |

## 시몬 베유 추가 (철학자 21명)

- **누구인가**: 시몬 베유(Simone Weil, 1909~1943). 1943년에 세상을 떠나 국내 저작권이 끝났다. 원문은 fr.wikisource에 있는 초판 스캔본(『신을 기다리며』 La Colombe 1950, 『뿌리내림』 Gallimard 1949)에서 직접 확인하고 번역했다.
- **명단**: `philosophers.json`에 넣었다.
  - 계열은 불교. 성향은 불교 42, 공동체 25, 실존 16, 염세 8, 스토아 7, 도가 2이다(예전 보관본 값 그대로).
  - `schools.json`의 불교 명단에도 넣었다.
- **카드 2장(초안)**: 아래 표 참고.
- **심화 초안**(`content/thinkers/simone-weil.json`): 주장 3개(주의 / 뿌리내림 / 노예의 낙인), 핵심 개념 3개, 생애 5줄.
- **초상은 실루엣으로 두었다.** 위키미디어 공용에 있는 사진 3장 모두 저작권 상태가 확실하지 않다.
  - 1943년 신분증 사진: PD-ID-France 표시가 있지만, 처음 공개된 시점을 알 수 없다.
  - 1921년 사진: 찍은 사람을 모르는데 PD-old-70으로 표시되어 있다.
  - 1942년 사진: 작자 미상 EU 규정을 근거로 들었지만 근거가 약하다.
  - 예전 보관본(1943년 신분증 사진 소묘)은 git 기록에 남아 있다(커밋 4d7b746 직전). 사용자가 승인하면 그것으로 되돌린다.
- **테스트 결과 분포**(`npm run simulate`, 무작위 답 20,000개): 21명 모두 결과로 나왔다. 가장 많은 사람은 쇼펜하우어 9.3%(10% 미만)이고, 베유가 9.2%로 2위다.

### 새 카드

| 카드 | 갈래 | 후킹 (라벨) | 발췌 (한국어) | 원문 · 위치 |
|---|---|---|---|---|
| relation-friends-simone-weil | 적당한 거리가 서로를 지킨다 | 우정은 거리를 두고 바라보는 기적 (직접 인용) | 우정은 양식처럼 꼭 필요한 존재를 다가가지 않고 거리를 두고 바라보기로 받아들이는 기적이다. | "L'amitié est le miracle par lequel un être humain accepte de regarder à distance et sans s'approcher l'être même qui lui est nécessaire comme une nourriture." 『신을 기다리며』 「신에 대한 암묵적 사랑의 형태들」 '우정', La Colombe판 203쪽 |
| work-meaning-simone-weil | 일은 자기실현 | 일에도 영혼이 깃들 수 있다 (해석) | 일의 영성으로 이루어진 문명은 사람이 우주에 가장 깊이 뿌리내린 상태일 것이다. | "Une civilisation constituée par une spiritualité du travail serait le plus haut degré d'enracinement de l'homme dans l'univers" 『뿌리내림』 2부 2장 끝, Gallimard판 89쪽 |

갈래 메모:

- '일은 자기실현' 갈래: 베유는 일을 삶의 중심에 둔다는 점에서는 마르크스와 같은 쪽이다. 하지만 '자기실현'보다 '자기를 비우고 주의를 쏟는 일'에 가깝다. 그래서 카드의 '이 요약이 놓친 것'에 그 차이를 적었다.
- '적당한 거리' 갈래: 쇼펜하우어의 거리는 다치지 않으려는 거리이고, 베유의 거리는 상대의 자유를 존중하는 거리다. 이 차이도 '이 요약이 놓친 것'에 적었다.
