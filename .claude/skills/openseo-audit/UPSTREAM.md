# Upstream pin

| Field | Value |
|---|---|
| Source | https://github.com/every-app/open-seo |
| Path | `skills/seo-audit/` of plugin `openseo` |
| Commit | 90ec204eea64ac7ee6347f01ddd50f3c8edbd246 |
| Tag | v0.1.36 |
| Plugin version | 1.0.38 |
| Vendored | 2026-12-20 |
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
  source: "https://github.com/every-app/open-seo (90ec204eea64ac7ee6347f01ddd50f3c8edbd246, plugin v1.0.38)"
  adapted-by: "Juan Carlos Cadavid — jcadavid.com"
  adapted-for: "AKILI-SPECS (adapted; see NOTICE and UPSTREAM.md)"
  binding: conditional
  version: "1.0.38"
```

### A4

`description: "Audit a website` → `description: "Requires the OpenSEO MCP. Audit a website`

## Checksums

`sha256  path`, one line per file. The `upstream` block is of the upstream bytes; the `shipped` block is of the files in this folder (`UPSTREAM.md` cannot hash itself).

upstream

```text
a1c18062ebb489332817d2ae1af497429d24591bbe448043acc369f5f99081db  SKILL.md
c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06  LICENSE
```

shipped

```text
25021351531604a098b22082d2ac5ed8ee700fb35a2a2a4fa915b9d047c734a6  SKILL.md
c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06  LICENSE
6d9298e1d1c57748522da3fee4bfd90162379f8ceba5b0fff93c555cda14daa8  NOTICE
```
