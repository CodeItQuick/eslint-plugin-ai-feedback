import { runRule } from './support/rule-tester.js';

/**
 * Inlined values from this repository's own source, each with a fix.
 * The rule gives the `errors` message IDs for each `before`, and none for the `after`.
 */
const repository = [
    {
        source: 'rules/no-unrestored-fake.js:114',
        errors: ['iterable'],
        before: `for (const leak of [...LEAKS, MATH_RANDOM]) {
            if (!isRestored(leak)) reportLeak(leak);
        }`,
        after: `const leaks = [...LEAKS, MATH_RANDOM];
        for (const leak of leaks) {
            if (!isRestored(leak)) reportLeak(leak);
        }`,
    },
    {
        source: 'rules/require-assertion.js:26',
        errors: ['iterable'],
        before: `const markTests = node => {
            for (const ancestor of context.sourceCode.getAncestors(node)) if (isTestCall(ancestor)) asserted.add(ancestor);
        };`,
        after: `const markTests = node => {
            const ancestors = context.sourceCode.getAncestors(node);
            for (const ancestor of ancestors) if (isTestCall(ancestor)) asserted.add(ancestor);
        };`,
    },
    {
        source: 'rules/no-named-expected-value.js:26',
        errors: ['condition', 'argument', 'argument'],
        before: `if (isModuleLiteral(findVariable(context.sourceCode.getScope(node), root.name))) {
            reportNamed(root);
        }`,
        after: `const scope = context.sourceCode.getScope(node);
        const variable = findVariable(scope, root.name);
        if (isModuleLiteral(variable)) {
            reportNamed(root);
        }`,
    },
    {
        source: 'rules/no-unrestored-fake.js:88',
        errors: ['argument', 'argument'],
        before: `if (callbackOf(node)) hooks.push(code.slice(...callbackOf(node).range));`,
        after: `const callback = callbackOf(node);
        if (callback) {
            const hook = code.slice(...callback.range);
            hooks.push(hook);
        }`,
    },
    {
        source: 'rules/no-network-in-test.js:17',
        errors: ['returned', 'receiver', 'receiver'],
        before: `function isNetworkCallee(callee) {
            const object = callee.object.name;
            return object === 'axios' || (['http', 'https'].includes(object) && ['get', 'request'].includes(callee.property.name));
        }`,
        after: `const NODE_CLIENTS = new Set(['http', 'https']);
        const NODE_METHODS = new Set(['get', 'request']);
        function isNetworkCallee(callee) {
            const object = callee.object.name;
            const isNodeCall = NODE_CLIENTS.has(object) && NODE_METHODS.has(callee.property.name);
            return object === 'axios' || isNodeCall;
        }`,
    },
    {
        source: 'rules/no-imported-expected-value.js:36',
        errors: ['condition', 'receiver'],
        before: String.raw`if (from?.startsWith('.') && !/(?:^|\/)support(?:\/|$)/.test(from)) {
            reportImported(from);
        }`,
        after: String.raw`const SUPPORT_FOLDER = /(?:^|\/)support(?:\/|$)/;
        const isOutsideSupport = from => from?.startsWith('.') && !SUPPORT_FOLDER.test(from);
        if (isOutsideSupport(from)) {
            reportImported(from);
        }`,
    },
    {
        source: 'rules/no-computed-expected-value.js:31',
        errors: ['condition'],
        before: `function check(node) {
            const expected = expectedOf(node);
            if (!expected || nameRead(expected) || !hasArithmetic(expected) || !enclosingTest(context, node)) return;
            reportComputed(expected);
        }`,
        after: `function check(node) {
            const expected = expectedOf(node);
            const isComputed = expected && !nameRead(expected) && hasArithmetic(expected);
            if (!isComputed) return;
            const test = enclosingTest(context, node);
            if (!test) return;
            reportComputed(expected);
        }`,
    },
    {
        source: 'lib/tests.js:90',
        errors: ['returned', 'receiver'],
        before: `function isExpectCall(node) {
            const { callee } = node;
            return callee.type === 'Identifier' ? callee.name === 'expect' : callee.type === 'MemberExpression' && callee.object.name === 'expect'
                && ['soft', 'poll'].includes(callee.property.name);
        }`,
        after: `const EXPECT_METHODS = new Set(['soft', 'poll']);
        function isExpectCall(node) {
            const { callee } = node;
            const isPlainExpect = callee.type === 'Identifier' && callee.name === 'expect';
            const isExpectMethod = callee.type === 'MemberExpression' && callee.object.name === 'expect' && EXPECT_METHODS.has(callee.property.name);
            return isPlainExpect || isExpectMethod;
        }`,
    },
    {
        source: 'rules/no-same-name-helper.js:23',
        errors: ['receiver', 'argument', 'callback', 'receiver'],
        before: String.raw`const files = [...new Set(drifted.map(other => nodePath.relative(context.cwd, other.path).replaceAll('\\', '/')))].join(', ');`,
        after: String.raw`const relativePath = other => {
            const path = nodePath.relative(context.cwd, other.path);
            const forwardSlashed = path.replaceAll('\\', '/');
            return forwardSlashed;
        };
        const paths = drifted.map(relativePath);
        const unique = [...new Set(paths)];
        const files = unique.join(', ');`,
    },
    {
        source: 'lib/files.js:127',
        errors: ['returned', 'receiver', 'receiver', 'returned', 'receiver'],
        before: `function otherDefinitions(context) {
            const self = nodePath.resolve(context.filename);
            return testFiles(context.cwd)
                .filter(path => path !== self)
                .flatMap(path => {
                    const file = parseFile(context, path);
                    return file ? definitionsOf(file.ast).map(definition => ({ ...definition, path })) : [];
                });
        }`,
        after: `function definitionsIn(context, path) {
            const file = parseFile(context, path);
            if (!file) return [];
            const definitions = definitionsOf(file.ast);
            const withPaths = definitions.map(definition => ({ ...definition, path }));
            return withPaths;
        }

        function otherDefinitions(context) {
            const self = nodePath.resolve(context.filename);
            const paths = testFiles(context.cwd);
            const others = paths.filter(path => path !== self);
            const definitionsOfPath = path => definitionsIn(context, path);
            const definitions = others.flatMap(definitionsOfPath);
            return definitions;
        }`,
    },
];

runRule('readability/name-before-use', {
    valid: [
        ...repository.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
        // A literal of names and literals is a value, not a computation.
        "context.report({ node, messageId: 'named', data: { name: root.name } });",
        "const TESTS = new Set(['it', 'test']);",
        'show(-1, !done, typeof value, `plain`, ...rest, items[0]);',
        // A callback is a value if its expression body makes no call, or if it has a block body.
        'const ids = rows.map(row => row.id);',
        'const doubled = values.map(value => value * 2);',
        'rows.forEach(row => { save(row); });',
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
        // The chain after expect(x) is the assertion, not an inlined receiver.
        'const actual = total(cart);\nexpect(actual).not.toBe(3);',
        // A loop over a name or a member.
        'for (const item of this.items) use(item);',
        // A condition with one operation. `!` is free.
        'if (!isRestored(leak)) restore(leak);',
        'while (index < count) index += 1;',
        'const label = done ? "done" : "open";',
    ],
    invalid: [
        ...repository.map(({ source, errors, before }) => ({
            name: `before: ${source}`,
            code: before,
            errors: errors.map(messageId => ({ messageId })),
        })),
        {
            code: 'function hasCoveredClass(tag, coveredClasses) {\n    return coveredClasses.some(name => hasClass(tag, name));\n}',
            errors: [
                { messageId: 'returned', data: { text: 'coveredClasses.some(name => hasClass(tag, name))' }, line: 2, column: 12 },
                { messageId: 'callback', data: { text: 'name => hasClass(tag, name)' }, line: 2, column: 32 },
            ],
        },
        { code: 'function total(items) { return sum(items) + 1; }', errors: [{ messageId: 'returned', data: { text: 'sum(items) + 1' } }] },
        { code: 'const lines = rows.map(row => format(row));', errors: [{ messageId: 'callback', data: { text: 'row => format(row)' } }] },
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
    ],
});
