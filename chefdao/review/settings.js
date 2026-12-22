// 项目设置面板（只有你的设备）：项目页和曲目页共用。电脑右侧滑出，手机底部弹出；改完马上保存，没存上就恢复原来的值
// 用法：cuSettings({ api, key, slug, cover(path), artist(name) })
(() => {
if (window.cuSettings) return;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `
#cuSet{position:fixed;inset:0;z-index:120;color:#e8e6e2;font:15px/1.5 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif;-webkit-font-smoothing:antialiased}
#cuSet *{box-sizing:border-box}
#cuSet .bk{position:absolute;inset:0;background:rgba(0,0,0,.42);opacity:0;transition:opacity .3s}
#cuSet .pn{position:absolute;top:0;right:0;bottom:0;width:340px;max-width:100%;overflow:auto;overscroll-behavior:contain;background:#121213;border-left:1px solid rgba(236,234,230,.09);padding:16px 16px calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(100%);transition:transform .34s cubic-bezier(.2,.8,.2,1)}
#cuSet.on .bk{opacity:1}#cuSet.on .pn{transform:none}
#cuSet .hd{display:flex;align-items:center;justify-content:space-between;padding:2px 2px 14px 4px;font-size:17px;font-weight:600}
#cuSet .hd button{width:34px;height:34px;border:0;border-radius:50%;background:rgba(236,234,230,.085);color:inherit;display:grid;place-items:center;cursor:pointer}
#cuSet .cd{background:#1b1b1c;border:1px solid rgba(236,234,230,.08);border-radius:12px;margin-bottom:12px;overflow:hidden;animation:cuSetIn .36s cubic-bezier(.2,.8,.2,1) both}
#cuSet .cd:nth-of-type(3){animation-delay:.05s}#cuSet .cd:nth-of-type(4){animation-delay:.1s}
@keyframes cuSetIn{from{opacity:0;transform:translateY(8px)}}
#cuSet .rw{display:flex;align-items:center;gap:12px;min-height:50px;width:100%;margin:0;padding:0 14px;border:0;background:none;color:inherit;font:inherit;text-align:left;position:relative;cursor:pointer}
#cuSet .rw+.rw::before,#cuSet input+.rw::before,#cuSet .fold+.rw::before,#cuSet .fold .rw::before{content:'';position:absolute;top:0;left:46px;right:0;height:1px;background:rgba(236,234,230,.07)}
#cuSet .rw>svg,#cuSet .hd svg{width:20px;height:20px;flex:none;fill:none;stroke:#a3a19d;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#cuSet .rw .l{flex:none}
#cuSet .rw .v{margin-left:auto;min-width:0;display:flex;align-items:center;gap:6px;color:#a3a19d;justify-content:flex-end}
#cuSet .v>svg{width:12px;height:16px;flex:none;fill:none;stroke:#74726f;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#cuSet .cv{width:34px;height:34px;border-radius:7px;background:#2a2a2e center/cover;transition:opacity .3s}
#cuSet input,#cuSet select{font:inherit;font-size:16px;color:#e8e6e2;background:none;border:0;outline:0;padding:0;margin:0;text-align:right;min-width:0;border-radius:6px;-webkit-appearance:none;appearance:none}
#cuSet input::placeholder{color:#74726f}
#cuSet select{cursor:pointer;text-align-last:right;text-overflow:ellipsis;max-width:190px}#cuSet select option{color:#111;background:#fff}
#cuSet input:focus-visible,#cuSet select:focus-visible,#cuSet button:focus-visible{outline:2px solid rgba(236,234,230,.55);outline-offset:2px}
#cuSet .v.a{flex:1}#cuSet .v.a input{width:100%}
#cuSet .n{width:74px;font-variant-numeric:tabular-nums}
#cuSet .pw{width:84px;letter-spacing:.18em;font-variant-numeric:tabular-nums}
#cuSet .sw{width:44px;height:26px;border-radius:99px;background:rgba(236,234,230,.16);position:relative;flex:none;transition:background .25s}
#cuSet .sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#a3a19d;transition:transform .28s cubic-bezier(.2,.8,.2,1),background .25s}
#cuSet [aria-checked=true] .sw{background:#ebe9e5}#cuSet [aria-checked=true] .sw::after{transform:translateX(18px);background:#121213}
#cuSet .fold{display:grid;grid-template-rows:0fr;opacity:0;visibility:hidden;transition:grid-template-rows .32s cubic-bezier(.2,.8,.2,1),opacity .28s,visibility .32s}
#cuSet .fold>div{overflow:hidden;min-height:0}#cuSet .fold.on{grid-template-rows:1fr;opacity:1;visibility:visible}
#cuSet .ln{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#a3a19d;font-size:14px}
#cuSet .ms{min-height:22px;padding:0 6px;font-size:14px;color:#a3a19d;opacity:0;transform:translateY(4px);transition:opacity .3s,transform .3s}
#cuSet .ms.on{opacity:1;transform:none}#cuSet .ms.er{color:#e9a19a}
#cuSet .busy{opacity:.45;pointer-events:none}
@media (max-width:640px){#cuSet .pn{top:auto;left:0;width:auto;max-height:88%;border-left:0;border-top:1px solid rgba(236,234,230,.09);border-radius:18px 18px 0 0;transform:translateY(100%)}}
@media (prefers-reduced-motion:reduce){#cuSet *{transition:none!important;animation:none!important}}`;
const I = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>', UD = '<svg viewBox="0 0 12 16" aria-hidden="true"><path d="M3 6l3-3 3 3M3 10l3 3 3-3"/></svg>';
const IC = { img: I('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4.5 16l4.5-4 4 3.500 2.500-2 4 3.500"/><circle cx="15" cy="9" r="1.300"/>'), who: I('<circle cx="12" cy="8.500" r="3.500"/><path d="M5 19.500c1-3.500 3.600-5 7-5s6 1.500 7 5"/>'), vol: I('<path d="M5 10v4M9 7v10M13 4v16M17 8v8M21 11v2"/>'),
  num: I('<path d="M5 7h14M5 17h14"/><circle cx="9" cy="7" r="2.200"/><circle cx="15" cy="17" r="2.200"/>'), eye: I('<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c5 5 5 11 0 16M12 4c-5 5-5 11 0 16"/>'), lock: I('<rect x="6" y="11" width="12" height="8.500" rx="2"/><path d="M8.500 11V8.500a3.500 3.500 0 0 1 7 0V11"/>'), copy: I('<rect x="9" y="9" width="11" height="11" rx="2.500"/><path d="M15 6.500V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h.5"/>') };
// 密码加密：和看板 Insights 的 sealPass / ensureWraps 同一套参数
const te = new TextEncoder(), b64 = u8 => btoa(String.fromCharCode(...u8)), ub = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const pbk = async (pass, salt) => crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, await crypto.subtle.importKey('raw', te.encode(pass || 'cu-open'), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const enc = async (key, t) => { const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(t))), o = new Uint8Array(12 + ct.length); o.set(iv); o.set(ct, 12); return b64(o); };
const seal = async pass => { const salt = crypto.getRandomValues(new Uint8Array(16)); return { pass, salt: b64(salt), chk: await enc(await pbk(pass, salt), 'ok') }; };
async function shrink(file) {
  const img = await createImageBitmap(file), k = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', .9));
}
window.cuSettings = async o => {
  if (document.getElementById('cuSet')) return;
  if (!document.getElementById('cuSetCss')) { const s = document.createElement('style'); s.id = 'cuSetCss'; s.textContent = CSS; document.head.appendChild(s); }
  const H = { Authorization: 'Bearer ' + o.key }, back = document.activeElement;
  const call = async (path, body) => { const r = await fetch(o.api + path, body ? { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { headers: H, cache: 'no-store' }), j = await r.json().catch(() => ({})); if (!j.ok) throw new Error(j.e || r.status); return j; };
  const load = async () => { const p = (await call('/lib')).projects.find(x => x.slug === o.slug); if (!p) throw new Error('none'); return p; };
  const el = document.createElement('div'); el.id = 'cuSet';
  el.innerHTML = '<div class="bk"></div><div class="pn" role="dialog" aria-modal="true" aria-label="项目设置" tabindex="-1"><div class="hd"><span>项目设置</span><button type="button" class="x" aria-label="关闭"><svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg></button></div><div class="ms on">读取中…</div></div>';
  document.body.appendChild(el); const pn = el.querySelector('.pn'); void el.offsetWidth; el.classList.add('on'); pn.focus({ preventScroll: true });
  const close = () => { removeEventListener('keydown', esck, true); if (document.activeElement && el.contains(document.activeElement)) document.activeElement.blur(); el.classList.remove('on'); setTimeout(() => el.remove(), 360); try { back && back.focus({ preventScroll: true }); } catch (e) {} };
  // 面板开着时键盘只归面板用（页面上的空格播放、方向键不响应）
  const esck = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } if (el.contains(e.target)) e.stopPropagation(); };
  addEventListener('keydown', esck, true); el.querySelector('.bk').onclick = el.querySelector('.x').onclick = close;
  let p; try { p = await load(); } catch (e) { const m = el.querySelector('.ms'); m.classList.add('er'); m.textContent = '没读到项目信息，检查网络再打开'; return; }
  let loud = p.loud || '', artist = p.artist || '', pass = p.pass || '', lastPass = pass, mode = p.mode === 'approve' ? 'approve' : p.once === 0 ? 'pass' : 'once';
  const PRE = ['off', '', '-9', '-7', 'min'], sel = () => PRE.includes(loud) ? loud : 'num', opt = (v, t) => '<option value="' + v + '">' + t + '</option>';
  el.querySelector('.ms').remove();
  pn.insertAdjacentHTML('beforeend', '<div class="cd"><button type="button" class="rw" id="csCv">' + IC.img + '<span class="l">封面</span><span class="v"><span class="cv"></span></span></button><input type="file" accept="image/*" id="csF" hidden>'
    + '<label class="rw">' + IC.who + '<span class="l">歌手</span><span class="v a"><input id="csA" maxlength="60" autocomplete="off" placeholder="未填写"></span></label></div>'
    + '<div class="cd"><label class="rw">' + IC.vol + '<span class="l">播放响度</span><span class="v"><select id="csL">' + opt('off', '原始响度') + opt('', '-14 LUFS') + opt('-9', '-9 LUFS') + opt('-7', '-7 LUFS') + opt('num', '自定义') + opt('min', '对齐最小声版本') + '</select>' + UD + '</span></label>'
    + '<div class="fold" id="csNf"><div><label class="rw">' + IC.num + '<span class="l">目标</span><span class="v"><input class="n" id="csN" inputmode="text" autocomplete="off" aria-label="目标响度，-24 到 -5">LUFS</span></label></div></div></div>'
    + '<div class="cd"><label class="rw">' + IC.eye + '<span class="l">审听方式</span><span class="v"><select id="csM">' + opt('once', '首位设备锁定') + opt('pass', '输对密码可进') + opt('approve', '申请制') + '</select>' + UD + '</span></label>'
    + '<button type="button" class="rw" role="switch" id="csP">' + IC.lock + '<span class="l">密码</span><span class="v"><span class="sw"></span></span></button>'
    + '<div class="fold" id="csPf"><div><label class="rw">' + IC.num + '<span class="l">4 位数字</span><span class="v"><input class="pw" id="csPw" type="tel" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="4 位密码"></span></label></div></div>'
    + '<button type="button" class="rw" id="csC">' + IC.copy + '<span class="ln">' + esc(p.url.replace('https://', '')) + '</span><span class="v" id="csCt">复制</span></button></div><div class="ms" role="status"></div>');
  const $ = id => el.querySelector('#' + id), ms = el.querySelector('.ms'); let mt = 0;
  const say = (t, er) => { clearTimeout(mt); ms.textContent = t; ms.classList.toggle('er', !!er); ms.classList.add('on'); if (er) ms.scrollIntoView({ block: 'nearest' }); mt = setTimeout(() => ms.classList.remove('on'), er ? 6000 : 1800); };
  const cvUrl = c => c ? 'url("' + o.api + c + '")' : 'url(/chefdao/assets/dao-cover.png)';
  const paint = () => { $('csL').value = sel(); $('csNf').classList.toggle('on', sel() === 'num'); if (sel() === 'num') $('csN').value = loud; $('csA').value = artist; $('csM').value = mode;
    $('csP').setAttribute('aria-checked', !!pass); $('csPf').classList.toggle('on', !!pass); $('csPw').value = pass; el.querySelector('.cv').style.backgroundImage = cvUrl(p.cover); };
  paint();
  // 一次只存一项，排队发；没存上就按原来的值重画
  let q = Promise.resolve();
  const save = (row, fn) => (q = q.then(async () => { row = row.closest('.rw'); row.classList.add('busy'); try { await fn(); say('已保存'); return true; } catch (e) { say(e.message === 'wrap' ? '密码已改，但单曲密码没更新完，打开一次 Insights 会自动补上' : '没保存上，已恢复原来的设置', true); return false; } finally { row.classList.remove('busy'); paint(); } }));
  const put = body => call('/lib/save', { slug: o.slug, ...body });
  const setLoud = (row, v) => save(row, async () => { if (v === loud) return; await put({ loud: v }); loud = v; window.cuLoud && window.cuLoud.tell(o.slug, v); });
  $('csL').onchange = e => { const v = e.target.value; if (v !== 'num') return setLoud(e.target, v);
    $('csNf').classList.add('on'); $('csN').value = PRE.includes(loud) ? '' : loud; $('csN').placeholder = '-24~-5'; $('csN').focus(); };
  $('csN').onchange = e => { const t = e.target.value.trim().replace(/[−–—]/g, '-'); let n = t === '' ? NaN : +t; if (n > 0) n = -n;   // 没打负号也认
    if (!(n >= -24 && n <= -5)) { say('目标要在 -24 到 -5 之间', true); paint(); return; }
    n = Math.round(n * 10) / 10; setLoud(e.target, n === -14 ? '' : String(n)); };
  $('csA').onchange = e => { const v = e.target.value.replace(/[\s,，、]+$/, '').trim(); save(e.target, async () => { if (v === artist) return; await put({ artist: v }); const old = artist; artist = v; o.artist && o.artist(v, old); }); };
  el.addEventListener('keyup', e => { if (e.key === 'Enter' && e.target.matches('input')) e.target.blur(); });
  $('csM').onchange = e => { const v = e.target.value; save(e.target, async () => { await put({ mode: v }); mode = v; }); };
  // 换密码：先存新密码，再用新密码把每首歌的密码重新包一遍（项目进得去，每首歌才能直接进）
  const setPass = (row, v) => save(row, async () => { if (v === pass) return;
    await put(await seal(v)); if (v) lastPass = v; pass = v; try { localStorage.setItem('review:pj:' + o.slug, v); } catch (e) {}
    try { const d = await load(), songs = new Map((await call('/radm/list')).songs.map(x => [x.slug, x.pass])), key = await pbk(d.pass, ub(d.salt)), wraps = [];
    for (const t of d.tracks) if (!t.wrap && songs.has(t.slug)) wraps.push({ song: t.slug, wrap: await enc(key, songs.get(t.slug)) });
    if (wraps.length) await call('/lib/wrap', { project: o.slug, wraps }); } catch (e) { throw new Error('wrap'); } });
  $('csP').onclick = e => setPass(e.currentTarget, pass ? '' : lastPass || String(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000));
  $('csPw').oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); };
  $('csPw').onchange = e => { if (e.target.value.length !== 4) { say('密码要 4 位数字', true); paint(); return; } setPass(e.target, e.target.value); };
  $('csC').onclick = async () => { const t = '《' + p.title + '》\n' + p.url + (pass ? '\n密码 ' + pass : ''); try { await navigator.clipboard.writeText(t); say('链接已复制'); } catch (e) { prompt('复制这段', t); } };
  $('csCv').onclick = () => $('csF').click();
  $('csF').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; save($('csCv'), async () => { const r = await fetch(o.api + '/lib/cover?p=' + o.slug, { method: 'PUT', headers: { ...H, 'Content-Type': 'image/jpeg' }, body: await shrink(f) }), j = await r.json(); if (!j.ok) throw new Error(); p.cover = j.cover || (await load()).cover; o.cover && o.cover(p.cover); }); };
};
})();
