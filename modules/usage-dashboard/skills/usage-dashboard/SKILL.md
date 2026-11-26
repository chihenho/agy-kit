---
name: usage-dashboard
description: "Generate and inspect a local read-only Antigravity token usage, cache hit rate, model breakdown, 5-level activity heatmap, and estimated API cost dashboard. Only activate when explicitly requested by the user."
---

# Usage Dashboard

Generate a standalone, read-only local HTML dashboard and CLI summary from `~/.gemini/antigravity/brain/*/transcript.jsonl`. No host binaries or `app.asar` files are modified.

## Steps

1. Run the dashboard generator:
   ```bash
   node ~/.gemini/config/plugins/agy-usage-dashboard/src/run-dashboard.mjs --days 90 --no-open
   ```
   (Pass `--days 7`, `--days 30`, or `--days all` if the user asks for another window, or `--json` for structured output. Omit `--no-open` if the user wants it opened in their browser.)
2. Read the printed metrics summary (total tokens, cache hit rate, peak context, model breakdown, estimated API reference cost, top heavy conversations).
3. Present the key findings clearly to the user along with a clickable `file:///` link to the generated HTML file (`~/.gemini/antigravity/usage-dashboard.html`).
