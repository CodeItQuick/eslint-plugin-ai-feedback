// Fixture for no-same-name-helper: cacheing-strategies/test/sportsScore.test.js:4.
function makeCache(getScore, { ttlMs = 1000, refreshThreshold = 0.75, now = () => Date.now() } = {}) {
  return new RefreshAheadCache(getScore, { ttlMs, refreshThreshold, now });
}
