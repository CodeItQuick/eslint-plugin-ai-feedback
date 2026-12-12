import { runRule } from './support/rule-tester.js';

/**
 * Expected values imported from the code under test, from real test files, each with its fix.
 * The trivia-dota-2 fixes are from commit e73c205b, which wrote them as literals.
 */
const cases = [
    {
        source: 'trivia-dota-2@e73c205b^:server/tests/drafted-topics.test.js:48',
        errors: ['imported'],
        before: `const { MAX_DRAFTED_TAGS, bankQuestions } = require('../src/player-questioner.js');
        it('stop at the limit, because an extra one comes from a URL and not from the picker', async () => {
            const { tags } = JSON.parse((await app.inject({ method: 'GET', url: \`/api/tags?questioner_type=\${QUIZ}\` })).body);
            const tooMany = tags.slice(0, MAX_DRAFTED_TAGS + 1).map(tag => tag.tag);

            const sitting = await start(\`&tags=\${tooMany.map(encodeURIComponent).join(',')}\`);

            expect(sitting.draftedTags).toHaveLength(MAX_DRAFTED_TAGS);
        });`,
        after: `const { MAX_DRAFTED_TAGS, bankQuestions } = require('../src/player-questioner.js');
        it('stop at the limit, because an extra one comes from a URL and not from the picker', async () => {
            const { tags } = JSON.parse((await app.inject({ method: 'GET', url: \`/api/tags?questioner_type=\${QUIZ}\` })).body);
            const tooMany = tags.slice(0, MAX_DRAFTED_TAGS + 1).map(tag => tag.tag);

            const sitting = await start(\`&tags=\${tooMany.map(encodeURIComponent).join(',')}\`);

            expect(sitting.draftedTags).toHaveLength(2); // MAX_DRAFTED_TAGS, player-questioner.js:121
        });`,
    },
    {
        source: 'trivia-dota-2@e73c205b^:server/tests/drafted-topics.test.js:77',
        errors: ['imported'],
        before: `const { MAX_DRAFTED_TAGS, bankQuestions } = require('../src/player-questioner.js');
        it('names each tag of the bank with how many questions hold it', async () => {
            const res = await app.inject({ method: 'GET', url: \`/api/tags?questioner_type=\${QUIZ}\` });

            const { tags, maxTags } = JSON.parse(res.body);
            const bank = bankQuestions(QUIZ);
            expect(maxTags).toBe(MAX_DRAFTED_TAGS);
        });`,
        after: `const { MAX_DRAFTED_TAGS, bankQuestions } = require('../src/player-questioner.js');
        it('names each tag of the bank with how many questions hold it', async () => {
            const res = await app.inject({ method: 'GET', url: \`/api/tags?questioner_type=\${QUIZ}\` });

            const { tags, maxTags } = JSON.parse(res.body);
            const bank = bankQuestions(QUIZ);
            expect(maxTags).toBe(2); // MAX_DRAFTED_TAGS, player-questioner.js:121
        });`,
    },
    {
        source: 'trivia-dota-2@e73c205b^:domain/tests/branch-rating.test.ts:44',
        errors: ['imported'],
        before: `import {
            accuracyOf,
            branchRating,
            UNPLAYED,
        } from '../src/branch-rating.js';
        it('rates a branch the player has never been asked about as not started', () => {
            expect(branchRating(0, THRESHOLD, false)).toEqual(UNPLAYED);
        });`,
        after: `import {
            accuracyOf,
            branchRating,
        } from '../src/branch-rating.js';
        it('rates a branch the player has never been asked about as not started', () => {
            expect(branchRating(0, THRESHOLD, false)).toEqual({ level: 0, label: 'Not started', progress: 0, threshold: 0 });
        });`,
    },
    {
        source: 'trivia-dota-2@e73c205b^:domain/tests/work-style-questioner.test.ts:196',
        errors: ['imported'],
        before: `import { WORK_STYLE_FACTORS, WORK_STYLE_FACTOR_LABELS } from '../src/work_style_questions/work-style-question.js';
        it('names the strongest factor as the personality type', () => {
            const questioner = new WorkStyleQuestioner();
            playSitting(questioner, favourPatienceOnly);

            expect(questioner.getPersonalityType()).toBe(WORK_STYLE_FACTOR_LABELS['patience']);
        });`,
        after: `import { WORK_STYLE_FACTORS } from '../src/work_style_questions/work-style-question.js';
        it('names the strongest factor as the personality type', () => {
            const questioner = new WorkStyleQuestioner();
            playSitting(questioner, favourPatienceOnly);

            expect(questioner.getPersonalityType()).toBe('Patience'); // work-style-question.ts:32
        });`,
    },
    {
        source: 'trivia-dota-2@e73c205b^:domain/tests/work-style-questioner.test.ts:205',
        errors: ['imported'],
        before: `import { WORK_STYLE_FACTORS, WORK_STYLE_FACTOR_LABELS } from '../src/work_style_questions/work-style-question.js';
        it('reports the current factor label as the statistics category', () => {
            const questioner = new WorkStyleQuestioner();
            questioner.displayQuestionAndAnswers();
            const factor = questioner.getCurrentFactor();

            expect(WORK_STYLE_FACTORS).toContain(factor);
            expect(questioner.getCurrentCategory()).toBe(WORK_STYLE_FACTOR_LABELS[factor]);
            expect(questioner.displayCategory()).toContain('Work Style');
            expect(questioner.getCurrentQuestionTags()).toEqual([factor]);
        });`,
        after: `import { WORK_STYLE_FACTORS } from '../src/work_style_questions/work-style-question.js';
        it('reports the current factor label as the statistics category', () => {
            // Math.random() at 0 puts communication first in the shuffled factor
            // order. Its label is in work-style-question.ts:33.
            vi.spyOn(Math, 'random').mockReturnValue(0);
            const questioner = new WorkStyleQuestioner();
            questioner.displayQuestionAndAnswers();

            expect(questioner.getCurrentFactor()).toBe('communication');
            expect(questioner.getCurrentCategory()).toBe('Good Communication Skills');
            expect(questioner.displayCategory()).toContain('Work Style');
            expect(questioner.getCurrentQuestionTags()).toEqual(['communication']);
        });`,
    },
    {
        source: 'trivia-dota-2@3b846964:domain/tests/work-style-bank.test.ts:16',
        errors: ['imported'],
        before: `import {
            WORK_STYLE_FACTORS,
            QUESTIONS_PER_FACTOR,
        } from '../src/work_style_questions/work-style-question.js';
        it('holds exactly QUESTIONS_PER_FACTOR questions in every factor', () => {
            for (const factor of WORK_STYLE_FACTORS) {
                const count = workStyleBank.filter(q => q.factor === factor).length;
                expect(count, \`factor \${factor}\`).toBe(QUESTIONS_PER_FACTOR);
            }
        });`,
        after: `import {
            WORK_STYLE_FACTORS,
        } from '../src/work_style_questions/work-style-question.js';
        it('holds exactly 11 questions in every factor', () => {
            for (const factor of WORK_STYLE_FACTORS) {
                const count = workStyleBank.filter(q => q.factor === factor).length;
                expect(count, \`factor \${factor}\`).toBe(11);
            }
        });`,
    },
    {
        source: 'https://github.com/staniska/sinumerik-highlight/blob/a9a448f5730c444cbf1e54a907a4aa77a342b550/spec/shapeFile.test.js#L96',
        errors: ['imported'],
        before: `const {
            DEFAULT_SECTION_COLOR,
            DEFAULT_SECTION_ROLE,
        } = require('../lib/shapeFile');
        test('missing COLOR: anywhere falls back to the default', () => {
            const {sections} = splitShapeFile([
                ';NAME:X',
                ';---SECTION',
                'G1 X1 Z1',
            ]);

            expect(sections[0].color).toBe(DEFAULT_SECTION_COLOR);
        });`,
        after: `const {
            DEFAULT_SECTION_ROLE,
        } = require('../lib/shapeFile');
        test('missing COLOR: anywhere falls back to the default', () => {
            const {sections} = splitShapeFile([
                ';NAME:X',
                ';---SECTION',
                'G1 X1 Z1',
            ]);

            expect(sections[0].color).toBe('#3b7dd8');
        });`,
    },
    {
        source: 'https://github.com/obot-platform/obot/blob/d8f6489391c99d74aad9c0a1dbfac1c046b16748/ui/user/src/lib/services/vmcps/camera.spec.ts#L19',
        errors: ['imported', 'imported'],
        before: `import { MAX_ZOOM, MIN_ZOOM, VMCP_CARD_HEIGHT } from './constants';
        describe('clampZoom', () => {
            it('stays within the whiteboard range', () => {
                expect(clampZoom(0.01)).toBe(MIN_ZOOM);
                expect(clampZoom(8)).toBe(MAX_ZOOM);
                expect(clampZoom(1)).toBe(1);
            });
        });`,
        after: `import { VMCP_CARD_HEIGHT } from './constants';
        describe('clampZoom', () => {
            it('stays within the whiteboard range', () => {
                expect(clampZoom(0.01)).toBe(0.25);
                expect(clampZoom(8)).toBe(1.5);
                expect(clampZoom(1)).toBe(1);
            });
        });`,
    },
    {
        source: 'https://github.com/harshanandak/forge-legacy/blob/7884eff071775fdd9ff1f64248233f29899c76c8/test/forge-issues.test.js#L394',
        errors: ['imported'],
        before: `const { DEFAULT_LEASE_TTL_MS } = require('../lib/kernel/lease-enforcer');
        test('threads session_id, worktree_id, and lease TTL into the claim mutation context (kernel d71a824b)', async () => {
            expect(captured.sessionId).toBe('sess-boundary');
            expect(captured.worktreeId).toBe('wt-boundary');
            expect(captured.leaseTtlMs).toBe(DEFAULT_LEASE_TTL_MS);
        });`,
        after: `test('threads session_id, worktree_id, and lease TTL into the claim mutation context (kernel d71a824b)', async () => {
            expect(captured.sessionId).toBe('sess-boundary');
            expect(captured.worktreeId).toBe('wt-boundary');
            expect(captured.leaseTtlMs).toBe(28_800_000); // 8 hours, lease-enforcer.js:15
        });`,
    },
    {
        source: 'https://github.com/xjustloveux/open-4wd-signaling/blob/acaf9d2aff5cfb26f9f54815333f779df60dd90e/core/room.register.spec.ts#L131',
        errors: ['imported', 'imported'],
        before: `import {
            ERR_ROOM_FULL,
            MAX_PEERS,
        } from './constants';
        it('房滿 64 人時第 65 人被拒，且錯誤碼為 room-full', async () => {
            let state = emptyRoom('lobby');
            for (let index = 0; index < MAX_PEERS; index++) {
                state = (await register(state, index + 1, \`c\${index}\`)).result.state;
            }
            expect(state.peers.size).toBe(MAX_PEERS);
            const overflow = await register(state, 200, 'c-overflow');
            expect(overflow.result.state.peers.size).toBe(MAX_PEERS);
        });`,
        after: `import {
            ERR_ROOM_FULL,
            MAX_PEERS,
        } from './constants';
        it('房滿 64 人時第 65 人被拒，且錯誤碼為 room-full', async () => {
            let state = emptyRoom('lobby');
            for (let index = 0; index < MAX_PEERS; index++) {
                state = (await register(state, index + 1, \`c\${index}\`)).result.state;
            }
            expect(state.peers.size).toBe(64);
            const overflow = await register(state, 200, 'c-overflow');
            expect(overflow.result.state.peers.size).toBe(64);
        });`,
    },
];

runRule('writing-tests/no-imported-expected-value', {
    valid: [
        'import { LIMIT } from "./limits.js"; it("x", () => { expect(clamp(LIMIT + 1)).toBe(10); });',
        'import { LIMIT } from "./support/limits.js"; it("x", () => { expect(a).toBe(LIMIT); });',
        'import { LIMIT } from "pkg"; it("x", () => { expect(a).toBe(LIMIT); });',
        'import { config } from "./config.js"; it("x", () => { expect(a).toBe(config); });',
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
    ],
    invalid: [
        { code: 'import { LIMIT } from "./limits.js"; it("x", () => { expect(clamp(99)).toBe(LIMIT); });', errors: [{ messageId: 'imported', data: { name: 'LIMIT', from: './limits.js' } }] },
        { code: 'import { LABELS } from "../labels.js"; it("x", () => { assert.equal(label(), LABELS.patience); });', errors: 1 },
        ...cases.map(({ source, errors, before }) => ({ name: `before: ${source}`, code: before, errors: errors.map(messageId => ({ messageId })) })),
    ],
});
