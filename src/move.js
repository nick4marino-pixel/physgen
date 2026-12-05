/* ---------- Moving to the EZA address ----------
   EZA Physics used to live at nick4marino-pixel.github.io/physgen and now lives at website.eza-physics.workers.dev/physgen.
   A browser keeps saved work separately for each address, so the old address offers "Move my work": it opens the new address in a
   new tab and hands over everything this browser saved there (the physgen-data database and localStorage) with postMessage.
   Each side only talks to the other's exact origin. Students' class links keep working on the old address with their progress. */
const PG_OLD_ORIGIN = 'https://nick4marino-pixel.github.io';
const PG_NEW_SITE = 'https://website.eza-physics.workers.dev/physgen/';
const PG_NEW_ORIGIN = new URL(PG_NEW_SITE).origin;
const PG_MOVED_KEY = 'pg-moved-to';
const pgOnOld = () => location.origin === PG_OLD_ORIGIN;

function pgMoveOverlay(html){
  let el = document.getElementById('pg-move-root');
  if (!el){ el = document.createElement('div'); el.id = 'pg-move-root'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'pg-move-h'); document.body.appendChild(el); }
  el.innerHTML = `<div class="pgm-card">${ezaLogoSVG(30)}${html}</div>`;
  return el;
}

// New address, opened by the old one's "Move my work" button: take the work, save it here, then start the app normally
function pgMoveTake(){
  if (location.hash !== '#pg-move' || !window.opener || location.origin !== PG_NEW_ORIGIN) return false;
  const opener = window.opener, finish = () => { location.replace(location.pathname + location.search); };
  const say = (h, p, btns) => { const el = pgMoveOverlay(`<h1 id="pg-move-h">${h}</h1><p>${p}</p>${btns || ''}`); return el; };
  say('Bringing your work over…', 'Keep the other tab open for a moment.');
  const put = async d => {
    const db = await idbOpenData();
    await new Promise((res, rej) => { const tx = db.transaction(['kv', 'snaps'], 'readwrite'), kv = tx.objectStore('kv'), sn = tx.objectStore('snaps');
      kv.clear(); (d.kv || []).forEach(([k, v]) => kv.put(v, k)); (d.snaps || []).forEach(([k, v]) => sn.put(v, k));
      tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); });
    db.close();
    Object.entries(d.ls || {}).forEach(([k, v]) => { if (k !== PG_MOVED_KEY) try { localStorage.setItem(k, v); } catch {} });
  };
  const take = async d => {
    try { await put(d); opener.postMessage({pgMove:'done', n:(d.kv || []).length}, PG_OLD_ORIGIN);
      say('Your work is here', 'Everything from the old address is saved at this one. Use this address from now on.', '<div class="pgm-btns"><button class="pgm-go" id="pgm-open">Open EZA Physics</button></div>');
      document.getElementById('pgm-open').onclick = finish;
    } catch (e){ opener.postMessage({pgMove:'error', msg:String(e && e.message || e)}, PG_OLD_ORIGIN);
      say('That didn’t work', 'Nothing was lost: your work is still at the old address. Try again, or use Backup there and restore the file here.', '<div class="pgm-btns"><button class="pgm-go" id="pgm-open">Open EZA Physics</button></div>');
      document.getElementById('pgm-open').onclick = finish; }
  };
  window.addEventListener('message', async e => {
    if (e.origin !== PG_OLD_ORIGIN || e.source !== opener || !e.data || e.data.pgMove !== 'data') return;
    const d = e.data, has = await pgHasWork();
    if (!has){ take(d); return; }
    say('This address already has work', 'This browser already saved work at the new address. Replace it with your work from the old address?',
      '<div class="pgm-btns"><button class="pgm-go" id="pgm-yes">Replace it</button><button id="pgm-no">Keep what’s here</button></div>');
    document.getElementById('pgm-yes').onclick = () => take(d);
    document.getElementById('pgm-no').onclick = () => { opener.postMessage({pgMove:'error', msg:'kept'}, PG_OLD_ORIGIN); finish(); };
  });
  opener.postMessage({pgMove:'ready'}, PG_OLD_ORIGIN);
  return true;
}
async function pgHasWork(){
  try { const db = await idbOpenData(); const n = await new Promise(res => { const r = db.transaction('kv').objectStore('kv').count(); r.onsuccess = () => res(r.result); r.onerror = () => res(0); }); db.close(); if (n) return true; } catch {}
  try { return lsKeys().length > 0; } catch { return false; }
}

// Old address: gather everything this browser saved here and send it to the new tab
async function pgMoveGive(btn){
  const w = window.open(PG_NEW_SITE + '#pg-move', 'eza-physics-move');
  if (!w){ toast('Your browser blocked the new tab. Allow pop-ups for this site and try again.', 'error'); return; }
  btn.disabled = true; btn.textContent = 'Moving…';
  let sent = false;
  const gather = async () => {
    const d = {pgMove:'data', kv:[], snaps:[], ls:{}};
    if (DB.db){ d.kv = await idbAll('kv'); try { d.snaps = await idbAll('snaps'); } catch {} }
    else d.kv = Object.entries(DB.mem);
    try { for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); d.ls[k] = localStorage.getItem(k); } } catch {}
    return d;
  };
  const done = (ok, msg) => { window.removeEventListener('message', on); btn.disabled = false;
    if (ok){ try { localStorage.setItem(PG_MOVED_KEY, JSON.stringify({to:PG_NEW_SITE, at:new Date().toISOString()})); } catch {} pgMoveBanner(); toast('Your work moved to the new address. Use that one from now on.', 'success'); }
    else { btn.textContent = 'Move my work there'; if (msg !== 'kept') toast('The move didn’t finish. Your work is still here.', 'error'); } };
  const on = async e => {
    if (e.origin !== PG_NEW_ORIGIN || e.source !== w || !e.data) return;
    if (e.data.pgMove === 'ready' && !sent){ sent = true; try { w.postMessage(await gather(), PG_NEW_ORIGIN); } catch (err){ done(false, String(err)); } }
    else if (e.data.pgMove === 'done') done(true);
    else if (e.data.pgMove === 'error') done(false, e.data.msg);
  };
  window.addEventListener('message', on);
  setTimeout(() => { if (!sent) done(false, 'timeout'); }, 60000);
}

// The banner on the old address (teachers only: class and practice links never run the teacher app)
function pgMoveBanner(){
  if (!pgOnOld()) return;
  let moved = null; try { moved = JSON.parse(localStorage.getItem(PG_MOVED_KEY) || 'null'); } catch {}
  let el = document.getElementById('pg-move-banner');
  if (!el){ el = document.createElement('div'); el.id = 'pg-move-banner'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'New address');
    const h = document.querySelector('header.sticky'); if (h) h.after(el); else document.body.prepend(el); }
  el.innerHTML = moved
    ? `<span><b>Your work moved to EZA Physics’ new address.</b> Use that one from now on. Students’ old class links still work here.</span><a class="pgm-go" href="${PG_NEW_SITE}">Open the new address</a><button class="pgm-again">Move again</button>`
    : `<span><b>EZA Physics has a new address:</b> ${PG_NEW_SITE.replace(/^https:\/\//, '')}. Move your work there in one step. Students’ old class links keep working.</span><button class="pgm-go pgm-move">Move my work there</button>`;
  const b = el.querySelector('.pgm-move, .pgm-again'); if (b) b.onclick = () => pgMoveGive(b);
}

// Start-up (this file is joined in just before the app's own start, storageInit().then(init)): the new tab taking over saved work
// waits for it instead of starting the app, and the old address shows its banner.
if (pgMoveTake()) storageInit = () => new Promise(() => {});
else pgMoveBanner();
