# 미셸 푸코 추가: 원문·출처 대조 (2026-12-03)

지인 피드백(구조주의·후기구조주의가 빠졌다)에 따라 사용자가 아퀴나스·프로이트·푸코 추가를 결정(2026-12-03). 이 문서는 푸코(`michel-foucault`) 콘텐츠의 근거와 대조 결과다. 모든 콘텐츠는 **draft**.

## 저작권 처리
- 푸코는 1984년 사망 → 국내 보호 저작물(`copyright: "protected"`). 사르트르와 같은 규칙.
- 원문 인용은 카드·심화 항목마다 **한 문장 이내**(대부분 한 문장의 일부). 번역은 원문(프랑스어, 영어 대담은 영어)에서 직접 옮겼고 국내 번역본 문장을 쓰지 않았다.
- 실천(practices)·질문(ask)·흔들림(crisis)에는 원문을 싣지 않고 자기 말로 요약했다.
- 초상: 푸코 사진은 대부분 보호 중이고 PD·CC0가 확실한 원본을 찾지 않았다 → `content/portraits.json`에 넣지 않아 **실루엣**.

## 계열·성향 근거
- 계열: `existential`(화면 이름 '실존' → 성향 이름으로 바뀌는 중, id 그대로).
  - 근거: SEP 'Michel Foucault'(https://plato.stanford.edu/entries/foucault/, 직접 열어 확인) — 규율 권력이 '정상화하는 판단'과 시험으로 사람을 길들인다(3.4절), 권력은 억압만이 아니라 생산적이고 "권력이 있는 곳에 저항이 있다"(3.5절), 말년의 자기 배려·'존재의 미학', 자기는 만들어져야 하는 것(3.6·4절).
  - 7계열 중 '남이 정한 답을 의심하고 스스로를 만든다'는 실존 계열 설명과 가장 가깝다. **주의**: SEP 2절대로 푸코는 실존주의(특히 사르트르의 주체 중심)를 비판하며 자기 자리를 잡았다. 그래서 profileNote에 이 점을 적었다.
- 성향 `existential 60 · stoic 20 · epicurean 10 · community 6 · pessimist 4`
  - stoic 20·epicurean 10: 자기 배려·자기의 기술은 세네카·마르쿠스·에피쿠로스 학파 연구에서 왔다(『성의 역사 3』, 「자기에 대한 글쓰기」).
  - community 6: 감옥 정보 그룹 등 정치 참여는 했지만 공동체 규범을 좋은 삶의 바탕으로 보지 않고 의심했다.
  - pessimist 4: 권력에서 완전히 벗어난 바깥은 없다는 냉정한 시각.
  - 무작위 분포 시뮬레이션(`SHOW_DRAFTS=1 npm run simulate`, 2만 개): 푸코 4.6%, 22/22명 모두 나옴, 최대 9.7%. 다른 안(실존 50 + 넓게 퍼진 성향)은 푸코 7~11%로 끌어당겨 버림. 이 안에서도 사르트르 1.0% → 0.4%, 키르케고르 7.7% → 6.6%로 줄어든다(같은 계열이라). 카드가 승인돼야 배포 결과 후보가 된다(`resultCandidates`).

## 카드 대조표 (3장, 모두 draft)

| 카드 id | 질문·갈래 | 원문 | 출처·위치 | 결과 |
|---|---|---|---|---|
| relation-gaze-michel-foucault | 남의 시선 / 새 갈래 `gaze-inside` "시선은 이미 내 안에 있다" | il devient le principe de son propre assujettissement. | 『감시와 처벌』(1975) 3부 3장 「판옵티콘 체제」 | **부분 확인**: 같은 문장의 앞부분 "Celui qui est soumis à un champ de visibilité, et qui le sait, reprend à son compte les contraintes du pouvoir"가 프랑스 교육 자료 검색 결과에 있음. 인용한 끝부분은 공개 원전이 없어 글자 대조 못 함. 쪽수 미확인(초판 204쪽 무렵으로 흔히 인용) |
| work-success-michel-foucault | 성공의 기준 / 새 갈래 `question-the-norm` "그 기준이 어디서 왔는지 묻는다" | En un sens le pouvoir de normalisation contraint à l'homogénéité | 『감시와 처벌』 3부 2장 「바른 훈육의 수단」 '정상화하는 처벌' 절 끝 | **확인**: 프랑스어 위키인용집(https://fr.wikiquote.org/wiki/Michel_Foucault)에 같은 문장, 216쪽 표기(판본 불명확 — 초판과 Tel판 쪽수가 다름) |
| life-freedom-michel-foucault | 자유 / 새 갈래 `practice-of-freedom` "자유는 날마다 연습하는 것" | l'éthique est la forme réfléchie que prend la liberté. | 대담 「자유의 실천으로서 자기 배려의 윤리」(1984. 1. 20), 『말과 글』 4권 356번 | **확인(2차)**: 부퍼탈대 학위논문이 "La liberté est la condition ontologique de l'éthique. Mais l'éthique est la forme réfléchie que prend la liberté."를 『말과 글』 Quarto 2권 1531쪽으로 인용. 원본 대조 못 함 |

- 라벨: 세 장 모두 후킹이 발췌 번역의 어절과 다르므로 '직접 인용'이 아니다. 시선·자유는 같은 대목의 주장을 줄인 '의역', 성공은 오늘의 성공 공식에 적용한 '해석'.
- 갈래를 새로 만든 이유: 기존 갈래 이름이 푸코 주장과 어긋난다. '나만의 기준'(성공)은 기준을 내 안에서 찾는다는 뜻인데 푸코는 미리 주어진 참된 자기를 부정한다. 시선·자유도 기존 두 갈래(신경 쓰지 않기/돌아보기, 스스로 정한 법/선택의 무게) 어디에도 들어가지 않는다. 그래서 세 질문의 `divide` 문장도 세 갈래로 고쳤다.
- 질문 합치기(남의 시선 + 비교) 작업이 진행 중이다. 합친 뒤 질문 id가 바뀌면 시선 카드의 `question`·`id`·갈래를 그 id로 옮겨야 한다.
- 배치를 검토했지만 넣지 않은 곳: 일의 의미(work-meaning)·퇴사(work-quit) — 푸코의 노동 논의는 규율 비판이 중심이라 기존 갈래(자기실현/일 바깥의 삶, 내 몫/조건 따지기)에 억지로 붙게 됨. 비교(relation-compare) — 시험·서열 비판이 맞지만 시선 질문과 합쳐지는 중이라 한 장만 둠.

## 철학자 소개(ideas)·심화 인용

| 위치 | 원문 | 출처 | 결과 |
|---|---|---|---|
| ideas[1], 심화 claims[1] | Là où il y a pouvoir, il y a résistance | 『성의 역사 1: 앎의 의지』(1976) 4부 2장 「방법」 | **확인 못 함**(공개 원전 없음). SEP 3.5절의 영어 요약 "where there is power, there is always resistance too"와 뜻이 같음. 쪽수 미확인 |
| 심화 claims[0] | il devient le principe de son propre assujettissement | 『감시와 처벌』 3부 3장 | 위 카드와 같음(부분 확인) |
| 심화 claims[2] | But couldn't everyone's life become a work of art? | 영어 대담 「윤리의 계보학에 대하여」(1983), 드레퓌스·래비나우 2판 수록 | **확인(2차)**: 리에주대 자료가 같은 대목의 프랑스어 번역 "Mais la vie de tout individu ne pourrait-elle pas être une œuvre d'art ?"를 『말과 글』 326번 392쪽으로 인용(https://orbi.uliege.be/bitstream/2268/340389/). 영어 원문 글자는 다른 영어 논문들의 인용과 일치, 원서 쪽수 미확인 |
| ideas[0]·[2] | (자기 말 요약) | 『감시와 처벌』 3부 / 「윤리의 계보학에 대하여」·『성의 역사 3』 | 인용 아님 |

## 성장 콘텐츠

- practices
  - `foucault-p1` '정상' 기준의 출처 적기: 『감시와 처벌』 3부 2장(시험·정상화)을 바탕으로 한 '해석'.
  - `foucault-p2` 나만의 발췌 노트 쓰기: 「자기에 대한 글쓰기(L'écriture de soi)」(1983, 『말과 글』 4권 329번)의 휘폼네마타. 푸코가 휘폼네마타를 고백 일기와 다르다고 한 점을 limits에 적음. 『자기의 기술』(1982 세미나, 1988 출간)도 같은 글쓰기 실천을 다루지만 더 직접적인 「자기에 대한 글쓰기」를 근거로 함.
- ask: 질문 3개(시선·정상·자유 카드와 이어짐) + toOpposite(「계몽이란 무엇인가」(1984, 『말과 글』 4권 339번)의 '우리 자신에 대한 비판적 존재론', 해석).
- crisis: 1948년 전후 고등사범학교 시절.
  - 근거: 영어 위키백과 'Michel Foucault'의 각주(에리봉 1991 26쪽, 메이시 1993 27~28쪽, 밀러 1993 54~55쪽). 원서는 직접 대조하지 못함.
  - 확인한 사실: 1946년 고등사범학교 입학, 1948년 고비 뒤 아버지가 생트안 병원의 장 들레에게 보냄, 학교 의사가 동성애를 둘러싼 괴로움과 연결함, 1950년 교수 자격시험 낙방·1951년 합격, 1949년 심리학 학사·1952년 정신병리학 학위.
  - 표현: 청년 대상 서비스라 자해·자살 시도를 구체적으로 쓰지 않고 '위태로운 고비'로 적었다(선정적이지 않게). 위키백과도 1948년 시도를 'allegedly'로 적는다 → uncertain에 날짜·경위가 회고에 기댄다고 명시.

## 확인하지 못한 것(검수 때 볼 것)
1. 『감시와 처벌』·『앎의 의지』 인용 쪽수(보호 저작물, 공개 원전 없음). 도서관 Gallimard 초판으로 확인 필요.
2. 판옵티콘 문장 끝부분의 글자.
3. 영어 대담 원서 쪽수(Dreyfus & Rabinow 1983, 2판).
4. 전기 쪽수(에리봉·메이시 원서).
