// 手机版面（2026-12-30）：写意见是主角，播放是工具。一屏里从上到下：小封面和歌名、大波形、播放键、意见列表（只有这一段滚动）、输入框、一个写明下一步的大按钮。
// 听和写不分屏：输入框一直在，打字时波形和播放键也还在。电脑（≥760px）不加载这个文件，保持网页版式。
window.cuAppBuild = function () {
  const $ = q => document.querySelector(q), root = document.documentElement, app = $('#app'), au = $('#a'), art = $('#app .head .art');
  if (!app || $('#nxBar')) return;
  const CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9.5l6 6 6-6"/></svg>';
  const shown = q => { const n = $(q); return !!n && !n.hidden && !!n.textContent.trim(); };
  /* 评论区之后的节点收进一个会滚动的盒子（输入框和附件留在外面固定）；费用和歌词、制作单一样是下半屏的一页；歌单从左上角回专辑看，这里不放 */
  const NONE = ['plist', 'urge'], fb = document.createElement('section'); fb.id = 'nxFb';
  const sp = $('.sprog'), first = $('#okbar'), kids = [...app.children], from = kids.indexOf(first);
  kids.forEach((n, i) => { n.dataset.nx = NONE.includes(n.id) ? 'none' : 'play'; if (from >= 0 && i >= from && !n.matches('.composer,.clipchip,#chips')) fb.append(n); });
  const hd0 = $('#app .head'); if (sp && hd0) hd0.append(sp);   // 进度（状态、第几轮、交付日期、进度条）跟着歌名走，哪一页都看得到
  fb.dataset.nx = 'play'; app.append(fb); ['#chips', '#clipChip', '.composer'].forEach(q => { const n = $(q); if (n) app.append(n); });
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.parentNode === app && !n.dataset.nx) n.dataset.nx = n.previousElementSibling ? n.previousElementSibling.dataset.nx : 'play'; }))).observe(app, { childList: true });

  const ly = $('#plyr'), tm = $('#app > .times'); if (ly && tm) tm.before(ly); const lr = $('#lyr'); if (lr && tm) { lr.dataset.nx = 'play'; tm.before(lr); }   // 歌词条放在时间上面，时间和播放键才能并成一行
  /* 上半屏（版本、歌名、波形、播放键）永远不动；下半屏一次只放一页：歌词 / 意见 / 整体感觉，制作单也是其中一页 */
  const ov = $('#ovtags'), ovb = document.createElement('section'), typing = () => root.classList.contains('nx-ty'); ovb.id = 'nxOv'; ovb.dataset.nx = 'play';
  if (ov) { const sec = ov.previousElementSibling; if (sec && sec.matches('.sect')) sec.remove(); ['#ovtags', '#overall', '#ovsend', '#refs'].forEach(q => { const n = $(q); if (n) ovb.append(n); }); }
  const vpb = document.createElement('section'); vpb.id = 'nxVp'; vpb.dataset.nx = 'play'; vpb.innerHTML = '<div class="plyrs"></div>';
  const pyb = document.createElement('section'); pyb.id = 'nxPay'; pyb.dataset.nx = 'play'; ['#fee', '#fdue', '#finBar'].forEach(q => { const n = $(q); if (n) pyb.append(n); });
  fb.after(ovb, vpb, pyb);
  /* 只有你的设备有：管理按钮、待确认版本、聆听情况收进「管理」一页（之后插到管理条后面的东西也跟着进来） */
  const own = $('#own'), owb = own && localStorage.getItem('insights:key') ? document.createElement('section') : null;
  if (owb) { owb.id = 'nxOwn'; owb.dataset.nx = 'play'; const tail = [...app.children].filter(n => n.matches('.own,.pendbar,.ols')); pyb.after(owb); owb.append(...tail); }
  const me = !!owb && !window.__cuCV; let meUpd = null;   // 你的手机（不在客户视角）
  const seg = document.createElement('div'), PG = [['ly', '歌词'], ['fb', '意见'], ['ov', '整体'], ['vp', '制作单'], ['pay', '费用'], ['own', '管理']], pb = {}; seg.id = 'nxSeg'; seg.dataset.nx = 'play'; seg.setAttribute('role', 'tablist');
  seg.innerHTML = '<i></i>' + PG.map(([k, t]) => `<button type="button" role="tab" data-p="${k}">${t}<em></em></button>`).join(''); (lr || fb).before(seg); const tr = $('#app > .transport'); if (tr) tr.after(seg); if (lr) seg.after(lr);
  seg.querySelectorAll('button').forEach(b => { pb[b.dataset.p] = b; }); const ent = $('#vpEnt'); if (ent) ent.dataset.nx = 'none';
  let page = '', touched = false, swF = 0; const hasLy = () => !!lr && !lr.hidden && lr.classList.contains('timed');
  const show = (k, by) => { if (by) touched = true; if (k === page) return; const o = PG.findIndex(x => x[0] === page), n = PG.findIndex(x => x[0] === k); page = root.dataset.page = k;
    const el = { ly: lr, fb, ov: ovb, vp: vpb, pay: pyb, own: owb }[k]; if (o >= 0 && el && !matchMedia('(prefers-reduced-motion:reduce)').matches) el.animate([{ transform: `translateX(${swF || (n > o ? 40 : -40)}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.32,.72,0,1)' }); swF = 0; tabs(); };
  const tabs = () => {
    pb.ly.hidden = !hasLy(); pb.ov.hidden = !ov; pb.vp.hidden = !ent || ent.hidden; pb.pay.hidden = !['#fee', '#fdue', '#finBar'].some(shown); pb.own.hidden = !owb;
    const c = document.querySelectorAll('#list > .row').length, s = ovb.querySelectorAll('.ovr.set').length + (($('#refs .rflist') || {}).childElementCount || 0);
    [[pb.fb, c], [pb.ov, s], [pb.vp, ((window.cuP && cuP.vpn && cuP.vpn()) || {}).n || 0]].forEach(([b, n]) => { const e = b.lastElementChild, t = n ? String(n) : ''; if (e.textContent !== t) { e.textContent = t; b.setAttribute('aria-label', b.firstChild.data + (t ? '，' + t + ' 条' : '')); } });
    if (!touched || (page === 'ly' && !hasLy()) || (page === 'vp' && pb.vp.hidden) || (page === 'pay' && pb.pay.hidden)) { const k = me && !touched ? 'fb' : root.classList.contains('nx-st') ? 'fb' : hasLy() ? 'ly' : c || !ov ? 'fb' : 'ov'; if (k !== page) return show(k); }
    Object.keys(pb).forEach(k => pb[k].setAttribute('aria-selected', k === page));
    const cur = pb[page]; if (cur && cur.offsetWidth) { seg.style.setProperty('--x', cur.offsetLeft + 'px'); seg.style.setProperty('--w', cur.offsetWidth + 'px'); }
    if (meUpd) meUpd();
  };
  seg.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p === 'vp') ent.click(); else show(b.dataset.p, true); };
  if (ent) ent.addEventListener('cu-vp', () => show('vp', true));
  new ResizeObserver(tabs).observe(seg); [lr, ent, ovb].forEach(n => n && new MutationObserver(tabs).observe(n, { attributes: true, childList: true, subtree: n === ovb, attributeFilter: ['hidden', 'class'] }));

  /* 你的手机（12-31 他定）：第一屏只做四件事——听混音、看客户评价、当前进度、收款；不在手机上写东西。其余收进「更多」，一个不少 */
  if (me && window.cuP && cuP.saveProg) {
    root.classList.add('nx-me');
    const NAME = ['待付款', '准备中', '编辑中', '混音中', '待审听', '已交付', '人声制作中', '修改中', '交付结算'], ORDER = [0, 1, 2, 6, 3, 4, 7, 8, 5];
    const md = d => d ? (+d.slice(5, 7)) + '月' + (+d.slice(8, 10)) + '日' : '', yuan = n => '¥' + n.toLocaleString('zh-CN');
    const st = document.createElement('div'); st.id = 'nxSt'; st.dataset.nx = 'play';
    st.innerHTML = '<button type="button" id="nxSp"><span>进度</span><b></b><i></i></button><button type="button" id="nxSm"><span>收款</span><b></b><i></i></button>';
    const hd = document.createElement('div'); hd.id = 'nxHd'; hd.dataset.nx = 'play';
    hd.innerHTML = '<button type="button" id="nxBk" hidden>‹ 客户评价</button><b></b><button type="button" id="nxMo">更多</button>';
    seg.before(st, hd);
    const hush = document.createElement('p'); hush.id = 'nxHu'; hush.textContent = '客户评价 1月3日 9:00 后显示'; hush.hidden = true; fb.prepend(hush);
    const sh = document.createElement('div'); sh.id = 'nxSh'; sh.hidden = true; sh.innerHTML = '<div class="bg"></div><div class="s" role="dialog" aria-modal="true"></div>'; document.body.append(sh);
    const box = sh.lastChild, close = () => { sh.hidden = true; box.innerHTML = ''; moneyOn = false; clearTimeout(moneyT); };
    sh.firstChild.onclick = close;
    const TITLE = { fb: '客户评价', ly: '歌词', ov: '整体感觉', vp: '制作单', pay: '收款', own: '管理' };
    const okb = $('#okbar'); if (okb) owb.prepend(okb);   // 「整首歌通过」开关和状态条不占第一屏，在「管理」里
    let moneyOn = false, moneyT = 0;
    meUpd = () => {
      const cd = okb && !okb.hidden ? (okb.querySelector('.okcd') || okb.firstChild || {}).textContent || '' : '', c1 = cd.match(/自动确认倒计时\s*(.+)/), c2 = cd.match(/^[⏳\s]*(.+?)自动确认/), left = c1 ? c1[1].trim() + '后自动确认' : c2 ? c2[1].trim() + '自动确认' : '';
      const g = cuP.prog(), m = cuP.money(), set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
      const [, pt, ps] = st.firstChild.children, [, mt, ms] = st.lastChild.children;
      set(pt, g && g.s >= 0 ? NAME[g.s] : '未设置'); set(ps, left ? left : g && g.due ? '交付 ' + md(g.due) : '点这里改');
      set(mt, m ? yuan(m.got) : '—'); set(ms, !m ? '没有费用单' : m.got >= m.total ? '已结清' : '还差 ' + yuan(m.total - m.got) + ' / 共 ' + yuan(m.total));
      const main = page === 'fb'; hd.querySelector('#nxBk').hidden = main; set(hd.querySelector('b'), main ? (root.classList.contains('nx-cm') ? '评论' : '客户评价') : TITLE[page] || '');
      hush.hidden = !cuP.hush();
    };
    // 进度：选阶段 / 改交付日 → 按一下保存（客户马上看到）
    st.firstChild.onclick = () => {
      moneyOn = false; const g = cuP.prog() || { s: -1, due: '' }; let s = g.s;
      box.innerHTML = '<h3>进度</h3><div class="stg">' + ORDER.map(k => '<button type="button" data-s="' + k + '">' + NAME[k] + '</button>').join('') + '</div><label>交付日期<input type="date" value="' + (g.due || '') + '"></label><button type="button" class="ok" disabled></button>';
      const ok = box.querySelector('.ok'), due = box.querySelector('input');
      const paint = () => { box.querySelectorAll('.stg button').forEach(b => b.classList.toggle('on', +b.dataset.s === s)); const ch = s >= 0 && (s !== g.s || due.value !== (g.due || '')); ok.disabled = !ch; ok.textContent = !ch ? '没有改动' : s !== g.s ? '改成「' + NAME[s] + '」（客户马上看到）' : '保存交付日期（客户马上看到）'; };
      box.querySelector('.stg').onclick = e => { const b = e.target.closest('button'); if (b) { s = +b.dataset.s; paint(); } };
      due.onchange = due.oninput = paint; paint(); sh.hidden = false;
      ok.onclick = async () => { ok.disabled = true; ok.textContent = '保存中…'; if (await cuP.saveProg(s, due.value)) location.reload(); else { ok.disabled = false; ok.textContent = '没改成，检查网络再按一次'; } };
    };
    // 收款：只放每人的定金、尾款和撤销；改价钱、改选项在「更多 → 费用单」。按钮走费用单里原来那两个键，保存方式不变
    const money = note => {
      const L = cuP.people(); if (!L) return;
      box.innerHTML = '<h3>收款</h3>' + (note ? '<p class="er"></p>' : '') + L.map((p, i) => '<div class="py"><div class="pn"><b></b><span>' + yuan(p.total) + '</span></div>'
        + [['dep', '定金', p.d, p.dep], ['fin', '尾款', p.f, p.fin]].map(([k, n, a, on]) => '<div class="pl"><span>' + n + ' ' + yuan(a) + (on ? ' · 已收' : '') + '</span><button type="button" data-k="' + k + '" data-i="' + i + '" class="' + (on ? 'undo' : 'do') + '">' + (on ? '撤销' : n + '已收') + '</button></div>').join('') + '</div>').join('')
        + '<p class="nt">客户页上会跟着变。改价钱、改选项在「更多 → 费用单」。</p>';
      box.querySelectorAll('.pn b').forEach((b, i) => { b.textContent = L[i].n; }); if (note) box.querySelector('.er').textContent = note;
    };
    st.lastChild.onclick = () => { if (!cuP.money()) return show('own', true); cuP.openFee(); moneyOn = true; money(); sh.hidden = false; };
    box.addEventListener('click', e => { const b = moneyOn && e.target.closest('button[data-k]'); if (!b) return;
      let real = document.querySelector('#fee [data-own="' + b.dataset.k + '"][data-i="' + b.dataset.i + '"]');
      if (!real) { cuP.openFee(); real = document.querySelector('#fee [data-own="' + b.dataset.k + '"][data-i="' + b.dataset.i + '"]'); }
      if (!real) return money('这里改不了，到「更多 → 费用单」里改');
      box.querySelectorAll('button[data-k]').forEach(x => { x.disabled = true; }); b.textContent = '保存中…';   // 存完之前别再点
      clearTimeout(moneyT); moneyT = setTimeout(() => { if (moneyOn) money('没保存上，检查网络再试'); }, 9000); real.click(); });
    hd.querySelector('#nxBk').onclick = () => { root.classList.remove('nx-cm', 'nx-full'); show('fb', true); tabs(); };
    hd.querySelector('#nxMo').onclick = () => {
      moneyOn = false;
      const L = [['ly', '歌词', !pb.ly.hidden], ['ov', '整体感觉', !pb.ov.hidden], ['vp', '制作单', !pb.vp.hidden], ['pay', '费用单', !pb.pay.hidden], ['own', '管理', true], ['cm', '写一条评论', true], ['full', '评价管理（回复、分类、分享）', true]];
      box.innerHTML = '<div class="ls">' + L.filter(x => x[2]).map(x => '<button type="button" data-k="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>'; sh.hidden = false;
      box.firstChild.onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; close(); root.classList.remove('nx-cm', 'nx-full');
        if (k === 'vp') return ent.click();
        if (k === 'cm' || k === 'full') { root.classList.add('nx-' + k); show('fb', true); tabs(); if (k === 'cm') { const t = $('#txt'); if (t) t.focus(); } return; }
        if (k === 'pay') cuP.openFee(); show(k, true); };
    };
    fb.addEventListener('click', e => { const row = e.target.closest('#cfl .row'); if (row && !e.target.closest('button,select,a,input,textarea,video,label')) row.classList.toggle('open'); });   // 点一条评价才露出回复、状态
    new MutationObserver(() => { meUpd(); if (moneyOn) { clearTimeout(moneyT); money(); } }).observe($('#fee') || st, { childList: true, subtree: true });
    if (okb) new MutationObserver(() => meUpd()).observe(okb, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    meUpd();
  }

  /* 背景：封面放大虚化；播放时封面弹大一点 */
  if (art) { const bg = document.createElement('div'); bg.className = 'nx-bg'; bg.innerHTML = '<i></i>'; bg.firstChild.style.backgroundImage = getComputedStyle(art).backgroundImage; document.body.prepend(bg); }
  if (au) ['play', 'playing', 'pause', 'ended'].forEach(k => au.addEventListener(k, () => root.classList.toggle('nx-play', !au.paused)));

  /* 下一步：和输入框同一行，一颗小按钮；打字时让位给发送键 */
  const hud = $('#hud'); if (hud) hud.setAttribute('role', 'status');   // 弹出的提示旁白会念
  const nav = document.createElement('nav'); nav.id = 'nxBar';
  nav.innerHTML = '<button type="button" id="nxGo"></button>';
  const down = document.createElement('button'); down.type = 'button'; down.id = 'nxDown'; down.setAttribute('aria-label', '收起');
  down.innerHTML = CHEV; down.onclick = () => { document.activeElement && document.activeElement.blur(); go('play'); };
  document.body.append(down); const cpr = $('.composer'), row = document.createElement('div'); row.id = 'nxRow'; row.dataset.nx = 'play'; cpr.before(row); row.append(cpr, nav);
  const bG = $('#nxGo'), pos = {};
  let tab = '', arm = 0, at = 0;
  const go = k => {
    if (k === tab) return;
    if (tab) { pos[tab] = app.scrollTop; root.style.setProperty('--nx-d', k === 'play' ? '-28px' : '64px'); root.classList.add('nx-sw'); }
    tab = root.dataset.tab = k; arm = 0; app.scrollTop = pos[k] || 0; sync();
    if (k === 'play') dispatchEvent(new Event('resize'));   // 波形和版本列表在隐藏时量不到宽度，回来重画
  };
  /* 播放器要滚到某个节点时（查看回复、去付款、评价卡），先切到它所在的那一屏 */
  const siv = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (o) {
    if (this.id === 'dlBtn') { more(true); mb.dl.classList.add('hl'); setTimeout(() => mb.dl.classList.remove('hl'), 1600); return; }
    let n = this; while (n && n.parentNode !== app) n = n.parentElement;
    const at = n && n.dataset.nx;
    if (at && at !== 'none' && at !== tab) go(at); if (n === fb) show('fb', true); else if (n === ovb) show('ov', true); else if (n === pyb) show('pay', true);
    return siv.call(this, o);
  };

  /* 大按钮跟着确认区的状态走：没写意见＝通过，写了意见＝开始修改，已处理＝看状态 */
  const ok = $('#okbar'), list = $('#list'), set = (b, t) => { if (b.textContent !== t) b.textContent = t; };
  const src = () => ok && !ok.hidden ? ok.querySelector('.fbbtn:not(.dim)') || ok.querySelector('.okbtn') : null;
  /* 「通过」要听过一段、停下来才出现（播放中途不动画面）；正在写一条时，大按钮先收起 */
  const HK = 'review:heard:' + location.hash.slice(1).split(/[&?]/)[0] + ':' + (window.cuP && cuP.vs ? cuP.vs().n.length : 0);
  let heard = false, hs = 0, ht = 0; try { heard = !!localStorage.getItem(HK); } catch (e) {}
  if (au) {
    au.addEventListener('timeupdate', () => { const n = Date.now(); if (!au.paused && ht && n - ht < 1500) hs += n - ht; ht = au.paused ? 0 : n; });
    ['pause', 'ended'].forEach(k => au.addEventListener(k, () => { ht = 0; setTimeout(() => { if (!heard && au.paused && hs > 15000) { heard = true; try { localStorage.setItem(HK, '1'); } catch (e) {} sync(); } }, 400); }));
  }
  function sync() {
    const s = src(), pass = s && s.classList.contains('okbtn'), pay = ['#fee', '#fdue', '#finBar'].some(shown) && !(window.cuP && cuP.paid && cuP.paid()), settle = ok && !ok.hidden && ok.classList.contains('settle');
    set(bG, s ? pass ? arm ? '确认通过' : '通过' : arm ? '开始修改' : '写完了' : settle && pay ? '付尾款' : ok && !ok.hidden ? ok.classList.contains('settle') ? '' : !ok.querySelector('.fbok') ? '已确认' : '' : '');
    bG.hidden = !bG.textContent || typing() || (pass && !heard && !arm); bG.className = s ? arm ? 'arm' : pass ? 'st' : '' : settle && pay ? '' : 'st'; nav.classList.toggle('off', bG.hidden);
    root.classList.toggle('nx-st', !!ok && !ok.hidden && !s); tabs();
  }
  bG.onclick = () => {
    const s = src();
    if (!s) return ['#fee', '#fdue', '#finBar'].some(shown) && ok.classList.contains('settle') ? show('pay', true) : go('play');
    if (Date.now() - at < 600) return;   // 它就在发送键原来的位置：刚发出一条、或连点两下，都不算
    if (!arm) { at = Date.now(); arm = setTimeout(() => { arm = 0; sync(); }, 3500); return sync(); }   // 通过会进入结算、写完了会开始修改，都按两下才算
    clearTimeout(arm); arm = 0; s.click(); sync();
  };
  const mo = new MutationObserver(sync); [list, ok, $('#fee'), $('#fdue'), $('#finBar')].forEach(n => n && mo.observe(n, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] }));
  go('play');
  const tx = $('#txt'); if (tx) {
    tx.placeholder = '写下想改的地方';
    /* 录屏键点进输入框才出来 */
    const cp = tx.closest('.composer'), upd = () => { root.classList.toggle('nx-ty', !!tx.value.trim()); cp.classList.toggle('act', document.activeElement === tx || !!tx.value.trim() || !$('#clipChip').hidden); sync(); };
    tx.addEventListener('focus', upd); let li = 0, ln = list.children.length; tx.addEventListener('input', () => { li = Date.now(); upd(); }); new MutationObserver(() => { const n = list.children.length; if (n > ln && li && !tx.value.trim()) { li = 0; at = Date.now(); show('fb', true); } ln = n; }).observe(list, { childList: true });   /* 发出一条就翻到意见页，看得到它在 */ tx.addEventListener('blur', () => setTimeout(upd, 400)); new MutationObserver(upd).observe(list, { childList: true }); upd();
  }

  /* 删掉一条意见：输入框上方出「撤回」，6 秒后收起；换版本也收起 */
  const ud = document.createElement('div'), ub = document.createElement('button'); ud.id = 'nxUndo'; ud.setAttribute('role', 'status'); ub.type = 'button'; ub.textContent = '撤回'; const ul = document.createElement('span'); ud.append(ul, ub); row.prepend(ud);
  let uf = null, ut = 0; const uoff = () => { clearTimeout(ut); ud.classList.remove('on'); uf = null; };
  addEventListener('cu-del', e => { uf = e.detail; ul.textContent = '已删除'; ub.textContent = '撤回'; ud.classList.add('on'); clearTimeout(ut); ut = setTimeout(uoff, 6000); });
  addEventListener('cu-edit', e => { if (!e.detail) { if (ub.textContent === '取消') uoff(); return; } clearTimeout(ut); uf = e.detail; ul.textContent = '正在修改' + (uf.label ? ' ' + uf.label : ''); ub.textContent = '取消'; ud.classList.add('on'); });   // 改意见：同一条提示滑出，改完或取消才收
  ub.onclick = () => { const f = uf; uoff(); if (f) f.back(); };
  /* 编辑版说明：原来两块字插在页面中间，把整页往下推；这里合成一条，从输入框上方滑出 */
  const etp = $('#vtip'); let vw = 0;
  if (etp) { const tip = () => { clearTimeout(vw);
      if (etp.hidden) { if (ub.textContent === '知道了') uoff(); return; }
      vw = setTimeout(() => { if (etp.hidden || uf) return; clearTimeout(ut); uf = { ok: () => !etp.hidden, back: () => $('#vtipX').click() }; ul.textContent = '编辑版还没混音，先听音准、节奏、咬字'; ub.textContent = '知道了'; ud.classList.add('on'); }, 500); };
    new MutationObserver(tip).observe(etp, { attributes: true, attributeFilter: ['hidden'] }); tip(); }
  if ($('#app .head .meta')) new MutationObserver(() => { if (uf && !uf.ok()) uoff(); }).observe($('#app .head .meta'), { childList: true, subtree: true, characterData: true });

  /* 版本列表默认收着（展开时封面让位，列表自己滚动） */
  const vl = $('#vlist'), vt = $('#vtog'); if (vl && !vl.hidden && vt) vt.click();
  /* 版本：右边固定最新版，左边默认上一版，点一下就换、停在同一秒；从箭头里选更早的，它就换到左边 */
  const meta = $('#app .head .meta'), P = window.cuP;
  if (meta && P && P.vs) {
    const box = document.createElement('div'), all = document.createElement('button'), seg = document.createElement('div'), L = document.createElement('button'), R = document.createElement('button');
    box.id = 'nxVer'; seg.className = 'nxseg'; [all, L, R].forEach(b => { b.type = 'button'; }); all.id = 'nxAll'; all.setAttribute('aria-label', '全部版本'); all.innerHTML = CHEV;
    seg.append(document.createElement('i'), L, R); box.append(seg, all); box.dataset.nx = 'play'; if (tm) tm.after(box); else app.append(box);   // 版本管的是波形里放的声音：放在波形正下方、两个时间中间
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
    L.onclick = () => pick(left); R.onclick = () => pick(P.vs().n.length - 1); all.onclick = () => { root.style.setProperty('--nx-vy', box.offsetTop + box.offsetHeight + 8 + 'px'); tog(); plain(); now(); };
    new MutationObserver(now).observe(meta, { childList: true, subtree: true, characterData: true }); if (vl) new MutationObserver(now).observe(vl, { attributes: true, attributeFilter: ['hidden'] });
    now();
  }

  /* 次级页：右上角「⋯」从下往上拉出来。不常用的都在这里：下载、循环、参考歌、名字、同项目的歌 */
  const IC = { ug: 'M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17zM12 7.500V12l3 2', dl: 'M12 4v11M7 10.5l5 5 5-5M5 19.5h14', rp: 'M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4', lp: 'M4 7v10M20 7v10M8 12h8M10.5 9.5L8 12l2.5 2.5M13.5 9.5L16 12l-2.5 2.5', rf: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z', me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c.8-3.6 3.800-5.500 7.500-5.500s6.700 1.900 7.500 5.500' };
  const mv = document.createElement('div'), mk = document.createElement('button'); mv.id = 'nxMore'; mv.hidden = true; mk.type = 'button'; mk.id = 'nxDots'; mk.setAttribute('aria-label', '更多');
  mk.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5.500" cy="12" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="18.500" cy="12" r="1.700"/></svg>'; if (hd0) hd0.append(mk);
  mv.innerHTML = '<div class="nm-bg"></div><div class="nm-s" role="dialog" aria-modal="true" aria-label="更多" tabindex="-1"><div class="nm-h"><u></u><i></i><div><b></b><span></span></div></div><div class="nm-b"><div class="nm-g">'
    + Object.keys(IC).map(k => `<button type="button" data-k="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${IC[k]}"/></svg><span></span><em></em></button>`).join('') + '</div></div></div>';
  document.body.append(mv); const ms = mv.querySelector('.nm-s'), mb = {}; mv.querySelectorAll('[data-k]').forEach(b => { mb[b.dataset.k] = b; }); const pl = $('#plist'); if (pl) mv.querySelector('.nm-b').append(pl);
  const mrow = (k, t, v, off) => { const b = mb[k]; if (!b) return; b.hidden = !!off; set(b.children[1], t); set(b.children[2], v || ''); };
  const fill = () => {
    const h = $('#app .head'), d = $('#dlBtn'), r = $('#rpt'), l = $('#loopBtn'), f = $('#refPick'), m = $('#meName'), P = window.cuP, n = P && P.vs ? P.vs() : null, name = n ? n.n[n.i] : '';
    const mt = $('#app .head .meta .ll i'); set(mv.querySelector('.nm-h b'), h.querySelector('h1').textContent); set(mv.querySelector('.nm-h span'), [name, mt && 'Lossless ' + mt.textContent].filter(Boolean).join(' · '));
    mv.querySelector('.nm-h i').style.backgroundImage = art ? getComputedStyle(art).backgroundImage : '';
    if (d) { const t = d.classList.contains('asked') ? '已申请下载' : (d.title || '下载').split(' · ')[0]; mrow('dl', t === '下载这一版' ? '下载' + name : t, '', d.hidden); } else mrow('dl', '', '', true);
    mrow('rp', '循环播放', r && r.classList.contains('one') ? '单曲' : r && r.classList.contains('on') ? '整个项目' : '关', !r);
    const lt = l ? l.textContent.replace(/ ×$/, '') : ''; mrow('lp', '循环一段', lt === '循环' ? '关' : lt.replace(/^循环 /, ''), !l); if (l) l.classList.toggle('nxon', lt !== '循环');
    const u = $('#urgeB'), ut = u ? u.textContent : ''; mrow('ug', '问问进度', /已提醒/.test(ut) ? '已提醒' : /没发/.test(ut) ? '没发出去，再点一次' : '', !u); if (mb.ug) mb.ug.disabled = !!u && u.disabled;   // 等得着急的客户用；歌名下面放不下，收在这里
    mrow('rf', '参考歌', f && /换/.test(f.textContent) ? '更换' : '添加', !f || f.hidden); mrow('me', '名字', m && m.classList.contains('set') ? m.textContent.replace(/^我是 /, '') : '添加', !m);
  };
  const plan = () => { if (!pl) return; const T = $('#app .head h1').textContent, A = ($('#app .head .hart') || {}).textContent, t = pl.querySelector('.plh span'); if (t && t.textContent === T) t.textContent = '歌单'; pl.querySelectorAll('.pli .t i').forEach(i => { i.hidden = i.textContent === A; }); };
  const behind = on => { app.inert = on; };   // 次级页开着时，旁白和键盘都进不到后面
  const more = on => {
    if (on === !mv.hidden && !mv.classList.contains('out')) return; if (on) { document.activeElement && document.activeElement.blur(); fill(); plan(); mv.classList.remove('out'); mv.hidden = false; ms.style.transform = ''; behind(true); ms.focus({ preventScroll: true }); return; }
    behind(false); mk.focus({ preventScroll: true }); mv.classList.add('out'); setTimeout(() => { if (mv.classList.contains('out')) { mv.hidden = true; mv.classList.remove('out'); ms.style.transform = ''; } }, 300);
  };
  mk.onclick = () => more(true); mv.querySelector('.nm-bg').onclick = () => more(false); addEventListener('keydown', e => { if (e.key === 'Escape' && !mv.hidden) more(false); });
  mv.querySelector('.nm-g').onclick = e => {
    const b = e.target.closest('button'), k = b && b.dataset.k; if (!k) return; const hit = { ug: '#urgeB', dl: '#dlBtn', rp: '#rpt', lp: '#loopBtn', rf: '#refPick', me: '#meName' }[k];
    if (k !== 'rp' && k !== 'me' && k !== 'ug') more(false); $(hit).click(); fill();   // 循环播放、名字、问进度点完留在这一页，看得到变化
  };
  [hd0, $('#urge')].forEach(n => n && new MutationObserver(() => { if (!mv.hidden) fill(); }).observe(n, { childList: true, subtree: true }));   // 提醒发出去后，那一行跟着变
  if ($('#loopBtn')) new MutationObserver(fill).observe($('#loopBtn'), { childList: true });
  /* 往下拖就关：跟着手指走，往上拖有阻力；轻轻一甩也算，动画从松手的位置接着走 */
  const mh = mv.querySelector('.nm-h'); let y0 = null, dy = 0, py = 0, pt = 0, vy = 0;
  mh.addEventListener('pointerdown', e => { if (y0 !== null) return; const m = new DOMMatrix(getComputedStyle(ms).transform); y0 = e.clientY - m.m42; dy = m.m42; py = e.clientY; pt = e.timeStamp; vy = 0; mh.setPointerCapture(e.pointerId); mv.classList.remove('out'); ms.style.transition = 'none'; ms.style.transform = `translateY(${dy}px)`; });
  mh.addEventListener('pointermove', e => { if (y0 === null) return; const v = e.clientY - y0; dy = v < 0 ? v * .55 / (1 - v / 90) : v; const dt = e.timeStamp - pt; if (dt > 0) { vy = (e.clientY - py) / dt; py = e.clientY; pt = e.timeStamp; } ms.style.transform = `translateY(${dy}px)`; });
  ['pointerup', 'pointercancel'].forEach(k => mh.addEventListener(k, () => { if (y0 === null) return; y0 = null; ms.style.transition = ''; if (dy + vy * 180 > ms.offsetHeight * .35) more(false); else ms.style.transform = ''; }));

  /* 键盘弹出：页面跟着可见区域缩，底栏和封面让开，输入框贴着键盘 */
  const vv = window.visualViewport; let H0 = innerHeight;   // 安卓有的浏览器弹键盘时整页一起变矮，所以和没弹时的高度比
  addEventListener('orientationchange', () => { H0 = 0; });
  if (vv) {
    const fit = () => {
      const f = document.activeElement, typing = !!f && f.matches('input,textarea'); if (!typing) H0 = innerHeight; else H0 = Math.max(H0, innerHeight);
      const kb = vv.height < H0 - 120 && vv.scale < 1.05 && !!f && f.matches('input,textarea') && !f.closest('#lock');
      root.classList.toggle('nx-kb', kb); root.classList.toggle('nx-kv', kb && !!f.closest('#nxVp'));
      root.style.setProperty('--nx-vh', kb ? vv.height + 'px' : ''); root.style.setProperty('--nx-vt', kb ? vv.offsetTop + 'px' : '');
      if (!kb && !$('#lock') && scrollY) scrollTo(0, 0);
    };
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); addEventListener('focusout', () => setTimeout(fit, 60));
  }

  /* 左右滑换分页：跟着手指走，过三成或轻轻一甩就换；最边上两页有阻力。竖着滑、拖滑杆、从屏幕边缘滑（系统返回）都不抢 */
  const PN = { ly: lr, fb, ov: ovb, vp: vpb, pay: pyb }, ks = () => PG.map(x => x[0]).filter(k => PN[k] && !pb[k].hidden);
  let sw = null, swEat = false;
  app.addEventListener('pointerdown', e => { sw = null; swEat = false; const p = PN[page]; if (e.button || !e.isPrimary || !p || !p.contains(e.target) || e.target.closest('input,textarea,select,.ovtr')) return;
    if (e.pointerType === 'touch' && (e.clientX < 24 || e.clientX > innerWidth - 24)) return;
    for (let n = e.target; n && n !== p; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return;
    sw = { p, x: e.clientX, y: e.clientY, on: false, dx: 0, v: 0, t: e.timeStamp, l: e.clientX }; });
  app.addEventListener('pointermove', e => { if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (!sw.on) { if (Math.abs(dy) > 6 && Math.abs(dy) >= Math.abs(dx)) { sw = null; return; } if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.4) return; sw.on = true; sw.x = e.clientX; app.setPointerCapture(e.pointerId); return; }
    const a = ks(), i = a.indexOf(page), end = dx > 0 ? i <= 0 : i >= a.length - 1; sw.dx = end ? dx * .25 : dx;
    const dt = e.timeStamp - sw.t; if (dt > 0) { sw.v = (e.clientX - sw.l) / dt; sw.t = e.timeStamp; sw.l = e.clientX; } sw.p.style.transform = `translateX(${sw.dx}px)`; });
  const swEnd = e => { const s = sw; sw = null; if (!s || !s.on) return; swEat = true; setTimeout(() => { swEat = false; }, 60); s.p.style.transform = '';
    const a = ks(), i = a.indexOf(page), d = s.dx < 0 ? 1 : -1, nx = a[i + d], W = app.clientWidth;
    if (e.type === 'pointerup' && nx && (Math.abs(s.dx) > W * .3 || (Math.abs(s.v) > .35 && Math.sign(s.v) === -d))) { swF = s.dx + d * W; pb[nx].click(); }
    else s.p.animate([{ transform: `translateX(${s.dx}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.32,.72,0,1)' }); };
  app.addEventListener('pointerup', swEnd); app.addEventListener('pointercancel', swEnd);
  app.addEventListener('click', e => { if (swEat && e.isTrusted) { swEat = false; e.stopPropagation(); e.preventDefault(); } }, true);

  /* 系统返回（安卓返回键、边缘滑）：先关最上面那一层，都关了才离开页面 */
  const topL = () => { const p = $('#paySheet'), f = $('#plfs'), v = $('#vlist');
    if (p && !p.classList.contains('out')) return () => p.click(); if (f && f.classList.contains('in')) return () => f._close();
    if (!mv.hidden && !mv.classList.contains('out')) return () => more(false); if (v && !v.hidden && $('#vtog')) return () => $('#vtog').click(); if (tab && tab !== 'play') return () => go('play'); };
  let bk = !!(history.state && history.state.nx), bh = location.hash;
  const hold = () => { if (bk || !topL()) return; try { history.pushState({ ...(history.state || {}), nx: 1 }, ''); bk = true; bh = location.hash; } catch (e) {} };
  document.addEventListener('click', () => setTimeout(hold, 120), true);
  addEventListener('popstate', () => { if (!bk || (history.state && history.state.nx)) return; bk = false; if (location.hash !== bh) return; const f = topL(); if (f) { f(); setTimeout(hold, 500); } else history.back(); });

  /* 安卓：发送、通过、删除时轻轻震一下（iPhone 的网页不支持） */
  if (navigator.vibrate) document.addEventListener('click', e => { if (e.isTrusted && e.target.closest('#add,#nxGo,#list .x')) navigator.vibrate(8); }, true);
};
