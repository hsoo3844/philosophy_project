# 프로이트 원문·위치 대조 (2026-12-03)

프로이트(1856–1939)를 추가하며 쓴 원문을 공개 원전 스캔의 OCR 본문과 글자 단위로 대조한 기록이다.
프로이트는 1939년에 사망해 국내 보호기간이 끝났다(1962년 이전 사망 저작자). 번역은 모두 독일어 원문에서 직접 했다.

## 대조에 쓴 원전 (모두 Internet Archive, 퍼블릭 도메인 표기)

| 약호 | 판본 | Internet Archive id |
|---|---|---|
| GW 2/3 | Gesammelte Werke II/III, Die Traumdeutung (1942) | `freud-1942-gw-2-3` |
| GW 4 | Gesammelte Werke IV, Zur Psychopathologie des Alltagslebens (1941) | `freud-1941-gw-4` |
| GW 10 | Gesammelte Werke X, Werke aus den Jahren 1913–1917 (1946) | `freud-1946-gw-10` |
| GW 13 | Gesammelte Werke XIII (1940) | `freud-1940-gw-13` |
| GW 14 | Gesammelte Werke XIV, Werke aus den Jahren 1925–1931 (1948) | `freud-1948-gw-14` |
| 초판 | Das Unbehagen in der Kultur (1930) | `DasUnbehagenInDerKultur` |
| 초판 | Hemmung, Symptom und Angst (1926) | `Freud_1926_Hemmung_Symptom_und_Angst_k` |
| 초판 | Die Traumdeutung (1900) | `Freud_1900_Die_Traumdeutung_k` |
| GS 5 | Gesammelte Schriften V (1924, 「Trauer und Melancholie」 수록) | `Freud_1924_Zur_Technik_der_Psa_und_zur_Metapsychologie_k` |
| 편지 | Aus den Anfängen der Psychoanalyse. Briefe an Wilhelm Fließ (1950, 발췌본) | `b3135287x` |

방법: `_djvu.txt`(OCR)를 내려받아 원문을 찾고, 쪽수는 GW 스캔의 쪽 머리(쪽 번호 + 작품명)로 정했다. 줄 끝 하이픈 분리와 OCR 잡음(ß→B 등)은 무시했다. zeno.org와 Projekt Gutenberg-DE는 자동 접속이 막혀(403) 쓰지 않았다.

## 카드 4장

| 카드 | 원문 | GW | 초판·다른 판 | 결과 |
|---|---|---|---|---|
| anxiety-anxiety-sigmund-freud | Die Zweckmäßigkeit tritt aber wieder hervor, wenn die Gefahrsituation als herannahend erkannt und durch den Angstausbruch signalisiert wird. | 14권 165쪽 (8장) | 1926 초판 78쪽 | 확인됨 |
| relation-breakup-sigmund-freud | Tatsächlich wird aber das Ich nach der Vollendung der Trauerarbeit wieder frei und ungehemmt. | 10권 430쪽 | GS 5권 259쪽 | 확인됨 |
| relation-love-sigmund-freud | Niemals sind wir ungeschützter gegen das Leiden, als wenn wir lieben, niemals hilfloser unglücklich, als wenn wir das geliebte Objekt oder seine Liebe verloren haben. | 14권 441쪽 (2장) | 1930 초판 34~35쪽 | 확인됨 |
| life-happiness-sigmund-freud | man möchte sagen, die Absicht, daß der Mensch „glücklich“ sei, ist im Plan der „Schöpfung“ nicht enthalten. | 14권 434쪽 (2장) | 1930 초판 24쪽 | 확인됨 |

- 「Hemmung, Symptom und Angst」 8장: 1926 초판 OCR은 장 번호를 'VII'로 읽었지만, 앞에 'VI'이 두 번 나오고 첫 문장이 'Es ist Zeit, sich zu besinnen'이라 8장이다(GW 14권도 같은 자리).
- 라벨: 사랑 카드만 '직접 인용'(후킹 어절이 발췌 번역에 같은 순서로 모두 있음, `isDirectQuote` 통과). 불안·애도·행복은 후킹이 낱말을 바꿨으므로 '의역'.
- 해설 속 다른 문장도 같은 원전에서 확인: 애도를 방해하는 것은 해롭다(GW 10권 429쪽 „halten eine Störung derselben für unzweckmäßig, selbst für schädlich“), 불안을 신호로만 쓰려는 경향(GW 14권 176쪽 „die Angst nur als Signal zu verwenden“), 모두에게 맞는 조언은 없다(GW 14권 442쪽).

## 철학자 심화·명단

| 어디 | 원문 | 위치 | 결과 |
|---|---|---|---|
| 심화 claims[0] | Der Traum ist die (verkleidete) Erfüllung eines (unterdrückten, verdrängten) Wunsches. | 『꿈의 해석』 4장, GW 2/3권 166쪽 · 1900 초판 111쪽 | 확인됨 |
| 심화 claims[1] | (행복 카드와 같은 문장) | GW 14권 434쪽 | 확인됨 |
| 심화 claims[2] | (애도 카드와 같은 문장) | GW 10권 430쪽 | 확인됨 |
| profileNote '쇼펜하우어 철학의 항구' | daß wir unversehens in den Hafen der Philosophie Schopenhauers eingelaufen sind | 『쾌락 원칙을 넘어서』 6장, GW 13권 53쪽 | 확인됨 |

## 성장 콘텐츠

| 어디 | 원문·근거 | 위치 | 결과 |
|---|---|---|---|
| practices p1 | Gewisse Unzulänglichkeiten unserer psychischen Leistungen … und gewisse absichtslos erscheinende Verrichtungen erweisen sich, … als wohlmotiviert und durch dem Bewußtsein unbekannte Motive determiniert. | 『일상생활의 정신병리학』 12장 첫머리, GW 4권 267쪽 | 확인됨(가운데 줄표 삽입구를 …로 줄임. 원전은 낱말 몇 개를 띄어 쓴 강조체) |
| practices p2 | 5장 A 'Das Rezente und das Indifferente im Traum' | 『꿈의 해석』 | 장 제목만 근거(발췌 없음) |
| practices p3 | Es gibt hier keinen Rat, der für alle taugt; ein jeder muß selbst versuchen, auf welche besondere Fasson er selig werden kann. | 『문명 속의 불만』 2장, GW 14권 442쪽 | 확인됨 |
| ask toOpposite | „Wiederkehr des Verdrängten“ | 「억압」(1915), GW 10권 256~257쪽 | 낱말 확인됨 |
| crisis | „Auf irgendeinem der dunkeln Wege hinter dem offiziellen Bewußtsein hat mich der Tod des Alten sehr ergriffen.“ / „Ich habe nun ein recht entwurzeltes Gefühl.“ | 플리스 편지 50번, 1896.11.2 (1950 발췌본) | 확인됨 |
| crisis | „Ich glaube an meine Neurotica nicht mehr.“ / „frisch, heiter, verarmt, derzeit beschäftigungslos“ | 플리스 편지 69번, 1897.9.21 | 확인됨 |
| crisis | „Es erwies sich mir als ein Stück meiner Selbstanalyse, als meine Reaktion auf den Tod meines Vaters“ | 『꿈의 해석』 2판 머리말(1908), GW 2/3권 X쪽 | 확인됨 |
| crisis '학계가 차갑게' | 크라프트에빙의 평 „Es klingt wie ein wissenschaftliches Märchen“(1896.4.26 편지) | 1950 발췌본 | 확인됨 |

## 확인 못 한 것·주의

- **빈스방거 편지(1929)는 쓰지 않음**: 처음 초안의 애도 카드 limits·심화에 '대신할 것은 끝내 찾지 못한다'(1929년 빈스방거에게 보낸 편지)를 넣었으나 원문을 대조하지 못해 뺐다(메인 담당 지시 12/3). 심화 limits는 원문으로 확인한 「애도와 멜랑콜리」 대목 „daß der Mensch eine Libidoposition nicht gern verläßt, selbst dann nicht, wenn ihm Ersatz bereits winkt“(GW 10권 430쪽)로 대신했다.
- **'사랑하고 일하라'(Lieben und arbeiten)**: 에릭슨이 전한 말로 프로이트 저작에서 확인되지 않아 쓰지 않았다. 일의 의미 질문에도 카드를 두지 않았다(『문명 속의 불만』 2장의 일에 대한 각주는 주장이 각주 수준이라 억지 배치가 될 수 있음).
- **「Trauer und Melancholie」 제목**: 국내 번역은 '슬픔과 우울증'(열린책들), '애도와 멜랑콜리'가 함께 쓰인다. 카드 본문이 Trauer를 '애도'로 옮기므로 「애도와 멜랑콜리」로 통일했다.
- 1950년 플리스 편지 발췌본은 편집자가 줄인 판이다. 인용한 문장은 그 판에 있는 그대로다(1985·1986년 전체본과의 대조는 못 함).
  - 12/4 재시도: 전체본(Masson 편, 독일어판 『Briefe an Wilhelm Fließ 1887–1904』 S. Fischer 1986, 2판 1999)은 보호 저작물이라 공개 스캔이 없다. Internet Archive 본문 검색으로 인용 문구 4개('entwurzeltes Gefühl'·'dunkeln Wege hinter dem offiziellen Bewußtsein'·'an meine Neurotica nicht mehr'·'wissenschaftliches Märchen')를 찾았으나 나온 것은 1950 발췌본 두 스캔(`b3135287x`·`freud-1950-aus-den-anfaengen`), 1960 『Briefe 1873–1939』, 2차 문헌뿐이다. **확인 못 함**.
  - 2차 확인: 오픈 액세스 책(OAPEN, IA `oapen-20.500.12657-86048`)이 'Ich glaube an meine Neurotica nicht mehr'를 '(Freud, 1887-1904/1999, S. 283)', 곧 전체본 2판 283쪽으로 인용한다. 영어 문헌(IA `wolfmansburden00john`)은 크라프트에빙의 'wissenschaftliches Märchen'을 영어판 전체본(Freud 1985) 184쪽으로 인용한다. 문구가 1950판과 같다.
  - 대응안(추천: **출처 표기 그대로**): crisis 출처가 이미 '1950' 발췌본을 명시하고 uncertain에 '1950년 발췌본, 1985·1986년 전체본'을 적었다. 인용 문구가 2차 자료상 전체본과도 같으므로 문장 약화·원문 빼기는 필요 없다. 콘텐츠는 바꾸지 않았다.
- 초상: 막스 할버슈타트(1882–1940) 사진, 1921년경. 공용 표기 Public domain(PD-old-80-expired, 미 의회도서관 소장본도 PD).
