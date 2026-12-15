/**
 * Focused tests from public repositories. Each `source` is a file that holds the `.only`. Where a later commit removed it,
 * `after` is that commit's version. Otherwise `after` removes the `.only` by hand. Type annotations are stripped.
 */
export const cases = [
    {
        source: 'https://github.com/xtermjs/xterm.js/blob/378982a3ff7044ac4c0a91355e4d1390f5a4a8f6/addons/xterm-addon-search/src/SearchAddon.api.ts#L17',
        errors: ['focused'],
        before: `describe.only('Search Tests', function () {
            this.timeout(200000);

            before(async function () {
            });
        });`,
        after: `describe('Search Tests', function () {
            this.timeout(200000);

            before(async function () {
            });
        });`,
    },
    {
        source: 'https://github.com/TryGhost/Ghost/blob/dc36012d11bef73675db088ac0dcc28a7479b6aa/core/test/unit/data/importer/importers/data/posts_spec.js#L5',
        errors: ['focused'],
        before: `describe.only('PostsImporter', function () {
            describe('#beforeImport', function () {
                it('converts post.page to post.type', function () {
                // Abridged: the real test also imports a post and a page by type.
                const fakePosts = [{
                    slug: 'page-false',
                    page: false
                }, {
                    slug: 'page-true',
                    page: true
                }];
                const importer = new PostsImporter({posts: fakePosts});
                importer.beforeImport();
                const pageFalse = find(importer.dataToImport, {slug: 'page-false'});
                should.not.exist(pageFalse.page, 'pageFalse.page should not exist');
                pageFalse.type.should.equal('post');
                const pageTrue = find(importer.dataToImport, {slug: 'page-true'});
                should.not.exist(pageTrue.page, 'pageTrue.page should not exist');
                pageTrue.type.should.equal('page');
            });
            });
        });`,
        after: `describe('PostsImporter', function () {
            describe('#beforeImport', function () {
                it('converts post.page to post.type', function () {
                // Abridged: the real test also imports a post and a page by type.
                const fakePosts = [{
                    slug: 'page-false',
                    page: false
                }, {
                    slug: 'page-true',
                    page: true
                }];
                const importer = new PostsImporter({posts: fakePosts});
                importer.beforeImport();
                const pageFalse = find(importer.dataToImport, {slug: 'page-false'});
                should.not.exist(pageFalse.page, 'pageFalse.page should not exist');
                pageFalse.type.should.equal('post');
                const pageTrue = find(importer.dataToImport, {slug: 'page-true'});
                should.not.exist(pageTrue.page, 'pageTrue.page should not exist');
                pageTrue.type.should.equal('page');
            });
            });
        });`,
    },
    {
        source: 'https://github.com/typeorm/typeorm/blob/067dc1138a6dca1cd7a4bb27158522148b0ac63d/test/github-issues/3654/issue-3654.ts#L9',
        errors: ['focused'],
        before: `describe.only("github issues > #3654 Should be able compare buffer type", () => {
            let connections;
        });`,
        after: `describe("github issues > #3654 Should be able compare buffer type", () => {
            let connections;
        });`,
    },
    {
        source: 'https://github.com/cuttle-cards/cuttle/blob/17c811dd0fd37b68150df3fde88b8ff4d4490711/tests/e2e/specs/in-game/one-offs/9_nines.spec.js#L276',
        errors: ['focused'],
        before: `describe('Playing NINES', () => {
            it.only('Plays a 9 on a point card that has been triple jacked', () => {
                cy.loadGameFixture(0, {
                    p0Hand: [ Card.ACE_OF_SPADES, Card.NINE_OF_CLUBS, Card.JACK_OF_SPADES ],
                    p0Points: [ Card.TEN_OF_SPADES ],
                    p0FaceCards: [],
                    p1Hand: [ Card.JACK_OF_CLUBS, Card.JACK_OF_DIAMONDS, Card.NINE_OF_HEARTS ],
                    p1Points: [],
                    p1FaceCards: [],
                });
                // Player plays Ace of Spades
                cy.get('[data-player-hand-card=1-3]').click();
                cy.get('[data-move-choice=points]').click();
                // Opponent plays jack
                cy.playJackOpponent(Card.JACK_OF_CLUBS, Card.ACE_OF_SPADES);
                // player plays jack
                cy.get('[data-player-hand-card=11-3]').click();
                cy.get('[data-move-choice=jack]').click();
                cy.get('#player-hand-targeting').should('be.visible');
            });
        });`,
        after: `describe('Playing NINES', () => {
            it('Plays a 9 on a point card that has been triple jacked', () => {
                cy.loadGameFixture(0, {
                    p0Hand: [ Card.ACE_OF_SPADES, Card.NINE_OF_CLUBS, Card.JACK_OF_SPADES ],
                    p0Points: [ Card.TEN_OF_SPADES ],
                    p0FaceCards: [],
                    p1Hand: [ Card.JACK_OF_CLUBS, Card.JACK_OF_DIAMONDS, Card.NINE_OF_HEARTS ],
                    p1Points: [],
                    p1FaceCards: [],
                });
                // Player plays Ace of Spades
                cy.get('[data-player-hand-card=1-3]').click();
                cy.get('[data-move-choice=points]').click();
                // Opponent plays jack
                cy.playJackOpponent(Card.JACK_OF_CLUBS, Card.ACE_OF_SPADES);
                // player plays jack
                cy.get('[data-player-hand-card=11-3]').click();
                cy.get('[data-move-choice=jack]').click();
                cy.get('#player-hand-targeting').should('be.visible');
            });
        });`,
    },
    {
        // The real commit deleted this playground file. The after removes only the .only.
        source: 'https://github.com/cuttle-cards/cuttle/blob/17c811dd0fd37b68150df3fde88b8ff4d4490711/tests/e2e/playground/specs/setupGameAsP0Flake.spec.js#L10',
        errors: ['focused'],
        before: `const attempts = 400;
        for (let attempt = 1; attempt <= attempts; attempt += 1) {
            describe(\`Untargeted One-Offs (\${attempt}/\${attempts})\`, () => {
                beforeEach(() => {
                    cy.setupGameAsP0();
                });

                it.only('playground noop', () => {
                    cy.get('[data-playground]').should('have.length', 0);
                });
            });
        }`,
        after: `const attempts = 400;
        for (let attempt = 1; attempt <= attempts; attempt += 1) {
            describe(\`Untargeted One-Offs (\${attempt}/\${attempts})\`, () => {
                beforeEach(() => {
                    cy.setupGameAsP0();
                });

                it('playground noop', () => {
                    cy.get('[data-playground]').should('have.length', 0);
                });
            });
        }`,
    },
    {
        source: 'https://github.com/folio-org/stripes-smart-components/blob/fee9ec83ae0529840b0765d9890e9faeb0faf493/lib/CustomFields/components/CustomFieldsForm/components/DeleteModal/tests/DeleteModal-test.js#L16',
        errors: ['focused'],
        before: `describe.only('DeleteModal', () => {
            setupApplication();

            const deleteModal = new DeleteModalInteractor();
        });`,
        after: `describe('DeleteModal', () => {
            setupApplication();

            const deleteModal = new DeleteModalInteractor();
        });`,
    },
    {
        source: 'https://github.com/linode/manager/blob/a0dbe9d7022844f876785b6979dbfb7620d1d238/packages/manager/cypress/e2e/core/placementGroups/placement-groups-navigation.spec.ts#L30',
        errors: ['focused'],
        before: `describe('Placement Groups navigation', () => {
            /*
             * - Confirm navigation patterns to the create drawer
             */
            it.only('can navigate to a placement group details page', () => {
                cy.visitWithLogin('/placement-groups');

                ui.button
                  .findByTitle('Create Placement Group')
                  .should('be.visible')
                  .click();
                cy.url().should('endWith', '/placement-groups/create');

                ui.drawer
                  .findByTitle('Create Placement Group')
                  .should('be.visible')
                  .within(() => {
                    ui.button
                      .findByAttribute('aria-label', 'Close drawer')
                      .should('be.visible')
                      .click();
                  });

                cy.url().should('endWith', '/placement-groups');
            });
        });`,
        after: `describe('Placement Groups navigation', () => {
            /*
             * - Confirm navigation patterns to the create drawer
             */
            it('can navigate to a placement group details page', () => {
                cy.visitWithLogin('/placement-groups');

                ui.button
                  .findByTitle('Create Placement Group')
                  .should('be.visible')
                  .click();
                cy.url().should('endWith', '/placement-groups/create');

                ui.drawer
                  .findByTitle('Create Placement Group')
                  .should('be.visible')
                  .within(() => {
                    ui.button
                      .findByAttribute('aria-label', 'Close drawer')
                      .should('be.visible')
                      .click();
                  });

                cy.url().should('endWith', '/placement-groups');
            });
        });`,
    },
    {
        source: 'https://github.com/luxass/vitest-testdirs/blob/ccf726dc8f54a539a03f3b4979352b743b54b652/test/file-system-symlinks.test.ts#L33',
        errors: ['focused'],
        before: `describe("fromFileSystem", () => {
            it.only("should handle symbolic links using testdir", async () => {
                const files = await fromFileSystem("./test/fixtures/symlinks");

                console.log(files);

                const path = await testdir(files);

                const rootReadme = await readFile("./README.md", "utf8");
                const testdirReadme = await readFile(\`\${path}/nested/double-nested/double-double-nested/README.md\`, "utf8");

                expect(rootReadme).toStrictEqual(testdirReadme);
            });
        });`,
        after: `describe("fromFileSystem", () => {
            it("should handle symbolic links using testdir", async () => {
                const files = await fromFileSystem("./test/fixtures/symlinks");

                const path = await testdir(files);

                const rootReadme = await readFile("./README.md", "utf8");
                const testdirReadme = await readFile(\`\${path}/nested/double-nested/double-double-nested/README.md\`, "utf8");

                expect(rootReadme).toStrictEqual(testdirReadme);
            });
        });`,
    },
    {
        source: 'https://github.com/stores-com/bloodhound/blob/6597b71d81b3f27dd9079a05900a7a3e1f16f796/test/carriers/usps.js#L5',
        errors: ['focused', 'focused'],
        before: `describe.only('usps.isTrackingNumberValid', function() {
            const usps = new USPS();
        });

        describe.only('USPS', function () {
            this.timeout(10000);
        });`,
        after: `describe('usps.isTrackingNumberValid', function() {
            const usps = new USPS();
        });

        describe('USPS', function () {
            this.timeout(10000);
        });`,
    },
    {
        // MIT. Type annotations are stripped. The after also names the exact boolean, which no-weak-assertion asks for.
        source: 'https://github.com/island-is/island.is/blob/26feadc565a3b206d66024e6cb5abc8281512a0e/libs/api/domains/assets/src/models/propertyDetail.model.spec.ts#L18',
        errors: ['focused'],
        before: `describe.only('PropertyDetail model', () => {
    it('Owner should be allowed to acces data', async () => {
      const property = {
        nationalId: '1234',
        ...MOCK_PROPERTY,
      }
      const context = { source: property }
      expect(isPropertyOwner(context)).toBeTruthy()
    })
  })`,
        after: `describe('PropertyDetail model', () => {
    it('Owner should be allowed to acces data', async () => {
      const property = {
        nationalId: '1234',
        ...MOCK_PROPERTY,
      }
      const context = { source: property }
      expect(isPropertyOwner(context)).toBe(true)
    })
  })`,
    },
];
