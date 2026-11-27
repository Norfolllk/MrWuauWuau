# Flujo extremo a extremo: despacho a domicilio

Pasos manuales para validar un pedido de punta a punta (sitio -> API -> staff -> entrega).

1. **Crear el pedido** en `http://localhost:4000/tienda/carrito/` con entrega a domicilio,
   zona Quito Norte, telefono `0991234567` y pago WhatsApp.
2. Confirmar que la respuesta y la pantalla de seguimiento muestran un codigo `WW-####`.
3. **Cocina**: abrir `/panel/`, entrar como `admin / 1234`, localizar el pedido en la
   pestana *Nuevos* y avanzar a *Preparando* y *Listo*.
4. **Staff**: abrir `/mobile/`, entrar como `Staff Prueba / 7391`, verificar que el pedido
   aparece en *Entregar* y marcarlo entregado.
5. **Cobro**: desde el detalle del panel, pulsar *Marcar pagado* y elegir el metodo.
   Confirmar que aparece el ingreso en Caja y que el pedido queda pagado.
6. **Seguimiento**: abrir `/tienda/seguimiento.html?codigo=WW-####` y comprobar que la
   linea de tiempo refleja todos los estados.
7. **Calificacion** (opcional): con el pedido entregado, calificar desde el sitio usando
   los ultimos 4 digitos del telefono.

Criterio de exito: el estado del pedido avanza sin errores, la caja cuadra con el total y
el seguimiento publico no expone datos personales (direccion, cedula, email).
