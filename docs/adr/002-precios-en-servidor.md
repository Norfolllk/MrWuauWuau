# ADR 002 - Precios calculados en servidor

- **Estado**: aceptado
- **Fecha**: 2026-11-23

## Contexto

El cliente podría manipular el total enviado desde el navegador.

## Decisión

El servidor recalcula siempre con `backend/src/modules/pedidos/precios.js`
(función pura, con centavos enteros). El cliente solo previsualiza.

## Consecuencias

- Nunca se confía en `total` del cliente.
- La misma lógica existe en `packages/shared/js/core/precios.js` para el navegador.
- Los tests de `backend/test/precios.test.js` cubren picor, extras, envío y cupón.
