# `migration-safety`

## Purpose

Six structural traps that make database migrations pass on the developer's
machine but fail on clean databases, other branches, production, or future
checkouts. The skill teaches agents **how to write and review migrations that
are safe everywhere**, not just on the database they were tested on.

It fills the gap between `software-architect` (designs the schema) and
`systematic-debugging` (diagnoses a failed migration). Neither tells the agent
what makes a migration safe *before* it ships.

## Use When

- A task adds, alters, or drops a database table or column.
- A task seeds or backfills data via a migration tool.
- A Reviewer is reviewing a migration diff.
- A Tester is designing tests for a schema change.
- A Leader is decomposing a task that includes schema changes.
- The design includes a NOT NULL constraint on an existing table.

## Patterns

| ID | Pattern | One-line check |
|---|---|---|
| MS-1 | Assumed-Row Dependency | Grep for literal IDs; each is a dependency on a row that may not exist |
| MS-2 | Backfill-Before-Constraint | NOT NULL on a column with existing NULLs? Backfill first |
| MS-3 | FK Ordering Violation | INSERT/DROP order respects FK dependencies? |
| MS-4 | Non-Idempotent DDL | Can this run twice without error? |
| MS-5 | Schema-and-Seed Entanglement | DDL + DML in one migration? Consider separating |
| MS-6 | Naming Collision | Timestamp from real clock, not invented? |

## Recurrence Data

Patterns validated across 8+ AKILI-driven specs over 6 months of production
use on a large Java monolith (2026-06 to 2026-12). Each pattern was discovered
independently, recurred across 1–4 specs, and caused either a deploy failure,
a HALT, or silent data inconsistency. The patterns are tool-agnostic: each has
equivalents in Liquibase, Alembic, Prisma Migrate, Rails Migrations, and
Django Migrations.

## Best Paired Commands

- `/akili-specify` Step 2.2 (writing `design.md`) — MS-1, MS-2, MS-3, MS-5: design the migration shape; each risk is a Falsifier.
- `/akili-specify` Phase 3 (Step 3.2) — MS-5, MS-6: task decomposition and branch coordination.
- `/akili-execute` (Implementer) — all patterns apply at the moment of writing.
- `/akili-execute` (Reviewer) — MS-1, MS-2, MS-3, MS-4: grep-verifiable checks on the diff.
- `/akili-test` — a Falsifier for a migration is a clean database with only prior migrations applied.

## Wiring

Not yet wired: no command or persona text loads this skill today. A
follow-up maintainer spec will add it to `leader.md`'s skill-decision rule,
so the `/akili-execute` Leader assigns it per migration task the way it
assigns `tdd`. Until then it is a documented exception to the
wiring-in-the-same-change rule in [Skill Governance](governance.md).

## Source

- `../../.claude/skills/migration-safety/SKILL.md`
