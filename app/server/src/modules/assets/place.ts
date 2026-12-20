import type pg from 'pg';
import { AppError } from '../../core/errors';
import { isInsideProvince } from '../boundaries/checks';

type Db = Pick<pg.Pool, 'query'>;
export interface Point {
  lng: number;
  lat: number;
}

// Step 2 of the check order (D-032): inside the Eastern Province. There is no geofence.
// Used by the form API now and by the CSV import later, so both apply the same rules (BR-015).
export async function checkPlace(db: Db, target: Point): Promise<void> {
  if (!(await isInsideProvince(db, target.lng, target.lat))) throw new AppError(422, 'msg.outside_province', { field: 'location' });
}
