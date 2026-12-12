// Fixture for no-copied-helper: PokerHandRangeRubyReact@25498b4f:frontend/test/MainPage/Board/index.spec.js:34.
// It holds JSX, so only a case that parses JSX reads it.
function setup(onMouseOverHandler) {
  let enzymeWrapper = (
    <Provider store={store}>
      <Board {...onMouseOverHandler} />
    </Provider>
  );

  return enzymeWrapper;
}
