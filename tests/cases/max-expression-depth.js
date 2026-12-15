import { linesOf } from '../support/rule-tester.js';

/**
 * Dense statements from real projects, each with a fix.
 * The rule reports each `before` at `depth`, and does not report the `after`.
 */
export const cases = [
    {
        source: 'trivia-dota-2/server/src/branch-progress.js:73',
        depth: 7,
        before: `function summary(questionerTypes, playerId) {
            return Object.fromEntries(questionerTypes.map(type => [type, {
                progress: this.progress.get(this.key(playerId, type)) ?? 0,
                complete: this.completed.has(this.key(playerId, type))
            }]));
        }`,
        after: `function summary(questionerTypes, playerId) {
            const entries = questionerTypes.map(type => {
                const key = this.key(playerId, type);
                const progress = this.progress.get(key) ?? 0;
                const complete = this.completed.has(key);
                return [type, { progress, complete }];
            });
            const byType = Object.fromEntries(entries);
            return byType;
        }`,
    },
    {
        source: 'trivia-dota-2/server/src/schema-check.js:50',
        depth: 6,
        before: `function expectedColumns(expected) {
            return Object.entries(expected).flatMap(([table, byMigration]) =>
                Object.entries(byMigration).flatMap(([migration, columns]) =>
                    columns.map(column => ({ table, column, migration }))));
        }`,
        after: `function expectedColumns(expected) {
            const rows = [];
            const tables = Object.entries(expected);
            for (const [table, byMigration] of tables) {
                const migrations = Object.entries(byMigration);
                for (const [migration, columns] of migrations) {
                    for (const column of columns) {
                        rows.push({ table, column, migration });
                    }
                }
            }
            return rows;
        }`,
    },
    {
        source: 'trivia-dota-2/domain/scripts/checks/lesson-check.ts:67',
        depth: 6,
        before: `function orderProblems(lesson, keys) {
            return [
                ...lesson.order.filter(key => !keys.includes(key)).map(key => \`\${lesson.id}: order names \${key}, which the lesson does not have\`),
                ...keys.filter(key => !lesson.order.includes(key)).map(key => \`\${lesson.id}: order leaves out \${key}\`),
                ...keys.filter(key => lesson.order.filter(named => named === key).length > 1).map(key => \`\${lesson.id}: order names \${key} twice\`),
            ];
        }`,
        after: `function orderProblems(lesson, keys) {
            const isUnknown = key => !keys.includes(key);
            const isMissing = key => !lesson.order.includes(key);
            const isRepeated = key => countOf(lesson.order, key) > 1;
            const unknown = lesson.order.filter(isUnknown);
            const missing = keys.filter(isMissing);
            const repeated = keys.filter(isRepeated);
            const unknownLines = unknown.map(key => \`\${lesson.id}: order names \${key}, which the lesson does not have\`);
            const missingLines = missing.map(key => \`\${lesson.id}: order leaves out \${key}\`);
            const repeatedLines = repeated.map(key => \`\${lesson.id}: order names \${key} twice\`);
            return [...unknownLines, ...missingLines, ...repeatedLines];
        }`,
    },
    {
        source: 'trivia-dota-2/domain/src/questioners/folklore-questioner.ts:136',
        depth: 6,
        before: `function orderingsOf(slots) {
            return slots.flatMap((slot, index) => orderingsOf([
                ...slots.slice(0, index),
                ...slots.slice(index + 1)
            ]).map(rest => [slot, ...rest]));
        }`,
        after: `function orderingsOf(slots) {
            const orderings = slots.flatMap((slot, index) => {
                const others = slots.filter((_, other) => other !== index);
                const rests = orderingsOf(others);
                const withSlot = rests.map(rest => [slot, ...rest]);
                return withSlot;
            });
            return orderings;
        }`,
    },
    {
        source: 'trivia-dota-2/domain/scripts/checks/lesson-check.ts:230',
        depth: 6,
        before: `function stemProblems(lesson, stems, lessonStrings) {
            return stems
                .filter(stem => lessonStrings.some(s => s.includes(stem)))
                .map(stem => \`\${lesson.id}: text contains the question stem "\${stem}"\`);
        }`,
        after: `function containsStem(strings, stem) {
            const includesStem = text => text.includes(stem);
            const contains = strings.some(includesStem);
            return contains;
        }

        function stemProblems(lesson, stems, lessonStrings) {
            const isQuoted = stem => containsStem(lessonStrings, stem);
            const quoted = stems.filter(isQuoted);
            const problems = quoted.map(stem => \`\${lesson.id}: text contains the question stem "\${stem}"\`);
            return problems;
        }`,
    },
    {
        source: 'trivia-dota-2/domain/scripts/checks/lesson-check.ts:355',
        depth: 6,
        before: `function groupProblems(ofArea, placed, area) {
            return [
                ...ofArea.filter(id => !placed.includes(id)).map(id => \`\${id}: in no \${area} group\`),
                ...ofArea.filter(id => placed.filter(p => p === id).length > 1).map(id => \`\${id}: in two \${area} groups\`),
                ...placed.filter(id => !ofArea.includes(id)).map(id => \`\${area} groups: unknown lesson \${id}\`),
            ];
        }`,
        after: `function groupProblems(ofArea, placed, area) {
            const isUnplaced = id => !placed.includes(id);
            const isDoubled = id => countOf(placed, id) > 1;
            const isUnknown = id => !ofArea.includes(id);
            const unplaced = ofArea.filter(isUnplaced);
            const doubled = ofArea.filter(isDoubled);
            const unknown = placed.filter(isUnknown);
            const unplacedLines = unplaced.map(id => \`\${id}: in no \${area} group\`);
            const doubledLines = doubled.map(id => \`\${id}: in two \${area} groups\`);
            const unknownLines = unknown.map(id => \`\${area} groups: unknown lesson \${id}\`);
            return [...unplacedLines, ...doubledLines, ...unknownLines];
        }`,
    },
    {
        source: 'trivia-dota-2/domain/scripts/generate-citations.mjs:245',
        depth: 7,
        before: `const body = areas
            .map(area => [area, folkloreOf(area)])
            .filter(([, rows]) => rows.length > 0)
            .map(([area, rows]) => \`    \${JSON.stringify(area)}: \${indent(JSON.stringify(rows, undefined, 4))},\`)
            .join('\\n');`,
        after: `function withFolklore(area) {
            const rows = folkloreOf(area);
            return [area, rows];
        }

        function entryOf([area, rows]) {
            const name = JSON.stringify(area);
            const json = JSON.stringify(rows, undefined, 4);
            const indented = indent(json);
            return \`    \${name}: \${indented},\`;
        }

        const pairs = areas.map(withFolklore);
        const withRows = pairs.filter(([, rows]) => rows.length > 0);
        const entries = withRows.map(entryOf);
        const body = entries.join('\\n');`,
    },
    {
        source: 'trivia-dota-2/frontend/scripts/check-tokens.mjs:21',
        depth: 6,
        // Single quotes keep the backticks and `${name}` as text.
        before: linesOf(
            'function hasUncoveredControl(text, coveredClasses) {',
            '    return [...text.matchAll(INTERACTIVE_TAG)].some(([tag]) =>',
            '        !coveredClasses.some(name => new RegExp(`class="[^"]*\\\\b${name}\\\\b`).test(tag)));',
            '}',
        ),
        after: linesOf(
            'function hasClass(tag, name) {',
            '    const pattern = `class="[^"]*\\\\b${name}\\\\b`;',
            '    const classPattern = new RegExp(pattern);',
            '    const matches = classPattern.test(tag);',
            '    return matches;',
            '}',
            '',
            'function hasCoveredClass(tag, coveredClasses) {',
            '    const hasName = name => hasClass(tag, name);',
            '    const isCovered = coveredClasses.some(hasName);',
            '    return isCovered;',
            '}',
            '',
            'function hasUncoveredControl(text, coveredClasses) {',
            '    const matches = text.matchAll(INTERACTIVE_TAG);',
            '    const tags = Array.from(matches, match => match[0]);',
            '    const isUncovered = tag => !hasCoveredClass(tag, coveredClasses);',
            '    const hasUncovered = tags.some(isUncovered);',
            '    return hasUncovered;',
            '}',
        ),
    },
    {
        source: 'trivia-dota-2/server/src/app.js:567',
        depth: 6,
        before: `const trackLessonIds = allLessons
            .filter(lesson => track.branches.some(branch => areaOf(branch.id) === lesson.area))
            .map(lesson => lesson.id);`,
        after: `const areaOfBranch = branch => areaOf(branch.id);
        const areas = track.branches.map(areaOfBranch);
        const trackAreas = new Set(areas);
        const isTrackLesson = lesson => trackAreas.has(lesson.area);
        const trackLessons = allLessons.filter(isTrackLesson);
        const trackLessonIds = trackLessons.map(lesson => lesson.id);`,
    },
    {
        source: 'recommendation-engine-products/index.js:56',
        depth: 4,
        before: `function parseGenres(raw) {
            const json = raw.replace(/'/g, '"').replace(/None/g, 'null').replace(/True/g, 'true').replace(/False/g, 'false');
            return JSON.parse(json);
        }`,
        after: `function parseGenres(raw) {
            const quoted = raw.replace(/'/g, '"');
            const withNull = quoted.replace(/None/g, 'null');
            const withTrue = withNull.replace(/True/g, 'true');
            const json = withTrue.replace(/False/g, 'false');
            const genres = JSON.parse(json);
            return genres;
        }`,
    },
];
