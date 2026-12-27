# Upstream pin

| Field | Value |
|---|---|
| Source | https://github.com/every-app/open-seo |
| Path | `skills/ai-visibility-audit/` of plugin `openseo` |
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

### A4

`description: Audit how a brand` → `description: Requires the OpenSEO MCP. Audit how a brand`

## Checksums

`sha256  path`, one line per file. The `upstream` block is of the upstream bytes; the `shipped` block is of the files in this folder (`UPSTREAM.md` cannot hash itself).

upstream

```text
d77494d7692cf43e4868c07edb9948b3ed71fbfb84370f871c3eddf445208234  SKILL.md
c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06  LICENSE
```

shipped

```text
1dda60885f36d3cdf3f13396c455c2bf26e79a02a7bbef18e8b4248ec83f07fe  SKILL.md
c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06  LICENSE
02676e9340e7fec839db2f51c5c86d8272d8593dcba209071bad72a4b45c62cb  NOTICE
```
