export interface TerminCalculationInput {
  contractValueAfterAddendum: number;
  currentCumulativeProgressPct: number;
  previousPaidProgressPct: number;
  advancePaymentRemaining: number;
  advanceDeductionRatePct: number;
  retentionRatePct: number;
  lateDays: number;
  dailyPenaltyRatePermil: number;
  penaltyCapPctOfContract: number;
}
export function calculateTerminPayment(input: TerminCalculationInput) {
  const deltaPct = Math.max(0, input.currentCumulativeProgressPct - input.previousPaidProgressPct);
  const grossTerminValue = Math.round((input.contractValueAfterAddendum * deltaPct) / 100);
  const advanceDeduction = Math.min(
    input.advancePaymentRemaining,
    Math.round((grossTerminValue * input.advanceDeductionRatePct) / 100)
  );
  const retentionDeduction = Math.round((grossTerminValue * input.retentionRatePct) / 100);
  const rawPenalty = Math.round(
    input.contractValueAfterAddendum * (input.lateDays * (input.dailyPenaltyRatePermil / 1000))
  );
  const penaltyCap = Math.round((input.contractValueAfterAddendum * input.penaltyCapPctOfContract) / 100);
  const latePenalty = Math.min(rawPenalty, penaltyCap);
  const netPayable = Math.max(0, grossTerminValue - advanceDeduction - retentionDeduction - latePenalty);
  return { grossTerminValue, advanceDeduction, retentionDeduction, latePenalty, netPayable };
}