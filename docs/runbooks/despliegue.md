# Runbook: despliegue

## 1. Preparación

```bash
cp .env.example .env
# completar JWT_SECRET, ENCRYPTION_KEY, DB_*, ADMIN_*
npm install
```

## 2. Base de datos (PostgreSQL)

```bash
npm run db:migrate
npm run db:seed
npm run db:bootstrap
```

## 3. Verificación local

```bash
npm run check
npm test
npm run test:portales
npm run dev
curl http://localhost:4000/api/v1/health
```

## 4. Vercel (web + API)

- Framework: Other. Build: `npm run vercel-build`. Output: `apps/web`.
- Variables: `DB_URL`, `DB_SSL=true`, `JWT_SECRET`, `ENCRYPTION_KEY`, `CORS_ORIGINS`, `ADMIN_TOKEN`.
- `vercel.json` reescribe `/api/v1/*` a `api/proxy.js`.

## 5. Render (PostgreSQL)

- `render.yaml` crea `golosinas-db`.
- Aplicar migraciones una vez: `DB_URL=... npm run db:migrate`.

## 6. Docker

```bash
docker compose --env-file .env.docker up --build
```

## Rollback

1. `git revert` del commit problemático.
2. Restaurar respaldo: `psql -f backups/golosinas-*.sql`.
3. Redeploy.
