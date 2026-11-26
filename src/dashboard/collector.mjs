import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

// Reference API list pricing per 1M tokens (USD) for rough local comparison only.
const MODEL_PRICING = [
  { match: /opus/i, input: 15.0, cacheRead: 1.5, output: 75.0 },
  { match: /sonnet/i, input: 3.0, cacheRead: 0.3, output: 15.0 },
  { match: /haiku/i, input: 0.8, cacheRead: 0.08, output: 4.0 },
  { match: /flash/i, input: 0.15, cacheRead: 0.0375, output: 0.6 },
  { match: /neon|pro|carbon|hydrogen/i, input: 1.25, cacheRead: 0.3125, output: 10.0 },
];
const FALLBACK_PRICE = { input: 1.25, cacheRead: 0.3125, output: 10.0 };

function getModelPrice(model) {
  const m = String(model || "");
  for (const row of MODEL_PRICING) {
    if (row.match.test(m)) return row;
  }
  return FALLBACK_PRICE;
}

export function estimateTurnCostUsd(model, input, cacheRead, output) {
  const p = getModelPrice(model);
  return (
    (input * p.input + cacheRead * p.cacheRead + output * p.output) / 1_000_000
  );
}

function toLocalDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatCompactNumber(num) {
  const n = Number(num || 0);
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(Math.round(n));
}

export function collectUsageStats({
  brainDir = join(homedir(), ".gemini", "antigravity", "brain"),
  days = 90,
  now = new Date(),
} = {}) {
  const daysNum = days === "all" || days === 0 ? 0 : Math.max(1, Number(days) || 90);
  const cutoffMs = daysNum > 0 ? now.getTime() - daysNum * 24 * 60 * 60 * 1000 : 0;

  const summary = {
    generatedAt: now.toISOString(),
    days: daysNum,
    brainDir,
    conversationsScanned: 0,
    conversationsActive: 0,
    totalTurns: 0,
    totalInput: 0,
    totalCacheRead: 0,
    totalOutput: 0,
    totalTokens: 0,
    cacheHitRate: 0,
    peakContext: 0,
    estCostUsd: 0,
    activeDaysCount: 0,
    thinkingTurns: 0,
    toolCallTurns: 0,
    plainReplyTurns: 0,
  };

  const byModelMap = new Map();
  const byDayMap = new Map();
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, tokens: 0, turns: 0 }));
  const conversations = [];

  if (!existsSync(brainDir)) {
    return {
      summary,
      models: [],
      heatmap: buildHeatmapGrid(byDayMap, now, 112),
      dailySeries: [],
      hourly,
      topConversations: [],
    };
  }

  const dirs = readdirSync(brainDir, { withFileTypes: true }).filter((d) => d.isDirectory());

  for (const dir of dirs) {
    const tp = join(brainDir, dir.name, ".system_generated", "logs", "transcript.jsonl");
    if (!existsSync(tp)) continue;

    let fileStat;
    try {
      fileStat = statSync(tp);
    } catch {
      continue;
    }
    if (cutoffMs > 0 && fileStat.mtimeMs < cutoffMs - 86_400_000) {
      continue;
    }

    summary.conversationsScanned += 1;

    let raw;
    try {
      raw = readFileSync(tp, "utf8");
    } catch {
      continue;
    }

    let convTurns = 0;
    let convInput = 0;
    let convCache = 0;
    let convOutput = 0;
    let convPeak = 0;
    let convCost = 0;
    let convLastAt = 0;
    const convModelCounts = new Map();

    const lines = raw.split("\n");
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i].trim();
      if (!line || (!line.includes("input_tokens") && !line.includes("output_tokens"))) continue;

      let row;
      try {
        row = JSON.parse(line);
      } catch {
        continue;
      }

      const inp = Number(row.input_tokens || 0);
      const cache = Number(row.cache_read_tokens || 0);
      const out = Number(row.output_tokens || 0);
      if (inp <= 0 && cache <= 0 && out <= 0) continue;

      const ts = row.created_at ? Date.parse(row.created_at) : fileStat.mtimeMs;
      if (Number.isFinite(ts) && cutoffMs > 0 && ts < cutoffMs) continue;

      const dt = new Date(Number.isFinite(ts) ? ts : fileStat.mtimeMs);
      const model = String(row.model || "unknown");
      const total = inp + cache + out;
      const ctxSize = inp + cache;
      const cost = estimateTurnCostUsd(model, inp, cache, out);
      const hasThinking = Boolean(row.thinking);
      const hasTools = Array.isArray(row.tool_calls) && row.tool_calls.length > 0;

      summary.totalTurns += 1;
      summary.totalInput += inp;
      summary.totalCacheRead += cache;
      summary.totalOutput += out;
      summary.totalTokens += total;
      summary.estCostUsd += cost;
      if (ctxSize > summary.peakContext) summary.peakContext = ctxSize;

      if (hasThinking) summary.thinkingTurns += 1;
      if (hasTools) summary.toolCallTurns += 1;
      if (!hasThinking && !hasTools) summary.plainReplyTurns += 1;

      // Model aggregation
      let mAgg = byModelMap.get(model);
      if (!mAgg) {
        mAgg = {
          model,
          turns: 0,
          input: 0,
          cacheRead: 0,
          output: 0,
          totalTokens: 0,
          estCostUsd: 0,
          thinkingTurns: 0,
          toolCallTurns: 0,
        };
        byModelMap.set(model, mAgg);
      }
      mAgg.turns += 1;
      mAgg.input += inp;
      mAgg.cacheRead += cache;
      mAgg.output += out;
      mAgg.totalTokens += total;
      mAgg.estCostUsd += cost;
      if (hasThinking) mAgg.thinkingTurns += 1;
      if (hasTools) mAgg.toolCallTurns += 1;

      // Daily aggregation
      const dayKey = toLocalDateKey(dt);
      let dAgg = byDayMap.get(dayKey);
      if (!dAgg) {
        dAgg = { date: dayKey, tokens: 0, input: 0, cacheRead: 0, output: 0, turns: 0, estCostUsd: 0 };
        byDayMap.set(dayKey, dAgg);
      }
      dAgg.tokens += total;
      dAgg.input += inp;
      dAgg.cacheRead += cache;
      dAgg.output += out;
      dAgg.turns += 1;
      dAgg.estCostUsd += cost;

      // Hourly aggregation
      const hr = dt.getHours();
      if (hr >= 0 && hr < 24) {
        hourly[hr].tokens += total;
        hourly[hr].turns += 1;
      }

      // Per-conversation stats
      convTurns += 1;
      convInput += inp;
      convCache += cache;
      convOutput += out;
      if (ctxSize > convPeak) convPeak = ctxSize;
      convCost += cost;
      if (dt.getTime() > convLastAt) convLastAt = dt.getTime();
      convModelCounts.set(model, (convModelCounts.get(model) || 0) + 1);
    }

    if (convTurns > 0) {
      summary.conversationsActive += 1;
      let primaryModel = "unknown";
      let bestCnt = -1;
      for (const [m, c] of convModelCounts.entries()) {
        if (c > bestCnt) {
          bestCnt = c;
          primaryModel = m;
        }
      }
      const denom = convInput + convCache;
      conversations.push({
        id: dir.name,
        shortId: dir.name.slice(0, 8),
        turns: convTurns,
        input: convInput,
        cacheRead: convCache,
        output: convOutput,
        totalTokens: convInput + convCache + convOutput,
        peakContext: convPeak,
        cacheHitRate: denom > 0 ? Number(((convCache / denom) * 100).toFixed(1)) : 0,
        estCostUsd: Number(convCost.toFixed(2)),
        primaryModel,
        lastActiveAt: new Date(convLastAt || fileStat.mtimeMs).toISOString(),
      });
    }
  }

  const totalPromptDenom = summary.totalInput + summary.totalCacheRead;
  summary.cacheHitRate =
    totalPromptDenom > 0
      ? Number(((summary.totalCacheRead / totalPromptDenom) * 100).toFixed(1))
      : 0;
  summary.estCostUsd = Number(summary.estCostUsd.toFixed(2));
  summary.activeDaysCount = byDayMap.size;

  const models = [...byModelMap.values()]
    .map((m) => {
      const denom = m.input + m.cacheRead;
      return {
        ...m,
        cacheHitRate: denom > 0 ? Number(((m.cacheRead / denom) * 100).toFixed(1)) : 0,
        estCostUsd: Number(m.estCostUsd.toFixed(2)),
      };
    })
    .sort((a, b) => b.totalTokens - a.totalTokens);

  const dailySeries = [...byDayMap.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30)
    .map((d) => ({ ...d, estCostUsd: Number(d.estCostUsd.toFixed(2)) }));

  const topConversations = conversations
    .sort((a, b) => b.totalTokens - a.totalTokens)
    .slice(0, 15);

  return {
    summary,
    models,
    heatmap: buildHeatmapGrid(byDayMap, now, 112),
    dailySeries,
    hourly,
    topConversations,
  };
}

export function buildHeatmapGrid(byDayMap, now = new Date(), totalDays = 112) {
  const nonZeroTotals = [...byDayMap.values()]
    .map((d) => d.tokens)
    .filter((v) => v > 0)
    .sort((a, b) => a - b);

  const quantile = (q) => {
    if (nonZeroTotals.length === 0) return 0;
    const idx = Math.min(nonZeroTotals.length - 1, Math.floor(q * (nonZeroTotals.length - 1)));
    return nonZeroTotals[idx];
  };
  const q1 = quantile(0.25);
  const q2 = quantile(0.5);
  const q3 = quantile(0.75);

  const cells = [];
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(end);
  start.setDate(end.getDate() - (totalDays - 1));

  for (let i = 0; i < totalDays; i += 1) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = toLocalDateKey(d);
    const day = byDayMap.get(key);
    const tokens = day?.tokens || 0;
    let level = 0;
    if (tokens > 0) {
      if (tokens <= q1) level = 1;
      else if (tokens <= q2) level = 2;
      else if (tokens <= q3) level = 3;
      else level = 4;
    }
    cells.push({
      date: key,
      weekday: d.getDay(),
      tokens,
      turns: day?.turns || 0,
      estCostUsd: Number((day?.estCostUsd || 0).toFixed(2)),
      level,
    });
  }

  return { cells, thresholds: { q1, q2, q3 } };
}

export function formatSummaryText(report, lang = "zh") {
  const { summary, models, topConversations } = report;
  const isZh = lang === "zh";
  const lines = [];
  lines.push(
    isZh
      ? `=== Antigravity 只读用量报告（最近 ${summary.days || "全部"} 天）===`
      : `=== Antigravity Usage Report (last ${summary.days || "all"} days) ===`
  );
  lines.push(
    isZh
      ? `会话数: ${summary.conversationsActive}/${summary.conversationsScanned} | 活跃天数: ${summary.activeDaysCount} | 模型轮次: ${summary.totalTurns}`
      : `Conversations: ${summary.conversationsActive}/${summary.conversationsScanned} | Active days: ${summary.activeDaysCount} | Turns: ${summary.totalTurns}`
  );
  lines.push(
    isZh
      ? `总 Token: ${formatCompactNumber(summary.totalTokens)} (输入 ${formatCompactNumber(summary.totalInput)} / 缓存读取 ${formatCompactNumber(summary.totalCacheRead)} / 输出 ${formatCompactNumber(summary.totalOutput)})`
      : `Total Tokens: ${formatCompactNumber(summary.totalTokens)} (in ${formatCompactNumber(summary.totalInput)} / cache ${formatCompactNumber(summary.totalCacheRead)} / out ${formatCompactNumber(summary.totalOutput)})`
  );
  lines.push(
    isZh
      ? `缓存命中率: ${summary.cacheHitRate}% | 单轮峰值上下文: ${formatCompactNumber(summary.peakContext)} | 等价 API 估算: $${summary.estCostUsd}`
      : `Cache Hit: ${summary.cacheHitRate}% | Peak Context: ${formatCompactNumber(summary.peakContext)} | Est. API Ref Cost: $${summary.estCostUsd}`
  );

  if (models.length > 0) {
    lines.push(isZh ? "\n按模型分布 (Top 5):" : "\nBy Model (Top 5):");
    for (const m of models.slice(0, 5)) {
      lines.push(
        `  - ${m.model.padEnd(28)} ${formatCompactNumber(m.totalTokens).padStart(8)} | turns=${String(m.turns).padStart(5)} | cache=${m.cacheHitRate}% | ~$${m.estCostUsd}`
      );
    }
  }

  if (topConversations.length > 0) {
    lines.push(isZh ? "\n高消耗会话 (Top 3):" : "\nTop Conversations (Top 3):");
    for (const c of topConversations.slice(0, 3)) {
      lines.push(
        `  - ${c.shortId}  total=${formatCompactNumber(c.totalTokens).padStart(8)}  peakCtx=${formatCompactNumber(c.peakContext).padStart(7)}  turns=${c.turns}  (${c.primaryModel})`
      );
    }
  }

  return lines.join("\n");
}
