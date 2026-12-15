import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-duplicate-test-body.js';

const valid = [
    'it("a", () => { expect(f(1)).toBe(1); }); it("b", () => { expect(f(2)).toBe(2); });',
    ...cases.map(afterCase),
];

const invalid = [
    {
        code: 'it("a", () => { expect(f(1)).toBe(1); });\nit("b", () => {\n  // same\n  expect(f(1)).toBe(1);\n});',
        errors: [{ messageId: 'duplicate', data: { line: 1 }, line: 2 }],
    },
    ...cases.map(beforeCase),
];

runRule('writing-tests/no-duplicate-test-body', { valid, invalid });
