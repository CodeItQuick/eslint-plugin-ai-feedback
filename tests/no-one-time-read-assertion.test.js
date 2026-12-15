import { PW, runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-one-time-read-assertion.js';

const valid = [
    ...cases.map(afterCase),
    PW + 'test("x", async ({ page }) => { await expect(page.getByText("a")).toBeVisible(); });',
    'it("x", async () => { expect(await box.isVisible()).toBe(true); });',
    PW + 'test("x", async ({ page }) => { await expect(async () => { expect(await page.title()).toBe("A"); }).toPass(); });',
];

const invalid = [
    ...cases.map(beforeCase),
    {
        code: PW + 'test("x", async ({ page }) => { expect(await page.getByText("a").isVisible()).toBe(true); });',
        errors: [{ messageId: 'unretried', data: { method: 'isVisible' } }],
    },
];

runRule('writing-tests/no-one-time-read-assertion', { valid, invalid });
