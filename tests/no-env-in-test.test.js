import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-env-in-test.js';

const valid = [
    ...cases.map(afterCase),
    'it("x", () => { vi.stubEnv("A", "1"); expect(process.env.A).toBe("1"); });',
    'const A = process.env.A;',
];

const invalid = [
    ...cases.map(beforeCase),
    { code: 'it("x", () => { expect(read(process.env.HOME)).toBe(1); });', errors: 1 },
];

runRule('writing-tests/no-env-in-test', { valid, invalid });
