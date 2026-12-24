// Auto Level 核心算法：切段 → 每段算 LUFS → 增益 → 限峰（和混音助理 SOP 步骤 2 + 8 同一套）。
// 预设页（chefdao/preset/）和助理工作台的「压缩包出 Demo」共用这一份，改算法只改这里。
(() => {
'use strict';
const tick = () => new Promise(r => setTimeout(r, 0));
const GATE_DB = -50, MIN_GAP = 0.5, PAD_SAFE = 0.05, MIN_PHRASE = 0.35, FADE = 0.01, RAMP = 0.02;
const CEIL = Math.pow(10, -1 / 20), MAX_GAIN = 30;
const TARGET = { LV: -23, BV: -23, INST: -20 };   // 伴奏比人声大 3 dB；和声再按 -6 / -9 / -12 整体压

// ── 核心：切段 → 每段算 LUFS → 增益 → 限峰（和混音助理 SOP 步骤 2 + 8 同一套） ──
function biquad(type, fc, G, Q, fs) {
  const A = Math.pow(10, G / 40), w = 2 * Math.PI * fc / fs, c = Math.cos(w), al = Math.sin(w) / (2 * Q), sA = 2 * Math.sqrt(A) * al;
  let b0, b1, b2, a0, a1, a2;
  if (type === 'shelf') { b0 = A * ((A + 1) + (A - 1) * c + sA); b1 = -2 * A * ((A - 1) + (A + 1) * c); b2 = A * ((A + 1) + (A - 1) * c - sA); a0 = (A + 1) - (A - 1) * c + sA; a1 = 2 * ((A - 1) - (A + 1) * c); a2 = (A + 1) - (A - 1) * c - sA; }
  else { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
function filt(x, k) {
  const [b0, b1, b2, a1, a2] = k, y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
// K 计权后每 100ms 一格的能量（各声道相加），任意区间的门限 LUFS 都从这里拼
function hopEnergy(kw, fs) {
  const hop = Math.round(fs * .1), n = kw[0].length, segs = Math.ceil(n / hop), E = new Float64Array(segs);
  for (let s = 0; s < segs; s++) { let sum = 0; const a = s * hop, b = Math.min(n, a + hop); for (const d of kw) { let m = 0; for (let j = a; j < b; j++) m += d[j] * d[j]; sum += m / (b - a); } E[s] = sum; }
  return { E, hop };
}
const L = x => -0.691 + 10 * Math.log10(x);
function gatedLufs(E, a, b) {   // 第 a..b 格（100ms 一格），400ms 块 75% 重叠；不够 400ms 就整段算一块
  const z = [];
  if (b - a < 4) { let s = 0; for (let i = a; i < b; i++) s += E[i]; z.push(s / Math.max(1, b - a)); }
  else for (let i = a; i + 4 <= b; i++) z.push((E[i] + E[i + 1] + E[i + 2] + E[i + 3]) / 4);
  const g1 = z.filter(x => x > 0 && L(x) > -70); if (!g1.length) return -Infinity;
  const rel = L(g1.reduce((p, q) => p + q, 0) / g1.length) - 10, g2 = g1.filter(x => L(x) > rel);
  return L(g2.reduce((p, q) => p + q, 0) / g2.length);
}
async function level(au, role, onp) {
  const { sr: fs, ch, n } = au, raw = au.data, tgt = TARGET[role];
  const s1 = biquad('shelf', 1681.974450955533, 3.999843853973347, .7071752369554196, fs), s2 = biquad('hp', 38.13547087602444, 0, .5003270373238773, fs);
  const kw = []; for (const d of raw) { kw.push(filt(filt(d, s1), s2)); await tick(); }
  onp(.3);
  const { E, hop } = hopEnergy(kw, fs); kw.length = 0;
  const out = raw.map(() => new Float32Array(n));
  const peakOf = (a, b) => { let p = 0; for (const d of raw) for (let i = a; i < b; i++) { const v = d[i] < 0 ? -d[i] : d[i]; if (v > p) p = v; } return p; };

  // 伴奏：整轨一个增益
  if (role === 'INST') {
    const lu = gatedLufs(E, 0, E.length); if (!Number.isFinite(lu)) throw new Error('silent');
    let g = Math.pow(10, (tgt - lu) / 20), limited = 0; const pk = peakOf(0, n);
    if (pk * g > CEIL) { g = CEIL / pk; limited = 1; }
    for (let c = 0; c < ch; c++) { const s = raw[c], d = out[c]; for (let i = 0; i < n; i++) d[i] = s[i] * g; }
    onp(1);
    return { data: out, lufs: lu + 20 * Math.log10(g), segs: 1, limited, cuts: [], segsAt: [], curve: [[0, n / fs, g]] };
  }

  // ── 人声 ──
  // 1) 10ms 包络（dB）+ 底噪（最安静的 10% 处）。门限跟着底噪走：家录底噪高、棚录底噪低，都切得开
  const w = Math.max(1, Math.round(fs * .01)), nw = Math.ceil(n / w), env = new Float32Array(nw);
  for (let k = 0; k < nw; k++) { const a = k * w, b = Math.min(n, a + w); let p = 0; for (const d of raw) for (let i = a; i < b; i++) { const v = d[i] < 0 ? -d[i] : d[i]; if (v > p) p = v; } env[k] = p > 0 ? 20 * Math.log10(p) : -150; }
  const live = Float32Array.from(env.filter(x => x > -140)).sort();
  const floor = live.length ? live[Math.floor(live.length * .1)] : -90;
  const open = Math.min(GATE_DB + 10, Math.max(GATE_DB - 10, floor + 15));   // 有声：底噪上 15 dB（夹在 -60…-40）
  const close = Math.min(open - 6, floor + 6);                                // 尾音收干净：回到底噪上 6 dB 以内
  // 2) 有声区间；空档不到 MIN_GAP 的并成一段
  const gapW = Math.round(MIN_GAP / .01), padW = Math.max(1, Math.round(PAD_SAFE / .01)), quietW = 5;
  let runs = [];
  for (let k = 0; k < nw;) { if (env[k] <= open) { k++; continue; } let e = k; while (e < nw && env[e] > open) e++; runs.push([k, e]); k = e; }
  const mg = []; for (const r of runs) { const l = mg[mg.length - 1]; if (l && r[0] - l[1] < gapW) l[1] = r[1]; else mg.push([...r]); }
  runs = mg;
  if (!runs.length) throw new Error('silent');
  onp(.4);
  // 3) 找断点：从声音往外走，直到连续 50ms 回到 close 以下才算真的停了（尾音、气口、齿音尾巴都留着）。
  //    两段之间如果一直没安静下来，就不静音，在这段空档里最安静的 10ms 处换增益（连接点）
  const tailEnd = (k, lim) => { let q = 0; for (; k < lim; k++) { if (env[k] < close) { if (++q >= quietW) return k - quietW + 1; } else q = 0; } return -1; };
  const headStart = (k, lim) => { let q = 0; for (k--; k >= lim; k--) { if (env[k] < close) { if (++q >= quietW) return k + quietW; } else q = 0; } return -1; };
  const S = runs.map(r => ({ a: r[0], b: r[1], act: r[1] - r[0], jl: false, jr: false }));
  { const h = headStart(S[0].a, 0); S[0].a = Math.max(0, (h < 0 ? 0 : h) - padW); }
  { const L1 = S[S.length - 1], t = tailEnd(L1.b, nw); L1.b = Math.min(nw, (t < 0 ? nw : t) + padW); }
  for (let i = 0; i + 1 < S.length; i++) {
    const A = S[i], B = S[i + 1], ae = A.b, bs = B.a, te = tailEnd(ae, bs), hs = headStart(bs, ae);
    if (te >= 0 && hs >= 0 && te + 2 * padW <= hs) { A.b = te + padW; B.a = hs - padW; }
    else { let m = ae, mv = Infinity; for (let k = ae; k < bs; k++) if (env[k] < mv) { mv = env[k]; m = k; } A.b = B.a = m; A.jr = B.jl = true; }
  }
  onp(.5);
  // 4) 每段算 LUFS → 增益。太短的碎片（单独一声呼吸、喷麦、咔哒）不自己拉，跟最近的正常段用同一个增益
  const gmax = Math.pow(10, MAX_GAIN / 20), FRAG = Math.round(MIN_PHRASE / .01);
  for (const s of S) {
    const a = s.a * w, b = Math.min(n, s.b * w);
    s.lu = gatedLufs(E, Math.floor(a / hop), Math.max(Math.floor(a / hop) + 1, Math.ceil(b / hop)));
    s.frag = s.act < FRAG || !Number.isFinite(s.lu) || s.lu < -70;
    s.pk = peakOf(a, b);
  }
  const real = S.filter(s => !s.frag);
  for (const s of real) s.g = Math.min(gmax, Math.pow(10, (tgt - s.lu) / 20));   // 正常段先算完：排在前面的碎片要借后面段的增益
  for (const s of S) {
    if (!s.frag) continue;
    if (real.length) { const c = (s.a + s.b) / 2; s.g = real.reduce((x, y) => Math.abs((y.a + y.b) / 2 - c) < Math.abs((x.a + x.b) / 2 - c) ? y : x).g; }
    else s.g = Number.isFinite(s.lu) && s.lu > -70 ? Math.min(Math.pow(10, 12 / 20), Math.pow(10, (tgt - s.lu) / 20)) : 1;
  }
  let limited = 0;
  for (const s of S) if (s.pk * s.g > CEIL) {
    // 碎片拉了会顶到限峰 = 很尖的短促声（咔哒、喷麦、碰麦），不放大，保持原样并标成待听
    if (s.frag) { s.g = Math.min(1, CEIL / s.pk); s.click = true; } else { s.g = CEIL / s.pk; limited++; }
  }
  // 5) 写出：静音断点 10ms 淡入淡出；连接点 40ms 增益渐变
  const fd = Math.max(1, Math.round(FADE * fs)), rp = Math.max(1, Math.round(RAMP * fs));
  for (let si = 0; si < S.length; si++) {
    const s = S[si], a = s.a * w, b = Math.min(n, s.b * w), f = Math.min(fd, (b - a) >> 1);
    for (let c = 0; c < ch; c++) {
      const src = raw[c], d = out[c];
      for (let i = a; i < b; i++) { let k = s.g; if (!s.jl && i - a < f) k *= (i - a) / f; else if (!s.jr && b - 1 - i < f) k *= (b - 1 - i) / f; d[i] = src[i] * k; }
    }
    if (si % 8 === 0) { onp(.5 + .4 * si / S.length); await tick(); }
  }
  for (let i = 0; i + 1 < S.length; i++) if (S[i].jr) {
    const m = S[i].b * w, g0 = S[i].g, g1 = S[i + 1].g, a = Math.max(0, m - rp), b = Math.min(n, m + rp);
    for (let c = 0; c < ch; c++) { const src = raw[c], d = out[c]; for (let j = a; j < b; j++) d[j] = src[j] * (g0 + (g1 - g0) * (j - a) / (b - a)); }
  }
  // 6) 断点检查：每个断点看两件事 ——
  //    静音断点：切下去那一刻原声还有多响（高过底噪 12 dB = 可能切到字）；处理后边缘有没有跳变
  //    连接点：两边增益差多少（>6 dB 且那里不安静 = 可能听得出音量跳）
  const cuts = [], lvl = k => env[Math.max(0, Math.min(nw - 1, k))];
  const jump = i => { let mx = 0; for (const d of out) { const x = Math.abs(d[i] - (d[i - 1] || 0)); if (x > mx) mx = x; } return mx; };
  for (let i = 0; i < S.length; i++) {
    const s = S[i];
    if (!s.jl) { const k = s.a, r = lvl(k) > close + 6 || (s.a * w > 0 && jump(s.a * w + 1) > .05); cuts.push({ t: s.a * w / fs, kind: 'in', risk: r || !!s.click, why: s.click ? '短促声' : r ? '入点有声' : '' }); }
    if (!s.jr) { const k = s.b - 1, r = lvl(k) > close + 6 || (s.b * w < n && jump(Math.min(n - 1, s.b * w - 1)) > .05); cuts.push({ t: Math.min(n, s.b * w) / fs, kind: 'out', risk: r || !!s.click, why: s.click ? '短促声' : r ? '出点有声' : '' }); }
    else { const d = Math.abs(20 * Math.log10(S[i + 1].g / s.g)), r = d > 6 && lvl(s.b) > close + 6; cuts.push({ t: s.b * w / fs, kind: 'join', risk: r, why: r ? `跳 ${d.toFixed(0)} dB` : '', db: d }); }
  }
  // 头尾两个（文件开头、文件结尾）不算断点
  // 很短的一段（< 0.3 秒）入点出点挨在一起，合成一个标记
  for (let i = cuts.length - 2; i >= 0; i--) if (cuts[i].kind === 'in' && cuts[i + 1].kind === 'out' && cuts[i + 1].t - cuts[i].t < .3) {
    const a = cuts[i], b = cuts[i + 1]; cuts.splice(i, 2, { t: (a.t + b.t) / 2, kind: 'frag', risk: a.risk || b.risk, why: a.why || b.why || '短段' });
  }
  const inner = cuts.filter(c => c.t > 0.001 && c.t < n / fs - 0.001);
  let eSum = 0, eLen = 0;
  for (const s of real) { const got = s.lu + 20 * Math.log10(s.g), dur = s.b - s.a; eSum += Math.pow(10, got / 10) * dur; eLen += dur; }
  onp(1);
  return { data: out, lufs: eLen ? 10 * Math.log10(eSum / eLen) : tgt, segs: real.length, frags: S.length - real.length, limited, cuts: inner, floor, segsAt: S.map(s => [s.a * w / fs, Math.min(n, s.b * w) / fs, s.frag]), curve: S.map(s => [s.a * w / fs, Math.min(n, s.b * w) / fs, s.g]) };
}

// ── 读文件：WAV / AIFF 自己解析（保留原采样率和长度，拖回去对得上）；其他格式交给浏览器 ──
function parseHeader(buf, size) {
  const v = new DataView(buf), id = o => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
  if (buf.byteLength < 12) return null;
  if (id(0) === 'RIFF' && id(8) === 'WAVE') {
    let o = 12, fmt = null;
    while (o + 8 <= buf.byteLength) {
      const c = id(o), len = v.getUint32(o + 4, true);
      if (c === 'fmt ') {
        let tag = v.getUint16(o + 8, true); const bits = v.getUint16(o + 22, true);
        if (tag === 0xFFFE) tag = v.getUint16(o + 32, true);
        fmt = { kind: 'wav', tag, ch: v.getUint16(o + 10, true), sr: v.getUint32(o + 12, true), bits };
      } else if (c === 'data' && fmt) {
        const bytes = Math.min(len, size - o - 8);
        return { ...fmt, off: o + 8, bytes, frames: Math.floor(bytes / (fmt.ch * fmt.bits / 8)) };
      }
      o += 8 + len + (len & 1);
    }
    return null;
  }
  if (id(0) === 'FORM' && (id(8) === 'AIFF' || id(8) === 'AIFC')) {
    let o = 12, comm = null;
    while (o + 8 <= buf.byteLength) {
      const c = id(o), len = v.getUint32(o + 4);
      if (c === 'COMM') {
        const e = v.getUint16(o + 16) & 0x7fff, hi = v.getUint32(o + 18), lo = v.getUint32(o + 22);
        const sr = Math.round(hi * Math.pow(2, e - 16383 - 31) + lo * Math.pow(2, e - 16383 - 63));
        const comp = id(8) === 'AIFC' && len >= 22 ? id(o + 26) : 'NONE';
        comm = { kind: 'aif', ch: v.getUint16(o + 8), frames: v.getUint32(o + 10), bits: v.getUint16(o + 14), sr, le: comp === 'sowt', comp };
      } else if (c === 'SSND' && comm) {
        const off = o + 16 + v.getUint32(o + 8);
        return { ...comm, off, bytes: comm.frames * comm.ch * comm.bits / 8 };
      }
      o += 8 + len + (len & 1);
    }
  }
  return null;
}
// 坏采样点（非数值 / 离谱的大数）清成 0：滤波器只要吃到一个，后面整段都会变成静音
function clean(au) {
  let bad = 0;
  for (const d of au.data) for (let i = 0; i < d.length; i++) if (!(d[i] > -16 && d[i] < 16)) { d[i] = 0; bad++; }
  au.bad = bad; return au;
}

async function decode(file) {
  const head = await file.slice(0, 1 << 16).arrayBuffer(), h = parseHeader(head, file.size);
  if (h && (h.kind === 'wav' ? (h.tag === 1 || h.tag === 3) : (h.comp === 'NONE' || h.comp === 'sowt'))) {
    const buf = await file.slice(h.off, h.off + h.bytes).arrayBuffer(), v = new DataView(buf);
    const B = h.bits / 8, ch = h.ch, n = Math.floor(buf.byteLength / (B * ch)), le = h.kind === 'wav' || h.le, float = h.kind === 'wav' && h.tag === 3;
    const data = Array.from({ length: ch }, () => new Float32Array(n));
    for (let i = 0, o = 0; i < n; i++) for (let c = 0; c < ch; c++, o += B) {
      let x;
      if (float) x = B === 4 ? v.getFloat32(o, true) : v.getFloat64(o, true);
      else if (B === 2) x = v.getInt16(o, le) / 32768;
      else if (B === 3) { const b0 = v.getUint8(o), b1 = v.getUint8(o + 1), b2 = v.getUint8(o + 2); let s = le ? (b2 << 16) | (b1 << 8) | b0 : (b0 << 16) | (b1 << 8) | b2; if (s & 0x800000) s -= 0x1000000; x = s / 8388608; }
      else if (B === 4) x = v.getInt32(o, le) / 2147483648;
      else if (B === 1) x = (v.getUint8(o) - 128) / 128;
      else throw new Error('fmt');
      data[c][i] = x;
    }
    return clean({ sr: h.sr, ch, n, data });
  }
  // 其他格式：浏览器解码（会按浏览器采样率重采样）
  const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) throw new Error('fmt');
  const ctx = new Ctx();
  try {
    const ab = await ctx.decodeAudioData(await file.arrayBuffer());
    return clean({ sr: ab.sampleRate, ch: ab.numberOfChannels, n: ab.length, data: Array.from({ length: ab.numberOfChannels }, (_, i) => ab.getChannelData(i)) });
  } catch { throw new Error('fmt'); } finally { ctx.close?.(); }
}


const dbl = d => Math.pow(10, d / 20);
const BV_PAN = 0.5, PAIR_SIM = 0.7;   // 成对和声试听时左右各 50；有声位置重合 70% 以上算一对

// ── 按文件名认角色 / 左右 / 和声配对 / 声像 ──
function guess(name) {
  const n = name.toLowerCase().replace(/\.[^.]+$/, '');
  if (/(^|[^a-z])(bv|bgv|bvs|backing|back|harm|harmony|double|dbl|dub|adlib|ad[\s_-]?lib|hype|stack|oct)([^a-z]|$)|和声|叠|垫|辅唱/.test(n)) return 'BV';
  if (/(^|[^a-z])(inst|instrumental|beat|beats|karaoke|2trk|2mix|伴奏)([^a-z]|$)|伴奏|^beat/.test(n)) return 'INST';
  if (/(^|[^a-z])(lv|lead|main|vox|vocal|vocals|voc|verse|hook|chorus)([^a-z]|$)|主唱|主人声|人声|主歌/.test(n)) return 'LV';
  return '';
}

const sideHint = name => { const n = name.replace(/\.[^.]+$/, ''); return /(^|[\s_\-(.])(l|left|左)([\s_\-).]|$)/i.test(n) ? -1 : /(^|[\s_\-(.])(r|right|右)([\s_\-).]|$)/i.test(n) ? 1 : 0; };
function activity(t) {
  const { data, sr, n } = t.res, w = Math.round(sr * .05), nw = Math.ceil(n / w), a = new Uint8Array(nw), thr = dbl(-50);
  for (let k = 0; k < nw; k++) { let p = 0; for (const d of data) for (let i = k * w, e = Math.min(n, i + w); i < e; i += 2) { const v = d[i] < 0 ? -d[i] : d[i]; if (v > p) p = v; } a[k] = p > thr ? 1 : 0; }
  return a;
}
function pairBV(list) {
  list.forEach(t => { t.pan = 0; t.mate = null; });
  const bv = list.filter(t => t.role === 'BV'); if (bv.length < 2) return;
  const acts = bv.map(activity), cand = [];
  for (let i = 0; i < bv.length; i++) for (let j = i + 1; j < bv.length; j++) {
    const a = acts[i], b = acts[j], N = Math.max(a.length, b.length); let both = 0, any = 0;
    for (let k = 0; k < N; k++) { const x = a[k] || 0, y = b[k] || 0; both += x & y; any += x | y; }
    const sim = any ? both / any : 0; if (sim >= PAIR_SIM) cand.push([sim, i, j]);
  }
  cand.sort((x, y) => y[0] - x[0]);
  const used = new Set();
  for (const [, i, j] of cand) {
    if (used.has(i) || used.has(j)) continue; used.add(i); used.add(j);
    const A = bv[i], C = bv[j], hA = sideHint(A.file.name), hC = sideHint(C.file.name);
    A.pan = (hA ? hA < 0 : hC ? hC > 0 : true) ? -BV_PAN : BV_PAN; C.pan = -A.pan; A.mate = C; C.mate = A;
  }
}

function panGains(p, ch) {   // -3 dB 补偿声像律（同 Logic 默认，居中 = 原音量）
  const th = (p + 1) * Math.PI / 4, l = Math.SQRT2 * Math.cos(th), r = Math.SQRT2 * Math.sin(th);
  return ch === 1 ? [l, r] : [Math.min(1, l), Math.min(1, r)];
}


// ── 假立体声 → 单声道 ──
const FAKE_ST = -50;                  // 左右相减比相加小 50 dB 以上 = 假立体声 → 转单声道
function monoize(au) {
  if (au.ch !== 2) return false;
  const [L, R] = au.data; let d = 0, s = 0;
  for (let i = 0; i < au.n; i += 2) { const a = L[i], b = R[i]; d += (a - b) * (a - b); s += (a + b) * (a + b); }
  if (!s || 10 * Math.log10(d / s + 1e-30) > FAKE_ST) return false;
  const M = new Float32Array(au.n); for (let i = 0; i < au.n; i++) M[i] = (L[i] + R[i]) * .5;
  au.data = [M]; au.ch = 1; return true;
}

window.AL = { TARGET, level, decode, parseHeader, biquad, filt, hopEnergy, gatedLufs, tick, dbl, guess, sideHint, pairBV, panGains, activity, monoize };
})();
