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
    const url = new URL(`../fixtures/${path}`, import.meta.url);
    return fileURLToPath(url);
}

/** The import that marks a spec as a Playwright spec. */
export const PW = 'import { test, expect } from "@playwright/test"; ';
