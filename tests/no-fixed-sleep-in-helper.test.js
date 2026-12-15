import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-fixed-sleep-in-helper.js';

const valid = [
    'it("x", async () => { await page.waitForTimeout(5); });',
    ...cases.map(afterCase),
];

const invalid = [
    { code: 'async function settle(page) { await page.waitForTimeout(500); }', errors: [{ messageId: 'sleep' }] },
    ...cases.map(beforeCase),
];

runRule('writing-tests/no-fixed-sleep-in-helper', { valid, invalid });
