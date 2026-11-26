'use strict';
// Visual proxy for Vikunja: injects /brisa.css into the HTML shell and, when the
// "brisa_next" cookie is set, serves the patched frontend build from NEXT_DIST.
// The API and data always come from the unchanged Vikunja backend.
const http = require('http');
const fs = require('fs');
const path = require('path');

const UPSTREAM = { host: '127.0.0.1', port: 3456 };
const PORT = Number(process.env.BRISA_PORT || 3457);
const CSS = path.join(__dirname, 'brisa.css');
const NEXT_DIST = process.env.BRISA_NEXT_DIST || path.join(process.env.HOME || '', 'vikunja-src/frontend/dist');
const MIME = {
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json',
  '.map': 'application/json', '.txt': 'text/plain',
};
const link = () => '<link rel="stylesheet" href="/brisa.css?v=' + Math.floor(fs.statSync(CSS).mtimeMs) + '">';
const hasNext = () => true; // the patched frontend is now the only one served
const isApi = (u) => u.startsWith('/api/') || u.startsWith('/dav/') || u.startsWith('/.well-known/') || u.startsWith('/feeds/');

function injectHtml(html) {
  html = html.replace(/<link rel="stylesheet" href="\/brisa\.css[^"]*">/g, '');
  if (!html.includes('/brisa.css')) html = html.replace('</head>', link() + '</head>');
  return html;
}

function serveNextFile(req, res, urlPath) {
  const rel = path.normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, '');
  const file = path.join(NEXT_DIST, rel);
  if (!file.startsWith(NEXT_DIST + path.sep)) return false;
  let st;
  try { st = fs.statSync(file); } catch { return false; }
  if (!st.isFile()) return false;
  const ext = path.extname(file).toLowerCase();
  const isIndex = rel === 'index.html';
  if (isIndex) return false;
  res.writeHead(200, {
    'content-type': MIME[ext] || 'application/octet-stream',
    'cache-control': /\/assets\//.test('/' + rel) ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  fs.createReadStream(file).pipe(res);
  return true;
}

http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];

  if (req.method === 'GET' && urlPath === '/__next/on') {
    res.writeHead(302, { 'set-cookie': 'brisa_next=1; Path=/; Max-Age=2592000; SameSite=Lax; Secure', location: '/' });
    return res.end();
  }
  if (req.method === 'GET' && urlPath === '/__next/off') {
    res.writeHead(302, { 'set-cookie': 'brisa_next=; Path=/; Max-Age=0; SameSite=Lax; Secure', location: '/' });
    return res.end();
  }

  if (req.method === 'GET' && urlPath === '/brisa.css') {
    fs.readFile(CSS, (err, data) => {
      if (err) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': 'text/css; charset=utf-8', 'cache-control': 'no-cache' });
      res.end(data);
    });
    return;
  }

  const next = hasNext(req);
  if (next && req.method === 'GET' && !isApi(urlPath)) {
    if (serveNextFile(req, res, urlPath)) return;
    const accepts = String(req.headers.accept || '');
    if (accepts.includes('text/html') && !path.extname(urlPath)) {
      return fs.readFile(path.join(NEXT_DIST, 'index.html'), 'utf8', (err, html) => {
        if (err) { res.writeHead(500); return res.end('next build missing'); }
        const out = Buffer.from(injectHtml(html), 'utf8');
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'content-length': out.length });
        res.end(out);
      });
    }
  }

  const headers = { ...req.headers, 'accept-encoding': 'identity' };
  const up = http.request({ ...UPSTREAM, method: req.method, path: req.url, headers }, (ur) => {
    const type = String(ur.headers['content-type'] || '');
    if (!type.includes('text/html')) {
      res.writeHead(ur.statusCode, ur.headers);
      return ur.pipe(res);
    }
    const chunks = [];
    ur.on('data', (c) => chunks.push(c));
    ur.on('end', () => {
      const out = Buffer.from(injectHtml(Buffer.concat(chunks).toString('utf8')), 'utf8');
      const h = { ...ur.headers, 'content-length': out.length };
      delete h['content-encoding'];
      delete h.etag;
      res.writeHead(ur.statusCode, h);
      res.end(out);
    });
  });
  up.on('error', () => { res.writeHead(502); res.end('upstream unavailable'); });
  req.pipe(up);
}).listen(PORT, '127.0.0.1');
