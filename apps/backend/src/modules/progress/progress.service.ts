export interface ProgressSnapshotInput {
  paketId: string;
  plannedPct: number;
  actualPct: number;
  deviationThresholdPct?: number;
}

export function evaluateProgressDeviation(input: ProgressSnapshotInput) {
  const threshold = input.deviationThresholdPct ?? 10;
  const variancePct = Number((input.actualPct - input.plannedPct).toFixed(2));
  const isCriticalDeviation = variancePct <= -threshold;

  return {
    paketId: input.paketId,
    plannedPct: input.plannedPct,
    actualPct: input.actualPct,
    variancePct,
    isCriticalDeviation,
    requiresPpkomVerification: input.actualPct > 0,
  };
}