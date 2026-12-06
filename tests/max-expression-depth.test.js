import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import plugin from '../index.js';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

/**
 * Dense statements from the trivia-dota-2 source, each with a fix.
 * At the default limit of 2, the rule reports each `before` at `depth`, and does not report the `after`.
 */
const trivia = [
    {
        source: 'server/src/branch-progress.js:73',
        depth: 7,
        before: `function summary(questionerTypes, playerId) {
            return Object.fromEntries(questionerTypes.map(type => [type, {
                progress: this.progress.get(this.key(playerId, type)) ?? 0,
                complete: this.completed.has(this.key(playerId, type))
            }]));
        }`,
        after: `function summary(questionerTypes, playerId) {
            const entries = [];
            for (const type of questionerTypes) {
                const key = this.key(playerId, type);
                const progress = this.progress.get(key) ?? 0;
                const complete = this.completed.has(key);
                entries.push([type, { progress, complete }]);
            }
            return Object.fromEntries(entries);
        }`,
    },
    {
        source: 'server/src/schema-check.js:50',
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
        source: 'domain/scripts/checks/lesson-check.ts:67',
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
            const unknown = lesson.order.filter(isUnknown).map(key => \`\${lesson.id}: order names \${key}, which the lesson does not have\`);
            const missing = keys.filter(isMissing).map(key => \`\${lesson.id}: order leaves out \${key}\`);
            const repeated = keys.filter(isRepeated).map(key => \`\${lesson.id}: order names \${key} twice\`);
            return [...unknown, ...missing, ...repeated];
        }`,
    },
    {
        source: 'domain/src/questioners/folklore-questioner.ts:136',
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
                const prepend = rest => [slot, ...rest];
                return orderingsOf(others).map(prepend);
            });
        }`,
    },
    {
        source: 'domain/scripts/checks/lesson-check.ts:230',
        depth: 6,
        before: `function stemProblems(lesson, stems, lessonStrings) {
            return stems
                .filter(stem => lessonStrings.some(s => s.includes(stem)))
                .map(stem => \`\${lesson.id}: text contains the question stem "\${stem}"\`);
        }`,
        after: `function containsStem(strings, stem) {
            for (const text of strings) {
                if (text.includes(stem)) return true;
            }
            return false;
        }

        function stemProblems(lesson, stems, lessonStrings) {
            const isQuoted = stem => containsStem(lessonStrings, stem);
            const messageOf = stem => \`\${lesson.id}: text contains the question stem "\${stem}"\`;
            return stems.filter(isQuoted).map(messageOf);
        }`,
    },
    {
        source: 'domain/scripts/checks/lesson-check.ts:355',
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
            const unplaced = ofArea.filter(isUnplaced).map(id => \`\${id}: in no \${area} group\`);
            const doubled = ofArea.filter(isDoubled).map(id => \`\${id}: in two \${area} groups\`);
            const unknown = placed.filter(isUnknown).map(id => \`\${area} groups: unknown lesson \${id}\`);
            return [...unplaced, ...doubled, ...unknown];
        }`,
    },
    {
        source: 'domain/scripts/generate-citations.mjs:245',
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

        const hasRows = ([, rows]) => rows.length > 0;
        const withRows = areas.map(withFolklore).filter(hasRows);
        const body = withRows.map(entryOf).join('\\n');`,
    },
    {
        source: 'frontend/scripts/check-tokens.mjs:21',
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
            '    const matchesTag = name => hasClass(tag, name);',
            '    return coveredClasses.some(matchesTag);',
            '}',
            '',
            'function hasUncoveredControl(text, coveredClasses) {',
            '    const tags = Array.from(text.matchAll(INTERACTIVE_TAG), match => match[0]);',
            '    const isUncovered = tag => !hasCoveredClass(tag, coveredClasses);',
            '    return tags.some(isUncovered);',
            '}',
        ].join('\n'),
    },
    {
        source: 'server/src/app.js:567',
        depth: 6,
        before: `const trackLessonIds = allLessons
            .filter(lesson => track.branches.some(branch => areaOf(branch.id) === lesson.area))
            .map(lesson => lesson.id);`,
        after: `const areaOfBranch = branch => areaOf(branch.id);
        const trackAreas = new Set(track.branches.map(areaOfBranch));
        const isOnTrack = lesson => trackAreas.has(lesson.area);
        const idOf = lesson => lesson.id;
        const trackLessonIds = allLessons.filter(isOnTrack).map(idOf);`,
    },
];

new RuleTester().run('max-expression-depth', plugin.rules['max-expression-depth'], {
    valid: [
        ...trivia.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
        // A data literal without a call has no depth.
        'reply.send({ a: { b: { c: { d: { e: { f: [[[[1]]]] } } } } } });',
        // Depth 2, the default limit: map, arrow.
        'const names = users.map(user => user.name);',
        'const total = sum(prices.map(price));',
        // Depth 5: fromEntries, map, arrow, array, key.
        { code: 'const x = Object.fromEntries(types.map(type => [type, key(type)]));', options: [{ max: 5 }] },
        { code: 'f(g(h()));', options: [{ max: 3 }] },
        // A chain of five calls with plain arguments: depth 5.
        { code: 'const csv = rows.filter(isOpen).map(toLine).sort().reverse().join(",");', options: [{ max: 5 }] },
    ],
    invalid: [
        ...trivia.map(({ source, depth, before }) => ({
            name: `before: ${source}`,
            code: before,
            errors: [{ messageId: 'deep', data: { depth, max: 2 } }],
        })),
        // An arrow whose body holds a call, inside a call: depth 3.
        { code: 'const names = users.map(user => format(user));', errors: [{ messageId: 'deep', data: { depth: 3, max: 2 } }] },
        { code: 'a ? f(g(h())) : 0;', options: [{ max: 3 }], errors: [{ data: { depth: 4, max: 3 }, messageId: 'deep' }] },
        {
            // Each link of a chain adds a level: map 4, filter 5, map 6, join 7.
            code: 'const body = areas.map(area => [area, folkloreOf(area)]).filter(([, rows]) => rows.length > 0).map(([area]) => area).join(",");',
            options: [{ max: 5 }],
            errors: [{ messageId: 'deep', data: { depth: 7, max: 5 } }],
        },
        // A class field is its own statement.
        { code: 'class A { x = f(g(h())); }', errors: [{ messageId: 'deep', data: { depth: 3, max: 2 }, line: 1, column: 11 }] },
    ],
});
