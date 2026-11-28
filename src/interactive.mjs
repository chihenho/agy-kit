import { createInterface } from "node:readline/promises";

export async function promptModuleSelection(kitConfig, lang = "zh") {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const isZh = lang === "zh";
    console.log(isZh ? "\n=== agy-kit 反重力懒人包安装向导 ===" : "\n=== agy-kit Setup Wizard ===");
    console.log(isZh ? "\n可选预设方案：" : "\nAvailable presets:");
    console.log(
      isZh
        ? "  1) minimal  — 智能技能路由 + 省 Token 技能 (skill-router, tokless)"
        : "  1) minimal  — skill-router + tokless"
    );
    console.log(
      isZh
        ? "  2) standard — [推荐] 路由 + 省Token + 原生汉化胶囊 + 用量看板"
        : "  2) standard — [Recommended] router + tokless + ui-zh-capsule + usage-dashboard"
    );
    console.log(
      isZh
        ? "  3) full     — 全部 5 个核心模块（含 pstack 严谨工程剧本）"
        : "  3) full     — All 5 core modules (including pstack)"
    );
    console.log(
      isZh
        ? "  4) creative — 路由 + 省Token + gflow 视频生图 + colab 云端算力"
        : "  4) creative — router + tokless + gflow + colab"
    );
    console.log(isZh ? "  5) custom   — 自定义逐项勾选" : "  5) custom   — Pick modules manually");

    const choice = (await rl.question(isZh ? "\n请选择 [1-5，默认 2]: " : "\nSelect [1-5, default 2]: ")).trim() || "2";
    if (choice === "1") return kitConfig.profiles.minimal;
    if (choice === "2") return kitConfig.profiles.standard;
    if (choice === "3") return kitConfig.profiles.full;
    if (choice === "4") return kitConfig.profiles.creative;

    console.log(isZh ? "\n模块列表：" : "\nModules:");
    kitConfig.modules.forEach((m, idx) => {
      const label = isZh ? m.nameZh : m.name;
      const desc = isZh ? m.descriptionZh : m.description;
      const defMark = m.defaultSelected ? (isZh ? " [默认]" : " [default]") : "";
      console.log(`  ${idx + 1}) ${m.id.padEnd(16)} — ${label}${defMark}\n     ${desc}`);
    });

    const raw = (
      await rl.question(
        isZh
          ? "\n输入要安装的序号（逗号分隔，直接回车使用默认组合）: "
          : "\nEnter comma-separated numbers (Enter for default selection): "
      )
    ).trim();

    if (!raw) {
      return kitConfig.modules.filter((m) => m.defaultSelected).map((m) => m.id);
    }

    const picked = [];
    for (const token of raw.split(/[\s,]+/)) {
      const idx = Number(token) - 1;
      if (Number.isInteger(idx) && idx >= 0 && idx < kitConfig.modules.length) {
        picked.push(kitConfig.modules[idx].id);
      }
    }
    if (picked.length === 0) {
      throw new Error(isZh ? "未选择任何有效模块。" : "No valid modules selected.");
    }
    return [...new Set(picked)];
  } finally {
    rl.close();
  }
}
