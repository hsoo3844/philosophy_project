# 숨은 질문 되살리기 (2026-12-16, 사용자 검수용)

활성 철학자 10명(`src/lib/people/active.ts`)만 남기면, 활성 카드가 있는 갈래가 2개 미만인 질문 16개가 숨는다(`activeContent`). 이 16개에 활성 10명 안에서 **이미 카드가 있는 갈래와 다른 갈래**의 카드 초안을 썼다. 원전 근거가 약한 갈래는 비워 두었다.

- 새 카드 12장, 모두 초안(`draft`). 원문은 모두 원어에서 직접 번역했고, 원전 페이지를 새로 받아 글자 단위로 대조했다.
- 12장을 모두 승인하면 보이는 질문이 12개에서 23개로 는다(11개 열림). 보류는 5개(work-quit, anxiety-effort, anxiety-anger, life-human, life-freedom).
- 사용자 결정(12/16) 반영: 1인 카드 상한은 9장, 붓다 카드는 추려서 2장을 뺐다, 검수 주의 카드는 "최대한 보수적으로" 뺐다.
- 반영 방법: 카드 승인과 함께 병합한다. 코드 변경은 없다(상한 상수만 바뀜).
- 상세 대조: [A 묶음](verification/revive-2026-12-16-a.md) · [B 묶음](verification/revive-2026-12-16-b.md)

## 1. 숨은 질문 16개

'남은 활성 관점'은 지금 승인된 활성 카드가 있는 갈래다.

| 질문 | 남은 활성 관점 | 빈 갈래 | 활성 10명 중 원전 근거 후보 | 판정 |
|---|---|---|---|---|
| work-meaning | 일 밖에서 삶을 찾아라(에피쿠로스) | `self-realization` 일은 자기실현 | 프로이트 『문명 속의 불만』 2장 각주 | 채택 |
| work-rest | 쉬기만 하면 권태(쇼펜하우어) | `rest-as-end` 쉬는 것이 목적 | 에피쿠로스 『바티칸 격언집』 14 · 니체 『인간적인』 1권 283 | 에피쿠로스 채택 |
| work-quit | 없음 | `do-your-part` · `check-conditions` | 노자 64장 · 공자 「선진」 23 | **보류** |
| work-ai | 나는 쓸모로 매겨지는 값이 아니다(칸트) | `machine-use` 쓰는 방식을 묻는다 | 니체 『방랑자와 그의 그림자』 220 · 프로이트 '보철 신' | 니체 채택 |
| relation-love | 사랑은 충동·집착(붓다·프로이트) | `love-as-art` · `love-as-longing` | 니체 『즐거운 학문』 334 | love-as-art 채택, love-as-longing 보류 |
| relation-friends | 적당한 거리(쇼펜하우어) | `few-deep` 깊은 친구 몇 | 붓다 상윳따 45.2 · 공자 「계씨」 4 | 붓다 채택 |
| relation-family | 공경하며 부드럽게(공자·정약용) | `own-plan` 내 길은 내가 | 칸트 『도덕 형이상학』 §30 · 니체 『교육자로서의 쇼펜하우어』 1 | 칸트 채택 |
| relation-breakup | 슬픔을 알맞게 겪는다(프로이트) | `let-go` · `love-as-ladder` | 붓다 숫타니파타 4.6 | let-go 채택, love-as-ladder 보류 |
| relation-marriage | 결혼보다 내가 먼저(니체) | `marriage-deepens` · `marriage-friendship` | 쇼펜하우어 『의지와 표상으로서의 세계』 2권 44장 | marriage-friendship 채택 |
| relation-lean | 짐은 스스로(칸트) | `lean-on` 기대는 것도 서로를 위한 일 | 붓다 율장 대품 8.26 · 에피쿠로스 『바티칸 격언집』 34 | 붓다 채택 |
| anxiety-anger | 분노는 멈춰야 할 광기(붓다) | `right-anger` 알맞게 화내라 | 공자 「옹야」 2 | **보류**(12/16 보수적으로 뺌) |
| anxiety-sad | 없음 | `let-it-out` · `next-move` · `bear-well` | 칸트 『인간학』 §79 · 붓다 상윳따 36.6 | let-it-out · bear-well 채택 |
| anxiety-effort | 오늘 할 일을 미루지 않는다(정약용) | `attention-not-strain` · `conditions` | 붓다 앙굿따라 6.55 「소나 경」 · 노자 24장 | **보류** |
| life-death | 죽음은 아무것도 아니다(에피쿠로스) | `rehearse-death` · `death-as-season` | 쇼펜하우어 2권 41장 · 붓다 앙굿따라 6.19 | death-as-season 채택 |
| life-human | 사람은 굽은 나무(칸트·프로이트) | `born-good` 본래 선한데 세상이 망친다 | 노자 28 · 55 · 18장 | **보류**(12/16 보수적으로 뺌) |
| life-freedom | 없음 | `self-law` · `condemned-free` · `practice-of-freedom` | 칸트 『기초 놓기』 3절 · 니체 『우상의 황혼』 「편력」 38 | **보류**(니체를 빼면 칸트 1장으로는 안 열림) |

## 2. 새 카드 12장

| 질문 | 카드 | 갈래 | 후킹 | 인용 수준 | 원문 위치 | 원전 |
|---|---|---|---|---|---|---|
| work-meaning | `work-meaning-sigmund-freud` | `self-realization` | 일은 스스로 고른 것일 때 특별한 만족을 준다 | 직접 인용 | 『문명 속의 불만』 2장 각주, GW 14권 438쪽 | [archive.org](https://archive.org/details/freud-1948-gw-14) |
| work-rest | `work-rest-epicurus` | `rest-as-end` | 우리는 저마다 바쁜 채로 죽는다 | 직접 인용 | 『바티칸 격언집』 14번 | [Perseids](https://cts.perseids.org/read/greekLit/tlg0537/tlg014/1st1K-grc1/14) |
| work-ai | `work-ai-nietzsche` | `machine-use` | 기계는 다루는 사람의 생각을 잠재운다 | 의역 | 『방랑자와 그의 그림자』 220절 | [zeno.org](http://www.zeno.org/Philosophie/M/Nietzsche,+Friedrich/Menschliches,+Allzumenschliches/Zweiter+Band/Zweite+Abteilung%3A+Der+Wanderer+und+sein+Schatten/220.+Reaktion+gegen+die+Maschinen-Kultur) |
| relation-love | `relation-love-nietzsche` | `love-as-art` | 사랑도 배워야 한다 | 직접 인용 | 『즐거운 학문』 4권 334절 | [zeno.org](http://www.zeno.org/Philosophie/M/Nietzsche,+Friedrich/Die+fr%C3%B6hliche+Wissenschaft/Viertes+Buch.+Sanctus+Januarius/334.+Man+mu%C3%9F+lieben+lernen) |
| relation-friends | `relation-friends-buddha` | `few-deep` | 좋은 벗은 절반이 아니라 전부다 | 의역 | 상윳따 니까야 45.2 「절반 경」 | [SuttaCentral](https://suttacentral.net/sn45.2/pli/ms) |
| relation-family | `relation-family-kant` | `own-plan` | 스스로 살아갈 수 있으면 자기 자신의 주인이다 | 의역 | 『도덕 형이상학』 「법론」 §30, AA VI 282 | [korpora.org](https://korpora.org/Kant/aa06/282.html) |
| relation-breakup | `relation-breakup-buddha` | `let-go` | 붙잡아 둔 것은 헤어지게 되어 있다 | 직접 인용 | 숫타니파타 4.6 「늙음 경」 805게 | [SuttaCentral](https://suttacentral.net/snp4.6/pli/ms) |
| relation-marriage | `relation-marriage-schopenhauer` | `marriage-friendship` | 사랑이 꺼진 뒤에 우정이 남는다 | 해석 | 『의지와 표상으로서의 세계』 2권 44장 | [zeno.org](http://www.zeno.org/Philosophie/M/Schopenhauer,+Arthur/Die+Welt+als+Wille+und+Vorstellung/Zweiter+Band/Erg%C3%A4nzungen+zum+vierten+Buch/44.+Metaphysik+der+Geschlechtsliebe) |
| relation-lean | `relation-lean-buddha` | `lean-on` | 서로 돌보지 않으면 누가 돌보겠는가 | 직접 인용 | 율장 대품 8장 26절 | [SuttaCentral](https://suttacentral.net/pli-tv-kd8/pli/ms) |
| anxiety-sad | `anxiety-sad-kant` | `let-it-out` | 울음은 아픔을 덜어 준다 | 의역 | 『실용적 관점에서 본 인간학』 §79, AA VII 262 | [korpora.org](https://korpora.org/Kant/aa07/262.html) |
| anxiety-sad | `anxiety-sad-buddha` | `bear-well` | 슬픔은 두 번째 화살이다 | 해석 | 상윳따 니카야 36.6 「화살 경」 | [SuttaCentral](https://suttacentral.net/sn36.6/pli/ms) |
| life-death | `life-death-schopenhauer` | `death-as-season` | 어리석은 잎이여, 어디로 가려느냐 | 직접 인용 | 『의지와 표상으로서의 세계』 2권 41장 | [zeno.org](http://www.zeno.org/Philosophie/M/Schopenhauer,+Arthur/Die+Welt+als+Wille+und+Vorstellung/Zweiter+Band/Erg%C3%A4nzungen+zum+vierten+Buch/41.+Ueber+den+Tod+und+sein+Verh%C3%A4ltni%C3%9F+zur+Unzerst%C3%B6rbarkeit+unsers+Wesens+an+sich) |

같이 바뀌는 것:
- `content/topics.json`: 12장의 철학자를 해당 갈래 명단에 넣었다. 갈래 이름과 divide는 그대로 두었다.
- 승인할 때 함께 적용되는 테스트 echo 6곳(`content/pending-on-approve.json`): 숨긴 카드를 가리키거나 비어 있는 선택지를 뜻이 맞는 새 카드로 바꾼다. 점수와 문항은 바꾸지 않는다.

| 선택지 | 지금 echo(숨김) | 승인 후 | 맞는 까닭 |
|---|---|---|---|
| t1a 잘 쉬었다. 푹 쉬는 것도 주말을 잘 보낸 거다 | work-rest-montaigne | work-rest-epicurus | 여가를 미루지 않는다 |
| t5a 내가 잘하고 보람 느끼는 일을 찾아서 할 것 같다 | work-meaning-marx | work-meaning-sigmund-freud | 스스로 고른 일의 만족 |
| t6b 진짜 친한 한두 명이랑 맛있는 거 먹으러 간다 | relation-friends-montaigne | relation-friends-buddha | 수보다 좋은 벗과 가까이함 |
| t20d 좋은 인연도 언젠가 변하니 너무 붙잡지 않으려 한다 | 없음(아래 붓다 카드 정리로 비움) | relation-breakup-buddha | 붙잡아 둔 것은 헤어지게 되어 있다 |
| t22b 내 인생이니 결국 내가 고르고, 결과도 내가 책임진다 | relation-family-sartre | relation-family-kant | 자립하면 자기 자신의 주인 |
| t24c 태어나고 떠나는 것도 계절이 바뀌는 일처럼 받아들인다 | life-death-zhuangzi | life-death-schopenhauer | 지는 잎과 새잎 |

뜻이 맞지 않아 잇지 않은 것: t8a · t16a(해당 카드 보류), t8b(결과도 내 몫), t7a · t15a(차분히 말한다), t19a(털어놓는다, 붓다의 아픈 비구 돌봄과는 다름), t14a · t14b(이별, 새 붓다 카드와 결이 다름). 이 밖에 anxiety-sad와 relation-lean 질문에 연결된 테스트 선택지는 없다.

## 3. 보류

| 질문 · 갈래 | 후보 | 보류 이유 |
|---|---|---|
| work-quit `do-your-part` | 노자 64장 "慎終如始，則無敗事"(원문 대조 완료) | 갈래('일어나 내 몫을 한다')와 근거가 약하다. 노자는 9장에서 '공을 이루면 물러난다'고 했다. |
| work-quit `check-conditions` | 공자 「선진」 23 "以道事君，不可則止"(원문 대조 완료) | 근거는 맞다. 그러나 노자를 빼면 공자 1장만으로는 질문이 열리지 않아, 상한만 늘리는 카드는 넣지 않았다. |
| anxiety-effort `attention-not-strain` | 붓다 앙굿따라 6.55 「소나 경」(원문 대조 완료) | 가장 맞는 후보지만 붓다 쏠림 때문에 뺐다. 노자 24장은 '주의를 모은다'에 해당하는 말이 없다. |
| anxiety-anger `right-anger` | 공자 「옹야」 2 "不遷怒"(원문 대조 완료) | '알맞게 화내라'는 공자의 말이 아니라 정이 · 주희의 풀이에 기댄다. 12/16 사용자 결정 "최대한 보수적으로 해 빼"에 따라 뺐다. |
| life-human `born-good` | 노자 28장 "復歸於嬰兒"(원문 대조 완료) | 노자는 '선하다'고 하지 않았고, 망치는 쪽도 '사회'가 아니라 '인위'다. 같은 결정으로 뺐다. |
| life-freedom `practice-of-freedom` | 니체 『우상의 황혼』 「편력」 38(원문 대조 완료) | '날마다 연습'보다 '끝없는 쟁취'에 가깝고, 전쟁 · 여성 비하 문맥과 붙어 있다. 같은 결정으로 뺐다. |
| life-freedom `self-law` | 칸트 『기초 놓기』 3절(원문 대조 완료) | 근거는 맞다. 그러나 니체를 빼면 칸트 1장만으로는 질문이 열리지 않아, 상한만 늘리는 카드는 넣지 않았다. |
| relation-love `love-as-longing` | — | 활성 10명 안에 맞는 원문이 없다(니체 『즐거운 학문』 14는 결론이 우정이다). |
| relation-breakup `love-as-ladder` | — | 활성 10명 안에 맞는 원문이 없다. |
| 그 밖의 빈 갈래(`next-move` · `condemned-free` · `rehearse-death` · `marriage-deepens` · `conditions`) | — | 질문은 이미 열리므로 억지로 채우지 않았다. 후보와 이유는 B 문서에 있다. |

## 4. 붓다 카드 정리 (12/16 사용자 결정 "붓다의 내용은 추려서 1 2개 빼면")

이미 공개된 붓다 카드 5장 가운데 2장을 `content/_excluded/cards/`로 옮겼다. 빼도 숨는 질문이 없도록, 같은 갈래에 다른 활성 철학자가 있어 겹치는 카드만 골랐다.

| 카드 | 고른 이유 |
|---|---|
| `relation-love-buddha` ('사랑하는 것에서 슬픔이 생긴다') | 같은 갈래(love-as-drive)에 프로이트가 있다. 새 붓다 이별 카드('붙잡아 둔 것은 헤어지게 되어 있다')와 말이 겹친다. |
| `relation-alone-buddha` ('무소의 뿔처럼 혼자서 가라') | 같은 갈래(complete-alone)에 쇼펜하우어가 있다. 새 붓다 벗 카드('좋은 벗은 전부다')와 서로 반대로 읽힌다. |
| 남긴 것: `anxiety-anxiety-buddha` | 같은 갈래(calm)에 원효가 있어 겹치지만, 테스트 echo 4곳과 ask가 걸려 있어 남겼다. |
| 남긴 것: `relation-forgive-buddha` | 빼면 그 질문의 갈래가 1개가 되어 질문이 숨는다. |
| 남긴 것: `anxiety-anger-buddha` | 공자 카드를 빼서 질문이 이미 숨으므로 대상에서 뺐다. |

같이 정리한 곳(점수 · 문항은 그대로):
- 테스트 echo: t2a(답장에 매달리는 내 마음부터 알아차린다) → `anxiety-anxiety-buddha`, t6d(서운한 마음을 가만히 지켜본다) → `anxiety-anxiety-buddha`, t20d → 비움(승인 대기로 `relation-breakup-buddha`).
- topics.json: relation-love > love-as-drive, relation-alone > complete-alone에서 buddha를 뺐다.
- 개념 풀이 '갈애'(tanha): 이 말이 나오는 카드가 relation-love-buddha뿐이라 함께 `_excluded/concepts-tanha.json`으로 옮겼다.
- `content/ask/buddha.json` buddha-a1: 카드 연결(cardId)만 뺐다(질문 · 근거는 그대로).
- 검사가 잡은 참조: `docs/ai/eval-set.jsonl` e22 · e24의 기대 카드, `scripts/carousel.tsx` p15 · p18(카드 3장 → 2장).
- 되돌리는 법: `content/_excluded/README.md`.

## 5. 사람별 카드 수(초안 포함)

| 철학자 | 전 | 이번 | 후 |
|---|---|---|---|
| 붓다 | 5 | +4 −2 | 7 |
| 니체 | 5 | +2 | 7 |
| 칸트 | 5 | +2 | 7 |
| 쇼펜하우어 | 5 | +2 | 7 |
| 프로이트 | 5 | +1 | 6 |
| 에피쿠로스 | 5 | +1 | 6 |
| 공자 | 5 | 0 | 5 |
| 노자 | 5 | 0 | 5 |
| 정약용 | 5 | 0 | 5 |
| 원효 | 3 | 0 | 3 |

1인 카드 상한은 12/16 사용자 결정으로 9장이다(`validate.ts`의 `MAX_CARDS_PER_PHILOSOPHER`).

## 6. 남은 확인

- 승인 전 노출: `activeContent`는 갈래를 셀 때 초안 카드도 센다. 그래서 이 PR이 develop에 들어가면, 승인 전에도 질문 10개가 기존 카드 1장만으로 열린다(초안까지 세면 보이는 질문 22개, 모두 승인하면 23개). 그래서 카드 승인과 함께 병합한다.
- 공개에서 빠진 두 붓다 카드의 카드 이미지(`public/card/relation-love-buddha.jpg` · `relation-alone-buddha.jpg`)는 지우지 않았다. 검사는 통과한다.
