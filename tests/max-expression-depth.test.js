import { runRule } from './support/rule-tester.js';
import { cases } from './cases/max-expression-depth.js';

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
