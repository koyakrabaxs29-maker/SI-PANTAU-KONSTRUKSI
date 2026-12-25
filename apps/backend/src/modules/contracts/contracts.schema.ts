export interface ContractSnapshot {
  contractId: string;
  paketId: string;
  initialContractValue: number;
  approvedAddendumValue: number;
  advancePaymentPct: number;
  retentionPct: number;
}

export interface AddendumProposalInput {
  contractId: string;
  deltaValue: number;
  reasonCode: "CCO_VOLUME" | "CCO_SPEC" | "TIME_EXTENSION";
  justification: string;
}

export function computeEffectiveContractValue(snapshot: ContractSnapshot): number {
  return snapshot.initialContractValue + snapshot.approvedAddendumValue;
}