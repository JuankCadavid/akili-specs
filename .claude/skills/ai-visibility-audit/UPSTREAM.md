# Upstream pin

| Field | Value |
|---|---|
| Source | https://github.com/every-app/open-seo |
| Path | `skills/ai-visibility-audit/` of plugin `openseo` |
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

### A4

`description: Audit how a brand` → `description: Requires the OpenSEO MCP. Audit how a brand`

## Checksums

`sha256  path`, one line per file. The `upstream` block is of the upstream bytes; the `shipped` block is of the files in this folder (`UPSTREAM.md` cannot hash itself).

upstream

```text
03d18e44077e0072bc0768385c59b704a71e37c4704ec9eee01bd53dc3233651  SKILL.md
c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06  LICENSE
```

shipped

```text
22c5149cfea0c60e33a91cc75526cedaf3f520f7caa29ef5eff065b128c27232  SKILL.md
c23e0aa0cdc924726993ffc8eb96e5283a7e8aaa7e068f1200277eb6df0f0f06  LICENSE
6455e9d4217fb9df7cb2daf13d22da7b3b5d2379b954fced7acb56325cc8a005  NOTICE
```
