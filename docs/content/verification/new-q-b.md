# 새 질문 B 원문 대조 (2026-12-03)

질문 2개(`work-ai`, `work-exam`)의 초안 카드 5장. 근거는 `docs/marketing/question-audit-2026-12.md` ② 2·4순위. 대조 방식은 `docs/content/verification-2026-12.md`와 같다: 사이트 본문을 내려받아 원문(original)을 글자 단위로 찾았고, 구두점·띄어쓰기 차이만 무시했다. 번역(ko)은 모두 원어에서 직접 옮겼다.

## 철학자 고르기

- 명단 21명 안에서, 지금 카드가 4장 이상인 사람(아리스토텔레스·에피쿠로스·쇼펜하우어 5장, 장자·세네카·붓다·니체·마르쿠스·루소 4장)은 뺐다. 그래서 감사 문서 후보 중 장자(기심 일화)와 세네카(『섭리에 대하여』)는 쓰지 않았다.
- 쓴 사람과 카드 수(이 PR 뒤): 마르크스 3 → 4, 칸트 2 → 3, 공자 3 → 4, 노자 3 → 4, 몽테뉴 3 → 4. 작가 A(결혼·하고 싶은 게 없음)가 노자·몽테뉴를 한 장씩 더 써도 5장 상한 안이다.
- 정약용은 '막힌 길' 갈래 후보였지만, 쓸 만한 편지(「두 아들에게(寄兩兒)」)가 이미 `work-late-jeong-yakyong`에 쓰여 있어 겹치지 않게 뺐다.
- AI 질문: 철학자가 AI를 말한 것처럼 쓰지 않았다. 마르크스는 19세기 공장 기계, 칸트는 가격과 존엄의 구분이며, 해설에서 'AI'는 "그의 눈으로 보면"처럼 적용임을 밝힌 문장에만 나온다.

## 카드 대조표

| 카드 id | 원전 · 사이트 | 결과 | 메모 |
|---|---|---|---|
| work-ai-marx | 자본 1권 4편 13장 5절 · [zeno.org(MEW 23)](http://www.zeno.org/Philosophie/M/Marx,+Karl/Das+Kapital/I.+Band%3A+Der+Produktionsproze%C3%9F+des+Kapitals/IV.+Die+Produktion+des+relativen+Mehrwerts/13.+Maschinerie+und+gro%C3%9Fe+Industrie/5.+Kampf+zwischen+Arbeiter+und+Maschine) | 확인됨 | 'Es bedarf Zeit und Erfahrung, bevor … übertragen lernt.' 그대로 있음(주석 598 앞). 쪽수: zeno의 MEW 쪽 표시 [451] 뒤에 오는 문단이라 452쪽. 해설의 '같은 기계가 노동 시간을 줄일 수도, 하루를 늘릴 수도'는 같은 장 6절('die Maschinerie an sich betrachtet die Arbeitszeit verkürzt, während sie kapitalistisch angewandt den Arbeitstag verlängert', [zeno.org](http://www.zeno.org/Philosophie/M/Marx,+Karl/Das+Kapital/I.+Band%3A+Der+Produktionsproze%C3%9F+des+Kapitals/IV.+Die+Produktion+des+relativen+Mehrwerts/13.+Maschinerie+und+gro%C3%9Fe+Industrie/6.+Die+Kompensationstheorie+bez%C3%BCglich+der+durch+Maschinerie+verdr%C3%A4ngten+Arbeiter)에서 확인)에 기댄 것(발췌로는 안 씀) |
| work-ai-kant | 도덕 형이상학의 기초 놓기 2절 · [korpora.org AA IV 434](https://korpora.org/kant/aa04/434.html) | 확인됨 | 434쪽 32~34행. 한계에 쓴 'Geschicklichkeit und Fleiß im Arbeiten haben einen Marktpreis'는 [435쪽 9행](https://korpora.org/kant/aa04/435.html)에서 확인 |
| work-exam-confucius | 논어 자한 19 · [Wikisource](https://zh.wikisource.org/wiki/論語/子罕第九) | 확인됨 | 사이트 번호 '九之十九'. 배경의 성문지기 일화('是知其不可而爲之者與')는 [「헌문」](https://zh.wikisource.org/wiki/論語/憲問第十四) 十四之四一(판에 따라 40·41)에서 확인 |
| work-exam-laozi | 도덕경 44장 · [Wikisource(왕필본)](https://zh.wikisource.org/wiki/道德經_(王弼本)) | 확인됨 | '知足不辱，知止不殆，可以長久。' 해설의 세 물음(名與身孰親? 身與貨孰多? 得與亡孰病?)과 '甚愛必大費，多藏必厚亡'도 같은 장에서 확인 |
| work-exam-montaigne | 에세 3권 13장 · [Wikisource(보르도본)](https://fr.wikisource.org/wiki/Essais/Livre_III/Chapitre_13) | 확인됨(카드는 철학자당 5장 상한으로 `content/_excluded/cards/`에 보관, 2026-12-03) | 'Quoy, avez vous pas vescu ? C'est non seulement la fondamentale mais la plus illustre de vos occupations.' 원전 철자 그대로. 해설의 두 인용('je n'ay rien faict d'aujourd'huy', 'Si on m'eust mis au propre des grands maniements, j'eusse montré ce que je sçavoy faire')도 바로 앞뒤에 있음. 같은 장의 다른 구절을 `work-rest-montaigne`이 쓰지만 겹치지 않음 |

## 라벨

| 카드 | 후킹 | 라벨 | 이유 |
|---|---|---|---|
| work-ai-marx | 기계와 기계를 쓰는 방식은 다르다 | 의역 | 발췌 문장(구별하기까지 시간이 걸린다)을 주장 형태로 바꿈 |
| work-ai-kant | 대신할 것이 없는 것은 존엄을 지닌다 | 직접 인용 | 후킹 어절이 발췌 번역에 같은 순서로 모두 있음(`isDirectQuote` 통과) |
| work-exam-confucius | 멈춘 것도 나아간 것도 나다 | 의역 | 두 비유를 한 문장으로 줄임 |
| work-exam-laozi | 멈출 줄 알면 위태롭지 않다 | 직접 인용 | 知止不殆 그대로 |
| work-exam-montaigne | 살아온 것이 가장 빛나는 일이다 | 의역 | 되묻는 문장을 평서문으로 바꿈 |

## 확인 못 한 것

- 배경의 전기 사실(공자의 주유, 몽테뉴의 시장 두 차례, 칸트 『순수이성비판』 1781년)은 일반 전기 사실로 원전 대조 대상이 아니다.
- ~~마르크스 MEW 쪽수는 zeno.org의 쪽 표시로 판단했다(종이책 대조는 못 함).~~ → 12/4 [MEW 23(Dietz) 스캔, Internet Archive](https://archive.org/details/Marx_Engels_Werke_MEW)(`mew_band23`) 452쪽에서 'Es bedarf Zeit und Erfahrung, bevor der Arbeiter die Maschinerie von ihrer kapitalistischen Anwendung unterscheiden … übertragen lernt.'(주석 195 앞)를 화면으로 확인. zeno.org 쪽 표시와 같다. (MEW 인쇄본의 주석 번호는 195, 기존 기록의 598은 zeno.org 표기)
