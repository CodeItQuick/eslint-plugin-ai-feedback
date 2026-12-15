import { runRule, afterCase, beforeCase } from './support/rule-tester.js';

/**
 * Branches and loops in real test bodies, each with a fix.
 * The rule gives the `errors` message IDs for each `before`, and none for the `after`.
 */
const cases = [
    {
        source: 'trivia-dota-2@18b01bdc:server/tests/belief-audit.test.js:34',
        errors: ['controlFlow'],
        before: `it('names the measured claim and its sources beside each folklore one', async () => {
            const sessionId = await playToGameOver(app, 'security');

            for (const entry of (await statisticsOf(sessionId)).beliefAudit) {
                expect(entry.folklore.length).toBeGreaterThan(0);
                expect(entry.question.length).toBeGreaterThan(0);
                expect(Array.isArray(entry.sources)).toBe(true);
            }
        });`,
        after: `it('names the measured claim and its sources beside each folklore one', async () => {
            vi.spyOn(Math, 'random').mockImplementation(seededRandom(SOME_FOLKLORE_WRONG));
            const sessionId = await playToGameOver(app, 'security');

            const audit = (await statisticsOf(sessionId)).beliefAudit;

            expect(audit).not.toHaveLength(0);
            expect(audit).toEqual(audit.map(() => ({
                question: expect.stringMatching(/./),
                folklore: expect.stringMatching(/./),
                measuredInstead: expect.any(String),
                sources: expect.any(Array),
            })));
        });`,
    },
    {
        source: 'trivia-dota-2@18b01bdc:server/tests/role-test-crediting.test.js:221',
        errors: ['controlFlow', 'controlFlow'],
        before: `it('records the player who sat it', async () => {
            const app = handler.fastify;

            const start = await app.inject({
                method: 'GET',
                url: \`/api/?questioner_type=security&player_id=\${player}\`,
            });
            const { sessionId } = JSON.parse(start.body);
            for (let asked = 0; asked < 30; asked++) {
                await app.inject({ method: 'GET', url: \`/api/ask-question?session_id=\${sessionId}\` });
                const res = await app.inject({
                    method: 'GET',
                    url: \`/api/answer-question?session_id=\${sessionId}&answer_idx=1\`,
                });
                if (JSON.parse(res.body).gameOver) break;
            }

            const stored = await handler.resultsRepository.findById(sessionId);
            expect(stored.playerId).toBe(player);
        });`,
        after: `it('records the player who sat it', async () => {
            const { playToGameOver } = await import('./support/sittings.js');
            const sessionId = await playToGameOver(handler.fastify, 'security', player);

            const stored = await handler.resultsRepository.findById(sessionId);
            expect(stored.playerId).toBe(player);
        });`,
    },
    {
        source: 'trivia-dota-2@18b01bdc:server/tests/requeue.test.js:77',
        errors: ['controlFlow'],
        before: `it('is recorded as wrong, and a right answer is not', async () => {
            const { lastAnswer } = await sit(1);

            const queued = await answeredStore.wrongKeysFor(player, QUIZ);

            expect(queued.size).toBe(lastAnswer.correctAnswer === true ? 0 : 1);
        });`,
        after: `describe('with the draw fixed', () => {
            const RIGHT = 3;
            const WRONG = 1;
            beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(0));
            afterEach(() => vi.restoreAllMocks());

            it('is recorded as wrong', async () => {
                const { lastAnswer } = await sit(1, WRONG);

                expect(lastAnswer.correctAnswer).toBe(false);
                expect((await answeredStore.wrongKeysFor(player, QUIZ)).size).toBe(1);
            });

            it('is not recorded when the answer is right', async () => {
                const { lastAnswer } = await sit(1, RIGHT);

                expect(lastAnswer.correctAnswer).toBe(true);
                expect((await answeredStore.wrongKeysFor(player, QUIZ)).size).toBe(0);
            });
        });`,
    },
    {
        source: 'trivia-dota-2@22bae655:server/tests/claim.test.js:273',
        errors: ['controlFlow'],
        before: `it('deletes the user when it is configured', async () => {
            const calls = [];
            const deleted = await deleteAuth0User('auth0|abc', {
                env: {
                    AUTH0_DOMAIN: 'tenant.example.com',
                    AUTH0_M2M_CLIENT_ID: 'id',
                    AUTH0_M2M_CLIENT_SECRET: 'secret',
                },
                fetchImpl: async url => {
                    calls.push(url);
                    return url.endsWith('/oauth/token')
                        ? { ok: true, json: async () => ({ access_token: 'mgmt' }) }
                        : { ok: true };
                },
            });

            expect(deleted).toBe(true);
            expect(calls[1]).toBe('https://tenant.example.com/api/v2/users/auth0%7Cabc');
        });`,
        after: `it('deletes the user when it is configured', async () => {
            const calls = [];
            const deleted = await deleteAuth0User('auth0|abc', {
                env: {
                    AUTH0_DOMAIN: 'tenant.example.com',
                    AUTH0_M2M_CLIENT_ID: 'id',
                    AUTH0_M2M_CLIENT_SECRET: 'secret',
                },
                fetchImpl: async url => {
                    calls.push(url);
                    return { ok: true, json: async () => ({ access_token: 'mgmt' }) };
                },
            });

            expect(deleted).toBe(true);
            expect(calls[1]).toBe('https://tenant.example.com/api/v2/users/auth0%7Cabc');
        });`,
    },
    {
        source: 'trivia-dota-2@22bae655:frontend/test/features/game-over/QuestionHistory.test.ts:22',
        errors: ['controlFlow'],
        before: `it('renders each review and shows no error when the index request fails', async () => {
            mockFetchRejectingPath('/api/lesson-index', { reviews });

            const wrapper = await mountAndFlush(QuestionHistory, { show: true, sessionId: 's1', hostAddress: '' });

            expect({
                text: wrapper.text().includes('First question?') && wrapper.text().includes('Second question?'),
                errorBanners: wrapper.findAll('.error-banner').length,
            }).toEqual({ text: true, errorBanners: 0 });
        });`,
        after: `it('renders each review and shows no error when the index request fails', async () => {
            mockFetchRejectingPath('/api/lesson-index', { reviews });

            const wrapper = await mountAndFlush(QuestionHistory, { show: true, sessionId: 's1', hostAddress: '' });

            expect({
                shown: ['First question?', 'Second question?'].filter(stem => wrapper.text().includes(stem)),
                errorBanners: wrapper.findAll('.error-banner').length,
            }).toEqual({ shown: ['First question?', 'Second question?'], errorBanners: 0 });
        });`,
    },
    {
        source: 'trivia-dota-2@22bae655:server/tests/role-test-crediting.test.js:53',
        errors: ['controlFlow'],
        before: `it('serves ten questions that are not blank', async () => {
            const sitting = await sitRoleTest(player, 10);

            expect(sitting.asked.filter(stem => stem && stem.length > 0)).toHaveLength(10);
        });`,
        after: `it('serves ten questions that are not blank', async () => {
            const sitting = await sitRoleTest(player, 10);

            expect(sitting.asked.filter(Boolean)).toHaveLength(10);
        });`,
    },
    {
        source: 'trivia-dota-2@af312c90:server/tests/topic-pass-route.test.js:72',
        errors: ['controlFlow'],
        before: `it('still starts a sitting on a topic the player has spent, by recycling it', async () => {
            for (let sitting = 0; sitting < 12; sitting++) {
                await sitDrafted('spender', ['Agent Loops & Tools'], 0);
            }

            const start = await get(\`/api/?questioner_type=agentic-coding&player_id=spender&tags=\${encodeURIComponent('Agent Loops & Tools')}\`);

            expect(start).toMatchObject({ gameInstanceMade: true, recycled: true });
        }, 60_000);`,
        after: `it('still starts a sitting on a topic the player has spent, by recycling it', async () => {
            await spendTopic('spender', 'Agent Loops & Tools', 12);

            const start = await get(\`/api/?questioner_type=agentic-coding&player_id=spender&tags=\${encodeURIComponent('Agent Loops & Tools')}\`);

            expect(start).toMatchObject({ gameInstanceMade: true, recycled: true });
        }, 60_000);`,
    },
    {
        source: 'trivia-dota-2@07aec9e7:domain/tests/mbti-questioner.test.ts:94',
        errors: ['controlFlow'],
        before: `it('should track MBTI dimension scores', () => {
            const questioner = new MBTIQuestioner();

            // Ask a few questions and answer them
            for (let i = 0; i < 8; i++) {
                questioner.displayQuestionAndAnswers(0);
                questioner.answer(3); // Mostly Agree (+3)
            }

            const scores = questioner.getMBTIScores();
            expect(scores).toBeDefined();
        });`,
        after: `it('should track MBTI dimension scores', () => {
            const questioner = new MBTIQuestioner();

            questioner.displayQuestionAndAnswers(0);
            questioner.answer(3); // Mostly Agree (+3)

            const scores = questioner.getMBTIScores();
            expect(scores).toBeDefined();
        });`,
    },
    {
        source: 'cacheing-strategies/test/cache/cacheAside.test.js:91',
        errors: ['controlFlow'],
        before: `test('caller can choose not to cache the result', async () => {
            const cache = new CacheAside();
            const mockFib = jest.fn().mockResolvedValue(55);

            if (!cache.has(10)) {
                await mockFib(10); // fetched but deliberately not stored
            }

            expect(cache.has(10)).toBe(false);
            expect(mockFib).toHaveBeenCalledTimes(1);
        });`,
        after: `test('caller can choose not to cache the result', async () => {
            const cache = new CacheAside();
            const mockFib = jest.fn().mockResolvedValue(55);

            await mockFib(10); // fetched but deliberately not stored

            expect(cache.has(10)).toBe(false);
            expect(mockFib).toHaveBeenCalledTimes(1);
        });`,
    },
    {
        source: 'PatternCraftKata/test/jest/pattern-craft.spec.ts:193',
        errors: ['controlFlow', 'controlFlow'],
        before: `[
            { heroes: [new Marine()], enemies: [new Zergling(), new Zergling(), new Zergling()], terrainType: 'flatland', heroHealth: [0], enemyHealth: [0, 0, 2] },
            { heroes: [new Zealot()], enemies: [new Zergling(), new Zergling()], terrainType: 'flatland', heroHealth: [0], enemyHealth: [0, 0] },
        ].forEach(({heroes, enemies, terrainType, heroHealth, enemyHealth}) => {
            it(\`\${heroes.length} number of heroes should battle \${enemies.length} with terrain modifier \${terrainType}\`, () => {
                const { heroes: heroResult, enemies: enemyResult } = War(heroes, enemies, terrainType);

                heroHealth.forEach((hero, idx) => expect(heroResult[idx].health).toEqual(hero))
                enemyHealth.forEach((enemy, idx) => expect(enemyResult[idx].health).toEqual(enemy))
            })
        })`,
        after: `[
            { heroes: [new Marine()], enemies: [new Zergling(), new Zergling(), new Zergling()], terrainType: 'flatland', heroHealth: [0], enemyHealth: [0, 0, 2] },
            { heroes: [new Zealot()], enemies: [new Zergling(), new Zergling()], terrainType: 'flatland', heroHealth: [0], enemyHealth: [0, 0] },
        ].forEach(({heroes, enemies, terrainType, heroHealth, enemyHealth}) => {
            it(\`\${heroes.length} number of heroes should battle \${enemies.length} with terrain modifier \${terrainType}\`, () => {
                const { heroes: heroResult, enemies: enemyResult } = War(heroes, enemies, terrainType);

                expect(heroResult.map(hero => hero.health)).toEqual(heroHealth)
                expect(enemyResult.map(enemy => enemy.health)).toEqual(enemyHealth)
            })
        })`,
    },
];

const valid = [
    ...cases.map(afterCase),
    'describe("x", () => { for (const c of cases) it(c.name, () => { expect(f(c.in)).toBe(c.out); }); });',
    'function helper(x) { if (x) return 1; }',
    'test.skip(isWindows, "reason")',
    'it("x", async () => { const get = jest.fn(url => (url.includes("live") ? live : final)); expect(await load(get)).toBe(1); });',
    'it("x", () => { fetchMock.mockImplementation(url => { if (url === "/a") return a; return b; }); expect(load()).toBe(1); });',
];

const invalid = [
    ...cases.map(beforeCase),
    { code: 'it("x", () => { if (a) expect(a).toBe(1); });', errors: [{ messageId: 'controlFlow', data: { kind: 'if' } }] },
    { code: 'test("x", async () => { try { await f(); } catch (e) { expect(e).toBe(1); } });', errors: 1 },
    { code: 'it("x", () => { items.forEach(i => expect(i).toBe(1)); });', errors: [{ data: { kind: 'forEach' }, messageId: 'controlFlow' }] },
    { code: 'it("x", () => { const v = a ?? b; expect(v).toBe(1); });', errors: 1 },
    // The validator does not report &&. This plugin does on purpose: `ready && expect(a).toBe(1)` skips the assertion.
    { code: 'it("x", () => { ready && expect(a).toBe(1); });', errors: [{ messageId: 'controlFlow', data: { kind: '&& fallback' } }] },
    { code: 'it("x", () => { for (const i of xs) expect(i).toBe(1); });', errors: 1 },
    { code: 'it.each([1])("x %s", n => { expect(n ? 1 : 2).toBe(1); });', errors: 1 },
    { code: 'it("x", () => { items.map(i => (i ? 1 : 2)); });', errors: 1 },
];

runRule('writing-tests/no-control-flow-in-test', { valid, invalid });
