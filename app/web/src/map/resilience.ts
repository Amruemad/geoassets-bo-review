// Retry and lazy-load rules for the map's outside resources (the Esri base map).
// Kept free of the ArcGIS SDK so the rules are unit-tested. DEF-001.

export const RETRY_DELAY_MS = 2000;

/** Runs `load`; on a failure waits `delayMs` and tries once more. Never throws: true when a try worked. */
export async function loadWithRetry(load: () => Promise<unknown>, delayMs = RETRY_DELAY_MS): Promise<boolean> {
  try {
    await load();
    return true;
  } catch {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  try {
    await load();
    return true;
  } catch {
    return false;
  }
}

/** The Esri log line "Failed to load basemap". The map handles that failure itself (retry, then a notice). */
export function isBasemapLoadLog(module: string, args: unknown[]): boolean {
  return module === 'esri.Basemap' && args.some((a) => typeof a === 'string' && a.startsWith('Failed to load basemap'));
}
