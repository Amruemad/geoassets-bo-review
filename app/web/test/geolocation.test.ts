// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { getPosition } from '../src/map/geolocation';

const stub = (impl: (ok: PositionCallback, fail: PositionErrorCallback, opts?: PositionOptions) => void) =>
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: impl } });

afterEach(() => Reflect.deleteProperty(navigator, 'geolocation'));

// US-016, D-052, D-079: Use my location, with the accuracy shown and a clear reason when it fails.
describe('Use my location', () => {
  it('returns latitude, longitude and the accuracy in metres, asking for high accuracy and a 15 s limit', async () => {
    let seen: PositionOptions | undefined;
    stub((ok, _fail, opts) => {
      seen = opts;
      ok({ coords: { latitude: 26.4207, longitude: 50.0888, accuracy: 8.4 } } as GeolocationPosition);
    });
    await expect(getPosition()).resolves.toEqual({ lat: 26.4207, lng: 50.0888, accuracy: 8 });
    expect(seen).toMatchObject({ enableHighAccuracy: true, timeout: 15000 });
  });
  it('says "denied" when the user refuses the permission', async () => {
    stub((_ok, fail) => fail({ code: 1, PERMISSION_DENIED: 1, TIMEOUT: 3 } as GeolocationPositionError));
    await expect(getPosition()).rejects.toBe('denied');
  });
  it('says "timeout" when there is no position in time', async () => {
    stub((_ok, fail) => fail({ code: 3, PERMISSION_DENIED: 1, TIMEOUT: 3 } as GeolocationPositionError));
    await expect(getPosition()).rejects.toBe('timeout');
  });
  it('says "unavailable" when the device has no location service', async () => {
    await expect(getPosition()).rejects.toBe('unavailable');
  });
});
