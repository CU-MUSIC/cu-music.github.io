// 电脑版面（2026-12-30）：左边播放器（波形、播放键、歌词、确认按钮）一直钉在屏幕里，右边写意见，只有右边会往下走。
window.cuAppBuild = function () {
  const $ = q => document.querySelector(q), app = $('#app'); if (!app || $('#dkL')) return;
  if (document.documentElement.classList.contains('cli') && window.cuP) return cuFocus(app);   // 客户：全屏歌词版面（下面）
  const L = document.createElement('div'), R = document.createElement('div'); L.id = 'dkL'; R.id = 'dkR';
  app.prepend(L, R);
  const kids = [...app.children].slice(2), cut = kids.indexOf($('#plist')), sp = $('.sprog'), pl = $('#plist');
  kids.forEach((n, i) => { if (n !== pl) (i < cut && n !== sp ? L : R).append(n); });
  const mine = kids.filter(n => n.matches('.own,.pendbar,.ols'));   // 只有你的设备有的管理条，放右栏最上面
  ['#lyr', '#okbar'].forEach(q => { const n = $(q); if (n) L.append(n); });   // 歌词跟唱放在播放键下面；下一步的按钮放在左下，不会被意见推走
  R.prepend(...mine); if (sp) R.prepend(sp);
};

// 客户的电脑版面：一打开就是大歌词，边听边点某一句写评论；进度一小行、播放条、写评论、确认按钮在外面，其余收进「曲目」「更多」。只搬动页面上现有的东西，功能和保存方式不变
function cuFocus(app) {
  const $ = q => document.querySelector(q), mk = id => { const n = document.createElement('div'); n.id = id; return n; };
  if ($('#dfStage')) return; document.documentElement.classList.add('dkf');
  const top = mk('dfTop'), stage = mk('dfStage'), bar = mk('dfBar'), side = mk('dfSide'), scrim = mk('dfScrim'), ctl = mk('dfCtl'), act = mk('dfAct'), cw = mk('dfComp'), btns = mk('dfBtns');
  const lyr = $('#lyr'), wave = $('#wave'), list = $('#list'), empty = $('#empty'), comp = $('.composer'), txt = $('#txt'), plist = $('#plist');
  btns.innerHTML = '<button type="button" class="press" data-p="list">曲目</button><button type="button" class="press" data-p="more">更多</button>';
  const rest = [...app.children];
  app.append(top, stage, bar, scrim, side);
  const put = (to, ...ns) => ns.forEach(n => { if (n) to.append(n); });
  put(top, $('.head'), $('.sprog'), btns, $('#pnotice'), $('#urge'));
  put(stage, lyr);
  put(ctl, $('#seg'), $('.transport'), $('.times'));
  put(cw, comp, $('#clipChip')); put(act, cw, $('#okbar'));
  put(bar, wave, ctl, $('#wmNote'), $('#fdue'), $('#finBar'), act);
  side.innerHTML = '<button type="button" id="dfX" class="press" aria-label="收起">×</button>';
  put(side, plist, ...rest.filter(n => n.parentNode === app));
  const listHome = document.createComment('list'); list.before(listHome);
  const close = () => { side.classList.remove('open'); scrim.classList.remove('open'); };
  const open = p => { side.className = 'open ' + p; scrim.className = 'open'; side.scrollTop = 0; };
  btns.onclick = e => { const b = e.target.closest('button'); if (b) open(b.dataset.p); };
  side.querySelector('#dfX').onclick = close; scrim.onclick = close;
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; close(); shut(); });
  const vt = $('#vtog'); if (vt) vt.addEventListener('click', () => open('more'));
  if (plist) { const f = () => { btns.firstChild.hidden = plist.hidden; }; new MutationObserver(f).observe(plist, { attributes: true, attributeFilter: ['hidden'] }); f(); }
  // 写过的评论跟在那一句下面
  const paint = () => {
    const inn = lyr.querySelector('.lyin'); if (!inn) return;
    inn.querySelectorAll('.dfn').forEach(n => n.remove());
    const T = cuP.lineT(), lines = [...inn.querySelectorAll('.ln')]; if (!lines.length || !T.some(t => t != null)) return;
    cuP.notes().filter(o => !o.nt).sort((a, b) => b.t - a.t || (b.id || 0) - (a.id || 0)).forEach(o => {
      const q = /^「([^」]+)」\s*/.exec(o.m); let k = -1;
      if (q) lines.forEach((l, i) => { if (T[i] != null && l.firstElementChild.textContent.startsWith(q[1]) && (k < 0 || Math.abs(T[i] - o.t) < Math.abs(T[k] - o.t))) k = i; });
      if (k < 0 || Math.abs(T[k] - o.t) > 8) { k = T.findIndex(t => t != null); T.forEach((t, i) => { if (t != null && t <= o.t + .99) k = i; }); }
      const n = document.createElement('button'); n.type = 'button'; n.className = 'dfn' + (o.done ? ' done' : '');
      n.textContent = (o.ow ? '刀大厨：' : '') + (q && lines[k].firstElementChild.textContent.startsWith(q[1]) ? o.m.slice(q[0].length) || o.m : o.m) + (o.done ? ' · 已处理' : o.rep ? ' · 刀大厨回复了' : '');
      n.onclick = e => { e.stopPropagation(); open('more'); const r = o.id && list.querySelector('.row[data-id="' + o.id + '"]'); if (r) setTimeout(() => r.scrollIntoView({ block: 'center' }), 60); };
      lines[k].after(n);
    });
  };
  // 点某一句的「评论」：暂停，输入框就在这一句下面
  let hold = 0;
  const box = () => lyr.querySelector('.lyrs');
  const shut = () => {
    if (!cw.classList.contains('at')) return; clearTimeout(hold); cw.classList.remove('at'); cw.style.top = ''; act.prepend(cw); const b = box(); if (b) b._man = false;
    if (/^「[^」]*」\s*$/.test(txt.value)) { txt.value = ''; txt.dispatchEvent(new Event('input')); }
  };
  lyr.addEventListener('click', e => {
    if (e.target.closest('.dfn')) return;
    if (!e.target.closest('.lc')) return shut();
    cuP.a.pause(); stage.append(cw); cw.classList.add('at'); const b = box(), ln = e.target.closest('.ln'), inn = lyr.querySelector('.lyin');
    if (b && ln && inn) { b._man = false; clearTimeout(hold); hold = setTimeout(() => { b._man = true; }, 900);
      const y = ln.offsetTop + (ln.offsetParent !== b && ln.offsetParent ? ln.offsetParent.offsetTop : 0), max = Math.max(0, inn.offsetHeight + inn.offsetTop * 2 - b.clientHeight), to = Math.max(0, Math.min(max, y - b.clientHeight / 2 + ln.offsetHeight / 2));
      cw.style.top = Math.min(stage.clientHeight - 60, b.getBoundingClientRect().top - stage.getBoundingClientRect().top + y - to + ln.offsetHeight + 2) + 'px'; }
    txt.focus({ preventScroll: true }); txt.setSelectionRange(txt.value.length, txt.value.length);
  });
  stage.addEventListener('wheel', e => { if (cw.classList.contains('at')) { e.preventDefault(); e.stopPropagation(); } }, { capture: true, passive: false });
  const sent = () => setTimeout(() => { if (!txt.value) shut(); }, 60);
  $('#add').addEventListener('click', sent); txt.addEventListener('keydown', e => { if (e.key === 'Enter') sent(); });
  // 有带时间的歌词：歌词占中间；没有：波形放大放中间，评论列在下面
  const arrange = () => {
    const timed = !lyr.hidden && lyr.classList.contains('timed'), none = lyr.hidden;
    app.classList.toggle('dfw', !timed); app.classList.toggle('dfn0', none);
    if (timed) bar.prepend(wave); else stage.prepend(wave);
    if (none) stage.append(list, empty); else listHome.after(list, empty);
    dispatchEvent(new Event('resize'));
  };
  new MutationObserver(() => { arrange(); paint(); }).observe(lyr, { attributes: true, attributeFilter: ['hidden', 'class'], childList: true });
  new MutationObserver(paint).observe(list, { childList: true });
  arrange(); paint();
}
