// [Oultra29] Entry kerangka backend SI-PANTAU KONSTRUKSI
export interface HealthPayload {
  status: 'ok';
  service: 'sipantau-api';
}

export function createHealthPayload(): HealthPayload {
  return { status: 'ok', service: 'sipantau-api' };
}