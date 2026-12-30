// 电脑版面（2026-12-30）：左边播放器（波形、播放键、歌词、确认按钮）一直钉在屏幕里，右边写意见，只有右边会往下走。
window.cuAppBuild = function () {
  const $ = q => document.querySelector(q), app = $('#app'); if (!app || $('#dkL')) return;
  const L = document.createElement('div'), R = document.createElement('div'); L.id = 'dkL'; R.id = 'dkR';
  app.prepend(L, R);
  const kids = [...app.children].slice(2), cut = kids.indexOf($('#plist')), sp = $('.sprog'), pl = $('#plist');
  kids.forEach((n, i) => { if (n !== pl) (i < cut && n !== sp ? L : R).append(n); });
  const mine = kids.filter(n => n.matches('.own,.pendbar,.ols'));   // 只有你的设备有的管理条，放右栏最上面
  ['#lyr', '#okbar'].forEach(q => { const n = $(q); if (n) L.append(n); });   // 歌词跟唱放在播放键下面；下一步的按钮放在左下，不会被意见推走
  R.prepend(...mine); if (sp) R.prepend(sp);
};
