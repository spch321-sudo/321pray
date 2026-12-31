/* 321禱告服事 Service Worker —— 自動更新版
   ‧ 每次發佈 V 都不同 → 瀏覽器偵測到 sw.js 位元組改變就安裝新 SW
   ‧ install：skipWaiting；預載用 cache:'reload' 繞過 HTTP 快取（GitHub Pages 會快取 10 分鐘）
   ‧ activate：刪舊快取、clients.claim，並通知所有頁面；背景中的舊頁面直接重新導向成新版
     （連「沒有更新程式碼的舊版頁面」也能被帶到新版）
   ‧ fetch：HTML／JS／JSON 網路優先（no-cache），離線才用快取；圖片快取優先；影音不攔截（Range 請求） */
var V = 'pr321-1.0.202610200230-vp1023-co1-gx1103-xz1103-au1103-xzm1103-rf1105-cs1109-ub1109-nv1109-st1205-pn1220-gn1220bc-bg1221h-pn1222-xc1224-sh1226-eco1230-hub1230-td1230-pf1230-gp1230-tp1230-srch1231';
var VER = '1.0.202610200230-vp1023-co1-gx1103-xz1103-au1103-xzm1103-rf1105-cs1109-ub1109-nv1109-st1205-pn1220-gn1220bc-bg1221h-pn1222-xc1224-sh1226-eco1230-hub1230-td1230-pf1230-gp1230-tp1230-srch1231';
var SHELL_WAIT = 1000;
var SHELL = ['./', './index.html', './eco321.js', "./bgm321.js", './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './hero-s.jpg', './c-zh.json', './c-zs.json', './c-en.json', './hero.jpg', './icon-32.png', './lang-zh.json', './lang-zs.json', './lang-en.json', './media.js', './coread.js', './peerjs.min.js', "./xz2.js", "./xzm.js", './music.json', './cpar.js'];
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(function (c) {
    return Promise.all(SHELL.map(function (u) { return fetch(new Request(u, { cache: 'reload' })).then(function (r) { if (r && r.ok) return c.put(u, r); })['catch'](function () { }); }));
  }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('pr321-') === 0 && k !== V; }).map(function (k) { return caches['delete'](k); }));
  }).then(function () { return self.clients.claim(); }).then(function () {
    return self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  }).then(function (cs) {
    cs.forEach(function (c) {
      try { if (c.url.indexOf(self.registration.scope) === 0) c.postMessage({ t: 'sw-updated', v: VER }); } catch (x) { }
      if (c.visibilityState === 'hidden' && c.navigate) { try { c.navigate(c.url); } catch (x) { } }
    });
  }));
});
self.addEventListener('message', function (e) { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET') return;
  var u = new URL(r.url); if (u.origin !== self.location.origin) return;
  var p = u.pathname;
  if (/\.(mp3|m4a|aac|wav|ogg|opus|mp4|mov|webm)$/i.test(p) || r.headers.get('range')) return;
  if (/version\.json$/.test(p)) { e.respondWith(fetch(p + '?t=' + Date.now(), { cache: 'no-store' })['catch'](function () { return new Response('{}', { headers: { 'Content-Type': 'application/json' } }); })); return; }
  var nav = r.mode === 'navigate' || /\.html$/.test(p) || /\/$/.test(p);
  var key = nav ? './index.html' : (/\.(json|js)$/.test(p) ? u.origin + p : r);
  if (nav || /\.(json|js|css)$/.test(p)) {
    /* rf1105：網路優先，但慢網路（超過 1 秒還沒回）就先用快取開，網路那份繼續下載並更新快取；只有導覽請求才可退回 index.html */
    e.respondWith(new Promise(function (resolve) {
      var done = false, tm = null;
      function fromCache() { return caches.match(key).then(function (h) { return h || caches.match(r, { ignoreSearch: true }).then(function (h2) { return h2 || (nav ? caches.match('./index.html') : null); }); }); }
      var net = fetch(nav ? u.origin + p + u.search : r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (resp) {
        if (resp && resp.ok) { var cp = resp.clone(); caches.open(V).then(function (c) { c.put(key, cp); }); }
        return resp;
      });
      tm = setTimeout(function () { fromCache().then(function (h) { if (h && !done) { done = true; resolve(h); } }); }, SHELL_WAIT);
      net.then(function (resp) { clearTimeout(tm); if (!done) { done = true; resolve(resp); } }, function () {
        clearTimeout(tm); if (done) return;
        fromCache().then(function (h) { done = true; resolve(h || new Response('', { status: 504 })); });
      });
    }));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(function (h) {
    return h || fetch(r).then(function (resp) { if (resp && resp.ok) { var cp = resp.clone(); caches.open(V).then(function (c) { c.put(r, cp); }); } return resp; });
  }));
});
