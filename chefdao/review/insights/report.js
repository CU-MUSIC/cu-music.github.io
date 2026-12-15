/* Insights 年度总结 / 月报：同一套版式，数据就是「工作」页读到的 Notion 项目库（work.js 传进来的 rows）。
   交付 = 结束日期在这段里且没取消；收入按开始 / 结束日期各一半（和 Worker 的月报一致）。分享图不带收入和名字。 */
(() => {
  const C = { m: '#f0894a', e: '#6e879c', r: '#e2dfd8' }, NAME = { m: '混音', e: '编辑', r: '录音' };
  const css = `.rp{position:fixed;inset:0;z-index:999;background:#171b20;color:#e2dfd8;overflow:auto;-webkit-overflow-scrolling:touch;animation:rpin .35s ease;line-height:1.7}
.rp.out{opacity:0;transform:translateY(12px);transition:.25s}@keyframes rpin{from{opacity:0;transform:translateY(14px)}}
.rp main{max-width:520px;margin:0 auto;padding:calc(env(safe-area-inset-top) + 14px) 18px calc(env(safe-area-inset-bottom) + 60px)}
.rp button{border:0;font:inherit;color:inherit;cursor:pointer;background:#1f252c;border-radius:999px;padding:6px 14px;font-size:14px}
.rp .hd{display:flex;justify-content:space-between;gap:10px}.rp .tabs{display:flex;gap:6px;overflow-x:auto;margin:14px 0;scrollbar-width:none}.rp .tabs button{flex:none}.rp .tabs .on{background:#f0894a;color:#171b20;font-weight:700}
.rp .big{padding:26px 0;border-bottom:.5px solid #2c333b;animation:rpin .6s ease backwards}.rp .big span{display:block;color:#8e969d;font-size:15px}.rp .big b{font-size:72px;line-height:1.1;letter-spacing:-.03em;font-variant-numeric:tabular-nums;color:#f0894a;overflow-wrap:anywhere}.rp .big small{font-size:18px;margin-left:6px}.rp .big em{display:block;font-style:normal;font-size:15px;color:#8e969d}
.rp h3{font-size:17px;margin:30px 0 10px}.rp .box{background:#1f252c;border-radius:16px;padding:14px 16px}
.rp .split{display:flex;height:14px;border-radius:7px;overflow:hidden}.rp .lg{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:10px;font-size:14px}.rp .lg i{display:inline-block;width:9px;height:9px;border-radius:5px;margin-right:6px}
.rp .bars{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;align-items:end;text-align:center;font-size:11px;color:#8e969d}.rp .bars .c{height:120px;display:flex;flex-direction:column-reverse}.rp .bars .c i{display:block;width:100%}
.rp .heat{display:grid;grid-template-rows:repeat(7,11px);grid-auto-flow:column;grid-auto-columns:11px;gap:3px;overflow-x:auto;padding-bottom:4px}.rp .heat i{border-radius:3px;background:#2c333b}
.rp .row{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-top:.5px solid #2c333b;font-size:15px}.rp .row:first-child{border-top:0}.rp .row b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rp .row span{color:#8e969d;white-space:nowrap}
.rp .note{font-size:13px;color:#8e969d;margin-top:22px}.rp .share{display:block;width:100%;margin-top:26px;background:#f0894a;color:#171b20;font-weight:700;font-size:16px;padding:12px}.rp img{display:block;width:100%;border-radius:16px;margin-top:14px}
@media (prefers-reduced-motion:reduce){.rp,.rp .big{animation:none}}`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const n1 = x => (Math.round(x * 10) / 10).toLocaleString('en-US'), yen = x => '¥' + Math.round(x).toLocaleString('en-US');
  const dayNo = s => Math.round(Date.parse(s + 'T00:00:00Z') / 864e5), isoNo = n => new Date(n * 864e5).toISOString().slice(0, 10);

  function stats(rows, pre) {   // pre = '2026-' 或 '2026-11-'
    const days = {}, songs = [], artists = {}, T = { m: 0, e: 0, r: 0 }; let done = 0, inc = 0, mi = 0, mh = 0, untimed = 0;
    const In = d => !!d && d.startsWith(pre);
    rows.forEach(p => {
      let h = 0;
      for (const k in p.d) { if (!In(k)) continue; const v = p.d[k], r = Math.min(v, (p.dr && p.dr[k]) || 0), e = Math.min(v - r, (p.de && p.de[k]) || 0), m = v - r - e;
        const d = days[k] || (days[k] = { m: 0, e: 0, r: 0, h: 0 }); d.r += r; d.e += e; d.m += m; d.h += v; T.r += r; T.e += e; T.m += m; h += v; }
      const off = /取消/.test(p.st), fin = !off && In(p.ed);
      if (fin) { done++; if (!(p.h > 0)) untimed++; if (p.mix > 0 && p.net > 0) { mi += p.net; mh += p.mix; } }
      if (!off) inc += p.sd && p.ed ? (In(p.sd) ? p.net / 2 : 0) + (In(p.ed) ? p.net / 2 : 0) : p.ed ? (In(p.ed) ? p.net : 0) : In(p.sd) ? p.net / 2 : 0;
      if (h > 0) songs.push({ n: p.n, h });
      if (h > 0 || fin) (p.ar || []).filter(a => !/chef ?dao/i.test(a)).forEach(a => { artists[a] = (artists[a] || 0) + 1; });
    });
    const ks = Object.keys(days).sort(); let run = 0, best = 0, prev = 0;
    ks.forEach(k => { const x = dayNo(k); run = x === prev + 1 ? run + 1 : 1; prev = x; best = Math.max(best, run); });
    return { days, nd: ks.length, T, h: T.m + T.e + T.r, done, inc, rate: mh > 0 ? mi / mh : 0, untimed, streak: best,
      songs: songs.sort((a, b) => b.h - a.h), artists: Object.entries(artists).sort((a, b) => b[1] - a[1]) };
  }

  function shareImg(S, title) {   // 只放数量和时间：不带收入、歌名、客户名
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1440; const x = c.getContext('2d'), F = (w, s) => x.font = `${w} ${s}px -apple-system,"PingFang SC",sans-serif`;
    x.fillStyle = '#171b20'; x.fillRect(0, 0, 1080, 1440);
    x.fillStyle = '#8e969d'; F(600, 34); x.fillText('CHEFDAO · ENGINEER', 90, 130); x.fillStyle = '#e2dfd8'; F(700, 76); x.fillText(title, 90, 230);
    [['交付作品', S.done, '首'], ['开工', S.nd, '天'], ['工作时长', Math.round(S.h), '小时'], ['合作艺人', S.artists.length, '位']].forEach(([l, v, u], i) => {
      const y = 380 + i * 220; x.fillStyle = '#8e969d'; F(500, 36); x.fillText(l, 90, y); x.fillStyle = '#f0894a'; F(800, 130); x.fillText(String(v), 90, y + 130);
      const w = x.measureText(String(v)).width; x.fillStyle = '#e2dfd8'; F(500, 40); x.fillText(u, 110 + w, y + 130); });
    let at = 90; if (S.h) ['m', 'e', 'r'].forEach(k => { const w = 900 * S.T[k] / S.h; x.fillStyle = C[k]; x.fillRect(at, 1290, w, 22); at += w; });
    F(500, 30); at = 90; ['m', 'e', 'r'].forEach(k => { x.fillStyle = C[k]; x.fillText('● ' + NAME[k], at, 1370); at += 170; });
    return c.toDataURL('image/png');
  }

  window.openReport = rows => {
    if (!document.getElementById('rpcss')) { const st = document.createElement('style'); st.id = 'rpcss'; st.textContent = css; document.head.appendChild(st); }
    const now = new Date(), Y = now.getFullYear(), ym = m => Y + '-' + String(m).padStart(2, '0') + '-';
    const el = document.createElement('div'); el.className = 'rp'; document.body.appendChild(el); document.body.style.overflow = 'hidden';
    const close = () => { el.classList.add('out'); document.body.style.overflow = ''; setTimeout(() => el.remove(), 260); };
    let sel = 0;   // 0 = 全年，1–12 = 月报
    const draw = () => {
      const S = stats(rows, sel ? ym(sel) : Y + '-'), title = sel ? Y + ' 年 ' + sel + ' 月' : Y + ' 年度总结';
      const months = Array.from({ length: now.getMonth() + 1 }, (_, i) => ({ i: i + 1, s: stats(rows, ym(i + 1)) })), top = Math.max(1, ...months.map(m => m.s.h));
      const busy = months.slice().sort((a, b) => b.s.h - a.s.h)[0];
      const big = (l, v, u, note, i) => `<div class="big" style="animation-delay:${i * 90}ms"><span>${l}</span><b>${v}</b><small>${u}</small>${note ? `<em>${note}</em>` : ''}</div>`;
      const kinds = ['m', 'e', 'r'];
      let heat = ''; const from = dayNo(sel ? ym(sel) + '01' : Y + '-01-01'), to = dayNo(sel ? isoNo(Date.UTC(Y, sel, 0) / 864e5) : Y + '-12-31');
      for (let i = 0; i < (new Date(from * 864e5).getUTCDay() + 6) % 7; i++) heat += '<i style="visibility:hidden"></i>';
      for (let d = from; d <= to; d++) { const k = isoNo(d), v = S.days[k]; heat += `<i title="${k}${v ? ' · ' + n1(v.h) + 'h' : ''}"${v ? ` style="background:rgba(240,137,74,${Math.min(1, .25 + v.h / 6 * .75).toFixed(2)})"` : ''}></i>`; }
      el.innerHTML = `<main><div class="hd"><b>${title}</b><button data-x>关闭</button></div>
        <div class="tabs"><button data-m="0" class="${sel ? '' : 'on'}">全年</button>${months.map(m => `<button data-m="${m.i}" class="${sel === m.i ? 'on' : ''}">${m.i} 月</button>`).join('')}</div>
        ${big(sel ? '这个月交付了' : '这一年交付了', S.done, '首', '', 0)}
        ${big('开工', S.nd, '天', S.streak > 1 ? '最长连续 ' + S.streak + ' 天' : '', 1)}
        ${big('工作了', n1(S.h), '小时', S.nd ? '开工日平均 ' + n1(S.h / S.nd) + ' 小时' : '', 2)}
        ${big('合作艺人', S.artists.length, '位', S.artists.slice(0, 3).map(a => esc(a[0])).join('、'), 3)}
        ${!sel && busy && busy.s.h ? big('最忙的月份', busy.i, '月', n1(busy.s.h) + ' 小时 · 交付 ' + busy.s.done + ' 首', 4) : ''}
        <h3>时间花在哪</h3><div class="box"><div class="split">${kinds.map(k => `<i style="background:${C[k]};width:${S.h ? S.T[k] / S.h * 100 : 0}%"></i>`).join('')}</div>
          <div class="lg">${kinds.map(k => `<span><i style="background:${C[k]}"></i>${NAME[k]} ${n1(S.T[k])}h · ${S.h ? Math.round(S.T[k] / S.h * 100) : 0}%</span>`).join('')}</div></div>
        ${sel ? '' : `<h3>每个月</h3><div class="box"><div class="bars">${months.map(m => `<div><div class="c">${['m', 'e', 'r'].map(k => `<i style="background:${C[k]};height:${m.s.T[k] / top * 100}%"></i>`).join('')}</div>${m.i}月</div>`).join('')}</div></div>`}
        <h3>${sel ? '每一天' : '全年每一天'}</h3><div class="box"><div class="heat">${heat}</div></div>
        ${S.songs.length ? `<h3>花时间最多的歌</h3><div class="box">${S.songs.slice(0, 5).map(s => `<div class="row"><b>${esc(s.n)}</b><span>${n1(s.h)}h</span></div>`).join('')}</div>` : ''}
        <h3>收入</h3><div class="box"><div class="row"><b>收入</b><span>${yen(S.inc)}</span></div><div class="row"><b>混音时薪</b><span>${S.rate ? yen(S.rate) + '/h' : '—'}</span></div></div>
        <button class="share" data-share>生成分享图（不含收入和名字）</button><div data-img></div>
        <div class="note">工时只算有记录的部分${S.untimed ? '，这段里有 ' + S.untimed + ' 首交付没有工时记录' : ''}。${sel || now.getMonth() === 11 && now.getDate() === 31 ? '' : '今年还没过完，数字截到今天。'}</div></main>`;
      const hm = el.querySelector('.heat'); if (!sel) hm.scrollLeft = Math.ceil((dayNo(now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0')) - from + 7) / 7) * 14 - hm.clientWidth;   // 全年的格子横着放不下，停在今天这一周
      el.querySelector('[data-x]').onclick = close;
      el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const left = el.querySelector('.tabs').scrollLeft; sel = +b.dataset.m; draw(); el.querySelector('.tabs').scrollLeft = left; });
      el.querySelector('[data-share]').onclick = () => { const box = el.querySelector('[data-img]'); box.innerHTML = `<img alt="${title}分享图" src="${shareImg(S, title)}"><div class="note">长按图片保存到相册</div>`; box.scrollIntoView({ behavior: 'smooth' }); };
    };
    draw();
  };
})();
