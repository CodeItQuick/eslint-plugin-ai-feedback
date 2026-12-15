// Playwright reads that look at the page once and never retry.

import { isExpectCall, isFunction } from './tests.js';

export const READ_METHODS = new Set(['isVisible', 'isHidden', 'isEnabled', 'isDisabled', 'isChecked', 'isEditable', 'textContent', 'innerText',
    'innerHTML', 'inputValue', 'getAttribute', 'count', 'title', 'evaluate', 'allTextContents', 'boundingBox']);

/** `expect(async () => …)`, whose block `toPass()` retries. */
export const isRetryBlock = node => isExpectCall(node) && isFunction(node.arguments[0]) && node.arguments[0].async;

const isAwaitedCall = node => node?.type === 'AwaitExpression' && node.argument.type === 'CallExpression';

/** For `await locator.isVisible()`, the method name. Otherwise null. */
export function oneTimeRead(node) {
    if (!isAwaitedCall(node)) {
        return null;
    }
    const { callee } = node.argument;
    if (callee.type !== 'MemberExpression') {
        return null;
    }
    const method = callee.property.name;
    const isRead = READ_METHODS.has(method);
    return isRead ? method : null;
}
