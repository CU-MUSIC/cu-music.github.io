/* 客户意见先藏起来（默认藏）。只是不显示、不推送：服务器上的数据一条不删不改，客户页面不受影响。
   恢复：铃铛 → 通知设置最下面「恢复显示客户意见」，按设备记（insights:hush = '0' 是显示）。
   做法：看板读接口回来的数据先在这里去掉评论、反馈、评分、留言，页面其余代码照常画。
   这里只改读回来的副本，写接口用到的字段一个都不动。必须排在 work.js 等脚本前面。 */
(() => {
  const FLAG = 'insights:hush';
  let on = true; try { on = localStorage.getItem(FLAG) !== '0'; } catch (e) {}
  const WORDS = /评论|回复|反馈|意见|评分|评价|打分|留言|问卷|私信/;
  const OK_TITLE = /订单|下单|需求|申请|下载|付款|已付|定金|优惠码|日报|周报|月报|开始听|在听/;
  const noLines = s => String(s || '').split('\n').filter(l => !WORDS.test(l)).join('\n');
  const arr = x => Array.isArray(x) ? x : [];

  // 「错过的通知」：只留订单、申请、下载、付款这类；其余（包括认不出的）先不显示
  const seenKey = 'insights:hushseen';
  let dropped = 0;
  const missedOk = x => { const t = String(x.title || '').replace(/《[^》]*》/g, ''); return OK_TITLE.test(t) && !WORDS.test(t); };

  const RULES = {
    '/q': j => {
      j.feedback = []; j.replies = [];
      arr(j.rows).forEach(r => { r.notes = 0; });
      // 「确认整首通过」「反馈完毕」不显示；延长时限、下载、付款照常
      j.acts = arr(j.acts).filter(a => a.kind !== 'ok' || String(a.ver || '').startsWith('ext:'));
    },
    '/radm/feed': j => {
      j.items = arr(j.items).filter(x => x.k !== 'survey').map(x => {
        if (x.k === 'chat' && !/^hanp：/i.test(x.t || '')) return { ...x, t: String(x.t || '').split('：')[0] + ' 发来消息', s: '' };
        if (x.k === 'inbox') return { ...x, s: '' };
        return x;
      });
    },
    '/radm/todo': j => { j.comments = []; },
    '/radm/missed': j => {
      let seen = 0; try { seen = +localStorage.getItem(seenKey) || 0; } catch (e) {}
      const all = arr(j.items), keep = all.filter(missedOk);
      dropped = all.length - keep.length;
      j.items = keep.filter(x => !(x.ts <= seen)).map(x => ({ ...x, body: noLines(x.body) }));
    },
    '/survey/list': j => { j.surveys = []; },
    '/room/list': j => { arr(j.rooms).forEach(r => { r.res = { cms: [], scs: {} }; }); },
    '/hp': j => {
      arr(j.projects).forEach(p => arr(p.tracks).forEach(t => { t.items = []; t.notes = 0; }));
      j.feed = arr(j.feed).filter(x => !WORDS.test(x.title || '')).map(x => ({ ...x, body: '' }));
    },
    '/hp/admin': j => { arr(j.log).forEach(x => { if (x.kind === 'done' || x.kind === 'undo') x.info = ''; }); },
    '/inbox/list': j => { arr(j.files).forEach(f => { f.note = ''; }); },
  };
  const clean = (path, j) => { if (on && j && RULES[path]) RULES[path](j); return j; };

  // service worker 读不到 localStorage，开关另存一份在缓存里给它看
  try { if (window.caches) caches.open('cu-hush').then(c => c.put('/chefdao/review/insights/__hush', new Response(on ? '1' : '0'))).catch(() => {}); } catch (e) {}

  window.cuHush = {
    on, clean,
    set(v) { try { localStorage.setItem(FLAG, v ? '1' : '0'); } catch (e) {} },
    // 这台设备的通知设置：藏着的时候评论、回复、反馈汇总三项强制关掉，原来的值记下来，恢复时还原
    prefs(p) {
      if (!on || !p || !p.types) return p;
      const t = p.types, d = p.dig || { on: 0, at: '13:00' };
      try { if (!localStorage.getItem('insights:hushprefs')) localStorage.setItem('insights:hushprefs', JSON.stringify({ fb: t.fb === 0 ? 0 : 1, reply: t.reply === 0 ? 0 : 1, dig: d })); } catch (e) {}
      return { ...p, types: { ...t, fb: 0, reply: 0 }, dig: { ...d, on: 0 } };
    },
    needsOff: p => on && !!(p && p.types && (p.types.fb !== 0 || p.types.reply !== 0 || (p.dig && p.dig.on))),
    // 恢复后还原：返回要发给服务器的设置；没记过就返回 null
    restored(p) {
      if (on || !p || !p.types) return null;
      let o = null; try { o = JSON.parse(localStorage.getItem('insights:hushprefs') || 'null'); } catch (e) {}
      return o ? { ...p, types: { ...p.types, fb: o.fb, reply: o.reply }, dig: o.dig } : null;
    },
    restoredDone() { try { localStorage.removeItem('insights:hushprefs'); } catch (e) {} },
    // 「知道了」：有藏着的条目时不让服务器清空（不然没看过的就没了），只在这台设备记一下看到哪
    missedKeep: () => on && dropped > 0,
    missedSeen(items) { try { localStorage.setItem(seenKey, String(Math.max(0, ...items.map(x => +x.ts || 0)))); } catch (e) {} },
  };
  if (!on) return;

  // 上次存在本机的待办缓存里带着留言条数，先清掉
  try { const td = JSON.parse(localStorage.getItem('insights:todo') || 'null'); if (td) { td.comments = []; localStorage.setItem('insights:todo', JSON.stringify(td)); } } catch (e) {}

  const F = window.fetch.bind(window);
  window.fetch = (u, o) => F(u, o).then(r => {
    const s = typeof u === 'string' ? u : (u && u.url) || '';
    if (!r.ok || String((o && o.method) || 'GET').toUpperCase() !== 'GET') return r;
    if (!/^(https:\/\/stats\.cumusic\.work|http:\/\/localhost:8787)\//.test(s)) return r;
    const path = new URL(s).pathname;
    if (!RULES[path]) return r;
    return r.json().then(j => new Response(JSON.stringify(clean(path, j)), { status: r.status, headers: { 'Content-Type': 'application/json' } }));
  });
})();
