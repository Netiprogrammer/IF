/* SolicitaIF · service worker
   Estratégia "rede primeiro": online, o site sempre vem atualizado; sem
   internet, usa a última cópia guardada. Assim nunca fica preso numa versão velha. */
'use strict';
const CACHE = 'solicitaif-v8';
const ARQUIVOS = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './js/core.js', './js/data.js', './js/auth.js', './js/ui.js', './js/arquivos.js', './js/backup.js', './js/views-public.js',
  './js/views-aluno.js', './js/views-secretaria.js', './js/docs.js', './js/main.js',
  './assets/logo-ifam.png', './assets/favicon.svg', './assets/icon-192.png',
  './fonts/plus-jakarta-sans-latin-400-normal.woff2', './fonts/plus-jakarta-sans-latin-500-normal.woff2',
  './fonts/plus-jakarta-sans-latin-600-normal.woff2', './fonts/plus-jakarta-sans-latin-700-normal.woff2',
  './fonts/plus-jakarta-sans-latin-800-normal.woff2'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
