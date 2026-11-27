# Runbook: incidentes

## Severidad

| Nivel | Ejemplo | Respuesta |
| --- | --- | --- |
| SEV1 | API caída o datos inaccesibles | Inmediata, rollback si aplica |
| SEV2 | Pagos o pedidos fallando parcialmente | < 30 min |
| SEV3 | Métrica o portal lento | Siguiente día hábil |

## Diagnóstico rápido

```bash
curl -s http://HOST/api/v1/health | jq
curl -s http://HOST/api/admin/resumen -H "Authorization: Bearer $TOKEN"
```

- Logs: `backend/src/observability/logs`.
- Métricas: `infra/monitoring/prometheus.yml`.
- Alertas: `infra/monitoring/alertas.yml`.

## Contención

1. Identificar última versión buena (Vercel/Render).
2. Rollback o desactivar la integración afectada por variable de entorno.
3. Avisar por WhatsApp/telefono del negocio.

## Post-incidente

1. Registrar en `docs/runbooks/`.
2. Añadir test de regresión en `backend/test/`.
3. Revisar `docs/adr/` si cambió una decisión.
