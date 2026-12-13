/* Plain text notebook. The latest note stays at the old storage key and shape. */
(function () {
  'use strict';
  const key = 'notepad.document';
  const glyph = ICONS.glyph;
  Win.savedNotes = function () {
    const saved = Win.store.get(key, null);
    if (!saved) return [];
    return [saved].concat(Array.isArray(saved.others) ? saved.others : [])
      .filter(n => n && typeof n.text === 'string')
      .map(n => ({id: n.id || 'legacy', name: n.name || '便笺.txt', text: n.text, updated: n.updated}));
  };
  const welcome = {
    id: 'welcome', name: '写给访客.txt', text: `嗨，欢迎来到我的桌面。

你现在看到的这台「电脑」，其实是一张网页。我用 HTML、CSS 和 JavaScript，把喜欢的校园风景和做过的项目放在了一起。

如果不知道从哪儿开始，可以试试这几件小事：

  01    去「项目作品」里，逛逛北湖的秋天。
  02    打开终端，敲下 cat todo.txt，看看我还有什么没做完。
  03    点一下桌面右下角的「纯净桌面」，陪知野坐一会儿。

也可以新建一篇笔记，写下你突然想到的事。
记得点保存，它会留在这个浏览器里。

—— Aiden`
  };
  function nameOf(value) {
    const name = value.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g, '_') || '未命名';
    return /\.(txt|md|log|csv)$/i.test(name) ? name : name + '.txt';
  }
  window.__APP_DEFS.push({
    id: 'notepad', title: '记事本', icon: 'notepad', keywords: 'notepad 便笺 记事本 笔记 文本 说明 欢迎 txt',
    width: 994, height: 702, minWidth: 370, minHeight: 320,
    render(body, ctx) {
      const $ = selector => body.querySelector(selector);
      const button = (id, icon, title, label = '') => `<button id="${id}" title="${title}" aria-label="${title}">${glyph(icon)}${label && `<span>${label}</span>`}</button>`;
      body.innerHTML = `<div class="notepad-app wb">
        <aside id="npSide">
          <header><strong>我的笔记</strong>${button('npNew','plus','新建笔记')}</header>
          <label class="np-search">${glyph('search')}<input type="search" placeholder="搜索笔记" aria-label="搜索笔记"></label>
          <div id="npList"></div>
          <div class="np-templates"><small>从模板开始</small>
            ${button('npChecklist','check','新建待办清单','待办清单')}${button('npJournal','calendar','新建日记','今日日记')}
          </div>
        </aside>
        <section class="np-main">
          <div class="wb-bar">
            ${button('npPanel','sidebar','笔记列表')}${button('npQuick','plus','新建笔记')}${button('npImport','folder','打开本机文本','打开')}
            <input hidden type="file" id="npFile" accept=".txt,.md,.log,.csv,text/plain"><i></i>
            <select id="npSize" aria-label="字号">${[13,15,17,20,24,28].map(n => `<option value="${n}">${n} px</option>`).join('')}</select>
            <button id="npFont" title="切换字体" aria-label="切换字体">Aa</button>
            ${button('npRule','list-view','横格纸')}${button('npSearch','search','查找和替换 (Ctrl+F)')}
            <b></b>${button('npDelete','trash','删除这篇笔记')}${button('npDownload','download','下载文本副本')}${button('npSave','check','保存到本浏览器 (Ctrl+S)','保存')}
          </div>
          <div id="npFind" hidden><input type="search" placeholder="查找" aria-label="查找"><output></output>
            ${button('npPrev','chevron-up','上一处')}${button('npNext','chevron-down','下一处')}
            <input placeholder="替换为" aria-label="替换为"><button id="npReplace">全部替换</button>${button('npCancel','close','关闭查找')}
          </div>
          <div class="np-sheet"><input class="np-filename" maxlength="120" aria-label="笔记名称" placeholder="未命名">
          <textarea class="np-editor" id="npEditor" aria-label="记事本文本" placeholder="写点什么吧…" spellcheck="false"></textarea></div>
          <footer><span class="np-save-state" role="status"></span><b></b><span id="npCount"></span><span id="npPosition"></span><span>UTF-8</span></footer>
        </section></div>`;
      const root = $('.notepad-app'), editor = $('#npEditor'), title = $('.np-filename'), status = $('.np-save-state');
      const search = $('.np-search input'), find = $('#npFind input'), side = $('#npSide');
      let notes = Win.savedNotes(), active, dirty = false, imported = false, baseline, index = -1, matches = [];
      const guard = e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
      const canDiscard = () => !dirty || window.confirm('这篇笔记尚未保存，确定要放弃更改吗？');
      const positionLabel = $('#npPosition');
      const position = () => {
        const before = editor.value.slice(0, editor.selectionStart);
        positionLabel.textContent = `第 ${before.split('\n').length} 行，第 ${before.length - before.lastIndexOf('\n')} 列`;
      };
      function list() {
        const host = $('#npList'); host.replaceChildren();
        const q = search.value.trim().toLowerCase();
        const items = notes.some(n => n.id === welcome.id) ? notes.slice() : notes.concat(welcome);
        if (!items.some(n => n.id === active.id)) items.unshift(active);
        for (const n of items) {
          const current = n.id === active.id;
          const name = current ? title.value : n.name.replace(/\.txt$/i, '');
          const text = current ? editor.value : n.text;
          if (q && ![name,text].some(v => v.toLowerCase().includes(q))) continue;
          const row = document.createElement('button');
          row.setAttribute('aria-current', String(current));
          row.innerHTML = glyph('file') + '<strong></strong><span></span><small></small>';
          row.querySelector('strong').textContent = name || '未命名';
          row.querySelector('span').textContent = text.slice(0,90).trim() || '空白笔记';
          row.querySelector('small').textContent = current && dirty ? '未保存' : n.updated ? new Date(n.updated).toLocaleString('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}) : n === welcome ? '来自 Aiden' : '本机';
          row.onclick = () => { if (!current) load(n); else { collapse(); editor.focus(); } };
          host.append(row);
        }
        if (!host.children.length) host.textContent = '没有匹配的笔记';
      }
      function update() {
        const changed = imported || editor.value !== baseline || nameOf(title.value) !== nameOf(active.name);
        if (changed !== dirty) {
          dirty = changed;
          if (dirty) window.addEventListener('beforeunload', guard);
          else window.removeEventListener('beforeunload', guard);
        }
        root.classList.toggle('is-dirty',dirty);
        status.textContent = dirty ? '未保存' : active.updated ? '已保存到本浏览器' : active === welcome ? '欢迎笔记' : '本机笔记';
        const caption = (dirty ? '* ' : '') + nameOf(title.value) + ' — 记事本';
        if (caption !== ctx.win.title) ctx.setTitle(caption);
        $('#npCount').textContent = editor.value.replace(/\s/g,'').length + ' 字';
        $('#npDelete').disabled = !notes.some(n => n.id === active.id);
        position(); list(); match();
      }
      function collapse() { if (root.clientWidth <= 700) panel(false); }
      function panel(show) { side.hidden = !show; $('#npPanel').setAttribute('aria-expanded',String(show)); }
      let narrow;
      const layout = new ResizeObserver(() => {
        if (narrow !== (root.clientWidth <= 700)) { narrow = root.clientWidth <= 700; panel(!narrow); }
      });
      layout.observe(root);
      function load(note, fromFile = false, force = false) {
        if (!force && !canDiscard()) return false;
        active = note; imported = fromFile;
        title.value = note.name.replace(/\.txt$/i,''); editor.value = note.text;
        baseline = editor.value; editor.setSelectionRange(0,0); editor.scrollTop = 0;
        search.value = find.value = ''; $('#npFind').hidden = true;
        collapse(); update(); editor.focus(); return true;
      }
      function create(name='未命名', text='', fromFile=false) {
        const base = name;
        for (let i = 2; !fromFile && notes.some(n => n.name === nameOf(name)); i++) name = base+' '+i;
        const opened = load({id:crypto.randomUUID(), name:nameOf(name), text}, fromFile);
        if (opened && !fromFile) { title.focus(); title.select(); }
        return opened;
      }
      function persist(items) {
        const data = items.length ? {...items[0], others:items.slice(1)} : null;
        if (!Win.store.set(key, data, true)) { status.textContent = '保存失败，请下载备份'; return false; }
        notes = items; Win.bus.emit('notepad:saved'); return true;
      }
      function save() {
        const next = {id:active.id,name:nameOf(title.value),text:editor.value,updated:Date.now()};
        if (!persist([next, ...notes.filter(n => n.id !== active.id)])) return;
        active = next; imported = false; baseline = editor.value; update();
      }
      function match() {
        matches = []; index = -1;
        if ($('#npFind').hidden) return;
        const q = find.value;
        const value = editor.value;
        if (q) for (let i = value.indexOf(q); i !== -1; i = value.indexOf(q,i+q.length)) matches.push(i);
        $('#npFind output').textContent = q ? matches.length + ' 处' : '';
        $('#npReplace').disabled = $('#npPrev').disabled = $('#npNext').disabled = !matches.length;
      }
      function jump(step) {
        if (!matches.length) return;
        index = (index < 0 && step < 0 ? matches.length - 1 : index + step + matches.length) % matches.length;
        $('#npFind output').textContent = `${index+1}/${matches.length}`;
        editor.focus(); editor.setSelectionRange(matches[index],matches[index]+find.value.length);
        // Measure wrapped lines with the editor's actual font and content width.
        const mirror = document.createElement('div'), css = getComputedStyle(editor);
        Object.assign(mirror.style,{position:'absolute',visibility:'hidden',whiteSpace:'pre-wrap',overflowWrap:'break-word',
          width:(editor.clientWidth - parseFloat(css.paddingRight))+'px', font:css.font, lineHeight:css.lineHeight, letterSpacing:css.letterSpacing});
        mirror.textContent = editor.value.slice(0,matches[index])+'\u200b';
        root.append(mirror); editor.scrollTop = mirror.offsetHeight - editor.clientHeight/2; mirror.remove();
      }
      function toggleFind() {
        $('#npFind').hidden = !$('#npFind').hidden;
        if ($('#npFind').hidden) editor.focus(); else { match(); find.focus(); find.select(); }
      }
      $('#npSearch').onclick = $('#npCancel').onclick = toggleFind;
      find.oninput = match; find.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) jump(e.shiftKey?-1:1); };
      $('#npNext').onclick = () => jump(1); $('#npPrev').onclick = () => jump(-1);
      $('#npReplace').onclick = () => {
        const value = $('#npFind input:last-of-type').value;
        if (!matches.length || !find.value) return;
        if (editor.value.length + matches.length * (value.length - find.value.length) > 2**21) { status.textContent = '替换结果过大'; return; }
        const result = editor.value.replaceAll(find.value, () => value);
        editor.focus(); editor.select();
        // Preserve the textarea undo stack where supported.
        if (!document.execCommand('insertText',false,result)) editor.value = result;
        update();
      };
      search.oninput = list; title.oninput = editor.oninput = update;
      title.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) editor.focus(); };
      editor.onclick = editor.onkeyup = editor.onselect = position;
      root.onkeydown = e => {
        if (e.isComposing) return;
        if (e.key === 'Escape') { if (!$('#npFind').hidden) toggleFind(); else collapse(); }
        if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
        const k = e.key.toLowerCase();
        if (k === 's' || k === 'f') { e.preventDefault(); e.stopPropagation(); if (k === 's') save(); else if ($('#npFind').hidden) toggleFind(); else find.select(); }
      };
      $('#npPanel').onclick = () => panel(side.hidden);
      $('.np-main').onpointerdown = e => { if (!e.target.closest('#npPanel')) collapse(); };
      $('#npNew').onclick = $('#npQuick').onclick = ctx.win.newDocument = () => create();
      $('#npChecklist').onclick = () => create('待办清单','□  \n□  \n□  ');
      $('#npJournal').onclick = () => create(new Date().toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric'}),'今天发生了什么？\n\n\n想记住的瞬间\n\n\n明天想做的事\n');
      $('#npDelete').onclick = () => {
        if (confirm('从本浏览器删除这篇笔记及未保存的修改？') && persist(notes.filter(n => n.id !== active.id))) load(notes[0] || welcome,false,true);
      };
      $('#npSave').onclick = save;
      $('#npImport').onclick = () => $('#npFile').click();
      $('#npFile').onchange = async e => {
        const file = e.target.files[0]; e.target.value = ''; if (!file) return;
        if (file.size > 1024*1024) { status.textContent = '请选择 1 MB 以内的文本'; return; }
        try { const text = await file.text(); if (ctx.win.state !== 'closed') create(file.name,text,true); }
        catch { status.textContent = '文本读取失败'; }
      };
      $('#npDownload').onclick = () => {
        const link = document.createElement('a'); link.download = nameOf(title.value);
        link.href = URL.createObjectURL(new Blob([editor.value],{type:'text/plain;charset=utf-8'}));
        link.click(); setTimeout(() => URL.revokeObjectURL(link.href),30000); status.textContent = '已请求下载';
      };
      const fonts = ['ui','display','mono'];
      let font = Win.store.get('notepad.font',0), rules = Win.store.get('notepad.rules',false);
      $('#npSize').value = Win.store.get('notepad.size',15);
      function style() {
        editor.style.fontSize = ($('#npSize').value || 15)+'px';
        editor.style.fontFamily = `var(--font-${fonts[font] || 'ui'})`;
        $('#npFont').title = ['黑体','宋体','等宽'][font]+' · 切换字体'; $('#npFont').style.fontFamily = editor.style.fontFamily;
        $('#npRule').setAttribute('aria-pressed',String(rules)); editor.classList.toggle('is-lined',!!rules);
      }
      $('#npSize').onchange = () => { Win.store.set('notepad.size',$('#npSize').value); style(); };
      $('#npFont').onclick = () => { font = (font+1)%fonts.length; Win.store.set('notepad.font',font); style(); };
      $('#npRule').onclick = () => { rules = !rules; Win.store.set('notepad.rules',rules); style(); };
      ctx.win.isDirty = () => dirty; ctx.win.beforeClose = canDiscard;
      ctx.win.dispose = () => { layout.disconnect(); window.removeEventListener('beforeunload',guard); };
      ctx.win.openText = (text,name) => create(name,text,true);
      ctx.win.openNote = id => { const note = notes.find(n => n.id === id); if (note) load(note); };
      style(); load(notes[0] || welcome);
    }
  });
})();
