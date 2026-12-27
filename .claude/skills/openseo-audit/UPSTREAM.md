# Upstream pin

| Field | Value |
|---|---|
| Source | https://github.com/every-app/open-seo |
| Path | `skills/seo-audit/` of plugin `openseo` |
| Commit | 326d05619022b6d31d6cf99f086730af4c6767bc |
| Tag | v0.1.38 |
| Plugin version | 1.0.41 |
| Vendored | 2026-12-26 |
| Synced by | by hand; no sync script |

## Modifications

### A1

`name: seo-audit` → `name: openseo-audit` (line 2 of `SKILL.md`; the `skill: "seo-audit"` save tag and the `openseo.so/docs/skills/seo-audit` URL are kept, because they identify the upstream skill to the OpenSEO service)

### A2

These lines are appended immediately before the closing `---` of the `SKILL.md` frontmatter:

```yaml
license: MIT
metadata:
  author: "Ben Senescu (OpenSEO)"
  source: "https://github.com/every-app/open-seo (326d05619022b6d31d6cf99f086730af4c6767bc, plugin v1.0.41)"
  adapted-by: "Juan Carlos Cadavid — jcadavid.com"
  adapted-for: "AKILI-SPECS (adapted; see NOTICE and UPSTREAM.md)"
  binding: conditional
  version: "1.0.41"
```

### A4

`description: "Audit a website` → `description: "Requires the OpenSEO MCP. Audit a website`

## Checksums

`sha256  path`, one line per file. The `upstream` block is of the upstream bytes; the `shipped` block is of the files in this folder (`UPSTREAM.md` cannot hash itself).

upstream

```text
96442ad63480e54d10ef05ea1e4d0739f87c7e33e58711b09f717dda0efb1b24  SKILL.md
c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06  LICENSE
```

shipped

```text
05429ce6a286bd308a2ff2d25bae83869c9b8810788d5717108e4a717dc97eec  SKILL.md
c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06  LICENSE
225b92f101c38092e160f504296d8c29dd105c643313a664724510d5bf94db47  NOTICE
```
