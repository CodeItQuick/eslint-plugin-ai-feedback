import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-computed-expected-value.js';

const valid = [
    ...cases.map(afterCase),
    'it("x", () => { expect(total(2)).toBe(2.16); });',
    'it("x", () => { expect(a).toBe(-1); });',
    'it("x", () => { expect(a).toBe("id-" + id); });',
    'it("x", () => { expect(a).toBe(LIMIT); });',
    'it("x", async () => { const first = await sit(10); const second = await sit(10); expect(second.left).toBe(first.left - 10); });',
];

const invalid = [
    ...cases.map(beforeCase),
    { code: 'it("x", () => { const amount = price(); expect(total(amount)).toBe(amount * 1.08); });', errors: 1 },
    { code: 'it("x", () => { expect(total(amount)).toBe(amount * 1.08); });', errors: [{ messageId: 'computed', data: { expression: 'amount * 1.08' } }] },
];

runRule('writing-tests/no-computed-expected-value', { valid, invalid });
