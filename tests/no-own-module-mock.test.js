import { runRule } from './support/rule-tester.js';

/**
 * Mocks of the project's own modules, from trivia-dota-2. Each `after` imports the real module.
 * Only 568a5fe4 holds a real fix: it dropped the SimpleCard stub and read the rendered heading.
 * The other `after` code deletes the mock, and fakes the network where the module calls it.
 */
const cases = [
    {
        source: 'trivia-dota-2@568a5fe4^:frontend/test/features/lobby/GameLobby.test.ts:6',
        errors: ['mocked'],
        before: `import GameLobby from '../../../src/features/lobby/GameLobby.vue';

        // Stub the SimpleCard child so tests focus only on GameLobby behaviour
        vi.mock('../../../src/components/SimpleCard.vue', () => ({
          default: {
            name: 'SimpleCard',
            props: ['title', 'description', 'showReadMore', 'showHeader'],
            template: '<div data-testid="simple-card" :data-title="title" :data-description="description" />',
          },
        }));

        it('passes "Choose Your Quiz" as the SimpleCard title when no game instance', () => {
          const wrapper = mountLobby(false);
          const card = wrapper.findComponent({ name: 'SimpleCard' });
          expect(card.props('title')).toBe('Choose Your Quiz');
        });`,
        after: `import GameLobby from '../../../src/features/lobby/GameLobby.vue';

        it('renders the "Select Your Assessment" heading when no game instance', () => {
          const wrapper = mountLobby(false);
          expect(wrapper.find('h1').text()).toContain('Select Your Assessment');
        });`,
    },
    {
        source: 'trivia-dota-2/frontend/test/pages/game-page.test.ts:11',
        errors: ['mocked'],
        before: `import { startQuiz } from '../../src/start-quiz';

        // QUIZ-628. "Play again" starts through the same call a branch
        // does. Mocked here, so a test says what the server answered.
        vi.mock('../../src/start-quiz', () => {
          const mockedStartQuiz = vi.fn();
          return { startQuiz: mockedStartQuiz };
        });`,
        after: `import { mockFetchJson } from '../support/fetch-stubs';

        // QUIZ-628. "Play again" starts through the same call a branch
        // does. The fetch is faked here, so a test says what the server answered.
        afterEach(() => vi.unstubAllGlobals());`,
    },
    {
        source: 'trivia-dota-2@ae4b94ce^:frontend/test/pages/game-page.test.ts:11',
        errors: ['mocked'],
        before: `vi.mock('../../src/start-quiz', () => ({ startQuiz: vi.fn() }));`,
        after: `afterEach(() => vi.unstubAllGlobals());`,
    },
    {
        source: 'trivia-dota-2/frontend/test/features/gameplay/game-play.test.ts:13',
        errors: ['mocked'],
        before: `import GamePlay from '../../../src/features/gameplay/GamePlay.vue';

        // Stub ButtonGroup so tests drive answer selection via emits,
        // without depending on ButtonGroup's internal DOM.
        vi.mock('../../../src/components/ButtonGroup.vue', () => ({
          default: {
            name: 'ButtonGroup',
            props: ['buttons', 'direction', 'maxWidth', 'gap'],
            emits: ['buttonClick'],
            template: '<div data-testid="button-group" />',
          },
        }));`,
        after: `import GamePlay from '../../../src/features/gameplay/GamePlay.vue';

        // Tests drive answer selection by clicking the real buttons.`,
    },
    {
        source: 'trivia-dota-2/frontend/test/pages/game-page.test.ts:29',
        errors: ['mocked'],
        before: `import Main from '../../src/pages/GamePage.vue';

        // GamePage loads this one with defineAsyncComponent, which reads \`__esModule\`.
        vi.mock('../../src/features/lessons/LessonPage.vue', () => ({
          __esModule: true,
          default: {
            name: 'LessonPage',
            props: ['hostAddress', 'lessonId'],
            template: '<div data-testid="lesson-page" />',
          },
        }));`,
        after: `import Main from '../../src/pages/GamePage.vue';`,
    },
    {
        source: 'trivia-dota-2/frontend/test/pages/game-page.test.ts:74',
        errors: ['mocked'],
        before: `vi.mock('../../src/components/Navbar.vue', () => ({
          default: {
            name: 'Navbar',
            props: ['items', 'activeItem'],
            emits: ['itemClick'],
            template: '<nav data-testid="navbar" />',
          },
        }));

        /**
        GamePage reads \`?track=\` once, when it mounts. No param opens the first track.
        */
        const mountMain = (search = '?track=backend-developer') => {
          globalThis.history.replaceState(noHistoryState,'', \`/\${search}\`);
          return mount(Main, { props: { msg: 'Developer Knowledge Quiz', hostAddress: 'http://localhost:3000' } });
        };`,
        after: `/**
        GamePage reads \`?track=\` once, when it mounts. No param opens the first track.
        */
        const mountMain = (search = '?track=backend-developer') => {
          globalThis.history.replaceState(noHistoryState,'', \`/\${search}\`);
          return mount(Main, { props: { msg: 'Developer Knowledge Quiz', hostAddress: 'http://localhost:3000' } });
        };`,
    },
    {
        source: 'trivia-dota-2/frontend/test/pages/game-page.test.ts:19',
        errors: ['mocked'],
        before: `// Stub every child so tests only exercise GamePage.vue's own state machine.
        // Each stub declares the same emits as its real counterpart so we can
        // trigger them from test code.
        vi.mock('../../src/features/role-track/RoleTrack.vue', () => ({
          default: {
            name: 'RoleTrack',
            props: ['hostAddress', 'trackId'],
            emits: ['gameCreated'],
            template: '<div data-testid="role-track" />',
          },
        }));

        const isShown = (wrapper, name) => childNamed(wrapper, name).exists();`,
        after: `const isShown = (wrapper, name) => childNamed(wrapper, name).exists();`,
    },
    {
        source: 'trivia-dota-2@32c4e39e^:frontend/test/features/player-setup/PlayerSetup.test.ts:9',
        errors: ['mocked'],
        before: `import PlayerSetup from '../../../src/features/player-setup/PlayerSetup.vue';
        import { mockFetchJson } from '../../support/fetch-stubs';

        // Stub SimpleForm so tests drive PlayerSetup behaviour directly,
        // without depending on SimpleForm's internal DOM or submit mechanics.
        vi.mock('../../../src/components/SimpleForm.vue', () => ({
          default: {
            name: 'SimpleForm',
            props: ['title', 'fields', 'submitButtonText', 'gridColumns', 'buttonAlignment'],
            emits: ['submit'],
            template: '<form data-testid="simple-form" :data-title="title" :data-submit-text="submitButtonText" />',
          },
        }));`,
        after: `import PlayerSetup from '../../../src/features/player-setup/PlayerSetup.vue';
        import { mockFetchJson } from '../../support/fetch-stubs';`,
    },
    {
        source: 'trivia-dota-2@d4a5d7f5:frontend/tests/main.test.ts:8',
        errors: ['mocked', 'mocked'],
        before: `import Main from '../src/components/Main.vue';

        vi.mock('../src/components/GameLobby.vue', () => ({
          default: {
            name: 'GameLobby',
            props: ['gameInstance', 'hostAddress'],
            emits: ['gameCreated'],
            template: '<div data-testid="game-lobby" />',
          },
        }));

        vi.mock('../src/components/PlayerSetup.vue', () => ({
          default: {
            name: 'PlayerSetup',
            props: ['gameInstance', 'sessionId', 'hostAddress', 'questionerType'],
            emits: ['playersAdded'],
            template: '<div data-testid="player-setup" />',
          },
        }));`,
        after: `import Main from '../src/components/Main.vue';`,
    },
    {
        source: 'trivia-dota-2/frontend/test/pages/game-page.test.ts:57',
        errors: ['mocked'],
        before: `vi.mock('../../src/features/game-over/GameOver.vue', () => ({
          default: {
            name: 'GameOver',
            props: ['finalMmr', 'correctAnswers', 'sessionId', 'hostAddress', 'questionerType', 'topic'],
            emits: ['restart', 'replay'],
            template: '<div data-testid="game-over" />',
          },
        }));

        const childNamed = (wrapper, name) => wrapper.findComponent({ name });`,
        after: `const childNamed = (wrapper, name) => wrapper.findComponent({ name });`,
    },
];

runRule('writing-tests/no-own-module-mock', {
    valid: [
        'vi.mock("node:fs")',
        'jest.mock("axios")',
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
    ],
    invalid: [
        { code: 'vi.mock("../src/pricing.js")', errors: [{ messageId: 'mocked', data: { path: '../src/pricing.js' } }] },
        { code: 'jest.mock("@/db")', errors: 1 },
        ...cases.map(({ source, errors, before }) => ({ name: `before: ${source}`, code: before, errors: errors.map(messageId => ({ messageId })) })),
    ],
});
