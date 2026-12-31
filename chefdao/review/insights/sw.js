// Insights 的 service worker：只做一件事——收到推送后取最新通知内容并弹出（点开跳到对应页面）
const API = 'https://stats.cumusic.work';
const sha16 = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
self.addEventListener('install', () => self.skipWaiting());
// 打开就用上次存的页面（不黑屏、不等网络），后台悄悄取新版存起来；带 ?r= 的「刷新」和 no-store 的版本检查才直接上网
// 项目封面（stats.cumusic.work/cv/，文件名不会变）第一次看到就存，之后都从本机读
const PAGE = 'ins-page-v3', CV = 'ins-cv-v1';
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (u.origin === API && u.pathname.startsWith('/cv/')) {
    e.respondWith((async () => { const c = await caches.open(CV), hit = await c.match(r.url); if (hit) return hit;
      const res = await fetch(r); if (res.ok || res.type === 'opaque') c.put(r.url, res.clone()); return res; })());
    return;
  }
  if (u.origin !== location.origin) return;
  // 每个文件只存一份。脚本和样式带上 ?v= 版本号认：换了号就直接取新的，不拿旧脚本配新页面
  const ver = /\.(js|css)$/.test(u.pathname) && u.searchParams.get('v'), key = u.origin + u.pathname + (ver ? '?v=' + ver : '');
  const net = async c => { const res = await fetch(r); if (res.ok) { if (ver) await c.delete(key, { ignoreSearch: true }); await c.put(key, res.clone()); } return res; };
  if (r.cache === 'no-store' || u.searchParams.has('r')) {
    e.respondWith((async () => { const c = await caches.open(PAGE); try { return await net(c); } catch (err) { const hit = await c.match(key); if (hit) return hit; throw err; } })());
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(PAGE), hit = await c.match(key), up = net(c);
    if (hit) { e.waitUntil(up.catch(() => {})); return hit; }
    return up;
  })());
});
self.addEventListener('activate', e => e.waitUntil(Promise.all(['ins-page-v1', 'ins-page-v2'].map(k => caches.delete(k))).then(() => self.clients.claim())));
self.addEventListener('push', e => e.waitUntil((async () => {
  let n = { title: 'CU MUSIC', body: '有新动态', url: '/chefdao/review/insights/' };
  try {
    const sub = await self.registration.pushManager.getSubscription();
    if (sub) { const j = await (await fetch(API + '/push/last?e=' + await sha16(sub.endpoint), { cache: 'no-store' })).json(); if (j.ok && j.title) n = { title: j.title, body: j.body || '', url: j.url || n.url, silent: !!j.silent }; }
  } catch (err) {}
  // 客户意见先藏着：没来得及关掉推送的设备，评论类的换成一句中性的话、不出声（收到推送必须弹一条，不然苹果会取消订阅）
  let flag = '1';
  try { const r = await (await caches.open('cu-hush')).match('/chefdao/review/insights/__hush'); if (r) flag = await r.text(); } catch (err) {}
  const hush = flag === 'keep' || (flag !== '0' && Date.now() < Date.parse('2027-01-03T09:00:00+09:00'));   // 到期时间和 hush.js 一致
  if (hush) {
    const words = /评论|回复|反馈|意见|评分|评价|打分|留言|问卷/;
    if (words.test(n.title.replace(/《[^》]*》/g, ''))) n = { title: 'CU MUSIC', body: '有新动态', url: '/chefdao/review/insights/', silent: true };
    else n.body = n.body.split('\n').filter(l => !words.test(l)).join('\n');
  }
  await self.registration.showNotification(n.title, { body: n.body, icon: '/chefdao/assets/dao-icon-192.png', badge: '/chefdao/assets/dao-badge-96.png', data: { url: n.url }, silent: n.silent, tag: 'cu-' + Date.now() });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); let u = e.notification.data && e.notification.data.url || '/chefdao/review/insights/'; if (/review\/insights\/$/.test(u)) u += '#feed'; e.waitUntil(self.clients.openWindow(u)); });
