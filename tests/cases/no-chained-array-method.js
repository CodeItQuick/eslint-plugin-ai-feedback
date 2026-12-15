/**
 * Chained array calls from real projects, each with a fix.
 * The rule gives `chains` reports for each `before`, and none for the `after`.
 */
export const cases = [
    {
        source: 'trivia-dota-2/domain/scripts/checks/lesson-check.ts:67',
        chains: 3,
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
        source: 'trivia-dota-2/domain/scripts/checks/lesson-check.ts:230',
        chains: 1,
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
        chains: 3,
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
        chains: 3,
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
        source: 'trivia-dota-2/server/src/app.js:567',
        chains: 1,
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
        source: 'cli/lib/commands/cache.js:233',
        chains: 1,
        before: '[...results].sort(localeCompare).forEach(key => output.standard(key));',
        after: `const keys = [...results];
        const sortedKeys = keys.sort(localeCompare);
        for (const key of sortedKeys) {
            output.standard(key);
        }`,
    },
    {
        source: 'cli/lib/base-cmd.js:51',
        chains: 1,
        before: String.raw`if (line.length + paramUsage.length > wrapWidth) {
            results = [results, line].filter(Boolean).join('\n');
            line = '';
        }`,
        after: String.raw`const width = line.length + paramUsage.length;
        if (width > wrapWidth) {
            const parts = [results, line];
            const nonEmpty = parts.filter(Boolean);
            results = nonEmpty.join('\n');
            line = '';
        }`,
    },
    {
        source: 'PokerHandRangeRubyReact/backend/cdk-sample/lib/my-rails-fargate-stack.ts:67',
        chains: 1,
        before: `const parts = asset.imageUri.split("@")[0].split("/");
        const repoName = parts.slice(1, parts.length).join("/").split(":")[0];`,
        after: `const [imageName] = asset.imageUri.split("@");
        const parts = imageName.split("/");
        const pathParts = parts.slice(1, parts.length);
        const path = pathParts.join("/");
        const [repoName] = path.split(":");`,
    },
    {
        source: 'TddSqlLite/typescript/src/Database/Table.ts:33',
        chains: 1,
        before: `function transformDbToRows(existingData) {
            return existingData
                .filter((line) => line.length > 0)
                .map((line) => {
                    const parsed = JSON.parse(line);
                    return parsed.map((obj) => {
                        const row = new Row();
                        row.dynamicColumns = obj;
                        return row;
                    });
                });
        }`,
        after: `function rowOf(obj) {
            const row = new Row();
            row.dynamicColumns = obj;
            return row;
        }

        function transformDbToRows(existingData) {
            const lines = existingData.filter((line) => line.length > 0);
            const rows = lines.map((line) => {
                const parsed = JSON.parse(line);
                const lineRows = parsed.map(rowOf);
                return lineRows;
            });
            return rows;
        }`,
    },
    {
        source: 'recommendation-engine-products/index.js:58',
        chains: 2,
        before: `function genreNames(parsed) {
            return parsed.map((g) => g?.name).filter(Boolean).join(',');
        }`,
        after: `function genreNames(parsed) {
            const names = parsed.map((g) => g?.name);
            const knownNames = names.filter(Boolean);
            const joined = knownNames.join(',');
            return joined;
        }`,
    },
];
