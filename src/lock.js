/* ---------- Lock code: an escape-room style review ----------
   The teacher picks a unit and 3 to 5 calculation problems come from the bank with fresh numbers. Students solve them
   from a printed sheet (or the board); each right answer opens one lock on the board, and when every lock is open the
   padlock springs. Answers count within 2% (or the problem's own tolerance), like the practice pages.
   The last lock is kept in S.meta.lock {topic, n, qids, seed} so the printout and the board always match. */
const LK = {cur:null, show:-1, open:new Set(), prevFocus:null};
const lkPool = topic => S.bank.filter(q => (q.topic || 'General') === topic && gmFits(q, true) && q.type === 'numerical' && (q.parts || []).length === 1 && !((q.parts[0] || {}).kind && q.parts[0].kind !== 'calc'));
const lkTopics = () => gmTopics(true).map(([t]) => [t, lkPool(t).length]).filter(([, n]) => n >= 3);
function lkInst(L, i){
  const q = S.bank.find(x => x.id === L.qids[i]); if (!q) return null;
  try { const inst = instantiate(q, mulberry32(seedHash(L.seed + '|lock|' + i)), gmCfg()); inst.num = ''; inst.boxes = []; inst.partBoxes = null; inst.fillPage = false; inst.blank = null; return inst; } catch { return null; }
}
const lkNewSeed = () => Math.random().toString(36).slice(2, 10);
// A typed answer: 3.2e4, 3.2 x 10^4, 32,000 and −4.1 all read as numbers
function lkNum(s){
  s = String(s || '').trim().replace(/[−–]/g, '-').replace(/,/g, '').replace(/\s+/g, '');
  const m = /^([-+]?\d*\.?\d+)(?:(?:[x×*]10\^?|e)([-+]?\d+))?/i.exec(s);
  return m ? parseFloat(m[1]) * (m[2] != null ? Math.pow(10, +m[2]) : 1) : NaN;
}
function lkRight(p, x){
  if (!isFinite(x) || !p || !isFinite(p.value)) return false;
  if (typeof withinTol === 'function' && +p.tol > 0 && withinTol(p, x)) return true;
  const shown = parseFloat(String(p.plain || '').replace(/\s*×\s*10\^/, 'e'));
  return [p.value, shown].some(v => isFinite(v) && Math.abs(x - v) <= Math.max(Math.abs(v) * 0.02, 1e-9));
}
function lkUnits(p){ try { return p.units ? texWrap(texQty('', p.units)) : ''; } catch { return esc(p.units || ''); } }

async function lkSetup(){
  const ts = lkTopics();
  if (!ts.length){ toast('Your bank needs at least 3 short calculation problems in one unit for a lock', 'error'); return; }
  const last = S.meta.lock || {};
  const r = await modal({title:'Lock code',
    body:`<p class="help mt-0">Students solve a few calculation problems. Each right answer opens a lock on the board, and the last one springs the padlock. Print the problems for the class, then project the lock.</p>
      <div class="grid gap-3"><label class="fld"><span class="fld-l">Unit</span><select class="inp" id="lk-t">${ts.map(([t, n]) => `<option value="${esc(t)}"${t === last.topic ? ' selected' : ''}>${esc(t)} (${n})</option>`).join('')}</select></label>
      <label class="fld"><span class="fld-l">Locks</span><select class="inp" id="lk-n">${[3, 4, 5].map(n => `<option${n === (last.n || 4) ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>`,
    actions:[{label:'Cancel', value:null}].concat(last.qids ? [{label:'Open the last lock', value:'last'}] : []).concat([{label:'Make the lock', kind:'primary', run:root => ({topic:$('#lk-t', root).value, n:+$('#lk-n', root).value})}])});
  if (!r) return;
  if (r !== 'last'){
    const pool = lkPool(r.topic).slice(), rng = mulberry32(seedHash(lkNewSeed())), picks = [];
    // spread across the bank's heat levels, easiest first, so the first lock gets a class going
    const rank = {mild:0, medium:1, spicy:2};
    while (picks.length < r.n && pool.length) picks.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    picks.sort((a, b) => (rank[heatOf(a)] || 0) - (rank[heatOf(b)] || 0));
    S.meta.lock = {topic:r.topic, n:picks.length, qids:picks.map(q => q.id), seed:lkNewSeed()}; saveSoon();
  }
  lkOpen();
}

function lkStyle(){
  if ($('#lk-style')) return;
  const st = document.createElement('style'); st.id = 'lk-style';
  st.textContent = `#lk-root{position:fixed;inset:0;z-index:2000;background:#14171c;color:#fff;display:flex;flex-direction:column;overflow:auto}
#lk-root .lk-top{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:14px 20px}
#lk-root .lk-top h2{margin:0;font-size:20px;font-weight:700}
#lk-root .lk-grow{flex:1}
#lk-root .btn{min-height:42px;padding:8px 18px;border-radius:999px;font-size:15.5px;font-weight:600;background:rgba(255,255,255,.1);color:#fff;border:.5px solid rgba(255,255,255,.2)}
#lk-root .btn:hover{background:rgba(255,255,255,.18)}
#lk-root .btn.primary{background:#0a84ff;border-color:#0a84ff}
#lk-root .btn:focus-visible,#lk-root input:focus-visible{outline:3px solid #64d2ff;outline-offset:2px}
#lk-root .lk-pad{display:flex;flex-direction:column;align-items:center;gap:6px;padding:1vh 0 2vh}
#lk-root .lk-pad svg{width:min(20vh,160px);height:auto}
#lk-root .lk-shackle{transition:transform .7s cubic-bezier(.2,1.6,.4,1);transform-origin:74px 52px}
#lk-root.done .lk-shackle{transform:translateY(-16px) rotate(28deg)}
#lk-root .lk-msg{font-size:clamp(20px,3.4vh,34px);font-weight:700;min-height:1.3em}
#lk-root.done .lk-msg{color:#30d158}
#lk-root .lk-dials{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;padding:0 20px 20px}
#lk-root .lk-d{background:rgba(255,255,255,.07);border:2px solid rgba(255,255,255,.14);border-radius:20px;padding:16px;display:grid;gap:10px;align-content:start}
#lk-root .lk-d.ok{border-color:#30d158;background:rgba(48,209,88,.14)}
#lk-root .lk-d.no{animation:lkShake .4s}
@keyframes lkShake{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
#lk-root .lk-dh{display:flex;align-items:center;gap:8px;font-size:22px;font-weight:700}
#lk-root .lk-dh .lk-ic{font-size:22px}
#lk-root .lk-in{display:flex;gap:8px;align-items:center}
#lk-root .lk-in input{flex:1;min-width:0;font-size:26px;font-weight:700;padding:8px 12px;border-radius:12px;border:2px solid rgba(255,255,255,.25);background:rgba(0,0,0,.3);color:#fff;font-variant-numeric:tabular-nums}
#lk-root .lk-u{font-size:20px;color:rgba(255,255,255,.8)}
#lk-root .lk-u .tx{white-space:nowrap}
#lk-root .lk-say{min-height:1.3em;font-size:15px;color:rgba(255,255,255,.75)}
#lk-root .lk-d.ok .lk-say{color:#30d158;font-weight:600}
#lk-root .lk-q{margin:0 20px 20px}
#lk-root .lk-q .gp-card{max-width:1100px;margin:0 auto}
@media (prefers-reduced-motion:reduce){#lk-root .lk-shackle{transition:none}#lk-root .lk-d.no{animation:none}}
#print-root .lk-sheet h2{margin:0 0 .2em;font-size:1.35em}
#print-root .lk-sheet .lk-sub{margin:0 0 1em;color:#333}
#print-root .lk-sheet section{break-inside:avoid;margin:0 0 1.2em;padding-bottom:.8em;border-bottom:1px solid #999}
#print-root .lk-sheet h3{margin:0 0 .3em;font-size:1.1em}
#print-root .lk-sheet .lk-line{margin-top:5.5em;font-weight:600}
#print-root .lk-sheet .lk-key{margin-top:.5em;font-weight:700}
#print-root .lk-sheet .q-num,#print-root .lk-sheet .q-pts{display:none}`;
  document.head.appendChild(st);
}

function lkOpen(){
  const L = S.meta.lock; if (!L || !L.qids || !L.qids.length) return lkSetup();
  lkClose(true); lkStyle();
  LK.cur = L; LK.show = -1; LK.open = new Set(); LK.prevFocus = document.activeElement;
  LK.insts = L.qids.map((_, i) => lkInst(L, i));
  if (LK.insts.some(x => !x)){ toast('A problem in this lock is no longer in your bank. Make a new lock.', 'error'); delete S.meta.lock; saveSoon(); return lkSetup(); }
  const root = document.createElement('div'); root.id = 'lk-root'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Lock code');
  document.body.appendChild(root);
  root.addEventListener('click', lkClick);
  root.addEventListener('keydown', e => { const t = e.target; if (e.key === 'Enter' && t.matches('input[data-lk]')){ e.preventDefault(); lkCheck(+t.dataset.lk); } });
  document.addEventListener('keydown', lkKey, true);
  lkRender();
  const f = $('#lk-root input[data-lk]'); if (f) f.focus();
}
function lkRender(){
  const root = $('#lk-root'); if (!root || !LK.cur) return;
  const L = LK.cur, n = LK.insts.length, all = LK.open.size === n;
  root.classList.toggle('done', all);
  const cfg = gmCfg();
  root.innerHTML = `<div class="lk-top"><h2>Lock code · ${esc(L.topic)}</h2><span class="lk-grow"></span>
      <button class="btn" data-lk-a="print">Print the problems</button><button class="btn" data-lk-a="key">Print the key</button><button class="btn" data-lk-a="new">New numbers</button><button class="btn" data-lk-a="setup">Other unit…</button><button class="btn" data-lk-a="full">Full screen</button><button class="btn" data-lk-a="close">Close</button></div>
    <div class="lk-pad"><svg viewBox="0 0 120 130" aria-hidden="true"><path class="lk-shackle" d="M34 58V38a26 26 0 0 1 52 0v20" fill="none" stroke="${all ? '#30d158' : '#c7c7cc'}" stroke-width="12" stroke-linecap="round"/><rect x="14" y="56" width="92" height="68" rx="14" fill="${all ? '#30d158' : '#ff9f0a'}"/><circle cx="60" cy="84" r="9" fill="#14171c"/><rect x="56" y="88" width="8" height="18" rx="3" fill="#14171c"/></svg>
      <div class="lk-msg" role="status">${all ? 'Unlocked!' : `${LK.open.size} of ${n} locks open`}</div></div>
    <div class="lk-dials">${LK.insts.map((inst, i) => { const p = inst.parts[0], ok = LK.open.has(i);
      return `<div class="lk-d${ok ? ' ok' : ''}" data-d="${i}"><div class="lk-dh"><span class="lk-ic" aria-hidden="true">${ok ? '🔓' : '🔒'}</span>Lock ${i + 1}<span class="lk-grow"></span><button class="btn" data-lk-a="show" data-i="${i}" aria-pressed="${LK.show === i}">${LK.show === i ? 'Hide' : 'Problem'}</button></div>
        <div class="lk-in"><input data-lk="${i}" inputmode="decimal" autocomplete="off" aria-label="Answer for lock ${i + 1}"${ok ? ` value="${esc(p.plain || p.display || '')}" disabled` : ''}><span class="lk-u">${lkUnits(p)}</span></div>
        <div class="lk-say" id="lk-say-${i}">${ok ? 'Open' : 'Type the answer, then press Enter'}</div></div>`; }).join('')}</div>
    ${LK.show >= 0 ? `<div class="lk-q"><div class="gp-card">${paperOpen(cfg, 'gp-paper', null)}${questionHTML(LK.insts[LK.show], cfg, 'exam')}</div></div></div>` : ''}`;
}
function lkCheck(i){
  const inp = $(`#lk-root input[data-lk="${i}"]`); if (!inp || !LK.cur) return;
  const p = LK.insts[i].parts[0], x = lkNum(inp.value), say = $('#lk-say-' + i), card = inp.closest('.lk-d');
  if (!isFinite(x)){ say.textContent = 'Type a number'; return; }
  if (lkRight(p, x)){
    LK.open.add(i); lkSound(LK.open.size === LK.insts.length ? 'win' : 'right'); lkRender();
    const nx = $$('#lk-root input[data-lk]:not([disabled])')[0]; if (nx) nx.focus(); else { const b = $('#lk-root [data-lk-a="new"]'); if (b) b.focus(); }
  } else { say.textContent = 'Not yet. Check the work and try again.'; card.classList.remove('no'); void card.offsetWidth; card.classList.add('no'); lkSound('wrong'); inp.select(); }
}
function lkSound(kind){ if (typeof bdAudio !== 'function') return; try { const ctx = bdAudio(); if (!ctx) return;
  if (kind === 'right') [660, 880].forEach((f, i) => bdTone(ctx, {f, t:i * 0.1, dur:0.18, vol:0.16}));
  else if (kind === 'win') [523, 659, 784, 1047, 1319].forEach((f, i) => bdTone(ctx, {f, t:i * 0.11, dur:0.3, vol:0.16}));
  else bdTone(ctx, {f:200, type:'square', t:0, dur:0.2, vol:0.06}); } catch {} }
function lkPrint(key){
  const L = LK.cur || S.meta.lock; if (!L) return; lkStyle();
  const insts = L.qids.map((_, i) => lkInst(L, i)).filter(Boolean), cfg = gmCfg();
  const rows = insts.map((inst, i) => { const p = inst.parts[0];
    return `<section><h3>Lock ${i + 1}</h3>${questionHTML(inst, cfg, 'exam')}${key ? `<div class="lk-key">Code: ${texWrap(texQty(p.display, p.units))}</div>` : `<div class="lk-line">Lock ${i + 1} code: ______________ ${lkUnits(p)}</div>`}</section>`; }).join('');
  doPrint(`<div class="paper lk-sheet" style="${typeof rlPaperVars === 'function' ? rlPaperVars() : ''}"><h2>${esc(L.topic)}: lock code${key ? ' · answer key' : ''}</h2><p class="lk-sub">${key ? 'Answers within 2% open each lock.' : 'Name ____________________  Solve each problem. Your answer is the code for that lock. Show your work.'}</p>${rows}</div>`, [], `${L.topic} lock code${key ? ' answer key' : ''}`);
}
function lkClick(e){
  const b = e.target.closest('[data-lk-a]'); if (!b) return; const a = b.dataset.lkA;
  if (a === 'close') lkClose();
  else if (a === 'print') lkPrint(false);
  else if (a === 'key') lkPrint(true);
  else if (a === 'show'){ const i = +b.dataset.i; LK.show = LK.show === i ? -1 : i; lkRender(); const q = $('#lk-root .lk-q'); if (q) q.scrollIntoView({behavior:'smooth', block:'nearest'}); }
  else if (a === 'new'){ S.meta.lock.seed = lkNewSeed(); saveSoon(); lkOpen(); toast('New numbers. Print the problems again for this class.', 'success'); }
  else if (a === 'setup'){ lkClose(true); lkSetup(); }
  else if (a === 'full'){ const el = $('#lk-root'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }
}
function lkKey(e){
  if (!LK.cur) return;
  if (e.key === 'Escape'){ if (document.fullscreenElement || $('#modal-root .mback')) return; e.preventDefault(); e.stopPropagation(); lkClose(); }
  else if (e.key === 'Tab'){ const f = $$('#lk-root button, #lk-root input:not([disabled])'); if (!f.length) return; const first = f[0], last = f[f.length - 1];
    if (!$('#lk-root').contains(document.activeElement)){ e.preventDefault(); first.focus(); } else if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); } }
}
function lkClose(quiet){
  document.removeEventListener('keydown', lkKey, true);
  const r = $('#lk-root'); if (r) r.remove();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  const pf = LK.prevFocus; LK.cur = null; LK.prevFocus = null; if (!quiet && pf && pf.focus) pf.focus();
}
Object.assign(ACT, {'lk-new':() => lkSetup()});
