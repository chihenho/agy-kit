export function renderDashboardHtml(report, defaultLang = "zh") {
  const safeJson = JSON.stringify(report).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
  const initialLang = defaultLang === "en" ? "en" : "zh";

  return `<!DOCTYPE html>
<html lang="${initialLang === "zh" ? "zh-CN" : "en"}" data-theme="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Antigravity Usage Dashboard</title>
  <style>
    :root {
      --bg: #0f1117;
      --card: #171a23;
      --border: #262b38;
      --text: #e6e9ef;
      --muted: #8b94a7;
      --accent: #6366f1;
      --cyan: #22d3ee;
      --green: #34d399;
      --amber: #f59e0b;
      --h0: #1f2430;
      --h1: #1d4ed8;
      --h2: #2563eb;
      --h3: #06b6d4;
      --h4: #34d399;
    }
    html[data-theme="light"] {
      --bg: #f6f8fa;
      --card: #ffffff;
      --border: #d8dee4;
      --text: #1f2328;
      --muted: #57606a;
      --accent: #4f46e5;
      --cyan: #0891b2;
      --green: #059669;
      --amber: #d97706;
      --h0: #ebedf0;
      --h1: #9be9a8;
      --h2: #40c463;
      --h3: #30a14e;
      --h4: #216e39;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Microsoft YaHei UI", sans-serif;
      line-height: 1.5;
    }
    .wrap { max-width: 1180px; margin: 0 auto; }
    header {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
      gap: 12px; margin-bottom: 20px;
    }
    h1 { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.01em; }
    .sub { color: var(--muted); font-size: 13px; margin-top: 2px; }
    .controls { display: flex; gap: 8px; }
    button {
      background: var(--card); color: var(--text); border: 1px solid var(--border);
      border-radius: 8px; padding: 6px 12px; font-size: 13px; cursor: pointer;
    }
    button:hover { border-color: var(--accent); }
    .kpis {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 12px; margin-bottom: 18px;
    }
    .card {
      background: var(--card); border: 1px solid var(--border); border-radius: 12px;
      padding: 16px;
    }
    .kpi-label { color: var(--muted); font-size: 12px; margin-bottom: 6px; }
    .kpi-val { font-size: 24px; font-weight: 700; font-variant-numeric: tabular-nums; }
    .kpi-sub { color: var(--muted); font-size: 12px; margin-top: 4px; }
    .grid-2 { display: grid; grid-template-columns: 1.25fr 1fr; gap: 14px; margin-bottom: 18px; }
    @media (max-width: 900px) { .grid-2 { grid-template-columns: 1fr; } }
    .card-title { font-size: 14px; font-weight: 600; margin: 0 0 12px 0; display: flex; justify-content: space-between; align-items: center; }
    .heatmap-wrap { overflow-x: auto; padding-bottom: 4px; }
    .heatmap { display: grid; grid-auto-flow: column; grid-template-rows: repeat(7, 13px); gap: 3px; width: max-content; }
    .cell {
      width: 13px; height: 13px; border-radius: 3px; background: var(--h0);
      transition: transform 0.1s;
    }
    .cell:hover { transform: scale(1.25); outline: 1px solid var(--text); }
    .l0 { background: var(--h0); } .l1 { background: var(--h1); } .l2 { background: var(--h2); }
    .l3 { background: var(--h3); } .l4 { background: var(--h4); }
    .legend { display: flex; align-items: center; gap: 5px; font-size: 11px; color: var(--muted); }
    .legend .cell { width: 10px; height: 10px; }
    .bars { display: flex; align-items: flex-end; gap: 4px; height: 110px; padding-top: 8px; }
    .bar-col { flex: 1; min-width: 6px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; }
    .bar { width: 100%; background: linear-gradient(180deg, var(--cyan), var(--accent)); border-radius: 3px 3px 0 0; min-height: 2px; }
    .hour-bars { display: flex; align-items: flex-end; gap: 3px; height: 84px; margin-top: 8px; }
    .hour-bar { flex: 1; background: var(--accent); opacity: 0.85; border-radius: 2px 2px 0 0; min-height: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; font-variant-numeric: tabular-nums; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); }
    th { color: var(--muted); font-weight: 500; font-size: 12px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
    .pill { display: inline-block; padding: 2px 7px; border-radius: 99px; font-size: 11px; border: 1px solid var(--border); color: var(--cyan); }
    .split { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 10px; font-size: 12px; color: var(--muted); }
    footer { margin-top: 20px; color: var(--muted); font-size: 12px; text-align: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <h1 id="title"></h1>
        <div class="sub" id="subtitle"></div>
      </div>
      <div class="controls">
        <button id="langBtn" type="button">EN / 中文</button>
        <button id="themeBtn" type="button">Theme</button>
      </div>
    </header>

    <section class="kpis" id="kpis"></section>

    <section class="grid-2">
      <div class="card">
        <div class="card-title">
          <span id="hmTitle"></span>
          <div class="legend"><span id="lessLbl"></span><span class="cell l0"></span><span class="cell l1"></span><span class="cell l2"></span><span class="cell l3"></span><span class="cell l4"></span><span id="moreLbl"></span></div>
        </div>
        <div class="heatmap-wrap"><div class="heatmap" id="heatmap"></div></div>
        <div class="sub" id="hmHover" style="margin-top:8px;min-height:18px;"></div>
      </div>
      <div class="card">
        <div class="card-title"><span id="trendTitle"></span></div>
        <div class="bars" id="dailyBars"></div>
        <div class="card-title" style="margin-top:16px;margin-bottom:4px;"><span id="hourTitle"></span></div>
        <div class="hour-bars" id="hourBars"></div>
        <div class="split" id="outputSplit"></div>
      </div>
    </section>

    <section class="card" style="margin-bottom:18px;">
      <div class="card-title"><span id="modelTitle"></span></div>
      <div style="overflow-x:auto;"><table><thead id="modelHead"></thead><tbody id="modelBody"></tbody></table></div>
    </section>

    <section class="card">
      <div class="card-title"><span id="convTitle"></span></div>
      <div style="overflow-x:auto;"><table><thead id="convHead"></thead><tbody id="convBody"></tbody></table></div>
    </section>

    <footer id="footNote"></footer>
  </div>

  <script id="report-data" type="application/json">${safeJson}</script>
  <script>
    const REPORT = JSON.parse(document.getElementById("report-data").textContent);
    let lang = ${JSON.stringify(initialLang)};

    const I18N = {
      zh: {
        title: "Antigravity 本地用量看板（纯只读）",
        sub: (s) => \`统计窗口：最近 \${s.days || "全部"} 天 · 扫描会话 \${s.conversationsActive}/\${s.conversationsScanned} · 活跃 \${s.activeDaysCount} 天\`,
        totalTokens: "总 Token 消耗",
        cacheRate: "缓存命中率",
        peakCtx: "单轮峰值上下文",
        turns: "模型响应轮次",
        estCost: "等价 API 参考费用",
        estNote: "按公开 API 费率估算，非实际账单",
        hmTitle: "近 16 周活跃热力图（5 档分位）",
        less: "少", more: "多",
        trendTitle: "近期每日 Token 趋势",
        hourTitle: "24 小时活跃分布",
        modelTitle: "按模型消耗分布",
        convTitle: "高消耗会话 Top 15",
        colsModel: ["模型", "轮次", "新输入", "缓存读取", "输出", "总 Token", "缓存率", "估算费用"],
        colsConv: ["会话 ID", "主模型", "轮次", "峰值上下文", "总 Token", "缓存率", "估算费用", "最近活跃"],
        split: (s) => \`思考链轮次: \${s.thinkingTurns} · 工具调用轮次: \${s.toolCallTurns} · 纯文本轮次: \${s.plainReplyTurns}\`,
        foot: "由 agy-kit usage-dashboard 纯本地只读扫描 transcript.jsonl 生成 · 零修改客户端二进制",
      },
      en: {
        title: "Antigravity Usage Dashboard (Read-Only)",
        sub: (s) => \`Window: last \${s.days || "all"} days · Active conversations: \${s.conversationsActive}/\${s.conversationsScanned} · Active days: \${s.activeDaysCount}\`,
        totalTokens: "Total Tokens",
        cacheRate: "Cache Hit Rate",
        peakCtx: "Peak Context Window",
        turns: "Model Turns",
        estCost: "Est. API Reference Cost",
        estNote: "List-price estimate only; not billing",
        hmTitle: "16-Week Activity Heatmap (5 Levels)",
        less: "Less", more: "More",
        trendTitle: "Recent Daily Token Trend",
        hourTitle: "Hourly Activity (0–23h)",
        modelTitle: "Usage by Model",
        convTitle: "Top 15 Heaviest Conversations",
        colsModel: ["Model", "Turns", "Input", "Cache Read", "Output", "Total", "Cache %", "Est. Ref $"],
        colsConv: ["Conversation", "Primary Model", "Turns", "Peak Ctx", "Total", "Cache %", "Est. Ref $", "Last Active"],
        split: (s) => \`Thinking turns: \${s.thinkingTurns} · Tool-call turns: \${s.toolCallTurns} · Direct turns: \${s.plainReplyTurns}\`,
        foot: "Generated locally by agy-kit usage-dashboard (read-only transcript.jsonl scan; zero host/binary modifications)",
      }
    };

    function fmt(n) {
      if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
      if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
      if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
      return String(Math.round(n || 0));
    }

    function render() {
      const t = I18N[lang];
      const s = REPORT.summary;
      document.getElementById("title").textContent = t.title;
      document.getElementById("subtitle").textContent = t.sub(s);
      document.getElementById("hmTitle").textContent = t.hmTitle;
      document.getElementById("lessLbl").textContent = t.less;
      document.getElementById("moreLbl").textContent = t.more;
      document.getElementById("trendTitle").textContent = t.trendTitle;
      document.getElementById("hourTitle").textContent = t.hourTitle;
      document.getElementById("modelTitle").textContent = t.modelTitle;
      document.getElementById("convTitle").textContent = t.convTitle;
      document.getElementById("outputSplit").textContent = t.split(s);
      document.getElementById("footNote").textContent = t.foot;

      const kpis = [
        [t.totalTokens, fmt(s.totalTokens), \`in \${fmt(s.totalInput)} · cache \${fmt(s.totalCacheRead)} · out \${fmt(s.totalOutput)}\`],
        [t.cacheRate, s.cacheHitRate + "%", \`\${fmt(s.totalCacheRead)} / \${fmt(s.totalInput + s.totalCacheRead)}\`],
        [t.peakCtx, fmt(s.peakContext), "max(input + cache_read)"],
        [t.turns, fmt(s.totalTurns), \`\${s.activeDaysCount} active days\`],
        [t.estCost, "$" + s.estCostUsd.toFixed(2), t.estNote],
      ];
      document.getElementById("kpis").innerHTML = kpis.map(([l, v, sub]) =>
        \`<div class="card"><div class="kpi-label">\${l}</div><div class="kpi-val">\${v}</div><div class="kpi-sub">\${sub}</div></div>\`
      ).join("");

      const hm = document.getElementById("heatmap");
      hm.innerHTML = "";
      const cells = REPORT.heatmap.cells || [];
      const padStart = cells.length > 0 ? cells[0].weekday : 0;
      for (let i = 0; i < padStart; i++) {
        const blank = document.createElement("div");
        hm.appendChild(blank);
      }
      for (const c of cells) {
        const el = document.createElement("div");
        el.className = "cell l" + c.level;
        el.title = \`\${c.date}: \${fmt(c.tokens)} tokens (\${c.turns} turns, ~$\${c.estCostUsd})\`;
        el.onmouseenter = () => {
          document.getElementById("hmHover").textContent = el.title;
        };
        hm.appendChild(el);
      }

      const daily = REPORT.dailySeries || [];
      const maxD = Math.max(1, ...daily.map((d) => d.tokens));
      document.getElementById("dailyBars").innerHTML = daily.map((d) => {
        const h = Math.max(3, Math.round((d.tokens / maxD) * 100));
        return \`<div class="bar-col" title="\${d.date}: \${fmt(d.tokens)} (\${d.turns} turns)"><div class="bar" style="height:\${h}%"></div></div>\`;
      }).join("");

      const hrs = REPORT.hourly || [];
      const maxH = Math.max(1, ...hrs.map((h) => h.tokens));
      document.getElementById("hourBars").innerHTML = hrs.map((h) => {
        const pct = Math.max(3, Math.round((h.tokens / maxH) * 100));
        return \`<div class="hour-bar" style="height:\${pct}%" title="\${String(h.hour).padStart(2,"0")}:00 — \${fmt(h.tokens)} tokens (\${h.turns} turns)"></div>\`;
      }).join("");

      document.getElementById("modelHead").innerHTML = "<tr>" + t.colsModel.map((c) => \`<th>\${c}</th>\`).join("") + "</tr>";
      document.getElementById("modelBody").innerHTML = (REPORT.models || []).map((m) =>
        \`<tr><td class="mono">\${m.model}</td><td>\${m.turns}</td><td>\${fmt(m.input)}</td><td>\${fmt(m.cacheRead)}</td><td>\${fmt(m.output)}</td><td><strong>\${fmt(m.totalTokens)}</strong></td><td><span class="pill">\${m.cacheHitRate}%</span></td><td>$\${m.estCostUsd.toFixed(2)}</td></tr>\`
      ).join("");

      document.getElementById("convHead").innerHTML = "<tr>" + t.colsConv.map((c) => \`<th>\${c}</th>\`).join("") + "</tr>";
      document.getElementById("convBody").innerHTML = (REPORT.topConversations || []).map((c) =>
        \`<tr><td class="mono">\${c.shortId}</td><td class="mono">\${c.primaryModel}</td><td>\${c.turns}</td><td>\${fmt(c.peakContext)}</td><td><strong>\${fmt(c.totalTokens)}</strong></td><td>\${c.cacheHitRate}%</td><td>$\${c.estCostUsd.toFixed(2)}</td><td class="mono">\${c.lastActiveAt.slice(0, 16).replace("T", " ")}</td></tr>\`
      ).join("");
    }

    document.getElementById("langBtn").onclick = () => { lang = lang === "zh" ? "en" : "zh"; render(); };
    document.getElementById("themeBtn").onclick = () => {
      const root = document.documentElement;
      root.setAttribute("data-theme", root.getAttribute("data-theme") === "dark" ? "light" : "dark");
    };
    render();
  </script>
</body>
</html>
`;
}
