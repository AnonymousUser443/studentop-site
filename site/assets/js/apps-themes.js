/* Native AidenOS window for browsing, customizing and authoring themes. */
(function () {
  'use strict';
  var ID = 'theme-manager';
  var tabs = { library: '主题库', personalize: '个性化', editor: '主题包编辑' };
  var scenes = { desktop: '桌面', lock: '锁屏', boot: '开场' };
  var options = {
    themeMode: { light: '浅色', dark: '深色', auto: '跟随系统' },
    align: { '': '随主题', center: '居中', left: '左对齐' },
    bootEffect: { '': '随主题', jade: '青玉粒子', horizon: '地平线', still: '静态画面' }
  };
  var fontLabels = { sans: '无衬线', serif: '衬线', mono: '等宽', system: '系统字体' };
  var desktopChoices = {
    style: { '': '随主题', color: '彩色', outline: '线描', mono: '单色' },
    shape: { none: '无底板', tile: '圆角方形', circle: '圆形' },
    labels: { pill: '标签底色', plain: '纯文字', hidden: '隐藏' }
  };
  function buttons(entries, attr) {
    return Object.entries(entries).map(function (entry) {
      return '<button type="button" data-' + attr + '="' + entry[0] + '" aria-pressed="false">' + entry[1] + '</button>';
    }).join('');
  }
  function select(name, title) {
    return '<label class="theme-setting"><span>' + title + '</span><select data-pref="' + name + '"></select></label>';
  }
  function optionList(values) {
    return Object.entries(values).map(function (entry) { return '<option value="' + Win.esc(entry[0]) + '">' + Win.esc(entry[1]) + '</option>'; }).join('');
  }
  function draftSelect(label, key, values) {
    return '<label class="theme-setting"><span>' + label + '</span><select data-draft="' + key + '">' + optionList(values) + '</select></label>';
  }

  function render(body, ctx) {
    var engine = window.ThemeEngine;
    var selected = Win.prefs.themePack, page = 'library', scene = 'desktop';
    var bootHandle, bootMotion, bootTimer, wallpaperPreview, editorId, disposed = false;
    body.innerHTML =
      '<div class="app theme-manager">' +
        '<header class="theme-manager-head"><h2>主题管理器</h2>' +
          '<button class="btn" type="button" data-action="import">' + ICONS.glyph('folder') + '导入主题</button>' +
          '<input type="file" accept=".json,.aiden-theme,application/json" data-import hidden></header>' +
        '<nav class="theme-tabs" aria-label="主题管理">' + buttons(tabs, 'page-tab') + '</nav>' +
        '<section class="theme-library" data-pane="library" aria-label="主题库">' +
          '<div class="theme-list" data-theme-list aria-label="可用主题"></div>' +
          '<div class="theme-detail">' +
            '<div class="theme-preview-toolbar"><nav class="theme-scene-tabs" aria-label="预览区域">' + buttons(scenes, 'scene') + '</nav>' +
            '<button class="btn btn-small" type="button" data-action="replay" hidden>' + ICONS.glyph('play') + '播放开场</button></div>' +
            '<div class="theme-preview" data-theme-preview aria-hidden="true"></div>' +
            '<div class="theme-detail-copy"><div><h3 data-name></h3><p data-description></p></div><button type="button" class="btn btn-primary" data-action="apply">应用主题</button></div>' +
            '<div class="theme-detail-tools"><button class="btn btn-small" type="button" data-action="edit">编辑副本</button>' +
              '<button class="btn btn-small" type="button" data-action="export">导出主题</button>' +
              '<button class="btn btn-small" type="button" data-action="remove" hidden>移除</button></div>' +
          '</div>' +
        '</section>' +
        '<section class="theme-personalize" data-pane="personalize" hidden aria-label="个性化">' +
          '<h3>当前外观</h3><div class="theme-settings-grid">' +
          select('themeMode', '明暗模式') + select('wall', '桌面壁纸') + select('align', '任务栏对齐') + select('bootEffect', '启动效果') +
          '<label class="theme-setting"><span>强调色</span><input type="color" data-pref="accent"></label>' +
          '<label class="theme-setting"><span>动画效果</span><input type="checkbox" data-pref="motion"></label></div>' +
          '<div class="theme-setting theme-playback"><div><span>动态壁纸</span><p data-wall-status></p></div>' +
            '<button class="btn" type="button" data-action="wall-toggle">播放 / 暂停</button><button class="btn" type="button" data-action="wall-still">切换到静态</button></div>' +
          '<button class="btn" type="button" data-action="reset">清除外观覆盖</button>' +
        '</section>' +
        '<section class="theme-editor" data-pane="editor" hidden aria-label="主题包编辑">' +
          '<div class="theme-editor-actions theme-editor-toolbar"><button class="btn" type="button" data-action="template">从所选主题创建副本</button>' +
          '<button class="btn btn-primary" type="button" data-action="save">校验并保存</button></div>' +
          '<details class="theme-style-editor"><summary>图标、配色和字体</summary><div class="theme-settings-grid">' +
          draftSelect('桌面图标风格', 'desktop.icons.style', desktopChoices.style) +
          draftSelect('桌面图标底板', 'desktop.icons.shape', desktopChoices.shape) +
          draftSelect('桌面图标标签', 'desktop.icons.labels', desktopChoices.labels) +
          '<label class="theme-setting"><span>桌面图标尺寸</span><input type="number" min="24" max="60" step="1" data-draft="desktop.icons.size"></label>' +
          draftSelect('界面字体', 'typography.ui', Object.assign({ '': '沿用默认' }, fontLabels)) +
          draftSelect('标题字体', 'typography.display', Object.assign({ '': '沿用默认' }, fontLabels)) +
          draftSelect('等宽字体', 'typography.mono', Object.assign({ '': '沿用默认' }, fontLabels)) +
          '<div class="theme-setting"><label>字体位置 <select data-font-role><option value="ui">界面</option><option value="display">标题</option><option value="mono">等宽</option></select></label>' +
          '<button class="btn btn-small" type="button" data-action="font">选择字体文件</button><input data-font type="file" accept=".woff2,.woff,.ttf,.otf" hidden></div></div>' +
          '<div class="theme-editor-actions theme-palette-row"><label>配色模式 <select data-color-mode>' + optionList({ light: '浅色', dark: '深色' }) + '</select></label>' +
          '<label>颜色变量 <select data-color-key>' + optionList(Object.fromEntries(['accent'].concat(engine.colorTokens.filter(function (key) { return key !== 'accent'; })).map(function (key) { return [key, key]; }))) + '</select></label>' +
          '<label>色值 <input data-color-value type="text" maxlength="9" placeholder="#RRGGBB" autocomplete="off"></label></div></details>' +
          '<div class="theme-editor-actions"><label class="theme-asset-target">插入图片到 <select data-image-target><option value="desktop">桌面</option>' +
          '<option value="lock">锁屏</option><option value="boot">开场</option><option value="cover">封面</option><option value="desktop-icon">桌面图标</option>' +
          '<option value="app-icon">全局应用图标</option><option value="glyph-icon">系统操作图标</option></select></label>' +
          '<label class="theme-asset-target" data-icon-picker hidden>图标 <select data-icon-key></select></label>' +
          '<button class="btn" type="button" data-action="image">选择本地图片</button><input type="file" accept="image/webp,image/png,image/jpeg,image/avif" data-image hidden></div>' +
          '<label for="themePackSource">主题清单（JSON）</label>' +
          '<textarea id="themePackSource" spellcheck="false" autocomplete="off"></textarea>' +
        '</section>' +
        '<p class="theme-status" data-message role="status" aria-live="polite"></p>' +
      '</div>';

    var $ = function (selector) { return body.querySelector(selector); };
    var list = $('[data-theme-list]');
    var preview = $('[data-theme-preview]');
    var input = $('[data-import]');
    var imageInput = $('[data-image]');
    var fontInput = $('[data-font]');
    var editor = $('#themePackSource');
    var message = $('[data-message]');
    function announce(text, error) { message.textContent = text; message.dataset.error = String(!!error); }

    function stopPreview() {
      clearTimeout(bootTimer);
      if (bootHandle) bootHandle.stop();
      if (bootMotion) bootMotion.dispose();
      bootHandle = bootMotion = null;
      if (wallpaperPreview) {
        wallpaperPreview.pause();
        wallpaperPreview.removeAttribute('src');
        wallpaperPreview.load();
        wallpaperPreview = null;
      }
    }
    function redrawPreview(play) {
      stopPreview();
      preview.replaceChildren();
      if (page !== 'library') { engine.release(preview); return; }
      var mode = Win.effectiveTheme();
      var view = engine.appearance(selected, mode);
      var art = Win.wallpaperUrl(view.wall);
      engine.paint(preview, view, mode, Win.reduceMotion());
      preview.style.setProperty('--preview-accent', view.tokens.accent || Win.defaults.accent);
      preview.style.setProperty('--preview-wall', engine.cssImage(scene === 'lock' ? view.lock.image || art : art));
      var wallpaper = engine.getWallpaper(view.wall);
      preview.style.backgroundPosition = engine.cssPosition(scene === 'lock' ? view.lock.position : wallpaper && wallpaper.position);
      preview.dataset.previewScene = scene;
      var videoSource = scene === 'desktop' && WallpaperDriver.previewSource(view.wall);
      var replay = $('[data-action="replay"]');
      replay.hidden = scene !== 'boot' && !videoSource;
      replay.disabled = Win.reduceMotion();
      replay.innerHTML = ICONS.glyph('play') + (scene === 'desktop' ? '播放壁纸' : '播放开场');
      if (scene === 'boot') {
        var surface = document.getElementById('gateBoot').cloneNode(true);
        surface.removeAttribute('id');
        surface.hidden = false;
        surface.querySelectorAll('[id]').forEach(function (node) { node.removeAttribute('id'); });
        surface.querySelector('.gate-skip').remove();
        surface.querySelector('.gate-loader').remove();
        preview.append(surface);
        if (view.boot.player === 'jade' && window.AidenGateMotion) bootMotion = AidenGateMotion.create(surface, true);
        bootHandle = ThemeBoot.mount(surface, view.boot, !play || Win.reduceMotion(), bootMotion);
        if (play && bootHandle.duration) bootTimer = setTimeout(function () { redrawPreview(false); }, bootHandle.duration + 160);
      } else if (scene === 'lock') {
        var date = new Date();
        var clock = Win.fmtTime(date);
        preview.innerHTML = '<div class="theme-demo-lock"><div><strong></strong><small></small></div><span>向上滑动以登录</span></div>';
        preview.querySelector('strong').textContent = clock;
        preview.querySelector('small').textContent = Win.fmtDateCN(date);
      } else {
        preview.dataset.previewAlign = view.align;
        preview.innerHTML = '<div class="theme-demo-icons"><div><span class="di-icon">' + ICONS.app('thispc') + '</span><span class="di-label">此电脑</span></div>' +
          '<div><span class="di-icon">' + ICONS.app('projects') + '</span><span class="di-label">项目</span></div></div>' +
          '<div class="theme-demo-window"><header>' + ICONS.app('theme-manager') + '<span>个性化</span><b>− &nbsp; □ &nbsp; ×</b></header>' +
          '<div><strong>主题标题</strong><code>AidenOS 01</code><span>主题色</span></div></div>' +
          '<div class="theme-demo-taskbar">' + ICONS.app('start') + ICONS.app('projects') + ICONS.app('settings') + '</div>';
        engine.styleDesktop(preview.querySelector('.theme-demo-icons'), view);
        if (play && videoSource && !Win.reduceMotion()) {
          var film = document.createElement('video');
          film.muted = film.loop = film.playsInline = true;
          film.src = videoSource;
          film.style.objectPosition = preview.style.backgroundPosition;
          film.className = 'theme-demo-film';
          wallpaperPreview = film;
          preview.prepend(film);
          film.addEventListener('playing', function () { film.style.opacity = '1'; });
          film.play().catch(function () {
            if (wallpaperPreview === film) announce('无法播放壁纸，当前显示静态预览。', true);
          });
        }
      }
    }
    function statusCurrent() {
      var pack = engine.get(selected);
      $('[data-name]').textContent = pack.name;
      $('[data-description]').textContent = pack.description || (pack.author ? '作者 · ' + pack.author : '本地主题包');
      var apply = $('[data-action="apply"]');
      apply.disabled = selected === Win.prefs.themePack;
      apply.textContent = apply.disabled ? '已应用' : '应用主题';
      var bundled = engine.isBundled(selected);
      $('[data-action="edit"]').textContent = bundled ? '编辑副本' : '编辑主题';
      $('[data-action="remove"]').hidden = bundled;
      list.querySelectorAll('[data-pack]').forEach(function (tile) {
        tile.setAttribute('aria-pressed', String(tile.dataset.pack === selected));
        tile.querySelector('small').textContent = tile.dataset.pack === Win.prefs.themePack ? '使用中' : engine.isBundled(tile.dataset.pack) ? '内置' : '本地';
      });
    }
    function populate() {
      if (!engine.has(selected)) selected = Win.prefs.themePack;
      list.innerHTML = engine.list().map(function (pack) {
        var view = engine.appearance(pack.id, Win.effectiveTheme());
        var cover = pack.cover || Win.wallpaperUrl(view.wall);
        return '<button type="button" class="theme-tile" data-pack="' + pack.id + '" aria-pressed="false">' +
          '<span class="theme-tile-art"><img alt="" loading="lazy" src="' + Win.esc(cover) + '"></span>' +
          '<span class="theme-tile-name"><strong>' + Win.esc(pack.name) + '</strong><small></small></span></button>';
      }).join('');
      statusCurrent();
      redrawPreview(false);
    }
    function showPage(id) {
      page = id;
      body.querySelectorAll('[data-pane]').forEach(function (pane) { pane.hidden = pane.dataset.pane !== page; });
      body.querySelectorAll('[data-page-tab]').forEach(function (tab) { tab.setAttribute('aria-pressed', String(tab.dataset.pageTab === page)); });
      if (page === 'personalize') syncControls();
      if (page === 'editor') syncStyleEditor();
      redrawPreview(false);
    }
    function showScene(id) {
      scene = id;
      body.querySelectorAll('[data-scene]').forEach(function (tab) { tab.setAttribute('aria-pressed', String(tab.dataset.scene === scene)); });
      redrawPreview(false);
    }
    function playbackStatus() {
      var label = { playing: '正在播放', loading: '正在载入', paused: '已暂停', reduced: '已开启减少动态效果',
        hidden: '后台已暂停', blocked: '等待手动播放', error: '播放失败，当前显示静态图', static: '当前为静态壁纸', locked: '桌面已锁定' };
      $('[data-wall-status]').textContent = label[WallpaperDriver.state()];
      $('[data-action="wall-still"]').disabled = !WallpaperDriver.canToggle();
      $('[data-action="wall-toggle"]').disabled = Win.reduceMotion();
    }
    function syncControls() {
      var walls = { '': '随主题' };
      engine.wallpapers().forEach(function (wall) { walls[wall.id] = wall.name; });
      body.querySelectorAll('[data-pref]').forEach(function (control) {
        var key = control.dataset.pref;
        if (control.tagName === 'SELECT') {
          var markup = optionList(key === 'wall' ? walls : options[key]);
          if (control.dataset.options !== markup) { control.innerHTML = markup; control.dataset.options = markup; }
          var followsTheme = (key === 'wall' || key === 'align') && !Win.hasThemeOverride(key);
          control.value = followsTheme ? '' : Win.prefs[key];
        } else if (key === 'motion') control.checked = Win.prefs.motion;
        else control.value = Win.prefs.accent;
      });
      playbackStatus();
    }
    function edit(copy) {
      var pack = JSON.parse(engine.serialize(selected));
      editorId = copy ? null : pack.id;
      if (copy) {
        var base = pack.id.slice(0, 33) + '-copy', candidate = base, index = 2;
        while (engine.has(candidate)) candidate = base.slice(0, 36) + '-' + index++;
        pack.id = candidate;
        pack.name = pack.name.slice(0, 36) + '（副本）';
      }
      editor.value = JSON.stringify(pack, null, 2);
      showPage('editor');
      editor.focus({ preventScroll: true });
    }
    function readDraft() {
      try {
        var draft = JSON.parse(editor.value);
        if (draft && typeof draft === 'object' && !Array.isArray(draft)) return draft;
      } catch (_) { /* the editor may be mid-keystroke */ }
      throw new Error('请先创建或填写有效的主题清单。');
    }
    function readField(draft, path) {
      return path.split('.').reduce(function (value, key) { return value && value[key]; }, draft);
    }
    function setField(draft, path, value) {
      var keys = path.split('.');
      var leaf = keys.pop();
      var parent = keys.reduce(function (obj, key) {
        if (!obj[key] || typeof obj[key] !== 'object' || Array.isArray(obj[key])) obj[key] = {};
        return obj[key];
      }, draft);
      if (value === '') delete parent[leaf];
      else parent[leaf] = value;
    }
    function setDraft(draft) {
      editor.value = JSON.stringify(engine.validate(draft), null, 2);
      syncStyleEditor();
    }
    function colorField() { return 'variants.' + $('[data-color-mode]').value + '.' + $('[data-color-key]').value; }
    function syncStyleEditor() {
      var draft;
      try { draft = readDraft(); } catch (_) { draft = {}; }
      body.querySelectorAll('[data-draft]').forEach(function (control) {
        var value = readField(draft, control.dataset.draft);
        if (control.dataset.draft.startsWith('typography.')) {
          control.querySelector('[value="custom"]')?.remove();
          if (value && typeof value === 'object') {
            control.add(new Option('自定义字体', 'custom'));
            value = 'custom';
          }
        }
        control.value = value ?? (control.type === 'number' ? 44 : control.dataset.draft.endsWith('.shape') ? 'none' : control.dataset.draft.endsWith('.labels') ? 'pill' : '');
      });
      $('[data-color-value]').value = readField(draft, colorField()) || '';
    }
    function syncIconPicker() {
      var target = $('[data-image-target]').value;
      $('[data-icon-picker]').hidden = !target.endsWith('-icon');
      var names = target === 'glyph-icon' ? ICONS.names.slice() : Array.from(new Set(Object.keys(Win.apps).concat(ICONS.appNames)));
      $('[data-icon-key]').innerHTML = optionList(Object.fromEntries(names.sort().map(function (id) { return [id, id]; })));
    }
    function save(text, editing) {
      if (text.length > engine.maxSize) throw new Error('主题包超过 1.5 MB。');
      var parsed;
      try { parsed = JSON.parse(text); } catch (_) { throw new Error('主题包必须是有效的 JSON。'); }
      var result = engine.install(parsed, !!(editing && editorId && parsed && parsed.id === editorId));
      selected = result.pack.id;
      populate();
      showPage('library');
      list.querySelector('[data-pack="' + selected + '"]').focus();
      announce(result.persisted ? '已保存「' + result.pack.name + '」。' : '浏览器存储不可用，主题仅在本次访问中可用。', !result.persisted);
    }
    function exportPack() {
      var url = URL.createObjectURL(new Blob([engine.serialize(selected)], { type: 'application/json' }));
      var link = document.createElement('a');
      link.href = url;
      link.download = selected + '.aiden-theme.json';
      link.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      announce('已导出「' + engine.get(selected).name + '」。');
    }
    function readAsset(file) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onload = function () { resolve(reader.result); };
        reader.onerror = function () { reject(new Error('无法读取素材文件。')); };
        reader.readAsDataURL(file);
      });
    }
    var actions = {
      apply: function () { Win.setPref('themePack', selected); announce('已应用「' + engine.get(selected).name + '」。'); },
      replay: function () { redrawPreview(true); },
      import: function () { input.click(); },
      image: function () { imageInput.click(); },
      font: function () { fontInput.click(); },
      export: exportPack,
      edit: function () { edit(engine.isBundled(selected)); },
      template: function () { edit(true); },
      save: function () { save(editor.value, true); },
      remove: function () {
        var name = engine.get(selected).name;
        var persisted = engine.remove(selected);
        if (!persisted) announce('主题已从本次访问移除，浏览器未能保存更改。', true);
        else announce('已移除「' + name + '」。');
        list.querySelector('[data-pack="' + selected + '"]').focus();
      },
      reset: function () { Win.clearThemeOverrides(); announce('配色、壁纸、任务栏和开场已恢复为主题默认。'); },
      'wall-toggle': function () { WallpaperDriver.toggle(); },
      'wall-still': function () { WallpaperDriver.useStatic(); }
    };
    body.addEventListener('click', onClick);
    function onClick(event) {
      var button = event.target.closest('button');
      if (!button || !body.contains(button)) return;
      if (button.dataset.pageTab) { showPage(button.dataset.pageTab); return; }
      if (button.dataset.scene) { showScene(button.dataset.scene); return; }
      if (button.dataset.pack) { selected = button.dataset.pack; statusCurrent(); redrawPreview(false); return; }
      if (!button.dataset.action) return;
      try { actions[button.dataset.action](); } catch (error) { announce(error.message, true); }
    }
    body.addEventListener('change', onChange);
    function onChange(event) {
      var control = event.target, key = control.dataset.pref;
      if (key) {
        if (!control.value && (key === 'wall' || key === 'align' || key === 'bootEffect')) Win.clearThemeOverride(key);
        else Win.setPref(key, key === 'motion' ? control.checked : control.value);
      } else if (control.matches('[data-image-target]')) syncIconPicker();
      else if (control.matches('#themePackSource, [data-color-mode], [data-color-key]')) syncStyleEditor();
      else if (control.hasAttribute('data-draft') || control.hasAttribute('data-color-value')) {
        try {
          var draft = readDraft();
          var path = control.dataset.draft || colorField();
          if (control.value === 'custom') return;
          setField(draft, path, control.type === 'number' && control.value ? Number(control.value) : control.value.trim());
          setDraft(draft);
          announce('已更新清单。保存后可预览并应用。');
        } catch (error) { announce(error.message, true); syncStyleEditor(); }
      }
    }
    input.addEventListener('change', async function () {
      var file = input.files[0];
      input.value = '';
      if (!file) return;
      try {
        if (file.size > engine.maxSize) throw new Error('主题包超过 1.5 MB。');
        var source = await file.text();
        if (!disposed) save(source, false);
      } catch (error) { if (!disposed) announce(error.message, true); }
    });
    imageInput.addEventListener('change', async function () {
      var file = imageInput.files[0], target = $('[data-image-target]').value, iconId = $('[data-icon-key]').value;
      imageInput.value = '';
      if (!file) return;
      try {
        if (!/^image\/(?:webp|png|jpeg|avif)$/.test(file.type)) throw new Error('请选择 WebP、PNG、JPEG 或 AVIF 图片。');
        if (file.size * 4 / 3 > engine.maxSize) throw new Error('图片太大，请先压缩图片。');
        var url = await readAsset(file);
        if (disposed) return;
        var draft = readDraft();
        var iconPaths = { 'desktop-icon': 'desktop.icons.assets', 'app-icon': 'surfaces.appIcons', 'glyph-icon': 'surfaces.glyphIcons' };
        if (target === 'cover') draft.cover = url;
        else if (iconPaths[target]) setField(draft, iconPaths[target] + '.' + iconId, url);
        else {
          draft[target] = draft[target] || {};
          if (target === 'desktop') {
            var wall = draft.desktop.wallpaper;
            draft.desktop.wallpaper = Object.assign({}, typeof wall === 'object' ? wall : {}, { image: url });
          } else draft[target].image = url;
        }
        setDraft(draft);
        announce('已将图片写入主题清单。');
      } catch (error) { if (!disposed) announce(error.message, true); }
    });
    fontInput.addEventListener('change', async function () {
      var file = fontInput.files[0], role = $('[data-font-role]').value;
      fontInput.value = '';
      if (!file) return;
      try {
        var ext = /\.(woff2?|ttf|otf)$/i.exec(file.name);
        if (!ext) throw new Error('请选择 WOFF2、WOFF、TTF 或 OTF 字体。');
        if (file.size * 4 / 3 > engine.maxSize) throw new Error('字体文件太大，请使用压缩后的 Web 字体。');
        var src = await readAsset(new Blob([file], { type: 'font/' + ext[1].toLowerCase() }));
        if (disposed) return;
        var draft = readDraft(), path = 'typography.' + role;
        var previous = readField(draft, path);
        var preset = typeof previous === 'string' ? previous : previous && previous.preset;
        setField(draft, path, Object.assign(preset ? { preset: preset } : {}, { faces: [{ src: src }] }));
        setDraft(draft);
        announce('已将字体写入主题清单。');
      } catch (error) { if (!disposed) announce(error.message, true); }
    });
    var offPrefs = Win.bus.on('prefs', function () { statusCurrent(); syncControls(); redrawPreview(false); });
    var offLibrary = Win.bus.on('theme:library', populate);
    var offPlayback = Win.bus.on('wallpaper:playback', playbackStatus);
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    function respectReducedMotion() { redrawPreview(false); playbackStatus(); }
    reduceMotion.addEventListener('change', respectReducedMotion);
    function resetHiddenPreview() {
      if (document.hidden || ctx.win.state === 'min') redrawPreview(false);
    }
    var offMinimize = Win.bus.on('wm:minimize', function (win) { if (win === ctx.win) resetHiddenPreview(); });
    document.addEventListener('visibilitychange', resetHiddenPreview);
    ctx.win.dispose = function () {
      disposed = true;
      stopPreview(); engine.release(preview); offPrefs(); offLibrary(); offPlayback(); offMinimize();
      reduceMotion.removeEventListener('change', respectReducedMotion);
      document.removeEventListener('visibilitychange', resetHiddenPreview);
      body.removeEventListener('click', onClick);
      body.removeEventListener('change', onChange);
    };
    populate();
    syncIconPicker();
    showPage('library');
    showScene('desktop');
  }

  (window.__APP_DEFS = window.__APP_DEFS || []).push({
    id: ID, title: '主题管理器', icon: ID, single: true, width: 920, height: 700, minWidth: 350, minHeight: 385,
    keywords: 'theme manager wallpaper engine 主题 个性化 壁纸 开场 启动 动画 外观', render: render
  });
})();
