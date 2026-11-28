# Installing `agy-kit` for Antigravity

When a user pastes the `agy-kit` repository URL or asks to install the Antigravity modular starter kit:

1. **Check prerequisites**: Verify `node` (>= 18) and `git` are available.
2. **Determine selected modules**:
   - If the user named specific modules (`skill-router`, `tokless`, `pstack`, `ui-zh-capsule`, `usage-dashboard`, `gflow`, `colab`) or a preset (`minimal`, `standard`, `full`, `creative`), pass `--modules ...` or `--profile ...`.
   - If the user did not specify, briefly ask with `ask_question` (multi-select or preset choice: `standard` recommended = `skill-router,tokless,ui-zh-capsule,usage-dashboard`; `full` adds `pstack`; `creative` = `skill-router,tokless,gflow,colab`; `minimal` = `skill-router,tokless`).
   - Note: `gflow` preserves any existing `gflow`/`gflow-cli` entry in `~/.gemini/config/mcp_config.json`; `colab` installs `google-colab-cli` on macOS/Linux and syncs `colab-operator` skill (with WSL2 guidance on Windows).
3. **Run installer**:
   - Use `npx -y agy-kit install --profile <preset> --lang zh` (or `--lang en` if English), OR clone `https://github.com/chihenho/agy-kit.git` into `~/.gemini/antigravity/scratch/agy-kit` and run `node bin/agy-kit.mjs install ...`.
   - **Important**: Never kill or force-restart `Antigravity.exe` during `ui-zh-capsule` setup. If Antigravity needs a manual relaunch for CDP (`missing_opt_in_flag`), inform the user gently at the end.
4. **Verify**:
   - Run `node bin/agy-kit.mjs status` (or `npx -y agy-kit status`).
   - Query `GetAllPlugins` RPC (filtered — never print raw `SKILL.md` text) to confirm installed plugins (`agy-skill-router`, `agy-usage-dashboard`, `pstack` if selected).
5. **Reply to user**:
   - Show the status of each installed module, clickable `customization://` links for installed plugins, and the `file:///` link to `~/.gemini/antigravity/usage-dashboard.html` if `usage-dashboard` was selected.
