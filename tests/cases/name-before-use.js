/**
 * Inlined values from this repository's own source, each with a fix.
 * The rule gives the `errors` message IDs for each `before`, and none for the `after`.
 */
export const cases = [
    {
        source: 'rules/no-unrestored-fake.js:114',
        errors: ['iterable'],
        before: `for (const leak of [...LEAKS, MATH_RANDOM]) {
            if (!isRestored(leak)) reportLeak(leak);
        }`,
        after: `const leaks = [...LEAKS, MATH_RANDOM];
        for (const leak of leaks) {
            if (!isRestored(leak)) {
                reportLeak(leak);
            }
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
            for (const ancestor of ancestors) {
                if (isTestCall(ancestor)) {
                    asserted.add(ancestor);
                }
            }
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
            if (!isComputed) {
                return;
            }
            const test = enclosingTest(context, node);
            if (!test) {
                return;
            }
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
            if (!file) {
                return [];
            }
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
    {
        // The agents wrapped the expression body in a block to dodge the rule. The block is judged like the expression body.
        source: 'trivia-dota-2 domain/tests/boss-fight.test.ts:77, wrapped in a block',
        errors: ['callback'],
        before: `const gameLessons = allLessons.filter(shipped => {
            return pickedGames(shipped).length > 0;
        });`,
        after: `const gameLessons = allLessons.filter(shipped => {
            const games = pickedGames(shipped);
            return games.length > 0;
        });`,
    },
    {
        // `import.meta.glob(...)` is a name and stays as written: Vite rewrites it only in that form.
        source: 'trivia-dota-2@f841e9e7~ frontend/test/quiz-registry/resolves-its-own-views.test.ts:9, type arguments removed',
        errors: ['receiver'],
        before: `const definitions = import.meta.glob('../../src/quizzes/*/*.definition.ts', { eager: true });
        const folderEntries = Object.entries(definitions).map(([path, module]) => {
            const { id } = Object.values(module)[0];
            const lastSlash = path.lastIndexOf('/');
            const folder = path.slice(0, lastSlash);
            return [id, folder];
        });`,
        after: `const definitions = import.meta.glob('../../src/quizzes/*/*.definition.ts', { eager: true });
        const definitionEntries = Object.entries(definitions);
        const folderEntries = definitionEntries.map(([path, module]) => {
            const { id } = Object.values(module)[0];
            const lastSlash = path.lastIndexOf('/');
            const folder = path.slice(0, lastSlash);
            return [id, folder];
        });`,
    },
];
