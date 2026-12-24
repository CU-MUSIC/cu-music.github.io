// 助理工作台：压缩包 → 解压 → Auto Level 平衡每条分轨 → 混成 Demo → 新建项目并上传
// 算法全部来自 /chefdao/preset/engine.js（和 Auto Level 页同一份），这里只负责解压、认角色、混音、上传
//   const z = await cuDemo.open(file)                       → { title, tracks: [{ name, role, file }] }
//   const r = await cuDemo.run(z, { api, tok, step, bar })   → { slug, project, title, pass, url }
(() => {
const BV_DB = -9;                                   // 和声整体压低（同 Auto Level 页默认）
const AUDIO = /\.(wav|wave|aif|aiff|mp3|m4a|flac|ogg)$/i;
const TRIAL_CEIL = Math.pow(10, -1 / 20);           // 混完峰值超过 -1 dBFS 就整体压下来

// ── 读 zip：中央目录 + 浏览器自带的 deflate-raw 解压（不引第三方库） ──
async function unzip(file) {
  const buf = await file.arrayBuffer(), v = new DataView(buf), u = new Uint8Array(buf), dec = new TextDecoder();
  let e = -1; for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('这不是 zip 压缩包（rar / 7z 请先在电脑上改成 zip）');
  const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true); const out = [];
  for (let k = 0; k < n; k++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const flag = v.getUint16(p + 8, true), method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    const name = dec.decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    if (name.endsWith('/') || /(^|\/)(__MACOSX|\.DS_Store)(\/|$)|(^|\/)\._/.test(name) || !AUDIO.test(name)) continue;
    if (flag & 1) throw new Error('压缩包有密码，先解开密码');
    const ho = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), raw = u.subarray(ho, ho + csize);
    let data;
    if (method === 0) data = raw;
    else if (method === 8) { if (!window.DecompressionStream) throw new Error('这个浏览器不能解压，换 Safari / Chrome 新版'); data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
    else throw new Error('压缩方式不支持，请用系统自带「压缩」重新打 zip');
    out.push({ path: name, file: new File([data], name.split('/').pop(), { type: 'application/octet-stream' }) });
  }
  return out;
}

// 压缩包名当歌名：去掉 .zip、「(1)」「 2」这类重复下载的尾巴
const titleOf = n => n.replace(/\.zip$/i, '').replace(/\s*[\(（]\d+[\)）]\s*$/, '').replace(/[\u0000-\u001f\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);

async function open(file, client) {
  const AL = window.AL; if (!AL) throw new Error('算法没加载出来，刷新再试');
  const list = await unzip(file); if (!list.length) throw new Error('压缩包里没找到音频（wav / aif / mp3 / m4a）');
  if (list.length > 40) throw new Error('分轨太多（' + list.length + ' 条），先在电脑上精简');
  // 压缩包里常带参考曲 / 小样：按文件名和子文件夹名认出来，默认不勾（列表里能勾回来）
  const dirs = list.map(x => String(x.path || '').split('/').slice(0, -1));
  let top = 0; while (dirs[0][top] != null && dirs.every(d => d[top] === dirs[0][top])) top++;   // 所有文件共有的外层文件夹不算
  const tracks = list.map((x, i) => { const dir = dirs[i].slice(top).join('/'); return { name: x.file.name, path: x.path, dir, role: AL.guess(x.file.name), file: x.file, skip: REF.test(dir + '/' + x.file.name.replace(/\.[^.]+$/, '')) }; });
  if (tracks.every(t => t.skip)) tracks.forEach(t => { t.skip = false; });
  // 有成对的左右伴奏时，其他伴奏（多半是同一段的另一份）默认不勾，列表里可以自己勾回来
  const pairs = lrPairs(tracks).flat();
  if (pairs.length) tracks.forEach(t => { if (t.role === 'INST' && !pairs.includes(t)) t.skip = true; });
  return { title: titleOf(file.name) || '未命名', client: client || null, tracks };
}
const REF = /(^|[^a-z])(demo|ref|refs|reference|rough|guide)([^a-z]|$)|参考|小样|原曲|原唱|成品|试听|导唱/i;

// 采样率不同的分轨统一到多数的那个（OfflineAudioContext 重采样）
async function resample(au, sr) {
  if (au.sr === sr) return au;
  const len = Math.round(au.n * sr / au.sr), ctx = new OfflineAudioContext(au.ch, len, sr), b = ctx.createBuffer(au.ch, au.n, au.sr);
  au.data.forEach((d, c) => b.copyToChannel(d, c)); const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start();
  const r = await ctx.startRendering();
  return { sr, ch: au.ch, n: r.length, data: Array.from({ length: au.ch }, (_, c) => r.getChannelData(c)) };
}

function wav32(L, R, sr) {   // 32-bit float 立体声 WAV
  const n = L.length, bytes = n * 8, buf = new ArrayBuffer(44 + bytes), v = new DataView(buf), s = (o, t) => { for (let i = 0; i < 4; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  s(0, 'RIFF'); v.setUint32(4, 36 + bytes, true); s(8, 'WAVE'); s(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 3, true); v.setUint16(22, 2, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 8, true); v.setUint16(32, 8, true); v.setUint16(34, 32, true); s(36, 'data'); v.setUint32(40, bytes, true);
  for (let i = 0, o = 44; i < n; i++, o += 8) { v.setFloat32(o, L[i], true); v.setFloat32(o + 4, R[i], true); }
  return new Blob([buf], { type: 'audio/wav' });
}

// 响度（K 计权 + 门限，和 Auto Level 同一套）
async function lufsOf(chs, rate) {
  const AL = window.AL, s1 = AL.biquad('shelf', 1681.974450955533, 3.999843853973347, .7071752369554196, rate), s2 = AL.biquad('hp', 38.13547087602444, 0, .5003270373238773, rate);
  const kw = chs.map(d => AL.filt(AL.filt(d, s1), s2)); const { E } = AL.hopEnergy(kw, rate); return AL.gatedLufs(E, 0, E.length);
}
// 人声链（固定参数，和 Auto Level 配套）：Neve 1073 式 80 Hz 低切（18 dB/oct）+ 12 kHz 高架 +3 dB → 缓和的跟随压缩（门限 -22 dBFS、3:1、软拐点 8 dB、起音 8 ms、释放 100 ms）→ 补偿到压缩前的响度，人声和伴奏的比例不变
async function vocalChain(data, sr) {
  const AL = window.AL, hp = AL.biquad('hp', 80, 0, .7071, sr), sh = AL.biquad('shelf', 12000, 3, .7071, sr), a1 = (r => r / (r + 1 / sr))(1 / (2 * Math.PI * 80));
  const eq = data.map(d => { const y = AL.filt(AL.filt(d, hp), sh); let px = 0, py = 0; for (let i = 0; i < y.length; i++) { const x = y[i]; py = a1 * (py + x - px); px = x; y[i] = py; } return y; });
  const n = eq[0].length, THR = -22, RATIO = 3, KNEE = 8, at = Math.exp(-1 / (.008 * sr)), rl = Math.exp(-1 / (.1 * sr)), S = 1 / RATIO - 1, out = eq.map(() => new Float32Array(n));
  let g = 0;   // 当前压缩量（dB，≤0）
  for (let i = 0; i < n; i++) {
    let p = 0; for (const d of eq) { const v = d[i] < 0 ? -d[i] : d[i]; if (v > p) p = v; }
    const lv = 20 * Math.log10(p + 1e-6), o = lv - THR, t = 2 * o < -KNEE ? 0 : 2 * Math.abs(o) <= KNEE ? S * (o + KNEE / 2) * (o + KNEE / 2) / (2 * KNEE) : S * o;
    const c = t < g ? at : rl; g = c * g + (1 - c) * t;
    const k = Math.pow(10, g / 20); for (let c2 = 0; c2 < eq.length; c2++) out[c2][i] = eq[c2][i] * k;
    if (i % 600000 === 599999) await AL.tick();
  }
  const l0 = await lufsOf(data, sr), l1 = await lufsOf(out, sr);
  if (Number.isFinite(l0) && Number.isFinite(l1)) { const m = Math.pow(10, Math.max(-6, Math.min(8, l0 - l1)) / 20); for (const d of out) for (let i = 0; i < n; i++) d[i] *= m; }
  return out;
}

// 按秒看有没有声音（峰值高于 -50 dBFS）
function loudSecs(chs, sr) {
  const n = chs[0].length, r = [];
  for (let s = 0; s * sr < n; s++) { let on = 0; for (const d of chs) { for (let i = s * sr, e = Math.min(n, i + sr); i < e; i += 2) if (d[i] > .0032 || d[i] < -.0032) { on = 1; break; } if (on) break; } r.push(on); }
  return r;
}

// 列表里的波形：逐条解码只留 160 个峰值点，不占内存
async function shape(file) {
  const au = await window.AL.decode(file), N = 160, pk = [];
  let max = 0;
  for (let i = 0; i < N; i++) { const a = Math.floor(i * au.n / N), b = Math.floor((i + 1) * au.n / N); let p = 0; for (const d of au.data) for (let j = a; j < b; j += 2) { const v = d[j] < 0 ? -d[j] : d[j]; if (v > p) p = v; } pk.push(p); if (p > max) max = p; }
  return { pk, max, dur: au.n / au.sr, bad: au.bad || 0 };
}
function wavePath(pk, max) {
  let d = '';
  for (let i = 0; i < pk.length; i++) { const h = max ? Math.max(.6, Math.sqrt(pk[i] / max) * 15) : .6; d += `M${i + .5} ${(16 - h).toFixed(1)}V${(16 + h).toFixed(1)}`; }
  return d;
}

// 左右分开导出的伴奏（beat.L + beat.R）：名字只差左右后缀、各只有一条才算一对
function lrPairs(list) {
  const m = new Map();
  for (const t of list) {
    if (t.role !== 'INST' || t.skip) continue;
    const x = /^(.+?)(?:[\s._\-(]+(l|r|left|right)|[\s._\-(]*(左|右))\)?(\.[^.]+)$/i.exec(t.name); if (!x) continue;
    const key = [t.dir || '', x[1].toLowerCase(), x[4].toLowerCase()].join('/'), side = /^(l|left|左)$/i.test(x[2] || x[3]) ? 'L' : 'R';
    const g = m.get(key) || m.set(key, { L: [], R: [] }).get(key); g[side].push(t);
  }
  return [...m.values()].filter(g => g.L.length === 1 && g.R.length === 1).map(g => [g.L[0], g.R[0]]);
}

async function run(z, o) {
  const AL = window.AL, step = o.step || (() => {}), bar = o.bar || (() => {}), use = z.tracks.filter(t => t.role && !t.skip);
  // 成对的左右伴奏合成一条立体声：同一个增益，左在左、右在右
  for (const [l, r] of lrPairs(use)) { use[use.indexOf(l)] = { role: 'INST', name: l.name + ' + ' + r.name, file: l.file, right: r }; use.splice(use.indexOf(r), 1); }
  if (!use.length) throw new Error('没有可用的分轨');
  if (!use.some(t => t.role !== 'INST')) throw new Error('只有伴奏，没有人声');
  // 1) 逐条：读 → 假立体声转单声道 → Auto Level（LV / BV -23、INST -20，和 Auto Level 页一样）
  const done = [], heard = [];   // heard：原始分轨里哪些秒有声音，混完对一遍，防止出一个没声音的成品
  for (let i = 0; i < use.length; i++) {
    const t = use[i], f0 = i / use.length, f1 = (i + 1) / use.length;
    step(`平衡 ${i + 1} / ${use.length} · ${t.role} · ${t.name}`); bar(.02 + f0 * .5);
    let au;
    try { au = await AL.decode(t.file); } catch (e) { throw new Error('读不了「' + t.name + '」，请导出 WAV'); }
    if (t.right) {
      let b; try { b = await AL.decode(t.right.file); } catch (e) { throw new Error('读不了「' + t.right.name + '」，请导出 WAV'); }
      if (b.sr !== au.sr) use.splice(i + 1, 0, t.right);
      else { const n = Math.max(au.n, b.n), side = d => { if (d.length === n) return d; const x = new Float32Array(n); x.set(d); return x; }; au = { sr: au.sr, ch: 2, n, data: [side(au.data[0]), side(b.data[b.ch - 1])] }; }
    }
    AL.monoize(au);
    loudSecs(au.data, au.sr).forEach((v, s) => { if (v) heard[s] = 1; });
    let r; try { r = await AL.level(au, t.role, f => bar(.02 + (f0 + (f1 - f0) * f) * .5)); }
    catch (e) { if (e.message === 'silent') { continue; } throw e; }   // 整轨没声音：跳过
    if (t.role !== 'INST') { step(`人声链（低切 80Hz / 高频 +3dB / 压缩）${i + 1} / ${use.length}`); r.data = await vocalChain(r.data, au.sr); }
    done.push({ role: t.role, file: t.file, res: { data: r.data, sr: au.sr, ch: au.ch, n: au.n } });
    await AL.tick();
  }
  if (!done.length) throw new Error('分轨里没有声音');
  // 2) 统一采样率（取最多的那个）
  const cnt = {}; done.forEach(t => { cnt[t.res.sr] = (cnt[t.res.sr] || 0) + 1; });
  const sr = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
  for (const t of done) if (t.res.sr !== sr) { step('统一采样率…'); const r = await resample({ sr: t.res.sr, ch: t.res.ch, n: t.res.n, data: t.res.data }, sr); t.res = { data: r.data, sr, ch: r.ch, n: r.n }; }
  // 3) 和声配对左右 50，其余居中；和声整体 -9 dB
  step('混成 Demo…'); bar(.55);
  AL.pairBV(done);
  const N = Math.max(...done.map(t => t.res.n)), L = new Float32Array(N), R = new Float32Array(N);
  for (const t of done) {
    const g = t.role === 'BV' ? AL.dbl(BV_DB) : 1, [gl, gr] = AL.panGains(t.pan || 0, t.res.ch), d = t.res.data, a = d[0], b = d[1] || d[0], gL = g * gl, gR = g * gr;
    if (t.res.ch === 1) for (let i = 0, n = t.res.n; i < n; i++) { const x = a[i]; L[i] += x * gL; R[i] += x * gR; }
    else for (let i = 0, n = t.res.n; i < n; i++) { L[i] += a[i] * gL; R[i] += b[i] * gR; }
    if (done.indexOf(t) % 4 === 3) await AL.tick();
  }
  // 4) 整体正常化：统一 -14 LUFS，峰值不超过 -1 dBFS
  step('整体正常化…'); bar(.58);
  let pk = 0; for (let i = 0; i < N; i++) { const x = Math.abs(L[i]), y = Math.abs(R[i]); if (x > pk) pk = x; if (y > pk) pk = y; }
  const cur = await lufsOf([L, R], sr), target = -14;   // 统一 -14 LUFS（和播放页默认一致）；客户 demo 是母带级的响度，不跟它
  if (Number.isFinite(cur)) {
    const k = Math.pow(10, (target - cur) / 20); for (let i = 0; i < N; i++) { L[i] *= k; R[i] *= k; }
    // 前瞻限幅（10 ms）：把超过 -1 dBFS 的峰值压下来，不是削波；所需增益取窗口内最小再滑动平均，保证每个峰值处都够
    const W = Math.round(sr * .01), need = new Float32Array(N); let any = false;
    for (let i = 0; i < N; i++) { const m = Math.max(Math.abs(L[i]), Math.abs(R[i])); need[i] = m > TRIAL_CEIL ? TRIAL_CEIL / m : 1; if (need[i] < 1) any = true; }
    if (any) {
      const mn = new Float32Array(N), dq = new Int32Array(N); let h = 0, t = 0;
      for (let i = 0; i < N + W; i++) { if (i < N) { while (t > h && need[dq[t - 1]] >= need[i]) t--; dq[t++] = i; } const c = i - W; if (c >= 0) { while (dq[h] < c - W) h++; mn[c] = need[dq[h]]; } }
      let acc = 0; const sm = new Float32Array(N);
      for (let i = 0; i < Math.min(N, W); i++) acc += mn[i];
      for (let i = 0; i < N; i++) { if (i + W < N) acc += mn[i + W]; if (i - W - 1 >= 0) acc -= mn[i - W - 1]; sm[i] = acc / (Math.min(N - 1, i + W) - Math.max(0, i - W) + 1); }
      for (let i = 0; i < N; i++) { const g = Math.min(sm[i], need[i]); L[i] *= g; R[i] *= g; }
    }
  }
  const out = loudSecs([L, R], sr); let want = 0, have = 0;
  heard.forEach((v, s) => { if (v) { want++; if (out[s]) have++; } });
  if (!want || have < want * .8) throw new Error('混出来的 Demo 大部分没声音，没有上传。把波形不对的那条取消勾选，或让对方重新导出 WAV');
  const md = new Date(), stamp = String(md.getMonth() + 1).padStart(2, '0') + String(md.getDate()).padStart(2, '0');
  const demo = new File([wav32(L, R, sr)], `${z.title} Demo @ChefDao_V1_${stamp}.wav`, { type: 'audio/wav' });   // 文件名里的 Demo 让版本自动归到「Demo」
  // 5) 上传：助理 = 占位建歌 → 提交时才建项目（共享给他自己）；你自己（owner）= 第一版直接按标题新建，项目建好后共享给助理由调用方做
  const jobs = (z.client ? [[z.client, '客户 demo']] : []).concat([[demo, '干声 demo']]);
  const auth = { Authorization: 'Bearer ' + (o.owner ? o.key : 'hp_' + o.tok), 'Content-Type': 'application/json' };
  let nj = null;
  step('新建项目…'); bar(.62);
  if (!o.owner) {
    nj = await (await fetch(o.api + '/hp/new', { method: 'POST', headers: auth, body: JSON.stringify({ title: z.title }) })).json().catch(() => ({ ok: false }));
    if (!nj.ok) throw new Error(nj.e === 'field' ? '压缩包名字不能空' : '建项目失败，稍后再试');
  }
  try {
    if (!window.cuUpload) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../upload.js?v=20261218a'; s.onload = ok; s.onerror = () => no(new Error('上传组件没加载出来')); document.head.appendChild(s); });
    let slug = nj && nj.slug, pass = nj && nj.pass, r, project = '';
    for (let k = 0; k < jobs.length; k++) {
      const who = slug ? { slug } : { title: z.title, pass: String(1000 + Math.floor(Math.random() * 9000)) };
      r = await window.cuUpload({ api: o.api, key: o.owner ? o.key : 'hp_' + o.tok, ...who, file: jobs[k][0], ver: 'V' + (k + 1), tag: jobs[k][1], at: 0,
        step: t => step((jobs.length > 1 ? jobs[k][1] + '：' : '') + t), bar: p => bar(.65 + (k + p) / jobs.length * .35) });
      slug = r.slug; pass = r.pass; project = r.project || project;
    }
    bar(1);
    return { slug, project, title: z.title, pass, url: r.url, tracks: done.length, client: !!z.client };
  } catch (e) {
    if (nj) await fetch(o.api + '/hp/new', { method: 'POST', headers: auth, body: JSON.stringify({ drop: nj.slug }) }).catch(() => {});   // 没传成功：撤销占位，不留空项目
    throw e;
  }
}


// ── 界面：弹层里选 zip（+ 客户 demo）→ 认角色 → 自动出 Demo → 完成。助理工作台和 Insights 共用
//   cuDemo.ui({ file?, client?, api, tok | (owner:true, key), onDone(r), onBusy(b) })
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ZIP = /\.zip$/i, AUD = /\.(mp3|wav|m4a|aif|aiff)$/i;
function css() {
  if (document.getElementById('cdm-css')) return;
  const st = document.createElement('style'); st.id = 'cdm-css';
  st.textContent = `.cdm{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);animation:cdmf .25s ease both;font:16px/1.6 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif;color:#e8e6e2}
.cdm-s{width:calc(100% - 28px);max-width:480px;max-height:90vh;overflow-y:auto;background:#161617;border-radius:18px;padding:18px 20px 22px;display:flex;flex-direction:column;gap:14px;animation:cdmi .35s cubic-bezier(.22,1,.36,1) both}
.cdm button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;padding:0}
.cdm-h{display:flex;justify-content:space-between;align-items:center;font-size:20px;font-weight:700}.cdm-h button{font-size:15px;color:#a3a19d;font-weight:400}
.cdm-t{font-size:20px;font-weight:700;line-height:1.3;word-break:break-all}.cdm-d{font-size:14px;color:#8a8884;line-height:1.6}
.cdm-pick{padding:34px 16px;border-radius:16px;border:1.5px dashed rgba(236,234,230,.16);text-align:center;color:#a3a19d;line-height:1.7;width:100%;transition:background .2s}.cdm-pick:hover{background:rgba(236,234,230,.05)}
.cdm-rows{display:flex;flex-direction:column;gap:6px}
.cdm-r{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 12px;border-radius:12px;background:rgba(236,234,230,.06);font-size:14px;animation:cdmi .35s cubic-bezier(.22,1,.36,1) both;transition:background .25s}
.cdm-r .cdm-u{display:flex;gap:10px;align-items:center;text-align:left;min-width:0;min-height:36px}
.cdm-u span{min-width:0;word-break:break-all;line-height:1.4;transition:opacity .25s}.cdm-u small{display:block;font-size:12px;color:#8a8884}
.cdm-u i{flex:none;width:20px;height:20px;border-radius:50%;box-shadow:0 0 0 1.5px rgba(236,234,230,.3) inset;display:flex;align-items:center;justify-content:center;transition:background .2s,box-shadow .2s}
.cdm-u i::after{content:"";width:5px;height:9px;margin-top:-2px;border:solid #121213;border-width:0 2px 2px 0;transform:rotate(45deg) scale(0);transition:transform .2s}
.cdm-u[aria-checked="true"] i{background:#ebe9e5;box-shadow:none}.cdm-u[aria-checked="true"] i::after{transform:rotate(45deg) scale(1)}
.cdm-w{grid-column:1/-1;min-width:0}.cdm-w svg{display:block;height:34px;width:100%;opacity:0;transition:opacity .35s,width .35s}.cdm-w path{stroke:#ebe9e5;stroke-width:.7;fill:none}
.cdm-w small{display:block;font-size:12px;color:#8a8884;font-variant-numeric:tabular-nums}.cdm-w.on svg{opacity:.75}.cdm-w.warn small{color:#e8c98a}.cdm-r.off .cdm-w.on svg{opacity:.25}
.cdm-r.off{background:rgba(236,234,230,.025)}.cdm-r.off .cdm-u span{opacity:.45}
.cdm-r .cdm-role{min-width:58px;padding:5px 10px;border-radius:999px;background:rgba(236,234,230,.14);font-size:13px;font-weight:600;transition:opacity .25s,background .2s}
.cdm-r .cdm-role.q{background:rgba(232,201,138,.18);color:#e8c98a}.cdm-r .cdm-role:disabled{opacity:0;pointer-events:none}
.cdm-go{width:100%;padding:13px;border-radius:14px;background:#ebe9e5;color:#121213;font-size:16px;font-weight:600}.cdm-go:disabled{opacity:.6}
.cdm-bar{height:5px;border-radius:3px;background:rgba(236,234,230,.085);overflow:hidden}.cdm-bar b{display:block;height:100%;width:2%;background:#ebe9e5;transition:width .25s}
.cdm-ok{font-size:34px;line-height:1}.cdm-err{color:#e9a19a;font-size:15px;line-height:1.6}
@keyframes cdmf{from{opacity:0}}@keyframes cdmi{from{opacity:0;transform:translateY(8px)}}`;
  document.head.appendChild(st);
}
function ui(o) {
  css();
  const el = document.createElement('div'); el.className = 'cdm'; el.innerHTML = '<div class="cdm-s"><div class="cdm-h">压缩包出 Demo<button id="cX">关闭</button></div><div id="cB" style="display:flex;flex-direction:column;gap:14px"></div></div>';
  document.body.appendChild(el);
  const B = el.querySelector('#cB'), $e = q => el.querySelector(q); let busy = false;
  const busyF = v => { busy = v; if (o.onBusy) o.onBusy(v); };
  const close = () => { if (!busy) el.remove(); };
  $e('#cX').onclick = close; el.onclick = e => { if (e.target === el) close(); };
  const fail = (m, again) => { busyF(false); B.innerHTML = `<div class="cdm-err">${esc(m)}</div><button class="cdm-go" id="cR">${again || '重新选一个'}</button>`; $e('#cR').onclick = pickZip; };
  function pickZip() {
    B.innerHTML = '<button class="cdm-pick" id="cP">点这里选，或者直接拖进来<br><span class="cdm-d">分轨 zip 必选；客户发了他自己的 demo（mp3 / wav / m4a）就一起选，会当 V1「客户 demo」，干声 demo 当 V2</span></button>';
    $e('#cP').onclick = () => { const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = '.zip,application/zip,audio/*,.mp3,.wav,.m4a,.aif,.aiff'; inp.hidden = true; document.body.appendChild(inp);
      inp.onchange = () => { const fs = [...inp.files]; inp.remove(); if (!fs.length) return; const z = fs.find(x => ZIP.test(x.name)); if (!z) return fail('没选到 zip 压缩包（分轨要打成 zip）'); start(z, fs.find(x => x !== z && AUD.test(x.name))); }; inp.click(); };
  }
  async function start(f, cl) {
    B.innerHTML = '<div class="cdm-d">正在解压…</div>';
    let z; try { z = await open(f, cl); } catch (e) { return fail(e.message || '读不了这个压缩包'); }
    // 总是先停在这张列表：勾掉参考 / 小样，点右边标签改角色，再点「出 Demo」
    B.innerHTML = `<div><div class="cdm-t">${esc(z.title)}</div><div class="cdm-d">${z.tracks.length} 个音频 · 项目名用压缩包名${z.client ? ' · 客户 demo：' + esc(z.client.name) : ' · 没带客户 demo，只出干声 demo'}</div></div>
      <div class="cdm-rows">${z.tracks.map((t, i) => `<div class="cdm-r" data-i="${i}" style="animation-delay:${Math.min(i, 12) * 30}ms"><button class="cdm-u" role="checkbox"><i></i><span>${esc(t.name)}${t.dir ? `<small>${esc(t.dir)}</small>` : ''}</span></button><button class="cdm-role"></button><div class="cdm-w"><svg viewBox="0 0 160 32" preserveAspectRatio="none" aria-hidden="true"><path/></svg><small>读取中…</small></div></div>`).join('')}</div>
      <div class="cdm-d" id="cH"></div><button class="cdm-go" id="cG"></button>`;
    const sync = () => {
      B.querySelectorAll('.cdm-r').forEach(r => { const t = z.tracks[+r.dataset.i], u = r.querySelector('.cdm-u'), ro = r.querySelector('.cdm-role');
        r.classList.toggle('off', t.skip); u.setAttribute('aria-checked', !t.skip); ro.textContent = t.role || '选角色'; ro.className = 'cdm-role' + (t.role ? '' : ' q'); ro.disabled = t.skip; });
      const use = z.tracks.filter(t => !t.skip), unk = use.filter(t => !t.role).length, vox = use.some(t => t.role === 'LV' || t.role === 'BV'), g = $e('#cG');
      $e('#cH').textContent = unk ? `${unk} 条还没有角色：LV 主人声 / BV 和声 / INST 伴奏` : '';
      g.disabled = !!unk || !vox; g.textContent = !use.length ? '先勾选轨道' : !unk && !vox ? '还缺人声轨' : `用 ${use.length} 条出 Demo`;
    };
    B.querySelectorAll('.cdm-r').forEach(r => { const t = z.tracks[+r.dataset.i];
      r.querySelector('.cdm-u').onclick = () => { t.skip = !t.skip; sync(); };
      r.querySelector('.cdm-role').onclick = () => { t.role = t.role === 'LV' ? 'BV' : t.role === 'BV' ? 'INST' : 'LV'; sync(); }; });
    $e('#cG').onclick = go;
    (async () => {   // 波形一条条画出来；开始出 Demo 或关掉弹层就停
      const got = [];
      for (let i = 0; i < z.tracks.length && el.isConnected && !busy; i++) {
        const row = B.querySelector(`.cdm-r[data-i="${i}"]`); if (!row) return;
        let w; try { w = await shape(z.tracks[i].file); } catch (e) { row.querySelector('.cdm-w small').textContent = '读不了，请导出 WAV'; continue; }
        got.push({ row, w });
        const long = Math.max(...got.map(g => g.w.dur)), silent = w.max < .0032, sec = Math.round(w.dur);
        row.querySelector('path').setAttribute('d', wavePath(w.pk, silent ? 0 : w.max));
        row.querySelector('.cdm-w small').textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}${silent ? ' · 没有声音' : ''}${w.bad ? ' · 有坏数据，已清掉' : ''}`;
        row.querySelector('.cdm-w').classList.add('on'); row.querySelector('.cdm-w').classList.toggle('warn', silent || !!w.bad);
        got.forEach(g => { g.row.querySelector('svg').style.width = Math.max(4, g.w.dur / long * 100) + '%'; });   // 长短按同一把尺子
        await window.AL.tick();
      }
    })();
    async function go() {
      busyF(true); B.innerHTML = `<div class="cdm-t">${esc(z.title)}</div><div class="cdm-d" id="cT">准备中…</div><div class="cdm-bar"><b id="cBar"></b></div><div class="cdm-d">别关页面，约 1–2 分钟</div>`;
      try { const r = await run(z, { api: o.api, tok: o.tok, key: o.key, owner: !!o.owner, step: t => { const x = $e('#cT'); if (x) x.textContent = t; }, bar: p => { const x = $e('#cBar'); if (x) x.style.width = Math.round(p * 100) + '%'; } });
        let extra = ''; if (o.onDone) { try { extra = (await o.onDone(r)) || ''; } catch (e) { extra = '（共享给助理没成功，到项目里手动点一下）'; } }
        busyF(false); B.innerHTML = `<div class="cdm-ok">✓</div><div class="cdm-t">《${esc(r.title)}》Demo 已上传</div><div class="cdm-d">已建成新项目：${r.client ? 'V1 客户 demo + V2 干声 demo' : 'V1 干声 demo'}（${r.tracks} 条分轨混成）${esc(extra)}</div><button class="cdm-go" id="cO">打开项目</button>`;
        $e('#cO').onclick = () => { el.remove(); if (o.onOpen) o.onOpen(r); };
      } catch (e) { console.error(e); fail(/[一-龥]/.test(e.message || '') ? e.message : '没做成，换个网络再试一次'); } }
    sync();
  }
  if (o.file) start(o.file, o.client); else pickZip();
  return el;
}

window.cuDemo = { open, run, ui, isZip: f => ZIP.test(f.name), isAudio: f => AUD.test(f.name) };
})();
