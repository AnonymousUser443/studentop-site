/* Startup presentation registry. Players receive only their visual surface. */
(function () {
  'use strict';
  var players = new Map();
  function register(id, player, parseOptions) {
    if (!/^[a-z][a-z0-9-]{1,39}$/.test(id) || players.has(id) || typeof player !== 'function' ||
        (parseOptions !== undefined && typeof parseOptions !== 'function')) throw new Error('Invalid startup player');
    players.set(id, { player: player, parseOptions: parseOptions });
  }

  function options(id, value) {
    var entry = players.get(id);
    if (!entry || !entry.parseOptions || !value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid startup options');
    var parsed = entry.parseOptions(value);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid startup options');
    return JSON.parse(JSON.stringify(parsed));
  }

  function scene(context) {
    var root = context.surface, spec = context.spec;
    var stage = document.createElement('div');
    stage.className = 'theme-boot-scene';
    stage.dataset.player = spec.player;
    stage.dataset.animate = String(!context.reduced && spec.player === 'horizon');
    stage.style.setProperty('--boot-tint', spec.tint);
    stage.style.setProperty('--boot-duration', spec.duration + 'ms');
    stage.style.setProperty('--boot-position', ThemeEngine.cssPosition(spec.position));
    stage.style.setProperty('--boot-mobile', ThemeEngine.cssPosition(spec.mobilePosition ?? spec.position));
    stage.setAttribute('aria-hidden', 'true');
    var art = document.createElement('img');
    art.className = 'theme-boot-art';
    art.alt = '';
    art.src = spec.image;
    stage.append(art);
    var film;
    if (spec.player === 'video' && !context.reduced) {
      film = document.createElement('video');
      film.className = 'theme-boot-film';
      film.muted = true;
      film.playsInline = true;
      film.src = spec.video;
      film.addEventListener('playing', function () { film.style.opacity = '1'; });
      stage.append(film);
    }
    var title = document.createElement('div');
    title.className = 'theme-boot-title';
    title.innerHTML = '<span>Aiden<b>OS</b></span><i></i><small></small>';
    title.querySelector('small').textContent = spec.caption;
    stage.append(title);
    root.prepend(stage);
    if (film) film.play().catch(function () { /* the poster already covers failures */ });
    return {
      art: art, sceneAt: 0, duration: spec.player === 'still' ? 800 : spec.duration,
      stop: function () {
        if (film) { film.pause(); film.removeAttribute('src'); film.load(); }
        stage.remove();
      }
    };
  }

  register('jade', function (context) {
    var root = context.surface;
    var classic = root.querySelector('.gate-logo-stage');
    if (!classic) return scene(context);
    var art = classic.querySelector('img');
    classic.querySelectorAll('img').forEach(function (node) {
      if (node.getAttribute('src') !== context.spec.image) node.src = context.spec.image;
    });
    root.querySelector('.gate-boot-tagline').textContent = context.spec.caption;
    root.style.setProperty('--boot-tint', context.spec.tint);
    root.style.setProperty('--boot-position', ThemeEngine.cssPosition(context.spec.position));
    root.style.setProperty('--boot-mobile', ThemeEngine.cssPosition(context.spec.mobilePosition ?? context.spec.position));
    var motion = context.jadeMotion;
    if (motion) motion.playBoot(context.reduced);
    else root.classList.add('is-boot-formed');
    return { art: art, sceneAt: Math.min(1900, context.spec.duration), duration: context.spec.duration,
      stop: function () { if (motion) motion.stopBoot(); } };
  });
  ['horizon', 'still', 'video'].forEach(function (id) { register(id, scene); });

  function mount(surface, spec, reduced, jadeMotion) {
    var host = surface.closest('.desktop-gate') || surface;
    surface.dataset.bootPlayer = spec.player;
    host.classList.remove('is-boot-formed');
    host.classList.toggle('is-boot-settled', reduced);
    var custom = !['jade', 'horizon', 'still', 'video'].includes(spec.player);
    var layer = custom ? document.createElement('div') : surface;
    if (custom) { layer.className = 'theme-boot-layer'; surface.prepend(layer); }
    var context = { surface: layer, spec: spec, reduced: reduced };
    if (spec.player === 'jade') context.jadeMotion = jadeMotion;
    var handle;
    try {
      handle = players.get(spec.player).player(context);
      if (!handle || typeof handle.stop !== 'function') throw new Error('Startup player must provide cleanup');
    }
    catch (_) {
      if (custom) layer.remove();
      surface.dataset.bootPlayer = 'still';
      handle = scene({ surface: surface, spec: Object.assign({}, spec, { player: 'still' }), reduced: true });
    }
    var done = false;
    return {
      art: handle.art, sceneAt: reduced ? 0 : Math.min(10000, Math.max(0, handle.sceneAt || 0)),
      duration: reduced ? 0 : Math.min(10000, Math.max(0, handle.duration || 0)),
      seek: typeof handle.seek === 'function' ? function (milliseconds) { if (!done) handle.seek(milliseconds); } : undefined,
      stop: function () {
        if (done) return;
        done = true;
        try { handle.stop(); } catch (_) { /* a visual cleanup cannot interrupt startup */ }
        if (custom) layer.remove();
      }
    };
  }

  window.ThemeBoot = Object.freeze({ register: register, options: options, mount: mount,
    has: function (id) { return players.has(id); } });
})();
