import { runRule } from './support/rule-tester.js';

/**
 * Reassigned lets from real test files, each with a fix.
 * The rule reports each `before` with `errors`, in order, and does not report the `after`.
 */
const cases = [
    {
        // Type annotations stripped.
        source: 'trivia-dota-2/e2e/double-click.spec.ts:49',
        errors: ['reassigned'],
        before: `test('the answer buttons are disabled while an answer is in flight', async ({ page }) => {
            let releaseAnswer = () => {};
            const answerHeld = new Promise(resolve => { releaseAnswer = resolve; });
            await page.route('**/api/answer-question**', async route => {
                await answerHeld;
                await route.continue();
            });

            await option.click({ noWaitAfter: true });
            await expect(option).toBeDisabled();
            releaseAnswer();
        });`,
        after: `test('the answer buttons are disabled while an answer is in flight', async ({ page }) => {
            const { promise: answerHeld, resolve: releaseAnswer } = Promise.withResolvers();
            await page.route('**/api/answer-question**', async route => {
                await answerHeld;
                await route.continue();
            });

            await option.click({ noWaitAfter: true });
            await expect(option).toBeDisabled();
            releaseAnswer();
        });`,
    },
    {
        source: 'cacheing-strategies/test/stockPrice.test.js:31',
        errors: ['reassigned', 'reassigned'],
        before: `test('returns the same price on repeated calls within the TTL window', async () => {
            let time = 0;
            let callCount = 0;
            const prices = [101.50, 99.00];
            const getPrice = jest.fn(() => Promise.resolve({ ticker: 'AAPL', price: prices[callCount++] }));
            const cache = new TtlCache(getPrice, { ttlMs: 5000, now: () => time });

            const first = await cache.get('AAPL');
            time = 4999; // still within TTL
            const second = await cache.get('AAPL');

            expect(first.price).toBe(second.price);
            expect(getPrice).toHaveBeenCalledTimes(1);
        });`,
        after: `test('returns the same price on repeated calls within the TTL window', async () => {
            const getPrice = jest.fn()
                .mockResolvedValueOnce({ ticker: 'AAPL', price: 101.50 })
                .mockResolvedValueOnce({ ticker: 'AAPL', price: 99.00 });
            const now = jest.fn()
                .mockReturnValueOnce(0)
                .mockReturnValueOnce(4999); // still within TTL
            const cache = new TtlCache(getPrice, { ttlMs: 5000, now });

            const first = await cache.get('AAPL');
            const second = await cache.get('AAPL');

            expect(first.price).toBe(second.price);
            expect(getPrice).toHaveBeenCalledTimes(1);
        });`,
    },
    {
        source: 'cacheing-strategies/test/stockPrice.test.js:7',
        errors: ['reassigned'],
        before: `test('consecutive calls return different prices as the stock moves', async () => {
            let callCount = 0;
            const prices = [101.50, 102.30, 99.80];
            const getPrice = createStockFeed({ random: () => { callCount++; return prices[callCount - 1] / 100; } });

            const first = await getPrice('AAPL');
            const second = await getPrice('AAPL');

            expect(first.price).not.toBe(second.price);
        });`,
        after: `test('consecutive calls return different prices as the stock moves', async () => {
            const prices = [101.50, 102.30, 99.80];
            const random = jest.fn()
                .mockReturnValueOnce(prices[0] / 100)
                .mockReturnValueOnce(prices[1] / 100);
            const getPrice = createStockFeed({ random });

            const first = await getPrice('AAPL');
            const second = await getPrice('AAPL');

            expect(first.price).not.toBe(second.price);
        });`,
    },
    {
        source: 'cacheing-strategies/test/sportsScore.test.js:22',
        errors: ['reassigned'],
        before: `test('score can change between consecutive calls', async () => {
            let call = 0;
            const scores = [
                { gameId: 'game-1', home: 0, away: 0, period: 1 },
                { gameId: 'game-1', home: 1, away: 0, period: 1 },
            ];
            const getScore = jest.fn(() => Promise.resolve(scores[call++]));

            const first = await getScore('game-1');
            const second = await getScore('game-1');

            expect(first.home).toBe(0);
            expect(second.home).toBe(1);
        });`,
        after: `test('score can change between consecutive calls', async () => {
            const getScore = jest.fn()
                .mockResolvedValueOnce({ gameId: 'game-1', home: 0, away: 0, period: 1 })
                .mockResolvedValueOnce({ gameId: 'game-1', home: 1, away: 0, period: 1 });

            const first = await getScore('game-1');
            const second = await getScore('game-1');

            expect(first.home).toBe(0);
            expect(second.home).toBe(1);
        });`,
    },
    {
        source: 'cacheing-strategies/test/cache/refreshAheadCache.test.js:39',
        errors: ['reassigned'],
        before: `test('returns cached value immediately when near expiry rather than waiting', async () => {
            let time = 0;
            const mockFib = jest.fn().mockResolvedValue(55);
            const cache = makeCache(mockFib, { ttlMs: 1000, refreshThreshold: 0.75, now: () => time });

            await cache.get(10);     // miss — fetches and stores
            time = 750;              // 75% of TTL elapsed — within refresh threshold

            const result = await cache.get(10);  // returns stale value immediately

            expect(result).toBe(55);
        });`,
        after: `test('returns cached value immediately when near expiry rather than waiting', async () => {
            const mockFib = jest.fn().mockResolvedValue(55);
            const now = jest.fn()
                .mockReturnValueOnce(0)     // miss — fetches and stores
                .mockReturnValue(750);      // 75% of TTL elapsed — within refresh threshold
            const cache = makeCache(mockFib, { ttlMs: 1000, refreshThreshold: 0.75, now });

            await cache.get(10);
            const result = await cache.get(10);  // returns stale value immediately

            expect(result).toBe(55);
        });`,
    },
    {
        source: 'PokerHandRangeRubyReact/backend/frontend/src/test/MainPage/integration.spec.js:32',
        errors: ['reassigned'],
        before: `test("The reducer when action GET_SCENARIO_SUCCESS should return the new state for the reducer", async () => {
            let sagaTester = null;

            sagaTester = new SagaTester({ initialState, reducers: reducer });

            sagaTester.start(saga);
            sagaTester.dispatch(initGetScenario({ scenario, token: "dummy" }));
            await sagaTester.waitFor(types.GET_SCENARIO_SUCCESS);

            const finalReducerValue = sagaTester.getState();
            expect(finalReducerValue.ranges.length).to.equal(18);
        });`,
        after: `test("The reducer when action GET_SCENARIO_SUCCESS should return the new state for the reducer", async () => {
            const sagaTester = new SagaTester({ initialState, reducers: reducer });

            sagaTester.start(saga);
            sagaTester.dispatch(initGetScenario({ scenario, token: "dummy" }));
            await sagaTester.waitFor(types.GET_SCENARIO_SUCCESS);

            const finalReducerValue = sagaTester.getState();
            expect(finalReducerValue.ranges.length).to.equal(18);
        });`,
    },
    {
        source: 'PokerHandRangeRubyReact/backend/frontend/src/test/MainPage/reducer.spec.js:74',
        errors: ['reassigned'],
        before: `test("The reducer when action SET_DEADCARDS should return the new state for deadcards", () => {
            //Given
            const deadcards = ["Ac", "Td", "5h"];

            //When
            const action = initSetDeadCards(deadcards);

            //Then
            let newState = JSON.parse(JSON.stringify(initialState));

            newState = {
                ...initialState,
                deadcards,
            };

            expect(reducer(undefined, action)).to.deep.equal(newState);
        });`,
        after: `test("The reducer when action SET_DEADCARDS should return the new state for deadcards", () => {
            //Given
            const deadcards = ["Ac", "Td", "5h"];

            //When
            const action = initSetDeadCards(deadcards);

            //Then
            const newState = {
                ...initialState,
                deadcards,
            };

            expect(reducer(undefined, action)).to.deep.equal(newState);
        });`,
    },
    {
        source: 'PatternCraftKata/test/jest/pattern-craft.spec.ts:60',
        errors: ['reassigned', 'reassigned'],
        before: `it('battle knows 1 marine beats 1 zergling', () => {
            let marine = new Marine();
            let zergling = new Zergling();

            [marine, zergling] = Battle([marine, zergling]);

            expect(marine.name).toEqual('marine');
            expect(zergling.name).toEqual('zergling');
        })`,
        after: `it('battle knows 1 marine beats 1 zergling', () => {
            const [marine, zergling] = Battle([new Marine(), new Zergling()]);

            expect(marine.name).toEqual('marine');
            expect(zergling.name).toEqual('zergling');
        })`,
    },
    {
        // The after follows the hill test in the same file, which names each turn.
        source: 'PatternCraftKata/test/jest/pattern-craft.spec.ts:298',
        errors: ['reassigned', 'reassigned'],
        before: `it('captures damage between marine and 1 zerglings after 2 turns', () => {
            let marine = new Marine();
            let zerglingOne = new Zergling();
            [marine, zerglingOne] = Turn(marine, zerglingOne, 'flatland');
            [marine, zerglingOne] = Turn(marine, zerglingOne, 'flatland');
            expect(marine.health).toEqual(1);
            expect(zerglingOne.health).toEqual(0);
        })`,
        after: `it('captures damage between marine and 1 zerglings after 2 turns', () => {
            const [marineTurnOne, zerglingTurnOne] = Turn(new Marine(), new Zergling(), 'flatland');
            const [marineTurnTwo, zerglingTurnTwo] = Turn(marineTurnOne, zerglingTurnOne, 'flatland');
            expect(marineTurnTwo.health).toEqual(1);
            expect(zerglingTurnTwo.health).toEqual(0);
        })`,
    },
    {
        source: 'authentication-js/test/app.test.js:343',
        errors: ['reassigned'],
        before: `test('POST /auth/login rate limit → 429 after 5 attempts', async () => {
            const app = buildApp()
            const headers = { 'content-type': 'application/json' }
            const body = JSON.stringify({ email: 'ratelimit@test.com', password: 'wrongpass' })
            let res
            for (let i = 0; i < 6; i++) {
                res = await app.inject({ method: 'POST', url: '/auth/login', headers, body })
            }
            assert.equal(res.statusCode, 429)
            await app.close()
        })`,
        after: `test('POST /auth/login rate limit → 429 after 5 attempts', async () => {
            const app = buildApp()
            const headers = { 'content-type': 'application/json' }
            const body = JSON.stringify({ email: 'ratelimit@test.com', password: 'wrongpass' })
            for (let i = 0; i < 5; i++) {
                await app.inject({ method: 'POST', url: '/auth/login', headers, body })
            }
            const res = await app.inject({ method: 'POST', url: '/auth/login', headers, body })
            assert.equal(res.statusCode, 429)
            await app.close()
        })`,
    },
];

runRule('writing-tests/no-reassigned-let-in-test', {
    valid: [
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
        'it("x", () => { let a = 1; expect(a).toBe(1); });',
        'let a; beforeEach(() => { a = 1; });',
    ],
    invalid: [
        ...cases.map(({ source, errors, before }) => ({
            name: `before: ${source}`,
            code: before,
            errors: errors.map(messageId => ({ messageId })),
        })),
        { code: 'it("x", () => { let total = 1; total += 2; expect(total).toBe(3); });', errors: [{ messageId: 'reassigned', data: { name: 'total' } }] },
    ],
});
