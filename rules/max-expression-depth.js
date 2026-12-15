/**
 * At 3, `xs.filter(x => !ys.includes(x))` is the limit. A deeper callback must
 * get a name, or a block body. At 2, the agent had to name every predicate.
 */
const DEFAULT_MAX = 3;

/** Each of these adds one level. */
const COUNTED = new Set(['CallExpression', 'NewExpression', 'ArrowFunctionExpression', 'FunctionExpression', 'ConditionalExpression']);

/** A literal adds a level only if it holds a counted node. A plain data literal is not dense. */
const LITERALS = new Set(['ObjectExpression', 'ArrayExpression']);

/** The depth stops at a statement. So a callback with a block body starts again at zero. */
const STATEMENT_TYPE = /(?:Statement|Declaration)$/;
const isBoundary = node => STATEMENT_TYPE.test(node.type) || node.type === 'PropertyDefinition' || node.type === 'Program';

export default {
    meta: {
        type: 'suggestion',
        docs: { description: 'Report a statement that nests calls, functions and ternaries too deep' },
        messages: {
            deep: 'This statement nests {{depth}} calls, functions, ternaries and literals inside each other, over {{max}}. '
                + 'Extract an inner call or callback to a const with a name. Or give a callback a block body and split it into statements.',
        },
        schema: [{ type: 'object', properties: { max: { type: 'integer', minimum: 1 } }, additionalProperties: false }],
    },
    create(context) {
        const max = context.options[0]?.max ?? DEFAULT_MAX;
        /** The deepest depth among the children of a node, set when each child exits. */
        const deepestChild = new WeakMap();
        return {
            '*:exit'(node) {
                const below = deepestChild.get(node) ?? 0;
                if (isBoundary(node)) {
                    if (below > max) {
                        context.report({ node, messageId: 'deep', data: { depth: below, max } });
                    }
                    return;
                }
                const isCounted = COUNTED.has(node.type) || (LITERALS.has(node.type) && below > 0);
                // The callee counts too, so each link of a chain `a().b().c()` adds a level.
                const depth = below + (isCounted ? 1 : 0);
                const parentDepth = deepestChild.get(node.parent) ?? 0;
                if (depth > parentDepth) {
                    deepestChild.set(node.parent, depth);
                }
            },
        };
    },
};
