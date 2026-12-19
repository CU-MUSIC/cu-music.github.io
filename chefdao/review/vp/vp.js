// 制作单：长在全屏歌词里。勾歌词 → 写想要的效果（自定义优先，常用效果只是快捷键）→ 挂参考。
// 单子跟着歌走、不跟版本。还是样稿：只有自己的设备看得到，只存本机（localStorage vp:歌码），录屏只在当前页里
// 由 player.js 调用：cuVP({ host, slug, title, lines, off, dur, peaks, audio, seek, time, setLoop, toggle, play, onclose })
window.cuVP = C => {
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = t => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const FX = ['升调', '降调', '卡顿', '电话音', '失真', '反转'];
  const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, GAP = /^[-–—·.。…\s]*$/;
  const IP = ic('M8 5v14l11-7z'), IS = ic('M7 5h4v14H7zM13 5h4v14h-4z'), au = C.audio, dur = C.dur || 1;
  const L = C.lines.map((x, i) => {
    const txt = String(x.x || '').trim(), nx = C.lines.slice(i + 1).find(y => y.t != null), t = x.t == null ? null : x.t + C.off, e = t == null ? null : Math.min(nx ? nx.t + C.off : dur, t + 12);
    const tok = x.w && x.w.map(u => u[0]).join('') === x.x ? x.w.map(u => ({ x: u[0], s: t + u[1], e: t + u[1] + Math.max(.12, u[2]) })) : (txt.match(/[A-Za-z0-9'’\-]+\s*|\s+|[^\sA-Za-z0-9]/g) || []).map((c, j, a) => ({ x: c, s: t == null ? null : t + (e - t) * j / a.length, e: t == null ? null : t + (e - t) * (j + 1) / a.length }));
    return { txt, t, e, tok, hd: GAP.test(txt) || /^[\[【(（].*[\]】)）]$/.test(txt) };
  });
  const KEY = 'vp:' + C.slug, files = window.__vpFiles = window.__vpFiles || new Map(), uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  let D = { refs: [], items: [], sent: 0 }; try { D = { ...D, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
  // 歌词改过、位置对不上的条目不画（不删数据）
  const okAt = t => { const a = L[t.a[0]], b = L[t.b[0]]; return a && b && a.tok[t.a[1]] && b.tok[t.b[1]]; }, items = () => D.items.filter(okAt);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };

  const el = document.createElement('div'); el.className = 'vpm'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '制作单');
  el.innerHTML = `<header class="vp-hd"><button class="vp-ic press" data-a="close" aria-label="返回歌词">${ic('M15 5l-7 7 7 7')}</button><div><b>制作单</b><small></small></div><button class="vp-go press" data-a="send">提交</button></header>
    <div class="vp-sc"><div class="vp-in"><div class="vp-refs"></div><div class="vp-ly"></div></div></div>
    <footer class="vp-ft"><div class="vp-pl"><button class="vp-pb press" data-a="play"></button><canvas></canvas><time>0:00</time></div>
      <div class="vp-ed" hidden><div class="vp-sq"><p></p><button class="vp-lp press" data-a="loop">听这段</button><button class="x" data-a="clear" aria-label="取消选择">×</button></div>
        <div class="vp-r"><textarea maxlength="500" placeholder="想要的效果或感觉" aria-label="想要的效果或感觉"></textarea><button class="vp-go press" data-a="add">加入</button></div>
        <div class="vp-cs vp-fx" aria-label="常用效果"></div><div class="vp-cs vp-rf" aria-label="参考"></div>
        <form class="vp-sg" hidden><input maxlength="200" placeholder="歌手 - 歌名，第几秒" aria-label="参考歌名或链接"><button class="vp-go press">加入</button></form></div></footer>
    <input type="file" accept="video/*" multiple hidden>`;
  C.host.appendChild(el); C.host.classList.add('vping'); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)], ta = $('textarea'), ed = $('.vp-ed'), sc = $('.vp-sc'), cv = $('canvas'), cx = cv.getContext('2d'), fi = $('input[type=file]');
  let sel = null, edit = null, fx = new Set(), rf = new Set(), loop = false, fresh = null, raf = 0, at = -2, touched = 0, ut;
  const cmp = (p, q) => p[0] - q[0] || p[1] - q[1], inR = (p, r) => cmp(p, r.a) >= 0 && cmp(p, r.b) <= 0, last = i => [i, L[i].tok.length - 1];
  const quote = r => { const o = []; for (let i = r.a[0]; i <= r.b[0]; i++) if (!L[i].hd) o.push(L[i].tok.filter((_, j) => inR([i, j], r)).map(x => x.x).join('').trim()); return o.join(' / '); };
  const span = r => { const a = L[r.a[0]].tok[r.a[1]], b = L[r.b[0]].tok[r.b[1]]; return a && b && a.s != null && b.e != null ? [a.s, b.e] : null; };
  const refNo = id => D.refs.findIndex(x => x.id === id) + 1, lineEl = i => $(`.vp-ln[data-i="${i}"]`);

  function drawRefs() {
    $('.vp-refs').innerHTML = D.refs.map((r, i) => `<div class="vp-ref" data-id="${r.id}"><i>参考 ${i + 1}</i><button class="n">${esc(r.name)}</button><button class="x" aria-label="删除参考 ${i + 1}">×</button></div>`).join('');
    $$('.vp-ref').forEach(d => { const r = D.refs.find(x => x.id === d.dataset.id);
      d.querySelector('.n').onclick = () => { if (/^https?:\/\//.test(r.name)) return window.open(r.name, '_blank', 'noopener'); const v = d.querySelector('video'), f = files.get(r.id); if (v) return v.remove(); if (!f) return;
        au.pause(); const n = document.createElement('video'); n.controls = true; n.playsInline = true; n.src = f; d.appendChild(n); n.play().catch(() => {}); };
      d.querySelector('.x').onclick = () => { const bk = JSON.stringify(D); D.refs = D.refs.filter(x => x !== r); D.items.forEach(t => t.refs = t.refs.filter(x => x !== r.id)); D.items = D.items.filter(t => t.fx.length || t.refs.length || t.note); rf.delete(r.id); draw(); undo('已删除参考', bk); }; });
  }
  const itemHtml = t => `<div class="vp-it${fresh === t.id ? ' in' : ''}" data-id="${t.id}"><div><div class="vp-itb"><button class="e">${t.note ? `<p>${esc(t.note)}</p>` : ''}${t.fx.map(f => `<span class="vp-k">${esc(f)}</span>`).join('')}${t.refs.map(r => `<span class="vp-k r">参考 ${refNo(r)}</span>`).join('')}</button><button class="x" aria-label="删除这条">×</button></div></div></div>`;
  function drawLy() {
    const I = items();
    $('.vp-ly').innerHTML = L.map((l, i) => l.hd ? (GAP.test(l.txt) ? '<div class="vp-gap"></div>' : `<div class="vp-sec">${esc(l.txt)}</div>`)
      : `<div class="vp-ln" data-i="${i}"><button class="vp-ck" aria-label="选整句：${esc(l.txt)}"><i></i></button><div class="vp-tx">${l.tok.map((k, j) => `<span class="vp-w${I.some(t => inR([i, j], t)) ? ' mk' : ''}" data-j="${j}">${esc(k.x)}</span>`).join('')}</div></div>` + I.filter(t => t.b[0] === i).map(itemHtml).join('')).join('');
    fresh = null; at = -2; paint(); follow(false);
  }
  function paint() {
    $$('.vp-ln').forEach(d => { const i = +d.dataset.i, n = L[i].tok.length; d.classList.toggle('on', !!sel && inR([i, 0], sel) && inR(last(i), sel));
      d.querySelectorAll('.vp-w').forEach(w => { const p = [i, +w.dataset.j], s = !!sel && inR(p, sel); w.classList.toggle('s', s); w.classList.toggle('s0', s && (!p[1] || !cmp(p, sel.a))); w.classList.toggle('s1', s && (p[1] === n - 1 || !cmp(p, sel.b))); }); });
  }
  const okUi = () => { const b = $('[data-a=add]'); b.textContent = edit ? '保存' : '加入'; b.disabled = !(fx.size || rf.size || ta.value.trim()); };
  const tog = (set, v, b) => { set.has(v) ? set.delete(v) : set.add(v); b.setAttribute('aria-pressed', set.has(v)); okUi(); };
  function drawChips() {
    const cs = [...new Set([...FX, ...fx])]; $('.vp-fx').innerHTML = cs.map(f => `<button aria-pressed="${fx.has(f)}">${esc(f)}</button>`).join('');
    $$('.vp-fx button').forEach((b, i) => b.onclick = () => tog(fx, cs[i], b));
    $('.vp-rf').innerHTML = D.refs.map((r, i) => `<button class="rr" aria-pressed="${rf.has(r.id)}">参考 ${i + 1} · ${esc(r.name)}</button>`).join('') + '<button class="ad" data-a="vid">＋ 录屏</button><button class="ad" data-a="song">＋ 参考歌</button>';
    $$('.rr').forEach((b, i) => b.onclick = () => tog(rf, D.refs[i].id, b));
  }
  function drawEd() { const up = !!sel && !D.sent; if (ed.hidden === up) { ed.hidden = !up; $('.vp-pl').hidden = up; } if (!up) return;
    const sp = span(sel); $('.vp-sq p').innerHTML = esc(quote(sel)) + (sp ? `<small>${fmt(sp[0])}–${fmt(sp[1])}</small>` : ''); $('[data-a=loop]').hidden = !sp; playUi(); drawChips(); okUi(); }
  function head() { const n = items().length; $('.vp-hd small').textContent = C.title + (D.sent ? ' · 已提交 ' : ' · 已标 ') + n + ' 处'; const b = $('[data-a=send]'); b.textContent = D.sent ? '重新打开' : '提交'; b.disabled = !n; el.classList.toggle('sent', !!D.sent); }
  function draw() { save(); drawRefs(); drawLy(); drawEd(); head(); wave(); }
  function stopLoop() { if (loop) { loop = false; C.setLoop(null); au.pause(); } }
  function setSel(s) { const was = !!sel; sel = s; if (!s) { edit = null; fx = new Set(); rf = new Set(); ta.value = ''; $('.vp-sg').hidden = true; stopLoop(); } else if (loop) { const p = span(s); p ? C.setLoop(p) : stopLoop(); }
    paint(); drawEd(); wave(); if (s && !was) requestAnimationFrame(() => { const d = lineEl(s.b[0]); if (!d) return; const r = d.getBoundingClientRect(), b = sc.getBoundingClientRect().bottom; if (r.bottom > b - 12) sc.scrollBy({ top: r.bottom - b + 40, behavior: 'smooth' }); }); }
  // 点一下选中，再点别处 = 连着选到那里，点选区里面 = 重新从那里选，同一处再点 = 取消
  function tap(a, b) { if (D.sent) return; if (!sel || (inR(a, sel) && inR(b, sel))) return setSel(sel && !cmp(a, sel.a) && !cmp(b, sel.b) ? null : { a, b }); setSel({ a: cmp(a, sel.a) < 0 ? a : sel.a, b: cmp(b, sel.b) > 0 ? b : sel.b }); }
  const pos = w => [+w.closest('.vp-ln').dataset.i, +w.dataset.j];
  let drag = null;   // 鼠标能直接拖着选；手机上拖动留给滚动
  $('.vp-ly').addEventListener('pointerdown', e => { drag = null; const w = e.target.closest('.vp-w'); if (w && e.pointerType === 'mouse' && !e.button && !D.sent) drag = { p: pos(w), on: false, down: true }; });
  el.addEventListener('pointermove', e => { if (!drag || !drag.down) return; const h = document.elementFromPoint(e.clientX, e.clientY), w = h && h.closest('.vp-w'); if (!w) return; const q = pos(w); if (!drag.on && !cmp(q, drag.p)) return; drag.on = true; setSel(cmp(q, drag.p) < 0 ? { a: q, b: drag.p } : { a: drag.p, b: q }); });
  el.addEventListener('pointerup', () => { if (drag) drag.down = false; });
  $('.vp-ly').onclick = e => {
    if (drag && drag.on) { drag = null; return; }
    const w = e.target.closest('.vp-w'), ck = e.target.closest('.vp-ck'), it = e.target.closest('.vp-it');
    if (ck) { const i = +ck.parentNode.dataset.i; return tap([i, 0], last(i)); }
    if (w) { const p = pos(w); if (D.sent) { const t = L[p[0]].tok[p[1]].s; if (t != null) { C.seek(t); C.play(); } return; } return tap(p, p); }
    if (!it || D.sent) return; const t = D.items.find(x => x.id === it.dataset.id);
    if (e.target.closest('.x')) { const bk = JSON.stringify(D); it.classList.add('out'); setTimeout(() => { D.items = D.items.filter(x => x !== t); if (edit === t.id) setSel(null); draw(); undo('已删除', bk); }, 300); return; }
    setSel(null); edit = t.id; fx = new Set(t.fx); rf = new Set(t.refs); ta.value = t.note || ''; setSel({ a: t.a, b: t.b });
  };
  function addRefs(list) { list.forEach(r => { D.refs.push(r); rf.add(r.id); }); save(); drawRefs(); drawEd(); }   // 在选中歌词时加的参考，直接挂到这一处
  function undo(m, bk) { let t = el.querySelector('.vp-ud'); if (t) t.remove(); t = document.createElement('div'); t.className = 'vp-ud vp-ref'; t.style.cssText = 'position:absolute;left:50%;top:calc(70px + env(safe-area-inset-top));transform:translateX(-50%);background:#ecebe8;color:#141518;padding:4px 6px 4px 16px;border-radius:99px;font-size:15px;white-space:nowrap;flex-wrap:nowrap;animation:cuIn .3s both'; t.innerHTML = `<span>${m}</span><button class="press" style="min-height:36px;padding:0 14px;border-radius:99px;background:rgba(0,0,0,.1);font-weight:700">撤销</button>`;
    t.querySelector('button').onclick = () => { D = JSON.parse(bk); t.remove(); draw(); }; el.appendChild(t); clearTimeout(ut); ut = setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = 0; setTimeout(() => t.remove(), 300); }, 5000); }
  const acts = {
    close, clear: () => setSel(null), play: () => { if (loop) { loop = false; C.setLoop(null); } C.toggle(); },
    loop: () => { if (loop && !au.paused) return stopLoop(), playUi(); const p = span(sel); loop = true; C.setLoop(p); C.seek(p[0]); C.play(); },
    vid: () => fi.click(), song: () => { const f = $('.vp-sg'); f.hidden = !f.hidden; if (!f.hidden) f.querySelector('input').focus(); },
    send: () => { setSel(null); D.sent = D.sent ? 0 : Date.now(); draw(); sc.scrollTo({ top: 0, behavior: 'smooth' }); },
    add: () => { const v = { a: sel.a, b: sel.b, note: ta.value.trim(), fx: [...fx], refs: [...rf] }, o = edit && D.items.find(x => x.id === edit); let f = null;
      if (o) Object.assign(o, v); else { v.id = f = uid(); D.items.push(v); } D.items.sort((x, y) => cmp(x.a, y.a)); ta.blur(); setSel(null); fresh = f; draw(); } };
  el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) acts[b.dataset.a](); });
  ta.oninput = okUi; ta.onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !$('[data-a=add]').disabled) { e.preventDefault(); acts.add(); } };
  fi.onchange = () => { const l = [...fi.files].map(f => { const id = uid(); files.set(id, URL.createObjectURL(f)); return { id, name: f.name || '录屏' }; }); fi.value = ''; addRefs(l); };
  $('.vp-sg').onsubmit = e => { e.preventDefault(); const i = $('.vp-sg input'), v = i.value.trim(); if (!v) return; i.value = ''; i.blur(); $('.vp-sg').hidden = true; addRefs([{ id: uid(), name: v }]); };

  /* 播放：用审听页自己的播放器，这里只画 */
  function playUi() { const p = !au.paused; $('[data-a=play]').innerHTML = p ? IS : IP; $('[data-a=play]').setAttribute('aria-label', p ? '暂停' : '播放'); $('[data-a=loop]').textContent = loop && p ? '停止' : '听这段'; }
  function wave() { const W = cv.clientWidth, H = 54, d = devicePixelRatio || 1; if (!W) return; if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = H * d; }
    const P = C.peaks, n = Math.floor(W / 4), u = C.time() / dur, mx = Math.max(...P, .01); cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, W, H);
    for (let i = 0; i < n; i++) { const h = Math.max(2, (P[Math.floor(i / n * P.length)] || 0) / mx * 36); cx.fillStyle = i / n <= u ? '#ecebe8' : 'rgba(236,235,232,.3)'; cx.fillRect(i * 4, 19 - h / 2, 2.5, h); }
    cx.fillStyle = 'rgba(236,235,232,.75)'; items().forEach(t => { const s = span(t); if (s) cx.fillRect(s[0] / dur * W, 44, Math.max(5, (s[1] - s[0]) / dur * W), 6); }); }
  cv.onclick = e => { const r = cv.getBoundingClientRect(); touched = 0; C.seek((e.clientX - r.left) / r.width * dur); C.play(); };
  ['wheel', 'touchmove'].forEach(k => sc.addEventListener(k, () => touched = Date.now(), { passive: true }));
  function follow(go) { const t = C.time() + .05; let i = -1; L.forEach((l, j) => { if (l.t != null && !l.hd && l.t <= t) i = j; }); if (i === at) return; at = i;
    $$('.vp-ln.now').forEach(x => x.classList.remove('now')); const d = lineEl(i); if (!d) return; d.classList.add('now'); if (go && !sel && !au.paused && Date.now() - touched > 4000) center(d, 'smooth'); }
  const center = (d, b) => sc.scrollTo({ top: d.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - sc.clientHeight * .4, behavior: b });
  let lt = -1; const tick = () => { raf = requestAnimationFrame(tick); const t = C.time(); if (Math.abs(t - lt) < .03) return; lt = t; $('.vp-pl time').textContent = fmt(t); wave(); follow(true); };
  const onK = e => { if (e.key !== 'Escape') return; e.stopImmediatePropagation(); sel ? setSel(null) : close(); };
  au.addEventListener('play', playUi); au.addEventListener('pause', playUi); document.addEventListener('keydown', onK, true); addEventListener('resize', wave);
  function close() { cancelAnimationFrame(raf); clearTimeout(ut); stopLoop(); au.removeEventListener('play', playUi); au.removeEventListener('pause', playUi); document.removeEventListener('keydown', onK, true); removeEventListener('resize', wave);
    el.classList.remove('in'); C.host.classList.remove('vping'); setTimeout(() => el.remove(), 420); if (C.onclose) C.onclose(items().length); }
  draw(); playUi(); tick(); { const d = lineEl(at); if (d && C.time() > 1) center(d, 'auto'); }
  return { close };
};
