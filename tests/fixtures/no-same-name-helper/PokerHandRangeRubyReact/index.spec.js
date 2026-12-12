// Fixture for no-same-name-helper: PokerHandRangeRubyReact/backend/frontend/src/test/MainPage/index.spec.js:18.
// It holds JSX, so only a case that parses JSX reads it.
function setup() {
  const props = initialState;

  const enzymeWrapper = shallow(
    <Provider store={store}>
      <MainPage {...props} />
    </Provider>
  );

  return {
    props,
    enzymeWrapper,
  };
}
