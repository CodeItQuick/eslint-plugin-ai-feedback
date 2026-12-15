import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-reassigned-let-in-test.js';

const valid = [
    ...cases.map(afterCase),
    'it("x", () => { let a = 1; expect(a).toBe(1); });',
    'let a; beforeEach(() => { a = 1; });',
];

const invalid = [
    ...cases.map(beforeCase),
    { code: 'it("x", () => { let total = 1; total += 2; expect(total).toBe(3); });', errors: [{ messageId: 'reassigned', data: { name: 'total' } }] },
];

runRule('writing-tests/no-reassigned-let-in-test', { valid, invalid });
