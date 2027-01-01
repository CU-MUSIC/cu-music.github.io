/* Insights「录音档期」页 —— 读 Apple 日历（Worker GET/POST /reccal），按天列出未来 4 周：
   每天客户还能约的时段（价格页「预约录音」就按这个灰掉）+ 当天的日程。
   日历清单在页底「连接的日历」里加 / 删；排课、排录音直接在 Apple 日历里做，这里只读。 */
(() => {
  const G = new Proxy({}, { get: (_, k) => window.__ins[k] });
  const css = `
.rc-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 2px 14px;font-size:14px;line-height:1.6;color:var(--text-3)}
.rc-top button{font-size:14px;padding:6px 12px;border-radius:99px;background:var(--fill-3);color:var(--text-2);white-space:nowrap}
.rc-err{background:rgba(233,161,154,.1);color:var(--red);border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.6;margin-bottom:12px}
.rc-wk{font-size:14px;color:var(--text-3);margin:22px 2px 6px;letter-spacing:.03em}.rc-wk:first-of-type{margin-top:4px}
.rc-day{padding:11px 2px;border-top:.5px solid var(--hair);animation:rcIn .32s cubic-bezier(.22,.8,.25,1) both}
@keyframes rcIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.rc-day{animation:none}}
.rc-h{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
.rc-h b{font-size:16px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}.rc-h b i{font-style:normal;font-weight:400;color:var(--text-3);margin-left:6px}
.rc-free{font-size:14px;text-align:right;color:#7fb894;font-variant-numeric:tabular-nums}.rc-free.no{color:var(--text-3)}
.rc-day.today .rc-h b{color:#ababab}
.rc-day.off .rc-h b{color:var(--text-3)}
.rc-bar{display:grid;grid-template-columns:repeat(12,1fr);gap:2px;margin:8px 0 2px}.rc-bar i{height:6px;border-radius:2px;background:rgba(127,184,148,.55)}.rc-bar i.x{background:var(--fill-3)}
.rc-ev{display:flex;gap:10px;font-size:15px;line-height:1.6;margin-top:6px}.rc-ev em{font-style:normal;color:var(--text-3);font-variant-numeric:tabular-nums;white-space:nowrap;min-width:92px}
.rc-ev{cursor:pointer;-webkit-tap-highlight-color:transparent;border-radius:8px;transition:opacity .25s}.rc-ev:active{opacity:.6}
.rc-ev.ig{opacity:.42}.rc-ev.ig span{text-decoration:line-through;text-decoration-thickness:1px}.rc-ev b.rc-tag{font-size:12px;font-weight:600;color:var(--text-3);border:.5px solid var(--hair);border-radius:6px;padding:0 6px;margin-left:6px;white-space:nowrap;text-decoration:none;display:inline-block}
.rc-ign{display:flex;flex-wrap:wrap;gap:6px;padding:4px 0 12px}.rc-ign button{font-size:14px;padding:6px 11px;border-radius:99px;background:var(--fill-3);color:var(--text-2)}.rc-ign button i{font-style:normal;color:var(--text-3);margin-left:6px}
.rc-sub{font-size:14px;color:var(--text-3);margin:14px 2px 4px}
.rc-ev span{min-width:0;overflow-wrap:anywhere}.rc-ev small{color:var(--text-3);font-size:13px;margin-left:6px}
.rc-fold{border-top:.5px solid var(--hair);border-bottom:.5px solid var(--hair);margin-top:24px}.rc-fold>summary{list-style:none;cursor:pointer;padding:13px 2px;font-size:16px;font-weight:600;display:flex;justify-content:space-between}
.rc-fold>summary::-webkit-details-marker{display:none}.rc-fold>summary span{font-size:13px;font-weight:400;color:var(--text-3)}
.rc-cal{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 2px;border-top:.5px solid var(--hair);font-size:15px}
.rc-cal button{font-size:14px;color:var(--red);padding:4px 8px}.rc-cal small{color:var(--red);font-size:13px;margin-left:8px}
.rc-add{display:grid;gap:8px;padding:12px 0 14px}.rc-add input{width:100%;font:inherit;font-size:16px;background:var(--fill);border:0;border-radius:10px;padding:11px 12px;color:var(--text);outline:none}
.rc-add button{font-size:16px;font-weight:650;padding:12px;border-radius:12px;background:var(--pearl);color:var(--ink)}
.rc-how{font-size:14px;line-height:1.75;color:var(--text-3);padding:0 2px 14px}.rc-how b{color:var(--text-2);font-weight:600}
.pl{background:var(--fill);border-radius:16px;padding:14px 16px;margin-bottom:18px}
.pl-h{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.pl-h b{font-size:17px}.pl-h span{font-size:13px;color:var(--text-3)}
.pl-d{font-size:13px;color:var(--text-3);margin:12px 0 4px}
.pl-b{display:flex;gap:10px;font-size:15px;line-height:1.6;padding:3px 0}.pl-b em{font-style:normal;color:var(--text-3);font-variant-numeric:tabular-nums;min-width:92px;white-space:nowrap}
.pl-b i{font-style:normal;font-size:12px;font-weight:600;border-radius:6px;padding:1px 6px;margin-right:6px;background:rgba(127,184,148,.16);color:#7fb894}.pl-b i.rev{background:rgba(233,161,154,.14);color:var(--red)}
.pl-bt{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.pl-bt button{font-size:14px;padding:7px 12px;border-radius:99px;background:var(--fill-3);color:var(--text-2)}
.pl-x{padding:2px 0 8px}.pl-s{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 2px;border-top:.5px solid var(--hair);font-size:15px}
.pl-s small{color:var(--text-3);font-size:13px;margin-left:6px}.pl-s button{font-size:13px;padding:5px 10px;border-radius:99px;background:var(--fill-3);color:var(--text-2);white-space:nowrap}.pl-s.off{opacity:.45}
.pl-cap{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;padding:6px 0 4px}.pl-cap label{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:13px;color:var(--text-3)}
.pl-cap input,.pl-win input{width:64px;font:inherit;font-size:16px;text-align:center;background:var(--fill-3);border:0;border-radius:9px;padding:7px 2px;color:var(--text);outline:none}
.pl-win{display:flex;gap:8px;align-items:center;font-size:14px;color:var(--text-3);padding:8px 0}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  let RD = null, loading = false, err = '', asked = false, busyBtn = false;
  try { RD = JSON.parse(ls.get('insights:reccal') || 'null'); } catch (e) { RD = null; }
  const SEOUL = 9 * 36e5, WD = ['日', '一', '二', '三', '四', '五', '六'];
  const iso = ms => new Date(ms + SEOUL).toISOString().slice(0, 10);
  const hm = ms => { const d = new Date(ms + SEOUL); return d.getUTCHours() + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
  const hdr = () => ({ Authorization: 'Bearer ' + G.KEY, 'Content-Type': 'application/json' });

  let PD = null, ploading = false, pasked = false;
  try { PD = JSON.parse(ls.get('insights:plan') || 'null'); } catch (e) { PD = null; }
  async function pload(body) {
    if (ploading) return; ploading = true; pasked = true;
    try {
      const j = await (await fetch(G.API + '/plan', body ? { method: 'POST', headers: hdr(), body: JSON.stringify(body) } : { headers: hdr() })).json();
      if (j.ok) { PD = j; ls.set('insights:plan', JSON.stringify(j)); }
    } catch (e) {}
    ploading = false; if (G.tab === 'rec' && !G.typing()) G.render();
  }
  const KN = { edit: '编辑', mix: '混音', rev: '修改' }, WDN = ['日', '一', '二', '三', '四', '五', '六'];
  const short = t => String(t || '').replace(/^\d+\.\s*/, '');
  function planHtml() {
    if (!PD) return `<div class="pl"><div class="pl-h"><b>混音经纪人</b><span>${ploading ? '正在排…' : '没读到排期'}</span></div></div>`;
    const by = {}; for (const b of PD.blocks) { const d = iso(b.s); (by[d] = by[d] || []).push(b); }
    const days = Object.keys(by).sort().slice(0, 7), today = iso(Date.now());
    const hrsLeft = PD.blocks.reduce((a, b) => a + (b.e - b.s) / 36e5, 0);
    const last = PD.blocks.length ? iso(PD.blocks[PD.blocks.length - 1].e - 1) : '';
    let h = `<div class="pl"><div class="pl-h"><b>混音经纪人</b><span>剩 ${Math.round(hrsLeft * 10) / 10} 小时活${last ? ' · 排到 ' + last.slice(5).replace('-', '/') : ''}${PD.unplaced.length ? ' · <b style="color:var(--red)">' + PD.unplaced.length + ' 段排不下</b>' : ''}</span></div>`;
    if (!days.length) h += '<div class="pl-d">没有要排的活</div>';
    for (const d of days) {
      const wd = new Date(Date.parse(d + 'T00:00:00Z')).getUTCDay();
      h += `<div class="pl-d">${d === today ? '今天' : d.slice(5).replace('-', '/') + ' 周' + WDN[wd]}</div>` + by[d].map(b => `<div class="pl-b"><em>${hm(b.s)}–${hm(b.e)}</em><span><i class="${b.kind}">${KN[b.kind]}${b.kind === 'rev' && b.r ? ' ' + b.r : ''}</i>${G.esc(short(b.title))}</span></div>`).join('');
    }
    h += `${window.DK || window.PH ? '<details class="dk-more"><summary>日历订阅链接</summary>' : ''}<div class="pl-bt"><button id="plSub">订阅到 Apple 日历</button><button id="plCopy">复制订阅链接</button>${PD.done ? '<button id="plDone">订阅实际工时</button><button id="plTeam">订阅助理工时</button><button id="plUin">订阅尤因工时</button><button id="plUinCopy">复制尤因链接</button>' : ''}</div>${window.DK || window.PH ? '</details>' : ''}</div>`;
    // 排什么 / 怎么排
    const songs = PD.list || [], c = PD.conf;
    const projs = [...new Set(songs.filter(x => x.pslug).map(x => x.pslug + '\u0001' + x.proj))];
    h += `<details class="rc-fold" id="plFold"${ls.get('insights:plfold') === '1' ? ' open' : ''}><summary>经纪人怎么排<span>每天上限、暂停某首</span></summary><div class="pl-x">
      <div class="rc-sub">每天最多几小时活（课和录音之外）</div>
      <div class="pl-cap">${[1, 2, 3, 4, 5, 6, 0].map(w => `<label>周${WDN[w]}<input inputmode="decimal" data-cap="${w}" value="${c.cap[w]}"></label>`).join('')}</div>
      <div class="pl-win"><span>只排在</span><input inputmode="numeric" id="plW0" value="${c.win[0]}"><span>点到</span><input inputmode="numeric" id="plW1" value="${c.win[1]}"></div>
      <div class="rc-sub">每类活算几小时</div>
      <div class="pl-cap" style="grid-template-columns:repeat(3,minmax(0,1fr))">${Object.keys(KN).map(k => `<label>${KN[k]}<input inputmode="decimal" data-hrs="${k}" value="${c.hrs[k]}"></label>`).join('')}</div>
      <div class="pl-bt"><button id="plSave">保存设置</button></div>
      <div class="rc-sub">要排的歌（点「暂停」就不排）</div>
      ${projs.map(pp => { const [ps, pt] = pp.split('\u0001'), off = c.skip.includes('p:' + ps), one = c.skip.includes('o:' + ps); return `<div class="pl-s${off ? ' off' : ''}"><span><b>${G.esc(pt)}</b><small>${one ? '一首一首推进' : '整个项目'}</small></span><span style="display:flex;gap:6px"><button data-plskip="o:${G.esc(ps)}" data-on="${one ? '' : 1}">${one ? '一起排' : '一首一首'}</button><button data-plskip="p:${G.esc(ps)}" data-on="${off ? '' : 1}">${off ? '恢复' : '暂停'}</button></span></div>`; }).join('')}
      ${songs.map(x => `<div class="pl-s${x.off ? ' off' : ''}"><span>${G.esc(short(x.title))}<small>${x.wait ? '排队中' : x.steps.map(k => KN[k]).join(' + ')}</small></span><button data-plskip="${G.esc(x.slug)}" data-on="${c.skip.includes(x.slug) ? '' : 1}">${c.skip.includes(x.slug) ? '恢复' : '暂停'}</button></div>`).join('')}
    </div></details>`;
    return h;
  }
  async function load(fresh, body) {
    if (loading) return; loading = true; asked = true; if (!G.typing()) G.render();
    try {
      const j = await (await fetch(G.API + '/reccal' + (fresh && !body ? '?fresh=1' : ''), body ? { method: 'POST', headers: hdr(), body: JSON.stringify(body) } : { headers: hdr() })).json();
      if (j.ok) { RD = j; err = ''; ls.set('insights:reccal', JSON.stringify(j)); } else err = j.err === 'bad_url' ? '链接不对：要 webcal:// 或 https:// 开头的 iCloud 公开日历链接' : (j.err || '读取失败');
    } catch (e) { err = '网络不通'; }
    loading = false; busyBtn = false; if (G.tab === 'rec' && !G.typing()) G.render();
  }
  // 一天里 10–22 点哪几个小时空着 → 「可约 10–14 · 17–22」
  function freeText(d, dayIso, wd) {
    if (wd === 0) return ['周日休息', false];
    const b = RD.busy[dayIso], open = RD.open || 10, close = RD.close || 22;
    if (b === 'all') return ['全天不可约', false];
    const busy = new Set(b || []), seg = []; let s = null;
    for (let h = open; h <= close; h++) { const free = h < close && !busy.has(h); if (free && s == null) s = h; if (!free && s != null) { seg.push(s + '–' + h); s = null; } }
    return seg.length ? ['可约 ' + seg.join(' · '), true] : ['约满了', false];
  }
  window.renderRec = () => {
    if (!asked) load(false);
    if (!RD) return `<div class="msg">${loading ? '正在读取日历…' : '没读到' + (err ? '（' + G.esc(err) + '）' : '') + ' <button class="wk-more" id="rcRetry">重试</button>'}</div>`;
    const open = RD.open || 10, close = RD.close || 22, cals = RD.cals || [], calName = Object.fromEntries(cals.map(c => [c.id, c.name]));
    const today = iso(Date.now()), t0 = Date.parse(today + 'T00:00:00Z');
    if (!pasked) pload();
    let html = planHtml() + `<div class="rc-top"><span>首尔时间 · ${loading ? '刷新中…' : '读取于 ' + hm(RD.at || Date.now())}${cals.length ? '' : ' · 还没连日历'}</span><button id="rcFresh"${loading ? ' disabled' : ''}>刷新</button></div>`;
    if (err) html += `<div class="rc-err">${G.esc(err)}</div>`;
    for (const e of RD.errs || []) html += `<div class="rc-err">「${G.esc(calName[e.id] || '日历')}」没读到（${G.esc(e.err)}），这个日历里的时间价格页暂时不会灰掉</div>`;
    for (let i = 0; i < 28; i++) {
      const dIso = new Date(t0 + i * 864e5).toISOString().slice(0, 10), wd = new Date(t0 + i * 864e5).getUTCDay();
      if (i === 0 || wd === 1) html += `<div class="rc-wk">${i === 0 ? '本周' : i < 7 ? '下周' : dIso.slice(5).replace('-', '/') + ' 那周'}</div>`;
      const evs = (RD.evs || []).filter(x => x.ad ? dIso >= new Date(x.s).toISOString().slice(0, 10) && dIso < new Date(Math.max(x.e, x.s + 864e5)).toISOString().slice(0, 10) :iso(x.s) === dIso || (iso(x.s) < dIso && iso(x.e - 1) >= dIso));
      const [ft, ok] = freeText(null, dIso, wd), b = RD.busy[dIso];
      const bar = wd === 0 ? '' : `<div class="rc-bar">${Array.from({ length: close - open }, (_, k) => `<i class="${dIso === today || b === 'all' || (b && b.includes(open + k)) ? 'x' : ''}"></i>`).join('')}</div>`;
      html += `<div class="rc-day${dIso === today ? ' today' : ''}${wd === 0 ? ' off' : ''}" style="animation-delay:${Math.min(i, 10) * 18}ms"><div class="rc-h"><b>${dIso.slice(5).replace('-', '/')}<i>周${WD[wd]}${dIso === today ? ' · 今天' : ''}</i></b><span class="rc-free${ok ? '' : ' no'}">${dIso === today && wd !== 0 ? '今天不接新预约' : ft}</span></div>${bar}`
        + evs.map(x => `<div class="rc-ev${x.ig ? ' ig' : ''}" data-rct="${G.esc(x.t || '')}" data-rcig="${x.ig ? 1 : ''}"><em>${x.ad ? '全天' : hm(x.s) + '–' + hm(x.e)}</em><span>${G.esc(x.t || '（无标题）')}${cals.length > 1 ? '<small>' + G.esc(calName[x.c] || '') + '</small>' : ''}${x.ig ? '<b class="rc-tag">不挡</b>' : ''}</span></div>`).join('') + '</div>';
    }
    html += `<details class="rc-fold" id="rcFold"${!cals.length || ls.get('insights:rcfold') === '1' ? ' open' : ''}><summary>连接的日历<span>${cals.length ? cals.length + ' 个' : '还没有'}</span></summary>
      ${cals.map(c => `<div class="rc-cal"><span>${G.esc(c.name)}${(RD.errs || []).some(e => e.id === c.id) ? '<small>没读到</small>' : ''}</span><button data-rcdel="${c.id}">删除</button></div>`).join('')}
      <div class="rc-sub">不挡时间的日程 · 标题含这些字的不算（点日程也能加）</div>
      <div class="rc-ign">${(RD.ign || []).map(t => `<button data-rcun="${G.esc(t)}">${G.esc(t)}<i>✕</i></button>`).join('')}<button id="rcIgnAdd">＋ 加一个</button></div>
      <div class="rc-sub">连接新日历</div>
      <div class="rc-add"><input id="rcName" placeholder="名字，比如：课程" maxlength="30"><input id="rcUrl" placeholder="粘贴公开日历链接（webcal://…）" autocapitalize="off" autocorrect="off" spellcheck="false"><button id="rcAdd"${busyBtn ? ' disabled' : ''}>${busyBtn ? '连接中…' : '＋ 连接这个日历'}</button></div>
      <div class="rc-how"><b>拿链接（Mac 日历）</b>：左栏右键要连的日历 → 共享日历… → 勾「公开日历」→ 复制下面的链接。<br><b>iPhone</b>：日历 App → 底部「日历」→ 点日历右边的 ⓘ → 打开「公开日历」→ 共享链接… → 拷贝。<br>连进来的日历里每个日程都会让那几个小时在价格页灰掉，全天日程整天灰掉。不想挡时间的日历（生日、提醒）别连。</div></details>`;
    return html;
  };
  window.bindRec = () => {
    const q = s => G.root.querySelector(s);
    const rt = q('#rcRetry'); if (rt) rt.onclick = () => { err = ''; load(true); };
    const fr = q('#rcFresh'); if (fr) fr.onclick = () => { load(true); pload(); };
    const pf = q('#plFold'); if (pf) pf.ontoggle = () => ls.set('insights:plfold', pf.open ? '1' : '0');
    const ps = q('#plSub'); if (ps) ps.onclick = () => { location.href = PD.ics; };
    const pdn = q('#plDone'); if (pdn) pdn.onclick = () => { location.href = PD.done; };
    const ptm = q('#plTeam'); if (ptm) ptm.onclick = () => { location.href = PD.done + '&who=team'; };
    const pu = q('#plUin'); if (pu) pu.onclick = () => { location.href = PD.uin; };
    const puc = q('#plUinCopy'); if (puc) puc.onclick = async () => { const l = PD.uin; try { await navigator.clipboard.writeText(l); G.toast('已复制尤因的订阅链接，发给她', 3000); } catch (e) { G.toast(l, 8000); } };
    const pc = q('#plCopy'); if (pc) pc.onclick = async () => { try { await navigator.clipboard.writeText(PD.ics); G.toast('已复制，粘到 日历 → 文件 → 新建日历订阅', 3000); } catch (e) { G.toast(PD.ics, 6000); } };
    G.root.querySelectorAll('[data-plskip]').forEach(b => b.onclick = () => pload({ skip: b.dataset.plskip, on: !!b.dataset.on }));
    const sv = q('#plSave'); if (sv) sv.onclick = () => {
      const cap = [0, 0, 0, 0, 0, 0, 0]; G.root.querySelectorAll('[data-cap]').forEach(i => cap[+i.dataset.cap] = +i.value || 0);
      const hrs = {}; G.root.querySelectorAll('[data-hrs]').forEach(i => hrs[i.dataset.hrs] = +i.value || 1);
      pload({ conf: { cap, hrs, win: [+q('#plW0').value, +q('#plW1').value] } }).then(() => G.toast('已重排', 1500));
    };
    const fd = q('#rcFold'); if (fd) fd.ontoggle = () => ls.set('insights:rcfold', fd.open ? '1' : '0');
    G.root.querySelectorAll('[data-rcdel]').forEach(b => b.onclick = () => { if (confirm('不再读这个日历？（Apple 日历里的日程不受影响）')) load(true, { del: +b.dataset.rcdel }); });
    // 点一条日程：挡 / 不挡。不挡 = 加一个忽略词（默认整段标题，可以改短，比如只留「Uin」）
    const ign = t => { t = (t || '').trim(); if (t) load(true, { ign: t }); };
    G.root.querySelectorAll('[data-rct]').forEach(el => el.onclick = () => {
      const t = el.dataset.rct;
      if (el.dataset.rcig) { const hit = (RD.ign || []).filter(w => t.toLowerCase().includes(w.toLowerCase())); if (hit.length && confirm('恢复挡时间？会去掉忽略词：' + hit.join('、'))) hit.forEach(w => load(true, { unign: w })); return; }
      ign(prompt('标题含这几个字的日程不挡时间（可以改短，比如只留 Uin）：', t));
    });
    G.root.querySelectorAll('[data-rcun]').forEach(b => b.onclick = () => { if (confirm('去掉「' + b.dataset.rcun + '」？含这几个字的日程会重新挡时间')) load(true, { unign: b.dataset.rcun }); });
    const ia = q('#rcIgnAdd'); if (ia) ia.onclick = () => ign(prompt('标题含这几个字的日程不挡时间：', ''));
    const ad = q('#rcAdd'); if (ad) ad.onclick = () => {
      const url = q('#rcUrl').value.trim(), name = q('#rcName').value.trim();
      if (!url) return G.toast('先粘贴日历链接', 2000);
      busyBtn = true; load(true, { add: { name: name || '日历', url } });
    };
  };
})();
