(function () {
  'use strict';

  const P = window.WWPortal;
  const sesion = P.createSession('admin', window.sessionStorage);
  const app = document.getElementById('app');
  const esc = P.esc, money = P.money, $ = (s) => P.$(s);

  const st = { productos: [], caja: null, carrito: [], cargando: true, error: null };

  function login(aviso) {
    app.innerHTML = `
      <div class="card" data-style="max-width:420px;margin:7vh auto">
        <h1 data-style="margin-bottom:6px">POS · Mr. WuauWuau</h1>
        <p class="muted">Entra con tu usuario de Administrador.</p>
        ${aviso ? `<div class="alert error" role="alert" data-style="margin:12px 0">${esc(aviso)}</div>` : ''}
        <form id="f-login" autocomplete="off">
          <label for="l-u">Usuario</label><input id="l-u" autocomplete="username" required>
          <label for="l-p">Contraseña</label><input id="l-p" type="password" autocomplete="current-password" required>
          <button class="btn" type="submit" data-style="width:100%;margin-top:16px">Entrar</button>
        </form>
        <p class="muted" data-style="margin-top:12px"><a href="../">Volver al Admin</a></p>
      </div>`;
    $('#f-login').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      try {
        await sesion.login({ usuario: $('#l-u').value.trim(), password: $('#l-p').value });
        await cargar();
      } catch (e) {
        login(e.status === 401 ? 'Usuario o contraseña incorrectos.' : P.msgError(e));
      }
    });
  }

  async function cargar() {
    if (!sesion.tieneSesion()) return login();
    st.cargando = true;
    try {
      const [p, c] = await Promise.all([
        sesion.api('GET', '/productos'),
        sesion.api('GET', '/pos/caja'),
      ]);
      st.productos = p.productos || [];
      st.caja = c;
      st.error = null;
    } catch (e) {
      if (e.status === 401) return login();
      st.error = P.msgError(e);
    } finally {
      st.cargando = false;
      pintar();
    }
  }

  function lineasHtml() {
    if (!st.carrito.length) return '<p class="muted">Agrega productos del catálogo.</p>';
    return st.carrito.map((l, idx) => `
      <div class="line">
        <div>
          <div class="row" data-style="justify-content:space-between"><b>${esc(l.nombre)}</b><span>${money(l.precio * l.qty)}</span></div>
          <div class="qty">
            <button type="button" data-qty="-1" data-i="${idx}">−</button>
            <span>${l.qty}</span>
            <button type="button" data-qty="1" data-i="${idx}">+</button>
            <select data-picor="${idx}">
              ${['suave', 'medio', 'picante', 'extra'].map((x) => `<option value="${x}" ${x === l.picor ? 'selected' : ''}>${x}</option>`).join('')}
            </select>
          </div>
        </div>
        <button type="button" class="btn ghost sm" data-del="${idx}">Quitar</button>
      </div>`).join('');
  }

  function total() {
    return Math.round(st.carrito.reduce((s, l) => s + l.precio * l.qty, 0) * 100) / 100;
  }

  function cajaHtml() {
    const c = st.caja || {};
    if (!c.abierta) {
      return `<div class="card">
        <h3>Caja cerrada</h3>
        <p class="muted">Abre caja para empezar a vender.</p>
        <div class="row" data-style="margin-top:12px">
          <input id="fondo" type="number" min="0" step="0.01" value="0" data-style="max-width:160px" aria-label="Fondo inicial">
          <button class="btn" id="abrir" type="button">Abrir caja</button>
        </div>
      </div>`;
    }
    const t = c.totales || {};
    const movs = (c.movimientos || []).slice(0, 8).map((m) => `
      <div class="row" data-style="justify-content:space-between;border-bottom:1px dashed var(--border);padding:4px 0">
        <span class="muted">${esc(m.pedido_id || m.concepto)}</span>
        <b data-style="color:${m.tipo === 'ingreso' ? 'var(--tealL)' : '#f47272'}">${m.tipo === 'ingreso' ? '+' : '-'}${money(m.monto)}</b>
      </div>`).join('');
    return `<div class="card">
      <div class="row" data-style="justify-content:space-between">
        <h3>Caja abierta</h3>
        <span class="chip ok">${esc(c.sesion.fecha)}</span>
      </div>
      <div class="caja-kpis">
        <div>Efectivo<b>${money(t.efectivo_ingresos || 0)}</b></div>
        <div>Otros pagos<b>${money(t.otros_ingresos || 0)}</b></div>
        <div>Gastos<b>${money(t.gastos || 0)}</b></div>
        <div>Esperado<b>${money(t.efectivo_esperado || 0)}</b></div>
      </div>
      <div class="row" data-style="margin:10px 0">
        <input id="g-concepto" placeholder="Gasto: concepto" data-style="flex:1;min-width:140px">
        <input id="g-monto" type="number" min="0.01" step="0.01" placeholder="Monto" data-style="max-width:110px">
        <button class="btn ghost sm" id="gasto" type="button">Registrar gasto</button>
      </div>
      ${movs || '<p class="muted">Sin movimientos todavía.</p>'}
      <div class="row" data-style="margin-top:12px">
        <input id="contado" type="number" min="0" step="0.01" placeholder="Efectivo contado" data-style="max-width:160px">
        <button class="btn ghost sm" id="cerrar" type="button">Cerrar caja</button>
      </div>
    </div>`;
  }

  function pintar() {
    if (!sesion.tieneSesion()) return login();
    if (st.cargando) { app.innerHTML = '<div class="card">Cargando POS…</div>'; return; }
    const u = sesion.usuario() || { nombre: '' };
    const abierta = st.caja && st.caja.abierta;

    app.innerHTML = `
      <div class="pos-top">
        <div><h1>POS</h1><p class="muted">Venta en mostrador · ${esc(u.nombre)}</p></div>
        <div class="row">
          <a class="btn ghost" href="../">Volver al Admin</a>
          <button class="btn ghost" id="salir" type="button">Salir</button>
        </div>
      </div>
      ${st.error ? `<div class="alert error" role="alert" data-style="margin-bottom:12px">${esc(st.error)}</div>` : ''}
      <div class="pos-grid">
        <div class="stack">
          ${cajaHtml()}
          <div class="card">
            <h3>Productos</h3>
            ${abierta ? `<div class="prods" data-style="margin-top:10px">${st.productos.map((p) => `
              <button class="prod" type="button" data-add="${esc(p.id)}">
                <b>${esc(p.nombre)}</b><span>${money(p.precio)}</span>
              </button>`).join('') || '<p class="muted">Sin productos activos.</p>'}</div>`
              : '<p class="muted" data-style="margin-top:8px">Abre caja para vender.</p>'}
          </div>
        </div>
        <aside class="card">
          <h3>Venta actual</h3>
          <div data-style="margin-top:10px">${lineasHtml()}</div>
          <div class="total"><span>Total</span><b>${money(total())}</b></div>
          <label for="pago">Forma de pago</label>
          <select id="pago"><option value="efectivo">Efectivo</option><option value="tarjeta">Tarjeta</option><option value="transferencia">Transferencia</option></select>
          <label for="cli">Cliente (opcional)</label>
          <input id="cli" placeholder="Mostrador" maxlength="80">
          <label for="tel">Teléfono (opcional)</label>
          <input id="tel" placeholder="0000000000" maxlength="20">
          <button class="btn" id="cobrar" type="button" data-style="width:100%;margin-top:14px" ${abierta ? '' : 'disabled'}>Cobrar</button>
          <button class="btn ghost" id="limpiar" type="button" data-style="width:100%;margin-top:8px">Limpiar venta</button>
        </aside>
      </div>`;

    $('#salir').onclick = () => { sesion.salir(); login(); };
    if (!abierta) {
      $('#abrir').onclick = async () => {
        try { await sesion.api('POST', '/pos/caja/abrir', { fondo_inicial: Number($('#fondo').value) || 0 }); await cargar(); }
        catch (e) { P.toast(P.msgError(e), 'error'); }
      };
      return;
    }

    document.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => agregar(b.dataset.add)));
    document.querySelectorAll('[data-qty]').forEach((b) => b.addEventListener('click', () => cambiar(Number(b.dataset.i), Number(b.dataset.qty))));
    document.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { st.carrito.splice(Number(b.dataset.del), 1); pintar(); }));
    document.querySelectorAll('[data-picor]').forEach((s) => s.addEventListener('change', () => { st.carrito[Number(s.dataset.picor)].picor = s.value; }));

    $('#gasto').onclick = async () => {
      try {
        await sesion.api('POST', '/pos/caja/movimiento', {
          tipo: 'gasto', monto: Number($('#g-monto').value) || 0, concepto: ($('#g-concepto').value || '').trim() || 'Gasto',
        });
        await cargar();
      } catch (e) { P.toast(P.msgError(e), 'error'); }
    };
    $('#cerrar').onclick = async () => {
      try {
        const r = await sesion.api('POST', '/pos/caja/cerrar', { efectivo_contado: Number($('#contado').value) || 0 });
        P.toast(`Caja cerrada. Diferencia: ${money(r.sesion.diferencia)}`);
        await cargar();
      } catch (e) { P.toast(P.msgError(e), 'error'); }
    };
    $('#limpiar').onclick = () => { st.carrito = []; pintar(); };
    $('#cobrar').onclick = cobrar;
  }

  function agregar(id) {
    const p = st.productos.find((x) => x.id === id);
    if (!p) return;
    const linea = st.carrito.find((x) => x.producto_id === id && x.picor === 'medio');
    if (linea) linea.qty += 1;
    else st.carrito.push({ producto_id: id, nombre: p.nombre, precio: p.precio, qty: 1, picor: 'medio' });
    pintar();
  }

  function cambiar(i, delta) {
    const l = st.carrito[i];
    if (!l) return;
    l.qty += delta;
    if (l.qty < 1) st.carrito.splice(i, 1);
    pintar();
  }

  function ticket(pedido) {
    const items = (pedido.items || []).map((i) => `
      <div data-style="display:flex;justify-content:space-between"><span>${i.cantidad}x ${esc(i.nombre)}</span><span>${money(i.precio_unitario * i.cantidad)}</span></div>`).join('');
    P.openModal(`
      <h2>Venta ${esc(pedido.id)}</h2>
      <div id="ticket" data-style="background:#fff;color:#000;padding:16px;border-radius:10px;font-family:'Courier New',monospace;font-size:12px">
        <div data-style="text-align:center"><b data-style="font-size:16px">Mr. WuauWuau</b><br>Quito · Ecuador<br>098 536 3375</div>
        <hr data-style="border:0;border-top:1px dashed #999;margin:8px 0">
        <div data-style="display:flex;justify-content:space-between"><span>Pedido</span><b>${esc(pedido.id)}</b></div>
        <div data-style="display:flex;justify-content:space-between"><span>Fecha</span><span>${new Date(pedido.creado_en).toLocaleString('es-EC')}</span></div>
        <hr data-style="border:0;border-top:1px dashed #999;margin:8px 0">
        ${items}
        <hr data-style="border:0;border-top:1px dashed #999;margin:8px 0">
        <div data-style="display:flex;justify-content:space-between;font-size:16px"><b>TOTAL</b><b>${money(pedido.total)}</b></div>
        <div data-style="display:flex;justify-content:space-between"><span>Pago</span><span>${esc(pedido.metodo_pago || 'efectivo')}</span></div>
        <div data-style="text-align:center;margin-top:10px">¡Gracias por tu compra!</div>
      </div>
      <div class="row no-print" data-style="margin-top:14px">
        <button class="btn" id="imprimir" type="button">Imprimir ticket</button>
        <button class="btn ghost" id="cerrarTicket" type="button">Nuevo pedido</button>
      </div>`);
    $('#imprimir').onclick = () => window.print();
    $('#cerrarTicket').onclick = () => P.closeModal();
  }

  async function cobrar() {
    if (!st.carrito.length) return P.toast('Agrega productos', 'error');
    try {
      const r = await sesion.api('POST', '/pos/ventas', {
        metodo_pago: $('#pago').value,
        cliente_nombre: ($('#cli').value || '').trim() || undefined,
        cliente_telefono: ($('#tel').value || '').trim() || undefined,
        items: st.carrito.map((l) => ({ producto_id: l.producto_id, cantidad: l.qty, picor: l.picor })),
      });
      st.carrito = [];
      ticket(r.pedido);
      await cargar();
    } catch (e) {
      P.toast(P.msgError(e), 'error');
    }
  }

  if (sesion.tieneSesion()) cargar();
  else login();
})();
