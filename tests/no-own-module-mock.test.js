import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-own-module-mock.js';

const valid = [
    'vi.mock("node:fs")',
    'jest.mock("axios")',
    ...cases.map(afterCase),
];

const invalid = [
    { code: 'vi.mock("../src/pricing.js")', errors: [{ messageId: 'mocked', data: { path: '../src/pricing.js' } }] },
    { code: 'jest.mock("@/db")', errors: 1 },
    ...cases.map(beforeCase),
];

runRule('writing-tests/no-own-module-mock', { valid, invalid });
