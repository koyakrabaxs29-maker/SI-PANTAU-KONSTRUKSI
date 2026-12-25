import type { DisbursementsController } from "./disbursements.controller.js";

export const DISBURSEMENT_ENDPOINTS = {
  verify: "POST /api/v1/disbursements/:id/verify",
  signSpm: "POST /api/v1/disbursements/:id/sign-spm",
} as const;

export function registerDisbursementsContract(controller: DisbursementsController) {
  return {
    endpoints: DISBURSEMENT_ENDPOINTS,
    controller,
  };
}