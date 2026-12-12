import { walk } from '../lib/files.js';
import { enclosingTest, expectedOf, nameRead } from '../lib/tests.js';

const ARITHMETIC = new Set(['+', '-', '*', '/', '%', '**']);
const isText = node => node.type === 'TemplateLiteral' || (node.type === 'Literal' && typeof node.value === 'string');
const isNumberArithmetic = node => node.type === 'BinaryExpression' && ARITHMETIC.has(node.operator) && !isText(node.left) && !isText(node.right);

/** `amount * 1.08`, `first.remaining - 10`: arithmetic with a name on one side. Not `-1`, and not string concatenation. */
function hasArithmetic(expected) {
    let isFound = false;
    walk(expected, node => {
        if (!isNumberArithmetic(node)) return;
        walk(node, inner => { if (inner.type === 'Identifier') isFound = true; });
    });
    return isFound;
}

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
        return {
            CallExpression(node) {
                const expected = expectedOf(node);
                const isComputed = expected && !nameRead(expected) && hasArithmetic(expected);
                const isReported = isComputed && enclosingTest(context, node);
                if (!isReported) return;
                const text = context.sourceCode.getText(expected);
                const expression = text.replaceAll(/\s+/g, ' ');
                context.report({ node: expected, messageId: 'computed', data: { expression } });
            },
        };
    },
};
