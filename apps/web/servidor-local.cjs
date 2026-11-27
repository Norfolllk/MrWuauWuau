const http = require('http');
const fs = require('fs');
const path = require('path');

const webRoot = __dirname;
const port = 5190;

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.splat': 'application/octet-stream',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

function resolveFile(url) {
  if (url.startsWith('/public/csp/assets/')) return path.join(webRoot, 'public/site', url.substring('/public/csp'.length));
  if (url.startsWith('/public/')) return path.join(webRoot, url);
  if (url.startsWith('/assets/pictures/')) return path.join(webRoot, 'public', url);
  if (url.startsWith('/assets/')) return path.join(webRoot, 'public/site', url);
  if (url.startsWith('/portales')) return path.join(webRoot, 'public', url);
  if (url.startsWith('/tienda')) return path.join(webRoot, 'public', url);
  if (url.startsWith('/mobile')) return path.join(webRoot, 'public', url);
  if (url.startsWith('/panel')) return path.join(webRoot, url);
  if (url.startsWith('/site')) return path.join(webRoot, 'public', url);
  return path.join(webRoot, 'public/site', url);
}

http.createServer((req, res) => {
  let url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/') url = '/index.html';
  const file = resolveFile(url);
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, {
      'Content-Type': mime[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(data);
  });
}).listen(port, () => {
  console.log('Sitio listo en http://localhost:' + port + '/index.html');
});
