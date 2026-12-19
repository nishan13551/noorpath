// Noorpath offline support: keeps visited pages, app assets and API answers,
// and plays surahs the listener downloaded (see lib/offline.ts).
const AUDIO_CACHE = "noor-audio-v1";
const PAGE_CACHE = "noor-pages-v1";
const ASSET_CACHE = "noor-assets-v1";
const AUDIO_HOST = "download.quranicaudio.com";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(PAGE_CACHE).then((cache) => cache.add("/")).catch(() => undefined));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  const keep = [AUDIO_CACHE, PAGE_CACHE, ASSET_CACHE];
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("noor-") && !keep.includes(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// Waits for the network, but on a slow connection falls back to the saved copy
// after a few seconds (the fresh answer is still saved for next time).
async function networkFirst(request, cacheName, fallback, wait = 2500) {
  const cache = await caches.open(cacheName);
  const network = fetch(request).then((response) => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  });
  const saved = () => cache.match(request, { ignoreVary: true }).then((hit) => hit || (fallback && cache.match(fallback)));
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
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, PAGE_CACHE, "/"));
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
