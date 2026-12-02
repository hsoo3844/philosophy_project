#!/usr/bin/env bash
# 어드민 배포(사용자 요청 2026-12-02): 별도 Cloudflare Pages 프로젝트 philosophy-admin → https://philosophy-admin.pages.dev
# - 아이디·비밀번호는 그 프로젝트의 비밀값(ADMIN_USER, ADMIN_PASSWORD)에만 있다. 바꾸려면:
#   printf '%s' '<새 값>' | npx wrangler@4 pages secret put ADMIN_PASSWORD --project-name philosophy-admin
# - 본 사이트의 wrangler.toml(D1 등)과 섞이지 않게, 필요한 것만 임시 폴더에 모아 거기서 배포한다.
set -euo pipefail
cd "$(dirname "$0")/.."

ADMIN_SITE=1 npx next build

STAGE=.admin-deploy
rm -rf "$STAGE"
mkdir -p "$STAGE/functions" "$STAGE/src/lib/admin"
cp -R out "$STAGE/out"
# 어드민 프로젝트는 모든 경로에 인증(루트 미들웨어). /admin 경로 미들웨어만으로는 /%61dmin/ 같은 인코딩 경로가 새었다(감사 12/3).
cp scripts/admin-site-middleware.ts "$STAGE/functions/_middleware.ts"
cp src/lib/admin/auth.ts "$STAGE/src/lib/admin/"
printf '/ /admin/ 302\n' > "$STAGE/out/_redirects"
printf 'User-agent: *\nDisallow: /\n' > "$STAGE/out/robots.txt"
printf '/*\n  X-Robots-Tag: noindex, nofollow\n' > "$STAGE/out/_headers"

cd "$STAGE"
npx --yes wrangler@4 pages deploy out --project-name philosophy-admin --branch main --commit-dirty=true
