/* eslint-env serviceworker */
'use strict';

const VERSION = '1.2.1';
const CACHE_NAME = 'jami-sahih-v' + VERSION;
const FONT_CACHE = 'jami-sahih-fonts-v1';
const SHELL = [
  './',
  './index.html',
  './css/style.css?v=1.2.1',
  './js/data.js?v=1.2.1',
  './js/app.js?v=1.2.1',
  './manifest.json',
  './icons/favicon-32.png',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      // تجاهل ذاكرة المتصفح المؤقتة عند بناء نسخة التثبيت
      .then((cache) => cache.addAll(
        SHELL.map((url) => new Request(url, { cache: 'reload' }))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME && key !== FONT_CACHE)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // خطوط Google: تخزين مؤقت عند أول زيارة، ثم العمل دون إنترنت
  if (url.origin !== self.location.origin) {
    if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
      event.respondWith(
        caches.open(FONT_CACHE).then((cache) =>
          cache.match(request).then((cached) => {
            if (cached) return cached;
            return fetch(request).then((response) => {
              if (response && (response.status === 200 || response.type === 'opaque')) {
                cache.put(request, response.clone());
              }
              return response;
            }).catch(() => cached);
          })
        )
      );
    }
    return;
  }

  // التنقل: الشبكة أولاً ثم النسخة المخزنة
  if (request.mode === 'navigate') {
    event.respondWith(
      // تجاوز ذاكرة المتصفح المؤقتة لضمان وصول أحدث نسخة من الصفحة
      fetch(request, { cache: 'no-store' })
        .then((response) => {
          // لا تخزّن صفحات الخطأ (5xx) مكان واجهة التطبيق
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
            return response;
          }
          return caches.match('./index.html').then((cached) => cached || response);
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // بقية الملفات: الشبكة أولاً ثم النسخة المخزنة (لضمان تحديث الأصول)
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true }))
  );
});
