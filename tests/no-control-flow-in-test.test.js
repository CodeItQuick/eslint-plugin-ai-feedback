import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/no-control-flow-in-test.js';

const valid = [
    ...cases.map(afterCase),
    'describe("x", () => { for (const c of cases) it(c.name, () => { expect(f(c.in)).toBe(c.out); }); });',
    'function helper(x) { if (x) return 1; }',
    'test.skip(isWindows, "reason")',
    'it("x", async () => { const get = jest.fn(url => (url.includes("live") ? live : final)); expect(await load(get)).toBe(1); });',
    'it("x", () => { fetchMock.mockImplementation(url => { if (url === "/a") return a; return b; }); expect(load()).toBe(1); });',
];

const invalid = [
    ...cases.map(beforeCase),
    { code: 'it("x", () => { if (a) expect(a).toBe(1); });', errors: [{ messageId: 'controlFlow', data: { kind: 'if' } }] },
    { code: 'test("x", async () => { try { await f(); } catch (e) { expect(e).toBe(1); } });', errors: 1 },
    { code: 'it("x", () => { items.forEach(i => expect(i).toBe(1)); });', errors: [{ data: { kind: 'forEach' }, messageId: 'controlFlow' }] },
    { code: 'it("x", () => { const v = a ?? b; expect(v).toBe(1); });', errors: 1 },
    // The validator does not report &&. This plugin does on purpose: `ready && expect(a).toBe(1)` skips the assertion.
    { code: 'it("x", () => { ready && expect(a).toBe(1); });', errors: [{ messageId: 'controlFlow', data: { kind: '&& fallback' } }] },
    { code: 'it("x", () => { for (const i of xs) expect(i).toBe(1); });', errors: 1 },
    { code: 'it.each([1])("x %s", n => { expect(n ? 1 : 2).toBe(1); });', errors: 1 },
    { code: 'it("x", () => { items.map(i => (i ? 1 : 2)); });', errors: 1 },
];

runRule('writing-tests/no-control-flow-in-test', { valid, invalid });
