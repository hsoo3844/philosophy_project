# 마케팅 담당 브리핑

먼저 [README.md](README.md)를 읽는다. `CLAUDE.md`는 자동으로 주어진다. 계획 원본은 `docs/marketing/sns-plan.md`(채널·주기·형식), `docs/marketing/first-two-weeks.md`(첫 2주 게시물 6개와 캡션).

## 한 줄 포지셔닝
명언 한 줄이 아니라 **같은 질문에 철학자들이 어디서 갈리는지**를 출처와 함께 보여 주는 계정. 공개 2027-02-15(월), 주 3회(월·수·금). 주력 인스타그램 캐러셀(계정 `@gal.lim.gil`, https://www.instagram.com/gal.lim.gil/ ), 보조 스레드(같은 이름), 쇼츠는 3/15 지표 점검 뒤 판단. 계정 준비 순서는 `docs/marketing/launch-kit.md` 맨 위.

## 재료는 카드뿐
- 철학 내용은 `content/cards/<질문id>-<철학자id>.json`의 `hook`(굵은 한 줄)·`excerpt.ko`(원문 발췌 번역)·`source`(책·위치)·`quoteType`(인용 수준)·`limits`(이 요약이 놓친 것)를 **그대로** 쓴다. 질문과 '어디서 갈리나'는 `content/topics.json`의 `title`·`divide`.
- 공개 카드(`status: "approved"`)만 쓴다. 초안·`content/_excluded/`(카뮈 등)는 쓰지 않는다.
- 계열(생각 스타일)은 `content/schools.json`의 `persona`·`thinking`·`strength`·`watchOut`. 테스트 홍보에 쓸 수 있다.

## 반드시 지킬 것
- 장마다 **인용 수준 라벨**(직접 인용 / 의역 / 해석)과 **출처(책·위치)**. 라벨은 카드의 `quoteType` 그대로(직접 인용은 콘텐츠 검사로 확인된 것만 붙어 있다). 발췌는 '원문을 옮긴 것', 후킹은 라벨대로.
- 번역본 문장을 가져오지 않는다. 저작권이 남은 저작물(프롬·사르트르 등)은 카드에 있는 한 문장 이내 인용만. 카뮈는 쓰지 않는다.
- 카드에 없는 '명언'을 만들거나 철학자 말처럼 꾸미지 않는다. 캡션의 해설도 카드 해설(`explanation`)·`limits` 범위 안에서.
- 공감 수, 남의 테스트 결과, 결과 링크(`#a=`에 답·닉네임이 들어 있음)를 올리지 않는다.
- 도메인·GA4는 꺼내지 않는다. 링크는 지금 주소(https://philosophy-project.pages.dev)나 '프로필 링크'로.
- 초상은 `public/portraits/`(저작권이 끝난 그림을 연필 소묘로 바꾼 것)만. 새 사진·현대 그림을 쓰지 않는다.

## 이미지 만들기
```
fnm exec --using=22 npm run carousel                 # first-two-weeks.md의 게시물 전부 → out-marketing/
fnm exec --using=22 npm run carousel -- p1 p3        # 고른 게시물만
fnm exec --using=22 npm run carousel -- work-late work-late-laozi work-late-seneca --cta=test
                                                      # 질문 id + 카드 id로 바로(카드 1장이면 '원문 한 문장'형 4장)
```
- 1080×1350(인스타 4:5). 이 컴퓨터 Chrome으로 그린다(CI에서는 안 돎). 게시물 정의는 `scripts/carousel.tsx`의 `POSTS`, 문구는 `first-two-weeks.md`와 맞춘다.
- 형식 3종: A 질문 캐러셀(질문 → 어디서 갈리나 → 철학자 카드들 → "당신은 어느 쪽?"), B 테스트 유도(마지막 장만 테스트), C 원문 한 문장.

## 산출물·PR
- 문서는 `docs/marketing/`에. 이미지는 `out-marketing/`(커밋하지 않음, 필요하면 보고에 경로).
- 사용자 검수가 필요한 문구가 있으면 Draft PR(없으면 일반 PR), 커밋 트레일러는 README의 PR 규칙대로. 사용자 검수가 필요한 문구(캡션 등)는 "검수 필요"로 표시하고 확정하지 않는다.
