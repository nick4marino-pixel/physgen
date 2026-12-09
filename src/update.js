/* ---------- A newer version is ready ----------
   A tab left open all day keeps running the version it loaded, so fixes published since then don't show until it reloads.
   Now and then (and when the tab comes back into view) this fetches the page again and compares its Content-Security-Policy,
   which lists a hash of every script, with this page's own. When they differ, a note with a Reload button stays at the bottom
   until it's used or closed. Reload saves first. Nothing is sent anywhere: it only reads the page's own address. */
const UPD = {at:0, shown:false, off:false};
const updPolicy = html => { const m = /<meta http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html || ''); return m ? m[1] : ''; };
async function updCheck(){
  if (UPD.shown || UPD.off || document.visibilityState !== 'visible' || !/^https?:$/.test(location.protocol)) return;
  if (/^#(practice|race|class)=/.test(location.hash)) return; // student pages
  const mine = (document.querySelector('meta[http-equiv="Content-Security-Policy"]') || {}).content || '';
  if (!mine || Date.now() - UPD.at < 10 * 60e3) return;
  UPD.at = Date.now();
  let html = ''; try { const r = await fetch(location.origin + location.pathname, {cache:'no-store'}); if (r.ok) html = await r.text(); } catch { return; }
  const now = updPolicy(html); if (!now || now === mine) return;
  UPD.shown = true;
  const tr = $('#toast-root'); if (!tr) return;
  const el = document.createElement('div'); el.className = 'toast has-act'; el.setAttribute('role', 'status');
  el.innerHTML = '<span>An update to EZA Physics is ready.</span><button type="button" class="toast-act">Reload</button><button type="button" class="toast-act" aria-label="Not now" title="Not now">×</button>';
  const [go, no] = $$('button', el);
  go.addEventListener('click', () => { try { saveOnLeave(); } catch {} setTimeout(() => location.reload(), 150); });
  no.addEventListener('click', () => { el.remove(); UPD.off = true; });
  tr.appendChild(el);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') updCheck(); });
setTimeout(function tick(){ updCheck(); setTimeout(tick, 15 * 60e3); }, 2 * 60e3);
