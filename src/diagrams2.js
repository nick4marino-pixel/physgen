/* ===== Diagram studio, round 2: questions that use a diagram, numbers that move parts, force tools, levels,
   circuits, attached ropes, AI drawing, photo tracing, projector play, and automatic descriptions ===== */
Object.assign(DGI, {
  play:'<path d="M8 5.5v13l10.5-6.5z"/>',
  pause:'<path d="M8 5v14M16 5v14"/>',
  wand:'<path d="M4 20 15 9"/><path d="m14 4 1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/><path d="m19 11 .6 1.2 1.2.6-1.2.6L19 14.6l-.6-1.2-1.2-.6 1.2-.6z"/>',
  bolt:'<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  check:'<path d="m5 12.5 4.5 4.5L19 7"/>',
  photo:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-8 8"/>',
  tidy:'<path d="M4 6h16M4 12h10M4 18h13"/>',
});
const dgAiOn = () => { try { const c = aiCfg(); return c.provider !== 'off' && (!!c.key || !!(window.claude && typeof window.claude.use === 'function')); } catch { return false; } };
const dgPlural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ---------- 1. Which questions use this diagram ---------- */
function dgOpenQuestion(id){
  dgSketchFlush(); dgCommit(); dgMenuClose();
  S.ui.drawId = ''; S.ui.drawBack = ''; DG.sel = []; saveSoon();
  setWs('bank'); selectQ(id); renderBank();
}
async function dgUsesDialog(id){
  const d = DRAW_LIB[id]; if (!d) return; const uses = dgUses(id);
  const r = await modal({title:`Questions using “${esc(d.name)}”`, body:`<div class="grid gap-1">${uses.map(q => `<button class="dgu-row" data-q="${esc(q.id)}"><b>${esc(q.title)}</b><span>${esc(q.topic || '')}</span></button>`).join('') || '<p class="help">None yet.</p>'}</div><p class="help" style="margin:10px 0 0">Edits to the diagram show up on every one of these.</p>`,
    onOpen:root => $$('.dgu-row', root).forEach(b => b.onclick = () => { root.dataset.pick = b.dataset.q; const c = $('.mbox [data-mi="0"]'); if (c) c.click(); }),
    actions:[{label:'Close', value:null, run:root => root.dataset.pick || null}]});
  if (r) dgOpenQuestion(r);
}
// The first edit to a diagram that questions use: say so, and offer to keep the questions' version as it was
function dgUsedWarn(d, before){
  if (DG.hist.length) return; const uses = dgUses(d.id); if (!uses.length) return;
  toast(`This diagram is on ${dgPlural(uses.length, 'question')}. Your edits show there too.`, '', {label:'Edit a copy instead', run:() => {
    const now = new Date().toISOString(), cur = clone(d), old = JSON.parse(before);
    const copy = Object.assign(cur, {id:dgId(), name:d.name + ' (edited)', created:now, updated:now, starter:false});
    Object.keys(d).forEach(k => delete d[k]); Object.assign(d, old, {updated:now});
    S.diagrams.push(copy); drawSync(); S.dirty = true; saveSoon(); dgOpen(copy.id);
    toast(`The questions keep the old picture. You’re editing “${copy.name}”.`, 'success'); }});
}

/* ---------- 2. Five versions side by side ---------- */
function dgCtxFor(q, roll){
  try { const r = rollScope(q, rngFor('dg-prev', q.id, roll), new Set()); const fmt = Object.create(null); Object.keys(r.words || {}).forEach(n => { fmt[n] = () => r.words[n]; }); return {scope:r.scope, dec:r.dec, fmt, errors:[]}; } catch { return null; }
}
function dgStrip(){
  const box = $('#dg-strip'), d = dgCur(); if (!box || !d) return;
  const q = DG.prevQ && S.bank.find(x => x.id === DG.prevQ);
  if (!DG.strip || !q){ box.hidden = true; return; }
  box.hidden = false;
  box.innerHTML = `<span class="dg-strip-h">5 versions<small>Click one to edit with its numbers</small></span>` + [0, 1, 2, 3, 4].map(i => { const roll = DG.prevRoll + i, ctx = Object.assign(dgCtxFor(q, roll) || {}, DG.lvl ? {level:{key:DG.lvl}} : {});
    return `<button class="dg-strip-v${i === 0 ? ' on' : ''}" data-act="dg-strip-pick" data-r="${roll}" aria-label="Version ${LETTERS[i]}">${drawingSVG(d, ctx, 'key').replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true"')}<span>${LETTERS[i]}</span></button>`; }).join('');
}

/* ---------- 3, 5, 10. Forces: colors by type, the checker, Tidy ---------- */
const DG_FCOL = [[/^(Fg|Fw|W|w|mg|Fgrav|weight|gravity)$/i, '#dc2626', 'Gravity'], [/^(FN|N|Fn|normal)$/, '#1d4ed8', 'Normal'], [/^(Ff|f|fk|fs|Ffr|Ffk|Ffs|friction)$/, '#d97706', 'Friction'], [/^(T|FT|T\d|Tension|tension)$/, '#059669', 'Tension'],
  [/^(Fa|FA|Fapp|Fp|Fpush|Fpull|applied)$/i, '#7c3aed', 'Applied'], [/^(Fair|Fd|Fdrag|Fr|air|drag)$/i, '#64748b', 'Air'], [/^(Fs|Fsp|Fspring|Fel)$/, '#0891b2', 'Spring'], [/^(Fe|FE|Felec|Fq)$/, '#db2777', 'Electric'], [/^(Fb|FB|Fmag)$/, '#4338ca', 'Magnetic']];
function dgForceColor(label){ const k = String(label || '').replace(/[{}\s_\\]/g, ''); const m = DG_FCOL.find(([re]) => re.test(k)); return m ? m[1] : null; }
function dgColorForces(d, quiet){
  let n = 0; (d.els || []).forEach(e => { if (e.t !== 'vector') return; const c = dgForceColor(e.label); if (c && e.stroke !== c){ e.stroke = c; n++; } });
  if (!quiet) toast(n ? `Colored ${dgPlural(n, 'force')}: gravity red, normal blue, friction orange, tension green, applied purple` : 'Every force already has its color. Name forces like F_g, F_N, F_f or T to color them.');
  return n;
}
function dgVecVal(v, ctx){ // a vector as numbers: [x, y] with up positive, in the question's units when the length follows a variable
  const h = drawVecHead(v, ctx), len = drawExpr(v.lenExpr, ctx, null), m = len != null ? Math.abs(len) : h[2];
  return [m * Math.cos(h[3]), m * Math.sin(h[3]), m, h];
}
function dgForceCheck(vs, ctx){
  const vals = vs.map(v => dgVecVal(v, ctx)), sx = vals.reduce((a, v) => a + v[0], 0), sy = vals.reduce((a, v) => a + v[1], 0);
  const net = Math.hypot(sx, sy), big = Math.max(...vals.map(v => v[2]), 1e-9), units = vs.every(v => v.lenExpr && drawExpr(v.lenExpr, ctx, null) != null);
  return {sx, sy, net, big, ang:Math.atan2(sy, sx) * 180 / Math.PI, balanced:net <= big * 0.03, units};
}
function dgForceHTML(vs, ctx){
  const r = dgForceCheck(vs, ctx), fix = vs.filter(v => !v.lenExpr && !v.angExpr && !v.to && !v.lock).pop();
  const mag = r.units ? `${+r.net.toPrecision(3)}` : `${Math.round(r.net / r.big * 100)}% of the biggest arrow`;
  return `<div class="dg-fc ${r.balanced ? 'ok' : 'off'} wide" role="status">${dgI(r.balanced ? 'check' : 'forces', 16)}<div><b>${r.balanced ? 'Balanced' : 'Not balanced'}</b><span>${r.balanced ? `The ${dgPlural(vs.length, 'force')} add to zero, so the object stays at rest or moves at a constant velocity.` : `Net force: ${mag}, pointing ${drawDir(r.ang)}.`}</span></div></div>
    ${r.balanced ? '' : `<button class="btn sm wide" data-act="dg-fc-net">${dgI('plus', 14)} Draw the net force arrow</button>${fix ? `<button class="btn sm wide" data-act="dg-fc-fix" data-id="${esc(fix.id)}">${dgI('wand', 14)} Balance it by changing ${esc(drawPlain(fix.label, ctx) || 'the last arrow')}</button>` : ''}`}
    <button class="btn sm wide" data-act="dg-fcolor">${dgI('sparkle', 14)} Color forces by type</button>`;
}
function dgTidy(){
  const d = dgCur(); if (!d) return; const g = +d.grid || 10; let n = 0;
  const set = (el, k, v) => { if (el[k] !== v && isFinite(v)){ el[k] = v; n++; } }, sn = v => Math.round(+v / g) * g;
  const objs = d.els.filter(e => ['rect', 'cart', 'ellipse', 'dot', 'charge', 'pulley'].includes(e.t) && !e.hidden);
  d.els.filter(e => !e.lock && !e.hidden).forEach(el => {
    if (el.t === 'vector'){
      if (!el.from){ const c = objs.map(o => dgCenter(o)).find(c => Math.hypot(c[0] - el.x, c[1] - el.y) < Math.max(12, g)); if (c){ set(el, 'x', DR(c[0])); set(el, 'y', DR(c[1])); } }
      if (!el.angExpr && !el.to) set(el, 'ang', ((Math.round(+el.ang / 5) * 5) % 360 + 360) % 360);
      if (!el.lenExpr && !el.to) set(el, 'len', Math.max(5, Math.round(+el.len / 5) * 5));
      return; }
    if (DRAW_TWO.includes(el.t)){
      const dx = el.x2 - el.x1, dy = el.y2 - el.y1, a = Math.abs(Math.atan2(dy, dx) * 180 / Math.PI);
      if (a < 6 || a > 174) set(el, 'y2', el.y1); else if (Math.abs(a - 90) < 6) set(el, 'x2', el.x1);
      return; }
    if (['x', 'y'].every(k => el[k] != null && el[k] !== '') && !['text', 'field', 'traj', 'optics', 'image'].includes(el.t)){ set(el, 'x', sn(el.x)); set(el, 'y', sn(el.y)); }
  });
  // tails that nearly meet become one point, and text lines that nearly line up share a baseline
  const vs = d.els.filter(e => e.t === 'vector' && !e.from && !e.lock);
  vs.forEach((a, i) => vs.slice(i + 1).forEach(b => { if (Math.hypot(a.x - b.x, a.y - b.y) < 8 && (a.x !== b.x || a.y !== b.y)){ b.x = a.x; b.y = a.y; n++; } }));
  const tx = d.els.filter(e => e.t === 'text' && !e.lock); tx.forEach((a, i) => tx.slice(i + 1).forEach(b => { if (Math.abs(a.y - b.y) < 5 && a.y !== b.y){ b.y = a.y; n++; } }));
  if (S.meta.dgFcol) n += dgColorForces(d, true);
  dgCommit(); dgCanvas(); dgPanel();
  toast(n ? `Tidied ${dgPlural(n, 'thing')}. Ctrl+Z undoes it.` : 'Already tidy');
}

/* ---------- 4. Class levels: parts only some levels see ---------- */
function dgLvlSelectHTML(){
  if (COURSE_LEVELS.length < 2) return '';
  return `<label class="dge-lvlw" title="See the diagram the way one class level gets it">${dgI('eye', 14)}<select class="dge-lvl" aria-label="Show the diagram as a class level sees it"><option value="">Every level</option>${COURSE_LEVELS.map(([k, n]) => `<option value="${esc(k)}"${DG.lvl === k ? ' selected' : ''}>${esc(n)} view</option>`).join('')}</select></label>`;
}
function dgLvlChips(el){
  if (COURSE_LEVELS.length < 2) return '';
  const on = k => levelHas(el.levels, {key:k}), all = !Array.isArray(el.levels) || !el.levels.length;
  const hasVar = /\{[^}]+\}/.test(String(el.label || el.text || ''));
  return `<div class="dg-f wide"><span>Class levels that see it</span><div class="dgp-row">${COURSE_LEVELS.map(([k, n]) => `<button class="dgp-chip${on(k) ? ' on' : ''}" data-act="dg-elvl" data-k="${esc(k)}" aria-pressed="${on(k)}">${esc(n)}</button>`).join('')}</div></div>
    <p class="help m-0 wide">${all ? 'Every level sees it.' : 'Only the highlighted levels see it. Use “Every level” at the top to check each one.'}</p>
    ${hasVar && COURSE_LEVELS.some(([k]) => isApKey(k)) && COURSE_LEVELS.some(([k]) => !isApKey(k)) ? `<button class="btn sm wide" data-act="dg-lvl-split">${dgI('copy', 14)} Numbers for ${esc(COURSE_LEVELS.filter(([k]) => !isApKey(k)).map(x => x[1]).join(' and '))}, symbols for AP</button>` : ''}`;
}
function dgSymbolsOnly(s){ return String(s || '').replace(/\{=?\s*([^}:]+?)\s*(?::\d+)?\}\s*(?:[a-zA-Zμ°Ω/²³·^\-]+(?:\/[a-zA-Z²³^0-9]+)?)?/g, (m, k) => k.replace(/\s+/g, '')); }

/* ---------- 6. Circuit solver ---------- */
const DG_CIRC = ['battery', 'resistor', 'switch', 'line', 'bulb', 'meter', 'capacitor', 'diode'];
function dgCircVal(el, ctx, unit){
  const k = unit === 'V' ? 'volts' : 'ohms';
  if (el[k] !== '' && el[k] != null && isFinite(+el[k])) return +el[k];
  const m = /(-?\d*\.?\d+)\s*(k|m|M)?\s*(Ω|ohms?|V\b|volts?)/i.exec(drawPlain(el.label, ctx));
  if (!m || (unit === 'V') !== /^v/i.test(m[3])) return null;
  return +m[1] * ({k:1e3, M:1e6, m:1e-3}[m[2]] || 1);
}
function dgTerms(el){ // a part's two connection points
  if (DRAW_TWO.includes(el.t)) return [[+el.x1, +el.y1], [+el.x2, +el.y2]];
  const r = +el.r || 15, a = (+el.rot || 0) * Math.PI / 180; return [[el.x - r * Math.cos(a), +el.y + r * Math.sin(a)], [+el.x + r * Math.cos(a), el.y - r * Math.sin(a)]];
}
function dgCircuit(d, ctx){
  const parts = (d.els || []).filter(e => !e.hidden && DG_CIRC.includes(e.t) && !(e.t === 'line' && (e.a0 || e.a1)));
  if (!parts.some(e => e.t === 'battery')) return {err:'Add a battery to solve the circuit.'};
  const pts = [], par = [], find = i => par[i] === i ? i : (par[i] = find(par[i])), uni = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
  const T = parts.map(el => dgTerms(el).map(p => { pts.push(p); par.push(par.length); return pts.length - 1; }));
  const tol = 8;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) <= tol) uni(i, j);
  parts.forEach((el, pi) => { if (el.t !== 'line') return; const [a, b] = dgTerms(el); pts.forEach((p, i) => { if (skSegDist(p, a, b) <= tol * 0.75) uni(i, T[pi][0]); }); });
  const meterKind = el => /^v/i.test(el.letter || 'V') ? 'V' : 'A', wire = el => el.t === 'line' || el.t === 'diode' || (el.t === 'switch' && el.closed);
  parts.forEach((el, pi) => { if (wire(el)) uni(T[pi][0], T[pi][1]); });
  const roots = [...new Set(pts.map((_, i) => find(i)))], idx = new Map(roots.map((r, i) => [r, i])), N = i => idx.get(find(i));
  const bat = parts.find(e => e.t === 'battery'), gnd = N(T[parts.indexOf(bat)][1]);
  const R = [], V = [], miss = [];
  parts.forEach((el, pi) => {
    const a = N(T[pi][0]), b = N(T[pi][1]);
    if (el.t === 'resistor' || el.t === 'bulb'){ const r = dgCircVal(el, ctx, 'R') ?? (el.t === 'bulb' ? 10 : null); if (r == null){ miss.push(el); return; } R.push({el, a, b, r:Math.max(1e-6, r), guess:el.t === 'bulb' && dgCircVal(el, ctx, 'R') == null}); }
    else if (el.t === 'battery'){ const v = dgCircVal(el, ctx, 'V'); if (v == null){ miss.push(el); return; } V.push({el, a, b, v}); }
    else if (el.t === 'meter' && meterKind(el) === 'A') V.push({el, a, b, v:0, am:true});
  });
  if (miss.length) return {err:`Give ${miss.length === 1 ? 'this part' : 'these parts'} a value first: ${miss.map(e => DG_NAMES[e.t]).join(', ')}. Type it in the panel, or in the label like “6 Ω” or “12 V”.`, miss};
  const nN = roots.length, map = i => i === gnd ? -1 : i < gnd ? i : i - 1, n = nN - 1, m = V.length, size = n + m;
  const A = Array.from({length:size}, () => new Array(size + 1).fill(0));
  R.forEach(({a, b, r}) => { const g = 1 / r, ia = map(a), ib = map(b); if (ia >= 0) A[ia][ia] += g; if (ib >= 0) A[ib][ib] += g; if (ia >= 0 && ib >= 0){ A[ia][ib] -= g; A[ib][ia] -= g; } });
  V.forEach(({a, b, v}, k) => { const ia = map(a), ib = map(b), row = n + k; if (ia >= 0){ A[ia][row] += 1; A[row][ia] += 1; } if (ib >= 0){ A[ib][row] -= 1; A[row][ib] -= 1; } A[row][size] = v; });
  for (let i = 0; i < size; i++) A[i][i] += 1e-12; // keeps floating parts from making it unsolvable
  for (let c = 0; c < size; c++){ let p = c; for (let r = c + 1; r < size; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]];
    if (Math.abs(A[c][c]) < 1e-14) return {err:'A battery or ammeter is shorted out, so the current would be endless. Check the wires.'};
    for (let r = 0; r < size; r++){ if (r === c) continue; const f = A[r][c] / A[c][c]; if (f) for (let k = c; k <= size; k++) A[r][k] -= f * A[c][k]; } }
  const x = A.map((row, i) => row[size] / row[i]), volt = i => { const j = map(i); return j < 0 ? 0 : x[j]; };
  const out = [];
  R.forEach(({el, a, b, r, guess}) => { const dv = volt(a) - volt(b); out.push({el, I:Math.abs(dv / r), V:Math.abs(dv), r, guess}); });
  V.forEach(({el, am}, k) => { out.push({el, I:Math.abs(x[n + k]), V:am ? 0 : Math.abs(V[k].v), am}); });
  parts.filter(e => e.t === 'meter' && meterKind(e) === 'V').forEach(el => { const pi = parts.indexOf(el); out.push({el, V:Math.abs(volt(N(T[pi][0])) - volt(N(T[pi][1]))), vm:true}); });
  const open = R.every(o => o.I < 1e-9) && out.filter(o => o.el.t === 'battery').every(o => o.I < 1e-9);
  return {out, open};
}
const dgSig = v => { const a = Math.abs(v); return a === 0 ? '0' : String(+v.toPrecision(a >= 100 ? 3 : 2)); };
function dgCircuitHTML(d){
  const r = dgCircuit(d, dgPreviewCtx(d));
  if (r.err) return `<p class="help m-0 wide">${esc(r.err)}</p><button class="btn sm wide" data-act="dg-circ-snap">${dgI('magnet', 14)} Connect loose wire ends</button>`;
  const name = o => esc(drawPlain(o.el.label, dgPreviewCtx(d)) || DG_NAMES[o.el.t]);
  const rows = r.out.map(o => o.vm ? `<tr><td>${name(o)}</td><td colspan="2">reads ${dgSig(o.V)} V</td></tr>` : o.am ? `<tr><td>${name(o)}</td><td colspan="2">reads ${dgSig(o.I)} A</td></tr>` : `<tr><td>${name(o)}${o.guess ? '<small> (10 Ω assumed)</small>' : ''}</td><td>${dgSig(o.I)} A</td><td>${dgSig(o.V)} V</td></tr>`).join('');
  return `${r.open ? '<p class="help m-0 wide">The circuit is open: no current flows. Close a switch or connect the wires.</p>' : ''}<table class="dg-ct wide"><thead><tr><th>Part</th><th>Current</th><th>Voltage</th></tr></thead><tbody>${rows}</tbody></table>
    ${d.els.some(e => e.t === 'meter') ? `<button class="btn sm wide" data-act="dg-circ-fill">${dgI('edit', 14)} Write the readings on the meters</button>` : ''}
    <button class="btn sm wide" data-act="dg-circ-q">${dgI('link', 14)} Make a question from it</button>
    <button class="btn sm wide" data-act="dg-circ-snap">${dgI('magnet', 14)} Connect loose wire ends</button>`;
}
function dgCircSnap(){
  const d = dgCur(), parts = d.els.filter(e => DG_CIRC.includes(e.t) && !e.hidden), terms = parts.flatMap(el => dgTerms(el).map(p => ({el, p})));
  let n = 0;
  parts.filter(e => e.t === 'line' && !e.lock).forEach(w => ['1', '2'].forEach(k => {
    const p = [+w['x' + k], +w['y' + k]], others = terms.filter(t => t.el !== w);
    if (others.some(t => Math.hypot(t.p[0] - p[0], t.p[1] - p[1]) <= 8)) return;
    let best = null, bd = 22; others.forEach(t => { const dd = Math.hypot(t.p[0] - p[0], t.p[1] - p[1]); if (dd < bd){ bd = dd; best = t.p; } });
    if (best){ w['x' + k] = DR(best[0]); w['y' + k] = DR(best[1]); n++; } }));
  dgCommit(); dgCanvas(); dgPanel(); toast(n ? `Connected ${dgPlural(n, 'loose end')}` : 'No loose ends close to a part. Drag a wire end onto a part’s end to connect it.');
}

/* ---------- 7. Ropes, wires and force arrows stay attached when parts move ---------- */
function dgTies(orig){
  const d = dgCur(), moved = new Set(orig.map(o => o.id)), ties = [];
  const hosts = orig.filter(o => !['field', 'image', 'axes', 'bfield', 'traj', 'optics', 'text', 'wave', 'poly', 'pen'].includes(o.t) && !DRAW_TWO.includes(o.t) && o.t !== 'vector');
  if (!hosts.length) return ties;
  const near = (o, p, pad) => { if (DRAW_R.includes(o.t)) return Math.hypot(p[0] - o.x, p[1] - o.y) <= (+o.r || 10) + pad; const b = drawBox(o); return p[0] >= b.x - pad && p[0] <= b.x + b.w + pad && p[1] >= b.y - pad && p[1] <= b.y + b.h + pad; };
  d.els.forEach(el => {
    if (moved.has(el.id) || el.lock) return;
    if (['rope', 'line', 'spring'].includes(el.t)) ['1', '2'].forEach(k => { const p = [+el['x' + k], +el['y' + k]]; if (hosts.some(o => near(o, p, 4))) ties.push({id:el.id, k, x:p[0], y:p[1]}); });
    else if (el.t === 'vector' && !el.from){ const p = [+el.x, +el.y]; if (hosts.some(o => o.t !== 'incline' && o.t !== 'ground' && near(o, p, 2))) ties.push({id:el.id, k:'', x:p[0], y:p[1]}); }
  });
  return ties;
}
function dgTieMove(ties, dx, dy){ (ties || []).forEach(t => { const el = dgEl(t.id); if (!el) return; el['x' + t.k] = DR(t.x + dx); el['y' + t.k] = DR(t.y + dy); }); }

/* ---------- Panel extras ---------- */
function dgPanelExtra(d, s, sec){
  let h = '';
  const ctx = dgCtx(d), selV = s.filter(e => e.t === 'vector'), allV = d.els.filter(e => e.t === 'vector' && !e.hidden);
  const vs = selV.length ? selV : !s.length && allV.length >= 2 ? allV : [];
  if (vs.length) h += sec('Force check', `<p class="help m-0 wide">${selV.length ? `Adding the ${dgPlural(vs.length, 'selected arrow')}.` : 'Adding every arrow. Select some to check just those.'}</p>` + dgForceHTML(vs, ctx));
  const circ = d.els.some(e => e.t === 'battery') && (!s.length || s.some(e => DG_CIRC.includes(e.t)));
  if (circ) h += sec('Circuit', dgCircuitHTML(d));
  return h;
}

/* ---------- 9. Trace a photo ---------- */
function dgTraceHTML(el){
  const ai = dgAiOn() && /^data:image\//.test(el.src || '');
  return el.traced ? `<button class="btn sm wide primary" data-act="dg-trace-done">${dgI('check', 14)} Done tracing: remove the picture</button>`
    : `<button class="btn sm wide" data-act="dg-trace">${dgI('edit', 14)} Trace over it by hand</button>${ai ? `<button class="btn sm wide" data-act="dg-trace-ai">${dgI('wand', 14)} Let AI trace it into parts</button>` : ''}`;
}
function dgTraceStart(el){ el.op = 0.35; el.lock = true; el.traced = true; DG.sel = []; DG.tool = 'sketch'; dgCommit(); dgToolbar(); dgCanvas(); dgPanel(); toast('Sketch over the picture. PhysGen turns your strokes into clean parts. Select the picture when you’re done to remove it.'); }
async function dgPhotoNew(){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => { const f = inp.files[0]; if (!f) return; const src = await readImage(f), d = dgCur();
    const im = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
    const ar = im ? im.width / im.height : 1.4, w = Math.min(d.w - 40, (d.h - 40) * ar), hh = w / ar;
    const el = {id:elId(), t:'image', src, x:DR((d.w - w) / 2), y:DR((d.h - hh) / 2), w:DR(w), h:DR(hh)}; d.els.unshift(el); DG.sel = [el.id]; dgCommit(); dgCanvas(); dgPanel();
    if (dgAiOn()){ const pick = await modal({title:'Turn the photo into a diagram', body:'<p class="help m-0" style="font-size:14px">Trace it by hand, or let your AI assistant trace it into parts you can edit. AI tracing sends this picture to your AI provider.</p>', actions:[{label:'Trace by hand', value:'hand'}, {label:'Let AI trace it', kind:'primary', value:'ai'}]});
      if (pick === 'ai') return dgTraceAi(el); if (pick !== 'hand') return; }
    dgTraceStart(el); };
  inp.click();
}

/* ---------- 8. Describe it and the AI draws it ---------- */
const DG_AI_PARTS = `Parts (each is a JSON object with "t" and its fields; coordinates in pixels, y grows downward):
- rect {x,y,w,h,label,fill} a block; ellipse {x,y,w,h}; cart {x,y,w,h}; dot {x,y,r}; text {x,y,text,fs,anchor}
- line {x1,y1,x2,y2,a1:true for an arrowhead}; rope {x1,y1,x2,y2}; spring {x1,y1,x2,y2,coils}; dim {x1,y1,x2,y2,label} a length marker
- vector {x,y,len,ang,label} a force arrow from its tail (x,y); ang in degrees counterclockwise from +x (90 is up, 270 is down)
- ground {x,y,w} a floor; with "rot":180 it is a ceiling, "rot":90 a wall; incline {x,y,w,ang,label} a ramp whose bottom-left corner is (x,y)
- pulley {x,y,r,mount}; arc {x,y,r,a0,a1,label} an angle mark
- battery {x1,y1,x2,y2,label,volts}; resistor {x1,y1,x2,y2,label,ohms}; bulb {x,y,r}; meter {x,y,r,letter:"A" or "V"}; switch {x1,y1,x2,y2,closed}; capacitor {x1,y1,x2,y2}; wires are line parts
- charge {x,y,r,sign:"+" or "-"}; wave {x,y,w,amp,wl}; lens {x,y,h,f}; mirror {x1,y1,x2,y2}; magnet {x,y,w,h}
- traj {x,y,v,ang,scale} a projectile path launched from (x,y); graph {x,y,w,h,xl,yl,xmin,xmax,ymin,ymax,fn} with fn a formula in t
Labels: F_g gives a subscript, m/s^2 a superscript.`;
function dgAiClean(list, box){
  const ok = new Set(DG_PARTS.map(p => p[0]).concat(['line', 'axes'])), out = [];
  (Array.isArray(list) ? list : []).slice(0, 60).forEach(o => {
    if (!o || typeof o !== 'object') return; let t = String(o.t || o.type || ''); if (t === 'arrow'){ t = 'line'; o.a1 = true; } if (t === 'graph'){ t = 'axes'; o.nums = true; }
    if (!ok.has(t) || ['select', 'sketch', 'image', 'poly', 'pen'].includes(t)) return;
    const P = DG_PARTS.find(p => p[0] === t) || [], el = Object.assign({}, clone(P[3] || {}), {id:elId(), t});
    Object.entries(o).forEach(([k, v]) => { if (k === 't' || k === 'type' || k === 'id') return; if (typeof v === 'number' && isFinite(v)) el[k] = DR(v, 2); else if (typeof v === 'string' && v.length < 200) el[k] = v; else if (typeof v === 'boolean') el[k] = v; });
    if (box){ ['x', 'x1', 'x2'].forEach(k => { if (typeof el[k] === 'number') el[k] = DR(el[k] + box.x); }); ['y', 'y1', 'y2'].forEach(k => { if (typeof el[k] === 'number') el[k] = DR(el[k] + box.y); }); }
    if (DRAW_TWO.includes(t) && [el.x1, el.y1, el.x2, el.y2].some(v => typeof v !== 'number')) return;
    if (!DRAW_TWO.includes(t) && (typeof el.x !== 'number' || typeof el.y !== 'number')) return;
    if (t === 'vector') el.stroke = (S.meta.dgFcol && dgForceColor(el.label)) || el.stroke || '#1d4ed8';
    out.push(el); });
  return out;
}
function dgAiAdd(els, what){
  const d = dgCur(); if (!els.length) return toast('The AI didn’t send back any parts. Try describing it another way.', 'error');
  d.els.push(...els); DG.sel = els.map(e => e.id); DG.tool = 'select'; dgCommit(); dgToolbar(); dgCanvas(); dgPanel();
  toast(`${what}: ${dgPlural(els.length, 'part')}. Every part can be edited.`, 'success', {label:'Undo', run:() => dgUndo()});
}
async function dgAiDraw(){
  const d = dgCur(); if (!d) return;
  const text = await modal({title:'Describe it and AI draws it', body:`<div class="grid gap-2"><textarea class="inp" id="dga-t" rows="3" placeholder="e.g. A block on a 30° ramp with gravity, normal force and friction"></textarea><p class="help m-0">Only this sentence and the list of part types go to your AI assistant. The parts land on the canvas and can be edited. One Undo removes them all.</p></div>`,
    onOpen:root => { const t = $('#dga-t', root); t.focus(); t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); const b = $('.mbox [data-mi="1"]'); if (b) b.click(); } }; },
    actions:[{label:'Cancel', value:null}, {label:'Draw it', kind:'primary', run:root => $('#dga-t', root).value.trim() || null}]});
  if (!text) return;
  if (!await aiReady()) return;
  const prompt = `You draw clean physics diagrams for a high school physics test. Canvas: ${d.w} by ${d.h} pixels; keep everything inside with a 20 pixel margin, and keep parts from overlapping unless they touch on purpose (a block sits on a ramp, an arrow starts at a block's center).\n${DG_AI_PARTS}\nDraw: ${text}\nAnswer with JSON only: {"els":[ ...parts... ]}`;
  try {
    const out = await aiBusy('Drawing your diagram…', (signal, onText) => aiAsk(prompt, {signal, onText}));
    if (out == null) return;
    const j = aiJSON(out); dgAiAdd(dgAiClean(j.els || j), 'Drew it');
  } catch (e){ toast(e.message || 'The AI didn’t answer', 'error'); }
}
async function dgAiVision(src, prompt, signal){
  const r = await aiRoute(); if (!r || r.kind === 'claude-app') throw new Error('AI tracing needs your own Claude or Gemini key. Add one in Settings → AI assistant, or trace it by hand.');
  const m = /^data:(image\/[a-z+]+);base64,(.*)$/i.exec(src || ''); if (!m) throw new Error('This picture can’t be sent. Import it from your computer first.');
  if (r.kind === 'claude'){
    const res = await fetch('https://api.anthropic.com/v1/messages', {method:'POST', signal, headers:{'content-type':'application/json', 'x-api-key':r.key, 'anthropic-version':'2023-06-01', 'anthropic-dangerous-direct-browser-access':'true'},
      body:JSON.stringify({model:r.model, max_tokens:6000, messages:[{role:'user', content:[{type:'image', source:{type:'base64', media_type:m[1], data:m[2]}}, {type:'text', text:prompt}]}]})});
    const dd = await res.json().catch(() => ({})); if (!res.ok) throw new Error((dd.error && dd.error.message) || 'Claude API error ' + res.status);
    return (dd.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  }
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(r.model)}:generateContent`, {method:'POST', signal, headers:{'content-type':'application/json', 'x-goog-api-key':r.key},
    body:JSON.stringify({contents:[{role:'user', parts:[{inline_data:{mime_type:m[1], data:m[2]}}, {text:prompt}]}], generationConfig:{responseMimeType:'application/json', temperature:0.3}})});
  const dd = await res.json().catch(() => ({})); if (!res.ok) throw new Error((dd.error && dd.error.message) || 'Gemini error ' + res.status);
  return ((dd.candidates || [])[0]?.content?.parts || []).map(p => p.text || '').join('');
}
async function dgTraceAi(el){
  const b = drawBox(el), prompt = `This picture is a physics diagram, sketch or photo. Redraw it as clean diagram parts in a ${Math.round(b.w)} by ${Math.round(b.h)} pixel box (the picture fills that box, top-left is 0,0). Keep the positions and sizes of what you see. Skip shading, shadows and background clutter.\n${DG_AI_PARTS}\nAnswer with JSON only: {"els":[ ...parts... ]}`;
  try {
    const out = await aiBusy('Tracing the picture…', signal => dgAiVision(el.src, prompt, signal));
    if (out == null) return;
    const els = dgAiClean((aiJSON(out) || {}).els || aiJSON(out), {x:b.x, y:b.y});
    if (els.length){ el.op = 0.35; el.lock = true; el.traced = true; }
    dgAiAdd(els, 'Traced it');
  } catch (e){ toast(e.message || 'The AI didn’t answer', 'error'); }
}

/* ---------- 12. Play on the projector ---------- */
const DGP = {raf:0, t:0, last:0, speed:1, on:true};
function dgPlayFrame(d0, ctx){
  const d = clone(d0), t = DGP.t, extra = [];
  d.els.forEach(el => {
    if (el.hidden) return;
    if (el.t === 'traj'){ const G = drawTraj(el, ctx); if (!(G.T > 0)) return; const tt = (t * 0.9) % (G.T + 0.8), p = G.P(Math.min(tt, G.T)); el.ball = false;
      extra.push({id:'pl' + el.id, t:'dot', x:DR(p[0]), y:DR(p[1]), r:7, fill:'#dc2626', stroke:'#7f1d1d', sw:1.5});
      if (tt < G.T) extra.push({id:'pv' + el.id, t:'vector', x:DR(p[0]), y:DR(p[1]), len:DR(Math.hypot(G.vx, G.vy - G.g * tt) * G.vs), ang:DR(Math.atan2(G.vy - G.g * tt, G.vx) * 180 / Math.PI), stroke:'#1d4ed8', sw:2, label:'v'}); }
    else if (el.t === 'wave') el.phase = (+el.phase || 0) - t * 160;
    else if (el.t === 'optics'){ const f = Math.abs(drawExpr(el.fExpr, ctx, null) ?? +el.f ?? 60) || 60; el.odExpr = ''; el.od = DR(f * (1.7 + 1.25 * Math.sin(t * 0.7)), 2); }
  });
  d.els.push(...extra); return d;
}
function dgPlay(d){
  d = d || dgCur(); if (!d) return; const ctx = dgPreviewCtx(d) || {};
  const moving = d.els.some(e => !e.hidden && ['traj', 'wave', 'optics'].includes(e.t));
  document.body.insertAdjacentHTML('beforeend', `<div id="dg-play" class="dg-play" role="dialog" aria-modal="true" aria-label="${esc(d.name)} on the projector"><div class="dg-play-stage" id="dgp-stage"></div>
    <div class="dg-play-bar"><b>${esc(d.name)}</b>${moving ? `<button class="dge-btn" data-act="dgp-toggle" id="dgp-tog">${dgI('pause', 16)} Pause</button><label class="dgp-sp">Speed <select id="dgp-speed" aria-label="Speed">${[[0.25, 'Slow motion'], [0.5, 'Half'], [1, 'Normal'], [2, 'Fast']].map(([v, l]) => `<option value="${v}"${DGP.speed === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>` : '<span class="help">Nothing moves in this one. Projectile paths, waves and ray diagrams play.</span>'}<span class="dge-flex"></span><button class="dge-btn" data-act="dgp-full">Full screen</button><button class="btn primary sm" data-act="dgp-close">Close (Esc)</button></div></div>`);
  const stage = $('#dgp-stage'), sp = $('#dgp-speed'); if (sp) sp.onchange = () => { DGP.speed = +sp.value; };
  DGP.t = 0; DGP.last = 0; DGP.on = true; DGP.d = d; DGP.ctx = ctx;
  const draw = () => { stage.innerHTML = drawingSVG(moving ? dgPlayFrame(d, ctx) : d, ctx, 'key'); };
  const step = now => { if (!$('#dg-play')) return; if (DGP.last && DGP.on) DGP.t += Math.min(0.05, (now - DGP.last) / 1000) * DGP.speed; DGP.last = now; draw(); DGP.raf = requestAnimationFrame(step); };
  draw(); if (moving) DGP.raf = requestAnimationFrame(step);
  const c = $('[data-act="dgp-close"]'); if (c) c.focus();
}
function dgPlayClose(){ cancelAnimationFrame(DGP.raf); const p = $('#dg-play'); if (p) p.remove(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); const b = $('[data-act="dg-play"]'); if (b) b.focus(); }
document.addEventListener('keydown', e => { if (!$('#dg-play')) return; if (e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); dgPlayClose(); } else if (e.key === ' '){ e.preventDefault(); e.stopImmediatePropagation(); ACT['dgp-toggle'](); } }, true);

/* ---------- Tools menu ---------- */
function dgToolsMenu(b){
  const d = dgCur(); if (!d) return; const has = t => d.els.some(e => e.t === t && !e.hidden);
  dgMenu(b, [
    {label:'Tidy up', icon:'tidy', hint:'Snap to the grid, straighten wires, join arrow tails', run:dgTidy},
    {label:S.meta.dgFcol ? 'Force colors: on' : 'Color forces by type', icon:'sparkle', hint:'Gravity red, normal blue, friction orange, tension green', run:() => { S.meta.dgFcol = true; saveSoon(); dgColorForces(d); dgCommit(); dgCanvas(); dgPanel(); }},
    ...(has('vector') ? [{label:'Check the forces', icon:'forces', hint:'Are they balanced? What is the net force?', run:() => { DG.sel = d.els.filter(e => e.t === 'vector' && !e.hidden).map(e => e.id); S.ui.dgSec = Object.assign({}, S.ui.dgSec, {'Force check':true}); dgCanvas(); dgPanel(); const x = $('#dg-panel [data-sec="Force check"]'); if (x) x.scrollIntoView({block:'nearest'}); }}] : []),
    ...(has('battery') ? [{label:'Solve the circuit', icon:'bolt', hint:'Currents, voltages and meter readings', run:() => { DG.sel = []; S.ui.dgSec = Object.assign({}, S.ui.dgSec, {Circuit:true}); dgCanvas(); dgPanel(); const x = $('#dg-panel [data-sec="Circuit"]'); if (x) x.scrollIntoView({block:'nearest'}); }}] : []),
    '-',
    ...(dgAiOn() ? [{label:'Describe it and AI draws it…', icon:'wand', hint:'Uses your AI assistant', run:dgAiDraw}] : []),
    {label:'Photo to diagram…', icon:'photo', hint:'Trace a photo or a hand sketch into clean parts', run:dgPhotoNew},
    '-',
    {label:'Play on the projector', icon:'play', hint:'The ball flies, waves move, the object slides', run:() => dgPlay()},
    ...(DG.prevQ ? [{label:DG.strip ? 'Hide the 5 versions' : 'See 5 versions side by side', icon:'layers', run:() => ACT['dg-strip']()}] : []),
  ], b);
}

/* ---------- 3. Draw-the-forces question ---------- */
function dgForcesQuestion(d, forces){
  const dir = f => drawDir(f.ang);
  const q = normalizeQuestion({type:'short-answer', title:`Draw the forces: ${d.name}`.slice(0, 60), topic:d.unit || 'General', points:forces.length,
    stem:'Draw a free body diagram on the dot. Draw an arrow for every force acting on the object and label each one.', lines:1,
    modelAnswer:forces.map(f => `${f.label} pointing ${dir(f)}`).join('; '),
    rubric:forces.map(f => ({text:`${f.label} drawn pointing ${dir(f)} and labeled`, pts:1})),
    image:{mode:'drawing', drawId:d.id, size:'medium'}});
  S.bank.unshift(q); S.dirty = true; saveSoon();
  toast(`Made “${q.title}”: students see the dot, the key shows the arrows, ${dgPlural(forces.length, 'point')} on the rubric.`, 'success', {label:'Open it', run:() => dgOpenQuestion(q.id)});
  return q;
}

Object.assign(ACT, {
  'dg-uses':b => { const uses = dgUses(b.dataset.id); dgMenu(b, uses.slice(0, 12).map(q => ({label:q.title.slice(0, 48), icon:'link', hint:q.topic, run:() => dgOpenQuestion(q.id)})).concat(uses.length > 12 ? [{label:`All ${uses.length}…`, icon:'layers', run:() => dgUsesDialog(b.dataset.id)}] : []), b); },
  'dg-tools':b => dgToolsMenu(b),
  'dg-play':() => dgPlay(),
  'dg-playcard':b => { const d = DRAW_LIB[b.dataset.id]; if (d) dgPlay(d); },
  'dgp-close':() => dgPlayClose(),
  'dgp-toggle':() => { DGP.on = !DGP.on; const t = $('#dgp-tog'); if (t) t.innerHTML = DGP.on ? `${dgI('pause', 16)} Pause` : `${dgI('play', 16)} Play`; },
  'dgp-full':() => { const p = $('#dg-play'); if (!p) return; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (p.requestFullscreen) p.requestFullscreen().catch(() => {}); },
  'dg-strip':() => { DG.strip = !DG.strip; renderDraw(); },
  'dg-strip-pick':b => { DG.prevRoll = +b.dataset.r; dgCanvas(); },
  'dg-tidy':() => dgTidy(),
  'dg-fcolor':() => { S.meta.dgFcol = true; saveSoon(); dgColorForces(dgCur()); dgCommit(); dgCanvas(); dgPanel(); },
  'dg-fc-net':() => { const d = dgCur(), ctx = dgCtx(d), s = dgSelEls().filter(e => e.t === 'vector'), vs = s.length ? s : d.els.filter(e => e.t === 'vector' && !e.hidden), r = dgForceCheck(vs, ctx), h0 = drawVecHead(vs[0], ctx);
    const px = vs.map(v => drawVecHead(v, ctx)), sx = px.reduce((a, h) => a + h[2] * Math.cos(h[3]), 0), sy = px.reduce((a, h) => a + h[2] * Math.sin(h[3]), 0);
    const el = {id:elId(), t:'vector', x:DR(h0[4]), y:DR(h0[5]), len:Math.max(10, DR(Math.hypot(sx, sy))), ang:DR(((Math.atan2(sy, sx) * 180 / Math.PI) % 360 + 360) % 360), label:'F_{net}', stroke:'#7c3aed', sw:2.5, dash:'7 5'};
    d.els.push(el); DG.sel = [el.id]; dgCommit(); dgCanvas(); dgPanel(); toast(`Added the net force arrow (${r.units ? +r.net.toPrecision(3) : 'drawn to scale'})`); },
  'dg-fc-fix':b => { const d = dgCur(), ctx = dgCtx(d), v = dgEl(b.dataset.id); if (!v) return; const s = dgSelEls().filter(e => e.t === 'vector'), vs = s.length ? s : d.els.filter(e => e.t === 'vector' && !e.hidden);
    const others = vs.filter(x => x !== v).map(x => drawVecHead(x, ctx)), sx = -others.reduce((a, h) => a + h[2] * Math.cos(h[3]), 0), sy = -others.reduce((a, h) => a + h[2] * Math.sin(h[3]), 0);
    v.len = Math.max(1, DR(Math.hypot(sx, sy))); v.ang = DR(((Math.atan2(sy, sx) * 180 / Math.PI) % 360 + 360) % 360); dgCommit(); dgCanvas(); dgPanel(); toast(`Changed ${drawPlain(v.label, ctx) || 'that arrow'} so the forces balance`); },
  'dg-elvl':b => { dgSelEls().forEach(el => { const a = toggleLvl(el.levels, b.dataset.k); if (a) el.levels = a.length === COURSE_LEVELS.length && a.every(k => COURSE_LEVELS.some(x => x[0] === k)) ? [] : a; }); dgCommit(); dgCanvas(); dgPanel(); },
  'dg-lvl-split':() => { const d = dgCur(), el = dgSelEls()[0]; if (!el) return; const reg = COURSE_LEVELS.map(x => x[0]).filter(k => !isApKey(k)), ap = COURSE_LEVELS.map(x => x[0]).filter(isApKey);
    const cp = Object.assign(clone(el), {id:elId(), levels:ap}); if (cp.label != null) cp.label = dgSymbolsOnly(cp.label); if (cp.text != null) cp.text = dgSymbolsOnly(cp.text);
    el.levels = reg; d.els.splice(d.els.indexOf(el) + 1, 0, cp); DG.sel = [cp.id]; dgCommit(); dgCanvas(); dgPanel();
    toast(`${COURSE_LEVELS.filter(([k]) => reg.includes(k)).map(x => x[1]).join(' and ')} see the numbers. AP sees “${drawPlain(cp.label ?? cp.text)}”. Pick a level at the top to check.`); },
  'dg-circ-fill':() => { const d = dgCur(), r = dgCircuit(d, dgPreviewCtx(d)); if (r.err) return toast(r.err, 'error'); let n = 0; r.out.forEach(o => { if (o.am){ o.el.label = `${dgSig(o.I)} A`; n++; } else if (o.vm){ o.el.label = `${dgSig(o.V)} V`; n++; } }); dgCommit(); dgCanvas(); dgPanel(); toast(`Wrote ${dgPlural(n, 'reading')} on the meters`); },
  'dg-circ-snap':() => dgCircSnap(),
  'dg-circ-q':() => { const d = dgCur(), ctx = dgPreviewCtx(d), r = dgCircuit(d, ctx); if (r.err) return toast(r.err, 'error');
    const nm = o => { const t = drawPlain(o.el.label, ctx).replace(/\s*=.*$/, '').trim(); return /^-?[\d.]+\s*(A|V|Ω|ohms?)?$/i.test(t) ? '' : t; };
    const meters = r.out.filter(o => o.am || o.vm), asks = meters.map((o, i) => { const k = o.am ? 'ammeter' : 'voltmeter', same = meters.filter(x => !!x.am === !!o.am).length;
      return {prompt:`What does the ${k}${nm(o) ? ' ' + nm(o) : same > 1 ? ' ' + LETTERS[meters.filter(x => !!x.am === !!o.am).indexOf(o)] : ''} read?`, v:o.am ? o.I : o.V, u:o.am ? 'A' : 'V'}; });
    const rs = r.out.filter(o => !o.am && !o.vm && o.el.t !== 'battery');
    if (!asks.length) rs.slice(0, 3).forEach((o, i) => asks.push({prompt:`What is the current through ${nm(o) || 'the ' + DG_NAMES[o.el.t].toLowerCase() + (rs.length > 1 ? ' ' + (i + 1) : '')}?`, v:o.I, u:'A'}));
    if (rs.length && asks.length < 4) asks.push({prompt:'What current does the battery supply?', v:(r.out.find(o => o.el.t === 'battery') || {}).I || 0, u:'A'});
    const q = normalizeQuestion({type:'numerical', title:`Circuit: ${d.name}`.slice(0, 60), topic:d.unit || 'General', points:asks.length * 2, stem:'Use the circuit shown to answer each part.', vars:[], image:{mode:'drawing', drawId:d.id, size:'medium'}});
    q.parts = asks.map((a, i) => ({label:LETTERS[i].toLowerCase(), prompt:a.prompt, expr:String(+a.v.toPrecision(4)), tol:2, tolType:'%', units:a.u, decimals:2, roundMode:'sig', points:''}));
    if (d.els.some(e => e.t === 'meter' && /\d/.test(String(e.label || '')))) toast('Tip: the meters show their readings. Clear those labels if students should work them out.');
    S.bank.unshift(q); S.dirty = true; saveSoon(); toast(`Made “${q.title}” with ${dgPlural(asks.length, 'part')}`, 'success', {label:'Open it', run:() => dgOpenQuestion(q.id)}); },
  'dg-trace':() => { const el = dgSelEls()[0]; if (el && el.t === 'image') dgTraceStart(el); },
  'dg-trace-ai':() => { const el = dgSelEls()[0]; if (el && el.t === 'image') dgTraceAi(el); },
  'dg-trace-done':() => { const d = dgCur(), el = dgSelEls()[0]; if (!el) return; d.els = d.els.filter(e => e !== el); DG.sel = []; DG.tool = 'select'; dgSketchFlush(); dgCommit(); dgToolbar(); dgCanvas(); dgPanel(); toast('Removed the picture. Your traced parts stay.'); },
  'dg-alt-auto':() => { const d = dgCur(); d.alt = ''; dgCommit(); dgPanel(); },
  'dg-alt-edit':() => { const d = dgCur(); d.alt = drawDescribe(d, null, 'key'); dgCommit(); dgPanel(); const t = $('#dg-panel [data-dd2="alt"]'); if (t){ t.focus(); t.setSelectionRange(t.value.length, t.value.length); } },
});
document.addEventListener('change', e => { if (e.target.classList && e.target.classList.contains('dge-lvl')){ DG.lvl = e.target.value; DG.sel = []; dgCanvas(); dgPanel(); } });
