export interface LockedPhotoCapture {
  uri: string;
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  capturedAtIso: string;
  source: "CAMERA_ONLY";
}

export async function captureLockedEvidence(): Promise<LockedPhotoCapture> {
  throw new Error("NOT_IMPLEMENTED: hubungkan expo-camera + expo-location + kompresi otomatis.");
}