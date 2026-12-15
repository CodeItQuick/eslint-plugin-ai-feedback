import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-control-flow-in-helper.js';

const valid = [
    ...cases.map(afterCase),
    'describe("x", () => { for (const c of cases) it(c.name, () => { expect(c.in).toBe(c.out); }); });',
    'it("x", () => { const pick = q => (q ? 1 : 2); expect(pick(1)).toBe(1); });',
    'const ORIGINAL = process.env.A; afterEach(() => { if (ORIGINAL === undefined) delete process.env.A; });',
];

const invalid = [
    ...cases.map(beforeCase),
    { code: 'function answer(q) { if (q.multi) return q.all; return q.one; }', errors: [{ messageId: 'helper', data: { kind: 'if' } }] },
    { code: 'const choose = q => q.multi ? q.all : q.one;', errors: [{ messageId: 'helper', data: { kind: 'ternary' } }] },
    { code: 'beforeEach(() => { if (process.env.CI) seed(); });', errors: [{ messageId: 'hook', data: { kind: 'if' } }] },
];

runRule('writing-tests/no-control-flow-in-helper', { valid, invalid });
