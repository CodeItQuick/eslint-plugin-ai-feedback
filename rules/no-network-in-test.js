import { codeText, enclosingTest, findVariable, isPlaywright } from '../lib/tests.js';

/** A stubbed or replaced `fetch`, a module mock, msw, nock or axios-mock-adapter. */
const NETWORK_CONTROLS = [
    /stubGlobal\s*\(\s*['"]fetch/,
    /\b(?:sinon\.stub|jest\.spyOn|vi\.spyOn)\s*\(\s*(?:global(?:This)?|window|self)\s*,\s*['"]fetch/,
    /\b(?:global(?:This)?|window|self)\.fetch\s*=(?!=)/,
    /\b(?:vi|jest)\.mock\s*\(/,
    /\bmsw\b|\bnock\b|axios-mock-adapter/,
];
function hasNetworkStub(text) {
    for (const control of NETWORK_CONTROLS) {
        if (control.test(text)) {
            return true;
        }
    }
    return false;
}
const GLOBAL_CLIENTS = new Set(['fetch', 'axios']);
const NODE_CLIENTS = new Set(['http', 'https']);
const NODE_METHODS = new Set(['get', 'request']);
const ABSOLUTE_URL = /^https?:\/\//;
const LOCAL_URL = /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?:[:/]|$)/;
/** `server.listen(`, `createServer(`, `spawn(`: the file starts the server that it calls. */
const SERVER_START = /\.listen\s*\(|\bcreateServer\s*\(|\bspawn\s*\(/;

/** `fetch(`, `axios(`, `axios.get(`, `http.get(`, `https.request(`. */
function isNetworkCallee(callee) {
    const isGlobalClient = GLOBAL_CLIENTS.has(callee.name);
    if (callee.type === 'Identifier') {
        return isGlobalClient;
    }
    if (callee.type !== 'MemberExpression') {
        return false;
    }
    const object = callee.object.name;
    const isNodeClient = NODE_CLIENTS.has(object);
    const isNodeMethod = NODE_METHODS.has(callee.property.name);
    return object === 'axios' || (isNodeClient && isNodeMethod);
}

const isRequireCall = node => node?.type === 'CallExpression' && node.callee.name === 'require';

/** A definition in the file that is not the client itself, such as `const fetch = vi.fn()` or a parameter named `fetch`. */
const isLocalDefinition = definition => definition.type !== 'ImportBinding' && !isRequireCall(definition.node.init);

/** True if the callee name is a function that the file defines, not the global client. */
function isLocalName(context, callee) {
    const name = leftmostClient(callee);
    const scope = context.sourceCode.getScope(callee);
    const variable = findVariable(scope, name);
    const definitions = variable?.defs ?? [];
    const isLocal = definitions.some(isLocalDefinition);
    return isLocal;
}

const leftmostClient = callee => (callee.type === 'Identifier' ? callee.name : callee.object.name);

function urlText(node) {
    if (node?.type === 'TemplateLiteral') {
        return node.quasis[0].value.cooked;
    }
    const value = node?.type === 'Literal' ? node.value : '';
    const text = String(value);
    return text;
}

export default {
    meta: {
        type: 'suggestion',
        docs: { description: 'Report a real network call inside a test' },
        messages: {
            network: 'A real network call inside a test body is an input that the test does not control. Stub fetch, or use a mock server such as msw.',
        },
        schema: [],
    },
    create(context) {
        if (isPlaywright(context)) {
            return {};
        }
        const code = codeText(context.sourceCode);
        if (hasNetworkStub(code)) {
            return {};
        }
        const isServerStarted = SERVER_START.test(code);
        const isUncontrolled = url => ABSOLUTE_URL.test(url) && !(isServerStarted && LOCAL_URL.test(url));
        return {
            CallExpression(node) {
                if (!isNetworkCallee(node.callee)) {
                    return;
                }
                const url = urlText(node.arguments[0]);
                const isReported = isUncontrolled(url) && !isLocalName(context, node.callee) && enclosingTest(context, node);
                if (isReported) {
                    context.report({ node, messageId: 'network' });
                }
            },
        };
    },
};
