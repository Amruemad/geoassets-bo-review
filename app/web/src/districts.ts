import type { Lang } from './i18n';

// A district of the signed-in user, as GET /api/auth/me lists it for a geofenced Data Entry user.
export interface UserDistrict {
  id: number;
  name_ar: string;
  name_en: string | null;
  /** Codes in the BO map service (US-041): the asset form map outlines these districts. */
  code?: string;
  muni_code?: string | null;
}

// "Al Olaya, Al Malaz" or "العليا، الملز". District names come from the map service; when the English name
// is missing the Arabic one is shown (D-064).
export function districtNames(districts: readonly UserDistrict[] | undefined, lang: Lang): string {
  const names = (districts ?? []).map((d) => (lang === 'en' ? (d.name_en || d.name_ar) : d.name_ar));
  return names.join(lang === 'en' ? ', ' : '، ');
}
