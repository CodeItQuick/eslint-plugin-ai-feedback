import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-ambient-input.js';

const valid = [
    ...cases.map(afterCase),
    'vi.useFakeTimers(); it("x", () => { expect(Date.now()).toBe(0); });',
    'it("x", () => { expect(new Date("2020-01-01")).toBe(d); });',
    'vi.spyOn(Math, "random"); it("x", () => { expect(Math.random()).toBe(0.5); });',
];

const invalid = [
    ...cases.map(beforeCase),
    { code: 'it("x", () => { expect(Date.now()).toBe(0); });', errors: [{ messageId: 'clock' }] },
    { code: 'it("x", () => { expect(Math.random()).toBe(0); });', errors: [{ messageId: 'random' }] },
];

runRule('writing-tests/no-ambient-input', { valid, invalid });
