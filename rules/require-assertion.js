import { callbackOf, isTestCall } from '../lib/tests.js';

/** `expect`, `assert`, `nodeAssert`, or a helper named for one, such as `expectSaved`. */
const ASSERTION_PREFIX = /^(?:expect|assert)\w*$/;
const ASSERT_SUFFIX = /\wAssert$/;
const isAssertionName = (name = '') => ASSERTION_PREFIX.test(name) || ASSERT_SUFFIX.test(name);

const isTestWithBody = node => isTestCall(node) && callbackOf(node);

/** Each name in a callee chain: `sinon.assert.calledWith` gives calledWith, assert and sinon. */
function calleeNames(callee) {
    const names = [];
    for (; callee.type === 'MemberExpression'; callee = callee.object) names.push(callee.property.name);
    if (callee.type === 'Identifier') names.push(callee.name);
    return names;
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
        const asserted = new Set();
        const markTests = node => {
            const ancestors = context.sourceCode.getAncestors(node);
            for (const ancestor of ancestors) if (isTestCall(ancestor)) asserted.add(ancestor);
        };
        return {
            CallExpression(node) {
                const names = calleeNames(node.callee);
                const isAssertion = names.some(name => isAssertionName(name));
                if (isAssertion) markTests(node);
            },
            'MemberExpression[property.name="should"]': markTests,
            'CallExpression:exit'(node) {
                const isUnasserted = isTestWithBody(node) && !asserted.has(node);
                if (isUnasserted) context.report({ node, messageId: 'unasserted' });
            },
        };
    },
};
