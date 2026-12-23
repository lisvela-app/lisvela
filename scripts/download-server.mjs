import { createReadStream } from 'node:fs';
import { downloadName, windowsRelease } from './windows-release.mjs';

export function downloadServer() {
  return { name: 'lisvela-downloads', configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const path = (req.url || '').split('?')[0];
      if (path !== '/downloads/manifest.json' && path !== '/downloads/' + downloadName) return next();
      if (!['GET', 'HEAD'].includes(req.method || '')) { res.writeHead(405).end(); return; }
      try {
        const release = await windowsRelease();
        if (path.endsWith('manifest.json')) {
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end(req.method === 'HEAD' ? undefined : JSON.stringify({ windows: release?.manifest ?? null })); return;
        }
        if (!release) { res.writeHead(404).end(); return; }
        res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': release.manifest.bytes,
          'Content-Disposition': `attachment; filename="${downloadName}"`, 'X-Content-Type-Options': 'nosniff' });
        if (req.method === 'HEAD') res.end();
        else createReadStream(release.file).on('error', () => res.destroy()).pipe(res);
      } catch { if (!res.headersSent) res.writeHead(500).end(); else res.destroy(); }
    });
  } };
}
