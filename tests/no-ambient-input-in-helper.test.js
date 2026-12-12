import { runRule } from './support/rule-tester.js';

/**
 * A real clock or random draw in real test-file helpers and hooks, each with a fix.
 * The rule gives the `errors` message IDs for each `before`, and none for the `after`.
 */
const cases = [
    {
        source: 'cacheing-strategies/test/cache/refreshAheadCache.test.js:4',
        errors: ['clock'],
        before: `function makeCache(mockFn, { ttlMs = 1000, refreshThreshold = 0.75, now = () => Date.now() } = {}) {
          return new RefreshAheadCache(mockFn, { ttlMs, refreshThreshold, now });
        }`,
        after: `beforeEach(() => jest.useFakeTimers({ now: 0 }));
        afterEach(() => jest.useRealTimers());

        function makeCache(mockFn, { ttlMs = 1000, refreshThreshold = 0.75, now = () => Date.now() } = {}) {
          return new RefreshAheadCache(mockFn, { ttlMs, refreshThreshold, now });
        }`,
    },
    {
        source: 'https://github.com/angular-schule/angular-cli-ghpages/blob/312a814972220d98d5edeaa494a50d53a836792b/src/engine/engine-filesystem.spec.ts#L34',
        errors: ['clock', 'random'],
        before: `beforeEach(async () => {
          // Create a unique temp directory for each test
          const tmpBase = os.tmpdir();
          const uniqueDir = \`angular-cli-ghpages-test-\${Date.now()}-\${Math.random().toString(36).substring(7)}\`;
          testDir = path.join(tmpBase, uniqueDir);
          await fs.mkdir(testDir, { recursive: true });
        });`,
        after: `beforeEach(async () => {
          // Create a unique temp directory for each test
          testDir = await fs.mkdtemp(path.join(os.tmpdir(), 'angular-cli-ghpages-test-'));
        });`,
    },
    {
        source: 'https://github.com/rokucommunity/vscode-brightscript-language/blob/dd0cb5cd8a46364a159a8f9955e0144048d6d2e9/src/extension.spec.ts#L316',
        errors: ['clock', 'random'],
        before: `beforeEach(() => {
            tempDir = path.join(os.tmpdir(), \`extension-spec-jsdebug-\${Date.now()}-\${Math.random().toString(36).slice(2)}\`);
            rootDir = path.join(tempDir, 'root');
            guessedStagingDir = path.join(tempDir, 'staging-guess');
            actualStagingDir = path.join(tempDir, 'staging-actual');
        });`,
        after: `beforeEach(() => {
            tempDir = fsExtra.mkdtempSync(path.join(os.tmpdir(), 'extension-spec-jsdebug-'));
            rootDir = path.join(tempDir, 'root');
            guessedStagingDir = path.join(tempDir, 'staging-guess');
            actualStagingDir = path.join(tempDir, 'staging-actual');
        });`,
    },
    {
        source: 'https://github.com/climateinteractive/SDEverywhere/blob/9e73220548a7f5eb1a80c4ddfbf8afa8545781bb/packages/build/src/build/impl/watch-paths.spec.ts#L165',
        errors: ['clock'],
        before: `function writeTestFile(path, content = '') {
          const fullPath = join(tempDir, path)
          mkdirSync(join(tempDir, dirname(path)), { recursive: true })
          writeFileSync(fullPath, content)
          // Update file timestamps to ensure change is detected
          const now = new Date()
          utimesSync(fullPath, now, now)
        }`,
        after: `let writes = 0

        function writeTestFile(path, content = '') {
          const fullPath = join(tempDir, path)
          mkdirSync(join(tempDir, dirname(path)), { recursive: true })
          writeFileSync(fullPath, content)
          // Move each write one second later, so that the watcher sees a change
          writes += 1
          const stamp = new Date(Date.UTC(2020, 0, 1, 0, 0, writes))
          utimesSync(fullPath, stamp, stamp)
        }`,
    },
    {
        source: 'https://github.com/calebboyd/redis-x-stream/blob/a86a016b6a8fdc59a030aef9bc47e3ce420bdb6e/src/xread.spec.ts#L29',
        errors: ['random'],
        before: `beforeEach(() => {
          prefix = Math.random().toString(36).slice(6) + '_'
          reader = new Redis()
        })`,
        after: `let run = 0
        beforeEach(() => {
          run += 1
          prefix = \`xread\${run}_\`
          reader = new Redis()
        })`,
    },
    {
        source: 'https://github.com/Azure/static-web-apps-cli/blob/85849a49178a72885fff599c2e0fbc6e4797d9db/src/core/ssl.spec.ts#L43',
        errors: ['clock', 'clock'],
        before: `beforeAll(async () => {
            const certificate = forge.pki.createCertificate();
            certificate.publicKey = forge.pki.publicKeyFromPem(keys.publicKey);
            certificate.serialNumber = "01";
            certificate.validity.notBefore = new Date();
            certificate.validity.notAfter = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
        });`,
        after: `beforeAll(async () => {
            const certificate = forge.pki.createCertificate();
            certificate.publicKey = forge.pki.publicKeyFromPem(keys.publicKey);
            certificate.serialNumber = "01";
            certificate.validity.notBefore = new Date("2020-01-01T00:00:00Z");
            certificate.validity.notAfter = new Date("2099-01-01T00:00:00Z");
        });`,
    },
    {
        source: 'https://github.com/Eppo-exp/js-sdk-common/blob/2251bf5016805d50b5514c4bd9e986e08aadb93a/src/evaluator.spec.ts#L21',
        errors: ['clock', 'clock'],
        before: `beforeEach(() => {
            configDetails = {
                configEnvironment: {
                    name: 'Test',
                },
                configFetchedAt: new Date().toISOString(),
                configPublishedAt: new Date().toISOString(),
                configFormat: FormatEnum.CLIENT,
            };
        });`,
        after: `beforeEach(() => {
            configDetails = {
                configEnvironment: {
                    name: 'Test',
                },
                configFetchedAt: '2024-01-01T00:00:00.000Z',
                configPublishedAt: '2024-01-01T00:00:00.000Z',
                configFormat: FormatEnum.CLIENT,
            };
        });`,
    },
    {
        source: 'https://github.com/JsCommunity/make-error/blob/862b523b122522ccdd6acbc9e19228b823070a6b/index.spec.js#L32',
        errors: ['random'],
        before: `function randomString() {
          return Math.random().toString(36).slice(2);
        }`,
        after: `var strings = 0;

        function randomString() {
          strings += 1;
          return "string-" + strings;
        }`,
    },
    {
        source: 'https://github.com/dc-js/dc.js/blob/6a069aa93b0e5244f1a8e8ace54f820f13542e5a/spec/filter-dates-spec.js#L77',
        errors: ['random'],
        before: `// Create a Random Date
        function randomDate (start, end) {
            const d = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
            d.setUTCHours(0, 0, 0, 0);
            return d;
        }`,
        // Jasmine removes a spy after each spec.
        after: `beforeEach(() => spyOn(Math, 'random').and.returnValue(0.5));

        // Create a Random Date
        function randomDate (start, end) {
            const d = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
            d.setUTCHours(0, 0, 0, 0);
            return d;
        }`,
    },
    {
        source: 'https://github.com/blake-simpson/expo-jwt/blob/06eea2960e6ec5a17ffa6e0f7132aafe0e6fa2c9/specs/verifier.spec.ts#L12',
        errors: ['clock'],
        before: `beforeEach(() => {
            currentTime = Date.parse(new Date().toString()) / 1000;
            futureTime = currentTime + 60;
            pastTime = currentTime - 60;
        });`,
        after: `beforeEach(() => {
            jest.useFakeTimers();
            jest.setSystemTime(new Date('2020-01-01T00:00:00Z'));
            currentTime = Date.parse(new Date().toString()) / 1000;
            futureTime = currentTime + 60;
            pastTime = currentTime - 60;
        });

        afterEach(() => jest.useRealTimers());`,
    },
];

runRule('writing-tests/no-ambient-input-in-helper', {
    valid: [
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
        'it("x", () => { expect(Date.now()).toBe(0); });',
        'const NOW = Date.now();',
    ],
    invalid: [
        ...cases.map(({ source, errors, before }) => ({
            name: `before: ${source}`,
            code: before,
            errors: errors.map(messageId => ({ messageId })),
        })),
        { code: 'const stamp = () => new Date();', errors: [{ messageId: 'clock' }] },
        { code: 'beforeEach(() => { seed = Math.random(); });', errors: [{ messageId: 'random' }] },
    ],
});
