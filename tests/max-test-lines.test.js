import { afterCase, beforeCase, runRule } from './support/rule-tester.js';
import { cases } from './cases/max-test-lines.js';

const ASSERTION_LINE = '  expect(1).toBe(1);\n';

/** A test body of `lines` assertions. */
function bodyOfLines(lines) {
    const body = ASSERTION_LINE.repeat(lines);
    return `it("x", () => {\n${body}});`;
}

const valid = [
    bodyOfLines(30),
    { code: bodyOfLines(5), options: [{ max: 5 }] },
    ...cases.map(afterCase),
];

const invalid = [
    { code: bodyOfLines(31), errors: [{ messageId: 'long', data: { lines: 31, max: 30 } }] },
    { code: bodyOfLines(6), options: [{ max: 5 }], errors: [{ messageId: 'long', data: { lines: 6, max: 5 } }] },
    ...cases.map(beforeCase),
];

runRule('writing-tests/max-test-lines', { valid, invalid });
