/* Insights 电脑 App 版（≥1080px）：左栏固定、中间办事、右边停靠详情，整页不滚动，只有栏内滚动。
   手机和窄窗口完全不走这里。默认开；这台设备想用回原来的版面：网址后面加 ?desk=0（?desk=1 恢复）。
   这里只管摆放：数据、保存、按钮的逻辑都还在 index.html / work.js / money.js 里。 */
(() => {
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const u = /[?&]desk=([01])/.exec(location.search); if (u) ls.set('insights:desk', u[1]);
  const wide = matchMedia('(min-width:1080px)');
  if (ls.get('insights:desk') === '0') return;
  if (!wide.matches) { wide.addEventListener('change', () => location.reload()); return; }
  document.documentElement.classList.add('dk');
  wide.addEventListener('change', () => location.reload());   // 窗口缩窄到平板宽度：回原来的版面
  // ── 外观：白天浅灰、晚上深灰，跟电脑走；也可以在左下角「⋯」里固定。色值见 gray.css ──
  const H = document.documentElement, sys = matchMedia('(prefers-color-scheme: light)'), LOOK = [['', '自动'], ['l', '浅灰'], ['d', '深灰'], ['k', '黑']];
  const look = () => { const v = ls.get('insights:dklook') || '', g = v === 'k' ? '' : v === 'l' || (!v && sys.matches) ? 'gl' : 'gd'; H.classList.toggle('gy', !!g); H.classList.toggle('gl', g === 'gl'); H.classList.toggle('gd', g === 'gd'); H.classList.toggle('lt', g === 'gl');
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = g === 'gl' ? '#bababa' : g ? '#414141' : '#0b0b0b'; if (PL.f) skin(); };
  const G = new Proxy({}, { get: (_, k) => window.__ins[k] }), $ = s => document.querySelector(s), esc = x => G.esc(x);
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = { work: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3.5v3M15 3.5v3"/>', hp: '<circle cx="12" cy="8.5" r="3.8"/><path d="M5 19.5c1.2-3.6 4-5.2 7-5.2s5.8 1.6 7 5.2"/>', feed: '<path d="M3.5 12h4l2.5-6.5 4 13 2.5-6.5h4"/>', lib: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>', orders: '<path d="M6.5 3.5h11v17l-2.75-1.6L12 20.5l-2.75-1.6L6.5 20.5z"/><path d="M9.5 8.5h5M9.5 12h5"/>', money: '<rect x="3.5" y="6" width="17" height="13" rx="3"/><path d="M3.5 10h17M15.5 14.5h2"/>', listen: '<path d="M4.5 15v-3a7.5 7.5 0 0 1 15 0v3"/><rect x="3.5" y="14" width="4" height="6" rx="1.6"/><rect x="16.5" y="14" width="4" height="6" rx="1.6"/>', rlib: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2"/>', rec: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/>', home: '<path d="M4 11l8-6.5 8 6.5v8.5H4z"/>', price: '<path d="M4 12.5V4.5h8l8 8-8 8z"/><path d="M8.2 8.7h.01"/>', beat: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>', survey: '<rect x="5" y="4" width="14" height="16" rx="3"/><path d="M9 9h6M9 13h6M9 17h3"/>' };

  // ── 滚动位置：重画前记下每一栏滚到哪，重画后放回去 ──
  let pos = {}, last = '', add = false, wv = ls.get('insights:wkview') || 'cal', osel = 0, arch = false;
  const DOCK = '#pj,#hst', drafts = () => { try { return JSON.parse(sessionStorage.getItem('insights:dkdraft')) || {}; } catch (e) { return {}; } }, ss = d => { try { sessionStorage.setItem('insights:dkdraft', JSON.stringify(d)); } catch (e) {} };
  addEventListener('pagehide', () => { const el = document.querySelector('#pj'); if (el && el._keep && !el.classList.contains('out')) { const d = drafts(); d[el.dataset.slug] = el._keep; ss(d); } });
  const DK = window.DK = {
    modal: '.up:not(#pj):not(#hst)',
    pre(tab) {
      pos = {}; if (tab === last) document.querySelectorAll('[data-pane]').forEach(e => { pos[e.dataset.pane] = e.scrollTop; });
      else { arch = false; DK.stash(); document.querySelectorAll(DOCK).forEach(e => e.remove()); if (PL.on) plHide(); last = tab; }
    },
    // 右边的项目改了没保存就点了别处：先替他记着（只在这个窗口里），再打开那个项目时字还在
    stash(next) {
      const el = $('#pj'); if (!el || !el._keep || el.classList.contains('out') || el.dataset.slug === next) return;
      const d = drafts(); d[el.dataset.slug] = el._keep; ss(d); G.toast('《' + el.querySelector('.pjh span').textContent + '》的改动还没保存，再点开它就能接着改', 4000);
    },
    draft(slug) { const d = drafts(), v = d[slug]; if (v) { delete d[slug]; ss(d); } return v; },
    lay(tab) {
      const top = $('.top'), side = $('#side'), page = $('.dk-page');
      // 左栏：图标 + 底部的铃铛、更多
      side.insertAdjacentHTML('afterbegin', '<div class="dk-brand"><svg class="dao" viewBox="7 2 266 71.5" role="img" aria-label="DAO"><path d="M7.4 72L7.4 3.2L47.4 3.2Q60.2 3.2 69.5 7.2Q78.8 11.2 83.8 18.9Q88.8 26.6 88.8 37.6Q88.8 48.6 83.8 56.3Q78.8 64 69.5 68Q60.2 72 47.4 72ZM32.1 54.9L45.9 54.9Q50 54.9 53.2 53.7Q56.4 52.5 58.7 50.3Q61 48.2 62.2 45.2Q63.4 42.3 63.4 38.7L63.4 36.3Q63.4 32.7 62.2 29.8Q61 26.9 58.7 24.8Q56.4 22.6 53.2 21.4Q50 20.3 45.9 20.3L32.1 20.3Z M88.1 72L121.4 3.2L148.6 3.2L181.9 72L155.4 72L151.3 62.9L117.6 62.9L113.6 72ZM125.1 45.8L143.8 45.8L139 34.2Q138.7 33.4 138.2 32Q137.7 30.7 137.1 29Q136.5 27.3 136 25.6Q135.4 23.9 134.9 22.5L134.2 22.5Q133.6 24.2 132.8 26.4Q132 28.6 131.2 30.7Q130.5 32.8 129.9 34.2Z M227.1 73.2Q213 73.2 202.7 68.9Q192.4 64.6 186.8 56.6Q181.2 48.7 181.2 37.6Q181.2 26.5 186.8 18.5Q192.4 10.5 202.7 6.2Q213 2 227.1 2Q241.3 2 251.6 6.2Q261.8 10.5 267.4 18.5Q273 26.5 273 37.6Q273 48.7 267.4 56.6Q261.8 64.6 251.6 68.9Q241.3 73.2 227.1 73.2ZM227.1 56.1Q231.8 56.1 235.6 54.8Q239.4 53.6 242.1 51.2Q244.8 48.9 246.2 45.7Q247.6 42.5 247.6 38.7L247.6 36.3Q247.6 32.5 246.2 29.3Q244.8 26.2 242.1 23.9Q239.4 21.6 235.6 20.3Q231.8 19.1 227.1 19.1Q222.4 19.1 218.6 20.3Q214.8 21.6 212.1 23.9Q209.4 26.2 208 29.3Q206.6 32.5 206.6 36.3L206.6 38.7Q206.6 42.5 208 45.7Q209.4 48.9 212.1 51.2Q214.8 53.6 218.6 54.8Q222.4 56.1 227.1 56.1Z"/></svg><span>Insights</span></div>');
      side.querySelectorAll('[data-t2]').forEach(b => b.insertAdjacentHTML('afterbegin', svg(IC[b.dataset.t2] || '')));
      const foot = document.createElement('div'); foot.className = 'dk-foot'; ['#nfb', '#mfb', '#mmenu'].forEach(s => foot.append($(s)));
      const wrap = document.createElement('div'); wrap.className = 'dk-side'; side.before(wrap); wrap.append(side, foot);
      const bv = $('.bv'); if (bv) $('#mmenu').append(bv);
      const pop = document.createElement('div'); pop.className = 'dk-pop'; pop.append($('#nbar'), $('#lout')); wrap.after(pop);
      // 这几页内容本来是一长列：分成左右两栏，各滑各的
      const cut = { hp: x => /^共享给/.test(x.textContent) || x.matches('details[data-h=more]'), price: x => /^最近访问/.test(x.textContent), home: x => x.matches('details') }[tab], box = tab === 'hp' ? page.querySelector('.hw') : page;
      if (cut && box) { const c = [...box.children], i = c.findIndex(cut); if (i > 0) { const g = document.createElement('div'); g.className = 'dk-cols dk-two'; g.innerHTML = '<section data-pane="s1"></section><section data-pane="s2"></section>'; g.children[0].append(...c.slice(0, i)); g.children[1].append(...c.slice(i)); page.append(g); if (box !== page) { g.classList.add('hw'); box.remove(); } } }
      // 顶栏：页名 + 这一页的开关 + 全局「＋」
      const tools = page.querySelector('.dk-tools'); if (tools) top.append(tools);
      const seg = $('#seg'); if (seg) top.append(seg);
      const mm = $('#mmenu'); if (mm) { const v = ls.get('insights:dklook') || '', w = document.createElement('div'); w.className = 'dk-look'; w.innerHTML = '<small>外观</small><div class="seg" role="group" aria-label="外观">' + LOOK.map(([k, t]) => `<button type="button" data-lk="${k}" class="${k === v ? 'on' : ''}" aria-pressed="${k === v}">${t}</button>`).join('') + '</div>'; mm.prepend(w);
        w.onclick = e => { const b = e.target.closest('[data-lk]'); if (!b) return; ls.set('insights:dklook', b.dataset.lk); w.querySelectorAll('button').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); look(); }; }
      const ha = $('#hwAdd'); if (ha) { ha.className = 'dk-tb'; ha.textContent = '加歌给 HanP'; top.append(ha); }
      top.insertAdjacentHTML('beforeend', `<div class="dk-add"><button type="button" id="dkAdd" aria-label="新建" aria-expanded="${add}" title="新建">${svg('<path d="M12 5v14M5 12h14"/>')}</button><div class="dk-menu" id="dkMenu"${add ? '' : ' hidden'}><button type="button" data-da="money">记一笔</button><button type="button" id="upOpen">上传审听版本</button><button type="button" id="lNew">新项目</button><button type="button" id="lDemo">压缩包出 Demo</button></div></div>`);
      document.querySelectorAll('[data-pane]').forEach(e => { if (pos[e.dataset.pane]) e.scrollTop = pos[e.dataset.pane]; });
      document.querySelectorAll('[data-dkp]').forEach(b => b.onclick = e => { if (e.target.closest('[data-hs]')) return; G.openHist(b.dataset.dkp); });
      document.querySelectorAll('[data-dko]').forEach(b => b.onclick = () => { osel = +b.dataset.dko; pos = {}; G.render(); });
      document.querySelectorAll('[data-dkv]').forEach(b => b.onclick = () => { wv = b.dataset.dkv; ls.set('insights:wkview', wv); G.render(); });
      const fb = $('#dkFilt'); if (fb) fb.onclick = () => { const m = $('#dkFm'); m.hidden = !m.hidden; fb.setAttribute('aria-expanded', !m.hidden); };
      document.querySelectorAll('[data-dkl]').forEach(b => b.onclick = () => { arch = b.dataset.dkl === 'arch'; ls.set('insights:dklib', arch ? 'board' : b.dataset.dkl); pos = {}; G.render(); });
      const fx = $('#dkFx'); if (fx) fx.onclick = () => { ls.set('insights:libkind', ''); ls.set('insights:libart', ''); G.render(); };
      mark();
    },
    // 自动更新之后：停靠着的项目如果在别的设备上改过，就用新的重画；正在填就先不动
    fresh(L) {
      const el = $('#pj'); if (!el || !el.dataset.snap || el.classList.contains('out') || $(DK.modal) || el.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)
        || [...el.querySelectorAll('.fee input,textarea')].some(i => i.value !== i.defaultValue)) return;
      const p = L.projects.find(x => x.slug === el.dataset.slug); if (p && JSON.stringify(p) !== el.dataset.snap) G.openProject(p.slug);
    },

    // ── 工作：左边日历（样子不变），右边今天要做的；点某一天，右边换成那一天 ──
    work(w) {
      const owe = new Map(); w.owe.forEach(o => owe.set(w.norm(o.title), (owe.get(w.norm(o.title)) || 0) + o.left));
      const seen = new Set();
      const row = it => { const k = w.norm(it.name), o = owe.get(k), p = pjOf(it); if (o) seen.add(k);
        const r = it.state === 'me' ? (it.due || it.stage) : it.stage + (it.wait ? ' · ' + it.wait + ' 天' : '');
        return `<${p ? 'button type="button" data-dks="' + esc(p.slug) + '" data-dkt="' + esc(it.t.slug) + '"' : 'a target="_blank" rel="noopener" href="' + esc(it.url || it.notion || '#') + '"'} class="dk-row">${cov(p, it.t)}<span><b>${esc(it.name)}</b><small>${esc([it.artist, o ? '差 ' + w.yen(o) : ''].filter(Boolean).join(' · '))}</small></span><em class="${it.warn || it.nudge || /今天|逾期/.test(it.due || '') ? 'hot' : ''}">${esc(r)}</em></${p ? 'button' : 'a'}>`; };
      const t = w.me[0], tp = t && pjOf(t); let right;
      if (w.dayBox) right = `<div class="dk-back"><button type="button" id="dkBack">${svg('<path d="M15 5l-7 7 7 7"/>')}今天要做的</button></div>${w.dayBox}`;
      else {
        const now = t ? `<${tp ? 'button type="button" data-dks="' + esc(tp.slug) + '" data-dkt="' + esc(t.t.slug) + '"' : 'a target="_blank" rel="noopener" href="' + esc(t.url || t.notion || '#') + '"'} class="dk-now">${cov(tp, t.t)}<span><small>现在做这首</small><b>${esc(t.name)}</b><i>${esc(t.why)}</i></span></${tp ? 'button' : 'a'}>` : '<div class="dk-now none"><span><small>现在</small><b>没有该你动的歌</b><i>球都在别人手里</i></span></div>';
        if (t && owe.has(w.norm(t.name))) seen.add(w.norm(t.name));
        const nx = w.me.slice(1).sort((a, b) => (a.dl || '9').localeCompare(b.dl || '9') || b.score - a.score),
          // 同一张专辑只先露一首，最多 6 首；快到期的一定露出来，其余收在下面
          al = new Set(), gid = x => { const p = pjOf(x); return p && p.tracks.length > 1 ? p.slug : x.album || ''; }, top = [], more = []; if (t && gid(t)) al.add(gid(t));
        nx.forEach(x => { const g = gid(x), hot = x.warn || /今天|明天|逾期/.test(x.due || ''); if (hot || (top.length < 6 && !(g && al.has(g)))) top.push(x); else more.push(x); if (g) al.add(g); });
        const next = top.map(row).join('') + (more.length ? `<details class="dk-more" data-hf="dknext"${ls.get('insights:hf:dknext') === '1' ? ' open' : ''}><summary>还有 ${more.length} 首</summary>${more.map(row).join('')}</details>` : ''), wait = w.others.map(row).join('');
        const un = [...owe].filter(([k]) => !seen.has(k)).map(([k, v]) => { const x = w.all.find(y => w.norm(y.name) === k); return x ? row(x) : ''; }).join('');
        right = now + (next ? `<h3>接下来<span>${w.me.length - 1}</span></h3>${next}` : '') + (wait ? `<h3>等别人<span>${w.others.length}</span></h3>${wait}` : '') + (un ? `<h3>还没收完款</h3>${un}` : '')
          + (w.sh.length ? `<details class="dk-more" data-hf="dkshelf"${ls.get('insights:hf:dkshelf') === '1' ? ' open' : ''}><summary>搁置的 ${w.sh.length}</summary>${w.sh.map(row).join('')}</details>` : '');
      }
      const seg = `<div class="dk-tools"><div class="seg">${[['cal', '日历'], ['num', '数字']].map(([k, n]) => `<button type="button" data-dkv="${k}" class="${wv === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>`;
      if (wv === 'num') return seg + `<div class="dk-cols dk-num"><section data-pane="w1"><h2>本周和本月</h2>${w.bar}${w.numBody.replace('class="wk-h"', 'class="wk-h dk-gone"').split('<div class="wk-h dk-gone"')[0]}${w.rpt}</section><section data-pane="w2"><h2>${w.isNow ? '本月' : w.M + 1 + ' 月'}收入</h2>${'<div class="wk-h"' + (w.numBody.split('<div class="wk-h"')[1] || '')}</section>${w.albums ? `<section data-pane="w3"><h2>专辑进度</h2>${w.albums}</section>` : ''}</div>`;
      return seg + `<div class="dk-cols dk-work"><section class="dk-calw" data-pane="w1">${w.hero}${w.cal}</section><section class="dk-do" data-pane="w2">${right}</section></div>`;
    },
    bindWork(o) {
      const bk = $('#dkBack'); if (bk) bk.onclick = o.clearDay;
      document.querySelectorAll('[data-dks]').forEach(b => b.onclick = e => openCard(b.dataset.dks, !!e.target.closest('.lc'), b.dataset.dkt));
    },

    // ── 项目：按「球在谁手里」分三栏，点一个在右边停靠打开，列表不会被盖住 ──
    // 筛着的时候写明「只看什么」，旁边一键取消；已归档这些不常看的收进「归档」
    libTools: (on, bar, filt) => `<div class="dk-tools"><button type="button" class="dk-tb${filt ? ' on' : ''}" id="dkFilt" aria-expanded="false">${filt ? '只看 ' + esc(filt) : '筛选'}</button>${filt ? `<button type="button" class="dk-tb" id="dkFx">看全部</button>` : ''}<div class="dk-menu dk-fm" id="dkFm" hidden>${bar}</div><div class="seg"><button type="button" data-dkl="board" class="${on && !arch ? 'on' : ''}">在做的</button><button type="button" data-dkl="grid" class="${on ? '' : 'on'}">封面</button><button type="button" data-dkl="arch" class="${on && arch ? 'on' : ''}">归档</button></div></div>`,
    board(c) {
      const by = {}; c.act.forEach(p => { const k = c.stgOf(p); (by[k] = by[k] || []).push(p); });
      const due = p => { const x = c.ndtOf(p).dl; if (!x || p.archived) return ''; const n = -c.dayN(x); return `<em class="${n <= 1 ? 'hot' : ''}">${n < 0 ? '逾期 ' + -n + ' 天' : n === 0 ? '今天' : n === 1 ? '明天' : n + ' 天'}</em>`; };
      const row = p => `<button type="button" class="lcard dk-row" data-p="${c.esc(p.slug)}">${c.coverOf(p)}<span><b>${c.esc(p.title)}</b><small>${c.esc(p.artist || '未填歌手')}${p.tracks.length > 1 ? ' · ' + p.tracks.length + ' 首' : ''}</small></span>${p.deliv && !p.archived ? `<em>${c.dleft(p) ? c.dleft(p) + ' 天后归档' : '今天归档'}</em>` : due(p)}${p.deliv || p.archived ? '' : `<span class="lsnz" role="button" tabindex="0" data-snz="${c.esc(p.slug)}">${c.laterOf(p) ? c.dayLabel(c.laterOf(p)) : '排日子'}</span>`}</button>`;
      const shut = new Set(JSON.parse(ls.get('insights:stgshut') || '[]'));
      const grp = n => by[n] ? `<div class="stg${shut.has(n) ? ' shut' : ''}" data-sg="${n}" style="--c:${c.STGC[n]}"><div class="sgh"><button type="button" class="sgt" aria-expanded="${!shut.has(n)}"><i></i>${n}<span>${by[n].length}</span></button><button type="button" class="sgo">只看</button></div><div class="sgb"><div>${by[n].map(row).join('')}</div></div></div>` : '';
      const mine = ['修改中', '混音中', '音频编辑中', '录音中', '待录音', '准备中'], wait = ['待审听', '等素材'], rest = ['改天做', '其他'];
      const cnt = a => a.reduce((s, n) => s + (by[n] || []).length, 0), sec = (n, a) => cnt(a) ? `<h2>${n}<span>${cnt(a)}</span></h2>${a.map(grp).join('')}` : '';
      if (arch) {   // 归档：已归档的、处理过的审听申请、没归进项目的歌
        const side = (c.pend ? '' : c.reqs) + (c.loose.length ? `<h2 class="${c.reqs && !c.pend ? 'mt' : ''}">没归进项目的歌<span>${c.loose.length}</span></h2>${c.loose.map(x => `<a class="dk-row" href="${c.esc(x.url)}" target="_blank" rel="noopener">${cov(null, x)}<span><b>${c.esc(x.title)}</b><small>${c.esc(x.artist || '')}</small></span><em>${x.versions ? '' : '还没有版本'}</em></a>`).join('')}` : '');
        return `<div class="dk-cols dk-lib n2"><section data-pane="a1"><h2>已归档<span>${c.arch.length}</span></h2><div class="dk-arch">${c.arch.map(row).join('') || '<div class="dk-empty">没有</div>'}</div></section>${side ? `<section data-pane="a2">${side}</section>` : ''}</div>`;
      }
      // 空的栏不占地方：有几栏排几栏
      const done = c.dlv.length ? `<h2 class="${cnt(rest) ? 'mt' : ''}">已交付<span>${c.dlv.length}</span></h2>${c.dlv.map(row).join('')}` : '';
      const cols = [(c.pend ? c.reqs : '') + sec('该我做', mine), sec('等客户', wait), sec('先放着', rest) + done].filter(Boolean);
      if (!cols.length) return `<div class="dk-none"><b>${c.flt ? '没有符合筛选的项目' : '现在没有在做的项目'}</b></div>`;
      return `<div class="dk-cols dk-lib n${cols.length}">${cols.map((x, i) => `<section data-pane="l${i + 1}">${x}</section>`).join('')}</div>`;
    },

    // ── 订单：左边一单一行，右边看这一单 ──
    order(list) { if (!list.some(o => o.id === osel)) { const o = list.find(x => !x.cancelled && !G.isDone(x)) || list[0]; osel = o ? o.id : 0; } return list.filter(o => o.id === osel); },
    orderList(list) { this.order(list);
      return `<div class="dk-list" data-pane="o1">${list.map(o => { const st = G.stepsOf(o), k = Math.min(o.stage || 0, st.length - 1); return `<button type="button" class="dk-row${o.id === osel ? ' on' : ''}" data-dko="${o.id}"><span><b>${esc(o.song || o.name)}</b><small>#${o.id} ${esc(o.name)}</small></span><em class="${!o.cancelled && !k ? 'hot' : ''}">${o.cancelled ? '已取消' : G.SNAME[st[k]]}<small>${o.total != null ? G.money(o.total, o.cur) : ''}</small></em></button>`; }).join('')}</div>`; },

    // ── 动态：左边「谁来过」，点一个人右边停靠他的访问历史 ──
    people(all, KN, note) {
      const m = new Map();
      all.forEach(x => { const l = x.k === 'listen' ? (x.f.g ? x.f.g[0].lid : (x.f.ev || x.f.acc).lid) : x.lid; if (!l) return; const n = note(l), nm = (n && (n.name || n.self)) || '', id = nm ? 'n' + nm.toLowerCase() : l; let o = m.get(id); if (!o) m.set(id, o = { l, nm, ts: x.ts, c: {} }); o.c[x.k] = (o.c[x.k] || 0) + 1; });
      const now = Date.now();
      return `<div class="dk-list" data-pane="f1"><h2>谁来过<span>${m.size}</span></h2>${[...m.values()].sort((a, b) => b.ts - a.ts).slice(0, 60).map(o => `<button type="button" class="dk-row" data-dkp="${esc(o.l)}"><i class="av">${esc((o.nm || o.l).slice(0, 2))}</i><span><b>${esc(o.nm || '访客 ' + o.l)}</b><small>${Object.keys(o.c).sort((a, b) => o.c[b] - o.c[a]).slice(0, 3).map(k => (KN[k] || k) + ' ' + o.c[k]).join(' · ')}</small></span><em>${G.when(o.ts, now).replace(/^今天 /, '')}</em></button>`).join('')}</div>`;
    },
  };

  // ── 右边放歌：把你自己手机上那页审听（放歌、进度、收款、客户评价）放进右边一栏，不离开 Insights ──
  // 整页放在 iframe 里，读写都还是审听页自己的；换到别的页或关掉面板时，正在放的继续放，左下角留一条小播放条
  const PL = { slug: '', p: '', on: false, el: null };
  const plApi = () => { try { return PL.f.contentWindow.cuP || null; } catch (e) { return null; } };
  const plPlaying = () => { const a = plApi(); return !!(a && a.a && !a.a.paused && !a.a.ended); };
  const trackOf = s => { if (G.LIB) for (const p of G.LIB.projects) { const t = p.tracks.find(x => x.slug === s); if (t) return [p, t]; } return [null, null]; };
  // 放歌面板在两种灰里都用深灰（像播放器嵌在右边），黑色外观保持原样
  const SKIN = () => '#cvBtn,#cuSideBtn,.pjb{display:none!important}html{background:' + (H.classList.contains('gy') ? '#484848' : '#111113') + '!important}' + (H.classList.contains('gy') ? ':root{--bg:#484848;--bg-2:#525252;--fill:#525252;--fill-2:#5a5a5a;--fill-3:#626262;--hair:rgba(255,255,255,.17);--text:#f2f2f2;--text-2:#e2e2e2;--text-3:#d2d2d2;--red:#ffccc6;--ink:#1c1c1c;--pearl:#f0f0f0}body{background:#484848!important}' : '');
  const skin = () => { try { const d = PL.f.contentDocument, st = d.getElementById('dkSkin'); if (st) st.textContent = SKIN(); } catch (e) {} };
  function plOpen(slug, o = {}) {
    const [p, t] = trackOf(slug); DK.stash(); document.querySelectorAll(DOCK).forEach(e => e.remove());
    if (!PL.el) {
      PL.el = document.createElement('div'); PL.el.id = 'dkp'; PL.el.setAttribute('role', 'region'); PL.el.setAttribute('aria-label', '试听');
      PL.el.innerHTML = '<div class="dkp-h"><b></b><div class="seg"><button type="button" class="on">试听</button><button type="button" id="dkpS">项目设置</button></div><button type="button" id="dkpX">关闭</button></div><div class="dkp-t"></div>';
      document.body.append(PL.el);
      PL.el.querySelector('#dkpX').onclick = plHide;
      PL.el.querySelector('#dkpS').onclick = () => { const s = PL.p; plHide(); G.openProject(s); };
      PL.el.querySelector('.dkp-t').onclick = e => { const b = e.target.closest('[data-pt]'); if (b) plOpen(b.dataset.pt, { play: plPlaying() }); };
    }
    PL.p = p ? p.slug : ''; PL.on = true; PL.el.classList.remove('off');
    PL.el.querySelector('.dkp-h b').textContent = p ? p.title : t ? t.title : '试听'; PL.el.querySelector('#dkpS').hidden = !p;
    const T = PL.el.querySelector('.dkp-t'), ts = p ? p.tracks : []; T.hidden = ts.length < 2;
    T.innerHTML = ts.length < 2 ? '' : ts.map(x => `<button type="button" data-pt="${esc(x.slug)}" class="${x.slug === slug ? 'on' : ''}"${x.versions ? '' : ' disabled title="还没有版本"'}>${esc(x.title)}</button>`).join('');
    const cur = T.querySelector('.on'); if (cur) cur.scrollIntoView({ inline: 'center', block: 'nearest' });
    if (p) { ls.set('insights:dklast:' + p.slug, slug); const k = 'review:pj:' + p.slug; if (/^\d{4}$/.test(p.pass || '') && ls.get(k) !== p.pass) ls.set(ls.get(k) ? k + ':last' : k, p.pass); }   // 你自己设的项目密码，省得在这里再输一遍
    if (PL.slug !== slug || o.at) {   // 换一首 = 换一个新的 iframe（只改 # 后面不会重读）
      PL.slug = slug; PL.n = 0; if (PL.f) PL.f.remove();
      if (!o.at) try { sessionStorage.setItem('review:quick', JSON.stringify({ s: slug, play: false, y: 0 })); } catch (e) {}   // 和切歌一样：不放开场动画，直接进
      const f = PL.f = document.createElement('iframe'), old = slug === 'wubu'; f.title = '试听'; f.allow = 'autoplay; fullscreen; web-share'; f.className = 'wait';
      f.src = '/chefdao/review/' + (old ? 'wubu' : 's') + '/?dk=1' + (o.at ? '&at=' + encodeURIComponent(o.at) : '') + (old ? '' : '#' + slug); f.addEventListener('load', () => plLoaded(f)); PL.el.append(f);
    }
    if (o.play) plPlay(slug, 0);
    sync();
  }
  const plPlay = (slug, n) => { if (PL.slug !== slug || n > 80) return; const a = plApi(); if (a && a.song && a.song.slug === slug && a.ready()) { if (!plPlaying()) a.toggle(); setTimeout(mini, 80); } else setTimeout(() => plPlay(slug, n + 1), 250); };
  function plLoaded(f) {
    if (f !== PL.f) return; f.className = ''; let d; try { d = f.contentDocument; } catch (e) {} if (!d) return;
    const st = d.createElement('style'); st.id = 'dkSkin'; st.textContent = SKIN(); d.documentElement.append(st);
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && !/INPUT|TEXTAREA|SELECT/.test((d.activeElement || {}).tagName)) plHide(); });
    if (PL.n++) G.reload();   // 在里面改了进度这类会整页重读：外面的列表跟着更新
  }
  function plHide() { PL.on = false; if (PL.el) { PL.el.classList.add('off'); if (!plPlaying()) plStop(); } sync(); }
  function plStop() { if (PL.el) { PL.el.remove(); PL.el = PL.f = null; } PL.slug = ''; PL.on = false; sync(); }
  // 播放器里「上一首 / 下一首」走这里，就在右边换
  window.cuNav = (url, push, o = {}) => { const s = slugOf(url); if (s) plOpen(s, { play: o.play }); else window.open(url, '_blank', 'noopener'); };
  const slugOf = url => { let u; try { u = new URL(url, location.href); } catch (e) { return ''; } if (u.origin !== location.origin && u.hostname !== 'cumusic.work') return ''; const m = /^\/chefdao\/review\/(s|wubu)\/$/.exec(u.pathname); return !m ? '' : m[1] === 'wubu' ? 'wubu' : (u.hash.slice(1) || u.searchParams.get('s') || '').replace(/[^a-z0-9]/g, ''); };
  // 小播放条
  let mb = null, ms = '';
  function mini() {
    const a = PL.el && !PL.on ? plApi() : null; document.documentElement.classList.toggle('dk-mini', !!a);
    if (!a) { if (mb) { mb.remove(); mb = null; ms = ''; } return; }
    const [p, t] = trackOf(PL.slug), on = plPlaying(), s = PL.slug + on; if (s === ms) return; ms = s;
    if (!mb) { mb = document.createElement('div'); mb.id = 'dkMini'; document.body.append(mb); mb.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m === 'pp') { const x = plApi(); if (x) x.toggle(); setTimeout(mini, 60); } else if (b.dataset.m === 'x') plStop(); else plOpen(PL.slug); }; }
    mb.innerHTML = `<button type="button" data-m="open" title="回到这首">${cov(p, t)}<b>${esc((t || {}).title || '')}</b></button><button type="button" data-m="pp" aria-label="${on ? '暂停' : '播放'}">${svg(on ? '<path d="M9 6v12M15 6v12"/>' : '<path d="M8.5 6l9 6-9 6z" fill="currentColor"/>')}</button><button type="button" data-m="x" aria-label="停止">${svg('<path d="M7 7l10 10M17 7L7 17"/>')}</button>`;
  }
  setInterval(() => { if (PL.el) mini(); }, 500);
  // 从列表点开：有版本就放歌，还没上传版本的打开项目设置
  const openCard = (slug, play, tr) => { const p = G.LIB && G.LIB.projects.find(x => x.slug === slug); if (!p) return; const last = ls.get('insights:dklast:' + slug), ok = p.tracks.filter(t => t.versions), t = ok.find(x => x.slug === tr) || (tr ? null : ok.find(x => x.slug === last) || ok[0]); if (t) plOpen(t.slug, { play }); else { plHide(); G.openProject(slug); } };
  DK.card = openCard;
  addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || e.target.closest('#pj .pjlink')) return;
    const a = e.target.closest('a[href],.cmr[data-go]'); if (!a || (!a.matches('a') && e.target.closest('a,button'))) return;
    const url = a.dataset.go || a.href, s = slugOf(url); if (!s) return;
    e.preventDefault(); e.stopImmediatePropagation(); const at = new URL(url, location.href).searchParams.get('at'); plOpen(s, { at });
  }, true);
  addEventListener('keydown', e => { if (e.code !== 'Space' || !PL.el || /INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A/.test((e.target && e.target.tagName) || '')) return; const a = plApi(); if (a && a.ready()) { e.preventDefault(); a.toggle(); setTimeout(mini, 60); } });
  const sync = () => { const h = document.documentElement, was = h.classList.contains('dk-open'), now = !!$(DOCK) || PL.on; h.classList.toggle('dk-open', now); if (was !== now) setTimeout(() => dispatchEvent(new Event('resize')), 340);   // 中间变窄 / 变宽：日历方块重新量一次
    mini(); mark(); };
  // 这首歌属于审听系统里的哪个项目
  const pjOf = it => it.t && G.LIB ? G.LIB.projects.find(p => p.tracks.some(t => t.slug === it.t.slug)) : null;
  const cov = (p, t) => { const c = (t && t.cover) || (p && p.cover); return `<i class="lc" style="background-image:url(${c ? esc(G.API + c) : '/chefdao/assets/dao-cover.png'})"></i>`; };
  // 项目详情最上面补一行：进度、截止、最近做过、优先级（原来写在卡片上）
  const info = () => { const el = $('#pj'); if (!el || el.querySelector('.dk-st') || !G.LIB) return; const p = G.LIB.projects.find(x => x.slug === el.dataset.slug), t = el.querySelector('.pjtop'); if (!p || !t) return;
    const x = G.pjInfo(p), md = d => +d.slice(5, 7) + '/' + +d.slice(8, 10), o = [['进度', x.st || '没填'], ['截止', x.dl ? md(x.dl) : '没填'], ['最近做过', x.lw ? md(x.lw) : '还没开工'], x.later ? ['排在', x.later] : ['优先级', x.pri || '没设']];
    const v = p.tracks.some(k => k.versions); if (v) { el.querySelector('.pjh span').insertAdjacentHTML('afterend', '<div class="seg"><button type="button" id="pjPl">试听</button><button type="button" class="on">项目设置</button></div>'); el.querySelector('#pjPl').onclick = () => openCard(p.slug); }
    t.insertAdjacentHTML('beforebegin', `<div class="dk-st">${o.map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div>`); };
  // 右边开着哪个，左边那一行就亮着
  const mark = () => { const h = $('#hst'), l = h && !h.classList.contains('out') ? h.dataset.lid : ''; document.querySelectorAll('[data-dkp]').forEach(b => b.classList.toggle('on', !!l && b.dataset.dkp === l));
    const p = $('#pj'), s = p && !p.classList.contains('out') ? p.dataset.slug : PL.on ? PL.p : ''; document.querySelectorAll('[data-dks],.dk-row[data-p]').forEach(b => b.classList.toggle('on', !!s && (b.dataset.dks || b.dataset.p) === s && (!PL.on || !b.dataset.dkt || b.dataset.dkt === PL.slug))); };
  document.addEventListener('DOMContentLoaded', () => new MutationObserver(() => { const a = document.querySelectorAll(DOCK); if (a.length > 1) [...a].slice(0, -1).forEach(e => e.remove()); if (a.length && PL.on) { PL.on = false; PL.el.classList.add('off'); if (!plPlaying()) plStop(); } info(); sync(); }).observe(document.body, { childList: true }));
  document.addEventListener('click', e => {
    const b = e.target.closest('#dkAdd'), m = $('#dkMenu'); if (m) { add = b ? !add : false; m.hidden = !add; const a = $('#dkAdd'); a.setAttribute('aria-expanded', add); }
    const f = $('#dkFm'); if (f && !f.hidden && !e.target.closest('.dk-tools')) f.hidden = true;
    if (e.target.closest('[data-da="money"]')) { if (G.tab !== 'money') G.go('money'); const i = $('[data-mg]'); if (i) i.focus(); }
  });
  addEventListener('keydown', e => { if (e.key !== 'Escape' || document.querySelector(DK.modal)) return; const x = $('#pjX') || $('#hsX') || (PL.on && $('#dkpX')); if (x && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName)) x.click(); });
  look(); sys.addEventListener('change', look);
})();
