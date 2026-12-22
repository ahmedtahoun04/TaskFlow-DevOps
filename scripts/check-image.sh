#!/usr/bin/env bash
# Checks that a built image is small, contains only what it needs, does not run
# as root, becomes healthy and stops cleanly.
# Usage: bash scripts/check-image.sh taskflow
set -euo pipefail

image=${1:?Usage: check-image.sh <image>}
max_size_mb=250
container=""

cleanup() { [ -z "$container" ] || docker rm -f "$container" >/dev/null; }
trap cleanup EXIT

pass() { echo "PASS: $1"; }
fail() {
  echo "FAIL: $1" >&2
  [ -z "$container" ] || docker logs "$container" >&2
  exit 1
}

# Measured inside the container, because the size Docker reports depends on its
# storage settings.
size_mb=$(docker run --rm --user 0 "$image" sh -c 'du -smx / | cut -f1')
[ "$size_mb" -le "$max_size_mb" ] || fail "image is $size_mb MB, limit is $max_size_mb MB"
pass "image is $size_mb MB (limit $max_size_mb MB)"

files=$(docker run --rm "$image" sh -c 'ls -A | sort | tr "\n" " "')
[ "$files" = "node_modules package.json src " ] || fail "unexpected files in image: $files"
pass "image contains only: $files"

docker run --rm "$image" sh -c '[ ! -e node_modules/eslint ] && [ ! -e node_modules/supertest ]' ||
  fail "image contains development dependencies"
pass "no development dependencies"

user=$(docker run --rm "$image" id -un)
[ "$user" != root ] || fail "container runs as root"
pass "container runs as user $user"

container=$(docker run -d "$image")
health=starting
for _ in $(seq 1 30); do
  health=$(docker inspect --format '{{.State.Health.Status}}' "$container")
  [ "$health" = starting ] || break
  sleep 1
done
[ "$health" = healthy ] || fail "container health is $health"
pass "container is healthy"

docker stop "$container" >/dev/null
exit_code=$(docker inspect --format '{{.State.ExitCode}}' "$container")
[ "$exit_code" = 0 ] || fail "container stopped with exit code $exit_code"
pass "docker stop exits with code 0"
