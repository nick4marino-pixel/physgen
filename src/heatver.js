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
    const right = (q.options || []).filter(o => o.correct), wrong = (q.options || []).filter(o => !o.correct);
    if (dir < 0){
      if (q.type === 'multiple-choice' && wrong.length > 2){ const keep = new Set([...wrong].sort((a, b) => !!b.why - !!a.why).slice(0, 2)); q.options = q.options.filter(o => o.correct || keep.has(o)); did.push('three choices instead of ' + (right.length + wrong.length)); }
      if (q.type === 'multi-select' && !/\(choose \d+\)/i.test(q.stem)){ addStem(`(Choose ${right.length}.)`); did.push('it says how many to choose'); }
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
const heatDidText = r => r.none ? 'PhysGen couldn’t change this kind of question by itself, so edit the new version to change how hard it is.' : `New version: ${r.did.join(', ')}. Check it, then mark it reviewed.`;
const lvlNames = () => { const L = S.config.levelSet || {}; return COURSE_LEVELS.map(([k]) => [k, levelOf({courseLevel:k, levelSet:L}) || {}]); };
// In the question editor: the family, and buttons to make the missing versions
function heatVerHTML(q){
  const fam = famOf(q).filter(x => !x.retired || x === q).sort((a, b) => heatRank(a) - heatRank(b)), lv = lvlNames();
  const useBy = h => lv.filter(([, L]) => L.heat === h).map(([, L]) => L.name);
  const row = x => `<button type="button" class="hv-m${x === q ? ' on' : ''}" ${x === q ? 'aria-current="true" disabled' : `data-act="go-q" data-id="${esc(x.id)}"`} title="${x === q ? 'This version' : 'Open this version'}">${LEVEL_ICON[heatLv(x)]}<span class="hv-n">${LEVEL_LABEL[heatLv(x)]}${x === q ? ' · this one' : ''}${x.draft ? ' · draft' : ''}</span>${useBy(heatLv(x)).length ? `<span class="help">${esc(useBy(heatLv(x)).join(' and '))} tests</span>` : ''}</button>`;
  const can = d => { const l = heatStep(q, d); return l !== heatLv(q) && !famAt(q, l); };
  const b = (can(-1) ? `<button class="btn sm" data-act="hv-make" data-id="${esc(q.id)}" data-dir="-1">${LEVEL_ICON[heatStep(q, -1)]} Make a milder version</button>` : '')
    + (can(1) ? `<button class="btn sm" data-act="hv-make" data-id="${esc(q.id)}" data-dir="1">${LEVEL_ICON[heatStep(q, 1)]} Make a spicier version</button>` : '')
    + (fam.length > 1 && q.draft && q.family ? `<button class="btn sm ghost" data-act="hv-ai" data-id="${esc(q.id)}" title="Ask the AI assistant to rewrite this version for its heat level">${ico('sparkle', 14)} Rewrite with AI</button>` : '');
  return `<div class="hv-box"><div class="hv-h"><span class="fld-l m-0">Mild, medium and spicy versions</span>${fam.length > 1 ? `<span class="help">${fam.length} versions of this problem</span>` : ''}</div>
    ${fam.length > 1 ? `<div class="hv-list">${fam.map(row).join('')}</div>` : `<p class="help m-0">Make an easier or harder version of this same problem. ${(() => { const r = lv.filter(([, L]) => L.heat).map(([, L]) => `${esc(L.name)} tests use the ${LEVEL_LABEL[L.heat].toLowerCase()} one`); return r.length ? r.join(' and ') + ', so every class gets the same problems.' : 'Choose which version each class level uses under Class levels.'; })()}</p>`}
    ${b ? `<div class="flex gap-2 flex-wrap">${b}</div>` : ''}</div>`;
}
Object.assign(ACT, {
  'hv-make':b => { const r = heatMake(b.dataset.id, +b.dataset.dir); if (!r) return; if (!r.q){ S.ui.selId = r.id; S.ui.qScrollSel = true; renderBank(); return; }
    S.ui.selId = r.q.id; S.ui.qScrollSel = true; S.ui.search = ''; afterBankChange(true); toast(heatDidText(r), r.none ? '' : 'success'); },
  'hv-ai':async b => { const q = S.bank.find(x => x.id === b.dataset.id); if (!q) return;
    const r0 = await aiReady(); if (!r0) return;
    const src = famOf(q).find(x => x !== q && !x.draft) || famOf(q).find(x => x !== q) || q, lvl = heatLv(q);
    const prompt = `You are helping a high school physics teacher make a ${lvl} version of one of their test questions. Heat levels: mild means more support (the equation or a hint is given, guided steps, friendlier numbers); medium is a standard problem; spicy means more rigor (more steps, reasoning about how quantities depend on each other, explaining or justifying, fewer cues).
Write a ${lvl} version of the question below. Keep the same physics situation, topic and standards, and keep the same question type ("type": "${q.type}"). Keep randomized numbers as {name} variables with sensible ranges. Return exactly one question as a JSON object, with "level": "${lvl}".
${AI_FORMAT}
The question (JSON):
${JSON.stringify(Object.assign(shareClean(src), {id:undefined, family:undefined, draft:undefined}))}`;
    let out; try { out = await aiBusy(`Writing a ${lvl} version`, (signal, onText) => aiAsk(prompt, {signal, onText})); } catch (e){ toast(e.message, 'error'); return; }
    if (!out) return;
    let n; try { const j = aiJSON(out); n = normalizeQuestion(Array.isArray(j) ? j[0] : j.question || j); } catch (e){ toast(e.message, 'error'); return; }
    if (!n || !String(n.stem || '').trim()){ toast('The AI didn’t return a question. Try again.', 'error'); return; }
    if (n.type !== q.type){ toast(`The AI changed the question type to ${(TYPE_LABEL[n.type] || n.type).toLowerCase()}, so nothing was changed. Try again.`, 'error'); return; }
    const keep = {id:q.id, family:q.family, level:lvl, draft:true, title:heatTitle(n.title || q.title, lvl), topic:q.topic, standards:n.standards || q.standards, chapters:q.chapters};
    const i = S.bank.indexOf(q); if (i < 0) return;
    S.bank[i] = normalizeQuestion(Object.assign(n, keep)); const flags = aiCheck(S.bank[i]);
    afterBankChange(true); toast(flags.length ? `Rewritten. Check it: ${flags[0]}` : 'Rewritten by AI. Check it, then mark it reviewed.', flags.length ? 'error' : 'success'); },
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
  [-1, 1].forEach(d => { const l = heatStep(q, d); if (l !== heatLv(q) && !famAt(q, l)) out.push(['pv-heat-make', `Make a ${d < 0 ? 'milder' : 'spicier'} version`, `A ${LEVEL_LABEL[l].toLowerCase()} copy of this problem, used ${LV ? `on ${LV.name} tests` : 'on this test'}`, ` data-dir="${d}"`, LEVEL_ICON[l]]); });
  return out;
}

/* ---------- Practice twin of a tests-only question ---------- */
async function twinDialog(id){
  const q = S.bank.find(x => x.id === id); if (!q) return;
  const ai = typeof aiCfg === 'function' && aiCfg().provider !== 'off';
  const r = await modal({title:'Make a practice twin', body:`<p class="mt-0">A twin is a practice copy of “${esc(q.title)}”. It tests the same skill, so students can practice it, while the original stays new for the test.</p>
    <fieldset class="grid gap-2 m-0 p-0" style="border:0"><legend class="fld-l mb-1">How to make it</legend>
      ${ai ? '<label class="tog items-start"><input type="radio" name="tw-how" value="ai" checked><span><b>Write a new setup with AI</b><span class="help" style="display:block">Same physics and question type, a different situation and numbers. You check it before students see it.</span></span></label>' : ''}
      <label class="tog items-start"><input type="radio" name="tw-how" value="copy"${ai ? '' : ' checked'}><span><b>Copy it, and I’ll change the setup</b><span class="help" style="display:block">Opens the copy so you can change the story, the objects or what’s asked.</span></span></label></fieldset>`,
    actions:[{label:'Cancel', value:null}, {label:'Make the twin', kind:'primary', run:root => ($('input[name="tw-how"]:checked', root) || {}).value || 'copy'}]});
  if (!r) return;
  const base = Object.assign(clone(q), {id:uid(), title:q.title + ' (practice)', twinOf:q.id}); delete base.use; delete base.family; delete base.stats; delete base.usedIn; delete base.favorite; delete base.heatLock;
  let n = normalizeQuestion(base);
  if (r === 'ai'){
    if (!await aiReady()) return;
    const prompt = `You are helping a high school physics teacher. This question is saved for tests only, so students will see it first on a test. Write a practice twin: a new question that practices the same physics skill at the same difficulty, with a different real-world situation, different objects and different numbers, so practicing it does not give away the test question. Keep the question type ("type": "${q.type}"), the same number of parts and the same kind of answer for each part. Keep randomized numbers as {name} variables with sensible ranges. Return exactly one question as a JSON object.
${AI_FORMAT}
The test question (JSON):
${JSON.stringify(Object.assign(shareClean(q), {id:undefined, family:undefined, draft:undefined, use:undefined}))}`;
    let out; try { out = await aiBusy('Writing a practice twin', (signal, onText) => aiAsk(prompt, {signal, onText})); } catch (e){ toast(e.message, 'error'); return; }
    if (!out) return;
    let w; try { const j = aiJSON(out); w = normalizeQuestion(Array.isArray(j) ? j[0] : j.question || j); } catch (e){ toast(e.message, 'error'); return; }
    if (!w || !String(w.stem || '').trim() || w.type !== q.type){ toast('The AI didn’t return a question of the same kind. Try again, or copy it instead.', 'error'); return; }
    n = normalizeQuestion(Object.assign(w, {id:n.id, title:(w.title || q.title) + ' (practice)', twinOf:q.id, topic:q.topic, standards:w.standards || q.standards, chapters:q.chapters, level:q.level, courseLevels:q.courseLevels, draft:true}));
    delete n.use;
  }
  S.bank.splice(S.bank.indexOf(q) + 1, 0, n); S.ui.selId = n.id; S.ui.qScrollSel = true; if (S.ui.fuse === 'test') S.ui.fuse = '';
  if (S.ui.ws !== 'bank') setWs('bank');
  afterBankChange(true); toast(r === 'ai' ? (aiCheck(n).length ? `Twin written. Check it: ${aiCheck(n)[0]}` : 'Twin written by AI. Check it before students see it.') : 'Practice twin made. Change its setup so it isn’t the test question.', 'success');
}

/* ---------- Compare class levels: Regular, Honors and AP side by side, and change what each level gets ---------- */
// Which parts each level sees, and whether a question is on a level at all, are saved with the question,
// so every test, study guide, homework and practice page made for that level follows them.
const LVC = {open:false, src:null, changed:false, prevFocus:null};
function lvcLevels(){ return COURSE_LEVELS.map(([k]) => Object.assign({key:k}, levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {name:k})); }
// rows: [{sid, title}], and for each level a map from sid to the question as that level prints it
function lvcBuild(){
  const src = LVC.src, Ls = lvcLevels(), cols = {};
  if (src.doc){
    const base = Object.assign(clone(effectiveCfg()), {versions:1, mods:[]}), seed = String(base.seedBase || base.seed || '').replace(/-(REG|HON|AP)$/, '');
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
    ids.forEach(id => { const q = S.bank.find(x => x.id === id); if (!q || !levelHas(q.courseLevels, L)) return; try { const it = instantiate(q, rngFor('lvc', id), cfg); it.num = ''; it.boxes = []; it.partBoxes = null; it.fillPage = false; m.set(id, it); } catch {} });
    cols[L.key] = m; });
  return {ids, cols, Ls};
}
function lvcCellHTML(sid, L, it){
  const q = S.bank.find(x => x.id === sid); if (!q) return '<div class="lvc-cell"></div>';
  if (!it) return `<div class="lvc-cell lvc-off" data-l="${esc(L.name)}"><p class="m-0">${levelHas(q.courseLevels, L) ? `Not on ${esc(L.name)} ${esc(LVC.src.noun)}` : `Left off ${esc(L.name)}`}</p>${levelHas(q.courseLevels, L) ? '' : `<button class="btn sm" data-lvc="q" data-id="${esc(sid)}" data-k="${L.key}">Put it on ${esc(L.name)}</button>`}</div>`;
  const hq = S.bank.find(x => x.id === it.id) || q, cfg = {g:S.config.g, courseLevel:L.key, levelSet:S.config.levelSet, boxes:[], vis:{}, layout:{}, preview:Object.assign({}, S.config.preview || {}, {scale:100, contrast:false})};
  const raw = hq.type === 'numerical' ? hq.parts || [] : [], lab = (p, j) => String((p && p.label) || String.fromCharCode(97 + j));
  const parts = raw.length > 1 ? `<span class="lvc-parts" role="group" aria-label="Parts ${esc(L.name)} sees"><span class="lvc-pl">Parts</span>${raw.map((p, j) => { const on = levelHas(p.levels, L); return `<button class="rl-pt${on ? ' on' : ''}" data-lvc="p" data-id="${esc(hq.id)}" data-j="${j}" data-k="${L.key}" aria-pressed="${on}" title="${esc(`(${lab(p, j)}) ${String(p.prompt || '').replace(/<[^>]+>/g, '')}`.slice(0, 160))}">${esc(lab(p, j))}</button>`; }).join('')}</span>` : '';
  let body = ''; try { body = questionHTML(Object.assign({}, it, {num:'', boxes:[], partBoxes:null, fillPage:false}), cfg, 'exam'); } catch (e){ body = `<p class="help">${esc(e.message)}</p>`; }
  return `<div class="lvc-cell" data-l="${esc(L.name)}"><div class="lvc-bar">${parts}<button class="linkbtn lvc-drop" data-lvc="q" data-id="${esc(sid)}" data-k="${L.key}" title="Leave this question off ${esc(L.name)} ${esc(LVC.src.noun)}">Leave off</button></div>
    ${hq.id !== sid ? `<p class="lvc-ver">${esc(L.name)} prints the ${esc(LEVEL_LABEL[heatOf(hq)] ? LEVEL_LABEL[heatOf(hq)].toLowerCase() : 'other')} version</p>` : ''}
    <div class="paper mini lvc-paper" style="${typeof rlPaperVars === 'function' ? rlPaperVars() : ''}">${body}</div></div>`;
}
function lvcHTML(){
  const {ids, cols, Ls} = lvcBuild();
  const hintL = Ls.filter(L => L.hints).map(L => L.name);
  const rows = ids.map((sid, i) => { const q = S.bank.find(x => x.id === sid); if (!q) return '';
    return `<div class="lvc-row"><div class="lvc-q"><span class="lvc-n">${i + 1}</span><div class="min-w-0"><b>${esc(q.title || 'Untitled')}</b><span class="help">${esc(q.topic || 'General')}${heatOf(q) ? ' · ' + LEVEL_LABEL[heatOf(q)] : ''}</span>
      ${hintL.length ? `<label class="lvc-hint"><span>Hint for ${esc(hintL.join(' and '))}</span><textarea class="inp" rows="2" data-lvc-hint="${esc(sid)}" placeholder="A nudge, like the equation to start from">${esc(q.hint || '')}</textarea></label>` : ''}</div></div>
      ${Ls.map(L => lvcCellHTML(sid, L, cols[L.key].get(sid))).join('')}</div>`; }).join('');
  return `<div class="lvc-head"><div><h2 id="lvc-t">Compare class levels</h2><p class="help m-0">${esc(LVC.src.title)}. Turn parts on or off for each level, leave a question off a level, or write a hint. Changes are saved with each question, so everything you make for that level (tests, study guides, practice pages and games) uses them. The numbers here are the same in every column so you can compare.</p></div><button class="btn" data-lvc="close">Done</button></div>
    <div class="lvc-grid" style="--n:${Ls.length}"><div class="lvc-row lvc-hrow"><div></div>${Ls.map(L => `<div class="lvc-h">${esc(L.name)}<span class="help">${[L.hints ? 'hints' : '', L.heat ? LEVEL_LABEL[L.heat].toLowerCase() + ' versions' : ''].filter(Boolean).join(', ') || 'standard'}</span></div>`).join('')}</div>
    ${rows || '<p class="help p-4">No questions to compare yet.</p>'}</div>`;
}
function lvcRender(){ const el = $('#lvc-root .lvc-box'); if (!el) return; const y = el.scrollTop; el.innerHTML = lvcHTML(); el.scrollTop = y; }
function lvcOpen(src){
  if (!src || (!src.doc && !(src.ids || []).length)){ toast('Add some questions first', 'error'); return; }
  LVC.src = Object.assign({noun:'tests', title:''}, src); LVC.changed = false; LVC.prevFocus = document.activeElement;
  let root = $('#lvc-root'); if (!root){ root = document.createElement('div'); root.id = 'lvc-root'; document.body.appendChild(root); }
  root.innerHTML = `<div class="lvc-back"><div class="lvc-box" role="dialog" aria-modal="true" aria-labelledby="lvc-t" tabindex="-1"></div></div>`;
  LVC.open = true; lvcRender(); const b = $('#lvc-root [data-lvc="close"]'); if (b) b.focus();
}
function lvcClose(){
  const root = $('#lvc-root'); if (root) root.innerHTML = ''; LVC.open = false;
  if (LVC.changed){ S.dirty = true; saveSoon(); if (S.ui.ws === 'bank') renderBank(); else if (S.ui.ws === 'gen'){ try { regen(); renderPreview(); } catch {} } }
  if (LVC.prevFocus && LVC.prevFocus.focus && document.contains(LVC.prevFocus)) LVC.prevFocus.focus();
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#lvc-root [data-lvc]'); if (!b) { if (e.target.classList && e.target.classList.contains('lvc-back')) lvcClose(); return; }
  e.preventDefault(); e.stopPropagation();
  const a = b.dataset.lvc; if (a === 'close') return lvcClose();
  const q = S.bank.find(x => x.id === b.dataset.id); if (!q) return;
  if (a === 'q'){ const v = toggleLvl(q.courseLevels, b.dataset.k); if (!v) return; q.courseLevels = v; }
  if (a === 'p'){ const p = (q.parts || [])[+b.dataset.j]; if (!p) return; const L = {key:b.dataset.k};
    if (levelHas(p.levels, L) && q.parts.filter(x => levelHas(x.levels, L)).length <= 1){ toast('Leave at least one part on for each level', 'error'); return; }
    const v = toggleLvl(p.levels, b.dataset.k); if (!v) return; p.levels = v; }
  LVC.changed = true; S.dirty = true; saveSoon(); lvcRender();
  const f = $(`#lvc-root [data-lvc="${a}"][data-id="${CSS.escape(b.dataset.id)}"][data-k="${b.dataset.k}"]${a === 'p' ? `[data-j="${b.dataset.j}"]` : ''}`) || $('#lvc-root [data-lvc="close"]'); if (f) f.focus();
}, true);
document.addEventListener('change', e => { const t = e.target; if (!t.dataset || t.dataset.lvcHint == null) return; const q = S.bank.find(x => x.id === t.dataset.lvcHint); if (!q) return; q.hint = t.value; if (!q.hint.trim()) delete q.hint; LVC.changed = true; S.dirty = true; saveSoon(); }, true);
// above any open dialog: Esc and Tab stay inside the comparison
window.addEventListener('keydown', e => {
  if (!LVC.open) return;
  if (e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); lvcClose(); return; }
  if (e.key === 'Tab'){ const box = $('#lvc-root .lvc-box'); if (!box) return; e.stopImmediatePropagation();
    const f = $$('button:not([disabled]),textarea,input,select', box); if (!f.length) return; const first = f[0], last = f[f.length - 1];
    if (!box.contains(document.activeElement)){ e.preventDefault(); first.focus(); } else if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); } }
}, true);
