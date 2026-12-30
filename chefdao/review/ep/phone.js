// 专辑页手机版面：把 index.html 画好的东西重新摆一遍，不重写功能（播放、密码、红点、通知都还是原来那套）。样式在 phone.css
window.cuEpPhone = (P, o) => {
  const $ = (q, r) => (r || document).querySelector(q), root = document.documentElement, m = $('#m'), list = $('#list'), cv = $('.cv', m); if (!m || !list || !cv || $('.eph')) return;
  const el = (t, c, h) => { const n = document.createElement(t); if (c) n.className = c; if (h) n.innerHTML = h; return n; };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, r0 = cv.getBoundingClientRect();
  document.body.classList.remove('kb'); scrollTo(0, 0);

  /* 头：封面、名字、播放、更多；下面一行进度；其余全给歌单 */
  const hd = el('header', 'eph'), dots = el('button', '', '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5.500" cy="12" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="18.500" cy="12" r="1.700"/></svg>');
  dots.id = 'epDots'; dots.type = 'button'; dots.setAttribute('aria-label', '更多');
  const pa = $('#pa'), apg = $('.apg', list), kind = $('.kind', m);
  m.prepend(hd); [cv, $('h1', m), $('.ar', m), kind, dots, pa].forEach(n => n && hd.append(n)); if (apg) hd.after(apg);
  if (pa) pa.setAttribute('aria-label', '播放全部');
  const due = $('.adue'); if (due) m.before(due);   // 归档日期原来浮在最上面，会压住歌名：改成占一行
  if (P.cover) { const bg = el('div', 'epbg', '<i></i>'); bg.firstChild.style.backgroundImage = cv.style.backgroundImage; document.body.prepend(bg); }
  /* 每首：歌手和专辑一样就不重复写；等着听的那几首字亮一些 */
  const same = String(P.artist || '').trim();
  list.querySelectorAll('.tr').forEach(r => { const i = $('.t > i', r), g = $('.pg', r); if (i && i.textContent.trim() === same) i.classList.add('same'); if (g && /^待审听/.test(g.textContent)) r.classList.add('wt');
    const w = g && [...g.childNodes].reverse().find(n => /交付\s*$/.test(n.textContent) && /预计/.test(n.textContent)); if (w && !w.children?.length) w.textContent = w.textContent.replace(/\s*交付\s*$/, '');
    const u = $('.m i', r); if (u) u.textContent = u.textContent.replace(/^更新\s*/, '').replace(/^(.*(?:今天|昨天|前|月.*日|\d))\s+\d{1,2}:\d{2}$/, '$1'); });   // 右边只留「2 天前」，把宽度让给歌名和进度
  root.classList.add('epo');
  /* 封面从解锁页的位置缩过来 */
  const r1 = cv.getBoundingClientRect(); if (!calm && r0.width && r1.width) cv.animate([{ transform: `translate(${r0.left - r1.left}px,${r0.top - r1.top}px) scale(${r0.width / r1.width})` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.32,.72,0,1)' });

  /* 大播放键跟着底部播放条：在放就变暂停 */
  if (pa) { const first = pa.onclick; pa.onclick = e => { e.stopPropagation(); if (o.now()) o.toggle(); else first.call(pa, e); };
    const on = () => { const b = $('#epbar'), p = !!b && b.classList.contains('playing'); pa.classList.toggle('on', p); pa.setAttribute('aria-label', p ? '暂停' : '播放全部'); };
    let bar = null; new MutationObserver(() => { const b = $('#epbar'); if (b && b !== bar) { bar = b; new MutationObserver(on).observe(b, { attributes: true, attributeFilter: ['class'] }); on(); } }).observe(document.body, { childList: true }); }

  /* 更多：名字、合作流程、总聆听、收款、制作日历 */
  const mv = el('div', '', '<div class="em-bg"></div><div class="em-s" role="dialog" aria-modal="true" aria-label="更多" tabindex="-1"><div class="em-h"></div><div class="em-b"></div></div>'); mv.id = 'epMore'; mv.hidden = true;
  const ms = $('.em-s', mv), mh = $('.em-h', mv), mb = $('.em-b', mv), ic = d => '<svg viewBox="0 0 24 24"><path d="' + d + '"/></svg>'; mh.textContent = P.title || 'CU MUSIC';
  const me = $('#meName'), mr = el('button', 'em-r', ic('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20c.8-3.600 3.800-5.500 7.500-5.500s6.700 1.900 7.500 5.500') + '<span>名字</span><em></em>'); mr.type = 'button';
  const name = () => { $('em', mr).textContent = me && me.classList.contains('set') ? me.textContent.replace(/^我是 /, '') : '添加'; };
  mr.onclick = () => { me.click(); name(); }; if (me) mb.append(mr);
  const fl = $('.flowl', list); if (fl) { const a = el('a', 'em-r', ic('M5 6h14M5 12h14M5 18h9') + '<span>合作流程</span><em>›</em>'); a.href = fl.getAttribute('href'); fl.remove(); mb.append(a); }
  const st = apg ? apg.querySelectorAll('.aps span') : [];
  if (st[1]) mb.append(el('div', 'em-r', ic('M5 13l4 4L19 7') + '<span>打磨到定稿</span><em>' + $('b', st[1]).textContent + ' 版</em>'));
  const paid = $('.paidc', list), cal = $('.pay', list); [paid, cal].forEach(n => n && mb.append(n));
  document.body.append(mv);
  let pushed = false, tm = 0;
  const more = on => {
    clearTimeout(tm);
    if (on) { name(); mv.classList.remove('out'); mv.hidden = false; ms.style.transform = ''; m.inert = true; ms.focus({ preventScroll: true }); const c = $('.cscroll', mv); if (c) c.scrollLeft = c.scrollWidth;
      if (!pushed) try { history.pushState({ ...(history.state || {}), epm: 1 }, ''); pushed = true; } catch (e) {} return; }
    if (mv.hidden || mv.classList.contains('out')) return;
    m.inert = false; mv.classList.add('out'); tm = setTimeout(() => { mv.hidden = true; mv.classList.remove('out'); ms.style.transform = ''; }, 300);
    if (pushed) { pushed = false; history.back(); }
  };
  addEventListener('popstate', () => { if (pushed) { pushed = false; more(false); } });   // 系统返回：先关这一层
  dots.onclick = e => { e.stopPropagation(); more(true); }; $('.em-bg', mv).onclick = () => more(false); addEventListener('keydown', e => { if (e.key === 'Escape') more(false); });
  /* 往下拖就关，跟着手指走 */
  let y0 = null, dy = 0, py = 0, pt = 0, vy = 0;
  mh.addEventListener('pointerdown', e => { if (y0 !== null) return; y0 = py = e.clientY; pt = e.timeStamp; dy = vy = 0; mh.setPointerCapture(e.pointerId); ms.style.transition = 'none'; });
  mh.addEventListener('pointermove', e => { if (y0 === null) return; const v = e.clientY - y0, dt = e.timeStamp - pt; dy = v < 0 ? v * .55 / (1 - v / 90) : v; if (dt > 0) { vy = (e.clientY - py) / dt; py = e.clientY; pt = e.timeStamp; } ms.style.transform = `translateY(${dy}px)`; });
  const up = () => { if (y0 === null) return; y0 = null; ms.style.transition = ''; void ms.offsetWidth; if (dy > 90 || (dy > 8 && vy > .5)) more(false); else ms.style.transform = ''; };
  mh.addEventListener('pointerup', up); mh.addEventListener('pointercancel', up);
};
