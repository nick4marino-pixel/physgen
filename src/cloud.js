/* ---------- Teacher sign-in and sync ----------
   EZA Physics opens only after a teacher signs in with their own code. Students reach only the practice pages their teacher
   links them to (#practice= links never get here). Each teacher's work is kept in the hidden Sync tab of the site's
   ratings sheet (version 3 of its Apps Script), sealed with AES-GCM under a key made from their code on their own
   computer, so the sheet never sees a code or anyone's work. Signing in on the smartboard brings the same work there,
   and changes made on either computer reach the other within about a minute.
   Codes: only the person who pasted the sheet's script (it carries a setup key) can make the first code. After that,
   a signed-in teacher makes codes for colleagues by typing their own code again. A new teacher can also get their own
   code without anyone's help: they make their own sheet (csSelfSetup), and their sign-in link points EZA Physics at it. */
const CS_HOME = 'https://script.google.com/macros/s/AKfycbxW62UOQzBv6hPx_o9hvR1rBCt53EWGktLfPdtDZIrYxk0Ew8O_jm6c3mvr2QuXGFe8IQ/exec';
const CS_SES = 'physgen.session', CS_ST = 'physgen.cloud', CS_SETUP = 'physgen.setup';
const CS_IDLE = 2 * 3600e3; // "don't keep me signed in": signed out after this long without use
const CS_PREVIEW = /(^|\.)(claude\.ai|claude\.site|claudeusercontent\.com)$/.test(location.hostname);
const CS = {on:false, key:null, kid:'', url:'', busy:false, again:false, err:'', at:'', last:0, fail:0, t:0, rt:0, grace:false, run:null, started:false, tries:0, waitUntil:0, touchAt:0, act:Date.now()};
const CS_WORDS = 'acorn adobe album alpha amber anchor angle apple apron arrow aspen atlas atom attic autumn award bacon badge bagel baker bamboo banjo barn basil basin beach beacon bean beaver bell bench berry birch bison blade blaze bloom board boat bolt bonus book boot bottle branch bread brick bridge brook broom brush bubble bucket bugle bunny butter button cabin cable cactus camel camera candle canoe canyon carbon cargo carpet carrot castle cedar cello chalk cherry chess chimney cider circle clam clay cliff clock cloud clover coach coast cobalt cocoa comet compass copper coral cotton cougar coyote crane crater crayon creek cricket crown crystal cupcake curve cycle daisy dawn delta desert diamond dock dolphin donut dragon drum duck dune eagle earth echo eclipse elbow ember emerald engine falcon farm feather fern ferry fiddle field finch flag flame flute foam forest fossil frame frost fudge galaxy garden garlic gecko geyser giant ginger glacier glass globe glove goat gold goose grape gravel gravity guitar gull hammer harbor harp hawk hazel helium heron hill hive honey horizon horse hotel husky igloo iris iron island ivory jacket jade jaguar jelly jewel juice jungle kayak kettle kite kiwi koala ladder lagoon lake lamp lantern laser lava lemon lens lever lily lime lion lizard llama lobster locket lotus lunar magnet mango maple marble market meadow melon meteor metro mint mirror mitten moon moose moss motor muffin museum nectar needle nest newton nickel noodle north nova oasis ocean olive onion opal orange orbit orchid otter oyster paddle panda panther paper parade parrot pasta peach peanut pear pebble pecan pelican penny pepper photon piano pickle pigeon pillow pilot pine pixel planet plasma plum polar pond pony poppy potato prairie prism pulley puma pumpkin puzzle quail quartz rabbit raccoon radar radio raven reef ribbon ridge river robin robot rocket rodeo rose ruby saddle sage salmon sand satin saturn scarf scout seal shadow shark shell ship shore silver sketch sled sloth snow solar spark sphere spider spruce squash squid star steam stone storm stream sugar summit swan syrup table taco tango teapot temple tiger timber toast tomato topaz torch tower tractor trail train trout tulip tuna tundra turtle tuxedo umbrella unicorn valley vapor velvet violet violin volcano voyage waffle walnut walrus wave whale wheat willow window winter wolf yacht yarn yeti yogurt zebra zinc almond alpine antler apricot aurora bayou beetle biscuit blossom bobcat breeze buckle cabbage cashew celery cheetah chestnut cinder clarinet cobra cookie cosmos crab dahlia denim domino fable fennel firefly flamingo garnet glider gopher granite hamster harvest hedge hornet iceberg inlet jasmine jigsaw kernel lilac linen magpie marlin marsh mesa mocha monsoon mosaic nebula nugget orchard osprey oxygen pastel pewter plateau pretzel quiver radish rapids redwood sardine sparrow spinach sprout sundae thunder toucan vortex wombat magnolia acrobat avocado balloon banana basket blanket blender bonnet bracelet bronze canvas caramel cartoon cashmere cereal charcoal cradle dingo dumpling easel eggplant falafel ferret fountain gazelle gondola gumdrop hammock hedgehog hickory iguana impala juniper kangaroo kazoo lamb lemur lettuce macaw mammoth manatee mandolin marigold meerkat minnow moth mustard nutshell oboe octopus omelet orca ostrich pancake papaya parsley peacock penguin petal pinecone pinwheel platypus prawn quokka rainbow raisin reindeer riddle rooster rosemary sailboat sandal scallop seahorse shamrock shrimp skylark snail sombrero songbird spatula starfish stingray swallow tadpole thimble toboggan tortoise trumpet tugboat turnip ukulele vanilla vulture weasel whistle wildcat wizard zucchini'.split(' ');
const CS_ICON = '<svg class="ic" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 18.5h10.5a4 4 0 00.6-7.95A6 6 0 006.4 9.1 4.7 4.7 0 007 18.5z"/>';
const csIcon = kind => CS_ICON + (kind === 'ok' ? '<path d="M9.3 13.4l2 2 3.6-3.8"/>' : kind === 'off' ? '<path d="M12 10.5v3.2M12 16.3v.1"/>' : kind === 'busy' ? '<path d="M9.5 14.5h5M12 12v5"/>' : '<path d="M10 13.5h4"/>') + '</svg>';

/* ---------- small helpers ---------- */
const csLS = {get(k){ try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, set(k, v){ try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }};
function csSession(){ const s = csLS.get(CS_SES); return s && /^[a-f0-9]{64}$/.test(s.kid || '') && HEAT_URL_RE.test(s.url || '') ? s : null; }
function csState(){ const s = csLS.get(CS_ST); return isObj(s) ? s : {}; }
const csSaveState = st => csLS.set(CS_ST, st);
const csHex = u8 => [...u8].map(b => b.toString(16).padStart(2, '0')).join('');
const csSleep = ms => new Promise(r => setTimeout(r, ms));
const csNorm = c => String(c || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const csRev = () => Date.now().toString(36) + '-' + csHex(crypto.getRandomValues(new Uint8Array(4)));
const csTime = iso => { const d = new Date(iso); return isNaN(d) ? '' : (d.toDateString() === new Date().toDateString() ? '' : d.toLocaleDateString(undefined, {month:'short', day:'numeric'}) + ', ') + d.toLocaleTimeString(undefined, {hour:'numeric', minute:'2-digit'}); };
function csDebug(){ return CS; }
// The setup key in the sheet's script. It only matters for making the very first code, so it stays on this computer.
function csSetupKey(){
  try { let k = localStorage.getItem(CS_SETUP) || ''; if (!/^[a-f0-9]{32}$/.test(k)){ k = csHex(crypto.getRandomValues(new Uint8Array(16))); localStorage.setItem(CS_SETUP, k); } return k; }
  catch { return ''; }
}
function csNewCode(){ const r = crypto.getRandomValues(new Uint32Array(4)); return [0, 1, 2].map(i => CS_WORDS[r[i] % CS_WORDS.length]).join('-') + '-' + (10 + r[3] % 90); }
// The sheet everyone signs in through: the site's own, or (on a copy of PhysGen without one) this computer's ratings sheet
function csSheetURL(){
  const own = csLS.get('physgen.sheet'); if (typeof own === 'string' && HEAT_URL_RE.test(own)) return own;
  if (HEAT_URL_RE.test(CS_HOME)) return CS_HOME;
  try { const m = S.meta && S.meta.heat ? S.meta : JSON.parse(DB.mem[LS.meta] || '{}'); const u = String(((m || {}).heat || {}).url || '').trim(); return HEAT_URL_RE.test(u) ? u : ''; } catch { return ''; }
}
// A teacher who made their own sign-in signs in through their own sheet. Their sign-in link carries the sheet's address
// (never the code), so on a new computer it points EZA Physics at their sheet before they type the code.
const CS_SCRIPT = 'https://script.google.com/';
function csOwnSheet(){ const own = csLS.get('physgen.sheet'); return typeof own === 'string' && HEAT_URL_RE.test(own) && own !== CS_HOME ? own : ''; }
const csSignInLink = url => HEAT_URL_RE.test(url || '') ? SHARE_SITE + '#signin=' + url.slice(CS_SCRIPT.length).replace(/\/exec$/, '') : '';
function csLinkSheet(){
  const m = /^#signin=([\w./-]{10,200})$/.exec(location.hash || ''); if (!m) return;
  try { history.replaceState(null, '', location.href.split('#')[0]); } catch {}
  // Anyone can make a sign-in link, so it only takes effect once the teacher says it's theirs (csGateFoot asks).
  // Otherwise a link a student made could send a teacher's sign-in to the student's own sheet.
  const u = CS_SCRIPT + m[1] + '/exec'; if (HEAT_URL_RE.test(u) && !csSession() && u !== csOwnSheet()) CS.pend = u;
}
const csCanCrypto = () => !!(window.crypto && crypto.subtle && window.TextEncoder);

/* ---------- codes, keys and sealing ---------- */
// One slow derivation gives three things: the code's id in the sheet, the key that seals the work, and a check for adding colleagues
async function csDerive(code){
  const enc = new TextEncoder(), base = await crypto.subtle.importKey('raw', enc.encode(csNorm(code)), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2', salt:enc.encode('physgen-sign-in-v1'), iterations:150000, hash:'SHA-256'}, base, 768));
  const key = await crypto.subtle.importKey('raw', bits.slice(32, 64), {name:'AES-GCM'}, false, ['encrypt', 'decrypt']);
  const auth = csHex(bits.slice(64, 96));
  return {kid:csHex(bits.slice(0, 32)), key, auth, check:csHex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(auth))))};
}
const csB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const csUnb64 = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
async function csZip(u8, pack){ return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new (pack ? CompressionStream : DecompressionStream)('gzip'))).arrayBuffer()); }
async function csSeal(obj, key, kid){
  let bytes = new TextEncoder().encode(JSON.stringify(obj)), tag = 'p1';
  if (typeof CompressionStream === 'function'){ try { bytes = await csZip(bytes, true); tag = 'g1'; } catch {} }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:new TextEncoder().encode(tag + '|' + kid)}, key, bytes));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
  return tag + '.' + csB64(out);
}
async function csOpen(str, key, kid){
  const s = String(str || ''), tag = s.slice(0, 2);
  if (s[2] !== '.' || (tag !== 'g1' && tag !== 'p1')) throw new Error('unreadable');
  const all = csUnb64(s.slice(3));
  let bytes = new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM', iv:all.subarray(0, 12), additionalData:new TextEncoder().encode(tag + '|' + kid)}, key, all.subarray(12)));
  if (tag === 'g1') bytes = await csZip(bytes, false);
  return JSON.parse(new TextDecoder().decode(bytes));
}
// The key stays in this browser as a key that can be used but not read back, so the code itself is never stored here
async function csKeepKey(key, norm){
  try { await idb('readwrite', st => st.put(key, 'cloudKey')); const k = await idb('readonly', st => st.get('cloudKey')); if (k && k.type === 'secret') return ''; } catch {}
  return norm; // no browser database: keep the code itself so the key can be made again
}
async function csLoadKey(ses){
  try { const k = await idb('readonly', st => st.get('cloudKey')); if (k && k.type === 'secret') return k; } catch {}
  if (ses && ses.ck) try { const K = await csDerive(ses.ck); if (K.kid === ses.kid) return K.key; } catch {}
  return null;
}

/* ---------- talking to the sheet ---------- */
async function csGet(url, q){ const j = await heatFetch(url, q); if (!j || j.app !== 'physgen-ratings') throw new Error('bad'); return j; }
async function csPost(url, body){
  try { const r = await fetch(url, {method:'POST', body:JSON.stringify(body), headers:{'Content-Type':'text/plain;charset=utf-8'}, redirect:'follow', cache:'no-store'}); const j = await r.json(); if (j && typeof j.ok === 'boolean') return j; return {ok:false, why:'bad'}; }
  catch { return null; } // sent, but its answer couldn't be read here
}
// Save one code's work. When the sheet's answer can't be read, look at what the sheet has now.
async function csWrite(url, body){
  const j = await csPost(url, body); if (j) return j;
  for (let i = 0; i < 6; i++){
    let m; try { m = await csGet(url, {a:'s', k:body.k, m:'1'}); } catch { return {ok:false, why:'net'}; }
    if (m.has && m.rev === body.rev) return {ok:true, rev:body.rev};
    if (m.has && m.rev !== (body.base || '')) return {ok:false, why:'conflict', rev:m.rev};
    if (!m.has && body.base) return {ok:false, why:'gone'};
    if (i === 0) try { await fetch(url, {method:'POST', mode:'no-cors', body:JSON.stringify(body), headers:{'Content-Type':'text/plain;charset=utf-8'}}); } catch { return {ok:false, why:'net'}; }
    await csSleep(1200 + i * 800);
  }
  return {ok:false, why:'net'};
}
async function csDrop(url, body){
  const j = await csPost(url, body); if (j) return j;
  try { await fetch(url, {method:'POST', mode:'no-cors', body:JSON.stringify(body), headers:{'Content-Type':'text/plain;charset=utf-8'}}); } catch { return {ok:false, why:'net'}; }
  for (let i = 0; i < 4; i++){ await csSleep(1200 + i * 800); try { const m = await csGet(url, {a:'s', k:body.k, m:'1'}); if (!m.has) return {ok:true}; } catch {} }
  return {ok:false, why:'net'};
}

/* ---------- the work that syncs ---------- */
// Settings that belong to the teacher, not to one computer. Drive and this computer's own choices stay here.
const CS_META = ['practiceSets', 'assignments', 'periods', 'siteUrl', 'unit', 'board', 'relayGroups', 'newDoc', 'mgNo', 'pvSaveTo', 'team', 'tbSeen', 'tbImg', 'dgSeeded', 'steels', 'gAsis', 'toured', 'startChosen', 'courses', 'courseUnits', 'perCourse', 'courseRef', 'courseNames', 'unitBy', 'homeCourse', 'drafts', 'draftId', 'teamSpace', 'topicSets', 'studentSite', 'concepts', 'symStyle', 'planner', 'seating'];
const CS_HEAT = ['url', 'use', 'min', 'v', 'fixed', 'rk', 'rkAt'];
const CS_UNION = ['tbSeen', 'tbImg'], CS_MAX = ['dgSeeded', 'steels', 'gAsis'];
function csPickMeta(m){
  const o = {}; m = isObj(m) ? m : {};
  CS_META.forEach(k => { if (m[k] !== undefined) o[k] = m[k]; });
  if (isObj(m.heat)){ const h = {}; CS_HEAT.forEach(k => { if (m.heat[k] !== undefined) h[k] = m.heat[k]; }); o.heat = h; }
  return o;
}
function csPutMeta(meta, mm){
  if (!isObj(mm)) return;
  CS_META.forEach(k => { if (mm[k] !== undefined) meta[k] = clone(mm[k]); else delete meta[k]; });
  if (meta === S.meta) coursesApply(S.meta);
  if (isObj(mm.heat)){ const h = meta.heat = isObj(meta.heat) ? meta.heat : {use:true, min:5, counts:{}}; CS_HEAT.forEach(k => { if (mm.heat[k] !== undefined) h[k] = clone(mm.heat[k]); else delete h[k]; }); }
}
function csLocalData(){
  return {bank:S.bank, config:S.config, presets:S.presets, library:S.history, grades:S.grades, rosters:S.rosters, headers:S.headers, house:S.house, adj:S.adj, curves:S.curves, diagrams:S.diagrams, games:S.games, me:{tid:S.meta.tid || '', name:S.meta.me || ''}, meta:csPickMeta(S.meta)};
}
// What this browser has saved, read before PhysGen starts (null when PhysGen never ran here)
function csStoredData(){
  if (DB.mem[LS.bank] == null) return null;
  const m = load(LS.meta, {}) || {};
  return {bank:load(LS.bank, []), config:load(LS.config, {}), presets:load(LS.presets, null), library:load(LS.history, []), grades:load(LS.grades, {}), rosters:load(LS.rosters, []), headers:load(LS.headers, []), house:load(LS.house, null), adj:load(LS.adj, {}), curves:load(LS.curves, {}), diagrams:load(LS.diagrams, []), games:load(LS.games, []), me:{tid:m.tid || '', name:m.me || ''}, meta:csPickMeta(m)};
}
async function csStore(D){
  const meta = load(LS.meta, {}) || {}, put = (k, v) => { if (v !== undefined) store(k, v); };
  put(LS.bank, D.bank); put(LS.config, D.config); put(LS.presets, D.presets); put(LS.history, D.library); put(LS.grades, D.grades); put(LS.rosters, D.rosters);
  put(LS.headers, D.headers); put(LS.house, D.house); put(LS.adj, D.adj); put(LS.curves, D.curves); put(LS.diagrams, D.diagrams); put(LS.games, D.games);
  if (isObj(D.me)){ if (D.me.tid) meta.tid = String(D.me.tid); if (D.me.name) meta.me = String(D.me.name); }
  csPutMeta(meta, D.meta); store(LS.meta, meta);
  if (DB.flushT){ clearTimeout(DB.flushT); DB.flushT = 0; }
  return flushStore();
}
/* Each part of the work, as small units with a fingerprint each: every question, saved test, game, class and diagram on its
   own, every test's grades on their own, and the rest as a whole. Comparing them with the copy both computers last agreed
   on shows what each side changed, so two computers' changes combine instead of one replacing the other. */
const CS_ARR = ['bank', 'presets', 'library', 'rosters', 'headers', 'diagrams', 'games'], CS_OBJ = ['grades', 'adj', 'curves', 'meta'], CS_ONE = ['config', 'house', 'me'];
const CS_SECS = CS_ARR.concat(CS_OBJ, CS_ONE);
function csHash(str){
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++){ const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
const csJ = v => JSON.stringify(v === undefined ? null : v);
const csIdOf = x => isObj(x) && (typeof x.id === 'string' || typeof x.id === 'number') && String(x.id) !== '' ? String(x.id) : null;
function csKeyed(a){ if (!Array.isArray(a)) return false; const seen = new Set(); for (const x of a){ const id = csIdOf(x); if (id == null || seen.has(id)) return false; seen.add(id); } return true; }
function csUnits(D){
  const U = {}; if (!D) return U;
  CS_SECS.forEach(s => { const v = D[s], u = U[s] = {};
    if (CS_ARR.includes(s) && csKeyed(v)){ u['#'] = csHash(v.map(csIdOf).join('\u0001')); v.forEach(x => { u['i:' + csIdOf(x)] = csHash(csJ(x)); }); }
    else if (CS_OBJ.includes(s) && isObj(v)) Object.keys(v).forEach(k => { u['k:' + k] = csHash(csJ(v[k])); });
    else u['*'] = csHash(csJ(v)); });
  if (isObj(D.meta)) CS_DEEP.forEach(k => { if (isObj(D.meta[k])) csDeepUnits(D.meta[k], [k], U.meta); });
  return U;
}
/* Lesson plans are one setting in S.meta, but two computers often change different days of them (a teacher on one, a
   helper tab on another). So they get a fingerprint for every part down to one day (META_LEAF in ui.js), and a sync
   combines them day by day: only a day changed on both sides counts as changed on both. */
const CS_DEEP = ['planner'];
const csPath = p => 'p:' + p.join('\u0001');
function csDeepUnits(v, path, u){
  u[csPath(path)] = csHash(csJ(v));
  if (isObj(v) && !META_LEAF(path)) Object.keys(v).forEach(k => csDeepUnits(v[k], path.concat(k), u));
}
function csDeep(l, r, b, path, out, preferR){
  const hb = b[csPath(path)] !== undefined ? b[csPath(path)] : path.length === 1 ? b['k:' + path[0]] : undefined;
  if (l === undefined && r === undefined) return undefined;
  const hl = l === undefined ? undefined : csHash(csJ(l)), hr = r === undefined ? undefined : csHash(csJ(r));
  if (l === undefined) return hb === undefined || hr !== hb ? r : undefined;   // added there, or changed there after this side removed it
  if (r === undefined) return hb === undefined || hl !== hb ? l : undefined;
  if (hl === hr || hr === hb) return l;
  if (hl === hb) return r;
  if (isObj(l) && isObj(r) && !META_LEAF(path)){
    const o = {};
    new Set([...Object.keys(l), ...Object.keys(r)]).forEach(k => { const v = csDeep(l[k], r[k], b, path.concat(k), out, preferR); if (v !== undefined) o[k] = v; });
    return o;
  }
  out.conflicts.push(['meta', path.join(' › ')]); return preferR ? r : l;
}
function csUEq(A, B){
  return CS_SECS.every(s => { const x = (A && A[s]) || {}, y = (B && B[s]) || {}, kx = Object.keys(x); return kx.length === Object.keys(y).length && kx.every(k => x[k] === y[k]); });
}
// Three-way merge of local L and remote R against the base fingerprints B. A part both sides changed goes to preferR's side.
function csMerge(L, R, B, preferR){
  const M = {}, out = {conflicts:[], localOnly:[]};
  const pick = (l, r, hl, hr, hb, at) => {
    if (l === undefined && r === undefined) return undefined;
    if (l === undefined) return hb === undefined || hr !== hb ? r : undefined; // added there, or changed there after this side removed it
    if (r === undefined){ if (hb === undefined) out.localOnly.push(at); return hb === undefined || hl !== hb ? l : undefined; }
    if (hl === hr || hr === hb) return l;
    if (hl === hb) return r;
    out.conflicts.push(at); return preferR ? r : l;
  };
  CS_SECS.forEach(s => {
    const lv = L ? L[s] : undefined, rv = R ? R[s] : undefined, b = (B && B[s]) || {};
    if (CS_ARR.includes(s) && csKeyed(lv) && csKeyed(rv)){
      const lm = new Map(lv.map(x => [csIdOf(x), x])), rm = new Map(rv.map(x => [csIdOf(x), x])), keep = new Map();
      new Set([...lm.keys(), ...rm.keys()]).forEach(id => { const l = lm.get(id), r = rm.get(id);
        const v = pick(l, r, l === undefined ? undefined : csHash(csJ(l)), r === undefined ? undefined : csHash(csJ(r)), b['i:' + id], [s, id]);
        if (v !== undefined) keep.set(id, v); });
      // order: the side that reordered or added leads; items only the other side has go in after their neighbor there
      const lo = lv.map(csIdOf), ro = rv.map(csIdOf), lead = b['#'] === undefined ? !preferR : csHash(lo.join('\u0001')) !== b['#'];
      const first = (lead ? lo : ro).filter(id => keep.has(id)), other = lead ? ro : lo, have = new Set(first);
      other.forEach((id, i) => { if (!keep.has(id) || have.has(id)) return; let at = -1; for (let j = i - 1; j >= 0 && at < 0; j--) at = first.indexOf(other[j]); first.splice(at + 1, 0, id); have.add(id); });
      M[s] = first.map(id => keep.get(id));
    } else if (CS_OBJ.includes(s) && isObj(lv) && isObj(rv)){
      const o = {};
      new Set([...Object.keys(lv), ...Object.keys(rv)]).forEach(k => { const l = lv[k], r = rv[k];
        if (s === 'meta' && CS_UNION.includes(k) && (Array.isArray(l) || Array.isArray(r))){ o[k] = [...new Set([...(Array.isArray(l) ? l : []), ...(Array.isArray(r) ? r : [])])]; return; }
        if (s === 'meta' && CS_MAX.includes(k) && (l !== undefined || r !== undefined)){ o[k] = Math.max(+l || 0, +r || 0); return; }
        let v = s === 'meta' && CS_DEEP.includes(k) && isObj(l) && isObj(r) ? csDeep(l, r, b, [k], out, preferR)
          : pick(l, r, l === undefined ? undefined : csHash(csJ(l)), r === undefined ? undefined : csHash(csJ(r)), b['k:' + k], [s, k]);
        if (s === 'meta' && k === 'heat' && isObj(v)) v = csHeatKey(v, l, r);
        if (v !== undefined) o[k] = v; });
      M[s] = o;
    } else {
      if (lv === undefined && rv === undefined) return;
      const hl = csHash(csJ(lv)), hr = csHash(csJ(rv)), hb = b['*'];
      if (hl === hr || hr === hb) M[s] = lv; else if (hl === hb || lv === undefined) M[s] = rv; else { out.conflicts.push([s, '*']); M[s] = preferR ? rv : lv; }
    }
  });
  return Object.assign(out, {M});
}
// The sheet's teacher key rides in the heat settings, but must survive a merge that keeps the other side's settings:
// a computer that hasn't got the key yet must not drop it. Of two keys, the one made or proven last wins.
function csHeatKey(v, l, r){
  const ok = h => isObj(h) && /^[a-f0-9]{32}$/.test(h.rk || ''), at = h => String(h.rkAt || '');
  const best = [v, l, r].filter(ok).reduce((a, h) => !a || at(h) > at(a) ? h : a, null);
  if (!best || (best.rk === v.rk && at(best) === at(v))) return v;
  const o = Object.assign({}, v, {rk:best.rk}); if (best.rkAt) o.rkAt = best.rkAt; else delete o.rkAt; return o;
}
// Put merged work into the running app
function csApply(M, L){
  const map = {bank:'bank', config:'config', presets:'presets', library:'history', grades:'grades', rosters:'rosters', headers:'headers', house:'house', adj:'adj', curves:'curves', diagrams:'diagrams', games:'games'}, got = [];
  Object.keys(map).forEach(s => { if (M[s] === undefined || csJ(M[s]) === csJ(L[s])) return; BIG_SET[map[s]](clone(M[s])); got.push(map[s]); });
  if (isObj(M.me)){ if (M.me.tid) S.meta.tid = String(M.me.tid); if (M.me.name) S.meta.me = String(M.me.name); }
  const hadUrl = heatURL(); csPutMeta(S.meta, M.meta); heatApply();
  if (got.includes('bank') && typeof libRefresh === 'function') libRefresh(true);   // copies another computer still had from an earlier EZA Physics get the worked solutions too
  if (got.includes('bank') || got.includes('config')){ UNDO.stack = []; UNDO.redo = []; UNDO.last = undoSnap(); UNDO.lastKey = ''; }
  if (BIG.last && got.some(k => BIG.last.changed.includes(k))){ BIG.last = null; if (BIG.el){ BIG.el.remove(); BIG.el = null; } }
  if (!S.bank.some(q => q.id === S.ui.selId)) S.ui.selId = S.bank[0] && S.bank[0].id;
  if (S.ui.libId && !S.history.some(h => h.id === S.ui.libId)) S.ui.libId = null;
  S.dirty = true; S.statsDirty = true; TABS.redraw = 1;
  saveNow(); tabsRedraw();
  if (heatURL() && (heatURL() !== hadUrl || (heatCfg().err === HEAT_NOKEY_ERR && heatReadKey()))) setTimeout(() => { if (typeof PROG !== 'undefined') PROG.err = ''; heatSync(true); }, 500); // the teacher key just came over
  return got;
}
// What this computer has, in a cheap fingerprint, to tell whether anything changed since the last sync
function csLocalSig(){
  return csHash(BIG_KEYS.map(k => csHash(DB.mem[LS[k]] || '')).join('|') + '|' + csJ(csPickMeta(S.meta)) + csJ({tid:S.meta.tid || '', name:S.meta.me || ''}));
}

/* ---------- syncing while PhysGen is open ---------- */
const csTyping = () => { const a = document.activeElement; return !!a && a !== document.body && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); };
const csUiBusy = () => !!($('#modal-root').innerHTML || (typeof GM !== 'undefined' && GM && GM.play) || (typeof BD !== 'undefined' && BD.open) || document.body.classList.contains('resizing') || csTyping());
/* Called after every save. Saves close together go up as one: the work is sent once saving has paused for CS_QUIET, and
   at most CS_MAXWAIT after the first unsent save even if the teacher keeps typing. During a game, every 15 seconds. */
const CS_QUIET = 1200, CS_MAXWAIT = 6000;
function csSoon(){
  if (!CS.on || window.__pgOut) return;
  const now = Date.now(), game = typeof GM !== 'undefined' && GM && GM.play;
  if (!CS.dueAt) CS.dueAt = now + CS_MAXWAIT;
  clearTimeout(CS.t); CS.t = setTimeout(csCheck, game ? 15000 : Math.max(0, Math.min(CS_QUIET, CS.dueAt - now)));
}
function csCheck(){
  CS.dueAt = 0;
  if (!CS.on || window.__pgOut) return;
  if (CS.busy){ CS.again = true; return; }
  const st = csState(), sig = csLocalSig();
  if (sig === st.sig) return;
  st.localAt = new Date().toISOString(); csSaveState(st);
  csSync(false, true);
}
async function csLocked(fn){
  if (navigator.locks && navigator.locks.request) return navigator.locks.request('physgen-cloud', fn);
  return fn();
}
// push: this computer just saved something, so send it straight away; the sheet turns it down if another computer saved first
async function csSync(manual, push){
  if (!CS.on || !CS.key || window.__pgOut) return false;
  if (CS.busy){ CS.again = true; return false; }
  CS.busy = true; clearTimeout(CS.rt); csPaint();
  let ok = false;
  try { ok = await csLocked(() => csSyncOnce(manual, push)); }
  catch (e){ ok = csErr('net'); }
  CS.busy = false; csPaint();
  if (CS.again){ CS.again = false; csSoon(); }
  return ok;
}
/* One sync: bring in what other computers saved, then send this computer's changes.
   How it talks to the sheet, fewest round trips first (each one takes the sheet a second or two):
   - push (this computer just saved): send at once, with the version this computer last had. The sheet takes it only if no
     other computer saved since (syncPut_ checks under its lock), so nothing is ever written over. If one did, the sheet says so,
     and the next round gets that computer's work, combines the two and sends again.
   - on opening: the work was already asked for before EZA Physics drew its first screen (csPre), all of it at once.
   - otherwise ask only when and where the work was last saved, and get all of it only if that changed. */
async function csSyncOnce(manual, push){
  let how = push ? 'push' : '';
  for (let round = 0; round < 3; round++){
    const st = csState(); let m = null, L = csLocalData();
    const sendFirst = how === 'push' && round === 0 && !!st.rev && csLocalSig() !== st.sig;
    if (!sendFirst){
      const pre = csTakePre(); if (pre) m = await pre;
      if (!m) try { m = await csGet(CS.url, how === 'full' ? {a:'s', k:CS.kid} : {a:'s', k:CS.kid, m:'1'}); } catch { return csErr('net'); }
      if ((+m.v || 0) < 3) return csErr('old');
      if (!m.ok) return csErr('net');
      if (!m.has) return csGone();
      CS.last = Date.now();
      if (m.rev !== st.rev){
        // another computer saved since this one last synced: bring its changes in
        let RD = null, saved = m.saved || '';
        if (m.parts > 0){
          const got = CS.got && CS.got.rev === m.rev ? CS.got : null;   // already brought in and opened, waiting for a dialog to close
          if (got){ RD = got.RD; saved = got.saved || saved; }
          else {
            let j = typeof m.d === 'string' ? m : null;
            if (!j) try { j = await csGet(CS.url, {a:'s', k:CS.kid}); } catch { return csErr('net'); }
            if (!j.has) return csGone();
            if (j.partial || j.rev !== m.rev){ how = 'full'; continue; }
            let R; try { R = await csOpen(j.d, CS.key, CS.kid); } catch { return csErr('open'); }
            RD = R && R.data; saved = (R && R.saved) || saved;
            if (RD) CS.got = {rev:m.rev, RD, saved};
          }
        }
        if (RD){
          // unsynced changes here that haven't been timed yet count as made now
          if (csLocalSig() !== st.sig && !(String(st.localAt || '') > String(st.at || ''))){ st.localAt = new Date().toISOString(); csSaveState(st); }
          const preferR = String(saved) > String(st.localAt || ''), mg = csMerge(L, RD, st.base || {}, preferR), differs = !csUEq(csUnits(mg.M), csUnits(L));
          if (differs && !manual && csUiBusy()){ csRetry(CS.got ? 3000 : 12000); return false; } // wait until no dialog, game or typing is in the way (the work is kept, so trying again is quick)
          // both computers changed the same thing: keep the other version as a restore point
          if (mg.conflicts.length) await csSnap(preferR ? 'This computer’s version, before syncing' : 'Your other computer’s version, before syncing', preferR ? L : RD);
          if (differs){
            const got = csApply(mg.M, L);
            L = csLocalData();
            if (got.length || mg.conflicts.length) toast(mg.conflicts.length ? `Brought in your changes from your other computer. ${mg.conflicts.length === 1 ? 'One thing was' : mg.conflicts.length + ' things were'} changed on both, so EZA Physics kept the newer one and saved a restore point first.` : 'Brought in your latest changes from your other computer', 'success');
          }
          st.base = csUnits(RD);
        } else st.base = {};
        st.rev = m.rev; csSaveState(st); CS.got = null;
      }
    }
    // then send this computer's changes, if there are any
    if (csLocalSig() === st.sig){ st.at = new Date().toISOString(); csSaveState(st); return csOk(st.at); }
    const U = csUnits(L);
    if (csUEq(U, st.base || {})){ st.sig = csLocalSig(); st.at = new Date().toISOString(); csSaveState(st); return csOk(st.at); }
    const rev = csRev(), saved = new Date().toISOString(), dev = S.meta.device || '';
    let d; try { d = await csSeal({v:1, saved, dev, data:L}, CS.key, CS.kid); } catch { return csErr('seal'); }
    const w = await csWrite(CS.url, {app:'physgen', a:'sync', k:CS.kid, rev, base:st.rev || '', dev, d});
    if (w.ok){ st.rev = rev; st.base = U; st.sig = csLocalSig(); st.at = saved; csSaveState(st); CS.last = Date.now(); return csOk(saved); }
    if (w.why === 'conflict'){ how = 'full'; continue; } // another computer saved first: get its work, combine, send again
    if (w.why === 'gone') return csGone();
    return csErr(w.why === 'full' ? 'full' : w.why === 'bad' ? 'big' : 'net');
  }
  return csErr('busy');
}
// A restore point holding one side of a sync, so a change replaced by the other computer's can be brought back
async function csSnap(label, D){
  if (DB.mode !== 'idb' || !D) return false;
  const now = new Date(), key = `${localDay()} ${now.toTimeString().slice(0, 8)}.${now.getMilliseconds()}s`;
  const data = {app:'PhysGen', kind:'physgen-backup', version:5, created:now.toISOString(), savedAt:now.toISOString(), bank:D.bank, config:D.config, presets:D.presets, library:D.library, grades:D.grades, rosters:D.rosters, headers:D.headers, house:D.house, adj:D.adj, curves:D.curves, diagrams:D.diagrams, games:D.games, me:D.me};
  const m = isObj(D.meta) ? D.meta : {}; ['topicSets', 'concepts', 'studentSite', 'planner', 'seating'].forEach(k => { if (isObj(m[k])) data[k] = m[k]; });
  const rec = {created:now.toISOString(), label, questions:(D.bank || []).length, tests:(D.library || []).length, graded:0, size:JSON.stringify(data).length, data:clone(data)};
  try { await idbWrite('snaps', st => st.put(rec, key)); return true; } catch { return false; }
}
function csOk(at){
  const first = !CS.at || CS.err; CS.err = ''; CS.fail = 0; CS.at = at || new Date().toISOString(); csPaint();
  if (first && S.ui.ws === 'home' && !$('#modal-root').innerHTML && !csTyping()) renderHome();
  return true;
}
function csErr(code){
  const was = CS.err; CS.err = code; CS.fail++; csPaint();
  if (!was && S.ui.ws === 'home' && !$('#modal-root').innerHTML && !csTyping()) renderHome();
  if (code !== 'old' && code !== 'open') csRetry([15, 30, 60, 120, 300][Math.min(CS.fail, 5) - 1] * 1000);
  return false;
}
function csRetry(ms){ clearTimeout(CS.rt); CS.rt = setTimeout(() => csSync(false), ms); }
const CS_ERRS = {net:'EZA Physics couldn’t reach your sheet. Your work is saved on this computer and syncs when the connection is back.', old:'Your sheet needs a one-time update before it can sync. Choose “Update the sheet” here.', open:'Your synced work couldn’t be opened with this code.', full:'The Sync tab in your sheet is full.', big:'Your work is too large to sync.', busy:'Your other computer kept saving at the same moment. EZA Physics will try again.', seal:'This browser couldn’t lock your work to sync it.'};
// The code no longer works on the site (a colleague's code that was removed, or the Sync tab was cleared)
function csGone(){
  CS.on = false; clearTimeout(CS.t); clearTimeout(CS.rt); csLS.set(CS_SES, null); csLS.set(CS_ST, null); csPaint();
  csShowGate('This sign-in code doesn’t work on this site anymore. Your work is still on this computer: sign in with a new code from the teacher who set up EZA Physics, and it joins that sign-in.');
  return false;
}

/* ---------- starting up ---------- */
// Signed in: say so before PhysGen draws its first screen
// It also asks the sheet for the work right away, so the answer is on its way while EZA Physics starts (noFetch: just signed in, so it's here already)
function csPre(ses, noFetch){
  if (!(ses && !CS_PREVIEW && csCanCrypto())) return;
  CS.kid = ses.kid; CS.url = ses.url; CS.on = true;
  if (!noFetch && !CS.pre) CS.pre = {at:Date.now(), p:csGet(ses.url, {a:'s', k:ses.kid}).catch(() => null)};
}
// The early answer, used once and only while fresh
function csTakePre(){ const p = CS.pre; CS.pre = null; return p && Date.now() - p.at < 30000 ? p.p : null; }
function csGate(run){
  CS.run = run; csLinkSheet();
  if (!document.documentElement.classList.contains('gate-on')){ const s0 = csSession(); csPre(s0); run(); CS.started = true; csBoot(s0); return; }
  const ses = csSession();
  if (ses && !(ses.keep === false && Date.now() - (+ses.seen || 0) > CS_IDLE)){ csUnlock(); csPre(ses); run(); CS.started = true; csBoot(ses); return; }
  if (ses){ csWipe().then(() => { window.__pgOut = 0; csShowGate('You were signed out after 2 hours without using EZA Physics, because you asked not to stay signed in on this computer.'); }); return; }
  csShowGate('');
}
function csUnlock(){ const r = $('#gate-root'); if (r) r.innerHTML = ''; document.documentElement.classList.remove('gate-on'); }
async function csBoot(ses){
  csPaint();
  if (!ses || CS_PREVIEW || !csCanCrypto()) return;
  CS.kid = ses.kid; CS.url = ses.url; CS.on = true; csPaint();
  CS.key = await csLoadKey(ses);
  if (!CS.key){ CS.err = 'key'; csPaint(); return; }
  if (!CS.wired){
    CS.wired = true;
    // look for other computers' changes every 25 seconds while the teacher is using EZA Physics, every 5 minutes when they've stepped away
    setInterval(() => { if (CS.on && !CS.busy && document.visibilityState === 'visible' && Date.now() - CS.last > (Date.now() - CS.act > 600000 ? 290000 : 25000)) csSync(false); csIdleCheck(); }, 5000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && CS.on && Date.now() - CS.last > 15000) csSync(false); });
    window.addEventListener('online', () => { if (CS.on) csSync(false); });
    ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, csTouch, {capture:true, passive:true}));
  }
  setTimeout(() => csSync(false), 0);
}
// Signing out in another tab signs this one out too
window.addEventListener('storage', e => { if (e.key === CS_SES && !e.newValue && CS.on){ window.__pgOut = 1; location.reload(); } });
function csTouch(){
  const now = Date.now(); CS.act = now; if (now - CS.touchAt < 60000) return; CS.touchAt = now;
  const s = csSession(); if (s && s.keep === false){ s.seen = now; csLS.set(CS_SES, s); }
}
function csIdleCheck(){ const s = csSession(); if (CS.on && s && s.keep === false && Date.now() - (+s.seen || 0) > CS_IDLE) csSignOut(true); }

/* ---------- the sign-in screen ---------- */
const csLogo = appMarkSVG(34);
function csShowGate(note){
  document.documentElement.classList.add('gate-on');
  const root = $('#gate-root'); if (!root) return;
  root.innerHTML = `<main class="gate-card" aria-labelledby="gate-h">
    <div class="gate-logo">${csLogo}<span>EZA Physics</span></div>
    <h1 id="gate-h">Teacher sign-in</h1>
    ${note ? `<p class="gate-note" role="alert">${esc(note)}</p>` : ''}
    <form id="gate-form" class="grid gap-3" autocomplete="off">
      <label class="fld"><span class="fld-l">Your sign-in code</span>
        <span class="gate-code"><input class="inp" id="gate-code" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="three words and a number" aria-describedby="gate-msg"><button class="btn sm" type="button" id="gate-eye" aria-pressed="false">Show</button></span></label>
      <label class="tog"><input type="checkbox" id="gate-keep" checked><span>Keep me signed in on this computer</span></label>
      <span class="help gate-keep-h">On a computer students also use, uncheck this, and EZA Physics signs you out after 2 hours without use.</span>
      <button class="btn primary" type="submit" id="gate-go">Sign in</button>
      <p class="gate-msg help" id="gate-msg" role="status"></p>
    </form>
    <p class="help gate-stu">Students: open the link your teacher gave you for each practice page.</p>
    <p class="help gate-stu">No AI inside: EZA Physics has no AI features, and nothing typed here is sent to an AI.</p>
    <div class="gate-foot" id="gate-foot"><span class="help">Checking this site’s sign-in…</span></div>
  </main>`;
  const code = $('#gate-code', root), msg = $('#gate-msg', root), go = $('#gate-go', root);
  const say = (t, kind) => { msg.innerHTML = t ? (kind ? `<span class="tx-${kind}">${t}</span>` : t) : ''; };
  $('#gate-eye', root).onclick = e => { const show = code.type === 'password'; code.type = show ? 'text' : 'password'; e.currentTarget.textContent = show ? 'Hide' : 'Show'; e.currentTarget.setAttribute('aria-pressed', String(show)); code.focus(); };
  $('#gate-form', root).onsubmit = async e => {
    e.preventDefault(); if (go.disabled) return;
    if (Date.now() < CS.waitUntil){ say(`Too many tries. Wait ${Math.ceil((CS.waitUntil - Date.now()) / 1000)} seconds, then try again.`, 'bad'); return; }
    go.disabled = true; go.textContent = 'Signing in…';
    let ok = false; try { ok = await csSignIn(code.value, $('#gate-keep', root).checked, say); } catch (err){ say('Something went wrong signing in. Try again.', 'bad'); }
    if (!ok){ go.disabled = false; go.textContent = 'Sign in'; code.select(); }
  };
  setTimeout(() => code.focus(), 30);
  csGateFoot();
}
async function csGateFoot(){
  const foot = $('#gate-foot'); if (!foot) return;
  const url = csSheetURL(), had = DB.mem[LS.bank] != null;
  let st = null; if (url && csCanCrypto()) try { const j = await csGet(url, {a:'v'}); st = {v:+j.v || 0, acct:!!j.acct}; } catch {}
  if (!$('#gate-foot')) return;
  const open = st && (st.v < 3 || !st.acct);
  if (CS.pend){
    foot.innerHTML = `<span class="help"><b>This link signs this computer in through a teacher’s own sheet</b> (…${esc(CS.pend.replace(/\/exec$/, '').slice(-6))}). Use it only if you made your own sign-in and this is your sign-in link.</span><button class="gate-link" type="button" data-gate="pend-yes">It’s my link: use my own sheet</button><button class="gate-link" type="button" data-gate="pend-no">Use the main sign-in</button>`;
    $$('[data-gate]', foot).forEach(b => b.onclick = () => { if (b.dataset.gate === 'pend-yes') csLS.set('physgen.sheet', CS.pend); CS.pend = ''; foot.innerHTML = '<span class="help">Checking this site’s sign-in…</span>'; csGateFoot(); });
    return;
  }
  foot.innerHTML = !csCanCrypto() ? '<span class="help tx-bad">This browser can’t do the locked sign-in EZA Physics uses. Open EZA Physics in an up-to-date Chrome, Edge, Safari or Firefox.</span>'
    : !st ? `<span class="help">${url ? 'EZA Physics couldn’t reach this site’s sign-in sheet. Check the internet connection.' : 'Sign-in isn’t set up for this copy of EZA Physics.'}</span><button class="gate-link" type="button" data-gate="retry">Try again</button>${url ? '' : '<button class="gate-link" type="button" data-gate="setup">Set up sign-in for this site</button>'}`
    : open ? `<span class="help"><b>Sign-in isn’t set up on this site yet.</b> The teacher who runs EZA Physics sets it up once, from their own computer.</span><button class="gate-link" type="button" data-gate="setup">Set up sign-in for this site</button>${had ? '<button class="gate-link" type="button" data-gate="later">Keep using EZA Physics on this computer for now</button>' : ''}`
    : csOwnSheet() ? `<span class="help">This computer signs in through your own sheet (…${esc(csOwnSheet().replace(/\/exec$/, '').slice(-6))}).</span><button class="gate-link" type="button" data-gate="main">Use the main sign-in instead</button>`
    : '<span class="help"><b>New to EZA Physics?</b> Get your own sign-in code in about 5 minutes. No one needs to make it for you.</span><button class="gate-link" type="button" data-gate="own">Get my own sign-in code</button><span class="help">Made your own sign-in before? Open your sign-in link, or paste your sheet’s web address in the box above.</span>';
  $$('[data-gate]', foot).forEach(b => b.onclick = () => {
    const v = b.dataset.gate;
    if (v === 'retry'){ foot.innerHTML = '<span class="help">Checking this site’s sign-in…</span>'; csGateFoot(); }
    else if (v === 'setup') csOwnerSetup(true);
    else if (v === 'own') csSelfSetup();
    else if (v === 'main'){ csLS.set('physgen.sheet', null); foot.innerHTML = '<span class="help">Checking this site’s sign-in…</span>'; csGateFoot(); }
    else if (v === 'later'){ CS.grace = true; csUnlock(); CS.run(); CS.started = true; csBoot(null); setTimeout(() => toast('Anyone who opens EZA Physics on this computer can use it until you set up sign-in (the cloud button at the top).'), 900); }
  });
}
// After signing in: start PhysGen, or (if it was already open, as after a removed code) load it again
function csEnter(){
  csUnlock();
  if (CS.started){ window.__pgOut = 1; location.reload(); return; }
  const ses = csSession(); CS.started = true; csPre(ses, true); CS.run(); csBoot(ses);
}
async function csSignIn(code, keep, say){
  const asUrl = heatNormURL(code);
  if (HEAT_URL_RE.test(asUrl)){ csLS.set('physgen.sheet', asUrl); say('This computer will sign in through that sheet. Now type your code.', 'good'); csGateFoot(); return false; }
  const norm = csNorm(code);
  if (norm.length < 8){ say('Type your whole code: three words and a number, like maple-orbit-canyon-42.', 'bad'); return false; }
  const url = csSheetURL(); if (!url){ say('Sign-in isn’t set up for this copy of EZA Physics.', 'bad'); return false; }
  say('Checking your code…');
  const K = await csDerive(norm);
  let m; try { m = await csGet(url, {a:'s', k:K.kid}); } catch { say('EZA Physics couldn’t reach the sign-in sheet. Check the internet connection and try again.', 'bad'); return false; } // all of it at once: one trip to the sheet, not two
  if ((+m.v || 0) < 3){ say('Sign-in isn’t set up on this site yet. The teacher who runs EZA Physics sets it up from their computer.', 'bad'); return false; }
  if (!m.has){ if (++CS.tries >= 5){ CS.tries = 0; CS.waitUntil = Date.now() + 30000; } say(csOwnSheet() ? 'That code doesn’t match your sheet. Check the spelling and try again.' : 'That code doesn’t match. Check the spelling and try again. If you made your own sign-in, open your sign-in link first.', 'bad'); return false; }
  CS.tries = 0;
  let R = null;
  if (m.parts > 0){
    say('Bringing in your work…');
    let j = typeof m.d === 'string' && !m.partial ? m : null;
    for (let i = 0; i < 3 && !j; i++){ try { const x = await csGet(url, {a:'s', k:K.kid}); if (x.has && !x.partial) j = x; } catch { say('EZA Physics couldn’t reach the sign-in sheet. Check the internet connection and try again.', 'bad'); return false; } }
    if (!j){ say('Your work is being saved from another computer right now. Try again in a moment.', 'bad'); return false; }
    try { R = await csOpen(j.d, K.key, K.kid); } catch { say('Your synced work couldn’t be opened. Try signing in again.', 'bad'); return false; }
    m = j;
  }
  const RD = R && isObj(R.data) ? R.data : null, local = csStoredData();
  let M = RD || null;
  if (RD && local){
    // this computer already had PhysGen work: offer to add what isn't in the synced work yet
    const mg = csMerge(local, RD, {}, true), extra = csExtras(mg.localOnly);
    if (extra.n && await csAskKeep(extra)) M = mg.M;
  }
  if (RD && local) await csSnap('This computer’s work, before signing in', local);
  if (M) await csStore(M);
  const ck = await csKeepKey(K.key, norm), now = Date.now();
  csLS.set(CS_SES, Object.assign({kid:K.kid, url, keep:!!keep, at:now, seen:now}, ck ? {ck} : {}));
  csSaveState({rev:m.rev, base:RD ? csUnits(RD) : {}, sig:'', localAt:''});
  say('Signed in', 'good');
  csEnter();
  return true;
}
// What this computer has that the synced work doesn't, counted in words a teacher knows. Built-in questions don't count.
function csExtras(localOnly){
  const n = {library:0, games:0, bank:0, rosters:0, diagrams:0};
  localOnly.forEach(([s, id]) => { if (s === 'bank'){ if (!pracCatalog().has(String(id))) n.bank++; } else if (s in n) n[s]++; });
  const w = {library:['saved test', 'saved tests'], games:['review game', 'review games'], bank:['question of your own', 'questions of your own'], rosters:['class', 'classes'], diagrams:['diagram', 'diagrams']};
  return {n:Object.values(n).reduce((x, y) => x + y, 0), text:Object.keys(w).filter(k => n[k]).map(k => `${n[k]} ${w[k][n[k] === 1 ? 0 : 1]}`).join(', ')};
}
async function csAskKeep(extra){
  const r = await modal({title:'Add this computer’s work to yours?', body:`<p class="m-0">This computer already has EZA Physics work that isn’t in your synced work: <b>${esc(extra.text)}</b>.</p><p class="help m-0 mt-2">Add it, and it joins your work everywhere you sign in. Leave it out, and this computer shows only your synced work.</p>`,
    actions:[{label:'Leave it out', value:'no'}, {label:'Add it to my work', kind:'primary', value:'yes'}]});
  return r === 'yes';
}

/* ---------- first-time setup by the teacher who runs the site ---------- */
async function csOwnerSetup(fromGate){
  let url = csSheetURL();
  const setup = csSetupKey(), code = heatScript(setup), tail = url ? url.replace(/\/exec$/, '').slice(-6) : '';
  if (!setup){ toast('This browser blocks the storage EZA Physics needs to set up sign-in.', 'error'); return false; }
  const r = await modal({title:'Set up teacher sign-in', wide:true, body:`<div class="grid gap-3">
    <p class="m-0">After this, EZA Physics opens only for teachers with a sign-in code. Students still open the practice links you give them. Your work is kept in your ratings sheet, locked with your code, so you can sign in on the smartboard or any computer and find everything there. It takes about 3 minutes, once.</p>
    <ol class="heat-steps">
      ${url ? '' : `<li><b>Paste your ratings sheet’s web address.</b> It ends in <span class="mono">/exec</span> (Data → Ratings → Sheet settings on the computer you set it up on).<div class="mt-1"><input class="inp mono" id="os-url" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" spellcheck="false"></div></li>`}
      <li><b>Open your ratings sheet</b> in Google Sheets (the one EZA Physics sends student ratings to), then choose <b>Extensions → Apps Script</b>.</li>
      <li><b>Replace the code.</b> Click in the code, press <b>Ctrl+A</b> and delete it. Paste this code in its place and press <b>Save</b>. It’s made for this computer, so copy it from here.
        <div class="heat-code"><textarea class="inp mono" readonly rows="5" id="os-code" aria-label="Apps Script code">${esc(code)}</textarea><button class="btn sm" type="button" id="os-copy">Copy code</button></div></li>
      <li><b>Publish the new version.</b> Choose <b>Deploy → Manage deployments</b>. Click the pencil (<b>Edit</b>), open <b>Version</b> and pick <b>New version</b>, then press <b>Deploy</b>.${tail ? ` If you see more than one deployment, edit the one whose web app address ends in <span class="mono">…${esc(tail)}/exec</span>.` : ''} Don’t use New deployment, because that makes a new web address.</li>
      <li><b>Make your sign-in code.</b> Press the button below. EZA Physics checks your sheet first.</li>
    </ol><p class="help m-0" id="os-msg" role="status"></p></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Make my sign-in code', kind:'primary', run:async root => {
      const m = $('#os-msg', root); if (!url){ const u = heatNormURL(($('#os-url', root) || {}).value); if (!HEAT_URL_RE.test(u)){ m.innerHTML = '<span class="tx-bad">Paste the web address of your ratings sheet first. It ends in /exec.</span>'; return false; } url = u; }
      m.textContent = 'Checking your sheet…';
      let j; try { j = await csGet(url, {a:'v'}); } catch { m.innerHTML = '<span class="tx-bad">EZA Physics couldn’t reach your sheet. Check the internet connection, and that its access is still set to Anyone.</span>'; return false; }
      if ((+j.v || 0) < 3){ m.innerHTML = `<span class="tx-bad">Your sheet still runs the old script. Check that you pressed Save in Apps Script, then in Deploy → Manage deployments, edit the deployment, pick New version under Version, and press Deploy.</span>`; return false; }
      if (j.acct){ m.innerHTML = '<span class="tx-bad">Sign-in is already set up on this sheet. Sign in with your code, or ask whoever set it up to make you one.</span>'; return false; }
      return 'go'; }}],
    onOpen:root => { $('#os-copy', root).onclick = async () => { toast(await copyText(code) ? 'Code copied' : 'Copy failed. Select the code and copy it.', 'success'); }; }});
  if (r !== 'go') return false;
  return csMakeMyCode(url, setup, fromGate);
}
/* ---------- a new teacher gets their own sign-in ----------
   No one has to make a code for them, and the site's sheet takes no sign-ups: the new teacher makes their own Google Sheet
   (in their school account), and their code, work and students' ratings live there. */
async function csSelfSetup(){
  const setup = csSetupKey(), code = heatScript(setup);
  if (!setup){ toast('This browser blocks the storage EZA Physics needs to set up sign-in.', 'error'); return false; }
  let url = '';
  const r = await modal({title:'Get your own sign-in code', wide:true, body:`<div class="grid gap-3">
    <p class="m-0">EZA Physics is free for teachers. You make a Google Sheet that keeps your work, locked with a sign-in code only you have, so you can sign in on the smartboard or any computer. Your students’ ratings and progress go to the same sheet. It takes about 5 minutes, once.</p>
    <p class="help m-0">Use your school Google account, so student information stays in a school account. If your school doesn’t allow sharing a web app with “Anyone”, ask your school’s tech office. This is for teachers: students use the links their teacher gives them.</p>
    <ol class="heat-steps">
      <li><b>Make a new Google Sheet.</b> <a href="https://sheets.new" target="_blank" rel="noopener">Open sheets.new</a> and name it something like “EZA Physics”.</li>
      <li><b>Add the script.</b> In the sheet choose <b>Extensions → Apps Script</b>. Delete what’s there, paste this code and press <b>Save</b>. It’s made for this computer, so copy it from here.
        <div class="heat-code"><textarea class="inp mono" readonly rows="5" id="ss-code" aria-label="Apps Script code">${esc(code)}</textarea><button class="btn sm" type="button" id="ss-copy">Copy code</button></div></li>
      <li><b>Deploy it.</b> Choose <b>Deploy → New deployment</b>. Click the gear and pick <b>Web app</b>. Set <b>Execute as: Me</b> and <b>Who has access: Anyone</b>, then press <b>Deploy</b> and allow access. Google warns that the app isn’t verified because it’s your own script; choose <b>Advanced → Go to (your project)</b>.</li>
      <li><b>Paste the Web app URL here.</b> It ends in <span class="mono">/exec</span>.
        <div class="mt-1"><input class="inp mono" id="ss-url" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" spellcheck="false"></div></li>
      <li><b>Make your sign-in code.</b> Press the button below. EZA Physics checks your sheet first.</li>
    </ol><p class="help m-0" id="ss-msg" role="status"></p></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Make my sign-in code', kind:'primary', run:async root => {
      const m = $('#ss-msg', root), u = heatNormURL($('#ss-url', root).value);
      if (/\/dev$/.test(u)){ m.innerHTML = '<span class="tx-bad">That’s the test address (it ends in /dev). Use the Web app URL from Deploy → Manage deployments, which ends in /exec.</span>'; return false; }
      if (!HEAT_URL_RE.test(u)){ m.innerHTML = '<span class="tx-bad">Paste the Web app URL first. It starts with https://script.google.com/ and ends in /exec.</span>'; return false; }
      if (u === CS_HOME){ m.innerHTML = '<span class="tx-bad">That’s the main EZA Physics sheet. Make a sheet of your own and paste its address.</span>'; return false; }
      m.textContent = 'Checking your sheet…';
      let j; try { j = await csGet(u, {a:'v'}); } catch { m.innerHTML = '<span class="tx-bad">EZA Physics couldn’t reach your sheet. Check that you chose Who has access: Anyone and copied the /exec address.</span>'; return false; }
      if ((+j.v || 0) < 3){ m.innerHTML = '<span class="tx-bad">That sheet runs an older script. Paste the code above into Apps Script, press Save, then in Deploy → Manage deployments edit the deployment, pick New version and press Deploy.</span>'; return false; }
      if (j.acct){ m.innerHTML = '<span class="tx-bad">That sheet already has a sign-in. Sign in with its code, or make a new sheet.</span>'; return false; }
      url = u; return 'go'; }}],
    onOpen:root => { $('#ss-copy', root).onclick = async () => { toast(await copyText(code) ? 'Code copied' : 'Copy failed. Select the code and copy it.', 'success'); }; }});
  if (r !== 'go' || !url) return false;
  csLS.set('physgen.sheet', url);
  const ok = await csMakeMyCode(url, setup, true, true);
  if (!ok){ csLS.set('physgen.sheet', null); return false; }
  // The same sheet takes this teacher's student ratings, mistake reports and progress
  const wait = (n) => { if (S.meta && S.ui && S.ui.ws){ const h = heatCfg(); if (!heatURL()){ h.url = url; h.err = ''; saveSoon(); } } else if (n < 120) setTimeout(() => wait(n + 1), 250); };
  wait(0);
  return true;
}
async function csMakeMyCode(url, setup, fromGate, own){
  let code = csNewCode();
  const link = own ? csSignInLink(url) : '';
  const r = await modal({title:'Your sign-in code', body:`<div class="grid gap-3">
    <p class="m-0">This is your code. Write it down somewhere safe (not where students can see it). You’ll type it on the smartboard and on any other computer.</p>
    <div class="cs-code" id="mc-code">${esc(code)}</div>
    <div class="flex gap-2 flex-wrap"><button class="btn sm" type="button" id="mc-copy">Copy</button><button class="btn sm ghost" type="button" id="mc-new">Make a different code</button></div>
    ${link ? `<p class="m-0"><b>Your sign-in link.</b> On a new computer, open this link and then type your code. Save it with your code (email it to yourself or bookmark it). It holds no code, so it’s safe to keep in your email.</p>
    <div class="flex gap-2 flex-wrap items-center"><span class="mono help" style="word-break:break-all">${esc(link)}</span><button class="btn sm" type="button" id="mc-link">Copy link</button></div>` : ''}
    <label class="tog"><input type="checkbox" id="mc-rem" checked><span>Remember my code on this computer, so I can look it up here later</span></label>
    <label class="tog"><input type="checkbox" id="mc-ok"><span><b>I wrote my code down${link ? ' and saved my sign-in link' : ''}</b></span></label>
    <p class="help m-0" id="mc-msg" role="status">Without the code, your synced work can’t be opened, not even by EZA Physics.</p></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Finish setup', kind:'primary', run:async root => {
      const m = $('#mc-msg', root); if (!$('#mc-ok', root).checked){ m.innerHTML = `<span class="tx-bad">Write your code down${link ? ' and save your sign-in link' : ''}, then check the box.</span>`; return false; }
      m.textContent = 'Saving your work to your sheet…'; $$('.mact .btn', root).forEach(b => { b.disabled = true; });
      const res = await csCreate(url, code, {setup}, fromGate, $('#mc-rem', root).checked);
      $$('.mact .btn', root).forEach(b => { b.disabled = false; });
      if (!res.ok){ m.innerHTML = `<span class="tx-bad">${esc(res.msg)}</span>`; return false; }
      return 'done'; }}],
    onOpen:root => {
      $('#mc-copy', root).onclick = async () => { toast(await copyText(code) ? 'Code copied' : 'Copy failed', 'success'); };
      const lb = $('#mc-link', root); if (lb) lb.onclick = async () => { toast(await copyText(link) ? 'Link copied' : 'Copy failed', 'success'); };
      $('#mc-new', root).onclick = () => { code = csNewCode(); $('#mc-code', root).textContent = code; };
    }});
  if (r !== 'done') return false;
  toast(link ? 'You’re signed in. On the smartboard, open your sign-in link and type your code.' : 'Sign-in is set up. On the smartboard, open EZA Physics and type your code.', 'success');
  if (fromGate) csEnter(); else csBoot(csSession());
  return true;
}
// Make a code that holds this computer's work, and sign in with it here
async function csCreate(url, code, how, fromGate, remember){
  if (!csCanCrypto()) return {ok:false, msg:'This browser can’t lock your work. Use an up-to-date Chrome, Edge, Safari or Firefox.'};
  const K = await csDerive(code), rev = csRev(), saved = new Date().toISOString();
  const data = fromGate ? csStoredData() : csLocalData(), meta = fromGate ? (load(LS.meta, {}) || {}) : S.meta, dev = meta.device || '';
  let d = ''; if (data) try { d = await csSeal({v:1, saved, dev, data}, K.key, K.kid); } catch { return {ok:false, msg:'This browser couldn’t lock your work.'}; }
  const w = await csWrite(url, Object.assign({app:'physgen', a:'sync', k:K.kid, rev, base:'', dev, d, check:K.check}, how));
  if (!w.ok) return {ok:false, msg:w.why === 'denied' ? 'Your sheet didn’t accept this code. Make sure the script you pasted was copied from this computer, then try again.' : w.why === 'conflict' ? 'That code is already taken. Make a different code.' : 'EZA Physics couldn’t save to your sheet. Check the internet connection and try again.'};
  const ck = await csKeepKey(K.key, csNorm(code)), now = Date.now();
  csLS.set(CS_SES, Object.assign({kid:K.kid, url, keep:true, at:now, seen:now}, ck ? {ck} : {}, remember ? {code} : {}));
  csSaveState({rev, base:data ? csUnits(data) : {}, sig:'', localAt:''});
  CS.grace = false;
  return {ok:true};
}

/* ---------- the cloud button: status, colleagues, sign out ---------- */
function csPaint(){
  const b = $('#cloud-btn'); if (!b) return;
  if (CS_PREVIEW || (!CS.on && !CS.grace)){ b.hidden = true; return; }
  let t, tip, kind = 'ok', off = false;
  if (!CS.on){ t = 'Set up sign-in'; tip = 'Anyone can open EZA Physics on this computer until you set up sign-in'; kind = 'off'; off = true; }
  else if (CS.busy){ t = 'Syncing…'; tip = 'Sending and getting your latest work'; kind = 'busy'; }
  else if (CS.err === 'key'){ t = 'Sign in again'; tip = 'This browser lost your sign-in key. Sign out, then sign in again to sync.'; kind = 'off'; off = true; }
  else if (CS.err){ t = CS.err === 'old' ? 'Update your sheet' : 'Not synced'; tip = CS_ERRS[CS.err] || CS_ERRS.net; kind = 'off'; off = true; }
  else if (!CS.at){ t = 'Signed in'; tip = 'Checking for changes from your other computers'; kind = 'busy'; }
  else { t = 'Synced'; tip = 'Your work is synced. Last checked ' + csTime(CS.at); }
  b.hidden = false; b.className = 'sync-state cloud-btn' + (off ? ' off' : '');
  b.innerHTML = `${csIcon(kind)}<span class="ws-l">${esc(t)}</span>`; b.title = tip + '. Click for sign-in and sync.'; b.setAttribute('aria-label', t + '. ' + tip);
}
async function csAccountDialog(){
  if (!CS.on) return CS.grace ? csOwnerSetup(false) : null;
  const ses = csSession() || {}, team = Array.isArray(S.meta.team) ? S.meta.team : [], own = !!ses.url && ses.url !== CS_HOME;
  const status = () => CS.busy ? 'Syncing now…' : CS.err ? (CS_ERRS[CS.err] || CS_ERRS.net) : CS.at ? `Everything is synced. Last checked ${esc(csTime(CS.at))}.` : 'Checking for changes…';
  const r = await modal({title:'Sign-in and sync', wide:true, body:`<div class="grid gap-3">
    <div class="boxrow"><b>Your work follows you</b><span class="help">EZA Physics keeps your work in your ratings sheet, locked with your sign-in code, and brings in changes from your other computers about once a minute. <span id="ac-st">${status()}</span></span><div class="flex gap-2 flex-wrap"><button class="btn primary" type="button" id="ac-sync">Sync now</button>${CS.err === 'old' ? '<button class="btn" type="button" data-mi-v="update">Update the sheet…</button>' : ''}</div></div>
    <div class="boxrow"><b>Your code</b>${ses.code ? `<span class="help">Your code is remembered on this computer.</span><div class="flex gap-2 flex-wrap items-center"><button class="btn sm" type="button" id="ac-show">Show my code</button><span class="cs-code sm" id="ac-code" hidden></span></div>` : (own ? '<span class="help">Your code isn’t saved on this computer. Keep it somewhere safe: without it, your synced work can’t be opened.</span>' : '<span class="help">Your code isn’t saved on this computer. If you lose it, the teacher who set up EZA Physics can make you a new one, and your work on this computer joins it when you sign in.</span>')}</div>
    ${own ? `<div class="boxrow"><b>Your sign-in link</b><span class="help">You made your own sign-in, so on a new computer open this link first, then type your code. It holds no code.</span><div class="flex gap-2 flex-wrap items-center"><span class="mono help" style="word-break:break-all">${esc(csSignInLink(ses.url))}</span><button class="btn sm" type="button" id="ac-link">Copy link</button></div></div>` : ''}
    <div class="boxrow"><b>Invite colleagues</b><span class="help">Invite another teacher with their own sign-in. They get their own EZA Physics work, separate from yours.</span>
      ${team.length ? `<div class="grid gap-1">${team.map((t, i) => `<div class="flex items-center gap-2 flex-wrap"><span class="flex-1"><b>${esc(t.name || 'A colleague')}</b> <span class="help">since ${esc(fmtDate(t.made || Date.now()))}</span></span><button class="btn sm ghost" type="button" data-ac-del="${i}">Remove their sign-in…</button></div>`).join('')}</div>` : ''}
      <div><button class="btn" type="button" data-mi-v="add">Invite a colleague…</button></div></div>
    <div class="boxrow"><b>Team space</b><span class="help">${typeof tmSpace === 'function' && tmSpace() ? `You’re in “${esc(tmSpace().name || 'Physics team')}”. Share tests with your physics team and use theirs.` : 'Share tests with the other physics teachers at your school.'}</span><div><button class="btn" type="button" data-mi-v="team">Open Team…</button></div></div>
    <div class="boxrow"><b>Sign out</b><span class="help">Signs you out and takes your work off this computer. It stays safe in your sheet, and comes back when you sign in again. Do this on a shared computer when you’re done.</span><div><button class="btn danger" type="button" data-mi-v="out">Sign out</button></div></div></div>`,
    onOpen:root => {
      $$('[data-mi-v]', root).forEach(b => b.onclick = () => { root.dataset.pick = b.dataset.miV; $('.mbox [data-mi="0"]', root).click(); });
      $$('[data-ac-del]', root).forEach(b => b.onclick = () => { root.dataset.pick = 'del:' + b.dataset.acDel; $('.mbox [data-mi="0"]', root).click(); });
      const sb = $('#ac-sync', root); sb.onclick = async () => { sb.disabled = true; $('#ac-st', root).textContent = 'Syncing now…'; await csSync(true); sb.disabled = false; const el = $('#ac-st', root); if (el) el.innerHTML = status(); };
      const al = $('#ac-link', root); if (al) al.onclick = async () => { toast(await copyText(csSignInLink(ses.url)) ? 'Link copied' : 'Copy failed', 'success'); };
      const sh = $('#ac-show', root); if (sh) sh.onclick = () => { const c = $('#ac-code', root), show = c.hidden; c.textContent = show ? ses.code : ''; c.hidden = !show; sh.textContent = show ? 'Hide my code' : 'Show my code'; };
    },
    actions:[{label:'Close', value:null, run:root => { const v = root.dataset.pick || null; delete root.dataset.pick; return v; }}]});
  if (r === 'add') return csAddColleague();
  if (r === 'team') return tmDialog();
  if (r === 'out') return csSignOut(false);
  if (r === 'update') return flagUpdateDialog();
  if (r && r.startsWith('del:')) return csRemoveColleague(+r.slice(4));
}
// Typing their own code again proves it's the teacher, not a student at a signed-in computer
const csConfirmField = id => `<label class="fld"><span class="fld-l">Type your own sign-in code to confirm</span><input class="inp" id="${id}" type="password" autocomplete="off" autocapitalize="none" spellcheck="false"></label>`;
async function csConfirmMine(v, m){
  const K = await csDerive(v); if (K.kid !== CS.kid){ m.innerHTML = '<span class="tx-bad">That isn’t your code. Check the spelling and try again.</span>'; return null; }
  return K;
}
async function csAddColleague(){
  let made = null;
  const r = await modal({title:'Invite a colleague', body:`<div class="grid gap-3">
    <p class="m-0">EZA Physics makes them a sign-in code and an invitation to send. They get their own copy of EZA Physics, separate from yours, and you can remove their sign-in later.</p>
    <label class="fld"><span class="fld-l">Their name</span><input class="inp" id="co-name" maxlength="60" autocomplete="off" placeholder="e.g. Ms. Rivera"></label>
    <label class="fld"><span class="fld-l">Their school email (optional, to address the invitation)</span><input class="inp" id="co-mail" type="email" maxlength="120" autocomplete="off" placeholder="name@school.org"></label>
    ${csConfirmField('co-mine')}<p class="help m-0" id="co-msg" role="status"></p></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Make the invitation', kind:'primary', run:async root => {
      const m = $('#co-msg', root), name = $('#co-name', root).value.trim().slice(0, 60), mail = $('#co-mail', root).value.trim().slice(0, 120);
      if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)){ m.innerHTML = '<span class="tx-bad">That email doesn’t look right. Fix it or leave it empty.</span>'; return false; }
      if (!name){ m.innerHTML = '<span class="tx-bad">Type their name first.</span>'; return false; }
      m.textContent = 'Checking…'; const K = await csConfirmMine($('#co-mine', root).value, m); if (!K) return false;
      m.textContent = 'Making their code…';
      const code = csNewCode(), T = await csDerive(code);
      const w = await csWrite(CS.url, {app:'physgen', a:'sync', k:T.kid, rev:csRev(), base:'', dev:S.meta.device || '', d:'', check:T.check, by:K.kid, byAuth:K.auth});
      if (!w.ok){ m.innerHTML = `<span class="tx-bad">${w.why === 'denied' ? 'Your sheet didn’t accept it. Try again.' : 'EZA Physics couldn’t reach your sheet. Check the internet connection and try again.'}</span>`; return false; }
      made = {name, code, mail}; S.meta.team = (Array.isArray(S.meta.team) ? S.meta.team : []).concat([{name, kid:T.kid, made:new Date().toISOString()}]).slice(-60); saveSoon();
      return 'ok'; }}]});
  if (r !== 'ok' || !made) return;
  await csInviteSend(made);
}
// The invitation: where PhysGen is and their code, to send by email or paste into a message. PhysGen doesn't keep the code.
function csInviteText(made){
  const me = String(S.meta.me || '').trim();
  return `Hi ${made.name},

${me ? me + ' is inviting' : 'I’m inviting'} you to EZA Physics, the physics test and practice maker I use. You get your own copy, with the whole question bank, and your work stays separate from mine.

1. Open EZA Physics: ${CS.url && CS.url !== CS_HOME ? csSignInLink(CS.url) : SHARE_SITE}
2. Type this sign-in code: ${made.code}

The code is your sign-in, so keep it private and don’t share it with students. Use it on any computer to get your work back.${me ? `

${me}` : ''}`;
}
async function csInviteSend(made){
  const txt = csInviteText(made), subj = 'Your invitation to EZA Physics';
  await modal({title:`Invitation for ${made.name}`, wide:true, body:`<div class="grid gap-3">
    <p class="m-0">Send this to ${esc(made.name)} by email or a private message. EZA Physics doesn’t keep the code, so send or copy it before you close this.</p>
    <textarea class="inp" id="iv-text" rows="11" readonly style="font-size:14px;line-height:1.5">${esc(txt)}</textarea>
    <div class="flex gap-2 flex-wrap"><button class="btn primary" type="button" id="iv-mail">Email the invitation</button><button class="btn" type="button" id="iv-copy">Copy the invitation</button><button class="btn ghost" type="button" id="iv-code">Copy just the code</button></div>
    <p class="help m-0">Email opens your email program with the invitation filled in${made.mail ? ` and addressed to ${esc(made.mail)}` : ''}. Nothing is sent until you press Send there.</p></div>`,
    actions:[{label:'Done', kind:'primary', value:true}], onOpen:root => {
      $('#iv-mail', root).onclick = () => { const a = document.createElement('a'); a.href = `mailto:${encodeURIComponent(made.mail || '')}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(txt)}`; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); };
      $('#iv-copy', root).onclick = async () => { toast(await copyText(txt) ? 'Invitation copied' : 'Copy failed', 'success'); };
      $('#iv-code', root).onclick = async () => { toast(await copyText(made.code) ? 'Code copied' : 'Copy failed', 'success'); };
    }});
}
async function csRemoveColleague(i){
  const team = Array.isArray(S.meta.team) ? S.meta.team : [], t = team[i]; if (!t) return;
  const r = await modal({title:`Remove ${t.name || 'this colleague'}’s sign-in?`, body:`<div class="grid gap-3"><p class="m-0">Their code stops working, and the work they synced is deleted from your sheet. EZA Physics work that’s still on their own computer stays there.</p>${csConfirmField('rm-mine')}<p class="help m-0" id="rm-msg" role="status"></p></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Remove', kind:'danger', run:async root => {
      const m = $('#rm-msg', root); m.textContent = 'Checking…'; const K = await csConfirmMine($('#rm-mine', root).value, m); if (!K) return false;
      m.textContent = 'Removing…'; const w = await csDrop(CS.url, {app:'physgen', a:'drop', k:t.kid, by:K.kid, byAuth:K.auth});
      if (!w.ok){ m.innerHTML = '<span class="tx-bad">EZA Physics couldn’t remove it. Check the internet connection and try again.</span>'; return false; }
      return 'ok'; }}]});
  if (r !== 'ok') return;
  S.meta.team = team.filter(x => x !== t); saveSoon(); toast(`${t.name || 'Their'} sign-in removed`, 'success');
}
async function csSignOut(auto){
  if (CS.on && CS.key && !auto){
    toast('Saving your latest work to your sheet…');
    saveNow(); const ok = await csSync(true);
    if (!ok && CS.err && !await confirmBox('Sign out without syncing?', 'EZA Physics couldn’t reach your sheet, so changes you made here since it last synced would be lost. Sign out anyway?', 'Sign out anyway', true)) return;
  } else if (auto && CS.on && CS.key){ saveNow(); await csSync(true); }
  await csWipe();
  location.reload();
}
// Take this teacher's work off this computer: saved work, restore points, sign-in and the sync file link
async function csWipe(){
  window.__pgOut = 1; clearTimeout(saveT); clearTimeout(CS.t); clearTimeout(CS.rt); CS.on = false;
  try { if (DB.db){ await idbWrite('kv', st => st.clear()); await idbWrite('snaps', st => st.clear()); } } catch {}
  try { Object.values(LS).concat([STAMP, CS_SES, CS_ST, CS_SETUP]).forEach(k => localStorage.removeItem(k)); } catch {}
  try { await idb('readwrite', st => { st.delete('cloudKey'); st.delete('syncHandle'); }); } catch {}
  DB.mem = {}; DB.pending = {};
}
function csOn(){ return CS.on && !CS.err; }
Object.assign(ACT, {cloud:() => csAccountDialog(), invite:() => CS.on ? csAddColleague() : (toast('Set up sign-in first. Then you can invite colleagues.'), csAccountDialog())});
// The teacher app waits for sign-in. Practice, race and class links (handled above) never come here.
if (!PRACTICE_LINK && !/^#(race|class)=/.test(location.hash)){ const csInitApp = init; init = function(){ csGate(csInitApp); }; }
