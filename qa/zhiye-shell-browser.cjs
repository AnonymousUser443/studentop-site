'use strict';
// One isolated browser, synthetic login, no public destinations or real verifier.
const assert = require('node:assert/strict');
const path = require('node:path');
const { newSession, until, sleep } = require('./lib.js');
const { startFixture } = require('./revision-20261028/fixture.cjs');

async function run() {
  const fixture = await startFixture();
  let browser;
  try {
    browser = await newSession({ size: '1440x900' });
    const { call, click, evaluate, screenshot } = browser;
    const wait = (condition) => until(() => evaluate(condition), 10000, condition);
    const check = async expression => assert.equal(await evaluate(expression), true, expression);
    const shot = async name => {
      if (!process.env.AIDEN_SHELL_QA_OUT) return;
      await sleep(450);
      await screenshot(path.join(process.env.AIDEN_SHELL_QA_OUT, name + '.png'));
    };
    const resize = async (width, height) => {
      await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width <= 430 });
      await sleep(120);
    };
    await browser.navigate(fixture.origin + '/');
    await wait('!!window.DesktopGate && ["boot", "clock"].includes(lockScreen.dataset.gateView)');
    await evaluate('if (lockScreen.dataset.gateView === "boot") gateSkip.click(); true');
    await wait('lockScreen.dataset.gatePhase === "clock" && lockScreen.dataset.gateStatus === "ready"');
    await check('desktop.inert && Win.isLocked()');
    await shot('lock');
    await click('#gateLogin');
    await wait('document.activeElement === gateAnswer');
    await shot('login');
    await call('Input.insertText', { text: fixture.answer });
    await click('#gateSubmit');
    await wait('!Win.isLocked() && !desktop.inert');
    await shot('desktop');
    await check('desktopIcons.childElementCount === SITE.desktop.length && !document.querySelector("#desktopShelf")');
    await check('desktopIcons.children[0].offsetLeft === desktopIcons.children[1].offsetLeft && desktopIcons.children[0].offsetTop < desktopIcons.children[1].offsetTop && desktopIcons.lastElementChild.offsetLeft > desktopIcons.firstElementChild.offsetLeft');
    await evaluate('Win.setPref("themePack", "aiden-standard"); true');
    await check('Win.prefs.wall === "bloom" && getComputedStyle(desktopIcons.querySelector("[data-app=thispc] svg")).backgroundImage.includes("/img/system/thispc.svg")');
    await shot('standard');
    await evaluate('Win.setPref("themePack", "zhiye-bit"); true');
    await check('getComputedStyle(desktopIcons.querySelector("[data-app=thispc] svg")).backgroundImage === "none" && getComputedStyle(desktopIcons.querySelector("[data-app=thispc] .theme-icon-base")).opacity === "1"');
    await click('#trayClock');
    await check('trayClock.getAttribute("aria-expanded") === "true"');
    await click('#trayClock');
    await check('!document.querySelector("[data-flyout=calendar]")');
    await click('#sceneryToggle');
    await check('desktopIcons.hidden && !desktopIcons.getClientRects().length');
    await shot('scenery');
    await evaluate('Win.setPref("themePack", "jade-paper")');
    await check('!desktopIcons.hidden && !sceneryToggle.getClientRects().length && desktopIcons.childElementCount === SITE.desktop.length');
    await evaluate('Win.setPref("themePack", "zhiye-bit")');
    await click('#startBtn');
    await wait('document.activeElement === startSearchInput');
    await check('document.querySelector(".start-grid").childElementCount === SITE.startGroups.daily.length');
    await shot('start');
    await click('[data-start-group=works]');
    await check('document.querySelector(".start-grid").childElementCount === SITE.startGroups.works.length && !!document.querySelector(".start-grid [data-app-target=voxel-campus]")');
    await shot('works');
    await click('.start-layout');
    await check('!!document.querySelector(".start-grid.is-list") && Win.store.get("startList") === true');
    await shot('list');
    await click('.start-layout');
    await click('[data-start-all]');
    await check('document.querySelectorAll(".start-menu-body [data-app-target]").length === Win.appList().length');
    await click('[data-start-back]');
    await check('document.activeElement === startSearchInput && document.querySelector("[data-start-group=works]").getAttribute("aria-pressed") === "true"');
    await call('Input.insertText', { text: '记事本' });
    await check('!!document.querySelector(".start-menu-body [data-app-target=notepad]")');
    await click('[data-start-back]');
    await click('[data-start-group=daily]');
    await click('#startBtn');
    await click('#desktopIcons [data-app=projects]', 2);
    await wait('!!document.querySelector(".projects-app")');
    await sleep(300);
    await shot('projects');
    await click('.project-filter-toggle');
    await click('#projectFilters [data-filter=Python]');
    await check('projectFilters.hidden && projectGrid.childElementCount === SITE.projects.filter(p => p.tags.includes("Python")).length');
    await click('.project-search input');
    await call('Input.insertText', { text: 'NO_MATCH' });
    await check('!!projectGrid.querySelector(".empty-state") && document.querySelector(".project-toolbar .toolbar-meta").textContent.startsWith("0 ")');
    await evaluate('WM.closeAll(); true');
    await sleep(250);
    await click('#startBtn');
    await check('document.querySelector(".start-recommend").textContent.includes("项目作品") && document.querySelector(".start-recommend").textContent.includes("重新打开")');
    await click('#startBtn');
    await click('#desktop');
    await evaluate('Win.setPref("themeMode", "dark"); Win.setPref("align", "center"); true');
    await shot('dark');
    for (const [width, height] of [[1920,1080],[1366,768],[1024,768],[901,680],[844,390],[390,844],[375,667],[320,568]]) {
      await resize(width, height);
      await check('tbCenter.getBoundingClientRect().right <= tbRight.getBoundingClientRect().left + 1');
      await check('desktopIcons.scrollWidth <= desktopIcons.clientWidth + 1 && desktopIcons.clientHeight >= 100');
      if (width > 700 && height > 580) await check('desktopIcons.scrollHeight <= desktopIcons.clientHeight + 1');
      await check('desktopIcons.getBoundingClientRect().bottom < taskbar.getBoundingClientRect().top');
      await check('document.elementFromPoint(...((r) => [r.x + r.width/2, r.y + r.height/2])(sceneryToggle.getBoundingClientRect())).closest("#sceneryToggle") !== null');
    }
    await evaluate('Win.setPref("themeMode", "light"); true');
    await call('Emulation.setTouchEmulationEnabled', { enabled: true });
    await resize(390, 844);
    await shot('mobile');
    const point = await evaluate(`((r) => ({ x: r.x+r.width/2, y:r.y+r.height/2 }))(desktopIcons.querySelector('[data-app=about]').getBoundingClientRect())`);
    await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await wait('WM.isRunning("about")');
    await shot('mobile-about');
    assert.deepEqual(browser.errors.filter(e => /^(EXCEPTION|CONSOLE)|HTTP [45]\d\d:.*\/assets\//.test(e)), []);
    console.log('PASS desktop views, active pack, calendar, Start, project filters, responsive layout and touch launch');
  } finally {
    if (browser) await browser.close();
    await fixture.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
