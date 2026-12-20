# Session Memory

**Use:** every video work session in `/akili-execute`, and `/akili-resume` for a `Deliverable: video` spec. The record lives in the spec's own `execution.md`; no new file type exists for it.

## Rules

1. **Append only.** A session adds `## Session <n> — <YYYY-MM-DD>` sections and never edits one in place. Write the first one as soon as the session makes a decision; later notes from the same session are further sections with the same `<n>`, so an interrupted session still leaves its trail.
2. **Task entries are untouched.** Session sections sit between them; they never move, merge or rewrite a task entry, and a reader looking for task entries skips `## Session` headings.
3. **Resuming** starts from the sections that carry the highest `<n>`: report their *Left open* lines first, then open the task entries they mention.
4. **Money** is written as the provider bills it, against the cap the owner approved. A figure that is only an estimate says so and never replaces the billed one.

## Section skeleton

```markdown
## Session <n> — <YYYY-MM-DD>
**Left open:** what this session hands to the next one.
**Spend:** <service>: <billed amount> of <approved cap>.
**Decisions:** one line per shot, cut, cue or voice choice, each ending with its reason; prefix with ? any a reviewer might question.
**Aim:** what this session tried to achieve, in a paragraph.
**Inherited:** items received from the previous session, and whether each is now closed.
```
