import { PW, runRule } from './support/rule-tester.js';

/**
 * One-time reads held in a variable and then asserted, from real Playwright specs, each with a fix that retries.
 * Type annotations are stripped. The trivia-dota-2 commits named in `source` made each fix, under QUIZ-499 and QUIZ-509.
 */
const cases = [
    {
        source: 'trivia-dota-2@83fbef27^:e2e/accessibility.spec.ts:66',
        errors: ['held'],
        before: `${PW}test('it opens modally, moves focus in and names itself', async ({ page }) => {
            await openHistory(page);

            const state = await page.evaluate(() => {
                const d = document.querySelector('#question-history-overlay');
                return {
                    open: d.open,
                    isTopLayer: d.matches(':modal'),
                    labelledBy: d.getAttribute('aria-labelledby'),
                    focusInside: d.contains(document.activeElement),
                };
            });
            expect(state).toMatchObject({ open: true, isTopLayer: true, labelledBy: 'question-history-title' });
            expect(state.focusInside).toBe(true);
        });`,
        after: `${PW}test('it opens modally, moves focus in and names itself', async ({ page }) => {
            await openHistory(page);

            const dialogState = () => page.locator('#question-history-overlay').evaluate((d) => ({
                open: d.open,
                isTopLayer: d.matches(':modal'),
                labelledBy: d.getAttribute('aria-labelledby'),
                focusInside: d.contains(document.activeElement),
            }));
            await expect.poll(dialogState).toEqual({
                open: true, isTopLayer: true, labelledBy: 'question-history-title', focusInside: true,
            });
        });`,
    },
    {
        source: 'trivia-dota-2@83fbef27^:e2e/accessibility.spec.ts:102',
        errors: ['held', 'held'],
        before: `${PW}test('landmark, skip link and nav semantics', async ({ page }) => {
            await page.goto('/?track=backend-developer');
            const probe = await page.evaluate(() => ({
                mains: document.querySelectorAll('main').length,
                navIsButton: document.querySelector('nav [aria-current], nav button')?.tagName,
                navLinks: document.querySelectorAll('nav a').length,
            }));
            expect(probe).toMatchObject({ mains: 1, navIsButton: 'BUTTON', navLinks: 0 });

            await page.keyboard.press('Tab');
            const first = await page.evaluate(() => document.activeElement?.textContent?.trim());
            expect(first).toBe('Skip to content');
        });`,
        after: `${PW}test('landmark, skip link and nav semantics', async ({ page }) => {
            await page.goto('/?track=backend-developer');
            const landmarks = () => page.evaluate(() => ({
                mains: document.querySelectorAll('main').length,
                navIsButton: document.querySelector('nav [aria-current], nav button')?.tagName,
                navLinks: document.querySelectorAll('nav a').length,
            }));
            await expect.poll(landmarks).toEqual({ mains: 1, navIsButton: 'BUTTON', navLinks: 0 });

            await page.keyboard.press('Tab');
            await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
        });`,
    },
    {
        source: 'trivia-dota-2@83fbef27^:e2e/accessibility.spec.ts:141',
        errors: ['held'],
        before: `${PW}test('the modal heading does not outrank the page h1', async ({ page }) => {
            await startBranch(page, branchId);
            await playToGameOver(page, quiz);
            const h1 = await page.locator('h1').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
            await page.getByRole('button', { name: 'Review your answers' }).click();
            await page.waitForTimeout(400);
            const h2 = await page.locator('#question-history-modal h2').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
            expect(h2).toBeLessThan(h1);
        });`,
        after: `${PW}test('the modal heading does not outrank the page h1', async ({ page }) => {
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
        source: 'trivia-dota-2@cede45e5^:e2e/motion.spec.ts:19',
        errors: ['held'],
        before: `${PW}test('the question block crossfades on change, and the leaving one is not clickable', async ({ page }) => {
            await startBranch(page, branchId);
            const first = await page.getByRole('heading', { level: 3 }).textContent();

            await firstOption(page).click();

            // Catch the leaving block mid-transition.
            const leaving = await page.evaluate(() => {
                const el = document.querySelector('.question-leave-active');
                if (!el) return null;
                const s = getComputedStyle(el);
                return { pointerEvents: s.pointerEvents, duration: s.transitionDuration };
            });
            if (leaving) expect(leaving.pointerEvents).toBe('none');

            await expect.poll(async () => page.getByRole('heading', { level: 3 }).textContent())
                .not.toBe(first);
        });`,
        after: `${PW}test('the question block crossfades on change, and the leaving one is not clickable', async ({ page }) => {
            await startBranch(page, branchId);
            const first = await questionHeading(page).textContent();
            const leavingPointerEvents = await watchLeavingQuestion(page);

            await firstOption(page).click();

            await expect.poll(leavingPointerEvents).toBe('none');
            await expect(questionHeading(page)).not.toHaveText(first);
        });`,
    },
    {
        source: 'trivia-dota-2@cede45e5^:e2e/motion.spec.ts:75',
        errors: ['held', 'held'],
        before: `${PW}test('the results screen enters in three staged chunks', async ({ page }) => {
            await startBranch(page, branchId);
            await playToGameOver(page, quiz);

            const steps = await page.evaluate(() =>
                [...document.querySelectorAll('.enter-step')].map(el => {
                    const s = getComputedStyle(el);
                    return { name: s.animationName, duration: s.animationDuration, delay: s.animationDelay };
                }));

            expect(steps).toHaveLength(3);
            expect(steps.map(s => s.delay)).toEqual(['0s', '0.08s', '0.16s']);
            steps.forEach(s => expect(s.animationName ?? s.duration).toBeTruthy());

            // Opt-in, so reduced motion gets no animation rather than a delayed snap.
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await page.reload();
            await startBranch(page, branchId);
            await playToGameOver(page, quiz);
            const reduced = await page.evaluate(() =>
                getComputedStyle(document.querySelector('.enter-step')).animationName);
            expect(reduced).toBe('none');
        });`,
        after: `${PW}test('the results screen enters in three staged chunks', async ({ page }) => {
            await startBranch(page, branchId);
            await playToGameOver(page, quiz);

            const enterSteps = () => page.locator('.enter-step').evaluateAll(steps => steps.map(step => {
                const style = getComputedStyle(step);
                return { name: style.animationName, delay: style.animationDelay };
            }));
            // Vue scopes the keyframes, so the name carries a suffix. GameOver.vue.
            const entering = expect.stringMatching(/^game-over-enter/);
            await expect.poll(enterSteps).toEqual(['0s', '0.08s', '0.16s'].map(delay => ({ name: entering, delay })));

            // Opt-in, so reduced motion gets no animation rather than a delayed snap.
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await page.reload();
            await startBranch(page, branchId);
            await playToGameOver(page, quiz);
            await expect.poll(enterSteps).toEqual(Array(3).fill({ name: 'none', delay: '0s' }));
        });`,
    },
    {
        source: 'trivia-dota-2@7543cd2f^:e2e/motion.spec.ts:55',
        errors: ['held'],
        before: `${PW}test('the answer options scale on press, and not under reduced motion', async ({ page }) => {
            await startBranch(page, branchId);
            const option = firstOption(page);
            const rule = await option.evaluate(el => {
                const props = getComputedStyle(el).transitionProperty;
                return { props, scale: getComputedStyle(el).scale };
            });
            expect(rule.props).toContain('scale');
        });`,
        after: `${PW}test('the answer options scale on press, and not under reduced motion', async ({ page }) => {
            await startBranch(page, branchId);
            const option = firstOption(page);
            // ButtonGroup.vue gives each option motion-safe:active:scale-[0.97].
            const scaleOfOption = () => option.evaluate(el => getComputedStyle(el).scale);

            // Release off the option, so the press does not answer the question.
            await option.hover();
            await page.mouse.down();
            await expect.poll(scaleOfOption).toBe('0.97');
            await page.mouse.move(0, 0);
            await page.mouse.up();
        });`,
    },
    {
        source: 'https://github.com/AIObjectives/tttc-light-js/blob/e4378b18d0e2219c909702b732a4a8ed7517c837/next-client/playwright/report.spec.ts#L32',
        errors: ['held'],
        before: `${PW}test("Report loads and show topic titles", async ({ page }) => {
            // Check if the topic title is correct
            const topicTitles = await page
                .locator('[data-testid="topic-title"]')
                .allTextContents();

            expect(topicTitles).toEqual(expectedTitles);
        });`,
        after: `${PW}test("Report loads and show topic titles", async ({ page }) => {
            // Check if the topic title is correct
            await expect(page.locator('[data-testid="topic-title"]')).toHaveText(expectedTitles);
        });`,
    },
    {
        source: 'https://github.com/AIObjectives/tttc-light-js/blob/e4378b18d0e2219c909702b732a4a8ed7517c837/next-client/playwright/outline.spec.ts#L62',
        errors: ['held'],
        before: `${PW}test("Hovering over an outline item changes its color", async ({ page }) => {
            // Get the color that that text is initially
            const initialColor = await outlineText.evaluate((el) => {
                return window.getComputedStyle(el).color;
            });

            // Hover over the outline
            await outlineItem.hover();

            // Get new color
            const newColor = await outlineText.evaluate((el) => {
                return window.getComputedStyle(el).color;
            });

            // Check to make sure that the color changed
            expect(newColor).not.toBe(initialColor);
        });`,
        after: `${PW}test("Hovering over an outline item changes its color", async ({ page }) => {
            // Get the color that that text is initially
            const initialColor = await outlineText.evaluate((el) => {
                return window.getComputedStyle(el).color;
            });

            // Hover over the outline
            await outlineItem.hover();

            // Check to make sure that the color changed
            await expect(outlineText).not.toHaveCSS('color', initialColor);
        });`,
    },
    {
        source: 'https://github.com/johnnyshankman/hihat/blob/44c08c28157d572fae9e1367a9eb47d6d2b8fb2e/e2e/app-launch.spec.ts#L19',
        errors: ['held'],
        before: `${PW}test('launches and displays the default main UI components', async () => {
            const { app, page } = await TestHelpers.launchApp();

            // 1. Check for sidebar/drawer
            const drawer = await page.locator('.MuiDrawer-root').isVisible();
            expect(drawer).toBe(true);
        });`,
        after: `${PW}test('launches and displays the default main UI components', async () => {
            const { app, page } = await TestHelpers.launchApp();

            // 1. Check for sidebar/drawer
            await expect(page.locator('.MuiDrawer-root')).toBeVisible();
        });`,
    },
    {
        source: 'https://github.com/Azure/LogicAppsUX/blob/4f966a35cc7d9040cc165dcf1d56c045ed4a1cff/e2e/designer/tabFocus.spec.ts#L180',
        errors: ['held'],
        before: `${PW}test('Should be able to tab through all toolbar controls', async ({ page, browserName }) => {
            const tab = async () => page.locator('*:focus').press('Tab');

            // Verify we're on the collapse/expand button
            let ariaLabel = await page.locator('*:focus').getAttribute('aria-label');
            expect(['Collapse all', 'Expand all']).toContain(ariaLabel);

            // Tab to zoom in
            await tab();
            ariaLabel = await page.locator('*:focus').getAttribute('aria-label');
            expect(ariaLabel).toBe('Zoom in');
        });`,
        after: `${PW}test('Should be able to tab through all toolbar controls', async ({ page, browserName }) => {
            const tab = async () => page.locator('*:focus').press('Tab');

            // Verify we're on the collapse/expand button
            await expect(page.locator('*:focus')).toHaveAttribute('aria-label', /^(Collapse all|Expand all)$/);

            // Tab to zoom in
            await tab();
            await expect(page.locator('*:focus')).toHaveAttribute('aria-label', 'Zoom in');
        });`,
    },
];

runRule('writing-tests/no-held-read', {
    valid: [
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
        PW + 'test("x", async ({ page }) => { await expect(page.getByText("a")).toBeVisible(); const n = await page.locator("li").count(); expect(n).toBe(3); });',
        PW + 'test("x", async ({ page }) => { await expect(async () => { const n = await page.locator("li").count(); expect(n).toBe(3); }).toPass(); });',
        PW + 'test("x", async ({ page }) => { const n = await page.locator("li").count(); expect(other).toBe(3); });',
    ],
    invalid: [
        ...cases.map(({ source, errors, before }) => ({
            name: `before: ${source}`,
            code: before,
            errors: errors.map(messageId => ({ messageId })),
        })),
        {
            code: PW + 'test("x", async ({ page }) => { const n = await page.locator("li").count(); expect(n).toBe(3); });',
            errors: [{ messageId: 'held', data: { name: 'n', method: 'count' } }],
        },
    ],
});
