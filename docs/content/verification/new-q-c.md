# 새 질문 C: 힘들 때 남에게 기대도 될까? (relation-lean) — 원문 대조 (2026-12-03)

근거: `docs/marketing/question-audit-2026-12.md` ②-5(고립·은둔 5.2%, 우울 증상 8.8%, 온기 '위로와 응원' 7.7%).
대조 방식은 `docs/content/verification-2026-12.md`와 같다. 공개 원전 본문을 내려받아 원문(original)을 글자 단위로 찾았고, 구두점·띄어쓰기·곧은/굽은 따옴표(' ’) 차이만 무시했다. 세 장 모두 **확인됨**.

## 질문
- 대주제: 관계(relation), id `relation-lean`, keyword '기대기'
- 갈리는 곳(divide): 기대는 일을 서로를 위한 일로 보느냐, 짐은 되도록 스스로 지고 기댈 곳은 믿어 두는 것으로 보느냐에서 갈린다.
- 갈래: `lean-on` 기대는 것도 서로를 위한 일(몽테뉴, 시몬 베유) / `carry-first` 짐은 스스로, 기댈 곳은 믿어 둔다(칸트)

## 대조표

| 카드 id | 원전 · 사이트 | 원문(original) | 결과 |
|---|---|---|---|
| relation-lean-montaigne | 에세 1권 28장 「우정에 대하여」, 보르도본 · [Wikisource Page 147](https://fr.wikisource.org/wiki/Page:Montaigne_-_Essais,_%C3%89d_de_Bordeaux,_1.djvu/147) | Si, en l'amitié dequoy je parle, l'un pouvoit donner à l'autre, ce seroit celuy qui recevroit le bien-fait, qui obligeroit son compagnon. | 확인됨 |
| relation-lean-simone-weil | 신을 기다리며(1950) 「학업의 올바른 사용에 대한 성찰」 · [Wikisource 스캔 126면](https://fr.wikisource.org/wiki/Page:Weil_-_Attente_de_Dieu,_1950.djvu/126) | La plénitude de l'amour du prochain, c'est simplement d'être capable de lui demander : « Quel est ton tourment ? » | 확인됨 |
| relation-lean-kant | 도덕 형이상학 2부 덕론 §46, 학술원판(AA) 6권 470쪽 29~32행 · [korpora.org](https://korpora.org/Kant/aa06/470.html) | Aber es ist doch auch eine große Last, sich an Anderer ihrem Schicksal angekettet und mit fremdem Bedürfniß beladen zu fühlen. | 확인됨 |

## 해설에 쓴 다른 대목(같은 원전에서 확인)
- 몽테뉴: '은혜, 의무, 고마움, 부탁, 감사'(bien faict, obligation, reconnoissance, priere, remerciement — Page 146), 디오게네스가 돈을 '달라'가 아니라 '돌려 달라'고 했다(il le redemandoit à ses amis, non qu'il le demandoit — Page 147), 보통 우정은 '고삐를 손에 쥐고'(la bride à la main — Page 146), 이런 우정은 드물다(combien elle est rare — 같은 장 앞부분).
- 베유: '불행한 사람에게는 … 주의를 기울여 줄 사람 말고는 필요 없다', '거의 기적'(presque un miracle), '따뜻함·동정만으로는 모자란다'(La chaleur, l'élan du cœur, la pitié n'y suffisent pas), 성배 전설 — 모두 스캔 126면.
- 칸트: '어려울 때의 친구는 얼마나 반가운가'(Ein Freund in der Noth, wie erwünscht ist er nicht — 470쪽 29행), 짐을 혼자 지고 숨기기도 하지만 어려울 때 도움을 믿을 수 있다(471쪽 3~6행), 속을 털어놓고 싶은 강한 욕구(§47, 471쪽 30~33행).

## 위치·라벨 메모
- 베유 쪽수 122는 이미 대조한 심화 인용(`content/thinkers/simone-weil.json`, 같은 쪽 바로 앞 문장)과 같은 쪽이다. 스캔 면 번호(126)와 인쇄 쪽수(122)는 4쪽 차이.
- 몽테뉴·베유는 후킹 어절이 발췌 번역에 같은 순서로 있어 '직접 인용'(`isDirectQuote` 통과). 몽테뉴 원문은 '내가 말하는 (완전한) 우정에서라면'이라는 조건문이라 limits에 '아주 드문 완전한 우정의 이야기'라고 밝혔다.
- 칸트 후킹 '짐은 혼자 지되, 기댈 곳은 믿어 둔다'는 470~471쪽의 흐름을 요약한 것이라 '해석'.

## 주제 민감도 처리
- 마음이 힘든 사람이 볼 수 있는 질문이라 단정·훈계, 의료·치료처럼 들리는 말을 쓰지 않았다.
- '혼자 견딘다' 쪽(칸트) 카드의 limits에 '숨기고 혼자 버티라는 말이 아니다'와 '주변 사람이나 전문 기관에 기대는 것도 방법이다'를 한 번만 넣었다. 베유 카드 limits는 '들어 줄 사람을 한 번 더 찾아보는 것도 방법'.

## 명단·상한
- 붓다(「선우경」 SN 45.2)·아리스토텔레스·에피쿠로스·세네카·마르쿠스 아우렐리우스(『명상록』 7.7 '도움받는 것을 부끄러워하지 말라'가 잘 맞아 보이지만 원문은 대조하지 않음)는 카드가 이미 4~5장이라 뺐다.
- 이 질문 뒤 카드 수: 몽테뉴 3 → 4, 시몬 베유 3 → 4, 칸트 2 → 3.
