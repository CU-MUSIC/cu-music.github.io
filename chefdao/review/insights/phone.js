/* Insights 手机 App 版：只在手机宽度生效，电脑（desk.js）和平板不走这里。
   只管摆放和手感，数据、保存、算法都还在 index.html / work.js / money.js 里。
   这台设备想用回原来的版面：网址后面加 ?ph=0（?ph=1 恢复）。外观：自动（跟系统）/ 浅色 / 黑色，在右上角「⋯」里改。 */
(() => {
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const u = /[?&]ph=([01])/.exec(location.search); if (u) ls.set('insights:ph', u[1]);
  if (ls.get('insights:ph') === '0' || window.DK) return;
  if (!(matchMedia('(max-width:760px)').matches || Math.min(screen.width, screen.height) < 500)) return;
  const H = document.documentElement, $ = s => document.querySelector(s), G = new Proxy({}, { get: (_, k) => window.__ins[k] }), esc = x => G.esc(x);
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  H.classList.add('ph'); if (navigator.standalone) H.classList.add('edge');

  // ── 外观：跟系统深浅色走，也可以固定 ──
  const sys = matchMedia('(prefers-color-scheme: light)');
  const look = () => { const v = ls.get('insights:look'), lt = v === 'light' || (v !== 'dark' && sys.matches); H.classList.toggle('lt', lt); const m = $('meta[name=theme-color]'); if (m) m.content = lt ? '#f2f1ee' : '#0b0b0c'; };
  look(); sys.addEventListener('change', look);

  const svg = (d, c = '') => `<svg viewBox="0 0 24 24" aria-hidden="true"${c ? ` class="${c}"` : ''}>${d}</svg>`;
  const IC = { more: '<path d="M6 12h.01M12 12h.01M18 12h.01"/>', plus: '<path d="M12 5.5v13M5.5 12h13"/>', filt: '<path d="M5 8h14M8 12.5h8M10.5 17h3"/>', back: '<path d="M14.5 5.5L8 12l6.5 6.5"/>', go: '<path d="M9.5 6.5L15 12l-5.5 5.5"/>',
    listen: '<path d="M4.5 15v-3a7.5 7.5 0 0 1 15 0v3"/><rect x="3.5" y="14" width="4" height="6" rx="1.6"/><rect x="16.5" y="14" width="4" height="6" rx="1.6"/>', rlib: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2"/>', rec: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/>',
    home: '<path d="M4 11l8-6.5 8 6.5v8.5H4z"/>', price: '<path d="M4 12.5V4.5h8l8 8-8 8z"/><path d="M8.2 8.7h.01"/>', beat: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>', survey: '<rect x="5" y="4" width="14" height="16" rx="3"/><path d="M9 9h6M9 13h6M9 17h3"/>',
    bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5h-14z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>', off: '<path d="M12 4v10M7.5 9.5L12 14l4.5-4.5M5 18.5h14"/>', rf: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4"/>', read: '<path d="M5 5.5h6a1.5 1.5 0 0 1 1.5 1.5v12A1.5 1.5 0 0 0 11 17.5H5zM19.5 5.5h-5.5A1.5 1.5 0 0 0 12.5 7"/><path d="M19.5 5.5v12H14a1.5 1.5 0 0 0-1.5 1.5"/>', ko: '<path d="M5 7h9M9.5 4.5V7M17.5 4.5v15M17.5 11H20"/><circle cx="9.5" cy="13" r="3.5"/>',
    up: '<path d="M12 16V5M7.5 9L12 4.5 16.5 9M5 19.5h14"/>', neu: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>', zip: '<rect x="5" y="3.5" width="14" height="17" rx="3"/><path d="M12 4v2M12 8v2M12 12v3"/>' };

  // ── 各页现在看的是哪一块（只记在这次打开里；每次打开都从第一块开始）──
  const ROOTS = ['work', 'hp', 'feed', 'lib', 'money', 'orders'];
  const S = { work: 'cal', lib: 'act', feed: 'who', orders: 'on' }; let osel = 0, fopen = false, from = 'work', lastTab = '', anim = 0;
  const seg = (k, a, on) => `<div class="seg subseg ph-seg" role="tablist">${a.map(([v, n]) => `<button type="button" role="tab" data-ph="${k}:${v}" class="${v === on ? 'on' : ''}" aria-selected="${v === on}">${n}</button>`).join('')}</div>`;
  const go = (k, v) => {
    const order = { work: ['cal', 'do', 'hp'], lib: ['act', 'dlv', 'arch'], feed: ['who', 'all'], orders: ['on', 'done', 'all'] }[k], cur = k === 'work' && G.tab === 'hp' ? 'hp' : S[k];
    anim = Math.sign(order.indexOf(v) - order.indexOf(cur)); if (!anim) return;
    if (k === 'work') { if (v !== 'hp') S.work = v; const t = v === 'hp' ? 'hp' : 'work'; if (G.tab !== t) { G.go(t); return; } } else S[k] = v;
    G.render(); scrollTo(0, 0);
  };

  // ── 列表的一行：封面 + 名字 + 一句话，右边最要紧的一个数 ──
  const cov = (p, t) => { const c = (t && t.cover) || (p && p.cover); return `<i class="ph-cv" style="background-image:url(${c ? esc(G.API + c) : '/chefdao/assets/dao-cover.png'})"></i>`; };
  const row = o => `<div class="ph-row"><${o.href ? `a href="${esc(o.href)}"${o.out ? ' target="_blank" rel="noopener"' : ''}` : 'button type="button"'} class="ph-m" ${o.at || ''}>${o.pic || ''}<span class="ph-tx"><b>${esc(o.t)}</b>${o.s ? `<small>${o.dot ? `<i class="ph-dot" style="background:${o.dot}"></i>` : ''}${esc(o.s)}</small>` : ''}</span>${o.r || o.r2 ? `<span class="ph-rt${o.hot ? ' hot' : ''}"><em>${esc(o.r || '')}</em>${o.r2 ? `<small>${esc(o.r2)}</small>` : ''}</span>` : ''}${o.chev ? svg(IC.go, 'ph-ch') : ''}</${o.href ? 'a' : 'button'}>${o.x || ''}</div>`;
  const group = (n, k, rows) => rows.length ? `<h2 class="ph-h">${n}${k == null ? '' : `<span>${k}</span>`}</h2><div class="ph-card">${rows.join('')}</div>` : '';
  const yen = x => '¥' + Math.round(x).toLocaleString('en-US');
  const owed = p => { const f = p.fee; if (!f) return 0; const s = a => (a || []).reduce((t, x) => t + (+x[1] || 0), 0); return Math.max(0, (f.nt && f.snap ? +f.snap[1] || 0 : 0) + s(f.items) - s(f.pays)); };
  const url = p => { const ok = p.tracks.filter(t => t.versions); return !ok.length ? '' : p.tracks.length > 1 ? p.url : ok[0].url; };   // 一首歌直接进审听页，专辑进专辑页
  const pjOf = it => it.t && G.LIB ? G.LIB.projects.find(p => p.tracks.some(t => t.slug === it.t.slug)) : null;

  const PH = window.PH = {
    bar: [['work', '工作'], ['feed', '动态'], ['lib', '项目'], ['money', '记账'], ['orders', '订单']],
    seg: tab => tab === 'work' || tab === 'hp' ? seg('work', [['cal', '日历'], ['do', '要做的'], ['hp', 'HanP']], tab === 'hp' ? 'hp' : S.work) : tab === 'lib' ? seg('lib', [['act', '在做的'], ['dlv', '已交付'], ['arch', '归档']], S.lib)
      : tab === 'feed' ? seg('feed', [['who', '谁来过'], ['all', '全部记录']], S.feed) : tab === 'orders' && !osel ? seg('orders', [['on', '进行中'], ['done', '已交付'], ['all', '全部']], S.orders) : '',
    // 再点一下底部当前这一格：回到这一页的最上面、第一块
    tap(t) {
      const same = t === (G.tab === 'hp' ? 'work' : ROOTS.includes(G.tab) ? G.tab : ''), first = { work: 'cal', lib: 'act', feed: 'who', orders: 'on' }[t]; if (osel && t !== 'orders') osel = 0;
      if (!same) { if (t === 'work') { S.work = 'cal'; G.go('work'); return true; } return false; }
      if (G.tab === 'hp' || osel || (first && S[t] !== first)) { osel = 0; if (first) S[t] = first; anim = -1; if (G.tab === 'hp') G.go('work'); else { G.render(); scrollTo(0, 0); } } else scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' });
      return true;
    },
    lay(tab) {
      const top = $('.top'), ttl = top.querySelector('.ttl'), h1 = ttl.querySelector('h1'); if (tab === 'hp') h1.textContent = '工作';
      if (ROOTS.includes(tab)) from = tab === 'hp' ? 'work' : tab;
      const sub = !ROOTS.includes(tab) || osel && tab === 'orders';
      if (sub) { ttl.insertAdjacentHTML('beforebegin', `<button type="button" class="ph-bk" id="phBack">${svg(IC.back)}<span>${osel ? '订单' : { work: '工作', feed: '动态', lib: '项目', money: '记账', orders: '订单' }[from]}</span></button>`); top.classList.add('sub'); if (osel) { const o = G.pdata.orders.find(x => x.id === osel); h1.textContent = o ? o.song || o.name : '#' + osel; } const b = document.querySelector(`#tabs [data-t="${from}"]`); if (b) b.classList.add('on'); }
      if (tab === 'lib') top.insertAdjacentHTML('beforeend', `<button type="button" class="ph-ib${FILT ? ' act' : ''}" id="phFl" aria-label="筛选">${svg(IC.filt)}</button><button type="button" class="ph-ib main" id="phAdd" aria-label="新建">${svg(IC.plus)}</button>`);
      top.insertAdjacentHTML('beforeend', `<button type="button" class="ph-ib" id="phMore" aria-label="更多">${svg(IC.more)}<i></i></button>`);
      nav(h1.textContent);
      const pg = $('.ph-page'); if (anim && pg && pg.animate && !still()) pg.animate([{ opacity: 0, transform: `translateX(${anim * 26}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.32,.72,0,1)' });
      anim = 0; lastTab = tab;
    },

    // ── 工作：日历样子不变；「要做的」单独一块 ──
    work(w) {
      if (S.work !== 'do') return w.hero + w.todo + w.cal + w.after;
      const owe = new Map(); w.owe.forEach(o => owe.set(w.norm(o.title), (owe.get(w.norm(o.title)) || 0) + o.left)); const seen = new Set();
      const it = x => { const k = w.norm(x.name), o = owe.get(k), p = pjOf(x), hr = x.url || x.notion || ''; if (o) seen.add(k); const d = x.due || '';
        return row({ href: hr || '#', out: !x.url, pic: cov(p, x.t), t: x.name, s: [x.artist, o ? '差 ' + yen(o) : '', x.nudge ? '该催了' : ''].filter(Boolean).join(' · '), r: x.state === 'me' ? (d || x.stage) : x.stage, r2: x.state !== 'me' && x.wait != null ? (x.wait ? '等了 ' + x.wait + ' 天' : '今天') : '', hot: x.warn || x.nudge || /今天|逾期/.test(d) }); };
      const t = w.me[0], tp = t && pjOf(t); if (t && owe.has(w.norm(t.name))) seen.add(w.norm(t.name));
      const now = t ? `<div class="ph-now"><a class="ph-m" href="${esc(t.url || t.notion || '#')}"${t.url ? '' : ' target="_blank" rel="noopener"'}>${cov(tp, t.t)}<span class="ph-tx"><small>现在做这首</small><b>${esc(t.name)}</b><small class="${t.warn ? 'hot' : ''}">${esc(t.why)}</small></span></a>${t.notion && t.url ? `<a class="ph-nt" href="${esc(t.notion)}" target="_blank" rel="noopener">Notion</a>` : ''}</div>` : '<div class="ph-now none"><span class="ph-tx"><small>现在</small><b>没有该你动的歌</b><small>球都在别人手里</small></span></div>';
      const nx = w.me.slice(1).sort((a, b) => (a.dl || '9').localeCompare(b.dl || '9') || b.score - a.score), al = new Set(), gid = x => { const p = pjOf(x); return p && p.tracks.length > 1 ? p.slug : x.album || ''; }, a = [], more = []; if (t && gid(t)) al.add(gid(t));
      nx.forEach(x => { const g = gid(x), hot = x.warn || /今天|明天|逾期/.test(x.due || ''); if (hot || (a.length < 5 && !(g && al.has(g)))) a.push(x); else more.push(x); if (g) al.add(g); });   // 同一张专辑只先露一首；快到期的一定露出来
      const rest = (id, n, l) => l.length ? `<details class="ph-rest" data-hf="${id}"${ls.get('insights:hf:' + id) === '1' ? ' open' : ''}><summary>${n} ${l.length} 首${svg(IC.go)}</summary><div class="ph-card">${l.map(it).join('')}</div></details>` : '';
      const A = group('接下来', null, a.map(it)) + rest('phnext', '还有', more), B = group('等别人', w.others.length, w.others.map(it));
      const un = [...owe].filter(([k]) => !seen.has(k)).map(([k]) => w.all.find(y => w.norm(y.name) === k)).filter(Boolean);
      return now + A + B + group('还没收完款', un.length, un.map(it)) + rest('phshelf', '搁置的', w.sh);
    },

    // ── 项目：一行一个，按「球在谁手里」分组；点一行进审听页，点「⋯」改设置 ──
    lib(c) {
      const info = p => G.pjInfo(p), due = p => { const d = c.ndtOf(p).dl; if (!d) return null; const n = -c.dayN(d); return { n, t: n < 0 ? '逾期 ' + -n + ' 天' : n === 0 ? '今天' : n === 1 ? '明天' : n + ' 天' }; };
      const item = (p, k) => { const d = p.deliv || p.archived ? null : due(p), L = c.laterOf(p), o = p.archived ? 0 : owed(p), st = p.archived ? '' : p.deliv ? '' : info(p).st, hr = url(p);
        return row({ href: hr, at: hr ? '' : `data-pj="${esc(p.slug)}"`, pic: cov(p), t: p.title, dot: st && k ? c.STGC[k] : '', s: [L || !st ? '' : k && k !== '其他' ? k : st, L ? c.dayLabel(L) + ' 做' : '', p.artist || '未填歌手', p.tracks.length > 1 ? p.tracks.length + ' 首' : ''].filter(Boolean).join(' · '),
          r: d ? d.t : p.deliv && !p.archived ? (c.dleft(p) ? c.dleft(p) + ' 天后归档' : '今天归档') : '', r2: o ? '差 ' + yen(o) : '', hot: d && d.n <= 1, x: `<button type="button" class="ph-x" data-pj="${esc(p.slug)}" aria-label="${esc(p.title)} 的设置">${svg(IC.more)}</button>` }); };
      FILT = c.flt; const sheet = `<div class="phf${fopen ? ' open noin' : ''}" id="phF"><div class="up-s"><div class="up-h"><span>筛选</span><button type="button" id="phFx">完成</button></div>${c.bar}<div class="ph-fl"><span>样子</span><div class="seg">${[['list', '列表'], ['grid', '封面']].map(([k, n]) => `<button type="button" data-phv="${k}" class="${(ls.get('insights:phlib') === 'grid') === (k === 'grid') ? 'on' : ''}">${n}</button>`).join('')}</div></div></div></div>`;
      const chip = c.flt ? `<button type="button" class="ph-only" id="phOnly">只看 ${esc(c.flt)}<b>看全部</b></button>` : '', none = `<div class="empty">${c.flt ? '没有符合筛选的项目' : '没有项目'}</div>`;
      if (ls.get('insights:phlib') === 'grid') { const L = { act: c.act, dlv: c.dlv, arch: c.arch }[S.lib]; return sheet + chip + (c.pend && S.lib === 'act' ? c.reqs : '') + (L.length ? `<div class="lgrid grid">${L.map(p => c.card(p, S.lib === 'arch')).join('')}</div>` : none); }
      if (S.lib === 'dlv') return sheet + chip + (group('', null, c.dlv.map(p => item(p))).replace('<h2 class="ph-h"></h2>', '') || none);
      if (S.lib === 'arch') return sheet + chip + (c.arch.length ? `<div class="ph-card">${c.arch.map(p => item(p)).join('')}</div>` : none) + group('没归进项目的歌', c.loose.length, c.loose.map(x => row({ href: x.url, pic: cov(null, x), t: x.title, s: x.artist || '', r: x.versions ? '' : '还没有版本' }))) + (c.pend ? '' : c.reqs);
      const by = {}; c.act.forEach(p => { const k = c.stgOf(p); (by[k] = by[k] || []).push(p); });
      const sec = (n, a) => { const l = a.flatMap(k => (by[k] || []).map(p => [p, k])); if (a[0] === '修改中') l.sort((x, y) => (c.ndtOf(x[0]).dl || '9').localeCompare(c.ndtOf(y[0]).dl || '9')); return group(n, l.length, l.map(x => item(...x))); };
      const so = ls.get('insights:libsort'), by1 = so && so !== 'stage' && ls.get('insights:phsort') === '1';
      return sheet + chip + (c.pend ? c.reqs : '') + ((by1 ? `<div class="ph-card">${c.act.map(p => item(p, c.stgOf(p))).join('')}</div>` : sec('该我做', ['修改中', '混音中', '音频编辑中', '录音中', '待录音', '准备中']) + sec('等客户', ['待审听', '等素材']) + sec('先放着', ['改天做', '其他'])) || none);
    },

    // ── 动态：一个人一行，点开看这个人的记录 ──
    who: () => S.feed === 'who',
    people(all, KN, note) {
      const m = new Map();
      all.forEach(x => { const f = x.f, l = x.k === 'listen' ? (f.g ? f.g[0].lid : (f.ev || f.acc).lid) : x.lid; if (!l) return; const n = note(l), nm = (n && (n.name || n.self)) || '', id = nm ? 'n' + nm.toLowerCase() : l; let o = m.get(id); if (!o) m.set(id, o = { l, nm, ts: x.ts, k: new Set(), so: new Set() });
        if (x.k === 'listen') { if (f.g) f.g.forEach(r => r.title && o.so.add(r.title)); else if (f.ev && f.ev.kind === 'dlget') o.k.add('下载了最终文件'); else o.k.add('打开审听页'); } else o.k.add(KN[x.k] || x.k); });
      const now = Date.now(), day = t => new Date(t).toDateString(), L = [...m.values()].sort((a, b) => b.ts - a.ts).slice(0, 80), T = L.filter(o => day(o.ts) === day(now)), E = L.filter(o => day(o.ts) !== day(now));
      const it = o => row({ at: `data-php="${esc(o.l)}"`, pic: `<i class="ph-av">${esc((o.nm || o.l).slice(0, 2))}</i>`, t: o.nm || '访客 ' + o.l, s: [o.so.size ? '听了' + [...o.so].slice(0, 2).map(x => '《' + x + '》').join('') + (o.so.size > 2 ? '等 ' + o.so.size + ' 首' : '') : '', ...[...o.k].slice(0, 3)].filter(Boolean).join(' · '), r: G.when(o.ts, now).replace(/^今天 /, '').replace(/^(昨天) .*/, '$1').replace(/ \d\d:\d\d$/, '') });
      return group('今天', T.length, T.map(it)) + group(T.length ? '更早' : '最近', E.length, E.map(it)) || '<div class="empty">这段时间还没有动态</div>';
    },

    // ── 订单：先一单一行，点开才是整张单 ──
    order: list => osel ? list.filter(o => o.id === osel) : [],
    orders(all, box) {
      if (osel && all.some(o => o.id === osel)) return ''; osel = 0;
      const L = all.filter(S.orders === 'on' ? o => !o.cancelled && !G.isDone(o) : S.orders === 'done' ? o => !o.cancelled && G.isDone(o) : () => true);
      return (L.length ? `<div class="ph-card">${L.map(o => { const st = G.stepsOf(o), k = Math.min(o.stage || 0, st.length - 1); return row({ at: `data-pho="${o.id}"`, pic: `<i class="ph-av sq">${o.id}</i>`, t: o.song || o.name, s: [o.song ? o.name : '', o.total != null ? G.money(o.total, o.cur) : ''].filter(Boolean).join(' · '), r: o.cancelled ? '已取消' : G.SNAME[st[k]], hot: !o.cancelled && !k, chev: 1 }); }).join('')}</div>` : `<div class="empty">${S.orders === 'on' ? '现在没有在走的订单' : '没有订单'}</div>`) + box;
    },
  };
  let FILT = '';

  // ── 滑下去以后，顶上留一条小标题（大标题收进去）──
  let nb = null; const nav = t => { if (!nb) { nb = document.createElement('div'); nb.id = 'phNav'; nb.innerHTML = '<b></b>'; document.body.append(nb); nb.onclick = () => scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' }); } nb.firstChild.textContent = t; onS(); };
  const onS = () => { if (nb) nb.classList.toggle('on', scrollY > 52); }; addEventListener('scroll', onS, { passive: true });

  // ── 弹层：从底部升起，往下拉或点空白处关闭 ──
  const shut = el => { if (!el || el.classList.contains('out')) return; if (el.id === 'phF') { fopen = false; el.classList.add('out'); setTimeout(() => el.classList.remove('open', 'out', 'noin'), 240); return; } const x = el.querySelector('#pjX,#hsX,.up-h button'); if (x && !el.classList.contains('phs')) x.click(); else { el.classList.add('out'); setTimeout(() => el.remove(), 240); } };
  const sheet = (title, html) => { const el = document.createElement('div'); el.className = 'up phs'; el.setAttribute('role', 'dialog'); el.innerHTML = `<div class="up-s">${title ? `<div class="up-h"><span>${title}</span><button type="button" data-x>关闭</button></div>` : ''}${html}</div>`; document.body.append(el); el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-x]')) shut(el); }); return el; };
  const line = (ic, t, at, r = '') => `<button type="button" class="ph-li" ${at}>${svg(IC[ic])}<span>${t}</span>${r || svg(IC.go, 'ph-ch')}</button>`;
  function moreSheet() {
    const lk = ls.get('insights:look') || '', warn = $('#nfb') && $('#nfb').classList.contains('warn'), sv = window.__phSurvey && window.__phSurvey();
    const el = sheet('更多', `<div class="ph-fl"><span>外观</span><div class="seg" id="phLook">${[['', '自动'], ['light', '浅色'], ['dark', '黑色']].map(([k, n]) => `<button type="button" data-k="${k}" class="${lk === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div class="ph-card">${line('rec', '录音档期', 'data-go="rec"')}${line('listen', '审听数据', 'data-go="listen"')}${line('rlib', '参考库', 'data-go="rlib"')}</div>
      <div class="ph-card">${line('home', '主页', 'data-go="home"')}${line('price', '价格页', 'data-go="price"')}${line('beat', '伴奏', 'data-go="beat"')}${sv ? line('survey', '问卷', 'data-go="survey"') : ''}</div>
      <div class="ph-card">${line('bell', '通知设置', 'data-do="nfb"', warn ? '<i class="ph-w"></i>' : '')}${line('off', '离线保存', 'data-do="ofb"', ' ')}${line('rf', '刷新', 'data-do="rfb"', ' ')}${line('read', '信息库', 'data-href="../read/"')}${line('ko', '韩语学习', 'data-href="../ko/"')}</div>`);
    el.querySelector('#phLook').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; ls.set('insights:look', b.dataset.k); H.classList.add('lk'); look(); setTimeout(() => H.classList.remove('lk'), 400); el.querySelectorAll('#phLook button').forEach(x => x.classList.toggle('on', x === b)); };
    el.addEventListener('click', e => { const b = e.target.closest('.ph-li'); if (!b) return; shut(el);
      if (b.dataset.href) { location.href = b.dataset.href; return; }
      if (b.dataset.go) { push(); G.go(b.dataset.go); return; }
      if (b.dataset.do === 'nfb') scrollTo(0, 0); const t = document.getElementById(b.dataset.do); if (t) t.click(); });
  }
  function addSheet() {
    const el = sheet('新建', `<div class="ph-card">${line('up', '上传审听版本', 'data-do="up"')}${line('neu', '新项目', 'data-do="new"')}${line('zip', '压缩包出 Demo', 'data-do="demo"')}</div>`);
    el.addEventListener('click', e => { const b = e.target.closest('.ph-li'); if (!b) return; shut(el); const f = window.__phDo[b.dataset.do]; setTimeout(f, 200); });
  }

  // ── 往里走一层（一张订单、一个次级页）时记一步，侧滑返回能退出来 ──
  const push = () => { try { history.pushState({ ph: 1 }, ''); } catch (e) {} };
  const back = () => { if (osel) { osel = 0; anim = -1; G.render(); scrollTo(0, 0); return true; } if (!ROOTS.includes(G.tab)) { anim = -1; G.go(from); return true; } };
  addEventListener('popstate', () => { const s = document.querySelector('.up:not(.out)'); if (s) { shut(s); return; } back(); });

  document.addEventListener('click', e => {
    const c = s => e.target.closest(s); let b;
    if ((b = c('[data-ph]'))) { const [k, v] = b.dataset.ph.split(':'); go(k, v); }
    else if (c('#phMore')) moreSheet(); else if (c('#phAdd')) addSheet(); else if (c('#phBack')) back();
    else if (c('#phFl')) { fopen = true; $('#phF').classList.add('open'); } else if (c('#phFx') || e.target.id === 'phF') shut($('#phF'));
    else if (c('#phOnly')) { ls.set('insights:libkind', ''); ls.set('insights:libart', ''); G.render(); }
    else if ((b = c('[data-phv]'))) { ls.set('insights:phlib', b.dataset.phv); G.render(); }
    else if ((b = c('[data-pj]'))) G.openProject(b.dataset.pj);
    else if ((b = c('[data-php]'))) G.openHist(b.dataset.php);
    else if ((b = c('[data-pho]'))) { osel = +b.dataset.pho; anim = 1; push(); G.render(); scrollTo(0, 0); }
  });
  document.addEventListener('change', e => { if (e.target.id === 'lsort') ls.set('insights:phsort', e.target.value === 'stage' ? '0' : '1'); }, true);

  // 项目设置最上面：进度、截止、优先级，加「试听」「排日子」
  const info = el => { if (el.querySelector('.ph-st') || !G.LIB) return; const p = G.LIB.projects.find(x => x.slug === el.dataset.slug), t = el.querySelector('.pjtop'); if (!p || !t) return;
    const x = G.pjInfo(p), md = d => +d.slice(5, 7) + '/' + +d.slice(8, 10), hr = url(p), o = [['进度', x.st || '没填'], ['截止', x.dl ? md(x.dl) : '没填'], ['最近做过', x.lw ? md(x.lw) : '还没开工'], x.later ? ['排在', x.later] : ['优先级', x.pri || '没设']];
    t.insertAdjacentHTML('beforebegin', `<div class="ph-acts">${hr ? `<a class="main" href="${esc(hr)}">试听</a>` : ''}${p.deliv || p.archived ? '' : `<button type="button" data-snz="${esc(p.slug)}">${x.later ? '改排期' : '排日子'}</button>`}</div><div class="ph-st">${o.map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div>`); };
  document.addEventListener('DOMContentLoaded', () => new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType !== 1 || !n.classList.contains('up')) return; if (n.id === 'pj') info(n); }))).observe(document.body, { childList: true }));

  // 抓着弹层顶上往下拉就关
  let d = null;
  addEventListener('touchstart', e => { const s = e.target.closest && e.target.closest('.up .up-s,.phf .up-s'); if (!s || e.touches.length > 1 || e.target.closest('button,a,input,select,textarea')) return; const y = e.touches[0].clientY; if (y - s.getBoundingClientRect().top > 64) return; d = { s, y, t: Date.now(), m: 0 }; }, { passive: true });
  addEventListener('touchmove', e => { if (!d) return; d.m = Math.max(0, e.touches[0].clientY - d.y); if (e.cancelable) e.preventDefault(); d.s.style.transition = 'none'; d.s.style.animation = 'none'; d.s.style.transform = `translateY(${d.m}px)`; }, { passive: false });
  const end = () => { if (!d) return; const { s, m, t } = d; d = null; if (!m) return; const w = s.parentElement;
    if (m > 110 || m / (Date.now() - t) > .6) { shut(w); setTimeout(() => { if (w.isConnected && !w.classList.contains('out')) { s.style.transition = 'transform .28s cubic-bezier(.32,.72,0,1)'; s.style.transform = ''; } }, 30); if (w.classList.contains('out')) { s.style.transition = 'transform .22s ease-in'; s.style.transform = 'translateY(100%)'; if (w.id === 'phF') setTimeout(() => { s.style.cssText = ''; }, 260); } }
    else { s.style.transition = 'transform .28s cubic-bezier(.32,.72,0,1)'; s.style.transform = ''; } };
  addEventListener('touchend', end, { passive: true }); addEventListener('touchcancel', end, { passive: true });
  document.addEventListener('touchstart', () => {}, { passive: true });   // iOS：让按下反馈（:active）立刻出现
})();
