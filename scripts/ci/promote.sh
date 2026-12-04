#!/usr/bin/env bash
# staging 확인을 통과한 커밋만 develop → main으로 승격한다(개발 단계 한정, 사용자 2026-12-04). check.yml의 deploy-staging 마지막 단계.
# 입력(환경 변수): VERIFIED_SHA(staging에 배포해 확인한 develop 커밋), AUTO_PROMOTE(저장소 변수, 'on'일 때만 병합),
#   GH_TOKEN, GITHUB_OUTPUT. 출력: promoted=true|false, site=true|false(본 사이트를 다시 배포해야 하는지).
# 병합하지 않는 경우
#   성공으로 끝남: 승격할 변경 없음 · develop에 새 커밋이 들어옴(그 실행이 이어서 확인·승격) · AUTO_PROMOTE가 'on'이 아님
#                  · develop → main PR이 'hold' 라벨이거나 Draft
#   실패로 끝남: main에 develop에 없는 변경이 있어 병합 결과가 확인한 커밋과 달라짐 · PR 생성·병합 실패
set -euo pipefail
: "${VERIFIED_SHA:?}"
out="${GITHUB_OUTPUT:-/dev/stdout}"
here=$(cd "$(dirname "$0")" && pwd)

skip() { echo "::notice title=main 승격 안 함::$1"; echo "promoted=false" >> "$out"; exit 0; }
fail() { echo "::error title=main 승격 실패::$1"; echo "promoted=false" >> "$out"; exit 1; }

git fetch -q origin main develop
git diff --quiet origin/main "$VERIFIED_SHA" && skip "main과 내용이 같아 승격할 것이 없습니다."
[ "$(git rev-parse origin/develop)" = "$VERIFIED_SHA" ] || skip "확인하는 동안 develop에 새 커밋이 들어왔습니다. 확인한 커밋만 승격하므로, 새 커밋의 실행이 다시 확인하고 승격합니다."

# 병합 결과가 staging에서 확인한 내용과 똑같아야 한다(main의 급한 수정이 develop에 아직 없으면 다르다).
tree=$(git merge-tree --write-tree origin/main "$VERIFIED_SHA") || fail "main과 develop이 충돌합니다. main → develop PR로 먼저 반영하세요."
[ "$tree" = "$(git rev-parse "$VERIFIED_SHA^{tree}")" ] || fail "main에 develop에 없는 변경이 있습니다. 'gh pr create --base develop --head main'으로 먼저 반영하세요."
site=$(git diff --name-only origin/main "$VERIFIED_SHA" | bash "$here/site-changed.sh")

pr=$(gh pr list --base main --head develop --state open --json number --jq '.[0].number // empty')
if [ -z "$pr" ]; then
  url=$(gh pr create --base main --head develop --title "승격: develop → main" \
    --body "staging(https://develop.philosophy-project.pages.dev) 확인을 통과한 develop을 본 사이트에 올립니다. 자동 승격을 멈추려면 이 PR에 \`hold\` 라벨을 붙이세요.") ||
    fail "develop → main PR을 만들지 못했습니다(저장소 Settings → Actions → General의 'Allow GitHub Actions to create and approve pull requests' 확인)."
  pr=${url##*/}
fi

blocked=$(gh pr view "$pr" --json isDraft,labels --jq 'if .isDraft then "Draft" elif ([.labels[].name] | index("hold")) then "hold 라벨" else "" end')
[ -z "$blocked" ] || skip "PR #$pr 이 $blocked 상태입니다."
[ "${AUTO_PROMOTE:-}" = "on" ] || skip "자동 승격이 꺼져 있습니다(저장소 변수 AUTO_PROMOTE가 'on'이 아님). PR #$pr 을 사람이 확인하고 병합하세요."

# --match-head-commit: 그사이 develop이 움직였으면 병합하지 않는다.
gh pr merge "$pr" --merge --match-head-commit "$VERIFIED_SHA" || fail "PR #$pr 병합에 실패했습니다."
echo "::notice title=main 승격::PR #$pr 병합, 확인한 커밋 $VERIFIED_SHA"
{ echo "promoted=true"; echo "site=$site"; } >> "$out"
