#!/bin/sh
set -eu

ROOT="${1:-/certs}"
mkdir -p "$ROOT/db" "$ROOT/web"

if [ ! -f "$ROOT/ca.crt" ] || [ ! -f "$ROOT/ca.key" ]; then
  openssl req -x509 -newkey rsa:4096 -sha256 -days 825 -nodes \
    -keyout "$ROOT/ca.key" -out "$ROOT/ca.crt" \
    -subj "/CN=MrWuau Local CA/O=MrWuau" \
    -addext "basicConstraints=critical,CA:TRUE" \
    -addext "keyUsage=critical,keyCertSign,cRLSign"
fi

generar_servidor() {
  nombre="$1"
  openssl req -newkey rsa:2048 -nodes \
    -keyout "$ROOT/$nombre/server.key" \
    -out "$ROOT/$nombre/server.csr" \
    -subj "/CN=localhost/O=MrWuau" \
    -addext "subjectAltName=DNS:localhost,IP:127.0.0.1,IP:::1"

  cat > "$ROOT/$nombre/ext.cnf" <<'EOF'
subjectAltName=DNS:localhost,IP:127.0.0.1,IP:::1
extendedKeyUsage=serverAuth
keyUsage=digitalSignature,keyEncipherment
EOF

  openssl x509 -req -sha256 -days 825 \
    -in "$ROOT/$nombre/server.csr" \
    -CA "$ROOT/ca.crt" -CAkey "$ROOT/ca.key" -CAcreateserial \
    -out "$ROOT/$nombre/server.crt" \
    -extfile "$ROOT/$nombre/ext.cnf"
  rm -f "$ROOT/$nombre/server.csr" "$ROOT/$nombre/ext.cnf"
  chmod 600 "$ROOT/$nombre/server.key"
  chmod 644 "$ROOT/$nombre/server.crt"
}

generar_servidor db
generar_servidor web
chmod 600 "$ROOT/ca.key"
chmod 644 "$ROOT/ca.crt"

echo "Certificados locales generados en $ROOT"
