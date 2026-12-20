// 制作单：就长在全屏播放的歌词框里，播放键、波形、版本都还是原来那套。点歌词 = 从这句播；点 ＋ = 在这句下面展开填写框（自定义优先，常用效果只是快捷键）
// 单子跟着歌走、不跟版本，存服务端（/vp）。客户：没提交能改，提交后锁定（项目开了 free 就不锁，改了能再提交）；你：能开关客户可见、重新打开、标做完
// 存法：本地这份和服务端上次那份逐条比，只传有变化的几条，别人同时加的不会被盖掉；没传上的记在本机，下次接着传
// 由 player.js 调用：cuVP({ owner, call, upload, clipUrl, host, box, slug, lines, off(), dur(), audio, seek, time, setLoop, play, comment, onstate })；返回 { close, show }
window.cuVP = C => {
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = t => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const FX = ['升调', '降调', '卡顿', '电话音', '失真', '反转'];
  const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, GAP = /^[-–—·.。…\s]*$/;
  const IP = ic('M8 5v14l11-7z'), IS = ic('M7 5h4v14H7zM13 5h4v14h-4z'), PL = ic('M12 5v14M5 12h14'), au = C.audio;
  // 每个字的起止时间按当前版本算；切版本只变时间，第几句第几个字不变
  const mk = () => { const off = C.off(), dur = C.dur() || 1; return C.lines.map((x, i) => {
    const txt = String(x.x || '').trim(), nx = C.lines.slice(i + 1).find(y => y.t != null), t = x.t == null ? null : x.t + off, e = t == null ? null : Math.min(nx ? nx.t + off : dur, t + 12);
    const tok = x.w && x.w.map(u => u[0]).join('') === x.x ? x.w.map(u => ({ x: u[0], s: t + u[1], e: t + u[1] + Math.max(.12, u[2]) })) : (txt.match(/[A-Za-z0-9'’\-]+\s*|\s+|[^\sA-Za-z0-9]/g) || []).map((c, j, a) => ({ x: c, s: t == null ? null : t + (e - t) * j / a.length, e: t == null ? null : t + (e - t) * (j + 1) / a.length }));
    return { txt, t, e, tok, w: !!x.w, hd: GAP.test(txt) || /^[\[【(（].*[\]】)）]$/.test(txt) };
  }); };
  let L = mk();
  const KEY = 'vpq:' + C.slug, uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  let D = { refs: [], items: [], sent: 0, open: 0, free: 0, dirty: 0 }, ready = false;
  const lock = () => !!D.sent && !D.free;   // 锁住了：只能看
  const items = () => D.items.filter(t => !t.lost), up = new Map();   // up：正在传的录屏 参考 id → 百分比

  const el = document.createElement('div'); el.className = 'vpm'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', '歌词和人声制作单');
  el.innerHTML = `<div class="vp-hd"><small aria-live="polite">正在载入…</small><button class="vp-go press" data-a="send" hidden>提交</button></div>
    <div class="vp-sc"><div class="vp-in"><div class="vp-own" hidden><button class="press" data-a="open" aria-pressed="false"></button><button class="press" data-a="link">复制链接</button></div><div class="vp-refs"></div><div class="vp-ly"></div>
      <div class="vp-ed" inert><div><div class="vp-eb"><div class="vp-sq"><button class="vp-lp press" data-a="loop"></button><p></p><button class="vp-cm press" data-a="cm">评论</button><button class="x" data-a="clear" aria-label="收起">×</button></div>
        <div class="vp-r"><textarea maxlength="500" placeholder="想要的效果或感觉" aria-label="想要的效果或感觉"></textarea><button class="vp-go press" data-a="add">加入</button></div>
        <div class="vp-cs vp-fx" aria-label="常用效果"></div><div class="vp-cs vp-rf" aria-label="参考"></div>
        <form class="vp-sg" hidden><input maxlength="200" placeholder="歌手 - 歌名，第几秒" aria-label="参考歌名或链接"><button class="vp-go press">加入</button></form></div></div></div></div></div>
    <input type="file" accept="video/*" multiple hidden>`;
  C.box.after(el); C.host.classList.add('vping');
  const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)], ta = $('textarea'), ed = $('.vp-ed'), sc = $('.vp-sc'), fi = $('input[type=file]');
  let sel = null, edit = null, fx = new Set(), rf = new Set(), loop = false, fresh = null, raf = 0, at = -2, wd = [], touched = 0, ut;
  const cmp = (p, q) => p[0] - q[0] || p[1] - q[1], inR = (p, r) => cmp(p, r.a) >= 0 && cmp(p, r.b) <= 0, last = i => [i, L[i].tok.length - 1];
  const quote = r => { const o = []; for (let i = r.a[0]; i <= r.b[0]; i++) if (!L[i].hd) o.push(L[i].tok.filter((_, j) => inR([i, j], r)).map(x => x.x).join('').trim()); return o.join(' / '); };
  const span = r => { const a = L[r.a[0]].tok[r.a[1]], b = L[r.b[0]].tok[r.b[1]]; return a && b && a.s != null && b.e != null ? [a.s, b.e] : null; };
  // 歌词后来改过：按勾选时的原文重新找位置；找不到的放最上面，只显示原文
  const bare = s => String(s).replace(/[\s/]+/g, ''), flat = []; L.forEach((l, i) => { if (!l.hd) l.tok.forEach((k, j) => [...bare(k.x)].forEach(c => flat.push([c, i, j]))); });
  const flatS = flat.map(x => x[0]).join('').length === flat.length ? flat.map(x => x[0]).join('') : '';
  function place(t) { const a = L[t.a[0]], b = L[t.b[0]], q = bare(t.q || ''); t.lost = false;
    if (a && b && a.tok[t.a[1]] && b.tok[t.b[1]] && (!q || bare(quote(t)) === q)) return t;
    let best = -1; if (q && flatS) for (let k = flatS.indexOf(q); k >= 0; k = flatS.indexOf(q, k + 1)) if (best < 0 || Math.abs(flat[k][1] - t.a[0]) < Math.abs(flat[best][1] - t.a[0])) best = k;
    if (best < 0) { t.lost = true; return t; }
    t.a = flat[best].slice(1); t.b = flat[best + q.length - 1].slice(1); return t; }

  /* 存服务端 */
  const srv = new Map(); let saving = false, st = 0, bad = false;
  const pack = () => { const m = new Map(); D.refs.forEach(r => { if (!up.has(r.id)) m.set(r.id, JSON.stringify({ id: r.id, k: 'r', name: r.name, v: r.v || '' })); });
    D.items.forEach(t => { const s = !t.lost && span(t); m.set(t.id, JSON.stringify({ id: t.id, k: 'i', a: t.a, b: t.b, q: t.lost ? t.q : quote(t), ...(s ? { t0: s[0], t1: s[1] } : {}), note: t.note || '', fx: t.fx, refs: t.refs })); }); return m; };
  const diff = () => { const m = pack(), put = [], del = []; m.forEach((v, k) => { if (srv.get(k) !== v) put.push(JSON.parse(v)); }); srv.forEach((v, k) => { if (!m.has(k) && !up.has(k)) del.push(k); }); return { put, del, m }; };
  const keep = d => { try { d.put.length || d.del.length ? localStorage.setItem(KEY, JSON.stringify({ put: d.put, del: d.del })) : localStorage.removeItem(KEY); } catch (e) {} };
  function save() { if (!ready) return; const d = diff(); keep(d); clearTimeout(st); if (d.put.length || d.del.length) { if (!C.owner) D.dirty = 1; st = setTimeout(flush, 500); } }
  async function flush() {
    clearTimeout(st); if (saving) { st = setTimeout(flush, 400); return false; }
    const d = diff(); if (!d.put.length && !d.del.length) { keep(d); return true; } saving = true; const put = d.put.slice(0, 80), del = d.del.slice(0, 80);
    try { const j = await C.call('/vp', { put, del });
      if (!j.ok) { if (j.e === 'sent' || j.e === 'off') { try { localStorage.removeItem(KEY); } catch (e) {} C.hud(j.e === 'sent' ? '制作单已提交，不能再改' : '制作单已关闭'); await pull(); draw(); return false; } if (j.e === 'full') C.hud('这份制作单已经满了'); throw 0; }
      put.forEach(x => srv.set(x.id, d.m.get(x.id))); del.forEach(x => srv.delete(x)); bad = false; keep(diff());
    } catch (e) { bad = true; st = setTimeout(flush, 5000); } finally { saving = false; head(); }
    if (bad) return false; const more = diff(); return more.put.length || more.del.length ? flush() : true;
  }
  async function pull() { const j = await C.call('/vp'); if (!j.ok) throw 0; load(j); }
  function load(j) { D.open = j.open; D.sent = j.sent; D.free = j.free || 0; D.dirty = j.dirty || 0; srv.clear(); const it = j.items.map(x => ({ ...x }));
    D.refs = it.filter(x => x.k === 'r').map(x => ({ id: x.id, name: x.name, v: x.v || '' })); D.items = it.filter(x => x.k === 'i').map(x => place({ id: x.id, a: x.a, b: x.b, q: x.q, note: x.note || '', fx: x.fx || [], refs: (x.refs || []).filter(r => D.refs.some(y => y.id === r)), done: x.done }));
    sort(); pack().forEach((v, k) => srv.set(k, v)); }
  const sort = () => D.items.sort((x, y) => cmp(x.a, y.a));
  const refNo = id => D.refs.findIndex(x => x.id === id) + 1, lineEl = i => $(`.vp-ln[data-i="${i}"]`);

  function drawRefs() {
    $('.vp-refs').innerHTML = D.refs.map((r, i) => `<div class="vp-ref" data-id="${r.id}"><i>参考 ${i + 1}</i><button class="n">${esc(r.name)}</button>${up.has(r.id) ? `<i class="pc">${up.get(r.id)}%</i>` : r.v ? '<i>▶</i>' : ''}<button class="x" aria-label="删除参考 ${i + 1}">×</button></div>`).join('');
    $$('.vp-ref').forEach(d => { const r = D.refs.find(x => x.id === d.dataset.id);
      d.querySelector('.n').onclick = () => { if (/^https?:\/\//.test(r.name)) return window.open(r.name, '_blank', 'noopener'); const v = d.querySelector('video'); if (v) return v.remove(); if (!r.v) return;
        au.pause(); const n = document.createElement('video'); n.controls = true; n.playsInline = true; n.src = C.clipUrl(r.v); n.onerror = () => { n.remove(); C.hud('这个录屏打不开'); }; d.appendChild(n); n.play().catch(() => {}); };
      d.querySelector('.x').onclick = () => { const bk = JSON.stringify(D); D.refs = D.refs.filter(x => x !== r); D.items.forEach(t => t.refs = t.refs.filter(x => x !== r.id)); D.items = D.items.filter(t => t.fx.length || t.refs.length || t.note); rf.delete(r.id); const u = up.delete(r.id); draw(); if (!u) undo('已删除参考', bk); }; });
  }
  const itemHtml = t => `<div class="vp-it${fresh === t.id ? ' in' : ''}${t.done ? ' dn' : ''}" data-id="${t.id}"><div><div class="vp-itb">${C.owner && D.sent ? `<button class="vp-dn press" aria-pressed="${!!t.done}" aria-label="标记做完"><i></i></button>` : ''}<button class="e">${t.lost ? `<p class="lq">「${esc(t.q || '')}」</p>` : ''}${t.note ? `<p>${esc(t.note)}</p>` : ''}${t.fx.map(f => `<span class="vp-k">${esc(f)}</span>`).join('')}${t.refs.map(r => `<span class="vp-k r">参考 ${refNo(r)}</span>`).join('')}</button><button class="x" aria-label="删除这条">×</button></div></div></div>`;
  function drawLy() {
    const I = items(), foc = document.activeElement === ta; $('.vp-in').appendChild(ed);   // 填写框先挪出来，重画完再放回那句下面
    $('.vp-ly').innerHTML = D.items.filter(t => t.lost).map(itemHtml).join('') + L.map((l, i) => l.hd ? (GAP.test(l.txt) ? '<div class="vp-gap"></div>' : `<div class="vp-sec">${esc(l.txt)}</div>`)
      : `<div class="vp-ln${l.t == null ? ' nt' : ''}" data-i="${i}"><div class="vp-tx">${l.tok.map((k, j) => `<span class="vp-w${l.w ? ' k' : ''}${I.some(t => inR([i, j], t)) ? ' mk' : ''}" data-j="${j}">${esc(k.x)}</span>`).join('')}</div>${l.t == null ? '' : '<button class="vp-cl press">评论</button>'}<button class="vp-ad press" aria-label="给这句写效果">${PL}</button></div>` + I.filter(t => t.b[0] === i).map(itemHtml).join('')).join('');
    fresh = null; at = -2; paint(); if (sel) { seat(); if (foc) ta.focus({ preventScroll: true }); } follow(false);
  }
  function paint() {
    $$('.vp-ln').forEach(d => { const i = +d.dataset.i, n = L[i].tok.length; d.classList.toggle('on', !!sel && i >= sel.a[0] && i <= sel.b[0]);
      d.querySelectorAll('.vp-w').forEach(w => { const p = [i, +w.dataset.j], s = !!sel && inR(p, sel); w.classList.toggle('s', s); w.classList.toggle('s0', s && (!p[1] || !cmp(p, sel.a))); w.classList.toggle('s1', s && (p[1] === n - 1 || !cmp(p, sel.b))); }); });
    $$('.vp-it').forEach(d => d.classList.toggle('eding', !!edit && d.dataset.id === edit));
  }
  const okUi = () => { const b = $('[data-a=add]'); b.textContent = edit ? '保存' : '加入'; b.disabled = !(fx.size || rf.size || ta.value.trim()); };
  const tog = (set, v, b) => { set.has(v) ? set.delete(v) : set.add(v); b.setAttribute('aria-pressed', set.has(v)); okUi(); };
  function drawChips() {
    const cs = [...new Set([...FX, ...fx])]; $('.vp-fx').innerHTML = cs.map(f => `<button aria-pressed="${fx.has(f)}">${esc(f)}</button>`).join('');
    $$('.vp-fx button').forEach((b, i) => b.onclick = () => tog(fx, cs[i], b));
    $('.vp-rf').innerHTML = D.refs.map((r, i) => `<button class="rr" aria-pressed="${rf.has(r.id)}">参考 ${i + 1} · ${esc(r.name)}</button>`).join('') + '<button class="ad" data-a="vid">＋ 录屏</button><button class="ad" data-a="song">＋ 参考歌</button>';
    $$('.rr').forEach((b, i) => b.onclick = () => tog(rf, D.refs[i].id, b));
  }
  const seat = () => { const d = lineEl(sel.b[0]); if (d && d.nextElementSibling !== ed) { ed.classList.remove('sh'); d.after(ed); void ed.offsetHeight; } ed.classList.add('sh'); };
  function drawEd() { const up = !!sel && !lock(); ed.inert = !up; C.host.classList.toggle('vped', up); if (!up) return ed.classList.remove('sh'); seat();
    const sp = span(sel); $('.vp-sq p').innerHTML = sp ? `<small>${fmt(sp[0])}–${fmt(sp[1])}</small>` : ''; $('[data-a=loop]').hidden = !sp; playUi(); drawChips(); okUi(); }
  let sure = 0;
  function head() { const n = D.items.length, dn = D.items.filter(t => t.done).length; C.host._vpt = items().map(span).filter(Boolean); if (!ready) return;
    $('.vp-hd small').textContent = bad ? '没存上，正在重试' : sure ? '提交后不能再修改' : D.sent && D.dirty ? n + ' 处 · 有改动未提交' : D.sent ? '已提交 ' + n + ' 处' + (dn ? ' · 完成 ' + dn : '') : n ? '已标 ' + n + ' 处' : '点 ＋ 写想要的效果';
    const b = $('[data-a=send]'); b.hidden = lock() ? !C.owner : !n || !!D.sent && (C.owner || !D.dirty && !up.size); b.textContent = lock() ? '重新打开' : up.size ? '上传中' : sure ? '确定提交' : D.sent ? '再次提交' : '提交'; b.disabled = !n || !!up.size; el.classList.toggle('sent', lock());
    const o = $('[data-a=open]'); o.textContent = '客户可见：' + (D.open ? '开' : '关'); o.setAttribute('aria-pressed', !!D.open); C.onstate({ open: D.open, sent: D.sent, dirty: D.dirty, n }); }
  function draw() { save(); drawRefs(); drawLy(); drawEd(); head(); }
  const endLoop = () => { if (loop) { loop = false; C.setLoop(null); } };   // 收起填写框只取消循环，歌接着放
  function setSel(s) { const was = sel && sel.b[0]; sel = s; if (!s) { edit = null; fx = new Set(); rf = new Set(); ta.value = ''; $('.vp-sg').hidden = true; touched = Date.now(); endLoop(); } else if (loop) { const p = span(s); p ? C.setLoop(p) : endLoop(); }
    paint(); drawEd(); if (s && was !== s.b[0]) setTimeout(() => { if (!sel) return; const b = sc.getBoundingClientRect(), r = ed.getBoundingClientRect(), h = lineEl(sel.a[0]).getBoundingClientRect(), dy = Math.min(r.bottom - b.bottom + 12, h.top - b.top - 8); if (dy > 0 || h.top < b.top) sc.scrollBy({ top: dy, behavior: 'smooth' }); }, 340); }
  // 填写框开着时点字改范围：点选区里的字 = 只要这个字，再点一次 = 回到整句，点旁边的字 = 连着选过去
  const near = i => i >= sel.a[0] - 1 && i <= sel.b[0] + 1;
  function tap(p) { if (inR(p, sel)) return setSel(cmp(sel.a, sel.b) ? { a: p, b: p } : { a: [p[0], 0], b: last(p[0]) }); setSel({ a: cmp(p, sel.a) < 0 ? p : sel.a, b: cmp(p, sel.b) > 0 ? p : sel.b }); }
  const draft = () => { if (sel && !$('[data-a=add]').disabled) acts.add(); else setSel(null); };   // 写了一半就去点别处：先替他存上
  const pos = w => [+w.closest('.vp-ln').dataset.i, +w.dataset.j];
  let drag = null;   // 鼠标能直接拖着选；手机上拖动留给滚动
  $('.vp-ly').addEventListener('pointerdown', e => { drag = null; const w = e.target.closest('.vp-w'); if (w && e.pointerType === 'mouse' && !e.button && ready && !lock()) drag = { p: pos(w), on: false, down: true }; });
  el.addEventListener('pointermove', e => { if (!drag || !drag.down) return; const h = document.elementFromPoint(e.clientX, e.clientY), w = h && h.closest('.vp-w'); if (!w) return; const q = pos(w); if (!drag.on && !cmp(q, drag.p)) return; drag.on = true; setSel(cmp(q, drag.p) < 0 ? { a: q, b: drag.p } : { a: drag.p, b: q }); });
  el.addEventListener('pointerup', () => { if (drag) drag.down = false; });
  $('.vp-ly').onclick = e => {
    if (drag && drag.on) { drag = null; return; }
    const w = e.target.closest('.vp-w'), ln = e.target.closest('.vp-ln'), it = e.target.closest('.vp-it');
    if (ln) { const i = +ln.dataset.i; if (e.target.closest('.vp-cl')) return C.comment(i);
      if (e.target.closest('.vp-ad')) { if (!ready || lock()) return; draft(); return setSel({ a: [i, 0], b: last(i) }); }
      if (sel && near(i)) { if (w) tap(pos(w)); return; }
      if (L[i].t != null) { endLoop(); playUi(); touched = 0; C.seek(L[i].t); C.play(); } return; }
    if (it && e.target.closest('.vp-dn')) { const t = D.items.find(x => x.id === it.dataset.id), v = t.done ? 0 : 1, show = () => { it.classList.toggle('dn', !!t.done); it.querySelector('.vp-dn').setAttribute('aria-pressed', !!t.done); head(); };
      t.done = v; show(); C.call('/vp', { done: { id: t.id, v } }).then(j => { if (!j.ok) throw 0; }).catch(() => { t.done = v ? 0 : 1; show(); C.hud('没存上，再点一次'); }); return; }
    if (!it || lock()) return; const t = D.items.find(x => x.id === it.dataset.id);
    if (e.target.closest('.x')) { const bk = JSON.stringify(D); it.classList.add('out'); setTimeout(() => { D.items = D.items.filter(x => x !== t); if (edit === t.id) setSel(null); draw(); undo('已删除', bk); }, 300); return; }
    if (t.lost) return;
    draft(); edit = t.id; fx = new Set(t.fx); rf = new Set(t.refs); ta.value = t.note || ''; setSel({ a: t.a, b: t.b });
  };
  function addRefs(list) { list.forEach(r => { D.refs.push(r); rf.add(r.id); }); save(); drawRefs(); drawEd(); }   // 在选中歌词时加的参考，直接挂到这一处
  function undo(m, bk) { let t = el.querySelector('.vp-ud'); if (t) t.remove(); t = document.createElement('div'); t.className = 'vp-ud vp-ref'; t.style.cssText = 'position:absolute;left:50%;top:52px;z-index:3;transform:translateX(-50%);background:#ecebe8;color:#141518;padding:4px 6px 4px 16px;border-radius:99px;font-size:15px;white-space:nowrap;flex-wrap:nowrap;animation:cuIn .3s both'; t.innerHTML = `<span>${m}</span><button class="press" style="min-height:36px;padding:0 14px;border-radius:99px;background:rgba(0,0,0,.1);font-weight:700">撤销</button>`;
    t.querySelector('button').onclick = () => { const o = JSON.parse(bk); D.refs = o.refs; D.items = o.items; t.remove(); draw(); }; el.appendChild(t); clearTimeout(ut); ut = setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = 0; setTimeout(() => t.remove(), 300); }, 5000); }
  const acts = {
    clear: () => setSel(null), cm: () => C.comment(sel.a[0]),
    loop: () => { if (loop && !au.paused) { endLoop(); au.pause(); return playUi(); } const p = span(sel); loop = true; C.setLoop(p); C.seek(p[0]); C.play(); playUi(); },
    vid: () => fi.click(), song: () => { const f = $('.vp-sg'); f.hidden = !f.hidden; if (!f.hidden) f.querySelector('input').focus(); },
    send: async () => { setSel(null); const b = $('[data-a=send]');
      if (!D.sent && !D.free && !sure) { sure = setTimeout(() => { sure = 0; head(); }, 5000); head(); return; }   // 提交会锁定：再点一次才真的交
      clearTimeout(sure); sure = 0; b.disabled = true; const re = lock(); b.textContent = re ? '打开中' : '提交中';
      try { if (!re && !await flush()) throw 0; const j = await C.call('/vp/send', { on: re ? 0 : 1 }); if (!j.ok) throw 0; D.sent = j.sent; D.dirty = 0; if (D.sent) C.hud('已提交'); } catch (e) { head(); C.hud('没提交上，检查网络再试'); return; }
      draw(); sc.scrollTo({ top: 0, behavior: 'smooth' }); },
    open: async () => { const b = $('[data-a=open]'); b.disabled = true; try { const j = await C.call('/vp/open', { on: D.open ? 0 : 1 }); if (!j.ok) throw 0; D.open = j.open; C.hud(D.open ? '已开，客户看得到了' : '已关，客户看不到'); } catch (e) { C.hud('没改成，再点一次'); } b.disabled = false; head(); },
    link: async () => { const u = 'https://cumusic.work/chefdao/review/vp/#' + C.slug; try { await navigator.clipboard.writeText(u); C.hud(D.open ? '链接已复制' : '链接已复制，客户可见还没开'); } catch (e) { prompt('复制链接', u); } },
    add: () => { const v = { a: sel.a, b: sel.b, note: ta.value.trim(), fx: [...fx], refs: [...rf] }, o = edit && D.items.find(x => x.id === edit); let f = null;
      if (o) { Object.assign(o, v); if (!C.owner) o.done = 0; } else { v.id = f = uid(); D.items.push(v); } v.q = quote(v); if (o) o.q = v.q; sort(); ta.blur(); setSel(null); fresh = f; draw(); } };
  el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) acts[b.dataset.a](); });
  ta.oninput = okUi; ta.onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !$('[data-a=add]').disabled) { e.preventDefault(); acts.add(); } };
  // 录屏一个一个传；传的时候可以接着勾歌词
  let q = Promise.resolve();
  fi.onchange = () => { const fs = [...fi.files].filter(f => f.size <= 400 * 1048576 || (C.hud('「' + (f.name || '录屏') + '」超过 400MB，剪短一点再传'), false)), l = fs.map(f => ({ id: uid(), name: (f.name || '录屏').slice(0, 200) })); fi.value = ''; if (!l.length) return; l.forEach(r => up.set(r.id, 0)); addRefs(l); head();
    l.forEach((r, i) => { q = q.then(async () => { if (!up.has(r.id)) return;
      try { const d = await C.upload(fs[i], p => { if (!up.has(r.id)) throw new Error('cancel'); up.set(r.id, p); const x = $(`.vp-ref[data-id="${r.id}"] .pc`); if (x) x.textContent = p + '%'; });
        if (!up.has(r.id)) return; const x = D.refs.find(y => y.id === r.id); if (x) x.v = d.id; up.delete(r.id);
      } catch (e) { const c = !up.has(r.id); up.delete(r.id); if (c) return; D.refs = D.refs.filter(y => y.id !== r.id); rf.delete(r.id); D.items.forEach(t => t.refs = t.refs.filter(y => y !== r.id)); D.items = D.items.filter(t => t.fx.length || t.refs.length || t.note); C.hud(C.clipErr(e)); drawLy(); }
      save(); drawRefs(); if (sel) { drawChips(); okUi(); } head(); }); }); };
  $('.vp-sg').onsubmit = e => { e.preventDefault(); const i = $('.vp-sg input'), v = i.value.trim(); if (!v) return; i.value = ''; i.blur(); $('.vp-sg').hidden = true; addRefs([{ id: uid(), name: v }]); };

  /* 跟唱：播放在审听页自己的播放器里，这里只让歌词跟着走 */
  function playUi() { const on = loop && !au.paused; $('[data-a=loop]').innerHTML = (on ? IS : IP) + (on ? '停止' : '听这段'); }
  ['wheel', 'touchmove'].forEach(k => sc.addEventListener(k, () => touched = Date.now(), { passive: true }));
  function follow(go) { const t = C.time() + .05; let i = -1; L.forEach((l, j) => { if (l.t != null && !l.hd && l.t <= t) i = j; }); if (i === at) return; at = i; wd = [];
    $$('.vp-ln.now').forEach(x => x.classList.remove('now')); const d = lineEl(i); if (!d) return; d.classList.add('now'); wd = L[i].w ? [...d.querySelectorAll('.vp-w')] : []; if (go && !sel && !au.paused && Date.now() - touched > 4000) center(d, 'smooth'); }
  const center = (d, b) => sc.scrollTo({ top: d.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - sc.clientHeight * .4, behavior: b });
  // 当前句一个字一个字亮起来，算法同 player.js 的 lyrFill
  const fill = t => wd.forEach((w, j) => { const k = L[at] && L[at].tok[j]; if (!k) return; const d = Math.min(k.e - k.s, j === wd.length - 1 ? .5 : 1.2), v = Math.round(-40 + Math.max(0, Math.min(1, (t + .05 - k.s) / d)) * 140); if (w._q !== v) { w._q = v; w.style.setProperty('--q', v); } });
  const tick = () => { raf = requestAnimationFrame(tick); if (!el.offsetParent && getComputedStyle(el).display === 'none') return; follow(true); fill(C.time()); };
  const show = () => { const d = lineEl(at); if (d && !sel) center(d, 'auto'); };
  // 切了版本：歌词时间跟着变；只是时间变，不算改了单子
  const onVer = () => { const d = diff(), clean = ready && (lock() || !d.put.length && !d.del.length); L = mk(); if (clean) { srv.clear(); pack().forEach((v, k) => srv.set(k, v)); } at = -2; head(); if (sel) { drawEd(); if (loop) { const p = span(sel); p ? C.setLoop(p) : endLoop(); } } };
  const onK = e => { if (e.key !== 'Escape' || !sel) return; e.stopImmediatePropagation(); setSel(null); };
  au.addEventListener('play', playUi); au.addEventListener('pause', playUi); au.addEventListener('durationchange', onVer); addEventListener('cu-ver', onVer); document.addEventListener('keydown', onK, true);
  let dead = false;
  function close() { if (dead) return; dead = true; cancelAnimationFrame(raf); clearTimeout(ut); endLoop(); au.removeEventListener('play', playUi); au.removeEventListener('pause', playUi); au.removeEventListener('durationchange', onVer); removeEventListener('cu-ver', onVer); document.removeEventListener('keydown', onK, true); if (ready) flush(); }
  draw(); playUi(); tick(); show();
  // 先把歌词摆出来（能听能点），单子取回来再长出 ＋ 和已标的内容；上次没传上的几条接着传
  (async () => {
  for (let n = 0; !ready && !dead; n++) try { await pull(); ready = true; } catch (e) { $('.vp-hd small').textContent = '网络不稳，正在重试…'; await new Promise(r => setTimeout(r, Math.min(6000, 1500 * (n + 1)))); }
  if (dead) return; el.classList.add('rdy'); $('.vp-own').hidden = !C.owner;
  if (!lock()) try { const p = JSON.parse(localStorage.getItem(KEY) || 'null'); if (p) { (p.del || []).forEach(id => { D.refs = D.refs.filter(x => x.id !== id); D.items = D.items.filter(x => x.id !== id); });
    (p.put || []).forEach(x => { if (x.k === 'r') { D.refs = D.refs.filter(y => y.id !== x.id); D.refs.push({ id: x.id, name: x.name, v: x.v || '' }); } else { D.items = D.items.filter(y => y.id !== x.id); D.items.push(place({ ...x })); } }); sort(); } } catch (e) {}
  draw(); show();
  })();
  return { close, show };
};
