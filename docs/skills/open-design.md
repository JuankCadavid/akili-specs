# `open-design`

## Purpose

Guide to the OpenDesign MCP server for making a spec's mockup on a local-first design workspace: availability, the generation workflow, saving the output under the spec, privacy and setup.

Original AKILI-SPECS skill by Juan Carlos Cadavid — jcadavid.com (MIT). OpenDesign (`nexu-io/open-design`, Apache-2.0) is an independent project that the user installs. AKILI-SPECS is not affiliated with it and bundles nothing of it. The facts in the skill were checked against version 0.27.4.

Which design tool to use is decided in `impeccable-bridge` → `references/design-tools.md`.

## Use When

- The user or the brief names OpenDesign.
- A mockup must be made on a local-first tool, for example for confidential material.
- A spec's Visual Reference points at `docs/specs/<spec-path>/mockup/opendesign/`.

## Binding

`conditional`: loaded when the work makes or reads an OpenDesign mockup. A project without OpenDesign never needs it.

## What It Covers

| File | Content |
|---|---|
| `SKILL.md` | Availability, workflow, draft design systems, terminal states, saving, work with Impeccable, privacy, AKILI integration |
| `references/setup.md` | Per-agent setup, agent slugs, environment variables, connection check |
| `references/mcp-tools.md` | The 22 tools, the resources, example skills and plugins |

## With Impeccable

OpenDesign and Impeccable are complementary, not mutually exclusive: OpenDesign makes the prototype and its design system before implementation, and Impeccable audits and polishes the prototype HTML and the real application frontend.

## Privacy

Projects and BYOK keys stay on the user's machine. Product analytics and quality traces are on by default in OpenDesign and can be turned off. The model provider still sees the prompts. The skill carries the full rules.

## Best Paired Commands

- `/akili-propose` for the mockup of a change with a user interface.
- `/akili-specify` to read the saved mockup as visual context.
- `/akili-validate` for the UI conformance check.

## Source

- `../../.claude/skills/open-design/SKILL.md`
- `../../.claude/skills/open-design/references/setup.md`
- `../../.claude/skills/open-design/references/mcp-tools.md`
