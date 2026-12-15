import { exportedFunctions, parseFile, resolveImport, walk } from '../lib/files.js';
import { callbackOf, enclosingTest, isHelper, isTestCall } from '../lib/tests.js';

/** `expect`, `assert`, `nodeAssert`, a helper named for one such as `expectSaved`, or should.js `Should(x)`. */
const ASSERTION_PREFIX = /^(?:expect|assert)\w*$/;
const ASSERT_SUFFIX = /\wAssert$/;
const isAssertionName = (name = '') => ASSERTION_PREFIX.test(name) || ASSERT_SUFFIX.test(name) || name === 'Should';

const isTestWithBody = node => isTestCall(node) && callbackOf(node);

/** Each name in a callee chain: `sinon.assert.calledWith` gives calledWith, assert and sinon. */
function calleeNames(callee) {
    const names = [];
    for (; callee.type === 'MemberExpression'; callee = callee.object) {
        names.push(callee.property.name);
    }
    if (callee.type === 'Identifier') {
        names.push(callee.name);
    }
    return names;
}

function isAssertionCall(node) {
    if (node.type !== 'CallExpression') {
        return false;
    }
    const names = calleeNames(node.callee);
    const isAssertion = names.some(isAssertionName);
    return isAssertion;
}

function hasAssertion(node) {
    let isFound = false;
    walk(node, inner => {
        if (isAssertionCall(inner)) {
            isFound = true;
        }
    });
    return isFound;
}

/** `function login() {}` or `const login = () => {}`. */
const helperName = node => node.id?.name ?? node.parent.id.name;

const isComparison = node => node.type === 'IfStatement' && node.test.type === 'BinaryExpression';

/** `if (++count === 2) done()`: the test ends only when the comparison holds, so the comparison is its check. */
function isCountedDone(context, test, node) {
    const [done] = callbackOf(test).params;
    if (done?.name !== node.callee.name) {
        return false;
    }
    const ancestors = context.sourceCode.getAncestors(node);
    const isCounted = ancestors.some(isComparison);
    return isCounted;
}

export default {
    meta: {
        type: 'problem',
        docs: { description: 'Require at least one assertion in each test' },
        messages: {
            unasserted: 'This test has no assertion, so it passes when the code is wrong. Add an expect or assert call that checks the result.',
        },
        schema: [],
    },
    create(context) {
        const tests = [];
        const asserted = new Set();
        const assertingHelpers = new Set();
        const helperCalls = [];
        const markAssertion = node => {
            const ancestors = context.sourceCode.getAncestors(node);
            for (const ancestor of ancestors) {
                if (isTestCall(ancestor)) {
                    asserted.add(ancestor);
                }
                const name = isHelper(ancestor) && helperName(ancestor);
                if (name) {
                    assertingHelpers.add(name);
                }
            }
        };
        return {
            ImportDeclaration(node) {
                const path = resolveImport(context.filename, node.source.value);
                const module = path && parseFile(context, path);
                if (!module) {
                    return;
                }
                const exported = exportedFunctions(module.ast);
                for (const specifier of node.specifiers) {
                    const helper = specifier.type === 'ImportSpecifier' && exported.get(specifier.imported.name);
                    const isAsserting = helper && hasAssertion(helper);
                    if (isAsserting) {
                        assertingHelpers.add(specifier.local.name);
                    }
                }
            },
            CallExpression(node) {
                if (isAssertionCall(node)) {
                    markAssertion(node);
                }
                if (node.callee.type !== 'Identifier') {
                    return;
                }
                const test = enclosingTest(context, node);
                if (!test) {
                    return;
                }
                helperCalls.push({ test, name: node.callee.name });
                if (isCountedDone(context, test, node)) {
                    asserted.add(test);
                }
            },
            'MemberExpression[property.name="should"]': markAssertion,
            'CallExpression:exit'(node) {
                if (isTestWithBody(node)) {
                    tests.push(node);
                }
            },
            'Program:exit'() {
                for (const { test, name } of helperCalls) {
                    if (assertingHelpers.has(name)) {
                        asserted.add(test);
                    }
                }
                for (const test of tests) {
                    if (!asserted.has(test)) {
                        context.report({ node: test, messageId: 'unasserted' });
                    }
                }
            },
        };
    },
};
