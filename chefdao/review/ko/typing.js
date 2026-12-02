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

const LESSONS = [
  { t: '基本位', keys: 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ', tip: '左手放 ㅁㄴㅇㄹ（A S D F），右手放 ㅓㅏㅣ（J K L），两个食指摸到 F、J 上的小凸点', w: '나 너 아이 오이 하나 나라 머리 어머니 할머니 아니 엄마 언니 오리 미로 놀아 말 일' },
  { t: '上排', keys: 'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ', tip: '上排左手是辅音 ㅂㅈㄷㄱㅅ，右手是元音 ㅛㅕㅑㅐㅔ；打完手指回基本位', w: '가다 바다 사자 저기 여기 개 게 새 시계 학교 사랑 가방 지도 요리 영어 야간 생선 내일' },
  { t: '下排', keys: 'ㅋㅌㅊㅍㅠㅜㅡ', tip: '下排左手 ㅋㅌㅊㅍ，右手 ㅠㅜㅡ；ㅜ 和 ㅡ 都用右手食指、中指往下够', w: '커피 우유 기차 투표 크다 휴지 친구 음식 그림 우체국 컴퓨터 토요일 운동 춤 편지 버스' },
  { t: 'Shift 双辅音', keys: 'ㄲㄸㅃㅆㅉㅒㅖ', tip: '按住 Shift 再按 ㄱㄷㅂㅅㅈ 就是双辅音，ㅐㅔ 加 Shift 变 ㅒㅖ；用另一只手的小指按 Shift', w: '까치 빵 쓰다 짜다 얘기 예약 떡볶이 아빠 오빠 찌개 꽃 있다 했어요 씨 비싸다 예쁘다' },
  { t: '双收音', keys: 'ㄳㄵㄶㄺㄻㄼㅄ', tip: '双收音就是连着按两个辅音，比如 읽 = ㅇㅣㄹㄱ', w: '읽다 없다 앉다 많다 닭 삶 넓다 값 젊다 싫어요 괜히 끊다 여덟 맑다 밟다' },
  { t: '复合元音', keys: 'ㅘㅙㅚㅝㅞㅟㅢ', tip: '复合元音拆开打：ㅘ = ㅗ + ㅏ，ㅝ = ㅜ + ㅓ，ㅢ = ㅡ + ㅣ', w: '과자 사과 왜 회사 뭐 웨이터 귀 의사 위 괜찮아요 화장실 원 의자 최고 병원 외국어' },
  { t: '写作句子', keys: '., ?', tip: '写作要用 -습니다 / -ㅂ니다 体；句号是 . 键，问号是 Shift + /', w: '', s: ['저는 학생입니다.', '한국어를 공부합니다.', '이름이 무엇입니까?', '시간이 있으면 연락해 주십시오.', '감사합니다.', '첫째, 시간을 절약할 수 있다.', '그러므로 우리는 노력해야 한다.', '만나서 반갑습니다.'] }
];
const LEARNED = i => LESSONS.slice(0, i + 1).map(l => l.keys).join('').replace(/[ .,?]/g, '').split('').filter(j => J2K[j] || SPLIT[j]);
const rnd = a => a[Math.floor(Math.random() * a.length)];
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function lessonItems(i) {
  const L = LESSONS[i], items = [];
  if (!L.s) {   // 先单键：本课的键多出，学过的键混一点
    const nw = L.keys.split(''), old = LEARNED(i).filter(j => !nw.includes(j));
    for (let r = 0; r < 3; r++) items.push({ k: Array.from({ length: 5 }, () => Array.from({ length: 3 }, () => Math.random() < .7 || !old.length ? rnd(nw) : rnd(old)).join('')).join(' ') });
    shuf(L.w.split(' ')).slice(0, 10).forEach(k => items.push({ k, z: (WBY[k] || {}).z }));
  } else shuf(L.s).slice(0, 6).forEach(k => items.push({ k }));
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
window.tyStep = () => {
  const ty = ST.ty || { lv: 0 }, pd = pDay(), lv = ty.lv || 0, cur = pd.ty || pd.tySkip ? 1 : 0;
  if (lv < LESSONS.length) return { k: 'ty', name: `打字 · 第 ${lv + 1} 课 ${LESSONS[lv].t}`, why: lv ? '正确率 90% 过关就进下一课；写作和机考都靠它' : '先认键位：插上韩语键盘，输入法不用切', cur, need: 1, min: 4, go: () => tyStart(lv) };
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
  T.flat = []; T.toks.forEach((t, ti) => t.seq.forEach((j, si) => T.flat.push({ j, ti, si })));
  T.m = 0; T.wbad = 0; T.reveal = !it.dict;
  if (it.dict) setTimeout(() => say(it.k, 0.85), 250);
}
function kbHtml() {
  const row = r => `<div class="tyr">${r.map(c => `<span class="tyk${c === 'KeyF' || c === 'KeyJ' ? ' bump' : ''}" data-c="${c}"><b>${KEYS[c][0]}</b>${KEYS[c][1] ? `<i>${KEYS[c][1]}</i>` : ''}</span>`).join('')}</div>`;
  return `<div class="tykb">${ROWS.map(row).join('')}<div class="tyr"><span class="tyk sh" data-c="Shift">Shift</span><span class="tyk spc" data-c="Space">space</span><span class="tyk" data-c="Comma"><b>,</b></span><span class="tyk" data-c="Period"><b>.</b></span><span class="tyk" data-c="Slash"><b>/</b><i>?</i></span></div></div>`;
}
function tyRender(first) {
  const it = T.items[T.i], nx = T.flat[T.m], L = T.lv >= 0 ? LESSONS[T.lv] : null;
  const line = T.toks.map((t, ti) => {
    const done = nx ? ti < nx.ti : true, cur = nx && ti === nx.ti;
    const show = done || T.reveal ? t.ch : '';
    if (cur) { const p = partial(t.parts, nx.si); return `<span class="tyc cur">${p ? `<em>${esc(p)}</em>` : ''}${T.reveal && t.ch !== ' ' ? `<u>${esc(t.ch)}</u>` : (t.ch === ' ' ? '␣' : '<u>□</u>')}</span>`; }
    return `<span class="tyc${done ? ' ok' : ''}">${t.ch === ' ' ? ' ' : esc(show || '□')}</span>`;
  }).join('');
  const hint = nx && T.reveal ? (() => { const k = J2K[nx.j]; return k ? `下一键 <b>${esc(nx.j)}</b>${k.sh ? ' · 按住 Shift' : ''}${FING[k.c.replace('Key', '')] ? ' · ' + FING[k.c.replace('Key', '')] : ''}` : ''; })() : (it.dict ? '听发音打出来 · 打错一下会给提示' : '');
  $('tyHead').innerHTML = `<div class="bar"><div class="fill" style="width:${T.i / T.items.length * 100}%"></div></div><div class="tys">${T.k0 ? spm() + ' 타/分 · ' : ''}${acc()}%</div>`;
  if (first) $('tyTip').innerHTML = L ? `<b>第 ${T.lv + 1} 课 · ${esc(L.t)}</b>${esc(L.tip)}` : '<b>听写打词</b>听发音打出整个词，打完自动下一个；🔊 可以重听';
  $('tyCard').innerHTML = `${it.z ? `<div class="tyz">${esc(it.z)}</div>` : ''}<div class="tyline ko">${line}</div><div class="tyh">${hint}</div>${it.dict ? '<button class="tyau" id="tyAu">🔊 再听</button>' : ''}`;
  if ($('tyAu')) $('tyAu').onclick = () => say(it.k, 0.8);
  document.querySelectorAll('#ty .tyk').forEach(e => e.classList.remove('nx'));
  if (nx && T.reveal) { const k = J2K[nx.j]; if (k) { const e = document.querySelector(`#ty .tyk[data-c="${k.c}"]`); e && e.classList.add('nx'); if (k.sh) document.querySelector('#ty .tyk.sh').classList.add('nx'); } }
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
    if (it.dict && T.wbad === 3) say(it.k, 0.7);
    return tyRender();
  }
  T.ok++; T.m++; flash(e.code, 'hit');
  if (T.m < T.flat.length) return tyRender();
  const it = T.items[T.i]; T.log.push({ k: it.k, ok: T.wbad <= 1 });
  if (it.dict) eWord(it.k, T.wbad <= 1, !(ST.w || {})[it.k]);
  tyRender(); T.over = true;
  setTimeout(() => { T.over = false; T.i++; if (T.i >= T.items.length) return tyDone(); tyLoad(); tyRender(); }, it.dict ? 650 : 250);
}, true);
function tyDone() {
  const a = acc(), s = spm(), sec = Math.round((actNow() - T.a0) / 1000), pd = pDay(), t = today();
  let msg;
  ST.ty = ST.ty || { lv: 0 }; ST.ty.best = ST.ty.best || {};
  if (T.lv >= 0) {
    const pass = a >= 90; ST.ty.best[T.lv] = { acc: a, spm: s };
    if (pass && ST.ty.lv === T.lv) ST.ty.lv = T.lv + 1;
    msg = pass ? (T.lv + 1 < LESSONS.length ? `第 ${T.lv + 1} 课过了 ✓ 明天练第 ${T.lv + 2} 课：${LESSONS[T.lv + 1].t}` : '键位课全部过了 ✓ 从明天起改成听写打词') : `正确率 ${a}%，90% 过关，明天再练这一课`;
  } else { const n = T.log.filter(x => x.ok).length; msg = `${T.log.length} 个词，${n} 个一次打对；打错的已放回刷词复习`; }
  pd.ty = (pd.ty || 0) + 1;
  if (ST.day !== t) { ST.day = t; ST.dayXp = 0; }
  const xp = 10 + Math.round(a / 20); ST.xp += xp; ST.dayXp += xp;
  mAdd(sec); save(); push({ lesson: 'typing', dur: sec, xp, items: T.log.map(x => ({ id: 'TY:' + x.k, ok: x.ok ? 1 : 0 })) });
  const nx = planNext();
  $('tyCard').innerHTML = `<div class="tydone"><h2>${a >= 90 ? '打完了 ✓' : '打完了'}</h2><div class="tyst"><div><b>${a}%</b><small>正确率</small></div><div><b>${s}</b><small>타/分</small></div><div><b>${Math.max(1, Math.round(sec / 60))}</b><small>分钟</small></div></div><p>${esc(msg)}</p><button class="btn green" id="tyNx">${nx ? '开始下一步：' + esc(nx.name) : '回首页'}</button></div>`;
  $('tyHead').innerHTML = ''; document.querySelectorAll('#ty .tyk').forEach(e => e.classList.remove('nx'));
  T.over = true;
  $('tyNx').onclick = () => { T = null; if (nx) nx.go(); else { show('home'); renderHome(); } };
}
window.tyQuit = () => { if (T && T.k0 && T.i) { mAdd(Math.round((actNow() - T.a0) / 1000)); save(); } T = null; show('home'); renderHome(); };
window.tySkip = () => { pDay().tySkip = 1; save(); T = null; show('home'); renderHome(); toast('今天先跳过打字'); };
window.tyKb = kbHtml;
})();
