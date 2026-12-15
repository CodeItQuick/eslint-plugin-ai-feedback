import { runRule, afterCase, beforeCase } from './support/rule-tester.js';

/**
 * Computed expected values from real test files, each with a fix.
 * The rule reports each `before` with `errors`, in order, and does not report the `after`.
 */
const cases = [
    {
        source: 'JavascriptKata/test/folder_1/test_kata_11.spec.ts:38',
        errors: ['computed'],
        before: `[
            { state: "NV", multiplier: 1.08 },
            { state: "UT", multiplier: 1.0685 },
        ].forEach(({ state, multiplier }) =>
            it(\`given 1 item and a \${state} state code can accept an input of how many items, cost per item, state code, \` +
            'and calculate total value', function () {
            const commands = [
                "1",
                "5",
                state
            ]

            const totalCost = input(commands);

            assert.equal(totalCost, 5 * multiplier)
        }));`,
        after: `[
            { state: "NV", total: 5.4 },
            { state: "UT", total: 5.3425 },
        ].forEach(({ state, total }) =>
            it(\`given 1 item and a \${state} state code can accept an input of how many items, cost per item, state code, \` +
            'and calculate total value', function () {
            const commands = [
                "1",
                "5",
                state
            ]

            const totalCost = input(commands);

            assert.equal(totalCost, total)
        }));`,
    },
    {
        source: 'JavascriptKata/test/folder_1/test_kata_11.spec.ts:57',
        errors: ['computed'],
        before: `[
            { amount: "5000", discount: 0.05 },
            { amount: "50000", discount: 0.15 },
        ].forEach(({ amount, discount}) =>
            it(\`given \${amount} of items can accept an input of how many items, cost per item, state code, and calculate total value\`,
                function () {
            const commands = [
                "1",
                amount,
                "NV"
            ]

            const totalCost = input(commands);

            assert.equal(totalCost, +amount * (1 - discount) * (1.08))
        }));`,
        after: `[
            { amount: "5000", total: 5130 },
            { amount: "50000", total: 45900 },
        ].forEach(({ amount, total }) =>
            it(\`given \${amount} of items can accept an input of how many items, cost per item, state code, and calculate total value\`,
                function () {
            const commands = [
                "1",
                amount,
                "NV"
            ]

            const totalCost = input(commands);

            assert.equal(totalCost, total)
        }));`,
    },
    {
        // The same file asserts the literal two tests later: thresholdFor(400) is 2400.
        source: 'trivia-dota-2/domain/tests/branch-rating.test.ts:22',
        errors: ['computed'],
        before: `it('asks six top-tier questions worth of correct work', () => {
            expect(thresholdFor(400)).toBe(400 * THRESHOLD_TOP_TIER_QUESTIONS);
        });`,
        after: `it('asks six top-tier questions worth of correct work', () => {
            expect(thresholdFor(400)).toBe(2400);
        });`,
    },
    {
        source: 'trivia-dota-2/domain/tests/branch-rating.test.ts:81',
        errors: ['computed'],
        before: `it('stays at the top rung once the threshold is passed', () => {
            expect(after(THRESHOLD * 3)).toEqual({
                level: TOP_LEVEL, label: 'Staff', progress: THRESHOLD * 3, threshold: THRESHOLD
            });
        });`,
        after: `it('stays at the top rung once the threshold is passed', () => {
            expect(after(7200)).toEqual({
                level: TOP_LEVEL, label: 'Staff', progress: 7200, threshold: THRESHOLD
            });
        });`,
    },
    {
        // FIRST_JUNIOR_DEV.mmr is 50, in domain/src/dev-questions/junior-developer.ts.
        source: 'trivia-dota-2/server/tests/app.test.js:151',
        errors: ['computed'],
        before: `it('returns the MMR less half the question\\'s worth after a wrong answer', async () => {
            await app.inject({ method: 'GET', url: \`/api/ask-question?session_id=\${fixedSessionId}\` });

            const response =await app.inject({ method: 'GET', url: \`/api/answer-question?session_id=\${fixedSessionId}&answer_idx=1\` });
            // player.ts:34 deducts half the question's mmr from the starting 2000.
            expect(JSON.parse(response.body).currentPlayerMMR).toBe(2000 - FIRST_JUNIOR_DEV.mmr / 2);
        });`,
        after: `it('returns the MMR less half the question\\'s worth after a wrong answer', async () => {
            await app.inject({ method: 'GET', url: \`/api/ask-question?session_id=\${fixedSessionId}\` });

            const response =await app.inject({ method: 'GET', url: \`/api/answer-question?session_id=\${fixedSessionId}&answer_idx=1\` });
            // player.ts:34 deducts half the question's mmr (50) from the starting 2000.
            expect(JSON.parse(response.body).currentPlayerMMR).toBe(1975);
        });`,
    },
    {
        source: 'https://github.com/adannogueira/e-commerce-tdd/blob/c4fe2d865dc065f81a879735804876619a1e261e/backend/checkout/test/domain/Item.test.ts#L14',
        errors: ['computed'],
        before: `it('Should get items total value', () => {
            // Arrange
            const idProduct = 1;
            const price = 100;
            const quantity = 2;

            // Act
            const item = new Item(idProduct, price, quantity);

            // Assert
            expect(item.getTotal()).toEqual(price * quantity);
        });`,
        after: `it('Should get items total value', () => {
            // Arrange
            const idProduct = 1;
            const price = 100;
            const quantity = 2;

            // Act
            const item = new Item(idProduct, price, quantity);

            // Assert
            expect(item.getTotal()).toEqual(200);
        });`,
    },
    {
        source: 'https://github.com/ep-infosec/31_uber_uber-pay-reference-app/blob/9a4d2ccf4cb44d97da4d45afa17f984b281b1bb9/src/merchant/services/__tests__/simpleIdGenerator.test.js#L8',
        errors: ['computed'],
        before: `const amount = 8
        const generator = new SimpleIdGenerator(amount);

        test('Creates a random ID', () => {
            let id = generator.generateId();
            expect(id.length).toBe(amount * 2);
            expect(id.includes('g')).toBe(false);
        })`,
        after: `const amount = 8
        const generator = new SimpleIdGenerator(amount);

        test('Creates a random ID', () => {
            let id = generator.generateId();
            expect(id.length).toBe(16);
            expect(id.includes('g')).toBe(false);
        })`,
    },
    {
        // PRICE is 1000n and DEPOSIT is 20_000n, at the top of the file.
        source: 'https://github.com/nirholas/three.ws/blob/6f6a23859695a240fa5860ccd8d6b6d0348d5437/tests/x402-batch-settlement.test.js#L358',
        errors: ['computed', 'computed'],
        before: `it('refunds the unspent remainder of the deposit on a cooperative close', async () => {
            const settled = await b.scheme.refund(url, { fetch: fetchFor(endpoint) });
            expect(settled.success).toBe(true);
            const [row] = await channelRow(b.signer.address);
            const ledger = facilitator.channels.get(row.channel_id);
            expect(ledger.settled).toBe(PRICE * 3n);
            expect(ledger.refunded).toBe(DEPOSIT - PRICE * 3n);
        });`,
        after: `it('refunds the unspent remainder of the deposit on a cooperative close', async () => {
            const settled = await b.scheme.refund(url, { fetch: fetchFor(endpoint) });
            expect(settled.success).toBe(true);
            const [row] = await channelRow(b.signer.address);
            const ledger = facilitator.channels.get(row.channel_id);
            expect(ledger.settled).toBe(3000n);
            expect(ledger.refunded).toBe(17_000n);
        });`,
    },
    {
        // Type assertion stripped. The fix also replaces the random price, which no literal can match.
        source: 'https://github.com/allensarmiento/customer-to-customer/blob/aa9aa9714cf4b82a0626b951c96890a88269a35e/payments/src/routes/__test__/new.test.ts#L103',
        errors: ['computed'],
        before: `it('returns a 201 with valid inputs', async () => {
            const price = Math.floor(Math.random() * 100000);

            const order = Order.build({
                id: generateId(),
                userId: generateId(),
                version: 0,
                price,
                status: OrderStatus.Created,
            });

            const chargeOptions = stripe.charges.create.mock.calls[0][0];
            expect(chargeOptions.amount).toEqual(price * 100);
        });`,
        after: `it('returns a 201 with valid inputs', async () => {
            const price = 20;

            const order = Order.build({
                id: generateId(),
                userId: generateId(),
                version: 0,
                price,
                status: OrderStatus.Created,
            });

            const chargeOptions = stripe.charges.create.mock.calls[0][0];
            expect(chargeOptions.amount).toEqual(2000);
        });`,
    },
    {
        source: 'https://github.com/throneteki/throneteki/blob/162d24f72923c23b1907bd090ba19a8a20621a07/test/server/cards/26.2-WoW/QueenOfMeereen.spec.js#L44',
        errors: ['computed', 'computed'],
        before: `for (const amount of [1, 2]) {
            it(\`discards \${amount} cards to reduce only the next marshaled card by twice that number\`, function () {
                this.player1.clickCard(this.rangingParty);
                expect(this.rangingParty.location).toBe('play area');
                expect(this.player1Object.gold).toBe(amount * 2);
                this.player1.clickCard(this.houseMaester);
                expect(this.houseMaester.location).toBe('play area');
                expect(this.player1Object.gold).toBe(amount * 2 - 2);
            });
        }`,
        after: `for (const { amount, goldAfterRanging, goldAfterMaester } of [
            { amount: 1, goldAfterRanging: 2, goldAfterMaester: 0 },
            { amount: 2, goldAfterRanging: 4, goldAfterMaester: 2 },
        ]) {
            it(\`discards \${amount} cards to reduce only the next marshaled card by twice that number\`, function () {
                this.player1.clickCard(this.rangingParty);
                expect(this.rangingParty.location).toBe('play area');
                expect(this.player1Object.gold).toBe(goldAfterRanging);
                this.player1.clickCard(this.houseMaester);
                expect(this.houseMaester.location).toBe('play area');
                expect(this.player1Object.gold).toBe(goldAfterMaester);
            });
        }`,
    },
];

const valid = [
    ...cases.map(afterCase),
    'it("x", () => { expect(total(2)).toBe(2.16); });',
    'it("x", () => { expect(a).toBe(-1); });',
    'it("x", () => { expect(a).toBe("id-" + id); });',
    'it("x", () => { expect(a).toBe(LIMIT); });',
    'it("x", async () => { const first = await sit(10); const second = await sit(10); expect(second.left).toBe(first.left - 10); });',
];

const invalid = [
    ...cases.map(beforeCase),
    { code: 'it("x", () => { const amount = price(); expect(total(amount)).toBe(amount * 1.08); });', errors: 1 },
    { code: 'it("x", () => { expect(total(amount)).toBe(amount * 1.08); });', errors: [{ messageId: 'computed', data: { expression: 'amount * 1.08' } }] },
];

runRule('writing-tests/no-computed-expected-value', { valid, invalid });
