import { runRule } from './support/rule-tester.js';

/**
 * Copied test bodies from real code. Each `before` holds the first test and its copy, which sat
 * further down the file. The copy checks nothing new, so each `after` deletes it.
 */
const cases = [
    {
        source: 'cacheing-strategies/test/buffer/doubleBuffer.test.js:213',
        errors: ['duplicate'],
        before: `test('moves back buffer items to the front buffer', () => {
          const buffer = new DoubleBuffer();

          buffer.write('a');
          buffer.write('b');
          buffer.swap();

          expect(buffer.readSize).toBe(2);
        });

        test('reflects the number of items in the front buffer after a swap', () => {
          const buffer = new DoubleBuffer();

          buffer.write('a');
          buffer.write('b');
          buffer.swap();

          expect(buffer.readSize).toBe(2);
        });`,
        after: `test('moves back buffer items to the front buffer', () => {
          const buffer = new DoubleBuffer();

          buffer.write('a');
          buffer.write('b');
          buffer.swap();

          expect(buffer.readSize).toBe(2);
        });`,
    },
    {
        source: 'cacheing-strategies/test/buffer/explicitFlushBuffer.test.js:127',
        errors: ['duplicate'],
        before: `describe('flush', () => {
          test('resets the buffer after a flush', () => {
            const buffer = new ExplicitFlushBuffer(jest.fn());

            buffer.add('a');
            buffer.flush();

            expect(buffer.size).toBe(0);
          });
        });

        describe('size', () => {
          test('is 0 after a flush', () => {
            const buffer = new ExplicitFlushBuffer(jest.fn());

            buffer.add('a');
            buffer.flush();

            expect(buffer.size).toBe(0);
          });
        });`,
        after: `describe('flush', () => {
          test('resets the buffer after a flush', () => {
            const buffer = new ExplicitFlushBuffer(jest.fn());

            buffer.add('a');
            buffer.flush();

            expect(buffer.size).toBe(0);
          });
        });`,
    },
    {
        source: 'cacheing-strategies/test/buffer/ringBuffer.test.js:145',
        errors: ['duplicate'],
        before: `test('overwrites the oldest item when full', () => {
          const buffer = new RingBuffer({ capacity: 3 });

          buffer.write('a');
          buffer.write('b');
          buffer.write('c');
          buffer.write('d');

          expect(buffer.toArray()).toEqual(['b', 'c', 'd']);
        });

        test('reflects only the surviving window after overwriting', () => {
          const buffer = new RingBuffer({ capacity: 3 });

          buffer.write('a');
          buffer.write('b');
          buffer.write('c');
          buffer.write('d');

          expect(buffer.toArray()).toEqual(['b', 'c', 'd']);
        });`,
        after: `test('overwrites the oldest item when full', () => {
          const buffer = new RingBuffer({ capacity: 3 });

          buffer.write('a');
          buffer.write('b');
          buffer.write('c');
          buffer.write('d');

          expect(buffer.toArray()).toEqual(['b', 'c', 'd']);
        });`,
    },
    {
        source: 'cacheing-strategies/test/buffer/slidingWindowBuffer.test.js:74',
        errors: ['duplicate'],
        before: `test('drops the oldest item when capacity is reached', () => {
          const buffer = new SlidingWindowBuffer({ capacity: 3 });

          buffer.add('a');
          buffer.add('b');
          buffer.add('c');
          buffer.add('d');

          expect(buffer.getWindow()).toEqual(['b', 'c', 'd']);
        });

        test('returns only the most recent items when over capacity', () => {
          const buffer = new SlidingWindowBuffer({ capacity: 3 });

          buffer.add('a');
          buffer.add('b');
          buffer.add('c');
          buffer.add('d');

          expect(buffer.getWindow()).toEqual(['b', 'c', 'd']);
        });`,
        after: `test('drops the oldest item when capacity is reached', () => {
          const buffer = new SlidingWindowBuffer({ capacity: 3 });

          buffer.add('a');
          buffer.add('b');
          buffer.add('c');
          buffer.add('d');

          expect(buffer.getWindow()).toEqual(['b', 'c', 'd']);
        });`,
    },
    {
        source: 'cacheing-strategies/test/buffer/slidingWindowBuffer.test.js:125',
        errors: ['duplicate'],
        before: `test('does not exceed capacity after many adds', () => {
          const buffer = new SlidingWindowBuffer({ capacity: 3 });

          for (let i = 0; i < 10; i++) buffer.add(i);

          expect(buffer.size).toBe(3);
        });

        test('does not exceed capacity', () => {
          const buffer = new SlidingWindowBuffer({ capacity: 3 });

          for (let i = 0; i < 10; i++) buffer.add(i);

          expect(buffer.size).toBe(3);
        });`,
        after: `test('does not exceed capacity after many adds', () => {
          const buffer = new SlidingWindowBuffer({ capacity: 3 });

          for (let i = 0; i < 10; i++) buffer.add(i);

          expect(buffer.size).toBe(3);
        });`,
    },
    {
        source: 'cacheing-strategies/test/buffer/tripleBuffer.test.js:244',
        errors: ['duplicate'],
        before: `describe('present', () => {
          test('moves write buffer contents to the ready buffer', () => {
            const buffer = new TripleBuffer();

            buffer.write('a');
            buffer.write('b');
            buffer.present();

            expect(buffer.readySize).toBe(2);
          });
        });

        describe('readySize', () => {
          test('reflects the number of items after present', () => {
            const buffer = new TripleBuffer();

            buffer.write('a');
            buffer.write('b');
            buffer.present();

            expect(buffer.readySize).toBe(2);
          });
        });`,
        after: `describe('present', () => {
          test('moves write buffer contents to the ready buffer', () => {
            const buffer = new TripleBuffer();

            buffer.write('a');
            buffer.write('b');
            buffer.present();

            expect(buffer.readySize).toBe(2);
          });
        });`,
    },
    {
        source: 'cacheing-strategies/test/cache/lfuCache.test.js:86',
        errors: ['duplicate'],
        before: `test('evicts the least frequently used entry when at capacity', async () => {
          const mockFib = jest.fn((n) => Promise.resolve(n));
          const cache = new LfuCache(mockFib, { capacity: 3 });

          await cache.get(1); // freq: 1:1, 2:1, 3:1
          await cache.get(2);
          await cache.get(3);
          await cache.get(1); // freq: 1:2, 2:1, 3:1
          await cache.get(1); // freq: 1:3, 2:1, 3:1
          await cache.get(2); // freq: 1:3, 2:2, 3:1 — 3 is LFU

          await cache.get(4); // evicts 3 (freq=1)
          expect(mockFib).toHaveBeenCalledTimes(4);

          await cache.get(3); // 3 was evicted, must re-fetch
          expect(mockFib).toHaveBeenCalledTimes(5);

          await cache.get(1); // 1 still in cache
          await cache.get(2); // 2 still in cache
          expect(mockFib).toHaveBeenCalledTimes(5);
        });

        test('increments frequency on each cache hit', async () => {
          const mockFib = jest.fn((n) => Promise.resolve(n));
          const cache = new LfuCache(mockFib, { capacity: 3 });

          await cache.get(1);
          await cache.get(2);
          await cache.get(3);

          await cache.get(1); // freq 1 → 2
          await cache.get(1); // freq 2 → 3
          await cache.get(2); // freq 1 → 2 — LFU is now 3 (freq=1)

          await cache.get(4); // evicts 3
          expect(mockFib).toHaveBeenCalledTimes(4);

          await cache.get(3); // 3 was evicted
          expect(mockFib).toHaveBeenCalledTimes(5);

          await cache.get(1); // 1 still in cache
          await cache.get(2); // 2 still in cache
          expect(mockFib).toHaveBeenCalledTimes(5);
        });`,
        after: `test('evicts the least frequently used entry when at capacity', async () => {
          const mockFib = jest.fn((n) => Promise.resolve(n));
          const cache = new LfuCache(mockFib, { capacity: 3 });

          await cache.get(1); // freq: 1:1, 2:1, 3:1
          await cache.get(2);
          await cache.get(3);
          await cache.get(1); // freq: 1:2, 2:1, 3:1
          await cache.get(1); // freq: 1:3, 2:1, 3:1
          await cache.get(2); // freq: 1:3, 2:2, 3:1 — 3 is LFU

          await cache.get(4); // evicts 3 (freq=1)
          expect(mockFib).toHaveBeenCalledTimes(4);

          await cache.get(3); // 3 was evicted, must re-fetch
          expect(mockFib).toHaveBeenCalledTimes(5);

          await cache.get(1); // 1 still in cache
          await cache.get(2); // 2 still in cache
          expect(mockFib).toHaveBeenCalledTimes(5);
        });`,
    },
    {
        source: 'cacheing-strategies/test/writeAheadLog.test.js:150',
        errors: ['duplicate'],
        before: `describe('insert', () => {
          test('records are not visible in the table before a checkpoint', () => {
            const wal = new WriteAheadLog();

            wal.insert({ id: 1, name: 'Alice' });

            expect(wal.read(1)).toBeNull();
          });
        });

        describe('read', () => {
          test('returns null for a record that is in the journal but not yet checkpointed or recovered', () => {
            const wal = new WriteAheadLog();

            wal.insert({ id: 1, name: 'Alice' });

            expect(wal.read(1)).toBeNull();
          });
        });`,
        after: `describe('insert', () => {
          test('records are not visible in the table before a checkpoint', () => {
            const wal = new WriteAheadLog();

            wal.insert({ id: 1, name: 'Alice' });

            expect(wal.read(1)).toBeNull();
          });
        });`,
    },
    {
        source: 'TddSqlLite/typescript/tests/repl.test.ts:367',
        errors: ['duplicate'],
        before: `it("CanRecognizeWhenKeywordInvalid", () => {
          const writeLineWrapper = new FakeConsoleWriteLineWrapper();
          const repl = new Repl(
            writeLineWrapper,
            new FakeConsoleInputWrapper(["invalid command", ".exit"]),
            new Table(new FakeDbFileHandler(), "database"),
            new FakeDbFileHandler()
          );
          repl.start();
          const messages = writeLineWrapper.retrieveMessage();
          expect(messages).toContain(INTRO_TEXT);
          expect(messages).toContain(
            "Unrecognized keyword at start of 'invalid command'."
          );
          expect(messages.filter((x) => x === "sqlite> ")).toHaveLength(2);
          expect(messages).toHaveLength(4);
        });

        it("CanRecognizeWhenCommandInvalid", () => {
          const writeLineWrapper = new FakeConsoleWriteLineWrapper();
          const repl = new Repl(
            writeLineWrapper,
            new FakeConsoleInputWrapper(["invalid command", ".exit"]),
            new Table(new FakeDbFileHandler(), "database"),
            new FakeDbFileHandler()
          );
          repl.start();
          const messages = writeLineWrapper.retrieveMessage();
          expect(messages).toContain(INTRO_TEXT);
          expect(messages).toContain(
            "Unrecognized keyword at start of 'invalid command'."
          );
          expect(messages.filter((x) => x === "sqlite> ")).toHaveLength(2);
          expect(messages).toHaveLength(4);
        });`,
        after: `it("CanRecognizeWhenKeywordInvalid", () => {
          const writeLineWrapper = new FakeConsoleWriteLineWrapper();
          const repl = new Repl(
            writeLineWrapper,
            new FakeConsoleInputWrapper(["invalid command", ".exit"]),
            new Table(new FakeDbFileHandler(), "database"),
            new FakeDbFileHandler()
          );
          repl.start();
          const messages = writeLineWrapper.retrieveMessage();
          expect(messages).toContain(INTRO_TEXT);
          expect(messages).toContain(
            "Unrecognized keyword at start of 'invalid command'."
          );
          expect(messages.filter((x) => x === "sqlite> ")).toHaveLength(2);
          expect(messages).toHaveLength(4);
        });`,
    },
    {
        source: 'PokerHandRangeRubyReact/backend/frontend/src/test/MainPage/Board/index.spec.js:31',
        errors: ['duplicate'],
        before: `suite("MainPage Container", () => {
          test("board renders with a white card-button object", () => {
            const enzymeWrapper = shallow(setup(() => null));
            expect(enzymeWrapper.length).to.equal(1);
          });

          test("board fires onClick handler as clicked", () => {
            const enzymeWrapper = shallow(setup(() => null));
            expect(enzymeWrapper.length).to.equal(1);
          });
        });`,
        after: `suite("MainPage Container", () => {
          test("board renders with a white card-button object", () => {
            const enzymeWrapper = shallow(setup(() => null));
            expect(enzymeWrapper.length).to.equal(1);
          });
        });`,
    },
];

runRule('writing-tests/no-duplicate-test-body', {
    valid: [
        'it("a", () => { expect(f(1)).toBe(1); }); it("b", () => { expect(f(2)).toBe(2); });',
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
    ],
    invalid: [
        {
            code: 'it("a", () => { expect(f(1)).toBe(1); });\nit("b", () => {\n  // same\n  expect(f(1)).toBe(1);\n});',
            errors: [{ messageId: 'duplicate', data: { line: 1 }, line: 2 }],
        },
        ...cases.map(({ source, errors, before }) => ({ name: `before: ${source}`, code: before, errors: errors.map(messageId => ({ messageId })) })),
    ],
});
