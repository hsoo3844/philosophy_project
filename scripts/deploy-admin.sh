#!/usr/bin/env bash
# 어드민 배포(사용자 요청 2026-12-02): 별도 Cloudflare Pages 프로젝트 philosophy-admin → https://philosophy-admin.pages.dev
# - 아이디·비밀번호는 그 프로젝트의 비밀값(ADMIN_USER, ADMIN_PASSWORD)에만 있다. 바꾸려면:
#   printf '%s' '<새 값>' | npx wrangler@4 pages secret put ADMIN_PASSWORD --project-name philosophy-admin
# - 본 사이트의 wrangler.toml과 섞이지 않게, 필요한 것만 임시 폴더에 모아 어드민용 wrangler.toml을 새로 써서 배포한다.
# - 어드민 대시보드(의견·공감)는 본 사이트와 같은 D1(philosophy-empathy)을 바인딩 DB로 읽기만 한다.
#   주의: wrangler.toml로 배포하면 이 프로젝트의 바인딩은 이 파일이 기준이 된다(대시보드에서 따로 바꾼 값은 덮인다). 비밀값은 그대로 남는다.
set -euo pipefail
cd "$(dirname "$0")/.."

ADMIN_SITE=1 npx next build

STAGE=.admin-deploy
rm -rf "$STAGE"
mkdir -p "$STAGE/functions" "$STAGE/src/lib/admin"
cp -R out "$STAGE/out"
# 어드민 프로젝트는 모든 경로에 인증(루트 미들웨어). /admin 경로 미들웨어만으로는 /%61dmin/ 같은 인코딩 경로가 새었다(감사 12/3).
cp scripts/admin-site-middleware.ts "$STAGE/functions/_middleware.ts"
# 어드민 대시보드 읽기 전용 API(/admin/api/*). 인증은 위 루트 미들웨어가 한다.
mkdir -p "$STAGE/functions/admin"
cp -R functions/admin/api "$STAGE/functions/admin/api"
# 그 로직(auth.ts, dashboard.ts). 테스트 파일은 빼고 복사한다.
for f in src/lib/admin/*.ts; do
  case "$f" in *.test.ts) ;; *) cp "$f" "$STAGE/src/lib/admin/" ;; esac
done
# 본 사이트 wrangler.toml에서 D1 값을 그대로 가져와 어드민용 설정을 쓴다(값을 두 곳에 적지 않게).
# [env.preview](staging D1)는 빼고 위쪽(production) 값만 읽는다. 어드민은 본 D1을 본다.
PROD_TOML=$(sed '/^\[*env\./,$d' wrangler.toml)
DB_NAME=$(printf '%s\n' "$PROD_TOML" | sed -n 's/^database_name *= *"\(.*\)"/\1/p')
DB_ID=$(printf '%s\n' "$PROD_TOML" | sed -n 's/^database_id *= *"\(.*\)"/\1/p')
COMPAT=$(printf '%s\n' "$PROD_TOML" | sed -n 's/^compatibility_date *= *"\(.*\)"/\1/p')
[ -n "$DB_NAME" ] && [ -n "$DB_ID" ] && [ -n "$COMPAT" ] || { echo "wrangler.toml에서 D1 값을 읽지 못했습니다" >&2; exit 1; }
cat > "$STAGE/wrangler.toml" <<TOML
# scripts/deploy-admin.sh가 만든 어드민 전용 설정(커밋하지 않는 임시 파일).
name = "philosophy-admin"
pages_build_output_dir = "out"
compatibility_date = "$COMPAT"

[[d1_databases]]
binding = "DB"
database_name = "$DB_NAME"
database_id = "$DB_ID"
TOML
printf '/ /admin/ 302\n' > "$STAGE/out/_redirects"
# 본 사이트용 함수 경로 표(정적 파일을 함수에서 뺌)를 쓰면 어드민 정적 파일이 기본 인증을 건너뛴다 → 지우고 wrangler 기본(모든 경로)
rm -f "$STAGE/out/_routes.json"
printf 'User-agent: *\nDisallow: /\n' > "$STAGE/out/robots.txt"
# 본 사이트 public/_headers 대신 어드민 헤더(검색 제외 + 틀 넣기 금지 등 기본 보안 헤더)
printf '/*\n  X-Robots-Tag: noindex, nofollow\n  X-Frame-Options: DENY\n  Content-Security-Policy: frame-ancestors '"'"'none'"'"'\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n' > "$STAGE/out/_headers"

cd "$STAGE"
npx --yes wrangler@4 pages deploy out --project-name philosophy-admin --branch main --commit-dirty=true
