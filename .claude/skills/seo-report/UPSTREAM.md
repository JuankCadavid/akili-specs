# Upstream pin

| Field | Value |
|---|---|
| Source | https://github.com/every-app/open-seo |
| Path | `skills/seo-report/` of plugin `openseo` |
| Commit | 326d05619022b6d31d6cf99f086730af4c6767bc |
| Tag | v0.1.38 |
| Plugin version | 1.0.41 |
| Vendored | 2026-12-26 |
| Synced by | by hand; no sync script |

## Modifications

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

## Checksums

`sha256  path`, one line per file. The `upstream` block is of the upstream bytes; the `shipped` block is of the files in this folder (`UPSTREAM.md` cannot hash itself).

upstream

```text
e8829c8b2030ca9694f289a32b2834841edae6e4ac2501668aff4cc6a3782f4c  SKILL.md
c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06  LICENSE
```

shipped

```text
9c5cccedace70c5396ae6f8260e43d25100f372fd6dac94197bc48632cb54228  SKILL.md
c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06  LICENSE
1e791468b8274a5acd5b9a52520cce11ce41dbbe4d9cea05b6b7e61bbcf07f04  NOTICE
```
