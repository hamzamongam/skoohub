#!/usr/bin/env bash
# Moves a database that was built with `prisma db push` onto migrations,
# so `prisma migrate deploy` (CI, Docker) works on it from now on.
#   bun run db:adopt
# 1. db push brings the tables up to prisma/schema.prisma. It stops instead
#    of dropping data; read its message before forcing anything.
# 2. Marks every migration as already applied, since push made those changes.
set -euo pipefail

npx prisma db push

for dir in prisma/migrations/*/; do
	name=$(basename "$dir")
	if out=$(npx prisma migrate resolve --applied "$name" 2>&1); then
		echo "Marked $name as applied"
	elif grep -q "already recorded as applied" <<<"$out"; then
		echo "$name was already applied"
	else
		echo "$out" >&2
		exit 1
	fi
done

npx prisma migrate status
