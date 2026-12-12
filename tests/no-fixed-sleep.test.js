import { runRule } from './support/rule-tester.js';

/**
 * Fixed waits inside test bodies, from real code. Each `after` waits for the condition instead.
 * The trivia-dota-2 `after` code is the fix from the commit after the `before`.
 */
const cases = [
    {
        source: 'trivia-dota-2@83fbef27^:e2e/accessibility.spec.ts:47',
        errors: ['sleep'],
        before: `test('a failed end-turn does not raise a banner the player cannot act on', async ({ page }) => {
            await page.route('**/api/end-turn**', route => route.abort());

            await startBranch(page, branchId);
            await firstOption(page).click();
            await page.waitForTimeout(600);

            await expect(page.getByText('Failed to advance turn')).toHaveCount(0);
            await expect(firstOption(page)).toBeVisible();
        });`,
        after: `test('a failed end-turn does not raise a banner the player cannot act on', async ({ page }) => {
            await page.route('**/api/end-turn**', route => route.abort());

            await startBranch(page, branchId);
            const endTurnFailed = page.waitForEvent('requestfailed', request => request.url().includes('/api/end-turn'));
            await firstOption(page).click();
            await endTurnFailed;

            await expect(firstOption(page)).toBeVisible();
            await expect(page.getByText('Failed to advance turn')).toHaveCount(0);
        });`,
    },
    {
        source: 'trivia-dota-2@83fbef27^:e2e/accessibility.spec.ts:83',
        errors: ['sleep'],
        before: `test('Escape closes it and focus returns to the trigger', async ({ page }) => {
            await openHistory(page);

            await page.keyboard.press('Escape');
            await page.waitForTimeout(300);

            await expect(page.locator('#question-history-modal')).toHaveCount(0);
            await expect(page.getByRole('button', { name: 'Review your answers' })).toBeFocused();
        });`,
        after: `test('Escape closes it and focus returns to the trigger', async ({ page }) => {
            await openHistory(page);

            await page.keyboard.press('Escape');

            await expect(page.locator('#question-history-modal')).toHaveCount(0);
            await expect(page.getByRole('button', { name: 'Review your answers' })).toBeFocused();
        });`,
    },
    {
        source: 'trivia-dota-2@83fbef27^:e2e/accessibility.spec.ts:140',
        errors: ['sleep'],
        before: `test('the modal heading does not outrank the page h1', async ({ page }) => {
            await startBranch(page, branchId);
            await playToGameOver(page, quiz);
            const h1 = await page.locator('h1').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
            await page.getByRole('button', { name: 'Review your answers' }).click();
            await page.waitForTimeout(400);
            const h2 = await page.locator('#question-history-modal h2').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
            expect(h2).toBeLessThan(h1);
        });`,
        after: `test('the modal heading does not outrank the page h1', async ({ page }) => {
            await startBranch(page, branchId);
            await playToGameOver(page, quiz);
            const fontSizeOf = (selector) =>
                page.locator(selector).evaluate(el => parseFloat(getComputedStyle(el).fontSize));
            const h1 = await fontSizeOf('h1');
            await page.getByRole('button', { name: 'Review your answers' }).click();

            await expect.poll(() => fontSizeOf('#question-history-modal h2')).toBeLessThan(h1);
        });`,
    },
    {
        source: 'trivia-dota-2@872655a7^:e2e/double-click.spec.ts:70',
        errors: ['sleep'],
        before: `test('the answer buttons are disabled while an answer is in flight', async ({ page }) => {
            await startBranch(page, branchId);

            await page.route('**/api/answer-question**', async route => {
                await new Promise(resolve => setTimeout(resolve, 1_500));
                await route.continue();
            });

            const option = firstOption(page);
            await option.click({ noWaitAfter: true });

            await expect(option).toBeDisabled();
        });`,
        after: `test('the answer buttons are disabled while an answer is in flight', async ({ page }) => {
            await startBranch(page, branchId);

            let releaseAnswer = () => {};
            const answerHeld = new Promise(resolve => { releaseAnswer = resolve; });
            await page.route('**/api/answer-question**', async route => {
                await answerHeld;
                await route.continue();
            });

            const option = firstOption(page);
            await option.click({ noWaitAfter: true });

            await expect(option).toBeDisabled();
            releaseAnswer();
        });`,
    },
    // In the cacheing-strategies cases, the background refresh calls the fetch at once.
    // So a count needs no wait, and a new value needs a wait for the fetch's promise.
    {
        source: 'cacheing-strategies/test/cache/refreshAheadCache.test.js:64',
        errors: ['sleep'],
        before: `test('triggers a background refresh when near expiry', async () => {
            let time = 0;
            const mockFib = jest.fn().mockResolvedValue(55);
            const cache = makeCache(mockFib, { ttlMs: 1000, refreshThreshold: 0.75, now: () => time });

            await cache.get(10);  // miss
            time = 750;           // within refresh threshold

            await cache.get(10);  // hit — triggers background refresh

            await new Promise(resolve => setTimeout(resolve, 50)); // let background refresh complete

            expect(mockFib).toHaveBeenCalledTimes(2);
        });`,
        after: `test('triggers a background refresh when near expiry', async () => {
            let time = 0;
            const mockFib = jest.fn().mockResolvedValue(55);
            const cache = makeCache(mockFib, { ttlMs: 1000, refreshThreshold: 0.75, now: () => time });

            await cache.get(10);  // miss
            time = 750;           // within refresh threshold

            await cache.get(10);  // hit — triggers background refresh

            expect(mockFib).toHaveBeenCalledTimes(2);
        });`,
    },
    {
        source: 'cacheing-strategies/test/cache/refreshAheadCache.test.js:79',
        errors: ['sleep'],
        before: `test('does not trigger a background refresh before the threshold', async () => {
            let time = 0;
            const mockFib = jest.fn().mockResolvedValue(55);
            const cache = makeCache(mockFib, { ttlMs: 1000, refreshThreshold: 0.75, now: () => time });

            await cache.get(10);  // miss
            time = 749;           // just under threshold

            await cache.get(10);  // hit — no background refresh

            await new Promise(resolve => setTimeout(resolve, 50));

            expect(mockFib).toHaveBeenCalledTimes(1);
        });`,
        after: `test('does not trigger a background refresh before the threshold', async () => {
            let time = 0;
            const mockFib = jest.fn().mockResolvedValue(55);
            const cache = makeCache(mockFib, { ttlMs: 1000, refreshThreshold: 0.75, now: () => time });

            await cache.get(10);  // miss
            time = 749;           // just under threshold

            await cache.get(10);  // hit — no background refresh

            expect(mockFib).toHaveBeenCalledTimes(1);
        });`,
    },
    {
        source: 'cacheing-strategies/test/cache/refreshAheadCache.test.js:96',
        errors: ['sleep'],
        before: `test('only triggers one background refresh at a time per key', async () => {
            let time = 0;
            const mockFib = jest.fn().mockResolvedValue(55);
            const cache = makeCache(mockFib, { ttlMs: 1000, refreshThreshold: 0.75, now: () => time });

            await cache.get(10);  // miss
            time = 750;           // within refresh threshold

            await cache.get(10);  // triggers background refresh
            await cache.get(10);  // refresh already in flight — does not trigger another
            await cache.get(10);

            await new Promise(resolve => setTimeout(resolve, 50));

            expect(mockFib).toHaveBeenCalledTimes(2); // 1 miss + 1 background refresh
        });`,
        after: `test('only triggers one background refresh at a time per key', async () => {
            let time = 0;
            const mockFib = jest.fn().mockResolvedValue(55);
            const cache = makeCache(mockFib, { ttlMs: 1000, refreshThreshold: 0.75, now: () => time });

            await cache.get(10);  // miss
            time = 750;           // within refresh threshold

            await cache.get(10);  // triggers background refresh
            await cache.get(10);  // refresh already in flight — does not trigger another
            await cache.get(10);

            expect(mockFib).toHaveBeenCalledTimes(2); // 1 miss + 1 background refresh
        });`,
    },
    {
        source: 'cacheing-strategies/test/cache/refreshAheadCache.test.js:126',
        errors: ['sleep'],
        before: `test('background refresh updates the cache with the new value', async () => {
            let time = 0;
            const mockFib = jest.fn()
              .mockResolvedValueOnce(55)
              .mockResolvedValueOnce(99);
            const cache = makeCache(mockFib, { ttlMs: 1000, refreshThreshold: 0.75, now: () => time });

            await cache.get(10);  // miss — stores 55
            time = 750;

            await cache.get(10);  // returns 55, triggers background refresh → stores 99

            await new Promise(resolve => setTimeout(resolve, 50));

            time = 0; // reset time so entry is not expired
            const result = await cache.get(10);
            expect(result).toBe(99);
        });`,
        after: `test('background refresh updates the cache with the new value', async () => {
            let time = 0;
            const mockFib = jest.fn()
              .mockResolvedValueOnce(55)
              .mockResolvedValueOnce(99);
            const cache = makeCache(mockFib, { ttlMs: 1000, refreshThreshold: 0.75, now: () => time });

            await cache.get(10);  // miss — stores 55
            time = 750;

            await cache.get(10);  // returns 55, triggers background refresh → stores 99

            await mockFib.mock.results[1].value;

            time = 0; // reset time so entry is not expired
            const result = await cache.get(10);
            expect(result).toBe(99);
        });`,
    },
    {
        source: 'cacheing-strategies/test/sportsScore.test.js:91',
        errors: ['sleep'],
        before: `test('background refresh fires when near expiry so the next caller gets a fresh score', async () => {
            let time = 0;
            let call = 0;
            const scores = [
              { gameId: 'game-1', home: 1, away: 0, period: 1 },
              { gameId: 'game-1', home: 2, away: 0, period: 2 },
            ];
            const getScore = jest.fn(() => Promise.resolve(scores[call++]));
            const cache = makeCache(getScore, { ttlMs: 1000, refreshThreshold: 0.75, now: () => time });

            await cache.get('game-1');   // fetch 1 — home: 1
            time = 800;                  // within refresh threshold

            await cache.get('game-1');   // serves home: 1, triggers background refresh
            await new Promise(resolve => setTimeout(resolve, 50)); // let background refresh settle

            time = 0;                    // reset so entry is not expired
            const score = await cache.get('game-1');

            expect(score.home).toBe(2);  // background refresh has updated the score
            expect(getScore).toHaveBeenCalledTimes(2);
        });`,
        after: `test('background refresh fires when near expiry so the next caller gets a fresh score', async () => {
            let time = 0;
            let call = 0;
            const scores = [
              { gameId: 'game-1', home: 1, away: 0, period: 1 },
              { gameId: 'game-1', home: 2, away: 0, period: 2 },
            ];
            const getScore = jest.fn(() => Promise.resolve(scores[call++]));
            const cache = makeCache(getScore, { ttlMs: 1000, refreshThreshold: 0.75, now: () => time });

            await cache.get('game-1');   // fetch 1 — home: 1
            time = 800;                  // within refresh threshold

            await cache.get('game-1');   // serves home: 1, triggers background refresh
            await getScore.mock.results[1].value;

            time = 0;                    // reset so entry is not expired
            const score = await cache.get('game-1');

            expect(score.home).toBe(2);  // background refresh has updated the score
            expect(getScore).toHaveBeenCalledTimes(2);
        });`,
    },
    {
        source: 'cacheing-strategies/test/sportsScore.test.js:118',
        errors: ['sleep'],
        before: `test('a goal scored during the TTL window is invisible until the next refresh', async () => {
            let time = 0;
            let call = 0;
            const scores = [
              { gameId: 'game-1', home: 0, away: 0, period: 1 },
              { gameId: 'game-1', home: 1, away: 0, period: 1 }, // goal scored on refresh
            ];
            const getScore = jest.fn(() => Promise.resolve(scores[call++]));
            const cache = makeCache(getScore, { ttlMs: 1000, refreshThreshold: 0.75, now: () => time });

            await cache.get('game-1');  // fetch 1 — 0:0

            time = 500;  // goal scored at this point in real life — but TTL has not expired
            const mid = await cache.get('game-1');
            expect(mid.home).toBe(0);   // still shows 0:0 — goal is invisible until refresh

            time = 800;  // threshold crossed — refresh triggers in background
            await cache.get('game-1');
            await new Promise(resolve => setTimeout(resolve, 50));

            time = 0;
            const updated = await cache.get('game-1');
            expect(updated.home).toBe(1);  // now the goal is visible
        });`,
        after: `test('a goal scored during the TTL window is invisible until the next refresh', async () => {
            let time = 0;
            let call = 0;
            const scores = [
              { gameId: 'game-1', home: 0, away: 0, period: 1 },
              { gameId: 'game-1', home: 1, away: 0, period: 1 }, // goal scored on refresh
            ];
            const getScore = jest.fn(() => Promise.resolve(scores[call++]));
            const cache = makeCache(getScore, { ttlMs: 1000, refreshThreshold: 0.75, now: () => time });

            await cache.get('game-1');  // fetch 1 — 0:0

            time = 500;  // goal scored at this point in real life — but TTL has not expired
            const mid = await cache.get('game-1');
            expect(mid.home).toBe(0);   // still shows 0:0 — goal is invisible until refresh

            time = 800;  // threshold crossed — refresh triggers in background
            await cache.get('game-1');
            await getScore.mock.results[1].value;

            time = 0;
            const updated = await cache.get('game-1');
            expect(updated.home).toBe(1);  // now the goal is visible
        });`,
    },
];

runRule('writing-tests/no-fixed-sleep', {
    valid: [
        'vi.useFakeTimers(); setTimeout(f, 10);',
        'await expect(page.getByText("x")).toBeVisible();',
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
    ],
    invalid: [
        { code: 'it("x", async () => { await page.waitForTimeout(500); });', errors: 1 },
        { code: 'it("x", async () => { await new Promise(r => setTimeout(r, 10)); });', errors: 1 },
        ...cases.map(({ source, errors, before }) => ({ name: `before: ${source}`, code: before, errors: errors.map(messageId => ({ messageId })) })),
    ],
});
