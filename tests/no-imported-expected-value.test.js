import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-imported-expected-value.js';

const valid = [
    'import { LIMIT } from "./limits.js"; it("x", () => { expect(clamp(LIMIT + 1)).toBe(10); });',
    'import { LIMIT } from "./support/limits.js"; it("x", () => { expect(a).toBe(LIMIT); });',
    'import { LIMIT } from "pkg"; it("x", () => { expect(a).toBe(LIMIT); });',
    'import { config } from "./config.js"; it("x", () => { expect(a).toBe(config); });',
    ...cases.map(afterCase),
];

const invalid = [
    { code: 'import { LIMIT } from "./limits.js"; it("x", () => { expect(clamp(99)).toBe(LIMIT); });', errors: [{ messageId: 'imported', data: { name: 'LIMIT', from: './limits.js' } }] },
    { code: 'import { LABELS } from "../labels.js"; it("x", () => { assert.equal(label(), LABELS.patience); });', errors: 1 },
    ...cases.map(beforeCase),
];

runRule('writing-tests/no-imported-expected-value', { valid, invalid });
