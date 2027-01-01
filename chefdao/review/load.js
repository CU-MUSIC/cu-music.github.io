// 客户视角（审听页右上角的小按钮）：这个标签页里把你的看板钥匙和「我的设备」标记藏起来，页面就按客户看到的样子加载；所有写入（收听记录、反馈、提醒）一律拦掉
(() => { try {
  const q = new URLSearchParams(location.search), nx = q.get('app');   // App 版面的开关：?app=1 开、?app=0 关，记在这个标签页里；你自己的设备打开时自动用客户视角看
  if (nx === '1' || nx === '0') sessionStorage.setItem('review:app', nx);
  if (q.get('cv') === '1' || (nx === '1' && window.localStorage.getItem('insights:key'))) sessionStorage.setItem('review:cv', '1');
  if (sessionStorage.getItem('review:cv') !== '1') return;
  const g = Storage.prototype.getItem; window.__cuCV = 1; window.__cuKey = g.call(window.localStorage, 'insights:key');   // 钥匙只留给读 /rs（放行申请制），别处一律藏起来
  const ls = window.localStorage, OK = /^(insights:hush$|review:(pw:|pj:|tok$|hp$))/, sp = Storage.prototype, S0 = sp.setItem, D0 = sp.removeItem;   // 密码 / 项目令牌可读；其余本机数据都走这个标签页自己的一份（客户视角从空白开始，不带你写的评论）
  sp.getItem = function (k) { if (this !== ls) return g.call(this, k); k = String(k); if (k === 'insights:key' || k === 'review:me') return null; const v = g.call(sessionStorage, 'cv:' + k); return v !== null ? v : OK.test(k) ? g.call(ls, k) : null; };
  sp.setItem = function (k, v) { return this === ls ? S0.call(sessionStorage, 'cv:' + k, v) : S0.call(this, k, v); };
  sp.removeItem = function (k) { return this === ls ? D0.call(sessionStorage, 'cv:' + k) : D0.call(this, k); };
  const F = window.fetch.bind(window);
  window.fetch = (u, o) => { const m = String((o && o.method) || (u && u.method) || 'GET').toUpperCase(), s = typeof u === 'string' ? u : (u && u.url) || '';
    return m !== 'GET' && m !== 'HEAD' && s.startsWith('https://stats.cumusic.work') && !/^https:\/\/stats\.cumusic\.work\/(rs|pj)\?/.test(s) ? Promise.resolve(new Response('{"ok":true}', { status: 200, headers: { 'Content-Type': 'application/json' } })) : F(u, o); };
  navigator.sendBeacon = () => true;
} catch (e) {} })();
// 网络兜底 + 走 Bunny CDN：Cloudflare 免费版把韩国、国内分到洛杉矶（音频几十 KB/s，国内接口平均 4 秒、常失败），Bunny 有首尔 / 东京 / 香港节点
// ① 音频（/ra/…）先从 Bunny 下（可缓存）；② 不带管理钥匙的 GET 接口也经 Bunny 转发（加时间戳，不让 CDN 缓存）；8 秒没响应或出错就退回 stats
// ③ 直连 stats 的 GET：10 秒没回就换带 cookie 的那组连接重发一次（Chrome 睡眠 / 换网后偶尔卡死一条连接）
(() => { if (window.__cuNet) return; window.__cuNet = 1; const F = window.fetch.bind(window), H = 'https://stats.cumusic.work', CDN = 'https://cumusic-audio.b-cdn.net';
  const auth = h => !!h && !!(typeof h.get === 'function' ? h.get('Authorization') : (h.Authorization || h.authorization));
  window.fetch = (u, o = {}) => { const s = typeof u === 'string' ? u : (u && u.url) || '';
    if (!s.startsWith(H) || o.signal || (o.method && o.method !== 'GET' && !/^\/(rs|pj)\?/.test(s.slice(H.length)))) return F(u, o);   // /rs、/pj 用 POST 带密码，也是只读，一样走超时重发
    const go = (url, cr, ms) => { const ac = new AbortController(), t = ms && setTimeout(() => ac.abort(), ms);
      return F(url, { ...o, credentials: cr, signal: ac.signal }).then(r => { clearTimeout(t); if (!r.ok && url !== s) throw new Error('cdn ' + r.status); return r; }, e => { clearTimeout(t); throw e; }); };
    const direct = () => go(s, o.credentials || 'same-origin', 10000).catch(e => e && e.name === 'AbortError' ? go(s, 'include', 0) : Promise.reject(e));
    const p = s.slice(H.length);
    if (p.startsWith('/ra/')) return go(CDN + p, 'omit', 8000).catch(direct);
    // 接口不走 Bunny：Bunny 会忽略 ?s= 把不同歌的回复当成同一份缓存（2026-11-10 出过事），只有 /ra/ 音频走 Bunny
    return direct(); }; })();
// 读歌曲 / 项目信息：把这台设备记住的密码放在正文里带过去（不进网址）。密码对不上时，服务端只给解锁页要用的东西，歌名、报价这些都不给
window.cuRead = async (url, pws, headers = {}) => {
  try {
    const j = await (await fetch(url, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'text/plain', ...headers }, body: JSON.stringify({ pws: [...new Set(pws.filter(Boolean))].slice(0, 4) }) })).json();
    if (j && (j.ok || j.e)) return j;
  } catch (e) {}
  return (await fetch(url, { cache: 'no-store', headers })).json();
};
// 审听页加载器：歌曲数据从 stats.cumusic.work 读（音频是加密的，要输密码才能听），然后交给共用播放器 player.js
//   <script src="../load.js" data-slug="wubu"></script>   老歌，网址 review/wubu/ 不变
//   <script src="../load.js"></script>                    看板新建的歌，网址 review/s/#码
(async () => {
  const me = document.currentScript;
  // 整页交给审听外壳（shell.js），播放器放进它的 iframe。你自己的设备：切歌时正在播的那首留在后台
  const embedded = window.top !== window;
  // 客户也走外壳：同一个项目里切歌时预载好的下一首直接换上，不刷新页面（外壳里只有你的设备才有侧边栏和底部播放条）
  try { if (!embedded && !/[?&]noshell\b/.test(location.search)) { const sh = document.createElement('script'); sh.src = me.src.replace(/load\.js(\?.*)?$/, 'shell.js') + (me.dataset.v ? '?v=' + me.dataset.v : ''); document.head.appendChild(sh); return; } } catch (e) {}
  // 在独立应用窗口里打开审听页：左上角给一个返回看板的小标签（只有你自己的设备才有）
  try { if (window.top === window && matchMedia('(display-mode: standalone)').matches && localStorage.getItem('insights:key')) { const bk = document.createElement('a'); bk.href = '/chefdao/review/insights/'; bk.textContent = '‹ Insights';
    bk.style.cssText = 'position:fixed;top:max(10px,env(safe-area-inset-top,0px));left:12px;z-index:98;padding:5px 12px;border-radius:99px;background:rgba(255,255,255,.1);color:#d8d6d2;font:500 13px -apple-system,"PingFang SC",sans-serif;text-decoration:none;backdrop-filter:blur(8px)'; document.body.appendChild(bk); } } catch (e) {}
  
  const API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : 'https://stats.cumusic.work';
  const slug = (me.dataset.slug || location.hash.slice(1) || new URLSearchParams(location.search).get('s') || '').replace(/[^a-z0-9]/g, '');
  const player = me.src.replace(/load\.js(\?.*)?$/, 'player.js') + (me.dataset.v ? '?v=' + me.dataset.v : '');
  // 错误页：品牌标志 + 一个标题 + 一句说明，措辞客观，不带个人称呼
  const MARK = '<svg viewBox="5 0 270 75" width="96" height="27" fill="currentColor" aria-hidden="true"><path d="M7.4 72L7.4 3.2L47.4 3.2Q60.2 3.2 69.5 7.2Q78.8 11.2 83.8 18.9Q88.8 26.6 88.8 37.6Q88.8 48.6 83.8 56.3Q78.8 64 69.5 68Q60.2 72 47.4 72ZM32.1 54.9L45.9 54.9Q50 54.9 53.2 53.7Q56.4 52.5 58.7 50.3Q61 48.2 62.2 45.2Q63.4 42.3 63.4 38.7L63.4 36.3Q63.4 32.7 62.2 29.8Q61 26.9 58.7 24.8Q56.4 22.6 53.2 21.4Q50 20.3 45.9 20.3L32.1 20.3Z"/><path d="M88.1 72L121.4 3.2L148.6 3.2L181.9 72L155.4 72L151.3 62.9L117.6 62.9L113.6 72ZM125.1 45.8L143.8 45.8L139 34.2Q138.7 33.4 138.2 32Q137.7 30.7 137.1 29Q136.5 27.3 136 25.6Q135.4 23.9 134.9 22.5L134.2 22.5Q133.6 24.2 132.8 26.4Q132 28.6 131.2 30.7Q130.5 32.8 129.9 34.2Z"/><path d="M227.1 73.2Q213 73.2 202.7 68.9Q192.4 64.6 186.8 56.6Q181.2 48.7 181.2 37.6Q181.2 26.5 186.8 18.5Q192.4 10.5 202.7 6.2Q213 2 227.1 2Q241.3 2 251.6 6.2Q261.8 10.5 267.4 18.5Q273 26.5 273 37.6Q273 48.7 267.4 56.6Q261.8 64.6 251.6 68.9Q241.3 73.2 227.1 73.2ZM227.1 56.1Q231.8 56.1 235.6 54.8Q239.4 53.6 242.1 51.2Q244.8 48.9 246.2 45.7Q247.6 42.5 247.6 38.7L247.6 36.3Q247.6 32.5 246.2 29.3Q244.8 26.2 242.1 23.9Q239.4 21.6 235.6 20.3Q231.8 19.1 227.1 19.1Q222.4 19.1 218.6 20.3Q214.8 21.6 212.1 23.9Q209.4 26.2 208 29.3Q206.6 32.5 206.6 36.3L206.6 38.7Q206.6 42.5 208 45.7Q209.4 48.9 212.1 51.2Q214.8 53.6 218.6 54.8Q222.4 56.1 227.1 56.1Z"/></svg>';
  const MSG = {
    incomplete: ['链接不完整', '请核对链接是否完整，或联系发送方获取新链接。'],
    missing: ['未找到该曲目', '链接可能有误或已失效，请联系发送方确认。'],
    empty: ['暂无可播放的版本', '该曲目尚未上传可试听的版本。'],
    net: ['网络连接异常', '请检查网络后刷新页面。'],
    archived: ['此项目已归档', '该项目已完成交付并归档，如需回看请联系发送方。'],
    approval: ['需要申请后查看', '该曲目属于需批准才能查看的项目。'],
    locked: ['暂未开放', '这首歌还没有对你开放。']
  };
  const fail = (k, link) => {
    const b = document.getElementById('boot'); if (!b) return;
    const m = MSG[k] || [k, ''];
    b.innerHTML = '<div style="text-align:center;max-width:320px;padding:0 24px"><div style="color:#d8d6d2;display:flex;justify-content:center;opacity:.9">' + MARK + '</div>'
      + '<div style="margin-top:22px;font-size:17px;font-weight:600;color:#e6e4e0;letter-spacing:.01em">' + m[0] + '</div>'
      + (m[1] ? '<div style="margin-top:8px;font-size:14px;line-height:1.7;color:#8a8886">' + m[1] + '</div>' : '')
      + (link ? '<a href="' + link + '" style="display:inline-block;margin-top:18px;padding:10px 20px;border-radius:99px;background:#eeeee6;color:#0e0e0f;font-size:14px;font-weight:600;text-decoration:none">去项目页申请</a>' : '') + '</div>';
  };
  if (!slug) return fail('incomplete');
  try {
    let owner = null; try { owner = localStorage.getItem('insights:key'); } catch (e) {}   // 你自己的设备带着看板钥匙，归档的项目也能看
    let tok = ''; try { tok = localStorage.getItem('review:tok') || ''; } catch (e) {}
    let hp = ''; try { hp = localStorage.getItem('review:hp') || ''; } catch (e) {}   // 助理设备：带上助理钥匙，共享给他的歌直接解锁
    const cvk = window.__cuCV && window.__cuKey ? window.__cuKey : '';   // 客户视角：带钥匙但加 cv=1，服务端按客户看到的给数据
    const url = API + '/rs?s=' + slug + (tok ? '&tok=' + tok : '') + (cvk ? '&cv=1' : '') + (/^[0-9a-f]{24}$/.test(hp) && !owner ? '&hp=' + hp : ''), hd = owner || cvk ? { Authorization: 'Bearer ' + (owner || cvk) } : {};
    const had = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, once = (() => { try { return (history.state && history.state.cupw) || ''; } catch (e) { return ''; } })();   // once：本机存不了密码的浏览器，解锁后刷新靠它接上
    let j = await window.cuRead(url, [had('review:pw:' + slug), once], hd);
    if (j.ok && j.song.locked && j.song.project) { const k = 'review:pj:' + j.song.project.slug, pws = [had(k), had(k + ':last')]; if (pws[0] || pws[1]) j = await window.cuRead(url, pws, hd); }   // 单曲密码没记过：用记住的项目密码再读一次
    if (!j.ok && j.e === 'archived') return fail('archived');
    if (!j.ok && j.e === 'approval') return fail(j.state === 'locked' ? 'locked' : 'approval', j.project && j.project.url);
    if (!j.ok) return fail('missing');
    j.song.versions.forEach(v => { if (v.audio.startsWith('/')) v.audio = API + v.audio; });
    if (!j.song.versions.length) return fail('empty');
    const pills = [];   // 顶部小胶囊（已归档 / 将于…归档）：播放器会重写 body，等它画完再挂上去
    if (j.song.archived && !j.song.helper) { const d = document.createElement('div'); d.textContent = '已归档 · 客户打不开，只有你的设备能看';
      d.style.cssText = 'position:fixed;top:max(10px,env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:99;padding:6px 14px;border-radius:99px;background:rgba(232,201,138,.16);border:1px solid rgba(232,201,138,.4);color:#e8c98a;font:500 13px/1.4 -apple-system,"PingFang SC",sans-serif;white-space:nowrap;pointer-events:none'; pills.push(d); }
    if (j.song.adue && !j.song.helper) { const t = new Date(j.song.adue), d = document.createElement('div'); d.className = 'adue'; d.textContent = '已交付 · 将于 ' + (t.getMonth() + 1) + ' 月 ' + t.getDate() + ' 日归档';
    d.style.cssText = 'position:fixed;top:max(10px,env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:99;padding:6px 14px;border-radius:99px;background:rgba(232,201,138,.16);border:1px solid rgba(232,201,138,.4);color:#e8c98a;font:500 13px/1.4 -apple-system,"PingFang SC",sans-serif;white-space:nowrap;pointer-events:none'; pills.push(d); }   // 已交付、14 天后自动归档：客户和你都看到归档日期
    window.SONG = j.song; window.SONG_LIVE = { api: API, url, hd };   // SONG_LIVE：可以在页面里上传 / 删除版本
    document.title = 'CU MUSIC';   // 歌名等输对密码再显示
    if (!window.cuLoud) await new Promise((ok, no) => { const q = document.createElement('script'); q.src = player.replace('player.js', 'loud.js'); q.onload = ok; q.onerror = no; document.head.appendChild(q); });   // 播放响度（项目设置），播放器要先有它
    // 新版面：手机 app.js 固定一屏，2026-12-30 起对客户默认打开，要整体退回旧版就把下面 ap !== '0' 改成 ap === '1'；电脑 ≥1080px 用 desk.js，2027-01-01 起对客户默认打开（客户是全屏歌词版，你自己的是两栏），要对客户退回旧版就把下面第二个 ap !== '0' 改回 (ap === '1' || (ap !== '0' && !!localStorage.getItem('insights:key')))（760–1079 照旧用原版式）：样式和脚本先装好，播放器一画完就同步重排，不会闪旧版面；没装上就照旧版面用
    try { const ap = sessionStorage.getItem('review:app'); if (!j.song.helper && (matchMedia('(max-width:759px)').matches ? ap !== '0' : ap !== '0' && matchMedia('(min-width:1080px)').matches)) await new Promise((ok, no) => { const nm = matchMedia('(max-width:759px)').matches ? ['napp', 'app'] : ['ndesk', 'desk'], css = document.createElement('link'), q = document.createElement('script'); let n = 0; const one = () => { if (++n === 2) { document.documentElement.classList.add(nm[0]); ok(); } };
      css.rel = 'stylesheet'; css.href = player.replace('player.js', nm[1] + '.css'); q.src = player.replace('player.js', nm[1] + '.js'); css.onload = q.onload = one; css.onerror = q.onerror = no; document.head.append(css, q); }); } catch (e) {}
    const s = document.createElement('script'); s.src = player;
    // 侧边栏：只有你的设备有。等播放器画完页面再加（播放器会整个重写 body，先加的会被清掉）
    s.onload = () => { if (window.cuAppBuild) { try { window.cuAppBuild(); } catch (e) { console.error(e); } } pills.forEach(d => document.body.appendChild(d)); const tr = document.createElement('script'); tr.src = me.src.replace(/load\.js(\?.*)?$/, 'tour.js') + (me.dataset.v ? '?v=' + me.dataset.v : ''); document.body.appendChild(tr); try { if (!embedded && localStorage.getItem('insights:key')) { const sd = document.createElement('script'); sd.src = me.src.replace(/load\.js(\?.*)?$/, 'side.js') + (me.dataset.v ? '?v=' + me.dataset.v : ''); document.body.appendChild(sd); } } catch (e) {} };
    document.body.appendChild(s);
  } catch (e) { fail('net'); }
})();
