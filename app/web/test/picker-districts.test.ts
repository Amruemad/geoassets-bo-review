import { describe, expect, it } from 'vitest';
import { districtWhere } from '../src/map/PickerMap';

// US-041 (FR-047): the asset form map outlines a geofenced Data Entry user's own districts from the BO map service.
describe('districtWhere (US-041)', () => {
  it('builds one clause per district from the municipality and district codes', () => {
    expect(
      districtWhere([
        { id: 1, name_ar: 'العليا', name_en: 'Al Olaya', code: '230', muni_code: '10513' },
        { id: 2, name_ar: 'الملز', name_en: null, code: '190', muni_code: '10506' },
      ]),
    ).toBe('(MUNICIPALITY_NAME = 10513 AND DISTRICT_NAME = 230) OR (MUNICIPALITY_NAME = 10506 AND DISTRICT_NAME = 190)');
  });

  it('uses the district code alone when the district has no municipality code', () => {
    expect(districtWhere([{ id: 1, name_ar: 'أ', name_en: null, code: '7', muni_code: null }])).toBe('(DISTRICT_NAME = 7)');
  });

  it('gives nothing for no districts, and leaves out any code that is not a whole number (no text reaches the query)', () => {
    expect(districtWhere(undefined)).toBeNull();
    expect(districtWhere([])).toBeNull();
    expect(districtWhere([{ id: 1, name_ar: 'أ', name_en: null, code: "1 OR 1=1", muni_code: '5' }])).toBeNull();
    expect(districtWhere([{ id: 1, name_ar: 'أ', name_en: null }])).toBeNull();
  });
});
