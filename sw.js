// CUADRANTE · service worker (modo sin conexión)
// Primero pregunta a la red (así las actualizaciones llegan como siempre); si no hay red o tarda más de 4 s, usa la copia guardada.
// Solo toca index.html y festivos.json de esta carpeta: todo lo demás (Gist, Firebase, otras apps) pasa sin tocar.
var CACHE = 'cuadrante-offline-v1';
var BASE = self.registration.scope;
var CLAVES = ['', 'index.html', 'festivos.json'].map(function(f){ return new URL(f, BASE).href; });

function clave(u){ var x = new URL(u); return x.origin + x.pathname; }

self.addEventListener('install', function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(CLAVES.map(function(u){
      return fetch(u, {cache:'no-store'}).then(function(r){ if(r.ok) return c.put(u, r); }).catch(function(){});
    }));
  }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return k !== CACHE && k.indexOf('cuadrante-offline') === 0; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var k = clave(req.url);
  if(CLAVES.indexOf(k) < 0) return;
  e.respondWith(caches.open(CACHE).then(function(c){
    return c.match(k).then(function(guardado){
      var red = fetch(req, {cache:'no-store'}).then(function(r){
        if(r && r.ok){ c.put(k, r.clone()); }
        return r;
      });
      if(!guardado) return red;
      return Promise.race([
        red.catch(function(){ return guardado; }),
        new Promise(function(res){ setTimeout(function(){ res(guardado); }, 4000); })
      ]);
    });
  }));
});
