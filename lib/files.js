// Reads other files of the project for the rules that compare across files.
// ESLint gives a rule one file, so these rules parse their neighbours themselves.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import nodePath from 'node:path';
import { isFunction } from './tests.js';

const TEST_FILE = /\.(test|spec)\.(ts|tsx|js|jsx|mjs|cjs|mts|cts)$/;
/** Folders that hold built or installed code. A folder whose name starts with `.` is skipped too. */
const SKIPPED = new Set(['node_modules', 'dist', 'build', 'coverage']);
/** A project lists its test roots here, as the writing-tests validator reads them. */
const CONFIG = nodePath.join('.claude', 'writing-tests', 'config.json');
const EXTENSIONS = ['', '.ts', '.tsx', '.js', '.mjs', '.cjs', '.mts', '/index.ts', '/index.js'];

const parsed = new Map();

/** `path` relative to `cwd`, with forward slashes on every platform. */
export function projectPath(cwd, path) {
    const relative = nodePath.relative(cwd, path);
    const forward = relative.replaceAll('\\', '/');
    return forward;
}

/** The text and AST of `path`, parsed with the parser of the file being linted. Cached until the file changes. */
export function parseFile(context, path) {
    const stat = statSync(path, { throwIfNoEntry: false });
    if (!stat?.isFile()) {
        return null;
    }
    const hit = parsed.get(path);
    if (hit?.mtimeMs === stat.mtimeMs) {
        return hit.result;
    }

    let result = null;
    try {
        const text = readFileSync(path, 'utf8');
        const { parser, parserOptions, sourceType = 'module' } = context.languageOptions;
        const options = { ...parserOptions, ecmaVersion: 'latest', sourceType, range: true, loc: true, tokens: true, comment: true, filePath: path };
        const ast = parser.parseForESLint ? parser.parseForESLint(text, options).ast : parser.parse(text, options);
        result = { text, ast };
    } catch {
        // A neighbour that does not parse is skipped. Its own lint run reports the syntax error.
    }
    parsed.set(path, { mtimeMs: stat.mtimeMs, result });
    return result;
}

/** The file that a relative import names, or null. */
export function resolveImport(fromFile, specifier) {
    if (!specifier.startsWith('.')) {
        return null;
    }
    const folder = nodePath.dirname(fromFile);
    const base = nodePath.join(folder, specifier);
    const candidates = EXTENSIONS.map(extension => base + extension);
    const found = candidates.find(isFile);
    return found ?? null;
}

function isFile(path) {
    const stat = statSync(path, { throwIfNoEntry: false });
    const isRegular = stat?.isFile();
    return isRegular === true;
}

/** A folder of built or installed code, or a hidden folder. */
const isSkipped = name => SKIPPED.has(name) || name.startsWith('.');

function testFilesUnder(path) {
    const stat = statSync(path, { throwIfNoEntry: false });
    if (!stat) {
        return [];
    }
    if (stat.isFile()) {
        const isTest = TEST_FILE.test(path);
        const absolute = nodePath.resolve(path);
        return isTest ? [absolute] : [];
    }
    const entries = readdirSync(path, { withFileTypes: true });
    const found = [];
    for (const entry of entries) {
        if (isSkipped(entry.name)) {
            continue;
        }
        const child = nodePath.join(path, entry.name);
        const files = testFilesUnder(child);
        found.push(...files);
    }
    return found;
}

/** The roots that the config file lists, or the working directory if there is no config file. */
function configuredRoots(config) {
    if (!statSync(config, { throwIfNoEntry: false })) {
        return ['.'];
    }
    const text = readFileSync(config, 'utf8');
    const { roots } = JSON.parse(text);
    return roots;
}

/** Every test file under the project's test roots, or under `cwd`. Walked on each call, so a new spec is seen at once. */
export function testFiles(cwd) {
    const config = nodePath.join(cwd, CONFIG);
    const roots = configuredRoots(config);
    const found = [];
    for (const root of roots) {
        const folder = nodePath.resolve(cwd, root);
        const files = testFilesUnder(folder);
        found.push(...files);
    }
    return found;
}

const UNWALKED_KEYS = new Set(['parent', 'tokens', 'comments']);

/** Calls `visit` on each node under `node`. */
export function walk(node, visit) {
    if (typeof node?.type !== 'string') {
        return;
    }
    visit(node);
    const entries = Object.entries(node);
    for (const [key, value] of entries) {
        if (UNWALKED_KEYS.has(key)) {
            continue;
        }
        if (Array.isArray(value)) {
            for (const child of value) {
                walk(child, visit);
            }
        } else if (isObject(value)) {
            walk(value, visit);
        }
    }
}

const isObject = value => value !== null && typeof value === 'object';

const isPlainString = node => (node.type === 'Literal' && typeof node.value === 'string')
    || (node.type === 'TemplateLiteral' && node.expressions.length === 0);

/** `'x'` and `"x"` are one string. ponytail: an escaped quote inside the string still differs, fine for comparing helpers. */
const sameQuotes = token => (token.type === 'String' ? `"${token.value.slice(1, -1)}"` : token.value);

/**
 * The helpers and string constants at the top level of a module. Each `key` is
 * its tokens with its own name replaced: two definitions with one key are the
 * same code under any name. Comments and spacing do not change the key.
 *
 * Only these two kinds are compared, because only they carry their meaning in
 * their own text. `const items = [...firstItems]` reads the same in six specs
 * and names six lists through the imports.
 */
export function definitionsOf(ast) {
    const found = [];
    const add = (name, kind, node, id) => {
        const tokens = ast.tokens.filter(token => token.range[0] >= node.range[0] && token.range[1] <= node.range[1]);
        const wordOf = token => (token.range[0] === id.range[0] ? '<name>' : sameQuotes(token));
        const words = tokens.map(wordOf);
        const key = words.join(' ');
        found.push({ name, kind, key, id });
    };
    for (const node of ast.body) {
        const statement = unexported(node);
        if (isNamedFunction(statement)) {
            add(statement.id.name, 'function', statement, statement.id);
        }
        const declarators = constDeclarators(statement);
        for (const declarator of declarators) {
            const kind = kindOf(declarator.init);
            if (kind) {
                add(declarator.id.name, kind, declarator, declarator.id);
            }
        }
    }
    return found;
}

/** Each exported function of a module, by name. */
export function exportedFunctions(ast) {
    const found = new Map();
    for (const statement of ast.body) {
        const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : null;
        if (!declaration) {
            continue;
        }
        if (isNamedFunction(declaration)) {
            found.set(declaration.id.name, declaration);
        }
        const declarators = constDeclarators(declaration);
        for (const declarator of declarators) {
            if (isFunction(declarator.init)) {
                found.set(declarator.id.name, declarator.init);
            }
        }
    }
    return found;
}

/** The declaration inside `export`, or the statement itself. */
const unexported = statement => (statement.type === 'ExportNamedDeclaration' && statement.declaration) || statement;

const isNamedFunction = statement => statement.type === 'FunctionDeclaration' && statement.id;

const isConstDeclaration = statement => statement.type === 'VariableDeclaration' && statement.kind === 'const';

const isNamedValue = declarator => declarator.id.type === 'Identifier' && declarator.init;

/** The `const name = value` declarators of a statement. */
function constDeclarators(statement) {
    if (!isConstDeclaration(statement)) {
        return [];
    }
    const named = statement.declarations.filter(isNamedValue);
    return named;
}

/** 'function' or 'string' for a value that `definitionsOf` compares, otherwise null. */
function kindOf(init) {
    if (isFunction(init)) {
        return 'function';
    }
    if (isPlainString(init)) {
        return 'string';
    }
    return null;
}

/** The definitions of the test file at `path`, each with its path. */
function definitionsIn(context, path) {
    const file = parseFile(context, path);
    if (!file) {
        return [];
    }
    const definitions = definitionsOf(file.ast);
    const located = definitions.map(definition => ({ ...definition, path }));
    return located;
}

/** The definitions of every other test file in the project, each with its path. */
export function otherDefinitions(context) {
    const self = nodePath.resolve(context.filename);
    const paths = testFiles(context.cwd);
    const others = paths.filter(path => path !== self);
    const found = [];
    for (const path of others) {
        const definitions = definitionsIn(context, path);
        found.push(...definitions);
    }
    return found;
}
