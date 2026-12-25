export interface GeotagFix {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  capturedAtIso: string;
}

export interface LockedPhotoRecord {
  localId: string;
  paketId: string;
  opdId: string;
  tahunAnggaran: number;
  geotag: GeotagFix;
  compressedUri: string;
  sha256Hex: string;
  syncState: "QUEUED_OFFLINE" | "SYNCING" | "SYNCED";
}

export function assertGeotagWithinTolerance(fix: GeotagFix, maxAccuracyMeters = 25): void {
  if (!Number.isFinite(fix.latitude) || !Number.isFinite(fix.longitude)) {
    throw new Error("GEOTAG_INVALID: Koordinat GPS tidak valid.");
  }
  if (fix.accuracyMeters > maxAccuracyMeters) {
    throw new Error(
      `GEOTAG_LOW_ACCURACY: Akurasi ${fix.accuracyMeters}m melebihi batas ${maxAccuracyMeters}m.`,
    );
  }
}