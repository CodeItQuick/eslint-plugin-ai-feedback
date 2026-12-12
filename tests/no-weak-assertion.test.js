import { runRule } from './support/rule-tester.js';

/**
 * Weak assertions from real test files, each with a fix.
 * The rule reports each `before` with `errors`, in order, and does not report the `after`.
 */
const cases = [
    {
        source: 'JavascriptKata/test/folder_2/test_kata_3.spec.ts:35',
        errors: ['weak'],
        before: `it('should verify Zergling closeUnits is initialized as empty array', () => {
            const zergling = new Zergling();
            assert.isArray(zergling.closeUnits);
            assert.lengthOf(zergling.closeUnits, 0);
        });`,
        after: `it('should verify Zergling closeUnits is initialized as empty array', () => {
            const zergling = new Zergling();
            assert.deepEqual(zergling.closeUnits, []);
        });`,
    },
    {
        source: 'cacheing-strategies/test/cache/cacheAside.test.js:40',
        errors: ['collapsed'],
        before: `test('has() returns true for a stored key', () => {
            const cache = new CacheAside();

            cache.set(10, 55);

            expect(cache.has(10)).toBe(true);
        });`,
        after: `test('get() returns a stored value', () => {
            const cache = new CacheAside();

            cache.set(10, 55);

            expect(cache.get(10)).toBe(55);
        });`,
    },
    {
        source: 'cacheing-strategies/test/cache/randomCache.test.js:83',
        errors: ['collapsed', 'collapsed', 'collapsed', 'collapsed'],
        before: `test('evicts the entry at the index chosen by the random function', async () => {
            const mockFib = jest.fn((n) => Promise.resolve(n));
            const alwaysFirst = () => 0; // always picks index 0
            const cache = new RandomCache(mockFib, { capacity: 3, random: alwaysFirst });

            await cache.get(1);
            await cache.get(2);
            await cache.get(3);
            await cache.get(4); // evicts key at index 0 (key 1)

            expect(cache.cache.has(1)).toBe(false);
            expect(cache.cache.has(2)).toBe(true);
            expect(cache.cache.has(3)).toBe(true);
            expect(cache.cache.has(4)).toBe(true);
        });`,
        after: `test('evicts the entry at the index chosen by the random function', async () => {
            const mockFib = jest.fn((n) => Promise.resolve(n));
            const alwaysFirst = () => 0; // always picks index 0
            const cache = new RandomCache(mockFib, { capacity: 3, random: alwaysFirst });

            await cache.get(1);
            await cache.get(2);
            await cache.get(3);
            await cache.get(4); // evicts key at index 0 (key 1)

            expect([...cache.cache.keys()]).toEqual([2, 3, 4]);
        });`,
    },
    {
        source: 'cacheing-strategies/test/cache/writeThroughCache.test.js:69',
        errors: ['collapsed', 'collapsed'],
        before: `test('writes to cache and backing store simultaneously on a miss', async () => {
            const backingStore = makeBackingStore();
            const cache = new WriteThroughCache(fib, backingStore);

            await cache.get(10);

            expect(cache.cache.has(10)).toBe(true);
            expect(backingStore.has(10)).toBe(true);
        });`,
        after: `test('writes to cache and backing store simultaneously on a miss', async () => {
            const backingStore = makeBackingStore();
            const cache = new WriteThroughCache(fib, backingStore);

            await cache.get(10);

            expect(cache.cache.get(10)).toBe(55);
            expect(backingStore.get(10)).toBe(55);
        });`,
    },
    {
        source: 'cacheing-strategies/test/iotDevice.test.js:131',
        errors: ['weak'],
        before: `test('TTL window defines how stale the server can be after a manual change', async () => {
            let time = 0;
            const device = createIotDevice('device-1');
            const cache = makeCache(device, { ttlMs: 1000, now: () => time });

            await cache.get('device-1');  // fetch 1
            device.manualOverride({ on: true });

            time = 1000;
            await cache.get('device-1'); // fetch 2 — TTL expired, picks up manual change

            time = 2000;
            await cache.get('device-1'); // fetch 3 — TTL expired again

            // with TTL=1000ms over 2000ms, device was polled 3 times — not on every request
            const deviceCallCount = cache.cache.size; // sanity — cache is populated
            expect(deviceCallCount).toBeGreaterThan(0);
        });`,
        after: `test('TTL window defines how stale the server can be after a manual change', async () => {
            let time = 0;
            const device = createIotDevice('device-1');
            const cache = makeCache(device, { ttlMs: 1000, now: () => time });

            await cache.get('device-1');  // fetch 1
            device.manualOverride({ on: true });

            time = 1000;
            await cache.get('device-1'); // fetch 2 — TTL expired, picks up manual change

            time = 2000;
            await cache.get('device-1'); // fetch 3 — TTL expired again

            expect(cache.cache.size).toBe(1);
        });`,
    },
    {
        // The fix is the next test in trivia-ai-characterization-tests/javascript-ai-solution/test/game.spec.js.
        source: 'trivia/javascript/game.spec.js:9',
        errors: ['weak'],
        before: `it("should access game", function() {
            expect(Game).toBeDefined();
        });`,
        after: `it("a new game has no players", function() {
            var game = new Game();
            expect(game.howManyPlayers()).toBe(0);
        });`,
    },
    {
        source: 'PatternCraftKata/test/jest/pattern-craft.spec.ts:17',
        errors: ['weak'],
        before: `it(\`marine should defeat zerg when one marine fight one zergling\`, () => {
            const { heroes: marineAfterBattle, enemies: zerglingAfterBattle } = PatternCraft([new Marine(), new Zergling()]);

            expect(marineAfterBattle[0].health).toEqual(1);
            expect(zerglingAfterBattle[0].health).toBeLessThanOrEqual(0);
        })`,
        after: `it(\`marine should defeat zerg when one marine fight one zergling\`, () => {
            const { heroes: marineAfterBattle, enemies: zerglingAfterBattle } = PatternCraft([new Marine(), new Zergling()]);

            expect(marineAfterBattle[0].health).toEqual(1);
            expect(zerglingAfterBattle[0].health).toEqual(0);
        })`,
    },
    {
        source: 'authentication-js/test/app.test.js:51',
        errors: ['weak', 'weak'],
        before: `test('POST /auth/register → 201 with user', async () => {
            const res = await app.inject({
                method: 'POST',
                url: '/auth/register',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ email: 'register@test.com', password: 'password1' }),
            })
            assert.equal(res.statusCode, 201)
            const body = res.json()
            assert.ok(body.id)
            assert.equal(body.email, 'register@test.com')
            assert.ok(body.verifyToken)
        })`,
        after: String.raw`test('POST /auth/register → 201 with user', async () => {
            const res = await app.inject({
                method: 'POST',
                url: '/auth/register',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ email: 'register@test.com', password: 'password1' }),
            })
            assert.equal(res.statusCode, 201)
            const body = res.json()
            assert.match(body.id, /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/)
            assert.equal(body.email, 'register@test.com')
            assert.match(body.verifyToken, /^[\w-]+\.[\w-]+\.[\w-]+$/)
        })`,
    },
    {
        source: 'authentication-js/test/app.test.js:66',
        errors: ['collapsed'],
        before: `test('POST /auth/register missing fields → 400 with errors array', async () => {
            const res = await app.inject({
                method: 'POST',
                url: '/auth/register',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ email: 'nopass@test.com' }),
            })
            assert.equal(res.statusCode, 400)
            assert.ok(Array.isArray(res.json().errors))
        })`,
        after: `test('POST /auth/register missing fields → 400 with errors array', async () => {
            const res = await app.inject({
                method: 'POST',
                url: '/auth/register',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ email: 'nopass@test.com' }),
            })
            assert.equal(res.statusCode, 400)
            assert.deepEqual(res.json().errors.map(({ field }) => field), ['password'])
        })`,
    },
    {
        source: 'authentication-js/test/app.test.js:454',
        errors: ['weak'],
        before: `test('POST /api-keys → 201 with key, GET /me with ApiKey scheme → 200', async () => {
            assert.equal(createRes.statusCode, 201)
            const { id, key } = createRes.json()
            assert.ok(key)
            const meRes = await app.inject({ method: 'GET', url: '/me', headers: { authorization: \`ApiKey \${key}\` } })
            assert.equal(meRes.statusCode, 200)
        })`,
        after: `test('POST /api-keys → 201 with key, GET /me with ApiKey scheme → 200', async () => {
            assert.equal(createRes.statusCode, 201)
            const { id, key } = createRes.json()
            assert.match(key, /^[\\da-f]{8}-[\\da-f]{4}-[\\da-f]{4}-[\\da-f]{4}-[\\da-f]{12}$/)
            const meRes = await app.inject({ method: 'GET', url: '/me', headers: { authorization: \`ApiKey \${key}\` } })
            assert.equal(meRes.statusCode, 200)
        })`,
    },
];

runRule('writing-tests/no-weak-assertion', {
    valid: [
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
        'it("x", () => { expect(a).toBe(3); });',
        'it("x", () => { expect(a.length).toBeGreaterThan(2); });',
    ],
    invalid: [
        ...cases.map(({ source, errors, before }) => ({
            name: `before: ${source}`,
            code: before,
            errors: errors.map(messageId => ({ messageId })),
        })),
        { code: 'it("x", () => { expect(a).toBeDefined(); });', errors: [{ messageId: 'weak', data: { what: 'toBeDefined' } }] },
        { code: 'it("x", () => { expect(a).not.toBeNull(); });', errors: 1 },
        { code: 'it("x", () => { expect(a.length).toBeGreaterThan(0); });', errors: 1 },
        { code: 'it("x", () => { expect(typeof a).toBe("string"); });', errors: 1 },
        { code: 'it("x", () => { expect(a).to.be.ok; });', errors: 1 },
        { code: 'it("x", () => { assert.isArray(a); });', errors: 1 },
        { code: 'it("x", () => { expect(xs.every(x => x > 0)).toBe(true); });', errors: [{ messageId: 'collapsed', data: { what: 'x.every(…)' } }] },
    ],
});
