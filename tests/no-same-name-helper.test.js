import { afterCase, beforeCase, fixture, runRule } from './support/rule-tester.js';
import { cases } from './cases/no-same-name-helper.js';

const SPEC = fixture('copied/spec.test.js');


const valid = cases.map(afterCase);
const invalid = cases.map(beforeCase);

runRule('writing-tests/no-same-name-helper', { valid, invalid });

const DRIFTED = { messageId: 'drifted', data: { name: 'openCart', files: 'tests/fixtures/copied/other.test.js' } };
const shortValid = [{ code: 'function openCart(page) { return page.goto("/cart"); }', filename: SPEC }];
const shortInvalid = [{ code: 'function openCart(page, id) { return page.goto(`/cart/${id}`); }', filename: SPEC, errors: [DRIFTED] }];

runRule('writing-tests/no-same-name-helper', { valid: shortValid, invalid: shortInvalid });
