# 카드 적은 철학자 보강: 원문 대조 (2026-12-04, 초안)

사용자 지시(12/4): 결과로 나왔을 때 근거 카드가 1~2장뿐인 철학자를 보강한다. 이 PR의 카드 8장은 모두 `draft`이고 사용자 검수 뒤 공개한다. 카드 5장 상한(초안 포함)을 지켰다.

## 1. 조사: 결과 비율 대비 카드 수

무작위 답 20,000개(`simulateDistribution`, 배포 기준 결과 후보 = 공개 카드 1장 이상, 12/4 main 기준). '비율/카드' = 결과 비율(%) ÷ 공개 카드 수, 클수록 결과로 자주 나오는데 근거 카드가 적다. 성장 콘텐츠(실천·묻는 질문·흔들림)는 24명 모두 있다.

| 순 | 철학자 | 결과 비율 | 공개 카드(전) | 비율/카드 | 이번 보강 | 카드(후) |
|---|---|---|---|---|---|---|
| 1 | 원효 | 3.8% | 1 | 3.75 | +1 성공 | 2 |
| 2 | 루소 | 8.8% | 3 | 2.93 | +2 혼자·돈 | 5 |
| 3 | 소크라테스 | 5.8% | 2 | 2.88 | +2 죽음·용서 | 4 |
| 4 | 장자 | 8.9% | 4 | 2.23 | +1 친구 | 5 |
| 5 | 프로이트 | 8.2% | 4 | 2.06 | +1 사람의 본성 | 5 |
| 6 | 붓다 | 7.2% | 4 | 1.80 | +1 분노 | 5 |
| 7 | 시몬 베유 | 6.8% | 4 | 1.69 | — | 4 |
| 8 | 토마스 아퀴나스 | 5.0% | 3 | 1.67 | — (다음 순서) | 3 |
| 9 | 키르케고르 | 6.5% | 4 | 1.63 | — | 4 |
| 10 | 푸코 | 4.8% | 3 | 1.59 | — | 3 |
| 11 | 세네카 | 6.1% | 4 | 1.54 | — | 4 |
| 12 | 몽테뉴 | 7.3% | 5 | 1.47 | 상한 | 5 |
| 13~ | 쇼펜하우어 3.7·에피쿠로스 3.5·니체 3.1·칸트 2.2·마르쿠스 2.2·플라톤 1.6·노자 2.1·아리스토텔레스 0.8·공자 0.7·마르크스 0.4·사르트르 0.3·정약용 0.2% | | 2~5 | 0.75 이하 | — | |

다음에 보강할 후보(이번에 안 넣음): 아퀴나스(3장) — 용서 `uprightness`(II-II q.108 정당한 응징) 또는 죽음, 베유(4장) — 불안·자유, 푸코(3장, 보호 저작물이라 한 문장 이내), 키르케고르·세네카(4장).

## 2. 대조 방법
- 원전 페이지를 이번에 새로 내려받아 태그를 지운 본문에서 원문(original)을 글자 단위로 찾았다(구두점·띄어쓰기·대소문자, 팔리어 ṃ/ṁ, `&`/`et`, OCR 줄 끝 하이픈은 무시 — verification-2026-12.md와 같은 기준). 8개 모두 찾음.
- 번역은 원어에서 직접 했다(기존 번역본 문장을 쓰지 않음). 8명 모두 저작권 만료(프로이트 1939년 사망).

## 3. 결과: 8개 모두 확인됨

| 카드 | 원문 | 위치 · 원전 | 번역(발췌) | 인용 수준 | 결과 |
|---|---|---|---|---|---|
| work-success-wonhyo | 心外無法，胡用別求？我不入唐。 | 찬녕 『송고승전』 권4 「의상전」 · [CBETA T50n2061 p0729a14–15](https://cbdata.dila.edu.tw/stable/juans?work=T2061&juan=4) | 마음 밖에 법이 없는데 어찌 따로 구하겠는가? 나는 당나라에 가지 않겠다. | 의역 | 확인됨 |
| relation-alone-rousseau | De rien d’extérieur à soi, de rien sinon de soi-même & de sa propre existence, tant que cet état dure on se suffit à soi-même, comme Dieu. | 『고독한 산책자의 몽상』 다섯째 산책 · [fr.wikisource](https://fr.wikisource.org/wiki/Les_R%C3%AAveries_du_promeneur_solitaire/Cinqui%C3%A8me_Promenade) (1782 Genève판 전집 10권 스캔 대조본) | 바깥의 무엇도 아닌 자기 자신과 자기 존재만을 누린다. 그동안 사람은 신처럼 스스로 충분하다. | 직접 인용 | 확인됨 |
| work-money-rousseau | L’argent qu’on possède est l’instrument de la liberté ; celui qu’on pourchasse est celui de la servitude. | 『고백록』 1부 1권 끝부분 · [fr.wikisource](https://fr.wikisource.org/wiki/Les_Confessions_(Rousseau)/Livre_I) (Launette 1889판 스캔 대조본) | 가진 돈은 자유의 도구이고, 쫓는 돈은 예속의 도구다. | 직접 인용 | 확인됨 |
| life-death-socrates | τὸ γάρ τοι θάνατον δεδιέναι, ὦ ἄνδρες, οὐδὲν ἄλλο ἐστὶν ἢ δοκεῖν σοφὸν εἶναι μὴ ὄντα· δοκεῖν γὰρ εἰδέναι ἐστὶν ἃ οὐκ οἶδεν. | 플라톤 『소크라테스의 변명』 29a · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0169:text=Apol.:page=29) | 여러분, 죽음을 두려워하는 것은 지혜롭지 않으면서 지혜롭다고 여기는 것이다. 모르는 것을 안다고 여기니까. | 의역 | 확인됨(Perseus 쌍점 → 위점) |
| relation-forgive-socrates | οὔτε ἄρα ἀνταδικεῖν δεῖ οὔτε κακῶς ποιεῖν οὐδένα ἀνθρώπων, οὐδ᾽ ἂν ὁτιοῦν πάσχῃ ὑπ᾽ αὐτῶν. | 플라톤 『크리톤』 49c · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0169:text=Crito:page=49) | 그러니 무슨 일을 당하더라도, 누구에게든 부당하게 되갚거나 해를 입혀서는 안 된다. | 의역 | 확인됨 |
| relation-friends-zhuangzi | 且君子之交淡若水，小人之交甘若醴；君子淡以親，小人甘以絕。 | 『장자』 「산목」 · [Wikisource 중문판](https://zh.wikisource.org/wiki/%E8%8E%8A%E5%AD%90/%E5%B1%B1%E6%9C%A8) | 군자의 사귐은 물처럼 담백하고 소인의 사귐은 단술처럼 달다. 군자는 담백해서 가깝고 소인은 달아서 끊어진다. | 직접 인용 | 확인됨(첫 글자 且 '또' 뺌) |
| life-human-sigmund-freud | Homo homini lupus; wer hat nach allen Erfahrungen des Lebens und der Geschichte den Mut, diesen Satz zu bestreiten? | 『문명 속의 불만』 5장, GW 14권 471쪽 · [Internet Archive `freud-1948-gw-14`](https://archive.org/details/freud-1948-gw-14) OCR + 쪽 머리 | 사람은 사람에게 늑대다. 삶과 역사의 온갖 경험을 겪고도 이 말을 반박할 용기가 누구에게 있겠는가? | 직접 인용 | 확인됨(OCR '}/omo' = Homo) |
| anxiety-anger-buddha | yo ve uppatitaṃ kodhaṃ, rathaṃ bhantaṃva vāraye; tamahaṃ sārathiṃ brūmi, rasmiggāho itaro jano. | 『법구경』 17장 「분노」 222게 · [SuttaCentral(bilara) dhp221-234](https://suttacentral.net/dhp221-234/pli/ms) | 치솟은 분노를 내달리는 수레처럼 세우는 사람, 나는 그를 마부라 부른다. 다른 이는 고삐만 쥐었을 뿐이다. | 의역 | 확인됨(ṁ → ṃ, 기존 카드 표기) |

인용 수준: '직접 인용' 4장은 후킹 어절이 발췌 번역에 같은 순서로 모두 있다(`isDirectQuote` 통과). 프로이트의 'Homo homini lupus'는 플라우투스에서 온 옛말을 프로이트가 인용한 것이라 limits에 적었다.

## 4. 해설·배경이 기대는 본문(원문 인용은 아님)
- 원효: 같은 대목 앞부분(土龕으로 알고 묵음 → 아침에 古墳骸骨 곁 → 비로 하룻밤 더 → 鬼物爲怪 → 心生故種種法生，心滅故龕墳不二 → 却携囊返國，湘乃隻影孤征). '해골 물' 장면은 이 대목에 없음을 확인. **같은 이야기를 기존 불안 카드(anxiety-anxiety-wonhyo)도 쓴다** — 그 카드는 '마음이 지어낸다'(心生…不二), 이 카드는 그다음 '따로 구하지 않는다'(心外無法…我不入唐). 원효 자신의 저술(『대승기신론소』 등)은 이번에 원문을 찾아보지 않았고, 이미 대조한 전기를 다시 썼다.
- 루소 몽상: 같은 산책 앞부분 'aucune ne m’a rendu si véritablement heureux'(생피에르섬), 'On ne m’a laissé passer gueres que deux mois … avec ma compagne'(두 달, 동반자와 함께 → limits), 'un état fugitif qui nous laisse encore le cœur inquiet & vide'(즐거움은 불안하고 빈 마음을 남김), 'Il faut que le cœur soit en paix'·'la plupart des hommes … connaissent peu cet état'(limits). 1765년·책이 불태워짐(『에밀』 1762 파리·제네바)은 통설.
- 루소 고백록: 같은 단락 'J’adore la liberté ; j’abhorre la gêne, la peine, l’assujettissement', 'je serre bien et ne convoite rien', 'le plaisir d’avoir ne vaut pas la peine d’acquérir', 'Mon désintéressement n’est donc que paresse'(limits), 'ma situation précaire me tient en crainte'(limits), 'le tic des avares'(배경 '인색해 보일 수 있는').
- 소크라테스 변명: 29a 앞부분(신탁을 따르지 않고 죽음을 두려워해 자리를 떠난다면 신을 믿지 않는다고 재판받아 마땅), 29b 'πρὸ οὖν τῶν κακῶν ὧν οἶδα ὅτι κακά ἐστιν, ἃ μὴ οἶδα εἰ καὶ ἀγαθὰ ὄντα τυγχάνει οὐδέποτε φοβήσομαι οὐδὲ φεύξομαι'. limits의 '꿈 없는 잠이거나 옮겨 가는 일'은 40c–e(이번에 페이지를 열지 않음, 통용 내용).
- 소크라테스 크리톤: 49a–c 단계(ἀδικεῖν은 결코 좋지도 아름답지도 않다 → 당해도 ἀνταδικεῖν 안 됨, ὡς οἱ πολλοὶ οἴονται → κακῶς ποιεῖν = ἀδικεῖν), 49d 'ὀλίγοις τισὶ ταῦτα καὶ δοκεῖ καὶ δόξει'(동의하는 사람이 앞으로도 적다).
- 장자 산목: 같은 단락(공자 再逐於魯… 親交益疏，徒友益散 → 林回棄千金之璧，負赤子而趨 → 彼以利合，此以天屬也 → 彼无故以合者，則无故以離). 子桑雩(판본에 따라 雽, 우리 독음 '자상호'). 「산목」은 외편이라 후학 저작설이 일반적(limits).
- 프로이트: 470–471쪽 'der Mensch nicht ein sanftes, liebebedürftiges Wesen ist, das sich höchstens, wenn angegriffen, auch zu verteidigen vermag', 'Infolgedessen ist ihm der Nächste nicht nur möglicher Helfer und Sexualobjekt, sondern auch eine Versuchung, seine Aggression an ihm zu befriedigen', 471쪽 'Die Kultur muß alles aufbieten, um den Aggressionstrieben der Menschen Schranken zu setzen'·'das Idealgebot, den Nächsten so zu lieben wie sich selbst'. 전쟁·학살: 같은 쪽 'Völkerwanderung … Hunnen … Weltkriegs'. 에로스(limits)는 같은 책 6장·끝 문단(이번에 쪽을 다시 확인하지 않음, 통설). 암 수술(1923년부터)은 기존 흔들림 대조와 같은 통설.
- 붓다: 223게 'Akkodhena jine kodhaṃ'(바로 다음 시: 분노는 분노 아닌 것으로 이긴다). 423게·17장은 SuttaCentral 목차 기준.

## 5. 이번에 넣지 않은 것
- 원효 두 번째 카드: 원효 자신의 저술(CBETA 수록 『대승기신론소』·『금강삼매경론』 등)은 이번에 찾아보지 않아 1장만 넣었다(『삼국유사』 「원효불기」의 무애가 '一切無㝵人 一道出生死'는 화엄경 구절로 알려져 원효 자신의 말로 쓰기 어렵다).
