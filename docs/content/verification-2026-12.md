# 원문·위치 대조 (2026-12-03)

외부 감사(12/3)의 '검수 신뢰도' 지적에 대한 후속 작업이다. 카드 59장의 발췌(excerpt)와 철학자 심화(thinkers) 인용 가운데 원문이 있는 48개를 공개 원전 사이트의 실제 본문과 대조했다.

## 요약

| | 카드 | 심화 | 합계 |
|---|---|---|---|
| 확인됨 | 41 | 35 | **76** |
| 고침 | 14 | 10 | **24** |
| 확인 못 함 | 4 | 3 | **7** |
| 합계 | 59 | 48 | 107 |

- **확인 못 함 7개**: 사르트르 6개(보호 저작물이라 공개 원전 없음 → 12/4 2차 확인, `verification/french-2026-12.md`), 에피쿠로스 『바티칸 금언집』 25 1개(그리스어 원문을 공개 원전 사이트에서 찾지 못함 → 12/4 Bailey 1926 스캔으로 확인됨, 아래 표).
- **의미까지 바뀐 오류는 없었다.** 고친 것은 대부분 (1) 원문 글자가 원전과 달랐던 경우(빠진 낱말, 다른 낱말, 현대 철자로 바꿔 쓴 것), (2) 위치를 더 정확히 적은 경우다. 번역(ko)을 고친 것은 니체 '운명애' 1건이고, 이 때문에 그 카드의 라벨을 '직접 인용'에서 '의역'으로 바꿨다.
- 고친 뒤 `npm run check` 통과.

## 대조 방법과 기준

- 대조 방식: 사이트 본문을 내려받아 원문(original)을 글자 단위로 찾았다. 같은 문장이 그대로 있으면 '확인됨'으로 했다. 찾을 때 구두점·띄어쓰기 차이는 무시했다(편집본마다 다르다).
- **편집본 표기 차이로 인정한 것**(고치지 않음): 라틴어 u/v(The Latin Library는 uiris처럼 u로 쓴다), 팔리어 ṃ/ṁ(SuttaCentral은 ṁ), 한문 이체자(無/无, 爲/為), 그리스어 위점(·)과 Perseus의 쌍점(:) 표기.
- **원전과 다르게 적혀 있어 고친 것**: 빠진 낱말, 바뀐 낱말, 그리고 옛 철자 원전을 현대 철자로 바꿔 적은 것(몽테뉴, 루소). 현대 철자로 바꿔 적으면 사이트에서 같은 글자를 찾을 수 없기 때문에, 대조에 쓴 편집본의 철자를 그대로 따랐다.
- 사이트 대체: ctext.org는 자동 접속을 막아서 **Wikisource 중문판**(같은 전래본)을, nietzschesource.org는 서버가 응답하지 않아서 **zeno.org**(Schlechta판)를 썼다. Project Gutenberg는 점검 중이라 Internet Archive에 저장된 사본을 썼다. 쇼펜하우어 『소품과 부록』은 zeno.org에 없어서 Gutenberg(1913년판 『삶의 지혜를 위한 아포리즘』)와 de.wikisource(1851년 초판 §396)로 확인했다.
- 한계: 아리스토텔레스 벡커 번호는 쪽·단(예: 1098a)까지만 확인했다. Perseus 화면에는 행 번호가 표시되지 않아서, 행 번호(예: a16)는 학계에서 관례로 쓰는 인용을 그대로 두었다. 『논어』 장 번호는 Wikisource 기준이다(「위령공」 23 = ctext 24처럼 판마다 하나씩 다를 수 있다).

## 주요 수정

1. **아리스토텔레스(시선, 1095b)**: ἔοικε → **ἐοίκασι**. 원전은 복수형이다.
2. **플라톤 『향연』 206a(카드·심화)**: 원전에 있는 삽입구 **ἔφη**('그녀가 말했다')가 빠져 있었다.
3. **『논어』 「이인」 18**: 又敬不違 → **又敬而不違**. 而 자가 빠져 있었다.
4. **쇼펜하우어 3장**: 원문이 원전 문장이 아니라 재구성한 문장이었다.
   - 시선 카드: 실제 4장 첫 문장 'Dieses, also unser Dasein in der Meinung anderer, wird, … durchgängig viel zu hoch angeschlagen'으로 바꿨다.
   - 사랑 카드: 'Was durch sie' → 'Das nämlich, was dadurch'.
   - 돈 카드: 대조한 1913년판 철자에 맞췄다.
5. **키르케고르**
   - 『일기』: 'Livet forstaaes baglænds, men maa leves forlænds'는 흔히 도는 축약형이다. 실제 원문 JJ:167 'Livet maa forstaaes baglænds. Men … det maa leves forlænds'로 바꿨다.
   - '군중은 비진리다': 원전 표기 '»Mængden« er Usandheden'으로 바꿨다.
   - 『불안의 개념』: 미확인이던 쪽수를 **SKS 4, 365**로 확정했다.
6. **몽테뉴 6개, 루소 2개**: 현대 철자로 바꿔 적은 것을 원전 철자(몽테뉴 보르도본, 루소 『사회계약론』 1762년판)로 되돌렸다. 예: 'Que sais-je ?' → 'Que sçay-je ?'
7. **니체 '운명애'**: 'Amor fati'는 명령문이 아니라 명사('운명에 대한 사랑')다. 번역을 '운명에 대한 사랑, 이것이 이제부터 나의 사랑이기를!'로 고쳤다. 후킹 '운명을 사랑하라'는 원문 그대로가 아니므로 라벨을 '의역'으로 바꿨다.

## 카드 대조표 (59장)

| 카드 id | 원전 · 사이트 | 결과 | 고친 내용 |
|---|---|---|---|
| anxiety-anger-aristotle | 니코마코스 윤리학 1125b · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0053:bekker%20page=1125b) | 확인됨 | |
| anxiety-anger-seneca | 분노에 대하여 1.1.2 · [Latin Library](https://www.thelatinlibrary.com/sen/sen.ira1.shtml) | 확인됨 | (사이트는 uiris·breuem으로 u 표기) |
| anxiety-anxiety-buddha | MN 10 · [SuttaCentral(bilara)](https://suttacentral.net/mn10/pli/ms) | 확인됨 | |
| anxiety-anxiety-epicurus | 메노이케우스에게 보낸 편지 128(DL 10.128) · [Perseus 그리스어 원문(GitHub)](https://github.com/PerseusDL/canonical-greekLit/blob/master/data/tlg0004/tlg001/tlg0004.tlg001.perseus-grc2.xml) | 확인됨 | |
| anxiety-anxiety-kierkegaard | 불안의 개념 2장 §2 · [SKS](https://tekster.kb.dk/text/sks-ba-txt-root) | 고침 | 위치에 'SKS 4, 365' 추가(초판 61쪽) |
| anxiety-anxiety-wonhyo | 송고승전 권4 의상전 · [Wikisource](https://zh.wikisource.org/wiki/宋高僧傳/卷04) | 확인됨 | |
| anxiety-control-laozi | 도덕경 8장 · [Wikisource(왕필본)](https://zh.wikisource.org/wiki/道德經_(王弼本)) | 확인됨 | |
| anxiety-control-marcus-aurelius | 명상록 4.3 · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:2008.01.0641:book=4:chapter=3) | 확인됨 | |
| anxiety-control-nietzsche | 즐거운 학문 276 · [zeno.org](http://www.zeno.org/Philosophie/M/Nietzsche,+Friedrich/Die+fr%C3%B6hliche+Wissenschaft/Viertes+Buch.+Sanctus+Januarius/276) | 고침 | 원문은 맞음. ko '운명을 사랑하라.' → '운명에 대한 사랑,'. 라벨 직접 인용 → 의역 |
| anxiety-control-zhuangzi | 장자 양생주 · [Wikisource](https://zh.wikisource.org/wiki/莊子/養生主) | 확인됨 | |
| anxiety-meaning-nietzsche | 우상의 황혼, 잠언과 화살 12 · [zeno.org](http://www.zeno.org/Philosophie/M/Nietzsche,+Friedrich/G%C3%B6tzen-D%C3%A4mmerung/Spr%C3%BCche+und+Pfeile/11-20) | 확인됨 | |
| anxiety-meaning-sartre | 실존주의는 휴머니즘이다, Nagel판 22쪽 | 2차 확인(12/4) | 전사본 2건·쪽 인용 3건 일치 → [french-2026-12.md](verification/french-2026-12.md) |
| anxiety-meaning-schopenhauer | 의지와 표상으로서의 세계 1권 §56 끝 · [zeno.org](http://www.zeno.org/Philosophie/M/Schopenhauer,+Arthur/Die+Welt+als+Wille+und+Vorstellung/Erster+Band/Viertes+Buch) | 확인됨 | |
| life-death-epicurus | 주요 가르침 2(DL 10.139) · Perseus 그리스어 원문(위와 같음) | 확인됨 | |
| life-death-montaigne | 에세 1권 20장 · [Wikisource(보르도본)](https://fr.wikisource.org/wiki/Essais/Livre_I/Chapitre_20) | 고침 | 현대 철자 → 원전 철자 'Ostons luy l'estrangeté, pratiquons le, accoustumons le. N'ayons rien si souvent en la teste que la mort.' |
| life-death-zhuangzi | 장자 지락 · [Wikisource](https://zh.wikisource.org/wiki/莊子/至樂) | 확인됨 | |
| life-freedom-rousseau | 사회계약론 1권 8장 · [Wikisource(1762)](https://fr.wikisource.org/wiki/Du_contrat_social/Édition_1762/Livre_I/Chapitre_8) | 고침 | appétit → appetit, et → & (1762년판 표기) |
| life-freedom-sartre | 실존주의는 휴머니즘이다, Nagel판 37쪽 | 2차 확인(12/4) | 전사본 2건·쪽 인용 5건 일치 → [french-2026-12.md](verification/french-2026-12.md) |
| life-happiness-aristotle | 니코마코스 윤리학 1098a · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0053:bekker%20page=1098a) | 확인됨 | |
| life-happiness-epicurus | 메노이케우스에게 보낸 편지 128 · Perseus 그리스어 원문 | 확인됨 | |
| life-human-kant | 보편사의 이념, 여섯째 명제(AA VIII 23) · [korpora.org](https://korpora.org/kant/aa08/023.html) | 확인됨 | |
| life-human-rousseau | 에밀 1권 첫 문장 · [Wikisource](https://fr.wikisource.org/wiki/Émile,_ou_De_l’éducation/Édition_1782/Livre_I) | 확인됨 | |
| relation-alone-aristotle | 니코마코스 윤리학 1155a · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0053:bekker%20page=1155a) | 확인됨 | |
| relation-alone-buddha | 숫타니파타 1.3 · [SuttaCentral](https://suttacentral.net/snp1.3/pli/ms) | 확인됨 | |
| relation-alone-epicurus | 세네카 편지 19.10 · [Latin Library](https://www.thelatinlibrary.com/sen/seneca.ep2.shtml) | 고침 | 빠진 'inquit' 넣음: 'ante, inquit, circumspiciendum est …' |
| relation-alone-schopenhauer | 아포리즘 5장 9 · [Gutenberg 47406](https://www.gutenberg.org/ebooks/47406) | 고침 | Jeder → jeder(대조판 표기) |
| relation-family-confucius | 논어 이인 18 · [Wikisource](https://zh.wikisource.org/wiki/論語/里仁第四) | 고침 | 又敬不違 → 又敬而不違 |
| relation-family-sartre | 실존주의는 휴머니즘이다, Nagel판 47쪽 | 2차 확인(12/4) | 전사본 3건·쪽 인용 2건 일치 → [french-2026-12.md](verification/french-2026-12.md) |
| relation-forgive-buddha | 법구경 5 · [SuttaCentral](https://suttacentral.net/dhp1-20/pli/ms) | 확인됨 | |
| relation-forgive-confucius | 논어 헌문 36 · [Wikisource](https://zh.wikisource.org/wiki/論語/憲問第十四) | 확인됨 | |
| relation-friends-aristotle | 니코마코스 윤리학 1171a · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0053:bekker%20page=1171a) | 확인됨 | |
| relation-friends-montaigne | 에세 1권 28장 · [Wikisource](https://fr.wikisource.org/wiki/Essais/Livre_I/Chapitre_28) | 고침 | 'Par ce que c'estoit luy ; par ce que c'estoit moy.' |
| relation-friends-schopenhauer | 소품과 부록 2권 31장 §396 · [de.wikisource(1851)](https://de.wikisource.org/wiki/Die_Stachelschweine) | 확인됨 | |
| relation-gaze-aristotle | 니코마코스 윤리학 1095b · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0053:bekker%20page=1095b) | 고침 | ἔοικε δὲ → ἐοίκασι |
| relation-gaze-confucius | 논어 이인 17 · [Wikisource](https://zh.wikisource.org/wiki/論語/里仁第四) | 확인됨 | |
| relation-gaze-kant | 계몽이란 무엇인가(AA VIII 35) · [korpora.org](https://korpora.org/kant/aa08/035.html) | 확인됨 | |
| relation-gaze-rousseau | 인간 불평등 기원론 2부 · [Wikisource](https://fr.wikisource.org/wiki/Discours_sur_l’origine_et_les_fondements_de_l’inégalité_parmi_les_hommes/Seconde_partie) | 확인됨 | 사이트 'ne fait vivre'는 긴 s(ſ)를 잘못 읽은 것으로 보여 'sait' 유지 |
| relation-gaze-schopenhauer | 아포리즘 4장 첫머리 · [Gutenberg 47406](https://www.gutenberg.org/ebooks/47406) | 고침 | 원전에 없는 문장 → 'Dieses, also unser Dasein in der Meinung anderer, wird, … durchgängig viel zu hoch angeschlagen' |
| relation-love-aristotle | 니코마코스 윤리학 1159a · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0053:bekker%20page=1159a) | 확인됨 | |
| relation-love-buddha | 법구경 212 · [SuttaCentral](https://suttacentral.net/dhp209-220/pli/ms) | 확인됨 | |
| relation-love-plato | 향연 206a · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0173:text=Sym.:page=206) | 고침 | 빠진 'ἔφη' 넣음 |
| relation-love-schopenhauer | 의지와 표상 2권 44장 · [zeno.org](http://www.zeno.org/Philosophie/M/Schopenhauer,+Arthur/Die+Welt+als+Wille+und+Vorstellung/Zweiter+Band/Erg%C3%A4nzungen+zum+vierten+Buch/44.+Metaphysik+der+Geschlechtsliebe) | 고침 | 'Was durch sie entschieden wird' → 'Das nämlich, was dadurch entschieden wird' |
| work-late-laozi | 도덕경 41장 · [Wikisource(왕필본)](https://zh.wikisource.org/wiki/道德經_(王弼本)) | 확인됨 | |
| work-late-seneca | 루킬리우스에게 보낸 편지 1.1 · [Latin Library](https://www.thelatinlibrary.com/sen/seneca.ep1.shtml) | 확인됨 | |
| work-meaning-epicurus | 주요 가르침 27(DL 10.148) · Perseus 그리스어 원문 | 확인됨 | |
| work-meaning-marx | 1844년 수고, 소외된 노동 · [zeno.org](http://www.zeno.org/Philosophie/M/Marx,+Karl/%C3%96konomisch-philosophische+Manuskripte+aus+dem+Jahre+1844/%5B1.+Manuskript%5D/Die+entfremdete+Arbeit) | 확인됨 | |
| work-meaning-zhuangzi | 장자 인간세 끝 · [Wikisource](https://zh.wikisource.org/wiki/莊子/人間世) | 확인됨 | |
| work-money-aristotle | 니코마코스 윤리학 1096a · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0053:bekker%20page=1096a) | 확인됨 | |
| work-money-epicurus | 바티칸 금언집 25 · [Bailey, Epicurus: The Extant Remains(Oxford 1926), Internet Archive](https://archive.org/details/EpicurusTheExtantRemainsBaileyOxford1926_201309) 108쪽(영역 109쪽) | 확인됨(12/4) | 12/3에는 Perseus·Wikisource(그리스어)에 없어 '확인 못 함'. 12/4 Bailey판 스캔 108쪽에서 '*XXV. Ἡ πενία μετρουμένη τῷ τῆς φύσεως τέλει μέγας ἐστὶ πλοῦτος· πλοῦτος δὲ μὴ ὁριζόμενος μεγάλη ἐστὶ πενία.'를 화면으로 보고 글자 단위로 같음을 확인. 두 번째 ἐστὶ는 Bailey의 교정(같은 쪽 각주 'XXV 2 ἐστὶ] ἐπὶ V', 바티칸 사본은 ἐπὶ). 위치에 '(Bailey 1926, 108쪽)' 추가 |
| work-money-schopenhauer | 아포리즘 3장 · [Gutenberg 47406](https://www.gutenberg.org/ebooks/47406) | 고침 | 'Das Selbe' → '— Dasselbe'(대조판 표기) |
| work-rest-aristotle | 니코마코스 윤리학 1177b · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0053:bekker%20page=1177b) | 확인됨 | |
| work-rest-montaigne | 에세 3권 13장 · [Wikisource](https://fr.wikisource.org/wiki/Essais/Livre_III/Chapitre_13) | 고침 | 구두점만(';' → ' ;') |
| work-rest-schopenhauer | 의지와 표상 1권 §57 · [zeno.org](http://www.zeno.org/Philosophie/M/Schopenhauer,+Arthur/Die+Welt+als+Wille+und+Vorstellung/Erster+Band/Viertes+Buch) | 확인됨 | |
| work-rest-seneca | 인생의 짧음에 대하여 1.3 · [Latin Library](https://www.thelatinlibrary.com/sen/sen.brevita.shtml) | 확인됨 | |
| work-rest-zhuangzi | 장자 소요유 끝 · [Wikisource](https://zh.wikisource.org/wiki/莊子/逍遙遊) | 확인됨 | |
| work-success-aristotle | 니코마코스 윤리학 1098a · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0053:bekker%20page=1098a) | 확인됨 | |
| work-success-jeong-yakyong | 목민심서 자서 · [ko.wikisource](https://ko.wikisource.org/wiki/목민심서/서) | 확인됨 | |
| work-success-nietzsche | 즐거운 학문 270 · [zeno.org](http://www.zeno.org/Philosophie/M/Nietzsche,+Friedrich/Die+fr%C3%B6hliche+Wissenschaft/Drittes+Buch/270.+Was+sagt+dein+Gewissen) | 확인됨 | |
| work-success-socrates | 소크라테스의 변론 38a · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0169:text=Apol.:page=38) | 확인됨 | |

## 심화 인용 대조표 (원문 있는 48개)

| 심화 id | 원전 · 사이트 | 결과 | 고친 내용 |
|---|---|---|---|
| aristotle#1 | 니코마코스 윤리학 1098a · Perseus | 확인됨 | |
| aristotle#2 | 정치학 1253a · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0057:book=1:section=1253a) | 확인됨 | |
| aristotle#3 | 니코마코스 윤리학 1166a · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0053:bekker%20page=1166a) | 확인됨 | |
| buddha#3 | 법구경 5 · SuttaCentral | 확인됨 | |
| confucius#1 | 논어 학이 1 · [Wikisource](https://zh.wikisource.org/wiki/論語/學而第一) | 확인됨 | |
| confucius#2 | 논어 위령공 23 · [Wikisource](https://zh.wikisource.org/wiki/論語/衞靈公第十五) | 확인됨 | (ctext 번호로는 24) |
| confucius#3 | 논어 위정 17 · [Wikisource](https://zh.wikisource.org/wiki/論語/爲政第二) | 확인됨 | |
| epicurus#1 | 메노이케우스 131 · Perseus 그리스어 원문 | 확인됨 | |
| epicurus#2 | 주요 가르침 27 · Perseus 그리스어 원문 | 확인됨 | |
| epicurus#3 | 메노이케우스 127 · Perseus 그리스어 원문 | 확인됨 | |
| jeong-yakyong#2 | 목민심서 자서 · ko.wikisource | 확인됨 | |
| kant#1 | 정초 2절(AA IV 421) · [korpora.org](https://korpora.org/kant/aa04/421.html) | 확인됨 | |
| kant#2 | 정초 2절(AA IV 429) · [korpora.org](https://korpora.org/kant/aa04/429.html) | 확인됨 | |
| kant#3 | 계몽(AA VIII 35) · korpora.org | 확인됨 | |
| kierkegaard#1 | 불안의 개념 2장 §2 · SKS | 고침 | 위치에 'SKS 4, 365' 추가 |
| kierkegaard#2 | 나의 저술 활동에 대한 관점 「단독자」 · [SKS](https://tekster.kb.dk/text/sks-sfv-txt-root) | 고침 | 'Mængden er Usandheden' → '»Mængden« er Usandheden'(원전 표기) |
| kierkegaard#3 | 일기 JJ:167 · [SKS](https://tekster.kb.dk/text/sks-jj-txt-root) | 고침 | 흔히 도는 축약형 → 'Livet maa forstaaes baglænds. Men … det maa leves forlænds.' 위치에 JJ:167 추가 |
| laozi#1 | 도덕경 8장 · Wikisource | 확인됨 | |
| laozi#2 | 도덕경 48장 · Wikisource | 확인됨 | |
| laozi#3 | 도덕경 33장 · Wikisource | 확인됨 | |
| marcus-aurelius#2 | 명상록 6.54 · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:2008.01.0641:book=6:chapter=54) | 확인됨 | |
| marcus-aurelius#3 | 명상록 2.1 · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:2008.01.0641:book=2:chapter=1) | 확인됨 | |
| marx#2 | 포이어바흐 테제 11 · [zeno.org](http://www.zeno.org/Philosophie/M/Marx,+Karl/Thesen+%C3%BCber+Feuerbach/%5BThesen+%C3%BCber+Feuerbach%5D) | 고침 | 'interpretirt, es kömmt drauf an sie' → 'interpretiert, es kömmt drauf an, sie'(MEW 3 기준) |
| marx#3 | 정치경제학 비판 서문(MEW 13, 9) · [mlwerke.de(보관본)](https://web.archive.org/web/2016/http://www.mlwerke.de/me/me13/me13_007.htm) | 확인됨 | |
| montaigne#1 | 에세 2권 12장 · [Wikisource](https://fr.wikisource.org/wiki/Essais/Livre_II/Chapitre_12) | 고침 | 'Que sais-je ?' → 'Que sçay-je ?' |
| montaigne#2 | 에세 3권 13장 · Wikisource | 고침 | 원전 철자 'de scavoyr jouyr loiallement de son estre' |
| montaigne#3 | 에세 1권 20장 제목 · Wikisource | 고침 | 쉼표 뺌: 'Que philosopher c'est apprendre à mourir' |
| nietzsche#1 | 차라투스트라 「세 가지 변화」 · [zeno.org](http://www.zeno.org/Philosophie/M/Nietzsche,+Friedrich/Also+sprach+Zarathustra/Die+Reden+Zarathustras/Von+den+drei+Verwandlungen) | 확인됨 | |
| nietzsche#2 | 즐거운 학문 276 · zeno.org | 확인됨 | |
| nietzsche#3 | 우상의 황혼 잠언 12 · zeno.org | 확인됨 | |
| plato#1 | 국가 7권 514a · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0167:book=7:page=514) | 확인됨 | |
| plato#3 | 향연 206a · Perseus | 고침 | 빠진 'ἔφη' 넣음 |
| rousseau#1 | 사회계약론 1권 1장 · [Wikisource(1762)](https://fr.wikisource.org/wiki/Du_contrat_social/Édition_1762/Livre_I/Chapitre_1) | 고침 | 'et partout' → '& par-tout'(1762년판) |
| rousseau#2 | 사회계약론 1권 8장 · Wikisource(1762) | 확인됨 | |
| rousseau#3 | 에밀 1권 첫 문장 · Wikisource | 확인됨 | |
| sartre#1 | 실존주의는 휴머니즘이다, Nagel판 17쪽 | 2차 확인(12/4) | → [french-2026-12.md](verification/french-2026-12.md) |
| sartre#2 | 실존주의는 휴머니즘이다, Nagel판 37쪽 | 2차 확인(12/4) | → [french-2026-12.md](verification/french-2026-12.md) |
| sartre#3 | 닫힌 방 5장, Folio판 92쪽 | 2차 확인·대문자 고침 보류(12/4) | 인쇄본 표기는 'les Autres'(대문자, 근거 1건), 종이책 확인 뒤 반영 → [french-2026-12.md](verification/french-2026-12.md) |
| schopenhauer#1 | 의지와 표상 1권 §57 · zeno.org | 고침 | Langeweile → Langenweile(원전 표기, 카드와 통일) |
| seneca#1 | 인생의 짧음에 대하여 1장 · Latin Library | 확인됨 | |
| seneca#2 | 분노에 대하여 1.1 · Latin Library | 확인됨 | |
| seneca#3 | 편지 1 · Latin Library | 확인됨 | |
| socrates#1 | 변론 38a · Perseus | 확인됨 | |
| socrates#2 | 변론 21d · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0169:text=Apol.:page=21) | 확인됨 | |
| socrates#3 | 고르기아스 469c · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0177:text=Gorg.:page=469) | 확인됨 | |
| zhuangzi#1 | 장자 인간세 · Wikisource | 확인됨 | |
| zhuangzi#2 | 장자 소요유 첫머리 · Wikisource | 확인됨 | |
| zhuangzi#3 | 장자 제물론 · [Wikisource](https://zh.wikisource.org/wiki/莊子/齊物論) | 확인됨 | |

## 추가 대조: 새 카드 초안 (2026-12-03)

같은 방식으로 대조했다. 새 카드 원문 17개는 모두 처음부터 원전과 글자 단위로 맞게 썼다. 고친 것은 없다.

- 시몬 베유 2장(`roster-balance.md`)
- 카드가 1장뿐이던 철학자 보강 6장(`cards-depth.md`)
- 새 질문 3개의 카드 9장(아래)

### 새 질문 카드 (9장, 모두 draft)

| 카드 id | 원전 · 사이트 | 결과 |
|---|---|---|
| relation-breakup-marcus-aurelius | 명상록 7.18 · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:2008.01.0641:book=7:chapter=18) | 확인됨 |
| relation-breakup-seneca | 루킬리우스에게 보낸 편지 63.1 · [Latin Library](https://www.thelatinlibrary.com/sen/seneca.ep7.shtml) | 확인됨 |
| relation-breakup-plato | 향연 211c · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0173:text=Sym.:page=211) | 확인됨 |
| work-quit-marcus-aurelius | 명상록 5.1 · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:2008.01.0641:book=5:chapter=1) | 확인됨 |
| work-quit-marx | 1844년 수고, 소외된 노동 · [zeno.org](http://www.zeno.org/Philosophie/M/Marx,+Karl/%C3%96konomisch-philosophische+Manuskripte+aus+dem+Jahre+1844/%5B1.+Manuskript%5D/Die+entfremdete+Arbeit) | 확인됨 |
| work-quit-simone-weil | 노동자의 조건, 공장 일기(Gallimard 1951, 51쪽) · [Wikisource](https://fr.wikisource.org/wiki/Page:Weil_-_La_Condition_ouvri%C3%A8re,_1951.djvu/59) | 확인됨 |
| relation-compare-rousseau | 인간 불평등 기원론 주석 15 · [Wikisource](https://fr.wikisource.org/wiki/Discours_sur_l%E2%80%99origine_et_les_fondements_de_l%E2%80%99in%C3%A9galit%C3%A9_parmi_les_hommes/Notes) | 확인됨 |
| relation-compare-laozi | 도덕경 33장 · [Wikisource(왕필본)](https://zh.wikisource.org/wiki/道德經_(王弼本)) | 확인됨 |
| relation-compare-nietzsche | 도덕의 계보 1논문 10절 · [zeno.org](http://www.zeno.org/Philosophie/M/Nietzsche,+Friedrich/Zur+Genealogie+der+Moral/Erste+Abhandlung%3A+%C2%BBGut+und+B%C3%B6se%C2%AB,+%C2%BBGut+und+Schlecht%C2%AB/1-10) | 확인됨 |

## 묻는 질문·한마디 대조 (2026-12-03)

`content/ask/<철학자id>.json`(21명 × 질문 3개 + '가장 먼 사람에게 건네는 한마디' 1개 = 84개, 모두 draft)의 근거 위치(basis)를 대조했다.

- **문장 성격**: 질문과 한마디는 모두 철학자의 주장을 바탕으로 우리가 새로 쓴 문장이다. 원문을 옮긴 것이 아니므로 한마디의 quoteType은 21개 모두 `interpretation`(해석)이다. 철학자가 직접 한 말처럼 보이지 않게 '~라고 그는 봤어요' 같은 전달 구도를 썼다.
- **대조 방식**: 근거 위치 84개 가운데 대부분은 이미 위 표에서 원전과 맞춰 본 카드·심화 인용의 위치를 그대로 썼다(아래 '기존 대조 재사용'). 새로 쓴 위치만 공개 원전 본문을 내려받아 해당 대목이 그 위치에 있는지 확인했다.

### 새로 확인한 위치

| 철학자 | 근거 위치 | 원전 · 사이트 | 결과 | 확인한 대목 |
|---|---|---|---|---|
| seneca (질문 1) | 루킬리우스에게 보낸 편지 13.4 | [Latin Library(2권 = 13~21번째 편지)](https://www.thelatinlibrary.com/sen/seneca.ep2.shtml) | 확인됨 | 'Plura sunt, Lucili, quae nos terrent quam quae premunt, et saepius opinione quam re laboramus.' 이어서 '…fortasse numquam ventura sint, certe non venerint' |
| seneca (질문 3) | 분노에 대하여 2.29.1 | [Latin Library](https://www.thelatinlibrary.com/sen/sen.ira2.shtml) | 확인됨 | 'Maximum remedium irae mora est.'(3.12.4에도 'maximum remedium irae dilatio est'가 있다) |
| buddha (한마디) | 상윳따 니카야 56:11 초전법륜경, 둘째 진리 | [SuttaCentral](https://suttacentral.net/sn56.11/pli/ms) | 확인됨 | sn56.11:4.4 'yāyaṁ taṇhā ponobbhavikā …', 4.5 'kāmataṇhā, bhavataṇhā, vibhavataṇhā' |
| plato (질문 2) | 국가 4권 439d~441e | [Perseus 439](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0167:book=4:page=439) · [441](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0167:book=4:page=441) | 확인됨 | 439d λογιστικόν·ἐπιθυμητικόν, 441 θυμοειδές(영혼의 세 부분) |
| wonhyo (질문 3) | 삼국유사 권4 의해 「원효불기」 | [Wikisource](https://zh.wikisource.org/wiki/三國遺事/卷第四) | 확인됨 | '千村萬落且歌且舞。化詠而歸。使桑樞瓮牖玃猴之輩。皆識佛陀之號' |
| wonhyo (질문 2·한마디) | 열반종요(T38, No. 1769) 242c | [CBETA XML(GitHub)](https://github.com/cbeta-org/xml-p5/blob/master/T/T38/T38n1769.xml) · [CBETA Online](https://cbetaonline.dila.edu.tw/zh/T1769_001) | 확인됨 | 0242c06 '問：如是二說，何得何失？答：若如言取，二說皆失，互相異諍失佛意故。若非定執，二說俱得，法門無礙不相妨故。' 같은 취지가 245b·248b·255b에도 되풀이되고, 서문 239a26에 '和百家之異諍'. 처음 쓴 『십문화쟁론』 「공유화쟁문」은 공개 원전이 없어 이 위치로 바꿨다 |

### 기존 대조 재사용

위 '카드 대조표'·'심화 인용 대조표'·'새 질문 카드'·`cards-depth.md`·`roster-balance.md`에서 이미 확인한 위치를 그대로 썼다.

- 카드 위치: schopenhauer(§57·아포리즘 3장·5장 9), aristotle(1098a·1125b·1171a), epicurus(DL 10.128·세네카 편지 19.10·주요 가르침 2), buddha(법구경 212·MN 10·법구경 5), nietzsche(즐거운 학문 270·276·잠언과 화살 12), zhuangzi(인간세 끝·소요유), marx(소외된 노동), kierkegaard(SKS 4, 365), socrates(변론 38a), plato(향연 206a), seneca(편지 1.1, 인생의 짧음 1장), marcus-aurelius(4.3·5.1), montaigne(1권 20장·3권 13장), rousseau(불평등 기원론 2부 끝·1권 8장·에밀), kant(AA VIII 35), confucius(이인 17), laozi(41장), wonhyo(송고승전 권4 의상전), jeong-yakyong(목민심서 자서·寄兩兒), simone-weil(공장 일기 51쪽)
- 심화 인용 위치: aristotle(1253a), epicurus(127·131), schopenhauer(§56은 카드 anxiety-meaning-schopenhauer), nietzsche(세 가지 변화), zhuangzi(제물론), marx(테제 11·MEW 13, 9), kierkegaard(단독자·JJ:167), socrates(21d·469c), plato(514a), marcus-aurelius(2.1·6.54), montaigne(2권 12장), rousseau(1권 1장), kant(AA IV 421·429), confucius(학이 1·위령공 23), laozi(33·48장), simone-weil(신을 기다리며 122쪽·뿌리내림 45쪽, 초판 스캔으로 확인 — `roster-balance.md`)
- 사르트르 4개(실존주의는 휴머니즘이다 2곳, 닫힌 방): 보호 저작물이라 위의 사르트르 항목과 같이 '확인 못 함'. 원문을 인용하지 않고 생각만 요약했다. → 12/4 2차 확인(`verification/french-2026-12.md`).

## 실천(practices) 대조 (2026-12-03)

철학자 21명의 '오늘 해 볼 것' 53개(`content/practices/<철학자id>.json`, 모두 draft)의 원문(original)을 위와 같은 방식으로 대조했다. 원전 페이지를 내려받아 태그를 지운 뒤, 구두점·띄어쓰기·대소문자를 무시하고 원문 글자열을 그대로 찾았다(스크립트로 53개 일괄 확인).

- 인용 수준(quoteType)은 카드와 달리 **실천과 원전의 관계**를 뜻한다. `direct` = 그 사람이 이 행동을 거의 그대로 권했거나 스스로 했고 ko가 원문 직역, `paraphrase` = 권한 내용을 오늘 상황에 맞게 바꿔 씀, `interpretation` = 원전의 생각을 우리가 행동으로 옮긴 것(원래 맥락은 limits에 적음).
- ko는 모두 원어에서 직접 번역했다(번역본 문장 사용 안 함).
- 해석으로 둔 것과 줄인 것은 PR 설명에 정리했다.

| 실천 id | 출처·확인 링크 | 인용 수준 | 결과 |
|---|---|---|---|
| marcus-aurelius-p1 | 명상록 2권 1장 · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:2008.01.0641:book=2:chapter=1) | paraphrase | 확인됨 |
| marcus-aurelius-p2 | 명상록 5권 1장 · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:2008.01.0641:book=5:chapter=1) | direct | 확인됨 |
| marcus-aurelius-p3 | 명상록 4권 7장 · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:2008.01.0641:book=4:chapter=7) | paraphrase | 확인됨 |
| seneca-p1 | 분노에 대하여 3권 36장 1~3절 · [The Latin Library](https://www.thelatinlibrary.com/sen/sen.ira3.shtml) | paraphrase | 확인됨(The Latin Library는 Vtor처럼 u/v 표기, 인용 구절에는 차이 없음) |
| seneca-p2 | 루킬리우스에게 보낸 편지 18번째 편지 5절 · [The Latin Library](https://www.thelatinlibrary.com/sen/seneca.ep2.shtml) | paraphrase | 확인됨 |
| seneca-p3 | 루킬리우스에게 보낸 편지 1번째 편지 4절 · [The Latin Library](https://www.thelatinlibrary.com/sen/seneca.ep1.shtml) | interpretation | 확인됨 |
| epicurus-p1 | 메노이케우스에게 보낸 편지 디오게네스 라에르티오스 『철학자 열전』 10권 127절 · [Perseus](https://github.com/PerseusDL/canonical-greekLit/blob/master/data/tlg0004/tlg001/tlg0004.tlg001.perseus-grc2.xml) | paraphrase | 확인됨(10권 127절) |
| epicurus-p2 | 메노이케우스에게 보낸 편지 디오게네스 라에르티오스 『철학자 열전』 10권 130절 · [Perseus](https://github.com/PerseusDL/canonical-greekLit/blob/master/data/tlg0004/tlg001/tlg0004.tlg001.perseus-grc2.xml) | paraphrase | 확인됨(10권 130절) |
| epicurus-p3 | 주요 교설 27번, 디오게네스 라에르티오스 『철학자 열전』 10권 148절 · [Perseus](https://github.com/PerseusDL/canonical-greekLit/blob/master/data/tlg0004/tlg001/tlg0004.tlg001.perseus-grc2.xml) | paraphrase | 확인됨(10권 148절) |
| buddha-p1 | 들숨날숨 마음챙김 경(맛지마 니카야 118) MN 118, 18절 · [SuttaCentral](https://suttacentral.net/api/bilarasuttas/mn118/sujato?lang=en) | direct | 확인됨 |
| buddha-p2 | 앙굿타라 니카야 AN 5.198 「말 경」 · [SuttaCentral](https://suttacentral.net/api/bilarasuttas/an5.198/sujato?lang=en) | paraphrase | 확인됨 |
| buddha-p3 | 숫타니파타 1장 8경 「자애 경(멧타 숫타)」 3게 · [SuttaCentral](https://suttacentral.net/api/bilarasuttas/snp1.8/mills?lang=en) | paraphrase | 확인됨(3.3·3.4 두 구절로 나뉘어 있어 각각 확인) |
| confucius-p1 | 논어 「학이」 4장 · [Wikisource](https://zh.wikisource.org/wiki/論語/學而第一) | paraphrase | 확인됨 |
| confucius-p2 | 논어 「이인」 17장 · [Wikisource](https://zh.wikisource.org/wiki/論語/里仁第四) | direct | 확인됨 |
| confucius-p3 | 논어 「위령공」 23장(판본에 따라 24장) · [Wikisource](https://zh.wikisource.org/wiki/論語/衞靈公第十五) | direct | 확인됨 |
| laozi-p1 | 도덕경 33장 · [Wikisource](https://zh.wikisource.org/wiki/道德經_%28王弼本%29) | paraphrase | 확인됨 |
| laozi-p2 | 도덕경 48장 · [Wikisource](https://zh.wikisource.org/wiki/道德經_%28王弼本%29) | interpretation | 확인됨(사이에 왕필 주가 끼어 있어 두 구절 각각 확인) |
| laozi-p3 | 도덕경 63장 · [Wikisource](https://zh.wikisource.org/wiki/道德經_%28王弼本%29) | paraphrase | 확인됨 |
| zhuangzi-p1 | 장자 「인간세」 · [Wikisource](https://zh.wikisource.org/wiki/莊子/人間世) | interpretation | 확인됨 |
| zhuangzi-p2 | 장자 「인간세」 끝부분 · [Wikisource](https://zh.wikisource.org/wiki/莊子/人間世) | interpretation | 확인됨 |
| zhuangzi-p3 | 장자 「양생주」 · [Wikisource](https://zh.wikisource.org/wiki/莊子/養生主) | interpretation | 확인됨 |
| socrates-p1 | 소크라테스의 변론(플라톤) 38a · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0169:text=Apol.:page=38) | paraphrase | 확인됨 |
| socrates-p2 | 소크라테스의 변론(플라톤) 21d · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0169:text=Apol.:page=21) | paraphrase | 확인됨 |
| plato-p1 | 테아이테토스 189e~190a · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0171:text=Theaet.:page=189) | paraphrase | 확인됨 |
| plato-p2 | 국가 4권 439d · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0167:book=4:page=439) | interpretation | 확인됨 |
| aristotle-p1 | 니코마코스 윤리학 2권 1장 (1103b) · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0053:bekker%20page=1103b) | direct | 확인됨 |
| aristotle-p2 | 니코마코스 윤리학 2권 9장 (1109b) · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0053:bekker%20page=1109b) | direct | 확인됨 |
| aristotle-p3 | 니코마코스 윤리학 8권 3장 (1156b) · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0053:bekker%20page=1156b) | interpretation | 확인됨 |
| montaigne-p1 | 에세 「독자에게」 (1580) · [Wikisource](https://fr.wikisource.org/wiki/Essais/Au_lecteur) | paraphrase | 확인됨(보르도본. 긴 s ſ를 s로 바꿔 적음) |
| montaigne-p2 | 에세 2권 12장 「레몽 스봉을 위한 변호」 · [Wikisource](https://fr.wikisource.org/wiki/Essais/Livre_II/Chapitre_12) | paraphrase | 확인됨 |
| montaigne-p3 | 에세 1권 39장 「고독에 대하여」 · [Wikisource](https://fr.wikisource.org/wiki/Essais/Livre_I/Chapitre_39) | paraphrase | 확인됨 |
| kant-p1 | 도덕형이상학 정초 2장 (학술원판 4권 421쪽) · [korpora.org(학술원판)](https://korpora.org/kant/aa04/421.html) | direct | 확인됨(행 번호 무시) |
| kant-p2 | 도덕형이상학 정초 2장 (학술원판 4권 429쪽) · [korpora.org(학술원판)](https://korpora.org/kant/aa04/429.html) | paraphrase | 확인됨(행 번호 무시) |
| kant-p3 | 계몽이란 무엇인가에 대한 답변 첫 문단 (학술원판 8권 35쪽) · [korpora.org(학술원판)](https://korpora.org/kant/aa08/035.html) | paraphrase | 확인됨(학술원판은 소문자 'sapere aude! habe'로 시작, 그대로 따름) |
| kierkegaard-p1 | 일기 JJ:167 (1843) | paraphrase | 이미 확인(위 '심화 인용 대조표', SKS JJ:167) |
| kierkegaard-p2 | 나의 저술 활동에 대한 관점 부록 「단독자」 | interpretation | 이미 확인(위 '심화 인용 대조표', SKS 「단독자」) |
| nietzsche-p1 | 즐거운 학문 4권 341절 · [zeno.org](http://www.zeno.org/Philosophie/M/Nietzsche,+Friedrich/Die+fr%C3%B6hliche+Wissenschaft/Viertes+Buch.+Sanctus+Januarius/341) | paraphrase | 확인됨 |
| nietzsche-p2 | 우상의 황혼 「잠언과 화살」 34 · [zeno.org](http://www.zeno.org/Philosophie/M/Nietzsche,+Friedrich/G%C3%B6tzen-D%C3%A4mmerung/Spr%C3%BCche+und+Pfeile/31-40) | paraphrase | 확인됨 |
| nietzsche-p3 | 반시대적 고찰 3편: 교육자로서의 쇼펜하우어 1절 · [zeno.org](http://www.zeno.org/Philosophie/M/Nietzsche,+Friedrich/Unzeitgem%C3%A4%C3%9Fe+Betrachtungen/3.+Schopenhauer+als+Erzieher) | paraphrase | 확인됨(1절, 2절 시작 앞) |
| schopenhauer-p1 | 삶의 지혜를 위한 아포리즘(소품과 부록 1권) 5장 「훈계와 격언」 14 · [Internet Archive(Gutenberg 사본)](https://web.archive.org/web/2024/https://www.gutenberg.org/ebooks/47406) | direct | 확인됨 |
| schopenhauer-p2 | 삶의 지혜를 위한 아포리즘(소품과 부록 1권) 4장 「사람이 남에게 보이는 것에 대하여」 첫머리 | interpretation | 원문 싣지 않음(위치만, 4장 첫머리는 시선 카드에서 확인됨) |
| marx-p1 | 1844년 경제학·철학 수고 1수고 「소외된 노동」 (MEW 40권 510~523쪽 가운데) · [zeno.org](http://www.zeno.org/Philosophie/M/Marx,+Karl/%C3%96konomisch-philosophische+Manuskripte+aus+dem+Jahre+1844/%5B1.+Manuskript%5D/Die+entfremdete+Arbeit) | interpretation | 확인됨 |
| marx-p2 | 독일 이데올로기(엥겔스와 함께) 1권 1장 「포이어바흐」 (MEW 3권 33쪽) · [Internet Archive(Gutenberg 사본)](https://web.archive.org/web/2016/http://www.mlwerke.de/me/me03/me03_017.htm) | interpretation | 확인됨(MEW 쪽 표시 <33> 뒤) |
| rousseau-p1 | 고백록 4권 · [Wikisource](https://fr.wikisource.org/wiki/Les_Confessions_%28Rousseau%29/Livre_IV) | paraphrase | 확인됨 |
| rousseau-p2 | 인간 불평등 기원론 2부 · [Wikisource](https://fr.wikisource.org/wiki/Discours_sur_l’origine_et_les_fondements_de_l’inégalité_parmi_les_hommes/Seconde_partie) | interpretation | 확인됨 |
| sartre-p1 | 존재와 무 1부 2장 「자기기만」 | interpretation | 원문 싣지 않음(보호 저작물), 장 위치 2차 확인(12/4) |
| sartre-p2 | 실존주의는 휴머니즘이다, Nagel판 37·73쪽 | interpretation | 원문 싣지 않음(보호 저작물), 위치 2차 확인(12/4) |
| jeong-yakyong-p1 | 여유당전서 1집 18권 「다시 두 아들에게 보이는 가훈(又示二子家誡)」 · [Wikisource](https://zh.wikisource.org/wiki/與猶堂全書/第一集/第十八卷) | direct | 확인됨 |
| jeong-yakyong-p2 | 여유당전서 1집 21권 「유에게 보냄(寄游兒)」 · [Wikisource](https://zh.wikisource.org/wiki/與猶堂全書/第一集/第二十一卷) | paraphrase | 확인됨 |
| wonhyo-p1 | 송고승전 4권 「의상전」 · [Wikisource](https://zh.wikisource.org/wiki/宋高僧傳/卷04) | paraphrase | 확인됨 |
| wonhyo-p2 | 삼국유사 4권 의해(義解) 「원효불기(元曉不羈)」 · [Wikisource](https://zh.wikisource.org/wiki/三國遺事/卷第四) | interpretation | 확인됨 |
| simone-weil-p1 | 신을 기다리며 「학업의 올바른 사용에 대한 성찰」 · [Wikisource](https://fr.wikisource.org/wiki/Attente_de_Dieu/Réflexions_sur_le_bon_usage_des_études_scolaires_en_vue_de_l’Amour_de_Dieu) | paraphrase | 원전 확인, La Colombe판 119쪽(12/4) |
| simone-weil-p2 | 신을 기다리며 「학업의 올바른 사용에 대한 성찰」 · [Wikisource](https://fr.wikisource.org/wiki/Attente_de_Dieu/Réflexions_sur_le_bon_usage_des_études_scolaires_en_vue_de_l’Amour_de_Dieu) | direct | 원전 확인, La Colombe판 122쪽(12/4) |

## 흔들림 이야기 대조 (2026-12-03)

`content/crisis/<철학자id>.json` 21편(모두 draft)의 '붙잡은 생각'(heldOnto)과 이야기 속 직접 인용을 공개 원전에서 글자 단위로 찾았다. 번역은 모두 원문에서 새로 했다(번역본 문장 사용 안 함). 이야기의 사실(연도·나이·사건)은 1차 자료에 있는 것만 쓰고, 전기에만 있는 것은 uncertain에 적었다.

| 철학자 | 확인한 원문(찾은 문구) · 사이트 | 결과 |
|---|---|---|
| 키르케고르 | 일기 AA:12(1835.8.1 길렐라이에) 'finde en Sandhed, som er Sandhed for mig … for hvilken jeg vil leve og døe', SKS 17, 24 · [tekster.kb.dk SKS](https://tekster.kb.dk/text/sks-aa-txt-root) | 확인됨 |
| 시몬 베유 | 테브농에게 보낸 셋째 편지 'j'ai reconquis à travers l'esclavage le sentiment de ma dignité d'être humain' · [Wikisource](https://fr.wikisource.org/wiki/La_Condition_ouvri%C3%A8re/02) | 확인됨 |
| 정약용 | 「寄兩兒」 계해 원일 '廢族唯於科宦有忌耳。以之爲聖人無忌也…' · [한국고전종합DB OpenAPI](https://db.itkc.or.kr/openapi/search?secId=MO_AA&keyword=%E5%BB%A2%E6%97%8F) (ITKC_MO_0597A_0210_010_0140) | 확인됨 |
| 몽테뉴 | 『에세』 1.28 'Par ce que c'estoit luy ; par ce que c'estoit moy', 'ce n'est que fumée, ce n'est qu'une nuit obscure et ennuyeuse', 'je ne fay que trainer languissant' · [Wikisource](https://fr.wikisource.org/wiki/Essais/Livre_I/Chapitre_28) | 확인됨 |
| 마르크스 | 1855.4.6·4.12 편지 'the thought of you and your friendship has always sustained me' · [marxists.org](https://www.marxists.org/archive/marx/works/1855/letters/55_04_12.htm) | 확인됨(12/4, 독일어 원문). [MEW 28(Dietz 1963) 스캔, Internet Archive](https://archive.org/details/Marx_Engels_Werke_MEW) 443쪽(205번, 4.6 'Der arme Musch ist nicht mehr. Er entschlief (im wörtlichen Sinne) in meinen Armen') · 444쪽(206번, 4.12 'Ich habe schon allerlei Pech durchgemacht, aber erst jetzt weiß ich, was ein wirkliches Unglück ist. Ich fühle mich broken down.', 'hat mich immer der Gedanke an Dich und Deine Freundschaft aufrecht gehalten und die Hoffnung, daß wir noch etwas Vernünftiges in der Welt zusammen zu tun haben') · [MEGA² III/7](https://archive.org/details/mega-marx-engels-gesamtausgabe) 188~189쪽(같은 문장, 원 철자 'theuren'·'jezt'·'Begräbnißtag'). 12/3에는 영어판만 확인 |
| 니체 | 『이 사람을 보라』 'niedrigsten Punkt meiner Vitalität … es war 1879', 'Die Krankheit löste mich langsam heraus … Aber das heisst ja denken' · [Gutenberg #7202 사본](https://web.archive.org/web/2024id_/https://www.gutenberg.org/cache/epub/7202/pg7202.txt) | 확인됨 |
| 마르쿠스 아우렐리우스 | 『명상록』 4.49 'Ἀτυχὴς ἐγώ … οὐμενοῦν ἀλλ' εὐτυχὴς ἐγώ' · [el.wikisource](https://el.wikisource.org/wiki/%CE%A4%CE%B1_%CE%B5%CE%B9%CF%82_%CE%B5%CE%B1%CF%85%CF%84%CF%8C%CE%BD/4) | 확인됨 |
| 세네카 | 『헬비아 위로』 8.4 'Quidquid optimum homini est … nec dari nec eripi potest', 2.5 'intra uicesimum diem quam filium meum …' · [The Latin Library](https://www.thelatinlibrary.com/sen/sen.consolatione3.shtml) | 확인됨 |
| 루소 | 말제르브 둘째 편지 'inspiration subite', 'l'homme est bon naturellement, & que c'est par ces institutions seules' · [Wikisource](https://fr.wikisource.org/wiki/Lettres_%C3%A0_Malesherbes) | 확인됨 |
| 붓다 | DN 16 'Ekūnatiṁso vayasā subhadda, yaṁ pabbajiṁ' · MN 26 'daharova samāno susukāḷakeso … pabbajiṁ' · [SuttaCentral](https://suttacentral.net/mn26/pli/ms) | 확인됨 |
| 공자 | 「위령공」 1 '在陳絕糧 … 君子固窮，小人窮斯濫矣' · [Wikisource](https://zh.wikisource.org/wiki/論語/衛靈公第十五) | 확인됨 |
| 노자 | 『사기』 63 '見周之衰，乃遂去', '君子得其時則駕，不得其時則蓬累而行', '世莫知其然否' · [Wikisource](https://zh.wikisource.org/wiki/史記/卷063) | 확인됨 |
| 장자 | 「지락」 '是其始死也，我獨何能无概然 … 故止也' · [Wikisource](https://zh.wikisource.org/wiki/莊子/至樂) | 확인됨 |
| 소크라테스 | 『변론』 21b 'πολὺν μὲν χρόνον ἠπόρουν', 21d 'ὥσπερ οὖν οὐκ οἶδα, οὐδὲ οἴομαι' · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0169:text=Apol.:section=21b) | 확인됨 |
| 플라톤 | 『일곱째 편지』 324b 'νέος ἐγώ ποτε ὢν', 325e 'τελευτῶντα ἰλιγγιᾶν', 326b 'λήξειν τὰ ἀνθρώπινα γένη' · [Perseus](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0163:letter=7:section=325e) | 확인됨(진위 논란은 uncertain에) |
| 아리스토텔레스 | 『열전』 5.3 'ἀπῆρε πρὸς Ἑρμίαν', 5.7 'Ἀρετά, πολύμοχθε γένει βροτείῳ' · [el.wikisource](https://el.wikisource.org/wiki/Βίοι_φιλοσόφων/Ε) | 확인됨 |
| 에피쿠로스 | 『열전』 10.15 '(ἔτη) δύο πρὸς τοῖς ἑβδομήκοντα', 10.22 'ἀντιπαρετάττετο δὲ πᾶσι τούτοις τὸ κατὰ ψυχὴν χαῖρον' · [el.wikisource](https://el.wikisource.org/wiki/Βίοι_φιλοσόφων/Ι) | 확인됨 |
| 칸트 | 『활력의 참된 측정』 머리말 VII 'Ich habe mir die Bahn schon vorgezeichnet … nichts soll mich hindern ihn fortzusetzen', AA I, 10 · [korpora.org](https://korpora.org/kant/aa01/010.html) | 확인됨 |
| 사르트르 | 「일흔 살의 자화상」(Situations X, Gallimard 1976) 180~181쪽 회고 — 보호 저작물이라 요약만. 원문 문장이 보이는 학술 자료 3건 | 2차 확인(12/4) → [french-2026-12.md](verification/french-2026-12.md) |
| 원효 | 『송고승전』 권4 「의상전」 '心生故種種法生，心滅故龕墳不二。又三界唯心，萬法唯識。心外無法，胡用別求？我不入唐' · [CBETA T50n2061 p0729a](https://cbdata.dila.edu.tw/stable/juans?work=T2061&juan=4) | 확인됨 |
| 쇼펜하우어 | 『의지와 표상』 2판(1844) 머리말 'Nicht den Zeitgenossen, nicht den Landsgenossen, — der Menschheit übergebe ich …' · [Internet Archive 1844년판](https://archive.org/download/dieweltalswille00unkngoog/dieweltalswille00unkngoog_djvu.txt) | 확인됨(흔히 도는 'Landsleuten'은 원전에서 'Landsgenossen') |

- 확인 못 함 2개: 사르트르 회고(보호 저작물, 종이책 확인 필요), 마르크스 편지 독일어 원문(MEW 28 종이책 또는 MEGA III/7). → 사르트르 회고는 12/4 2차 확인(Situations X 180~181쪽, [french-2026-12.md](verification/french-2026-12.md)). 마르크스는 12/4 MEW 28·MEGA² III/7 스캔으로 확인됨(위 표). 'etwas Vernünftiges'는 '무언가 제대로 된(분별 있는) 일'에 가깝고, heldOnto의 '의미 있는 일'은 영어판 'something worthwhile'에 가까운 풀이다(뜻은 어긋나지 않아 그대로 둠).
- 이야기 속 사실 가운데 전기에만 있는 것(쇼펜하우어 수강생 수, 칸트가 대학을 떠난 시기, 원효의 연대, 공자의 주유 기간 등)은 각 파일 uncertain에 적었다.

## 추가 대조: 철학자별 응원 문장 근거 (2026-12-03)

`content/cheer.json`(초안)의 문장 가운데, 기존 카드·심화 인용과 같은 대목이 아닌 3명의 근거를 원전으로 확인했다.

| 철학자 | 원전 · 사이트 | 결과 |
|---|---|---|
| 토마스 아퀴나스 | 신학대전 1부 1문 8절 이론 2에 대한 답, "Cum enim gratia non tollat naturam, sed perficiat" · [Corpus Thomisticum](https://www.corpusthomisticum.org/sth1001.html) | 확인됨. 흔히 인용되는 직설법 'non tollit … perficit'가 아니라 원문은 접속법 'tollat … perficiat' |
| 프로이트 | 정신분석 강의 새로운 연속 31강 끝, "Wo Es war, soll Ich werden." · [Internet Archive, 전집 GW 15권(1940) 86쪽](https://archive.org/details/freud-1940-gw-15) | 확인됨(쪽수 86) |
| 푸코 | 처음 적은 『주체의 해석학』(1981~82 강의)은 공개 원전으로 내용을 확인할 수 없음(보호 저작물). 확인 가능한 근거로 바꿈: 『성의 역사』 3권 『자기 배려』(Le Souci de soi, 1984), 책 제목과 주제 · [Wikipedia fr 「Histoire de la sexualité」](https://fr.wikipedia.org/wiki/Histoire_de_la_sexualit%C3%A9) | 고침(근거 교체, 원문 인용 없음) |

## 추가 대조: 외부 감사 4차 (2026-12-04)

| 카드 | 원전 · 사이트 | 결과 |
|---|---|---|
| anxiety-empty-kierkegaard | 『죽음에 이르는 병』 1편 C, A, a), α) 「무한성의 절망」 끝 · [SKS(tekster.kb.dk)](https://tekster.kb.dk/text/sks-sd-txt-root), SKS 11권 148쪽(다음 줄 'β) Endelighedens Fortvivlelse'부터 149쪽) | 확인됨. 원문 "Den største Fare, den at tabe sig selv, kan i Verden gaae saa stille af som var det Ingenting."가 SKS 본문과 글자 단위로 같음(감사에서 추정한 '…som var det Intet'형은 SKS 본문이 아님). 위치도 맞음 |
| life-freedom-michel-foucault | 대담 「자유의 실천으로서 자기 배려의 윤리」(1984) · 보호 저작물이라 원본 대조 못 함. 2차 자료: 파리8대학 박사논문(theses.fr 2017PA080137)이 같은 문장을 『말과 글』 2권 1531쪽으로 인용, 스페인어 번역본([Nombres, UNC](https://revistas.unc.edu.ar/index.php/NOMBRES/article/download/2276/1217))에서 '자유는 윤리의 존재론적 조건, 윤리는 자유가 취하는 숙고된 형태'로 같은 자리 확인 | 대조 못 함(보호 저작물), 2차 자료 2건과 일치. 라벨은 '의역' → '해석'으로 고침(정정 기록) |

## 남은 일

- 사르트르 6개: 12/4 2차 확인(Nagel판·Folio판 쪽, → [french-2026-12.md](verification/french-2026-12.md)). 원본 대조는 종이책으로만 가능.
- ~~『바티칸 금언집』 25: Usener 『Epicurea』 같은 인쇄본 스캔으로 확인해야 한다.~~ → 12/4 Bailey 1926 스캔 108쪽으로 확인됨.
- 실천: 사르트르 2개는 원문 없이 위치만(12/4 위치 2차 확인), 시몬 베유 2개는 12/4 La Colombe판 스캔으로 119·122쪽 원전 확인.
- 아리스토텔레스 행 번호: 필요하면 Bywater판 스캔(OCT)으로 확인한다.
