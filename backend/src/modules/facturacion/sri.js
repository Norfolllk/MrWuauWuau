// Conectores SRI: firmador externo (certificado .p12) y SOAP de recepcion/autorizacion.
"use strict";

const { FacturaError } = require("./errors");

function sobreRecepcion(xmlFirmado) {
  const base64 = Buffer.from(String(xmlFirmado || ""), "utf8").toString("base64");
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" ' +
    'xmlns:ec="http://ec.gob.sri.ws.recepcion">' +
    "<soapenv:Header/><soapenv:Body>" +
    `<ec:validarComprobante><xml>${base64}</xml></ec:validarComprobante>` +
    "</soapenv:Body></soapenv:Envelope>"
  );
}

function sobreAutorizacion(claveAcceso) {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" ' +
    'xmlns:ec="http://ec.gob.sri.ws.autorizacion">' +
    "<soapenv:Header/><soapenv:Body>" +
    `<ec:autorizacionComprobante><claveAccesoComprobante>${String(claveAcceso || "")}</claveAccesoComprobante></ec:autorizacionComprobante>` +
    "</soapenv:Body></soapenv:Envelope>"
  );
}

function extraerTag(xml, tag) {
  const m = new RegExp("<" + tag + ">([\\s\\S]*?)</" + tag + ">").exec(String(xml || ""));
  return m ? m[1].trim() : null;
}

async function postSoap(url, sobre) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/xml;charset=UTF-8", SOAPAction: "" },
    body: sobre
  });
  const texto = await res.text().catch(() => "");
  if (!res.ok) throw new FacturaError(502, "sri_error", "SRI respondio HTTP " + res.status);
  return texto;
}

async function firmarXml(xml, config = {}) {
  if (!config.firmadorUrl) {
    throw new FacturaError(503, "firmador_no_configurado", "Configura SRI_FIRMADOR_URL (servicio con el certificado .p12).");
  }
  const res = await fetch(config.firmadorUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(config.firmadorApiKey ? { Authorization: "Bearer " + config.firmadorApiKey } : {})
    },
    body: JSON.stringify({ xml })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !(data.xml || data.firmado)) {
    throw new FacturaError(502, "firma_error", "El firmador rechazo la solicitud: " + (data.error || res.status));
  }
  return data.xml || data.firmado;
}

async function enviarSri(xmlFirmado, claveAcceso, config = {}) {
  const recepcion = config.recepcionUrl || config.apiUrl;
  if (!recepcion) throw new FacturaError(503, "sri_no_configurado", "Configura SRI_RECEPCION_URL o SRI_API_URL.");

  const respuestaRecepcion = await postSoap(recepcion, sobreRecepcion(xmlFirmado));
  const estadoRecepcion = extraerTag(respuestaRecepcion, "estado");
  if (estadoRecepcion === "DEVUELTA") {
    const mensaje = extraerTag(respuestaRecepcion, "mensaje") || "Comprobante devuelto por el SRI.";
    throw new FacturaError(422, "sri_devuelta", mensaje);
  }

  const autorizacion = config.autorizacionUrl || config.apiUrl;
  if (!autorizacion) {
    return { estado: "recibida", autorizacion: estadoRecepcion || "RECIBIDA" };
  }

  const respuestaAutorizacion = await postSoap(autorizacion, sobreAutorizacion(claveAcceso));
  const estado = extraerTag(respuestaAutorizacion, "estado") || estadoRecepcion || "RECIBIDA";
  const numero = extraerTag(respuestaAutorizacion, "numeroAutorizacion");
  const fecha = extraerTag(respuestaAutorizacion, "fechaAutorizacion");
  return { estado: estado === "AUTORIZADO" ? "autorizada" : estado.toLowerCase(), autorizacion: numero || estado, fecha };
}

module.exports = { sobreRecepcion, sobreAutorizacion, extraerTag, firmarXml, enviarSri };
