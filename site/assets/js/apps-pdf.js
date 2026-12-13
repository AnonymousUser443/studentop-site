/* Local PDF desk. Load the reader on open and the writer only on sample/export. */
(function () {
  'use strict';
  const engine = new URL('./pdf-engine/',document.currentScript.src).href;
  const glyph = ICONS.glyph;
  const button = (id,icon,title,label='') => `<button type="button" id="pdf${id}" title="${title}" aria-label="${title}">${glyph(icon)}${label ? `<span>${label}</span>` : ''}</button>`;
  async function writer() {
    await import(engine+'writer.js');
    return window.PDFLib;
  }
  class LocalData {
    async fetch({kind,filename}) {
      const bundle = kind === 'cMapUrl' ? 'cmaps.js' : 'fonts.js';
      const assets = (await import(engine+bundle)).default;
      if (!Object.hasOwn(assets,filename)) throw Error('Missing PDF resource');
      return Uint8Array.from(atob(assets[filename]),c => c.charCodeAt(0));
    }
  }
  function png(canvas, type='image/png') {
    return new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob.arrayBuffer()) : reject(Error('canvas')),type,.92));
  }
  async function sample() {
    const {PDFDocument,rgb,StandardFonts} = await writer();
    const doc = await PDFDocument.create();
    const serif = await doc.embedFont(StandardFonts.TimesRomanItalic);
    const sans = await doc.embedFont(StandardFonts.HelveticaBold);
    const ink = rgb(.12,.27,.24), ochre = rgb(.68,.36,.17);
    for (const [i,title,src] of [[1,'North Lake','assets/img/themes/zhiye/beihu.webp'],[2,'Wenbo Center','assets/img/themes/zhiye/wenbo.webp']]) {
      const page = doc.addPage([760,480]);
      const image = new Image(); image.src = src; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = 1384; canvas.height = 564;
      const scale = Math.max(canvas.width/image.width,canvas.height/image.height);
      canvas.getContext('2d').drawImage(image,(canvas.width-image.width*scale)/2,(canvas.height-image.height*scale)/2,image.width*scale,image.height*scale);
      page.drawRectangle({x:0,y:0,width:760,height:480,color:rgb(.996,.983,.94)});
      page.drawImage(await doc.embedJpg(await png(canvas,'image/jpeg')),{x:34,y:144,width:692,height:282});
      page.drawText('A I D E N   /   C A M P U S    N O T E S',{x:34,y:445,size:11,font:sans,color:ink});
      page.drawText(`0${i}   /   02`,{x:674,y:445,size:11,font:sans,color:ochre});
      page.drawText(title,{x:34,y:76,size:55,font:serif,color:ink});
      page.drawLine({start:{x:34,y:56},end:{x:726,y:56},thickness:.65,color:ink});
      page.drawText('BEIJING INSTITUTE OF TECHNOLOGY    /    LIANGXIANG',{x:34,y:30,size:10,font:sans,color:ink});
      page.drawText('AUTUMN    2026',{x:644,y:30,size:10,font:sans,color:ochre});
    }
    return doc.save();
  }
  // All marks live in the PDF.js scale-1 viewport, independent of screen zoom and DPR.
  function turns(marks,page) {
    return marks.reduce((sum,m) => m.page === page && m.type === 'Rotate' ? (sum+1)%4 : sum,0);
  }
  function pageList(raw,count) {
    const selected = new Set();
    for (const token of raw.split(/[,，]/)) {
      const match = token.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
      if (!match) return null;
      const start = Number(match[1]), end = Number(match[2] || match[1]);
      if (start < 1 || end > count || start > end) return null;
      for (let n = start; n <= end; n++) {
        if (selected.has(n)) return null;
        selected.add(n);
      }
    }
    return [...selected];
  }
  function paint(canvas,view,marks,turn) {
    const g = canvas.getContext('2d');
    g.setTransform(canvas.width/view.width,0,0,canvas.height/view.height,0,0);
    g.clearRect(0,0,view.width,view.height);
    for (const m of marks) {
      if (m.type === 'Rotate') continue;
      g.save();
      // Each stroke remembers its creation orientation. Undo, zoom and export
      // only change the transform, never the stored pen coordinates.
      const delta = (turn-m.turn+4)%4;
      if (delta === 1) g.transform(0,1,-1,0,view.width,0);
      if (delta === 2) g.transform(-1,0,0,-1,view.width,view.height);
      if (delta === 3) g.transform(0,-1,1,0,0,view.height);
      g.fillStyle = g.strokeStyle = m.color;
      if (m.type === 'Text') {
        g.textBaseline = 'top'; g.font = `500 ${m.size}px "Microsoft YaHei", sans-serif`;
        g.fillText(m.text,m.x,m.y,(delta%2 ? view.height : view.width)-m.x);
      } else if (m.type === 'Highlight') {
        g.globalAlpha = .34; g.fillRect(m.x,m.y,m.w,m.h);
      } else {
        g.lineWidth = m.size; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(m.x,m.y);
        for (const [x,y] of m.points) g.lineTo(x,y);
        g.stroke();
      }
      g.restore();
    }
  }
  function resolution(canvas,view,scale) {
    const ratio = Math.min(scale, Math.sqrt(10000000/(view.width*view.height)),8192/Math.max(view.width,view.height));
    canvas.width = Math.max(1,Math.round(view.width*ratio)); canvas.height = Math.max(1,Math.round(view.height*ratio));
  }
  async function annotatedCopy(bytes,marks,pdf,pages) {
    if (!marks.length && !pages) return bytes;
    const {PDFDocument,degrees} = await writer();
    const doc = await PDFDocument.load(bytes,{updateMetadata:false});
    const included = pages && new Set(pages);
    for (const i of new Set(marks.map(m => m.page))) {
      if (included && !included.has(i)) continue;
      const source = await pdf.getPage(i), turn = turns(marks,i);
      const rotation = (source.rotate + turn*90)%360;
      const pageMarks = marks.filter(m => m.page === i && m.type !== 'Rotate');
      if (turn) doc.getPage(i-1).setRotation(degrees(rotation));
      if (!pageMarks.length) continue;
      const view = source.getViewport({scale:1,rotation});
      const layer = document.createElement('canvas'); resolution(layer,view,3);
      paint(layer,view,pageMarks,turn);
      const image = await doc.embedPng(await png(layer));
      // Invert the visible CropBox's origin, rotation and UserUnit. Never rasterize the original page.
      const [x,y] = view.convertToPdfPoint(0,view.height);
      doc.getPage(i-1).drawImage(image,{x,y,width:view.width/source.userUnit,height:view.height/source.userUnit,rotate:degrees(view.rotation)});
      layer.width = layer.height = 0;
    }
    if (pages) {
      const subset = await PDFDocument.create();
      const selected = await subset.copyPages(doc,pages.map(i => i-1));
      selected.forEach(p => subset.addPage(p));
      return subset.save();
    }
    return doc.save();
  }
  window.__APP_DEFS.push({
    id:'pdf',title:'PDF 编辑器',desktopLabel:'PDF 编辑器',icon:'pdf',keywords:'pdf reader viewer 文件 文档 阅读 查看 编辑 批注 签名 高亮',
    width:1070,height:730,minWidth:360,minHeight:350,
    render(body,ctx) {
      const $ = selector => body.querySelector(selector);
      body.innerHTML = `<div class="wb pdf-app">
        <input hidden type="file" id="pdfFile" accept="application/pdf,.pdf">
        <section class="pdf-landing">
          <div class="pdf-splash" aria-hidden="true"><div></div><article><small>A I D E N &nbsp; / &nbsp; 01</small><strong>North Lake</strong><i></i><i></i><i></i></article>${ICONS.app('pdf')}</div>
          <div class="pdf-start"><small>PDF &nbsp; / &nbsp; AIDEN OS</small><h2>阅读与批注</h2>
            <p>在文档上写字、划重点，或手写签名。<br>编辑完成后，导出一份新的 PDF。</p>
            <div>${button('Pick','folder','打开 PDF','打开 PDF')}${button('Demo','play','试用两页示例','试用示例')}</div>
            <p>也可以拖入 PDF 文件，最大 50 MB</p>
          </div>
        </section>
        <section class="pdf-desk" hidden>
          <div class="wb-bar pdf-nav">
            ${button('Panel','sidebar','页面缩略图')}${button('Open','folder','打开另一份 PDF','打开')}<i></i>
            ${button('Prev','chevron-left','上一页')}<input id="pdfPage" aria-label="当前页码" inputmode="numeric"><span id="pdfPages"></span>${button('Next','chevron-right','下一页')}
            <i></i>${button('Minus','minus','缩小')}<button id="pdfZoom" title="适合整页">100%</button>${button('Plus','plus','放大')}${button('Fit','fit','适合宽度')}${button('Rotate','refresh','当前页顺时针旋转 90°')}
            <b></b>${button('Undo','undo','撤销 (Ctrl+Z)')}${button('Redo','redo','重做 (Ctrl+Shift+Z)')}${button('Export','download','导出 PDF 副本','导出副本')}
          </div>
          <form id="pdfOptions" hidden>
            <header>导出副本 ${button('CancelExport','close','关闭导出选项')}</header>
            <div class="pdf-scopes"><button type="button" data-scope="all">全部页面</button><button type="button" data-scope="current">当前页</button><button type="button" data-scope="range">指定页码</button></div>
            <input hidden id="pdfRange" maxlength="256" placeholder="例如 2, 5-8" aria-label="指定页码" autocomplete="off">
            <output id="pdfCount" aria-live="polite"></output>
            <button id="pdfSave">${glyph('download')}下载 PDF</button>
          </form>
          <div class="pdf-space"><aside id="pdfThumbs" aria-label="页面缩略图"></aside>
          <div class="pdf-column"><div class="wb-bar pdf-tools">
            ${button('Read','pan','阅读和选择文字','阅读')}${button('Highlight','marker','拖出高亮区域','高亮')}${button('Pen','pencil','画笔或手写签名','画笔')}${button('Text','text','添加文字','文字')}
            <i></i><input type="color" id="pdfColor" title="批注颜色" aria-label="批注颜色" value="#bf4532">
            <select id="pdfSize" aria-label="笔迹粗细或字号"><option value="1">细</option><option value="2" selected>中</option><option value="3">粗</option></select>
          </div>
          <div id="pdfScroll" tabindex="0" aria-label="PDF 页面"><div id="pdfPaper" hidden><canvas id="pdfPageImage"></canvas><div class="pdf-select"></div><canvas id="pdfInk"></canvas></div></div>
          <form id="pdfType" hidden><input maxlength="160" aria-label="批注文字" placeholder="输入文字，按回车放置"><button id="pdfConfirm">添加</button>${button('Dismiss','close','取消文字')}</form>
          </div></div>
        </section>
        <footer><span id="pdfInfo" role="status"></span><b></b><span>${glyph('lock')}本地处理 · 不上传</span></footer>
      </div>`;
      const root = $('.pdf-app'), desk = $('.pdf-desk'), paper = $('#pdfPaper'), scroll = $('#pdfScroll');
      const ink = $('#pdfInk'), info = $('#pdfInfo'), thumbs = $('#pdfThumbs'), pageField = $('#pdfPage');
      const box = $('#pdfType'), text = $('#pdfType input'), color = $('#pdfColor'), size = $('#pdfSize');
      const options = $('#pdfOptions'), range = $('#pdfRange'), summary = $('#pdfCount');
      const modes = {Read:'拖选可复制文字，点击缩放比例可查看整页',Highlight:'拖动框选需要高亮的区域',Pen:'在页面上绘制或签名',Text:'点击页面确定文字位置'};
      let reader,task,pending,pdf,bytes,name,view,renderTask,textLayer,thumbObserver;
      let measuredWidth, measuredHeight;
      let page = 1, zoom = 'page', scale = 1, revision = 0, fitTimer, narrow, busy = false, closed = false;
      let tool = 'Read', marks = [], future = [], exported = [], draft = null, pointer = null;
      const dirty = () => !!(draft && (pointer !== null || text.value)) || marks.length !== exported.length || marks.some((m,i) => m !== exported[i]);
      const guard = () => !dirty() || confirm('文档有未导出的修改，确定放弃吗？');
      function unload(e) { if (dirty()) { e.preventDefault(); e.returnValue = ''; } }
      function message(value,error=false) { info.textContent = value; info.classList.toggle('is-error',error); }
      function sync() {
        $('#pdfUndo').disabled = !marks.length; $('#pdfRedo').disabled = !future.length;
        $('#pdfPrev').disabled = page === 1; $('#pdfNext').disabled = !pdf || page === pdf.numPages;
        pageField.value = page;
        if (pdf) {
          if (!thumbs.querySelector('[data-page="'+page+'"]')) thumbnails();
          const previous = thumbs.querySelector('[aria-current=true]');
          const selected = thumbs.querySelector('[data-page="'+page+'"]');
          if (previous !== selected) {
            previous?.removeAttribute('aria-current'); selected.setAttribute('aria-current','true');
            selected.scrollIntoView({block:'nearest'});
          }
          const title = (dirty() ? '* ' : '') + name + ' — PDF 编辑器';
          if (title !== ctx.win.title) ctx.setTitle(title);
        }
      }
      function redraw() {
        if (view) paint(ink,view,marks.filter(m => m.page === page).concat(draft && (pointer !== null || draft.text) ? [draft] : []),turns(marks,page));
      }
      function cancel() { draft = null; pointer = null; box.hidden = true; text.value = ''; redraw(); }
      function commit() {
        marks.push(draft); future = []; cancel(); sync();
        message('已添加 '+marks.filter(m => m.type !== 'Rotate').length+' 处批注 · 记得导出副本');
      }
      function choose(id) {
        if (draft && text.value.trim()) box.requestSubmit();
        cancel(); tool = id; root.dataset.tool = id;
        for (const k in modes) $('#pdf'+k).setAttribute('aria-pressed',String(id === k));
        color.disabled = id === 'Read'; size.disabled = color.disabled || id === 'Highlight';
        color.value = id === 'Highlight' ? '#ffca24' : id === 'Text' ? '#254e44' : '#bf4532';
        message(modes[id]);
      }
      function setBusy(value) {
        busy = value; desk.inert = $('.pdf-landing').inert = value; root.setAttribute('aria-busy',String(value));
      }
      async function open(file) {
        if (busy || closed || (file && file.size > 50*1024*1024)) {
          if (!busy && file) message('请选择 50 MB 以内的 PDF。',true); return;
        }
        if (!guard()) return;
        setBusy(true); message('正在打开文档…');
        try {
          const source = file ? new Uint8Array(await file.arrayBuffer()) : await sample();
          reader = await import(engine+'pdf.js'); if (closed) return;
          reader.GlobalWorkerOptions.workerSrc = engine+'pdf.worker.js';
          pending = reader.getDocument({data:source.slice(),useWasm:false,wasmUrl:engine,useWorkerFetch:false,BinaryDataFactory:LocalData,enableXfa:false,enableWebGPU:false});
          const doc = await pending.promise;
          await doc.getPage(1); if (closed) return;
          stopRender(); if (task) task.destroy();
          task = pending; pending = null; pdf = doc; bytes = source; name = file ? file.name : '校园手记.pdf';
          marks = []; future = []; exported = []; view = null; page = 1; zoom = 'page';
          showOptions(false); range.value = ''; cancel(); scroll.scrollTo(0,0);
          desk.hidden = false; $('.pdf-landing').hidden = true;
          $('#pdfPages').textContent = '/ '+pdf.numPages;
          choose('Read'); thumbnails(); sync(); await render();
        } catch (err) {
          if (pending && !closed) { pending.destroy(); pending = null; }
          if (!closed) message(err.name === 'PasswordException' ? '暂不支持加密 PDF，请先解密。' : '打开失败，请检查文件格式或浏览器版本。',true);
        } finally {
          setBusy(false);
          if (!closed && WM.activeWin() === ctx.win && !desk.hidden) scroll.focus({preventScroll:true});
        }
      }
      function thumbnails() {
        if (thumbObserver) thumbObserver.disconnect();
        thumbs.replaceChildren();
        const doc = pdf, host = document.createDocumentFragment();
        thumbObserver = new IntersectionObserver(entries => {
          for (const entry of entries) {
            const item = entry.target; if (closed || doc !== pdf || !entry.isIntersecting || !item.isConnected) continue;
            thumbObserver.unobserve(item);
            doc.getPage(+item.dataset.page).then(p => {
              if (!item.isConnected || closed || doc !== pdf) return;
              const canvas = document.createElement('canvas'), base = p.getViewport({scale:1});
              const rotation = (p.rotate+90*turns(marks,p.pageNumber))%360;
              const vp = p.getViewport({scale:180/Math.max(base.width,base.height),rotation});
              resolution(canvas,vp,1); item.firstChild.append(canvas);
              return p.render({canvas,viewport:vp}).promise;
            }).catch(() => {}); // Page number remains usable if a thumbnail is unavailable.
          }
        },{root:thumbs, rootMargin:'200px'});
        // Bound the number of live thumbnail nodes even for a large manual.
        const start = 1+Math.floor((page-1)/100)*100;
        for (let n = start; n <= Math.min(pdf.numPages,start+99); n++) {
          const item = document.createElement('button'); item.dataset.page = n;
          item.innerHTML = `<span></span>${n}`; item.title = `第 ${n} 页`;
          item.onclick = () => { if (narrow) panel(false); go(n); };
          host.append(item); thumbObserver.observe(item);
        }
        thumbs.append(host);
      }
      function stopRender() {
        ++revision; clearTimeout(fitTimer); renderTask?.cancel(); textLayer?.cancel();
      }
      async function render() {
        if (!pdf || closed) return;
        stopRender(); const token = revision;
        paper.hidden = true;
        try {
          const p = await pdf.getPage(page); if (token !== revision) return;
          const rotation = (p.rotate+90*turns(marks,page))%360;
          view = p.getViewport({scale:1,rotation});
          measuredWidth = scroll.clientWidth; measuredHeight = scroll.clientHeight;
          const fit = Math.max(60,measuredWidth-36)/view.width;
          scale = zoom === 'page' ? Math.min(fit,Math.max(60,measuredHeight-36)/view.height) : zoom === 'width' ? fit : zoom;
          const vp = p.getViewport({scale,rotation});
          const surface = $('#pdfPageImage');
          for (const canvas of [surface,ink]) resolution(canvas,vp,Math.max(1.5,devicePixelRatio));
          paper.style.width = vp.width+'px'; paper.style.height = vp.height+'px';
          $('#pdfZoom').textContent = Math.round(scale*100)+'%';
          $('#pdfFit').setAttribute('aria-pressed',String(zoom === 'width'));
          const layer = $('.pdf-select'); layer.replaceChildren(); layer.style.setProperty('--total-scale-factor',scale*p.userUnit);
          renderTask = p.render({canvas:surface,viewport:vp,transform:[surface.width/vp.width,0,0,surface.height/vp.height,0,0]});
          await renderTask.promise; if (token !== revision) return;
          redraw(); paper.hidden = false;
          textLayer = new reader.TextLayer({textContentSource:p.streamTextContent(),container:layer,viewport:vp});
          textLayer.render().catch(() => {});
        } catch (err) { if (token === revision) message('这一页无法显示，请尝试其他页。',true); }
      }
      function go(n) {
        if (!pdf || busy) return;
        if (draft && text.value.trim()) box.requestSubmit();
        cancel(); page = Math.max(1,Math.min(pdf.numPages,Math.trunc(Number(n)) || 1));
        sync(); scroll.scrollTo(0,0); render();
      }
      function panel(show) { thumbs.hidden = !show; if (show) thumbs.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'}); $('#pdfPanel').setAttribute('aria-expanded',String(show)); }
      const layout = new ResizeObserver(() => {
        if (narrow !== (root.clientWidth < 720)) { narrow = root.clientWidth < 720; panel(!narrow); }
        if (!pdf || typeof zoom === 'number') return;
        clearTimeout(fitTimer);
        if (measuredWidth !== scroll.clientWidth || measuredHeight !== scroll.clientHeight) fitTimer = setTimeout(render,100);
      });
      layout.observe(root); layout.observe(scroll);
      function point(e) {
        const r = ink.getBoundingClientRect();
        return [Math.min(1,Math.max(0,(e.clientX-r.left)/r.width))*view.width, Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))*view.height];
      }
      ink.onpointerdown = e => {
        if (e.button !== 0 || pointer !== null || !box.hidden) return;
        const [x,y] = point(e);
        draft = {x,y,page,turn:turns(marks,page),type:tool,color:color.value,size:+size.value,points:[],w:0,h:0};
        if (tool === 'Text') {
          draft.anchorX = x; draft.anchorY = y;
          box.hidden = false; previewText(); text.focus(); return;
        }
        pointer = e.pointerId; ink.setPointerCapture(pointer); e.preventDefault();
      };
      ink.onpointermove = e => {
        if (pointer !== e.pointerId) return;
        const [x,y] = point(e);
        if (tool === 'Pen') draft.points.push([x,y]);
        else { draft.w = x-draft.x; draft.h = y-draft.y; }
        redraw();
      };
      ink.onpointerup = e => {
        if (pointer !== e.pointerId) return;
        ink.onpointermove(e);
        if (tool === 'Highlight' && Math.abs(draft.w*draft.h) < 2) cancel(); else commit();
      };
      ink.onlostpointercapture = e => { if (e.pointerId === pointer) cancel(); };
      function previewText() {
        if (!draft || draft.type !== 'Text') return;
        draft.text = text.value.trim() || '│';
        draft.size = [0,12,18,26][size.value]; draft.color = color.value;
        const g = ink.getContext('2d'); g.font = `500 ${draft.size}px "Microsoft YaHei", sans-serif`;
        draft.x = Math.max(0,Math.min(draft.anchorX,view.width-g.measureText(draft.text).width));
        draft.y = Math.max(0,Math.min(draft.anchorY,view.height-draft.size*1.25)); redraw();
      }
      text.oninput = size.onchange = color.oninput = previewText;
      box.onsubmit = e => {
        e.preventDefault(); if (!draft || !text.value.trim()) return;
        previewText(); commit(); scroll.focus({preventScroll:true});
      };
      $('#pdfDismiss').onclick = cancel;
      for (const id in modes) $('#pdf'+id).onclick = () => choose(id);
      $('#pdfPanel').onclick = () => panel(thumbs.hidden);
      $('.pdf-column').onpointerdown = () => { if (narrow && !thumbs.hidden) panel(false); };
      $('#pdfPrev').onclick = () => go(page-1); $('#pdfNext').onclick = () => go(page+1);
      pageField.onchange = () => go(pageField.value);
      pageField.onkeydown = e => { if (e.key === 'Enter') pageField.blur(); };
      for (const [id,value] of Object.entries({Fit:'width',Zoom:'page',Minus:.8,Plus:1.25})) {
        $('#pdf'+id).onclick = () => { zoom = typeof value === 'number' ? Math.min(6,Math.max(.05,scale*value)) : value; render(); };
      }
      function rotated(n) {
        thumbnails(); go(n);
        message('第 '+n+' 页 · 顺时针旋转 '+turns(marks,n)*90+'°');
      }
      $('#pdfRotate').onclick = () => {
        if (!box.hidden || pointer !== null) return;
        marks.push({type:'Rotate',page}); future = []; rotated(page);
      };
      function step(from,to) {
        if (!box.hidden) { text.focus(); return; }
        if (!from.length) return;
        const m = from.pop(); to.push(m);
        if (m.type === 'Rotate') { rotated(m.page); return; }
        if (page !== m.page) go(m.page); else { cancel(); sync(); }
        message(marks.filter(m => m.type !== 'Rotate').length+' 处批注');
      }
      $('#pdfUndo').onclick = () => step(marks,future); $('#pdfRedo').onclick = () => step(future,marks);
      $('#pdfPick').onclick = $('#pdfOpen').onclick = () => $('#pdfFile').click();
      $('#pdfFile').onchange = e => { const file = e.target.files[0]; e.target.value = ''; if (file) open(file); };
      $('#pdfDemo').onclick = () => open(null);
      root.ondragover = e => { e.preventDefault(); root.classList.add('over'); };
      root.ondragleave = e => { if (!root.contains(e.relatedTarget)) root.classList.remove('over'); };
      root.ondrop = e => { e.preventDefault(); root.classList.remove('over'); if (e.dataTransfer.files[0]) open(e.dataTransfer.files[0]); };
      // A partial export is not a save of the working document.
      function selection() {
        if (options.dataset.scope === 'current') return [page];
        if (options.dataset.scope === 'range') return pageList(range.value,pdf.numPages);
        return null;
      }
      function showCount() {
        const pages = selection(), valid = !!pages || options.dataset.scope === 'all';
        $('#pdfSave').disabled = !valid;
        range.setAttribute('aria-invalid',String(!valid));
        summary.textContent = valid ? '共 '+(pages ? pages.length : pdf.numPages)+' 页 · 包含所选页面的批注' :
          '请输入 1 到 '+pdf.numPages+' 之间的页码，不可重复';
      }
      function scope(value) {
        options.dataset.scope = value;
        options.querySelectorAll('[data-scope]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.scope === value)));
        range.hidden = value !== 'range';
        showCount();
        if (!range.hidden) range.focus();
      }
      function showOptions(show) {
        options.hidden = !show;
        $('#pdfExport').setAttribute('aria-expanded',String(show));
        if (show) { scope('all'); $('#pdfSave').focus(); }
      }
      options.querySelectorAll('[data-scope]').forEach(b => b.onclick = () => scope(b.dataset.scope));
      range.oninput = showCount;
      $('#pdfCancelExport').onclick = () => { showOptions(false); $('#pdfExport').focus(); };
      root.addEventListener('pointerdown',e => {
        if (!options.hidden && !e.target.closest('#pdfOptions,#pdfExport')) showOptions(false);
      });
      $('#pdfExport').setAttribute('aria-controls','pdfOptions');
      $('#pdfExport').onclick = () => {
        if (!box.hidden) { message('请先添加或取消正在输入的文字。'); text.focus(); return; }
        showOptions(options.hidden);
      };
      options.onsubmit = async e => {
        e.preventDefault();
        if (options.hidden || $('#pdfSave').disabled) return;
        showCount(); if ($('#pdfSave').disabled) return;
        const pages = selection();
        showOptions(false);
        if (busy || !pdf || pointer !== null) return;
        if (!box.hidden) { message('请先添加或取消正在输入的文字。'); text.focus(); return; }
        setBusy(true); message('正在制作副本…');
        try {
          const result = await annotatedCopy(bytes,marks,pdf,pages); if (closed) return;
          const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([result],{type:'application/pdf'}));
          link.download = name.replace(/\.pdf$/i,'')+(pages ? '-选页.pdf' : '-副本.pdf'); link.click(); setTimeout(() => URL.revokeObjectURL(link.href),30000);
          if (!pages) exported = marks.slice();
          sync(); message(pages ? '已请求下载选页，完整文档的保存状态不变。' : '已请求下载，请确认文件已保存后再关闭。');
        } catch { message('导出失败，批注仍保留在窗口内。请检查 PDF 是否加密或损坏。',true); }
        finally { setBusy(false); if (!closed && WM.activeWin() === ctx.win) scroll.focus({preventScroll:true}); }
      };
      root.onkeydown = e => {
        if (!pdf || busy || e.isComposing) return;
        if (!options.hidden) {
          if (e.key === 'Escape') $('#pdfCancelExport').click();
          if (e.key === 'PageDown' || e.key === 'PageUp') e.preventDefault();
          return;
        }
        if (e.key === 'Escape') { cancel(); choose('Read'); if (narrow) panel(false); }
        if (e.target.matches('input,select')) {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); $('#pdfExport').click(); }
          return;
        }
        if (e.key === 'PageDown' || e.key === 'PageUp') { e.preventDefault(); go(page+(e.key === 'PageDown'?1:-1)); }
        if (!e.ctrlKey && !e.metaKey) return;
        const k = e.key.toLowerCase();
        if (k === 's' || k === 'z' || k === 'y') { e.preventDefault(); $('#pdf'+(k === 's' ? 'Export' : k === 'y'||e.shiftKey ? 'Redo':'Undo')).click(); }
      };
      window.addEventListener('beforeunload',unload);
      ctx.win.isDirty = dirty; ctx.win.beforeClose = guard;
      ctx.win.dispose = () => {
        closed = true; stopRender(); layout.disconnect(); thumbObserver?.disconnect();
        pending?.destroy(); task?.destroy(); window.removeEventListener('beforeunload',unload);
      };
    }
  });
})();
