/* ICU 약사전 서비스 워커 — 앱 설치 + 오프라인 열기
   micu.html 은 늘 네트워크에서 먼저 받아(브라우저 캐시도 건너뛰고) 새 배포가 바로 반영되고,
   인터넷이 없을 때만 캐시를 쓴다. */
const CACHE = 'micu-v11';
const CORE = ['./micu.html', './micu-manifest.json', './micu-icon-192.png', './micu-icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(CORE).catch(() => {}))   // 오프라인 설치여도 설치는 진행
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;          // CDN(Tesseract) 등은 그대로 통과

  const isPage = req.mode === 'navigate'
    || url.pathname.endsWith('/micu.html')
    || url.pathname.endsWith('/micu-manifest.json');
  if (isPage){
    e.respondWith(
      fetch(req, {cache: 'no-store'})                  // HTTP 캐시에 남은 옛 사본을 쓰지 않는다
        .then(r => {
          if (r && r.ok){
            const cp = r.clone();
            caches.open(CACHE).then(c => c.put(req, cp)).catch(() => {});
          }
          return r;
        })
        .catch(() => caches.match(req).then(hit => hit || caches.match('./micu.html')))
    );
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
