(function () {
  var EP = !!window.CU_TOUR_EP;   // 专辑 / 项目页（ep/）另一套步骤，单独记“看过”
  var LS_DONE = EP ? 'review:tour:ep' : 'review:tour', LS_KEY = 'insights:key', MAX_WAIT = 60000;
  var STEPS = [
    ['#play', '播放', '点这里开始听'],
    ['#wave', '波形', '点或左右拖动，跳到任意位置'],
    ['#txt', '写评论', '听到想改的地方直接写，时间点自动记上'],
    ['#stamp', '时间点', '点时间可以改成一段'],
    ['#seg', '版本', '切换版本，接着当前位置播放'],
    ['#app .head .art', '全屏', '点封面，全屏看歌词和播放']
  ];
  if (EP) STEPS = [
    ['#list a.tr', '点歌名，进单曲页', '看歌词、写修改意见，都在单曲页里'],
    ['#pa', '播放', '这里只是连着听。要写意见，点上面的歌名']
  ];
  var CSS =
    'html.cut-on .fstip,html.cut-on #clipTip{display:none!important}' +
    '.cut-root{position:fixed;inset:0;z-index:99990;overflow:hidden;opacity:0;transition:opacity .28s ease;touch-action:none;overscroll-behavior:none;pointer-events:auto;-webkit-user-select:none;user-select:none}' +
    '.cut-root.cut-in{opacity:1}' +
    '.cut-spot{position:fixed;box-sizing:border-box;border-radius:12px;box-shadow:0 0 0 9999px rgba(0,0,0,.72),0 0 0 1px rgba(255,255,255,.32);pointer-events:none;transition:top .28s ease,left .28s ease,width .28s ease,height .28s ease,border-radius .28s ease}' +
    '.cut-card{position:fixed;box-sizing:border-box;width:min(320px,calc(100vw - 24px));padding:18px 18px 14px;border-radius:16px;background:#161617;border:1px solid rgba(255,255,255,.16);box-shadow:0 12px 36px rgba(0,0,0,.65);color:#fff;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;transition:top .28s ease,left .28s ease}' +
    '.cut-nt .cut-spot,.cut-nt .cut-card{transition:none!important}' +
    '.cut-t{margin:0 0 6px;font-size:17px;font-weight:600;line-height:1.35;color:#fff}' +
    '.cut-d{margin:0 0 16px;font-size:16px;font-weight:400;line-height:1.7;color:rgba(255,255,255,.84)}' +
    '.cut-f{display:flex;align-items:center;gap:6px}' +
    '.cut-dots{display:flex;align-items:center;gap:6px;margin-right:auto}' +
    '.cut-dot{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.28);transition:width .28s ease,background .28s ease,border-radius .28s ease}' +
    '.cut-dot.on{width:16px;border-radius:3px;background:#fff}' +
    '.cut-b{min-height:44px;min-width:44px;padding:0 14px;border:0;border-radius:10px;font:500 15px/1 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent}' +
    '.cut-skip{background:transparent;color:rgba(255,255,255,.64);padding:0 10px}' +
    '.cut-skip:active{color:#fff}' +
    '.cut-next{background:#fff;color:#0e0e0f;font-weight:600;padding:0 18px}' +
    '.cut-next:active{opacity:.82}' +
    '@media(prefers-reduced-motion:reduce){.cut-root,.cut-spot,.cut-card,.cut-dot{transition:none!important}}';
  function getLS(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
  function setLS(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
  function mk(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }
  function vis(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity) > 0;
  }
  var sp = new URLSearchParams(location.search), force = sp.get('tour') === '1', inFrame = false;
  try { inFrame = self !== top; } catch (_) { inFrame = true; }
  if (!force && (getLS(LS_KEY) || getLS(LS_DONE) === '1' || (inFrame && sp.get('pre') === '1'))) return;
  var startAt = Date.now(), rm = matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  var LOCK_KEYS = { ArrowUp: 1, ArrowDown: 1, PageUp: 1, PageDown: 1, Home: 1, End: 1, ' ': 1 };
  function ready() {
    if (EP) return !!document.querySelector('#list a.tr') && !document.getElementById('nmov');   // 艺名还没填完就先等
    var app = document.getElementById('app'), play = document.getElementById('play');
    return !!(app && app.classList.contains('in') && play && !play.disabled && !play.hasAttribute('disabled'));
  }
  function poll() {
    if (Date.now() - startAt > MAX_WAIT) return;
    if (ready() && !document.getElementById('lyfs')) {
      setTimeout(function () {
        if (document.getElementById('lyfs') || !ready()) { poll(); return; }
        begin();
      }, 800);
      return;
    }
    setTimeout(poll, 250);
  }
  function begin() {
    var steps = [];
    for (var i = 0; i < STEPS.length; i++) {
      var target = document.querySelector(STEPS[i][0]);
      if (vis(target)) steps.push({ el: target, t: STEPS[i][1], d: STEPS[i][2] });
    }
    if (!steps.length) return;
    var style = mk('style', '', CSS), root = mk('div', 'cut-root cut-nt'), spot = mk('div', 'cut-spot');
    var card = mk('div', 'cut-card'), title = mk('h3', 'cut-t'), desc = mk('p', 'cut-d');
    var foot = mk('div', 'cut-f'), dotsWrap = mk('div', 'cut-dots'), dots = [];
    var btnSkip = mk('button', 'cut-b cut-skip', '跳过'), btnNext = mk('button', 'cut-b cut-next', '下一步');
    btnSkip.type = btnNext.type = 'button';
    for (var j = 0; j < steps.length; j++) { var dot = mk('span', 'cut-dot'); dotsWrap.appendChild(dot); dots.push(dot); }
    foot.append(dotsWrap, btnSkip, btnNext);
    card.append(title, desc, foot);
    root.append(spot, card);
    document.head.appendChild(style);
    document.body.appendChild(root);
    document.documentElement.classList.add('cut-on');
    var idx = 0, closed = false, settling = false, pRaf = 0, stRaf = 0, stT = 0, stMax = 0, stOff = null, endT = 0;
    function clearSettle() {
      if (stOff) { stOff(); stOff = null; }
      clearTimeout(stT); clearTimeout(stMax); cancelAnimationFrame(stRaf);
      stT = stMax = stRaf = 0;
    }
    function place(instant) {
      if (closed || !steps[idx]) return;
      var el = steps[idx].el, r = el.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
      var pad = 6, m = 12, gap = 14;
      var sx = r.left - pad, sy = r.top - pad, sw = r.width + pad * 2, sh = r.height + pad * 2;
      var brStr = getComputedStyle(el).borderTopLeftRadius;
      var br = /%$/.test(brStr) ? Math.min(sw, sh) * parseFloat(brStr) / 100 : (parseFloat(brStr) || 0) + pad;
      br = Math.max(8, Math.min(br, Math.min(sw, sh) / 2));
      if (instant) root.classList.add('cut-nt');
      spot.style.cssText = 'left:' + sx + 'px;top:' + sy + 'px;width:' + sw + 'px;height:' + sh + 'px;border-radius:' + br + 'px';
      var cw = card.offsetWidth || Math.min(320, vw - m * 2), ch = card.offsetHeight || 160;
      var below = vh - (sy + sh), above = sy, top;
      if (below >= ch + gap + m) top = sy + sh + gap;
      else if (above >= ch + gap + m) top = sy - ch - gap;
      else top = below >= above ? sy + sh + gap : sy - ch - gap;
      top = Math.max(m, Math.min(vh - ch - m, top));
      var left = Math.max(m, Math.min(vw - cw - m, sx + sw / 2 - cw / 2));
      card.style.left = left + 'px';
      card.style.top = top + 'px';
      if (instant) { void root.offsetWidth; root.classList.remove('cut-nt'); }
    }
    function waitScroll(cb) {
      clearSettle();
      if (rm) { stRaf = requestAnimationFrame(cb); return; }
      var done = false;
      function fin() { if (done) return; done = true; clearSettle(); cb(); }
      var onS = function () { clearTimeout(stT); stT = setTimeout(fin, 110); };
      addEventListener('scroll', onS, { capture: true, passive: true });
      stOff = function () { removeEventListener('scroll', onS, true); };
      stT = setTimeout(fin, 130);
      stMax = setTimeout(fin, 620);
    }
    function show(i, first) {
      while (i < steps.length && !vis(steps[i].el)) i++;
      if (i >= steps.length) { close(); return; }
      idx = i;
      title.textContent = steps[idx].t;
      desc.textContent = steps[idx].d;
      btnNext.textContent = idx === steps.length - 1 ? (EP ? '知道了' : '开始听') : '下一步';
      for (var k = 0; k < dots.length; k++) dots[k].classList.toggle('on', k === idx);
      settling = true;
      steps[idx].el.scrollIntoView({ block: 'center', behavior: rm ? 'auto' : 'smooth' });
      waitScroll(function () {
        settling = false;
        place(first);
        if (first) root.classList.add('cut-in');
      });
    }
    function sched() { if (settling || pRaf) return; pRaf = requestAnimationFrame(function () { pRaf = 0; place(true); }); }
    function block(e) { e.preventDefault(); }
    function onClick(e) { if (!card.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (LOCK_KEYS[e.key]) e.preventDefault();
    }
    function close() {
      if (closed) return;
      closed = true;
      setLS(LS_DONE, '1');
      clearSettle(); cancelAnimationFrame(pRaf);
      removeEventListener('resize', sched);
      removeEventListener('scroll', sched, true);
      removeEventListener('wheel', block, true);
      removeEventListener('touchmove', block, true);
      removeEventListener('keydown', onKey, true);
      root.removeEventListener('click', onClick, true);
      root.style.pointerEvents = 'none';
      root.classList.remove('cut-in');
      endT = setTimeout(function () {
        clearTimeout(endT);
        document.documentElement.classList.remove('cut-on');
        root.remove(); style.remove();
      }, rm ? 0 : 280);
    }
    addEventListener('resize', sched);
    addEventListener('scroll', sched, { capture: true, passive: true });
    addEventListener('wheel', block, { capture: true, passive: false });
    addEventListener('touchmove', block, { capture: true, passive: false });
    addEventListener('keydown', onKey, true);
    root.addEventListener('click', onClick, true);
    btnSkip.addEventListener('click', close);
    btnNext.addEventListener('click', function () { show(idx + 1, false); });
    show(0, true);
  }
  poll();
})();
