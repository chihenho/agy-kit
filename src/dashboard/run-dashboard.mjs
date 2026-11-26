#!/usr/bin/env node

import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { collectUsageStats, formatSummaryText } from "./collector.mjs";
import { renderDashboardHtml } from "./render-html.mjs";

export function parseDashboardArgs(argv) {
  const opts = {
    days: 90,
    out: join(homedir(), ".gemini", "antigravity", "usage-dashboard.html"),
    brainDir: join(homedir(), ".gemini", "antigravity", "brain"),
    lang: "zh",
    json: false,
    open: true,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--days" && argv[i + 1]) {
      const raw = argv[i + 1].trim().toLowerCase();
      opts.days = raw === "all" ? 0 : Number(raw);
      i += 1;
    } else if (arg === "--out" && argv[i + 1]) {
      opts.out = resolve(argv[i + 1]);
      i += 1;
    } else if (arg === "--brain" && argv[i + 1]) {
      opts.brainDir = resolve(argv[i + 1]);
      i += 1;
    } else if (arg === "--lang" && argv[i + 1]) {
      opts.lang = argv[i + 1].trim().toLowerCase() === "en" ? "en" : "zh";
      i += 1;
    } else if (arg === "--json") {
      opts.json = true;
    } else if (arg === "--no-open") {
      opts.open = false;
    }
  }
  return opts;
}

function openInBrowser(filePath) {
  if (process.platform === "win32") {
    execFile("cmd.exe", ["/c", "start", "", filePath], () => {});
  } else if (process.platform === "darwin") {
    execFile("open", [filePath], () => {});
  } else {
    execFile("xdg-open", [filePath], () => {});
  }
}

export function runDashboard(argv = process.argv.slice(2)) {
  const opts = parseDashboardArgs(argv);
  const report = collectUsageStats({ brainDir: opts.brainDir, days: opts.days });
  const html = renderDashboardHtml(report, opts.lang);

  mkdirSync(dirname(opts.out), { recursive: true });
  writeFileSync(opts.out, html, "utf8");

  if (opts.json) {
    console.log(JSON.stringify({ out: opts.out, ...report }, null, 2));
  } else {
    console.log(formatSummaryText(report, opts.lang));
    console.log(`\nDashboard HTML -> ${opts.out}`);
    if (opts.open) {
      openInBrowser(opts.out);
    }
  }
  return { out: opts.out, report };
}

const isEntry =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop());

if (isEntry) {
  runDashboard();
}
