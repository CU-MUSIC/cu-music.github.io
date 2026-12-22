// 播放响度：审听页（player.js）和项目页底部播放条（ep/）共用
//   项目设置 loud：''=默认 -14 LUFS；'off'=原始响度；'min'=对齐最小声的版本；数字字符串=目标 LUFS（-24 到 -5）
//   放大时后面接一个前瞻限幅器，真峰值不超过 -1 dBTP；没有放大就完全不动声音
(() => {
if (window.cuLoud) return;
const DEF = -14, CEIL = -1;
const parse = v => { v = v == null ? '' : String(v); if (v === 'off') return { m: '', t: DEF }; if (v === 'min') return { m: 'min', t: DEF };
  const n = v === '' ? NaN : +v; return { m: 'lufs', t: n >= -24 && n <= -5 ? n : DEF }; };
// 要加减多少 dB；还不知道响度就先不动。放大上限：-14 时 12 dB（和以前一样），目标更高时跟着放宽
const gain = (target, l) => target == null || !Number.isFinite(l) ? 0 : Math.max(-24, Math.min(12 + Math.max(0, target - DEF), target - l));
const lin = db => Math.pow(10, db / 20);
// 限幅器：4 倍过采样测真峰值 → 2 毫秒前瞻窗里取最小增益 → 滑动平均（峰值到来前已经降到位）→ 约 80 毫秒恢复
const SRC = `
registerProcessor('cu-lim', class extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'ceil', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' }]; }
  constructor() { super();
    const T = 12, L = this.L = Math.round(sampleRate * .002); this.T = T; this.W = L + T;
    this.fir = [1, 2, 3].map(p => { const h = [], c = T / 2 - 1 + p / 4; let s = 0; for (let i = 0; i < T; i++) { const x = i - c, w = .5 + .5 * Math.cos(Math.PI * x / (T / 2 + .5)), v = (Math.abs(x) < 1e-9 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)) * w; h.push(v); s += v; } return h.map(v => v / s); });
    this.N = 4096; this.D = L - 1 + T; this.b = [new Float32Array(this.N), new Float32Array(this.N)]; this.rq = new Float64Array(this.N).fill(1); this.ev = new Float64Array(this.N).fill(1);
    this.qi = new Float64Array(this.N); this.qh = 0; this.qt = 0; this.n = 0; this.env = 1; this.sum = L; this.rel = 1 - Math.exp(-1 / (sampleRate * .08)); }
  process(I, O, P) {
    const i = I[0], o = O[0], F = o[0].length, M = this.N - 1, c = P.ceil[0], b = this.b, rq = this.rq, ev = this.ev, L = this.L;
    for (let k = 0; k < F; k++) { const n = this.n; let pk = 0;
      for (let ch = 0; ch < 2; ch++) { const s = i.length ? (i[ch] || i[0])[k] : 0, B = b[ch]; B[n & M] = s;
        if (c > 0) { let v = Math.abs(s); if (v > pk) pk = v;
          for (let p = 0; p < 3; p++) { const h = this.fir[p]; let y = 0; for (let j = 0; j < 12; j++) y += h[j] * B[(n - 11 + j) & M]; v = Math.abs(y); if (v > pk) pk = v; } } }
      const r = c > 0 && pk > c ? c / pk : 1; rq[n & M] = r;
      while (this.qt > this.qh && rq[this.qi[(this.qt - 1) & M] & M] >= r) this.qt--;
      this.qi[this.qt++ & M] = n; while (this.qi[this.qh & M] <= n - this.W) this.qh++;
      const g = rq[this.qi[this.qh & M] & M]; this.env = g < this.env ? g : this.env + (g - this.env) * this.rel; if (this.env > .999999) this.env = 1;
      this.sum += this.env - ev[(n - L) & M]; ev[n & M] = this.env; if (this.env === 1 && g === 1 && (n & 1023) === 0) { let s = 0; for (let j = 0; j < L; j++) s += ev[(n - j) & M]; this.sum = s; }
      const a = Math.min(1, this.sum / L); const G = a > .9999999 ? 1 : a;
      for (let ch = 0; ch < o.length; ch++) o[ch][k] = b[ch & 1][(n - this.D) & M] * G;
      this.n = n + 1; }
    return true; } });`;
// 建一条输出：input 接进来的声音 → 限幅 → 喇叭。ready 之前 / 浏览器不支持时 ok 是 false，这时不能放大超过峰值余量（见 cap）
function out(ctx, onready) {
  const input = ctx.createGain(); input.connect(ctx.destination);
  const o = { input, ok: false, node: null, boost(on) { if (o.node) o.node.parameters.get('ceil').value = on ? lin(CEIL) : 0; } };
  o.ready = (async () => { try {
    if (!ctx.audioWorklet) return false;
    const u = URL.createObjectURL(new Blob([SRC], { type: 'text/javascript' })); await ctx.audioWorklet.addModule(u); URL.revokeObjectURL(u);
    o.node = new AudioWorkletNode(ctx, 'cu-lim', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit' });
    input.disconnect(); input.connect(o.node); o.node.connect(ctx.destination); o.ok = true; onready && onready(); return true;
  } catch (e) { return false; } })();
  return o;
}
// 没有限幅器时的安全上限：放大后真峰值不超过 -1；峰值还不知道就先不放大
const cap = (db, tp) => db <= 0 ? db : Number.isFinite(tp) ? Math.min(db, Math.max(0, CEIL - tp)) : 0;
// 项目设置改了：同一浏览器里开着的其他页面（外壳里预载的歌、项目页）马上跟着变
let bc = null; try { bc = new BroadcastChannel('cu-proj-loud'); } catch (e) {}
const subs = []; if (bc) bc.onmessage = e => { const d = e.data || {}; if (d.slug) subs.forEach(f => f(d.slug, d.loud || '')); };
window.cuLoud = { parse, gain, lin, out, cap, CEIL,
  text: v => { const p = parse(v); return !p.m ? '原始响度' : p.m === 'min' ? '对齐最小声' : p.t + ' LUFS'; },
  onset: f => subs.push(f), tell: (slug, loud) => { subs.forEach(f => f(slug, loud || '')); try { bc && bc.postMessage({ slug, loud: loud || '' }); } catch (e) {} } };
})();
