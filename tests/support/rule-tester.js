// Runs RuleTester on node:test for each rule's test file.

import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { RuleTester } from 'eslint';
import plugin from '../../index.js';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const tester = new RuleTester();

/** Runs RuleTester on the plugin rule `id`, such as `writing-tests/no-focused-test`. */
export function runRule(id, cases) {
    const rule = plugin.rules[id];
    tester.run(id, rule, cases);
}

/** The absolute path of a file under tests/fixtures. */
export function fixture(path) {
    const relative = `../fixtures/${path}`;
    const here = import.meta.url;
    const url = new URL(relative, here);
    const absolute = fileURLToPath(url);
    return absolute;
}

/** The expected error of one message ID. */
export const asError = messageId => ({ messageId });

/** The file name and language options of an example, when it has them. */
function optionsOf({ filename, languageOptions }) {
    return { ...(filename && { filename }), ...(languageOptions && { languageOptions }) };
}

/** The valid RuleTester case of a real example: its `after`. */
export function afterCase(example) {
    const options = optionsOf(example);
    return { name: `after: ${example.source}`, code: example.after, ...options };
}

/** The invalid RuleTester case of a real example: its `before`, with one error for each message ID in `errors`. */
export function beforeCase(example) {
    const options = optionsOf(example);
    const expected = example.errors.map(asError);
    return { name: `before: ${example.source}`, code: example.before, errors: expected, ...options };
}

/**
 * The examples, each with its spec under tests/fixtures/`folder` as its file name when it names a `file`.
 * `languageOptions`, when given, replaces the language options of each example.
 */
export function inFixtures(examples, folder, languageOptions) {
    const located = [];
    for (const example of examples) {
        const path = `${folder}${example.file}`;
        const filename = example.file ? fixture(path) : undefined;
        const options = languageOptions ?? example.languageOptions;
        const placed = { ...example, filename, languageOptions: options };
        located.push(placed);
    }
    return located;
}

/** Lines of code joined into one source, kept out of a template literal so that `${…}` stays text. */
export const linesOf = (...lines) => lines.join('\n');

/** The import that marks a spec as a Playwright spec. */
export const PW = 'import { test, expect } from "@playwright/test"; ';
