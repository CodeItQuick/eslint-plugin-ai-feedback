/**
 * Array.prototype methods, found by name. ESLint has no types here, so a string
 * method with the same name, such as `slice` or `includes`, also counts.
 * `keys`, `values` and `entries` are left out, so `Object.entries(x).map(f)` passes.
 */
const ARRAY_METHODS = new Set([
    'at', 'concat', 'copyWithin', 'every', 'fill', 'filter', 'find', 'findIndex', 'findLast', 'findLastIndex',
    'flat', 'flatMap', 'forEach', 'includes', 'indexOf', 'join', 'lastIndexOf', 'map', 'reduce', 'reduceRight',
    'reverse', 'slice', 'some', 'sort', 'splice', 'toReversed', 'toSorted', 'toSpliced', 'with',
]);

/** `x.name`, a member with a plain name. Not `x[name]`. */
const isNamedMethod = callee => callee.type === 'MemberExpression' && !callee.computed && callee.property.type === 'Identifier';

/** The array method that a call makes, or undefined. */
function arrayMethodOf(node) {
    const call = node?.type === 'ChainExpression' ? node.expression : node;
    if (call?.type !== 'CallExpression') {
        return;
    }
    const { callee } = call;
    if (!isNamedMethod(callee)) {
        return;
    }
    const isArrayMethod = ARRAY_METHODS.has(callee.property.name);
    return isArrayMethod ? callee : undefined;
}

export default {
    meta: {
        type: 'suggestion',
        docs: { description: 'Report an array method called on the result of another array method' },
        messages: {
            chained: '`{{outer}}` is called on the result of `{{inner}}` in the same statement. '
                + 'Put the result of `{{inner}}` in a const with a name. Then call `{{outer}}` on that const in its own statement.',
        },
        schema: [],
    },
    create(context) {
        return {
            CallExpression(node) {
                const outer = arrayMethodOf(node);
                const inner = outer && arrayMethodOf(outer.object);
                if (!inner) {
                    return;
                }
                context.report({ node: outer.property, messageId: 'chained', data: { outer: outer.property.name, inner: inner.property.name } });
            },
        };
    },
};
