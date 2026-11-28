/**
 * user/custom.js —
 *   1) 移除 Anthropic Serif / Mono 字体与所有其他第三方预设主题（莫兰迪 / Absolutely! / 暖纸 / 深海石青）
 *   2) 默认启用 Classic Windows 98 主题（复用 Windows/macOS 系统自带像素字体）并在设置「外观界面」提供 [系统 | 浅色 | 深色 | 98] 切换
 *   3) 保留底部输入框实时指标胶囊 + 内置「Token 统计」+ `/` 和 `@` 模糊匹配中文描述覆盖
 */
(() => {
  const IS_SWARM_PLUGIN_FRAME = !!(
    window.location &&
    ((window.location.protocol === 'plugin:' && /^swarm--/i.test(window.location.hostname || '')) ||
      /^plugin:\/\/swarm--/i.test(String(window.location.href || '')))
  );

  const KIT_THEME_STORAGE_KEY = 'ag-kit-theme';
  const KIT_CUSTOM_STYLE_ID = 'ag-kit-custom-style';
  const WIN98_BTN_ATTR = 'data-ag-kit-win98-btn';
  const hasV6Widgets = () => !!document.getElementById('ag-ui-widgets');

  function detectOsName() {
    const plat = String(navigator.platform || navigator.userAgent || '');
    if (/Mac|Darwin/i.test(plat)) return 'darwin';
    if (/Win/i.test(plat)) return 'win32';
    return 'linux';
  }

  const IS_WINDOWS = detectOsName() === 'win32';

  function removeStaleAssets() {
    const staleCap = document.getElementById('ag-kit-top-capsule');
    if (staleCap) staleCap.remove();
    const staleTopStyle = document.getElementById('ag-kit-top-capsule-style');
    if (staleTopStyle) staleTopStyle.remove();
    const staleFuzzy = document.getElementById('ag-kit-fuzzy-i18n-style');
    if (staleFuzzy) staleFuzzy.remove();
  }

  // 1. 剥离 #ag-font-faces 中的 Anthropic Serif / Anthropic Mono 字体注册块（保留其余字体与节点）
  function stripAnthropicFontFaces() {
    const ffEl = document.getElementById('ag-font-faces');
    if (!ffEl || typeof ffEl.textContent !== 'string') return;
    const raw = ffEl.textContent;
    if (!/Anthropic\s+(?:Serif|Mono)/i.test(raw)) return;
    const stripped = raw.replace(/@font-face\s*\{[\s\S]*?\}/gi, (block) =>
      /Anthropic\s+(?:Serif|Mono)/i.test(block) ? '' : block
    );
    const cleaned = stripped.replace(/\n{3,}/g, '\n\n').trim();
    if (ffEl.textContent !== cleaned) {
      ffEl.textContent = cleaned;
    }
  }

  // 2. 彻底去除 chuanban 其它预设主题（莫兰迪 / Absolutely! / 暖纸深色 / 深海石青），仅留原生 + Win98
  function stripExtraChuanbanThemeArtifacts() {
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
    window.__ag_set_dark_preset_fn = () => {};
    window.__ag_handle_custom_theme_btn_click = () => {};
    window.__ag_handle_native_theme_btn_hover = () => {};
    window.__ag_handle_native_theme_btn_click = () => {
      setKitTheme('native');
    };

    const tt = document.getElementById('ag-theme-btn-tooltip');
    if (tt) tt.remove();
    document.querySelectorAll('button[data-ag-morandi-btn], button[data-ag-warm-night-btn]').forEach((el) => el.remove());
    document.querySelectorAll('[data-ag-sys-follow-row]').forEach((el) => el.remove());
    document.querySelectorAll('svg[data-ag-agy-logo], svg[data-ag-claude-spark]').forEach((el) => el.remove());
    document.querySelectorAll('[data-ag-theme-toggle-group]').forEach((g) => {
      g.removeAttribute('data-ag-theme-toggle-group');
      g.removeAttribute('data-ag-active-slot');
      g.removeAttribute('data-ag-active-night');
    });
    document.querySelectorAll('[data-ag-native-theme-slot]').forEach((b) => {
      b.removeAttribute('data-ag-native-theme-slot');
    });
  }

  function stripThemeKeepMetricsCssFallback() {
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

  function detectNativeDarkMode() {
    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const htmlDataTheme = htmlEl ? htmlEl.getAttribute('data-theme') : null;
    const sysDark = !!(
      typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches
    );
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
    try {
      const stored = Storage.prototype.getItem.call(localStorage, 'theme-mode');
      if (stored === 'dark') return true;
      if (stored === 'light') return false;
    } catch (e) {}
    return sysDark;
  }

  function enforceChuanbanNativeBase() {
    if (hasV6Widgets()) {
      try {
        if (Storage.prototype.getItem.call(localStorage, 'theme-color-flavor') !== 'native') {
          Storage.prototype.setItem.call(localStorage, 'theme-color-flavor', 'native');
        }
        window.__ag_runtime_light_preset = 'native';
        if (document.documentElement.getAttribute('data-ag-preset') !== 'native') {
          if (typeof window.__ag_sync_preset_fn === 'function') {
            window.__ag_sync_preset_fn();
          }
        }
      } catch (e) {}
      return;
    }

    stripThemeKeepMetricsCssFallback();
    const htmlEl = document.documentElement;
    if (htmlEl) {
      htmlEl.removeAttribute('data-ag-preset');
      htmlEl.removeAttribute('data-ag-dark-preset');
      htmlEl.removeAttribute('data-ag-wax-seal');
      const mode = detectNativeDarkMode() ? 'dark' : 'light';
      if (htmlEl.getAttribute('data-ag-theme-mode') !== mode) {
        htmlEl.setAttribute('data-ag-theme-mode', mode);
      }
      window.__ag_resolved_theme_mode = mode;
    }
    window.__ag_sync_preset_fn = () => enforceChuanbanNativeBase();
  }

  // 3. v6.0+ 在 preset:"native" 下会禁用 #antigravity-user-custom-style，将其镜像到常驻 #ag-kit-custom-style
  function syncKitCustomStyle() {
    const userStyle = document.getElementById('antigravity-user-custom-style');
    const head = document.head || document.documentElement;
    if (!head) return;

    const userDisabled = !userStyle || userStyle.disabled || (userStyle.sheet && userStyle.sheet.disabled);
    let mirror = document.getElementById(KIT_CUSTOM_STYLE_ID);

    if (!userDisabled) {
      if (mirror) mirror.remove();
      return;
    }

    const cssText = userStyle?.textContent || '';
    if (!cssText.trim()) return;

    if (!mirror) {
      mirror = document.createElement('style');
      mirror.id = KIT_CUSTOM_STYLE_ID;
      head.appendChild(mirror);
    }
    if (mirror.textContent !== cssText) {
      mirror.textContent = cssText;
    }
    if (mirror.disabled) mirror.disabled = false;
  }

  // 4. Win98 主题状态控制与标题栏同步（仅 Windows 启用，macOS/Linux 保持纯净原生外观）
  function getInitialKitTheme() {
    if (!IS_WINDOWS) return 'native';
    try {
      const saved = Storage.prototype.getItem.call(localStorage, KIT_THEME_STORAGE_KEY);
      if (saved === 'win98' || saved === 'native') return saved;
    } catch (e) {}
    return 'win98';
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
      c2d.fillStyle = raw;
      c2d.fillRect(0, 0, 1, 1);
      const d = c2d.getImageData(0, 0, 1, 1).data;
      if (d[3] < 255) return fallbackHex;
      return '#' + [d[0], d[1], d[2]].map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase();
    } catch (e) {
      return fallbackHex;
    }
  }

  function syncDesktopSurfacesForKitTheme(theme) {
    if (IS_SWARM_PLUGIN_FRAME) return;
    const isWin98 = theme === 'win98';
    const isDark = !isWin98 && detectNativeDarkMode();
    const targetEl = document.body || document.documentElement;

    try {
      const setOverlay = window.electronNative?.setTitleBarOverlay;
      if (typeof setOverlay === 'function') {
        const bgHex = isWin98
          ? '#D4D0C8'
          : resolveCssVarHex6('--sidebar', targetEl, isDark ? '#131313' : '#FAFAFA');
        const fgHex = isWin98
          ? '#1A1A1A'
          : resolveCssVarHex6('--foreground', targetEl, isDark ? '#FAFAFA' : '#383A42');
        Promise.resolve(setOverlay({ color: bgHex, symbolColor: fgHex })).catch(() => {});
      }
    } catch (e) {}

    try {
      const setThemeColor = window.electronNative?.wcvBrowser?.setThemeColor;
      if (typeof setThemeColor === 'function') {
        const bgHex = isWin98
          ? '#FAF9F6'
          : resolveCssVarHex6('--background', targetEl, isDark ? '#131313' : '#FAFAFA');
        Promise.resolve(setThemeColor(bgHex)).catch(() => {});
      }
    } catch (e) {}
  }

  function applyKitTheme(theme) {
    const htmlEl = document.documentElement;
    if (!htmlEl) return;
    if (!htmlEl.getAttribute('data-ag-os')) {
      htmlEl.setAttribute('data-ag-os', detectOsName());
    }
    const effective = IS_WINDOWS && theme === 'win98' ? 'win98' : 'native';
    if (!IS_WINDOWS) {
      try {
        Storage.prototype.removeItem.call(localStorage, KIT_THEME_STORAGE_KEY);
      } catch (e) {}
      document.querySelectorAll(`button[${WIN98_BTN_ATTR}="1"]`).forEach((b) => b.remove());
    }
    if (effective === 'win98') {
      if (htmlEl.getAttribute('data-ag-kit-theme') !== 'win98') {
        htmlEl.setAttribute('data-ag-kit-theme', 'win98');
      }
    } else if (htmlEl.hasAttribute('data-ag-kit-theme')) {
      htmlEl.removeAttribute('data-ag-kit-theme');
    }
    syncDesktopSurfacesForKitTheme(effective);
    syncWin98ButtonState();
    syncWin98Icons();
  }

  const WIN98_ICON_ATTR = 'data-ag-win98-icon';

  function clearWin98Icons() {
    document.querySelectorAll(`svg[${WIN98_ICON_ATTR}]`).forEach((svg) => {
      svg.removeAttribute(WIN98_ICON_ATTR);
    });
  }

  function resolveWin98IconName(svg) {
    if (!svg || !(svg instanceof Element)) return '';
    if (svg.closest('[data-ag-token-ui]:not(#ag-token-nav-btn)')) return '';

    const testHolder = svg.closest('[data-testid], #ag-token-nav-btn');
    const tid = testHolder ? testHolder.getAttribute('data-testid') || testHolder.id || '' : '';
    if (tid === 'ag-token-nav-btn') return 'sysmon';
    if (tid === 'settings-button' || tid === 'settings-nav-item-General') return 'settings';
    if (tid === 'settings-nav-item-Appearance') return 'display';
    if (tid === 'settings-nav-item-Shortcuts') return 'keyboard';
    if (tid === 'settings-nav-item-Notifications') return 'bell';
    if (tid === 'settings-nav-item-Models') return 'chip';
    if (tid === 'settings-nav-item-Browser') return 'globe';
    if (tid === 'voice-start-button') return 'mic';
    if (tid === 'send-button') return 'send';

    const cls = String(svg.getAttribute('class') || '');
    if (/\blucide-chevron-|\blucide-ellipsis\b|\blucide-more-/.test(cls)) return '';

    if (tid === 'project-header') {
      const rect = svg.getBoundingClientRect();
      if (rect.width >= 12 && rect.height >= 12) return 'folder';
      return '';
    }

    const btn = svg.closest('button, a, [role="button"], [role="menuitem"]');
    if (!btn) {
      if (/\blucide-folder\b/.test(cls)) return 'folder';
      return '';
    }

    if (btn.classList.contains('agy-send-button')) return 'send';

    const label = `${btn.getAttribute('aria-label') || ''} ${btn.getAttribute('title') || ''} ${btn.textContent || ''}`
      .replace(/\s+/g, ' ')
      .trim();

    if (/\blucide-folder\b/.test(cls)) return 'folder';
    if (/\blucide-plus\b|\blucide-square-pen\b/.test(cls) || /^(?:\+\s*)?(?:新建对话|New Chat)$/i.test(label)) {
      return 'new-doc';
    }
    if (/\blucide-clock\b|\blucide-history\b|\blucide-timer\b/.test(cls) || /^(?:自动化任务|Automations)$/i.test(label)) {
      return 'clock';
    }
    if (
      /\blucide-briefcase\b|\blucide-wrench\b|\blucide-blocks\b|\blucide-puzzle\b/.test(cls) ||
      /^(?:技能与自定义|Skills)$/i.test(label)
    ) {
      return 'toolbox';
    }
    if (/\blucide-settings\b/.test(cls) || /^(?:系统设置|Settings)$/i.test(label)) {
      return 'settings';
    }
    if (/\blucide-search\b/.test(cls) || /^(?:搜索|Search)$/i.test(label)) {
      return 'search';
    }
    if (/\blucide-arrow-left\b/.test(cls) || /^(?:后退|返回|Back)$/i.test(label)) {
      return 'back';
    }
    if (/\blucide-arrow-right\b/.test(cls) || /^(?:前进|Forward)$/i.test(label)) {
      return 'forward';
    }
    if (/\blucide-mic\b/.test(cls)) return 'mic';
    if (/\blucide-send\b/.test(cls)) return 'send';

    return '';
  }

  function syncWin98Icons() {
    if (!IS_WINDOWS || document.documentElement?.getAttribute('data-ag-kit-theme') !== 'win98') {
      clearWin98Icons();
      return;
    }

    const roots = document.querySelectorAll(
      '[data-testid="conversation-list-sidebar"], [data-testid="title-menu-bar"], [data-testid="settings-sidebar"], [data-testid="input-box-bottom-toolbar"], [data-testid="send-button"], .agy-send-button, [data-testid="voice-start-button"], [data-testid="settings-button"], #ag-token-nav-btn'
    );
    const seen = new Set();
    roots.forEach((root) => {
      const svgs = root.matches('svg') ? [root] : root.querySelectorAll('svg');
      svgs.forEach((svg) => {
        if (seen.has(svg)) return;
        seen.add(svg);
        const iconName = resolveWin98IconName(svg);
        if (iconName) {
          if (svg.getAttribute(WIN98_ICON_ATTR) !== iconName) {
            svg.setAttribute(WIN98_ICON_ATTR, iconName);
          }
        } else if (svg.hasAttribute(WIN98_ICON_ATTR)) {
          svg.removeAttribute(WIN98_ICON_ATTR);
        }
      });
    });
  }

  function setKitTheme(theme) {
    if (!IS_WINDOWS) {
      applyKitTheme('native');
      return;
    }
    const next = theme === 'native' ? 'native' : 'win98';
    try {
      Storage.prototype.setItem.call(localStorage, KIT_THEME_STORAGE_KEY, next);
    } catch (e) {}
    applyKitTheme(next);
  }

  // 5. 设置 -> 外观界面挂载「98」按钮（[系统 | 浅色 | 深色 | 98]）
  function classifyNativeThemeBtns(group) {
    const btns = Array.from(group.querySelectorAll('button')).filter(
      (b) => !b.hasAttribute(WIN98_BTN_ATTR) && !b.hasAttribute('data-ag-morandi-btn') && !b.hasAttribute('data-ag-warm-night-btn')
    );
    if (btns.length !== 3) return null;
    const isMatch = (b, dStart) => {
      const p = b.querySelector('svg path');
      return p && String(p.getAttribute('d') || '').startsWith(dStart);
    };
    if (isMatch(btns[0], 'M263.85-140') && isMatch(btns[1], 'M565-395') && isMatch(btns[2], 'M481.15-140')) {
      return { sysBtn: btns[0], lightBtn: btns[1], darkBtn: btns[2] };
    }
    return null;
  }

  function syncWin98ButtonState() {
    const isWin98 = document.documentElement?.getAttribute('data-ag-kit-theme') === 'win98';
    document.querySelectorAll(`button[${WIN98_BTN_ATTR}="1"]`).forEach((btn) => {
      btn.setAttribute('aria-pressed', String(isWin98));
      if (isWin98) btn.setAttribute('data-pressed', '');
      else btn.removeAttribute('data-pressed');
    });
  }

  function mountWin98AppearanceControl() {
    if (IS_SWARM_PLUGIN_FRAME || !document.body) return;
    stripExtraChuanbanThemeArtifacts();

    const isEn = document.documentElement?.getAttribute('data-ag-lang') === 'en';
    const labels = isEn
      ? { sys: 'System', light: 'Light', dark: 'Dark', win98: 'Classic Win98 Theme' }
      : { sys: '跟随系统', light: '浅色', dark: '深色', win98: '经典 Win98 主题' };

    const groups = document.querySelectorAll('[data-slot="toggle-group"]');
    for (let i = 0; i < groups.length; i++) {
      const group = groups[i];
      const slots = classifyNativeThemeBtns(group);
      if (!slots) continue;

      const { sysBtn, lightBtn, darkBtn } = slots;
      if (sysBtn.getAttribute('aria-label') !== labels.sys) sysBtn.setAttribute('aria-label', labels.sys);
      if (lightBtn.getAttribute('aria-label') !== labels.light) lightBtn.setAttribute('aria-label', labels.light);
      if (darkBtn.getAttribute('aria-label') !== labels.dark) darkBtn.setAttribute('aria-label', labels.dark);

      if (!IS_WINDOWS) {
        const staleBtn = group.querySelector(`button[${WIN98_BTN_ATTR}="1"]`);
        if (staleBtn) staleBtn.remove();
        continue;
      }

      for (const nativeBtn of [sysBtn, lightBtn, darkBtn]) {
        if (!nativeBtn.__ag_kit_native_exit_bound) {
          nativeBtn.__ag_kit_native_exit_bound = true;
          nativeBtn.addEventListener(
            'click',
            () => {
              if (!window.__ag_kit_internal_light_click) {
                setKitTheme('native');
              }
            },
            true
          );
        }
      }

      let win98Btn = group.querySelector(`button[${WIN98_BTN_ATTR}="1"]`);
      if (!win98Btn) {
        win98Btn = document.createElement('button');
        win98Btn.type = 'button';
        win98Btn.setAttribute(WIN98_BTN_ATTR, '1');
        win98Btn.className = lightBtn.className;
        win98Btn.textContent = '98';
        win98Btn.title = labels.win98;
        win98Btn.setAttribute('aria-label', labels.win98);
        win98Btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (detectNativeDarkMode()) {
            window.__ag_kit_internal_light_click = true;
            try {
              lightBtn.click();
            } finally {
              window.__ag_kit_internal_light_click = false;
            }
          }
          setKitTheme('win98');
        });
        group.appendChild(win98Btn);
      } else {
        win98Btn.title = labels.win98;
        win98Btn.setAttribute('aria-label', labels.win98);
      }
    }
    syncWin98ButtonState();
  }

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
        if (descEl.hasAttribute('data-ag-desc-zh')) descEl.removeAttribute('data-ag-desc-zh');
        continue;
      }
      const zh = lookupFuzzyDescZh(descEl.textContent);
      if (zh) {
        if (descEl.getAttribute('data-ag-desc-zh') !== zh) descEl.setAttribute('data-ag-desc-zh', zh);
      } else if (descEl.hasAttribute('data-ag-desc-zh')) {
        descEl.removeAttribute('data-ag-desc-zh');
      }
    }
  }

  let uiSyncRafId = 0;
  let uiObserver = null;
  function scheduleUiSync() {
    if (uiSyncRafId) return;
    uiSyncRafId = requestAnimationFrame(() => {
      uiSyncRafId = 0;
      stripAnthropicFontFaces();
      syncKitCustomStyle();
      syncWin98Icons();
      if (document.getElementById('typeahead-menu') || document.querySelector('[data-mention-menu]')) {
        syncTypeaheadFuzzyDescriptions();
      }
      if (document.querySelector('[data-slot="toggle-group"], [data-ag-theme-toggle-group]')) {
        mountWin98AppearanceControl();
      }
    });
  }

  function mountUiObserver() {
    if (IS_SWARM_PLUGIN_FRAME || uiObserver || !document.body || typeof MutationObserver !== 'function') {
      return;
    }
    uiObserver = new MutationObserver((mutations) => {
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.target instanceof Element && m.target.id === KIT_CUSTOM_STYLE_ID) continue;
        scheduleUiSync();
        break;
      }
    });
    uiObserver.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    syncTypeaheadFuzzyDescriptions();
    mountWin98AppearanceControl();
    syncWin98Icons();
  }

  removeStaleAssets();
  stripAnthropicFontFaces();
  stripExtraChuanbanThemeArtifacts();
  enforceChuanbanNativeBase();
  syncKitCustomStyle();
  applyKitTheme(getInitialKitTheme());
  mountUiObserver();

  const onPostLoad = () => {
    removeStaleAssets();
    stripAnthropicFontFaces();
    stripExtraChuanbanThemeArtifacts();
    enforceChuanbanNativeBase();
    syncKitCustomStyle();
    applyKitTheme(getInitialKitTheme());
    syncWin98Icons();
    mountUiObserver();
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
      if (uiObserver) {
        try {
          uiObserver.disconnect();
        } catch (e) {}
        uiObserver = null;
      }
      if (uiSyncRafId) {
        try {
          cancelAnimationFrame(uiSyncRafId);
        } catch (e) {}
        uiSyncRafId = 0;
      }
      clearTypeaheadFuzzyAttrs();
      clearWin98Icons();
      removeStaleAssets();
      document.querySelectorAll(`button[${WIN98_BTN_ATTR}="1"]`).forEach((b) => b.remove());
      const mirror = document.getElementById(KIT_CUSTOM_STYLE_ID);
      if (mirror) mirror.remove();
    });
  }
})();
