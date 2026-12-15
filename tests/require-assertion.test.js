import { beforeCase, fixture, runRule } from './support/rule-tester.js';

const jsx = { parserOptions: { ecmaFeatures: { jsx: true } } };

/**
 * Real tests with no assertion, each with a fix.
 * The rule gives the `errors` message IDs for each `before`, and none for the `after`.
 */
const cases = [
    {
        source: 'kody-katas/typescript/tests/index.test.ts:4',
        errors: ['unasserted'],
        before: `import {GildedRose} from '../src';

        describe('test', () => {
            it('should add 1 + 2', () => {
                const rose = new GildedRose();
                rose.updateQuality();
            });
        });`,
        after: `import {GildedRose} from '../src';

        describe('test', () => {
            it('should add 1 + 2', () => {
                const rose = new GildedRose();
                expect(rose.updateQuality()).toEqual([]);
            });
        });`,
    },
    {
        source: 'PokerHandRangeRubyReact@6792e07a:frontend/test/MainPage/Board/StateUpdate.spec.js:15',
        errors: ['unasserted'],
        before: `describe("State Update Functions", () => {
          test(" generate CardBoard when given returns a card clone", () => {

          });
        });`,
        after: `describe("State Update Functions", () => {
          test(" generate CardGrid generates an empty object when given an empty range", () => {
            const PreflopRanges = JSON.parse(JSON.stringify(initialState.ranges));
            const Position = initialState.mode.isIP;
            const newCardGrid = generateCardGrid(PreflopRanges, Position);

            expect(newCardGrid).toStrictEqual({});
          });
        });`,
    },
    {
        source: 'PokerHandRangeRubyReact@58dae624:frontend/test/Board.spec.js:40',
        errors: ['unasserted'],
        before: `test("Clicking a button doesn't throw an error", () => {

        });`,
        after: `test("board renders with a green card-button object when selected", () => {

            const enzymeWrapper = mount(setup(jest.fn, ['AA']));
            expect(enzymeWrapper.find('AA').hasClass('green card-button')).toBe(true);
        });`,
        languageOptions: jsx,
    },
    {
        source: 'https://github.com/facebook/create-react-app/blob/2c45a3cbe414b8ac7ce7586262846ef92b0bdaa0/packages/cra-template/template/src/App.test.js#L5',
        errors: ['unasserted'],
        before: `it('renders without crashing', () => {
          const div = document.createElement('div');
          ReactDOM.render(<App />, div);
          ReactDOM.unmountComponentAtNode(div);
        });`,
        after: `test('renders learn react link', () => {
          const { getByText } = render(<App />);
          const linkElement = getByText(/learn react/i);
          expect(linkElement).toBeInTheDocument();
        });`,
        languageOptions: jsx,
    },
    {
        source: 'https://github.com/ioBroker/ioBroker.zigbee/blob/289a7aede5c0d36cb87e04cbbdbe1148fef8080c/test/deviceInfo.test.js#L101',
        errors: ['unasserted'],
        before: `it('does not throw while a device is leaving', async () => {
            const adapter = mkAdapter(
                [deviceObject(GONE_ADID, 'Flur - Sensor', 'TS0011')],
                {}, // herdsman no longer knows the device
            );

            await adapter.getDeviceInformation();
        });`,
        after: `it('does not throw while a device is leaving', async () => {
            const adapter = mkAdapter(
                [deviceObject(GONE_ADID, 'Flur - Sensor', 'TS0011')],
                {}, // herdsman no longer knows the device
            );

            await assert.doesNotReject(adapter.getDeviceInformation());
        });`,
    },
    {
        source: 'https://github.com/js-dxtools/webpack-validator/blob/f0721d17bbd1c957f3d73aeb7454edbe18907f1e/src/index.test.js#L76',
        errors: ['unasserted'],
        before: `it('throws when the project is using webpack 2', () => {
          const dir = path.resolve('./test/version-validation/fail')
          process.chdir(dir)
          try {
            validate({ entry: './here.js', output: { filename: 'bundle.js' } })
            throw new Error(\`validate should throw when cwd is: \${dir}\`)
          } catch (error) {
            if (error.message.indexOf('version 2') === -1) {
              throw error
            }
          }
        })`,
        after: `it('throws when the project is using webpack 2', () => {
          const dir = path.resolve('./test/version-validation/fail')
          process.chdir(dir)
          assert.throws(() => validate({ entry: './here.js', output: { filename: 'bundle.js' } }), /version 2/)
        })`,
    },
    {
        source: 'https://github.com/searlsco/prove_it/blob/74d77e9427628c33011360e39404ca68c9544579/test/io.test.js#L83',
        errors: ['unasserted'],
        before: `it('does not throw if directory exists', () => {
          ensureDir(tmpDir)
        })`,
        after: `it('does not throw if directory exists', () => {
          assert.doesNotThrow(() => ensureDir(tmpDir))
        })`,
    },
    {
        source: 'https://github.com/bettimms/multi-gekko/blob/8e34f966a6e2ceeb89aeb4fbf224efff65f9d3b8/src/generator.test.js#L18',
        errors: ['unasserted'],
        before: `it("should update package.json with new scripts", () => {
            const result = generator.run();
            console.log(result);
        });`,
        after: `it("should update package.json with new scripts", () => {
            const result = generator.run();
            expect(result).toBeTruthy();
        });`,
    },
    {
        source: 'https://github.com/okfn/timemapper/blob/5277672c5a3d61f1f910dfad6b6e7e197c4d78be/test/app.test.js#L181',
        errors: ['unasserted'],
        before: `// TODO: ...
        it('Delete not allowed', function() {
        });`,
        // Mocha runs a test with no callback as pending, so the report says that it is not written yet.
        after: `// TODO: ...
        it('Delete not allowed');`,
    },
    {
        source: 'https://github.com/ali-sdk/ali-oss/blob/91076880e00ba569533518f40ab7ebbdb0378c6a/test/node/object.test.js#L416',
        errors: ['unasserted'],
        before: `it('should set custom Content-MD5 and ignore case', async () => {
          const name = \`test-md5-\${Date.now()}.js\`;
          const fileName = await utils.createTempFile(name, 1024 * 4);
          const MD5Value = crypto.createHash('md5').update(fs.readFileSync(fileName)).digest('base64');
          await store.put(name, fileName, {
            headers: {
              'Content-MD5': MD5Value
            }
          });
        });`,
        after: `it('should set custom Content-MD5 and ignore case', async () => {
          const name = \`test-md5-\${Date.now()}.js\`;
          const fileName = await utils.createTempFile(name, 1024 * 4);
          const MD5Value = crypto.createHash('md5').update(fs.readFileSync(fileName)).digest('base64');
          const result = await store.put(name, fileName, {
            headers: {
              'Content-MD5': MD5Value
            }
          });
          assert.equal(result.res.status, 200);
        });`,
    },
];

const SPEC = fixture('spec.test.js');
const LOGIN = 'import { login, openHome } from "./support/login.js"; ';

const valid = [
    ...cases.map(({ source, after, languageOptions = {} }) => ({ name: `after: ${source}`, code: after, languageOptions })),
    'it("x", () => { expect(1).toBe(1); });',
    'it("x", () => { assert.equal(1, 1); });',
    'it("x", () => { expectSaved(row); });',
    'it("x", () => { nodeAssert.ok(a); });',
    'it("x", () => { a.should.equal(1); });',
    'test.todo("later")',
    'it("x", () => { Should(game.isPlayable()).equal(false); });',
    'function check(row) { expect(row.id).toBe(1); } it("x", () => { check(load()); });',
    'it("x", () => { verify(load()); }); const verify = row => { assert.ok(row); };',
    { code: `${LOGIN}test("x", async ({ page }) => { await login(page); });`, filename: SPEC },
    'it("x", function (done) { let count = 0; emitter.on("data", () => { if (++count === 2) done(); }); });',
];

const invalid = [
    ...cases.map(beforeCase),
    { code: 'it("x", () => { run(); });', errors: [{ messageId: 'unasserted' }] },
    { code: 'function run() { load(); } it("x", () => { run(); });', errors: [{ messageId: 'unasserted' }] },
    { code: `${LOGIN}test("x", async ({ page }) => { await openHome(page); });`, filename: SPEC, errors: [{ messageId: 'unasserted' }] },
    { code: 'it("x", done => { load(err => { if (err) return done(err); done(); }); });', errors: [{ messageId: 'unasserted' }] },
];

runRule('writing-tests/require-assertion', { valid, invalid });
