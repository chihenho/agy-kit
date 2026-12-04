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
  const KIT_WQY_SIZE_STORAGE_KEY = 'ag-kit-wqy-size';
  const KIT_WQY_SIZES = ['12', '13', '14', '15', '16'];
  const KIT_WQY_DEFAULT_SIZE = '13';
  const KIT_CUSTOM_STYLE_ID = 'ag-kit-custom-style';
  const WIN98_BTN_ATTR = 'data-ag-kit-win98-btn';
  const WQY_SIZE_ATTR = 'data-ag-kit-wqy-size';
  const WQY_ROW_ATTR = 'data-ag-kit-wqy-row';
  const WQY_BTN_ATTR = 'data-ag-kit-wqy-btn';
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
    return 'native';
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
          ? '#FFFFFF'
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
      document.querySelectorAll(`[${WQY_ROW_ATTR}="1"]`).forEach((r) => r.remove());
    }
    if (effective === 'win98') {
      if (htmlEl.getAttribute('data-ag-kit-theme') !== 'win98') {
        htmlEl.setAttribute('data-ag-kit-theme', 'win98');
      }
      const wqySize = getInitialWin98FontSize();
      if (htmlEl.getAttribute(WQY_SIZE_ATTR) !== wqySize) {
        htmlEl.setAttribute(WQY_SIZE_ATTR, wqySize);
      }
    } else {
      if (htmlEl.hasAttribute('data-ag-kit-theme')) {
        htmlEl.removeAttribute('data-ag-kit-theme');
      }
      if (htmlEl.hasAttribute(WQY_SIZE_ATTR)) {
        htmlEl.removeAttribute(WQY_SIZE_ATTR);
      }
    }
    syncDesktopSurfacesForKitTheme(effective);
    syncWin98ButtonState();
    syncWin98FontSizeButtons();
    syncWin98Icons();
  }

  const WIN98_ICON_ATTR = 'data-ag-win98-icon';

  function clearWin98Icons() {
    document.querySelectorAll(`[${WIN98_ICON_ATTR}]`).forEach((el) => {
      el.removeAttribute(WIN98_ICON_ATTR);
    });
  }

  function isSkippedWin98IconEl(el) {
    if (!el || !(el instanceof Element)) return true;
    if (
      el.closest(
        '[data-ag-token-ui]:not(#ag-token-nav-btn), [data-ag-metrics-pill], #ag-live-metrics-pill, .ag-ctx-ring, [data-testid="custom-window-controls"], [data-testid="model-selector-trigger"], [data-testid="location-selector-trigger"], [data-testid="project-selector-trigger"], [data-testid="project-branch-picker"], [data-markdown-root], .monaco-editor, .xterm'
      )
    ) {
      return true;
    }
    if (el.tagName && el.tagName.toLowerCase() === 'svg') {
      if (el.getAttribute('role') === 'img') return true;
      const rect = el.getBoundingClientRect();
      if (rect.width > 28 || rect.height > 28) return true;
    }
    return false;
  }

  function resolveWin98IconName(el) {
    if (isSkippedWin98IconEl(el)) return '';

    const isFontIcon = el.matches('.google-symbols, [class*="material-symbols"], .codicon');
    const glyph = isFontIcon ? String(el.textContent || '').trim().toLowerCase() : '';
    const cls = String(el.getAttribute('class') || '');

    if (
      glyph &&
      /^(expand_more|expand_less|keyboard_arrow_down|keyboard_arrow_up|chevron_right|chevron_left|unfold_more|more_horiz|more_vert|close|check)$/.test(
        glyph
      )
    ) {
      return '';
    }
    if (/\blucide-chevron-|\blucide-ellipsis\b|\blucide-more-|\bcodicon-chevron-|\bcodicon-ellipsis\b/.test(cls)) {
      return '';
    }

    const btn = el.closest('button, a, [role="button"], [role="menuitem"]');
    if (btn) {
      const btnTid = btn.getAttribute('data-testid') || '';
      const btnAria = `${btn.getAttribute('aria-label') || ''} ${btn.getAttribute('title') || ''}`.trim();
      if (btnTid.startsWith('app-logo') || /antigravity|\bmenu\b/i.test(btnAria)) {
        return '';
      }
      const btnIcons = btn.querySelectorAll('svg, .google-symbols, [class*="material-symbols"], .codicon');
      const rawText = String(btn.textContent || '').replace(/\s+/g, ' ').trim();
      if (btnIcons.length > 1 && rawText && el === btnIcons[btnIcons.length - 1]) {
        return '';
      }
    }

    // Layer 1: Ancestor testids / IDs
    if (el.closest('#ag-token-nav-btn')) return 'sysmon';
    if (el.closest('[data-testid="settings-button"], [data-testid="settings-nav-item-General"]')) return 'settings';
    if (el.closest('[data-testid="settings-nav-item-Appearance"]')) return 'display';
    if (el.closest('[data-testid="settings-nav-item-Shortcuts"]')) return 'keyboard';
    if (el.closest('[data-testid="settings-nav-item-Notifications"]')) return 'bell';
    if (el.closest('[data-testid="settings-nav-item-Models"]')) return 'chip';
    if (el.closest('[data-testid="settings-nav-item-Browser"]')) return 'globe';
    if (el.closest('[data-testid="voice-start-button"]')) return 'mic';
    if (el.closest('[data-testid="send-button"], .agy-send-button')) return 'send';

    // Layer 2: Material Symbols glyph name / CSS icon class
    const inComposer = !!el.closest('[id="antigravity.agentSidePanelInputBox"], .surface-composer');
    if (glyph || cls) {
      if (/^(folder|folder_open|snippet_folder)$/.test(glyph) || /\blucide-folder\b|\bcodicon-folder\b/.test(cls)) {
        return 'folder';
      }
      if (/^create_new_folder$/.test(glyph) || /\blucide-folder-plus\b|\bcodicon-new-folder\b/.test(cls)) {
        return 'new-folder';
      }
      if (
        /^(add|add_box|edit_square|chat_add_on|maps_ugc|note_add)$/.test(glyph) ||
        /\blucide-plus\b|\blucide-square-pen\b|\bcodicon-new-file\b/.test(cls)
      ) {
        return inComposer ? 'plus' : 'new-doc';
      }
      if (
        /^(schedule|history|timer|alarm|pace|avg_pace|update)$/.test(glyph) ||
        /\blucide-clock\b|\blucide-history\b|\blucide-timer\b/.test(cls)
      ) {
        return 'clock';
      }
      if (
        /^(work|business_center|handyman|construction|build|extension|widgets|deployed_code|category)$/.test(glyph) ||
        /\blucide-briefcase\b|\blucide-wrench\b|\blucide-blocks\b|\blucide-puzzle\b/.test(cls)
      ) {
        return 'toolbox';
      }
      if (/^(settings|tune|build_circle)$/.test(glyph) || /\blucide-settings\b|\bcodicon-gear\b/.test(cls)) {
        return 'settings';
      }
      if (/^search$/.test(glyph) || /\blucide-search\b|\bcodicon-search\b/.test(cls)) return 'search';
      if (/^(arrow_back|west)$/.test(glyph) || /\blucide-arrow-left\b|\bcodicon-arrow-left\b/.test(cls)) return 'back';
      if (/^(arrow_forward|east)$/.test(glyph) || /\blucide-arrow-right\b|\bcodicon-arrow-right\b/.test(cls)) {
        return 'forward';
      }
      if (
        /^(dock_to_left|left_panel_close|left_panel_open|side_navigation|view_sidebar|menu_open)$/.test(glyph) ||
        /\blucide-panel-left\b|\bcodicon-layout-sidebar-left\b/.test(cls)
      ) {
        return 'sidebar';
      }
      if (/^(filter_list|sort)$/.test(glyph) || /\blucide-filter\b|\bcodicon-filter\b/.test(cls)) return 'filter';
      if (/^(mic|mic_none|keyboard_voice|graphic_eq)$/.test(glyph) || /\blucide-mic\b/.test(cls)) return 'mic';
      if (/^(arrow_upward|send|north)$/.test(glyph) || /\blucide-send\b|\blucide-arrow-up\b/.test(cls)) return 'send';
      if (
        /^(shield|gpp_maybe|security|bolt|flash_on|verified_user|admin_panel_settings)$/.test(glyph) ||
        /\blucide-shield\b|\blucide-zap\b/.test(cls)
      ) {
        return 'shield';
      }
      if (/^(palette|desktop_windows|monitor|contrast)$/.test(glyph) || /\blucide-palette\b/.test(cls)) {
        return 'display';
      }
      if (/^keyboard$/.test(glyph) || /\blucide-keyboard\b/.test(cls)) return 'keyboard';
      if (/^(notifications|notifications_active)$/.test(glyph) || /\blucide-bell\b/.test(cls)) return 'bell';
      if (/^(memory|psychology|smart_toy|neurology|model_training)$/.test(glyph) || /\blucide-cpu\b/.test(cls)) {
        return 'chip';
      }
      if (/^(public|language|travel_explore|web)$/.test(glyph) || /\blucide-globe\b/.test(cls)) return 'globe';
      if (
        /^(difference|rate_review|description|fact_check|compare)$/.test(glyph) ||
        /\blucide-file-diff\b/.test(cls)
      ) {
        return 'review';
      }
      if (/^(feedback|chat_bubble|forum)$/.test(glyph) || /\blucide-message-square\b/.test(cls)) return 'chat';
      if (/^(apps|web_asset|window)$/.test(glyph)) return 'app';
      if (/^(push_pin|keep|keep_off|keep_public)$/.test(glyph) || /\blucide-pin\b|\blucide-pin-off\b|\bcodicon-pin\b|\bcodicon-pinned\b/.test(cls)) {
        return 'pin';
      }
      if (/^(archive|unarchive|inventory_2|move_to_inbox|all_inbox)$/.test(glyph) || /\blucide-archive\b|\blucide-archive-restore\b|\bcodicon-archive\b/.test(cls)) {
        return 'archive';
      }
      if (/^(edit|drive_file_rename_outline|border_color|stylus)$/.test(glyph) || /\blucide-pencil\b|\blucide-pen\b|\blucide-edit\b|\bcodicon-edit\b/.test(cls)) {
        return 'rename';
      }
      if (/^(delete|delete_outline|delete_forever)$/.test(glyph) || /\blucide-trash\b|\blucide-trash-2\b|\bcodicon-trash\b/.test(cls)) {
        return 'trash';
      }
    }

    // Layer 3: Project headers only (never blanket-tag [data-subtext] conversation rows!)
    const projHeader = el.closest('[data-testid="project-header"]');
    if (projHeader && (!btn || btn === projHeader)) {
      return 'folder';
    }

    // Layer 4: Label / aria / title substring matching
    if (btn) {
      const label = `${btn.getAttribute('aria-label') || ''} ${btn.getAttribute('title') || ''} ${btn.textContent || ''}`
        .replace(/\s+/g, ' ')
        .trim();

      if (inComposer) {
        if (/语音|听写|麦克风|voice|dictat|mic/i.test(label)) return 'mic';
        if (!btn.hasAttribute('aria-haspopup') && !btn.hasAttribute('aria-expanded') && /发送|send/i.test(label)) {
          return 'send';
        }
        if (/极速|模式|fast|turbo|auto|safe|review|policy|permission/i.test(label)) return 'shield';
        if (label === '+' || /添加|附件|上下文|add|attach|upload|context/i.test(label)) return 'plus';
      } else {
        if (/置顶|取消置顶|unpin|\bpin\b/i.test(label)) return 'pin';
        if (/归档|取消归档|unarchive|archive/i.test(label)) return 'archive';
        if (/重命名|编辑|rename|\bedit\b/i.test(label)) return 'rename';
        if (/删除|移除|回收站|delete|trash/i.test(label)) return 'trash';
        if (/新建对话|new\s*(?:chat|conversation)/i.test(label)) return 'new-doc';
        if (/自动化|automation/i.test(label)) return 'clock';
        if (/技能|自定义|skill|customiz/i.test(label)) return 'toolbox';
        if (/系统设置|常规设置|settings|general/i.test(label)) return 'settings';
        if (/应用配置|app\s*config|application/i.test(label)) return 'app';
        if (/外观|appearance/i.test(label)) return 'display';
        if (/快捷键|shortcut/i.test(label)) return 'keyboard';
        if (/通知|notification/i.test(label)) return 'bell';
        if (/模型|model/i.test(label)) return 'chip';
        if (/浏览器|browser/i.test(label)) return 'globe';
        if (/反馈|feedback/i.test(label)) return 'chat';
        if (/审阅|review/i.test(label)) return 'review';
        if (/搜索|search/i.test(label)) return 'search';
        if (/后退|返回|back/i.test(label)) return 'back';
        if (/前进|forward/i.test(label)) return 'forward';
        if (/侧边栏|sidebar|toggle.*panel/i.test(label)) return 'sidebar';
        if (/新建文件夹|打开项目|添加项目|new\s*folder|open\s*folder|add\s*project/i.test(label)) return 'new-folder';
        if (/筛选|排序|filter|sort/i.test(label)) return 'filter';
        if (/语音|听写|麦克风|voice|dictat|mic/i.test(label)) return 'mic';
      }
    }

    // Layer 5: Composer positional fallback for unlabeled icon-only buttons
    if (inComposer && btn && String(btn.textContent || '').replace(/\s+/g, '') === '') {
      const nextEl = btn.nextElementSibling;
      if (nextEl && (nextEl.matches('[data-testid="send-button"], .agy-send-button') || nextEl.querySelector?.('[data-testid="send-button"], .agy-send-button'))) {
        return 'mic';
      }
      const toolbar = btn.closest('[data-testid="input-box-bottom-toolbar"]') || btn.parentElement;
      if (toolbar) {
        const firstBtn = toolbar.querySelector('button');
        if (firstBtn === btn) return 'plus';
      }
    }

    return '';
  }

  function syncWin98Icons() {
    if (!IS_WINDOWS || document.documentElement?.getAttribute('data-ag-kit-theme') !== 'win98') {
      clearWin98Icons();
      return;
    }

    const roots = document.querySelectorAll(
      'aside, .bg-sidebar, [data-testid="conversation-list-sidebar"], header, .agy-titlebar, [data-testid="title-menu-bar"], [data-testid="settings-sidebar"], .settings-modal-container, [role="dialog"], [id="antigravity.agentSidePanelInputBox"], .surface-composer, [data-testid="input-box-bottom-toolbar"], [data-testid="conversation-view"]'
    );
    const seen = new Set();
    roots.forEach((root) => {
      const els = root.matches('svg, .google-symbols, [class*="material-symbols"], .codicon')
        ? [root]
        : root.querySelectorAll('svg, .google-symbols, [class*="material-symbols"], .codicon');
      els.forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        const iconName = resolveWin98IconName(el);
        if (iconName) {
          if (el.getAttribute(WIN98_ICON_ATTR) !== iconName) {
            el.setAttribute(WIN98_ICON_ATTR, iconName);
          }
        } else if (el.hasAttribute(WIN98_ICON_ATTR)) {
          el.removeAttribute(WIN98_ICON_ATTR);
        }
      });
    });
  }

  function normalizeWin98FontSize(raw) {
    const val = String(raw || '').trim();
    return KIT_WQY_SIZES.includes(val) ? val : KIT_WQY_DEFAULT_SIZE;
  }

  function getInitialWin98FontSize() {
    try {
      return normalizeWin98FontSize(
        Storage.prototype.getItem.call(localStorage, KIT_WQY_SIZE_STORAGE_KEY)
      );
    } catch (e) {
      return KIT_WQY_DEFAULT_SIZE;
    }
  }

  function syncWin98FontSizeButtons() {
    const htmlEl = document.documentElement;
    const isWin98 = htmlEl?.getAttribute('data-ag-kit-theme') === 'win98';
    const active = normalizeWin98FontSize(
      (isWin98 && htmlEl?.getAttribute(WQY_SIZE_ATTR)) || getInitialWin98FontSize()
    );
    document.querySelectorAll(`button[${WQY_BTN_ATTR}]`).forEach((btn) => {
      const matched = btn.getAttribute(WQY_BTN_ATTR) === active;
      btn.setAttribute('aria-pressed', String(matched));
      if (matched) btn.setAttribute('data-pressed', '');
      else btn.removeAttribute('data-pressed');
    });
  }

  function applyWin98FontSize(size) {
    const htmlEl = document.documentElement;
    if (!htmlEl) return;
    if (IS_WINDOWS && htmlEl.getAttribute('data-ag-kit-theme') === 'win98') {
      htmlEl.setAttribute(WQY_SIZE_ATTR, normalizeWin98FontSize(size));
    } else {
      htmlEl.removeAttribute(WQY_SIZE_ATTR);
    }
    syncWin98FontSizeButtons();
  }

  function setWin98FontSize(size) {
    const next = normalizeWin98FontSize(size);
    try {
      Storage.prototype.setItem.call(localStorage, KIT_WQY_SIZE_STORAGE_KEY, next);
    } catch (e) {}
    applyWin98FontSize(next);
  }
  window.__ag_kit_set_wqy_size = setWin98FontSize;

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

  function mountWin98FontSizeControl(group, isEn) {
    const themeRow = group?.parentElement;
    const parent = themeRow?.parentElement;
    if (!parent || !themeRow) return;

    const labelText = isEn ? 'Bitmap Font Size' : '点阵字号';
    const subText = isEn
      ? 'WenQuanYi Bitmap Song 12px–16px'
      : '文泉驿点阵宋体 12×12 – 16×16';

    let row = parent.querySelector(`[${WQY_ROW_ATTR}="1"]`);
    if (!row) {
      row = document.createElement('div');
      row.setAttribute(WQY_ROW_ATTR, '1');

      const left = document.createElement('div');
      const labelEl = document.createElement('div');
      labelEl.setAttribute('data-ag-kit-wqy-label', '1');
      labelEl.textContent = labelText;
      const subEl = document.createElement('div');
      subEl.setAttribute('data-ag-kit-wqy-sub', '1');
      subEl.textContent = subText;
      left.appendChild(labelEl);
      left.appendChild(subEl);

      const btnGroup = document.createElement('div');
      btnGroup.setAttribute('data-ag-kit-wqy-group', '1');
      btnGroup.setAttribute('role', 'group');
      btnGroup.setAttribute('aria-label', labelText);

      for (const sz of KIT_WQY_SIZES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute(WQY_BTN_ATTR, sz);
        btn.textContent = sz;
        const tip = isEn
          ? `WenQuanYi Bitmap Song ${sz}x${sz}`
          : `文泉驿点阵宋体 ${sz}×${sz}`;
        btn.title = tip;
        btn.setAttribute('aria-label', tip);
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          setWin98FontSize(sz);
        });
        btnGroup.appendChild(btn);
      }

      row.appendChild(left);
      row.appendChild(btnGroup);
      themeRow.insertAdjacentElement('afterend', row);
    } else {
      const labelEl = row.querySelector('[data-ag-kit-wqy-label="1"]');
      const subEl = row.querySelector('[data-ag-kit-wqy-sub="1"]');
      const btnGroup = row.querySelector('[data-ag-kit-wqy-group="1"]');
      if (labelEl && labelEl.textContent !== labelText) labelEl.textContent = labelText;
      if (subEl && subEl.textContent !== subText) subEl.textContent = subText;
      if (btnGroup && btnGroup.getAttribute('aria-label') !== labelText) {
        btnGroup.setAttribute('aria-label', labelText);
      }
      row.querySelectorAll(`button[${WQY_BTN_ATTR}]`).forEach((btn) => {
        const sz = btn.getAttribute(WQY_BTN_ATTR);
        const tip = isEn
          ? `WenQuanYi Bitmap Song ${sz}x${sz}`
          : `文泉驿点阵宋体 ${sz}×${sz}`;
        if (btn.title !== tip) btn.title = tip;
        if (btn.getAttribute('aria-label') !== tip) btn.setAttribute('aria-label', tip);
      });
    }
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
        const staleRow = group.parentElement?.parentElement?.querySelector(`[${WQY_ROW_ATTR}="1"]`);
        if (staleRow) staleRow.remove();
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
      mountWin98FontSizeControl(group, isEn);
    }
    syncWin98ButtonState();
    syncWin98FontSizeButtons();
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
      document.querySelectorAll(`[${WQY_ROW_ATTR}="1"]`).forEach((r) => r.remove());
      if (document.documentElement) {
        document.documentElement.removeAttribute(WQY_SIZE_ATTR);
      }
      const mirror = document.getElementById(KIT_CUSTOM_STYLE_ID);
      if (mirror) mirror.remove();
    });
  }
})();
