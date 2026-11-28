English | [简体中文](./README.zh-CN.md)

# agy-kit

**Modular Antigravity Starter Kit — install only what you need:** low-context skill routing, token-saving AST skills, `pstack` engineering workflows, non-invasive native-theme Chinese UI + live metrics capsule, and a pure read-only Token Usage & Activity Heatmap dashboard.

## Optional Modules

| Module ID | Purpose | Upstream / Credit | License |
| --- | --- | --- | --- |
| `skill-router` | Low-context `PreInvocation` skill router, 0-token UI recommendations, staleness audit, 3-tool MCP | [`chihenho/agy-skill-router`](https://github.com/chihenho/agy-skill-router) | MIT |
| `tokless` | `code-skeleton` & `token-audit` skills installed off-prompt into `~/.gemini/skill-vault` | [`chihenho/agy-tokless-skills`](https://github.com/chihenho/agy-tokless-skills) wrapping [`daoif/tokless`](https://github.com/daoif/tokless) | MIT |
| `pstack` | `poteto-mode`, 22 playbooks, and 24 engineering principles adapted for Antigravity (EN/ZH) | [`chihenho/pstack-antigravity`](https://github.com/chihenho/pstack-antigravity) adapting [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack) | MIT |
| `ui-zh-capsule` | Native Antigravity light/dark theme + 1,860+ Chinese UI translations (incl. `/` fuzzy menu) + live `tok/s` & context capsule (zero `app.asar` modification) | [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) + [`Antigravity-Chinese-Localization`](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization) | MIT |
| `usage-dashboard` | Pure read-only local `transcript.jsonl` analyzer generating a self-contained HTML dashboard (5-level heatmap, model breakdown, cache hit rate, est. API cost) | Design inspired by [`elviscjn-cjn/antigravity-context-viewer`](https://github.com/elviscjn-cjn/antigravity-context-viewer) | MIT |
| `gflow` | Google Flow CLI, 29-tool MCP server (`gflow mcp run`), and vault skills (`gflow-cli`, `video-production`) for Veo & Imagen / Nano Banana | [`ffroliva/gflow-cli`](https://github.com/ffroliva/gflow-cli) | MIT |
| `colab` | Official Google Colab CLI (macOS/Linux/WSL2) + `colab-operator` vault skill for headless GPU/TPU sessions via OAuth2 (no GCP required) | [`googlecolab/google-colab-cli`](https://github.com/googlecolab/google-colab-cli) | Apache-2.0 |

## Presets

- `minimal`: `skill-router`, `tokless`
- `standard` *(recommended)*: `skill-router`, `tokless`, `ui-zh-capsule`, `usage-dashboard`
- `full`: `skill-router`, `tokless`, `pstack`, `ui-zh-capsule`, `usage-dashboard`
- `creative`: `skill-router`, `tokless`, `gflow`, `colab`

---

## Quick Start

### Option 1: 1-Paste Prompt in Antigravity

```text
Please set up https://github.com/chihenho/agy-kit for my Antigravity:
Follow INSTALL_FOR_AGENTS.md in the repo (let me pick modules or use `--profile standard`), run the installer, verify via `status` and GetAllPlugins RPC (filtered), and give me the installed plugin links and usage dashboard link.
```

### Option 2: CLI (Interactive or Flag-Driven)

```bash
# Interactive wizard (pick preset or individual modules)
npx -y agy-kit install

# Or non-interactive with a preset / custom module list
npx -y agy-kit install --profile standard --lang zh
npx -y agy-kit install --modules gflow,colab --lang en
npx -y agy-kit install --modules skill-router,usage-dashboard --lang en
npx -y agy-kit install --profile full --dry-run
```

> **Media & Colab first-time login notes**:
> - `gflow`: run `gflow auth login --browser chrome` once to sign in to Google Flow (existing entries in `~/.gemini/config/mcp_config.json` are preserved untouched).
> - `colab`: run `colab usage` once (`--auth=oauth2` is the default; no GCP project required) and paste the browser auth code. On native Windows, `agy-kit` detects existing `colab.exe` or syncs the `colab-operator` skill with a WSL2 install note.

### Day-to-Day Commands

```bash
agy-kit status                        # Check which modules are installed
agy-kit update                        # Update all currently installed modules
agy-kit dashboard --days 30           # Generate & open local read-only HTML usage dashboard
agy-kit list                          # List all profiles & modules
```

---

## Design Principles & Safety

- **Zero host binary or `app.asar` tampering**: `ui-zh-capsule` uses the non-invasive CDP runtime with our native-theme `user/` overlay (`custom.js`, `custom.css`, `i18n.override.json`); `usage-dashboard` is 100% read-only over `transcript.jsonl`.
- **Clean multi-device sync**: Push nothing machine-specific — run `agy-kit install --profile ...` on any Windows/macOS/Linux machine to reproduce your exact setup.

## Third-Party Attributions & License

Released under the [MIT License](./LICENSE). Full upstream acknowledgements and MIT notices are in [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md).
