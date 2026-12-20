# Upstream pin

| Field | Value |
|---|---|
| Source | https://github.com/every-app/open-seo |
| Path | `skills/seo-report/` of plugin `openseo` |
| Commit | 90ec204eea64ac7ee6347f01ddd50f3c8edbd246 |
| Tag | v0.1.36 |
| Plugin version | 1.0.38 |
| Vendored | 2026-12-20 |
| Synced by | by hand; no sync script |

## Modifications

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

## Checksums

`sha256  path`, one line per file. The `upstream` block is of the upstream bytes; the `shipped` block is of the files in this folder (`UPSTREAM.md` cannot hash itself).

upstream

```text
084583fd91f0642b847972760d2c47d9110c606ab454785374ff36453afd7cc3  SKILL.md
c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06  LICENSE
```

shipped

```text
974f778104b17f8eea83ea424615a694cccac7e6e6d012be57b8fb73f4c896f2  SKILL.md
c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06  LICENSE
06a9e98d117d10d966052ab3cea79b15127de7ea6c4eca11d7ab83a3042d68b7  NOTICE
```
