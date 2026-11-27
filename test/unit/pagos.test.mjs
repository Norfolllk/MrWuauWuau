import test from "node:test";
import assert from "node:assert/strict";

import {
  crearCheckout,
  estadoPasarela,
  nombreProveedor,
} from "../../backend/src/modules/pedidos/pagos.js";

function conEnv(valores) {
  const previos = {};
  for (const clave of Object.keys(valores)) {
    previos[clave] = process.env[clave];
    if (valores[clave] === undefined) delete process.env[clave];
    else process.env[clave] = valores[clave];
  }
  return () => {
    for (const clave of Object.keys(valores)) {
      if (previos[clave] === undefined) delete process.env[clave];
      else process.env[clave] = previos[clave];
    }
  };
}

const pedido = { codigo: "WW-TEST", total: 10.5, moneda: "USD" };

test("por defecto la pasarela es mock y esta configurada", () => {
  const restaurar = conEnv({ PAYMENT_PROVIDER: undefined, STRIPE_SECRET_KEY: undefined });
  try {
    assert.equal(nombreProveedor(), "mock");
    const estado = estadoPasarela();
    assert.equal(estado.provider, "mock");
    assert.equal(estado.configurado, true);
    assert.equal(estado.checkoutExterno, false);
  } finally {
    restaurar();
  }
});

test("stripe con clave queda configurado y usa checkout externo", () => {
  const restaurar = conEnv({ PAYMENT_PROVIDER: "stripe", STRIPE_SECRET_KEY: "sk_test_x" });
  try {
    const estado = estadoPasarela();
    assert.equal(estado.provider, "stripe");
    assert.equal(estado.configurado, true);
    assert.equal(estado.checkoutExterno, true);
    assert.equal(estado.etiqueta, "Stripe");
  } finally {
    restaurar();
  }
});

test("stripe sin clave queda sin configurar", () => {
  const restaurar = conEnv({ PAYMENT_PROVIDER: "stripe", STRIPE_SECRET_KEY: undefined });
  try {
    assert.equal(estadoPasarela().configurado, false);
  } finally {
    restaurar();
  }
});

test("payphone requiere token", () => {
  const restaurar = conEnv({ PAYMENT_PROVIDER: "payphone", PAYPHONE_TOKEN: undefined });
  try {
    assert.equal(estadoPasarela().configurado, false);
  } finally {
    restaurar();
  }

  const restaurar2 = conEnv({ PAYMENT_PROVIDER: "payphone", PAYPHONE_TOKEN: "tok" });
  try {
    const estado = estadoPasarela();
    assert.equal(estado.configurado, true);
    assert.equal(estado.etiqueta, "Payphone");
  } finally {
    restaurar2();
  }
});

test("off deshabilita la pasarela", () => {
  const restaurar = conEnv({ PAYMENT_PROVIDER: "off" });
  try {
    const estado = estadoPasarela();
    assert.equal(estado.provider, "off");
    assert.equal(estado.configurado, false);
    assert.equal(estado.checkoutExterno, false);
  } finally {
    restaurar();
  }
});

test("un proveedor desconocido cae a mock", () => {
  const restaurar = conEnv({ PAYMENT_PROVIDER: "culqi" });
  try {
    assert.equal(nombreProveedor(), "mock");
  } finally {
    restaurar();
  }
});

test("mock crea checkout sin URL externa", async () => {
  const restaurar = conEnv({ PAYMENT_PROVIDER: "mock" });
  try {
    const checkout = await crearCheckout(pedido);
    assert.equal(checkout.provider, "mock");
    assert.equal(checkout.checkoutUrl, null);
  } finally {
    restaurar();
  }
});

test("off rechaza crear checkout", async () => {
  const restaurar = conEnv({ PAYMENT_PROVIDER: "off" });
  try {
    await assert.rejects(() => crearCheckout(pedido), (err) => err.code === "pago_tarjeta_deshabilitado");
  } finally {
    restaurar();
  }
});

test("stripe sin credenciales rechaza con pasarela_no_configurada", async () => {
  const restaurar = conEnv({ PAYMENT_PROVIDER: "stripe", STRIPE_SECRET_KEY: undefined });
  try {
    await assert.rejects(() => crearCheckout(pedido), (err) => err.code === "pasarela_no_configurada");
  } finally {
    restaurar();
  }
});

test("payphone sin credenciales rechaza con pasarela_no_configurada", async () => {
  const restaurar = conEnv({ PAYMENT_PROVIDER: "payphone", PAYPHONE_TOKEN: undefined });
  try {
    await assert.rejects(() => crearCheckout(pedido), (err) => err.code === "pasarela_no_configurada");
  } finally {
    restaurar();
  }
});
