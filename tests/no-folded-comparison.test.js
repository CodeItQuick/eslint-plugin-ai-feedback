import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-folded-comparison.js';

const valid = [
    'it("x", () => { expect(a).toBe(b); });',
    'it("x", () => { expect(a === b).toBe(c); });',
    ...cases.map(afterCase),
];

const invalid = [
    { code: 'it("x", () => { expect(a === b).toBe(true); });', errors: 1 },
    { code: 'it("x", () => { assert(a > 2); });', errors: 1 },
    { code: 'it("x", () => { expect(a !== b).to.be.true; });', errors: 1 },
    { code: 'it("x", () => { assert.equal(a < b, false); });', errors: 1 },
    ...cases.map(beforeCase),
];

runRule('writing-tests/no-folded-comparison', { valid, invalid });
