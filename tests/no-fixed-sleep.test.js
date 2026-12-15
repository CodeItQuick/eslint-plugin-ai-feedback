import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-fixed-sleep.js';

const valid = [
    'vi.useFakeTimers(); setTimeout(f, 10);',
    'await expect(page.getByText("x")).toBeVisible();',
    ...cases.map(afterCase),
];

const invalid = [
    { code: 'it("x", async () => { await page.waitForTimeout(500); });', errors: 1 },
    { code: 'it("x", async () => { await new Promise(r => setTimeout(r, 10)); });', errors: 1 },
    ...cases.map(beforeCase),
];

runRule('writing-tests/no-fixed-sleep', { valid, invalid });
