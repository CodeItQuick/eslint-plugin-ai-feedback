import { afterCase, beforeCase, runRule } from './support/rule-tester.js';
import { cases } from './cases/no-console-in-test.js';

const valid = [
    'function debug() { console.log(1); }',
    'it("x", () => { console.error(e); });',
    ...cases.map(afterCase),
];

const invalid = [
    { code: 'it("x", () => { console.log(result); });', errors: 1 },
    ...cases.map(beforeCase),
];

runRule('writing-tests/no-console-in-test', { valid, invalid });
