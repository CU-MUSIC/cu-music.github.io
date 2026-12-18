// Insights 安装引导 + 新版本提示
// ① 在浏览器里打开时：按所在环境（微信 / iPhone Safari / iPhone 其他浏览器 / 安卓 / 电脑）给出「添加到主屏幕」的步骤，装好后引导开启通知
// ② 新版本：服务端每天首尔 9:00 / 12:00 读 version.json，v 变了就推一条通知 + 主屏幕图标红点；页面打开时版本号旁亮红点，顶部出「新版本」卡片
(() => {
const API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : 'https://stats.cumusic.work';
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const ua = navigator.userAgent;
const STANDALONE = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const IOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const IPAD = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const WECHAT = /MicroMessenger/i.test(ua), INAPP = WECHAT || /\bQQ\/|Weibo|DingTalk|Lark|Feishu|Instagram|FBAN|FBAV|Line\//i.test(ua);
const IOS_SAFARI = IOS && !INAPP && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|GSA\//.test(ua);
const ANDROID = /Android/.test(ua);
const MAC_SAFARI = !IOS && /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua);
const iosVer = (() => { const m = /OS (\d+)[_.](\d+)/.exec(ua); return m ? +m[1] + +m[2] / 100 : 99; })();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let bip = null;   // 安卓 / 电脑 Chrome 的「安装」事件，留着给按钮直接调
addEventListener('beforeinstallprompt', e => { e.preventDefault(); bip = e; if (!STANDALONE && !shown && !snoozed()) setTimeout(openGuide, 600); });
addEventListener('appinstalled', () => { bip = null; closeGuide(); });

const css = `
.igm{position:fixed;inset:0;z-index:2000;background:rgba(0,0,0,.55);opacity:0;transition:opacity .28s ease}.igm.on{opacity:1}
.igs{position:fixed;left:50%;bottom:0;z-index:2001;width:min(520px,100%);max-height:calc(100vh - 24px);overflow:auto;box-sizing:border-box;padding:20px 18px calc(18px + env(safe-area-inset-bottom));
  border-radius:22px 22px 0 0;background:#1a1a1c;color:#e8e6e2;font:16px/1.7 -apple-system,"PingFang SC","SF Pro Text",sans-serif;box-shadow:0 -12px 40px rgba(0,0,0,.5);
  transform:translate(-50%,104%);transition:transform .42s cubic-bezier(.22,.8,.25,1)}.igs.on{transform:translate(-50%,0)}
.igs.ar{bottom:calc(58px + env(safe-area-inset-bottom));width:min(520px,calc(100% - 16px));border-radius:22px;padding-bottom:18px;max-height:calc(100vh - 90px)}
@media (min-width:760px){.igs{bottom:auto;top:50%;border-radius:22px;transform:translate(-50%,-44%);opacity:0;transition:transform .35s cubic-bezier(.22,.8,.25,1),opacity .25s ease}.igs.on{transform:translate(-50%,-50%);opacity:1}}
.igs .igx{position:absolute;right:14px;top:14px;width:32px;height:32px;border-radius:50%;background:rgba(236,234,230,.085);color:#a3a19d;font-size:18px;line-height:32px;text-align:center;padding:0}
.igs h3{margin:0 40px 2px 0;font-size:20px;font-weight:650;letter-spacing:.01em}.igs .igsub{margin:0 0 14px;color:#a3a19d;font-size:15px;line-height:1.55}
.igpr{display:flex;gap:6px;margin:0 0 14px}.igpr i{flex:1;height:4px;border-radius:2px;background:rgba(236,234,230,.12);font-style:normal}.igpr i.d{background:#e8e6e2}.igpr i.c{background:linear-gradient(90deg,#e8e6e2 50%,rgba(236,234,230,.12) 50%);background-size:200% 100%;animation:igpr 1.6s ease-in-out infinite alternate}
@keyframes igpr{from{background-position:100% 0}to{background-position:0 0}}
.igl{list-style:none;margin:0 0 14px;padding:0;display:flex;flex-direction:column;gap:8px}
.igl li{display:flex;gap:12px;align-items:flex-start;padding:10px 12px;border-radius:14px;background:rgba(236,234,230,.05)}
.igl li b.n{flex:none;width:26px;height:26px;border-radius:50%;background:#e8e6e2;color:#121213;font-size:14px;line-height:26px;text-align:center}
.igl li div{flex:1;min-width:0}.igl li small{display:block;color:#8a8884;font-size:13.5px;line-height:1.5;margin-top:1px}
.igl li.kn{display:block;background:none;padding:2px 4px;font-size:14px;color:#a3a19d;line-height:1.55}
.igl .ico{display:inline-grid;place-items:center;width:26px;height:22px;margin:0 3px;vertical-align:-5px;border-radius:6px;background:rgba(236,234,230,.12)}.igl .ico svg{width:16px;height:16px;fill:none;stroke:#e8e6e2;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.igl em{font-style:normal;font-weight:600;color:#fff}
.igb{display:flex;gap:10px;flex-wrap:wrap}.igb button{flex:1 1 auto;min-height:46px;padding:0 18px;border-radius:14px;font-size:16px;font-weight:600;background:rgba(236,234,230,.085);color:#e8e6e2}
.igb button.p{background:#ebe9e5;color:#121213}.igb button:active{transform:scale(.97)}
.igok{margin-top:10px;font-size:13.5px;color:#74726f;text-align:center;min-height:1.6em}
.igar{position:fixed;z-index:2002;width:44px;height:44px;pointer-events:none;color:#fff;filter:drop-shadow(0 4px 12px rgba(0,0,0,.6));opacity:0;transition:opacity .3s}.igar.on{opacity:1}
.igar svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.igar.dn{left:50%;bottom:calc(6px + env(safe-area-inset-bottom));margin-left:-22px;animation:igbd 1.1s ease-in-out infinite}.igar.ur{right:14px;top:8px;animation:igbu 1.1s ease-in-out infinite}
.igar.rt{right:16px;top:10px;animation:igbu 1.1s ease-in-out infinite}
@keyframes igbd{50%{transform:translateY(8px)}}@keyframes igbu{50%{transform:translate(4px,-6px)}}
.igwx{position:fixed;inset:0;z-index:2003;background:rgba(0,0,0,.82);color:#e8e6e2;font:17px/1.7 -apple-system,"PingFang SC",sans-serif;padding:96px 28px 0;box-sizing:border-box;text-align:right;opacity:0;transition:opacity .3s}.igwx.on{opacity:1}
.igwx p{margin:0 0 10px}.igwx b{color:#fff}.igwx .igb{justify-content:flex-end;margin-top:22px}.igwx .igb button{flex:none}
@media (prefers-reduced-motion: reduce){.igs,.igm,.igwx{transition:opacity .2s}.igar{animation:none!important}}
/* 新版本：版本号旁红点 + 顶部卡片 */
.bv{position:relative;cursor:pointer}.bv.nw::after{content:"";position:absolute;right:-9px;top:-1px;width:7px;height:7px;border-radius:50%;background:#ff453a;box-shadow:0 0 0 2px var(--bg,#0e0e0f)}
.wnew{margin:0 0 16px;padding:14px 16px;border-radius:14px;background:var(--fill,rgba(236,234,230,.05));overflow:hidden;font-size:16px;line-height:1.7}.wnew[hidden]{display:none}
.wnew .wh{display:flex;align-items:center;gap:8px}.wnew .wh b{flex:1;min-width:0;font-weight:600}.wnew .wh b i{display:inline-block;width:8px;height:8px;margin-right:8px;border-radius:50%;background:#ff453a;vertical-align:2px}
.wnew .wh span{font-size:12.5px;color:var(--text-3)}
.wnew ul{margin:6px 0 10px;padding-left:1.1em;color:var(--text-2)}.wnew li{margin:2px 0}
.wnew button{padding:5px 14px;border-radius:99px;background:var(--pearl,#ebe9e5);color:var(--ink,#121213);font-size:14px;font-weight:600}
.wnew.flash{animation:wflash 1.2s ease 2}@keyframes wflash{50%{box-shadow:0 0 0 2px rgba(255,69,58,.6)}}
`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

const svg = { share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5v10h14V11h-1"/></svg>', more: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>', dots: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M12 4v15M6 13l6 6 6-6"/></svg>', ur: '<svg viewBox="0 0 24 24"><path d="M6 18 18 6M9 6h9v9"/></svg>' };
const ico = k => '<span class="ico">' + svg[k] + '</span>';
const KEYSTR = () => ls.get('insights:key') || '';
const snoozed = () => +ls.get('insights:igsnooze') > Date.now();
let shown = false, sheet = null, mask = null, arrow = null;

const copy = async (t, btn, ok) => { try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (x) {} a.remove(); } if (btn) { const o = btn.textContent; btn.textContent = ok || '已复制'; setTimeout(() => { btn.textContent = o; }, 1800); } };
const pushOn = async () => { try { if (!('Notification' in window)) return false; if (Notification.permission !== 'granted') return false; const r = await navigator.serviceWorker.getRegistration(); return !!(r && await r.pushManager.getSubscription()); } catch (e) { return false; } };
const keyStep = () => KEYSTR() ? '<li class="kn">从图标打开后要<em>再输一次管理钥匙</em>（主屏幕 App 和浏览器的存储是分开的）：先点「复制钥匙」，到时粘贴</li>' : '';

// 每种环境的步骤：返回 { title, sub, steps(html), btns: [[文字, 动作, 主按钮?]], arrow: 'dn' | 'ur' | null, stage: 1-3 }
function plan(needPush) {
  if (STANDALONE) return needPush ? { stage: 3, title: '最后一步：开启通知', sub: '新订单、客户评论、新版本更新会直接弹到手机上', steps: '<li><b class="n">1</b><div>点下面「开启通知」<small>系统会问「允许通知吗」，选<em>允许</em></small></div></li><li><b class="n">2</b><div>收哪些通知、免打扰时段，可以随时在右上角 🔔 里改</div></li>' + (IOS ? '<li><b class="n">!</b><div>没弹出来？<small>到 iPhone「设置 → 通知 → CU」把「允许通知」打开</small></div></li>' : ''), btns: [['开启通知', 'push', 1], ['以后再说', 'later']] } : null;
  if (INAPP) return { stage: 1, wechat: true };
  if (IOS && !IOS_SAFARI) return { stage: 1, title: '换成 Safari 打开', sub: 'iPhone 上用 Safari 添加到主屏幕最稳，之后才能收通知', steps: '<li><b class="n">1</b><div>点「复制链接」</div></li><li><b class="n">2</b><div>打开 <em>Safari</em>，粘贴到地址栏打开</div></li><li><b class="n">3</b><div>Safari 里会再出现这份引导，跟着加到主屏幕</div></li>', btns: [['复制链接', 'link', 1], ['以后再说', 'later']] };
  if (IOS) {
    const old = iosVer < 16.4;
    return { stage: 2, arrow: IPAD ? 'ur' : 'dn', title: '把 Insights 添加到主屏幕', sub: old ? '系统低于 iOS 16.4：加到主屏幕能秒开，但收不到通知，升级后才能收' : '像 App 一样秒开，还能收通知：新订单、客户评论、新版本',
      steps: '<li><b class="n">1</b><div>点' + (IPAD ? '右上角' : '底部') + '的分享按钮 ' + ico('share') + '<small>iOS 26：先点右下角 ' + ico('more') + ' 再点「分享」</small></div></li>'
        + '<li><b class="n">2</b><div>往下滑，点「<em>添加到主屏幕</em>」' + ico('plus') + '<small>确认「作为网页 App 打开」是开着的</small></div></li>'
        + '<li><b class="n">3</b><div>点右上角「添加」，回到桌面点 <em>CU</em> 图标打开<small>之后都从图标打开，不要再从 Safari 打开</small></div></li>' + keyStep(),
      btns: (KEYSTR() ? [['复制钥匙', 'key', 1]] : []).concat([['以后再说', 'later']]) };
  }
  if (bip) return { stage: 2, title: ANDROID ? '安装到手机桌面' : '安装成电脑 App', sub: '独立窗口打开、秒开，还能收通知', steps: '<li><b class="n">1</b><div>点「一键安装」，在弹出的框里点「安装」</div></li><li><b class="n">2</b><div>' + (ANDROID ? '回桌面点 CU 图标打开' : '之后从程序坞 / 开始菜单打开 CU') + '</div></li>', btns: [['一键安装', 'bip', 1], ['以后再说', 'later']] };
  if (ANDROID) return { stage: 2, arrow: 'rt', title: '添加到手机桌面', sub: '像 App 一样秒开，还能收通知', steps: '<li><b class="n">1</b><div>点浏览器右上角菜单 ' + ico('dots') + '</div></li><li><b class="n">2</b><div>点「<em>添加到主屏幕</em>」或「安装应用」<small>华为 / 小米自带浏览器没有这一项时，换 Chrome 或 Edge 打开</small></div></li><li><b class="n">3</b><div>回桌面点 CU 图标打开</div></li>' + keyStep(), btns: (KEYSTR() ? [['复制钥匙', 'key', 1]] : []).concat([['复制链接', 'link'], ['以后再说', 'later']]) };
  if (MAC_SAFARI) return { stage: 2, title: '添加到程序坞', sub: '变成一个独立的 Mac App，秒开、能收通知', steps: '<li><b class="n">1</b><div>菜单栏点「文件」→「<em>添加到程序坞</em>」<small>需要 macOS 14 或更新</small></div></li><li><b class="n">2</b><div>之后点程序坞里的 CU 图标打开</div></li>' + keyStep(), btns: (KEYSTR() ? [['复制钥匙', 'key', 1]] : []).concat([['以后再说', 'later']]) };
  return null;   // 电脑上已装过或浏览器不支持：不打扰
}

function closeGuide(snooze) {
  if (snooze) ls.set('insights:igsnooze', String(Date.now() + 3 * 864e5));   // 「以后再说」：3 天内不再自动弹
  [sheet, mask, arrow].forEach(el => { if (!el) return; el.classList.remove('on'); setTimeout(() => el.remove(), 450); });
  sheet = mask = arrow = null;
}
async function openGuide(force) {
  if (sheet) return;
  const p = plan(STANDALONE && !(await pushOn()) && 'serviceWorker' in navigator && 'PushManager' in window); if (!p) { if (force) alert('这台设备已经装好了，通知也开着'); return; }
  shown = true;
  if (p.wechat) {   // 微信等 App 内置浏览器：加不了主屏幕，指向右上角「···」
    const w = document.createElement('div'); w.className = 'igwx';
    w.innerHTML = '<div class="igar on ur" style="position:absolute">' + svg.ur + '</div><p>点右上角 <b>···</b></p><p>选「<b>' + (IOS ? '在 Safari 中打开' : '在浏览器打开') + '</b>」</p><p style="color:#a3a19d;font-size:15px">微信里没法添加到主屏幕，也收不到通知</p><div class="igb"><button class="p" data-a="link">复制链接</button><button data-a="later">关闭</button></div>';
    document.body.appendChild(w); requestAnimationFrame(() => w.classList.add('on')); sheet = w;
    w.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'link') copy(location.origin + location.pathname, a, '已复制，去浏览器粘贴'); else closeGuide(true); };
    return;
  }
  mask = document.createElement('div'); mask.className = 'igm'; mask.onclick = () => closeGuide(true);
  sheet = document.createElement('div'); sheet.className = 'igs' + (p.arrow === 'dn' ? ' ar' : ''); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', p.title);
  sheet.innerHTML = '<button class="igx" data-a="later" aria-label="关闭">×</button><h3>' + p.title + '</h3><p class="igsub">' + p.sub + '</p>'
    + '<div class="igpr" aria-hidden="true">' + [1, 2, 3].map(i => '<i class="' + (i < p.stage ? 'd' : i === p.stage ? 'c' : '') + '"></i>').join('') + '</div>'
    + '<ol class="igl">' + p.steps + '</ol><div class="igb">' + p.btns.map(([t, a, m]) => '<button data-a="' + a + '"' + (m ? ' class="p"' : '') + '>' + t + '</button>').join('') + '</div><div class="igok" id="igok"></div>';
  document.body.append(mask, sheet);
  if (p.arrow) { arrow = document.createElement('div'); arrow.className = 'igar ' + p.arrow; arrow.innerHTML = p.arrow === 'dn' ? svg.down : svg.ur; document.body.appendChild(arrow); }
  requestAnimationFrame(() => requestAnimationFrame(() => { mask.classList.add('on'); sheet.classList.add('on'); if (arrow) arrow.classList.add('on'); }));
  sheet.onclick = async e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, ok = document.getElementById('igok');
    if (a === 'later') closeGuide(true);
    else if (a === 'key') copy(KEYSTR(), b, '钥匙已复制');
    else if (a === 'link') copy(location.origin + location.pathname, b, '链接已复制');
    else if (a === 'bip' && bip) { bip.prompt(); const r = await bip.userChoice.catch(() => null); bip = null; if (r && r.outcome === 'accepted') { ok.textContent = '✓ 装好了，去桌面点 CU 打开'; setTimeout(closeGuide, 1600); } }
    else if (a === 'push') {
      b.textContent = '正在开启…';
      const done = window.__pushOn ? await window.__pushOn() : false;
      if (done === true) { ok.textContent = '✓ 通知已开启。新版本会在早上 9 点或中午 12 点推给你'; b.textContent = '完成'; b.dataset.a = 'later'; ls.set('insights:igsnooze', String(Date.now() + 3650 * 864e5)); }
      else { b.textContent = '开启通知'; ok.textContent = done === 'denied' ? '通知被拒绝了：到系统设置里给 CU 打开通知，再回来点一次' : '没开成功，稍后在右上角 🔔 里再试'; }
    }
  };
}
window.__openGuide = () => openGuide(true);
document.addEventListener('click', e => { if (e.target.closest('[data-ig]')) openGuide(true); });
// 自动弹：浏览器里（没装）或已装但没开通知；「以后再说」后 3 天内不弹
setTimeout(async () => { if (shown || snoozed()) return; if (STANDALONE && await pushOn()) return; if (!STANDALONE && !IOS && !ANDROID && !MAC_SAFARI && !INAPP && !bip) return; openGuide(); }, 1500);

// ── 新版本 ──
// 第一次在这台设备跑时记个时间：之后公布的版本才亮红点（老版本不补）
if (!ls.get('insights:vfirst')) ls.set('insights:vfirst', String(Date.now()));
let VER = null, OPEN = /whatsnew/.test(location.hash);
if (OPEN) history.replaceState(null, '', location.pathname + location.search);
const unseen = () => !!(VER && VER.v && VER.v !== ls.get('insights:seenv') && VER.ts > +ls.get('insights:vfirst'));
const badge = on => { try { if (on && navigator.setAppBadge) navigator.setAppBadge(1); else if (!on && navigator.clearAppBadge) navigator.clearAppBadge(); } catch (e) {} };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = ts => { const d = new Date(ts); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
function seen() {
  if (VER) ls.set('insights:seenv', VER.v); OPEN = false; badge(false);
  const el = document.getElementById('wnew'), bv = document.querySelector('.bv'); if (bv) bv.classList.remove('nw');
  if (!el || el.hidden) return;
  if (reduce || !el.animate) { el.hidden = true; return; }
  const an = el.animate([{ height: el.offsetHeight + 'px', opacity: 1 }, { height: '0px', paddingTop: '0px', paddingBottom: '0px', marginBottom: '0px', opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
  an.onfinish = () => { el.hidden = true; an.cancel(); };
}
function draw() {   // render() 每次重画整页后调一次
  const bv = document.querySelector('.bv'), el = document.getElementById('wnew'), nw = unseen();
  if (bv) { bv.classList.toggle('nw', nw); bv.title = nw ? '有新版本，点开看更新了什么' : '页面版本号 · 点开看最近一次更新'; bv.onclick = () => { if (!VER) return; OPEN = !OPEN; if (!OPEN) { seen(); return; } draw(); const w = document.getElementById('wnew'); if (w) w.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }; }
  if (!el) return;
  const show = VER && (nw || OPEN); if (!show) { el.hidden = true; return; }
  const was = el.hidden;
  el.innerHTML = '<div class="wh"><b>' + (nw ? '<i></i>' : '') + '新版本 · ' + esc(VER.title || VER.v) + '</b><span>' + fmt(VER.ts) + '</span></div>' + (VER.notes && VER.notes.length ? '<ul>' + VER.notes.map(n => '<li>' + esc(n) + '</li>').join('') + '</ul>' : '') + '<button id="wok">知道了</button>';
  el.hidden = false; document.getElementById('wok').onclick = seen;
  if (was && !reduce && el.animate) el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.22,.8,.25,1)' });
  if (OPEN && was) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
}
window.__verDraw = draw;
let last = 0;
async function fetchVer() {
  if (Date.now() - last < 6e5) return; last = Date.now();
  try { const j = await (await fetch(API + '/ver', { cache: 'no-store' })).json(); if (j && j.ok && j.ver) VER = j.ver; } catch (e) { return; }
  badge(unseen()); draw();
}
fetchVer(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') fetchVer(); });
})();
