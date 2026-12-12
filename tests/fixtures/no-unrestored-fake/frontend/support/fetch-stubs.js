// Fixture for no-unrestored-fake: trivia-dota-2@e0abd191:frontend/test/support/fetch-stubs.ts, with its types removed.
import { vi } from 'vitest';

/**
 * The three answers a component can get from `fetch`, as global stubs. Each one
 * answers every call the test makes, so a spec that needs a different response
 * per call builds its own sequence.
 *
 * Call `vi.unstubAllGlobals()` in `afterEach`, which every spec here does.
 */
export const mockFetchJson = (payload) => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(payload) }),
  );
};
