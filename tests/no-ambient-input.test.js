import { runRule } from './support/rule-tester.js';

/**
 * A real clock or random draw in real test bodies, each with a fix.
 * The rule gives the `errors` message IDs for each `before`, and none for the `after`.
 */
const cases = [
    {
        source: 'trivia-dota-2@d6773596:server/tests/session-store.test.js:49',
        errors: ['clock'],
        before: `describe('default TTL', () => {
            const EIGHT_HOURS = 28_800_000;

            it('keeps a session that is not yet eight hours old', () => {
                const s = new SessionStore({ cleanupInterval: 99_999_999 });
                s.create('nearly', 'developer');
                s.get('nearly').createdAt = Date.now() - (EIGHT_HOURS - 60_000);
                s.cleanup();
                expect(s.get('nearly')).toBeDefined();
            });
        });`,
        after: `beforeEach(() => vi.useFakeTimers());
        afterEach(() => {
            vi.useRealTimers();
            vi.unstubAllEnvs();
        });

        describe('default TTL', () => {
            const EIGHT_HOURS = 28_800_000;

            // With no ttl, the store reads SESSION_TTL_MS. Unset, the default holds.
            beforeEach(() => vi.stubEnv('SESSION_TTL_MS', undefined));

            it('keeps a session that is not yet eight hours old', () => {
                const s = new SessionStore({ cleanupInterval: 99_999_999 });
                s.create('nearly', 'developer');
                vi.advanceTimersByTime(EIGHT_HOURS - 60_000);
                s.cleanup();
                expect(s.get('nearly')).toBeDefined();
            });
        });`,
    },
    {
        source: 'trivia-dota-2@651f7cb7:server/tests/session-store.test.js:91',
        errors: ['clock'],
        before: `it('logs the number of removed and remaining sessions', () => {
            const mockLogger = { info: vi.fn() };
            const s = new SessionStore({ ttl: 1000, cleanupInterval: 99_999_999, logger: mockLogger });
            s.create('old', 'developer');
            s.create('fresh', 'developer');
            s.get('old').createdAt = Date.now() - 1001;
            s.cleanup();
            expect(mockLogger.info).toHaveBeenCalledWith(
                '[session-cleanup] removed 1 expired sessions, 1 remaining'
            );
        });`,
        after: `beforeEach(() => vi.useFakeTimers());
        afterEach(() => vi.useRealTimers());

        it('logs the number of removed and remaining sessions', () => {
            const mockLogger = { info: vi.fn() };
            const s = new SessionStore({ ttl: 1000, cleanupInterval: 99_999_999, logger: mockLogger });
            s.create('old', 'developer');
            vi.advanceTimersByTime(1001);
            s.create('fresh', 'developer');
            s.cleanup();
            expect(mockLogger.info).toHaveBeenCalledWith(
                '[session-cleanup] removed 1 expired sessions, 1 remaining'
            );
        });`,
    },
    {
        source: 'trivia-dota-2@37c2a602:server/tests/drafted-topics.test.js:135',
        errors: ['clock'],
        before: `it('counts what the player can still be asked, not what the bank holds', async () => {
            const player = \`tag-counts-\${Date.now()}\`;
            const before = await offered(as(player));

            await sit(player);
            const after = await offered(as(player));

            const total = (body) => body.tags.reduce((sum, topic) => sum + topic.questions, 0);
            expect(total(after)).toBeLessThan(total(before));
        });`,
        after: `it('counts what the player can still be asked, not what the bank holds', async () => {
            const player = 'tag-counts';
            const before = await offered(as(player));

            await sit(player);
            const after = await offered(as(player));

            const total = (body) => body.tags.reduce((sum, topic) => sum + topic.questions, 0);
            expect(total(after)).toBeLessThan(total(before));
        });`,
    },
    {
        source: 'trivia-dota-2@cccea55c:domain/tests/mbti-questioner.test.ts:10',
        errors: ['random'],
        before: `it('should distribute questions equally across all dimensions', () => {
            const questioner = new MBTIQuestioner();

            // Ask 40 questions (5 from each of the 8 categories)
            for (let i = 0; i < 40; i++) {
                questioner.displayQuestionAndAnswers(Math.floor(Math.random() * 24));
            }

            const distribution = questioner.getQuestionDistribution();

            expect(distribution.E).toBe(5);
        });`,
        after: `afterEach(() => vi.restoreAllMocks());

        it('should distribute questions equally across all dimensions', () => {
            vi.spyOn(Math, 'random').mockReturnValue(0);
            const questioner = new MBTIQuestioner();

            // Ask 40 questions (5 from each of the 8 categories)
            for (let i = 0; i < 40; i++) {
                questioner.displayQuestionAndAnswers(Math.floor(Math.random() * 24));
            }

            const distribution = questioner.getQuestionDistribution();

            expect(distribution.E).toBe(5);
        });`,
    },
    {
        source: 'authentication-js/test/app.test.js:414',
        errors: ['clock'],
        before: `test('GET /admin/users as admin → 200 with users array', async () => {
          const app = buildApp()
          const bcrypt = require('bcrypt')
          const passwordHash = await bcrypt.hash('password1', 12)
          await prisma.user.create({
            data: { email: 'admin@test.com', passwordHash, role: 'admin', emailVerifiedAt: new Date() },
          })
          const res = await app.inject({ method: 'GET', url: '/admin/users', headers: { authorization: \`Bearer \${accessToken}\` } })
          assert.equal(res.statusCode, 200)
        })`,
        after: `test('GET /admin/users as admin → 200 with users array', async () => {
          const app = buildApp()
          const bcrypt = require('bcrypt')
          const passwordHash = await bcrypt.hash('password1', 12)
          await prisma.user.create({
            data: { email: 'admin@test.com', passwordHash, role: 'admin', emailVerifiedAt: new Date('2026-01-01T00:00:00Z') },
          })
          const res = await app.inject({ method: 'GET', url: '/admin/users', headers: { authorization: \`Bearer \${accessToken}\` } })
          assert.equal(res.statusCode, 200)
        })`,
    },
    {
        source: 'cacheing-strategies/test/fibonacci.test.js:29',
        errors: ['clock', 'clock'],
        before: `test('each call takes at least 100ms (simulated delay)', async () => {
            const start = Date.now();
            await fib(10);
            const elapsed = Date.now() - start;
            expect(elapsed).toBeGreaterThanOrEqual(100);
        });`,
        after: `beforeEach(() => jest.useFakeTimers());
        afterEach(() => jest.useRealTimers());

        test('each call takes at least 100ms (simulated delay)', async () => {
            const start = Date.now();
            const result = fib(10);
            await jest.advanceTimersByTimeAsync(100);
            await result;
            const elapsed = Date.now() - start;
            expect(elapsed).toBe(100);
        });`,
    },
    {
        source: 'cacheing-strategies/test/cache/refreshAheadCache.test.js:46',
        errors: ['clock', 'clock'],
        before: `test('returns cached value immediately when near expiry rather than waiting', async () => {
            let time = 0;
            const mockFib = jest.fn().mockResolvedValue(55);
            const cache = makeCache(mockFib, { ttlMs: 1000, refreshThreshold: 0.75, now: () => time });

            await cache.get(10);     // miss — fetches and stores
            time = 750;              // 75% of TTL elapsed — within refresh threshold

            const start = Date.now();
            const result = await cache.get(10);  // returns stale value immediately
            const elapsed = Date.now() - start;

            expect(result).toBe(55);
            expect(elapsed).toBeLessThan(10);  // did not wait for background refresh
        });`,
        after: `beforeEach(() => jest.useFakeTimers());
        afterEach(() => jest.useRealTimers());

        test('returns cached value immediately when near expiry rather than waiting', async () => {
            let time = 0;
            const mockFib = jest.fn().mockResolvedValue(55);
            const cache = makeCache(mockFib, { ttlMs: 1000, refreshThreshold: 0.75, now: () => time });

            await cache.get(10);     // miss — fetches and stores
            time = 750;              // 75% of TTL elapsed — within refresh threshold

            const start = Date.now();
            const result = await cache.get(10);  // returns stale value immediately
            const elapsed = Date.now() - start;

            expect(result).toBe(55);
            expect(elapsed).toBe(0);  // did not wait for background refresh
        });`,
    },
    {
        source: 'cacheing-strategies/test/sportsScore.test.js:150',
        errors: ['clock', 'clock'],
        before: `test('compare with TTL: a TTL cache makes the caller after expiry wait; refresh-ahead does not', async () => {
            const getScore = createGameFeed({ delay: 50 });
            const cache = makeCache(getScore, { ttlMs: 1000, refreshThreshold: 0.75 });

            await cache.get('game-1');  // cold fetch — slow

            const start = Date.now();
            await cache.get('game-1');
            await cache.get('game-1');
            await cache.get('game-1');
            const elapsed = Date.now() - start;

            expect(elapsed).toBeLessThan(20);
        });`,
        after: `beforeEach(() => jest.useFakeTimers());
        afterEach(() => jest.useRealTimers());

        test('compare with TTL: a TTL cache makes the caller after expiry wait; refresh-ahead does not', async () => {
            const getScore = createGameFeed({ delay: 50 });
            const cache = makeCache(getScore, { ttlMs: 1000, refreshThreshold: 0.75 });

            const cold = cache.get('game-1');  // cold fetch — slow
            await jest.advanceTimersByTimeAsync(50);
            await cold;

            const start = Date.now();
            await cache.get('game-1');
            await cache.get('game-1');
            await cache.get('game-1');
            const elapsed = Date.now() - start;

            expect(elapsed).toBe(0);
        });`,
    },
    {
        source: 'cacheing-strategies/test/stockPrice.test.js:20',
        errors: ['clock', 'clock'],
        before: `test('each call hits the feed and incurs latency', async () => {
            const getPrice = createStockFeed();

            const start = Date.now();
            await getPrice('AAPL');
            await getPrice('AAPL');
            const elapsed = Date.now() - start;

            expect(elapsed).toBeGreaterThanOrEqual(90);
        });`,
        after: `beforeEach(() => jest.useFakeTimers());
        afterEach(() => jest.useRealTimers());

        test('each call hits the feed and incurs latency', async () => {
            const getPrice = createStockFeed();

            const start = Date.now();
            const first = getPrice('AAPL');
            await jest.runAllTimersAsync();
            await first;
            const second = getPrice('AAPL');
            await jest.runAllTimersAsync();
            await second;
            const elapsed = Date.now() - start;

            expect(elapsed).toBeGreaterThanOrEqual(90);
        });`,
    },
    {
        source: 'cacheing-strategies/test/wifiDevice.test.js:106',
        errors: ['clock', 'clock'],
        before: `test('every status request incurs full device latency after disconnect', async () => {
            const { device, cache } = makeDeviceAndCache();

            device.manualOverride({ on: true }); // warm cache
            device.disconnectWifi();             // clears cache

            const start = Date.now();
            await cache.get('device-1');
            await cache.get('device-1');
            const elapsed = Date.now() - start;

            expect(elapsed).toBeGreaterThanOrEqual(90);
        });`,
        after: `beforeEach(() => jest.useFakeTimers({ now: 0 }));
        afterEach(() => jest.useRealTimers());

        test('every status request incurs full device latency after disconnect', async () => {
            const { device, cache } = makeDeviceAndCache();

            device.manualOverride({ on: true }); // warm cache
            device.disconnectWifi();             // clears cache

            const first = cache.get('device-1');
            await jest.runAllTimersAsync();
            await first;
            const second = cache.get('device-1');
            await jest.runAllTimersAsync();
            await second;

            expect(Date.now()).toBeGreaterThanOrEqual(90);
        });`,
    },
];

runRule('writing-tests/no-ambient-input', {
    valid: [
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
        'vi.useFakeTimers(); it("x", () => { expect(Date.now()).toBe(0); });',
        'it("x", () => { expect(new Date("2020-01-01")).toBe(d); });',
        'vi.spyOn(Math, "random"); it("x", () => { expect(Math.random()).toBe(0.5); });',
    ],
    invalid: [
        ...cases.map(({ source, errors, before }) => ({
            name: `before: ${source}`,
            code: before,
            errors: errors.map(messageId => ({ messageId })),
        })),
        { code: 'it("x", () => { expect(Date.now()).toBe(0); });', errors: [{ messageId: 'clock' }] },
        { code: 'it("x", () => { expect(Math.random()).toBe(0); });', errors: [{ messageId: 'random' }] },
    ],
});
