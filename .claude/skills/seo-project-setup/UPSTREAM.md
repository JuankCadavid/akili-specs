# Upstream pin

| Field | Value |
|---|---|
| Source | https://github.com/every-app/open-seo |
| Path | `skills/seo-project-setup/` of plugin `openseo` |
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

### A3

the first `` `seo-audit` `` on upstream line 159 (line 167 of the shipped `SKILL.md`) → `` `openseo-audit` `` (the cross-reference to the renamed skill; no other occurrence changes)

## Checksums

`sha256  path`, one line per file. The `upstream` block is of the upstream bytes; the `shipped` block is of the files in this folder (`UPSTREAM.md` cannot hash itself).

upstream

```text
88b3e255c15c40ee49f5367d1dd41767ae3d54129d811e3151ae67eb8d62ca94  SKILL.md
c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06  LICENSE
```

shipped

```text
c9812051ca330222bda9ad6b94a040e93dd9d5f4cdfb283a49cadb699bced6f1  SKILL.md
c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06  LICENSE
fb2e66852a136e7de0b16448e1f1d8a093910308e43c993178f3a54fde5cd3d2  NOTICE
```
