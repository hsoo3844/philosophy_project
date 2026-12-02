# 공개 체크리스트 (2027-02-15)

M8 완료 기준. 모두 체크되면 공개한다. (담당) 표시가 없으면 Claude가 한다.

## 계정·배포 (사용자 → Claude)
- [x] Cloudflare 계정·`wrangler login` (12/2)
- [x] D1 `philosophy-empathy` 생성(APAC), `wrangler.toml`에 id (12/2)
- [x] 원격 D1에 empathy 테이블 (12/2)
- [x] Pages 프로젝트 `philosophy-project` 생성·첫 배포(직접 업로드, `npm run deploy`) → https://philosophy-project.pages.dev (12/2)
- [x] 자동 배포 워크플로(병합 직후 배포) (12/2)
- [ ] Cloudflare API 토큰 만들어 GitHub secret `CLOUDFLARE_API_TOKEN`에 등록 (사용자)
- [ ] 배포 환경 변수: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_EMPATHY=1`, `NEXT_PUBLIC_CONTACT_EMAIL`
- [ ] GA4 속성 만들기, 측정 ID 전달 (사용자)
- [ ] GA4 데이터 보존 기간 2개월로 설정(개인정보처리방침 2번과 맞춤) (사용자)
- [ ] 배포 주소에서 GA4 실시간 보고서에 이벤트 7개가 보이는지 확인 (M6 완료 기준)

## 이름·도메인
- [ ] 서비스 이름 확정 (사용자) — 초안 '갈림길' 반영 중
- [ ] 도메인 구매·Pages 연결, `NEXT_PUBLIC_SITE_URL` 교체
- [x] 연락처: 사용자 Gmail(`src/lib/site.ts`의 `CONTACT_EMAIL`) (12/2)

## 콘텐츠
- [x] 카드 27장 `approved` (12/2 검수 통과, 카뮈 제외)
- [ ] 프롬 인용 쪽수를 `source.location`에 추가 (사용자)
- [x] 테스트 25문항 초안, 계열별 최대 점수 균형 검산(27~30점, 자동 검사)
- [x] 테스트 25문항 문구 검수 (12/2)
- [ ] (나중에) 카뮈 저작권 확인 후 `content/_excluded/`에서 되돌리기
- [x] 공감 버튼 문구 확정: "나랑 비슷해 / 나랑 달라"(11/30)

## 정책
- [ ] 개인정보처리방침(`/privacy`) 검토 (사용자). 시행일 `src/lib/site.ts`의 `PRIVACY_EFFECTIVE_DATE`
- [ ] 소개 페이지(`/about`) 검토 (사용자)

## 품질 (2026-11-30 1차 점검 완료, 공개 직전 다시)
- [x] axe 접근성 점검: 전 화면 밝은·어두운 테마 위반 0
- [x] 키보드 조작: "왜?" 설명, 카드 펼침, 테스트 라디오·다음, Esc
- [x] 모바일(390px)·데스크톱 화면 확인, 테마 선택(시스템/밝게/어둡게) 동작·새로고침 유지·깜빡임 없음
- [x] 404 페이지, sitemap.xml, robots.txt(`/api/` 제외)
- [x] 공유 이미지(9:16, 결과 화면 '결과 이미지 저장') (12/2)
- [ ] 링크 미리보기(OG) 이미지
- [ ] 실제 휴대폰(iOS Safari, Android Chrome)에서 한 번씩 확인 (사용자)
