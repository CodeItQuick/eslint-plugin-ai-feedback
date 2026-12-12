import parser from '@typescript-eslint/parser';
import { runRule } from './support/rule-tester.js';

const bodyOfLines = lines => `it("x", () => {\n${'  expect(1).toBe(1);\n'.repeat(lines)}});`;

const jsx = { parserOptions: { ecmaFeatures: { jsx: true } } };

/** JSX lines, kept out of template literals, whose braces read as a missed interpolation. */
const scenarioLoader = [
    '      <Provider store={store}>',
    '        <ScenarioLoader',
    '          onHide={() => null}',
    '          active={true}',
    '          onCloseModal={false}',
    '          token="Bearer dummy"',
    '        />',
    '      </Provider>',
].join('\n');

const scenarioLoaderOnOneLine = [
    '      <Provider store={store}>',
    '        <ScenarioLoader onHide={() => null} active={true} onCloseModal={false} token="Bearer dummy" />',
    '      </Provider>',
].join('\n');

/**
 * Test bodies over 30 lines, from real code. No source history holds a fix, so each `after`
 * moves the setup into a helper, and splits a test that checks two behaviors.
 */
const cases = [
    {
        source: 'PokerHandRangeRubyReact/backend/frontend/src/test/MainPage/InputForm/index.spec.js:7',
        errors: ['long'],
        before: `test("The assignPositions function returns the correct values for the flop", () => {
    const rangeRepoIP = JSON.parse(JSON.stringify(initialState.rangeRepoIP))
      .filter(({ Street }) => Street == "Flop")
      .map(
        ({ Street, BetType, hands }) => new RangeObject(Street, BetType, hands)
      );
    const rangeRepoIPDataObject = rangeRepoIP.map((rangeObject) =>
      rangeObject.getRangesObject()
    );

    const rangeRepoOOP = JSON.parse(JSON.stringify(initialState.rangeRepoOOP))
      .filter(({ Street }) => Street == "Flop")
      .map(
        ({ Street, BetType, hands }) => new RangeObject(Street, BetType, hands)
      );

    let selectedRanges = JSON.parse(JSON.stringify(initialState.ranges))
      .filter(({ Street }) => Street == "Flop")
      .map(
        ({ Street, BetType, hands }) => new RangeObject(Street, BetType, hands)
      );
    const selectedRangesDataObject = selectedRanges.map((rangeObject) =>
      rangeObject.getRangesObject()
    );

    const values = true;

    let [newRangeIP, newRangeOOP, newRanges] = assignPositions(
      rangeRepoIP,
      rangeRepoOOP,
      selectedRanges,
      values
    );

    expect(newRangeIP).to.deep.equal(rangeRepoIPDataObject);
    expect(newRangeOOP).to.deep.equal(selectedRangesDataObject);
    expect(newRanges).to.deep.equal(rangeRepoIPDataObject);
  });`,
        after: `const flopRanges = ranges => JSON.parse(JSON.stringify(ranges))
    .filter(({ Street }) => Street == "Flop")
    .map(({ Street, BetType, hands }) => new RangeObject(Street, BetType, hands));

  const dataObjects = ranges => ranges.map(rangeObject => rangeObject.getRangesObject());

  const assignFlop = () => {
    const rangeRepoIP = flopRanges(initialState.rangeRepoIP);
    const selectedRanges = flopRanges(initialState.ranges);
    const expected = { ip: dataObjects(rangeRepoIP), selected: dataObjects(selectedRanges) };
    const [newRangeIP, newRangeOOP, newRanges] = assignPositions(
      rangeRepoIP, flopRanges(initialState.rangeRepoOOP), selectedRanges, true
    );
    return { expected, newRangeIP, newRangeOOP, newRanges };
  };

  test("assignPositions gives the IP repo as the new IP range on the flop", () => {
    const { expected, newRangeIP } = assignFlop();
    expect(newRangeIP).to.deep.equal(expected.ip);
  });

  test("assignPositions gives the selected ranges as the new OOP range on the flop", () => {
    const { expected, newRangeOOP } = assignFlop();
    expect(newRangeOOP).to.deep.equal(expected.selected);
  });

  test("assignPositions gives the IP repo as the new selected ranges on the flop", () => {
    const { expected, newRanges } = assignFlop();
    expect(newRanges).to.deep.equal(expected.ip);
  });`,
    },
    {
        source: 'PokerHandRangeRubyReact/backend/frontend/src/test/MainPage/integration.spec.js:25',
        errors: ['long'],
        before: `test("The reducer when action GET_SCENARIO_SUCCESS should return the new state for the reducer", async () => {
    // nock('http://localhost:3000')
    // .post('/api/private/get-scenario')
    // .reply(200, httpResponseGetScenario)
    nock("https://www.poker-range-appalyzer.com")
      .post("/api/private/get-scenario")
      .reply(200, httpResponseGetScenario);
    let sagaTester = null;

    sagaTester = new SagaTester({ initialState, reducers: reducer });

    sagaTester.start(saga);

    const scenario = new Scenario({
      board: "AcTh4s",
      rangeRepoIP: initialState.rangeRepoIP,
      rangeRepoOOP: initialState.rangeRepoOOP,
      user: "Evan",
      ScenarioName: "it Scenario",
      OpenerPosition: "CO",
      DefenderPosition: "BU",
    });

    sagaTester.dispatch(initGetScenario({ scenario, token: "dummy" }));

    await sagaTester.waitFor(types.GET_SCENARIO_SUCCESS);

    const finalReducerValue = sagaTester.getState();

    // await sagaTester.waitFor(getScenarioSuccess());
    expect(finalReducerValue.rangeRepoIP[0].hands).to.deep.equal([
      "A7s",
      "A6s",
      "A5s",
      "A4s",
      "A3s",
      "A2s",
    ]);
    expect(finalReducerValue.ranges.length).to.equal(18);
  });`,
        after: `const loadScenario = async () => {
    nock("https://www.poker-range-appalyzer.com")
      .post("/api/private/get-scenario")
      .reply(200, httpResponseGetScenario);
    const sagaTester = new SagaTester({ initialState, reducers: reducer });
    sagaTester.start(saga);
    const scenario = new Scenario({
      board: "AcTh4s",
      rangeRepoIP: initialState.rangeRepoIP,
      rangeRepoOOP: initialState.rangeRepoOOP,
      user: "Evan",
      ScenarioName: "it Scenario",
      OpenerPosition: "CO",
      DefenderPosition: "BU",
    });
    sagaTester.dispatch(initGetScenario({ scenario, token: "dummy" }));
    await sagaTester.waitFor(types.GET_SCENARIO_SUCCESS);
    return sagaTester.getState();
  };

  test("GET_SCENARIO_SUCCESS puts the scenario's IP hands in the reducer", async () => {
    const finalReducerValue = await loadScenario();
    expect(finalReducerValue.rangeRepoIP[0].hands).to.deep.equal(["A7s", "A6s", "A5s", "A4s", "A3s", "A2s"]);
  });

  test("GET_SCENARIO_SUCCESS puts the scenario's 18 ranges in the reducer", async () => {
    const finalReducerValue = await loadScenario();
    expect(finalReducerValue.ranges.length).to.equal(18);
  });`,
    },
    {
        source: 'PokerHandRangeRubyReact/backend/frontend/src/test/MainPage/integration.spec.js:66',
        errors: ['long'],
        before: `test("The reducer when action GET_ALL_SCENARIO_SUCCESS should return the new state for the reducer", async () => {
    nock("http://localhost:3000")
      .post("/api/private/get-all-scenario")
      .reply(200, httpResponseGetAllScenario);
    nock("https://www.poker-range-appalyzer.com")
      .post("/api/private/get-all-scenario")
      .reply(200, httpResponseGetAllScenario);
    let sagaTester = null;

    sagaTester = new SagaTester({ initialState, reducers: reducer });

    sagaTester.start(saga);

    const scenario = new Scenario({
      board: "AcTh4s",
      rangeRepoIP: initialState.rangeRepoIP,
      rangeRepoOOP: initialState.rangeRepoOOP,
      user: "Evan",
      ScenarioName: "it Scenario",
      OpenerPosition: "CO",
      DefenderPosition: "BU",
    });

    sagaTester.dispatch(initGetAllScenario({ scenario }));

    await sagaTester.waitFor(types.GET_ALL_SCENARIO_SUCCESS);

    const finalReducerValue = sagaTester.getState();

    expect(finalReducerValue.scenarioBoards).to.deep.equal([
      ["AcAsAh", "fdsaasdfasdfasdfasdf", "BU", "MP"],
      ["Jh4h2s", "875fancyflop", "BU", "MP"],
      ["AcTs", "asdf1234", "SB", "MP"],
      ["Ac", "asfdsdfasdfasdf", "SB", "UTG"],
    ]);
  });`,
        after: `const testScenario = () => new Scenario({
    board: "AcTh4s",
    rangeRepoIP: initialState.rangeRepoIP,
    rangeRepoOOP: initialState.rangeRepoOOP,
    user: "Evan",
    ScenarioName: "it Scenario",
    OpenerPosition: "CO",
    DefenderPosition: "BU",
  });

  const startedSaga = () => {
    const sagaTester = new SagaTester({ initialState, reducers: reducer });
    sagaTester.start(saga);
    return sagaTester;
  };

  test("The reducer when action GET_ALL_SCENARIO_SUCCESS should return the new state for the reducer", async () => {
    nock("https://www.poker-range-appalyzer.com")
      .post("/api/private/get-all-scenario")
      .reply(200, httpResponseGetAllScenario);
    const sagaTester = startedSaga();

    sagaTester.dispatch(initGetAllScenario({ scenario: testScenario() }));
    await sagaTester.waitFor(types.GET_ALL_SCENARIO_SUCCESS);

    expect(sagaTester.getState().scenarioBoards).to.deep.equal([
      ["AcAsAh", "fdsaasdfasdfasdfasdf", "BU", "MP"],
      ["Jh4h2s", "875fancyflop", "BU", "MP"],
      ["AcTs", "asdf1234", "SB", "MP"],
      ["Ac", "asfdsdfasdfasdf", "SB", "UTG"],
    ]);
  });`,
    },
    {
        source: 'PokerHandRangeRubyReact/backend/frontend/src/test/MainPage/integration.spec.js:103',
        errors: ['long'],
        languageOptions: jsx,
        before: `test.skip("a token gets passed to the saga correctly", () => {
    nock("https://www.poker-range-appalyzer.com")
      .post("/api/private/get-scenario")
      .reply(200, httpResponseGetScenario);
    const newInitialState = initialState;

    //Setup the state to have a number of Boards to load
    newInitialState.scenarioBoards.push([
      "Ac4c4h",
      "875fancyflop",
      "UTG",
      "MP",
    ]);
    newInitialState.scenarioBoards.push([
      "Ac4c4h",
      "875fancyfUTGpped",
      "UTG",
      "MP",
    ]);
    newInitialState.scenarioBoards.push(["AcAsAh", "itFile", "UTG", "CO"]);

    //Create the ScenarioLoader with a state
    const store = configureStore(newInitialState, null);

    const navComponent = mount(
${scenarioLoader}
    );

    //Click on the button to load a new scenario
    const clickButtonReturnValues = navComponent
      .find(".load-button")
      .get(0)
      .props.onClick();

    //Token is expected to be called "dummy"
    const tokenExpectedValue = clickButtonReturnValues.data.token;
    expect(tokenExpectedValue).to.equal("Bearer dummy");
  });`,
        after: `const mountLoader = boards => {
    const store = configureStore({ ...initialState, scenarioBoards: [...initialState.scenarioBoards, ...boards] }, null);
    return mount(
${scenarioLoaderOnOneLine}
    );
  };

  test.skip("a token gets passed to the saga correctly", () => {
    nock("https://www.poker-range-appalyzer.com")
      .post("/api/private/get-scenario")
      .reply(200, httpResponseGetScenario);
    const navComponent = mountLoader([
      ["Ac4c4h", "875fancyflop", "UTG", "MP"],
      ["Ac4c4h", "875fancyfUTGpped", "UTG", "MP"],
      ["AcAsAh", "itFile", "UTG", "CO"],
    ]);

    const clickButtonReturnValues = navComponent.find(".load-button").get(0).props.onClick();

    expect(clickButtonReturnValues.data.token).to.equal("Bearer dummy");
  });`,
    },
    {
        source: 'TddSqlLite/typescript/tests/repl.test.ts:413',
        errors: ['long'],
        before: `it("CanCreateTableExitAndStillSelectTable", () => {
    const databaseTableFilename = "tablesCanRetrieveAfterClosed";
    const fullPath = path.join(os.homedir(), databaseTableFilename);
    fs.writeFileSync(fullPath + ".txt", "", "utf8");

    const writeLineWrapper = new FakeConsoleWriteLineWrapper();
    const table = Table.create(databaseTableFilename);
    const repl = new Repl(
      writeLineWrapper,
      new FakeConsoleInputWrapper([
        "CREATE TABLE RetrievableTable (id int, username varchar, email varchar)",
        ".exit",
      ]),
      table,
      new FakeDbFileHandler()
    );

    const writeLineWrapperRetrieval = new FakeConsoleWriteLineWrapper();
    const replRetrieve = new Repl(
      writeLineWrapperRetrieval,
      new FakeConsoleInputWrapper(["SELECT * FROM RetrievableTable", ".exit"]),
      table,
      new FakeDbFileHandler()
    );

    repl.start();
    replRetrieve.start();

    const messages = writeLineWrapperRetrieval.retrieveMessage();
    expect(messages).toContain(INTRO_TEXT);
    expect(messages).toEqual(
      expect.arrayContaining([
        INTRO_TEXT,
        "sqlite> ",
        "Empty Table",
        "Executed.",
        "sqlite> ",
      ])
    );
  });`,
        after: `const replOver = (table, writer, commands) =>
    new Repl(writer, new FakeConsoleInputWrapper([...commands, ".exit"]), table, new FakeDbFileHandler());

  it("CanCreateTableExitAndStillSelectTable", () => {
    const databaseTableFilename = "tablesCanRetrieveAfterClosed";
    const fullPath = path.join(os.homedir(), databaseTableFilename);
    fs.writeFileSync(fullPath + ".txt", "", "utf8");
    const table = Table.create(databaseTableFilename);
    const writeLineWrapperRetrieval = new FakeConsoleWriteLineWrapper();

    replOver(table, new FakeConsoleWriteLineWrapper(), [
      "CREATE TABLE RetrievableTable (id int, username varchar, email varchar)",
    ]).start();
    replOver(table, writeLineWrapperRetrieval, ["SELECT * FROM RetrievableTable"]).start();

    const messages = writeLineWrapperRetrieval.retrieveMessage();
    expect(messages).toEqual(
      expect.arrayContaining([INTRO_TEXT, "sqlite> ", "Empty Table", "Executed.", "sqlite> "])
    );
  });`,
    },
    {
        source: 'trivia-ai-characterization-tests/typescript/tests/game.test.ts:131',
        errors: ['long'],
        before: `it('when two player game after enough correct answers should end game', () => {
        const consoleWrapper = new ConsoleWrapper();
        const game = new Game(consoleWrapper);
        game.add("Chet")
        game.add("Pat")
        game.roll(7);
        game.wasCorrectlyAnswered();
        game.roll(7);
        game.wasCorrectlyAnswered();
        game.roll(7);
        game.wasCorrectlyAnswered();
        game.roll(7);
        game.wasCorrectlyAnswered();
        game.roll(7);
        game.wasCorrectlyAnswered();
        game.roll(7);
        game.wasCorrectlyAnswered();
        game.roll(7);
        game.wasCorrectlyAnswered();
        game.roll(7);
        game.wasCorrectlyAnswered();
        game.roll(7);
        game.wasCorrectlyAnswered();
        game.roll(7);
        game.wasCorrectlyAnswered();
        game.roll(7);
        game.wasCorrectlyAnswered();
        game.roll(7)

        const notAWinner = game.wasCorrectlyAnswered();

        expect(notAWinner).to.eq(false);
    });`,
        after: `const answerCorrectly = (game, turns) => {
        for (let turn = 0; turn < turns; turn++) {
            game.roll(7);
            game.wasCorrectlyAnswered();
        }
    };

    it('when two player game after enough correct answers should end game', () => {
        const consoleWrapper = new ConsoleWrapper();
        const game = new Game(consoleWrapper);
        game.add("Chet")
        game.add("Pat")
        answerCorrectly(game, 11);
        game.roll(7)

        const notAWinner = game.wasCorrectlyAnswered();

        expect(notAWinner).to.eq(false);
    });`,
    },
    {
        source: 'trivia/typescript/tests/game.test.ts:154',
        errors: ['long'],
        before: `it('when two player game after enough correct answers should end game', () => {
        const consoleWrapper = new ConsoleWrapper();
        const game = new Game(consoleWrapper);
        game.add("Chet")
        game.add("Pat")
        game.checkPenaltyBox(7);
        game.correctAnswer();
        game.rotatePlayer();
        game.checkPenaltyBox(7);
        game.correctAnswer();
        game.rotatePlayer();
        game.checkPenaltyBox(7);
        game.correctAnswer();
        game.rotatePlayer();
        game.checkPenaltyBox(7);
        game.correctAnswer();
        game.rotatePlayer();
        game.checkPenaltyBox(7);
        game.correctAnswer();
        game.rotatePlayer();
        game.checkPenaltyBox(7);
        game.correctAnswer();
        game.rotatePlayer();
        game.checkPenaltyBox(7);
        game.correctAnswer();
        game.rotatePlayer();
        game.checkPenaltyBox(7);
        game.correctAnswer();
        game.rotatePlayer();
        game.checkPenaltyBox(7);
        game.correctAnswer();
        game.rotatePlayer();
        game.checkPenaltyBox(7);
        game.correctAnswer();
        game.rotatePlayer();
        game.checkPenaltyBox(7);
        game.correctAnswer();
        game.rotatePlayer();

        game.correctAnswer();
        const winner = game.currentPlayerWon();

        expect(winner).to.eq(true);
    });`,
        after: `const playCorrectTurns = (game, turns) => {
        for (let turn = 0; turn < turns; turn++) {
            game.checkPenaltyBox(7);
            game.correctAnswer();
            game.rotatePlayer();
        }
    };

    it('when two player game after enough correct answers should end game', () => {
        const consoleWrapper = new ConsoleWrapper();
        const game = new Game(consoleWrapper);
        game.add("Chet")
        game.add("Pat")
        playCorrectTurns(game, 11);

        game.correctAnswer();
        const winner = game.currentPlayerWon();

        expect(winner).to.eq(true);
    });`,
    },
    {
        source: 'chess_trainer/test/test.spec.tsx:20',
        errors: ['long'],
        languageOptions: { parser },
        before: `it(\`white plays \${white[idx]} on move \${idx + 1}\`, function () {
                const staffordEngine = gameEngine();
                const whiteMoves: MoveEvent[] = white
                    .filter((_, ix) => ix < idx)
                    .reduce((acc, moveString, _) => {
                        return [
                            ...acc, {
                                "color": "w",
                                "piece": \`\${moveString.substring(0, 1)}\`,
                                "from": "e2",
                                "to": \`\${moveString.substring(1, 3)}\`,
                                "san": moveString,
                                "flags": "b",
                                "lan": "e2e4",
                                "before": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
                                "after": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
                            } as MoveEvent]
                    }, [] as MoveEvent[])
                const blackMoves: MoveEvent[] = black
                    .filter((_, ix) => ix < idx)
                    .reduce((acc, moveString, _) => {
                        return [
                            ...acc, {
                                "color": "b",
                                "piece": \`\${moveString.substring(0, 1)}\`,
                                "from": "e2",
                                "to": \`\${moveString.substring(1, 3)}\`,
                                "san": moveString,
                                "flags": "b",
                                "lan": "e2e4",
                                "before": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
                                "after": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
                            } as MoveEvent]
                    }, [] as MoveEvent[])
                const moves = whiteMoves.reduce((acc, whiteMove, idx) =>
                    ([...acc, whiteMove, blackMoves[idx]]), [] as MoveEvent[]);

                const move = staffordEngine.determineNextMove(moves, 'b');

                assert.equal(move, white[idx])
            });`,
        after: `const moveEvent = (color: string, moveString: string): MoveEvent => ({
                "color": color,
                "piece": \`\${moveString.substring(0, 1)}\`,
                "from": "e2",
                "to": \`\${moveString.substring(1, 3)}\`,
                "san": moveString,
                "flags": "b",
                "lan": "e2e4",
                "before": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
                "after": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
            } as MoveEvent);

            const firstMoves = (color: string, moveStrings: string[], count: number): MoveEvent[] =>
                moveStrings.slice(0, count).map(moveString => moveEvent(color, moveString));

            it(\`white plays \${white[idx]} on move \${idx + 1}\`, function () {
                const staffordEngine = gameEngine();
                const whiteMoves = firstMoves("w", white, idx);
                const blackMoves = firstMoves("b", black, idx);
                const moves = whiteMoves.flatMap((whiteMove, ix) => [whiteMove, blackMoves[ix]]);

                const move = staffordEngine.determineNextMove(moves, 'b');

                assert.equal(move, white[idx])
            });`,
    },
    {
        source: 'chess_trainer/test/test.spec.tsx:61',
        errors: ['long'],
        languageOptions: { parser },
        before: `it(\`black plays \${black[idx]} on move \${idx + 1}\`, function () {
                const staffordEngine = gameEngine();
                const whiteMoves: MoveEvent[] = white
                    .filter((_, ix) => ix < idx + 1)
                    .reduce((acc, moveString, _) => {
                        return [
                            ...acc, {
                                "color": "w",
                                "piece": \`\${moveString.substring(0, 1)}\`,
                                "from": "e2",
                                "to": \`\${moveString.substring(1, 3)}\`,
                                "san": moveString,
                                "flags": "b",
                                "lan": "e2e4",
                                "before": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
                                "after": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
                            } as MoveEvent]
                    }, [] as MoveEvent[])
                const blackMoves: MoveEvent[] = black
                    .filter((_, ix) => ix < idx)
                    .reduce((acc, moveString, _) => {
                        return [
                            ...acc, {
                                "color": "b",
                                "piece": \`\${moveString.substring(0, 1)}\`,
                                "from": "e2",
                                "to": \`\${moveString.substring(1, 3)}\`,
                                "san": moveString,
                                "flags": "b",
                                "lan": "e2e4",
                                "before": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
                                "after": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
                            } as MoveEvent]
                    }, [] as MoveEvent[])
                const moves = whiteMoves.reduce((acc, whiteMove, ix) => {
                    if (ix < idx) {
                        return ([...acc, whiteMove, blackMoves[ix]]);
                    } else {
                        return ([...acc, whiteMove]);
                    }
                }, [] as MoveEvent[]);

                const move = staffordEngine.determineNextMove(moves, 'w');

                assert.equal(move, black[idx])
            });`,
        after: `const moveEvent = (color: string, moveString: string): MoveEvent => ({
                "color": color,
                "piece": \`\${moveString.substring(0, 1)}\`,
                "from": "e2",
                "to": \`\${moveString.substring(1, 3)}\`,
                "san": moveString,
                "flags": "b",
                "lan": "e2e4",
                "before": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
                "after": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
            } as MoveEvent);

            /** White and black alternate, so the line after n black moves holds n + 1 white moves. */
            const lineBeforeBlackMove = (count: number): MoveEvent[] => [
                ...white.slice(0, count + 1).flatMap((whiteMove, ix) =>
                    ix < count ? [moveEvent("w", whiteMove), moveEvent("b", black[ix])] : [moveEvent("w", whiteMove)]),
            ];

            it(\`black plays \${black[idx]} on move \${idx + 1}\`, function () {
                const staffordEngine = gameEngine();

                const move = staffordEngine.determineNextMove(lineBeforeBlackMove(idx), 'w');

                assert.equal(move, black[idx])
            });`,
    },
    {
        source: 'authentication-js/test/app.test.js:292',
        errors: ['long'],
        before: `test('POST /auth/reset-password → 200, old refresh tokens revoked', async () => {
  const app = buildApp()
  const headers = { 'content-type': 'application/json' }
  await registerAndVerify(app, 'reset@test.com', 'oldpass1')
  const loginRes = await app.inject({
    method: 'POST', url: '/auth/login', headers,
    body: JSON.stringify({ email: 'reset@test.com', password: 'oldpass1' }),
  })
  const { refreshToken } = loginRes.json()

  const forgotRes = await app.inject({
    method: 'POST', url: '/auth/forgot-password', headers,
    body: JSON.stringify({ email: 'reset@test.com' }),
  })
  const { resetToken } = forgotRes.json()

  const resetRes = await app.inject({
    method: 'POST', url: '/auth/reset-password', headers,
    body: JSON.stringify({ token: resetToken, newPassword: 'newpass' }),
  })
  assert.equal(resetRes.statusCode, 200)

  const refreshRes = await app.inject({
    method: 'POST', url: '/auth/refresh', headers,
    body: JSON.stringify({ refreshToken }),
  })
  assert.equal(refreshRes.statusCode, 401)

  const loginRes2 = await app.inject({
    method: 'POST', url: '/auth/login', headers,
    body: JSON.stringify({ email: 'reset@test.com', password: 'newpass' }),
  })
  assert.equal(loginRes2.statusCode, 200)
  await app.close()
})`,
        after: `const postJson = (app, url, body) => app.inject({
  method: 'POST', url, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
})

const resetPassword = async (app) => {
  await registerAndVerify(app, 'reset@test.com', 'oldpass1')
  const { refreshToken } = (await postJson(app, '/auth/login', { email: 'reset@test.com', password: 'oldpass1' })).json()
  const { resetToken } = (await postJson(app, '/auth/forgot-password', { email: 'reset@test.com' })).json()
  const resetRes = await postJson(app, '/auth/reset-password', { token: resetToken, newPassword: 'newpass' })
  return { refreshToken, resetRes }
}

test('POST /auth/reset-password → 200', async () => {
  const app = buildApp()
  const { resetRes } = await resetPassword(app)
  assert.equal(resetRes.statusCode, 200)
  await app.close()
})

test('POST /auth/reset-password revokes old refresh tokens', async () => {
  const app = buildApp()
  const { refreshToken } = await resetPassword(app)
  const refreshRes = await postJson(app, '/auth/refresh', { refreshToken })
  assert.equal(refreshRes.statusCode, 401)
  await app.close()
})

test('POST /auth/reset-password lets the new password log in', async () => {
  const app = buildApp()
  await resetPassword(app)
  const loginRes = await postJson(app, '/auth/login', { email: 'reset@test.com', password: 'newpass' })
  assert.equal(loginRes.statusCode, 200)
  await app.close()
})`,
    },
];

/** Passes a case's own language options through, when it has them. */
const withOptions = ({ languageOptions = {} }, test) => ({ ...test, languageOptions });

runRule('writing-tests/max-test-lines', {
    valid: [
        bodyOfLines(30),
        { code: bodyOfLines(5), options: [{ max: 5 }] },
        ...cases.map(item => withOptions(item, { name: `after: ${item.source}`, code: item.after })),
    ],
    invalid: [
        { code: bodyOfLines(31), errors: [{ messageId: 'long', data: { lines: 31, max: 30 } }] },
        { code: bodyOfLines(6), options: [{ max: 5 }], errors: [{ messageId: 'long', data: { lines: 6, max: 5 } }] },
        ...cases.map(item => withOptions(item, {
            name: `before: ${item.source}`,
            code: item.before,
            errors: item.errors.map(messageId => ({ messageId })),
        })),
    ],
});
