/**
 * user/custom.js — 原生主题兼容 + 界面汉化 + 聊天框右上角实时指标/看板胶囊 + 底部胶囊悬停遥测
 * 同时兼容 chuanban-antigravity-theme-patch v6.0+（原生 preset:"native" + #ag-ui-widgets）与 v5.5.x 旧版，
 * 并保持 core/ SHA-256 完整性与 2.5s 热重载兼容。
 */
(() => {
  const DASHBOARD_FILE_URL = '__AGY_KIT_DASHBOARD_URL__';
  const IS_SWARM_PLUGIN_FRAME = !!(
    window.location &&
    ((window.location.protocol === 'plugin:' && /^swarm--/i.test(window.location.hostname || '')) ||
      /^plugin:\/\/swarm--/i.test(String(window.location.href || '')))
  );

  const hasV6Widgets = () => !!document.getElementById('ag-ui-widgets');

  // 1. 仅在 v5.5.x 兜底：剥离 #ag-custom-fonts 中的主题/字体样式（Part I~III），保留 Part IV 胶囊样式
  function stripThemeKeepMetricsCss() {
    if (hasV6Widgets()) return;
    const styleEl = document.getElementById('ag-custom-fonts');
    if (styleEl && typeof styleEl.textContent === 'string') {
      const raw = styleEl.textContent;
      const part4Match = raw.match(/\/\*\s*=+\s*\r?\n\s*\*\s*PART\s+IV\b/i);
      if (part4Match && typeof part4Match.index === 'number') {
        const onlyPart4 = raw.slice(part4Match.index);
        if (styleEl.textContent !== onlyPart4) {
          styleEl.textContent = onlyPart4;
        }
      } else {
        const pillIdx = raw.indexOf(':is(#ag-live-metrics-pill');
        if (pillIdx > 0) {
          const lineStart = raw.lastIndexOf('\n', pillIdx);
          const sliced = raw.slice(lineStart >= 0 ? lineStart + 1 : pillIdx);
          if (styleEl.textContent !== sliced) {
            styleEl.textContent = sliced;
          }
        }
      }
    }

    const gsfLink = document.getElementById('ag-google-sans-flex-fonts');
    if (gsfLink) gsfLink.remove();
    const varStyle = document.getElementById('ag-user-theme-vars');
    if (varStyle) varStyle.remove();
  }

  // 2. 仅在 v5.5.x 兜底：禁用设置面板「外观界面」中的 📖 暖纸深色按钮与相关观察器
  function disableWarmNightButton() {
    if (hasV6Widgets()) return;
    if (window.__ag_appearance_toggle_observer) {
      try {
        window.__ag_appearance_toggle_observer.disconnect();
      } catch (e) {}
      window.__ag_appearance_toggle_observer = null;
    }
    if (window.__ag_appearance_btn_attr_observer) {
      try {
        window.__ag_appearance_btn_attr_observer.disconnect();
      } catch (e) {}
      window.__ag_appearance_btn_attr_observer = null;
    }
    if (window.__ag_theme_btn_tt_timer) {
      try {
        clearTimeout(window.__ag_theme_btn_tt_timer);
      } catch (e) {}
      window.__ag_theme_btn_tt_timer = null;
    }
    window.__ag_ensure_warm_night_btn_fn = null;
    window.__ag_sync_warm_night_btn_fn = null;
    window.__ag_set_dark_preset_fn = null;
    window.__ag_runtime_dark_preset = 'onyx';

    try {
      if (Storage.prototype.getItem.call(localStorage, 'theme-dark-flavor') === 'claude-warm') {
        Storage.prototype.removeItem.call(localStorage, 'theme-dark-flavor');
      }
    } catch (e) {}

    const tt = document.getElementById('ag-theme-btn-tooltip');
    if (tt) tt.remove();
    document.querySelectorAll('button[data-ag-warm-night-btn]').forEach((el) => el.remove());
    document.querySelectorAll('[data-ag-theme-toggle-group]').forEach((g) => {
      g.removeAttribute('data-ag-theme-toggle-group');
      g.removeAttribute('data-ag-active-night');
    });
    document.querySelectorAll('[data-ag-native-theme-slot]').forEach((b) => {
      b.removeAttribute('data-ag-native-theme-slot');
    });
  }

  // 3. 检测当前原生 Antigravity 明暗模式（v5.5.x 使用）
  function detectNativeDarkMode() {
    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const htmlDataTheme = htmlEl ? htmlEl.getAttribute('data-theme') : null;
    const sysDark = !!(
      typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches
    );
    if (IS_SWARM_PLUGIN_FRAME) {
      if (window.__ag_host_theme_mode === 'dark' || window.__ag_host_theme_mode === 'light') {
        return window.__ag_host_theme_mode === 'dark';
      }
      if (htmlDataTheme === 'dark') return true;
      if (htmlDataTheme === 'light') return false;
      return sysDark;
    }
    if (
      htmlDataTheme === 'dark' ||
      (bodyEl &&
        (bodyEl.classList.contains('dark') ||
          bodyEl.classList.contains('theme-dark') ||
          bodyEl.classList.contains('dark-theme')))
    ) {
      return true;
    }
    if (
      htmlDataTheme === 'light' ||
      (bodyEl &&
        (bodyEl.classList.contains('theme-light') ||
          bodyEl.classList.contains('light-theme') ||
          bodyEl.classList.contains('light')))
    ) {
      return false;
    }
    if (htmlEl && htmlEl.style.colorScheme === 'dark') return true;
    if (htmlEl && htmlEl.style.colorScheme === 'light') return false;
    if (bodyEl && (bodyEl.hasAttribute('data-agy-theme') || bodyEl.hasAttribute('data-newux-theme'))) {
      return false;
    }
    try {
      const stored = Storage.prototype.getItem.call(localStorage, 'theme-mode');
      if (stored === 'dark') return true;
      if (stored === 'light') return false;
    } catch (e) {}
    return sysDark;
  }

  function resolveCssVarHex6(propName, el, fallbackHex) {
    try {
      const raw = (getComputedStyle(el).getPropertyValue(propName) || '').trim();
      if (!raw) return fallbackHex;
      const cvs = document.createElement('canvas');
      cvs.width = 1;
      cvs.height = 1;
      const c2d = cvs.getContext('2d');
      if (!c2d) return fallbackHex;
      c2d.clearRect(0, 0, 1, 1);
      c2d.fillStyle = 'rgba(0, 0, 0, 0)';
      c2d.fillStyle = raw;
      c2d.fillRect(0, 0, 1, 1);
      const d = c2d.getImageData(0, 0, 1, 1).data;
      if (d[3] < 255) return fallbackHex;
      return (
        '#' +
        [d[0], d[1], d[2]]
          .map((n) => n.toString(16).padStart(2, '0'))
          .join('')
          .toUpperCase()
      );
    } catch (e) {
      return fallbackHex;
    }
  }

  // 4. v5.5.x 兜底：恢复原生窗口标题栏叠层色与 curtainView 底色
  function restoreNativeSurfaces() {
    if (hasV6Widgets()) return;
    const htmlEl = document.documentElement;
    if (htmlEl) {
      htmlEl.removeAttribute('data-ag-preset');
      htmlEl.removeAttribute('data-ag-dark-preset');
      htmlEl.removeAttribute('data-ag-wax-seal');
      htmlEl.removeAttribute('data-ag-custom-font-size');
    }

    if (IS_SWARM_PLUGIN_FRAME) {
      if (window.__ag_swarm_owned_cs && htmlEl) {
        htmlEl.style.removeProperty('color-scheme');
        window.__ag_swarm_owned_cs = false;
      }
      if (window.__ag_swarm_orig_data_theme !== undefined && htmlEl) {
        if (window.__ag_swarm_orig_data_theme === null) {
          htmlEl.removeAttribute('data-theme');
        } else {
          htmlEl.setAttribute('data-theme', window.__ag_swarm_orig_data_theme);
        }
        delete window.__ag_swarm_orig_data_theme;
      }
      return;
    }

    const isDark = detectNativeDarkMode();
    const targetEl = document.body || htmlEl;
    if (!targetEl) return;

    try {
      const setOverlay = window.electronNative?.setTitleBarOverlay;
      if (typeof setOverlay === 'function') {
        const bgHex = resolveCssVarHex6('--sidebar', targetEl, isDark ? '#131313' : '#FAFAFA');
        const fgHex = resolveCssVarHex6('--foreground', targetEl, isDark ? '#FAFAFA' : '#383A42');
        window.__ag_last_overlay_sig = bgHex + '|' + fgHex;
        Promise.resolve(setOverlay({ color: bgHex, symbolColor: fgHex })).catch(() => {});
      }
    } catch (e) {}

    try {
      const setThemeColor = window.electronNative?.wcvBrowser?.setThemeColor;
      if (typeof setThemeColor === 'function') {
        const bgHex = resolveCssVarHex6('--background', targetEl, isDark ? '#131313' : '#FAFAFA');
        window.__ag_last_curtain_hex = bgHex;
        Promise.resolve(setThemeColor(bgHex)).catch(() => {});
      }
    } catch (e) {}
  }

  let lastSyncedMode = null;
  function syncNativeModeOnly() {
    if (hasV6Widgets()) return;
    try {
      const htmlEl = document.documentElement;
      if (htmlEl) {
        htmlEl.removeAttribute('data-ag-preset');
        htmlEl.removeAttribute('data-ag-dark-preset');
        htmlEl.removeAttribute('data-ag-wax-seal');
      }
      const mode = detectNativeDarkMode() ? 'dark' : 'light';
      if (htmlEl && htmlEl.getAttribute('data-ag-theme-mode') !== mode) {
        htmlEl.setAttribute('data-ag-theme-mode', mode);
      }
      window.__ag_resolved_theme_mode = mode;
      if (!IS_SWARM_PLUGIN_FRAME && lastSyncedMode !== mode) {
        lastSyncedMode = mode;
        if (typeof window.__agSyncHostThemeMode === 'function') {
          try {
            window.__agSyncHostThemeMode(mode);
          } catch (e) {}
        }
      }
    } catch (e) {}
  }

  function applyNativeModeAdapter() {
    if (hasV6Widgets()) {
      if (!window.__ag_kit_native_init_done) {
        window.__ag_kit_native_init_done = true;
        try {
          if (Storage.prototype.getItem.call(localStorage, 'theme-color-flavor') !== 'native') {
            Storage.prototype.setItem.call(localStorage, 'theme-color-flavor', 'native');
            window.__ag_runtime_light_preset = 'native';
            if (typeof window.__ag_sync_preset_fn === 'function') {
              window.__ag_sync_preset_fn();
            }
          }
        } catch (e) {}
      }
      return;
    }

    stripThemeKeepMetricsCss();
    disableWarmNightButton();
    syncNativeModeOnly();
    restoreNativeSurfaces();

    window.__ag_sync_preset_fn = syncNativeModeOnly;
    window.__ag_set_host_dark_preset = () => {};
    if (ctx && typeof ctx === 'object') {
      ctx.syncPreset = syncNativeModeOnly;
    }
  }

  applyNativeModeAdapter();

  // 5. 常驻注入 <style id="ag-kit-top-capsule-style">（v6.0+ 在 native 模式下会禁用 user/custom.css，因此必须独立注入）
  const TOP_STYLE_ID = 'ag-kit-top-capsule-style';
  const TOP_CAPSULE_ID = 'ag-kit-top-capsule';
  const TOP_STYLE_CSS = `
[data-testid="menu-option-description"][data-ag-desc-zh] > * {
  display: none !important;
}
[data-testid="menu-option-description"][data-ag-desc-zh]::before {
  content: attr(data-ag-desc-zh);
}
#${TOP_CAPSULE_ID} {
  position: fixed;
  z-index: 2147483000;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 4px 0 9px;
  border-radius: 999px;
  font-size: 11.5px;
  line-height: 1;
  font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
  -webkit-app-region: no-drag;
  user-select: none;
  backdrop-filter: blur(8px);
  transition: opacity 140ms ease, border-color 140ms ease, background-color 140ms ease;
}
html:not([data-ag-theme-mode="dark"]) body:not(.dark) #${TOP_CAPSULE_ID} {
  background: color-mix(in srgb, var(--card, #ffffff) 90%, transparent);
  border: 1px solid var(--border, rgba(0, 0, 0, 0.12));
  color: var(--foreground, #1f2328);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}
html[data-ag-theme-mode="dark"] body #${TOP_CAPSULE_ID},
body.dark #${TOP_CAPSULE_ID} {
  background: color-mix(in srgb, var(--card, #1d2028) 90%, transparent);
  border: 1px solid var(--border, rgba(255, 255, 255, 0.14));
  color: var(--foreground, #e6e9ef);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
}
#${TOP_CAPSULE_ID} .ag-kit-top-metrics {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 260px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  cursor: pointer;
  padding: 2px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  -webkit-app-region: no-drag;
}
#${TOP_CAPSULE_ID} .ag-kit-top-metrics svg.ag-ctx-ring {
  width: 13px;
  height: 13px;
  flex: 0 0 auto;
}
#${TOP_CAPSULE_ID} .ag-kit-top-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--muted-foreground, #8b94a7);
  flex: 0 0 auto;
}
#${TOP_CAPSULE_ID} .ag-kit-top-sep {
  width: 1px;
  height: 12px;
  background: var(--border, rgba(128, 128, 128, 0.28));
  flex: 0 0 auto;
}
#${TOP_CAPSULE_ID} .ag-kit-top-dash-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 20px;
  padding: 0 7px;
  border-radius: 999px;
  border: 0;
  background: transparent;
  color: var(--muted-foreground, inherit);
  font-family: var(--font-sans, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Microsoft YaHei UI', sans-serif);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  -webkit-app-region: no-drag;
  transition: background-color 120ms ease, color 120ms ease;
}
#${TOP_CAPSULE_ID} .ag-kit-top-dash-btn:hover {
  background: rgba(128, 128, 128, 0.14);
  color: var(--foreground, inherit);
}
#${TOP_CAPSULE_ID}[data-ag-kit-hidden="1"] {
  opacity: 0 !important;
  pointer-events: none !important;
}
`.trim();

  function ensureTopCapsuleStyle() {
    const target = document.head || document.documentElement;
    if (!target) return;
    let styleEl = document.getElementById(TOP_STYLE_ID);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = TOP_STYLE_ID;
      target.appendChild(styleEl);
    }
    if (styleEl.textContent !== TOP_STYLE_CSS) {
      styleEl.textContent = TOP_STYLE_CSS;
    }
    if (styleEl.disabled) styleEl.disabled = false;
  }

  ensureTopCapsuleStyle();

  // 6. 快捷指令 (/) 与提及菜单模糊搜索高亮态的描述中文无损同步
  const RE_CURLY_APOS = /[\u2018\u2019]/g;
  const dictObj = (ctx && ctx.dict) || window.__ag_i18n_dict || {};
  const longDictEntries = [];
  for (const k in dictObj) {
    const v = dictObj[k];
    if (typeof v === 'string' && k.length >= 20) {
      longDictEntries.push([k, k.replace(RE_CURLY_APOS, "'"), v]);
    }
  }

  function lookupFuzzyDescZh(rawText) {
    const trimmed = String(rawText || '').trim();
    if (!trimmed) return null;
    const direct = dictObj[trimmed];
    if (typeof direct === 'string' && direct !== trimmed) return direct;
    const norm = trimmed.replace(RE_CURLY_APOS, "'");
    if (norm !== trimmed) {
      const directNorm = dictObj[norm];
      if (typeof directNorm === 'string' && directNorm !== trimmed) return directNorm;
    }
    if (trimmed.startsWith('\u2026') && trimmed.length > 8) {
      const tail = trimmed.slice(1);
      const tailNorm = tail.replace(RE_CURLY_APOS, "'");
      for (let i = 0; i < longDictEntries.length; i++) {
        const entry = longDictEntries[i];
        if (entry[0].endsWith(tail) || entry[1].endsWith(tailNorm)) {
          return entry[2];
        }
      }
    }
    return null;
  }

  function clearTypeaheadFuzzyAttrs() {
    try {
      document.querySelectorAll('[data-ag-desc-zh]').forEach((el) => {
        el.removeAttribute('data-ag-desc-zh');
      });
    } catch (e) {}
  }

  function syncTypeaheadFuzzyDescriptions() {
    if (ctx && ctx.modules && ctx.modules.i18n === false) {
      clearTypeaheadFuzzyAttrs();
      return;
    }
    let descEls;
    try {
      descEls = document.querySelectorAll(
        '#typeahead-menu [data-testid="menu-option-description"], [data-mention-menu] [data-testid="menu-option-description"]'
      );
    } catch (e) {
      return;
    }
    for (let i = 0; i < descEls.length; i++) {
      const descEl = descEls[i];
      const hasFuzzy = !!descEl.querySelector('[data-testid="fuzzy-match-highlight"]');
      if (!hasFuzzy) {
        if (descEl.hasAttribute('data-ag-desc-zh')) {
          descEl.removeAttribute('data-ag-desc-zh');
        }
        continue;
      }
      const zh = lookupFuzzyDescZh(descEl.textContent);
      if (zh) {
        if (descEl.getAttribute('data-ag-desc-zh') !== zh) {
          descEl.setAttribute('data-ag-desc-zh', zh);
        }
      } else if (descEl.hasAttribute('data-ag-desc-zh')) {
        descEl.removeAttribute('data-ag-desc-zh');
      }
    }
  }

  let typeaheadRafId = 0;
  let typeaheadObserver = null;
  function scheduleTypeaheadSync() {
    if (typeaheadRafId) return;
    typeaheadRafId = requestAnimationFrame(() => {
      typeaheadRafId = 0;
      syncTypeaheadFuzzyDescriptions();
    });
  }

  function mountTypeaheadFuzzyObserver() {
    if (IS_SWARM_PLUGIN_FRAME || typeaheadObserver || !document.body || typeof MutationObserver !== 'function') {
      return;
    }
    typeaheadObserver = new MutationObserver(() => {
      if (!document.getElementById('typeahead-menu') && !document.querySelector('[data-mention-menu]')) {
        return;
      }
      scheduleTypeaheadSync();
    });
    typeaheadObserver.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    syncTypeaheadFuzzyDescriptions();
  }

  mountTypeaheadFuzzyObserver();

  // 7. 聊天框右上角实时胶囊（镜像底部速度/上下文并一键打开内置 Token 统计或本地 HTML 看板）
  let topCapsuleTimer = null;
  let topPillObserver = null;
  let observedPillNode = null;
  let topTooltipShowTimer = null;
  let topTooltipHideTimer = null;
  let topTooltipOwnerActive = false;
  let lastMetricsSig = '';
  let lastPosSig = '';
  let lastLabelSig = '';

  function findPrimaryBottomPill() {
    return (
      document.getElementById('ag-live-metrics-pill') ||
      document.querySelector('.ag-live-metrics-pill, [data-ag-metrics-pill="1"]')
    );
  }

  function openLocalHtml() {
    if (DASHBOARD_FILE_URL.startsWith('file://') && typeof window.__agOpenInBrowser === 'function') {
      try {
        window.__agOpenInBrowser(DASHBOARD_FILE_URL);
        return true;
      } catch (e) {}
    }
    return false;
  }

  function openAnalytics() {
    if (typeof window.__ag_open_token_analytics_tab === 'function') {
      try {
        window.__ag_open_token_analytics_tab();
        return;
      } catch (e) {}
    }
    openLocalHtml();
  }

  function clearTopTooltipShowTimer() {
    if (topTooltipShowTimer) {
      clearTimeout(topTooltipShowTimer);
      topTooltipShowTimer = null;
    }
  }

  function clearTopTooltipHideTimer() {
    if (topTooltipHideTimer) {
      clearTimeout(topTooltipHideTimer);
      topTooltipHideTimer = null;
    }
  }

  function hideTopTooltip() {
    clearTopTooltipHideTimer();
    const tt = document.getElementById('ag-live-metrics-tooltip');
    if (tt && topTooltipOwnerActive) {
      tt.removeAttribute('data-visible');
      tt.style.top = '';
      tt.style.bottom = '';
    }
    topTooltipOwnerActive = false;
  }

  function scheduleTopTooltipHide(delayMs = 160) {
    clearTopTooltipHideTimer();
    topTooltipHideTimer = setTimeout(() => {
      topTooltipHideTimer = null;
      const tt = document.getElementById('ag-live-metrics-tooltip');
      const cap = document.getElementById(TOP_CAPSULE_ID);
      const metricsBtn = cap?.querySelector('.ag-kit-top-metrics');
      if (
        (metricsBtn && typeof metricsBtn.matches === 'function' && metricsBtn.matches(':hover')) ||
        (tt && typeof tt.matches === 'function' && tt.matches(':hover'))
      ) {
        return;
      }
      hideTopTooltip();
    }, delayMs);
  }

  function showTopTooltip(metricsBtn) {
    const primaryPill = findPrimaryBottomPill();
    const map = window.__ag_pill_tooltip_map;
    const ttHtml = primaryPill && map && typeof map.get === 'function' ? map.get(primaryPill) : '';
    if (!ttHtml || !metricsBtn || !metricsBtn.isConnected) return;

    let tt = document.getElementById('ag-live-metrics-tooltip');
    if (!tt && document.body) {
      tt = document.createElement('div');
      tt.id = 'ag-live-metrics-tooltip';
      tt.setAttribute('data-ag-token-ui', '1');
      tt.setAttribute('role', 'tooltip');
      document.body.appendChild(tt);
    }
    if (!tt) return;

    if (!tt.__ag_kit_top_hover_bound) {
      tt.__ag_kit_top_hover_bound = true;
      tt.addEventListener('mouseenter', () => {
        if (topTooltipOwnerActive) {
          clearTopTooltipHideTimer();
        }
      });
      tt.addEventListener('mouseleave', () => {
        if (topTooltipOwnerActive) {
          scheduleTopTooltipHide(160);
        }
      });
    }

    if (tt.innerHTML !== ttHtml) {
      tt.innerHTML = ttHtml;
    }

    const cap = document.getElementById(TOP_CAPSULE_ID);
    const anchorRect = (cap || metricsBtn).getBoundingClientRect();
    const ttWidth = Math.min(450, Math.max(370, tt.offsetWidth || 400));
    const left = Math.max(12, Math.min(anchorRect.right - ttWidth, window.innerWidth - ttWidth - 12));

    topTooltipOwnerActive = true;
    tt.style.bottom = 'auto';
    tt.style.top = Math.round(anchorRect.bottom + 8) + 'px';
    tt.style.left = Math.round(left) + 'px';
    tt.setAttribute('data-visible', '1');
  }

  function formatCompactPillSegments(rawText) {
    const parts = String(rawText || '')
      .split(/[·•]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return '';
    if (parts.some((p) => /采样中|Measuring/i.test(p))) {
      return parts.find((p) => /采样中|Measuring/i.test(p)) || parts[0];
    }
    const speedPart = parts.find((p) => /tok\/s/i.test(p));
    const ctxPart = parts.find((p) => /^Ctx\b|上下文|%/i.test(p));
    if (speedPart && ctxPart) {
      return `${speedPart} · ${ctxPart}`;
    }
    return parts.slice(0, 2).join(' · ');
  }

  function ensureTopCapsule() {
    if (IS_SWARM_PLUGIN_FRAME || !document.body) return null;
    ensureTopCapsuleStyle();

    let cap = document.getElementById(TOP_CAPSULE_ID);
    if (!cap) {
      cap = document.createElement('div');
      cap.id = TOP_CAPSULE_ID;
      cap.setAttribute('data-ag-kit-top', '1');
      cap.setAttribute('data-ag-token-ui', '1');

      const metricsBtn = document.createElement('button');
      metricsBtn.type = 'button';
      metricsBtn.className = 'ag-kit-top-metrics';

      const sep = document.createElement('span');
      sep.className = 'ag-kit-top-sep';
      sep.setAttribute('aria-hidden', 'true');

      const dashBtn = document.createElement('button');
      dashBtn.type = 'button';
      dashBtn.className = 'ag-kit-top-dash-btn';
      dashBtn.innerHTML =
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M3 3v18h18"/><rect x="7" y="10" width="3" height="7" rx="0.8"/>' +
        '<rect x="12" y="6" width="3" height="11" rx="0.8"/><rect x="17" y="13" width="3" height="4" rx="0.8"/></svg>' +
        '<span class="ag-kit-top-dash-lbl">统计</span>';

      cap.appendChild(metricsBtn);
      cap.appendChild(sep);
      cap.appendChild(dashBtn);

      const handleClick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.shiftKey) {
          openLocalHtml();
        } else {
          openAnalytics();
        }
      };
      metricsBtn.addEventListener('click', handleClick);
      dashBtn.addEventListener('click', handleClick);

      cap.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openLocalHtml();
      });

      metricsBtn.addEventListener('mouseenter', () => {
        clearTopTooltipHideTimer();
        clearTopTooltipShowTimer();
        topTooltipShowTimer = setTimeout(() => {
          topTooltipShowTimer = null;
          if (!metricsBtn.isConnected) return;
          if (typeof metricsBtn.matches === 'function' && !metricsBtn.matches(':hover')) return;
          showTopTooltip(metricsBtn);
        }, 180);
      });

      metricsBtn.addEventListener('mouseleave', () => {
        clearTopTooltipShowTimer();
        scheduleTopTooltipHide(160);
      });

      document.body.appendChild(cap);
    } else if (cap.parentElement !== document.body) {
      document.body.appendChild(cap);
    }

    return cap;
  }

  function observePrimaryPill(pill) {
    if (observedPillNode === pill) return;
    if (topPillObserver) {
      try {
        topPillObserver.disconnect();
      } catch (e) {}
      topPillObserver = null;
    }
    observedPillNode = pill || null;
    if (!pill || typeof MutationObserver !== 'function') return;
    topPillObserver = new MutationObserver(() => {
      syncTopCapsuleContent();
      positionTopCapsule();
    });
    topPillObserver.observe(pill, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['style', 'class', 'data-ag-rendered-cid'],
    });
  }

  function syncTopCapsuleContent() {
    if (IS_SWARM_PLUGIN_FRAME) return;
    const cap = ensureTopCapsule();
    if (!cap) return;

    const metricsBtn = cap.querySelector('.ag-kit-top-metrics');
    const dashBtn = cap.querySelector('.ag-kit-top-dash-btn');
    const dashLbl = cap.querySelector('.ag-kit-top-dash-lbl');
    if (!metricsBtn || !dashBtn || !dashLbl) return;

    const isEn = document.documentElement?.getAttribute('data-ag-lang') === 'en';
    const wantDashLabel = isEn ? 'Stats' : '统计';
    const wantMetricsTip = isEn
      ? 'Hover for live details · Click to open Token Analytics · Right-click / Shift+Click for HTML Dashboard'
      : '悬停查看遥测详情 · 左键打开内置 Token 统计 · 右键 / Shift+左键打开本地 HTML 看板';
    const wantDashTip = isEn
      ? 'Click for Token Analytics · Right-click / Shift+Click for HTML Dashboard'
      : '左键打开内置 Token 统计 · 右键 / Shift+左键打开本地 HTML 看板';
    const labelSig = `${wantDashLabel}|${isEn ? 'en' : 'zh'}`;
    if (lastLabelSig !== labelSig) {
      lastLabelSig = labelSig;
      dashLbl.textContent = wantDashLabel;
      metricsBtn.title = wantMetricsTip;
      dashBtn.title = wantDashTip;
    }

    const primaryPill = findPrimaryBottomPill();
    observePrimaryPill(primaryPill);

    let nextText = '';
    let ringHtml = '';
    if (primaryPill && primaryPill.style.display !== 'none') {
      const textEl =
        primaryPill.querySelector('.ag-live-metrics-text, #ag-live-metrics-text') || primaryPill;
      const rawText = (textEl.textContent || '').trim();
      if (rawText) {
        nextText = formatCompactPillSegments(rawText);
        const ringEl = primaryPill.querySelector('svg.ag-ctx-ring');
        if (ringEl) {
          ringHtml = ringEl.outerHTML;
        }
      }
    }

    if (!nextText) {
      nextText = isEn ? 'Usage' : '用量待采样';
    }

    const metricsSig = `${ringHtml ? 'ring' : 'dot'}|${ringHtml}|${nextText}`;
    if (metricsSig === lastMetricsSig) return;
    lastMetricsSig = metricsSig;

    metricsBtn.textContent = '';
    if (ringHtml) {
      const tmp = document.createElement('span');
      tmp.innerHTML = ringHtml;
      const svg = tmp.firstElementChild;
      if (svg) {
        metricsBtn.appendChild(svg);
      } else {
        const dot = document.createElement('span');
        dot.className = 'ag-kit-top-dot';
        metricsBtn.appendChild(dot);
      }
    } else {
      const dot = document.createElement('span');
      dot.className = 'ag-kit-top-dot';
      metricsBtn.appendChild(dot);
    }
    const labelSpan = document.createElement('span');
    labelSpan.className = 'ag-kit-top-text';
    labelSpan.textContent = nextText;
    metricsBtn.appendChild(labelSpan);
  }

  function isSettingsOrModalOpen() {
    const candidates = document.querySelectorAll('.settings-modal-container, .settings-modal-backdrop');
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (el.getAttribute('aria-hidden') === 'true') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      const st = getComputedStyle(el);
      if (st.display !== 'none' && st.visibility !== 'hidden' && Number(st.opacity || 1) > 0) {
        return true;
      }
    }
    return false;
  }

  function findActiveChatPaneRect() {
    const primaryPill = findPrimaryBottomPill();
    let paneEl = null;

    if (primaryPill) {
      const paneHolder = primaryPill.closest('[data-pane-id]');
      if (paneHolder) {
        paneEl = paneHolder.querySelector('[data-testid="conversation-view"]') || paneHolder;
      }
    }

    if (!paneEl) {
      const views = document.querySelectorAll('[data-testid="conversation-view"]');
      for (let i = 0; i < views.length; i++) {
        const v = views[i];
        if (v.closest('[data-pane-unfocused]')) continue;
        const r = v.getBoundingClientRect();
        if (r.width > 120 && r.height > 120) {
          paneEl = v;
          break;
        }
      }
    }

    if (!paneEl) {
      paneEl = document.querySelector('main');
    }

    if (paneEl) {
      const r = paneEl.getBoundingClientRect();
      if (r.width > 120 && r.height > 80) {
        return { left: r.left, right: r.right, top: r.top };
      }
    }
    return { left: 0, right: window.innerWidth, top: 44 };
  }

  function positionTopCapsule() {
    if (IS_SWARM_PLUGIN_FRAME) return;
    const cap = ensureTopCapsule();
    if (!cap) return;

    if (isSettingsOrModalOpen() || window.innerWidth < 360) {
      if (cap.getAttribute('data-ag-kit-hidden') !== '1') {
        cap.setAttribute('data-ag-kit-hidden', '1');
      }
      return;
    }

    const { left: paneLeft, right: paneRight, top: convTop } = findActiveChatPaneRect();
    const headerTop = 0;
    const headerBottom = convTop >= 30 && convTop <= 72 ? convTop : 44;
    const paneCenterX = paneLeft + (paneRight - paneLeft) * 0.45;
    const isWin = /Win/i.test(navigator.platform || navigator.userAgent || '');

    let leftLimit = paneLeft + 12;
    let rightLimit = paneRight - 12;
    if (isWin && window.innerWidth - paneRight <= 24) {
      rightLimit = Math.min(rightLimit, window.innerWidth - 148);
    }

    const controls = document.querySelectorAll(
      'button, a, [role="button"], [data-testid="custom-window-controls"]'
    );
    for (let i = 0; i < controls.length; i++) {
      const el = controls[i];
      if (cap.contains(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (r.bottom <= headerTop || r.top >= headerBottom + 4) continue;
      if (r.left >= paneCenterX && r.left <= paneRight + 8) {
        rightLimit = Math.min(rightLimit, r.left - 8);
      } else if (r.right <= paneCenterX + 48 && r.left >= paneLeft - 4) {
        leftLimit = Math.max(leftLimit, r.right + 10);
      }
    }

    const capW = cap.offsetWidth || 185;
    const capH = cap.offsetHeight || 26;
    let topPx;
    let rightPx;
    if (rightLimit - leftLimit >= capW + 8) {
      topPx = Math.round(headerTop + Math.max(4, (headerBottom - headerTop - capH) / 2));
      rightPx = Math.round(Math.max(12, window.innerWidth - rightLimit));
    } else {
      topPx = Math.round(Math.max(headerBottom + 6, convTop + 8));
      rightPx = Math.round(Math.max(12, window.innerWidth - paneRight + 14));
    }

    if (cap.getAttribute('data-ag-kit-hidden') === '1') {
      cap.removeAttribute('data-ag-kit-hidden');
    }
    const posSig = `${topPx}:${rightPx}`;
    if (posSig !== lastPosSig) {
      lastPosSig = posSig;
      cap.style.top = `${topPx}px`;
      cap.style.right = `${rightPx}px`;
    }
  }

  function syncTopCapsule() {
    syncTopCapsuleContent();
    positionTopCapsule();
  }

  const onResize = () => positionTopCapsule();
  if (!IS_SWARM_PLUGIN_FRAME) {
    syncTopCapsule();
    window.addEventListener('resize', onResize, { passive: true });
    topCapsuleTimer = setInterval(syncTopCapsule, 1200);
  }

  const onPostLoad = () => {
    applyNativeModeAdapter();
    ensureTopCapsuleStyle();
    mountTypeaheadFuzzyObserver();
    syncTopCapsule();
  };
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', onPostLoad, { once: true });
  }
  if (document.readyState !== 'complete') {
    window.addEventListener('load', onPostLoad, { once: true });
  }

  if (ctx && typeof ctx.onCleanup === 'function') {
    ctx.onCleanup(() => {
      try {
        window.removeEventListener('DOMContentLoaded', onPostLoad);
        window.removeEventListener('load', onPostLoad);
        window.removeEventListener('resize', onResize);
      } catch (e) {}
      if (topCapsuleTimer) {
        clearInterval(topCapsuleTimer);
        topCapsuleTimer = null;
      }
      clearTopTooltipShowTimer();
      clearTopTooltipHideTimer();
      hideTopTooltip();
      if (topPillObserver) {
        try {
          topPillObserver.disconnect();
        } catch (e) {}
        topPillObserver = null;
      }
      observedPillNode = null;
      if (typeaheadObserver) {
        try {
          typeaheadObserver.disconnect();
        } catch (e) {}
        typeaheadObserver = null;
      }
      if (typeaheadRafId) {
        try {
          cancelAnimationFrame(typeaheadRafId);
        } catch (e) {}
        typeaheadRafId = 0;
      }
      clearTypeaheadFuzzyAttrs();
      const cap = document.getElementById(TOP_CAPSULE_ID);
      if (cap) cap.remove();
      const st = document.getElementById(TOP_STYLE_ID);
      if (st) st.remove();
    });
  }
})();
