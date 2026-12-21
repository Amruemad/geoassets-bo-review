import type pg from 'pg';
import { AppError } from '../../core/errors';
import { boundaryLoaded, isInsideKingdom } from '../country/country';

type Db = Pick<pg.Pool, 'query'>;
export interface Point {
  lng: number;
  lat: number;
}

// Step 2 of the check order: inside the Kingdom of Saudi Arabia (R-05). The server decides; the page only mirrors it.
export async function checkPlace(db: Db, target: Point): Promise<void> {
  if (!(await boundaryLoaded(db))) throw new AppError(503, 'msg.boundaries_unavailable');
  if (!(await isInsideKingdom(db, target.lng, target.lat))) throw new AppError(422, 'msg.outside_saudi', { field: 'location' });
}
