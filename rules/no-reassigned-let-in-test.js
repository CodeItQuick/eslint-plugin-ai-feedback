import { enclosingTest, isLetDefinition } from '../lib/tests.js';

// A `for (let i = 0; …; i++)` counter is loop state, which no-control-flow-in-test reports.
const isPlainLet = definition => isLetDefinition(definition) && definition.parent.parent.type !== 'ForStatement';

/** A write that is not the declaration's own initializer. */
const isReassignment = reference => reference.isWrite() && !reference.init;

export default {
    meta: {
        type: 'suggestion',
        docs: { description: 'Report a let that a test declares and then reassigns' },
        messages: { reassigned: '{{name}} is reassigned inside the test, so the reader has to track its value line by line. Use a new const for each value.' },
        schema: [],
    },
    create(context) {
        return {
            'Program:exit'() {
                for (const scope of context.sourceCode.scopeManager.scopes) {
                    for (const variable of scope.variables) {
                        const definition = variable.defs[0];
                        const isTestLet = isPlainLet(definition) && enclosingTest(context, definition.name);
                        if (!isTestLet) {
                            continue;
                        }
                        const isReassigned = variable.references.some(isReassignment);
                        if (isReassigned) {
                            context.report({ node: definition.name, messageId: 'reassigned', data: { name: variable.name } });
                        }
                    }
                }
            },
        };
    },
};
