import { describe } from 'node:test';
import { check, passes, spec } from './lint-cli.mjs';

const shared = name => `${name} is shared between tests: a test assigns it and no beforeEach resets it`;

describe('8. State shared between tests', () => {
    describe('a variable that one test assigns and the next test reads', () => {
        check('warns on a module-level let that tests assign, so the result depends on order', () => {
            const files = spec`
                let total = 0;

                it('adds a correct answer', () => {
                    total = add(total, 1);
                    expect(total).toBe(1);
                });

                it('adds a second answer', () => {
                    total = add(total, 1);
                    expect(total).toBe(2);
                });
            `;
            const finding = `spec.test.ts:1: ${shared('total')}`;
            const expected = passes(1, { shared: [finding] });
            return { files, expected };
        });

        check('warns on a counter that a test increments', () => {
            const files = spec`
                let calls = 0;

                it('calls the scorer once', () => {
                    calls++;
                    expect(calls).toBe(1);
                });
            `;
            const finding = `spec.test.ts:1: ${shared('calls')}`;
            const expected = passes(1, { shared: [finding] });
            return { files, expected };
        });

        check('warns on a let in a describe body', () => {
            const files = spec`
                describe('scoring', () => {
                    let total;

                    it('adds a correct answer', () => {
                        total = add(0, 1);
                        expect(total).toBe(1);
                    });

                    it('keeps the total', () => {
                        expect(total).toBe(1);
                    });
                });
            `;
            const finding = `spec.test.ts:2: ${shared('total')}`;
            const expected = passes(1, { shared: [finding] });
            return { files, expected };
        });

        check('passes when a beforeEach resets the variable before every test', () => {
            const files = spec`
                let total;
                beforeEach(() => {
                    total = 0;
                });

                it('adds a correct answer', () => {
                    total = add(total, 1);
                    expect(total).toBe(1);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when the test declares its own variable of the same name', () => {
            const files = spec`
                let total = 0;

                it('adds a correct answer', () => {
                    const total = add(0, 1);
                    expect(total).toBe(1);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when the tests only read the variable', () => {
            const files = spec`
                let total = 0;

                it('adds a correct answer', () => {
                    expect(add(total, 1)).toBe(1);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });
    });
});
