import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

const ALIASES = {
  router: "skill-router",
  "agy-skill-router": "skill-router",
  "agy-tokless-skills": "tokless",
  "pstack-antigravity": "pstack",
  ui: "ui-zh-capsule",
  "ui-zh": "ui-zh-capsule",
  i18n: "ui-zh-capsule",
  capsule: "ui-zh-capsule",
  dashboard: "usage-dashboard",
  usage: "usage-dashboard",
  "agy-usage-dashboard": "usage-dashboard",
  "gflow-cli": "gflow",
  flow: "gflow",
  "google-colab-cli": "colab",
  "colab-cli": "colab",
  "colab-operator": "colab",
};

const INSTALL_ORDER = [
  "skill-router",
  "tokless",
  "pstack",
  "ui-zh-capsule",
  "usage-dashboard",
  "gflow",
  "colab",
];

export function getKitRoot() {
  return REPO_ROOT;
}

export function loadKitConfig() {
  return JSON.parse(readFileSync(join(REPO_ROOT, "kit.config.json"), "utf8"));
}

export function normalizeModuleId(raw) {
  const key = String(raw || "").trim().toLowerCase();
  return ALIASES[key] || key;
}

export function resolveSelectedModules({ profile, modulesCsv, kitConfig }) {
  const validIds = new Set((kitConfig.modules || []).map((m) => m.id));
  let selected = [];

  if (modulesCsv) {
    selected = String(modulesCsv)
      .split(",")
      .map((s) => normalizeModuleId(s))
      .filter(Boolean);
  } else if (profile) {
    const profKey = String(profile).trim().toLowerCase();
    const profList = kitConfig.profiles?.[profKey];
    if (!profList) {
      const available = Object.keys(kitConfig.profiles || {}).join(", ");
      throw new Error(`Unknown profile "${profile}". Available profiles: ${available}`);
    }
    selected = [...profList];
  } else {
    throw new Error("Either --profile or --modules must be specified.");
  }

  for (const id of selected) {
    if (!validIds.has(id)) {
      throw new Error(
        `Unknown module "${id}". Available modules: ${[...validIds].join(", ")}`
      );
    }
  }

  const deduped = new Set(selected);
  return INSTALL_ORDER.filter((id) => deduped.has(id));
}
