#!/usr/bin/env bash
# Riporta beaflow_video a «nessun salone iscritto» per rifare le riprese: svuota tutto tranne migrazioni e piani,
# svuota il db Redis 7 e le mail salvate. Tocca solo il database logico beaflow_video.
set -euo pipefail
QUI="$(cd "$(dirname "$0")" && pwd)"
docker exec -i beaflow_postgres psql -U stylelist -d beaflow_video -v ON_ERROR_STOP=1 -q <<'SQL'
DO $$ DECLARE t text; BEGIN
  SELECT string_agg(format('public.%I', tablename), ', ') INTO t FROM pg_tables
  WHERE schemaname = 'public' AND tablename <> '_prisma_migrations' AND tablename <> 'SubscriptionPlan';
  EXECUTE 'TRUNCATE ' || t || ' CASCADE';
END $$;
-- tenant di piattaforma finto: senza un SUPERADMIN la mail di conferma di chi non ha ancora un salone non parte
INSERT INTO "Tenant" (id, name, slug, updated_at, hidden_from_explore) VALUES ('piattaforma', 'Beaflow', 'piattaforma', now(), true);
INSERT INTO "User" (id, email, name, surname, email_verified) VALUES ('piattaforma-admin', 'piattaforma@beaflow.it', 'Piattaforma', 'Beaflow', true);
INSERT INTO "UserTenant" (id, user_id, tenant_id, role, updated_at) VALUES ('piattaforma-ut', 'piattaforma-admin', 'piattaforma', 'SUPERADMIN', now());
INSERT INTO "AppConfig" (id, scope, tenant_id, business_info, updated_at) VALUES ('piattaforma-config', 'TENANT', 'piattaforma', '{"company_name": "Beaflow"}', now());
SQL
docker exec beaflow_redis redis-cli -n 7 flushdb >/dev/null
rm -f "$QUI/../../.scratch/mail/"*.eml
docker exec beaflow_postgres psql -U stylelist -d beaflow_video -Atc 'select count(*) from "SubscriptionPlan"' | sed 's/$/ piani/'
echo "beaflow_video azzerato"
