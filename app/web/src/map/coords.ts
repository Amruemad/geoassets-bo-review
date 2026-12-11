import { normalizeDigits } from '@geoassets/shared';
import { toDisplayDigits } from '../format';
import type { Lang } from '../i18n';

// Typed coordinates (US-010, D-025, BR-021). Names are lat and lng, never x and y: GeoJSON and the API take (lng, lat).
export interface Parsed {
  value?: number;
  error?: 'msg.latitude_invalid' | 'msg.longitude_invalid';
}

// Rounds a decimal string to 6 places, half up, without floating point: the same rule as the server.
function round6(s: string): number {
  const m = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(s)!;
  const frac = (m[3] ?? '').padEnd(7, '0');
  let digits = BigInt(m[2]! + frac.slice(0, 6));
  if (frac[6]! >= '5') digits += 1n;
  const padded = digits.toString().padStart(7, '0');
  return Number(`${m[1]}${padded.slice(0, -6)}.${padded.slice(-6)}`);
}

function parse(raw: string, limit: number, error: NonNullable<Parsed['error']>): Parsed {
  const s = normalizeDigits(raw).trim();
  if (s === '') return {};
  if (!/^[+-]?\d+(\.\d+)?$/.test(s) || Math.abs(Number(s)) > limit) return { error };
  return { value: round6(s) };
}

export const parseLat = (raw: string): Parsed => parse(raw, 90, 'msg.latitude_invalid');
export const parseLng = (raw: string): Parsed => parse(raw, 180, 'msg.longitude_invalid');

// Shown with 6 decimals; Arabic-Indic digits and the Arabic separator only in the Arabic interface.
export const formatCoordinate = (value: number, lang: Lang): string => toDisplayDigits(value.toFixed(6), lang);

/** Where a new asset's picker starts when the device position is not known: Dammam, at city zoom (the Eastern Province). */
export const DAMMAM_START = { lat: 26.42, lng: 50.09, zoom: 11 } as const;

/** The picker's first view: the chosen point at street zoom, otherwise Dammam. Centre is [lng, lat]. */
export function startView(lat: number | null, lng: number | null): { center: [number, number]; zoom: number } {
  if (lat !== null && lng !== null) return { center: [lng, lat], zoom: 17 };
  return { center: [DAMMAM_START.lng, DAMMAM_START.lat], zoom: DAMMAM_START.zoom };
}
