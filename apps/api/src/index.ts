// [Oultra29] Entry kerangka backend SI-PANTAU KONSTRUKSI
import { APP_IDENTITY, type ApiHealthResponse } from '@sipantau/shared';
import { listBsreQueue } from './routes/bsreQueue.ts';

export interface HealthPayload extends ApiHealthResponse {}

export function createHealthPayload(year = new Date().getFullYear()): HealthPayload {
  return {
    status: 'ok',
    service: 'sipantau-api',
    year,
  };
}

export function getApiRoutesSummary() {
  return {
    prefix: APP_IDENTITY.apiPrefix,
    auditHeader: APP_IDENTITY.auditHeader,
    healthEndpoint: `${APP_IDENTITY.apiPrefix}/health`,
    bsreQueueEndpoint: `${APP_IDENTITY.apiPrefix}/disbursements/bsre-queue`,
    sampleQueueCount: listBsreQueue().length,
  };
}