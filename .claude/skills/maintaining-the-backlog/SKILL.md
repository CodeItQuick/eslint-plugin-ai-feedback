---
name: maintaining-the-backlog
description: Use when jira.md needs work rather than the code — reconciling a ticket status against what is actually on disk, filing a ticket for a defect or need found mid-task, writing or splitting the stories of an epic, marking something done or skipped, or answering "what is left". Also use when a ticket claims Done and the code disagrees, or when planning off the backlog and its statuses cannot be trusted.
---

# Maintaining the Backlog

## Overview

`jira.md` is the only description of what this project still owes. It drifts in two directions. A ticket stays open
after the work ships, or a ticket says Done while it fails its own acceptance criteria.

The drift is structural. Each ticket is written in two places: a heading with a `**Status:**` field, and a row in the
summary table. Nothing keeps the two together. `scripts/validate-backlog.mjs` compares them.

The script compares the file with itself. It cannot tell if a status matches the code. That check is the judgment half
of this skill, and it is where a backlog goes wrong most often.

This skill came from the `trivia-dota-2` project. Its examples (QUIZ-nnn) are from that backlog.

## When to Use

- "Mark AIF-7 done", "is this ticket done", "what is left"
- A defect or a missing capability turns up mid-task, and it needs a ticket, not a fix
- An epic needs stories, or its stories need a new split
- Before planning off the backlog, because its statuses are claims and not facts

Not for: the work that a ticket describes.

## Scope

**In:** `jira.md`: ticket status, new tickets, statuses checked against the code, and the `Shipped:` and skip notes
that make a status readable later.

**Out:** the work that a ticket describes, and priority across epics. Priority is an argument that ages, so do not
put it in a field that looks permanent.

## Ticket format

The validator reads this shape. A ticket that does not use it is not counted.

```markdown
### AIF-31 · Report a comparison inside && in no-folded-comparison
**Type:** Bug | **Priority:** P2 | **Status:** ✅ Done
**Discovered by:** rule-findings.md | **Depends on:** AIF-2

What is wrong, where it was found, and what it costs.

**Acceptance criteria**

- ...

**Shipped:** rules/no-folded-comparison.js, commit 1a2b3c4, 3 new invalid cases.
```

The summary table has 4 cells after the ID. The last cell is `Complete?`:

```markdown
| ID | Title | Epic | Priority | Complete? |
|----|-------|------|----------|-----------|
| AIF-31 | Report a comparison inside && in no-folded-comparison | E1 Rule fixes | P2 | Yes |
```

## Invariants

Check them with `node .claude/skills/maintaining-the-backlog/scripts/validate-backlog.mjs`.

- **Each ticket has a heading and a summary row, and the two agree.** Change both or neither.
- **A status is a claim about the code.** Check it against the code. Never take it from a memory, a commit message,
  or a plan that said the work would be done.
- **Ticket IDs are chronological, and they are never renumbered.** Commits, notes and skills refer to IDs. A new
  ticket takes the `Next free id` that the script prints, whatever its epic.
- **A ticket found mid-task is filed, not fixed.** An unrelated fix in the current change makes the diff hard to
  review.
- **A status change can change other files.** If a written plan or `CLAUDE.md` names the ticket, update it in the
  same task.

## Statuses

There are three states. No `Status:` field is the third state.

| Ticket heading | Table cell | Means |
|---|---|---|
| no `Status:` field | `No` | Open |
| `**Status:** ✅ Done` | `Yes` | Shipped, and checked against the code |
| `**Status:** ⏭️ Skipped` | `Skipped` | Not to be done |

**Skipped carries a dated note and a condition to reopen it.** For example: "Skipped 2026-08-29. Not wanted yet.
Revisit when more than one person commits." A skip with no condition looks like an oversight six months later.

**Done carries a `**Shipped:**` note.** It gives what landed: the paths, the commit, and the test or lint result.

## Splitting

> Task decomposition is splitting work by the activities required to complete it. Value decomposition is splitting
> work by smaller usable outcomes that still provide value, feedback, learning, and risk reduction.

From *Are You Splitting Stories or Just Splitting Tasks?* (2026-05-30) and *Story Splitting: A Practical Look*
(2026-06-04).

**Each new ticket must pass this test.** Name what is usable, testable or decided when this ticket alone is done. If
the answer is "nothing until the next ticket lands", the ticket is half a story. A split must reduce risk, give
feedback, let a decision come sooner, or give something testable.

**SPIDR** helps you find the seam. It is not a set of categories to file tickets under.

| | Split by |
|---|---|
| **S**pike | A question, where the output is the answer |
| **P**ath | One route through a workflow, before the others |
| **I**nterface | One way in, before the rest |
| **D**ata | A subset, before the whole |
| **R**ules | Progressive logic, the simplest case first |

**Split vertically, not by component.** A slice must look like an iteration, not like one piece of a puzzle.

An example from this repository: a story that only builds a test harness for later stories is a component split.
Nothing uses the harness until the first rule moves into it. Put the harness and the first rule in one story. Then
the first story already checks real afters.

**Small is not the rule. Usable is the rule.**

## Process

Do **one activity at a time**: reconcile tickets, or file new tickets. A diff that does both is hard to review,
because a new ticket and a status change argue for each other.

### 1. Run the validator

```bash
node .claude/skills/maintaining-the-backlog/scripts/validate-backlog.mjs
```

It prints the internal failures, the Done tickets with no `Shipped:` note, possible layer splits, and the next free
ID. Fix the internal failures first. They are mechanical, and they hide the real problems.

### 2. Check a status against the code, not the table

For each ticket whose status is in question, look at the code:

```bash
ls rules/ tests/cases/
node --test tests/<rule>.test.js
npx eslint .
git log --oneline -- <a path that the ticket names>
```

Read the acceptance criteria of the ticket, and check each one. **Shipped is not the same as done.** A ticket whose
criteria are not met is open, whatever landed.

### 3. Write the change

For a reconciliation: update the heading and the table row together. Add a `Shipped:` note that records what is on
disk.

For a new ticket: take the next free ID, put the ticket in its epic, and add its row at the end of the summary table.
Give it **provenance**: what found it, and what it costs. "The rule reports a local variable named fetch, found in
sveltejs/kit" ends an argument. "Improve no-network-in-test" starts one.

**Read the line ending of `jira.md` before a multi-line edit.** Git converts line endings on checkout
(`core.autocrlf=true`), so the ending on disk depends on the machine. A multi-line pattern with the wrong ending
matches nothing, and the edit looks applied when it is not. A single-line table row is safe with either ending.

### 4. Run the validator again, and stop

Report what changed, and which statuses you checked against the code. **Do not start the work of a ticket in this
pass.** The default result is a correct backlog and nothing else.

## Common Mistakes

- **Trusting the summary table.** It is a view, not the source.
- **Marking a ticket done from the commit that closed it.** The commit says what was intended. Only the code settles
  it.
- **Updating the heading and not the row, or the reverse.** The validator catches this. Run it.
- **Assuming a line ending for `jira.md`.** The pattern fails silently.
- **Filing a ticket with no provenance.**
- **Renumbering or reusing an ID to keep an epic tidy.**
- **Fixing the defect that you came to file.** The ticket exists so that the fix gets its own diff and review.
- **Marking done without a `Shipped:` note.**
- **Splitting by layer.** Harness then rule, schema then endpoint. The first half can only be checked by building the
  second half, so it ships without review.
- **Splitting by activity.** "Design X", then "implement X", then "choose the library for X" are steps of one story
  with three ticket numbers. The validator cannot see this split. Only the value test catches it.
- **Treating the SPIDR letter as the point.** A ticket that delivers nothing alone is wrong, whatever its letter.
