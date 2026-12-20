/*
 * 필노트 서비스 워커
 * - 앱 파일(index.html·아이콘 등)을 저장해 두어 오프라인에서도 열리게 한다.
 * - 기록 데이터는 여기 저장하지 않는다(기록은 기기 localStorage에만 있음).
 * - 같은 주소(feelfill.github.io)를 쓰는 다른 앱의 캐시를 지우지 않도록 'pilnote-'로 시작하는 캐시만 정리한다.
 * 앱 파일을 바꿔 다시 배포할 때는 VERSION 숫자를 올려 주세요.
 */
var VERSION = 'pilnote-v10';
var FONT_CACHE = 'pilnote-fonts-v1';
var PREFIX = 'pilnote-';
var CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];
var FONT_HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSION)
      .then(function (cache) { return cache.addAll(CORE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k.indexOf(PREFIX) === 0 && k !== VERSION && k !== FONT_CACHE;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function withTimeout(promise, ms) {
  return new Promise(function (resolve, reject) {
    var timer = setTimeout(function () { reject(new Error('timeout')); }, ms);
    promise.then(function (v) { clearTimeout(timer); resolve(v); }, function (e) { clearTimeout(timer); reject(e); });
  });
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // 1) 화면 열기: 네트워크 우선(4초), 실패하면 저장해 둔 index.html
  if (req.mode === 'navigate') {
    event.respondWith(
      withTimeout(fetch(req), 4000).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put('./index.html', copy); });
        }
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (hit) {
          return hit || caches.match('./');
        }).then(function (hit) { return hit || Response.error(); });
      })
    );
    return;
  }

  // 2) 같은 사이트의 아이콘 등: 저장본을 바로 쓰고 뒤에서 새로 받아 둔다
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(VERSION).then(function (cache) {
        return cache.match(req, { ignoreSearch: true }).then(function (hit) {
          var net = fetch(req).then(function (res) {
            if (res && res.ok) cache.put(req, res.clone());
            return res;
          }).catch(function () { return null; });
          if (hit) {
            event.waitUntil(net);
            return hit;
          }
          return net.then(function (res) { return res || Response.error(); });
        });
      })
    );
    return;
  }

  // 3) 글꼴(Pretendard·JetBrains Mono): 한 번 받으면 저장본 우선
  if (FONT_HOSTS.indexOf(url.hostname) >= 0) {
    event.respondWith(
      caches.open(FONT_CACHE).then(function (cache) {
        return cache.match(req).then(function (hit) {
          if (hit) return hit;
          return fetch(req).then(function (res) {
            if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
            return res;
          });
        });
      })
    );
  }
});
