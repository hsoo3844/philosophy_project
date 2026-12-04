#!/usr/bin/env bash
# 바뀐 파일 이름(한 줄에 하나)을 표준 입력으로 받아 사이트에 영향이 있으면 true, 문서만이면 false.
# 문서 = docs/·out-marketing/ 아래, 또는 루트의 .md, .claude/·이슈 템플릿의 .md. 목록이 비면 판단할 수 없으니 true.
set -euo pipefail
files=$(cat)
if [ -z "$files" ]; then echo true; exit 0; fi
other=$(printf '%s\n' "$files" | grep -Ev '^(docs/|out-marketing/)' | grep -Ev '^[^/]+\.md$|^(\.claude|\.github/ISSUE_TEMPLATE)/.*\.md$' || true)
if [ -z "$other" ]; then echo false; else echo true; fi
