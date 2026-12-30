(function () {
  var EP = !!window.CU_TOUR_EP;   // 专辑 / 项目页（ep/）另一套步骤，单独记“看过”
  var LS_DONE = EP ? 'review:tour:ep' : 'review:tour', LS_KEY = 'insights:key', MAX_WAIT = 60000;
  var NAPP = document.documentElement.classList.contains('napp');   // 手机新版面：换过位置，看过旧引导的客户也再出一次
  if (NAPP && !EP) LS_DONE = 'review:tour:app';
  var STEPS = [
    ['#play', '点播放键', '点一下圆形按钮，歌就开始放'],
    ['#wave', '波形', '点或左右拖动，跳到任意位置'],
    ['#txt', '写评论', '想改哪里直接写，时间点自动记上'],
    ['#stamp', '时间点', '点时间可以改成一段'],
    ['#seg', '版本', '切换版本，接着当前位置播放'],
    ['#nxVer', '版本', '切换版本，接着当前位置播放'],   // 手机版面才有这两个，电脑上找不到会自动跳过
    ['#nxBar:not(.off) #nxGo', '通过', '没有要改的，点两下确认通过'],
    ['#app .head .art', '全屏', '点封面，全屏看歌词和播放']
  ];
  if (NAPP) { STEPS.shift(); STEPS.push(['#nxDots', '更多', '下载、循环、参考歌、歌单']); }
  if (EP) STEPS = [
    ['#list a.tr', '点歌名，进单曲页', '看歌词、写修改意见，都在单曲页里'],
    ['#pa', '播放', '这里只是连着听。写意见要点歌名']
  ];
  var CSS =
    'html.cut-on .fstip,html.cut-on #clipTip{display:none!important}' +
    '.cut-root{position:fixed;inset:0;z-index:99990;overflow:hidden;opacity:0;transition:opacity .32s cubic-bezier(.32,.72,0,1);overscroll-behavior:none;pointer-events:none;-webkit-user-select:none;user-select:none}' +
    '.cut-root.cut-in{opacity:1}' +
    '.cut-root.cut-out{opacity:0}' +
    '.cut-spot{position:fixed;box-sizing:border-box;border-radius:12px;left:0;top:0;box-shadow:0 0 0 1px rgba(255,255,255,.32);pointer-events:none;will-change:transform}' +
    '.cut-dim{position:fixed;inset:0;background:rgba(0,0,0,.72);pointer-events:none;will-change:clip-path}' +
    '.cut-cue{position:absolute;left:50%;top:50%;width:24px;height:24px;margin:-12px 0 0 -12px;pointer-events:none}' +
    '.cut-cue::before,.cut-cue::after{content:"";position:absolute;border-radius:50%;pointer-events:none;opacity:0}' +
    '.cut-cue::before{inset:0;background:rgba(255,255,255,.92);box-shadow:0 2px 10px rgba(0,0,0,.42),0 0 0 1px rgba(0,0,0,.18);transform:scale(1.2);animation:cut-press 1.85s cubic-bezier(.22,1,.36,1) infinite}' +
    '.cut-cue::after{inset:-2px;border:1.5px solid rgba(255,255,255,.9);box-shadow:0 0 0 1px rgba(0,0,0,.18);transform:scale(.55);animation:cut-ring 1.85s cubic-bezier(.22,1,.36,1) infinite}' +
    '@keyframes cut-press{0%{opacity:0;transform:scale(1.22)}12%{opacity:.92;transform:scale(1)}24%{opacity:1;transform:scale(.8)}36%{opacity:.92;transform:scale(1)}58%{opacity:0;transform:scale(1.06)}100%{opacity:0;transform:scale(1.22)}}' +
    '@keyframes cut-ring{0%,20%{opacity:0;transform:scale(.55)}24%{opacity:.9;transform:scale(.75)}68%,100%{opacity:0;transform:scale(2.15)}}' +
    '.cut-spot.is-wave .cut-cue::before{animation:cut-swipe 2.4s cubic-bezier(.32,.72,0,1) infinite}' +
    '.cut-spot.is-wave .cut-cue::after{inset:auto;left:50%;top:50%;width:calc(var(--cut-sx,48px) * 2 + 24px);height:2px;margin:-1px 0 0 calc(var(--cut-sx,48px) * -1 - 12px);border:0;border-radius:1px;background:rgba(255,255,255,.32);box-shadow:0 0 0 1px rgba(0,0,0,.16);transform:none;animation:cut-rail 2.4s ease infinite}' +
    '@keyframes cut-swipe{0%{opacity:0;transform:translateX(calc(var(--cut-sx,48px) * -1)) scale(1.16)}10%{opacity:.95;transform:translateX(calc(var(--cut-sx,48px) * -1)) scale(.86)}42%{opacity:.95;transform:translateX(var(--cut-sx,48px)) scale(.86)}50%{opacity:.95;transform:translateX(var(--cut-sx,48px)) scale(.86)}80%{opacity:.95;transform:translateX(calc(var(--cut-sx,48px) * -1)) scale(.86)}90%{opacity:0;transform:translateX(calc(var(--cut-sx,48px) * -1)) scale(1.1)}100%{opacity:0;transform:translateX(calc(var(--cut-sx,48px) * -1)) scale(1.16)}}' +
    '@keyframes cut-rail{0%,100%{opacity:0}10%,82%{opacity:1}92%{opacity:0}}' +
    '.cut-root.cut-zz .cut-bl,.cut-root.cut-zz .cut-card{pointer-events:none!important}' +
    '.cut-bl{position:fixed;pointer-events:auto;touch-action:none}' +
    '.cut-card{pointer-events:auto;position:fixed;box-sizing:border-box;width:min(320px,calc(100vw - 24px));padding:18px 18px 14px;border-radius:16px;background:#161617;border:1px solid rgba(255,255,255,.16);box-shadow:0 12px 36px rgba(0,0,0,.65);color:#fff;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;opacity:0;transform:translateY(12px) scale(.96);transition:opacity .32s cubic-bezier(.22,1,.36,1),transform .38s cubic-bezier(.22,1,.36,1)}' +
    '.cut-root.cut-in .cut-card{opacity:1;transform:translateY(0) scale(1)}' +
    '.cut-root.cut-out .cut-card{opacity:0;transform:translateY(8px) scale(.97);transition:opacity .22s ease,transform .26s cubic-bezier(.32,.72,0,1)}' +
    '.cut-t{margin:0 0 6px;font-size:17px;font-weight:600;line-height:1.35;color:#fff}' +
    '.cut-d{margin:0 0 16px;font-size:16px;font-weight:400;line-height:1.7;color:rgba(255,255,255,.84)}' +
    '.cut-t,.cut-d{opacity:1;transform:translateY(0);transition:opacity .26s cubic-bezier(.22,1,.36,1),transform .26s cubic-bezier(.22,1,.36,1)}' +
    '.cut-card.cut-out-step .cut-t,.cut-card.cut-out-step .cut-d{opacity:0;transform:translateY(-4px);transition:opacity .11s ease-in,transform .11s ease-in}' +
    '.cut-card.cut-pre-step .cut-t,.cut-card.cut-pre-step .cut-d{opacity:0;transform:translateY(6px);transition:none}' +
    '.cut-f{display:flex;align-items:center;gap:6px}' +
    '.cut-dots{display:flex;align-items:center;gap:6px;margin-right:auto;pointer-events:none}' +
    '.cut-dot{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.28);transition:width .38s cubic-bezier(.22,1,.36,1),background .3s ease,border-radius .38s cubic-bezier(.22,1,.36,1)}' +
    '.cut-dot.on{width:18px;border-radius:3px;background:#fff}' +
    '.cut-b{min-height:44px;min-width:44px;padding:0 14px;border:0;border-radius:10px;font:500 15px/1 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent;transform:scale(1);transition:transform .18s cubic-bezier(.22,1,.36,1),opacity .18s ease,color .18s ease}' +
    '.cut-b:active{transform:scale(.95)}' +
    '.cut-skip{background:transparent;color:rgba(255,255,255,.64);padding:0 10px}' +
    '.cut-skip:active{color:#fff}' +
    '.cut-next{background:#fff;color:#0e0e0f;font-weight:600;padding:0 18px}' +
    '.cut-next:active{opacity:.86}' +
    '@media(prefers-reduced-motion:reduce){.cut-root,.cut-spot,.cut-card,.cut-t,.cut-d,.cut-dot,.cut-b{transition:none!important}.cut-card{transform:none!important}.cut-b:active{transform:none}.cut-cue::before{animation:none;opacity:.85;transform:scale(.9)}.cut-cue::after{animation:none;opacity:.65;transform:scale(1.35)}.cut-spot.is-wave .cut-cue::before{animation:none;opacity:.9;transform:none}.cut-spot.is-wave .cut-cue::after{animation:none;opacity:.5;transform:none}}';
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
  // cuTourState 给别的弹层看：wait / on 时它们先不弹；done = 走完、跳过或这次不出
  if (!force && (getLS(LS_KEY) || getLS(LS_DONE) === '1' || (inFrame && sp.get('pre') === '1'))) { window.cuTourState = 'done'; return; }
  window.cuTourState = 'wait';
  var POPUPS = '#paySheet,#newsb,.cus,.cuw';   // 已经开着的弹层：等它关掉再开始引导
  var inAt = 0, startAt = Date.now(), rm = matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  var LOCK_KEYS = { ArrowUp: 1, ArrowDown: 1, PageUp: 1, PageDown: 1, Home: 1, End: 1, ' ': 1 };
  function ready() {
    if (document.querySelector(POPUPS)) return false;
    if (EP) return !!document.querySelector('#list a.tr') && !document.getElementById('nmov');   // 艺名还没填完就先等
    if (window.cuPlPending) return false;   // 还不知道要不要弹艺名
    if (document.getElementById('nameGate')) return false;   // 艺名弹窗还开着，播放键被它盖住
    var app = document.getElementById('app'), play = document.getElementById('play');
    if (!(app && app.classList.contains('in') && play && !play.disabled && !play.hasAttribute('disabled'))) return false;
    // 等入场动画放完再开始（最多等 8 秒）：没放完时有些控件还是透明的，会被当成不存在而跳过
    inAt = inAt || Date.now();
    if (Date.now() - inAt > 8000 || !app.getAnimations) return true;
    return !app.getAnimations({ subtree: true }).some(function (x) { try { return x.playState === 'running' && x.effect.getComputedTiming().endTime !== Infinity; } catch (_) { return false; } });
  }
  function poll() {
    if (document.getElementById('nameGate') || document.getElementById('nmov') || document.querySelector(POPUPS)) startAt = Date.now();   // 填艺名、看弹层的时间不算超时
    if (Date.now() - startAt > MAX_WAIT) { window.cuTourState = 'done'; return; }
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
      if (vis(target)) steps.push({ q: STEPS[i][0], el: target, t: STEPS[i][1], d: STEPS[i][2] });
    }
    if (!steps.length) { window.cuTourState = 'done'; return; }
    window.cuTourState = 'on';
    var style = mk('style', '', CSS), root = mk('div', 'cut-root'), spot = mk('div', 'cut-spot'), dim = mk('div', 'cut-dim');
    spot.appendChild(mk('span', 'cut-cue'));
    var card = mk('div', 'cut-card'), title = mk('h3', 'cut-t'), desc = mk('p', 'cut-d');
    var foot = mk('div', 'cut-f'), dotsWrap = mk('div', 'cut-dots'), dots = [];
    var btnSkip = mk('button', 'cut-b cut-skip', '跳过'), btnNext = mk('button', 'cut-b cut-next', '下一步');
    btnSkip.type = btnNext.type = 'button';
    for (var j = 0; j < steps.length; j++) { var dot = mk('span', 'cut-dot'); dotsWrap.appendChild(dot); dots.push(dot); }
    foot.append(dotsWrap, btnSkip, btnNext);
    card.append(title, desc, foot);
    var bl = [mk('div', 'cut-bl'), mk('div', 'cut-bl'), mk('div', 'cut-bl'), mk('div', 'cut-bl')];
    root.append(bl[0], bl[1], bl[2], bl[3], dim, spot, card);
    document.head.appendChild(style);
    document.body.appendChild(root);
    document.documentElement.classList.add('cut-on');
    var idx = 0, closed = false, endT = 0, swapT = 0, paused = false, raf = 0, last = 0, cur = null, vel = null, drawn = '', step = -1;
    function find(st) {   // 页面重画会换掉元素，按选择器重新找
      if (!st.el.isConnected) st.el = document.querySelector(st.q) || st.el;
      return st.el;
    }
    function goal() {
      var el = find(steps[idx]);
      if (!vis(el)) return null;
      var r = el.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
      var pad = 6, m = 12, gap = 14;
      var sx = r.left - pad, sy = r.top - pad, sw = r.width + pad * 2, sh = r.height + pad * 2;
      var brStr = getComputedStyle(el).borderTopLeftRadius;
      var br = /%$/.test(brStr) ? Math.min(sw, sh) * parseFloat(brStr) / 100 : (parseFloat(brStr) || 0) + pad;
      br = Math.max(8, Math.min(br, Math.min(sw, sh) / 2));
      var cw = card.offsetWidth || Math.min(320, vw - m * 2), ch = card.offsetHeight || 160;
      var below = vh - (sy + sh), above = sy, top;
      if (below >= ch + gap + m) top = sy + sh + gap;
      else if (above >= ch + gap + m) top = sy - ch - gap;
      else top = below >= above ? sy + sh + gap : sy - ch - gap;
      top = Math.max(m, Math.min(vh - ch - m, top));
      var left = Math.max(m, Math.min(vw - cw - m, sx + sw / 2 - cw / 2));
      return [sx, sy, sw, sh, br, left, top];
    }
    function frame(now) {
      if (closed) return;
      raf = requestAnimationFrame(frame);
      var dt = Math.min(400, now - (last || now)); last = now;
      var to = !paused && steps[idx] && goal();
      if (!to) return;
      // 弹簧（不回弹）：带着速度走，起步和停下都是缓的，中途换目标也不断。以前每步一开始就是最高速，看着像跳
      if (!cur || rm) { cur = to; vel = to.map(function () { return 0; }); }
      else { var w = 13, h = dt / 1000, ex = Math.exp(-w * h);
        cur = cur.map(function (v, n) { var x = v - to[n], c = vel[n] + w * x, nx = (x + c * h) * ex; vel[n] = (vel[n] - w * c * h) * ex; if (Math.abs(nx) < .05 && Math.abs(vel[n]) < 2) { vel[n] = 0; return to[n]; } return to[n] + nx; }); }
      var key = cur.join();
      if (key === drawn) return;
      drawn = key;
      var sx = cur[0], sy = cur[1], sw = cur[2], sh = cur[3];
      if (step !== idx) { step = idx; spot.classList.toggle('is-wave', steps[idx].el.id === 'wave'); spot.style.setProperty('--cut-sx', Math.round(Math.max(18, Math.min(72, (to[2] - 48) / 2))) + 'px'); }
      // 一整块半透明黑，中间挖洞；以前靠 9999px 的阴影，每帧整屏重画，手机上会掉帧
      var R = Math.min(cur[4], sw / 2, sh / 2), arc = 'a' + R + ' ' + R + ' 0 0 1 ';
      dim.style.clipPath = 'path(evenodd,"M0 0H' + innerWidth + 'V' + innerHeight + 'H0ZM' + (sx + R) + ' ' + sy + 'h' + (sw - 2 * R) + arc + R + ' ' + R + 'v' + (sh - 2 * R) + arc + -R + ' ' + R + 'h' + (2 * R - sw) + arc + -R + ' ' + -R + 'v' + (2 * R - sh) + arc + R + ' ' + -R + 'Z")';
      spot.style.transform = 'translate3d(' + sx + 'px,' + sy + 'px,0)'; spot.style.width = sw + 'px'; spot.style.height = sh + 'px'; spot.style.borderRadius = cur[4] + 'px';
      card.style.left = cur[5] + 'px';
      card.style.top = cur[6] + 'px';
      // 上、下、左、右四块，中间留出控件本身
      var t = Math.max(0, sy), b = Math.max(t, sy + sh), l = Math.max(0, sx), rr = Math.max(l, sx + sw);
      bl[0].style.cssText = 'left:0;right:0;top:0;height:' + t + 'px';
      bl[1].style.cssText = 'left:0;right:0;top:' + b + 'px;bottom:0';
      bl[2].style.cssText = 'left:0;width:' + l + 'px;top:' + t + 'px;height:' + (b - t) + 'px';
      bl[3].style.cssText = 'left:' + rr + 'px;right:0;top:' + t + 'px;height:' + (b - t) + 'px';
    }
    function show(i, first) {
      while (i < steps.length && !vis(find(steps[i]))) i++;
      if (i >= steps.length) { close(); return; }
      idx = i;
      hook();
      clearTimeout(swapT); swapT = 0;
      for (var k = 0; k < dots.length; k++) dots[k].classList.toggle('on', k === idx);
      var applyText = function () {
        title.textContent = steps[idx].t;
        desc.textContent = steps[idx].d;
        btnNext.textContent = idx === steps.length - 1 ? (EP ? '知道了' : '开始听') : '下一步';
      };
      if (first || rm) {
        card.classList.remove('cut-out-step', 'cut-pre-step');
        applyText();
      } else {
        card.classList.remove('cut-pre-step');
        card.classList.add('cut-out-step');
        swapT = setTimeout(function () {
          swapT = 0;
          if (closed || idx !== i) return;
          applyText();
          card.classList.remove('cut-out-step');
          card.classList.add('cut-pre-step');
          void card.offsetWidth;
          card.classList.remove('cut-pre-step');
        }, 110);
      }
      steps[idx].el.scrollIntoView({ block: 'center', behavior: rm ? 'auto' : 'smooth' });
      if (first) { frame(performance.now()); void root.offsetWidth; root.classList.add('cut-in'); }
    }
    function inTarget(n) { var el = steps[idx] && steps[idx].el; return !!(el && el.contains(n)); }
    function block(e) { if (!paused && !inTarget(e.target) && !card.contains(e.target)) e.preventDefault(); }
    function onClick(e) { if (!card.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } }
    var unhook = null;
    function hook() {   // 用户真的上手了当前控件：拖完波形、点完按钮就进下一步
      if (unhook) unhook();
      var el = steps[idx].el, at = idx, timer = 0;
      var evs = el.id === 'wave' ? ['pointerup', 'touchend'] : el.id === 'txt' ? ['focus', 'click'] : ['click'];
      function used() {
        clearTimeout(timer);
        if (el.id === 'txt') { pause(el, at); return; }   // 打字时引导让开，打完接着下一步
        if (el.matches('a.tr')) window.cuTourLeft = true;   // 正要进单曲页：这一页别再弹东西
        if (el.matches('a.tr') || el.id === 'pa') { close(); return; }   // 进了别的页面：引导结束
        if (el.id === 'nxDots' || el.matches('.art')) { rest(at, layer); return; }   // 打开了一层画面：让开，关掉它再接着下一步
        timer = setTimeout(function () { if (closed || idx !== at) return; if (layer()) rest(at, layer); else show(at + 1, false); }, el.id === 'wave' ? 900 : 350);
      }
      evs.forEach(function (n) { el.addEventListener(n, used); });
      unhook = function () { clearTimeout(timer); evs.forEach(function (n) { el.removeEventListener(n, used); }); unhook = null; };
    }
    function layer() {   // 盖在页面上的一层：封面全屏、「更多」、手机新版的版本列表
      return document.querySelector('#plfs,#lyfs,#paySheet,#nxMore:not([hidden])' + (NAPP ? ',#vlist:not([hidden])' : ''));
    }
    /* 引导先让开；busy() 变成假以后接着下一步。刚点下去的一小会儿那一层可能还没出来，先等 600 毫秒 */
    function rest(at, busy) {
      if (paused) return;
      paused = true;
      if (unhook) unhook();
      var t0 = Date.now(), free = 0;
      root.classList.add('cut-zz'); root.classList.remove('cut-in');
      setTimeout(function () { if (paused) root.style.display = 'none'; }, rm ? 0 : 240);
      (function wait() {
        if (closed || idx !== at) return;
        if (Date.now() - t0 < 600 || busy()) free = 0; else free++;
        if (free < 2) { setTimeout(wait, 150); return; }   // 连着两次都空了才算，免得换层的空当里冒出来
        var i = at + 1;
        while (i < steps.length && !vis(find(steps[i]))) i++;
        if (i >= steps.length) { root.style.display = 'none'; close(); return; }
        paused = false; cur = null; root.style.display = '';
        void root.offsetWidth;
        root.classList.remove('cut-zz'); show(i, true);
      })();
    }
    function pause(el, at) {   // 打字：失去焦点或键盘收起来，都算写完（安卓收键盘不会失去焦点）
      var vv = window.visualViewport, full = vv ? vv.height : 0, up = false;
      rest(at, function () {
        if (layer()) return true;
        if (vv && vv.height < full - 120) up = true;
        if (up && vv.height > full - 60 && document.activeElement === el) el.blur();
        return document.activeElement === el;
      });
    }
    function onKey(e) {
      if (paused) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (LOCK_KEYS[e.key]) e.preventDefault();
    }
    function close() {
      if (closed) return;
      closed = true;
      if (unhook) unhook();
      setLS(LS_DONE, '1');
      clearTimeout(swapT); cancelAnimationFrame(raf);
      removeEventListener('wheel', block, true);
      removeEventListener('touchmove', block, true);
      removeEventListener('keydown', onKey, true);
      root.removeEventListener('click', onClick, true);
      root.style.pointerEvents = 'none';
      root.classList.remove('cut-in');
      root.classList.add('cut-out');
      endT = setTimeout(function () {
        clearTimeout(endT);
        document.documentElement.classList.remove('cut-on');
        root.remove(); style.remove();
        window.cuTourState = 'done';
      }, rm ? 0 : 340);
    }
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
