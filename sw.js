/* AfroPDF service worker: makes the app open with no internet after the first visit.
   When you change any file, bump VERSION so phones fetch the new copy.
   It only touches AfroPDF's own caches (names starting with PREFIX) and only
   handles requests inside AfroPDF's own folder, so other apps on the same site
   (for example other GitHub Pages apps) are never affected. */
var PREFIX = "afropdf-";
var VERSION = PREFIX + "v28";
var SCOPE = self.registration.scope;            /* e.g. https://you.github.io/afropdf/ */
var APP = ["./", "index.html", "manifest.webmanifest", "locales/en.json", "locales/sn.json", "locales/nd.json", "locales/to.json", "locales/ny.json",
           "icons/icon-192.png", "icons/icon-512.png", "icons/icon-180.png", "icons/logo.png", "icons/icon-maskable-512.png", "icons/lion.png", "icons/cfs-logo.png"];
var LIBS = ["https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js",
            "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js"];

function ours(url){ return url.indexOf(SCOPE)===0 || LIBS.indexOf(url)>=0; }

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(VERSION).then(function(c){
    return Promise.all([c.addAll(APP)].concat(LIBS.map(function(u){ return c.add(u).catch(function(){}); })));
  }).then(function(){ return self.skipWaiting(); }));
});

/* Delete only AfroPDF's older caches, never another app's */
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return k.indexOf(PREFIX)===0 && k!==VERSION; })
                         .map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

/* Open instantly from AfroPDF's cache, and refresh that cache quietly in the background */
self.addEventListener("fetch", function(e){
  var req=e.request;
  if(req.method!=="GET" || !ours(req.url)) return;
  e.respondWith(caches.open(VERSION).then(function(c){
    return c.match(req,{ignoreSearch:true}).then(function(hit){
      var net=fetch(req).then(function(res){
        if(res && res.ok) c.put(req,res.clone());
        return res;
      }).catch(function(){
        if(hit) return hit;
        if(req.mode==="navigate") return c.match(SCOPE+"index.html").then(function(r){ return r || Response.error(); });
        return Response.error();
      });
      if(hit){ e.waitUntil(net.catch(function(){})); return hit; }
      return net;
    });
  }));
});
