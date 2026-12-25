// 客户项目页的 service worker：管新版本和回复通知。收到推送 → 来 /cpush/last 取标题和内容 → 弹通知、图标亮红点；点开回到项目页
const API = 'https://stats.cumusic.work';
const sha16 = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
// 告诉制作方这条通知到了 / 点开了（只带项目、版本、时间、设备类型）
const report = (k, ev) => ev ? fetch(API + '/cpush/ev', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k, ...ev }) }).catch(() => {}) : null;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => e.waitUntil((async () => {
  let n = { title: 'CU MUSIC', body: '有新版本', url: '/chefdao/review/ep/' };
  let ev = null;
  try {
    const sub = await self.registration.pushManager.getSubscription();
    if (sub) { const e = await sha16(sub.endpoint), j = await (await fetch(API + '/cpush/last?e=' + e, { cache: 'no-store' })).json();
      if (j.ok && j.title) { n = { title: j.title, body: j.body || '', url: j.url || n.url }; ev = { e, project: (n.url.split('#')[1] || ''), t: j.ts, v: j.title }; } }
  } catch (err) {}
  try { if (self.navigator.setAppBadge) await self.navigator.setAppBadge(1); } catch (err) {}
  await self.registration.showNotification(n.title, { body: n.body, icon: '/chefdao/assets/dao-icon-180.png', data: { url: n.url, ev }, tag: 'cu-ver-' + Date.now() });
  await report('got', ev);   // 弹出来了才算送达
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); const url = (e.notification.data && e.notification.data.url) || '/chefdao/review/ep/';
  const said = report('open', e.notification.data && e.notification.data.ev);
  e.waitUntil((async () => { const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of cs) { if (c.url.includes('/chefdao/review/')) { await c.focus(); if (c.navigate && !c.url.endsWith(url)) await c.navigate(url).catch(() => self.clients.openWindow(url)); else c.postMessage('refresh'); return; } }
    await self.clients.openWindow(url); })()); e.waitUntil(Promise.resolve(said)); });
