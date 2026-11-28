import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  findExecutable,
  findGflowMcpServerKey,
  getCommandVersion,
  getDefaultPaths,
} from "./installers.mjs";

function readJsonVersion(filePath) {
  try {
    if (!existsSync(filePath)) return null;
    const obj = JSON.parse(readFileSync(filePath, "utf8"));
    return obj.version || obj.upstreamVersion || "installed";
  } catch {
    return "installed";
  }
}

function readKitTheme(filePath) {
  if (process.platform !== "win32") return "native";
  try {
    if (!existsSync(filePath)) return "native";
    const obj = JSON.parse(readFileSync(filePath, "utf8").replace(/^\uFEFF/, ""));
    return obj.kitTheme || "native";
  } catch {
    return "native";
  }
}

export function collectKitStatus(paths = getDefaultPaths()) {
  const routerDir = join(paths.pluginsDir, "agy-skill-router");
  const pstackDir = join(paths.pluginsDir, "pstack");
  const dashDir = join(paths.pluginsDir, "agy-usage-dashboard");

  const hasVaultTokless =
    existsSync(join(paths.vaultDir, "code-skeleton", "SKILL.md")) &&
    existsSync(join(paths.vaultDir, "token-audit", "SKILL.md"));
  const hasInstalledTokless =
    existsSync(join(paths.pluginsDir, "..", "skills", "code-skeleton", "SKILL.md"));

  const vaultCount = existsSync(paths.vaultDir)
    ? readdirSync(paths.vaultDir, { withFileTypes: true }).filter(
        (d) => d.isDirectory() && existsSync(join(paths.vaultDir, d.name, "SKILL.md"))
      ).length
    : 0;

  const uiCorePresent = existsSync(join(paths.themePatchDir, "core", "daemon.mjs"));
  const uiCustomPresent = existsSync(join(paths.themePatchDir, "user", "custom.js"));
  const uiCoreVersion = uiCorePresent
    ? readJsonVersion(join(paths.themePatchDir, "core", "manifest.json"))
    : null;
  const uiKitTheme = uiCustomPresent
    ? readKitTheme(join(paths.themePatchDir, "user", "config.json"))
    : "native";

  const extraDirs =
    process.platform === "win32"
      ? [paths.localBinDir]
      : [paths.localBinDir, "/opt/homebrew/bin", "/usr/local/bin"];

  const gflowBin = findExecutable(["gflow", "gflow-cli"], extraDirs);
  const gflowMcpKey = findGflowMcpServerKey(paths.mcpConfigPath);
  const hasVaultGflow = existsSync(join(paths.vaultDir, "gflow-cli", "SKILL.md"));
  const hasInstalledGflow = existsSync(join(paths.configDir, "skills", "gflow-cli", "SKILL.md"));
  const gflowRawVer = getCommandVersion(gflowBin);
  const gflowSemver = gflowRawVer?.match(/(\d+\.\d+\.\d+)/)?.[1] || "cli";
  const gflowTags = [];
  if (gflowMcpKey) gflowTags.push("mcp");
  if (hasVaultGflow) gflowTags.push("vault");
  else if (hasInstalledGflow) gflowTags.push("skill");
  const gflowVersion = gflowBin
    ? gflowTags.length > 0
      ? `${gflowSemver}/${gflowTags.join("+")}`
      : `${gflowSemver}/cli`
    : hasVaultGflow
      ? "vault-only"
      : hasInstalledGflow
        ? "skill-only"
        : null;

  const colabBin = process.platform === "win32" ? null : findExecutable(["colab"], extraDirs);
  const hasVaultColab = existsSync(join(paths.vaultDir, "colab-operator", "SKILL.md"));
  const hasInstalledColab = existsSync(join(paths.configDir, "skills", "colab-operator", "SKILL.md"));
  const colabRawVer = getCommandVersion(colabBin);
  const colabSemver = colabRawVer?.match(/(\d+\.\d+\.\d+)/)?.[1] || "cli";
  const colabVersion = colabBin
    ? `${colabSemver}${hasVaultColab ? "+vault" : hasInstalledColab ? "+skill" : ""}`
    : hasVaultColab
      ? process.platform === "win32"
        ? "vault/wsl2"
        : "vault-only"
      : hasInstalledColab
        ? process.platform === "win32"
          ? "skill/wsl2"
          : "skill-only"
        : null;

  return {
    vaultSkillsCount: vaultCount,
    modules: [
      {
        id: "skill-router",
        installed: existsSync(join(routerDir, "plugin.json")),
        version: readJsonVersion(join(routerDir, "plugin.json")),
        location: routerDir,
      },
      {
        id: "tokless",
        installed: hasVaultTokless || hasInstalledTokless,
        version: hasVaultTokless ? "vault" : hasInstalledTokless ? "installed" : null,
        location: hasVaultTokless ? paths.vaultDir : join(paths.pluginsDir, "..", "skills"),
      },
      {
        id: "pstack",
        installed: existsSync(join(pstackDir, "plugin.json")),
        version: readJsonVersion(join(pstackDir, ".sync-meta.json")) || readJsonVersion(join(pstackDir, "plugin.json")),
        location: pstackDir,
      },
      {
        id: "ui-zh-capsule",
        installed: uiCorePresent && uiCustomPresent,
        version: uiCorePresent
          ? uiCustomPresent
            ? uiCoreVersion
              ? `${uiCoreVersion}/${uiKitTheme}`
              : uiKitTheme
            : uiCoreVersion
              ? `${uiCoreVersion}/core-only`
              : "core-only"
          : null,
        location: paths.themePatchDir,
      },
      {
        id: "usage-dashboard",
        installed: existsSync(join(dashDir, "plugin.json")),
        version: readJsonVersion(join(dashDir, "plugin.json")),
        location: existsSync(paths.dashboardHtml) ? paths.dashboardHtml : dashDir,
      },
      {
        id: "gflow",
        installed: Boolean(gflowBin || hasVaultGflow || hasInstalledGflow),
        version: gflowVersion,
        location: gflowBin || (hasVaultGflow ? paths.vaultDir : join(paths.configDir, "skills")),
      },
      {
        id: "colab",
        installed: Boolean(colabBin || hasVaultColab || hasInstalledColab),
        version: colabVersion,
        location: colabBin || (hasVaultColab ? paths.vaultDir : join(paths.configDir, "skills")),
      },
    ],
  };
}

export function printKitStatus(lang = "zh") {
  const st = collectKitStatus();
  const isZh = lang === "zh";
  console.log(isZh ? "\n=== agy-kit 本机模块状态 ===" : "\n=== agy-kit Local Module Status ===");
  for (const m of st.modules) {
    const state = m.installed ? `[OK: ${m.version}]` : "[not installed]";
    console.log(`- ${m.id.padEnd(18)} ${state.padEnd(24)} ${m.location}`);
  }
  console.log(
    isZh
      ? `\n离线技能池 (~/.gemini/skill-vault): ${st.vaultSkillsCount} 个技能`
      : `\nOff-prompt vault (~/.gemini/skill-vault): ${st.vaultSkillsCount} skill(s)`
  );
  return st;
}
