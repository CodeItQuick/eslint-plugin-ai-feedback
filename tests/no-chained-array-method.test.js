import { runRule } from './support/rule-tester.js';
import { cases } from './cases/no-chained-array-method.js';

runRule('readability/no-chained-array-method', {
    valid: [
        ...cases.map(({ source, after }) => ({ name: `after: ${source}`, code: after })),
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
        ...cases.map(({ source, chains, before }) => ({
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
