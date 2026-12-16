import { runRule, afterCase, beforeCase } from './support/rule-tester.js';
import { cases } from './cases/name-before-use.js';

const valid = [
    ...cases.map(afterCase),
    // A literal of names and literals is a value, not a computation.
    "context.report({ node, messageId: 'named', data: { name: root.name } });",
    "const TESTS = new Set(['it', 'test']);",
    'show(-1, !done, typeof value, `plain`, ...rest, items[0]);',
    // A callback is a value if its expression body makes no call, or if it has a block body.
    'const ids = rows.map(row => row.id);',
    'const doubled = values.map(value => value * 2);',
    'rows.forEach(row => { save(row); });',
    // A pass-through callback: a call on a name that gets the parameters of the arrow, in order.
    'const bank = stems.map(stem => raw(stem));',
    'const bossReady = closeLessons.filter(shipped => { return canHoldBossFight(shipped); });',
    'const known = ids.filter(id => seen.has(id));',
    'const sorted = rows.toSorted((a, b) => compare(a, b));',
    // The only `return` of an arrow is judged with the arrow, like an expression body.
    'const isOpen = row => { return row.open && isToday(row.date); };',
    // A named callback, and a named return value.
    'function hasCoveredClass(tag, coveredClasses) {\n    const hasName = name => hasClass(tag, name);\n    const isCovered = coveredClasses.some(hasName);\n    return isCovered;\n}',
    // A return of nothing, of a name, of a literal of names, or of an expression that makes no call.
    'function f() { return; }',
    'function f() { return null; }',
    'function f(node) { return { node, kind: "if" }; }',
    'function sum(a, b) { return a + b; }',
    'function label(done) { return done ? "done" : "open"; }',
    // A concise arrow body is not a return statement.
    'const isOpen = row => row.open && isToday(row.date);',
    // A method on a name, or on a member chain of names.
    'const scope = context.sourceCode.getScope(node);',
    'items[0].run();',
    // `import.meta` is a name: Vite rewrites `import.meta.glob(...)` only when it is written literally.
    "const views = import.meta.glob('./views/*.vue', { eager: true });",
    // The chain after expect(x) is the assertion, not an inlined receiver.
    'const actual = total(cart);\nexpect(actual).not.toBe(3);',
    // A loop over a name or a member.
    'for (const item of this.items) use(item);',
    // A condition with one operation. `!` is free.
    'if (!isRestored(leak)) restore(leak);',
    'while (index < count) index += 1;',
    'const label = done ? "done" : "open";',
];

const invalid = [
    ...cases.map(beforeCase),
    {
        code: 'function hasCoveredClass(tag, coveredClasses) {\n    return coveredClasses.some(name => hasClass(tag, name));\n}',
        errors: [
            { messageId: 'returned', data: { text: 'coveredClasses.some(name => hasClass(tag, name))' }, line: 2, column: 12 },
            { messageId: 'callback', data: { text: 'name => hasClass(tag, name)' }, line: 2, column: 32 },
        ],
    },
    { code: 'function total(items) { return sum(items) + 1; }', errors: [{ messageId: 'returned', data: { text: 'sum(items) + 1' } }] },
    { code: 'const lines = rows.map(row => format(row, locale));', errors: [{ messageId: 'callback', data: { text: 'row => format(row, locale)' } }] },
    // Not a pass-through: the arguments are not the parameters in order, or the callee is computed.
    { code: 'const sorted = rows.toSorted((a, b) => compare(b, a));', errors: [{ messageId: 'callback' }] },
    { code: 'const lines = rows.map(row => formatter()(row));', errors: [{ messageId: 'callback' }] },
    { code: 'const tagged = questions.filter(q => set.has(q.tags[1]));', errors: [{ messageId: 'callback' }] },
    // A block body that is one `return` is judged like the expression body.
    { code: 'const tagged = questions.filter(q => { return set.has(q.tags[1]); });', errors: [{ messageId: 'callback' }] },
    { code: 'await new Promise(resolve => setTimeout(resolve, 10));', errors: [{ messageId: 'callback' }] },
    // A calling callback inside a literal makes the whole literal an inlined argument.
    { code: 'report({ node, fix: fixer => fixer.remove(node) });', errors: [{ messageId: 'argument' }] },
    { code: 'show(count + 1);', errors: [{ messageId: 'argument', data: { text: 'count + 1' }, line: 1, column: 6 }] },
    { code: 'show(`${count} rows`);', errors: [{ messageId: 'argument', data: { text: '`${count} rows`' } }] },
    { code: 'const index = new Map(Object.entries(table));', errors: [{ messageId: 'argument', data: { text: 'Object.entries(table)' } }] },
    { code: 'report({ name: first(names) });', errors: [{ messageId: 'argument' }] },
    { code: 'for (const [key, value] of Object.entries(table)) use(key, value);', errors: [{ messageId: 'iterable', data: { text: 'Object.entries(table)' } }] },
    { code: 'getUser().save();', errors: [{ messageId: 'receiver', data: { method: 'save', text: 'getUser()' } }] },
    { code: "const parts = 'a,b'.split(',');", errors: [{ messageId: 'receiver', data: { method: 'split', text: "'a,b'" } }] },
    { code: 'items[index + 1].run();', errors: [{ messageId: 'receiver' }] },
    { code: 'while (index < count && !done) index += 1;', errors: [{ messageId: 'condition', data: { count: 2, max: 1 } }] },
    { code: 'async function f() { if (await isReady()) start(); }', errors: [{ messageId: 'condition', data: { count: 2, max: 1 } }] },
    // A callback in a condition counts as one operation.
    { code: 'if (rows.some(row => row.open)) close();', errors: [{ messageId: 'condition', data: { count: 2, max: 1 } }] },
    { code: 'const label = count > 0 && done ? "done" : "open";', errors: [{ messageId: 'condition', data: { count: 2, max: 1 } }] },
    // A long inlined value is cut to 60 characters in the message.
    {
        code: 'show(firstOfAll(alpha, bravo, charlie, delta, echo, foxtrot, golf, hotel));',
        errors: [{ messageId: 'argument', data: { text: 'firstOfAll(alpha, bravo, charlie, delta, echo, foxtrot, gol…' } }],
    },
];

runRule('readability/name-before-use', { valid, invalid });
