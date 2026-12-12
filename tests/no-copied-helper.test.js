import { fixture, runRule } from './support/rule-tester.js';

const SPEC = fixture('copied/spec.test.js');

/** Every case parses JSX. The rule caches a neighbour that does not parse, so the first case to read the JSX fixture must parse JSX. */
const JSX = { parserOptions: { ecmaFeatures: { jsx: true } } };

/**
 * Helpers and string constants that real specs copied from another spec, each with a fix. Where the history holds the fix, `after` is that fix.
 * The other copy is a file under tests/fixtures/no-copied-helper/, and `file` is the spec that holds `before`.
 * The rule gives the `errors` message IDs for each `before`, and none for the `after`.
 */
const cases = [
    {
        source: 'trivia-dota-2@b01ab4f5^:server/tests/answered-questions.test.js:13',
        file: 'trivia-dota-2/answered-questions.test.js',
        errors: ['copied'],
        before: `// Resolves to https://api.0.0.1/sql, which the driver rejects before it opens a
// socket, so an unreachable database costs the suite no network wait.
const UNREACHABLE = 'postgresql://user:pass@127.0.0.1/neondb';`,
        after: `import { UNREACHABLE } from './support/database.js';`,
    },
    {
        source: 'trivia-dota-2@c89f02d2^:frontend/test/claim-history.test.ts:9',
        file: 'trivia-dota-2/claim-history.test.js',
        errors: ['copied'],
        before: `import { claimHistory, forgetClaim } from '../src/claim-history';

/**
 * QUIZ-136. The moment a player logs in the server knows them by their account,
 * so the history this browser holds has to be handed over or the sitting they
 * just finished stops being theirs.
 */
const HOST = 'http://host';`,
        after: `import { claimHistory, forgetClaim } from '../src/claim-history';
import { HOST } from './support/api';

/**
 * QUIZ-136. The moment a player logs in the server knows them by their account,
 * so the history this browser holds has to be handed over or the sitting they
 * just finished stops being theirs.
 */`,
    },
    {
        source: 'trivia-dota-2@f686b382^:domain/tests/agile-bank.test.ts:21',
        file: 'trivia-dota-2/agile-bank.test.js',
        errors: ['copied'],
        before: `const bank = [
    ...teamMemberQuestions,
    ...scrumMasterQuestions,
    ...agileCoachQuestions,
    ...enterpriseCoachQuestions,
];

const categoryOf = (question) => question.tags[0];`,
        after: `import { categoryOf } from './support/categories.js';

const bank = [
    ...teamMemberQuestions,
    ...scrumMasterQuestions,
    ...agileCoachQuestions,
    ...enterpriseCoachQuestions,
];`,
    },
    {
        source: 'trivia-dota-2@525ca430^:frontend/test/features/game-over/Statistics.test.ts:9',
        file: 'trivia-dota-2/Statistics.test.js',
        errors: ['copied', 'copied'],
        before: `import Statistics from '../../../src/features/game-over/Statistics.vue';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const HOST = 'http://localhost:3000';
const SESSION = 'session-42';`,
        after: `import Statistics from '../../../src/features/game-over/Statistics.vue';
import { HOST, SESSION } from '../../support/api';`,
    },
    {
        source: 'trivia-dota-2@742f6c78^:server/tests/session-continuity.test.js:12',
        file: 'trivia-dota-2/session-continuity.test.js',
        errors: ['copied'],
        before: `const require = createRequire(import.meta.url);

/**
 * QUIZ-099. A fresh module registry stands for a second serverless instance:
 * app.js and the domain load again, so the new app has an empty SessionStore,
 * while session-snapshots.js stays cached and keeps the one shared store the
 * two instances agree about, the way one database does in production.
 */
function buildOtherInstance() {
    Object.keys(require.cache).forEach(key => {
        if (key.includes('app.js') || key.includes('domain/dist')) {
            delete require.cache[key];
        }
    });
    return require('../src/app.js');
}

async function readyApp() {
    const handler = buildOtherInstance();
    await handler.fastify.ready();
    return handler;
}`,
        after: `import { readyApp } from './support/app.js';

// QUIZ-099. Each readyApp() stands for a second serverless instance: app.js and
// the domain load again, so the new app has an empty SessionStore, while
// session-snapshots.js stays cached and keeps the one shared store the two
// instances agree about, the way one database does in production.`,
    },
    {
        source: 'trivia-dota-2@6073bed2^:e2e/lobby-smoke.spec.ts:78',
        file: 'trivia-dota-2/lobby-smoke.spec.js',
        errors: ['copied'],
        before: [
            '/** Lobby to the first question. */',
            'async function startQuiz(page, quiz, playerName) {',
            '    await page.goto(\'/\');',
            '    await page.getByRole(\'button\', { name: new RegExp(escapeForRegExp(quiz.label)) }).click();',
            '}',
            '',
            'function escapeForRegExp(text) {',
            '    return text.replace(/[.*+?^${}()|[\\]\\\\]/g, \'\\\\$&\');',
            '}',
        ].join('\n'),
        after: `import { startQuiz, playToGameOver } from './support/candidate';`,
    },
    {
        source: 'PokerHandRangeRubyReact@25498b4f:frontend/test/MainPage/Board/EquityCalculations.spec.js:24',
        file: 'PokerHandRangeRubyReact/EquityCalculations.spec.js',
        errors: ['copied'],
        before: [
            'const store = configureStore(initialState, history);',
            '',
            'function setup(onMouseOverHandler) {',
            '  let enzymeWrapper = (',
            '    <Provider store={store}>',
            '      <Board {...onMouseOverHandler} />',
            '    </Provider>',
            '  );',
            '',
            '  return enzymeWrapper;',
            '}',
            'describe("MainPage Container", () => {',
            '  test("board renders with a white card-button object", () => {',
            '    const handBoolean = doesShareTwoCardsBetweenTwoHands("AcAd", "AcKh");',
            '    expect(handBoolean).toBe(false);',
            '  });',
            '});',
        ].join('\n'),
        after: `const store = configureStore(initialState, history);

describe("MainPage Container", () => {
  test("board renders with a white card-button object", () => {
    const handBoolean = doesShareTwoCardsBetweenTwoHands("AcAd", "AcKh");
    expect(handBoolean).toBe(false);
  });
});`,
    },
    {
        source: 'https://github.com/GoodwayGroup/lib-hapi-good-tracer/blob/5d46d16ac18fc469a299e8b5dbc33504706a84e8/spec/error.spec.js#L7',
        file: 'lib-hapi-good-tracer/error.spec.js',
        errors: ['copied'],
        before: `const plugin = require('../lib');

function sleep(ms) {
    return new Promise((resolve) => {
        setTimeout(resolve, ms);
    });
}`,
        after: `const plugin = require('../lib');
const { sleep } = require('./support/sleep');`,
    },
    {
        source: 'https://github.com/terracotta-education/terracotta/blob/fdaec6812689ccec9546de887f25762f43f1c4cf/src/main/javascript/src/services/exposures.service.spec.js#L7',
        file: 'terracotta/exposures.service.spec.js',
        errors: ['copied'],
        before: `import { exposuresService } from "./exposures.service";
import { api } from "@/store/api.module";

function mockResponse({ status, ok, text = "" }) {
  return {
    ok,
    status,
    text: () => Promise.resolve(text)
  };
}`,
        after: `import { exposuresService } from "./exposures.service";
import { api } from "@/store/api.module";
import { mockResponse } from "./support/responses";`,
    },
    {
        source: 'https://github.com/open-sorcerers/open-sorcerers/blob/5433b51f7a6e8edc832e3a148f9c4e10611875e0/projects/bequeath/src/generators.spec.js#L8',
        file: 'open-sorcerers/generators.spec.js',
        errors: ['copied', 'copied'],
        before: `import { co } from "./index"

/**
 * @example
 * @param ms
 */
function sleep(ms) {
  return done => {
    setTimeout(done, ms)
  }
}

/**
 * @example
 */
function* work() {
  yield sleep(50)
  return "yay"
}`,
        after: `import { co } from "./index"
import { sleep, work } from "./support/work"`,
    },
];

runRule('writing-tests/no-copied-helper', {
    valid: cases.map(({ source, file, after }) => ({
        name: `after: ${source}`,
        code: after,
        filename: fixture(`no-copied-helper/${file}`),
        languageOptions: JSX,
    })),
    invalid: cases.map(({ source, file, errors, before }) => ({
        name: `before: ${source}`,
        code: before,
        filename: fixture(`no-copied-helper/${file}`),
        errors: errors.map(messageId => ({ messageId })),
        languageOptions: JSX,
    })),
});

runRule('writing-tests/no-copied-helper', {
    valid: [
        { code: 'function signIn(page) { return page.goto("/home"); }', filename: SPEC },
        { code: 'function signIn(page) { return page.goto("/login"); }', filename: fixture('copied/other.test.js') },
    ],
    invalid: [
        {
            code: 'function logIn(page) {\n  // same code, new name\n  return page.goto("/login");\n}',
            filename: SPEC,
            errors: [{ messageId: 'copied', data: { name: 'logIn', other: 'signIn', file: 'tests/fixtures/copied/other.test.js' } }],
        },
        { code: 'const WELCOME = "hello there";', filename: SPEC, errors: 1 },
    ],
});
