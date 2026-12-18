// Naikkan VERSI hanya jika ingin memaksa buang cache lama. Update isi index.html tidak perlu mengubah ini.
const VERSI = 'korelasi-v1';
const PRECACHE = [
  './', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.1/tesseract.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c =>
    Promise.all(PRECACHE.map(u => c.add(u).catch(() => {})))
  ).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSI).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sama = url.origin === location.origin;
  const halaman = req.mode === 'navigate' || (sama && /\/(index\.html)?$/.test(url.pathname));

  if (halaman) {
    // Halaman: ambil versi terbaru dari hosting; kalau offline pakai cache.
    e.respondWith(fetch(req).then(r => {
      const salin = r.clone();
      caches.open(VERSI).then(c => c.put('./index.html', salin));
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  // Library CDN, data OCR, dan aset lain: cache dulu, simpan otomatis saat pertama diambil.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r && (r.ok || r.type === 'opaque')) {
      const salin = r.clone();
      caches.open(VERSI).then(c => c.put(req, salin));
    }
    return r;
  })));
});
