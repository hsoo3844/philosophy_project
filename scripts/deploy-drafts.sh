#!/usr/bin/env bash
# 검토용 미리보기 배포(초안 카드 포함): https://drafts.philosophy-project.pages.dev
# 본 사이트와 같은 Pages 프로젝트의 'drafts' 브랜치 배포(미리보기)다. 검색 제외·방문 통계 차단은 scripts/mark-preview.ts.
# D1: preview 환경은 staging D1에 바인딩된다(wrangler.toml [env.preview]). drafts 주소의 쓰기 API는 여전히
# 검사만 하고 D1에 쓰지 않는다(src/lib/deploy-host.ts). 공감 수 조회는 staging 값을 보여 준다.
# 사용: fnm exec --using=22 npm run deploy:drafts  (최신 develop에서, 이 컴퓨터의 wrangler 로그인 필요)
set -euo pipefail
cd "$(dirname "$0")/.."

SHOW_DRAFTS=1 npx next build
npx tsx scripts/csp-inline.ts

npx tsx scripts/mark-preview.ts

npx --yes wrangler@4 pages deploy out --project-name philosophy-project --branch drafts --commit-dirty=true
