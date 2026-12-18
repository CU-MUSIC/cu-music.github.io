/* 使用统计（2026-12-18）：记「哪一页 · 页面标题（项目 / 歌名）· 手机还是电脑 · 停留秒数 · 看到多深 · 从哪个网站来 · 城市（Worker 按请求算）· 点了哪个按钮几次 + 按钮上的字」
   不记 IP、设备号、链接里的码；用户 12-18 同意记城市和歌名（按钮文字 / 页面标题）
   用法：<script src="/chefdao/ux.js" data-pg="页面名" defer></script>   数据：stats.cumusic.work/ux → D1 ux_day（每页每天汇总） */
(function () {
  var s = document.currentScript, pg = s && s.dataset.pg; if (!pg || /^(localhost|127\.)/.test(location.hostname) && !s.dataset.test) return;
  var API = (s.dataset.api || 'https://stats.cumusic.work') + '/ux';
  var doc = function () { return (document.title || '').replace(/\s+/g, ' ').trim().slice(0, 40); };
  var dev = matchMedia('(max-width:760px)').matches ? 'm' : 'd', c = {}, nc = 0, sec = 0, last = Date.now(), dp = 0, first = true;
  var ref = ''; try { var r = document.referrer && new URL(document.referrer); if (r && r.host !== location.host) ref = r.host.replace(/^www\./, '').slice(0, 40); } catch (e) {}
  function lab(el) {
    var v = el.getAttribute('data-ux') || el.id || el.getAttribute('aria-label') || (typeof el.className === 'string' && el.className.trim().split(/\s+/)[0]) || el.tagName.toLowerCase();
    if (el.tagName === 'A' && el.host && el.host !== location.host) v = 'link:' + el.host.replace(/^www\./, '');
    else if (el.tagName === 'A' && !el.getAttribute('data-ux') && !el.id) v = 'a:' + (el.pathname.split('/').filter(Boolean)[0] || '/');
    return String(v).replace(/[0-9]{3,}/g, '#').slice(0, 32);
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('button,a,[role=button],input[type=checkbox],input[type=radio],select,summary,label');
    if (!el || nc > 300) return; var k = lab(el); c[k] = (c[k] || 0) + 1; nc++;
    var t = (el.getAttribute('aria-label') || el.innerText || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    if (t && el.type !== 'password') { t = 't:' + k + '｜' + t; c[t] = (c[t] || 0) + 1; }
  }, true);
  function tick() { var n = Date.now(); if (document.visibilityState === 'visible') sec += Math.min(n - last, 6e4) / 1000; last = n; }
  addEventListener('scroll', function () { var h = document.documentElement, t = h.scrollHeight - innerHeight; if (t > 0) dp = Math.max(dp, Math.min(100, Math.round(scrollY / t * 100))); }, { passive: true });
  setInterval(tick, 15000);
  function send() {
    tick(); if (!first && !nc && sec < 1) return;
    var b = { pg: pg, dev: dev, sec: Math.round(sec), c: c, doc: doc() };
    if (first) { b.view = 1; b.ref = ref; b.dp = dp; first = false; }
    sec = 0; c = {}; nc = 0;
    try { fetch(API, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(b) }).catch(function () {}); } catch (e) {}
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') send(); else last = Date.now(); });
  addEventListener('pagehide', send);
})();
