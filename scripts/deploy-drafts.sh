#!/usr/bin/env bash
# 검토용 미리보기 배포(초안 카드 포함): https://drafts.philosophy-project.pages.dev
# 본 사이트와 같은 Pages 프로젝트의 'drafts' 브랜치 배포(미리보기)다. 검색엔진에 나오지 않게 robots.txt와 X-Robots-Tag를 덮어쓴다.
# D1: preview 환경도 본 사이트와 같은 D1에 바인딩돼 있다(12/4 확인). 그래서 미리보기 주소의 쓰기 API(공감·의견·카운터·채팅 횟수)는
# 검사만 하고 D1에 쓰지 않는다(src/lib/deploy-host.ts). 공감 수 조회는 실서비스 값을 읽기만 한다.
# 사용: fnm exec --using=22 npm run deploy:drafts  (최신 main에서, 이 컴퓨터의 wrangler 로그인 필요)
set -euo pipefail
cd "$(dirname "$0")/.."

SHOW_DRAFTS=1 npx next build

printf 'User-agent: *\nDisallow: /\n' > out/robots.txt
# 본 사이트 보안 헤더(public/_headers → out/_headers) 뒤에 검색 제외를 덧붙인다.
printf '\n/*\n  X-Robots-Tag: noindex, nofollow\n' >> out/_headers

npx --yes wrangler@4 pages deploy out --project-name philosophy-project --branch drafts --commit-dirty=true
