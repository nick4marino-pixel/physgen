/* ---------- Class timer: a day's lesson structure as a projector countdown ----------
   Reads the teacher's own Lesson structure lines ("QOD (5 min)", "Notes 15 min", "Practice - 20 minutes") and shows
   one big countdown per part, with the whole period as a bar along the bottom. A line with no minutes is an open part
   that counts up. Nothing is added to the plan: the parts are only what the teacher wrote.
   When a part runs out the clock keeps going in red (+0:42) until the teacher moves on, unless "Move on by itself" is on.
   Keys: Space start/pause, → next part, ← back a part, + / − one minute, F full screen, Esc close. */
const CT_COLORS = ['#0a84ff', '#30d158', '#ff9f0a', '#bf5af2', '#ff375f', '#64d2ff', '#ffd60a', '#ac8e68'];
let CTM = null; // {title, parts:[{n, sec}], i, left, over, running, last, tick, lock, prevFocus}

// "QOD (5 min)" → {n:'QOD', sec:300}; "Exit ticket" → {n:'Exit ticket', sec:0}
function ctParse(text){
  return String(text || '').split(/\n/).map(l => l.replace(/^\s*(?:[-*•·]|\d+[.)])\s+/, '').trim()).filter(Boolean).map(l => {
    const m = /\(?\s*(\d+(?:\.\d+)?)\s*(?:-|–|to)?\s*(?:\d+(?:\.\d+)?\s*)?(?:min(?:ute)?s?|mins)\b\.?\s*\)?/i.exec(l);
    const sec = m ? Math.round(parseFloat(m[1]) * 60) : 0;
    const n = (m ? (l.slice(0, m.index) + ' ' + l.slice(m.index + m[0].length)) : l).replace(/\s*[:,–-]\s*$/, '').replace(/^\s*[:,–-]\s*/, '').replace(/\s+/g, ' ').trim() || 'Part';
    return {n, sec};
  }).slice(0, 12);
}
const ctFmt = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); };

function ctStyle(){
  if ($('#ct-style')) return;
  const st = document.createElement('style'); st.id = 'ct-style';
  st.textContent = `#ct-root{position:fixed;inset:0;z-index:2000;background:#14171c;color:#fff;display:flex;flex-direction:column;font-family:inherit;user-select:none}
#ct-root .ct-top{display:flex;align-items:center;gap:10px;padding:14px 20px;font-size:17px;color:rgba(255,255,255,.75)}
#ct-root .ct-top b{color:#fff;font-weight:600}
#ct-root .ct-grow{flex:1}
#ct-root .btn{min-height:44px;padding:9px 20px;border-radius:999px;font-size:16px;font-weight:600;background:rgba(255,255,255,.1);color:#fff;border:.5px solid rgba(255,255,255,.2)}
#ct-root .btn:hover{background:rgba(255,255,255,.18)}
#ct-root .btn.primary{background:#0a84ff;border-color:#0a84ff}
#ct-root .btn:focus-visible{outline:3px solid #64d2ff;outline-offset:2px}
#ct-root .ct-main{flex:1;display:flex;align-items:center;justify-content:center;gap:5vw;padding:0 4vw;min-height:0}
#ct-root .ct-ring{width:min(44vh,40vw);height:min(44vh,40vw);flex:none}
#ct-root .ct-ring circle{fill:none;stroke-width:9}
#ct-root .ct-side{min-width:0;max-width:46vw}
#ct-root .ct-now{font-size:clamp(28px,6vh,64px);font-weight:700;line-height:1.1;overflow-wrap:anywhere}
#ct-root .ct-time{font-size:clamp(72px,19vh,220px);font-weight:700;line-height:1;font-variant-numeric:tabular-nums;letter-spacing:-.02em;margin:1vh 0}
#ct-root .ct-time.over{color:#ff453a}
#ct-root .ct-next{font-size:clamp(18px,3.2vh,32px);color:rgba(255,255,255,.7)}
#ct-root .ct-bar{display:flex;gap:4px;margin:0 20px;height:clamp(34px,6vh,56px)}
#ct-root .ct-seg{position:relative;border-radius:8px;background:rgba(255,255,255,.1);overflow:hidden;min-width:0;cursor:pointer;border:0;padding:0;color:#fff}
#ct-root .ct-seg i{position:absolute;inset:0 auto 0 0;opacity:.85}
#ct-root .ct-seg span{position:relative;display:block;padding:0 10px;font-size:clamp(13px,2vh,18px);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:clamp(34px,6vh,56px);text-shadow:0 1px 2px rgba(0,0,0,.5)}
#ct-root .ct-seg.cur{outline:3px solid #fff;outline-offset:1px}
#ct-root .ct-foot{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:14px 20px 18px}
#ct-root .ct-foot label{display:flex;align-items:center;gap:6px;color:rgba(255,255,255,.8);font-size:15px}
#ct-root .ct-flash{animation:ctFlash 1s ease 3}
@keyframes ctFlash{50%{background:#3a1d1d}}
@media (prefers-reduced-motion:reduce){#ct-root .ct-flash{animation:none}}`;
  document.head.appendChild(st);
}

const ctOpts = () => { if (!isObj(S.ui.ct)) S.ui.ct = {auto:false, sound:true}; return S.ui.ct; };
const ctPartSec = p => p.sec || 0;

function classTimer(parts, title){
  parts = (parts || []).filter(p => p && p.n);
  if (!parts.length) return;
  ctClose(true); ctStyle();
  CTM = {title:title || 'Class timer', parts, i:0, left:ctPartSec(parts[0]), over:0, running:false, last:0, tick:null, lock:null, prevFocus:document.activeElement};
  const root = document.createElement('div'); root.id = 'ct-root'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', CTM.title);
  document.body.appendChild(root);
  document.addEventListener('keydown', ctKey, true);
  root.addEventListener('click', ctClick);
  root.addEventListener('change', e => { const o = ctOpts(); if (e.target.id === 'ct-auto') o.auto = e.target.checked; if (e.target.id === 'ct-sound') o.sound = e.target.checked; saveSoon(); });
  ctRender(true);
  const b = $('#ct-root [data-ct="go"]'); if (b) b.focus();
}

function ctRender(full){
  const root = $('#ct-root'); if (!root || !CTM) return;
  const P = CTM, p = P.parts[P.i], timed = p.sec > 0, color = CT_COLORS[P.i % CT_COLORS.length];
  const shown = timed ? (P.left > 0 ? P.left : P.over) : P.over, over = timed && P.left <= 0;
  const frac = timed ? Math.max(0, Math.min(1, P.left / p.sec)) : 1;
  const nxt = P.parts[P.i + 1];
  if (full){
    const o = ctOpts();
    const total = P.parts.reduce((a, q) => a + (q.sec || 0), 0);
    root.innerHTML = `<div class="ct-top"><b>${esc(P.title)}</b><span>· ${P.parts.length} part${P.parts.length === 1 ? '' : 's'}${total ? ' · ' + Math.round(total / 60) + ' min planned' : ''}</span><span class="ct-grow"></span>
      <button class="btn" data-ct="full" title="Full screen (F)">Full screen</button><button class="btn" data-ct="close" title="Close (Esc)">Close</button></div>
    <div class="ct-main"><svg class="ct-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" stroke="rgba(255,255,255,.12)"/><circle id="ct-arc" cx="50" cy="50" r="44" transform="rotate(-90 50 50)" stroke-linecap="round" pathLength="100"/></svg>
      <div class="ct-side"><div class="ct-now" id="ct-now"></div><div class="ct-time" id="ct-time" role="timer" aria-live="off"></div><div class="ct-next" id="ct-next"></div></div></div>
    <div class="ct-bar" id="ct-bar">${P.parts.map((q, i) => `<button class="ct-seg" data-ct="jump" data-i="${i}" style="flex:${Math.max(q.sec || 0, 180)} 1 0" title="${esc(q.n)}${q.sec ? ' · ' + ctFmt(q.sec) : ''}" aria-label="Go to ${esc(q.n)}"><i style="background:${CT_COLORS[i % CT_COLORS.length]}"></i><span>${esc(q.n)}</span></button>`).join('')}</div>
    <div class="ct-foot"><button class="btn" data-ct="prev" title="Back a part (←)">‹ Back</button><button class="btn primary" data-ct="go" id="ct-go" title="Start or pause (Space)"></button><button class="btn" data-ct="next" title="Next part (→)">Next ›</button>
      <button class="btn" data-ct="minus" title="One minute less (−)">−1 min</button><button class="btn" data-ct="plus" title="One minute more (+)">+1 min</button><span class="ct-grow"></span>
      <label><input type="checkbox" id="ct-auto"${o.auto ? ' checked' : ''}>Move on by itself</label><label><input type="checkbox" id="ct-sound"${o.sound ? ' checked' : ''}>Chime</label></div>`;
  }
  $('#ct-now').textContent = p.n;
  $('#ct-now').style.color = color;
  const t = $('#ct-time'); t.textContent = (over ? '+' : '') + ctFmt(shown); t.classList.toggle('over', over);
  t.setAttribute('aria-label', timed ? (over ? `${ctFmt(shown)} over` : `${ctFmt(shown)} left`) : `${ctFmt(shown)} so far`);
  $('#ct-next').textContent = nxt ? `Next: ${nxt.n}${nxt.sec ? ' (' + Math.round(nxt.sec / 60) + ' min)' : ''}` : 'Last part';
  const arc = $('#ct-arc'); arc.setAttribute('stroke', over ? '#ff453a' : color); arc.setAttribute('stroke-dasharray', `${(over ? 100 : frac * 100).toFixed(2)} 100`);
  $$('#ct-bar .ct-seg').forEach((s, i) => { const q = P.parts[i], done = i < P.i ? 1 : i > P.i ? 0 : (q.sec ? Math.min(1, 1 - Math.max(0, P.left) / q.sec) : 0);
    s.classList.toggle('cur', i === P.i); s.firstElementChild.style.width = (done * 100).toFixed(1) + '%'; s.setAttribute('aria-current', i === P.i ? 'step' : 'false'); });
  const go = $('#ct-go'); go.textContent = P.running ? 'Pause' : (P.last || P.over || (timed && P.left < p.sec)) ? 'Resume' : 'Start';
}

function ctTick(){
  if (!CTM || !CTM.running) return;
  const now = performance.now(), dt = (now - CTM.last) / 1000; CTM.last = now;
  const p = CTM.parts[CTM.i];
  if (p.sec > 0 && CTM.left > 0){
    CTM.left -= dt;
    if (CTM.left <= 0){ CTM.over = -CTM.left; CTM.left = 0; ctDing();
      if (ctOpts().auto && CTM.i < CTM.parts.length - 1){ ctGo(CTM.i + 1, true); return; }
      const r = $('#ct-root'); if (r){ r.classList.remove('ct-flash'); void r.offsetWidth; r.classList.add('ct-flash'); } }
  } else CTM.over += dt;
  ctRender(false);
}
function ctDing(){ if (!ctOpts().sound || typeof bdAudio !== 'function') return; try { const ctx = bdAudio(); if (!ctx) return; [784, 988, 1175].forEach((f, i) => bdTone(ctx, {f, t:i * 0.18, dur:0.35, vol:0.18})); } catch {} }
function ctRun(on){
  if (!CTM) return; CTM.running = on;
  clearInterval(CTM.tick); CTM.tick = null;
  if (on){ CTM.last = performance.now(); CTM.tick = setInterval(ctTick, 200); ctWake(true); }
  else ctWake(false);
  ctRender(false);
}
// keep the projector laptop awake while the timer runs
async function ctWake(on){
  try { if (on && !CTM.lock && navigator.wakeLock) CTM.lock = await navigator.wakeLock.request('screen');
    else if (!on && CTM && CTM.lock){ CTM.lock.release(); CTM.lock = null; } } catch {}
}
function ctGo(i, keepRunning){
  if (!CTM) return; i = Math.max(0, Math.min(CTM.parts.length - 1, i));
  CTM.i = i; CTM.left = ctPartSec(CTM.parts[i]); CTM.over = 0;
  if (keepRunning && CTM.running) CTM.last = performance.now();
  ctRender(false);
}
function ctAdd(min){
  if (!CTM) return; const p = CTM.parts[CTM.i];
  if (!p.sec){ toast('This part has no set time; it counts up', ''); return; }
  if (CTM.left <= 0 && min > 0){ CTM.left = min * 60 - CTM.over; CTM.over = 0; if (CTM.left <= 0){ CTM.over = -CTM.left; CTM.left = 0; } }
  else { CTM.left += min * 60; if (CTM.left <= 0){ CTM.over = 0; CTM.left = 0; } }
  ctRender(false);
}
function ctClose(quiet){
  if (!CTM) return; clearInterval(CTM.tick); if (CTM.lock) try { CTM.lock.release(); } catch {}
  document.removeEventListener('keydown', ctKey, true);
  const r = $('#ct-root'); if (r) r.remove();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  const pf = CTM.prevFocus; CTM = null; if (!quiet && pf && pf.focus) pf.focus();
}
function ctClick(e){
  const b = e.target.closest('[data-ct]'); if (!b || !CTM) return;
  const a = b.dataset.ct;
  if (a === 'go') ctRun(!CTM.running);
  else if (a === 'next') ctGo(CTM.i + 1, true);
  else if (a === 'prev') ctGo(CTM.i - 1, true);
  else if (a === 'jump') ctGo(+b.dataset.i, true);
  else if (a === 'plus') ctAdd(1);
  else if (a === 'minus') ctAdd(-1);
  else if (a === 'close') ctClose();
  else if (a === 'full') ctFull();
}
function ctFull(){ const el = $('#ct-root'); if (!el) return; if (document.fullscreenElement){ document.exitFullscreen().catch(() => {}); return; } if (el.requestFullscreen) el.requestFullscreen().catch(() => toast('Full screen isn’t available here', 'error')); }
function ctKey(e){
  if (!CTM || e.target.closest && e.target.closest('input[type=checkbox]') && e.key === ' ') return;
  const k = e.key; let used = true;
  if (k === ' ' || k === 'Spacebar'){ if (e.target.closest && e.target.closest('#ct-root .btn') && e.target.dataset.ct !== 'go') used = false; else ctRun(!CTM.running); }
  else if (k === 'ArrowRight' || k === 'PageDown') ctGo(CTM.i + 1, true);
  else if (k === 'ArrowLeft' || k === 'PageUp') ctGo(CTM.i - 1, true);
  else if (k === '+' || k === '=') ctAdd(1);
  else if (k === '-' || k === '_') ctAdd(-1);
  else if (k === 'f' || k === 'F') ctFull();
  else if (k === 'Escape'){ if (document.fullscreenElement) used = false; else ctClose(); }
  else if (k === 'Tab'){ const f = $$('#ct-root button, #ct-root input'); if (f.length){ const first = f[0], last = f[f.length - 1];
      if (!$('#ct-root').contains(document.activeElement)){ first.focus(); } else if (e.shiftKey && document.activeElement === first) last.focus(); else if (!e.shiftKey && document.activeElement === last) first.focus(); else used = false; } else used = false; }
  else used = false;
  if (used){ e.preventDefault(); e.stopPropagation(); }
}

// The parts a day starts with: its own Lesson structure, else its kind of day's structure
function ctDayText(s){
  const d = plBook().days[s] || {}; if (String(d.struct || '').trim()) return d.struct;
  const ty = plData().types.find(t => t.k === d.type); return ty ? ty.struct || '' : '';
}
async function ctOpen(s){
  const today = plISO(new Date()); s = s || today;
  const d = plBook().days[s] || {}, name = String(d.topic || '').trim() || String(plUnitOf(plBook(), s).u || '').trim();
  const title = (s === today ? 'Today' : PL_DOW[(plDate(s).getDay() + 6) % 7] + ' ' + plMD(s)) + (name ? ' · ' + name : '');
  let text = ctDayText(s);
  const parts = ctParse(text);
  if (parts.some(p => p.sec)) return classTimer(parts, title);
  // nothing timed yet: let the teacher type the parts (this doesn't change the plan)
  const start = text.trim() || (plData().types.find(t => t.k === 'lesson') || PL_TYPES0[0]).struct;
  const r = await modal({title:'Class timer',
    body:`<p class="help mt-0">${text.trim() ? 'This day’s lesson structure has no minutes in it yet.' : 'This day has no lesson structure yet.'} Type one part per line with its minutes, like <b>Notes (15 min)</b>. A line with no minutes counts up.</p>
      <textarea class="inp" id="ct-parts" rows="7" autofocus>${esc(start)}</textarea>`,
    actions:[{label:'Cancel', value:null}, {label:'Start the timer', kind:'primary', run:root => $('#ct-parts', root).value}]});
  if (r == null) return;
  const p2 = ctParse(r); if (!p2.length){ toast('Type at least one part', 'error'); return; }
  classTimer(p2, title);
}

Object.assign(ACT, {
  'ct-day':b => ctOpen(b.dataset.d),
  'ct-today':() => ctOpen(),
});
