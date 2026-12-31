// 你自己的设备上才加载：在审听页 / 项目页旁边显示「当前项目的聆听情况」，数据来自看板同一个接口 /q
//   cuListenStats({ api, key, slugs: ['wubu'], mount: element, title: '舞步' })
(function () {
  const esc = x => String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  if (!document.getElementById('ols-css')) {
    const st = document.createElement('style'); st.id = 'ols-css';
    st.textContent = '.ols{margin:18px 0;padding:16px 16px 10px;border-radius:14px;background:var(--fill,rgba(255,255,255,.06));font-variant-numeric:tabular-nums;color:var(--text,#e8e6e2)}'
      + '.ols .hd{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:6px;font-size:14px;font-weight:600}.ols .hd i{font-style:normal;font-weight:400;font-size:12px;color:var(--text-3,#8a8886)}'
      + '.ols .sum{font-size:13px;color:var(--text-2,#b8b6b2);margin-bottom:8px}'
      + '.ols .r{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-top:.5px solid var(--hair,rgba(255,255,255,.1));font-size:13.5px}'
      + '.ols .r b{font-weight:600}.ols .r small{display:block;margin-top:2px;font-size:12px;color:var(--text-3,#8a8886)}.ols .r em{font-style:normal;white-space:nowrap;font-size:12px;color:var(--text-3,#8a8886)}'
      + '.ols .rf{margin-left:10px;border:0;border-radius:99px;padding:3px 10px;background:var(--fill-2,rgba(255,255,255,.1));color:var(--text-2,#b8b6b2);font:inherit;font-size:12px;font-weight:400;cursor:pointer}.ols .rf:disabled{opacity:.6}'
      + '.ols .e{padding:10px 0;font-size:13px;color:var(--text-3,#8a8886)}'
      + '.ols .hd{cursor:pointer;user-select:none}.ols .hd b{font-weight:400;color:var(--text-3,#8a8886);margin-left:8px;font-size:12px}.ols .chips{display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 8px}.ols .chips button{padding:4px 11px;border-radius:99px;background:var(--fill-2,rgba(255,255,255,.08));color:var(--text-2,#b8b6b2);font-size:12.5px}.ols .chips button.on{background:var(--pearl,#ebe9e5);color:var(--ink,#121213)}.ols.fold>:not(.hd){display:none}.ols .vs{margin:2px 0 10px}.ols .heat{display:flex;align-items:flex-end;gap:1px;height:46px}.ols .heat i{flex:1;min-width:0;background:var(--pearl,#ebe9e5);border-radius:1px 1px 0 0}.ols .ax{display:flex;justify-content:space-between;margin:3px 0 8px;font-size:11px;color:var(--text-3,#8a8886)}.ols .vs .sum b{color:var(--text,#e8e6e2);font-weight:600}@media(min-width:1180px){.ols.side{position:fixed;top:120px;right:calc(50% + 350px);width:270px;max-height:calc(100vh - 160px);overflow:auto;margin:0;z-index:20;box-shadow:0 12px 40px -16px rgba(0,0,0,.6)}}';
    document.head.appendChild(st);
  }
  const ago = (t, now) => { const d = Math.floor((now - t) / 864e5), m = Math.floor((now - t) / 6e4); return d >= 1 ? (d === 1 ? '昨天' : d + ' 天前') : m < 2 ? '刚刚' : m < 60 ? m + ' 分钟前' : Math.floor(m / 60) + ' 小时前'; };
  const fmt = t => { t = Math.max(0, Math.round(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const mins = s => s < 90 ? Math.round(s) + ' 秒' : (s / 60).toFixed(1) + ' 分钟';
  // 根据反复听的片段猜听众是哪位歌手：把这位听众在每首歌里各时间段的听的秒数，按歌手的段落分组，比「平均每秒被听了多少」，明显更高的那位多半就是他自己
  const SECT = /^(intro|verse|hook|chorus|bridge|outro|pre|drop|interlude|前奏|主歌|副歌|桥段|尾奏)/i;
  function guess(bins, dur, parts) {
    const segs = (parts || []).slice().sort((x, y) => x.t - y.t); if (!bins || !bins.length || !(dur > 0)) return null;
    if (new Set(segs.filter(p => !SECT.test(p.n)).map(p => p.n)).size < 2) return null;
    const N = bins.length, bw = dur / N, total = bins.reduce((x, y) => x + y, 0); if (total < 20) return null;
    const acc = {}, mean = total / dur;
    segs.forEach((p, k) => { if (SECT.test(p.n)) return; const a = p.t, b = segs[k + 1] ? segs[k + 1].t : dur; if (b <= a) return; let sec = 0;
      for (let i = 0; i < N; i++) { const lo = Math.max(a, i * bw), hi = Math.min(b, (i + 1) * bw); if (hi > lo) sec += bins[i] * (hi - lo) / bw; }
      const c = acc[p.n] || (acc[p.n] = { sec: 0, len: 0 }); c.sec += sec; c.len += b - a; });
    const r = Object.entries(acc).filter(([, c]) => c.len > 3).map(([n, c]) => [n, c.sec / c.len / mean]).sort((x, y) => y[1] - x[1]);
    return r.length > 1 && r[0][1] >= 1.4 && r[0][1] >= r[1][1] * 1.15 ? { name: r[0][0], ratio: r[0][1] } : null;
  }
  // 一个版本的汇总：每一段有几个人听到（这一段听了一半以上才算）、过半数的人听到哪里
  function vsum(rows) {
    if (!rows.length) return '<div class="vs"><div class="sum">这个版本还没人听</div></div>';
    const dur = Math.max(0, ...rows.map(r => r.dur || 0)), people = new Map();
    rows.forEach(r => { let b; try { b = typeof r.bins === 'string' ? JSON.parse(r.bins) : r.bins; } catch (e) {} if (!Array.isArray(b) || !b.length) return;
      let a = people.get(r.lid); if (!a) people.set(r.lid, a = new Array(b.length).fill(0)); b.forEach((v, i) => { if ((v || 0) > (a[i] || 0)) a[i] = v; }); });
    const n = new Set(rows.map(r => r.lid)).size, N = Math.max(0, ...[...people.values()].map(a => a.length)), len = N ? dur / N : 0, reach = new Array(N).fill(0);
    people.forEach(a => a.forEach((v, i) => { if (len && v >= len * .5) reach[i]++; }));
    let half = -1; reach.forEach((v, i) => { if (v * 2 >= n) half = i; });
    const sec = rows.reduce((t, r) => t + (r.sec || 0), 0), ends = rows.reduce((t, r) => t + (r.ends || 0), 0);
    const facts = ['<b>' + n + '</b> 人', '<b>' + rows.length + '</b> 次播放', '共 <b>' + mins(sec) + '</b>'];
    if (ends) facts.push('听完 <b>' + ends + '</b> 次');
    return '<div class="vs">' + (N && dur ? '<div class="heat">' + reach.map((v, i) => '<i title="' + fmt(i * len) + ' · ' + v + ' 人听到" style="height:' + Math.max(6, v / n * 100) + '%;opacity:' + (v ? .3 + .7 * v / n : .1) + '"></i>').join('') + '</div><div class="ax"><span>0:00</span><span>越高 = 越多人听到</span><span>' + fmt(dur) + '</span></div>' : '')
      + '<div class="sum">' + facts.join(' · ') + (N && half >= 0 ? '<br>过半数的人听到 <b>' + fmt((half + 1) * len) + '</b>' : '') + '</div></div>';
  }
  window.cuListenStats = async function (o) {
    const el = document.createElement('section'); el.className = 'ols' + (o.side ? ' side' : ''); o.mount(el);
    const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
    const fk = 'review:ols:fold', singers = [...new Set((o.tracks || []).flatMap(t => String(t.artist || '').split(/[、,，]/).map(x => x.trim()).filter(Boolean)))];
    let pick = '', pickL = '', fold = store.get(fk) !== '0';   // 不是特别重要：默认折叠，展开过就记住 el.classList.toggle('fold', fold);   // 折叠状态记在本机
    const slugsOf = n => new Set((o.tracks || []).filter(t => String(t.artist || '').split(/[、,，]/).some(x => x.trim() === n)).map(t => t.slug));
    const partsCache = {};
    const partsOf = async sl => { if (partsCache[sl]) return partsCache[sl]; try { const j = await (await fetch(o.api + '/rs?s=' + sl, { headers: { Authorization: 'Bearer ' + o.key } })).json(); return (partsCache[sl] = j.ok ? (j.song.parts || []) : []); } catch (e) { return []; } };
    let set = new Set(o.slugs), last = null, scope = o.current ? 'track' : 'all';   // 歌曲页默认只看这首歌，可切到整个项目
    const vers = o.vers || [], vnm = v => (vers.find(x => x.ver === v) || {}).name || v;
    let vsel = o.ver ? o.ver() : 'all';   // 歌曲页默认看正在放的这个版本；页面上换版本，这里跟着换（选了「全部版本」就不跟）
    if (o.ver) addEventListener('cu-ver', () => { if (vsel !== 'all') { vsel = o.ver(); draw(); } });
    async function load(manual) {
      let j; try { j = await (await fetch(o.api + '/q?days=365', { headers: { Authorization: 'Bearer ' + o.key }, cache: 'no-store' })).json(); } catch (e) { return; }
      if (!j || !j.ok) return;
      const hv = localStorage.getItem('insights:hush');
      if (hv === 'keep' || (hv !== '0' && Date.now() < Date.parse('2027-01-03T09:00:00+09:00'))) (j.rows || []).forEach(r => { r.notes = 0; });   // 客户意见先藏着：不显示写了几条评论
      await Promise.all(o.slugs.map(partsOf)); last = j; draw();
      if (manual) { const b = el.querySelector('.hd .rf'); if (b) { b.textContent = '✓ 已更新'; setTimeout(() => { const c = el.querySelector('.hd .rf'); if (c) c.textContent = '↻ 刷新'; }, 1500); } }
    }
    function draw() {
      const j = last; if (!j) return; set = scope === 'track' ? new Set([o.current]) : pick ? slugsOf(pick) : new Set(o.slugs);
      const trows = (j.rows || []).filter(r => set.has(r.slug)), now = j.now || Date.now();
      const vOn = scope === 'track' && vsel !== 'all', rows = vOn ? trows.filter(r => r.ver === vsel) : trows;
      const names = new Map((j.listeners || []).map(l => [l.lid, l.name || l.self || '']));
      const by = new Map();
      rows.forEach(r => { const a = by.get(r.lid) || { lid: r.lid, plays: 0, sec: 0, ends: 0, vers: new Set(), last: 0, device: '', notes: 0, bins: {} }; a.plays++; a.sec += r.sec || 0; a.ends += r.ends || 0; a.vers.add(r.ver); a.notes += r.notes || 0;
        try { const b = typeof r.bins === 'string' ? JSON.parse(r.bins) : r.bins; if (Array.isArray(b)) { const h = a.bins[r.slug] || (a.bins[r.slug] = { bins: new Array(b.length).fill(0), dur: r.dur || 0 }); b.forEach((x, i) => { h.bins[i] = (h.bins[i] || 0) + (x || 0); }); if (r.dur) h.dur = Math.max(h.dur, r.dur); } } catch (e) {}
        if ((r.updated || r.started) >= a.last) { a.last = r.updated || r.started; a.device = r.device || a.device; } by.set(r.lid, a); });
      const opened = new Map(); (j.access || []).filter(a => set.has(a.slug)).forEach(a => { if (!by.has(a.lid)) { const c = opened.get(a.lid); if (!c || a.updated > c.updated) opened.set(a.lid, a); } });
      by.forEach(a => { let best = null; Object.entries(a.bins).forEach(([sl, h]) => { if (!set.has(sl)) return; const g = guess(h.bins, h.dur, partsCache[sl]); if (g && (!best || g.ratio > best.ratio)) best = g; }); a.g = names.get(a.lid) ? null : best; });   // 自己填了艺名、或你起了名字的听众，不再推断是谁
      const geoBy = new Map((j.geo || []).map(g => [g.sid, g])), lg = new Map(), lo = new Map();   // 听众编号 → 出现过的地区 / 网络
      const addGeo = (l, sid) => { const g = geoBy.get(sid); if (!g) return; const lab = g.city || g.region || g.country || ''; if (lab) (lg.get(l) || lg.set(l, new Set()).get(l)).add(lab + (g.country && g.city ? ' ' + g.country : '')); if (g.org && (g.city || g.region)) (lo.get(l) || lo.set(l, new Set()).get(l)).add(g.org + '|' + (g.city || g.region)); };
      (j.rows || []).forEach(r => addGeo(r.lid, r.sid)); (j.access || []).forEach(a => addGeo(a.lid, a.sid));
      const nm = l => names.get(l) || '';
      const merge = arr => { const out = [];   // 起了同一个名字、又在同一个城市的编号并成一位听众
        arr.forEach(a => { const n = nm(a.lid), mine = lg.get(a.lid) || new Set();
          // 同名且在同一个城市（或其中一方没有地区记录）才合并：客户不会一直换城市，不同城市的同名当作不同的人
          const t0 = n && out.find(t => nm(t.lids[0]) === n && (() => { const g = gset(t, lg); return !g.size || !mine.size || [...mine].some(x => g.has(x)); })());
          if (!t0) { const t = Object.assign({}, a, { lids: [a.lid], vers: new Set(a.vers || []), devs: new Set(a.device ? [a.device] : []) }); out.push(t); return; }
          t0.lids.push(a.lid); t0.plays = (t0.plays || 0) + (a.plays || 0); t0.sec = (t0.sec || 0) + (a.sec || 0); t0.ends = (t0.ends || 0) + (a.ends || 0); t0.notes = (t0.notes || 0) + (a.notes || 0);
          (a.vers || []).forEach(v => t0.vers.add(v)); if (a.device) t0.devs.add(a.device); if ((a.last || a.updated || 0) > (t0.last || t0.updated || 0)) { t0.last = a.last; t0.updated = a.updated; } if (a.g && (!t0.g || a.g.ratio > t0.g.ratio)) t0.g = a.g; });
        return out; };
      const gset = (a, m) => { const o = new Set(); a.lids.forEach(l => (m.get(l) || []).forEach(x => o.add(x))); return o; };
      const geoTxt = a => { const g = [...gset(a, lg)]; return g.length ? ' · 📍' + esc(g.join('、')) : ''; };
      const trk = (o.tracks || []).find(t => t.slug === o.current), own = trk ? String(trk.artist || '').split(/[、,，/&]/).map(x => x.trim()).filter(Boolean) : [];
      const gnames = [...new Set(own.concat([...by.values()].map(a => a.g && a.g.name).filter(Boolean)))];   // 这首歌的所有歌手都列出来，没人对上的也要有
      const list0 = merge([...by.values()]).sort((x, y) => y.last - x.last);
      const openedArr = vOn ? [] : merge([...opened.values()]).filter(a => !list0.some(l => l.lids.some(x => a.lids.includes(x)) || (nm(a.lids[0]) && nm(a.lids[0]) === nm(l.lids[0]) && (() => { const x = gset(a, lg), y = gset(l, lg); return !x.size || !y.size || [...x].some(z => y.has(z)); })())));
      const all = list0.concat(openedArr);   // 同一个网络（运营商 + 城市）出现的不同编号放到一起，提示可能是同一人
      all.forEach(a => { a.net = gset(a, lo); }); const peers = a => all.filter(b => b !== a && !nm(a.lids[0]) && [...a.net].some(k => b.net.has(k)));
      const hint = a => { const ps = peers(a); return ps.length ? '<br><span style="color:var(--accent-2,#9cc9b2)">同一网络，可能和 ' + ps.slice(0, 2).map(b => esc(nm(b.lids[0]) || '听众 ' + b.lids[0])).join('、') + ' 是同一人</span>' : ''; };
      const devTxt = a => (a.devs && a.devs.size ? ' · ' + esc([...a.devs].join(' / ')) : '') + geoTxt(a);
      const list = scope === 'track' && pickL ? list0.filter(a => pickL === '未识别' ? !a.g && !nm(a.lids[0]) : (a.g && a.g.name === pickL) || nm(a.lids[0]) === pickL) : list0;
      const totalSec = list.reduce((s, a) => s + a.sec, 0), totalPlays = list.reduce((s, a) => s + a.plays, 0);
      el.innerHTML = '<div class="hd"><span>聆听情况<b>' + (fold ? '展开' : '收起') + '</b><button type="button" class="rf">↻ 刷新</button></span><i>仅你可见 · ' + esc(scope === 'track' ? (vOn ? vnm(vsel) : '这首歌') : pick || o.title || '当前项目') + ' · ' + list.length + ' 人</i></div>'
        + (o.current && o.slugs.length > 1 ? '<div class="chips"><button data-sc="track" class="' + (scope === 'track' ? 'on' : '') + '">本曲</button><button data-sc="all" class="' + (scope === 'all' ? 'on' : '') + '">整个项目</button></div>' : '')
        + (scope === 'track' && vers.length > 1 ? '<div class="chips"><button data-v="all" class="' + (vOn ? '' : 'on') + '">全部版本</button>' + vers.map(v => { const c = new Set(trows.filter(r => r.ver === v.ver).map(r => r.lid)).size; return '<button data-v="' + esc(v.ver) + '" class="' + (vsel === v.ver ? 'on' : '') + '">' + esc(v.name) + (c ? ' · ' + c + ' 人' : '') + '</button>'; }).join('') + '</div>' : '')
        + (vOn ? (() => { const in_ = new Set(list.flatMap(a => a.lids)); return vsum(rows.filter(r => in_.has(r.lid))); })() : '')
        + (scope === 'track' && gnames.length ? '<div class="chips"><button data-l="" class="' + (pickL ? '' : 'on') + '">全部听众</button>' + gnames.map(n => '<button data-l="' + esc(n) + '" class="' + (pickL === n ? 'on' : '') + '">' + esc(n) + '</button>').join('') + '<button data-l="未识别" class="' + (pickL === '未识别' ? 'on' : '') + '">未识别</button></div>' : '')
        + (singers.length > 1 && scope === 'all' ? '<div class="chips"><button data-s="" class="' + (pick ? '' : 'on') + '">全部</button>' + singers.map(n => '<button data-s="' + esc(n) + '" class="' + (pick === n ? 'on' : '') + '">' + esc(n) + '</button>').join('') + '</div>' : '')
        + (list.length || openedArr.length
          ? (vOn ? '' : '<div class="sum">' + list.length + ' 位听众 · ' + totalPlays + ' 次播放 · 共 ' + mins(totalSec) + (openedArr.length ? ' · ' + openedArr.length + ' 位只打开没听' : '') + '</div>')
            + list.slice(0, 12).map(a => '<div class="r"><div><b class="nm" data-lid="' + a.lids.join(',') + '" title="点击设置这位听众是谁" style="cursor:pointer;border-bottom:1px dotted currentColor">' + esc(nm(a.lids[0]) || '听众 ' + a.lids.join(' / ')) + '</b><small>听 ' + a.plays + ' 次 · ' + mins(a.sec) + (a.ends ? ' · 听完 ' + a.ends + ' 次' : '') + (a.vers.size > 1 ? ' · ' + a.vers.size + ' 个版本' : '') + (a.notes ? ' · 写了 ' + a.notes + ' 条评论' : '') + devTxt(a) + (a.g ? '<br><span style="color:var(--accent-2,#9cc9b2)">反复听的是 ' + esc(a.g.name) + ' 的段落（平均的 ' + a.g.ratio.toFixed(1) + ' 倍），可能就是' + esc(a.g.name) + '</span>' : '') + '' + hint(a) + '</small></div><em>' + ago(a.last, now) + '</em></div>').join('')
            + openedArr.slice(0, 6).map(a => '<div class="r"><div><b class="nm" data-lid="' + a.lids.join(',') + '" title="点击设置这位听众是谁" style="cursor:pointer;border-bottom:1px dotted currentColor">' + esc(nm(a.lids[0]) || '听众 ' + a.lids.join(' / ')) + '</b><small>只打开了页面，没有播放' + devTxt(a) + '' + hint(a) + '</small></div><em>' + ago(a.updated, now) + '</em></div>').join('')
          : '<div class="e">还没有人听过</div>');
      el.querySelectorAll('.nm').forEach(b => b.onclick = async () => {
        const lids = b.dataset.lid.split(','), ls = (j.listeners || []).find(l => l.lid === lids[0]) || { lid: lids[0], name: '', note: '', self: '' };
        const v = prompt('这位听众是谁（' + lids.join(' / ') + (ls.self && ls.self !== ls.name ? '，自己写的：' + ls.self : '') + '）\n起同一个名字的设备会合并显示；清空就恢复默认', ls.name || ls.self || ''); if (v === null) return;
        const name = v.trim().slice(0, 30);
        for (const lid of lids) {
          const l = (j.listeners || []).find(x => x.lid === lid) || { lid, name: '', note: '', self: '' };
          try { const r = await (await fetch(o.api + '/lnote', { method: 'POST', headers: { Authorization: 'Bearer ' + o.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ lid, name, note: l.note || '' }) })).json(); if (!r.ok) return; } catch (e) { return; }
          l.name = name; if (!(j.listeners || []).includes(l)) (j.listeners = j.listeners || []).push(l);
        }
        draw();
      });
      el.querySelector('.hd .rf').onclick = async e => { e.stopPropagation(); const b = e.currentTarget; b.disabled = true; b.textContent = '刷新中…'; await load(true); };   // 原地重新拉客户的聆听数据，不用刷新整页
      el.querySelector('.hd').onclick = () => { fold = !fold; store.set(fk, fold ? '1' : '0'); el.classList.toggle('fold', fold); el.querySelector('.hd b').textContent = fold ? '展开' : '收起'; };
      el.querySelectorAll('.chips button').forEach(b => b.onclick = () => { if (b.dataset.v) vsel = b.dataset.v; else if (b.dataset.sc) { scope = b.dataset.sc; pick = ''; pickL = ''; } else if (b.dataset.l !== undefined) pickL = b.dataset.l; else pick = b.dataset.s; draw(); });
    }
    await load();
    let act = Date.now(); ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(e => addEventListener(e, () => { act = Date.now(); }, { passive: true }));
    setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - act < 6e5) load(); }, 300000);
    let lastVis = Date.now(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - lastVis > 30000) { lastVis = Date.now(); load(); } });   // 从别的 App 切回来自动拉一次   // 最近 10 分钟没人动就不刷，省 D1 读取额度
  };
})();
