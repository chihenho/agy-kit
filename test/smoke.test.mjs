import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { collectUsageStats, formatSummaryText } from "../src/dashboard/collector.mjs";
import { renderDashboardHtml } from "../src/dashboard/render-html.mjs";
import {
  ensureGflowMcpConfig,
  findGflowMcpServerKey,
  needsUiCoreUpgrade,
} from "../src/installers.mjs";
import { loadKitConfig, resolveSelectedModules } from "../src/registry.mjs";

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

test("registry resolves profiles, aliases, and deterministic install order", () => {
  const cfg = loadKitConfig();
  assert.deepEqual(
    resolveSelectedModules({ profile: "minimal", kitConfig: cfg }),
    ["skill-router", "tokless"]
  );
  assert.deepEqual(
    resolveSelectedModules({ profile: "standard", kitConfig: cfg }),
    ["skill-router", "tokless", "ui-zh-capsule", "usage-dashboard"]
  );
  // tokless before skill-router in input still orders skill-router first
  assert.deepEqual(
    resolveSelectedModules({ modulesCsv: "dashboard,tokless,router,ui", kitConfig: cfg }),
    ["skill-router", "tokless", "ui-zh-capsule", "usage-dashboard"]
  );
  assert.deepEqual(
    resolveSelectedModules({ modulesCsv: "flow,gflow-cli", kitConfig: cfg }),
    ["gflow"]
  );
  assert.throws(() => resolveSelectedModules({ modulesCsv: "non-existent", kitConfig: cfg }));
});

test("dashboard collector aggregates multi-day transcripts and renderDashboardHtml stays self-contained", () => {
  const root = mkdtempSync(join(tmpdir(), "agy-kit-dash-"));
  try {
    const conv1 = join(root, "11111111-aaaa-bbbb-cccc-1234567890ab", ".system_generated", "logs");
    const conv2 = join(root, "22222222-aaaa-bbbb-cccc-1234567890ab", ".system_generated", "logs");
    mkdirSync(conv1, { recursive: true });
    mkdirSync(conv2, { recursive: true });

    const now = new Date("2026-11-27T10:00:00Z");
    const yesterday = new Date("2026-11-26T09:00:00Z");

    writeFileSync(
      join(conv1, "transcript.jsonl"),
      [
        JSON.stringify({
          step_index: 1,
          created_at: yesterday.toISOString(),
          model: "gemini-4-neon-xhigh",
          input_tokens: 10000,
          cache_read_tokens: 30000,
          output_tokens: 1200,
          thinking: "reasoning",
          tool_calls: [{ name: "read_file" }],
        }),
        JSON.stringify({
          step_index: 2,
          created_at: now.toISOString(),
          model: "gemini-4-neon-xhigh",
          input_tokens: 2000,
          cache_read_tokens: 38000,
          output_tokens: 800,
        }),
        "{broken json line should be skipped",
      ].join("\n"),
      "utf8"
    );

    writeFileSync(
      join(conv2, "transcript.jsonl"),
      JSON.stringify({
        step_index: 1,
        created_at: now.toISOString(),
        model: "claude-opus-5-5-high",
        input_tokens: 5000,
        cache_read_tokens: 15000,
        output_tokens: 1000,
      }),
      "utf8"
    );

    const report = collectUsageStats({ brainDir: root, days: 30, now });
    assert.equal(report.summary.conversationsActive, 2);
    assert.equal(report.summary.totalTurns, 3);
    assert.equal(report.summary.totalInput, 17000);
    assert.equal(report.summary.totalCacheRead, 83000);
    assert.equal(report.summary.totalOutput, 3000);
    assert.equal(report.summary.totalTokens, 103000);
    assert.equal(report.summary.cacheHitRate, 83);
    assert.equal(report.summary.peakContext, 40000);
    assert.equal(report.models.length, 2);
    assert.equal(report.topConversations[0].shortId, "11111111");

    const text = formatSummaryText(report, "zh");
    assert.ok(text.includes("缓存命中率: 83%"));

    const html = renderDashboardHtml(report, "zh");
    assert.ok(html.includes("Antigravity"));
    assert.equal(html.includes("https://cdn"), false);
    assert.equal(html.includes("unpkg.com"), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("ui-zh-capsule user overlay files exist and contain no personal info", () => {
  const userDir = join(REPO_ROOT, "modules", "ui-zh-capsule", "user");
  for (const f of ["config.json", "custom.css", "custom.js", "i18n.override.json"]) {
    const p = join(userDir, f);
    assert.ok(existsSync(p), `Missing ${f}`);
    const content = readFileSync(p, "utf8");
    assert.equal(/C:\\Users|192\.168|\\chihe\\/i.test(content), false);
  }
  const cfg = JSON.parse(readFileSync(join(userDir, "config.json"), "utf8"));
  assert.equal(cfg.preset, "native");
  assert.equal(cfg.kitTheme, "native");
  assert.equal(cfg.modules?.tokenAnalytics, true);
  JSON.parse(readFileSync(join(userDir, "i18n.override.json"), "utf8"));

  const customCss = readFileSync(join(userDir, "custom.css"), "utf8");
  assert.ok(customCss.includes('data-ag-kit-theme="win98"'));
  assert.ok(customCss.includes("border-radius: 0 !important;"));
  assert.ok(customCss.includes("border-radius: 7px !important;"));
  assert.ok(customCss.includes("#FFFFE1"));
  assert.ok(customCss.includes(".agy-user-bubble::after"));
  assert.ok(customCss.includes('[role="tooltip"]'));
  assert.ok(customCss.includes("[data-hover-card-popup]"));
  assert.equal(customCss.includes("[data-side]:not("), false);
  assert.ok(customCss.includes('[data-testid="menu-option-label"]'));
  assert.ok(customCss.includes("#5C8CE6"));
  assert.ok(customCss.includes('[role="progressbar"]'));
  assert.ok(customCss.includes("repeating-linear-gradient"));
  assert.ok(customCss.includes(".ag-ta-track"));
  assert.ok(customCss.includes("::-webkit-scrollbar-button:single-button"));
  assert.ok(customCss.includes('[data-testid="overlay-scrollbar"]'));
  assert.ok(customCss.includes("[data-overlay-scrollbar-track]"));
  assert.ok(customCss.includes("scrollbar-width: auto !important;"));
  assert.ok(customCss.includes(".monaco-scrollable-element > .scrollbar"));
  assert.ok(customCss.includes('[data-testid="title-menu-bar-item"]'));
  assert.ok(customCss.includes("background: transparent !important"));
  assert.ok(customCss.includes('[data-testid="window-control-minimize"]'));
  assert.ok(customCss.includes('[data-testid="window-control-maximize"]'));
  assert.ok(customCss.includes('[data-testid="window-control-close"]'));
  assert.ok(customCss.includes(":is(span, i)[data-ag-win98-icon]"));
  assert.ok(customCss.includes('[data-ag-win98-icon="pin"]'));
  assert.ok(customCss.includes('[data-ag-win98-icon="archive"]'));
  assert.ok(customCss.includes('[data-ag-win98-icon="rename"]'));
  assert.ok(customCss.includes('[data-ag-win98-icon="trash"]'));
  assert.ok(customCss.includes("data-ag-win98-icon"));
  assert.ok(customCss.includes("data:image/svg+xml"));
  const svgDataUris = [...customCss.matchAll(/url\("data:image\/svg\+xml,([^"]+)"\)/g)];
  assert.ok(svgDataUris.length >= 33, "expected at least 33 inline SVG Win98 icons/graphics");
  for (const [, body] of svgDataUris) {
    assert.equal(body.includes("#"), false, "SVG data URI must encode # as %23");
  }
  assert.ok(customCss.includes("WenQuanYi Bitmap Song 13px"));
  assert.ok(customCss.includes("文泉驿点阵宋体13px"));
  assert.ok(customCss.includes('data-ag-kit-wqy-size="12"'));
  assert.ok(customCss.includes('data-ag-kit-wqy-size="16"'));
  assert.ok(customCss.includes('data-ag-kit-wqy-row="1"'));
  assert.ok(customCss.includes("SimSun"));
  assert.equal(/\[data-ag-os="darwin"\]/.test(customCss), false);
  assert.equal(/Anthropic\s+(?:Serif|Mono)/i.test(customCss), false);

  const installersJsPath = join(REPO_ROOT, "src", "installers.mjs");
  const installersJs = readFileSync(installersJsPath, "utf8");
  assert.ok(installersJs.includes("ensureWin98PixelFonts"));
  assert.ok(installersJs.includes("Wenquanyi-Bitmap-Song-TTF.Batch.zip"));
  assert.ok(installersJs.includes("WenQuanYi.Bitmap.Song."));
  assert.ok(installersJs.includes("ensureWin32CustomWindowControlsFlag"));
  const instSyntax = spawnSync(process.execPath, ["--check", installersJsPath], { encoding: "utf8" });
  assert.equal(instSyntax.status, 0, instSyntax.stderr);

  const customJsPath = join(userDir, "custom.js");
  const customJs = readFileSync(customJsPath, "utf8");
  assert.ok(customJs.includes("IS_WINDOWS"));
  assert.ok(customJs.includes("syncWin98Icons"));
  assert.ok(customJs.includes("model-selector-trigger"));
  assert.ok(customJs.includes("'pin'"));
  assert.ok(customJs.includes("'archive'"));
  assert.equal(customJs.includes("el.closest('[data-subtext]')"), false);
  assert.ok(customJs.includes(".google-symbols"));
  assert.ok(customJs.includes("stripAnthropicFontFaces"));
  assert.ok(customJs.includes("ag-kit-win98-btn"));
  assert.ok(customJs.includes("ag-kit-wqy-size"));
  assert.ok(customJs.includes("data-ag-kit-wqy-btn"));
  assert.ok(customJs.includes("setWin98FontSize"));
  assert.ok(customJs.includes("ag-kit-custom-style"));
  assert.equal(customJs.includes("ag-kit-top-metrics"), false);
  const syntaxRes = spawnSync(process.execPath, ["--check", customJsPath], { encoding: "utf8" });
  assert.equal(syntaxRes.status, 0, syntaxRes.stderr);
});

test("needsUiCoreUpgrade detects missing daemon, version bump, and file hash changes", () => {
  const root = mkdtempSync(join(tmpdir(), "agy-kit-core-"));
  try {
    const repoDir = join(root, "repo");
    const tpDir = join(root, "theme-patch");
    mkdirSync(join(repoDir, "core"), { recursive: true });
    mkdirSync(join(tpDir, "core"), { recursive: true });

    const upstreamManifest = { version: "6.0.6", files: { "daemon.mjs": { sha256: "abc", bytes: 10 } } };
    writeFileSync(join(repoDir, "core", "manifest.json"), JSON.stringify(upstreamManifest), "utf8");

    // Missing daemon.mjs -> upgrade
    assert.equal(needsUiCoreUpgrade(repoDir, tpDir), true);

    writeFileSync(join(tpDir, "core", "daemon.mjs"), "// daemon", "utf8");
    // Missing installed manifest -> upgrade
    assert.equal(needsUiCoreUpgrade(repoDir, tpDir), true);

    // Older version 5.5.0 -> upgrade
    writeFileSync(
      join(tpDir, "core", "manifest.json"),
      JSON.stringify({ version: "5.5.0", files: { "daemon.mjs": { sha256: "old", bytes: 8 } } }),
      "utf8"
    );
    assert.equal(needsUiCoreUpgrade(repoDir, tpDir), true);

    // Exact match -> skip
    writeFileSync(join(tpDir, "core", "manifest.json"), JSON.stringify(upstreamManifest), "utf8");
    assert.equal(needsUiCoreUpgrade(repoDir, tpDir), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("ensureGflowMcpConfig preserves existing gflow/gflow-cli configs and registers cleanly when absent", () => {
  const root = mkdtempSync(join(tmpdir(), "agy-kit-mcp-"));
  try {
    const newPath = join(root, "new", "mcp_config.json");
    const dry = ensureGflowMcpConfig(newPath, "gflow", true);
    assert.equal(dry.dryRun, true);
    assert.equal(existsSync(newPath), false);

    const added = ensureGflowMcpConfig(newPath, "/usr/local/bin/gflow", false);
    assert.deepEqual(added, { changed: true, key: "gflow-cli" });
    assert.equal(findGflowMcpServerKey(newPath), "gflow-cli");

    // Preserve existing "gflow" with proxy env untouched
    const macStylePath = join(root, "mac_mcp.json");
    const macOriginal = {
      mcpServers: {
        other: { command: "node", args: ["server.js"] },
        gflow: {
          command: "/opt/local/gflow",
          args: ["mcp", "run"],
          env: { GFLOW_CLI_BROWSER_PROXY: "http://127.0.0.1:7897" },
        },
      },
    };
    const macRaw = `${JSON.stringify(macOriginal, null, 2)}\n`;
    writeFileSync(macStylePath, macRaw, "utf8");
    const preserved = ensureGflowMcpConfig(macStylePath, "/other/gflow", false);
    assert.deepEqual(preserved, { changed: false, preservedKey: "gflow" });
    assert.equal(readFileSync(macStylePath, "utf8"), macRaw);

    // Preserve existing "gflow-cli" untouched
    const winRaw = readFileSync(newPath, "utf8");
    const preservedWin = ensureGflowMcpConfig(newPath, "C:\\different\\gflow.exe", false);
    assert.deepEqual(preservedWin, { changed: false, preservedKey: "gflow-cli" });
    assert.equal(readFileSync(newPath, "utf8"), winRaw);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("CLI --help, list, and install --dry-run work cleanly", () => {
  const bin = join(REPO_ROOT, "bin", "agy-kit.mjs");
  const helpRes = spawnSync("node", [bin, "--help"], { encoding: "utf8" });
  assert.equal(helpRes.status, 0);
  assert.ok(helpRes.stdout.includes("agy-kit install"));

  const listRes = spawnSync("node", [bin, "list"], { encoding: "utf8" });
  assert.equal(listRes.status, 0);
  assert.ok(listRes.stdout.includes("usage-dashboard"));
  assert.ok(listRes.stdout.includes("gflow"));

  const dryRes = spawnSync("node", [bin, "install", "--profile", "full", "--dry-run"], {
    encoding: "utf8",
  });
  assert.equal(dryRes.status, 0);
  assert.ok(dryRes.stdout.includes("[dry-run]"));

  const dryGflow = spawnSync("node", [bin, "install", "--modules", "gflow", "--dry-run"], {
    encoding: "utf8",
  });
  assert.equal(dryGflow.status, 0);
  assert.ok(dryGflow.stdout.includes("[dry-run]"));
});
