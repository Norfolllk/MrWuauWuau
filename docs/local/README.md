# Entorno local con TLS y RLS

## PostgreSQL dedicado

- Contenedor: `mrwuau-pg-local`
- Imagen: PostgreSQL 16
- Puerto: `127.0.0.1:5434`
- Volumen: `mrwuau-local_pgdata`
- Roles:
  - `golosinas_owner`: migraciones, seed y bootstrap.
  - `golosinas_app`: runtime, sin `SUPERUSER` ni `BYPASSRLS`.

```powershell
docker compose -f infra/docker/local/docker-compose.yml up -d
npm run db:migrate
npm run db:seed
npm run db:verify
```

## Certificados

```powershell
docker run --rm `
  -v "${PWD}\certs\local:/certs" `
  -v "${PWD}\scripts\local:/scripts:ro" `
  alpine:3.20 sh -c "apk add --no-cache openssl >/dev/null && sh /scripts/generar-certificados.sh /certs"

certutil -addstore -f -user Root (Resolve-Path certs\local\ca.crt)
```

El certificado de PostgreSQL y el de HTTPS local usan `localhost`, `127.0.0.1` y `::1`.

## Arranque

`backend/.env.local` o `.env.local` en la raíz se cargan automáticamente. Usa `.env.local.example` como base.

```powershell
node backend/src/server.js
```

- HTTPS: `https://localhost:4443`
- API: `https://localhost:4443/api/v1/health`
- PostgreSQL TLS: `DB_SSL=true`, `DB_SSL_CA=certs/local/ca.crt`, `DB_SSL_SERVERNAME=localhost`.

## Verificación

```powershell
npm run test:rls
npm run test:csp
npm run test:security
npm run test:portales
npm run test:secrets
```
