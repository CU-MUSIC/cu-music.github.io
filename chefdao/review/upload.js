// 上传审听版本（看板和审听页共用）：浏览器里分析波形、WAV 先转 m4a、用审听密码加密，再传到 stats.cumusic.work
//   WAV / AIFF 自动转 m4a（AAC 320k）；m4a / mp3 原样上传
//   const r = await cuUpload({ api, key, file, slug | (title, pass), ver?, date?, step: t => {}, bar: p => {} })
//   → { slug, title, pass, ver, url }
(() => {
const b64e = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const here = (document.currentScript && document.currentScript.src) || location.href;
// 舞步 Mix @ChefDao_V3_1022.m4a → 歌名 / 版本 / 日期；Edit / Mix / Master 不算歌名
function cuNameInfo(fn) {
  const raw = fn.replace(/\.[^.]+$/, '');
  const m = raw.match(/_V(\d+)(?:\.(\d+))?([A-Za-z])?_(\d{2})(\d{2})$/);   // _V2.1_ = 混音 2 的小版本 2.1；_V2B_ = 和 2 并列的备选 2B
  // 歌名去掉流程后缀：_premaster / _master / _mix / _edit / _bip / _bounce / _final / _demo 这类，以及结尾的 _2 编号
  const title = raw.replace(/_V\d+(?:\.\d+)?[A-Za-z]?_\d{4}$/, '').replace(/@ChefDao.*$/i, '').trim().replace(/[_ ]\d+$/, '')
    .replace(/([_\s-]+(pre-?master|master(ed)?|mix(down)?|edit|demo|bip|bounce|final|print|stem[s]?|ref)\d*)+$/i, '').trim();
  return { raw, title, ver: m ? 'V' + (+m[1]) : '', sub: m && m[2] ? +m[2] : 0, alt: m && m[3] ? m[3].toUpperCase() : '', date: m ? `${new Date().getFullYear()}-${m[4]}-${m[5]}` : '' };
}
// 文件名里的阶段：Edit / Mix / Master（premaster 算混音）。编号 V1、V2 是每个阶段各自从 1 数的，所以 Edit V1 和 Mix V1 同名不是同一个版本
function cuStage(file) {
  const f = String(file || '').replace(/@ChefDao.*$/i, '').replace(/_/g, ' ');
  if (/\bpre-?master/i.test(f)) return 'mix';
  const m = /(?<![A-Za-z])(Demo|Edit|Mix|Master)(?![A-Za-z])/i.exec(f); return m ? m[1].toLowerCase() : '';   // Mix1、Mix 1、Mix_1 都认
}
// WAV 头里的采样率（不是 WAV 返回 0）
function wavRate(buf) {
  try { const d = new DataView(buf); if (d.getUint32(0) !== 0x52494646 || d.getUint32(8) !== 0x57415645) return 0;
    for (let p = 12; p + 8 < d.byteLength;) { const id = d.getUint32(p), n = d.getUint32(p + 4, true); if (id === 0x666d7420) return d.getUint32(p + 12, true); p += 8 + n + (n & 1); }
  } catch (e) {} return 0;
}
// 让出主线程：用 MessageChannel 而不是 setTimeout(0)——切到别的标签页时 setTimeout 会被 Chrome 限到 1 秒一次（久了 1 分钟一次），转码会慢几十倍
const tick = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
const AAC = (au, br = 320000) => ({ codec: 'mp4a.40.2', sampleRate: au.sampleRate, numberOfChannels: Math.min(2, au.numberOfChannels), bitrate: br });
async function aacOk(au) {
  try { return !!(window.AudioEncoder && (await AudioEncoder.isConfigSupported(AAC(au))).supported); } catch (e) { return false; }
}
function loadLib(file, glob) {
  return window[glob] ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script');
    s.src = new URL(file, here).href; s.onload = ok; s.onerror = () => no(new Error(file)); document.head.appendChild(s); });
}
function loadMuxer() {
  return window.Mp4Muxer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script');
    s.src = new URL('enc/mp4-muxer.min.js', here).href; s.onload = ok; s.onerror = () => no(new Error('m4a')); document.head.appendChild(s); });
}
// AAC 320k 编码 + 封装成 m4a（fastStart，边下边播）
async function toM4A(au, onp, br) {
  await loadMuxer();
  const cfg = AAC(au, br), nch = cfg.numberOfChannels, sr = au.sampleRate, len = au.length;
  const target = new Mp4Muxer.ArrayBufferTarget();
  const mux = new Mp4Muxer.Muxer({ target, audio: { codec: 'aac', numberOfChannels: nch, sampleRate: sr }, fastStart: 'in-memory' });
  let err = null;
  const enc = new AudioEncoder({ output: (c, m) => mux.addAudioChunk(c, m), error: e => { err = e; } });
  enc.configure(cfg);
  const chans = [...Array(nch)].map((_, i) => au.getChannelData(i)), F = 8192;
  for (let o = 0; o < len; o += F) {
    const n = Math.min(F, len - o), data = new Float32Array(n * nch);
    for (let c = 0; c < nch; c++) data.set(chans[c].subarray(o, o + n), c * n);
    enc.encode(new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: nch, timestamp: Math.round(o / sr * 1e6), data }));
    if (enc.encodeQueueSize > 64) await tick();
    if (o % (F * 32) === 0) { onp(o / len); await tick(); }
    if (err) throw err;
  }
  await enc.flush(); enc.close();
  if (err) throw err;
  mux.finalize(); onp(1);
  return new Uint8Array(target.buffer);
}
// 定时公开：北京时间 18:00–24:00（首尔 19:00–次日 1:00）传版本，问一句要不要北京 0:00 才让客户看到（页面显示的仍是真实上传时间）。
// 一次传多个只问一次（10 分钟内沿用）；REF 和助理工作台不问
let laterPick = null;
function askLater(ver) {
  if (/^REF/.test(ver || '') || /\/helper\//.test(location.pathname)) return 0;
  const now = Date.now(), bjH = new Date(now + 8 * 36e5).getUTCHours();
  if (bjH < 18) return 0;
  if (laterPick && now - laterPick.t < 6e5) return laterPick.at;
  const d = new Date(now); d.setUTCHours(16, 0, 0, 0); if (d.getTime() <= now) d.setUTCDate(d.getUTCDate() + 1);   // 16:00 UTC = 北京 0:00 = 首尔 1:00
  const at = confirm('现在是晚上。这一版要北京时间 0:00 再让客户看到吗？\n\n确定 = 先传上去，0:00 客户才看得到（页面上显示的还是现在的上传时间），进度也那时才变\n取消 = 传完客户马上能看到') ? d.getTime() : 0;
  laterPick = { t: now, at }; return at;
}
async function cuUpload(o) {
  const step = o.step || (() => {}), bar = o.bar || (() => {});
  const api = async (path, opt = {}) => {
    const r = await fetch(o.api + path, { ...opt, headers: { Authorization: 'Bearer ' + o.key, ...(opt.headers || {}) } });
    const j = await r.json().catch(() => ({ ok: false }));
    if (!j.ok) throw new Error(j.e || ('HTTP ' + r.status));
    return j;
  };
  const at = o.at !== undefined ? o.at : askLater(o.ver);
  const prep = await api('/radm/prep', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(o.slug ? { slug: o.slug } : { title: o.title, pass: o.pass }) });
  step('读取文件…'); bar(.05);
  const file = o.file, buf = await file.arrayBuffer();
  step('分析波形…'); bar(.12);
  const AC = window.AudioContext || window.webkitAudioContext;
  const ext0 = (file.name.split('.').pop() || '').toLowerCase(), big = buf.byteLength > 25 * 1048576 && ['m4a', 'mp4', 'aac', 'mp3'].includes(ext0);
  // 很长的 m4a / mp3（不用重新编码）：只为画波形解码，用 16k 采样率解，内存少 2/3（40 分钟的歌全采样率要将近 1GB，页面会崩）
  const srcRate = wavRate(buf), want = big ? 16000 : srcRate === 44100 || srcRate === 48000 ? srcRate : 48000;
  let ac; try { ac = new AC({ sampleRate: want }); } catch (e) { ac = new AC(); }
  const au = await new Promise((ok, no) => { const p = ac.decodeAudioData(buf.slice(0), ok, no); if (p && p.catch) p.catch(no); });
  const N = 400, ch = [...Array(au.numberOfChannels)].map((_, i) => au.getChannelData(i)), len = au.length, pk = [];
  for (let i = 0; i < N; i++) { let mx = 0; const a = Math.floor(i * len / N), b = Math.floor((i + 1) * len / N);
    for (const c of ch) for (let j = a; j < b; j += 2) { const v = c[j] < 0 ? -c[j] : c[j]; if (v > mx) mx = v; } pk.push(mx); }
  const pm = Math.max(...pk) || 1, peaks = pk.map(v => Math.round(v / pm * 100) / 100);
  step('测响度…');
  let lufs; if (!big) try { await loadLib('lufs.js', 'cuLufs'); lufs = await cuLufs(au); } catch (e) {}   // 低采样率解出来的不测响度
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  let bytes, mime;
  if (o.lossless && ext === 'wav') { bytes = new Uint8Array(buf); mime = 'audio/wav'; }   // 无损：WAV 原样上传，客户那边显示 Lossless
  else if (ext === 'mp3') { bytes = new Uint8Array(buf); mime = 'audio/mpeg'; }
  else if (['m4a', 'mp4', 'aac'].includes(ext)) { bytes = new Uint8Array(buf); mime = 'audio/mp4'; }
  else if (await aacOk(au)) {   // WAV / AIFF：转成 m4a（AAC 320k），用浏览器自带的编码器
    const fit = Math.floor((24 * 1048576 - 64) * 8 / au.duration / 1000 * .96 / 32) * 32, k = Math.max(128, Math.min(320, fit));   // 320k 放得下就 320k，长歌直接按能放下的码率压，不压两遍
    step(k < 320 ? '文件较长，转成 m4a（AAC ' + k + 'k）…' : '转成 m4a…');
    bytes = await toM4A(au, p => bar(.15 + p * .45), k * 1000);
    mime = 'audio/mp4';
  }
  else {   // 浏览器不支持 AAC 编码时才退回 MP3 320k
    step('这个浏览器不支持 m4a 编码，改转 MP3 320k…');
    const toI16 = f => { const out = new Int16Array(f.length); for (let i = 0; i < f.length; i++) { const v = Math.max(-1, Math.min(1, f[i])); out[i] = v < 0 ? v * 0x8000 : v * 0x7fff; } return out; };
    const L = toI16(ch[0]), R = ch[1] ? toI16(ch[1]) : null;
    bytes = await new Promise((ok, no) => {
      const w = new Worker(new URL('enc/mp3.js', here));
      w.onmessage = e => { if (e.data.done) { w.terminate(); ok(e.data.mp3); } else bar(.15 + e.data.p * .45); };
      w.onerror = () => { w.terminate(); no(new Error('mp3')); };
      w.postMessage({ id: 1, L, R, rate: au.sampleRate, kbps: 320 }, R ? [L.buffer, R.buffer] : [L.buffer]);
    });
    mime = 'audio/mpeg';
  }
  // 上传的 mp3 / m4a 超过单块 25MB：先压——按时长算刚好放得下的码率重压 AAC（256k 约 13 分钟、192k 约 17 分钟，最低 128k 约 26 分钟）；128k 都放不下才原样分块存
  const LIM = 24 * 1048576 - 64;
  if (bytes.length > LIM && ['mp3', 'm4a', 'mp4', 'aac'].includes(ext) && await aacOk(au)) {
    const k = Math.min(320, Math.floor(LIM * 8 / au.duration / 1000 * .96 / 32) * 32);
    if (k >= 128) {
      let src = au;
      if (big) {   // 画波形时用 16k 解的：按 48k 重新解一遍再压（不超过 26 分钟，内存够）
        step('解码原文件…'); const ac2 = new AC({ sampleRate: 48000 });
        src = await new Promise((ok, no) => { const p = ac2.decodeAudioData(buf.slice(0), ok, no); if (p && p.catch) p.catch(no); }); if (ac2.close) ac2.close();
      }
      step('文件超过 25MB，压成 AAC ' + k + 'k…');
      bytes = await toM4A(src, p => bar(.15 + p * .45), k * 1000); mime = 'audio/mp4';
    }
  }
  if (ac.close) ac.close();
  step('加密…'); bar(.62);
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(prep.pass || 'cu-open'), 'PBKDF2', false, ['deriveKey']);   // 不设密码：用公开口令
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64d(prep.salt), iterations: prep.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const seal = async u8 => { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, u8));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out; };
  const blob = await seal(bytes);
  // 压到 128k 还超过 25MB（约 26 分钟以上）：切成几块传，服务端按顺序接回一个文件。最多 8 块（约 190MB）
  const PART = 24 * 1048576, nParts = Math.ceil(blob.length / PART);
  if (nParts > 8) throw new Error('文件太大（' + Math.round(blob.length / 1048576) + 'MB），超过 190MB 的上限');
  let ver = (String(o.ver || '').trim().toUpperCase().replace(/^(\d)/, 'V$1')) || prep.next;
  // 和已有版本同号、但阶段不同（Mix V1 撞上 Edit V1）：不覆盖，顺延成下一个空号
  // 文件名里的 _V10_ 是这个阶段的第 10 个，不是页面里的 V10：新版本一律接在最后（下一个空号），不按文件名编号填空位，也不覆盖。
  // 只有你在上传时选了「覆盖」（overwrite）才用指定的号；助理一律接在最后，不能覆盖旧版本（2026-12-27）。
  // 2026-11-21：看板上传 Mix V10 填进了删掉的旧空号 V10，排在混音 4 和混音 6 中间，后面版本的编号全错开一位
  const asst = String(o.key || '').startsWith('hp_');
  if (asst || (!/^REF[23]?$/.test(ver) && !o.overwrite)) ver = prep.next;
  if (!/^(V\d{1,3}|REF[23]?)$/.test(ver)) throw new Error('版本要写成 V1、V2 这样');
  const fname = ver.toLowerCase() + '-' + [...crypto.getRandomValues(new Uint8Array(8))].map(b => 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 55]).join('') + '.bin';
  step(nParts > 1 ? '上传（' + Math.round(blob.length / 1048576) + 'MB，分 ' + nParts + ' 块）…' : '上传…'); bar(.7);
  for (let pi = 0; pi < nParts; pi++) {
    const part = nParts > 1 ? blob.subarray(pi * PART, Math.min(blob.length, (pi + 1) * PART)) : blob;
    const q = nParts > 1 ? '&p=' + pi + '&n=' + nParts + '&t=' + blob.length : '';
    await new Promise((ok, no) => {   // 用 XHR 才有上传进度
      const x = new XMLHttpRequest(); x.open('PUT', o.api + '/radm/audio?s=' + prep.slug + '&f=' + fname + q);
      x.setRequestHeader('Authorization', 'Bearer ' + o.key); x.setRequestHeader('Content-Type', 'application/octet-stream');
      x.upload.onprogress = e => { if (e.lengthComputable) bar(.7 + (pi + e.loaded / e.total) / nParts * .27); };
      x.onload = () => x.status === 200 ? ok() : no(new Error(x.status === 413 ? '文件太大' : '上传失败 ' + x.status));
      x.onerror = () => no(new Error('网络断了，再试一次')); x.send(part);
    });
  }
  const n = cuNameInfo(file.name), date = /^\d{4}-\d{2}-\d{2}$/.test(o.date || '') ? o.date : new Date().toLocaleDateString('sv-SE');
  const te = new TextEncoder();
  const res = await api('/radm/commit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
    slug: prep.slug, title: prep.title, pass: prep.pass, salt: prep.salt, project: o.project || undefined, note: o.note || undefined, tag: o.tag || undefined, at: at || undefined,   // note：助理提交时写的「这版改了什么」
    chk: prep.fresh ? b64e(await seal(te.encode('ok'))) : undefined,
    token: prep.push ? b64e(await seal(te.encode(prep.push))) : '', wkey: b64e(await seal(te.encode(prep.wk))),
    version: { ver, file: n.raw, date, duration: Math.round(au.duration * 100) / 100, peaks, audio: fname, mime, lufs } }) });
  // 项目里新建的曲目带上项目的歌手名（不填的话审听页会显示 CU MUSIC）；没存上不影响上传结果
  if (!o.slug && o.artist) await api('/radm/meta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: prep.slug, artist: o.artist }) }).catch(() => {});
  bar(1);
  return { slug: prep.slug, title: prep.title, pass: prep.pass, ver, url: res.url, next: prep.next, at: res.at || 0, project: res.project || '' };
}
// 你自己给已有的歌传文件时先问一句：添加新版本，还是覆盖某一版。→ 'add' | 'over' | ''（取消）。默认按钮是添加
function cuAskVer({ title, file, cur, next }) {
  return new Promise(ok => {
    const el = document.createElement('div'); el.className = 'cuav'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<style>.cuav{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:20px;background:rgba(0,0,0,.6);font:16px/1.5 -apple-system,"PingFang SC",sans-serif;color:#ebe9e5}'
      + '.cuav>div{box-sizing:border-box;width:min(360px,100%);padding:22px 20px 14px;border-radius:20px;background:#1c1c1e;box-shadow:0 20px 60px rgba(0,0,0,.5)}.cuav b{display:block;font-size:18px;font-weight:600;overflow-wrap:anywhere}'
      + '.cuav p{margin:6px 0 16px;font-size:14px;color:#a5a29d;overflow-wrap:anywhere}.cuav button{display:block;box-sizing:border-box;width:100%;min-height:46px;margin:0 0 8px;padding:10px 14px;border:0;border-radius:13px;background:#2c2c2e;color:#ebe9e5;font:inherit;cursor:pointer}'
      + '.cuav button.p{background:#ebe9e5;color:#121213;font-weight:600}.cuav button.c{background:none;color:#a5a29d;margin:0}.cuav button:focus-visible{outline:2px solid #fff;outline-offset:2px}</style>'
      + '<div><b></b><p></p><button type="button" class="p" data-a="add"></button><button type="button" data-a="over"></button><button type="button" class="c" data-a="">取消</button></div>';
    el.querySelector('b').textContent = '《' + title + '》已经有版本了';
    el.querySelector('p').textContent = file + '。选覆盖的话，「' + cur + '」原来的音频会被换掉。';
    el.querySelector('[data-a=add]').textContent = '添加新版本' + (next ? '（' + next + '）' : ''); el.querySelector('[data-a=over]').textContent = '覆盖「' + cur + '」';
    const end = v => { removeEventListener('keydown', key, true); el.remove(); ok(v); }, key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(''); } };
    el.onclick = e => { const b = e.target.closest('button'); if (b) end(b.dataset.a); else if (e.target === el) end(''); };
    addEventListener('keydown', key, true); document.body.appendChild(el); el.querySelector('.p').focus();
  });
}
// 默认问覆盖哪一版：同一阶段（编辑 / 混音 / 母带）里最新的那版；看不出阶段、或这个阶段还没有，就问最新的一版。助理还没确认的版本和 REF 不算
function cuLastVer(vers, file) {
  const st = cuStage(file), L = (vers || []).map(v => typeof v === 'string' ? { ver: v } : v).filter(v => /^V\d+$/.test(v.ver) && !v.pend).sort((a, b) => a.ver.slice(1) - b.ver.slice(1));
  const own = v => v.stage && v.stage !== 'none' ? v.stage : cuStage(v.file);
  return L.filter(v => st && own(v) === st).pop() || L.pop() || null;   // 这个阶段还没有版本，就按最新一版问
}
window.cuAskVer = cuAskVer; window.cuLastVer = cuLastVer; window.cuUpload = cuUpload; window.cuNameInfo = cuNameInfo; window.cuStage = cuStage;
window.cuEnc = { toM4A, aacOk, wavRate, loadLib };   // 参考库（reflib.js）复用同一套转码
})();
