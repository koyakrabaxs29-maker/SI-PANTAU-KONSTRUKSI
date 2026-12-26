import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import pg from "pg";
import { APP_IDENTITY } from "@sipantau/shared";
import { loadBackendConfig, registerHealthAndRoutes } from "./server.js";
import type { PgPoolLike } from "./db/pg-tenant-context.runner.js";
import type { FastifyInstanceLike } from "./routes/tenant-scope.helper.js";

const { Pool } = pg;

export async function startBackendServer() {
  const config = loadBackendConfig(process.env);

  const pool = new Pool({
    connectionString: config.databaseUrl,
    max: 20,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

  const app = Fastify({
    logger: true,
    requestIdHeader: APP_IDENTITY.auditHeader,
  });

  app.addHook("onRequest", async (req: FastifyRequest, reply: FastifyReply) => {
    reply.header(APP_IDENTITY.auditHeader, req.id);
  });

  registerHealthAndRoutes(
    app as unknown as FastifyInstanceLike,
    pool as unknown as PgPoolLike,
    config,
  );

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;

    app.log.info({ signal }, "[Oultra29] Memulai graceful shutdown SI-PANTAU KONSTRUKSI...");
    const forceTimer = setTimeout(() => {
      app.log.error("[Oultra29] Shutdown melewati batas 10s, paksa keluar.");
      process.exit(1);
    }, 10_000);
    forceTimer.unref();

    try {
      await app.close();
      await pool.end();
      app.log.info("[Oultra29] Fastify dan pg.Pool tertutup bersih.");
      process.exit(0);
    } catch (err) {
      app.log.error({ err }, "[Oultra29] Gagal menutup server dengan bersih.");
      process.exit(1);
    }
  };

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });
  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });

  await app.listen({ port: config.port, host: config.host });
  app.log.info(
    { port: config.port, host: config.host, owner: "Oultra29" },
    `${APP_IDENTITY.appName} API aktif`,
  );

  return { app, pool };
}

const isDirectEntry =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1]?.toLowerCase().includes("index.");

if (isDirectEntry) {
  startBackendServer().catch((err) => {
    console.error("[Oultra29] Fatal startup error:", err);
    process.exit(1);
  });
}