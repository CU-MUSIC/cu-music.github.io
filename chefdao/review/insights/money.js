/* Insights「记账」页 —— 手机上直接记资产，写进 Notion Money Routine（Worker GET/POST /money）
   余额默认填上一条的数，只改变了的；点「记一笔」写进今天那行，一天只留一行（余额用最新、收支累加、备注接后面）。
   收支是选填，收在折叠里。草稿存本机，切走再回来还在。 */
(() => {
  const G = new Proxy({}, { get: (_, k) => window.__ins[k] });
  const css = `
.mn-top{background:var(--fill);border-radius:18px;padding:16px 18px;margin-bottom:14px}.mn-top .k{font-size:14px;line-height:1.6;color:var(--text-2)}
.yr-st{grid-template-columns:repeat(2,minmax(0,1fr))!important}.yr-list{display:flex;flex-direction:column;margin:4px 0 14px}.yr-r,.yr-c{display:grid;grid-template-columns:4.6em minmax(0,1fr) 5.6em 5.8em;gap:10px;align-items:center;padding:7px 2px;border-top:.5px solid var(--hair);font-size:15px;font-variant-numeric:tabular-nums}.yr-c{grid-template-columns:7.5em minmax(0,1fr) 5.8em}.yr-r b{font-weight:600;white-space:nowrap}.yr-r b i{font-style:normal;font-size:11px;color:var(--text-3);margin-left:3px}.yr-r em,.yr-c em{font-style:normal;text-align:right;white-space:nowrap}.yr-c small{display:block;font-size:12px;line-height:1.4;color:var(--text-3)}.yr-bar{height:8px;border-radius:99px;background:var(--fill-3);overflow:hidden}.yr-bar i{display:block;height:100%;border-radius:99px;background:#7fb894}.yr-c .yr-bar i{background:#d8b86f}.mn-top .n{font-size:30px;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums;line-height:1.25}.mn-top .d{font-size:14px;line-height:1.7;margin-top:4px;color:var(--text-3);font-variant-numeric:tabular-nums}
.mn-top .d b{color:var(--text-2);font-weight:500}.mn-top .d b.ok{color:#7fb894}.mn-top .d b.warn{color:var(--red)}
.mn-top .n small{font-size:15px;font-weight:500;color:var(--text-3);letter-spacing:0}
.mn-bar{position:relative;height:6px;border-radius:3px;background:var(--fill-3);margin:10px 0 8px}.mn-bar i{display:block;height:100%;border-radius:3px;background:#7fb894}
.mn-bar em{position:absolute;top:-4px;width:2px;height:14px;margin-left:-1px;background:var(--pearl);border-radius:1px}
.mn-rg{display:flex;gap:6px;margin:12px 0 2px;flex-wrap:nowrap}.mn-rg button{padding:6px 10px;white-space:nowrap;border-radius:99px;background:var(--fill-3);color:var(--text-2);font-size:14px;font-variant-numeric:tabular-nums;transition:background .2s,color .2s}
.mn-rg button.on{background:var(--pearl);color:var(--ink);font-weight:600}
.mn-ch{animation:mnIn .32s cubic-bezier(.22,.8,.25,1)}@keyframes mnIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.mn-ch{animation:none}}
.mn-cd{display:flex;justify-content:space-between;gap:8px;font-size:13.5px;line-height:1.5;margin-top:4px;color:var(--text-3);font-variant-numeric:tabular-nums}.mn-cd b{font-weight:600}.mn-cd b.ok{color:#7fb894}.mn-cd b.warn{color:var(--red)}
.mn-sp .dot{fill:#7fb894}
.mn-sp{display:block;width:100%;height:72px;margin:10px 0 4px;overflow:visible}.mn-sp polyline,.mn-sp path{fill:none;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.mn-sp .sv{stroke:#7fb894;stroke-width:2}.mn-sp .pl{stroke:var(--text-3);stroke-width:1;stroke-dasharray:3 4}
.mn-mk{display:flex;gap:8px;font-size:13.5px;line-height:1.7;color:var(--text-3);font-variant-numeric:tabular-nums}.mn-mk b{margin-left:auto;font-weight:600}.mn-mk b.ok{color:#7fb894}.mn-mk b.warn{color:var(--red)}
.mn-st{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0 8px}.mn-st>div{background:var(--fill);border-radius:12px;padding:8px 10px;min-width:0}
.mn-st span{display:block;font-size:13px;margin-bottom:2px;color:var(--text-3)}.mn-st b{font-size:17px;font-weight:650;font-variant-numeric:tabular-nums}.mn-st b.ok{color:#7fb894}.mn-st b.warn{color:var(--red)}
.mn-cmp .mn-h b{font-weight:600}.mn-cmp .mn-h b.ok{color:#7fb894}.mn-cmp .mn-h b.warn{color:var(--red)}
.mn-mon .n.neg,.mn-pc .n.neg{color:var(--red)}.mn-mon .d b{font-weight:600}.mn-mon .d b.ok{color:#7fb894}.mn-mon .d b.warn{color:var(--red)}
.mn-earn .n{font-size:34px;font-weight:700;letter-spacing:-.5px;font-variant-numeric:tabular-nums}.mn-big{margin:0 0 14px}.mn-big .mn-bigd{font-size:14px;line-height:1.7;color:var(--text-3);margin:0 2px 10px}
.mn-dv{font-size:14px;font-weight:600;font-variant-numeric:tabular-nums;margin-top:2px}.mn-dv.ok{color:#7fb894}.mn-dv.warn{color:var(--red)}
.mn-cmp{background:var(--fill);border-radius:14px;padding:12px 14px;margin:12px 0 4px}.mn-mv{display:flex;justify-content:space-between;font-size:15px;padding:3px 0;font-variant-numeric:tabular-nums}
.mn-mv span{color:var(--text-2)}.mn-mv b{font-weight:600}.mn-mv b.ok{color:#7fb894}.mn-mv b.warn{color:var(--red)}
.mn-hist em i{font-style:normal;font-size:14px;margin-left:6px}.mn-hist em i.mn-up{color:#7fb894}.mn-hist em i.mn-dn{color:var(--red)}
.mn-last{font-size:14px;line-height:1.7;color:var(--text-3);margin:2px 2px 10px;font-variant-numeric:tabular-nums}.mn-last .nw{white-space:nowrap}.mn-last b.ok{color:#7fb894;font-weight:500}.mn-last b.warn{color:var(--red);font-weight:500}
.yr-w{display:contents}.mn-h{font-size:14px;color:var(--text-3);margin:20px 2px 6px;letter-spacing:.03em}
.mn-row{display:grid;grid-template-columns:1fr minmax(0,150px);align-items:center;gap:2px 12px;padding:6px 2px;border-top:.5px solid var(--hair)}.mn-list .mn-row:first-child{border-top:0}
.mn-row label{font-size:16px;color:var(--text)}.mn-row small{grid-column:1/-1;text-align:right;font-size:13.5px;color:var(--text-3);font-variant-numeric:tabular-nums;margin-top:-2px}
.mn-row small.mn-up{color:#7fb894}.mn-row small.mn-dn{color:var(--red)}
.mn-row input{width:100%;font:inherit;font-size:18px;text-align:right;font-variant-numeric:tabular-nums;background:var(--fill);border:0;border-radius:10px;padding:9px 12px;color:var(--text);outline:none;-webkit-appearance:none}
.mn-row input:focus{background:var(--fill-3)}.mn-row.chg input{box-shadow:0 0 0 1.5px #7fb894 inset}
.mn-note{width:100%;font:inherit;font-size:16px;background:var(--fill);border:0;border-radius:10px;padding:11px 12px;color:var(--text);outline:none;margin-top:4px}
.mn-fold{border-top:.5px solid var(--hair);border-bottom:.5px solid var(--hair);margin-top:14px}.mn-fold>summary{list-style:none;cursor:pointer;padding:13px 2px;font-size:16px;font-weight:600;display:flex;justify-content:space-between}
.mn-fold>summary::-webkit-details-marker{display:none}.mn-fold>summary span{font-size:13px;font-weight:400;color:var(--text-3)}.mn-fold .mn-list{padding-bottom:10px}
.mn-go{position:sticky;bottom:calc(76px + env(safe-area-inset-bottom));margin:18px 0 8px;z-index:5}
.mn-go button{width:100%;font-size:18px;font-weight:700;padding:15px;border-radius:16px;background:var(--pearl);color:var(--ink);box-shadow:0 6px 24px rgba(0,0,0,.35)}
.mn-go button:disabled{opacity:.5}
.mn-hist .wk-row{display:grid;grid-template-columns:1fr auto;gap:1px 12px;padding:10px 2px;border-top:.5px solid var(--hair);font-size:15px}.mn-hist em{font-style:normal;color:var(--text-2);font-variant-numeric:tabular-nums}
.mn-hist small{grid-column:1/-1;font-size:13.5px;line-height:1.6;color:var(--text-3)}
@media (min-width:700px){.mn-go{bottom:16px}}
.mn-pie{display:grid;grid-template-columns:92px 1fr;gap:18px;align-items:center;margin-top:10px}
.mn-dnt{position:relative;width:100%;aspect-ratio:1}.mn-dnt svg{width:100%;height:100%;transform:rotate(-90deg)}.mn-dnt circle{fill:none;stroke-width:4.2}
.mn-dnt .bg{stroke:var(--fill-3)}.mn-dnt>div{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;line-height:1.2}
.mn-dnt>div span{font-size:12px;margin-bottom:2px;color:var(--text-3)}.mn-dnt>div b{font-size:16px;font-weight:700;font-variant-numeric:tabular-nums}
.mn-lg{display:flex;flex-direction:column;gap:10px;min-width:0}.mn-lg div{display:grid;grid-template-columns:10px 1fr auto;gap:10px;align-items:center;font-size:15px;font-variant-numeric:tabular-nums}
.mn-lg i{width:10px;height:10px;border-radius:3px}.mn-lg span{color:var(--text-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mn-lg b{font-weight:600}.mn-lg small{display:inline-block;min-width:34px;text-align:right;color:var(--text-3);font-size:13px;font-weight:400;margin-left:6px}
.mn-ly{margin-top:14px}.mn-lyh{display:flex;justify-content:space-between;font-size:16px;font-weight:600}.mn-lyh b{font-variant-numeric:tabular-nums}.mn-lyb{display:block;height:4px;border-radius:2px;background:var(--hair);margin:6px 0 4px;overflow:hidden}.mn-lyb i{display:block;height:100%;background:var(--text-2);border-radius:2px;transition:width .4s cubic-bezier(.2,.8,.2,1)}
.mn-lys{font-size:13px;color:var(--text-3);margin:2px 0 4px}.mn-lys b{font-weight:500}.mn-lys b.ok{color:#7fb894}.mn-lys b.warn{color:var(--red)}.mn-li{display:flex;justify-content:space-between;gap:12px;padding:5px 2px;font-size:15px;line-height:1.6;font-variant-numeric:tabular-nums}.mn-li span{color:var(--text-2);min-width:0}.mn-li b{font-weight:500;white-space:nowrap}.mn-oi em{font-style:normal;color:var(--text-3);margin-right:8px}.mn-uin{margin-top:12px;padding-top:12px;border-top:.5px solid var(--hair)}.mn-uin span{color:var(--text-3)}.mn-rec{margin-top:16px}.mn-rec .d{margin:0 2px 12px}
.mn-wls{display:flex;flex-direction:column;gap:10px;margin-top:12px}.mn-wl{border-radius:16px;background:rgba(255,255,255,.045);box-shadow:inset 0 0 0 .5px var(--hair);padding:0 14px}.mn-wl>summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:34px 1fr auto;gap:10px;align-items:center;padding:13px 0}.mn-wl>summary::-webkit-details-marker{display:none}
.mn-wli{width:34px;height:34px;border-radius:10px;background:rgba(255,255,255,.08);display:grid;place-items:center}.mn-wli svg{width:19px;height:19px;fill:none;stroke:var(--text-2);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.mn-wln{font-size:16px;font-weight:600}.mn-wln small{margin-left:8px;font-size:13px;font-weight:400;color:var(--text-3)}.mn-wl>summary b{font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}
.mn-wlc{font-size:13px;line-height:1.7;color:var(--text-3);margin:-6px 0 6px 44px}.mn-wlc b{font-weight:600}.mn-wlc b.ok{color:#7fb894}.mn-wlc b.warn{color:var(--red)}.mn-wl .mn-li{padding-left:44px}.mn-wl[open]{padding-bottom:8px}.mn-wl[open] .mn-li{animation:mnWl .3s both}@keyframes mnWl{from{opacity:0;transform:translateY(4px)}}
.mn-fl{margin-top:16px}.mn-fl+.mn-fl{padding-top:16px;border-top:.5px solid var(--hair)}.mn-fl .mn-pie{margin-top:8px}
.mn-pc .k b{font-weight:600}.mn-pc .k b.ok{color:#7fb894}.mn-pc .k b.warn{color:var(--red)}.mn-pc .mn-rg{margin-top:8px}
.mn-seg{position:sticky;top:calc(env(safe-area-inset-top) + 6px);z-index:6;display:grid;grid-template-columns:repeat(5,1fr);gap:2px;padding:3px;margin:4px 0 6px;border-radius:12px;background:var(--fill-3);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px)}
.mn-seg button{padding:8px 0;background:transparent;border-radius:9px;font-size:15px;color:var(--text-2);transition:background .2s,color .2s}.mn-seg button.on{background:var(--pearl);color:var(--ink);font-weight:600}
#mnPane>.mn-last:first-child{margin:10px 2px 4px}
.mn-fl h4{font-size:14px;font-weight:500;color:var(--text-2);margin:0}.mn-fl h4 b{margin-left:6px;font-size:20px;font-weight:700;color:var(--text);font-variant-numeric:tabular-nums}
.mn-ic.mn-ic.mn-ic{flex:none;width:28px;height:28px;border-radius:9px;display:inline-grid;place-items:center;background:color-mix(in srgb,var(--c) 20%,transparent);color:var(--c)}.mn-ic svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.mn-wl{background:color-mix(in srgb,var(--c) 8%,transparent);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--c) 30%,transparent)}.mn-wl .mn-wli{background:var(--c)}.mn-wl .mn-wli svg{stroke:#121213;stroke-width:1.9}.mn-wl>summary b,.mn-wln small{color:var(--c)}
.mn-wl .mn-li{padding-left:0;align-items:center}.mn-wl .mn-li>span{display:flex;align-items:center;gap:10px;flex:1}.mn-wl .mn-li .mn-ic{margin:0 3px!important}.mn-wl .mn-lit{flex:1;min-width:0}.mn-lit i{display:block;height:4px;border-radius:2px;background:var(--c);margin-top:3px;min-width:4px}
.mn-io{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0 2px}.mn-io>div{display:flex;gap:10px;align-items:center;border-radius:14px;padding:10px 12px;min-width:0;background:color-mix(in srgb,var(--c) 11%,transparent)}.mn-io span{display:block;font-size:13px;line-height:1.4;color:var(--text-2)}.mn-io b{font-size:19px;font-weight:700;line-height:1.3;color:var(--c);font-variant-numeric:tabular-nums}
.mn-stk{display:flex;gap:2px;height:14px;margin:12px 0 0;border-radius:7px;overflow:hidden}.mn-stk i{display:block;min-width:3px;background:var(--c)}
.mn-pc .n.pos{color:#7fb894}.mn-lg div.ic{grid-template-columns:28px 1fr auto}
.mn-acc{margin-top:14px;padding-top:8px;border-top:.5px solid var(--hair)}.mn-acc>div{display:flex;align-items:center;gap:12px;padding:7px 0;font-size:16px;font-variant-numeric:tabular-nums}.mn-acc span{flex:1}.mn-acc b{font-weight:600}
.mn-row label{display:flex;align-items:center;gap:10px}.yr-c>span:first-child{min-width:0}
.mf-t{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));margin:14px 0 2px;padding:12px 0;border-top:.5px solid var(--hair);border-bottom:.5px solid var(--hair)}.mf-t>div{min-width:0}.mf-t>div+div{padding-left:14px;border-left:.5px solid var(--hair)}.mf-t span{display:block;font-size:13px;line-height:1.5;color:var(--text-3)}.mf-t b{font-size:18px;font-weight:600;line-height:1.4;font-variant-numeric:tabular-nums}
.mf-s{margin-top:26px}.mf-h{display:flex;justify-content:space-between;align-items:baseline;font-size:17px;font-weight:600}.mf-h span{font-size:15px;font-weight:400;color:var(--text-3);font-variant-numeric:tabular-nums}.mf-s .mn-stk{height:8px;margin:10px 0 6px;border-radius:4px}
.mf-r.mf-r{display:grid;grid-template-columns:28px minmax(0,1fr) auto 12px;gap:12px;align-items:center;width:100%;min-height:56px;padding:9px 0;margin:0;background:none;border:0;border-radius:0;color:var(--text);font:inherit;text-align:left}button.mf-r{cursor:pointer}
.mf-i+.mf-i{border-top:.5px solid var(--hair)}.mf-n{font-size:16px;line-height:1.4;min-width:0}.mf-n small{display:block;font-size:13px;line-height:1.5;color:var(--text-3)}.mf-r>b{font-size:17px;font-weight:600;font-variant-numeric:tabular-nums}.mf-r .mf-v{width:12px;height:12px;fill:none;stroke:var(--text-3);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:transform .28s cubic-bezier(.2,.8,.2,1)}.mf-r[aria-expanded="true"] .mf-v{transform:rotate(90deg)}
.mf-b{display:grid;grid-template-rows:0fr;opacity:0;visibility:hidden;transition:grid-template-rows .28s cubic-bezier(.2,.8,.2,1),opacity .2s,visibility 0s .28s}.mf-b>div{overflow:hidden;min-height:0}.mf-r[aria-expanded="true"]+.mf-b{grid-template-rows:1fr;opacity:1;visibility:visible;transition:grid-template-rows .28s cubic-bezier(.2,.8,.2,1),opacity .28s}
.mf-l{display:flex;justify-content:space-between;gap:12px;padding:5px 24px 5px 40px;font-size:15px;line-height:1.6;color:var(--text-2);font-variant-numeric:tabular-nums}.mf-l:last-child{padding-bottom:14px}.mf-l span{min-width:0}.mf-l b{font-weight:500;white-space:nowrap}.mf-l em{font-style:normal;color:var(--text-3);margin-right:8px}
.mn-st.mn-st{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:0;margin:14px 0 12px;padding:12px 0;border-top:.5px solid var(--hair);border-bottom:.5px solid var(--hair)}.mn-st.mn-st>div{background:none;border-radius:0;padding:0;box-shadow:none;min-width:0}.mn-st.mn-st>div+div{padding-left:14px;border-left:.5px solid var(--hair)}
.mn-st.yr-st.yr-st{grid-template-columns:1fr 1fr;row-gap:14px}.mn-st.yr-st.yr-st>div:nth-child(3){padding-left:0;border-left:0}
#mnPm>.mn-rg{margin:12px 0 10px}
@media(prefers-reduced-motion:reduce){.mf-b.mf-b,.mf-r .mf-v{transition:none}}
:where([class*="mn-"]) .warn{margin-top:0;font-size:inherit}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
  const BAL = [['银行存款', '银行'], ['微信存款', '微信'], ['余利宝', '余利宝'], ['月利宝', '月利宝'], ['小荷包', '小荷包'], ['韩元', '韩元 ₩'], ['股票', '股票 / 基金'], ['负债', '负债'], ['借款', '借款']];
  const FLOW = [['收入·混音', '收入 · 混音'], ['收入·录音', '收入 · 录音'], ['收入·课程', '收入 · 课程'], ['收入·其他', '收入 · 其他'],['收入·家里', '收入 · 家里'], ['伙食支出', '支出 · 伙食'], ['支出·房租交通', '支出 · 房租交通'], ['支出·设备订阅', '支出 · 设备订阅'], ['支出·社交娱乐', '支出 · 社交娱乐'], ['支出·生活杂类', '支出 · 生活杂类'], ['支出·Uin往来', '支出 · Uin 往来'], ['工资支出', '支出 · 工资'], ['一次性支出', '支出 · 一次性']];
  // 每类一个图标 + 固定颜色（2026-12-22 用户：去掉品牌色不等于全黑白，要一眼分得清）
  const IP = { up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', food: '<path d="M7 3v7a2.5 2.5 0 0 0 2.5 0M4.5 3v5A2.5 2.5 0 0 0 7 10.5V21M17 21v-7h-3V8c0-3 1.5-5 3-5v11"/>', home: '<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>', bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', work: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V5h6v2.5M3.5 13h17"/>', plug: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>', chat: '<path d="M4 5h16v11H11l-5 4v-4H4z"/>', bag: '<path d="M5 8h14l1 12H4zM9 8V7a3 3 0 0 1 6 0v1"/>', shield: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5"/>', mix: '<path d="M6 4v16M12 4v16M18 4v16M4 9h4M10 15h4M16 8h4"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>', book: '<path d="M12 6C10 4.5 7 4 4 4.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5C17 4 14 4.5 12 6zM12 6v14.5"/>', heart: '<path d="M12 20S4 15 4 9.5A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.5C20 15 12 20 12 20z"/>', dots: '<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3"/>', bank: '<path d="M4 9l8-5 8 5zM6 9v8M10 9v8M14 9v8M18 9v8M4 20h16"/>', coin: '<circle cx="12" cy="12" r="8.5"/><path d="M9 8l3 4 3-4M12 12v5M9.5 13h5"/>', won: '<path d="M4 6l4 12 4-12 4 12 4-12M3 11h18"/>', chart: '<path d="M4 18l5-6 4 3 7-9M15 6h5v5"/>', debt: '<rect x="3.5" y="6" width="17" height="12" rx="2.5"/><path d="M8 12h8"/>', purse: '<path d="M7 8h10l3 9a3 3 0 0 1-3 4H7a3 3 0 0 1-3-4zM8 8l-2-4h12l-2 4"/>' };
  const CI = { '收入·混音': ['mix', '#7fb894'], '收入·录音': ['mic', '#6f9fd8'], '收入·课程': ['book', '#d8b86f'], '收入·其他': ['coin', '#6fc8c0'], '收入·家里': ['heart', '#d88fb4'], '伙食支出': ['food', '#e8a15c'], '支出·社交娱乐': ['chat', '#e8a15c'], '支出·生活杂类': ['bag', '#e8a15c'], '支出·房租交通': ['home', '#6f9fd8'], '支出·设备订阅': ['plug', '#6fc8c0'], '工资支出': ['user', '#6fc8c0'], '支出·Uin往来': ['heart', '#d88fb4'], '一次性支出': ['bolt', '#b48ad8'], '银行存款': ['bank', '#7fa8e0'], '微信存款': ['chat', '#6cc27a'], '余利宝': ['coin', '#5fa9e8'], '月利宝': ['coin', '#d8b86f'], '小荷包': ['purse', '#d88fb4'], '韩元': ['won', '#6fc8c0'], '股票': ['chart', '#b48ad8'], '负债': ['debt', '#d9776f'], '借款': ['debt', '#e8a15c'] };
  const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${IP[n] || IP.dots}</svg>`;
  const ico = (n, c) => `<span class="mn-ic"${c ? ` style="--c:${c}"` : ''}>${svg(n)}</span>`, kico = k => ico(...(CI[k] || ['dots', '#a0a39a']));
  let MD = null, loading = false, err = '', asked = false, saving = false, fresh = false;   // fresh：这次打开后从服务器读到过最新数据（没读到时 MD 只是本机缓存）
  try { MD = JSON.parse(ls.get('insights:money') || 'null'); } catch (e) { MD = null; }
  let D = null; try { D = JSON.parse(ls.get('insights:moneyDraft') || 'null'); } catch (e) { D = null; }
  if (!D || typeof D !== 'object') D = { bal: {}, flow: {}, note: '' };
  const saveDraft = () => ls.set('insights:moneyDraft', JSON.stringify(D));
  const yen = x => '¥' + Math.round(x).toLocaleString('en-US'), fmt = x => (Math.round(x * 100) / 100).toLocaleString('en-US');
  const goLabel = n => ((MD && MD.recent || []).some(r => r.date === new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10)) ? '更新今天这条' : '＋ 记一条') + (n ? '（改了 ' + n + ' 项）' : '');   // 一天一行（韩国时间）
  const base = k => { const c = MD && MD.cur && MD.cur.bal[k], l = MD && MD.last && MD.last.bal[k]; return k === '负债' && c != null ? c : l; };   // 负债今天那行自动带了，以它为准
  const val = k => k in D.bal ? D.bal[k] : base(k);

  async function load() {
    if (loading) return; loading = true; asked = true;
    try {
      const j = await (await fetch(G.API + '/money', { headers: { Authorization: 'Bearer ' + G.KEY } })).json();
      if (j.ok) { MD = j; err = ''; fresh = true; ls.set('insights:money', JSON.stringify(j)); } else err = j.err || 'err';
    } catch (e) { err = 'net'; }
    loading = false; if (G.tab !== 'money') return; if (!G.typing()) G.render(); else if (window.DK || window.PH) patch();
  }
  // 电脑版正在填的时候读到了最新数据：没改过的余额、上一条的日期、右边那块原地换成新的，光标不动
  function patch() {
    const q = s => G.root.querySelector(s);
    G.root.querySelectorAll('[data-mg=bal]').forEach(el => { const k = el.dataset.mk; if (k in D.bal) { el.oninput(); return; } const v = val(k); el.value = v == null ? '' : v; if (el === document.activeElement) el.select(); });
    const l = q('#mnLast'); if (l) l.textContent = lastLb(); const w = q('#mnPane'); if (w && !w.contains(document.activeElement)) { window.renderMoney(); w.innerHTML = PANE_HTML(PN); window.bindMoney(); }
  }
  const lastLb = () => { const L = MD && MD.last; if (window.PH && L && (loading || err)) return L.date.slice(5).replace('-', '/') + (loading ? ' · 更新中…' : ' · 没连上'); return (L ? '上一条 ' + L.date.slice(5).replace('-', '/') : '还没有记录') + (loading ? ' · 正在更新…' : err ? ' · 没连上，先显示上次的' : ''); };
  const inp = (grp, k, lb, v, b) => {
    const has = v !== undefined && v !== null && v !== '', d = grp === 'bal' && has && b != null ? Number(v) - b : 0;
    return `<div class="mn-row${grp === 'bal' && k in D.bal && d ? ' chg' : ''}"><label for="mn-${grp}-${k}">${kico(k)}<span>${lb}</span></label><input id="mn-${grp}-${k}" data-mg="${grp}" data-mk="${k}" inputmode="decimal" enterkeyhint="next" autocomplete="off" value="${has ? G.esc(String(v)) : ''}" placeholder="${grp === 'flow' ? '0' : '—'}">${grp === 'bal' && k in D.bal && d ? `<small class="${d > 0 ? 'mn-up' : 'mn-dn'}">${d > 0 ? '+' : ''}${fmt(d)}</small>` : ''}</div>`;
  };

  // 记录的时间：日期 + 最后修改时刻（本机时区）
  const stamp = r => { const t = r.le || r.ct ? new Date(r.le || r.ct) : null; return r.date.slice(5).replace('-', '/') + (t && !isNaN(t) ? ' ' + String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') : ''); };
  // 存钱进度：已存 / 目标、和计划线比领先还是落后、每月要存 vs 近 30 天实际
  // 2026-11-27 改目标：每月攒 ¥5,000，从 11/26 的 ¥18,047 起算，2/28 自己攒到 ¥33,500；学费 ¥43,000 剩下的家里补
  const TUITION = 43000, GOAL = 33500, MONTHLY = 5000, A0 = '2026-11-26', END = '2027-02-28';
  let S0 = 18047;   // 计划起点 = 11/26 的已存；12/01 起已存含基金，起点从曲线里取同口径的 11/26 值
  const planAt = d => S0 + (GOAL - S0) * Math.max(0, Math.min(1, (Date.parse(d) - Date.parse(A0)) / (Date.parse(END) - Date.parse(A0))));
  // 曲线时间范围：一周 / 一月 / 3 个月 / 一年 / 全部，从最新一条往回数；选哪个记在本机
  const RANGES = [['w', '一周', 7], ['m', '一月', 30], ['q', '3 个月', 91], ['y', '一年', 365], ['a', '全部', Infinity]];
  let RG = ls.get('insights:mnrange') || 'm'; if (!RANGES.some(r => r[0] === RG)) RG = 'm';
  let SER = [], MARKS = [];   // MARKS：大拐点的日期和原因，原因文字由后台给（不放公开仓库）
  // 平滑曲线（单调三次插值：只把拐角变圆，不会画出比实际更高或更低的值）
  function smooth(P) {
    const n = P.length, m = [], k = [];
    for (let i = 0; i < n - 1; i++) k[i] = (P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0] || 1);
    for (let i = 0; i < n; i++) { const a = k[i - 1], b = k[i]; m[i] = a == null ? b : b == null ? a : a * b <= 0 ? 0 : 2 * a * b / (a + b); }
    const f = v => v.toFixed(1);
    return P.slice(1).reduce((d, q, i) => { const p = P[i], h = (q[0] - p[0]) / 3; return d + `C${f(p[0] + h)},${f(p[1] + m[i] * h)} ${f(q[0] - h)},${f(q[1] - m[i + 1] * h)} ${f(q[0])},${f(q[1])}`; }, `M${f(P[0][0])},${f(P[0][1])}`);
  }
  function chart() {
    const ser = SER; if (ser.length < 2) return '<div class="mn-cd"><span>记录还不够画曲线</span></div>';
    const days = RANGES.find(r => r[0] === RG)[2], tEnd = Date.parse(ser[ser.length - 1].d);
    const cut = Number.isFinite(days) ? new Date(tEnd - days * 864e5).toISOString().slice(0, 10) : '';
    // 起点取范围开始那天或之前最近的一条，曲线从范围左边就有值
    let i0 = ser.findIndex(x => x.d >= cut); if (i0 < 0) i0 = ser.length - 1; if (i0 > 0 && ser[i0].d > cut && cut) i0--;
    const S = ser.slice(i0); if (S.length < 2) return '<div class="mn-cd"><span>这个范围里记录不够</span></div>';
    const W = 300, H = 72, t0 = Date.parse(S[0].d), t1 = Date.parse(S[S.length - 1].d) || t0 + 1;
    // 计划线只画 11/26 之后（之前没有计划）
    const pS = S[0].d > A0 ? S[0].d : A0, hasPlan = pS < S[S.length - 1].d;
    const vals = S.map(x => x.s).concat(hasPlan ? [planAt(pS), planAt(S[S.length - 1].d)] : []);
    const mn = Math.min(...vals), mx = Math.max(...vals), pad = (mx - mn) * .08 || 1, lo = mn - pad, hi = mx + pad;
    const X = d => Math.max(0, (Date.parse(d) - t0) / (t1 - t0 || 1) * W), Yv = v => H - (v - lo) / (hi - lo) * H;
    const last = S[S.length - 1], dv = last.s - S[0].s, md = d => d.slice(5).replace('-', '/');
    // 长范围里每天的小抖动太碎：点之间至少隔 6 格才画一个；首尾和大涨大跌（交学费那种）两侧的点一定保留
    const marks = MARKS.map(m => ({ ...m, i: S.findIndex(x => x.d === m.d) })).filter(m => m.i > 0);
    const big = (a, b) => a && b && Math.abs(a.s - b.s) > (hi - lo) * .1;
    let px = -Infinity;
    const pts = S.filter((x, i) => { const keep = days <= 31 || i === 0 || marks.some(m => i === m.i || i === m.i - 1) || i === S.length - 1 || big(x, S[i - 1]) || big(x, S[i + 1]) || (X(x.d) - px >= 6 && W - X(x.d) >= 3); if (keep) px = X(x.d); return keep; }).map(x => [X(x.d), Yv(x.s)]);
    return `<svg class="mn-sp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${hasPlan ? `<polyline class="pl" points="${X(pS).toFixed(1)},${Yv(planAt(pS)).toFixed(1)} ${W},${Yv(planAt(last.d)).toFixed(1)}"/>` : ''}<path class="sv" d="${smooth(pts)}"/></svg>
      <div class="mn-cd"><span>${md(S[0].d)} ${yen(S[0].s)}</span><span>${RANGES.find(r => r[0] === RG)[1]}${cut && i0 === 0 && ser[0].d > cut ? '（记录从 ' + md(ser[0].d) + ' 起）' : ''} <b class="${dv >= 0 ? 'ok' : 'warn'}">${dv >= 0 ? '+' : '−'}${yen(Math.abs(dv))}</b></span><span>${md(last.d)} ${yen(last.s)}</span></div>` + marks.map(m => { const c = S[m.i].s - S[m.i - 1].s; return `<div class="mn-mk"><span>${md(m.d)}　${G.esc(m.t)}</span><b class="${c >= 0 ? 'ok' : 'warn'}">${c >= 0 ? '+' : '−'}${yen(Math.abs(c))}</b></div>`; }).join('');
  }
  const rangeBar = () => `<div class="mn-rg" role="group" aria-label="曲线范围">${RANGES.map(([k, lb]) => `<button type="button" data-rg="${k}" class="${k === RG ? 'on' : ''}" aria-pressed="${k === RG}">${lb}</button>`).join('')}</div>`;
  // 饼图：环形，周长 100，按占比切段
  const donut = (segs, label, center) => {
    const tot = segs.reduce((s, x) => s + x.v, 0); let acc = 0;
    const arcs = tot > 0 ? segs.filter(x => x.v > 0).map(x => { const p = x.v / tot * 100, g = p > 1.5 ? .6 : 0, a = `<circle r="15.915" cx="21" cy="21" stroke="${x.c}" stroke-dasharray="${(p - g).toFixed(2)} ${(100 - p + g).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}"/>`; acc += p; return a; }).join('') : '';
    return `<div class="mn-dnt"><svg viewBox="0 0 42 42" aria-hidden="true"><circle class="bg" r="15.915" cx="21" cy="21"/>${arcs}</svg></div>`;
  };
  const legend = (segs, tot) => `<div class="mn-lg">${segs.filter(x => x.v > 0).map(x => `<div${x.k ? ' class="ic"' : ''}>${x.k ? kico(x.k) : `<i style="background:${x.c}"></i>`}<span>${x.n}</span><b>${yen(x.v)}${tot ? `<small>${Math.round(x.v / tot * 100)}%</small>` : ''}</b></div>`).join('') || '<div><span>没有记录</span></div>'}</div>`;
  // 资产构成：现金 / 基金 / 负债（用最新一条的余额）
  function assetPie() {
    const L = MD && MD.last; if (!L || !L.bal) return '';
    const b = k => Number(L.bal[k]) || 0, rate = Number(L.rate) || 0;
    const cash = b('银行存款') + b('微信存款') + b('余利宝') + b('月利宝') + b('小荷包') + (rate ? b('韩元') / rate : 0), fund = b('股票'), debt = b('负债');
    const segs = [{ n: '现金', v: cash, c: '#7fb894' }, { n: '基金', v: fund, c: '#6f9fd8' }, { n: '负债', v: debt, c: '#d9776f' }];
    const acc = BAL.map(([k, lb]) => [k, lb.replace(' ₩', ''), b(k)]).filter(x => Math.abs(x[2]) >= .5).map(([k, lb, x]) => `<div>${kico(k)}<span>${lb}</span><b>${k === '韩元' ? '₩' + fmt(Math.round(x)) : yen(x)}</b></div>`).join('');
    return `<div class="mn-top mn-pc"><div class="k">净资产 · ${L.date.slice(5).replace('-', '/')}</div><div class="n">${yen(cash + fund - debt)}</div><div class="mn-pie">${donut(segs)}${legend(segs, 0)}</div><div class="mn-acc">${acc}</div>
      <div class="d${window.DK ? ' q' : ''}">负债里有 Uin 的 ¥10,000，「已存」按不算它的口径；已存含基金</div></div>`;
  }
  // 每月收入 / 支出：按类别分
  const PAL = ['#7fb894', '#6f9fd8', '#d8b86f', '#b48ad8', '#d9776f', '#6fc8c0', '#d88fb4', '#a0a39a'];
  let PM = '';
  // 资产实际变化（Worker 算：本月最后一条 − 上月最后一条，含基金涨跌）和「收入 − 支出」差多少；差 ¥100 以内算对上
  const gapLine = net => { const dv = MD && MD.prog && MD.prog.delta && MD.prog.delta[PM]; if (dv == null) return '';
    const g = net - dv; return `<div class="d">攒下 = 月底资产 − 上月底资产（含基金涨跌）<br>账单算的收入 − 支出 ${net >= 0 ? '+' : '−'}${yen(Math.abs(net))}${Math.abs(g) < 100 ? '，对上了' : `，差 ${yen(Math.abs(g))}${g > 0 ? '（有支出没记上）' : '（有收入没记上）'}`}</div>`; };
  // 支出分四层（2026-12-21）：固定必须 / 日常生活 / 工作成本 / 大额一次性；补交保险按备注归进固定必须，Uin 往来不算支出
  const LY_LIFE = ['伙食支出', '支出·社交娱乐', '支出·生活杂类'], LY_WORK = ['支出·设备订阅', '工资支出'], INS = /保险/;
  // upto：只算这个月 1 号到 upto 号（同期对比用，读每天的收支 dfl）；不给就是整月
  function layers(ym, upto) {
    const P0 = MD && MD.prog || {}, cut = upto ? ym + '-' + String(upto).padStart(2, '0') : '';
    let m = P0.mon && P0.mon[ym]; if (!m) return null;
    if (cut && P0.dfl) { m = {}; Object.keys(P0.dfl).filter(d => d.startsWith(ym) && d <= cut).forEach(d => Object.entries(P0.dfl[d]).forEach(([k, x]) => m[k] = (m[k] || 0) + (Number(x) || 0))); }
    const v = k => Number(m[k]) || 0, lb = k => k.replace(/^收入·|^支出·/, '').replace(/支出$/, '');
    let ol = ((P0.once || {})[ym] || []).filter(x => !cut || !x.d || x.d <= cut).map(x => ({ ...x, v: Number(x.v) || 0 }));
    const ot = v('一次性支出'), os = ol.reduce((s, x) => s + x.v, 0);
    if (Math.abs(ot - os) >= 1) ol.push({ d: '', v: ot - os, note: '' });   // 明细对不上总数：差额单列，总数不丢
    const ins = ol.filter(x => INS.test(x.note || '')), big = ol.filter(x => !INS.test(x.note || ''));
    const row = (n, x, k) => ({ n, v: x, k });
    const fix = [row('房租交通', v('支出·房租交通'), '支出·房租交通'), ...ins.map(x => row('保险' + (x.d ? ' · ' + +x.d.slice(5, 7) + '/' + +x.d.slice(8) + ' 补交' : ''), x.v))].filter(x => x.v);
    const life = LY_LIFE.map(k => row(lb(k), v(k), k)).filter(x => x.v), work = LY_WORK.map(k => row(lb(k) === '工资' ? '工资（外包）' : lb(k), v(k), k)).filter(x => x.v);
    const sum = a => a.reduce((s, x) => s + x.v, 0);
    const inc = Object.keys(m).filter(k => k.startsWith('收入') && k !== '收入·家里').reduce((s, k) => s + v(k), 0);
    return { fix, life, work, big, sum, F: sum(fix), L: sum(life), W: sum(work), B: sum(big), uin: v('支出·Uin往来'), inc, fam: v('收入·家里') };
  }
  // 备注常常一长串（账单补记｜…），只挑出和这笔有关的一小段：先找带这个金额的，再找机票、保险这类词，都没有就取第一段
  const oneLabel = (note, v) => { const ps = String(note || '').split(/[｜|]/).flatMap(x => x.replace(/^[^：:]{0,8}补记[：:]/, '').split(/[、，,；;]/)).map(x => x.trim()).filter(Boolean);
    const n = String(Math.floor(Math.abs(v))), h = ps.find(x => n.length > 2 && x.includes(n)) || ps.find(x => /机票|保险|押金|学费|签证|房租|医院|手术/.test(x)) || ps[0] || '';
    return h.length > 26 ? h.slice(0, 25) + '…' : h; };
  const mdays = ym => { const [y, mo] = ym.split('-').map(Number), dim = new Date(Date.UTC(y, mo, 0)).getUTCDate(), t = MD && MD.today || ''; return t.startsWith(ym) ? Math.max(1, +t.slice(8, 10)) : dim; };
  function flowPies() {
    const mon = MD && MD.prog && MD.prog.mon; if (!mon) return '';
    const ms = Object.keys(mon).filter(m => Object.keys(mon[m]).length).sort().slice(-4); if (!ms.length) return '';
    if (!ms.includes(PM)) PM = ms[ms.length - 1];
    const m = mon[PM], lb = k => k.replace(/^收入·|^支出·/, '').replace(/支出$/, ''), Y = layers(PM);
    const fm = Y.fam;   // 家里给的不算收入，单独一行写在下面
    const inc = Object.keys(m).filter(k => k.startsWith('收入') && k !== '收入·家里').map((k, i) => ({ n: lb(k), v: m[k], k, c: CI[k] ? CI[k][1] : PAL[i % 8] })).sort((x, y) => y.v - x.v);
    const ti = Y.inc, te = Y.F + Y.L + Y.W + Y.B, net = ti + fm - te, sg = x => (x >= 0 ? '+' : '−') + yen(Math.abs(x));
    const chips = ms.length > 1 ? `<div class="mn-rg" role="group" aria-label="月份">${ms.map(k => `<button type="button" data-pm="${k}" class="${k === PM ? 'on' : ''}" aria-pressed="${k === PM}">${+k.slice(5)} 月</button>`).join('')}</div>` : '';
    // 同期：本月还没过完就比上月 1–N 号，过完了比整月
    const pym = (() => { const [y, mo] = PM.split('-').map(Number), d = new Date(Date.UTC(y, mo - 2, 1)); return d.toISOString().slice(0, 7); })();
    const dn = mdays(PM), pdim = mdays(pym), part = (MD.today || '').startsWith(PM), P = MD.prog.mon[pym] ? layers(pym, part ? Math.min(dn, pdim) : 0) : null;
    const avg = Y.L / dn, pavg = P ? P.L / (part ? Math.min(dn, pdim) : pdim) : null, cmpLb = part ? `上月同期（1–${Math.min(dn, pdim)} 日）` : '上月';
    const LC = { life: '#e8a15c', big: '#b48ad8', fix: '#6f9fd8', work: '#6fc8c0' }, LI = { life: 'food', big: 'bolt', fix: 'home', work: 'work' };
    // 2026-12-22 重排：一条占比 + 一类一行，默认收起；行里只留 图标 / 名称 / 一句对比 / 金额，明细点开看
    const pc = (x, t) => t > 0 && x > 0 ? Math.round(x / t * 100) + '%' : '', dt = d => d ? +d.slice(5, 7) + '/' + +d.slice(8) : '—';
    const line = (n, x, d) => `<div class="mf-l"><span>${d ? `<em>${d}</em>` : ''}${G.esc(n)}</span><b>${x < 0 ? '−' : ''}${yen(Math.abs(x))}</b></div>`;
    const head = (icn, n, sub, v, fold) => `${icn}<span class="mf-n">${n}${sub ? `<small>${sub}</small>` : ''}</span><b>${v}</b>${fold ? '<svg class="mf-v" viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2l4 4-4 4"/></svg>' : '<i></i>'}`;
    const row = (id, icn, n, sub, v, body) => { if (!body) return `<div class="mf-i"><div class="mf-r">${head(icn, n, sub, v, 0)}</div></div>`;
      const o = ls.get('insights:wl2:' + id) === '1'; return `<div class="mf-i"><button type="button" class="mf-r" data-wl="${id}" aria-expanded="${o}">${head(icn, n, sub, v, 1)}</button><div class="mf-b"><div>${body}</div></div></div>`; };
    const vs = (x, px) => P == null ? '' : Math.abs(x - px) < 1 ? '和上月一样' : `比上月${x < px ? '少' : '多'} ${yen(Math.abs(x - px))}`;
    const cat = (id, t, x, px, body) => x || px ? row(id, ico(LI[id], LC[id]), t, [pc(x, te), vs(x, px)].filter(Boolean).join(' · '), yen(x), body) : '';
    const list = a => [...a].sort((x, y) => y.v - x.v).map(x => line(x.n, x.v)).join('');
    const stk = (a, t, lb) => a.filter(x => x[1] > 0).length > 1 ? `<div class="mn-stk" role="img" aria-label="${lb}">${a.filter(x => x[1] > 0).map(([c, x]) => `<i style="--c:${c};flex:${x} 0 0"></i>`).join('')}</div>` : '';
    const dv = MD.prog.delta && MD.prog.delta[PM], gl = gapLine(net);
    const three = [['收入', ti], ...(fm ? [['家里', fm]] : []), ['支出', te]];
    const cats = [['life', Y.L], ['big', Y.B], ['fix', Y.F], ['work', Y.W]];
    return `${chips}<div class="mn-top mn-pc"><div class="k">${+PM.slice(5)} 月净收支</div><div class="n${net >= 0 ? '' : ' neg'}">${sg(net)}</div>
      <div class="mf-t">${three.map(([n, x]) => `<div><span>${n}</span><b>${yen(x)}</b></div>`).join('')}</div>
      <div class="mf-s"><div class="mf-h">支出${part && P ? `<span>对比${cmpLb}</span>` : ''}</div>${stk(cats.map(([k, x]) => [LC[k], x]), te, '支出四类占比')}
        ${cat('life', '日常生活', Y.L, P && P.L, list(Y.life) + line('日均', avg) + (pavg == null ? '' : line('上月日均', pavg)))}
        ${cat('big', '大额一次性', Y.B, P && P.B, Y.big.map(x => line(oneLabel(x.note, x.v) || '没写备注', x.v, dt(x.d))).join(''))}
        ${cat('fix', '固定必须', Y.F, P && P.F, list(Y.fix))}
        ${cat('work', '工作成本', Y.W, P && P.W, list(Y.work))}${te || (P && P.L + P.B + P.F + P.W) ? '' : line('没有记录', 0)}</div>
      <div class="mf-s"><div class="mf-h">收入</div>${stk(inc.map(x => [x.c, x.v]), ti, '收入各类占比')}
        ${inc.filter(x => x.v).map(x => row('', kico(x.k), x.n, pc(x.v, ti), yen(x.v))).join('') || line('没有记录', 0)}</div>
      ${Y.uin || gl ? `<div class="mf-s"><div class="mf-h">其他</div>${Y.uin ? row('', kico('支出·Uin往来'), 'Uin 往来', '不算支出', (Y.uin < 0 ? '−' : '') + yen(Math.abs(Y.uin))) : ''}
        ${gl ? row('rec', ico('bank', '#a0a39a'), '对账', '资产实际变化', sg(dv), gl) : ''}</div>` : ''}</div>`;
  }
  // 一个月的收支拆成：工作收入 / 家里给的 / 日常支出 / 一次性支出（零散支出是公式推出来的，不算）
  function splitMonth(ym) {
    const m = MD && MD.prog && MD.prog.mon && MD.prog.mon[ym]; if (!m) return null;
    const r = { work: 0, fam: 0, rent: 0, daily: 0, once: 0, wcost: 0 };   // 房租交通和家里给的互相抵消：都不进日常
    Object.keys(m).forEach(k => { const v = Number(m[k]) || 0;
      if (k === '收入·家里') r.fam += v; else if (k.startsWith('收入')) r.work += v;
      else if (k === '一次性支出') r.once += v; else if (k === '支出·房租交通') r.rent += v; else if (LY_WORK.includes(k)) r.wcost += v; else if (k !== '零散支出' && k !== '支出·Uin往来') r.daily += v; });   // 日常 = 收支页的「日常生活」，工作成本另算
    const ins = ((MD.prog.once || {})[ym] || []).filter(x => INS.test(x.note || '')).reduce((s, x) => s + (Number(x.v) || 0), 0); r.once -= ins; r.rent += ins;   // 补交保险是固定开销，不算一次性
    return r;
  }
  function earnCard(sp, mo, day, dim, psp, pdim) {
    if (!sp) return '';
    const self = sp.work - sp.daily - sp.wcost, sg = v => (v >= 0 ? '+' : '−') + yen(Math.abs(v));
    const avg = sp.daily / Math.max(1, day), proj = avg * dim, pavg = psp ? psp.daily / pdim : null;
    const cmp = pavg == null ? '' : ` · 上月日均 ${yen(pavg)}，<b class="${avg <= pavg ? 'ok' : 'warn'}">${avg <= pavg ? '这月更省' : '这月多花'} ${yen(Math.abs(avg - pavg))}/天</b>`;
    return `<div class="mn-top mn-earn"><div class="k">${mo} 月 · 工作赚了</div><div class="n">${yen(sp.work)}</div>
      <div class="mn-st"><div><span>日常花了</span><b>${yen(sp.daily)}</b></div><div><span>日常结余</span><b class="${self >= 0 ? 'ok' : 'warn'}">${sg(self)}</b></div><div><span>日均花</span><b>${yen(avg)}</b></div></div>
      <div class="d">按这个速度，月底日常共花 ${yen(proj)}${cmp}</div></div>`;
  }
  function progCard(p) {
    if (!p) return '';
    // Worker 还按 ¥43,000 算；这里统一换成新目标，只保留它的已存、近 30 天速度、预测
    const s0a = (p.ser || []).find(x => x.d === A0); if (s0a) S0 = s0a.s;
    p = { ...p, goal: GOAL, plan: Math.round(planAt(p.asOf)), monthly: Math.round(Math.max(0, GOAL - p.saved) / Math.max(1, p.daysLeft / 30.4) / 10) * 10, decide: [(p.decide || [])[0], Math.round(planAt('2027-01-15'))] };
    const pct = Math.min(100, p.saved / p.goal * 100), pp = Math.min(100, p.plan / p.goal * 100), ahead = p.saved - p.plan, md = p.asOf.slice(5).replace('-', '/');
    const ser = p.ser || []; SER = ser; MARKS = p.marks || [];
    const spark = ser.length > 1 ? rangeBar() + `<div id="mnCh">${chart()}</div>` : '';
    const need = p.monthly - p.surplus;
    // 比上一条：直接拿最近两条有余额的记录比
    const R = (MD && MD.recent) || [], a = R[0], b = R[1], dv = a && b && a.saved != null && b.saved != null ? a.saved - b.saved : null;
    // 本月已攒 = 最新已存 − 上个月最后一条的已存；本月目标按月初那一刻的缺口摊到剩下的月份（月中不会跟着变）
    const ym = p.asOf.slice(0, 7), mStart = ym + '-01', base = [...ser].reverse().find(x => x.d < mStart) || ser[0];
    const dd = (x, y) => Math.round((Date.parse(y) - Date.parse(x)) / 864e5), mSaved = base ? p.saved - base.s : 0;
    const mTarget = MONTHLY;
    const y0 = +ym.slice(0, 4), m0 = +ym.slice(5, 7), mEnd = new Date(Date.UTC(y0, m0, 0)).toISOString().slice(0, 10), mLeft = Math.max(0, dd(p.asOf, mEnd));
    const mPct = Math.max(0, Math.min(100, mTarget ? mSaved / mTarget * 100 : 0)), mGap = mTarget - mSaved;
    const month = `<div class="mn-top mn-mon"><div class="k">${m0} 月已攒</div><div class="n ${mSaved >= 0 ? '' : 'neg'}">${mSaved >= 0 ? '' : '−'}${yen(Math.abs(mSaved))}<small> / 本月目标 ${yen(mTarget)}</small></div>
      <div class="mn-bar"><i style="width:${mPct}%"></i></div>
      <div class="d">${mGap > 0 ? `还差 <b class="warn">${yen(mGap)}</b> · 离月底 ${mLeft} 天${mLeft ? '，平均每天 ' + yen(mGap / mLeft) : ''}` : `<b class="ok">本月目标已达成，多攒了 ${yen(-mGap)}</b>`} · 从 ${base ? base.d.slice(5).replace('-', '/') : '月初'} 的 ${base ? yen(base.s) : '—'} 算起</div></div>`;
    // 2026-12-13：第一眼只看「工作赚了」和「日常结余」；一次性大额（机票）和资产实际变化折叠在「大额另算」里
    const sp = splitMonth(ym), big = sp ? `<details class="mn-fold mn-big" id="mnBig"${ls.get('insights:mnbig') === '1' ? ' open' : ''}><summary>大额另算<span>${sp.once ? '一次性 ' + yen(sp.once) : '本月没有'}</span></summary>
      <div class="d mn-bigd">日常结余 = 工作赚的 − 日常生活 − 工作成本（设备订阅、外包 ${yen(sp.wcost)}）；房租和家里给的互相抵消，没算（交通费记在「生活杂类」，算日常）；一次性大额另算。</div><div class="d mn-bigd">机票这类一年几次的大额，不算进日常结余（补交保险算固定开销）。下面是含这些大额、含基金涨跌的资产实际变化。</div>${month}</details>` : month;
    const dim = new Date(Date.UTC(y0, m0, 0)).getUTCDate(), pd = new Date(Date.UTC(y0, m0 - 2, 1)), pym = pd.toISOString().slice(0, 7), pdim = new Date(Date.UTC(pd.getUTCFullYear(), pd.getUTCMonth() + 1, 0)).getUTCDate();
    if (window.DK) {   // 电脑版：左边只有已存和曲线，右边是这个月和每天；计划、算法收进折叠
      const self = sp ? sp.work - sp.daily - sp.wcost : 0, day = Math.max(1, +p.asOf.slice(8, 10)), avg = sp ? sp.daily / day : 0, psp = splitMonth(pym), fold = (id, t, sub, body) => `<details class="mn-fold mn-how" id="${id}" data-mf${ls.get('insights:' + id) === '1' ? ' open' : ''}><summary>${t}<span>${sub}</span></summary>${body}</details>`;
      const plan = fold('mnPlan', '计划', '目标 ' + yen(p.goal), `<div class="mn-bar"><i style="width:${pct}%"></i><em style="left:${pp}%" title="计划线"></em></div><div class="d">${md} 计划到 ${yen(p.plan)}${ahead >= 0 ? '，现在领先 ' + yen(ahead) : ''}。照近 30 天的速度，2/28 能到 ${yen(p.projected)}。</div>
        <div class="mn-st"><div><span>每月要存</span><b>${yen(p.monthly)}</b></div><div><span>实际每月</span><b>${yen(p.surplus)}</b></div><div><span>剩</span><b>${p.daysLeft} 天</b></div></div><div class="d">1/15 计划 ${yen(p.decide[1])}。学费 ${yen(TUITION)} = 自己攒 ${yen(GOAL)} + 家里补 ${yen(TUITION - GOAL)}。</div>`);
      const how = !sp ? '' : fold('mnBig', '怎么算的', sp.once ? '大额另算 ' + yen(sp.once) : '', `<div class="d">日常结余 = 工作赚的 − 日常生活 − 工作成本 ${yen(sp.wcost)}（设备订阅、外包）。房租和家里给的互相抵消，没算。机票这类大额另算；补交保险算固定开销。</div>
        <div class="d">按这个速度，月底日常共花 ${yen(avg * dim)}${psp ? `；上月日均 ${yen(psp.daily / pdim)}` : ''}。</div><div class="d">${m0} 月资产实际变化 ${mSaved >= 0 ? '+' : '−'}${yen(Math.abs(mSaved))}，含大额和基金涨跌，从 ${base ? base.d.slice(5).replace('-', '/') + ' 的 ' + yen(base.s) : '月初'} 算起；本月计划 ${yen(mTarget)}。</div>`);
      return [`<div class="mn-top mn-prog"><div class="k">已存 · ${a ? stamp(a) : md}</div><div class="n">${yen(p.saved)}${dv != null ? `<small>${dv >= 0 ? '+' : '−'}${yen(Math.abs(dv))}</small>` : ''}</div>${spark}${plan}</div>`,
        sp ? `<div class="mn-top mn-earn"><div class="k">${m0} 月 · 工作赚了</div><div class="n">${yen(sp.work)}</div><div class="mn-st"><div><span>日常花了</span><b>${yen(sp.daily)}</b></div><div><span>日常结余</span><b>${self >= 0 ? '+' : '−'}${yen(Math.abs(self))}</b></div><div><span>日均花</span><b>${yen(avg)}</b></div></div>${how}</div>` : ''];
    }
    return earnCard(sp, m0, +p.asOf.slice(8, 10), dim, splitMonth(pym), pdim) + big + `<div class="mn-top mn-prog"><div class="k">已存 · 截至 ${a ? stamp(a) : md}</div><div class="n">${yen(p.saved)}<small> / ${yen(p.goal)}</small></div>
      ${dv != null ? `<div class="mn-dv ${dv >= 0 ? 'ok' : 'warn'}">比上一条（${stamp(b)}）${dv >= 0 ? '+' : '−'}¥${fmt(Math.abs(dv))}</div>` : ''}
      <div class="mn-bar"><i style="width:${pct}%"></i><em style="left:${pp}%" title="计划线"></em></div>
      <div class="d">按计划 ${md} 应到 ${yen(p.plan)} · <b class="${ahead >= 0 ? 'ok' : 'warn'}">${ahead >= 0 ? '领先 ' : '落后 '}${yen(Math.abs(ahead))}</b></div>${spark}
      <div class="mn-st"><div><span>每月要存</span><b>${yen(p.monthly)}</b></div><div><span>实际每月</span><b class="${need > 0 ? 'warn' : 'ok'}">${yen(p.surplus)}</b></div><div><span>剩</span><b>${p.daysLeft} 天</b></div></div>
      <div class="d">照近 30 天的速度，2/28 能到 ${yen(p.projected)}${p.projected >= p.goal ? '，够了' : '，还差 ' + yen(p.goal - p.projected)} · 1/15 计划 ${yen(p.decide[1])}</div>
      <div class="d">学费 ${yen(TUITION)} = 自己攒 ${yen(GOAL)} + 家里补 ${yen(TUITION - GOAL)}</div></div>`;
  }

  // 全年账单整理：本机脚本把微信 / 支付宝 / Toss 全年账单分好类，写进 Worker；这里只读
  let YR = null, yrLoading = false, yrErr = '';
  try { YR = JSON.parse(ls.get('insights:moneyYear') || 'null'); } catch (e) { YR = null; }
  async function loadYear() {
    if (yrLoading) return; yrLoading = true;
    try {
      const j = await (await fetch(G.API + '/money/year', { headers: { Authorization: 'Bearer ' + G.KEY } })).json();
      if (j.ok && j.data) { YR = j.data; yrErr = ''; ls.set('insights:moneyYear', JSON.stringify(YR)); } else yrErr = j.ok ? 'empty' : (j.err || 'err');
    } catch (e) { yrErr = 'net'; }
    yrLoading = false;
    const w = G.root && G.root.querySelector('#mnPane'); if (PN === 'yr' && w && G.tab === 'money') { w.innerHTML = yearPane(); w.classList.remove('mn-ch'); void w.offsetWidth; w.classList.add('mn-ch'); }
  }
  const sgn = v => (v >= 0 ? '+' : '−') + yen(Math.abs(v));
  function yearPane() {
    if (!YR) { if (!yrLoading && !yrErr) loadYear(); return `<div class="msg">${yrErr === 'empty' ? '还没有上传全年整理' : yrErr ? '没读到（' + G.esc(yrErr) + '）' : '正在读取…'}</div>`; }
    const T = YR.tot, M = YR.months || [], mx = Math.max(1, ...M.map(x => x.work));
    const rows = M.map(x => `<div class="yr-r"><b>${G.esc(x.m.slice(2).replace('-', '.'))}${x.half ? '<i>半月</i>' : ''}</b><span class="yr-bar"><i style="width:${x.work / mx * 100}%"></i></span><em>${yen(x.work)}</em><em class="${x.bal >= 0 ? 'mn-up' : 'mn-dn'}">${sgn(x.bal)}</em></div>`).join('');
    const cm = Math.max(1, ...(YR.cats || []).map(c => c[1]));
    const cats = (YR.cats || []).map(([n, v, note], i) => `<div class="yr-c"><span>${G.esc(n)}${note ? `<small>${G.esc(note)}</small>` : ''}</span><span class="yr-bar"><i style="width:${v / cm * 100}%;background:${['#e8a15c', '#6f9fd8', '#b48ad8', '#6fc8c0', '#d88fb4', '#d8b86f', '#7fb894', '#a0a39a'][i % 8]}"></i></span><em>${yen(v)}</em></div>`).join('');
    return `<div class="mn-top"><div class="k">${G.esc(YR.range || '')} · 全年</div><div class="d">${G.esc(YR.verdict || '')}</div>
      <div class="mn-st yr-st"><div><span>工作收入</span><b>${yen(T.work)}</b></div><div><span>家里给的</span><b>${yen(T.fam)}</b></div><div><span>日常支出</span><b>${yen(T.spend)}</b></div><div><span>学费</span><b>${yen(T.tuition)}</b></div></div>
      <div class="d">只看自己挣的：工作收入 − 日常支出 = <b class="${T.self >= 0 ? 'ok' : 'warn'}" style="white-space:nowrap">${sgn(T.self)}</b>，<span style="white-space:nowrap">月均 ${sgn(T.self / 12)}</span></div></div>
      <div class="yr-w yr-m"><div class="mn-h">每月 · 工作收入 / 结余（工作 + 家里 − 全部支出）</div><div class="yr-list">${rows}</div></div>
      <div class="yr-w"><div class="mn-h">钱花在哪 · 学费以外</div><div class="yr-list">${cats}</div></div>
      <div class="mn-last">${G.esc(YR.note || '')}${YR.asOf ? ' · 整理于 ' + G.esc(YR.asOf) : ''}</div>`;
  }
  window.renderMoney = () => {
    if (!asked) load();
    if (!MD) {
      if (err === 'no_access') return `<div class="msg">Worker 读不到 Money Routine。在 Notion 打开 Money Routine → 右上角 ⋯ → 连接 → 选和「项目管理」同一个集成，然后<button class="wk-more" id="mnRetry">重新读取</button></div>`;
      return `<div class="msg">${loading ? '正在读取…' : '没读到数据' + (err ? '（' + G.esc(err) + '）' : '') + '<button class="wk-more" id="mnRetry">重试</button>'}</div>`;
    }
    const L = MD.last, chg = BAL.filter(([k]) => k in D.bal && Number(D.bal[k]) !== base(k)).length, fl = FLOW.filter(([k]) => D.flow[k] !== undefined && D.flow[k] !== '').length;
    const diff = L && Number.isFinite(L.diff) ? L.diff : null;
    const last = `<div class="mn-last">上一条 ${G.esc(L ? L.date.slice(5).replace('-', '/') + (L.note ? ' · ' + L.note : '') : '还没有记录')} · 总资产 ${L && Number.isFinite(L.total) ? yen(L.total) : '—'}${diff != null ? ` · <span class="nw">对账差额 <b class="${Math.abs(diff) < 50 ? 'ok' : 'warn'}">${diff > 0 ? '+' : ''}${fmt(diff)}</b></span>` : ''}${loading ? ' · 刷新中…' : ''}</div>`;
    // 上一条和再上一条：哪几个账户变了
    const R = MD.recent || [], a = R[0], b = R[1], lbOf = k => (BAL.find(x => x[0] === k) || [k, k])[1];
    const moved = a && b ? BAL.map(([k]) => [k, (a.bal[k] || 0) - (b.bal[k] || 0)]).filter(([, d]) => Math.abs(d) >= 0.01) : [];
    const cmp = a && b ? `<div class="mn-cmp"><div class="mn-h" style="margin-top:0">最近两条 · ${G.esc(stamp(b))} → ${G.esc(stamp(a))}${a.saved != null && b.saved != null ? ` · <span style="white-space:nowrap">已存 <b class="${a.saved >= b.saved ? 'ok' : 'warn'}">${a.saved >= b.saved ? '+' : '−'}¥${fmt(Math.abs(a.saved - b.saved))}</b></span>` : ''}</div>${moved.length ? moved.map(([k, d]) => `<div class="mn-mv"><span>${lbOf(k)}</span><b class="${(d > 0) !== (k === '负债') ? 'ok' : 'warn'}">${d > 0 ? '+' : '−'}${fmt(Math.abs(d))}${k === '韩元' ? ' ₩' : ''}</b></div>`).join('') : '<div class="mn-mv"><span>余额都没变</span></div>'}</div>` : '';
    // 最近几天的已存和每天的变化（从存钱进度的序列来）
    const S = ((MD.prog && MD.prog.ser) || []).slice(-8).reverse();
    const hist = S.slice(0, 7).map((x, i) => { const pv = S[i + 1], d = pv ? x.s - pv.s : null; return `<div class="wk-row"><b>${x.d.slice(5).replace('-', '/')}</b><em>${yen(x.s)}${d != null ? ` <i class="${d >= 0 ? 'mn-up' : 'mn-dn'}">${d >= 0 ? '+' : '−'}${yen(Math.abs(d))}</i>` : ''}</em></div>`; }).join('');
    const flowFold = `<details class="mn-fold" id="mnFlow"${fl || ls.get('insights:mnflow') === '1' ? ' open' : ''}><summary>收支（选填）<span>${fl ? '填了 ' + fl + ' 项' : '上一条之后的'}</span></summary><div class="mn-list">${FLOW.map(([k, lb]) => inp('flow', k, lb, D.flow[k], null)).join('')}</div></details>`;
    const note = `<input class="mn-note" id="mnNote" placeholder="备注（选填，比如：买洗发水）" value="${G.esc(D.note || '')}" maxlength="80">`;
    const goBtn = `<div class="mn-go"><button id="mnSave"${saving ? ' disabled' : ''}>${saving ? '记录中…' : goLabel(chg + fl)}</button></div>`;
    // 按功能分四块：存钱进度 / 资产 / 收支 / 记一笔，一次只看一块
    const panes = {
      sv: () => progCard(MD.prog) + (hist ? `<div class="mn-h">每天已存</div><div class="mn-hist">${hist}</div>` : ''),
      as: () => assetPie() + last + cmp,
      yr: () => yearPane(),
      fl: () => `<div id="mnPm">${flowPies() || '<div class="msg">还没有收支记录</div>'}</div>`,
      rec: () => `${last}<div class="mn-h">余额 · 改变了的才改</div><div class="mn-list">${BAL.map(([k, lb]) => inp('bal', k, lb, val(k), base(k))).join('')}</div>
      ${flowFold}
      ${note}
      ${goBtn}`
    };
    if (window.DK) {
      const two = (l, r) => `<div class="dk-m2"><div>${l}</div><div>${r}</div></div>`;
      panes.sv = () => { const c = progCard(MD.prog) || ['', '']; return two(c[0], c[1] + (hist ? `<div class="mn-top mn-days"><div class="k">每天已存</div><div class="mn-hist">${hist}</div></div>` : '')); };
      panes.as = () => two(assetPie(), (a && b ? `<div class="mn-top mn-days"><div class="k">最近变化 · ${G.esc(stamp(b))} → ${G.esc(stamp(a))}</div>${moved.length ? moved.map(([k, d]) => `<div class="mn-mv"><span>${lbOf(k)}</span><b>${d > 0 ? '+' : '−'}${fmt(Math.abs(d))}${k === '韩元' ? ' ₩' : ''}</b></div>`).join('') : '<div class="mn-mv"><span>余额都没变</span></div>'}</div>` : '')
        + `<div class="mn-top mn-days"><div class="k">上一条 ${G.esc(L ? L.date.slice(5).replace('-', '/') + (L.note ? ' · ' + L.note : '') : '还没有记录')}</div><div class="mn-mv"><span>总资产</span><b>${L && Number.isFinite(L.total) ? yen(L.total) : '—'}</b></div>${diff != null ? `<div class="mn-mv"><span>对账差额</span><b>${diff > 0 ? '+' : ''}${fmt(diff)}</b></div>` : ''}</div>`);
    }
    PANE_HTML = k => panes[k]();
    if (window.DK) {   // 电脑 App 版：左边记一笔（按钮固定在最下面，不盖住任何一行），右边一次只看一块
      if (PN === 'rec') PN = 'sv';
      const rec = `<h2>记一笔<span id="mnLast">${lastLb()}</span></h2><div class="dk-recl" data-pane="m1"><div class="mn-list">${BAL.map(([k, lb]) => inp('bal', k, lb, val(k), base(k))).join('')}</div>${flowFold}</div><div class="dk-recf">${note}${goBtn}</div>`;
      return `<div class="dk-cols dk-money"><section class="dk-rec">${rec}</section><section class="dk-mr"><div class="dk-mt"><div class="seg" role="tablist">${PANES.filter(x => x[0] !== 'rec').map(([k, lb]) => `<button type="button" role="tab" data-pn="${k}" class="${k === PN ? 'on' : ''}" aria-selected="${k === PN}">${lb}</button>`).join('')}</div></div><div class="dk-mb" data-pane="m2"><div id="mnPane" data-p="${PN}">${panes[PN]()}</div></div></section></div>`;
    }
    if (window.PH) {   // 手机 App 版：打开就是记一笔，直接改；存钱、资产这些在上面切
      const sv = MD.prog ? MD.prog.saved : null, dv = a && b && a.saved != null && b.saved != null ? a.saved - b.saved : null;
      panes.rec = () => `<div class="ph-mt"><span>已存 <b>${sv != null ? yen(sv) : '—'}</b>${dv != null ? `<i>${dv >= 0 ? '+' : '−'}${yen(Math.abs(dv))}</i>` : ''}</span><em id="mnLast">${lastLb()}</em></div><div class="ph-card ph-rec"><div class="mn-list">${BAL.map(([k, lb]) => inp('bal', k, lb, val(k), base(k))).join('')}</div>${flowFold}</div>${note}${goBtn}`;
      return `<div class="seg subseg ph-seg" role="tablist">${[PANES[4], ...PANES.slice(0, 4)].map(([k, lb]) => `<button type="button" role="tab" data-pn="${k}" class="${k === PN ? 'on' : ''}" aria-selected="${k === PN}">${lb}</button>`).join('')}</div><div id="mnPane" data-p="${PN}">${panes[PN]()}</div>`;
    }
    return `<div class="mn-seg" role="tablist">${PANES.map(([k, lb]) => `<button type="button" role="tab" data-pn="${k}" class="${k === PN ? 'on' : ''}" aria-selected="${k === PN}">${lb}${k === 'rec' && chg + fl ? ' ·' + (chg + fl) : ''}</button>`).join('')}</div><div id="mnPane">${panes[PN]()}</div>`;
  };
  const PANES = [['sv', '存钱'], ['as', '资产'], ['fl', '收支'], ['yr', '全年'], ['rec', '记一笔']];
  let PN = ls.get('insights:mnpane') || 'sv'; if (!PANES.some(p => p[0] === PN)) PN = 'sv'; if (window.PH) PN = 'rec';
  let PANE_HTML = () => '';

  window.bindMoney = () => {
    const q = s => G.root.querySelector(s), rt = q('#mnRetry'); if (rt) rt.onclick = () => { err = ''; load(); G.render(); };
    // 切板块只换下面那块（淡入上移），选哪块记在本机
    G.root.querySelectorAll('[data-pn]').forEach(b => b.onclick = () => {
      if (b.dataset.pn === PN) return; PN = b.dataset.pn; ls.set('insights:mnpane', PN);
      G.root.querySelectorAll('[data-pn]').forEach(x => { const on = x.dataset.pn === PN; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
      const w = q('#mnPane'); if (!w) return; w.dataset.p = PN; w.innerHTML = PANE_HTML(PN); w.classList.remove('mn-ch'); void w.offsetWidth; w.classList.add('mn-ch'); window.bindMoney();
    });
    // 切范围只换曲线那一块，不重画整页（淡入上移）
    G.root.querySelectorAll('[data-rg]').forEach(b => b.onclick = () => {
      if (b.dataset.rg === RG) return; RG = b.dataset.rg; ls.set('insights:mnrange', RG);
      G.root.querySelectorAll('[data-rg]').forEach(x => { const on = x.dataset.rg === RG; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      const ch = q('#mnCh'); if (ch) { ch.innerHTML = chart(); ch.classList.remove('mn-ch'); void ch.offsetWidth; ch.classList.add('mn-ch'); }
    });
    // 切月份只换收支饼图那块（淡入上移）
    G.root.querySelectorAll('[data-pm]').forEach(b => b.onclick = () => {
      if (b.dataset.pm === PM) return; PM = b.dataset.pm; const w = q('#mnPm'); if (!w) return;
      w.innerHTML = flowPies(); w.classList.remove('mn-ch'); void w.offsetWidth; w.classList.add('mn-ch'); window.bindMoney();
    });
    G.root.querySelectorAll('[data-mg]').forEach(el => {
      el.oninput = () => { const g = el.dataset.mg, k = el.dataset.mk, v = el.value.replace(/[,，\s¥₩]/g, '');
        if (g === 'bal') { if (v === '' || Number(v) === base(k)) delete D.bal[k]; else D.bal[k] = v; } else { if (v === '') delete D.flow[k]; else D.flow[k] = v; }
        if (g === 'bal') {   // 原地更新 +/-，不重画（重画会把手机键盘收起来）
          const row = el.closest('.mn-row'), b0 = base(k), d = k in D.bal && b0 != null ? Number(v) - b0 : 0; let sm = row.querySelector('small');
          row.classList.toggle('chg', !!d); if (d && !sm) { sm = document.createElement('small'); row.appendChild(sm); }
          if (sm) { sm.textContent = d ? (d > 0 ? '+' : '') + fmt(d) : ''; sm.className = d > 0 ? 'mn-up' : 'mn-dn'; }
        }
        saveDraft(); const b = q('#mnSave'); if (b && !saving) { const n = Object.keys(D.bal).length + Object.keys(D.flow).length; b.textContent = goLabel(n); } };
      el.onfocus = () => { try { el.select(); } catch (e) {} };
      el.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const all = [...G.root.querySelectorAll('[data-mg]')], i = all.indexOf(el); if (all[i + 1]) all[i + 1].focus(); else el.blur(); } };
    });
    const nt = q('#mnNote'); if (nt) nt.oninput = () => { D.note = nt.value; saveDraft(); };
    G.root.querySelectorAll('[data-wl]').forEach(d => d.onclick = () => { const o = d.getAttribute('aria-expanded') !== 'true'; d.setAttribute('aria-expanded', o); ls.set('insights:wl2:' + d.dataset.wl, o ? '1' : '0'); });
    const fd = q('#mnFlow'); if (fd) fd.ontoggle = () => ls.set('insights:mnflow', fd.open ? '1' : '0');
    G.root.querySelectorAll('[data-mf]').forEach(d => d.ontoggle = () => ls.set('insights:' + d.id, d.open ? '1' : '0'));
    const bg = q('#mnBig:not([data-mf])'); if (bg) bg.ontoggle = () => ls.set('insights:mnbig', bg.open ? '1' : '0');
    const sv = q('#mnSave'); if (sv) sv.onclick = async () => {
      if (saving) return;
      // 没改的余额会照上一条一起写进去，所以必须先读到服务器上的最新一条，不能拿本机缓存当基准
      if (!fresh) { G.toast(loading ? '还在读取最新余额，读完再记' : '没读到最新余额（' + (err || '网络') + '），先刷新再记，草稿还在', 3500); if (!loading) { err = ''; load(); } return; }
      // 金额只收数字（可带负号和小数点），别把打错的字写进账本
      const bad = [...BAL.filter(([k]) => k in D.bal).map(([k, lb]) => [D.bal[k], lb]), ...FLOW.filter(([k]) => D.flow[k] !== undefined && D.flow[k] !== '').map(([k, lb]) => [D.flow[k], lb])]
        .filter(([v]) => !/^[+-]?(\d+\.?\d*|\.\d+)$/.test(String(v)) || !Number.isFinite(Number(v)));
      if (bad.length) return G.toast('这几项不是数字：' + bad.map(x => x[1]).join('、'), 3500);
      const bal = {}; BAL.forEach(([k]) => { const v = val(k); if (v !== undefined && v !== null && v !== '') bal[k] = v; });   // 没改的也一起写，今天那行才是完整的
      const flow = { ...D.flow };
      if (!Object.keys(bal).length && !Object.keys(flow).length) return G.toast('还没有可记的数', 2000);
      if (!D.rid) { D.rid = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); saveDraft(); }   // 没记上时重发用同一个编号，收支不会加两遍
      saving = true; G.render();
      try {
        const j = await (await fetch(G.API + '/money', { method: 'POST', headers: { Authorization: 'Bearer ' + G.KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ bal, flow, note: D.note || '', rid: D.rid }) })).json();
        if (!j.ok) throw new Error(j.err || 'err');
        D = { bal: {}, flow: {}, note: '' }; ls.del('insights:moneyDraft');
        const r = j.row || {}; G.toast((j.mode === 'merge' ? '已合并进今天这条' : '已记进 Notion') + (Number.isFinite(r.total) ? ' · 总资产 ' + yen(r.total) : '') + (Number.isFinite(r.diff) ? ' · 对账差额 ' + fmt(r.diff) : ''), 4000);
        saving = false; PN = 'sv'; ls.set('insights:mnpane', PN); await load(); return;   // 记完跳回存钱，直接看到变化
      } catch (e) { G.toast('没记上（' + (e.message === 'no_access' ? 'Notion 没连上 Money Routine' : e.message || '网络') + '），草稿还在', 4000); }
      saving = false; G.render();
    };
  };
})();
