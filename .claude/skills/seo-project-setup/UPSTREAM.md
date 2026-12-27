# Upstream pin

| Field | Value |
|---|---|
| Source | https://github.com/every-app/open-seo |
| Path | `skills/seo-project-setup/` of plugin `openseo` |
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
e1013d64ce771c8035e5452dc5c516d599fa39eaa79b4e386ff800f508b33532  SKILL.md
c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06  LICENSE
1084717218491dbded4a4edace512b33c181108ad2f669886845de79f9d7ab97  NOTICE
```
