// 韩语打字（12-02 加）：두벌식 键位课 → 听写打词。按物理键位（e.code）判断，跟电脑当前输入法无关。
// ST.ty = { lv: 下一课序号, best: { 课号: { acc, spm } } }；今天做没做记在 pDay().ty
(() => {
const KEYS = { KeyQ: 'ㅂㅃ', KeyW: 'ㅈㅉ', KeyE: 'ㄷㄸ', KeyR: 'ㄱㄲ', KeyT: 'ㅅㅆ', KeyY: 'ㅛ', KeyU: 'ㅕ', KeyI: 'ㅑ', KeyO: 'ㅐㅒ', KeyP: 'ㅔㅖ',
  KeyA: 'ㅁ', KeyS: 'ㄴ', KeyD: 'ㅇ', KeyF: 'ㄹ', KeyG: 'ㅎ', KeyH: 'ㅗ', KeyJ: 'ㅓ', KeyK: 'ㅏ', KeyL: 'ㅣ',
  KeyZ: 'ㅋ', KeyX: 'ㅌ', KeyC: 'ㅊ', KeyV: 'ㅍ', KeyB: 'ㅠ', KeyN: 'ㅜ', KeyM: 'ㅡ' };
const ROWS = [['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'], ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL'], ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM']];
const FING = { Comma: "右中指", Period: "右无名指", Slash: "右小指", Space: "拇指", Q: '左小指', A: '左小指', Z: '左小指', W: '左无名指', S: '左无名指', X: '左无名指', E: '左中指', D: '左中指', C: '左中指', R: '左食指', F: '左食指', V: '左食指', T: '左食指', G: '左食指', B: '左食指',
  Y: '右食指', H: '右食指', N: '右食指', U: '右食指', J: '右食指', M: '右食指', I: '右中指', K: '右中指', O: '右无名指', L: '右无名指', P: '右小指' };
const J2K = {}; for (const [c, s] of Object.entries(KEYS)) { J2K[s[0]] = { c, sh: false }; if (s[1]) J2K[s[1]] = { c, sh: true }; }
Object.assign(J2K, { ' ': { c: 'Space', sh: false }, '.': { c: 'Period', sh: false }, ',': { c: 'Comma', sh: false }, '?': { c: 'Slash', sh: true } });
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
const SPLIT = { ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ', ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
const sp = j => (SPLIT[j] || j).split('');
// 一个字 → 要按的 jamo 序列，以及每一段（初声/中声/终声）有几下，用来画「打到一半」的样子
function strokes(ch) {
  const c = ch.charCodeAt(0) - 0xAC00;
  if (c < 0 || c > 11171) return { seq: sp(ch), parts: null };
  const l = CHO[Math.floor(c / 588)], v = JUNG[Math.floor(c % 588 / 28)], t = JONG[c % 28].trim();
  const vs = sp(v), ts = t ? sp(t) : [];
  return { seq: [l, ...vs, ...ts], parts: { l, v, vs, t, ts } };
}
function partial(p, m) {   // 打了 m 下时，这个字显示成什么
  if (!p || m <= 0) return '';
  if (m === 1) return p.l;
  const syl = (v, t) => String.fromCharCode(0xAC00 + CHO.indexOf(p.l) * 588 + JUNG.indexOf(v) * 28 + JONG.indexOf(t || ' '));
  const vm = m - 1;
  if (vm < p.vs.length) return syl(p.vs[0]);
  const tm = vm - p.vs.length;
  if (!tm) return syl(p.v);
  if (tm < p.ts.length) return syl(p.v, p.ts[0]);
  return syl(p.v, p.t);
}

// 零基础：一课只学 1–3 个新键（像打字软件那样），先单键 → 拼音节 → 只用学过的键的真词；过关当天就能接着下一课
const LESSONS = [
  { t: '食指 ㄹ ㅓ', keys: 'ㄹㅓ', tip: '两个食指放在 F、J 上（摸得到小凸点），其余手指自然搭在旁边；眼睛看屏幕，不看键盘' },
  { t: '中指 ㅇ ㅏ', keys: 'ㅇㅏ', tip: '中指放 D、K；打完手指回到原位' },
  { t: '无名指 ㄴ ㅣ', keys: 'ㄴㅣ', tip: '无名指放 S、L' },
  { t: '小指 ㅁ', keys: 'ㅁ', tip: '左小指放 A。到这里，基本位 ㅁㄴㅇㄹ / ㅓㅏㅣ 就齐了' },
  { t: '食指往里 ㅎ ㅗ', keys: 'ㅎㅗ', tip: '左食指往右一格是 ㅎ（G），右食指往左一格是 ㅗ（H），打完缩回 F、J' },
  { t: '食指往上 ㄱ ㅕ', keys: 'ㄱㅕ', tip: '左食指往上是 ㄱ（R），右食指往上是 ㅕ（U）' },
  { t: '中指往上 ㄷ ㅑ', keys: 'ㄷㅑ', tip: '左中指往上是 ㄷ（E），右中指往上是 ㅑ（I）' },
  { t: '食指斜上 ㅅ ㅛ', keys: 'ㅅㅛ', tip: 'ㅅ 在 T（左食指往右上），ㅛ 在 Y（右食指往左上）' },
  { t: '无名指往上 ㅈ ㅐ', keys: 'ㅈㅐ', tip: '左无名指往上是 ㅈ（W），右无名指往上是 ㅐ（O）' },
  { t: '小指往上 ㅂ ㅔ', keys: 'ㅂㅔ', tip: '左小指往上是 ㅂ（Q），右小指往上是 ㅔ（P）' },
  { t: '往下 ㅜ ㅠ', keys: 'ㅜㅠ', tip: 'ㅜ 在 N（右食指往下），ㅠ 在 B（左食指往右下）' },
  { t: '往下 ㅡ ㅍ', keys: 'ㅡㅍ', tip: 'ㅡ 在 M（右食指往下），ㅍ 在 V（左食指往下）' },
  { t: '左下排 ㅊ ㅌ ㅋ', keys: 'ㅊㅌㅋ', tip: '左手往下一排：中指 ㅊ（C）、无名指 ㅌ（X）、小指 ㅋ（Z）' },
  { t: 'Shift 双辅音', keys: 'ㄲㄸㅃㅆㅉㅒㅖ', tip: '一只手的小指按住 Shift，另一只手按 ㄱㄷㅂㅅㅈ 就是双辅音；ㅐㅔ 加 Shift 变 ㅒㅖ' },
  { t: '复合元音', keys: 'ㅘㅙㅚㅝㅞㅟㅢ', cv: 1, tip: '复合元音拆开打：ㅘ = ㅗ + ㅏ，ㅝ = ㅜ + ㅓ，ㅢ = ㅡ + ㅣ' },
  { t: '双收音', keys: 'ㄳㄵㄶㄺㄻㄼㅄ', cc: 1, tip: '双收音就是连着按两个辅音：읽 = ㅇ ㅣ ㄹ ㄱ，없 = ㅇ ㅓ ㅂ ㅅ' },
  { t: '写作句子', keys: '., ?', tip: '写作用 -습니다 / -ㅂ니다 体；句号 . ，问号 Shift + /', s: ['저는 학생입니다.', '한국어를 공부합니다.', '이름이 무엇입니까?', '시간이 있으면 연락해 주십시오.', '감사합니다.', '첫째, 시간을 절약할 수 있다.', '그러므로 우리는 노력해야 한다.', '만나서 반갑습니다.'] },
  { t: '机考段落', keys: '', tip: '机考写作全靠打字：54 题要打 600–700 字，先求不错，再求快', para: 1 }
];
const BASE = i => LESSONS.slice(0, i + 1).map(l => l.keys).join('').split('').filter(j => J2K[j]);
const rnd = a => a[Math.floor(Math.random() * a.length)];
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const VOW = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅛㅜㅠㅡㅣ';
// 这个词只用到第 i 课及以前学过的键（复合元音、双收音要到那一课才出现）
function canType(w, i) {
  const have = new Set(BASE(i)), cv = LESSONS.findIndex(l => l.cv) <= i, cc = LESSONS.findIndex(l => l.cc) <= i;
  return Array.from(w).every(ch => { const s = strokes(ch); if (!s.parts) return false; if (s.parts.vs.length > 1 && !cv) return false; if (s.parts.ts.length > 1 && !cc) return false; return s.seq.every(j => have.has(j)); });
}
function paraItems() {   // 机考段落：拿写作 51–54 题的范文，空填好，一句一行
  const Q = ((window.KO_TOPIK || {}).Q || []).filter(q => q.sec === 'W' && /W5[34]/.test(q.no));
  const out = [];
  shuf(Q).forEach(q => { let k = 0; const t = q.p.replace(/\[[^\]]*\]/g, '').replace(/\(\s*[㉠-㉣]\s*\)/g, () => (q.bl[k++] || {}).m || '').replace(/\s+/g, ' ');
    t.split(/(?<=[.?])\s+/).forEach(s => { s = s.trim(); if (s.length >= 8 && s.length <= 45 && /^[가-힣0-9 ,.?]+$/.test(s)) out.push(s); }); });
  return [...new Set(out)].slice(0, 6).map(k => ({ k, sent: 1 }));
}
function lessonItems(i) {
  const L = LESSONS[i], items = [];
  if (L.para) return paraItems();
  if (L.s) { shuf(L.s).slice(0, 6).forEach(k => items.push({ k, sent: 1 })); return items; }
  const nw = L.keys.split('').filter(j => J2K[j]), old = BASE(i).filter(j => !nw.includes(j));
  if (nw.length) {
    nw.forEach(j => items.push({ k: Array(4).fill(j + j + j).join(' '), intro: 1 }));   // 1. 每个新键单独按，先把位置按进手指里
    if (nw.length > 1) items.push({ k: Array.from({ length: 6 }, () => shuf(nw).join('')).join(' ') });
    if (old.length) items.push({ k: Array.from({ length: 6 }, () => Array.from({ length: 3 }, () => Math.random() < .6 ? rnd(nw) : rnd(old)).join('')).join(' ') });
  }
  const have = BASE(i), C = have.filter(j => CHO.includes(j)), V = have.filter(j => VOW.includes(j)), T = C.filter(j => JONG.includes(j));
  const syl = () => String.fromCharCode(0xAC00 + CHO.indexOf(rnd(C)) * 588 + JUNG.indexOf(rnd(V)) * 28 + (Math.random() < .3 && T.length ? JONG.indexOf(rnd(T)) : 0));
  if (C.length && V.length && !L.cv && !L.cc) for (let r = 0; r < 2; r++) items.push({ k: Array.from({ length: 6 }, () => syl()).join(' ') });   // 2. 拼音节
  const pool = [...new Set(WL.map(x => x.k).filter(k => /^[가-힣]{1,4}$/.test(k)))].filter(k => canType(k, i));
  const mustNew = k => Array.from(k).some(ch => strokes(ch).seq.some(j => nw.includes(j)) || (L.cv && strokes(ch).parts.vs.length > 1) || (L.cc && strokes(ch).parts.ts.length > 1));
  const ws = shuf(pool.filter(mustNew)).concat(shuf(pool.filter(k => !mustNew(k)))).slice(0, 8);   // 3. 真词：只用学过的键，优先含新键的
  ws.forEach(k => items.push({ k, z: (WBY[k] || {}).z }));
  return items;
}
function dictItems(n) {   // 听写：到期的词先，再挑会了一点的词；只要纯韩文
  const w = ST.w || {}, now = Date.now(), ok = x => /^[가-힣]{1,5}$/.test(x.k);
  const due = shuf(WL.filter(x => ok(x) && w[x.k] && w[x.k].due <= now));
  const known = shuf(WL.filter(x => ok(x) && w[x.k] && w[x.k].b >= 1 && !due.includes(x)));
  const rest = shuf(WL.filter(x => ok(x) && !w[x.k] && x.lv <= 2));
  return due.concat(known, rest).slice(0, n).map(x => ({ k: x.k, z: x.z, dict: true }));
}

let T = null;
const GOAL = 150;   // 机考写作速度目标（타/分）：54 题 700 字约 1700 下，150 타/分 打完要 12 分钟左右
const FCLS = { 小指: "f4", 无名指: "f3", 中指: "f2", 食指: "f1" };
const fcls = c => { const f = FING[c.replace("Key", "")] || ""; return FCLS[f.slice(1)] || ""; };
window.tyStep = () => {
  const ty = ST.ty || { lv: 0 }, pd = pDay(), lv = ty.lv || 0, cur = pd.ty || pd.tySkip ? 1 : 0;
  if (lv < LESSONS.length) return { k: 'ty', name: `打字 · 第 ${lv + 1}/${LESSONS.length} 课 ${LESSONS[lv].t}`, why: lv ? '90% 打对就过关，过了可以接着练下一课' : '零基础从这里开始：一课只学两个键，插上键盘就行，输入法不用切', cur, need: 1, min: 4, go: () => tyStart(lv) };
  // 键位课学完：单号日听写打词，双号日机考段落（练速度）
  const P = LESSONS.length - 1, b = (ty.best || {})[P];
  if (new Date().getDate() % 2 === 0) return { k: 'ty', name: '机考打字 · 写作段落 6 句', why: `机考目标 ${GOAL} 타/分${b ? `，上次 ${b.spm}` : ''}；54 题要打 600–700 字`, cur, need: 1, min: 5, go: () => tyStart(P) };
  return { k: 'ty', name: '听写打词 · 15 个', why: '听发音把词打出来，比选择题记得牢，也算进刷词', cur, need: 1, min: 5, go: () => tyStart(-1) };
};
window.tyStart = lv => {
  const items = lv < 0 ? dictItems(15) : lessonItems(lv);
  if (!items.length) return toast('还没有能听写的词，先刷一轮词');
  T = { lv, items, i: 0, m: 0, ok: 0, bad: 0, wbad: 0, a0: actNow(), k0: 0, log: [] };
  $('tyKbBox').innerHTML = kbHtml(); $('tyQuit').onclick = tyQuit; $('tySkip').onclick = tySkip;
  tyLoad(); show('ty'); tyRender(true);
};
function tyLoad() {
  const it = T.items[T.i];
  T.toks = Array.from(it.k).map(ch => ({ ch, ...strokes(ch) }));
  // 练键位时空格自动跳过，只有写作句子、机考段落要按空格
  T.flat = []; T.toks.forEach((t, ti) => { if (t.ch === ' ' && !it.sent) return; t.seq.forEach((j, si) => T.flat.push({ j, ti, si })); });
  T.m = 0; T.wbad = 0; T.reveal = !it.dict; T.hint = !!it.intro;
  if (it.dict) setTimeout(() => say(it.k, 0.85), 250);
}
function kbHtml() {
  const row = r => `<div class="tyr">${r.map(c => `<span class="tyk ${fcls(c)}${c === "KeyF" || c === "KeyJ" ? " bump" : ""}" data-c="${c}"><b>${KEYS[c][0]}</b>${KEYS[c][1] ? `<i>${KEYS[c][1]}</i>` : ''}</span>`).join('')}</div>`;
  return `<div class="tykb">${ROWS.map(row).join('')}<div class="tyr"><span class="tyk sh" data-c="Shift">Shift</span><span class="tyk spc" data-c="Space">space</span><span class="tyk" data-c="Comma"><b>,</b></span><span class="tyk" data-c="Period"><b>.</b></span><span class="tyk" data-c="Slash"><b>/</b><i>?</i></span></div><div class="tyleg"><span><i class="f1"></i>食指</span><span><i class="f2"></i>中指</span><span><i class="f3"></i>无名指</span><span><i class="f4"></i>小指</span></div></div>`;
}
function tyRender(first) {
  const it = T.items[T.i], nx = T.flat[T.m], L = T.lv >= 0 ? LESSONS[T.lv] : null;
  const line = T.toks.map((t, ti) => {
    const done = nx ? ti < nx.ti : true, cur = nx && ti === nx.ti;
    const show = done || T.reveal ? t.ch : '';
    if (cur) { const p = partial(t.parts, nx.si); return `<span class="tyc cur">${p ? `<em>${esc(p)}</em>` : ''}${T.reveal && t.ch !== ' ' ? `<u>${esc(t.ch)}</u>` : (t.ch === ' ' ? '␣' : '<u>□</u>')}</span>`; }
    return `<span class="tyc${done ? ' ok' : ''}">${t.ch === ' ' ? ' ' : esc(show || '□')}</span>`;
  }).join('');
  const hint = nx && T.reveal && T.hint ? (() => { const k = J2K[nx.j]; return k ? `下一键 <b>${esc(nx.j)}</b>${k.sh ? ' · 按住 Shift' : ''}${FING[k.c.replace('Key', '')] ? ' · ' + FING[k.c.replace('Key', '')] : ''}` : ''; })() : (it.dict ? '听发音打出来 · 打错一下会给提示' : nx ? '凭手感打，别低头看键盘 · 卡 3 秒或按错才亮键位' : '');
  $('tyHead').innerHTML = `<div class="bar"><div class="fill" style="width:${T.i / T.items.length * 100}%"></div></div><div class="tys">${T.k0 ? spm() + ' 타/分 · ' : ''}${acc()}%</div>`;
  if (first) $('tyTip').innerHTML = L ? `<b>第 ${T.lv + 1} 课 · ${esc(L.t)}</b>${esc(L.tip)}${T.lv + 1 < LESSONS.length ? '<button class="tyjump" id="tyJump">这课太简单，跳到下一课 →</button>' : ''}` : '<b>听写打词</b>听发音打出整个词，打完自动下一个；🔊 可以重听';
  $('tyCard').innerHTML = `${it.z ? `<div class="tyz">${esc(it.z)}</div>` : ''}<div class="tyline ko">${line}</div><div class="tyh">${hint}</div>${it.dict ? '<button class="tyau" id="tyAu">🔊 再听</button>' : ''}`;
  if ($('tyAu')) $('tyAu').onclick = () => say(it.k, 0.8);
  if (first && $('tyJump')) $('tyJump').onclick = () => { const n = T.lv + 1; ST.ty = ST.ty || { lv: 0 }; if ((ST.ty.lv || 0) < n) ST.ty.lv = n; save(); tyStart(n); };
  clearTimeout(T.idt); if (nx && T.reveal && !T.hint && !T.over) { const me = T; T.idt = setTimeout(() => { if (T === me && !T.over) { T.hint = true; tyRender(); } }, 3000); }
  document.querySelectorAll('#ty .tyk').forEach(e => e.classList.remove('nx'));
  if (nx && T.reveal && T.hint) { const k = J2K[nx.j]; if (k) { const e = document.querySelector(`#ty .tyk[data-c="${k.c}"]`); e && e.classList.add('nx'); if (k.sh) document.querySelector('#ty .tyk.sh').classList.add('nx'); } }
}
const acc = () => T.ok + T.bad ? Math.round(T.ok / (T.ok + T.bad) * 100) : 100;
const spm = () => { const s = (actNow() - T.k0) / 60000; return s > 0.05 ? Math.round(T.ok / s) : 0; };
function flash(c, cls) { const e = document.querySelector(`#ty .tyk[data-c="${c}"]`); if (!e) return; e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }
document.addEventListener('keydown', e => {
  if (!T || !$('ty').classList.contains('on') || T.over) return;
  if (e.metaKey || e.ctrlKey || e.altKey || /^(Shift|Caps|Tab|Escape|Backspace|Meta|Alt|Control)/.test(e.code)) return;
  e.preventDefault();
  const nx = T.flat[T.m]; if (!nx) return;
  const k = J2K[nx.j]; if (!T.k0) T.k0 = actNow();
  const hasSh = !!(KEYS[e.code] && KEYS[e.code][1]);
  const good = k && e.code === k.c && (k.sh ? e.shiftKey : !(e.shiftKey && hasSh));
  if (!good) {
    T.bad++; T.wbad++; flash(e.code, 'bad');
    const it = T.items[T.i];
    if (it.dict && !T.reveal) { T.reveal = true; }   // 听写打错一下就把键位提示亮出来
    T.hint = true;   // 按错才亮这一键的位置
    if (it.dict && T.wbad === 3) say(it.k, 0.7);
    return tyRender();
  }
  T.ok++; T.m++; flash(e.code, 'hit'); T.hint = !!T.items[T.i].intro;   // 打对了提示再藏起来
  if (T.m < T.flat.length) return tyRender();
  const it = T.items[T.i]; T.log.push({ k: it.k, ok: T.wbad <= 1 });
  if (it.dict) eWord(it.k, T.wbad <= 1, !(ST.w || {})[it.k]);
  tyRender(); T.over = true;
  setTimeout(() => { T.over = false; T.i++; if (T.i >= T.items.length) return tyDone(); tyLoad(); tyRender(); }, it.dict ? 650 : 250);
}, true);
function tyDone() {
  const a = acc(), s = spm(), sec = Math.round((actNow() - T.a0) / 1000), pd = pDay(), t = today();
  let msg, more = null;
  ST.ty = ST.ty || { lv: 0 }; ST.ty.best = ST.ty.best || {};
  if (T.lv >= 0) {
    const pass = a >= 90, L = LESSONS[T.lv]; ST.ty.best[T.lv] = { acc: a, spm: s };
    if (pass && (ST.ty.lv || 0) === T.lv) ST.ty.lv = T.lv + 1;
    if (L.para) msg = s >= GOAL ? `${s} 타/分，到机考目标了 ✓` : `${s} 타/分，机考目标 ${GOAL}；先求不错，速度会自己上来`;
    else if (pass && T.lv + 1 < LESSONS.length) { msg = `第 ${T.lv + 1} 课过了 ✓ 手还热的话，接着练第 ${T.lv + 2} 课：${LESSONS[T.lv + 1].t}`; more = T.lv + 1; }
    else msg = pass ? '键位课全部过了 ✓ 以后这一步轮流练听写打词和机考段落' : `正确率 ${a}%，90% 过关；慢一点，看着屏幕上亮的键打，再来一次`;
    if (!pass && !L.para) more = T.lv;
  } else { const n = T.log.filter(x => x.ok).length; msg = `${T.log.length} 个词，${n} 个一次打对；打错的已放回刷词复习`; }
  pd.ty = (pd.ty || 0) + 1;
  if (ST.day !== t) { ST.day = t; ST.dayXp = 0; }
  const xp = 10 + Math.round(a / 20); ST.xp += xp; ST.dayXp += xp;
  mAdd(sec); save(); push({ lesson: 'typing', dur: sec, xp, items: T.log.map(x => ({ id: 'TY:' + x.k, ok: x.ok ? 1 : 0 })) });
  const nx = planNext();
  $('tyCard').innerHTML = `<div class="tydone"><h2>${a >= 90 ? '打完了 ✓' : '打完了'}</h2><div class="tyst"><div><b>${a}%</b><small>正确率</small></div><div><b>${s}</b><small>타/分</small></div><div><b>${Math.max(1, Math.round(sec / 60))}</b><small>分钟</small></div></div><p>${esc(msg)}</p>${more != null ? `<button class="btn green" id="tyMore">${more === T.lv ? '再练一次这一课' : `接着练第 ${more + 1} 课`}</button>` : ''}<button class="btn ${more != null ? 'ghost' : 'green'}" id="tyNx">${nx ? '开始下一步：' + esc(nx.name) : '回首页'}</button></div>`;
  if ($('tyMore')) $('tyMore').onclick = () => tyStart(more);
  $('tyHead').innerHTML = ''; document.querySelectorAll('#ty .tyk').forEach(e => e.classList.remove('nx'));
  T.over = true;
  $('tyNx').onclick = () => { T = null; if (nx) nx.go(); else { show('home'); renderHome(); } };
}
window.tyQuit = () => { if (T) clearTimeout(T.idt); if (T && T.k0 && T.i) { mAdd(Math.round((actNow() - T.a0) / 1000)); save(); } T = null; show('home'); renderHome(); };
window.tySkip = () => { pDay().tySkip = 1; save(); T = null; show('home'); renderHome(); toast('今天先跳过打字'); };
window.tyKb = kbHtml;

// 刷词「打出来」的电脑版：按物理键位一个字母一个字母打（不用切输入法）。
// 先凭记忆打；按错一下就亮出这一下该按的字母和键位，卡 4 秒也亮；「不会」= 整个词亮出来照着打。
let GD = null;
window.tyGuide = (box, k, done) => {
  const toks = Array.from(k).map(ch => ({ ch, ...strokes(ch) })), flat = [];
  toks.forEach((t, ti) => { if (t.ch === ' ') return; t.seq.forEach((j, si) => { if (J2K[j]) flat.push({ j, ti, si }); }); });
  GD = { box, toks, flat, m: 0, wbad: 0, reveal: false, hint: false, idk: false, done };
  box.innerHTML = `<div class="tyg"><div class="tyline ko" data-g="line"></div><div class="tyh" data-g="h"></div>${kbHtml()}</div>`;
  gdRender();
};
window.tyGuideIdk = () => { if (!GD || GD.over) return; GD.idk = GD.reveal = GD.hint = true; gdRender(); };
window.tyGuideOff = () => { if (GD) clearTimeout(GD.idt); GD = null; };
function gdRender() {
  const g = GD, nx = g.flat[g.m], q = s => g.box.querySelector(`[data-g="${s}"]`);
  q('line').innerHTML = g.toks.map((t, ti) => {
    if (t.ch === ' ') return ' ';
    const done = nx ? ti < nx.ti : true, cur = nx && ti === nx.ti;
    if (cur) { const p = partial(t.parts, nx.si); return `<span class="tyc cur">${p ? `<em>${esc(p)}</em>` : ''}<u>${g.reveal ? esc(t.ch) : '□'}</u></span>`; }
    return `<span class="tyc${done ? ' ok' : ''}">${done || g.reveal ? esc(t.ch) : '□'}</span>`;
  }).join('');
  const k = nx && J2K[nx.j], f = k && FING[k.c.replace('Key', '')];
  q('h').innerHTML = !nx ? '' : g.hint && k ? `下一下 <b>${esc(nx.j)}</b>${k.sh ? ' · 按住 Shift' : ''}${f ? ' · ' + f : ''}` : '凭记忆打，不用切输入法 · 按错或卡 4 秒会提示 · 回车 = 不会 · 空格 = 再听';
  g.box.querySelectorAll('.tyk').forEach(e => e.classList.remove('nx'));
  if (nx && g.hint && k) { const e = g.box.querySelector(`.tyk[data-c="${k.c}"]`); e && e.classList.add('nx'); if (k.sh) { const s = g.box.querySelector('.tyk.sh'); s && s.classList.add('nx'); } }
  clearTimeout(g.idt); if (nx && !g.hint && !g.over) g.idt = setTimeout(() => { if (GD === g && !g.over) { g.hint = true; gdRender(); } }, 4000);
}
document.addEventListener('keydown', e => {
  if (!GD || GD.over || !document.body.contains(GD.box)) return;
  if (e.metaKey || e.ctrlKey || e.altKey || /^(Shift|Caps|Tab|Escape|Backspace|Meta|Alt|Control|Enter|Space)/.test(e.code)) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const g = GD, nx = g.flat[g.m]; if (!nx) return;
  const k = J2K[nx.j], hasSh = !!(KEYS[e.code] && KEYS[e.code][1]);
  const good = k && e.code === k.c && (k.sh ? e.shiftKey : !(e.shiftKey && hasSh));
  const fl = (cls) => { const el = g.box.querySelector(`.tyk[data-c="${e.code}"]`); if (el) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); } };
  if (!good) { g.wbad++; g.hint = true; fl('bad'); return gdRender(); }
  g.m++; fl('hit'); g.hint = g.idk;
  if (g.m < g.flat.length) return gdRender();
  g.over = true; gdRender(); clearTimeout(g.idt);
  g.done({ ok: !g.idk && g.wbad <= 1, wbad: g.wbad, idk: g.idk });
}, true);
})();
