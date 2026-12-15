// AST helpers for test files: which call is a test, a hook or an assertion.

/**
 * An ESTree node. The helpers read members that only some node types have, so the type is loose.
 * @typedef {{ type: string, [key: string]: any }} Node
 */
/** @typedef {import('eslint').Rule.RuleContext} Context */
/** @typedef {import('eslint').SourceCode} SourceCode */
/** @typedef {import('eslint').Scope.Scope} Scope */

const TESTS = new Set(['it', 'test']);
const MODIFIERS = new Set(['only', 'skip', 'fixme', 'concurrent', 'fails', 'todo']);
export const AFTER_HOOKS = new Set(['after', 'afterEach', 'afterAll']);

/** @param {Node | null | undefined} node */
export const isFunction = node =>
    node?.type === 'ArrowFunctionExpression' || node?.type === 'FunctionExpression';

/**
 * `it.each(table)`, the callee of `it.each(table)(`.
 * @param {Node} callee
 */
const isEachCall = callee => callee.type === 'CallExpression' && callee.callee.type === 'MemberExpression' && callee.callee.property.name === 'each';

/**
 * `it.only`, `test.skip`.
 * @param {Node} callee
 */
const isModifier = callee => callee.type === 'MemberExpression' && MODIFIERS.has(callee.property.name);

/**
 * `it(`, `test.only(`, `it.each(table)(`. Not `test.describe(`, which is a container.
 * @param {Node | null | undefined} node
 */
export function isTestCall(node) {
    if (node?.type !== 'CallExpression') {
        return false;
    }
    let callee = node.callee;
    if (isEachCall(callee)) {
        callee = callee.callee.object;
    }
    if (isModifier(callee)) {
        callee = callee.object;
    }
    const isTestName = TESTS.has(callee.name);
    return callee.type === 'Identifier' && isTestName;
}

/**
 * The test body. `test.skip(condition, 'reason')` has none, so it is not a test.
 * @param {Node} call
 */
export function callbackOf(call) {
    const callback = call.arguments.find(isFunction);
    return callback;
}

/**
 * @param {Node} node
 * @param {Set<string>} names
 */
export const isHookCall = (node, names) =>
    node.type === 'CallExpression' && node.callee.type === 'Identifier' && names.has(node.callee.name);

/**
 * True if `node` is the body of the test call `call`.
 * @param {Node} call
 * @param {Node} node
 */
const isTestBody = (call, node) => isTestCall(call) && callbackOf(call) === node;

/**
 * The innermost test call whose body holds `node`, or null.
 * @param {Context} context
 * @param {Node} node
 */
export function enclosingTest(context, node) {
    const ancestors = context.sourceCode.getAncestors(/** @type {import('estree').Node} */ (node));
    for (let index = ancestors.length - 1; index > 0; index--) {
        const call = ancestors[index - 1];
        if (isTestBody(call, ancestors[index])) {
            return call;
        }
    }
    return null;
}

/**
 * The definition of a `let` variable.
 * @param {any} definition
 */
export const isLetDefinition = definition => definition?.type === 'Variable' && definition.parent.kind === 'let';

const HOOKS = new Set(['before', 'after', 'beforeEach', 'afterEach', 'beforeAll', 'afterAll']);

/**
 * `function f() {}`, or a function assigned to a `const` or `let`. A callback passed to `describe` is not one.
 * @param {Node} node
 */
export const isHelper = node => node.type === 'FunctionDeclaration'
    || (isFunction(node) && node.parent.type === 'VariableDeclarator' && node.parent.init === node);

/** @param {Node} node */
export const isHookCallback = node => isFunction(node) && node.parent.type === 'CallExpression'
    && node.parent.callee.type === 'Identifier' && HOOKS.has(node.parent.callee.name);

/**
 * 'test' inside a test body, 'helper' inside a test-file helper or hook, otherwise null.
 * @param {Context} context
 * @param {Node} node
 */
const isHelperOrHook = node => isHelper(node) || isHookCallback(node);

export function placeOf(context, node) {
    if (enclosingTest(context, node)) {
        return 'test';
    }
    const ancestors = context.sourceCode.getAncestors(/** @type {import('estree').Node} */ (node));
    const inHelper = ancestors.some(isHelperOrHook);
    return inHelper ? 'helper' : null;
}

const EXPECT_METHODS = new Set(['soft', 'poll']);

/**
 * `expect(x)`, `expect.soft(x)` or `expect.poll(fn)`.
 * @param {Node} node
 */
export function isExpectCall(node) {
    if (node.type !== 'CallExpression') {
        return false;
    }
    const { callee } = node;
    if (callee.type === 'Identifier') {
        return callee.name === 'expect';
    }
    const isMethod = isExpectMethod(callee);
    return isMethod;
}

/**
 * `expect.soft` or `expect.poll`.
 * @param {Node} callee
 */
const isExpectMethod = callee => callee.type === 'MemberExpression' && callee.object.name === 'expect' && EXPECT_METHODS.has(callee.property.name);

/**
 * True if `node` is the object of a member, as `expect(x)` is in `expect(x).not`.
 * @param {Node} node
 */
const isMemberObject = node => node.parent.type === 'MemberExpression' && node.parent.object === node;

/**
 * True if `node` is the callee of a call, as `expect(x).toBe` is in `expect(x).toBe(1)`.
 * @param {Node} node
 */
const isCallee = node => node.parent.type === 'CallExpression' && node.parent.callee === node;

/**
 * The member names after `expect(x)` and the call that ends them:
 * `expect(x).not.toBe(1)` gives names `['not', 'toBe']`, args `[1]`, and the outer call as `top`.
 * A chai chain with no call, `expect(x).to.be.ok`, gives no args and the last member as `top`.
 * @param {Node} expectCall
 */
export function chainAfter(expectCall) {
    const names = [];
    let node = expectCall;
    while (isMemberObject(node)) {
        names.push(node.parent.property.name);
        node = node.parent;
    }
    const call = isCallee(node) ? node.parent : null;
    return { names, args: call?.arguments ?? [], top: call ?? node };
}

/**
 * `assert`, `nodeAssert`, `chaiAssert`: any name that ends in `assert` or `Assert`.
 * @param {string | null | undefined} name
 */
export const isAssertName = (name = '') => ASSERT_NAME.test(name);
const ASSERT_NAME = /(?:^a|A)ssert$/;

const EQUALITY = new Set(['toBe', 'toEqual', 'toStrictEqual', 'eq', 'equal', 'equals', 'eql', 'strictEqual', 'deepEqual', 'deepStrictEqual']);
/** Matchers and chai words that make `expect(v)` a boolean check. */
const BOOLEAN_MATCHERS = new Set(['toBeTruthy', 'toBeFalsy', 'true', 'false', 'ok']);
/** Assert methods that check one value for truth. */
const BOOLEAN_ASSERTS = new Set(['ok', 'isOk', 'isNotOk', 'isTrue', 'isFalse']);
/** @param {Node | null | undefined} node */
const isBooleanLiteral = node => node?.type === 'Literal' && typeof node.value === 'boolean';

/**
 * The value that an assertion reduces to a boolean, or null:
 * `expect(v).toBe(true)`, `expect(v).toBeTruthy()`, `expect(v).to.be.true`,
 * `assert(v)`, `assert.ok(v)`, `assert.isTrue(v)`, `assert.equal(v, false)`.
 * @param {Node} node
 */
export function booleanSubject(node) {
    if (isExpectCall(node)) {
        const { names, args } = chainAfter(node);
        const last = names.at(-1);
        const isBoolean = BOOLEAN_MATCHERS.has(last) || (EQUALITY.has(last) && isBooleanLiteral(args[0]));
        return isBoolean ? node.arguments[0] : null;
    }
    const { callee } = node;
    if (isAssertFunction(callee)) {
        return node.arguments[0];
    }
    if (!isAssertMethod(callee)) {
        return null;
    }
    const method = callee.property.name;
    if (BOOLEAN_ASSERTS.has(method)) {
        return node.arguments[0];
    }
    if (!EQUALITY.has(method)) {
        return null;
    }
    const isBoolean = isBooleanLiteral(node.arguments[1]);
    return isBoolean ? node.arguments[0] : null;
}

/**
 * `assert`, called as a function: `assert(v)`.
 * @param {Node} callee
 */
const isAssertFunction = callee => callee.type === 'Identifier' && isAssertName(callee.name);

/**
 * A method of an assert object: `assert.equal`.
 * @param {Node} callee
 */
const isAssertMethod = callee => callee.type === 'MemberExpression' && isAssertName(callee.object.name);

/** Statement and expression types that branch or loop, by the name a message gives them. */
export const CONTROL_FLOW = {
    IfStatement: 'if',
    SwitchStatement: 'switch',
    TryStatement: 'try/catch',
    ConditionalExpression: 'ternary',
    ForStatement: 'for',
    ForInStatement: 'for...in',
    ForOfStatement: 'for...of',
    WhileStatement: 'while',
    DoWhileStatement: 'do...while',
};
const CONTROL_FLOW_ENTRIES = Object.entries(CONTROL_FLOW);

/**
 * A visitor that calls `report(node, kind)` for each branch or loop. An `else` is a branch of its own.
 * @param {(node: Node, kind: string) => void} report
 * @returns {import('eslint').Rule.RuleListener}
 */
export const controlFlowVisitor = report => {
    const visitor = {};
    for (const [type, kind] of CONTROL_FLOW_ENTRIES) {
        visitor[type] = (/** @type {Node} */ node) => {
            report(node, kind);
        };
    }
    visitor['IfStatement[alternate]'] = (/** @type {Node} */ node) => {
        report(node.alternate, 'else');
    };
    visitor.LogicalExpression = node => {
        const kind = `${node.operator} fallback`;
        report(node, kind);
    };
    visitor['CallExpression[callee.property.name="forEach"]'] = (/** @type {Node} */ node) => {
        report(node, 'forEach');
    };
    return visitor;
};

const EXPECTED_MATCHERS = new Set(['toBe', 'toEqual', 'toStrictEqual', 'toMatchObject', 'toHaveLength', 'toContain', 'toContainEqual', 'eq', 'equal', 'equals', 'eql']);
const EXPECTED_ASSERTS = new Set(['equal', 'strictEqual', 'deepEqual', 'deepStrictEqual', 'lengthOf']);

/**
 * The expected value of an assertion: the matcher argument, or the second argument of `assert.equal(`.
 * @param {Node} node
 */
export function expectedOf(node) {
    if (isExpectCall(node)) {
        const { names, args } = chainAfter(node);
        const matcher = names.at(-1);
        const isEquality = EXPECTED_MATCHERS.has(matcher);
        return isEquality ? args[0] : null;
    }
    const { callee } = node;
    if (!isAssertMethod(callee)) {
        return null;
    }
    const isEquality = EXPECTED_ASSERTS.has(callee.property.name);
    return isEquality ? node.arguments[1] : null;
}

/**
 * `LIMIT`, `LABELS.patience`, `LABELS['x']`: the identifier that a name read starts from, or null.
 * @param {Node | null | undefined} node
 */
export function nameRead(node) {
    while (node?.type === 'MemberExpression') {
        node = node.object;
    }
    return node?.type === 'Identifier' ? node : null;
}

/**
 * @param {Scope | null} scope
 * @param {string} name
 */
export function findVariable(scope, name) {
    for (; scope; scope = scope.upper) {
        const variable = scope.set.get(name);
        if (variable) {
            return variable;
        }
    }
    return null;
}

/** @param {Context} context */
export const isPlaywright = context => context.sourceCode.ast.body
    .some(node => node.type === 'ImportDeclaration' && node.source.value === '@playwright/test');

/**
 * The file text with each comment blanked, so that a call named in a comment does not count. Offsets stay the same.
 * @param {SourceCode} sourceCode
 */
export function codeText(sourceCode) {
    let text = sourceCode.text;
    const comments = sourceCode.getAllComments();
    for (const comment of comments) {
        const [start, end] = /** @type {[number, number]} */ (comment.range);
        const length = end - start;
        const blank = SPACE.repeat(length);
        text = text.slice(0, start) + blank + text.slice(end);
    }
    return text;
}
const SPACE = ' ';

/**
 * A link of a chain: a member or a call.
 * @param {Node | null | undefined} node
 */
export const isChainLink = node => node?.type === 'MemberExpression' || node?.type === 'CallExpression';

/**
 * The name that an expression starts from: `heading` in `heading.trim().length`.
 * @param {Node | null | undefined} node
 */
export function leftmostName(node) {
    while (isChainLink(node)) {
        node = node.type === 'CallExpression' ? node.callee : node.object;
    }
    return node?.type === 'Identifier' ? node : null;
}

const FAKE_CLOCK = /\b(?:useFakeTimers|setSystemTime)\b|\bclock\s*\.\s*(?:install|setFixedTime|setSystemTime)\b/;
const FAKE_RANDOM = /\bspyOn\s*\(\s*Math\s*,|\bMath\.random\s*=[^=]/;

/**
 * Whether the file controls the clock or `Math.random`. Pass `codeText(sourceCode)`.
 * @param {string} text
 */
export const hasFakeClock = text => FAKE_CLOCK.test(text);
/** @param {string} text */
export const hasFakeRandom = text => FAKE_RANDOM.test(text);
