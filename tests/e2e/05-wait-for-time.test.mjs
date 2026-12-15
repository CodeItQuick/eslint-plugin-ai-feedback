import { describe } from 'node:test';
import { check, fails, passes, spec } from './lint-cli.mjs';

describe('5. A wait for a time, not for a condition', () => {
    describe('a fixed sleep', () => {
        check('fails on waitForTimeout, which guesses how long a load takes', () => {
            const files = spec`
                test('loads the next question', async ({ page }) => {
                    await page.getByRole('button', { name: 'Answer' }).click();
                    await page.waitForTimeout(600);
                    await expect(page.getByRole('heading')).toHaveText('Question 2');
                });
            `;
            const expected = fails(1, { sleep: ['spec.test.ts:3: waitForTimeout() inside a test body'] });
            return { files, expected };
        });

        check('fails on a promise around setTimeout', () => {
            const files = spec`
                it('saves after a pause', async () => {
                    save(session);
                    await new Promise(resolve => setTimeout(resolve, 1_500));
                    expect(store.size).toBe(1);
                });
            `;
            const expected = fails(1, { sleep: ['spec.test.ts:3: setTimeout() inside a test body'] });
            return { files, expected };
        });

        check('fails on waitForTimeout even when the file fakes the timers', () => {
            const files = spec`
                beforeEach(() => vi.useFakeTimers());
                afterEach(() => vi.useRealTimers());

                test('loads the next question', async ({ page }) => {
                    await page.waitForTimeout(600);
                    await expect(page.getByRole('heading')).toHaveText('Question 2');
                });
            `;
            const expected = fails(1, { sleep: ['spec.test.ts:5: waitForTimeout() inside a test body'] });
            return { files, expected };
        });

        check('passes when a web-first assertion waits for the condition', () => {
            const files = spec`
                test('loads the next question', async ({ page }) => {
                    await page.getByRole('button', { name: 'Answer' }).click();
                    await expect(page.getByRole('heading')).toHaveText('Question 2');
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when expect.poll retries until the condition holds', () => {
            const files = spec`
                it('saves the session', async () => {
                    save(session);
                    await expect.poll(() => store.size).toBe(1);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('warns on waitForTimeout in a helper, which hides the guess one function out', () => {
            const files = spec`
                async function openReview(page) {
                    await page.getByRole('button', { name: 'Review' }).click();
                    await page.waitForTimeout(400);
                }

                test('opens the review', async ({ page }) => {
                    await openReview(page);
                    await expect(page.getByRole('dialog')).toBeVisible();
                });
            `;
            const expected = passes(1, { helperSleep: ['spec.test.ts:3: waitForTimeout() in a test-file helper (helper starts line 1)'] });
            return { files, expected };
        });

        check('warns on setTimeout in a Mocha hook, which delays every test in the block', () => {
            const files = spec`
                beforeEach(function (done) {
                    setTimeout(() => done(), delay);
                });
                it('says hello', function () {
                    assert.equal(helloWorld(), 'Hello World');
                });
            `;
            const expected = passes(1, { helperSleep: ['spec.test.ts:2: setTimeout() in a test-file hook (hook starts line 1)'] });
            return { files, expected };
        });

        check('passes a setTimeout in a hook when the file fakes the timers', () => {
            const files = spec`
                beforeEach(() => vi.useFakeTimers());
                afterEach(() => vi.useRealTimers());
                beforeEach(() => { setTimeout(tick, 100); });
                it('ticks', () => {
                    vi.advanceTimersByTime(100);
                    expect(tick).toHaveBeenCalledTimes(1);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when the helper waits for the condition', () => {
            const files = spec`
                async function openReview(page) {
                    await page.getByRole('button', { name: 'Review' }).click();
                    await expect(page.getByRole('dialog')).toBeVisible();
                }

                test('opens the review', async ({ page }) => {
                    await openReview(page);
                    await expect(page.getByRole('dialog')).toHaveAccessibleName('Your answers');
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes on setTimeout under fake timers, which advance by hand', () => {
            const files = spec`
                beforeEach(() => vi.useFakeTimers());
                afterEach(() => vi.useRealTimers());

                it('saves after a pause', () => {
                    setTimeout(() => save(session), 1_500);
                    vi.advanceTimersByTime(1_500);
                    expect(store.size).toBe(1);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });
    });
});
