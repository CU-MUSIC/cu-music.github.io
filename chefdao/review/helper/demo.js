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
  return { title: titleOf(file.name) || '未命名', client: client || null, tracks: list.map(x => ({ name: x.file.name, path: x.path, role: AL.guess(x.file.name), file: x.file })) };
}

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

async function run(z, o) {
  const AL = window.AL, step = o.step || (() => {}), bar = o.bar || (() => {}), use = z.tracks.filter(t => t.role);
  if (!use.length) throw new Error('没有可用的分轨');
  if (!use.some(t => t.role !== 'INST')) throw new Error('只有伴奏，没有人声');
  // 1) 逐条：读 → 假立体声转单声道 → Auto Level（LV / BV -23、INST -20，和 Auto Level 页一样）
  const done = [];
  for (let i = 0; i < use.length; i++) {
    const t = use[i], f0 = i / use.length, f1 = (i + 1) / use.length;
    step(`平衡 ${i + 1} / ${use.length} · ${t.role} · ${t.name}`); bar(.02 + f0 * .5);
    let au;
    try { au = await AL.decode(t.file); } catch (e) { throw new Error('读不了「' + t.name + '」，请导出 WAV'); }
    AL.monoize(au);
    let r; try { r = await AL.level(au, t.role, f => bar(.02 + (f0 + (f1 - f0) * f) * .5)); }
    catch (e) { if (e.message === 'silent') { continue; } throw e; }   // 整轨没声音：跳过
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
  let pk = 0; for (let i = 0; i < N; i++) { const x = Math.abs(L[i]), y = Math.abs(R[i]); if (x > pk) pk = x; if (y > pk) pk = y; }
  if (pk > TRIAL_CEIL) { const k = TRIAL_CEIL / pk; for (let i = 0; i < N; i++) { L[i] *= k; R[i] *= k; } }
  const md = new Date(), stamp = String(md.getMonth() + 1).padStart(2, '0') + String(md.getDate()).padStart(2, '0');
  const demo = new File([wav32(L, R, sr)], `${z.title} Demo @ChefDao_V1_${stamp}.wav`, { type: 'audio/wav' });   // 文件名里的 Demo 让版本自动归到「Demo」
  // 4) 占位建歌 → 转 m4a、加密、上传、提交（提交时才建项目并共享给助理）
  step('新建项目…'); bar(.62);
  const auth = { Authorization: 'Bearer hp_' + o.tok, 'Content-Type': 'application/json' };
  const nj = await (await fetch(o.api + '/hp/new', { method: 'POST', headers: auth, body: JSON.stringify({ title: z.title }) })).json().catch(() => ({ ok: false }));
  if (!nj.ok) throw new Error(nj.e === 'field' ? '压缩包名字不能空' : '建项目失败，稍后再试');
  try {
    if (!window.cuUpload) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '../upload.js?v=20261218a'; s.onload = ok; s.onerror = () => no(new Error('上传组件没加载出来')); document.head.appendChild(s); });
    // 客户同时发了自己的 demo：先传它当 V1「客户 demo」，干声 Demo 当 V2；只有压缩包就只出 V1「干声 demo」
    const jobs = (z.client ? [[z.client, '客户 demo']] : []).concat([[demo, '干声 demo']]);
    let r; for (let k = 0; k < jobs.length; k++) {
      r = await window.cuUpload({ api: o.api, key: 'hp_' + o.tok, slug: nj.slug, file: jobs[k][0], ver: 'V' + (k + 1), tag: jobs[k][1], at: 0,
        step: t => step((jobs.length > 1 ? jobs[k][1] + '：' : '') + t), bar: p => bar(.65 + (k + p) / jobs.length * .35) });
    }
    bar(1);
    return { slug: nj.slug, title: z.title, pass: nj.pass, url: r.url, tracks: done.length, client: !!z.client };
  } catch (e) {
    await fetch(o.api + '/hp/new', { method: 'POST', headers: auth, body: JSON.stringify({ drop: nj.slug }) }).catch(() => {});   // 没传成功：撤销占位，不留空项目
    throw e;
  }
}

window.cuDemo = { open, run };
})();
