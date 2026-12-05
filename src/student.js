/* ---------- The light student page, student.html: only what students need, for slow Chromebooks and spotty Wi-Fi ----------
   build.py makes it from the core region, the STUDENT-START..STUDENT-END pieces of practice.js and bus.js, and this file. No teacher code.
   It opens class links (#class=…) and study links (#class=…!w=…). Built-in problems come from bank/<unit>.json, one file per unit, and only
   the files the link names (bf) are loaded. student-sw.js keeps the page and those files, so a hub opens again offline.
   A short link's settings come from the teacher's sheet; the last copy is kept on this device, so the hub opens at once and offline.
   Anything this page can't open goes to the full app (index.html), which runs every link. */
const clone = o => JSON.parse(JSON.stringify(o));
const PG_BUILD = '__PG_BUILD__'; // build.py puts the build's version here (and in student-sw.js), so a new version replaces the cached one
(function(){
  const rootEl = document.getElementById('pr-root');
  const st = document.createElement('style'); st.textContent = PRACTICE_CSS + '\n' + HUB_CSS; document.head.appendChild(st);
  const msg = (t, p) => { rootEl.innerHTML = `<main class="pr-card"><b>${t}</b><p>${p}</p></main>`; };
  const full = () => location.replace('./' + location.hash); // index.html runs every kind of link
  const offline = () => typeof navigator.onLine === 'boolean' && !navigator.onLine;
  const h = location.hash;
  if (!/^#class=./.test(h)){ if (/^#\w+=/.test(h)) return full(); msg('Open your class link.', 'Your teacher posts it in Google Classroom.'); return; }
  const h0 = h.slice(7), wi = h0.indexOf('!w='), hc = wi < 0 ? h0 : h0.slice(0, wi), hw = wi < 0 ? '' : h0.slice(wi + 3);
  const bankURL = s => 'bank/' + encodeURIComponent(s) + '.json?v=' + PG_BUILD;
  // A short link (#class=@id~script): the settings live in the teacher's sheet. Use this device's last copy at once, and check for a newer one.
  const MK = 'physgen-light-link:' + hc.slice(0, 120);
  const keep = c => { try { localStorage.setItem(MK, c); } catch {} };
  async function linkCode(){
    if (!/^@/.test(hc)) return hc;
    let saved = ''; try { saved = localStorage.getItem(MK) || ''; } catch {}
    if (saved){ setTimeout(() => plOpen(hc).then(c => { if (c && c !== saved){ keep(c); newer(); } }).catch(() => {}), 2500); return saved; }
    const c = await plOpen(hc, rootEl); keep(c); return c;
  }
  // the teacher changed the hub since this device's copy: offer the new one (never in the middle of a problem)
  function newer(){ if (document.querySelector('.hb-newer')) return; const b = document.createElement('div'); b.className = 'pr-hint hb-newer'; b.setAttribute('role', 'status');
    b.innerHTML = '<b>Your teacher updated the study hub.</b> <button type="button" class="pr-btn">Show the new version</button>'; b.querySelector('button').onclick = () => location.reload(); rootEl.prepend(b); }
  // Built-in problems: one bank file per unit. A file that can't be fetched leaves its problems out, and then the full app opens the link instead.
  // miss: a file the site doesn't have (404). net: a file that couldn't be fetched (no Wi-Fi, or it dropped).
  async function loadBank(slugs){
    const cat = new Map(); let miss = 0, net = 0, pre = null; try { pre = window.__pgPre ? await window.__pgPre : null; } catch {} // started in <head> (student-head.js)
    const get = s => window.__pgGet(bankURL(s)).then(r => r.ok ? r.json() : (r.status === 404 ? 'miss' : 'net'), () => 'net');
    await Promise.all(slugs.map(s => (pre && pre[s] ? pre[s] : Promise.resolve(null)).then(j => j || get(s)).catch(() => 'net').then(j => {
      if (j === 'net'){ net++; return; } if (!j || !Array.isArray(j.q)){ miss++; return; } j.q.forEach(q => { if (q && q.id != null) cat.set(String(q.id), q); }); })));
    return {cat, miss, net};
  }
  const needsBank = d => (d.items || []).some(x => typeof x === 'string' || x === 0 || (pracObj(x) && pracObj(x['~'])));
  // files a link names (bf); a link without them names its units, whose files have the same names
  const filesOf = (d, units) => Array.isArray(d.bf) ? d.bf.map(String) : (units || []).map(u => bankSlug(u));
  (async () => {
    let m;
    try { m = await unpackPractice(await linkCode()); } catch { if (/^@/.test(hc) && offline()) msg('You’re offline.', 'Connect to the internet once to open this class link. After that it opens without Wi-Fi.'); else msg('This class link is incomplete.', 'Ask your teacher for the link again. If it came through email, the link may have been cut off.'); return; }
    if (!m || m.k !== 'hub'){ msg('This class link is incomplete.', 'Ask your teacher for the link again.'); return; }
    let w = null; if (hw) try { w = await unpackPractice(hw); if (!w || typeof w !== 'object') w = null; } catch {}
    const files = [...new Set(filesOf(m, (m.u || []).map(x => Array.isArray(x) ? x[0] : '')).concat(w ? filesOf(w, []) : []))].filter(Boolean);
    const want = needsBank(m) || (w && needsBank(w)), B = want ? await loadBank(files) : {cat:new Map(), miss:0, net:0};
    // no Wi-Fi (or it dropped) and this unit isn't on this device yet: say so, with a button to try again
    if (B.net || B.miss && offline()){ msg(offline() ? 'You’re offline.' : 'The Wi-Fi dropped.', 'Connect to the internet to open this unit once. After that it opens without Wi-Fi. <button type="button" class="pr-btn" data-retry>Try again</button>'); const b = rootEl.querySelector('[data-retry]'); if (b) b.onclick = () => location.reload(); return; }
    if (B.miss) return full(); // this site has no file for a unit the link names (a link from another version of EZA Physics): the full app opens it
    PRAC_CAT = B.cat; PRAC_CODES = null; PRAC_BASE.clear();
    document.title = (m.cn ? m.cn + ' · ' : '') + (m.title || 'Study hub');
    const n0 = (m.items || []).length; m.items = practiceResolve(m, true); delete m.r;
    // a problem the files don't have (a link made by another version of PhysGen): the full app opens it the same way it always has
    if (want && m.items.some(x => !x)) return full();
    if (typeof m.rt === 'string' && /^~[\w-]+$/.test(m.rt)) m.rt = 'https://script.google.com/macros/s/' + m.rt.slice(1) + '/exec';
    if (n0 && !m.items.some(Boolean)){ msg('The problems in this link aren’t in this version of EZA Physics.', 'Ask your teacher for a new link.'); return; }
    if (w){ w.items = practiceResolve(w, true); delete w.r; w.id = pgCertCode(hw, 'w', '', 0); m.w = w; }
    rootEl.innerHTML = ''; classRun(m, rootEl);
    saveForOffline(files.filter(() => want));
  })();
  // Offline: the service worker keeps this page and the bank files it fetches. The files this first visit fetched before the worker
  // started are handed to it to keep. Only this page registers it, and its scope is "student", so the teacher's app is never cached.
  function saveForOffline(files){
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    setTimeout(() => {
      navigator.serviceWorker.register('student-sw.js', {scope:'./student'}).then(() => navigator.serviceWorker.ready)
        .then(r => { if (r.active) r.active.postMessage({keep:files.map(bankURL).concat('student.html')}); }).catch(() => {});
    }, 1500);
  }
})();
