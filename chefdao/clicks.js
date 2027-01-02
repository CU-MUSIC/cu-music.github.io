/* 主页、价格页的点击记录（2027-01-02，他要「价格页主页全部记录，方便优化」）
   记：点了哪个按钮 / 链接 / 输入框、几次；价格页另记「确认下单」有没有露出来过（go:see-order）。不记输入的内容、名字、微信号、优惠码、选的日期。
   不自己发请求：跟着两页原来的 /p 统计里的 dw 一起交。后台一次打开最多收 30 项，键名只收小写字母、数字、: _ -，最长 20 左右，
   所以停留排前面、问号排第二，装不下的点击只记一个 go:more。统一用 go: 开头，Insights 的「停在哪」不会把它们当成停留。 */
(function () {
  var c = {}, MAX = 30;
  function s(x) { return String(x || '').replace(/([a-z])([A-Z])/g, '$1$2').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function add(k) { k = ('go:' + k).slice(0, 20).replace(/-+$/, ''); c[k] = (c[k] || 0) + 1; }
  function name(t) {
    if (!t || !t.closest) return '';
    var alb = t.closest('.album-row,.album-compact'); if (alb) return 'album';   // 哪张专辑主页自己另记了
    if (t.closest('.qb-help')) return 'q-member';
    var el = t.closest('[data-ck],[onclick],button,a,summary,select,input,textarea,label,[role=button]');
    if (!el) return 'miss';   // 点在不能点的地方
    if (el.dataset.ck) return s(el.dataset.ck);
    if (el.tagName === 'LABEL') return '';   // 浏览器会再补一次输入框的点击，只记那次
    var on = el.getAttribute('onclick') || '', m = /([A-Za-z]\w*)\(([^)]*)\)/.exec(on);
    if (m && m[1] !== 'stopPropagation') {
      var fn = s(m[1].replace(/^(qb|v)(?=[A-Z])/, '')), a = m[2].split(',').map(function (x) { return x.trim().replace(/^['"]|['"]$/g, ''); })
        .filter(function (x) { return /^(-?\d{1,2}(\.5)?|[A-Za-z][A-Za-z-]{0,14})$/.test(x) && !/^(this|event)$/.test(x); });
      if (fn === 'togglehelp') return 'q-' + s(a[0]);
      if (/^(copy|svcopy|svcopylink)$/.test(fn)) a = [];
      if (a.length > 1 && a.every(function (x) { return /^-?\d/.test(x); })) a = a.slice(-1);   // 第几位主唱不分开记，只记选了哪档
      a = a.map(function (x) { return /^-/.test(x) ? 'minus' : s(x); });
      return [fn].concat(a).join('-').replace('secjump-svc-', 'sec-').replace('secjump', 'sec').replace('togglefaq', 'faq');
    }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return 'in-' + (s(el.id) || s(el.type) || 'field');
    if (el.id) return s(el.id.replace(/\d{2,}/g, ''));
    if (el.tagName === 'A') return el.host && el.host !== location.host ? 'link-' + s(el.host.replace(/^www\./, '').split('.')[0]) : 'to-' + (s((el.pathname.split('/').filter(Boolean).pop() || '') + (el.hash || '')) || 'home');
    var sec = el.closest('[id^=svc-],#faq-container'), cl = s((typeof el.className === 'string' ? el.className : '').trim().split(/\s+/)[0]);
    if (el.tagName === 'SUMMARY') return 'more-' + s((el.parentNode.className || '').trim().split(/\s+/)[0].replace(/^qb-/, ''));
    if (sec && /^(cat|sf-h|cat-buy)$/.test(cl)) return 'sec-' + (cl === 'cat-buy' ? 'buy-' : cl === 'sf-h' ? 'd-' : '') + s(sec.id.replace(/^svc-|-container$/g, ''));
    if (cl === 'ab-btn') return 'wechat';
    return cl || s(el.tagName);
  }
  document.addEventListener('click', function (e) { try { if (e.isTrusted === false && !window.__ckTest && e.target.tagName !== 'INPUT') return; var k = name(e.target); if (k) add(k); } catch (x) {} }, true);
  setInterval(function () {
    if (c['go:see-order'] || document.visibilityState !== 'visible') return;
    if (!document.getElementById('qbo') && [].some.call(document.querySelectorAll('[onclick^="qbOrderOpen"]'), function (b) {
      var r = b.getBoundingClientRect(); return r.height && r.top < innerHeight - 20 && r.bottom > 0; })) c['go:see-order'] = 1;
  }, 1000);
  // 停留 + 点击合成一份交出去；超过 30 项时先丢次数少的点击
  window.cdClicks = function (dw) {
    var o = {}, k, n = 0, ks; for (k in dw) { o[k] = dw[k]; n++; }
    ks = Object.keys(c).filter(function (x) { return !(x in o); }).sort(function (a, b) { var p = function (x) { return /^go:(q-|see-order|orderopen)/.test(x) ? 1 : 0; }; return p(b) - p(a) || c[b] - c[a]; });
    var room = MAX - n; if (ks.length > room) { ks = ks.slice(0, Math.max(0, room - 1)); if (room > 0) o['go:more'] = 1; }
    ks.forEach(function (x) { o[x] = c[x]; }); return o;
  };
  window.cdClickName = name;
})();
