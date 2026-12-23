// 客户项目页的 service worker：只管新版本通知。收到推送 → 来 /cpush/last 取标题和内容 → 弹通知、图标亮红点；点开回到项目页
const API = 'https://stats.cumusic.work';
const sha16 = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => e.waitUntil((async () => {
  let n = { title: 'CU MUSIC', body: '有新版本', url: '/chefdao/review/ep/' };
  try {
    const sub = await self.registration.pushManager.getSubscription();
    if (sub) { const j = await (await fetch(API + '/cpush/last?e=' + await sha16(sub.endpoint), { cache: 'no-store' })).json(); if (j.ok && j.title) n = { title: j.title, body: j.body || '', url: j.url || n.url }; }
  } catch (err) {}
  try { if (self.navigator.setAppBadge) await self.navigator.setAppBadge(1); } catch (err) {}
  await self.registration.showNotification(n.title, { body: n.body, icon: '/chefdao/assets/dao-icon-180.png', data: { url: n.url }, tag: 'cu-ver-' + Date.now() });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); const url = (e.notification.data && e.notification.data.url) || '/chefdao/review/ep/';
  e.waitUntil((async () => { const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of cs) { if (c.url.includes('/chefdao/review/')) { await c.focus(); if (c.navigate && !c.url.endsWith(url)) await c.navigate(url).catch(() => {}); else c.postMessage('refresh'); return; } }
    await self.clients.openWindow(url); })()); });
