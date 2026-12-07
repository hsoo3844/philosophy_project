# 철학자 초상 만들기

원본은 저장소에 두지 않는다(용량). 출처 목록(`content/portraits.json`)에서 언제든 다시 받아 같은 결과를 만든다.

1. `python3 fetch.py <원본폴더>`: `content/portraits.json`에 적힌 위키미디어 공용 파일을 그대로 다시 받는다(새 원본을 찾지 않음).
2. `python3 sketch.py <원본폴더> public/portraits`: 모두 같은 기준으로 연필 소묘 webp(256px)와 `silhouette.webp`를 만든다.
   - 얼굴 위치는 `faces.json`(`[얼굴 중심 x, y, 얼굴 높이]`, 원본 비율). 크롭 확인은 `--preview`.
   - 처리 파라미터(얼굴 비율·잡티 제거·명암·선 굵기·배경 평탄화)는 `sketch.py` 맨 위 `P` 한곳에. 기본은 모두 같은 값.
   - 원본 한계로 40px에서 얼굴이 안 읽히는 사람만 `faces.json`에 `{"face": [...], "tune": {P의 키: 값}}`로 보정(공자 `invert`(탁본), 노자 대비·선 강화).
3. `npm run og`(링크 미리보기 다시 그리기) → `npm run check`(초상 파일·OG 파일 존재 확인).

처리 기준(디자인 리뷰 2026-12-03)
- 얼굴(머리선~턱) 높이가 원 지름의 약 58%, 얼굴 중심은 위에서 46%.
- 배경은 GrabCut으로 인물만 남기고 종이색으로 평탄화(글씨·검은 모서리·벽 무늬 제거).
- 쓸 수 있는 초상이 없거나 본인 초상이 아닌 원본(예: 예전 원효 원본이던 보살상)은 실루엣. `content/portraits.json`에서 빼면 실루엣이 된다.

원본 교체 기록(2026-12-03): 공자 → 오도자(685–758) '선사공자행교상' 탁본(공용 PD-Art PD-old-100, 이전: 서한 고분 벽화 345px), 장자 → 화조립(원나라 14세기) '현문십자도' 장자(공용 PD-old-70-expired, 상하이박물관 소장, 이전: 비단 위 옅은 선). 둘 다 작자 사망 수백 년.

권리 기준(감사 3차, 2026-12-03): 원본은 **퍼블릭 도메인·CC0만**. `content/portraits.json`의 `basis`(근거)·`died`(원작자 사망 시점)를 채우고, 조각 사진은 조각(PD-old)과 사진(PD-self·CC0) 권리를 둘 다 적는다. 콘텐츠 검사가 basis 없음·다른 라이선스·'Unknown author' 칸을 막는다.
- 정약용: 공용 파일의 출처가 공유마당(작가·연대 미상)이고 원 페이지 이용 조건을 확인하지 못함(접속 403/503). 1974년 표준영정(장우성, 2005년 사망) 계열일 수 있어 실루엣으로 바꿈. 조선 시대에 그린 진본 초상은 확인되지 않음.

원본 추가(2026-12-07, 공용 파일 페이지에서 라이선스 직접 확인):
- 원효: 교토 고잔지(高山寺) 소장 13세기 '원효상(元暁像)'(공용 PD-Art PD-old-100). 평면 회화를 그대로 찍은 사진이라 사진에 새 권리가 없다(PD-Art). 비단 결·광배 무늬 때문에 노자처럼 대비·선을 보정(`faces.json` tune).
- 정약용: 정인호 편 『초등대한역사』(1908) 삽화(공용 PD-old-70-expired, 국사편찬위원회 우리역사넷 디지털화). 편찬자 1945년 사망이라 한국 기준 보호기간 만료, 1908년 출판이라 삽화가가 따로 있어도 만료. 목판 삽화라 선이 진해 세네카처럼 명암을 줄임. 1974년 표준영정(장우성)은 쓰지 않음.
- 시몬 베유(사용자 승인 12/7): 1943년 자유 프랑스 신분증 사진(공용 `Simone_Weil_1943.jpg`, PD-ID-France + PD-1996). 근거는 '규격 신분증 사진은 원본성이 없다'는 해석이고, 이를 직접 확정한 판결은 찾지 못함(일반 기준 Cass. 1re civ. 15 mai 2015 n°13-27.391, 인물 사진도 원본성이 있을 수 있다는 EU Painer C-145/10). 촬영자 미상·83년 전이라 위험 낮음~중간. 더 확실한 원본이나 유족 허락이 생기면 교체.
- 미셸 푸코: 실루엣 유지(갱신 예정, `docs/launch-checklist.md` 나중에). → 12/7 교체, 아래.

푸코 교체(2026-12-07, 사용자 지정, #222)
- 출처: 공용 `Photo of Michel Foucault on 1970 dustjacket of The Order of Things.jpg` — 1970년 미국판 『말과 사물(The Order of Things)』(Pantheon Books) 표지 사진, 사진가 제리 바우어(Jerry Bauer, 1934–2010). 원본 사진은 저장소에 넣지 않고 같은 `sketch.py` 소묘(256px webp)만, 얼굴 위치·명암 보정은 `faces.json`.
- 권리 판단: 공용 라이선스는 PD-US-dust-jacket(저작권 표시 없이 발행돼 **미국에서만** PD). 한국·프랑스 등에서는 사진가 사후 70년(2080년까지) 보호될 수 있어 확정 PD가 아니고, 소묘는 그 사진의 2차적 저작물이다. 위험 중간.
- 예외 처리: 위 '퍼블릭 도메인·CC0만' 기준의 예외로, `content/portraits.json`에 `userApproved`(사용자 승인 날짜 2026-12-07)와 `risk`(위험 설명)를 적은 항목만 콘텐츠 검사가 PD·CC0 밖 라이선스를 허용한다(`scripts/check-content.ts`). 다른 규칙(basis·died·출처)은 그대로. 권리자(바우어 유족·대리인) 연락이 오면 재확인·교체.

조사 기록(2026-12-07, 공용 파일 페이지·삭제 토론 직접 확인)
- 베유 공용 분류(Portraits of Simone Weil 등 약 15장): 'PD' 표시지만 대부분 블로그에서 옮긴 것이고 첫 공표 시점·작가 불명 근거가 없음. 1942 뉴욕(PD-EU-no author disclosure)·1921(PD-anon-70-EU)도 첫 공표 근거 없음. 프랑스 익명 저작물은 공표 후 70년이라 1955년 이전 책(『Attente de Dieu』 1950, Perrin·Thibon 1952)에 실린 사진이면 만료일 수 있으나 원본 확인 못 함. BnF 소개 페이지 초상은 이용 조건 없음. Rioult 소묘(CC BY-SA 4.0)는 1921 바덴바덴 사진을 옮긴 그림.
- 푸코: 1974 브라질(PD-BrazilGov인데 민간 신문 Correio da Manhã 사진), 1968 포르투갈 신문(통신사 사진 가능성), 1970 미국 책 표지(미국에서만 PD) 모두 쓰지 않음. 1971 자보르 사건 기자회견 사진은 드니 랑글루아(Denis Langlois, 변호사·작가)가 CC0로 올렸으나 본인이 사진 속에 있어 '본인 촬영 아님'으로 2020년 삭제(Commons:Deletion requests/Files in Category:Michel Foucault). CC BY·BY-SA 그림(PIFAL·Abode of Chaos·Ikusgela·Nemomain)은 보도사진을 옮겼거나 붙인 것이라 쓰지 않음. Europeana·Openverse에도 쓸 만한 것 없음.
- 직접 일러스트 조건: 사진 한 장의 구도·각도·명암·옷 주름을 옮기지 않고 여러 자료에서 특징만 참고해 새로 구성, 과정 기록. AI 생성은 학습한 사진 재현 위험 때문에 쓰지 않음.

허락 요청 문안(프랑스어, 연락은 사용자 몫). 랑글루아(1971 자보르 사건 사진)에게 푸코 사진 허락 요청은 **보류**(사용자 지정 사진 사용 중, 권리자 연락 시 재확인).
> Bonjour, nous réalisons un site non commercial d'initiation à la philosophie (en coréen). Nous souhaiterions utiliser une photographie de [Michel Foucault / Simone Weil] dont vous êtes l'auteur ou l'ayant droit, transformée en dessin au crayon (256 px), avec la mention « © [nom] ». Accepteriez-vous de nous accorder une autorisation gratuite, ou de la placer sous licence CC0 / CC BY ? Merci.
- BY·BY-SA였던 원본 교체: 붓다(사르나트 좌상 사진 BY-SA 3.0 → 사르나트 입불상 CC0), 마르쿠스(툴루즈 흉상 BY-SA 4.0 → 만토바 흉상 CC0), 사르트르(같은 1965년 Anefo 사진의 CC0 업로드), 세네카(베를린 이중 두상 사진 BY-SA 3.0 → 같은 두상의 1891년 마이어 백과사전 판화 PD), 플라톤(카피톨리니 사진 CC BY 2.5 → 피오클레멘티노 흉상 PD-self), 소크라테스(루브르 사진 CC BY-SA 2.5 → 피오클레멘티노 흉상 PD-self). 노자도 작가 사망 연도를 확인하지 못한 근대 그림 → 장로 '노자기우도'(명, 1538년경 사망).

새 원본을 더할 때(`collect.py`): 퍼블릭 도메인·CC0만(CC BY·BY-SA는 이미지마다 출처 표기가 필요해 쓰지 않는다). 저작권이 남은 사진·현대 그림(예: 20세기 인물 사진, 현대 화가의 표준영정)을 보고 따라 그리지 않는다(2차적 저작물). 그런 사람은 실루엣.
