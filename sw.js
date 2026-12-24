/* 가계부 화면은 온라인에서 새로 받고, 연결 실패 시 마지막 저장본을 엽니다. */
var CACHE = 'gagyebu-v1';
var home = new URL('./', self.registration.scope).href;
var index = new URL('index.html', home).href;
var assets = ['manifest.json', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'].map(function(path){ return new URL(path, home).href; });

self.addEventListener('install', function(event){
  event.waitUntil(Promise.all([self.skipWaiting(), caches.open(CACHE).then(function(cache){
    return Promise.all([cache.addAll(assets), loadPage(new Request(home))]);
  }).catch(function(){})]));
});
self.addEventListener('activate', function(event){
  event.waitUntil(self.clients.claim());
});

async function loadPage(request){
  var response;
  try {
    response = await fetch(request, {cache:'no-store'});
  } catch(err) {}
  if(response && response.ok){
    if(response.status === 200 && !response.redirected && (response.headers.get('Content-Type') || '').includes('text/html')){
      try {
        var storage = await caches.open(CACHE);
        await storage.put(home, response.clone());
      } catch(err) {}
    }
    return response;
  }
  try {
    var cache = await caches.open(CACHE);
    var saved = await cache.match(home) || await cache.match(index);
    if(saved) return saved;
  } catch(err) {}
  return response || Response.error();
}

self.addEventListener('fetch', function(event){
  var request = event.request;
  if(request.method !== 'GET') return;
  var url = new URL(request.url);
  var path = url.origin + url.pathname;
  if(request.mode === 'navigate' && (path === home || path === index)){
    event.respondWith(loadPage(request));
  } else if(assets.includes(path)){
    event.respondWith(fetch(request).catch(async function(){
      var cache = await caches.open(CACHE);
      return await cache.match(path) || Response.error();
    }));
  }
});
