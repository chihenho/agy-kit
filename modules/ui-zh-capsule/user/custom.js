/**
 * user/custom.js — 原生主题兼容 + 快捷指令/提及菜单模糊匹配中文同步（仅保留底部输入框胶囊，不挂载顶栏胶囊）
 * 同时兼容 chuanban-antigravity-theme-patch v6.0+（原生 preset:"native" + #ag-ui-widgets）与 v5.5.x 旧版，
 * 并保持 core/ SHA-256 完整性与 2.5s 热重载兼容。
 */
(() => {
  const IS_SWARM_PLUGIN_FRAME = !!(
    window.location &&
    ((window.location.protocol === 'plugin:' && /^swarm--/i.test(window.location.hostname || '')) ||
      /^plugin:\/\/swarm--/i.test(String(window.location.href || '')))
  );

  const hasV6Widgets = () => !!document.getElementById('ag-ui-widgets');

  function removeStaleTopCapsule() {
    const staleCap = document.getElementById('ag-kit-top-capsule');
    if (staleCap) staleCap.remove();
    const staleTopStyle = document.getElementById('ag-kit-top-capsule-style');
    if (staleTopStyle) staleTopStyle.remove();
  }

  // 1. 仅在 v5.5.x 兜底：剥离 #ag-custom-fonts 中的主题/字体样式（Part I~III），保留 Part IV 底部胶囊样式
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

  removeStaleTopCapsule();
  applyNativeModeAdapter();

  // 5. 常驻注入最小样式 <style id="ag-kit-fuzzy-i18n-style">（v6.0+ 在 native 模式下会禁用 user/custom.css）
  const FUZZY_STYLE_ID = 'ag-kit-fuzzy-i18n-style';
  const FUZZY_STYLE_CSS = `
[data-testid="menu-option-description"][data-ag-desc-zh] > * {
  display: none !important;
}
[data-testid="menu-option-description"][data-ag-desc-zh]::before {
  content: attr(data-ag-desc-zh);
}
`.trim();

  function ensureFuzzyI18nStyle() {
    const target = document.head || document.documentElement;
    if (!target) return;
    let styleEl = document.getElementById(FUZZY_STYLE_ID);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = FUZZY_STYLE_ID;
      target.appendChild(styleEl);
    }
    if (styleEl.textContent !== FUZZY_STYLE_CSS) {
      styleEl.textContent = FUZZY_STYLE_CSS;
    }
    if (styleEl.disabled) styleEl.disabled = false;
  }

  ensureFuzzyI18nStyle();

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

  const onPostLoad = () => {
    removeStaleTopCapsule();
    applyNativeModeAdapter();
    ensureFuzzyI18nStyle();
    mountTypeaheadFuzzyObserver();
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
      } catch (e) {}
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
      removeStaleTopCapsule();
      const fuzzyStyle = document.getElementById(FUZZY_STYLE_ID);
      if (fuzzyStyle) fuzzyStyle.remove();
    });
  }
})();
