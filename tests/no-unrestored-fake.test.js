import { afterCase, beforeCase, fixture, runRule } from './support/rule-tester.js';
import { cases } from './cases/no-unrestored-fake.js';

const STUBS = 'import { stubScore, resetScore, freezeClock } from "./support/stubs.js"; ';


const valid = [
    'beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });',
    'it("x", () => { const s = vi.spyOn(a, "b"); }); afterAll(() => { vi.restoreAllMocks(); });',
    'const original = Math.random; it("x", () => { Math.random = () => 0; }); afterEach(() => { Math.random = original; });',
    'it("x", () => { const spy = vi.spyOn(a, "b"); try { expect(run()).toBe(1); } finally { spy.mockRestore(); } });',
    ...cases.map(afterCase),
];

const invalid = [
    { code: 'it("x", () => { vi.useFakeTimers(); expect(1).toBe(1); vi.useRealTimers(); });', errors: [{ messageId: 'leak' }] },
    { code: 'it("x", () => { sinon.stub(a, "b"); });', errors: 1 },
    { code: 'it("x", () => { vi.spyOn(a, "b"); try { expect(run()).toBe(1); } catch { spy.mockRestore(); } });', errors: 1 },
    { code: 'it("x", () => { vi.stubEnv("A", "1"); }); afterEach(() => { vi.restoreAllMocks(); });', errors: 1 },
    ...cases.map(beforeCase),
];

runRule('writing-tests/no-unrestored-fake', { valid, invalid });

const SPEC = fixture('spec.test.js');
const HELPER_LEAK = { messageId: 'helperLeak', data: { helper: 'stubScore', from: './support/stubs.js', what: 'vi.stubGlobal()', needs: 'unstubAllGlobals()' } };

const helperValid = [
    { code: `${STUBS}it("x", () => { stubScore(1); }); afterEach(resetScore);`, filename: SPEC },
    { code: `${STUBS}it("x", () => { stubScore(1); }); afterEach(() => { resetScore(); });`, filename: SPEC },
    { code: `${STUBS}it("x", () => { freezeClock(); });`, filename: SPEC },
];

const helperInvalid = [
    { code: `${STUBS}it("x", () => { stubScore(1); });`, filename: SPEC, errors: [HELPER_LEAK] },
    { code: 'it("x", async () => { const { stubScore: stub } = await import("./support/stubs.js"); stub(1); });', filename: SPEC, errors: 1 },
];

runRule('writing-tests/no-unrestored-fake', { valid: helperValid, invalid: helperInvalid });
