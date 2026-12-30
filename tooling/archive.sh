#!/usr/bin/env bash
# Use a private pg_service.conf and .pgpass, never put credentials in arguments.
set -euo pipefail
umask 077
: "${PGSERVICE:?Select the private Render pg_service.conf entry}"
: "${AGE_RECIPIENT:?Set your age public recipient}"
: "${PRIVATE_BACKUPS:?Set a private offline destination outside this repository}"
cd "$PRIVATE_BACKUPS"
out=$(mktemp opsmind-XXXXXXXX.dump.age)
trap 'rm -f "$out"' ERR
pg_dump -Fc --no-owner --no-acl --exclude-table-data=sessions --exclude-table-data=invites --exclude-table-data=hooks --exclude-table-data=budgets --exclude-table-data=simulations --exclude-table-data=google_flows --exclude-table-data=password_resets | age -r "$AGE_RECIPIENT" >"$out"
printf 'Encrypted snapshot saved in %s\n' "$out"
