# Third-Party Notices & Open-Source Attributions

`agy-kit` integrates and orchestrates several open-source projects under permissive licenses (primarily MIT). No host binaries or `.asar` bundles are modified or redistributed.

| Component / Module | Upstream Project | License | How Used in `agy-kit` |
| --- | --- | --- | --- |
| `skill-router` | [`chihenho/agy-skill-router`](https://github.com/chihenho/agy-skill-router) | MIT | Installed via `npx -y agy-skill-router install` (npm package `agy-skill-router`). |
| `tokless` | [`chihenho/agy-tokless-skills`](https://github.com/chihenho/agy-tokless-skills) wrapping [`daoif/tokless`](https://github.com/daoif/tokless) | MIT | Cloned & installed into `~/.gemini/skill-vault` (`code-skeleton`, `token-audit`). |
| `pstack` | [`chihenho/pstack-antigravity`](https://github.com/chihenho/pstack-antigravity) adapting [`cursor/plugins` (`pstack`)](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan (`poteto`) | MIT | Cloned & synced via sparse-checkout adapter (`sync.mjs`). |
| `ui-zh-capsule` | [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) + [`Antigravity-Chinese-Localization`](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization) | MIT | Non-invasive CDP UI localization & live metrics capsule runtime, overlaid with clean native-theme `modules/ui-zh-capsule/user/` config. |
| `usage-dashboard` | Design inspired by [`elviscjn-cjn/antigravity-context-viewer`](https://github.com/elviscjn-cjn/antigravity-context-viewer) | MIT | Re-implemented from scratch as a pure read-only `transcript.jsonl` analyzer & standalone HTML dashboard (5-level activity heatmap, model breakdown, cache hit rate, estimated API reference cost) without touching `app.asar`. |
| `gflow` | [`ffroliva/gflow-cli`](https://github.com/ffroliva/gflow-cli) | MIT | Installs/detects `gflow-cli`, preserves or registers MCP entry in `~/.gemini/config/mcp_config.json`, and sparse-syncs `skills/gflow-cli` & `skills/video-production` into `~/.gemini/skill-vault`. |
| `colab` | [`googlecolab/google-colab-cli`](https://github.com/googlecolab/google-colab-cli) | Apache-2.0 | Installs/detects `google-colab-cli` on macOS/Linux/WSL2 and sparse-syncs `skills/colab-operator` into `~/.gemini/skill-vault`. |

---

## Upstream MIT Licenses

### 1. `elviscjn-cjn/antigravity-context-viewer` (MIT License)
Copyright (c) ELVISCHEN (`elviscjn-cjn`)

### 2. `Anarcadia/chuanban-antigravity-theme-patch` (MIT License)
Copyright (c) Anarcadia & chuanban-antigravity-theme-patch contributors

### 3. `antigravity-cn-community/Antigravity-Chinese-Localization` (MIT License)
Copyright (c) antigravity-cn-community contributors

### 4. `daoif/tokless` (MIT License)
Copyright (c) 2026 agy-tokless contributors

### 5. `cursor/plugins` (`pstack`) (MIT License)
Copyright (c) Lauren Tan (`poteto`) & Cursor

### 6. `ffroliva/gflow-cli` (MIT License)
Copyright (c) Flavio Oliva (`ffroliva`)

Permission is hereby granted, free of charge, to any person obtaining a copy of each above Software and associated documentation files, to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, subject to the standard MIT copyright and permission notices above.

---

## Upstream Apache-2.0 Licenses

### `googlecolab/google-colab-cli` (Apache License 2.0)
Copyright Google LLC / `google-colab-cli` contributors

Licensed under the Apache License, Version 2.0 (see upstream `LICENSE` in [`googlecolab/google-colab-cli`](https://github.com/googlecolab/google-colab-cli/blob/main/LICENSE)).
