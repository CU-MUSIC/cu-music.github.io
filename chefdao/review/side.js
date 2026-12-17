// 侧边栏：只在你自己的设备上出现（带看板钥匙）。列出所有项目和单曲，点一下切换，不用回看板找
// 宽屏（≥1520px）固定在左边，窄屏是抽屉；开关状态记在本机
(() => {
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const KEY = ls.get('insights:key'); if (!KEY || document.getElementById('cuSide')) return;
  const API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : 'https://stats.cumusic.work';
  const W = 272, PIN = matchMedia('(min-width:1520px)');
  const STAGE = ['待付款', '准备中', '编辑中', '混音中', '待审听', '已交付', '人声制作中', '修改中', '交付结算'];
  const HOT = { 4: '#9fb7e8', 7: '#e8c98a', 8: '#e8c98a' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 在审听外壳里切曲目不会重载页面，所以「当前在哪」每次现读
  const isHere = url => { try { const u = new URL(url, location.href); return u.pathname + u.hash === location.pathname + location.hash || (!u.hash && u.pathname === location.pathname); } catch (e) { return false; } };
  // 后台正在播的那首（外壳设置）：侧边栏里标个 ♪
  const isPlay = url => { try { const u = new URL(url, location.href); return !!window.cuPlayingKey && u.pathname + u.hash === window.cuPlayingKey; } catch (e) { return false; } };
  // 同一个页面只改了 # 后面的码，浏览器不会重新载入：手动刷新一次
  const go = url => { if (window.cuNav) return window.cuNav(url); const u = new URL(url, location.href); if (u.pathname === location.pathname && u.origin === location.origin) { location.hash = u.hash; location.reload(); } else location.href = u.href; };

  const css = document.createElement('style');
  css.textContent = `
#cuSide{position:fixed;top:0;bottom:0;left:0;z-index:70;width:${W}px;display:flex;flex-direction:column;background:#141416;border-right:1px solid rgba(236,234,230,.08);
  color:#e8e6e2;font:14px/1.45 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;transform:translateX(-100%);transition:transform .22s cubic-bezier(.3,.7,.2,1);
  padding:max(14px,env(safe-area-inset-top)) 0 env(safe-area-inset-bottom) env(safe-area-inset-left);-webkit-font-smoothing:antialiased}
html.cu-side-open #cuSide{transform:none;box-shadow:0 0 40px rgba(0,0,0,.5)}
html.cu-side-pin #cuSide{box-shadow:none}
html.cu-side-pin body{margin-left:${W}px}
html.cu-side-pin .dock,html.cu-side-pin #lock,html.cu-side-pin .lock{left:${W}px}
html.cu-side-pin .plist{left:calc(50% + ${W / 2}px + 350px)}
html.cu-side-pin .ols.side{right:calc(50% - ${W / 2}px + 350px)}
#cuSideBtn{position:fixed;top:max(12px,env(safe-area-inset-top));left:max(12px,env(safe-area-inset-left));z-index:71;width:34px;height:34px;border-radius:10px;border:0;
  background:rgba(236,234,230,.08);color:#d8d6d2;display:grid;place-items:center;cursor:pointer;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);transition:left .22s}
#cuSideBtn svg{width:18px;height:18px}
html.cu-side-pin #cuSideBtn{left:${W + 12}px}
@media(max-width:760px){#cuSideBtn{left:auto;right:max(12px,env(safe-area-inset-right))}}   /* 手机上左上角是封面，按钮放右上角 */
#cuSideMask{position:fixed;inset:0;z-index:69;background:rgba(0,0,0,.45);opacity:0;pointer-events:none;transition:opacity .2s}
html.cu-side-open:not(.cu-side-pin) #cuSideMask{opacity:1;pointer-events:auto}
#cuSide .sh{display:flex;align-items:center;gap:8px;padding:0 12px 10px 16px}
#cuSide .sh a{color:#a3a19d;text-decoration:none;font-size:13px;font-weight:600;padding:5px 10px;border-radius:8px;background:rgba(236,234,230,.06)}
#cuSide .sh a:hover{color:#e8e6e2}
#cuSide .sh b{flex:1;font-size:13px;letter-spacing:.08em;color:#74726f}
#cuSide input{margin:0 12px 8px;padding:8px 11px;border-radius:9px;border:0;background:rgba(236,234,230,.07);color:inherit;font:inherit;outline:none}
#cuSide input::placeholder{color:#74726f}
#cuSide .sl{flex:1;overflow:auto;padding:2px 8px 16px;overscroll-behavior:contain}
#cuSide .sec{margin:14px 8px 4px;font-size:11.5px;font-weight:600;letter-spacing:.08em;color:#74726f;display:flex;align-items:center;gap:6px;background:none;border:0;padding:0;cursor:pointer;font-family:inherit}
#cuSide .sec i{font-style:normal;transition:transform .15s;display:inline-block}
#cuSide .sec[aria-expanded="false"] i{transform:rotate(-90deg)}
#cuSide .it{display:flex;align-items:center;gap:10px;padding:6px 8px;border-radius:9px;cursor:pointer;color:#c9c7c3;user-select:none}
#cuSide .it:hover{background:rgba(236,234,230,.05);color:#e8e6e2}
#cuSide .it.on{background:rgba(236,234,230,.1);color:#fff}
#cuSide .cv{width:30px;height:30px;border-radius:7px;flex:none;background:#26262a center/cover;display:grid;place-items:center;color:#74726f;font-size:12px}
#cuSide .tx{flex:1;min-width:0}
#cuSide .tt{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}
#cuSide .ar{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:#74726f}
#cuSide .st{flex:none;font-size:11px;color:#74726f}
#cuSide .st.nw{animation:cuSt .3s cubic-bezier(.3,.7,.2,1)}@keyframes cuSt{from{opacity:0;transform:translateY(5px)}}
#cuSide .it.pl .tt::before{content:'♪ ';color:#e8c98a}
#cuSide .tr{padding:5px 8px 5px 48px}#cuSide .tr.ac{opacity:.45}
#cuSide .tr .tt{font-weight:400;font-size:13.5px}
#cuSide .empty{padding:20px 12px;color:#74726f;font-size:13px}`;
  document.head.appendChild(css);

  const side = document.createElement('nav'); side.id = 'cuSide'; side.setAttribute('aria-label', '项目');
  side.innerHTML = '<div class="sh"><b>CU MUSIC</b><a href="/chefdao/review/insights/">Insights</a></div><input id="cuSideQ" type="search" placeholder="搜索项目 / 歌名 / 艺人" autocomplete="off"><div class="sl" id="cuSideL"><div class="empty">载入中…</div></div>';
  const btn = document.createElement('button'); btn.id = 'cuSideBtn'; btn.setAttribute('aria-label', '项目列表');
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9.5 4.5v15"/></svg>';
  const mask = document.createElement('div'); mask.id = 'cuSideMask';
  document.body.append(mask, side, btn);
  // 看板独立窗口里那个「‹ Insights」小标签和按钮叠在一起：有侧边栏就不要它了
  document.querySelectorAll('a[href="/chefdao/review/insights/"]').forEach(a => { if (a.style.position === 'fixed') a.remove(); });

  const root = document.documentElement;
  const want = () => ls.get('cu:side') !== '0';   // 宽屏默认打开
  const apply = open => { root.classList.toggle('cu-side-open', open); root.classList.toggle('cu-side-pin', open && PIN.matches); };
  apply(PIN.matches && want());
  btn.onclick = () => { const open = !root.classList.contains('cu-side-open'); if (PIN.matches) ls.set('cu:side', open ? '1' : '0'); apply(open); };
  mask.onclick = () => apply(false);
  PIN.addEventListener('change', () => apply(PIN.matches ? want() : false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('cu-side-open') && !PIN.matches) apply(false); });

  let DATA = null, archOpen = ls.get('cu:side:arch') === '1', soonOpen = ls.get('cu:side:soon') === '1';
  const L = side.querySelector('#cuSideL'), Q = side.querySelector('#cuSideQ');
  const tag = (p, nw) => p && p.s != null ? '<span class="st' + (nw ? ' nw' : '') + '"' + (HOT[p.s] ? ' style="color:' + HOT[p.s] + '"' : '') + '>' + esc(STAGE[p.s] || '') + (p.s === 7 && p.r ? ' · 第' + p.r + '轮' : '') + '</span>' : '';
  const cover = (p, t) => '<span class="cv"' + (p.cover ? ' style="background-image:url(' + API + p.cover + ')"' : '') + '>' + (p.cover ? '' : esc([...(t || '·')][0])) + '</span>';
  const act = p => p.tracks.filter(t => !t.arch);   // 单独归档的曲目不算在做的
  const projRow = p => {
    const live0 = act(p), one = (live0.length || p.tracks.length) === 1, t0 = live0[0] || p.tracks[0];
    const url = p.url || t0.url, on = isHere(url) || p.tracks.some(t => isHere(t.url));
    const sub = [p.artist || (t0 && t0.artist), one ? '' : (live0.length || p.tracks.length) + ' 首'].filter(Boolean).join(' · ');
    let h = '<div class="it' + (isHere(url) ? ' on' : '') + (isPlay(url) || p.tracks.some(t => isPlay(t.url)) ? ' pl' : '') + '" data-u="' + esc(url) + '">' + cover(p, p.title) + '<span class="tx"><span class="tt">' + esc(p.title) + '</span>' + (sub ? '<span class="ar">' + esc(sub) + '</span>' : '') + '</span>' + (one ? tag(t0.prog, t0.nw) : '') + '</div>';
    if (on) h += [...live0, ...p.tracks.filter(t => t.arch)].map(t => '<div class="it tr' + (t.arch ? ' ac' : '') + (isHere(t.url) ? ' on' : '') + (isPlay(t.url) ? ' pl' : '') + '" data-u="' + esc(t.url) + '"><span class="tx"><span class="tt">' + esc(t.title) + '</span></span>' + (t.arch ? '<span class="st">已归档</span>' : tag(t.prog, t.nw)) + '</div>').join('');
    return h;
  };
  function draw() {
    if (!DATA) return;
    const q = Q.value.trim().toLowerCase();
    const hit = p => !q || [p.title, p.artist, ...p.tracks.map(t => t.title + ' ' + t.artist)].join(' ').toLowerCase().includes(q);
    const ps = DATA.projects.filter(p => p.tracks.length && hit(p));
    // 即将归档：每首都「已交付」（到期会自动归档）——收进一个折叠区，不跟在做的项目混在一起
    const archOf = p => p.archived || !act(p).length;   // 每首都单独归档了 = 整个项目算归档
    const soonOf = p => !archOf(p) && act(p).every(t => t.prog && t.prog.s === 5);
    const live = ps.filter(p => !archOf(p) && !soonOf(p)), soon = ps.filter(soonOf), arch = ps.filter(archOf);
    const loose = (DATA.loose || []).filter(x => !q || (x.title + ' ' + x.artist).toLowerCase().includes(q));
    let h = live.map(projRow).join('');
    if (loose.length) h += '<div class="sec" style="cursor:default">未归项目</div>' + loose.map(x => '<div class="it' + (isHere(x.url) ? ' on' : '') + (isPlay(x.url) ? ' pl' : '') + '" data-u="' + esc(x.url) + '">' + cover({}, x.title) + '<span class="tx"><span class="tt">' + esc(x.title) + '</span>' + (x.artist ? '<span class="ar">' + esc(x.artist) + '</span>' : '') + '</span></div>').join('');
    if (soon.length) { const o = soonOpen || !!q || soon.some(p => isHere(p.url) || p.tracks.some(t => isHere(t.url))); h += '<button class="sec" id="cuSideS" aria-expanded="' + o + '"><i>▾</i>即将归档 ' + soon.length + '</button>' + (o ? soon.map(projRow).join('') : ''); }
    if (arch.length) { const o = archOpen || !!q; h += '<button class="sec" id="cuSideA" aria-expanded="' + o + '"><i>▾</i>已归档 ' + arch.length + '</button>' + (o ? arch.map(projRow).join('') : ''); }
    L.innerHTML = h || '<div class="empty">' + (q ? '没有匹配的项目' : '还没有项目') + '</div>';
    const sn = L.querySelector('#cuSideS'); if (sn) sn.onclick = () => { soonOpen = !soonOpen; ls.set('cu:side:soon', soonOpen ? '1' : '0'); draw(); };
    const a = L.querySelector('#cuSideA'); if (a) a.onclick = () => { archOpen = !archOpen; ls.set('cu:side:arch', archOpen ? '1' : '0'); draw(); };
    const cur = L.querySelector('.it.on'); if (cur && !q) cur.scrollIntoView({ block: 'nearest' });
  }
  L.onclick = e => { const it = e.target.closest('.it[data-u]'); if (it) { if (isHere(it.dataset.u)) { if (!PIN.matches) apply(false); return; } go(it.dataset.u); if (window.cuNav && !PIN.matches) apply(false); } };
  Q.oninput = draw; window.cuSideDraw = draw;
  window.cuSideReload = () => { try { const c = JSON.parse(ls.get('cu:side:lib') || 'null'); if (c && c.d) { DATA = c.d; draw(); } } catch (e) {} };

  // 先用本机存的列表马上画出来，再去服务端拿新的（两分钟内打开过就不再拿，省数据库读取）
  try { const c = JSON.parse(ls.get('cu:side:lib') || 'null'); if (c && c.d) { DATA = c.d; draw(); } } catch (e) {}
  // 进度只有一份：侧栏和右边打开着的页面互相对齐，不会一个写「待审听」一个写「修改中」
  //   页面里变了（刚打开、刚改完）→ 马上写进侧栏；侧栏重新拉到更新的 → 让页面换掉进度卡
  const sig = g => g ? JSON.stringify([g.s, g.r || 0, g.due || '', g.okb ? 1 : 0, ...['edit', 'vocal', 'mix', 'master', 'next'].map(k => (g.eta || {})[k] || '')]) : '';
  const seen = new WeakMap(), chg = {};   // seen：每个页面上次的进度；chg：每首歌在页面里变动的时间
  const pages = () => { const out = [];
    for (const w of [window, ...[...document.querySelectorAll('#cuStage iframe')].map(f => f.contentWindow)]) try {
      if (w.cuP && w.cuP.song) out.push({ o: w.cuP, list: [w.cuP.song], set: (sl, g) => w.cuP.setProg(g) });
      else if (w.cuProgs) out.push({ o: w.cuProgs, list: w.cuProgs.list(), set: w.cuProgs.set });
    } catch (e) {}
    return out; };
  const tracks = (d, sl) => d.projects.flatMap(p => p.tracks).filter(t => t.slug === sl);
  const redraw = () => { const y = L.scrollTop; draw(); L.scrollTop = y; };
  const save = t => ls.set('cu:side:lib', JSON.stringify({ ts: t, d: DATA }));
  let ts = 0, busy = false; try { ts = (JSON.parse(ls.get('cu:side:lib') || '{}') || {}).ts || 0; } catch (e) {}
  function pull() {
    let hit = false;
    for (const p of pages()) { let m = seen.get(p.o); if (!m) seen.set(p.o, m = {});
      for (const t of p.list) { if (!t || !t.slug) continue; const k = sig(t.prog); if (m[t.slug] === k) continue;
        m[t.slug] = k; chg[t.slug] = Date.now();
        if (DATA) for (const x of tracks(DATA, t.slug)) { const n = t.prog ? { s: t.prog.s, r: t.prog.r } : null; if (JSON.stringify(x.prog) !== JSON.stringify(n)) { x.prog = n; x.nw = 1; hit = true; } } } }
    if (hit) { redraw(); DATA.projects.forEach(p => p.tracks.forEach(t => { delete t.nw; })); save(ts); }
  }
  async function refresh(min) {
    if (busy || (DATA && (document.hidden || Date.now() - ts < min))) return;
    busy = true; const t0 = Date.now();
    try {
      const j = await (await fetch(API + '/lib', { headers: { Authorization: 'Bearer ' + KEY }, cache: 'no-store' })).json();
      if (!j.ok) { if (!DATA) L.innerHTML = '<div class="empty">载入失败</div>'; return; }
      pull();
      const full = {}; j.projects.forEach(p => p.tracks.forEach(t => { full[t.slug] = t.prog || null; }));
      for (const p of pages()) { const m = seen.get(p.o) || {};
        for (const t of [...p.list]) { if (!(t.slug in full)) continue;
          if ((chg[t.slug] || 0) >= t0) { full[t.slug] = t.prog || null; continue; }   // 请求路上页面里刚改过：以页面为准
          if (sig(t.prog) !== sig(full[t.slug]) && p.set(t.slug, full[t.slug])) m[t.slug] = sig(full[t.slug]); } }
      const old = DATA, before = JSON.stringify(DATA);
      DATA = { projects: j.projects.map(p => ({ slug: p.slug, title: p.title, artist: p.artist || '', cover: p.cover, url: p.url, archived: !!p.archived,
        tracks: p.tracks.map(t => { const g = full[t.slug]; return { slug: t.slug, title: t.title, artist: t.artist || '', url: t.url, prog: g ? { s: g.s, r: g.r } : null, arch: t.arch ? 1 : 0 }; }) })),
        loose: (j.loose || []).map(x => ({ slug: x.slug, title: x.title, artist: x.artist || '', url: x.url })) };
      ts = Date.now(); save(ts);
      if (JSON.stringify(DATA) !== before) {
        if (old) DATA.projects.forEach(p => p.tracks.forEach(t => { const o = tracks(old, t.slug)[0]; if (o && JSON.stringify(o.prog) !== JSON.stringify(t.prog)) t.nw = 1; }));
        redraw(); DATA.projects.forEach(p => p.tracks.forEach(t => { delete t.nw; }));
      }
    } catch (e) { if (!DATA) L.innerHTML = '<div class="empty">网络异常</div>'; }
    finally { busy = false; }
  }
  // 打开时两分钟内拿过就先不拿；之后窗口在前台时每 3 分钟一次，切回窗口时超过 1 分钟就拿
  refresh(120000); setInterval(pull, 1000); setInterval(() => refresh(180000), 30000);
  document.addEventListener('visibilitychange', () => refresh(60000)); addEventListener('focus', () => refresh(60000));
})();
