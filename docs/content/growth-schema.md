# 성장 콘텐츠 스키마 (2026-12-03, 사용자 승인)

서비스 최종 목적: **혼란스러운 청년이 들어와 내 상태가 어떤지, 어떤 철학자가 와닿는지, 내 성향과 맞는지를 깨닫고, 그걸 통해 삶을 어떻게 이끌어 나갈지 생각할 기반과 힘을 얻는 것.**
그래서 "닮은 철학자를 알고 끝"이 아니라 결과·철학자 페이지에서 **오늘 해 볼 것**, **지금 당신에게 묻는 질문**, **가장 먼 사람이 건네는 한마디**, **이 사람도 흔들렸다**로 잇는다.

- 스키마 정의: `src/lib/content/schema.ts`(`practicesSchema`·`askSchema`·`crisisSchema`, 글자 수 `GROWTH_LIMITS`)
- 검사: `src/lib/content/validate.ts`(명단·중복·글자 수·이어지는 카드), `npm run check`
- 화면: `src/components/growth/Growth.tsx`, 결과 `src/components/test/PeopleBlock.tsx`, 철학자 `src/app/philosophers/[id]/page.tsx`
- 공개 규칙: 항목마다 `status`. 배포 빌드는 `approved`만(`SHOW_DRAFTS=1` 미리보기는 전부). `approved`에는 `reviewedAt`(YYYY-MM-DD) 필수.
  `npm run check:built`가 초안 문구가 `out/`에 새지 않았는지 확인한다.
- 카드 이미지·OG에는 넣지 않는다.

## 파일 (철학자 한 명 = 파일 하나, 파일 이름 = 철학자 id)

### `content/practices/<철학자id>.json` — 오늘 해 볼 것
```json
{
  "thinker": "seneca",
  "items": [
    {
      "id": "evening-review",
      "title": "≤20자",
      "how": "≤140자: 오늘 실제로 할 것(구체 행동)",
      "why": "≤140자: 이 사람이 왜 이걸 권했나",
      "source": { "work": "분노에 대하여", "locus": "3권 36장" },
      "original": "원어 발췌(선택)",
      "ko": "≤80자: 발췌 번역(선택)",
      "quoteType": "direct | paraphrase | interpretation",
      "limits": "≤160자: 이 실천이 놓친 것·주의",
      "status": "draft | approved",
      "reviewedAt": "2026-12-03"
    }
  ]
}
```
- 2~3개(1개면 경고, 4개 이상은 오류). 화면: 결과 '{이름}이라면 오늘 이렇게', 철학자 페이지 '오늘 해 볼 것'. 제목·할 것·인용 수준 라벨은 늘 보이고, '왜?'를 펼치면 why·발췌·출처·놓친 것.

### `content/ask/<철학자id>.json` — 지금 당신에게 묻는 질문 + 가장 먼 사람에게 건네는 한마디
```json
{
  "thinker": "seneca",
  "askYou": [
    {
      "id": "anger-in-your-hands",
      "question": "≤60자: 이 사람이 지금 당신에게 물을 질문",
      "cardId": "anxiety-anger-seneca",
      "basis": { "work": "분노에 대하여", "locus": "1권 1장" },
      "status": "draft | approved",
      "reviewedAt": "2026-12-03"
    }
  ],
  "toOpposite": {
    "text": "≤90자: 성향이 가장 먼 사람에게 건네는 한마디",
    "why": "≤140자",
    "basis": { "work": "…", "locus": "…" },
    "quoteType": "direct | paraphrase | interpretation",
    "status": "draft | approved",
    "reviewedAt": "2026-12-03"
  }
}
```
- `askYou` 3개 권장(1~3개). `cardId`는 있는 카드 id여야 하고(없으면 오류), 그 카드가 공개일 때만 '이 질문의 카드 →' 링크가 생긴다. 답 입력·저장 없음.
- `toOpposite`(선택)은 결과에서 **이 철학자가 '가장 먼 1명'으로 나올 때** 그 블록에 보인다.

### `content/crisis/<철학자id>.json` — 이 사람도 흔들렸다
```json
{
  "thinker": "seneca",
  "age": "그때 나이(예: \"29세\", \"20대 후반\")",
  "title": "≤30자",
  "story": "≤320자: 무엇에 흔들렸나(사실만)",
  "heldOnto": "≤140자: 그때 붙잡은 생각",
  "sources": [{ "work": "…", "locus": "…" }],
  "uncertain": "≤120자: 전기적 논란·불확실한 점(선택)",
  "status": "draft | approved",
  "reviewedAt": "2026-12-03"
}
```
- 철학자 페이지 소개 바로 아래(주장보다 앞). `uncertain`은 '확실하지 않은 점'으로 접혀 있다.

## 승인 스크립트(approve-script)와 맞출 점
- 승인 대상 단위: practices는 `items[]` 항목마다, ask는 `askYou[]` 항목마다와 `toOpposite`, crisis는 파일 전체. 승인 = `status: "approved"` + `reviewedAt: 오늘`.
- 명령: `npm run approve -- practices:<철학자>`(그 파일의 초안 항목 전부) · `practices:<철학자>/<항목>` · `practices:<항목>`(항목 id가 하나뿐일 때) · `ask:…`(같은 규칙) · `opposite:<철학자>` · `crisis:<철학자>`, `--all-drafts`에 포함. `GROWTH_EXAMPLES=1 npm run approve -- --all-drafts --dry-run`으로 예시 데이터 표 확인(예시로는 dry-run만).
- 정정 기록(`content/corrections.json`)에 남길 때 대상 표기 제안: `{ "type": "practice", "id": "<철학자id>/<항목id>" }`, `{ "type": "ask", "id": "<철학자id>/<항목id 또는 toOpposite>" }`, `{ "type": "crisis", "id": "<철학자id>" }`.

## 예시 데이터
`content/_examples/{practices,ask,crisis}/`는 화면·E2E 확인용 가짜 데이터다(문장에 `[예시]`). `GROWTH_EXAMPLES=1`일 때만 읽는다(`npm run build:e2e`, `check:built`, E2E). 배포 빌드에는 들어가지 않고, 같은 철학자의 실제 파일이 생기면 실제 파일이 이긴다. 콘텐츠 팀은 이 폴더를 고치지 않는다.
