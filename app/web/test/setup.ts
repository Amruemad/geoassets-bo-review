import { vi } from 'vitest';

// jsdom cannot draw a map, and loading the whole ArcGIS SDK in every test that happens to open /map or the asset form
// would make them slow. The map code is covered by its own tests (pure rules, mocked map components) and by the browser
// smoke test; here the SDK loader simply never finishes.
vi.mock('../src/map/sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/map/sdk')>()),
  loadSdk: () => new Promise(() => undefined),
}));
