import { walk } from '../lib/files.js';
import { isChainLink, isExpectCall } from '../lib/tests.js';

/** The maximum number of operations in one condition. */
const MAX_CONDITION_OPERATIONS = 1;

/** A type wrapper or an optional chain does not change what the value is. */
const WRAPPERS = new Set(['ChainExpression', 'TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression', 'TSTypeAssertion']);
/** `import.meta` and `new.target` are fixed bindings. Vite reads `import.meta.glob(...)` only as written. */
const NAMES = new Set(['Identifier', 'ThisExpression', 'Super', 'MetaProperty']);
const FUNCTIONS = new Set(['ArrowFunctionExpression', 'FunctionExpression']);
/** `-1`, `!done` and `...rest` are values if what they hold is one. */
const VALUE_WRAPPERS = new Set(['UnaryExpression', 'SpreadElement']);

/** Each of these counts as one operation in a condition. */
const OPERATIONS = new Set([
    'CallExpression', 'NewExpression', 'BinaryExpression', 'LogicalExpression', 'ConditionalExpression', 'AwaitExpression',
    'AssignmentExpression', 'TaggedTemplateExpression', 'ImportExpression', 'YieldExpression',
]);

const CALLS = new Set(['CallExpression', 'NewExpression']);

const unwrap = node => (WRAPPERS.has(node.type) ? unwrap(node.expression) : node);

/** An identifier, `this`, or a member chain on one of them: a value that already has a name. */
function isName(node) {
    const value = unwrap(node);
    if (NAMES.has(value.type)) {
        return true;
    }
    const isNamedMember = value.type === 'MemberExpression' && isName(value.object);
    if (!isNamedMember) {
        return false;
    }
    if (!value.computed) {
        return true;
    }
    const isPlainKey = isValue(value.property);
    return isPlainKey;
}

/** True if a call or a `new` is anywhere under `node`. */
function makesCall(node) {
    let isFound = false;
    walk(node, inner => {
        if (CALLS.has(inner.type)) {
            isFound = true;
        }
    });
    return isFound;
}

/** True if `node` is the only statement of an arrow body, such as `row => { return format(row); }`. */
function isOnlyArrowReturn(node) {
    const block = node.parent;
    const isOnly = block.type === 'BlockStatement' && block.body.length === 1;
    return isOnly && block.parent.type === 'ArrowFunctionExpression';
}

/**
 * The value that an arrow returns: its expression body, or the argument of a block body that is one `return`.
 * Thus `row => { return format(row); }` is judged like `row => format(row)`. It is null for any other block body.
 */
function returnedValue(node) {
    if (node.body.type !== 'BlockStatement') {
        return node.body;
    }
    const statements = node.body.body;
    const isOneReturn = statements.length === 1 && statements[0].type === 'ReturnStatement';
    return isOneReturn ? statements[0].argument : null;
}

/** True if each argument is the identifier parameter at the same place, and there are no others. */
function isSameNames(parameters, callArguments) {
    if (parameters.length !== callArguments.length) {
        return false;
    }
    const indexed = parameters.entries();
    for (const [index, parameter] of indexed) {
        const argument = callArguments[index];
        const isSame = parameter.type === 'Identifier' && argument.type === 'Identifier' && parameter.name === argument.name;
        if (!isSame) {
            return false;
        }
    }
    return true;
}

/**
 * A call on a name that gets the parameters of the arrow, in order, such as `stem => raw(stem)` or `tag => tags.has(tag)`.
 * The other form, `stems.map(raw)`, fails `unicorn/no-array-callback-reference`, and `tags.has` loses its `this`.
 */
function isPassThrough(node, value) {
    const call = unwrap(value);
    if (call.type !== 'CallExpression') {
        return false;
    }
    const isPassed = isName(call.callee) && isSameNames(node.params, call.arguments);
    return isPassed;
}

/**
 * A callback that makes no call in the value that it returns, such as `row => row.id`, or a pass-through callback.
 * A block body with more than one statement is already split into statements, so it is plain too.
 * A `function` callback always has a block body, so it is plain.
 */
function isPlainFunction(node) {
    const value = node.type === 'ArrowFunctionExpression' ? returnedValue(node) : null;
    const isPlain = !value || !makesCall(value) || isPassThrough(node, value);
    return isPlain;
}

/** An arrow function whose returned value makes a call, and is no pass-through, such as `name => hasClass(tag, name)`. */
const isCallingArrow = node => node.type === 'ArrowFunctionExpression' && !isPlainFunction(node);

/**
 * A name, a literal, or a literal of names and literals: a value that the code reads, not one that it computes.
 * A plain callback is a value too, so `rows.map(row => row.id)` passes.
 */
function isValue(node) {
    let value = unwrap(node);
    while (VALUE_WRAPPERS.has(value.type)) {
        value = unwrap(value.argument);
    }
    if (isName(value)) {
        return true;
    }
    switch (value.type) {
        case 'ArrowFunctionExpression':
        case 'FunctionExpression': {
            const isPlain = isPlainFunction(value);
            return isPlain;
        }
        case 'Literal': { return true; }
        case 'TemplateLiteral': { return value.expressions.length === 0; }
        case 'ArrayExpression': {
            const isPlain = value.elements.every(isPlainElement);
            return isPlain;
        }
        case 'ObjectExpression': {
            const isPlain = value.properties.every(isPlainProperty);
            return isPlain;
        }
        default: { return false; }
    }
}

/** A hole, or an element that is a value. */
const isPlainElement = element => element === null || isValue(element);

function isPlainProperty(property) {
    const parts = [property.type === 'SpreadElement' ? property.argument : property.value];
    if (property.computed) {
        parts.push(property.key);
    }
    const isPlain = parts.every(isValue);
    return isPlain;
}

/** A method call on something other than a name or an `expect(x)` chain. */
const isComputedReceiver = callee => callee.type === 'MemberExpression' && !isName(callee.object) && !startsAtExpect(callee.object);

/** True if the chain under a method call starts at `expect(x)`, so `expect(x).not.toBe(1)` passes. */
function startsAtExpect(node) {
    let link = unwrap(node);
    while (isChainLink(link)) {
        if (isExpectCall(link)) {
            return true;
        }
        const next = link.type === 'MemberExpression' ? link.object : link.callee;
        link = unwrap(next);
    }
    return false;
}

export default {
    meta: {
        type: 'suggestion',
        docs: { description: 'Report a value that is computed inline where the code consumes it' },
        messages: {
            iterable: 'The loop iterates over `{{text}}`, which is computed inline. '
                + 'Put it in a const with a name before the loop. Then loop over that const.',
            argument: 'The argument `{{text}}` is computed inline. '
                + 'Put it in a const with a name before this statement. Then pass that const.',
            receiver: '`{{method}}` is called on `{{text}}`, which is computed inline. '
                + 'Put it in a const with a name. Then call `{{method}}` on that const.',
            callback: 'The callback `{{text}}` makes a call in the value that it returns. '
                + 'Put the callback in a const with a name before this statement. Then pass that const.',
            returned: 'The return value `{{text}}` makes a call inline. '
                + 'Put the call in a const with a name. Then return that const, or an expression of names.',
            condition: 'This condition holds {{count}} operations, over {{max}}. '
                + 'Put each part in a const with a name, or move the condition into a function with a name.',
        },
        schema: [],
    },
    create(context) {
        const { sourceCode } = context;

        /** The source of a node on one line, cut to 60 characters. */
        function textOf(node) {
            const source = sourceCode.getText(node);
            const text = source.replaceAll(/\s+/g, ' ');
            if (text.length <= 60) {
                return text;
            }
            const start = text.slice(0, 59);
            return `${start}…`;
        }

        /** The operations in an expression. A callback counts as one, and its body is not read. */
        function operationsIn(node) {
            if (FUNCTIONS.has(node.type)) {
                return 1;
            }
            const isTemplate = node.type === 'TemplateLiteral' && node.expressions.length > 0;
            const isOperation = isTemplate || OPERATIONS.has(node.type);
            let count = isOperation ? 1 : 0;
            const keys = sourceCode.visitorKeys[node.type] ?? [];
            for (const key of keys) {
                const value = node[key];
                const children = Array.isArray(value) ? value : [value];
                for (const child of children) {
                    if (child?.type) {
                        count += operationsIn(child);
                    }
                }
            }
            return count;
        }

        function checkArguments(node) {
            for (const argument of node.arguments) {
                if (isValue(argument)) {
                    continue;
                }
                const text = textOf(argument);
                const unwrapped = unwrap(argument);
                const messageId = isCallingArrow(unwrapped) ? 'callback' : 'argument';
                context.report({ node: argument, messageId, data: { text } });
            }
        }

        function checkCondition(test) {
            if (!test) {
                return;
            }
            const count = operationsIn(test);
            if (count > MAX_CONDITION_OPERATIONS) {
                context.report({ node: test, messageId: 'condition', data: { count, max: MAX_CONDITION_OPERATIONS } });
            }
        }

        /** Checks the condition of a branch or loop. */
        function checkTest(node) {
            checkCondition(node.test);
        }

        return {
            ForOfStatement(node) {
                if (isName(node.right)) {
                    return;
                }
                const text = textOf(node.right);
                context.report({ node: node.right, messageId: 'iterable', data: { text } });
            },
            CallExpression(node) {
                checkArguments(node);
                const callee = unwrap(node.callee);
                if (!isComputedReceiver(callee)) {
                    return;
                }
                const method = callee.computed ? textOf(callee.property) : callee.property.name;
                const text = textOf(callee.object);
                context.report({ node: callee.object, messageId: 'receiver', data: { method, text } });
            },
            NewExpression: checkArguments,
            ReturnStatement(node) {
                // `return a === b || isNodeCall` passes: it combines names and makes no call.
                // The only `return` of an arrow is judged with the arrow, like an expression body.
                const isPlain = !node.argument || isValue(node.argument) || !makesCall(node.argument) || isOnlyArrowReturn(node);
                if (isPlain) {
                    return;
                }
                const text = textOf(node.argument);
                context.report({ node: node.argument, messageId: 'returned', data: { text } });
            },
            IfStatement: checkTest,
            WhileStatement: checkTest,
            DoWhileStatement: checkTest,
            ForStatement: checkTest,
            ConditionalExpression: checkTest,
        };
    },
};
