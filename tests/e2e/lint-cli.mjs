// Runs the end-to-end cases of the writing-tests config.
//
// Each *.test.mjs file in this folder imports `check`, `fails`, `passes`, `code`
// and `spec` from here. A case writes its files into a fresh folder, lints the
// folder with ESLint and the `writing-tests` config, and compares the exit status
// and each finding's kind, file and line. It does not compare the message text.
//
// The cases came from the deprecated validate-tests.mjs. The kinds of finding
// in `KINDS` keep the validator's names.
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';
import { ESLint } from 'eslint';
import tsParser from '@typescript-eslint/parser';
import plugin from '../../index.js';

const isFilled = line => line.trim() !== '';
const indentOf = line => line.match(/^ */)[0].length;

/** A code block written indented in a case file, with the common indent removed. */
export function code([text]) {
    const trimmed = text.replace(/^\n/, '');
    const block = trimmed.trimEnd();
    const lines = block.split('\n');
    const filled = lines.filter(isFilled);
    const indents = filled.map(indentOf);
    const indent = Math.min(...indents);
    const dedent = line => line.slice(indent);
    const dedented = lines.map(dedent);
    const joined = dedented.join('\n');
    return `${joined}\n`;
}

/** One spec file, `spec.test.ts`, holding the code block. */
export const spec = strings => ({ 'spec.test.ts': code(strings) });

/** The run fails: exit 1, and the report lists `findings` by kind. The file count is not compared. */
export const fails = (files, findings) => ({ status: 1, findings: expectedFindings(findings) });

/** The run passes: exit 0, with any info and warnings in `findings`. */
export const passes = (files, findings = {}) => ({ status: 0, findings: expectedFindings(findings) });

/** Each rule, or rule and message, by its kind of finding. */
const KINDS = {
    'no-own-module-mock': 'mockedOwn',
    'no-reassigned-let-in-test': 'reassigned',
    'no-control-flow-in-helper/helper': 'helper',
    'no-control-flow-in-helper/hook': 'hookFlow',
    'no-ambient-input-in-helper': 'helperAmbient',
    'no-fixed-sleep-in-helper': 'helperSleep',
    'no-same-name-helper': 'sameName',
    'no-weak-assertion': 'weak',
    'no-named-expected-value': 'namedLiteral',
    'no-computed-expected-value': 'computed',
    'no-env-in-test': 'environment',
    'no-network-in-test': 'network',
    'no-held-read': 'held',
    'no-console-in-test': 'logged',
    'no-shared-state': 'shared',
    'max-test-lines': 'longTest',
    'no-copied-helper': 'copied',
    'no-control-flow-in-test': 'controlFlow',
    'no-ambient-input': 'ambient',
    'no-fixed-sleep': 'sleep',
    'require-assertion': 'unasserted',
    'no-folded-comparison': 'folded',
    'no-imported-expected-value': 'importedExpected',
    'no-duplicate-test-body': 'twice',
    'no-unrestored-fake': 'leak',
    'no-focused-test': 'focused',
    'no-unawaited-async-assertion': 'unawaited',
    'no-one-time-read-assertion': 'unretried',
};

/** These kinds are reported by file, with no line. */
const BY_FILE = new Set(['copied', 'sameName']);

const byText = (a, b) => a.localeCompare(b);

/**
 * The expected findings of one entry of `kind`.
 * A copy of a test body is expected at each place after the first, where ESLint reports it.
 */
function findingsOf(kind, entry) {
    if (kind === 'twice') {
        const listed = entry.replace(/^same test body at /, '');
        const places = listed.split(', ');
        const copies = places.slice(1);
        const found = copies.map(place => `${kind} ${place}`);
        return found;
    }
    if (BY_FILE.has(kind)) {
        const [, listed] = entry.split(' — ', 2);
        const files = listed.split(', ');
        const found = files.map(file => `${kind} ${file}`);
        return found;
    }
    const [, file, line] = entry.match(/^(\S+?):(\d+): /);
    return [`${kind} ${file}:${line}`];
}

/** Each expected finding as `kind file:line`, or `kind file` for a finding by file, sorted. */
function expectedFindings(findings) {
    const byKind = Object.entries(findings);
    const all = [];
    for (const [kind, entries] of byKind) {
        for (const entry of entries) {
            const found = findingsOf(kind, entry);
            all.push(...found);
        }
    }
    const sorted = all.toSorted(byText);
    return sorted;
}

const configFor = info => [
    // Built, installed and hidden folders.
    { ignores: ['**/.*/', '**/node_modules/', '**/dist/', '**/build/', '**/coverage/'] },
    { files: ['**/*.{ts,tsx,mts,cts}'], languageOptions: { parser: tsParser } },
    plugin.configs[info ? 'writing-tests-info' : 'writing-tests'],
    // The plugin's default limit is 30. The cases were written for a limit of 20.
    { files: plugin.configs['writing-tests'].files, rules: { 'ai-feedback/writing-tests/max-test-lines': ['warn', { max: 20 }] } },
];

/** The roots in the case's `.claude/writing-tests/config.json`, which a run with no path lints. */
function defaultRoots(folder) {
    const config = nodePath.join(folder, '.claude', 'writing-tests', 'config.json');
    const stat = statSync(config, { throwIfNoEntry: false });
    if (!stat) {
        return ['.'];
    }
    const text = readFileSync(config, 'utf8');
    const { roots } = JSON.parse(text);
    return roots;
}

/** Writes `files` into a fresh folder, which the test context removes afterwards. */
function folderWith(context, files) {
    const temporary = tmpdir();
    const prefix = nodePath.join(temporary, 'ai-feedback-');
    const folder = mkdtempSync(prefix);
    const remove = () => rmSync(folder, { recursive: true });
    context.after(remove);
    const entries = Object.entries(files);
    for (const [name, source] of entries) {
        const target = nodePath.join(folder, name);
        const parent = nodePath.dirname(target);
        mkdirSync(parent, { recursive: true });
        writeFileSync(target, source);
    }
    return folder;
}

/** The kind of a lint message, by its rule, or by its rule and message ID. */
function kindOf(message) {
    const rule = message.ruleId?.replace('ai-feedback/writing-tests/', '');
    return KINDS[`${rule}/${message.messageId}`] ?? KINDS[rule] ?? `unmapped(${message.ruleId}: ${message.message})`;
}

const hasError = result => result.errorCount > 0;

async function lint(folder, flags, paths) {
    const info = flags.includes('--info');
    const overrideConfig = configFor(info);
    const eslint = new ESLint({ cwd: folder, overrideConfigFile: true, overrideConfig, errorOnUnmatchedPattern: false });
    const targets = paths.length > 0 ? paths : defaultRoots(folder);
    const results = await eslint.lintFiles(targets);
    const findings = [];
    for (const result of results) {
        const relative = nodePath.relative(folder, result.filePath);
        const file = relative.replaceAll('\\', '/');
        for (const message of result.messages) {
            const kind = kindOf(message);
            const place = BY_FILE.has(kind) ? file : `${file}:${message.line}`;
            const finding = `${kind} ${place}`;
            findings.push(finding);
        }
    }
    const sorted = findings.toSorted(byText);
    const failed = results.some(hasError);
    const status = failed ? 1 : 0;
    return { status, findings: sorted };
}

/**
 * One case. `caseOf` returns `{ files, expected }`: the plugin's result on `files`, linted at `paths`, is `expected`.
 * `--info` in `flags` adds the info rules.
 */
export function check(title, caseOf, flags = [], paths = ['.']) {
    it(title, async context => {
        const { files, expected } = caseOf();
        const folder = folderWith(context, files);
        const result = await lint(folder, flags, paths);
        assert.deepEqual(result, expected);
    });
}
