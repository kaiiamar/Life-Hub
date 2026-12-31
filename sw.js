// ============================================================
// Life Hub service worker — offline-first app shell (4.0)
// ============================================================
// Bump VERSION whenever the shell asset list changes. The versioned cache
// supersedes the ?v= query strings on the script/style tags in index.html
// (those are left in place — harmless). On activate, only stale Life Hub
// shell/runtime caches are deleted; unrelated origin caches are preserved.
var VERSION='v100';
var SHELL_PREFIX='lifehub-shell-';
var RUNTIME_PREFIX='lifehub-runtime-';
var CACHE=SHELL_PREFIX+VERSION;
var RUNTIME_CACHE=RUNTIME_PREFIX+VERSION;

// App shell — precached at install time. Paths are relative to the SW scope
// (/Life-Hub/ on GitHub Pages, / on Vercel), so they resolve on both origins. The ?v= query strings on
// the live tags are stripped by matching with {ignoreSearch:true} on fetch.
var SHELL=[
  './',
  'index.html',
  'manifest.json',
  'style-new.css',
  'icon-192.jpg',
  'icon-512.jpeg',
  'physio-video-placeholder.svg',
  // Only the Dashboard cover is needed for an offline first paint. Other covers
  // and gallery photos are cached at runtime by the network-first branch below.
  'assets/covers/today-daily-planner.webp',
  // Self-hosted fonts used by style-new.css, so titles and body text work offline.
  'assets/fonts/CormorantGaramond-latin.woff2',
  'assets/fonts/CormorantGaramond-Italic-latin.woff2',
  'assets/fonts/DMSans-latin.woff2',
  'js/state.js',
  'js/persistence.js',
  'js/navigation.js',
  'js/training-plan-v1.js',
  'js/workout-engine.js',
  'js/routine.js',
  'js/dashboard.js',
  'js/habits.js',
  'js/workouts.js',
  'js/daily-basics.js',
  'js/finance.js',
  'js/reviews.js',
  'js/insights.js',
  'js/modals.js',
  'js/planner.js',
  'js/tracker.js',
  'js/upkeep.js',
  'js/life-hub-v75.js',
  'js/init.js'
];

// Resolve shell entries to absolute pathnames for fast fetch-time matching.
var SHELL_PATHS=SHELL.map(function(p){return new URL(p,self.location).pathname});

// Precache entries independently so one temporary asset failure does not
// discard an otherwise usable offline shell.
self.addEventListener('install',function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(cache){
      return Promise.all(SHELL.map(function(asset){
        // Fetch a version-stamped URL so GitHub Pages' CDN can't hand back a
        // stale copy from before the deploy, then store it under the plain path.
        var busted=asset+(asset.indexOf('?')===-1?'?':'&')+'sw='+VERSION;
        return fetch(busted,{cache:'no-store'}).then(function(res){
          if(!res||!res.ok)throw new Error('HTTP '+(res&&res.status));
          return cache.put(asset,res);
        }).catch(function(err){
          console.warn('Shell asset was not cached:',asset,err);
        });
      }));
    })
  );
});

self.addEventListener('message',function(event){
  if(event.data&&event.data.type==='SKIP_WAITING')self.skipWaiting();
});

// Drop only stale Life Hub caches, leaving unrelated origin caches alone.
self.addEventListener('activate',function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        var owned=k.indexOf(SHELL_PREFIX)===0||k.indexOf(RUNTIME_PREFIX)===0;
        if(owned&&k!==CACHE&&k!==RUNTIME_CACHE)return caches.delete(k);
      }));
    }).then(function(){return self.clients.claim()})
  );
});

function isShellAsset(url){
  return SHELL_PATHS.indexOf(url.pathname)!==-1;
}

// Fetch strategy:
//   • Non-GET (POST etc.) → passthrough, never cached.
//   • Cross-origin (Firebase, Vercel, fonts, CDN) → passthrough, never cached.
//   • Same-origin shell assets → cache-first (ignoreSearch handles ?v=).
//   • Other same-origin GETs → network-first, cache as fallback.
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET')return;
  var url;
  try{url=new URL(req.url)}catch(err){return}
  if(url.origin!==self.location.origin)return; // never touch cross-origin (Firebase/Vercel/etc.)

  if(isShellAsset(url)){
    e.respondWith(
      caches.open(CACHE).then(function(cache){
        return cache.match(req,{ignoreSearch:true}).then(function(cached){
          if(cached)return cached;
          return fetch(req).then(function(res){
            if(!res||!res.ok)return res;
            return cache.put(req,res.clone()).then(function(){return res},function(){return res});
          }).catch(function(){
            // Last resort for navigations — fall back to the cached shell.
            return cache.match('index.html',{ignoreSearch:true});
          });
        });
      })
    );
    return;
  }

  // Network-first for everything else same-origin, storing successful
  // responses in a dedicated runtime cache for reliable offline fallback.
  e.respondWith(
    fetch(req).then(function(res){
      if(!res||!res.ok)return res;
      var copy=res.clone();
      return caches.open(RUNTIME_CACHE).then(function(cache){
        return cache.put(req,copy);
      }).then(function(){return res},function(){return res});
    }).catch(function(){
      return caches.open(RUNTIME_CACHE).then(function(cache){
        return cache.match(req,{ignoreSearch:true});
      }).then(function(cached){
        if(cached)return cached;
        if(req.mode==='navigate'){
          return caches.open(CACHE).then(function(cache){return cache.match('index.html',{ignoreSearch:true})});
        }
        return Response.error();
      });
    })
  );
});

// Handle push notifications from the backend
// Icon paths resolve against this worker's scope, so one file works on GitHub
// Pages (/Life-Hub/) and Vercel (/). An older backend's absolute
// /Life-Hub/ icon path is read as relative to the scope too.
function scopedUrl(path){
  var scope=self.registration.scope,clean=String(path||'icon-192.jpg').replace(/^\/Life-Hub\//,'');
  try{return new URL(clean,scope).href}catch(err){return new URL('icon-192.jpg',scope).href}
}
self.addEventListener('push',function(e){
  var data={title:'Life Hub',body:'Reminder'};
  try{data=e.data.json()||data}catch(err){}
  e.waitUntil(
    self.registration.showNotification(data.title||'Life Hub',{
      body:data.body,
      icon:scopedUrl(data.icon),
      badge:scopedUrl('icon-192.jpg'),
      vibrate:[200,100,200]
    })
  );
});

// Open app when notification is tapped: focus a Life Hub window inside this
// worker's scope, or open the scope itself.
self.addEventListener('notificationclick',function(e){
  e.notification.close();
  var scope=self.registration.scope;
  e.waitUntil(
    clients.matchAll({type:'window',includeUncontrolled:true}).then(function(list){
      for(var i=0;i<list.length;i++){
        if(list[i].url.indexOf(scope)===0&&'focus' in list[i])return list[i].focus();
      }
      if(clients.openWindow)return clients.openWindow(scope);
    })
  );
});
