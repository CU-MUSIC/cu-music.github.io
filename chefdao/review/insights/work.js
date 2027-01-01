/* Insights「工作」页 —— 工作状态系统（2026-11-15 重写，单独一个文件，不往 index.html 里堆）
   只回答三件事：现在该做哪一首 / 谁在等谁 / 这个月够不够。
   每首歌算出一个状态（球在谁手里）：me 该我动 · client 等客户 · assist 等助理 · done 完成。
   数据各认一个来源：
     · 客户那边的实时进度（待审听、修改中、交付结算…）= 审听系统，也就是 Library 里每首歌的 prog
     · 截止日期、净收入、工时日志、等素材 = Notion 项目管理库（Worker GET /work，只读）
   两边靠歌名对上；对上了以审听系统的进度为准（它是实时的），任何一边说已交付就算完成。
   index.html 的脚本变量外面拿不到，它通过 window.__ins 把 API KEY tab LIB esc root render typing 递过来 */
(() => {
  const G = new Proxy({}, { get: (_, k) => window.__ins[k] });   // 每次用的时候现取，拿到的是 index.html 里的当前值
  const css = `
.wk-rec{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:-4px 0 10px}.wk-rec>div{background:var(--fill);border-radius:14px;padding:12px 14px;min-width:0}
.wk-rec .lb{font-size:13px;color:var(--text-2)}.wk-rec .n{font-size:26px;font-weight:700;letter-spacing:-.02em;line-height:1.2;font-variant-numeric:tabular-nums}.wk-rec .d{font-size:12.5px;color:var(--text-3);margin-top:1px;font-variant-numeric:tabular-nums}
.wk-wkb{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:16px;padding:0 4px}.wk-wkb>div{display:flex;flex-direction:column;align-items:center;gap:4px}.wk-wkb .col{height:44px;width:100%;display:flex;align-items:flex-end}.wk-wkb .col i{display:block;width:100%;border-radius:4px;background:#f0894a;min-height:3px}.wk-wkb .col i.z{background:var(--fill-3)}.wk-wkb .col{flex-direction:column;justify-content:flex-end;gap:2px}.wk-wkb .col i.r{background:#e2dfd8}.wk-wkb .col i.e{background:#6e879c}.wk-wkb .col i.v{background:#b48ad8}
.wk-rec .sp{display:flex;flex-direction:column;align-items:flex-start;margin:2px 0 1px}.wk-rec .sp button,.wk-lg button{background:none;padding:1px 0;font-size:12.5px;font-weight:500;font-variant-numeric:tabular-nums;color:#f0894a;cursor:pointer;line-height:1.5}.wk-rec .sp .r{color:#e2dfd8}.wk-rec .sp .e{color:#8fa9d6}.wk-rec .sp .v{color:#c3a0e2}.wk-rec .sp .on,.wk-lg .on{text-decoration:underline;text-underline-offset:3px}.wk-rec .sp .dim,.wk-lg .dim{opacity:.35}
.wk-lg{display:flex;gap:14px;align-items:center;justify-content:flex-end;font-size:11.5px;color:var(--text-3);margin:-10px 4px 12px}.wk-lg button{font-size:11.5px;color:var(--text-3);font-weight:400}.wk-lg i{display:inline-block;width:8px;height:8px;border-radius:2px;background:#f0894a;margin-right:4px;vertical-align:0}.wk-lg i.r{background:#e2dfd8}.wk-lg i.e{background:#6e879c}.wk-lg i.v{background:#b48ad8}
.wk-wkb span{font-size:11.5px;color:var(--text-3)}.wk-wkb .t span{color:var(--text);font-weight:600}.wk-wkb span{order:-1}.wk-wkb em{order:2}
.wk-wkb em{font-style:normal;font-size:11px;color:var(--text-3);font-variant-numeric:tabular-nums;min-height:13px}
.wk-rpt{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:22px 2px 6px;font-size:13px;color:var(--text-3)}.wk-rpt button{font-size:13px;padding:6px 12px;border-radius:999px;background:var(--fill);color:var(--text-2)}
.wk-bar{font-size:14px;color:var(--text-2);font-variant-numeric:tabular-nums;margin:-8px 0 16px;display:flex;gap:6px 14px;flex-wrap:wrap}.wk-bar b{color:var(--text);font-weight:600}.wk-bar .ld{color:var(--text-3)}
.wk-now{display:block;background:var(--fill);border-radius:18px;padding:18px 18px 16px;margin-bottom:10px;color:inherit;text-decoration:none}
.wk-now .k{font-size:12.5px;letter-spacing:.06em;color:#ababab}.wk-now .t{font-size:26px;font-weight:700;letter-spacing:-.01em;line-height:1.25;margin:3px 0 4px;overflow-wrap:anywhere}
.wk-now .w{font-size:15px;color:var(--text)}.wk-now .w.warn{color:var(--red)}.wk-now .s{font-size:13px;color:var(--text-3);margin-top:2px}
.wk-now .go{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}.wk-now .go a{font-size:14px;padding:7px 14px;border-radius:999px;background:var(--pearl);color:var(--ink);text-decoration:none;font-weight:600}.wk-now .go a.alt{background:var(--fill-3);color:var(--text);font-weight:500}
.wk-row{display:grid;grid-template-columns:1fr auto;gap:1px 12px;padding:11px 2px;border-top:.5px solid var(--hair);font-size:15px;color:inherit;text-decoration:none}
.wk-row b{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wk-row em{font-style:normal;font-size:13px;color:var(--text-2);white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums}.wk-row em.warn{color:var(--red)}
.wk-row small{grid-column:1/-1;font-size:13px;color:var(--text-3)}
.wk-list{margin-bottom:8px}.wk-list .wk-row:first-child{border-top:0}
.wk-more{display:block;margin:2px auto 10px;font-size:14px;color:var(--text-2);padding:8px 14px}
.wk-fold{border-top:.5px solid var(--hair)}.wk-fold:last-of-type{border-bottom:.5px solid var(--hair)}
.wk-fold>summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:14px 2px;font-size:16px;font-weight:600}.wk-fold>summary::-webkit-details-marker{display:none}
.wk-fold>summary span{font-size:13px;font-weight:400;color:var(--text-3);text-align:right}.wk-fold>summary span.nudge{color:#c9a86c}
.wk-fold>summary::before{content:'›';color:var(--text-3);margin-right:8px;display:inline-block;transition:transform .15s}.wk-fold[open]>summary::before{transform:rotate(90deg)}
.wk-fold>summary>i{font-style:normal;flex:1}
.wk-in{padding:0 2px 16px}
.wk-h{font-size:13px;color:var(--text-3);margin:14px 0 2px;letter-spacing:.03em}
.wk-nav{display:flex;align-items:center;gap:8px;margin:0 0 6px}.wk-nav b{font-size:16px;font-weight:600;min-width:92px;text-align:center;font-variant-numeric:tabular-nums}
.wk-nav button{width:32px;height:32px;border-radius:50%;background:var(--fill);color:var(--text-2);font-size:17px;line-height:1}.wk-nav .now{width:auto;padding:0 14px;font-size:14px;margin-left:auto}
.wk-cards{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:18px}.wk-cards>div{background:var(--fill);border-radius:14px;padding:13px 14px;min-width:0}.wk-cards .tap{cursor:pointer}
.wk-cards .lb{font-size:13px;color:var(--text-2)}.wk-cards .n{font-size:24px;font-weight:700;letter-spacing:-.02em;line-height:1.2;font-variant-numeric:tabular-nums}.wk-cards .n small{font-size:13px;font-weight:500;color:var(--text-3);letter-spacing:0;margin-left:4px}
.wk-cards .bar{height:4px;border-radius:2px;background:var(--fill-3);margin:8px 0 6px;overflow:hidden}.wk-cards .bar i{display:block;height:100%;border-radius:2px;background:var(--pearl)}.wk-cards .d{font-size:12.5px;color:var(--text-3);font-variant-numeric:tabular-nums}
.wk-hero{display:grid;grid-template-columns:1fr 1fr;gap:0 16px;margin:-12px 2px 8px}.wk-hero .lb{font-size:13px;color:var(--text-2)}.wk-hero .n{font-size:40px;font-weight:700;letter-spacing:-.03em;line-height:1.08;color:var(--text);font-variant-numeric:tabular-nums}
.wk-grow{display:flex;align-items:center;gap:8px;margin:0 2px 8px}.wk-grow .g{flex:none;display:flex;height:8px;border-radius:4px;overflow:hidden}.wk-grow .g i{display:block;height:100%;background:#f0894a}.wk-grow .g i.r{background:#e2dfd8}.wk-grow .g i.e{background:#6e879c}.wk-grow .g i.v{background:#b48ad8}.wk-grow .g.anim{animation:wkgrow .9s cubic-bezier(.22,.8,.25,1) backwards}@keyframes wkgrow{from{width:0}}.wk-grow span{font-size:12.5px;color:var(--text-2);white-space:nowrap;font-variant-numeric:tabular-nums}
.wk-cal{--ch:62px;--d:40px;display:grid;grid-template-columns:repeat(7,1fr);gap:2px}.wk-cal .wd{font-size:12px;color:var(--text-3);text-align:center;padding-bottom:2px}
.wk-cal button{position:relative;height:var(--ch);padding:0;background:none;border-radius:10px;display:flex;align-items:center;justify-content:center;font-variant-numeric:tabular-nums;min-width:0}
.wk-cal .sq{width:var(--d);height:var(--d);display:grid;place-items:center;border-radius:28%;font-size:13px;color:var(--text-2)}
.wk-cal .sq.l1,.wk-leg i.l1{background:var(--l1)}.wk-cal .sq.l2,.wk-leg i.l2{background:var(--l2)}.wk-cal .sq.l3,.wk-leg i.l3{background:var(--l3)}
.wk-cal .sq.l1,.wk-cal .sq.l2{color:#fff;font-weight:600}.wk-cal .sq.l3{color:#000;font-weight:700}
.wk-cal,.wk-leg{--l1:#262626;--l2:#6b6b6b;--l3:#fff}.wk-cal.m,.wk-leg.m{--l1:#43260f;--l2:#a9592a;--l3:#ffb27a}.wk-cal.e,.wk-leg.e{--l1:#202c38;--l2:#4f6e8c;--l3:#b9daf6}.wk-cal.v,.wk-leg.v{--l1:#2f2240;--l2:#7a569f;--l3:#dcc0ff}
.wk-leg{display:flex;justify-content:center;gap:14px;margin-top:4px;font-size:11.5px;color:var(--text-2);white-space:nowrap}.wk-leg span{display:flex;align-items:center;gap:5px}.wk-leg i{width:10px;height:10px;border-radius:3px}
@media (prefers-reduced-motion:reduce){.wk-grow .g.anim{animation:none}}
.wk-cf{display:flex;gap:6px;margin:0 0 8px}.wk-cf button{flex:1;display:flex;align-items:center;justify-content:center;gap:5px;padding:6px 0;border-radius:999px;background:var(--fill);color:var(--text-2);font-size:13.5px;white-space:nowrap}.wk-cf button.on{background:var(--fill-3);color:var(--text);font-weight:600;box-shadow:inset 0 0 0 1.5px var(--pearl)}.wk-cf i{width:8px;height:8px;border-radius:50%;flex:none;background:#f0894a}.wk-cf i.r{background:#e2dfd8}.wk-cf i.e{background:#6e879c}.wk-cf i.v{background:#b48ad8}
.wk-cal button.tdy .sq{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px;font-weight:800}.wk-cal button.tdy .sq:not(.l1):not(.l2):not(.l3){color:var(--pearl)}.wk-cal button.on .sq{outline:2px solid var(--pearl);outline-offset:2px}.wk-cal button.fut{opacity:.4}.wk-cal .gap{visibility:hidden}
.wk-after{margin-top:22px}
.wk-todo{margin:0 0 8px;border-radius:12px;background:rgba(255,255,255,.06)}
.wk-todo>summary{list-style:none;cursor:pointer;display:flex;gap:8px;align-items:center;padding:0 12px;height:34px;font-size:14px}.wk-todo>summary::-webkit-details-marker{display:none}.wk-todo>summary span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wk-todo>summary::after{content:'›';color:var(--text-2);font-size:17px;transition:transform .15s}.wk-todo[open]>summary::after{transform:rotate(90deg)}
.wk-todo>a,.wk-todo>div{display:block;padding:7px 12px;border-top:.5px solid var(--hair);font-size:14px;color:inherit;text-decoration:none}.wk-todo small{display:block;font-size:12.5px;color:var(--text-2)}
.wk-dayw{margin-top:18px}.wk-dh{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:0 4px}.wk-dh b{font-size:16px;font-weight:600;color:var(--text-2)}.wk-dh em{font-style:normal;font-size:28px;font-weight:700;font-variant-numeric:tabular-nums}.wk-dbar{display:flex;gap:2px;height:8px;margin:6px 4px 0;border-radius:4px;overflow:hidden}.wk-dbar i{background:#f0894a}.wk-dbar i.r{background:#e2dfd8}.wk-dbar i.e{background:#6e879c}.wk-dbar i.v{background:#b48ad8}.wk-dk{margin:5px 4px 0;font-size:12.5px;color:var(--text-2)}
.wk-day{margin-top:10px;background:var(--fill);border-radius:12px;padding:2px 12px}.wk-day .wk-row:first-child{border-top:0}
.wk-al{padding:11px 0;border-top:.5px solid var(--hair)}.wk-al .t{display:flex;justify-content:space-between;gap:10px;font-size:15px}.wk-al .t b{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wk-al .t span{font-size:13px;color:var(--text-2);white-space:nowrap}.wk-al .t span.warn{color:var(--red)}
.wk-al .bar{height:4px;border-radius:2px;background:var(--fill-3);margin:7px 0 0;overflow:hidden}.wk-al .bar i{display:block;height:100%;background:var(--pearl);border-radius:2px}
.wk-code{display:block;margin:12px auto;max-width:560px;text-align:left;background:var(--fill);border-radius:10px;padding:12px 14px;font:13px/1.6 ui-monospace,Menlo,monospace;color:var(--text);word-break:break-all;user-select:all}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  let WK = null, loading = false, err = '', asked = false, day = '', allMe = false, kf = '';   // kf：柱状图只看哪一项（r 录音 / e 编辑 / m 混音，空 = 全部）
  try { WK = JSON.parse(ls.get('insights:work') || 'null'); } catch (e) { WK = null; }
  const T0 = new Date(); let Y = T0.getFullYear(), M = T0.getMonth();
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const yen = x => '¥' + Math.round(x).toLocaleString('en-US'), hr = x => (Math.round(x * 10) / 10) + 'h';
  const dur = x => { const t = Math.round(x * 6) * 10; if (t <= 0) return x > 0 ? '10分' : ''; const h = Math.floor(t / 60), m = t % 60; return h ? h + '小时' + (m ? m + '分' : '') : m + '分'; };   // 细一点的地方用：2小时20分
  const FULL = 6;   // 周柱状图顶格 = 6 小时（平时一天 1–3 小时，最多 5 个多小时）
  // 一天一个圆环：每天一样大、一样粗、总是画满，颜色按占比分段（时长看中间的数字，不靠粗细）
  const level = x => { const t = Math.round(x * 10) / 10; return t <= 2 ? 1 : t < 3.5 ? 2 : 3; };   // 日历三档：轻松 / 正常 / 忙
  // 打开时数字从 0 跳到当前值，每次打开只跳一次（中途重画接着跳；手机开了「减弱动态效果」直接显示）
  let cuT0 = 0, todoOpen = false;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const elapsed = () => cuT0 ? performance.now() - cuT0 : 0;
  function countUp() {
    const els = [...G.root.querySelectorAll('[data-cu]')]; if (!els.length) return;
    if (!cuT0) cuT0 = performance.now();
    const put = k => els.forEach(e => { e.textContent = hr(+e.dataset.cu * k); });
    if (still() || elapsed() >= 900) return put(1);
    const step = () => { const t = Math.min(1, elapsed() / 900); put(1 - Math.pow(1 - t, 3)); if (t < 1 && els[0].isConnected) requestAnimationFrame(step); };
    step(); setTimeout(() => put(1), 950 - elapsed());   // 页面在后台时 rAF 不走，兜底写成最终值
  }
  // 日历铺满第一屏：按屏幕剩下的高度定每行高和圆的大小
  function fitCal() {
    if (!window.__ins) return; const g = G.root.querySelector('.wk-cal'); if (!g) return;
    const rows = +g.dataset.rows, tabs = document.querySelector('.tabs'), bar = tabs && getComputedStyle(tabs).position === 'fixed' ? tabs.offsetHeight : 0;
    const td = G.root.querySelector('.wk-todo'), extra = td && td.open ? td.offsetHeight - td.querySelector('summary').offsetHeight : 0;   // 待办展开时不把日历挤小
    const top = g.getBoundingClientRect().top + window.scrollY - extra, head = g.querySelector('.wd').offsetHeight;
    const lg = G.root.querySelector('.wk-leg'), foot = lg ? lg.offsetHeight + 4 : 0;
    const ch = Math.max(40, Math.min(window.DK ? 122 : 94, Math.floor((window.innerHeight - bar - top - head - foot - 6 - rows * 2) / rows)));
    g.style.setProperty('--ch', ch + 'px');
    g.style.setProperty('--d', Math.min(Math.floor((g.clientWidth - 12) / 7) - (window.DK ? 14 : 5), ch - 6, window.DK ? 68 : 54) + 'px');
  }
  window.addEventListener('resize', fitCal);
  let ck = ls.get('insights:calkind') || '';   // 日历选中的类别，可多选（如 'me' = 混音+编辑，空 = 全部），记住上次选的
  const half = x => { if (!(x > 0)) return ''; const v = Math.round(x * 2) / 2; return v ? v + 'h' : '<0.5h'; };   // 日历格子、柱状图用：按半小时取整，2.5h / 3h
  const target = k => +ls.get('insights:w' + k) || (k === 'inc' ? 6000 : 60);
  const ago = isoDay => isoDay ? Math.floor((new Date(iso(new Date())) - new Date(isoDay)) / 864e5) : null;
  const since = ts => ts ? Math.max(0, Math.floor((Date.now() - ts) / 864e5)) : null;
  const dayTxt = n => n == null ? '' : n === 0 ? '今天' : n === 1 ? '昨天' : n + ' 天前';

  let TD = null; try { TD = JSON.parse(ls.get('insights:todo') || 'null'); } catch (e) { TD = null; }
  async function loadTodo() {
    try {
      const j = await (await fetch(G.API + '/radm/todo', { headers: { Authorization: 'Bearer ' + G.KEY } })).json();
      if (j.ok) { TD = j; ls.set('insights:todo', JSON.stringify(j)); if (G.tab === 'work' && !G.typing()) G.render(); }
    } catch (e) {}
  }
  async function load(fresh) {
    if (loading) return; loading = true; asked = true; loadTodo();
    try {
      const j = await (await fetch(G.API + '/work' + (fresh ? '?fresh=1' : ''), { headers: { Authorization: 'Bearer ' + G.KEY } })).json();
      if (j.ok) { WK = j; err = ''; ls.set('insights:work', JSON.stringify(j)); } else err = j.err || 'err';
    } catch (e) { err = 'net'; }
    loading = false; if (G.tab === 'work' && !G.typing()) G.render();
  }

  // ── 状态引擎 ──
  const nDone = p => /已交付|母带/.test(p.st) || !!p.ed, nCancel = p => /取消/.test(p.st), single = p => !p.al || p.al.includes('单曲');
  const last = p => { let m = ''; for (const k in p.d) if (k > m) m = k; return m; };
  // 歌名对照：去掉开头的曲目号、空格和标点，不分大小写
  const norm = s => String(s || '').toLowerCase().replace(/^\s*\d{1,2}[\s._\-、]+/, '').replace(/[\s\-_.,，。·、:：'’"“”!！?？()（）\[\]【】]/g, '');
  const mine = p => !p || !p.eb || !p.eb.length || p.eb.some(x => /chefdao/i.test(x));   // 音编没填或写的是自己 → 编辑也算我的
  function items() {
    const tracks = new Map();   // 歌名 → 审听系统里的那首（归档的项目不算）
    ((G.LIB && G.LIB.projects) || []).forEach(pj => { if (pj.archived) return; (pj.tracks || []).forEach(t => { const k = norm(t.title); if (k && (!tracks.has(k) || (t.updTs || 0) > (tracks.get(k).t.updTs || 0))) tracks.set(k, { t, pj }); }); });
    const out = [], used = new Set(), today = iso(new Date());
    const build = (p, hit) => {
      const t = hit && hit.t, g = t && t.prog, rs = g ? g.s : null, at = (g && g.at) || {};
      const ns = (p && p.st) || '';   // 状态以 Notion 为准；Notion 没有这首歌或没填状态，才用审听系统的
      const s = !ns ? rs : /修改中/.test(ns) ? 7 : /待审听/.test(ns) ? 4 : /音频编辑/.test(ns) ? 2 : /混音中/.test(ns) ? 3 : /准备中/.test(ns) ? 1 : null;
      const it = { name: (p && p.n) || t.title, artist: (p && p.ar.length ? p.ar.join('、') : (t && t.artist) || ''), album: p && !single(p) ? p.al : (hit && hit.pj.kind !== 'single' && hit.pj.title !== t.title ? hit.pj.title : ''), p, t,
        url: t && t.url, notion: p ? 'https://www.notion.so/' + p.id : '', dl: (p && p.dl) || '', lastWork: p ? last(p) : '' };
      if ((p && nDone(p)) || s === 5) { it.state = 'done'; return it; }
      if (s === 7 && window.cuHush && window.cuHush.on) { it.state = 'me'; it.stage = '修改中'; it.wait = null; it.why = '修改中'; it.why0 = it.why; it.score = 50; }
      else if (s === 7) { it.state = 'me'; it.stage = '修改中' + (g && g.r ? ' · 第 ' + g.r + ' 轮' : ''); it.wait = since(rs === 7 ? at[7] : p.le); it.why = rs === 7 ? '客户反馈' + (it.wait == null ? '已到' : dayTxt(it.wait) + '到了') : 'Notion 标了修改中'; it.why0 = it.why; it.score = rs === 7 ? 100 + (it.wait || 0) * 5 : 50; }
      else if (s === 4) { it.state = 'client'; it.stage = '待审听'; it.wait = since(rs === 4 ? at[4] : p && p.le); it.why = '新版本已发，等反馈'; }
      else if (s === 0) { it.state = 'client'; it.stage = '待付款'; it.wait = since(at[0]); it.why = '等客户付款'; it.nudge = it.wait != null && it.wait >= 3; }
      else if (s === 8) { it.state = 'client'; it.stage = '交付结算'; it.wait = since(at[8]); it.why = '等客户结尾款'; it.nudge = it.wait != null && it.wait >= 3; }
      else if (s === 2 || (s == null && p && /音频编辑/.test(p.st))) { const me = mine(p); it.state = me ? 'me' : 'assist'; it.stage = '音频编辑'; it.wait = since(at[2] || (p && p.le)); it.why = me ? '音频编辑' : '音编：' + p.eb.join('、'); it.nudge = !me && it.wait != null && it.wait >= 5; it.score = 30; }
      else if (s == null && p && /等素材/.test(p.st)) { it.state = 'client'; it.stage = '等素材'; it.wait = since(p.le); it.why = '等客户发素材'; it.nudge = it.wait != null && it.wait >= 14; }
      else { it.state = 'me'; it.stage = s === 6 ? '人声制作中' : s === 1 ? '准备中' : s === 3 ? '混音中' : ns || '进行中'; it.score = 30; }
      if (!(s === 7) && p) {   // 搁置：逾期超过 30 天又 30 天没碰 / 等了超过 60 天——这种是遗留数据，别让它们顶在最上面
        const lw0 = ago(it.lastWork), left0 = it.dl ? -ago(it.dl) : null;
        if (it.state === 'me' && left0 != null && left0 < -30 && (lw0 == null || lw0 > 30)) { it.state = 'shelved'; it.stage = '搁置'; it.why = '逾期 ' + -left0 + ' 天' + (lw0 == null ? '，没有工时记录' : '，' + lw0 + ' 天没碰'); return it; }
        if (it.state === 'client' && it.wait != null && it.wait > 60) { it.state = 'shelved'; it.stage = it.stage; it.why = it.stage + ' ' + it.wait + ' 天了'; return it; }
      }
      if (it.state === 'me') {   // 排序：客户在等的修改 > 逾期 > 快到期 > 这两天正在做的 > 其他（越久没碰越靠前）
        const left = it.dl ? -ago(it.dl) : null, lw = ago(it.lastWork);
        if (left != null && left < 0) { it.score = Math.max(it.score, 80 + Math.min(15, -left)); it.due = '逾期 ' + -left + ' 天'; it.warn = 1; }
        else if (left != null && left <= 7) { it.score = Math.max(it.score, 60 + (7 - left) * 2); it.due = left === 0 ? '今天截止' : left + ' 天后截止'; }
        if (s !== 7) { if (lw != null && lw <= 2) { it.score += 12; it.why = lw === 0 ? '今天做到一半' : '接着做，' + dayTxt(lw) + '做过'; } else if (lw != null) { it.score += Math.min(8, lw / 4); it.why = it.stage + '，' + lw + ' 天没碰了'; } else it.why = it.stage + '，还没开工'; }
        it.why0 = it.why; if (it.due && s !== 7) it.why = it.due + ' · ' + it.why;   // why0 给列表行用（截止已经写在右边了）
      }
      if (rs === 7 && s !== 7 && !(window.cuHush && window.cuHush.on)) { it.state = 'me'; it.why = '客户反馈已到 · ' + it.why; it.why0 = '客户反馈已到'; it.score = Math.max(it.score || 0, 100); }   // 阶段照 Notion 显示，但反馈提醒不能丢
      return it;
    };
    (WK ? WK.rows : []).forEach(p => { if (nCancel(p)) return; const k = norm(p.n), hit = tracks.get(k); if (hit) used.add(k); out.push(build(p, hit)); });
    tracks.forEach((hit, k) => { if (!used.has(k) && hit.t.prog && hit.t.prog.s !== 5) out.push(build(null, hit)); });   // 只在审听系统里有、Notion 里没有的歌也算进来
    return out;
  }
  // 收入分两半记：开始日期那天收一半（定金），结束日期那天收一半（尾款）；只有一个日期就记在那天；同月开始结束就是全款
  const halves = p => { if (nCancel(p) || !p.net) return []; if (p.sd && p.ed) return [[p.sd, p.net / 2, 'dep'], [p.ed, p.net / 2, 'fin']]; if (p.ed) return [[p.ed, p.net, 'all']]; if (p.sd) return [[p.sd, p.net / 2, 'dep']]; return []; };
  function month(y, m, upto) {   // 收入按开始 / 结束日期各一半；工时按日志日期算
    const pre = y + '-' + String(m + 1).padStart(2, '0') + '-'; let inc = 0, hrs = 0, mi = 0, mh = 0, n = 0; const days = {}, list = [];
    WK.rows.forEach(p => {
      for (const k in p.d) if (k.startsWith(pre) && (!upto || +k.slice(8) <= upto)) { hrs += p.d[k]; days[k] = (days[k] || 0) + p.d[k]; }
      const got = halves(p).filter(([d]) => d.startsWith(pre) && (!upto || +d.slice(8) <= upto));
      if (got.length) { const amt = got.reduce((a, x) => a + x[1], 0), kinds = got.map(x => x[2]); inc += amt; list.push({ p, amt, tag: kinds.length === 2 || kinds[0] === 'all' ? '' : kinds[0] === 'dep' ? '定金一半' : '尾款一半' }); }
      if (p.ed && p.ed.startsWith(pre) && !nCancel(p)) { n++; if (p.mix > 0 && p.net - (p.rec || 0) > 0) { mi += p.net - (p.rec || 0); mh += p.mix; } }
    });
    list.sort((a, b) => b.amt - a.amt);
    return { inc, hrs, days, list, n, rate: mh > 0 ? mi / mh : 0, nd: Object.keys(days).length };
  }

  // ── 界面 ──
  const rowHtml = it => it.state === 'shelved' ? `<a class="wk-row" href="${G.esc(it.url || it.notion || '#')}" target="_blank" rel="noopener"><b>${G.esc(it.name)}</b><em>${G.esc(it.stage)}</em><small>${G.esc([it.artist, it.album, it.why].filter(Boolean).join(' · '))}</small></a>` : `<a class="wk-row" href="${G.esc(it.url || it.notion || '#')}" target="_blank" rel="noopener"><b>${G.esc(it.name)}</b><em class="${it.warn || it.nudge ? 'warn' : ''}">${G.esc(it.state === 'me' ? (it.due || it.stage) : it.stage + (it.wait != null ? ' · ' + (it.wait === 0 ? '今天' : it.wait + ' 天') : ''))}</em><small>${G.esc([it.artist, it.album, it.state === 'me' ? (it.why0 || it.why) : it.nudge ? '该催了' : ''].filter(Boolean).join(' · '))}</small></a>`;
  const fold = (id, title, right, nudge, body) => `<details class="wk-fold" data-wf="${id}"${ls.get('insights:wf:' + id) === '1' ? ' open' : ''}><summary><i>${title}</i><span class="${nudge ? 'nudge' : ''}">${right}</span></summary><div class="wk-in">${body}</div></details>`;

  // 「今天」「本月」下面的一行：新留言、3 天内到期（含逾期 14 天内）、没收款，按歌合并，平时只显示最急的那首
  function todoBox(all) {
    const esc = G.esc, songs = new Map();
    const get = name => { const k = norm(name); let o = songs.get(k); if (!o) { const x = all.find(y => norm(y.name) === k); songs.set(k, o = { name: x ? x.name : name, url: x ? (x.url || x.notion) : '', cm: 0, left: null, owe: 0 }); } return o; };
    ((TD && TD.comments) || []).forEach(c => { get(c.title).cm += c.n || 1; });
    all.filter(x => (x.state === 'me' || x.state === 'assist') && x.dl).forEach(x => { const left = -ago(x.dl); if (left <= 3 && left >= -14) get(x.name).left = left; });
    ((TD && TD.owe) || []).forEach(o => { get(o.title).owe += o.left; });
    const due = l => l < 0 ? '逾期 ' + -l + ' 天' : l === 0 ? '今天到期' : l === 1 ? '明天到期' : l + ' 天后到期';
    const rank = o => Math.min(o.left == null ? 99 : o.left, o.cm ? 1.5 : 99, o.owe ? 9 : 99);   // 逾期 / 今天 / 明天 > 新留言 > 再过两三天 > 没收款
    const list = [...songs.values()].sort((a, b) => rank(a) - rank(b));
    if (!list.length) return '';
    const t = list[0], head = t.left != null && rank(t) === t.left ? due(t.left) : t.cm && rank(t) === 1.5 ? t.cm + ' 条新留言' : '还有 ' + yen(t.owe) + ' 没收';
    const rows = list.map(o => { const body = `<b>${esc(o.name)}</b><small>${esc([o.cm ? o.cm + ' 条留言' : '', o.left != null ? due(o.left) : '', o.owe ? '差 ' + yen(o.owe) : ''].filter(Boolean).join(' · '))}</small>`;
      return o.url ? `<a href="${esc(o.url)}" target="_blank" rel="noopener">${body}</a>` : `<div>${body}</div>`; }).join('');
    return `<details class="wk-todo"${todoOpen ? ' open' : ''}><summary><span>《${esc(t.name)}》${head}${list.length > 1 ? '，还有 ' + (list.length - 1) + ' 首' : ''}</span></summary>${rows}</details>`;
  }

  window.renderWork = () => {
    if (!asked) load(!!WK);
    if (!WK) {
      if (err === 'no_token') return `<div class="msg">还没接上 Notion。在终端运行下面这条，粘贴 Notion 的 Integration Token：<code class="wk-code">cd "/Volumes/正在工作/Claude/01 网站 Website/cumusic-site/tools/stats-worker" && npx wrangler secret put NOTION_TOKEN</code><button class="wk-more" id="wkRetry">已填好，重新读取</button></div>`;
      return `<div class="msg">${loading ? '正在读取…' : '没读到数据' + (err ? '（' + G.esc(err) + '）' : '') + '<button class="wk-more" id="wkRetry">重试</button>'}</div>`;
    }
    const all = items(), nowD = new Date(), today = iso(nowD);
    const me = all.filter(x => x.state === 'me').sort((a, b) => b.score - a.score), cl = all.filter(x => x.state === 'client').sort((a, b) => (b.nudge ? 1 : 0) - (a.nudge ? 1 : 0) || (b.wait || 0) - (a.wait || 0)), as = all.filter(x => x.state === 'assist');
    const sh = all.filter(x => x.state === 'shelved').sort((a, b) => (a.dl || '') < (b.dl || '') ? -1 : 1), others = cl.concat(as), nudges = others.filter(x => x.nudge).length;
    const now = month(T0.getFullYear(), T0.getMonth()), todayH = now.days[today] || 0, pct = (a, b) => Math.max(0, Math.min(100, b ? a / b * 100 : 0));
    const sumR = (a, b) => { let h = 0, r = 0, e = 0, v = 0; const n = new Set(); WK.rows.forEach(p => { for (const k in p.d) if (k >= a && k <= b) { h += p.d[k]; r += (p.dr && p.dr[k]) || 0; e += (p.de && p.de[k]) || 0; v += (p.dv && p.dv[k]) || 0; n.add(p.n); } }); r = Math.min(r, h); e = Math.min(e, h - r); v = Math.min(v, h - r - e); return { h, r, e, v, m: Math.max(0, h - r - e - v), n: n.size }; };   // r 录音、e 编辑、v 修改、m 混音（按 timetrack 标签分，规则见 Worker workLog）
    const dow = (nowD.getDay() + 6) % 7, monD = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate() - dow), mon = iso(monD), pmon = iso(new Date(monD.getFullYear(), monD.getMonth(), monD.getDate() - 7)), pend = iso(new Date(monD.getFullYear(), monD.getMonth(), monD.getDate() - 7 + dow));
    const dS = sumR(today, today), wS = sumR(mon, today), pS = sumR(pmon, pend), mS = sumR(today.slice(0, 8) + '01', today), mDays = new Set(); WK.rows.forEach(p => { for (const k in p.d) if (k.startsWith(today.slice(0, 7))) mDays.add(k); });
    const wd = []; for (let i = 0; i < 7; i++) { const k = iso(new Date(monD.getFullYear(), monD.getMonth(), monD.getDate() + i)); const x = sumR(k, k); wd.push({ k, h: x.h, r: x.r, e: x.e, v: x.v, m: x.m, t: k === today, f: k > today }); }
    const hasR = WK.rows.some(p => p.dr), hasE = WK.rows.some(p => p.de), KS = [['r', '录音'], ['e', '编辑'], ['m', '混音'], ['v', '修改']].filter(k => k[0] !== 'e' || hasE);   // 顺序：录音 → 编辑 → 混音（跟做歌流程一样）
    if (!hasR) kf = '';
    const kc = k => k + (kf === k ? ' on' : kf ? ' dim' : '');
    const sp = x => hasR && x.h ? `<div class="sp">${KS.filter(k => x[k[0]] > 0.01).map(k => `<button class="${kc(k[0])}" data-wk="${k[0]}">${k[1]} ${half(x[k[0]])}</button>`).join('')}</div>` : '';   // 一行一项，只列做过的；点一项，下面柱状图只看这一项
    const grow = !still() && elapsed() < 900, gf = Math.min(1, mS.h / 80);   // 条的长度 = 工时（每小时一样长，超过 80h 才压缩），不设目标、不留灰底
    const hero = `<div class="wk-hero"><div><div class="lb">今天 · ${dS.n ? dS.n + ' 首' : '还没开工'}</div><div class="n" data-cu="${dS.h}">${hr(dS.h)}</div></div><div><div class="lb">本月</div><div class="n" data-cu="${mS.h}">${hr(mS.h)}</div></div></div>`
      + (mS.h > 0 ? `<div class="wk-grow"><div class="g${grow ? ' anim' : ''}" style="width:calc((100% - 158px) * ${gf.toFixed(4)});animation-delay:-${Math.round(elapsed())}ms">${[['m', mS.m], ['e', mS.e], ['r', mS.r], ['v', mS.v]].filter(x => x[1] > 0.01).map(x => `<i class="${x[0]}" style="width:${(x[1] / mS.h * 100).toFixed(2)}%"></i>`).join('')}</div><span>${mDays.size} 天 · ${hr(mS.h)}，辛苦了</span></div>` : '');
    const bar = `<div class="wk-rec"><div><div class="lb">本周</div><div class="n">${hr(wS.h)}</div><div class="d">${wS.n} 首${pS.h && wS.h >= pS.h ? ' · 上周同期 ' + hr(pS.h) : ''}</div></div>
      <div><div class="lb">本月收入</div><div class="n">${yen(now.inc)}</div><div class="d">${now.n} 首交付</div></div></div>
      <div class="wk-wkb">${wd.map((x, i) => `<div class="${x.t ? 't' : ''}"><em>${(kf ? x[kf] : x.h) > 0.01 ? half(kf ? x[kf] : x.h) : ''}</em><div class="col">${(kf ? x[kf] : x.h) > 0.01 ? (kf ? [[kf === 'm' ? '' : kf, x[kf]]] : [['r', x.r], ['e', x.e], ['', x.m], ['v', x.v]]).filter(y => y[1] > 0.01).map(y => `<i class="${y[0]}" style="height:${Math.max(4, Math.min(100, y[1] / FULL * 100))}%"></i>`).join('') : '<i class="z" style="height:3px"></i>'}</div><span>${'一二三四五六日'[i]}</span></div>`).join('')}</div>${hasR && wS.h ? `<div class="wk-lg">${KS.map(k => `<button class="${kc(k[0])}" data-wk="${k[0]}"><i class="${k[0] === 'm' ? '' : k[0]}"></i>${k[1]}</button>`).join('')}${kf ? '<button data-wk="">看全部</button>' : ''}</div>` : ''}${loading ? '<div class="wk-bar"><span class="ld">刷新中…</span></div>' : ''}`;
    // ① 现在做这首 + 后面两首
    const top = me[0];
    const nowCard = top ? `<div class="wk-now"><div class="k">现在做这首</div><div class="t">${G.esc(top.name)}</div><div class="w${top.warn ? ' warn' : ''}">${G.esc(top.why)}</div><div class="s">${G.esc([top.artist, top.album].filter(Boolean).join(' · '))}</div>
      <div class="go">${top.url ? `<a href="${G.esc(top.url)}" target="_blank" rel="noopener">打开审听页</a>` : ''}${top.notion ? `<a class="${top.url ? 'alt' : ''}" href="${top.notion}" target="_blank" rel="noopener">Notion</a>` : ''}</div></div>`
      : `<div class="wk-now"><div class="k">现在</div><div class="t">没有该你动的歌</div><div class="w">${nudges ? '有 ' + nudges + ' 首该催一下，见下面「等别人」' : '球都在别人手里'}</div></div>`;
    const rest = me.slice(1), show = allMe ? rest : rest.slice(0, 2);
    const meList = show.length ? `<div class="wk-list">${show.map(rowHtml).join('')}</div>${rest.length > 2 ? `<button class="wk-more" id="wkAll">${allMe ? '收起' : '还有 ' + (rest.length - 2) + ' 首该你动'}</button>` : ''}` : '';
    // ② 等别人（默认收起，有该催的才提示）
    const waitBody = others.length ? others.map(rowHtml).join('') : '<div class="msg">没有在等别人的歌</div>';
    // ③ 本月数字和日历
    const isNow = Y === T0.getFullYear() && M === T0.getMonth(), S = month(Y, M), pv = new Date(Y, M - 1, 1), P = month(pv.getFullYear(), pv.getMonth(), isNow ? new Date().getDate() : 0), PF = month(pv.getFullYear(), pv.getMonth());
    const tI = target('inc'), tH = target('hr'), dH = S.hrs - P.hrs;
    const cards = `<div class="wk-cards">
      <div class="tap" data-wt="inc" title="点一下改月目标"><div class="lb">收入</div><div class="n">${yen(S.inc)}<small>/ ${yen(tI)}</small></div><div class="bar"><i style="width:${pct(S.inc, tI)}%"></i></div><div class="d">${S.n} 首交付${PF.inc ? ' · 上月 ' + yen(PF.inc) : ''}</div></div>
      <div class="tap" data-wt="hr" title="点一下改工时目标"><div class="lb">工时</div><div class="n">${hr(S.hrs)}<small>/ ${tH}h</small></div><div class="bar"><i style="width:${pct(S.hrs, tH)}%"></i></div><div class="d">${S.nd} 天开工${P.hrs && dH >= 0 ? ' · 比上月同期 +' + hr(dH) : ''}</div></div>
      <div><div class="lb">混音时薪</div><div class="n">${S.rate ? yen(S.rate) : '—'}<small>/h</small></div><div class="d">${S.rate ? '按当月交付的歌算' : '还没有交付'}${PF.rate ? ' · 上月 ' + yen(PF.rate) : ''}</div></div>
      <div><div class="lb">在手</div><div class="n">${me.length + others.length}<small>首</small></div><div class="d">该你动 ${me.length} · 等别人 ${others.length}</div></div></div>`;
    const first = new Date(Y, M, 1), nd = new Date(Y, M + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
    const split = (rows, k, h) => { let r = 0, e = 0, v = 0; rows.forEach(p => { r += (p.dr && p.dr[k]) || 0; e += (p.de && p.de[k]) || 0; v += (p.dv && p.dv[k]) || 0; }); r = Math.min(r, h); e = Math.min(e, h - r); v = Math.min(v, h - r - e); return { r, e, v, m: h - r - e - v }; };
    const ckinds = KS.filter(k => Object.keys(S.days).some(d => split(WK.rows, d, S.days[d])[k[0]] > 0.01));   // 这个月做过的类别
    const chips = ['m', 'e', 'r', 'v'].map(c => ckinds.find(k => k[0] === c)).filter(Boolean);
    const cur = chips.map(k => k[0]).filter(c => ck.includes(c)).join('');   // 按固定顺序；这个月一类都没有 → 全部
    const sum = v => [...cur].reduce((a, c) => a + v[c], 0);
    let cal = ['一', '二', '三', '四', '五', '六', '日'].map(x => `<span class="wd">${x}</span>`).join('') + '<button class="gap"></button>'.repeat(lead);
    for (let d = 1; d <= nd; d++) { const k = Y + '-' + String(M + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'), h = S.days[k] || 0;
      const v = split(WK.rows, k, h), has = cur ? sum(v) > 0.01 : h > 0;
      const tot = cur ? sum(v) : h, on = has && k <= today;
      cal += `<button data-wd="${k}" aria-label="${d} 日${has ? ' ' + dur(tot) : ''}" class="${has ? 'has ' : ''}${k === today ? 'tdy ' : ''}${k > today ? 'fut ' : ''}${k === day ? 'on' : ''}"><span class="sq${on ? ' l' + level(tot) : ''}">${d}</span></button>`; }
    const tone = cur.length === 1 && cur !== 'r' ? ' ' + cur : '';   // 只选一类时整张换成那类的颜色；录音本来就是灰白
    const legend = `<div class="wk-leg${tone}"><span><i class="l1"></i>轻松 2h 内</span><span><i class="l2"></i>正常 2–3.5h</span><span><i class="l3"></i>忙 3.5h 以上</span></div>`;
    const hrsIn = (p, k) => { const h = p.d[k] || 0; return cur ? sum(split([p], k, h)) : h; };
    const dRows = day ? WK.rows.filter(p => p.d[day] && hrsIn(p, day) > (cur ? 0.01 : 0)).sort((a, b) => hrsIn(b, day) - hrsIn(a, day)) : [];
    // 点开某一天：按 10 分钟取整。每首歌先定总数，再把它分给各类型（余数大的先拿），保证分项、总数、当天合计全对得上
    const fmtU = u => { const h = Math.floor(u / 6), m = u % 6 * 10; return h ? h + '小时' + (m ? m + '分' : '') : m + '分'; };
    const dSongs = dRows.map(p => { const v = split([p], day, p.d[day]), raw = [['录音', v.r, 'r'], ['编辑', v.e, 'e'], ['混音', v.m, 'm'], ['修改', v.v, 'v']].filter(x => x[1] > 0.001), h = p.d[day], u = Math.max(1, Math.round(h * 6));
      const sh = raw.map(x => x[1] / h * u), n = sh.map(Math.floor);
      sh.map((x, i) => i).sort((a, b) => (sh[b] - n[b]) - (sh[a] - n[a])).slice(0, u - n.reduce((a, x) => a + x, 0)).forEach(i => n[i]++);
      // 筛选时直接从同一份分法里挑，和不筛选时的数字一致
      const parts = raw.map((x, i) => [x[0], n[i], x[2]]).filter(x => x[1] && (!cur || cur.includes(x[2])));
      return { p, parts, u: cur ? parts.reduce((a, x) => a + x[1], 0) : u }; }).filter(x => x.u);
    const dU = dSongs.reduce((a, x) => a + x.u, 0);
    const dKinds = [['录音', 'r'], ['编辑', 'e'], ['混音', 'm'], ['修改', 'v']].map(([nm, k]) => [nm, dSongs.reduce((a, x) => a + x.parts.reduce((t, y) => t + (y[2] === k ? y[1] : 0), 0), 0), k]).filter(x => x[1]);
    const dayBox = day ? `<div class="wk-dayw"><div class="wk-dh"><b>${+day.slice(5, 7)} 月 ${+day.slice(8)} 日</b>${dU ? `<em>${fmtU(dU)}</em>` : ''}</div>${hasR && dKinds.length ? `<div class="wk-dbar">${dKinds.map(x => `<i class="${x[2]}" style="flex:${x[1]}"></i>`).join('')}</div><div class="wk-dk">${dKinds.map(x => x[0] + ' ' + fmtU(x[1])).join('、')}</div>` : ''}<div class="wk-day">${dSongs.length ? dSongs.map(({ p, u, parts }) => `<div class="wk-row"><b>${G.esc(p.n)}</b><em>${fmtU(u)}</em>${parts.length > 1 || (hasR && parts.length && cur.length !== 1) ? `<small>${parts.map(x => x[0] + ' ' + fmtU(x[1])).join(' · ')}</small>` : ''}</div>`).join('') : '<div class="msg">这一天没有工时记录</div>'}</div></div>` : '';
    const delivered = S.list.map(({ p, amt, tag }) => `<a class="wk-row" href="https://www.notion.so/${p.id}" target="_blank" rel="noopener"><b>${G.esc(p.n)}</b><em>${yen(amt)}</em><small>${G.esc([tag ? tag + '（全款 ' + yen(p.net) + '）' : '', p.ar.join('、'), p.mix ? hr(p.mix) + (p.net ? ' · ' + yen(p.net / p.mix) + '/h' : '') : '没有工时记录'].filter(Boolean).join(' · '))}</small></a>`).join('');
    const calBody = `<div class="wk-nav"><button data-wm="-1" aria-label="上个月">‹</button><b>${Y} 年 ${M + 1} 月</b><button data-wm="1" aria-label="下个月">›</button>${isNow ? '' : '<button class="now" data-wm="0">本月</button>'}</div>
      ${hasR && ckinds.length ? `<div class="wk-cf" role="group" aria-label="日历筛选">${[['', '全部'], ...chips].map(k => `<button data-ck="${k[0]}" class="${(k[0] ? cur.includes(k[0]) : !cur) ? 'on' : ''}" aria-pressed="${k[0] ? cur.includes(k[0]) : !cur}">${k[0] ? `<i class="${k[0]}"></i>` : ''}${k[1]}</button>`).join('')}</div>` : ''}<div class="wk-cal${tone}" data-rows="${Math.ceil((lead + nd) / 7)}">${cal}</div>${legend}${dayBox}`;
    const numBody = `${cards}<div class="wk-h">${isNow ? '本月' : M + 1 + ' 月'}收入 · ${S.list.length} 首 · ${yen(S.inc)}</div>${delivered || '<div class="msg">这个月还没有收入</div>'}`;
    // ④ 专辑进度
    const am = {}; WK.rows.forEach(p => { if (single(p) || nCancel(p)) return; const g = am[p.al] || (am[p.al] = { name: p.al, total: 0, done: 0, last: '' }); g.total++; if (nDone(p)) g.done++; const l = last(p); if (l > g.last) g.last = l; });
    const albums = Object.values(am).filter(g => g.done < g.total).sort((a, b) => (a.last || '9') < (b.last || '9') ? -1 : 1);
    const alBody = albums.map(g => { const a = ago(g.last), stall = a != null && a >= 14; return `<div class="wk-al"><div class="t"><b>${G.esc(g.name)}</b><span class="${stall ? 'warn' : ''}">${g.done}/${g.total} 首 · ${a == null ? '还没开工' : a === 0 ? '今天动过' : a + ' 天' + (stall ? '没动了' : '前')}</span></div><div class="bar"><i style="width:${pct(g.done, g.total)}%"></i></div></div>`; }).join('');
    const stalled = albums.filter(g => { const a = ago(g.last); return a != null && a >= 14; }).length;
    const rpt = `<button class="wk-more" id="wkYear">${T0.getFullYear()} 年度总结 · 月报</button><div class="wk-rpt">推送到手机：<button data-rp="day">日报</button><button data-rp="week">周报</button><button data-rp="month">月报</button><span>每天 10:00 · 周日 21:00 · 每月 1 号</span></div>`;
    if (window.DK) return DK.work({ hero, cal: calBody.replace(dayBox || '\0', ''), dayBox, me, others, sh, owe: (TD && TD.owe) || [], norm, all, yen, bar, numBody, rpt, albums: albums.length ? alBody : '', isNow, M });
    if (window.PH) return PH.work({ hero, todo: todoBox(all), cal: calBody, after: '<div class="wk-after">' + bar + '</div>' + fold('num', (isNow ? '本月' : M + 1 + ' 月') + '数字', yen(S.inc) + ' · ' + hr(S.hrs), 0, numBody) + (albums.length ? fold('album', '专辑进度', albums.length + ' 张在做' + (stalled ? ' · ' + stalled + ' 张停了两周' : ''), stalled, alBody) : '') + rpt, me, others, sh, owe: (TD && TD.owe) || [], norm, all });
    return hero + todoBox(all) + calBody + '<div class="wk-after">' + bar + '</div>' + nowCard + meList
      + (sh.length ? fold('shelf', '搁置的', sh.length + ' 首 · 逾期很久没动', 0, sh.map(rowHtml).join('')) : '')
      + fold('wait', '等别人', others.length + ' 首' + (nudges ? ' · ' + nudges + ' 首该催了' : ''), nudges, waitBody)
      + fold('num', (isNow ? '本月' : M + 1 + ' 月') + '数字', yen(S.inc) + ' · ' + hr(S.hrs), 0, numBody)
      + rpt
      + (albums.length ? fold('album', '专辑进度', albums.length + ' 张在做' + (stalled ? ' · ' + stalled + ' 张停了两周' : ''), stalled, alBody) : '');
  };
  window.bindWork = () => {
    const q = s => G.root.querySelector(s), rt = q('#wkRetry'); if (rt) rt.onclick = () => { err = ''; load(true); G.render(); };
    G.root.querySelectorAll('.wk-fold').forEach(d => d.ontoggle = () => ls.set('insights:wf:' + d.dataset.wf, d.open ? '1' : '0'));
    G.root.querySelectorAll('[data-wm]').forEach(b => b.onclick = () => { const d = +b.dataset.wm; if (!d) { Y = T0.getFullYear(); M = T0.getMonth(); } else { const x = new Date(Y, M + d, 1); Y = x.getFullYear(); M = x.getMonth(); } day = ''; G.render(); });
    G.root.querySelectorAll('[data-ck]').forEach(b => b.onclick = () => { const k = b.dataset.ck; ck = !k ? '' : ck.includes(k) ? ck.replace(k, '') : ck + k; ls.set('insights:calkind', ck); G.render(); });
    G.root.querySelectorAll('[data-wk]').forEach(b => b.onclick = () => { const k = b.dataset.wk; kf = !k || kf === k ? '' : k; G.render(); });
    G.root.querySelectorAll('[data-wd]').forEach(b => b.onclick = () => { day = day === b.dataset.wd ? '' : b.dataset.wd; G.render(); const x = q('.wk-dayw'); if (x) x.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    G.root.querySelectorAll('[data-wt]').forEach(c => c.onclick = () => { const k = c.dataset.wt, v = prompt(k === 'inc' ? '月收入目标（元）' : '月工时目标（小时）', target(k)); if (v == null) return; const n = parseFloat(v); if (n > 0) { ls.set('insights:w' + k, n); G.render(); } });
    G.root.querySelectorAll('[data-rp]').forEach(b => b.onclick = async () => { const k = b.dataset.rp, nm = b.textContent; b.textContent = '发送中…';
      try { const j = await (await fetch(G.API + '/work/report?kind=' + k + '&send=1', { headers: { Authorization: 'Bearer ' + G.KEY } })).json(); b.textContent = nm; G.toast(j.ok ? (j.sent && j.sent.length ? nm + '已发到手机：' + j.title : nm + '已生成，但没有设备可推送') : '没发出去（' + (j.err || '') + '）', 3500); } catch (e) { b.textContent = nm; G.toast('没发出去，检查网络', 3000); } });
    const yr = q('#wkYear'); if (yr) yr.onclick = () => window.openReport(WK.rows);
    const al = q('#wkAll'); if (al) al.onclick = () => { allMe = !allMe; G.render(); };
    const td = q('.wk-todo'); if (td) td.ontoggle = () => { todoOpen = td.open; };
    if (window.DK) DK.bindWork({ clearDay: () => { day = ''; G.render(); } });
    countUp(); fitCal(); requestAnimationFrame(fitCal);
  };
})();
