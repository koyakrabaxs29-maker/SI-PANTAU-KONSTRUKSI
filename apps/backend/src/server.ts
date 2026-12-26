import { APP_IDENTITY } from "@sipantau/shared";
import { PgTenantContextRunner, type PgPoolLike } from "./db/pg-tenant-context.runner.js";
import { PgDisbursementsRepository } from "./modules/disbursements/disbursements.pg.repository.js";
import { PgBsreQueueRepository } from "./modules/disbursements/bsre-queue.pg.repository.js";
import { DisbursementsService } from "./modules/disbursements/disbursements.service.js";
import { DisbursementsController } from "./modules/disbursements/disbursements.controller.js";
import { PgContractsRepository } from "./modules/contracts/contracts.pg.repository.js";
import { ContractsService } from "./modules/contracts/contracts.service.js";
import { PgBeritaAcaraRepository } from "./modules/berita-acara/ba.pg.repository.js";
import { BeritaAcaraService } from "./modules/berita-acara/ba.service.js";
import { PgAuditRepository } from "./modules/audit/audit.pg.repository.js";
import { AuditService } from "./modules/audit/audit.service.js";
import { BsreClient } from "./integrations/bsre.client.js";
import { DbBsreSigningQueueProducer } from "./integrations/bsre-queue.producer.js";
import {
  BsreSigningWorker,
  type BsreQueueWorkerRepository,
} from "./integrations/bsre-queue.worker.js";
import { registerApiV1Routes } from "./routes/v1.routes.js";
import type { FastifyInstanceLike } from "./routes/tenant-scope.helper.js";

export interface BackendServerConfig {
  port: number;
  host: string;
  databaseUrl: string;
  bsreBaseUrl: string;
  bsreApiKey: string;
}

export function loadBackendConfig(env: Record<string, string | undefined> = process.env): BackendServerConfig {
  return {
    port: Number(env.PORT ?? 3001),
    host: env.HOST ?? "0.0.0.0",
    databaseUrl: env.DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:5432/sipantau_karimun",
    bsreBaseUrl: env.BSRE_BASE_URL ?? "https://bsre.karimun.go.id",
    bsreApiKey: env.BSRE_API_KEY ?? "",
  };
}

export function wireBackendModules(pool: PgPoolLike, config: BackendServerConfig) {
  const runner = new PgTenantContextRunner(pool);

  const disbursementsRepo = new PgDisbursementsRepository(runner);
  const bsreQueueRepository = new PgBsreQueueRepository(runner);
  const contractsRepo = new PgContractsRepository(runner);
  const beritaAcaraRepo = new PgBeritaAcaraRepository(runner);
  const auditRepo = new PgAuditRepository(runner);

  const bsreClient = new BsreClient({
    baseUrl: config.bsreBaseUrl,
    timeoutMs: 10_000,
    verifyExternalPsre: true,
  });

  const signingQueueProducer = new DbBsreSigningQueueProducer(bsreQueueRepository);
  const bsreSigningWorker = new BsreSigningWorker(
    bsreQueueRepository as unknown as BsreQueueWorkerRepository,
    bsreClient,
  );

  const disbursementsService = new DisbursementsService(disbursementsRepo, signingQueueProducer);
  const disbursementsController = new DisbursementsController(disbursementsService);
  const contractsService = new ContractsService(contractsRepo);
  const beritaAcaraService = new BeritaAcaraService(beritaAcaraRepo);
  const auditService = new AuditService(auditRepo);

  return {
    runner,
    disbursementsRepo,
    bsreQueueRepository,
    contractsRepo,
    beritaAcaraRepo,
    auditRepo,
    bsreClient,
    signingQueueProducer,
    bsreSigningWorker,
    disbursementsService,
    disbursementsController,
    contractsService,
    beritaAcaraService,
    auditService,
  };
}

export function registerHealthAndRoutes(
  app: FastifyInstanceLike,
  pool: PgPoolLike,
  config: BackendServerConfig = loadBackendConfig(),
) {
  const deps = wireBackendModules(pool, config);

  app.get("/healthz", async (_req, reply) => {
    const client = await pool.connect();
    try {
      await client.query("SELECT 1");
      return reply.code(200).send({
        status: "ok",
        app: APP_IDENTITY.appName,
        apiPrefix: APP_IDENTITY.apiPrefix,
        owner: "Oultra29",
      });
    } finally {
      client.release();
    }
  });

  registerApiV1Routes(app, {
    disbursementsController: deps.disbursementsController,
    disbursementsService: deps.disbursementsService,
    bsreQueueRepository: deps.bsreQueueRepository,
    contractsService: deps.contractsService,
    beritaAcaraService: deps.beritaAcaraService,
    auditService: deps.auditService,
  });

  return deps;
}