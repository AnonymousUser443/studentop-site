/* =====================================================================
   系统类应用：此电脑 / 设置 / 照片 / 回收站
   ===================================================================== */
(function () {
  'use strict';
  var defs = window.__APP_DEFS = window.__APP_DEFS || [];
  var esc = function (s) { return Win.esc(s); };

  /* ======================= 此电脑 / 文件资源管理器 ======================= */
  defs.push({
    id: 'thispc',
    title: '此电脑',
    desktopLabel: '此电脑',
    icon: 'thispc',
    keywords: 'explorer 文件 此电脑 磁盘 目录 folder',
    width: 1000,
    height: 660,
    minWidth: 640,
    minHeight: 420,
    render: function (body, ctx) {
      var folders = [
        { app: 'projects', name: '项目作品', sub: (window.SITE.projects || []).length + ' 个项目' },
        { app: 'skills', name: '技能', sub: (window.SITE.skills || []).length + ' 个分类' },
        { app: 'contact', name: '联系我', sub: '写封邮件' },
        { app: 'cv', name: '简历', sub: '一页纸版本' },
        { app: 'notepad', name: '记事本', sub: '浏览器内保存' },
        { app: 'pdf', name: 'PDF 编辑器', sub: '本地阅读与批注' },
        { app: 'photos', name: '照片', sub: '壁纸收藏' },
        { app: 'terminal', name: '模拟终端', sub: '仅本站命令' },
        { app: 'settings', name: '设置', sub: '网页外观' }
      ];
      var view = 'all', search = '', sortAscending = true, listView = false, history = ['all'], historyIndex = 0;
      body.innerHTML = '<div class="app explorer-app">' +
        '<div class="exp-toolbar"><button type="button" class="exp-btn exp-primary" id="expNew">' + ICONS.glyph('plus') + '新建便笺</button>' +
        '<button type="button" class="exp-btn" id="expImport">打开本机文本</button><input type="file" id="expFile" accept="text/*,.txt,.md,.json,.csv,.js,.css" hidden>' +
        '<span class="exp-spacer"></span><button type="button" class="exp-btn" id="expSort">名称 ↑</button><button type="button" class="exp-btn" id="expView">列表视图</button></div>' +
        '<div class="exp-pathbar"><button type="button" class="nav-btn" id="expBack" aria-label="后退">' + ICONS.glyph('arrow-left') + '</button>' +
        '<button type="button" class="nav-btn" id="expForward" aria-label="前进">' + ICONS.glyph('arrow-right') + '</button>' +
        '<div class="address-bar">' + ICONS.glyph('home') + '<span id="expPath">网页目录</span></div>' +
        '<div class="exp-search">' + ICONS.glyph('search') + '<input type="search" placeholder="搜索网页目录" aria-label="搜索网页目录"></div></div>' +
        '<div class="exp-main"><nav class="exp-nav" aria-label="网页目录"><div class="nav-group">本站内容</div>' +
        [['all', '全部'], ['apps', '应用'], ['files', '文本文件']].map(function (item) { return '<button type="button" class="nav-item" data-view="' + item[0] + '">' + ICONS.glyph('folder') + '<span>' + item[1] + '</span></button>'; }).join('') +
        '</nav><div class="exp-content"><p class="app-hint">这是网页内的内容目录，不会扫描磁盘或连接系统网络。只有你主动选择的文本文件才会在本浏览器读取（最多 1 MB）。</p><div class="folder-grid" id="expItems"></div></div></div>' +
        '<div class="exp-status"><span id="expCount"></span><span>本浏览器 · 不上传文件</span></div></div>';
      function openText(text, name) { var win = WM.launch('notepad'); if (win && win.openText) win.openText(text, name); }
      function navigate(next, fromHistory) {
        view = next;
        if (!fromHistory) { history = history.slice(0, historyIndex + 1); history.push(next); historyIndex++; }
        render();
      }
      function render() {
        var files = Object.keys(window.SITE.terminalFiles || {}).map(function (name) { return { name: name, text: String(window.SITE.terminalFiles[name]), sub: '本站只读文本', icon: 'notepad' }; });
        var notes = Win.savedNotes();
        files = notes.map(function (note) {
          return { name: note.name, noteId: note.id, sub: '浏览器保存的便笺', icon: 'notepad' };
        }).concat(files);
        var entries = (view === 'files' ? [] : folders).concat(view === 'apps' ? [] : files).filter(function (entry) { return (entry.name + ' ' + entry.sub).toLowerCase().indexOf(search) !== -1; });
        entries.sort(function (a, b) { return a.name.localeCompare(b.name, 'zh-CN') * (sortAscending ? 1 : -1); });
        var grid = body.querySelector('#expItems'); grid.innerHTML = ''; grid.classList.toggle('is-list', listView);
        entries.forEach(function (entry) {
          var button = document.createElement('button'); button.type = 'button'; button.className = 'folder-item';
          button.innerHTML = '<span class="folder-icon">' + ICONS.app(entry.app ? (Win.apps[entry.app] || {}).icon : 'notepad', entry.app) + '</span><span class="folder-name">' + esc(entry.name) + '</span><span class="folder-sub">' + esc(entry.sub) + '</span>';
          if (entry.app) button.dataset.openApp = entry.app;
          else button.dataset.fileName = entry.name;
          button.addEventListener('click', function () { if (entry.app) WM.launch(entry.app); else if (entry.noteId) WM.launch('notepad').openNote(entry.noteId); else openText(entry.text, entry.name); }); grid.appendChild(button);
        });
        if (!entries.length) grid.innerHTML = '<p class="empty-state">没有匹配的内容。</p>';
        body.querySelector('#expCount').textContent = entries.length + ' 个项目';
        body.querySelector('#expPath').textContent = '网页目录 / ' + ({ all: '全部', apps: '应用', files: '文本文件' })[view];
        body.querySelector('#expBack').disabled = historyIndex === 0; body.querySelector('#expForward').disabled = historyIndex === history.length - 1;
        body.querySelectorAll('[data-view]').forEach(function (button) { button.classList.toggle('is-active', button.dataset.view === view); button.setAttribute('aria-current', button.dataset.view === view ? 'page' : 'false'); });
      }
      body.querySelectorAll('[data-view]').forEach(function (button) { button.addEventListener('click', function () { navigate(button.dataset.view); }); });
      body.querySelector('#expBack').addEventListener('click', function () { if (historyIndex > 0) navigate(history[--historyIndex], true); });
      body.querySelector('#expForward').addEventListener('click', function () { if (historyIndex < history.length - 1) navigate(history[++historyIndex], true); });
      body.querySelector('.exp-search input').addEventListener('input', function (e) { search = e.target.value.trim().toLowerCase(); render(); });
      body.querySelector('#expNew').addEventListener('click', function () { var win = WM.launch('notepad'); if (win && win.newDocument) win.newDocument(); });
      body.querySelector('#expSort').addEventListener('click', function (e) { sortAscending = !sortAscending; e.currentTarget.textContent = '名称 ' + (sortAscending ? '↑' : '↓'); render(); });
      body.querySelector('#expView').addEventListener('click', function (e) { listView = !listView; e.currentTarget.textContent = listView ? '图标视图' : '列表视图'; render(); });
      var fileInput = body.querySelector('#expFile');
      body.querySelector('#expImport').addEventListener('click', function () { fileInput.click(); });
      fileInput.addEventListener('change', function () {
        var file = fileInput.files[0]; if (!file) return;
        if (file.size > 1024 * 1024) { Win.notify({ icon: 'info', title: '文件过大', body: '请选择不超过 1 MB 的文本文件。' }); fileInput.value = ''; return; }
        var reader = new FileReader();
        reader.onload = function () { if (body.isConnected) openText(String(reader.result || ''), file.name); };
        reader.onerror = function () { Win.notify({ icon: 'info', title: '读取失败', body: '未能读取你选择的文本文件。' }); };
        reader.readAsText(file); fileInput.value = '';
      });
      ctx.win.dispose = Win.bus.on('notepad:saved', render);
      render();
    }
  });

  /* ======================= 设置 ======================= */
  var ACCENTS = ['#28776b', '#a88a4a', '#ad4e3f', '#0067c0', '#0078d4', '#4cc2ff', '#8764b8', '#c239b3', '#e3008c', '#ef6950', '#c23934', '#498205', '#00b294'];

  defs.push({
    id: 'settings',
    title: '设置',
    desktopLabel: '设置',
    icon: 'settings',
    keywords: 'settings 设置 主题 壁纸 深色 个性化 关于',
    width: 980,
    height: 680,
    minWidth: 660,
    minHeight: 440,
    render: function (body, ctx) {
      var pane = 'personalize';
      body.innerHTML =
        '<div class="app settings-app">' +
          '<aside class="set-nav">' +
            '<div class="set-user"><span class="avatar lg">' + Win.avatarMarkup() + '</span>' +
              '<div><div class="set-user-name">' + esc(window.SITE.profile.name) + '</div>' +
              '<div class="set-user-mail">' + esc(window.SITE.profile.email) + '</div></div></div>' +
            '<div class="set-nav-group">' +
              '<button type="button" class="set-nav-item" data-pane="system">' + ICONS.glyph('monitor') + '<span>系统</span></button>' +
              '<button type="button" class="set-nav-item is-active" data-pane="personalize">' + ICONS.glyph('palette') + '<span>个性化</span></button>' +
              '<button type="button" class="set-nav-item" data-pane="about">' + ICONS.glyph('info') + '<span>关于</span></button>' +
            '</div>' +
          '</aside>' +
          '<div class="set-body" id="setBody"></div>' +
        '</div>';

      var bodyEl = body.querySelector('#setBody');

      function seg(options, current, onPick) {
        return '<div class="segmented">' + options.map(function (o) {
          return '<button type="button" class="seg' + (o.value === current ? ' is-active' : '') + '" data-value="' + esc(o.value) + '">' +
            (o.icon ? ICONS.glyph(o.icon) : '') + '<span>' + esc(o.label) + '</span></button>';
        }).join('') + '</div>';
      }

      function renderPane() {
        var active = document.activeElement;
        var focusKey = active && bodyEl.contains(active) ? ['id', 'data-wall', 'data-accent', 'data-value'].map(function (key) { return [key, active.getAttribute(key)]; }).filter(function (pair) { return pair[1] !== null; })[0] : null;
        if (pane === 'personalize') {
          bodyEl.innerHTML =
            '<section class="set-section"><h2>主题</h2><div class="set-row">' +
              '<div class="set-row-label"><span>主题管理器</span><span class="set-row-sub">' + esc(Win.themeAppearance().pack.name) + '</span></div>' +
              '<button type="button" class="btn" id="openThemeManager">' + ICONS.glyph('palette') + '打开</button></div></section>' +
            '<section class="set-section"><h2>背景</h2>' +
              '<div class="wall-grid">' +
                ThemeEngine.wallpapers().map(function (w) {
                  return '<button type="button" class="wall-tile' + (Win.prefs.wall === w.id ? ' is-active' : '') + '" data-wall="' + esc(w.id) + '" aria-pressed="' + (Win.prefs.wall === w.id) + '">' +
                    '<span class="wall-thumb"></span>' +
                    '<span class="wall-name">' + esc(w.name) + '</span></button>';
                }).join('') +
              '</div>' +
            '</section>' +
            '<section class="set-section"><h2>颜色</h2>' +
              '<div class="set-row"><div class="set-row-label"><span>主题模式</span><span class="set-row-sub">切换整个桌面的明暗</span></div>' +
                seg([
                  { value: 'light', label: '浅色', icon: 'sun' },
                  { value: 'dark', label: '深色', icon: 'moon' },
                  { value: 'auto', label: '跟随系统', icon: 'monitor' }
                ], Win.prefs.themeMode, pickTheme) +
              '</div>' +
              '<div class="set-row"><div class="set-row-label"><span>主题色</span><span class="set-row-sub">按钮、选中状态和强调色</span></div>' +
                '<div class="accent-row">' + ACCENTS.map(function (c) {
                  return '<button type="button" class="accent-dot' + (Win.prefs.accent.toLowerCase() === c.toLowerCase() ? ' is-active' : '') + '" data-accent="' + c + '" style="background:' + c + '" aria-label="' + c + '"></button>';
                }).join('') + '</div>' +
              '</div>' +
            '</section>' +
            '<section class="set-section"><h2>任务栏</h2>' +
              '<div class="set-row"><div class="set-row-label"><span>对齐方式</span><span class="set-row-sub">图标靠中间还是靠左</span></div>' +
                seg([{ value: 'center', label: '居中' }, { value: 'left', label: '左对齐' }], Win.prefs.align, function (v) { Win.setPref('align', v); renderPane(); }) +
              '</div>' +
              '<div class="set-row"><div class="set-row-label"><span>动画效果</span><span class="set-row-sub">关闭动画；开启时仍遵从系统的减少动态偏好</span></div>' +
                '<button type="button" class="switch' + (Win.prefs.motion ? ' is-on' : '') + '" id="motionSwitch" role="switch" aria-label="动画效果" aria-checked="' + (Win.prefs.motion ? 'true' : 'false') + '"><span></span></button>' +
              '</div>' +
            '</section>' +
            '<section class="set-section"><h2>重置</h2>' +
              '<div class="set-row"><div class="set-row-label"><span>恢复默认外观</span><span class="set-row-sub">壁纸、主题、主题色和任务栏对齐都会还原</span></div>' +
                '<button type="button" class="btn" id="resetPrefs">' + ICONS.glyph('refresh') + '重置</button>' +
              '</div>' +
            '</section>';

          bodyEl.querySelector('#openThemeManager').addEventListener('click', function () { WM.launch('theme-manager'); });
          bodyEl.querySelectorAll('.wall-tile').forEach(function (tile) {
            var wall = ThemeEngine.getWallpaper(tile.dataset.wall);
            var url = wall && (wall.thumb || Win.wallpaperUrl(wall.id));
            if (url) tile.querySelector('.wall-thumb').style.backgroundImage = ThemeEngine.cssImage(url);
            tile.addEventListener('click', function () {
              Win.setPref('wall', tile.getAttribute('data-wall'));
              renderPane();
            });
          });
          bodyEl.querySelectorAll('.accent-dot').forEach(function (dot) {
            dot.addEventListener('click', function () {
              Win.setPref('accent', dot.getAttribute('data-accent'));
              renderPane();
            });
          });
          bodyEl.querySelectorAll('.seg').forEach(function (b) {
            b.addEventListener('click', function () {
              var group = b.parentElement;
              if (group.previousElementSibling && group.previousElementSibling.textContent.indexOf('主题模式') > -1) {
                pickTheme(b.getAttribute('data-value'));
              } else if (b.getAttribute('data-value') === 'center' || b.getAttribute('data-value') === 'left') {
                Win.setPref('align', b.getAttribute('data-value'));
                renderPane();
              }
            });
          });
          var motion = bodyEl.querySelector('#motionSwitch');
          if (motion) motion.addEventListener('click', function () {
            Win.setPref('motion', !Win.prefs.motion);
            renderPane();
          });
          var reset = bodyEl.querySelector('#resetPrefs');
          if (reset) reset.addEventListener('click', function () {
            Win.resetAppearance();
            renderPane();
            Win.notify({ icon: 'check', title: '已恢复默认外观', body: '壁纸和主题都回到最初的样子。' });
          });
        } else if (pane === 'system') {
          var info = [
            { label: '设备名称', value: 'win11-home' },
            { label: '网站跑在', value: 'Raspberry Pi 4 Model B' },
            { label: '操作系统', value: 'Debian 13 (trixie) · aarch64' },
            { label: 'Web 服务器', value: 'nginx + HTTPS' },
            { label: '公网入口', value: 'SakuraFrp 内网穿透' },
            { label: '域名', value: window.SITE.profile.domain },
            { label: '你的浏览器', value: browserName() },
            { label: '窗口尺寸', value: window.innerWidth + ' × ' + window.innerHeight }
          ];
          bodyEl.innerHTML =
            '<section class="set-section"><h2>关于本站</h2>' +
              '<div class="info-card">' + ICONS.app('thispc') +
                '<div><h3>' + esc(window.SITE.profile.name) + ' 的个人主页</h3>' +
                '<p>一个伪装成 Windows 11 桌面的静态网页，跑在宿舍里的树莓派上。</p></div>' +
              '</div>' +
              '<div class="info-grid">' + info.map(function (i) {
                return '<div class="info-row"><span class="info-label">' + esc(i.label) + '</span><span class="info-value">' + esc(i.value) + '</span></div>';
              }).join('') + '</div>' +
            '</section>' +
            '<section class="set-section"><h2>操作</h2>' +
              '<div class="set-row"><div class="set-row-label"><span>关闭所有窗口</span><span class="set-row-sub">回到干净的桌面</span></div>' +
                '<button type="button" class="btn" id="closeAll">' + ICONS.glyph('close') + '关闭</button></div>' +
              '<div class="set-row"><div class="set-row-label"><span>锁定屏幕</span><span class="set-row-sub">回到锁屏界面</span></div>' +
                '<button type="button" class="btn" id="lockNow">' + ICONS.glyph('lock') + '锁定</button></div>' +
            '</section>';
          var closeAll = bodyEl.querySelector('#closeAll');
          if (closeAll) closeAll.addEventListener('click', function () { WM.closeAll(); });
          var lockNow = bodyEl.querySelector('#lockNow');
          if (lockNow) lockNow.addEventListener('click', function () { Win.showLock(); });
        } else {
          bodyEl.innerHTML =
            '<section class="set-section"><h2>关于这个主页</h2>' +
              '<div class="about-card">' +
                '<span class="about-logo">' + ICONS.app('start') + '</span>' +
                '<div><h3>' + esc(window.SITE.profile.name) + ' 的个人主页</h3>' +
                '<p>版本 1.0 · 手写 HTML / CSS / JavaScript，没有框架、没有 CDN、没有追踪脚本。</p></div>' +
              '</div>' +
              '<div class="tech-grid">' +
                '<div class="tech-item"><span class="tech-key">前端</span><span class="tech-val">原生 HTML / CSS / ES5 语法 JavaScript</span></div>' +
                '<div class="tech-item"><span class="tech-key">窗口系统</span><span class="tech-val">自写窗口管理器：拖动、缩放、贴边分屏、最小化动画</span></div>' +
                '<div class="tech-item"><span class="tech-key">服务端</span><span class="tech-val">树莓派 4B + Debian 13 + nginx</span></div>' +
                '<div class="tech-item"><span class="tech-key">公网</span><span class="tech-val">SakuraFrp 内网穿透 + 自有域名 ' + esc(window.SITE.profile.domain) + '</span></div>' +
                '<div class="tech-item"><span class="tech-key">体积</span><span class="tech-val">原生静态资源，本地字体与图片；项目外链按需打开</span></div>' +
              '</div>' +
              '<div class="about-links-inline">' +
                '<a class="btn" href="mailto:' + esc(window.SITE.profile.email) + '">' + ICONS.glyph('mail') + '写邮件</a>' +
                '<a class="btn" href="https://github.com/AnonymousUser443" target="_blank" rel="noopener noreferrer">' + ICONS.glyph('github') + 'GitHub</a>' +
              '</div>' +
            '</section>';
        }
        bodyEl.querySelectorAll('.seg').forEach(function (button) { button.setAttribute('aria-pressed', String(button.classList.contains('is-active'))); });
        bodyEl.querySelectorAll('.accent-dot').forEach(function (button) { button.setAttribute('aria-pressed', String(button.classList.contains('is-active'))); });
        if (focusKey) {
          var candidate = Array.prototype.slice.call(bodyEl.querySelectorAll('button')).filter(function (button) { return button.getAttribute(focusKey[0]) === focusKey[1]; })[0];
          if (candidate) candidate.focus({ preventScroll: true });
        }
      }

      function pickTheme(v) {
        Win.setPref('themeMode', v);
        renderPane();
      }

      body.querySelectorAll('.set-nav-item').forEach(function (btn) {
        btn.addEventListener('click', function () {
          body.querySelectorAll('.set-nav-item').forEach(function (b) { b.classList.remove('is-active'); });
          btn.classList.add('is-active');
          pane = btn.getAttribute('data-pane');
          renderPane();
        });
      });

      ctx.win.dispose = Win.bus.on('prefs', function () { if (pane === 'personalize') renderPane(); });
      renderPane();
    }
  });

  function browserName() {
    var ua = navigator.userAgent;
    if (/Edg\//.test(ua)) return 'Microsoft Edge';
    if (/Chrome\//.test(ua)) return 'Google Chrome';
    if (/Firefox\//.test(ua)) return 'Mozilla Firefox';
    if (/Safari\//.test(ua)) return 'Safari';
    return '浏览器';
  }

  /* ======================= 照片 ======================= */
  defs.push({
    id: 'photos',
    title: '照片',
    desktopLabel: '照片',
    icon: 'photos',
    keywords: 'photos 照片 壁纸 相册 图片 画廊',
    width: 940,
    height: 640,
    minWidth: 620,
    minHeight: 420,
    render: function (body, ctx) {
      var walls = window.SITE.wallpapers || [], lightbox = null;
      body.innerHTML = '<div class="app photos-app"><div class="app-toolbar"><div class="app-hero-text"><h2>壁纸收藏</h2><p>打开可查看完整图片；左右键切换，Esc 关闭。素材说明以站点资产清单为准。</p></div><div class="toolbar-meta">' + walls.length + ' 张</div></div>' +
        '<div class="photo-grid">' + walls.map(function (w, index) {
          return '<figure class="photo-card" data-wall="' + esc(w.id) + '"><button type="button" class="photo-open" data-photo="' + index + '" aria-label="查看 ' + esc(w.name) + '"><span class="photo-img"></span></button>' +
            '<figcaption><span>' + esc(w.name) + '</span><button type="button" class="btn btn-small" data-set-wall="' + esc(w.id) + '">设为壁纸</button></figcaption></figure>';
        }).join('') + '</div></div>';
      body.querySelectorAll('[data-photo]').forEach(function (button, index) {
        var url = Win.safeUrl(walls[index].thumb || Win.wallpaperUrl(walls[index].id));
        if (url) button.querySelector('.photo-img').style.backgroundImage = 'url(' + JSON.stringify(url) + ')';
        button.addEventListener('click', function () { openPhoto(index, button); });
      });
      body.querySelectorAll('[data-set-wall]').forEach(function (button) {
        button.addEventListener('click', function () { Win.setPref('wall', button.dataset.setWall); Win.notify({ icon: 'photos', title: '壁纸已更换', body: '桌面与锁屏背景已同步。' }); });
      });
      function openPhoto(index, trigger) {
        if (!walls.length) return;
        if (lightbox) lightbox.remove();
        var overlay = document.createElement('div'); lightbox = overlay; overlay.className = 'photo-lightbox'; overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', '壁纸预览');
        overlay.innerHTML = '<img class="pl-img" alt=""><button type="button" class="pl-close" aria-label="关闭预览">' + ICONS.glyph('close') + '</button>' +
          '<button type="button" class="pl-prev" aria-label="上一张">' + ICONS.glyph('chevron-left') + '</button><button type="button" class="pl-next" aria-label="下一张">' + ICONS.glyph('chevron-right') + '</button><span class="pl-caption" role="status"></span>';
        function render() {
          var w = walls[index], image = overlay.querySelector('img'); image.src = Win.wallpaperUrl(w.id); image.alt = w.name + ' 壁纸';
          overlay.querySelector('.pl-caption').textContent = w.name + ' · ' + (index + 1) + ' / ' + walls.length;
        }
        function close() { overlay.remove(); lightbox = null; if (trigger.isConnected) trigger.focus(); }
        function next(delta) { index = (index + delta + walls.length) % walls.length; render(); }
        overlay.querySelector('.pl-close').addEventListener('click', close);
        overlay.querySelector('.pl-prev').addEventListener('click', function () { next(-1); }); overlay.querySelector('.pl-next').addEventListener('click', function () { next(1); });
        overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
        overlay.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); next(e.key === 'ArrowLeft' ? -1 : 1); }
          if (e.key === 'Tab') { var buttons = Array.prototype.slice.call(overlay.querySelectorAll('button')); var pos = buttons.indexOf(document.activeElement); e.preventDefault(); buttons[(pos + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus(); }
        });
        body.appendChild(overlay); render(); overlay.querySelector('.pl-close').focus();
      }
      ctx.win.dispose = function () { if (lightbox) lightbox.remove(); };
    }
  });

  /* ======================= 回收站 ======================= */
  defs.push({
    id: 'recycle',
    title: '回收站',
    desktopLabel: '回收站',
    icon: 'recycle',
    keywords: 'recycle 回收站 垃圾 删除',
    width: 720,
    height: 500,
    minWidth: 480,
    minHeight: 320,
    render: function (body) {
      body.innerHTML =
        '<div class="recycle-app">' +
          '<div class="recycle-toolbar"><button type="button" class="exp-btn exp-primary" disabled>' + ICONS.glyph('refresh') + '<span>清空回收站</span></button>' +
            '<span class="exp-sep"></span><button type="button" class="exp-btn" disabled>还原所有项目</button>' +
            '<span class="exp-spacer"></span><span class="exp-muted">0 个项目</span></div>' +
          '<div class="recycle-empty">' + ICONS.app('recycle') +
            '<h2>回收站是空的</h2><p>这里没有东西可以清理，就像我的待办列表一样。</p>' +
            '<button type="button" class="btn" id="recycleJoke">' + ICONS.glyph('sparkle') + '骗你的，看看待办</button>' +
          '</div>' +
        '</div>';
      body.querySelector('#recycleJoke').addEventListener('click', function () {
        Win.notify({ icon: 'notepad', title: '其实是有待办的', body: '打开「记事本」或者终端输入 cat todo.txt 看看。' });
      });
    }
  });

})();
