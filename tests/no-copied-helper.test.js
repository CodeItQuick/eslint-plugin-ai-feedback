import { afterCase, beforeCase, fixture, runRule } from './support/rule-tester.js';
import { cases } from './cases/no-copied-helper.js';

const SPEC = fixture('copied/spec.test.js');

const valid = cases.map(afterCase);
const invalid = cases.map(beforeCase);

runRule('writing-tests/no-copied-helper', { valid, invalid });

const OTHER = fixture('copied/other.test.js');
const COPIED = { messageId: 'copied', data: { name: 'logIn', other: 'signIn', file: 'tests/fixtures/copied/other.test.js' } };

const shortValid = [
    { code: 'function signIn(page) { return page.goto("/home"); }', filename: SPEC },
    { code: 'function signIn(page) { return page.goto("/login"); }', filename: OTHER },
];

const shortInvalid = [
    { code: 'function logIn(page) {\n  // same code, new name\n  return page.goto("/login");\n}', filename: SPEC, errors: [COPIED] },
    { code: 'const WELCOME = "hello there";', filename: SPEC, errors: 1 },
];

runRule('writing-tests/no-copied-helper', { valid: shortValid, invalid: shortInvalid });
