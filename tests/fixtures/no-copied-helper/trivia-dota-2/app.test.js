// Fixture for no-copied-helper: trivia-dota-2@742f6c78^:server/tests/app.test.js:12.

/** The whole module, when a test needs the results store as well as the app. */
function buildHandler() {
    Object.keys(require.cache).forEach(key => {
        if (key.includes('app.js') || key.includes('domain/dist')) {
            delete require.cache[key];
        }
    });
    return require('../src/app.js');
}
