import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-unawaited-async-assertion.js';

const valid = [
    ...cases.map(afterCase),
    'it("x", async () => { await expect(p).resolves.toBe(1); });',
    'it("x", () => expect(p).rejects.toThrow());',
    'it("x", () => { return expect(p).resolves.toBe(1); });',
    'it("x", async () => { expect(locator).toBeVisible(); });',
    'import { test, expect } from "@playwright/test"; test("x", async ({ page }) => { await expect(page.getByText("x")).toBeVisible().catch(() => {}); });',
];

const invalid = [
    ...cases.map(beforeCase),
    { code: 'it("x", async () => { expect(p).resolves.toBe(1); });', errors: 1 },
    { code: 'it("x", async () => { expect.poll(() => n).toBe(1); });', errors: 1 },
    { code: 'it("x", async () => { expect(p).resolves.toBe(1).catch(() => {}); });', errors: 1 },
    { code: 'import { test, expect } from "@playwright/test"; test("x", async ({ page }) => { expect(page.getByText("x")).toBeVisible(); });', errors: 1 },
];

runRule('writing-tests/no-unawaited-async-assertion', { valid, invalid });
