#!/usr/bin/env bash
# Checks that a running production frontend serves its page and every asset the
# page and its stylesheets refer to.
#   scripts/smoke-frontend.sh [base-url]
set -euo pipefail

base="${1:-http://localhost:3000}"

fetch() {
  curl --fail --silent --show-error --max-time 10 "$base$1"
}

html="$(curl --fail --silent --show-error --max-time 10 \
  --retry 15 --retry-delay 1 --retry-all-errors "$base/")"

assets="$(grep -oE '/assets/[A-Za-z0-9_.-]+\.(css|js)' <<<"$html" | sort -u)"

for type in css js; do
  if ! grep -q "\.$type\$" <<<"$assets"; then
    echo "The page does not reference any .$type file" >&2
    exit 1
  fi
done

fonts=""

for asset in $assets; do
  if [[ "$asset" == *.css ]]; then
    css="$(fetch "$asset")"
    fonts+="$(grep -oE '/fonts/[A-Za-z0-9_./-]+' <<<"$css" || true)"$'\n'
  else
    fetch "$asset" >/dev/null
  fi

  echo "ok $asset"
done

for font in $(sort -u <<<"$fonts"); do
  fetch "$font" >/dev/null
  echo "ok $font"
done
