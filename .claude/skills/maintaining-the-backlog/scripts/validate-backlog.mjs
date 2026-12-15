#!/usr/bin/env node
// Checks jira.md's internal consistency: every ticket appears in both the body
// and the summary table, with the same status, and every dependency resolves.
//
//   node validate-backlog.mjs [jira.md]
//
// It cannot check a status against the code — that is the judgment half, and it
// is where the backlog actually goes wrong. This only catches the half that is
// countable: a ticket updated in one place and not the other.

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const TICKET_HEADING = /^### (AIF-\d+) · (.+?)\s*$/;
const META_LINE = /^\*\*Type:\*\*/;
const STATUS_FIELD = /\*\*Status:\*\*\s*(?:[^\s|]+\s*)?(Done|Skipped)/i;
const DEPENDS_LINE = /^\*\*Depends on:\*\*\s*(.+?)\s*$/;
const TABLE_ROW = /^\|\s*(AIF-\d+)\s*\|(.+)\|\s*$/;

/** The body tickets: id, title, declared status, dependencies. */
export function parseTickets(text) {
    const lines = text.split(/\r?\n/);
    const tickets = [];

    for (let i = 0; i < lines.length; i++) {
        const heading = lines[i].match(TICKET_HEADING);
        if (!heading) continue;

        const [, id, title] = heading;
        const ticket = { id, title, status: 'No', dependsOn: [], line: i + 1, hasShipped: false };

        // Metadata sits in the two lines under the heading; the Shipped note,
        // where present, is anywhere before the next ticket.
        for (let j = i + 1; j < lines.length; j++) {
            if (TICKET_HEADING.test(lines[j])) break;
            if (/^## /.test(lines[j])) break;

            if (META_LINE.test(lines[j])) {
                const status = lines[j].match(STATUS_FIELD);
                if (status) ticket.status = status[1][0].toUpperCase() + status[1].slice(1).toLowerCase();
            }
            const depends = lines[j].match(DEPENDS_LINE);
            if (depends) {
                ticket.dependsOn = [...depends[1].matchAll(/AIF-\d+/g)].map(m => m[0]);
            }
            if (/^\*\*Shipped:\*\*/.test(lines[j])) ticket.hasShipped = true;
        }

        tickets.push(ticket);
    }

    return tickets;
}

/** The summary table rows: id and the Complete? cell. */
export function parseTable(text) {
    const rows = [];

    for (const line of text.split(/\r?\n/)) {
        const match = line.match(TABLE_ROW);
        if (!match) continue;

        const cells = match[2].split('|').map(cell => cell.trim());
        rows.push({ id: match[1], complete: cells[cells.length - 1] ?? '', cellCount: cells.length });
    }

    return rows;
}

/**
 * The shape of a layer split: a ticket that exactly one other ticket depends
 * on, and that depends on nothing itself. That is the bank-then-quiz,
 * schema-then-endpoint pattern, where the first half can only be verified by
 * building the second.
 *
 * It is a warning, not a failure — the shape is suggestive, not conclusive.
 * And it misses the other common case entirely: an activity split whose halves
 * both have several dependents (QUIZ-026/027 in trivia-dota-2) looks perfectly normal here.
 * Only the value test in the skill catches that one.
 */
export function layerSplitWarnings(tickets) {
    const dependents = new Map();
    for (const ticket of tickets) {
        for (const dependency of ticket.dependsOn) {
            dependents.set(dependency, [...(dependents.get(dependency) ?? []), ticket.id]);
        }
    }

    return tickets
        .filter(ticket => ticket.dependsOn.length === 0 && (dependents.get(ticket.id) ?? []).length === 1)
        .map(ticket =>
            `${ticket.id}: only ${dependents.get(ticket.id)[0]} depends on this, and it depends on nothing — ` +
            `possible layer split, check it delivers something usable alone`,
        );
}

/** Body status maps onto the table's Complete? column. */
function expectedCell(status) {
    if (status === 'Done') return 'Yes';
    if (status === 'Skipped') return 'Skipped';
    return 'No';
}

export function checkBacklog(text) {
    const failures = [];
    const warnings = [];

    const tickets = parseTickets(text);
    const rows = parseTable(text);

    const byId = new Map();
    for (const ticket of tickets) {
        if (byId.has(ticket.id)) {
            failures.push(`${ticket.id}: defined twice (lines ${byId.get(ticket.id).line} and ${ticket.line})`);
        }
        byId.set(ticket.id, ticket);
    }

    const rowById = new Map();
    for (const row of rows) {
        if (rowById.has(row.id)) failures.push(`${row.id}: two summary-table rows`);
        rowById.set(row.id, row);

        if (row.cellCount !== 4) {
            failures.push(`${row.id}: summary row has ${row.cellCount} cells after the ID, expected 4`);
        }
    }

    for (const ticket of tickets) {
        const row = rowById.get(ticket.id);
        if (!row) {
            failures.push(`${ticket.id}: has a ticket but no summary-table row`);
            continue;
        }

        const expected = expectedCell(ticket.status);
        if (row.complete !== expected) {
            failures.push(
                `${ticket.id}: ticket says ${ticket.status === 'No' ? 'open' : ticket.status}, ` +
                `table says "${row.complete}" (expected "${expected}")`,
            );
        }

        for (const dependency of ticket.dependsOn) {
            if (!byId.has(dependency)) {
                failures.push(`${ticket.id}: depends on ${dependency}, which has no ticket`);
            }
        }

        if (ticket.status === 'Done' && !ticket.hasShipped) {
            warnings.push(`${ticket.id}: done, but records no **Shipped:** note saying what landed`);
        }
    }

    for (const row of rows) {
        if (!byId.has(row.id)) failures.push(`${row.id}: in the summary table with no ticket above`);
    }

    warnings.push(...layerSplitWarnings(tickets));

    return { failures, warnings, tickets, rows };
}

/** The next free id, so a new ticket does not reuse or skip one. */
export function nextId(tickets) {
    const highest = tickets.reduce((max, t) => Math.max(max, Number(t.id.slice(4))), 0);
    return `AIF-${highest + 1}`;
}

export function main(argv) {
    const path = argv[2] ?? 'jira.md';
    const text = readFileSync(path, 'utf8');
    const { failures, warnings, tickets } = checkBacklog(text);

    const counts = { Done: 0, Skipped: 0, No: 0 };
    for (const ticket of tickets) counts[ticket.status]++;

    console.log(`Backlog: ${path}`);
    console.log(`Tickets: ${tickets.length}   done ${counts.Done}   skipped ${counts.Skipped}   open ${counts.No}`);
    console.log(`Next free id: ${nextId(tickets)}`);

    if (warnings.length) {
        console.log(`\nWarnings (${warnings.length}):`);
        for (const warning of warnings) console.log(`  ${warning}`);
    }
    if (failures.length) {
        console.log(`\nFailures (${failures.length}):`);
        for (const failure of failures) console.log(`  ${failure}`);
        return 1;
    }

    console.log('\nBacklog is internally consistent.');
    console.log('This says nothing about whether a status matches the code. Check that by hand.');
    return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(main(process.argv));
