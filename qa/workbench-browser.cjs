'use strict';
// Headless Edge on an isolated authenticated fixture. No visitor files or production verifier.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const {newSession,until,sleep} = require('./lib.js');
const {startFixture,login} = require('./revision-20261028/fixture.cjs');
async function run() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'aiden-bench-'));
  const siteRoot = process.argv[2];
  const versionId = siteRoot && JSON.parse(fs.readFileSync(path.resolve(siteRoot,'version.json'),'utf8')).id;
  const fixture = await startFixture({siteRoot,versionId});
  let s;
  try {
    s = await newSession({size:'1440x900'});
    const {evaluate:ev, click, call} = s;
    const wait = query => until(() => ev(query),9000,query);
    const check = async query => assert.equal(await ev(query),true,query);
    const type = text => call('Input.insertText',{text});
    async function key(key,code) {
      for (const type of ['keyDown','keyUp']) await call('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:code,text:type==='keyDown' && code===13?'\r':''});
    }
    async function shot(id) {
      if (!process.env.AIDEN_BENCH_OUT) return;
      await sleep(380); await s.screenshot(path.resolve(process.env.AIDEN_BENCH_OUT,id+'.png'));
    }
    async function upload(selector,file) {
      const root = (await call('DOM.getDocument')).root.nodeId;
      const {nodeId} = await call('DOM.querySelector',{nodeId:root,selector});
      await call('DOM.setFileInputFiles',{nodeId,files:[file]});
    }
    async function launch(id) {
      await ev(`WM.closeAll(); true`); await sleep(280);
      await ev(`WM.launch('${id}');true`); await sleep(350);
      await check(`WM.isActiveApp('${id}') && !!WM.activeWin().bodyEl.firstElementChild`);
    }
    async function stroke(points) {
      const r = await ev('pdfInk.getBoundingClientRect().toJSON()');
      const send = (type,[x,y]) => call('Input.dispatchMouseEvent',{type,x:r.x+x*r.width,y:r.y+y*r.height,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});
      await send('mousePressed',points[0]);
      for (const p of points.slice(1)) await send('mouseMoved',p);
      await send('mouseReleased',points.at(-1));
    }
    const ready = () => wait('!pdfPaper.hidden && document.querySelector(".pdf-select span") && document.querySelector(".pdf-app").getAttribute("aria-busy")==="false"');
    const result = async suffix => {
      const file = await until(() => fs.readdirSync(dir).find(f => f.endsWith(suffix)),8000,'download '+suffix);
      return path.join(dir,file);
    };
    await call('Browser.setDownloadBehavior',{behavior:'allow', downloadPath:dir});
    await login(s,fixture);
    await check('!performance.getEntriesByType("resource").some(e => e.name.includes("/pdf-engine/"))');
    await launch('notepad'); await shot('notes');
    await check(`getComputedStyle(npEditor.closest('.np-sheet'),'::before').backgroundImage.includes('/zhiye/peek.webp') &&
      getComputedStyle(npEditor.closest('.np-sheet'),'::before').pointerEvents === 'none'`);
    await ev('Win.setPref("themePack","aiden-standard");true');
    await check(`getComputedStyle(npEditor.closest('.np-sheet'),'::before').content === 'none'`);
    await ev('Win.setPref("themePack","zhiye-bit");true');
    await ev('Win.store.set("notepad.document",{name:"旧便笺.txt",text:"legacy"})');
    await launch('notepad'); await check('npEditor.value==="legacy"');
    await click('#npNew'); await type('秋日手记'); await click('#npEditor'); await type('北湖北湖');
    await check('WM.activeWin().isDirty()'); await click('#npSearch');await type('北湖');
    await click('#npFind input:last-of-type');await type('银杏'); await click('#npReplace');
    await check('npEditor.value==="银杏银杏"'); await click('#npSave');
    await check('Win.savedNotes().length===2 && Win.savedNotes()[1].text==="legacy" && !WM.activeWin().isDirty()');
    await click('#npDownload'); assert.equal(fs.readFileSync(await result('秋日手记.txt'),'utf8'),'银杏银杏');
    const txt = path.join(dir,'import.txt'); fs.writeFileSync(txt,'<iframe src=bad></iframe>');
    await upload('#npFile',txt); await wait('npEditor.value.includes("iframe")'); await click('#npSave');
    await check('!npList.querySelector("iframe") && Win.savedNotes().length===3');
    await launch('thispc');await click('[data-file-name="秋日手记.txt"]');await wait('npEditor.value==="银杏银杏"');
    await launch('terminal'); await shot('terminal');
    await type('cat to'); await key('Tab',9); await check('termInput.value.trim()==="cat todo.txt"');
    await key('Enter',13); await wait('termOut.innerText.includes("早点睡")');
    await type('draft'); await click('.term-newtab'); await check('termInput.value==="" && !termOut.innerText.includes("早点睡")');
    await type('echo <img src=bad>');await key('Enter',13);await check('!termOut.querySelector("img")');
    await click('.term-tab:first-child button'); await check('termInput.value==="draft"');
    await key('ArrowUp',38); await key('ArrowDown',40); await check('termInput.value==="draft"');
    await key('Escape',27); await type('open pdf'); await key('Enter',13); await wait('WM.isActiveApp("pdf")');
    await launch('pdf');await shot('pdf-home');await click('#pdfDemo');await ready();
    await wait('pdfPages.textContent==="/ 2" && document.querySelector(".pdf-select").textContent.includes("North Lake")');
    await shot('pdf'); await click('#pdfHighlight'); await stroke([[.04,.80],[.38,.85]]);
    await check('WM.activeWin().isDirty()'); await click('#pdfUndo'); await check('!WM.activeWin().isDirty()');await click('#pdfRedo');
    await click('#pdfText');await stroke([[.58,.79]]);await type('秋日北湖 · 校园手记');
    await check('!pdfType.hidden && WM.activeWin().isDirty()'); await click('#pdfConfirm');
    await click('#pdfNext'); await ready(); await check('pdfPage.value==="2"'); await click('#pdfPen');
    await stroke([[.05,.85],[.13,.86],[.24,.85],[.44,.86]]);await click('#pdfPrev'); await ready();
    await click('#pdfPlus'); await ready();await click('#pdfZoom');await ready();await shot('annotated');
    await click('#pdfExport');await click('#pdfSave'); const copy = await result('-副本.pdf');
    assert.ok(fs.statSync(copy).size>20000); await check('!WM.activeWin().isDirty()');
    await upload('#pdfFile',copy);await wait('WM.activeWin().title.includes("副本")');await ready();
    await wait('pdfPages.textContent==="/ 2" && document.querySelector(".pdf-select").textContent.includes("North Lake")');
    const pixel = (x,y) => ev(`Array.from(pdfPageImage.getContext('2d').getImageData(pdfPageImage.width*${x},pdfPageImage.height*${y},1,1).data)`);
    const mark = await pixel(.32,.82); assert.ok(mark[2] < 200,JSON.stringify(mark));
    await shot('reopened');
    await click('#pdfExport'); await click('#pdfOptions [data-scope=range]'); await type('1-2');
    await check('!pdfSave.disabled && pdfCount.textContent.includes("2 页")'); await click('#pdfCancelExport');
    await click('#pdfNext'); await ready(); await wait('document.querySelector(".pdf-select").textContent.includes("Wenbo")');
    await check(`((c)=>{const a=c.getContext('2d').getImageData(0,Math.floor(c.height*.84),Math.floor(c.width*.4),Math.ceil(c.height*.03)).data;return a.some((r,i)=>i%4===0 && r>145 && a[i+1]<130 && a[i+2]<120)})(pdfPageImage)`);
    await click('#pdfRotate'); await ready(); await check('pdfPaper.clientHeight > pdfPaper.clientWidth');
    await click('#pdfUndo'); await ready(); await check('pdfPaper.clientHeight < pdfPaper.clientWidth && !WM.activeWin().isDirty()');
    await click('#pdfRedo'); await ready();
    await click('#pdfHighlight'); await stroke([[.42,.34],[.56,.42]]);
    await click('#pdfExport'); await click('#pdfOptions [data-scope=range]'); await type('1-3');
    await check('pdfSave.disabled'); await ev('pdfRange.select();true'); await type('2, 2'); await check('pdfSave.disabled');
    await ev('pdfRange.select();true'); await type('2'); await check('!pdfSave.disabled'); await shot('range');
    await click('#pdfSave'); const selected = await result('选页.pdf');
    await wait('!document.querySelector(".pdf-desk").inert'); await check('WM.activeWin().isDirty()');
    await click('#pdfExport'); await click('#pdfSave');
    await wait('!WM.activeWin().isDirty()');
    await upload('#pdfFile',selected); await wait('WM.activeWin().title.includes("选页")'); await ready();
    await check('pdfPages.innerText==="/ 1" && pdfPaper.clientHeight>pdfPaper.clientWidth');
    assert.ok((await pixel(.48,.38))[2]<200);
    await wait('document.querySelector(".pdf-select").textContent.includes("Wenbo")');
    await upload('#pdfFile',txt);await wait('pdfInfo.classList.contains("is-error")');await check('pdfPage.value==="1" && !pdfPaper.hidden');
    // Rotated PDF with a nonzero CropBox: verify the actual exported page, not just the overlay.
    const rotated = await ev(`(async()=>{const doc=await PDFLib.PDFDocument.create();const p=doc.addPage([610,800]);p.setCropBox(30,55,490,690);p.setRotation(PDFLib.degrees(90));p.drawText('Rotation',{x:200,y:280});return doc.saveAsBase64()})()`);
    const source = path.join(dir,'rotated.pdf');fs.writeFileSync(source,Buffer.from(rotated,'base64'));
    await upload('#pdfFile',source);await wait('WM.activeWin().title.includes("rotated.pdf")');await ready();
    await click('#pdfHighlight');await stroke([[.1,.2],[.4,.3]]);await click('#pdfExport');await click('#pdfSave');
    await upload('#pdfFile',await result('rotated-副本.pdf'));await wait('WM.activeWin().title.includes("rotated-副本")');await ready();
    assert.ok((await pixel(.25,.25))[2]<200);assert.ok((await pixel(.25,.6))[2]>240);
    await ev('Win.store.set("notepad.document",null);Win.setPref("themeMode","dark");true');
    await launch('notepad');await shot('notes-dark');await click('#npJournal');await click('#npSave');
    await click('#npChecklist');await click('#npSave');
    await check('Win.savedNotes().length===2 && npEditor.value.includes("□")');
    await ev('Win.store.set("notepad.document",null);Win.setPref("themeMode","light");true');
    for(const [width,height] of [[390,844],[320,568]]) {
      await call('Emulation.setDeviceMetricsOverride',{width,height,mobile:true,deviceScaleFactor:1});
      for(const id of ['notepad','terminal','pdf']) {
        await launch(id);
        if (id==='pdf') { await shot(id+'-home-'+width);await click('#pdfDemo');await ready(); }
        await shot(id+'-'+width);
        await check(`[...document.querySelectorAll('.wb,.wb-bar,.term-tabs,.np-main')].every(n=>n.scrollWidth<=n.clientWidth+1)`);
      }
    }
    assert.deepEqual(s.errors.filter(x=>/^(EXCEPTION|CONSOLE|PUBLIC REQUEST)|HTTP [45]\d\d:.*\/assets\//.test(x)),[]);
    console.log('PASS notes, legacy import, real downloads, terminal sessions, PDF marks, rotated crop, page ranges, re-open, mobile');
  } catch (e) {
    if(s) console.error(s.errors.slice(-4), await s.evaluate(`({app:WM.activeWin()?.appId,info:document.querySelector('#pdfInfo')?.textContent,layer:document.querySelector('.pdf-select')?.textContent.slice(0,100), widths:[...document.querySelectorAll('.wb,.wb-bar,.term-tabs,.np-main')].map(n=>[n.className,n.clientWidth,n.scrollWidth])})`));
    throw e;
  } finally { if(s) await s.close(); await fixture.close(); fs.rmSync(dir,{recursive:true,force:true}); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
