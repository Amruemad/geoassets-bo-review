import type pg from 'pg';

type Db = Pick<pg.Pool, 'query'>;

export type HistoryAction = 'create' | 'edit' | 'status' | 'delete' | 'restore' | 'import';

// field -> { old, new }, plus photos_added / photos_removed (arrays of photo file names).
export type Changes = Record<string, unknown>;

// The only way the app writes asset_history. The table is insert-only for the app role (NFR-009):
// no code path updates or deletes a history row. Always call it inside the transaction of the change.
export async function recordHistory(
  db: Db,
  entry: { assetId: number; userId: number; action: HistoryAction; changes?: Changes; nearbyConfirmed?: string[] | null },
): Promise<void> {
  await db.query(
    'INSERT INTO asset_history (asset_id, user_id, action, changes, nearby_confirmed) VALUES ($1, $2, $3, $4, $5)',
    [
      entry.assetId,
      entry.userId,
      entry.action,
      JSON.stringify(entry.changes ?? {}),
      entry.nearbyConfirmed && entry.nearbyConfirmed.length > 0 ? entry.nearbyConfirmed : null,
    ],
  );
}
