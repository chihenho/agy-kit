#!/usr/bin/env node

import { runDashboard } from "../src/dashboard/run-dashboard.mjs";
import { runModuleInstallers } from "../src/installers.mjs";
import { promptModuleSelection } from "../src/interactive.mjs";
import { loadKitConfig, resolveSelectedModules } from "../src/registry.mjs";
import { collectKitStatus, printKitStatus } from "../src/status.mjs";

function printHelp() {
  console.log(
    "agy-kit — Modular Antigravity Starter Kit\n\n" +
      "Usage:\n" +
      "  agy-kit install [--profile minimal|standard|full|creative] [--modules a,b] [--lang en|zh] [--dry-run]\n" +
      "  agy-kit update  [--lang en|zh] [--upgrade-ui]\n" +
      "  agy-kit status  [--lang en|zh]\n" +
      "  agy-kit list\n" +
      "  agy-kit dashboard [--days 7|30|90|all] [--lang en|zh] [--json] [--no-open]\n\n" +
      "Options:\n" +
      "  --profile <name>   minimal | standard | full | creative\n" +
      "  --modules <csv>    Comma-separated module IDs: skill-router,tokless,pstack,ui-zh-capsule,usage-dashboard,gflow,colab\n" +
      "  --lang <en|zh>     Language for installed plugins/UI hints (default: zh if omitted in wizard, else en)\n" +
      "  --full-theme       For ui-zh-capsule: keep upstream full warm-paper theme instead of native theme overlay\n" +
      "  --upgrade-ui       Re-run upstream chuanban installer even if core/daemon.mjs already exists\n" +
      "  --no-vault         Install tokless directly into ~/.gemini/config/skills instead of skill-vault\n" +
      "  --dry-run          Print planned steps without modifying files"
  );
}

function parseOpts(argv) {
  const opts = {
    profile: null,
    modules: null,
    lang: "en",
    dryRun: false,
    fullTheme: false,
    upgradeUi: false,
    noVault: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--profile" && argv[i + 1]) {
      opts.profile = argv[i + 1];
      i += 1;
    } else if (a.startsWith("--profile=")) {
      opts.profile = a.slice("--profile=".length);
    } else if (a === "--modules" && argv[i + 1]) {
      opts.modules = argv[i + 1];
      i += 1;
    } else if (a.startsWith("--modules=")) {
      opts.modules = a.slice("--modules=".length);
    } else if (a === "--lang" && argv[i + 1]) {
      opts.lang = argv[i + 1].trim().toLowerCase() === "zh" ? "zh" : "en";
      i += 1;
    } else if (a.startsWith("--lang=")) {
      opts.lang = a.slice("--lang=".length).trim().toLowerCase() === "zh" ? "zh" : "en";
    } else if (a === "--dry-run") {
      opts.dryRun = true;
    } else if (a === "--full-theme") {
      opts.fullTheme = true;
    } else if (a === "--upgrade-ui") {
      opts.upgradeUi = true;
    } else if (a === "--no-vault") {
      opts.noVault = true;
    } else if (a === "-h" || a === "--help") {
      opts.help = true;
    } else {
      throw new Error(`Unknown option: ${a}`);
    }
  }
  return opts;
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd || cmd === "-h" || cmd === "--help") {
    printHelp();
    return;
  }

  const kitConfig = loadKitConfig();

  if (cmd === "list") {
    console.log("Profiles:");
    for (const [k, v] of Object.entries(kitConfig.profiles)) {
      console.log(`  ${k.padEnd(10)} -> ${v.join(", ")}`);
    }
    console.log("\nModules:");
    for (const m of kitConfig.modules) {
      console.log(`  ${m.id.padEnd(17)} [${m.license}] ${m.description}`);
      console.log(`                    Upstream: ${m.upstream}`);
    }
    return;
  }

  if (cmd === "dashboard") {
    runDashboard(args.slice(1));
    return;
  }

  const opts = parseOpts(args.slice(1));
  if (opts.help) {
    printHelp();
    return;
  }

  if (cmd === "status") {
    printKitStatus(opts.lang);
    return;
  }

  if (cmd === "install") {
    let selected;
    if (!opts.profile && !opts.modules) {
      if (process.stdin.isTTY && process.stdout.isTTY) {
        selected = await promptModuleSelection(kitConfig, opts.lang);
      } else {
        throw new Error(
          "Non-interactive shell requires --profile <minimal|standard|full|creative> or --modules <csv>."
        );
      }
    } else {
      selected = resolveSelectedModules({
        profile: opts.profile,
        modulesCsv: opts.modules,
        kitConfig,
      });
    }

    console.log(`Selected modules: ${selected.join(", ")} (lang=${opts.lang})`);
    runModuleInstallers(selected, opts);
    if (!opts.dryRun) {
      printKitStatus(opts.lang);
    }
    return;
  }

  if (cmd === "update") {
    const st = collectKitStatus();
    const installedIds = st.modules.filter((m) => m.installed).map((m) => m.id);
    if (installedIds.length === 0) {
      console.log("No agy-kit modules installed yet. Run `agy-kit install --profile standard` first.");
      return;
    }
    const selected = resolveSelectedModules({ modulesCsv: installedIds.join(","), kitConfig });
    console.log(`Updating installed modules: ${selected.join(", ")}`);
    runModuleInstallers(selected, { ...opts, isUpdate: true });
    if (!opts.dryRun) {
      printKitStatus(opts.lang);
    }
    return;
  }

  throw new Error(`Unknown command: ${cmd}`);
}

main().catch((err) => {
  console.error(`[agy-kit] ${err.message}`);
  process.exit(1);
});
