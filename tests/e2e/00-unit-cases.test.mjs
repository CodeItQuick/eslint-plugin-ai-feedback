// The sources of the validator's unit suite, validate-tests.test.mjs.
// These cases ran through the validator and the plugin until the validator was
// deprecated. Each expected result is what both gave then: the exit status and
// every finding of every kind.
import { describe } from 'node:test';
import { check } from './lint-cli.mjs';

const inTest = body => `it('does one thing', () => {\n${body}\n});\n`;
const one = source => ({ 's.test.ts': source });

describe('validator unit cases', () => {
    const CONTROL_FLOW = {
        'if': ['if (ready) expect(a).toBe(1);', { status: 1, findings: ['controlFlow s.test.ts:2'] }],
        'switch': ['switch (kind) { case 1: go(); }\nexpect(a).toBe(1);', { status: 1, findings: ['controlFlow s.test.ts:2'] }],
        'try/catch': ['try { parse(bad); } catch (error) { expect(error).toBe(1); }', { status: 1, findings: ['controlFlow s.test.ts:2'] }],
        'ternary': ['expect(score).toBe(reversed ? 2 : 4);', { status: 1, findings: ['controlFlow s.test.ts:2'] }],
        '|| fallback': ['expect(a || b).toBe(1);', { status: 1, findings: ['controlFlow s.test.ts:2'] }],
        '?? fallback': ['expect(a ?? b).toBe(1);', { status: 1, findings: ['controlFlow s.test.ts:2'] }],
        'for': ['for (const x of xs) expect(x).toBe(1);', { status: 1, findings: ['controlFlow s.test.ts:2'] }],
        'while': ['while (more()) next();\nexpect(a).toBe(1);', { status: 1, findings: ['controlFlow s.test.ts:2'] }],
        'forEach': ['xs.forEach(x => expect(x).toBe(1));', { status: 1, findings: ['controlFlow s.test.ts:2'] }],
    };
    const controlFlowCases = Object.entries(CONTROL_FLOW);
    for (const [name, [body, expected]] of controlFlowCases) {
        const title = `${name} inside a test body`;
        check(title, () => {
            const source = inTest(body);
            const files = one(source);
            return { files, expected };
        });
    }

    check('an if and its else', () => {
        const source = inTest('if (ready) go();\nelse stop();\nexpect(a).toBe(1);');
        const files = one(source);
        const expected = { status: 1, findings: ['controlFlow s.test.ts:2', 'controlFlow s.test.ts:3'] };
        return { files, expected };
    });
    check('a loop in a describe body around the tests', () => {
        const files = one("describe('banks', () => {\n    for (const bank of banks) {\n        it(bank.name, () => { expect(bank).toBe(1); });\n    }\n});\n");
        const expected = { status: 0, findings: [] };
        return { files, expected };
    });
    check('control flow in a module-level helper', () => {
        const value = 'function answer(question) {\n    if (question.likert) return 3;\n    return 0;\n}\n' + inTest('expect(answer(q)).toBe(0);');
        const files = one(value);
        const expected = { status: 0, findings: ['helper s.test.ts:2'] };
        return { files, expected };
    });
    check('a typed arrow helper', () => {
        const files = one('const choose: Strategy = question => question.likert ? 3 : 0;\n');
        const expected = { status: 0, findings: ['helper s.test.ts:1'] };
        return { files, expected };
    });
    check('an object type on a helper parameter', () => {
        const files = one('function order(ordered: ReadonlyArray<{ factor: string }>) {\n    if (ordered.length) return 1;\n}\n');
        const expected = { status: 0, findings: ['helper s.test.ts:2'] };
        return { files, expected };
    });
    check('keywords inside comments and strings', () => {
        const source = inTest("// if (x) this would branch\nexpect(label).toBe('if (x) or y || z');");
        const files = one(source);
        const expected = { status: 0, findings: [] };
        return { files, expected };
    });
    check('a Playwright body after a destructured parameter', () => {
        const files = one("test('opens', async ({ page }) => {\n    if (await page.isVisible()) await expect(page).toHaveTitle('x');\n});\n");
        const expected = { status: 1, findings: ['controlFlow s.test.ts:2'] };
        return { files, expected };
    });
    check('a test with a function callback', () => {
        const files = one("it('opens', function () {\n    if (open) expect(a).toBe(1);\n});\n");
        const expected = { status: 1, findings: ['controlFlow s.test.ts:2'] };
        return { files, expected };
    });
    check('a test with an expression body', () => {
        const files = one("it('scores', () => expect(a || b).toBe(1));\n");
        const expected = { status: 1, findings: ['controlFlow s.test.ts:1'] };
        return { files, expected };
    });
    check('a regex .test( call', () => {
        const source = inTest('expect(/^Maps/.test(description)).toBe(true);');
        const files = one(source);
        const expected = { status: 0, findings: [] };
        return { files, expected };
    });
    check('test.skip with a condition inside a test', () => {
        const files = one("test('a survey', async ({ page }) => {\n    test.skip(likert === undefined, 'no survey');\n    await expect(page).toHaveTitle('x');\n});\n");
        const expected = { status: 0, findings: [] };
        return { files, expected };
    });

    const WEAK = {
        'toBeDefined()': ['expect(session).toBeDefined();', { status: 0, findings: ['weak s.test.ts:2'] }],
        'toBeTruthy()': ['expect(session).toBeTruthy();', { status: 0, findings: ['weak s.test.ts:2'] }],
        'toBeFalsy()': ['expect(session).toBeFalsy();', { status: 0, findings: ['weak s.test.ts:2'] }],
        'expect(typeof …)': ["expect(typeof session).toBe('object');", { status: 0, findings: ['weak s.test.ts:2'] }],
        'length > 0': ['expect(list.length).toBeGreaterThan(0);', { status: 0, findings: ['weak s.test.ts:2'] }],
        'chai ok/exist': ['expect(session).to.be.ok;', { status: 0, findings: ['weak s.test.ts:2'] }],
    };
    const weakCases = Object.entries(WEAK);
    for (const [name, [line, expected]] of weakCases) {
        const title = `weak: ${name}`;
        check(title, () => {
            const source = inTest(line);
            const files = one(source);
            return { files, expected };
        });
    }

    const AMBIENT = {
        'Date.now()': ['session.createdAt = Date.now();\nexpect(store.size).toBe(1);', { status: 1, findings: ['ambient s.test.ts:2'] }],
        'new Date()': ['session.createdAt = new Date();\nexpect(store.size).toBe(1);', { status: 1, findings: ['ambient s.test.ts:2'] }],
        'Math.random()': ['const pick = Math.random();\nexpect(store.size).toBe(1);', { status: 1, findings: ['ambient s.test.ts:2'] }],
    };
    const ambientCases = Object.entries(AMBIENT);
    for (const [name, [body, expected]] of ambientCases) {
        const title = `ambient: ${name}`;
        check(title, () => {
            const source = inTest(body);
            const files = one(source);
            return { files, expected };
        });
    }

    check('the clock under fake timers', () => {
        const value = 'beforeEach(() => vi.useFakeTimers());\n' + inTest('session.createdAt = Date.now();\nexpect(store.size).toBe(1);');
        const files = one(value);
        const expected = { status: 1, findings: ['leak s.test.ts:1'] };
        return { files, expected };
    });
    check('a fixed date', () => {
        const source = inTest("session.createdAt = new Date('2026-11-01');\nexpect(store.size).toBe(1);");
        const files = one(source);
        const expected = { status: 0, findings: [] };
        return { files, expected };
    });
    check('the random draw under a spy', () => {
        const value = "beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(0));\n" + inTest('const pick = Math.random();\nexpect(pick).toBe(0);');
        const files = one(value);
        const expected = { status: 1, findings: ['leak s.test.ts:1'] };
        return { files, expected };
    });
    check('fake timers and the random draw', () => {
        const value = 'beforeEach(() => vi.useFakeTimers());\n' + inTest('const pick = Math.random();\nexpect(store.size).toBe(1);');
        const files = one(value);
        const expected = { status: 1, findings: ['ambient s.test.ts:3', 'leak s.test.ts:1'] };
        return { files, expected };
    });
    check('ambient state outside a test', () => {
        const value = 'const STARTED = Date.now();\n' + inTest('expect(STARTED).toBe(1);');
        const files = one(value);
        const expected = { status: 0, findings: [] };
        return { files, expected };
    });
    check('waitForTimeout inside a test', () => {
        const files = one("test('answers', async ({ page }) => {\n    await page.waitForTimeout(600);\n    await expect(page).toHaveTitle('x');\n});\n");
        const expected = { status: 1, findings: ['sleep s.test.ts:2'] };
        return { files, expected };
    });
    check('setTimeout inside a test', () => {
        const source = inTest('await new Promise(resolve => setTimeout(resolve, 1_500));\nexpect(a).toBe(1);');
        const files = one(source);
        const expected = { status: 1, findings: ['sleep s.test.ts:2'] };
        return { files, expected };
    });
    check('setTimeout under fake timers', () => {
        const value = 'beforeEach(() => vi.useFakeTimers());\n' + inTest('setTimeout(tick, 1_000);\nexpect(a).toBe(1);');
        const files = one(value);
        const expected = { status: 1, findings: ['leak s.test.ts:1'] };
        return { files, expected };
    });
    check('waitForTimeout under fake timers', () => {
        const files = one("beforeEach(() => vi.useFakeTimers());\ntest('answers', async ({ page }) => {\n    await page.waitForTimeout(600);\n    await expect(page).toHaveTitle('x');\n});\n");
        const expected = { status: 1, findings: ['leak s.test.ts:1', 'sleep s.test.ts:3'] };
        return { files, expected };
    });
    check('a test with no assertion', () => {
        const source = inTest('store.create(1);');
        const files = one(source);
        const expected = { status: 1, findings: ['unasserted s.test.ts:1'] };
        return { files, expected };
    });
    check('an assertion word in a comment', () => {
        const source = inTest('// expect(a).toBe(1)\nstore.create(1);');
        const files = one(source);
        const expected = { status: 1, findings: ['unasserted s.test.ts:1'] };
        return { files, expected };
    });

    const ASSERTING = {
        'expect': ['expect(a).toBe(1);', { status: 0, findings: [] }],
        'expect.poll': ['await expect.poll(() => a).toBe(1);', { status: 0, findings: [] }],
        'node assert': ['assert.equal(a, 1);', { status: 0, findings: [] }],
        'a helper named for an assertion': ['expectScore(page, 3);', { status: 0, findings: [] }],
        'chai should': ['a.should.equal(1);', { status: 0, findings: [] }],
    };
    const assertingCases = Object.entries(ASSERTING);
    for (const [name, [body, expected]] of assertingCases) {
        const title = `asserts with ${name}`;
        check(title, () => {
            const source = inTest(body);
            const files = one(source);
            return { files, expected };
        });
    }

    const FOLDED = [
        ['expect(a === b).toBe(true);', { status: 1, findings: ['folded s.test.ts:2'] }],
        ['expect(a !== b).toBe(false);', { status: 1, findings: ['folded s.test.ts:2'] }],
        ['expect(a > b).toBeTruthy();', { status: 1, findings: ['folded s.test.ts:2', 'weak s.test.ts:2'] }],
        ['expect(a <= b).not.toEqual(false);', { status: 1, findings: ['folded s.test.ts:2'] }],
        ['assert(a === b);', { status: 1, findings: ['folded s.test.ts:2'] }],
        ['assert.ok(a < b);', { status: 1, findings: ['folded s.test.ts:2'] }],
        ['expect(a).toBe(b);', { status: 0, findings: [] }],
        ['expect(count(a === b)).toBe(true);', { status: 0, findings: [] }],
        ['expect(xs.filter(x => x)).toEqual([]);', { status: 0, findings: [] }],
        ['expect(a === b).toEqual(answer);', { status: 0, findings: [] }],
        ["assert.equal(total, 3, 'a < b');", { status: 0, findings: [] }],
    ];
    for (const [line, expected] of FOLDED) {
        const title = `folded or not: ${line}`;
        check(title, () => {
            const source = inTest(line);
            const files = one(source);
            return { files, expected };
        });
    }

    check('one test body written twice', () => {
        const files = one("it('first', () => {\n    expect(a).toBe(1);\n});\nit('second', () => {\n    expect(a).toBe(1); // the same\n});\n");
        const expected = { status: 1, findings: ['twice s.test.ts:4'] };
        return { files, expected };
    });
    check('two test bodies that differ in a literal', () => {
        const files = one("it('first', () => {\n    expect(a).toBe('x');\n});\nit('second', () => {\n    expect(a).toBe('y');\n});\n");
        const expected = { status: 0, findings: [] };
        return { files, expected };
    });
    check('one test body in two files', () => {
        const agileSource = inTest('expect(bank).toHaveLength(400);');
        const devopsSource = inTest('expect(bank).toHaveLength(400);');
        const files = { 'agile.test.ts': agileSource, 'devops.test.ts': devopsSource };
        const expected = { status: 0, findings: [] };
        return { files, expected };
    });
    check('a helper renamed in its second spec file', () => {
        const files = {
            'a.test.ts': 'function startQuiz(page) {\n    return page.click("#start");\n}\n',
            'b.test.ts': 'function beginQuiz(page) {\n    // the same, renamed\n    return page.click("#start");\n}\n',
        };
        const expected = { status: 1, findings: ['copied a.test.ts', 'copied b.test.ts'] };
        return { files, expected };
    });
    check('a constant that differs only in its string', () => {
        const files = { 'a.test.ts': "const HOST = 'http://a';\n", 'b.test.ts': "const HOST = 'http://b';\n" };
        const expected = { status: 0, findings: [] };
        return { files, expected };
    });
    check('a constant computed from imports', () => {
        const files = {
            'a.test.js': 'const require = createRequire(import.meta.url);\nconst bank = [...juniorQuestions];\n',
            'b.test.js': 'const require = createRequire(import.meta.url);\nconst bank = [...juniorQuestions];\n',
        };
        const expected = { status: 0, findings: [] };
        return { files, expected };
    });
    check('one helper name with two bodies', () => {
        const files = {
            'a.test.js': 'async function sit(count) {\n    return count;\n}\n',
            'b.test.js': 'async function sit(playerId, count) {\n    return [playerId, count];\n}\n',
        };
        const expected = { status: 0, findings: ['sameName a.test.js', 'sameName b.test.js'] };
        return { files, expected };
    });
    check('an expected value imported from src and from support', () => {
        const value = "import { LIMIT } from '../src/caps.js';\nimport { HOST } from './support/api';\n" + inTest('expect(cap).toBe(LIMIT);\nexpect(url).toBe(HOST);');
        const files = one(value);
        const expected = { status: 1, findings: ['importedExpected s.test.ts:4'] };
        return { files, expected };
    });
    check('a camelCase import as the expected value', () => {
        const value = "import { backendTrack } from '../src/role-track.js';\n" + inTest('expect(track).toBe(backendTrack);');
        const files = one(value);
        const expected = { status: 0, findings: [] };
        return { files, expected };
    });
    check('a local literal const and an object const', () => {
        const value = 'const SITTING = 99;\nconst SAVED = { id: 1 };\n' + inTest('expect(total).toBe(SITTING);\nexpect(read).toEqual(SAVED);');
        const files = one(value);
        const expected = { status: 0, findings: ['namedLiteral s.test.ts:4'] };
        return { files, expected };
    });
    check('a chai boolean that collapses a call', () => {
        const source = inTest('expect(ids.some(id => id > 1)).to.eq(true);');
        const files = one(source);
        const expected = { status: 0, findings: ['weak s.test.ts:2'] };
        return { files, expected };
    });

    const FAILING_FILES = {
        'control flow': [inTest('if (a) expect(a).toBe(1);'), { status: 1, findings: ['controlFlow s.test.ts:2'] }],
        'ambient state': [inTest('const now = Date.now();\nexpect(a).toBe(1);'), { status: 1, findings: ['ambient s.test.ts:2'] }],
        'a fixed sleep': [inTest('setTimeout(done, 10);\nexpect(a).toBe(1);'), { status: 1, findings: ['sleep s.test.ts:2'] }],
        'no assertion': [inTest('store.create(1);'), { status: 1, findings: ['unasserted s.test.ts:1'] }],
        'a folded comparison': [inTest('expect(a === b).toBe(true);'), { status: 1, findings: ['folded s.test.ts:2'] }],
        'a test written twice': [inTest('expect(a).toBe(1);') + inTest('expect(a).toBe(1);'), { status: 1, findings: ['twice s.test.ts:4'] }],
    };
    const failingFileCases = Object.entries(FAILING_FILES);
    for (const [name, [source, expected]] of failingFileCases) {
        const title = `a file with ${name}`;
        check(title, () => {
            const files = one(source);
            return { files, expected };
        });
    }
    check('a helper copied into two spec files', () => {
        const files = {
            'a.test.ts': 'function startQuiz(page) {\n    return page.click("#start");\n}\n',
            'b.test.ts': 'function startQuiz(page) {\n    return page.click("#start");\n}\n',
        };
        const expected = { status: 1, findings: ['copied a.test.ts', 'copied b.test.ts'] };
        return { files, expected };
    });
    check('a clean file with a weak assertion', () => {
        const source = inTest('expect(session).toBeDefined();');
        const files = one(source);
        const expected = { status: 0, findings: ['weak s.test.ts:2'] };
        return { files, expected };
    });
});
