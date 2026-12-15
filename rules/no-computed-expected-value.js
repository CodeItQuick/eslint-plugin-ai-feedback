import { walk } from '../lib/files.js';
import { enclosingTest, expectedOf, findVariable, nameRead } from '../lib/tests.js';

const ARITHMETIC = new Set(['+', '-', '*', '/', '%', '**']);
const isText = node => node.type === 'TemplateLiteral' || (node.type === 'Literal' && typeof node.value === 'string');
const isNumberArithmetic = node => node.type === 'BinaryExpression' && ARITHMETIC.has(node.operator) && !isText(node.left) && !isText(node.right);

/** The names in arithmetic such as `amount * 1.08` or `first.remaining - 10`. Not in `-1`, and not in string concatenation. */
function arithmeticNames(expected) {
    const names = [];
    walk(expected, node => {
        if (!isNumberArithmetic(node)) {
            return;
        }
        walk(node, inner => {
            if (inner.type === 'Identifier') {
                names.push(inner);
            }
        });
    });
    return names;
}

/** `const first = await sitRoleTest(…)`: a value that the test read from the code under test. */
const isReadValue = variable => variable?.defs[0]?.node.init?.type === 'AwaitExpression';

export default {
    meta: {
        type: 'suggestion',
        docs: { description: 'Report an expected value computed with arithmetic' },
        messages: {
            computed: 'The expected value is computed ({{expression}}). A copied formula passes when it and the code are wrong in the same way. '
                + 'Write the literal that it gives, unless it relates two values that the test read.',
        },
        schema: [],
    },
    create(context) {
        const isReadName = identifier => {
            const scope = context.sourceCode.getScope(identifier);
            const variable = findVariable(scope, identifier.name);
            const isRead = isReadValue(variable);
            return isRead;
        };
        return {
            CallExpression(node) {
                const expected = expectedOf(node);
                const isFormula = expected && !nameRead(expected);
                const names = isFormula ? arithmeticNames(expected) : [];
                // A formula over a value that the test read relates two reads, as the message allows.
                const isComputed = names.length > 0 && !names.some(isReadName);
                const isReported = isComputed && enclosingTest(context, node);
                if (!isReported) {
                    return;
                }
                const text = context.sourceCode.getText(expected);
                const expression = text.replaceAll(/\s+/g, ' ');
                context.report({ node: expected, messageId: 'computed', data: { expression } });
            },
        };
    },
};
