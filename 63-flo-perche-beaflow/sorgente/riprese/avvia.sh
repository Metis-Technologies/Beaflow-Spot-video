#!/usr/bin/env bash
# Avvia un pezzo dell'ambiente di ripresa, in primo piano (lanciarlo in background).
#   bash avvia.sh servizi|server|webapp|dashboard
# API su 8090 (l'8080 può essere di altri progetti), database beaflow_video, nessun servizio esterno.
set -euo pipefail
QUI="$(cd "$(dirname "$0")" && pwd)"
SCRATCH="$QUI/../../.scratch"
REPO="${BEAFLOW:-$HOME/work/beaflow}"
API=http://localhost:8090

case "$1" in
servizi) exec node "$QUI/servizi.mjs" "$SCRATCH/mail" ;;
server)
	cd "$REPO/apps/server"
	U=$(grep '^DATABASE_URL=' .env | cut -d= -f2- | tr -d '"')
	export DATABASE_URL="${U/\/stylelist_dev/\/beaflow_video}"
	export PORT=8090 BASE_URL=$API MEDIA_BASE_URL=$API/uploads
	# i file caricati restano in apps/server/storage (ignorato da git): l'API li serve solo da lì
	export MEDIA_STORAGE_PATH=./storage/media
	export REDIS_HOST=127.0.0.1 REDIS_PORT=6390
	export EMAIL_ENABLED=true EMAIL_PROVIDER=nodemailer SMTP_HOST=127.0.0.1 SMTP_PORT=1030 SMTP_SECURE=false SMTP_USER= SMTP_PASS= EMAIL_FROM=ciao@beaflow.it
	export GOOGLE_PLACES_API_KEY= GEOAPIFY_API_KEY= STRIPE_SECRET_KEY= OPENROUTER_API_KEY= LINEAR_API_KEY= SUPPORT_TRIAGE_ENABLED=false
	export PUSH_ENABLED=false MARKETING_SENDING_ENABLED=false
	# promemoria: senza coda lo manda il cron del processo, che segue l'orologio spostato (minuto :00 e :30)
	export QUEUE_ENABLED=false
	# FINTO_OGGI=2026-12-01T10:15:00+01:00: API già compilata con l'orologio spostato, per la dashboard
	[ -n "${FINTO_OGGI:-}" ] && exec node --require "$QUI/orologio.cjs" dist/src/main
	exec ./node_modules/.bin/nest start ;;
webapp)
	cd "$REPO/apps/webapp"
	export NEXT_PUBLIC_API_BASE_URL=$API NEXT_PUBLIC_DASHBOARD_URL=http://localhost:3000 NEXT_PUBLIC_WEBAPP_URL=http://localhost:3001 NEXT_TELEMETRY_DISABLED=1
	exec ./node_modules/.bin/next dev --webpack -p 3001 ;;
dashboard)
	cd "$REPO/apps/dashboard"
	export NEXT_PUBLIC_API_BASE_URL=$API NEXT_PUBLIC_WEBAPP_URL=http://localhost:3001 NEXT_TELEMETRY_DISABLED=1
	exec ./node_modules/.bin/next dev --webpack -p 3000 ;;
*) echo "uso: avvia.sh servizi|server|webapp|dashboard" >&2; exit 2 ;;
esac
