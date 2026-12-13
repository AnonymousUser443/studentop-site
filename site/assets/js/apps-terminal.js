/* Per-window, in-memory simulated shell. Only the explicit commands below run. */
(function () {
  'use strict';
  const glyph = ICONS.glyph, esc = Win.esc;
  const commands = {
    help:'命令手册', projects:'浏览作品', about:'关于 Aiden', skills:'技能列表', contact:'联系方式',
    ls:'列出文件', cat:'读取文件', open:'启动应用', apps:'应用名称', neofetch:'系统信息',
    theme:'切换主题', window:'窗口尺寸', date:'日期时间', echo:'输出文字', history:'会话历史', clear:'清屏', exit:'关闭会话'
  };
  window.__APP_DEFS.push({
    id:'terminal', title:'模拟终端', desktopLabel:'终端', icon:'terminal',
    keywords:'terminal 终端 命令行 shell powershell cmd', width:900,height:572,minWidth:360,minHeight:308,
    render(body,ctx) {
      const $ = s => body.querySelector(s);
      body.innerHTML = `<div class="terminal-app wb">
        <div class="term-tabs"><div id="termSessions"></div><button class="term-newtab" aria-label="新建会话" title="新建会话">${glyph('plus')}</button>
        <b></b><button id="termHistory" title="查看历史记录" aria-label="查看历史记录">${glyph('clock')}</button>
        <button id="termClear" title="清屏" aria-label="清屏">${glyph('trash')}</button></div>
        <div class="term-body" id="termBody"><div id="termOut" class="term-out" role="log" aria-label="终端输出"></div></div>
        <form class="term-input-row"><span class="term-prompt">aiden<span>@</span>web</span><em>~</em><strong>❯</strong>
          <input id="termInput" placeholder="输入命令…" aria-label="终端输入" autocomplete="off" autocapitalize="off" spellcheck="false">
          <button title="执行命令" aria-label="执行命令">${glyph('arrow-right')}</button></form>
        <footer><span>本地模拟</span><b></b><span><kbd>Tab</kbd> 补全</span><span><kbd>↑ ↓</kbd> 历史</span><span><kbd>clear</kbd> 清屏</span></footer></div>`;
      const input = $('#termInput'), out = $('#termOut'), scroll = $('#termBody'), tabs = $('#termSessions');
      const sessions = [];
      let current, serial = 0, cycle;
      const commandButton = (cmd, label) => `<button data-cmd="${esc(cmd)}"><code>${esc(cmd)}</code><span>${esc(label)}</span></button>`;
      function intro() {
        const header = document.createElement('section'); header.className = 'term-intro';
        header.innerHTML = `<div class="term-banner"><div>✦ &nbsp; AIDEN OS &nbsp; / &nbsp; WEB</div><h2>Aiden Shell<span>_</span></h2><p>网页内的模拟终端，不执行系统命令。</p></div>
          <div class="term-shortcuts">${['help','projects','ls','neofetch'].map(k => commandButton(k,commands[k])).join('')}</div>`;
        return header;
      }
      function syncTabs() {
        tabs.replaceChildren();
        sessions.forEach(session => {
          const group = document.createElement('div'); group.className = 'term-tab' + (session === current ? ' is-active' : '');
          group.innerHTML = `<button aria-pressed="${session === current}">${glyph('code')}Shell ${String(session.id).padStart(2,'0')}</button><button class="term-tab-close" aria-label="关闭会话 ${session.id}">${glyph('close')}</button>`;
          group.firstChild.onclick = () => activate(session); group.lastChild.onclick = () => closeSession(session);
          tabs.append(group);
        });
        $('.term-newtab').disabled = sessions.length >= 8;
        const active = $('.term-tab.is-active');
        if (active) tabs.scrollLeft = Math.max(0, active.offsetLeft - tabs.offsetLeft - (tabs.clientWidth-active.offsetWidth)/2);
      }
      function activate(session) {
        if (current) {
          current.top = scroll.scrollTop; current.text = input.value;
          while (out.firstChild) current.fragment.append(out.firstChild);
        }
        current = session; cycle = null; input.value = session.text; out.append(session.fragment);
        syncTabs(); scroll.scrollTop = session.top; input.focus();
      }
      function newSession() {
        const session = { id:++serial, history:[], index:0, top:0, text:'', draft:'', fragment:document.createDocumentFragment() };
        session.fragment.append(intro()); sessions.push(session); activate(session);
      }
      function closeSession(session) {
        if (sessions.length === 1) { ctx.close(); return; }
        const i = sessions.indexOf(session); sessions.splice(i,1);
        if (current === session) activate(sessions[Math.min(i,sessions.length-1)]); else syncTabs();
      }
      function line(html,cls='') {
        const row = document.createElement('div'); row.className = 'term-line '+cls;
        row.innerHTML = html; out.append(row);
        if (out.childElementCount > 600) out.firstChild.remove();
      }
      function choices(values) {
        line(values.map(([cmd,label]) => commandButton(cmd,label)).join(''),'term-choices');
      }
      function run(cmd) {
        var raw = cmd;
        var args = cmd.trim().split(/\s+/);
        var c = (args[0] || '').toLowerCase();
        line('<span class="term-prompt">aiden@web</span> <em>~</em> ❯ '+esc(raw),'term-command');
        if (!c) return;
        switch (c) {
          case 'help':
            line('点击填入命令，再按 Enter 执行。','term-dim');
            choices(Object.entries(commands).map(([key,desc]) => [({cat:'cat todo.txt',open:'open pdf',theme:'theme dark',echo:'echo hello'})[key] || key,desc]));
            break;
          case 'history':
            if (!current.history.length) line('这个会话还没有历史命令。','term-dim');
            else choices(current.history.slice(-30).reverse().map(cmd => [cmd,'再次输入']));
            break;
          case 'apps':
            choices(Win.appList().map(app => ['open '+app.id,app.title]));
            break;
          case 'about':
          case 'whoami':
            line(esc(window.SITE.profile.name) + ' — ' + esc(window.SITE.profile.role));
            line(esc(window.SITE.profile.tagline), 'term-dim');
            line(esc(window.SITE.profile.school) + ' · ' + esc(window.SITE.profile.location), 'term-dim');
            break;
          case 'projects':
            (window.SITE.projects || []).forEach(function (p) {
              line('  ' + esc(p.title) + '  <span class="term-dim">' + esc(p.year) + ' · ' + esc((p.tags || []).join(' / ')) + '</span>');
            });
            break;
          case 'skills':
            (window.SITE.skills || []).forEach(function (g) {
              line('  ' + esc(g.group) + '：' + g.items.map(function (s) { return esc(s.name); }).join('、'));
            });
            break;
          case 'contact':
            line('  email : ' + esc(window.SITE.profile.email));
            line('  github: ' + esc(window.SITE.profile.links.filter(function (l) { return l.icon === 'github'; }).map(function (l) { return l.url; })[0] || ''));
            break;
          case 'open':
            if (Object.hasOwn(Win.apps,args[1])) { WM.launch(args[1]); line('已打开 ' + esc(args[1]), 'term-dim'); }
            else line('找不到这个应用：' + esc(args[1] || '（空）'), 'term-error');
            break;
          case 'ls':
          case 'dir':
            choices(Object.entries(SITE.terminalFiles).map(([file,text]) => ['cat '+file,text.length+' 字符']));
            break;
          case 'cat':
          case 'type':
            if (!args[1]) { line('用法: cat &lt;文件&gt;', 'term-error'); break; }
            if (Object.hasOwn(SITE.terminalFiles,args[1])) line(esc(window.SITE.terminalFiles[args[1]]).replace(/\n/g, '<br>'));
            else line('找不到文件：' + esc(args[1]), 'term-error');
            break;
          case 'neofetch': {
            line('<b>AidenOS</b> · '+esc(SITE.profile.domain),'term-accent');
            line('Shell    Aiden Shell · 浏览器模拟');
            line('Theme    '+esc(Win.prefs.themePack)+' / '+esc(Win.prefs.themeMode));
            line('Display  '+innerWidth+' × '+innerHeight+' @ '+devicePixelRatio+'x');
            line('Apps     '+Win.appList().length+' 个应用与快捷方式');
            break;
          }
          case 'theme':
            if (['dark', 'light', 'auto'].indexOf(args[1]) > -1) { Win.setPref('themeMode', args[1]); line('已切换主题：' + args[1], 'term-dim'); }
            else line('用法: theme dark|light|auto', 'term-error');
            break;
          case 'window':
            line('浏览器窗口：' + window.innerWidth + ' × ' + window.innerHeight + '，像素比 ' + (window.devicePixelRatio || 1), 'term-dim');
            break;
          case 'date':
            line(new Date().toString());
            break;
          case 'echo':
            line(esc(args.slice(1).join(' ')));
            break;
          case 'clear':
          case 'cls':
            out.innerHTML = '';
            break;
          case 'sudo':
            line('sudo: 这里没有 root，只有一张网页。', 'term-error');
            break;
          case 'ping':
            line('PING ' + esc(args[1] || 'studentop.cn') + '：此模拟终端不会发送 ICMP 或网络探测请求。', 'term-dim');
            break;
          case 'exit':
            closeSession(current);
            break;
          default:
            line('无法识别「' + esc(args[0]) + '」这条命令。', 'term-error');
            line('输入 <b>help</b> 看看能做什么。', 'term-dim');
        }
      }
      function execute(value) {
        if (!value.trim()) return;
        const history = current.history;
        history.push(value); if (history.length > 150) history.shift();
        current.index = history.length; current.draft = ''; cycle = null; input.value = '';
        run(value); scroll.scrollTop = scroll.scrollHeight;
        if (WM.activeWin() === ctx.win && !Win.isLocked()) input.focus();
      }
      function complete() {
        if (!cycle) {
          const parts = input.value.trimStart().split(/\s+/), stem = parts.pop().toLowerCase();
          const prefix = parts.length ? parts.join(' ')+' ' : '';
          const args = { open:Object.keys(Win.apps),cat:Object.keys(SITE.terminalFiles),type:Object.keys(SITE.terminalFiles),theme:['dark','light','auto'] };
          const source = !prefix ? Object.keys(commands) : args[parts[0]];
          if (!Array.isArray(source)) return false;
          const items = source.filter(k => k.startsWith(stem));
          if (!items.length) return false;
          cycle = {items,prefix,i:-1};
        }
        cycle.i = (cycle.i+1)%cycle.items.length;
        input.value = cycle.prefix + cycle.items[cycle.i];
        if (cycle.items.length === 1) { input.value += ' '; cycle = null; }
        return true;
      }
      input.oninput = () => { cycle = null; current.index = current.history.length; };
      input.onkeydown = e => {
        if (e.isComposing || e.keyCode === 229) return;
        const h = current.history;
        if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && input.value.trim()) { if (!complete()) return; }
        else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          if (current.index === h.length) current.draft = input.value;
          current.index = Math.max(0,Math.min(h.length,current.index+(e.key === 'ArrowUp' ? -1 : 1)));
          input.value = h[current.index] ?? current.draft; cycle = null;
        } else if (e.key === 'Escape') { cycle = null; input.value = ''; current.index = h.length; }
        else return;
        e.preventDefault();
      };
      $('.term-input-row').onsubmit = e => { e.preventDefault(); execute(input.value); };
      $('.term-newtab').onclick = newSession;
      $('#termHistory').onclick = () => { const draft = input.value; run('history'); scroll.scrollTop = scroll.scrollHeight; input.value = draft; input.focus(); };
      $('#termClear').onclick = () => { out.replaceChildren(); input.focus(); };
      scroll.onclick = e => {
        const button = e.target.closest('[data-cmd]');
        if (button) {
          const cmd = button.dataset.cmd;
          if (button.closest('.term-shortcuts') && !input.value) execute(cmd);
          else { cycle = null; input.value = cmd; input.focus(); }
        } else if (!window.getSelection().toString()) input.focus();
      };
      newSession();
    }
  });
})();
