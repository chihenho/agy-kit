import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { runDashboard } from "./dashboard/run-dashboard.mjs";
import { getKitRoot } from "./registry.mjs";

const REPOS = {
  tokless: "https://github.com/chihenho/agy-tokless-skills.git",
  pstack: "https://github.com/chihenho/pstack-antigravity.git",
  chuanban: "https://github.com/Anarcadia/chuanban-antigravity-theme-patch.git",
};

function runCmd(cmd, args, cwd, dryRun = false) {
  if (dryRun) {
    console.log(`[dry-run] ${cwd ? `(${cwd}) ` : ""}${cmd} ${args.join(" ")}`);
    return;
  }
  const useShell = process.platform === "win32" && /\.(cmd|bat)$/i.test(cmd);
  execFileSync(cmd, args, { cwd, stdio: "inherit", shell: useShell });
}

function cloneOrPullRepo(repoUrl, destDir, dryRun = false) {
  if (existsSync(join(destDir, ".git"))) {
    runCmd("git", ["-C", destDir, "pull", "--ff-only"], undefined, dryRun);
  } else {
    if (!dryRun) mkdirSync(destDir, { recursive: true });
    runCmd("git", ["clone", "--depth", "1", repoUrl, destDir], undefined, dryRun);
  }
}

export function getDefaultPaths() {
  const home = homedir();
  return {
    scratchDir: join(home, ".gemini", "antigravity", "scratch"),
    pluginsDir: join(home, ".gemini", "config", "plugins"),
    vaultDir: join(home, ".gemini", "skill-vault"),
    themePatchDir: join(home, ".gemini", "antigravity", "theme-patch"),
    dashboardHtml: join(home, ".gemini", "antigravity", "usage-dashboard.html"),
  };
}

function installSkillRouter(opts, paths) {
  const localRepo = join(paths.scratchDir, "agy-skill-router", "install.mjs");
  const langFlag = opts.lang === "zh" ? ["--lang", "zh"] : ["--lang", "en"];

  if (opts.dryRun) {
    console.log(`[dry-run] npx -y agy-skill-router install ${langFlag.join(" ")}`);
    return { id: "skill-router", ok: true, dryRun: true };
  }

  try {
    const npxCmd = process.platform === "win32" ? "npx.cmd" : "npx";
    runCmd(npxCmd, ["-y", "agy-skill-router", "install", ...langFlag], undefined, false);
  } catch (err) {
    if (existsSync(localRepo)) {
      runCmd(process.execPath, [localRepo, ...langFlag], undefined, false);
    } else {
      throw err;
    }
  }
  return { id: "skill-router", ok: true };
}

function installTokless(opts, paths) {
  const repoDir = join(paths.scratchDir, "agy-tokless-skills");
  cloneOrPullRepo(REPOS.tokless, repoDir, opts.dryRun);

  const routerInstalled =
    opts.selectedModules?.includes("skill-router") ||
    existsSync(join(paths.pluginsDir, "agy-skill-router", "plugin.json"));
  const mode = opts.noVault || !routerInstalled ? "installed" : "vault";

  runCmd(process.execPath, [join(repoDir, "install.mjs"), "--mode", mode], repoDir, opts.dryRun);
  return { id: "tokless", ok: true, mode };
}

function installPstack(opts, paths) {
  const repoDir = join(paths.scratchDir, "pstack-antigravity");
  cloneOrPullRepo(REPOS.pstack, repoDir, opts.dryRun);
  const langFlag = opts.lang === "zh" ? ["--lang", "zh"] : ["--lang", "en"];
  runCmd(process.execPath, [join(repoDir, "sync.mjs"), ...langFlag], repoDir, opts.dryRun);
  return { id: "pstack", ok: true };
}

export function needsUiCoreUpgrade(repoDir, themePatchDir) {
  const daemonCore = join(themePatchDir, "core", "daemon.mjs");
  if (!existsSync(daemonCore)) return true;

  const installedManifestPath = join(themePatchDir, "core", "manifest.json");
  if (!existsSync(installedManifestPath)) return true;

  const upstreamManifestPath = join(repoDir, "core", "manifest.json");
  if (!existsSync(upstreamManifestPath)) return false;

  try {
    const installed = JSON.parse(readFileSync(installedManifestPath, "utf8"));
    const upstream = JSON.parse(readFileSync(upstreamManifestPath, "utf8"));
    if (installed.version !== upstream.version) return true;
    if (JSON.stringify(installed.files || {}) !== JSON.stringify(upstream.files || {})) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

function installUiZhCapsule(opts, paths) {
  const repoDir = join(paths.scratchDir, "chuanban-antigravity-theme-patch");
  cloneOrPullRepo(REPOS.chuanban, repoDir, opts.dryRun);

  const srcUserDir = join(getKitRoot(), "modules", "ui-zh-capsule", "user");
  const destUserDir = join(paths.themePatchDir, "user");
  const shouldInstallCore = Boolean(opts.upgradeUi) || needsUiCoreUpgrade(repoDir, paths.themePatchDir);

  if (opts.dryRun) {
    console.log(
      `[dry-run] ${shouldInstallCore ? `node ${join(repoDir, "install.mjs")} install` : "skip core install (up to date)"}`
    );
    if (!opts.fullTheme) {
      console.log(`[dry-run] overlay ${srcUserDir} -> ${destUserDir}`);
    }
    return { id: "ui-zh-capsule", ok: true, dryRun: true };
  }

  if (shouldInstallCore) {
    runCmd(process.execPath, [join(repoDir, "install.mjs"), "install"], repoDir, false);
  }

  if (!opts.fullTheme && existsSync(srcUserDir)) {
    mkdirSync(destUserDir, { recursive: true });
    const filesToCopy = ["config.json", "custom.css", "custom.js", "i18n.override.json"];
    const backupDir = join(
      paths.themePatchDir,
      "backups",
      `agy-kit-${new Date().toISOString().replace(/[:.]/g, "-")}`
    );

    for (const file of filesToCopy) {
      const destFile = join(destUserDir, file);
      const srcFile = join(srcUserDir, file);
      if (!existsSync(srcFile)) continue;

      const nextContent = readFileSync(srcFile, "utf8");
      if (existsSync(destFile)) {
        const prev = readFileSync(destFile, "utf8");
        if (prev !== nextContent) {
          mkdirSync(backupDir, { recursive: true });
          cpSync(destFile, join(backupDir, file));
        }
      }
      writeFileSync(destFile, nextContent, "utf8");
    }
  }

  return { id: "ui-zh-capsule", ok: true, fullTheme: Boolean(opts.fullTheme) };
}

function installUsageDashboard(opts, paths) {
  const pluginDir = join(paths.pluginsDir, "agy-usage-dashboard");
  const kitRoot = getKitRoot();

  if (opts.dryRun) {
    console.log(`[dry-run] install plugin agy-usage-dashboard -> ${pluginDir}`);
    console.log(`[dry-run] generate initial HTML -> ${paths.dashboardHtml}`);
    return { id: "usage-dashboard", ok: true, dryRun: true };
  }

  mkdirSync(pluginDir, { recursive: true });
  rmSync(join(pluginDir, "src"), { recursive: true, force: true });
  cpSync(join(kitRoot, "src", "dashboard"), join(pluginDir, "src"), { recursive: true });

  rmSync(join(pluginDir, "skills"), { recursive: true, force: true });
  cpSync(
    join(kitRoot, "modules", "usage-dashboard", "skills"),
    join(pluginDir, "skills"),
    { recursive: true }
  );

  const isZh = opts.lang === "zh";
  const pluginJson = {
    name: "agy-usage-dashboard",
    displayName: isZh ? "本地用量与热力图看板 (agy-usage-dashboard)" : "Usage Dashboard (agy-usage-dashboard)",
    version: "0.1.0",
    description: isZh
      ? "纯只读分析本地 Antigravity 会话日志，生成 Token 消耗、缓存命中率、5 档活跃热力图与费用参考看板。"
      : "Pure read-only Antigravity transcript analyzer generating token usage, cache hit rate, 5-level activity heatmap, and estimated API cost dashboard.",
    author: { name: "chihenho", url: "https://github.com/chihenho" },
    homepage: "https://github.com/chihenho/agy-kit",
    repository: "https://github.com/chihenho/agy-kit",
    suggestedPrompts: isZh
      ? [
          "用 usage-dashboard 生成最近 30 天的 Token 用量与热力图看板",
          "用 usage-dashboard 看看最近 7 天哪个会话和模型最消耗上下文",
        ]
      : [
          "Run usage-dashboard for the last 30 days and summarize my token usage",
          "Show my heaviest conversations and cache hit rate with usage-dashboard",
        ],
  };
  writeFileSync(join(pluginDir, "plugin.json"), `${JSON.stringify(pluginJson, null, 2)}\n`, "utf8");

  const { out, report } = runDashboard([
    "--days",
    "90",
    "--lang",
    isZh ? "zh" : "en",
    "--out",
    paths.dashboardHtml,
    "--no-open",
  ]);

  return {
    id: "usage-dashboard",
    ok: true,
    pluginDir,
    dashboardHtml: out,
    turns: report.summary.totalTurns,
  };
}

export function runModuleInstallers(selectedIds, opts = {}) {
  const paths = opts.paths || getDefaultPaths();
  const contextOpts = { ...opts, selectedModules: selectedIds };
  const results = [];

  for (const id of selectedIds) {
    console.log(`\n---> [${id}]`);
    if (id === "skill-router") results.push(installSkillRouter(contextOpts, paths));
    else if (id === "tokless") results.push(installTokless(contextOpts, paths));
    else if (id === "pstack") results.push(installPstack(contextOpts, paths));
    else if (id === "ui-zh-capsule") results.push(installUiZhCapsule(contextOpts, paths));
    else if (id === "usage-dashboard") results.push(installUsageDashboard(contextOpts, paths));
  }

  // Refresh agy-skill-router index if present
  const routerCli = join(paths.pluginsDir, "agy-skill-router", "src", "cli.mjs");
  if (!opts.dryRun && existsSync(routerCli)) {
    console.log("\n---> Refreshing agy-skill-router index...");
    runCmd(process.execPath, [routerCli, "index"], undefined, false);
  }

  return results;
}
