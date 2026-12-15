import { describe } from 'node:test';
import { check, code, fails, passes, spec } from './lint-cli.mjs';

describe('6. Code written twice', () => {
    describe('a helper copied into two spec files', () => {
        check('fails on the same helper in two files', () => {
            const aSource = code`
                    function startQuiz(page) {
                        return page.click('#start');
                    }

                    it('starts the first quiz', () => {
                        expect(startQuiz(firstPage)).toBe(true);
                    });
                `;
            const bSource = code`
                    function startQuiz(page) {
                        return page.click('#start');
                    }

                    it('starts the second quiz', () => {
                        expect(startQuiz(secondPage)).toBe(true);
                    });
                `;
            const files = { 'a.test.ts': aSource, 'b.test.ts': bSource };
            const expected = fails(2, { copied: ['startQuiz: same body in 2 spec files — a.test.ts, b.test.ts'] });
            return { files, expected };
        });

        check('fails on a renamed copy, because the validator compares bodies', () => {
            const aSource = code`
                    function startQuiz(page) {
                        return page.click('#start');
                    }

                    it('starts the first quiz', () => {
                        expect(startQuiz(firstPage)).toBe(true);
                    });
                `;
            const bSource = code`
                    function beginQuiz(page) {
                        return page.click('#start');
                    }

                    it('starts the second quiz', () => {
                        expect(beginQuiz(secondPage)).toBe(true);
                    });
                `;
            const files = { 'a.test.ts': aSource, 'b.test.ts': bSource };
            const expected = fails(2, { copied: ['startQuiz / beginQuiz: same body in 2 spec files — a.test.ts, b.test.ts'] });
            return { files, expected };
        });

        check('fails on a helper copied with different spacing', () => {
            const aSource = code`
                    function startQuiz(page) {
                        return page.click('#start');
                    }

                    it('starts the first quiz', () => {
                        expect(startQuiz(firstPage)).toBe(true);
                    });
                `;
            const bSource = code`
                    function startQuiz( page ) {
                        return page.click( '#start' );
                    }

                    it('starts the second quiz', () => {
                        expect(startQuiz(secondPage)).toBe(true);
                    });
                `;
            const files = { 'a.test.ts': aSource, 'b.test.ts': bSource };
            const expected = fails(2, { copied: ['startQuiz: same body in 2 spec files — a.test.ts, b.test.ts'] });
            return { files, expected };
        });

        check('fails on a string constant copied into two files', () => {
            const aSource = code`
                    const HOST = 'http://localhost:3000';

                    it('opens the first page', () => {
                        expect(urlOf('first')).toBe(HOST + '/first');
                    });
                `;
            const bSource = code`
                    const HOST = 'http://localhost:3000';

                    it('opens the second page', () => {
                        expect(urlOf('second')).toBe(HOST + '/second');
                    });
                `;
            const files = { 'a.test.ts': aSource, 'b.test.ts': bSource };
            const expected = fails(2, { copied: ['HOST: same body in 2 spec files — a.test.ts, b.test.ts'] });
            return { files, expected };
        });

        check('passes when both files import one copy from support/', () => {
            const quizSource = code`
                    export function startQuiz(page) {
                        return page.click('#start');
                    }
                `;
            const aSource = code`
                    import { startQuiz } from './support/quiz';

                    it('starts the first quiz', () => {
                        expect(startQuiz(firstPage)).toBe(true);
                    });
                `;
            const bSource = code`
                    import { startQuiz } from './support/quiz';

                    it('starts the second quiz', () => {
                        expect(startQuiz(secondPage)).toBe(true);
                    });
                `;
            const files = { 'support/quiz.ts': quizSource, 'a.test.ts': aSource, 'b.test.ts': bSource };
            const expected = passes(2);
            return { files, expected };
        });

        check('passes when two constants differ in their string', () => {
            const aSource = code`
                    const HOST = 'http://localhost:3000';

                    it('opens the first page', () => {
                        expect(urlOf('first')).toBe(HOST + '/first');
                    });
                `;
            const bSource = code`
                    const HOST = 'http://localhost:4000';

                    it('opens the second page', () => {
                        expect(urlOf('second')).toBe(HOST + '/second');
                    });
                `;
            const files = { 'a.test.ts': aSource, 'b.test.ts': bSource };
            const expected = passes(2);
            return { files, expected };
        });

        check('passes on a constant computed from imports, which names a different bank in each file', () => {
            const aSource = code`
                    import { juniorQuestions } from '../src/agile_questions/junior';
                    const bank = [...juniorQuestions];

                    it('holds 100 junior questions', () => {
                        expect(bank).toHaveLength(100);
                    });
                `;
            const bSource = code`
                    import { juniorQuestions } from '../src/devops_questions/junior';
                    const bank = [...juniorQuestions];

                    it('holds 100 junior questions', () => {
                        expect(bank).toHaveLength(100);
                    });
                `;
            const files = { 'a.test.ts': aSource, 'b.test.ts': bSource };
            const expected = passes(2);
            return { files, expected };
        });
    });

    describe('one helper name with two bodies', () => {
        check('warns, and passes, because the two can be a copy that drifted', () => {
            const aSource = code`
                    async function sit(count) {
                        return count;
                    }

                    it('sits once', async () => {
                        expect(await sit(1)).toBe(1);
                    });
                `;
            const bSource = code`
                    async function sit(playerId, count) {
                        return [playerId, count];
                    }

                    it('sits for one player', async () => {
                        expect(await sit('p1', 1)).toEqual(['p1', 1]);
                    });
                `;
            const files = { 'a.test.ts': aSource, 'b.test.ts': bSource };
            const expected = passes(2, { sameName: ['sit: different bodies in 2 spec files — a.test.ts, b.test.ts'] });
            return { files, expected };
        });

        check('warns on two arrow helpers that share a name', () => {
            const aSource = code`
                    const answerFor = () => 3;

                    it('answers agree', () => {
                        expect(answerFor()).toBe(3);
                    });
                `;
            const bSource = code`
                    const answerFor = () => 1;

                    it('answers disagree', () => {
                        expect(answerFor()).toBe(1);
                    });
                `;
            const files = { 'a.test.ts': aSource, 'b.test.ts': bSource };
            const expected = passes(2, { sameName: ['answerFor: different bodies in 2 spec files — a.test.ts, b.test.ts'] });
            return { files, expected };
        });
    });

    describe('one test body written twice', () => {
        check('fails on two tests in one file with the same body', () => {
            const files = spec`
                it('scores a correct answer', () => {
                    expect(scoreOf(correctAnswer)).toBe(1);
                });

                it('gives a point for a right answer', () => {
                    expect(scoreOf(correctAnswer)).toBe(1);
                });
            `;
            const expected = fails(1, { twice: ['same test body at spec.test.ts:1, spec.test.ts:5'] });
            return { files, expected };
        });

        check('fails when the two bodies differ only in a comment', () => {
            const files = spec`
                it('scores a correct answer', () => {
                    expect(scoreOf(correctAnswer)).toBe(1);
                });

                it('gives a point for a right answer', () => {
                    // The same check, reworded.
                    expect(scoreOf(correctAnswer)).toBe(1);
                });
            `;
            const expected = fails(1, { twice: ['same test body at spec.test.ts:1, spec.test.ts:5'] });
            return { files, expected };
        });

        check('fails when the two bodies differ only in spacing inside parentheses', () => {
            const files = spec`
                it('scores a correct answer', () => {
                    expect(scoreOf(correctAnswer)).toBe(1);
                });

                it('gives a point for a right answer', () => {
                    expect( scoreOf( correctAnswer ) ).toBe( 1 );
                });
            `;
            const expected = fails(1, { twice: ['same test body at spec.test.ts:1, spec.test.ts:5'] });
            return { files, expected };
        });

        check('passes when two bodies differ in a word, though spacing is ignored', () => {
            const files = spec`
                it('scores a new date', () => {
                    expect(scoreOf(new Date(0))).toBe(1);
                });

                it('scores a call to newDate', () => {
                    expect(scoreOf(newDate(0))).toBe(1);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when two bodies differ only inside a string', () => {
            const files = spec`
                it('names the first factor', () => {
                    expect(nameOf(first)).toBe('a, b');
                });

                it('names the second factor', () => {
                    expect(nameOf(first)).toBe('a,b');
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when each test checks a different behavior', () => {
            const files = spec`
                it('scores a correct answer', () => {
                    expect(scoreOf(correctAnswer)).toBe(1);
                });

                it('scores a wrong answer as zero', () => {
                    expect(scoreOf(wrongAnswer)).toBe(0);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when the same body is in two files, which can import different code', () => {
            const aSource = code`
                    it('holds 400 questions', () => {
                        expect(bank).toHaveLength(400);
                    });
                `;
            const bSource = code`
                    it('holds 400 questions', () => {
                        expect(bank).toHaveLength(400);
                    });
                `;
            const files = { 'a.test.ts': aSource, 'b.test.ts': bSource };
            const expected = passes(2);
            return { files, expected };
        });
    });
});
