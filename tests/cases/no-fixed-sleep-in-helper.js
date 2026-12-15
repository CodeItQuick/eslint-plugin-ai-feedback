/**
 * Fixed waits in test-file helpers and hooks, from real code.
 * The trivia-dota-2 `after` is the fix from the next commit. The JavascriptKata hooks wait
 * before each test for no condition at all, so each `after` deletes the hook.
 * Only one other shape was found locally: every JavascriptKata finding is the same hook.
 */
export const cases = [
    {
        source: 'trivia-dota-2@83fbef27^:e2e/accessibility.spec.ts:60',
        errors: ['sleep'],
        before: `test.describe('the result modals are real dialogs', () => {
            const openHistory = async (page) => {
                await startBranch(page, branchId);
                await playToGameOver(page, quiz);
                await page.getByRole('button', { name: 'Review your answers' }).click();
                await page.waitForTimeout(400);
            };
        });`,
        after: `test.describe('the result modals are real dialogs', () => {
            const openHistory = async (page) => {
                await startBranch(page, branchId);
                await playToGameOver(page, quiz);
                await page.getByRole('button', { name: 'Review your answers' }).click();
                await expect(page.locator('#question-history-modal')).toBeVisible();
            };
        });`,
    },
    {
        source: 'JavascriptKata/test/folder_1/test_kata_1.spec.ts:7',
        errors: ['sleep'],
        before: `import assert from "node:assert";
        import HelloWorld, {helloWorldGenerator} from '../../src/folder_1/1_kata.js';
        import delay from './delay.js';

        describe('hello world kata', function () {
            beforeEach(function(done){
                return setTimeout(() => done(),delay);
            });
            it('should return hello world', function () {
                assert.equal(HelloWorld(), "Hello World");
            });
        });`,
        after: `import assert from "node:assert";
        import HelloWorld, {helloWorldGenerator} from '../../src/folder_1/1_kata.js';

        describe('hello world kata', function () {
            it('should return hello world', function () {
                assert.equal(HelloWorld(), "Hello World");
            });
        });`,
    },
    {
        source: 'JavascriptKata@21c6d30:test/folder_2/test_kata_1.spec.ts:6',
        errors: ['sleep'],
        before: `describe('hello world kata', function () {
            beforeEach(function(done){
               return setTimeout(() => done(),250);
            });
            it('should use a generator function that returns hello', () => {
                let firstCall = helloWorldGenerator().next();
                assert.equal(firstCall.value, 'Hello')
                assert.equal(firstCall.done, false)
            });
        });`,
        after: `describe('hello world kata', function () {
            it('should use a generator function that returns hello', () => {
                let firstCall = helloWorldGenerator().next();
                assert.equal(firstCall.value, 'Hello')
                assert.equal(firstCall.done, false)
            });
        });`,
    },
    {
        source: 'JavascriptKata@21c6d30:test/folder_1/test_kata_15.spec.ts:6',
        errors: ['sleep'],
        before: `describe('can do battle five', () => {
            beforeEach(function(done){
                return setTimeout(() => done(),250);
            });
            it('the vile zerg zergling will battle the epic terran marine', () => {
                const marine = new Marine();
                const zergling = new Zergling();
                zergling.run(marine);
                marine.shoot(zergling);
                zergling.attack(marine);
                marine.shoot(zergling);
                assert.equal(marine.alive(), true);
                assert.equal(zergling.alive(), false);
            });
        });`,
        after: `describe('can do battle five', () => {
            it('the vile zerg zergling will battle the epic terran marine', () => {
                const marine = new Marine();
                const zergling = new Zergling();
                zergling.run(marine);
                marine.shoot(zergling);
                zergling.attack(marine);
                marine.shoot(zergling);
                assert.equal(marine.alive(), true);
                assert.equal(zergling.alive(), false);
            });
        });`,
    },
    {
        source: 'JavascriptKata/test/folder_2/test_kata_3.spec.ts:6',
        errors: ['sleep'],
        before: `import { assert } from "chai";
        import { Zergling, Marine, Zealot } from '../../src/folder_1/3_kata.js';
        import delay from "./delay.js";
        describe('can do battle', () => {
            beforeEach(function(done){
                return setTimeout(() => done(), delay);
            });
            it('the vile zerg zergling will battle the epic terran marine', () => {
                const marine = new Marine();
                const zergling = new Zergling();
                zergling.run(marine);
                marine.shoot(zergling);
                zergling.attack(marine);
                marine.shoot(zergling);
                assert.equal(marine.alive(), true);
                assert.equal(zergling.alive(), false);
            });
        });`,
        after: `import { assert } from "chai";
        import { Zergling, Marine, Zealot } from '../../src/folder_1/3_kata.js';
        describe('can do battle', () => {
            it('the vile zerg zergling will battle the epic terran marine', () => {
                const marine = new Marine();
                const zergling = new Zergling();
                zergling.run(marine);
                marine.shoot(zergling);
                zergling.attack(marine);
                marine.shoot(zergling);
                assert.equal(marine.alive(), true);
                assert.equal(zergling.alive(), false);
            });
        });`,
    },
    {
        source: 'JavascriptKata/test/folder_2/test_kata_11.spec.ts:8',
        errors: ['sleep'],
        before: `describe('kata two four', function () {
            beforeEach(function(done){
                return setTimeout(() => done(), delay);
            });
            it('given 0 items can accept an input of how many items, cost per item, state code, and calculate total value',
                function () {
                const commands = [
                    "0",
                    "5",
                    "NV"
                ]

                const totalCost = input(commands);

                assert.equal(totalCost, 0)
            });
        });`,
        after: `describe('kata two four', function () {
            it('given 0 items can accept an input of how many items, cost per item, state code, and calculate total value',
                function () {
                const commands = [
                    "0",
                    "5",
                    "NV"
                ]

                const totalCost = input(commands);

                assert.equal(totalCost, 0)
            });
        });`,
    },
    {
        source: 'JavascriptKata/test/folder_2/test_kata_14.spec.ts:8',
        errors: ['sleep'],
        before: `import {assert} from 'chai';
        import {input} from "../../src/folder_2/14_kata.js";
        import delay from "./delay.js";

        describe('kata two five', function () {
            beforeEach(function(done){
                return setTimeout(() => done(), delay);
            });
        });`,
        after: `import {assert} from 'chai';
        import {input} from "../../src/folder_2/14_kata.js";

        describe('kata two five', function () {
        });`,
    },
    {
        source: 'JavascriptKata/test/folder_1/test_kata_12.spec.ts:7',
        errors: ['sleep'],
        before: `describe('can do battle four', () => {
            beforeEach(function(done){
                return setTimeout(() => done(),delay);
            });
            it('the vile zerg zergling will battle the epic terran marine', () => {
                const marine = new Marine();
                const zergling = new Zergling();
                zergling.run(marine);
                marine.shoot(zergling);
                zergling.attack(marine);

                marine.shoot(zergling);

                assert.equal(marine.alive(), true)
                assert.equal(zergling.alive(), false)
            })
        });`,
        after: `describe('can do battle four', () => {
            it('the vile zerg zergling will battle the epic terran marine', () => {
                const marine = new Marine();
                const zergling = new Zergling();
                zergling.run(marine);
                marine.shoot(zergling);
                zergling.attack(marine);

                marine.shoot(zergling);

                assert.equal(marine.alive(), true)
                assert.equal(zergling.alive(), false)
            })
        });`,
    },
    {
        source: 'JavascriptKata/test/folder_1/test_kata_19.spec.ts:56',
        errors: ['sleep'],
        before: `import delay from './delay.js';

        describe('can do battle eight', () => {
            beforeEach(function(done){
                return setTimeout(() => done(),delay);
            });
            it('the vile zerg zergling will battle the epic terran marine', () => {
                const marine = new Marine();
                const zergling = new Zergling();
                zergling.run(marine);
                marine.shoot(zergling);
                zergling.attack(marine);
                marine.shoot(zergling);
                assert.equal(marine.alive(), true);
                assert.equal(zergling.alive(), false);
            });
        });`,
        after: `describe('can do battle eight', () => {
            it('the vile zerg zergling will battle the epic terran marine', () => {
                const marine = new Marine();
                const zergling = new Zergling();
                zergling.run(marine);
                marine.shoot(zergling);
                zergling.attack(marine);
                marine.shoot(zergling);
                assert.equal(marine.alive(), true);
                assert.equal(zergling.alive(), false);
            });
        });`,
    },
    {
        source: 'JavascriptKata/test/folder_2/test_kata_19.spec.ts:24',
        errors: ['sleep'],
        before: `import delay from "./delay.js";

        describe('can do battle eight', () => {
            beforeEach(function(done){
                return setTimeout(() => done(), delay);
            });
            it('the vile zerg zergling will battle the epic protos zealot', () => {
                const zealot = new Zealot();
                const zergling = new Zergling();
                zergling.run(zealot);
                zealot.claw(zergling);
                zergling.attack(zealot);
                zealot.claw(zergling);
                assert.equal(zealot.alive(), true);
            });
        });`,
        after: `describe('can do battle eight', () => {
            it('the vile zerg zergling will battle the epic protos zealot', () => {
                const zealot = new Zealot();
                const zergling = new Zergling();
                zergling.run(zealot);
                zealot.claw(zergling);
                zergling.attack(zealot);
                zealot.claw(zergling);
                assert.equal(zealot.alive(), true);
            });
        });`,
    },
];
