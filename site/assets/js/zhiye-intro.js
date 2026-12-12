/* A parameter rig for Zhiye's startup. Times are milliseconds on a 4.4 s reference clip. */
(function () {
  'use strict';

  var CLIP_MS = 4400;
  var layers = {
    head: 'assets/img/themes/zhiye/intro/head.webp',
    body: 'assets/img/themes/zhiye/intro/body.webp',
    scarf: 'assets/img/themes/zhiye/intro/scarf.webp',
    arm: 'assets/img/themes/zhiye/intro/wave-arm.webp'
  };
  var expressions = {
    'eyes-open': 'assets/img/themes/zhiye/intro/eyes-open.webp',
    'eyes-closed': 'assets/img/themes/zhiye/intro/eyes-closed.webp',
    'mouth-rest': 'assets/img/themes/zhiye/intro/mouth-rest.webp',
    'mouth-greeting': 'assets/img/themes/zhiye/intro/mouth-greeting.webp'
  };
  var ginkgo = 'assets/img/themes/zhiye/icons/start.webp';

  // Hold the resting pose before the greeting. The cuff follows the shoulder and the fabric lags behind it.
  var tracks = {
    rise: [[0, 35], [610, 0], [755, -4], [940, 0]],
    lean: [[0, -8], [700, 0], [1370, -4], [1980, -7], [3020, -2], [3900, 0]],
    headAngle: [[0, -7], [740, -3], [1200, 5], [1810, 8], [2240, 5], [2790, -4], [3430, -1], [4400, 0]],
    eye: [[0, 0.88], [710, 1], [950, 1], [1020, 0], [1060, 0], [1150, 1], [2400, 1],
      [2470, 0], [2510, 0], [2600, 1], [3630, 1], [3700, 0], [3740, 0], [3830, 0.88]],
    greeting: [1370, 2730],
    armAngle: [[0, 88], [990, 88], [1440, -6], [1700, 13], [1950, -9],
      [2230, 13], [2490, -4], [2790, 8], [3240, 66], [3650, 88]],
    scarf: [[0, -2], [780, 0], [1360, -1], [1790, 7], [2290, -4], [2720, 5], [3210, -2], [4100, 0]],
    leaf: [[0, 0], [1200, 0], [1600, 1], [2730, 1], [3340, 0]],
    title: [[0, 0.22], [520, 1]]
  };

  function sample(track, time) {
    for (var index = 1; index < track.length; index++) {
      var next = track[index];
      if (time > next[0]) continue;
      var previous = track[index - 1];
      var ratio = Math.max(0, (time - previous[0]) / (next[0] - previous[0]));
      var eased = ratio * ratio * (3 - 2 * ratio);
      return previous[1] + (next[1] - previous[1]) * eased;
    }
    return track[track.length - 1][1];
  }

  function image(className, source) {
    var art = document.createElement('img');
    art.className = className;
    art.alt = '';
    art.draggable = false;
    art.src = source;
    return art;
  }

  function mount(context) {
    var stage = document.createElement('div');
    stage.className = 'zhiye-intro';
    stage.dataset.animate = String(!context.reduced);
    stage.setAttribute('aria-hidden', 'true');
    stage.innerHTML = '<div class="zhiye-notebook">' +
      '<div class="zhiye-intro-copy"><div class="zhiye-wordmark">Aiden<b>OS</b></div><p></p></div>' +
      '<div class="zhiye-stage-page"><i class="zhiye-paper-tape"></i><div class="zhiye-rig">' +
        '<div class="zhiye-rig-head"><div class="zhiye-face"></div></div>' +
      '</div></div></div>';
    stage.querySelector('.zhiye-intro-copy p').textContent = context.spec.caption;
    var page = stage.querySelector('.zhiye-stage-page');
    var rig = page.querySelector('.zhiye-rig');
    var head = image('zhiye-head-art', layers.head);
    rig.querySelector('.zhiye-rig-head').prepend(head);
    var face = rig.querySelector('.zhiye-face');
    Object.keys(expressions).forEach(function (name) {
      var part = image('zhiye-face-part', expressions[name]);
      part.dataset.part = name;
      face.append(part);
    });
    rig.prepend(image('zhiye-rig-scarf', layers.scarf), image('zhiye-rig-body', layers.body), image('zhiye-rig-arm', layers.arm));
    var leaf = image('zhiye-intro-leaf', ginkgo);
    page.append(leaf);
    context.surface.append(stage);
    Promise.all(Array.from(rig.querySelectorAll('img'), function (part) { return part.decode(); })).then(function () {
      rig.dataset.ready = 'true';
    }, function () {
      if (stage.isConnected) {
        page.prepend(image('zhiye-intro-poster', context.spec.image));
        leaf.remove();
      }
    });

    var req = 0;
    var duration = context.spec.duration;
    var start = performance.now();
    function paint(time) {
      var style = stage.style;
      var v = function (key) { return sample(tracks[key], time).toFixed(3); };
      style.setProperty('--zhiye-rise', v('rise') + 'px');
      style.setProperty('--zhiye-lean', v('lean') + 'px');
      style.setProperty('--zhiye-head-angle', v('headAngle') + 'deg');
      var eyeOpen = sample(tracks.eye, time);
      face.dataset.eyes = eyeOpen < 0.25 ? 'closed' : 'open';
      face.dataset.mouth = time >= tracks.greeting[0] && time < tracks.greeting[1] ? 'greeting' : 'rest';
      style.setProperty('--zhiye-eye-open', Math.max(0.45, eyeOpen).toFixed(3));
      style.setProperty('--zhiye-arm-angle', v('armAngle') + 'deg');
      style.setProperty('--zhiye-scarf-angle', v('scarf') + 'deg');
      style.setProperty('--zhiye-breath', (1 + Math.sin(time / CLIP_MS * Math.PI * 2) * 0.006).toFixed(4));
      style.setProperty('--zhiye-leaf', v('leaf'));
      style.setProperty('--zhiye-title', v('title'));
      stage.dataset.pose = time < 1000 ? 'arrive' : time < 3150 ? 'wave' : 'rest';
    }
    function frame(now) {
      var time = Math.min(CLIP_MS, Math.max(0, (now - start) / duration * CLIP_MS));
      paint(time);
      req = time < CLIP_MS ? requestAnimationFrame(frame) : 0;
    }
    function stopFrame() {
      if (req) cancelAnimationFrame(req);
      req = 0;
    }
    paint(context.reduced ? CLIP_MS : 0);
    if (!context.reduced) req = requestAnimationFrame(frame);
    return {
      art: head,
      sceneAt: 0,
      duration: duration,
      seek: function (milliseconds) {
        if (!Number.isFinite(milliseconds)) return;
        stopFrame();
        paint(Math.max(0, Math.min(CLIP_MS, milliseconds / duration * CLIP_MS)));
      },
      stop: function () {
        stopFrame();
        stage.remove();
      }
    };
  }

  ThemeBoot.register('zhiye-sticker', mount);
})();
