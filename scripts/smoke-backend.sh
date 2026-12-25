#!/usr/bin/env bash
# Checks that a running production backend can create a user, sign them in and
# read them back from its database. It leaves that user behind, so don't run it
# against real data.
#   scripts/smoke-backend.sh [base-url] [frontend-url]
set -euo pipefail

base="${1:-http://localhost:5000}"
origin="${2:-http://localhost:3000}"
email="smoke-$(date +%s)-$RANDOM@example.com"
cookies="$(mktemp)"
trap 'rm -f "$cookies"' EXIT

request() {
  curl --fail-with-body --silent --show-error --max-time 10 \
    --cookie "$cookies" --cookie-jar "$cookies" \
    --header "Origin: $origin" --header "Content-Type: application/json" "$@"
}

request --retry 15 --retry-delay 1 --retry-all-errors "$base/" >/dev/null
echo "ok started"

request "$base/api/auth/sign-up/email" \
  --data "{\"name\":\"Smoke\",\"email\":\"$email\",\"password\":\"$RANDOM-smoke-password\"}" \
  >/dev/null
echo "ok signed up"

user="$(request "$base/users/me")"

if [[ "$user" != *"\"email\":\"$email\""* ]]; then
  echo "/users/me did not return the signed-up user: $user" >&2
  exit 1
fi

echo "ok read the user back"
