export interface Position {
  lat: number;
  lng: number;
  /** Metres. */
  accuracy: number;
}
export type LocateFailure = 'denied' | 'timeout' | 'unavailable';

// "Use my location" (US-016, D-052): high accuracy, 15 seconds, and the reason when it fails. Phones need HTTPS for this.
export function getPosition(): Promise<Position> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return reject('unavailable' satisfies LocateFailure);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) }),
      (e) => reject((e.code === 1 ? 'denied' : e.code === 3 ? 'timeout' : 'unavailable') satisfies LocateFailure),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  });
}
