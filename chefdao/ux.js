/* 使用统计（2026-12-18）：记「哪一页 · 页面标题（项目 / 歌名）· 手机还是电脑 · 停留秒数 · 看到多深 · 从哪个网站来 · 城市（Worker 按请求算）· 点了哪个按钮几次 + 按钮上的字」
   不记 IP、设备号、链接里的码；用户 12-18 同意记城市和歌名（按钮文字 / 页面标题）
   用法：<script src="/chefdao/ux.js" data-pg="页面名" defer></script>   数据：stats.cumusic.work/ux → D1 ux_day（每页每天汇总） */
(function () {
  var s = document.currentScript, pg = s && s.dataset.pg; if (!pg || /^(localhost|127\.)/.test(location.hostname) && !s.dataset.test) return;
  // 自己的设备（登录过 Insights / 标过「这是我」/ 正在看客户视角）整页不计入；只有专辑页单独记成 epme（12-31，他要按自己的实际点击排版面），不混进客户数据
  var mine = false;
  try { if (sessionStorage.getItem('review:cv') === '1') return;
    if (localStorage.getItem('insights:key') || localStorage.getItem('review:me') === '1') { if (pg !== 'ep') return; pg = 'epme'; mine = true; } } catch (e) {}
  var API = (s.dataset.api || 'https://stats.cumusic.work') + '/ux';
  var doc = function () { return (document.title || '').replace(/\s+/g, ' ').trim().slice(0, 40); };
  var dev = matchMedia('(max-width:760px)').matches ? 'm' : 'd', c = {}, nc = 0, sec = 0, last = Date.now(), mx = 0, seen = 0, first = true;
  var ref = ''; try { var r = document.referrer && new URL(document.referrer); if (r && r.host !== location.host) ref = r.host.replace(/^www\./, '').slice(0, 40); } catch (e) {}
  // 名字里带人名、数量、状态、时间的按钮：给固定名字。值是函数时现取不会变的那部分
  var own = function (el, q) { var x = q ? el.querySelector(q) : el, n = x && x.firstChild; return n && (n.nodeValue || n.textContent) || ''; };
  var NM = [
    ['#meName', '我的名字'], ['a.tr', function (el) { return '曲目 ' + own(el, '.t'); }], ['.flowl', '合作流程'], ['#epI', '正在播的歌'], ['.cr a', '每日版本里的歌'], ['#dlAll', '全部下载'], ['#urge', '催一下'],
    ['[data-fhot]', '高能'], ['[data-favf]', '只看收藏'], ['.chip[data-v]', function (el) { return el.dataset.v; }], ['.chip[data-more]', '更多'], ['.tier', function (el) { return own(el, 'b'); }],
    ['#notice', '反馈通知'], ['.chip.ok', '反馈已发布'], ['.tl button', '反馈时间点'], ['.cp .pb', '播放'],
    ['#bvOpts button', function (el) { return '和声 ' + el.dataset.v; }], ['.role', '轨道角色'], ['.ct', '切点'], ['#bpmChip', 'BPM'], ['#me', '我的名字'],
    ['.say', '说一句'], ['.pk', '改选主打'], ['#more', '再听剩下的'], ['.tchip', '留言时间点']
  ];
  var N1 = new WeakMap();   // 同一个按钮这次打开里只用第一次的名字：播放 → 暂停、复制 → 已复制 不拆成两条
  function nameOf(el) {
    if (N1.has(el)) return N1.get(el);
    var v = el.getAttribute('data-ux'), i, m;
    for (i = 0; v == null && i < NM.length; i++) if (el.matches(NM[i][0])) { m = NM[i][1]; v = typeof m === 'function' ? m(el) : m; }
    if (v == null) v = el.tagName === 'SELECT' ? el.getAttribute('aria-label') || '下拉选择' : (el.getAttribute('aria-label') || el.innerText || (/^(button|submit)$/.test(el.type) ? el.value : '') || '').replace(/\d+([.,:]\d+)*/g, '#');
    v = String(v).replace(/\s+/g, ' ').trim().slice(0, 30); N1.set(el, v); return v;
  }
  function lab(el) {
    var v = el.getAttribute('data-ux') || el.id || el.getAttribute('aria-label') || (typeof el.className === 'string' && el.className.trim().split(/\s+/)[0]) || el.tagName.toLowerCase();
    if (el.tagName === 'A' && el.host && el.host !== location.host) v = 'link:' + el.host.replace(/^www\./, '');
    else if (el.tagName === 'A' && !el.getAttribute('data-ux') && !el.id) v = 'a:' + (el.pathname.split('/').filter(Boolean)[0] || '/');
    return String(v).replace(/[0-9]{3,}/g, '#').slice(0, 32);
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('button,a,[role=button],input[type=checkbox],input[type=radio],select,summary,label');
    if (!el || nc > 300 || el.protocol === 'blob:') return;
    if (mine) {   // 自己的专辑页：只记一个固定名字（分页名 / 曲目 / 按钮字），后台只收中英文、数字、空格和 : . # -
      var m = el.closest('.epseg') ? '分页 ' + nameOf(el) : el.matches('a.tr') ? '点曲目' : nameOf(el);
      m = m.replace(/[^\u4e00-\u9fa5A-Za-z0-9 _:.#-]/g, '').trim().slice(0, 30) || lab(el); c[m] = (c[m] || 0) + 1; nc++; return; }
    var k = lab(el); c[k] = (c[k] || 0) + 1; nc++;
    var t = nameOf(el);
    if (t) { t = 't:' + k + '｜' + t; c[t] = (c[t] || 0) + 1; }
  }, true);
  // 有些控件拿不到点击（分页栏按住可以左右拖），由页面自己报一个固定名字
  document.addEventListener('cu-ux', function (e) { var k = String(e.detail || '').slice(0, 30); if (k && nc <= 300) { c[k] = (c[k] || 0) + 1; nc++; } });
  function tick() { var n = Date.now(); if (document.visibilityState === 'visible') sec += Math.min(n - last, 6e4) / 1000; last = n; }
  // 看到多深：记看到过的最底下那一行，离开时除以当时的页面高度；一屏装得下的页面就是看完了
  var low = function () { mx = Math.max(mx, scrollY + innerHeight); };
  addEventListener('scroll', low, { passive: true });
  var GATE = 'body.intro,#gate,#pw-screen,#join,#pw,#pin,#apf,.ask,.gate,input[type=password]';   // 还停在密码 / 填名字 / 申请页，没看到内容
  function shown(el) { if (!el.getClientRects().length) return false; for (; el && el.nodeType === 1; el = el.parentElement) { var g = getComputedStyle(el); if (g.visibility === 'hidden' || +g.opacity < .05) return false; } return true; }
  function depth() {   // 返回这次新看到的档位：25 / 50 / 75 / 100；hook 是一屏一屏换的，没有深度
    if (pg === 'hook' || document.readyState !== 'complete' || [].some.call(document.querySelectorAll(GATE), shown)) return [];
    low(); var p = mx / Math.max(1, document.documentElement.scrollHeight) * 100, out = []; if (p >= 98) p = 100;
    for (var q = 25; q <= 100; q += 25) if (p >= q && seen < q) { out.push(q); seen = q; }
    return out;
  }
  setInterval(tick, 15000);
  function send() {
    tick(); var see = depth(); if (!first && !nc && sec < 1 && !see.length) return;
    var b = { pg: pg, dev: dev, sec: Math.round(sec), c: c, doc: doc() };
    if (first) { b.view = 1; b.ref = ref; first = false; }
    if (see.length) b.see = see;
    sec = 0; c = {}; nc = 0;
    try { fetch(API, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(b) }).catch(function () {}); } catch (e) {}
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') send(); else last = Date.now(); });
  addEventListener('pagehide', send);
})();
