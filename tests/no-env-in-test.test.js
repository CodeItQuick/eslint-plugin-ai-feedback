import { runRule } from './support/rule-tester.js';

/**
 * process.env in a test body, from real specs, each with the env stub that the rule message asks for.
 * trivia-dota-2@cbc15b78 made the fix in six server specs. score-histogram.test.js was deleted before that commit.
 */
const cases = [
    {
        source: 'trivia-dota-2@cbc15b78^:server/tests/answered-questions.test.js:106',
        errors: ['environment'],
        before: `const ORIGINAL_DATABASE_URL = process.env.DATABASE_URL;

        afterEach(() => {
            process.env.DATABASE_URL = ORIGINAL_DATABASE_URL;
            if (ORIGINAL_DATABASE_URL === undefined) delete process.env.DATABASE_URL;
        });

        describe('createAnsweredQuestions', () => {
            it('selects the in-memory store when DATABASE_URL is absent', () => {
                delete process.env.DATABASE_URL;

                expect(createAnsweredQuestions()).toBeInstanceOf(InMemoryAnsweredQuestions);
            });
        });`,
        after: `afterEach(() => vi.unstubAllEnvs());

        describe('createAnsweredQuestions', () => {
            it('selects the in-memory store when DATABASE_URL is absent', () => {
                vi.stubEnv('DATABASE_URL', undefined);

                expect(createAnsweredQuestions()).toBeInstanceOf(InMemoryAnsweredQuestions);
            });
        });`,
    },
    {
        source: 'trivia-dota-2@cbc15b78^:server/tests/player-tier.test.js:85',
        errors: ['environment'],
        before: `it('selects Postgres when DATABASE_URL names a database', () => {
            process.env.DATABASE_URL = UNREACHABLE;

            expect(createPlayerTier()).toBeInstanceOf(PostgresPlayerTier);
        });`,
        after: `it('selects Postgres when DATABASE_URL names a database', () => {
            vi.stubEnv('DATABASE_URL', UNREACHABLE);

            expect(createPlayerTier()).toBeInstanceOf(PostgresPlayerTier);
        });`,
    },
    {
        source: 'trivia-dota-2@cbc15b78^:server/tests/results-repository.test.js:65',
        errors: ['environment', 'environment'],
        before: `describe('createResultsRepository', () => {
            it('selects the in-memory store when DATABASE_URL is absent', () => {
                delete process.env.DATABASE_URL;

                expect(createResultsRepository()).toBeInstanceOf(InMemoryResultsRepository);
            });

            it('selects Postgres when DATABASE_URL names a database', () => {
                process.env.DATABASE_URL = UNREACHABLE;

                expect(createResultsRepository()).toBeInstanceOf(PostgresResultsRepository);
            });
        });`,
        after: `describe('createResultsRepository', () => {
            it('selects the in-memory store when DATABASE_URL is absent', () => {
                vi.stubEnv('DATABASE_URL', undefined);

                expect(createResultsRepository()).toBeInstanceOf(InMemoryResultsRepository);
            });

            it('selects Postgres when DATABASE_URL names a database', () => {
                vi.stubEnv('DATABASE_URL', UNREACHABLE);

                expect(createResultsRepository()).toBeInstanceOf(PostgresResultsRepository);
            });
        });`,
    },
    {
        source: 'trivia-dota-2@cbc15b78^:server/tests/session-snapshots.test.js:72',
        errors: ['environment'],
        before: `it('selects the in-memory store when DATABASE_URL is absent', () => {
            delete process.env.DATABASE_URL;

            expect(createSessionSnapshots()).toBeInstanceOf(InMemorySessionSnapshots);
        });`,
        after: `it('selects the in-memory store when DATABASE_URL is absent', () => {
            vi.stubEnv('DATABASE_URL', undefined);

            expect(createSessionSnapshots()).toBeInstanceOf(InMemorySessionSnapshots);
        });`,
    },
    {
        source: 'trivia-dota-2@5f3e099f^:server/tests/score-histogram.test.js:83',
        errors: ['environment'],
        before: `it('selects Postgres when DATABASE_URL names a database', () => {
            process.env.DATABASE_URL = UNREACHABLE;

            expect(createScoreHistogram()).toBeInstanceOf(PostgresScoreHistogram);
        });`,
        after: `afterEach(() => vi.unstubAllEnvs());

        it('selects Postgres when DATABASE_URL names a database', () => {
            vi.stubEnv('DATABASE_URL', UNREACHABLE);

            expect(createScoreHistogram()).toBeInstanceOf(PostgresScoreHistogram);
        });`,
    },
    {
        source: 'trivia-dota-2@cbc15b78^:server/tests/auth.test.js:205',
        errors: ['environment', 'environment', 'environment', 'environment'],
        before: `it('refuses a bad token on /api/ rather than serving the anonymous path', async () => {
            const { readyApp } = await import('./support/app.js');
            process.env.AUTH0_DOMAIN = 'tenant.example.com';
            process.env.AUTH0_AUDIENCE = AUDIENCE;
            const { fastify } = await readyApp();

            const response = await fastify.inject({
                method: 'GET',
                url: '/api/?questioner_type=security&player_id=a-guid',
                headers: { authorization: 'Bearer not-a-jwt' },
            });

            delete process.env.AUTH0_DOMAIN;
            delete process.env.AUTH0_AUDIENCE;
            expect(response.statusCode).toBe(401);
        });`,
        after: `afterEach(() => vi.unstubAllEnvs());

        it('refuses a bad token on /api/ rather than serving the anonymous path', async () => {
            const { readyApp } = await import('./support/app.js');
            vi.stubEnv('AUTH0_DOMAIN', 'tenant.example.com');
            vi.stubEnv('AUTH0_AUDIENCE', AUDIENCE);
            const { fastify } = await readyApp();

            const response = await fastify.inject({
                method: 'GET',
                url: '/api/?questioner_type=security&player_id=a-guid',
                headers: { authorization: 'Bearer not-a-jwt' },
            });

            expect(response.statusCode).toBe(401);
        });`,
    },
    {
        source: 'trivia-dota-2@cbc15b78^:server/tests/claim.test.js:158',
        errors: ['environment', 'environment'],
        before: `describe('the claim endpoint', () => {
            afterEach(() => {
                delete process.env.AUTH0_DOMAIN;
                delete process.env.AUTH0_AUDIENCE;
            });

            it('refuses a caller whose token does not verify', async () => {
                process.env.AUTH0_DOMAIN = 'tenant.example.com';
                process.env.AUTH0_AUDIENCE = 'https://quiz.example.com/api';
                const { fastify } = await readyApp();

                const response = await fastify.inject({
                    method: 'POST',
                    url: '/api/claim',
                    headers: { authorization: 'Bearer not-a-jwt' },
                    payload: { playerId: guid },
                });

                expect(response.statusCode).toBe(401);
            });
        });`,
        after: `afterEach(() => vi.unstubAllEnvs());

        describe('the claim endpoint', () => {
            it('refuses a caller whose token does not verify', async () => {
                vi.stubEnv('AUTH0_DOMAIN', 'tenant.example.com');
                vi.stubEnv('AUTH0_AUDIENCE', 'https://quiz.example.com/api');
                const { fastify } = await readyApp();

                const response = await fastify.inject({
                    method: 'POST',
                    url: '/api/claim',
                    headers: { authorization: 'Bearer not-a-jwt' },
                    payload: { playerId: guid },
                });

                expect(response.statusCode).toBe(401);
            });
        });`,
    },
    {
        source: 'https://github.com/vitejs/vite/blob/b021d811b97b565993924d8711a1162926ad4d52/packages/vite/src/node/__tests__/env.spec.ts#L58',
        errors: ['environment', 'environment', 'environment', 'environment'],
        before: `test('VITE_USER_NODE_ENV for dev behaviour in build', () => {
            const _nodeEnv = process.env.NODE_ENV
            process.env.NODE_ENV = 'production'
            loadEnv('testing', join(dirname, './env'))
            expect(process.env.VITE_USER_NODE_ENV).toBe('development')
            process.env.NODE_ENV = _nodeEnv
        })`,
        after: `afterEach(() => vi.unstubAllEnvs())

        test('VITE_USER_NODE_ENV for dev behaviour in build', () => {
            vi.stubEnv('NODE_ENV', 'production')
            loadEnv('testing', join(dirname, './env'))
            expect(process.env.VITE_USER_NODE_ENV).toBe('development')
        })`,
    },
    {
        source: 'https://github.com/vitejs/vite/blob/b021d811b97b565993924d8711a1162926ad4d52/packages/vite/src/node/__tests__/config.spec.ts#L2520',
        errors: ['environment'],
        before: `afterEach(() => {
            delete process.env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS
        })

        test('adds single host from __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS', async () => {
            process.env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS = 'example.com'
            const resolved = await resolveServerOptions(
                '/root',
                { allowedHosts: [] },
                logger,
            )
            expect(resolved.allowedHosts).toStrictEqual(['example.com'])
        })`,
        after: `afterEach(() => vi.unstubAllEnvs())

        test('adds single host from __VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS', async () => {
            vi.stubEnv('__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS', 'example.com')
            const resolved = await resolveServerOptions(
                '/root',
                { allowedHosts: [] },
                logger,
            )
            expect(resolved.allowedHosts).toStrictEqual(['example.com'])
        })`,
    },
    {
        source: 'https://github.com/yargs/yargs/blob/1c05d042541b6f1ec3a5f08e5be2897f8b34d9f3/test/command.mjs#L988',
        errors: ['environment', 'environment'],
        before: `it('preserves top-level envPrefix', () => {
            process.env.FUN_DIP_STICK = 'yummy';
            process.env.FUN_DIP_POWDER = 'true';
            yargs('eat')
                .env('FUN_DIP')
                .command(
                    'eat',
                    'Adult supervision recommended',
                    yargs => yargs.boolean('powder').exitProcess(false),
                    argv => {
                        argv.stick.should.equal('yummy');
                    }
                )
                .parse();
        });`,
        after: `afterEach(() => sinon.restore());

        it('preserves top-level envPrefix', () => {
            sinon.replace(process, 'env', { FUN_DIP_STICK: 'yummy', FUN_DIP_POWDER: 'true' });
            yargs('eat')
                .env('FUN_DIP')
                .command(
                    'eat',
                    'Adult supervision recommended',
                    yargs => yargs.boolean('powder').exitProcess(false),
                    argv => {
                        argv.stick.should.equal('yummy');
                    }
                )
                .parse();
        });`,
    },
];

runRule('writing-tests/no-env-in-test', {
    valid: [
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
        'it("x", () => { vi.stubEnv("A", "1"); expect(process.env.A).toBe("1"); });',
        'const A = process.env.A;',
    ],
    invalid: [
        ...cases.map(({ source, errors, before }) => ({
            name: `before: ${source}`,
            code: before,
            errors: errors.map(messageId => ({ messageId })),
        })),
        { code: 'it("x", () => { expect(read(process.env.HOME)).toBe(1); });', errors: 1 },
    ],
});
