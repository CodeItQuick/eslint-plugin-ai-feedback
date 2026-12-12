import { PW, runRule } from './support/rule-tester.js';

/**
 * One-time reads asserted with expect, from real Playwright specs, each with the web-first matcher that retries.
 * Each `before` starts with the Playwright import, because the rule reads only a Playwright spec.
 */
const cases = [
    {
        source: 'trivia-dota-2@bf0ec32e:e2e/journeys.spec.ts:45',
        errors: ['unretried'],
        before: String.raw`${PW}test('a tiered quiz reports progress, moves MMR, and shows its statistics', async ({ page }) => {
            const feedback = page.getByText(/questions answered .* MMR: \d+/);
            await page.getByRole('button', { name: 'Next Question' }).click();
            await page.getByRole('button', { name: /^\(a\)/ }).click();
            await expect(feedback).toContainText('2/10 questions answered');
            expect(await feedback.textContent()).not.toBe(afterFirst);
        });`,
        after: String.raw`${PW}test('a tiered quiz reports progress, moves MMR, and shows its statistics', async ({ page }) => {
            const feedback = page.getByText(/questions answered .* MMR: \d+/);
            await page.getByRole('button', { name: 'Next Question' }).click();
            await page.getByRole('button', { name: /^\(a\)/ }).click();
            await expect(feedback).toContainText('2/10 questions answered');
            await expect(feedback).not.toHaveText(afterFirst);
        });`,
    },
    {
        source: 'https://github.com/AIObjectives/tttc-light-js/blob/e4378b18d0e2219c909702b732a4a8ed7517c837/next-client/playwright/topic.spec.ts#L65',
        errors: ['unretried', 'unretried'],
        before: `${PW}test('Shows correct number of subtopics and claims when "open topic" button is clicked', async ({ page }) => {
            // Ensure that none are showing to start
            expect(await page.locator('[data-testid="subtopic-item"]').count()).toBe(0);
            expect(await page.locator('[data-testid="claim-item"]').count()).toBe(0);
        });`,
        after: `${PW}test('Shows correct number of subtopics and claims when "open topic" button is clicked', async ({ page }) => {
            // Ensure that none are showing to start
            await expect(page.locator('[data-testid="subtopic-item"]')).toHaveCount(0);
            await expect(page.locator('[data-testid="claim-item"]')).toHaveCount(0);
        });`,
    },
    {
        source: 'https://github.com/AIObjectives/tttc-light-js/blob/e4378b18d0e2219c909702b732a4a8ed7517c837/next-client/playwright/topic.spec.ts#L92',
        errors: ['unretried'],
        before: `${PW}test("Shows hover card when hovering over point graphic", async ({ page }) => {
            // Make sure the quote card isn't visible to start with.
            expect(await page.locator('[data-testid="quotecard"]').isVisible()).toBe(
                false,
            );
            // Hover over the point graphic
            await page.locator('[data-testid="point-graphic-cell"]').first().hover();
        });`,
        after: `${PW}test("Shows hover card when hovering over point graphic", async ({ page }) => {
            // Make sure the quote card isn't visible to start with.
            await expect(page.locator('[data-testid="quotecard"]')).toBeHidden();
            // Hover over the point graphic
            await page.locator('[data-testid="point-graphic-cell"]').first().hover();
        });`,
    },
    {
        source: 'https://github.com/AIObjectives/tttc-light-js/blob/e4378b18d0e2219c909702b732a4a8ed7517c837/next-client/playwright/topic.spec.ts#L103',
        errors: ['unretried'],
        before: `${PW}test("Shows hover card when hovering over point graphic", async ({ page }) => {
            // Check if hover card is visible
            const hoverCard = page.locator('[data-testid="quotecard"]');
            await expect(hoverCard).toBeVisible();

            // Check for content
            expect(await hoverCard.textContent()).toBeTruthy();
        });`,
        after: `${PW}test("Shows hover card when hovering over point graphic", async ({ page }) => {
            // Check if hover card is visible
            const hoverCard = page.locator('[data-testid="quotecard"]');
            await expect(hoverCard).toBeVisible();

            // Check for content
            await expect(hoverCard).not.toBeEmpty();
        });`,
    },
    {
        source: 'https://github.com/walkframe/gridsheet/blob/c3f193d921683f56df34d3d107df0867d746537e/e2e/auto-expand.spec.ts#L46',
        errors: ['unretried'],
        before: `${PW}test("paste past the edge is clipped with 'none'", async ({ page }) => {
            await page.locator("[data-address='C4']").click();
            await paste(page);

            await expect(page.locator("[data-address='A6']")).toHaveCount(0);
            // Nothing grew, so nothing scrolled.
            expect(await page.locator('.gs-tabular').evaluate((el) => el.scrollTop)).toBe(0);
        });`,
        after: `${PW}test("paste past the edge is clipped with 'none'", async ({ page }) => {
            await page.locator("[data-address='C4']").click();
            await paste(page);

            await expect(page.locator("[data-address='A6']")).toHaveCount(0);
            // Nothing grew, so nothing scrolled.
            await expect.poll(() => page.locator('.gs-tabular').evaluate((el) => el.scrollTop)).toBe(0);
        });`,
    },
    {
        source: 'https://github.com/walkframe/gridsheet/blob/c3f193d921683f56df34d3d107df0867d746537e/e2e/sortfilter.spec.ts#L270',
        errors: ['unretried'],
        before: `${PW}test('label edit via column menu', async ({ page }) => {
            await page.goto(STORY_URL);
            await page.waitForSelector('.gs-initialized');

            // Column B header should show "Name"
            const thB = page.locator(\`.gs-th-top[data-x='2'] .gs-th-inner\`);
            expect(await thB.textContent()).toContain('Name');
        });`,
        after: `${PW}test('label edit via column menu', async ({ page }) => {
            await page.goto(STORY_URL);
            await page.waitForSelector('.gs-initialized');

            // Column B header should show "Name"
            const thB = page.locator(\`.gs-th-top[data-x='2'] .gs-th-inner\`);
            await expect(thB).toContainText('Name');
        });`,
    },
    {
        source: 'https://github.com/walkframe/gridsheet/blob/c3f193d921683f56df34d3d107df0867d746537e/e2e/touch.spec.ts#L223',
        errors: ['unretried', 'unretried'],
        before: `${PW}test('scrolling the menu never scrolls the page beneath', async ({ page }) => {
            await swipe(page, cdp, [30, 500], [30, 300], 8);
            expect(await page.locator('.gs-context-menu').evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
            expect(await page.evaluate(() => scrollY)).toBe(0);
        });`,
        after: `${PW}test('scrolling the menu never scrolls the page beneath', async ({ page }) => {
            await swipe(page, cdp, [30, 500], [30, 300], 8);
            await expect.poll(() => page.locator('.gs-context-menu').evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
            await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
        });`,
    },
    {
        source: 'https://github.com/johnnyshankman/hihat/blob/44c08c28157d572fae9e1367a9eb47d6d2b8fb2e/e2e/settings.spec.ts#L56',
        errors: ['unretried'],
        before: `${PW}test('should render Sort Artist by Album Artist toggle', async () => {
            const toggle = page.locator(
                '[data-testid="sort-artist-by-album-artist-toggle"]',
            );
            await expect(toggle).toBeVisible();

            // Default is ON for fresh installs / migrated rows.
            expect(await toggle.isChecked()).toBe(true);
        });`,
        after: `${PW}test('should render Sort Artist by Album Artist toggle', async () => {
            const toggle = page.locator(
                '[data-testid="sort-artist-by-album-artist-toggle"]',
            );
            await expect(toggle).toBeVisible();

            // Default is ON for fresh installs / migrated rows.
            await expect(toggle).toBeChecked();
        });`,
    },
    {
        source: 'https://github.com/Azure/LogicAppsUX/blob/4f966a35cc7d9040cc165dcf1d56c045ed4a1cff/e2e/templates/viewtemplate.spec.ts#L16',
        errors: ['unretried'],
        before: `${PW}test('Templates summary panel should open up Basics Workflow in templates view', async ({ page }) => {
            await page.goto('/templates');
            await page.getByText('Basic Workflow', { exact: true }).click();
            expect(await page.getByRole('button', { name: 'Close' }).isDisabled()).toBeTruthy();
        });`,
        after: `${PW}test('Templates summary panel should open up Basics Workflow in templates view', async ({ page }) => {
            await page.goto('/templates');
            await page.getByText('Basic Workflow', { exact: true }).click();
            await expect(page.getByRole('button', { name: 'Close' })).toBeDisabled();
        });`,
    },
    {
        source: 'https://github.com/a-wing/filegogo/blob/caa005197a6bf241a2801e5026814cf97fa5e105/e2e/browser.spec.ts#L9',
        errors: ['unretried'],
        before: `${PW}test('browser to browser', async ({ page, context }) => {
            await page.goto(address);
            expect(await page.title()).toBe('Filegogo');
        });`,
        after: `${PW}test('browser to browser', async ({ page, context }) => {
            await page.goto(address);
            await expect(page).toHaveTitle('Filegogo');
        });`,
    },
];

runRule('writing-tests/no-one-time-read-assertion', {
    valid: [
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
        PW + 'test("x", async ({ page }) => { await expect(page.getByText("a")).toBeVisible(); });',
        'it("x", async () => { expect(await box.isVisible()).toBe(true); });',
    ],
    invalid: [
        ...cases.map(({ source, errors, before }) => ({
            name: `before: ${source}`,
            code: before,
            errors: errors.map(messageId => ({ messageId })),
        })),
        {
            code: PW + 'test("x", async ({ page }) => { expect(await page.getByText("a").isVisible()).toBe(true); });',
            errors: [{ messageId: 'unretried', data: { method: 'isVisible' } }],
        },
    ],
});
