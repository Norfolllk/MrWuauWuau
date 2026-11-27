# Facturación electrónica (SRI)

Integración **opcional**. Sin credenciales, el sistema opera en modo DEV.

## Variables

| Variable | Uso |
| --- | --- |
| `SRI_RUC` | RUC de la empresa |
| `SRI_RAZON_SOCIAL` | Razón social |
| `SRI_AMBIENTE` | `1` pruebas, `2` producción |
| `SRI_CERTIFICADO_P12_PATH` / `SRI_CERTIFICADO_P12_PASS` | Certificado para el firmador externo |
| `SRI_FIRMADOR_URL` / `SRI_FIRMADOR_API_KEY` | Servicio que firma el XML (XAdES) |
| `SRI_RECEPCION_URL` / `SRI_AUTORIZACION_URL` | Endpoints SOAP del SRI |
| `SRI_IVA` | Tarifa de IVA (15 por defecto) |
| `SRI_WS_ENABLED` | Activa envío real al SRI |

## Flujo

1. Venta o pedido pagado → `backend/src/modules/facturacion`.
2. Generación de clave de acceso y XML.
3. Firma delegada a `SRI_FIRMADOR_URL`.
4. Envío SOAP a recepción/autorización del SRI.
5. RIDE HTML en `/api/v1/facturacion/facturas/:clave/ride`.

## Estado actual

Implementado en `backend/src/modules/facturacion`:

- `clave-acceso.js`: clave de 49 dígitos con dígito verificador módulo 11.
- `xml.js`: factura 1.1.0 con IVA configurable (`SRI_IVA`, por defecto 15%).
- `sri.js`: firma delegada a `SRI_FIRMADOR_URL` (servicio que custodia el
  certificado `.p12`) y sobres SOAP de recepción/autorización.
- `index.js`: emisión, idempotencia, cola, anulación y RIDE.
- Rutas: `/api/v1/facturacion/estado`, `/facturas`, `/pedidos/:codigo`,
  `/facturas/:clave/ride` (requieren token admin).

Sin `SRI_WS_ENABLED=true` la factura se guarda como `dev_simulada` con una
autorización `DEV-*`; no se envía nada al SRI. La activación real requiere el
certificado del cliente y las URLs SOAP.

## Checklist de activación

- [ ] Certificado `.p12` vigente.
- [ ] Pruebas en ambiente `1`.
- [ ] Numeración y punto de emisión configurados.
- [ ] Prueba de autorización exitosa.
- [ ] Cambio a ambiente `2`.
