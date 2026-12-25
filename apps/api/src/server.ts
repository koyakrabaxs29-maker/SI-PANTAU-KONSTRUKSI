// [Oultra29] Server HTTP lokal SI-PANTAU KONSTRUKSI API
import http from 'node:http';
import { APP_IDENTITY } from '@sipantau/shared';
import { createHealthPayload, getApiRoutesSummary } from './index.ts';
import { listBsreQueue } from './routes/bsreQueue.ts';

const port = Number(process.env.PORT ?? 4010);
const host = process.env.HOST ?? '127.0.0.1';

const server = http.createServer((req, res) => {
  const method = req.method ?? 'GET';
  const urlPath = (req.url ?? '/').split('?')[0];
  const requestId =
    (req.headers[APP_IDENTITY.auditHeader] as string | undefined) ??
    `req-${Date.now()}`;

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader(APP_IDENTITY.auditHeader, requestId);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', `Content-Type, ${APP_IDENTITY.auditHeader}`);

  if (method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (method === 'GET' && urlPath === `${APP_IDENTITY.apiPrefix}/health`) {
    res.writeHead(200);
    res.end(JSON.stringify({ ...createHealthPayload(), routes: getApiRoutesSummary() }));
    return;
  }

  if (method === 'GET' && urlPath === `${APP_IDENTITY.apiPrefix}/disbursements/bsre-queue`) {
    res.writeHead(200);
    res.end(JSON.stringify({ items: listBsreQueue() }));
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ error: 'Not Found', path: urlPath }));
});

server.listen(port, host, () => {
  console.log(`[Oultra29] sipantau-api listening on http://${host}:${port}${APP_IDENTITY.apiPrefix}`);
});