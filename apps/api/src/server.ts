// [Oultra29] Server HTTP lokal SI-PANTAU KONSTRUKSI API
import http from 'node:http';
import { APP_IDENTITY } from '@sipantau/shared';
import { createHealthPayload, getApiRoutesSummary } from './index.ts';
import {
  handleSignSpmMutation,
  listBsreQueueRecords,
  type SignSpmRequestBody,
} from './routes/bsreQueue.ts';

const port = Number(process.env.PORT ?? 4010);
const host = process.env.HOST ?? '127.0.0.1';

function readJsonBody(req: http.IncomingMessage): Promise<SignSpmRequestBody> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw) as SignSpmRequestBody);
      } catch {
        reject(new Error('INVALID_JSON_BODY'));
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer((req, res) => {
  void (async () => {
    const method = req.method ?? 'GET';
    const urlPath = (req.url ?? '/').split('?')[0];
    const requestId =
      (req.headers[APP_IDENTITY.auditHeader] as string | undefined) ??
      `req-${Date.now()}`;

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(APP_IDENTITY.auditHeader, requestId);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader(
      'Access-Control-Allow-Headers',
      `Content-Type, ${APP_IDENTITY.auditHeader}, x-opd-id, x-tahun-anggaran, x-is-auditor, x-actor-user-id, x-signer-role`,
    );
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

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
      const items = listBsreQueueRecords();
      res.writeHead(200);
      res.end(JSON.stringify({ requestId, data: items, items }));
      return;
    }

    const signMatch = new RegExp(
      `^${APP_IDENTITY.apiPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/disbursements/([^/]+)/sign-spm$`,
    ).exec(urlPath);

    if (method === 'POST' && signMatch) {
      const disbursementId = decodeURIComponent(signMatch[1]);
      let body: SignSpmRequestBody;
      try {
        body = await readJsonBody(req);
      } catch {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'INVALID_JSON_BODY', requestId }));
        return;
      }

      const result = handleSignSpmMutation({
        disbursementId,
        auditRequestId: requestId,
        body,
      });
      res.writeHead(result.statusCode);
      res.end(JSON.stringify(result.payload));
      return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ error: 'Not Found', path: urlPath }));
  })();
});

server.listen(port, host, () => {
  console.log(`[Oultra29] sipantau-api listening on http://${host}:${port}${APP_IDENTITY.apiPrefix}`);
});