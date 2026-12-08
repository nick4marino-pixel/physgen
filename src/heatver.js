/* ---------- Mild, medium and spicy versions of the same question ----------
   Versions share a family (q.family). Each class level uses the version closest to its heat (Class levels in the
   generator: Regular takes the mild one, AP the spicy one), so every class still gets the same problems.
   A version never changes the question type, so it stays in the same section of the test. */
const HEAT_ORDER = ['mild', 'medium', 'spicy'];
const heatLv = q => (q && q.level) || 'medium';                       // no heat level reads as medium
const heatRank = q => HEAT_ORDER.indexOf(heatLv(q));
const famOf = q => !q ? [] : q.family ? S.bank.filter(x => x.family === q.family) : [q];
const famSize = q => q && q.family ? S.bank.reduce((n, x) => n + (x.family === q.family && !x.retired ? 1 : 0), 0) : 1;
const heatStep = (q, dir) => HEAT_ORDER[Math.max(0, Math.min(2, heatRank(q) + dir))];
const famAt = (q, lvl) => famOf(q).find(x => x !== q && heatLv(x) === lvl && !x.retired);

// A formula as it reads in a stem: ½mv², mg sin θ, v/(2a). Only the tags a stem allows (i, sub, sup).
function exprPlain(src, max = 60){
  let ast; try { ast = Expr.compile(String(src || '')); } catch { return ''; }
  const wrap = (x, need) => x.p < need ? `(${x.h})` : x.h;
  const R = n => {
    switch (n.t){
      case 'g': return {h:'<i>g</i>', p:9};
      case 'num': { if (n.v === 9.8 || n.v === 9.81) return {h:'<i>g</i>', p:9}; if (n.v === 0.5) return {h:'½', p:9, k:'n'}; const h = fmtNum(n.v); return {h, p:/×/.test(h) ? 2.5 : n.v < 0 ? 3 : 9, k:'n'}; }
      case 'var': { if (n.n === 'pi') return {h:'π', p:9}; if (/^ans_/.test(n.n)) return {h:`(your answer to (${esc(n.n.slice(4))}))`, p:9};
        const h = symHTML(n.n), base = (/<i>([^<]*)<\/i>/.exec(h) || [, n.n])[1]; return {h, p:9, k:[...base].length > 1 ? 'w' : 's'}; }
      case 'neg': { const a = R(n.a); return {h:'−' + wrap(a, 4), p:3}; }
      case 'call': { const a = n.args.map(R), a0 = a[0] || {h:'', p:9}, f = n.n, tr = /^(a?)(sin|cos|tan)d?$/.exec(f);
        if (tr) return tr[1] ? {h:`${tr[2]}<sup>−1</sup>(${a0.h})`, p:9} : {h:`${tr[2]} ${wrap(a0, 9)}`, p:3, k:'f'};
        if (f === 'sqrt') return {h:`√${a0.p >= 9 ? a0.h : '(' + a0.h + ')'}`, p:9};
        if (f === 'abs') return {h:`|${a0.h}|`, p:9};
        if (f === 'pow' && a[1]) return {h:`${wrap(a0, 9)}<sup>${a[1].h}</sup>`, p:4};
        return {h:`${esc(f)}(${a.map(x => x.h).join(', ')})`, p:9}; }
      case 'bin': {
        if (n.op === '*'){ const fs = []; const flat = x => x.t === 'bin' && x.op === '*' ? (flat(x.a), flat(x.b)) : fs.push(R(x)); flat(n);
          // numbers first (½mv², not m½v²), then the symbols side by side
          fs.sort((x, y) => (y.k === 'n') - (x.k === 'n'));
          let h = ''; fs.forEach((x, i) => { const pv = fs[i - 1];
            if (pv){ if ((x.k === 'n' && pv.k === 'n') || x.k === 'w' || pv.k === 'w') h += '·'; else if (x.k === 'f' || pv.k === 'f') h += ' '; }
            h += x.p < 2 || x.p === 2.5 ? `(${x.h})` : x.h; });
          return {h, p:2}; }
        const a = R(n.a), b = R(n.b);
        if (n.op === '/') return {h:`${wrap(a, 2)}/${wrap(b, 4)}`, p:2.5};
        if (n.op === '^') return {h:`${wrap(a, 9)}<sup>${b.h}</sup>`, p:4};
        if (n.op === '+') return {h:`${a.h} + ${b.h}`, p:1};
        if (n.op === '-') return {h:`${a.h} − ${wrap(b, 2)}`, p:1};
        return {h:'', p:9, bad:1};
      }
    }
    return {h:'', p:9, bad:1};
  };
  const out = R(ast);
  return out.bad || !out.h || out.h.replace(/\(your answer to \([^)]*\)\)/g, 'A').replace(/<[^>]+>/g, '').length > max ? '' : out.h;
}
// What a quantity is called, from its unit
const QTY_BY_UNIT = {kg:'mass', g:'mass', 'm/s':'speed', 'km/h':'speed', 'm/s²':'acceleration', 'm/s^2':'acceleration', m:'distance', cm:'distance', km:'distance', s:'time', N:'force', 'N/m':'spring constant', J:'energy', W:'power', V:'voltage', 'Ω':'resistance', A:'current', Hz:'frequency', C:'charge', Pa:'pressure', 'kg·m/s':'momentum', 'N·s':'impulse'};
function varUnit(q, v){
  if (v.unit) return String(v.unit).trim();
  const m = new RegExp('\\{\\s*' + v.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\}\\s*([A-Za-zΩ°/·²³^0-9]+)').exec(q.stem || '');
  return m ? m[1].replace(/[.,;:]$/, '') : '';
}
// "If m were doubled, what happens to (a)?" with the right answer worked out from the formula itself
const FACTORS = [[0.125, 'It becomes ⅛ as large'], [0.25, 'It becomes ¼ as large'], [0.5, 'It is cut in half'], [Math.SQRT1_2, 'It becomes about 0.71 times as large (1/√2)'], [1, 'It stays the same'], [Math.SQRT2, 'It becomes about 1.41 times as large (√2)'], [2, 'It doubles'], [4, 'It becomes 4 times as large'], [8, 'It becomes 8 times as large']];
function heatWhatIf(q){
  if (/unit|measur|conver/i.test(q.topic || '')) return null; // "if the length doubles, the converted length doubles" teaches nothing
  const pi = (q.parts || []).findIndex(p => !p.kind && String(p.expr || '').trim()); if (pi < 0) return null;
  const p = q.parts[pi], sc = Object.create(null), vars = (q.vars || []).filter(v => v && v.name && !isWordVar(v) && v.min !== '' && isFinite(+v.min));
  vars.forEach(v => { const a = +v.min, b = v.max === '' || v.max == null || !isFinite(+v.max) ? a : +v.max; sc[v.name] = (a + b) / 2 || a || 1; });
  let base; try { base = Expr.evaluate(p.expr, sc); } catch { return null; }
  if (!isFinite(base) || !base) return null;
  const used = new Set((String(p.expr).match(/[A-Za-z_][A-Za-z0-9_]*/g) || [])), nIds = Expr.identifiers(p.expr).length;
  let best = null;
  vars.filter(v => used.has(v.name) && !/^(theta|th|phi|alpha|beta|angle|ang)\d*$/i.test(v.name)).forEach(v => {
    const u = varUnit(q, v); if (u === '°' || /deg/i.test(u)) return;
    let r; try { r = Expr.evaluate(p.expr, Object.assign(Object.create(null), sc, {[v.name]:sc[v.name] * 2})) / base; } catch { return; }
    const f = FACTORS.find(x => Math.abs(r - x[0]) < 1e-6 * Math.max(1, x[0])); if (!f || (nIds < 2 && f[0] === 2)) return; // one input that just doubles the answer teaches nothing
    const score = (f[0] !== 1 ? 4 : 0) + (f[0] !== 1 && f[0] !== 2 && f[0] !== 0.5 ? 2 : 0) + (QTY_BY_UNIT[u] ? 1 : 0); // a square or an inverse beats a straight proportion
    if (!best || score > best.score) best = {v, u, f, score};
  });
  if (!best) return null;
  // wrong choices: the inverse (half for double), "stays the same", then the nearest factor
  const i = FACTORS.indexOf(best.f), lg = j => Math.log2(FACTORS[j][0]);
  const dis = [1, 2, 4, 6, 7].filter(j => j !== i).sort((a, b) => (b === 8 - i) - (a === 8 - i) || (b === 4) - (a === 4) || Math.abs(lg(a) - lg(i)) - Math.abs(lg(b) - lg(i)) || b - a);
  const pickOpts = [i, ...dis.slice(0, 3)].sort((a, b) => a - b);
  const qty = QTY_BY_UNIT[best.u], clash = best.v.name === String(p.label || 'a'); // "the acceleration (a)" next to "your answer to (a)" would confuse
  const what = qty ? (clash ? `the ${qty}` : `the ${qty} (${symHTML(best.v.name)})`) : symHTML(best.v.name);
  const labels = new Set(q.parts.map(x => String(x.label || ''))); let lb = q.parts.length; while (labels.has(String.fromCharCode(97 + lb))) lb++;
  return {label:String.fromCharCode(97 + lb), kind:'choice', prompt:`If ${what} were doubled and nothing else changed, what would happen to your answer to (${esc(p.label || 'a')})?`,
    options:pickOpts.map(j => ({text:FACTORS[j][1], correct:j === i})), points:''};
}
const heatTitle = (t, lvl) => String(t || 'Untitled question').replace(/\s*\((mild|medium|spicy)\)$/i, '') + ` (${LEVEL_LABEL[lvl]})`;
// A new version one step milder (dir -1) or spicier (dir +1). Returns {q, did:[what changed], none:true if nothing could be changed automatically}
function heatVersion(q0, dir){
  const lvl = heatStep(q0, dir), q = clone(q0), did = [];
  ['from', 'stats', 'usedIn', 'favorite', 'heatLock', 'importedFrom', 'retired'].forEach(k => delete q[k]);
  q.id = uid(); q.level = lvl; q.family = q0.family || q0.id; q.draft = true; q.title = heatTitle(q0.title, lvl);
  const addStem = s => { q.stem = String(q.stem || '').replace(/\s+$/, '') + '\n' + s; };
  const own = String(q.hint || '').trim();
  if (dir < 0 && own){ addStem(`<b>Hint:</b> ${own}`); q.hint = ''; did.push('your hint prints with the question'); }
  if (dir > 0 && own){ q.hint = ''; did.push('no hint'); }
  if (q.type === 'numerical'){
    const calc = (q.parts || []).filter(p => !p.kind && String(p.expr || '').trim());
    if (dir < 0){
      if (!own){ const eqs = calc.slice(0, 2).filter(p => Expr.identifiers(p.expr).length).map(p => [p, exprPlain(p.expr, 30)]).filter(x => x[1]);
        if (eqs.length){ addStem(`<b>Hint:</b> ${eqs.map(([p, h]) => `use ${h}${q.parts.length > 1 ? ` for (${esc(p.label)})` : ''}`).join('; ')}.`); did.push('the equation to use is given'); } }
      // friendlier numbers: whole numbers where the range allows it
      const before = clone(q.vars || []); let whole = 0;
      (q.vars || []).forEach(v => { if (!v || isWordVar(v) || v.min === '' || v.max === '' || v.max == null) return; const a = +v.min, b = +v.max; if (!isFinite(a) || !isFinite(b) || b - a < 3 || a < 1) return;
        if ((+v.decimals || 0) > 0 || (+v.step > 0 && +v.step < 1)){ v.min = Math.ceil(a); v.max = Math.floor(b); v.step = 1; v.decimals = 0; whole++; } });
      if (whole){ let bad = false; try { const i = instantiate(normalizeQuestion(clone(q)), mulberry32(3)); bad = (i.errors || []).length > 0; } catch { bad = true; }
        if (bad) q.vars = before; else did.push('whole-number values'); }
    } else {
      let w = heatWhatIf(q), what = 'a new part: what happens if one quantity doubles';
      if (!w && calc[0] && !/unit|measur|conver/i.test(q.topic || '')){ // or: the answer to (a) as an expression, before any numbers
        const p = calc[0], ids = Expr.identifiers(p.expr).filter(n => !/^ans_/.test(n)), model = exprPlain(p.expr);
        if (ids.length >= 2 && model){ const syms = ids.map(symHTML), g = /\bg\b|9\.81?\b/.test(p.expr) ? ['<i>g</i>'] : [], all = syms.concat(g);
          const labels = new Set(q.parts.map(x => String(x.label || ''))); let lb = q.parts.length; while (labels.has(String.fromCharCode(97 + lb))) lb++;
          w = {label:String.fromCharCode(97 + lb), kind:'short', prompt:`Write your answer to (${esc(p.label || 'a')}) as an expression using only ${all.length > 1 ? all.slice(0, -1).join(', ') + ' and ' + all[all.length - 1] : all[0]}, with no numbers.`, model, lines:2, points:''};
          what = 'a new part: the answer as an expression, before the numbers'; }
      }
      if (w){
        // the total stays the same: when every part has points, the new part takes one from the biggest part
        const pp = q.parts.filter(p => p.points !== '' && p.points != null && isFinite(+p.points));
        if (pp.length === q.parts.length){ const big = pp.reduce((a, b) => +b.points > +a.points ? b : a); w.points = 1; if (+big.points >= 2) big.points = +big.points - 1; else what += ' (worth 1 more point)'; }
        q.parts.push(w); did.push(what);
      }
    }
  } else if (q.type === 'multiple-choice' || q.type === 'multi-select'){
    const rule = o => !!String(o.correctIf || '').trim(), right = (q.options || []).filter(o => o.correct || rule(o)), wrong = (q.options || []).filter(o => !o.correct && !rule(o)); // an option with a rule may be the right one
    if (dir < 0){
      if (q.type === 'multiple-choice' && wrong.length > 2){ const keep = new Set([...wrong].sort((a, b) => !!b.why - !!a.why).slice(0, 2)); q.options = q.options.filter(o => right.includes(o) || keep.has(o)); did.push('three choices instead of ' + (right.length + wrong.length)); }
      if (q.type === 'multi-select' && !right.some(rule) && !/\(choose \d+\)/i.test(q.stem)){ addStem(`(Choose ${right.length}.)`); did.push('it says how many to choose'); }
      if (q.explainChoice){ q.explainChoice = false; did.push('no explanation lines'); }
    } else {
      if (q.type === 'multi-select' && /\s*\(choose \d+\.?\)/i.test(q.stem)){ q.stem = q.stem.replace(/\s*\(choose \d+\.?\)/i, ''); did.push('it no longer says how many to choose'); }
      if (!q.explainChoice){ q.explainChoice = true; did.push(q.type === 'multi-select' ? 'students explain their choices' : 'students explain their choice'); }
    }
  } else if (q.type === 'true-false'){
    if (dir > 0 && !q.explainFalse){ q.explainFalse = true; did.push('if false, students explain why'); }
    if (dir < 0 && q.explainFalse){ q.explainFalse = false; did.push('no explanation lines'); }
  } else if (q.type === 'fill-blank'){
    if (dir < 0 && !q.wordBank){ q.wordBank = true; did.push('a word bank'); }
    if (dir > 0 && q.wordBank){ q.wordBank = false; q.extraWords = ''; did.push('no word bank'); }
  } else if (q.type === 'label-diagram'){
    if (dir < 0 && !q.labelBank){ q.labelBank = true; did.push('the labels are listed to choose from'); }
    if (dir > 0 && q.labelBank){ q.labelBank = false; did.push('no list of labels'); }
  } else if (q.type === 'short-answer'){
    if (dir > 0){ addStem('Support your answer with an equation or a calculation.'); q.lines = Math.max(+q.lines || 4, 6); did.push('students back it up with an equation or numbers'); }
  }
  return {q:normalizeQuestion(q), did, none:!did.length};
}
// Make the version and put it right after the question in the bank. On a test, o.swap uses it there.
function heatMake(id, dir, o = {}){
  const q0 = S.bank.find(q => q.id === id); if (!q0) return null;
  const lvl = heatStep(q0, dir); if (lvl === heatLv(q0)){ toast(dir < 0 ? 'This is already the mildest version' : 'This is already the spiciest version'); return null; }
  const ex = famAt(q0, lvl); if (ex){ toast(`There’s already a ${LEVEL_LABEL[lvl].toLowerCase()} version: “${ex.title}”`); return ex; }
  const r = heatVersion(q0, dir);
  if (!q0.family) q0.family = q0.id;
  S.bank.splice(S.bank.indexOf(q0) + 1, 0, r.q);
  return r;
}
// The test uses another version of a problem in place of the one it has (points set on the test go with it)
function heatSwapOnTest(fromId, toId){
  const c = S.config; c.selected = (c.selected || []).map(x => x === fromId ? toId : x);
  [c.assign, c.ptsQ].forEach(m => { if (m && m[fromId] != null){ m[toId] = m[fromId]; delete m[fromId]; } });
  Object.values(c.heatPin || {}).forEach(m => { if (m && m[fromId] != null){ m[toId] = m[fromId]; delete m[fromId]; } });
}
// One class level uses another version of a problem (the test's own choice stays for the other levels)
function heatPinSet(k, src, ver){ const c = S.config; c.heatPin = c.heatPin || {}; const m = c.heatPin[k] = c.heatPin[k] || {}; m[src] = ver; }
// The question on the test that a printed question stands for (a level may print another version of it)
function selIdOf(id){
  const sel = S.config.selected || []; if (!id || sel.includes(id)) return id;
  for (const v of S.gen || []) for (const s of v.sections) for (const it of s.items) if (it.id === id && it.srcId) return it.srcId;
  return id;
}
// The printed question for a question on the test, on the version showing
function pvIdOf(id){
  const v = typeof curVer === 'function' ? curVer() : null; if (!v) return id;
  for (const s of v.sections) for (const it of s.items) if (it.id === id || it.srcId === id) return it.id;
  return id;
}
const heatDidText = r => r.none ? 'EZA Physics couldn’t change this kind of question by itself, so edit the new version to change how hard it is.' : `New version: ${r.did.join(', ')}. Check it, then mark it reviewed.`;
const lvlNames = () => { const L = S.config.levelSet || {}; return COURSE_LEVELS.map(([k]) => [k, levelOf({courseLevel:k, levelSet:L}) || {}]); };
// In the question editor: the family, and buttons to make the missing versions
function heatVerHTML(q){
  const fam = famOf(q).filter(x => !x.retired || x === q).sort((a, b) => heatRank(a) - heatRank(b)), lv = lvlNames();
  const useBy = h => lv.filter(([, L]) => L.heat === h).map(([, L]) => L.name);
  const row = x => `<button type="button" class="hv-m${x === q ? ' on' : ''}" ${x === q ? 'aria-current="true" disabled' : `data-act="go-q" data-id="${esc(x.id)}"`} title="${x === q ? 'This version' : 'Open this version'}">${LEVEL_ICON[heatLv(x)]}<span class="hv-n">${LEVEL_LABEL[heatLv(x)]}${x === q ? ' · this one' : ''}${x.draft ? ' · draft' : ''}</span>${useBy(heatLv(x)).length ? `<span class="help">${esc(useBy(heatLv(x)).join(' and '))} tests</span>` : ''}</button>`;
  const can = d => { const l = heatStep(q, d); return l !== heatLv(q) && !famAt(q, l); };
  const b = (can(-1) ? `<button class="btn sm" data-act="hv-make" data-id="${esc(q.id)}" data-dir="-1">${LEVEL_ICON[heatStep(q, -1)]} Make a milder version</button>` : '')
    + (can(1) ? `<button class="btn sm" data-act="hv-make" data-id="${esc(q.id)}" data-dir="1">${LEVEL_ICON[heatStep(q, 1)]} Make a spicier version</button>` : '');
  if (fam.length <= 1){ const why = (() => { const r = lv.filter(([, L]) => L.heat).map(([, L]) => `${L.name} tests use the ${LEVEL_LABEL[L.heat].toLowerCase()} one`); return 'Make an easier or harder version of this same problem. ' + (r.length ? r.join(' and ') + '.' : 'Choose which version each class level uses under Class levels.'); })();
    return b ? `<div class="hv-mini"><span class="fld-l m-0" title="${esc(why)}">Versions</span>${b}</div>` : ''; }
  return `<div class="hv-box"><div class="hv-h"><span class="fld-l m-0">Mild, medium and spicy versions</span>${fam.length > 1 ? `<span class="help">${fam.length} versions of this problem</span>` : ''}</div>
    ${fam.length > 1 ? `<div class="hv-list">${fam.map(row).join('')}</div>` : `<p class="help m-0">Make an easier or harder version of this same problem. ${(() => { const r = lv.filter(([, L]) => L.heat).map(([, L]) => `${esc(L.name)} tests use the ${LEVEL_LABEL[L.heat].toLowerCase()} one`); return r.length ? r.join(' and ') + ', so every class gets the same problems.' : 'Choose which version each class level uses under Class levels.'; })()}</p>`}
    ${b ? `<div class="flex gap-2 flex-wrap">${b}</div>` : ''}</div>`;
}
Object.assign(ACT, {
  'hv-make':b => { const r = heatMake(b.dataset.id, +b.dataset.dir); if (!r) return; if (!r.q){ S.ui.selId = r.id; S.ui.qScrollSel = true; renderBank(); return; }
    S.ui.selId = r.q.id; S.ui.qScrollSel = true; S.ui.search = ''; afterBankChange(true); toast(heatDidText(r), r.none ? '' : 'success'); },
  'pv-heat':b => { const shown = b.dataset.id, to = b.dataset.to, src = selIdOf(shown), LV = levelOf(S.config); if (!to || to === shown) return;
    const n = S.bank.find(x => x.id === to), nm = n ? LEVEL_LABEL[heatLv(n)].toLowerCase() : 'other';
    if (LV){ heatPinSet(LV.key, src, to); afterCfgChange(true); toast(`${LV.name} tests now use the ${nm} version of this problem`, 'success'); return; }
    heatSwapOnTest(src, to); afterCfgChange(true); toast(`This test now uses the ${nm} version`, 'success'); },
  'pv-heat-make':b => { const shown = b.dataset.id, src = selIdOf(shown), LV = levelOf(S.config), r = heatMake(shown, +b.dataset.dir); if (!r) return;
    const nq = r.q || r; if (LV) heatPinSet(LV.key, src, nq.id); else heatSwapOnTest(src, nq.id);
    if (r.q){ S.dirty = true; saveSoon(); }
    afterCfgChange(true); if (r.q) toast(`${heatDidText(r)} ${LV ? `${LV.name} tests use it now.` : 'It’s on this test now.'}`, r.none ? '' : 'success'); },
});
// The preview's ⋯ menu: the other versions, and making a milder or spicier one. Items: [act, label, hint, extra attributes, icon]
function heatMenuItems(id){
  const q = S.bank.find(x => x.id === id); if (!q) return [];
  const LV = levelOf(S.config), where = LV ? `On ${LV.name} tests` : 'On this test';
  const fam = famOf(q).filter(x => x !== q && !x.retired).sort((a, b) => heatRank(a) - heatRank(b)), out = [];
  fam.forEach(x => out.push(['pv-heat', `Use the ${LEVEL_LABEL[heatLv(x)].toLowerCase()} version`, `${where}: “${x.title}”`, ` data-to="${esc(x.id)}"`, LEVEL_ICON[heatLv(x)]]));
  if (S.config.period && typeof perFind === 'function' && perFind(S.config.period)){ const p = S.config.period, pinned = !!perPins(S.config, p)[selIdOf(id)];
    out.push(['per-swap', `A different question for ${p}…`, 'Same unit and skill; other periods keep theirs', '', '⇄']);
    if (pinned) out.push(['per-unpin', `Back to the test’s question for ${p}`, 'Undo this period’s own question', '', '↺']); }
  if (typeof twDialog === 'function') out.push(['tw-open', `Tweak this question…`, 'Same question with one change, like the direction flipped, for another period', '', '⇆']);
  if (typeof lvTwinKeys === 'function' && lvTwinKeys() && (!LV || LV.key !== 'regular')) out.push(['lv-twin', `${((S.config.heatPin || {}).regular || {})[selIdOf(id)] ? 'See' : 'Make'} the ${COURSES.regular.name} version…`, 'A milder copy, side by side with this one', '', '⇅']);
  [-1, 1].forEach(d => { const l = heatStep(q, d); if (l !== heatLv(q) && !famAt(q, l)) out.push(['pv-heat-make', `Make a ${d < 0 ? 'milder' : 'spicier'} version`, `A ${LEVEL_LABEL[l].toLowerCase()} copy of this problem, used ${LV ? `on ${LV.name} tests` : 'on this test'}`, ` data-dir="${d}"`, LEVEL_ICON[l]]); });
  return out;
}

/* ---------- Practice twin of a tests-only question ---------- */
async function twinDialog(id){
  const q = S.bank.find(x => x.id === id); if (!q) return;
  const r = await modal({title:'Make a practice twin', body:`<p class="mt-0">A twin is a practice copy of “${esc(q.title)}”. It tests the same skill, so students can practice it, while the original stays new for the test.</p>
    <fieldset class="grid gap-2 m-0 p-0" style="border:0"><legend class="fld-l mb-1">How to make it</legend>
      <label class="tog items-start"><input type="radio" name="tw-how" value="copy" checked><span><b>Copy it, and I’ll change the setup</b><span class="help" style="display:block">Opens the copy so you can change the story, the objects or what’s asked.</span></span></label></fieldset>`,
    actions:[{label:'Cancel', value:null}, {label:'Make the twin', kind:'primary', run:root => ($('input[name="tw-how"]:checked', root) || {}).value || 'copy'}]});
  if (!r) return;
  const base = Object.assign(clone(q), {id:uid(), title:q.title + ' (practice)', twinOf:q.id}); delete base.use; delete base.family; delete base.stats; delete base.usedIn; delete base.favorite; delete base.heatLock;
  let n = normalizeQuestion(base);
  S.bank.splice(S.bank.indexOf(q) + 1, 0, n); S.ui.selId = n.id; S.ui.qScrollSel = true; if (S.ui.fuse === 'test') S.ui.fuse = '';
  if (S.ui.ws !== 'bank') setWs('bank');
  afterBankChange(true); toast('Practice twin made. Change its setup so it isn’t the test question.', 'success');
}

/* ---------- Compare class levels: Regular, Honors and AP side by side, and change what each level gets ---------- */
// Which parts each level sees, and whether a question is on a level at all, are saved with the question,
// so every test, study guide, homework and practice page made for that level follows them.
const LVC = {open:false, src:null, changed:false, prevFocus:null};
// on a test, a level's hints are its hints on tests
function lvcLevels(){ const t = !!(LVC.src && LVC.src.doc) && isTestDoc(S.config); return COURSE_LEVELS.map(([k]) => { const L = Object.assign({key:k}, levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {name:k}); if (t) L.hints = !!L.testHints; return L; }); }
// rows: [{sid, title}], and for each level a map from sid to the question as that level prints it
function lvcBuild(){
  const src = LVC.src, Ls = lvcLevels(), cols = {};
  if (src.doc){
    const base = Object.assign(clone(effectiveCfg()), {versions:1, mods:[]}), seed = String(base.seedBase || base.seed || '').replace(/-(REG|HON|AP[12C]?)$/, '');
    const run = k => { try { return generateAll(S.bank, Object.assign(clone(base), {courseLevel:k, seed}))[0]; } catch { return null; } };
    const all = run(''), ids = [];
    (all ? all.sections.flatMap(s => s.items) : []).forEach(it => { const sid = it.srcId || it.id; if (!ids.includes(sid)) ids.push(sid); });
    Ls.forEach(L => { const v = run(L.key), m = new Map(); (v ? v.sections.flatMap(s => s.items) : []).forEach(it => m.set(it.srcId || it.id, it)); cols[L.key] = m; });
    // questions limited to other levels still get a row, so they can be put back
    (S.config.selected || []).forEach(id => { if (!ids.includes(id) && S.bank.some(q => q.id === id && !q.retired)) ids.push(id); });
    return {ids, cols, Ls};
  }
  const ids = src.ids.filter(id => S.bank.some(q => q.id === id));
  Ls.forEach(L => { const m = new Map(), cfg = {g:S.config.g, courseLevel:L.key, levelSet:S.config.levelSet, boxes:[], vis:{}, layout:{}, preview:Object.assign({}, S.config.preview || {}, {scale:100, contrast:false})};
    ids.forEach(id => { const q = S.bank.find(x => x.id === id); if (!q || !levelHas(q.courseLevels, L)) return; try { const it = instantiate(q, rngFor('lvc', id), cfg); it.num = ''; it.boxes = []; it.partBoxes = null; it.fillPage = false; it.blank = null; m.set(id, it); } catch {} });
    cols[L.key] = m; });
  return {ids, cols, Ls};
}
// This test's own choices for a level: leave a question off it, or give that level its own question in this spot
const lvcOnLvTest = (id, k) => levelHas((S.config.lvOnly || {})[id], {key:k});
const lvcPin = (k, sid) => ((S.config.heatPin || {})[k] || {})[sid] || '';
function lvcSwapHTML(sid, L){
  const q = S.bank.find(x => x.id === sid); if (!q) return '';
  const sel = new Set(S.config.selected || []), pin = lvcPin(L.key, sid), t = q.topic || 'General';
  const opts = S.bank.filter(x => x.id !== sid && !x.retired && (x.topic || 'General') === t && (!sel.has(x.id) || x.id === pin) && levelHas(x.courseLevels, L))
    .sort((a, b) => LEVELS.indexOf(heatOf(a)) - LEVELS.indexOf(heatOf(b)) || String(a.title).localeCompare(String(b.title))).slice(0, 80);
  if (pin && !opts.some(x => x.id === pin)){ const x = S.bank.find(y => y.id === pin); if (x) opts.unshift(x); }
  return `<select class="inp lvc-swap" data-lvc-swap="${esc(sid)}" data-k="${L.key}" aria-label="Question ${esc(L.name)} gets in this spot"><option value="">${pin ? 'Back to the test’s question' : `Give ${esc(L.name)} a different question…`}</option>${opts.map(x => `<option value="${esc(x.id)}"${x.id === pin ? ' selected' : ''}>${esc(x.title || 'Untitled')}${heatOf(x) ? ' · ' + LEVEL_LABEL[heatOf(x)] : ''}${x.family && x.family === q.family ? ' (version)' : ''}</option>`).join('')}</select>`;
}
function lvcCellHTML(sid, L, it){
  const q = S.bank.find(x => x.id === sid); if (!q) return '<div class="lvc-cell"></div>';
  const doc = !!LVC.src.doc;
  if (!it){
    const own = !levelHas(q.courseLevels, L), mine = doc && !lvcOnLvTest(sid, L.key);
    return `<div class="lvc-cell lvc-off" data-l="${esc(L.name)}"><p class="m-0">${own ? `Set for other levels in the question’s settings` : mine ? `Not on ${esc(L.name)}’s test` : `Not on ${esc(L.name)} ${esc(LVC.src.noun)}`}</p>${own ? `<button class="btn sm" data-lvc="q" data-id="${esc(sid)}" data-k="${L.key}">Use it for ${esc(L.name)} too</button>` : mine ? `<button class="btn sm" data-lvc="t" data-id="${esc(sid)}" data-k="${L.key}">Put it back</button>` : ''}</div>`;
  }
  const hq = S.bank.find(x => x.id === it.id) || q, cfg = {g:S.config.g, courseLevel:L.key, levelSet:S.config.levelSet, boxes:[], vis:{}, layout:{}, preview:Object.assign({}, S.config.preview || {}, {scale:100, contrast:false})};
  const raw = hq.type === 'numerical' ? hq.parts || [] : [], lab = (p, j) => String((p && p.label) || String.fromCharCode(97 + j));
  const parts = raw.length > 1 ? `<span class="lvc-parts" role="group" aria-label="Parts ${esc(L.name)} sees"><span class="lvc-pl">Parts</span>${raw.map((p, j) => { const on = levelHas(p.levels, L); return `<button class="rl-pt${on ? ' on' : ''}" data-lvc="p" data-id="${esc(hq.id)}" data-j="${j}" data-k="${L.key}" aria-pressed="${on}" title="${esc(`(${lab(p, j)}) ${String(p.prompt || '').replace(/<[^>]+>/g, '')}`.slice(0, 160))}">${esc(lab(p, j))}</button>`; }).join('')}</span>` : '';
  let body = ''; try { body = questionHTML(Object.assign({}, it, {num:'', boxes:[], partBoxes:null, fillPage:false, blank:null}), cfg, 'exam'); } catch (e){ body = `<p class="help">${esc(e.message)}</p>`; }
  const own = hq.id !== sid && !(q.family && hq.family === q.family);
  return `<div class="lvc-cell${own ? ' lvc-own' : ''}" data-l="${esc(L.name)}"><div class="lvc-bar">${parts}<button class="linkbtn lvc-drop" data-lvc="${doc ? 't' : 'q'}" data-id="${esc(sid)}" data-k="${L.key}" title="${doc ? `Leave this question off ${esc(L.name)}’s test` : `Leave this question off ${esc(L.name)} ${esc(LVC.src.noun)}`}">Leave off</button></div>
    ${own ? `<p class="lvc-ver lvc-ownv">${esc(L.name)} gets its own question here: <b>${esc(hq.title || 'Untitled')}</b></p>` : hq.id !== sid ? `<p class="lvc-ver">${esc(L.name)} prints the ${esc(LEVEL_LABEL[heatOf(hq)] ? LEVEL_LABEL[heatOf(hq)].toLowerCase() : 'other')} version</p>` : ''}
    <div class="paper mini lvc-paper" style="${typeof rlPaperVars === 'function' ? rlPaperVars() : ''}">${body}</div>
    ${doc ? lvcSwapHTML(sid, L) : ''}</div>`;
}
// Add a question to just one level (or two) of this test
function lvcAddHTML(Ls){
  const A = LVC.add = Object.assign({k:Ls[Ls.length - 1].key, t:'', id:''}, LVC.add || {}), sel = new Set(S.config.selected || []);
  const units = unitsOf(S.bank.filter(q => !q.retired)); if (!A.t || !units.includes(A.t)) A.t = (S.gen[0] && S.gen[0].sections.flatMap(x => x.items)[0] || {}).topic || units[0] || '';
  const qs = S.bank.filter(q => !q.retired && !sel.has(q.id) && (q.topic || 'General') === A.t && levelHas(q.courseLevels, {key:A.k})).sort((a, b) => LEVELS.indexOf(heatOf(a)) - LEVELS.indexOf(heatOf(b)));
  return `<div class="lvc-add"><b>Add a question for one level</b><span class="help">It goes on this test for that level only.</span>
    <div class="lvc-add-f"><select class="inp" data-lvc-add="k" aria-label="Level">${Ls.map(L => `<option value="${L.key}"${A.k === L.key ? ' selected' : ''}>${esc(L.name)} only</option>`).join('')}</select>
    <select class="inp" data-lvc-add="t" aria-label="Unit">${units.map(u => `<option${u === A.t ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select>
    <select class="inp" data-lvc-add="id" aria-label="Question"><option value="" hidden>Choose a question…</option>${qs.map(q => `<option value="${esc(q.id)}">${esc(q.title || 'Untitled')}${heatOf(q) ? ' · ' + LEVEL_LABEL[heatOf(q)] : ''}${qTest(q) ? ' · tests only' : ''}</option>`).join('')}</select>
    <button class="btn sm primary" data-lvc="add">Add</button></div></div>`;
}
// ---- Grid view: every question and level on one screen; click a cell to edit it in the side panel ----
const lvcSig = it => it ? it.id + '|' + (it.parts || []).map(p => p.label).join(',') : '-';
function lvcPartsHTML(hq, L, small){
  const raw = hq.type === 'numerical' ? hq.parts || [] : [], lab = (p, j) => String((p && p.label) || String.fromCharCode(97 + j));
  if (raw.length < 2) return '';
  return `<span class="lvc-parts${small ? ' lvp-parts' : ''}" role="group" aria-label="Parts ${esc(L.name)} sees">${small ? '' : '<span class="lvc-pl">Parts</span>'}${raw.map((p, j) => { const on = levelHas(p.levels, L); return `<button class="rl-pt${on ? ' on' : ''}" data-lvc="p" data-id="${esc(hq.id)}" data-j="${j}" data-k="${L.key}" aria-pressed="${on}" title="${esc(`${on ? 'Hide' : 'Show'} part (${lab(p, j)}) for ${L.name}: ${String(p.prompt || '').replace(/<[^>]+>/g, '')}`.slice(0, 160))}">${esc(lab(p, j))}</button>`; }).join('')}</span>`;
}
function lvcGridCell(sid, L, it, n){
  const q = S.bank.find(x => x.id === sid), doc = !!LVC.src.doc, sel = LVC.sel && LVC.sel.sid === sid && LVC.sel.k === L.key ? ' sel' : '';
  const open = (label, inner) => `<button class="lvp-open" data-lvc="open" data-id="${esc(sid)}" data-k="${L.key}" aria-label="${esc(`Question ${n}, ${L.name}: ${label}. Open to edit.`)}">${inner}</button>`;
  if (!it){ const own = !levelHas(q.courseLevels, L);
    return `<div class="lvp-cell lvp-off${sel}">${open(own ? 'other levels only' : 'left off', `<span class="lvp-t">${own ? 'Other levels only' : 'Left off'}</span>`)}<button class="lvp-back" data-lvc="${own || !doc ? 'q' : 't'}" data-id="${esc(sid)}" data-k="${L.key}" title="Put it back on ${esc(L.name)}">Put back</button></div>`; }
  const hq = S.bank.find(x => x.id === it.id) || q, ownQ = hq.id !== sid && !(q.family && hq.family === q.family), ver = hq.id !== sid && !ownQ;
  const tag = ownQ ? `<span class="lvp-t lvp-ownt">Own: ${esc(hq.title || 'Untitled')}</span>` : ver ? `<span class="lvp-t lvp-vert">${esc(LEVEL_LABEL[heatOf(hq)] || 'Other')} version</span>` : '';
  const hint = L.hints && String(hq.hint || '').trim() ? '<span class="lvp-hint">Hint</span>' : '';
  return `<div class="lvp-cell${ownQ ? ' own' : ''}${sel}">${open(ownQ ? 'its own question, ' + (hq.title || '') : ver ? 'a different version' : 'on', `${tag}<span class="lvp-pts">${fmtNum(+it.points || 0)} pts${hint}</span>`)}${lvcPartsHTML(hq, L, true)}<button class="lvp-x" data-lvc="${doc ? 't' : 'q'}" data-id="${esc(sid)}" data-k="${L.key}" title="Leave this question off ${esc(L.name)}" aria-label="Leave question ${n} off ${esc(L.name)}">×</button></div>`;
}
function lvcLevelHead(L){
  const Ls = levelFill(L.key, (S.config.levelSet || {})[L.key]), open = LVC.setOpen === L.key ? ' open' : '';
  const sum = [L.hints ? 'hints' : '', L.scaffold ? 'work boxes' : L.open ? 'open work box' : '', L.four ? 'A to D' : '', L.heat ? LEVEL_LABEL[L.heat].toLowerCase() + ' versions' : ''].filter(Boolean).join(', ') || 'standard';
  return `<div class="lvc-h lvp-h"><span class="lvp-hn">${esc(L.name)}</span><details class="lvp-set" data-k="${L.key}"${open}><summary class="linkbtn">${esc(sum)}</summary><div class="lvp-pop">
    <label class="fld m-0"><span class="fld-l">Versions</span><select class="inp" data-lvc-heat="${L.key}"><option value="">The test’s own</option>${LEVELS.map(h => `<option value="${h}"${Ls.heat === h ? ' selected' : ''}>${LEVEL_LABEL[h]} versions</option>`).join('')}</select></label>
    ${Object.keys(LEVEL_FLAGS).map(f => `<label class="tog"><input type="checkbox" data-lvc-flag="${L.key}" data-f="${f}"${Ls[f] ? ' checked' : ''}><span>${esc(LEVEL_FLAGS[f])}</span></label>`).join('')}</div></details></div>`;
}
function lvcDrawerHTML(ids, cols, Ls){
  const S0 = LVC.sel; if (!S0) return '';
  if (S0.add){ LVC.add = Object.assign(LVC.add || {}, {k:S0.add}); return `<aside class="lvp-dr" tabindex="-1" aria-label="Add a question for one level"><div class="lvp-dh"><b>Add a question</b><button class="btn sm" data-lvc="dclose">Close</button></div>${lvcAddHTML(Ls)}</aside>`; }
  const n = ids.indexOf(S0.sid), L = Ls.find(x => x.key === S0.k), q = S.bank.find(x => x.id === S0.sid); if (n < 0 || !L || !q) return '';
  const hintL = Ls.filter(x => x.hints).map(x => x.name);
  return `<aside class="lvp-dr" tabindex="-1" aria-label="Question ${n + 1} for ${esc(L.name)}"><div class="lvp-dh"><div class="min-w-0"><b class="block truncate">${n + 1}. ${esc(q.title || 'Untitled')}</b><span class="help">${esc(q.topic || 'General')}</span></div><button class="btn sm" data-lvc="dclose">Close</button></div>
    <div class="seg lvp-lv" role="group" aria-label="Level">${Ls.map(x => `<button data-lvc="open" data-id="${esc(S0.sid)}" data-k="${x.key}" aria-pressed="${x.key === L.key}">${esc(x.name)}</button>`).join('')}</div>
    <div class="lvp-nav"><button class="btn sm" data-lvc="open" data-id="${esc(ids[n - 1] || '')}" data-k="${L.key}"${n > 0 ? '' : ' disabled'}>Previous question</button><button class="btn sm" data-lvc="open" data-id="${esc(ids[n + 1] || '')}" data-k="${L.key}"${n < ids.length - 1 ? '' : ' disabled'}>Next question</button></div>
    ${lvcCellHTML(S0.sid, L, cols[L.key].get(S0.sid))}
    <label class="lvc-hint"><span>Hint${hintL.length ? ` (shows for ${esc(hintL.join(' and '))})` : ' (no level shows hints right now)'}</span><textarea class="inp" rows="2" data-lvc-hint="${esc(S0.sid)}" placeholder="A nudge, like the equation to start from">${esc(q.hint || '')}</textarea></label></aside>`;
}
function lvcHTML(){
  const {ids: all, cols, Ls} = lvcBuild(), doc = !!LVC.src.doc, view = LVC.view || 'grid';
  const differs = sid => new Set(Ls.map(L => lvcSig(cols[L.key].get(sid)))).size > 1;
  const ids = LVC.diff ? all.filter(differs) : all, num = sid => all.indexOf(sid) + 1;
  const tools = `<div class="lvp-tools"><div class="seg" role="group" aria-label="View"><button data-lvc="view" data-v="grid" aria-pressed="${view === 'grid'}">Grid</button><button data-lvc="view" data-v="paper" aria-pressed="${view === 'paper'}">Papers</button></div>
    <label class="tog m-0"><input type="checkbox" data-lvc-diff${LVC.diff ? ' checked' : ''}><span>Only questions that differ <span class="help">(${all.filter(differs).length} of ${all.length})</span></span></label>
    <details class="menu lvp-quick"><summary class="btn sm">Quick setup</summary><div class="menu-pop" role="menu">
      <button role="menuitem" data-lvc="ladder"><b>Step the parts up by level</b><span class="help">On multi-part questions, ${esc(Ls[0].name)} gets the first part and ${esc(Ls[Ls.length - 1].name)} gets them all</span></button>
      <button role="menuitem" data-lvc="allparts"><b>Every level sees every part</b><span class="help">Undo all part choices on these questions</span></button></div></details>
    ${LVC.undo ? '<button class="btn sm" data-lvc="undo">Undo</button>' : ''}</div>`;
  const totals = Ls.map(L => { const its = [...cols[L.key].values()]; return {n:its.length, pts:its.reduce((a, it) => a + (+it.points || 0), 0)}; });
  let body;
  if (view === 'grid'){
    const rows = ids.map(sid => { const q = S.bank.find(x => x.id === sid); if (!q) return ''; const n = num(sid), only = doc && ((S.config.lvOnly || {})[sid] || []).length ? S.config.lvOnly[sid].map(k => (Ls.find(L => L.key === k) || {}).name || k).join(' and ') + ' only' : '';
      return `<div class="lvp-row"><button class="lvp-q" data-lvc="open" data-id="${esc(sid)}" data-k="${(LVC.sel && LVC.sel.k) || Ls[0].key}"><span class="lvc-n">${n}</span><span class="min-w-0"><b>${esc(q.title || 'Untitled')}</b><span class="help">${esc(q.topic || 'General')}${heatOf(q) ? ' · ' + LEVEL_LABEL[heatOf(q)] : ''}${only ? ` · <b>${esc(only)}</b>` : ''}</span></span></button>${Ls.map(L => lvcGridCell(sid, L, cols[L.key].get(sid), n)).join('')}</div>`; }).join('');
    body = `<div class="lvp-grid" style="--n:${Ls.length}"><div class="lvp-row lvp-hrow"><div class="lvp-corner">${all.length} question${all.length === 1 ? '' : 's'}</div>${Ls.map(lvcLevelHead).join('')}</div>
      ${rows || `<p class="help p-4">${LVC.diff ? 'Every level gets the same questions and parts.' : 'No questions to compare yet.'}</p>`}
      <div class="lvp-row lvp-trow"><div class="lvp-corner">Total</div>${Ls.map((L, i) => `<div class="lvp-tot"><b>${totals[i].n} question${totals[i].n === 1 ? '' : 's'}, ${fmtNum(totals[i].pts)} pts</b>${doc ? `<button class="linkbtn" data-lvc="addfor" data-k="${L.key}">+ Add one for ${esc(L.name)} only</button>` : ''}</div>`).join('')}</div></div>`;
  } else {
    const hintL = Ls.filter(L => L.hints).map(L => L.name);
    const rows = ids.map(sid => { const q = S.bank.find(x => x.id === sid); if (!q) return '';
      return `<div class="lvc-row"><div class="lvc-q"><span class="lvc-n">${num(sid)}</span><div class="min-w-0"><b>${esc(q.title || 'Untitled')}</b><span class="help">${esc(q.topic || 'General')}${heatOf(q) ? ' · ' + LEVEL_LABEL[heatOf(q)] : ''}</span>
        ${hintL.length ? `<label class="lvc-hint"><span>Hint for ${esc(hintL.join(' and '))}</span><textarea class="inp" rows="2" data-lvc-hint="${esc(sid)}" placeholder="A nudge, like the equation to start from">${esc(q.hint || '')}</textarea></label>` : ''}</div></div>
        ${Ls.map(L => lvcCellHTML(sid, L, cols[L.key].get(sid))).join('')}</div>`; }).join('');
    body = `<div class="lvc-grid" style="--n:${Ls.length}"><div class="lvc-row lvc-hrow"><div></div>${Ls.map(lvcLevelHead).join('')}</div>${rows || '<p class="help p-4">No questions to compare yet.</p>'}${doc ? lvcAddHTML(Ls) : ''}</div>`;
  }
  return `<div class="lvc-head"><div class="min-w-0"><h2 id="lvc-t">Compare class levels</h2><p class="help m-0">${esc(LVC.src.title)}. Click any square to see that level’s question and change it. Same numbers in every column.</p>${tools}</div><button class="btn" data-lvc="close">Done</button></div>
    <div class="lvp-main${view === 'grid' && LVC.sel ? ' with-dr' : ''}">${body}${view === 'grid' ? lvcDrawerHTML(all, cols, Ls) : ''}</div>`;
}
// Parts step up by level: with 4 parts and 3 levels, 1, 3 and 4 parts
function lvcLadder(reset){
  const {ids, cols, Ls} = lvcBuild(), qs = new Set(ids);
  Ls.forEach(L => cols[L.key].forEach(it => qs.add(it.id)));
  const undo = [], m = Ls.length; let n = 0;
  qs.forEach(id => { const q = S.bank.find(x => x.id === id); if (!q || q.type !== 'numerical' || (q.parts || []).length < 2) return;
    undo.push({id, lv:q.parts.map(p => p.levels ? p.levels.slice() : p.levels)}); const N = q.parts.length;
    const cnt = Ls.map((L, i) => i === m - 1 ? N : Math.max(1, Math.round(N * (i + 1) / m)));
    q.parts.forEach((p, j) => { const on = reset ? Ls.map(L => L.key) : Ls.filter((L, i) => j < cnt[i]).map(L => L.key); p.levels = on.length === COURSE_LEVELS.length ? [] : on; }); n++; });
  if (!n){ toast('None of these questions has more than one part'); return; }
  LVC.undo = undo; LVC.changed = true; S.dirty = true; saveSoon(); lvcRender();
  toast(reset ? `Every level sees every part on ${n} question${n === 1 ? '' : 's'}` : `Stepped the parts on ${n} question${n === 1 ? '' : 's'}`, 'success');
}
function lvcRender(){ const el = $('#lvc-root .lvc-box'); if (!el) return; const y = el.scrollTop, od = $('.lvp-set[open]', el), dr = $('.lvp-dr', el), dy = dr ? dr.scrollTop : 0; LVC.setOpen = od ? od.dataset.k : ''; el.innerHTML = lvcHTML(); const d2 = $('.lvp-dr', el); if (d2) d2.scrollTop = dy; const h = $('.lvc-head', el); if (h) el.style.setProperty('--lvc-top', h.offsetHeight + 'px'); el.scrollTop = y; }
function lvcOpen(src){
  if (!src || (!src.doc && !(src.ids || []).length)){ toast('Add some questions first', 'error'); return; }
  LVC.src = Object.assign({noun:'tests', title:''}, src); LVC.sel = null; LVC.undo = null; LVC.add = null; LVC.changed = false; LVC.cfg = false; LVC.prevFocus = document.activeElement;
  let root = $('#lvc-root'); if (!root){ root = document.createElement('div'); root.id = 'lvc-root'; document.body.appendChild(root); }
  root.innerHTML = `<div class="lvc-back"><div class="lvc-box" role="dialog" aria-modal="true" aria-labelledby="lvc-t" tabindex="-1"></div></div>`;
  LVC.open = true; lvcRender(); const b = $('#lvc-root [data-lvc="close"]'); if (b) b.focus();
}
function lvcClose(){
  const root = $('#lvc-root'); if (root) root.innerHTML = ''; LVC.open = false;
  if (LVC.changed){ S.dirty = true; saveSoon(); if (S.ui.ws === 'bank') renderBank(); else if (S.ui.ws === 'gen'){ try { if (LVC.cfg && typeof afterCfgChange === 'function') afterCfgChange(true); else { regen(); renderPreview(); } } catch {} } }
  if (LVC.prevFocus && LVC.prevFocus.focus && document.contains(LVC.prevFocus)) LVC.prevFocus.focus();
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#lvc-root [data-lvc]'); if (!b) { if (e.target.classList && e.target.classList.contains('lvc-back')) lvcClose(); return; }
  e.preventDefault(); e.stopPropagation();
  const a = b.dataset.lvc; if (a === 'close') return lvcClose();
  const F = sel => { const f = $(sel) || $('#lvc-root [data-lvc="close"]'); if (f) f.focus(); };
  if (a === 'open'){ if (!b.dataset.id) return; const nav = b.closest('.lvp-nav') ? b.textContent : '', seg = !!b.closest('.lvp-lv'); LVC.view = 'grid'; LVC.sel = {sid:b.dataset.id, k:b.dataset.k}; lvcRender();
    if (nav){ const x = $$('#lvc-root .lvp-nav button').find(y => y.textContent === nav && !y.disabled); if (x){ x.focus(); return; } }
    if (seg) return F(`#lvc-root .lvp-lv [data-k="${b.dataset.k}"]`); return F('#lvc-root .lvp-dr'); }
  if (a === 'addfor'){ LVC.sel = {add:b.dataset.k}; lvcRender(); return F('#lvc-root .lvp-dr'); }
  if (a === 'dclose'){ const p = LVC.sel || {}; LVC.sel = null; lvcRender(); return F(p.sid ? `#lvc-root .lvp-open[data-id="${CSS.escape(p.sid)}"][data-k="${p.k}"]` : '#lvc-root [data-lvc="addfor"]'); }
  if (a === 'view'){ LVC.view = b.dataset.v; lvcRender(); return F(`#lvc-root [data-lvc="view"][data-v="${b.dataset.v}"]`); }
  if (a === 'ladder' || a === 'allparts'){ const m = b.closest('details'); if (m) m.open = false; lvcLadder(a === 'allparts'); return F('#lvc-root [data-lvc="undo"]'); }
  if (a === 'undo'){ (LVC.undo || []).forEach(u => { const q = S.bank.find(x => x.id === u.id); if (q) q.parts.forEach((p, j) => { if (u.lv[j] === undefined) delete p.levels; else p.levels = u.lv[j]; }); }); LVC.undo = null; LVC.changed = true; S.dirty = true; saveSoon(); lvcRender(); toast('Parts are back the way they were'); return F('#lvc-root [data-lvc="view"]'); }
  if (a === 'add'){ const A = LVC.add || {}, id = ($('#lvc-root [data-lvc-add="id"]') || {}).value; if (!id){ toast('Choose a question to add', 'error'); return; }
    const c = S.config; c.selected = (c.selected || []).concat(id); c.lvOnly = Object.assign({}, c.lvOnly, {[id]:[A.k]}); A.id = ''; LVC.changed = true; LVC.cfg = true; saveSoon(); lvcRender();
    toast('Added for ' + ((lvcLevels().find(L => L.key === A.k) || {}).name || A.k) + ' only', 'success'); return; }
  if (a === 't'){ const c = S.config, id = b.dataset.id, k = b.dataset.k, cur = Array.isArray((c.lvOnly || {})[id]) && c.lvOnly[id].length ? c.lvOnly[id].slice() : COURSE_LEVELS.map(x => x[0]);
    const nx = cur.includes(k) ? cur.filter(x => x !== k) : cur.concat(k);
    if (!nx.length){ toast('Keep it on at least one level, or take it off the test', 'error'); return; }
    c.lvOnly = Object.assign({}, c.lvOnly); if (nx.length === COURSE_LEVELS.length) delete c.lvOnly[id]; else c.lvOnly[id] = COURSE_LEVELS.map(x => x[0]).filter(x => nx.includes(x));
    LVC.changed = true; LVC.cfg = true; saveSoon(); lvcRender(); const f = $(`#lvc-root [data-lvc="t"][data-id="${CSS.escape(id)}"][data-k="${k}"]`) || $('#lvc-root [data-lvc="close"]'); if (f) f.focus(); return; }
  const q = S.bank.find(x => x.id === b.dataset.id); if (!q) return;
  if (a === 'q'){ const v = toggleLvl(q.courseLevels, b.dataset.k); if (!v) return; q.courseLevels = v; }
  if (a === 'p'){ const p = (q.parts || [])[+b.dataset.j]; if (!p) return; const L = {key:b.dataset.k};
    if (levelHas(p.levels, L) && q.parts.filter(x => levelHas(x.levels, L)).length <= 1){ toast('Leave at least one part on for each level', 'error'); return; }
    const v = toggleLvl(p.levels, b.dataset.k); if (!v) return; p.levels = v; }
  LVC.changed = true; S.dirty = true; saveSoon(); lvcRender();
  const f = $(`#lvc-root [data-lvc="${a}"][data-id="${CSS.escape(b.dataset.id)}"][data-k="${b.dataset.k}"]${a === 'p' ? `[data-j="${b.dataset.j}"]` : ''}`) || $('#lvc-root [data-lvc="close"]'); if (f) f.focus();
}, true);
document.addEventListener('change', e => { const t = e.target; if (!t.dataset || !t.closest || !t.closest('#lvc-root')) return;
  if (t.dataset.lvcDiff != null){ LVC.diff = t.checked; lvcRender(); const f = $('#lvc-root [data-lvc-diff]'); if (f) f.focus(); return; }
  if (t.dataset.lvcFlag || t.dataset.lvcHeat){ const k = t.dataset.lvcFlag || t.dataset.lvcHeat, c = S.config; c.levelSet = Object.assign({}, c.levelSet); c.levelSet[k] = levelFill(k, c.levelSet[k]);
    if (t.dataset.lvcHeat) c.levelSet[k].heat = t.value; else c.levelSet[k][t.dataset.f] = t.checked;
    LVC.changed = true; LVC.cfg = true; saveSoon(); lvcRender(); const f = $(t.dataset.lvcHeat ? `#lvc-root [data-lvc-heat="${k}"]` : `#lvc-root [data-lvc-flag="${k}"][data-f="${t.dataset.f}"]`); if (f) f.focus(); return; }
  if (t.dataset.lvcSwap != null){ const sid = t.dataset.lvcSwap, k = t.dataset.k; if (t.value) heatPinSet(k, sid, t.value); else { const m = (S.config.heatPin || {})[k]; if (m) delete m[sid]; }
    LVC.changed = true; LVC.cfg = true; saveSoon(); lvcRender(); const f = $(`#lvc-root [data-lvc-swap="${CSS.escape(sid)}"][data-k="${k}"]`); if (f) f.focus(); return; }
  if (t.dataset.lvcAdd){ LVC.add = Object.assign(LVC.add || {}, {[t.dataset.lvcAdd]:t.value}); if (t.dataset.lvcAdd !== 'id'){ lvcRender(); const f = $(`#lvc-root [data-lvc-add="${t.dataset.lvcAdd}"]`); if (f) f.focus(); } return; }
  if (t.dataset.lvcHint == null) return; const q = S.bank.find(x => x.id === t.dataset.lvcHint); if (!q) return; q.hint = t.value; if (!q.hint.trim()) delete q.hint; LVC.changed = true; S.dirty = true; saveSoon(); }, true);
// above any open dialog: Esc and Tab stay inside the comparison
window.addEventListener('keydown', e => {
  if (!LVC.open) return;
  if (e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); const od = $('#lvc-root details[open]'); if (od){ od.open = false; const sm = $('summary', od); if (sm) sm.focus(); return; }
    if (LVC.sel){ const p = LVC.sel; LVC.sel = null; lvcRender(); const f = p.sid && $(`#lvc-root .lvp-open[data-id="${CSS.escape(p.sid)}"][data-k="${p.k}"]`); if (f) f.focus(); return; } lvcClose(); return; }
  if (e.key === 'Tab'){ const box = $('#lvc-root .lvc-box'); if (!box) return; e.stopImmediatePropagation();
    const f = $$('button:not([disabled]),textarea,input,select', box); if (!f.length) return; const first = f[0], last = f[f.length - 1];
    if (!box.contains(document.activeElement)){ e.preventDefault(); first.focus(); } else if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); } }
}, true);

/* ---------- Class periods: every period gets its own numbers, and can get its own question in any spot ----------
   A period uses its course's class level (Settings, Courses I teach). Its seed adds the period to the level's seed,
   so each period prints new numbers, and Version A and B inside a period still differ from each other.
   cfg.perPin[period][question on the test] = the question that period prints in that spot instead. */
const perTab = p => /^Period\s+/i.test(p) ? 'P' + p.replace(/^Period\s+/i, '') : p;
const perSlug = p => perTab(p).replace(/[^A-Za-z0-9]+/g, '').toUpperCase().slice(0, 12) || 'P';
// The periods that take one of the teacher's courses, in number order: [{p:'Period 1', k:'honors', tab:'P1'}]
function perList(){
  const pc = (S.meta && S.meta.perCourse) || {}, mine = new Set(myCourses());
  return Object.keys(pc).filter(p => mine.has(pc[p]) && LEVEL_SEED[pc[p]]).sort(perNumCmp).map(p => ({p, k:pc[p], tab:perTab(p)}));
}
function perFind(p){ return perList().find(x => x.p === p) || null; }
// The periods a test is built for. A test set to one level starts with that course's periods (All levels: every period);
// the teacher's ticks in Build for all periods count for the level they were made at.
// On a period tab the test's own level (perHome, kept when the tab opened) counts, not the tab's course.
const perLv = c => { const k = c && (c.period && c.perHome !== undefined ? c.perHome : c.courseLevel); return k && LEVEL_SEED[k] ? k : ''; };
function perSkipSet(c){
  c = c || S.config; const lv = perLv(c);
  const old = c.period && c.perHome === undefined; // a period tab opened before the test's own level was kept
  if (c.perSkipLv !== undefined ? (c.perSkipLv === lv || old) : (!lv || (old && c.perSkip))) return new Set(c.perSkip || []);
  return new Set(perList().filter(P => lv && P.k !== lv).map(P => P.p));
}
const perOn = c => { const s = perSkipSet(c); return perList().filter(P => !s.has(P.p)); };
const perBase = c => c.seedBase || String(c.seed || '').replace(/-(REG|HON|AP[12C]?)(-[A-Z0-9]+)?$/, '');
const perPins = (c, p) => ((c.perPin || {})[p]) || {};
const perPinCount = (c, p) => Object.keys(perPins(c, p)).filter(id => (c.selected || []).includes(id)).length;
// Set a config up for one period (the test's own setup otherwise)
function perApply(c, P){
  const base = perBase(c); if (!c.period) c.perHome = c.courseLevel || ''; c.seedBase = base; c.courseLevel = P.k; c.period = P.p; c.seed = `${base}-${LEVEL_SEED[P.k]}-${perSlug(P.p)}`;
  // An empty class line prints "Honors Physics, Period 1" (classLine). A typed line stays, unless it names a period, which would be wrong for this one.
  const was = ownCourse(c.course);
  if (!was || was === String(c.courseAuto || '').trim() || /\bperiods?\b|\bp\d/i.test(was)) c.course = '';
  delete c.courseAuto;
  return c;
}
function setPeriod(p){
  const c = S.config;
  if (!p){ setCourseLevel(c.period && c.perHome !== undefined ? c.perHome : c.courseLevel || ''); return; } // back to the test's own level
  const P = perFind(p); if (!P){ toast('That period isn’t set to a course. Check Courses I teach.', 'error'); return; }
  perApply(c, P);
  const t = libAutoName(c), match = S.history.find(e => e.config && e.config.seed === c.seed && (e.title === t || e.config.title === c.title));
  S.ui.libId = match ? match.id : null; c.saveName = match && match.title !== t ? match.title : '';
  afterCfgChange(true);
  const n = perPinCount(c, p);
  toast(`${P.p}: ${COURSES[P.k].name}, its own numbers${n ? ` and ${n} question${n === 1 ? '' : 's'} of its own` : ''}`, 'success');
}
// The period tabs in the toolbar, shown once at least two periods have a course
function perTabsHTML(){
  const L = perList(); if (L.length < 2) return '';
  const cur = S.config.period || '';
  let last = '';
  const tabs = L.map(P => { const gap = last && last !== P.k; last = P.k; const n = perPinCount(S.config, P.p);
    return `<button data-act="per-set" data-p="${esc(P.p)}" aria-pressed="${cur === P.p}" class="${gap ? 'per-gap' : ''}" title="${esc(COURSES[P.k].name)}, ${esc(P.p)}: its own numbers${n ? `, ${n} question${n === 1 ? '' : 's'} of its own` : ''}">${esc(P.tab)}</button>`; }).join('');
  const curP = cur && L.find(P => P.p === cur), nCur = curP ? perPinCount(S.config, cur) : 0;
  return `<div class="seg per-tabs" role="group" aria-label="Class period"><button data-act="per-set" data-p="" aria-pressed="${!cur}" title="No period: the test for a class level, or for every level">All</button>${tabs}</div>${nCur ? `<span class="per-note" title="Tweaked or swapped questions only this period gets">${esc(curP.tab)}: ${nCur} question${nCur === 1 ? '' : 's'} of its own</span>` : ''}${menuHTML('Periods', [['per-build', 'Build for all periods…', 'Versions, scenarios and printing for every period in one step'], ['per-grid', 'Compare periods…', 'Every period side by side: which question each one gets, and checks that they match']], false, {sm:true, tip:'Build or compare the test for every period'})}`;
}

/* ----- How closely a question matches the one it stands in for ----- */
const perParts = q => q && q.type === 'numerical' ? (q.parts || []).length : 1;
function perFit(orig, q){
  if (!orig || !q || orig.id === q.id) return {ok:true, diffs:[]};
  const d = []; // points can differ: on the test a period's tweak is worth what the question it stands in for is worth (ptsSet)
  if (perParts(orig) !== perParts(q)) d.push(`${perParts(q)} part${perParts(q) === 1 ? '' : 's'}, not ${perParts(orig)}`);
  if (heatLv(orig) !== heatLv(q)) d.push(`${LEVEL_LABEL[heatLv(q)].toLowerCase()}, not ${LEVEL_LABEL[heatLv(orig)].toLowerCase()}`);
  if (orig.type !== q.type) d.push(`${(TYPE_LABEL[q.type] || q.type).toLowerCase()}, not ${(TYPE_LABEL[orig.type] || orig.type).toLowerCase()}`);
  const so = String(orig.standards || '').toLowerCase().split(/[,;]+/).map(s => s.trim()).filter(Boolean), sq = String(q.standards || '').toLowerCase().split(/[,;]+/).map(s => s.trim()).filter(Boolean);
  if (so.length && !so.some(s => sq.includes(s))) d.push('a different standard');
  const lo = qTopics(orig), lq = qTopics(q), lessonOff = !!lo.length && !topicsOverlap(orig, q);
  if (lessonOff) d.push(lq.length ? `topic: ${lq.join(', ')}` : 'no topic');
  return {ok:!d.length, diffs:d, lessonOff};
}
// Questions a period could use in place of one on the test: the same unit, on its level, not already on the test
function perCands(src, P){
  const q0 = S.bank.find(x => x.id === src); if (!q0) return [];
  const sel = new Set(S.config.selected || []), mine = perPins(S.config, P.p)[src], L = {key:P.k}, t = q0.topic || 'General', root = twRoot(q0);
  // A tweak is the same scenario as its original: tweaks of this question are offered (marked tw), tweaks of another question on the test never are
  const other = new Set(S.bank.filter(x => sel.has(x.id) && x.id !== src).map(twRoot)); other.delete(root);
  return S.bank.filter(x => x.id !== src && !x.retired && (x.topic || 'General') === t && (!sel.has(x.id) || x.id === mine) && (!other.has(twRoot(x)) || x.id === mine) && levelHas(x.courseLevels, L))
    .map(x => ({q:x, fit:perFit(q0, x), tw:twRoot(x) === root})).sort((a, b) => (a.fit.lessonOff ? 1 : 0) - (b.fit.lessonOff ? 1 : 0) || a.fit.diffs.length - b.fit.diffs.length || String(a.q.title).localeCompare(String(b.q.title))).slice(0, 120);
}
function perPinSet(p, src, id){
  const c = S.config; c.perPin = c.perPin || {}; const m = c.perPin[p] = c.perPin[p] || {};
  if (id && id !== src) m[src] = id; else delete m[src];
  if (!Object.keys(m).length) delete c.perPin[p];
}
// The other periods of the same course that already print a question
const perUsedBy = (id, P) => perList().filter(x => x.k === P.k && x.p !== P.p && Object.values(perPins(S.config, x.p)).includes(id)).map(x => x.p);

async function perSwapDialog(shown){
  const P = perFind(S.config.period); if (!P) return;
  const src = selIdOf(shown), q0 = S.bank.find(x => x.id === src); if (!q0) return;
  const cur = perPins(S.config, P.p)[src] || '', list = perCands(src, P);
  const fitTxt = f => f.ok ? '<span class="per-ok">Matches: same parts and heat</span>' : `<span class="per-warn">${esc(f.diffs.join(', '))}</span>`;
  const row = (id, title, sub, f, checked) => `<label class="per-opt"><input type="radio" name="per-q" value="${esc(id)}"${checked ? ' checked' : ''}><span><b>${esc(title || 'Untitled')}</b><span class="help block">${sub}</span>${f ? fitTxt(f) : ''}</span></label>`;
  const body = `<div class="grid gap-3"><p class="m-0">${esc(P.p)} (${esc(COURSES[P.k].name)}) gets this question in place of “${esc(q0.title)}”. The other periods keep theirs. Every period has its own numbers either way.</p>
    <div class="per-list">${row('', q0.title, 'The test’s own question', null, !cur)}${list.map(({q, fit}) => { const u = perUsedBy(q.id, P); return row(q.id, q.title, `${fmtNum(questionPoints(q0))} pts on this test · ${perParts(q)} part${perParts(q) === 1 ? '' : 's'} · ${LEVEL_LABEL[heatLv(q)]}${u.length ? ` · ${esc(u.join(', '))} uses it too` : ''}`, fit, cur === q.id); }).join('')}</div>
    ${list.length ? '' : `<p class="help m-0">No other ${esc(q0.topic || 'General')} questions are free. Write one in the bank (try Make a practice twin), then come back.</p>`}</div>`;
  const r = await modal({title:`A different question for ${P.p}`, wide:true, body, onOpen:root => qpvAttach(root, $('.per-list', root), {first:cur || '', find:id => S.bank.find(x => x.id === (id || q0.id)), lead:(x, id) => !id ? 'The test’s own:' : ''}), actions:[{label:'Cancel', value:null}, {label:'Use it', kind:'primary', run:root => ({v:($('input[name="per-q"]:checked', root) || {}).value || ''})}]});
  if (!r) return;
  perPinSet(P.p, src, r.v); afterCfgChange(true);
  const n = r.v && S.bank.find(x => x.id === r.v);
  toast(n ? `${P.p} now gets “${n.title}”` : `${P.p} is back to the test’s question`, 'success');
}

/* ----- Compare periods: every period side by side, with fairness and leak checks ----- */
function perBuild(){
  const base = Object.assign(clone(effectiveCfg()), {versions:1, mods:[]});
  const run = c => { try { return generateAll(S.bank, c)[0]; } catch { return null; } };
  const all = run(Object.assign(clone(base), {courseLevel:'', period:'', seed:perBase(base)})), ids = [];
  (all ? all.sections.flatMap(s => s.items) : []).forEach(it => { const sid = it.srcId || it.id; if (!ids.includes(sid)) ids.push(sid); });
  const Ps = perOn(), cols = {};
  Ps.forEach(P => { const v = run(perApply(clone(base), P)), m = new Map(); (v ? v.sections.flatMap(s => s.items) : []).forEach(it => m.set(it.srcId || it.id, it)); cols[P.p] = m; });
  return {ids, Ps, cols};
}
function perLeaks(B){
  const out = [];
  myCourses().forEach(k => { const Ps = B.Ps.filter(P => P.k === k); if (Ps.length < 2) return;
    const shared = [];
    for (let i = 0; i < Ps.length; i++) for (let j = i + 1; j < Ps.length; j++){
      const a = B.cols[Ps[i].p], b = B.cols[Ps[j].p]; let n = 0, tot = 0;
      B.ids.forEach(sid => { const x = a.get(sid), y = b.get(sid); if (x || y) tot++; if (x && y && x.id === y.id) n++; });
      if (n) shared.push({a:Ps[i].p, b:Ps[j].p, n, tot}); }
    out.push({k, shared}); });
  return out;
}
function perGridHTML(){
  const B = perBuild(), Ps = B.Ps;
  if (!Ps.length) return perList().length ? '<p class="m-0">No period is ticked for this test. Pick its periods in Build for all periods.</p>' : '<p class="m-0">Set your periods and their courses first, in Courses I teach.</p>';
  const off = perList().filter(P => !Ps.some(x => x.p === P.p));
  const leaks = perLeaks(B);
  const leakHTML = leaks.map(({k, shared}) => !shared.length
    ? `<div class="per-ok">✓ Every ${esc(COURSES[k].name)} period has its own questions.</div>`
    : `<div class="per-warn">${esc(COURSES[k].name)}: ${shared.map(s => `${esc(s.a)} and ${esc(s.b)} share ${s.n} of ${s.tot} question${s.tot === 1 ? '' : 's'}`).join('; ')}. Their numbers differ, but students could still tell each other what’s coming. Give a period a different question below.</div>`).join('');
  const nvOf = P => verCount(Object.assign({}, S.config, {period:P.p}));
  const head = `<tr><th scope="col">Question on the test</th>${Ps.map(P => `<th scope="col">${esc(P.p)}<span class="help block">${esc(COURSES[P.k].short)}</span>${Object.keys(perPins(S.config, P.p)).length ? `<button type="button" class="linkbtn help block" data-pclear="${esc(P.p)}">Use the test’s questions</button>` : ''}<label class="help block">Versions <select class="inp per-nv" data-p="${esc(P.p)}" aria-label="Versions for ${esc(P.p)}">${[1,2,3,4,5,6].map(n => `<option value="${n}"${nvOf(P) === n ? ' selected' : ''}>${n === 1 ? 'A' : 'A–' + LETTERS[n - 1]}</option>`).join('')}</select></label></th>`).join('')}</tr>`;
  const cell = (sid, P) => {
    const it = B.cols[P.p].get(sid), q0 = S.bank.find(x => x.id === sid);
    if (!it) return '<td class="per-c"><span class="help">Not on this level</span></td>';
    const q = S.bank.find(x => x.id === it.id), pin = perPins(S.config, P.p)[sid] || '', f = perFit(q0, q);
    const opts = perCands(sid, P);
    return `<td class="per-c${pin ? ' per-own' : ''}"><div class="per-t">${esc(it.title || (q && q.title) || '')}${q && q.twist && TW_KINDS[q.twist] ? ` <span class="chip tw-chip">${esc(TW_KINDS[q.twist].short)}</span>` : ''}</div><div class="help">${it.points} pts${f.ok ? '' : ` · <span class="per-warn-i" title="Doesn’t match the test’s question">${esc(f.diffs.join(', '))}</span>`}</div>
      <select class="inp per-sel" data-sid="${esc(sid)}" data-p="${esc(P.p)}" aria-label="Question ${esc(P.p)} gets in this spot"><option value="">${pin ? 'Back to the test’s question' : 'The test’s question'}</option>${opts.map(({q:x, fit}) => `<option value="${esc(x.id)}"${x.id === pin ? ' selected' : ''}>${fit.ok ? '' : '≠ '}${esc(x.title || 'Untitled')}</option>`).join('')}</select></td>`;
  };
  const rows = B.ids.map(sid => { const q0 = S.bank.find(x => x.id === sid); return `<tr><th scope="row"><b>${esc(q0 ? q0.title : sid)}</b><span class="help block">${q0 ? `${questionPoints(q0)} pts · ${LEVEL_LABEL[heatLv(q0)]}` : ''}</span></th>${Ps.map(P => cell(sid, P)).join('')}</tr>`; }).join('');
  const exp = `<tr class="per-tot"><th scope="row">Expected average<span class="help block">From past results, or heat when new</span></th>${Ps.map(P => { const e = perExpect([...B.cols[P.p].values()]); return `<td>${Math.round(e.pct)}%<span class="help block">${e.known ? `${e.known} of ${e.n} from results` : 'estimate'}</span></td>`; }).join('')}</tr>`;
  const tot = `<tr class="per-tot"><th scope="row">Total points</th>${Ps.map(P => `<td>${[...B.cols[P.p].values()].reduce((a, it) => a + (+it.points || 0), 0)}</td>`).join('')}</tr>`;
  const mode = S.config.perMode || '';
  const bar = `<div class="per-auto" role="group" aria-label="What each period gets"><b>Each period gets</b><span class="seg"><button type="button" data-pa="scen" aria-pressed="${mode === 'scen'}">Different scenarios</button><button type="button" data-pa="nums" aria-pressed="${mode === 'nums'}">Same questions, new numbers</button><button type="button" data-pa="tweak" aria-pressed="${mode === 'tweak'}">Same questions, tweaked</button></span>${mode === 'scen' ? '<button type="button" class="btn sm ghost" data-pa="shuffle" title="Pick other matching questions">↻ Other picks</button>' : ''}<label class="tog help"><input type="checkbox" id="per-loose"${S.ui.perLoose ? ' checked' : ''}> Allow close matches (≠)</label></div>`;
  void leakHTML;
  return `<div class="grid gap-2 mb-3">${bar}${perCheckHTML(perCheck(B))}<p class="help m-0">Every period gets its own numbers. Pick a question in a cell to give that period something different; ≠ marks a choice whose points, parts, heat, standard or topic don’t match.${off.length ? ` Not built for this test: ${esc(off.map(P => P.tab).join(', '))}. Tick them in Build for all periods.` : ''}</p></div>
    <div class="per-wrap"><table class="per-grid"><thead>${head}</thead><tbody>${rows}${tot}${exp}</tbody></table></div>`;
}
async function perGridOpen(){
  if (S.dirty) regen();
  if (!perList().length){ toast('Set your periods and their courses first, in Courses I teach.', 'error'); return; }
  await modal({title:'Compare periods', wide:true, body:`<div id="per-g">${perGridHTML()}</div>`,
    onOpen:root => { const redraw = () => { const g = $('#per-g', root); if (g) g.innerHTML = perGridHTML(); };
      root.addEventListener('click', e => { const b = e.target.closest('[data-pa], [data-pclear]'); if (!b) return;
        if (b.dataset.pclear){ const c = S.config; if (c.perPin) delete c.perPin[b.dataset.pclear]; S.dirty = true; saveSoon(); redraw(); return; }
        const m = b.dataset.pa === 'shuffle' ? 'scen' : b.dataset.pa; if (b.dataset.pa === 'shuffle') S.ui.perSalt = (S.ui.perSalt || 0) + 1;
        const r = perAuto(m, S.ui.perSalt || 0, !!S.ui.perLoose); S.dirty = true; saveSoon(); redraw();
        if (m === 'tweak') toast(perTweakMsg(r), r.short ? '' : 'success');
        if (m === 'scen') toast(r.done ? `${r.done} question${r.done === 1 ? '' : 's'} swapped${r.short ? `. ${r.short} spot${r.short === 1 ? '' : 's'} had no matching question left${S.ui.perLoose ? '' : '. Try Allow close matches'}` : ''}` : 'No matching questions left to swap in', r.short ? '' : 'success'); });
      root.addEventListener('change', e => { const t = e.target; if (!t.classList && t.id !== 'per-loose') return;
      if (t.id === 'per-loose'){ S.ui.perLoose = t.checked; return; }
      if (t.classList.contains('per-nv')){ const c = S.config, n = +t.value; c.perVer = c.perVer || {}; if (n === +c.versions) delete c.perVer[t.dataset.p]; else c.perVer[t.dataset.p] = n; S.dirty = true; saveSoon(); return; }
      if (!t.classList.contains('per-sel')) return;
      perPinSet(t.dataset.p, t.dataset.sid, t.value); S.dirty = true; saveSoon(); const g = $('#per-g', root); if (g) g.innerHTML = perGridHTML(); }); },
    actions:[{label:'Done', kind:'primary', value:true}]});
  afterCfgChange(true);
}
// Print every period's versions in bell order: a cover sheet for each period, its versions with a code on every page (P6-B), then the keys, then makeup copies
const perCode = (P, v) => `${perSlug(P.p)}-${v.letter}`;
const perPrintOpts = () => Object.assign({cover:true, keys:true, sheets:false, makeups:0}, S.config.perPrint || {});
function perCoverHTML(P, g, cfg){
  const pts = g[0] ? fmtNum(g[0].total) : '', n = g.length;
  return `${paperOpen(cfg, 'exam per-cover', null)}<div class="per-cv"><div class="per-cv-p">${esc(P.p)}</div><div class="per-cv-c">${esc(COURSES[P.k].name)}</div><div class="per-cv-t">${esc(cfg.title || 'Unit test')}</div>
    <div class="per-cv-v">${n === 1 ? 'Version A' : `Versions A–${LETTERS[n - 1]}`} · ${g[0] ? g[0].count : 0} questions · ${pts} points</div><div class="per-cv-codes">${g.map(v => `<span>${esc(perCode(P, v))}</span>`).join('')}</div>
    <p class="per-cv-h">Hand out the versions in order down each row. The code at the end of each test tells you which key to use.</p></div></div>`;
}
function perPrintAll(opts){
  if (S.dirty) regen();
  const o = Object.assign(perPrintOpts(), opts || {});
  const Ps = perOn(); if (!Ps.length){ toast('Set your periods and their courses first, in Courses I teach.', 'error'); return; }
  const legacy = !opts && !S.config.perPrint, base = clone(effectiveCfg()); let h = '', keys = '', G = [];
  if (typeof libKeepPrinted === 'function') libKeepPrinted(Ps.map(P => { const c = perApply(clone(base), P); c.course = `${COURSES[P.k].name}, ${P.p}`; return c; })); // every printed period has a library copy
  Ps.forEach(P => { const cfg = perApply(clone(base), P); cfg.course = `${COURSES[P.k].name}, ${P.p}`; const g = generateAll(S.bank, cfg);
    g.forEach(v => { v.code = perCode(P, v); const t = footerText(v, cfg); v.foot = verLastOn(cfg) ? t : (t ? t + ' · ' : '') + v.code; }); G = G.concat(g);
    if (legacy){ h += prPapersHTML(g, cfg, prInc(), {skip:['master']}); return; } // the Print dialog's papers
    if (o.cover) h += perCoverHTML(P, g, cfg);
    h += g.map(v => examHTML(v, cfg)).join('');
    if (o.sheets) h += g.map(v => answerSheetHTML(v, cfg, false)).join('');
    if (o.keys) keys += g.map(v => keyHTML(v, Object.assign({}, cfg, {title:`${cfg.title || 'Test'} · ${v.code}`}))).join(''); });
  h += keys;
  if (!legacy && +o.makeups > 0) myCourses().forEach(k => { const P = Ps.find(x => x.k === k); if (!P) return;
    for (let i = 1; i <= +o.makeups; i++){ const {cfg} = perMakeupCfg(P, 100 + i); cfg.course = `${COURSES[k].name} makeup ${i}`; const g = generateAll(S.bank, cfg);
      g.forEach(v => { v.code = `${LEVEL_SEED[k]}-MU${i}`; const t = footerText(v, cfg); v.foot = verLastOn(cfg) ? t : (t ? t + ' · ' : '') + v.code; }); G = G.concat(g);
      h += g.map(v => examHTML(v, cfg) + keyHTML(v, Object.assign({}, cfg, {title:`${cfg.title || 'Test'} · ${v.code}`}))).join(''); } });
  doPrint(h, G);
}
Object.assign(ACT, {
  'per-set':b => setPeriod(b.dataset.p || ''),
  'per-grid':() => perGridOpen(),
  'per-swap':b => perSwapDialog(b.dataset.id),
  'per-unpin':b => { const p = S.config.period, src = selIdOf(b.dataset.id); if (!p) return; perPinSet(p, src, ''); afterCfgChange(true); toast(`${p} is back to the test’s question`, 'success'); },
  'print-periods':() => perPrintCheck(),
});


/* ----- Make each period different in one click, and check every period before printing ----- */
// mode 'scen': in every spot each period of a course gets its own matching question (the first period keeps the test's own).
// mode 'nums': every period keeps the test's questions and just gets its own numbers.
function perAuto(mode, salt, loose){
  const c = S.config, Ps = perOn(); c.perMode = mode;
  Ps.forEach(P => { if (c.perPin) delete c.perPin[P.p]; }); if (c.perPin && !Object.keys(c.perPin).length) delete c.perPin;
  if (mode === 'tweak') return perTweak();
  if (mode !== 'scen') return {done:0, short:0, close:0};
  const B = perBuild(), sel = new Set(c.selected || []), rng = mulberry32(seedHash(perBase(c) + '|auto|' + (salt || 0)));
  let done = 0, short = 0, close = 0, far = 0;
  myCourses().forEach(k => { const Pk = Ps.filter(P => P.k === k); if (Pk.length < 2) return;
    const taken = new Set(); // scenarios (a question and its tweaks) already handed out in this course
    B.ids.filter(sid => B.cols[Pk[0].p].has(sid)).forEach(sid => {
      const cands = perCands(sid, Pk[0]).filter(o => !o.tw && !sel.has(o.q.id) && !taken.has(twRoot(o.q)));
      // a shared topic first; with close matches allowed, a question that matches in every way but its topic comes next
      const lessonOnly = o => o.fit.lessonOff && o.fit.diffs.length === 1;
      const ok = shuffle(cands.filter(o => o.fit.ok), rng), alt = loose ? shuffle(cands.filter(lessonOnly), rng) : [], near = loose ? cands.filter(o => !o.fit.ok && !lessonOnly(o) && o.q.type === (S.bank.find(x => x.id === sid) || {}).type) : [];
      const pool = ok.concat(alt, near);
      const got = [{p:Pk[0].p, id:sid}];
      Pk.slice(1).forEach(P => { const o = pool.shift();
        if (!o){ short++; const a = got.slice().sort((x, y) => Math.abs(perBell(P.p) - perBell(y.p)) - Math.abs(perBell(P.p) - perBell(x.p)))[0]; // the furthest period in the bell schedule
          if (a && a.id !== sid) perPinSet(P.p, sid, a.id); got.push({p:P.p, id:a ? a.id : sid}); far++; return; }
        taken.add(twRoot(o.q)); perPinSet(P.p, sid, o.q.id); got.push({p:P.p, id:o.q.id}); done++; if (!o.fit.ok) close++; });
    }); });
  return {done, short, close, far};
}
// Same questions, tweaked: in each course, periods in bell order take turns through each question and its tweaks,
// so periods next to each other never get the same one. A question with no tweak gets flipped left and right when that's safe.
function perTweak(){
  const c = S.config, B = perBuild(), Ps = B.Ps; let done = 0, made = 0, lib = 0, short = 0;
  myCourses().forEach(k => { const Pk = Ps.filter(P => P.k === k).sort((a, b) => perBell(a.p) - perBell(b.p)); if (Pk.length < 2) return;
    B.ids.forEach(sid => { const it = B.cols[Pk[0].p].get(sid); if (!it) return;
      const q = S.bank.find(x => x.id === it.id); if (!q) return;
      let vs = [q].concat(twOf(q.id));
      if (vs.length < Pk.length){ const add = twLibAdd(q, Pk.length - vs.length); vs = vs.concat(add); lib += add.length; }   // built-in tweaks first: they change the physics, not just the picture
      if (vs.length < 2 && !twMirrorBlock(q) && twFits(q).fits.some(f => f.k === 'mirror')){ const m = twMirror(q); S.bank.splice(S.bank.indexOf(q) + 1, 0, m); vs.push(m); made++; }
      if (vs.length < 2){ short++; return; }
      Pk.forEach((P, i) => { const v = vs[i % vs.length]; if (v.id !== sid) { perPinSet(P.p, sid, v.id); done++; } });
      if (Pk.length > vs.length) short++;
    }); });
  c.perMode = 'tweak'; if (made || lib) afterBankChange(false);
  return {done, made, lib, short};
}
// What Same questions, tweaked did, in one line
function perTweakMsg(r, all){
  if (!r.done && !r.made && !r.lib) return 'None of these questions has a built-in tweak or can be flipped. Make tweaks with Tweak this question (in each question’s menu).';
  const how = [r.lib ? `${r.lib} built-in tweak${r.lib === 1 ? '' : 's'} added to your bank` : '', r.made ? `${r.made} by flipping left and right` : ''].filter(Boolean).join(', ');
  return `${r.done} spot${r.done === 1 ? '' : 's'} tweaked${all ? ' across your periods' : ''}${how ? ` (${how})` : ''}${r.short ? `. ${r.short} question${r.short === 1 ? ' has' : 's have'} fewer tweaks than periods: make more with Tweak this question` : ''}`;
}
// Where a period falls in the day (Courses I teach lists the periods in bell order)
function perBell(p){ const order = ppPers(S.meta && S.meta.periods), x = String(p).replace(/^Period\s+/i, ''), i = order.indexOf(x); return i >= 0 ? i : (parseFloat(x) || 99); }
// Checks before printing: points, standards, scenarios and numbers, course by course.
// Same numbers only counts questions that have numbers: a matching or word question with none reads the same in every period by design.
function perCheck(B){
  B = B || perBuild(); const skip = perSkipSet(); B = Object.assign({}, B, {Ps:B.Ps.filter(P => !skip.has(P.p))}); const out = [], mode = S.config.perMode || '';
  const qOf = id => S.bank.find(q => q.id === id) || {};
  myCourses().forEach(k => { const Ps = B.Ps.filter(P => P.k === k); if (!Ps.length) return; const name = COURSES[k].name;
    const items = P => [...B.cols[P.p].values()];
    const pts = Ps.map(P => items(P).reduce((a, it) => a + (+it.points || 0), 0));
    out.push(pts.every(x => x === pts[0]) ? {ok:true, t:`${name}: every period is worth ${fmtNum(pts[0])} points`} : {ok:false, t:`${name}: the totals differ (${Ps.map((P, i) => `${P.tab} ${fmtNum(pts[i])}`).join(', ')})`});
    const stdOf = P => new Set(items(P).flatMap(it => splitStd(qOf(it.id).standards).map(stdCanon)));
    const all = new Set(Ps.flatMap(P => [...stdOf(P)])), miss = Ps.map(P => { const s = stdOf(P); return [P, [...all].filter(x => !s.has(x))]; }).filter(([, m]) => m.length);
    out.push(miss.length ? {ok:false, t:`${name}: ${miss.map(([P, m]) => `${P.tab} is missing ${m.join(', ')}`).join('; ')}`} : {ok:true, t:`${name}: every period covers the same ${all.size} standard${all.size === 1 ? '' : 's'}`});
    if (Ps.length > 1){ const ex = Ps.map(P => perExpect(items(P)).pct), lo = Math.min(...ex), hi = Math.max(...ex);
      out.push(hi - lo <= 5 ? {ok:true, t:`${name}: expected averages are within ${Math.max(1, Math.round(hi - lo))} point${Math.max(1, Math.round(hi - lo)) === 1 ? '' : 's'} of each other`} : {ok:false, warn:true, t:`${name}: ${Ps[ex.indexOf(lo)].p} looks about ${Math.round(hi - lo)} points harder than ${Ps[ex.indexOf(hi)].p}. Swap a spicy question for a matching one.`}); }
    const errs = Ps.reduce((a, P) => a + items(P).filter(it => (it.errors || []).length).length, 0);
    if (errs) out.push({ok:false, t:`${name}: ${errs} question${errs === 1 ? ' has' : 's have'} a problem making numbers. Open the period to see which.`});
    if (Ps.length < 2) return;
    let shared = 0, sameNums = 0; const pairs = [];
    for (let i = 0; i < Ps.length; i++) for (let j = i + 1; j < Ps.length; j++){ let n = 0, tot = 0; B.ids.forEach(sid => { const x = B.cols[Ps[i].p].get(sid), y = B.cols[Ps[j].p].get(sid); if (x || y) tot++;
      if (x && y && x.id === y.id){ shared++; n++; if ((qOf(x.id).vars || []).length && (x.stemHtml || '') === (y.stemHtml || '') && JSON.stringify((x.parts || []).map(p => p.plain)) === JSON.stringify((y.parts || []).map(p => p.plain))) sameNums++; } }); if (n) pairs.push(`${Ps[i].p} and ${Ps[j].p} share ${n} of ${tot} question${tot === 1 ? '' : 's'}`); }
    if (sameNums) out.push({ok:false, t:`${name}: ${sameNums} question${sameNums === 1 ? ' has' : 's have'} the same numbers in two periods. Pick Other picks or change the test’s seed.`});
    else if (!shared) out.push({ok:true, t:mode === 'tweak' ? `${name}: every period has its own tweaks and numbers` : `${name}: every period has its own scenarios and numbers`});
    else if (mode === 'nums') out.push({ok:true, t:`${name}: same questions in every period, each with its own numbers (your choice)`});
    else if (mode === 'tweak') out.push({ok:false, warn:true, t:`${name}: ${pairs.join('; ')}, with new numbers. Some questions have fewer tweaks than periods. Make more with Tweak this question, or pick them below.`});
    else out.push({ok:false, warn:true, t:`${name}: ${pairs.join('; ')}. Numbers differ, but students could tell each other what’s coming. Choose Different scenarios, or pick questions below.`});
  });
  const Pb = B.Ps.slice().sort((a, b) => perBell(a.p) - perBell(b.p)), cross = [];
  for (let i = 0; i + 1 < Pb.length; i++){ const a = Pb[i], b = Pb[i + 1]; if (a.k === b.k) continue;
    const ids = new Set([...B.cols[a.p].values()].map(it => it.id)), both = [...B.cols[b.p].values()].filter(it => ids.has(it.id));
    if (both.length) cross.push(`${a.p} (${COURSES[a.k].short}) and ${b.p} (${COURSES[b.k].short}) meet back to back and share “${both[0].title}”${both.length > 1 ? ` and ${both.length - 1} more` : ''}`); }
  if (cross.length) out.push({ok:false, warn:true, t:cross.join('; ') + '. Give one of them a different question, or keep that question on one level only.'});
  return out;
}
const perCheckHTML = L => `<ul class="per-chk">${L.map(x => `<li class="${x.ok ? 'ok' : x.warn ? 'warn' : 'bad'}"><span aria-hidden="true">${x.ok ? '✓' : '!'}</span>${esc(x.t)}</li>`).join('')}</ul>`;
async function perPrintCheck(){
  if (S.dirty) regen();
  if (!perOn().length){ toast(perList().length ? 'Pick the periods for this test in Build for all periods.' : 'Set your periods and their courses first, in Courses I teach.', 'error'); return; }
  const L = perCheck(), bad = L.filter(x => !x.ok);
  if (!bad.length){ perPrintAll(); return; }
  const r = await modal({title:'Check before printing', body:`<p class="m-0 mb-2">${bad.length} thing${bad.length === 1 ? '' : 's'} to look at before you print every period:</p>${perCheckHTML(L)}`,
    actions:[{label:'Fix in Compare periods', value:'fix'}, {label:'Print anyway', kind:'primary', value:'print'}]});
  if (r === 'print') perPrintAll(); else if (r === 'fix') perGridOpen();
}
Object.assign(ACT, {
  'per-auto':b => { const m = b.dataset.m || 'scen', r = perAuto(m, (S.ui.perSalt = (S.ui.perSalt || 0) + (b.dataset.shuffle ? 1 : 0)), !!S.ui.perLoose); afterCfgChange(true);
    toast(m === 'nums' ? 'Every period has the test’s questions, each with its own numbers' : r.done ? `${r.done} question${r.done === 1 ? '' : 's'} swapped so each period has its own scenarios${r.short ? `. ${r.short} spot${r.short === 1 ? '' : 's'} had no matching question left` : ''}` : 'No matching questions to swap in. Write twins in the bank, or allow close matches.', r.short && m !== 'nums' ? '' : 'success'); },
  'per-clear-p':b => { const c = S.config; if (c.perPin) delete c.perPin[b.dataset.p]; afterCfgChange(true); },
});


/* ----- Build for all my periods: one screen for periods, versions, scenarios and what to print ----- */
async function perBuildDialog(opts){
  opts = opts || {};
  if (S.dirty) regen();
  const Ps = perList();
  if (Ps.length < 2){ const go = await modal({title:'Build for all my periods', body:'<p class="m-0">First tell EZA Physics which periods take which course. It takes a minute, and every test after that is one step.</p>', actions:[{label:'Cancel', value:null}, {label:'Set up my periods', kind:'primary', value:true}]}); if (go) ACT.courses(); return; }
  // nothing to build yet, or Home's "Unit test for all my periods" on a homework set, review or study guide: fill a new test from a blueprint first.
  // The generator's own Build for all periods still builds the open homework or study guide for each period.
  // Home's button is for the unit picked on Home: when the open test is another unit's (or the untouched sample), start that unit's test from a blueprint
  const hu = opts.testOnly && typeof teachUnit === 'function' ? teachUnit() : '', onTest = new Set((S.config.selected || []).map(id => (S.bank.find(q => q.id === id) || {}).topic || 'General'));
  if (!(S.config.selected || []).length || (opts.testOnly && (S.config.docType || 'test') !== 'test') || (hu && (untouchedSample() || !onTest.has(hu)))){ bpDialog({then:'per-build', unit:hu}); return; }
  // A test not built for periods yet starts from the teacher's last choices (S.meta.perLast): most teachers give the same number of
  // versions and the same kind of period copies every time, so they shouldn't have to set five periods again on each new test.
  const pbLast = isObj(S.meta.perLast) ? S.meta.perLast : {}, fresh = !S.config.perMode, lastV = isObj(pbLast.v) ? pbLast.v : {};
  const c = S.config, mode = c.perMode || (fresh && /^(scen|tweak|nums)$/.test(pbLast.mode || '') ? pbLast.mode : '') || 'scen', skip = perSkipSet(c), o = perPrintOpts(), lv = perLv(c);
  const nv = P => fresh && +lastV[P.p] >= 1 && +lastV[P.p] <= 6 ? +lastV[P.p] : verCount(Object.assign({}, c, {period:P.p}));
  let last = '';
  const rows = Ps.map(P => { const head = P.k !== last ? `<div class="pb-k">${esc(COURSES[P.k].name)}</div>` : ''; last = P.k;
    return `${head}<div class="pb-row"><label class="tog"><input type="checkbox" class="pb-on" data-p="${esc(P.p)}"${skip.has(P.p) ? '' : ' checked'}><span>${esc(P.p)}</span></label>
      <label class="pb-nv"><span class="help">Versions</span><select class="inp pb-v" data-p="${esc(P.p)}" aria-label="Versions for ${esc(P.p)}">${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}"${nv(P) === n ? ' selected' : ''}>${n} (${n === 1 ? 'A' : 'A–' + LETTERS[n - 1]})</option>`).join('')}</select></label></div>`; }).join('');
  const r = await modal({title:`Build “${c.title || 'this test'}” for all my periods`, wide:true,
    body:`<div class="grid gap-4 pb">
      <p class="m-0">Uses the questions on this test. Every period gets its own numbers, and every version inside a period differs too. ${c.blueprint ? 'Built from your blueprint.' : ''} <button type="button" class="linkbtn" data-act="bp-open">${c.blueprint ? 'Change the blueprint' : 'Fill it from a blueprint'}</button></p>
      <div class="grid sm:grid-cols-2 gap-4">
        <fieldset class="fld"><legend class="fld-l">Periods and versions</legend>${lv && (!c.period || c.perHome !== undefined) && Ps.some(P => P.k !== lv) ? `<span class="help">This test is set to ${esc(COURSES[lv].name)}, so its periods are ticked.</span>` : ''}<div class="pb-list">${rows}</div><span class="help">Set all to <button type="button" class="linkbtn" data-all="5">5</button>, <button type="button" class="linkbtn" data-all="2">2</button> or <button type="button" class="linkbtn" data-all="1">1</button></span></fieldset>
        <div class="grid gap-4 content-start">
          <fieldset class="fld"><legend class="fld-l">Each period gets</legend>
            <label class="tog"><input type="radio" name="pb-m" value="scen"${mode !== 'nums' && mode !== 'tweak' ? ' checked' : ''}><span><b>Different scenarios</b> <span class="help">Matching questions, so students can’t pass on what’s coming</span></span></label>
            <label class="tog"><input type="radio" name="pb-m" value="tweak"${mode === 'tweak' ? ' checked' : ''}><span><b>Same questions, tweaked</b> <span class="help">Each period gets the questions with one thing changed, like the direction, plus new numbers</span></span></label>
            <label class="tog"><input type="radio" name="pb-m" value="nums"${mode === 'nums' ? ' checked' : ''}><span><b>Same questions, new numbers</b></span></label>
            <label class="tog help"><input type="checkbox" id="pb-loose"${S.ui.perLoose ? ' checked' : ''}> Allow close matches when the bank runs out</label>
            ${Object.keys(c.perPin || {}).length ? '<label class="tog help"><input type="checkbox" id="pb-keep" checked> Keep the questions I already picked for periods</label>' : ''}</fieldset>
          <fieldset class="fld"><legend class="fld-l">Print, in bell order</legend>
            <label class="tog"><input type="checkbox" id="pb-cover"${o.cover ? ' checked' : ''}><span>A cover sheet for each period</span></label>
            <label class="tog"><input type="checkbox" id="pb-keys"${o.keys ? ' checked' : ''}><span>Answer keys, after all the tests <span class="help">${S.config.keyStyle === 'table' ? 'Compact tables, printed back to back' : 'Filled in: each key is a full copy of its test. For one-page keys, turn on Compact key (table) in the Key view.'}</span></span></label>
            <label class="tog"><input type="checkbox" id="pb-sheets"${o.sheets ? ' checked' : ''}><span>Bubble answer sheets</span></label>
            <label class="fld m-0"><span class="help">Makeup copies for each course</span><select class="inp" id="pb-mu" style="width:auto">${[0, 1, 2, 3].map(n => `<option value="${n}"${+o.makeups === n ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
            <label class="tog"><input type="checkbox" id="pb-duplex"${S.ui.duplex !== false ? ' checked' : ''}><span>Double-sided <span class="help">Each test and cover starts on the front of a sheet</span></span></label>
            <span class="help">${verLastOn(c) ? `The last page has a small code like ${esc(perSlug(Ps[0].p))}-B at the bottom left` : `Every page carries a code like ${esc(perSlug(Ps[0].p))}-B`}, so you always know which key to use.</span></fieldset>
        </div></div></div>`,
    onOpen:root => { root.addEventListener('click', e => { const b = e.target.closest('[data-all]'); if (b) $$('.pb-v', root).forEach(x => { x.value = b.dataset.all; }); }); },
    actions:[{label:'Cancel', value:null}, {label:'Build and check', value:'check'}, {label:'Build and print', kind:'primary', value:'print'}].map(a => a.value ? Object.assign(a, {run:root => ({go:a.value,
      on:$$('.pb-on', root).map(x => [x.dataset.p, x.checked]), v:$$('.pb-v', root).map(x => [x.dataset.p, +x.value]), mode:($('input[name="pb-m"]:checked', root) || {}).value || 'scen',
      loose:$('#pb-loose', root).checked, keep:!!($('#pb-keep', root) || {}).checked, o:{cover:$('#pb-cover', root).checked, keys:$('#pb-keys', root).checked, sheets:$('#pb-sheets', root).checked, makeups:+$('#pb-mu', root).value}, duplex:$('#pb-duplex', root).checked})}) : a)});
  if (!r) return;
  if (!r.on.some(([, on]) => on)){ toast('Pick at least one period', 'error'); return; }
  c.perSkip = r.on.filter(([, on]) => !on).map(([p]) => p); if (!c.perSkip.length) delete c.perSkip;
  if (!c.period || c.perHome !== undefined || c.perSkipLv === undefined) c.perSkipLv = lv; // the ticks count for this level
  c.perVer = Object.fromEntries(r.v.filter(([, n]) => n !== +c.versions)); c.perPrint = r.o; S.ui.perLoose = r.loose; S.ui.duplex = r.duplex;
  S.meta.perLast = {mode:r.mode, v:Object.assign({}, lastV, Object.fromEntries(r.v))}; // the next new test starts from these
  let res = {done:0, short:0};
  if (r.mode === 'nums') res = perAuto('nums');
  else if (r.mode === 'tweak') res = r.keep ? (c.perMode = 'tweak', {done:0, short:0}) : perAuto('tweak');
  else if (!r.keep) res = perAuto('scen', S.ui.perSalt || 0, r.loose);
  else c.perMode = 'scen';
  afterCfgChange(true);
  if (r.mode === 'tweak') toast(perTweakMsg(res, true), res.short ? '' : 'success');
  if (r.mode === 'scen' && res.short) toast(`${res.short} spot${res.short === 1 ? '' : 's'} had no matching question left, so those periods share a scenario with new numbers`, '');
  if (r.go === 'check') perGridOpen(); else perPrintCheck();
}
ACT['per-build'] = b => perBuildDialog({testOnly:!!(b && b.dataset && b.dataset.testOnly)});
// Grading: type the code from a paper (P6-B) to open that period and version
ACT['g-code'] = () => { const i = $('#g-code'); if (!i) return; const m = String(i.value || '').trim().toUpperCase().match(/^([A-Z0-9]+)\s*-?\s*([A-F])$/);
  const P = m && perList().find(x => perSlug(x.p) === m[1]);
  if (!P){ toast('Type the code from the bottom of the page, like P6-B', 'error'); return; }
  const ro = rosterForPeriod(P.p); S.ui.groster = ro ? ro.id : ''; // the class select follows the period on the paper
  setPeriod(P.p); if (S.gen.some(g => g.letter === m[2])) ACT['g-ver']({dataset:{v:m[2]}}); else toast(`${P.p} has no Version ${m[2]}`, 'error'); };


/* ----- Test blueprint: standards, questions, points and heat, set once and filled for each course from its own level ----- */
const BP_HEATS = ['mild', 'medium', 'spicy'];
const bpStds = q => splitStd(q && q.standards).map(stdCanon);
// A row is a standard ({std}) or a topic ({lesson}); a question fits the row when it has that standard or that topic (one of its topics)
const bpHas = (q, r) => r.unit ? (q.topic || 'General') === r.unit : r.lesson ? qTopics(q).includes(topicNorm(r.lesson)) : bpStds(q).includes(stdCanon(r.std));
const bpName = r => r.unit || r.lesson || r.std;
// Two questions that are really one problem: the same family, a tweak of the same problem, the same title (case, spaces, hyphens and punctuation aside), or the same stem with other numbers
const bpTitleKey = q => String((q && q.title) || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const bpStemKey = q => String((q && q.stem) || '').toLowerCase().replace(/\{[^{}]*\}|<[^>]+>/g, ' ').replace(/\d+(\.\d+)?/g, ' ').replace(/[^a-z]+/g, '');
const bpSame = (a, b) => a !== b && ((a.family && a.family === b.family) || (!!bpTitleKey(a) && bpTitleKey(a) === bpTitleKey(b)) || (bpStemKey(a).length > 15 && bpStemKey(a) === bpStemKey(b)) || twRoot(a) === twRoot(b));
// Only an empty test, or a test still holding exactly the questions its blueprint filled, is filled in place. Anything else (a test with questions,
// one changed by hand after the fill, homework, a review or study guide) stays as it is, and the blueprint fills a new test.
const bpKey = ids => [...(ids || [])].sort().join('|');
// A test already saved in the library (it may be printed and given), or filled for another unit, is never refilled: a new test starts instead.
const bpInPlace = unit => { const c = S.config; if ((c.docType || 'test') !== 'test' || untouchedSample()) return false;
  if (!(c.selected || []).length) return true;
  if (S.ui.libId && typeof libById === 'function' && libById(S.ui.libId)) return false;
  if (unit && c.blueprint && c.blueprint.unit && c.blueprint.unit !== unit) return false;
  return !!(c.blueprint && c.blueprint.filled && c.blueprint.filled === bpKey(c.selected)); };
const bpTitle = (bp, ids) => { const t = bp.unit || [...new Set((ids || []).map(id => (S.bank.find(q => q.id === id) || {}).topic).filter(Boolean))].join(' & ');
  if (bp.cumul) return 'Cumulative Exam';
  return bp.taught ? (t && t !== 'General' && t.length <= 60 ? `${t} Quiz` : 'Quiz') : t && t !== 'General' && t.length <= 60 ? `${t} Unit Test` : 'Unit test'; };
// Quiz from what I taught: one row per topic the plans name in the span, about 6 questions in all (1 to 3 a topic, 10 points each).
// The unit is the topics' unit when they share one, else Any unit.
function bpTaughtRows(list){
  const n = Math.max(1, Math.min(3, Math.round(6 / Math.max(1, list.length)))), mix = [{mild:0, medium:1, spicy:0}, {mild:1, medium:1, spicy:0}, {mild:1, medium:1, spicy:1}][n - 1];
  const within = list.map(x => topicNorm(x.topic));
  return list.map(x => ({std:'', lesson:x.topic, n, pts:10 * n, heat:Object.assign({}, mix), within}));
}
// Midterm or final: one row per unit the plans name, 4 questions each (1 mild, 2 medium, 1 spicy), 10 points a question
const bpExamRows = units => units.map(u => ({std:'', unit:u, n:4, pts:40, heat:{mild:1, medium:2, spicy:1}}));
// Questions to leave out: those on recorded tests when the test says so, and those on tests saved since the blueprint's "skip since" day
const bpAvoid = bp => { const c = S.config, out = new Set(c.avoidUsed ? usedIds() : []);
  if (bp && bp.skipSince) S.history.filter(h => h.id !== S.ui.libId && String(h.date || '').slice(0, 10) >= bp.skipSince).forEach(h => (h.ids || []).forEach(id => out.add(id)));
  return [...out]; };
const bpTaughtUnit = list => { const us = [...new Set(list.map(x => x.unit))]; return us.length === 1 ? us[0] : ''; };
// A starting blueprint for a whole unit: one question from each of its topics, 10 points each. With 3 or more topics the mix is
// 2 mild, 1 spicy and the rest medium: spicy goes to the topic with the most spicy questions, mild to the two with the most mild ones.
function bpUnitRows(unit, courses){
  const inU = S.bank.filter(q => !q.retired && !q.draft && (q.topic || 'General') === unit && (!courses.length || courses.some(k => levelHas(q.courseLevels, {key:k}))));
  const ls = lessonsOf(unit, inU).filter(l => inU.some(q => qTopics(q).includes(l)));
  const cnt = (l, h) => inU.filter(q => qTopics(q).includes(l) && heatLv(q) === h).length;
  const rows = ls.map(l => ({std:'', lesson:l, n:1, pts:10, heat:{mild:0, medium:1, spicy:0}}));
  if (rows.length >= 3){
    const sp = rows.slice().sort((a, b) => cnt(b.lesson, 'spicy') - cnt(a.lesson, 'spicy'))[0];
    if (cnt(sp.lesson, 'spicy')) sp.heat = {mild:0, medium:0, spicy:1};
    rows.filter(r => r !== sp).sort((a, b) => cnt(b.lesson, 'mild') - cnt(a.lesson, 'mild')).slice(0, 2).forEach(r => { if (cnt(r.lesson, 'mild')) r.heat = {mild:1, medium:0, spicy:0}; });
  }
  if (!rows.length){ const st = [...new Set(inU.flatMap(bpStds))].sort(); if (st.length) rows.push({std:st[0], n:5, pts:50, heat:{mild:2, medium:2, spicy:1}}); }
  return rows;
}
function bpFromTest(k){
  const c = S.config, L = k ? {key:k} : null, rows = new Map();
  const qs = (c.selected || []).map(id => S.bank.find(q => q.id === id)).filter(q => q && (!L || (levelHas(q.courseLevels, L) && levelHas((c.lvOnly || {})[q.id], L))));
  const byLesson = qs.length > 0 && qs.every(q => qLesson(q)); // a unit split into topics gets one row per (first) topic
  qs.forEach(q => {
    const key = byLesson ? 'L:' + qLesson(q) : bpStds(q)[0] || '', r = rows.get(key) || Object.assign(byLesson ? {std:'', lesson:qLesson(q)} : {std:key}, {n:0, pts:0, heat:{mild:0, medium:0, spicy:0}});
    r.n++; r.pts += questionPoints(q); r.heat[heatLv(q)] = (r.heat[heatLv(q)] || 0) + 1; rows.set(key, r); });
  const out = [...rows.values()];
  if (byLesson) out.sort((a, b) => lessonRank(bpUnitOf(a.lesson, qs), a.lesson) - lessonRank(bpUnitOf(b.lesson, qs), b.lesson));
  return out;
}
const bpUnitOf = (l, qs) => ((qs || S.bank).find(q => qTopics(q).includes(l)) || {}).topic || '';
// Pick questions for one course: each row's standard, on the course's level, the heat mix exactly while the bank has it, then points closest to the target.
// Never two versions of one problem on the same test.
function bpPick(rows, k, unit, rng, avoid){
  const L = {key:k}, used = new Set(avoid || []), out = [], short = [], heatShort = [], byRow = [];
  const clash = (x, but) => out.some(y => y !== but && bpSame(x, y));
  rows.forEach(r => { const per = r.n ? r.pts / r.n : 0;
    let pool = S.bank.filter(q => !q.retired && !q.draft && levelHas(q.courseLevels, L) && bpHas(q, r) && (!unit || (q.topic || 'General') === unit));
    // a quiz on what was taught keeps to questions whose every topic was taught, while the bank has enough of them
    if (Array.isArray(r.within)){ const w = r.within.concat(r.lesson ? [topicNorm(r.lesson)] : []), ok = pool.filter(q => qTopics(q).every(t => w.includes(t))); if (ok.length >= Math.max(+r.n || 0, 1)) pool = ok; }
    const row = [], slots = []; BP_HEATS.forEach(h => { for (let i = 0; i < (+r.heat[h] || 0); i++) slots.push(h); });
    const n = Math.max(+r.n || 0, slots.length); while (slots.length < n) slots.push('');
    const best = list => list.sort((a, b) => Math.abs(questionPoints(a) - per) - Math.abs(questionPoints(b) - per))[0];
    slots.forEach(h => { const free = shuffle(pool.filter(q => !used.has(q.id) && !clash(q)), rng);
      let q = best(free.filter(q => !h || heatLv(q) === h));
      if (!q && h){ q = best(free); if (q) heatShort.push({std:bpName(r), want:h, got:heatLv(q), of:+r.heat[h] || 0}); }
      if (q){ used.add(q.id); out.push(q); row.push(q); } else short.push(bpName(r)); });
    // then swap within the same heat to land as near the row's points as the bank allows
    for (let it = 0; it < 40; it++){ const tot = row.reduce((a, q) => a + questionPoints(q), 0), gap = r.pts - tot; if (!gap) break; let bst = null;
      row.forEach((q, i) => pool.forEach(x => { if (used.has(x.id) || heatLv(x) !== heatLv(q) || clash(x, q)) return;
        const d = Math.abs(gap - (questionPoints(x) - questionPoints(q))); if (d < Math.abs(gap) && (!bst || d < bst.d)) bst = {i, x, d}; }));
      if (!bst) break; const old = row[bst.i]; used.delete(old.id); used.add(bst.x.id); row[bst.i] = bst.x; out[out.indexOf(old)] = bst.x; }
    byRow.push(row); });
  return {qs:out, short, heatShort, byRow};
}
// Split a row's points over its questions in whole points (half points when there are more questions than points), weighted by each question's own points
function bpShare(total, w){
  const n = w.length, step = total >= n ? 1 : 0.5, units = Math.round(total / step); if (!n || units < n) return null;
  const W = w.reduce((a, x) => a + x, 0) || n, extra = units - n, raw = w.map(x => extra * x / W), base = raw.map(Math.floor); // one step each, the rest by weight
  let left = extra - base.reduce((a, x) => a + x, 0);
  raw.map((x, i) => [x - base[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0){ base[i]++; left--; } });
  return base.map(b => (b + 1) * step);
}
function bpApply(bp, salt){
  const c = S.config, rng = mulberry32(seedHash((c.seed || 'bp') + '|bp|' + (salt || 0))), res = {}, picks = {};
  const ids = [], lv = {}, avoid = bpAvoid(bp);
  bp.courses.forEach(k => { const p = picks[k] = bpPick(bp.rows, k, bp.unit, rng, avoid);
    p.qs.forEach(q => { if (!ids.includes(q.id)) ids.push(q.id); (lv[q.id] = lv[q.id] || []).push(k); }); });
  // points: every row adds to its points on every course. A question both courses share is worth the same on both.
  const pts = {}, ptsNote = [];
  bp.courses.forEach(k => picks[k].byRow.forEach((row, i) => { const want = +bp.rows[i].pts || 0; if (!want || !row.length) return;
    const free = row.filter(q => pts[q.id] == null), left = want - row.filter(q => pts[q.id] != null).reduce((a, q) => a + pts[q.id], 0);
    const share = free.length ? bpShare(left, free.map(q => questionPoints(q) || 1)) : (Math.abs(left) < 1e-9 ? [] : null);
    if (share) free.forEach((q, j) => { pts[q.id] = share[j]; });
    else { free.forEach(q => { pts[q.id] = questionPoints(q); });
      ptsNote.push(`${COURSES[k].short} ${bpName(bp.rows[i])}: ${free.length < row.length ? `can’t add to ${fmtNum(want)} points because it shares questions with another course` : `${fmtNum(want)} point${want === 1 ? ' is' : 's are'} too few for ${row.length} questions (each needs at least ½ point), so they keep their own points`}`); } }));
  c.selected = ids; c.lvOnly = Object.assign({}, c.lvOnly || {});
  ids.forEach(id => { c.lvOnly[id] = lv[id]; });
  Object.keys(c.lvOnly).forEach(id => { if (!ids.includes(id)) delete c.lvOnly[id]; });
  c.ptsQ = Object.assign({}, c.ptsQ || {}); Object.keys(c.ptsQ).forEach(id => { if (!ids.includes(id)) delete c.ptsQ[id]; }); Object.assign(c.ptsQ, pts);
  // each level prints the question the blueprint picked for its heat, not a milder or harder family member
  c.heatPin = Object.assign({}, c.heatPin || {});
  bp.courses.forEach(k => { const m = Object.assign({}, c.heatPin[k] || {}); Object.keys(m).forEach(id => { if (!ids.includes(id)) delete m[id]; });
    picks[k].qs.forEach(q => { if (q.family && !m[q.id]) m[q.id] = q.id; }); c.heatPin[k] = m; });
  // nothing else may thin the test out: no point target, no per-section counts
  c.target = ''; c.sections = (c.sections || []).map(s => Object.assign({}, s, {count:0, levels:{mild:0, medium:0, spicy:0}}));
  c.blueprint = Object.assign(clone(bp), {filled:bpKey(ids)}); c.perPin = {}; if (c.perMode === 'scen') perAuto('scen', S.ui.perSalt || 0, !!S.ui.perLoose);
  bp.courses.forEach(k => { const p = picks[k]; let g = null; try { g = generateAll(S.bank, Object.assign(clone(c), {courseLevel:k, period:'', versions:1, mods:[]}))[0]; } catch {}
    const its = g ? g.sections.flatMap(s => s.items) : [], heat = {mild:0, medium:0, spicy:0};
    its.forEach(it => { const q = S.bank.find(x => x.id === it.id); heat[heatLv(q)]++; });
    res[k] = {n:g ? g.count : p.qs.length, pts:g ? g.total : p.qs.reduce((a, q) => a + (pts[q.id] ?? questionPoints(q)), 0), heat, short:p.short, heatShort:p.heatShort}; });
  return {res, ids, ptsNote};
}
function bpNewTest(bp){
  const was = draftTitle(S.config), kept = draftStash(); S.meta.draftId = uid();
  startDoc({title:bpTitle(bp), subtitle:'', docType:'test', directions:defaultConfig(S.bank, true).directions, versions:2, seed:rollSeedWord(), selected:[], assign:{}, overrides:{}, mods:[], target:'', courseLevel:'', period:'', perPin:{}, perVer:{}, ptsQ:{}, heatPin:{}, lvOnly:{},
    sections:[], manualOrder:true, keepOrder:true, answersAtEnd:'none', includeUnmatched:true, header:Object.assign({}, clone(S.config.header || {}), {fields:docFields('test')})});
  return kept ? was : '';
}
async function bpDialog(opts){
  opts = opts || {};
  const c = S.config, mine = myCourses().filter(k => LEVEL_SEED[k]); let inPlace = bpInPlace(opts.unit);
  const units = [...new Set(S.bank.filter(q => !q.retired).map(q => q.topic || 'General'))].sort(unitSort);
  const unit0 = (S.bank.find(q => q.id === (c.selected || [])[0]) || {}).topic || '';
  const isTest = (c.docType || 'test') === 'test';
  const fresh = !!opts.unit || !!opts.taught || !!opts.cumul; // Home's unit test: a blueprint for that unit, not one copied from the open test
  let bp = clone((isTest && !fresh && c.blueprint) || {rows:[], courses:mine.slice(), unit:fresh ? opts.unit : ''}); delete bp.filled;
  if (opts.unit) bp.rows = bpUnitRows(bp.unit, bp.courses);
  // Quiz from what I taught (Home's plan card or the menu): rows from the plans' topics since the last test or quiz
  const plK = typeof plCourses === 'function' ? (plCourses().includes(opts.taught || opts.cumul) ? (opts.taught || opts.cumul) : plCourses().includes(homeCourse()) ? homeCourse() : plCourses()[0]) : '';
  let tsp = plK && typeof plTaughtSpan === 'function' ? Object.assign({k:plK}, plTaughtSpan(plK)) : null;
  if (opts.taught && tsp){ const list = plTaughtRange(tsp.k, tsp.from, tsp.to); bp = {rows:bpTaughtRows(list), courses:mine.slice(), unit:bpTaughtUnit(list), taught:clone(tsp)}; }
  if (opts.cumul && tsp){ tsp.from = plYearStart(tsp.k); tsp.to = plISO(new Date()); const us = plUnitsRange(tsp.k, tsp.from, tsp.to);
    bp = {rows:bpExamRows(us), courses:mine.slice(), unit:'', cumul:true, taught:clone(tsp), skipSince:''}; }
  if (bp.taught && tsp) tsp = Object.assign(tsp, bp.taught);
  if (opts.taught && tsp && !bp.rows.length) setTimeout(() => toast(`Your ${plCourseName(tsp.k)} plans from ${plMD(tsp.from)} to ${plMD(tsp.to)} don’t name a topic from the question bank yet. Change the days, or add rows yourself.`), 300);
  if (!bp.rows.length && isTest && !fresh){ bp.rows = bpFromTest(mine[0] || ''); bp.unit = bp.unit || unit0; }
  if (!bp.rows.length && !isTest && !fresh){ bp.unit = unit0 || (typeof teachUnit === 'function' && teachUnit()) || ''; } // homework or a review: start from its unit, not its questions
  if (!bp.courses || !bp.courses.length) bp.courses = mine.slice();
  const stds = () => [...new Set(S.bank.filter(q => !q.retired && (!bp.unit || (q.topic || 'General') === bp.unit)).flatMap(bpStds))].sort();
  if (!bp.rows.length && !isTest && stds().length) bp.rows = [{std:stds()[0], n:5, pts:50, heat:{mild:2, medium:2, spicy:1}}];
  const lessons = () => { const inU = S.bank.filter(q => !q.retired && (!bp.unit || (q.topic || 'General') === bp.unit)); return [...new Set(inU.map(q => q.topic || 'General'))].sort(unitSort).flatMap(u => lessonsOf(u, inU).filter(l => inU.some(q => qTopics(q).includes(l)))); };
  const have = (r, k) => S.bank.filter(q => !q.retired && !q.draft && levelHas(q.courseLevels, {key:k}) && bpHas(q, r) && (!bp.unit || (q.topic || 'General') === bp.unit)).length;
  const opt = (v, l, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(l)}</option>`;
  const rowSel = r => { const ls = lessons().concat(r.lesson && !lessons().includes(r.lesson) ? [r.lesson] : []), ss = stds().concat(r.std && !stds().includes(r.std) ? [r.std] : []);
    const us = bp.unit ? [] : units.concat(r.unit && !units.includes(r.unit) ? [r.unit] : []);
    return `<select class="inp bp-std" aria-label="Unit, standard or topic">${us.length ? `<optgroup label="Whole units">${us.map(u => opt('U:' + u, u, r.unit === u)).join('')}</optgroup>` : ''}${ls.length ? `<optgroup label="Topics">${ls.map(l => opt('L:' + l, l, !r.unit && r.lesson === l)).join('')}</optgroup><optgroup label="Standards">` : ''}${ss.map(x => opt(x, x, !r.lesson && !r.unit && x === r.std)).join('')}${ls.length ? '</optgroup>' : ''}</select>`; };
  const rowHTML = (r, i) => `<tr data-i="${i}"><td>${rowSel(r)}<span class="help block">${bp.courses.map(k => `${esc(COURSES[k].short)}: ${have(r, k)} in bank`).join(' · ')}</span></td>
    <td><input class="inp bp-n" type="number" min="1" max="12" value="${r.n}" aria-label="Questions"></td><td><input class="inp bp-p" type="number" min="1" max="200" value="${r.pts}" aria-label="Points"></td>
    ${BP_HEATS.map(h => `<td><input class="inp bp-h" data-h="${h}" type="number" min="0" max="12" value="${+r.heat[h] || 0}" aria-label="${LEVEL_LABEL[h]} questions"></td>`).join('')}<td><button type="button" class="btn sm ghost" data-bp-del="${i}" aria-label="Remove this row">✕</button></td></tr>`;
  const sum = () => { const off = bp.rows.map((r, i) => [i, BP_HEATS.reduce((a, h) => a + (+r.heat[h] || 0), 0), +r.n || 0]).filter(([, hs, n]) => hs && hs !== n);
    return `${bp.rows.reduce((a, r) => a + Math.max(+r.n || 0, BP_HEATS.reduce((s, h) => s + (+r.heat[h] || 0), 0)), 0)} questions · ${bp.rows.reduce((a, r) => a + (+r.pts || 0), 0)} points${off.length ? ` · row ${off.map(([i]) => i + 1).join(', ')}: the heat mix doesn’t add to the questions` : ''}`; };
  const where = inPlace ? '' : `<p class="help m-0">This fills a new test${draftWorthKeeping() ? `. “${esc(draftTitle(c))}” stays as it is in My tests` : ''}.</p>`;
  const bodyHTML = () => `<div class="grid gap-3">
    <p class="m-0">${bp.cumul ? 'A cumulative exam with a row for each unit your lesson plans cover on these days. EZA Physics fills it for each course from that course’s own questions, so every course covers the same units with the same points.' : bp.taught ? 'A quiz on the topics your lesson plans name on these days. EZA Physics fills it for each course from that course’s own questions, so every course is quizzed on the same topics with the same points.' : 'Set what the test covers once. EZA Physics fills it for each course from that course’s own questions, so Honors and Regular cover the same standards (or topics) with the same points.'}</p>${where}
    <div class="flex flex-wrap gap-3 items-end"><label class="fld m-0"><span class="fld-l">Unit</span><select class="inp" id="bp-unit" style="width:auto"><option value="">Any unit</option>${units.map(u => `<option value="${esc(u)}"${u === bp.unit ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select></label>
      <fieldset class="fld m-0"><legend class="fld-l">Courses</legend><div class="flex gap-3">${mine.map(k => `<label class="tog"><input type="checkbox" class="bp-k" value="${k}"${bp.courses.includes(k) ? ' checked' : ''}><span>${esc(COURSES[k].name)}</span></label>`).join('') || '<span class="help">Set your courses in Courses I teach</span>'}</div></fieldset>
      ${mine.length && isTest && (c.selected || []).length ? `<label class="fld m-0"><span class="fld-l">Start from this test</span><select class="inp" id="bp-from" style="width:auto"><option value="">Choose…</option>${mine.map(k => `<option value="${k}">Its ${esc(COURSES[k].short)} questions</option>`).join('')}</select></label>` : ''}</div>
    ${tsp ? `<details class="dn-more bp-pl"${bp.cumul || bp.taught || BP_PL_OPEN ? ' open' : ''}><summary>Fill from my lesson plans: the topics or units they name on chosen days</summary><div class="flex flex-wrap gap-3 items-end bp-taught pt-2">${plCourses().length > 1 ? `<label class="fld m-0"><span class="fld-l">Plans for</span><select class="inp" id="bp-tk" style="width:auto">${plCourses().map(k => `<option value="${esc(k)}"${k === tsp.k ? ' selected' : ''}>${esc(plCourseName(k))}</option>`).join('')}</select></label>` : ''}
      <label class="fld m-0"><span class="fld-l">From</span><input class="inp" type="date" id="bp-tf" value="${esc(tsp.from)}"></label><label class="fld m-0"><span class="fld-l">To</span><input class="inp" type="date" id="bp-tt" value="${esc(tsp.to)}"></label>
      <button type="button" class="btn sm" id="bp-tgo" title="One row for each topic the days name">Topics on these days</button><button type="button" class="btn sm" id="bp-ugo" title="One row for each unit the days are in, 4 questions each">Units on these days</button>
      <label class="tog w-full"><input type="checkbox" id="bp-skip"${bp.skipSince ? ' checked' : ''}><span>Leave out questions on tests saved since <span id="bp-skipd">${esc(plMD(bp.skipSince || tsp.from))}</span></span></label></div></details>` : ''}
    <div class="per-wrap"><table class="bp-tab"><thead><tr><th>${bp.unit ? 'Standard or topic' : 'Unit, standard or topic'}</th><th>Questions</th><th>Points</th>${BP_HEATS.map(h => `<th>${LEVEL_LABEL[h]}</th>`).join('')}<th></th></tr></thead><tbody>${bp.rows.map(rowHTML).join('')}</tbody></table></div>
    <div class="flex justify-between items-center"><button type="button" class="btn sm" id="bp-add">+ Add a row</button><b id="bp-sum">${sum()}</b></div></div>`;
  const r = await modal({title:bp.cumul ? 'Midterm or final from my plans' : bp.taught ? 'Quiz from what I taught' : 'Test blueprint', wide:true, body:`<div id="bp-root">${bodyHTML()}</div>`,
    onOpen:root => { const box = $('#bp-root', root);
      const read = () => { if (tsp){ const v = id => ($(id, box) || {}).value; tsp.k = v('#bp-tk') || tsp.k; tsp.from = v('#bp-tf') || tsp.from; tsp.to = v('#bp-tt') || tsp.to; const sk = $('#bp-skip', box); if (sk) bp.skipSince = sk.checked ? tsp.from : ''; const sd = $('#bp-skipd', box); if (sd) sd.textContent = plMD(tsp.from); } bp.unit = ($('#bp-unit', box) || {}).value || ''; bp.courses = $$('.bp-k', box).filter(x => x.checked).map(x => x.value);
        $$('tbody tr', box).forEach(tr => { const r0 = bp.rows[+tr.dataset.i]; if (!r0) return; const sv = $('.bp-std', tr).value; if (/^U:/.test(sv)){ r0.unit = sv.slice(2); r0.std = ''; delete r0.lesson; } else if (/^L:/.test(sv)){ r0.lesson = sv.slice(2); r0.std = ''; delete r0.unit; } else { r0.std = sv; delete r0.lesson; delete r0.unit; } r0.n = Math.max(1, +$('.bp-n', tr).value || 1); r0.pts = Math.max(1, +$('.bp-p', tr).value || 1); $$('.bp-h', tr).forEach(x => { r0.heat[x.dataset.h] = Math.max(0, +x.value || 0); }); }); };
      const draw = () => { box.innerHTML = bodyHTML(); };
      const tally = () => { const s0 = $('#bp-sum', box); if (s0) s0.textContent = sum(); };
      // numbers only update the total; redrawing would pull the box out from under the cursor
      box.addEventListener('change', e => { read(); if (!e.target.matches('#bp-unit, .bp-k, #bp-from, .bp-std')){ tally(); return; } if (e.target.id === 'bp-from' && e.target.value){ bp.rows = bpFromTest(e.target.value); }
        // a new unit: drop the rows whose standard or lesson that unit has no questions for, and start one row when none is left
        if (e.target.id === 'bp-unit'){ const ok = stds(); const okL = lessons(); bp.rows = bp.rows.filter(r0 => r0.unit ? !bp.unit : r0.lesson ? okL.includes(r0.lesson) : ok.includes(stdCanon(r0.std))); if (!bp.rows.length && ok.length) bp.rows = [{std:ok[0], n:5, pts:50, heat:{mild:2, medium:2, spicy:1}}]; }
        draw(); });
      box.addEventListener('input', e => { if (e.target.matches('.bp-n, .bp-p, .bp-h')){ read(); tally(); } });
      box.addEventListener('click', e => { const d = e.target.closest('[data-bp-del]'); if (d){ read(); bp.rows.splice(+d.dataset.bpDel, 1); draw(); return; }
        if (e.target.id === 'bp-ugo'){ read(); if (tsp.from > tsp.to){ toast('“From” comes after “To”', 'error'); return; }
          const us = plUnitsRange(tsp.k, tsp.from, tsp.to);
          if (!us.length){ toast(`Your ${plCourseName(tsp.k)} plans from ${plMD(tsp.from)} to ${plMD(tsp.to)} don’t name a unit from the question bank.`, 'error'); return; }
          bp.rows = bpExamRows(us); bp.unit = ''; bp.cumul = true; bp.taught = clone(tsp); draw();
          toast(`${us.length} unit${us.length === 1 ? '' : 's'} from ${plMD(tsp.from)} to ${plMD(tsp.to)}: ${us.join(', ')}`, 'success'); return; }
        if (e.target.id === 'bp-tgo'){ read(); if (tsp.from > tsp.to){ toast('“From” comes after “To”', 'error'); return; }
          const list = plTaughtRange(tsp.k, tsp.from, tsp.to);
          if (!list.length){ toast(`Your ${plCourseName(tsp.k)} plans from ${plMD(tsp.from)} to ${plMD(tsp.to)} don’t name a topic from the question bank. Pick topics in each day’s Topic box, or add rows here.`, 'error'); return; }
          bp.rows = bpTaughtRows(list); bp.unit = bpTaughtUnit(list); bp.taught = clone(tsp); delete bp.cumul; draw();
          toast(`${list.length} topic${list.length === 1 ? '' : 's'} from ${plMD(tsp.from)} to ${plMD(tsp.to)}: ${list.map(x => x.topic).join(', ')}`, 'success'); return; }
        if (e.target.id === 'bp-add'){ read(); const l0 = lessons().find(l => !bp.rows.some(x => x.lesson === l)); bp.rows.push(Object.assign(l0 && bp.rows.some(x => x.lesson) ? {std:'', lesson:l0} : {std:stds()[0] || ''}, {n:1, pts:10, heat:{mild:0, medium:1, spicy:0}})); draw(); } });
      root.__bpRead = read; },
    actions:[{label:'Cancel', value:null}].concat(inPlace ? [{label:'Save the blueprint', value:'save', run:root => { root.__bpRead(); return 'save'; }}] : [])
      .concat([{label:inPlace ? 'Fill the test' : 'Fill a new test', kind:'primary', run:root => { root.__bpRead(); if (!bp.rows.length || !bp.courses.length){ toast('Add a row and pick a course first', 'error'); return false; } return 'fill'; }}])});
  if (!r) return;
  if (r === 'save'){ c.blueprint = Object.assign(clone(bp), c.blueprint && c.blueprint.filled ? {filled:c.blueprint.filled} : {}); saveSoon(); toast('Blueprint saved with this test', 'success'); return; }
  { const avoid = bpAvoid(bp), rng = mulberry32(seedHash('bp-dry'));
    if (!bp.courses.some(k => bpPick(bp.rows, k, bp.unit, rng, avoid).qs.length)){
      toast(`The bank has no ${bp.unit ? bp.unit + ' ' : ''}questions for ${[...new Set(bp.rows.map(bpName))].join(', ')} on these courses, so nothing changed. Pick standards or topics from this unit.`, 'error'); return; } }
  if (inPlace && bp.unit && !bpInPlace(bp.unit)) inPlace = false; // the unit was changed in the dialog: that's a new test
  const kept = inPlace ? '' : bpNewTest(bp);
  const blank = /^(untitled test|unit test)?$/i.test(String(S.config.title || '').trim()) || S.config.title === bpTitle(bp);
  S.ui.bpSalt = (S.ui.bpSalt || 0) + 1;
  const {res, ids, ptsNote} = bpApply(bp, S.ui.bpSalt);
  if (blank) S.config.title = bpTitle(bp, ids);
  afterCfgChange(true);
  const mix = x => BP_HEATS.filter(h => x.heat[h]).map(h => `${x.heat[h]} ${LEVEL_LABEL[h].toLowerCase()}`).join(', ');
  const warn = [];
  bp.courses.forEach(k => { const x = res[k], nm = COURSES[k].short;
    if (x.short.length) warn.push(`${nm}: not enough ${[...new Set(x.short)].join(', ')} questions in the bank`);
    const hs = new Map(); x.heatShort.forEach(s => { const g = hs.get(s.std + '|' + s.want) || Object.assign({}, s, {n:0, gots:{}}); g.n++; g.gots[s.got] = (g.gots[s.got] || 0) + 1; hs.set(s.std + '|' + s.want, g); });
    hs.forEach(g => warn.push(`${nm}: only ${g.of - g.n} ${LEVEL_LABEL[g.want].toLowerCase()} ${g.std} question${g.of - g.n === 1 ? '' : 's'} to use, so ${Object.entries(g.gots).map(([h, n]) => `${n} ${LEVEL_LABEL[h].toLowerCase()}`).join(' and ')} instead`)); });
  const msg = (kept ? `New test. “${kept}” is kept in My tests. ` : '') + bp.courses.map(k => `${COURSES[k].short}: ${res[k].n} questions, ${fmtNum(res[k].pts)} pts${mix(res[k]) ? ` (${mix(res[k])})` : ''}`).join(' · ') + (warn.concat(ptsNote).length ? '. ' + warn.concat(ptsNote).join('. ') : '');
  toast(msg, warn.length || ptsNote.length ? '' : 'success');
  if (opts.then === 'per-build') setTimeout(perBuildDialog, 60);
}
// Expected average for a period, from how often students got each question right (or its heat when there are no results yet)
const BP_GUESS = {mild:0.82, medium:0.68, spicy:0.52};
function perExpect(items){
  let tot = 0, got = 0, known = 0;
  items.forEach(it => { const q = S.bank.find(x => x.id === it.id) || {}, pts = +it.points || 0; let p = null;
    try { const r = quality(it.id); if (r && r.n >= 5 && isFinite(r.p)) { p = r.p > 1 ? r.p / 100 : r.p; known++; } } catch {}
    if (p == null) p = BP_GUESS[heatLv(q)] || 0.68; tot += pts; got += pts * p; });
  return {pct:tot ? got / tot * 100 : 0, known, n:items.length};
}
ACT['bp-cumul'] = () => { const x = $('#modal-root [data-mi="0"]'); if (x){ x.click(); setTimeout(() => bpDialog({cumul:'any'}), 60); } else bpDialog({cumul:'any'}); };
ACT['bp-taught'] = () => { const x = $('#modal-root [data-mi="0"]'); if (x){ x.click(); setTimeout(() => bpDialog({taught:'any'}), 60); } else bpDialog({taught:'any'}); };
ACT['bp-open'] = () => { const x = $('#modal-root [data-mi="0"]'), fromPb = !!$('#modal-root .pb'); if (x){ x.click(); setTimeout(() => bpDialog({then:fromPb ? 'per-build' : ''}), 60); } else bpDialog(); };


/* ----- A Regular version of a question: a milder copy that Regular tests print in its place, shown next to the original ----- */
const lvTwinKeys = () => { const m = myCourses(); return m.includes('regular') && m.some(k => k !== 'regular') ? {reg:'regular', hi:(m.find(k => k === 'honors') || m.find(k => k !== 'regular'))} : null; };
function lvSideHTML(q, k){
  let inst; try { inst = instantiate(q, rngFor('lvt', q.id), Object.assign({}, S.config, {courseLevel:k, period:''})); } catch (e){ return `<div class="err-box">${esc(e.message)}</div>`; }
  inst.num = ''; inst.boxes = []; inst.partBoxes = null; inst.fillPage = false; inst.blank = null;
  const p = S.config.preview || {}, style = `--pf:${FONTS[p.font] || FONTS['Crimson Pro']};--ps:1;--plh:1.45;--sf:1;--acc:${ACCENTS[p.accent] || ACCENTS.cobalt}`;
  return `<div class="lvt-col"><div class="lvt-h"><b>${esc(COURSES[k] ? COURSES[k].name : k)}</b><span class="help">${esc(q.title)} · ${LEVEL_LABEL[heatLv(q)]} · ${fmtNum(questionPoints(q))} pts</span></div><div class="paper mini qpv-paper${(S.config.vis || {}).noUnits !== false ? ' no-pu' : ''}" style="${style}">${questionHTML(inst, S.config, 'exam')}</div></div>`;
}
async function lvTwinDialog(shown){
  const K = lvTwinKeys(); if (!K) return;
  const src = selIdOf(shown), q = S.bank.find(x => x.id === src); if (!q) return;
  const pinned = ((S.config.heatPin || {})[K.reg] || {})[src], had = pinned && S.bank.find(x => x.id === pinned);
  let nq = had, made = null;
  if (!nq && heatStep(q, -1) === heatLv(q)){ // already the mildest: a copy to adjust
    const c0 = clone(q); ['use', 'stats', 'usedIn', 'favorite', 'heatLock'].forEach(k => delete c0[k]); if (!q.family) q.family = q.id;
    nq = normalizeQuestion(Object.assign(c0, {id:uid(), title:q.title + ' (Regular)', family:q.family, draft:true})); S.bank.splice(S.bank.indexOf(q) + 1, 0, nq); made = {q:nq, did:[], none:true, copy:true}; }
  if (!nq){ made = heatMake(src, -1); if (!made) return; nq = made.q || made; }
  const r = await modal({title:`A ${COURSES[K.reg].name} version of “${q.title}”`, wide:true,
    body:`<div class="grid gap-3"><p class="m-0">${made && made.copy ? 'This one is already mild, so this is a copy for you to adjust.' : made && made.q ? esc(heatDidText(made)) : `“${esc(nq.title)}” is the milder version of this problem.`} ${esc(COURSES[K.reg].name)} tests also get its hints, work boxes and word banks.</p>
      <div class="lvt">${lvSideHTML(q, K.hi)}${lvSideHTML(nq, K.reg)}</div></div>`,
    actions:[{label:made && made.q ? 'Don’t keep it' : 'Cancel', value:'no'}, {label:'Edit it first', value:'edit'}, {label:`Use it on ${COURSES[K.reg].name} tests`, kind:'primary', value:'use'}]});
  if (r === 'use' || r === 'edit'){
    heatPinSet(K.reg, src, nq.id); const c = S.config;
    if (c.lvOnly && Array.isArray(c.lvOnly[src]) && !c.lvOnly[src].includes(K.reg)) c.lvOnly[src] = c.lvOnly[src].concat(K.reg);
    S.dirty = true; saveSoon(); afterCfgChange(true);
    if (r === 'edit'){ setWs('bank'); ACT['go-q']({dataset:{id:nq.id}}); }
    toast(`${COURSES[K.reg].name} tests print “${nq.title}” in this spot`, 'success');
  } else if (made && made.q){ S.bank = S.bank.filter(x => x !== made.q); if (q.family === q.id && famOf(q).length <= 1) delete q.family; afterBankChange(true); }
}
ACT['lv-twin'] = b => lvTwinDialog(b.dataset.id);
// A saved test that is set up for every period
const perSetTxt = c => c && (c.perMode || (c.perVer && Object.keys(c.perVer).length) || (c.perPin && Object.keys(c.perPin).length) || c.blueprint) ? ` · all periods${c.perMode === 'scen' ? ', own scenarios' : ''}` : '';

/* ----- Saving a test built for several periods: one library entry per period, each with its own versions, keys and grades ----- */
const perBuilt = c => { c = c || S.config; return !!c.perMode && perList().length > 1 && perOn(c).length > 0; };
const perAnd = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
// "Honors, Periods 1 and 2" or "Honors, Period 1; Regular, Periods 4, 6 and 7"
function perNames(Ps){
  return [...new Set(Ps.map(P => P.k))].map(k => { const L = Ps.filter(P => P.k === k).map(P => P.p), num = L.length > 1 && L.every(p => /^Period\s+/i.test(p));
    return `${COURSES[k].name}, ${num ? 'Periods ' + perAnd(L.map(p => p.replace(/^Period\s+/i, ''))) : perAnd(L)}`; }).join('; ');
}
// Each period's setup, exactly as Build for all periods prints it
function perSnaps(){
  const base = clone(effectiveCfg());
  return perOn().map(P => { const cfg = perApply(clone(base), P); cfg.course = `${COURSES[P.k].name}, ${P.p}`; return {P, cfg}; });
}
// The library entries of this test's periods (same seed), whatever the generator shows now
const perSaved = c => S.history.filter(e => e.config && e.config.period && perFind(e.config.period) && perBase(e.config) === perBase(c));
const perRoster = P => S.rosters.find(r => ppPers([r.name])[0] === ppPers([P.p])[0]);
function perLibName(cfg){
  const own = Object.keys((S.meta && S.meta.perCourse) || {}).reduce((t, p) => t.replace(` (${p})`, ''), String(cfg.saveName || '').trim());
  return own ? `${own} (${cfg.period})` : libAutoName(cfg);
}
// Is every period's library copy the same as the setup now?
const perSavedSame = () => { const old = perSaved(S.config); return perSnaps().every(({P, cfg}) => { const e = old.find(x => x.config.period === P.p); return e && JSON.stringify(e.config) === JSON.stringify(cfg); }); };
async function perSaveToLibrary(){
  if (S.dirty) regen();
  const now = new Date().toISOString(), old = perSaved(S.config);
  const rows = perSnaps().map(({P, cfg}) => { const G = generateAll(S.bank, cfg), ids = [...new Set(G.flatMap(v => v.sections.flatMap(x => x.items.map(it => it.id))))], use = new Set(ids.concat(cfg.selected || []));
    return {P, ids, cur:old.find(e => e.config.period === P.p), snap:{date:now, title:perLibName(cfg), seed:cfg.seed, versions:G.length, ids, total:G[0] ? G[0].total : 0, config:cfg, bank:clone(S.bank.filter(q => use.has(q.id)))}}; });
  if (!rows.length || !rows.some(r => r.ids.length)){ toast('This exam has no questions yet', 'error'); return false; }
  const upd = rows.filter(r => r.cur);
  if (upd.length && !await confirmBox(upd.length === 1 ? 'Update the saved test?' : 'Update the saved tests?', `${perAnd(upd.map(r => `“${r.cur.title}”`))} in the library will be replaced with the current setup. Classes, notes and grades stay.`, 'Update')) return false;
  const made = [];
  rows.forEach(r => { if (r.cur){ Object.assign(r.cur, r.snap, {date:r.cur.date, updated:now}); return; }
    const ro = perRoster(r.P); r.cur = Object.assign({id:uid(), className:ro ? ro.name : '', notes:''}, r.snap); made.push(r.cur); });
  S.history.unshift(...made);
  const mine = rows.find(r => r.P.p === S.config.period) || rows[0]; S.ui.libId = mine.cur.id; S.ui.libSel = mine.cur.id;
  toast(`Saved ${perNames(rows.map(r => r.P))} to the library, one test for each period`, 'success');
  saveSoon(); if (S.ui.ws === 'gen') renderCfg(); else if (S.ui.ws === 'lib') renderLib();
  return true;
}
// Codes on a saved period's pages (P2-B), as Build for all periods printed them
function perCodeVers(G, cfg){
  const P = cfg && cfg.period && perFind(cfg.period); if (!P) return G;
  G.forEach(v => { v.code = perCode(P, v); const t = footerText(v, cfg); v.foot = verLastOn(cfg) ? t : (t ? t + ' · ' : '') + v.code; });
  return G;
}

/* ----- A makeup copy for an absent student: in each spot, a question another period of the same course got, new numbers ----- */
function perMakeupCfg(P, n){
  const base = clone(effectiveCfg()), cfg = perApply(clone(base), P), own = perPins(base, P.p), mu = {};
  let fresh = 0, tot = 0;
  const others = perList().filter(x => x.k === P.k && x.p !== P.p);
  (base.selected || []).forEach(sid => { tot++; const mine = own[sid] || sid;
    const alt = others.map(x => perPins(base, x.p)[sid] || sid).find(id => id !== mine && S.bank.some(q => q.id === id && !q.retired));
    if (alt){ fresh++; if (alt !== sid) mu[sid] = alt; } else if (own[sid]) mu[sid] = own[sid]; });
  cfg.perPin = Object.assign({}, cfg.perPin || {}, {[P.p]:mu}); cfg.perVer = {}; cfg.versions = 1; cfg.mods = [];
  cfg.seed = `${cfg.seed}-MU${n}`; cfg.course = `${COURSES[P.k].name}, ${P.p} makeup`;
  return {cfg, fresh, tot};
}
async function perMakeupDialog(){
  const Ps = perList(); if (!Ps.length) return;
  const cur = S.config.period && perFind(S.config.period) ? S.config.period : Ps[0].p;
  const r = await modal({title:'Makeup copy', body:`<div class="grid gap-3"><p class="m-0">For a student who missed the test. In each spot EZA Physics uses a question another period of the same course got, so it’s new to them, with new numbers. Where every period has the same question, it keeps it with new numbers.</p>
    <label class="fld m-0"><span class="fld-l">The student’s period</span><select class="inp" id="mu-p">${Ps.map(P => `<option value="${esc(P.p)}"${P.p === cur ? ' selected' : ''}>${esc(P.p)} (${esc(COURSES[P.k].short)})</option>`).join('')}</select></label></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Print exam and key', kind:'primary', run:root => $('#mu-p', root).value}]});
  if (!r) return;
  const P = perFind(r); if (!P) return;
  S.ui.muN = (S.ui.muN || 0) + 1;
  const {cfg, fresh, tot} = perMakeupCfg(P, S.ui.muN), g = generateAll(S.bank, cfg);
  doPrint(g.map(v => examHTML(v, cfg)).join('') + g.map(v => keyHTML(v, cfg)).join(''), g);
  toast(fresh ? `${fresh} of ${tot} questions are ones ${P.p} didn’t see. Every number is new.` : `Every period has the same questions, so this copy has new numbers only. Give a period its own questions in Compare periods.`, fresh ? 'success' : '');
}
ACT['per-makeup'] = () => perMakeupDialog();

/* ---------- Master key: one answer key for every version (and every period of the same course) ----------
   Each question appears once: its rubric and any written answers, then one row per version with the givens
   (so a paper can be matched by its numbers) and every numerical answer with the range that earns credit. */
function mkGroups(){
  if (S.dirty) regen();
  const cur = S.config.period, Ps = typeof perList === 'function' ? perList() : [], P0 = cur ? Ps.find(P => P.p === cur) : null;
  if (P0){
    const base = clone(effectiveCfg()), skip = perSkipSet();
    return Ps.filter(P => P.k === P0.k && (P.p === cur || !skip.has(P.p))).map(P => { const cfg = perApply(clone(base), P); cfg.course = `${COURSES[P.k].name}, ${P.p}`;
      return {label:P.p, cfg, rows:generateAll(S.bank, cfg).map(v => ({v, code:perCode(P, v)}))}; });
  }
  return [{label:'', cfg:S.config, rows:S.gen.map(v => ({v, code:v.code || v.letter}))}];
}
const mkBlank = p => p.kind === 'calc' && !String(p.raw && p.raw.expr || '').trim(); // an "explain" part typed as a calculation with no formula
function mkRange(p){
  const t = +p.tol, x = p.value; if (!(t > 0) || !isFinite(x)) return '';
  const d = p.tolType === 'abs' ? t : Math.abs(x) * t / 100, f = v => fmtPart(Object.assign({}, p, {value:v}), true);
  return `${f(x - d)} to ${f(x + d)}`.replace(/(^|to )-/g, '$1−');
}
function mkAns(p){
  if (mkBlank(p)) return '<i>by hand</i>';
  if (p.kind === 'short') return p.model || '<i>by hand</i>';
  if (p.kind === 'choice') return `<b>${esc(p.plain)}</b>`;
  const r = mkRange(p);
  return `<b>${esc(String(p.plain).replace(/^-/, '−'))}${p.units ? ' ' + esc(p.units) : ''}</b>${r ? `<span class="mk-rg">${esc(r)}</span>` : ''}`;
}
function mkRubric(it){
  if (it.boxRubric) return it.boxRubric.steps.map(st => `<span class="mk-st">${st.html} <b>${fmtNum(st.pts)}</b></span>`).join('');
  if (it.type === 'numerical' && it.parts.length > 1 && it.parts.some(p => p.points !== '')) return it.parts.map(p => `<span class="mk-st">(${esc(p.label)}) <b>${fmtNum(+p.points || 0)}</b></span>`).join('');
  return '';
}
function masterKeyHTML(){
  const G = mkGroups(), cfg0 = G[0].cfg, all = G.flatMap(g => g.rows.map(r => Object.assign({grp:g.label}, r)));
  const Q = new Map();
  all.forEach(r => r.v.sections.forEach(s => s.items.forEach(it => { if (!Q.has(it.id)) Q.set(it.id, {first:it, rows:[]}); Q.get(it.id).rows.push({code:r.code, it}); })));
  const pers = G.map(g => g.label).filter(Boolean), nv = all.length;
  const totals = [...new Set(all.map(r => fmtNum(r.v.total)))];
  let h = paperOpen(cfg0, 'key mkey', null);
  h += `<div class="mk-head"><div class="mk-t">${esc(cfg0.title || 'Test')}</div><div class="mk-s">Master answer key · ${pers.length ? esc(pers.join(', ')) + ' · ' : ''}${nv} version${nv === 1 ? '' : 's'} · ${totals.join(' / ')} points</div>
    <p class="mk-how">Find the code at the end of the student’s test, or match the given numbers, then read across. Ranges are the answers that earn full credit.</p></div>`;
  [...Q.values()].forEach(({first, rows}) => {
    const nums = new Map(); rows.forEach(r => { const k = String(r.it.num); nums.set(k, (nums.get(k) || []).concat(r.code)); });
    const numTxt = nums.size === 1 ? [...nums.keys()][0] : [...nums].map(([n, cs]) => `${n} (${cs.join(', ')})`).join(' · ');
    const pts = [...new Set(rows.map(r => fmtNum(r.it.points)))].join(' / ');
    const every = rows.length === nv ? '' : ` <span class="mk-only">only ${rows.map(r => r.code).join(', ')}</span>`;
    h += `<section class="mk-q"><div class="mk-qh"><span class="mk-n">${numTxt}.</span> <span class="mk-qt">${esc(first.title || '')}</span><span class="mk-p">${pts} pt${pts === '1' ? '' : 's'}</span>${every}</div>`;
    const rub = mkRubric(first); if (rub) h += `<div class="mk-rub">${rub}</div>`;
    if (first.type === 'numerical'){
      const parts = first.parts, givens = solKnown(first);
      const same = parts.map((p, i) => p.kind !== 'calc' || mkBlank(p) ? rows.every(r => r.it.parts[i] && mkAns(r.it.parts[i]) === mkAns(p)) : false);
      parts.forEach((p, i) => { if (same[i]) h += `<p class="mk-same"><b>(${esc(p.label)})</b> ${mkAns(p)}${p.kind === 'short' || mkBlank(p) ? ` <span class="mk-same-t">same on every version</span>` : ''}</p>`; });
      const cols = parts.map((p, i) => same[i] ? -1 : i).filter(i => i >= 0);
      if (cols.length){
        h += `<table class="mk-tab"><thead><tr><th>Code</th>${givens.map(g => `<th class="mk-g">${symHTML(g.sym || g.name)}${g.unit ? ` <span class="mk-u">(${esc(g.unit)})</span>` : ''}</th>`).join('')}${cols.map(i => `<th>(${esc(parts[i].label)})</th>`).join('')}</tr></thead><tbody>`;
        rows.forEach(r => { const it = r.it, vs = new Map((it.vars || []).map(v => [v.name, v]));
          h += `<tr><td class="mk-c">${esc(r.code)}</td>${givens.map(g => { const v = vs.get(g.name); return `<td class="mk-g">${v ? fmtNum(v.value, v.d) : '—'}</td>`; }).join('')}${cols.map(i => `<td>${it.parts[i] ? mkAns(it.parts[i]) : '—'}</td>`).join('')}</tr>`; });
        h += `</tbody></table>`;
      }
      const ft = parts.filter(p => p.kind === 'calc' && /\bans_[A-Za-z0-9]+/.test(String(p.raw && p.raw.expr || '')));
      if (ft.length) h += `<p class="mk-ft">Carry-through: ${ft.map(p => { const from = [...new Set(String(p.raw.expr).match(/\bans_([A-Za-z0-9]+)/g).map(x => x.slice(4)))]; return `(${esc(p.label)}) uses (${from.map(esc).join('), (')})`; }).join('; ')}. If an earlier answer is wrong, give full credit for correct work with the student’s own value.</p>`;
    } else {
      const ans = rows.map(r => ({code:r.code, a:keyAnswer(r.it)}));
      if (ans.every(x => x.a === ans[0].a)) h += `<p class="mk-same">${ans[0].a} <span class="mk-same-t">same on every version</span></p>`;
      else h += `<table class="mk-tab"><tbody>${ans.map(x => `<tr><td class="mk-c">${esc(x.code)}</td><td>${x.a}</td></tr>`).join('')}</tbody></table>`;
    }
    h += `</section>`;
  });
  return h + `</div>`;
}

// the blueprint's "Fill from my lesson plans" fold stays the way the teacher left it while the dialog redraws
let BP_PL_OPEN = false;
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('bp-pl')) BP_PL_OPEN = e.target.open; }, true);
