import { runRule } from './support/rule-tester.js';

/**
 * Expected values that a module constant names, from real test files, each with its fix.
 * The trivia-dota-2 fixes are from commit e73c205b, which wrote them as literals.
 */
const cases = [
    {
        source: 'trivia-dota-2@e73c205b^:domain/tests/work-style-questioner.test.ts:19',
        errors: ['named', 'named'],
        before: `const SITTING = 99;
        it('preserves all 99 bank questions', () => {
            const ordered = interleaveByFactor(workStyleBank);
            expect(ordered).toHaveLength(SITTING);
            expect(new Set(ordered.map(q => q.question)).size).toBe(SITTING);
        });`,
        after: `const SITTING = 99;
        it('preserves all 99 bank questions', () => {
            const ordered = interleaveByFactor(workStyleBank);
            expect(ordered).toHaveLength(99);
            expect(new Set(ordered.map(q => q.question)).size).toBe(99);
        });`,
    },
    {
        source: 'trivia-dota-2@e73c205b^:domain/tests/work-style-questioner.test.ts:65',
        errors: ['named'],
        before: `const SITTING = 99;
        const FACTORS = 9;
        const WINDOWS = SITTING / FACTORS;
        it('needs 99 questions to complete a sitting', () => {
            expect(new WorkStyleQuestioner().totalQuestionsNeeded).toBe(SITTING);
        });`,
        after: `const SITTING = 99;
        const FACTORS = 9;
        const WINDOWS = SITTING / FACTORS;
        it('needs 99 questions to complete a sitting', () => {
            expect(new WorkStyleQuestioner().totalQuestionsNeeded).toBe(99);
        });`,
    },
    {
        source: 'trivia-dota-2@e73c205b^:domain/tests/work-style-questioner.test.ts:121',
        errors: ['named'],
        before: `const SITTING = 99;
        it('keeps the question order fixed across the sitting', () => {
            const questioner = new WorkStyleQuestioner();
            const first = questioner.displayQuestionAndAnswers()[0];
            const second = questioner.displayQuestionAndAnswers()[0];

            expect(first).not.toBe(second);
            expect(questioner.getDrawnQuestionTexts()).toHaveLength(SITTING);
            expect(questioner.getDrawnQuestionTexts()[0]).toBe(first);
        });`,
        after: `const SITTING = 99;
        it('keeps the question order fixed across the sitting', () => {
            const questioner = new WorkStyleQuestioner();
            const first = questioner.displayQuestionAndAnswers()[0];
            const second = questioner.displayQuestionAndAnswers()[0];

            expect(first).not.toBe(second);
            expect(questioner.getDrawnQuestionTexts()).toHaveLength(99);
            expect(questioner.getDrawnQuestionTexts()[0]).toBe(first);
        });`,
    },
    {
        source: 'trivia-dota-2@e73c205b^:server/tests/app.test.js:516',
        errors: ['named'],
        before: `const DEV_ORIGIN = 'http://localhost:5173';
        describe('boot', () => {
            it('allows the dev frontend origin when NODE_ENV is dev', async () => {
                expect(await allowedOrigin(buildAppWithNodeEnv('dev'))).toBe(DEV_ORIGIN);
            });
        });`,
        after: `const DEV_ORIGIN = 'http://localhost:5173';
        describe('boot', () => {
            it('allows the dev frontend origin when NODE_ENV is dev', async () => {
                expect(await allowedOrigin(buildAppWithNodeEnv('dev'))).toBe('http://localhost:5173');
            });
        });`,
    },
    {
        source: 'https://github.com/kenn-io/agentsview/blob/5a1525b657eec6596a3ab6ec645466a2b19dd005/frontend/e2e/session-count-consistency.spec.ts#L49',
        errors: ['named', 'named'],
        before: `const EXPECTED_ROOT_SESSIONS = 13;
        test("navigation counts agree and analytics counts subagents on top", async ({ page }) => {
            expect(listCount, "session list").toBe(EXPECTED_ROOT_SESSIONS);
            expect(statsCount, "status bar").toBe(EXPECTED_ROOT_SESSIONS);
        });`,
        after: `test("navigation counts agree and analytics counts subagents on top", async ({ page }) => {
            expect(listCount, "session list").toBe(13);
            expect(statsCount, "status bar").toBe(13);
        });`,
    },
    {
        source: 'https://github.com/open-mercato/open-mercato/blob/8c25781e46442c976b72559ccb7cb76f34074df3/packages/core/src/modules/audit_logs/__integration__/TC-AUD-007.spec.ts#L48',
        errors: ['named'],
        before: `const EXPECTED_HEADER = 'When,User,Action,Field,Old Value,New Value,Source'
        test('exports a well-formed CSV and honors actionType / resource filters', async ({ request }) => {
            const unfilteredCsv = parseCsv(await unfiltered.text())
            expect(unfilteredCsv.header, 'CSV header columns are in the expected order').toBe(EXPECTED_HEADER)
        })`,
        after: `test('exports a well-formed CSV and honors actionType / resource filters', async ({ request }) => {
            const unfilteredCsv = parseCsv(await unfiltered.text())
            expect(unfilteredCsv.header, 'CSV header columns are in the expected order').toBe('When,User,Action,Field,Old Value,New Value,Source')
        })`,
    },
    {
        source: 'https://github.com/jspsych/jsPsych/blob/61756250a33c3f21a041a792b954820abd33c465/packages/plugin-survey-html-form/src/index.spec.ts#L31',
        errors: ['named'],
        before: `const TEST_VALUE = "jsPsych";
        test("default parameters work correctly", async () => {
            displayElement.querySelectorAll(
                '#jspsych-survey-html-form input[name="second"]'
            )[0].value = TEST_VALUE;

            await clickTarget(displayElement.querySelector("#jspsych-survey-html-form-next"));

            await expectFinished();

            const data = getData().values()[0].response;
            expect(data.second).toBe(TEST_VALUE);
        });`,
        after: `const TEST_VALUE = "jsPsych";
        test("default parameters work correctly", async () => {
            displayElement.querySelectorAll(
                '#jspsych-survey-html-form input[name="second"]'
            )[0].value = TEST_VALUE;

            await clickTarget(displayElement.querySelector("#jspsych-survey-html-form-next"));

            await expectFinished();

            const data = getData().values()[0].response;
            expect(data.second).toBe("jsPsych");
        });`,
    },
    {
        source: 'https://github.com/kwhitley/itty-router/blob/ec4264f429c04e5f2a40a5b5466b9414254601d1/src/cors.spec.ts#L66',
        errors: ['named'],
        before: `const TEST_ORIGIN = 'https://foo.bar'
        it('can accept a RegExp object (if test passes, reflect origin)', async () => {
            const response = await corsRouter({ origin: /oo.bar$/ }).fetch(BASIC_OPTIONS_REQUEST)
            expect(response.headers.get('access-control-allow-origin')).toBe(TEST_ORIGIN)
        })`,
        after: `const TEST_ORIGIN = 'https://foo.bar'
        it('can accept a RegExp object (if test passes, reflect origin)', async () => {
            const response = await corsRouter({ origin: /oo.bar$/ }).fetch(BASIC_OPTIONS_REQUEST)
            expect(response.headers.get('access-control-allow-origin')).toBe('https://foo.bar')
        })`,
    },
    {
        source: 'https://github.com/finos/architecture-as-code/blob/082e7fb18717170c0cb4fda1009e4b5fdb2dd1b1/shared/src/template/front-matter-paths.spec.ts#L43',
        errors: ['named'],
        before: `const EXPECTED_ARCHITECTURE = '/work/command/generate/service.arch.json';
        it('leaves a POSIX relative path unchanged', () => {
            const relative = '../../work/command/generate/service.arch.json';

            expect(relative.split(path.posix.sep).join('/')).toBe(relative);
            expect(path.posix.resolve('/docs/site', relative)).toBe(EXPECTED_ARCHITECTURE);
        });`,
        after: `it('leaves a POSIX relative path unchanged', () => {
            const relative = '../../work/command/generate/service.arch.json';

            expect(relative.split(path.posix.sep).join('/')).toBe(relative);
            expect(path.posix.resolve('/docs/site', relative)).toBe('/work/command/generate/service.arch.json');
        });`,
    },
    {
        source: 'https://github.com/zoharbabin/webrtc-inspector/blob/596b5dc8ff6a69e3764b2a0820af99f49fb97fd4/test/specs/mcp-server-status.spec.js#L61',
        errors: ['named'],
        before: `const NO_PRELOAD_URL = 'http://127.0.0.1:8931/test/fixtures/no-preload.html';
        test('reports self-launched with the real page/version once wrtc_navigate has run', async () => {
            await client.callTool({ name: 'wrtc_navigate', arguments: { url: NO_PRELOAD_URL } });
            const status = await statusOf(client);
            expect(status.mode).toBe('self-launched');
            expect(status.pageFound).toBe(true);
            expect(status.pageUrl).toBe(NO_PRELOAD_URL);
        });`,
        after: `const NO_PRELOAD_URL = 'http://127.0.0.1:8931/test/fixtures/no-preload.html';
        test('reports self-launched with the real page/version once wrtc_navigate has run', async () => {
            await client.callTool({ name: 'wrtc_navigate', arguments: { url: NO_PRELOAD_URL } });
            const status = await statusOf(client);
            expect(status.mode).toBe('self-launched');
            expect(status.pageFound).toBe(true);
            expect(status.pageUrl).toBe('http://127.0.0.1:8931/test/fixtures/no-preload.html');
        });`,
    },
];

runRule('writing-tests/no-named-expected-value', {
    valid: [
        'const EXPECTED = 3; it("x", () => { expect(f(EXPECTED)).toBe(3); });',
        'import { LIMIT } from "./x.js"; it("x", () => { expect(a).toBe(LIMIT); });',
        'const ITEMS = [1]; it("x", () => { expect(a).toEqual(ITEMS); });',
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
    ],
    invalid: [
        { code: 'const EXPECTED = 3; it("x", () => { expect(f()).toBe(EXPECTED); });', errors: [{ messageId: 'named', data: { name: 'EXPECTED' } }] },
        { code: 'export const LABEL = "Patience"; it("x", () => { assert.equal(label(), LABEL); });', errors: 1 },
        ...cases.map(({ source, errors, before }) => ({ name: `before: ${source}`, code: before, errors: errors.map(messageId => ({ messageId })) })),
    ],
});
