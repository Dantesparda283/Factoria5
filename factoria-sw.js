// Factoria Service Worker — offline cache
// Bump version number to force all browsers to fetch fresh files
const CACHE = 'factoria-v2';
const FILES = [
  './index.html',
  './factoria.webmanifest',
  './factoria-icon.png',
  './factoria-icon-512.png'
];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(cache){
      return Promise.allSettled(FILES.map(function(f){return cache.add(f);}));
    })
  );
  self.skipWaiting(); // take over immediately
});

self.addEventListener('activate', function(e){
  // Delete ALL old caches including factoria-v1
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(
        keys.filter(function(k){return k!==CACHE;})
            .map(function(k){
              console.log('Deleting old cache:', k);
              return caches.delete(k);
            })
      );
    })
  );
  self.clients.claim(); // take control of all open tabs immediately
});

self.addEventListener('fetch', function(e){
  // Network first for HTML — always get fresh game
  if(e.request.url.endsWith('.html')||e.request.url.endsWith('/')){
    e.respondWith(
      fetch(e.request).then(function(response){
        var clone=response.clone();
        caches.open(CACHE).then(function(cache){cache.put(e.request,clone);});
        return response;
      }).catch(function(){
        return caches.match('./index.html');
      })
    );
    return;
  }
  // Cache first for everything else
  e.respondWith(
    caches.match(e.request).then(function(cached){
      if(cached)return cached;
      return fetch(e.request).then(function(response){
        if(response&&response.status===200){
          var clone=response.clone();
          caches.open(CACHE).then(function(cache){cache.put(e.request,clone);});
        }
        return response;
      }).catch(function(){return caches.match('./index.html');});
    })
  );
});
