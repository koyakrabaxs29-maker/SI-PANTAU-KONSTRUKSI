// [Oultra29] Server HTTP lokal SI-PANTAU KONSTRUKSI API
import http from 'node:http';
import { APP_IDENTITY } from '@sipantau/shared';
import { createHealthPayload, getApiRoutesSummary } from './index.ts';
import {
  handleSignSpmMutation,
  listBsreQueueRecords,
  type SignSpmRequestBody,
} from './routes/bsreQueue.ts';
import { listPpkContracts } from "./routes/ppkContracts.ts";

// [Oultra29] Helper baca env aman tanpa deklarasi global process
function readRuntimeEnv(): Record<string, string | undefined> {
  const g = globalThis as unknown as {
    process?: { env?: Record<string, string | undefined> };
  };
  return g.process?.env ?? {};
}

const runtimeEnv = readRuntimeEnv();
const port = Number(runtimeEnv.PORT ?? 4010);
const host = runtimeEnv.HOST ?? '127.0.0.1';

type JsonBodyStream = {
  on(event: 'data', listener: (chunk: Uint8Array) => void): void;
  on(event: 'end', listener: () => void): void;
  on(event: 'error', listener: (err: unknown) => void): void;
};

function readJsonBody(req: JsonBodyStream): Promise<SignSpmRequestBody> {
  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    const decoder = new TextDecoder('utf-8');

    req.on('data', (chunk: Uint8Array) => {
      chunks.push(chunk);
    });

    req.on('end', () => {
      const totalLen = chunks.reduce((sum, part) => sum + part.byteLength, 0);
      if (totalLen === 0) {
        resolve({});
        return;
      }
      const merged = new Uint8Array(totalLen);
      let offset = 0;
      for (const part of chunks) {
        merged.set(part, offset);
        offset += part.byteLength;
      }
      const raw = decoder.decode(merged).trim();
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
    const headers = req.headers as Record<string, string | string[] | undefined>;
    const rawAuditHeader = headers[APP_IDENTITY.auditHeader];
    const requestId =
      (Array.isArray(rawAuditHeader) ? rawAuditHeader[0] : rawAuditHeader) ??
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

    if (method === 'GET' && urlPath === `${APP_IDENTITY.apiPrefix}/ppk/contracts`) {
      const parsed = new URL(req.url ?? '/', 'http://127.0.0.1');
      const opdId = parsed.searchParams.get('opdId');
      const taRaw = parsed.searchParams.get('tahunAnggaran');
      const tahunAnggaran = taRaw ? Number(taRaw) : null;
      const data = listPpkContracts({
        opdId,
        tahunAnggaran: Number.isFinite(tahunAnggaran) ? tahunAnggaran : null,
      });
      res.writeHead(200);
      res.end(JSON.stringify({ data }));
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
        body = await readJsonBody(req as unknown as JsonBodyStream);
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
