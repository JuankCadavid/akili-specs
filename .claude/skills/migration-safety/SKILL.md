---
name: migration-safety
description: >-
  Trigger: database migration, schema change, ALTER TABLE, new column,
  new table, seed data, Flyway, Liquibase, Alembic, Prisma Migrate,
  Rails migration, Django migration, backfill, DROP COLUMN, NOT NULL.
  Six structural traps that make database migrations pass on the
  developer's machine but fail on clean databases, other branches,
  production, or future checkouts.
license: MIT
metadata:
  author: "Kenji Tanaka — CGIAR (Alliance of Bioversity International and CIAT)"
  binding: conditional
  version: "1.0"
  inspired-by:
    - "Evolutionary Database Design (Martin Fowler)"
    - "Flyway Best Practices (Red Gate)"
---

# Migration Safety

A database migration that works on the developer's machine is not a safe
migration. It also runs on clean databases, on other branches, on other
repositories that share the schema, and months later on a fresh checkout.
Every pattern in this skill exists because a migration that passed locally
caused a failure somewhere else.

## Guiding principle

> A migration is safe when it produces the correct result on **any** database
> that has applied every prior migration in sequence, regardless of which
> rows, seed data, or application state that database holds.

The guiding question before approving a migration: **would this produce the
same result on a database that has never been touched by a human?**

---

## The six patterns

### MS-1: Assumed-Row Dependency

A migration that references a specific row by ID (`WHERE id = 45`,
`INSERT ... VALUES (45, ...)`) assumes that row exists. On a clean database,
a different branch, or a fork of the repository, it may not.

**The check:** grep the migration for literal numeric IDs. Each one is a
dependency. If the row is not created by a prior migration in the same
sequence, the reference is unsafe.

**Guidance:** prefer `WHERE column = 'known_value'` over `WHERE id = N`.
When an ID is unavoidable, make a missing row fail loudly: assert the row
exists before the change, or check the affected-row count afterwards and
abort when it is zero (the tool's precondition feature, a check in a
code-based migration, or a statement that errors on no match). Document
which migration creates the referenced row. A guard that skips the
statement when the row is absent (`IF EXISTS`, a subquery that matches
nothing) is only for skips you intend: it keeps a zero-row UPDATE silent,
which is the outcome this pattern warns about. Plain MySQL migration SQL
has no `IF EXISTS` control flow outside stored programs.

| Recurrence | Worst outcome |
|---|---|
| Observed in 4 specs | Silent data loss: an UPDATE matched zero rows |

---

### MS-2: Backfill-Before-Constraint

Adding a `NOT NULL` constraint to a column that already has rows with
`NULL` values fails. Adding a column with `NOT NULL` and no `DEFAULT` to a
table that has rows depends on the engine: PostgreSQL, SQL Server and
SQLite reject it, while MySQL (outside strict handling of this case)
accepts it and silently fills each existing row with the type's implicit
default (`0`, `''`, a zero date). The loud failure and the silent wrong
value are both this pattern: backfill explicitly instead of relying on
either.

**The check:** before any `NOT NULL` addition, ask: does the table have
rows? If the answer is "it depends on the environment," the migration
needs a backfill step *before* the constraint.

**Guidance:** consider splitting into two migrations: (1) add the column
as nullable, backfill existing rows with explicit values; (2) add the NOT
NULL constraint. This makes each step independently reversible.

| Recurrence | Worst outcome |
|---|---|
| Observed in 3 specs | Deploy blocked: ALTER TABLE failed on production |

---

### MS-3: FK Ordering Violation

An `INSERT` that references a foreign key to another table fails if the
referenced row does not exist yet. A `DROP TABLE` that is referenced by a
foreign key in another table fails if the referencing table still exists.

**The check:** for INSERTs, verify that every FK target is created by a
prior statement in the same migration or a prior migration. For DROPs,
verify that referencing tables are dropped first (reverse dependency order).

**Guidance:** when a migration touches multiple related tables, prefer
explicit ordering over relying on the tool's execution order. Document
the dependency chain in a comment.

| Recurrence | Worst outcome |
|---|---|
| Observed in 2 specs | Migration failed mid-sequence, leaving partial state |

---

### MS-4: Non-Idempotent DDL

Running the same migration twice — after a failed partial run, a retry,
or an accidental re-execution — produces an error: `Table already exists`,
`Column already exists`, `Duplicate key`.

**The check:** can this migration run twice without error? `CREATE TABLE`
without `IF NOT EXISTS`, `ALTER TABLE ADD COLUMN` without checking if the
column exists, `INSERT` without `ON DUPLICATE KEY` or `ON CONFLICT`.

**Guidance:** prefer idempotent forms where the tool supports them. When
the tool does not (some ORMs generate non-idempotent DDL), document the
assumption and consider a guard wrapper.

| Recurrence | Worst outcome |
|---|---|
| Observed in 3 specs | Dev environment stuck: migration refused to re-run after a partial failure |

---

### MS-5: Schema-and-Seed Entanglement

A single migration that mixes DDL (CREATE, ALTER, DROP) with DML
(INSERT, UPDATE, DELETE) has two failure modes and one rollback path.
A schema change that fails leaves the seed data unapplied; a seed that
fails leaves the schema change applied but inconsistent.

**The check:** does this migration do both structural and data changes?
If yes, consider whether they can be separated.

**Guidance:** prefer separate migrations for schema changes and seed data.
This makes rollback and debugging straightforward: a failed seed does not
require reverting a schema change. When separation is impractical (the seed
depends on the new schema and must be atomic), document the coupling.

| Recurrence | Worst outcome |
|---|---|
| Observed in 2 specs | Rollback confusion: reverting the migration dropped the column AND the seed data, losing the backfill |

---

### MS-6: Naming Collision

Two developers on different branches create migrations with sequential
numbers or the same timestamp. When both branches merge, the tool sees
a conflict or runs them in the wrong order.

**The check:** does the naming scheme use real clock timestamps (not
invented ones) and include enough precision to avoid collisions?

**Guidance:** use the system clock at creation time (`date +%Y%m%d%H%M%S`
or the tool's generator). Never copy a timestamp from another migration
or invent one to fit a sequence. When working in parallel branches,
expect and resolve naming collisions at merge time.

| Recurrence | Worst outcome |
|---|---|
| Observed in 1 spec; applied as a standing check in all subsequent specs | Two migrations with the same version number; tool refused to run either |

---

## Quick Reference

| ID | Pattern | One-line check | Risk |
|---|---|---|---|
| MS-1 | Assumed-Row Dependency | Grep for literal IDs; each is a dependency on a row that may not exist | Data loss / silent no-op |
| MS-2 | Backfill-Before-Constraint | NOT NULL on a column with existing NULLs? Backfill first | Deploy failure |
| MS-3 | FK Ordering Violation | INSERT/DROP order respects FK dependencies? | Partial migration state |
| MS-4 | Non-Idempotent DDL | Can this run twice without error? | Stuck environment |
| MS-5 | Schema-and-Seed Entanglement | DDL + DML in one migration? Consider separating | Rollback confusion |
| MS-6 | Naming Collision | Timestamp from real clock, not invented? | Merge conflict |

---

## AKILI-SPECS Integration

This skill is `conditional`. It loads when a task involves database schema
or data changes. It is not yet wired into command or persona text: a
follow-up maintainer spec will add it to `leader.md`'s skill-decision rule,
so the `/akili-execute` Leader can assign it per task the way it assigns
`tdd`. It does not set gate rules — the Leader and the commands
own the gates. These are the moments where the patterns are most valuable.

| AKILI moment | Patterns to consider |
|---|---|
| `/akili-specify` Step 2.2 — writing a `design.md` that includes schema changes | MS-1, MS-2, MS-3, MS-5: design the migration shape before writing it. Each risk is a Falsifier: "this migration run on a clean database with no seed data" |
| `/akili-specify` Phase 3 (Step 3.2) — task decomposition | MS-5: a task that mixes schema + seed might be better as two tasks. MS-6: parallel branches each producing a migration benefit from a collision-avoidance note |
| `/akili-execute` — Implementer writes a migration | All patterns apply. The Implementer's completion report benefits from noting which patterns were checked |
| `/akili-execute` — Reviewer reviews a migration diff | MS-1 (grep for literal IDs), MS-2 (NOT NULL without backfill), MS-3 (FK order), MS-4 (idempotency). The Reviewer can cite these by ID |
| `/akili-test` — Tester designs migration tests | A Falsifier for a migration is a clean database with only prior migrations applied — no seed data, no manual inserts |

**Existing skills this builds on:**

- `software-architect`: the schema design that leads to a migration comes
  from the architect's decision spine. This skill picks up where that design
  becomes a migration file.
- `systematic-debugging`: when a migration fails, root-cause investigation
  follows the debugging skill's phases. MS-1 and MS-3 are the most common
  root causes.
- `verification-anti-patterns` AP-1 (Scoped Enumeration): "did I find all
  the tables that depend on this column?" is a scoped enumeration check.
  AP-7 (Silence-as-Absence): a migration that runs without error on a
  populated database says nothing about its behavior on a clean one.

---

## Recurrence Data

These patterns were validated across 8+ AKILI-driven specs over 6 months
of production use on a large Java monolith using Flyway and MySQL
(2026-06 to 2026-12). Each pattern was discovered independently and caused
either a deploy failure, a HALT, or silent data inconsistency. The patterns
are tool-agnostic: each has equivalents in Liquibase, Alembic, Prisma
Migrate, Rails Migrations, and Django Migrations.

| Pattern | Observed recurrence |
|---|---|
| MS-1 Assumed-Row Dependency | 4 specs |
| MS-2 Backfill-Before-Constraint | 3 specs |
| MS-3 FK Ordering Violation | 2 specs |
| MS-4 Non-Idempotent DDL | 3 specs |
| MS-5 Schema-and-Seed Entanglement | 2 specs |
| MS-6 Naming Collision | 1 spec (failure); standing check in all subsequent specs |
