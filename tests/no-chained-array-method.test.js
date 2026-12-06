import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import plugin from '../index.js';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

/**
 * Chained array calls from the trivia-dota-2 source, each with a fix.
 * The rule gives `chains` reports for each `before`, and none for the `after`.
 */
const trivia = [
    {
        source: 'domain/scripts/checks/lesson-check.ts:67',
        chains: 3,
        before: `function orderProblems(lesson, keys) {
            return [
                ...lesson.order.filter(key => !keys.includes(key)).map(key => \`\${lesson.id}: order names \${key}, which the lesson does not have\`),
                ...keys.filter(key => !lesson.order.includes(key)).map(key => \`\${lesson.id}: order leaves out \${key}\`),
                ...keys.filter(key => lesson.order.filter(named => named === key).length > 1).map(key => \`\${lesson.id}: order names \${key} twice\`),
            ];
        }`,
        after: `function orderProblems(lesson, keys) {
            const unknown = lesson.order.filter(key => !keys.includes(key));
            const missing = keys.filter(key => !lesson.order.includes(key));
            const repeated = keys.filter(key => countOf(lesson.order, key) > 1);
            return [
                ...unknown.map(key => \`\${lesson.id}: order names \${key}, which the lesson does not have\`),
                ...missing.map(key => \`\${lesson.id}: order leaves out \${key}\`),
                ...repeated.map(key => \`\${lesson.id}: order names \${key} twice\`),
            ];
        }`,
    },
    {
        source: 'domain/scripts/checks/lesson-check.ts:230',
        chains: 1,
        before: `function stemProblems(lesson, stems, lessonStrings) {
            return stems
                .filter(stem => lessonStrings.some(s => s.includes(stem)))
                .map(stem => \`\${lesson.id}: text contains the question stem "\${stem}"\`);
        }`,
        after: `function containsStem(strings, stem) {
            return strings.some(text => text.includes(stem));
        }

        function stemProblems(lesson, stems, lessonStrings) {
            const quoted = stems.filter(stem => containsStem(lessonStrings, stem));
            return quoted.map(stem => \`\${lesson.id}: text contains the question stem "\${stem}"\`);
        }`,
    },
    {
        source: 'domain/scripts/checks/lesson-check.ts:355',
        chains: 3,
        before: `function groupProblems(ofArea, placed, area) {
            return [
                ...ofArea.filter(id => !placed.includes(id)).map(id => \`\${id}: in no \${area} group\`),
                ...ofArea.filter(id => placed.filter(p => p === id).length > 1).map(id => \`\${id}: in two \${area} groups\`),
                ...placed.filter(id => !ofArea.includes(id)).map(id => \`\${area} groups: unknown lesson \${id}\`),
            ];
        }`,
        after: `function groupProblems(ofArea, placed, area) {
            const unplaced = ofArea.filter(id => !placed.includes(id));
            const doubled = ofArea.filter(id => countOf(placed, id) > 1);
            const unknown = placed.filter(id => !ofArea.includes(id));
            return [
                ...unplaced.map(id => \`\${id}: in no \${area} group\`),
                ...doubled.map(id => \`\${id}: in two \${area} groups\`),
                ...unknown.map(id => \`\${area} groups: unknown lesson \${id}\`),
            ];
        }`,
    },
    {
        source: 'domain/scripts/generate-citations.mjs:245',
        chains: 3,
        before: `const body = areas
            .map(area => [area, folkloreOf(area)])
            .filter(([, rows]) => rows.length > 0)
            .map(([area, rows]) => \`    \${JSON.stringify(area)}: \${indent(JSON.stringify(rows, undefined, 4))},\`)
            .join('\\n');`,
        after: `function withFolklore(area) {
            return [area, folkloreOf(area)];
        }

        function entryOf([area, rows]) {
            const json = JSON.stringify(rows, undefined, 4);
            return \`    \${JSON.stringify(area)}: \${indent(json)},\`;
        }

        const pairs = areas.map(withFolklore);
        const withRows = pairs.filter(([, rows]) => rows.length > 0);
        const entries = withRows.map(entryOf);
        const body = entries.join('\\n');`,
    },
    {
        source: 'server/src/app.js:567',
        chains: 1,
        before: `const trackLessonIds = allLessons
            .filter(lesson => track.branches.some(branch => areaOf(branch.id) === lesson.area))
            .map(lesson => lesson.id);`,
        after: `const areas = track.branches.map(branch => areaOf(branch.id));
        const trackAreas = new Set(areas);
        const trackLessons = allLessons.filter(lesson => trackAreas.has(lesson.area));
        const trackLessonIds = trackLessons.map(lesson => lesson.id);`,
    },
];

new RuleTester().run('no-chained-array-method', plugin.rules['readability/no-chained-array-method'], {
    valid: [
        ...trivia.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
        // One array call for each statement.
        'const open = rows.filter(isOpen);\nconst lines = open.map(toLine);',
        // A call inside a callback is not a chain.
        'const unknown = keys.filter(key => !known.includes(key));',
        // The receiver is not an array method call.
        'const rows = Object.entries(table).map(toRow);',
        'const words = text.split(" ").map(trim);',
        'const names = getUsers().map(user => user.name);',
        'const others = [...items].filter(isOpen);',
        // A computed member is not a method name.
        'const x = list.filter(f)[method](g);',
    ],
    invalid: [
        ...trivia.map(({ source, chains, before }) => ({
            name: `before: ${source}`,
            code: before,
            errors: Array.from({ length: chains }, () => ({ messageId: 'chained' })),
        })),
        {
            code: 'const lines = rows.filter(isOpen).map(toLine);',
            errors: [{ messageId: 'chained', data: { outer: 'map', inner: 'filter' }, line: 1, column: 35 }],
        },
        // Each link after the first gets a report.
        {
            code: 'const csv = rows.filter(isOpen).map(toLine).join(",");',
            errors: [
                { messageId: 'chained', data: { outer: 'map', inner: 'filter' } },
                { messageId: 'chained', data: { outer: 'join', inner: 'map' } },
            ],
        },
        { code: 'const first = rows?.filter(isOpen).at(0);', errors: [{ messageId: 'chained', data: { outer: 'at', inner: 'filter' } }] },
    ],
});
