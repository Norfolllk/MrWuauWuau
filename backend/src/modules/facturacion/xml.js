// Construccion del XML de factura electronica (SRI, comprobante 01, version 1.1.0).
"use strict";

const esc = (s) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));

const dos = (n) => (Math.round(Number(n || 0) * 100) / 100).toFixed(2);
const seis = (n) => (Math.round(Number(n || 0) * 1000000) / 1000000).toFixed(6);

function codigoIva(pct) {
  if (pct === 0) return { codigo: "0", tarifa: "0" };
  if (pct === 5) return { codigo: "5", tarifa: "5" };
  if (pct === 12) return { codigo: "2", tarifa: "12" };
  return { codigo: "4", tarifa: "15" };
}

function identificacionComprador(cliente) {
  const cedula = String((cliente && cliente.cedula) || "").replace(/\D/g, "");
  if (cedula.length === 13) return { tipo: "04", numero: cedula };
  if (cedula.length === 10) return { tipo: "05", numero: cedula };
  return { tipo: "07", numero: "9999999999999" };
}

function construirFacturaXml({ pedido, factura, config = {} }) {
  if (!pedido || !factura) throw new Error("Pedido y factura son obligatorios.");
  const ivaPct = Number(config.iva != null ? config.iva : 15);
  const iva = codigoIva(ivaPct);
  const subtotal = Number(pedido.subtotal || 0);
  const descuento = Number(pedido.descuento || 0);
  const envio = Number(pedido.envio || 0);
  const baseIva = Math.max(0, subtotal - descuento);
  const valorIva = Math.round(baseIva * (ivaPct / 100) * 100) / 100;
  const totalSinImpuestos = Math.round((baseIva + envio) * 100) / 100;
  const total = Math.round((totalSinImpuestos + valorIva) * 100) / 100;
  const comprador = identificacionComprador(pedido.cliente);
  const fecha = (pedido.fecha || new Date().toISOString()).slice(0, 10).split("-").reverse().join("/");
  const detalles = (pedido.items || [])
    .map((i, idx) => {
      const cantidad = Number(i.cantidad || i.qty || 0);
      const unitario = Number(i.precio_unitario != null ? i.precio_unitario : i.precio || 0);
      const totalLinea = Math.round(cantidad * unitario * 100) / 100;
      return (
        "<detalle>" +
        `<codigoPrincipal>${esc(i.producto_id || i.id || "P" + (idx + 1))}</codigoPrincipal>` +
        `<descripcion>${esc(i.nombre || "Producto")}</descripcion>` +
        `<cantidad>${seis(cantidad)}</cantidad>` +
        `<precioUnitario>${seis(unitario)}</precioUnitario>` +
        "<descuento>0.00</descuento>" +
        `<precioTotalSinImpuesto>${dos(totalLinea)}</precioTotalSinImpuesto>` +
        "<impuestos><impuesto>" +
        "<codigo>2</codigo>" +
        `<codigoPorcentaje>${iva.codigo}</codigoPorcentaje>` +
        `<tarifa>${iva.tarifa}</tarifa>` +
        `<baseImponible>${dos(totalLinea)}</baseImponible>` +
        `<valor>${dos(totalLinea * (ivaPct / 100))}</valor>` +
        "</impuesto></impuestos>" +
        "</detalle>"
      );
    })
    .join("");

  const detalleEnvio =
    envio > 0
      ? "<detalle>" +
        "<codigoPrincipal>ENVIO</codigoPrincipal>" +
        "<descripcion>Servicio de entrega</descripcion>" +
        "<cantidad>1.000000</cantidad>" +
        `<precioUnitario>${seis(envio)}</precioUnitario>` +
        "<descuento>0.00</descuento>" +
        `<precioTotalSinImpuesto>${dos(envio)}</precioTotalSinImpuesto>` +
        "<impuestos><impuesto><codigo>2</codigo><codigoPorcentaje>0</codigoPorcentaje><tarifa>0</tarifa>" +
        `<baseImponible>${dos(envio)}</baseImponible><valor>0.00</valor></impuesto></impuestos>` +
        "</detalle>"
      : "";

  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<factura id="comprobante" version="1.1.0">' +
    "<infoTributaria>" +
    `<ambiente>${esc(factura.ambiente || config.ambiente || "1")}</ambiente>` +
    `<tipoEmision>${esc(factura.tipo_emision || "1")}</tipoEmision>` +
    `<razonSocial>${esc(factura.razon_social || config.razonSocial || "Mr. WuauWuau")}</razonSocial>` +
    `<nombreComercial>${esc(config.nombreComercial || "Mr. WuauWuau")}</nombreComercial>` +
    `<ruc>${esc(factura.ruc || config.ruc || "")}</ruc>` +
    `<claveAcceso>${esc(factura.clave_acceso || "")}</claveAcceso>` +
    "<codDoc>01</codDoc>" +
    `<estab>${esc(config.establecimiento || "001")}</estab>` +
    `<ptoEmi>${esc(config.puntoEmision || "001")}</ptoEmi>` +
    `<secuencial>${esc(factura.secuencial || "000000001")}</secuencial>` +
    `<dirMatriz>${esc(config.dirMatriz || "Quito, Ecuador")}</dirMatriz>` +
    "</infoTributaria>" +
    "<infoFactura>" +
    `<fechaEmision>${esc(fecha)}</fechaEmision>` +
    `<dirEstablecimiento>${esc(config.dirMatriz || "Quito, Ecuador")}</dirEstablecimiento>` +
    "<obligadoContabilidad>NO</obligadoContabilidad>" +
    `<tipoIdentificacionComprador>${comprador.tipo}</tipoIdentificacionComprador>` +
    `<razonSocialComprador>${esc((pedido.cliente && pedido.cliente.nombre) || "Consumidor Final")}</razonSocialComprador>` +
    `<identificacionComprador>${comprador.numero}</identificacionComprador>` +
    `<totalSinImpuestos>${dos(totalSinImpuestos)}</totalSinImpuestos>` +
    `<totalDescuento>${dos(descuento)}</totalDescuento>` +
    "<totalConImpuestos><totalImpuesto>" +
    "<codigo>2</codigo>" +
    `<codigoPorcentaje>${iva.codigo}</codigoPorcentaje>` +
    `<baseImponible>${dos(baseIva)}</baseImponible>` +
    `<valor>${dos(valorIva)}</valor>` +
    "</totalImpuesto></totalConImpuestos>" +
    "<propina>0.00</propina>" +
    `<importeTotal>${dos(total)}</importeTotal>` +
    "<moneda>DOLAR</moneda>" +
    "<pagos><pago><formaPago>01</formaPago><total>${dos(total)}</total></pago></pagos>" +
    "</infoFactura>" +
    `<detalles>${detalles}${detalleEnvio}</detalles>` +
    "<infoAdicional>" +
    `<campoAdicional nombre="Email">${esc((pedido.cliente && pedido.cliente.email) || "sin-correo@example.com")}</campoAdicional>` +
    `<campoAdicional nombre="Telefono">${esc((pedido.cliente && pedido.cliente.telefono) || "")}</campoAdicional>` +
    `<campoAdicional nombre="Pedido">${esc(pedido.id || pedido.codigo || "")}</campoAdicional>` +
    "</infoAdicional>" +
    "</factura>"
  );
}

module.exports = { construirFacturaXml, identificacionComprador, codigoIva, esc };
