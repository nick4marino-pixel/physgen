/* ---------- Bus race ----------
   A live review game. Every group gets the same problems in its own order, with its own numbers. Each student sees their
   group's problem on their own computer; the first right answer moves the group's bus and sends the whole group on.
   The smartboard shows every bus on one route. The race runs through the teacher's own ratings sheet (version 4 of its
   Apps Script): positions live in the script's cache for six hours, and nothing about the race is kept after that. */

// The part of the sheet's script that runs a race. It goes inside heatScript, so no backticks or dollar-brace in here.
const BUS_GS = String.raw`
// ---------- Bus race: live positions for a review game (kept six hours, in the script's cache) ----------
const RACE_ID_ = /^[a-z0-9]{6,24}$/, RKEY_ = /^[a-f0-9]{32}$/, DEV_ = /^[\w-]{4,40}$/;
const RACE_TTL_ = 21600, RACE_LV_ = {mild:1, medium:1.5, spicy:2};
function raceCache_(){ return CacheService.getScriptCache(); }
function raceGet_(id){ const c = raceCache_().get('race:' + id); return c ? JSON.parse(c) : null; }
function racePut_(r){ raceCache_().put('race:' + r.id, JSON.stringify(r), RACE_TTL_); }
function raceNew_(d){
  const id = String(d.id || ''), key = String(d.key || ''), o = d.r || {};
  if (!RACE_ID_.test(id) || !RKEY_.test(key) || typeof d.d !== 'string' || d.d.length > 900000) return {ok:false, why:'bad'};
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const old = raceGet_(id); if (old && old.key !== key) return {ok:false, why:'taken'};
    const c = raceCache_(), parts = [];
    for (let i = 0; i < d.d.length; i += 90000) parts.push(d.d.slice(i, i + 90000));
    const put = {}; parts.forEach((p, i) => { put['race:' + id + ':d' + i] = p; }); put['race:' + id + ':dn'] = String(parts.length);
    c.putAll(put, RACE_TTL_);
    const gs = (Array.isArray(o.g) ? o.g : []).slice(0, 8).map(x => ({nm:String((x && x.nm) || 'Group').slice(0, 30), c:String((x && x.c) || '#2563eb').slice(0, 9), k:0, ka:0, pos:0, sk:0, x:0, m:0, mj:{}, pd:0, h:0, hc:0, fin:0, pl:0, mem:[], log:[]}));
    if (gs.length < 1) return {ok:false, why:'bad'};
    const r = {id:id, key:key, st:'lobby', made:Date.now(), t0:0, tp:0, acc:0, rush:0, hide:0, stops:Math.max(4, Math.min(60, Math.floor(+o.stops) || 20)), drv:o.drv ? 1 : 0, n:Math.max(1, Math.min(60, Math.floor(+o.n) || 1)), title:String(o.title || 'Bus race').slice(0, 80), seq:0, ev:[], gs:gs};
    racePut_(r);
    return {ok:true, id:id};
  } finally { lock.releaseLock(); }
}
function racePub_(r, me){
  const now = Date.now();
  return {ok:true, app:'physgen-ratings', v:VERSION, now:now, id:r.id, title:r.title, st:r.st, rush:r.rush, hide:r.hide, stops:r.stops, drv:r.drv, n:r.n,
    run:r.t0 ? (r.st === 'pause' && r.tp ? r.tp : (r.st === 'end' && r.tp ? r.tp : now)) - r.t0 - r.acc : 0, seq:r.seq, ev:r.ev.slice(-20), me:me || null,
    gs:r.gs.map(g => ({nm:g.nm, c:g.c, k:g.k, ka:g.ka, pos:g.pos, sk:g.sk, x:g.x, m:g.m, mj:g.mj, pd:g.pd, h:g.h, fin:g.fin, pl:g.pl, mem:g.mem.map(m => m.n), log:me === 'all' ? g.log : undefined}))};
}
function raceEv_(r, g, e, by, extra){ r.seq++; const v = {s:r.seq, t:Date.now(), g:g, e:e, by:String(by || '').slice(0, 40)}; if (extra) Object.keys(extra).forEach(k => { v[k] = extra[k]; }); r.ev.push(v); if (r.ev.length > 40) r.ev = r.ev.slice(-40); }
function raceNext_(g){ g.k++; g.ka = Date.now(); g.pd = 0; g.mj = {}; g.m = 0; g.h = 0; g.hc = 0; }
function race_(p){
  const op = String(p.op || ''), id = String(p.id || '');
  if (!RACE_ID_.test(id)) return {ok:false, app:'physgen-ratings', v:VERSION, why:'bad'};
  if (op === 'd'){ const c = raceCache_(), n = +c.get('race:' + id + ':dn') || 0, i = Math.max(0, Math.floor(+p.i) || 0); if (!n) return {ok:false, app:'physgen-ratings', v:VERSION, why:'gone'}; return {ok:true, app:'physgen-ratings', v:VERSION, n:n, i:i, d:c.get('race:' + id + ':d' + i) || ''}; }
  if (op === 'st'){ const r = raceGet_(id); if (!r) return {ok:false, app:'physgen-ratings', v:VERSION, why:'gone'}; return racePub_(r, RKEY_.test(String(p.key || '')) && p.key === r.key ? 'all' : null); }
  const lock = LockService.getScriptLock(); if (!lock.tryLock(15000)) return {ok:false, app:'physgen-ratings', v:VERSION, why:'busy'};
  try {
    const r = raceGet_(id); if (!r) return {ok:false, app:'physgen-ratings', v:VERSION, why:'gone'};
    const now = Date.now();
    if (op === 'ctl'){
      if (String(p.key || '') !== r.key) return {ok:false, app:'physgen-ratings', v:VERSION, why:'key'};
      const d = String(p.do || '');
      if (d === 'go' && r.st === 'lobby'){ r.st = 'run'; r.t0 = now; r.gs.forEach(g => { g.ka = now; }); raceEv_(r, -1, 'go'); }
      else if (d === 'pause' && r.st === 'run'){ r.st = 'pause'; r.tp = now; raceEv_(r, -1, 'pause'); }
      else if (d === 'play' && r.st === 'pause'){ const gap = now - r.tp; r.acc += gap; r.gs.forEach(g => { if (g.ka) g.ka += gap; }); r.st = 'run'; r.tp = 0; raceEv_(r, -1, 'play'); }
      else if (d === 'rush'){ r.rush = p.on === '1' ? 1 : 0; raceEv_(r, -1, r.rush ? 'rush' : 'calm'); }
      else if (d === 'hide'){ r.hide = p.on === '1' ? 1 : 0; raceEv_(r, -1, r.hide ? 'hide' : 'show'); }
      else if (d === 'end' && r.st !== 'end'){ if (r.st !== 'pause') r.tp = now; r.st = 'end'; raceEv_(r, -1, 'end'); }
      else if (d === 'name'){ const gi = Math.floor(+p.g); if (r.gs[gi]) r.gs[gi].nm = String(p.nm || r.gs[gi].nm).slice(0, 30); }
      racePut_(r); return racePub_(r, 'all');
    }
    const gi = Math.floor(+p.g), g = r.gs[gi], dev = String(p.dev || '');
    if (!g || !DEV_.test(dev)) return {ok:false, app:'physgen-ratings', v:VERSION, why:'bad'};
    let mine = null; g.mem.forEach(m => { if (m.d === dev) mine = m; });
    if (op === 'join'){
      let nm = String(p.nm || '').trim().replace(/\s+/g, ' ').slice(0, 40); if (nm.length < 1) return {ok:false, app:'physgen-ratings', v:VERSION, why:'name'};
      r.gs.forEach((h, i) => { if (i !== gi) h.mem = h.mem.filter(m => m.d !== dev); });
      if (mine) mine.n = nm; else {
        const taken = {}; g.mem.forEach(m => { taken[m.n.toLowerCase()] = 1; });
        let n = nm, c = 2; while (taken[n.toLowerCase()]) n = nm + ' ' + (c++);
        if (g.mem.length >= 12) return {ok:false, app:'physgen-ratings', v:VERSION, why:'full'};
        mine = {d:dev, n:n}; g.mem.push(mine); raceEv_(r, gi, 'join', n);
      }
      racePut_(r); return racePub_(r, {g:gi, n:mine.n, i:g.mem.indexOf(mine)});
    }
    if (!mine) return {ok:false, app:'physgen-ratings', v:VERSION, why:'join'};
    const me = {g:gi, n:mine.n, i:g.mem.indexOf(mine)}, k = Math.floor(+p.k), j = Math.max(0, Math.min(25, Math.floor(+p.j) || 0));
    if (r.st !== 'run' || k !== g.k){ return racePub_(r, me); }
    if (r.drv && g.mem.length > 1 && g.mem[g.k % g.mem.length].d !== dev && op !== 'hint') return racePub_(r, me);
    const q = String(p.q || '').slice(0, 120);
    if (op === 'ans'){
      if (g.pd & (1 << j)) return racePub_(r, me);
      const np = Math.max(1, Math.min(26, Math.floor(+p.np) || 1)), mult = r.rush ? 2 : 1;
      const hinted = g.h && !g.hc, first = !(g.mj[j] > 0) && !hinted;
      let move = (RACE_LV_[p.lv] || 1) * mult;
      if (hinted){ move -= 0.5; g.hc = 1; }
      move = Math.max(0.5, move);
      let bonus = 0;
      if (first){ g.sk++; if (g.sk >= 3){ bonus = 1; g.sk = 0; g.x++; } } else g.sk = 0;
      const was = g.pos; g.pos = Math.min(r.stops, Math.round((g.pos + move + bonus) * 2) / 2);
      g.log.push([g.k, q, j, first ? 'f' : 'r', g.mj[j] || 0, hinted ? 1 : 0]);
      raceEv_(r, gi, bonus ? 'express' : 'move', mine.n, {d:g.pos - was});
      if (g.pos >= r.stops && !g.fin){ g.fin = now; let pl = 1; r.gs.forEach(h => { if (h !== g && h.fin) pl++; }); g.pl = pl; raceEv_(r, gi, 'finish', mine.n, {pl:pl}); }
      g.pd |= (1 << j);
      let all = true; for (let i = 0; i < np; i++) if (!(g.pd & (1 << i))) all = false;
      if (all) raceNext_(g);
    } else if (op === 'miss'){
      if (g.pd & (1 << j)) return racePub_(r, me);
      g.mj[j] = (g.mj[j] || 0) + 1; g.m++; g.sk = 0;
    } else if (op === 'hint'){
      g.h = 1;
    } else if (op === 'skip'){
      if (g.m < 3) return racePub_(r, me);
      g.log.push([g.k, q, -1, 's', g.m, g.h ? 1 : 0]); g.sk = 0; raceEv_(r, gi, 'skip', mine.n); raceNext_(g);
    }
    racePut_(r); return racePub_(r, me);
  } finally { lock.releaseLock(); }
}
`;

/* ---------- talking to the sheet ---------- */
const BUS_URL_RE = /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/;
const busSheet = () => { try { if (typeof heatURL === 'function' && heatURL()) return heatURL(); } catch {} try { if (typeof csSheetURL === 'function') return csSheetURL() || ''; } catch {} return ''; };
/*STUDENT-START*/ // also in the light student page (build.py), for short class links
function busJsonp(url){
  return new Promise((res, rej) => {
    const cb = '__pgBus' + Math.random().toString(36).slice(2, 10), sc = document.createElement('script');
    const end = () => { clearTimeout(t); try { delete window[cb]; } catch {} sc.remove(); }, t = setTimeout(() => { end(); rej(new Error('timeout')); }, 12000);
    window[cb] = j => { end(); res(j); }; sc.onerror = () => { end(); rej(new Error('blocked')); };
    sc.src = url + '&callback=' + cb; document.head.appendChild(sc);
  });
}
let BUS_JSONP = false;
async function busGet(base, q){
  const url = base + '?' + Object.entries(Object.assign({a:'r'}, q, {t:Date.now()})).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  if (!BUS_JSONP){
    try { const ac = typeof AbortController === 'function' ? new AbortController() : null, t = setTimeout(() => { if (ac) ac.abort(); }, 12000);
      const r = await fetch(url, {cache:'no-store', signal:ac ? ac.signal : undefined}); clearTimeout(t); return await r.json(); }
    catch (e){ if (e && e.name === 'AbortError') throw e; BUS_JSONP = true; }
  }
  return busJsonp(url);
}
/*STUDENT-END*/
function busPost(base, body){ return fetch(base, {method:'POST', mode:'no-cors', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(body)}); }
async function busVersion(url){ try { const j = await busGet(url, {a:'v'}); return j && j.app === 'physgen-ratings' ? +j.v || 1 : 0; } catch { return 0; } }
const busLink = (id, url) => { const m = String(url).match(/^https:\/\/script\.google\.com\/(?:a\/macros\/([\w.-]+)|macros)\/s\/([\w-]+)\/exec$/); if (!m) return ''; return siteURL() + '#race=' + id + '~' + m[2] + (m[1] ? '~' + m[1] : ''); };
const busFromHash = h => { const m = String(h).match(/^#race=([a-z0-9]{6,24})~([\w-]+)(?:~([\w.-]+))?$/); if (!m) return null; return {id:m[1], url:'https://script.google.com/' + (m[3] ? 'a/macros/' + m[3] : 'macros') + '/s/' + m[2] + '/exec'}; };

/* ---------- QR code (byte mode, error correction M), drawn as SVG ---------- */
const QR_M = [[10,[[1,16]]],[16,[[1,28]]],[26,[[1,44]]],[18,[[2,32]]],[24,[[2,43]]],[16,[[4,27]]],[18,[[4,31]]],[22,[[2,38],[2,39]]],[22,[[3,36],[2,37]]],[26,[[4,43],[1,44]]],[30,[[1,50],[4,51]]],[22,[[6,36],[2,37]]],[22,[[8,37],[1,38]]],[24,[[4,40],[5,41]]],[24,[[5,41],[5,42]]],[28,[[7,45],[3,46]]],[28,[[10,46],[1,47]]],[26,[[9,43],[4,44]]],[26,[[3,44],[11,45]]],[26,[[3,41],[13,42]]]];
const QR_AL = [[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,58,82],[6,30,62,86],[6,34,62,90]];
function qrMatrix(text){
  const data = [...new TextEncoder().encode(text)];
  let ver = 0; for (let v = 1; v <= QR_M.length; v++){ const cap = QR_M[v - 1][1].reduce((a, [n, k]) => a + n * k, 0); if (4 + (v < 10 ? 8 : 16) + data.length * 8 <= cap * 8){ ver = v; break; } }
  if (!ver) return null;
  const [ecn, blocks] = QR_M[ver - 1], cap = blocks.reduce((a, [n, k]) => a + n * k, 0);
  const bits = []; const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  put(4, 4); put(data.length, ver < 10 ? 8 : 16); data.forEach(b => put(b, 8));
  put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0));
  for (let p = 0; cw.length < cap; p++) cw.push(p % 2 ? 0x11 : 0xEC);
  // Reed-Solomon over GF(256)
  const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++){ EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; }
  const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
  let gen = [1]; for (let i = 0; i < ecn; i++){ const ng = new Array(gen.length + 1).fill(0); gen.forEach((c, j) => { ng[j] ^= c; ng[j + 1] ^= mul(c, EXP[i]); }); gen = ng; }
  const ecOf = blk => { const res = new Array(ecn).fill(0); blk.forEach(b => { const f = b ^ res.shift(); res.push(0); for (let i = 0; i < ecn; i++) res[i] ^= mul(gen[i + 1], f); }); return res; };
  const dBlocks = [], eBlocks = []; let off = 0;
  blocks.forEach(([n, k]) => { for (let i = 0; i < n; i++){ const b = cw.slice(off, off + k); off += k; dBlocks.push(b); eBlocks.push(ecOf(b)); } });
  const out = []; const maxK = Math.max(...dBlocks.map(b => b.length));
  for (let i = 0; i < maxK; i++) dBlocks.forEach(b => { if (i < b.length) out.push(b[i]); });
  for (let i = 0; i < ecn; i++) eBlocks.forEach(b => out.push(b[i]));
  const N = ver * 4 + 17, M = Array.from({length:N}, () => new Array(N).fill(0)), F = Array.from({length:N}, () => new Array(N).fill(false));
  const set = (x, y, v) => { M[y][x] = v ? 1 : 0; F[y][x] = true; };
  const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++){ const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= N || y >= N) continue; const d = Math.max(Math.abs(dx), Math.abs(dy)); set(x, y, d !== 2 && d !== 4); } };
  finder(3, 3); finder(N - 4, 3); finder(3, N - 4);
  for (let i = 0; i < N; i++){ if (!F[6][i]) set(i, 6, i % 2 === 0); if (!F[i][6]) set(6, i, i % 2 === 0); }
  const al = QR_AL[ver - 1], L = al.length - 1; al.forEach((ay, i) => al.forEach((ax, j) => { if ((i === 0 && j === 0) || (i === 0 && j === L) || (i === L && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  // reserve format and version areas
  for (let i = 0; i < 9; i++){ F[8][i] = F[i][8] = true; } for (let i = 0; i < 8; i++){ F[8][N - 1 - i] = F[N - 1 - i][8] = true; }
  set(8, N - 8, 1);
  if (ver >= 7){ let rem = ver; for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25); const vb = (ver << 12) | rem;
    for (let i = 0; i < 18; i++){ const b = (vb >>> i) & 1, a = N - 11 + (i % 3), c = Math.floor(i / 3); set(c, a, b); set(a, c, b); } }
  // data
  const allBits = []; out.forEach(b => { for (let i = 7; i >= 0; i--) allBits.push((b >>> i) & 1); });
  let bi = 0;
  for (let right = N - 1; right >= 1; right -= 2){ if (right === 6) right = 5;
    for (let vert = 0; vert < N; vert++) for (let j = 0; j < 2; j++){ const x = right - j, up = ((right + 1) & 2) === 0, y = up ? N - 1 - vert : vert; if (F[y][x]) continue; M[y][x] = bi < allBits.length ? allBits[bi] : 0; bi++; } }
  const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
  const fmt = (mask, G) => { const d = (0 << 3) | mask; let rem = d; for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537); const b = ((d << 10) | rem) ^ 0x5412;
    for (let i = 0; i <= 5; i++) G[i][8] = (b >>> i) & 1; G[7][8] = (b >>> 6) & 1; G[8][8] = (b >>> 7) & 1; G[8][7] = (b >>> 8) & 1; for (let i = 9; i < 15; i++) G[8][14 - i] = (b >>> i) & 1;
    for (let i = 0; i < 8; i++) G[8][N - 1 - i] = (b >>> i) & 1; for (let i = 8; i < 15; i++) G[N - 15 + i][8] = (b >>> i) & 1; G[N - 8][8] = 1; };
  const penalty = G => { let p = 0;
    for (let y = 0; y < N; y++){ let run = 1; for (let x = 1; x < N; x++){ if (G[y][x] === G[y][x - 1]){ run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
    for (let x = 0; x < N; x++){ let run = 1; for (let y = 1; y < N; y++){ if (G[y][x] === G[y - 1][x]){ run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
    for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++){ const c = G[y][x]; if (c === G[y][x + 1] && c === G[y + 1][x] && c === G[y + 1][x + 1]) p += 3; }
    const pat = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], pat2 = pat.slice().reverse();
    for (let y = 0; y < N; y++) for (let x = 0; x + 11 <= N; x++){ let a = true, b = true, c = true, d = true; for (let i = 0; i < 11; i++){ if (G[y][x + i] !== pat[i]) a = false; if (G[y][x + i] !== pat2[i]) b = false; if (G[x + i][y] !== pat[i]) c = false; if (G[x + i][y] !== pat2[i]) d = false; } p += 40 * (a + b + c + d); }
    let dark = 0; G.forEach(r => r.forEach(v => { dark += v; })); p += Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10;
    return p; };
  let best = null, bestP = Infinity;
  for (let m = 0; m < 8; m++){ const G = M.map(r => r.slice()); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!F[y][x] && MASKS[m](x, y)) G[y][x] ^= 1; fmt(m, G); const p = penalty(G); if (p < bestP){ bestP = p; best = G; } }
  return best;
}
function qrSVG(text, px){
  const G = qrMatrix(text); if (!G) return '';
  const N = G.length, q = 4; let d = '';
  G.forEach((r, y) => r.forEach((v, x) => { if (v) d += `M${x + q} ${y + q}h1v1h-1z`; }));
  return `<svg class="qr" viewBox="0 0 ${N + q * 2} ${N + q * 2}" width="${px || 220}" height="${px || 220}" shape-rendering="crispEdges" role="img" aria-label="QR code that opens the race"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#0b1020"/></svg>`;
}

/* ---------- the bus ---------- */
const BUS_COLORS = ['#e11d48', '#2563eb', '#059669', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#65a30d'];
const BUS_ROUTES = ['9', '17', '23', '33', '42', '47', '52', '64'];
const BUS_STOPS = ['Newton Ave', 'Joule St', 'Watt Ln', 'Kepler Sq', 'Hooke Pl', 'Ohm Blvd', 'Galileo Way', 'Faraday Rd', 'Curie Ct', 'Tesla Loop', 'Pascal Pk', 'Doppler Dr', 'Hertz Row', 'Maxwell Xing'];
// A city bus seen from the side, facing right: silver body, red and blue stripes, the group's color on the roof,
// and its route number on an amber LED sign
function busSVG(color, route, o = {}){
  const sign = o.express ? 'EXP' : String(route).slice(0, 3);
  return `<svg class="bus-svg${o.express ? ' exp' : ''}" viewBox="0 0 124 54" aria-hidden="true" focusable="false">
    ${o.express ? '<g class="bus-wind" stroke="#ffb020" stroke-width="2.4" stroke-linecap="round"><path d="M-14 18h12M-20 27h16M-12 36h9"/></g>' : ''}
    <ellipse cx="62" cy="50.5" rx="54" ry="2.6" fill="rgba(0,0,0,.22)"/>
    <rect x="4" y="5" width="114" height="38" rx="8" fill="#e9edf1" stroke="#8d97a3" stroke-width="1.2"/>
    <path d="M10 5h100a8 8 0 0 1 8 6H4a8 8 0 0 1 6-6z" fill="${esc(color)}"/>
    <rect x="8" y="14" width="22" height="12" rx="2.2" fill="#14171c"/>
    <text x="19" y="23.6" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" font-weight="800" font-size="${sign.length > 2 ? 8.2 : 9.6}" fill="#ffb020" letter-spacing=".4">${esc(sign)}</text>
    <rect x="34" y="14" width="64" height="12" rx="2.4" fill="#1e2b3b"/>
    <path d="M50 14v12M66 14v12M82 14v12" stroke="#e9edf1" stroke-width="1.6"/>
    <path d="M102 12h10.5a4 4 0 0 1 4 4v12h-14.5z" fill="#1e2b3b"/>
    <rect x="4" y="29.5" width="114" height="3.4" fill="#d6262f"/>
    <rect x="4" y="33.6" width="114" height="3.4" fill="#1f4fbf"/>
    <path d="M100.5 14v27M106 28v13" stroke="#8d97a3" stroke-width="1"/>
    <rect x="113.5" y="37.6" width="4" height="2.6" rx="1" fill="#ffd76a"/>
    <circle cx="28" cy="44" r="7.4" fill="#1b1f24"/><circle cx="28" cy="44" r="3" fill="#b8c0c8"/>
    <circle cx="94" cy="44" r="7.4" fill="#1b1f24"/><circle cx="94" cy="44" r="3" fill="#b8c0c8"/></svg>`;
}
const busPlace = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
// Standings: finished buses by the order they arrived, then the rest by how far along they are
function busRank(gs){ return gs.map((g, i) => ({g, i})).sort((a, b) => (a.g.fin ? 0 : 1) - (b.g.fin ? 0 : 1) || (a.g.fin && b.g.fin ? a.g.pl - b.g.pl : b.g.pos - a.g.pos) || a.i - b.i); }
const busDeck = (id, g, n) => shuffle(Array.from({length:n}, (_, i) => i), mulberry32(seedHash(id + '|deck|' + g) >>> 0));
const busFmtStops = v => (Math.round(v * 2) / 2).toString().replace(/\.5$/, '½').replace(/^0½$/, '½');
// Questions a student page can check: everything but written answers (and the written parts of calculations)
function busFits(q){ if (!q || q.retired || qTest(q) || q.type === 'short-answer' || (q.data && q.data.on)) return false; if (q.type === 'numerical') return (q.parts || []).some(p => p && p.kind !== 'short'); return TYPES.includes(q.type); }
function busClean(q, off){
  const c = practiceClean(normalizeQuestion(clone(q)));
  if (c.type === 'numerical' && Array.isArray(c.parts)){ const o = new Set(off || []), out = c.parts.map((p, j) => p && (p.kind === 'short' || o.has(rlPartLabel(p, j))) ? rlPartLabel(p, j) : null).filter(Boolean); if (out.length) c.off = out; }
  c.lv = ['mild', 'medium', 'spicy'].includes(heatOf(q)) ? heatOf(q) : 'medium';
  if (c.image && /^data:/.test(c.image.src || '') && c.image.src.length > 120000) c.image = {mode:'none', src:''};
  return c;
}

/* ---------- the student page: #race=<id>~<sheet> ---------- */
const BUS_STU_CSS = `
#br-root{max-width:900px;margin:0 auto;padding:0 16px 40px}
.br-strip{position:sticky;top:0;z-index:5;margin:0 -16px 16px;padding:12px 20px 14px;background:#0f1a2b;color:#eef2f8;box-shadow:0 6px 18px rgba(8,16,32,.18)}
.br-sr{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.br-title{font:650 15px/1.2 Inter,system-ui,sans-serif;color:#aab6c8;margin:0}
.br-gname{display:flex;align-items:center;gap:8px;font:700 19px/1.2 Inter,system-ui,sans-serif;margin:0}
.br-dot{width:12px;height:12px;border-radius:50%;background:var(--bc);box-shadow:0 0 0 3px rgba(255,255,255,.14)}
.br-place{margin-left:auto;font:700 15px Inter,system-ui,sans-serif;padding:5px 12px;border-radius:99px;background:rgba(255,255,255,.1)}
.br-road{position:relative;height:46px;margin-top:10px;border-radius:10px;background:#1b283c;overflow:hidden}
.br-road::before{content:"";position:absolute;left:12px;right:46px;top:50%;border-top:2px dashed rgba(255,255,255,.28)}
.br-road .br-fin{position:absolute;right:0;top:0;bottom:0;width:34px;background:repeating-conic-gradient(#fff 0 25%,#1b283c 0 50%) 0 0/12px 12px;opacity:.85}
.br-road .br-bus{position:absolute;top:3px;width:84px;left:calc(8px + var(--p) * (100% - 84px - 52px));transition:left 1.1s cubic-bezier(.3,.7,.2,1)}
#br-root .pr-topic{text-transform:none;letter-spacing:0;font-size:14px}
.br-road .br-bus svg{width:84px;height:auto;display:block}
.br-meta{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:8px;font:500 13.5px Inter,system-ui,sans-serif;color:#c7d1df}
.br-streak{display:inline-flex;align-items:center;gap:5px}.br-streak i{width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,.18)}.br-streak i.on{background:#ffb020;box-shadow:0 0 8px #ffb020}
.br-rush{display:flex;align-items:center;gap:8px;margin:0 -16px 14px;padding:9px 20px;background:#ffb020;color:#2b1a00;font:700 15px Inter,system-ui,sans-serif}
.br-ban{border-radius:14px;padding:12px 16px;margin-bottom:14px;font-size:15.5px;line-height:1.45}
.br-ban.drv{background:#eef4ff;border:1.5px solid #b9cdf6;color:#173a7a}
.br-ban.fin{background:#e8f7ee;border:1.5px solid #9fd8b4;color:#145a32}
.br-ban.prev{background:#f6f7f9;border:1px solid #e1e5ec;color:#3b4252;font-size:14.5px}
.br-ban.flash{background:#fff7e0;border:1.5px solid #ffd27a;color:#6b4700}
.br-acts{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:12px}
.br-why{font-size:13.5px;color:#5b6475}
.br-join{display:grid;gap:16px}
.br-groups{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}
.br-gbtn{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:4px 10px;padding:10px 12px;border:2px solid #dbe1ea;border-radius:14px;background:#fff;cursor:pointer;text-align:left;font:inherit}
.br-gbtn svg{grid-row:1/3;width:70px;height:auto}
.br-gbtn b{font-size:16px}.br-gbtn span{font-size:13px;color:#5b6475}
.br-gbtn[aria-pressed=true]{border-color:var(--bc);box-shadow:0 0 0 3px color-mix(in srgb,var(--bc) 25%,transparent)}
.br-wait{text-align:center;padding:28px 16px}
.br-wait h2{margin:10px 0 6px;font-size:24px}
.br-mem{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:10px}.br-mem span{padding:4px 10px;border-radius:99px;background:#eef1f6;font-size:14px}
.br-pause{position:fixed;inset:0;z-index:50;display:grid;place-items:center;background:rgba(10,18,32,.8);color:#fff;text-align:center;font:700 28px Inter,system-ui,sans-serif}
.br-pause small{display:block;font:500 16px Inter,system-ui,sans-serif;color:#c7d1df;margin-top:6px}
.br-end{text-align:center}.br-end h2{font-size:28px;margin:8px 0}
.br-tab{width:100%;border-collapse:collapse;margin-top:12px;font-size:15px;text-align:left}.br-tab td,.br-tab th{padding:8px 10px;border-bottom:1px solid #e6eaf2}
.br-off{font-size:13.5px;color:#b4232c}
@media (prefers-reduced-motion:reduce){.br-road .br-bus{transition:none}}
`;
function busStudent(link, root){
  const KEY = 'physgen-race-' + link.id, $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  let mem; try { mem = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { mem = {}; }
  if (!/^[\w-]{4,40}$/.test(mem.dev || '')){ mem.dev = 'd' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4); }
  const saveMem = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
  saveMem();
  const R = {data:null, items:[], st:null, me:null, cur:null, seq:0, flash:'', prev:'', off:0, poll:0, busy:false, pick:mem.g != null ? mem.g : -1};
  window.__br = R; // for checking the page from tests
  const cfg = () => ({g:R.data.g, courseLevel:COURSE_LEVELS.some(([k]) => k === R.data.lv) ? R.data.lv : '', boxes:[], vis:{}, layout:{}, preview:{font:'Crimson Pro', accent:'cobalt', scale:100, contrast:false}});
  const myG = () => R.st && R.me ? R.st.gs[R.me.g] : null;
  const call = async q => { try { const j = await busGet(link.url, Object.assign({id:link.id}, q)); R.off = 0; if (j && j.ok){ if (j.me) R.me = j.me; apply(j); } return j; } catch { R.off++; paint(); return null; } };
  function inst(k){
    const n = R.items.length, deck = busDeck(link.id, R.me.g, n), q = R.items[deck[k % n]];
    const it = instantiate(q, mulberry32(seedHash(link.id + '|' + R.me.g + '|' + k) >>> 0), cfg()); it.num = ''; it.boxes = []; it.partBoxes = null; it.fillPage = false; it.blank = null;
    const off = new Set(q.off || []); if (off.size && Array.isArray(it.parts)) instKeepParts(it, p => !off.has(p.label0 || p.label));
    return {k, q, it, np:it.type === 'numerical' ? it.parts.length : 1, fb:{}, tips:''};
  }
  const driver = g => R.st.drv && g.mem.length > 1 ? g.mem[g.k % g.mem.length] : '';
  function hintOf(c){
    const it = c.it, done = i => !!(myG().pd & (1 << i));
    if (it.hintText) return it.hintText;
    if (it.type === 'numerical'){ const p0 = it.parts.find((p, i) => p.kind !== 'choice' && !done(i)); if (p0 && p0.raw && p0.raw.expr && typeof exprHTML === 'function') return `Start from this equation${it.parts.length > 1 ? ` for part (${esc(p0.label)})` : ''}: <span class="pr-eq">${exprHTML(p0.raw.expr)}</span>`;
      const c0 = it.parts.find((p, i) => p.kind === 'choice' && !done(i)), w = c0 ? c0.options.filter(o => !o.correct) : []; if (w.length > 1) return `For part (${esc(c0.label)}), you can rule out choice <b>${esc(w[0].letter)}</b>.`; return ''; }
    if (it.type === 'multiple-choice'){ const w = it.options.filter(o => !o.correct); if (w.length > 1) return `You can rule out choice <b>${esc(w[(it.seed || 0) % w.length].letter)}</b>.`; }
    if (it.type === 'multi-select') { const n = it.options.filter(o => o.correct).length; return `There ${n === 1 ? 'is 1 correct choice' : 'are ' + n + ' correct choices'}.`; }
    if (it.type === 'true-false') return 'Read it word by word. One word like “always”, “never” or “only” can make it false.';
    if (it.type === 'fill-blank' && it.blanks.length) return 'First letters: ' + it.blanks.map((b, i) => `(${i + 1}) <b>${esc(String(b).trim().charAt(0).toUpperCase())}</b>`).join(', ');
    if (it.type === 'matching'){ const l = it.left[0]; return l ? `Item 1 matches <b>${esc(l.ans)}</b>.` : ''; }
    if (it.type === 'ranking') return 'Work out the value for each one first, then put them in order. Equal ones can go in either order.';
    if (it.type === 'label-diagram' && it.labels.length) return 'First letters: ' + it.labels.map((l, i) => `(${i + 1}) <b>${esc(String(l.term).trim().charAt(0).toUpperCase())}</b>`).join(', ');
    return '';
  }
  function inputsHTML(c){
    const it = c.it, g = myG(), done = i => !!(g.pd & (1 << i));
    if (it.type === 'numerical') return it.parts.map((p, i) => { const ok = done(i), pl = esc(p.label), many = it.parts.length > 1;
      const mark = `<span class="pr-mark" data-m="${i}">${ok ? '✓' : ''}</span>`, btn = ok ? '<span></span>' : `<button type="button" class="pr-btn pr-pchk" data-a="part" data-i="${i}">Check${many ? ' ' + pl : ''}</button>`, fb = `<div class="pr-pfb" data-pf="${i}" role="status" aria-live="polite">${ok ? '<span class="pr-ok">✓ Solved</span>' : c.fb[i] || ''}</div>`;
      if (p.kind === 'choice') return `<div class="pr-row pr-row-m pr-row-c"><span class="pr-lbl" id="br-l-${i}">${many ? pl + ')' : 'Answer'}</span><div class="pr-opts pr-popts" role="radiogroup" aria-labelledby="br-l-${i}">${p.options.map(o => `<label class="pr-opt${ok && o.correct ? ' right' : ''}"><input type="radio" name="br-o-${i}" value="${o.letter}" data-i="${i}"${ok ? ' disabled' + (o.correct ? ' checked' : '') : ''}><b>${o.letter}</b></label>`).join('')}</div>${mark}${btn}${fb}</div>`;
      return `<div class="pr-row pr-row-m"><label class="pr-lbl" for="br-in-${i}">${many ? pl + ')' : 'Answer'}</label><input class="pr-in${ok ? ' ok' : ''}" id="br-in-${i}" inputmode="decimal" autocomplete="off" data-i="${i}"${ok ? ` disabled value="${esc(String(p.display != null ? p.display : ''))}"` : ''}><span class="pr-unit">${esc(p.units || '')}</span>${mark}${btn}${fb}</div>`; }).join('');
    const box = inner => `${inner}<div class="br-acts"><button class="pr-btn pr-go" type="submit">Check</button></div><div class="pr-fb" data-pf="0" role="status" aria-live="polite">${c.fb[0] || ''}</div>`;
    if (it.type === 'multiple-choice' || it.type === 'multi-select') return box(`<div class="pr-opts" role="group" aria-label="Choices">${it.options.map(o => `<label class="pr-opt"><input type="${it.type === 'multi-select' ? 'checkbox' : 'radio'}" name="br-o" value="${o.letter}"><b>${o.letter}</b></label>`).join('')}</div>${it.type === 'multi-select' ? '<p class="pr-sm">Choose all that apply.</p>' : ''}`);
    if (it.type === 'true-false') return box(`<div class="pr-opts" role="group" aria-label="True or false"><label class="pr-opt"><input type="radio" name="br-o" value="T"><b>True</b></label><label class="pr-opt"><input type="radio" name="br-o" value="F"><b>False</b></label></div>`);
    if (it.type === 'fill-blank') return box(it.blanks.map((b, i) => `<label class="pr-row"><span class="pr-lbl">(${i + 1})</span><input class="pr-in" autocomplete="off" data-b="${i}" aria-label="Blank ${i + 1}"><span></span><span></span></label>`).join(''));
    if (it.type === 'label-diagram') return box(it.labels.map((l, i) => `<label class="pr-row"><span class="pr-lbl">(${i + 1})</span><input class="pr-in" autocomplete="off" data-b="${i}" aria-label="Label ${i + 1}"><span></span><span></span></label>`).join(''));
    if (it.type === 'matching') return box(it.left.map((l, i) => `<label class="pr-row"><span class="pr-lbl">${l.n || i + 1}.</span><select class="pr-in" data-b="${i}" aria-label="Match for item ${l.n || i + 1}"><option value="">Pick…</option>${it.right.map(r => `<option value="${r.letter}">${r.letter}: ${esc(String(r.plain || '').slice(0, 60))}</option>`).join('')}</select><span></span><span></span></label>`).join(''));
    if (it.type === 'ranking') return box(`<label class="pr-row"><span class="pr-lbl">Order</span><input class="pr-in" autocomplete="off" data-b="0" placeholder="${esc(it.items.map(x => x.letter).join(''))}" aria-label="The letters in order"><span></span><span></span></label><p class="pr-sm">Type the letters in the order the question asks, like ${esc(it.items.map(x => x.letter).reverse().join(''))}. Equal ones can go in either order.</p>`);
    return '';
  }
  function stripHTML(){
    const st = R.st, g = myG(); if (!g) return '';
    const pct = Math.min(1, g.pos / st.stops), ahead = st.gs.filter(x => x !== g && (g.fin ? x.fin && x.pl < g.pl : x.fin || x.pos > g.pos)).length, tie = !g.fin && st.gs.some(x => x !== g && !x.fin && x.pos === g.pos);
    const exp = st.ev.some(e => e.g === R.me.g && e.e === 'express' && st.now - e.t < 6000);
    return `<div class="br-strip" style="--bc:${esc(g.c)}"><div class="br-sr"><p class="br-gname"><span class="br-dot"></span>${esc(g.nm)}</p><p class="br-title">${esc(st.title)}</p><span class="br-place">${st.hide ? 'Positions hidden' : g.fin ? busPlace(g.pl) + ' place!' : !g.pos ? 'At the depot' : (tie ? 'Tied for ' : '') + busPlace(ahead + 1) + (tie ? '' : ' place')}</span></div>
      <div class="br-road" aria-hidden="true"><span class="br-fin"></span><span class="br-bus" style="--p:${pct.toFixed(4)}">${busSVG(g.c, BUS_ROUTES[R.me.g % 8], {express:exp})}</span></div>
      <div class="br-meta"><span>Stop ${busFmtStops(g.pos)} of ${st.stops}</span><span class="br-streak" title="Three right on the first try in a row turns your bus into an Express">${[0, 1, 2].map(i => `<i class="${i < g.sk ? 'on' : ''}"></i>`).join('')} Express in ${3 - g.sk}</span><span>${g.mem.length} in your group</span>${R.off > 1 ? '<span class="br-off">Reconnecting…</span>' : ''}</div></div>
      ${st.rush ? `<div class="br-rush">⚡ Rush hour: every right answer moves your bus twice as far</div>` : ''}`;
  }
  function problemHTML(){
    const c = R.cur, g = myG(), st = R.st, it = c.it, dv = driver(g), meDrive = !dv || dv === R.me.n, hint = hintOf(c);
    return `${R.flash ? `<div class="br-ban flash" role="status">${R.flash}</div>` : ''}
      ${g.fin ? `<div class="br-ban fin"><b>Your bus reached the terminal in ${busPlace(g.pl)} place!</b> Keep going: every problem you solve still counts for your group.</div>` : ''}
      ${dv ? `<div class="br-ban drv">${meDrive ? '<b>You’re driving this one.</b> Work it out with your group, then you type the answer.' : `<b>${esc(dv)} is driving this one.</b> Work it out together. ${esc(dv)} types the answer.`}</div>` : ''}
      <main class="pr-card"><div class="pr-topic">Problem ${c.k + 1}${c.k >= R.items.length ? ' · new numbers' : ''} · ${esc(c.q.topic || 'General')}${g.m ? `<span class="pr-att">${g.m} miss${g.m === 1 ? '' : 'es'}</span>` : ''}</div>
      ${paperOpen(cfg(), 'pr-paper', null)}${questionHTML(it, cfg(), 'exam')}</div>
      <form class="pr-form${meDrive ? '' : ' br-ro'}" autocomplete="off">${inputsHTML(c)}</form>
      ${g.h && hint ? `<div class="pr-hint"><b>Hint</b> ${hint}</div>` : ''}
      <div class="br-acts">${!g.h && hint ? '<button class="pr-btn" data-a="hint">Show a hint <span class="br-why">(costs ½ stop)</span></button>' : ''}${g.m >= 3 ? '<button class="pr-btn" data-a="skip">Skip this problem</button><span class="br-why">Skipping moves on with no stops.</span>' : g.m ? `<span class="br-why">After ${3 - g.m} more miss${3 - g.m === 1 ? '' : 'es'} your group can skip this one.</span>` : ''}</div></main>
      ${R.prev ? `<div class="br-ban prev">${R.prev}</div>` : ''}`;
  }
  function paint(){
    const st = R.st;
    if (!st){ root.innerHTML = '<main class="pr-card br-wait"><h2>Finding the race…</h2></main>'; return; }
    if (!R.me){ root.innerHTML = joinHTML(); const n = $('#br-nm'); if (n && !n.value) n.focus(); return; }
    const g = myG();
    let body;
    if (st.st === 'end') body = endHTML();
    else if (st.st === 'lobby') body = `<main class="pr-card br-wait">${busSVG(g.c, BUS_ROUTES[R.me.g % 8])}<h2>You’re on ${esc(g.nm)}</h2><p>Waiting for your teacher to start the race. Everyone in your group gets the same problem, and the first right answer moves your bus.</p><div class="br-mem">${g.mem.map(n => `<span>${esc(n)}</span>`).join('')}</div><p class="pr-sm"><button class="pr-link" data-a="change">Switch groups</button></p></main>`;
    else { if (!R.cur || R.cur.k !== g.k) R.cur = inst(g.k); body = problemHTML(); }
    const keep = snapInputs();
    root.innerHTML = stripHTML() + body + (st.st === 'pause' ? '<div class="br-pause" role="status"><div>Race paused<small>Your teacher paused the race. Hang on.</small></div></div>' : '');
    restoreInputs(keep);
  }
  // typing survives a repaint when the problem is the same one
  function snapInputs(){ if (!R.cur) return null; const f = $('.pr-form'); if (!f) return null; return {k:R.cur.k, v:$$('.pr-form input.pr-in, .pr-form select.pr-in').map(x => x.disabled ? null : x.value), c:$$('.pr-form input[type=radio], .pr-form input[type=checkbox]').map(x => x.checked), f:document.activeElement && document.activeElement.id}; }
  function restoreInputs(s){ if (!s || !R.cur || s.k !== R.cur.k) return; $$('.pr-form input.pr-in, .pr-form select.pr-in').forEach((x, i) => { if (!x.disabled && s.v[i] != null) x.value = s.v[i]; }); $$('.pr-form input[type=radio], .pr-form input[type=checkbox]').forEach((x, i) => { if (!x.disabled && s.c[i]) x.checked = true; }); if (s.f){ const el = document.getElementById(s.f); if (el && !el.disabled) el.focus({preventScroll:true}); } }
  function joinHTML(){
    const st = R.st;
    return `<header class="pr-head"><h1>${esc(st.title)}</h1></header><main class="pr-card"><form class="br-join" data-f="join">
      <label class="pr-fl" for="br-nm"><b>Your first name</b><input class="pr-in" id="br-nm" maxlength="40" autocomplete="given-name" value="${esc(mem.nm || '')}" placeholder="First name"></label>
      <fieldset class="pr-fset"><legend>Your group’s bus</legend><div class="br-groups">${st.gs.map((g, i) => `<button type="button" class="br-gbtn" data-g="${i}" aria-pressed="${R.pick === i}" style="--bc:${esc(g.c)}">${busSVG(g.c, BUS_ROUTES[i % 8])}<b>${esc(g.nm)}</b><span>${g.mem.length ? esc(g.mem.slice(0, 4).join(', ')) + (g.mem.length > 4 ? ` +${g.mem.length - 4}` : '') : 'No one yet'}</span></button>`).join('')}</div></fieldset>
      <p class="pr-warn m0" id="br-err" role="alert"></p>
      <div class="br-acts"><button class="pr-btn pr-go" type="submit">Get on the bus</button></div></form></main>`;
  }
  function endHTML(){
    const st = R.st, g = myG(), rank = busRank(st.gs), place = rank.findIndex(x => x.i === R.me.g) + 1;
    return `<main class="pr-card br-end">${busSVG(g.c, BUS_ROUTES[R.me.g % 8])}<h2>${esc(g.nm)} finished ${busPlace(place)}</h2><p>The race is over. Nice work${place === 1 ? ', and congratulations' : ''}!</p>
      <table class="br-tab"><thead><tr><th>Place</th><th>Bus</th><th>Stops</th></tr></thead><tbody>${rank.map((x, n) => `<tr${x.i === R.me.g ? ' style="font-weight:700"' : ''}><td>${busPlace(n + 1)}</td><td>${esc(x.g.nm)}</td><td>${busFmtStops(x.g.pos)} of ${st.stops}</td></tr>`).join('')}</tbody></table></main>`;
  }
  function apply(j){
    const old = R.st, oldG = old && R.me ? old.gs[R.me.g] : null; R.st = j;
    if (!R.me) return paint();
    const g = myG(); if (!g) { R.me = null; return paint(); }
    // what happened since the last look: someone else in the group got it, or a skip
    const news = (j.ev || []).filter(e => e.s > R.seq && e.g === R.me.g); if (j.ev && j.ev.length) R.seq = Math.max(R.seq, ...j.ev.map(e => e.s));
    news.forEach(e => { const who = e.by === R.me.n ? 'You' : esc(e.by);
      if (e.e === 'move') R.flash = `<b>${who} got it!</b> +${busFmtStops(e.d)} stop${e.d === 1 ? '' : 's'}.`;
      else if (e.e === 'express') R.flash = `<b>Express!</b> ${who} got it, and three right on the first try in a row adds a bonus stop. +${busFmtStops(e.d)} stops.`;
      else if (e.e === 'skip') R.flash = `${who} skipped that one.`;
      else if (e.e === 'finish') R.flash = `<b>Terminal!</b> Your bus finished in ${busPlace(e.pl)} place.`; });
    if (news.length){ clearTimeout(R.ft); R.ft = setTimeout(() => { R.flash = ''; if (R.st && R.st.st === 'run') paintSoft(); }, 7000); }
    if (oldG && R.cur && g.k !== R.cur.k){ R.prev = `<b>Answer to problem ${R.cur.k + 1}:</b> ${keyAnswer(R.cur.it)}`; }
    // repaint fully only when the screen changes; otherwise update the parts that change in place
    const full = !old || old.st !== j.st || !R.cur || g.k !== R.cur.k || (oldG && (oldG.pd !== g.pd || oldG.h !== g.h || (oldG.m >= 3) !== (g.m >= 3) || oldG.m !== g.m || oldG.mem.join() !== g.mem.join() || !!oldG.fin !== !!g.fin)) || old.rush !== j.rush || news.length || (!R.cur && j.st === 'run');
    if (full) paint(); else paintSoft();
  }
  function paintSoft(){ const s = root.querySelector('.br-strip'); if (!s) return paint(); const t = document.createElement('div'); t.innerHTML = stripHTML(); s.replaceWith(t.firstElementChild); const fl = root.querySelector('.br-ban.flash'); if (fl && !R.flash) fl.remove(); }
  // checking answers
  const setFb = (i, h) => { R.cur.fb[i] = h; const el = root.querySelector(`[data-pf="${i}"]`); if (el) el.innerHTML = h; };
  async function send(op, extra){ if (R.busy) return; R.busy = true; try { return await call(Object.assign({op, g:R.me.g, k:R.cur.k, dev:mem.dev, q:R.cur.q.id}, extra)); } finally { R.busy = false; } }
  function tipFor(it, i, v){ if (!isFinite(v)) return 'Type a number.'; try { const m = typeof mistakeMatch === 'function' ? mistakeMatch(it, i, v) : null; if (m && m.label) return esc(m.label); } catch {} const p = it.parts[i]; if (p.units && isFinite(p.value) && p.value){ const r = v / p.value; if ([1e3, 1e-3, 100, 0.01, 1e6, 1e-6].some(x => Math.abs(r / x - 1) < 0.02)) return 'Check your unit conversions.'; } return ''; }
  async function checkPart(i){
    const c = R.cur, it = c.it, p = it.parts[i], f = $('.pr-form'); if (!f || (myG().pd & (1 << i))) return;
    let ok, raw;
    if (p.kind === 'choice'){ const r = f.querySelector(`input[name="br-o-${i}"]:checked`); raw = r ? r.value : ''; if (!raw) return setFb(i, '<span class="pr-warn">Pick a choice first.</span>'); ok = p.options.some(o => o.correct && o.letter === raw); }
    else { const el = f.querySelector(`#br-in-${i}`); raw = el ? el.value.trim() : ''; if (!raw) return setFb(i, '<span class="pr-warn">Enter an answer first.</span>'); ok = withinTol(p, parseNum(raw)); el.classList.toggle('bad', !ok); }
    if (ok){ setFb(i, '<span class="pr-ok">✓ Correct! Moving your bus…</span>'); await send('ans', {j:i, np:c.np, lv:c.q.lv || 'medium'}); }
    else { const tip = p.kind === 'choice' ? 'Read each choice again.' : tipFor(it, i, parseNum(raw)); setFb(i, `<span class="pr-bad">Not yet.</span> ${tip}`); await send('miss', {j:i}); }
  }
  async function checkAll(){
    const c = R.cur, it = c.it, f = $('.pr-form'); if (!f) return;
    const vals = sel => [...f.querySelectorAll(sel)].map(x => x.value.trim());
    let resp = '';
    if (['multiple-choice', 'multi-select', 'true-false'].includes(it.type)) resp = [...f.querySelectorAll('input[name=br-o]:checked')].map(x => x.value).join('');
    else if (it.type === 'matching'){ const v = vals('[data-b]'); if (v.some(x => !x)) return setFb(0, '<span class="pr-warn">Pick a match for every item first.</span>'); resp = v.join(''); }
    else if (it.type === 'ranking') resp = lettersIn(vals('[data-b]')[0]).join('');
    else resp = vals('[data-b]').join(';');
    if (!resp.replace(/;/g, '').trim()) return setFb(0, '<span class="pr-warn">Enter an answer first.</span>');
    const r = scoreItem(it, resp);
    if (r.state === 'right'){ setFb(0, '<span class="pr-ok">✓ Correct! Moving your bus…</span>'); await send('ans', {j:0, np:1, lv:c.q.lv || 'medium'}); }
    else { setFb(0, `<span class="pr-bad">${r.state === 'partial' ? 'Partly right.' : 'Not yet.'}</span> Look again and try once more.`); await send('miss', {j:0}); }
  }
  root.addEventListener('submit', async e => { e.preventDefault();
    if (e.target.dataset.f === 'join'){ const nm = $('#br-nm').value.trim().replace(/\s+/g, ' '), err = $('#br-err');
      if (nm.length < 1){ err.textContent = 'Type your first name.'; $('#br-nm').focus(); return; }
      if (R.pick < 0 || !R.st.gs[R.pick]){ err.textContent = 'Pick your group’s bus.'; return; }
      err.textContent = 'Getting on…'; const j = await call({op:'join', g:R.pick, dev:mem.dev, nm});
      if (!j || !j.ok){ err.textContent = j && j.why === 'full' ? 'That bus is full. Pick another one.' : 'Couldn’t reach the race. Check your internet and try again.'; return; }
      mem.g = R.pick; mem.nm = nm; saveMem(); paint(); return; }
    if (!R.cur || R.st.st !== 'run') return;
    const dv = driver(myG()); if (dv && dv !== R.me.n){ setFb(0, `<span class="pr-warn">${esc(dv)} is driving this one, so ${esc(dv)} types the answer.</span>`); return; }
    if (R.cur.it.type === 'numerical'){ const ae = document.activeElement, i = ae && ae.dataset && ae.dataset.i != null ? +ae.dataset.i : R.cur.it.parts.findIndex((p, j) => !(myG().pd & (1 << j))); if (i >= 0) checkPart(i); return; }
    checkAll(); });
  root.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.g != null){ R.pick = +b.dataset.g; $$('.br-gbtn').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
    const a = b.dataset.a;
    if (a === 'part'){ const dv = driver(myG()); if (dv && dv !== R.me.n) return setFb(+b.dataset.i, `<span class="pr-warn">${esc(dv)} is driving this one, so ${esc(dv)} types the answer.</span>`); checkPart(+b.dataset.i); }
    else if (a === 'hint'){ b.disabled = true; await send('hint'); }
    else if (a === 'skip'){ b.disabled = true; await send('skip'); }
    else if (a === 'change'){ R.me = null; R.pick = -1; mem.g = null; saveMem(); paint(); }
  });
  async function loop(){
    clearTimeout(R.poll);
    if (!document.hidden) await call({op:'st'});
    const st = R.st; R.poll = setTimeout(loop, !st || st.st === 'end' ? 15000 : st.st === 'lobby' ? 3500 : 2500);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loop(); });
  (async () => {
    paint();
    let d = null;
    for (let tries = 0; tries < 3 && !d; tries++){
      try { const first = await busGet(link.url, {op:'d', id:link.id, i:0});
        if (!first || !first.ok){ root.innerHTML = `<main class="pr-card"><b>${first && first.why === 'gone' ? 'This race is over or hasn’t been set up yet.' : 'This race link isn’t working.'}</b><p>Ask your teacher for the link again.</p></main>`; return; }
        const parts = [first.d]; for (let i = 1; i < first.n; i++){ const x = await busGet(link.url, {op:'d', id:link.id, i}); parts.push(x.d); }
        d = await unpackPractice(parts.join('')); } catch { await new Promise(r => setTimeout(r, 1500)); }
    }
    if (!d){ root.innerHTML = '<main class="pr-card"><b>Couldn’t reach the race.</b><p>Check your internet connection, then reload this page.</p></main>'; return; }
    R.data = d; R.items = (d.items || []).map(normalizeQuestion).map((q, i) => Object.assign(q, {lv:d.items[i].lv, off:Array.isArray(d.items[i].off) ? d.items[i].off : []}));
    document.title = d.title || 'Bus race';
    const s = await call({op:'st'});
    if (s && s.ok && mem.g != null && mem.nm && s.gs[mem.g]) await call({op:'join', g:mem.g, dev:mem.dev, nm:mem.nm});
    paint(); loop();
  })();
}
const RACE_LINK = /^#race=/.test(location.hash);
if (RACE_LINK){
  const _init = init;
  init = function(){
    const link = busFromHash(location.hash);
    document.body.classList.add('pr-body'); [...document.body.children].forEach(el => { if (el.tagName !== 'SCRIPT') el.hidden = true; });
    const st = document.createElement('style'); st.textContent = PRACTICE_CSS + BUS_STU_CSS; document.head.appendChild(st);
    const rootEl = document.createElement('div'); rootEl.id = 'br-root'; document.body.appendChild(rootEl);
    if (!link){ rootEl.innerHTML = '<main class="pr-card"><b>This race link is incomplete.</b><p>Ask your teacher for the link again.</p></main>'; return; }
    busStudent(link, rootEl);
    void _init;
  };
}

/* ---------- setting up a race (Games) ---------- */
const BUS_MAX = 40;
const busTeams = n => Array.from({length:Math.max(2, Math.min(8, n))}, (_, i) => ({name:'Route ' + BUS_ROUTES[i], color:BUS_COLORS[i]}));
function busNorm(g){
  const b = g.bus = Object.assign({items:[], stops:20, drv:false}, isObj(g.bus) ? g.bus : {});
  const seen = new Set();
  b.items = (Array.isArray(b.items) ? b.items : []).map(x => typeof x === 'string' ? {q:x} : x).filter(x => x && typeof x.q === 'string' && !seen.has(x.q) && seen.add(x.q)).slice(0, BUS_MAX);
  b.items.forEach(x => { if (Array.isArray(x.off)) x.off = x.off.filter(l => typeof l === 'string').slice(0, 26); else delete x.off; if (x.off && !x.off.length) delete x.off;
    if (x.ed && (typeof x.ed !== 'object' || Array.isArray(x.ed))) delete x.ed;
    if (x.ed){ const e = x.ed, o = {}; if (typeof e.title === 'string') o.title = e.title.slice(0, 120); if (typeof e.stem === 'string') o.stem = e.stem.slice(0, 6000); if (isObj(e.parts)){ o.parts = {}; Object.keys(e.parts).slice(0, 26).forEach(k => { if (typeof e.parts[k] === 'string') o.parts[String(k).slice(0, 8)] = e.parts[k].slice(0, 2000); }); } x.ed = o; } });
  b.stops = Math.max(6, Math.min(60, Math.round(+b.stops) || 20)); b.drv = !!b.drv;
  if (!Array.isArray(g.races)) g.races = [];
  g.teams = g.teams.slice(0, 8).map((t, i) => ({name:String(t.name || 'Route ' + BUS_ROUTES[i]).slice(0, 30), color:BUS_COLORS.includes(t.color) ? t.color : BUS_COLORS[i % 8]}));
  if (g.teams.length < 2) g.teams = busTeams(2);
  return g;
}
const busQ = id => S.bank.find(q => q.id === id) || null;
// A race question as the race uses it: the bank question with this race's wording laid over it
const busItemQ = x => { const q = x && busQ(x.q); return q && busFits(q) ? rlWithEd(q, x.ed) : null; };
const busQs = g => g.bus.items.map(busItemQ).filter(Boolean);
const busPairs = g => g.bus.items.map(x => ({x, q:busItemQ(x)})).filter(p => p.q);
// Parts of a calculation: every part (so the warning note can check them), with written ones marked w and never on
function busPartsOf(x, q){ const off = new Set(x.off || []); return (q.parts || []).map((p, j) => { const l = rlPartLabel(p, j), w = !!p && p.kind === 'short'; return {l, w, on:!w && !off.has(l), prompt:gmPlain((p && p.prompt) || '')}; }); }
const busOnParts = (x, q) => q.type === 'numerical' ? busPartsOf(x, q).filter(p => p.on).length : 1;
// Stops: a group that gets every problem right on the first try travels about this far, so the finish line asks for real work
const busSuggest = ps => { const per = {mild:1, medium:1.5, spicy:2}; const t = ps.reduce((a, p) => a + (per[heatOf(p.q)] || 1.5) * Math.max(1, busOnParts(p.x, p.q)), 0); return Math.max(8, Math.min(60, Math.round(t * 0.8))); };
function busPickerHTML(pre){
  const topics = [...new Set(S.bank.filter(busFits).map(q => q.topic || 'General'))].sort(unitSort);
  return `<div class="grid sm:grid-cols-[1.6fr_1fr_.8fr] gap-2 mb-2"><input class="inp" type="search" id="bp-q" placeholder="Search titles and wording" aria-label="Search questions"><select class="inp" id="bp-topic" aria-label="Unit"><option value="">All units</option>${topics.map(x => `<option value="${esc(x)}"${x === pre ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select><select class="inp" id="bp-heat" aria-label="Heat level"><option value="">Any heat</option><option value="mild">Mild</option><option value="medium">Medium</option><option value="spicy">Spicy</option></select></div>
    <div class="flex flex-wrap items-center gap-2 mb-2"><span class="help" id="bp-n" aria-live="polite"></span><span class="ml-auto flex gap-2"><button type="button" class="btn sm" id="bp-auto" title="Pick a spread of mild, medium and spicy questions from what the list shows">Pick 10 for me</button><button type="button" class="btn sm ghost" id="bp-none">Clear</button></span></div>
    <div class="gm-picklist" id="bp-list" role="group" aria-label="Questions"></div>`;
}
function busPickerWire(root, want, room){
  const list = () => { const s = $('#bp-q', root).value.trim().toLowerCase(), tp = $('#bp-topic', root).value, ht = $('#bp-heat', root).value;
    return S.bank.filter(q => busFits(q) && (!tp || (q.topic || 'General') === tp) && (!ht || heatOf(q) === ht) && (!s || (q.title + ' ' + gmPlain(q.stem)).toLowerCase().includes(s))); };
  const count = () => { $('#bp-n', root).textContent = want.size ? `${want.size} picked${want.size >= room ? ' (that’s the most a race holds)' : ''}` : `Pick up to ${room}.`; };
  const draw = () => { const all = list(), qs = all.filter(q => want.has(q.id)).concat(all.filter(q => !want.has(q.id))).slice(0, 150);
    $('#bp-list', root).innerHTML = qs.length ? qs.map(q => { const h = heatOf(q); return `<label class="gm-pick${want.has(q.id) ? ' on' : ''}"><span class="rl-pick-c"><input type="checkbox" value="${esc(q.id)}"${want.has(q.id) ? ' checked' : ''}><span class="gm-pick-t">${esc(q.title || 'Untitled')}</span></span><span class="gm-pick-s">${esc(gmSnip(q, null, 140))}</span><span class="gm-pick-m">${esc(q.topic || 'General')} · ${esc(TYPE_LABEL[q.type] || q.type)}${LEVEL_ICON[h] ? ` · <span class="lvl lvl-${h}">${LEVEL_ICON[h]} ${LEVEL_LABEL[h]}</span>` : ''}</span></label>`; }).join('') : '<p class="help m-0">No questions match.</p>';
    count(); };
  $('#bp-list', root).addEventListener('change', e => { const c = e.target; if (!c.matches('input[type=checkbox]')) return; if (c.checked){ if (want.size >= room){ c.checked = false; return; } want.add(c.value); } else want.delete(c.value); c.closest('.gm-pick').classList.toggle('on', c.checked); count(); });
  $('#bp-auto', root).onclick = () => { const pool = list().filter(q => !want.has(q.id)), rng = mulberry32((Math.random() * 4294967296) >>> 0), by = h => shuffle(pool.filter(q => heatOf(q) === h), rng);
    const n = Math.min(10, room - want.size), mix = [...by('mild').slice(0, Math.round(n * 0.3)), ...by('medium').slice(0, Math.round(n * 0.4)), ...by('spicy').slice(0, n)].slice(0, n);
    shuffle(pool, rng).forEach(q => { if (mix.length < n && !mix.includes(q)) mix.push(q); }); mix.forEach(q => want.add(q.id)); draw(); };
  $('#bp-none', root).onclick = () => { want.clear(); draw(); };
  qpvAttach(root, $('#bp-list', root));
  ['#bp-q', '#bp-topic', '#bp-heat'].forEach(s => $(s, root).addEventListener(s === '#bp-q' ? 'input' : 'change', draw));
  draw();
}
async function busNewDialog(units){
  if (!S.bank.some(busFits)){ toast('Your bank has no questions a race can check yet', 'error'); return false; }
  const want = new Set(), unit = units && units[0] || (S.meta && S.meta.unit) || '';
  const r = await modal({title:'New bus race', wide:true,
    body:`<p class="mt-0">Every group gets the same questions in its own order, with its own numbers. Students join on their computers, and the first right answer in a group moves its bus. You run the race on the smartboard.</p>
      <div class="grid sm:grid-cols-[1.6fr_.8fr] gap-3 mb-3"><label class="fld"><span class="fld-l">Name</span><input class="inp" id="bn-name" value="${esc(unit ? unit + ' bus race' : 'Bus race')}" maxlength="80"></label>
      <label class="fld"><span class="fld-l">Groups</span><select class="inp" id="bn-g">${[2, 3, 4, 5, 6, 7, 8].map(v => `<option value="${v}"${v === Math.max(2, Math.min(8, +((S.meta || {}).busGroups) || 6)) ? ' selected' : ''}>${v} groups</option>`).join('')}</select></label></div>
      <div class="fld-l mb-1">Questions</div>${busPickerHTML(unit)}`,
    onOpen:root => busPickerWire(root, want, BUS_MAX),
    actions:[{label:'Cancel', value:null}, {label:'Make the race', kind:'primary', run:root => { if (!want.size){ toast('Pick at least one question', 'error'); return false; } return {name:$('#bn-name', root).value.trim() || 'Bus race', groups:+$('#bn-g', root).value, ids:[...want]}; }}]});
  if (!r) return false;
  S.meta.busGroups = r.groups;
  const g = {id:'gm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name:r.name, created:new Date().toISOString(), mode:'bus', rows:5, cats:[], teams:busTeams(r.groups), opts:{sound:true, level:homeCourse()}, bus:{items:r.ids.map(id => ({q:id})), stops:busSuggest(r.ids.map(id => ({x:{q:id}, q:busQ(id)})).filter(p => p.q)), drv:false}, races:[]};
  gmNorm(g); gmList().unshift(g); S.ui.gameId = g.id; gmSave(g); if (S.ui.ws !== 'games') setWs('games'); renderGames();
  toast(`“${g.name}” is ready with ${r.ids.length} question${r.ids.length === 1 ? '' : 's'}`, 'success');
  return true;
}
function busSample(x){
  const q = busItemQ(x); if (!q) return null;
  const c = busClean(q, x.off); let it; try { it = instantiate(c, mulberry32((Math.random() * 4294967296) >>> 0), gmCfg(gmCur())); } catch { return null; }
  const off = new Set(c.off || []); if (off.size && Array.isArray(it.parts)) instKeepParts(it, p => !off.has(p.label0 || p.label));
  it.num = ''; it.boxes = []; it.partBoxes = null; it.fillPage = false; it.blank = null; return it;
}
async function busPreview(g, i){
  const x = g.bus.items[i], show = () => { const it = busSample(x); return it ? `<div class="rl-prev"><div class="paper mini rl-prev-paper" style="${rlPaperVars()}">${questionHTML(it, gmCfg(), 'exam')}</div><div class="rl-prev-sol" style="${rlPaperVars()}"><div class="rl-sl">Solution with these numbers</div>${rlSolHTML(it, true)}</div></div>` : '<p class="m-0">This question can’t be shown.</p>'; };
  const q = busItemQ(x); if (!q) return;
  const v = await modal({title:`Question ${i + 1}: ${q.title || 'Untitled'}`, wide:true,
    body:`<p class="help mt-0">Each group gets its own numbers, so these are just a sample.</p>${show()}`,
    actions:[{label:'Edit…', value:'edit'}, {label:'Close', kind:'primary', value:true}]});
  if (v === 'edit') return rlEditDialog(g, i, x, 'race');
}
async function busAddDialog(g){
  const want = new Set(g.bus.items.map(x => x.q)), room = BUS_MAX;
  const r = await modal({title:'Questions in this race', wide:true, body:busPickerHTML(''), onOpen:root => busPickerWire(root, want, room),
    actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:() => [...want]}]});
  if (!r) return;
  const keep = g.bus.items.filter(x => r.includes(x.q)); r.forEach(id => { if (!keep.some(x => x.q === id)) keep.push({q:id}); });
  g.bus.items = keep; gmSave(g); renderGames();
}
function busEditorHTML(g){
  busNorm(g); const n = busQs(g).length, G = g.teams.length, sug = busSuggest(busPairs(g)), L = g.bus.items.length;
  const rows = g.bus.items.map((x, i) => { const base = busQ(x.q), q = busItemQ(x), h = q ? heatOf(q) : '', ps = q && q.type === 'numerical' ? busPartsOf(x, q) : [], vis = ps.filter(p => !p.w), np = vis.length, non = vis.filter(p => p.on).length, nw = ps.length - np;
    const sw = np > 1 ? `<span class="rl-parts" role="group" aria-label="Parts of question ${i + 1} to use"><span class="rl-parts-l">Parts</span>${vis.map(p => `<button class="rl-pt${p.on ? ' on' : ''}" data-act="bus-part" data-i="${i}" data-p="${esc(p.l)}" aria-pressed="${p.on}" title="${esc(`(${p.l}) ${p.prompt}`.slice(0, 160))}${p.on && non === 1 ? ' · the last part that’s on' : ''}">${esc(p.l)}</button>`).join('')}${non < np ? `<button class="rl-pall" data-act="bus-part-all" data-i="${i}">All on</button>` : ''}</span>${rlPartsNote(q, ps)}` : (q && ps.length > 1 ? rlPartsNote(q, ps) : '');
    const why = !base ? 'This question was deleted from your bank' : qTest(base) ? 'This question is for tests only' : !q ? 'A computer can’t check this kind of question' : '';
    return `<li class="rl-row${q ? '' : ' missing'}"><span class="rl-n">${i + 1}</span>
      <span class="rl-rt">${q ? `<button class="rl-ttl" data-act="bus-prev" data-i="${i}" title="See it with sample numbers">${esc(q.title || 'Untitled')}</button><span class="rl-meta">${esc(q.topic || 'General')} · ${esc(TYPE_LABEL[q.type] || q.type)}${np > 1 ? (non < np ? ` · ${non} of ${np} parts` : ` · ${np} parts`) : ''}${nw ? ` · ${nw} written part${nw === 1 ? '' : 's'} left out` : ''}${x.ed ? ' · <b>edited for this race</b>' : ''}${LEVEL_ICON[h] ? ` · <span class="lvl lvl-${h}">${LEVEL_ICON[h]} ${LEVEL_LABEL[h]}</span>` : ''}</span>${sw}` : `<span class="rl-ttl">${esc(base ? base.title || 'Untitled' : why)}</span><span class="rl-meta">${base ? esc(why) + '. ' : ''}Swap it or remove it</span>`}</span>
      <span class="rl-rb"><button class="btn icon ghost sm" data-act="bus-move" data-i="${i}" data-d="-1" aria-label="Move question ${i + 1} up" title="Move up"${i ? '' : ' disabled'}>↑</button><button class="btn icon ghost sm" data-act="bus-move" data-i="${i}" data-d="1" aria-label="Move question ${i + 1} down" title="Move down"${i < L - 1 ? '' : ' disabled'}>↓</button>${q ? `<button class="btn sm" data-act="bus-edit" data-i="${i}" title="Change the wording, for this race or in your bank">Edit</button>` : ''}<button class="btn sm" data-act="bus-swap" data-i="${i}" title="Swap for another question from the same unit">Swap</button><button class="btn icon ghost sm del-ico" data-act="bus-rm" data-i="${i}" aria-label="Remove question ${i + 1}" title="Remove">${ico('trash', 15)}</button></span></li>`; }).join('');
  const past = g.races.slice(0, 6);
  return `<div class="gm-wrap gm-ed rl-ed bus-ed">
    <div class="gm-edbar">
      <button class="btn sm ghost" data-act="gm-home" aria-label="Back to all games">← Games</button>
      <input class="inp gm-name" data-gm="name" value="${esc(g.name)}" aria-label="Race name" maxlength="80">
      <span class="gm-edbar-r"><button class="btn primary gm-playbtn" data-act="gm-play" data-id="${esc(g.id)}"${n ? '' : ' disabled'}>▶ ${g.live ? 'Back to the race' : 'Start a race'}</button></span>
    </div>
    <div class="gm-grid2">
      <section class="card gm-panel"><div class="card-h"><span>Questions <span class="help">${n}</span></span><button class="btn sm" data-act="bus-add">Choose questions…</button></div>
        <div class="card-b grid gap-3">${g.bus.items.length ? `<ol class="rl-list">${rows}</ol>` : emptyState('list', 'No questions yet', 'Choose questions from your bank. Any kind works except written answers, which a computer can’t check.', '<button class="btn primary" data-act="bus-add">Choose questions…</button>')}
        <p class="help m-0">Each group gets these in its own order, with its own numbers. A group that finishes them all starts over with new numbers. The order here is only for your list. Press a title to see the question with sample numbers.</p></div></section>
      <div class="grid gap-4 content-start">
        <section class="card gm-panel"><div class="card-h"><span>The route</span></div><div class="card-b grid gap-3">
          <label class="fld"><span class="fld-l">Stops to the finish line</span><input class="inp" type="number" min="6" max="60" data-bus-opt="stops" value="${g.bus.stops}" aria-describedby="bus-stops-h"></label>
          <p class="help m-0" id="bus-stops-h">A right answer moves a bus 1 stop for a mild question, 1½ for medium and 2 for spicy. Each part of a calculation counts. ${sug !== g.bus.stops ? `For these questions about ${sug} stops works well. <button class="linkbtn" data-act="bus-sug" data-v="${sug}">Use ${sug}</button>` : 'That suits these questions.'}</p>
          <ul class="help m-0 bus-rules"><li><b>Express:</b> three right on the first try in a row adds a bonus stop.</li><li><b>Hints</b> cost half a stop. After three misses a group can skip a problem.</li><li><b>Rush hour</b> (you turn it on during the race) doubles every move.</li></ul>
          ${gmLevelHTML(g, 'Which parts and hints students get. Set parts for each level in the question editor.')}
          <label class="fld"><span class="fld-l">Who answers</span><select class="inp" data-bus-opt="drv"><option value="0"${g.bus.drv ? '' : ' selected'}>Anyone in the group: the first right answer counts</option><option value="1"${g.bus.drv ? ' selected' : ''}>Take turns: a different driver types each answer</option></select></label>
          <label class="tog"><input type="checkbox" data-gm-opt="sound"${g.opts.sound ? ' checked' : ''}>Sounds on the smartboard</label>
        </div></section>
        <section class="card gm-panel"><div class="card-h"><span>Buses <span class="help">${G}</span></span>${G < 8 ? '<button class="btn sm" data-act="bus-team" data-d="1">+ Bus</button>' : ''}</div><div class="card-b grid gap-2">
          ${g.teams.map((t, i) => `<div class="gm-teamrow"><span class="bus-mini">${busSVG(t.color, BUS_ROUTES[i])}</span><input class="inp" data-gm-team="${i}" value="${esc(t.name)}" aria-label="Bus ${i + 1} name" maxlength="30">${G > 2 && i === G - 1 ? `<button class="btn icon ghost sm" data-act="bus-team" data-d="-1" aria-label="Remove ${esc(t.name)}" title="Remove">✕</button>` : '<span></span>'}</div>`).join('')}
          <p class="help m-0">Students pick their group’s bus when they join.</p>
        </div></section>
        ${past.length ? `<section class="card gm-panel"><div class="card-h"><span>Past races</span></div><div class="card-b grid gap-2">${past.map((x, i) => { const w = busRank(x.groups)[0]; return `<div class="hm-li"><span class="min-w-0"><b class="block truncate">${esc(fmtDate(x.at))}${w ? ` · ${esc(w.g.nm)} won` : ''}</b><span class="help">${x.groups.length} buses · ${x.stops} stops</span></span><button class="btn sm" data-act="bus-res" data-i="${i}">Results</button></div>`; }).join('')}</div></section>` : ''}
      </div>
    </div></div>`;
}
document.addEventListener('change', e => {
  const el = e.target; if (!el.closest || !el.closest('#games-root .bus-ed')) return; const g = gmCur(); if (!g || g.mode !== 'bus') return;
  const k = el.dataset.busOpt; if (!k) return;
  if (k === 'stops') g.bus.stops = Math.max(6, Math.min(60, Math.round(+el.value) || 20));
  if (k === 'drv') g.bus.drv = el.value === '1';
  gmSave(g); renderGames();
});
Object.assign(ACT, {
  'bus-new':b => busNewDialog(b && b.dataset && b.dataset.unit ? [b.dataset.unit] : null),
  'bus-add':() => { const g = gmCur(); if (g) busAddDialog(g); },
  'bus-rm':b => { const g = gmCur(); if (!g) return; const i = +b.dataset.i; g.bus.items.splice(i, 1); gmSave(g); renderGames(); const f = $(`#games-root [data-act="bus-rm"][data-i="${Math.min(i, g.bus.items.length - 1)}"]`); if (f) f.focus(); },
  'bus-prev':b => { const g = gmCur(); if (g) return busPreview(g, +b.dataset.i); },
  'bus-edit':b => { const g = gmCur(); if (g) return rlEditDialog(g, +b.dataset.i, g.bus.items[+b.dataset.i], 'race'); },
  'bus-move':b => { const g = gmCur(); if (!g) return; const i = +b.dataset.i, j = i + +b.dataset.d, it = g.bus.items; if (j < 0 || j >= it.length) return; [it[i], it[j]] = [it[j], it[i]]; gmSave(g); renderGames(); const f = $(`#games-root [data-act="bus-move"][data-i="${j}"][data-d="${b.dataset.d}"]`) || $(`#games-root [data-act="bus-move"][data-i="${j}"]:not([disabled])`); if (f) f.focus(); },
  'bus-swap':b => { const g = gmCur(); if (!g) return; const i = +b.dataset.i, old = g.bus.items[i], q = old && busQ(old.q), unit = q ? q.topic || 'General' : '';
    const used = new Set(g.bus.items.map(x => x.q)), pool = S.bank.filter(c => busFits(c) && !used.has(c.id) && (!unit || (c.topic || 'General') === unit)), h = q ? heatOf(q) : '', same = pool.filter(c => heatOf(c) === h && (!q || c.type === q.type));
    const from = same.length ? same : pool.filter(c => heatOf(c) === h).length ? pool.filter(c => heatOf(c) === h) : pool, pick = from[Math.floor(Math.random() * from.length)];
    if (!pick){ toast(`No other questions from ${unit || 'your bank'} are left to swap in`, 'error'); return; }
    g.bus.items[i] = {q:pick.id}; gmSave(g); renderGames(); toast(`Swapped in “${pick.title}”`); const f = $(`#games-root [data-act="bus-swap"][data-i="${i}"]`); if (f) f.focus(); },
  'bus-part':b => { const g = gmCur(); if (!g) return; const i = +b.dataset.i, x = g.bus.items[i], q = busItemQ(x), l = b.dataset.p; if (!x || !q) return;
    const ps = busPartsOf(x, q).filter(p => !p.w), off = new Set(x.off || []);
    if (off.has(l)) off.delete(l); else { if (ps.filter(p => !off.has(p.l)).length <= 1){ toast('Leave at least one part on', 'error'); return; } off.add(l); }
    x.off = ps.map(p => p.l).filter(z => off.has(z)); if (!x.off.length) delete x.off; gmSave(g); renderGames();
    const f = $(`#games-root [data-act="bus-part"][data-i="${i}"][data-p="${CSS.escape(l)}"]`); if (f) f.focus(); },
  'bus-part-all':b => { const g = gmCur(); if (!g) return; const i = +b.dataset.i, x = g.bus.items[i]; if (!x) return; delete x.off; gmSave(g); renderGames(); const f = $(`#games-root [data-act="bus-part"][data-i="${i}"]`); if (f) f.focus(); },
  'bus-sug':b => { const g = gmCur(); if (!g) return; g.bus.stops = +b.dataset.v; gmSave(g); renderGames(); },
  'bus-team':b => { const g = gmCur(); if (!g) return; if (+b.dataset.d > 0 && g.teams.length < 8){ const i = g.teams.length; g.teams.push({name:'Route ' + BUS_ROUTES[i], color:BUS_COLORS[i]}); } else if (+b.dataset.d < 0 && g.teams.length > 2) g.teams.pop(); gmSave(g); renderGames(); },
  'bus-res':b => { const g = gmCur(); if (g && g.races[+b.dataset.i]) busResultsDialog(g, g.races[+b.dataset.i]); },
});

/* ---------- the smartboard ---------- */
async function busUpdateDialog(url, v, need = 4, what = 'bus races'){
  const code = heatScript(typeof csSetupKey === 'function' ? csSetupKey() : '');
  await modal({title:`One-time update for ${what}`, wide:true, body:`<div class="grid gap-3">
    <p class="m-0">${what === 'bus races' ? 'Races run' : 'Short practice links work'} through the Google Sheet EZA Physics already uses for ratings and sign-in. Its script needs version ${need} ${v ? `(it has version ${v})` : ''}. This takes about 2 minutes, once. The sheet’s web address stays the same, so sign-in, practice links and ratings keep working.</p>
    <ol class="heat-steps">
      <li><b>Open the sheet</b> in Google Sheets, then choose <b>Extensions → Apps Script</b>.</li>
      <li><b>Replace the code.</b> Click in the code, press <b>Ctrl+A</b>, delete it, paste this code in its place and press <b>Save</b>.
        <div class="heat-code"><textarea class="inp mono" readonly rows="6" id="bu-code" aria-label="Apps Script code">${esc(code)}</textarea><button class="btn sm" type="button" id="bu-copy">Copy code</button></div></li>
      <li><b>Publish the new version.</b> Choose <b>Deploy → Manage deployments</b>, click the pencil (<b>Edit</b>), pick <b>New version</b> under Version, and press <b>Deploy</b>. Don’t use New deployment, because that makes a new web address.</li>
      <li><b>Check it.</b> <span class="flex gap-2 items-center flex-wrap mt-1"><button class="btn sm" type="button" id="bu-test">Check my sheet</button><span class="help" id="bu-msg" role="status"></span></span></li>
    </ol></div>`,
    actions:[{label:'Close', kind:'primary', value:true}],
    onOpen:root => {
      $('#bu-copy', root).onclick = async () => { toast(await copyText(code) ? 'Code copied' : 'Copy failed. Select the code and copy it.', 'success'); };
      $('#bu-test', root).onclick = async () => { const m = $('#bu-msg', root); m.textContent = 'Checking…'; const nv = await busVersion(url);
        m.innerHTML = nv >= need ? `<span class="tx-ok">✓ Ready for ${what}. Close this to go on.</span>` : nv ? `<span class="tx-bad">It still has version ${nv}. In Deploy → Manage deployments, edit the deployment, pick New version, and press Deploy.</span>` : '<span class="tx-bad">Couldn’t reach the sheet. Check that its access is set to Anyone.</span>'; };
    }});
}
const busHex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
async function busOpen(g){
  busNorm(g); const ps = busPairs(g), qs = ps.map(p => p.q); if (!qs.length){ toast('Choose some questions for the race first', 'error'); return; }
  const url = busSheet();
  if (!url){ await modal({title:'Bus races need your ratings sheet', body:'<p class="m-0">Races run live through a Google Sheet you own. Set up the ratings sheet first (Data → Ratings → Set up), then start the race.</p>', actions:[{label:'OK', kind:'primary', value:true}]}); return; }
  // pick up a race that is still running
  let live = g.live && /^[a-z0-9]{6,24}$/.test(g.live.id || '') && /^[a-f0-9]{32}$/.test(g.live.key || '') ? g.live : null;
  if (live){ let s = null; try { s = await busGet(url, {op:'st', id:live.id, key:live.key}); } catch {}
    if (s && s.ok && s.st !== 'end'){ const ch = await modal({title:'Pick up the race?', body:`<p class="m-0">A race of “${esc(g.name)}” is still going${s.st === 'lobby' ? ' (students are joining)' : ''}. Pick it up, or start a new one with a new link?</p>`, actions:[{label:'Cancel', value:null}, {label:'New race', value:'new'}, {label:'Pick it up', kind:'primary', value:'go'}]});
      if (!ch) return; if (ch === 'go') return busBoard(g, url, live, s); }
    live = null; }
  const v = await busVersion(url);
  if (v < 4){ await busUpdateDialog(url, v); if (await busVersion(url) < 4) return; }
  toast('Setting up the race…');
  const id = busHex(5).replace(/[^a-z0-9]/g, '').slice(0, 10), key = busHex(16);
  const data = {v:1, g:S.config.g === 'asis' ? '' : S.config.g, lv:gmLevel(g), title:g.name, items:ps.map(p => busClean(p.q, p.x.off))};
  const packed = await packPractice(data);
  try { await busPost(url, {app:'physgen', a:'race', id, key, d:packed, r:{stops:g.bus.stops, drv:g.bus.drv, n:qs.length, title:g.name, g:g.teams.map(t => ({nm:t.name, c:t.color}))}}); } catch {}
  let s = null; for (let i = 0; i < 8 && !(s && s.ok); i++){ await new Promise(r => setTimeout(r, i ? 1200 : 600)); try { s = await busGet(url, {op:'st', id, key}); } catch {} }
  if (!s || !s.ok){ toast('Couldn’t start the race on your sheet. Check your internet and try again.', 'error'); return; }
  g.live = {id, key, at:new Date().toISOString(), qs:qs.map(q => q.id)}; gmSave(g);
  busBoard(g, url, g.live, s);
}
function busBoard(g, url, live, s){
  if (GM.play) gpClose();
  const link = busLink(live.id, url);
  GM.play = {g, mode:'bus', url, live, link, s, at:Date.now(), seq:s.seq || 0, tv:false, join:s.st === 'lobby', fx:{}, poll:0, saved:false, qs:(live.qs || g.bus.items.map(x => x.q)).map(id => busItemQ(g.bus.items.find(x => x.q === id)) || busQ(id))};
  GM.prevFocus = document.activeElement;
  $('#game-root').innerHTML = `<div class="gp bus-gp" role="dialog" aria-modal="true" aria-labelledby="gp-title">
    <div class="gp-top bus-top"><h2 id="gp-title" class="gp-t bus-t"><span class="bus-logo" aria-hidden="true">${busSVG('#ffb020', 'PG')}</span><span class="gp-tname">${esc(g.name)}</span></h2>
      <span id="bus-status" class="bus-status" role="status"></span>
      <span class="gp-top-r" id="bus-ctl"></span></div>
    <div id="gp-stage" class="gp-stage bus-stage" tabindex="-1"></div>
    <div id="bus-ticker" class="bus-ticker" aria-live="polite"></div></div>`;
  GM.bg = ['header', 'main:not([hidden])', '#backup-banner', '#tour-nudge', '#skip-link'].flatMap(q => $$(q)); GM.bg.forEach(x => x.setAttribute('inert', ''));
  document.body.classList.add('gp-on');
  g.played = (g.played || 0) + 1; g.lastPlayed = new Date().toISOString(); saveSoon();
  busPaint(true); busPoll();
}
async function busPoll(){
  const P = GM.play; if (!P || P.mode !== 'bus') return; clearTimeout(P.poll);
  try { const s = await busGet(P.url, {op:'st', id:P.live.id, key:P.live.key}); if (GM.play !== P) return; if (s && s.ok){ busTake(s); P.off = 0; } else if (s && s.why === 'gone'){ P.gone = true; busPaint(); } } catch { if (GM.play === P){ P.off = (P.off || 0) + 1; busStatus(); } }
  if (GM.play === P) P.poll = setTimeout(busPoll, P.s.st === 'end' ? 10000 : 1800);
}
function busTake(s){
  const P = GM.play, old = P.s; P.s = s; P.at = Date.now();
  const news = (s.ev || []).filter(e => e.s > P.seq); if (news.length) P.seq = Math.max(...news.map(e => e.s));
  news.forEach(e => { if (e.e === 'express'){ P.fx[e.g] = Date.now(); busSound('horn'); } else if (e.e === 'finish'){ P.fx[e.g] = Date.now(); busSound('finish'); } else if (e.e === 'move') busSound('move'); });
  if (s.st === 'end' && !P.saved) busSaveResults();
  const full = !old || old.st !== s.st || old.gs.length !== s.gs.length || old.hide !== s.hide;
  if (old && old.st === 'lobby' && s.st === 'run') P.join = false;
  busPaint(full);
  if (news.length) busTicker(news);
}
function busSound(kind){ const P = GM.play; if (!P || !P.g.opts.sound || typeof bdAudio !== 'function') return; try { const ctx = bdAudio(); if (!ctx) return;
  if (kind === 'horn'){ [0, 0.32].forEach(t => { bdTone(ctx, {f:311, type:'sawtooth', t, dur:0.26, vol:0.07}); bdTone(ctx, {f:392, type:'sawtooth', t, dur:0.26, vol:0.06}); }); }
  else if (kind === 'move'){ bdTone(ctx, {f:880, t:0, dur:0.1, vol:0.08}); bdTone(ctx, {f:1175, t:0.08, dur:0.14, vol:0.07}); }
  else if (kind === 'finish'){ [523, 659, 784, 1047].forEach((f, i) => bdTone(ctx, {f, t:i * 0.12, dur:0.3, vol:0.14})); bdTone(ctx, {f:392, type:'sawtooth', t:0.55, dur:0.5, vol:0.06}); }
  else if (kind === 'go'){ [392, 392, 392, 784].forEach((f, i) => bdTone(ctx, {f, t:i * 0.45, dur:i === 3 ? 0.6 : 0.18, vol:0.12})); }
} catch {} }
const busClock = ms => { const t = Math.max(0, Math.floor(ms / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
function busRunMs(){ const P = GM.play, s = P.s; return s.st === 'run' ? s.run + (Date.now() - P.at) : s.run; }
function busStatus(){
  const P = GM.play; if (!P) return; const s = P.s, el = $('#bus-status'); if (!el) return;
  el.innerHTML = P.gone ? '<span class="bus-chip bad">This race has ended on the sheet</span>' : `${s.st === 'lobby' ? '<span class="bus-chip">Boarding</span>' : s.st === 'pause' ? '<span class="bus-chip warn">Paused</span>' : s.st === 'end' ? '<span class="bus-chip">Race over</span>' : '<span class="bus-chip live">Live</span>'}${s.st !== 'lobby' ? `<span class="bus-clock">${busClock(busRunMs())}</span>` : ''}${s.rush && s.st !== 'end' ? '<span class="bus-chip rush">Rush hour ×2</span>' : ''}${P.off > 1 ? '<span class="bus-chip bad">Reconnecting…</span>' : ''}`;
}
function busCtlHTML(){
  const P = GM.play, s = P.s, b = (act, label, extra = '', ic = '') => `<button class="gp-b bus-b${extra}" data-act="${act}">${ic}<span class="gp-bl">${label}</span></button>`;
  if (s.st === 'end') return b('bus-join', 'Join link') + b('bus-tv', 'Teacher view', P.tv ? ' on' : '') + `<button class="gp-b" data-act="gp-close" title="Leave">✕<span class="gp-bl">Leave</span></button>`;
  return (s.st === 'lobby' ? `<button class="gp-b bus-go" data-act="bus-ctl" data-do="go">▶ Start the race</button>` : s.st === 'pause' ? `<button class="gp-b bus-go" data-act="bus-ctl" data-do="play">▶ Resume</button>` : b('bus-ctl" data-do="pause', 'Pause'))
    + (s.st !== 'lobby' ? `<button class="gp-b bus-b${s.rush ? ' on' : ''}" data-act="bus-ctl" data-do="rush" aria-pressed="${!!s.rush}" title="Every right answer moves a bus twice as far (R)"><span class="gp-bl">Rush hour</span></button><button class="gp-b bus-b${s.hide ? ' on' : ''}" data-act="bus-ctl" data-do="hide" aria-pressed="${!!s.hide}" title="Hide where the buses are, for a surprise finish (H)"><span class="gp-bl">Hide positions</span></button>` : '')
    + `<button class="gp-b bus-b${P.join ? ' on' : ''}" data-act="bus-join" aria-pressed="${P.join}" title="Show the QR code and link (J)"><span class="gp-bl">Join link</span></button>`
    + `<button class="gp-b bus-b${P.tv ? ' on' : ''}" data-act="bus-tv" aria-pressed="${P.tv}" title="Which problem each group is on and where they’re stuck (T)"><span class="gp-bl">Teacher view</span></button>`
    + `<button class="gp-b" data-act="gp-sound" aria-pressed="${!!P.g.opts.sound}" title="Sounds"><span class="gp-snd">${P.g.opts.sound ? '🔊' : '🔈'}</span><span class="sr-only">Sounds</span></button>`
    + `<button class="gp-b" data-act="gp-full" title="Full screen (F)">${ico('expand', 15)}<span class="sr-only">Full screen</span></button>`
    + (s.st !== 'lobby' ? `<button class="gp-b bus-end" data-act="bus-end" title="End the race and show the winners">${ico('flag', 15)}<span class="gp-bl">End race</span></button>` : '')
    + `<button class="gp-b" data-act="gp-close" title="Leave this screen. The race keeps going until you end it.">✕<span class="sr-only">Leave</span></button>`;
}
function busJoinHTML(big){
  const P = GM.play, link = P.link, short = link.replace(/^https?:\/\//, '');
  return `<div class="bus-join${big ? ' big' : ''}"><div class="bus-qr">${qrSVG(link, big ? 300 : 200)}</div><div class="bus-jt"><h3>${big ? 'Get on the bus' : 'Join the race'}</h3><p>Scan the code, or open the link your teacher posted. Type your first name and pick your group’s bus.</p>
    <div class="bus-link"><span class="mono">${esc(short.length > 70 ? short.slice(0, 40) + '…' + short.slice(-16) : short)}</span><button class="btn sm" data-act="bus-copy">Copy link</button></div>
    ${big ? `<div class="bus-boarded">${P.s.gs.map((x, i) => `<div class="bus-bd" style="--bc:${esc(x.c)}">${busSVG(x.c, BUS_ROUTES[i % 8])}<b>${esc(x.nm)}</b><span>${x.mem.length ? esc(x.mem.join(', ')) : 'Waiting for riders'}</span></div>`).join('')}</div>` : ''}</div></div>`;
}
function busLaneHTML(x, i){
  const P = GM.play, s = P.s, pct = Math.min(1, x.pos / s.stops), fx = P.fx[i] && Date.now() - P.fx[i] < 6500, exp = fx && !x.fin, hid = s.hide && s.st !== 'end';
  const qn = P.qs.length ? (() => { const deck = busDeck(P.live.id, i, P.qs.length), q = P.qs[deck[x.k % P.qs.length]]; return q ? q.title : ''; })() : '';
  const stuck = s.st === 'run' && (x.m >= 3 || (x.ka && s.now - x.ka > 240000));
  return `<div class="bl${x.fin ? ' fin' : ''}${fx ? ' fx' : ''}" style="--bc:${esc(x.c)}" data-g="${i}">
    <div class="bl-h"><span class="bl-dot"></span><b class="bl-n">${esc(x.nm)}</b><span class="bl-m">${x.mem.length} rider${x.mem.length === 1 ? '' : 's'}</span>
      ${x.fin && !hid ? `<span class="bl-pl">🏁 ${busPlace(x.pl)}</span>` : ''}${!hid && x.sk && !x.fin ? `<span class="bl-sk" title="Right on the first try in a row">${'●'.repeat(x.sk)}${'○'.repeat(3 - x.sk)}</span>` : ''}${x.x && !hid ? `<span class="bl-x">${x.x} Express</span>` : ''}
      ${P.tv ? `<span class="bl-tv${stuck ? ' stuck' : ''}">Problem ${x.k + 1}${qn ? ': ' + esc(qn) : ''}${x.m ? ` · ${x.m} miss${x.m === 1 ? '' : 'es'}` : ''}${x.ka && s.st === 'run' ? ` · ${busClock(s.now - x.ka)}` : ''}${x.h ? ' · hint' : ''}</span>` : ''}</div>
    <div class="bl-road"><span class="bl-stops" style="--n:${s.stops}"></span><span class="bl-fin"></span>
      <span class="bl-bus${hid ? ' hid' : ''}" style="--p:${hid ? 0 : pct.toFixed(4)}">${hid ? '<span class="bl-q">?</span>' : busSVG(x.c, BUS_ROUTES[i % 8], {express:exp})}</span></div></div>`;
}
function busRouteHTML(){
  const P = GM.play, s = P.s, names = Array.from({length:5}, (_, j) => BUS_STOPS[(j * 3 + P.live.id.charCodeAt(0)) % BUS_STOPS.length]);
  return `<div class="bus-route">${s.rush && s.st !== 'end' ? '<div class="bus-rush">⚡ Rush hour: every right answer moves twice as far</div>' : ''}
    <div class="bus-ruler" aria-hidden="true">${names.map((n, j) => `<span style="left:${(j / 5 * 100).toFixed(1)}%">${j ? esc(n) : 'Depot'}</span>`).join('')}<span class="end">Terminal · ${s.stops} stops</span></div>
    <div class="bus-lanes">${s.gs.map(busLaneHTML).join('')}</div></div>`;
}
function busStandHTML(){
  const P = GM.play, s = P.s;
  if (s.hide && s.st !== 'end') return `<div class="bus-stand"><h3>Standings</h3><p class="bus-hidden">Hidden for the final stretch. 🤫</p></div>`;
  return `<div class="bus-stand"><h3>Standings</h3><ol>${busRank(s.gs).map(({g:x, i}) => `<li style="--bc:${esc(x.c)}"><span class="bl-dot"></span><b>${esc(x.nm)}</b><span>${x.fin ? '🏁 ' + busPlace(x.pl) : busFmtStops(x.pos) + ' / ' + s.stops}</span></li>`).join('')}</ol></div>`;
}
function busPodiumHTML(){
  const P = GM.play, s = P.s, r = busRank(s.gs), top = r.slice(0, 3), order = [top[1], top[0], top[2]].filter(Boolean);
  return `<div class="bus-pod"><h2>${top[0] ? esc(top[0].g.nm) + ' wins!' : 'Race over'}</h2><div class="bus-pod-row">${order.map(({g:x, i}) => { const n = r.findIndex(y => y.i === i) + 1; return `<div class="bus-pod-c p${n}" style="--bc:${esc(x.c)}">${busSVG(x.c, BUS_ROUTES[i % 8])}<b>${esc(x.nm)}</b><div class="bus-pod-b"><span>${busPlace(n)}</span><small>${x.fin ? 'reached the terminal' : busFmtStops(x.pos) + ' stops'}</small></div></div>`; }).join('')}</div>
    ${r.length > 3 ? `<ol class="bus-pod-rest" start="4">${r.slice(3).map(({g:x}) => `<li>${esc(x.nm)} · ${busFmtStops(x.pos)} stops</li>`).join('')}</ol>` : ''}
    <div class="bus-pod-acts"><button class="btn" data-act="bus-res-now">See question results</button><button class="btn" data-act="bus-pod-off">Back to the route</button></div></div>`;
}
function busPaint(full){
  const P = GM.play; if (!P || P.mode !== 'bus') return; const s = P.s, st = $('#gp-stage'); if (!st) return;
  busStatus(); const ctl = $('#bus-ctl'), ch = busCtlHTML(); if (ctl && ctl.dataset.h !== ch){ ctl.innerHTML = ch; ctl.dataset.h = ch; }
  if (s.st === 'end' && !P.podOff){ st.innerHTML = busPodiumHTML(); return; }
  if (s.st === 'lobby' || P.join){ st.innerHTML = `<div class="bus-lobby">${busJoinHTML(true)}</div>`; return; }
  // keep the lanes in place so the buses glide from stop to stop
  if (full || !$('.bus-wrap', st)){ st.innerHTML = `<div class="bus-wrap">${busRouteHTML()}<aside class="bus-side">${busStandHTML()}<div class="bus-mjoin">${busJoinHTML(false)}</div></aside></div>`; return; }
  const lanes = $('.bus-lanes', st), tmp = document.createElement('div'); tmp.innerHTML = s.gs.map(busLaneHTML).join('');
  [...tmp.children].forEach((ln, i) => { const cur = lanes.children[i]; if (!cur){ lanes.appendChild(ln); return; }
    if (cur.className !== ln.className) cur.className = ln.className; cur.querySelector('.bl-h').innerHTML = ln.querySelector('.bl-h').innerHTML;
    const a = cur.querySelector('.bl-bus'), b = ln.querySelector('.bl-bus'); if (a.getAttribute('style') !== b.getAttribute('style')) a.setAttribute('style', b.getAttribute('style')); if (a.className !== b.className || a.innerHTML !== b.innerHTML){ a.className = b.className; a.innerHTML = b.innerHTML; } });
  const rh = $('.bus-rush', st); if (!!rh !== !!(s.rush)){ st.innerHTML = ''; return busPaint(true); }
  const sd = $('.bus-stand', st); if (sd){ const t = document.createElement('div'); t.innerHTML = busStandHTML(); if (sd.innerHTML !== t.firstElementChild.innerHTML) sd.innerHTML = t.firstElementChild.innerHTML; }
}
function busTicker(news){
  const P = GM.play, el = $('#bus-ticker'); if (!el) return;
  const nm = i => P.s.gs[i] ? esc(P.s.gs[i].nm) : '';
  const say = e => e.e === 'move' ? `<b>${nm(e.g)}</b> +${busFmtStops(e.d)} (${esc(e.by)})` : e.e === 'express' ? `<b class="x">${nm(e.g)} EXPRESS!</b> +${busFmtStops(e.d)} stops` : e.e === 'finish' ? `<b class="f">🏁 ${nm(e.g)} reached the terminal: ${busPlace(e.pl)}!</b>` : e.e === 'skip' ? `${nm(e.g)} skipped a problem` : e.e === 'join' ? `${esc(e.by)} got on ${nm(e.g)}` : e.e === 'rush' ? '<b class="x">Rush hour!</b> Moves count double' : e.e === 'calm' ? 'Rush hour is over' : e.e === 'go' ? '<b>And they’re off!</b>' : e.e === 'pause' ? 'Paused' : e.e === 'play' ? 'Back on the road' : e.e === 'hide' ? 'Positions hidden for the final stretch' : e.e === 'show' ? 'Positions revealed!' : e.e === 'end' ? '<b>Race over!</b>' : '';
  const items = news.map(say).filter(Boolean); if (!items.length) return;
  P.tick = (items.reverse().concat(P.tick || [])).slice(0, 4);
  el.innerHTML = P.tick.map((t, i) => `<span class="${i ? '' : 'new'}">${t}</span>`).join('');
}
setInterval(() => { const P = GM.play; if (P && P.mode === 'bus'){ busStatus(); if (P.tv || Object.keys(P.fx).length) { busPaint(false); Object.keys(P.fx).forEach(k => { if (Date.now() - P.fx[k] > 7000) delete P.fx[k]; }); } } }, 1000);
async function busCtl(d, on){
  const P = GM.play; if (!P) return; const q = {op:'ctl', id:P.live.id, key:P.live.key, do:d}; if (on != null) q.on = on ? '1' : '0';
  try { const s = await busGet(P.url, q); if (s && s.ok){ busTake(s); if (d === 'go') busSound('go'); } else toast('The sheet didn’t answer. Try again.', 'error'); } catch { toast('Couldn’t reach your sheet. Check the internet.', 'error'); }
}
function busSaveResults(){
  const P = GM.play, s = P.s, g = P.g; if (!s || s.st !== 'end' || !s.gs[0] || !Array.isArray(s.gs[0].log)) return;
  P.saved = true; if (g.races.some(r => r.id === P.live.id)) return;
  g.races.unshift({id:P.live.id, at:new Date().toISOString(), title:g.name, stops:s.stops, run:s.run, qs:P.live.qs || g.bus.items.map(x => x.q), groups:s.gs.map(x => ({nm:x.nm, c:x.c, pos:x.pos, pl:x.pl, fin:x.fin, x:x.x, mem:x.mem.slice(0, 12), log:x.log.slice(0, 400)}))});
  g.races = g.races.slice(0, 20); delete g.live; gmSave(g); saveSoon();
}
// One row per question: how the groups did on it
function busQStats(race){
  const rows = {}; race.qs.forEach(id => { rows[id] = {id, first:0, later:0, skip:0, miss:0, hint:0}; });
  race.groups.forEach(x => (x.log || []).forEach(([k, q, j, r, m, h]) => { const o = rows[q] || (rows[q] = {id:q, first:0, later:0, skip:0, miss:0, hint:0}); if (r === 'f') o.first++; else if (r === 'r') o.later++; else if (r === 's') o.skip++; o.miss += +m || 0; o.hint += h ? 1 : 0; }));
  return Object.values(rows);
}
async function busResultsDialog(g, race){
  const st = busQStats(race), rank = busRank(race.groups);
  const tr = st.map(o => { const q = busQ(o.id), tot = o.first + o.later + o.skip; return `<tr><th scope="row">${esc(q ? q.title : 'Removed question')}</th><td>${o.first}</td><td>${o.later}</td><td>${o.skip}</td><td>${o.miss}</td><td>${tot ? Math.round(o.first / tot * 100) + '%' : '—'}</td></tr>`; }).join('');
  await modal({title:`${race.title}: results`, wide:true, body:`<p class="help mt-0">${esc(fmtDate(race.at))} · ${busClock(race.run || 0)} of racing · ${race.stops} stops. Counts are parts solved across all groups.</p>
    <ol class="bus-res-st">${rank.map(({g:x}, n) => `<li><span class="bl-dot" style="--bc:${esc(x.c)}"></span><b>${busPlace(n + 1)}: ${esc(x.nm)}</b> <span class="help">${x.fin ? 'reached the terminal' : busFmtStops(x.pos) + ' stops'}${x.x ? ` · ${x.x} Express` : ''}${x.mem.length ? ' · ' + esc(x.mem.join(', ')) : ''}</span></li>`).join('')}</ol>
    <div class="overflow-x-auto"><table class="tbl bus-res-t"><thead><tr><th>Question</th><th>First try</th><th>Later</th><th>Skipped</th><th>Misses</th><th>First-try rate</th></tr></thead><tbody>${tr}</tbody></table></div>
    <p class="help m-0">These results also show in Data → Races.</p>`, actions:[{label:'Close', kind:'primary', value:true}]});
}
Object.assign(ACT, {
  'bus-ctl':b => { const P = GM.play; if (!P) return; const d = b.dataset.do; if (d === 'rush') busCtl('rush', !P.s.rush); else if (d === 'hide') busCtl('hide', !P.s.hide); else busCtl(d); },
  'bus-end':async () => { if (await confirmBox('End the race?', 'The buses stop where they are and the podium shows the winners.', 'End race')) busCtl('end'); },
  'bus-join':() => { const P = GM.play; if (!P) return; P.join = !P.join; P.podOff = true; busPaint(true); },
  'bus-tv':() => { const P = GM.play; if (!P) return; P.tv = !P.tv; busPaint(true); },
  'bus-copy':async () => { const P = GM.play; if (P) toast(await copyText(P.link) ? 'Link copied. Post it in Google Classroom.' : 'Copy failed', 'success'); },
  'bus-res-now':() => { const P = GM.play; if (P && P.g.races[0]) busResultsDialog(P.g, P.g.races[0]); },
  'bus-pod-off':() => { const P = GM.play; if (!P) return; P.podOff = true; busPaint(true); },
});
function busKey(e){
  const k = e.key.toLowerCase(), P = GM.play; if (!P) return;
  if (k === 'f'){ e.preventDefault(); ACT['gp-full'](); }
  else if (k === 'j'){ e.preventDefault(); ACT['bus-join'](); }
  else if (k === 't'){ e.preventDefault(); ACT['bus-tv'](); }
  else if (k === 'r' && P.s.st !== 'lobby' && P.s.st !== 'end'){ e.preventDefault(); busCtl('rush', !P.s.rush); }
  else if (k === 'h' && P.s.st !== 'lobby' && P.s.st !== 'end'){ e.preventDefault(); busCtl('hide', !P.s.hide); }
  else if (k === ' ' && !(e.target.closest && e.target.closest('button'))){ e.preventDefault(); busCtl(P.s.st === 'lobby' ? 'go' : P.s.st === 'run' ? 'pause' : 'play'); }
}

/* ---------- Data → Races ---------- */
function renderDataRaces(){
  const side = $('#data-side'), main = $('#data-main'), races = gmList().filter(g => g.mode === 'bus').flatMap(g => (g.races || []).map(r => ({g, r}))).sort((a, b) => String(b.r.at).localeCompare(String(a.r.at)));
  side.innerHTML = `<p class="help m-0">Every bus race you ran, newest first, with how the groups did on each question.</p>`;
  if (!races.length){ main.innerHTML = emptyState('flag', 'Your races will show up here', 'Run a bus race from Games. When you end it, the standings and how every group did on each question are saved here.', '<button class="btn primary" data-act="ws" data-ws="games">Go to games</button>', ['#ffb020', '#d97706']); return; }
  main.innerHTML = `<div class="grid gap-4">${races.slice(0, 30).map(({g, r}) => { const st = busQStats(r), rank = busRank(r.groups);
    return `<section class="card"><div class="card-h"><span>${esc(r.title)} <span class="help">${esc(fmtDate(r.at))}</span></span><span class="help">${rank[0] ? esc(rank[0].g.nm) + ' won' : ''}</span></div><div class="card-b overflow-x-auto"><table class="tbl bus-res-t"><thead><tr><th>Question</th><th>First try</th><th>Later</th><th>Skipped</th><th>Misses</th></tr></thead><tbody>${st.map(o => { const q = busQ(o.id); return `<tr${o.skip || o.miss >= 3 ? ' class="bus-hot"' : ''}><th scope="row">${q ? `<button class="linkbtn" data-act="home-q" data-id="${esc(q.id)}">${esc(q.title)}</button>` : 'Removed question'}</th><td>${o.first}</td><td>${o.later}</td><td>${o.skip}</td><td>${o.miss}</td></tr>`; }).join('')}</tbody></table></div></section>`; }).join('')}</div>`;
}
const BUS_IC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="11" rx="2.5"/><path d="M3 10h18M8 5v5M13 5v5"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/></svg>';
const busMini = g => `<div class="bus-mini-art" aria-hidden="true"><span class="bus-mini-road"></span>${g.teams.slice(0, 3).map((t, i) => `<span class="bus-mini-b" style="--i:${i}">${busSVG(t.color, BUS_ROUTES[i])}</span>`).join('')}</div>`;
