// Error de facturacion con codigo HTTP.
"use strict";

class FacturaError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = "FacturaError";
    this.status = status;
    this.code = code;
  }
}

module.exports = { FacturaError };
