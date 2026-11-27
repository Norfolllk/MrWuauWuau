# Runbook: respaldos

## Política

- Diario automático (`backend/src/automation/cron_jobs`).
- Retención: 7 diarios + 4 semanales + 3 mensuales.
- Cifrado en reposo (`backend/src/security/backups`).

## Respaldo manual

```powershell
./scripts/security/backup-db.ps1 -OutDir backups
```

## Restauración

```bash
psql -h $DB_HOST -U $DB_USER -d $DB_NAME -f backups/golosinas-YYYYMMDD-HHMMSS.sql
```

## Verificación

1. Restaurar en una base temporal.
2. `SELECT count(*) FROM pedidos;`
3. `npm run db:migrate` (idempotente).
4. Arrancar el API contra la base restaurada y comprobar `/api/v1/health`.
