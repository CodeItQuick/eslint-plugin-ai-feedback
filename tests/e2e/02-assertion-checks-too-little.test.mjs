import { describe } from 'node:test';
import { check, fails, passes, spec } from './lint-cli.mjs';

const COLLAPSED = name => `spec.test.ts:2: expect(${name}(…)) collapses to a boolean; compare the value with a matcher so a failure shows it`;
const COMPUTED = expression => `spec.test.ts:2: the expected value is computed (${expression}); write the literal that it gives, unless it relates two values that the test read`;

describe('2. An assertion that checks too little', () => {
    describe('a test with no assertion', () => {
        check('fails when the test only acts', () => {
            const files = spec`
                it('stores a session', () => {
                    store.create('abc', 'developer');
                });
            `;
            const expected = fails(1, { unasserted: ['spec.test.ts:1: test has no assertion'] });
            return { files, expected };
        });

        check('fails when the only assertion is in a comment', () => {
            const files = spec`
                it('stores a session', () => {
                    store.create('abc', 'developer');
                    // expect(store.get('abc')).toBe(created);
                });
            `;
            const expected = fails(1, { unasserted: ['spec.test.ts:1: test has no assertion'] });
            return { files, expected };
        });

        check('fails when a Playwright test only clicks', () => {
            const files = spec`
                test('answers a question', async ({ page }) => {
                    await page.getByRole('button', { name: 'Answer' }).click();
                });
            `;
            const expected = fails(1, { unasserted: ['spec.test.ts:1: test has no assertion'] });
            return { files, expected };
        });

        check('passes with expect', () => {
            const files = spec`
                it('stores a session', () => {
                    const created = store.create('abc', 'developer');
                    expect(store.get('abc')).toBe(created);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes with expect.poll', () => {
            const files = spec`
                test('loads the score', async ({ page }) => {
                    await expect.poll(() => page.title()).toBe('Score');
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes with node assert', () => {
            const files = spec`
                it('stores a session', () => {
                    assert.equal(store.size, 1);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes with chai should', () => {
            const files = spec`
                it('stores a session', () => {
                    store.size.should.equal(1);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes with a helper named for an assertion', () => {
            const files = spec`
                test('shows the score', async ({ page }) => {
                    await expectScore(page, 3);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });
    });

    describe('a comparison folded into a boolean assertion', () => {
        check('fails on === with toBe(true), which reports only false', () => {
            const files = spec`
                it('scores three', () => {
                    expect(score === 3).toBe(true);
                });
            `;
            const expected = fails(1, { folded: ['spec.test.ts:2: comparison inside the assertion; compare with a matcher so a failure shows both values'] });
            return { files, expected };
        });

        check('fails on !== with toBe(false)', () => {
            const files = spec`
                it('scores three', () => {
                    expect(score !== 3).toBe(false);
                });
            `;
            const expected = fails(1, { folded: ['spec.test.ts:2: comparison inside the assertion; compare with a matcher so a failure shows both values'] });
            return { files, expected };
        });

        check('fails on <= with not.toEqual(false)', () => {
            const files = spec`
                it('stays under the cap', () => {
                    expect(score <= cap).not.toEqual(false);
                });
            `;
            const expected = fails(1, { folded: ['spec.test.ts:2: comparison inside the assertion; compare with a matcher so a failure shows both values'] });
            return { files, expected };
        });

        check('fails on > with toBeTruthy, which is also a weak assertion', () => {
            const files = spec`
                it('beats the last score', () => {
                    expect(score > lastScore).toBeTruthy();
                });
            `;
            const expected = fails(1, {
                weak: ['spec.test.ts:2: toBeTruthy()'],
                folded: ['spec.test.ts:2: comparison inside the assertion; compare with a matcher so a failure shows both values'],
            });
            return { files, expected };
        });

        check('fails on assert(a === b)', () => {
            const files = spec`
                it('scores three', () => {
                    assert(score === 3);
                });
            `;
            const expected = fails(1, { folded: ['spec.test.ts:2: comparison inside the assertion; compare with a matcher so a failure shows both values'] });
            return { files, expected };
        });

        check('fails on assert.ok(a < b)', () => {
            const files = spec`
                it('stays under the cap', () => {
                    assert.ok(score < cap);
                });
            `;
            const expected = fails(1, { folded: ['spec.test.ts:2: comparison inside the assertion; compare with a matcher so a failure shows both values'] });
            return { files, expected };
        });

        check('passes when the matcher compares, so a failure shows the value', () => {
            const files = spec`
                it('scores three', () => {
                    expect(score).toBe(3);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes with an ordering matcher', () => {
            const files = spec`
                it('beats the last score', () => {
                    expect(score).toBeGreaterThan(lastScore);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when the comparison is inside a call the subject makes', () => {
            const files = spec`
                it('counts the correct answers', () => {
                    expect(countWhere(answers, answer => answer.score === 1)).toBe(2);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when the comparison is only in an assert message', () => {
            const files = spec`
                it('stays under the cap', () => {
                    assert.equal(total, 3, 'total < cap');
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('fails on === with chai to.eq(true)', () => {
            const files = spec`
                it('scores three', () => {
                    expect(score === 3).to.eq(true);
                });
            `;
            const expected = fails(1, { folded: ['spec.test.ts:2: comparison inside the assertion; compare with a matcher so a failure shows both values'] });
            return { files, expected };
        });
    });

    describe('a boolean collapsed by every, some, has or a similar call', () => {
        check('warns on every with toBe(true), which hides the element that broke it', () => {
            const files = spec`
                it('disables the buttons', () => {
                    expect(buttons.every(button => button.disabled)).toBe(true);
                });
            `;
            const finding = COLLAPSED('x.every');
            const expected = passes(1, { weak: [finding] });
            return { files, expected };
        });

        check('warns on some with toBe(false)', () => {
            const files = spec`
                it('never repeats an area', () => {
                    expect(areas.some((area, index) => area === areas[index - 1])).toBe(false);
                });
            `;
            const finding = COLLAPSED('x.some');
            const expected = passes(1, { weak: [finding] });
            return { files, expected };
        });

        check('warns on has, includes, startsWith and endsWith', () => {
            const files = spec`
                it('logs the sitting', () => {
                    expect(ids.has('abc')).toBe(true);
                    expect(text.includes('abc')).toBe(true);
                    expect(text.startsWith('abc')).toBe(true);
                    expect(text.endsWith('abc')).toBe(true);
                });
            `;
            const methods = ['has', 'includes', 'startsWith', 'endsWith'];
            const weakFindings = methods.map((name, index) =>
                `spec.test.ts:${index + 2}: expect(x.${name}(…)) collapses to a boolean; compare the value with a matcher so a failure shows it`);
            const expected = passes(1, { weak: weakFindings });
            return { files, expected };
        });

        check('warns on Array.isArray', () => {
            const files = spec`
                it('returns the answers', () => {
                    expect(Array.isArray(body.answers)).toBe(true);
                });
            `;
            const finding = COLLAPSED('Array.isArray');
            const expected = passes(1, { weak: [finding] });
            return { files, expected };
        });

        check('warns on a call that spans lines', () => {
            const files = spec`
                it('disables the buttons', () => {
                    expect(
                        buttons.every(button => button.disabled),
                    ).toBe(true);
                });
            `;
            const finding = COLLAPSED('x.every');
            const expected = passes(1, { weak: [finding] });
            return { files, expected };
        });

        check('warns on a call after a chain', () => {
            const files = spec`
                it('logs the sitting', () => {
                    expect(logged.map(entry => entry.text).some(text => text.startsWith('[sitting]'))).toBe(true);
                });
            `;
            const finding = COLLAPSED('x.some');
            const expected = passes(1, { weak: [finding] });
            return { files, expected };
        });

        check('passes when the matcher names the value, so a failure shows it', () => {
            const files = spec`
                it('disables the buttons', () => {
                    expect(buttons.filter(button => !button.disabled)).toEqual([]);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes on toContain', () => {
            const files = spec`
                it('logs the sitting', () => {
                    expect(text).toContain('abc');
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when the call is inside a callback and the subject is a list', () => {
            const files = spec`
                it('finds no short names', () => {
                    expect(names.filter(name => name.includes('a'))).toEqual([]);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when the matcher is not a boolean one', () => {
            const files = spec`
                it('counts the matches', () => {
                    expect(answers.filter(answer => answer.has(1)).length).toBe(2);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        // A chai suite asserts only in these forms, so the Vitest forms alone miss it.
        check('warns on some with chai to.eq(true)', () => {
            const files = spec`
                it('logs the correct answer', () => {
                    expect(messages.some(message => message.includes('correct'))).to.eq(true);
                });
            `;
            const finding = COLLAPSED('x.some');
            const expected = passes(1, { weak: [finding] });
            return { files, expected };
        });

        check('warns on every with chai to.be.true', () => {
            const files = spec`
                it('fills every answer slot', () => {
                    expect(answers.every(answer => answer !== '')).to.be.true;
                });
            `;
            const finding = COLLAPSED('x.every');
            const expected = passes(1, { weak: [finding] });
            return { files, expected };
        });

        check('warns on some with chai to.not.equal(true)', () => {
            const files = spec`
                it('logs no wrong answer', () => {
                    expect(messages.some(message => message.includes('incorrectly'))).to.not.equal(true);
                });
            `;
            const finding = COLLAPSED('x.some');
            const expected = passes(1, { weak: [finding] });
            return { files, expected };
        });

        check('warns on has with chai to.be.false', () => {
            const files = spec`
                it('drops the session', () => {
                    expect(sessions.has('abc')).to.be.false;
                });
            `;
            const finding = COLLAPSED('x.has');
            const expected = passes(1, { weak: [finding] });
            return { files, expected };
        });

        check('warns on every with chai to.eql(true)', () => {
            const files = spec`
                it('fills every answer slot', () => {
                    expect(answers.every(answer => answer !== '')).to.eql(true);
                });
            `;
            const finding = COLLAPSED('x.every');
            const expected = passes(1, { weak: [finding] });
            return { files, expected };
        });

        check('passes chai to.eq(false) on a value that is already a boolean', () => {
            const files = spec`
                it('has no winner yet', () => {
                    expect(game.currentPlayerWon()).to.eq(false);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });
    });

    describe('a weak assertion', () => {
        check('warns on toBeDefined, which passes for any value', () => {
            const files = spec`
                it('stores a session', () => {
                    expect(store.get('abc')).toBeDefined();
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: toBeDefined()'] });
            return { files, expected };
        });

        check('warns on toBeTruthy', () => {
            const files = spec`
                it('stores a session', () => {
                    expect(store.get('abc')).toBeTruthy();
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: toBeTruthy()'] });
            return { files, expected };
        });

        check('warns on toBeFalsy', () => {
            const files = spec`
                it('clears the session', () => {
                    expect(store.get('abc')).toBeFalsy();
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: toBeFalsy()'] });
            return { files, expected };
        });

        check('warns on expect(typeof …)', () => {
            const files = spec`
                it('stamps the session', () => {
                    expect(typeof session.createdAt).toBe('number');
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: expect(typeof …)'] });
            return { files, expected };
        });

        check('warns on length > 0', () => {
            const files = spec`
                it('lists the sessions', () => {
                    expect(store.list().length).toBeGreaterThan(0);
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: length > 0'] });
            return { files, expected };
        });

        check('warns on chai ok', () => {
            const files = spec`
                it('stores a session', () => {
                    expect(store.get('abc')).to.be.ok;
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: chai ok/exist'] });
            return { files, expected };
        });

        check('warns on not.toBeNull, which passes for any value but null', () => {
            const files = spec`
                it('stores a session', () => {
                    expect(store.get('abc')).not.toBeNull();
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: not.toBeNull()/not.toBeUndefined()'] });
            return { files, expected };
        });

        check('warns on not.toBeUndefined', () => {
            const files = spec`
                it('stores a session', () => {
                    expect(store.get('abc')).not.toBeUndefined();
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: not.toBeNull()/not.toBeUndefined()'] });
            return { files, expected };
        });

        check('warns on toBeLessThan(0), where the test knows the exact value', () => {
            const files = spec`
                it('loses rating on a wrong answer', () => {
                    expect(statistics.getNetMmr()).toBeLessThan(0);
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: sign-only check against 0'] });
            return { files, expected };
        });

        check('warns on toBeGreaterThan(0) on a value that is not a length', () => {
            const files = spec`
                it('earns rating', () => {
                    expect(body.currentPlayerMMR).toBeGreaterThan(0);
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: sign-only check against 0'] });
            return { files, expected };
        });

        check('warns on the OrEqual forms against 0', () => {
            const files = spec`
                it('keeps the progress in range', () => {
                    expect(progress).toBeGreaterThanOrEqual(0);
                    expect(progress).toBeLessThanOrEqual(0);
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: sign-only check against 0', 'spec.test.ts:3: sign-only check against 0'] });
            return { files, expected };
        });

        check('reports a length check once, as length > 0', () => {
            const files = spec`
                it('lists the sessions', () => {
                    expect(store.list().length).toBeGreaterThan(0);
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: length > 0'] });
            return { files, expected };
        });

        check('passes on a bound other than 0', () => {
            const files = spec`
                it('earns the starting rating', () => {
                    expect(body.currentPlayerMMR).toBeGreaterThan(STARTING_MMR);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes on exists(), where presence is the whole contract', () => {
            const files = spec`
                it('renders the modal', () => {
                    expect(wrapper.find('#statistics-modal').exists()).toBe(true);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes when the test checks the exact value it knows', () => {
            const files = spec`
                it('stores a session', () => {
                    expect(store.get('abc')).toEqual({ id: 'abc', questionerType: 'developer' });
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes on toBeUndefined, which names one exact value', () => {
            const files = spec`
                it('clears the session', () => {
                    expect(store.get('abc')).toBeUndefined();
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });
    });

    // The expected value read from the code under test passes when that value
    // is wrong: drafted-topics.test.js read MAX_DRAFTED_TAGS from
    // player-questioner.js, so a 20 there would still pass.
    describe('an expected value that is a name, not a literal', () => {
        check('fails when the expected value is imported from the code under test', () => {
            const files = spec`
                import { MAX_DRAFTED_TAGS } from '../src/player-questioner.js';
                it('caps the drafted tags', () => {
                    expect(maxTags).toBe(MAX_DRAFTED_TAGS);
                });
            `;
            const expected = fails(1, { importedExpected: [
                'spec.test.ts:3: MAX_DRAFTED_TAGS is imported from ../src/player-questioner.js, the code under test; write the expected value as a literal',
            ] });
            return { files, expected };
        });

        check('fails when the name comes through require', () => {
            const files = spec`
                const { MAX_DRAFTED_TAGS } = require('../src/player-questioner.js');
                it('drafts no more than the cap', () => {
                    expect(sitting.draftedTags).toHaveLength(MAX_DRAFTED_TAGS);
                });
            `;
            const expected = fails(1, { importedExpected: [
                'spec.test.ts:3: MAX_DRAFTED_TAGS is imported from ../src/player-questioner.js, the code under test; write the expected value as a literal',
            ] });
            return { files, expected };
        });

        check('fails when the expected value is read off an imported table', () => {
            const files = spec`
                import { FACTOR_LABELS } from '../src/work-style-question.js';
                it('names the leading factor', () => {
                    expect(questioner.getPersonalityType()).toBe(FACTOR_LABELS['patience']);
                });
            `;
            const expected = fails(1, { importedExpected: [
                'spec.test.ts:3: FACTOR_LABELS is imported from ../src/work-style-question.js, the code under test; write the expected value as a literal',
            ] });
            return { files, expected };
        });

        check('fails with chai eq', () => {
            const files = spec`
                import { STARTING_MMR } from '../src/player.js';
                it('starts a player at the starting MMR', () => {
                    expect(player.mmr).to.eq(STARTING_MMR);
                });
            `;
            const expected = fails(1, { importedExpected: [
                'spec.test.ts:3: STARTING_MMR is imported from ../src/player.js, the code under test; write the expected value as a literal',
            ] });
            return { files, expected };
        });

        check('passes an identity check on an imported object', () => {
            const files = spec`
                import { trackById, backendDeveloperTrack } from '../src/role-track.js';
                it('finds the backend developer track', () => {
                    expect(trackById('backend-developer')).toBe(backendDeveloperTrack);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes a name from support, which is test code', () => {
            const files = spec`
                import { HOST } from './support/api';
                it('posts to the host', () => {
                    expect(url).toBe(HOST);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes an imported name used as an input', () => {
            const files = spec`
                import { MAX_DRAFTED_TAGS } from '../src/player-questioner.js';
                it('refuses one tag over the cap', () => {
                    expect(draft(MAX_DRAFTED_TAGS + 1).statusCode).toBe(400);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('warns when a local const only names the expected literal', () => {
            const files = spec`
                const SITTING = 99;
                it('asks the whole sitting', () => {
                    expect(questioner.totalQuestionsNeeded).toBe(SITTING);
                });
            `;
            const expected = passes(1, { namedLiteral: [
                'spec.test.ts:3: SITTING names a literal; write the literal as the expected value',
            ] });
            return { files, expected };
        });

        check('passes a local literal used as an input', () => {
            const files = spec`
                const RIGHT_ON_A_ZERO_DRAW = 3;
                it('marks the right answer correct', () => {
                    expect(answer(RIGHT_ON_A_ZERO_DRAW).correctAnswer).toBe(true);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes an object the test saved and reads back', () => {
            const files = spec`
                const SITTING = { sessionId: 'session-1', playerName: 'Evan' };
                it('reads back a saved sitting', async () => {
                    await repository.save(SITTING);
                    expect(await repository.findById('session-1')).toEqual(SITTING);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes the literal', () => {
            const files = spec`
                it('asks the whole sitting', () => {
                    expect(questioner.totalQuestionsNeeded).toBe(99);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('fails when the name comes through await import()', () => {
            const files = spec`
                it('caps the drafted tags', async () => {
                    const { MAX_DRAFTED_TAGS } = await import('../src/player-questioner.js');
                    expect(maxTags).toBe(MAX_DRAFTED_TAGS);
                });
            `;
            const expected = fails(1, { importedExpected: [
                'spec.test.ts:3: MAX_DRAFTED_TAGS is imported from ../src/player-questioner.js, the code under test; write the expected value as a literal',
            ] });
            return { files, expected };
        });

        check('fails under the alias the spec gives the import', () => {
            const files = spec`
                import { MAX_DRAFTED_TAGS as TAG_CAP } from '../src/player-questioner.js';
                it('caps the drafted tags', () => {
                    expect(maxTags).toBe(TAG_CAP);
                });
            `;
            const expected = fails(1, { importedExpected: [
                'spec.test.ts:3: TAG_CAP is imported from ../src/player-questioner.js, the code under test; write the expected value as a literal',
            ] });
            return { files, expected };
        });

        check('passes an import inside a comment', () => {
            const files = spec`
                // import { MAX_DRAFTED_TAGS } from '../src/player-questioner.js';
                const MAX_DRAFTED_TAGS = readCap();
                it('caps the drafted tags', () => {
                    expect(maxTags).toBe(MAX_DRAFTED_TAGS);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes a literal const inside a block comment', () => {
            const files = spec`
                /*
                const SITTING = 99;
                */
                const SITTING = questionsIn(bank);
                it('asks the whole sitting', () => {
                    expect(questioner.totalQuestionsNeeded).toBe(SITTING);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('warns on a string const as well as a number', () => {
            const files = spec`
                const DEV_ORIGIN = 'http://localhost:5173';
                it('allows the dev origin', () => {
                    expect(allowedOrigin('dev')).toBe(DEV_ORIGIN);
                });
            `;
            const expected = passes(1, { namedLiteral: [
                'spec.test.ts:3: DEV_ORIGIN names a literal; write the literal as the expected value',
            ] });
            return { files, expected };
        });
    });

    describe('an expected value that the test computes', () => {
        check('warns on a formula copied from the code under test', () => {
            const files = spec`
                it('totals a discounted order with tax', () => {
                    expect(total(order)).toBe(amount * (1 - discount) * 1.08);
                });
            `;
            const finding = COMPUTED('amount * (1 - discount) * 1.08');
            const expected = passes(1, { computed: [finding] });
            return { files, expected };
        });

        check('warns on arithmetic over a parameter row in assert style', () => {
            const files = spec`
                it('adds the tax', () => {
                    assert.equal(totalCost, 5 * multiplier);
                });
            `;
            const finding = COMPUTED('5 * multiplier');
            const expected = passes(1, { computed: [finding] });
            return { files, expected };
        });

        check('warns on arithmetic inside a call, which is not a name', () => {
            const files = spec`
                it('awards half the question MMR', () => {
                    expect(gain).to.eq(Math.round(worth * 0.5));
                });
            `;
            const finding = COMPUTED('Math.round(worth * 0.5)');
            const expected = passes(1, { computed: [finding] });
            return { files, expected };
        });

        check('warns on a delta between two reads too, which a reader keeps', () => {
            const files = spec`
                it('counts down the questions left', () => {
                    expect(second.remaining).toBe(first.remaining - 10);
                });
            `;
            const finding = COMPUTED('first.remaining - 10');
            const expected = passes(1, { computed: [finding] });
            return { files, expected };
        });

        check('passes the literal, with the formula in a comment', () => {
            const files = spec`
                it('totals a discounted order with tax', () => {
                    expect(total(order)).toBe(97.2); // 100 * (1 - 0.1) * 1.08
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });

        check('passes a negative literal and an exponent', () => {
            const files = spec`
                it('reads the bounds', () => {
                    expect(lowest(scores)).toBe(-1);
                    expect(epsilon()).toBe(1e-3);
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });
    });

    // A suite that asserts with chai `assert` or `node:assert` has no `expect`
    // chain, so each check above needs its assert-style form.
    describe('the assert style of chai and node:assert', () => {
        check('warns on assert.isOk, which passes for any truthy value', () => {
            const files = spec`
                it('stores a session', () => {
                    assert.isOk(store.get('abc'));
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: assert ok/exists'] });
            return { files, expected };
        });

        check('warns on ok from node:assert under another name', () => {
            const files = spec`
                it('stores a session', () => {
                    nodeAssert.ok(store.get('abc'));
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: assert ok/exists'] });
            return { files, expected };
        });

        check('warns on assert.isArray, which checks only the type', () => {
            const files = spec`
                it('lists the close units', () => {
                    assert.isArray(zergling.closeUnits);
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: assert type check'] });
            return { files, expected };
        });

        check('warns on includes inside assert.isTrue', () => {
            const files = spec`
                it('logs the correct answer', () => {
                    assert.isTrue(messages.includes('correct'));
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: assert.isTrue(x.includes(…)) collapses to a boolean; compare the value with a matcher so a failure shows it'] });
            return { files, expected };
        });

        check('warns on some compared with true by assert.equal', () => {
            const files = spec`
                it('logs the correct answer', () => {
                    assert.equal(messages.some(message => message.includes('correct')), true);
                });
            `;
            const expected = passes(1, { weak: ['spec.test.ts:2: assert.equal(x.some(…)) collapses to a boolean; compare the value with a matcher so a failure shows it'] });
            return { files, expected };
        });

        check('fails on === inside assert.isTrue', () => {
            const files = spec`
                it('scores three', () => {
                    assert.isTrue(score === 3);
                });
            `;
            const expected = fails(1, { folded: ['spec.test.ts:2: comparison inside the assertion; compare with a matcher so a failure shows both values'] });
            return { files, expected };
        });

        check('fails on < compared with true by assert.equal', () => {
            const files = spec`
                it('stays under the cap', () => {
                    assert.equal(score < cap, true);
                });
            `;
            const expected = fails(1, { folded: ['spec.test.ts:2: comparison inside the assertion; compare with a matcher so a failure shows both values'] });
            return { files, expected };
        });

        check('fails on < inside ok from node:assert, and does not also call it weak', () => {
            const files = spec`
                it('stays under the cap', () => {
                    nodeAssert.ok(score < cap);
                });
            `;
            const expected = fails(1, { folded: ['spec.test.ts:2: comparison inside the assertion; compare with a matcher so a failure shows both values'] });
            return { files, expected };
        });

        check('fails when assert.equal expects a constant from the code under test', () => {
            const files = spec`
                import { MAX_UNITS } from '../src/units.js';
                it('caps the units', () => {
                    assert.equal(count(), MAX_UNITS);
                });
            `;
            const expected = fails(1, { importedExpected: [
                'spec.test.ts:3: MAX_UNITS is imported from ../src/units.js, the code under test; write the expected value as a literal',
            ] });
            return { files, expected };
        });

        check('passes an exact assert.equal, and a boolean that the code under test returns', () => {
            const files = spec`
                it('reads a palindrome', () => {
                    assert.equal(reverse('abc'), 'cba');
                    assert.isTrue(isPalindrome('abba'));
                });
            `;
            const expected = passes(1);
            return { files, expected };
        });
    });
});
