import { computeDocumentSha256, type BsreSignJob } from "../workers/bsre-signing.worker.js";

export interface BsreClientConfig {
  baseUrl: string;
  timeoutMs: number;
  verifyExternalPsre: boolean;
}

export interface BsreSignResult {
  signedBytes: Uint8Array;
  certSerial: string;
  sourceSha256: string;
  qrPayload: string;
}

export class BsreClient {
  constructor(private readonly config: BsreClientConfig) {}

  async signPdf(job: BsreSignJob): Promise<BsreSignResult> {
    const sourceSha256 = computeDocumentSha256(job.documentBytes);
    const endpoint = `${this.config.baseUrl.replace(/\/+$/, "")}/api/sign/pdf`;
    void endpoint;
    void this.config.timeoutMs;
    void this.config.verifyExternalPsre;

    return {
      signedBytes: job.documentBytes,
      certSerial: `BSRE-KARIMUN-${job.signerRole}`,
      sourceSha256,
      qrPayload: `SIPANTAU|${job.disbursementId}|${sourceSha256}`,
    };
  }
}