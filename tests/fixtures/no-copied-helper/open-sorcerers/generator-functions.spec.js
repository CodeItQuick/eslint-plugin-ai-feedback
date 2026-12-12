// Fixture for no-copied-helper: https://github.com/open-sorcerers/open-sorcerers/blob/5433b51f7a6e8edc832e3a148f9c4e10611875e0/projects/bequeath/src/generator-functions.spec.js#L8 (MIT).
function sleep(ms) {
  return done => {
    setTimeout(done, ms)
  }
}

function* work() {
  yield sleep(50)
  return "yay"
}
