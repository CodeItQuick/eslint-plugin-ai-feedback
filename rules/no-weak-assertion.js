import { booleanSubject, chainAfter, enclosingTest, isAssertName, isExpectCall } from '../lib/tests.js';

const ALWAYS_WEAK = new Set(['toBeDefined', 'toBeTruthy', 'toBeFalsy', 'ok', 'exist']);
const SIGN_ONLY = new Set(['toBeGreaterThan', 'toBeGreaterThanOrEqual', 'toBeLessThan', 'toBeLessThanOrEqual']);
const WEAK_ASSERTS = new Set(['isOk', 'exists', 'isDefined', 'isNotNull', 'isNotUndefined', 'ok',
    'isArray', 'isObject', 'isString', 'isNumber', 'isBoolean', 'isFunction', 'typeOf']);
const COLLAPSING = new Set(['every', 'some', 'has', 'includes', 'startsWith', 'endsWith']);
const NULLISH_MATCHERS = new Set(['toBeNull', 'toBeUndefined']);

const isNot = node => node?.type === 'UnaryExpression' && node.operator === '!';
const isTypeof = node => node?.type === 'UnaryExpression' && node.operator === 'typeof';
const isMethodCall = node => node?.type === 'CallExpression' && node.callee.type === 'MemberExpression';
const isZero = node => node?.type === 'Literal' && node.value === 0;

/** `items.every(…)`, `!list.includes(x)` or `Array.isArray(x)`: a call that reduces a value to a boolean. */
function collapsingCall(node) {
    if (isNot(node)) {
        node = node.argument;
    }
    if (!isMethodCall(node)) {
        return null;
    }
    const { object, property } = node.callee;
    const method = `${object.name}.${property.name}`;
    if (method === 'Array.isArray') {
        return 'Array.isArray(…)';
    }
    const isCollapsing = COLLAPSING.has(property.name);
    return isCollapsing ? `x.${property.name}(…)` : null;
}

/** The name of the weak check in an expect chain, or null. */
function weakExpect(node) {
    if (isTypeof(node.arguments[0])) {
        return 'expect(typeof …)';
    }
    const { names, args } = chainAfter(node);
    const last = names.at(-1);
    const isNotNullish = names.includes('not') && NULLISH_MATCHERS.has(last);
    if (isNotNullish) {
        return `not.${last}()`;
    }
    const isSignOnly = SIGN_ONLY.has(last) && isZero(args[0]);
    if (isSignOnly) {
        return `${last}(0)`;
    }
    const isWeak = ALWAYS_WEAK.has(last);
    return isWeak ? last : null;
}

function weakAssert(node) {
    const { callee } = node;
    const weak = callee.type === 'MemberExpression' && isAssertName(callee.object.name) && WEAK_ASSERTS.has(callee.property.name)
        // `assert.ok(a === b)` is a folded comparison, which no-folded-comparison reports.
        && node.arguments[0]?.type !== 'BinaryExpression';
    return weak ? `assert.${callee.property.name}()` : null;
}

export default {
    meta: {
        type: 'suggestion',
        docs: { description: 'Report an assertion that passes for almost any value' },
        messages: {
            weak: '{{what}} passes for almost any value. If the test knows the exact value, assert that value. If "it exists" is the whole contract, keep it.',
            collapsed: '{{what}} reduces the value to a boolean, so a failure hides the element that broke it. Compare the value with a matcher.',
        },
        schema: [],
    },
    create(context) {
        return {
            CallExpression(node) {
                if (!enclosingTest(context, node)) {
                    return;
                }
                const subject = booleanSubject(node);
                const collapsed = collapsingCall(subject);
                if (collapsed) {
                    context.report({ node, messageId: 'collapsed', data: { what: collapsed } });
                    return;
                }
                const what = isExpectCall(node) ? weakExpect(node) : weakAssert(node);
                if (what) {
                    context.report({ node, messageId: 'weak', data: { what } });
                }
            },
        };
    },
};
