import { runRule } from './support/rule-tester.js';

/**
 * Branches and loops in real test-file helpers, each with a fix.
 * The rule gives the `errors` message IDs for each `before`, and none for the `after`.
 */
const cases = [
    {
        source: 'trivia-dota-2@be5a2f5a:server/tests/auth.test.js:39',
        errors: ['helper'],
        before: `const token = async ({
            subject = 'auth0|abc123',
            key = null,
            audience = AUDIENCE,
            issuer = ISSUER,
            expiresIn = '5m',
        } = {}) =>
            new SignJWT({})
                .setProtectedHeader({ alg: 'RS256' })
                .setSubject(subject)
                .setIssuer(issuer)
                .setAudience(audience)
                .setIssuedAt()
                .setExpirationTime(expiresIn)
                .sign(key ?? keys.privateKey);`,
        after: `const token = async ({
            subject = 'auth0|abc123',
            key = keys.privateKey,
            audience = AUDIENCE,
            issuer = ISSUER,
            expiresIn = '5m',
        } = {}) =>
            new SignJWT({})
                .setProtectedHeader({ alg: 'RS256' })
                .setSubject(subject)
                .setIssuer(issuer)
                .setAudience(audience)
                .setIssuedAt()
                .setExpirationTime(expiresIn)
                .sign(key);`,
    },
    {
        source: 'trivia-dota-2@be5a2f5a:server/tests/drafted-topics.test.js:130',
        errors: ['helper'],
        before: `const offered = async (player) => {
            const identity = player === null ? '' : \`&player_id=\${player}\`;
            const res = await app.inject({ method: 'GET', url: \`/api/tags?questioner_type=\${QUIZ}\${identity}\` });
            return JSON.parse(res.body);
        };`,
        after: `/** The topics offered to an identity query; an empty one is a visitor with no GUID. */
        const offered = async (identity) => {
            const res = await app.inject({ method: 'GET', url: \`/api/tags?questioner_type=\${QUIZ}\${identity}\` });
            return JSON.parse(res.body);
        };
        const anonymously = '';
        const as = player => \`&player_id=\${player}\`;`,
    },
    {
        source: 'trivia-dota-2@be5a2f5a:server/tests/drafted-topics.test.js:29',
        errors: ['helper'],
        before: `/** The tags of the questions a sitting actually asked. */
        async function tagsAsked(sessionId, count) {

            const tags = [];
            for (let answered = 0; answered < count; answered++) {
                const question = await app.inject({ method: 'GET', url: \`/api/ask-question?session_id=\${sessionId}\` });
                tags.push(JSON.parse(question.body).tags);
                await app.inject({ method: 'GET', url: \`/api/answer-question?session_id=\${sessionId}&answer_idx=1\` });
            }
            return tags;
        }`,
        after: `import { sitQuestions } from './support/sittings.js';

        it('are the only topics they are asked about', async () => {
            const { asked } = await sitQuestions(app, \`questioner_type=\${QUIZ}&tags=\${encodeURIComponent(picked)}\`, 3);

            expect(asked.map(question => question.tags).filter(questionTags => !questionTags.includes(picked))).toEqual([]);
        });`,
    },
    {
        source: 'trivia-dota-2@be5a2f5a:server/tests/requeue.test.js:48',
        errors: ['helper'],
        before: `/** Marks these questions as asked and answered wrongly, without playing. */
        async function alreadyGotWrong(questions) {
            for (const question of questions) {
                await answeredStore.record(player, QUIZ, questionKey(question));
                await answeredStore.markAnswer(player, QUIZ, questionKey(question), false);
            }
        }`,
        after: `import { recordWrongAnswers } from './support/answered-questions.js';

        /** Marks these questions as asked and answered wrongly, without playing. */
        const alreadyGotWrong = questions =>
            recordWrongAnswers(answeredStore, player, QUIZ, questions.map(questionKey));`,
    },
    {
        source: 'trivia-dota-2@be5a2f5a:server/tests/results-repository.test.js:95',
        errors: ['helper'],
        before: `/** An in-memory repository holding three sittings across three days. */
        async function threeSittings() {
            const repository = new InMemoryResultsRepository();
            for (const sitting of [SITTING, EARLIER, LATER]) await repository.save(sitting);

            return repository;
        }`,
        after: `import { storeResults } from './support/results.js';

        /** An in-memory repository holding three sittings across three days. */
        async function threeSittings() {
            const repository = new InMemoryResultsRepository();
            await storeResults(repository, [SITTING, EARLIER, LATER]);
            return repository;
        }`,
    },
    {
        source: 'trivia-dota-2@be5a2f5a:server/tests/role-test-crediting.test.js:32',
        errors: ['helper', 'helper', 'helper'],
        before: `async function sitRoleTest(playerId, count = 10) {
            const app = handler.fastify;
            const identity = playerId === null ? '' : \`&player_id=\${playerId}\`;
            const start = await app.inject({
                method: 'GET',
                url: \`/api/?questioner_type=backend-developer\${identity}\`,
            });
            const body = JSON.parse(start.body);
            if (!body.gameInstanceMade) return body;

            const { sessionId } = body;

            const asked = [];
            for (let answeredSoFar = 0; answeredSoFar < count; answeredSoFar++) {
                const question = await app.inject({ method: 'GET', url: \`/api/ask-question?session_id=\${sessionId}\` });
                asked.push(JSON.parse(question.body).question);
                await app.inject({ method: 'GET', url: \`/api/answer-question?session_id=\${sessionId}&answer_idx=1\` });
            }
            return { ...body, asked, sessionId };
        }`,
        after: `import { sitQuestions } from './support/sittings.js';

        /** Sits the role test as this player, answering \`count\` questions. */
        async function sitRoleTest(playerId, count) {
            const { start, asked } = await sitQuestions(handler.fastify, \`questioner_type=backend-developer&player_id=\${playerId}\`, count);
            return { ...start, asked: asked.map(payload => payload.question) };
        }`,
    },
    {
        source: 'trivia-dota-2/frontend/test/features/role-track/role-track.test.ts:33',
        errors: ['helper'],
        before: `const branch = (
            id,
            label,
            questionerType,
            dependsOn = [],
            reached = UNPLAYED,
        ) => ({
            id,
            label,
            questionerType,
            dependsOn,
            built: true,
            lessonCount: 0,
            lessonsCompleted: 0,
            rating: reached,
            progress: { progress: reached.progress, complete: reached.progress >= reached.threshold && reached.threshold > 0 },
        });`,
        after: `const branch = (
            id,
            label,
            questionerType,
            dependsOn = [],
            reached = UNPLAYED,
            complete = false,
        ) => ({
            id,
            label,
            questionerType,
            dependsOn,
            built: true,
            lessonCount: 0,
            lessonsCompleted: 0,
            rating: reached,
            progress: { progress: reached.progress, complete },
        });`,
    },
    {
        source: 'trivia-dota-2/server/tests/lesson-gate-route.test.js:54',
        errors: ['helper'],
        before: `/**
        Marks each lesson complete for the player.
        */
        const completeLessons = async ids => {
            for (const id of ids) {
                await server.app.inject({ method: 'POST', url: \`/api/lessons/\${id}/progress?player_id=\${PLAYER}\`, payload: { completed: true } });
            }
        };`,
        after: `/**
        Marks each lesson complete for the player.
        */
        const completeLessons = async ids => {
            const completions = ids.map(id => server.app.inject({ method: 'POST', url: \`/api/lessons/\${id}/progress?player_id=\${PLAYER}\`, payload: { completed: true } }));
            await Promise.all(completions);
        };`,
    },
    {
        source: 'cacheing-strategies/test/logWriter.sizeBasedFlush.test.js:11',
        errors: ['helper'],
        before: `function makeWriter(bufferSize = 5, flushIntervalMs = 60000, bufferStrategy) {
          const written = [];
          const writeBuffer = new SizeBasedFlushBuffer(
            (items) => items.forEach((item) => written.push(item)),
            { bufferSize: 1 },
          );
          const logWriter = new LogWriter('app.log', {
            bufferSize,
            flushIntervalMs,
            bufferStrategy,
            writer: (filePath, data) => writeBuffer.add({ filePath, data }),
          });
          return { logWriter, writeBuffer, written };
        }`,
        after: `function makeWriter(bufferSize = 5, flushIntervalMs = 60000, bufferStrategy) {
          const written = [];
          const writeBuffer = new SizeBasedFlushBuffer(
            (items) => written.push(...items),
            { bufferSize: 1 },
          );
          const logWriter = new LogWriter('app.log', {
            bufferSize,
            flushIntervalMs,
            bufferStrategy,
            writer: (filePath, data) => writeBuffer.add({ filePath, data }),
          });
          return { logWriter, writeBuffer, written };
        }`,
    },
    {
        source: 'cacheing-strategies/test/cache/cacheAside.test.js:5',
        errors: ['helper'],
        before: `const { CacheAside } = require('../../src/cache/cacheAside');

        async function getFromCacheOrFetch(cache, key, fetchFn) {
          if (cache.has(key)) {
            return cache.get(key);
          }
          const value = await fetchFn(key);
          cache.set(key, value);
          return value;
        }`,
        after: `const { CacheAside, getFromCacheOrFetch } = require('../../src/cache/cacheAside');`,
    },
];

runRule('writing-tests/no-control-flow-in-helper', {
    valid: [
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
        'describe("x", () => { for (const c of cases) it(c.name, () => { expect(c.in).toBe(c.out); }); });',
        'it("x", () => { const pick = q => (q ? 1 : 2); expect(pick(1)).toBe(1); });',
        'const ORIGINAL = process.env.A; afterEach(() => { if (ORIGINAL === undefined) delete process.env.A; });',
    ],
    invalid: [
        ...cases.map(({ source, errors, before }) => ({
            name: `before: ${source}`,
            code: before,
            errors: errors.map(messageId => ({ messageId })),
        })),
        { code: 'function answer(q) { if (q.multi) return q.all; return q.one; }', errors: [{ messageId: 'helper', data: { kind: 'if' } }] },
        { code: 'const choose = q => q.multi ? q.all : q.one;', errors: [{ messageId: 'helper', data: { kind: 'ternary' } }] },
        { code: 'beforeEach(() => { if (process.env.CI) seed(); });', errors: [{ messageId: 'hook', data: { kind: 'if' } }] },
    ],
});
