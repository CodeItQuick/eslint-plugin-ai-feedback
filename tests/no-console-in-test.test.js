import tsParser from '@typescript-eslint/parser';
import { runRule } from './support/rule-tester.js';

/**
 * Console output in real test bodies, each with a fix. Where the history holds the fix, `after` is that fix.
 * The rule gives the `errors` message IDs for each `before`, and none for the `after`.
 */
const cases = [
    {
        source: 'trivia-dota-2@83fbef27^:e2e/accessibility.spec.ts:106',
        errors: ['logged', 'logged'],
        before: `test('landmark, skip link and nav semantics', async ({ page }) => {
    await page.goto('/?track=backend-developer');
    const probe = await page.evaluate(() => ({
        mains: document.querySelectorAll('main').length,
        navIsButton: document.querySelector('nav [aria-current], nav button')?.tagName,
        navLinks: document.querySelectorAll('nav a').length,
    }));
    console.log('PROBE ' + JSON.stringify(probe));
    expect(probe).toMatchObject({ mains: 1, navIsButton: 'BUTTON', navLinks: 0 });

    await page.keyboard.press('Tab');
    const first = await page.evaluate(() => document.activeElement?.textContent?.trim());
    console.log('FIRST_TAB ' + JSON.stringify(first));
    expect(first).toBe('Skip to content');
});`,
        after: `test('landmark, skip link and nav semantics', async ({ page }) => {
    await page.goto('/?track=backend-developer');
    const landmarks = () => page.evaluate(() => ({
        mains: document.querySelectorAll('main').length,
        navIsButton: document.querySelector('nav [aria-current], nav button')?.tagName,
        navLinks: document.querySelectorAll('nav a').length,
    }));
    await expect.poll(landmarks).toEqual({ mains: 1, navIsButton: 'BUTTON', navLinks: 0 });

    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
});`,
    },
    {
        source: 'trivia-dota-2@83fbef27^:e2e/accessibility.spec.ts:132',
        errors: ['logged'],
        languageOptions: { parser: tsParser },
        before: String.raw`test('the answer options carry a 3:1 boundary', async ({ page }) => {
    const option = firstOption(page);
    await expect(option).toBeVisible();
    const c = await option.evaluate(b => ({
        border: getComputedStyle(b).borderColor,
        page: getComputedStyle(document.body).backgroundColor,
    }));
    const n = (s: string) => s.match(/\d+/g)!.slice(0, 3).map(Number);
    const lum = (t: number[]) => { const f = (v: number) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
        return 0.2126 * f(t[0]!) + 0.7152 * f(t[1]!) + 0.0722 * f(t[2]!); };
    const [a, b] = [lum(n(c.border)), lum(n(c.page))];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    console.log('BORDER_RATIO ' + ratio.toFixed(2));
    expect(ratio).toBeGreaterThanOrEqual(3);
});`,
        after: `test('the answer options carry a 3:1 boundary', async ({ page }) => {
    const option = firstOption(page);
    await expect(option).toBeVisible();
    const borderRatio = async () => {
        const colors = await option.evaluate(b => ({
            border: getComputedStyle(b).borderColor,
            page: getComputedStyle(document.body).backgroundColor,
        }));
        return contrastRatio(colors.border, colors.page);
    };
    await expect.poll(borderRatio).toBeGreaterThanOrEqual(3);
});`,
    },
    {
        source: 'trivia-dota-2@83fbef27^:e2e/accessibility.spec.ts:143',
        errors: ['logged'],
        languageOptions: { parser: tsParser },
        before: `test('the modal heading does not outrank the page h1', async ({ page }) => {
    await startBranch(page, branchId);
    await playToGameOver(page, quiz);
    const h1 = await page.locator('h1').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    await page.getByRole('button', { name: 'Review your answers' }).click();
    await page.waitForTimeout(400);
    const h2 = await page.locator('#question-history-modal h2').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    console.log(\`HEADINGS h1=\${h1} h2=\${h2}\`);
    expect(h2).toBeLessThan(h1);
});`,
        after: `test('the modal heading does not outrank the page h1', async ({ page }) => {
    await startBranch(page, branchId);
    await playToGameOver(page, quiz);
    const fontSizeOf = (selector: string) =>
        page.locator(selector).evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    const h1 = await fontSizeOf('h1');
    await page.getByRole('button', { name: 'Review your answers' }).click();

    await expect.poll(() => fontSizeOf('#question-history-modal h2')).toBeLessThan(h1);
});`,
    },
    {
        source: 'trivia-dota-2@7543cd2f^:e2e/motion.spec.ts:59',
        errors: ['logged', 'logged'],
        before: `test('the answer options scale on press, and not under reduced motion', async ({ page }) => {
    await startBranch(page, branchId);
    const option = firstOption(page);
    const rule = await option.evaluate(el => {
        const props = getComputedStyle(el).transitionProperty;
        return { props, scale: getComputedStyle(el).scale };
    });
    console.log('PRESS ' + JSON.stringify(rule));
    expect(rule.props).toContain('scale');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const reduced = await page.evaluate(() =>
        [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch { return []; } })
            .some(r => r.cssText.includes('motion-safe') && r.cssText.includes('scale')));
    console.log('MOTION_SAFE_GATED ' + reduced);
});`,
        after: `test('the answer options scale on press, and not under reduced motion', async ({ page }) => {
    await startBranch(page, branchId);
    const option = firstOption(page);
    // ButtonGroup.vue gives each option motion-safe:active:scale-[0.97].
    const scaleOfOption = () => option.evaluate(el => getComputedStyle(el).scale);

    // Release off the option, so the press does not answer the question.
    await option.hover();
    await page.mouse.down();
    await expect.poll(scaleOfOption).toBe('0.97');
    await page.mouse.move(0, 0);
    await page.mouse.up();

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await option.hover();
    await page.mouse.down();
    await expect.poll(scaleOfOption).toBe('none');
});`,
    },
    {
        source: 'trivia-dota-2@cede45e5^:e2e/motion.spec.ts:41',
        errors: ['logged'],
        before: `test('the enter and leave durations stay inside the budget', async ({ page }) => {
    await startBranch(page, branchId);
    const rules = await page.evaluate(() =>
        [...document.styleSheets]
            .flatMap(sheet => { try { return [...sheet.cssRules]; } catch { return []; } })
            .map(rule => rule.cssText)
            .filter(text => text.includes('question-enter-active') || text.includes('question-leave-active')));

    console.log('RULES ' + JSON.stringify(rules));
    const enter = rules.find(r => r.includes('question-enter-active') && r.includes('opacity'));
    const leave = rules.find(r => r.includes('question-leave-active') && r.includes('opacity'));
    expect(enter).toContain('160ms');
    expect(leave).toContain('80ms');
});`,
        after: `test('the enter and leave durations stay inside the budget', async ({ page }) => {
    await startBranch(page, branchId);
    const opacityRule = async (selector) =>
        (await authoredRules(page, selector)).find(rule => rule.includes('opacity'));
    const enter = await opacityRule('question-enter-active');
    const leave = await opacityRule('question-leave-active');

    expect(enter).toContain('160ms');
    expect(leave).toContain('80ms');
});`,
    },
    {
        source: 'PokerHandRangeRubyReact@a193c5be^:backend/frontend/test/MainPage/EngineClasses/RangeObjectCollection.spec.js:54',
        errors: ['logged'],
        before: `test('given a RangeObject can provide filtered range for the Flop', (Street = 'Flop') => {
    console.log(Street);
    const rangeObjectCollection = new RangeObjectCollection(data);
    expect(rangeObjectCollection.displayPreviousRange({ Street, isIP: true }).length).toBe(4);
    expect(rangeObjectCollection.displayPreviousRange({ Street, isIP: false }).length).toBe(4);
});`,
        after: `test('given a RangeObject can provide filtered range for the Flop', (Street = 'Flop') => {
    const rangeObjectCollection = new RangeObjectCollection(data);
    expect(rangeObjectCollection.displayPreviousRange({ Street, isIP: true }).length).toBe(4);
    expect(rangeObjectCollection.displayPreviousRange({ Street, isIP: false }).length).toBe(4);
});`,
    },
    {
        source: 'PokerHandRangeRubyReact@21904baf^:frontend/test/MainPage/reducer.spec.js:64',
        errors: ['logged'],
        before: `test("The reducer when action SET_IS_IP should return the new state", () => {
    let newState = JSON.parse(JSON.stringify(initialState));

    console.log(newState); //?

    newState = {
      ...initialState,
      mode: {
        street: initialState.mode.street,
        streetAction: initialState.mode.streetAction,
      },
    };
    expect(reducer(undefined, action)).toEqual(newState);
});`,
        after: `test("The reducer when action SET_IS_IP should return the new state", () => {
    let newState = JSON.parse(JSON.stringify(initialState));

    newState = {
      ...initialState,
      mode: {
        street: initialState.mode.street,
        streetAction: initialState.mode.streetAction,
      },
    };
    expect(reducer(undefined, action)).toEqual(newState);
});`,
    },
    {
        source: 'PokerHandRangeRubyReact@c32550f6^:backend/frontend/test/MainPage/UserFunctionality/index.spec.js:28',
        errors: ['logged', 'logged'],
        before: `describe("FolderGroup Component in MainPage Container", () => {
  test.each([0])(
    "When clicking folder 1, 2, or 3 active class is selected",
    (folderNumbers) => {
      let enzymeWrapper = mount(setup());

      const buttons = enzymeWrapper.find("a");
      const folderTwo = buttons.at(folderNumbers);

      console.log(folderTwo); //?
      folderTwo.simulate("click");
      console.log(folderTwo.html()); //?

      expect(folderTwo.render().hasClass("active item")).toBe(true);
    }
  );
});`,
        after: `describe("FolderGroup Component in MainPage Container", () => {
  test("When clicking folder 1, 2, or 3 active class is selected", () => {
    let enzymeWrapper = mount(setup());

    const buttons = enzymeWrapper.find("a");
    const folderTwo = buttons.get(1).props.onClick();

    expect(folderTwo.render().hasClass("active item")).toBe(true);
  });
});`,
    },
    {
        source: 'PokerHandRangeRubyReact@8cfc0470:backend/frontend/test/MainPage/index.spec.js:33',
        errors: ['logged'],
        before: `describe("MainPage Container", () => {
  test("renders an element on the page", () => {
    const { enzymeWrapper } = setup();
    console.log(enzymeWrapper);

    expect(enzymeWrapper.length).toBe(1);
  });
});`,
        after: `describe("MainPage Container", () => {
  test("renders an element on the page", () => {
    const { enzymeWrapper } = setup();

    expect(enzymeWrapper.length).toBe(1);
  });
});`,
    },
    {
        source: 'PokerHandRangeRubyReact@6792e07a:frontend/test/MainPage/Board/index.spec.js:188',
        errors: ['logged'],
        before: `test("CalcEquities renders the correct object", () => {
    let PreflopRanges = JSON.parse(JSON.stringify(initialState.ranges));
    PreflopRanges = PreflopRanges.filter(({ Street }) => Street == "Preflop");

    const testHand = new CardHandSuit("A", "A");

    PreflopRanges[0].hands = [testHand];

    const cards = generateCardGrid(PreflopRanges, true);
    console.log(cards); //?
    const board = ["Td", "9d", "5c"];
    const street = "Flop";

    expect(calcEquities(cards, board, PreflopRanges, street)).toStrictEqual({
      AA: { colorCards: "#8bddbe", equity: "0.34" },
    });
});`,
        after: `test("CalcEquities renders the correct object", () => {
    let PreflopRanges = JSON.parse(JSON.stringify(initialState.ranges));
    PreflopRanges = PreflopRanges.filter(({ Street }) => Street == "Preflop");

    const testHand = new CardHandSuit("A", "A");

    PreflopRanges[0].hands = [testHand];

    const cards = generateCardGrid(PreflopRanges, true);
    const board = ["Td", "9d", "5c"];
    const street = "Flop";

    expect(calcEquities(cards, board, PreflopRanges, street)).toStrictEqual({
      AA: { colorCards: "#8bddbe", equity: "0.34" },
    });
});`,
    },
];

runRule('writing-tests/no-console-in-test', {
    valid: [
        'function debug() { console.log(1); }',
        'it("x", () => { console.error(e); });',
        ...cases.map(({ source, after, languageOptions }) => ({ name: `after: ${source}`, code: after, ...(languageOptions && { languageOptions }) })),
    ],
    invalid: [
        { code: 'it("x", () => { console.log(result); });', errors: 1 },
        ...cases.map(({ source, errors, before, languageOptions }) => ({
            name: `before: ${source}`,
            code: before,
            errors: errors.map(messageId => ({ messageId })),
            ...(languageOptions && { languageOptions }),
        })),
    ],
});
