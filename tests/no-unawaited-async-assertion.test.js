import { PW, runRule, afterCase, beforeCase } from './support/rule-tester.js';

/**
 * Async assertions with no await, from real specs, each with the await that the rule message asks for.
 * A Playwright `before` starts with the Playwright import, because only a Playwright spec has web-first matchers.
 */
const cases = [
    {
        source: 'https://github.com/Azure/LogicAppsUX/blob/4f966a35cc7d9040cc165dcf1d56c045ed4a1cff/e2e/designer/collapseActions.spec.ts#L16',
        errors: ['unawaited'],
        before: `${PW}test('Should collapse actions', async ({ page }) => {
            await page.goto('/');
            await GoToMockWorkflow(page, 'Panel');

            // Collapse action
            await page.getByText('HTTP', { exact: true }).click({ button: 'right' });
            expect(await page.getByText('Collapse action', { exact: true })).toBeVisible();
            await page.getByText('Collapse action').click({ force: true });
            await expect(page.getByTestId('msla-collapsed-card-http')).toBeVisible();
        });`,
        after: `${PW}test('Should collapse actions', async ({ page }) => {
            await page.goto('/');
            await GoToMockWorkflow(page, 'Panel');

            // Collapse action
            await page.getByText('HTTP', { exact: true }).click({ button: 'right' });
            await expect(page.getByText('Collapse action', { exact: true })).toBeVisible();
            await page.getByText('Collapse action').click({ force: true });
            await expect(page.getByTestId('msla-collapsed-card-http')).toBeVisible();
        });`,
    },
    {
        source: 'https://github.com/Azure/LogicAppsUX/blob/4f966a35cc7d9040cc165dcf1d56c045ed4a1cff/e2e/templates/viewtemplate.spec.ts#L17',
        errors: ['unawaited', 'unawaited'],
        before: `${PW}test('Templates summary panel should open up Basics Workflow in templates view', async ({ page }) => {
            await page.getByText('Basic Workflow', { exact: true }).click();
            await page.waitForTimeout(10);

            expect(await page.getByRole('tab', { name: 'Workflow' })).toBeVisible();
            expect(await page.getByRole('tab', { name: 'Summary' })).toBeVisible();
            await page.getByRole('button', { name: 'Use this template' }).click();
        });`,
        after: `${PW}test('Templates summary panel should open up Basics Workflow in templates view', async ({ page }) => {
            await page.getByText('Basic Workflow', { exact: true }).click();
            await page.waitForTimeout(10);

            await expect(page.getByRole('tab', { name: 'Workflow' })).toBeVisible();
            await expect(page.getByRole('tab', { name: 'Summary' })).toBeVisible();
            await page.getByRole('button', { name: 'Use this template' }).click();
        });`,
    },
    {
        source: 'https://github.com/Azure/LogicAppsUX/blob/4f966a35cc7d9040cc165dcf1d56c045ed4a1cff/e2e/templates/app.spec.ts#L133',
        errors: ['unawaited'],
        before: `${PW}test('Should disable navigation is resource selection in basics tab is invalid.', async ({ page }) => {
            await expect(page.getByText('Please select a valid resource', { exact: false })).toBeVisible();

            const button = await page.getByRole('button', { name: 'Next' });
            expect(button).toBeDisabled();

            const tab = await page.getByRole('tab', { name: 'Parameters' });
            await expect(tab).toBeDisabled();
        });`,
        after: `${PW}test('Should disable navigation is resource selection in basics tab is invalid.', async ({ page }) => {
            await expect(page.getByText('Please select a valid resource', { exact: false })).toBeVisible();

            const button = await page.getByRole('button', { name: 'Next' });
            await expect(button).toBeDisabled();

            const tab = await page.getByRole('tab', { name: 'Parameters' });
            await expect(tab).toBeDisabled();
        });`,
    },
    {
        source: 'https://github.com/aurelia/aurelia/blob/af62886741e5f4fbf6a7ca386565c163cd03e374/packages/__e2e__/10-router-none-history-with-hash/src/router-lite.spec.ts#L27',
        errors: ['unawaited', 'unawaited'],
        before: `${PW}test('loading and reloading does not change the URL', async ({ page }) => {
            // reload
            await page.reload();
            expect(page.locator('au-viewport')).toHaveText('ce-one');
            expect(page.url()).toBe(location);

            // load c2
            await page.click('text=C2');
            expect(page.locator('au-viewport')).toHaveText('ce-two');
            expect(page.url()).toBe(location);
        });`,
        after: `${PW}test('loading and reloading does not change the URL', async ({ page }) => {
            // reload
            await page.reload();
            await expect(page.locator('au-viewport')).toHaveText('ce-one');
            expect(page.url()).toBe(location);

            // load c2
            await page.click('text=C2');
            await expect(page.locator('au-viewport')).toHaveText('ce-two');
            expect(page.url()).toBe(location);
        });`,
    },
    {
        source: 'https://github.com/vercel/vercel/blob/d2190d39e7cc8bd0d123277c142755ce526e897a/packages/cli/test/unit/commands/certs/index.test.ts#L9',
        errors: ['unawaited'],
        before: `describe('certs', () => {
            it('errors when invoked without subcommand', async () => {
                client.setArgv('certs');
                const exitCodePromise = certs(client);
                expect(exitCodePromise).resolves.toBe(2);
            });
        });`,
        after: `describe('certs', () => {
            it('errors when invoked without subcommand', async () => {
                client.setArgv('certs');
                const exitCodePromise = certs(client);
                await expect(exitCodePromise).resolves.toBe(2);
            });
        });`,
    },
    {
        source: 'https://github.com/WhisperQueue/whisperqueue-api/blob/52e8fad74fc927bd7b0be4e709ddb64d8ed4bd87/test/unit/services/transcriber.test.ts#L99',
        errors: ['unawaited'],
        before: `it('throws on non-zero exit code', async () => {
            mockResolvedCommand();
            const service = stubService({
                spawnWhisper: () => ({ exited: Promise.resolve(1) }),
                readLines: async function* () {},
            });

            expect(service.transcribe('/fake/audio.mp3')).rejects.toThrow(/exited with code 1/);
        });`,
        after: `it('throws on non-zero exit code', async () => {
            mockResolvedCommand();
            const service = stubService({
                spawnWhisper: () => ({ exited: Promise.resolve(1) }),
                readLines: async function* () {},
            });

            await expect(service.transcribe('/fake/audio.mp3')).rejects.toThrow(/exited with code 1/);
        });`,
    },
    {
        source: 'https://github.com/laiso/ts-bench/blob/2b742f649aa57c6a8dab92e1fe6c9166602b69d7/src/agents/builders/__tests__/subscription-auth.test.ts#L76',
        errors: ['unawaited'],
        before: `it('throws when neither API key nor auth cache exists', async () => {
            originals = clearEnvKeys(envKeys);
            clearAuthCache('claude');

            const builder = new ClaudeAgentBuilder(DOCKER_CONFIG);
            expect(builder.buildCommand('test')).rejects.toThrow(/--setup-auth claude/);
        });`,
        after: `it('throws when neither API key nor auth cache exists', async () => {
            originals = clearEnvKeys(envKeys);
            clearAuthCache('claude');

            const builder = new ClaudeAgentBuilder(DOCKER_CONFIG);
            await expect(builder.buildCommand('test')).rejects.toThrow(/--setup-auth claude/);
        });`,
    },
    {
        source: 'https://github.com/digirati-co-uk/iiif-manifest-editor/blob/6099ca7b4ec1fe918da384e8691988924e0f10c0/packages/playwright/src/tests/01-basic.test.ts#L21',
        errors: ['unawaited', 'unawaited', 'unawaited'],
        before: String.raw`${PW}test("Can create empty Manifest", { tag: "@baseline" }, async ({ page: page }) => {
            // Having some problems with loading the Manifest Page.
            const heading = manifestPage.manifestHeading;
            await heading.waitFor({ state: "visible" });

            expect(heading).toBeVisible();

            const manifestIdentifier = page.getByRole("textbox", { name: "Identifier" });
            expect(manifestIdentifier).toHaveValue(/https:\/\/example.org\/.*/);

            $label.blur();

            expect(page.getByRole("heading", { level: 2 })).toHaveText("My Test Manifest", { timeout: 1000 });
        });`,
        after: String.raw`${PW}test("Can create empty Manifest", { tag: "@baseline" }, async ({ page: page }) => {
            // Having some problems with loading the Manifest Page.
            await expect(manifestPage.manifestHeading).toBeVisible();

            const manifestIdentifier = page.getByRole("textbox", { name: "Identifier" });
            await expect(manifestIdentifier).toHaveValue(/https:\/\/example.org\/.*/);

            $label.blur();

            await expect(page.getByRole("heading", { level: 2 })).toHaveText("My Test Manifest", { timeout: 1000 });
        });`,
    },
    {
        source: 'https://github.com/MichaelYagi/shoji/blob/2b2a7687e8cefc071a76bdaa5f96c5df96fd1a6f/tests/e2e/core-caption-overflow.spec.ts#L105',
        errors: ['unawaited'],
        before: `${PW}test('a very long caption stays height-capped and scrollable, instead of growing over the video controls beneath it', async ({ page }) => {
            const stillOverflows = await caption.evaluate((el) => el.scrollHeight > el.clientHeight);
            expect(stillOverflows).toBe(true);
            expect(caption).toHaveClass(/shoji-caption--truncated/);
        });`,
        after: `${PW}test('a very long caption stays height-capped and scrollable, instead of growing over the video controls beneath it', async ({ page }) => {
            const stillOverflows = await caption.evaluate((el) => el.scrollHeight > el.clientHeight);
            expect(stillOverflows).toBe(true);
            await expect(caption).toHaveClass(/shoji-caption--truncated/);
        });`,
    },
    {
        source: 'https://github.com/Etoile04/nucpot/blob/3ccabcc7971b5e6cde3c44c1efb4224739775ba5/apps/web/e2e/gap-review.spec.ts#L275',
        errors: ['unawaited'],
        before: `${PW}test("NFM-3759: cursor navigation in audit log", async ({ page }) => {
            // Navigate forward
            await nextBtn.click()
            await expect(page.getByText("Zr-4")).toBeVisible({ timeout: 10_000 })
            expect(page.getByText("UO2")).not.toBeVisible()

            // After navigation: prev enabled, next disabled
            await expect(prevBtn).toBeEnabled()
        })`,
        after: `${PW}test("NFM-3759: cursor navigation in audit log", async ({ page }) => {
            // Navigate forward
            await nextBtn.click()
            await expect(page.getByText("Zr-4")).toBeVisible({ timeout: 10_000 })
            await expect(page.getByText("UO2")).not.toBeVisible()

            // After navigation: prev enabled, next disabled
            await expect(prevBtn).toBeEnabled()
        })`,
    },
];

const valid = [
    ...cases.map(afterCase),
    'it("x", async () => { await expect(p).resolves.toBe(1); });',
    'it("x", () => expect(p).rejects.toThrow());',
    'it("x", () => { return expect(p).resolves.toBe(1); });',
    'it("x", async () => { expect(locator).toBeVisible(); });',
    'import { test, expect } from "@playwright/test"; test("x", async ({ page }) => { await expect(page.getByText("x")).toBeVisible().catch(() => {}); });',
];

const invalid = [
    ...cases.map(beforeCase),
    { code: 'it("x", async () => { expect(p).resolves.toBe(1); });', errors: 1 },
    { code: 'it("x", async () => { expect.poll(() => n).toBe(1); });', errors: 1 },
    { code: 'it("x", async () => { expect(p).resolves.toBe(1).catch(() => {}); });', errors: 1 },
    { code: 'import { test, expect } from "@playwright/test"; test("x", async ({ page }) => { expect(page.getByText("x")).toBeVisible(); });', errors: 1 },
];

runRule('writing-tests/no-unawaited-async-assertion', { valid, invalid });
