# OpenSEO with AKILI-SPECS

Connect the hosted OpenSEO MCP server once, and `/akili-seo` can add OpenSEO's audit to its Search Console audit. AKILI bundles four OpenSEO skills; the other eight are optional installs. Without the connection, `/akili-seo` runs as before, apart from one `OpenSEO: not connected` line in its report.

AKILI-SPECS is not affiliated with, endorsed by or sponsored by OpenSEO, every-app or Ben Senescu. OpenSEO is a separate, MIT-licensed project; AKILI vendors four of its skills with attribution (see `NOTICE` and `UPSTREAM.md` in each skill folder).

## Quick path

1. Add the OpenSEO MCP server to your host (next section).
2. Complete the OAuth prompt the first time an OpenSEO tool runs.
3. Check the connection for free (see [The free check](#the-free-check)).
4. Run `/akili-seo`. It detects the server by tool presence and asks once before spending credits.

## What OpenSEO is

OpenSEO gives an agent real SEO data (keywords, competitors, site audits, backlinks, rankings, Search Console and Analytics data, AI visibility) and guided workflows, so advice is grounded in your site. Upstream ships it as a plugin: twelve skills plus a hosted MCP server. You need an OpenSEO account. The plugin package is free and open source; hosted plans and usage credits are described at [openseo.so/pricing](https://openseo.so/pricing).

## Connect

The server is a public HTTP endpoint with OAuth. There is no API key to configure.

The host-neutral shape:

```json
{
  "mcpServers": {
    "openseo": {
      "type": "http",
      "url": "https://app.openseo.so/mcp"
    }
  }
}
```

| Host | What to do |
|---|---|
| Claude Code | `claude mcp add --transport http openseo https://app.openseo.so/mcp` |
| OpenCode, Antigravity, Codex, Cursor, Grok CLI, Grok Bot | Add the same HTTP server in that host's MCP settings. AKILI documents no per-host syntax, because it has not verified one. |

AKILI never writes an MCP config file for you. The first time an OpenSEO tool runs, follow the OAuth prompt to sign in and approve the connection.

**Self-hosting.** OpenSEO can also be [self-hosted](https://github.com/every-app/open-seo#self-hosting). See the upstream self-hosting guide for the server URL.

## The free check

To confirm the connection without using credits, ask your agent: "Use OpenSEO to check my connection and list my projects."

## Credits and data

| Topic | What happens |
|---|---|
| Credits | The OpenSEO audit and the AI visibility audit spend OpenSEO credits. |
| What leaves your machine | The domain you audit goes to OpenSEO, along with whatever the OpenSEO skills send it. |
| Consent | `/akili-seo` asks once, before the first OpenSEO call, and a routine pre-approval is never consent. |
| What AKILI writes to files | No OpenSEO OAuth token, account email, credit balance or report HTML. |

OpenSEO's own [privacy policy](https://openseo.so/privacy) and [terms](https://openseo.so/terms-and-conditions) govern what it does with the data.

## The 12 skills

OpenSEO's plugin includes twelve skills. AKILI bundles four of them.

| # | Skill | Bundled by AKILI | Where it comes from |
|---|---|---|---|
| 1 | `ai-prompt-research` | no | Upstream plugin or loose copy |
| 2 | `ai-visibility-audit` | **yes** | `akili install`, as `ai-visibility-audit` |
| 3 | `competitive-landscape` | no | Upstream plugin or loose copy |
| 4 | `competitor-analysis` | no | Upstream plugin or loose copy |
| 5 | `keyword-clustering` | no | Upstream plugin or loose copy |
| 6 | `keyword-research` | no | Upstream plugin or loose copy |
| 7 | `link-prospecting` | no | Upstream plugin or loose copy |
| 8 | `local-seo` | no | Upstream plugin or loose copy |
| 9 | `seo-audit` | **yes, renamed** | `akili install`, as `openseo-audit` |
| 10 | `seo-coach` | no | Upstream plugin or loose copy |
| 11 | `seo-project-setup` | **yes** | `akili install`, as `seo-project-setup` |
| 12 | `seo-report` | **yes** | `akili install`, as `seo-report` |

The rename: upstream `seo-audit` is renamed `openseo-audit` in AKILI, so it never collides with AKILI's own core `seo-audit` skill. The bundled copies are pinned to upstream commit `90ec204eea64ac7ee6347f01ddd50f3c8edbd246` (plugin v1.0.38).

## Install the other 8

Two routes. Pick one per skill.

| Route | How |
|---|---|
| Plugin | Install OpenSEO from your host's marketplace where upstream offers one (upstream names the Grok Bot and Cursor marketplaces). It brings all twelve skills and the server. |
| Loose | Copy a skill folder from the upstream repository at [github.com/every-app/open-seo](https://github.com/every-app/open-seo) into your host's skills folder. Do not copy `seo-audit`; the bundled `openseo-audit` already covers it. If you do copy it, name the folder and its `name:` field `openseo-audit`. |

The bundled four install with AKILI's other skills when you run `akili install`.

## Collisions and `--force`

On every host except Grok Bot, AKILI treats a folder named `seo-project-setup`, `openseo-audit`, `seo-report` or `ai-visibility-audit` as its own only when it holds `UPSTREAM.md`. Anything else with one of those names is a foreign copy, for example one you installed from the plugin. On Grok Bot, AKILI's ownership record decides instead; the install, update and `--force` outcomes below are the same.

| Command | A foreign copy of one of the four |
|---|---|
| `akili install` | Skipped whole, reported as `skip foreign`. Never overwritten. |
| `akili update` | Still skipped. Its bytes stay unchanged. |
| `akili install --force` | Replaced by AKILI's copy. |
| `akili doctor` | Reports the entry as `not AKILI's copy; not compared`. On Grok Bot it reports `FOREIGN` instead. |

Use `--force` only when you want AKILI's pinned copy in place of yours.

## How `/akili-seo` uses it

| Step | What happens |
|---|---|
| Detection | At Phase 0, by tool presence only, with no call. Present: it records `OpenSEO: connected`. Absent: it records `OpenSEO: not connected`, asks nothing, and the run goes on. |
| Consent | One question, once. It offers the OpenSEO audit and, as a separate choice, the AI visibility audit on top of it, never alone. It says both spend credits and send the domain to OpenSEO. |
| 2C.1 Connection | `whoami`, the first OpenSEO call, only after consent. If it fails, finish the OAuth prompt; the run continues without the bridge. |
| 2C.2 Project | `list_projects`, matched by domain. No match loads `seo-project-setup`. |
| 2C.3 Audit | Loads `openseo-audit`, which saves its report through `seo-report`. |
| 2C.4 AI visibility | Only if you chose it: loads `ai-visibility-audit`. |
| 2C.5 Merge | Each move is classified as repo-actionable or off-repo, and a move that repeats an earlier audit finding is listed once. |

The result lands in section 14 of the report, "OpenSEO Findings". Off-repo actions (third-party pages, backlinks and outreach, business listings, the AI visibility tracker, OpenSEO project settings) are listed only there and are never in the implementation prompt. A failure such as OAuth not completed, an exhausted credit balance or a server error never stops `/akili-seo`: it records the state and completes the remaining phases.
