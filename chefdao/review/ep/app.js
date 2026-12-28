// 客户项目页：引导把项目页添加到主屏幕、开启新版本通知；曲目有新版本时标红点
// 只给客户（存了看板钥匙的设备不出现）。网页推送在国内只有 iPhone / iPad（iOS 16.4 以上）收得到，安卓和电脑不出引导，只显示红点
// ep/index.html 在客户输对密码、曲目列表画好之后调 window.cuEpApp({ api, slug, title, cover, tracks })
(() => {
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const ua = navigator.userAgent;
const SA = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const IOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), IPAD = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const INAPP = /MicroMessenger|\bQQ\/|Weibo|DingTalk|Lark|Feishu|Instagram|FBAN|FBAV|Line\//i.test(ua);
const SAFARI = IOS && !INAPP && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|GSA\//.test(ua);
const iosVer = (() => { const m = /OS (\d+)[_.](\d+)/.exec(ua); return m ? +m[1] + +m[2] / 100 : 0; })();
const CAN = IOS && iosVer >= 16.4;   // 能收网页推送的设备
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const VAPID = 'BO3vEYEyLagnI1Ts843KbJhNsQKh-cRRAze32JEsaqwWFlqnfgDMoi2l6OyJGgG1bjbCyJfzPNGRCDn4XtSbEgc';
const OWNER = !!ls.get('insights:key');

const css = `
.tr .nwd{display:inline-block;width:8px;height:8px;margin-right:7px;border-radius:50%;background:#ff453a;vertical-align:2px;box-shadow:0 0 0 3px rgba(255,69,58,.18)}
.cua{display:flex;align-items:center;gap:12px;width:100%;margin-top:22px;padding:14px 16px;border-radius:16px;background:var(--fill,rgba(236,234,230,.05));text-align:left;font-size:16px;line-height:1.5;color:var(--text,#e8e6e2);animation:cuin .4s cubic-bezier(.22,.8,.25,1) both}
.cua svg{flex:none;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.cua div{flex:1;min-width:0}.cua small{display:block;font-size:13.5px;color:var(--text-3,#74726f)}
.cua button{flex:none;padding:7px 16px;border:0;border-radius:99px;background:#ebe9e5;color:#121213;font:600 15px var(--font,-apple-system,sans-serif)}
.cua.done{opacity:.9}.cua.out{animation:cuout .3s ease-in both}
@keyframes cuin{from{opacity:0;transform:translateY(8px)}}@keyframes cuout{to{opacity:0;transform:translateY(6px)}}
.cum{position:fixed;inset:0;z-index:3000;background:rgba(0,0,0,.55);opacity:0;transition:opacity .28s}.cum.on{opacity:1}
.cus{position:fixed;left:50%;bottom:0;z-index:3001;width:min(520px,100%);max-height:calc(100vh - 24px);overflow:auto;box-sizing:border-box;padding:20px 18px calc(18px + env(safe-area-inset-bottom));border-radius:22px 22px 0 0;
  background:#1a1a1c;color:#e8e6e2;font:16px/1.7 -apple-system,"PingFang SC",sans-serif;text-align:left;box-shadow:0 -12px 40px rgba(0,0,0,.5);transform:translate(-50%,104%);transition:transform .42s cubic-bezier(.22,.8,.25,1)}
.cus.on{transform:translate(-50%,0)}.cus.ar{bottom:calc(58px + env(safe-area-inset-bottom));width:min(520px,calc(100% - 16px));border-radius:22px;max-height:calc(100vh - 90px)}
.cus .x{position:absolute;right:14px;top:14px;width:32px;height:32px;border:0;border-radius:50%;background:rgba(236,234,230,.085);color:#a3a19d;font-size:18px;line-height:32px;padding:0}
.cus h3{margin:0 40px 2px 0;font-size:20px;font-weight:650}.cus .sub{margin:0 0 14px;color:#a3a19d;font-size:15px;line-height:1.55}
.cus ol{list-style:none;margin:0 0 14px;padding:0;display:flex;flex-direction:column;gap:8px}
.cus li{display:flex;gap:12px;align-items:flex-start;padding:10px 12px;border-radius:14px;background:rgba(236,234,230,.05)}
.cus li b.n{flex:none;width:26px;height:26px;border-radius:50%;background:#e8e6e2;color:#121213;font-size:14px;line-height:26px;text-align:center}
.cus li div{flex:1;min-width:0}.cus li small{display:block;color:#8a8884;font-size:13.5px;line-height:1.5;margin-top:1px}.cus em{font-style:normal;font-weight:600;color:#fff}
.cus .ico{display:inline-grid;place-items:center;width:26px;height:22px;margin:0 3px;vertical-align:-5px;border-radius:6px;background:rgba(236,234,230,.12)}
.cus .ico svg,.cuw svg{width:16px;height:16px;fill:none;stroke:#e8e6e2;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.cus .bt{display:flex;gap:10px}.cus .bt button{flex:1;min-height:46px;border:0;border-radius:14px;font:600 16px -apple-system,"PingFang SC",sans-serif;background:rgba(236,234,230,.085);color:#e8e6e2}.cus .bt button.p{background:#ebe9e5;color:#121213}
.cuar{position:fixed;z-index:3002;width:44px;height:44px;pointer-events:none;color:#fff;filter:drop-shadow(0 4px 12px rgba(0,0,0,.6));opacity:0;transition:opacity .3s}.cuar.on{opacity:1}
.cuar svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.cuar.dn{left:50%;bottom:calc(6px + env(safe-area-inset-bottom));margin-left:-22px;animation:cubd 1.1s ease-in-out infinite}.cuar.ur{right:14px;top:8px;animation:cubu 1.1s ease-in-out infinite}
@keyframes cubd{50%{transform:translateY(8px)}}@keyframes cubu{50%{transform:translate(4px,-6px)}}
.cuw{position:fixed;inset:0;z-index:3003;background:rgba(0,0,0,.88);color:#e8e6e2;font:16px/1.7 -apple-system,"PingFang SC",sans-serif;padding:64px 16px 0;box-sizing:border-box;text-align:left;opacity:0;transition:opacity .3s}
.cuw .wb{max-width:400px;margin:0 0 0 auto;padding:18px 16px 16px;border-radius:20px;background:#1a1a1c;transform:translateY(-8px);transition:transform .4s cubic-bezier(.22,.8,.25,1)}.cuw.on .wb{transform:none}
.cuw h3{margin:0 0 12px;font-size:19px;font-weight:650}.cuw ol{list-style:none;margin:0 0 14px;padding:0;display:flex;flex-direction:column;gap:8px}.cuw li{display:flex;gap:12px;align-items:flex-start;padding:10px 12px;border-radius:14px;background:rgba(236,234,230,.05)}
.cuw li b.n{flex:none;width:26px;height:26px;border-radius:50%;background:#e8e6e2;color:#121213;font-size:14px;line-height:26px;text-align:center}.cuw li div{flex:1;min-width:0}.cuw li small{display:block;color:#8a8884;font-size:13.5px;line-height:1.5;margin-top:1px}.cuw em{font-style:normal;font-weight:600;color:#fff}.cuw.on{opacity:1}

.cub{display:flex;align-items:center;gap:10px;max-width:520px;margin:-28px auto 24px;padding:11px 12px 11px 14px;border-radius:14px;background:#ebe9e5;color:#121213;font:15px/1.5 -apple-system,"PingFang SC",sans-serif;text-align:left;animation:cuin .45s cubic-bezier(.22,.8,.25,1) both}
.cub span{flex:1;min-width:0}.cub b{font-weight:650}.cub button{flex:none;border:0;padding:6px 12px;border-radius:99px;background:#121213;color:#ebe9e5;font:600 14px -apple-system,sans-serif}.cub .bx{background:none;color:#121213;padding:4px 6px;font-size:18px;opacity:.5}
.cub.out{animation:cuout .3s ease-in both}.cuw .sub{margin:-8px 0 14px;color:#a3a19d;font-size:15px;line-height:1.55}.cuw .lt{display:block;width:100%;min-height:44px;margin:4px 0 -8px;border:0;background:none;color:#a3a19d;font:15px -apple-system,"PingFang SC",sans-serif}.cuw b{color:#fff}.cuw .bt{display:flex;gap:10px}.cuw .bt button{flex:1;min-height:46px;border:0;padding:0 18px;border-radius:14px;font:600 16px -apple-system,sans-serif;background:rgba(236,234,230,.085);color:#e8e6e2}.cuw .bt button.p{background:#ebe9e5;color:#121213}
@media (prefers-reduced-motion: reduce){.cus,.cum,.cuw{transition:opacity .2s}.cuar,.cua{animation:none!important}}
`;
const SVG = { bell: '<svg viewBox="0 0 24 24"><path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5h-14z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/></svg>', more: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>', down: '<svg viewBox="0 0 24 24"><path d="M12 4v15M6 13l6 6 6-6"/></svg>', ur: '<svg viewBox="0 0 24 24"><path d="M6 18 18 6M9 6h9v9"/></svg>' };
const ico = k => '<span class="ico">' + SVG[k] + '</span>';
let P = null, API = '', layer = [];

function close() { layer.forEach(el => { el.classList.remove('on'); setTimeout(() => el.remove(), 450); }); layer = []; }
function show(els) { close(); els.forEach(el => document.body.appendChild(el)); layer = els; requestAnimationFrame(() => requestAnimationFrame(() => els.forEach(el => el.classList.add('on')))); }
const copy = async (t, b, ok) => { try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (x) {} a.remove(); } if (b) { const o = b.textContent; b.textContent = ok; setTimeout(() => { b.textContent = o; }, 1800); } };
const link = () => location.origin + location.pathname + '#' + P.slug;
// 桌面图标名：只放项目名。去掉括号、「 - 」「｜」后面的补充；还超长就按显示宽度截到约 6 个汉字 / 12 个字母
const deskName = t => { const full = String(t || '').trim(), head = full.split(/\s*[(（\[【《｜|]|\s+[-–—·\/]\s+/)[0].trim() || full;
  let w = 0, out = ''; for (const ch of head) { w += ch.charCodeAt(0) > 0x2e7f ? 2 : 1; if (w > 12) break; out += ch; }
  if (out.length < head.length && /\w/.test(head[out.length]) && /\w$/.test(out) && out.includes(' ')) out = out.slice(0, out.lastIndexOf(' '));   // 英文不从单词中间截开
  return out.trim() || 'CU MUSIC'; };

// 自动弹出步骤：第一次打开不弹；之后有新版本、离上次弹满 20 小时才弹。Safari、微信和桌面图标不共用存储，认不出已经开过，所以给「已经开了」：点了这里就不再出现
const kA = () => 'review:cua:' + P.slug, has = () => { ls.set(kA() + ':has', '1'); document.querySelectorAll('.cub,#cua').forEach(x => gone(x)); };
function auto(k, open) {
  const last = +ls.get(k) || 0, upd = Math.max(0, ...P.tracks.map(t => +t.updTs || 0));
  if (!last) { ls.set(k, String(Date.now())); return; }   // 第一次来不自动弹（客户还在填 ID、还没听歌），只留小卡片
  if (!(upd > last && Date.now() - last > 72e6)) return;
  setTimeout(() => afterTour(() => { if (layer.length || document.visibilityState !== 'visible') return; ls.set(k, String(Date.now())); open(); }), 1800);
}
// 首次引导（tour.js）和填艺名没结束前不弹；引导走完或跳过后隔一下再弹。8 秒还没见到 tour.js 的状态就当它没加载成功
function afterTour(fn) {
  const t0 = Date.now(); let held = false;
  (function wait() {
    if (window.cuTourLeft) return;
    const st = window.cuTourState;
    if (document.getElementById('nmov') || st === 'wait' || st === 'on' || (!st && Date.now() - t0 < 8000)) { held = true; return setTimeout(wait, 300); }
    if (held) { held = false; return setTimeout(wait, 800); }
    fn();
  })();
}
function wechat() {   // 微信等 App 里：加不了主屏幕，指向右上角「···」
  const w = document.createElement('div'); w.className = 'cuw';
  w.innerHTML = '<div class="cuar on ur" style="position:absolute">' + SVG.ur + '</div><div class="wb"><h3>开启新版本通知</h3><p class="sub">《' + esc(P.title) + '》出了新版本，手机直接弹通知，不用等微信消息</p><ol>'
    + '<li><b class="n">1</b><div>点右上角 <em>···</em></div></li>'
    + '<li><b class="n">2</b><div>选「<em>在 Safari 中打开</em>」<small>有的微信版本写「在默认浏览器打开」</small></div></li>'
    + '<li><b class="n">3</b><div>在 Safari 里按提示「<em>添加到主屏幕</em>」<small>微信里收不到通知，要从桌面图标打开</small></div></li></ol>'
    + '<div class="bt"><button class="p" data-a="link">复制链接</button><button data-a="has">已经开了</button></div><button class="lt" data-a="x">以后再说</button></div>';
  w.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'link') copy(link(), a, '已复制，去 Safari 粘贴'); else { if (a.dataset.a === 'has') has(); close(); } };
  show([w]);
}
function sheet() {   // Safari：添加到主屏幕的三步
  const m = document.createElement('div'); m.className = 'cum'; m.onclick = close;
  const s = document.createElement('div'); s.className = 'cus' + (IPAD ? '' : ' ar'); s.setAttribute('role', 'dialog');
  s.innerHTML = '<button class="x" data-a="x" aria-label="关闭">×</button><h3>开启新版本通知</h3><p class="sub">《' + esc(P.title) + '》出了新版本，手机直接弹通知，不用等微信消息</p><ol>'
    + '<li><b class="n">1</b><div>点' + (IPAD ? '右上角' : '底部') + '的分享按钮 ' + ico('share') + '<small>iOS 26：先点右下角 ' + ico('more') + ' 再点「分享」</small></div></li>'
    + '<li><b class="n">2</b><div>往下滑，点「<em>添加到主屏幕</em>」' + ico('plus') + '<small>「作为网页 App 打开」保持开启</small></div></li>'
    + '<li><b class="n">3</b><div>点「添加」，回到桌面点这个图标打开<small>需要再输入一次项目密码，然后点「开启通知」</small></div></li></ol>'
    + '<div class="bt"><button class="p" data-a="x">知道了</button><button data-a="has">已经开了</button></div>';
  s.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'has') has(); close(); };
  const els = [m, s]; if (!IPAD) { const a = document.createElement('div'); a.className = 'cuar dn'; a.innerHTML = SVG.down; els.push(a); }
  show(els);
}
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function subNow() {   // 主屏幕图标里：要通知权限并订阅这个项目
  const reg = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
  if (await Notification.requestPermission() !== 'granted') return 'denied';
  const u8 = Uint8Array.from(atob(VAPID.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8 });
  const r = await fetch(API + '/cpush', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint, project: P.slug, sid: ls.get('cp:dev') || '', lid: ls.get('review:lid') || '' }) });
  return r.ok ? true : 'fail';
}
async function subbed() { try { if (Notification.permission !== 'granted') return false; const reg = await navigator.serviceWorker.getRegistration('sw.js'); const s = reg && await reg.pushManager.getSubscription();
  if (s) fetch(API + '/cpush', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: s.endpoint, project: P.slug, lid: ls.get('review:lid') || '' }) }).catch(() => {});   // 每次打开都报一下：订过别的项目的设备也记上这个
  return !!s; } catch (e) { return false; } }

function card(txt, sub, btn, act) {
  const host = document.getElementById('list'); if (!host) return;
  let c = document.getElementById('cua'); if (!c) { c = document.createElement('div'); c.id = 'cua'; c.className = 'cua'; host.appendChild(c); }
  c.innerHTML = SVG.bell + '<div>' + txt + (sub ? '<small>' + sub + '</small>' : '') + '</div>' + (btn ? '<button type="button">' + btn + '</button>' : '');
  const b = c.querySelector('button'); if (b) b.onclick = act;
  return c;
}
function gone(c, ms) { if (!c) return; setTimeout(() => { if (reduce) return c.remove(); c.classList.add('out'); setTimeout(() => c.remove(), 320); }, ms || 0); }

// 曲目红点：这台设备上次看过之后有新版本的歌。第一次打开只记下当前状态，不标
function dots() {
  P.tracks.forEach(t => {
    if (!t.updTs || t.locked) return; const k = 'review:sv:' + t.slug, seen = +ls.get(k);
    if (!seen) { ls.set(k, String(t.updTs)); return; }
    if (t.updTs <= seen) return;
    const a = [...document.querySelectorAll('#list a.tr')].find(x => x.getAttribute('href') === t.url), tt = a && a.querySelector('.t'); if (!tt || tt.querySelector('.nwd')) return;
    tt.insertAdjacentHTML('afterbegin', '<span class="nwd" aria-label="新版本"></span>');
    a.addEventListener('click', () => ls.set(k, String(t.updTs)));
  });
  const n = document.querySelectorAll('#list .nwd').length;
  try { if (n && navigator.setAppBadge) navigator.setAppBadge(n); else if (navigator.clearAppBadge) navigator.clearAppBadge(); } catch (e) {}
}
window.cuEpSeen = slug => { const t = P && P.tracks.find(x => x.slug === slug); if (!t) return; ls.set('review:sv:' + slug, String(t.updTs || Date.now())); const a = [...document.querySelectorAll('#list a.tr')].find(x => x.getAttribute('href') === t.url), d = a && a.querySelector('.nwd'); if (d) d.remove(); };

window.cuEpApp = async o => {
  P = o; API = o.api; if (OWNER) return;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  // 加到主屏幕时用：每个项目自己的 manifest（打开就是这个项目）、名字和图标用项目名、封面
  const add = (tag, at) => { const el = document.createElement(tag); Object.entries(at).forEach(([k, v]) => el.setAttribute(k, v)); document.head.appendChild(el); };
  add('link', { rel: 'manifest', href: API + '/cpush/mf?p=' + P.slug + '&n=' + encodeURIComponent(deskName(P.title)), crossorigin: 'anonymous' });
  add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }); add('meta', { name: 'mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'apple-mobile-web-app-title', content: deskName(P.title) });
  add('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' });
  if (P.cover) { document.querySelectorAll('link[rel=apple-touch-icon]').forEach(x => x.remove()); add('link', { rel: 'apple-touch-icon', href: API + P.cover }); }
  dots();
  if (SA && ls.get('review:me') !== '1' && !(window.Notification && Notification.permission === 'granted')) {   // 从桌面图标打开、还没开通知：记一次（随机编号，只用来数台数）
    let id = ls.get('cp:dev'); if (!id) { id = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join(''); ls.set('cp:dev', id); }
    fetch(API + '/cpush/ev', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k: 'sa', e: id, project: P.slug, lid: ls.get('review:lid') || '' }) }).catch(() => {});
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'refresh') location.reload(); });
  if (!CAN) return;   // 安卓（国内收不到网页推送）、电脑、iOS 16.4 以下：只有红点
  const sk = 'review:cua:' + P.slug;
  if (SA) {   // 已经从主屏幕图标打开
    if (!('PushManager' in window)) return;
    if (await subbed()) return;
    if (Notification.permission === 'denied') { card('通知已关闭', '到 iPhone「设置 → 通知」里找到这个 App，打开「允许通知」'); return; }
    const c = card('开启新版本通知', '新版本更新时推送到手机', '开启', async () => {
      const b = c.querySelector('button'); b.textContent = '…'; b.disabled = true;
      let r; try { r = await subNow(); } catch (e) { r = 'fail'; }
      if (r === true) { card('新版本通知已开启'); c.classList.add('done'); gone(c, 2200); }
      else { b.disabled = false; b.textContent = '开启'; c.querySelector('small').textContent = r === 'denied' ? '通知没有允许：到 iPhone「设置 → 通知」里打开' : '没有开启成功，稍后再试'; }
    });
    return;
  }
  if (ls.get(sk + ':has')) return;
  if (INAPP && IOS) {   // 微信里：页面顶部一条提示 + 第一次打开这个项目自动弹出步骤
    const wk = sk + ':wx'; if (+ls.get(wk) > Date.now()) return;
    const b = document.createElement('div'); b.className = 'cub';
    b.innerHTML = '<span><b>在 Safari 打开并保存到桌面</b><br>新版本更新时手机会收到通知</span><button type="button" data-a="go">怎么做</button><button type="button" class="bx" data-a="x" aria-label="关闭">×</button>';
    b.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'go') wechat(); else { ls.set(wk, String(Date.now() + 864e5)); b.classList.add('out'); setTimeout(() => b.remove(), 320); } };
    document.body.insertBefore(b, document.body.firstChild);
    auto(wk + ':auto', wechat);
    return;
  }
  if (+ls.get(sk) > Date.now()) return;   // 点过 ×：一周内不再出现
  const c = card('新版本通知', '添加到主屏幕后，新版本更新时推送到手机', SAFARI ? '设置' : '怎么做', () => SAFARI ? sheet() : wechat());
  const x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', '不再显示'); x.style.cssText = 'background:none;color:var(--text-3,#74726f);padding:4px 6px;font-size:18px;margin-left:-6px';
  x.onclick = () => { ls.set(sk, String(Date.now() + 7 * 864e5)); gone(c); }; c.appendChild(x);
  if (SAFARI) auto(sk + ':auto', sheet);
};
})();
