/* ---------- Challenger round: one student answers against the whole class ----------
   Every question, the class writes an answer first (whiteboards or paper). Then the challenger answers out loud,
   with three lifelines for the whole turn: poll the class, ask two classmates, or go with the class's answer.
   Nobody is knocked out: a challenger who misses sits back down and a new one steps up, and the class keeps
   playing every question. Scores: challengers vs the class, plus the best streak. Nothing is saved. */
const CH_LIFE = [['poll', 'Poll the class', 'Hands up for each answer, then the challenger decides.'], ['two', 'Ask two classmates', 'The challenger picks two classmates to explain their thinking.'], ['class', 'Go with the class', 'The challenger takes the answer most of the class wrote.']];
const CH = {g:null};
const chPool = topic => S.bank.filter(q => (q.topic || 'General') === topic && gmFits(q, true) && q.type !== 'short-answer');
function chInst(P, i){
  const q = S.bank.find(x => x.id === P.qids[i]); if (!q) return null;
  try { const inst = instantiate(q, mulberry32(seedHash(P.seed + '|ch|' + i)), gmCfg()); inst.num = ''; inst.boxes = []; inst.partBoxes = null; inst.fillPage = false; inst.blank = null; return inst; } catch { return null; }
}
async function chSetup(){
  const ts = gmTopics(true).map(([t]) => [t, chPool(t).length]).filter(([, n]) => n >= 4);
  if (!ts.length){ toast('Your bank needs at least 4 short questions in one unit', 'error'); return; }
  const last = S.meta.chal || {};
  const r = await modal({title:'Challenger round',
    body:`<p class="help mt-0">One student, the challenger, answers against the whole class. The class writes every answer too. A challenger who misses sits down and someone new steps up, so nobody is out.</p>
      <div class="grid gap-3"><label class="fld"><span class="fld-l">Unit</span><select class="inp" id="ch-t">${ts.map(([t, n]) => `<option value="${esc(t)}"${t === last.topic ? ' selected' : ''}>${esc(t)} (${n})</option>`).join('')}</select></label>
      <label class="fld"><span class="fld-l">Questions</span><select class="inp" id="ch-n">${[6, 8, 10, 12, 15].map(n => `<option${n === (last.n || 10) ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="fld"><span class="fld-l">First challenger (optional)</span><input class="inp" id="ch-who" maxlength="40" placeholder="A name, or leave blank"></label></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Start', kind:'primary', run:root => ({topic:$('#ch-t', root).value, n:+$('#ch-n', root).value, who:$('#ch-who', root).value.trim()})}]});
  if (!r) return;
  S.meta.chal = {topic:r.topic, n:r.n}; saveSoon();
  const pool = chPool(r.topic).slice(), seed = Math.random().toString(36).slice(2, 10), rng = mulberry32(seedHash(seed)), qids = [];
  const rank = {mild:0, medium:1, spicy:2};
  while (qids.length < r.n && pool.length) qids.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  qids.sort((a, b) => (rank[heatOf(a)] || 0) - (rank[heatOf(b)] || 0)); // warm up, then harder
  chOpen({topic:r.topic, qids:qids.map(q => q.id), seed, i:0, who:r.who || 'Challenger 1', nth:1, streak:0, best:{n:0, who:''}, chal:0, cls:0, life:new Set(), stage:'ask', clsGot:null, inst:null});
}
function chStyle(){
  if ($('#ch-style')) return;
  const st = document.createElement('style'); st.id = 'ch-style';
  st.textContent = `#ch-root{position:fixed;inset:0;z-index:2000;background:#14171c;color:#fff;display:flex;flex-direction:column;overflow:auto}
#ch-root .ch-top{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:14px 20px}
#ch-root .ch-top h2{margin:0;font-size:19px;font-weight:700}
#ch-root .ch-grow{flex:1}
#ch-root .btn{min-height:44px;padding:9px 20px;border-radius:999px;font-size:16px;font-weight:600;background:rgba(255,255,255,.1);color:#fff;border:.5px solid rgba(255,255,255,.2)}
#ch-root .btn:hover{background:rgba(255,255,255,.18)}
#ch-root .btn.primary{background:#0a84ff;border-color:#0a84ff}
#ch-root .btn.good{background:#248a3d;border-color:#30d158}
#ch-root .btn.bad{background:#8e2622;border-color:#ff453a}
#ch-root .btn[aria-pressed="true"]{background:#30d158;border-color:#30d158;color:#06210f}
#ch-root .btn:focus-visible,#ch-root input:focus-visible{outline:3px solid #64d2ff;outline-offset:2px}
#ch-root .ch-score{display:grid;grid-template-columns:1fr auto 1fr;gap:16px;align-items:center;padding:4px 20px 12px}
#ch-root .ch-side{display:grid;gap:2px;padding:12px 18px;border-radius:18px;background:rgba(255,255,255,.07)}
#ch-root .ch-side.me{border:2px solid #ff9f0a}
#ch-root .ch-side.cls{border:2px solid #0a84ff;text-align:right}
#ch-root .ch-lbl{font-size:14px;color:rgba(255,255,255,.7);text-transform:uppercase;letter-spacing:.05em}
#ch-root .ch-name{font-size:clamp(22px,3.4vh,34px);font-weight:700;overflow-wrap:anywhere}
#ch-root .ch-pts{font-size:clamp(30px,5vh,52px);font-weight:800;font-variant-numeric:tabular-nums;line-height:1}
#ch-root .ch-vs{font-size:22px;font-weight:800;color:rgba(255,255,255,.5)}
#ch-root .ch-life{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;padding:0 20px 12px}
#ch-root .ch-life .btn[disabled]{opacity:.35;text-decoration:line-through}
#ch-root .ch-tip{text-align:center;font-size:clamp(17px,2.6vh,24px);color:#ffd60a;min-height:1.3em;padding:0 20px 10px}
#ch-root .ch-q{padding:0 20px}
#ch-root .ch-q .gp-card{max-width:1150px;margin:0 auto}
#ch-root .ch-ans{max-width:1150px;margin:14px auto 0}
#ch-root .ch-act{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:12px;padding:18px 20px 22px}
#ch-root .ch-act input{font-size:18px;padding:9px 14px;border-radius:12px;border:2px solid rgba(255,255,255,.25);background:rgba(0,0,0,.3);color:#fff}
#ch-root .ch-end{text-align:center;padding:6vh 20px;display:grid;gap:14px;justify-items:center}
#ch-root .ch-end h3{margin:0;font-size:clamp(34px,7vh,64px)}
#ch-root .ch-end p{margin:0;font-size:clamp(18px,3vh,28px);color:rgba(255,255,255,.8)}`;
  document.head.appendChild(st);
}
function chOpen(P){
  chClose(true); chStyle(); CH.g = P; CH.prevFocus = document.activeElement;
  const root = document.createElement('div'); root.id = 'ch-root'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Challenger round');
  document.body.appendChild(root); root.addEventListener('click', chClick);
  document.addEventListener('keydown', chKey, true);
  chLoad(); chRender();
}
function chLoad(){ const P = CH.g; P.inst = chInst(P, P.i); P.stage = 'ask'; P.clsGot = null; P.tip = ''; if (!P.inst && P.i < P.qids.length){ P.i++; chLoad(); } }
function chRender(){
  const root = $('#ch-root'), P = CH.g; if (!root || !P) return;
  const n = P.qids.length, cfg = gmCfg();
  const top = `<div class="ch-top"><h2>Challenger round · ${esc(P.topic)}</h2><span class="ch-grow"></span>${P.i < n ? `<span>Question ${P.i + 1} of ${n}</span>` : ''}<button class="btn" data-ch="full">Full screen</button><button class="btn" data-ch="close">Close</button></div>`;
  const score = `<div class="ch-score"><div class="ch-side me"><span class="ch-lbl">Challenger${P.streak ? ` · streak ${P.streak}` : ''}</span><span class="ch-name">${esc(P.who)}</span><span class="ch-pts">${P.chal}</span></div><span class="ch-vs">vs</span><div class="ch-side cls"><span class="ch-lbl">The class</span><span class="ch-name">Everyone</span><span class="ch-pts">${P.cls}</span></div></div>`;
  if (P.i >= n){
    const win = P.chal === P.cls ? 'It’s a tie' : P.chal > P.cls ? 'The challengers win' : 'The class wins';
    root.innerHTML = top + score + `<div class="ch-end"><h3>${win}</h3>${P.best.n ? `<p>Best streak: ${esc(P.best.who)}, ${P.best.n} in a row</p>` : ''}<p>${P.nth} challenger${P.nth === 1 ? '' : 's'} stepped up.</p><div class="ch-act"><button class="btn primary" data-ch="again">Play again with new numbers</button><button class="btn" data-ch="close">Done</button></div></div>`;
    const b = $('#ch-root [data-ch="again"]'); if (b) b.focus(); return;
  }
  const life = `<div class="ch-life" role="group" aria-label="Lifelines for this challenger">${CH_LIFE.map(([k, l, d]) => `<button class="btn" data-ch="life" data-k="${k}" title="${esc(d)}"${P.life.has(k) || P.stage !== 'ask' ? ' disabled' : ''}>${esc(l)}</button>`).join('')}</div>`;
  const tip = `<div class="ch-tip" role="status">${esc(P.tip || (P.stage === 'ask' ? 'Class: write your answer. Challenger: answer out loud.' : ''))}</div>`;
  const q = `<div class="ch-q"><div class="gp-card">${paperOpen(cfg, 'gp-paper', null)}${questionHTML(P.inst, cfg, 'exam')}</div></div>${P.stage !== 'ask' ? `<div class="ch-ans">${gpAnswerHTML(P.inst)}</div>` : ''}</div>`;
  let act;
  if (P.stage === 'ask') act = `<button class="btn primary" data-ch="reveal">Show answer <kbd>Space</kbd></button>`;
  else if (P.stage === 'judge') act = `<span>Did the challenger get it?</span><button class="btn good" data-ch="right">Right <kbd>R</kbd></button><button class="btn bad" data-ch="miss">Missed <kbd>M</kbd></button><span style="width:16px"></span><button class="btn" data-ch="cls" aria-pressed="${P.clsGot === true}">Most of the class got it <kbd>C</kbd></button>`;
  else if (P.stage === 'swap') act = `<span>${esc(P.who)} sits down. Who steps up?</span><input id="ch-next-who" maxlength="40" placeholder="Challenger ${P.nth + 1}" aria-label="Next challenger’s name"><button class="btn primary" data-ch="next">Next question <kbd>Enter</kbd></button>`;
  else act = `<button class="btn primary" data-ch="next">${P.i + 1 >= n ? 'See the result' : 'Next question'} <kbd>Enter</kbd></button>`;
  root.innerHTML = top + score + life + tip + q + `<div class="ch-act">${act}</div>`;
  const f = $('#ch-next-who') || $('#ch-root .ch-act .btn.primary') || $('#ch-root .ch-act .btn'); if (f) f.focus({preventScroll:true});
}
function chSound(k){ if (typeof bdAudio !== 'function') return; try { const ctx = bdAudio(); if (!ctx) return;
  if (k === 'right') [660, 880, 1320].forEach((f, i) => bdTone(ctx, {f, t:i * 0.1, dur:0.2, vol:0.15}));
  else if (k === 'miss') bdTone(ctx, {f:220, type:'triangle', t:0, dur:0.4, vol:0.15});
  else if (k === 'life') bdTone(ctx, {f:523, t:0, dur:0.15, vol:0.12}); } catch {} }
function chJudge(right){
  const P = CH.g; if (!P || P.stage !== 'judge') return;
  if (P.clsGot) P.cls++;
  if (right){ P.chal++; P.streak++; if (P.streak > P.best.n) P.best = {n:P.streak, who:P.who}; P.stage = 'done'; P.tip = P.streak > 1 ? `${P.who}: ${P.streak} in a row!` : `${P.who} got it!`; chSound('right'); }
  else { P.stage = 'swap'; P.tip = 'Nice try. A new challenger takes the seat, with fresh lifelines.'; chSound('miss'); }
  chRender();
}
function chNext(){
  const P = CH.g; if (!P) return;
  if (P.stage === 'swap'){ const v = ($('#ch-next-who') || {}).value; P.nth++; P.who = String(v || '').trim() || `Challenger ${P.nth}`; P.streak = 0; P.life = new Set(); }
  P.i++; if (P.i < P.qids.length) chLoad(); else chSound('right');
  chRender();
}
function chClick(e){
  const b = e.target.closest('[data-ch]'); const P = CH.g; if (!b || !P) return; const a = b.dataset.ch;
  if (a === 'close') chClose();
  else if (a === 'full'){ const el = $('#ch-root'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }
  else if (a === 'reveal'){ P.stage = 'judge'; P.tip = ''; chRender(); }
  else if (a === 'right') chJudge(true);
  else if (a === 'miss') chJudge(false);
  else if (a === 'cls'){ P.clsGot = !P.clsGot; chRender(); }
  else if (a === 'next') chNext();
  else if (a === 'life'){ const L = CH_LIFE.find(x => x[0] === b.dataset.k); if (!L || P.life.has(L[0])) return; P.life.add(L[0]); P.tip = L[2]; chSound('life'); chRender(); }
  else if (a === 'again') chOpen(Object.assign({}, P, {seed:Math.random().toString(36).slice(2, 10), i:0, who:'Challenger 1', nth:1, streak:0, best:{n:0, who:''}, chal:0, cls:0, life:new Set(), stage:'ask', clsGot:null}));
}
function chKey(e){
  const P = CH.g; if (!P) return;
  const typing = e.target && e.target.matches && e.target.matches('input');
  const k = e.key; let used = true;
  if (k === 'Escape'){ if (document.fullscreenElement) used = false; else chClose(); }
  else if (k === 'Tab'){ const f = $$('#ch-root button:not([disabled]), #ch-root input'); used = false; if (f.length){ const first = f[0], last = f[f.length - 1];
    if (!$('#ch-root').contains(document.activeElement)){ first.focus(); used = true; } else if (e.shiftKey && document.activeElement === first){ last.focus(); used = true; } else if (!e.shiftKey && document.activeElement === last){ first.focus(); used = true; } } }
  else if (k === 'Enter' && (P.stage === 'done' || P.stage === 'swap')) chNext();
  else if (typing) used = false;
  else if (k === ' ' && P.stage === 'ask'){ P.stage = 'judge'; chRender(); }
  else if ((k === 'r' || k === 'R') && P.stage === 'judge') chJudge(true);
  else if ((k === 'm' || k === 'M') && P.stage === 'judge') chJudge(false);
  else if ((k === 'c' || k === 'C') && P.stage === 'judge'){ P.clsGot = !P.clsGot; chRender(); }
  else used = false;
  if (used){ e.preventDefault(); e.stopPropagation(); }
}
function chClose(quiet){
  document.removeEventListener('keydown', chKey, true);
  const r = $('#ch-root'); if (r) r.remove();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  const pf = CH.prevFocus; CH.g = null; CH.prevFocus = null; if (!quiet && pf && pf.focus) pf.focus();
}
Object.assign(ACT, {'ch-new':() => chSetup()});
