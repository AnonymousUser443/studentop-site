'use strict';
// Loopback only. The fixture creates a temporary verifier from a synthetic answer.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { newSession, until, sleep } = require('./lib.js');
const { startFixture } = require('./revision-20261028/fixture.cjs');

const candidate = {
  schemaVersion: 1, id: 'qa-video', name: 'QA theme',
  desktop: { wallpaper: { image: 'assets/img/wall-chenyu.webp', video: 'assets/media/chenyu-live-720.mp4' },
    icons: { style: 'color', shape: 'circle', size: 56, labels: 'hidden', assets: {
      thispc: { light: 'assets/img/thumb-sakura.jpg', dark: 'assets/img/thumb-aurora.jpg' }
    } } },
  surfaces: { material: 'solid', icons: 'mono', appIcons: { settings: 'assets/img/thumb-chenyu.webp', thispc: 'assets/img/thumb-dusk.jpg' },
    glyphIcons: { search: 'assets/img/thumb-bloom.jpg' } },
  typography: { ui: { faces: [{ src: 'assets/fonts/noto-sans-sc.woff2', weight: [400, 700] }] }, display: 'serif', mono: { families: ['Consolas'], preset: 'mono' } },
  boot: { player: 'still', caption: 'QA launch' },
  variants: { light: { accent: '#117744' }, dark: { accent: '#88ccaa', 'accent-hover': '#98ddbb', 'desktop-icon-bg': '#1c3344', 'focus-ring': '#f5ab77' } }
};

async function run() {
  const siteRoot = process.env.AIDEN_THEME_QA_SITE;
  const versionId = siteRoot && JSON.parse(fs.readFileSync(path.join(siteRoot, 'version.json'), 'utf8')).id;
  const fixture = await startFixture({ siteRoot, versionId });
  let browser;
  try {
    browser = await newSession();
    const wait = (condition, label, timeout = 12000) => until(() => browser.evaluate(condition), timeout, label);
    const click = (selector, count) => browser.click(selector, count);
    const screenshot = name => process.env.AIDEN_THEME_QA_OUT && browser.screenshot(path.join(process.env.AIDEN_THEME_QA_OUT, name + '.png'));
    await browser.navigate(fixture.origin + '/');
    await wait('Win.prefs.themePack === "zhiye-bit" && gateBoot.dataset.bootPlayer === "zhiye-sticker"', 'new browser uses the Zhiye desktop and startup');
    assert.deepEqual(await browser.evaluate(`(() => {
      const icons = ThemeEngine.get('zhiye-bit').surfaces.appIcons;
      const appIds = Object.keys(Win.apps);
      return [ThemeEngine.defaultId, appIds.length >= 23, appIds.every(id => !!icons[id]),
        new Set(appIds.map(id => icons[id])).size === appIds.length, themeFavicon.href.endsWith('/theme-manager.webp')];
    })()`), ['zhiye-bit', true, true, true, true]);
    assert.equal(await browser.evaluate(`Promise.all(Object.values(ThemeEngine.get('zhiye-bit').surfaces.appIcons)
      .map(src => { const image = new Image(); image.src = src; return image.decode(); })).then(() => true)`), true, 'all themed icon assets decode');
    const seenKey = 'aiden.desktop.bootSeen.v2.zhiye-bit.1';
    await browser.evaluate(`
      localStorage.removeItem(${JSON.stringify(seenKey)});
      localStorage.setItem('aiden.desktop.bootSeen.v2.zhiye-bit', '1');
      localStorage.setItem('win11home.v1.prefs', JSON.stringify({themePack:'jade-paper', themeMode:'dark'}));
      true;
    `);
    await browser.navigate(fixture.origin + '/');
    assert.deepEqual(await browser.evaluate(`(() => {
      const saved = JSON.parse(localStorage.getItem('win11home.v1.prefs'));
      return [Win.prefs.themePack, Win.prefs.themeMode, saved.defaultTheme];
    })()`), ['zhiye-bit', 'dark', 'zhiye-bit'], 'old default migrates once and retains the selected color scheme');
    await wait('gateBoot.querySelector(".zhiye-intro")?.dataset.animate === "true"', 'the revised intro plays for visitors who saw the previous one');
    assert.equal(await browser.evaluate(`localStorage.getItem(${JSON.stringify(seenKey)})`), '1', 'the revised intro has a separate first-play flag');
    await browser.evaluate(`localStorage.removeItem(${JSON.stringify(seenKey)}); true`);
    await browser.navigate(fixture.origin + '/?open=theme-manager&themePack=jade-paper&theme=light');
    await wait('gateBoot.dataset.bootPlayer === "jade" && !gateSkip.closest("[hidden]")', 'default startup player');
    await click('#gateSkip');
    await wait('lockScreen.dataset.gateStatus === "ready"', 'locked ready');
    assert.equal(await browser.evaluate('desktop.inert && Win.isLocked()'), true, 'skip leaves authorization gate in place');
    await click('#gateLogin');
    await click('#gateAnswer');
    await browser.call('Input.insertText', { text: fixture.answer });
    await click('#gateSubmit');
    await wait('!Win.isLocked() && !!document.querySelector(".theme-manager")', 'native application opens after authorization');
    assert.equal(await browser.evaluate(`(() => {
      ThemeBoot.register('qa-custom', () => ({ duration: 0, stop() {} }), options => {
        if (!Number.isInteger(options.speed)) throw Error('invalid speed');
        return { speed: Math.min(3, options.speed) };
      });
      const pack = { schemaVersion: 1, id: 'qa-custom-pack', name: 'Custom player' };
      const valid = ThemeEngine.validate({ ...pack, boot: { player: 'qa-custom', options: { speed: 5 } } });
      if (valid.boot.options.speed !== 3) return false;
      try {
        ThemeEngine.validate({ ...pack, boot: { player: 'qa-custom', options: { speed: 'fast' } } });
        return false;
      } catch (error) { return error.message.includes('boot.options'); }
    })()`), true, 'custom startup player can validate package options');
    await sleep(320);
    await click('[data-pack="zhiye-bit"]');
    await wait('[...document.querySelectorAll(".theme-tile img")].every(img => img.naturalWidth > 0)', 'theme covers load');
    await screenshot('theme-library');
    await click('[data-scene="lock"]');
    assert.equal(await browser.evaluate('!!document.querySelector(".theme-demo-lock") && document.documentElement.dataset.themePack === "jade-paper"'), true);
    await click('[data-scene="boot"]');
    assert.deepEqual(await browser.evaluate(`(async () => {
      const surface = document.createElement('div');
      const player = ThemeBoot.mount(surface, ThemeEngine.get('zhiye-bit').boot, true);
      const face = surface.querySelector('.zhiye-face');
      try {
        await Promise.all([...face.querySelectorAll('img')].map(part => part.decode()));
        return [1040, 1950, 2490, 4400].map(time => {
          player.seek(time);
          return [face.dataset.eyes, face.dataset.mouth];
        });
      } finally { player.stop(); }
    })()`), [['closed', 'rest'], ['open', 'greeting'], ['closed', 'greeting'], ['open', 'rest']], 'the generated raster expressions decode and follow the startup timeline');
    await click('[data-action="replay"]');
    await wait(`(() => {
      const intro = document.querySelector('.theme-preview .zhiye-intro');
      return intro?.dataset.animate === 'true' && intro.dataset.pose === 'wave' &&
        parseFloat(intro.style.getPropertyValue('--zhiye-arm-angle')) < 22;
    })()`, 'startup preview reaches an articulated wave');
    await screenshot('zhiye-startup-preview');
    await browser.call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await wait(`(() => {
      const intro = document.querySelector('.theme-preview .zhiye-intro');
      return intro?.dataset.animate === 'false' && intro.dataset.pose === 'rest' &&
        !!intro.querySelector('.zhiye-rig[data-ready="true"]');
    })()`, 'reduced motion shows a static assembled character');
    await browser.call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    await click('[data-action="apply"]');
    assert.deepEqual(await browser.evaluate(`(() => {
      const root = document.documentElement;
      return [root.dataset.themePack, root.dataset.themeMaterial, root.dataset.themeIcons, taskbar.dataset.align,
        getComputedStyle(root).getPropertyValue('--radius-window').trim(), wallpaper.style.backgroundImage.includes('desktop.webp')];
    })()`), ['zhiye-bit', 'glass', 'color', 'left', '18px', true]);
    assert.equal(await browser.evaluate(`(() => {
      const style = selector => getComputedStyle(document.querySelector(selector)).backgroundImage;
      return style('#desktopIcons [data-app="theme-manager"] svg').includes('/theme-manager.webp') &&
        style('.window[data-app="theme-manager"] .tb-icon svg').includes('/theme-manager.webp') &&
        style('[data-taskbar-app="thispc"] svg').includes('/thispc.webp');
    })()`), true, 'redrawn app icons render in desktop, taskbar and window chrome');
    await screenshot('zhiye-themed-desktop');
    await click('[data-page-tab="personalize"]');
    await browser.evaluate(`(() => {
      const select = document.querySelector('[data-pref="themeMode"]');
      select.value = 'dark';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    assert.equal(await browser.evaluate('Win.prefs.accent'), '#a7c5b1');
    await screenshot('zhiye-personalize');

    await browser.navigate(fixture.origin + '/?open=theme-manager');
    await wait('gateBoot.dataset.bootPlayer === "zhiye-sticker" && lockScreen.dataset.gateView === "boot"', 'selected package starts on reload');
    assert.equal(await browser.evaluate(`desktop.inert && document.querySelectorAll('#gateBoot .zhiye-face img').length === 4`), true);
    await wait('gateBoot.querySelector(".zhiye-intro")?.dataset.pose === "wave"', 'real startup reaches the greeting');
    await sleep(400);
    await screenshot('zhiye-startup');
    await browser.evaluate('if (lockScreen.dataset.gateView === "boot") gateSkip.click(); true');
    await wait('!Win.isLocked() && !!document.querySelector(".theme-manager")', 'existing authorized session resumes');
    await sleep(280);
    await click('[data-page-tab="editor"]');
    await browser.evaluate('themePackSource.value = JSON.stringify({schemaVersion:1,id:"invalid-pack",name:"Invalid",variants:{light:{accent:"url(test)"}}}); true');
    await click('[data-action="save"]');
    assert.equal(await browser.evaluate('document.querySelector("[data-message]").dataset.error'), 'true');
    assert.equal(await browser.evaluate('ThemeEngine.has("invalid-pack")'), false);
    await browser.evaluate('themePackSource.value = ' + JSON.stringify(JSON.stringify(candidate)) + '; true');
    await browser.evaluate(`themePackSource.dispatchEvent(new Event('change', {bubbles: true})); true`);
    await click('.theme-style-editor summary');
    assert.equal(await browser.evaluate(`(() => {
      const select = document.querySelector('[data-draft="desktop.icons.shape"]');
      select.value = 'tile';
      select.dispatchEvent(new Event('change', {bubbles: true}));
      const changed = JSON.parse(themePackSource.value).desktop.icons.shape === 'tile';
      select.value = 'circle';
      select.dispatchEvent(new Event('change', {bubbles: true}));
      return changed && document.querySelector('[data-draft="typography.ui"]').value === 'custom';
    })()`), true, 'visual appearance editor updates the theme package');
    await screenshot('theme-style-editor');
    await click('.theme-style-editor summary');
    await click('[data-action="save"]');
    await wait('document.querySelector("[data-pack=qa-video]")?.getAttribute("aria-pressed") === "true"', 'valid theme saved locally');
    await click('[data-scene="desktop"]');
    await click('[data-action="replay"]');
    await wait('document.querySelector(".theme-demo-film")?.style.opacity === "1" && Win.prefs.themePack === "zhiye-bit"', 'video preview stays inside app');
    await click('[data-action="apply"]');
    await wait('document.querySelector("#liveWallpaper[src]") && WallpaperDriver.state() === "playing"', 'custom dynamic wallpaper playing', 18000);
    assert.equal(await browser.evaluate('getComputedStyle(document.querySelector(".theme-tile")).getPropertyValue("--theme-app-icon-settings").includes("thumb-chenyu.webp")'), true);
    assert.deepEqual(await browser.evaluate(`(() => {
      const icon = document.querySelector('#desktopIcons [data-app="thispc"]');
      const task = document.querySelector('[data-taskbar-app="thispc"] svg');
      const search = document.querySelector('#searchBtn svg');
      const desktopStyle = getComputedStyle(icon.querySelector('.di-icon'));
      return [getComputedStyle(icon.querySelector('svg')).backgroundImage.includes('thumb-aurora.jpg'),
        getComputedStyle(task).backgroundImage.includes('thumb-dusk.jpg'), getComputedStyle(search).backgroundImage.includes('thumb-bloom.jpg'),
        desktopStyle.width, desktopStyle.borderTopLeftRadius, desktopStyle.backgroundColor,
        getComputedStyle(icon.querySelector('.di-label')).display, getComputedStyle(document.documentElement).getPropertyValue('--accent-hover').trim()];
    })()`), [true, true, true, '56px', '50%', 'rgb(28, 51, 68)', 'none', '#98ddbb']);
    await wait(`document.fonts.ready.then(() => [...document.fonts].some(face => face.family.includes('Aiden-Theme-Face-') && face.status === 'loaded'))`, 'packaged desktop font loads');
    assert.deepEqual(await browser.evaluate(`(() => {
      const body = getComputedStyle(document.body), root = getComputedStyle(document.documentElement);
      return [body.fontFamily.includes('Aiden-Theme-Face-'), root.getPropertyValue('--font-display').includes('Jade Serif'), root.getPropertyValue('--font-mono').includes('Consolas')];
    })()`), [true, true, true]);
    await browser.evaluate(`Win.setPref('themeMode', 'light')`);
    assert.equal(await browser.evaluate(`getComputedStyle(document.querySelector('#desktopIcons [data-app="thispc"] svg')).backgroundImage.includes('thumb-sakura.jpg')`), true);
    await browser.evaluate(`Win.setPref('themeMode', 'dark')`);
    await browser.call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await wait('!liveWallpaper.hasAttribute("src") && WallpaperDriver.state() === "reduced"', 'video stops when reducing motion');
    await browser.call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
    await browser.navigate(fixture.origin + '/?open=theme-manager');
    await wait('Win.prefs.themePack === "qa-video" && gateBoot.dataset.bootPlayer === "still"', 'locally installed theme restored');
    await browser.evaluate('if (lockScreen.dataset.gateView === "boot") gateSkip.click(); true');
    await wait('!Win.isLocked() && !!document.querySelector(".theme-manager")', 'restored manager');
    await sleep(260);
    await click('[data-action="remove"]');
    assert.equal(await browser.evaluate('!ThemeEngine.has("qa-video") && Win.prefs.themePack === "zhiye-bit"'), true, 'removing active theme falls back to Zhiye');
    assert.equal(await browser.evaluate(`![...document.fonts].some(face => face.family.includes('Aiden-Theme-Face-'))`), true, 'font faces are released');
    await browser.evaluate(`(() => {
      const input = document.querySelector('[data-import]');
      const files = new DataTransfer();
      files.items.add(new File(['{"schemaVersion":1,"id":"qa-import","name":"Imported"}'], 'theme.json', {type:'application/json'}));
      input.files = files.files;
      input.dispatchEvent(new Event('change'));
      return true;
    })()`);
    await wait('ThemeEngine.has("qa-import") && !!document.querySelector("[data-pack=qa-import]")', 'theme file imported into library');

    await click('[data-pack="zhiye-bit"]');
    assert.equal(await browser.evaluate('Win.prefs.themePack === "zhiye-bit"'), true);
    await browser.call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, screenWidth: 390, screenHeight: 844 });
    await wait('innerWidth === 390', 'mobile viewport');
    await screenshot('zhiye-mobile');
    await browser.evaluate('DesktopGate.lock()');
    await wait('Win.isLocked() && lockScreen.dataset.gateView === "clock"', 'themed lock screen');
    assert.equal(await browser.evaluate('lockWall.style.backgroundImage.includes("boot.webp") && desktop.inert'), true);
    await screenshot('zhiye-mobile-lock');
    await click('#gateReplay');
    await wait('lockScreen.dataset.gateView === "boot" && gateBoot.dataset.bootPlayer === "zhiye-sticker" && gateBoot.querySelector(".zhiye-intro")?.dataset.pose === "wave"', 'replay the active theme on mobile');
    await sleep(400);
    await screenshot('zhiye-mobile-startup');
    await browser.evaluate('if (lockScreen.dataset.gateView === "boot") gateSkip.click(); true');
    await wait('Win.isLocked() && lockScreen.dataset.gateView === "clock"', 'skipping replay keeps the mobile desktop locked');
    const pageErrors = browser.errors.filter(error => /^EXCEPTION:|^CONSOLE:|HTTP [45]\d\d:.*\/(?:assets|__desktop)\//.test(error));
    assert.deepEqual(pageErrors, []);
    console.log('PASS preview, apply, authorization, reload, theme authoring, video, removal and mobile layout');
  } finally {
    if (browser) await browser.close();
    await fixture.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
