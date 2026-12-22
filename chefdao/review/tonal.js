/* 母带对比：整张 EP 每首歌的频响曲线叠在一张图上比（只在本人设备加载，见 ep/index.html）
   做法：逐首解密解码 → 16384 点 FFT 平均功率（中 / 侧两路，立体声 = 中 + 侧）→ 1/3 倍频程平滑、每倍频程 12 个点
   → 先把响度对齐，再减去参考（整张平均、某一首，或从参考库挑几首取平均），0 dB 就是参考。结果按音频文件名存本机，新版本才重算 */
(() => {
const N = 16384, SR = 48000, PTS = 121, F = [...Array(PTS)].map((_, i) => 20 * 2 ** (i / 12));   // 20 Hz – 20.5 kHz
const COL = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'], DASH = ['', '7 4', '2 3', '10 3 2 3'];   // 超过 8 首：颜色循环但换线型
const st = { get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const rest = () => new Promise(r => setTimeout(r, 0));

// ── 分析 ──
const cosT = new Float64Array(N / 2), sinT = new Float64Array(N / 2), win = new Float64Array(N), rev = new Uint32Array(N); let ready = false;
function init() { if (ready) return; ready = true; const bits = Math.log2(N);
  for (let i = 0; i < N / 2; i++) { cosT[i] = Math.cos(2 * Math.PI * i / N); sinT[i] = Math.sin(2 * Math.PI * i / N); }
  for (let i = 0; i < N; i++) { win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N); let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; } }
function fft(re, im) {   // 输入已按 rev 排好
  for (let s = 2; s <= N; s *= 2) { const h = s / 2, st = N / s;
    for (let i = 0; i < N; i += s) for (let j = 0, k = 0; j < h; j++, k += st) { const a = i + j, b = a + h, c = cosT[k], d = -sinT[k];
      const x = re[b] * c - im[b] * d, y = re[b] * d + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } } }
async function analyse(buf) {
  init(); const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, hop = N / 2, n = Math.max(1, Math.floor((L.length - N) / hop) + 1);
  const e = new Float64Array(n);   // 静音和很轻的段落不算：绝对 -70 dB，再相对平均 -10 dB
  for (let f = 0; f < n; f++) { let s = 0; for (let i = f * hop, z = Math.min(L.length, i + N); i < z; i += 2) s += L[i] * L[i] + R[i] * R[i]; e[f] = s / N; }
  const mean = g => { let s = 0, c = 0; for (const v of e) if (v > g) { s += v; c++; } return c ? s / c : 0; }, gate = Math.max(1e-7, mean(1e-7) * .1);
  const pm = new Float64Array(N / 2 + 1), ps = new Float64Array(N / 2 + 1), re = new Float64Array(N), im = new Float64Array(N); let used = 0, tick = performance.now();
  for (let f = 0; f < n; f++) { if (e[f] <= gate) continue; used++; const o = f * hop;
    for (let i = 0; i < N; i++) { const l = L[o + i] || 0, r = R[o + i] || 0, k = rev[i]; re[k] = (l + r) * .5 * win[i]; im[k] = (l - r) * .5 * win[i]; }   // 实部放中、虚部放侧，一次 FFT 算两路
    fft(re, im);
    for (let k = 1; k < N / 2; k++) { const q = N - k, a = re[k] + re[q], b = im[k] - im[q], c = im[k] + im[q], d = re[q] - re[k]; pm[k] += (a * a + b * b) / 4; ps[k] += (c * c + d * d) / 4; }
    if (performance.now() - tick > 24) { await rest(); tick = performance.now(); } }
  if (!used) throw new Error('silent');
  const curve = p => { const cum = new Float64Array(N / 2 + 1); for (let k = 0; k < N / 2; k++) cum[k + 1] = cum[k] + p[k] / used;
    const at = f => { const x = Math.min(N / 2, Math.max(0, f * N / SR + .5)), i = Math.min(N / 2 - 1, Math.floor(x)); return cum[i] + (cum[i + 1] - cum[i]) * (x - i); };
    const raw = f => at(f * 2 ** (1 / 6)) - at(f * 2 ** (-1 / 6));   // 1/3 倍频程内的能量
    return F.map(f => { const v = (raw(f * 2 ** (-1 / 12)) + 2 * raw(f) + raw(f * 2 ** (1 / 12))) / 4 / (N * N); return v > 1e-13 ? Math.round(1000 * Math.log10(v)) / 100 : null; }); };
  return { m: curve(pm), s: curve(ps) };
}
// K 计权（BS.1770）在每个频点的能量权重：用来从曲线本身算响度，对齐时和曲线完全一致
const KW = F.map(f => { const w = 2 * Math.PI * f / SR, mag = (b, a) => { const g = c => { let x = 0, y = 0; c.forEach((v, i) => { x += v * Math.cos(w * i); y -= v * Math.sin(w * i); }); return x * x + y * y; }; return g(b) / g(a); };
  return mag([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585]) * mag([1, -2, 1], [1, -1.99004745483398, .99007225036621]); });
const lin = d => d === null ? 0 : 10 ** (d / 10), dB = p => p > 0 ? 10 * Math.log10(p) : null;
const loudOf = (c, lo = 0) => 10 * Math.log10(F.reduce((s, f, i) => f < lo ? s : s + (lin(c.m[i]) + lin(c.s[i])) * KW[i], 0));
window.cuTonalLib = { analyse, F, loudOf };

// ── 界面 ──
const css = `.tn .tnbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}
.tn .seg{display:flex;background:var(--fill-2);border-radius:10px;padding:2px}.tn .seg button,.tn .tg{border:0;background:none;color:var(--text-2);font:inherit;font-size:13px;min-height:36px;padding:0 12px;border-radius:8px;cursor:pointer;transition:background .2s,color .2s}
.tn .seg button[aria-pressed=true],.tn .tg[aria-pressed=true]{background:#e8e6e2;color:#121213;font-weight:600}.tn .tg{background:var(--fill-2);border-radius:10px;min-height:40px}
.tn .tnref{min-height:40px;border-radius:10px;flex:1 1 130px;width:0;min-width:0;max-width:240px;text-overflow:ellipsis}
.tn .lowx{fill:#101010;opacity:.8;transition:width .32s cubic-bezier(.22,1,.36,1)}
.tn .tnw{position:relative;margin:12px -6px 0;animation:tnin .35s ease both}.tn svg.tnc{display:block;width:100%;height:260px;touch-action:pan-y;cursor:crosshair;outline-offset:3px}
.tn .g{stroke:rgba(236,234,230,.07)}.tn .g0{stroke:rgba(236,234,230,.38)}.tn .tnc text{fill:var(--text-3);font-size:11px}.tn .tnc .fq{fill:var(--text);font-size:12px;font-weight:600}
.tn .ln{fill:none;stroke-width:2;stroke-linejoin:round;stroke-linecap:round;transition:opacity .25s}.tn .ln.off{opacity:0}.tn .dimm .ln:not(.hot):not(.off){opacity:.2}
.tn .cx{stroke:rgba(236,234,230,.5);transition:opacity .15s}
.tn .tnl{margin-top:10px;font-size:13px;animation:tnin .35s ease both}.tn .tnr{display:grid;grid-template-columns:22px minmax(0,1fr) 78px 44px 44px 44px;gap:0 6px;align-items:center;width:100%;min-height:42px;border:0;border-top:1px solid rgba(236,234,230,.07);background:none;color:var(--text);font:inherit;font-size:13px;text-align:right;padding:0;font-variant-numeric:tabular-nums;transition:opacity .25s}
.tn button.tnr{cursor:pointer}.tn .tnh{border:0;min-height:26px;color:var(--text-3);font-size:11px}.tn .tnr .nm{text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tn .tnr[aria-pressed=false]{opacity:.38}.tn .tnr .hotv{color:#eb6263}
.tn .tnr svg{width:22px;height:10px}.tn .tnr em{font-style:normal;color:var(--text-3);font-size:11px}
.tn .tngo{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;animation:tnin .3s ease both}.tn .tngo span{font-size:14px;color:var(--text-2);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tn .tnp{height:3px;border-radius:2px;background:var(--fill-2);margin-top:10px;overflow:hidden;animation:tnin .3s ease both}.tn .tnp i{display:block;height:100%;background:#e8e6e2;transform-origin:left;transform:scaleX(0);transition:transform .4s}
.tn .tnx{display:grid;grid-template-rows:0fr;opacity:0;visibility:hidden;transition:grid-template-rows .34s cubic-bezier(.22,1,.36,1),opacity .25s,visibility .34s}.tn .tnx.on{grid-template-rows:1fr;opacity:1;visibility:visible}.tn .tnx>div{overflow:hidden;min-height:0}
.tn .tnuse{display:block;width:100%;border:0;background:none;color:var(--text-2);font:inherit;font-size:13px;line-height:1.5;text-align:left;padding:10px 0 2px;cursor:pointer}
.tn .tnf{display:flex;gap:8px;padding:12px 2px 8px}.tn .tnf input,.tn .tnf select{min-height:40px;box-sizing:border-box;border:0;border-radius:10px;background:var(--fill-2);color:var(--text);font:inherit;font-size:16px;padding:0 12px;min-width:0}.tn .tnf input{flex:1 1 0;width:0}.tn .tnf select{flex:0 1 112px;font-size:13px}
.tn .tnq{max-height:290px;overflow-y:auto;overscroll-behavior:contain}.tn .tnq button{display:grid;grid-template-columns:20px minmax(0,1fr);gap:10px;align-items:center;width:100%;min-height:46px;border:0;border-top:1px solid rgba(236,234,230,.07);background:none;color:var(--text);font:inherit;font-size:14px;text-align:left;padding:5px 2px;cursor:pointer}
.tn .tnq button>i{width:18px;height:18px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--text-3);transition:box-shadow .2s}.tn .tnq button[aria-pressed=true]>i{box-shadow:inset 0 0 0 6px #e8e6e2}.tn .tnq span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tn .tnq em{font-style:normal;color:var(--text-3);font-size:12px;margin-left:8px}.tn .tnq p{margin:0;padding:14px 2px;font-size:14px;color:var(--text-3)}
.tn .tnb{display:flex;align-items:center;gap:8px;padding:10px 2px 2px}.tn .tnb>span{flex:1;min-width:0;font-size:13px;color:var(--text-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tn .tnb button:disabled{opacity:.4;cursor:default}
@media (max-width:480px){.tn .seg.cut button{padding:0 9px}.tn .tnr{grid-template-columns:22px minmax(0,1fr) 74px 42px 42px}.tn .tnr>:nth-child(5){display:none}.tn button.tnr{padding:7px 0}.tn .tnr .nm{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.4}}@keyframes tnin{from{opacity:0;transform:translateY(6px)}}@media (prefers-reduced-motion:reduce){.tn *{animation:none!important;transition:none!important}}`;
const NS = 'http://www.w3.org/2000/svg', S = (t, a, x) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (x !== undefined) e.textContent = x; return e; };
const H = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const sg = v => v === null || !Number.isFinite(v) ? '—' : (v > 0.049 ? '+' : v < -0.049 ? '−' : '') + Math.abs(v).toFixed(1), hz = f => f >= 1000 ? (f / 1000).toFixed(f < 10000 ? 1 : 0).replace('.0', '') + 'k' : String(Math.round(f));
const n1 = v => Number.isFinite(v) ? v.toFixed(1).replace('-', '−') : '—';

window.cuTonal = async ({ tracks, song, plain, lib, mount, api, key, slug }) => {
  if (!document.getElementById('tncss')) { const s = H('style'); s.id = 'tncss'; s.textContent = css; document.head.appendChild(s); }
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const el = H('section', 'pay tn'), hd = H('div', 'pyhd'); hd.append(H('span', '', '母带对比'), H('i', '', '仅你可见')); el.append(hd); mount(el);
  const rows = tracks.map((t, i) => ({ t, i, col: COL[i % 8], dash: DASH[Math.floor(i / 8) % 4], on: true, y: null }));
  const o = { ch: 'st', ref: 'avg', match: true, cur: null, cut: [0, 100, 200].includes(st.get('review:tncut')) ? st.get('review:tncut') : 100 };   // cut：这个频率以下先不管（低频多半是伴奏决定的）

  // 先看本机有没有算过：文件名没变就直接用
  await Promise.all(rows.map(async r => { try { r.sv = await song(r.t); const f = String(r.sv.v.audio).split('/').pop(); r.k1 = 'review:tonal1:' + f; r.k2 = 'review:stats:' + f; r.c = st.get(r.k1); r.s = st.get(r.k2); if (!(r.s && Number.isFinite(r.s.i))) r.s = null; } catch (e) { r.bad = 1; } }));
  const done = () => rows.filter(r => r.c && r.s), todo = () => rows.filter(r => !r.bad && !(r.c && r.s));

  // 参考库：挑几首取平均当参考。选了哪几首按项目记本机，曲线按音频文件名存本机（文件名不会变）
  const RK = 'review:tnref:' + slug, LC = new Map(), lk = x => 'review:tonallib1:' + x.file;
  const lc = x => { if (!LC.has(x.file)) { const c = st.get(lk(x)); if (c) LC.set(x.file, c); } return LC.get(x.file); };
  const sv0 = st.get(RK); let refs = ((sv0 && sv0.items) || []).filter(lc); if (refs.length && sv0.on) o.ref = 'lib';
  const keepRef = () => st.set(RK, { on: o.ref === 'lib', items: refs });
  const nameL = x => x.title + (x.artist ? ' · ' + x.artist : '');
  let rlp = null; const rlib = () => window.cuRefLib ? Promise.resolve() : rlp || (rlp = new Promise((ok, no) => { const s = H('script'); s.src = '../reflib.js?v=20261109p'; s.onload = ok; s.onerror = () => { rlp = null; s.remove(); no(new Error('reflib')); }; document.head.append(s); }));

  const go = H('div', 'tngo'), gt = H('span'), gb = H('button', 'dlall'); gb.type = 'button'; go.append(gt, gb); const pr = H('div', 'tnp'), pi = H('i'); pr.append(pi);
  function askUi(msg) { const n = todo().length; if (!n) { go.remove(); return; } gt.textContent = msg || (done().length ? n + ' 首有新版本或还没分析' : n + ' 首'); gb.textContent = '开始分析'; gb.disabled = false; if (!go.parentNode) hd.after(go); }
  gb.onclick = async () => {
    const list = todo(); gb.disabled = true; gb.textContent = '分析中'; go.after(pr); let fail = 0;
    try { await lib(); } catch (e) { pr.remove(); return askUi('没连上网络，再试一次'); }
    for (let i = 0; i < list.length; i++) { const r = list[i]; gt.textContent = (i + 1) + ' / ' + list.length + ' · ' + r.t.title; pi.style.transform = 'scaleX(' + (i + .3) / list.length + ')';
      try { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; let b = await new O(2, 1, SR).decodeAudioData(await plain(r.t, r.sv));
        if (!r.c) { r.c = await analyse(b); st.set(r.k1, r.c); } await rest(); if (!r.s) { r.s = await window.cuStats(b); st.set(r.k2, r.s); } b = null; draw();
      } catch (e) { fail++; }
      pi.style.transform = 'scaleX(' + (i + 1) / list.length + ')'; await rest(); }
    pr.remove(); askUi(fail ? fail + ' 首没分析成' : '');
  };

  // 曲线：选中的声道 − 响度 − 参考
  const base = r => { const g = o.match ? loudOf(r.c, o.cut) : 0; return F.map((_, i) => { const d = o.ch === 'st' ? dB(lin(r.c.m[i]) + lin(r.c.s[i])) : r.c[o.ch][i]; return d === null ? null : d - g; }); };
  function calc() { const D = done(); D.forEach(r => r.b = base(r)); const one = D.find(r => String(r.i) === o.ref), src = o.ref === 'lib' ? refs.map(x => base({ c: lc(x) })) : D.map(r => r.b);
    const ref = F.map((_, i) => { if (one) return one.b[i]; const a = src.map(b => b[i]).filter(v => v !== null); return a.length ? a.reduce((s, v) => s + v, 0) / a.length : null; });
    D.forEach(r => r.d = r.b.map((v, i) => v === null || ref[i] === null ? null : v - ref[i])); return D; }

  let ui = null, W = 0, rng = 10, raf = 0; const HT = 260, PL = 30, PR = 8, PT = 20, PB = 20;
  const X = f => PL + Math.log2(f / 20) / Math.log2(1000) * (W - PL - PR), Y = d => PT + (rng - Math.max(-rng, Math.min(rng, d))) / (2 * rng) * (HT - PT - PB);
  function build() {
    const bar = H('div', 'tnbar'), seg = H('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', '声道');
    [['st', '立体声'], ['m', '中'], ['s', '侧']].forEach(([k, n]) => { const b = H('button', '', n); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', k === o.ch); b.onclick = () => { o.ch = k; seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }; seg.append(b); });
    const mt = H('button', 'tg', '响度对齐'); mt.type = 'button'; mt.setAttribute('aria-pressed', 'true'); mt.onclick = () => { o.match = !o.match; mt.setAttribute('aria-pressed', o.match); draw(); };
    const sel = H('select', 'tnref'); sel.setAttribute('aria-label', '参考'); sel.onchange = () => { if (sel.value === 'pick') { sel.value = o.ref; return pick.open(); } o.ref = sel.value; keepRef(); draw(); };
    const ct = H('div', 'seg cut'); ct.setAttribute('role', 'group'); ct.setAttribute('aria-label', '忽略低频');
    [[0, '全频'], [100, '100+'], [200, '200+']].forEach(([k, n]) => { const b = H('button', '', n); b.type = 'button'; b.title = k ? '忽略 ' + k + ' Hz 以下' : '看全部频率'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', k === o.cut); b.onclick = () => { o.cut = k; st.set('review:tncut', k); ct.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }; ct.append(b); });
    bar.append(seg, mt, ct, sel);
    const w = H('div', 'tnw'), svg = S('svg', { class: 'tnc', tabindex: 0, role: 'img', 'aria-label': '每首歌的频响曲线对比，左右方向键移动读数' }), grid = S('g', {}), lines = S('g', {}), low = S('rect', { class: 'lowx', x: PL, y: PT, width: 0, height: HT - PT - PB }), cx = S('line', { class: 'cx', y1: PT, y2: HT - PB, opacity: 0 }), fq = S('text', { class: 'fq', y: 12, 'text-anchor': 'middle' });
    svg.append(grid, lines, low, cx, fq); w.append(svg); const tb = H('div', 'tnl'); const pick = picker(), ub = H('button', 'tnuse'), ux = H('div', 'tnx'), ui0 = H('div'); ub.type = 'button'; ub.title = '重选'; ub.onclick = () => pick.open(); ui0.append(ub); ux.append(ui0); el.append(bar, ux, pick.el, w, tb);
    ui = { ub, ux, sel, svg, grid, lines, low, cx, fq, tb };
    const at = e => { const x = e.clientX - svg.getBoundingClientRect().left; o.cur = Math.max(0, Math.min(PTS - 2, Math.round((x - PL) / (W - PL - PR) * Math.log2(1000) * 12))); cursor(); }, off = () => { o.cur = null; cursor(); };
    svg.addEventListener('pointerdown', at); svg.addEventListener('pointermove', at); svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') off(); }); svg.addEventListener('blur', off);
    svg.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (e.key === 'Escape') return off(); if (!d) return; e.preventDefault(); o.cur = Math.max(0, Math.min(PTS - 2, (o.cur === null ? 60 : o.cur) + d)); cursor(); });
    new ResizeObserver(() => { const v = svg.clientWidth; if (v && v !== W) { W = v; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + HT); axes(); paint(); cursor(); } }).observe(svg);
    W = svg.clientWidth || 300; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + HT);
  }
  function picker() {
    const box = H('div', 'tnx'), inn = H('div'), f = H('div', 'tnf'), q = H('input'), g = H('select'), ls = H('div', 'tnq'), ft = H('div', 'tnb'), msg = H('span'), no = H('button', 'tg', '取消'), ok = H('button', 'tg', '用作参考');
    q.type = 'search'; q.placeholder = '搜歌名 / 歌手'; q.setAttribute('aria-label', '搜参考库'); g.setAttribute('aria-label', '风格'); no.type = ok.type = 'button'; msg.setAttribute('role', 'status'); f.append(q, g); ft.append(msg, no, ok); inn.append(f, ls, ft); box.append(inn);
    let items = null, on = new Map(), busy = false, run = 0;
    const count = () => { msg.textContent = on.size ? '已选 ' + on.size + ' 首' : ''; ok.disabled = busy || !on.size; ok.setAttribute('aria-pressed', !ok.disabled); };
    const list = () => { ls.replaceChildren(); const w = q.value.trim().toLowerCase(), hit = items.filter(x => (!g.value || x.genre === g.value) && (!w || (x.title + ' ' + (x.artist || '')).toLowerCase().includes(w)));
      if (!hit.length) return ls.append(H('p', '', items.length ? '没有找到' : '参考库是空的'));
      hit.forEach(x => { const b = H('button'), n = H('span', '', x.title); b.type = 'button'; if (x.artist) n.append(H('em', '', x.artist)); b.append(H('i'), n); b.setAttribute('aria-pressed', on.has(x.id));
        b.onclick = () => { if (busy) return; on.has(x.id) ? on.delete(x.id) : on.set(x.id, x); b.setAttribute('aria-pressed', on.has(x.id)); count(); }; ls.append(b); }); };
    q.oninput = g.onchange = () => { if (items) list(); };
    const close = () => { run++; busy = false; box.classList.remove('on'); ui.sel.focus({ preventScroll: true }); };
    no.onclick = close; box.onkeydown = e => { if (e.key === 'Escape') close(); };
    async function open() { if (box.classList.contains('on')) return; const me = ++run; on = new Map(refs.map(x => [x.id, x])); q.value = ''; count(); ls.replaceChildren(H('p', '', '读取中…')); box.classList.add('on');
      try { await rlib(); const a = await window.cuRefLib.list(api, key); if (me !== run) return; items = [...a].sort((x, y) => on.has(y.id) - on.has(x.id));   // 已选的排最前
        const gs = [...new Set(items.map(x => x.genre).filter(Boolean))]; g.replaceChildren(...['', ...gs].map(v => { const n = H('option', '', v || '全部风格'); n.value = v; return n; })); list(); }
      catch (e) { if (me === run) { ls.replaceChildren(H('p', '', '参考库没读到，关掉再试一次')); } } }
    ok.onclick = async () => { const me = ++run, want = [...on.values()], bad = []; busy = true; count();
      for (let i = 0; i < want.length; i++) { const x = want[i]; if (lc(x)) continue; msg.textContent = '分析中 ' + (i + 1) + ' / ' + want.length + ' · ' + x.title;
        try { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = await analyse(await new O(2, 1, SR).decodeAudioData(await window.cuRefLib.open(api, key, x))); LC.set(x.file, c); st.set(lk(x), c); } catch (e) { bad.push(x); }
        if (me !== run) return; }   // 中途取消：已算好的留着，参考不变
      busy = false; count(); if (bad.length) { msg.textContent = bad.length + ' 首没分析成：' + bad.map(x => x.title).join('、'); return; }   // 少一首平均就不一样，不悄悄略过
      refs = want.map(({ id, file, title, artist }) => ({ id, file, title, artist })); o.ref = 'lib'; keepRef(); close(); draw(); };
    return { el: box, open };
  }
  function axes() { const g = ui.grid; g.replaceChildren(); const step = rng <= 6 ? 3 : 5; const lw = o.cut ? X(o.cut) - PL : 0; ui.low.setAttribute('width', lw); ui.low.style.width = lw + 'px';
    for (let d = -rng; d <= rng; d += step) { g.append(S('line', { class: d ? 'g' : 'g0', x1: PL, x2: W - PR, y1: Y(d), y2: Y(d) }), S('text', { x: PL - 6, y: Y(d) + 4, 'text-anchor': 'end' }, d > 0 ? '+' + d : String(d).replace('-', '−'))); }
    [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].forEach(f => { g.append(S('line', { class: 'g', x1: X(f), x2: X(f), y1: PT, y2: HT - PB })); if (f !== 10000 || X(20000) - X(10000) > 44) g.append(S('text', { x: X(f), y: HT - 5, 'text-anchor': f === 20000 ? 'end' : 'middle' }, hz(f))); }); }
  function paint() { done().forEach(r => { if (!r.y || !r.p) return; let p = '', up = true; for (let i = 0; i < PTS - 1; i++) { if (r.y[i] === null) { up = true; continue; } p += (up ? 'M' : 'L') + X(F[i]).toFixed(1) + ' ' + Y(r.y[i]).toFixed(1); up = false; } r.p.setAttribute('d', p); }); }
  const LO = () => F.findIndex(f => f >= (o.cut || 40)), HI = F.findIndex(f => f >= 12500);   // 两头极低极高不拿来判断偏差
  function table() { const tb = ui.tb; tb.replaceChildren(); const h = H('div', 'tnr tnh'); ui.vh = H('span'); h.append(H('span'), H('span'), ui.vh, H('span', '', '整体'), H('span', '', '短时'), H('span', '', '真峰值')); tb.append(h);
    done().forEach(r => { const b = H('button', 'tnr'); b.type = 'button'; b.setAttribute('aria-pressed', r.on); const k = S('svg', { viewBox: '0 0 22 10', 'aria-hidden': 'true' }); k.append(S('line', { x1: 1, x2: 21, y1: 5, y2: 5, stroke: r.col, 'stroke-width': 2.5, 'stroke-dasharray': r.dash }));
      const nm = H('span', 'nm', r.t.title); nm.title = r.t.title + ' · ' + r.sv.v.ver; r.v = H('span'); const tp = H('span', r.s.tp > -0.1 ? 'hotv' : '', n1(r.s.tp)); b.append(k, nm, r.v, H('span', '', n1(r.s.i)), H('span', '', n1(r.s.stMax)), tp);
      b.onclick = () => { r.on = !r.on; b.setAttribute('aria-pressed', r.on); r.p.classList.toggle('off', !r.on); };
      b.onpointerenter = e => { if (e.pointerType === 'mouse' && r.on) { r.p.classList.add('hot'); ui.lines.classList.add('dimm'); } }; b.onpointerleave = () => { r.p.classList.remove('hot'); ui.lines.classList.remove('dimm'); };
      tb.append(b); }); }
  function cursor() { if (!ui || !ui.vh) return; const c = o.cur; ui.cx.setAttribute('opacity', c === null ? 0 : 1); ui.fq.textContent = c === null ? '' : hz(F[c]) + ' Hz';
    if (c !== null) { const x = X(F[c]); ui.cx.setAttribute('x1', x); ui.cx.setAttribute('x2', x); ui.fq.setAttribute('x', Math.max(PL + 20, Math.min(W - 30, x))); }
    ui.vh.textContent = c === null ? '偏差最大' : hz(F[c]) + ' Hz';
    done().forEach(r => { if (!r.v) return; r.v.replaceChildren(); if (c !== null) { r.v.textContent = sg(r.d[c]); return; }
      let m = null; for (let i = LO(); i < HI; i++) if (r.d[i] !== null && (m === null || Math.abs(r.d[i]) > Math.abs(r.d[m]))) m = i;
      if (m === null || Math.abs(r.d[m]) < .05) { r.v.textContent = '—'; return; } r.v.append(sg(r.d[m]) + ' ', H('em', '', hz(F[m]))); }); }
  function draw() { const D = calc(); if (D.length < 2) return; if (!ui) build();
    const s = ui.sel, opts = [['avg', '参考：整张平均'], ...(refs.length ? [['lib', refs.length > 1 ? '参考：库里 ' + refs.length + ' 首平均' : '参考：' + refs[0].title]] : []), ['pick', refs.length ? '重选参考库…' : '从参考库选…'], ...D.map(r => [String(r.i), '参考：' + r.t.title])]; s.replaceChildren(...opts.map(([v, n]) => { const x = H('option', '', n); x.value = v; return x; })); s.value = o.ref; const lb = o.ref === 'lib'; ui.ux.classList.toggle('on', lb); if (lb) ui.ub.textContent = refs.map(nameL).join('，');
    let mx = 0; D.forEach(r => { for (let i = LO(); i < HI; i++) mx = Math.max(mx, Math.abs(r.d[i] || 0)); }); rng = mx > 10 ? (mx > 15 ? 20 : 15) : 10; axes();
    D.forEach(r => { if (!r.p) { r.p = S('path', { class: 'ln' + (r.on ? '' : ' off'), stroke: r.col, 'stroke-dasharray': r.dash }); ui.lines.append(r.p); } });
    if (ui.n !== D.length) { table(); ui.n = D.length; } cursor();
    cancelAnimationFrame(raf); const from = D.map(r => r.y ? r.y.slice() : r.d.map(v => v === null ? null : 0)), t0 = performance.now();   // 切换时曲线滑过去，不跳
    const step = t => { const k = calm ? 1 : Math.min(1, Math.max(0, (t - t0) / 320)), q = 1 - (1 - k) ** 3; D.forEach((r, a) => r.y = r.d.map((v, i) => v === null ? null : from[a][i] === null ? v : from[a][i] + (v - from[a][i]) * q)); paint(); if (k < 1) raf = requestAnimationFrame(step); };
    if (calm || document.hidden) step(t0 + 999); else raf = requestAnimationFrame(step); }
  askUi(); draw();
};
})();
