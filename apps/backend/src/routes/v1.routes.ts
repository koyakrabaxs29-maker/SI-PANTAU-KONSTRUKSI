import { APP_IDENTITY } from "@sipantau/shared";
import type { DisbursementsController } from "../modules/disbursements/disbursements.controller.js";
import type { DisbursementsService } from "../modules/disbursements/disbursements.service.js";
import type { BsreQueueRepository } from "../modules/disbursements/bsre-queue.pg.repository.js";
import type { ContractsService } from "../modules/contracts/contracts.service.js";
import type { BeritaAcaraService } from "../modules/berita-acara/ba.service.js";
import type { AuditService } from "../modules/audit/audit.service.js";
import { extractTenantContext, resolveRequestId, type FastifyInstanceLike } from "./tenant-scope.helper.js";

export interface V1RouteDeps {
  disbursementsController: DisbursementsController;
  disbursementsService: DisbursementsService;
  bsreQueueRepository: BsreQueueRepository;
  contractsService: ContractsService;
  beritaAcaraService: BeritaAcaraService;
  auditService: AuditService;
}

export function registerApiV1Routes(app: FastifyInstanceLike, deps: V1RouteDeps): void {
  const prefix = APP_IDENTITY.apiPrefix;

  // Disbursements (BSrE queue polling, SPP-LS verification & SPM-LS BSrE signing gate)
  app.get(`${prefix}/disbursements/bsre-queue`, async (req, reply) => {
    const reqId = resolveRequestId(req.headers);
    reply.header(APP_IDENTITY.auditHeader, reqId);
    const ctx = extractTenantContext(req.headers);
    const limit = req.query?.limit ? Number(req.query.limit) : 100;
    const items = await deps.bsreQueueRepository.listQueue(ctx, limit);
    return reply.code(200).send({ requestId: reqId, data: items });
  });

  app.post(`${prefix}/disbursements/:id/verify`, async (req, reply) => {
    const reqId = resolveRequestId(req.headers);
    reply.header(APP_IDENTITY.auditHeader, reqId);
    const ctx = extractTenantContext(req.headers);
    const payload = { ...req.body, disbursementId: req.params.id };
    const result = await deps.disbursementsController.handleVerify(ctx, payload);
    return reply.code(result.statusCode).send({ requestId: reqId, data: result.data });
  });

  app.post(`${prefix}/disbursements/:id/sign-spm`, async (req, reply) => {
    const reqId = resolveRequestId(req.headers);
    reply.header(APP_IDENTITY.auditHeader, reqId);
    const ctx = extractTenantContext(req.headers);
    const payload = { ...req.body, disbursementId: req.params.id };
    const result = await deps.disbursementsController.handleSignSpm(ctx, payload);
    return reply.code(result.statusCode).send({ requestId: reqId, data: result.data });
  });

  app.post(`${prefix}/disbursements/calculate-termin`, async (req, reply) => {
    const reqId = resolveRequestId(req.headers);
    reply.header(APP_IDENTITY.auditHeader, reqId);
    extractTenantContext(req.headers);
    const snapshot = deps.disbursementsService.computeTerminSnapshot(req.body);
    return reply.code(200).send({ requestId: reqId, data: snapshot });
  });

  // Contracts & CCO addendums
  app.get(`${prefix}/contracts/paket/:paketId/effective-value`, async (req, reply) => {
    const reqId = resolveRequestId(req.headers);
    reply.header(APP_IDENTITY.auditHeader, reqId);
    const ctx = extractTenantContext(req.headers);
    const value = await deps.contractsService.getEffectiveValue(ctx, req.params.paketId);
    return reply.code(200).send({ requestId: reqId, data: { paketId: req.params.paketId, effectiveValue: value } });
  });

  app.post(`${prefix}/contracts/addendums`, async (req, reply) => {
    const reqId = resolveRequestId(req.headers);
    reply.header(APP_IDENTITY.auditHeader, reqId);
    const ctx = extractTenantContext(req.headers);
    const draft = await deps.contractsService.proposeAddendum(ctx, req.body);
    return reply.code(201).send({ requestId: reqId, data: draft });
  });

  // Berita Acara (BA_PROGRESS, BAP_PAYMENT, BAST_HANDOVER)
  app.post(`${prefix}/berita-acara`, async (req, reply) => {
    const reqId = resolveRequestId(req.headers);
    reply.header(APP_IDENTITY.auditHeader, reqId);
    const ctx = extractTenantContext(req.headers);
    const created = await deps.beritaAcaraService.createDraft(ctx, req.body);
    return reply.code(201).send({ requestId: reqId, data: created });
  });

  app.post(`${prefix}/berita-acara/:id/validate`, async (req, reply) => {
    const reqId = resolveRequestId(req.headers);
    reply.header(APP_IDENTITY.auditHeader, reqId);
    const ctx = extractTenantContext(req.headers);
    const validatorRole = req.body?.validatorRole ?? "PPKOM";
    const validated = await deps.beritaAcaraService.validateDraft(ctx, req.params.id, validatorRole);
    return reply.code(200).send({ requestId: reqId, data: validated });
  });

  // Append-only Audit Trail (read-only for Auditor / Inspektorat)
  app.get(`${prefix}/audit-logs`, async (req, reply) => {
    const reqId = resolveRequestId(req.headers);
    reply.header(APP_IDENTITY.auditHeader, reqId);
    const ctx = extractTenantContext(req.headers);
    const rows = await deps.auditService.getTrail(ctx, {
      entityId: req.query?.entityId,
      action: req.query?.action,
      limit: req.query?.limit ? Number(req.query.limit) : undefined,
    });
    return reply.code(200).send({ requestId: reqId, data: rows });
  });
}