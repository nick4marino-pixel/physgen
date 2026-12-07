/* ---------- Multiple choice from common mistakes ----------
   Turns a calculation (one part of a numerical question) into a multiple-choice question whose wrong choices are the numbers
   students get when they make a typical mistake: forgot to square, sin for cos, mass instead of weight, a skipped unit
   conversion, subtracting the wrong way, and so on. Rule-based only: each rule rewrites the part's own answer formula, so every
   wrong choice is a formula ({=…}) and changes with the numbers in each version and period. Each wrong choice keeps the name of
   its mistake (option.mk), which the printed key and the item analysis show. The question keeps a few spare wrong choices and
   sets q.choices: when a version's numbers make a mistake land on the answer or on another choice, instantiate() skips it and
   uses the next one (see core.js).
   The same rules fill "Suggest mistakes" in the Common mistakes box of the question editor. */
const MCM_CONV = [ // conversion factors a formula may carry, and the units each one usually converts
  [100, [['cm', 'm']]], [1000, [['g', 'kg'], ['km', 'm'], ['mm', 'm'], ['ms', 's'], ['kJ', 'J'], ['kW', 'W'], ['mA', 'A'], ['kN', 'N'], ['kPa', 'Pa'], ['mL', 'L'], ['kV', 'V'], ['kΩ', 'Ω']]],
  [1e6, [['μC', 'C'], ['µC', 'C'], ['μF', 'F'], ['µF', 'F'], ['MJ', 'J'], ['MW', 'W'], ['MHz', 'Hz'], ['μm', 'm'], ['µm', 'm'], ['MΩ', 'Ω']]],
  [1e9, [['nC', 'C'], ['nm', 'm'], ['GHz', 'Hz'], ['nF', 'F']]], [1e12, [['pF', 'F'], ['pC', 'C']]],
  [3.6, [['km/h', 'm/s']]], [60, [['min', 's'], ['rpm', 'rev/s']]], [3600, [['h', 's'], ['hr', 's']]]];
const mcmConvOf = v => { if (!(v > 0)) return null; const f = v >= 1 ? v : 1 / v; return MCM_CONV.find(([k]) => Math.abs(f - k) <= k * 1e-9) || null; };
// a variable name the way students see it: v0 → v₀, theta → θ, m_2 → m₂
function mcmNice(name){
  if (GREEK[name]) return GREEK[name];
  const m = /^([A-Za-z]+?)_?(\d+)$/.exec(name); if (!m) return name;
  return (GREEK[m[1]] || m[1]) + [...m[2]].map(c => '₀₁₂₃₄₅₆₇₈₉'[+c]).join('');
}
const mcmIsG = n => n && (n.t === 'g' || (n.t === 'var' && n.n === 'g'));
const mcmIsNum = (n, v) => n && n.t === 'num' && Math.abs(n.v - v) < 1e-12;
const mcmIsHalf = n => mcmIsNum(n, 0.5) || (n && n.t === 'bin' && n.op === '/' && mcmIsNum(n.a, 1) && mcmIsNum(n.b, 2));
const mcmSimple = n => n && (n.t === 'var' || mcmIsG(n));
const mcmName = n => n && n.t === 'var' ? mcmNice(n.n) : mcmIsG(n) ? 'g' : '';
const mcmHasMass = n => { let hit = false; const w = x => { if (!x) return; if (x.t === 'var' && /^(m|M|mass)(_?\d+|[A-Za-z]?)$/.test(x.n)) hit = true; w(x.a); w(x.b); (x.args || []).forEach(w); }; w(n); return hit; };
// formula text from a parsed formula (Expr.compile), with only the brackets it needs
const MCM_PREC = {'||':1, '&&':2, '<':3, '>':3, '<=':3, '>=':3, '==':3, '!=':3, '+':4, '-':4, '*':5, '/':5, '%':5, '^':7};
const mcmPrec = n => n.t === 'bin' ? MCM_PREC[n.op] : n.t === 'neg' || n.t === 'not' ? 6 : 9;
function mcmStr(n){
  switch (n.t){
    case 'num': return n.raw != null ? String(n.raw) : String(+(+n.v).toPrecision(12));
    case 'g': return String(n.lit);
    case 'var': return n.n;
    case 'call': return `${n.n}(${n.args.map(mcmStr).join(', ')})`;
    case 'neg': return '-' + (mcmPrec(n.a) < 6 ? `(${mcmStr(n.a)})` : mcmStr(n.a));
    case 'not': return '!' + (mcmPrec(n.a) < 6 ? `(${mcmStr(n.a)})` : mcmStr(n.a));
    case 'bin': { const P = MCM_PREC[n.op], pa = mcmPrec(n.a), pb = mcmPrec(n.b);
      const L = (n.op === '^' ? pa <= P : pa < P) ? `(${mcmStr(n.a)})` : mcmStr(n.a);
      const R = (pb < P || (n.op !== '^' && pb === P && (n.op === '-' || n.op === '/' || n.op === '%' || n.b.op !== n.op))) ? `(${mcmStr(n.b)})` : mcmStr(n.b);
      return `${L}${n.op === '*' || n.op === '/' || n.op === '^' ? n.op : ` ${n.op} `}${R}`; }
  }
  throw new Error('Unknown formula piece');
}
// the formula of one part with earlier answers (ans_a…) written out, so it stands on its own
function mcmInline(q, expr, depth){
  depth = depth || 0; if (depth > 8) throw new Error('Earlier answers refer to each other');
  const parts = q.parts || [], ast = clone(Expr.compile(expr));
  const sub = n => { if (!n) return n;
    if (n.t === 'var' && /^ans_/.test(n.n)){ const p = parts.find(x => 'ans_' + x.label === n.n); if (!p || !String(p.expr || '').trim()) throw new Error(`No part ${n.n.slice(4)}`); return mcmInline(q, p.expr, depth + 1); }
    if (n.a) n.a = sub(n.a); if (n.b) n.b = sub(n.b); if (n.args) n.args = n.args.map(sub); return n; };
  return sub(ast);
}
// every wrong formula the rules can make from a formula: [{ast, label, rank}], rank 1 = most typical
function mcmRules(ast, q){
  const out = [], add = (a, label, rank) => out.push({ast:a, label, rank});
  const walk = (n, path) => { if (!n || typeof n !== 'object') return; mcmRule(n, path, ast, add, q);
    if (n.a) walk(n.a, path.concat('a')); if (n.b) walk(n.b, path.concat('b')); if (n.args) n.args.forEach((x, i) => walk(x, path.concat('args', i))); };
  walk(ast, []);
  add({t:'neg', a:clone(ast)}, 'Wrong sign', 4);
  return out;
}
function mcmAt(root, path, nn){ if (!path.length) return clone(nn); const r = clone(root); let o = r; path.slice(0, -1).forEach(k => { o = o[k]; }); o[path[path.length - 1]] = clone(nn); return r; }
function mcmConvLabel(v, q){
  const c = mcmConvOf(v); if (!c) return '';
  const us = (q.vars || []).map(x => String(x.unit || '').trim()).filter(Boolean), hit = c[1].find(([u]) => us.includes(u));
  return hit ? `Forgot to change ${hit[0]} to ${hit[1]}` : 'Forgot to convert the units';
}
function mcmRule(n, path, root, add, q){
  const R = nn => mcmAt(root, path, nn);
  if (n.t === 'call'){
    const a0 = n.args[0], swap = {sind:'cosd', cosd:'sind', asind:'acosd', acosd:'asind'}, nm = {sind:'sin', cosd:'cos', tand:'tan', asind:'inverse sin', acosd:'inverse cos', atand:'inverse tan'};
    if (n.n === 'sqrt' && n.args.length === 1) add(R(a0), 'Forgot the square root', 1);
    if (swap[n.n]) add(R({t:'call', n:swap[n.n], args:n.args}), `Used ${nm[swap[n.n]]} instead of ${nm[n.n]}`, n.n[0] === 'a' ? 2 : 1);
    if (/^(sin|cos|tan)d$/.test(n.n)) add(R({t:'call', n:n.n.slice(0, -1), args:n.args}), 'Calculator in radian mode', 3);
    if (/^a(sin|cos|tan)d$/.test(n.n)) add(R({t:'call', n:n.n.slice(0, -1), args:n.args}), 'Calculator in radian mode', 3);
    return;
  }
  if (n.t !== 'bin') return;
  const {a, b, op} = n;
  if (op === '^' && b.t === 'num'){
    if (b.v === 2) add(R(a), `Forgot to square${mcmName(a) ? ' ' + mcmName(a) : ''}`, 1);
    else if (b.v === 3) add(R(a), `Forgot to cube${mcmName(a) ? ' ' + mcmName(a) : ''}`, 1);
    else if (b.v === 0.5) add(R(a), 'Forgot the square root', 1);
    return;
  }
  if (op === '*'){
    let special = false;
    [[a, b], [b, a]].forEach(([x, y]) => {
      if (mcmIsHalf(x)){ add(R(y), 'Left out the ½', 1); special = true; }
      else if (mcmIsNum(x, 2)){ add(R(y), 'Left out the 2', 2); special = true; }
      else if (mcmIsG(x)){ add(R(y), mcmHasMass(y) ? 'Used mass instead of weight (left out g)' : 'Left out g', 1); special = true; }
      else if (x.t === 'num' && mcmConvOf(x.v)){ add(R(y), mcmConvLabel(x.v, q), 1); special = true; }
    });
    if (!special && a.t !== 'num' && b.t !== 'num') add(R({t:'bin', op:'/', a, b}), 'Divided instead of multiplying', 3);
    return;
  }
  if (op === '/'){
    if (mcmIsNum(b, 2)){ add(R(a), 'Left out the ½', 1); return; }
    if (mcmIsG(b)){ add(R(a), 'Forgot to divide by g', 1); return; }
    if (b.t === 'num' && mcmConvOf(b.v)){ add(R(a), mcmConvLabel(b.v, q), 1); return; }
    if (a.t === 'num') return; // 1/x and the like: flipping it is not a typical slip
    add(R({t:'bin', op:'/', a:b, b:a}), 'Divided the wrong way', 1);
    add(R({t:'bin', op:'*', a, b}), 'Multiplied instead of dividing', 2);
    return;
  }
  if (op === '-'){
    add(R({t:'bin', op:'-', a:b, b:a}), 'Subtracted in the wrong order', 2);
    add(R({t:'bin', op:'+', a, b}), 'Added instead of subtracting', 2);
    if (mcmSimple(b)) add(R(a), `Left out ${mcmName(b)}`, 2);
    return;
  }
  if (op === '+'){
    if (mcmSimple(b)) add(R(a), `Left out ${mcmName(b)}`, 2);
    if (mcmSimple(a)) add(R(b), `Left out ${mcmName(a)}`, 2);
    add(R({t:'bin', op:'-', a, b}), 'Subtracted instead of adding', 3);
  }
}
const MCM_GENERIC = [['*10', 'Off by a power of ten (×10)'], ['/10', 'Off by a power of ten (÷10)'], ['*2', 'Off by a factor of 2 (×2)'], ['/2', 'Off by a factor of 2 (÷2)']];
// The wrong choices for one calculation part: the teacher's own mistakes first, then the rules, then plain slips as spares.
// Each is tried on many rolls of the numbers; ones that often land on the answer, often fail, or copy an earlier one are dropped.
function mcmCandidates(q, partLabel, opts){
  opts = opts || {};
  const p = (q.parts || []).find(x => x.label === partLabel); if (!p || p.kind || !String(p.expr || '').trim()) return {err:'Pick a calculation part.'};
  let base; try { base = mcmInline(q, p.expr); } catch (e){ return {err:`The answer formula has a problem: ${e.message}`}; }
  const right = mcmStr(base), list = [];
  (q.mistakes || []).filter(m => m && String(m.expr || '').trim() && String(m.part || (q.parts[0] || {}).label) === p.label).forEach(m => { try { list.push({expr:mcmStr(mcmInline(q, m.expr)), label:String(m.label || '').trim() || 'A common mistake', rank:0, own:true}); } catch {} });
  mcmRules(base, q).forEach(c => list.push({expr:mcmStr(c.ast), label:c.label, rank:c.rank}));
  if (!opts.noGeneric) MCM_GENERIC.forEach(([s, l]) => list.push({expr:`(${right})${s}`, label:l, rank:9}));
  // sample rolls of the numbers
  const fmt = v => fmtOptNum(v, p), rolls = [];
  for (let k = 1; rolls.length < 40 && k <= 80; k++){ let inst; try { inst = instantiate(q, rngFor('mcm', k, q.id), S.config); } catch { continue; } if (!inst || (inst.errors && inst.errors.length)) continue; const sc = instScope(inst); let rv; try { rv = Expr.evaluate(right, sc); } catch { continue; } if (isFinite(rv)) rolls.push({sc, rv}); }
  if (!rolls.length) return {err:'Couldn’t work out the answer with this question’s numbers. Check the formula and the variables.'};
  const kept = [], seenExpr = new Set([right.replace(/\s+/g, '')]);
  list.forEach(c => { const key = c.expr.replace(/\s+/g, ''); if (seenExpr.has(key)) return; seenExpr.add(key);
    let bad = 0; const vals = rolls.map(r => { let v; try { v = Expr.evaluate(c.expr, r.sc); } catch { v = NaN; } if (!isFinite(v) || mcmSame(v, r.rv, fmt) || (+parseNum(fmt(v)) === 0 && r.rv !== 0)) bad++; return v; });
    if (bad > rolls.length * 0.3) return;
    if (kept.some(k => k.vals.filter((v, i) => mcmSame(v, vals[i], fmt)).length > rolls.length * 0.7)) return;
    kept.push(Object.assign(c, {vals}));
  });
  kept.sort((x, y) => x.rank - y.rank);
  return {part:p, right, rolls, list:kept, fmt};
}
// the number style of a part's answer (decimals or sig figs), plain text
const fmtOptNum = (v, p) => p.roundMode === 'sig' ? fmtSig(v, p.decimals === '' || p.decimals == null ? 3 : +p.decimals, true) : fmtNum(v, p.decimals === '' || p.decimals == null ? null : +p.decimals, true);
// two numbers that would read as the same choice: same printed text, or within 2% of each other
const mcmSame = (x, y, fmt) => isFinite(x) && isFinite(y) && (fmt(x) === fmt(y) || Math.abs(x - y) <= 0.02 * Math.max(Math.abs(x), Math.abs(y)));
// the {=…} template of a choice in the part's number style
function mcmTpl(expr, p){
  const d = p.decimals === '' || p.decimals == null ? (p.roundMode === 'sig' ? 3 : null) : +p.decimals;
  return `{=${expr}${d == null ? '' : ':' + d + (p.roundMode === 'sig' ? 's' : '')}}${p.units ? ' ' + p.units : ''}`;
}

/* ---- Suggest mistakes (the Common mistakes box) ---- */
ACT['suggest-mistakes'] = () => {
  const q = curQ(); if (!q || q.type !== 'numerical') return;
  q.mistakes = q.mistakes || []; let n = 0;
  (q.parts || []).filter(p => !p.kind && String(p.expr || '').trim()).forEach(p => {
    const r = mcmCandidates(q, p.label, {noGeneric:true}); if (r.err) return;
    r.list.filter(c => !c.own && c.rank <= 2).slice(0, 4).forEach(c => { q.mistakes.push({part:p.label, expr:c.expr, label:c.label}); n++; });
  });
  if (!n){ toast('No new mistakes to suggest for these formulas'); return; }
  afterBankChange(true); toast(`Added ${n} common mistake${n === 1 ? '' : 's'}. Check that each one fits, and delete any that don’t.`, 'success');
};

/* ---- Make a multiple-choice copy ---- */
async function mcmDialog(){
  const q0 = curQ(); if (!q0 || q0.type !== 'numerical') return;
  const q = clone(q0), calc = (q.parts || []).filter(p => !p.kind && String(p.expr || '').trim());
  if (!calc.length){ toast('Add an answer formula first', 'error'); return; }
  const st = {part:calc[calc.length - 1].label, n:4, on:null};
  const inTest = S.config.selected.includes(q0.id) && !ED.q;
  const listHTML = () => {
    const r = mcmCandidates(q, st.part); if (r.err) return `<p class="warn-box m-0">${esc(r.err)}</p>`;
    if (!st.on || st.on.part !== st.part){ const main = r.list.filter(c => c.rank < 9).slice(0, st.n + 2), more = r.list.filter(c => c.rank >= 9).slice(0, Math.max(0, st.n + 1 - main.length)); st.on = {part:st.part, set:new Set(main.concat(more).map(c => c.expr))}; }
    const show = r.rolls.slice(0, 3), f = v => isFinite(v) ? r.fmt(v) : '—', u = r.part.units ? ' ' + esc(r.part.units) : '';
    st.r = r;
    return `<p class="m-0"><b>Right answer:</b> <span class="mono">${esc(r.right)}</span> <span class="help">→ ${show.map(x => esc(f(x.rv)) + u).join(', ')} <i>(three sample versions)</i></span></p>
      <div class="grid gap-1 mcm-list" role="group" aria-label="Wrong choices">${r.list.map((c, i) => `<label class="mcm-row"><input type="checkbox" class="mcm-on" data-i="${i}"${st.on.set.has(c.expr) ? ' checked' : ''}><span><b>${esc(c.label)}</b>${c.own ? ' <span class="chip">yours</span>' : ''}<span class="help mono mcm-f">${esc(c.expr)}</span></span><span class="help mcm-v">${show.map((x, j) => esc(f(c.vals[j]))).join(', ')}</span></label>`).join('')}</div>`;
  };
  const body = () => `<div class="grid gap-3">
    <p class="m-0">Each wrong choice is the answer a student gets after a common mistake, worked out from this question’s own numbers. Every version and period gets new numbers, and the key and item analysis name the mistake behind each wrong choice.</p>
    <div class="flex flex-wrap gap-3 items-end">${calc.length > 1 ? F('Part to ask', `<select class="inp" id="mcm-part">${calc.map(p => `<option value="${esc(p.label)}"${p.label === st.part ? ' selected' : ''}>(${esc(p.label)}) ${esc(htmlPlain(p.prompt || '').slice(0, 60))}</option>`).join('')}</select>`) : ''}${F('Choices on the test', `<select class="inp" id="mcm-n">${[3, 4, 5].map(n => `<option${n === st.n ? ' selected' : ''}>${n}</option>`).join('')}</select>`)}</div>
    <div id="mcm-box">${listHTML()}</div>
    <p class="help m-0">Tick more wrong choices than the test needs: if one version’s numbers make a mistake land on the answer or on another choice, that version uses the next one you ticked.</p>
    ${inTest ? '<label class="tog"><input type="checkbox" id="mcm-swap" checked><span>Use it in this test instead of the calculation</span></label>' : ''}</div>`;
  const keep = root => { st.on.set = new Set($$('.mcm-on', root).filter(x => x.checked).map(x => st.r.list[+x.dataset.i].expr)); };
  const res = await modal({title:`Multiple choice from common mistakes: ${q0.title}`, wide:true, body:body(),
    onOpen:root => { root.addEventListener('change', e => {
      if (e.target.id === 'mcm-part'){ st.part = e.target.value; $('#mcm-box', root).innerHTML = listHTML(); }
      else if (e.target.id === 'mcm-n'){ st.n = +e.target.value; }
      else if (e.target.classList.contains('mcm-on')) keep(root); }); },
    actions:[{label:'Cancel', value:null}, {label:'Make the question', kind:'primary', run:root => { if (!st.r){ toast('Pick a calculation part', 'error'); return false; } keep(root);
      const pick = st.r.list.filter(c => st.on.set.has(c.expr)); if (pick.length < st.n - 1){ toast(`Tick at least ${st.n - 1} wrong choices`, 'error'); return false; }
      return {pick, swap:!!($('#mcm-swap', root) || {}).checked}; }}]});
  if (!res) return;
  const p = st.r.part, c = mcmMake(q0, p, st.r.right, res.pick, st.n);
  const at = S.bank.findIndex(x => x.id === q0.id); S.bank.splice(at < 0 ? S.bank.length : at + 1, 0, c);
  if (res.swap){ const i = S.config.selected.indexOf(q0.id); if (i >= 0) S.config.selected.splice(i, 1, c.id); S.dirty = true; }
  if (ED.q){ S.dirty = true; saveSoon(); toast(`Added “${c.title}” to your questions`, 'success'); return; }
  S.ui.selId = c.id; afterBankChange(true); toast(`Made “${c.title}”. Check the choices, then use it like any question.`, 'success');
}
function mcmMake(q0, p, right, pick, n){
  const c = clone(q0); c.id = uid();
  ['from', 'family', 'twistOf', 'twist', 'parts', 'mistakes', 'rubric', 'boxKey', 'solution', 'sol', 'hintSteps'].forEach(k => delete c[k]);
  if (!qTopicsOwn(q0) && qTopics(q0).length) qSetTopics(c, qTopics(q0));
  const ask = String(p.prompt || '').trim();
  Object.assign(c, {type:'multiple-choice', title:`${q0.title} (multiple choice)`, stem:[String(q0.stem || '').trim(), ask].filter(Boolean).join('\n\n'),
    points:+p.points > 0 ? +p.points : 2, shuffle:true, cols:'auto', choices:n, explainChoice:false, boxes:{mode:'default', list:[]},
    options:[{text:mcmTpl(right, p), correct:true}].concat(pick.map(x => ({text:mcmTpl(x.expr, p), correct:false, mk:x.label, why:`That’s the answer if you ${mcmWhy(x.label)}.`})))});
  return normalizeQuestion(c);
}
// "Forgot to square v" → "forgot to square v"; "Wrong sign" → "get the sign wrong"
function mcmWhy(label){
  const s = String(label || '').trim(), W = {'Wrong sign':'get the sign wrong', 'Calculator in radian mode':'leave your calculator in radian mode', 'A common mistake':'make a common mistake'};
  if (W[s]) return W[s];
  if (/^Off by a power of ten/.test(s)) return 'slip by a power of ten';
  if (/^Off by a factor of 2/.test(s)) return 'slip by a factor of 2';
  const t = s.charAt(0).toLowerCase() + s.slice(1);
  return /^(forgot|left|used|divided|multiplied|added|subtracted)\b/.test(t) ? t.replace(/^forgot\b/, 'forget').replace(/^left out\b/, 'leave out').replace(/^used\b/, 'use').replace(/^divided\b/, 'divide').replace(/^multiplied\b/, 'multiply').replace(/^added\b/, 'add').replace(/^subtracted\b/, 'subtract') : 'make this mistake: ' + t;
}
ACT['mc-from-calc'] = () => mcmDialog();
