import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-focused-test.js';

const valid = [
    ...cases.map(afterCase),
    'it("x", () => {})',
    'thing.only()',
];

const invalid = [
    ...cases.map(beforeCase),
    { code: 'it.only("x", () => {})', errors: 1 },
    { code: 'test.describe.only("x", () => {})', errors: 1 },
];

runRule('writing-tests/no-focused-test', { valid, invalid });
