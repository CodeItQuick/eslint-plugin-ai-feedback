// Fixture for no-same-name-helper: trivia-dota-2/server/tests/lesson-progress.test.js:12.
const progressWithoutADatabase = () =>
    new PostgresLessonProgress({ connectionString: UNREACHABLE, logger: silent });
