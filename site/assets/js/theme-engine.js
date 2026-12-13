/* Versioned, declarative theme packages. Live system behavior stays with the host. */
(function () {
  'use strict';
  var DEFAULT = 'zhiye-bit';
  var STORAGE = 'themePackages.v1';
  var MAX_SIZE = 1500000;
  var IDENTIFIER = /^[a-z][a-z0-9-]{1,39}$/;
  var COLOR = /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i;
  var COLORS = ('bg-window bg-content bg-card bg-card-alt bg-input bg-solid text-primary text-secondary text-tertiary text-disabled text-on-wall ' +
    'stroke-1 stroke-2 stroke-3 hover pressed selected accent accent-fg accent-ink accent-hover accent-pressed accent-soft accent-soft-2 gold gold-line gold-soft cinnabar ' +
    'paper-edge paper-highlight paper-fiber mica mica-strong acrylic taskbar-bg taskbar-edge wall-veil desktop-bg theme-color ' +
    'desktop-label-bg desktop-label-fg desktop-icon-bg desktop-hover desktop-selected desktop-selection-bg desktop-selection-border shortcut-bg shortcut-stroke ' +
    'focus-ring danger-hover danger-active danger-fg snap-bg snap-border switch-thumb terminal-bg terminal-fg terminal-tab-bg terminal-current ' +
    'terminal-accent terminal-dim terminal-error lock-control-bg lock-control-border lock-feedback').split(' ');
  var METRICS = { 'radius-window': [0, 24], 'radius-control': [0, 20], 'radius-card': [0, 24], 'radius-menu': [0, 24],
    'dur-fast': [80, 260], dur: [120, 400], 'dur-slow': [150, 520] };
  var BASE = {
    desktop: { wallpaper: 'chenyu-live', align: 'center' },
    surfaces: { material: 'paper', icons: 'color', font: 'serif' },
    lock: { clock: 'center', ink: '#ffffff', shade: '#000805' },
    boot: { player: 'jade', image: 'assets/img/aidenos-landscape.webp', caption: '山水在侧，想法在手。', tint: '#e5d8b2', duration: 5200 },
    motion: { windows: 'paper', reveal: 'particles' }
  };
  var packs = new Map();
  var builtin = new Set();
  var storage;
  var ownedStyles = new WeakMap();
  var fontGroups = new Map();
  var nextFontId = 1;
  var ICON_STYLES = ['color', 'outline', 'mono'];
  var FONT_PRESETS = ['sans', 'serif', 'mono', 'system'];

  function invalid(field) { throw new Error('主题包字段无效：' + field); }
  function object(value, keys, field) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) invalid(field);
    Object.keys(value).forEach(function (key) { if (!keys.includes(key)) invalid(field + '.' + key); });
    return value;
  }
  function string(value, max, field) {
    if (typeof value !== 'string' || !value.trim() || value.length > max || /[\u0000-\u001f\u007f]/.test(value)) invalid(field);
    return value.trim();
  }
  function color(value, field) {
    if (typeof value !== 'string' || !COLOR.test(value) || (field.endsWith('.accent') && value.length !== 7)) invalid(field);
    return value;
  }
  function number(value, range, field) {
    if (!Number.isInteger(value) || value < range[0] || value > range[1]) invalid(field);
    return value;
  }
  function oneOf(value, options, field) {
    if (!options.includes(value)) invalid(field);
    return value;
  }
  function media(value, kind, field) {
    if (typeof value !== 'string') invalid(field);
    var route = { image: 'img', icon: 'img', video: 'media', font: 'fonts' }[kind];
    var ext = { image: 'webp|png|jpe?g|avif', icon: 'webp|png|jpe?g|avif|svg', video: 'mp4|webm', font: 'woff2?|ttf|otf' }[kind];
    var path = new RegExp('^/?assets/(?:releases/[a-f0-9]{24}/)?' + route + '/(?:[\\w-]+/)*[\\w.-]+\\.(?:' + ext + ')$', 'i');
    if (path.test(value)) return value;
    if (value.length <= MAX_SIZE) {
      if ((kind === 'image' || kind === 'icon') && /^data:image\/(?:png|jpeg|webp|avif);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) return value;
      if (kind === 'font' && /^data:font\/(?:woff2?|ttf|otf);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) return value;
    }
    invalid(field);
  }
  function wallpaper(value, field) {
    if (typeof value === 'string') {
      if (!stockWallpapers().some(function (item) { return item.id === value; })) invalid(field);
      return value;
    }
    var item = object(value, ['image', 'video', 'name', 'position', 'mobilePosition'], field);
    var result = { image: media(item.image, 'image', field + '.image') };
    if (item.video !== undefined) result.video = media(item.video, 'video', field + '.video');
    if (item.name !== undefined) result.name = string(item.name, 48, field + '.name');
    if (item.position !== undefined) result.position = position(item.position, field + '.position');
    if (item.mobilePosition !== undefined) result.mobilePosition = position(item.mobilePosition, field + '.mobilePosition');
    return result;
  }
  function section(value, validators, field) {
    if (value === undefined) return {};
    var result = {};
    Object.entries(object(value, Object.keys(validators), field)).forEach(function (entry) {
      result[entry[0]] = validators[entry[0]](entry[1], field + '.' + entry[0]);
    });
    return result;
  }
  function choices(options) { return function (value, field) { return oneOf(value, options, field); }; }
  function image(value, field) { return media(value, 'image', field); }
  function video(value, field) { return media(value, 'video', field); }
  function position(value, field) { return number(value, [0, 100], field); }
  function icon(value, field) {
    if (typeof value === 'string') return media(value, 'icon', field);
    var pair = object(value, ['light', 'dark'], field);
    if (!Object.keys(pair).length) invalid(field);
    return Object.fromEntries(Object.entries(pair).map(function (entry) { return [entry[0], media(entry[1], 'icon', field + '.' + entry[0])]; }));
  }
  function iconMap(value, field) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) invalid(field);
    var keys = Object.keys(value);
    if (keys.length > 150) invalid(field);
    return Object.fromEntries(keys.map(function (key) {
      if (!/^[a-z][a-z0-9-]{0,63}$/.test(key) || (field === 'surfaces.glyphIcons' && !window.ICONS.names.includes(key))) invalid(field + '.' + key);
      return [key, icon(value[key], field + '.' + key)];
    }));
  }
  function desktopIcons(value, field) {
    return section(object(value, ['style', 'shape', 'size', 'labels', 'assets'], field), {
      style: choices(ICON_STYLES), shape: choices(['none', 'tile', 'circle']), labels: choices(['pill', 'plain', 'hidden']),
      size: function (size, key) { return number(size, [24, 60], key); }, assets: iconMap
    }, field);
  }
  function face(value, field) {
    var raw = object(value, ['src', 'weight', 'style', 'unicodeRange'], field);
    var weight = raw.weight === undefined ? 400 : raw.weight;
    if (Array.isArray(weight)) {
      if (weight.length !== 2 || weight[0] >= weight[1]) invalid(field + '.weight');
      weight = weight.map(function (entry) { return number(entry, [1, 1000], field + '.weight'); });
    } else weight = number(weight, [1, 1000], field + '.weight');
    var result = { src: media(raw.src, 'font', field + '.src'), weight: weight,
      style: raw.style === undefined ? 'normal' : oneOf(raw.style, ['normal', 'italic'], field + '.style') };
    if (raw.unicodeRange !== undefined) {
      if (typeof raw.unicodeRange !== 'string' || raw.unicodeRange.length > 300 || !/^U\+[0-9A-F?]{1,6}(?:-[0-9A-F]{1,6})?(?:,\s*U\+[0-9A-F?]{1,6}(?:-[0-9A-F]{1,6})?)*$/i.test(raw.unicodeRange)) invalid(field + '.unicodeRange');
      result.unicodeRange = raw.unicodeRange;
    }
    return result;
  }
  function font(value, field) {
    if (typeof value === 'string') return oneOf(value, FONT_PRESETS, field);
    var raw = object(value, ['preset', 'families', 'faces'], field);
    var result = {};
    if (raw.preset !== undefined) result.preset = oneOf(raw.preset, FONT_PRESETS, field + '.preset');
    if (raw.families !== undefined) {
      if (!Array.isArray(raw.families) || !raw.families.length || raw.families.length > 6) invalid(field + '.families');
      result.families = raw.families.map(function (name) { return string(name, 64, field + '.families'); });
    }
    if (raw.faces !== undefined) {
      if (!Array.isArray(raw.faces) || !raw.faces.length || raw.faces.length > 6) invalid(field + '.faces');
      result.faces = raw.faces.map(function (entry, index) { return face(entry, field + '.faces.' + index); });
    }
    if (!Object.keys(result).length) invalid(field);
    return result;
  }
  function tokens(value, field) {
    if (value === undefined) return {};
    var result = {};
    Object.entries(object(value, COLORS.concat(Object.keys(METRICS)), field)).forEach(function (entry) {
      var key = entry[0];
      result[key] = COLORS.includes(key) ? color(entry[1], field + '.' + key) : number(entry[1], METRICS[key], field + '.' + key);
    });
    return result;
  }
  function freeze(value) {
    Object.values(value).forEach(function (item) { if (item && typeof item === 'object') freeze(item); });
    return Object.freeze(value);
  }
  function validate(value) {
    var fields = ['schemaVersion', 'id', 'name', 'author', 'description', 'cover', 'favicon', 'desktop', 'surfaces', 'typography', 'lock', 'boot', 'motion', 'variants'];
    object(value, fields, 'theme');
    if (value.schemaVersion !== 1) invalid('schemaVersion');
    if (typeof value.id !== 'string' || !IDENTIFIER.test(value.id)) invalid('id');
    var result = { schemaVersion: 1, id: value.id, name: string(value.name, 40, 'name') };
    if (value.author !== undefined) result.author = string(value.author, 48, 'author');
    if (value.description !== undefined) result.description = string(value.description, 180, 'description');
    if (value.cover !== undefined) result.cover = image(value.cover, 'cover');
    if (value.favicon !== undefined) result.favicon = media(value.favicon, 'icon', 'favicon');
    result.desktop = section(value.desktop, { wallpaper: wallpaper, align: choices(['center', 'left']), icons: desktopIcons,
      signature: choices(['paper', 'hidden']) }, 'desktop');
    result.surfaces = section(value.surfaces, { material: choices(['paper', 'glass', 'solid']),
      icons: choices(ICON_STYLES), font: choices(['serif', 'sans', 'mono']), appIcons: iconMap, glyphIcons: iconMap }, 'surfaces');
    result.typography = section(value.typography, { ui: font, display: font, mono: font }, 'typography');
    result.lock = section(value.lock, { image: image, clock: choices(['center', 'left']), ink: color, shade: color,
      position: position, mobilePosition: position }, 'lock');
    result.boot = section(value.boot, { player: function (player, field) {
      // Keep saved copies of the old Zhiye pack usable without loading its retired player.
      if (player === 'zhiye-sticker') return 'horizon';
      if (typeof player !== 'string' || !window.ThemeBoot || !window.ThemeBoot.has(player)) invalid(field);
      return player;
    }, image: image, video: video, tint: color, position: position, mobilePosition: position,
    caption: function (caption, field) { return string(caption, 65, field); },
    revision: function (revision, field) { return number(revision, [1, 999], field); },
    options: function (options, field) {
      try { return window.ThemeBoot.options(value.boot.player, options); } catch (_) { invalid(field); }
    },
    duration: function (duration, field) { return number(duration, [800, 10000], field); } }, 'boot');
    if (result.boot.player === 'video' && !result.boot.video) invalid('boot.video');
    if (result.boot.video && result.boot.player !== 'video') invalid('boot.player');
    result.motion = section(value.motion, { windows: choices(['paper', 'lift', 'instant']), reveal: choices(['particles', 'fade', 'none']) }, 'motion');
    var variants = value.variants === undefined ? {} : object(value.variants, ['light', 'dark'], 'variants');
    result.variants = { light: tokens(variants.light, 'variants.light'), dark: tokens(variants.dark, 'variants.dark') };
    if (JSON.stringify(result).length > MAX_SIZE) invalid('size');
    return freeze(result);
  }
  function stockWallpapers() { return (window.SITE && window.SITE.wallpapers) || []; }
  function wallId(pack) { return 'theme-wall-' + pack.id; }
  function wallpapers() {
    return stockWallpapers().concat(Array.from(packs.values()).flatMap(function (pack) {
      var wall = pack.desktop.wallpaper;
      if (!wall || typeof wall !== 'object') return [];
      var entry = { id: wallId(pack), name: wall.name || pack.name, src: wall.image, video: wall.video,
        position: wall.position, mobilePosition: wall.mobilePosition };
      return wall.video ? [entry, Object.assign({}, entry, { id: entry.id + ':still', name: entry.name + '（静态）', video: undefined })] : [entry];
    }));
  }
  function getWallpaper(id) { return wallpapers().find(function (wall) { return wall.id === id; }); }
  function theme(id) { return packs.get(id) || packs.get(DEFAULT); }
  function appearance(id, mode) {
    var pack = theme(id);
    var desktop = Object.assign({}, BASE.desktop, pack.desktop);
    return {
      pack: pack, wall: typeof desktop.wallpaper === 'string' ? desktop.wallpaper : wallId(pack),
      align: desktop.align, signature: desktop.signature || (typeof desktop.wallpaper === 'string' ? 'paper' : 'hidden'),
      tokens: pack.variants[mode], desktopIcons: desktop.icons || {}, typography: pack.typography,
      surfaces: Object.assign({}, BASE.surfaces, pack.surfaces), lock: Object.assign({}, BASE.lock, pack.lock),
      boot: Object.assign({}, BASE.boot, pack.boot), motion: Object.assign({}, BASE.motion, pack.motion)
    };
  }
  function cssImage(url) { return url ? 'url(' + JSON.stringify(new URL(url, window.location.href).href) + ')' : 'none'; }
  function cssPosition(value) { return (value === undefined ? 50 : value) + '% center'; }
  function fontGroup(definitions) {
    var key = JSON.stringify(definitions);
    if (fontGroups.has(key)) return fontGroups.get(key);
    var group = { key: key, family: 'Aiden-Theme-Face-' + nextFontId++, faces: [], users: new Set() };
    definitions.forEach(function (def) {
      var settings = { weight: Array.isArray(def.weight) ? def.weight.join(' ') : String(def.weight), style: def.style, display: 'swap' };
      if (def.unicodeRange) settings.unicodeRange = def.unicodeRange;
      try {
        var fontFace = new FontFace(group.family, cssImage(def.src), settings);
        document.fonts.add(fontFace);
        group.faces.push(fontFace);
      } catch (_) { /* preserve the fallback stack if a browser rejects a face */ }
    });
    fontGroups.set(key, group);
    return group;
  }
  function releaseFonts(element, previous, current) {
    previous.forEach(function (group) {
      if (current.has(group)) return;
      group.users.delete(element);
      if (!group.users.size) {
        group.faces.forEach(function (face) { document.fonts.delete(face); });
        fontGroups.delete(group.key);
      }
    });
  }
  function paintFonts(element, typography, set) {
    var used = new Set();
    var fallbacks = { ui: 'sans', display: 'serif', mono: 'mono' };
    Object.entries(typography).forEach(function (entry) {
      var role = entry[0], setting = entry[1];
      var descriptor = typeof setting === 'string' ? { preset: setting } : setting;
      var parts = [];
      if (descriptor.faces && window.FontFace && document.fonts) {
        var group = fontGroup(descriptor.faces);
        if (group.faces.length) parts.push(JSON.stringify(group.family));
        group.users.add(element);
        used.add(group);
      }
      if (descriptor.families) descriptor.families.forEach(function (name) { parts.push(JSON.stringify(name)); });
      parts.push('var(--theme-font-' + (descriptor.preset || fallbacks[role]) + ')');
      set('--font-' + role, parts.join(', '));
    });
    return used;
  }
  function release(element) {
    var state = ownedStyles.get(element);
    if (!state) return;
    state.keys.forEach(function (key) { element.style.removeProperty(key); });
    releaseFonts(element, state.fonts, new Set());
    ownedStyles.delete(element);
  }
  function styleDesktop(element, view) {
    element.dataset.themeIcons = view.desktopIcons.style || view.surfaces.icons;
    element.dataset.themeDesktopShape = view.desktopIcons.shape || 'none';
    element.dataset.themeDesktopLabels = view.desktopIcons.labels || 'pill';
  }
  function paint(element, view, mode, reduced) {
    var style = element.style;
    var previous = ownedStyles.get(element);
    if (previous) previous.keys.forEach(function (key) { style.removeProperty(key); });
    var keys = new Set(), iconKeys = new Set();
    function set(key, value) { style.setProperty(key, value); keys.add(key); }
    element.dataset.theme = mode;
    element.dataset.themePack = view.pack.id;
    element.dataset.themeMaterial = view.surfaces.material;
    element.dataset.themeIcons = view.surfaces.icons;
    element.dataset.themeFont = view.surfaces.font;
    element.dataset.themeClock = view.lock.clock;
    element.dataset.themeWindows = view.motion.windows;
    Object.entries(view.tokens).forEach(function (entry) {
      var key = entry[0];
      var time = key === 'dur' || key.startsWith('dur-');
      if (key === 'theme-color' || (time && reduced)) return;
      set('--' + key, entry[1] + (time ? 'ms' : typeof entry[1] === 'number' ? 'px' : ''));
    });
    set('--theme-lock-ink', view.lock.ink);
    set('--theme-lock-shade', view.lock.shade);
    set('--theme-lock-position', cssPosition(view.lock.position));
    set('--theme-lock-mobile', cssPosition(view.lock.mobilePosition ?? view.lock.position));
    set('--desktop-icon-size', (view.desktopIcons.size || 44) + 'px');
    var rootState = ownedStyles.get(document.documentElement);
    if (element.hasAttribute('data-theme-preview') && rootState) rootState.iconKeys.forEach(function (key) { set(key, 'initial'); });
    [[view.surfaces.appIcons, 'app'], [view.desktopIcons.assets, 'desktop'], [view.surfaces.glyphIcons, 'glyph']].forEach(function (pair) {
      Object.entries(pair[0] || {}).forEach(function (entry) {
        var id = entry[0], value = entry[1];
        var url = typeof value === 'string' ? value : value[mode] || value[mode === 'dark' ? 'light' : 'dark'];
        var prefix = '--theme-' + pair[1];
        var assetKey = prefix + '-icon-' + id, defaultKey = prefix + '-default-' + id;
        set(assetKey, cssImage(url));
        set(defaultKey, '0');
        iconKeys.add(assetKey);
        iconKeys.add(defaultKey);
      });
    });
    var fonts = paintFonts(element, view.typography, set);
    if (previous) releaseFonts(element, previous.fonts, fonts);
    ownedStyles.set(element, { keys: keys, iconKeys: iconKeys, fonts: fonts });
  }
  function initialize(store) {
    if (storage) return;
    storage = store;
    (window.AIDEN_THEME_PACKS || []).forEach(function (value) {
      var pack = validate(value);
      packs.set(pack.id, pack);
      builtin.add(pack.id);
    });
    var saved = storage.get(STORAGE, []);
    if (Array.isArray(saved)) saved.slice(0, 40).forEach(function (value) {
      try { var pack = validate(value); if (!packs.has(pack.id)) packs.set(pack.id, pack); } catch (_) { /* an invalid pack does not prevent startup */ }
    });
  }
  function persist() {
    var ok = storage.set(STORAGE, Array.from(packs.values()).filter(function (pack) { return !builtin.has(pack.id); }));
    window.Win.refreshPrefs();
    window.Win.bus.emit('theme:library');
    return ok;
  }
  function install(value, replace) {
    var pack = validate(value);
    if (builtin.has(pack.id) || (packs.has(pack.id) && !replace)) throw new Error('已有同 ID 的主题。请更换主题 ID。');
    if (!packs.has(pack.id) && packs.size - builtin.size >= 40) throw new Error('本地最多保存 40 套主题。');
    packs.set(pack.id, pack);
    return { pack: pack, persisted: persist() };
  }
  function remove(id) {
    if (builtin.has(id) || !packs.delete(id)) return false;
    return persist();
  }
  function serialize(id) {
    var pack = theme(id);
    var exported = JSON.stringify(pack, function (_key, value) {
      return typeof value === 'string' ? value.replace(/^\/assets\/releases\/[a-f0-9]{24}\//, 'assets/') : value;
    }, 2);
    return exported + '\n';
  }

  window.ThemeEngine = Object.freeze({ defaultId: DEFAULT, maxSize: MAX_SIZE, initialize: initialize, validate: validate,
    list: function () { return Array.from(packs.values()); }, has: function (id) { return packs.has(id); },
    isBundled: function (id) { return builtin.has(id); }, get: theme, appearance: appearance, paint: paint, release: release, styleDesktop: styleDesktop,
    fontPresets: Object.freeze(FONT_PRESETS), colorTokens: Object.freeze(COLORS),
    wallpapers: wallpapers, getWallpaper: getWallpaper, cssImage: cssImage, cssPosition: cssPosition,
    install: install, remove: remove, serialize: serialize });
})();
