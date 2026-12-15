import { PW, runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-held-read.js';

const valid = [
    ...cases.map(afterCase),
    PW + 'test("x", async ({ page }) => { await expect(page.getByText("a")).toBeVisible(); const n = await page.locator("li").count(); expect(n).toBe(3); });',
    PW + 'test("x", async ({ page }) => { await expect(async () => { const n = await page.locator("li").count(); expect(n).toBe(3); }).toPass(); });',
    PW + 'test("x", async ({ page }) => { const n = await page.locator("li").count(); expect(other).toBe(3); });',
];

const invalid = [
    ...cases.map(beforeCase),
    {
        code: PW + 'test("x", async ({ page }) => { const n = await page.locator("li").count(); expect(n).toBe(3); });',
        errors: [{ messageId: 'held', data: { name: 'n', method: 'count' } }],
    },
];

runRule('writing-tests/no-held-read', { valid, invalid });
