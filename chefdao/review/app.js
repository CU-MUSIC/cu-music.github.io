// 手机版面（2026-12-30）：写意见是主角，播放是工具。一屏里从上到下：小封面和歌名、大波形、播放键、意见列表（只有这一段滚动）、输入框、一个写明下一步的大按钮。
// 听和写不分屏：输入框一直在，打字时波形和播放键也还在。电脑（≥760px）不加载这个文件，保持网页版式。
window.cuAppBuild = function () {
  const $ = q => document.querySelector(q), root = document.documentElement, app = $('#app'), au = $('#a'), art = $('#app .head .art');
  if (!app || $('#nxBar')) return;
  const CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9.5l6 6 6-6"/></svg>';
  /* 评论区之后的节点收进一个会滚动的盒子（输入框和附件留在外面固定）；费用单独一屏；歌单从左上角回专辑看，这里不放 */
  const NONE = ['plist'], PAY = ['fee', 'fdue', 'finBar'], fb = document.createElement('section'); fb.id = 'nxFb';
  const sp = $('.sprog'), first = $('#okbar'), kids = [...app.children], from = kids.indexOf(first);
  kids.forEach((n, i) => { n.dataset.nx = NONE.includes(n.id) ? 'none' : PAY.includes(n.id) ? 'pay' : 'play'; if (from >= 0 && i >= from && !n.matches('.composer,.clipchip,#chips')) fb.append(n); });
  if (sp) fb.prepend(sp);
  fb.dataset.nx = 'play'; app.append(fb); ['#chips', '#clipChip', '.composer'].forEach(q => { const n = $(q); if (n) app.append(n); });
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.parentNode === app && !n.dataset.nx) n.dataset.nx = n.previousElementSibling ? n.previousElementSibling.dataset.nx : 'play'; }))).observe(app, { childList: true });

  const ly = $('#plyr'), tm = $('#app > .times'); if (ly && tm) tm.before(ly);   // 歌词条放在时间上面，时间和播放键才能并成一行
/* 整体感觉（滑杆、参考曲目、补充说明）收成输入框上面的一行，点开才展开；调好点确定就收起，行里留下调了哪几项 */
  const ov = $('#ovtags'), ovb = document.createElement('section'), typing = () => root.classList.contains('nx-ty'); ovb.id = 'nxOv'; ovb.dataset.nx = 'play';
  if (ov) {
    const hd = document.createElement('button'), body = document.createElement('div'), sec = ov.previousElementSibling; hd.type = 'button'; hd.id = 'nxOvT'; body.id = 'nxOvB';
    hd.innerHTML = '<b>整体感觉</b><span></span>' + CHEV; if (sec && sec.matches('.sect')) sec.remove();
    ['#ovtags', '#overall', '#ovsend', '#refs'].forEach(q => { const n = $(q); if (n) body.append(n); });
    ovb.append(hd, body); fb.after(ovb);
    const fold = o => { ovb.classList.toggle('open', o); hd.setAttribute('aria-expanded', o); body.inert = !o; sync(); };
    const sum = () => { const t = ov.querySelectorAll('.ovr.set'), r = $('#refs .rflist'), n = r ? r.children.length : 0, v = $('#overall'); const s = ov.querySelector('.ovok.show') ? '待确定' : [t.length ? t.length + ' 项' : '', n ? '参考 ' + n + ' 首' : '', v && v.value.trim() ? '有补充' : ''].filter(Boolean).join(' · '), e = hd.children[1]; if (e.textContent !== s) e.textContent = s; };
    hd.onclick = () => fold(!ovb.classList.contains('open')); body.inert = true; hd.setAttribute('aria-expanded', 'false'); sum();
    ov.addEventListener('click', e => { if (e.target.closest('#ovyes')) setTimeout(() => fold(false), 260); });
    new MutationObserver(sum).observe(body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  /* 背景：封面放大虚化；播放时封面弹大一点 */
  if (art) { const bg = document.createElement('div'); bg.className = 'nx-bg'; bg.innerHTML = '<i></i>'; bg.firstChild.style.backgroundImage = getComputedStyle(art).backgroundImage; document.body.prepend(bg); }
  if (au) ['play', 'playing', 'pause', 'ended'].forEach(k => au.addEventListener(k, () => root.classList.toggle('nx-play', !au.paused)));

  /* 底栏：唯一的大按钮写明下一步；有费用时左边多一个费用键 */
  const nav = document.createElement('nav'); nav.id = 'nxBar';
  nav.innerHTML = '<button type="button" id="nxPay" hidden>费用</button><button type="button" id="nxGo"></button>';
  const down = document.createElement('button'); down.type = 'button'; down.id = 'nxDown'; down.setAttribute('aria-label', '收起');
  down.innerHTML = CHEV; down.onclick = () => { document.activeElement && document.activeElement.blur(); go('play'); };
  document.body.append(nav, down);
  const bG = $('#nxGo'), bP = $('#nxPay'), pos = {};
  let tab = '', arm = 0;
  const go = k => {
    if (k === tab) return;
    if (tab) { pos[tab] = app.scrollTop; root.style.setProperty('--nx-d', k === 'play' ? '-28px' : '64px'); root.classList.add('nx-sw'); }
    tab = root.dataset.tab = k; arm = 0; app.scrollTop = pos[k] || 0; sync();
    if (k === 'play') dispatchEvent(new Event('resize'));   // 波形和版本列表在隐藏时量不到宽度，回来重画
  };
  /* 播放器要滚到某个节点时（查看回复、去付款、评价卡），先切到它所在的那一屏 */
  const siv = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (o) {
    let n = this; while (n && n.parentNode !== app) n = n.parentElement;
    const at = n && n.dataset.nx;
    if (at && at !== 'none' && at !== tab) go(at);
    return siv.call(this, o);
  };

  /* 大按钮跟着确认区的状态走：没写意见＝通过，写了意见＝开始修改，已处理＝看状态 */
  const ok = $('#okbar'), list = $('#list'), shown = q => { const n = $(q); return !!n && !n.hidden && !!n.textContent.trim(); }, set = (b, t) => { if (b.textContent !== t) b.textContent = t; };
  const src = () => ok && !ok.hidden ? ok.querySelector('.fbbtn:not(.dim)') || ok.querySelector('.okbtn') : null;
  const old = () => { const v = window.cuP && cuP.vs && cuP.vs(); return v && v.i < v.n.length - 1 ? v : null; };   // 正在听旧版
  /* 「通过」要听过一段、停下来才出现（播放中途不动画面）；正在写一条时，大按钮先收起 */
  const HK = 'review:heard:' + location.hash.slice(1).split(/[&?]/)[0] + ':' + (window.cuP && cuP.vs ? cuP.vs().n.length : 0);
  let heard = false, hs = 0, ht = 0; try { heard = !!localStorage.getItem(HK); } catch (e) {}
  if (au) {
    au.addEventListener('timeupdate', () => { const n = Date.now(); if (!au.paused && ht && n - ht < 1500) hs += n - ht; ht = au.paused ? 0 : n; });
    ['pause', 'ended'].forEach(k => au.addEventListener(k, () => { ht = 0; setTimeout(() => { if (!heard && au.paused && hs > 15000) { heard = true; try { localStorage.setItem(HK, '1'); } catch (e) {} sync(); } }, 400); }));
  }
  /* 波形高度变化时滑过去，不瞬跳 */
  const wv = $('#wave'); let wh = 0, wq = 0, wa = null;
  if (wv) new ResizeObserver(() => { wh = wv.offsetHeight; }).observe(wv);
  const flow = () => { if (!wv || wq) return; wq = requestAnimationFrame(() => {
    wq = 0; const from = wh; if (wa) wa.cancel(); const to = wv.offsetHeight, d = (nav.hidden ? 0 : nav.offsetHeight) - (parseFloat(getComputedStyle(app).bottom) || 0);
    if (!from || Math.abs(to - from) < 3 || root.classList.contains('nx-kb') || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    wa = wv.animate([{ flex: '0 0 ' + from + 'px' }, { flex: '0 0 ' + Math.max(56, to - d) + 'px' }], { duration: 340, easing: 'cubic-bezier(.32,.72,0,1)' });
  }); };
  function sync() {
    flow();
    const s = src(), o = !s && !(ok && !ok.hidden) && old(), pass = s && s.classList.contains('okbtn'), pay = ['#fee', '#fdue', '#finBar'].some(shown), settle = ok && !ok.hidden && ok.classList.contains('settle');
    set(bG, s ? pass ? arm ? '再点一次，确认通过' : '没问题，通过' : '写完了，开始修改' : settle && pay ? '结清尾款' : ok && !ok.hidden ? ok.classList.contains('settle') || !ok.querySelector('.fbok') ? '已确认' : '意见已提交' : o ? '回到' + o.n[o.n.length - 1] : '');
    bG.hidden = !bG.textContent || typing() || ovb.classList.contains('open') || (pass && !heard && !arm); bG.className = s ? pass ? arm ? 'arm' : 'st' : '' : settle && pay ? '' : 'st'; nav.hidden = [bG, bP].every(b => b.hidden); root.classList.toggle('nx-nb', nav.hidden);
    bP.hidden = !pay || tab !== 'play' || (!s && settle);
    root.classList.toggle('nx-st', !!ok && !ok.hidden && !s);
  }
  bP.onclick = () => go('pay');
  bG.onclick = () => {
    const s = src(), o = !s && ok.hidden && old();
    if (o) return cuP.sw(o.n.length - 1);
    if (!s) return go(['#fee', '#fdue', '#finBar'].some(shown) && ok.classList.contains('settle') ? 'pay' : 'play');
    if (s.classList.contains('okbtn') && !arm) { arm = setTimeout(() => { arm = 0; sync(); }, 3500); return sync(); }   // 通过会进入结算，按两下才算，防误触
    clearTimeout(arm); arm = 0; s.click(); sync();
  };
  const mo = new MutationObserver(sync); [list, ok, $('#fee'), $('#fdue'), $('#finBar')].forEach(n => n && mo.observe(n, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] }));
  go('play');
  const tx = $('#txt'); if (tx) {
    tx.placeholder = '写下想改的地方';
    /* 录屏键点进输入框才出来 */
    const cp = tx.closest('.composer'), upd = () => { root.classList.toggle('nx-ty', !!tx.value.trim()); cp.classList.toggle('act', document.activeElement === tx || !!tx.value.trim() || !$('#clipChip').hidden); sync(); };
    tx.addEventListener('focus', upd); tx.addEventListener('input', upd); tx.addEventListener('blur', () => setTimeout(upd, 400)); new MutationObserver(upd).observe(list, { childList: true }); upd();
  }

  /* 版本列表默认收着（展开时封面让位，列表自己滚动） */
  const vl = $('#vlist'), vt = $('#vtog'); if (vl && !vl.hidden && vt) vt.click();
  /* 版本：右边固定最新版，左边默认上一版，点一下就换、停在同一秒；从箭头里选更早的，它就换到左边 */
  const meta = $('#app .head .meta'), P = window.cuP;
  if (meta && P && P.vs) {
    const box = document.createElement('div'), all = document.createElement('button'), seg = document.createElement('div'), L = document.createElement('button'), R = document.createElement('button');
    box.id = 'nxVer'; seg.className = 'nxseg'; [all, L, R].forEach(b => { b.type = 'button'; }); all.id = 'nxAll'; all.setAttribute('aria-label', '全部版本'); all.innerHTML = CHEV;
    seg.append(document.createElement('i'), L, R); box.append(seg, all); app.append(box);
    let left = -1, seen = -1;
    const open = () => !!vl && !vl.hidden, tog = () => { const b = $('#vtog'); if (b) b.click(); };
    const draw = i => {
      const n = P.vs().n, last = n.length - 1; if (left < 0 || left >= last) left = last - 1; if (i < last) left = i;
      L.hidden = last < 1; set(L, L.hidden ? '' : n[left]); set(R, n[last]); all.hidden = last < 2;
      seg.classList.toggle('one', last < 1); seg.classList.toggle('l', i < last);
      L.setAttribute('aria-pressed', i < last); R.setAttribute('aria-pressed', i === last);
      if (tx) tx.placeholder = i < last ? '写给' + n[i] : '写下想改的地方';
      if (seen >= 0 && seen !== i && open()) tog();   // 列表里选好了就收起
      seen = i; all.classList.toggle('open', open()); sync();
    };
    /* 列表只留名字和时间：波形各版几乎一样，帮不上选择 */
    const plain = () => { if (!open()) return; const n = P.vs().n; vl.querySelectorAll('.vli').forEach(r => { r.style.order = -r.dataset.i; const b = r.querySelector('.vlt b'), t = r.querySelector('.vlt i'); if (b) set(b, n[+r.dataset.i]); if (t) set(t, t.textContent.replace(/ · \d+:\d\d/, '')); }); const s = vl.querySelector('.vscroll'); if (s) s.scrollTop = 0; root.style.setProperty('--nx-lr', vl.offsetTop + vl.offsetHeight + 8 + 'px'); };
    addEventListener('pointerdown', e => { if (open() && !e.target.closest('#vlist,#nxVer')) tog(); });
    const pick = i => { if (i === P.vs().i) return; draw(i); P.sw(i); }, now = () => draw(P.vs().i);
    L.onclick = () => pick(left); R.onclick = () => pick(P.vs().n.length - 1); all.onclick = () => { tog(); plain(); now(); };
    new MutationObserver(now).observe(meta, { childList: true, subtree: true, characterData: true }); if (vl) new MutationObserver(now).observe(vl, { attributes: true, attributeFilter: ['hidden'] });
    now();
  }

  /* 键盘弹出：页面跟着可见区域缩，底栏和封面让开，输入框贴着键盘 */
  const vv = window.visualViewport;
  if (vv) {
    const fit = () => {
      const f = document.activeElement, kb = vv.height < innerHeight - 120 && vv.scale < 1.05 && !!f && f.matches('input,textarea') && !f.closest('#lock');
      root.classList.toggle('nx-kb', kb);
      root.style.setProperty('--nx-vh', kb ? vv.height + 'px' : ''); root.style.setProperty('--nx-vt', kb ? vv.offsetTop + 'px' : '');
      if (!kb && !$('#lock') && scrollY) scrollTo(0, 0);
    };
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); addEventListener('focusout', () => setTimeout(fit, 60));
  }
};
