// Local test server: serves dist/ like Netlify (pretty URLs) and runs the Netlify functions in
// netlify/functions against a local Netlify Blobs store in .netlify/blobs-local.
// Usage: npm run build && DASHBOARD_PASSWORD=test node scripts/dev-functions.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { BlobsServer } from '@netlify/blobs/server';

const port = Number(process.env.PORT || 4321);
const blobsPort = port + 1000;
const token = 'local-dev-token';
const blobs = new BlobsServer({ directory: path.resolve('.netlify/blobs-local'), port: blobsPort, token });
await blobs.start();
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: `http://localhost:${blobsPort}`, uncachedEdgeURL: `http://localhost:${blobsPort}`, token, siteID: 'local' })).toString('base64');

const root = path.resolve('dist');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.xml': 'application/xml', '.txt': 'text/plain', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    const fn = url.pathname.match(/^\/\.netlify\/functions\/([\w-]+)$/);
    if (fn) {
      const file = path.resolve('netlify/functions', fn[1] + '.mjs');
      if (!fs.existsSync(file)) return res.writeHead(404).end('no such function');
      const body = await new Promise((r) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => r(b)); });
      const request = new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body });
      const { default: handler } = await import(file + '?t=' + Date.now());
      const out = await handler(request);
      res.writeHead(out.status, Object.fromEntries(out.headers));
      return res.end(Buffer.from(await out.arrayBuffer()));
    }
    for (const t of [url.pathname, url.pathname + '.html', path.join(url.pathname, 'index.html')]) {
      const f = path.join(root, t);
      if (f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isFile()) {
        res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
        return fs.createReadStream(f).pipe(res);
      }
    }
    res.writeHead(404).end('not found');
  })
  .listen(port, () => console.log(`http://localhost:${port} (functions + local blobs)`));
