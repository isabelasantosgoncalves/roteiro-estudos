const CACHE = 'roteiro-v12';
const pad = n => String(n).padStart(2, '0');
const SHELL = [
  './', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest',
  'icons/favicon-32.png', 'icons/favicon-64.png', 'icons/apple-touch-icon.png', 'icons/app-192.png', 'icons/app-512.png',
  'dados/roteiro.json', 'dados/cartoes.json', 'dados/revisao.json', 'dados/leitura.json', 'dados/materiais.json',
  ...Array.from({ length: 8 }, (_, i) => `dados/vocab-${i + 1}.json`),
  ...Array.from({ length: 16 }, (_, i) => `dados/gramatica-${pad(i + 1)}.json`)
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Só apaga caches antigos DESTE app: o endereço github.io é compartilhado com os outros apps (Despensa, Dossiê...).
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('roteiro-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Rede primeiro para os arquivos do app (atualizações aparecem), cache como reserva offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const own = url.origin === location.origin && url.pathname.startsWith(new URL(self.registration.scope).pathname);
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!own && !fonts) return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || c.match('index.html'))))
  );
});
