import { runRule } from './support/rule-tester.js';

/**
 * Comparisons folded into a boolean assertion, from public MIT, Apache-2.0 and BSD test files, each with its fix.
 * The rule gives the `errors` message IDs for each `before`, and none for the `after`.
 */
const cases = [
    {
        source: 'https://github.com/spinnaker/spinnaker/blob/89a8767806fa6733911a201dafdbf87501e2d4a4/deck/packages/core/src/utils/uuid.service.spec.ts#L14',
        errors: ['folded'],
        before: `it('should generate a non-empty string', () => {
            expect(uuid).toBeTruthy();
            expect(isString(uuid)).toBe(true);
            expect(uuid.length > 0).toBe(true);
        });`,
        after: `it('should generate a non-empty string', () => {
            expect(uuid).toBeTruthy();
            expect(isString(uuid)).toBe(true);
            expect(uuid.length).toBeGreaterThan(0);
        });`,
    },
    {
        source: 'https://github.com/wzr1337/rsi.server/blob/bef7b7b54ebd114ef5f31b077f15f031993ca164/src/specs/base.spec.ts#L78',
        errors: ['folded'],
        before: `it("should return a list of albums /mediacontent/albums", (done) => {
            request(BASEURI + "/mediacontent/albums", { method: "GET" }, (error, response, body) => {
                if (error) {
                    console.log(error, response, body);
                }
                expect(JSON.parse(response.body).data.length > 0).toBeTruthy();
                done();
            });
        });`,
        after: `it("should return a list of albums /mediacontent/albums", (done) => {
            request(BASEURI + "/mediacontent/albums", { method: "GET" }, (error, response, body) => {
                if (error) {
                    console.log(error, response, body);
                }
                expect(JSON.parse(response.body).data.length).toBeGreaterThan(0);
                done();
            });
        });`,
    },
    {
        source: 'https://github.com/ivanvaladares/navimi/blob/ec69c16136e3ebefab9f46443efbd1d950c9dcee/src/csss.spec.ts#L176',
        errors: ['folded', 'folded'],
        before: `test('route css 2', (done) => {
            navimi_css.fetchCss(abortControllerMock, url).then(() => {
                navimi_css.insertCss(url, 'routeCss');

                const styles = document.getElementsByTagName('style');
                expect(styles.length).toBe(3);
                expect(styles[2].innerHTML.indexOf('.myRouteCssClass') > 0).toBeFalsy();
                expect(styles[2].innerHTML.indexOf('.myRoute2CssClass') > 0).toBeTruthy();
            });
        });`,
        after: `test('route css 2', (done) => {
            navimi_css.fetchCss(abortControllerMock, url).then(() => {
                navimi_css.insertCss(url, 'routeCss');

                const styles = document.getElementsByTagName('style');
                expect(styles.length).toBe(3);
                expect(styles[2].innerHTML.indexOf('.myRouteCssClass')).toBeLessThanOrEqual(0);
                expect(styles[2].innerHTML.indexOf('.myRoute2CssClass')).toBeGreaterThan(0);
            });
        });`,
    },
    {
        source: 'https://github.com/danielstjules/mocha.parallel/blob/7d097eb5146472384227ce78e08f1a8954517196/spec/spec.js#L16',
        errors: ['folded', 'folded'],
        before: `it('runs specs in parallel', function(done) {
            run(fixtures.delay, function(err, stdout, stderr) {
                if (err) return done(err);

                assert(!stderr.length);
                assert(stdout.indexOf('3 passing') !== -1);
                assert(stdout.indexOf('delays') !== -1);
                assertSubstrings(stdout, ['✓ test1', '✓ test2', '✓ test3']);

                done();
            });
        });`,
        after: `it('runs specs in parallel', function(done) {
            run(fixtures.delay, function(err, stdout, stderr) {
                if (err) return done(err);

                assert(!stderr.length);
                assert.match(stdout, /3 passing/);
                assert.match(stdout, /delays/);
                assertSubstrings(stdout, ['✓ test1', '✓ test2', '✓ test3']);

                done();
            });
        });`,
    },
    {
        source: 'https://github.com/pre63/exalted.future/blob/c436d3c2e30f510084ca30bbcea01cf0571936d6/specs/index.spec.js#L178',
        errors: ['folded'],
        before: `it('will be exactly 11', () => assert(Id(11).cata(fid) === 11))`,
        after: `it('will be exactly 11', () => assert.strictEqual(Id(11).cata(fid), 11))`,
    },
    {
        source: 'https://github.com/Deividy/frete/blob/8d6f341e424f9510577843aba2da75e397a6cd8f/frete.spec.js#L441',
        errors: ['folded', 'folded'],
        before: `it('sanity check services', () => {
            assert.strictEqual(frete.servicos.list.length, 338);

            assert(frete.servicos.search('CARTA registrAdA A VISTA').length === 1);
            assert(frete.servicos.search('SEDEX a vista')[0].codigo === '04014');
        });`,
        after: `it('sanity check services', () => {
            assert.strictEqual(frete.servicos.list.length, 338);

            assert.strictEqual(frete.servicos.search('CARTA registrAdA A VISTA').length, 1);
            assert.strictEqual(frete.servicos.search('SEDEX a vista')[0].codigo, '04014');
        });`,
    },
    {
        source: 'https://github.com/Leaflet/Leaflet/blob/fcecf38e383b7ce0e6924ff98d492a9e8f2ac181/spec/suites/dom/DomUtilSpec.js#L46',
        errors: ['folded'],
        before: `it('creates an p element with a div as parent', () => {
            const parent = DomUtil.create('div');
            expect(parent.children.length).to.equal(0);
            const child = DomUtil.create('p', 'test', parent);
            expect(child.parentNode === parent).to.be.true;
            expect(parent.children.length).to.equal(1);
        });`,
        after: `it('creates an p element with a div as parent', () => {
            const parent = DomUtil.create('div');
            expect(parent.children.length).to.equal(0);
            const child = DomUtil.create('p', 'test', parent);
            expect(child.parentNode).to.equal(parent);
            expect(parent.children.length).to.equal(1);
        });`,
    },
    {
        source: 'https://github.com/ladda-js/ladda/blob/5670c24d1775ae5eede760de1adcdaa828379822/src/builder.spec.js#L82',
        errors: ['folded'],
        before: `it('1000 calls is not slow', (done) => {
            const api = build(myConfig);
            const start = Date.now();
            const checkTimeConstraint = () => {
                expect(Date.now() - start < 1000).to.be.true;
                done();
            };
        });`,
        after: `it('1000 calls is not slow', (done) => {
            const api = build(myConfig);
            const start = Date.now();
            const checkTimeConstraint = () => {
                expect(Date.now() - start).to.be.below(1000);
                done();
            };
        });`,
    },
    {
        source: 'https://github.com/kootstra-rene/enge-js/blob/816bdc5df265b5cbb6d298186259faf989fcc8ae/code/psx/gte-latency.spec.js#L73',
        errors: ['folded'],
        before: `it(\`\${name}: a \${label} write before the command changes the result\`, async () => {
            const baseline = read_full_state();
            setup();
            gte.set(kind + reg, canary);
            gte.command(op);
            const sanity_pre = read_full_state();
            expect(JSON.stringify(baseline) !== JSON.stringify(sanity_pre)).to.be.true;
        });`,
        after: `it(\`\${name}: a \${label} write before the command changes the result\`, async () => {
            const baseline = read_full_state();
            setup();
            gte.set(kind + reg, canary);
            gte.command(op);
            const sanity_pre = read_full_state();
            expect(sanity_pre).to.not.deep.equal(baseline);
        });`,
    },
    {
        source: 'https://github.com/Baqend/js-sdk/blob/b9150f7f4fcf465a3d01a9e6b073eb298000df3b/spec/file.spec.js#L959',
        errors: ['folded'],
        before: `it('should be loaded', function () {
            var file = new rootDb.File(pngFile.id);
            return file.loadMetadata().then(function () {
                expect(file !== pngFile).to.be.true;
                expect(file.eTag).eql(pngFile.eTag);
            });
        });`,
        after: `it('should be loaded', function () {
            var file = new rootDb.File(pngFile.id);
            return file.loadMetadata().then(function () {
                expect(file).to.not.equal(pngFile);
                expect(file.eTag).eql(pngFile.eTag);
            });
        });`,
    },
];

runRule('writing-tests/no-folded-comparison', {
    valid: [
        'it("x", () => { expect(a).toBe(b); });',
        'it("x", () => { expect(a === b).toBe(c); });',
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
    ],
    invalid: [
        { code: 'it("x", () => { expect(a === b).toBe(true); });', errors: 1 },
        { code: 'it("x", () => { assert(a > 2); });', errors: 1 },
        { code: 'it("x", () => { expect(a !== b).to.be.true; });', errors: 1 },
        { code: 'it("x", () => { assert.equal(a < b, false); });', errors: 1 },
        ...cases.map(({ source, errors, before }) => ({ name: `before: ${source}`, code: before, errors: errors.map(messageId => ({ messageId })) })),
    ],
});
