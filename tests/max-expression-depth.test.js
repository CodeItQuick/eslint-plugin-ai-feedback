import { runRule } from './support/rule-tester.js';

/**
 * Dense statements from real projects, each with a fix.
 * The rule reports each `before` at `depth`, and does not report the `after`.
 */
const cases = [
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
                return [type, { progress: this.progress.get(key) ?? 0, complete: this.completed.has(key) }];
            });
            return Object.fromEntries(entries);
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
            for (const [table, byMigration] of Object.entries(expected)) {
                for (const [migration, columns] of Object.entries(byMigration)) {
                    for (const column of columns) rows.push({ table, column, migration });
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
        source: 'trivia-dota-2/domain/src/questioners/folklore-questioner.ts:136',
        depth: 6,
        before: `function orderingsOf(slots) {
            return slots.flatMap((slot, index) => orderingsOf([
                ...slots.slice(0, index),
                ...slots.slice(index + 1)
            ]).map(rest => [slot, ...rest]));
        }`,
        after: `function orderingsOf(slots) {
            return slots.flatMap((slot, index) => {
                const others = slots.filter((_, other) => other !== index);
                return orderingsOf(others).map(rest => [slot, ...rest]);
            });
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
            return strings.some(text => text.includes(stem));
        }

        function stemProblems(lesson, stems, lessonStrings) {
            const quoted = stems.filter(stem => containsStem(lessonStrings, stem));
            return quoted.map(stem => \`\${lesson.id}: text contains the question stem "\${stem}"\`);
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
        source: 'trivia-dota-2/domain/scripts/generate-citations.mjs:245',
        depth: 7,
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
        source: 'trivia-dota-2/frontend/scripts/check-tokens.mjs:21',
        depth: 6,
        // Single quotes keep the backticks and `${name}` as text.
        before: [
            'function hasUncoveredControl(text, coveredClasses) {',
            '    return [...text.matchAll(INTERACTIVE_TAG)].some(([tag]) =>',
            '        !coveredClasses.some(name => new RegExp(`class="[^"]*\\\\b${name}\\\\b`).test(tag)));',
            '}',
        ].join('\n'),
        after: [
            'function hasClass(tag, name) {',
            '    return new RegExp(`class="[^"]*\\\\b${name}\\\\b`).test(tag);',
            '}',
            '',
            'function hasCoveredClass(tag, coveredClasses) {',
            '    return coveredClasses.some(name => hasClass(tag, name));',
            '}',
            '',
            'function hasUncoveredControl(text, coveredClasses) {',
            '    const tags = Array.from(text.matchAll(INTERACTIVE_TAG), match => match[0]);',
            '    return tags.some(tag => !hasCoveredClass(tag, coveredClasses));',
            '}',
        ].join('\n'),
    },
    {
        source: 'trivia-dota-2/server/src/app.js:567',
        depth: 6,
        before: `const trackLessonIds = allLessons
            .filter(lesson => track.branches.some(branch => areaOf(branch.id) === lesson.area))
            .map(lesson => lesson.id);`,
        after: `const areas = track.branches.map(branch => areaOf(branch.id));
        const trackAreas = new Set(areas);
        const trackLessons = allLessons.filter(lesson => trackAreas.has(lesson.area));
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
            return JSON.parse(json);
        }`,
    },
];

runRule('readability/max-expression-depth', {
    valid: [
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
        // A data literal without a call has no depth.
        'reply.send({ a: { b: { c: { d: { e: { f: [[[[1]]]] } } } } } });',
        // Depth 3, the default limit: filter, arrow, includes.
        'const unknown = keys.filter(key => !known.includes(key));',
        'const total = sum(prices.map(price));',
        // Depth 5: fromEntries, map, arrow, array, key.
        { code: 'const x = Object.fromEntries(types.map(type => [type, key(type)]));', options: [{ max: 5 }] },
        // A chain of five calls with plain arguments: depth 5.
        { code: 'const csv = rows.filter(isOpen).map(toLine).sort().reverse().join(",");', options: [{ max: 5 }] },
    ],
    invalid: [
        ...cases.map(({ source, depth, before }) => ({
            name: `before: ${source}`,
            code: before,
            errors: [{ messageId: 'deep', data: { depth, max: 3 } }],
        })),
        // A callback that nests two calls, inside a call: depth 4.
        { code: 'const names = users.map(user => format(trim(user)));', errors: [{ messageId: 'deep', data: { depth: 4, max: 3 } }] },
        { code: 'a ? f(g(h())) : 0;', errors: [{ data: { depth: 4, max: 3 }, messageId: 'deep' }] },
        { code: 'f(g(h()));', options: [{ max: 2 }], errors: [{ messageId: 'deep', data: { depth: 3, max: 2 } }] },
        {
            // Each link of a chain adds a level: map 4, filter 5, map 6, join 7.
            code: 'const body = areas.map(area => [area, folkloreOf(area)]).filter(([, rows]) => rows.length > 0).map(([area]) => area).join(",");',
            options: [{ max: 5 }],
            errors: [{ messageId: 'deep', data: { depth: 7, max: 5 } }],
        },
        // A class field is its own statement.
        { code: 'class A { x = f(g(h(i()))); }', errors: [{ messageId: 'deep', data: { depth: 4, max: 3 }, line: 1, column: 11 }] },
    ],
});
