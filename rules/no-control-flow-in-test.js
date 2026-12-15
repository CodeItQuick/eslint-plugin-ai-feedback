import { controlFlowVisitor, enclosingTest, isFunction } from '../lib/tests.js';

const STUB_METHODS = new Set(['fn', 'mockImplementation', 'mockImplementationOnce', 'callsFake']);

/** `jest.fn(url => …)`, `stub.callsFake(url => …)`: a stub that answers by argument. Each run of the test takes the same path. */
const isStubBody = node => isFunction(node) && node.parent.type === 'CallExpression' && STUB_METHODS.has(node.parent.callee.property?.name);

export default {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow branches and loops inside a test body' },
        messages: {
            controlFlow: '{{kind}} inside a test body. The test asserts different things on different runs, and a failure does not say which case ran. '
                + 'Write one straight-line test per case. A case table in the describe body is fine.',
        },
        schema: [],
    },
    create(context) {
        const report = (node, kind) => {
            if (!enclosingTest(context, node)) {
                return;
            }
            const ancestors = context.sourceCode.getAncestors(node);
            if (!ancestors.some(isStubBody)) {
                context.report({ node, messageId: 'controlFlow', data: { kind } });
            }
        };
        const visitor = controlFlowVisitor(report);
        return visitor;
    },
};
