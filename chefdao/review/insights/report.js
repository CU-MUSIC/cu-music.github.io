/* Insights 年度总结 / 月报：黑卡版（照 chefdao-poster 规范：#121212 深灰底、#e8e8ea 米白字（不用纯黑纯白）、DAO 字标、Inter 数字），不用彩色。
   数据就是「工作」页读到的 Notion 项目库（work.js 传进来的 rows）。交付 = 结束日期在这段里且没取消；收入按开始 / 结束日期各一半。
   分享图只放数量和时长：不带收入、歌名、客户名。 */
(() => {
  const G3 = { m: '#e8e8ea', e: '#8e8e93', r: '#48484a', v: '#636368' }, NAME = { m: '混音', e: '编辑', r: '录音', v: '修改' }, KS = ['m', 'e', 'r', 'v'];
  const FONT = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,900&family=Inter:wght@400;500;600&display=swap';
  const SANS = 'Inter,-apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Noto Sans SC",sans-serif';
  const css = `.rp{position:fixed;top:0;right:0;bottom:0;left:0;z-index:999;background:#121212;color:#e8e8ea;overflow:auto;-webkit-overflow-scrolling:touch;font-family:${SANS};font-feature-settings:"tnum";line-height:1.6;-webkit-font-smoothing:antialiased;animation:rpin .4s cubic-bezier(.2,.8,.2,1)}
.rp.out{opacity:0;transform:translateY(16px);transition:opacity .25s,transform .25s}
@keyframes rpin{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
.rp main{max-width:560px;margin:0 auto;padding:calc(env(safe-area-inset-top) + 14px) 22px calc(env(safe-area-inset-bottom) + 64px)}
.rp button{-webkit-appearance:none;border:0;font:inherit;color:inherit;cursor:pointer}
.rp .rp-hd{display:flex;align-items:center;justify-content:space-between;gap:12px}
.rp .rp-brand{display:flex;align-items:baseline;gap:10px;font-weight:600;font-size:17px;letter-spacing:-.01em;color:#a1a1a6}
.rp .rp-dao{font-family:Archivo,${SANS};font-weight:900;font-stretch:125%;letter-spacing:-.02em;font-size:22px;color:#e8e8ea}
.rp .rp-x{background:#242426;border-radius:999px;padding:6px 16px;font-size:15px;font-weight:500}
.rp .rp-tabs{display:flex;gap:8px;overflow-x:auto;margin:18px -22px 0;padding:0 22px;scrollbar-width:none}.rp .rp-tabs::-webkit-scrollbar{display:none}
.rp .rp-tabs button{flex:none;background:#242426;color:#a1a1a6;border-radius:999px;padding:7px 15px;font-size:15px;font-weight:500;transition:background .2s,color .2s}
.rp .rp-tabs .on{background:#e8e8ea;color:#000}
.rp .rp-fade{animation:rpup .6s cubic-bezier(.2,.8,.2,1) backwards}
@keyframes rpup{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.rp .rp-hero{text-align:center;padding:56px 0 44px}
.rp .rp-eyebrow{font-size:17px;font-weight:600;color:#86868b}
.rp h1{font-size:34px;line-height:1.18;font-weight:700;letter-spacing:-.01em;margin:6px 0 0}
.rp .rp-num{font-size:120px;line-height:1;font-weight:600;letter-spacing:-.045em;margin:20px 0 10px}
.rp .rp-num small{font-size:28px;font-weight:600;letter-spacing:0;margin-left:6px}
.rp .rp-sub{font-size:17px;color:#a1a1a6;margin:0}
.rp .rp-grid{display:grid;grid-template-columns:1fr 1fr;border-top:1.5px solid #2c2c2e}
.rp .rp-grid>div{padding:20px 0 22px;border-bottom:1.5px solid #2c2c2e;min-width:0}
.rp .rp-grid>div:nth-child(odd){padding-right:14px}.rp .rp-grid>div:nth-child(even){padding-left:18px;border-left:1.5px solid #2c2c2e}
.rp .rp-lb{font-size:14px;color:#86868b;font-weight:500}
.rp .rp-v{font-size:46px;line-height:1.1;font-weight:600;letter-spacing:-.035em;margin-top:4px}
.rp .rp-v small{font-size:17px;font-weight:600;letter-spacing:0;margin-left:4px}
.rp .rp-nt{font-size:13px;color:#86868b;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rp h2{font-size:22px;font-weight:700;letter-spacing:-.01em;margin:48px 0 14px}
.rp .rp-split{display:flex;height:8px;border-radius:4px;overflow:hidden;margin-bottom:6px}
.rp .rp-split i{display:block;transform-origin:left;animation:rpgrow .9s cubic-bezier(.2,.8,.2,1) backwards}
@keyframes rpgrow{from{transform:scaleX(0)}}
.rp .rp-row{display:flex;justify-content:space-between;align-items:baseline;gap:14px;padding:13px 0;border-bottom:1.5px solid #2c2c2e;font-size:17px}
.rp .rp-row span{color:#86868b;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rp .rp-row b{font-weight:600;white-space:nowrap}
.rp .rp-row i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:10px;vertical-align:1px}
.rp .rp-bars{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px;align-items:end;text-align:center;font-size:12px;color:#86868b}
.rp .rp-bars .rp-c{height:140px;display:flex;flex-direction:column-reverse;transform-origin:bottom;animation:rpgrowy .8s cubic-bezier(.2,.8,.2,1) backwards}
@keyframes rpgrowy{from{transform:scaleY(0)}}
.rp .rp-bars .rp-c i{display:block;border-top:1px solid #121212}.rp .rp-bars .rp-t{color:#e8e8ea;font-weight:600}
.rp .rp-heat{display:grid;grid-template-rows:repeat(7,12px);grid-auto-flow:column;grid-auto-columns:12px;gap:3px;overflow-x:auto;padding-bottom:6px;scrollbar-width:none}.rp .rp-heat::-webkit-scrollbar{display:none}
.rp .rp-heat i{border-radius:3px;background:#242426}.rp .rp-heat.rp-mo{grid-template-rows:none;grid-auto-flow:row;grid-template-columns:repeat(7,1fr);grid-auto-columns:auto;gap:6px}.rp .rp-heat.rp-mo i{aspect-ratio:1/1;border-radius:8px}
.rp .rp-pick{display:flex;gap:10px;margin-top:44px}.rp .rp-pick small{display:block;font-size:13px;font-weight:500;opacity:.6}.rp .rp-share{display:block;flex:1;margin-top:0;background:#e8e8ea;color:#000;font-weight:600;font-size:17px;padding:15px;border-radius:999px}
.rp .rp-shots{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;margin:18px -22px 0;padding:0 22px;scrollbar-width:none}.rp .rp-shots::-webkit-scrollbar{display:none}.rp .rp-shots img{flex:none;width:78%;scroll-snap-align:center;border-radius:18px;border:1.5px solid #2c2c2e;animation:rpup .5s cubic-bezier(.2,.8,.2,1) backwards}.rp .rp-shots img:nth-child(2){animation-delay:80ms}.rp .rp-shots img:nth-child(3){animation-delay:160ms}.rp .rp-shots img:nth-child(4){animation-delay:240ms}
.rp .rp-note{font-size:13px;color:#86868b;margin-top:18px;text-align:center}
@media (prefers-reduced-motion:reduce){.rp,.rp *{animation:none!important;transition:none!important}}`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const n1 = x => (Math.round(x * 10) / 10).toLocaleString('en-US'), yen = x => '¥' + Math.round(x).toLocaleString('en-US');
  const hhmm = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), md = k => (+k.slice(5, 7)) + ' 月 ' + (+k.slice(8)) + ' 日';
  const pctS = (a, b) => b ? Math.round(a / b * 100) + '%' : '—';
  const dayNo = s => Math.round(Date.parse(s + 'T00:00:00Z') / 864e5), isoNo = n => new Date(n * 864e5).toISOString().slice(0, 10);

  function stats(rows, pre) {   // pre = '2026-' 或 '2026-11-'
    const days = {}, songs = [], artists = {}, T = { m: 0, e: 0, r: 0, v: 0 }; let done = 0, inc = 0, mi = 0, mh = 0, untimed = 0;
    const In = d => !!d && d.startsWith(pre);
    rows.forEach(p => {
      let h = 0;
      for (const k in p.d) { if (!In(k)) continue; const v = p.d[k], r = Math.min(v, (p.dr && p.dr[k]) || 0), e = Math.min(v - r, (p.de && p.de[k]) || 0), x = Math.min(v - r - e, (p.dv && p.dv[k]) || 0), m = v - r - e - x;
        const d = days[k] || (days[k] = { m: 0, e: 0, r: 0, v: 0, h: 0 }); d.r += r; d.e += e; d.v += x; d.m += m; d.h += v; T.r += r; T.e += e; T.v += x; T.m += m; h += v; }
      const off = /取消/.test(p.st), fin = !off && In(p.ed);
      if (fin) { done++; if (!(p.h > 0)) untimed++; if (p.mix > 0 && p.net - (p.rec || 0) > 0) { mi += p.net - (p.rec || 0); mh += p.mix; } }
      if (!off) inc += p.sd && p.ed ? (In(p.sd) ? p.net / 2 : 0) + (In(p.ed) ? p.net / 2 : 0) : p.ed ? (In(p.ed) ? p.net : 0) : In(p.sd) ? p.net / 2 : 0;
      if (h > 0) songs.push({ n: p.n, h });
      if (h > 0 || fin) (p.ar || []).filter(a => !/chef ?dao/i.test(a)).forEach(a => { artists[a] = (artists[a] || 0) + 1; });
    });
    let otN = 0, otOk = 0, lateM = 0, lateK = '', cyc = []; const lateD = new Set();
    rows.forEach(p => { if (/取消/.test(p.st)) return;
      if (In(p.ed) && p.dl) { otN++; if (p.ed <= p.dl) otOk++; }
      if (In(p.ed) && p.sd && p.sd <= p.ed) cyc.push(dayNo(p.ed) - dayNo(p.sd));
      for (const k in (p.lt || {})) if (In(k)) { const v = p.lt[k]; if (v >= 1440) lateD.add(k); if (v > lateM) { lateM = v; lateK = k; } } });
    cyc.sort((a, b) => a - b);
    const ks = Object.keys(days).sort(); let run = 0, best = 0, prev = 0;
    ks.forEach(k => { const x = dayNo(k); run = x === prev + 1 ? run + 1 : 1; prev = x; best = Math.max(best, run); });
    return { days, nd: ks.length, T, h: T.m + T.e + T.r + T.v, done, inc, rate: mh > 0 ? mi / mh : 0, untimed, streak: best,
      songs: songs.sort((a, b) => b.h - a.h), ot: { n: otN, ok: otOk }, cyc: cyc.length ? cyc[Math.floor(cyc.length / 2)] : null, late: lateM ? { m: lateM, k: lateK } : null, lateN: lateD.size, artists: Object.entries(artists).sort((a, b) => b[1] - a[1]) };
  }

  async function shareImgs(S, o) {   // 朋友圈组图，1080×1440 黑卡：只放数量和时长，不放收入、艺人、歌名
    try { await Promise.all(['600 40px Inter', '900 40px Archivo'].map(f => document.fonts.load(f))); } catch (e) {}
    const tr = [S.ot.n ? ['按截止日期交付', pctS(S.ot.ok, S.ot.n)] : null, o.yr && o.yr.vs ? ['平均每首', n1(o.yr.ver / o.yr.vs) + ' 版'] : null, o.yr && o.yr.top && o.yr.top.n > 1 ? ['改得最多的一首', o.yr.top.n + ' 版'] : null, o.yr && o.yr.cm ? ['客户时间点意见', o.yr.cm + ' 条'] : null, o.yr && o.yr.lh ? ['客户在审听页听了', Math.round(o.yr.lh) + ' 小时'] : null, S.cyc != null ? ['开工到交付', S.cyc + ' 天'] : null].filter(Boolean).slice(0, 5);
    const W = 1080, H = 1440, out = [], N = (o.sel ? 3 : 4) + (tr.length >= 2 ? 1 : 0), heatA = h => `rgba(245,245,247,${Math.min(1, .2 + h / 6 * .8).toFixed(2)})`;
    const card = (i, title, sub, body) => {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), F = (w, s, f) => { x.font = `${w} ${s}px ${f || SANS}`; };
      x.fillStyle = '#121212'; x.fillRect(0, 0, W, H); x.textAlign = 'left';
      x.fillStyle = '#e8e8ea'; F(900, 46, 'Archivo,' + SANS); x.fillText('DAO', 90, 150); const bw = x.measureText('DAO').width;
      x.fillStyle = '#a1a1a6'; F(600, 40); x.fillText(o.en, 90 + bw + 22, 150);
      x.fillStyle = '#e8e8ea'; F(700, 86); x.fillText(title, 90, 290);
      if (sub) { x.fillStyle = '#a1a1a6'; F(400, 38); x.fillText(sub, 90, 360); }
      body(x, F);
      F(600, 28); x.fillStyle = '#86868b'; x.fillText('CU MUSIC', 90, H - 80); x.textAlign = 'right'; x.fillText(String(i).padStart(2, '0') + ' / ' + String(N).padStart(2, '0'), W - 90, H - 80);
      if (o.r === '916') { const t = document.createElement('canvas'); t.width = W; t.height = 1920; const tx = t.getContext('2d'); tx.fillStyle = '#121212'; tx.fillRect(0, 0, W, 1920); tx.drawImage(c, 0, 240); out.push(t.toDataURL('image/png')); }
      else out.push(c.toDataURL('image/png'));
    };
    const big = (x, F, v, u, y) => { x.fillStyle = '#e8e8ea'; F(600, 300); x.fillText(v, 80, y); const w = x.measureText(v).width; F(600, 64); x.fillText(u, 104 + w, y); };
    // 1 封面：交付数
    card(1, o.h1, '', (x, F) => { big(x, F, String(S.done), '首', 640);
      let y = 760; [['开工', S.nd + ' 天'], ['工作时长', Math.round(S.h) + ' 小时'], S.streak > 1 ? ['最长连续开工', S.streak + ' 天'] : null].filter(Boolean).forEach(([l, v]) => {
        x.fillStyle = '#2c2c2e'; x.fillRect(90, y, 900, 2); F(400, 36); x.fillStyle = '#86868b'; x.textAlign = 'left'; x.fillText(l, 90, y + 74);
        F(600, 40); x.fillStyle = '#e8e8ea'; x.textAlign = 'right'; x.fillText(v, 990, y + 74); x.textAlign = 'left'; y += 112; });
      x.fillStyle = '#2c2c2e'; x.fillRect(90, y, 900, 2); });
    // 2 时间花在哪
    card(2, '时间花在哪', S.nd ? '开工日平均 ' + n1(S.h / S.nd) + ' 小时' : '', (x, F) => { big(x, F, String(Math.round(S.h)), '小时', 680);
      let y = 790; const ks = KS.filter(k => k !== 'v' || S.T.v > 0), gap = ks.length > 3 ? 112 : 140; ks.forEach(k => { const p = S.h ? S.T[k] / S.h : 0;
        F(600, 44); x.fillStyle = '#e8e8ea'; x.textAlign = 'left'; x.fillText(NAME[k], 90, y); x.textAlign = 'right'; F(500, 40); x.fillStyle = '#a1a1a6'; x.fillText(Math.round(S.T[k]) + ' 小时 · ' + Math.round(p * 100) + '%', 990, y); x.textAlign = 'left';
        x.fillStyle = '#242426'; x.fillRect(90, y + 30, 900, 16); x.fillStyle = G3[k]; x.fillRect(90, y + 30, Math.max(p > 0 ? 16 : 0, 900 * p), 16); y += gap; });
      if (S.late) { F(400, 36); x.fillStyle = '#86868b'; x.fillText('最晚收工', 90, y + 10); F(600, 40); x.fillStyle = '#e8e8ea'; x.textAlign = 'right'; x.fillText(hhmm(S.late.m) + (S.lateN ? ' · 过了午夜 ' + S.lateN + ' 天' : ''), 990, y + 10); x.textAlign = 'left'; } });
    // 3 每个月（全年才有）
    if (!o.sel) card(3, o.busy ? '最忙的是 ' + o.busy.i + ' 月' : '每个月', o.busy ? o.busy.i + ' 月工作 ' + Math.round(o.busy.s.h) + ' 小时，交付 ' + o.busy.s.done + ' 首' : '', (x, F) => {
      const gw = 16, cw = (900 - 11 * gw) / 12, top = Math.max(1, ...o.months.map(m => m.s.h)), base = 1150, hh = 640;
      for (let i = 0; i < 12; i++) { const m = o.months[i], cx = 90 + i * (cw + gw); x.fillStyle = '#242426'; x.fillRect(cx, base - hh, cw, hh);
        if (m) { let y = base; KS.forEach(k => { const h = m.s.T[k] / top * hh; if (h > 0) { x.fillStyle = G3[k]; x.fillRect(cx, y - h, cw, h); y -= h + (h > 4 ? 2 : 0); } }); }
        F(m && o.busy && m.i === o.busy.i ? 700 : 500, 30); x.fillStyle = m && o.busy && m.i === o.busy.i ? '#e8e8ea' : '#86868b'; x.textAlign = 'center'; x.fillText(String(i + 1), cx + cw / 2, base + 56); }
      x.textAlign = 'left'; });
    // 交付和审听：给客户看的信任感（不带歌名）
    if (tr.length >= 2) { const lead = tr[0]; card(o.sel ? 3 : 4, '交付和审听', '', (x, F) => {
      F(400, 38); x.fillStyle = '#a1a1a6'; x.fillText(lead[0], 90, 470); big(x, F, lead[1].replace(/ .*$/, '').replace(/[^\d.%]/g, ''), lead[1].replace(/^[\d.%]+\s*/, '') || ' ', 760);
      let y = 860; tr.slice(1).forEach(([l, v]) => { x.fillStyle = '#2c2c2e'; x.fillRect(90, y, 900, 2); F(400, 36); x.fillStyle = '#86868b'; x.textAlign = 'left'; x.fillText(l, 90, y + 74);
        F(600, 40); x.fillStyle = '#e8e8ea'; x.textAlign = 'right'; x.fillText(v, 990, y + 74); x.textAlign = 'left'; y += 112; }); x.fillStyle = '#2c2c2e'; x.fillRect(90, y, 900, 2); }); }
    // 4 每一天：全年 = 每月一行；单月 = 月历
    card(N, '开工 ' + S.nd + ' 天', S.streak > 1 ? '最长连续 ' + S.streak + ' 天' : '', (x, F) => {
      const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.fill(); };
      const cell = (k, X, Y, z) => { const v = S.days[k]; x.fillStyle = v ? heatA(v.h) : '#242426'; rr(X, Y, z, z, z * .22); };
      if (!o.sel) { const z = 22, g = 4.2, L = 180;
        for (let m = 1; m <= 12; m++) { const Y = 470 + (m - 1) * 66, nd = new Date(o.Y, m, 0).getDate(); F(500, 30); x.fillStyle = '#86868b'; x.fillText(m + ' 月', 90, Y + 24);
          for (let d = 1; d <= nd; d++) cell(o.Y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'), L + (d - 1) * (z + g), Y, z); } }
      else { const z = 112, g = 16, first = new Date(o.Y, o.sel - 1, 1), lead = (first.getDay() + 6) % 7, nd = new Date(o.Y, o.sel, 0).getDate();
        F(500, 30); x.fillStyle = '#86868b'; x.textAlign = 'center'; '一二三四五六日'.split('').forEach((w, i) => x.fillText(w, 90 + i * (z + g) + z / 2, 470));
        for (let d = 1; d <= nd; d++) { const p = lead + d - 1, X = 90 + (p % 7) * (z + g), Y = 500 + Math.floor(p / 7) * (z + g), k = o.Y + '-' + String(o.sel).padStart(2, '0') + '-' + String(d).padStart(2, '0'), v = S.days[k];
          cell(k, X, Y, z); F(600, 32); x.fillStyle = !v ? '#86868b' : .2 + v.h / 6 * .8 > .6 ? '#000' : '#e8e8ea'; x.fillText(String(d), X + z / 2, Y + z / 2 + 11); }
        x.textAlign = 'left'; } });
    return out;
  }

  const still = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countUp(root) {   // 大数字从 0 数上去
    root.querySelectorAll('[data-n]').forEach(el => {
      const v = +el.dataset.n, d = +el.dataset.d || 0, f = t => d ? (Math.round(t * 10) / 10).toFixed(1) : Math.round(t).toLocaleString('en-US');
      if (still() || !v) { el.textContent = f(v); return; }
      const t0 = performance.now(), dur = 900, step = now => { const k = Math.min(1, (now - t0) / dur); el.textContent = f(v * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }

  window.openReport = rows => {
    if (!document.getElementById('rpcss')) { const st = document.createElement('style'); st.id = 'rpcss'; st.textContent = css; document.head.appendChild(st); }
    if (!document.getElementById('rpfont')) { const l = document.createElement('link'); l.id = 'rpfont'; l.rel = 'stylesheet'; l.href = FONT; document.head.appendChild(l); }
    const now = new Date(), Y = now.getFullYear(), ym = m => Y + '-' + String(m).padStart(2, '0') + '-';
    const el = document.createElement('div'); el.className = 'rp'; document.body.appendChild(el); document.body.style.overflow = 'hidden';
    const close = () => { el.classList.add('out'); document.body.style.overflow = ''; setTimeout(() => el.remove(), 260); };
    let sel = 0;   // 0 = 全年，1–12 = 月报
    let YR = null; try { const c = JSON.parse(localStorage.getItem('insights:yr') || 'null'); if (c && c.y === Y) YR = c; } catch (e) {}
    const yrFill = () => { const a = el.querySelector('[data-yra]'), d = el.querySelector('[data-yrd]'); if (!a || !YR) return; const b = YR.m[sel] || {};
      const rows = [b.top && b.top.n > 1 ? ['改得最多的一首', esc(b.top.t) + ' · ' + b.top.n + ' 版'] : null, b.vs ? ['平均每首', n1(b.ver / b.vs) + ' 版（' + b.vs + ' 首传过新版）'] : null,
        b.cm ? ['客户的时间点意见', b.cm + ' 条' + (b.fx ? ' · 标了已改 ' + b.fx + ' 条' : '')] : null, b.lh ? ['客户在审听页听了', n1(b.lh) + ' 小时 · 听完 ' + b.ends + ' 遍'] : null,
        b.who ? ['听众', b.who + ' 人' + (b.ctry > 1 ? ' · ' + b.ctry + ' 个国家 / 地区' : '')] : null, b.plays && b.peak != null ? ['客户最常在', b.peak + ' 点听'] : null].filter(Boolean);
      a.innerHTML = rows.length ? `<section class="rp-fade"><h2>审听</h2>${rows.map(([l, v]) => `<div class="rp-row"><span>${l}</span><b>${v}</b></div>`).join('')}</section>` : '';
      d.innerHTML = (b.fast && b.fast.n ? `<div class="rp-row"><span>下单到第一版（平均）</span><b>${n1(b.fast.d)} 天</b></div>` : '') + (b.ontime && b.ontime.n ? `<div class="rp-row"><span>第一版按预计日期交出</span><b>${b.ontime.ok} / ${b.ontime.n} · ${pctS(b.ontime.ok, b.ontime.n)}</b></div>` : ''); };
    try { const G = window.__ins; fetch(G.API + '/yr?y=' + Y, { headers: { Authorization: 'Bearer ' + G.KEY } }).then(r => r.json()).then(j => { if (j && j.ok && j.m) { YR = j; try { localStorage.setItem('insights:yr', JSON.stringify(j)); } catch (e) {} yrFill(); } }).catch(() => {}); } catch (e) {}
    const draw = () => {
      const S = stats(rows, sel ? ym(sel) : Y + '-');
      const months = Array.from({ length: now.getMonth() + 1 }, (_, i) => ({ i: i + 1, s: stats(rows, ym(i + 1)) })), top = Math.max(1, ...months.map(m => m.s.h));
      const busy = months.slice().sort((a, b) => b.s.h - a.s.h)[0], maxDay = Object.entries(S.days).sort((a, b) => b[1].h - a[1].h)[0];
      const four = sel ? (maxDay ? ['最长的一天', maxDay[1].h, 1, '小时', (+maxDay[0].slice(5, 7)) + ' 月 ' + (+maxDay[0].slice(8)) + ' 日'] : null)
        : (busy && busy.s.h ? ['最忙的月份', busy.i, 0, '月', n1(busy.s.h) + ' 小时 · 交付 ' + busy.s.done + ' 首'] : null);
      const tile = (l, v, d, u, nt) => `<div><div class="rp-lb">${l}</div><div class="rp-v"><b data-n="${v}" data-d="${d}">0</b><small>${u}</small></div>${nt ? `<div class="rp-nt">${nt}</div>` : ''}</div>`;
      const pc = k => S.h ? Math.round(S.T[k] / S.h * 100) : 0;
      let heat = ''; const from = dayNo(sel ? ym(sel) + '01' : Y + '-01-01'), to = dayNo(sel ? isoNo(Date.UTC(Y, sel, 0) / 864e5) : Y + '-12-31');
      for (let i = 0; i < (new Date(from * 864e5).getUTCDay() + 6) % 7; i++) heat += '<i style="visibility:hidden"></i>';
      for (let d = from; d <= to; d++) { const k = isoNo(d), v = S.days[k]; heat += `<i title="${k}${v ? ' · ' + n1(v.h) + 'h' : ''}"${v ? ` style="background:rgba(245,245,247,${Math.min(1, .2 + v.h / 6 * .8).toFixed(2)})"` : ''}></i>`; }
      el.innerHTML = `<main><div class="rp-hd"><div class="rp-brand"><span class="rp-dao">DAO</span><span>${sel ? 'Monthly' : 'Year in Review'}</span></div><button class="rp-x" data-x>完成</button></div>
        <div class="rp-tabs"><button data-m="0" class="${sel ? '' : 'on'}">${Y} 全年</button>${months.map(m => `<button data-m="${m.i}" class="${sel === m.i ? 'on' : ''}">${m.i} 月</button>`).join('')}</div>
        <section class="rp-hero rp-fade"><div class="rp-eyebrow">${sel ? Y + ' 年 ' + sel + ' 月' : Y}</div><h1>${sel ? '这个月，交付了' : '这一年，交付了'}</h1>
          <div class="rp-num"><b data-n="${S.done}">0</b><small>首</small></div><p class="rp-sub">开工 ${S.nd} 天 · 工作 ${n1(S.h)} 小时</p></section>
        <div class="rp-grid rp-fade" style="animation-delay:120ms">${tile('开工', S.nd, 0, '天', S.streak > 1 ? '最长连续 ' + S.streak + ' 天' : '')}${tile('工作', S.h, 1, '小时', S.nd ? '开工日平均 ' + n1(S.h / S.nd) + ' 小时' : '')}${tile('合作艺人', S.artists.length, 0, '位', esc(S.artists.slice(0, 2).map(a => a[0]).join('、')))}${four ? tile(...four) : '<div></div>'}</div>
        <section class="rp-fade" style="animation-delay:200ms"><h2>时间花在哪</h2><div class="rp-split">${KS.map((k, i) => `<i style="background:${G3[k]};width:${S.h ? S.T[k] / S.h * 100 : 0}%;animation-delay:${300 + i * 80}ms"></i>`).join('')}</div>
          ${KS.filter(k => k !== 'v' || S.T.v > 0).map(k => `<div class="rp-row"><span><i style="background:${G3[k]}"></i>${NAME[k]}</span><b>${n1(S.T[k])} 小时 · ${pc(k)}%</b></div>`).join('')}</section>
        ${sel ? '' : `<section class="rp-fade" style="animation-delay:260ms"><h2>每个月</h2><div class="rp-bars">${months.map((m, i) => `<div><div class="rp-c" style="animation-delay:${350 + i * 40}ms">${KS.map(k => `<i style="background:${G3[k]};height:${m.s.T[k] / top * 100}%"></i>`).join('')}</div><div class="${m === busy ? 'rp-t' : ''}">${m.i}</div></div>`).join('')}</div></section>`}
        ${S.ot.n || S.cyc != null ? `<section><h2>交付</h2>${S.ot.n ? `<div class="rp-row"><span>按截止日期交付</span><b>${S.ot.ok} / ${S.ot.n} 首 · ${pctS(S.ot.ok, S.ot.n)}</b></div>` : ''}${S.cyc != null ? `<div class="rp-row"><span>从开工到交付（中位数）</span><b>${S.cyc} 天</b></div>` : ''}<div data-yrd></div></section>` : '<div data-yrd></div>'}
        <div data-yra></div>
        ${S.late ? `<section><h2>深夜</h2><div class="rp-row"><span>最晚收工</span><b>${hhmm(S.late.m)} · ${md(S.late.k)}</b></div>${S.lateN ? `<div class="rp-row"><span>过了午夜还在做</span><b>${S.lateN} 天</b></div>` : ''}</section>` : ''}
        <section class="rp-fade" style="animation-delay:300ms"><h2>每一天</h2><div class="rp-heat${sel ? ' rp-mo' : ''}">${heat}</div></section>
        <section><h2>收入</h2><div class="rp-row"><span>收入</span><b>${yen(S.inc)}</b></div><div class="rp-row"><span>混音时薪</span><b>${S.rate ? yen(S.rate) + ' / 小时' : '—'}</b></div></section>
        <a class="rp-share" style="display:block;text-align:center;text-decoration:none;margin-top:44px" href="/chefdao/review/insights/y26/story/" target="_blank">▶ 播放 2026 年度故事</a><div class="rp-pick" style="margin-top:10px"><button class="rp-share" data-share="34">3:4 组图<small>朋友圈 · 小红书</small></button><button class="rp-share" data-share="916">9:16 组图<small>抖音</small></button></div><div data-img></div>
        <div class="rp-note">分享图不含收入、艺人和歌名 · 工时只算有记录的部分${S.untimed ? '，有 ' + S.untimed + ' 首交付没有工时记录' : ''}${sel || (now.getMonth() === 11 && now.getDate() === 31) ? '' : ' · 数字截到今天'}</div></main>`;
      const hm = el.querySelector('.rp-heat'); if (!sel) hm.scrollLeft = Math.ceil((dayNo(now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0')) - from + 7) / 7) * 15 - hm.clientWidth;   // 全年横着放不下，停在今天这一周
      el.querySelector('[data-x]').onclick = close;
      el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const left = el.querySelector('.rp-tabs').scrollLeft; sel = +b.dataset.m; draw(); el.querySelector('.rp-tabs').scrollLeft = left; el.scrollTop = 0; });
      el.querySelectorAll('[data-share]').forEach(sb => sb.onclick = async e => { const b = e.currentTarget, keep = b.innerHTML; b.textContent = '生成中…';
        const srcs = await shareImgs(S, { sel, Y, en: sel ? 'Monthly' : 'Year in Review', h1: sel ? Y + ' 年 ' + sel + ' 月，交付了' : Y + ' 年，交付了', busy: busy && busy.s.h ? busy : null, months, yr: YR && YR.m[sel], r: b.dataset.share });
        b.innerHTML = keep; const box = el.querySelector('[data-img]'); box.innerHTML = `<div class="rp-shots">${srcs.map((u, i) => `<img alt="分享图 ${i + 1}" src="${u}">`).join('')}</div><div class="rp-note">左右滑动 · 长按每张保存到相册 · 共 ${srcs.length} 张 · ${b.dataset.share === '916' ? '9:16' : '3:4'}</div>`; box.scrollIntoView({ behavior: 'smooth' }); });
      yrFill(); countUp(el);
    };
    draw();
  };
})();
