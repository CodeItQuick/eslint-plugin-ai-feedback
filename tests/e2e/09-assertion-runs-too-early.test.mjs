import { describe } from 'node:test';
import { check, fails, passes, spec } from './lint-cli.mjs';

const held = (name, method) => `spec.test.ts:5: ${name} holds a one-time ${method}() read, and expect(${name}) checks it once; use expect.poll or a web-first matcher, which retries`;
const logged = line => `spec.test.ts:${line}: console output inside a test body; assert the value or delete the line`;

const UNAWAITED = 'async assertion with no await, so the test can end before it runs';
const oneTimeRead = method => `expect(await …${method}()) reads the page once; use a web-first matcher, which retries`;

describe('9. An assertion that runs too early', () => {
    describe('an async assertion with no await', () => {
        check('fails on resolves with no await, which settles after the test ends', () => {
            const files = spec`
                it('loads the quiz', () => {
                    expect(load('agile')).resolves.toEqual(agileQuiz);
                });
            `;
            const finding = `spec.test.ts:2: ${UNAWAITED}`;
            const expected = fails(1, { unawaited: [finding] });
            return { files, expected };
        });

        check('fails on rejects with no await', () => {
            const files = spec`
                it('rejects a missing quiz', () => {
                    expect(load('missing')).rejects.toThrow('not found');
                });
            `;
            const finding = `spec.test.ts:2: ${UNAWAITED}`;
            const expected = fails(1, { unawaited: [finding] });
            return { files, expected };
        });

        check('fails on expect.poll with no await', () => {
            const files = spec`
                it('saves the session', () => {
                    save(session);
                    expect.poll(() => store.size).toBe(1);
                });
            `;
            const finding = `spec.test.ts:3: ${UNAWAITED}`;
            const expected = fails(1, { unawaited: [finding] });
            return { files, expected };
        });

        check('fails on a Playwright web-first matcher with no await', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('shows the score', async ({ page }) => {
                    await page.goto('/score');
                    expect(page.getByText('Score')).toBeVisible();
                });
            `;
            const finding = `spec.test.ts:5: ${UNAWAITED}`;
            const expected = fails(1, { unawaited: [finding] });
            return { files, expected };
        });

        check('fails on a negated web-first matcher with no await', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('hides the spinner', async ({ page }) => {
                    await page.goto('/score');
                    expect(page.getByRole('progressbar')).not.toBeVisible();
                });
            `;
            const finding = `spec.test.ts:5: ${UNAWAITED}`;
            const expected = fails(1, { unawaited: [finding] });
            return { files, expected };
        });

        check('fails on expect.soft with a web-first matcher and no await', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('shows the heading', async ({ page }) => {
                    await page.goto('/score');
                    expect.soft(page.getByRole('heading')).toHaveText('Score');
                });
            `;
            const finding = `spec.test.ts:5: ${UNAWAITED}`;
            const expected = fails(1, { unawaited: [finding] });
            return { files, expected };
        });

        check('passes with await', () => {
            const files = spec`
                it('loads the quiz', async () => {
                    await expect(load('agile')).resolves.toEqual(agileQuiz);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when the test returns the assertion', () => {
            const files = spec`
                it('loads the quiz', () => {
                    return expect(load('agile')).resolves.toEqual(agileQuiz);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when an arrow returns the assertion', () => {
            const files = spec`
                it('loads the quiz', () => expect(load('agile')).resolves.toEqual(agileQuiz));
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes on toBeVisible outside a Playwright file, where it is a sync matcher', () => {
            const files = spec`
                it('shows the score', () => {
                    expect(wrapper.find('.score').element).toBeVisible();
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });
    });

    describe('a one-time read inside an e2e assertion', () => {
        check('fails on isVisible, which checks the page once and never waits', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('shows the score', async ({ page }) => {
                    await page.goto('/score');
                    expect(await page.getByText('Score').isVisible()).toBe(true);
                });
            `;
            const finding = `spec.test.ts:5: ${oneTimeRead('isVisible')}`;
            const expected = fails(1, { unretried: [finding] });
            return { files, expected };
        });

        check('fails on textContent', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('names the page', async ({ page }) => {
                    await page.goto('/score');
                    expect(await page.getByRole('heading').textContent()).toBe('Score');
                });
            `;
            const finding = `spec.test.ts:5: ${oneTimeRead('textContent')}`;
            const expected = fails(1, { unretried: [finding] });
            return { files, expected };
        });

        check('fails on count', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('lists three answers', async ({ page }) => {
                    await page.goto('/review');
                    expect(await page.getByRole('listitem').count()).toBe(3);
                });
            `;
            const finding = `spec.test.ts:5: ${oneTimeRead('count')}`;
            const expected = fails(1, { unretried: [finding] });
            return { files, expected };
        });

        check('passes with a web-first matcher, which retries until it holds', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('shows the score', async ({ page }) => {
                    await page.goto('/score');
                    await expect(page.getByText('Score')).toBeVisible();
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes with toHaveCount in place of count', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('lists three answers', async ({ page }) => {
                    await page.goto('/review');
                    await expect(page.getByRole('listitem')).toHaveCount(3);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes on an awaited read in a unit test, where nothing renders late', () => {
            const files = spec`
                it('counts the stored sessions', async () => {
                    expect(await store.count()).toBe(3);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('fails on evaluate, which the method list did not name', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('shows three steps', async ({ page }) => {
                    await page.goto('/results');
                    expect(await page.evaluate(() => document.querySelectorAll('.step').length)).toBe(3);
                });
            `;
            const finding = `spec.test.ts:5: ${oneTimeRead('evaluate')}`;
            const expected = fails(1, { unretried: [finding] });
            return { files, expected };
        });

        check('fails on allTextContents', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('lists the answers', async ({ page }) => {
                    await page.goto('/review');
                    expect(await page.getByRole('listitem').allTextContents()).toEqual(['A', 'B']);
                });
            `;
            const finding = `spec.test.ts:5: ${oneTimeRead('allTextContents')}`;
            const expected = fails(1, { unretried: [finding] });
            return { files, expected };
        });

        check('fails on boundingBox', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('sizes the card', async ({ page }) => {
                    await page.goto('/review');
                    expect(await page.getByTestId('card').boundingBox()).toMatchObject({ width: 320 });
                });
            `;
            const finding = `spec.test.ts:5: ${oneTimeRead('boundingBox')}`;
            const expected = fails(1, { unretried: [finding] });
            return { files, expected };
        });
    });

    describe('a one-time read held in a variable', () => {
        check('warns on evaluate held in a variable and asserted later', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('shows three steps', async ({ page }) => {
                    await page.goto('/results');
                    const steps = await page.evaluate(() => document.querySelectorAll('.step').length);
                    expect(steps).toBe(3);
                });
            `;
            const finding = held('steps', 'evaluate');
            const expected = passes(1, { held: [finding] });
            return { files, expected };
        });

        check('warns on textContent held in a variable, when a property of it is asserted', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('names the page', async ({ page }) => {
                    await page.goto('/score');
                    const heading = await page.getByRole('heading').textContent();
                    expect(heading.trim()).toBe('Score');
                });
            `;
            const finding = held('heading', 'textContent');
            const expected = passes(1, { held: [finding] });
            return { files, expected };
        });

        check('passes when the variable is never asserted', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('answers the question', async ({ page }) => {
                    await page.goto('/quiz');
                    const heading = await page.getByRole('heading').textContent();
                    await page.getByRole('button', { name: heading }).click();
                    await expect(page.getByText('Score')).toBeVisible();
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when the read comes after an awaited web-first matcher', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('shows three steps', async ({ page }) => {
                    await page.goto('/results');
                    await expect(page.locator('.step').first()).toBeVisible();
                    const steps = await page.evaluate(() => document.querySelectorAll('.step').length);
                    expect(steps).toBe(3);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when the read is inside expect(async …).toPass(), which retries it', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('changes the question', async ({ page }) => {
                    await page.goto('/quiz');
                    await expect(async () => {
                        const heading = await page.getByRole('heading').textContent();
                        expect(heading).not.toBe('First');
                    }).toPass();
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes outside a Playwright file, where nothing renders late', () => {
            const files = spec`
                it('counts the stored sessions', async () => {
                    const total = await store.count();
                    expect(total).toBe(3);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });
    });

    describe('console output inside a test', () => {
        check('warns on console.log, which computes a probe and checks nothing', () => {
            const files = spec`
                it('gates the motion', () => {
                    const reduced = readMotion();
                    console.log('MOTION ' + reduced);
                    expect(stored()).toBe(true);
                });
            `;
            const finding = logged(3);
            const expected = passes(1, { logged: [finding] });
            return { files, expected };
        });

        check('warns on console.debug and console.info', () => {
            const files = spec`
                it('gates the motion', () => {
                    console.debug(readMotion());
                    console.info(readMotion());
                    expect(stored()).toBe(true);
                });
            `;
            const finding = logged(2);
            const finding2 = logged(3);
            const expected = passes(1, { logged: [finding, finding2] });
            return { files, expected };
        });

        check('passes on console.log in a helper outside any test', () => {
            const files = spec`
                const trace = text => console.log(text);

                it('gates the motion', () => {
                    expect(stored()).toBe(true);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });
    });

    describe('Playwright matchers that retry until a callback or a response holds', () => {
        check('fails on toPass with no await, which never waits for the callback', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('changes the question', async ({ page }) => {
                    await page.goto('/quiz');
                    expect(async () => {
                        expect(await page.getByRole('heading').textContent()).not.toBe('First');
                    }).toPass();
                });
            `;
            const finding = `spec.test.ts:5: ${UNAWAITED}`;
            const finding2 = `spec.test.ts:6: ${oneTimeRead('textContent')}`;
            const expected = fails(1, { unawaited: [finding], unretried: [finding2] });
            return { files, expected };
        });

        check('fails on toBeOK with no await', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('serves the health check', async ({ request }) => {
                    const response = await request.get('/health');
                    expect(response).toBeOK();
                });
            `;
            const finding = `spec.test.ts:5: ${UNAWAITED}`;
            const expected = fails(1, { unawaited: [finding] });
            return { files, expected };
        });

        check('passes on toPass and toBeOK with await', () => {
            const files = spec`
                import { test, expect } from '@playwright/test';

                test('serves the health check', async ({ page, request }) => {
                    await expect(await request.get('/health')).toBeOK();
                    await expect(async () => {
                        await expect(page.getByRole('heading')).toHaveText('Quiz');
                    }).toPass();
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });
    });
});
