// 专辑页手机版面：把 index.html 画好的东西重新摆一遍，不重写功能（播放、密码、红点、通知、改进度、收款都还是原来那套）。样式在 phone.css
// 客户：大封面 + 曲目｜详情。你自己的设备（o.own）：小封面 + 三个数 + 曲目｜进度｜收款｜数据
window.cuEpPhone = (P, o) => {
  const $ = (q, r) => (r || document).querySelector(q), root = document.documentElement, m = $('#m'), list = $('#list'), cv = $('.cv', m); if (!m || !list || !cv || $('.eph')) return;
  const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h) n.innerHTML = h; return n; };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, r0 = cv.getBoundingClientRect(), desk = root.classList.contains('epdk');   // desk：电脑版，左右两栏，只有右边的列表滚动
  document.body.classList.remove('kb'); scrollTo(0, 0);

  /* 头：大封面居中，下面歌名、歌手、播放键、进度，接着就是歌单 */
  const hd = el('header', 'eph'), sub = el('div', 'epsub'), top = el('div', 'eptop', '<b></b><button type="button" id="epTp"><svg viewBox="0 0 16 16"><path d="M4 2.200v11.600L13.500 8z"/></svg></button>');
  $('b', top).textContent = P.title || 'CU MUSIC'; if (o.own) root.classList.add('epm');
  const pa = $('#pa'), tp = $('#epTp', top), apg = $('.apg', list), h1 = $('h1', m);
  m.prepend(hd); [$('.ar', m), $('.kind', m)].forEach(n => n && sub.append(n)); [cv, h1, sub, pa].forEach(n => n && hd.append(n)); if (apg) hd.after(apg); m.after(top);
  if (!pa) tp.remove();
  const due = $('.adue'); if (due) m.prepend(due);   // 归档日期原来浮在最上面，会压住歌名：改成占一行
  /* 背景：封面糊成色块，两层慢慢反着转，颜色从封面晕出去（和单曲页全屏歌词同一套）。只糊一次，之后只转 */
  const bg = el('div', 'epbg', '<i></i>'), cu = (cv.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/) || [])[1], im = new Image(); document.body.prepend(bg);
  im.onload = () => { if (!im.width) return; const bake = crop => { let n = 12, c = document.createElement('canvas'), g; c.width = c.height = n; g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      const k = Math.min(im.width, im.height) * crop; g.drawImage(im, (im.width - k) / 2, (im.height - k) / 2, k, k, 0, 0, n, n);
      while (n < 192) { n *= 2; const b = document.createElement('canvas'); b.width = b.height = n; g = b.getContext('2d'); g.drawImage(c, 0, 0, n, n); g.globalAlpha = .5; const d = n / 24; [[d, 0], [-d, 0], [0, d], [0, -d]].forEach(q => g.drawImage(c, q[0], q[1], n, n)); c = b; } return c; };
    const a = bake(1), b = bake(.6), g = b.getContext('2d'), n = b.width, k = g.createRadialGradient(n / 2, n / 2, n * .12, n / 2, n / 2, n / 2); k.addColorStop(0, '#000'); k.addColorStop(1, 'transparent'); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.fillStyle = k; g.fillRect(0, 0, n, n);
    a.className = 'b1'; b.className = 'b2'; bg.firstChild.append(a, b); if (!calm) bg.animate([{ opacity: 0 }, { opacity: 1 }], 600); };
  if (cu) im.src = cu;
  /* 每首只回答两件事：这首现在到哪一步（右边），最近有什么变化（歌名下面）。等着听的最醒目；红点挪到最左边，歌名才对得齐 */
  const same = String(P.artist || '').trim(), short = x => x.replace(/^更新\s*/, '').replace(/^(.*(?:今天|昨天|前|月.*日|\d))\s+\d{1,2}:\d{2}$/, '$1');
  const dress = r => { const g = $('.pg:not(.ok)', r), t = $('.t', r), m1 = $('.m', r); if (!t || !m1 || r.classList.contains('lk')) return;
    const ar = $('i', t); if (ar && ar.textContent.trim() === same) ar.classList.add('same');
    const u = $('i', m1), when = u ? short(u.textContent.trim()) : ''; if (when) r.dataset.w = when;
    const [st = '', ...rest] = g ? g.textContent.split(' · ') : [], more = rest.map(x => x.replace(/\s*交付\s*$/, '').trim()), done = /已交付|定稿/.test(st);
    t.querySelectorAll('.sb').forEach(n => n.remove()); m1.querySelectorAll('.st').forEach(n => n.remove());
    const sb = el('em', 'sb'); sb.append(el('u', '', '新版本 · '), [...more, r.dataset.w && !more.some(x => /预计/.test(x)) ? r.dataset.w : ''].filter(Boolean).join(' · ')); t.append(sb);
    if (st) { const b = el('b', 'st' + (/^待审听/.test(st) ? ' wt' : done ? ' dn' : '')); b.textContent = st; if (done) b.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 16 16"><path d="M3.500 8.500l3 3 6-7"/></svg>'); m1.append(b); } if (g) g.classList.add('ok'); };
  list.querySelectorAll('.tr').forEach(dress); new MutationObserver(q => new Set(q.map(x => x.target.closest && x.target.closest('.tr'))).forEach(r => r && $('.pg:not(.ok)', r) && dress(r))).observe(list, { childList: true, subtree: true });
  root.classList.add('epo');
  /* 封面从解锁页的位置缩过来；之后跟着滚动：往上滑收小，往下拉放大 */
  const r1 = cv.getBoundingClientRect(); if (!calm && r0.width && r1.width) cv.animate([{ transform: `translate(${r0.left + r0.width / 2 - r1.left - r1.width / 2}px,${r0.top + r0.height / 2 - r1.top - r1.height / 2}px) scale(${r0.width / r1.width})` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.32,.72,0,1)' });
  let raf = 0, pin = () => {}; const roll = () => { raf = 0; const y = m.scrollTop, h = cv.offsetHeight || 1; if (!calm && !desk) cv.style.transform = y > 0 ? `translateY(${Math.min(y, h) * .14}px) scale(${1 - Math.min(y / h, 1) * .3})` : y < 0 && !o.own ? `scale(${1 - y / h})` : 'none'; top.classList.toggle('in', !!h1 && h1.getBoundingClientRect().bottom < top.offsetHeight - 6); pin(); };
  m.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(roll); }, { passive: true }); roll();

  /* 播放键跟着底部播放条：在放就变暂停 */
  if (pa) { const first = pa.onclick, word = [...pa.childNodes].reverse().find(n => n.textContent.trim()), go = e => { e.stopPropagation(); if (o.now()) o.toggle(); else first.call(pa, e); }; pa.onclick = tp.onclick = go; tp.setAttribute('aria-label', '播放');
    const on = () => { const b = $('#epbar'), p = !!b && b.classList.contains('playing'); [pa, tp].forEach(x => x.classList.toggle('on', p)); if (word) word.textContent = p ? '暂停' : '播放'; tp.setAttribute('aria-label', p ? '暂停' : '播放'); };
    let bar = null; new MutationObserver(() => { const b = $('#epbar'); if (b && b !== bar) { bar = b; new MutationObserver(on).observe(b, { attributes: true, attributeFilter: ['class'] }); on(); } }).observe(document.body, { childList: true }); }

  /* 专辑头不动，下面分块。滑块跟着手指走，能左右滑、能点、能拖 */
  const TB = o.own ? ['曲目', '进度', '收款', '数据'] : ['曲目', '详情'], N = TB.length, pg = el('div', 'eppg'), sw = el('div', 'epsw', '<div class="epseg" role="tablist" style="--n:' + N + '"><i></i>' + TB.map(x => '<button type="button" role="tab">' + x + '</button>').join('') + '</div>'), sg = sw.firstChild, pn = [list, ...TB.slice(1).map(x => { const d = el('section', 'epdt em-b'); d.setAttribute('aria-label', x); return d; })];
  list.before(sw, pg); pg.append(...pn);
  const st = apg ? apg.querySelectorAll('.aps span') : [], polish = st[1] ? $('b', st[1]).textContent : '';
  /* 制作进度：整段时间压进一屏宽，每首一行，不用左右拖 */
  const calM = c => { const { rows, d0, d1, own } = c, L = d1 - d0 + 1, X = k => ((Math.max(k, d0) - d0) / L * 100).toFixed(2), D = k => new Date(k * 864e5), e = el('section', 'epcal'), avg = rows.filter(r => r.done && r.s !== null), av = avg.length ? avg.reduce((a, r) => a + r.n, 0) / avg.length : 0, hf = h => Math.round(h * 10) / 10 + ' 小时';
    let ax = '', lx = -99; for (let k = d0; k <= d1; k++) if (k === d0 || D(k).getUTCDate() === 1) { const x = +X(k); if (x - lx > 13 && x < 84) { ax += '<i style="left:' + x + '%">' + (D(k).getUTCMonth() + 1) + '/' + D(k).getUTCDate() + '</i>'; lx = x; } }
    e.innerHTML = '<div class="ech"><b>制作进度</b>' + (polish ? '<span>共 ' + polish + ' 版</span>' : '') + '</div><div class="eca">' + ax + '<i class="td">今天</i></div>';
    rows.forEach(r => { const a = el('a', 'ecr' + (r.done ? ' dn' : r.s === null ? ' pre' : '') + (own && av && !r.done && r.s !== null && r.n > av * 1.5 ? ' slow' : '')), s0 = r.s === null ? r.p0 : r.s; a.href = r.t.url;
      a.innerHTML = '<b></b><span>' + (r.s === null ? '确认素材' : r.done ? '定稿 · ' + r.n + ' 天' : own ? '第 ' + r.n + ' 天' : '制作中') + (own && r.wh && r.wh.h ? ' · ' + hf(r.wh.h) : '') + '</span><p><i style="left:' + X(s0) + '%;right:' + (100 - X(r.e + 1)) + '%"></i></p>'; a.firstChild.textContent = r.t.title; e.append(a); }); return e; };
  /* 后面陆续画出来的面板，各归各的块 */
  const seat = n => { if (n.nodeType !== 1) return; const t = (n.querySelector('.pyhd span') || {}).textContent || '', c = n.classList;
    if (c.contains('cal')) { if (desk) { pn[1].append(n); return; } if (!n.cu) return; const e = calM(n.cu), old = $('.epcal', pg), box = pn[1]; n.after(e); n.hidden = true; if (old) old.replaceWith(e); else box.append(e); return; }
    if (!o.own) { if (c.contains('paidc')) pn[1].prepend(n); return; }
    if (c.contains('paidc') || t === '收款情况') pn[2].append(n); else if (t === '进度') { pn[1].prepend(n); n.querySelectorAll('.pgr').forEach(r => { $('.n', r).onclick = () => r.classList.toggle('op'); }); }
    else if (c.contains('ols')) pn[3].prepend(n); else if (c.contains('pay') || c.contains('tn') || (n.tagName === 'DIV' && !n.className)) pn[3].append(n); };
  if (o.own) try { if (localStorage.getItem('review:ols:fold') === null) localStorage.setItem('review:ols:fold', '0'); } catch (e) {}
  [...list.children].forEach(seat); new MutationObserver(q => q.forEach(x => x.addedNodes.forEach(seat))).observe(list, { childList: true });
  if (!o.own && polish && !$('.epcal', pg)) pn[1].append(el('div', 'em-r', '<span>打磨到定稿</span><em>' + polish + ' 版</em>'));
  const fl = $('.flowl', list); if (fl) { const a = el('a', 'em-r', '<span>合作流程</span><em>›</em>'); a.href = fl.getAttribute('href'); fl.remove(); pn[N - 1].append(a); }
  const me = $('#meName'); if (me && !o.own) { const mr = el('button', 'em-r', '<span>留言署名</span><em></em>'), name = () => { $('em', mr).textContent = me.classList.contains('set') ? me.textContent.replace(/^我是 /, '') : '未填写'; }; mr.type = 'button'; mr.onclick = () => { me.click(); name(); }; name(); new MutationObserver(name).observe(me, { childList: true, characterData: true, subtree: true, attributes: true }); pn[1].append(mr); }
  /* 两块各记各的滚动位置：换过去时先把那一块挪到该在的高度，停稳了再换成真的滚动，看不出跳 */
  const th = $('i', sg), bt = [...sg.querySelectorAll('button')], keep = pn.map(() => 0), want = pn.map(() => 0); let x0 = null, page = 0, move = false, idle = 0;
  const pad = () => parseFloat(getComputedStyle(m).paddingBottom), pinY = () => pg.offsetTop - sw.offsetHeight - top.offsetHeight, room = y => y + m.clientHeight - pg.offsetTop - pad();
  const fit = () => { if (!move) pg.style.height = Math.max(pn[page].offsetHeight, room(0), room(m.scrollTop)) + 'px'; };
  const start = () => { if (move) return; move = true; const y = m.scrollTop, py = pinY(); keep[page] = y; let h = pg.offsetHeight; pn.forEach((n, q) => { n.inert = false; if (q === page) return; want[q] = y < py ? y : Math.max(py, Math.min(keep[q], pg.offsetTop + n.offsetHeight + pad() - m.clientHeight)); n.style.transform = `translateY(${y - want[q]}px)`; h = Math.max(h, n.offsetHeight + y - want[q]); }); pg.style.height = h + 'px'; };
  const stop = () => { if (!move) return; const k = pg.scrollLeft / (pg.clientWidth || 1), n = Math.round(k); if (Math.abs(k - n) > .01 || x0 !== null) return; const ch = n !== page; pn.forEach(x => { x.style.transform = ''; }); move = false; page = n; if (ch) { pg.style.height = Math.max(pn[n].offsetHeight, room(want[n])) + 'px'; m.scrollTop = want[n]; } else fit(); pn.forEach((x, a) => { x.inert = a !== n; }); roll(); };
  const slide = () => { const k = Math.max(0, Math.min(N - 1, pg.scrollLeft / (pg.clientWidth || 1))); if (Math.abs(k - page) > .005) start(); th.style.transform = `translateX(${k * 100}%)`; bt.forEach((b, x) => b.setAttribute('aria-selected', x === Math.round(k))); clearTimeout(idle); idle = setTimeout(stop, 120); };
  const to = n => pg.scrollTo({ left: n * pg.clientWidth, behavior: calm ? 'auto' : 'smooth' });
  pin = () => { const k = m.scrollTop >= pinY() - 1; sw.classList.toggle('stk', k); top.classList.toggle('stk', k); };
  pg.addEventListener('scroll', slide, { passive: true }); addEventListener('resize', () => { pg.scrollLeft = page * pg.clientWidth; fit(); }); bt.forEach((b, n) => { b.onclick = e => { if (e.detail === 0) to(n); }; });
  const ro = new ResizeObserver(fit); [...pn, m].forEach(n => ro.observe(n)); pn.forEach((n, q) => { n.inert = q > 0; });
  let s0 = 0, dx = 0;
  sg.addEventListener('pointerdown', e => { if (x0 !== null) return; x0 = e.clientX; s0 = pg.scrollLeft; dx = 0; sg.setPointerCapture(e.pointerId); });
  sg.addEventListener('pointermove', e => { if (x0 === null) return; dx = e.clientX - x0; if (Math.abs(dx) < 6) return; pg.style.scrollSnapType = 'none'; pg.scrollLeft = s0 + dx / th.offsetWidth * pg.clientWidth; });
  const up = e => { if (x0 === null) return; x0 = null; const r = sg.getBoundingClientRect(), b0 = Math.round(s0 / pg.clientWidth), n = Math.abs(dx) < 6 ? (e.type === 'pointerup' ? Math.floor((e.clientX - r.left) / r.width * N) : b0) : Math.round(pg.scrollLeft / pg.clientWidth + Math.sign(dx) * .2); const k = Math.max(0, Math.min(N - 1, n)); to(k); if (e.type === 'pointerup') document.dispatchEvent(new CustomEvent('cu-ux', { detail: '分页 ' + TB[k] })); setTimeout(() => { pg.style.scrollSnapType = ''; }, 450); };
  sg.addEventListener('pointerup', up); sg.addEventListener('pointercancel', up);
  /* 你的设备：三个数，点了直接去那一块 */
  if (o.own) { const tl = el('div', 'eptl'), wait = P.tracks.filter(t => t.prog && t.prog.s === 4).length, fin = P.tracks.filter(t => t.fin || (t.prog && t.prog.s === 5)).length, got = (P.paid || []).reduce((a, x) => a + (+x[1] || 0), 0);
    const one = !desk && P.tracks.length === 1 && P.tracks[0], g1 = one && one.prog, paid = [got ? '¥' + got.toLocaleString('zh-CN') : '—', '已收款', 2];
    const tiles = !one ? [[wait, '待审听', 0], [fin + '<small>/' + P.tracks.length + '</small>', '已定稿', 1], paid]   // 只有一首：就看进度和收款
      : [[g1 && g1.s >= 0 ? ['待付款', '准备中', '编辑中', '混音中', '待审听', '已交付', '人声制作中', '修改中', '交付结算'][g1.s] : '未设置', g1 && g1.due ? '交付 ' + +g1.due.slice(5, 7) + '月' + +g1.due.slice(8, 10) + '日' : '进度', 1], paid];
    tiles.forEach(([v, l, n]) => { const b = el('button', '', '<b>' + v + '</b><span>' + l + '</span>'); b.type = 'button'; b.onclick = () => to(n); tl.append(b); }); hd.after(tl);
    const sb = $('.setb'); if (sb) top.append(sb); if (P.tracks.length === 1) document.documentElement.classList.add('ep1'); }
  if (desk) { const L = el('div', 'epl'); m.prepend(L); [due, hd, $('.apg', m), $('.eptl', m)].forEach(n => n && L.append(n)); }
  slide(); fit(); roll();
};
