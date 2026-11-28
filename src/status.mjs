import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getDefaultPaths } from "./installers.mjs";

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
    ],
  };
}

export function printKitStatus(lang = "zh") {
  const st = collectKitStatus();
  const isZh = lang === "zh";
  console.log(isZh ? "\n=== agy-kit 本机模块状态 ===" : "\n=== agy-kit Local Module Status ===");
  for (const m of st.modules) {
    const state = m.installed ? `[OK: ${m.version}]` : "[not installed]";
    console.log(`- ${m.id.padEnd(18)} ${state.padEnd(20)} ${m.location}`);
  }
  console.log(
    isZh
      ? `\n离线技能池 (~/.gemini/skill-vault): ${st.vaultSkillsCount} 个技能`
      : `\nOff-prompt vault (~/.gemini/skill-vault): ${st.vaultSkillsCount} skill(s)`
  );
  return st;
}
