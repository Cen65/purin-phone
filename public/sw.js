/* Cache only this installation's scope, including GitHub project paths. */
const BASE = new URL(self.registration.scope);
const PREFIX = `purin-${BASE.pathname}-`;
const CACHE = `${PREFIX}v4`;
const resource = path => new URL(path, BASE).href;
const PRECACHE = ['', 'index.html', 'manifest.webmanifest', 'favicon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png'].map(resource);
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(PRECACHE)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if(request.method !== 'GET' || url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname)) return;
  const path = url.pathname.slice(BASE.pathname.length);
  if(path === 'commercial.json' || path.startsWith('api/') || path.startsWith('admin/')) return;
  if(request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if(response.ok) { const copy=response.clone(); event.waitUntil(caches.open(CACHE).then(cache=>cache.put(resource(''),copy))); }
      return response;
    }).catch(async()=>await caches.match(resource('')) ?? await caches.match(resource('index.html')) ?? Response.error()));
    return;
  }
  event.respondWith(caches.match(request).then(cached=>{
    const network=fetch(request).then(response=>{
      if(response.ok) { const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(request,copy))); }
      return response;
    }).catch(()=>cached ?? Response.error());
    if(cached)event.waitUntil(network);
    return cached ?? network;
  }));
});
