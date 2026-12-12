import { fixture, runRule } from './support/rule-tester.js';

const SPEC = fixture('copied/spec.test.js');

/** Every case parses JSX. The rule caches a neighbour that does not parse, so the first case to read the JSX fixture must parse JSX. */
const JSX = { parserOptions: { ecmaFeatures: { jsx: true } } };

/**
 * Helpers from real specs whose name has a different body in another spec, each with a fix.
 * The other spec is a file under tests/fixtures/no-same-name-helper/, and `file` is the spec that holds `before`.
 * A copy that drifted moves to a support module. A name that means two different things gets a name for each.
 * The rule gives the `errors` message IDs for each `before`, and none for the `after`.
 */
const cases = [
    {
        source: 'trivia-dota-2/domain/tests/belief-audit.test.ts:8',
        file: 'trivia-dota-2/belief-audit.test.js',
        errors: ['drifted'],
        before: `const citation = (over) => ({
    area: 'security',
    claimId: 'security-1',
    claim: 'A claim',
    grade: 'strong',
    role: 'key',
    sources: [],
    boundary: '',
    ...over,
});

const folklore = citation({ claim: 'Training changes behaviour', grade: 'folklore', role: 'distractor' });`,
        after: `import { citation } from './support/citations.js';

const folklore = citation({ claim: 'Training changes behaviour', grade: 'folklore', role: 'distractor' });`,
    },
    {
        source: 'trivia-dota-2/domain/tests/belief-audit.test.ts:25',
        file: 'trivia-dota-2/belief-audit.test.js',
        errors: ['drifted'],
        before: `const answer = (over = {}) =>
    ({ question: 'A question', correct: false, citations: [folklore, measured], ...over });

it('lists a wrong answer whose question carries a folklore claim', () => {
    const audited = beliefAudit([answer()]);
});`,
        after: `const auditedAnswer = (over = {}) =>
    ({ question: 'A question', correct: false, citations: [folklore, measured], ...over });

it('lists a wrong answer whose question carries a folklore claim', () => {
    const audited = beliefAudit([auditedAnswer()]);
});`,
    },
    {
        source: 'trivia-dota-2/domain/tests/mastery-map.test.ts:7',
        file: 'trivia-dota-2/mastery-map.test.js',
        errors: ['drifted'],
        before: `// A bank question reduced to the two fields the map reads.
const question = (tags, isCovered = false) => ({ tags, covered: isCovered });

it('counts every question of the bank under each of its tags', () => {
    const map = masteryMap([question(['seams', 'legacy']), question(['seams'])], []);
});`,
        after: `// A bank question reduced to the two fields the map reads.
const bankQuestion = (tags, isCovered = false) => ({ tags, covered: isCovered });

it('counts every question of the bank under each of its tags', () => {
    const map = masteryMap([bankQuestion(['seams', 'legacy']), bankQuestion(['seams'])], []);
});`,
    },
    {
        source: 'trivia-dota-2/frontend/test/features/lessons/folklore-list.test.ts:19',
        file: 'trivia-dota-2/folklore-list.test.js',
        errors: ['drifted'],
        before: `const mountList = () => mountAndFlush(FolkloreList, { hostAddress: HOST, area: 'agent_specs' });

it('shows each claim with its boundary', async () => {
    const wrapper = await mountList();
});`,
        after: `const mountFolkloreList = () => mountAndFlush(FolkloreList, { hostAddress: HOST, area: 'agent_specs' });

it('shows each claim with its boundary', async () => {
    const wrapper = await mountFolkloreList();
});`,
    },
    {
        source: 'trivia-dota-2/server/tests/branch-progress.test.js:14',
        file: 'trivia-dota-2/branch-progress.test.js',
        errors: ['drifted'],
        before: `const silent = { error: () => {} };
const progressWithoutADatabase = () =>
    new PostgresBranchProgress({ connectionString: UNREACHABLE, logger: silent });`,
        after: `const silent = { error: () => {} };
const branchProgressWithoutADatabase = () =>
    new PostgresBranchProgress({ connectionString: UNREACHABLE, logger: silent });`,
    },
    {
        source: 'trivia-dota-2/frontend/test/features/lessons/evidence-badges.test.ts:6',
        file: 'trivia-dota-2/evidence-badges.test.js',
        errors: ['drifted'],
        before: `const claim = (claimId, boundary, sources) =>
  ({ claimId, claim: \`Claim \${claimId}\`, grade: 'moderate', boundary, sources });

const CLAIMS = [
  claim('p-2', '', []),
];`,
        after: `import { claim } from '../../support/claims';

const CLAIMS = [
  claim('p-2', '', []),
];`,
    },
    {
        source: 'cacheing-strategies/test/cache/refreshAheadCache.test.js:4',
        file: 'cacheing-strategies/refreshAheadCache.test.js',
        errors: ['drifted'],
        before: `function makeCache(mockFn, { ttlMs = 1000, refreshThreshold = 0.75, now = () => Date.now() } = {}) {
  return new RefreshAheadCache(mockFn, { ttlMs, refreshThreshold, now });
}`,
        after: `const { makeCache } = require('../support/refreshAheadCaches');`,
    },
    {
        source: 'cacheing-strategies/test/logWriter.sizeBasedFlush.test.js:8',
        file: 'cacheing-strategies/logWriter.sizeBasedFlush.test.js',
        errors: ['drifted'],
        before: `function makeWriter(bufferSize = 5, flushIntervalMs = 60000, bufferStrategy) {
  const written = [];
  const writeBuffer = new SizeBasedFlushBuffer(
    (items) => items.forEach((item) => written.push(item)),
    { bufferSize: 1 },
  );
  const logWriter = new LogWriter('app.log', {
    bufferSize,
    flushIntervalMs,
    bufferStrategy,
    writer: (filePath, data) => writeBuffer.add({ filePath, data }),
  });
  return { logWriter, writeBuffer, written };
}`,
        after: `function makeSizeBasedWriter(bufferSize = 5, flushIntervalMs = 60000, bufferStrategy) {
  const written = [];
  const writeBuffer = new SizeBasedFlushBuffer(
    (items) => items.forEach((item) => written.push(item)),
    { bufferSize: 1 },
  );
  const logWriter = new LogWriter('app.log', {
    bufferSize,
    flushIntervalMs,
    bufferStrategy,
    writer: (filePath, data) => writeBuffer.add({ filePath, data }),
  });
  return { logWriter, writeBuffer, written };
}`,
    },
    {
        source: 'PokerHandRangeRubyReact/backend/frontend/src/test/MainPage/Board/index.spec.js:16',
        file: 'PokerHandRangeRubyReact/Board.index.spec.js',
        errors: ['drifted'],
        before: [
            'function setup(onMouseOverHandler) {',
            '  let enzymeWrapper = (',
            '    <Provider store={store}>',
            '      <Board {...onMouseOverHandler} />',
            '    </Provider>',
            '  );',
            '',
            '  return enzymeWrapper;',
            '}',
        ].join('\n'),
        after: [
            'function setupBoard(onMouseOverHandler) {',
            '  let enzymeWrapper = (',
            '    <Provider store={store}>',
            '      <Board {...onMouseOverHandler} />',
            '    </Provider>',
            '  );',
            '',
            '  return enzymeWrapper;',
            '}',
        ].join('\n'),
    },
    {
        source: 'TddSqlLite/typescript/tests/Database/internals/btree.test.ts:4',
        file: 'TddSqlLite/btree.test.js',
        errors: ['drifted'],
        before: `function makeRow(id) {
  const row = new Row();
  row.id = id;
  row.email = "test@user.com";
  row.username = "test-user";
  return row;
}`,
        after: `import { makeRow } from "../../support/rows";`,
    },
];

runRule('writing-tests/no-same-name-helper', {
    valid: cases.map(({ source, file, after }) => ({
        name: `after: ${source}`,
        code: after,
        filename: fixture(`no-same-name-helper/${file}`),
        languageOptions: JSX,
    })),
    invalid: cases.map(({ source, file, errors, before }) => ({
        name: `before: ${source}`,
        code: before,
        filename: fixture(`no-same-name-helper/${file}`),
        errors: errors.map(messageId => ({ messageId })),
        languageOptions: JSX,
    })),
});

runRule('writing-tests/no-same-name-helper', {
    valid: [{ code: 'function openCart(page) { return page.goto("/cart"); }', filename: SPEC }],
    invalid: [{
        code: 'function openCart(page, id) { return page.goto(`/cart/${id}`); }',
        filename: SPEC,
        errors: [{ messageId: 'drifted', data: { name: 'openCart', files: 'tests/fixtures/copied/other.test.js' } }],
    }],
});
