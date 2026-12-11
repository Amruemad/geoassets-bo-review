import { describe, expect, it } from 'vitest';
import { formatCoordinate, parseLat, parseLng } from '../src/map/coords';

// US-010: the form accepts both digit forms and the Arabic decimal separator; the data is always Western digits.
describe('typed coordinates', () => {
  it('reads Arabic-Indic digits and the Arabic decimal separator', () => {
    expect(parseLat('٢٤٫٧١٣٦')).toEqual({ value: 24.7136 });
  });
  it('reads Western digits, a comma-free decimal and a leading minus', () => {
    expect(parseLng(' 50.0888 ')).toEqual({ value: 50.0888 });
    expect(parseLat('-12.5')).toEqual({ value: -12.5 });
  });
  it('rounds to 6 decimals, half up, like the server (BR-021)', () => {
    expect(parseLat('26.4207005')).toEqual({ value: 26.420701 });
  });
  it('refuses a latitude over 90 and a longitude over 180', () => {
    expect(parseLat('95')).toEqual({ error: 'msg.latitude_invalid' });
    expect(parseLng('181')).toEqual({ error: 'msg.longitude_invalid' });
  });
  it('refuses text, an empty box is "not typed yet", not an error', () => {
    expect(parseLat('abc')).toEqual({ error: 'msg.latitude_invalid' });
    expect(parseLng('')).toEqual({});
  });
});

describe('shown coordinates', () => {
  it('has 6 decimals and Arabic-Indic digits only in the Arabic interface', () => {
    expect(formatCoordinate(26.4207, 'en')).toBe('26.420700');
    expect(formatCoordinate(26.4207, 'ar')).toBe('٢٦٫٤٢٠٧٠٠');
  });
});

import { startView, DAMMAM_START } from '../src/map/coords';

describe('picker start view (D-079)', () => {
  it('opens on the chosen location at street zoom when one is set', () => {
    expect(startView(26.1, 50.2)).toEqual({ center: [50.2, 26.1], zoom: 17 });
  });
  it('opens on Dammam at city zoom for a new asset, never on a whole-region view', () => {
    const v = startView(null, null);
    expect(v.center).toEqual([DAMMAM_START.lng, DAMMAM_START.lat]);
    expect(v.center[1]).toBeCloseTo(26.42, 2);
    expect(v.center[0]).toBeCloseTo(50.09, 2);
    expect(v.zoom).toBeGreaterThanOrEqual(10);
  });
});
