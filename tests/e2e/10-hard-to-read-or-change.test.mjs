import { describe } from 'node:test';
import { check, fails, passes, spec } from './lint-cli.mjs';

const OWN = path => `mock of your own module ${path}; a mock of domain code couples the test to it`;

/** The assertion on line `index` of a long test body. */
const assertionLine = (_, index) => `    expect(scoreOf(answers[${index}])).toBe(1);\n`;

/** One spec file whose single test body is `lines` lines of assertions. */
function testOfLines(lines) {
    const assertions = Array.from({ length: lines }, assertionLine);
    const body = assertions.join('');
    return { 'spec.test.ts': `it('scores every answer', () => {\n${body}});\n` };
}

const INFO = ['--info'];

describe('10. A test that is hard to read or change', () => {
    describe('a long test body', () => {
        check('warns on a body one line over the limit of 20', () => {
            const files = testOfLines(21);
            const expected = passes(1, { longTest: ['spec.test.ts:1: test body is 21 lines, over 20'] });
            return { files, expected };
        });

        check('warns on a body far over the limit', () => {
            const files = testOfLines(40);
            const expected = passes(1, { longTest: ['spec.test.ts:1: test body is 40 lines, over 20'] });
            return { files, expected };
        });

        check('passes on a body of exactly 20 lines', () => {
            const files = testOfLines(20);
            const expected = passes(1);
            return { files, expected };
        });
    });

    describe('a mock of your own module (info, with --info only)', () => {
        check('reports a relative path, which is the project\'s own code', () => {
            const files = spec`
                vi.mock('../src/scoring');

                it('shows the score', () => {
                    expect(render(scoreView)).toContain('3');
                });
            `;
            const finding = `spec.test.ts:1: ${OWN('../src/scoring')}`;
            const expected = passes(1, { mockedOwn: [finding] });
            return { files, expected };
        }, INFO);

        check('reports an @/ alias path', () => {
            const files = spec`
                vi.mock('@/features/scoring');

                it('shows the score', () => {
                    expect(render(scoreView)).toContain('3');
                });
            `;
            const finding = `spec.test.ts:1: ${OWN('@/features/scoring')}`;
            const expected = passes(1, { mockedOwn: [finding] });
            return { files, expected };
        }, INFO);

        check('reports nothing without --info, so the repo-wide run stays quiet', () => {
            const files = spec`
                vi.mock('../src/scoring');

                it('shows the score', () => {
                    expect(render(scoreView)).toContain('3');
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('reports nothing for a package, which is a dependency to isolate', () => {
            const files = spec`
                vi.mock('axios');

                it('shows the score', () => {
                    expect(render(scoreView)).toContain('3');
                });
            `;
            const expected = passes(1);
            return { files, expected };
        }, INFO);
    });

    describe('a variable reassigned inside a test (info, with --info only)', () => {
        check('reports a let that the test assigns again', () => {
            const files = spec`
                it('counts the answers', () => {
                    let total = 0;
                    total = add(total, 1);
                    expect(total).toBe(1);
                });
            `;
            const expected = passes(1, { reassigned: ['spec.test.ts:2: total is reassigned inside the test'] });
            return { files, expected };
        }, INFO);

        check('reports a let that the test increments', () => {
            const files = spec`
                it('counts the answers', () => {
                    let total = 0;
                    total++;
                    expect(total).toBe(1);
                });
            `;
            const expected = passes(1, { reassigned: ['spec.test.ts:2: total is reassigned inside the test'] });
            return { files, expected };
        }, INFO);

        check('reports a let that a loop in the test adds to', () => {
            const files = spec`
                it('totals the answers', () => {
                    let total = 0;
                    for (const answer of answers) total += answer;
                    expect(total).toBe(3);
                });
            `;
            const expected = fails(1, {
                reassigned: ['spec.test.ts:2: total is reassigned inside the test'],
                controlFlow: ['spec.test.ts:3: for inside a test body (test starts line 1)'],
            });
            return { files, expected };
        }, INFO);

        check('reports nothing for a for-loop counter, which is loop state, and the for already fails', () => {
            const files = spec`
                it('draws three questions', () => {
                    for (let draw = 0; draw < 3; draw++) questioner.next();
                    expect(questioner.asked).toBe(3);
                });
            `;
            const expected = fails(1, { controlFlow: ['spec.test.ts:2: for inside a test body (test starts line 1)'] });
            return { files, expected };
        }, INFO);

        check('reports nothing for a const, which holds one value', () => {
            const files = spec`
                it('counts the answers', () => {
                    const total = add(0, 1);
                    expect(total).toBe(1);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        }, INFO);

        check('reports nothing without --info', () => {
            const files = spec`
                it('counts the answers', () => {
                    let total = 0;
                    total = add(total, 1);
                    expect(total).toBe(1);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });
    });
});
