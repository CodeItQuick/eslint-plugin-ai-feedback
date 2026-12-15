import { enclosingTest, isFunction, isLetDefinition } from '../lib/tests.js';

const isBeforeEachCallback = node => isFunction(node) && node.parent.type === 'CallExpression' && node.parent.callee.name === 'beforeEach';

function inBeforeEach(context, node) {
    const ancestors = context.sourceCode.getAncestors(node);
    const isInside = ancestors.some(isBeforeEachCallback);
    return isInside;
}

/** A write that is not the declaration's own initializer. */
const isReassignment = reference => reference.isWrite() && !reference.init;

/** Where a reference takes effect: a write at the end of its assignment, so `n = n + 1` reads `n` first. */
const effectOf = reference => (reference.isWriteOnly() ? reference.identifier.parent.range[1] : reference.identifier.range[0]);
const byEffect = (first, second) => effectOf(first) - effectOf(second);
const isRead = reference => reference.isRead();

/** The uses of one test: the first is an assignment, and a read follows it. */
function isAssignedThenRead(uses) {
    const [first, ...rest] = uses.toSorted(byEffect);
    const isAssignedFirst = first.isWriteOnly();
    const isReadLater = rest.some(isRead);
    return isAssignedFirst && isReadLater;
}

export default {
    meta: {
        type: 'suggestion',
        docs: { description: 'Report a let that a test assigns and no beforeEach resets' },
        messages: {
            shared: '{{name}} is shared between tests. A test assigns it and no beforeEach resets it, so the result depends on test order. '
                + 'Reset it in a beforeEach, or declare it inside the test.',
        },
        schema: [],
    },
    create(context) {
        const isInTest = reference => enclosingTest(context, reference.identifier);
        const isInBeforeEach = reference => inBeforeEach(context, reference.identifier);
        /**
         * True if each test that uses the variable assigns it, then reads it, so no test sees another's value.
         * A test that only assigns it hands its value to the next test.
         */
        const isAssignedFirstInEachTest = references => {
            const byTest = new Map();
            for (const reference of references) {
                const test = enclosingTest(context, reference.identifier);
                if (!test) {
                    continue;
                }
                const uses = byTest.get(test) ?? [];
                uses.push(reference);
                byTest.set(test, uses);
            }
            const groups = byTest.values();
            const perTest = groups.toArray();
            const isEachAssignedFirst = perTest.every(isAssignedThenRead);
            return isEachAssignedFirst;
        };
        return {
            'Program:exit'() {
                for (const scope of context.sourceCode.scopeManager.scopes) {
                    for (const variable of scope.variables) {
                        const definition = variable.defs[0];
                        const isSharedLet = isLetDefinition(definition) && !enclosingTest(context, definition.name);
                        if (!isSharedLet) {
                            continue;
                        }
                        const writes = variable.references.filter(isReassignment);
                        const assignedInTest = writes.some(isInTest);
                        const reset = writes.some(isInBeforeEach);
                        const isShared = assignedInTest && !reset && !isAssignedFirstInEachTest(variable.references);
                        if (isShared) {
                            context.report({ node: definition.name, messageId: 'shared', data: { name: variable.name } });
                        }
                    }
                }
            },
        };
    },
};
