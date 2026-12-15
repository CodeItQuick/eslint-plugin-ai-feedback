import { chainAfter, enclosingTest, isExpectCall } from '../lib/tests.js';

/** Playwright matchers that retry until they pass. */
const WEB_FIRST = new Set(['toBeVisible', 'toBeHidden', 'toBeEnabled', 'toBeDisabled', 'toBeChecked', 'toBeEditable', 'toBeEmpty',
    'toBeFocused', 'toBeAttached', 'toBeInViewport', 'toHaveText', 'toContainText', 'toHaveURL', 'toHaveTitle', 'toHaveCount',
    'toHaveValue', 'toHaveValues', 'toHaveAttribute', 'toHaveClass', 'toHaveCSS', 'toHaveId', 'toHaveJSProperty', 'toHaveRole',
    'toHaveAccessibleName', 'toHaveAccessibleDescription', 'toHaveScreenshot', 'toPass', 'toBeOK']);

const PROMISE_METHODS = new Set(['then', 'catch', 'finally']);

/** `.catch(…)` after `node`: a promise method that `node` is the object of, and that is called. */
const isPromiseMethodCall = node => node.parent.type === 'MemberExpression' && PROMISE_METHODS.has(node.parent.property.name)
    && node.parent.parent.type === 'CallExpression';

/** The call that ends the chain: `expect(x).toBeVisible().catch(…)` for the matcher call `expect(x).toBeVisible()`. */
function promiseChainEnd(top) {
    let end = top;
    while (isPromiseMethodCall(end)) {
        end = end.parent.parent;
    }
    return end;
}

export default {
    meta: {
        type: 'problem',
        docs: { description: 'Require an await on an async assertion' },
        messages: { unawaited: 'This async assertion has no await, so the test can end before the assertion runs. Add await before expect.' },
        schema: [],
    },
    create(context) {
        const playwright = context.sourceCode.ast.body.some(node => node.type === 'ImportDeclaration' && node.source.value === '@playwright/test');
        return {
            CallExpression(node) {
                if (!isExpectCall(node)) {
                    return;
                }
                const { names, top } = chainAfter(node);
                const isPoll = node.callee.property?.name === 'poll';
                const matcher = names.at(-1);
                const async = isPoll || names.includes('resolves') || names.includes('rejects') || (playwright && WEB_FIRST.has(matcher));
                const isReported = async && enclosingTest(context, node);
                if (!isReported) {
                    return;
                }
                const end = promiseChainEnd(top);
                const { parent } = end;
                const isAwaited = parent.type === 'AwaitExpression' || parent.type === 'ReturnStatement'
                    || (parent.type === 'ArrowFunctionExpression' && parent.body === end);
                if (!isAwaited) {
                    context.report({ node: top, messageId: 'unawaited' });
                }
            },
        };
    },
};
