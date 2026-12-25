import { assertGeotagWithinTolerance, type GeotagFix } from "./lockedCamera.js";

export interface EvidenceCompressInput {
  rawUri: string;
  geotag: GeotagFix;
  maxWidthPx?: number;
  quality?: number;
}

export interface EvidenceCompressorAdapter {
  compressJpeg(uri: string, maxWidthPx: number, quality: number): Promise<{ uri: string; sha256Hex: string }>;
}

export async function compressLockedEvidence(
  input: EvidenceCompressInput,
  adapter: EvidenceCompressorAdapter,
) {
  assertGeotagWithinTolerance(input.geotag);
  const maxWidth = input.maxWidthPx ?? 1600;
  const quality = input.quality ?? 0.78;
  const compressed = await adapter.compressJpeg(input.rawUri, maxWidth, quality);

  return {
    compressedUri: compressed.uri,
    sha256Hex: compressed.sha256Hex,
    geotag: input.geotag,
  };
}