import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-weak-assertion.js';

const valid = [
    ...cases.map(afterCase),
    'it("x", () => { expect(a).toBe(3); });',
    'it("x", () => { expect(a.length).toBeGreaterThan(2); });',
];

const invalid = [
    ...cases.map(beforeCase),
    { code: 'it("x", () => { expect(a).toBeDefined(); });', errors: [{ messageId: 'weak', data: { what: 'toBeDefined' } }] },
    { code: 'it("x", () => { expect(a).not.toBeNull(); });', errors: 1 },
    { code: 'it("x", () => { expect(a.length).toBeGreaterThan(0); });', errors: 1 },
    { code: 'it("x", () => { expect(typeof a).toBe("string"); });', errors: 1 },
    { code: 'it("x", () => { expect(a).to.be.ok; });', errors: 1 },
    { code: 'it("x", () => { assert.isArray(a); });', errors: 1 },
    { code: 'it("x", () => { expect(xs.every(x => x > 0)).toBe(true); });', errors: [{ messageId: 'collapsed', data: { what: 'x.every(…)' } }] },
];

runRule('writing-tests/no-weak-assertion', { valid, invalid });
