[English](./README.md) | 简体中文

# agy-kit（反重力模块化懒人包）

**按需勾选、自由组合的 Antigravity 增强套件**：低上下文技能路由、省 Token 骨架技能、`pstack` 工程剧本、保留原生明暗主题的界面汉化 + 实时指标胶囊，以及纯只读本地 Token 用量与 5 档热力图看板。

## 可选模块一览

| 模块 ID | 功能说明 | 上游来源 / 致谢 | 协议 |
| --- | --- | --- | --- |
| `skill-router` | 低上下文 `PreInvocation` 技能自动路由、0-token UI 推荐、过时技能体检与 3 工具 MCP | [`chihenho/agy-skill-router`](https://github.com/chihenho/agy-skill-router) | MIT |
| `tokless` | `code-skeleton`（AST 骨架抽取）+ `token-audit`，默认装入 `~/.gemini/skill-vault`（0 常驻开销） | [`chihenho/agy-tokless-skills`](https://github.com/chihenho/agy-tokless-skills) 封装 [`daoif/tokless`](https://github.com/daoif/tokless) | MIT |
| `pstack` | 适配 Antigravity 的 `poteto-mode`、22 套研发剧本与 24 条工程原则（支持中英文描述） | [`chihenho/pstack-antigravity`](https://github.com/chihenho/pstack-antigravity) 适配 [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack) | MIT |
| `ui-zh-capsule` | **保留 Antigravity 原生浅/深色外观**，仅注入 1,860+ 词条界面汉化（含 `/` 模糊搜索无损中文）+ 输入框底部实时 `tok/s` 与上下文胶囊（**零修改 `app.asar`**） | [`Anarcadia/chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) + [`Antigravity-Chinese-Localization`](https://github.com/antigravity-cn-community/Antigravity-Chinese-Localization) | MIT |
| `usage-dashboard` | 纯只读扫描本地 `transcript.jsonl`，生成单文件交互式 HTML 看板（5 档活跃热力图、按模型消耗、缓存命中率、24 小时分布、高消耗会话 Top 15、API 参考费用估算） | 设计灵感源自 [`elviscjn-cjn/antigravity-context-viewer`](https://github.com/elviscjn-cjn/antigravity-context-viewer) | MIT |
| `gflow` | 驱动 Google Flow（Veo 视频、Imagen / Nano Banana 生图）的终端 CLI、29 工具 MCP 服务及 `gflow-cli` / `video-production` 离线技能 | [`ffroliva/gflow-cli`](https://github.com/ffroliva/gflow-cli) | MIT |
| `colab` | 官方 Google Colab CLI（macOS / Linux / WSL2）与 `colab-operator` 离线技能，OAuth2 直连个人 Colab CU 算力（免 GCP） | [`googlecolab/google-colab-cli`](https://github.com/googlecolab/google-colab-cli) | Apache-2.0 |

## 四套内置预设

- `minimal`（极简省流）：`skill-router`, `tokless`
- `standard`（推荐日常）：`skill-router`, `tokless`, `ui-zh-capsule`, `usage-dashboard`
- `full`（全家桶）：`skill-router`, `tokless`, `pstack`, `ui-zh-capsule`, `usage-dashboard`
- `creative`（视频/算力）：`skill-router`, `tokless`, `gflow`, `colab`

---

## 快速开始（Quick Start）

### 方式 1：一键发给 Antigravity 自动部署（多设备同步推荐）

```text
请帮我部署反重力懒人包 https://github.com/chihenho/agy-kit ：
按仓库里的 INSTALL_FOR_AGENTS.md 执行——先让我确认要装的模块（默认推荐 `--profile standard --lang zh`，如果我要全装就用 `--profile full --lang zh`），然后执行安装并通过 `status` 与 GetAllPlugins RPC（过滤输出）确认已激活，最后把各插件管理链接和本地用量看板 HTML 链接发给我。
```

### 方式 2：终端交互向导 / 命令行安装

```bash
# 交互式向导（直接上下选择预设或逐项勾选模块）
npx -y agy-kit install

# 按预设一键安装
npx -y agy-kit install --profile standard --lang zh

# 或只装自己想要的几个模块
npx -y agy-kit install --modules gflow,colab --lang zh
npx -y agy-kit install --modules skill-router,ui-zh-capsule,usage-dashboard --lang zh

# 预览安装步骤（不改任何文件）
npx -y agy-kit install --profile full --dry-run
```

> 提示：
> - `gflow`：已部署时自动保留 `~/.gemini/config/mcp_config.json` 原有配置不覆盖；首次使用执行 `gflow auth login --browser chrome`。
> - `colab`：`macOS / Linux` 自动通过 `uv` 安装，首次执行 `colab usage` 即可触发 OAuth2 登录（免 GCP 项目）；`Windows` 若已装 `colab.exe` 会自动识别，否则同步 `colab-operator` 技能并提示 WSL2 安装方式。

### 日常管理命令

```bash
agy-kit status                        # 查看各模块本机安装状态
agy-kit update --lang zh              # 一键更新本机已安装的模块
agy-kit dashboard --days 30           # 重新生成并打开最近 30 天只读用量看板
agy-kit list                          # 查看全部预设与模块说明
```

> 提示：对于 `ui-zh-capsule`，默认采用“原生主题 + 汉化 + 实时指标胶囊”覆盖层（保存在 `~/.gemini/antigravity/theme-patch/user/`）；如果你想保留上游完整暖纸配色主题，安装时加上 `--full-theme` 即可。

---

## 开源声明与致谢

本项目基于 [MIT License](./LICENSE) 开源。所有借鉴、封装或编排的上游开源项目（`chuanban-antigravity-theme-patch`、`antigravity-context-viewer`、`Antigravity-Chinese-Localization`、`daoif/tokless`、`cursor/plugins` `pstack` 等）均已严格遵循其 MIT 协议并在 [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md) 中完整署名。
