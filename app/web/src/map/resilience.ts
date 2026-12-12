// Retry and lazy-load rules for the map's outside resources (the Esri base map and the BO's boundary service).
// Kept free of the ArcGIS SDK so the rules are unit-tested. DEF-001, DEF-002, OBS-03 (Q-075).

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

interface LoaderDeps<L> {
  /** A new, not yet loaded layer. A failed layer is never reused, so every try gets a fresh one. */
  create: (key: string) => L;
  load: (layer: L) => Promise<unknown>;
  /** Puts a layer that loaded on the map. */
  attach: (key: string, layer: L) => void;
  onUnavailable: (unavailable: boolean) => void;
  retryDelayMs?: number;
}

/**
 * Boundary layers are created, and fetched from the service, only when a switch is first turned on (OBS-03).
 * A failed load is retried once after about 2 s; if it fails again the layer is "unavailable" until the user
 * switches it on again, which tries once more (DEF-002).
 */
export function createBoundaryLoader<L>(deps: LoaderDeps<L>) {
  const status = new Map<string, 'loading' | 'loaded' | 'failed'>();
  let disposed = false;

  const report = () => {
    if (!disposed) deps.onUnavailable([...status.values()].includes('failed'));
  };

  async function ensure(key: string): Promise<void> {
    if (disposed || status.get(key) === 'loading' || status.get(key) === 'loaded') return;
    status.set(key, 'loading');
    let loaded: L | null = null;
    const ok = await loadWithRetry(() => {
      const layer = deps.create(key);
      return deps.load(layer).then(() => {
        loaded = layer;
      });
    }, deps.retryDelayMs);
    if (disposed) return;
    if (ok && loaded) {
      status.set(key, 'loaded');
      deps.attach(key, loaded);
    } else {
      status.set(key, 'failed');
    }
    report();
  }

  return {
    ensure,
    /** The switch was turned off: a failed layer is forgotten, so the notice goes away. */
    release(key: string) {
      if (status.get(key) === 'failed') {
        status.delete(key);
        report();
      }
    },
    dispose() {
      disposed = true;
    },
  };
}
