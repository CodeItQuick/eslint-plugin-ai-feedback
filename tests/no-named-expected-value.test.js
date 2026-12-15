import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-named-expected-value.js';

const valid = [
    'const EXPECTED = 3; it("x", () => { expect(f(EXPECTED)).toBe(3); });',
    'import { LIMIT } from "./x.js"; it("x", () => { expect(a).toBe(LIMIT); });',
    'const ITEMS = [1]; it("x", () => { expect(a).toEqual(ITEMS); });',
    ...cases.map(afterCase),
];

const invalid = [
    { code: 'const EXPECTED = 3; it("x", () => { expect(f()).toBe(EXPECTED); });', errors: [{ messageId: 'named', data: { name: 'EXPECTED' } }] },
    { code: 'export const LABEL = "Patience"; it("x", () => { assert.equal(label(), LABEL); });', errors: 1 },
    ...cases.map(beforeCase),
];

runRule('writing-tests/no-named-expected-value', { valid, invalid });
