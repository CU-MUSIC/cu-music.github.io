// 人声制作单（样稿）：勾歌词 → 选效果 → 挂参考。单子跟着歌走，不跟版本。只存本机（localStorage vp:歌码）
(async () => {
  const $ = s => document.querySelector(s), esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = t => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const die = m => { $('#boot').textContent = m; }, ub = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const FX = { a: ['升调', '降调', '卡顿', '反转', '电话音', '失真', '加宽', '回声', '更大空间', 'Ad-lib 摆位', 'Double 对齐'],
    b: ['梦核', '迷幻', '压迫', '松弛', '凶', '冷', '贴耳', '遥远', '复古', '故障', '保持干净'] };
  const key = ls.get('insights:key'), slug = location.hash.slice(1).replace(/[^a-z0-9]/g, '');
  if (!key) return die('暂未开放'); if (!slug) return die('链接不完整');
  addEventListener('hashchange', () => location.reload());
  const API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : 'https://stats.cumusic.work';

  /* 取歌、解密（和审听页同一套） */
  let S, LY, K;
  const keyFor = async (pw, salt) => crypto.subtle.deriveKey({ name: 'PBKDF2', salt: ub(salt), iterations: S.iter, hash: 'SHA-256' }, await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const open = (k, u) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, k, u.subarray(12)), dec = async (k, b) => new TextDecoder().decode(await open(k, ub(b)));
  try { const j = await (await fetch(API + '/rs?s=' + slug, { cache: 'no-store', headers: { Authorization: 'Bearer ' + key } })).json(); if (!j.ok) return die('未找到该曲目'); S = j.song; } catch (e) { return die('网络连接异常，请刷新'); }
  const P = S.project, pjk = P ? 'review:pj:' + P.slug : '', tries = [...new Set([S.auto, ls.get('review:pw:' + slug), pjk && ls.get(pjk), pjk && ls.get(pjk + ':last'), 'cu-open'].filter(Boolean))];
  for (const pw of tries) {
    try { const k = await keyFor(pw, S.salt); await open(k, ub(S.check)); K = k; break; } catch (e) {}
    if (P && P.wrap && P.salt) try { const pk = await keyFor(pw, P.salt), k = await keyFor(await dec(pk, P.wrap), S.salt); await open(k, ub(S.check)); K = k; break; } catch (e) {}
  }
  if (!K) return die('先在审听页打开一次这首歌，再回到这里');
  try { LY = JSON.parse(await dec(K, S.lyrics)); } catch (e) {}
  if (!LY || !LY.lines || !LY.lines.length) return die('这首歌还没有录入歌词');
  const V = S.versions[S.versions.length - 1], off = (LY.off && +LY.off[V.ver]) || 0, dur = V.duration || 1;

  /* 歌词拆成词：有逐字时间用逐字时间，没有就按字数平均 */
  const L = LY.lines.map((x, i) => {
    const txt = String(x.x || '').trim(), nx = LY.lines.slice(i + 1).find(y => y.t != null), t = x.t == null ? null : x.t + off, e = t == null ? null : Math.min(nx ? nx.t + off : dur, t + 12);
    const tok = x.w && x.w.map(u => u[0]).join('') === x.x ? x.w.map(u => ({ x: u[0], s: t + u[1], e: t + u[1] + Math.max(.12, u[2]) })) : (txt.match(/[A-Za-z0-9'’\-]+\s*|\s+|[^\sA-Za-z0-9]/g) || []).map((c, j, a) => ({ x: c, s: t == null ? null : t + (e - t) * j / a.length, e: t == null ? null : t + (e - t) * (j + 1) / a.length }));
    return { txt, t, e, tok, hd: !txt || /^[-–—·.。…\s]+$/.test(txt) || /^[\[【(（].*[\]】)）]$/.test(txt) };
  });

  /* 单子 */
  let D = { mode: 'a', refs: [], items: [], sent: 0 }; try { D = { ...D, ...JSON.parse(ls.get('vp:' + slug) || '{}') }; } catch (e) {}
  const save = () => ls.set('vp:' + slug, JSON.stringify(D)), files = new Map(), uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  let sel = null, edit = null, pick = { fx: new Set(), refs: new Set() }, loop = null, fresh = null;
  const cmp = (p, q) => p[0] - q[0] || p[1] - q[1], inR = (p, r) => cmp(p, r.a) >= 0 && cmp(p, r.b) <= 0, last = i => [i, L[i].tok.length - 1];
  const quote = r => { const o = []; for (let i = r.a[0]; i <= r.b[0]; i++) if (!L[i].hd) o.push(L[i].tok.filter((_, j) => inR([i, j], r)).map(x => x.x).join('').trim()); return o.join(' / '); };
  const span = r => { const a = L[r.a[0]].tok[r.a[1]], b = L[r.b[0]].tok[r.b[1]]; return a && b && a.s != null && b.e != null ? [a.s, b.e] : null; };
  const refNo = id => D.refs.findIndex(x => x.id === id) + 1;

  function drawRefs() {
    $('#refs').innerHTML = D.refs.map((r, i) => `<div class="ref" data-id="${r.id}"><b>${i + 1}</b><button class="n">${esc(r.name)}</button><button class="x" aria-label="删除参考 ${i + 1}">×</button></div>`).join('');
    $('#refs').querySelectorAll('.ref').forEach(el => { const r = D.refs.find(x => x.id === el.dataset.id);
      el.querySelector('.n').onclick = () => { if (/^https?:\/\//.test(r.name)) return window.open(r.name, '_blank', 'noopener'); const f = files.get(r.id), v = el.querySelector('video'); if (v) return v.remove(); if (!f) return;
        au.pause(); const vd = document.createElement('video'); vd.controls = true; vd.playsInline = true; vd.src = f; el.appendChild(vd); vd.play().catch(() => {}); };
      el.querySelector('.x').onclick = () => { const bk = JSON.stringify(D); D.refs = D.refs.filter(x => x !== r); D.items.forEach(t => t.refs = t.refs.filter(x => x !== r.id)); D.items = D.items.filter(t => t.fx.length || t.refs.length || t.note); pick.refs.delete(r.id); draw(); undo('已删除参考', bk); }; });
  }
  function drawLyrics() {
    $('#ly').innerHTML = L.map((l, i) => { if (l.hd) return l.txt ? `<div class="hd">${/^[-–—·.。…\s]+$/.test(l.txt) ? '间奏' : esc(l.txt)}</div>` : '';
      const w = l.tok.map((k, j) => `<span class="w${D.items.some(t => inR([i, j], t)) ? ' mk' : ''}" data-i="${i}" data-j="${j}">${esc(k.x)}</span>`).join('');
      return `<div class="ln" data-i="${i}"><button class="ck" data-i="${i}" aria-label="选整句：${esc(l.txt)}"><i></i></button><div class="tx">${w}</div></div>` + D.items.filter(t => t.b[0] === i).map(itemHtml).join(''); }).join('');
    fresh = null; paintSel();
  }
  const itemHtml = t => `<div class="it${fresh === t.id ? ' in' : ''}" data-id="${t.id}"><div><div class="itb"><button class="e">${t.fx.map(f => `<span class="k">${esc(f)}</span>`).join('')}${t.refs.map(r => `<span class="k r">参考 ${refNo(r)}</span>`).join('')}${t.note ? `<em>${esc(t.note)}</em>` : ''}</button><button class="x" aria-label="删除这条">×</button></div></div></div>`;
  function paintSel() {
    document.querySelectorAll('.w').forEach(w => { const p = [+w.dataset.i, +w.dataset.j], s = sel && inR(p, sel), n = L[p[0]].tok.length;
      w.classList.toggle('s', !!s); w.classList.toggle('s0', !!s && (!p[1] || !cmp(p, sel.a))); w.classList.toggle('s1', !!s && (p[1] === n - 1 || !cmp(p, sel.b))); });
    document.querySelectorAll('.ln').forEach(el => { const i = +el.dataset.i; el.classList.toggle('on', !!sel && inR([i, 0], sel) && inR(last(i), sel)); });
  }
  function drawSheet() {
    const up = !!sel && !D.sent; document.body.classList.toggle('sheeton', up); $('#sheet').classList.toggle('up', up); $('#sheet').inert = !up; if (!up) return;
    const sp = span(sel); $('#sqT').innerHTML = esc(quote(sel)) + (sp ? `<small>${fmt(sp[0])}–${fmt(sp[1])}</small>` : ''); $('#loop').hidden = !sp; $('#loop').textContent = loop && !au.paused ? '停止' : '听这段';
    const cs = [...new Set([...FX[D.mode], ...pick.fx])];
    $('#fx').innerHTML = cs.map(f => `<button aria-pressed="${pick.fx.has(f)}">${esc(f)}</button>`).join('');
    $('#fx').querySelectorAll('button').forEach((b, i) => b.onclick = () => { const f = cs[i], on = !pick.fx.has(f); on ? pick.fx.add(f) : pick.fx.delete(f); b.setAttribute('aria-pressed', on); okUi(); });
    $('#rf').hidden = !D.refs.length;
    $('#rf').innerHTML = D.refs.map((r, i) => `<button aria-pressed="${pick.refs.has(r.id)}">参考 ${i + 1} · ${esc(r.name.slice(0, 16))}</button>`).join('');
    $('#rf').querySelectorAll('button').forEach((b, i) => b.onclick = () => { const id = D.refs[i].id, on = !pick.refs.has(id); on ? pick.refs.add(id) : pick.refs.delete(id); b.setAttribute('aria-pressed', on); okUi(); });
    okUi(); document.body.style.setProperty('--sh', $('#sheet').offsetHeight + 'px');
  }
  const okUi = () => { $('#ok').textContent = edit ? '保存' : '加入'; $('#ok').disabled = !(pick.fx.size || pick.refs.size || $('#nt').value.trim()); };
  function drawBar() {
    const n = D.items.length; $('#cnt').innerHTML = D.sent ? `已提交<small>${n} 处 · ${new Date(D.sent).getMonth() + 1}/${new Date(D.sent).getDate()}</small>` : n ? `已标 ${n} 处<small>${D.refs.length ? D.refs.length + ' 个参考' : '没有参考'}</small>` : '勾选歌词，选择效果';
    $('#send').textContent = D.sent ? '重新打开' : '提交'; $('#send').disabled = !n;
    document.body.classList.toggle('done', !!D.sent); $('#plans').hidden = !(D.sent && D.mode === 'b');
    $('#seg').classList.toggle('b', D.mode === 'b'); $('#seg').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === D.mode));
  }
  function draw() { save(); drawRefs(); drawLyrics(); drawSheet(); drawBar(); wave(); }
  function setSel(s) { const was = !!sel; sel = s; if (!s) { edit = null; pick = { fx: new Set(), refs: new Set() }; $('#nt').value = ''; if (loop) { loop = null; au.pause(); } } else if (loop) loop = span(s);
    paintSel(); drawSheet(); wave();
    if (s && !was) setTimeout(() => { const el = document.querySelector('.ln[data-i="' + s.b[0] + '"]'); if (!el) return; const r = el.getBoundingClientRect(), lim = innerHeight - $('#sheet').offsetHeight - 20; if (r.bottom > lim) scrollBy({ top: r.bottom - lim + 30, behavior: 'smooth' }); }, 60); }
  // 点一个字 = 选中它；再点别处 = 选到那里；点选区里面 = 从那里重新选。左边圆圈按整句选
  function tap(a, b) {
    if (D.sent) return;
    if (!sel || (inR(a, sel) && inR(b, sel))) { const same = sel && !cmp(a, sel.a) && !cmp(b, sel.b); return setSel(same ? null : { a, b }); }
    setSel({ a: cmp(a, sel.a) < 0 ? a : sel.a, b: cmp(b, sel.b) > 0 ? b : sel.b });
  }
  let drag = null;   // 鼠标可以直接拖着选；手机上拖动留给滚动，用点的
  $('#ly').addEventListener('pointerdown', e => { const w = e.target.closest('.w'); if (w && e.pointerType === 'mouse' && e.button === 0 && !D.sent) drag = { p: [+w.dataset.i, +w.dataset.j], on: false }; });
  addEventListener('pointermove', e => { if (!drag) return; const w = document.elementFromPoint(e.clientX, e.clientY); const el = w && w.closest('.w'); if (!el) return; const q = [+el.dataset.i, +el.dataset.j];
    if (!drag.on && !cmp(q, drag.p)) return; drag.on = true; setSel(cmp(q, drag.p) < 0 ? { a: q, b: drag.p } : { a: drag.p, b: q }); });
  addEventListener('pointerup', () => { if (drag && drag.on) { const d = drag; setTimeout(() => { if (drag === d) drag = null; }, 0); } else drag = null; });
  $('#ly').onclick = e => {
    if (drag && drag.on) { drag = null; return; }
    const ck = e.target.closest('.ck'), w = e.target.closest('.w'), it = e.target.closest('.it');
    if (ck) { const i = +ck.dataset.i; return tap([i, 0], last(i)); }
    if (w) { if (D.sent) { const t = L[+w.dataset.i].tok[+w.dataset.j].s; if (t != null) playAt(t); return; } const p = [+w.dataset.i, +w.dataset.j]; return tap(p, p); }
    if (!it || D.sent) return; const t = D.items.find(x => x.id === it.dataset.id);
    if (e.target.closest('.x')) { const bk = JSON.stringify(D); it.classList.add('out'); setTimeout(() => { D.items = D.items.filter(x => x !== t); if (edit === t.id) setSel(null); draw(); undo('已删除', bk); }, 320); return; }
    setSel(null); edit = t.id; pick = { fx: new Set(t.fx), refs: new Set(t.refs) }; $('#nt').value = t.note || ''; setSel({ a: t.a, b: t.b });
  };
  $('#ok').onclick = () => { const v = { a: sel.a, b: sel.b, fx: [...pick.fx], refs: [...pick.refs], note: $('#nt').value.trim() }, o = edit && D.items.find(x => x.id === edit);
    if (o) Object.assign(o, v); else { v.id = fresh = uid(); D.items.push(v); } D.items.sort((x, y) => cmp(x.a, y.a)); const f = fresh; $('#nt').blur(); setSel(null); fresh = f; draw(); };
  $('#sx').onclick = () => setSel(null); $('#nt').oninput = okUi;
  addEventListener('keydown', e => { if (e.key === 'Escape') setSel(null); });
  let ut; function undo(m, bk) { const t = $('#toast'); t.querySelector('span').textContent = m; t.classList.add('up'); clearTimeout(ut); ut = setTimeout(() => t.classList.remove('up'), 5000); t.querySelector('button').onclick = () => { D = JSON.parse(bk); t.classList.remove('up'); draw(); }; }
  $('#seg').onclick = e => { const b = e.target.closest('button'); if (!b || D.sent) return; D.mode = b.dataset.m; save(); drawBar(); drawSheet(); };
  $('#addV').onclick = () => $('#file').click();
  $('#file').onchange = e => { [...e.target.files].forEach(f => { const id = uid(); files.set(id, URL.createObjectURL(f)); D.refs.push({ id, name: f.name || '录屏' }); }); e.target.value = ''; draw(); };
  $('#addS').onclick = () => { $('#songF').hidden = !$('#songF').hidden; if (!$('#songF').hidden) $('#songI').focus(); };
  $('#songF').onsubmit = e => { e.preventDefault(); const v = $('#songI').value.trim(); if (!v) return; D.refs.push({ id: uid(), name: v }); $('#songI').value = ''; draw(); };
  $('#send').onclick = () => { setSel(null); D.sent = D.sent ? 0 : Date.now(); draw(); scrollTo({ top: 0, behavior: 'smooth' }); };

  /* 播放：第一次点才下载 */
  const au = $('#au'), IC = { p: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>', s: '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>' };
  let ready = null; const load = () => ready || (ready = (async () => { $('#play').classList.add('ld'); try {
    const path = V.audio, urls = path.startsWith('/ra/') ? [API + path, 'https://cumusic-audio.b-cdn.net' + path] : [path]; let u;
    for (const x of urls) try { const r = await fetch(x); if (r.ok) { u = new Uint8Array(await r.arrayBuffer()); break; } } catch (e) {}
    au.src = URL.createObjectURL(new Blob([await open(K, u)], { type: V.mime || 'audio/mpeg' }));
    await new Promise((ok, no) => { au.onloadedmetadata = ok; au.onerror = no; au.load(); }); } catch (e) { ready = null; throw e; } finally { $('#play').classList.remove('ld'); } })());
  async function playAt(t) { try { await load(); if (t != null) au.currentTime = t; await au.play(); } catch (e) { $('#tm').textContent = '再点一次'; } }
  $('#play').innerHTML = IC.p; $('#play').onclick = () => { loop = null; au.paused ? playAt(null) : au.pause(); };
  $('#loop').onclick = () => { if (loop && !au.paused) { loop = null; au.pause(); return; } loop = span(sel); playAt(loop[0]); };
  au.onplay = au.onpause = () => { $('#play').innerHTML = au.paused ? IC.p : IC.s; $('#play').setAttribute('aria-label', au.paused ? '播放' : '暂停'); $('#loop').textContent = loop && !au.paused ? '停止' : '听这段'; if (!au.paused) tick(); };

  /* 时间轴：上面波形，下面一块一块是标过的地方 */
  const cv = $('#cv'), cx = cv.getContext('2d'), PK = V.peaks || [];
  function wave() { const W = cv.clientWidth, H = 54, d = devicePixelRatio || 1; if (!W) return; if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = H * d; }
    cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, W, H); const n = Math.floor(W / 3), now = au.currentTime / dur, mx = Math.max(...PK, .01);
    for (let i = 0; i < n; i++) { const h = Math.max(2, (PK[Math.floor(i / n * PK.length)] || 0) / mx * 34); cx.fillStyle = i / n <= now && now ? '#ebe9e5' : 'rgba(236,234,230,.28)'; cx.fillRect(i * 3, 18 - h / 2, 2, h); }
    const blk = (r, c) => { const s = span(r); if (!s) return; cx.fillStyle = c; cx.beginPath(); const x = s[0] / dur * W, w = Math.max(5, (s[1] - s[0]) / dur * W); cx.roundRect ? cx.roundRect(x, 42, w, 8, 3) : cx.rect(x, 42, w, 8); cx.fill(); };
    D.items.forEach(t => blk(t, 'rgba(236,234,230,.6)')); if (sel) blk(sel, '#fff'); }
  cv.onclick = e => { const r = cv.getBoundingClientRect(), t = (e.clientX - r.left) / r.width * dur, i = L.findIndex(l => l.t != null && l.e > t); loop = null; goLine(i); playAt(t); };
  const goLine = i => { const el = document.querySelector('.ln[data-i="' + i + '"]'); if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * .3, behavior: 'smooth' }); };
  let at = -1, touched = 0; ['wheel', 'touchmove'].forEach(k => addEventListener(k, () => touched = Date.now(), { passive: true }));
  function tick() { const t = au.currentTime; if (loop && (t >= loop[1] || t < loop[0] - .5)) au.currentTime = loop[0];
    $('#tm').textContent = fmt(t); wave(); let i = -1; L.forEach((l, j) => { if (l.t != null && l.t <= t && !l.hd) i = j; });
    if (i !== at) { document.querySelectorAll('.ln.now').forEach(x => x.classList.remove('now')); const el = document.querySelector('.ln[data-i="' + i + '"]'); if (el) el.classList.add('now'); at = i; if (!sel && !loop && Date.now() - touched > 4000) goLine(i); }
    if (!au.paused) requestAnimationFrame(tick); }
  addEventListener('resize', () => { wave(); if (sel) document.body.style.setProperty('--sh', $('#sheet').offsetHeight + 'px'); });
  $('#sub').textContent = S.title.replace(/^\d+\.\s*/, '') + (S.artist ? ' · ' + S.artist : '');
  draw(); $('#boot').classList.add('off');
})();
