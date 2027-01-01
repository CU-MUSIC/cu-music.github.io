// 审听页共用逻辑：密码解锁 → 解密音频/token → 波形播放 → 时间点评论 → 一键推送到刀大厨微信
(() => {
const S = window.SONG;
const $ = s => document.querySelector(s);
// 定时公开的版本（只有你自己的设备看得到）：at 没到 = 客户还看不到
const isLater = v => !!(v && v.at && v.at > Date.now());
const atLab = t => { if (t >= 4e12) return '你公开后'; return atLab0(t); };
const atLab0 = t => { const d = new Date(t), td = new Date(); const tm = new Date(td.getFullYear(), td.getMonth(), td.getDate() + 1);
  const hm = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
  return (d.toDateString() === td.toDateString() ? '今天 ' : d.toDateString() === tm.toDateString() ? '明天 ' : (d.getMonth() + 1) + '月' + d.getDate() + '日 ') + hm; };
const fmt = t => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const esc = x => x.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const store = {
  get(k) { try { return localStorage.getItem(k) } catch (e) { return null } },
  set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} },
  del(k) { try { localStorage.removeItem(k) } catch (e) {} },
};
const PW_KEY = 'review:pw:' + S.slug;
const CV = (() => { try { return sessionStorage.getItem('review:cv') === '1'; } catch (e) { return false; } })();   // 客户视角预览中：不记收听、不发提醒
// 软刷新：上传 / 删除 / 调序之后不再露出解锁页和进场动画——淡出 → 重载 → 直接回到刚才的版本、播放位置和滚动位置，再淡入
function softReload(ver) {
  try { sessionStorage.setItem('review:quick', JSON.stringify({ s: S.slug, play: !a.paused, ver: ver || (cur && cur.ver), t: ver ? 0 : curTime(), y: scrollY })); } catch (e) {}
  document.body.style.transition = 'opacity .16s'; document.body.style.opacity = '0'; setTimeout(() => location.reload(), 170);
}
function quickRestore() {
  const q = QSTATE; if (!q) return; QSTATE = null;
  const go = async () => { try { const i = q.ver ? V.findIndex(v => v.ver === q.ver) : -1; if (i >= 0 && i !== vi) await switchTo(i); if (q.t > 0) seek(q.t); if (q.y) scrollTo(0, q.y); } catch (e) {} };
  if (a.readyState >= 1) setTimeout(go, 200); else a.addEventListener('loadedmetadata', () => setTimeout(go, 150), { once: true });
}
// 从播放列表切过来的：不出解锁页和任何进场动画，直接进播放页（之前在播就接着播）
let QUICK = false, QUICK_PLAY = false, QSTATE = null, FS_BACK = false;   // QSTATE：软刷新前的版本 / 位置 / 滚动，刷新后接着回到那里
// 预载：外壳（shell.js）在后台先把下一首开好（网址带 ?pre=1），切歌时直接换上，不刷新页面。换上之前不记访问、不出声
let PRE = /[?&]pre=1\b/.test(location.search) && window.top !== window;
const SHELL = (() => { try { return window.top !== window && window.parent.cuNav ? window.parent : null; } catch (e) { return null; } })();
if (PRE) { QUICK = true; document.documentElement.classList.add('quick'); }
else try { const q = JSON.parse(sessionStorage.getItem('review:quick') || 'null'); sessionStorage.removeItem('review:quick');
  if (q && q.s === S.slug) { QUICK = true; QUICK_PLAY = !!q.play; QSTATE = q; FS_BACK = !!q.fs; document.documentElement.classList.add('quick'); } } catch (e) {}
if (QUICK) document.body.style.animation = 'qfade .3s ease both';   // 软刷新 / 切歌回来：淡入
const noQuick = () => { QUICK = false; document.documentElement.classList.remove('quick'); };
// 时间显示：近的用相对时间（刚刚 / N 分钟前 / N 小时前 / 昨天 14:32 / N 天前），早的写具体日期和时间；只有日期没有时间的旧版本只显示日期
const relTime = (ts, date) => {
  const p = n => String(n).padStart(2, '0'), now = new Date();
  if (!ts && date) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date); if (!m) return date; const d = new Date(+m[1], +m[2] - 1, +m[3]), n = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - d) / 864e5);
    return n <= 0 ? '今天' : n === 1 ? '昨天' : n < 7 ? n + ' 天前' : (d.getFullYear() !== now.getFullYear() ? d.getFullYear() + '年' : '') + (d.getMonth() + 1) + '月' + d.getDate() + '日'; }
  if (!ts) return '';
  const d = new Date(ts), s = Math.floor((now - d) / 1000), hm = p(d.getHours()) + ':' + p(d.getMinutes()), n = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  if (s < 45) return '刚刚'; if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' 分钟前'; if (s < 6 * 3600 && n === 0) return Math.round(s / 3600) + ' 小时前';
  if (n === 0) return '今天 ' + hm; if (n === 1) return '昨天 ' + hm; if (n < 7) return n + ' 天前 ' + hm;
  return (d.getFullYear() !== now.getFullYear() ? d.getFullYear() + '年' : '') + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + hm;
};
const cdate = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d); return m ? (+m[2]) + '月' + (+m[3]) + '日' : d; };
const isRefV = v => /^REF[23]?$/.test(v || '');
const REFVS = S.versions.filter(v => isRefV(v.ver)).sort((x, y) => x.ver.localeCompare(y.ver));   // 你发给客户的参考曲：REF / REF2 / REF3，最多 3 首
let REFV = REFVS[0] || null;   // 当前选中的那首
const refTitle = v => String(v.file || v.ver).replace(/\.[^.]+$/, '');
const V = S.versions.filter(v => !isRefV(v.ver));
// 版本名精简：「舞步 Edit @ChefDao_V2_1018」→「编辑 V2」；按文件名里的 Edit / Mix / Master 分阶段，编辑在前、混音在后
const STAGE = { demo: 'Demo', edit: '编辑', mix: '混音', master: '母带' };
// 预计时间：下一版什么时候出（大字），下面一排各环节预计完成日。都按北京时间、工作日（周一到周五）、20:00 前
const BJ = 8 * 3600e3, WD = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const bjYmd = ms => new Date(ms + BJ).toISOString().slice(0, 10);
const ymdEnd = d => Date.parse(d + 'T20:00:00+08:00');
function plusWd(ms, n) { const d = new Date(ms + BJ); d.setUTCHours(0, 0, 0, 0); while (n > 0) { d.setUTCDate(d.getUTCDate() + 1); const w = d.getUTCDay(); if (w && w < 6) n--; } return d.toISOString().slice(0, 10); }
const wdate = d => cdate(d) + ' ' + WD[new Date(d + 'T12:00:00+08:00').getUTCDay()];
const ETA_K = [['edit', '音频编辑'], ['vocal', '人声制作'], ['mix', '基础混音'], ['master', '母带']];
function progHtml(g) {   // 进度：项目页里改的阶段，这里只显示
    if (!g || !(g.s >= 0)) return '';
    const BAR = [0, 1, 2, 3, 4, 5, 3, 4, 5], cur = BAR[g.s] ?? 0;   // 人声制作并入混音、修改中并入审听：来回修改进度条不后退
    const ST = ['待付款', '准备中', '编辑中', g.s === 6 ? '人声制作中' : '混音中', g.s === 7 ? '修改中 · 第 ' + (g.r || 1) + ' 轮' : g.s === 4 && g.r ? '待审听 · 第 ' + (g.r + 1) + ' 轮' : '待审听', g.s === 8 ? '交付结算' : '已交付'];
    // 外卖进度单：先一行大字说此刻在哪，再一行说明（几点进入这一步），下面才是细进度条；在做的阶段轻轻呼吸，已交付 / 待付款不动
    const live = g.s > 0 && g.s !== 5, SUB = ['付款后安排排期', '已收款，正在检查素材', '正在进行音频编辑', '正在混音', '新一版已完成，请审听', '最终文件已交付', '正在做人声制作', '正在按意见修改', '整首歌已确认通过，结清尾款后交付'], at = g.at && g.at[g.s];
    // 只做混音、母带另找人（设了 Final）：交付结算 / 已交付都显示「混音定稿」；文件等整张专辑整理好再一起交母带，不按单曲算已交
    if (typeof V !== 'undefined' && V.some(v => v.fin)) { ST[5] = '混音定稿'; SUB[8] = '结清尾款后，随专辑一起交给母带工程师'; SUB[5] = '尾款已结清，随专辑一起交给母带工程师'; }
    // 进度条：六段一样宽，每段下面写阶段名，看字就知道走到哪（人声制作、修改中换成当下的叫法）
    const NAME = ['付款', '准备', '编辑', g.s === 6 ? '人声' : '混音', g.s === 7 ? '修改' : '审听', ST[5] === '混音定稿' ? '定稿' : '交付'];
    const head = `<div class="sphead"><b>${live ? '<i class="spdot"></i>' : ''}${ST[cur]}</b><span>${SUB[g.s] || ''}${at ? ' · ' + relTime(at) : ''}</span></div>`;
    return `<div class="sprog${g.s === 8 ? ' settle' : ''}${live ? ' live' : ''}">${head}<div class="spbar">${NAME.map((n, i) => `<span class="${i < cur ? 'd' : i === cur ? 'c' : ''}"><i></i><em>${n}</em></span>`).join('')}</div>`
      + etaBlock(g) + '</div>';
}
function etaBlock(g) {
  if (g.s === 5 || g.s === 0) return '';
  const eta = g.eta || {}, now = Date.now(), rank = { edit: 0, vocal: 1, mix: 2, master: 3 };
  const curK = g.s === 2 ? 'edit' : g.s === 6 ? 'vocal' : g.s === 3 || g.s === 7 ? 'mix' : g.s === 8 ? 'master' : g.s === 4 ? 'mix' : '';
  const curR = g.s === 1 ? -1 : g.s === 4 ? 2.5 : g.s === 8 ? 3 : rank[curK];
  // 下一版：在做的环节填了日期就用它；没填就按上一版（或进入这个环节的时间）往后 2 个工作日。待审听要等反馈，不给日期；过期的不显示
  // 你在黄卡旁边手动改的日期（eta.next）优先，过了就失效回到自动
  let next = eta.next && ymdEnd(eta.next) >= now ? eta.next : '', lab = '下一版';
  if (!next && [1, 2, 3, 6, 7].includes(g.s)) {
    const lastV = Math.max(0, ...V.map(v => v.ts || (v.date ? Date.parse(v.date + 'T12:00:00+08:00') : 0))), base = Math.max(lastV, (g.at && g.at[g.s]) || 0);
    next = eta[curK] || (base ? plusWd(base, 2) : '');
    if (next && ymdEnd(next) < now) next = '';
  }
  const ed = store.get('insights:key') ? `<label class="etaed" title="改下一版预计日期（清空 = 自动按 2 个工作日）">改<input type="date" value="${eta.next || ''}"></label>` : '';
  const due = g.due && g.s !== 8 ? `<span class="etd">交付<b>${cdate(g.due)}</b></span>` : '';
  const big = next ? `<div class="etan"><span><u>${lab}</u><em class="yj">预计</em></span><b>${cdate(next)}<u> ${wdate(next).slice(-2)}</u></b>${due}${ed}</div>`
    : g.s === 4 ? `<div class="etan wait"><span>下一版</span><b>意见发送后 2 个工作日内</b>${due}${ed}</div>` : due ? `<div class="etan">${due}${ed}</div>` : '';
  const row = ETA_K.filter(([k]) => eta[k]).map(([k, n]) => `<span class="${rank[k] < curR ? 'd' : k === curK && g.s !== 4 ? 'c' : ''}">${n}<b>${cdate(eta[k])}</b></span>`)
    .concat(g.due && g.s !== 8 ? [`<span class="etd">交付<b>${cdate(g.due)}</b></span>`] : []);
  return big ? `<div class="eta">${big}</div>` : '';
}
const stageOf = v => { if (v.stage) return v.stage === 'none' ? '' : v.stage;   // 手动改过类别的优先
  const f = String(v.file || '').replace(/@ChefDao.*$/i, '').replace(/_/g, ' ');
  if (/\bpre-?master/i.test(f)) return 'mix';
  const m = /(?<![A-Za-z])(Demo|Edit|Mix|Master)(?![A-Za-z])/i.exec(f); return m ? m[1].toLowerCase() : ''; };   // Mix1、Mix 1、Mix_1 都认
// 显示名：有阶段的按阶段内第几个数（混音 1、混音 2），没阶段的用 V 号。内部编号 V1、V2 全局唯一，评论、统计都按它认
// 按阶段排：编辑在前、混音、母带在后；同阶段保持上传先后（排序稳定）。这样同阶段的版本总是连在一起分组
{ const rank = { '': 0, demo: 1, edit: 2, mix: 3, master: 4 }, at = new Map(V.map((v, i) => [v, i]));
  V.sort((x, y) => rank[stageOf(x)] - rank[stageOf(y)] || (x.ord || 1e3 + at.get(x)) - (y.ord || 1e3 + at.get(y))); }
// 小版本（混音 2.1、2.2）：文件名里 _V2.1_ 或在 ✎ 里填 2.1；不占大版本号。和服务端 verNum 同一套
// 0 = 大版本，1 = 小版本（_V2.1_ → 2.1），2 = 并列备选（_V2B_ → 2A、2B 给客户选）；和 worker verMinor/verLabels 同逻辑
const vkind = v => { if (v.minor !== undefined) return +v.minor === 2 ? 2 : v.minor ? 1 : 0; const f = String(v.file || '');
  return /_V\d+(?:\.\d+)?[B-Z]_/i.test(f) ? 2 : /_V\d+\.\d+A?_/i.test(f) ? 1 : 0; };
const vlabs = list => { let M = 0, k = 0, L = 0, b = -1; const out = []; list.forEach((x, i) => { const t = vkind(x);
  if (t === 2 && M) { if (!L) { L = 1; out[b] += 'A'; } L++; out[i] = out[b].slice(0, -1) + String.fromCharCode(64 + L); }
  else { if (t === 1 && M) k++; else { M++; k = 0; } L = 0; b = i; out[i] = k ? M + '.' + k : String(M); } }); return out; };
const isRough = v => !!(v.rough && stageOf(v) === 'mix');   // Rough Mix：先定方向的混音版，不占混音序号
const isCli = v => !!(v.cli && stageOf(v) === 'demo');   // 艺人 Demo：客户发来的 demo，你传上来对比；自己一套序号
const vnum = v => { const st = stageOf(v), list = V.filter(x => stageOf(x) === st && !isRough(x) && isCli(x) === isCli(v)), i = list.indexOf(v); return i < 0 ? '' : vlabs(list)[i]; };
// Rough 自己一套序号：只有一版叫 Rough；并列 1A/1B/1C 叫 Rough A/B/C；第二轮 Rough 2（和 worker verDisplay 同规则）
const roughSuf = v => { const rl = V.filter(isRough); if (rl.length < 2) return ''; const l = vlabs(rl)[rl.indexOf(v)] || ''; return l.replace(/^1(?=[A-Z])/, ''); };
const vlab = v => { if (v.tag) return v.tag; const st = stageOf(v); if (isCli(v)) return vnum(v); if (!STAGE[st]) return v.ver; if (v.fin) return 'Final'; if (isRough(v)) return ('Rough ' + roughSuf(v)).trim(); const n = v.dn && v.dn.startsWith(STAGE[st] + ' ') ? v.dn.slice(STAGE[st].length + 1) : ''; return n || vnum(v); };   // 服务端按完整列表给的序号优先：客户那边隐藏了几版，序号也和你的一样
const vname = v => v.tag ? v.tag.replace(/^客户 ?demo/i, '艺人 Demo') : isCli(v) ? ('艺人 Demo ' + (V.filter(isCli).length > 1 ? vnum(v) : '')).trim() : v.fin && STAGE[stageOf(v)] ? (stageOf(v) === 'master' ? 'Final Master' : 'Final Mix') : isRough(v) ? ('Rough Mix ' + roughSuf(v)).trim() : (STAGE[stageOf(v)] ? STAGE[stageOf(v)] + ' ' : '') + vlab(v);   // 定稿叫 Final Mix（行业说法），按钮上只写 Final
const multiStage = new Set(V.map(stageOf)).size > 1;
let vi = V.length - 1, cur = V[vi];                       // 当前版本，默认最新
const dataKey = i => 'review:' + S.slug + ':' + V[i].ver.toLowerCase();

// DAO 字标（Archivo Expanded Black 的字形轮廓）：D、A 常亮，O 就是下载进度环，从 12 点顺时针填满。你和客户都用这个（2026-12-19 起，之前客户页是 CU 双圆）
const DAO = ["M7.4 72L7.4 3.2L47.4 3.2Q60.2 3.2 69.5 7.2Q78.8 11.2 83.8 18.9Q88.8 26.6 88.8 37.6Q88.8 48.6 83.8 56.3Q78.8 64 69.5 68Q60.2 72 47.4 72ZM32.1 54.9L45.9 54.9Q50 54.9 53.2 53.7Q56.4 52.5 58.7 50.3Q61 48.2 62.2 45.2Q63.4 42.3 63.4 38.7L63.4 36.3Q63.4 32.7 62.2 29.8Q61 26.9 58.7 24.8Q56.4 22.6 53.2 21.4Q50 20.3 45.9 20.3L32.1 20.3Z", "M88.1 72L121.4 3.2L148.6 3.2L181.9 72L155.4 72L151.3 62.9L117.6 62.9L113.6 72ZM125.1 45.8L143.8 45.8L139 34.2Q138.7 33.4 138.2 32Q137.7 30.7 137.1 29Q136.5 27.3 136 25.6Q135.4 23.9 134.9 22.5L134.2 22.5Q133.6 24.2 132.8 26.4Q132 28.6 131.2 30.7Q130.5 32.8 129.9 34.2Z", "M227.1 73.2Q213 73.2 202.7 68.9Q192.4 64.6 186.8 56.6Q181.2 48.7 181.2 37.6Q181.2 26.5 186.8 18.5Q192.4 10.5 202.7 6.2Q213 2 227.1 2Q241.3 2 251.6 6.2Q261.8 10.5 267.4 18.5Q273 26.5 273 37.6Q273 48.7 267.4 56.6Q261.8 64.6 251.6 68.9Q241.3 73.2 227.1 73.2ZM227.1 56.1Q231.8 56.1 235.6 54.8Q239.4 53.6 242.1 51.2Q244.8 48.9 246.2 45.7Q247.6 42.5 247.6 38.7L247.6 36.3Q247.6 32.5 246.2 29.3Q244.8 26.2 242.1 23.9Q239.4 21.6 235.6 20.3Q231.8 19.1 227.1 19.1Q222.4 19.1 218.6 20.3Q214.8 21.6 212.1 23.9Q209.4 26.2 208 29.3Q206.6 32.5 206.6 36.3L206.6 38.7Q206.6 42.5 208 45.7Q209.4 48.9 212.1 51.2Q214.8 53.6 218.6 54.8Q222.4 56.1 227.1 56.1Z"];
const MARK = '<svg class="cumark dao" viewBox="5 0 270 75" aria-hidden="true"><defs><clipPath id="daoO"><path d="' + DAO[2] + '"/></clipPath></defs><path class="dl1" d="' + DAO[0] + '"/><path class="dl1 dl2" d="' + DAO[1] + '"/><path class="do" d="' + DAO[2] + '"/><g clip-path="url(#daoO)"><path class="dp" d=""/></g></svg>';
// 以 O 的中心画一块从 12 点起、占 u 圈的扇形，再被 O 的字形裁掉，露出来的就是进度
const pie = u => { if (u <= 0) return ''; const a = Math.min(u, .9999) * Math.PI * 2; return 'M227.1 37.6V-42.4A80 80 0 ' + (a > Math.PI ? 1 : 0) + ' 1 ' + (227.1 + 80 * Math.sin(a)).toFixed(2) + ' ' + (37.6 - 80 * Math.cos(a)).toFixed(2) + 'Z'; };
const mb = n => (n / 1048576).toFixed(1);
const TL = 2.4;
function paintMark(box, u) { box.querySelector('.dp').setAttribute('d', pie(u)); }
// 按固定时值画；下载跟不上时平滑减速、停在下载进度前面一点等它；下载完再按原速画完。返回画完的 Promise
// 下一帧：正常用 requestAnimationFrame；页面在后台、帧不来时 60ms 后用定时器补上，解锁不会卡住
function next(cb) {
  let fired = false;
  requestAnimationFrame(t => { if (!fired) { fired = true; cb(t); } });
  setTimeout(() => { if (!fired) { fired = true; cb(performance.now()); } }, 60);
}
function runMark(box, state) {
  let u = 0, last = 0;
  return new Promise(done => {
    const step = now => {
      const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
      const cap = state.done ? 1 : Math.min(.98, state.p);   // O 进度环照实显示，不跑在下载前面
      const room = cap - u, base = dt / TL * (state.fast ? 2 : state.done ? 1.8 : 1);   // DAO 后面还有封面撑开那一段，下载完就收快一点，总时长和以前差不多
      u = Math.min(cap, u + base * Math.max(.06, Math.min(1, room * 5)));
      paintMark(box, u);
      if (u >= 1) return done();
      next(step);
    };
    next(step);
  });
}
document.body.innerHTML = `
<div class="lock" id="lock">
  <div class="art lmark intro daoart">${MARK}</div>
  <h1 id="lt" class="scr" aria-label="CU MUSIC"></h1>
  <div class="by" id="by">CU MUSIC</div>
  <div class="ask" id="ask">输入密码收听</div>
  <div class="dots" id="dots"><i></i><i></i><i></i><i></i></div>
  <div class="spin"></div>
  <div class="dl" id="dl"><div class="dlt" id="dlt">音频下载中</div></div>
  <input class="pin" id="pin" type="tel" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="密码">
</div>

<main class="app" id="app" aria-hidden="true">
  <header class="head">
    <div class="art"></div>
    <div>
      ${S.project && S.project.title !== S.title ? `<a class="pjb" href="${esc(S.project.url)}">‹ ${esc(S.project.title)}</a>` : ''}
      <h1 id="vfile">${esc(S.title)}</h1>${S.artist ? `<div class="hart">${esc(S.artist)}</div>` : ''}
      <div class="meta" id="vmeta"></div>
    </div>
    <button class="hdl press" id="dlBtn" hidden aria-label="下载"><svg viewBox="0 0 24 24"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/></svg><i></i></button>
    ${store.get('insights:key') && S.project ? '<button class="hdl press" id="setBtn" type="button" aria-label="项目设置" title="项目设置"><svg viewBox="0 0 24 24"><path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.6"/><circle cx="8" cy="16" r="2.6"/></svg></button>' : ''}
  </header>
  ${progHtml(S.prog)}
  <div class="urge" id="urge" hidden></div>
  <section class="vpick" id="seg"${V.length > 1 ? '' : ' hidden'}>${(() => {
    // 版本选择：按阶段一组一排小按钮「编辑 V1 V2 · 混音 V3」，当前版本高亮
    const groups = [];
    V.forEach((v, i) => { const st = stageOf(v); if (!groups.length || groups[groups.length - 1].st !== st) groups.push({ st, items: [] }); groups[groups.length - 1].items.push(i); });
    // 到了后面的阶段，前面阶段的版本收成一颗药丸「编辑 · 6 版」，点开才展开；当前阶段永远是展开的
    const RK = { '': 0, demo: 1, edit: 2, mix: 3, master: 4 }, top = Math.max(...groups.map(g => RK[g.st]));
    const row = (i, t) => `<button class="vrow press${V[i].hide || isLater(V[i]) ? ' hid' : ''}" data-i="${i}"><span class="vn">${esc(t)}</span><span class="hasdot"></span></button>`;
    // 并列备选（12A、12B）合成一颗「12 [A|B]」：同一轮的两个方案，切换时接着原位置播
    const rows = items => { const runs = []; items.forEach(i => { const m = /^(.*\d|Rough) ?([A-Z])$/.exec(vlab(V[i])), l = runs[runs.length - 1];
      if (m && l && l.b === m[1]) l.items.push(i); else runs.push({ b: m ? m[1] : null, items: [i] }); });
      return runs.map(r => r.b && r.items.length > 1 ? `<span class="vabx"><span class="vabn">${esc(r.b)}</span>${r.items.map(i => row(i, vlab(V[i]).slice(-1))).join('')}</span>` : r.items.map(i => row(i, vlab(V[i]))).join('')).join(''); };
    return groups.map(g => { const old = STAGE[g.st] && RK[g.st] < top && g.items.length > 1;   // 只有一版的旧阶段（如 Demo 1）不收起，直接显示
      return `<div class="vg${old ? ' old' : ''}">${STAGE[g.st] ? `<span class="vgl">${STAGE[g.st]}</span>` : ''}${old ? `<button class="vsum press" aria-expanded="false">${g.items.length} 版<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>` : ''}${rows(g.items)}</div>`; }).join('') + `<button class="vtog press" id="vtog" aria-expanded="false" aria-controls="vlist">展开<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>`;
  })()}</section>
  <div class="vabp" id="vabp" hidden></div>
  <details class="fnote" id="fnote" hidden><summary><b>Final Mix · 定稿说明</b><span>定稿后修改与费用</span></summary>
    <div class="fnb"><p><b>交付内容</b>混音定稿（Pre-Master）WAV 48kHz / 24bit，供母带制作使用。</p>
    <p><b>定稿后修改</b></p><ul><li>整张专辑交付前，每首可免费微调 1 次（音量、个别字词、效果开关等细节）</li><li>之后的微调：¥200 / 次</li><li>重新混音：¥1,000 / 首</li><li>结构性修改（重新编辑、更换段落、大量编辑等）：¥150 / 小时</li></ul>
    <p><b>工程保留</b>工程文件保留至专辑发行后 6 个月，之后不再保留，届时修改按重新混音计费。</p>
    <p><b>额外导出</b>分轨、伴奏、Acapella、TV Mix 等其他版本：¥150 / 小时。</p></div></details>
  <section class="vlist" id="vlist" hidden></section>
  <div class="vtip" id="vtip" hidden><b>什么是编辑版本？</b><p>编辑版本还没有混音：已经对齐节奏、修正音高、清掉杂音。音色和空间感留到混音再做，所以听起来偏「干」是正常的。</p><p>这一版请重点听：<em>节奏、音高、咬字</em>。</p><button class="press" id="vtipX">知道了，不再提示</button></div>

  <div class="own" id="own" hidden><span id="ownT"></span><button class="press" id="ownPart">＋ 段落</button><button class="press" id="ownTrust">自助领取</button><button class="press" id="ownFinal">最终文件</button><button class="press" id="ownLink">文件链接</button><button class="press" id="ownColors">歌手颜色</button><button class="press" id="ownBpm">测 BPM</button><button class="press" id="ownLyr">歌词</button><button class="press" id="ownShareP" hidden>分享项目</button><button class="press" id="ownDl">⬇ 关</button><button class="press" id="ownWm">水印 开</button><button class="press" id="ownArch">归档</button><button class="press" id="ownShare">分享</button><button class="press" id="ownPick">选择文件</button><input type="file" id="ownFile" multiple accept="audio/*,.m4a,.mp3,.wav,.aif,.aiff" hidden></div>
  <div class="parts" id="parts" hidden></div>
  <div class="wave" id="wave"><canvas></canvas><div class="rng" id="rng" hidden><span></span></div><div class="tip">0:00</div><div class="loading" id="loading">正在加载音频…</div></div>
  <div class="times"><span id="cur">0:00</span><span class="pnow" id="pnow"></span><span id="rem">-${fmt(cur.duration)}</span></div>
  <button class="plyr press" id="plyr" hidden aria-label="打开全屏歌词"><span id="plyrT"></span></button>
  <div class="transport">
    <button class="skip press" id="back" aria-label="后退 5 秒"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5.2 8A8 8 0 1 1 4 12.6"/><path d="M4.6 3.8v4.6h4.6"/><text x="12.4" y="15.7" text-anchor="middle" font-size="8.6" font-weight="700" fill="currentColor" stroke="none">5</text></svg></button>
    <button class="playbtn press" id="play" aria-label="播放" disabled>
      <svg class="pl" viewBox="0 0 24 24"><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.6-6.8c.6-.4.6-1.4 0-1.8L9.6 4.3C8.9 3.9 8 4.4 8 5.2z"/></svg>
      <svg class="pa" viewBox="0 0 24 24"><rect x="6" y="4.5" width="4.2" height="15" rx="1.3"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.3"/></svg>
    </button>
    <button class="skip press" id="fwd" aria-label="前进 5 秒"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18.8 8A8 8 0 1 0 20 12.6"/><path d="M19.4 3.8v4.6h-4.6"/><text x="11.6" y="15.7" text-anchor="middle" font-size="8.6" font-weight="700" fill="currentColor" stroke="none">5</text></svg></button>
    <button class="rpt press" id="rpt" aria-label="循环" aria-pressed="false" title="循环：关 → 列表循环 → 单曲循环"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2.5l3 3-3 3"/><path d="M4 11.5v-1a5 5 0 0 1 5-5h11"/><path d="M7 21.5l-3-3 3-3"/><path d="M20 12.5v1a5 5 0 0 1-5 5H4"/><path class="r1" d="M11.2 10.2l1.3-.8v5.2"/></svg></button>
  </div>
  <div class="wmnote" id="wmNote" hidden>试听版带水印人声，正式版没有</div>
  <div class="loudrow"><button class="loud press" id="loud" aria-pressed="false">响度统一<span id="loudv"></span></button>
    <div class="ab" id="ab"><button class="press on" id="abMix">混音</button><button class="press" id="abRef">REF</button></div>
    <button class="loud press" id="cmp"${V.length < 2 ? ' hidden' : ''}>对比上一版</button><button class="loud press" id="refPick">＋ 加 REF</button><button class="loud press" id="loopBtn" aria-pressed="false">循环</button><button class="loud press" id="snapBtn" aria-pressed="false" title="点波形、设循环都落在小节线上；点段落只循环这一段">吸附</button><button class="loud press" id="mstBtn" aria-pressed="false">数据</button><input type="file" id="refFile" accept="audio/*,.m4a,.mp3,.wav,.aif,.aiff" hidden></div>
  <div class="refname" id="refName" hidden></div>
  <div class="refsw" id="refSw" hidden></div>
  <div class="refx" id="refx" hidden><div class="rxw"><canvas id="refWave"></canvas><i id="refHint">点 REF 波形：从那里开始对比</i></div><div class="rxb"><span id="refPos"></span><button class="press" id="raAdd">记住这个对应</button></div><div class="rxl" id="raList"></div></div>
  <div class="cmpat" id="cmpAt" hidden><span id="cmpAtT"></span><input id="cmpAtIn" inputmode="decimal" autocomplete="off" placeholder="0:40"><button class="press" id="cmpAtGo" type="button">对齐</button></div>
  <section class="mst" id="mst" hidden></section>
  <aside class="plist" id="plist" hidden></aside>
  <section class="fee" id="fee" hidden></section>

  <div class="fdue" id="fdue" hidden></div>
  <div class="finbar" id="finBar" hidden></div>
  <div class="okbar" id="okbar" hidden></div>
  <div class="pnotice" id="pnotice" hidden></div><button class="pnedit press" id="pnedit" hidden></button><button class="vpent press" id="vpEnt" hidden></button>
  <section class="lyr" id="lyr" hidden></section>
  <div class="sect">评论<button class="mename press" id="meName"></button><span class="r" id="tipline">听到想改的地方，直接写</span></div>
  <div class="vfocus" id="vfocus" hidden></div>
  <div class="composer">
    <span class="stamp" id="stamp"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/></svg><span id="stampT" role="button" aria-label="点一下改成一段">0:00</span></span>
    <textarea id="txt" rows="1" placeholder="留下评论…"></textarea>
    <button class="clipb press" id="clipB" type="button" aria-label="附录屏" title="附录屏"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3z"/></svg><span class="cliptip" id="clipTip" hidden>可附录屏说明</span></button>
    <input type="file" id="clipF" accept="video/*,.mp4,.mov,.m4v,.webm" hidden>
    <button class="send" id="add" aria-label="添加评论"><svg viewBox="0 0 24 24"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg></button>
  </div>
  <div class="clipchip" id="clipChip" hidden></div>
  <div class="chips" id="chips"></div>

  <div class="sect">我的评论<span class="n" id="n">0</span></div>
  <div class="group" id="list"></div>
  <div class="empty" id="empty">还没有评论，播放时随时写下来</div>
  <section id="cfb" hidden><div class="sect">客户评论<button class="cgrp press" id="cgrp" aria-pressed="false">按歌手</button><button class="cgrp press" id="cas">助理链接</button><button class="cgrp press" id="copen" aria-pressed="false" hidden>大家可见：关</button><button class="cgrp press" id="call" hidden>全部已读</button><button class="cgrp press" id="chd" hidden></button><span class="r" id="cfn"></span></div><div class="cfcat" id="cfcat" hidden></div><div class="group" id="cfl"></div></section>

  <div class="sect">整体感觉</div>
  <div class="ovt" id="ovtags"></div>
  <textarea class="overall" id="overall" rows="3" placeholder="其他想说的（可选），例如：鼓再有力一点"></textarea>
  <button type="button" class="ovsend" id="ovsend" hidden></button>
  <section class="refs" id="refs" hidden></section>
</main>

<div class="dock">
  <div class="mini" id="mini">
    <button class="mpp press" id="mpp" aria-label="播放/暂停">
      <svg class="pl" viewBox="0 0 24 24"><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.6-6.8c.6-.4.6-1.4 0-1.8L9.6 4.3C8.9 3.9 8 4.4 8 5.2z"/></svg>
      <svg class="pa" viewBox="0 0 24 24"><rect x="6" y="4.5" width="4.2" height="15" rx="1.3"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.3"/></svg>
    </button>
    <div class="mbody"><div class="mrow"><span class="mt" id="mt">${esc(S.title)} · ${esc(cur.ver)}</span><span class="mtime" id="mtime">0:00</span></div><div class="mly" id="mly"></div><div class="mbar" id="mbar"><i id="mfill"></i></div></div>
  </div>
  <button class="cta" id="cta"><svg viewBox="0 0 24 24"><path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5 21 3z"/></svg><span id="ctaT">发送给刀大厨</span><span class="badge" id="badge">0</span></button></div>
<div class="hud" id="hud"></div>
<audio id="a" preload="auto"></audio>`;

const a = $('#a');
let PUSH = '', WK = '', notes = [], locked = null;
// 刀大厨对评论的回复 / 完成标记：键 = 版本|时间点(0.1 秒)|内容
let REPLIES = new Map();
let MSGS = [];   // 评论下的对话 [{ ver, t, m, who: 'c'|'o', text, ts }]
let ONOTES = [];   // 刀大厨自己的评论（歌手端显示，来自 /cr）
let FBQ = {};   // 各版本最后一次有新意见的时间（来自 /cr，自己刚写的当场更新）
let FBV = null;   // 各版本有没有人写过意见（来自 /cr）：2 = 别人写的还在，1 = 写过；null = 还没读到，先不显示自动确认倒计时
let OTHERS = [], othersSeen = new Set();   // 开了「大家可见」的歌：其他人的评论（只读，来自 /cr）
const IS_OWNER = !!store.get('insights:key');
// 你自己的设备：客户意见先藏着，到首尔 2027-01-03 09:00 自动恢复（Insights 铃铛里也能提前恢复）。客户和助理没有看板钥匙，永远不受影响
const HUSH_UNTIL = Date.parse('2027-01-03T09:00:00+09:00');   // 和 insights/hush.js 一致
const hushNow = () => { const v = store.get('insights:hush'); return !!(store.get('insights:key') || window.__cuKey) && (v === 'keep' || (v !== '0' && Date.now() < HUSH_UNTIL)); };
let HUSH = hushNow(), fbAsked = false;
const DL = S.dl || { on: 0, wm: 1 };   // on 允许客户下载（下载的是原文件）；wm 客户播放时叠合唱水印防内录（见下面「播放水印」）
if (!IS_OWNER) document.documentElement.classList.add('cli');
// 助理（服务端认出助理钥匙才给 S.helper）：不显示费用、下载、确认这一版、最终文件
if (!IS_OWNER && S.helper) document.documentElement.classList.add('asst');   // 客户页：不显示响度统一、数据、快捷评论这些
const rk = (ver, t, m) => ver + '|' + (Math.round(t * 10) / 10) + '|' + m;
const API_BASE = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : 'https://stats.cumusic.work';

/* ───────── 加解密 ───────── */
const OPEN = 'cu-open';   // 不设密码的歌用这个公开口令加密
async function keyFor(pw, salt = S.salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw || OPEN), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: ub64(salt), iterations: S.iter, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
}
const open = (key, u8) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8.subarray(0, 12) }, key, u8.subarray(12));
// 先当这首歌的密码试；不对再当项目密码试，用项目密钥解出这首歌自己的密码
const PJ_KEY = S.project ? 'review:pj:' + S.project.slug : '';
async function songKey(pw) {
  let key = await keyFor(pw);
  try { await open(key, ub64(S.check)); return { key, pw }; } catch (e) {}
  const P = S.project; if (!P || !P.wrap || !P.salt) throw new Error('pw');
  const pk = await keyFor(pw, P.salt);
  await open(pk, ub64(P.check));
  const spw = new TextDecoder().decode(await open(pk, ub64(P.wrap)));
  key = await keyFor(spw); await open(key, ub64(S.check));
  store.set(PJ_KEY, pw);
  return { key, pw: spw };
}

/* ───────── 歌名：第一次输密码时先是模糊的，每输一位清楚一点；密码对了、模糊收到 0 直接清晰（不再闪乱码） ─────────
   记住过密码的设备再打开，歌名直接清晰显示，不做这些效果 */
const scr = (() => {
  const el = document.getElementById('lt'), first = !store.get(PW_KEY);
  el.textContent = S.title || 'CU MUSIC';   // 没解锁：服务端不给歌名，先放公司名
  const blur = px => el.style.setProperty('--b', px + 'px');
  if (first) { el.classList.add('bl'); blur(12); }
  const nudge = () => { el.classList.remove('nd'); void el.offsetWidth; el.classList.add('nd'); };
  return {
    level(n) { if (first) { blur([12, 9, 6, 4, 3][n] ?? 3); nudge(); } },
    fail() { if (first) { blur(12); nudge(); } },
    decode() {   // 纯模糊：密码对了，模糊在 0.4 秒内收到 0，歌名直接清晰，不再闪乱码
      if (!first) return Promise.resolve();
      blur(0); el.removeAttribute('aria-label');
      return new Promise(done => setTimeout(() => { el.classList.remove('bl'); done(); }, 420));
    },
  };
})();

/* ───────── 解锁 ───────── */
const pin = $('#pin'), dots = [...document.querySelectorAll('#dots i')];
const focusPin = () => pin.focus({ preventScroll: true });
$('#dots').onclick = focusPin; $('#lock').onclick = focusPin;
// 欢迎页封面：有封面就在 C 标上淡入（图片解码好才开始，不会半张半张地出），背后铺一层很淡的封面模糊光；没封面保持原样
// 先只铺背后的光，封面等 O 填满后从 O 的圆心里长出来（coverIn，和歌名解码同时走，不多等）
let coverIn = async () => {};
if (S.cover) (() => {
  const L = $('#lock'), art = L.querySelector('.art'), cv = document.createElement('div'), bg = document.createElement('div');
  cv.className = 'lcv'; bg.className = 'lbg'; art.appendChild(cv); L.prepend(bg);
  const im = new Image(); im.decoding = 'async'; im.src = API_BASE + S.cover;
  const ready = (im.decode ? im.decode() : new Promise((ok, no) => { im.onload = ok; im.onerror = no; })).then(() => {
    if (!L.isConnected || L.classList.contains('leaving')) return;
    const u = 'url("' + im.src + '")'; cv.style.backgroundImage = u; bg.style.backgroundImage = u;
    next(() => next(() => L.classList.add('hascv'))); return true;
  }).catch(() => {});
  coverIn = async () => {
    const ok = await Promise.race([ready, new Promise(r => setTimeout(r, 600))]);   // 封面还没下好最多等 0.6 秒，等不到就按没封面进
    if (!ok || !L.isConnected) return;
    void cv.offsetWidth; art.classList.add('cv'); await new Promise(r => setTimeout(r, 830)); cv.classList.add('set');
  };
})();
// 手机键盘弹出时，iOS 不会缩小 fixed 的解锁页，密码点会被键盘挡住：跟着可见区域缩，内容整体上移
if (window.visualViewport) {
  const vv = window.visualViewport;
  const fit = () => {
    const L = document.getElementById('lock'); if (!L) return;
    const kb = vv.height < window.innerHeight - 120;
    L.classList.toggle('kb', kb);
    // 一直用像素值写高度，这样键盘升降时 CSS 过渡才能生效（auto 和 px 之间不会有动画）
    L.style.bottom = 'auto'; L.style.height = vv.height + 'px'; L.style.top = vv.offsetTop + 'px';
  };
  vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
}
pin.addEventListener('input', () => {
  pin.value = pin.value.replace(/\D/g, '').slice(0, 4);
  dots.forEach((d, i) => d.classList.toggle('on', i < pin.value.length));
  scr.level(pin.value.length);   // 每输一位，模糊少一点
  $('#ask').classList.remove('err'); $('#ask').textContent = '输入密码收听';
  if (pin.value.length === 4) tryUnlock(pin.value, true);
});
// 解锁页拿到的是不带歌名、报价的数据：密码在本机验证通过后，带着它读一次完整数据，歌名出来，再刷新进播放页
const minePws = () => [store.get(PW_KEY), PJ_KEY && store.get(PJ_KEY), PJ_KEY && store.get(PJ_KEY + ':last')];
async function openLocked(pw, spw) {
  let j = null; try { j = await window.cuRead(SONG_LIVE.url, [spw, pw], SONG_LIVE.hd); } catch (e) {}
  if (!j || !j.ok || !j.song || j.song.locked) {   // 密码是对的，只是没读到：不删记住的密码
    $('#lock').classList.remove('busy'); noQuick(); pin.value = ''; dots.forEach(x => x.classList.remove('on')); scr.fail();
    $('#ask').textContent = '网络不稳，请再输一次密码'; $('#ask').classList.add('err'); return;
  }
  store.set(PW_KEY, spw); if (PJ_KEY && pw) store.set(PJ_KEY + ':last', pw); accessPing(1);
  if (store.get(PW_KEY) !== spw) try { history.replaceState({ ...(history.state || {}), cupw: spw }, ''); } catch (e) {}
  const lt = $('#lt'); lt.textContent = j.song.title; document.title = j.song.title;
  if (!QUICK) { splash(); if (j.song.artist) { const by = $('#by'); by.classList.add('hi'); by.textContent = '欢迎，' + j.song.artist; }
    await new Promise(r => setTimeout(r, 650)); await Promise.all([scr.decode(), coverIn()]); await new Promise(r => setTimeout(r, 250)); }
  if (!PRE) try { sessionStorage.setItem('review:quick', JSON.stringify({ s: S.slug, play: QUICK_PLAY, sid, y: 0 })); } catch (e) {}
  document.body.style.transition = 'opacity .16s'; document.body.style.opacity = '0'; setTimeout(() => location.reload(), 170);
}
async function tryUnlock(pw, typed) {
  $('#lock').classList.add('busy'); pin.blur();
  try {
    const { key, pw: spw } = await songKey(pw);           // 密码错会在这里抛错
    if (S.locked) return await openLocked(pw, spw);
    store.set(PW_KEY, spw); if (PJ_KEY && pw) store.set(PJ_KEY + ':last', pw); accessPing(1);   // 同项目切到下一首时先试这个
    document.title = S.title;
    // S.token（微信推送钥匙）不再解：2026-12-18 起不发微信
    if (S.wkey) WK = new TextDecoder().decode(await open(key, ub64(S.wkey)));
    try { refsUi(); } catch (e) {}
    try { ovUi(); } catch (e) {}   // 钥匙解出来了：「发送给刀大厨」现在才知道能不能显示
    if (WK && apAdopted && myName) { apAdopted = false; fetch(API_BASE + '/lself', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k: WK, slug: S.slug, lid, name: myName }) }).catch(() => {}); }
    if (QUICK) { enterApp(true); loadAudio(key); clientFb(); ownerTools(); loadReplies(); lyrInit(key); quickRestore(); return; }
    splash();
    if (S.artist) { const by = $('#by'); by.classList.add('hi'); by.textContent = '欢迎，' + S.artist; }
    const minWait = new Promise(r => setTimeout(r, typed ? 900 : 650));
    await Promise.all([loadAudio(key), minWait]);
    await Promise.all([scr.decode(), coverIn()]);   // 进入前一刻才解出歌名，解完马上进
    enterApp();
    clientFb();
    ownerTools();
    loadReplies();
    lyrInit(key);
  } catch (e) {
    $('#lock').classList.remove('busy');
    store.del(PW_KEY);
    if (!typed && tries.length) return tryUnlock(tries.shift(), false);
    noQuick();   // 自动解锁都没成：露出解锁页让客户输密码   // 记住的密码不对（比如项目改过密码）：换下一个记住的试
    scr.fail();
    if (typed) {
      $('#ask').textContent = '密码不对，再试一次'; $('#ask').classList.add('err');
      const d = $('#dots'); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake');
      if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
    }
    setTimeout(() => { pin.value = ''; dots.forEach(x => x.classList.remove('on')); focusPin(); }, typed ? 420 : 0);
  }
}
function splash() {
  const L = $('#lock'); L.classList.remove('busy'); L.classList.add('splash');
}
function prefetchOthers() {
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  // 离当前版本越近越先：下载（或读本地缓存）+ 解密成可以直接播的音频，切版本不用等
  const order = V.map((v, i) => i).filter(i => i !== vi).sort((x, y) => Math.abs(x - vi) - Math.abs(y - vi) || y - x).slice(0, 6);
  (async () => { for (const i of order) { try { await fetchVersion(i); } catch (e) {} } })();
}
// 项目封面：页头那块方形封面换成项目的封面图
if (S.cover) { const art = document.querySelector('#app .head .art'); if (art) art.style.backgroundImage = 'url(' + API_BASE + S.cover + ')'; }
if (S.cover) { const sc = document.createElement('script'); sc.src = '../tint.js?v=20261114a'; sc.onload = () => window.cuTint(API_BASE + S.cover); document.head.appendChild(sc); }
/* ───────── 费用：每位歌手自己选人声制作和音频编辑，点「确定」；每人各付各的，定金 / 尾款各一半。收了这个人的定金，他的选择就锁定 ───────── */
let Q = S.quote || null, feeOpen = null, feeOwner = null, feeOwnerP = null;
const yuan = n => '¥' + n.toLocaleString('en-US');
// 定金比例按金额分档，和价格页一致：¥500 以下 80%、¥500–1000 70%、¥1000 以上 50%（费用单里单独定了定金的以单独的为准）
const depOf = t => Q && Q.half ? Math.round(t / 2) : Math.ceil(t * (t < 500 ? .8 : t < 1000 ? .7 : .5));   // Q.half：分档之前开的费用单，定金仍然对半
const hasFix = p => p.fix !== undefined && p.fix !== null;   // 单独报价（例如只做母带），不按菜单选
const pPrice = p => hasFix(p) ? p.fix : Q.menu.base + Q.menu.vocal[p.v][1] + Q.menu.edit[p.e][1];
// 每位还没付的钱（没收的定金 + 没收的尾款）；没填费用单就是空
const oweList = () => Q ? Q.people.map(p => { const t = pPrice(p), d = Math.min(t, p.da ?? depOf(t)); return { n: p.n, a: (p.dep ? 0 : d) + (p.fin ? 0 : t - d) }; }).filter(x => x.a > 0) : [];
// 母带阶段（有母带版本或已进入交付结算）还没结清：确认按钮上方直接写出要付的金额，不用你再催
function renderDue() {
  const el = $('#fdue'), g = S.prog || {};
  const on = Q && (V.some(v => stageOf(v) === 'master') || g.s === 8) && g.s !== 5;
  const owe = on ? oweList() : [];
  el.hidden = !owe.length; if (!owe.length) { el.innerHTML = ''; return; }
  const sum = owe.reduce((s, x) => s + x.a, 0);
  el.innerHTML = '<div class="fdt"><span>尾款待付</span><b>' + yuan(sum) + '</b></div>'
    + (owe.length > 1 ? '<div class="fdp">' + owe.map(x => '<span>' + esc(x.n) + ' ' + yuan(x.a) + '</span>').join('') + '</div>' : '')
    + '<div class="fds">结清后发送最终母带文件</div>';
}
// 报价单里「主唱 1 +¥758」这类分账行：feat 合作不分账时用开关藏起来。备注开头加「~」表示已隐藏，原文保留，随时能开回来
const SPLIT_RE = /^主唱\s*\d+\s*[+\-−]?¥[\d,]+$/;
const noteRaw = () => String(Q && Q.note || '').replace(/^~/, '');
const splitOff = () => String(Q && Q.note || '').startsWith('~');
const hasSplit = () => noteRaw().split('。')[0].split(/，\s*/).some(s => SPLIT_RE.test(s.trim()));
const noteShown = () => { if (!splitOff()) return noteRaw();
  const [head, ...rest] = noteRaw().split('。'); return [head.split(/，\s*/).filter(s => !SPLIT_RE.test(s.trim())).join('，'), ...rest].filter(Boolean).join('。'); };
function renderFee() {
  renderDue();
  const el = $('#fee'); if (!Q) { el.hidden = true; el.innerHTML = ''; return; }
  const half = p => { const t = pPrice(p), d = Math.min(t, p.da ?? depOf(t)); return [d, t - d]; };
  const total = Q.people.reduce((s, p) => s + pPrice(p), 0), n = Q.people.length;
  const got = Q.people.reduce((s, p) => { const [d, f] = half(p); return s + (p.dep ? d : 0) + (p.fin ? f : 0); }, 0);
  const done = Q.people.filter(p => p.ok).length, paid = Q.people.filter(p => p.dep).length;
  if (feeOpen === null) feeOpen = done < n;
  const st = Q.people.every(p => p.fin) ? '已结清' : '已确认 ' + done + ' / ' + n + ' 位' + (paid ? ' · 定金已收 ' + paid + ' 位' : '');
  const opt = (k, i, j, lk) => Q.menu[k].map((o, x) => `<button class="fo${x === j ? ' on' : ''}" data-k="${k}" data-i="${i}" data-x="${x}"${lk ? ' disabled' : ''}>${esc(o[0])}${o[1] ? `<i>+${o[1]}</i>` : ''}</button>`).join('');
  // 确定了就可以付这个人的定金，不用等别人；定金收了再显示尾款
  const pay = p => { const [d, f] = half(p);
    const dc = p.dep ? 'on' : p.ok ? 'due' : '', fc = p.fin ? 'on' : p.dep ? 'due' : '';
    return `<div class="fpay"><span class="${dc}">定金 ${yuan(d)}${p.dep ? ' · 已收' : p.ok ? ' · 待付' : ''}</span><span class="${fc}">尾款 ${yuan(f)}${p.fin ? ' · 已收' : p.dep ? ' · 交付时付' : ''}</span></div>`; };
  const desc = o => o[2] ? `<div class="fd">${esc(o[2])}</div>` : '';
  el.hidden = false; el.classList.toggle('open', feeOpen);
  el.innerHTML = `<button class="fh press" id="feeH"><span>费用</span><b>${yuan(total)}</b><em>${st}</em><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button><div class="fb">`
    + Q.people.map((p, i) => hasFix(p) ? `<div class="fp ok"><div class="fn"><b>${esc(p.n)}</b><span>${yuan(pPrice(p))}</span></div>${pay(p)}
      <div class="fl">服务</div><div class="fg"><span class="fo on">${esc(p.fixn)}</span></div>${feeOwnerP ? feeOwnerP(p, i) : ''}</div>`
      : `<div class="fp${p.ok ? ' ok' : ''}"><div class="fn"><b>${esc(p.n)}</b><span>${yuan(pPrice(p))}</span></div>${pay(p)}
      <div class="fl">人声制作</div><div class="fg">${opt('vocal', i, p.v, p.dep)}</div>${desc(Q.menu.vocal[p.v])}
      <div class="fl">音频编辑</div><div class="fg">${opt('edit', i, p.e, p.dep)}</div>${desc(Q.menu.edit[p.e])}
      ${p.dep ? '' : `<button class="fok press" data-ok="${i}"${p.ok ? ' disabled' : ''}>${p.ok ? '已确定 ✓' : '确定'}</button>`}${feeOwnerP ? feeOwnerP(p, i) : ''}</div>`).join('')
    + `<div class="ft">${Q.people.every(hasFix) ? '' : `<div><span>基础混音</span><b>${yuan(Q.menu.base)} / 人</b></div><div><span>每人定金（开工）/ 尾款（交付）</span><b>${Q.half ? '各一半' : '金额越小定金越高'}</b></div>`}<div><span>合计</span><b>${yuan(total)}</b></div>${got ? `<div><span>已收</span><b>${yuan(got)}</b></div>` : ''}</div>`
    + (noteShown() ? `<div class="fnote">${esc(noteShown())}</div>` : '') + `<a class="fx" href="https://cumusic.work/chefdao/price" target="_blank" rel="noopener">价格明细 ›</a>`
    + (feeOwner ? feeOwner(total) : '') + '</div>';
}
/* 费用单存成图片（你自己的设备）：画成一张竖图，电脑上复制到剪贴板直接去微信粘贴，手机上走系统分享 */
function feeCanvas(qr) {
  // 黑底米白细字、发丝线、中英双语，只用薄荷绿一个强调色；还有钱没付时下面带收款码
  const W = 1080, P = 80, R = W - P, F = 'Inter,-apple-system,"PingFang SC","Hiragino Sans GB","Noto Sans SC",sans-serif', M = '"IBM Plex Mono","SF Mono",Menlo,"PingFang SC",monospace';
  const C = { bg: '#0e0e0f', fg: '#eeede9', dim: 'rgba(238,237,233,.6)', faint: 'rgba(238,237,233,.4)', line: 'rgba(238,237,233,.16)', mint: '#9cc9b2', ink: '#0e1a14' };
  const cv = document.createElement('canvas'), x = cv.getContext('2d');
  const font = (s, w, fam) => { x.font = (w || 300) + ' ' + s + 'px ' + (fam || F); };
  const text = (t, px, py, s, w, col, o) => { o = o || {}; font(s, w, o.mono ? M : F); x.fillStyle = col; if ('letterSpacing' in x) x.letterSpacing = (o.ls || 0) + 'px';
    x.textAlign = o.right ? 'right' : 'left'; x.fillText(t, px, py); const tw = x.measureText(t).width; x.textAlign = 'left'; if ('letterSpacing' in x) x.letterSpacing = '0px'; return tw; };
  const wrap = (t, s, w, max) => { font(s, w); const out = []; let cur = '';
    for (const ch of String(t)) { if (x.measureText(cur + ch).width > max && cur) { out.push(cur); cur = ch; } else cur += ch; } if (cur) out.push(cur); return out; };
  const half = p => { const t = pPrice(p), d = Math.min(t, p.da ?? depOf(t)); return [d, t - d]; };
  const total = Q.people.reduce((s, p) => s + pPrice(p), 0);
  // 明细：报价单那串「项目 +¥金额，……。预计交付 …」拆成一行一项，金额靠右
  const [itemsTxt, ...restTxt] = noteShown().split(/。/);
  const items = itemsTxt ? itemsTxt.split(/，\s*/).filter(Boolean).map(s => { const m = /^(.*?)\s*([+\-−]?¥[\d,]+)$/.exec(s.trim()); return m ? [m[1], m[2].replace('-', '−')] : [s.trim(), '']; }) : [];
  // 加减到合计之后的行是每位歌手的分摊（主唱 1、主唱 2），单独列在「每位」下面，不带加号
  let run = 0, cut = -1; items.forEach(([, a], i) => { if (cut >= 0 || !a) return; const v = +a.replace(/[^\d]/g, ''); run += a[0] === '−' ? -v : v; if (run === total && i < items.length - 1) cut = i + 1; });
  const shares = cut >= 0 ? items.splice(cut).map(([n, a]) => [n, a.replace(/^\+/, '')]) : [];
  const extra = restTxt.join('。').trim();
  const ops = []; let y = P;   // 先排版记下每一步，算出总高度再画
  const add = (h, f) => { const y0 = y; if (f) ops.push(() => f(y0)); y += h; };
  const rule = () => add(1, y0 => { x.fillStyle = C.line; x.fillRect(P, y0, R - P, 1); });
  const label = (zh, en) => add(70, y0 => { const w = text(zh, P, y0 + 48, 24, 400, C.dim); text(en, P + w + 16, y0 + 48, 19, 400, C.faint, { mono: 1, ls: 3 }); });
  const row = (n, a, col) => { const ls = wrap(n, 30, 300, R - P - 220); add(22); ls.forEach((l, k) => add(44, y0 => { text(l, P, y0 + 32, 30, 300, C.fg); if (!k && a) text(a, R, y0 + 32, 32, 300, col || C.fg, { right: 1 }); })); add(22); rule(); };
  add(40, y0 => { x.fillStyle = C.mint; x.beginPath(); x.arc(P + 6, y0 + 17, 6, 0, 7); x.fill(); text('CHEFDAO AUDIO', P + 26, y0 + 24, 20, 500, C.dim, { mono: 1, ls: 4 }); text('费用单 · ' + new Date().getFullYear(), R, y0 + 24, 20, 400, C.dim, { mono: 1, ls: 3, right: 1 }); });
  add(56);
  wrap(S.title || '费用单', 88, 200, R - P).forEach(l => add(106, y0 => text(l, P, y0 + 84, 88, 200, C.fg)));
  if (S.artist) add(52, y0 => text(S.artist, P, y0 + 38, 30, 300, C.dim));
  add(48); rule();
  Q.people.forEach(p => {
    const [d, f] = half(p), svc = hasFix(p) ? p.fixn : Q.menu.vocal[p.v][0] + ' / ' + Q.menu.edit[p.e][0];
    add(32);
    add(56, y0 => { text(p.n, P, y0 + 40, 38, 400, C.fg); text(yuan(pPrice(p)), R, y0 + 42, 48, 200, C.fg, { right: 1 }); });
    wrap(svc, 28, 300, R - P).forEach(l => add(42, y0 => text(l, P, y0 + 30, 28, 300, C.dim)));
    add(24);
    // 定金待付用唯一一块实心薄荷绿，收过的变成薄荷描边；尾款只描细边
    add(62, y0 => {
      const pill = (t, px, hot, done) => { font(26, 400); const w = x.measureText(t).width + 48; x.beginPath(); x.roundRect(px + .5, y0 + .5, w, 58, 29);
        if (hot) { x.fillStyle = C.mint; x.fill(); } else { x.strokeStyle = done ? C.mint : C.line; x.lineWidth = 1; x.stroke(); }
        text(t, px + 24, y0 + 39, 26, hot ? 500 : 300, hot ? C.ink : done ? C.mint : C.dim); return px + w + 16; };
      const nx = pill('定金 ' + yuan(d) + (p.dep ? ' · 已收' : ' · 待付'), P, !p.dep, p.dep);
      pill('尾款 ' + yuan(f) + (p.fin ? ' · 已收' : ' · 交付时付'), nx, false, p.fin);
    });
    add(36); rule();
  });
  if (items.length) { add(24); label('明细', 'DETAILS'); rule(); items.forEach(([n, a]) => row(n, a, a[0] === '−' ? C.mint : C.fg)); }
  if (shares.length) { add(24); label('每位', 'PER ARTIST'); rule(); shares.forEach(([n, a]) => row(n, a)); }
  add(40);
  add(104, y0 => { const w = text('合计', P, y0 + 76, 30, 400, C.fg); text('TOTAL', P + w + 16, y0 + 76, 19, 400, C.faint, { mono: 1, ls: 3 }); text(yuan(total), R, y0 + 84, 92, 200, C.fg, { right: 1 }); });
  const owe = Q.people.reduce((s, p) => { const [d] = half(p); return s + (p.dep ? 0 : d); }, 0);
  if (extra) wrap(extra, 28, 300, R - P).forEach(l => add(44, y0 => text(l, P, y0 + 32, 28, 300, C.dim)));
  // 先收定金；定金都收齐了还欠尾款，就写尾款
  const bal = Q.people.reduce((s, p) => { const [, f] = half(p); return s + (p.fin ? 0 : f); }, 0), due = owe || bal;
  if (due) {
    add(40); rule(); add(32);
    add(56, y0 => { text(owe ? '开工前请付定金' : '应付尾款', P, y0 + 40, 32, 400, C.mint); text(yuan(due), R, y0 + 44, 48, 300, C.mint, { right: 1 }); });
    if (qr) { const qw = 680, qh = Math.round(qw * qr.height / qr.width), qx = (W - qw) / 2;
      add(32);
      add(qh, y0 => { x.save(); x.beginPath(); x.roundRect(qx, y0, qw, qh, 28); x.clip(); x.drawImage(qr, qx, y0, qw, qh); x.restore(); });
      add(60, y0 => { x.textAlign = 'center'; font(24, 300); x.fillStyle = C.dim; x.fillText('微信或支付宝扫码付款', W / 2, y0 + 44); x.textAlign = 'left'; });
    }
  }
  add(72);
  add(34, y0 => { const d = new Date(); text('cumusic.work/chefdao/price', P, y0 + 24, 19, 400, C.faint, { mono: 1, ls: 2 }); text(d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate(), R, y0 + 24, 19, 400, C.faint, { mono: 1, ls: 2, right: 1 }); });
  y += P - 12;
  cv.width = W; cv.height = Math.max(y, 1440);   // 至少 3:4，短单子下面留白
  const H = cv.height; x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
  x.textBaseline = 'alphabetic'; ops.forEach(f => f());
  return cv;
}
async function feeImage() {
  if (!Q) return;
  const name = ((S.title || '费用单') + ' 费用单.png').replace(/[\\/:*?"<>|]/g, '_');
  // 收款码先载入再画；载入失败就出不带码的图。整段包成 Promise，电脑复制到剪贴板时仍算这次点击
  const blobP = new Promise(ok => { const im = new Image(); im.onload = () => feeCanvas(im).toBlob(ok, 'image/png'); im.onerror = () => feeCanvas().toBlob(ok, 'image/png'); im.src = '../pay.jpg?v=20261115a'; });
  try {
    if (matchMedia('(pointer:coarse)').matches) { const f = new File([await blobP], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } }
    else if (navigator.clipboard && window.ClipboardItem) { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobP })]); hud('费用单图片已复制，去微信直接粘贴', 3200); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const u = URL.createObjectURL(await blobP), a2 = document.createElement('a'); a2.href = u; a2.download = name; document.body.appendChild(a2); a2.click(); a2.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); hud('费用单图片已保存', 2600);
}
/* 定金提醒（客户设备）：费用已确定、定金还没收，进页面时弹一次收款码；每次打开页面提醒一次，点了「已付定金」就不再弹 */
// 自动弹窗排队：首次引导（tour.js）→ 新版本 / 评论动态 → 定金提示。引导、填艺名、全屏没结束前都先不弹，免得叠在一起。8 秒还没见到 tour.js 的状态就当它没加载成功
function afterTour(fn, busy) {
  const t0 = Date.now(); let held = false;
  (function wait() {
    const st = window.cuTourState;
    if (window.cuPlPending || document.querySelector('#nameGate,#lyfs,#plfs') || st === 'wait' || st === 'on' || (!st && Date.now() - t0 < 8000) || (busy && busy())) { held = true; return setTimeout(wait, 300); }
    if (held) { held = false; return setTimeout(wait, 800); }
    fn();
  })();
}
function depAsk() {
  if (IS_OWNER || !Q || S.helper || document.getElementById('paySheet')) return;
  const due = Q.people.filter(p => p.ok && !p.dep && !p.fin).map(p => { const t = pPrice(p); return { n: p.n, a: Math.min(t, p.da ?? depOf(t)) }; });
  const sum = due.reduce((s, d) => s + d.a, 0), k = 'dep:told:' + S.slug + ':' + sum;
  if (!sum || store.get(k)) return;
  try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) {}
  const el = document.createElement('div'); el.id = 'paySheet'; el.className = 'dep';
  el.innerHTML = '<div class="pbox"><b>定金待付</b><p class="pthx">定金到账后安排排期</p><div class="pamt"><span>定金</span><b>' + yuan(sum) + '</b></div>'
    + (due.length > 1 ? '<div class="pdim">' + due.map(x => esc(x.n) + ' ' + yuan(x.a)).join(' · ') + '</div>' : '')
    + '<img src="../pay.jpg?v=20261115a" alt="微信 / 支付宝收款码"><p class="dim">保存图片后，用微信或支付宝扫一扫</p><button class="press psv" id="paySave">保存收款码</button><button class="press pgo" id="payGo">已付定金</button><button class="press pno" id="payX">稍后再说</button></div>';
  document.body.appendChild(el);
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 220); };
  el.onclick = e => { if (e.target === el) close(); };
  $('#payX').onclick = close;
  $('#paySave').onclick = async () => {
    try { const blob = await (await fetch('../pay.jpg?v=20261115a')).blob(), f = new File([blob], '刀大厨收款码.jpg', { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
      const u = URL.createObjectURL(blob), a2 = document.createElement('a'); a2.href = u; a2.download = '刀大厨收款码.jpg'; document.body.appendChild(a2); a2.click(); a2.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); hud('收款码已保存', 2500);
    } catch (e) { if (e && e.name === 'AbortError') return; hud('没保存成功，长按图片也可以保存', 3500); } };
  $('#payGo').onclick = () => {
    store.set(k, '1');
    beacon('💰 ' + meLabel().slice(0, 8) + ' 点了已付定金', yuan(sum) + '，核对到账后在费用单点「定金已收」\n《' + S.title + '》');
    const bx = el.querySelector('.pbox'); bx.classList.add('swap');
    bx.innerHTML = '<b>已记录</b><p>确认到账后安排排期。</p><button class="press pno" id="payX2">关闭</button>'; $('#payX2').onclick = close;
  };
}
$('#fee').addEventListener('click', async e => {
  if (e.target.closest('#feeH')) { feeOpen = !feeOpen; return renderFee(); }
  const o = e.target.closest('.fo');
  if (o && !Q.people[+o.dataset.i].dep) { const p = Q.people[+o.dataset.i]; p[o.dataset.k === 'vocal' ? 'v' : 'e'] = +o.dataset.x; p.ok = false; return renderFee(); }
  const ok = e.target.closest('[data-ok]'); if (!ok || !WK) return;
  const i = +ok.dataset.ok, p = Q.people[i]; ok.disabled = true; ok.textContent = '保存中…';
  try {
    const j = await (await fetch(API_BASE + '/qpick', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k: WK, slug: S.slug, i, v: p.v, e: p.e }) })).json();
    if (j.quote) Q = j.quote;
    if (j.ok) beacon('🧾 ' + meLabel().slice(0, 8) + ' 确认费用', p.n + '：' + Q.menu.vocal[p.v][0] + ' / ' + Q.menu.edit[p.e][0] + ' · ' + yuan(pPrice(p)) + '\n《' + S.title + '》');
  } catch (err) {}
  renderFee();
});
// 播放列表：同一个项目里的其他曲目（cypher 一首接一首），点了直接切过去（项目密码记着，不用再输）
let PL = null;   // 项目曲目（项目顺序），全屏歌词的上一首 / 下一首用
// 上一首 / 下一首：有连播队列按队列，否则按项目曲目顺序；fs：切过去后接着开全屏歌词
function trackAt(d) {
  let q = null; try { q = JSON.parse(sessionStorage.getItem('review:queue') || 'null'); } catch (e) {}
  const list = q && Array.isArray(q.list) && q.list.some(x => x.s === S.slug) ? q.list.map(x => ({ slug: x.s, url: x.u, title: x.t })) : PL;
  if (!list) return null; const i = list.findIndex(x => x.slug === S.slug); if (i < 0) return null;
  const t = list[i + d]; if (!t) return null;
  const full = PL && PL.find(x => x.slug === t.slug); return full || t;
}
function goTrack(d, fs) { const t = trackAt(d); if (t) openTrack(t, !a.paused || a.ended || !!fs, fs); }
// 切到另一首：在外壳里交给外壳（预载好的直接换上，不刷新）；不在外壳里才整页跳转
function openTrack(t, play, fs) {
  try { sessionStorage.setItem('review:quick', JSON.stringify({ s: t.slug, play: !!play, fs: !!fs })); } catch (e) { return; }
  const u = new URL(t.url, location.href);
  if (SHELL) { try { a.pause(); SHELL.cuNav(u.href, true, { replace: true, play: !!play, fs: !!fs, slug: t.slug }); return; } catch (e) {} }
  document.body.style.transition = 'opacity .14s'; document.body.style.opacity = '0';
  setTimeout(() => { if (u.pathname === location.pathname) { location.hash = u.hash; location.reload(); } else location.href = u.pathname + u.hash; }, 150);
}
// 提前把下一首交给外壳在后台开好（列表循环到最后一首时预载第一首）
function preloadNext() {
  if (PRE || !SHELL || !SHELL.cuPreload) return;
  const t = trackAt(1) || (RPT === 'all' && PL && PL[0] && PL[0].slug !== S.slug ? PL[0] : null);
  if (t) try { SHELL.cuPreload(new URL(t.url, location.href).href); } catch (e) {}
}
function fsNav() {   // 全屏里的切歌按钮和「下一首」提示（项目里有多首歌时）
  const f = $('#plfs') || $('#lyfs'); if (!f) return;
  const pv = trackAt(-1), nx = trackAt(1);
  f.querySelector('.fpv').disabled = !pv; f.querySelector('.fnx').disabled = !nx;
  f.classList.toggle('notrk', !pv && !nx);   // 单曲：两个切歌键都不要；专辑第一 / 最后一首：留着变淡的那一个，播放键才在正中
  const up = f.querySelector('.fup'); up.hidden = !nx; if (nx) up.querySelector('b').textContent = nx.title || '';
}
async function loadPlaylist() {
  if (!S.project) return;
  window.cuPlPending = true;   // 艺名弹窗要等歌单读回来才决定弹不弹，首次引导（tour.js）先等着
  try {
    const j = await window.cuRead(API_BASE + '/pj?s=' + S.project.slug + '&tok=' + (store.get('review:tok') || ''), minePws(), store.get('insights:key') ? { Authorization: 'Bearer ' + store.get('insights:key') } : {});   // 你自己的设备带上管理密钥，申请制项目不用批准自己也能看到列表
    const T = j.ok ? j.project.tracks.filter(t => !t.locked) : []; if (T.length < 2) return;   // 没对你开放的曲目不进列表
    PL = T; fsNav(); setTimeout(preloadNext, 2500);
    askName(new Set(T.flatMap(t => String(t.artist || '').split(/[、,，\/&]/).map(x => x.trim()).filter(Boolean))).size > 1);
    const el = $('#plist');
    // 本曲歌手的歌排最前（当前这首置顶），其他歌手的放后面；没标歌手就按项目顺序
    const names = String(S.artist || '').split(/[、,，\/]/).map(x => x.trim().toLowerCase()).filter(Boolean);
    const same = t => names.length && String(t.artist || '').split(/[、,，\/]/).some(x => names.includes(x.trim().toLowerCase()));
    const row = (t, i) => `<a class="pli press${t.slug === S.slug ? ' on' : ''}" href="${esc(t.url)}" data-s="${esc(t.slug)}">
      <span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${esc(t.title)}${t.artist ? `<i>${esc(t.artist)}</i>` : ''}</span><span class="m">${fmt(t.dur)}</span></a>`;
    const idx = new Map(T.map((t, i) => [t, i])), mine = names.length ? T.filter(same) : [], rest = names.length ? T.filter(t => !same(t)) : T;
    mine.sort((x, y) => (y.slug === S.slug) - (x.slug === S.slug));
    el.innerHTML = `<button type="button" class="plh"><span>${esc(j.project.title || S.project.title || "播放列表")}</span><i>${T.length} 首<b class="plc"></b></i></button>`
      + (mine.length ? `<div class="plg">${esc(S.artist)}</div>` + mine.map(t => row(t, idx.get(t))).join('') + (rest.length ? '<div class="plg">其他</div>' : '') : '')
      + rest.map(t => row(t, idx.get(t))).join('');
    if (matchMedia('(max-width:1179px)').matches) el.classList.add('collapsed');   // 窄屏默认收起，只留一行标题；宽屏浮在右侧
    el.querySelector('.plh').onclick = () => el.classList.toggle('collapsed');
    el.hidden = false;
    el.onclick = e => {   // 同一个页面只换 # 不会刷新，手动刷新一下
      const l = e.target.closest('.pli'); if (!l) return; e.preventDefault(); if (l.classList.contains('on')) return;
      openTrack({ slug: l.dataset.s, url: l.href }, !a.paused, !!$('#lyfs'));
    };
  } catch (e) {} finally { window.cuPlPending = false; }
}
function enterApp(quick) {
  setTimeout(prefetchOthers, 600);
  loadPlaylist(); renderFee(); setTimeout(() => afterTour(depAsk, () => newsBusy || $('#newsb')), 1400);
  if (quick) {
    started = true; t0 = -1e9;   // 波形直接满格，不做长出来的动画
    $('#app').removeAttribute('aria-hidden'); $('#app').classList.add('in'); $('#lock').remove(); markSeg(); updateCta();
    requestAnimationFrame(() => requestAnimationFrame(noQuick)); return;
  }
  // FLIP：解锁页的封面平滑移动、缩放到页头封面的位置
  const L = $('#lock'), from = L.querySelector('.art'), to = $('#app .head .art');
  $('#app').removeAttribute('aria-hidden');
  [...$('#app').children].forEach((el, i) => el.style.setProperty('--i', i));
  const a1 = from.getBoundingClientRect(), r2 = to.getBoundingClientRect();
  // 页头自己也在做「上移 12px 淡入」：按它入场完的最终位置算终点，不然落地差 12px、换图时会跳一下
  const hm = new DOMMatrix(getComputedStyle(to.closest('.head') || to).transform);
  const a2 = { left: r2.left - hm.m41, top: r2.top - hm.m42, width: r2.width, height: r2.height };
  const dx = a2.left + a2.width / 2 - (a1.left + a1.width / 2), dy = a2.top + a2.height / 2 - (a1.top + a1.height / 2);
  const hasCv = from.classList.contains('cv'), lcv = from.querySelector('.lcv');
  // 有封面：按封面真实大小（不含欢迎页那层 1.12 放大）算缩放，落到页头时和页头封面严丝合缝，再无缝换过去
  const k = hasCv ? a2.width / (lcv.offsetWidth || from.offsetWidth) : a2.width / a1.width * (from.classList.contains('lmark') ? .62 : 1);
  to.style.opacity = 0;
  L.classList.add('leaving');
  from.style.transform = `translate(${dx}px,${dy}px) scale(${k})`;
  if (!hasCv) from.style.borderRadius = (14 / k) + 'px';   // 封面：圆角按比例（19.7%）缩下来正好≈页头 14px，不动画圆角（圆角动画每帧重绘，会卡）
  $('#app').classList.add('in');
  if (from.classList.contains('lmark') && !hasCv) { to.style.transition = 'opacity .45s ease'; setTimeout(() => { to.style.opacity = ''; }, 380); }
  // 等缩放真正走完再交接：页头封面先在飞过来的封面底下显出来（图片有时间解码），再把上面那张淡掉；瞬间换会闪（全屏图标、阴影、圆角同一帧跳变）
  let swapped = false; const swap = () => { if (swapped) return; swapped = true; to.style.transition = 'none'; to.style.opacity = ''; requestAnimationFrame(() => { L.remove(); to.style.transition = ''; }); };
  const land = () => { if (swapped) return; swapped = true; to.style.transition = 'opacity .16s linear'; to.style.opacity = '';
    setTimeout(() => { from.style.transition = 'opacity .3s ease'; from.style.opacity = 0; setTimeout(() => { L.remove(); to.style.transition = ''; }, 340); }, 180); };
  if (hasCv) { from.addEventListener('transitionend', e => { if (e.target === from && e.propertyName === 'transform') land(); }); setTimeout(land, 900); }
  else setTimeout(swap, 700);
  markSeg(); updateCta();
}
let KEY = null;
const urls = {};
// 离线存储：加密后的音频存进浏览器缓存（文件名随机、内容不变，可以一直留着），下次打开直接读本地，不再下载
const AUDIO_CACHE = 'cu-audio-1';
const absUrl = i => new URL(V[i].audio, location.href).href;
async function cacheGet(i) {
  try { const r = await (await caches.open(AUDIO_CACHE)).match(absUrl(i)); return r ? new Uint8Array(await r.arrayBuffer()) : null; } catch (e) { return null; }
}
async function cachePut(i, u8) {
  try { await (await caches.open(AUDIO_CACHE)).put(absUrl(i), new Response(u8, { headers: { 'Content-Type': 'application/octet-stream' } })); } catch (e) {}
}
const cached = new Set();
// 格式 + 码率：由文件大小和时长算出（去掉加密的 28 字节），贴近标准档位就取整；无损格式显示 Lossless
const SIZE = {}, WFMT = {};
function fmtTag(i) {
  const v = V[i], n = SIZE[i]; if (!n || !v.duration) return '';
  const m = v.mime || 'audio/mpeg';
  if (/flac|alac|wav/.test(m)) return 'Lossless';
  const raw = n * 8 / v.duration / 1000, std = [96, 128, 160, 192, 224, 256, 320].find(k => Math.abs(raw - k) / k < .08);
  return (/mp4|aac/.test(m) ? 'AAC' : 'MP3') + ' ' + Math.round(std || raw) + 'k';
}
// 下载加密音频：断流、20 秒没动静或内容不全就换线路重下（Bunny ↔ stats 轮流，最多 4 次）。挂梯子的客户常在半路断
async function dlAudio(url, onp, stall = 20000) {
  const H = 'https://stats.cumusic.work', CDN = 'https://cumusic-audio.b-cdn.net';
  const p = url.startsWith(H + '/ra/') ? url.slice(H.length) : url.startsWith('/ra/') ? url : '';
  const src = p ? [CDN + p, H + p] : [url];
  let err;
  for (let n = 0; n < 4; n++) {
    const ac = new AbortController(); let t;
    const kick = () => { clearTimeout(t); t = setTimeout(() => ac.abort(), stall); };
    try {
      kick();
      const r = await fetch(src[n % src.length], { signal: ac.signal, cache: n > 1 ? 'reload' : 'default' });   // 带 signal：不再走 load.js 的包装，线路在这里自己换
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const total = +r.headers.get('Content-Length') || 0;
      if (!r.body) return new Uint8Array(await r.arrayBuffer());
      const rd = r.body.getReader(), parts = []; let got = 0;
      for (;;) { kick(); const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (onp && total) onp(Math.min(got / total, 1), got, total); }
      if (total && got < total) throw new Error('short ' + got + '/' + total);
      const u8 = new Uint8Array(got); let o = 0; for (const c of parts) { u8.set(c, o); o += c.length; }
      return u8;
    } catch (e) { err = e; } finally { clearTimeout(t); }
  }
  throw err;
}
const READY = {};   // 已下载并解密好的版本：切过去不用等
async function fetchVersion(i, onp) {
  if (!urls[i]) urls[i] = (async () => {
    let u8 = await cacheGet(i), fresh = false;
    if (u8) { cached.add(i); if (onp) onp(1, u8.length, u8.length); }
    else {
    u8 = await dlAudio(V[i].audio, onp);
    fresh = true;
    }
    SIZE[i] = u8.length - 28; if (i === vi) setTimeout(showMeta, 0);
    let plain;
    try { plain = await open(KEY, u8); }
    catch (e) {   // 本机缓存的那份坏了：删掉重下一次，否则刷新多少遍都失败
      if (fresh) throw e;
      try { await (await caches.open(AUDIO_CACHE)).delete(absUrl(i)); } catch (e2) {}
      cached.delete(i); u8 = await dlAudio(V[i].audio, onp); fresh = true; plain = await open(KEY, u8);
    }
    if (fresh) { cachePut(i, u8); cached.add(i); }   // 解得开才存
    if (/wav/.test(V[i].mime || '')) try {   // WAV 头里读位深和采样率，Lossless 标志后面写「24-bit / 48 kHz」
      const b = plain instanceof ArrayBuffer ? new Uint8Array(plain) : plain, dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
      for (let o = 12; o + 24 <= b.length;) { const id = String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]), sz = dv.getUint32(o + 4, true);
        if (id === 'fmt ') { WFMT[i] = { rate: dv.getUint32(o + 12, true), bits: dv.getUint16(o + 22, true) }; if (i === vi) setTimeout(showMeta, 0); break; } o += 8 + sz + (sz & 1); }
    } catch (e) {}
    const loud = IOS ? await bake(i, plain).catch(() => null) : null;   // iPhone：响度直接做进音频，锁屏才有声
    return (READY[i] = URL.createObjectURL(loud || new Blob([plain], { type: V[i].mime || 'audio/mpeg' })));
  })();
  try { return await urls[i]; } catch (e) { delete urls[i]; throw e; }
}
/* iPhone 锁屏 / 切应用时，网页音频处理通道会被停掉（进度在走、没声音）。所以不接那条通道：先把响度增益算进音频，交给系统播放器直接放 */
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const BAKED = {};   // 版本序号 → 已经做进音频里的 dB
async function bake(i, plain) {
  delete BAKED[i];
  if (!LOUD || actx) return null;   // 原始响度，或已经接了处理通道（在听 REF）：用原文件
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, rate = (WFMT[i] && WFMT[i].rate) || 44100, oc = new C(2, rate, rate);
  const u8 = new Uint8Array(plain).slice();
  const b = await new Promise((ok, no) => { const q = oc.decodeAudioData(u8.buffer, ok, no); if (q && q.catch) q.catch(no); });
  if (LU[i] === undefined) { await libLufs(); LU[i] = await cuLufs(b); store.set(lkey(i), LU[i]); }
  const known = V.map((v, k) => LU[k]).filter(Number.isFinite);
  let db = CL.gain(LOUD === 'min' ? (known.length ? Math.min(...known) : null) : LT, LU[i]);
  const ch = []; for (let c = 0; c < b.numberOfChannels && c < 2; c++) ch.push(b.getChannelData(c));
  if (db > 0) { let pk = 0; for (const d of ch) for (let n = 0; n < d.length; n++) { const x = Math.abs(d[n]); if (x > pk) pk = x; }
    db = Math.min(db, Math.max(0, CL.CEIL - 20 * Math.log10(pk || 1))); }   // 放大时不让峰值超过 -1
  if (Math.abs(db) < .3) return null;
  const nc = ch.length, len = b.length, bytes = len * nc * 2, out = new DataView(new ArrayBuffer(44 + bytes)), g = CL.lin(db) * 32767;
  const tag = (o, t) => { for (let k = 0; k < 4; k++) out.setUint8(o + k, t.charCodeAt(k)); };
  tag(0, 'RIFF'); out.setUint32(4, 36 + bytes, true); tag(8, 'WAVE'); tag(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, nc, true);
  out.setUint32(24, b.sampleRate, true); out.setUint32(28, b.sampleRate * nc * 2, true); out.setUint16(32, nc * 2, true); out.setUint16(34, 16, true); tag(36, 'data'); out.setUint32(40, bytes, true);
  const pcm = new Int16Array(out.buffer, 44);
  for (let c = 0; c < nc; c++) { const d = ch[c]; for (let n = 0; n < len; n++) { const x = d[n] * g + Math.random() - Math.random(); pcm[n * nc + c] = x > 32767 ? 32767 : x < -32768 ? -32768 : Math.round(x); } }   // 带抖动的 16 位
  BAKED[i] = db;
  return new Blob([out.buffer], { type: 'audio/wav' });
}
// 响度开关 / 项目设置变了：重做当前这一版，接着原来的位置播
async function rebake() {
  const t = a.currentTime, playing = !a.paused, old = Object.values(READY), token = ++switching;
  for (const k in urls) delete urls[k]; for (const k in READY) delete READY[k];
  const url = await fetchVersion(vi);
  if (token !== switching) return;
  a.src = url; await new Promise(r => a.addEventListener('loadedmetadata', r, { once: true }));
  a.currentTime = Math.min(t, dur() - .1); lastT = a.currentTime; lastAt = performance.now();
  if (playing) a.play().catch(() => {});
  old.forEach(u => URL.revokeObjectURL(u)); applyGains();
}
async function loadAudio(key) {
  KEY = key;
  try {
    if (a.src) return;
    if (QUICK) {   // 切歌：页面已经在了，音频在波形上显示进度，好了就能播
      const src = await fetchVersion(vi, p => { $('#loading').textContent = '正在加载音频… ' + Math.round(p * 100) + '%'; });
      a.src = src; try { a.load(); } catch (e) {} $('#play').disabled = false; $('#loading').style.opacity = 0;
      if (QUICK_PLAY) a.play().catch(() => {});
      setTimeout(preloadNext, 2500);
      return;
    }
    // 解锁：暗色轮廓上的亮环按官网节奏画出来，同时下载音频；下载慢时画线跟着减速，超过 0.8 秒才显示百分比
    const L = $('#lock'), mk = L.querySelector('.lmark'), t0 = performance.now(), st = { p: 0, done: false };
    if (await cacheGet(vi) !== null) st.fast = true;   // 本地已有：标志两倍速画完，直接进
    const anim = runMark(mk, st);
    const src = await fetchVersion(vi, (p, got, total) => {
      st.p = p;
      if (performance.now() - t0 < 800) return;
      L.classList.add('dl-on'); $('#dlt').textContent = '音频下载中 ' + Math.round(p * 100) + '% · ' + mb(got) + ' / ' + mb(total) + ' MB';
    });
    st.done = true; st.p = 1;
    if (L.classList.contains('dl-on')) $('#dlt').textContent = '下载完成';
    await anim;
    a.src = src; try { a.load(); } catch (e) {}   // iPhone 不自动预载：主动读出时长，进度条和歌词点了才跳得过去
    $('#play').disabled = false; setTimeout(preloadNext, 2500);
    $('#loading').style.opacity = 0;
  } catch (e) { $('#loading').textContent = '音频加载失败，请刷新重试'; }
}

/* ───────── 波形 ───────── */
const box = $('#wave'), cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
let P = cur.peaks, P0 = P, morphAt = -1e9;
const N = P.length;
const dur = () => (isFinite(a.duration) && a.duration) || cur.duration;
let hover = null, t0 = 0, lastT = 0, lastAt = 0, started = false;
const ease = x => 1 - Math.pow(1 - x, 3);
let scrub = null;                        // 正在拖播放条时，手指所在的时间；松手才真的跳过去
const scrubEnd = keep => { const t = scrub; scrub = null; sfxStop(); curTime.at = 0; if (keep && t !== null) seek(t); };
function curTime() {                     // 播放时用时钟插值，播放头不跳
  if (scrub !== null) return scrub;
  // 平滑时钟：自己按真实时间往前走，再慢慢贴近 currentTime（它更新得粗，直接用会一顿一顿、甚至往回跳）；差太多（拖动 / 跳转）直接对齐
  const t = a.currentTime, now = performance.now();
  if (a.paused || a.seeking || !curTime.at) { curTime.e = t; curTime.at = now; return t; }
  const dt = Math.min(.25, (now - curTime.at) / 1000); let e = curTime.e + dt * (a.playbackRate || 1);
  const df = t - e; if (Math.abs(df) > .25) e = t; else e += df * Math.min(1, dt * 4);
  curTime.e = e; curTime.at = now; return Math.max(0, Math.min(dur(), e));
}
function amp(f, now) {                    // f: 0..N-1，带入场动画
  const i = Math.floor(f), u = f - i, j = Math.min(N - 1, i + 1);
  const m = ease(Math.min(1, Math.max(0, (now - morphAt - f / N * 160) / 420)));
  const v = (P0[i] + (P[i] - P0[i]) * m) * (1 - u) + (P0[j] + (P[j] - P0[j]) * m) * u;
  const k = Math.min(1, Math.max(0, (now - t0 - f / N * 420) / 700));
  return v * ease(k);
}
/* ───────── 段落：波形上方标出每段是谁唱（cypher），播放时高亮当前这段。你的设备上可以加、改、删 ───────── */
/* ───────── 歌手颜色：自动配（名字决定色相，同一首歌里的歌手互相错开，不重复），或用头像取色 ───────── */
const hsl2hex = (h, s, l) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join(''); };
const hex2h = hex => { const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx === mn) return 0; const d = mx - mn, h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
function singerColors(names, saved) {   // 返回 { 名字: '#rrggbb' }：设过的保留，没设的按名字自动配并避开已用色相
  const out = {}, used = [];
  names.forEach(n => { if (saved && /^#[0-9a-f]{6}$/i.test(saved[n] || '')) { out[n] = saved[n]; used.push(hex2h(saved[n])); } });
  names.forEach(n => { if (out[n]) return; let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) % 360;
    for (let i = 0; i < 36 && used.some(u => hueGap(u, h) < 34); i++) h = (h + 47) % 360;
    used.push(h); out[n] = hsl2hex(h, 46, 64); });
  return out;
}
const SINGERS = singerColors(String(S.artist || '').split(/[、,，]/).map(x => x.trim()).filter(Boolean).concat((S.parts || []).map(p => p.n)).filter((x, i, a) => x && a.indexOf(x) === i), S.singers || {});
const MULTI = Object.keys(SINGERS).filter(n => !/^(intro|verse|hook|chorus|bridge|outro|pre|drop|interlude|前奏|主歌|副歌|桥段|尾奏)/i.test(n)).length > 1;   // 只有一位歌手就不分颜色
const colorOf = n => (MULTI ? SINGERS[n] || '' : '');
/* ───────── BPM 与小节：你的设备上测一次，波形标出小节线；加段落时自动吸附到小节 ───────── */
let BPM = S.bpmInfo || null;   // { bpm, off, n }
const barLen = () => BPM ? 60 / BPM.bpm * BPM.n : 0;
const snapBar = t => { if (!BPM) return t; const L = barLen(), k = Math.round((t - BPM.off) / L); return Math.max(0, Math.round((BPM.off + k * L) * 10) / 10); };
let SNAP = store.get('review:snap') === '1';   // 吸附：点波形、设循环都落在小节线上；点段落 = 只循环播放这一段
const snapT = t => (SNAP && BPM ? Math.max(0, snapBar(t)) : t);
const barDown = t => BPM ? Math.max(0, BPM.off + Math.floor((t - BPM.off) / barLen() + 1e-6) * barLen()) : t;
const barUp = t => BPM ? BPM.off + Math.ceil((t - BPM.off) / barLen() - 1e-6) * barLen() : t;
const barNo = t => BPM ? Math.floor((t - BPM.off) / barLen() + 1e-6) + 1 : 0;
// 从音频里估 BPM：能量包络 → 起音 → 自相关；再找第一拍的位置
function estimateBpm(ch, sr) {
  const hop = 512, n = Math.floor(ch.length / hop), env = new Float32Array(n);
  for (let i = 0; i < n; i++) { let e = 0; for (let j = 0; j < hop; j++) { const v = ch[i * hop + j]; e += v * v; } env[i] = Math.sqrt(e / hop); }
  const on = new Float32Array(n); for (let i = 1; i < n; i++) on[i] = Math.max(0, env[i] - env[i - 1]);
  const fps = sr / hop, lo = Math.round(fps * 60 / 180), hi = Math.round(fps * 60 / 70);
  const ac = L => { let s = 0; for (let i = L; i < n; i++) s += on[i] * on[i - L]; return s / (n - L || 1); };
  const sc = new Float64Array(hi * 4 + 2).fill(-1), get = L => (sc[L] >= 0 ? sc[L] : (sc[L] = L < n - 1 ? ac(L) : 0));
  let best = 0, bl = 0;
  for (let L = lo; L <= hi; L++) { let s = get(L) + .5 * get(2 * L) + .25 * get(4 * L); const bpm0 = 60 * fps / L; if (bpm0 < 85 || bpm0 > 175) s *= .85; if (s > best) { best = s; bl = L; } }
  if (!bl) return null;
  const y0 = get(bl - 1), y1 = get(bl), y2 = get(bl + 1), den = y0 - 2 * y1 + y2, shift = den ? .5 * (y0 - y2) / den : 0;   // 抛物线插值，BPM 不再卡在整数帧上
  const per = bl + Math.max(-.5, Math.min(.5, shift)), bpm = Math.round(60 * fps / per * 10) / 10; let bo = 0, bs = -1;
  for (let o = 0; o < Math.round(per); o++) { let s = 0; for (let i = o; i < n; i += per) s += on[Math.round(i)] || 0; if (s > bs) { bs = s; bo = o; } }
  return { bpm, off: Math.round(bo / fps * 1000) / 1000, n: 4 };
}
// 重拍对齐：找 kick（低频）第一次稳定进入的位置，把它当作第 K 小节的第一拍（常见 9 或 17），再用后面所有 kick 微调 BPM
function findKick(ch, sr, bpm0) {
  const a = 1 - Math.exp(-2 * Math.PI * 150 / sr), hop = 256, n = Math.floor(ch.length / hop), env = new Float32Array(n); let y = 0;
  for (let i = 0; i < n; i++) { let e = 0; for (let j = 0; j < hop; j++) { y += a * (ch[i * hop + j] - y); e += y * y; } env[i] = Math.sqrt(e / hop); }
  const on = new Float32Array(n); for (let i = 1; i < n; i++) on[i] = Math.max(0, env[i] - env[i - 1]);
  const fps = sr / hop, mx = Math.max(...on) || 1;
  const bestAt = (c, w) => { let b = Math.max(0, Math.round(c - w)), v = -1; for (let i = Math.max(0, Math.round(c - w)); i <= Math.min(n - 1, Math.round(c + w)); i++) if (on[i] > v) { v = on[i]; b = i; } return [b, v]; };
  const per0 = 60 * fps / bpm0, w = Math.max(2, per0 * .12);
  const S = i => { let s = 0; for (let m = 0; m < 4; m++) s += bestAt(i + m * per0, w)[1]; return s; };
  let smax = 0; for (let i = 0; i < n - per0 * 4; i += 2) smax = Math.max(smax, S(i));
  let first = -1; for (let i = 0; i < n - per0 * 4; i++) if (S(i) >= smax * .55 && on[i] > mx * .2) { first = i; break; }
  if (first < 0) return null;
  const k0 = bestAt(first, per0 * .3)[0];
  let bb = bpm0, bs = -1;   // 用 kick 把 BPM 微调到最准：以第一个 kick 为锚，看后面 64 拍落在 kick 上的总强度
  for (let b = bpm0 - 1.5; b <= bpm0 + 1.5; b += .02) { const per = 60 * fps / b; let s = 0; for (let m = 0; m < 64; m++) { const c = k0 + m * per; if (c >= n) break; s += bestAt(c, 1.5)[1]; } if (s > bs) { bs = s; bb = b; } }
  return { bpm: Math.round(bb * 100) / 100, kickT: Math.round(k0 / fps * 1000) / 1000 };
}
const KSET = [1, 5, 9, 13, 17, 25, 33];
let PARTS = (S.parts || []).slice().sort((x, y) => x.t - y.t), partNow = -2;
const partLoop = i => { if (!SNAP) return; const e = PARTS[i + 1] ? PARTS[i + 1].t : dur(); LOOP = { a: PARTS[i].t, b: e }; loopUi(); };   // 吸附开着：点段落 = 循环这一段
let onPart = i => { seek(PARTS[i].t); partLoop(i); if (a.paused && !$('#play').disabled) $('#play').click(); };
const partAt = t => { let k = -1; PARTS.forEach((p, i) => { if (p.t <= t + .05) k = i; }); return k; };
function renderParts() {
  const el = $('#parts'); el.hidden = !PARTS.length; partNow = -2;
  try { snapUi(); } catch (e) {}   // 有了段落才显示「吸附」按钮
  el.innerHTML = PARTS.map((p, i) => { const s = Math.min(1, p.t / dur()), e = Math.min(1, (PARTS[i + 1] ? PARTS[i + 1].t : dur()) / dur());
    const c = colorOf(p.n);
    return `<button class="pt press" data-i="${i}" style="left:${(s * 100).toFixed(2)}%;width:${(Math.max(0, e - s) * 100).toFixed(2)}%${c ? ';--pc:' + c : ''}" title="${esc(fmt(p.t) + ' ' + p.n)}"><span>${esc(p.n)}</span></button>`; }).join('');
  try { if (LYR) lyrDraw(); } catch (e) {}   // 段落改了：歌词里的段名跟着变（LYR 还没声明时跳过）
}
$('#parts').addEventListener('click', e => { const b = e.target.closest('.pt'); if (b) onPart(+b.dataset.i); });
a.addEventListener('loadedmetadata', renderParts);
renderParts();
let LOOP = { a: null, b: null };   // 循环一段：点「循环」设起点，再点设终点，再点取消；快捷键 L
function draw(now) {
  if (!started && $('#app').classList.contains('in')) { started = true; t0 = now; }
  const dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  const NAPP = document.documentElement.classList.contains('napp');
  const mid = h / 2, H = h / 2 - 6, tt = curTime(), px = tt / dur() * w, hx = hover === null ? null : hover * w;

  // 圆角竖条波形（苹果语音备忘录式）
  const gap = 2, bw = Math.max(2, (w - gap * 120) / 120), step = bw + gap, cols = Math.floor((w + gap) / step);
  const gPlay = ctx.createLinearGradient(0, 0, 0, h); gPlay.addColorStop(0, '#f2f0ec'); gPlay.addColorStop(1, '#c9c7c3');
  for (let c = 0; c < cols; c++) {
    const x = c * step, f = (x + bw / 2) / w * (N - 1);
    const v = started ? amp(f, now) : 0;
    const bh = Math.max(3, v * H * 2);
    const cx = x + bw / 2;
    ctx.fillStyle = cx < px ? gPlay : (hx !== null && cx < hx ? '#5c5b59' : NAPP ? 'rgba(236,234,230,.32)' : '#363635');
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, mid - bh / 2, bw, bh, bw / 2) : ctx.rect(x, mid - bh / 2, bw, bh);
    ctx.fill();
  }
  // 小节号：波形顶部标出，间隔按宽度自动取 1 / 2 / 4 / 8 / 16 小节
  if (BPM && barLen() * w / dur() > 5) { const bp = barLen() * w / dur(), st = [1, 2, 4, 8, 16, 32].find(s => bp * s >= 34) || 32, cb = barNo(tt); ctx.font = '500 10px ui-monospace,Menlo,monospace'; ctx.textBaseline = 'top';
    for (let k = 0; BPM.off + k * barLen() < dur(); k += st) { const x = (BPM.off + k * barLen()) / dur() * w; ctx.fillStyle = cb - 1 >= k && cb - 1 < k + st ? 'rgba(236,234,230,.85)' : 'rgba(236,234,230,.38)'; ctx.fillText(String(k + 1), x + 3, 1); } }
  // 小节线：每小节一条细线，每 4 小节稍亮
  if (BPM && barLen() * w / dur() > 5) { const L = barLen(); for (let k = 0, x0 = BPM.off; x0 < dur(); k++, x0 = BPM.off + k * L) { const x = Math.round(x0 / dur() * w); ctx.fillStyle = k % 4 === 0 ? 'rgba(236,234,230,.16)' : 'rgba(236,234,230,.06)'; ctx.fillRect(x, 0, 1, h); } }
  // 循环区间
  if (LOOP.a !== null) {
    const x1 = LOOP.a / dur() * w, x2 = (LOOP.b === null ? LOOP.a : LOOP.b) / dur() * w;
    ctx.fillStyle = 'rgba(236,234,230,.13)'; ctx.fillRect(x1, 0, Math.max(2, x2 - x1), h);
    ctx.fillStyle = 'rgba(236,234,230,.75)'; ctx.fillRect(x1, 0, 1.5, h); if (LOOP.b !== null) ctx.fillRect(x2 - 1.5, 0, 1.5, h);
  }
  // 段落分界线
  ctx.fillStyle = 'rgba(236,234,230,.22)';
  PARTS.forEach(p => { if (p.t > .5) { const c = colorOf(p.n); ctx.fillStyle = c ? c + 'aa' : 'rgba(236,234,230,.22)'; ctx.fillRect(Math.round(p.t / dur() * w), 0, 1.5, h); } });
  // 评论标记
  ctx.fillStyle = 'rgba(236,234,230,.95)';
  notes.forEach(o => { if (o.nt) return; const x = o.t / dur() * w; ctx.beginPath(); ctx.arc(x, h - 2.5, 2.5, 0, 7); ctx.fill(); });
  if (!IS_OWNER && ONOTES.length) { ctx.fillStyle = '#3f8a68'; ONOTES.forEach(o => { if (o.ver !== cur.ver) return; const x = o.t / dur() * w; ctx.beginPath(); ctx.arc(x, h - 2.5, 3, 0, 7); ctx.fill(); }); }
  // 播放头
  if (tt > 0 || !a.paused) { ctx.fillStyle = '#ebe9e5'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(px - 1, 2, 2, h - 10, 1) : ctx.rect(px - 1, 2, 2, h - 10); ctx.fill(); }

  const pk = partAt(tt); if (pk !== partNow) { partNow = pk; $('#pnow').textContent = pk >= 0 ? PARTS[pk].n : ''; $('#parts').querySelectorAll('.pt').forEach((b, i) => b.classList.toggle('on', i === pk)); }
  $('#cur').textContent = fmt(tt); $('#mfill').style.transform = 'scaleX(' + (tt / dur()) + ')'; $('#mtime').textContent = fmt(tt); $('#rem').textContent = '-' + fmt(dur() - tt);
  if (locked === null && !noTime) $('#stampT').textContent = fmt(tt);
  document.body.classList.toggle('playing', !a.paused);
  requestAnimationFrame(draw);
}
const frac = e => { const r = cv.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
// iPhone Safari 不理会 preload：刚载入时还没读出时长（readyState 0），这时设 currentTime 会被丢掉、从头放。先记下来，读出时长后再跳
let pendSeek = null;
const scrubTo = t => { scrub = Math.min(dur(), Math.max(0, t)); if (!sfx) sfxStart(); };
/* 拖动时的磁带声：往前拖是快进、往回拖是倒带，拖得越快音调越高，手指停住就没声。用整首解码后的单声道一小段一小段地放 */
let sfx = null, SFXB = null;   // SFXB：{ i 版本, p: Promise<{fwd, rev}> }
const sfxLoad = i => { if (!SFXB || SFXB.i !== i) { SFXB = { i, p: (async () => {
  const bytes = READY[i] ? await (await fetch(READY[i])).arrayBuffer() : (await plainOf(i)).slice().buffer;
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new C(1, 22050, 22050);
  const b = await new Promise((ok, no) => { const q = oc.decodeAudioData(bytes, ok, no); if (q && q.catch) q.catch(no); });
  const fwd = oc.createBuffer(1, b.length, b.sampleRate), rev = oc.createBuffer(1, b.length, b.sampleRate), m = fwd.getChannelData(0);
  for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let n = 0; n < m.length; n++) m[n] += d[n] / b.numberOfChannels; }
  rev.getChannelData(0).set(m); rev.getChannelData(0).reverse();
  return { fwd, rev };
})() }; SFXB.p.catch(() => { SFXB = null; }); } return SFXB.p; };
let sfxCtx = null;
function sfxStart() {
  const me = sfx = { buf: null, pos: null, timer: 0 };
  let ctx = actx;
  try { if (ctx) wake(); else { ctx = sfxCtx || (sfxCtx = new (window.AudioContext || window.webkitAudioContext)()); ctx.resume(); } } catch (e) { return; }   // 要在手指按下的这一刻开，iPhone 才放得出声
  sfxLoad(vi).then(b => { if (sfx === me) me.buf = b; }).catch(() => {});
  const STEP = .05;
  me.timer = setInterval(() => {
    if (!me.buf || scrub === null) return;
    const to = pvLocked() ? Math.min(scrub, PV_SEC) : scrub;
    if (me.pos === null) { me.pos = to; return; }
    const d = to - me.pos; if (Math.abs(d) < .03) return;
    a.muted = true;   // 开始拖了才把原来的声音静掉
    const back = d < 0, rate = Math.min(4, Math.max(.5, Math.abs(d) / STEP)), len = STEP * 1.3, span = len * rate, full = me.buf.fwd.duration;
    if (Math.abs(d) > span) me.pos = to - Math.sign(d) * span;   // 拖得很远：跟到手指跟前
    const src = ctx.createBufferSource(), g = ctx.createGain(), now = ctx.currentTime, vol = (gainN && gainN.gain.value) || 1;
    src.buffer = back ? me.buf.rev : me.buf.fwd; src.playbackRate.value = rate;
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(vol, now + .012); g.gain.setValueAtTime(vol, now + len - .012); g.gain.linearRampToValueAtTime(0, now + len);
    src.connect(g); g.connect(ctx === actx ? outN.input : ctx.destination);
    src.start(now, Math.max(0, Math.min(full - .01, back ? full - me.pos : me.pos))); src.stop(now + len);
    me.pos = to;
  }, STEP * 1000);
}
function sfxStop() { if (!sfx) return; clearInterval(sfx.timer); sfx = null; setTimeout(() => { if (!sfx) a.muted = false; }, 80); }   // 晚一点放开，跳转完才出声
const seek = t => { t = Math.min(dur(), Math.max(0, t));
  if (a.readyState < 1 && a.src) { pendSeek = t; if (a.networkState !== 2) try { a.load(); } catch (e) {} }
  a.currentTime = t; lastT = a.currentTime; lastAt = performance.now(); };
a.addEventListener('loadedmetadata', () => { if (pendSeek === null) return; const t = pendSeek; pendSeek = null; a.currentTime = Math.min(dur(), t); lastT = a.currentTime; lastAt = performance.now(); });
const loopBtn = $('#loopBtn');
function loopUi() {
  const on = LOOP.b !== null;
  loopBtn.textContent = on ? '循环 ' + fmt(LOOP.a) + '–' + fmt(LOOP.b) + ' ×' : LOOP.a !== null ? '设终点 · 起点 ' + fmt(LOOP.a) : '循环';
  loopBtn.setAttribute('aria-pressed', on);
}
function loopStep() {                       // 无 → 设起点 → 设终点（开始循环）→ 取消
  const t0 = Math.round(curTime() * 10) / 10;
  const t = LOOP.a === null ? (SNAP && BPM ? barDown(t0) : t0) : (SNAP && BPM ? barUp(t0) : t0);   // 吸附开着：起点落在小节开头，终点落在小节末尾
  if (LOOP.b !== null) LOOP = { a: null, b: null };
  else if (LOOP.a === null) LOOP.a = t;
  else if (t - LOOP.a >= 1) { LOOP.b = t; seek(LOOP.a); if (a.paused && !$('#play').disabled) $('#play').click(); }
  else LOOP = { a: null, b: null };         // 终点离起点不到 1 秒：当作取消
  loopUi();
}
loopBtn.onclick = loopStep;
const snapBtn = $('#snapBtn');
const snapUi = () => { snapBtn.setAttribute('aria-pressed', SNAP); snapBtn.hidden = !BPM && !PARTS.length; };
snapBtn.onclick = () => { SNAP = !SNAP; store.set('review:snap', SNAP ? '1' : '0'); snapUi(); hud(SNAP ? '吸附已开：点波形落在小节线，点段落只循环这一段' : '吸附已关'); };
snapUi();
// 播放中越过终点就回到起点；手动拖到终点之后不拉回
let loopPrev = 0;
setInterval(() => {
  const t = a.currentTime;
  if (LOOP.b !== null && !a.paused && loopPrev < LOOP.b && t >= LOOP.b && t - loopPrev < 0.6) seek(LOOP.a);
  loopPrev = a.currentTime;
}, 40);
let drag = false;
cv.addEventListener('pointerdown', e => { drag = true; cv.setPointerCapture(e.pointerId); scrubTo(snapT(frac(e) * dur())); });
box.addEventListener('pointermove', e => {
  hover = frac(e); box.classList.add('hov');
  const tip = box.querySelector('.tip'), w = cv.clientWidth;
  const near = notes.find(o => !o.nt && Math.abs(o.t / dur() * w - hover * w) < 7);
  tip.textContent = near ? fmt(near.t) + ' · ' + (near.m.length > 16 ? near.m.slice(0, 16) + '…' : near.m) : fmt(hover * dur()) + (BPM ? ' · 第 ' + barNo(hover * dur()) + ' 小节' : '');
  tip.classList.toggle('note', !!near);
  tip.style.left = Math.min(w - tip.offsetWidth / 2, Math.max(tip.offsetWidth / 2, hover * w)) + 'px';
  if (drag) scrubTo(snapT(hover * dur()));
});
const unhover = () => { hover = null; box.classList.remove('hov'); };
cv.addEventListener('pointerup', e => { drag = false; scrubEnd(true); if (e.pointerType !== 'mouse') unhover(); });
cv.addEventListener('pointercancel', () => { drag = false; scrubEnd(false); unhover(); });
box.addEventListener('pointerleave', () => { if (!drag) unhover(); });

const toggle = () => { if ($('#play').disabled) return; a.paused ? a.play() : a.pause(); };
$('#play').onclick = toggle;
$('#back').onclick = () => seek(a.currentTime - 5);
$('#fwd').onclick = () => seek(a.currentTime + 5);
// 看板外壳（shell.js，只在你的设备上）的底部播放条：从这里读状态、发指令；在外壳里就不显示页内的迷你播放条
// activate：预载好的这首被换到前台——补记访问、接着放 / 接着全屏，再预载它的下一首
function activate(o) {
  o = o || {}; if (!PRE) return;
  PRE = false; try { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]pre=1\b/, '').replace(/^&/, '?') + location.hash); } catch (e) {}
  PRE_PINGS.splice(0).forEach(accessPing);
  if (o.fs) { if (S.lyrics && !LYR) FS_BACK = true; else playFull(); }   // 歌词还在解密：等它好了再开全屏（带歌词）
  if (o.play) { if (!$('#play').disabled) a.play().catch(() => {}); else QUICK_PLAY = true; }
  setTimeout(preloadNext, 2500);
}
// 侧栏拿到更新的进度时换掉这张卡（你自己的设备不走 liveCheck），两边始终是同一个状态
var etaRewire = null;
function setProg(np) {
  const sp = document.querySelector('.sprog'); if (sp && sp.contains(document.activeElement)) return false;   // 正在改日期，先不动
  S.prog = np || null; const html = progHtml(S.prog);
  if (sp) sp.outerHTML = html; else if (html) { const u = document.getElementById('urge'); if (u) u.insertAdjacentHTML('beforebegin', html); }
  const n = document.querySelector('.sprog'); if (n && n.animate) n.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3,.7,.2,1)' });
  try { if (etaRewire) etaRewire(); renderUrge(); renderOk(); renderFee(); } catch (e) {}
  return true;
}
window.cuP = { a, song: S, lineT: () => LYR && LYR.lines ? LYR.lines.map(x => x.t == null ? null : x.t + lyrOff()) : [], notes: () => [...notes.map(o => { const r = REPLIES.get(rk(cur.ver, o.t, o.m)); return { id: o.id, t: o.t, nt: o.nt, m: o.m, rep: !!(r && r.reply), done: !!(r && r.done) }; }), ...(IS_OWNER ? [] : ONOTES.filter(o => o.ver === cur.ver).map(o => ({ t: o.t, m: o.m, ow: 1 })))], people: () => Q && Q.people && Q.people.length ? Q.people.map(p => { const t = pPrice(p), d = Math.min(t, p.da ?? depOf(t)); return { n: p.n, total: t, d, f: t - d, dep: !!p.dep, fin: !!p.fin }; }) : null, openFee: () => { if (Q) { feeOpen = true; renderFee(); } }, hush: () => HUSH, prog: () => S.prog,
  money: () => { if (!Q || !Q.people || !Q.people.length) return null; let total = 0, got = 0; Q.people.forEach(p => { const t = pPrice(p), d = Math.min(t, p.da ?? depOf(t)); total += t; got += (p.dep ? d : 0) + (p.fin ? t - d : 0); }); return { got, total }; },
  saveProg: async (s, due) => {   // 和项目页「进度」同一套写法：每进入一次「修改中」算一轮
    const g = S.prog, r = ((g && g.r) || 0) + (s === 7 && !(g && g.s === 7) ? 1 : 0);
    const prog = s < 0 ? null : { s, due, r, at: (g && g.at) || {}, eta: (g && g.eta) || {}, okx: g && g.okx ? 1 : 0 };
    try { const j = await (await fetch(API_BASE + '/radm/meta', { method: 'POST', headers: { Authorization: 'Bearer ' + store.get('insights:key'), 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, prog }) })).json(); return !!j.ok; } catch (e) { return false; } },
  paid: () => dlPaid(), vpn: () => VP, setProg, vs: () => ({ i: vi, n: V.map(vname) }), sw: i => switchTo(i), ver: () => { try { return vname(cur); } catch (e) { return cur.ver; } }, peaks: () => cur.peaks || [], dur, time: () => curTime(), seek, toggle, ready: () => !$('#play').disabled, activate, pre: () => PRE, line: () => { try { return curLine(); } catch (e) { return ''; } }, hasLyr: () => { try { return miniHasLyr(); } catch (e) { return false; } }, full: () => { try { playFull(); return true; } catch (e) {} return false; } };
if (SHELL && SHELL.__cuShellBar) document.documentElement.classList.add('inshell');
if (PRE && window.__cuAct) setTimeout(() => activate(window.__cuAct), 0);   // 还没载完就被换到前台了
document.addEventListener('keydown', e => {
  if (/TEXTAREA|INPUT/.test(e.target.tagName)) return;
  if (e.code === 'Space') { e.preventDefault(); toggle(); }
  if (e.code === 'ArrowLeft') seek(a.currentTime - 5);
  if (e.code === 'ArrowRight') seek(a.currentTime + 5);
  if (e.code === 'KeyL' && !e.metaKey && !e.ctrlKey) loopStep();
  if (e.code === 'KeyM' && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); quickMark(); }   // M：在当前时间点打一个标记，不停播放
  if (/^Digit[1-9]$/.test(e.code) && !e.shiftKey && V[+e.code.slice(5) - 1]) switchTo(+e.code.slice(5) - 1);
});
// 快速标记：内容是「1」（本机 review:qmark 可改），跟手打「1」发出去的评论一样
function quickMark() {
  const m = store.get('review:qmark') || '1', o = { t: Math.floor(curTime()), m, id: Date.now(), q: 1 };
  if (notes.some(x => x.t === o.t && x.m === m)) return;   // 同一秒连按只记一次
  notes.push(o); notes.sort((x, y) => x.t - y.t);
  render(o.id); save(); updateCta();
}

/* ───────── 评论 ───────── */
const txt = $('#txt');
// 整体方向：四行五档（默认正好），可点可拖、吸附到档位；动过的才写进整体感觉，文字框另写「其他」
const OVT = [['人声大小', '人声', 'VOCAL', ['再小很多', '再小一点', '正好', '再大一点', '再大很多']],
  ['整体亮度', '亮度', 'BRIGHTNESS', ['再暗很多', '再暗一点', '正好', '再亮一点', '再亮很多']],
  ['混响空间', '混响', 'SPACE', ['再少很多', '再少一点', '正好', '再多一点', '再多很多']],
  ['低频', '低频', 'LOW END', ['再薄很多', '再薄一点', '正好', '再厚一点', '再厚很多']]];
let ovTags = [0, 0, 0, 0], ovSaved = [0, 0, 0, 0];   // ovTags：滑块上显示的（草稿）；ovSaved：点了「确定」才算数，防误触
const ovDirty = () => ovTags.some((v, i) => v !== ovSaved[i]);
const ovLine = () => OVT.map((d, i) => ovSaved[i] ? d[1] + '：想要' + d[3][ovSaved[i] + 2] : '')   // 「想要再多很多」：写明是希望往哪边调，不会被读成「现在多很多」
  .filter(Boolean).join(' · ');
const ovFull = () => { const l = ovLine(), t = ($('#overall') ? $('#overall').value : '').trim(); return l && t ? l + '\n' + t : l || t; };
function ovPaint(i, v, drag) {
  const r = document.querySelector('#ovtags .ovr[data-i="' + i + '"]'); if (!r) return;
  const fr = (v + 2) / 4, pos = x => 'calc(10px + (100% - 20px) * ' + x + ')';   // 两头各让出圆头半径，拖到底圆头正好贴边
  r.querySelector('.ovth').style.left = pos(fr);
  const f = r.querySelector('.ovfill'); f.style.left = pos(Math.min(.5, fr)); f.style.width = 'calc((100% - 20px) * ' + Math.abs(fr - .5) + ')';
  r.classList.toggle('drag', !!drag); r.classList.toggle('set', !!ovTags[i]);
  r.querySelector('.ovh b').textContent = OVT[i][3][ovTags[i] + 2];
  r.querySelector('.ovtr').setAttribute('aria-valuenow', ovTags[i]); r.querySelector('.ovtr').setAttribute('aria-valuetext', OVT[i][3][ovTags[i] + 2]);
}
const ovSum = () => { const c = $('#ovok'); if (c) c.classList.toggle('show', ovDirty()); };
function ovDraw() {
  const box = $('#ovtags'); if (!box) return;
  if (!box.firstChild) box.innerHTML = OVT.map((d, i) => '<div class="ovr" data-i="' + i + '"><div class="ovh"><span>' + d[0] + '</span><b></b></div>'
    + '<div class="ovk"><i class="ovs">−</i><div class="ovtr" role="slider" tabindex="0" aria-label="' + d[0] + '" aria-valuemin="-2" aria-valuemax="2"><div class="ovfill"></div><i class="ovmid"></i>'
     + '<div class="ovth"></div></div><i class="ovs">+</i></div></div>').join('')
    + '<div class="ovok" id="ovok"><div><button type="button" class="ovno press" id="ovno">取消</button><button type="button" class="ovyes press" id="ovyes">确定</button></div></div>';
  OVT.forEach((_, i) => ovPaint(i, ovTags[i])); ovSum();
}
(function () {
  const box = $('#ovtags'); let cur = null;
  const commit = () => { ovSum(); save(); updateCta(); drawOverall(); try { ovUi(); } catch (_) {} };
  box.addEventListener('click', e => {
    if (e.target.closest('#ovyes')) { ovSaved = ovTags.slice(); commit(); hud('整体感觉已更新'); }
    else if (e.target.closest('#ovno')) { ovTags = ovSaved.slice(); OVT.forEach((_, i) => ovPaint(i, ovTags[i])); ovSum(); }
  });
  const move = e => {
    if (!cur) return; const b = cur.tr.getBoundingClientRect();
    const v = Math.max(-2, Math.min(2, ((e.clientX - b.left - 10) / Math.max(1, b.width - 20)) * 4 - 2)), n = Math.round(v);
    if (n !== ovTags[cur.i]) { ovTags[cur.i] = n; try { navigator.vibrate && navigator.vibrate(6); } catch (_) {} }
    ovPaint(cur.i, v, true);
  };
  // 拖完只改草稿、亮出「确定」；滚动页面被系统接管（pointercancel）时退回按下前的档位
  const end = e => { if (!cur) return; const i = cur.i; if (e && e.type === 'pointercancel') ovTags[i] = cur.v0; cur = null; ovPaint(i, ovTags[i], false); ovSum(); };
  box.addEventListener('pointerdown', e => { const tr = e.target.closest('.ovtr'); if (!tr) return;
    const i0 = +tr.closest('.ovr').dataset.i; cur = { i: i0, tr, v0: ovTags[i0] }; try { tr.setPointerCapture(e.pointerId); } catch (_) {} move(e); });
  box.addEventListener('pointermove', move); box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  box.addEventListener('keydown', e => { const tr = e.target.closest('.ovtr'); if (!tr || !/^Arrow(Left|Right)$/.test(e.key)) return; e.preventDefault();
    const i = +tr.closest('.ovr').dataset.i; ovTags[i] = Math.max(-2, Math.min(2, ovTags[i] + (e.key === 'ArrowRight' ? 1 : -1))); ovPaint(i, ovTags[i]); ovSum(); });
})();
function loadNotes() {
  notes = []; $('#overall').value = ''; ovTags = [0, 0, 0, 0];
  try { const s = JSON.parse(store.get(dataKey(vi)) || '{}'); notes = s.notes || []; $('#overall').value = s.ovt !== undefined ? s.ovt : (s.overall || '');
    if (Array.isArray(s.tags)) ovTags = OVT.map((_, i) => Math.max(-2, Math.min(2, +s.tags[i] || 0))); } catch (e) {}
  ovSaved = ovTags.slice();
  try { ovDraw(); } catch (e) {}
}
loadNotes();
let syncT = 0;
const save = () => {
  try { const o = JSON.parse(store.get(dataKey(vi)) || '{}'), had = new Set((o.notes || []).map(x => x.m)), ov = ovFull();   // 有新写的内容才重新计时，删除不算
    if (notes.some(x => !had.has(x.m)) || (ov && ov !== (o.overall || ''))) FBQ[V[vi].ver] = Date.now(); } catch (e) {}
  store.set(dataKey(vi), JSON.stringify({ notes, overall: ovFull(), ovt: $('#overall').value, tags: ovSaved })); markSeg();
  clearTimeout(syncT); syncT = setTimeout(() => track(vi, true), 1500); ownerPush(vi); };
// 你自己的评论默认同步给歌手：每次改动后把这个版本的评论整批发到服务端（歌手输对密码后在评论区看到「刀大厨」）
let ownT = {};
function ownerPush(i, now) {
  if (!IS_OWNER || !window.SONG_LIVE) return;
  const ver = V[i].ver, list = (() => { try { return (JSON.parse(store.get(dataKey(i)) || '{}').notes || []).map(o => ({ t: o.t, m: o.m })); } catch (e) { return []; } })();
  clearTimeout(ownT[ver]);
  ownT[ver] = setTimeout(() => { fetch(window.SONG_LIVE.api + '/on', { method: 'POST', headers: { Authorization: 'Bearer ' + store.get('insights:key'), 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug: S.slug, ver, notes: list }), keepalive: true }).catch(() => {}); }, now ? 0 : 900);
}
const grow = el => { el.style.height = 'auto'; el.style.height = el.value ? el.scrollHeight + 'px' : ''; };   // 清空后回到一行，不按占位字算高度

// 段落评论（照 Samply 实测）：
//   没打字时：时间跟着播放头走
//   一开始打字：自动变成一段，开始点锁在开始打字那一刻，结束点继续跟着播放头（暂停着就是同一个点 = 单个时间点）
//   点时间数字：一段 ↔ 单点（单点也跟着播放头走；切回一段时从现在重新起算）；点时钟图标：开始点改成现在
//   开着 A–B 循环时开始打字：直接用循环这一段，结束点不跟播放头
let lockedE = null, ePin = false, noTime = false;   // noTime：点时钟图标关掉时间点 = 不带时间点的评论（照 Samply）
const napp = () => document.documentElement.classList.contains('napp');   // 手机版面：开始打字时间就定住，点时间才变成一段，再点定住结尾
const ndesk = () => document.documentElement.classList.contains('ndesk');   // 电脑新版面：左边播放器钉住，右边写意见
const endUi = () => {
  const s = $('#stampT'), rg = $('#rng');
  if (locked === null) { rg.hidden = true; return; }
  if (lockedE === null) { s.textContent = fmt(locked); rg.hidden = true; return; }
  if (lockedE === locked) { s.textContent = fmt(locked); rg.hidden = true; return; }   // 起止同一秒：只写一个时间
  s.innerHTML = '<b>' + fmt(locked) + '</b><i> – ' + fmt(lockedE) + '</i>';
  const d = dur() || 1; rg.hidden = lockedE <= locked; rg.style.left = (locked / d * 100) + '%'; rg.style.width = Math.max(0, (lockedE - locked) / d * 100) + '%';
  rg.firstChild.textContent = fmt(locked) + ' — ' + fmt(lockedE);
};
setInterval(() => {
  if (locked === null) return; const now = Math.floor(curTime());
  if (lockedE === null) { if (now !== locked) { locked = now; endUi(); } }
  else if (!ePin) { const t = Math.max(locked, now); if (t !== lockedE) { lockedE = t; endUi(); } }
}, 200);
const fmtR = o => o.nt ? '整体' : fmt(o.t) + (o.e > o.t ? '–' + fmt(o.e) : '');
// 评论里的录屏：先是一个「▶ 录屏」小按钮，点了在评论下面展开播放（播放时暂停歌曲，录屏里一般带着声音）
function clipView(id) {
  const w = document.createElement('div'); w.className = 'clipv';
  w.innerHTML = '<button class="press" type="button"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>录屏</button>';
  w.querySelector('button').onclick = ev => { ev.stopPropagation();
    if (w.querySelector('video')) { w.querySelector('video').remove(); w.classList.remove('open'); return; }
    const vd = document.createElement('video'); vd.controls = true; vd.playsInline = true; vd.preload = 'metadata'; vd.src = API_BASE + '/clip?id=' + id;
    vd.onplay = () => { try { if (!a.paused) a.pause(); } catch (e) {} };
    vd.onerror = () => { w.querySelector('button').lastChild.textContent = '录屏已过期'; vd.remove(); };
    w.appendChild(vd); w.classList.add('open'); vd.play().catch(() => {}); };
  return w;
}
const DRAFT_KEY = 'review:draft:' + S.slug;   // 写到一半的意见记在本机：微信里切出去再回来、刷新，都还在；发出或清空就删
txt.addEventListener('input', () => {
  if (txt.value && locked === null && !noTime) {
    const lp = LOOP.a !== null && LOOP.b !== null && LOOP.b - LOOP.a >= 1;
    locked = Math.floor(lp ? LOOP.a : curTime()); lockedE = lp ? Math.floor(LOOP.b) : locked; ePin = lp || napp();
    $('#stamp').classList.add('locked'); endUi(); }
  if (!txt.value) { if (EDIT) { setEdit(null); document.querySelectorAll('#list > .row.ed').forEach(n => n.classList.remove('ed')); } locked = null; lockedE = null; ePin = false; $('#stamp').classList.remove('locked'); endUi(); }
  $('#add').classList.toggle('on', !!txt.value.trim() || !!(CLIP && CLIP.id));
  grow(txt);
  if (!EDIT) { if (txt.value) store.set(DRAFT_KEY, JSON.stringify({ v: txt.value, t: locked, e: lockedE, nt: noTime ? 1 : 0 })); else store.del(DRAFT_KEY); }
});
$('#stamp').onclick = e => {
  const now = Math.floor(curTime());
  if (napp() && !noTime && locked !== null && lockedE !== null && e.target.closest('#stampT')) { if (ePin && lockedE > locked) lockedE = locked; else if (ePin) { ePin = false; lockedE = Math.max(locked, now); } else ePin = true; endUi(); return; }
  ePin = false;
  if (!e.target.closest('#stampT') || noTime) {   // 时钟图标：开 / 关时间点
    noTime = !noTime; $('#stamp').classList.toggle('off', noTime);
    if (noTime) { locked = null; lockedE = null; $('#stamp').classList.remove('locked'); $('#stampT').textContent = ''; }
    else { $('#stampT').textContent = fmt(now); if (txt.value) { locked = now; lockedE = now; $('#stamp').classList.add('locked'); } }
  }
  else if (locked === null) { locked = now; lockedE = now; $('#stamp').classList.add('locked'); }
  else if (lockedE === null) { locked = now; lockedE = now; }
  else { lockedE = null; locked = now; }
  endUi();
};
const CHIPS = ['人声偏大', '人声偏小', '人声太亮', '太闷', '低频太多', '低频不够', '鼓不够力', '音高修正', '太吵', '想要更多空间感'];
CHIPS.forEach(c => {
  const b = document.createElement('button'); b.textContent = c;
  b.onclick = () => { txt.value = txt.value ? txt.value + '，' + c : c; txt.dispatchEvent(new Event('input')); txt.focus(); };
  b.onmousedown = e => e.preventDefault();   // 点短语时输入框不失去焦点（手机版面里短语只在写字时出现）
  $('#chips').appendChild(b);
});
// 评论附录屏：选视频 → 分块传到 R2（每块 ≤ 50MB）→ 评论里存录屏 id。传的时候可以接着写字，传完才能发
let CLIP = null;   // { name, size, pct, id }
const clipMB = n => n >= 1e9 ? (n / 1e9).toFixed(1) + 'GB' : Math.max(1, Math.round(n / 1048576)) + 'MB';
function clipUi() {
  const c = $('#clipChip'); c.hidden = !CLIP; $('#clipB').classList.toggle('on', !!CLIP);
  $('#add').classList.toggle('on', !!txt.value.trim() || !!(CLIP && CLIP.id));
  if (!CLIP) { c.innerHTML = ''; return; }
  c.innerHTML = '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3z"/></svg><span class="cn"></span><span class="cp"></span><button class="cx press" type="button" aria-label="去掉录屏">×</button><i style="width:' + (CLIP.id ? 100 : CLIP.pct) + '%"></i>';
  c.querySelector('.cn').textContent = CLIP.name; c.querySelector('.cp').textContent = CLIP.id ? '录屏 · ' + clipMB(CLIP.size) : '上传中 ' + CLIP.pct + '%';
  c.querySelector('.cx').onclick = () => { if (CLIP && CLIP.xhr) CLIP.xhr.abort(); CLIP = null; clipUi(); };
}
const putPart = (url, blob, onp) => new Promise((ok, no) => { const x = new XMLHttpRequest(); if (CLIP) CLIP.xhr = x; x.open('PUT', url); x.upload.onprogress = e => onp(e.loaded);
  x.onload = () => { try { const j = JSON.parse(x.responseText); j.ok ? ok(j) : no(new Error('part')); } catch (e) { no(e); } }; x.onerror = x.onabort = () => no(new Error('net')); x.send(blob); });
const clipErr = e => e.message === 'big' ? '录屏超过 400MB，剪短一点再传' : e.message === 'full' ? '录屏空间暂时满了，可以先发到微信' : '录屏没传上，检查网络再试';
// 分块传一个录屏，onp(百分比)；返回 { id, size }。评论和制作单共用
async function clipSend(file, onp) {
  const jp = (u, o) => fetch(API_BASE + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k: WK, ...o }) }).then(r => r.json());
  const st = await jp('/clip/start', { slug: S.slug, lid, size: file.size, mime: file.type || 'video/mp4' });
  if (!st.ok) throw new Error(st.e || 'start');
  const parts = []; let sent = 0;
  for (let n = 1, off = 0; off < file.size; n++, off += st.part) {
    const blob = file.slice(off, off + st.part);
    const j = await putPart(API_BASE + '/clip/part?id=' + st.id + '&u=' + encodeURIComponent(st.uploadId) + '&n=' + n + '&k=' + encodeURIComponent(WK), blob, l => { try { onp(Math.min(99, Math.floor((sent + l) / file.size * 100))); } catch (e) {} });
    sent += blob.size; parts.push({ partNumber: n, etag: j.etag }); onp(Math.min(99, Math.floor(sent / file.size * 100)));
  }
  const d = await jp('/clip/done', { id: st.id, uploadId: st.uploadId, parts });
  if (!d.ok) throw new Error(d.e || 'done');
  return { id: st.id, size: d.size };
}
async function clipUp(file) {
  if (!file) return; if (!WK) { alert('这个页面暂时传不了录屏'); return; }
  if (file.size > 400 * 1048576) { alert('录屏超过 400MB，剪短一点或降低画质再传'); return; }
  const me = CLIP = { name: file.name || '录屏', size: file.size, pct: 0 }; clipUi();
  try {
    const d = await clipSend(file, p => { if (CLIP !== me) throw new Error('cancel'); me.pct = p; clipUi(); });
    if (CLIP === me) { me.id = d.id; me.size = d.size; clipUi(); }
  } catch (e) {
    if (CLIP !== me || e.message === 'cancel') return;
    CLIP = null; clipUi(); alert(clipErr(e));
  }
}
$('#clipB').onclick = () => { try { store.set('review:cliptip', '9'); } catch (e) {} $('#clipTip').hidden = true; $('#clipF').click(); };
$('#clipF').onchange = e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; clipUp(f); };
if (IS_OWNER) $('#clipB').hidden = true;   // 你自己的批注不走录屏
else { const n = +(store.get('review:cliptip') || 0); if (n < 3) { $('#clipTip').hidden = false; try { store.set('review:cliptip', String(n + 1)); } catch (e) {} setTimeout(() => { $('#clipTip').hidden = true; }, 9000); } }   // 新功能提示：前 3 次打开显示一下
let EDIT = null;   // 正在改的那条意见（手机版面：点文字就放回输入框，原来那条不动，发出后才替换；清空输入框＝不改了）
const setEdit = o => { if (EDIT === o) return; EDIT = o; const v = vi; dispatchEvent(new CustomEvent('cu-edit', { detail: o ? { label: o.nt ? '' : fmtR(o), ok: () => v === vi, back: () => { txt.value = ''; txt.dispatchEvent(new Event('input', { bubbles: true })); txt.blur(); } } : null })); };
function editNote(o) {
  if (txt.value.trim() && EDIT !== o) { txt.focus(); return; }   // 输入框里有没发的内容，不覆盖
  setEdit(o); txt.value = o.m; noTime = !!o.nt; $('#stamp').classList.toggle('off', noTime);
  if (noTime) { locked = null; lockedE = null; } else { locked = o.t; lockedE = o.e || o.t; ePin = true; $('#stamp').classList.add('locked'); endUi(); }
  document.querySelectorAll('#list > .row').forEach(n => n.classList.toggle('ed', n.dataset.id === String(o.id)));
  txt.focus(); txt.setSelectionRange(o.m.length, o.m.length); txt.dispatchEvent(new Event('input', { bubbles: true }));
}
function add() {
  if (CLIP && !CLIP.id) { alert('录屏还在上传，传完再发'); return; }
  const v = txt.value.trim() || (CLIP ? '录屏说明' : ''); if (!v) { txt.focus(); return; }
  const o = noTime ? { t: 0, nt: 1, m: v, id: Date.now() } : { t: locked === null ? Math.floor(curTime()) : locked, m: v, id: Date.now() };
  if (CLIP) { o.v = CLIP.id; CLIP = null; clipUi(); }
  if (!noTime && lockedE !== null && lockedE > o.t) o.e = lockedE;
  if (noTime) { noTime = false; $('#stamp').classList.remove('off'); }   // 发完恢复带时间点
  if (EDIT && notes.includes(EDIT)) { o.id = EDIT.id; if (!o.v && EDIT.v) o.v = EDIT.v; notes = notes.filter(n => n !== EDIT); } setEdit(null);
  notes.push(o); notes.sort((x, y) => x.t - y.t);
  txt.value = ''; store.del(DRAFT_KEY); locked = null; lockedE = null; ePin = false; endUi(); $('#stamp').classList.remove('locked'); $('#add').classList.remove('on'); grow(txt);
  render(o.id); save(); updateCta();
  clearTimeout(syncT); track(vi, true);   // 点发送（回车）就立刻同步给你，不等防抖
}
$('#add').onclick = add;
setTimeout(() => { try { const d = JSON.parse(store.get(DRAFT_KEY) || 'null'); if (!d || !d.v || txt.value) return;
  noTime = !!d.nt; $('#stamp').classList.toggle('off', noTime);
  if (!noTime && d.t !== null) { locked = d.t; lockedE = d.e; $('#stamp').classList.add('locked'); endUi(); }
  txt.value = d.v; txt.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {} }, 0);
txt.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover:hover)').matches) { e.preventDefault(); add(); } });

const tstr = ms => { const d = new Date(ms), p = n => String(n).padStart(2, '0'); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };
// 「已处理」分隔线（参考 Samply 的 Completed）
function doneSep() { const d = document.createElement('div'); d.className = 'donesep'; d.textContent = '已处理'; return d; }
// 评论行加上「刀大厨：回复」和「✓ 已处理」
function decorate(row, r) {
  row.classList.toggle('done', !!(r && r.done));
  row.querySelectorAll('.rp,.dn,.rd').forEach(x => x.remove());
  const m = row.querySelector('.m'); if (!r) return;
  if (r.read) { const d = document.createElement('span'); d.className = 'rd'; d.textContent = '已读'; if (r.read_at) d.title = '刀大厨 ' + tstr(r.read_at) + ' 看过'; m.appendChild(d); }
  if (r.quote) { const d = document.createElement('span'); d.className = 'qt'; d.textContent = '新方案 · 需报价'; m.appendChild(d); }
  if (r.done) { const d = document.createElement('span'); d.className = 'dn'; d.textContent = '✓ 已处理'; m.appendChild(d); }
  if (r.reply || r.img) {
    const p = document.createElement('div'); p.className = 'rp'; p.innerHTML = '<b>刀大厨</b>'; if (r.reply) p.appendChild(document.createTextNode(r.reply));
    if (r.img) { const a = document.createElement('a'), im = document.createElement('img'); a.href = im.src = API_BASE + '/cv/' + S.slug + '/' + r.img; a.target = '_blank'; a.rel = 'noopener'; im.alt = '回复附图'; im.loading = 'lazy'; a.appendChild(im); p.appendChild(a); }   // 回复附图（改音高前后的截图等），点开看大图
    m.appendChild(p);
  }
}
// 单曲公告：你在这首歌页面上写的留言，不是评论、没有时间点，显示在评论区上方；只有你的设备能编辑
// 人声制作单：你在单子里打开「客户可见」后，客户才看到入口；你自己一直看得到。VP = { open, sent, dirty, n }
let VP = null;
const vpCan = () => miniHasLyr() && !S.helper && (IS_OWNER || !!(VP && VP.open));
const vpPane = () => napp() && !!$('#nxVp');   // 手机版面：单子长在下半屏那一页，全屏播放里不再放第二份
const vpAuto = () => vpCan() && !vpPane() && !!VP && !!(VP.open || VP.n || VP.sent);   // 有单子：全屏歌词自己就带着它，不用再点进去
function vpUi() {
  { const f = $('#plfs'); if (f && vpAuto()) vpOpen(f); }
  const b = $('#vpEnt'); if (!b) return; const on = vpCan(); b.hidden = !on; if (!on) return;
  const v = VP || {}, n = v.n || 0;
  b.innerHTML = `<b>人声制作单</b><span>${v.sent && v.dirty ? n + ' 处 · 有改动未提交' : v.sent ? '已提交 · ' + n + ' 处' : n ? '已标 ' + n + ' 处 · 未提交' : '在歌词里写想要的效果'}${IS_OWNER && !v.open ? ' · 客户不可见' : ''}</span>`;
  b.onclick = () => { if (vpPane()) { b.dispatchEvent(new Event('cu-vp')); return vpOpen($('#nxVp'), true); } store.set('review:plly', '1'); playFull(); vpOpen($('#plfs'), true); };
  try { if (sessionStorage.getItem('vp:open') === S.slug) { sessionStorage.removeItem('vp:open'); b.onclick(); } } catch (e) {}   // 从 vp/#歌码 链接进来的：直接打开
}
let NOTICE = '';
function drawNotice() {
  const pn = $('#pnotice'), eb = $('#pnedit'); if (!pn || !eb) return;
  pn.hidden = !NOTICE; pn.innerHTML = NOTICE ? '<b>刀大厨</b>' + esc(NOTICE).replace(/\n/g, '<br>') : '';
  eb.hidden = !IS_OWNER; eb.textContent = NOTICE ? '✎ 编辑公告' : '＋ 写公告';
  eb.onclick = () => {
    pn.hidden = false; eb.hidden = true;
    pn.innerHTML = '<b>刀大厨 · 公告</b><textarea id="pntx" rows="3" maxlength="1000" placeholder="例如：这一版重点调了人声，其余不变（留空保存即清除）"></textarea><div class="pnbt"><button class="press" id="pnsv">保存</button><button class="press" id="pncx">取消</button><span id="pnst"></span></div>';
    const ta = $('#pntx'); ta.value = NOTICE; ta.focus();
    $('#pncx').onclick = drawNotice;
    $('#pnsv').onclick = async () => { $('#pnst').textContent = '保存中…';
      try { const r = await fetch(API_BASE + '/radm/notice', { method: 'POST', headers: { Authorization: 'Bearer ' + store.get('insights:key'), 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, text: ta.value }) });
        if (!(await r.json()).ok) throw 0; NOTICE = ta.value.trim(); drawNotice(); } catch (e) { $('#pnst').textContent = '没保存上，再试一次'; } };
  };
}
async function loadReplies() {
  if (!WK) return;
  try {
    const j = await (await fetch(API_BASE + '/cr?s=' + S.slug + '&lid=' + lid + '&k=' + encodeURIComponent(WK) + (S.helper ? '&hp=' + encodeURIComponent(store.get('review:hp') || '') : ''), { cache: 'no-store' })).json();
    if (!j.ok) return;
    FBV = j.fbv || {}; FBQ = j.fbq || {};
    REPLIES = new Map(j.replies.map(x => [rk(x.ver, x.t, x.m), x]));
    ONOTES = j.onotes || [];
    OTHERS = j.others || [];
    MSGS = j.msgs || [];
    if (HUSH) { FBV = null; FBQ = {}; OTHERS = []; MSGS = MSGS.filter(x => x.who === 'o'); }
    NOTICE = (j.notice && j.notice.text) || ''; drawNotice(); VP = j.vp || VP; vpUi();
    verCheck(); newsCheck();
    render(); renderOk();
  } catch (e) {}
}
// 进页面提醒：刀大厨回复 / 处理了你的评论、或在评论下给你发了消息 → 顶部一条提示（点了跳到那条）+ 那条评论前小红点；看过的状态记在本机
let NEWK = new Set();
function myKeys() {
  const ks = new Map();
  V.forEach((v, i) => { try { const s = JSON.parse(store.get(dataKey(i)) || '{}');
    (s.notes || []).forEach(o => ks.set(rk(v.ver, o.t, o.m), i));
    const ov = (s.overall || '').trim(); if (ov) ks.set(rk(v.ver, 0, '整体：' + ov.slice(0, 120)), i); } catch (e) {} });
  return ks;
}
function newsCheck() {
  if (IS_OWNER) return;
  const mine = myKeys(); if (!mine.size) return;
  const sk = 'review:seen:' + S.slug; let seen = null;
  try { seen = JSON.parse(store.get(sk) || 'null'); } catch (e) {}
  const first = !seen, since = Date.now() - 7 * 864e5; seen = seen || {};   // 第一次（还没记录过）只提醒最近 7 天的
  let nr = 0, nd = 0, go = null; const next = {};
  mine.forEach((i, k) => {
    const r = REPLIES.get(k) || {}, o = seen[k] || {}, fresh = !first || (r.updated || 0) > since;
    const om = MSGS.filter(x => x.who === 'o' && rk(x.ver, x.t, x.m) === k).reduce((m, x) => Math.max(m, x.ts || 0), 0);
    let hit = false;
    if (r.reply && r.reply !== o.r && fresh) { nr++; hit = true; }
    if (om > (o.m || 0) && (!first || om > since)) { nr++; hit = true; }
    if (r.done && !o.d && fresh) { nd++; hit = true; }
    if (hit) { NEWK.add(k); if (!go || i > go.i) go = { i, k }; }   // 跳到最新那一版里的那条
    next[k] = { r: r.reply || '', d: r.done ? 1 : 0, m: om };
  });
  const save = () => store.set(sk, JSON.stringify(next));
  if (nr || nd) newsBar([nr && '回复了 ' + nr + ' 条', nd && '处理了 ' + nd + ' 条'].filter(Boolean).join(' · '), go, { shown: save });   // 弹出来才记为看过
  else save();
}
// 新版本提醒：记住这台设备见过哪些版本；刀大厨上传了新的，进页面时正中弹一张卡片（和评论新动态同一种）。第一次来只记下，不弹
function verCheck() {
  if (IS_OWNER) return;
  const sk = 'review:vseen:' + S.slug; let seen = null;
  try { seen = JSON.parse(store.get(sk) || 'null'); } catch (e) {}
  const save = () => store.set(sk, JSON.stringify(V.map(v => v.ver)));
  const fresh = Array.isArray(seen) ? V.map((v, i) => [v, i]).filter(([v]) => !seen.includes(v.ver)) : [];
  if (!fresh.length) return save();
  const [v, i] = fresh[fresh.length - 1];
  newsBar('', null, { title: '刀大厨更新了新版本', sub: vname(v) + (v.date ? ' · ' + v.date.slice(5).replace('-', ' 月 ') + ' 日' : '') + (fresh.length > 1 ? ' 等 ' + fresh.length + ' 版' : ''), btn: '去听', shown: save, keep: true,
    act: async () => { if (i !== vi) await switchTo(i); scrollTo({ top: 0, behavior: 'smooth' }); try { if (!$('#play').disabled) a.play(); } catch (e) {} } });
}
// 页面开着时发现更新：每 60 秒（页面在前台时）和从别的 App 切回来时查一次 /rs。
// 有新版本 → 弹「更新了新版本」，点了软刷新直接切到新版（不重新输密码）；最终文件开放了 → 弹「最终文件已准备好」，下载按钮原地亮起来
let liveBusy = false, liveAt = 0, liveFinal = false; const liveSeen = new Set();   // 已经提示过的新版本：点了「稍后」不再反复弹
const dlReady = (d, f) => !!(d && d.on && (f || d.link));
async function liveCheck() {
  if (IS_OWNER || liveBusy || document.hidden || Date.now() - liveAt < 20000 || !window.SONG_LIVE) return;
  liveBusy = true; liveAt = Date.now();
  try {
    const tok = store.get('review:tok') || '', hp = store.get('review:hp') || '';
    const j = await window.cuRead(SONG_LIVE.api + '/rs?s=' + S.slug + (tok ? '&tok=' + tok : '') + (/^[0-9a-f]{24}$/.test(hp) ? '&hp=' + hp : ''), minePws());
    if (!j.ok || !j.song || j.song.locked) return;
    try {   // 进度有变化（刀大厨改了阶段 / 预计时间）：当场换掉进度条，客户不用刷新
      const np = j.song.prog;
      if (np && S.prog && JSON.stringify(np) !== JSON.stringify(S.prog)) { S.prog = np; const sp = document.querySelector('.sprog'); if (sp) sp.outerHTML = progHtml(S.prog); try { renderUrge(); renderOk(); renderFee(); } catch (e) {} }
    } catch (e) {}
    const nv = (j.song.versions || []).filter(v => !isRefV(v.ver)), fresh = nv.filter(v => !V.some(x => x.ver === v.ver) && !liveSeen.has(v.ver));
    if (fresh.length && !$('#newsb')) {
      const v = fresh[fresh.length - 1];
      fresh.forEach(x => liveSeen.add(x.ver));
      newsBar('', null, { title: '刀大厨更新了新版本', sub: vname(v).trim() + (v.date ? ' · ' + v.date.slice(5).replace('-', ' 月 ') + ' 日' : '') + (fresh.length > 1 ? ' 等 ' + fresh.length + ' 版' : ''), btn: '去听',
        shown: () => store.set('review:vseen:' + S.slug, JSON.stringify(V.map(x => x.ver))),
        act: () => { store.set('review:vseen:' + S.slug, JSON.stringify(nv.map(x => x.ver))); softReload(v.ver); } });
    }
    const d = j.song.dl || {};
    if (!liveFinal && !dlReady(DL, S.final) && dlReady(d, j.song.final)) {
      liveFinal = true; Object.assign(DL, d); if (j.song.final) S.final = j.song.final; try { dlUi(); } catch (e) {}
      newsBar('', null, { title: '最终文件已准备好', sub: '点下面的按钮就能下载', btn: '去下载', act: () => { const b = $('#dlBtn'); if (b) { b.scrollIntoView({ behavior: 'smooth', block: 'center' }); b.animate([{ boxShadow: '0 0 0 0 rgba(226,192,122,.7)' }, { boxShadow: '0 0 0 14px rgba(226,192,122,0)' }], { duration: 900, iterations: 3, delay: 300 }); } } });
    }
  } catch (e) {} finally { liveBusy = false; }
}
setInterval(liveCheck, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) liveCheck(); });
if (HUSH && store.get('insights:hush') !== 'keep') {   // 藏着的时候页面一直开着：到点（或切回来时）把客户评论补回来
  let t = 0;
  const back = () => {
    clearTimeout(t);
    if (!HUSH) return;
    if (hushNow()) { t = setTimeout(back, Math.min(Math.max(0, HUSH_UNTIL - Date.now()) + 200, 864e5)); return; }
    HUSH = false; okAll = null; okAt = 0;
    if (fbAsked) clientFb(true);
    loadReplies(); try { renderOk(); } catch (e) {}
  };
  setTimeout(back);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) back(); });
  addEventListener('focus', back);
}
let NEWSQ = [], newsBusy = false;   // 同时有新版本和评论动态：一张看完再弹下一张
function newsBar(txt, go, opt) {
  const kind = o => o && o.title || '', i = NEWSQ.findIndex(n => kind(n[2]) === kind(opt));
  if (i < 0) NEWSQ.push([txt, go, opt]); else if (!(opt && opt.keep)) NEWSQ[i] = [txt, go, opt];   // 还没弹出来的同一类只留最新的（keep：已经排着就不盖掉）
  newsNext();
}
function newsNext() {
  if (newsBusy || !NEWSQ.length) return;
  newsBusy = true;
  afterTour(() => newsShow(...NEWSQ.shift()), () => $('#paySheet'));   // 等引导走完或跳过、付款卡片关掉
}
function newsShow(txt, go, opt) {   // 屏幕正中一张卡片，背后压暗；点「查看」跳到那条，点空白或「稍后」关掉
  if (opt && opt.shown) opt.shown();
  const w = document.createElement('div'); w.id = 'newsb'; w.className = 'newsw';
  w.innerHTML = '<div class="newsc" role="dialog" aria-modal="true"><span class="nwd big"></span><b>' + esc(opt && opt.title || '刀大厨' + txt) + '</b><p>' + esc(opt && opt.sub || '你的评论有新动态') + '</p><button type="button" class="press ngo">' + esc(opt && opt.btn || '查看') + '</button><button type="button" class="press nlt">稍后</button></div>';
  document.body.appendChild(w); requestAnimationFrame(() => w.classList.add('show'));
  const close = () => { w.classList.remove('show'); setTimeout(() => { w.remove(); newsBusy = false; newsNext(); }, 400); };
  w.onclick = e => { if (e.target === w) close(); };
  w.querySelector('.nlt').onclick = close;
  w.querySelector('.ngo').onclick = async () => { close(); if (opt && opt.act) return opt.act(); if (!go) return;
    if (go.i !== vi) await switchTo(go.i);
    const el = [...document.querySelectorAll('#list .row, #ovthr')].find(x => x.dataset.k === go.k);
    if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.animate([{ background: 'rgba(200,100,79,.18)' }, { background: 'transparent' }], { duration: 1600, delay: 300 }); } };
}
// 评论下的对话：客户在这条评论下给你回复（有你的回复，或这是你写的评论时才出现输入框）；发送后你的微信会收到推送
function thread(row, ver, tm, m, canReply) {
  const key = x => x.ver === ver && x.t === Math.round(tm * 10) / 10 && x.m === m;
  const box = document.createElement('div'); box.className = 'thr';
  const draw = () => {
    const ms = MSGS.filter(key);
    box.innerHTML = ms.map(x => `<div class="tm ${x.who === 'o' ? 'o' : 'c'}"><b>${x.who === 'o' ? '刀大厨' : '我'}</b>${esc(x.text)}<i>${tstr(x.ts)}</i></div>`).join('')
      + (canReply || ms.length ? '<div class="tin"><input maxlength="300" placeholder="回复刀大厨…"><button type="button">发送</button></div>' : '');
    const inp = box.querySelector('input'); if (!inp) return;
    const send = async () => { const v = inp.value.trim(); if (!v || !WK) return; inp.disabled = true;
      try { const r = await fetch(API_BASE + '/cm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, k: WK, ver, t: tm, m, text: v, lid }) });
        const j = await r.json(); if (!j.ok) throw 0; MSGS.push({ ver, t: Math.round(tm * 10) / 10, m, who: 'c', text: v, ts: j.ts || Date.now() }); draw(); }
      catch (e) { inp.disabled = false; hud('没发出去，检查网络再试'); } };
    box.querySelector('button').onclick = send; inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); send(); } };
  };
  draw(); row.querySelector('.m').appendChild(box);
}
function render(newId) {
  const list = $('#list'); list.innerHTML = '';
  const isDone = o => { const r = REPLIES.get(rk(cur.ver, o.t, o.m)); return !!(r && r.done); };
  const order = notes.filter(o => !isDone(o)).concat(notes.filter(isDone));
  let sep = false;
  order.forEach(o => {
    if (!sep && isDone(o)) { sep = true; list.appendChild(doneSep()); }
    const row = document.createElement('div'); row.className = 'row' + (o.id === newId ? ' new' : '');
    row.innerHTML = '<button class="t press"></button><div class="m"></div><button class="x" aria-label="删除"><svg viewBox="0 0 12 12"><path d="M2 2l8 8M10 2 2 10"/></svg></button>';
    const t = row.querySelector('.t'); t.textContent = fmtR(o);
    t.onclick = () => { if (o.nt) return; seek(o.t); if (a.paused && !$('#play').disabled) a.play(); };
    row.querySelector('.m').textContent = o.m; row.dataset.id = o.id; if (o === EDIT) row.classList.add('ed');
    if (napp() && !REPLIES.get(rk(cur.ver, o.t, o.m))) row.querySelector('.m').onclick = e => { if (!e.target.closest('button,a,input,textarea,video,.thr') && !String(getSelection())) editNote(o); };   // 已有回复或已处理的不改：回复是按原文对上的
    if (o.v) row.querySelector('.m').appendChild(clipView(o.v));
    if (o.id) { const ts = document.createElement('span'); ts.className = 'ts'; ts.textContent = tstr(o.id); row.querySelector('.m').appendChild(ts); }   // 评论发表时间
    decorate(row, REPLIES.get(rk(cur.ver, o.t, o.m)));
    row.dataset.k = rk(cur.ver, o.t, o.m); if (NEWK.has(row.dataset.k)) row.querySelector('.m').insertAdjacentHTML('afterbegin', '<span class="nwd" title="刀大厨有新动态"></span>');
    { const rr = REPLIES.get(rk(cur.ver, o.t, o.m)); thread(row, cur.ver, o.t, o.m, !!(rr && rr.reply)); }
    if (IS_OWNER) {   // 你自己的评论：圆圈标完成（插件里同步）
      const dk = rk(cur.ver, o.t, o.m), ok = document.createElement('button'); ok.className = 'ok' + (isDone(o) ? ' on' : ''); ok.setAttribute('aria-label', '标完成'); ok.title = isDone(o) ? '取消完成' : '标完成';
      ok.innerHTML = '<svg viewBox="0 0 12 12"><path d="M2.5 6.3 5 8.6 9.6 3.6"/></svg>';
      ok.onclick = async () => { const was = REPLIES.get(dk), done = !(was && was.done);
        REPLIES.set(dk, { ...(was || { ver: cur.ver, t: o.t, m: o.m }), done: done ? 1 : 0 }); render();
        try { const r = await fetch(API_BASE + '/cr', { method: 'POST', headers: { Authorization: 'Bearer ' + store.get('insights:key'), 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, ver: cur.ver, t: o.t, m: o.m, done }) });
          if (!(await r.json()).ok) throw 0; } catch (e) { if (was) REPLIES.set(dk, was); else REPLIES.delete(dk); render(); alert('没存上，检查网络再试'); } };
      row.querySelector('.x').before(ok);
    }
    row.querySelector('.x').onclick = () => {
      row.classList.add('out');
      setTimeout(() => { const at = notes.indexOf(o), v = vi; notes = notes.filter(n => n !== o); render(); save(); updateCta();
        dispatchEvent(new CustomEvent('cu-del', { detail: { ok: () => v === vi, back: () => { if (v !== vi || notes.includes(o)) return; notes.splice(Math.max(0, at), 0, o); render(o.id); save(); updateCta(); } } })); }, 260);   // 手机版面用它做「撤回」
    };
    list.appendChild(row);
  });
  const ow = IS_OWNER ? [] : ONOTES.filter(o => o.ver === cur.ver);
  if (ow.length) {
    const hd = document.createElement('div'); hd.className = 'donesep'; hd.textContent = '刀大厨的评论'; list.insertBefore(hd, list.firstChild);
    let at = hd.nextSibling;
    ow.forEach(o => {
      const row = document.createElement('div'); row.className = 'row ow';
      row.innerHTML = '<button class="t press"></button><div class="m"></div>';
      row.querySelector('.t').textContent = fmt(o.t);
      row.querySelector('.t').onclick = () => { seek(o.t); if (a.paused && !$('#play').disabled) a.play(); };
      row.querySelector('.m').textContent = o.m;
      if (o.can) {   // 助理：刀大厨写在待确认版本上的批注，改完点圆圈标「改好了」，两边同一个「已处理」
        const dk = rk(o.ver, o.t, o.m), was = REPLIES.get(dk), on = !!(was && was.done), ok = document.createElement('button');
        if (on) decorate(row, { done: 1 });
        ok.className = 'ok' + (on ? ' on' : ''); ok.title = on ? '取消改好' : '改好了'; ok.setAttribute('aria-label', ok.title); ok.innerHTML = '<svg viewBox="0 0 12 12"><path d="M2.5 6.3 5 8.6 9.6 3.6"/></svg>';
        ok.onclick = async () => { REPLIES.set(dk, { ...(was || { ver: o.ver, t: o.t, m: o.m }), done: on ? 0 : 1 }); render();
          try { const r = await fetch(API_BASE + '/hp/done', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tok: store.get('review:hp'), slug: S.slug, ver: o.ver, t: o.t, m: o.m, done: !on }) }); if (!(await r.json()).ok) throw 0; }
          catch (e) { if (was) REPLIES.set(dk, was); else REPLIES.delete(dk); render(); hud('没存上，检查网络再试'); } };
        row.appendChild(ok);
      }
      thread(row, o.ver, o.t, o.m, true);
      list.insertBefore(row, at);
    });
  }
  // 「大家可见」：别人的评论排在自己的后面，只读；自己这台设备写的不重复列
  const own = new Set(notes.map(o => rk(cur.ver, o.t, o.m))), ovMine = ovFull().trim();
  const ot = IS_OWNER ? [] : OTHERS.filter(o => o.ver === cur.ver && !(o.all ? o.m === ovMine : own.has(rk(o.ver, o.t, o.m))))
    .sort((a, b) => (a.nt ? 1e9 : a.t) - (b.nt ? 1e9 : b.t));
  if (ot.length) {
    const hd = document.createElement('div'); hd.className = 'donesep'; hd.textContent = '其他人的评论'; list.appendChild(hd);
    ot.forEach(o => {
      const k = o.ver + '|' + o.t + '|' + o.who + '|' + o.m, r = REPLIES.get(rk(o.ver, o.t, o.all ? '整体：' + o.m.slice(0, 120) : o.m));
      const row = document.createElement('div'); row.className = 'row ot' + (othersSeen.has(k) ? '' : ' new') + (r && r.done ? ' dn' : ''); othersSeen.add(k);
      row.innerHTML = '<button class="t press"></button><div class="m"><span class="who"></span><span class="tx"></span></div>';
      const t = row.querySelector('.t'); t.textContent = o.nt ? '整体' : fmt(o.t);
      t.onclick = () => { if (o.nt) return; seek(o.t); if (a.paused && !$('#play').disabled) a.play(); };
      row.querySelector('.who').textContent = o.who;
      row.querySelector('.tx').textContent = o.m + (o.v ? '（附录屏）' : '') + (r && r.done ? ' · 已处理' : '');
      list.appendChild(row);
    });
  }
  $('#n').textContent = notes.length; $('#empty').hidden = notes.length > 0 || ow.length > 0 || ot.length > 0;
  drawOverall();
}
// 整体评论下面：你的回复 / 已读 / 对话（键 = 版本 + 时间 0 + 「整体：」前 120 字）
function drawOverall() {
  try { ovUi(); } catch (e) {}
  const ta = $('#overall'), v = ovFull(); let w = document.getElementById('ovthr'); if (w) w.remove();
  if (!v) return;
  const m = '整体：' + v.slice(0, 120), r = REPLIES.get(rk(cur.ver, 0, m)), has = !!(r && (r.reply || r.read || r.done)) || MSGS.some(x => x.ver === cur.ver && x.t === 0 && x.m === m);
  if (!has) return;
  w = document.createElement('div'); w.id = 'ovthr'; w.className = 'row ovrow'; w.innerHTML = '<div class="m"></div>';
  decorate(w, r); w.dataset.k = rk(cur.ver, 0, m); if (NEWK.has(w.dataset.k)) w.querySelector('.m').insertAdjacentHTML('afterbegin', '<span class="nwd"></span>');
  thread(w, cur.ver, 0, m, !!(r && r.reply)); ta.after(w);
}
// 整体感觉的「发送」：点了才提醒你；发过的原文记在本机，改了字按钮又亮起来
function ovKey() { return 'ovs:' + dataKey(vi); }
function ovUi() {
  const b = $('#ovsend'); if (!b) return; const v = ovFull();
  if (ME || IS_OWNER || !WK) { b.hidden = true; return; }
  const sent = !!v && store.get(ovKey()) === v; b.hidden = false; b.disabled = !v || sent || b.dataset.busy === '1';
  b.classList.toggle('done', sent); b.textContent = b.dataset.busy === '1' ? '发送中…' : sent ? '✓ 已发送，刀大厨能看到' : '发送给刀大厨';
}
$('#ovsend').onclick = async () => {
  const b = $('#ovsend'), v = ovFull(); if (!v || b.dataset.busy === '1') return;
  save(); b.dataset.busy = '1'; ovUi();
  try { const j = await track(vi, true, false, true); if (!j || !j.ok) throw 0; store.set(ovKey(), v); hud('已发送，刀大厨会收到提醒'); }
  catch (e) { hud('没发送成功，检查网络再试'); }
  b.dataset.busy = ''; ovUi();
};
$('#overall').addEventListener('input', () => { save(); updateCta(); grow($('#overall')); ovUi(); });
$('#overall').addEventListener('change', () => drawOverall());

/* ───────── 发送 ───────── */
const hud = (msg, ms = 2600) => { const h = $('#hud'); h.textContent = msg; h.classList.add('show'); clearTimeout(hud.t); hud.t = setTimeout(() => h.classList.remove('show'), ms); };
// 艺人确认当前版本没有问题、可以准备交付（按版本记，换了新版本要重新确认；你自己的设备不显示按钮，只显示谁确认了）
const OKS = {}; let okLoaded = false, okAll = null, okAt = 0, OKN = { need: 1, got: 0 };
// 交付政策：每版交付后超过 72 小时仍无反馈（周末照常计时），视为无意见。只对待审听的最新版本、且这一版还没写过意见时计时
const winH = () => (S.prog && (S.prog.r || 0) >= 3 ? 24 : 72);   // 前三轮宽松 72 小时，第 4 轮起压缩到 24 小时
const autoInfo = ext => {
  if (cur !== V[V.length - 1] || !cur.ts || !S.prog || S.prog.s !== 4) return null;
  return { left: winH() * 36e5 + (ext ? 864e5 : 0) - (Date.now() - cur.ts), ext };
};
// 写了意见但没点「反馈写完了」：最后一条意见后 24 小时自动确认（和 worker.js 的 QUIET 一致）
const QUIET = 864e5;
const quietTxt = () => { const at = FBQ[cur.ver] || 0, g = S.prog; if (!g || g.s !== 4 || cur !== V[V.length - 1] || at <= ((g.at && g.at[4]) || 0)) return '';
  const l = Math.min(QUIET, at + QUIET - Date.now()); return l <= 0 ? '即将' : (l > QUIET - 6e4 ? '24 小时' : leftTxt(l)) + '后'; };
const leftTxt = ms => { const m = Math.ceil(ms / 6e4), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mi = m % 60; return d ? d + ' 天 ' + h + ' 小时' : h ? h + ' 小时 ' + mi + ' 分' : mi + ' 分钟'; };
// 客户这边：刀大厨上传了最终文件就在确认区上方提示，按当前能不能下载给对应的按钮
function finUi() {
  const el = $('#finBar'); if (!el) return;
  if (IS_OWNER || !S.final) { el.hidden = true; return; }
  const sz = S.final.size >= 1e9 ? (S.final.size / 1e9).toFixed(1) + 'GB' : Math.max(1, Math.round(S.final.size / 1048576)) + 'MB';
  const [t, sub, btn] = DL.on ? ['最终文件已就绪', S.final.name + ' · ' + sz, '下载']
    : DL.trust && payConfirmed() ? ['最终文件已上传', (() => { const n = oweList().reduce((x, y) => x + y.a, 0); return n ? '付款 ' + yuan(n) + ' 后即可领取' : '付款后即可领取'; })(), '付款领取']
    : DL.trust ? ['最终文件已准备好', '确认整首歌通过后，即可付款领取', '']
    : ['最终文件已上传', '结清费用后开放下载', ''];
  el.hidden = false; el.innerHTML = '<div><b>' + t + '</b><span>' + esc(sub) + '</span></div>' + (btn ? '<button class="press">' + btn + '</button>' : '');
  const b = el.querySelector('button'); if (b) b.onclick = () => $('#dlBtn').click();
}
async function renderOk() {
  try { finUi(); } catch (e) {}
  const bar = $('#okbar'); if (!bar || !WK) return;
  const owner = ME || !!store.get('insights:key');
  if (owner) {
    if (HUSH) okAll = [];
    else if (okAll === null || Date.now() - okAt > 55000) { okAt = Date.now(); okAll = okAll || []; try { const j = await (await fetch(API_BASE + '/okq?s=' + S.slug, { headers: { Authorization: 'Bearer ' + store.get('insights:key') }, cache: 'no-store' })).json(); if (j.all) okAll = j.all; } catch (e) {} }
    const mine = okAll.filter(x => x.ver === cur.ver); bar.hidden = !mine.length; bar.className = 'okbar done';
    if (HUSH) bar.textContent = '';
    if (S.prog && S.prog.s === 8 && !mine.length && !HUSH) { bar.hidden = false; bar.className = 'okbar auto done'; bar.textContent = '⏱ 无反馈已自动确认，交付结算中'; return; }
    const ai = !mine.length && !notes.length && FBV && !FBV[cur.ver] ? autoInfo(okAll.some(x => x.ver === 'ext:' + cur.ver)) : null;
    bar.hidden = !mine.length && !ai; if (ai) bar.className = 'okbar auto' + (ai.left <= 0 ? ' done' : '');
    bar.textContent = mine.length ? '✓ ' + mine.map(x => x.name || '歌手').join('、') + ' 已确认 ' + vname(cur) + ' 整首通过' : ai ? (ai.left <= 0 ? '✓ 超过反馈时限无意见，已视为无意见，可进入母带交付' : '⏳ 自动确认倒计时 ' + leftTxt(ai.left) + (ai.ext ? ' · 已延长 24 小时' : '')) : '';
    // 客户页的「这一版没有问题了」待审听时默认显示，不想让客户看到就在这里手动隐藏（prog.okx = 1）；客户点了「反馈已完毕」也在这里看到
    const fbd = okAll.filter(x => x.ver === 'fb:' + cur.ver);
    if (fbd.length) { bar.hidden = false; bar.textContent = (bar.textContent ? bar.textContent + ' · ' : '') + '📝 ' + fbd.map(x => x.name || '歌手').join('、') + ' 已表示 ' + vname(cur) + ' 反馈完毕'; }
    if (!fbd.length && !mine.length && FBV && FBV[cur.ver] === 2 && quietTxt()) { bar.hidden = false; bar.className = 'okbar auto'; bar.textContent = '⏳ ' + quietTxt() + '自动确认反馈已写完，转修改中'; }
    if (S.prog && cur === V[V.length - 1] && S.prog.s === 4) {
      const on = !S.prog.okx; bar.hidden = false; bar.insertAdjacentHTML('beforeend', '<button type="button" class="okown' + (on ? ' on' : '') + '">客户页「整首歌通过」：' + (on ? '已显示 · 点击隐藏' : '已隐藏 · 点击显示') + '</button>');
      bar.querySelector('.okown').onclick = async () => { const g = S.prog, n = { ...g, okx: on ? 1 : 0 };
        try { const r = await fetch(API_BASE + '/radm/meta', { method: 'POST', headers: { Authorization: 'Bearer ' + store.get('insights:key'), 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, prog: n }) }); if (!(await r.json()).ok) throw 0; S.prog = n; renderOk(); } catch (e) { hud('没保存上，检查网络再试'); } };
    }
    return;
  }
  if (!okLoaded) { okLoaded = true; try { const j = await (await fetch(API_BASE + '/okq?s=' + S.slug + '&lid=' + lid + '&v=' + encodeURIComponent(cur.ver), { cache: 'no-store' })).json(); (j.mine || []).forEach(x => { OKS[x.ver] = x.ts; }); OKN = { need: j.need || 1, got: j.got || 0, fgot: j.fgot || 0 }; } catch (e) {} }
  if (S.prog && S.prog.s === 8 && cur === V[V.length - 1]) { bar.hidden = false; bar.className = 'okbar settle'; bar.innerHTML = '<div class="okset"><b>交付结算</b>整首歌已确认通过。' + (Q && Array.isArray(Q.people) && Q.people.length && Q.people.every(p => p.fin) ? '费用已结清，等待交付成品。' : '结清尾款后，即交付成品。') + '</div>';
    // 点错了：还没领最终文件前可以撤回自己的确认，退回待审听（刀大厨会收到推送）
    if (OKS[cur.ver] && !store.get('review:got:' + S.slug)) { bar.insertAdjacentHTML('beforeend', '<button type="button" class="okundo">撤回确认</button>');
      bar.querySelector('.okundo').onclick = async () => { const v = cur.ver, u = bar.querySelector('.okundo'); u.disabled = true; u.textContent = '撤回中…';
        try { const j = await (await fetch(API_BASE + '/ok', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, k: WK, ver: v, lid, on: 0 }) })).json();
          if (!j.ok) throw 0; delete OKS[v];
          if (j.s && S.prog) { S.prog = { ...S.prog, s: j.s, at: { ...(S.prog.at || {}), [j.s]: Date.now() } }; const sp = document.querySelector('.sprog'); if (sp) sp.outerHTML = progHtml(S.prog); try { renderFee(); } catch (e) {} }
          renderOk(); hud('已撤回确认，回到待审听', 3000);
        } catch (e) { u.disabled = false; u.textContent = '撤回确认'; hud('没撤回成功，检查网络再试'); } }; }
    return; }
  const pg = S.prog, rn = pg && pg.s === 4 ? (pg.r || 0) + 1 : 0, hint = rn >= 4 ? '第 ' + rn + ' 轮 · 反馈时限 24 小时' : '';
  const latest = cur === V[V.length - 1], fbOn = !!OKS['fb:' + cur.ver], showOk = !!OKS[cur.ver] || !!(latest && S.prog && S.prog.s === 4 && !S.prog.okx && !fbOn)
    || !!(latest && DL.trust && S.final && !(S.prog && S.prog.s === 7) && !fbOn);   // 开了自助领取、也传了最终文件：最新版一定给客户确认按钮，不然领取栏写着「确认后付款领取」却没处点（出逃计划没设进度时卡住过）   // 「没有问题了」待审听的最新版默认显示，你可以手动隐藏；修改中 / 已点反馈完毕时不显示（意见还没改完，不能同时“没问题”）
  const mineFb = notes.length > 0 || !!ovFull(), anyFb = mineFb || !!(FBV && FBV[cur.ver] === 2);   // 别人写的意见也算这一版有反馈
  const canFb = latest && S.prog && ([4, 7].includes(S.prog.s) || fbOn) &&   // 每位歌手各点各的：别人点过转成修改中，你这边照样能点
    (fbOn || mineFb || (S.prog.s === 4 && anyFb));
  const dimFb = latest && !canFb && !!S.prog && S.prog.s === 4;   // 待审听、还没写意见：按钮先灰着露出来，点一下跳到评论框
  const v = cur.ver, on = !!OKS[v], ai = !on && !mineFb && FBV && !FBV[v] ? autoInfo(!!OKS['ext:' + v]) : null, auto = ai && ai.left <= 0;
  bar.hidden = false; bar.className = 'okbar' + (on || auto ? ' done' : canFb && !fbOn ? ' hasfb' : '');
  if (bar.dataset.st && bar.dataset.st !== v + bar.className + fbOn) bar.classList.add('sw'); bar.dataset.st = v + bar.className.replace(' sw', '') + fbOn;   // 状态变了才淡入，每分钟重画不闪
  bar.innerHTML = on ? '<span>✓ 已确认 ' + esc(vname(cur)) + ' 整首通过' + (OKN.need > 1 ? '，等其他歌手也确认后进入交付结算' : '，可以准备交付') + '</span><button type="button" class="okundo">撤回</button>'
    : auto ? '<span>✓ 超过反馈时限无意见，已视为没有意见，进入母带交付流程。有想法随时写在下面，会作为交付后微调处理</span>'
    : (() => { const hh = hint && !on ? '<div class="okhint">' + hint + '</div>' : '', txt = leftTxt(ai ? ai.left : 0) + '后自动确认' + (ai && ai.ext ? ' · 已延长 24 小时' : ''),
        late = ai && ai.left <= 432e5;
      const fb = canFb ? (fbOn ? '<div class="fbok">✓ 已告诉刀大厨：这一版反馈写完了' + (OKN.need > 1 && (OKN.fgot || 0) < OKN.need && !(S.prog && S.prog.s === 7) ? '<br><small>还等其他歌手写完反馈（' + Math.max(1, OKN.fgot || 0) + '/' + OKN.need + '），再开始修改</small>' : '') + '</div>' : '<button type="button" class="fbbtn">反馈写完了，开始修改</button>' + (quietTxt() ? '<div class="okcd">' + quietTxt() + '自动确认这一版反馈已写完</div>' : '')) : dimFb ? '<button type="button" class="fbbtn dim">反馈写完了，开始修改</button>' : '';
      const btn = !showOk ? '' : '<button type="button" class="okbtn">整首歌通过，可以交付</button>' + (ai ? '<div class="okcd' + (late ? ' late' : '') + '">' + txt + '</div>' : '');
      // 两个按钮写明按下去的结果，不写「没有问题了」（分不清是整首没问题，还是除了提过的都没问题）；这一版有意见时「反馈写完了」是主按钮，「整首歌通过」只留一行小字
      return (showOk ? hh : '') + (canFb && !fbOn ? fb + btn : btn + fb) + (showOk && late && !ai.ext ? '<button type="button" class="okext">还需要时间？延长 24 小时</button>' : ''); })();
  if (!bar.innerHTML) bar.hidden = true;
  const set = async flag => { if (flag) OKS[v] = Date.now(); else delete OKS[v]; renderOk();
    try { const j = await (await fetch(API_BASE + '/ok', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, k: WK, ver: v, lid, on: flag ? 1 : 0 }) })).json();
      if (j.s && S.prog && S.prog.s !== j.s) { S.prog = { ...S.prog, s: j.s, at: { ...(S.prog.at || {}), [j.s]: Date.now() } };   // 人齐了转交付结算 / 撤回退回待审听：当场换掉进度条、确认区、尾款
        const sp = document.querySelector('.sprog'); if (sp) sp.outerHTML = progHtml(S.prog); renderOk(); renderFee(); }
    } catch (e) {} };
  const b5 = bar.querySelector('.fbbtn.dim'); if (b5) b5.onclick = () => { $('#txt').focus(); hud('先写下想改的地方'); };
  const b4 = bar.querySelector('.fbbtn:not(.dim)'); if (b4) b4.onclick = async () => {   // 反馈写完了：服务端立刻转修改中、开始算下一版；页面上马上换成下一版预计
    OKS['fb:' + v] = Date.now(); renderOk();   // 费用单上的歌手都点了，服务端才转修改中；只有自己一位时直接换
    const go = () => { if (S.prog && S.prog.s === 4 && cur === V[V.length - 1]) { const g = S.prog; g.s = 7; g.r = (g.r || 0) + 1; g.at = { ...(g.at || {}), 7: Date.now() };
      const sp = document.querySelector('.sprog'); if (sp) sp.outerHTML = progHtml(g); } renderOk(); };
    try { const j = await (await fetch(API_BASE + '/ok', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, k: WK, ver: 'fb:' + v, lid, on: 1 }) })).json();
      if (j.need) { OKN.need = j.need; OKN.fgot = j.got; } if (j.s === 7) go(); else renderOk(); } catch (e) {} };
  const b1 = bar.querySelector('.okbtn'); if (b1) b1.onclick = () => set(true);
  const b2 = bar.querySelector('.okundo'); if (b2) b2.onclick = () => set(false);
  const b3 = bar.querySelector('.okext'); if (b3) b3.onclick = async () => { OKS['ext:' + v] = Date.now(); renderOk();   // 最后 12 小时可延长一次 24 小时
    try { await fetch(API_BASE + '/ok', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, k: WK, ver: 'ext:' + v, lid, on: 1 }) }); } catch (e) {} };
}
setInterval(() => { if (!document.hidden) renderOk(); }, 60000);
function updateCta() {
  renderOk();
  const has = notes.length || ovFull();
  $('#cta').classList.toggle('show', false);   // 取消「发送给刀大厨」：评论写完自动同步，你那边直接收到通知
  $('#cta').classList.toggle('compact', $('#mini').classList.contains('show'));
  $('#badge').textContent = notes.length;
  if (!$('#cta').classList.contains('ok')) $('#ctaT').textContent = PUSH ? '发送给刀大厨' : '复制反馈';
}
function plainText() {
  const L = ['《' + S.title + '》' + vname(cur) + ' 反馈', ...notes.map(o => fmtR(o) + ' ' + o.m)];
  const ov = ovFull(); if (ov) L.push('整体：' + ov);
  return L.join('\n');
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); } catch (e) {
    const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
  }
}
function done(label) {
  const c = $('#cta'); c.classList.add('ok'); $('#ctaT').textContent = label;
  setTimeout(() => { c.classList.remove('ok'); updateCta(); }, 2600);
}
let busy = false;
$('#cta').onclick = async () => {
  if (busy) return;
  if (!PUSH) { await copy(plainText()); done('已复制'); hud('已复制，去微信粘贴发给我'); return; }
  busy = true; $('#ctaT').textContent = '发送中…';
  const ov = ovFull();
  const html = '<p><b>《' + esc(S.title) + '》' + esc(cur.ver) + '</b> · ' + notes.length + ' 条</p>'
    + notes.map(o => '<p><b>' + fmtR(o) + '</b>　' + esc(o.m) + '</p>').join('')
    + (ov ? '<p><b>整体：</b>' + esc(ov) + '</p>' : '')
    + '<p><a href="' + location.href.split('#')[0] + '">打开项目页面</a></p>';
  try {
    const r = await fetch('https://www.pushplus.plus/send', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: PUSH, title: '《' + S.title + '》' + vname(cur) + ' 反馈 · ' + notes.length + ' 条', content: html, template: 'html' }) });
    const j = await r.json(); if (j.code !== 200) throw new Error(j.msg);
    done('已发送'); hud('已发送，刀大厨会在微信收到'); track(vi, true, true);
    // 待审听的最新版发了意见：页面上马上换成「下一版预计 X月X日」（服务端同时转成修改中）
    if (S.prog && S.prog.s === 4 && cur === V[V.length - 1]) { const g = S.prog; g.s = 7; g.r = (g.r || 0) + 1; g.at = { ...(g.at || {}), 7: Date.now() };
      const box = document.querySelector('.sprog .eta'), html = etaBlock(g); if (box) box.outerHTML = html; else { const sp = document.querySelector('.sprog'); if (sp) sp.insertAdjacentHTML('beforeend', html); } }
  } catch (e) {
    await copy(plainText()); done('已复制'); hud('发送没成功，已帮你复制，请粘贴到微信发给我', 4000);
  } finally { busy = false; }
};

/* 底部迷你播放条：主播放区滚出视野时滑上来 */
$('#mpp').onclick = toggle;
const mbar = $('#mbar');
let mdrag = false;
const mseek = e => { const r = mbar.getBoundingClientRect(); scrubTo(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * dur()); };
mbar.addEventListener('pointerdown', e => { mdrag = true; mbar.setPointerCapture(e.pointerId); mseek(e); });
mbar.addEventListener('pointermove', e => { if (mdrag) mseek(e); });
mbar.addEventListener('pointerup', () => { mdrag = false; scrubEnd(true); });
mbar.addEventListener('pointercancel', () => { mdrag = false; scrubEnd(false); });
// 底部悬浮条：有歌词时一直在，显示正在唱的那句，点一下进全屏歌词；没歌词时照旧（波形滚出屏幕才出现）
let waveOut = false;
const miniHasLyr = () => !!(LYR && LYR.lines && LYR.lines.some(x => x.t != null));
function miniUi() { const L = miniHasLyr(), hint = L && !store.get('review:lyfsSeen'); $('#mini').classList.toggle('show', $('#app').classList.contains('in') && waveOut); $('#mini').classList.toggle('lyrm', L); $('#mini').classList.toggle('hint', hint); $('#plyr').hidden = !L; $('#plyr').classList.toggle('hint', hint); updateCta(); }   // 悬浮条只在波形滚出屏幕后出现（不挡播放键）；波形下面那行歌词一直在   // hint：没点开过全屏歌词前，悬浮条隔一会儿扫一道光
new IntersectionObserver(([en]) => { waveOut = !en.isIntersecting && en.boundingClientRect.top < 0; miniUi(); }, { threshold: 0, rootMargin: '-40px 0px 0px 0px' }).observe($('#wave'));
$('#plyr').onclick = () => lyrFull();
$('#mini').addEventListener('click', e => { if (e.target.closest('#mpp, #mbar')) return; playFull(); });   // 全屏播放（有歌词时里面带歌词）
if (S.cover) { const c = document.createElement('span'); c.className = 'mcv'; c.style.backgroundImage = "url('" + API_BASE + S.cover + "')"; $('#mini').prepend(c); }   // 悬浮条左边放封面（和你设备上的底部播放条一致）

/* ───────── 版本切换 ───────── */
/* ───────── 展开版本：每个版本一条波形，按阶段分组（编辑 / 混音 / 母带），一屏看三个，上下滚动，点一下切换 ───────── */
let vlistBuilt = false;
function drawPeaks(cv, pk, on) {
  const dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const gap = 2, bw = 2, n = Math.max(1, Math.floor((w + gap) / (bw + gap))), mid = h / 2; c.fillStyle = on ? '#ebe9e5' : 'rgba(236,234,230,.38)';
  for (let k = 0; k < n; k++) {
    const f = k / Math.max(1, n - 1) * (pk.length - 1), i = Math.floor(f), u = f - i, v = (pk[i] || 0) * (1 - u) + (pk[Math.min(pk.length - 1, i + 1)] || 0) * u;
    const bh = Math.max(2, v * (h - 6)); c.beginPath(); c.roundRect ? c.roundRect(k * (bw + gap), mid - bh / 2, bw, bh, 1) : c.rect(k * (bw + gap), mid - bh / 2, bw, bh); c.fill();
  }
}
function buildList() {
  const el = $('#vlist'); if (!el) return;
  const groups = []; V.forEach((v, i) => { const st = stageOf(v); if (!groups.length || groups[groups.length - 1].st !== st) groups.push({ st, items: [] }); groups[groups.length - 1].items.push(i); });
  el.innerHTML = '<div class="vscroll">' + groups.map(g => (STAGE[g.st] ? `<div class="vlh">${STAGE[g.st]}</div>` : '')
    + g.items.map(i => `<div class="vli press${V[i].hide || isLater(V[i]) ? ' hid' : ''}" role="button" tabindex="0" data-i="${i}"><span class="vlt"><b>${esc(vlab(V[i]))}</b><i>${esc(relTime(V[i].ts, V[i].date))} · ${fmt(V[i].duration)}${V[i].hide ? ' · 已隐藏' : ''}${isLater(V[i]) ? ' · ' + atLab(V[i].at) + ' 才公开' : ''}</i></span><canvas></canvas><button class="vcmp" aria-label="拿这一版和当前版本对比">对比</button><em class="vab"></em></div>`).join('')).join('') + '</div>';
  vlistBuilt = true; redrawList();
}
function redrawList() { document.querySelectorAll('#vlist .vli').forEach(b => drawPeaks(b.querySelector('canvas'), V[+b.dataset.i].peaks || [], +b.dataset.i === vi)); }
function markList() {
  if (!vlistBuilt) return;
  document.querySelectorAll('#vlist .vli').forEach(b => { const i = +b.dataset.i, on = i === vi; if (b.classList.contains('on') !== on) { b.classList.toggle('on', on); drawPeaks(b.querySelector('canvas'), V[i].peaks || [], on); }
    b.classList.toggle('isb', i === CMP); b.querySelector('.vab').textContent = CMP >= 0 ? (on ? 'A' : i === CMP ? 'B' : '') : ''; });
}
function setVlist(open) {
  const el = $('#vlist'), t = $('#vtog'); if (!el) return;
  el.hidden = !open; t.setAttribute('aria-expanded', open); t.classList.toggle('open', open); t.firstChild.textContent = open ? '收起' : '展开';
  store.set('review:vlist', open ? '1' : '0');
  if (open) {
    if (!vlistBuilt) buildList(); else redrawList();
    markList(); document.querySelectorAll('#vlist .vli').forEach(b => b.classList.toggle('on', +b.dataset.i === vi));
    const sc = el.querySelector('.vscroll'), cur0 = sc.querySelector('.vli.on'); if (cur0) sc.scrollTop = Math.max(0, cur0.offsetTop - sc.clientHeight / 2 + cur0.offsetHeight / 2);
  }
}
$('#vtog').onclick = () => setVlist($('#vlist').hidden);
$('#vlist').addEventListener('click', e => { const b = e.target.closest('.vli'); if (!b) return; const i = +b.dataset.i; if (e.target.closest('.vcmp')) { if (i !== vi) startCmp(i); return; } switchTo(i); });
$('#vlist').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('vli')) { e.preventDefault(); switchTo(+e.target.dataset.i); } });
addEventListener('resize', () => { if (!$('#vlist').hidden) redrawList(); });
function markSeg() {
  document.querySelectorAll('#seg .vrow').forEach(b => {
    const i = +b.dataset.i; let has = false;
    try { const d = JSON.parse(store.get(dataKey(i)) || '{}'); has = (d.notes || []).length > 0 || !!(d.overall || '').trim() || (d.tags || []).some(x => x); } catch (e) {}
    b.classList.toggle('has', has); b.classList.toggle('on', i === vi); b.setAttribute('aria-current', i === vi);
  });
  document.querySelectorAll('#seg .vg.old').forEach(g => {
    if (g.querySelector('.vrow.on') && g.dataset.seen !== String(vi)) { g.classList.add('open'); g.dataset.seen = String(vi); }   // 只在切换到这一版时自动展开；你手动收起后不再被自动弹开
    const s = g.querySelector('.vsum'); s.setAttribute('aria-expanded', g.classList.contains('open')); s.classList.toggle('has', !!g.querySelector('.vrow.has'));
  });
  if (typeof markList === 'function') markList();
  try { cmpFix(); } catch (e) {}   // 对比模式没初始化前（页面刚载入）不处理

}
function showMeta() {
  // 大字是歌名，小字是当前版本和日期
  const tag = fmtTag(vi);
  const latest = V.reduce((m, v) => (v.date && v.date > m ? v.date : m), '');
  $('#vmeta').innerHTML = esc(vname(cur) + ' · ' + relTime(cur.ts, cur.date) + (latest && latest !== cur.date ? ' · 曲目更新 ' + cdate(latest) : '')) + (tag === 'Lossless' ? '<span class="ftag ll"><svg viewBox="0 0 16 12" aria-hidden="true"><path d="M1 6h1.5M4 3.5v5M6.5 1v10M9 3v6M11.5 4.5v3M14 6h1"/></svg>Lossless'
      + (WFMT[vi] ? '<i>' + WFMT[vi].bits + '-bit / ' + (WFMT[vi].rate / 1000).toFixed(WFMT[vi].rate % 1000 ? 1 : 0) + ' kHz</i>' : '') + '</span>'
      : tag ? '<span class="ftag">' + esc(tag) + '</span>' : '');
  // 无损版本：波形下面时间中间显示一个醒目的 Lossless（照 Samply），代替段落名
  const ll = /wav|flac|alac/.test(cur.mime || ''), tm = document.querySelector('.times');
  if (tm) { tm.classList.toggle('isll', ll); let el = $('#llx'); if (!el) { el = document.createElement('span'); el.id = 'llx'; el.className = 'llx'; tm.insertBefore(el, $('#rem')); }
    el.innerHTML = ll ? '<svg viewBox="0 0 16 12" aria-hidden="true"><path d="M1 6h1.5M4 3.5v5M6.5 1v10M9 3v6M11.5 4.5v3M14 6h1"/></svg>Lossless'
      + (WFMT[vi] ? '<i>' + WFMT[vi].bits + '-bit · ' + (WFMT[vi].rate / 1000).toFixed(WFMT[vi].rate % 1000 ? 1 : 0) + ' kHz</i>' : '') : ''; }
  try { miniLine(true); } catch (e) { $('#mt').textContent = S.title + ' · ' + vname(cur); }   // 歌词部分还没初始化时（页面刚载入）
}
let switching = 0;
/* ───────── 刀大厨自己看：客户评论 + 从看板跳过来的时间点 ─────────
   同一个域名下打开过看板（存了管理钥匙）的设备，才会去读客户评论；客户的设备读不到也看不到这一块 */
async function jumpTo(ver, t) {
  const i = V.findIndex(v => v.ver === ver);
  if (i >= 0 && i !== vi) await switchTo(i);
  seek(Math.max(0, t - 2));   // 提前 2 秒，听得到前后文
  if (a.paused && !$('#play').disabled) a.play();
  $('#wave').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
/* 刀大厨自己的设备（存了看板钥匙）+ 在线版本的歌：像 Samply 一样拖文件上传新版本、删版本 */
function ownerTools() {
  // 打开页面时，把这首歌各版本里已有的评论补同步一次（之后每次改动自动同步）
  V.forEach((v, i) => { try { if ((JSON.parse(store.get(dataKey(i)) || '{}').notes || []).length) ownerPush(i, true); } catch (e) {} });
  const live = window.SONG_LIVE, key = store.get('insights:key');
  if (!live || !key) return;
  const own = $('#own'); own.hidden = false;
  // 助理提交、还没确认的版本：客户看不到。这里听完点「确认发布」才放给客户（进度照常推到待审听），「退回」连音频一起删
  const pendV = (S.versions || []).filter(v => v.pend);
  if (pendV.length) { const pb = document.createElement('div'); pb.className = 'pendbar';
    pb.innerHTML = pendV.map(v => `<div><span><b>${esc(v.pend)}</b> 提交了 ${esc(v.ver)}${v.note ? '：' + esc(v.note) : ''}<em>客户还看不到 · 在这一版上写的评论就是给 ${esc(v.pend)} 的批注，发布时不会带给客户</em></span><button class="press ok" data-pv="${esc(v.ver)}" data-ok="1">确认发布</button><button class="press" data-pv="${esc(v.ver)}" data-ok="0">退回</button></div>`).join('');
    own.after(pb);
    pb.querySelectorAll('[data-pv]').forEach(b => b.onclick = async () => {
      if (b.dataset.ok === '0' && b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '确定退回？'; setTimeout(() => { b.dataset.sure = ''; b.textContent = '退回'; }, 3000); return; }
      b.disabled = true; try { await post('/hp/approve', { slug: S.slug, ver: b.dataset.pv, ok: b.dataset.ok === '1' ? 1 : 0 });
        // 你在这个版本上写的评论是给助理的批注：服务端已转存成只给助理看，本机也清掉，免得之后自动同步又发给客户
        const vi0 = V.findIndex(x => x.ver === b.dataset.pv); if (vi0 >= 0) try { const d = JSON.parse(store.get(dataKey(vi0)) || '{}'); d.notes = []; store.set(dataKey(vi0), JSON.stringify(d)); } catch (e) {} busy(b.dataset.ok === '1' ? '已发布，客户能看到了' : '已退回，这个版本删掉了'); setTimeout(() => softReload(), 600); }
      catch (e) { b.disabled = false; busy('没改成，检查网络再试'); } }); }
  // 当前项目的聆听情况：和项目页同一份数据，挂在管理条下面
  (async () => {
    try {
      const lj = await fetch(live.api + '/lib', { headers: { Authorization: 'Bearer ' + key } }).then(r => r.json());
      const pj = lj.ok && lj.projects.find(x => x.tracks.some(t => t.slug === S.slug));
      const slugs = pj ? pj.tracks.map(t => t.slug) : [S.slug], title = pj && pj.tracks.length > 1 ? pj.title : S.title;
      await new Promise((ok, no) => { if (window.cuListenStats) return ok(); const sc = document.createElement('script'); sc.src = '../ownstats.js?v=20261231i'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
      window.cuListenStats({ api: live.api, key, slugs, current: S.slug, side: true, tracks: pj ? pj.tracks : [{ slug: S.slug, artist: S.artist }], title, vers: V.map(v => ({ ver: v.ver, name: vname(v) })), ver: () => cur.ver, mount: el => own.after(el) });
    } catch (e) {}
  })();
  // 点歌名直接改名（客户那边同步变）
  const h = $('#vfile'); h.classList.add('editable'); h.title = '点一下改歌名';
  h.onclick = async () => {
    const v = prompt('歌名', S.title); if (!v || !v.trim() || v.trim() === S.title) return;
    try { await post('/radm/meta', { slug: S.slug, title: v.trim() }); S.title = v.trim(); h.textContent = S.title; document.title = S.title; busy('歌名已改成《' + S.title + '》'); }
    catch (e) { busy('没改成，检查网络再试'); }
  };
  const busy = t => { const el = $('#ownT'); el.textContent = t; el.classList.toggle('on', !!t); clearTimeout(busy.t);   // 状态文字只在有事时出现，几秒后自己收起（上传中不收）
    busy.t = setTimeout(() => { if (!own.classList.contains('busy')) { el.classList.remove('on'); } }, 4000); };
  own.title = '拖音频文件到页面任意位置，上传为新版本';
  // 管理条全部用图标：文字放进鼠标悬停提示；开关类（下载、水印）亮起 = 开
  function iconize() {
    const P = { part: 'M6 4v16M6 5h10l-2.5 4L16 13H6', fee: 'M7 4.5l5 6.5 5-6.5M12 11v8.5M8 13.5h8M8 16.8h8', color: 'M12 4a8 8 0 1 0 0 16c1.3 0 1.8-.9 1.8-1.8 0-1.2-1-1.5-1-2.6 0-1 .8-1.6 2-1.6H17a3 3 0 0 0 3-3C20 7.3 16.4 4 12 4z|M8 11h.01M10.5 7.8h.01M14.5 8h.01',
      bpm: 'M9.5 4h5l3.5 16H6zM12 16.5l4.5-9M7.5 14h9', lyr: 'M5 7h14M5 12h14M5 17h9', shareP: 'M3.5 7.5h6l2 2h9v10h-17zM12 17v-5M9.8 14l2.2-2.2 2.2 2.2', share: 'M12 4v11M8 8l4-4 4 4M5 13v6.5h14V13',
      dl: 'M12 4v11M7 10.5l5 5 5-5M5 19.5h14', wm: 'M12 4c3 4 6 7 6 10a6 6 0 0 1-12 0c0-3 3-6 6-10z', pick: 'M12 16V5M7 9.5l5-5 5 5M5 19.5h14', del: 'M5 7h14M10 7V5h4v2M7 7l1 12.5h8L17 7M10.5 11v5M13.5 11v5', tag: 'M4 12V4h8l8 8-8 8zM8.5 8.5h.01', arch: 'M4 5h16v4H4z|M5.5 9v10h13V9|M10 13h4' };
    const KIND = { ownPart: 'part', ownColors: 'color', ownBpm: 'bpm', ownLyr: 'lyr', ownShareP: 'shareP', ownShare: 'share', ownDl: 'dl', ownWm: 'wm', ownPick: 'pick', ownArch: 'arch' };
    const NAME = { ownPart: '加段落', ownColors: '歌手颜色', ownBpm: '测 BPM', ownLyr: '歌词', ownShareP: '复制项目链接', ownShare: '复制这首链接', ownPick: '选择文件上传新版本' };
    own.querySelectorAll(':scope > button').forEach(b => {
      const t = b.textContent.trim(); if (!t && b.classList.contains('ic')) return;
      const k = KIND[b.id] || (/^费用/.test(t) ? 'fee' : /REF/.test(t) && /删除/.test(t) ? 'del' : /REF/.test(t) ? 'ref' : /^删除/.test(t) ? 'del' : /类别/.test(t) ? 'tag' : '');
      if (!k) return;
      const lab = b.id === 'ownArch' ? (S.arch ? '这首已归档 · 点一下取消' : '归档这首：从侧栏和插件歌单收起，客户链接不受影响') : NAME[b.id] || (b.id === 'ownDl' ? '客户下载：' + t.replace(/^⬇\s*/, '') : b.id === 'ownWm' ? '播放水印：' + t.replace(/^水印\s*/, '') : t);
      b.title = lab; b.setAttribute('aria-label', lab); b.classList.add('ic');
      b.innerHTML = k === 'ref' ? '<b>REF</b>' : '<svg viewBox="0 0 24 24">' + P[k].split('|').map(d => '<path d="' + d + '"/>').join('') + '</svg>';
    });
  }
  const post = async (path, body) => {
    const r = await fetch(live.api + path, { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({ ok: false })); if (!j.ok) throw new Error(j.e || r.status); return j;
  };
  // 黄卡旁边直接改「下一版预计」：存进进度的 eta.next，客户那边同步变；清空就回到自动算
  const etaWire = () => { const inp = document.querySelector('.etaed input'); if (!inp) return;
    inp.onclick = () => { try { inp.showPicker(); } catch (e) {} };
    inp.onchange = async () => { const g = S.prog, eta = { ...(g.eta || {}) }; if (inp.value) eta.next = inp.value; else delete eta.next;
      try { await post('/radm/meta', { slug: S.slug, prog: { ...g, eta } }); g.eta = eta; const box = document.querySelector('.sprog .eta'), html = etaBlock(g);
        if (box) box.outerHTML = html; else document.querySelector('.sprog').insertAdjacentHTML('beforeend', html); etaWire(); busy(inp.value ? '下一版预计已改成 ' + wdate(inp.value) : '已改回自动预计'); }
      catch (e) { busy('没保存上，检查网络再试'); } }; };
  etaWire(); etaRewire = etaWire;
  // 分享：一键复制「歌名 / 链接 / 密码」三行发给客户。「分享」发这首歌；在多首的项目里另有「分享项目」
  const share = {}, line = x => '《' + x.title + '》\n' + x.url + (x.pass ? '\n密码 ' + x.pass : '');
  const get = p => fetch(live.api + p, { headers: { Authorization: 'Bearer ' + key } }).then(r => r.json());
  get('/radm/list').then(j => { const x = j.ok && j.songs.find(y => y.slug === S.slug); if (x) share.song = line({ ...x, title: S.title, pass: x.share ?? x.pass }); }).catch(() => {});
  get('/lib').then(j => {
    const p = j.ok && j.projects.find(x => x.tracks.length > 1 && x.tracks.some(t => t.slug === S.slug));
    if (p) { share.project = line(p); $('#ownShareP').hidden = false; }
  }).catch(() => {});
  const shareBtn = (id, k) => { const b = $(id), label = b.textContent; b.onclick = async () => {
    if (!share[k]) return busy('还在读取链接，稍等再点');
    await copy(share[k]); busy((k === 'project' ? '项目' : '这首') + '链接已复制');
  }; };
  shareBtn('#ownShare', 'song'); shareBtn('#ownShareP', 'project');
  // 费用单：按 Cypher 报价开一张，歌手从歌曲信息里来；客户自己选、点确定；你在这里标定金 / 尾款已收
  const CYPHER = { base: 100, vocal: [['仅混音', 0, ''], ['执行向', 100, '按你的要求做效果：升降调、Stutter、反转、电话音、失真、加宽、Ad-lib 摆位、Double 对齐等'],
      ['创意向', 160, '包含执行向，由制作方判断要不要加特殊效果、加在哪，设计人声层次和空间']],
    edit: [['不需要', 0, ''], ['音准', 100, '只修音准（叠唱不超过 2 条）'], ['节奏', 100, '只对齐节奏（叠唱不超过 2 条）'], ['标准', 160, '音准 + 节奏都修，适合演唱比较稳的素材'], ['深度', 240, '跑调、破音、气声不稳较多时的大量精修']] };
  const saveQ = async q => { try { await post('/radm/meta', { slug: S.slug, quote: q }); Q = q; feeOpen = true; renderFee(); busy(q ? '费用单已更新' : '费用单已删除'); } catch (e) { busy('没保存上，检查网络再试'); } };
  feeOwner = () => `<div class="fown"><button data-own="img">存为图片</button>${hasSplit() ? `<button data-own="split">分账：${splitOff() ? '已隐藏' : '显示中'}</button>` : ''}<button data-own="people">改歌手</button><button data-own="paste">粘贴报价单</button><button data-own="del" class="dz">删除费用单</button></div>`;
  feeOwnerP = (p, i) => `<div class="fown fownp"><button data-own="dep" data-i="${i}">${p.dep ? '撤销定金' : '定金已收'}</button><button data-own="fin" data-i="${i}">${p.fin ? '撤销尾款' : '尾款已收'}</button><button data-own="fix" data-i="${i}">单独报价</button></div>`;
  $('#fee').addEventListener('click', e => {
    const b = e.target.closest('[data-own]'); if (!b) return;
    if (b.dataset.own === 'paste') return quotePaste();
    if (b.dataset.own === 'img') return feeImage();
    if (b.dataset.own === 'split') return saveQ({ ...Q, note: splitOff() ? noteRaw() : '~' + noteRaw() }).then(() => { const n = $('#fee .fnote'); if (n) n.classList.add('swap'); });   // 用新报价单整张替换
    const k = b.dataset.own, q = JSON.parse(JSON.stringify(Q));
    if (k === 'dep' || k === 'fin') { const p = q.people[+b.dataset.i]; p[k] = !p[k]; if (k === 'dep' && p.dep) p.ok = true; }
    if (k === 'fix') {   // 服务名, 总价, 定金（不填定金就是一半）；清空就恢复按菜单选
      const p = q.people[+b.dataset.i], cur0 = hasFix(p) ? [p.fixn, p.fix, p.da ?? ''].join(', ') : '';
      const v = prompt(p.n + ' 单独报价：服务名, 总价, 定金（定金不填就是一半）\n例如：仅母带, 50, 10　清空就恢复按菜单选', cur0); if (v === null) return;
      const [fn, fx, fd] = v.split(/\s*[,，]\s*/);
      if (!v.trim()) { delete p.fix; delete p.fixn; delete p.da; p.ok = false; }
      else { p.fixn = fn || '单独报价'; p.fix = +fx || 0; if (fd !== undefined && fd !== '') p.da = +fd; else delete p.da; p.ok = true; }
    }
    if (k === 'people') {
      const v = prompt('这首歌的歌手，用逗号分开', q.people.map(p => p.n).join('、')); if (v === null) return;
      const names = v.split(/\s*[,，、\/]\s*/).filter(Boolean);
      q.people = names.map(n => q.people.find(p => p.n === n) || { n, v: 0, e: 0, ok: false });
    }
    if (k === 'del' && !confirm('删除这首歌的费用单？客户的选择也会清掉')) return;
    saveQ(k === 'del' ? null : q);
  });
  const fb = document.createElement('button'); fb.className = 'press'; fb.textContent = '费用';
  fb.onclick = () => {
    if (Q) { feeOpen = true; renderFee(); $('#fee').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    quotePaste();
  };
  // 粘贴微信报价单（chefdao-quote 那种格式）自动识别：总价、定金、尾款、明细、预计交付；也可以改开 Cypher 菜单让客户自己选
  const quoteParse = txt => {
    const T = String(txt || '').replace(/\u3000/g, ' ').replace(/[－—–]/g, '-').replace(/−/g, '-'), num = x => +String(x).replace(/[,，]/g, '');
    const lines = T.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const items = []; lines.forEach(l => { const m = /^([+-]?)\s*¥\s*([\d,]+)\s+(.+)$/.exec(l); if (m) items.push({ n: m[3].trim(), a: num(m[2]) * (m[1] === '-' ? -1 : 1) }); });
    const pick = re => { const m = re.exec(T); return m ? num(m[1]) : undefined; };
    let total = pick(/(?:预估报价|报价合计|合计|总计|总价|应付)\s*[:：]?\s*¥\s*([\d,]+)/);
    if (total === undefined && items.length) total = items.reduce((x, i) => x + i.a, 0);
    const dep = pick(/定金[^¥\n]*¥\s*([\d,]+)/), fin = pick(/尾款[^¥\n]*¥\s*([\d,]+)/);
    const svc = lines.find(l => !/¥|报价单|结算单|━|^\d{4}[.\-\/]|微信|预计交付|定金|尾款/.test(l)) || '单独报价';
    const due = (/预计交付\s*[:：]?\s*(.+)/.exec(T) || [])[1];
    return { total, dep, fin, svc: svc.replace(/\s+/g, ' '), items, due: due && due.trim() };
  };
  function quotePaste() {
    const old = document.getElementById('qPaste'); if (old) return old.remove();
    const box = document.createElement('div'); box.id = 'qPaste';
    box.style.cssText = 'margin:10px 0;padding:14px;border-radius:12px;background:var(--fill);display:flex;flex-direction:column;gap:10px;font-size:14px';
    box.innerHTML = '<b>开费用单</b><textarea rows="7" placeholder="把发给客户的报价单整段粘贴进来，自动识别总价、定金、尾款" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid var(--hair);background:var(--bg);color:var(--text);font:inherit;font-size:13px;line-height:1.6;resize:vertical"></textarea>'
      + '<div class="qpv" style="font-size:13px;line-height:1.7;color:var(--text-2)"></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="press" data-q="ok" disabled>按这张单子开</button><button class="press" data-q="cy">改开 Cypher 菜单（客户自己选）</button><button class="press" data-q="x">取消</button></div>';
    const ta = box.querySelector('textarea'), pv = box.querySelector('.qpv'), ok = box.querySelector('[data-q=ok]');
    let R = null;
    ta.oninput = () => {
      R = quoteParse(ta.value); const good = R.total > 0;
      ok.disabled = !good;
      pv.innerHTML = !ta.value.trim() ? '' : !good ? '没认出总价：单子里要有「预估报价 ¥…」或带 ¥ 的明细行' :
        '<div><b style="color:var(--text)">' + esc(R.svc) + '　' + yuan(R.total) + '</b></div>'
        + R.items.map(i => '<div>' + (i.a < 0 ? '−' : '+') + yuan(Math.abs(i.a)) + '　' + esc(i.n) + '</div>').join('')
        + '<div>定金 ' + yuan(R.dep ?? depOf(R.total)) + (R.dep === undefined ? '（单子里没写，按价格页比例）' : '') + ' ／ 尾款 ' + yuan(R.total - (R.dep ?? depOf(R.total))) + (R.fin !== undefined && R.fin !== R.total - (R.dep ?? depOf(R.total)) ? '　⚠ 单子上写的尾款是 ' + yuan(R.fin) : '') + '</div>'
        + (R.due ? '<div>预计交付 ' + esc(R.due) + '</div>' : '');
    };
    box.onclick = e => {
      const b = e.target.closest('[data-q]'); if (!b) return;
      if (b.dataset.q === 'x') return box.remove();
      if (b.dataset.q === 'cy') { const v = prompt('开一张费用单（Cypher 报价，客户自己选）。歌手用逗号分开', names.join('、')); if (!v) return; box.remove();
        return saveQ({ menu: CYPHER, people: v.split(/\s*[,，、\/]\s*/).filter(Boolean).map(n => ({ n, v: 0, e: 0, ok: false })), note: '' }); }
      if (!R || !(R.total > 0)) return;
      const who = names[0] || S.artist || '费用';
      const note = R.items.map((i, k) => i.n.replace(/\s*·\s*/g, '·') + ' ' + (i.a < 0 ? '−' : k ? '+' : '') + yuan(Math.abs(i.a))).join('，') + (R.due ? (R.items.length ? '。' : '') + '预计交付 ' + R.due : '');
      const p = { n: who, v: 0, e: 0, ok: true, fix: R.total, fixn: R.svc.slice(0, 30) };
      if (R.dep !== undefined) p.da = Math.min(R.total, R.dep);
      box.remove(); saveQ({ menu: CYPHER, people: [p], note: note.slice(0, 200) });
    };
    $('#own').after(box); ta.focus();
  }
  $('#ownPart').after(fb);
  // 段落：播放到某段开头点「＋ 段落」记下这里换谁唱；点上方的名字改名，清空就删掉这段
  const names = String(S.artist || '').split('、').filter(Boolean);
  const saveParts = async () => {
    try { await post('/radm/meta', { slug: S.slug, parts: PARTS }); busy('段落已保存，客户那边同步显示'); } catch (e) { busy('段落没保存上，检查网络再试'); }
  };
  // 歌手颜色面板：自动配色、手动换色、上传微信头像取主色（只存颜色，头像不上传）
  // 客户下载开关 + 水印开关；有人申请时按钮上显示人数
  const dlOwn = () => { const rq = DL.req || [];
    $('#ownDl').textContent = '⬇ ' + (DL.on ? '已允许' : rq.length ? rq.length + ' 人申请' : '关');
    $('#ownDl').title = rq.length ? '申请：' + rq.map(x => x.who || '歌手').join('、') : '';
    $('#ownDl').classList.toggle('hot', !DL.on && rq.length > 0);
    $('#ownWm').textContent = '水印 ' + (DL.wm ? '开' : '关'); $('#ownWm').classList.toggle('on', !!DL.wm); $('#ownDl').classList.toggle('on', !!DL.on);
    $('#ownDl').dataset.n = !DL.on && rq.length ? rq.length : ''; iconize(); };
  // 单曲归档：项目里这一首做完了，单独从侧栏和插件歌单收起来（客户链接、项目页照常）
  const archOwn = () => { const b = $('#ownArch'); if (!b) return; const lab = S.arch ? '这首已归档 · 点一下取消' : '归档这首：从侧栏和插件歌单收起，客户链接不受影响'; b.title = lab; b.setAttribute('aria-label', lab); b.classList.toggle('on', !!S.arch); };
  $('#ownArch').onclick = async () => {
    const on = !S.arch;
    try {
      await post('/radm/meta', { slug: S.slug, arch: on }); S.arch = on ? 1 : 0; archOwn(); busy(on ? '已归档：侧栏和插件里收起来了' : '已取消归档');
      try { const c = JSON.parse(localStorage.getItem('cu:side:lib') || 'null'); if (c && c.d) { c.d.projects.forEach(p => p.tracks.forEach(t => { if (t.slug === S.slug) t.arch = on ? 1 : 0; })); localStorage.setItem('cu:side:lib', JSON.stringify(c)); } } catch (e) {}
      try { const sw = window.parent.cuSideReload ? window.parent : window; if (sw.cuSideReload) sw.cuSideReload(); } catch (e) {}   // 侧栏在外壳里，这一页在 iframe 里
    } catch (e) { busy('没改成，检查网络再试'); }
  };
  setTimeout(archOwn, 0);
  const trustOwn = () => { $('#ownTrust').textContent = '自助领取 ' + (DL.trust ? '开' : '关'); $('#ownTrust').classList.toggle('on', !!DL.trust); $('#ownTrust').title = '信任的客户：确认没问题后扫码付款，点「我已付款」就能直接下载，你事后核对到账';
    $('#ownLink').textContent = DL.link ? '文件链接 ✓' : '文件链接'; $('#ownLink').title = DL.link ? DL.link : '最终压缩包放网盘，把链接填这里：客户拿到文件时给链接，不下载试听版本'; };
  // 最终文件：直接传到 R2（免费 10GB，服务端卡在 9GB，超出就拒绝上传，不会产生费用）。客户开放下载后点下载拿到的就是它
  const gb = n => (n / 1e9).toFixed(n >= 1e9 ? 1 : 2) + 'GB', mb = n => n >= 1e9 ? gb(n) : Math.round(n / 1048576) + 'MB';
  const finOwn = () => { $('#ownFinal').textContent = S.final ? '最终文件 ✓' : '最终文件'; $('#ownFinal').title = S.final ? S.final.name + '（' + mb(S.final.size) + '）' : '上传最终交付的压缩包：客户开放下载后（你开，或信任客户点了已付款）下载的就是它'; };
  finOwn();
  const fcall = async (path, body) => { const r = await fetch(live.api + path, { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return r.json().catch(() => ({ ok: false })); };
  async function finalUpload(file) {
    const st = await fcall('/final/start', { slug: S.slug, name: file.name, size: file.size });
    if (!st.ok) return busy(st.e === 'full' ? '存储快满了（已用 ' + gb(st.used) + ' / ' + gb(st.cap) + '），这个文件 ' + mb(file.size) + ' 放不下，没有上传。先删掉旧歌的最终文件' : '没开始上传（' + (st.e || '网络') + '）');
    const n = Math.ceil(file.size / st.part), parts = [];
    try {
      for (let i = 0; i < n; i++) {
        const etag = await new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open('PUT', live.api + '/final/part?key=' + encodeURIComponent(st.key) + '&u=' + encodeURIComponent(st.uploadId) + '&n=' + (i + 1));
          x.setRequestHeader('Authorization', 'Bearer ' + key);
          x.upload.onprogress = e => { if (e.lengthComputable) busy('上传最终文件 ' + Math.round((i + e.loaded / e.total) / n * 100) + '%（' + mb(file.size) + '）'); };
          x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch (e) {} x.status === 200 && j.etag ? ok(j.etag) : no(new Error('上传失败 ' + x.status)); };
          x.onerror = () => no(new Error('网络断了')); x.send(file.slice(i * st.part, Math.min(file.size, (i + 1) * st.part))); });
        parts.push({ partNumber: i + 1, etag });
      }
      const d = await fcall('/final/done', { slug: S.slug, key: st.key, uploadId: st.uploadId, name: file.name, parts });
      if (!d.ok) return busy(d.e === 'full' ? '存储快满了，这个文件放不下，已删除，没有保存' : '上传没完成，再试一次');
      S.final = { name: d.name, size: d.size }; finOwn(); busy('最终文件已上传（存储已用 ' + gb(d.used) + ' / ' + gb(d.cap) + '）');
    } catch (e) { fcall('/final/done', { slug: S.slug, key: st.key, uploadId: st.uploadId, name: file.name, parts: [], abort: 1 }); busy(e.message + '，没有保存，再试一次'); }
  }
  // 已有最终文件：页面内按钮选「换新 / 删除」。不用 prompt：系统弹框会吃掉这次点击，之后的选文件窗口会被浏览器拦下，看起来就是没反应
  const pickFinal = () => { const inp = document.createElement('input'); inp.type = 'file'; inp.hidden = true; document.body.appendChild(inp);
    inp.onchange = () => { const f = inp.files[0]; inp.remove(); if (f) finalUpload(f); }; inp.click(); };
  $('#ownFinal').onclick = () => {
    if (!S.final) return pickFinal();
    if (document.getElementById('paySheet')) return;
    const el = document.createElement('div'); el.id = 'paySheet';
    el.innerHTML = '<div class="pbox"><b>最终文件</b><div class="pamt"><span>' + esc(S.final.name) + '</span><b style="font-size:16px">' + mb(S.final.size) + '</b></div><button class="press pgo" id="finNew">换成新文件</button><button class="press psv" id="finDel">删除</button><button class="press pno" id="finX">取消</button></div>';
    document.body.appendChild(el); el.onclick = e => { if (e.target === el) el.remove(); };
    $('#finX').onclick = () => el.remove();
    $('#finNew').onclick = () => { el.remove(); pickFinal(); };
    $('#finDel').onclick = async () => { el.remove(); const d = await fcall('/final/del', { slug: S.slug }); if (d.ok) { delete S.final; finOwn(); busy('已删除最终文件（存储已用 ' + gb(d.used) + ' / ' + gb(d.cap) + '）'); } else busy('没删掉，检查网络再试'); };
  };
  trustOwn();
  $('#ownTrust').onclick = async () => { const trust = DL.trust ? 0 : 1;
    try { await post('/radm/meta', { slug: S.slug, dl: { trust } }); DL.trust = trust; trustOwn(); busy(trust ? '已开启：客户确认没问题后，可扫码付款并自助领取' : '已关闭自助领取'); } catch (e) { busy('没改成，检查网络再试'); } };
  $('#ownLink').onclick = async () => { const v = prompt('最终文件链接（https 开头，留空清除）', DL.link || ''); if (v == null) return; const link = v.trim();
    try { await post('/radm/meta', { slug: S.slug, dl: { link } }); DL.link = /^https:\/\/\S{3,480}$/.test(link) ? link : ''; trustOwn(); busy(DL.link ? '已保存文件链接' : '已清除文件链接（需要 https 开头）'); } catch (e) { busy('没改成，检查网络再试'); } };
  dlOwn();
  $('#ownDl').onclick = async () => { const on = DL.on ? 0 : 1;
    try { await post('/radm/meta', { slug: S.slug, dl: { on } }); DL.on = on; if (on) DL.req = []; dlOwn(); busy(on ? '已允许客户下载' : '已关闭客户下载'); } catch (e) { busy('没改成，检查网络再试'); } };
  $('#ownWm').onclick = async () => { const wm = DL.wm ? 0 : 1;
    try { await post('/radm/meta', { slug: S.slug, dl: { wm } }); DL.wm = wm; dlOwn(); busy(wm ? '客户播放会带水印：开头 10 秒内一次，没付定金的每 10 秒一次' : '客户播放不加水印'); } catch (e) { busy('没改成，检查网络再试'); } };
  $('#ownColors').hidden = !MULTI;
  $('#ownColors').onclick = () => {
    const names = Object.keys(SINGERS); if (!names.length) return busy('这首歌还没有歌手，先在项目里填歌手或加段落');
    const old = document.getElementById('colorsPanel'); if (old) return old.remove();
    const box = document.createElement('div'); box.id = 'colorsPanel';
    box.style.cssText = 'margin:10px 0;padding:12px 14px;border-radius:12px;background:var(--fill);display:flex;flex-direction:column;gap:10px;font-size:14px';
    const draw = () => { box.innerHTML = '<div class="cph" style="display:flex;justify-content:space-between;cursor:pointer;font-weight:600"><span>歌手颜色</span><i style="font-style:normal;color:var(--text-3);font-size:12px">' + (box.classList.contains('fold') ? '展开' : '收起') + '</i></div>' + names.map(n => `<div style="display:flex;align-items:center;gap:10px"><input type="color" data-n="${esc(n)}" value="${SINGERS[n]}" style="width:34px;height:34px;border:0;padding:0;background:none;border-radius:50%"><b style="flex:1;font-weight:600">${esc(n)}</b><label class="press" style="cursor:pointer;font-size:13px;color:var(--text-2)">头像取色<input type="file" accept="image/*" data-av="${esc(n)}" hidden></label></div>`).join('')
      + '<div style="display:flex;gap:8px"><button class="press" id="clrSave">保存</button><button class="press" id="clrAuto">重新自动配色</button></div>'; bind(); };
    const bind = () => {
      box.querySelector('.cph').onclick = () => { box.classList.toggle('fold'); draw(); };
      box.querySelectorAll('input[type=color]').forEach(i => i.oninput = () => { SINGERS[i.dataset.n] = i.value; renderParts(); });
      box.querySelectorAll('input[data-av]').forEach(f => f.onchange = async () => {
        const file = f.files[0]; if (!file) return; const n = f.dataset.av;
        try { const bmp = await createImageBitmap(file), c = document.createElement('canvas'); c.width = c.height = 32; c.getContext('2d').drawImage(bmp, 0, 0, 32, 32);
          const d = c.getContext('2d').getImageData(0, 0, 32, 32).data; let sx = 0, sy = 0, w = 0, R = 0, G = 0, B = 0, cnt = 0;
          for (let i = 0; i < d.length; i += 4) { const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
            if (mx < .15 || sat < .15) continue; const h = hex2h('#' + [d[i], d[i + 1], d[i + 2]].map(x => x.toString(16).padStart(2, '0')).join('')), wt = sat * sat * mx;
            sx += Math.cos(h * Math.PI / 180) * wt; sy += Math.sin(h * Math.PI / 180) * wt; w += wt; cnt++; }
          if (!cnt) return busy('头像里没有明显的颜色，换一张或手动选色');
          let h = (Math.atan2(sy, sx) * 180 / Math.PI + 360) % 360;
          for (let k = 0; k < 36 && names.some(m => m !== n && hueGap(hex2h(SINGERS[m]), h) < 34); k++) h = (h + 47) % 360;   // 和别的歌手错开
          SINGERS[n] = hsl2hex(h, 52, 62); draw(); renderParts(); busy(n + ' 的颜色已取好，点保存');
        } catch (e) { busy('读不了这张头像'); }
      });
      box.querySelector('#clrSave').onclick = async () => { try { await post('/radm/meta', { slug: S.slug, singers: SINGERS }); busy('歌手颜色已保存，歌手那边同步显示'); } catch (e) { busy('没保存上，检查网络再试'); } };
      box.querySelector('#clrAuto').onclick = () => { names.forEach(n => delete S.singers?.[n]); Object.assign(SINGERS, singerColors(names, {})); draw(); renderParts(); };
    };
    box.classList.add('fold'); draw(); $('#own').after(box);   // 不常用：默认折叠
  };
  $('#ownBpm').onclick = async () => {
    const cur0 = BPM ? BPM.bpm + '  第一拍 ' + BPM.off + 's  ' + BPM.n + ' 拍/小节' : '还没测';
    const mode = prompt('BPM（' + cur0 + '）\n输入「测」自动检测当前版本；或直接输入数字，如 92；输入 0 清除', BPM ? String(BPM.bpm) : '测'); if (mode === null) return;
    try {
      let x = null;
      if (mode.trim() === '测') {
        busy('正在测 BPM…'); const buf = await decodeBuf((await plainOf(vi)).slice(0)), ch0 = buf.getChannelData(0); x = estimateBpm(ch0, buf.sampleRate);
        if (!x) return busy('没测出来，手动输入 BPM 试试');
        const kk = findKick(ch0, buf.sampleRate, x.bpm);   // 以 kick 进入的位置为重拍
        if (kk) {
          const L = 240 / kk.bpm, guessK = KSET.reduce((b, k) => Math.abs(k - (kk.kickT / L + 1)) < Math.abs(b - (kk.kickT / L + 1)) ? k : b, 9);
          const ans = prompt('测到 BPM ' + kk.bpm + '，kick 从 ' + fmt(kk.kickT) + ' 进入。\n这是第几小节的第一拍？（常见 9 或 17）', String(guessK)); if (ans === null) return;
          const K = Math.max(1, Math.round(+ans) || guessK); x = { bpm: kk.bpm, off: Math.max(0, Math.round((kk.kickT - (K - 1) * L) * 1000) / 1000), n: 4 };
        } else {
          const adj = prompt('测到 BPM ' + x.bpm + '，第一拍在 ' + x.off + ' 秒。可以改 BPM，确认就直接点好', String(x.bpm)); if (adj === null) return; x.bpm = +adj || x.bpm;
        }
      } else if (+mode > 0) { const sec = prompt('第一拍在第几秒（鼓第一下 / 节拍起点，没概念就填 0）', BPM ? String(BPM.off) : '0'); if (sec === null) return; x = { bpm: +mode, off: Math.max(0, +sec || 0), n: 4 }; }
      else x = null;
      if (x) { const nb = prompt('每小节几拍（默认 4）', String(x.n)); if (nb === null) return; x.n = [2, 3, 4, 5, 6, 7].includes(+nb) ? +nb : 4; }
      await post('/radm/meta', { slug: S.slug, bpm: x }); BPM = x; try { snapUi(); } catch (e) {} busy(x ? 'BPM ' + x.bpm + ' 已保存，波形上有小节线，加段落会吸附到小节' : 'BPM 已清除');
    } catch (e) { busy('没成功，检查网络再试'); }
  };
  $('#ownPart').onclick = () => {
    const t = snapBar(Math.round(curTime() * 10) / 10), k = PARTS.filter(p => p.t < t).length;   // 有 BPM 就吸附到最近的小节线
    // 不再弹输入框：先按歌手顺序猜一个名字加上，下面直接展开编辑栏，点歌手 / 分段就改好
    const np = { t, n: names.length ? names[k % names.length] : 'Verse' };
    PARTS = PARTS.filter(p => Math.abs(p.t - t) > .3).concat(np).sort((x, y) => x.t - y.t); renderParts(); saveParts();
    selPart = PARTS.indexOf(np); partBar(); const pb = document.getElementById('partbar'); if (pb) pb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  // 点段落：先跳过去播放（和歌手看到的一样）；同时在段落下面展开一条编辑栏——改名（歌手 / 歌曲分段）、起点前后挪一小节、用此刻当起点、删除。不再点一下就弹窗直接改
  let selPart = -1;
  const SECS = ['Intro', 'Verse', 'Hook', 'Bridge', 'Outro'];
  const step = () => BPM ? barLen() : 1;   // 有 BPM 按小节挪，没有按 1 秒
  const partBar = () => {
    let bar = document.getElementById('partbar');
    if (selPart < 0 || !PARTS[selPart]) { if (bar) bar.remove(); return; }
    const p = PARTS[selPart];
    if (!bar) { bar = document.createElement('div'); bar.id = 'partbar'; $('#parts').after(bar); }
    const chips = [...new Set([...names, ...SECS, p.n])];
    bar.innerHTML = '<div class="pbn">' + chips.map(n => `<button class="press${n === p.n ? ' on' : ''}" data-n="${esc(n)}"${colorOf(n) ? ` style="--pc:${colorOf(n)}"` : ''}>${esc(n)}</button>`).join('') + '<button class="press" data-a="new">＋ 其他</button></div>'
      + '<div class="pbt"><span>' + fmt(p.t) + (BPM ? ' · 第 ' + barNo(p.t) + ' 小节' : '') + '</span><button class="press" data-a="m">起点 −' + (BPM ? '1 小节' : '1 秒') + '</button><button class="press" data-a="p">起点 +' + (BPM ? '1 小节' : '1 秒') + '</button><button class="press" data-a="now">用此刻</button><button class="press dz" data-a="del">删除</button><button class="press" data-a="x">完成</button></div>';
    const commit = (moved) => { if (moved) { const cur0 = PARTS[selPart]; PARTS.sort((x, y) => x.t - y.t); selPart = PARTS.indexOf(cur0); } renderParts(); saveParts(); partBar(); };
    bar.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { p.n = b.dataset.n; commit(false); });
    bar.querySelector('[data-a=new]').onclick = () => { const v = prompt('这段的名字（歌手名，或 Intro / Verse / Hook / Bridge / Outro）', p.n); if (v && v.trim()) { p.n = v.trim(); commit(false); } };
    bar.querySelector('[data-a=m]').onclick = () => { p.t = Math.max(0, Math.round((p.t - step()) * 10) / 10); seek(p.t); commit(true); };
    bar.querySelector('[data-a=p]').onclick = () => { p.t = Math.min(dur() - .5, Math.round((p.t + step()) * 10) / 10); seek(p.t); commit(true); };
    bar.querySelector('[data-a=now]').onclick = () => { p.t = snapBar(Math.round(curTime() * 10) / 10); commit(true); };
    bar.querySelector('[data-a=del]').onclick = () => { PARTS.splice(selPart, 1); selPart = -1; renderParts(); saveParts(); partBar(); };
    bar.querySelector('[data-a=x]').onclick = () => { selPart = -1; partBar(); renderParts(); };
  };
  onPart = i => {
    seek(PARTS[i].t); partLoop(i); if (a.paused && !$('#play').disabled) $('#play').click();
    selPart = selPart === i ? -1 : i; partBar(); renderParts();
    document.querySelectorAll('#parts .pt').forEach((b, k) => b.classList.toggle('sel', k === selPart));
  };
  // 每个版本旁边一个「删除」
  document.querySelectorAll('.vrow').forEach(row => {
    const v = V[+row.dataset.i], x = document.createElement('span');
    x.className = 'vdel'; x.setAttribute('role', 'button'); x.setAttribute('aria-label', '删除 ' + v.ver); x.textContent = '×';
    x.onclick = async e => {
      e.stopPropagation();
      if (!confirm('删除《' + S.title + '》' + vname(v) + '？这一版下面的意见会一起看不到，删了不能撤销。\n只是不想让客户看到：点取消，改点眼睛（隐藏）。')) return;
      try { busy('正在删除 ' + v.ver + '…'); await post('/radm/del', { slug: S.slug, ver: v.ver }); softReload(); }
      catch (err) { busy('没删掉，检查网络再试'); }
    };
    row.appendChild(x);
    const ed = document.createElement('span');
    ed.className = 'vdel vedit'; ed.setAttribute('role', 'button'); ed.setAttribute('aria-label', '改类别和序号 ' + v.ver); ed.textContent = '✎';
    ed.onclick = e => { e.stopPropagation(); editVer(v); };
    row.insertBefore(ed, x);
    // 对客户隐藏这一版：客户那边直接没有它（想让客户只对比两版时用）；你这边变淡，眼睛划线 = 已隐藏，再点一下恢复
    const hd = document.createElement('span'), eye = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>' + (v.hide ? '<path d="M4 4l16 16"/>' : '') + '</svg>';
    hd.className = 'vdel vhide' + (v.hide ? ' on' : ''); hd.setAttribute('role', 'button'); hd.setAttribute('aria-label', (v.hide ? '恢复显示 ' : '对客户隐藏 ') + v.ver);
    hd.title = v.hide ? '客户现在看不到这一版，点一下恢复' : '对客户隐藏这一版'; hd.innerHTML = eye;
    hd.onclick = async e => { e.stopPropagation(); try { busy(v.hide ? '正在恢复…' : '正在隐藏…'); await post('/radm/ver', { slug: S.slug, set: [{ ver: v.ver, hide: !v.hide }] }); softReload(); } catch (err) { busy('没保存上，检查网络再试'); } };
    row.insertBefore(hd, ed);
    // 定时公开：没到点客户看不到；点闹钟 = 现在就公开（进度同时推到待审听）
    if (isLater(v)) { const ck = document.createElement('span'); ck.className = 'vdel vhide on'; ck.setAttribute('role', 'button'); ck.textContent = '⏰';
      ck.setAttribute('aria-label', '现在就公开 ' + v.ver); ck.title = v.at >= 4e12 ? '自动传上来的，客户还看不到：点一下发给客户' : '客户 ' + atLab(v.at) + ' 才看得到，点一下现在就公开';
      ck.onclick = async e => { e.stopPropagation(); if (!confirm(v.at >= 4e12 ? '公开这一版，发给客户？' : '现在就让客户看到这一版？（原定 ' + atLab(v.at) + '）')) return;
        try { busy('正在公开…'); await post('/radm/ver', { slug: S.slug, set: [{ ver: v.ver, at: 0 }] }); softReload(); } catch (err) { busy('没保存上，检查网络再试'); } };
      row.insertBefore(ck, hd); }
    // 定稿：设成 Final（显示名变 Final、客户页出定稿说明、专辑进度算一首），同时对客户隐藏其他版本，只留最初的混音 1 对比
    const fn = document.createElement('span');
    fn.className = 'vdel vfin' + (v.fin ? ' on' : ''); fn.setAttribute('role', 'button'); fn.textContent = '★'; fn.title = v.fin ? '已是 Final：点一下换对比版本或取消' : '设为 Final（定稿）';
    fn.onclick = async e => { e.stopPropagation();
      // 客户只看到 Final 和你选的一版（默认 Demo，没有 Demo 就默认第一个混音）；已是 Final 时点 ★ = 换对比的那一版，或填 x 取消 Final
      const others = V.filter(x => x !== v), st = stageOf(v), cur0 = v.fin ? others.find(x => !x.hide) : (others.find(x => stageOf(x) === 'demo') || others.find(x => stageOf(x) === st));
      const list = others.map((x, i) => (i + 1) + '　' + vname(x)).join('\n');
      const ans = prompt((v.fin ? '「' + vname(v) + '」已是 Final。换一版留给客户对比，填编号；填 x 取消 Final' : '把「' + vname(v) + '」设为 Final（定稿）。\n客户只看到 Final 和下面选的一版，其他都隐藏（你这边照常都在）')
        + '\n\n0　不留，只给 Final\n' + list, cur0 ? String(others.indexOf(cur0) + 1) : '0'); if (ans === null) return;
      if (v.fin && /^\s*x\s*$/i.test(ans)) { try { await post('/radm/ver', { slug: S.slug, set: [{ ver: v.ver, fin: 0 }] }); softReload(); } catch (err) { busy('没保存上，检查网络再试'); } return; }
      const k = parseInt(ans, 10); if (!(k >= 0 && k <= others.length)) { busy('填 0 到 ' + others.length + ' 的编号'); return; }
      const keep = k ? others[k - 1] : null;
      try { busy('正在设为 Final…'); await post('/radm/ver', { slug: S.slug, set: V.map(x => x === v ? { ver: x.ver, fin: 1, hide: false } : { ver: x.ver, fin: 0, hide: x !== keep }) }); softReload(); } catch (err) { busy('没保存上，检查网络再试'); } };
    row.insertBefore(fn, hd);
  });
  // 并列备选整组（2 [A|B|C…]）：一次隐藏 / 恢复 / 删除
  document.querySelectorAll('#seg .vabx').forEach(box => {
    const vs = [...box.querySelectorAll('.vrow')].map(r => V[+r.dataset.i]).filter(Boolean); if (vs.length < 2) return;
    const name = vname(vs[0]).replace(/ ?A$/, ''), all = vs.every(x => x.hide);
    const btn = (text, title, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'vabg press'; b.textContent = text; b.title = title; b.onclick = fn; box.appendChild(b); };
    btn(all ? '整组恢复' : '整组隐藏', all ? '客户重新看到这组备选' : '这组备选对客户隐藏，可恢复', async () => {
      try { busy(all ? '正在恢复…' : '正在隐藏…'); await post('/radm/ver', { slug: S.slug, set: vs.map(x => ({ ver: x.ver, hide: !all })) }); softReload(); } catch (e) { busy('没保存上，检查网络再试'); } });
    btn('整组删除', '删掉这组全部备选', async () => {
      if (!confirm('删除《' + S.title + '》' + name + ' 的 ' + vs.length + ' 个备选（' + vs.map(vname).join('、') + '）？\n它们下面的意见会一起看不到，删了不能撤销。')) return;
      try { busy('正在删除整组…'); for (const v of vs.slice().reverse()) await post('/radm/del', { slug: S.slug, ver: v.ver }); softReload(); }
      catch (e) { busy('没删完，刷新看看还剩哪几个'); } });
  });
  // 点阶段名（编辑 / 混音…）：整个阶段对客户隐藏或恢复
  document.querySelectorAll('#seg .vg').forEach(g => {
    const l = g.querySelector('.vgl'), vs = [...g.querySelectorAll('.vrow')].map(r => V[+r.dataset.i]).filter(Boolean); if (!l || !vs.length) return;
    const all = vs.every(x => x.hide); l.classList.add('qh'); l.classList.toggle('hidall', all); l.title = all ? '这个阶段已对客户隐藏，点一下恢复' : '点一下：整个阶段对客户隐藏';
    l.onclick = async () => { if (!all && !confirm('把「' + l.textContent + '」阶段的 ' + vs.length + ' 个版本都对客户隐藏？之后可以再点一下恢复')) return;
      try { busy(all ? '正在恢复…' : '正在隐藏…'); await post('/radm/ver', { slug: S.slug, set: vs.map(x => ({ ver: x.ver, hide: !all })) }); softReload(); } catch (err) { busy('没保存上，检查网络再试'); } };
  });
  // 改类别和序号：类别 1 编辑 2 混音 3 母带 0 无；序号 = 在这个类别里排第几（别的版本自动顺延）
  const editVer = async v => {
    const names = { edit: 1, mix: 2, master: 3, demo: 4 }, cs = stageOf(v);
    const cur0 = isCli(v) ? '6' : isRough(v) ? '5' : String(names[cs] || 0);
    const a = await pickCat('《' + S.title + '》' + vname(v) + ' 的类别', [['4', 'Demo（我的）'], ['6', '艺人 Demo（艺人发来的）'], ['1', '编辑'], ['2', '混音'], ['5', 'Rough Mix（先定方向，不占混音序号）'], ['3', '母带'], ['0', '不分类']], cur0); if (a === null) return;
    if (a.trim() === '6') {   // 艺人 Demo：留在 Demo 类别，打上客户标记，排在最后
      const n = V.filter(x => x !== v && stageOf(x) === 'demo').length + 1;
      try { busy('正在保存…'); await post('/radm/ver', { slug: S.slug, set: [{ ver: v.ver, stage: 'demo', cli: 1, rough: 0, fin: 0, ord: n }] }); softReload(); }
      catch (err) { busy('没保存上，检查网络再试'); } return;
    }
    if (a.trim() === '5') {   // Rough Mix 排在混音最前面（已有的 Rough 后面，保持上传先后）；并列 A/B/C 关系不动
      const mixes = V.filter(x => stageOf(x) === 'mix' || x === v), rs = mixes.filter(x => isRough(x) || x === v), rest = mixes.filter(x => !rs.includes(x));
      try { busy('正在保存…'); await post('/radm/ver', { slug: S.slug, set: rs.concat(rest).map((x, i) => x === v ? { ver: x.ver, stage: 'mix', rough: 1, cli: 0, fin: 0, ord: i + 1 } : { ver: x.ver, ord: i + 1 }) }); softReload(); }
      catch (err) { busy('没保存上，检查网络再试'); } return;
    }
    const st = { 0: 'none', 1: 'edit', 2: 'mix', 3: 'master', 4: 'demo' }[a.trim()]; if (!st) { busy('类别没选对'); return; }
    const inStage = V.filter(x => x !== v && stageOf(x) === (st === 'none' ? '' : st));
    const cur = cs === (st === 'none' ? '' : st) ? V.filter(x => stageOf(x) === cs).indexOf(v) + 1 : inStage.length + 1;
    if (!(cs === (st === 'none' ? '' : st))) { var b = String(cur); } else
    var b = prompt('在「' + (st === 'none' ? '不分类' : STAGE[st]) + '」里的序号\n填 3 = 第 3 个大版本；填 2.1 = 第 2 个的小修（接在 2 后面）；填 2B = 和 2 并列给客户选（原来的 2 变 2A）', cs === (st === 'none' ? '' : st) ? vlab(v) : String(cur)); if (b === null) return;
    const mm = /^\s*(\d+)(?:\.(\d+))?([a-z])?\s*$/i.exec(b); if (!mm) { busy('序号填 3、2.1 或 2B 这样的'); return; }
    const alt = !!mm[3] && mm[3].toUpperCase() !== 'A', minor = alt ? 2 : mm[2] ? 1 : 0;
    let pos;
    if (minor) {   // 小修：插在第 M 个大版本那一组最后；备选：插在它要并列的那个版本（和已有备选）后面
      const base = alt ? mm[1] + (mm[2] ? '.' + mm[2] : '') : mm[1], labs = vlabs(inStage);
      const R = alt ? new RegExp('^' + base.replace('.', '\\.') + '[A-Z]?$') : new RegExp('^' + base + '(\\.\\d+)?[A-Z]?$');
      let end = -1; labs.forEach((l, i) => { if (R.test(l)) end = i; });
      if (end < 0) { busy('「' + STAGE[st] + ' ' + base + '」不存在'); return; } pos = end + 2;
    } else pos = Math.max(1, Math.min(inStage.length + 1, Math.round(+mm[1]) || cur));
    inStage.splice(pos - 1, 0, v);
    try { busy('正在保存…'); await post('/radm/ver', { slug: S.slug, set: inStage.map((x, i) => ({ ver: x.ver, stage: x === v ? st : undefined, minor: x === v ? minor : undefined, rough: x === v ? 0 : undefined, cli: x === v ? 0 : undefined, ord: i + 1 })) }); softReload(); }
    catch (err) { busy('没保存上，检查网络再试'); }
  };
  if (V.length < 2) $('#seg').hidden = true;   // 只剩一版时列表本来就不显示，删除按钮放到上传条里
  if (V.length === 1) {
    const x = document.createElement('button'); x.className = 'press'; x.textContent = '删除 ' + V[0].ver;
    x.onclick = async () => { if (!confirm('删除《' + S.title + '》' + V[0].ver + '？这是唯一的版本，删了客户就听不到了')) return;
      try { await post('/radm/del', { slug: S.slug, ver: V[0].ver }); softReload(); } catch (e) { busy('没删掉，检查网络再试'); } };
    own.appendChild(x);
    const ed = document.createElement('button'); ed.className = 'press'; ed.textContent = '改类别'; ed.onclick = () => editVer(V[0]); own.appendChild(ed);
  }
  let loading = null;
  const lib = () => loading || (loading = new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = '../upload.js?v=20261227a'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); }));
  // 一次拖多个（如 _V13A_ + _V13B_）：按文件名排好，问一次，依次传，传完一起刷新
  async function upMany(list) {
    const fs = [...(list || [])].filter(f => /\.(m4a|mp3|wav|aiff?)$/i.test(f.name) || /^audio\//.test(f.type)).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
    if (fs.length < 2) return up(fs[0] || (list || [])[0]);
    if (own.classList.contains('busy') || !confirm('依次上传这 ' + fs.length + ' 个文件到《' + S.title + '》？\n' + fs.map(f => '· ' + f.name).join('\n'))) return;
    let last = null;
    for (const f of fs) { const r = await up(f, true); if (!r) break; last = r.ver; }
    if (last) setTimeout(() => softReload(last), 300);
  }
  async function up(file, batch) {
    if (!file || own.classList.contains('busy')) return;
    try {
      await lib();
      const n = cuNameInfo(file.name);
      const next = 'V' + (V.reduce((m, v) => Math.max(m, parseInt(v.ver.slice(1)) || 0), 0) + 1);
      // 文件名里的 _V1_ 是每个阶段各自的编号：Mix V1 和 Edit V1 同号不算同一个版本，自动用下一个空号；同一阶段同号才问覆盖
      // 文件名里的编号按阶段数：Mix V2 = 第 2 个混音，不一定等于页面里的 V2（Demo 占了 V1，第 1 个混音其实是 V2）
      const st = cuStage(n.raw), num = parseInt((n.ver || '').slice(1)) || 0, sv = STAGE[st] ? V.filter(v => stageOf(v) === st) : [];
      const same = V.find(v => v.ver === n.ver);
      // 按显示序号找同一个版本：Mix V2 = 混音 2，Mix V2.1 = 混音 2.1（小版本）；有了才问覆盖，没有就接在最后
      // Mix V2B = 混音 2B（并列备选）；V2A 和 V2 是同一个（有备选时 2 显示成 2A）
      const base = STAGE[st] && num ? num + (n.sub ? '.' + n.sub : '') : '', lt = (n.alt || '').toUpperCase(), want = base && lt && lt !== 'A' ? base + lt : base;
      let ver, existing, over = false;
      if (want) { existing = sv.find(v => vnum(v) === want) || (want === base ? sv.find(v => vnum(v) === base + 'A') : null); ver = existing ? existing.ver : next; }
      else { ver = n.ver && !(same && stageOf(same) !== st) ? n.ver : next; existing = V.find(v => v.ver === ver); }
      const lab = (STAGE[st] ? STAGE[st] + ' ' : '') + (existing ? vlab(existing) : want || String(V.filter(v => stageOf(v) === st).length + 1));
      // 每次都问：添加新版本，还是覆盖。文件名对得上哪一版就问哪一版，对不上就问同一阶段最新的一版；一次传多个时只问重名的
      const tgt = existing && !existing.pend ? existing : batch ? null : cuLastVer(V, n.raw);
      if (tgt) { const tl = (STAGE[stageOf(tgt)] && !vlab(tgt).includes(STAGE[stageOf(tgt)]) && vlab(tgt) !== 'Final' ? STAGE[stageOf(tgt)] + ' ' : '') + vlab(tgt);
        const a = await cuAskVer({ title: S.title, file: file.name, cur: tl }); if (!a) return; over = a === 'over'; ver = over ? tgt.ver : next; }
      else if (!batch && !confirm('把「' + file.name + '」上传为《' + S.title + '》' + (STAGE[st] ? lab : ver) + '？')) return;
      // WAV：可以不压缩，客户直接听无损（显示 Lossless）；收尾的一版顺手转「交付结算」
      const ll = !batch && /\.wav$/i.test(file.name) && confirm('保留 WAV 无损给客户听？\n确定 = 无损 WAV（显示 Lossless）\n取消 = 照常转 m4a');
      const settle = ll && S.prog && S.prog.s !== 8 && confirm('传完后进入「交付结算」？');
      own.classList.add('busy');
      const r = await cuUpload({ api: live.api, key, file, slug: S.slug, ver, overwrite: over, date: n.date, lossless: ll, step: t => busy(batch ? file.name.replace(/\.[^.]+$/, '') + '：' + t : t),
        bar: p => own.style.setProperty('--p', Math.round(p * 100) + '%') });
      busy('《' + S.title + '》' + r.ver + (r.at ? ' 已传好，客户 ' + atLab(r.at) + ' 才看得到' : ' 已上线'));
      if (batch) { own.classList.remove('busy'); if (!over) V.push({ ver: r.ver, file: file.name }); return r; }   // 先记进列表，下一个文件才能认出 2A / 算出下一个 V 号
      if (settle) try { await post('/radm/meta', { slug: S.slug, prog: { ...S.prog, s: 8, at: { ...(S.prog.at || {}), 8: Date.now() } } }); busy('《' + S.title + '》' + r.ver + ' 已上线，进入交付结算'); } catch (e) { busy(r.ver + ' 已上线，但没转成交付结算，到进度那里手动改'); }
      setTimeout(() => softReload(r.ver), 300);
    } catch (e) { own.classList.remove('busy'); busy(/HTTP|^[a-z]+$/.test(e.message) ? '没传成功（' + e.message + '），再试一次' : e.message); }
  }
  // 发给客户的 REF：和版本一样加密上传，客户的项目页面就能直接切换对比
  const rb = document.createElement('button'); rb.className = 'press'; rb.textContent = REFVS.length < 3 ? '上传 REF 给客户（' + REFVS.length + ' / 3）' : '换 REF（客户可见）';
  const rf = document.createElement('input'); rf.type = 'file'; rf.accept = 'audio/*,.m4a,.mp3,.wav,.aif,.aiff'; rf.hidden = true;
  rb.onclick = () => rf.click(); own.appendChild(rb); own.appendChild(rf);
  rf.onchange = async () => {
    const f = rf.files[0]; rf.value = ''; if (!f || own.classList.contains('busy')) return;
    const ver = refSlotPick('add', f.name); if (!ver) return;
    try { await lib(); own.classList.add('busy');
      await cuUpload({ api: live.api, key, file: f, slug: S.slug, ver, step: busy, bar: p => own.style.setProperty('--p', Math.round(p * 100) + '%') });
      busy('REF 已上线'); setTimeout(() => softReload(), 300);
    } catch (e) { own.classList.remove('busy'); busy(e.message); }
  };
  if (REFVS.length) {
    const xb = document.createElement('button'); xb.className = 'press'; xb.textContent = '删除 REF';
    xb.onclick = async () => { const ver = refSlotPick('del'); if (!ver) return;
      try { await post('/radm/del', { slug: S.slug, ver }); softReload(); } catch (e) { busy('没删掉，检查网络再试'); } };
    own.appendChild(xb);
  }
  iconize(); new MutationObserver(() => iconize()).observe(own, { childList: true });   // 后加进来的按钮（费用、REF、删除）也换成图标
  $('#ownPick').onclick = () => $('#ownFile').click();
  $('#ownFile').onchange = () => { upMany($('#ownFile').files); $('#ownFile').value = ''; };
  let depth = 0;
  addEventListener('dragenter', e => { if ([...(e.dataTransfer.types || [])].includes('Files')) { depth++; document.body.classList.add('dropping'); } });
  addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; document.body.classList.remove('dropping'); } });
  addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', e => { e.preventDefault(); depth = 0; document.body.classList.remove('dropping'); upMany(e.dataTransfer.files); });
}
let cfbRender = null;
// 「大家可见」开关（只有你看得到）：开了以后，打开这首歌、输过密码的人能看到所有评论。这首还没人评论时也能先开
async function openSwitch(API, key, n) {
  const b = $('#copen'); if (!b) return;
  try {
    const j = await (await fetch(API + '/cr?s=' + S.slug, { headers: { Authorization: 'Bearer ' + key }, cache: 'no-store' })).json();
    if (!j.ok) return;
    let on = !!j.open;
    const paint = () => { b.textContent = '大家可见：' + (on ? '开' : '关'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
    paint(); b.hidden = false; $('#cfb').hidden = false; if (!n) $('#cfn').textContent = '还没有评论';
    b.onclick = async ev => { ev.stopPropagation();
      if (!on && !confirm('开了以后，打开这首歌、输过密码的人都能看到所有评论，以及对方自己填的名字。开吗？')) return;
      b.disabled = true;
      try { const r = await fetch(API + '/cr/open', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, on: on ? 0 : 1 }) });
        if (!(await r.json()).ok) throw 0; on = !on; paint(); hud(on ? '已开，大家能看到评论了' : '已关，只有你能看到'); }
      catch (e) { alert('没改成，检查网络再试'); }
      b.disabled = false; };
  } catch (e) {}
}
async function clientFb(again) {
  fbAsked = true;
  const at = !again && new URLSearchParams(location.search).get('at');   // 看板链接 ?at=V1-24
  const m = at && /^(V\d{1,3})-(\d+(?:\.\d+)?)$/.exec(at);
  if (m) setTimeout(() => jumpTo(m[1], +m[2]), 300);
  const key = store.get('insights:key'); if (!key || HUSH) return;
  const API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787' : 'https://stats.cumusic.work';
  try {
    const j = await (await fetch(API + '/q?days=365', { headers: { Authorization: 'Bearer ' + key } })).json();
    if (!j.ok) return;
    const names = new Map((j.listeners || []).map(x => [x.lid, x.name || x.self]));   // 你写的备注名，没有就用听众自己留的名字
    const items = [];
    (j.feedback || []).filter(f => f.slug === S.slug).forEach(f => {
      let cm = []; try { cm = JSON.parse(f.comments || '[]'); } catch (e) {}
      const who = names.get(f.lid) || ('听众 ' + f.lid);
      cm.forEach(c => items.push({ ver: f.ver, t: c.nt ? null : c.t, mk: c.nt ? c.m : undefined, e: c.e, v: c.v, m: c.m, who, sent: f.sent, at: f.updated, del: !!c.del }));   // nt：不带时间点，显示「整体」
      if (f.overall) items.push({ ver: f.ver, t: null, m: '整体：' + f.overall, mk: '整体：' + String(f.overall).trim().slice(0, 120), who, sent: f.sent, at: f.updated });
    });
    openSwitch(API, key, items.length);
    if (!items.length) return;
    // 同一条评论客户可能在两次打开里都同步过：按 版本+时间点+内容 去重
    // 同一条评论在多条记录里：以最近同步的那条为准（客户后来删了就是「已删除」）
    const latest = new Map(); items.forEach(x => { const k = x.ver + '|' + x.t + '|' + x.m, p = latest.get(k); if (!p || (x.at || 0) > (p.at || 0)) latest.set(k, x); });
    const list = [...latest.values()].sort((x, y) => x.ver.localeCompare(y.ver, 'en', { numeric: true }) || (x.t ?? 1e9) - (y.t ?? 1e9));
    const mine = new Map();
    try {   // 已有的回复 / 完成
      const rj = await (await fetch(API + '/cr?s=' + S.slug, { headers: { Authorization: 'Bearer ' + key }, cache: 'no-store' })).json();
      if (rj.ok) { rj.replies.forEach(x => mine.set(rk(x.ver, x.t, x.m), x)); MSGS = rj.msgs || []; }
    } catch (e) {}
    // 只显示正在听的这一版的评论；切版本时重画
    const CATS_ALL = ['音频编辑', '基础混音', '人声制作', '母带', '其他'];
const replyBox = async o => { if (!window.cuReplyBox) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = '../faq.js?v=20261104a'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); }); return window.cuReplyBox(o); };   // 回复框：可搜 price 页 FAQ 填进回复
    // 重画并让每条评论从原位置滑到新位置（FLIP），点完成时沉底不是瞬移
    const cfbFlip = () => { const box = $('#cfl'), pos = new Map([...box.querySelectorAll('.row[data-k]')].map(r => [r.dataset.k, r.getBoundingClientRect().top]));
      cfbRender();
      box.querySelectorAll('.row[data-k]').forEach(r => { const p = pos.get(r.dataset.k); if (p == null) return; const d = p - r.getBoundingClientRect().top; if (Math.abs(d) < 1) return;
        r.animate([{ transform: 'translateY(' + d + 'px)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
      box.querySelectorAll('.donesep').forEach(x => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 120, fill: 'backwards' })); };
    let catF = '';   // 当前按哪个分类筛选
    const stPrev = new Map();   // 每条评论上一次的状态圈，用来做过渡动画
    const justDone = new Set();   // 这次刚点完成的评论：隐藏已完成时先留着，点错了能撤回；换个视图 / 点按钮才消失
    const tidyBusy = new Set(), tidyTried = new Set();   // AI 整理中 / 这次打开已经试过（失败不反复调）
    const runTidy = async (o, kt, km, k) => { if (tidyBusy.has(k)) return; tidyBusy.add(k); tidyTried.add(k); setTimeout(cfbRender);
      try { const r = await fetch(API + '/cr/tidy', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, ver: o.ver, t: kt, m: km, text: o.m }) });
        const j = await r.json(); if (!j.ok) throw 0; mine.set(k, { ...(mine.get(k) || {}), tidy: JSON.stringify(j.items) }); } catch (e) {}
      tidyBusy.delete(k); cfbRender(); };
    cfbRender = () => {
    const box = $('#cfl'); box.innerHTML = '';
    const kOf = o => rk(o.ver, o.t == null ? 0 : o.t, o.mk || o.m), done = o => { const r = mine.get(kOf(o)); return !!(r && r.done); };
    // 默认按时间点排、处理完的沉底；点「按歌手」就按人分组，每组里再按时间点排
    const CATS = CATS_ALL, catOf = o => (mine.get(rk(o.ver, o.t == null ? 0 : o.t, o.mk || o.m)) || {}).cat || '';
    // 老版本里还没做完的评论：带到后面的新版本，固定在最上面，标「已完成」才消失；新版本的不会回到老版本。分到「人声制作」的单独一栏
    const vAt = k => V.findIndex(v => v.ver === k), vNo = k => +(/\d+/.exec(k) || [0])[0];
    const older = k => { const i = vAt(k), c = vAt(cur.ver); return i >= 0 && c >= 0 ? i < c : vNo(k) < vNo(cur.ver); };   // 那一版已经删了：按版本号比
    const carry = list.filter(o => o.ver !== cur.ver && older(o.ver) && !o.del && (!done(o) || justDone.has(kOf(o))));
    const ver = list.filter(o => o.ver === cur.ver).concat(carry); if (catF && !ver.some(o => catOf(o) === catF || catF === '未分类' && !catOf(o))) catF = '';
    { const cb = $('#cfcat'), cnt = c => ver.filter(o => !o.del && c === '' ? true : c === '未分类' ? !catOf(o) : catOf(o) === c).length;
      cb.hidden = !ver.some(catOf);   // 一条都没分类时不占地方
      cb.innerHTML = ['', ...CATS, '未分类'].filter(c => c === '' || cnt(c)).map(c => '<button class="press' + (catF === c ? ' on' : '') + '" data-c="' + c + '">' + (c || '全部') + ' ' + cnt(c) + '</button>').join('');
      cb.querySelectorAll('button').forEach(b => b.onclick = () => { catF = b.dataset.c; cfbRender(); }); }
    const grp = store.get('review:cfbgroup') === '1', inF = o => !catF || (catF === '未分类' ? !catOf(o) : catOf(o) === catF), all = ver.filter(o => o.ver === cur.ver && inF(o));
    let here = grp ? [...all].sort((x, y) => x.who.localeCompare(y.who, 'zh') || done(x) - done(y) || (x.t ?? 1e9) - (y.t ?? 1e9))
      : all.filter(o => !o.del && !done(o)).concat(all.filter(o => !o.del && done(o)), all.filter(o => o.del));
    // 隐藏已完成：已处理的和客户删掉的评论默认收起来，点按钮再展开（默认收起）
    const hideDone = store.get('review:cfbhide') !== '0';
    const nHid = all.filter(o => o.del || done(o)).length;
    if (hideDone) here = here.filter(o => !(o.del || done(o)) || justDone.has(kOf(o)));
    { const hb = $('#chd'); hb.hidden = !nHid; hb.textContent = hideDone ? '显示已完成 · ' + nHid : '隐藏已完成'; hb.setAttribute('aria-pressed', !hideDone);
      hb.onclick = ev => { ev.stopPropagation(); store.set('review:cfbhide', hideDone ? '0' : '1'); justDone.clear(); cfbRender(); }; }
    box.classList.toggle('grouped', grp); $('#cgrp').classList.toggle('on', grp); $('#cgrp').setAttribute('aria-pressed', grp);
    const rows = [], unread = []; let sep = false, lastWho = null;
    // 顶部「全部已读」：这一版还没看过的评论一次标成已读
    const isUn = x => { const r = mine.get(x.k); return !(r && (r.read || r.done)); };
    const updAll = () => { const n = unread.filter(isUn).length, b = $('#call'); b.hidden = !n; b.textContent = '全部已读 · ' + n; };
    $('#call').onclick = ev => { ev.stopPropagation(); unread.filter(isUn).forEach(x => x.mark()); };
    const cvs = carry.filter(inF), byT = (x, y) => (x.t ?? -1) - (y.t ?? -1);
    const addRow = (o, box, cv) => {
      if (!cv && grp && o.who !== lastWho) { lastWho = o.who; const h = document.createElement('div'); h.className = 'cgh'; h.textContent = o.who + ' · ' + here.filter(x => x.who === o.who).length + ' 条'; box.appendChild(h); }
      if (!cv && !grp && !sep && done(o)) { sep = true; box.appendChild(doneSep()); }
      const row = document.createElement('div'); row.className = 'row'; row.dataset.k = rk(o.ver, o.t == null ? 0 : o.t, o.mk || o.m);
      row.innerHTML = '<button class="t press"></button><div class="m"></div>';
      const tb = row.querySelector('.t');
      tb.textContent = o.t == null ? '整体' : fmtR(o);
      if (o.t == null) tb.disabled = true; else tb.onclick = () => jumpTo(cv ? cur.ver : o.ver, o.t);   // 别的版本带过来的：在正在听的这一版里跳到同一时间
      row.querySelector('.m').textContent = o.m;
      const wb = document.createElement('div'); wb.className = 'cwho'; wb.textContent = o.who + (o.at ? ' · ' + tstr(o.at) : ''); row.querySelector('.m').prepend(wb);   // 谁写的 · 什么时候
      if (cv) { const ov = V.find(v => v.ver === o.ver), vb = document.createElement('button'); vb.className = 'cvv press'; vb.type = 'button'; vb.textContent = ov ? vname(ov) : o.ver + '（已删）';
        if (ov) { vb.title = '回到这一版听'; vb.onclick = ev => { ev.stopPropagation(); jumpTo(o.ver, o.t || 0); }; } else vb.disabled = true; wb.prepend(vb); }
      if (o.v && !o.del) row.querySelector('.m').appendChild(clipView(o.v));
      if (o.del) { row.classList.add('delc'); wb.textContent += ' · 客户已删除'; box.appendChild(row); return; }   // 客户删掉的评论：划线留底，不能再操作
      {
        const kt = o.t == null ? 0 : o.t, km = o.mk || o.m;   // 整体评论：时间记 0，文字取前 120 字做键
        const k = rk(o.ver, kt, km), acts = document.createElement('div'); acts.className = 'acts';
        acts.innerHTML = '<button class="press st" data-a="st"></button><button class="press" data-a="reply">回复</button><button class="press qb" data-a="quote">报价</button><span class="asd" hidden>助理已改</span><select class="cat" aria-label="分类"><option value="">分类</option>' + CATS.map(c => '<option>' + c + '</option>').join('') + '</select>' + ['👍', '❤️', '🔥', '🙏', '😂'].map(e => '<button class="press emo" data-e="' + e + '">' + e + '</button>').join('');
        const sync = () => { const r = mine.get(k); decorate(row, r); { const rp = row.querySelector('.rp'); if (rp && !rp.querySelector('.mx')) { const bx = document.createElement('button'); bx.className = 'mx'; bx.textContent = '×'; bx.setAttribute('aria-label', '删除这条回复'); bx.onclick = () => save({ reply: '' }); rp.appendChild(bx); } } const sb = acts.querySelector('[data-a=st]'), pc = r && r.done ? 100 : r && r.read ? 50 : 0, pv = stPrev.has(k) ? stPrev.get(k) : pc;   // 圆圈：空心 = 未读，半圆 = 已读，实心 ✓ = 已完成；状态变了就从上一个状态补间过去
          sb.innerHTML = '<i class="ring' + (pc === 100 ? ' full' : '') + '" style="--p:' + pv + '"></i><span>' + (pc === 100 ? '已完成' : pc === 50 ? '已读' : '未读') + '</span>';
          const ring = sb.querySelector('.ring'); if (pv !== pc) { requestAnimationFrame(() => requestAnimationFrame(() => { ring.style.setProperty('--p', pc); ring.classList.add('pop'); })); }
          stPrev.set(k, pc); sb.classList.toggle('on', pc > 0); sb.classList.toggle('dn', pc === 100);
          acts.querySelector('[data-a=reply]').textContent = r && r.reply ? '改回复' : '回复';
          acts.querySelector('.asd').hidden = !(r && r.adone);
          { const cs = acts.querySelector('.cat'); cs.value = r && r.cat || ''; cs.classList.toggle('on', !!cs.value); }
          { const qb = acts.querySelector('[data-a=quote]'); qb.textContent = r && r.quote ? '取消报价' : '报价'; qb.classList.toggle('on', !!(r && r.quote)); } };
        // lazy：先在这一行上改好、圆圈立刻动，后台再存，不整块重画（不跳位置）；没存上就退回去
        const save = async (body, lazy) => {
          const before = mine.get(k);
          const moved = lazy && body.done !== undefined && !!body.done !== !!(before && before.done);   // 完成 / 取消完成：要换位置（沉底 / 回来），滑过去
          if (lazy) { mine.set(k, { ...(before || {}), ...body }); if (body.done) justDone.add(k); else if (body.done === false) justDone.delete(k); if (moved) cfbFlip(); else { sync(); updAll(); } }
          try {
            const r = await fetch(API + '/cr', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
              body: JSON.stringify({ slug: S.slug, ver: o.ver, t: kt, m: km, ...body }) });
            const j = await r.json(); if (!j.ok) throw new Error();
            if (!j.reply && !j.img && !j.done && !j.read && !j.quote && !j.cat && !j.tidy) mine.delete(k); else mine.set(k, { ...(mine.get(k) || {}), reply: j.reply, img: j.img, done: j.done, read: j.read, quote: j.quote, cat: j.cat, tidy: j.tidy });
            if (!lazy) cfbRender(); else if (row.isConnected) try { sync(); updAll(); } catch (x) {}   // 已经滑到新位置重画过的，旧行不用再更新
          } catch (e) { if (lazy) { if (before) mine.set(k, before); else mine.delete(k); if (moved) cfbFlip(); else { sync(); updAll(); } } alert('没存上，检查网络再试'); }
        };
        if (!o.del && !cv) unread.push({ k, mark: () => save({ read: true }, true) });
        acts.querySelector('[data-a=reply]').onclick = async () => {
          const v = await replyBox({ quote: o.m }).catch(() => prompt('回复这条评论：\n「' + o.m + '」', '')); if (!v || !v.trim()) return;
          try { const r = await fetch(API + '/cm', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, ver: o.ver, t: kt, m: km, text: v.trim() }) });
            const j = await r.json(); if (!j.ok) throw 0; MSGS.push({ ver: o.ver, t: Math.round(kt * 10) / 10, m: km, who: 'o', text: v.trim(), ts: j.ts }); cfbRender(); } catch (e) { alert('没发出去，检查网络再试'); } };
        acts.querySelector('.cat').onchange = e => save({ cat: e.target.value });
        // 标成「新方案 · 需报价」：客户在这条评论下看到标记，知道这条要另外报价（¥150 / 次）
        acts.querySelector('[data-a=quote]').onclick = () => { const r = mine.get(k) || {}; save({ quote: !r.quote, ...(r.read ? {} : { read: true }) }); };
        // 一个按钮走三步：未读 → 已读 → 已完成 → 回到未读（客户那边同步显示「已读」「已处理」）
        acts.querySelector('[data-a=st]').onclick = () => { const r = mine.get(k) || {}; save(!r.read && !r.done ? { read: true } : !r.done ? { read: true, done: true } : { read: false, done: false }, true); };
        // 一点就回一个表情，歌手在评论下的对话里看到
        acts.querySelectorAll('.emo').forEach(b => b.onclick = async () => { try { const r = await fetch(API + '/cm', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, ver: o.ver, t: kt, m: km, text: b.dataset.e }) });
          const j = await r.json(); if (!j.ok) throw 0; MSGS.push({ ver: o.ver, t: Math.round(kt * 10) / 10, m: km, who: 'o', text: b.dataset.e, ts: j.ts }); if (!(mine.get(k) || {}).read) save({ read: true }); else cfbRender(); } catch (e) { alert('没发出去，检查网络再试'); } });
        const th = MSGS.filter(x => x.ver === o.ver && x.t === Math.round(kt * 10) / 10 && x.m === o.m);
        if (th.length) { const tb = document.createElement('div'); tb.className = 'thr'; tb.innerHTML = th.map(x => `<div class="tm ${x.who === 'o' ? 'o' : 'c'}"><b>${x.who === 'o' ? '我' : esc(o.who)}</b>${esc(x.text)}${x.who === 'o' ? `<button class="mx" data-ts="${x.ts}" aria-label="删除">×</button>` : ''}<i>${tstr(x.ts)}</i></div>`).join('');
          tb.querySelectorAll('.mx').forEach(bx => bx.onclick = async () => { try { const r = await fetch(API + '/cm/del', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, ver: o.ver, t: kt, m: km, ts: +bx.dataset.ts }) });
            if (!(await r.json()).ok) throw 0; MSGS = MSGS.filter(y => !(y.ts === +bx.dataset.ts && y.who === 'o' && y.m === o.m)); cfbRender(); } catch (e) { alert('没删掉，检查网络再试'); } }); row.querySelector('.m').appendChild(tb); }
        // AI 整理：长评论自动拆成待办清单（只有你看得到），一项一项勾；全勾完这条评论自动标完成。原文收成两行，点开看全文
        { const r0 = mine.get(k), items = (() => { const tv = r0 && r0.tidy; if (Array.isArray(tv)) return [...tv]; try { return JSON.parse(tv || 'null'); } catch (e) { return null; } })();
          const tbn = document.createElement('button'); tbn.className = 'press tdb'; tbn.textContent = tidyBusy.has(k) ? '整理中…' : items ? '重新整理' : '整理'; tbn.disabled = tidyBusy.has(k);
          tbn.onclick = () => runTidy(o, kt, km, k); acts.querySelector('.asd').before(tbn);
          if (items && items.length) {
            const mt = row.querySelector('.m'); mt.classList.add('tdf'); mt.title = '点开看客户原话';
            { const tn = [...mt.childNodes].find(n => n.nodeType === 3); if (tn) { const sp = document.createElement('span'); sp.className = 'mtx'; sp.textContent = tn.textContent; tn.replaceWith(sp); } }
            mt.onclick = ev => { if (ev.target.closest('button, .tdl, .thr, .clipv')) return; mt.classList.toggle('open'); };
            const ul = document.createElement('div'); ul.className = 'tdl';
            ul.innerHTML = items.map((it, i) => `<label class="${it.d ? 'tk' : ''}"><input type="checkbox" data-i="${i}"${it.d ? ' checked' : ''}><span>${esc(it.x)}</span></label>`).join('');
            ul.querySelectorAll('input').forEach(cb => cb.onchange = () => { const nx = items.map((it, i) => i === +cb.dataset.i ? { ...it, d: cb.checked ? 1 : 0 } : it);
              cb.parentNode.classList.toggle('tk', cb.checked); const allD = nx.every(x => x.d), r = mine.get(k) || {};
              save({ tidy: nx, ...(allD && !r.done ? { read: true, done: true } : !allD && r.done ? { done: false } : {}) }, true); items.splice(0, items.length, ...nx); });
            mt.after(ul);
          } else if (!cv && !items && !tidyTried.has(k) && o.m.length >= 50 && !done(o)) runTidy(o, kt, km, k);   // 长评论第一次出现：自动整理
        }
        row.querySelector('.m').after(acts);
        if (row.querySelector('.tdl')) row.querySelector('.tdl').after(acts);
        rows.push(sync);
      }
      box.appendChild(row);
    };
    [['vocal', '人声制作', o => catOf(o) === '人声制作'], ['rest', '其他没做完的', o => catOf(o) !== '人声制作']].forEach(([id, name, f]) => {
      const L = cvs.filter(f).sort(byT); if (!L.length) return;
      const sk = 'review:fold:cv-' + id, w = document.createElement('div'); w.className = 'cvw' + (store.get(sk) === '1' ? ' fold' : '');
      w.innerHTML = '<button class="cvh press" type="button"><b></b><span></span></button><div class="cvb"><div></div></div>';
      const h = w.querySelector('.cvh'), bd = w.querySelector('.cvb'), fold = () => { const c = w.classList.contains('fold'); h.setAttribute('aria-expanded', !c); bd.inert = c; };
      h.querySelector('b').textContent = name; h.querySelector('span').textContent = '来自老版本 · ' + L.filter(o => !done(o)).length; fold();
      h.onclick = () => { store.set(sk, w.classList.toggle('fold') ? '1' : '0'); fold(); };
      box.appendChild(w); L.forEach(o => addRow(o, bd.firstChild, true));
    });
    if (cvs.length && here.length) { const h = document.createElement('div'); h.className = 'cgh cvn'; h.textContent = '这一版 · ' + vname(cur); box.appendChild(h); }
    here.forEach(o => addRow(o, box));
    rows.forEach(f => f()); updAll();
    { const lv = here.filter(x => !x.del); $('#cfn').textContent = lv.length ? lv.length + ' 条 · ' + [...new Set(lv.map(x => x.who))].join('、') : nHid ? '都已处理' : '这一版还没有'; }
    $('#cfb').hidden = false;
    };
    { const hd = $('#cfb .sect'); if (store.get('review:fold:cfb') === '1') $('#cfb').classList.add('fold');
      if (!hd.dataset.f) { hd.dataset.f = '1'; hd.style.cursor = 'pointer'; hd.addEventListener('click', ev => { if (ev.target.closest('button')) return; $('#cfb').classList.toggle('fold'); store.set('review:fold:cfb', $('#cfb').classList.contains('fold') ? '1' : '0'); }); } }
    $('#cas').onclick = async ev => { ev.stopPropagation();
      const v = prompt('给助理看哪些类别？用逗号分隔（可选：' + CATS_ALL.join('、') + '）', '音频编辑,基础混音'); if (!v) return;
      const cats = v.split(/[,，、\s]+/).filter(c => CATS_ALL.includes(c)); if (!cats.length) return alert('类别没写对');
      try { const r = await fetch(API + '/as/new', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, cats }) });
        const j = await r.json(); if (!j.ok) throw 0; const url = location.origin + '/chefdao/review/assist/#' + j.tok;
        try { await navigator.clipboard.writeText(url); alert('助理链接已复制，发给他就行：\n' + url + '\n（他只能看 ' + cats.join('、') + ' 的评论，改完点「改好了」）'); } catch (e) { prompt('复制这个链接发给助理：', url); }
      } catch (e) { alert('没生成，检查网络再试'); } };
    $('#cgrp').onclick = () => { store.set('review:cfbgroup', store.get('review:cfbgroup') === '1' ? '0' : '1'); cfbRender(); };
    cfbRender();
  } catch (e) {}
}
/* ───────── 响度统一 + REF ─────────
   每个项目自己的播放响度（loud.js）：默认 -14 LUFS / 其他目标 / 对齐最小声 / 原始响度。优先级：这一页临时点的 > 项目设置 > -14。
   原始响度：不接 Web Audio；接过了也绕开增益和限幅，直接出声。
   REF：本地选一个参考曲（不上传），或你发给客户的 REF；解码进内存和混音同步播放，切换只是两路音量交叉淡变，播放不中断。 */
const LMODES = ['', 'min', 'lufs'], CL = window.cuLoud;
let LOUD, LT, actx = null, gainN = null, refN = null, srcN = null, outN = null, direct = false;   // LT：统一到多少 LUFS
{ const p = CL.parse(S.project && S.project.loud); LOUD = p.m; LT = p.t; }
const LU = {}, lkey = i => 'review:lufs:' + String(V[i].audio).split('/').pop();
V.forEach((v, i) => { if (Number.isFinite(v.lufs)) LU[i] = v.lufs; else { const c = +store.get(lkey(i)); if (c < 0) LU[i] = c; } });
let REF = null, refBuf = null, refNode = null, refAt = 0, refOff = 0, AB = 'mix';
let refD = 0, cmpLu = null;   // 对比片段：B 的位置 = A 的位置 + refD；cmpLu 是两段重叠部分各自的响度（整首和片段比响度没意义）
// iPhone 切走后音频处理可能停在 suspended 或 interrupted：回到页面、重新点播放时都唤醒
function wake() { if (actx && actx.state !== 'running' && actx.state !== 'closed') actx.resume().catch(() => {}); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && !a.paused) wake(); });
function graph() {
  if (actx) { wake(); return true; }
  try {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // iPhone：静音键 / 锁屏 / 切应用也照常出声
    const AC = window.AudioContext || window.webkitAudioContext; actx = new AC();
    outN = CL.out(actx, () => applyGains());   // 限幅器只在放大时工作
    srcN = actx.createMediaElementSource(a); gainN = actx.createGain(); srcN.connect(gainN); gainN.connect(outN.input);
    refN = actx.createGain(); refN.gain.value = 0; refN.connect(outN.input);
    return true;
  } catch (e) { actx = null; return false; }
}
const libLufs = () => window.cuStats ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../lufs.js?v=20261023'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
const decodeBuf = buf => { const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, tmp = new C(2, 44100, 44100);
  return new Promise((ok, no) => { const p = tmp.decodeAudioData(buf, ok, no); if (p && p.catch) p.catch(no); }); };
async function plainOf(i) {   // 某个版本解密后的音频字节（先读本地缓存，没有再下载）
  let u8 = await cacheGet(i);
  if (!u8) { u8 = await dlAudio(V[i].audio); cachePut(i, u8); }
  return open(KEY, u8);
}
async function measure(i) {
  if (LU[i] !== undefined) return LU[i];
  try {
    await libLufs();
    LU[i] = await cuLufs(await decodeBuf(await plainOf(i)));
    store.set(lkey(i), LU[i]);
    const key = store.get('insights:key');   // 你的设备：测出来顺手存回去，客户就不用再测
    if (key && window.SONG_LIVE) fetch(SONG_LIVE.api + '/radm/lufs', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: S.slug, ver: V[i].ver, lufs: LU[i] }) }).catch(() => {});
  } catch (e) {}
  return LU[i];
}
let measuring = false;
async function measureAll() {   // 要和最小声的比，所以每个版本都得知道响度：后台依次测完
  if (measuring) return; measuring = true;
  for (let i = V.length - 1; i >= 0; i--) if (LU[i] === undefined) { await measure(i); applyGains(); }
  measuring = false;
}
const pairTry = {};
// 原始响度又没在对比 REF：绕开增益和限幅
function route() {
  const want = !LOUD && !REF && AB === 'mix'; if (want === direct) return; direct = want;
  srcN.disconnect(); srcN.connect(want ? actx.destination : gainN);
}
const TPK = {};   // 真峰值：只有浏览器不支持限幅器、又要放大时才去量
function capped(db) {
  if (db <= 0 || outN.ok) return db;
  const i = vi; if (TPK[i] === undefined) { TPK[i] = null; outN.ready.then(ok => { if (!ok) statsOf(i).then(x => { TPK[i] = x.tp; applyGains(); }).catch(() => {}); else TPK[i] = undefined; }); }
  return CL.cap(db, TPK[i]);
}
function applyGains() {
  const lab = $('#loudv'), btn = $('#loud');
  btn.classList.toggle('on', LOUD); btn.setAttribute('aria-pressed', LOUD);
  $('#abMix').classList.toggle('on', AB === 'mix'); $('#abRef').classList.toggle('on', AB === 'ref');
  const head = LOUD === 'min' ? ' · 对齐最小' : LOUD === 'lufs' ? ' · ' + LT + ' LUFS' : '';
  if (!gainN) { const d = BAKED[vi]; lab.textContent = head + (LOUD && d !== undefined ? ' · ' + (d > 0 ? '+' : '') + d.toFixed(1) + ' dB' : ''); return; }
  const lA = cmpLu ? cmpLu.a : LU[vi], lB = cmpLu ? cmpLu.b : REF && REF.lufs;
  const all = cmpLu ? [lA, lB] : V.map((v, i) => LU[i]).concat(REF ? [REF.lufs] : []).filter(Number.isFinite);
  // 客户页：REF 和所有版本都按项目设置统一（和你自己的视角一样，2026-12-27）；只有设成「原始响度」，听 REF / 对比版本时才把两路对齐到小声那路（只往下调）
  const pairOn = !IS_OWNER && REF && !LOUD;
  if (LOUD && LU[vi] === undefined && !pairTry[vi]) { pairTry[vi] = 1; measure(vi).then(() => applyGains()); }   // 当前这一版还没测过响度：先测它（统一到 -14 只需要它自己）
  if (pairOn && LU[vi] === undefined && !pairTry[vi]) { pairTry[vi] = 1; measure(vi).then(() => applyGains()); }
  const target = pairOn ? (Number.isFinite(lA) && Number.isFinite(lB) ? Math.min(lA, lB) : null)
    : LOUD === 'min' && all.length ? Math.min(...all) : LOUD === 'lufs' ? LT : null;
  const db = l => CL.gain(target, l);
  const now = actx.currentTime, mixDb = capped(db(lA) - (BAKED[vi] || 0)), refDb = REF ? (outN.ok ? db(lB) : Math.min(0, db(lB))) : 0;
  route(); outN.boost(mixDb > 0 || refDb > 0);
  gainN.gain.setTargetAtTime(AB === 'mix' ? Math.pow(10, mixDb / 20) : 0, now, .008);
  refN.gain.setTargetAtTime(AB === 'ref' ? Math.pow(10, refDb / 20) : 0, now, .008);
  const d = AB === 'ref' ? refDb : mixDb + (BAKED[vi] || 0);
  lab.textContent = !LOUD ? '' : lA === undefined || (AB === 'ref' && !Number.isFinite(lB)) ? head + ' · 测量中'
    : LOUD === 'min' && Math.abs(d) < .05 ? head + ' · 基准' : head + ' · ' + (d > 0 ? '+' : '') + d.toFixed(1) + ' dB';
}
// REF 播放：AudioBuffer 从混音当前位置起播；混音暂停 / 跳转 / 切版本时跟着重启，保持同步
function refStop() { if (refNode) { try { refNode.stop(); } catch (e) {} refNode.disconnect(); refNode = null; } }
function refStart() {
  refStop();
  if (!refBuf || !actx || a.paused) return;
  const off = a.currentTime + refD; if (off >= refBuf.duration) return;
  const n = actx.createBufferSource(); n.buffer = refBuf; n.connect(refN);
  if (off >= 0) n.start(0, off); else n.start(actx.currentTime - off, 0);   // B 还没到它的起点：等到那一刻再出声
  refNode = n; refAt = actx.currentTime; refOff = off;
}
a.addEventListener('playing', refStart);
a.addEventListener('pause', refStop);
a.addEventListener('seeked', () => { if (!a.paused) refStart(); });
setInterval(() => { if (refNode && !a.paused && Math.abs(refOff + actx.currentTime - refAt - (a.currentTime + refD)) > .06) refStart(); }, 500);
async function setRef(buf, name, lufs) {
  if (!graph()) return;
  try {
    refBuf = await new Promise((ok, no) => { const p = actx.decodeAudioData(buf, ok, no); if (p && p.catch) p.catch(no); });
  } catch (e) { $('#refName').hidden = false; $('#refName').textContent = '这个文件读不了，换一个试试'; return; }
  REF = { name, lufs };
  if (!Number.isFinite(lufs)) { try { await libLufs(); REF.lufs = await cuLufs(refBuf); } catch (e) {} }
  $('#ab').classList.add('has'); $('#refPick').textContent = '换 REF'; refStats = null; showStats();
  $('#refName').hidden = false; $('#refName').textContent = 'REF · ' + name;
  refStart(); applyGains(); try { refxInit(); } catch (e) {}
}
function setAB(x) {
  if (x === 'ref' && !REF) return;
  if (!graph()) return;
  AB = x; applyGains(); if (typeof rlpSlots === 'function') rlpSlots(); refSwUi();
}
/* ───────── 对比版本：把另一个版本当作 B，和当前版本（A）无缝来回切 ─────────
   复用 REF 的同步播放：B 解码进内存，跟着 A 的位置播，切换只是两路音量交叉淡变，不中断。
   对比时自动对齐响度（不然更响的那个总是显得更好听），退出对比恢复原来的设置。 */
let CMP = -1, loudBefore = null;
const abLabels = () => {
  $('#abMix').textContent = CMP >= 0 ? vname(V[vi]) : '混音'; $('#abRef').textContent = CMP >= 0 ? vname(V[CMP]) : 'REF';
  $('#cmp').textContent = CMP >= 0 ? '退出对比' : '对比上一版'; $('#cmp').classList.toggle('on', CMP >= 0); refSwUi();
};

/* 片段对齐：把短音频放到长音频的时间轴上。
   先比频谱包络（16 个频段、20ms 一帧，去掉慢变化后做归一化互相关）找出大致位置，再用波形互相关精修到约 0.1ms。 */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; const u = im[i]; im[i] = im[j]; im[j] = u; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) {
        const xr = re[i + k + h] * cr - im[i + k + h] * ci, xi = re[i + k + h] * ci + im[i + k + h] * cr;
        re[i + k + h] = re[i + k] - xr; im[i + k + h] = im[i + k] - xi; re[i + k] += xr; im[i + k] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      } }
  }
}
async function mono8k(buf) {
  const oc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.max(1, Math.ceil(buf.duration * 8000)), 8000);
  const src = oc.createBufferSource(); src.buffer = buf; src.connect(oc.destination); src.start();
  const r = await new Promise((ok, no) => { const p = oc.startRendering(); if (p && p.then) p.then(ok, no); else oc.oncomplete = e => ok(e.renderedBuffer); });
  return r.getChannelData(0);
}
function bandFeats(x) {
  const N = 512, H = 160, B = 16, nf = Math.max(0, Math.floor((x.length - N) / H)), F = new Float32Array(nf * B);
  const edges = [7]; for (let j = 1; j <= B; j++) edges.push(Math.max(edges[j - 1] + 1, Math.round(120 / 15.625 * Math.pow(3600 / 120, j / B))));
  const win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / (N - 1));
  const re = new Float32Array(N), im = new Float32Array(N);
  for (let f = 0; f < nf; f++) {
    for (let i = 0; i < N; i++) { re[i] = x[f * H + i] * win[i]; im[i] = 0; }
    fft(re, im);
    for (let b = 0; b < B; b++) { let e = 0; for (let k = edges[b]; k < edges[b + 1]; k++) e += re[k] * re[k] + im[k] * im[k]; F[f * B + b] = Math.log(e + 1e-7); }
  }
  // 减去前后各 25 帧（约 1 秒）的平均：去掉整体音量 / 音色差，只留节奏和起伏
  const R = 25, O = new Float32Array(F.length);
  for (let b = 0; b < B; b++) {
    const ps = new Float64Array(nf + 1); for (let f = 0; f < nf; f++) ps[f + 1] = ps[f] + F[f * B + b];
    for (let f = 0; f < nf; f++) { const lo = Math.max(0, f - R), hi = Math.min(nf, f + R + 1); O[f * B + b] = F[f * B + b] - (ps[hi] - ps[lo]) / (hi - lo); }
  }
  return { F: O, nf, B };
}
async function alignBufs(Lb, Sb, hint) {   // 返回 S 在 L 里的起点（秒）和匹配度（0–1）；hint：你知道大概起点时，只在它前后 1.5 秒里找
  const [lw, sw] = [await mono8k(Lb), await mono8k(Sb)];
  const L = bandFeats(lw), S = bandFeats(sw), B = L.B;
  if (S.nf < 25 || L.nf <= S.nf) return { t: 0, score: 0 };
  await new Promise(r => setTimeout(r));
  const step = Math.max(1, Math.ceil(S.nf / 600)), ts = []; for (let t = 0; t < S.nf; t += step) ts.push(t);
  let ns = 0; for (const t of ts) for (let b = 0; b < B; b++) ns += S.F[t * B + b] ** 2; ns = Math.sqrt(ns) || 1;
  const e = new Float64Array(L.nf); for (let f = 0; f < L.nf; f++) { let q = 0; for (let b = 0; b < B; b++) q += L.F[f * B + b] ** 2; e[f] = q; }
  let best = -1, bk = 0;
  const k0 = hint === undefined ? 0 : Math.max(0, Math.floor((hint - 1.5) / .02)), k1 = hint === undefined ? Infinity : Math.ceil((hint + 1.5) / .02);
  for (let k = k0; k + S.nf <= L.nf && k <= k1; k++) {
    let dot = 0, nl = 0;
    for (const t of ts) { const o = (k + t) * B, so = t * B; for (let b = 0; b < B; b++) dot += S.F[so + b] * L.F[o + b]; nl += e[k + t]; }
    const sc = dot / (ns * (Math.sqrt(nl) || 1)); if (sc > best) { best = sc; bk = k; }
  }
  let t = bk * 160 / 8000;
  // 波形精修：取 S 中间最多 8 秒，在粗位置前后 ±40ms 里找互相关最大的点
  const seg = Math.min(sw.length, 64000), s0 = Math.floor((sw.length - seg) / 2), c0 = Math.round(t * 8000);
  let wb = -1, wd = 0;
  if (c0 + s0 - 320 >= 0 && c0 + s0 + seg + 320 <= lw.length) {
    let nS = 0; for (let i = 0; i < seg; i++) nS += sw[s0 + i] ** 2; nS = Math.sqrt(nS) || 1;
    for (let d = -320; d <= 320; d++) {
      let dot = 0, nL = 0; const o = c0 + s0 + d;
      for (let i = 0; i < seg; i += 2) { const x = lw[o + i]; dot += sw[s0 + i] * x; nL += x * x; }
      const sc = dot / (nS * Math.sqrt(nL * 2) || 1); if (sc > wb) { wb = sc; wd = d; }
    }
    if (wb > .4) t = (c0 + wd) / 8000;
  }
  return { t: Math.max(0, t), score: Math.max(0, best), wave: wb };
}
const sliceBuf = (b, t0, t1) => {
  const sr = b.sampleRate, s0 = Math.max(0, Math.floor(t0 * sr)), s1 = Math.min(b.length, Math.ceil(t1 * sr)), o = new AudioBuffer({ length: Math.max(1, s1 - s0), numberOfChannels: b.numberOfChannels, sampleRate: sr });
  for (let c = 0; c < b.numberOfChannels; c++) o.copyToChannel(b.getChannelData(c).subarray(s0, s1), c);
  return o;
};
window.cuAlign = { alignBufs, plainOf, decodeBuf, mono8k, bandFeats, V: () => V };   // 调试：控制台里直接对两个版本跑对齐
const tsec = t => Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0');
let cmpPair = null, cmpNote = '';
function cmpTitle() { return '对比 · ' + vname(V[vi]) + ' ↔ ' + vname(V[CMP]) + (cmpLu ? cmpNote : (loudBefore ? '' : ' · 已对齐响度') + cmpNote) + (matchMedia('(hover:hover)').matches ? ' · 按 R 切换' : ''); }
async function useAlign(r, how) {   // 把找到（或你指定）的起点用起来：B 的位置 = A 的位置 + refD，响度只比重叠部分
  const { Lb, Sb, aLong } = cmpPair;
  refD = aLong ? -r.t : r.t; cmpLu = null;
  try { await libLufs(); const lL = await cuLufs(sliceBuf(Lb, r.t, r.t + Sb.duration)), lS = await cuLufs(Sb); if (Number.isFinite(lL) && Number.isFinite(lS)) cmpLu = aLong ? { a: lL, b: lS } : { a: lS, b: lL }; } catch (e) {}
  cmpNote = ' · ' + how + '：' + (aLong ? vname(V[CMP]) : vname(V[vi])) + ' 从 ' + tsec(r.t) + ' 起' + (how === '已对齐' && r.score < .4 ? ' · 把握不大' : '') + ' · 响度只比重叠部分';
}
async function alignCmp(i) {   // 两段长度差得多（一边是截出来的片段）才对齐
  refD = 0; cmpLu = null; cmpNote = ''; cmpPair = null; $('#cmpAt').hidden = true;
  const bufA = await decodeBuf(await plainOf(vi)); if (CMP !== i) return;
  const dA = bufA.duration, dB = refBuf.duration; if (Math.abs(dA - dB) <= 1.5) return;
  const aLong = dA > dB; cmpPair = { aLong, Lb: aLong ? bufA : refBuf, Sb: aLong ? refBuf : bufA, i };
  $('#refName').textContent = '对比 · 两段长度不同，正在找对应位置…';
  const r = await alignBufs(cmpPair.Lb, cmpPair.Sb); if (CMP !== i) return;
  $('#cmpAt').hidden = false; $('#cmpAtT').textContent = (aLong ? vname(V[i]) : vname(V[vi])) + ' 从整首的';
  if (r.score < .35) { cmpNote = ' · 没找到对应位置，按开头对齐（匹配度 ' + Math.round(r.score * 100) + '%）· 在右边填起点'; return; }
  await useAlign(r, '已对齐'); $('#cmpAtIn').value = tsec(r.t);
}
async function cmpAtGo() {   // 你知道片段是从整首的哪里截的：填起点，在它前后 1.5 秒里精修
  const v = $('#cmpAtIn').value.trim(), m = v.match(/^(\d+):(\d+(?:\.\d+)?)$/), T = m ? +m[1] * 60 + +m[2] : parseFloat(v);
  if (!cmpPair || !Number.isFinite(T) || T < 0) return;
  const i = cmpPair.i; $('#refName').textContent = '对比 · 正在对齐…';
  const r = await alignBufs(cmpPair.Lb, cmpPair.Sb, T); if (CMP !== i) return;
  await useAlign({ t: r.score > .2 ? r.t : T, score: 1 }, '手动对齐'); refStart(); applyGains(); $('#refName').textContent = cmpTitle();
}
$('#cmpAtGo').onclick = cmpAtGo; $('#cmpAtIn').addEventListener('keydown', e => { if (e.key === 'Enter') cmpAtGo(); });
async function startCmp(i, keep) {
  if (i < 0 || i >= V.length || i === vi || !KEY) return;
  const btn = $('#cmp'), keepAB = keep ? AB : null; CMP = i; refD = 0; cmpLu = null; btn.textContent = '加载中…'; graph();
  try {
    if (loudBefore === null) { loudBefore = LOUD; if (!LOUD) { LOUD = 'min'; } }
    await Promise.all([measure(vi), measure(i)]);
    const plain = await plainOf(i); if (CMP !== i) return;
    await setRef(plain, vname(V[i]), LU[i]); if (CMP !== i) return;
    await alignCmp(i); if (CMP !== i) return; refStart(); applyGains();
    $('#refName').textContent = cmpTitle();
    abLabels(); setAB(keepAB || 'ref'); markList();
  } catch (e) { stopCmp(); }
}
function stopCmp() {
  if (CMP < 0) return; CMP = -1; refStop(); refBuf = null; REF = null; refStats = null; AB = 'mix'; refD = 0; cmpLu = null; cmpPair = null; cmpNote = ''; $('#cmpAt').hidden = true;
  if (loudBefore !== null) { LOUD = loudBefore; loudBefore = null; }
  if (refN && actx) refN.gain.value = 0;
  $('#refName').hidden = true; refxUi(); if (!REFV) $('#ab').classList.remove('has'); $('#refPick').textContent = REFV ? '换 REF' : '＋ 加 REF'; abLabels(); applyGains(); markList(); if (mstOpen) showStats();
}
$('#cmp').onclick = () => {
  if (CMP >= 0) return stopCmp();
  const prev = vi > 0 ? vi - 1 : -1; if (prev < 0) { $('#refName').hidden = false; $('#refName').textContent = '这已经是最早的一版，没有更早的可以对比'; return; }
  if (REF) { REF = null; refBuf = null; refStop(); refxUi(); }   // 你发的 REF 占着位置：对比期间先让出，退出后再点 REF 能重新载入
  startCmp(prev);
};
// 当前版本切走后，B 如果正好变成当前版本，就换个邻近的版本当 B
function cmpFix() { if (CMP < 0) return; if (CMP === vi) { const alt = vi > 0 ? vi - 1 : vi + 1; alt < V.length ? startCmp(alt, true) : stopCmp(); } else abLabels(); }
$('#abMix').onclick = () => setAB('mix');
$('#abRef').onclick = () => refOn();
$('#refPick').onclick = () => { graph(); IS_OWNER ? rlpToggle(true) : $('#refFile').click(); };
/* ───────── 参考库面板（只在你的设备上）：右侧悬浮（手机是底部抽屉） ─────────
   浏览 / 搜索 / 按风格挑参考库里的歌，也能直接把新歌拖进来上传进库（用管理钥匙派生的密钥加密，只有你的设备解得开）。
   同时最多挂 3 首 REF（槽位按歌记在本机）：点槽位切换当前听哪首，再点一次 = 混音 / REF 来回切；Shift + 1 2 3 也能切（数字键本身是切版本）。
   每首都走 setRef，REF 对应点按「歌名 + 时长」分开存，互不影响。「发给客户」= 用这首歌的审听密码重新加密上传成客户 REF */
const RMAX = 3, rslKey = 'review:rsl:' + S.slug;
let RLIB = null, RLAT = 0, RLHAVE = new Set(), rlPre = null, rlibP = null, RSL = [], RSA = -1, rlpG = '', rlUpG = store.get('review:rlupg') || '', RLQ = [], rlBusy = false;
const rlibLoad = () => rlibP || (rlibP = new Promise((ok, no) => { if (window.cuRefLib) return ok(); const sc = document.createElement('script'); sc.src = '../reflib.js?v=20261109p'; sc.onload = ok; sc.onerror = () => { rlibP = null; no(new Error('reflib')); }; document.head.appendChild(sc); }));
const upLoad = () => window.cuEnc ? Promise.resolve() : new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = '../upload.js?v=20261227a'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
const rlName = x => (x.artist ? x.artist + ' - ' : '') + String(x.title).replace(/\s*\(\d+\.\d+-\d+\.\d+\)$/, '');
const rlKey = () => store.get('insights:key');
function rslSave() { store.set(rslKey, JSON.stringify(RSL.filter(x => x.lib).map(x => x.id))); }
function rlpBuild() {
  let el = $('#rlp'); if (el) return el;
  el = document.createElement('aside'); el.id = 'rlp'; el.className = 'rlp'; el.hidden = true; el.setAttribute('aria-label', '参考 REF');
  el.innerHTML = `<div class="rlp-h"><b>参考 REF</b><div class="rlp-ab"><button class="press" data-ab="mix">混音</button><button class="press" data-ab="ref">REF</button></div><button class="press rlp-x" id="rlpX" aria-label="收起">✕</button></div>
    <div class="rlp-s" id="rlpS"></div>
    <div class="rlp-b"><input id="rlpQ" type="search" placeholder="搜歌名 / 歌手 / 风格" autocomplete="off"><div class="rlp-c" id="rlpC"></div>
    <div class="rlp-l" id="rlpL"><div class="rlib-e">正在读取参考库…</div></div></div>
    <div class="rlp-qu" id="rlpQu"></div><div class="rlp-k" id="rlpK"></div>
    <div class="rlp-u"><select id="rlpUG" aria-label="上传的风格"></select><button class="press" id="rlpUp" title="可以多选，也可以直接拖进这个面板">＋ 上传进库</button><button class="press" id="rlpLoc" title="不进库，只在这次临时用">本机文件</button>
      <input type="file" id="rlpF" multiple accept="audio/*,.wav,.aif,.aiff,.m4a,.mp3,.json" hidden></div>`;
  document.body.appendChild(el);
  const bd = document.createElement('div'); bd.className = 'rlp-bd'; bd.onclick = () => rlpToggle(false); document.body.appendChild(bd);
  const tb = document.createElement('button'); tb.id = 'rlpTab'; tb.className = 'rlp-tab press'; tb.textContent = 'REF'; tb.title = '打开参考 REF'; tb.onclick = () => rlpToggle(true); document.body.appendChild(tb);
  $('#rlpX').onclick = () => rlpToggle(false);
  el.querySelector('.rlp-ab').onclick = e => { const b = e.target.closest('[data-ab]'); if (!b) return; if (b.dataset.ab === 'mix') setAB('mix'); else refOn(); };
  $('#rlpQ').oninput = rlpList;
  $('#rlpC').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; rlpG = b.dataset.g; rlpChips(); rlpList(); };
  $('#rlpL').onclick = e => {
    const row = e.target.closest('.rlp-i'); if (!row || !RLIB) return; const x = RLIB.find(y => y.id === row.dataset.id); if (!x) return;
    if (e.target.closest('.rlp-send')) return rlibSend(x);
    addSlot(x);
  };
  $('#rlpS').onclick = e => {
    const it = e.target.closest('[data-s]'); if (!it) return; const i = +it.dataset.s;
    if (e.target.closest('.rs-x')) return dropSlot(i);
    if (i <= -9) return useShared(-9 - i);
    useSlot(i);
  };
  const ug = $('#rlpUG');
  ug.onchange = () => { let g = ug.value; if (g === '__new') { g = (prompt('新风格的名字（例如：R&B、抒情、说唱）') || '').trim().slice(0, 30); if (!g) { ug.value = rlUpG; return; } } rlUpG = g; store.set('review:rlupg', g); rlpUG(); };
  $('#rlpUp').onclick = () => $('#rlpF').click();
  $('#rlpF').onchange = () => { rlpUpload($('#rlpF').files); $('#rlpF').value = ''; };
  $('#rlpLoc').onclick = () => $('#refFile').click();
  // 拖进面板 = 上传进参考库（不触发页面上「上传为新版本」）
  const stop = e => { if ([...((e.dataTransfer && e.dataTransfer.types) || [])].includes('Files')) { e.preventDefault(); e.stopPropagation(); document.body.classList.remove('dropping'); return true; } };
  el.addEventListener('dragenter', e => { if (stop(e)) el.classList.add('drop'); });
  el.addEventListener('dragover', stop);
  el.addEventListener('dragleave', e => { if (!el.contains(e.relatedTarget)) el.classList.remove('drop'); });
  el.addEventListener('drop', e => { if (stop(e)) { el.classList.remove('drop'); const en = window.cuRefLib ? cuRefLib.entriesOf(e.dataTransfer) : [...e.dataTransfer.items].map(i => i.webkitGetAsEntry ? i.webkitGetAsEntry() : null); rlpUpload(e.dataTransfer.files, en); } });
  rlpUG(); rlpSlots();
  return el;
}
function rlpToggle(on) {
  const el = rlpBuild(); el.hidden = !on; document.body.classList.toggle('rlp-on', on);
  if (!matchMedia('(max-width:899px)').matches) store.set('review:rlp', on ? '1' : '0');
  if (on) { rlpLoad(); rlpSlots(); }
}
async function rlpLoad(force) {
  if (RLIB && !force && Date.now() - RLAT < 30000) return rlpList();   // 超过 30 秒再打开就重新拉一遍（别的设备删 / 传过）
  try { await rlibLoad(); RLIB = await cuRefLib.list(API_BASE, rlKey()); RLAT = Date.now(); }
  catch (e) { const L = $('#rlpL'); if (L) L.innerHTML = '<div class="rlib-e">读不到参考库，检查网络再试</div>'; return; }
  // 这首歌上次挂的 REF：只恢复名字，点到才下载
  if (!RSL.length) { let ids = []; try { ids = JSON.parse(store.get(rslKey) || '[]'); } catch (e) {}
    RSL = ids.map(id => RLIB.find(x => x.id === id)).filter(Boolean).slice(0, RMAX).map(x => ({ id: x.id, lib: x, name: rlName(x), lufs: x.lufs, plain: null })); }
  else {   // 槽位里的歌：库里已删的拿掉（正在听的不动），名字跟着库里改
    RSL = RSL.filter((s, i) => !s.lib || RLIB.some(x => x.id === s.id) || (i === RSA && REF));
    RSL.forEach(s => { const x = s.lib && RLIB.find(y => y.id === s.id); if (x) { s.lib = x; s.name = rlName(x); } });
    if (RSA >= RSL.length) RSA = -1; rslSave();
  }
  await cuRefLib.prune(RLIB); RLHAVE = await cuRefLib.cached(); localNew(); localRestore();
  rlpUG(); rlpChips(); rlpList(); rlpSlots(); rlpKeep();
}
// 本机缓存：挂过的 REF 自动存；「全部存到本机」把整个参考库下载存好，之后挂 REF 不用等下载、断网也能用

/* ───────── 本机文件夹（方案 A）：电脑上直接读「参考曲目」文件夹里的 WAV，挂 REF 不走网络 ─────────
   Chrome：选一次就记住（文件夹的授权存在本机 IndexedDB，浏览器重开后点一下「允许」）；Safari：不支持记住，每次打开页面重新选一次。
   按 Spotify id、或「歌手 + 歌名」对上库里的歌；对不上的（还没进库的）可以一键上传进库 */
let LDIR = null, LMAP = null, LNEW = [], LNEED = false;
const lnorm = v => String(v || '').replace(/\s*\(\d+\.\d+-\d+\.\d+\)$/, '').toLowerCase().replace(/\s+/g, ' ').trim();
const lmk = (artist, title) => lnorm(artist) + '|' + lnorm(title);
function idb(op) { return new Promise((ok, no) => { const r = indexedDB.open('cu-reflib', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => { const tx = r.result.transaction('kv', op ? 'readwrite' : 'readonly'), st = tx.objectStore('kv'), q = op ? st.put(op, 'dir') : st.get('dir'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }; r.onerror = () => no(r.error); }); }
async function localIndex(files) {   // files: [File]（带 .json 的配对好）
  const pairs = await cuRefLib.pair(files), m = new Map();
  for (const { file, meta } of pairs) {
    const n = meta && meta.title ? { title: meta.title, artist: meta.artist || '' } : cuRefLib.nameOf(file.name);
    const it = { file, meta }; m.set(lmk(n.artist, n.title), it); if (meta && meta.spotify_id) m.set('sp:' + meta.spotify_id, it);
  }
  LMAP = m; localNew(); rlpKeep(); rlpList();
}
function localFor(x) { if (!LMAP || !x) return null; const it = (x.spid && LMAP.get('sp:' + x.spid)) || LMAP.get(lmk(x.artist, x.title)); return it ? it.file : null; }
function localNew() {   // 文件夹里有、库里还没有的
  if (!LMAP || !RLIB) { LNEW = []; return; }
  const seen = new Set(); LNEW = [];
  for (const it of LMAP.values()) { if (seen.has(it)) continue; seen.add(it);
    const n = it.meta && it.meta.title ? { title: it.meta.title, artist: it.meta.artist || '' } : cuRefLib.nameOf(it.file.name);
    if (!RLIB.some(x => (it.meta && it.meta.spotify_id && x.spid === it.meta.spotify_id) || lmk(x.artist, x.title) === lmk(n.artist, n.title))) LNEW.push(it); }
}
async function localRead(dir) {
  const files = [];
  for await (const h of dir.values()) if (h.kind === 'file' && /\.(wav|aif|aiff|m4a|mp3|json)$/i.test(h.name)) files.push(await h.getFile());
  await localIndex(files);
}
async function localPick() {
  try {
    await rlibLoad();
    if (window.showDirectoryPicker) {
      const d = await showDirectoryPicker({ id: 'cu-reflib', mode: 'read' }); LDIR = d; LNEED = false; idb(d).catch(() => {}); await localRead(d);
    } else {   // Safari：用 <input webkitdirectory>，这次打开页面有效
      const inp = document.createElement('input'); inp.type = 'file'; inp.webkitdirectory = true; inp.multiple = true;
      inp.onchange = () => localIndex([...inp.files]); inp.click();
    }
  } catch (e) { if (e && e.name !== 'AbortError') hud('没读到文件夹：' + (e.message || e.name)); }
}
async function localAllow() {   // 浏览器重开后要点一下才能再读
  if (!LDIR) return localPick();
  try { if ((await LDIR.requestPermission({ mode: 'read' })) === 'granted') { LNEED = false; await localRead(LDIR); } } catch (e) { localPick(); }
}
async function localRestore() {   // 打开面板时：Chrome 记住了文件夹且还有权限就直接读
  if (LMAP || !window.showDirectoryPicker || !window.indexedDB) return;
  try { const d = await idb(); if (!d) return; LDIR = d;
    if ((await d.queryPermission({ mode: 'read' })) === 'granted') await localRead(d); else { LNEED = true; rlpKeep(); } } catch (e) {}
}
function rlpKeep() {
  const K = $('#rlpK'); if (!K || !RLIB) return;
  const loc = RLIB.filter(x => localFor(x)).length, n = RLIB.filter(x => localFor(x) || RLHAVE.has(x.file)).length, all = RLIB.length;
  const folder = LMAP ? `<span>本机文件夹对上 ${loc} 首</span>${LNEW.length ? `<button class="press" id="rlpNew" title="文件夹里有、库里还没有的，传进库（手机上也能用）">${LNEW.length} 首没进库 · 上传</button>` : ''}<button class="press" id="rlpDir">换文件夹</button>`
    : LNEED ? `<button class="press on" id="rlpAllow">允许读取本机文件夹</button>`
    : `<button class="press" id="rlpDir" title="选「参考曲目」文件夹：挂 REF 直接读硬盘上的 WAV，不用下载">连上本机文件夹</button>`;
  K.innerHTML = rlPre ? `<span>正在存到本机 ${rlPre.i} / ${rlPre.n}…</span>`
    : `<div class="rlp-k1">${folder}</div><div class="rlp-k1"><span>可直接用 ${n} / ${all}</span>${n < all ? '<button class="press" id="rlpPre">其余下载存到本机</button>' : ''}</div>`;
  const b = $('#rlpPre'); if (b) b.onclick = rlpPrefetch;
  const d = $('#rlpDir'); if (d) d.onclick = localPick;
  const al = $('#rlpAllow'); if (al) al.onclick = localAllow;
  const nw = $('#rlpNew'); if (nw) nw.onclick = () => { rlpUploadPairs(LNEW.map(it => ({ file: it.file, meta: it.meta }))); LNEW = []; rlpKeep(); };
}
async function rlpPrefetch() {
  if (rlPre || !RLIB) return; rlPre = { i: 0, n: 0 }; rlpKeep();
  try { await cuRefLib.prefetch(API_BASE, rlKey(), RLIB.filter(x => !localFor(x)), (i, n, x) => { rlPre = { i, n }; if (x) RLHAVE.add(x.file); rlpKeep(); }); hud('参考库已全部存到本机'); }
  catch (e) { hud('没存完：' + (e.message || '检查网络'), 4000); }
  rlPre = null; RLHAVE = await cuRefLib.cached(); rlpKeep(); rlpList();
}
const rlGenres = () => { const m = new Map(); (RLIB || []).forEach(x => { if (x.genre) m.set(x.genre, (m.get(x.genre) || 0) + 1); }); return [...m].sort((a, b) => a[0].localeCompare(b[0], 'zh')); };
function rlpUG() {
  const ug = $('#rlpUG'); if (!ug) return; const G = rlGenres().map(g => g[0]); if (rlUpG && !G.includes(rlUpG)) G.push(rlUpG);
  ug.innerHTML = `<option value="">上传到：未分类</option>` + G.map(g => `<option value="${esc(g)}"${g === rlUpG ? ' selected' : ''}>上传到：${esc(g)}</option>`).join('') + '<option value="__new">＋ 新建风格…</option>';
}
function rlpChips() {
  const C = $('#rlpC'); if (!C || !RLIB) return; const G = rlGenres(); if (rlpG && !G.some(g => g[0] === rlpG)) rlpG = '';
  C.innerHTML = G.length ? `<button class="press${rlpG ? '' : ' on'}" data-g="">全部</button>` + G.map(([g, n]) => `<button class="press${rlpG === g ? ' on' : ''}" data-g="${esc(g)}">${esc(g)} <i>${n}</i></button>`).join('') : '';
}
function rlpList() {
  const L = $('#rlpL'); if (!L || !RLIB) return;
  const q = $('#rlpQ').value.trim().toLowerCase();
  const rows = RLIB.filter(x => (!rlpG || x.genre === rlpG) && (!q || (x.title + ' ' + x.artist + ' ' + x.genre).toLowerCase().includes(q)));
  if (!rows.length) { L.innerHTML = `<div class="rlib-e">${RLIB.length ? '没有符合的歌' : '参考库还是空的：把内录的歌拖进这个面板'}</div>`; return; }
  const G = new Map(); rows.forEach(x => { const g = x.genre || '未分类'; (G.get(g) || G.set(g, []).get(g)).push(x); });
  const keys = [...G.keys()].sort((a, b) => (a === '未分类') - (b === '未分类') || a.localeCompare(b, 'zh'));
  L.innerHTML = keys.map(g => `<div class="rlib-g">${esc(g)}<span>${G.get(g).length}</span></div>` + G.get(g).map(x => { const k = RSL.findIndex(s => s.id === x.id);
    return `<div class="rlp-i${k >= 0 ? ' in' : ''}" data-id="${x.id}"><button class="rlp-go"><b>${esc(x.title)}${k >= 0 ? `<em>${k + 1}</em>` : ''}</b><span>${esc(x.artist ? x.artist + ' · ' : '')}${fmt(x.duration)}${Number.isFinite(x.lufs) ? ' · ' + x.lufs + ' LUFS' : ''}${localFor(x) ? ' · 硬盘' : RLHAVE.has(x.file) ? ' · 本机' : ''}</span></button>
      ${window.SONG_LIVE ? '<button class="rlp-send press" title="用这首歌的审听密码加密，上传成客户能看到的 REF">发给客户</button>' : ''}</div>`; }).join('')).join('');
}
function rlpSlots() {
  const S0 = $('#rlpS'); if (!S0) return;
  const act = i => REF && !RX_SHARED && CMP < 0 && RSA === i;
  S0.innerHTML = RSL.map((s, i) => `<div class="rs-i${act(i) ? ' on' : ''}${act(i) && AB === 'ref' ? ' live' : ''}" data-s="${i}"><button class="rs-go press"><em>${i + 1}</em><b>${esc(s.name)}</b></button><button class="rs-x press" aria-label="移除">×</button></div>`).join('')
    + REFVS.map((v, k) => { const on = REF && RX_SHARED && REFV === v; return `<div class="rs-i${on ? ' on' : ''}${on && AB === 'ref' ? ' live' : ''}" data-s="${-9 - k}"><button class="rs-go press"><em>客${REFVS.length > 1 ? k + 1 : ''}</em><b>${esc(refTitle(v))}</b></button></div>`; }).join('')
    + (RSL.length < RMAX ? `<div class="rs-e">${RSL.length ? '还能再挂 ' + (RMAX - RSL.length) + ' 首' : '从下面点一首挂上来，最多 3 首'}</div>` : '');
  const el = $('#rlp'); if (el) el.querySelectorAll('.rlp-ab [data-ab]').forEach(b => b.classList.toggle('on', b.dataset.ab === (REF && AB === 'ref' ? 'ref' : 'mix')));
  const t = $('#rlpTab'); if (t) t.textContent = REF && AB === 'ref' ? 'REF ●' : 'REF';
}
async function useSlot(i) {
  const s = RSL[i]; if (!s) return;
  if (CMP >= 0) stopCmp();
  if (RSA === i && REF && !RX_SHARED) { setAB(AB === 'ref' ? 'mix' : 'ref'); return; }
  RSA = i; graph(); $('#refName').hidden = false; $('#refName').textContent = '读取 REF…'; rlpSlots();
  try {
    const lf = !s.plain && localFor(s.lib);   // 本机文件夹里有这首：直接读硬盘上的 WAV，不下载（也不常驻内存）
    let buf;
    if (lf) buf = await lf.arrayBuffer();
    else { if (!s.plain) { await rlibLoad(); s.plain = await cuRefLib.open(API_BASE, rlKey(), s.lib); if (!RLHAVE.has(s.lib.file)) { RLHAVE.add(s.lib.file); rlpKeep(); rlpList(); } } buf = s.plain.slice(0); }
    if (RSA !== i) return;
    RX_SHARED = false; await setRef(buf, s.name, s.lufs);
    if (REF && RSA === i) { if (!Number.isFinite(s.lufs)) s.lufs = REF.lufs; setAB('ref'); }
  } catch (e) { $('#refName').textContent = 'REF 载入失败：' + (e.message || '检查网络'); }
  rlpSlots();
}
async function addSlot(x, plain) {
  const k = RSL.findIndex(s => s.id === x.id); if (k >= 0) return useSlot(k);
  const s = { id: x.id, lib: x.file ? x : null, name: x.file ? rlName(x) : x.name, lufs: x.lufs, plain: plain || null };
  let i = RSL.length;
  if (i >= RMAX) { i = RSA >= 0 && RSA < RMAX ? RSA : RMAX - 1; hud('最多挂 3 首：替换了「' + RSL[i].name + '」'); RSL[i] = s; RSA = -1; }
  else RSL.push(s);
  rslSave(); rlpList(); await useSlot(i);
}
function clearRef() {
  refStop(); REF = null; refBuf = null; refStats = null; AB = 'mix'; refD = 0; if (refN && actx) refN.gain.value = 0;
  $('#refName').hidden = true; refxUi(); if (!REFV) $('#ab').classList.remove('has'); $('#refPick').textContent = REFV ? '换 REF' : '＋ 加 REF'; abLabels(); applyGains(); if (mstOpen) showStats();
}
function dropSlot(i) {
  const was = RSA === i && REF && !RX_SHARED; RSL.splice(i, 1);
  if (RSA === i) RSA = -1; else if (RSA > i) RSA--;
  if (was) clearRef();
  rslSave(); rlpSlots(); rlpList();
}
function useShared(k) {
  const nv = REFVS[k] || REFV; if (!nv) return; if (CMP >= 0) stopCmp();
  if (REF && RX_SHARED && nv === REFV) { setAB(AB === 'ref' ? 'mix' : 'ref'); return; }
  REFV = nv; REF = null; refBuf = null; refStop(); RSA = -1; refSwUi(); loadShared().then(() => { rlpSlots(); refSwUi(); });
}
// 发给客户的 REF 选哪个位置：还有空位就加新的；满 3 首 / 删除时问第几首
function refSlotPick(act, name) {
  const free = ['REF', 'REF2', 'REF3'].find(n => !REFVS.some(v => v.ver === n));
  if (act === 'add' && free) return confirm('把「' + name + '」作为《' + S.title + '》的第 ' + (REFVS.length + 1) + ' 首 REF 发给客户？\n会用这首歌的审听密码加密上传，客户能听到。') ? free : null;
  if (REFVS.length === 1 && act === 'del') return confirm('删除发给客户的 REF「' + refTitle(REFVS[0]) + '」？') ? REFVS[0].ver : null;
  const s = prompt((act === 'del' ? '删除' : '已经 3 首了，替换') + '第几首？\n' + REFVS.map((v, i) => (i + 1) + '. ' + refTitle(v)).join('\n'), '');
  const v = REFVS[(+s || 0) - 1]; return v ? v.ver : null;
}
// 客户页：发了不止一首 REF 时，在 REF 名字下面列出来切换
function refSwUi() {
  const el = $('#refSw'); if (!el) return;
  if (REFVS.length < 2) { el.hidden = true; return; }
  el.hidden = false;
  let sh = false; try { sh = !!(REF && RX_SHARED); } catch (e) {}   // 初始化早于 RX_SHARED 声明时
  el.innerHTML = REFVS.map((v, k) => `<button class="press${sh && REFV === v ? ' on' : ''}" data-k="${k}"><em>${k + 1}</em>${esc(refTitle(v))}</button>`).join('');
}
$('#refSw').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { graph(); useShared(+b.dataset.k); } };
// REF 按钮 / R 键：没载入时，优先打开上次用的槽位，其次第一个槽位，再其次你发给客户的 REF
function refOn() { if (REF) return setAB('ref'); if (RSL.length) return useSlot(Math.max(0, Math.min(RSA, RSL.length - 1))); if (REFV) return useShared(); if (IS_OWNER) rlpToggle(true); }
async function rlpUpload(files, entries) {
  try { await rlibLoad(); } catch (e) { return hud('参考库加载失败，刷新再试'); }
  // 拖进来的文件夹先展开；音频和同名 .json（录音工具写的歌名 / 歌手 / 风格）配对
  if (entries && entries.some(en => en && en.isDirectory)) files = await cuRefLib.walk(entries);
  rlpUploadPairs(await cuRefLib.pair(files));
}
async function rlpUploadPairs(items) {
  if (!items.length) return;
  items.forEach(({ file: f, meta }) => RLQ.push({ f, meta, name: meta && meta.title ? (meta.artist ? meta.artist + ' - ' : '') + meta.title + (meta.genre ? ' · ' + meta.genre : '') : f.name, st: '排队', p: 0, genre: rlUpG }));
  const qd = () => { const el = $('#rlpQu'); if (el) el.innerHTML = RLQ.map(q => `<div><span>${esc(q.name)}</span><span class="${q.err ? 'bad' : q.done ? 'ok' : ''}">${esc(q.err || (q.skip ? '已在库里，跳过' : q.done ? '已进库' : q.st + (q.p ? ' ' + Math.round(q.p * 100) + '%' : '')))}</span></div>`).join(''); };
  qd(); if (rlBusy) return; rlBusy = true;
  try { await Promise.all([rlibLoad(), upLoad()]); } catch (e) { RLQ.forEach(q => { if (!q.done) { q.err = '加载失败，刷新再试'; q.f = null; } }); rlBusy = false; return qd(); }
  if (!RLIB) await rlpLoad();
  for (let q; (q = RLQ.find(x => !x.done && !x.err && x.f));) {
    try {
      const item = await cuRefLib.upload({ api: API_BASE, key: rlKey(), file: q.f, meta: q.meta, genre: q.genre, lib: RLIB, step: t => { q.st = t.replace(/…$/, ''); qd(); }, bar: p => { q.p = p; qd(); } });
      q.done = true; q.f = null; RLIB = (RLIB || []).concat(item); RLHAVE.add(item.file); localNew(); rlpKeep(); rlpUG(); rlpChips(); rlpList(); qd();
    } catch (e) { if (e.dup) { q.done = true; q.skip = true; } else q.err = e.message || '失败'; q.f = null; qd(); }
  }
  rlBusy = false; setTimeout(() => { RLQ = RLQ.filter(x => !x.done); qd(); }, 6000);
}
async function rlibSend(x) {
  const live = window.SONG_LIVE, key = rlKey(); if (!live || !key) return;
  const name = rlName(x);
  const ver = refSlotPick('add', name); if (!ver) return;
  hud('准备上传 REF…', 60000);
  try {
    await Promise.all([rlibLoad(), upLoad()]);
    const plain = await cuRefLib.open(API_BASE, key, x);
    const file = new File([plain], name.replace(/[\\/:*?"<>|]/g, ' ') + (x.mime === 'audio/mpeg' ? '.mp3' : '.m4a'), { type: x.mime || 'audio/mp4' });
    await cuUpload({ api: live.api, key, file, slug: S.slug, ver, step: t => hud(t, 60000), bar: () => {} });
    hud('REF 已发给客户'); setTimeout(() => softReload(), 400);
  } catch (e) { hud('没传成功：' + (e.message || '检查网络'), 5000); }
}
$('#refFile').onchange = async () => { const f = $('#refFile').files[0]; if (!f) return; $('#refFile').value = '';
  if (IS_OWNER) return addSlot({ id: 'f:' + f.name + ':' + f.size, name: f.name.replace(/\.[^.]+$/, ''), lufs: undefined }, await f.arrayBuffer());   // 本机文件：临时挂一个槽位，不记住
  $('#refName').hidden = false; $('#refName').textContent = '读取 REF…';
  RX_SHARED = false; await setRef(await f.arrayBuffer(), f.name.replace(/\.[^.]+$/, '')); setAB('ref'); };
async function loadShared() {   // 你发给客户的 REF：和版本一样加密存储
  if (!REFV || REF) return;
  graph(); $('#refName').hidden = false; $('#refName').textContent = '读取 REF…';
  try { const r = await fetch(REFV.audio); const plain = await open(KEY, new Uint8Array(await r.arrayBuffer()));
    RX_SHARED = true; await setRef(plain, REFV.file || 'REF', REFV.lufs); setAB('ref'); } catch (e) { $('#refName').textContent = 'REF 载入失败，刷新再试'; }
}
if (REFV) { $('#ab').classList.add('has'); $('#refPick').textContent = '换 REF'; refSwUi(); }
if (IS_OWNER) setTimeout(() => { if (store.get('review:rlp') === '1' && !matchMedia('(max-width:899px)').matches) rlpToggle(true); else { rlpBuild(); rlpLoad(); } }, 600);
document.addEventListener('keydown', e => {
  if (/TEXTAREA|INPUT|SELECT/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;   // Shift+1/2/3 切 REF 槽位
  if (e.code === 'KeyR' && (REF || REFV || RSL.length)) { e.preventDefault(); AB === 'ref' && REF ? setAB('mix') : refOn(); }
  else if (IS_OWNER && e.shiftKey && /^Digit[123]$/.test(e.code) && RSL[+e.code.slice(5) - 1]) { e.preventDefault(); useSlot(+e.code.slice(5) - 1); }
});
/* ───────── REF 对应点：REF 和混音结构不一样（副歌在不同位置），就告诉它「混音这里 ↔ REF 那里」 ─────────
   点 REF 波形 = 从那里开始对比（跟着混音的位置一起走）；「记住这个对应」把这一对存下来（有段落就按段落开头存）。
   存了以后：混音播到哪一段，REF 自动跳到对应的地方，段内按同样的相对位置走；循环一段时 REF 也跟着循环那一段。
   你发给客户的 REF：你在自己设备上存的对应点所有人都能用；客户自己存的只在他那台设备上。本地选的 REF 只存在本机 */
let RX_SHARED = false, RA = [], raMan = null, raZone = -2, rxPk = null;
// 对应点存服务器的只有第 1 首客户 REF（REF）；REF2 / REF3 先存本机
const rxSrv = () => RX_SHARED && REFV && REFV.ver === 'REF';
const rxKey = () => 'review:ra:' + S.slug + ':' + (RX_SHARED ? 'shared' + (REFV && REFV.ver !== 'REF' ? REFV.ver : '') : (REF ? REF.name : '') + '|' + (refBuf ? Math.round(refBuf.duration) : 0));
const rxOn = () => !!(REF && refBuf && CMP < 0);
function raLoad() {
  let mine = null; try { mine = JSON.parse(store.get(rxKey()) || 'null'); } catch (e) {}
  const srv = rxSrv() && Array.isArray(S.refcues) ? S.refcues : [];
  RA = (Array.isArray(mine) ? mine : srv).filter(x => Number.isFinite(+x.p) && Number.isFinite(+x.t)).map(x => ({ p: +x.p, t: +x.t, n: String(x.n || '') })).sort((x, y) => x.p - y.p);
}
async function raSave() {
  RA.sort((x, y) => x.p - y.p);
  const key = store.get('insights:key'), live = window.SONG_LIVE;
  if (rxSrv() && IS_OWNER && key && live) {   // 你的设备：存到服务器，客户打开就是你对好的
    try { const r = await fetch(live.api + '/radm/meta', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, refcues: RA }) });
      if (!(await r.json()).ok) throw 0; S.refcues = RA.slice(); store.del(rxKey()); return; } catch (e) {}
  }
  store.set(rxKey(), JSON.stringify(RA));
}
const raAt = t => { let k = -1; RA.forEach((x, i) => { if (x.p <= t + .05) k = i; }); return k; };
// 现在 REF 该比混音快 / 慢多少秒
function rxD() {
  const z = raAt(a.currentTime);
  if (z !== raZone) { raZone = z; raMan = null; raList(); }   // 进了另一段：手动点的位置作废，按存好的对应走
  if (raMan !== null) return raMan;
  return z >= 0 ? RA[z].t - RA[z].p : 0;
}
setInterval(() => {
  if (!rxOn()) return;
  const d = rxD(); if (Math.abs(d - refD) > .02) { refD = d; if (!a.paused) refStart(); }
}, 120);
function refxUi() {
  const on = rxOn(); $('#refx').hidden = !on;
  if (on) { raList(); rxDraw(); }
}
function refxInit() {
  if (!rxOn()) return refxUi();
  raMan = null; raZone = -2; raLoad();
  // REF 波形：单声道 300 格峰值
  const ch = [...Array(refBuf.numberOfChannels)].map((_, i) => refBuf.getChannelData(i)), N = 300, L = refBuf.length; rxPk = [];
  for (let i = 0; i < N; i++) { let m = 0; const s0 = Math.floor(i * L / N), s1 = Math.floor((i + 1) * L / N); for (const c of ch) for (let j = s0; j < s1; j += 16) { const v = Math.abs(c[j]); if (v > m) m = v; } rxPk.push(m); }
  const mx = Math.max(...rxPk) || 1; rxPk = rxPk.map(v => v / mx);
  refD = rxD(); refxUi(); if (!a.paused) refStart();
}
const rxPos = () => Math.max(0, Math.min(refBuf ? refBuf.duration : 0, a.currentTime + refD));
function rxDraw() {
  const cv = $('#refWave'); if (!cv || !rxOn() || !rxPk) return;
  const dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const D = refBuf.duration, pos = rxPos(), px = pos / D * w, bw = w / rxPk.length;
  rxPk.forEach((v, i) => { const x = i * bw, bh = Math.max(1.5, v * (h - 6)); c.fillStyle = x < px ? 'rgba(236,234,230,.75)' : 'rgba(236,234,230,.25)'; c.fillRect(x, (h - bh) / 2, Math.max(1, bw - 1), bh); });
  RA.forEach((x, i) => { const xx = x.t / D * w; c.fillStyle = i === raZone ? '#e9c46a' : 'rgba(233,196,106,.55)'; c.fillRect(xx - .75, 0, 1.5, h); });
  c.fillStyle = '#fff'; c.fillRect(px - 1, 0, 2, h);
  const t = fmt(pos); if ($('#refPos')._t !== t) { $('#refPos')._t = t; $('#refPos').textContent = 'REF ' + t + (raMan !== null ? ' · 手动' : raZone >= 0 ? ' · 跟着「' + RA[raZone].n + '」' : ''); }
}
(function rxLoop() { if (!$('#refx').hidden) rxDraw(); requestAnimationFrame(rxLoop); })();
function raList() {
  const el = $('#raList'); if (!el) return;
  el.innerHTML = RA.map((x, i) => `<span class="rac${i === raZone ? ' on' : ''}" data-i="${i}"><b>${esc(x.n)}</b> ${fmt(x.p)} ↔ REF ${fmt(x.t)}<button class="rax" aria-label="删除这个对应">×</button></span>`).join('');
  $('#refHint').hidden = RA.length > 0;
}
// 点 REF 波形：REF 从那里开始，跟着混音一起走；没在播就开始播
$('#refWave').addEventListener('click', e => {
  if (!rxOn()) return; const r = e.currentTarget.getBoundingClientRect(), T = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * refBuf.duration;
  raZone = raAt(a.currentTime); raMan = T - a.currentTime; refD = raMan; setAB('ref');
  if (a.paused && !$('#play').disabled) a.play(); else refStart();
});
$('#raAdd').onclick = () => {
  if (!rxOn()) return;
  const k = PARTS.length ? partAt(a.currentTime) : -1, p = k >= 0 ? PARTS[k].t : Math.round(a.currentTime * 10) / 10;
  const t = Math.max(0, Math.round((p + refD) * 100) / 100), n = k >= 0 ? PARTS[k].n : fmt(p);
  RA = RA.filter(x => Math.abs(x.p - p) > .3).concat({ p, t, n }); raMan = null; raZone = -2; raSave(); rxD(); raList();
  $('#raAdd').textContent = '已记住'; setTimeout(() => { $('#raAdd').textContent = '记住这个对应'; }, 1200);
};
$('#raList').addEventListener('click', e => {
  const c = e.target.closest('.rac'); if (!c) return; const i = +c.dataset.i, x = RA[i]; if (!x) return;
  if (e.target.closest('.rax')) { RA.splice(i, 1); raZone = -2; raMan = null; raSave(); raList(); return; }
  seek(x.p); raMan = null; raZone = -2; setAB('ref'); if (a.paused && !$('#play').disabled) a.play();
});
$('#loud').onclick = () => { loudBefore = null; LOUD = LMODES[(LMODES.indexOf(LOUD) + 1) % LMODES.length]; if (IOS && !actx) { applyGains(); rebake(); return; } if (LOUD) { graph(); if (LOUD === 'min') measureAll(); } applyGains(); };
// 记住了开着：第一次点播放时（有用户手势）接上
$('#play').addEventListener('click', () => { if ((REF || (LOUD && !IOS)) && graph()) { if (LOUD === 'min') measureAll(); applyGains(); } }, true);
a.addEventListener('play', wake);
a.addEventListener('play', () => { if (LOUD && !IOS && !actx && graph()) { if (LOUD === 'min') measureAll(); applyGains(); } });   // 空格键、连播这类没点播放按钮的开始播放
// 项目设置（只有你的设备）：面板在 settings.js，点开才加载
if ($('#setBtn')) $('#setBtn').onclick = async () => {
  try { if (!window.cuSettings) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../settings.js?v=1222a'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); } catch (e) { alert('没加载出来，检查网络再点一次'); return; }
  cuSettings({ api: API_BASE, key: store.get('insights:key'), slug: S.project.slug,
    cover: c => { if (S.cover && !S.cover.startsWith('/cv/' + S.project.slug + '/')) return; S.cover = c; document.querySelectorAll('#app .head .art, #mini .mcv').forEach(x => { x.style.backgroundImage = "url('" + API_BASE + c + "')"; }); },   // 这首歌有自己的封面就不动
    artist: (v, old) => { const h = document.querySelector('#app .head .hart'); if (h && (S.artist || '') === old) { S.artist = v; h.textContent = v; } } });
};
// 项目设置里改了响度：马上按新的来，之前临时点的作废
CL.onset((sl, v) => { if (!S.project || S.project.slug !== sl) return; S.project.loud = v; const p = CL.parse(v); LT = p.t;
  if (loudBefore !== null) { loudBefore = p.m; LOUD = p.m || 'min'; } else LOUD = p.m;
  if (IOS && !actx) { applyGains(); rebake(); return; }
  if (LOUD && !actx && !a.paused) graph(); if (LOUD === 'min') measureAll(); applyGains(); });
applyGains();
/* ───────── 母带数据：响度、真峰值、动态、立体声，和 REF 并排对比 ───────── */
const MSTAT = {}, skey = i => 'review:stats:' + String(V[i].audio).split('/').pop();
let refStats = null, mstOpen = false;
async function statsOf(i) {
  if (MSTAT[i]) return MSTAT[i];
  try { const c = JSON.parse(store.get(skey(i)) || 'null'); if (c && Number.isFinite(c.i)) return (MSTAT[i] = c); } catch (e) {}
  await libLufs();
  const s = await cuStats(await decodeBuf(await plainOf(i)));
  MSTAT[i] = s; store.set(skey(i), JSON.stringify(s));
  if (LU[i] === undefined && Number.isFinite(s.i)) LU[i] = s.i;
  return s;
}
const MROW = [   // [名称, 字段, 单位, 需要留意的条件]
  ['短时最大', 'stMax', 'LUFS'], ['瞬时最大', 'mMax', 'LUFS'], ['采样峰值', 'sp', 'dBFS', v => v > -0.1], ['PLR', 'plr', 'dB'],
  ['RMS', 'rms', 'dBFS'], ['峰均比', 'crest', 'dB'], ['立体声相关', 'corr', '', v => v < .2], ['侧 / 中', 'sm', 'dB'], ['削波采样', 'clip', '', v => v > 0]];
const MPLAT = [['Spotify', -14], ['YouTube', -14], ['Apple Music', -16], ['TIDAL', -14]];
const fx = (v, d = 1) => v === null || v === undefined || !Number.isFinite(v) ? '—' : (Math.round(v * 10 ** d) / 10 ** d).toFixed(d);
function spark(list) {   // 短时响度曲线：当前版本实线，REF 虚线
  const all = list.flatMap(x => x.s.short), lo = Math.max(-40, Math.min(...all) - 1), hi = Math.max(...all) + 1, n = Math.max(...list.map(x => x.s.short.length), 2);
  return `<svg class="mspk" viewBox="0 0 300 56" preserveAspectRatio="none">${list.map(x => `<polyline class="${x.cls}" points="${x.s.short.map((v, k) =>
    (k / (n - 1) * 300).toFixed(1) + ',' + (54 - (Math.max(lo, v) - lo) / (hi - lo) * 52).toFixed(1)).join(' ')}"/>`).join('')}</svg>`;
}
async function showStats() {
  const el = $('#mst'); if (!mstOpen) return;
  const i = vi, tok = el.dataset.tok = String(Math.random());
  if (!MSTAT[i]) el.innerHTML = `<div class="mwait">${esc(vname(V[i]))} 测量中…</div>`;
  let s, r = null;
  try { s = await statsOf(i); } catch (e) { if (el.dataset.tok === tok) el.innerHTML = '<div class="mwait">测量失败，刷新再试</div>'; return; }
  if (REF && refBuf) { try { if (!refStats) { await libLufs(); refStats = await cuStats(refBuf); } r = refStats; } catch (e) {} }
  if (el.dataset.tok !== tok || !mstOpen) return;
  const col = (o, k) => o ? fx(o[k], k === 'corr' ? 2 : k === 'clip' ? 0 : 1) : '';
  const big = (lab, k, u, warn) => `<div class="mb${warn && warn(s[k]) ? ' warn' : ''}"><span>${lab}</span><b>${col(s, k)}</b><i>${u}</i>${r ? `<em>REF ${col(r, k)}</em>` : ''}</div>`;
  el.innerHTML = `<div class="mhd"><span>${esc(vname(V[i]))}</span>${r ? '<span class="mref">' + (CMP >= 0 ? esc(vname(V[CMP])) : 'REF') + '</span>' : ''}</div>
    <div class="mbig">${big('整体响度', 'i', 'LUFS')}${big('真峰值', 'tp', 'dBTP', v => v > -1)}${big('动态 LRA', 'lra', 'LU')}</div>
    ${spark([{ s, cls: 'a' }].concat(r ? [{ s: r, cls: 'b' }] : []))}
    <div class="mtab">${MROW.map(([lab, k, u, warn]) => `<div class="${warn && warn(s[k]) ? 'warn' : ''}"><span>${lab}</span><b>${col(s, k)}<i>${u}</i></b>${r ? `<b class="r">${col(r, k)}</b>` : ''}</div>`).join('')}</div>
    <div class="msub">平台播放时的音量调整</div>
    <div class="mtab">${MPLAT.map(([n, t]) => `<div><span>${n} <i>${t}</i></span><b>${s.i > t ? '−' + fx(s.i - t) : '+' + fx(t - s.i)}<i>dB</i></b>${r ? `<b class="r">${r.i > t ? '−' + fx(r.i - t) : '+' + fx(t - r.i)}</b>` : ''}</div>`).join('')}</div>
    <div class="mft">按审听文件测${fmtTag(i) ? ' · ' + fmtTag(i) : ''}</div>`;
}
// 编辑版本说明：第一次看到编辑版本时默认展开，点「不再提示」后这台设备不再自动弹；点「编辑」标签可以再看
const vtipUi = force => { const t = $('#vtip'); if (!t) return; t.hidden = !(stageOf(cur) === 'edit' && (force || !store.get('cu-tip-edit'))); };
$('#vtipX').onclick = () => { store.set('cu-tip-edit', '1'); $('#vtip').hidden = true; };
document.querySelectorAll('#seg .vgl').forEach(l => { if (l.textContent === STAGE.edit) { l.classList.add('q'); l.title = '什么是编辑版本'; l.onclick = () => { const t = $('#vtip'); if (!t.hidden) t.hidden = true; else { t.hidden = false; } }; } });
addEventListener('cu-ver', () => vtipUi()); vtipUi();
// 这一版听什么：编辑版把音准、节奏、对齐、杂音一次提完；混音版只听声音（编辑问题拖进混音会一轮轮来回）
const VFOCUS = { edit: ['编辑版', '请重点听音准、节奏、和声对齐、杂音与断点，尽量在这一版一次提完。'] };   // 只在编辑版提示
function vfocusUi() { const el = $('#vfocus'); if (!el) return; if (S.slug === 'yqkfkwa6') { el.hidden = true; return; }   /* Over the Hills 正在收尾，这首不提示 */ const f = VFOCUS[stageOf(cur)]; el.hidden = !f; if (f) el.innerHTML = '<b>' + f[0] + '</b>' + f[1]; }
addEventListener('cu-ver', vfocusUi); vfocusUi();
// A/B 方案：当前版本是并列备选时，下面一行「定方案 B」；点了记成一条不带时间点的评论「定这版：混音 12B」，评论区和 CU Notes 里都看得到
function vabUi() { const el = $('#vabp'); if (!el) return;
  const m = /^(.*\d)([A-Z])$/.exec(vlab(cur)), st = stageOf(cur);
  const sib = m ? V.filter(x => stageOf(x) === st && /^(.*\d)([A-Z])$/.test(vlab(x)) && vlab(x).slice(0, -1) === m[1]) : [];
  if (IS_OWNER || sib.length < 2) { el.hidden = true; return; }
  const pk = 'review:pick:' + S.slug + ':' + st + m[1], picked = store.get(pk), pv = V.find(x => x.ver === picked);
  el.hidden = false;
  el.innerHTML = picked === cur.ver ? `<span class="ok">✓ 已定方案 ${m[2]}</span>`
    : `<span>${sib.length} 个方案二选一${pv ? '，已定方案 ' + esc(vlab(pv).slice(-1)) : ''}</span><button class="press" id="vabGo">定方案 ${m[2]}</button>`;
  const go = $('#vabGo'); if (go) go.onclick = () => {
    notes.push({ t: 0, nt: 1, m: '定这版：' + vname(cur), id: Date.now() }); notes.sort((x, y) => x.t - y.t);
    render(); save(); updateCta(); clearTimeout(syncT); track(vi, true);
    store.set(pk, cur.ver); vabUi(); };
}
addEventListener('cu-ver', vabUi); vabUi();
const fnoteUi = () => { const el = $('#fnote'); if (el) el.hidden = !cur.fin; };   // Final 版本下面：定稿后修改与费用
addEventListener('cu-ver', fnoteUi); fnoteUi();
$('#mstBtn').onclick = () => { mstOpen = !mstOpen; $('#mst').hidden = !mstOpen; $('#mstBtn').classList.toggle('on', mstOpen); $('#mstBtn').setAttribute('aria-pressed', mstOpen); showStats(); };
async function switchTo(i) {
  if (i === vi || !KEY) return;
  const token = ++switching, t = a.currentTime, playing = !a.paused;
  save();
  vi = i; cur = V[i]; showStats(); renderOk(); dispatchEvent(new Event('cu-ver'));
  P0 = P; P = cur.peaks; morphAt = performance.now();
  loadNotes(); render(); updateCta(); showMeta(); markSeg(); renderParts(); if (cfbRender) cfbRender();
  // 已经在后台备好的版本：直接换，不出 CU 动画，接着原来的位置播
  if (READY[i]) {
    const t2 = curTime();
    a.src = READY[i];
    await new Promise(r => a.addEventListener('loadedmetadata', r, { once: true }));
    if (token !== switching) return;
    a.currentTime = Math.min(t2, dur() - .1); lastT = a.currentTime; lastAt = performance.now();
    if (playing) a.play();
    $('#loading').style.opacity = 0; applyGains(); return;
  }
  const ld = $('#loading');
  ld.innerHTML = MARK + '<div class="dlt">' + vname(cur) + '</div>'; ld.classList.add('prog'); ld.style.opacity = 1;
  try {
    const st = { p: 0, done: false, fast: await cacheGet(i) !== null }, anim = runMark(ld, st);
    const url = await fetchVersion(i, (p, got, total) => { st.p = p; if (token === switching) ld.querySelector('.dlt').textContent = vname(cur) + ' 下载中 ' + Math.round(p * 100) + '% · ' + mb(got) + ' / ' + mb(total) + ' MB'; });
    st.done = true; st.p = 1; await anim;
    if (token !== switching) return;
    a.src = url;
    await new Promise(r => a.addEventListener('loadedmetadata', r, { once: true }));
    a.currentTime = Math.min(t, dur() - .1); lastT = a.currentTime; lastAt = performance.now();
    if (playing) a.play();
    $('#loading').style.opacity = 0;
    applyGains();
  } catch (e) { $('#loading').textContent = '载入失败，请刷新重试'; }
}
$('#seg').addEventListener('click', e => { const s = e.target.closest('.vsum'); if (s) { s.parentElement.classList.toggle('open'); s.setAttribute('aria-expanded', s.parentElement.classList.contains('open')); return; }
   const b = e.target.closest('.vrow'); if (b) switchTo(+b.dataset.i); });

addEventListener('resize', markSeg);
showMeta();

render(); requestAnimationFrame(draw);

/* ───────── 不提供下载：屏蔽右键 / 长按菜单 ───────── */
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('dragstart', e => e.preventDefault());
if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: S.title, artist: S.artist || '刀大厨 ChefDao', artwork: [{ src: S.cover ? API_BASE + S.cover : location.origin + '/chefdao/assets/dao-cover.png', sizes: (S.cover ? '512x512' : '1024x1024') }] });   // 锁屏封面：有项目封面用封面，没有用 DAO 默认封面

/* ───────── 收听报告（Insights）：开始听、离开时的总结推到刀大厨微信 ─────────
   在自己设备上打开一次 #me 网址，这台设备就不再上报。 */
if (location.hash === '#me') store.set('review:me', '1');
if (location.hash === '#notme') store.del('review:me');   // 自己测试时用
const ME = store.get('review:me') === '1';
let lid = store.get('review:lid');
if (!lid) { lid = Math.random().toString(36).slice(2, 5).toUpperCase(); store.set('review:lid', lid); }

/* ───────── 客户下载：你允许后才能下，下的是原文件；文件名带阶段和「ChefDao Mix」，下载了会通知你 ───────── */
function dlUi() { try { finUi(); } catch (e) {} const b = $('#dlBtn'); if (!b) return; if (IS_OWNER) { b.hidden = true; return; }
  const asked = store.get('review:dlreq:' + S.slug) === '1';
  b.hidden = false; b.classList.toggle('hoff', !DL.on); b.classList.toggle('asked', !DL.on && asked);
  b.title = DL.on ? (S.final ? '下载最终文件' : DL.link ? '获取最终文件' : '下载这一版') : DL.trust ? '付款后领取最终文件' : asked ? dlTip() : '申请下载 · 收到全部费用后开放'; }
const dlPaid = () => !!(typeof Q !== 'undefined' && Q && Array.isArray(Q.people) && Q.people.length && Q.people.every(p => p.fin));   // 费用单上每位都标了尾款已收 = 全款
const dlTip = () => dlPaid() ? '已提交申请。费用已结清，刀大厨会马上开放下载' : '已提交申请。收到全部费用后，开放下载';
const dlName = v => { const st = stageOf(v), tag = { edit: 'ChefDao Edit', master: 'ChefDao Master' }[st] || 'ChefDao Mix';
  return ((S.artist ? S.artist + ' - ' : '') + (S.title || 'Untitled') + ' (' + tag + ') ' + (STAGE[st] ? STAGE[st] + ' ' + vlab(v) : v.ver)).replace(/[\\/:*?"<>|]/g, '_'); };
/* 信任客户的自助领取：确认没问题后弹出收款码，付款后点「我已付款」→ 服务端直接开放下载（给你发推送，你事后核对到账） */
const payConfirmed = () => !!(S.prog && (S.prog.s === 8 || S.prog.s === 5)) || Object.keys(OKS).some(k => !/^(fb|ext):/.test(k));
function paySheet() {
  if (document.getElementById('paySheet')) return;
  const el = document.createElement('div'); el.id = 'paySheet';
  const owe = oweList(), sum = owe.reduce((a, x) => a + x.a, 0);   // 填了费用单：写出要付多少；没填就不写金额
  const amt = sum ? '<div class="pamt"><span>应付尾款</span><b>' + yuan(sum) + '</b></div>' + (owe.length > 1 ? '<div class="pdim">' + owe.map(x => esc(x.n) + ' ' + yuan(x.a)).join(' · ') + '</div>' : '') : '';
  if (Q && !sum) {   // 费用单上已经全部结清：不用再扫码，直接领
    el.innerHTML = '<div class="pbox"><b>费用已结清</b><p>点下面的按钮领取最终文件。</p><button class="press pgo" id="payGo">领取最终文件</button><button class="press pno" id="payX">稍后再说</button></div>';
  } else el.innerHTML = '<div class="pbox"><b>付款领取最终文件</b><p class="pthx">谢谢一直以来的信任，付款后可直接领取</p>' + amt + '<img src="../pay.jpg?v=20261115a" alt="微信 / 支付宝收款码"><p class="dim">保存图片后，用微信或支付宝扫一扫</p><button class="press psv" id="paySave">保存收款码</button><button class="press pgo" id="payGo">我已付款，获取文件</button><button class="press pno" id="payX">稍后再说</button></div>';
  document.body.appendChild(el); el.onclick = e => { if (e.target === el) el.remove(); };
  $('#payX').onclick = () => el.remove();
  const sv = $('#paySave'); if (sv) sv.onclick = async () => {   // 手机：系统分享里选「存储图像」进相册；电脑或不支持分享：直接下载图片
    try { const blob = await (await fetch('../pay.jpg?v=20261115a')).blob(), f = new File([blob], '刀大厨收款码.jpg', { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
      const u = URL.createObjectURL(blob), a2 = document.createElement('a'); a2.href = u; a2.download = '刀大厨收款码.jpg'; document.body.appendChild(a2); a2.click(); a2.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); hud('收款码已保存', 2500);
    } catch (e) { if (e && e.name === 'AbortError') return; hud('没保存成功，长按图片也可以保存', 3500); } };
  $('#payGo').onclick = async () => { const g = $('#payGo'); g.disabled = true; g.textContent = '处理中…';
    try { const j = await (await fetch(API_BASE + '/dlreq', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, k: WK, lid, paid: 1 }) })).json();
      if (!j.ok || !j.on) throw 0; DL.on = 1; if (j.link) DL.link = j.link; dlUi();
      if (j.link && !S.final) { el.querySelector('.pbox').innerHTML = '<b>已记录，文件已开放</b><p>点下面的按钮打开文件。</p><a class="press pgo" href="' + j.link.replace(/"/g, '%22') + '" target="_blank" rel="noopener">打开最终文件</a><button class="press pno" id="payX2">关闭</button>'; $('#payX2').onclick = () => el.remove(); }
      else { el.remove(); $('#dlBtn').click(); } } catch (e) { g.disabled = false; g.textContent = '我已付款，获取文件'; hud('没提交成功，检查网络再试'); } };
}
// 交付后评价：客户领到最终文件 2.5 秒后在歌曲页顶部出一张小卡，点一下就提交；标签选填。每个项目只问一次，你自己的设备不出现。
// 交到 /survey（kind: client）：verdict = good / ok / bad，不换算成星级；补交标签带同一个 rid，后台更新同一条
const RATE_V = [['good', '很满意'], ['ok', '还行'], ['bad', '有点问题']];
const RATE_GOOD = ['就是我要的感觉', '听得懂我想要什么', '沟通省心', '改得快', '交付准时', '其他'];
const RATE_FIX = ['声音还差一点', '交付再快一点', '回消息再快一点', '改之前多确认一下', '进度看不清楚', '其他'];
function rateAsk(force) {
  if (IS_OWNER && !force) return; const k = 'cr:asked:' + (S.project ? S.project.slug : S.slug);
  if (store.get(k) && !force) return; store.set(k, '1');
  setTimeout(() => {
    const top = document.querySelector('#app .head'); if (!top || document.getElementById('rateCard')) return;
    const el = document.createElement('section'); el.id = 'rateCard'; el.className = 'rcard';
    el.innerHTML = '<div class="rchead"><b>这次还顺吗？</b><button type="button" class="rcx press" aria-label="关闭">×</button></div>'
      + '<div class="rcv">' + RATE_V.map(v => '<button type="button" class="press" data-v="' + v[0] + '">' + v[1] + '</button>').join('') + '</div><p class="rerr" role="alert"></p>';
    top.after(el);
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const rid = Math.random().toString(36).slice(2, 12), err = () => el.querySelector('.rerr');
    el.querySelector('.rcx').onclick = () => el.remove();
    const send = async body => { const j = await (await fetch(API_BASE + '/survey', { method: 'POST', headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ kind: 'client', rid, song: (S.title || '').slice(0, 60), proj: S.project ? S.project.slug : '', lid, device: '审听页', ...body }) })).json();
      if (!j.ok) throw 0; };
    const bs = [...el.querySelectorAll('.rcv button')];
    bs.forEach(b => b.onclick = async () => {
      const verdict = b.dataset.v; bs.forEach(x => { x.disabled = true; x.classList.toggle('on', x === b); }); err().textContent = '';
      try { await send({ verdict }); } catch (e) { bs.forEach(x => { x.disabled = false; x.classList.remove('on'); }); err().textContent = '没提交成功，再点一次'; return; }
      el.querySelector('.rchead b').textContent = '收到了，谢谢 ✓'; el.querySelector('.rcv').remove();
      const more = document.createElement('div'); more.className = 'rcmore';
      more.innerHTML = '<div class="rct">' + (verdict === 'good' ? RATE_GOOD : RATE_FIX).map(t => '<button type="button" class="press" aria-pressed="false">' + t + '</button>').join('') + '</div>'
        + '<input type="text" class="rco" maxlength="100" placeholder="写一句（选填）" aria-label="其他" hidden><button type="button" class="press rcgo" hidden>发送</button>';
      el.insertBefore(more, err());
      const other = more.querySelector('.rco'), go = more.querySelector('.rcgo'), ts = [...more.querySelectorAll('.rct button')];
      ts.forEach(t => t.onclick = () => { t.setAttribute('aria-pressed', t.classList.toggle('on'));
        if (t.textContent === '其他') { other.hidden = !t.classList.contains('on'); if (!other.hidden) other.focus(); }
        go.hidden = !ts.some(x => x.classList.contains('on')); err().textContent = ''; });
      go.onclick = async () => { go.disabled = true; const tags = ts.filter(x => x.classList.contains('on')).map(x => x.textContent);
        try { await send({ verdict, tags, other: tags.includes('其他') ? other.value.trim() : '' }); more.remove(); setTimeout(() => el.remove(), 2000); }
        catch (e) { go.disabled = false; err().textContent = '没发出去，再点一次'; } };
    });
  }, force ? 0 : 2500);
}
$('#dlBtn').onclick = async () => {
  const b = $('#dlBtn'); if (b.dataset.busy) return;
  if (DL.on && S.final) { rateAsk(); store.set('review:got:' + S.slug, '1'); const el = document.createElement('a'); el.href = API_BASE + '/final?s=' + S.slug + '&k=' + encodeURIComponent(WK) + '&lid=' + lid + (IS_OWNER ? '&me=1' : ''); document.body.appendChild(el); el.click(); el.remove(); hud('开始下载：' + S.final.name, 3500); return; }   // 最终压缩包：浏览器直接下载，不经过内存
  if (DL.on && DL.link) { rateAsk(); store.set('review:got:' + S.slug, '1'); window.open(DL.link, '_blank', 'noopener'); fetch(API_BASE + '/dlreq', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, k: WK, lid, got: 1, ver: V[vi].ver }) }).catch(() => {}); return; }
  if (!DL.on && DL.trust) { if (!payConfirmed()) return hud('点「整首歌通过」后，可以付款领取最终文件', 4500); return paySheet(); }
  if (!DL.on) {
    if (store.get('review:dlreq:' + S.slug) === '1') return hud(dlTip(), 4000);
    try { const j = await (await fetch(API_BASE + '/dlreq', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, k: WK, lid }) })).json();
      if (!j.ok) throw 0; if (j.on) { DL.on = 1; dlUi(); return b.click(); }
      store.set('review:dlreq:' + S.slug, '1'); dlUi(); hud(dlTip(), 4000); } catch (e) { hud('没申请成功，检查网络再试'); }
    return;
  }
  b.dataset.busy = '1'; b.classList.add('busy');
  try {
    const i = vi, mt = V[i].mime || 'audio/mp4', ex = /wav/.test(mt) ? '.wav' : /mpeg/.test(mt) ? '.mp3' : '.m4a';   // 无损 WAV 下载出来也是 .wav
    const raw = new Uint8Array(await plainOf(i)), u = URL.createObjectURL(new Blob([raw], { type: mt })), el = document.createElement('a');
    el.href = u; el.download = dlName(V[i]) + ex; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    fetch(API_BASE + '/dlreq', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, k: WK, lid, got: 1, ver: V[i].ver }) }).catch(() => {});
  } catch (e) { hud('下载没成功，再试一次'); }
  delete b.dataset.busy; b.classList.remove('busy'); dlUi();
};
dlUi();
/* ───────── 试听限制：费用单上还没有任何一位付过定金（也没开下载）的客户，只放前 60 秒；没有费用单的项目、你自己和助理不限 ───────── */
const PV_SEC = 60;
const pvLocked = () => !IS_OWNER && !S.helper && !DL.on && !!(Q && Array.isArray(Q.people) && Q.people.length) && !Q.people.some(p => p.dep || p.fin);
const pvGate = () => {
  if (!pvLocked() || a.currentTime < PV_SEC) return;
  a.pause(); a.currentTime = 0; lastT = 0; lastAt = performance.now();
  hud('试听到 1:00 为止，付定金后开放完整版', 4500);
};
a.addEventListener('timeupdate', pvGate); a.addEventListener('seeking', pvGate); a.addEventListener('play', pvGate);
/* ───────── 播放水印：客户播放时叠一句合唱「混音母带，找刀大厨」（你的设备不放）。没付定金：每 10 秒里随机一处；付过定金：只在开头 10 秒里一次 ───────── */
const WMA = new Audio('../wm-soft.m4a?v=20261129a'); WMA.preload = 'auto';
let wmWin = -1, wmAt = 0, wmLast = 0, wmDone = false;
a.addEventListener('timeupdate', () => {
  if (IS_OWNER || !DL.wm) return;
  const t = a.currentTime, w = Math.floor(t / 10);
  if (w !== wmWin || t < wmLast - .5) { wmWin = w; wmAt = w * 10 + .5 + Math.random() * 5.5; wmDone = false; }   // 进新的 10 秒 / 往回拖：重新随机
  if (!wmDone && (w === 0 || pvLocked()) && !a.paused && t >= wmAt && t < wmAt + 1.5 && AB === 'mix') { wmDone = true; try { WMA.currentTime = 0; WMA.play().catch(() => {}); } catch (e) {} }
  wmLast = t;
});
a.addEventListener('pause', () => { try { WMA.pause(); } catch (e) {} });
const wmUnlock = () => { if (IS_OWNER) return; WMA.muted = true; WMA.play().then(() => { WMA.pause(); WMA.currentTime = 0; WMA.muted = false; }).catch(() => { WMA.muted = false; }); };   // 手机要先在点击里放一次才允许之后自动放
document.addEventListener('pointerdown', wmUnlock, { once: true, capture: true });
$('#wmNote').hidden = IS_OWNER || !DL.wm;
/* ───────── 问问进度：等得着急的客户有个出口，点一下推到 Insights（每台设备每首 6 小时一次）。放在进度卡里，不单占一行 ───────── */
const URGE_GAP = 6 * 36e5;
function renderUrge(fresh) {
  const box = $('#urge'), head = $('.sphead'); if (!box) return;
  $('#urgeB')?.remove(); head?.classList.remove('asks');
  const g = S.prog, working = !g || !(g.s >= 0) || [1, 2, 3, 6, 7].includes(g.s);   // 待付款、待审听、结算、已交付不显示
  const show = !IS_OWNER && !S.helper && !!S.token && working;
  box.hidden = !show || !!head;   // 没填进度的歌没有进度卡，才用单独一行
  if (!show) return;
  const done = Date.now() - (+store.get('review:urge:' + S.slug) || 0) < URGE_GAP;
  const b = document.createElement('button'); b.type = 'button'; b.id = 'urgeB'; b.className = 'press urgeb' + (fresh ? ' sent' : ''); b.disabled = done;
  b.textContent = done ? '已提醒刀大厨 ✓' : '问问进度 ›';
  b.onclick = async () => {
    b.disabled = true;
    let ok = false;   // 服务器确认收到才显示「已提醒」
    try { ok = (await (await fetch(API_BASE + '/urge', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lid, slug: S.slug, stage: $('.sphead b')?.textContent || '' }) })).json()).ok; } catch (e) {}
    if (!ok) { b.disabled = false; b.textContent = '没发出去，再点一次'; return; }
    store.set('review:urge:' + S.slug, Date.now()); renderUrge(true);
  };
  if (head) { head.classList.add('asks'); head.appendChild(b); } else box.appendChild(b);
}
// 听众自己留名字：看板和微信通知里显示名字而不是随机编号（你自己的设备不显示这个按钮）
let myName = store.get('review:name') || ''; let apAdopted = false;
if (!myName) { const ap = store.get('review:ap:name'); if (ap) { myName = ap.slice(0, 30); store.set('review:name', myName); apAdopted = true; } }   // 申请时填过 ID：直接沿用，不再弹「你的艺名」
const meLabel = () => myName ? myName + '（' + lid + '）' : '听众 ' + lid;
const showMe = () => { $('#meName').textContent = myName ? '我是 ' + myName : '留个名字'; $('#meName').classList.toggle('set', !!myName); };
showMe();
renderUrge();
$('#meName').onclick = () => {
  const v = prompt('你的名字或 ID', myName); if (v === null) return;
  myName = v.trim().slice(0, 30); store.set('review:name', myName); showMe();
  if (WK) fetch(API_BASE + '/lself', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k: WK, slug: S.slug, lid, name: myName }) }).catch(() => {});
};
// 多歌手的项目：进来先填艺名，不填不能往下；你自己的设备不受影响
// 选类别：按钮选一个，不用填数字
function pickCat(title, opts, cur) {
  return new Promise(ok => {
    const ov = document.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;z-index:500;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)';
    const box = document.createElement('div'); box.style.cssText = 'width:100%;max-width:340px;background:#1c1e22;border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:20px;color:#e6e4e0;font:inherit';
    box.innerHTML = '<div style="font-size:15px;margin-bottom:14px;line-height:1.5">' + title.replace(/</g, '&lt;') + '</div>';
    const done = v => { ov.remove(); ok(v); };
    opts.forEach(([k, t]) => { const b = document.createElement('button'); b.textContent = t;
      b.style.cssText = 'display:block;width:100%;margin-top:8px;padding:12px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:' + (k === cur ? '#e6e4e0' : 'rgba(255,255,255,.06)') + ';color:' + (k === cur ? '#15171a' : '#e6e4e0') + ';font:inherit;font-size:15px;cursor:pointer';
      b.onclick = () => done(k); box.appendChild(b); });
    const c = document.createElement('button'); c.textContent = '取消'; c.style.cssText = 'display:block;width:100%;margin-top:12px;padding:8px;border:0;background:none;color:#8b8f96;font:inherit;cursor:pointer'; c.onclick = () => done(null); box.appendChild(c);
    ov.onclick = e => { if (e.target === ov) done(null); }; ov.appendChild(box); document.body.appendChild(ov);
  });
}
function askName(multi) {
  if (!multi || myName || ME || store.get('insights:key') || document.getElementById('nameGate')) return;
  const ov = document.createElement('div'); ov.id = 'nameGate';
  ov.style.cssText = 'position:fixed;inset:0;z-index:400;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(14,15,17,.94);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)';
  ov.innerHTML = '<form style="width:100%;max-width:300px;text-align:center"><div style="font-size:19px;font-weight:600;color:#e6e4e0">你的艺名</div>'
    + '<input id="ovn" maxlength="30" autocomplete="off" placeholder="例如 Kanye" style="margin-top:18px;width:100%;box-sizing:border-box;padding:13px 16px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#e6e4e0;font:inherit;font-size:16px;text-align:center;outline:none">'
    + '<button type="submit" style="margin-top:14px;width:100%;padding:13px;border-radius:12px;border:0;background:#e6e4e0;color:#15171a;font:inherit;font-size:16px;font-weight:600;cursor:pointer">进入</button></form>';
  document.body.appendChild(ov);
  const inp = ov.querySelector('#ovn');
  ov.querySelector('form').onsubmit = ev => { ev.preventDefault(); const v = inp.value.trim().slice(0, 30); if (!v) { inp.focus(); return; }
    myName = v; store.set('review:name', v); showMe(); ov.remove();
    if (WK) fetch(API_BASE + '/lself', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k: WK, slug: S.slug, lid, name: v }) }).catch(() => {}); };
  setTimeout(() => inp.focus(), 100);
}
const HAND = (QSTATE && QSTATE.sid) || '';   // 刚在解锁页输对密码刷新进来的：还是同一次访问，不重复记
const visits = (+store.get('review:visits:' + S.slug) || 0) + (HAND ? 0 : 1); store.set('review:visits:' + S.slug, visits);
const ua = navigator.userAgent;
// 来源：在哪个 App 里打开的（App 内置浏览器会在 UA 里留名字）；也认链接上的 ?from=xxx
const app = /Barcelona/i.test(ua) ? 'Threads' : /Instagram/i.test(ua) ? 'Instagram' : /FBAN|FBAV|FB_IAB/i.test(ua) ? 'Facebook' : /MicroMessenger/i.test(ua) ? '微信'
  : /xhsdiscover|XiaoHongShu/i.test(ua) ? '小红书' : /aweme|BytedanceWebview|douyin/i.test(ua) ? '抖音' : /musical_ly|TikTok/i.test(ua) ? 'TikTok' : /Weibo/i.test(ua) ? '微博'
  : / QQ\//.test(ua) ? 'QQ' : /KAKAOTALK/i.test(ua) ? 'KakaoTalk' : /NAVER\(inapp/i.test(ua) ? 'NAVER' : / Line\//.test(ua) ? 'LINE' : /Twitter/i.test(ua) ? 'X' : '';
const from = (new URLSearchParams(location.search).get('from') || '').replace(/[^\w\u4e00-\u9fff-]/g, '').slice(0, 12);
const device = (/iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? '安卓' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : '设备')
  + (app ? ' · ' + app : from ? ' · ' + from : '');
const BINS = 60, stats = {};
const st = () => stats[vi] || (stats[vi] = { sec: 0, sent: 0, saved: -1, ends: 0, bins: new Array(BINS).fill(0), pinged: false, seen: 0 });
const clock = () => new Date().toTimeString().slice(0, 5);
// 客户的动作通知你：走 Insights 推送（2026-12-18 起不再发微信）。title 是锁屏标题，body 纯文字
function beacon(title, body) {
  if (!WK || ME || CV || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;   // 自己的设备、本地预览不推
  fetch(API_BASE + '/pb', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ k: WK, slug: S.slug, title, body }) }).catch(() => {});
}
/* 同一份数据存进 stats.cumusic.work，给 insights 看板用 */
const STATS = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8787/e' : 'https://stats.cumusic.work/e';
const sid = HAND || Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
// 访问记录：不管听没听，打开页面记一次（0 打开了），输对密码再记一次（1 查看了）。你自己的设备不记
const PRE_PINGS = [];
const accessPing = state => {
  if (PRE) { PRE_PINGS.push(state); return; }
  if (ME || CV || store.get('insights:key') || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  fetch(API_BASE + '/v', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
    body: JSON.stringify({ sid, lid, kind: 'song', slug: S.slug, state, device, visit: visits }) }).catch(() => {});
};
if (!HAND) accessPing(0);
// force：评论有变化时也要同步；sent：点了「发送给刀大厨」
function track(i, force, sent, ovs) {
  i = +i; const s = stats[i] || (i === vi ? st() : null), v = V[i]; if (!WK || ME || CV || !s) return;
  if (!force && s.saved >= 0 && s.sec - s.saved < 1) return;
  if (ovs) clearTimeout(syncT);
  s.saved = s.sec;
  let d = {}; try { d = JSON.parse(store.get(dataKey(i)) || '{}'); } catch (e) {}
  const cm = (d.notes || []).map(o => ({ t: Math.round(o.t * 10) / 10, ...(o.e > o.t ? { e: Math.round(o.e * 10) / 10 } : {}), ...(o.nt ? { nt: 1 } : {}), ...(o.v ? { v: o.v } : {}), m: String(o.m || '').slice(0, 500) }));
  const body = JSON.stringify({ k: WK, slug: S.slug, title: S.title, sid, ver: v.ver, lid, device, visit: visits,
    sec: Math.round(s.sec * 10) / 10, dur: v.duration, ends: s.ends, bins: s.bins.map(x => Math.round(x * 10) / 10), notes: cm.length,
    cm, ov: String(d.overall || '').slice(0, 1000), sent: !!sent, ovs: !!ovs });
  if (ovs) return fetch(STATS, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' } }).then(r => r.json());
  fetch(STATS, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
}
let lastPos = null;
a.addEventListener('timeupdate', () => {
  if (a.paused || !KEY) { lastPos = null; return; }
  const t = a.currentTime;
  if (lastPos !== null) {
    const d = t - lastPos;
    if (d > 0 && d < 1.5) { const s = st(); s.sec += d; s.bins[Math.min(BINS - 1, Math.floor(t / dur() * BINS))] += d; }
  }
  lastPos = t;
});
a.addEventListener('seeking', () => { lastPos = null; });
// 单曲循环：放完从头接着放（记在本机，下次打开还是开着）；开着时不连播下一首
// 循环：关 → 列表循环（整个项目放完从第一首接着放）→ 单曲循环；记在本机
let RPT = ({ '1': '1', all: 'all' })[store.get('review:repeat')] || '';
const rptUi = () => { const b = $('#rpt'); if (b) { b.setAttribute('aria-pressed', !!RPT); b.classList.toggle('on', !!RPT); b.classList.toggle('one', RPT === '1'); b.setAttribute('aria-label', RPT === '1' ? '单曲循环' : RPT ? '列表循环' : '循环已关'); } };
$('#rpt').onclick = () => { RPT = RPT === '' ? 'all' : RPT === 'all' ? '1' : ''; store.set('review:repeat', RPT || '0'); rptUi(); hud(RPT === '1' ? '单曲循环' : RPT ? '列表循环：放完整个项目从第一首接着放' : '循环已关'); };
rptUi();
a.addEventListener('ended', () => { st().ends++;
  const again = () => { seek(0); a.play().catch(() => {}); };
  if (RPT === '1') return again();
  if (RPT === 'all') {   // 列表循环：有下一首就切，最后一首回到第一首；项目只有这一首就重放
    const fs = !!$('#lyfs');
    if (trackAt(1)) return goTrack(1, fs);
    const first = PL && PL[0]; if (!first || first.slug === S.slug) return again();
    return openTrack(first, true, fs);
  }
  nextInQueue(); });
// 项目页点了「播放」：按曲目顺序连播，这首放完自动切到下一首接着放（和播放列表切歌同一套快速进入）
function nextInQueue() {
  let q = null; try { q = JSON.parse(sessionStorage.getItem('review:queue') || 'null'); } catch (e) {}
  const i = q && Array.isArray(q.list) ? q.list.findIndex(x => x.s === S.slug) : -1; if (i < 0) return;
  const nx = q.list[i + 1];
  try { if (!nx) { sessionStorage.removeItem('review:queue'); return; } sessionStorage.setItem('review:quick', JSON.stringify({ s: nx.s, play: true, fs: !!$('#lyfs') })); } catch (e) { return; }
  document.body.style.transition = 'opacity .14s'; document.body.style.opacity = '0';
  const u = new URL(nx.u, location.href); setTimeout(() => { if (u.pathname === location.pathname) { location.hash = u.hash; location.reload(); } else location.href = u.pathname + u.hash; }, 150);
}
a.addEventListener('play', () => {
  const s = st(); if (s.pinged) return; s.pinged = true; track(vi);
  // 开始听：Insights 服务端已推「开始听」，这里不再另发
});
const mmss = sec => Math.floor(sec / 60) + ' 分 ' + Math.round(sec % 60) + ' 秒';
function report() {
  Object.keys(stats).forEach(i => track(i));
  const parts = [];
  Object.keys(stats).forEach(i => {
    const s = stats[i], v = V[i]; if (s.sec - s.sent < 5) return;
    s.sent = s.sec;
    const len = v.duration / BINS, d = v.duration;
    const cover = Math.round(s.bins.filter(x => x >= len * .5).length / BINS * 100);
    let top = 0; s.bins.forEach((x, j) => { if (x > s.bins[top]) top = j; });
    const reps = s.bins[top] / len;
    let lo = top, hi = top;
    while (lo > 0 && s.bins[lo - 1] >= s.bins[top] * .75) lo--;
    while (hi < BINS - 1 && s.bins[hi + 1] >= s.bins[top] * .75) hi++;
    let n = 0; try { n = (JSON.parse(store.get(dataKey(+i)) || '{}').notes || []).length; } catch (e) {}
    parts.push('<p><b>' + esc(v.ver) + '</b>：听了 ' + mmss(s.sec) + '（整首 ' + fmt(d) + '），覆盖 ' + cover + '%'
      + (s.ends ? '，完整听完 ' + s.ends + ' 次' : '')
      + (reps >= 1.8 ? '<br>反复听最多：' + fmt(lo * len) + '–' + fmt((hi + 1) * len) + '（约 ' + Math.round(reps) + ' 遍）' : '')
      + (n ? '<br>写了 ' + n + ' 条评论' : '<br>还没写评论') + '</p>');
  });
  // 收听报告：2026-12-18 起不再推送（以前发微信），收听数据照常进 Insights
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') report(); else loadReplies(); });
setInterval(() => { if (!a.paused) track(vi); }, 30000);
addEventListener('pagehide', report);

/* 记住过密码就直接进 */
// 自动解锁：这首歌记住的密码 → 记住的项目密码 → 同项目上一首用过的密码，依次试
const saved = store.get(PW_KEY);
/* ───────── 歌词：像 Spotify 那样跟着唱的那句走，点一句跳过去，「评论」直接对这一句写意见 ─────────
   存在 song_meta.lyrics：用审听密码加密的 { lines:[{t 秒, x 歌词}], off:{ 版本: 整体偏移秒 } }，输对密码才解得开
   你的设备：「歌词」→ 粘贴歌词 → 「开始打点」边听边按空格（或点「下一句」）给每句打时间 */
let LYR = null, lyrIdx = -2, lyrRaf = 0;
const lyrOff = () => (LYR && LYR.off && +LYR.off[cur.ver]) || 0;
const b64eL = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
async function lyrInit(key) {
  if (!S.lyrics) return lyrDraw();
  try { LYR = JSON.parse(new TextDecoder().decode(await open(key, ub64(S.lyrics)))); } catch (e) { LYR = null; }
  lyrDraw();
  if (FS_BACK) { FS_BACK = false; playFull(); }
  vpUi();
}
// 段落（Verse / Hook / 歌手名）插在歌词里：每段标在它开始后的第一句前面，点段名 = 跳到这一段
// 歌词里自己写了「削面」「Cam」这种歌手 / 段落名的一行：和上面的段名重复，藏起来
const lyrSame = (n, x) => { const f = v => String(v || '').toLowerCase().replace(/[\s\[\]【】()（）:：]/g, ''); const a = f(n), b = f(x); return !!b && a.includes(b); };
// 一行里「原文 // 翻译」：翻译小字放在原文下面，逐字高亮、引用、悬浮条都只用原文
const lyrMain = x => String((x && x.x) || '').split(' // ')[0];
const lyrTr = x => String((x && x.x) || '').split(' // ').slice(1).join(' // ');
// 歌词文本 ↔ 行数据。段落「【Hook 1】」记在它下面那句的 x.h，「（和声：…）」记在 x.n；两样都只显示，不参与对齐
const LYR_SEC = /^[\[【(（]?\s*(verse|v|pre[- ]?hook|pre[- ]?chorus|pre|post[- ]?chorus|post|chorus|hook|bridge|intro|outro|rap|interlude|主歌|副歌|导歌|桥段|间奏|前奏|尾奏)\s*[\[(（]?\s*(\d*)\s*[\])）]?\s*[\]】]?\s*[:：]?$/i;
const lyrSecName = r => { const m = LYR_SEC.exec(r); if (!m) return (/^【([^】]*)】$/.exec(r) || [])[1] || '';
  const n = m[1].toLowerCase() === 'v' ? 'Verse' : m[1].replace(/(^|[- ])([a-z])/gi, (_, a, b) => a + b.toUpperCase()); return m[2] ? n + ' ' + m[2] : n; };
// 客户原文 → 整理后的文本：认段落标记、「同上」照抄同名上一段、*2 展开成两行、和声备注保留、其他全角括号里的制作备注去掉
function lyrClean(v, title) {
  const out = [], secs = []; let sec = null;
  const rows = v.split('\n').map(r => r.replace(/[（(]\s*\d+\s*min\s*\d*\s*s?\s*[)）]/gi, '').trim()).filter(r => r && !/^\d+\s*min\s*\d*\s*s?$/i.test(r));
  if (rows.length > 1 && rows[0] === String(title || '').trim() && lyrSecName(rows[1])) rows.shift();
  const base = n => n.toLowerCase().replace(/[\s\d-]/g, '');
  const same = () => { const old = sec && secs.slice(0, -1).reverse().find(x => base(x.n) === base(sec.n) && x.rows.length); if (old) { sec.rows.push(...old.rows); out.push(...old.rows); } };
  for (let r of rows) {
    const again = /[（(]\s*同上\s*[)）]|^同上$/.test(r); if (again) r = r.replace(/[（(]\s*同上\s*[)）]|^同上$/g, '').trim();
    const name = r && lyrSecName(r);
    if (name) { sec = { n: name, rows: [] }; secs.push(sec); out.push('【' + name + '】'); r = ''; }
    if (again) same();
    if (!r) continue;
    let note = ''; r = r.replace(/[（(]\s*(和声[^（）()]*)[)）]/, (_, x) => { note = x.trim(); return ''; }).replace(/（[^）]*）/g, '').trim();
    let n = 1; r = r.replace(/\s*(?:[*×＊]|\s[xX])\s*([2-8])$/, (_, k) => { n = +k; return ''; }).trim();
    if (!r) { if (note && out.length) out[out.length - 1] += '（' + note + '）'; continue; }
    for (let k = 0; k < n; k++) { const line = r + (note && k === n - 1 ? '（' + note + '）' : ''); out.push(line); if (sec) sec.rows.push(line); }
  }
  return out.join('\n');
}
function lyrFromText(v) {
  const out = []; let h = '';
  v.split('\n').map(r => r.trim()).filter(Boolean).forEach(r => {
    const m = /^【([^】]*)】$/.exec(r); if (m) { h = m[1]; return; }
    let n = ''; const x = r.replace(/\s*[（(]\s*(和声[^（）()]*)[)）]$/, (_, y) => { n = y.trim(); return ''; });
    out.push({ x, ...(h ? { h } : {}), ...(n ? { n } : {}) }); h = '';
  });
  return out;
}
const lyrToText = L => L.map(x => (x.h ? '【' + x.h + '】\n' : '') + x.x + (x.n ? '（' + x.n + '）' : '')).join('\n');
// 自动对齐回来的行可能被拆句、补重复：按原文把段落和和声备注挂回去
function lyrRemark(src, L) {
  const k = v => String(v || '').split(' // ')[0].toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
  const used = new Set();
  let j = 0, hit = true;
  while (hit && j < L.length) { hit = false;
    src.forEach(o => { const a = k(o.x); if (!a) return;
      const i = L.findIndex((x, i) => i >= j && k(x.x) && a.startsWith(k(x.x))); if (i < 0) return;
      let end = i, got = k(L[i].x); while (L[end + 1] && got.length < a.length && a.startsWith(got + k(L[end + 1].x))) got += k(L[++end].x);
      if (o.h) L[i].h = o.h; if (o.n) L[end].n = o.n; for (let q = i; q <= end; q++) used.add(q); j = end + 1; hit = true; });
  }
  // 对齐服务补进来的重唱段落（原文里没有对应的那一行）：照第一次出现时的段落名和备注
  L.forEach((x, i) => { if (used.has(i)) return; const o = src.find(o => k(o.x) === k(x.x)); if (!o) return; if (o.h) x.h = o.h; if (o.n) x.n = o.n; });
  return L;
}
// 逐字歌词：x.w = [[字/词, 距这句开头的秒, 唱多久]]（本机对齐服务 DTW 给的）
function lyrWordsHtml(x) {
  const tr = [lyrTr(x), x.n].filter(Boolean).map(v => `<small class="ltr">${esc(v)}</small>`).join('');
  if (!x.w || x.t == null || x.w.map(u => u[0]).join('') !== lyrMain(x)) return esc(lyrMain(x)) + tr;   // 没有逐字时间 / 歌词改过：整句显示
  return x.w.map(u => `<span class="wd">${esc(u[0])}</span>`).join('') + tr;
}
function lyrRows(L) {
  const head = {}, off = lyrOff();
  (typeof PARTS !== 'undefined' ? PARTS : []).forEach((p, pi) => { const k = L.findIndex(x => x.t != null && x.t + off >= p.t - .4); if (k >= 0) head[k] = pi; });
  // 歌词自带段落时，时间轴上同类的段名不再重复插（歌手名照常显示）
  const own = L.some(x => x.h);
  return L.map((x, i) => (x.h ? `<button class="lph press" data-l="${i}">${esc(x.h)}</button>` : '') + (head[i] != null && !(own && lyrSecName(PARTS[head[i]].n)) ? (() => { const p = PARTS[head[i]], c = colorOf(p.n);
      return `<button class="lph press" data-p="${head[i]}"${c ? ` style="--pc:${c}"` : ''}>${esc(p.n)}</button>`; })() : '')
    + `<div class="ln${x.t == null ? ' nt' : ''}${head[i] != null && lyrSame(PARTS[head[i]].n, x.x) ? ' dup' : ''}" data-i="${i}"><span>${lyrWordsHtml(x)}</span>${x.t != null ? '<button class="lc" aria-label="评论这一句">评论</button>' : ''}</div>`).join('');
}
function lyrDraw() {
  const el = $('#lyr'); if (!el) return;
  const L = LYR && LYR.lines && LYR.lines.length ? LYR.lines : null;
  el.hidden = !L; lyrIdx = -2; if (!L) { cancelAnimationFrame(lyrRaf); return; }
  const timed = L.some(x => x.t != null);
  el.innerHTML = (timed ? '<button class="lyx press" aria-label="全屏歌词"><span>歌词</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg></button>' : '') + '<div class="lyrs"><div class="lyin">' + lyrRows(L) + '</div></div>';
  el.classList.toggle('timed', timed);
  const fx = el.querySelector('.lyx'); if (fx) fx.onclick = lyrFull;
  lyrBind(el, L);
  if (timed && (napp() || ndesk())) new ResizeObserver(() => { const b = el.querySelector('.lyrs'); if (b.clientHeight) { b.style.setProperty('--lyh', b.clientHeight / 2 + 'px'); lyrSync(lyrIdx); } }).observe(el.querySelector('.lyrs'));   // 手机版面：歌词框会伸缩，当前句保持在中间
  cancelAnimationFrame(lyrRaf); if (timed) lyrTick();
  try { miniUi(); miniLine(true); } catch (e) {}
}
// 悬浮条那一行：正在唱的歌词；前奏 / 间奏 / 没歌词时显示歌名 · 版本
let miniTxt = null;
function miniLine(force) {
  const L = LYR && LYR.lines, x = L && lyrIdx >= 0 && L[lyrIdx] ? lyrMain(L[lyrIdx]).trim() : '';
  const t = x && !/^[-–—·.。…\s]+$/.test(x) ? x : S.title + ' · ' + vname(cur);
  if (t === miniTxt && !force) return; miniTxt = t;
  // 有歌词：上面小字歌名 · 版本，下面大字正在唱的那句；没唱的时候（前奏 / 间奏）大字行显示「♪」
  const has = miniHasLyr(), ly = t !== S.title + ' · ' + vname(cur);
  $('#mt').textContent = S.title + ' · ' + vname(cur);
  [$('#mly'), $('#plyrT')].forEach(el => { el.textContent = has ? (ly ? t : '♪') : ''; el.classList.toggle('rest', !ly); el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); });
}
const curLine = () => { const L = LYR && LYR.lines, x = L && lyrIdx >= 0 && L[lyrIdx] ? lyrMain(L[lyrIdx]).trim() : ''; return x && !/^[-–—·.。…\s]+$/.test(x) ? x : ''; };
// 点一句跳过去；「评论」对这一句写意见（全屏里点评论会先退出全屏）
// 对这一句写评论：时间点锁在这句开头，引用这句歌词
function lyrNote(x) {
  const t = Math.max(0, x.t + lyrOff());
  lyrFullClose(); { const pf = $('#plfs'); if (pf && pf._close) { if (!a.paused) a.pause(); pf._close(); } } seek(t); locked = Math.floor(t); lockedE = locked; ePin = false; $('#stamp').classList.add('locked'); endUi();
  const q = '「' + lyrMain(x).slice(0, 30) + '」'; if (!txt.value.startsWith(q)) txt.value = q + ' ' + txt.value; txt.focus(); txt.setSelectionRange(txt.value.length, txt.value.length); grow(txt);
  txt.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
function lyrBind(el, L) {
  el.querySelectorAll('.lph').forEach(d => d.onclick = () => { const x = L[+d.dataset.l], p = d.dataset.l != null ? x && x.t != null && { t: Math.max(0, x.t + lyrOff()) } : PARTS[+d.dataset.p]; if (!p) return; seek(p.t); if (a.paused && !$('#play').disabled) a.play(); });
  el.querySelectorAll('.ln').forEach(d => d.onclick = e => {
    const x = L[+d.dataset.i]; if (x.t == null) return; const t = Math.max(0, x.t + lyrOff());
    if (e.target.closest('.lc')) return lyrNote(x);
    seek(t); if (a.paused && !$('#play').disabled) a.play();
  });
}
// ── 修音模式：歌词静止排开，点一句 = 单句循环，点字（再点同一句的另一个字 = 选一段）→ 选标签 → 变成一条带时间段的评论 ──
// 评论文字固定格式「字」标签 · 标签：补充，插件和看板按这个格式认出标签
const TUNE_TAGS = [['偏高', 'M12 19V5M6 11l6-6 6 6'], ['偏低', 'M12 5v14M6 13l6 6 6-6'], ['抖', 'M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0'], ['滑音多', 'M4 17c5 0 6-10 16-10'],
  ['拖拍', 'M4 12h13M13 7l5 5-5 5M20 5v14'], ['抢拍', 'M20 12H7M11 7l-5 5 5 5M4 5v14'], ['咬字', 'M5 9h14M5 15h9']];
const TUNE_RE = /^「([^」]{1,40})」([^：:]+?)(?:[：:]\s*(.*))?$/s;
const tuneTags = m => { const r = TUNE_RE.exec(String(m || '')); if (!r) return null; const g = r[2].split(/\s*·\s*/).filter(x => TUNE_TAGS.some(t => t[0] === x)); return g.length ? { w: r[1], g, x: r[3] || '' } : null; };
const tuneIcon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
let TUNE = null;   // { el, li, s, e, tags:Set }
function tuneWordT(x, k) { const off = lyrOff(), n = x.w.length, s = x.t + off + x.w[k][1]; return { s, e: s + Math.max(.12, Math.min(x.w[k][2], k === n - 1 ? .8 : 1.2)) }; }
function tuneLineRange(L, i) {
  const x = L[i], off = lyrOff(), s = x.t + off;
  const lastE = x.w && x.w.length ? tuneWordT(x, x.w.length - 1).e : s + 4;
  const nx = L.slice(i + 1).find(y => y.t != null), ne = nx ? nx.t + off : Infinity;
  return { a: Math.max(0, s - .25), b: Math.min(ne, lastE + .5, dur() || Infinity) };
}
function tuneOpen() {
  const L = LYR && LYR.lines; if (!L || !L.some(x => x.w)) return;
  const el = document.createElement('div'); el.className = 'tune'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '修音模式');
  el.innerHTML = `<div class="tu-sheet"><header class="tu-hd"><div><b>修音模式</b><small>点一句单句循环，点字标出问题</small></div><button class="tu-x press" aria-label="关闭">${tuneIcon('M6 6l12 12M18 6L6 18')}</button></header>
    <div class="tu-loop" hidden><span></span><button class="press" data-a="unloop">停止循环</button></div>
    <div class="tu-body">${L.map((x, i) => x.t == null || !x.w || x.w.map(u => u[0]).join('') !== lyrMain(x) ? '' :
      `<div class="tu-ln" data-i="${i}"><button class="tu-no press" aria-label="循环第 ${i + 1} 句">${String(i + 1).padStart(2, '0')}</button><div class="tu-ws">${x.w.map((u, k) => `<button class="tu-w" data-k="${k}">${esc(u[0])}</button>`).join('')}</div></div>`).join('')}</div>
    <div class="tu-tray" hidden><div class="tu-sel"><span class="tu-q"></span><span class="tu-t"></span></div>
      <div class="tu-tags">${TUNE_TAGS.map(([n, d]) => `<button class="tu-tag press" data-g="${n}" aria-pressed="false">${tuneIcon(d)}<span>${n}</span></button>`).join('')}</div>
      <div class="tu-row"><input class="tu-in" maxlength="80" placeholder="补充一句（可不填）" enterkeyhint="send"><button class="tu-add press" disabled>添加</button></div></div></div>`;
  document.body.appendChild(el); document.documentElement.classList.add('tune-on');
  requestAnimationFrame(() => el.classList.add('show'));
  TUNE = { el, li: -1, s: -1, e: -1, tags: new Set() };
  const close = () => { el.classList.remove('show'); document.documentElement.classList.remove('tune-on'); LOOP = { a: null, b: null }; loopUi(); setTimeout(() => el.remove(), 320); TUNE = null; };
  el.querySelector('.tu-x').onclick = close;
  el.addEventListener('click', e => { if (e.target === el) close(); });
  el.querySelector('[data-a=unloop]').onclick = () => { LOOP = { a: null, b: null }; loopUi(); tuneUi(); };
  const loopLine = i => { const r = tuneLineRange(L, i); LOOP = { a: r.a, b: r.b }; loopUi(); seek(r.a); if (a.paused && !$('#play').disabled) a.play(); };
  el.querySelectorAll('.tu-ln').forEach(ln => {
    const i = +ln.dataset.i;
    ln.querySelector('.tu-no').onclick = () => { if (TUNE.li !== i) { TUNE.li = i; TUNE.s = TUNE.e = -1; } loopLine(i); tuneUi(); };
    ln.querySelectorAll('.tu-w').forEach(w => w.onclick = () => {
      const k = +w.dataset.k;
      if (TUNE.li !== i) { TUNE.li = i; TUNE.s = TUNE.e = k; TUNE.tags.clear(); loopLine(i); }
      else if (TUNE.s === k && TUNE.e === k) { TUNE.s = TUNE.e = -1; }
      else if (TUNE.s < 0) TUNE.s = TUNE.e = k;
      else if (k < TUNE.s) TUNE.s = k; else if (k > TUNE.e) TUNE.e = k; else TUNE.s = TUNE.e = k;   // 点范围外 = 扩到那个字；点范围内 = 只选这个字
      if (!(LOOP.b !== null && LOOP.a <= tuneWordT(L[i], k).s && tuneWordT(L[i], k).s <= LOOP.b)) loopLine(i);
      tuneUi();
    });
  });
  el.querySelectorAll('.tu-tag').forEach(b => b.onclick = () => { const g = b.dataset.g; TUNE.tags.has(g) ? TUNE.tags.delete(g) : TUNE.tags.add(g); tuneUi(); });
  const inp = el.querySelector('.tu-in');
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); tuneAdd(); } });
  el.querySelector('.tu-add').onclick = tuneAdd;
  tuneUi(); tuneMarks();
  const cl = L.findIndex((x, i) => i >= lyrIdx && x.w); const row = el.querySelector(`.tu-ln[data-i="${cl < 0 ? 0 : cl}"]`); if (row) row.scrollIntoView({ block: 'center' });
}
function tuneUi() {
  if (!TUNE) return; const { el, li, s, e } = TUNE, L = LYR.lines;
  el.querySelectorAll('.tu-ln').forEach(ln => { const i = +ln.dataset.i; ln.classList.toggle('sel', i === li);
    ln.querySelectorAll('.tu-w').forEach(w => { const k = +w.dataset.k; w.classList.toggle('on', i === li && s >= 0 && k >= s && k <= e); w.classList.toggle('a', i === li && k === s); w.classList.toggle('b', i === li && k === e); }); });
  const lp = el.querySelector('.tu-loop'); lp.hidden = LOOP.b === null; if (LOOP.b !== null) lp.querySelector('span').textContent = '单句循环 · ' + fmt(LOOP.a) + '–' + fmt(LOOP.b);
  const tray = el.querySelector('.tu-tray'), has = li >= 0 && s >= 0;
  if (has !== !tray.hidden) { tray.hidden = !has; if (has) { tray.classList.remove('in'); void tray.offsetWidth; tray.classList.add('in'); } }
  if (!has) return;
  const x = L[li], word = x.w.slice(s, e + 1).map(u => u[0]).join('');
  tray.querySelector('.tu-q').textContent = '「' + word + '」'; tray.querySelector('.tu-t').textContent = fmt(tuneWordT(x, s).s);
  tray.querySelectorAll('.tu-tag').forEach(b => b.setAttribute('aria-pressed', TUNE.tags.has(b.dataset.g)));
  tray.querySelector('.tu-add').disabled = !TUNE.tags.size;
}
// 已经标过的字：下面一条细线，长按 / 悬停能看到标了什么
function tuneMarks() {
  if (!TUNE) return; const L = LYR.lines;
  TUNE.el.querySelectorAll('.tu-ln').forEach(ln => { const x = L[+ln.dataset.i];
    ln.querySelectorAll('.tu-w').forEach(w => { const k = +w.dataset.k, r = tuneWordT(x, k), mid = (r.s + Math.min(r.e, r.s + .4)) / 2;
      const hit = notes.filter(o => !o.nt && tuneTags(o.m) && o.e > o.t && o.t - .15 <= mid && mid <= o.e + .05);
      w.classList.toggle('mk', hit.length > 0); w.title = hit.map(o => tuneTags(o.m).g.join(' · ')).join('，'); }); });
}
function tuneAdd() {
  if (!TUNE || TUNE.li < 0 || TUNE.s < 0 || !TUNE.tags.size) return;
  const x = LYR.lines[TUNE.li], word = x.w.slice(TUNE.s, TUNE.e + 1).map(u => u[0]).join('');
  const g = TUNE_TAGS.map(t => t[0]).filter(t => TUNE.tags.has(t)), inp = TUNE.el.querySelector('.tu-in'), more = inp.value.trim();
  const t = Math.round(tuneWordT(x, TUNE.s).s * 10) / 10, e = Math.max(t + .3, Math.round(tuneWordT(x, TUNE.e).e * 10) / 10);
  const o = { t, e, m: '「' + word + '」' + g.join(' · ') + (more ? '：' + more : ''), id: Date.now() };
  notes.push(o); notes.sort((p, q) => p.t - q.t);
  render(o.id); save(); updateCta(); clearTimeout(syncT); track(vi, true);
  inp.value = ''; TUNE.tags.clear(); TUNE.s = TUNE.e = -1; tuneUi(); tuneMarks();
  hud('已添加：「' + word + '」' + g.join(' · '));
}
function lyrTick() { lyrRaf = requestAnimationFrame(lyrTick); lyrStep(); }
a.addEventListener('timeupdate', () => lyrStep());   // 后台 / 锁屏回来时 rAF 停过：靠播放进度补上
a.addEventListener('seeked', () => { lyrIdx = -2; lyrStep(true); });
function lyrStep(force) {
  const L = LYR && LYR.lines; if (!L) return;
  const t = curTime() - lyrOff() + 0.05; let i = -1;
  for (let k = 0; k < L.length; k++) { if (L[k].t != null && L[k].t <= t) i = k; else if (L[k].t != null && L[k].t > t) break; }
  const fs = $('#lyfs'); if (fs) {   // 进度条用 scaleX（不触发排版），时间每秒才改一次字
    const d = dur() || 1, ct = curTime(); fs.querySelector('.fpb i').style.transform = 'scaleX(' + Math.min(1, ct / d) + ')';
    const tx = fmt(ct); if (fs._t !== tx) { fs._t = tx; fs.querySelector('.fcur').textContent = tx; }
    const pl = !a.paused; if (fs._p !== pl) { fs._p = pl; fs.classList.toggle('playing', pl); } }
  if (i !== lyrIdx || force) { lyrIdx = i; lyrSync(i); miniLine(); }
  lyrFill(t, i);
}
// 当前句一个字一个字亮起来：--q 是这个字的填充进度（-40 全暗 … 100 全亮，边缘柔化 40，字和字之间连着扫过去）
// 字的时值不准（尤其句尾字：到下一句之间隔很久，不代表一直在唱）：句尾字最多亮 0.5 秒，其余最多 1.2 秒
function lyrFill(t, i) {
  const L = LYR && LYR.lines, x = L && L[i]; if (!x || !x.w || x.t == null) return;
  const fs = $('#lyfs'), n = x.w.length;
  (fs ? fs.querySelectorAll('.lyrs') : document.querySelectorAll('.lyrs')).forEach(box => {
    const els = box._wd; if (!els || els.length !== n) return;
    for (let k = 0; k < n; k++) {
      const el = els[k], s = x.t + x.w[k][1], d = Math.max(.1, Math.min(x.w[k][2], k === n - 1 ? .5 : 1.2)), p = Math.max(0, Math.min(1, (t - s) / d)), q = Math.round(-40 + p * 140);
      if (el._q !== q) { el._q = q; el.style.setProperty('--q', q); }
    }
  });
}
// 自动跟唱：框本身不滚（overflow hidden），整层歌词 .lyin 用 transform 平移到「当前句在中间」——纯合成层动画，手机上也不会跳帧。
// 只有真的拖动（手指移动超过 6px）或滚轮才算「自己在看」：拖动直接改位移（不切换系统滚动，不跳），松手 2 秒后再滑回正在唱的那句。轻点一句不算
const lyrY = inn => new DOMMatrixReadOnly(getComputedStyle(inn).transform).m42 || 0;
const lyrMax = (box, inn) => Math.max(0, inn.offsetHeight + inn.offsetTop * 2 - box.clientHeight);
function lyrHold(box) {
  if (box._held) return; box._held = true;
  const inn = () => box.querySelector('.lyin');
  const put = y => { const n = inn(); if (!n) return; n.style.transition = 'none'; n.style.transform = 'translate3d(0,' + Math.max(-lyrMax(box, n), Math.min(0, y)) + 'px,0)'; };
  const back = ms => { clearTimeout(box._ht); box._ht = setTimeout(() => { box._man = false; lyrSync(lyrIdx); }, ms); };
  let sy = 0, base = 0, drag = false;
  if ((napp() || ndesk()) && box.closest('#lyr')) {   // 手机版面：上下滑歌词＝拖波形，中间那句是哪里就到哪里；松手从那句开头接着放
    let on = false; const L = LYR.lines, first = L.findIndex(x => x.t != null);
    const at = () => { const n = inn(), y = box.clientHeight / 2 - n.offsetTop - lyrY(n), c = [[0, 0]]; box.querySelectorAll('.ln').forEach(d => { const x = L[+d.dataset.i]; if (x && x.t != null) c.push([d.offsetTop + d.offsetHeight / 2, Math.max(0, x.t + lyrOff())]); }); c.push([n.offsetHeight, dur()]);
      let k = 0; while (k < c.length - 2 && c[k + 1][0] <= y) k++; const [y0, t0] = c[k], [y1, t1] = c[k + 1]; return t0 + (t1 - t0) * Math.max(0, Math.min(1, (y - y0) / (y1 - y0 || 1))); };
    const go = () => { if ($('#play').disabled) return; scrubTo(at()); }, end = keep => { if (scrub === null) return back(0);
      let k = -1; L.forEach((x, i) => { if (x.t != null && x.t + lyrOff() <= scrub + .05) k = i; }); if (k >= first && k >= 0) scrub = Math.max(0, L[k].t + lyrOff()); scrubEnd(keep); back(60); };
    box.addEventListener('pointerdown', e => { if (e.button || !inn()) return; on = true; drag = false; sy = e.clientY; base = lyrY(inn()); });
    box.addEventListener('pointermove', e => { if (!on) return; const dy = e.clientY - sy; if (!drag) { if (Math.abs(dy) < 6) return; drag = true; box._man = true; clearTimeout(box._ht); box.setPointerCapture(e.pointerId); } put(base + dy); go(); });
    box.addEventListener('pointerup', () => { on = false; if (drag) end(true); }); box.addEventListener('pointercancel', () => { on = false; if (drag) end(false); });
    box.addEventListener('click', e => { if (drag) { drag = false; e.stopPropagation(); e.preventDefault(); } }, true);
    let wt = 0; box.addEventListener('wheel', e => { e.preventDefault(); box._man = true; clearTimeout(box._ht); put(lyrY(inn()) - e.deltaY); go(); clearTimeout(wt); wt = setTimeout(() => end(true), 180); }, { passive: false });
    return;
  }
  box.addEventListener('touchstart', e => { const n = inn(); if (!n) return; sy = e.touches[0].clientY; base = lyrY(n); drag = false; }, { passive: true });
  box.addEventListener('touchmove', e => { const dy = e.touches[0].clientY - sy; if (!drag && Math.abs(dy) < 6) return;
    if (!drag) { drag = true; box._man = true; clearTimeout(box._ht); } e.preventDefault(); put(base + dy); }, { passive: false });
  box.addEventListener('touchend', () => { if (drag) back(2000); }, { passive: true });
  box.addEventListener('wheel', e => { const n = inn(); if (!n) return; e.preventDefault(); box._man = true; put(lyrY(n) - e.deltaY); back(2000); }, { passive: false });
}
function lyrScroll(box, to) {
  const inn = box.querySelector('.lyin'); if (!inn || box._man) return;
  const max = Math.max(0, inn.offsetHeight + inn.offsetTop * 2 - box.clientHeight), tgt = Math.max(0, Math.min(max, to));
  if (Math.abs(lyrY(inn) + tgt) < 1) return;
  const far = Math.abs(lyrY(inn) + tgt) > box.clientHeight;   // 跳得很远（拖进度条）：直接到，不滑一大段
  inn.style.transition = far || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'none' : 'transform .7s cubic-bezier(.25,.8,.25,1)';
  inn.style.transform = 'translate3d(0,' + (-tgt) + 'px,0)';
}
function lyrSync(i) {
  const fs = $('#lyfs');
  (fs ? fs.querySelectorAll('.lyrs') : document.querySelectorAll('.lyrs')).forEach(box => {   // 全屏时只动全屏这一层，背后那份不跟着滚
    lyrHold(box);
    box.querySelectorAll('.ln').forEach((d, k) => { d.classList.toggle('on', k === i); d.classList.toggle('past', k < i); d.classList.toggle('near', k === i + 1); });
    const on = box.querySelector('.ln.on');
    box._wd = on ? [...on.querySelectorAll('.wd')] : [];   // 当前句的逐字元素：每帧只动它们
    const y = on ? on.offsetTop + (on.offsetParent !== box && on.offsetParent ? on.offsetParent.offsetTop : 0) : 0;   // 套了 .lyin（会变成 offsetParent），要加上它在框里的位置
    if (on && !(box._hold > performance.now())) lyrScroll(box, y - box.clientHeight / 2 + on.offsetHeight / 2);
  });
}
// 全屏歌词（Spotify 那样）：封面糊成背景，大字歌词跟着走，底下播放 / 进度；Esc 或 ⌄ 退出
// 全屏歌词已并进全屏播放：所有「全屏歌词」入口都打开全屏播放，并切到歌词
function lyrFull() { store.set('review:lyfsSeen', '1'); $('#mini').classList.remove('hint'); $('#plyr').classList.remove('hint'); if (miniHasLyr()) store.set('review:plly', '1'); playFull(); }
function lyrFullOld() {
  const L = LYR && LYR.lines; if (!L || $('#lyfs')) return;
  store.set('review:lyfsSeen', '1'); $('#mini').classList.remove('hint'); $('#plyr').classList.remove('hint');
  const f = document.createElement('div'); f.className = 'lyfs'; f.id = 'lyfs';
  const cv = S.cover ? API_BASE + S.cover : '';
  f.innerHTML = `<div class="fbg"${cv ? ` style="background-image:url('${cv}')"` : ''}></div>
    <div class="fhd"><button class="fx press" aria-label="退出全屏"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button><div><b>${esc(S.title)}</b><span>${esc(S.artist || '')}${S.artist ? ' · ' : ''}${esc(vname(cur))}</span></div><button class="fup press" hidden aria-label="下一首"><i>下一首</i><b></b><svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5.5v13c0 .8.9 1.3 1.5.8l8.7-6.3c.6-.4.6-1.4 0-1.8L5.5 4.8C4.9 4.3 4 4.8 4 5.5z"/></svg></button></div>
    <div class="lyrs"><div class="lyin">${lyrRows(L)}</div></div>
    <div class="fft"><div class="fpb"><i></i></div><div class="fctl"><span class="fcur">0:00</span><div class="fbt"><button class="fsk fpv press" aria-label="上一首" disabled><svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5.5v13c0 .8-.9 1.3-1.5.8L9.8 13c-.6-.4-.6-1.4 0-1.8l8.7-6.4c.6-.5 1.5 0 1.5.7z"/></svg></button><button class="fpl press" aria-label="播放 / 暂停"><svg class="pl" viewBox="0 0 24 24"><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.6-6.8c.6-.4.6-1.4 0-1.8L9.6 4.3C8.9 3.9 8 4.4 8 5.2z"/></svg><svg class="pa" viewBox="0 0 24 24"><rect x="6" y="4.5" width="4.2" height="15" rx="1.3"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.3"/></svg></button><button class="fsk fnx press" aria-label="下一首" disabled><svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5.5v13c0 .8.9 1.3 1.5.8l8.7-6.3c.6-.4.6-1.4 0-1.8L5.5 4.8C4.9 4.3 4 4.8 4 5.5z"/></svg></button></div><span>${fmt(dur())}</span></div></div>`;
  document.body.appendChild(f); document.documentElement.classList.add('lyfs-on');
  lyrBind(f, L);
  f.querySelector('.fx').onclick = lyrFullClose;
  f.querySelector('.fpl').onclick = toggle;
  f.querySelector('.fpv').onclick = () => { if (curTime() > 3) seek(0); else goTrack(-1, true); };   // 放了 3 秒以上：回到这首开头
  f.querySelector('.fnx').onclick = f.querySelector('.fup').onclick = () => goTrack(1, true);
  fsNav();
  f.querySelector('.fpb').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * dur()); };
  f._key = e => { if (e.key === 'Escape') lyrFullClose(); }; document.addEventListener('keydown', f._key);
  requestAnimationFrame(() => { f.classList.add('in'); lyrIdx = -2; });
  setTimeout(() => { if ($('#lyfs') === f) document.documentElement.classList.add('lyfs-done'); }, 380);   // 全屏铺满后把背后的页面藏起来，手机少合成一整页
}
const VPV = '20261230eng';   // 改了 vp/vp.js 或 vp.css 就换
async function vpOpen(f, tell) {
  if (!f || f._vpl) return; f._vpl = true;   // f._vpl：正在装或已经装上
  if (!window.cuVP) try { await Promise.all([['link', { rel: 'stylesheet', href: '../vp/vp.css?v=' + VPV }], ['script', { src: '../vp/vp.js?v=' + VPV }]].map(([t, o]) => new Promise((ok, no) => { const n = Object.assign(document.createElement(t), o); n.onload = ok; n.onerror = no; document.head.appendChild(n); }))); } catch (e) { f._vpl = false; if (tell) hud('没打开，检查网络再试'); return; }
  if (!f.isConnected || !f.matches('.lyfs,#nxVp')) return;
  const setLoop = r => { LOOP = r ? { a: r[0], b: r[1] } : { a: null, b: null }; loopUi(); };
  const hd = { 'Content-Type': 'application/json', ...(IS_OWNER ? { Authorization: 'Bearer ' + store.get('insights:key') } : {}) };
  // 接口：4xx 也有 { ok:false, e } ，网络断了 / 服务端出错才抛
  const call = async (u, o) => { const r = await (o ? fetch(API_BASE + u, { method: 'POST', headers: hd, body: JSON.stringify({ slug: S.slug, k: WK, lid, ...o }) }) : fetch(API_BASE + u + '?s=' + S.slug + '&k=' + encodeURIComponent(WK), { headers: IS_OWNER ? { Authorization: hd.Authorization } : {}, cache: 'no-store' })); if (r.status >= 500 || r.status === 429) throw new Error('net'); return r.json(); };
  const box = f.querySelector('.plyrs'); if (!box) return; const vb = f.querySelector('.pvp'); if (vb) vb.remove();
  f._vp = window.cuVP({ owner: IS_OWNER, call, upload: clipSend, clipErr, clipUrl: id => API_BASE + '/clip?id=' + id, hud, onstate: v => { VP = v; vpUi(); }, host: f, box, slug: S.slug, lines: LYR.lines, off: lyrOff, dur, audio: a, seek, time: curTime, setLoop, comment: i => lyrNote(LYR.lines[i]), play: () => { if (a.paused && !$('#play').disabled) a.play().catch(() => {}); } });
}
// 全屏播放（照 Samply）：大封面 + 版本切换 + 滚动波形（播放头固定在中间，左右拖动找位置）+ Lossless + 「在 0:41 写评论」
// 审听页里点封面或底部悬浮条进来；⌄ 或往下滑回到审听页，播放不中断
// 手机全屏页背景：封面糊成色块，两层慢慢反着转。只在打开时糊一次，之后只转，不逐帧重算
function plBg(f, url) {
  if (!url) return; const im = new Image();
  im.onload = () => { const box = f.querySelector('.fbg'); if (!box || !im.width) return;
    const bake = crop => { let n = 12, c = document.createElement('canvas'), g; c.width = c.height = n; g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
      const m = Math.min(im.width, im.height) * crop; g.drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, n, n);
      while (n < 192) { n *= 2; const b = document.createElement('canvas'); b.width = b.height = n; g = b.getContext('2d'); g.drawImage(c, 0, 0, n, n); g.globalAlpha = .5; const o = n / 24; [[o, 0], [-o, 0], [0, o], [0, -o]].forEach(p => g.drawImage(c, p[0], p[1], n, n)); c = b; }
      return c; };
    const a1 = bake(1), a2 = bake(.6), g = a2.getContext('2d'), n = a2.width, k = g.createRadialGradient(n / 2, n / 2, n * .12, n / 2, n / 2, n / 2); k.addColorStop(0, '#000'); k.addColorStop(1, 'transparent');
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.fillStyle = k; g.fillRect(0, 0, n, n);
    a1.className = 'fb1'; a2.className = 'fb2'; box.style.backgroundImage = 'none'; box.append(a1, a2); box.classList.add('mv'); };
  im.src = url;
}
function playFull() {
  if ($('#plfs') || $('#lyfs')) return;
  const f = document.createElement('div'); f.className = 'lyfs plfs notrk'; f.id = 'plfs';
  const cvu = S.cover ? API_BASE + S.cover : '';
  // 有带时间的歌词：宽屏放在右边一栏；手机上和封面二选一（右上角「歌词 / 封面」切换，默认歌词，记在本机）
  const LL = miniHasLyr() ? LYR.lines : null;
  // 引导：前 3 次打开，波形上提示「左右拖动」，版本行下面一行说明；拖过一次就不再提示
  const tipN = +(store.get('review:plfsTip') || 0), tip = tipN < 3; store.set('review:plfsTip', String(tipN + 1));
  if (LL) f.classList.add('hasly'); if (LL && store.get('review:plly') !== '0') f.classList.add('showly');
  f.innerHTML = `<div class="fbg"${cvu ? ` style="background-image:url('${cvu}')"` : ''}></div>
    <div class="fhd"><button class="fx press" aria-label="收起"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button><div><b>${esc(S.title)}</b><span>${esc(S.artist || '')}</span></div>${LL ? '<button class="ply press" id="ply"></button>' : ''}<button class="fup press" hidden aria-label="下一首"><i>下一首</i><b></b><svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5.5v13c0 .8.9 1.3 1.5.8l8.7-6.3c.6-.4.6-1.4 0-1.8L5.5 4.8C4.9 4.3 4 4.8 4 5.5z"/></svg></button></div>
    <div class="pbody"><div class="pcol"><div class="pcv"${cvu ? ` style="background-image:url('${cvu}')"` : ''}></div>
    ${LL ? `<div class="lyrs plyrs"><div class="lyin">${lyrRows(LL)}</div></div>` : ''}
    <div class="pvs" id="pvs"></div>${tip && V.length > 1 ? '<div class="phint">点版本切换，接着当前位置播放</div>' : ''}
    <div class="pwv"><canvas></canvas>${tip ? '<div class="pdrag"><svg viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/></svg>左右拖动波形找位置</div>' : ''}</div>
    <div class="ptm"><span class="pc">0:00</span><span class="pm"></span><span class="pr"></span></div>
    <div class="pct"><button class="fsk fpv press" aria-label="上一首" disabled><svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5.5v13c0 .8-.9 1.3-1.5.8L9.8 13c-.6-.4-.6-1.4 0-1.8l8.7-6.4c.6-.5 1.5 0 1.5.7z"/></svg></button><button class="pbk press" aria-label="后退 5 秒"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/><text x="12" y="15.5" text-anchor="middle" font-size="7.5" fill="currentColor" stroke="none" font-weight="700">5</text></svg></button>
      <button class="fpl press" aria-label="播放 / 暂停"><svg class="pl" viewBox="0 0 24 24"><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.6-6.8c.6-.4.6-1.4 0-1.8L9.6 4.3C8.9 3.9 8 4.4 8 5.2z"/></svg><svg class="pa" viewBox="0 0 24 24"><rect x="6" y="4.5" width="4.2" height="15" rx="1.3"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.3"/></svg></button>
      <button class="pfw press" aria-label="前进 5 秒"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v4.5h-4.5"/><text x="12" y="15.5" text-anchor="middle" font-size="7.5" fill="currentColor" stroke="none" font-weight="700">5</text></svg></button><button class="fsk fnx press" aria-label="下一首" disabled><svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5.5v13c0 .8.9 1.3 1.5.8l8.7-6.3c.6-.4.6-1.4 0-1.8L5.5 4.8C4.9 4.3 4 4.8 4 5.5z"/></svg></button></div>
    <button class="pcm press" id="pcm">写评论</button></div></div>`;
  document.body.appendChild(f); document.documentElement.classList.add('lyfs-on');
  if (LL && LL.some(x => x.w)) { const tb = document.createElement('button'); tb.className = 'ptu press'; tb.textContent = '修音'; tb.setAttribute('aria-label', '修音模式：点歌词里的字标出问题'); const hd = f.querySelector('.fhd'), py = hd.querySelector('.ply'); hd.insertBefore(tb, py); tb.onclick = () => { if (!a.paused) a.pause(); tuneOpen(); }; }
  // 人声制作单：有单子就直接长在歌词里；还没有单子时，只有你的设备多一个「制作单」按钮用来开始
  if (LL && vpCan() && !vpAuto() && !vpPane()) { const vb = document.createElement('button'); vb.className = 'pcm pvp press'; vb.textContent = '制作单'; const pc = f.querySelector('#pcm'), rw = document.createElement('div'); rw.className = 'pcr'; pc.before(rw); rw.append(vb, pc); vb.onclick = () => { if (!f.classList.contains('showly')) $('#ply').click(); vpOpen(f, true); }; }
  if (LL) { lyrBind(f, LL); const ply = $('#ply'), lyUi = () => { ply.textContent = f.classList.contains('showly') ? '封面' : '歌词'; };
    lyUi(); ply.onclick = () => { f.classList.toggle('showly'); store.set('review:plly', f.classList.contains('showly') ? '1' : '0'); lyrIdx = -2; lyrStep(true); lyUi(); if (f._vp) f._vp.show(); }; if (vpAuto()) vpOpen(f); }
  // 版本：当前阶段的版本一排（并列备选显示成 12A 12B），点了直接切，接着原位置播
  const vers = () => { const st = stageOf(cur), list = V.map((v, i) => i).filter(i => stageOf(V[i]) === st).slice(-6);
    $('#pvs').innerHTML = (STAGE[st] ? '<span>' + STAGE[st] + '</span>' : '') + list.map(i => `<button class="press${i === vi ? ' on' : ''}" data-i="${i}">${esc(vlab(V[i]))}</button>`).join(''); };
  vers(); const onVer = () => vers(); addEventListener('cu-ver', onVer);
  $('#pvs').onclick = e => { const b = e.target.closest('button'); if (b) switchTo(+b.dataset.i); };
  f.querySelector('.fpl').onclick = toggle;
  f.querySelector('.fpv').onclick = () => { if (curTime() > 3) seek(0); else goTrack(-1, true); };   // 放了 3 秒以上：回到这首开头
  f.querySelector('.fnx').onclick = f.querySelector('.fup').onclick = () => goTrack(1, true);
  fsNav();
  f.querySelector('.pbk').onclick = () => seek(curTime() - 5);
  f.querySelector('.pfw').onclick = () => seek(curTime() + 5);
  // 写评论：暂停、把时间点锁在现在，回到审听页的评论框
  f.querySelector('#pcm').onclick = () => {
    if (!a.paused) a.pause(); const t = Math.floor(curTime());
    if (noTime) { noTime = false; $('#stamp').classList.remove('off'); }
    locked = t; lockedE = t; ePin = false; $('#stamp').classList.add('locked'); endUi();
    close(); setTimeout(() => { txt.scrollIntoView({ block: 'center' }); txt.focus(); }, 380); };
  // 滚动波形：每秒 12 像素，播放头固定在正中；左右拖 = 前后找位置
  const wv = f.querySelector('.pwv'), c = wv.querySelector('canvas'), g = c.getContext('2d'), PPS = 12;
  let dg = null;
  // 手机版面：看封面时整首波形一次看全；看歌词时只显示附近一段，跟着歌曲滚动。切换时波形放大 / 缩小过去
  if (napp()) plBg(f, cvu);
  let zm = -1, zt = 0;
  const FWx = () => napp() && !f.classList.contains('showly'), fwAt = e => { const r = c.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * dur(); };
  wv.addEventListener('pointerdown', e => { dg = { x: e.clientX, t: curTime(), moved: false }; wv.setPointerCapture(e.pointerId); if (FWx()) { dg.moved = true; scrubTo(fwAt(e)); } });
  wv.addEventListener('pointermove', e => { if (!dg) return; if (FWx()) return scrubTo(fwAt(e)); const dx = e.clientX - dg.x; if (Math.abs(dx) > 3) { dg.moved = true; const h = wv.querySelector('.pdrag'); if (h) { h.remove(); store.set('review:plfsTip', '9'); } } if (dg.moved) scrubTo(dg.t - dx / PPS); });
  const up = e => { if (dg && !dg.moved && napp() && e.type === 'pointerup') { const r = c.getBoundingClientRect(); dg.moved = true; scrubTo(Math.max(0, Math.min(dur(), dg.t + (e.clientX - r.left - r.width / 2) / PPS))); } if (dg) scrubEnd(e.type === 'pointerup'); dg = null; }; wv.addEventListener('pointerup', up); wv.addEventListener('pointercancel', up);
  // 往下滑收起
  let sy = null; f.querySelector('.fhd').addEventListener('touchstart', e => { sy = e.touches[0].clientY; }, { passive: true });
  f.querySelector('.pcv').addEventListener('touchstart', e => { sy = e.touches[0].clientY; }, { passive: true });
  f.addEventListener('touchend', e => { if (sy !== null && e.changedTouches[0].clientY - sy > 90) close(); sy = null; });
  let raf = 0;
  const frame = () => {
    const dpr = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const d = dur() || 1, tt = curTime(), mid = (h - 10) / 2, bw = 2.5, step = 5, n = P.length;
    // 竖条钉在时间上（每 step/PPS 秒一根），整条波形随播放平移；以前钉在屏幕上、只变高度，看起来像在「沸腾」
    const z1 = FWx() ? 0 : 1, nw = performance.now(); if (zm < 0 || matchMedia('(prefers-reduced-motion:reduce)').matches) zm = z1; else if (zm !== z1) { zm += (z1 - zm) * (1 - Math.exp(-Math.min(64, nw - zt) / 80)); if (Math.abs(z1 - zm) < .002) zm = z1; } zt = nw;
    const W = w - bw, hf = W / 2 / PPS, v0 = (tt - hf) * zm, v1 = d + (tt + hf - d) * zm, X = t => bw / 2 + (t - v0) / (v1 - v0) * W, ts = zm ? step * (v1 - v0) / W : d / Math.max(1, Math.floor(W / step)), k0 = Math.max(0, Math.floor(v0 / ts)), k1 = Math.ceil(v1 / ts);
    for (let k = k0; k <= k1; k++) {
      const t = k * ts; if (t > d + .001) break; const x = X(t);
      const fi = t / d * (n - 1), i = Math.floor(fi), u = fi - i, v = (P[i] || 0) * (1 - u) + (P[Math.min(n - 1, i + 1)] || 0) * u, bh = Math.max(2, v * (h - 14));
      g.fillStyle = t <= tt ? '#ecebe8' : 'rgba(236,235,232,.32)'; g.beginPath(); g.roundRect ? g.roundRect(x - bw / 2, mid - bh / 2, bw, bh, bw / 2) : g.rect(x - bw / 2, mid - bh / 2, bw, bh); g.fill();
    }
    const dot = (t, col, r) => { const x = X(t); if (x < -4 || x > w + 4) return; g.fillStyle = col; g.beginPath(); g.arc(x, h - 3, r, 0, 7); g.fill(); };
    (f._vpt || []).forEach(r => { const x1 = X(r[0]), x2 = X(r[1]); if (x2 < 0 || x1 > w) return; g.fillStyle = 'rgba(236,235,232,.6)'; g.fillRect(x1, h - 4, Math.max(3, x2 - x1), 2); });   // 制作单标过的段落
    notes.forEach(o => { if (!o.nt) dot(o.t, 'rgba(236,235,232,.9)', 2.5); });
    if (!IS_OWNER && ONOTES.length) ONOTES.forEach(o => { if (o.ver === cur.ver) dot(o.t, '#3f8a68', 3); });
    if (zm) { g.globalAlpha = zm; g.fillStyle = '#fff'; g.fillRect(w / 2 - 1, 0, 2, h - 9); g.beginPath(); g.arc(w / 2, 3, 3.5, 0, 7); g.fill(); g.globalAlpha = 1; }
    const tx = fmt(tt); if (f._t !== tx) { f._t = tx; f.querySelector('.pc').textContent = tx; f.querySelector('.pr').textContent = '-' + fmt(d - tt); $('#pcm').textContent = '在 ' + tx + ' 写评论'; }
    const ll = /wav|flac|alac/.test(cur.mime || ''), pk = partAt(tt), mt = ll ? '<svg viewBox="0 0 16 12"><path d="M1 6h1.5M4 3.5v5M6.5 1v10M9 3v6M11.5 4.5v3M14 6h1"/></svg>Lossless' + (WFMT[vi] ? '<i>' + WFMT[vi].bits + '-bit · ' + (WFMT[vi].rate / 1000).toFixed(WFMT[vi].rate % 1000 ? 1 : 0) + ' kHz</i>' : '') : pk >= 0 ? esc(PARTS[pk].n) : '';
    if (f._m !== mt) { f._m = mt; const el = f.querySelector('.pm'); el.innerHTML = mt; el.classList.toggle('ll', ll); }
    const pl = !a.paused; if (f._p !== pl) { f._p = pl; f.classList.toggle('playing', pl); }
    raf = requestAnimationFrame(frame);
  };
  const close = () => { if (f._vp) f._vp.close(); cancelAnimationFrame(raf); removeEventListener('cu-ver', onVer); document.removeEventListener('keydown', f._key);
    f.classList.remove('in'); document.documentElement.classList.remove('lyfs-on', 'lyfs-done'); setTimeout(() => f.remove(), 450); };
  f.querySelector('.fx').onclick = close; f._close = close;
  f._key = e => { if (e.key === 'Escape') close(); }; document.addEventListener('keydown', f._key);
  requestAnimationFrame(() => { f.classList.add('in'); frame(); lyrIdx = -2; try { lyrStep(true); } catch (e) {} });
  setTimeout(() => { if ($('#plfs') === f && f.classList.contains('in')) document.documentElement.classList.add('lyfs-done'); }, 380);
}
{ const art = document.querySelector('#app .head .art'); if (art) { art.classList.add('canfs'); art.setAttribute('role', 'button'); art.setAttribute('aria-label', '全屏播放'); art.addEventListener('click', playFull);
  // 入口引导：前 3 次打开页面，封面旁边冒一个「点封面全屏播放」，8 秒后收起；点过一次全屏就不再出现
  const n = +(store.get('review:fsEntry') || 0); if (!IS_OWNER && n < 3 && !store.get('review:plfsTip')) { store.set('review:fsEntry', String(n + 1));
    const t = document.createElement('span'); t.className = 'fstip'; t.textContent = '点封面全屏播放'; art.appendChild(t); setTimeout(() => t.remove(), 8000); } } }
function lyrFullClose() {
  const f = $('#lyfs'); if (!f) return; document.removeEventListener('keydown', f._key);
  f.classList.remove('in'); document.documentElement.classList.remove('lyfs-on', 'lyfs-done'); setTimeout(() => { f.remove(); lyrIdx = -2; lyrStep(true); }, 500);   // 回到页面：外面那份歌词对齐到当前句
}
async function lyrSeal(obj) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(store.get(PW_KEY) || OPEN), 'PBKDF2', false, ['deriveKey']);
  const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: ub64(S.salt), iterations: S.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(obj))));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return b64eL(out);
}
// 你的设备：歌词编辑面板（停在页面底部，不挡播放器）
function lyrEdit() {
  if ($('#lyre')) return;
  let lines = (LYR && LYR.lines || []).map(x => ({ ...x })), off = { ...((LYR && LYR.off) || {}) }, tap = false, ptr = 0;
  const p = document.createElement('div'); p.className = 'lyre'; p.id = 'lyre';
  p.innerHTML = `<div class="lyh"><b>歌词</b><span id="lyHint">粘贴歌词，一行一句</span><button class="press" id="lyX">关闭</button></div>
    <textarea id="lyTx" placeholder="把歌词粘贴进来，一行一句（空行会去掉）"></textarea>
    <div class="lyl" id="lyL"></div>
    <div class="lyb"><button class="press" id="lyAuto" hidden>自动对齐…</button><input type="file" id="lyFile" accept="audio/*,.wav,.aif,.aiff,.m4a,.mp3" hidden><button class="press go" id="lyTap">开始打点</button><button class="press" id="lyNext" hidden>下一句 · 空格</button><button class="press" id="lyUndo" hidden>撤销</button>
      <label>这一版整体偏移<input id="lyOff" type="number" step="0.1" value="${off[cur.ver] || 0}">秒</label><span class="sp"></span><button class="press" id="lyDl">下载 LRC</button><button class="press" id="lyClr">清空</button><button class="press go" id="lySave">保存</button></div>`;
  document.body.appendChild(p);
  const tx = $('#lyTx'), list = $('#lyL'), hint = t => { $('#lyHint').textContent = t; };
  tx.value = lyrToText(lines);
  // 客户发来的歌词常夹着段落标记和制作备注，贴进来就整理（lyrClean）
  const tidy = () => { const c = lyrClean(tx.value, S.title); if (c === tx.value) return false; tx.value = c; tx.oninput(); return true; };
  tx.addEventListener('paste', () => setTimeout(() => { if (tidy()) hint('已整理：段落标记和和声备注保留，「同上」「*2」已展开'); }, 0));
  const parse = () => { const rows = lyrFromText(tx.value);
    lines = rows.map(({ x, ...m }, i) => ({ x, ...m, t: lines[i] && lines[i].x === x ? lines[i].t : (lines[i] ? lines[i].t : null), ...(lines[i] && lines[i].x === x && lines[i].w ? { w: lines[i].w } : {}) })); draw(); };
  const draw = () => { list.innerHTML = lines.map((x, i) => `<div class="lr${tap && i === ptr ? ' cur' : ''}" data-i="${i}"><button class="lt press" title="设成现在的播放位置">${x.t == null ? '—' : fmt(x.t) + '.' + (Math.round(x.t * 10) % 10)}</button><button class="lm press" data-d="-0.1">−</button><button class="lm press" data-d="0.1">＋</button><span>${x.h ? `<small>【${esc(x.h)}】</small> ` : ''}${esc(x.x)}${x.n ? ` <small>（${esc(x.n)}）</small>` : ''}</span></div>`).join('');
    list.querySelectorAll('.lr').forEach(r => { const i = +r.dataset.i;
      r.querySelector('.lt').onclick = () => { lines[i].t = Math.round(curTime() * 10) / 10; draw(); };
      r.querySelectorAll('.lm').forEach(b => b.onclick = () => { if (lines[i].t == null) return; lines[i].t = Math.max(0, Math.round((lines[i].t + +b.dataset.d) * 10) / 10); seek(lines[i].t); draw(); });
      r.querySelector('span').onclick = () => { if (lines[i].t != null) seek(lines[i].t); }; });
    const c = list.querySelector('.lr.cur'); if (c) c.scrollIntoView({ block: 'nearest' }); };
  // 贴进来的是 LRC（[01:23.45]歌词，本地「对齐歌词」工具的输出）：时间直接填上，文本框里只留歌词
  tx.oninput = () => { const R = /^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/, rows = tx.value.split('\n').map(x => x.trim()).filter(Boolean);
    if (rows.length && rows.filter(x => R.test(x)).length >= rows.length / 2) {
      let h = ''; lines = rows.flatMap(x => { const m = R.exec(x), v = m ? m[3] : x, o = lyrFromText(v)[0];
        if (!o) { h = (/^【([^】]*)】$/.exec(v) || [])[1] || h; return []; }   // 段落行挂到下一句，不单独占一行
        const r = { ...o, ...(h ? { h } : {}), t: m ? Math.round((+m[1] * 60 + +m[2]) * 10) / 10 : null }; h = ''; return [r]; });
      tx.value = lyrToText(lines); draw(); preview(); hint('已按 LRC 填好 ' + lines.filter(x => x.t != null).length + ' 句时间，边听边检查'); return; }
    parse(); };
  const preview = () => { LYR = { lines, off }; lyrDraw(); };
  const next = () => { if (!tap || ptr >= lines.length) return; lines[ptr].t = Math.max(0, Math.round((curTime() - 0.15) * 10) / 10); ptr++; draw(); preview();   // 按键比开口晚一点：往前补 0.15 秒
    if (ptr >= lines.length) { setTap(false); hint('打完了，检查一下再保存'); } else hint('第 ' + (ptr + 1) + ' / ' + lines.length + ' 句：唱到就按空格'); };
  const setTap = on => { tap = on; $('#lyTap').textContent = on ? '停止打点' : '开始打点'; $('#lyNext').hidden = $('#lyUndo').hidden = !on; tx.disabled = on; p.classList.toggle('tapping', on); draw(); };
  const key = e => { if (!tap) return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); next(); } if (e.code === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); $('#lyUndo').click(); } };
  document.addEventListener('keydown', key, true);
  $('#lyTap').onclick = () => { if (tap) return setTap(false); parse(); if (!lines.length) return hint('先把歌词粘贴进来');
    ptr = Math.max(0, lines.findIndex(x => x.t == null)); if (ptr === 0 || lines.every(x => x.t != null)) { ptr = 0; lines.forEach(x => { x.t = null; }); seek(0); }
    else seek(Math.max(0, lines[ptr - 1].t - 2));   // 接着上次没打完的地方：从上一句前 2 秒开始
    setTap(true); hint('第 ' + (ptr + 1) + ' / ' + lines.length + ' 句：唱到就按空格'); if (a.paused) a.play(); };
  $('#lyNext').onclick = next;
  // 自动对齐：只有这台 Mac 上开着本机对齐服务（tools/lyrics-align）才出现。选 / 拖一个纯 vox，回来的 LRC 直接填进去
  const AL = 'http://127.0.0.1:47821';
  fetch(AL + '/ping', { signal: AbortSignal.timeout(1500) }).then(r => r.json()).then(j => { if (j.ok && $('#lyAuto')) $('#lyAuto').hidden = false; }).catch(() => {});
  const auto = async f => {
    if (!f) return; parse();
    // 之前就贴好 / 存过的歌词里可能还留着原始标记：对齐前再整理一次
    tidy();
    if (!lines.length) return hint('先把歌词粘贴进来，再选纯 vox');
    const b = $('#lyAuto'); b.disabled = true; b.textContent = '对齐中…'; hint('正在听「' + f.name + '」，3 分钟的歌大约 30 秒，中韩混唱约 1 分钟');
    try {
      const r = await fetch(AL + '/align?l=' + encodeURIComponent(lines.map(x => x.x).join('\n')), { method: 'POST', headers: { 'X-Ext': (f.name.split('.').pop() || 'wav').toLowerCase() }, body: f });
      const j = await r.json(); if (!j.ok) throw new Error(j.e || '没对齐成功');
      const src = lines; tx.value = j.lrc; tx.oninput(); lyrRemark(src, lines); tx.value = lyrToText(lines); draw(); preview();
      // 逐字时间：转成「距这句开头」存（之后微调这句的时间，字跟着一起动）
      if (j.words) { lines.forEach((x, i) => { const w = j.words[i]; if (w && x.t != null) x.w = w.map(u => [u[0], Math.max(0, Math.round((u[1] - x.t) * 100) / 100), Math.round((u[2] - u[1]) * 100) / 100]); else delete x.w; }); preview(); }
      hint((j.extra && j.extra.length ? '有歌词里没写的声音：' + j.extra.map(e => fmt(e[0])).join('、') + '。' : '') + (j.words ? '已带逐字时间。' : '这首没算出逐字时间，只有整句。') + '对上 ' + Math.round(j.rate * 100) + '% 的字' + (j.weak.length ? '，第 ' + j.weak.join('、') + ' 句没怎么对上，重点检查' : '，边听边检查一遍再保存'));
    } catch (e) { hint('自动对齐没成：' + (e.message || '本机服务没开')); }
    b.disabled = false; b.textContent = '自动对齐…'; };
  $('#lyAuto').onclick = () => $('#lyFile').click();
  $('#lyFile').onchange = e => { auto(e.target.files[0]); e.target.value = ''; };
  // 拖到面板上的音频是给对齐用的，不当成新版本上传
  ['dragenter', 'dragover'].forEach(ev => p.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); }));
  p.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); if ($('#lyAuto').hidden) return hint('本机对齐服务没开：双击 tools/lyrics-align/安装歌词对齐服务.command'); auto(e.dataTransfer.files[0]); });
  $('#lyUndo').onclick = () => { if (ptr > 0) { ptr--; lines[ptr].t = null; seek(Math.max(0, (ptr > 0 ? lines[ptr - 1].t : 0) || 0)); draw(); preview(); } };
  $('#lyOff').oninput = e => { const v = Math.round((+e.target.value || 0) * 10) / 10; if (v) off[cur.ver] = v; else delete off[cur.ver]; preview(); };
  // 下载 LRC：按当前版本的整体偏移算时间；没打点的句子跳过
  $('#lyDl').onclick = () => { parse(); const o = +off[cur.ver] || 0, T = lines.filter(x => x.t != null);
    if (!T.length) return hint('还没有打点的句子，先打点或自动对齐');
    const ts = t => { const cs = Math.round(Math.max(0, t + o) * 100), m = Math.floor(cs / 6000), c = cs % 6000; return '[' + String(m).padStart(2, '0') + ':' + String(Math.floor(c / 100)).padStart(2, '0') + '.' + String(c % 100).padStart(2, '0') + ']'; };
    const txt = ['[ti:' + S.title + ']', S.artist ? '[ar:' + S.artist + ']' : '', ...T.map(x => ts(x.t) + x.x)].filter(Boolean).join('\n') + '\n';
    const u = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })), el = document.createElement('a');
    el.href = u; el.download = (S.title || 'lyrics').replace(/[\\/:*?"<>|]/g, '_') + '.lrc'; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
    hint('已下载 ' + T.length + ' 句' + (T.length < lines.length ? '（' + (lines.length - T.length) + ' 句没打点，没写进去）' : '')); };
  $('#lyClr').onclick = () => { if (!confirm('清空这首歌的歌词？')) return; tx.value = ''; lines = []; draw(); };
  const close = () => { document.removeEventListener('keydown', key, true); p.remove(); };
  $('#lyX').onclick = () => { close(); lyrInit(KEY); };   // 没保存就关：回到存过的歌词
  $('#lySave').onclick = async () => { parse(); setTap(false);
    try { const ly = lines.length ? await lyrSeal({ lines, off }) : '';
      const r = await fetch(API_BASE + '/radm/meta', { method: 'POST', headers: { Authorization: 'Bearer ' + store.get('insights:key'), 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: S.slug, lyrics: ly }) });
      if (!(await r.json()).ok) throw 0; S.lyrics = ly; LYR = lines.length ? { lines, off } : null; close(); lyrDraw(); hud(lines.length ? '歌词已保存，客户那边同步显示' : '歌词已清空'); }
    catch (e) { hint('没保存上，检查网络再试'); } };
  draw();
}
if (IS_OWNER) { const b = $('#ownLyr'); if (b) b.onclick = lyrEdit; }
let tries = [...new Set([S.auto, saved, (() => { try { return history.state && history.state.cupw; } catch (e) { return ''; } })(), PJ_KEY && store.get(PJ_KEY), PJ_KEY && store.get(PJ_KEY + ':last')].filter(Boolean))];   // S.auto：申请制项目批准后服务端给的密码
if (S.open || (S.project && S.project.open && S.project.wrap && !saved)) tryUnlock('', false);   // 不设密码：直接进
else if (tries.length) tryUnlock(tries.shift(), false);
else { noQuick(); setTimeout(focusPin, 300); }
try { ovUi(); } catch (e) {}   // 进页面就把「发送给刀大厨」画出来（没内容时灰着），不用等客户先打字
// 客户视角：右上角一个小按钮，点一下整页按客户看到的样子重载（看不到你的控制、隐藏的版本和待确认的版本；不记收听、不发提醒）；再点退出
try {
  if (IS_OWNER || CV) {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'cvBtn'; b.className = CV ? 'on' : '';
    b.textContent = CV ? '客户视角中 · 点此退出' : '客户视角'; b.title = CV ? '退出，回到你自己的视图' : '看看客户打开这个页面是什么样（不会留下记录）';
    b.onclick = () => { try { CV ? sessionStorage.removeItem('review:cv') : sessionStorage.setItem('review:cv', '1'); } catch (e) {} try { window.top.location.reload(); } catch (e) { location.reload(); } };
    document.documentElement.appendChild(b);
  }
} catch (e) {}

/* ───────── 参考曲目：客户每首最多加 3 首（网易云分享链接 / 别的链接 / 直接写歌名）+ 想参考的地方；你的设备能看到、能删 ───────── */
let REFS = Array.isArray(S.refs) ? S.refs.slice(0, 3) : [];
const REF_SRC = [[/(^|\.)(163cn\.tv|music\.163\.com|163\.com)$/, '网易云'], [/(^|\.)y\.qq\.com$|(^|\.)qq\.com$/, 'QQ 音乐'], [/(^|\.)spotify\.(com|link)$/, 'Spotify'], [/(^|\.)music\.apple\.com$/, 'Apple Music'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'], [/(^|\.)(bilibili\.com|b23\.tv)$/, 'B 站'], [/(^|\.)kugou\.com$/, '酷狗'], [/(^|\.)(douyin\.com|iesdouyin\.com)$/, '抖音']];
const refSrc = u => { try { const h = new URL(u).hostname.replace(/^www\./, ''); const m = REF_SRC.find(x => x[0].test(h)); return m ? m[1] : h; } catch (e) { return ''; } };
// 网易云分享文字：「分享XX的单曲《歌名》: https://163cn.tv/xxx (来自@网易云音乐)」→ 链接 + 「歌名 - XX」
function refParse(s) {
  s = String(s || '').trim(); const m = /https?:\/\/[^\s<>"'()（）]+/i.exec(s), u = m ? m[0].replace(/[，。,.;；!！]+$/, '') : '';
  const q = /《([^》]{1,60})》/.exec(s), ar = /分享(.{1,30}?)的(?:单曲|歌曲|音乐)/.exec(s);
  let t = q ? q[1] + (ar ? ' - ' + ar[1] : '') : '';
  if (!t) { const rest = (m ? s.replace(m[0], '') : s).replace(/[（(]来自@?[^)）]*[)）]/g, '').replace(/^[\s:：]+|[\s:：]+$/g, ''); if (rest.length <= 80 && !/^https?:/i.test(rest)) t = rest; }
  return { u, t: t.slice(0, 80) };
}
const refCan = () => !!(WK || IS_OWNER) && !S.helper;
function refsUi(anim) {
  const box = $('#refs'); if (!box) return;
  if (!REFS.length && !refCan()) { box.hidden = true; return; }
  box.hidden = false;
  const open = box.querySelector('.rfform') && !box.querySelector('.rfform').hidden;
  box.innerHTML = '<div class="sect">参考曲目<span class="r">' + (REFS.length ? REFS.length + ' / 3' : '最多 3 首') + '</span></div>'
    + '<div class="rflist">' + REFS.map((r, i) => {
      const src = r.u ? refSrc(r.u) : '', name = r.t || (src ? src + ' 链接' : '参考曲目');
      return '<div class="rfi' + (anim === r.id ? ' rfin' : '') + '" data-id="' + esc(r.id) + '"><span class="rfn">' + (i + 1) + '</span><div class="rfb">'
        + '<div class="rft">' + (r.u ? '<a href="' + esc(r.u) + '" target="_blank" rel="noopener">' + esc(name) + '<svg viewBox="0 0 24 24"><path d="M9 6h9v9M18 6 7 17"/></svg></a>' : '<b>' + esc(name) + '</b>') + '</div>'
        + (r.n ? '<div class="rfd">' + esc(r.n) + '</div>' : '')
        + '<div class="rfm">' + [src, r.who && r.who !== '歌手' ? r.who : '', r.ts ? new Date(r.ts).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }) : ''].filter(Boolean).map(esc).join(' · ') + '</div></div>'
        + (refCan() ? '<button type="button" class="rfx press" aria-label="删除这首参考">×</button>' : '') + '</div>'; }).join('') + '</div>'
    + (refCan() && REFS.length < 3 ? '<button type="button" class="rfadd press"' + (open ? ' hidden' : '') + '>＋ 添加参考曲目</button>'
      + '<div class="rfform"' + (open ? '' : ' hidden') + '><input class="rfu" type="text" inputmode="url" autocomplete="off" placeholder="粘贴网易云分享链接，或直接写歌名">'
      + '<div class="rfpv" hidden></div>'
      + '<textarea class="rfnote" rows="2" maxlength="300" placeholder="想参考哪里（可选），例如：副歌人声的空间感"></textarea>'
      + '<div class="rfbtn"><button type="button" class="rfcancel press">取消</button><button type="button" class="rfok press" disabled>添加</button></div></div>' : '');
  const f = box.querySelector('.rfform');
  box.querySelectorAll('.rfx').forEach(b => b.onclick = () => refDel(b.closest('.rfi')));
  if (!f) return;
  const inp = f.querySelector('.rfu'), pv = f.querySelector('.rfpv'), ok = f.querySelector('.rfok'), note = f.querySelector('.rfnote');
  const upd = () => { const p = refParse(inp.value); ok.disabled = !(p.u || p.t);
    pv.hidden = !(p.u || p.t); pv.innerHTML = p.u || p.t ? (p.u ? '<i>' + esc(refSrc(p.u)) + '</i>' : '') + '<span>' + esc(p.t || '歌名会显示成链接') + '</span>' : ''; };
  inp.addEventListener('input', upd); note.addEventListener('input', () => grow(note));
  box.querySelector('.rfadd').onclick = e => { e.currentTarget.hidden = true; f.hidden = false; f.classList.add('rfin'); inp.focus(); };
  f.querySelector('.rfcancel').onclick = () => { f.hidden = true; inp.value = ''; note.value = ''; upd(); box.querySelector('.rfadd').hidden = false; };
  ok.onclick = async () => { const p = refParse(inp.value); if (!(p.u || p.t) || ok.dataset.busy) return; ok.dataset.busy = '1'; ok.textContent = '添加中…';
    const j = await refPost({ act: 'add', u: p.u, t: p.t, n: note.value.trim() });
    ok.dataset.busy = ''; ok.textContent = '添加';
    if (!j || !j.ok) { hud(j && j.e === 'full' ? '最多 3 首参考曲目' : '没添加成功，检查网络再试'); if (j && j.refs) { REFS = j.refs; refsUi(); } return; }
    const nw = j.refs.find(x => !REFS.some(y => y.id === x.id)); REFS = j.refs; f.hidden = true; refsUi(nw && nw.id); hud(IS_OWNER ? '已添加' : '已添加，刀大厨会收到提醒'); };
}
async function refPost(o) {
  try { const hd = { 'Content-Type': 'application/json' }; if (IS_OWNER) hd.Authorization = 'Bearer ' + store.get('insights:key');
    return await (await fetch(API_BASE + '/rref', { method: 'POST', headers: hd, body: JSON.stringify({ slug: S.slug, k: WK, lid, ...o }) })).json(); } catch (e) { return null; }
}
async function refDel(row) {
  if (!row || row.dataset.busy) return; const id = row.dataset.id; row.dataset.busy = '1'; row.classList.add('rfbusy');
  const j = await refPost({ act: 'del', id });
  if (!j || !j.ok) { row.dataset.busy = ''; row.classList.remove('rfbusy'); hud('没删掉，检查网络再试'); return; }
  row.style.height = row.offsetHeight + 'px'; row.getBoundingClientRect(); row.classList.add('rfout');   // 收起高度再重画
  setTimeout(() => { REFS = j.refs; refsUi(); }, 300);
}
// 歌曲页使用统计（2026-12-27，他要的「客户到底有没有看歌词、平常点哪里」）：和 chefdao/ux.js 同一个接口、同一张表，页面名 s
// 只记固定的按钮名字和次数，不记按钮上的字、评论内容、歌词、名字、设备号；助理、客户视角、本地预览都不算
// 12-31 起自己的设备单独记在页面名 sme（他要按自己手机、电脑的实际点击排版面），不混进客户数据
// 「人次 …」每次打开最多记一次，除以 view 就是比例；「秒 …」是歌词真的在屏幕上的秒数
(() => {
  if ((ME && !IS_OWNER) || CV || S.helper || store.get('review:hp') || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  const NM = [
    ['.lc', '评论这一句'], ['.tu-add', '修音 添加'], ['.tu-tag', '修音 选标签'], ['.tune .tu-x', '修音 关闭'], ['.tu-w,.tu-no', '修音 点字'], ['.ptu', '打开修音'],
    ['.lph', '歌词 点段落'], ['.ln', '歌词 点一句'], ['.lyx', '歌词栏 开全屏'], ['#plyr', '播放器下的歌词条'], ['#ply', '全屏 切歌词封面'],
    ['#plfs .fx', '全屏 收起'], ['#plfs .fpl', '全屏 播放'], ['#plfs .pbk,#plfs .pfw', '全屏 前后5秒'], ['#plfs .fsk,#plfs .fup', '全屏 换歌'], ['#pvs button', '全屏 换版本'], ['#pcm', '全屏 写评论'], ['#plfs .pvp', '制作单'], ['#plfs .pwv', '全屏 拖波形'],
    ['#mpp', '悬浮条 播放'], ['#mbar', '悬浮条 进度'], ['#mini', '悬浮条 开全屏'], ['.head .art', '封面 开全屏'], ['.pjb', '回项目页'], ['#dlBtn', '下载'],
    ['.vcmp', '版本对比'], ['.vrow,#vlist [data-i]', '换版本'], ['.vsum,#vtog', '展开版本'], ['#play', '播放'], ['#back,#fwd', '前后5秒'], ['#rpt', '循环播放'], ['.pt', '点段落'], ['#wave', '点波形'],
    ['#nxVer', '版本键'], ['#nxSeg [data-p=pay]', '分页 费用'], ['#nxSeg button', '分页'], ['#nxGo', '通过/写完了'], ['#loud', '响度统一'], ['#abMix,#abRef', '混音和REF切换'], ['#refPick', '加REF'], ['#cmp', '对比上一版'], ['#loopBtn', '循环'], ['#snapBtn', '吸附'], ['#mstBtn', '数据'],
    ['#plist a,#plist button', '播放列表'], ['#fee button,#fee a', '费用'], ['#fnote summary', '定稿说明'], ['#txt', '点评论框'], ['#add', '发评论'], ['#clipB', '附录屏'], ['#chips button', '快捷评论'], ['#ovtags button', '整体感觉 标签'], ['#overall', '整体感觉 输入'], ['#ovsend', '整体感觉 发送'], ['#cta', '发送给刀大厨'], ['#meName', '我的名字'], ['#list button', '我的评论'], ['#nxSp', '进度卡'], ['#nxSm', '收款卡'], ['#nxMo', '更多'], ['#nxBk', '返回评价'], ['#nxSh .ok', '改进度 保存'], ['#cfb [data-a=reply]', '回复客户'], ['#cfb [data-a=st]', '评论状态'], ['#cfb .row .t', '客户评论 点时间'], ['#cfb button', '客户评论']
  ];
  const dev = matchMedia('(max-width:760px)').matches ? 'm' : 'd', once = new Set();
  let c = {}, sec = 0, last = Date.now(), first = true, seen = 0, t0 = Date.now();
  const add = (k, n = 1) => { c[k] = (c[k] || 0) + n; }, one = k => { if (!once.has(k)) { once.add(k); add('人次 ' + k); } };
  const front = () => { try { return !PRE && document.visibilityState === 'visible' && !(window.frameElement && window.frameElement.classList.contains('bg')); } catch (e) { return !PRE; } };
  const inApp = () => $('#app') && $('#app').classList.contains('in');   // 输对密码、看到内容才算
  document.addEventListener('click', e => { try {
    if (!front() || !inApp() || !e.target.closest) return;
    const o = IS_OWNER && e.target.closest('.own,.pendbar,.ols'); if (o) { const b = e.target.closest('button,a,summary'); if (b) add(o.matches('.ols') ? '管理 歌单' : ('管理 ' + (b.id || b.textContent.replace(/[^\u4e00-\u9fa5A-Za-z ]/g, '').trim().slice(0, 12)))); return; }
    const tb = IS_OWNER && e.target.closest('#nxSeg button'); if (tb) { add('分页 ' + tb.textContent.replace(/[^\u4e00-\u9fa5A-Za-z]/g, '')); return; }   // 自己的设备分开记是哪个分页
    const h = NM.find(x => e.target.closest(x[0])); if (!h) { const b = e.target.closest('button,a'); if (b) add('其他按钮'); return; }
    add(h[1]); if (/^歌词 |^歌词栏|歌词条|评论这一句|修音/.test(h[1])) one('点过歌词');
  } catch (x) {} }, true);
  // 自己的设备：电脑上多用键盘（空格、方向键、数字、回车发评论），不走点击，这里单独记
  if (IS_OWNER) document.addEventListener('keydown', e => { try {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || !front() || !inApp()) return;
    if (/TEXTAREA|INPUT|SELECT/.test(e.target.tagName)) { if (e.target.id === 'txt' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) add('键盘 发评论'); return; }
    const k = e.code === 'Space' ? '播放' : /^Arrow(Left|Right)$/.test(e.code) ? '前后5秒' : /^Digit[1-9]$/.test(e.code) ? '换版本' : e.code === 'KeyM' ? '打点' : e.code === 'KeyL' ? '循环' : e.code === 'KeyR' ? '混音和REF切换' : '';
    if (k) add('键盘 ' + k); } catch (x) {} }, true);
  const lyrOn = () => {   // 完整歌词只在全屏里（页面那一栏 12 月起不显示），打开了封面那面不算
    const f = $('#plfs'); if (f) { const b = f.querySelector('.plyrs'); return !!(b && b.getClientRects().length && +getComputedStyle(b).opacity > .05 && getComputedStyle(b).visibility !== 'hidden'); }
    return false;
  };
  const tick = () => { const n = Date.now(), d = Math.min(n - last, 3000) / 1000; last = n; if (!front() || !inApp()) return; sec += d;
    if (miniHasLyr()) one('有歌词'); if (!a.paused) one('播放过'); if ($('#plfs')) one('开过全屏');
    const w = lyrOn(); if (w) { add('秒 看歌词', d); seen += d; if (seen >= 3) one('看到歌词'); } };
  const send = () => { try { tick(); if (first && sec < 1) return; const o = {}; Object.keys(c).forEach(k => { const n = Math.round(c[k]); if (n > 0) o[k] = n; });
    if (!first && Math.round(sec) < 1 && !Object.keys(o).length) return;
    const b = { pg: IS_OWNER ? 'sme' : 's', dev, sec: Math.round(sec), c: o, doc: String(S.title || '').slice(0, 40) }; if (first) { b.view = 1; first = false; }
    c = {}; sec = 0; t0 = Date.now();
    fetch(API_BASE + '/ux', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(b) }).catch(() => {}); } catch (e) {} };
  setInterval(() => { tick(); if (Date.now() - t0 > 24e4) send(); }, 1000);   // 4 分钟交一次：后台一项一次最多收 500
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') send(); else last = Date.now(); });
  addEventListener('pagehide', send);
})();
})();   // 主程序到这里才结束：上面的参考曲目要用里面的变量，别在它后面另起代码
