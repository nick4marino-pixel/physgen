/* PhysGen's offline helper for the light student page (student.html). build.py copies it to build/student-sw.js with the build's version.
   It only answers for student.html and the bank files (bank/<unit>.json) that page opens; every other request (the teacher's app, the
   teacher's sheet, fonts) goes to the network as usual. student.html registers it with the scope "student", so it never controls index.html.
   A new build has a new version, so it gets a new cache, and the old one is deleted once the new one is ready. */
const V = '__PG_BUILD__', CN = 'physgen-student-' + V, PAGE = new URL('student.html', self.location).href;
// a newer build's worker deletes this cache when it takes over: never bring it back (an old worker can still be finishing a request)
const box = async () => (await caches.has(CN)) ? caches.open(CN) : null;
const isBank = u => /\/bank\/[\w-]+\.json$/.test(u.pathname), ours = u => u.searchParams.get('v') === V; // a bank file of this build
// every network request gives up after a while: on Wi-Fi that hangs, a request that never ends would keep a new version from taking over
const get = (u, o, ms) => { const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms || 30000); return fetch(u, Object.assign({}, o, {signal:ac.signal})).finally(() => clearTimeout(t)); };
// Cloudflare answers student.html with a redirect to /student, and fetch() follows it. Chrome refuses to open a page from a response that
// came through a redirect ("This site can't be reached"), so a redirected response is copied into a plain one before it is kept or used.
const plain = async r => r && r.redirected ? new Response(await r.blob(), {status:r.status, statusText:r.statusText, headers:r.headers}) : r;
// the page at install: a copy from the HTTP cache may be an older build, so make sure it is this version
async function getPage(){ let r = await get(PAGE); if (!r.ok || !(await r.clone().text()).includes(V)) r = await get(PAGE, {cache:'reload'}); return plain(r); }
// this build's address for a unit's bank file (any version's address for it, from an older cache or an older page)
const mine = u => { const n = new URL(u.href); n.search = '?v=' + V; n.hash = ''; return n.href; };
// The units a student kept under an older build come along to this one, so a hub that opened offline still opens offline after an update.
// Each is fetched again for this version; if Wi-Fi drops, the old copy is kept instead (the offline fallback finds it). Run at install and
// again at activate (a unit first opened during the update visit lands in the old cache in between), before any old cache is deleted.
async function carry(c){
  const ks = (await caches.keys()).filter(k => k.startsWith('physgen-student-') && k !== CN);
  for (const k of ks){ const old = await caches.open(k);
    await Promise.all((await old.keys()).map(async q => { const u = new URL(q.url); if (!isBank(u)) return; const n = mine(u);
      if (await c.match(n)) return;
      try { const r = await get(n, {}, 20000); if (r.ok){ await c.put(n, r); return; } } catch {}
      if (!(await c.match(q, {ignoreSearch:true}))){ const r = await old.match(q); if (r) await c.put(q, r); }
    }));
  }
}
self.addEventListener('install', e => { e.waitUntil(caches.open(CN).then(async c => { const r = await getPage(); if (r.ok) await c.put(PAGE, r); await carry(c).catch(() => {}); }).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.open(CN).then(c => carry(c).catch(() => {})).then(() => caches.keys()).then(ks => Promise.all(ks.filter(k => k.startsWith('physgen-student-') && k !== CN).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET') return; const u = new URL(q.url);
  if (u.origin !== self.location.origin) return;
  // the page: this device's copy at once (fast on slow Wi-Fi, and offline), and a fresh copy is saved for next time
  if (u.href.split(/[?#]/)[0] === PAGE){
    // If anything here fails, the browser fetches the page itself, as if this worker weren't there
    e.respondWith(box().then(async c => {
      const hit = await plain(c && await c.match(PAGE)), net = get(q.url.split('#')[0], {cache:'no-cache'}, hit ? 15000 : 60000).then(plain).then(async r => { const b = r.ok && await box(); if (b) await b.put(PAGE, r.clone()); return r; });
      if (hit){ e.waitUntil(net.catch(() => {})); return hit; }
      return net;
    }).catch(() => fetch(q)));
    return;
  }
  // a unit's bank file: the same version never changes, so a kept copy is used; offline, any kept copy of that unit
  if (isBank(u)){
    e.respondWith(box().then(async c => {
      const hit = c && await c.match(q); if (hit) return hit;
      try { const r = await plain(await get(q)); if (c && r.ok){ if (ours(u)) await c.put(q, r.clone()); else e.waitUntil(keepMine(c, u)); } return r; }
      catch (err){ const any = await caches.match(q, {ignoreSearch:true}); if (any) return any; throw err; }
    }));
  }
});
// a page from an older build opened a unit this worker hasn't kept: keep this build's copy of it too
const keepMine = (c, u) => c.match(mine(u)).then(hit => hit || get(mine(u)).then(r => { if (r.ok) return c.put(mine(u), r); })).catch(() => {});
// The page asks the worker to keep what its first visit fetched before the worker was running (the page and its unit files).
// Only the worker writes to its cache, so a page from an older build can never bring back an old cache.
self.addEventListener('message', e => {
  const keep = e.data && Array.isArray(e.data.keep) ? e.data.keep : null; if (!keep) return;
  e.waitUntil(box().then(c => c && Promise.all(keep.slice(0, 60).map(x => { let u; try { u = new URL(String(x), self.location); } catch { return; }
    if (u.origin !== self.location.origin || !(u.href.split(/[?#]/)[0] === PAGE || isBank(u))) return;
    const k = u.href.split(/[?#]/)[0] === PAGE ? PAGE : mine(u); // an older page's unit files are kept as this build's copies
    return c.match(k).then(hit => hit || (k === PAGE ? getPage() : get(k)).then(r => { if (r.ok) return c.put(k, r); })).catch(() => {}); }))));
});
