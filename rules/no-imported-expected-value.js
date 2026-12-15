import { enclosingTest, expectedOf, findVariable, nameRead } from '../lib/tests.js';

const SCREAMING = /^[A-Z][A-Z0-9_]+$/;
const SUPPORT_FOLDER = /(?:^|\/)support(?:\/|$)/;

const isDestructured = definition => definition?.type === 'Variable' && definition.node.id.type === 'ObjectPattern';
const isDynamicImport = init => init?.type === 'AwaitExpression' && init.argument.type === 'ImportExpression';
const isRequire = init => init?.type === 'CallExpression' && init.callee.name === 'require';
const isStringLiteral = node => node?.type === 'Literal' && typeof node.value === 'string';
/** A relative import from outside a support folder: the code under test. */
const isCodeUnderTest = from => from?.startsWith('.') && !SUPPORT_FOLDER.test(from);

/**
 * The module that a binding comes from: `import { X } from '…'`,
 * `const { X } = require('…')` or `const { X } = await import('…')`. Otherwise null.
 */
function importedFrom(definition) {
    if (definition?.type === 'ImportBinding') {
        return definition.parent.source.value;
    }
    if (!isDestructured(definition)) {
        return null;
    }
    let init = definition.node.init;
    if (isDynamicImport(init)) {
        init = init.argument.source;
    } else if (isRequire(init)) {
        init = init.arguments[0];
    } else {
        return null;
    }
    const isPath = isStringLiteral(init);
    return isPath ? init.value : null;
}

export default {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow an expected value imported from the code under test' },
        messages: {
            imported: '{{name}} comes from {{from}}, the code under test. The code and the test read the same value, so the test passes when that value is wrong. '
                + 'Write the expected value as a literal.',
        },
        schema: [],
    },
    create(context) {
        return {
            CallExpression(node) {
                const expected = expectedOf(node);
                const root = nameRead(expected);
                const isConstantName = root && SCREAMING.test(root.name);
                const isReported = isConstantName && enclosingTest(context, node);
                if (!isReported) {
                    return;
                }

                const scope = context.sourceCode.getScope(node);
                const variable = findVariable(scope, root.name);
                const from = importedFrom(variable?.defs[0]);
                if (isCodeUnderTest(from)) {
                    context.report({ node: root, messageId: 'imported', data: { name: root.name, from } });
                }
            },
        };
    },
};
