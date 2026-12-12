import { fixture, runRule } from './support/rule-tester.js';

const STUBS = 'import { stubScore, resetScore, freezeClock } from "./support/stubs.js"; ';

/**
 * Fakes that no after-hook restores, from real specs, each with a fix. Where the history holds the fix, `after` is that fix.
 * The trivia-dota-2 Statistics case imports tests/fixtures/no-unrestored-fake/frontend/support/fetch-stubs.js, so it sets `file`.
 * The rule gives the `errors` message IDs for each `before`, and none for the `after`.
 */
const cases = [
    {
        source: 'trivia-dota-2@e0abd191^:frontend/test/auth-session.test.ts:105',
        errors: ['leak'],
        before: `afterEach(() => setAuth0Hook(null));

describe('startQuiz — carrying the account to the server', () => {
  it('sends no Authorization header when nobody is logged in', async () => {
    const { startQuiz } = await import('../src/start-quiz');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ gameInstanceMade: true, sessionId: 's-1' }),
    }));

    await startQuiz('http://host', 'security');

    expect(vi.mocked(fetch)).toHaveBeenCalledWith(expect.stringContaining('/api/'));
  });
});`,
        after: `afterEach(() => {
  setAuth0Hook(null);
  vi.unstubAllGlobals();
});

describe('startQuiz — carrying the account to the server', () => {
  it('sends no Authorization header when nobody is logged in', async () => {
    const { startQuiz } = await import('../src/start-quiz');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ gameInstanceMade: true, sessionId: 's-1' }),
    }));

    await startQuiz('http://host', 'security');

    expect(vi.mocked(fetch)).toHaveBeenCalledWith(expect.stringContaining('/api/'));
  });
});`,
    },
    {
        source: 'trivia-dota-2@e0abd191^:frontend/test/features/gameplay/GamePlay.test.ts:74',
        errors: ['leak'],
        before: `// Set up fetch to return ask → answer → end-turn responses in sequence
const mockFetchSequence = (...responses) => {
  let call = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(() => {
      const response = responses[call] ?? responses[responses.length - 1];
      call++;
      return Promise.resolve({ ok: true, json: () => Promise.resolve(response) });
    }),
  );
};

describe('GamePlay – askQuestion called on mount', () => {
  beforeEach(() => {
    mockFetchSequence(makeAskResponse());
  });
});`,
        after: `afterEach(() => vi.unstubAllGlobals());

// Set up fetch to return ask → answer → end-turn responses in sequence
const mockFetchSequence = (...responses) => {
  let call = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(() => {
      const response = responses[call] ?? responses[responses.length - 1];
      call++;
      return Promise.resolve({ ok: true, json: () => Promise.resolve(response) });
    }),
  );
};

describe('GamePlay – askQuestion called on mount', () => {
  beforeEach(() => {
    mockFetchSequence(makeAskResponse());
  });
});`,
    },
    {
        source: 'trivia-dota-2@e0abd191^:frontend/test/features/game-over/Statistics.test.ts:65',
        file: 'no-unrestored-fake/frontend/features/game-over/Statistics.test.js',
        errors: ['helperLeak', 'helperLeak'],
        before: `import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mockFetchJson } from '../../support/fetch-stubs';

const mountStatsAndFlush = async (options = {}, data) => {
  const stats = data ?? (options.questionerType === 'mbti' ? makeMBTIStats() : makeDevStats());
  mockFetchJson(stats);
  return mountAndFlush(Statistics, statisticsProps(options));
};

describe('Statistics – fetchStatistics URL', () => {
  beforeEach(() => {
    mockFetchJson(makeDevStats());
  });
});`,
        after: `import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mockFetchJson } from '../../support/fetch-stubs';

afterEach(() => vi.unstubAllGlobals());

const mountStatsAndFlush = async (options = {}, data) => {
  const stats = data ?? (options.questionerType === 'mbti' ? makeMBTIStats() : makeDevStats());
  mockFetchJson(stats);
  return mountAndFlush(Statistics, statisticsProps(options));
};

describe('Statistics – fetchStatistics URL', () => {
  beforeEach(() => {
    mockFetchJson(makeDevStats());
  });
});`,
    },
    {
        source: 'trivia-dota-2@4c5a53aa:frontend/test/features/lobby/newly-released.test.ts:104',
        errors: ['leak'],
        before: `it('stays a first visit when storage refuses to remember', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('storage disabled');
  });

  recordVisit();

  expect(lastVisit()).toBeNull();
  vi.restoreAllMocks();
});`,
        after: `afterEach(() => vi.restoreAllMocks());

it('stays a first visit when storage refuses to remember', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('storage disabled');
  });

  recordVisit();

  expect(lastVisit()).toBeNull();
});`,
    },
    {
        source: 'trivia-dota-2@686aff4d:frontend/test/features/lobby/GameLobby.test.ts:388',
        errors: ['leak'],
        before: `describe('GameLobby – gameCreated NOT emitted when backend fails', () => {
  it('does not emit gameCreated when the backend returns no sessionId', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ gameInstanceMade: true, sessionId: null }),
      }),
    );
    const wrapper = mountLobby();
    await clickQuiz(wrapper, 'developer');
    await flushPromises();
    expect(wrapper.emitted('gameCreated')).toBeFalsy();
  });
});`,
        after: `afterEach(() => vi.unstubAllGlobals());

describe('GameLobby – gameCreated NOT emitted when backend fails', () => {
  it('does not emit gameCreated when the backend returns no sessionId', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ gameInstanceMade: true, sessionId: null }),
      }),
    );
    const wrapper = mountLobby();
    await clickQuiz(wrapper, 'developer');
    await flushPromises();
    expect(wrapper.emitted('gameCreated')).toBeFalsy();
  });
});`,
    },
    {
        source: 'https://github.com/microsoft/BotFramework-WebChat/blob/c65a54e72202bf08d2971f0270b76ed409842f13/packages/directlinespeech/src/createAdapters.spec.js#L16',
        errors: ['leak'],
        before: `let consoleWarn;

// Not cleared between tests: the warning is once per module load.
beforeAll(() => {
  // eslint-disable-next-line no-empty-function
  consoleWarn = jest.spyOn(console, 'warn').mockImplementation(() => {});
});

beforeEach(() => jest.useFakeTimers());

afterEach(() => jest.useRealTimers());`,
        after: `let consoleWarn;

// Not cleared between tests: the warning is once per module load.
beforeAll(() => {
  // eslint-disable-next-line no-empty-function
  consoleWarn = jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterAll(() => consoleWarn.mockRestore());

beforeEach(() => jest.useFakeTimers());

afterEach(() => jest.useRealTimers());`,
    },
    {
        source: 'https://github.com/usebruno/bruno/blob/9c3f52428c13840a996833c8c8a6b633a3d79b2c/packages/bruno-app/src/utils/codemirror/autocomplete.spec.js#L2218',
        errors: ['leak', 'leak'],
        before: `it('shows the full name on hover only when the label is cut off', () => {
  const name = 'someVariableName';
  const label = renderHint(name).querySelector('[data-testid="autocomplete-variable-name"]');
  const scrollWidth = jest.spyOn(label, 'scrollWidth', 'get');
  const clientWidth = jest.spyOn(label, 'clientWidth', 'get');

  scrollWidth.mockReturnValue(300);
  clientWidth.mockReturnValue(200);
  label.dispatchEvent(new MouseEvent('mouseenter'));
  expect(label.title).toBe(name);
});`,
        after: `afterEach(() => jest.restoreAllMocks());

it('shows the full name on hover only when the label is cut off', () => {
  const name = 'someVariableName';
  const label = renderHint(name).querySelector('[data-testid="autocomplete-variable-name"]');
  const scrollWidth = jest.spyOn(label, 'scrollWidth', 'get');
  const clientWidth = jest.spyOn(label, 'clientWidth', 'get');

  scrollWidth.mockReturnValue(300);
  clientWidth.mockReturnValue(200);
  label.dispatchEvent(new MouseEvent('mouseenter'));
  expect(label.title).toBe(name);
});`,
    },
    {
        source: 'https://github.com/nineaiyu/xadmin-client/blob/d65805634d8e1c62d48b85fdbe4df07db90fe969/src/utils/websocket.spec.ts#L57',
        errors: ['leak'],
        before: `import { describe, expect, it, vi } from "vitest";

vi.stubGlobal("WebSocket", FakeWebSocket);

import { WS, setReconnectTokenProvider } from "./websocket";`,
        after: `import { afterAll, describe, expect, it, vi } from "vitest";

vi.stubGlobal("WebSocket", FakeWebSocket);
afterAll(() => vi.unstubAllGlobals());

import { WS, setReconnectTokenProvider } from "./websocket";`,
    },
    {
        source: 'https://github.com/ng-bootstrap/ng-bootstrap/blob/2a45c97082c66c955ac9c4865cf66d8d4dfd27fc/src/tooltip/tooltip.spec.ts#L655',
        errors: ['leak'],
        before: `it('should stay open if the tooltip is hovered before the closeDelay times out', async () => {
	vi.useFakeTimers();
	const fixture = createTestComponent(
		\`<div ngbTooltip="Great tip!" triggers="hover" [closeDelay]="200" style="margin-top: 110px;"></div>\`,
	);
	const directive = fixture.debugElement.query(By.directive(NgbTooltip));

	triggerEvent(directive, 'mouseleave');
	vi.advanceTimersByTime(100);
	triggerEvent(getWindow(fixture.nativeElement), 'mouseenter');
	vi.advanceTimersByTime(300);
	expect(getWindow(fixture.nativeElement)).toBeTruthy();
	vi.useRealTimers();
});`,
        after: `afterEach(() => vi.useRealTimers());

it('should stay open if the tooltip is hovered before the closeDelay times out', async () => {
	vi.useFakeTimers();
	const fixture = createTestComponent(
		\`<div ngbTooltip="Great tip!" triggers="hover" [closeDelay]="200" style="margin-top: 110px;"></div>\`,
	);
	const directive = fixture.debugElement.query(By.directive(NgbTooltip));

	triggerEvent(directive, 'mouseleave');
	vi.advanceTimersByTime(100);
	triggerEvent(getWindow(fixture.nativeElement), 'mouseenter');
	vi.advanceTimersByTime(300);
	expect(getWindow(fixture.nativeElement)).toBeTruthy();
});`,
    },
    {
        source: 'https://github.com/alphagov/govuk-prototype-kit/blob/38b097a472bb1602388ab21351f613366edf83b3/lib/plugins/plugin-validator.spec.js#L25',
        errors: ['leak', 'leak'],
        before: `beforeEach(() => {
  const exitCodeSetterSpy = jest.spyOn(process, 'exitCode', 'set').mockImplementation(() => {})
  jest.spyOn(console, 'error').mockImplementation((message, ...args) => {
    if (args.length > 0) {
      testScope.errLogs.push({ message, args })
    } else if (message !== undefined) {
      testScope.errLogs.push(message)
    }
  })
})

afterEach(() => {
  jest.clearAllMocks()
  process.exitCode = testScope.originalExitCode
})`,
        after: `beforeEach(() => {
  const exitCodeSetterSpy = jest.spyOn(process, 'exitCode', 'set').mockImplementation(() => {})
  jest.spyOn(console, 'error').mockImplementation((message, ...args) => {
    if (args.length > 0) {
      testScope.errLogs.push({ message, args })
    } else if (message !== undefined) {
      testScope.errLogs.push(message)
    }
  })
})

afterEach(() => {
  jest.restoreAllMocks()
  process.exitCode = testScope.originalExitCode
})`,
    },
];

runRule('writing-tests/no-unrestored-fake', {
    valid: [
        'beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });',
        'it("x", () => { const s = vi.spyOn(a, "b"); }); afterAll(() => { vi.restoreAllMocks(); });',
        'const original = Math.random; it("x", () => { Math.random = () => 0; }); afterEach(() => { Math.random = original; });',
        ...cases.map(({ source, file, after }) => ({ name: `after: ${source}`, code: after, ...(file && { filename: fixture(file) }) })),
    ],
    invalid: [
        { code: 'it("x", () => { vi.useFakeTimers(); expect(1).toBe(1); vi.useRealTimers(); });', errors: [{ messageId: 'leak' }] },
        { code: 'it("x", () => { sinon.stub(a, "b"); });', errors: 1 },
        { code: 'it("x", () => { vi.stubEnv("A", "1"); }); afterEach(() => { vi.restoreAllMocks(); });', errors: 1 },
        ...cases.map(({ source, file, errors, before }) => ({
            name: `before: ${source}`,
            code: before,
            errors: errors.map(messageId => ({ messageId })),
            ...(file && { filename: fixture(file) }),
        })),
    ],
});

runRule('writing-tests/no-unrestored-fake', {
    valid: [
        { code: STUBS + 'it("x", () => { stubScore(1); }); afterEach(resetScore);', filename: fixture('spec.test.js') },
        { code: STUBS + 'it("x", () => { stubScore(1); }); afterEach(() => { resetScore(); });', filename: fixture('spec.test.js') },
        { code: STUBS + 'it("x", () => { freezeClock(); });', filename: fixture('spec.test.js') },
    ],
    invalid: [
        {
            code: STUBS + 'it("x", () => { stubScore(1); });',
            filename: fixture('spec.test.js'),
            errors: [{ messageId: 'helperLeak', data: { helper: 'stubScore', from: './support/stubs.js', what: 'vi.stubGlobal()', needs: 'unstubAllGlobals()' } }],
        },
        {
            code: 'it("x", async () => { const { stubScore: stub } = await import("./support/stubs.js"); stub(1); });',
            filename: fixture('spec.test.js'),
            errors: 1,
        },
    ],
});
