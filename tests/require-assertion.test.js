import { afterCase, beforeCase, fixture, runRule } from './support/rule-tester.js';
import { cases } from './cases/require-assertion.js';

const SPEC = fixture('spec.test.js');
const LOGIN = 'import { login, openHome } from "./support/login.js"; ';

const valid = [
    ...cases.map(afterCase),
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
