// Noorpath offline support: keeps visited pages, app assets and API answers,
// and plays surahs the listener downloaded (see lib/offline.ts).
const AUDIO_CACHE = "noor-audio-v1";
const PAGE_CACHE = "noor-pages-v1";
const PRECACHE = ["/", "/today", "/quran"];
const ASSET_CACHE = "noor-assets-v1";
const AUDIO_HOST = "download.quranicaudio.com";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(PAGE_CACHE)
      .then((cache) => Promise.all(PRECACHE.map((path) => cache.add(path).catch(() => undefined))))
      .catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  const keep = [AUDIO_CACHE, PAGE_CACHE, ASSET_CACHE];
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("noor-") && !keep.includes(key)).map((key) => caches.delete(key))))
      // Lets the browser start loading the page while this worker wakes up.
      .then(() => self.registration.navigationPreload?.enable().catch(() => undefined))
      .then(() => self.clients.claim()),
  );
});

// Shown instead of the phone's "server stopped responding" error when the
// connection drops and this page was never saved: it retries by itself.
function offlinePage() {
  const html = `<!doctype html><html lang="bn"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0f2a24"><title>Noorpath</title>
<style>html,body{height:100%;margin:0}body{display:grid;place-items:center;background:#0f2a24;color:#f3efe2;
font:16px/1.5 system-ui,-apple-system,sans-serif;text-align:center;padding:24px;box-sizing:border-box}
main{max-width:340px}h1{font-size:1.25rem;margin:0 0 8px}p{margin:0 0 6px;opacity:.85}
button{margin-top:18px;font:inherit;font-weight:600;padding:12px 26px;border:0;border-radius:999px;background:#d8b45a;color:#1b1a14}
small{display:block;margin-top:14px;opacity:.6}</style></head><body><main>
<h1>ইন্টারনেট সংযোগ দুর্বল</h1><p>Weak or no internet connection.</p>
<p>সংযোগ ফিরলে পাতাটি নিজে থেকেই খুলবে।</p>
<button onclick="location.reload()">আবার চেষ্টা করুন · Try again</button>
<small id="s"></small></main><script>
var n=0,s=document.getElementById("s");
function retry(){fetch(location.href,{cache:"no-store"}).then(function(r){if(r.ok)location.reload()}).catch(function(){})}
addEventListener("online",retry);
setInterval(function(){n++;s.textContent="…"+n;retry()},4000);
</script></body></html>`;
  return new Response(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

// A redirected response cannot answer a page load in Safari; copy it.
function clean(response) {
  if (!response || !response.redirected) return response;
  return response.blob().then((body) => new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  }));
}

// Page loads: the fresh page if the network answers within a few seconds,
// else the saved copy; the network gets a second try before giving up, and a
// page load never ends in the browser's error screen.
async function page(event) {
  const { request } = event;
  const cache = await caches.open(PAGE_CACHE).catch(() => null);
  const saved = async () => {
    if (!cache) return undefined;
    return cache.match(request, { ignoreVary: true, ignoreSearch: true });
  };
  const load = async () => {
    const preload = await Promise.resolve(event.preloadResponse).catch(() => undefined);
    let response = preload;
    if (!response) {
      try {
        response = await fetch(request);
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 1200));
        response = await fetch(request);
      }
    }
    if (response.ok && cache) event.waitUntil(cache.put(request, response.clone()).catch(() => undefined));
    return response;
  };
  const network = load();
  network.catch(() => undefined);
  let timer;
  const slow = new Promise((resolve) => { timer = setTimeout(resolve, 2500); })
    .then(saved)
    .then((hit) => hit || network);
  try {
    return await clean(await Promise.race([network, slow]));
  } catch {
    return (await clean(await saved().catch(() => undefined))) || offlinePage();
  } finally {
    clearTimeout(timer);
  }
}

// Waits for the network, but on a slow connection falls back to the saved copy
// after a few seconds (the fresh answer is still saved for next time).
async function networkFirst(request, cacheName, wait = 2500) {
  const cache = await caches.open(cacheName);
  const network = fetch(request).then((response) => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  });
  const saved = () => cache.match(request, { ignoreVary: true });
  let timer;
  const slow = new Promise((resolve) => { timer = setTimeout(resolve, wait); })
    .then(saved).then((hit) => hit || network);
  try {
    return await Promise.race([network, slow]);
  } catch (error) {
    const cached = await saved();
    if (cached) return cached;
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

// Surah text and tafsir only change with a deploy: answer from the saved copy
// at once and refresh it in the background.
async function staleWhileRevalidate(event, cacheName) {
  const { request } = event;
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request).then((response) => {
    if (response.ok) return cache.put(request, response.clone()).then(() => response);
    return response;
  });
  if (cached) {
    event.waitUntil(network.catch(() => undefined));
    return cached;
  }
  return network;
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function downloadedAudio(request) {
  const cached = await (await caches.open(AUDIO_CACHE)).match(request.url);
  if (!cached) return fetch(request);
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") || "");
  // An opaque copy cannot be sliced; the media element then reads it whole.
  if (!range || cached.type === "opaque") return cached;
  const blob = await cached.blob();
  const size = blob.size;
  let start = range[1] === "" ? Math.max(0, size - Number(range[2])) : Number(range[1]);
  let end = range[1] !== "" && range[2] !== "" ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start >= size || start > end) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": cached.headers.get("content-type") || "audio/mpeg",
      "Content-Length": String(end - start + 1),
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Accept-Ranges": "bytes",
    },
  });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.hostname === AUDIO_HOST) {
    event.respondWith(downloadedAudio(request));
    return;
  }
  if (url.origin !== self.location.origin) return;
  // Files to save (the desktop widget) go straight to the network, never into a cache.
  if (url.pathname.startsWith("/downloads/")) return;
  if (request.mode === "navigate") {
    event.respondWith(page(event));
  } else if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || /\.(?:woff2?|png|svg|ico|webmanifest)$/.test(url.pathname)) {
    event.respondWith(cacheFirst(request));
  } else if (/^\/api\/(?:chapter|recitation-text|tafsir|verse)\//.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(event, PAGE_CACHE));
  } else if (url.pathname.startsWith("/api/") || url.searchParams.has("_rsc")) {
    event.respondWith(networkFirst(request, PAGE_CACHE));
  }
});

// Daily reminder (Android Chrome, installed app): the phone wakes this about
// once a day; the text follows the language saved by the page.
self.addEventListener("periodicsync", (event) => {
  if (event.tag !== "daily-reading") return;
  event.waitUntil(
    caches.open(PAGE_CACHE)
      .then((cache) => cache.match("/reminder-language"))
      .then((hit) => (hit ? hit.text() : "bn"))
      .catch(() => "bn")
      .then((language) => self.registration.showNotification(
        language === "en" ? "Time for today's reading" : "আজকের তিলাওয়াতের সময়",
        {
          body: language === "en" ? "Read or listen to a few ayahs today." : "আজ কয়েকটি আয়াত পড়ুন বা শুনুন।",
          icon: "/icons/noorpath-192.png",
          badge: "/icons/noorpath-192.png",
          tag: "daily-reading",
          data: { url: "/" },
        },
      )),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const open = windows.find((client) => client.url.startsWith(self.location.origin));
      return open ? open.focus().then((client) => client.navigate?.(target)) : self.clients.openWindow(target);
    }),
  );
});
