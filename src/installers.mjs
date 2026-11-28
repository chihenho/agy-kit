import { execFileSync, spawnSync } from "node:child_process";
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

const WIN98_PIXEL_FONTS = [
  {
    file: "fusion-pixel-12px-proportional-zh_hans.otf",
    title: "Fusion Pixel 12px Proportional zh_hans (OpenType)",
    zipUrl:
      "https://github.com/TakWolf/fusion-pixel-font/releases/download/2026.11.10/fusion-pixel-font-12px-proportional-otf-v2026.11.10.zip",
  },
  {
    file: "fusion-pixel-12px-monospaced-zh_hans.otf",
    title: "Fusion Pixel 12px Monospaced zh_hans (OpenType)",
    zipUrl:
      "https://github.com/TakWolf/fusion-pixel-font/releases/download/2026.11.10/fusion-pixel-font-12px-monospaced-otf-v2026.11.10.zip",
  },
];

function runPowerShellEncoded(script, timeout = 120000) {
  const encoded = Buffer.from(script, "utf16le").toString("base64");
  return spawnSync(
    "powershell",
    ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", encoded],
    { encoding: "utf8", windowsHide: true, timeout, maxBuffer: 16 * 1024 * 1024 }
  );
}

export function ensureWin98PixelFonts(dryRun = false) {
  if (process.platform !== "win32") return { skipped: true };
  if (dryRun) {
    console.log("[dry-run] ensure Win98 pixel fonts (Fusion Pixel 12px zh_hans)");
    return { dryRun: true };
  }

  const localAppData = process.env.LOCALAPPDATA || join(homedir(), "AppData", "Local");
  const fontsDir = join(localAppData, "Microsoft", "Windows", "Fonts");
  const missing = WIN98_PIXEL_FONTS.filter((f) => !existsSync(join(fontsDir, f.file)));

  try {
    mkdirSync(fontsDir, { recursive: true });
    const psSpecs = WIN98_PIXEL_FONTS.map((f) => ({
      file: f.file,
      title: f.title,
      zipUrl: f.zipUrl,
      destPath: join(fontsDir, f.file),
    }));

    if (missing.length > 0) {
      console.log(`Downloading Win98 pixel fonts (${missing.map((m) => m.file).join(", ")})...`);
    }

    const specsJson = JSON.stringify(psSpecs);
    const psScript = `
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class AgyKitFontApi {
  [DllImport("gdi32.dll", CharSet = CharSet.Unicode)]
  public static extern int AddFontResource(string lpFileName);
  [DllImport("user32.dll", CharSet = CharSet.Auto)]
  public static extern bool SendNotifyMessage(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam);
}
"@
$specs = '${specsJson.replace(/'/g, "''")}' | ConvertFrom-Json
$sk = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey('SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts')
$installed = @()
$registered = 0
try {
  foreach ($s in $specs) {
    if (-not (Test-Path -LiteralPath $s.destPath)) {
      $tmpZip = Join-Path ([IO.Path]::GetTempPath()) ("agy-kit-font-" + [Guid]::NewGuid().ToString("N") + ".zip")
      try {
        $downloaded = $false
        $curlCmd = Get-Command curl.exe -ErrorAction SilentlyContinue
        if ($null -ne $curlCmd) {
          & $curlCmd.Source -fsSL --retry 2 --connect-timeout 20 --max-time 120 -A "agy-kit" -o $tmpZip $s.zipUrl 2>$null
          if ($LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath $tmpZip) -and ((Get-Item -LiteralPath $tmpZip).Length -gt 0)) {
            $downloaded = $true
          }
        }
        if (-not $downloaded) {
          $wc = New-Object System.Net.WebClient
          try {
            $wc.Headers.Add('User-Agent', 'agy-kit')
            $wc.DownloadFile($s.zipUrl, $tmpZip)
          } finally {
            $wc.Dispose()
          }
        }
        $zip = [System.IO.Compression.ZipFile]::OpenRead($tmpZip)
        try {
          $entry = $zip.Entries | Where-Object { ([IO.Path]::GetFileName($_.FullName)) -ieq $s.file } | Select-Object -First 1
          if ($null -eq $entry) { throw "Entry not found: $($s.file)" }
          $inStream = $entry.Open()
          $outStream = [IO.File]::Create($s.destPath)
          try { $inStream.CopyTo($outStream) } finally { $outStream.Dispose(); $inStream.Dispose() }
          $installed += $s.file
        } finally {
          $zip.Dispose()
        }
      } finally {
        if (Test-Path -LiteralPath $tmpZip) { Remove-Item -LiteralPath $tmpZip -Force -ErrorAction SilentlyContinue }
      }
    }
    if ($null -ne $sk -and (Test-Path -LiteralPath $s.destPath)) {
      $cur = $sk.GetValue($s.title, $null)
      if ($cur -ne $s.destPath) {
        $sk.SetValue($s.title, $s.destPath, [Microsoft.Win32.RegistryValueKind]::String)
        $registered++
      }
      if ($installed -contains $s.file -or $cur -ne $s.destPath) {
        [void][AgyKitFontApi]::AddFontResource($s.destPath)
      }
    }
  }
  if ($installed.Count -gt 0 -or $registered -gt 0) {
    [void][AgyKitFontApi]::SendNotifyMessage([IntPtr]0xffff, 0x001D, [IntPtr]::Zero, [IntPtr]::Zero)
  }
} finally {
  if ($null -ne $sk) { $sk.Dispose() }
}
@{ installed = $installed; registered = $registered } | ConvertTo-Json -Compress
`;
    const res = runPowerShellEncoded(psScript, 180000);
    if (res.status !== 0) {
      const msg = (res.stderr || res.stdout || "").trim();
      console.warn(`[warn] Win98 pixel font install skipped: ${msg || `exit ${res.status}`}`);
      return { ok: false, error: msg };
    }
    try {
      const parsed = JSON.parse(String(res.stdout || "").trim() || "{}");
      if (Array.isArray(parsed.installed) && parsed.installed.length > 0) {
        console.log(`Installed Win98 pixel fonts: ${parsed.installed.join(", ")}`);
      }
      return { ok: true, ...parsed };
    } catch {
      return { ok: true };
    }
  } catch (err) {
    console.warn(`[warn] Win98 pixel font install skipped: ${err?.message || err}`);
    return { ok: false, error: String(err?.message || err) };
  }
}

export function ensureWin32CustomWindowControlsFlag(dryRun = false) {
  if (process.platform !== "win32") return { skipped: true };
  if (dryRun) {
    console.log("[dry-run] ensure --custom-window-controls on Antigravity .lnk shortcuts");
    return { dryRun: true };
  }

  const psScript = `
$ErrorActionPreference = 'SilentlyContinue'
$wsh = New-Object -ComObject WScript.Shell
$specs = @(
  @{ dir = [Environment]::GetFolderPath('Desktop'); recurse = $false; depth = 0 },
  @{ dir = [Environment]::GetFolderPath('CommonDesktopDirectory'); recurse = $false; depth = 0 },
  @{ dir = (Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs'); recurse = $true; depth = 2 },
  @{ dir = (Join-Path $env:APPDATA 'Microsoft\\Internet Explorer\\Quick Launch\\User Pinned\\TaskBar'); recurse = $false; depth = 0 }
)
$seen = @{}
$patched = @()
$already = @()
foreach ($spec in $specs) {
  if (-not $spec.dir -or -not (Test-Path -LiteralPath $spec.dir)) { continue }
  $dk = ([string]$spec.dir).ToLowerInvariant()
  if ($seen.ContainsKey($dk)) { continue }
  $seen[$dk] = $true
  $items = if ($spec.recurse) {
    Get-ChildItem -LiteralPath $spec.dir -Filter '*.lnk' -File -Recurse -Depth $spec.depth -ErrorAction SilentlyContinue
  } else {
    Get-ChildItem -LiteralPath $spec.dir -Filter '*.lnk' -File -ErrorAction SilentlyContinue
  }
  foreach ($item in $items) {
    try {
      $sc = $wsh.CreateShortcut($item.FullName)
      $leaf = [IO.Path]::GetFileName([string]$sc.TargetPath)
      if ($leaf -ine 'Antigravity.exe' -and $leaf -ine 'Antigravity - Insiders.exe') { continue }
      $argsStr = [string]$sc.Arguments
      if ($argsStr -match '--custom-window-controls(?:=|\\s|$)') {
        $already += $item.FullName
        continue
      }
      $sc.Arguments = if ($argsStr.Trim()) { "$($argsStr.Trim()) --custom-window-controls" } else { '--custom-window-controls' }
      $sc.Save()
      $patched += $item.FullName
    } catch {}
  }
}
@{ patched = $patched; already = $already } | ConvertTo-Json -Compress -Depth 3
`;
  try {
    const res = runPowerShellEncoded(psScript, 15000);
    if (res.status !== 0) {
      const msg = (res.stderr || res.stdout || "").trim();
      console.warn(`[warn] shortcut patch skipped: ${msg || `exit ${res.status}`}`);
      return { ok: false };
    }
    const parsed = JSON.parse(String(res.stdout || "").trim() || "{}");
    const patched = Array.isArray(parsed.patched) ? parsed.patched : parsed.patched ? [parsed.patched] : [];
    if (patched.length > 0) {
      console.log(`Updated ${patched.length} Antigravity shortcut(s) with --custom-window-controls.`);
    }
    return { ok: true, patched };
  } catch (err) {
    console.warn(`[warn] shortcut patch skipped: ${err?.message || err}`);
    return { ok: false };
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
    ensureWin98PixelFonts(true);
    ensureWin32CustomWindowControlsFlag(true);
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

  if (!opts.fullTheme) {
    ensureWin98PixelFonts(false);
    ensureWin32CustomWindowControlsFlag(false);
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
