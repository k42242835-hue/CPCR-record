/* ICU 약사전 서비스 워커 — 앱 설치 + 오프라인 열기
   micu.html 은 네트워크 우선(새 배포가 바로 반영), 실패하면 캐시 */
const CACHE = 'micu-v1';
const CORE = ['./micu.html', './micu-manifest.json', './micu-icon-192.png', './micu-icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;           // CDN(Tesseract) 등은 그대로 통과
  if (url.pathname.endsWith('/micu.html') || url.pathname.endsWith('/micu-manifest.json')){
    e.respondWith(fetch(req).then(r => {
      const cp = r.clone();
      caches.open(CACHE).then(c => c.put(req, cp));
      return r;
    }).catch(() => caches.match(req)));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
