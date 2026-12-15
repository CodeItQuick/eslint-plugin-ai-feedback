import { parseFile, resolveImport, walk } from '../lib/files.js';
import { AFTER_HOOKS, callbackOf, codeText, isFunction, isHookCall } from '../lib/tests.js';

const LEAK_TABLE = [
    { objects: ['vi', 'jest'], methods: ['useFakeTimers'], restore: /\b(?:vi|jest)\.useRealTimers\s*\(/, needs: 'useRealTimers()' },
    { objects: ['vi', 'jest'], methods: ['spyOn'], restore: /\b(?:vi|jest)\.restoreAllMocks\s*\(|\.mockRestore\s*\(/, needs: 'restoreAllMocks() or mockRestore()' },
    { objects: ['jest'], methods: ['replaceProperty'], restore: /\bjest\.restoreAllMocks\s*\(|\.restore\s*\(/, needs: 'restoreAllMocks() or restore()' },
    { objects: ['sinon'], methods: ['useFakeTimers'], restore: /\.restore\s*\(/, needs: 'clock.restore() or sinon.restore()' },
    { objects: ['sinon'], methods: ['stub', 'spy', 'replace'], restore: /\.restore\s*\(/, needs: 'restore() or sinon.restore()' },
    { objects: ['vi'], methods: ['stubGlobal'], restore: /\bvi\.unstubAllGlobals\s*\(/, needs: 'unstubAllGlobals()' },
    { objects: ['vi'], methods: ['stubEnv'], restore: /\bvi\.unstubAllEnvs\s*\(/, needs: 'unstubAllEnvs()' },
];

/** The pattern that finds the setup call of a leak, such as `vi.spyOn(`. */
function setupOf(leak) {
    const objects = leak.objects.join('|');
    const methods = leak.methods.join('|');
    const pattern = String.raw`\b(?:${objects})\.(?:${methods})\s*\(`;
    const setup = new RegExp(pattern);
    return setup;
}

/** A leak with the pattern of its setup call. */
function withSetup(leak) {
    const setup = setupOf(leak);
    return { ...leak, setup };
}

const LEAKS = LEAK_TABLE.map(withSetup);
const MATH_RANDOM = { restore: /\bMath\.random\s*=(?!=)/, needs: 'Math.random = original', setup: /\bMath\.random\s*=(?!=)/ };

function callOf(name) {
    const pattern = String.raw`(?<![.\w$])${name}\s*\(`;
    const call = new RegExp(pattern);
    return call;
}

/** `vi.spyOn (` as `vi.spyOn()`. */
function callText(setup) {
    const name = setup.slice(0, -1);
    const trimmed = name.trimEnd();
    return `${trimmed}()`;
}

const isFunctionDeclarator = declarator => declarator.id.type === 'Identifier' && isFunction(declarator.init);
const isMethodOfName = callee => callee.type === 'MemberExpression' && callee.object.type === 'Identifier';
const isNamedProperty = property => property.type === 'Property' && property.key.type === 'Identifier' && property.value.type === 'Identifier';

/** Each exported function of a support module, by name: its text and the text of each after-hook inside it. */
function exportedHelpers({ text, ast }) {
    const helpers = new Map();
    const add = (name, node) => {
        const hooks = [];
        walk(node, inner => {
            if (!isHookCall(inner, AFTER_HOOKS)) {
                return;
            }
            const callback = callbackOf(inner);
            if (!callback) {
                return;
            }
            const hook = text.slice(...callback.range);
            hooks.push(hook);
        });
        const body = text.slice(...node.range);
        helpers.set(name, { body, hooks });
    };
    for (const statement of ast.body) {
        const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : null;
        if (declaration?.type === 'FunctionDeclaration') {
            add(declaration.id.name, declaration);
        }
        const declarators = declaration?.type === 'VariableDeclaration' ? declaration.declarations : [];
        for (const declarator of declarators) {
            if (isFunctionDeclarator(declarator)) {
                add(declarator.id.name, declarator.init);
            }
        }
    }
    return helpers;
}

export default {
    meta: {
        type: 'problem',
        docs: { description: 'Require each fake, spy or stub to be restored in an after-hook' },
        messages: {
            leak: '{{what}} has no {{needs}} in an afterEach or afterAll, so the fake stays in place for the next test. '
                + 'Restore it in an after-hook. A restore at the end of the test body does not run when an assertion fails.',
            helperLeak: '{{helper}}() from {{from}} sets {{what}}, and no afterEach or afterAll calls {{needs}}, so the fake stays in place for the next test. '
                + 'Restore it in an after-hook.',
        },
        schema: [],
    },
    create(context) {
        const code = codeText(context.sourceCode);
        const setups = [];
        const hooks = [];
        const hookArguments = [];
        const calls = [];
        /** Reports each call of `helper` when the helper sets up `leak`. */
        const reportHelperLeak = (leak, helper) => {
            if (!leak.setup.test(helper.body)) {
                return;
            }
            const setup = helper.body.match(leak.setup)[0];
            const what = setup.endsWith('(') ? callText(setup) : setup;
            for (const call of calls) {
                if (call.callee.name === helper.local) {
                    context.report({ node: call, messageId: 'helperLeak', data: { helper: helper.local, from: helper.from, what, needs: leak.needs } });
                }
            }
        };
        /** Helpers imported by name from a relative path: `import { x } from './support/x'` or `const { x } = await import(…)`. */
        const imported = [];
        const importHelpers = (specifier, bindings) => {
            const path = resolveImport(context.filename, specifier);
            const module = path && parseFile(context, path);
            if (!module) {
                return;
            }
            const exported = exportedHelpers(module);
            for (const [name, local] of bindings) {
                if (!exported.has(name)) {
                    continue;
                }
                const helper = exported.get(name);
                imported.push({ local, from: specifier, ...helper });
            }
        };

        return {
            ImportDeclaration(node) {
                const specifiers = node.specifiers.filter(specifier => specifier.type === 'ImportSpecifier');
                const bindings = specifiers.map(specifier => [specifier.imported.name, specifier.local.name]);
                importHelpers(node.source.value, bindings);
            },
            'VariableDeclarator[id.type="ObjectPattern"][init.type="AwaitExpression"][init.argument.type="ImportExpression"]'(node) {
                const source = node.init.argument.source;
                if (source.type !== 'Literal') {
                    return;
                }
                const properties = node.id.properties.filter(isNamedProperty);
                const bindings = properties.map(property => [property.key.name, property.value.name]);
                importHelpers(source.value, bindings);
            },
            CallExpression(node) {
                if (isHookCall(node, AFTER_HOOKS)) {
                    const callback = callbackOf(node);
                    if (callback) {
                        const hook = code.slice(...callback.range);
                        hooks.push(hook);
                    }
                    const identifiers = node.arguments.filter(argument => argument.type === 'Identifier');
                    const names = identifiers.map(argument => argument.name);
                    hookArguments.push(...names);
                }
                const { callee } = node;
                if (callee.type === 'Identifier') {
                    calls.push(node);
                }
                if (!isMethodOfName(callee)) {
                    return;
                }
                const isLeakOf = leak => leak.objects.includes(callee.object.name) && leak.methods.includes(callee.property.name);
                const leak = LEAKS.find(isLeakOf);
                if (!leak) {
                    return;
                }
                const what = `${callee.object.name}.${callee.property.name}()`;
                setups.push({ node, leak, what });
            },
            // A `finally` block runs when an assertion fails, as an after-hook does.
            'TryStatement > BlockStatement.finalizer'(node) {
                const block = code.slice(...node.range);
                hooks.push(block);
            },
            'AssignmentExpression[left.object.name="Math"][left.property.name="random"]'(node) {
                setups.push({ node, leak: MATH_RANDOM, what: 'Math.random = …' });
            },
            'Program:exit'() {
                // A support helper restores when the spec calls it in an after-hook or passes it as one,
                // or when the helper registers its own after-hook and the spec calls it.
                const callees = calls.map(call => call.callee.name);
                const calledNames = new Set(callees);
                const isCalled = helper => calledNames.has(helper.local);
                const calledHelpers = imported.filter(isCalled);
                const isCalledInHook = helper => {
                    const call = callOf(helper.local);
                    for (const hook of hooks) {
                        if (call.test(hook)) {
                            return true;
                        }
                    }
                    return false;
                };
                const isHookHelper = helper => hookArguments.includes(helper.local) || isCalledInHook(helper);
                const hookHelpers = imported.filter(isHookHelper);
                const hookHelperBodies = hookHelpers.map(helper => helper.body);
                const restorers = [
                    ...hooks,
                    ...hookHelperBodies,
                    ...calledHelpers.flatMap(helper => helper.hooks),
                ];
                const isRestored = leak => {
                    for (const text of restorers) {
                        if (leak.restore.test(text)) {
                            return true;
                        }
                    }
                    return false;
                };

                for (const { node, leak, what } of setups) {
                    if (!isRestored(leak)) {
                        context.report({ node, messageId: 'leak', data: { what, needs: leak.needs } });
                    }
                }
                const leaks = [...LEAKS, MATH_RANDOM];
                for (const leak of leaks) {
                    if (!isRestored(leak)) {
                        for (const helper of calledHelpers) {
                            reportHelperLeak(leak, helper);
                        }
                    }
                }
            },
        };
    },
};
