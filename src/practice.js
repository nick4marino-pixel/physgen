/* ---------- Student practice page: self-checking, new versions, worked example, mastery ---------- */
/*STUDENT-START*/ // build.py copies each STUDENT-START..STUDENT-END piece of this file (in order) into the light student page, student.html
/*PRAC-HELPERS-START*/
// Verification code (work reports, older certificates and completion codes). The teacher's copy of EZA Physics recomputes it to check one.
function pgCertCode(id, key, name, day, extra){
  const t = `${id}|${key || ''}|${String(name).toLowerCase().replace(/[^a-z0-9]/g, '')}|${day}` + (extra ? '|' + extra : '');
  let h1 = 2166136261, h2 = 5381; for (let i = 0; i < t.length; i++){ const c = t.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = (Math.imul(h2, 33) ^ c) | 0; }
  const s = ((h1 >>> 0).toString(36) + (h2 >>> 0).toString(36)).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/[O0]/g, '8').replace(/[I1L]/g, '7').padEnd(8, 'X');
  return s.slice(0, 4) + '-' + s.slice(4, 8);
}
/* ---------- Work reports: what a student did on an assignment, printed and turned in (nothing is sent anywhere) ----------
   The report ID (4 characters) is made once per student's progress and travels with it, so two reports with the same ID come
   from one student's work moved to another device. The code is ID-AAAA-BBBB: AAAA checks the set, name, day and ID; BBBB also
   checks the extra marks (skips and copied numbers, or the hub's period and late mark). The teacher's copy recomputes both. */
function pgWid(){
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = new Uint32Array(4);
  try { crypto.getRandomValues(r); } catch { for (let i = 0; i < 4; i++) r[i] = Math.floor(Math.random() * 4294967296); }
  return [...r].map(x => abc[x % abc.length]).join('');
}
function pgRptCode(id, key, name, day, wid, extra){
  const h = x => pgCertCode(id, key, name, day, x).replace('-', '').slice(0, 4);
  return wid + '-' + h('w' + wid) + '-' + h('w' + wid + '|' + (extra || ''));
}
// one finished problem, as the report shows its result
function pgRptResult(w){
  const n = +w.n || 0, how = w.v === 'f' ? 'Right on the first try' : w.v === 'r' ? `Right after ${n} ${n === 1 ? 'try' : 'tries'}` : w.v === 's' ? (n ? `Answer shown after ${n} ${n === 1 ? 'try' : 'tries'}` : 'Answer shown') : 'Skipped';
  const help = [w.h ? `help step ${w.h}` : '', w.x ? 'worked example' : ''].filter(Boolean);
  return how + (help.length && w.v !== 'k' ? ` (used ${help.join(' and ')})` : '');
}
// The report as HTML, for the screen and for printing (black and white, letter paper). o: {title, course, name, finished, due, stats:[...], code, rows:[work entries], note}
const PG_RPT_CSS = `.wr{font:14px/1.45 Helvetica,Arial,sans-serif;color:#111;background:#fff;text-align:left}.wr h1{font-size:21px;margin:0 0 2px}.wr .wr-k{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#555;margin:0}
.wr .wr-top{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;border-bottom:2px solid #111;padding-bottom:10px;margin-bottom:10px;flex-wrap:wrap}.wr .wr-who{font-size:18px;font-weight:700;margin:6px 0 0}
.wr .wr-code{border:2px solid #111;border-radius:8px;padding:6px 12px;text-align:center;min-width:170px}.wr .wr-code b{display:block;font:700 20px Menlo,Consolas,monospace;letter-spacing:.04em}
.wr .wr-stats{margin:0 0 10px;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:4px 18px}.wr table{width:100%;border-collapse:collapse;font-size:13px}.wr th,.wr td{border:1px solid #999;padding:5px 7px;vertical-align:top;text-align:left}
.wr thead th{background:#eee;font-size:12px}.wr tr{break-inside:avoid}.wr .wr-p{color:#222}.wr .wr-t{font-weight:700;display:block}.wr .wr-ans{word-break:break-word}.wr .wr-note{font-size:11.5px;color:#444;margin:10px 0 0}
.wr .wr-none{color:#666;font-style:italic}`;
function pgRptBody(o){
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
  const rows = (o.rows || []).map((w, i) => `<tr><td>${i + 1}</td><td class="wr-p"><span class="wr-t">${e(w.t || 'Problem')}${w.tp ? ` <span style="font-weight:400;color:#555">· ${e(w.tp)}</span>` : ''}</span>${e(w.p || '')}</td><td class="wr-ans">${w.a ? e(w.a) : '<span class="wr-none">none</span>'}</td><td>${e(pgRptResult(w))}</td></tr>`).join('');
  return `<div class="wr"><div class="wr-top"><div><p class="wr-k">Work report${o.course ? ' · ' + e(o.course) : ''}</p><h1>${e(o.title || 'Practice')}</h1><p class="wr-who">${e(o.name || '')}</p><p style="margin:2px 0 0">${e(o.finished || '')}${o.due ? ' · ' + e(o.due) : ''}</p></div>
    <div class="wr-code"><span class="wr-k">Report code</span><b>${e(o.code || '')}</b></div></div>
    <ul class="wr-stats">${(o.stats || []).map(s => `<li>${e(s)}</li>`).join('')}</ul>
    ${rows ? `<table><thead><tr><th scope="col" style="width:28px">#</th><th scope="col">Problem, with this student’s numbers</th><th scope="col" style="width:22%">Answer entered</th><th scope="col" style="width:20%">Result</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="wr-none">No problems are listed on this report.</p>'}
    <p class="wr-note">${e(o.note || 'Every student gets different numbers. The teacher checks the name and report code in EZA Physics. Nothing from this page was sent anywhere: it was made on the student’s device.')}</p></div>`;
}
// Print the report from a hidden frame (no pop-up to allow). Chrome's print dialog also saves it as a PDF.
function pgRptPrint(o){
  const f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  const d = f.contentDocument; d.open(); d.write(`<!doctype html><html><head><meta charset="utf-8"><title>${String(o.file || 'Work report').replace(/[<>&]/g, '')}</title><style>@page{size:letter;margin:0.5in}body{margin:0}${PG_RPT_CSS}</style></head><body>${pgRptBody(o)}</body></html>`); d.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch {} setTimeout(() => f.remove(), 60000); }, 150);
}
// The numbers (and words) in one version of a problem, as plain text. A mistake report carries them, so the teacher sees what the student saw.
function pgFlagNums(it){ return ((it && it.vars) || []).map(v => `${v.name} = ${v.word !== undefined ? v.word : fmtNum(v.value, v.d, true) + (v.unit ? (v.unit === '°' ? '' : ' ') + v.unit : '')}`).join(', '); }
/* ---------- Help ladder: the big ideas a calculation can rest on ----------
   Each idea has its units and a pattern that finds it in a part's worked solution (its idea line and step formulas).
   The first idea (in list order) that matches is the main one; others that match also count as right; ideas that match
   nothing are the wrong choices. Order matters: the more specific idea comes first. */
const LD_IDEAS = [
  ['bal', 'forces', 'Balanced forces: nothing speeds up or slows down, so the forces cancel', /balanc|constant (speed|velocity)|(stays|remains|is) at rest|equilibri|(doesn[’']t|does not|nothing|not) accelerat|zero net force/i],
  ['n2', 'forces', 'Newton’s second law: F<sub>net</sub> = m·a', /accelerat|m\*a\b|F_?net|second law|one system|one object/i],
  ['fric', 'forces', 'Friction: f = μ·F<sub>N</sub>', /\bmu(_?[ks])?\b|μ|friction/i],
  ['comp', 'forces', 'Split a slanted force into parts with sin and cos', /sind|cosd|ramp|incline|(up|down|along) the (slope|hill)/i],
  ['hooke', 'forces energy', 'Hooke’s law: F<sub>s</sub> = k·x', /hooke|k\*x(?![\^\w])/i],
  ['wt', 'forces', 'Weight: F<sub>g</sub> = m·g', /weight|m\*g\b/i],
  ['n3', 'forces', 'Newton’s third law: the two pushes are equal and opposite', /third law|equal and opposite/i],
  ['cons', 'energy', 'Conservation of energy: energy changes form, and the total stays the same', /becomes|conserv|turns into|change[sd]? into/i],
  ['wet', 'energy', 'Work–energy theorem: net work = change in kinetic energy', /work[–-]energy|change in kinetic|takes away all of the kinetic|ΔKE/i],
  ['eff', 'energy', 'Efficiency = useful energy out ÷ energy in', /efficien/i],
  ['pow', 'energy', 'Power: P = W ÷ t', /power|\bW\/t\b|per second/i],
  ['spe', 'energy', 'Spring energy: PE<sub>s</sub> = ½·k·x²', /elastic|1\/2\*k\*x\^2/i],
  ['work', 'energy', 'Work: W = F·d·cos θ', /\bwork\b|F\*d\b/i],
  ['ke', 'energy', 'Kinetic energy: KE = ½·m·v²', /kinetic energy|1\/2\*m\*v\^2/i],
  ['pe', 'energy', 'Gravitational potential energy: PE = m·g·h', /potential energy|m\*g\*h/i],
  ['kv2', 'kin', 'No time given: v² = v₀² + 2·a·d', /2\*a\*d|v_?f?\^2\s*=|v\^2\s*-/i],
  ['kd', 'kin', 'Distance with steady acceleration: d = v₀·t + ½·a·t²', /1\/2\*a\*t\^2|v_?0\*t/i],
  ['kv', 'kin', 'Steady acceleration: v = v₀ + a·t', /v_?0\s*\+\s*a\*t|a\*t\b/i],
  ['kavg', 'kin', 'Average velocity: v = d ÷ t', /\bd\/t\b|average (speed|velocity)/i],
  ['pcons', 'mom', 'Conservation of momentum: total before = total after', /conserv\w* (of )?momentum|total momentum|before.*after/i],
  ['imp', 'mom', 'Impulse: F·Δt = change in momentum', /impulse|F\*t\b|F\*dt/i],
  ['p', 'mom', 'Momentum: p = m·v', /momentum|m\*v\b/i]];
// Ideas that also hold whenever the main one does (or lead to the same answer) are never offered as wrong choices
const LD_ALSO = {bal:['n2'], cons:['wet', 'work', 'ke', 'pe'], wet:['cons', 'work', 'ke'], work:['wet', 'pe', 'cons'], pe:['work', 'cons'], ke:['wet', 'work', 'cons'], pow:['work'], eff:['work', 'pow'], spe:['cons', 'hooke'], hooke:['spe'], kv2:['kd', 'kv', 'kavg'], kd:['kv2', 'kv', 'kavg'], kv:['kv2', 'kd', 'kavg'], kavg:['kv2', 'kd', 'kv'], pcons:['p', 'imp'], imp:['p', 'n2'], p:['pcons', 'imp']};
const LD_NEAR = {forces:['energy', 'kin'], energy:['forces', 'kin'], kin:['forces', 'energy'], mom:['energy', 'forces']};
const LD_UNIT_OF = t => /moment|impulse|collision/i.test(t) ? 'mom' : /energy|work|power/i.test(t) ? 'energy' : /force|newton|friction|dynamic|tension|incline/i.test(t) ? 'forces' : /kinem|motion|veloc|accel|projectile|free fall/i.test(t) ? 'kin' : '';
// Which ideas a piece of worked solution uses: {unit, main, hit:Set of keys}
function ldIdeasIn(txt, topic){
  const hit = new Set(LD_IDEAS.filter(x => x[3].test(txt)).map(x => x[0])); if (!hit.size) return null;
  // Only the four mechanics units have an idea list; outside them (or with no idea of the unit found) there is no main idea
  const unit = LD_UNIT_OF(topic || ''); if (!unit) return null;
  const main = LD_IDEAS.find(x => hit.has(x[0]) && x[1].split(' ').includes(unit)); return main ? {unit, main:main[0], hit} : null;
}
// The choices for "What is the big idea?" (the idea texts are fixed HTML): the main idea and 2 that the problem doesn't use (from the same unit first)
function ldIdeaChoices(txt, topic, rng){
  const f = ldIdeasIn(txt, topic); if (!f) return null;
  const also = LD_ALSO[f.main] || [], pool = u => LD_IDEAS.filter(x => x[1].split(' ').includes(u) && !f.hit.has(x[0]) && !also.includes(x[0]));
  let wrong = pool(f.unit); (LD_NEAR[f.unit] || []).forEach(u => { if (wrong.length < 2) wrong = wrong.concat(pool(u).filter(x => !wrong.includes(x))); });
  if (wrong.length < 2) return null;
  for (let k = wrong.length - 1; k > 0; k--){ const j = Math.floor(rng() * (k + 1)); [wrong[k], wrong[j]] = [wrong[j], wrong[k]]; }
  const main = LD_IDEAS.find(x => x[0] === f.main), opts = [{h:main[2], ok:true, key:main[0]}].concat(wrong.slice(0, 2).map(x => ({h:x[2], ok:false, key:x[0]})));
  for (let k = opts.length - 1; k > 0; k--){ const j = Math.floor(rng() * (k + 1)); [opts[k], opts[j]] = [opts[j], opts[k]]; }
  return {opts, main:main[2]};
}
// A quantity's everyday name, from its unit (and its symbol when the unit is shared)
const LD_UNIT_NAME = {kJ:'energy', MJ:'energy', cal:'energy', kcal:'energy', hp:'power', MW:'power', 'm²':'area', 'cm²':'area', 'm³':'volume', 'cm³':'volume', L:'volume', 'g/cm³':'density', 'kg/m³':'density', 'km/h':'speed', mph:'speed', 'cm/s':'speed', 'km/s':'speed', min:'time', h:'time', mm:'distance', mi:'distance', 'N·m':'torque', Pa:'pressure', kPa:'pressure', K:'temperature', '°C':'temperature', mA:'current', kN:'force', mg:'mass', 'm/s':'speed', 'm/s²':'acceleration', 'm/s^2':'acceleration', N:'force', J:'energy', W:'power', kW:'power', kg:'mass', g:'mass', s:'time', m:'distance', cm:'distance', km:'distance', '°':'angle', 'N/m':'spring constant', 'kg·m/s':'momentum', 'kg m/s':'momentum', 'N·s':'impulse', '%':'percent', Hz:'frequency', 'Ω':'resistance', A:'current', V:'voltage', C:'charge'};
const ldName = (unit, name) => { const n = symOrig(name || ''); if (unit === 'm') return /^h/.test(n) ? 'height' : /^(x|s)\b|^x/.test(n) ? 'stretch or position' : /^(r|R|L)/.test(n) ? 'length' : 'distance'; if (!unit) return /^mu/.test(n) ? 'coefficient of friction' : /^eff/.test(n) ? 'efficiency' : 'number'; return LD_UNIT_NAME[unit] || 'quantity'; };
// The unit of a sub-expression, found by scaling: each SI base (kg, m, s) is doubled in turn in every quantity the expression uses,
// and the result's power of 2 is that base's exponent. null when a quantity's unit isn't a plain SI one or the result has no simple name.
const LD_DIM = {'':[0,0,0], '°':[0,0,0], kg:[1,0,0], m:[0,1,0], s:[0,0,1], N:[1,1,-2], J:[1,2,-2], W:[1,2,-3], 'm/s':[0,1,-1], 'm/s²':[0,1,-2], 'm/s^2':[0,1,-2], 'N/m':[1,0,-2], 'kg·m/s':[1,1,-1], 'kg m/s':[1,1,-1], 'N·s':[1,1,-1], 'm²':[0,2,0], 'm^2':[0,2,0], 'm³':[0,3,0], 'm^3':[0,3,0], 'kg/m³':[1,-3,0], 'kg/m^3':[1,-3,0], Pa:[1,-1,-2], Hz:[0,0,-1]};
const LD_DIM_NAME = [['', [0,0,0]], ['kg', [1,0,0]], ['m', [0,1,0]], ['s', [0,0,1]], ['m/s', [0,1,-1]], ['m/s²', [0,1,-2]], ['m²/s²', [0,2,-2]], ['m²', [0,2,0]], ['s²', [0,0,2]], ['N', [1,1,-2]], ['J', [1,2,-2]], ['W', [1,2,-3]], ['kg·m/s', [1,1,-1]], ['N/m', [1,0,-2]], ['m³', [0,3,0]]];
function ldUnitOf(sub, it){
  // 9.8 and 9.81 typed into a formula are g
  sub = String(sub).replace(/(?<![\w.])9\.81(?![\w.])/g, '__gA').replace(/(?<![\w.])9\.8(?![\w.])/g, '__gB');
  const FN = /^(sqrt|abs|ln|log10|log|exp|a?(sin|cos|tan)d?|pi)$/, ids = [...new Set(String(sub).match(/[A-Za-z_]\w*/g) || [])].filter(x => !FN.test(x));
  const dimOf = n => { if (/^__g[vAB]?$/.test(n)) return LD_DIM['m/s²']; const v = (it.vars || []).find(x => x.name === n); if (v){ const u = String(v.unit || '').trim(); if (v.word !== undefined || (!u && !/^(mu|eff|eta|e)(_?[ks])?$/i.test(n))) return null; return LD_DIM[u] || null; } // a number with no unit may still be a count of squares or steps, so only μ and efficiency count as having none
    const a = /^ans_(\w+)$/.exec(n); if (a){ const p = (it.allParts || it.parts || []).find(x => (x.label0 || x.label) === a[1]); return p ? LD_DIM[String(p.units || '').trim()] || null : null; } return null; };
  // a number typed into the formula (9.81, 1000, 3.6) may carry a unit or a conversion, so only small whole numbers and ½ are trusted
  if ((String(sub).match(/\d*\.?\d+(e[-+]?\d+)?/gi) || []).some(t => !(/^\d+$/.test(t) && +t <= 10) && t !== '0.5' && t !== '.5')) return null;
  if (!ids.some(n => !/^__g/.test(n)) || /\ba(sin|cos|tan)d?\b/.test(sub)) return null; // a plain number (π², √2) isn't worth checking; inverse trig gives an angle
  const dims = {}; for (const n of ids){ const d = dimOf(n); if (!d) return null; dims[n] = d; }
  const sc = instScope(it); sc.__gv = it.g; sc.__gA = 9.81; sc.__gB = 9.8; let v0; try { v0 = Expr.evaluate(sub, sc); } catch { return null; } if (!isFinite(v0) || Math.abs(v0) < 1e-12) return null;
  const ex = [0, 1, 2].map(b => { const s2 = instScope(it); ids.forEach(n => { s2[n] = sc[n] * Math.pow(2, dims[n][b]); }); let v; try { v = Expr.evaluate(sub, s2); } catch { return NaN; } return Math.log2(Math.abs(v / v0)); });
  if (ex.some(e => !isFinite(e) || Math.abs(e - Math.round(e)) > 1e-6)) return null;
  const hit = LD_DIM_NAME.find(x => x[1].every((e, k) => e === Math.round(ex[k]))); return hit ? hit[0] : null;
}
// A sub-expression to check as a "middle number" when the worked solution has only one step: the inside of a square root,
// a factor that is itself a calculation (v², cos θ, h − h2), or the first two factors (m·g)
function ldMidExpr(src){
  let s = String(src || '').trim(); const bal = t => { let d = 0; for (const c of t){ if (c === '(') d++; else if (c === ')'){ d--; if (d < 0) return false; } } return d === 0; };
  const sq = /^sqrt\((.*)\)$/.exec(s); if (sq && bal(sq[1])) return sq[1].trim();
  const fs = [], ops = []; let d = 0, st = 0;
  for (let k = 0; k < s.length; k++){ const c = s[k]; if (c === '(') d++; else if (c === ')') d--; else if (!d && (c === '*' || c === '/')){ fs.push(s.slice(st, k).trim()); ops.push(c); st = k + 1; } else if (!d && (c === '+' || c === '-') && k > 0) return ''; }
  fs.push(s.slice(st).trim()); if (fs.length < 2) return '';
  const bare = t => /^([A-Za-z_]\w*|\d*\.?\d+)$/.test(t);
  const inner = fs.find((t, k) => !bare(t) && !(k > 0 && ops[k - 1] === '/' && /^\d/.test(t)) && t !== s); if (inner) return inner.replace(/^\((.*)\)$/, '$1');
  if (fs.length >= 3 && ops[0] === '*' && bare(fs[0]) && bare(fs[1]) && !/^\d/.test(fs[0])) return fs[0] + ops[0] + fs[1];
  return '';
}
// practiceRun only uses the core engine (instantiate, questionHTML, scoreItem…), so the same code runs
// inside PhysGen (opened from a #practice= link) and in a standalone downloaded file.
// hooks (only from the study hub, never from a link): back() and backLabel for a "Back" button, sure (a "Sure / Not sure" tap before
// the first Check), start (open the first problem right away), name and per (the hub asked them already), and attempt({id, v, sure})
// when a problem ends (v: f right on the first try, r right later, s answer shown, k skipped; tries; btn: the student pressed "Show the answer").
// Kinds of mistake a student can name after a miss, with one short tip each
const MK_TYPES = [['start', 'Didn’t know where to start'], ['idea', 'Wrong idea or equation'], ['math', 'Math or algebra slip'], ['units', 'Units or sig figs'], ['misread', 'Misread the question'], ['careless', 'Careless']];
const MK_TIP = {start:'Write what you know and what you want, with units. Then pick the idea that links them.', idea:'Name the big idea first (forces, energy, motion), then pick the equation that goes with it.', math:'Solve with symbols first, then put the numbers in. Check each step.', units:'Put a unit on every number, change to m, kg and s first, and round only at the end.', misread:'Before you start, underline what the question asks for and the numbers you need.', careless:'Before you press Check, ask: is the size and sign of my answer sensible?'};
const MK_SHORT = {start:'not knowing where to start', idea:'a wrong idea or equation', math:'math or algebra slips', units:'units or sig figs', misread:'misreading the question', careless:'careless slips'};
// A slip note on a wrong number -> the kind of mistake it most likely was
function mkSlipKind(t){ t = String(t || '').toLowerCase().replace(/<[^>]+>/g, ''); if (!t || /type a number/.test(t)) return '';
  if (/different numbers/.test(t)) return 'misread';
  if (/unit|power of ten|conver|sig fig/.test(t)) return 'units';
  if (/radians|factor of 2|upside down|square|sign\b|the sign/.test(t)) return 'math';
  return 'idea'; }
// The numbers in one version of a problem, as a short key (so a review can give numbers the student hasn't had)
const numKey = it => { const s = pgFlagNums(it); return s ? (seedHash(s) >>> 0).toString(36) : ''; };
/* ---------- Teaching walkthrough: a worked solution as numbered steps, with the answer last ----------
   Built only from the question's own data (its sol lines, variables, explanation and choice notes) and the fixed
   templates below. Used by practice pages, the study hub (Review today, practice tests), the help ladder's worked
   example and the board, and for teachers the bank sample, the generator's step-by-step solutions view and the game reveals.
   Teacher keys and rubrics keep their compact form (solPartHTML / texChain in core.js). */
const ST_H = {find:'What are we finding?', know:'What do we know?', idea:'Pick the big idea', eq:'Write the equation in symbols', solve:'Solve for the unknown in symbols', plug:'Plug in the numbers, with units', calc:'Calculate', check:'Check', ans:'Answer', think:'Think it through', how:'How to tackle it', right:'Why the right answer is right', wrong:'Why the others don’t work'};
const ST_STRAT = {'multiple-choice':'Rule out the choices that break the big idea or have the wrong units. Then check the one that’s left.', 'multi-select':'Test each choice on its own: is it true? More than one can be right.', 'true-false':'Look for the word that could make it false, like always, never or only. Test the statement with an example.', ranking:'Find what sets the order (an equation helps). Then compare the items one pair at a time.', matching:'Match the ones you’re sure of first. Then the ones left are easier.', 'fill-blank':'Read the whole sentence first. Use the words from your notes, and check the spelling.', 'label-diagram':'Start with the parts you know for sure. Then use what each part does to place the rest.', 'short-answer':'Name the idea, then give the reason: “… because …”.'};
const stP = h => `<p class="st-p">${h}</p>`;
const stEq = (...cs) => `<div class="sol-eq">${cs.map((c, k) => `<span class="sol-c">${k ? texWrap(TX_REL('=')) : ''}${c}</span>`).join('')}</div>`;
const stIds = src => String(src || '').match(/[A-Za-z_][A-Za-z0-9_]*/g) || [];
const stUnitHTML = u => u === '°' ? 'degrees' : texWrap(`<span class="tx-u">${texUnit(u)}</span>`);
// What the unknown is called: its unit's quantity, made more exact by its symbol where the unit is shared (J: work or energy),
// by the words of the question (velocity, displacement, g's, a spring's stretch) and by its sign (a negative answer is a velocity or a displacement)
const stName = (unit, sym, cx = {}) => { const s0 = symOrig(sym || '').replace(/["'“”]/g, ''), s = /^d\w/.test(s0) && /^Δ/.test(solPlain(symHTML(s0))) ? 'Δ' + s0.slice(1) : s0, t = String(cx.text || '').toLowerCase(), w = cx.own != null ? String(cx.own).toLowerCase() : t, neg = cx.val < 0;
  if (/^(Δ|Delta_?)/.test(s)){ const b = s.replace(/^(Δ|Delta_?)/, ''); if (/^(m|cm|km|mm)$/.test(unit)) return /^[Ll]/.test(b) ? 'change in length' : /^h/.test(b) ? 'change in height' : 'displacement'; if (/^(s|min|h)$/.test(unit)) return 'time interval'; const n = stName(unit, b, {text:t, own:w}); return 'change in ' + (n === 'speed' ? 'velocity' : n === 'quantity' ? 'the value' : n); }
  if (unit === 'g' && (/g[’']s\b|g-force|\bhow many g\b/.test(t) || /^n(_|$)/.test(s))) return 'number of g’s';
  if (unit === 'J'){ if (/^W/.test(s)) return 'work'; if (/^(KE|K)(_|$)/.test(s)) return 'kinetic energy'; if (/^(PE|U)(_|$)/.test(s)) return 'potential energy'; }
  if (unit === 'N' && /^(F_?f|f)/.test(s)) return 'friction force'; if (unit === 'N' && /^(F_?N|N)$/.test(s)) return 'normal force';
  if (unit === 'kg·m/s' || unit === 'kg m/s') return 'momentum';
  if (/^(m\/s|km\/h|mph|cm\/s|km\/s)$/.test(unit) && (neg || /\bvelocit/.test(w))) return 'velocity';
  if (/^(m|cm|km|mm)$/.test(unit)){
    if (/^(d_?i|s_?i)$/i.test(s)) return 'image distance'; if (/^(d_?o|s_?o)$/i.test(s)) return 'object distance';
    const c = /^[A-Za-z]_?([xy])$/.exec(s) || /^[A-Za-z]+_([xy])$/.exec(s); if (c && !/^d[xy]$/.test(s)) return `${c[1]}-component`;
    if (/^x/.test(s) || s === 's'){ if (/spring|stretch|compress/.test(t)) return 'stretch'; return neg || /displacement/.test(w) ? 'displacement' : /position|where/.test(w) ? 'position' : 'horizontal distance'; }
    if (/^y/.test(s)) return neg || /displacement/.test(w) ? 'displacement' : 'vertical distance';
    if (neg || /\bdisplacement\b/.test(w)) return 'displacement'; }
  return ldName(unit, s); };
const stNorm = u => String(u || '').replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/\*/g, '·').replace(/\s+/g, '');
// The words of one part: its own question and the stem
const stOwn = (it, i) => String((it.parts[i] && it.parts[i].raw && it.parts[i].raw.prompt) || '').replace(/<[^>]+>/g, ' '), stText = (it, i) => (stOwn(it, i) + ' ' + String((it.q && it.q.stem) || '')).replace(/<[^>]+>/g, ' ');
// Facts a problem gives in words ("from rest", "comes to a stop", g...), only for motion problems, from fixed phrases.
// Each fact is written as what the words mean, and only goes with the part it is about: words in the part's own question always;
// words in the stem go with the first part (a start) or the last part (an end), or with every part when there is only one.
function stHidden(it, i, ids, unitsUsed, unk){
  const out = [], low = h => String(h || '').toLowerCase().replace(/<[^>]+>/g, ' '), own = low(it.parts[i] && it.parts[i].raw && it.parts[i].raw.prompt), stem = low(it.q && it.q.stem);
  const n = it.parts.length, one = n === 1, u = String(unk || '').replace(/["'“”]/g, '');
  const motion = [...unitsUsed].some(x => /^(m\/s|m\/s²|m\/s\^2|km\/h|mph|cm\/s)$/.test(String(x || '').trim())) || ids.has('g') || /kinematic|projectile|free fall/i.test(String((it.q && it.q.topic) || ''));
  const zero = x => texWrap(texQty('0', x)), q = m => `“${esc(m.charAt(0).toUpperCase() + m.slice(1))}”`;
  const find = (re, stemToo) => { const m = re.exec(own) || (stemToo ? re.exec(stem) : null); return m ? m[0] : ''; };
  if (ids.has('g') && !(it.vars || []).some(v => v.name === 'g')) out.push(`${texWrap(`<i>g</i>${TX_REL('=')}${texQty(gStr(it.g != null ? it.g : (() => { try { return Expr.evaluate('g', instScope(it)); } catch { return 9.8; } })()), 'm/s²')}`)}: free-fall acceleration near Earth. It points down.`);
  if (!motion) return out;
  const vel = [...unitsUsed].some(x => /^(m\/s|km\/h|mph|cm\/s|J|kJ|kg·m\/s|kg m\/s)$/.test(String(x || '').trim())) || [...ids].some(x => /^(v|KE|p)/.test(x));   // a start or an end only matters to a part about velocities (or energy, momentum)
  let m = find(/\b(starts? (from|at) rest|from rest)\b/, vel && (one || i === 0)); if (m && !/^v_?(0|i)/.test(u)) out.push(`${q(m)} means the starting velocity is ${zero('m/s')}.`);
  m = find(/\b(comes? to (a )?(stop|rest)|until it stops|to a (stop|halt)|brought to rest)\b/, vel && (one || i === n - 1)); if (m && !/^v_?f/.test(u)) out.push(`${q(m)} means the final velocity is ${zero('m/s')}.`);
  m = find(/\b(highest point|maximum height|top of (its|the) (path|flight|arc))\b/, one); if (m) out.push(`At the ${esc(m.replace(/^top of (its|the)/, 'top of the'))}, the vertical velocity is ${zero('m/s')}.`);
  m = find(/\bconstant velocity\b/, one); if (m && !/^a/.test(u)) out.push(`“Constant velocity” means the acceleration is ${zero('m/s²')}, so the net force is ${zero('N')}.`);
  return out;
}
// The check lines for a calculated answer: units, size and sign, rounding
function stCheck(it, p, val, unit, src, extra, o){
  const nm0 = stName(unit, o.sym, {val, text:o.text, own:o.own}), name = nm0 === 'number of g’s' ? 'quantity' : nm0.replace(/^change in (the )?/, '').replace(/^[xy]-component$|^(horizontal|vertical|image|object) distance$/, 'distance').replace(/^time interval$/, 'time').replace(/^value$/, 'quantity');
  const L = [], sy = String(o.sym || '').replace(/["'“”]/g, '');
  if (!o.noUnits){
    if (!unit) L.push('Units: this answer has no unit.');
    else { let du = null; try { du = ldUnitOf(src, it); } catch {}
      L.push(du != null && stNorm(du) === stNorm(unit) ? `Units: the units work out to ${stUnitHTML(unit)}${name !== 'quantity' ? `, a unit of ${esc(name)}` : ''}. ✓` : `Units: the answer is in ${stUnitHTML(unit)}${name !== 'quantity' ? `, a unit of ${esc(name)}` : ''}.`); }
  }
  // what a sign means depends on the quantity: a lens or mirror's numbers have their own sign rules
  const optic = /mirror|lens|image/i.test(String(o.text || '')) || /Light|Optic|Mirror|Lens|Refract/i.test(String((it.q && it.q.topic) || ''));
  if (val === 0 || Math.abs(val) < 1e-12) L.push('Size: the answer is 0. Does that fit the problem (no change, or nothing in that direction)?');
  else if (val < 0){
    if (optic && /^M/.test(sy)) L.push('Sign: a negative magnification means the image is upside down (inverted). Does that fit?');
    else if (optic && /^(d_?i|s_?i)$/i.test(sy)) L.push('Sign: a negative image distance means a virtual image (behind a mirror, or on the same side as the object for a lens). Does that fit?');
    else if (optic && /^f/.test(sy)) L.push('Sign: a negative focal length means a diverging lens or a convex mirror. Does that fit?');
    else L.push('Sign: negative. With + up (or + forward), the minus means the − direction or a decrease. Does that match the problem?');
  } else L.push('Size and sign: is a positive answer this size sensible for the situation?');
  if (p.roundMode === 'sig') L.push(`Round only at the end, to ${p.d == null ? 3 : p.d} significant figure${(p.d == null ? 3 : +p.d) === 1 ? '' : 's'}.`);
  else if (p.d != null && +p.d >= 0) L.push(+p.d === 0 ? 'Round only at the end, to a whole number.' : `Round only at the end, to ${+p.d} decimal place${+p.d === 1 ? '' : 's'}.`);
  (extra || []).forEach(h => L.push(h));
  return `<ul class="st-chk">${L.map(x => `<li>${x}</li>`).join('')}</ul>`;
}
const stAnsCalc = (p, o) => texWrap(`<b>${texQty(p.display, o.noUnits ? '' : p.units)}</b>`);
// The result of a calculation before rounding: the key's own number when it is exact, else one more digit than the key
function stCalcVal(p, val, unit, o){ const sv = solVal(p.plain), exact = Math.abs(sv - val) <= 1e-9 * Math.abs(val);
  return texWrap(texQty(exact ? p.display : fmtSig(val, Math.max(4, solSigs(p.plain) + 1)), o.noUnits ? '' : unit)); }
// One calculation part that has worked steps (raw.sol)
function stCalcSteps(it, i, S, P, o){
  const p = it.parts[i], steps = [], fin = P.rows.filter(r => r.k === 'step').pop(), finSym = S.alias[fin.sym] || fin.sym, finH = texWrap(symHTML(finSym));
  const lhsOf = r => texWrap(symHTML(S.alias[r.sym] || r.sym)), symOf = r => exprHTML(r.src, null, {html:S.symH, alias:S.alias}), numOf = r => exprHTML(r.src, S.sc, {units:S.units, dec:S.dec, html:S.numH});
  const isConst = r => /^\s*__q\d+\s*$/.test(r.src);
  // a row that only gives a given its sign (f = −f, a convex mirror's focal length) is a given: the problem states it with its sign
  const signOf = r => { const m = r.conv && /^\s*-\s*\(?\s*([A-Za-z_]\w*)\s*\)?\s*$/.exec(r.src); return m && stNorm(S.units[m[1]]) === stNorm(r.unit) ? m[1] : ''; }, signed = new Set();
  const isKnown = r => { const v = signOf(r); if (v) signed.add(v); return r.given || isConst(r) || !!v; };
  // walk the rows: sentences and laws belong to the step after them
  const mids = [], knownRows = []; let txt = [], law = [], finTxt = [], finLaw = [], tail = [], after = false;
  (P.pre || []).forEach(G => G.rows.forEach((r, k) => { if (isKnown(r)) knownRows.push({r, pre:1}); else mids.push({r, pre:1, txt:k === 0 && G.idea ? [G.idea] : [], law:[]}); }));
  P.rows.forEach(r => {
    if (after){ if (r.k === 'text') tail.push(r.src); return; }
    if (r.k === 'text'){ txt.push(r.src); return; }
    if (r.k === 'law'){ law.push(r.src); return; }
    if (r === fin){ finTxt = txt; finLaw = law; txt = []; law = []; after = true; return; }
    if (r !== fin && isKnown(r)){ knownRows.push({r}); return; }
    mids.push({r, txt, law}); txt = []; law = [];
  });
  // 1. the unknown
  const txt0 = stText(it, i), own0 = stOwn(it, i), name = stName(p.units, finSym, {val:fin.val, text:txt0, own:own0}), unit = fin.unit || p.units;
  steps.push({h:ST_H.find, b:stP(`Find ${finH}${name !== 'quantity' && name !== 'number' ? `, the ${esc(name)}` : ''}${unit && !o.noUnits ? `, in ${stUnitHTML(unit)}` : ''}.`)});
  // 2. what we know: the givens this part uses, answers from earlier parts, constants and facts given in words
  const ids = new Set(), made = new Set(); [...(P.pre || []).flatMap(G => G.rows), ...P.rows].forEach(r => { if (r.k === 'step'){ made.add(r.sym); stIds(r.src).forEach(x => ids.add(x)); } });
  const known = solKnown(it), use = known.filter(v => ids.has(v.name) && !signed.has(v.name)), from = [];
  S.parts.forEach((Q, j) => { if (j === i || !Q || !Q.ok) return; Q.rows.forEach(r => { if (r.k === 'step' && ids.has(r.sym) && !made.has(r.sym) && S.numH[r.sym]) from.push(`From part (${esc(it.parts[j].label)}): ${texWrap(`${symHTML(S.alias[r.sym] || r.sym)}${TX_REL('=')}${S.numH[r.sym].h}`)}`); }); });
  it.parts.forEach(q => { const k = 'ans_' + (q.label0 || q.label), n = stName(q.units, '', {val:q.value}); if (ids.has(k) && q !== p && isFinite(q.value)) from.push(`From part (${esc(q.label)}): the ${esc(n === 'quantity' || n === 'number' ? 'answer' : n)} is ${texWrap(texQty(q.display, q.units))}`); });
  const cons = Object.keys(SOL_K).filter(k => ids.has(k) && !made.has(k) && !(it.vars || []).some(v => v.name === k) && S.numH[k]).map(k => texWrap(`${symHTML(S.alias[k] || k)}${TX_REL('=')}${S.numH[k].h}`));
  const unitsUsed = new Set([p.units, ...use.map(v => v.unit), ...P.rows.filter(r => r.k === 'step').map(r => r.unit)]);
  const hid = stHidden(it, i, ids, unitsUsed, finSym);
  let kb = '';
  const chips = (use.length ? use : from.length || knownRows.length ? [] : known).map(v => `<span class="pr-gv">${texGiven(v)}</span>`).concat(cons.map(h => `<span class="pr-gv">${h}</span>`));
  if (chips.length) kb += `<div class="pr-given">${chips.join('')}</div>`;
  knownRows.forEach(x => { kb += solStepHTML(S, x.r, null, {pre:1}); });
  if (from.length) kb += from.map(stP).join('');
  if (hid.length) kb += `<ul class="st-chk">${hid.map(h => `<li>${h}</li>`).join('')}</ul>`;
  steps.push({h:ST_H.know, b:kb || stP('Read the problem again and write each number with its unit.')});
  // 3. the big idea: the part's idea line (and the question's explanation once, when it adds to it)
  let ib = P.idea ? stP(solInline(P.idea, S.alias)) : '';
  if (o.expl) ib += stP(texIdea(o.expl));
  if (ib) steps.push({h:ST_H.idea, b:ib});
  // mini-steps for each quantity needed before the unknown
  mids.forEach((m, k) => { const r = m.r, sh = texWrap(symHTML(S.alias[r.sym] || r.sym));
    const why = m.txt.length ? m.txt.map(t => stP(solInline(t, S.alias))).join('') : stP(r.conv ? `Change ${sh} to ${stUnitHTML(r.unit)} first, so the units match.` : `We need ${sh} before we can find ${finH}.`);
    steps.push({h:r.conv ? `Change the units of ${sh}` : `${k ? 'Next' : 'First'}, find ${sh}`, b:why + m.law.map(l => `<div class="sol-eq sol-law"><span class="sol-c">${solMath(l, S.alias)}</span></div>`).join('') + solStepHTML(S, r, m.pre ? null : p, m.pre ? {pre:1} : {})}); });
  // 4–5. the equation in symbols, then solved for the unknown
  const lhs = lhsOf(fin), sy = symOf(fin), solved = stEq(lhs, sy), bare = /^\s*[A-Za-z_]\w*\s*$/.test(fin.src);
  let laws = finLaw.slice();
  if (!laws.length && P.idea){ const want = new Set([fin.sym, S.alias[fin.sym]].filter(Boolean));
    laws = (String(P.idea).match(/\$([^$]+)\$/g) || []).map(s => s.slice(1, -1)).filter(s => /=/.test(s) && !/^\s*[A-Za-z_][\w]*\s*=\s*[-+]?[\d.]+\s*$/.test(s) && new Set(stIds(s)).size >= 2 && (!mids.length || stIds(s).some(x => want.has(x)))); }   // a law relates quantities: 2² = 4 is arithmetic, not an equation to solve
  const pre = finTxt.map(t => stP(solInline(t, S.alias))).join('');
  // a formula with a number in it (a time of 1.0 s, Mars's 3.71 m/s²) isn't "in symbols"; a law already solved for the same
  // kind of quantity (T = 2π√(L/g) used as T = 2π√(L/g_M), v = v₀ − gt as v₁ = v₀ − gt₁) needs no solving, only this problem's symbols
  const lit = /__q\d/.test(fin.src) || (String(fin.src).match(/(?<![\w.])\d*\.?\d+(e[-+]?\d+)?/gi) || []).some(t => !(/^\d+$/.test(t) && +t <= 10) && t !== '0.5' && t !== '.5');
  const base = x => symOrig(x || '').replace(/["'“”]/g, '').replace(/^(Δ|Delta_?)/, 'Δ').replace(/[_\d].*$/, ''), fb = new Set([base(fin.sym), base(S.alias[fin.sym])].filter(Boolean));
  const look = x => solPlain(symHTML(S.alias[x] || x)), me = look(fin.sym);
  const inside = l => String(l).split('=').slice(1).some(side => stIds(side).some(x => look(x) === me));   // the unknown itself is in the law: it has to be solved for
  const solvedFor = l => { const m = /^\s*([A-Za-z_]\w*)\s*=/.exec(l); return m && fb.has(base(S.alias[m[1]] || m[1])) && !laws.some(inside); };
  if (fin.conv){ steps.push({h:`Change the units of ${finH}`, b:pre || stP(`Multiply by a conversion factor that equals 1, so the units cancel.`)}); }
  else if (!bare){
    if (laws.length){ steps.push({h:ST_H.eq, b:pre + laws.map(l => `<div class="sol-eq sol-law"><span class="sol-c">${solMath(l, S.alias)}</span></div>`).join('')});
      if (!laws.some(l => solPlain(solMath(l, S.alias)) === solPlain(solved))){
        if (laws.some(solvedFor)) steps.push({h:'Write it for this problem', b:stP(`Use the symbols${lit ? ' and numbers' : ''} this problem gives.`) + solved});
        else steps.push({h:`Solve for ${finH}${lit ? '' : ' in symbols'}`, b:stP(`Get ${finH} alone on one side${lit ? '.' : ' before you put in numbers.'}`) + solved}); } }
    else steps.push({h:lit ? 'Write the equation' : ST_H.eq, b:pre + stP(`Write ${finH}${lit ? ' as an equation' : ' in symbols'} first.`) + solved});
  } else if (pre) steps.push({h:ST_H.eq, b:pre});
  // 6–7. numbers with units, then the result
  const num = numOf(fin);
  if (fin.conv || (!bare && solPlain(num) !== solPlain(sy))) steps.push({h:ST_H.plug, b:fin.conv ? stEq(lhs, ...(solPlain(sy) !== solPlain(lhs) ? [sy] : []), num) : stEq(lhs, num)});
  steps.push({h:ST_H.calc, b:stEq(lhs, stCalcVal(p, fin.val, unit, o))});
  // 8. check
  steps.push({h:ST_H.check, b:stCheck(it, p, fin.val, unit, (p.raw && p.raw.expr) || fin.src, tail.map(solInline), Object.assign({}, o, {sym:finSym, text:txt0, own:own0}))});
  return steps;
}
// A calculation part with no worked steps: the same headings, from the part's formula (texChain's pieces)
function stCalcPlain(it, i, o){
  const p = it.parts[i], expr = String((p.raw && p.raw.expr) || '').trim(), steps = [], txt = stText(it, i), name = stName(p.units, '', {val:p.value, text:txt, own:stOwn(it, i)});
  const sc = instScope(it), units = {}, dec = {}, all = it.allParts || it.parts, vis = new Set(it.parts);
  if (it.data){ units.slope = dataSlopeUnit(it); units.intercept = it.data.intUnit; dec.slope = null; dec.intercept = null; }
  (it.vars || []).forEach(v => { if (v.unit) units[v.name] = v.unit; dec[v.name] = v.d; });
  // an earlier answer is written in symbols by the label the student sees ("answer (a)"), or by its name when its part is hidden;
  // its number is the unrounded value (with a guard digit), so the arithmetic shown checks out
  const symM = {}, numM = {}, ansK = q => 'ans_' + (q.label0 || q.label), qName = q => { const n = stName(q.units, '', {val:q.value}); return n === 'quantity' || n === 'number' ? 'earlier answer' : n; };
  all.forEach(q => { const k = ansK(q); units[k] = q.units; dec[k] = q.d; if (!isFinite(q.value)) return;
    symM[k] = {h:vis.has(q) ? `<span class="ansref">answer (${esc(q.label)})</span>` : `<span class="tx-up">${esc(qName(q))}</span>`, p:9};
    const shown = solVal(q.plain), keep = Math.abs(shown - q.value) <= 1e-9 * Math.abs(q.value), h = texQty(keep ? q.display : fmtSig(q.value, Math.max(4, solSigs(q.plain) + 1)), q.units);
    numM[k] = q.units ? {h, p:3, q:1, neg:q.value < 0} : {h, p:q.value < 0 ? 2.5 : 9, k:'n', v:1, neg:q.value < 0}; });
  const symOf = e => exprHTML(e, null, {html:symM}), numOf = e => exprHTML(e, sc, {units, dec, html:numM});
  steps.push({h:ST_H.find, b:stP(`Find the ${esc(name === 'quantity' || name === 'number' ? 'answer' : name)}${p.units && !o.noUnits ? `, in ${stUnitHTML(p.units)}` : ''}.`)});
  // hidden parts this part needs (and the hidden parts they need), in order
  const need = [], look = e => stIds(e).forEach(id => { const q = all.find(x => ansK(x) === id); if (q && q !== p && !vis.has(q) && !need.includes(q)){ look(String((q.raw && q.raw.expr) || '')); need.push(q); } });
  look(expr); need.sort((x, y) => all.indexOf(x) - all.indexOf(y));
  const ids = new Set([expr, ...need.map(q => String((q.raw && q.raw.expr) || ''))].flatMap(stIds)), known = solKnown(it), use = known.filter(v => ids.has(v.name)), from = [];
  it.parts.forEach(q => { const k = ansK(q); if (ids.has(k) && q !== p && numM[k]) from.push(`From part (${esc(q.label)}): the ${esc(qName(q))} is ${texWrap(numM[k].h)}`); });
  const hid = stHidden(it, i, ids, new Set([p.units, ...use.map(v => v.unit)]), '');
  let kb = (use.length || !from.length) && (use.length ? use : known).length ? `<div class="pr-given">${(use.length ? use : known).map(v => `<span class="pr-gv">${texGiven(v)}</span>`).join('')}</div>` : '';
  kb += from.map(stP).join(''); if (hid.length) kb += `<ul class="st-chk">${hid.map(h => `<li>${h}</li>`).join('')}</ul>`;
  steps.push({h:ST_H.know, b:kb || stP('Read the problem again and write each number with its unit.')});
  if (o.expl) steps.push({h:ST_H.idea, b:stP(texIdea(o.expl))});
  need.forEach((q, k) => { const e = String((q.raw && q.raw.expr) || '').trim(), lq = texWrap(symM[ansK(q)].h); let b = stP(`We need the ${esc(qName(q))} first.`);
    if (e && !/^\s*[A-Za-z_]\w*\s*$/.test(e)){ try { b += stEq(lq, symOf(e), numOf(e), texWrap(numM[ansK(q)].h)); } catch {} } else b += stEq(lq, texWrap(numM[ansK(q)].h));
    steps.push({h:`${k ? 'Next' : 'First'}, find the ${esc(qName(q))}`, b}); });
  const bare = /^\s*[A-Za-z_]\w*\s*$/.test(expr); let sy = '', num = '';
  if (expr && !bare){ try { sy = symOf(expr); num = numOf(expr); } catch {} }
  const nm = name === 'quantity' || name === 'number' ? 'answer' : name, lw = texWrap(`<span class="tx-up">${esc(nm)}</span>`);
  if (sy){ steps.push({h:ST_H.eq, b:stP(`Write the ${esc(nm)} in symbols first.`) + stEq(lw, sy)});
    if (num && solPlain(num) !== solPlain(sy)) steps.push({h:ST_H.plug, b:stEq(lw, num)}); }
  steps.push({h:ST_H.calc, b:stEq(lw, stCalcVal(p, p.value, p.units, o))});
  steps.push({h:ST_H.check, b:stCheck(it, p, p.value, p.units, expr, [], Object.assign({}, o, {text:txt, own:stOwn(it, i)}))});
  return steps;
}
// Every part of a question as {p, label, ask, steps:[{h, b}], ans}. o.noUnits leaves units off results (the board's "hide units").
function stTeach(it, o = {}){
  const out = [], many = it.type === 'numerical' && it.parts.length > 1;
  if (it.type === 'numerical'){
    const S = solOf(it), expl = String(it.explanation || '');
    // the explanation's sentences that add to the worked lines (another method, "keep the positive root") go with the first
    // calculation's big idea; a sentence that repeats the idea lines, or gives an answer away, is left out
    const wordsOf = h => String(h || '').replace(/<[^>]+>/g, ' ').toLowerCase().match(/[a-z]{3,}/g) || [];
    const seen = new Set((S ? S.parts : []).flatMap(P => P ? [P.idea, ...P.rows.filter(r => r.k === 'text' || r.k === 'law').map(r => r.src), ...(P.pre || []).map(G => G.idea)] : []).flatMap(wordsOf));
    const leak = t => it.parts.some(p => p.kind === 'calc' && p.display && solPlain(p.display).length > 1 && new RegExp(`(^|[^\\d.])${solPlain(p.display).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\d])`).test(solPlain(t)));
    let explLeft = expl.split(/(?<=[.!?])\s+(?=[A-Z$(“"])/).filter(t => { const w = wordsOf(t); if (w.length < 3 || leak(t)) return false; return !seen.size || w.filter(x => seen.has(x)).length / w.length < 0.7; }).join(' ');
    it.parts.forEach((p, i) => {
      const P = S && S.parts[i] && S.parts[i].ok ? S.parts[i] : null, ask = `${many ? `<b>Part (${esc(p.label)})</b> ` : ''}${p.promptHtml ? `<span class="sol-q">${p.promptHtml}</span>` : ''}`;
      let steps;
      if (p.kind === 'short' || p.kind === 'choice'){
        const ss = P ? solPartSteps(it, i) : null, think = (ss || []).filter(x => x.t === 'idea' || x.t === 'text').map(x => stP(x.h)).join('') + (ss || []).filter(x => x.t === 'law' || x.t === 'step').map(x => x.h).join('');
        steps = [{h:ST_H.how, b:stP(p.kind === 'choice' ? ST_STRAT['multiple-choice'] : ST_STRAT['short-answer'])}];
        if (think || explLeft){ steps.push({h:ST_H.think, b:think || stP(texIdea(explLeft))}); if (!think) explLeft = ''; }
        out.push({p, label:p.label, ask, askHtml:p.promptHtml || '', steps, ans:partAnsHTML(p)}); return;
      }
      const e1 = explLeft; explLeft = '';
      try { steps = P ? stCalcSteps(it, i, S, P, Object.assign({}, o, {expl:e1})) : stCalcPlain(it, i, Object.assign({}, o, {expl:e1})); }
      catch { steps = [{h:ST_H.calc, b:texChain(p, it)}]; }
      out.push({p, label:p.label, ask, askHtml:p.promptHtml || '', steps, ans:stAnsCalc(p, o)});
    });
    return out;
  }
  const steps = [{h:ST_H.how, b:stP(esc(ST_STRAT[it.type] || 'Find the idea the question is about, then test each answer against it.'))}];
  if (it.type === 'multiple-choice' || it.type === 'multi-select'){
    const right = (it.options || []).filter(x => x.correct && x.why), wrong = (it.options || []).filter(x => !x.correct && x.why);
    if (wrong.length) steps.push({h:ST_H.wrong, b:`<ul class="st-chk">${wrong.map(x => `<li><b>${esc(x.letter)}.</b> ${texIdea(esc(x.why))}</li>`).join('')}</ul>`});
    if (right.length) steps.push({h:ST_H.right, b:right.map(x => stP(texIdea(esc(x.why)))).join('')});
  }
  if (it.explanation) steps.push({h:it.type === 'true-false' || it.type === 'short-answer' ? ST_H.right : 'The big idea', b:`<div class="sol-big">${texIdea(it.explanation)}</div>`});
  // a written answer: what a full answer needs, from the teacher's rubric (a checklist to test your own answer against)
  const rub = (it.rubric || []).map(r => String((r && (r.html != null ? r.html : esc(r.text || ''))) || '').trim()).filter(Boolean);
  if (rub.length && (it.type === 'short-answer' || it.type === 'essay')) steps.push({h:'What a full answer needs', b:`<ul class="st-chk">${rub.map(t => `<li>${texIdea(t)}</li>`).join('')}</ul>`});
  out.push({p:null, label:'', ask:'', askHtml:'', steps, ans:String(keyAnswer(it)).replace(/ \(±[^)]*\)/g, '')});
  return out;
}
// Step-by-step reveal on student pages: "Show the next step" (one at a time, the default) or "Show all steps".
// How far a student has got is kept per problem version, so a redraw of the page keeps it.
const ST_RV = {};
function swRender(T, key, o = {}){
  const flat = []; T.forEach((P, pi) => P.steps.concat([{h:ST_H.ans, b:`<span class="sol-ans">${P.ans}</span>`, fin:1}]).forEach((s, k) => flat.push({pi, k, s})));
  const n = flat.length, shown = o.all || o.print ? n : Math.min(n, Math.max(1, ST_RV[key] || 1)), many = T.length > 1;
  // step numbers restart in each part, so the counter and what a screen reader hears name the part and its own count
  const where = g => { const x = flat[g], P = T[x.pi], m = P.steps.length; return `${many ? `Part (${P.label}), ` : ''}${x.s.fin ? 'answer' : `step ${x.k + 1} of ${m}`}`; };
  const body = T.map((P, pi) => { const mine = flat.map((x, g) => [x, g]).filter(([x]) => x.pi === pi), first = mine[0][1];
    return `<section class="st-part"${first >= shown ? ' hidden' : ''}>${P.ask ? `<div class="sol-ph">${P.ask}</div>` : ''}<ol class="st-steps">${mine.map(([x, g]) => `<li class="st-step${x.s.fin ? ' st-fin' : ''}" data-sti="${g}" data-stw="${esc(where(g))}" tabindex="-1"${g >= shown ? ' hidden' : ''}><div class="st-h">${x.s.fin ? '' : `<span class="st-n">${x.k + 1}</span>`}<span>${x.s.h}</span></div><div class="st-b sol-part">${x.s.b}</div></li>`).join('')}</ol></section>`; }).join('');
  const cnt = g => { const w = where(g); return w.charAt(0).toUpperCase() + w.slice(1) + (many ? ` · ${g + 1} of ${n} in all` : ''); };
  const ctl = shown >= n ? '' : `<div class="st-ctl"><button type="button" class="pr-btn pr-go" data-strv="next">Show the next step</button><button type="button" class="pr-btn" data-strv="all">Show all steps</button><span class="pr-sm st-cnt">${esc(cnt(shown - 1))}</span></div>`;
  // o.print: every step at once, with no buttons and no "try each step" line (printed solutions and the teacher's sample)
  if (o.print) return `<section class="st-teach st-print">${body}</section>`; // a section, so the preview's pages can break between steps
  return `<div class="st-teach" data-strv-key="${esc(key)}" data-stn="${n}" data-stm="${many ? 1 : 0}"><p class="pr-sm m0 st-lead">Try each step yourself before you show it. The answer is at the end.</p>${body}${ctl}<div class="st-live" role="status" aria-live="polite"></div></div>`;
}
function stReveal(e){
  const b = e.target && e.target.closest ? e.target.closest('[data-strv]') : null, box = b && b.closest('.st-teach'); if (!box) return;
  const all = [...box.querySelectorAll('.st-step')], n = all.length, now = all.filter(x => !x.hidden).length, to = b.dataset.strv === 'all' ? n : Math.min(n, now + 1);
  all.slice(0, to).forEach(x => { x.hidden = false; const s = x.closest('.st-part'); if (s) s.hidden = false; });
  ST_RV[box.dataset.strvKey] = to;
  const live = box.querySelector('.st-live'), last = all[to - 1], hd = last ? last.querySelector('.st-h').textContent.replace(/^\d+/, '').trim() : '', w = last ? last.dataset.stw || '' : '', W = w.charAt(0).toUpperCase() + w.slice(1);
  if (to >= n){ const c = box.querySelector('.st-ctl'); if (c) c.remove(); const f = all[Math.min(now, n - 1)]; if (f) f.focus(); }
  else { const c = box.querySelector('.st-cnt'); if (c) c.textContent = W + (box.dataset.stm === '1' ? ` · ${to} of ${n} in all` : ''); }
  if (live) live.textContent = to >= n ? (b.dataset.strv === 'all' ? 'All steps shown.' : `${W} shown.`) : `${W}: ${hd}`;
}
if (typeof document !== 'undefined' && !window.__stRv){ window.__stRv = 1; document.addEventListener('click', stReveal); }
// A worked solution for students, as a step-by-step walkthrough (practice pages, the study hub, practice test review, the help ladder's example,
// and on the teacher's side the bank sample, the step-by-step solutions view and the game reveals). o.print shows every step at once.
function pgWorkedHTML(it, topic, o = {}){
  let T; try { T = stTeach(it, {topic}); } catch { T = null; }
  if (!T || !T.length) return `<div class="pr-final"><span class="pr-sub">Answer</span><div class="pr-ansbig">${String(keyAnswer(it)).replace(/ \(±[^)]*\)/g, '')}</div></div>`;
  return swRender(T, `${(it.q && it.q.id) || it.id || 'q'}|${it.type}|${numKey(it)}`, o);
}
/* ---------- Videos and concept notes (practice pages, the study hub and the teacher's preview) ----------
   A video is {url, title, on}: on 'q' shows it with the problem, 'sol' after the problem is done (solved or answer shown).
   YouTube plays in privacy-enhanced mode (youtube-nocookie.com), Google Drive in its /preview player and Vimeo with do-not-track on.
   Nothing loads from those sites until the student presses Play. Any other https link opens in a new tab.
   A concept note is {i, e, x, w, v} (see concepts.js); v is an optional video {url, title}. */
function pgVideoParse(url){
  let u; try { u = new URL(String(url || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const h = u.hostname.toLowerCase().replace(/^(www|m)\./, '');
  const tt = String(u.searchParams.get('t') || u.searchParams.get('start') || '').toLowerCase(), tm = tt.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  const start = tm ? (+tm[1] || 0) * 3600 + (+tm[2] || 0) * 60 + (+tm[3] || 0) : 0;
  let id = '';
  if (h === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
  else if (/^(youtube\.com|youtube-nocookie\.com|music\.youtube\.com)$/.test(h)){ if (u.pathname === '/watch') id = u.searchParams.get('v') || ''; else { const m = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/); if (m) id = m[1]; } }
  if (/^[\w-]{11}$/.test(id)) return {kind:'yt', id, start, src:`https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1&playsinline=1${start ? '&start=' + start : ''}`, open:`https://www.youtube.com/watch?v=${id}${start ? '&t=' + start + 's' : ''}`, site:'YouTube'};
  if (h === 'drive.google.com' || h === 'docs.google.com'){ const m = u.pathname.match(/\/file\/d\/([\w-]{10,})/), fid = m ? m[1] : u.searchParams.get('id') || '';
    if (/^[\w-]{10,}$/.test(fid)) return {kind:'drive', id:fid, src:`https://drive.google.com/file/d/${fid}/preview`, open:`https://drive.google.com/file/d/${fid}/view`, site:'Google Drive'}; }
  if (h === 'vimeo.com' || h === 'player.vimeo.com'){ const m = u.pathname.match(/\/(?:video\/)?(\d{5,})/); if (m) return {kind:'vimeo', id:m[1], src:`https://player.vimeo.com/video/${m[1]}?dnt=1&autoplay=1`, open:`https://vimeo.com/${m[1]}`, site:'Vimeo'}; }
  return {kind:'link', open:u.href, site:h};
}
// The videos of a question for one place ('q' with the problem, 'sol' with the solution), each with its parsed link
function pgVideos(q, on){ return (Array.isArray(q && q.videos) ? q.videos : []).map((v, i) => Object.assign({}, v, {i, p:pgVideoParse(v && v.url)})).filter(v => v.p && (v.on === 'sol' ? 'sol' : 'q') === on); }
const pgVidTitle = v => String((v && v.title) || '').trim() || (v && v.p && v.p.kind === 'link' ? 'Video' : 'Video on ' + ((v && v.p && v.p.site) || 'the web'));
// A row of video buttons: Play opens the player (data-a="vplay"); a plain link opens in a new tab
function pgVideoRowHTML(vs, label){
  if (!vs.length) return '';
  return `<div class="pr-vids" role="group" aria-label="${label}"><span class="pr-vids-l">${label}</span>${vs.map(v => v.p.kind === 'link'
    ? `<a class="pr-vbtn" href="${esc(v.p.open)}" target="_blank" rel="noopener noreferrer">${pgPlayIco()}${esc(pgVidTitle(v))}<span class="pr-sr"> (opens in a new tab)</span></a>`
    : `<button type="button" class="pr-vbtn" data-a="vplay" data-vi="${v.i}">${pgPlayIco()}${esc(pgVidTitle(v))}</button>`).join('')}</div>`;
}
function pgPlayIco(){ return '<svg class="pr-vico" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor" opacity=".14"/><path d="M10 8l6 4-6 4z" fill="currentColor"/></svg>'; }
// A small dialog over the page (videos and concept notes). The page behind it is inert; Escape, the ✕ or a click outside closes it.
function pgDialog(html, o){
  o = o || {}; const back = document.activeElement, M = document.createElement('div'), behind = o.behind || null;
  M.className = 'pr-modal pr-dmodal'; M.innerHTML = `<div class="pr-card pr-dcard${o.wide ? ' pr-dwide' : ''}" role="dialog" aria-modal="true" aria-labelledby="pr-dttl">${html}</div>`;
  document.body.appendChild(M); if (behind) behind.inert = true; document.documentElement.classList.add('pr-lock');
  const box = M.firstElementChild;
  const close = () => { if (!M.isConnected) return; M.remove(); if (behind) behind.inert = false; if (!document.querySelector('.pr-modal')) document.documentElement.classList.remove('pr-lock'); if (back && back.isConnected) back.focus(); else if (o.refocus) o.refocus(); };
  M.addEventListener('click', e => { if (e.target === M || e.target.closest('[data-dx=close]')) close(); else if (o.click) o.click(e, M, close); });
  M.addEventListener('keydown', e => { if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab'){ const fs = [...box.querySelectorAll('button, a[href], iframe, input, select')].filter(x => !x.disabled && x.offsetParent); if (!fs.length) return; const a0 = fs[0], z = fs[fs.length - 1];
      if (e.shiftKey && document.activeElement === a0){ e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z){ e.preventDefault(); a0.focus(); } } });
  const t = M.querySelector('#pr-dttl'); if (t){ t.tabIndex = -1; t.focus(); }
  return {M, close};
}
const pgDHead = (title, sub) => `<div class="pr-dhead"><div><h2 id="pr-dttl">${title}</h2>${sub ? `<p class="pr-sm m0">${sub}</p>` : ''}</div><button type="button" class="pr-bclose" data-dx="close" aria-label="Close" title="Close">✕</button></div>`;
// The player for one video, in a 16:9 frame, with a link to open it on its own site
function pgPlayerHTML(v){
  const p = v.p, note = p.kind === 'drive' ? 'If it doesn’t play, sign in to your school Google account, or open it in Google Drive.' : p.kind === 'yt' ? 'If it doesn’t play here, your school may block YouTube. Open it on YouTube instead, or ask your teacher.' : '';
  return `<div class="pr-vframe"><iframe src="${esc(p.src)}" title="${esc(pgVidTitle(v))}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="eager"></iframe></div>
    <p class="pr-sm m0 pr-vnote">${note ? esc(note) + ' ' : ''}<a href="${esc(p.open)}" target="_blank" rel="noopener noreferrer">Open on ${esc(p.site)}</a></p>`;
}
function pgPlayVideo(v, behind){ if (!v || !v.p) return; if (v.p.kind === 'link'){ window.open(v.p.open, '_blank', 'noopener'); return; } pgDialog(pgDHead(esc(pgVidTitle(v))) + pgPlayerHTML(v), {wide:true, behind}); }
// Concept notes. The note for a topic: the teacher's own (data.cx), else the one that comes with PhysGen. {off:1} hides a built-in note.
function pgConceptOf(t, cx){ const own = cx && Object.prototype.hasOwnProperty.call(cx, t) ? cx[t] : null; if (own) return own.off ? null : own; try { return typeof conceptLib === 'function' && conceptLib()[t] || null; } catch { return null; } }
// Plain text with $math$: the math is typeset, the rest escaped, and X_y written as a subscript
function pgCxText(s){ return String(s || '').split(/(\$[^$]+\$)/).map(t => /^\$[^$]+\$$/.test(t) ? (typeof texLatex === 'function' ? texLatex(symLatex(t.slice(1, -1))) : esc(t.slice(1, -1))) : symText(esc(t)).replace(/([A-Za-zΔΣρμθωτ])_\{?([A-Za-z0-9,]{1,8})\}?/g, '$1<sub>$2</sub>')).join(''); }
function pgConceptHTML(t, c){
  const eq = (c.e || []).filter(x => String(x).trim());
  return `<article class="pr-cx" aria-label="${esc(t)}"><h3 class="pr-cx-t">${esc(t)}</h3>
    ${c.i ? `<div class="pr-cx-s"><div class="pr-sub">The big idea</div><p>${pgCxText(c.i)}</p></div>` : ''}
    ${eq.length ? `<div class="pr-cx-s"><div class="pr-sub">Key equations</div><ul class="pr-cx-eq">${eq.map(x => `<li>${typeof texLatex === 'function' ? texLatex(symLatex(String(x))) : esc(x)}</li>`).join('')}</ul></div>` : ''}
    ${c.x ? `<div class="pr-cx-s"><div class="pr-sub">Quick example</div><p>${pgCxText(c.x)}</p></div>` : ''}
    ${c.w ? `<div class="pr-cx-s pr-cx-w"><div class="pr-sub">Watch out</div><p>${pgCxText(c.w)}</p></div>` : ''}
    ${c.v && pgVideoParse(c.v.url) ? pgVideoRowHTML([{url:c.v.url, title:c.v.title, i:'cx', p:pgVideoParse(c.v.url)}], 'Video') : ''}</article>`;
}
// The concept dialog: tabs for the problem's topics (and, under "More in this unit", the unit's other topics)
function pgOpenConcepts(topics, more, cx, behind, title){
  const has = t => !!pgConceptOf(t, cx), main = topics.filter(has), rest = (more || []).filter(t => has(t) && !main.includes(t));
  let sel = main[0] || rest[0]; if (!sel) return;
  const tabs = () => `${main.length > 1 ? `<div class="pr-cx-tabs" role="group" aria-label="Topics in this problem">${main.map(t => `<button type="button" class="pr-chip" data-cx="${esc(t)}" aria-pressed="${t === sel}">${esc(t)}</button>`).join('')}</div>` : ''}`;
  const moreHTML = () => rest.length ? `<details class="pr-cx-more"${main.includes(sel) ? '' : ' open'}><summary>More in this unit</summary><div class="pr-cx-tabs">${rest.map(t => `<button type="button" class="pr-chip" data-cx="${esc(t)}" aria-pressed="${t === sel}">${esc(t)}</button>`).join('')}</div></details>` : '';
  const body = () => `${tabs()}<div class="pr-cx-body" aria-live="polite">${pgConceptHTML(sel, pgConceptOf(sel, cx))}</div>${moreHTML()}<p class="pr-sm m0 pr-cx-foot">Read it, then close it and try the problem on your own.</p>`;
  const D = pgDialog(pgDHead('Concept notes', title ? esc(title) : '') + `<div class="pr-cx-wrap">${body()}</div>`, {behind, click:(e, M) => {
    const b = e.target.closest('[data-cx]'); if (b){ sel = b.dataset.cx; M.querySelector('.pr-cx-wrap').innerHTML = body(); const nb = M.querySelector(`[data-cx="${CSS.escape(sel)}"]`); if (nb) nb.focus(); const sc = M.querySelector('.pr-cx-body'); if (sc) sc.scrollIntoView({block:'nearest'}); return; }
    const v = e.target.closest('[data-a=vplay][data-vi=cx]'); if (v){ const c = pgConceptOf(sel, cx); if (c && c.v) pgPlayVideo({url:c.v.url, title:c.v.title || ('Video: ' + sel), p:pgVideoParse(c.v.url)}, M.firstElementChild); } }});
  return D;
}
/*PRAC-HELPERS-END*/
function practiceRun(data, root, hooks){
  if (data && data.sy) symStyleSet(data.sy);   // the teacher's force symbols (Settings → Symbols)
  const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const HUB = hooks && typeof hooks === 'object' ? hooks : {};
  const KEY = 'physgen-practice-' + data.id, need = Math.max(1, +data.mastery || 2);
  const items = (data.items || []).map(normalizeQuestion);
  const topics = [...new Set(items.map(q => q.topic || 'General'))];
  let st; try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { st = {}; }
  // progress is signed so that editing it (in the browser or in a progress code) is caught
  const sigOf = o => pgCertCode(data.id, (data.assign && data.assign.key) || 'p', JSON.stringify([o.name || '', o.solved || 0, o.first || 0, o.skips || 0, o.flags || 0, o.completedAt || '', o.code || '', Object.keys(o.topics || {}).sort().map(t => [t, !!o.topics[t].done, o.topics[t].streak || 0])]) + (o.ps && Object.keys(o.ps).length ? '|' + JSON.stringify(Object.keys(o.ps).sort().map(k => [k, o.ps[k]])) : '') + (o.wid ? '|w' + o.wid : '') + (Array.isArray(o.wk) && o.wk.length ? '|' + JSON.stringify(o.wk) : ''), 0);
  const MAXK = 'physgen-practice-max-' + data.id;
  const sticky = () => { try { return JSON.parse(localStorage.getItem(MAXK) || '{}'); } catch { return {}; } };
  let tampered = false;
  if (st.sig && st.sig !== sigOf(st)){ tampered = true; const keep = {name:st.name, started:st.started}; st = keep; }
  { const m = sticky(); st.skips = Math.max(st.skips || 0, m.s || 0); st.flags = Math.max(st.flags || 0, m.f || 0); }
  if (tampered){ st.sig = sigOf(st); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} }
  if (HUB.name) st.name = String(HUB.name).slice(0, 60); if (HUB.per) st.per = String(HUB.per).slice(0, 24);
  // the report ID: made once, and moved with the progress (see pgWid)
  if (!/^[A-Z2-9]{4}$/.test(st.wid || '')) st.wid = pgWid();
  st.topics = st.topics || {}; topics.forEach(t => { st.topics[t] = st.topics[t] || {streak:0, done:false, right:0, tried:0}; });
  const A = data.assign || null;
  // How the set runs. Old links keep "right in a row" mastery; new ones show progress instead.
  // SET: no certificate, each problem once, then a summary. ALL: an assignment that ends when every problem is solved.
  const MAST = +data.mastery > 0, SET = data.mode === 'set' && !A, ALL = !!A && A.goal === 'all', DECK = SET || ALL;
  const qTopic = q => q.topic || 'General', byId = id => items.find(q => q.id === id);
  const PS = () => st.ps || (st.ps = {}); // each problem's result: f right on the first try, r right later, s answer shown, k skipped
  const isSolved = id => /^[fr]$/.test(PS()[id] || ''), isWorked = id => !!PS()[id];
  const solvedN = () => items.filter(q => isSolved(q.id)).length, workedN = () => items.filter(q => isWorked(q.id)).length, firstN = () => items.filter(q => PS()[q.id] === 'f').length;
  const tProg = t => { const qs = items.filter(q => qTopic(q) === t); return {n:qs.length, ok:qs.filter(q => isSolved(q.id)).length, w:qs.filter(q => isWorked(q.id)).length}; };
  // Small celebrations at milestones: a set or topic finished, a run of first-try answers, a missed problem fixed, practice spread over days.
  // Each one shows once, as a quiet note at the bottom of the screen. Everything stays on this device (localStorage), nothing is sent.
  const CHK = 'physgen-cheer', cheerDev = () => { try { const o = JSON.parse(localStorage.getItem(CHK) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
  let cheerRun = 0, cheerQ = null, cheerWait = 0, cheerAt = 0;
  const cheerDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  // q: the problem, v: its new result (f, r, s, k), was: its result before
  function cheerNote(q, v, was){
    if (G()) return;
    if (v === 'f') cheerRun++; else cheerRun = 0;
    const fix = /^[fr]$/.test(v) && /^[sk]$/.test(was), right = /^[fr]$/.test(v), t = qTopic(q);
    // what was already done before this answer: a set or topic finished earlier never celebrates again
    const pre = {fin:cheerFin(), top:cheerTopic(t), half:(SET ? workedN() : solvedN()) >= Math.ceil(items.length / 2)};
    if (cheerQ) pre.fin = cheerQ.pre.fin;
    // after this answer's page is drawn, look at what changed
    cheerQ = {q, v, fix, right, pre}; if (!cheerWait) cheerWait = setTimeout(cheerCheck, 0);
  }
  const cheerFin = () => A ? !!st.completedAt : SET ? workedN() >= items.length : MAST ? topics.every(t => st.topics[t] && st.topics[t].done) : solvedN() >= items.length;
  const cheerTopic = t => { const T = st.topics[t], P = tProg(t); return MAST ? !!(T && T.done) : P.n >= 2 && P.ok >= P.n; };
  function cheerCheck(){
    cheerWait = 0; const e = cheerQ; cheerQ = null; if (!e) return;
    const ch = st.ch || (st.ch = {}), D = cheerDev(), today = cheerDay(), list = [];
    const add = (rank, key, text, big) => list.push({rank, key, text, big});
    // the set: all done (each kind of set has its own finish line)
    const fin = cheerFin();
    if (fin && e.pre.fin) ch.fin = 1;
    if (fin && !ch.fin) add(9, 'fin', A ? 'Assignment complete!' : SET ? 'Set complete!' : MAST ? 'Every topic mastered. Great work!' : `All ${items.length} problems solved!`, true);
    // a topic: mastered, or every problem in it solved
    if (topics.length > 1){ const t = qTopic(e.q), tk = 't:' + t;
      if (!ch[tk] && !e.pre.top && cheerTopic(t)) add(7, tk, MAST ? `You mastered ${t}.` : `Topic done: ${t}.`); }
    // halfway through a longer set
    if (items.length >= 10 && !fin && !ch.half && !e.pre.half && (SET ? workedN() : solvedN()) >= Math.ceil(items.length / 2)) add(3, 'half', 'Halfway there. Keep going!');
    if (e.right){
      // this device, across every set: problems solved, and different days of practice
      const n = (D.n || 0) + 1, days = Array.isArray(D.d) ? D.d.slice(-60) : [], nd = days.includes(today) ? days : days.concat([today]);
      const last = st.cd || '', gap = last ? Math.round((new Date(today + 'T12:00') - new Date(last + 'T12:00')) / 864e5) : 0;
      if ([25, 50, 100, 200, 300, 500, 750, 1000].includes(n)) add(6, 'dn', `${n} problems solved on this device. Nice work!`);
      if (nd.length !== days.length && [3, 5, 10, 15, 20, 30, 45, 60].includes(nd.length)) add(5, 'dd', `You’ve practiced on ${nd.length} different days. Short practice spread out over days sticks best.`);
      if (gap >= 2 && st.cdw !== today) add(4, 'back', `Welcome back! Coming back after ${gap} days helps you remember more.`);
      if (e.fix && !ch.fix) add(4, 'fix', 'You got one you missed before. That’s how mistakes turn into learning.');
      if ([5, 10].includes(cheerRun) && e.v === 'f') add(cheerRun >= 10 ? 4 : 2, 'run' + cheerRun, `${cheerRun} in a row right on the first try!`);
      try { localStorage.setItem(CHK, JSON.stringify(Object.assign({}, D, {n, d:nd}))); } catch {}
      st.cd = today;
    }
    if (!list.length){ save(); return; }
    list.sort((a, b) => b.rank - a.rank);
    // small ones wait a minute after the last note, so a quick run of problems doesn't pop up again and again
    if (list[0].rank < 7 && Date.now() - cheerAt < 60000){ save(); return; }
    cheerAt = Date.now();
    // only the biggest one shows; the others it covers are marked as seen too, so the student isn't flooded
    list.forEach(x => { if (x.key === 'back') st.cdw = today; else if (!/^(dn|dd|run\d+)$/.test(x.key)) ch[x.key] = 1; });
    save(); cheerShow(list[0].text, list[0].big);
  }
  function cheerShow(text, big){
    const old = document.querySelector('.pr-cheer'); if (old) old.remove();
    const el = document.createElement('div'); el.className = 'pr-cheer' + (big ? ' big' : ''); el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    const dots = big ? 12 : 8;
    el.innerHTML = `<span class="pr-cheer-b" aria-hidden="true">${[...Array(dots)].map((_, i) => `<i style="--a:${Math.round(i * 360 / dots)}deg;--c:${['#1f4fd8', '#f59e0b', '#16a34a', '#e11d48'][i % 4]}"></i>`).join('')}★</span><span class="pr-cheer-t"></span><button type="button" class="pr-cheer-x" aria-label="Close">×</button>`;
    el.querySelector('.pr-cheer-t').textContent = text;
    const bye = () => { if (!el.isConnected) return; el.classList.add('out'); setTimeout(() => el.remove(), 220); };
    el.querySelector('.pr-cheer-x').addEventListener('click', bye);
    document.body.appendChild(el); setTimeout(bye, big ? 5200 : 3800);
  }
  function result(q, v){ const P = PS(), was = P[q.id] || ''; try { cheerNote(q, v, was); } catch {} if (v !== 'k' && st.lc && st.lc[q.id]){ if (cur && cur.q === q) cur.ldPaid = true; st.lc = Object.assign({}, st.lc); delete st.lc[q.id]; } if (v === 'f' || v === 'r'){ if (was !== 'f') P[q.id] = v === 'f' && st.re && st.re[q.id] ? 'r' : v; } else if (!/^[fr]$/.test(was)) P[q.id] = v;
    const lad = cur && cur.q === q && ldOK(cur.inst) && v !== 'k' ? (cur.ldMax || 0) : null; if (lad != null) ldRecord(q, v, lad);
    const here = !!cur && cur.q === q, guess = here && (v === 'r' || v === 's') ? mkGuess() : '';
    if (here && (v === 'r' || v === 's') && typeof HUB.mistake === 'function' && !G()) cur.mkAsk = {g:guess, k:guess, done:false};
    if (here && !G()) try { wkLog(q, v); } catch {}
    if (typeof HUB.attempt === 'function') try { HUB.attempt(Object.assign({id:q.id, v, sure:here ? cur.sure || '' : '', tries:here ? cur.tries || 0 : 0, btn:!!(here && cur.btnShow)}, lad != null ? {l:lad} : {}, here ? {h:numKey(cur.inst)} : {}, v === 'r' || v === 's' ? {mk:guess} : {})); } catch {} }
  // The work report's list: each finished problem with the student's own numbers, the answer they entered and how it went
  function wkLog(q, v){
    const c = cur, it = c.inst; let p = '';
    const ch = {};   // choice letter → its text
    try { const d = document.createElement('div'); d.innerHTML = questionHTML(it, cfg, 'exam');
      d.querySelectorAll('.q-num, figure, svg, canvas, img, style, script, .wbox-grid, .katex-mathml, [aria-hidden="true"], [hidden]').forEach(x => x.remove());
      d.querySelectorAll('.bubble').forEach(x => { const t = x.textContent.trim(), li = x.parentElement; x.textContent = t + ') '; if (li) ch[t] = li.textContent.replace(/\s+/g, ' ').trim().slice(t.length + 2); });
      d.querySelectorAll('div, p, li, ol, ul, br, table, tr').forEach(x => x.after(document.createTextNode(' ')));
      p = d.textContent.replace(/\s+/g, ' ').trim(); } catch {}
    let a = v === 'k' ? '' : flagAnswer(); if (/^[A-Z](, [A-Z])*$/.test(a) && a.split(', ').every(x => ch[x])) a = a.split(', ').map(x => x + ') ' + ch[x]).join('; ');
    const W = Array.isArray(st.wk) ? st.wk : (st.wk = []);
    W.push({q:String(q.id), t:String(q.title || '').slice(0, 90), tp:String(q.topic || '').slice(0, 60), p:p.slice(0, 500), a:a.slice(0, 200), v, n:c.tries || 0, h:c.ldMax || 0, x:c.example ? 1 : 0, d:Date.now()});
    if (W.length > 60) st.wk = W.slice(-60);
  }
  // Learning from mistakes: after a miss (or a right answer that needed help), the student names the kind of mistake in one tap.
  // The page picks the likely one when it can tell from what it already noticed (the slip notes, numbers from a copied problem, help before any try).
  function slipNote(t){ const k = mkSlipKind(t); if (k && cur){ cur.slips = cur.slips || {}; cur.slips[k] = 1; } }
  function mkGuess(){ const s = cur.slips || {}; return s.misread ? 'misread' : s.units ? 'units' : s.math ? 'math' : s.idea ? 'idea' : cur.ldEarly || !cur.missed || cur.btnShow && cur.tries === 0 ? 'start' : ''; }
  const mkHTML = () => !cur.mkAsk ? '' : `<div class="pr-se pr-card2 pr-mk" role="group" aria-labelledby="pr-mkh"><p class="m0" id="pr-mkh"><b>${cur.missed ? 'What kind of mistake was it?' : 'What made it hard?'}</b> <span class="pr-sm">${cur.mkAsk.done ? 'Saved to your missed list.' : cur.mkAsk.g ? 'Our guess is marked “likely”. Tap it if it’s right, or tap another.' : 'One tap. Naming it helps you not make it again.'}</span></p><div class="pr-chips pr-mkc">${MK_TYPES.map(([k, l]) => { const sug = !cur.mkAsk.done && cur.mkAsk.g === k; return `<button type="button" class="pr-chip${sug ? ' pr-sug' : ''}" data-a="mk" data-v="${k}" aria-pressed="${!!cur.mkAsk.done && cur.mkAsk.k === k}">${esc(l)}${sug ? ' <span class="pr-sm">(likely)</span>' : ''}</button>`; }).join('')}</div>${cur.mkAsk.done && MK_TIP[cur.mkAsk.k] ? `<p class="pr-sm m0 pr-mktip"><b>Tip:</b> ${esc(MK_TIP[cur.mkAsk.k])}</p>` : ''}</div>`;
  function mkPick(k){ if (!cur || !cur.mkAsk || !MK_TIP[k]) return; cur.mkAsk.k = k; cur.mkAsk.done = true; try { HUB.mistake({id:cur.q.id, k}); } catch {} snap(); render(); const c = $(`[data-a=mk][data-v="${k}"]`); if (c) c.focus(); }
  // Sure / Not sure before the first Check, when the hub asks for it (Review today)
  function sureGate(){ if (!HUB.sureNeed || !cur || cur.tries || cur.sure || cur.solved || cur.shown || G()) return false; cur.feedback = '<span class="pr-warn">First tap Sure or Not sure.</span>'; const fb = $('.pr-fb'); if (fb) fb.innerHTML = cur.feedback; const s1 = $('[data-a=sure]'); if (s1) s1.focus(); return true; }
  const O = Object.assign({attempts:3, reveal:'auto', revealAfter:3, hints:'button', hintCost:true, example:true, exampleAfter:2, skip:true, order:'random'}, data.opts || {});
  if (O.skips == null) O.skips = O.skip === false ? 0 : -1;
  if (O.aiGuard == null) O.aiGuard = O.v >= 2 ? 'decoy' : 'off';
  const skipsLeft = () => +O.skips < 0 ? Infinity : Math.max(0, +O.skips - (st.skips || 0));
  // "Try it with new numbers" only when the problem has numbers that change (audit 12/8)
  const hasNums = () => !!(cur && cur.inst && (cur.inst.vars || []).length);
  if (A && A.noExample) O.example = false; if (A && A.noShow && !data.opts) O.reveal = 'never';
  // Help ladder for calculations. Old links keep their hints unless the teacher turned it on (opts.ladder).
  // study (the hub, or a link that isn't an assignment): steps 1–5 are free and the worked example (step 6) gives up first-try credit. assign: steps 1–4 are free, step 5 and up
  // give up first-try credit. test, or hints off: no help.
  const LM = O.hints === 'off' || !O.ladder || O.ladder === 'off' || O.ladder === 'test' ? '' : O.ladder === 'assign' || O.ladder === 'study' ? O.ladder : A ? 'assign' : 'study';
  const limited = () => +O.attempts > 0; st.solved = st.solved || 0; st.first = st.first || 0; st.time = st.time || 0;
  let view = A && st.completedAt ? 'cert' : SET && items.length && items.every(q => isWorked(q.id)) ? 'done' : '';
  const goalN = () => A && A.goal === 'count' ? Math.max(1, +A.n || 10) : ALL ? items.length : topics.length;
  const goalDone = () => A && A.goal === 'count' ? Math.min(goalN(), A.firstTry ? st.first : st.solved) : ALL ? solvedN() : topics.filter(t => st.topics[t].done).length;
  const dayNum = iso => Math.floor(new Date(iso).getTime() / 864e5);
  const fmtWhen = iso => { const d = new Date(iso); return d.toLocaleDateString(undefined, {weekday:'long', year:'numeric', month:'long', day:'numeric'}) + ' at ' + d.toLocaleTimeString(undefined, {hour:'numeric', minute:'2-digit'}); };
  const mins = () => Math.max(1, Math.round((st.time || 0) / 60000));
  const late = () => A && A.due && st.completedAt && new Date(st.completedAt) > new Date(A.due + 'T23:59:59');
  let lastAct = Date.now(); ['pointerdown', 'keydown'].forEach(ev => root.addEventListener(ev, () => { lastAct = Date.now(); }));
  // Heat ratings: after a problem the student can say how spicy it felt. Ratings go, with no name, to the teacher's own ratings sheet.
  const RT = typeof data.rt === 'string' && /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(data.rt) ? data.rt : '';
  const RK = 'physgen-rates', RQ = 'physgen-rate-q', DK = 'physgen-dev', RATE_OK = !!RT && data.rate !== false;
  // Live progress: the teacher sees each student's progress as they work, so the page asks for a name first
  // Student pages send no student data, so live progress is off (an older link's setting is ignored) and no page asks for a name to start
  const LIVE = false;
  // Class periods: when the teacher lists theirs, each student picks one, so Data → Progress can show one period at a time
  const PERS = LIVE && Array.isArray(data.per) ? [...new Set(data.per.map(x => String(x).trim().slice(0, 24)).filter(Boolean))].slice(0, 20) : [], perLabel = x => /^\d{1,2}[A-Za-z]?$/.test(x) ? 'Period ' + x : x;
  const NONAME = () => false;
  // the period rides along at the end of the name, so the teacher's sheet needs no new column
  const liveName = () => { const t = PERS.length && PERS.includes(st.per) ? ` [${perLabel(st.per)}]` : ''; return String(st.name || '').slice(0, 60 - t.length) + t; };
  let liveAt = 0, liveSig = '', liveT = 0, sheetOK = 0;
  const rget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch { return d; } };
  const devId = () => { let d = ''; try { d = localStorage.getItem(DK) || ''; if (!d){ d = Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4); localStorage.setItem(DK, d); } } catch { d = 'x' + Math.random().toString(36).slice(2, 12); } return d; };
  let rSending = false;
  function rateFlush(){
    if (!RT || rSending) return; const q = rget(RQ, []); if (!Array.isArray(q) || !q.length) return;
    const batch = q.slice(0, 40), body = JSON.stringify({app:'physgen', v:1, set:String(data.id || ''), dev:devId(), r:batch});
    rSending = true;
    const done = ok => { rSending = false; if (!ok) return; const now = rget(RQ, []); const left = Array.isArray(now) ? now.slice(batch.length) : []; try { localStorage.setItem(RQ, JSON.stringify(left)); } catch {} if (left.length) setTimeout(rateFlush, 800); };
    try { fetch(RT, {method:'POST', mode:'no-cors', keepalive:true, headers:{'Content-Type':'text/plain;charset=utf-8'}, body}).then(() => done(true), () => done(false)); }
    catch { let ok = false; try { ok = navigator.sendBeacon(RT, new Blob([body], {type:'text/plain'})); } catch {} done(ok); }
  }
  function rate(l){
    if (!cur || !RATE_OK || !['mild', 'medium', 'spicy'].includes(l)) return;
    const all = rget(RK, {}); if (all[cur.q.id] === l) return; all[cur.q.id] = l;
    try { localStorage.setItem(RK, JSON.stringify(all)); const q = rget(RQ, []); q.push({q:cur.q.id, l, t:String(cur.q.title || '').slice(0, 100)}); localStorage.setItem(RQ, JSON.stringify(q.slice(-300))); } catch {}
    rateFlush();
  }
  const rateHTML = () => { if (!RATE_OK || !cur) return ''; const mine = rget(RK, {})[cur.q.id] || '';
    return `<div class="pr-rate" role="group" aria-label="How spicy was this problem?"><span class="pr-rate-l">${mine ? '<b>Thanks!</b> You can change it.' : 'How spicy was this problem?'}</span><span class="pr-rate-b">${[['mild', 'Mild'], ['medium', 'Medium'], ['spicy', 'Spicy']].map(([k, l]) => `<button type="button" class="pr-heat pr-heat-${k}" data-rate="${k}" aria-pressed="${mine === k}">${LEVEL_ICON[k]}${l}</button>`).join('')}</span></div>`; };
  window.addEventListener('online', () => { rateFlush(); flagFlush(); });
  // Mistake reports: on any problem a student can tell the teacher that something looks wrong, in the problem or in its answer or solution.
  // A report goes to the teacher's ratings sheet when the sheet's script takes reports (version 2 on). Otherwise the student copies it and sends it.
  const FLAG_OK = data.flag !== false, FK = 'physgen-flagged', FQ = 'physgen-flag-q', FV = 'physgen-sheet-v';
  const flagKey = q => String(data.id || '') + '|' + (q ? q.id : '');
  let sheetP = null, sheetOld = 0;
  function sheetVersion(){
    if (!RT) return Promise.resolve(0);
    const c = rget(FV, null); if (c && c.u === RT && c.v >= 2) return Promise.resolve(c.v);
    if (sheetP && !(sheetOld && Date.now() - sheetOld > 180000)) return sheetP; // an old script: look again every 3 minutes, in case the teacher updates it
    const ok = j => { if (!j || j.app !== 'physgen-ratings') throw new Error('bad'); return Math.max(1, Math.floor(+j.v) || 1); };
    const viaFetch = () => { const ac = typeof AbortController === 'function' ? new AbortController() : null, t = setTimeout(() => { if (ac) ac.abort(); }, 9000);
      return fetch(RT + '?a=v&t=' + Date.now(), {cache:'no-store', signal:ac ? ac.signal : undefined}).then(r => r.json()).then(j => { clearTimeout(t); return ok(j); }, e => { clearTimeout(t); throw e; }); };
    // data only: never load the sheet's reply as a <script> (the link names the sheet, and anyone can make a link)
    const p = viaFetch().then(v => { try { localStorage.setItem(FV, JSON.stringify({u:RT, v})); } catch {} sheetOld = v < 2 ? Date.now() : 0; return v; }, () => 0);
    sheetP = p; p.then(v => { if (!v && sheetP === p) sheetP = null; }); // couldn't reach it: ask again next time
    return p;
  }
  let fSending = false;
  function flagFlush(){
    if (!RT || fSending) return; const all = rget(FQ, []), mine = Array.isArray(all) ? all.filter(x => x && x.u === RT) : []; if (!mine.length) return;
    fSending = true;
    sheetVersion().then(v => {
      if (v < 2){ fSending = false; return; }
      const batch = mine.slice(0, 10), body = JSON.stringify({app:'physgen', v:2, set:String(data.id || ''), title:String(data.title || '').slice(0, 120), dev:devId(), r:[], f:batch.map(x => { const o = Object.assign({}, x); delete o.u; delete o.id; return o; })});
      const done = sent => { fSending = false; if (!sent) return; const ids = new Set(batch.map(x => x.id)), now = rget(FQ, []), left = Array.isArray(now) ? now.filter(x => x && !ids.has(x.id)) : []; try { localStorage.setItem(FQ, JSON.stringify(left)); } catch {} if (left.some(x => x.u === RT)) setTimeout(flagFlush, 800); };
      try { fetch(RT, {method:'POST', mode:'no-cors', keepalive:true, headers:{'Content-Type':'text/plain;charset=utf-8'}, body}).then(() => done(true), () => done(false)); }
      catch { let sent = false; try { sent = navigator.sendBeacon(RT, new Blob([body], {type:'text/plain'})); } catch {} done(sent); }
    });
  }
  // what the student has entered on the problem, as plain text
  function flagAnswer(){
    const f = $('.pr-form'), it = cur && cur.inst; if (!f || !it) return '';
    const val = x => String(x == null ? '' : x).trim().replace(/\s+/g, ' ');
    if (it.type === 'numerical') return (it.parts || []).map((p, i) => { const el = p.kind === 'choice' ? $(`input[name="pr-o-${i}"]:checked`, f) : $(`.pr-in[data-i="${i}"]`, f), v = val(el && el.value); return v ? (it.parts.length > 1 ? `(${p.label}) ` : '') + v + (p.kind !== 'short' && p.kind !== 'choice' && p.units ? ' ' + p.units : '') : ''; }).filter(Boolean).join('; ');
    if (it.type === 'fill-blank' || it.type === 'label-diagram') return $$('.pr-in', f).map((x, i) => val(x.value) ? `(${i + 1}) ${val(x.value)}` : '').filter(Boolean).join('; ');
    if (it.type === 'matching') return $$('.pr-in', f).map((x, i) => x.value ? `${i + 1}–${x.value}` : '').filter(Boolean).join(', ');
    if (it.type === 'ranking') return rankOrder(it).join(' then ');
    if (it.type === 'short-answer') return val(($('.pr-in', f) || {}).value).slice(0, 500);
    const c = $$('input[name=pr-o]:checked', f).map(x => x.value);
    return it.type === 'true-false' ? (c[0] === 'T' ? 'True' : c[0] === 'F' ? 'False' : '') : c.join(', ');
  }
  const tryN = n => `${n} ${n === 1 ? 'try' : 'tries'}`;
  const flagHow = c => c.solved ? (c.tries <= 1 ? 'right on the first try' : `right after ${tryN(c.tries)}`) : c.shown ? (c.tries ? `answer shown after ${tryN(c.tries)}` : 'answer shown') : c.tries ? `${tryN(c.tries)} so far, not right yet` : 'not tried yet';
  const flagRowHTML = () => !cur ? '' : rget(FK, {})[flagKey(cur.q)] ? `<div class="pr-flagrow"><span class="pr-sm pr-flagged" tabindex="-1">${ico('flag', 14)}You reported a mistake in this problem. Thanks!</span></div>` : `<div class="pr-flagrow"><button type="button" class="pr-link pr-flagbtn" data-a="flag" aria-haspopup="dialog">${ico('flag', 14)}Report a mistake</button></div>`;
  function flagText(r){
    return [`Mistake report: ${data.title || 'Practice'}`, `Problem: ${r.t || 'Untitled'}`, `The mistake is in: ${r.w === 'solution' ? 'the answer or the solution' : 'the problem'}`, r.n ? `What looks wrong: ${r.n}` : '', r.x ? `My numbers: ${r.x}` : '', `My answer: ${r.a || 'none yet'} (${r.o})`, r.nm ? `From: ${r.nm}` : '', `Problem code: ${r.q} · ${r.v}`].filter(Boolean).join('\n');
  }
  // Live progress for the teacher: a snapshot of this student's progress, sent when it changes (at most every 8 seconds)
  // and once a minute while they're working. Each snapshot replaces the last one in the teacher's sheet.
  function liveSnap(){
    const P = PS(), cnt = v => items.filter(q => P[q.id] === v).length, grp = G(), tn = n => `${n} ${n === 1 ? 'try' : 'tries'}`;
    const on = !grp && cur && !cur.solved && !cur.shown && view === '' ? String(cur.q.title || 'A problem').slice(0, 90) + (cur.tries ? ` · ${tn(cur.tries)}` : '') : '';
    return {nm:liveName(), n:items.length, w:workedN(), f:cnt('f'), r:cnt('r'), s:cnt('s'), k:cnt('k'), g:A || MAST ? goalDone() : 0, gn:A || MAST ? goalN() : 0, c:st.completedAt || '', m:Math.round((st.time || 0) / 60000), cp:st.flags || 0, sk:st.skips || 0, md:grp ? 'group' : A ? 'assign' : SET ? 'set' : 'practice', on:grp ? 'Studying with a group' : on, ps:Object.fromEntries(items.filter(q => P[q.id]).map(q => [q.id, P[q.id]]))};
  }
  function livePost(body, beacon){
    if (beacon && navigator.sendBeacon){ try { if (navigator.sendBeacon(RT, new Blob([body], {type:'text/plain'}))) return; } catch {} }
    try { fetch(RT, {method:'POST', mode:'no-cors', keepalive:true, headers:{'Content-Type':'text/plain;charset=utf-8'}, body}).catch(() => {}); } catch {}
  }
  function liveSend(now){
    if (!LIVE || !st.name) return;
    const snap = liveSnap(), sig = JSON.stringify(Object.assign({}, snap, {m:0})), t = Date.now(), changed = sig !== liveSig;
    if (!now){
      if (changed && t - liveAt < 8000){ if (!liveT) liveT = setTimeout(() => { liveT = 0; liveSend(); }, 8000 - (t - liveAt)); return; }
      if (!changed && !(t - liveAt >= 60000 && t - lastAct < 120000)) return;
    }
    clearTimeout(liveT); liveT = 0; liveSig = sig; liveAt = t;
    const body = JSON.stringify({app:'physgen', v:2, set:String(data.id || ''), title:String(data.title || '').slice(0, 120), dev:devId(), p:snap});
    if (sheetOK >= 2) return livePost(body, now);
    sheetVersion().then(v => { sheetOK = v; if (v >= 2) livePost(body, false); });
  }
  if (LIVE) document.addEventListener('visibilitychange', () => { if (document.hidden && root.isConnected) liveSend(true); });
  let FL = null;
  function closeFlag(){ if (!FL) return; FL.remove(); FL = null; root.inert = false; document.documentElement.classList.remove('pr-lock'); const b = $('.pr-flagrow [data-a=flag]') || $('.pr-flagged'); if (b) b.focus({preventScroll:true}); }
  function openFlag(){
    if (FL || !cur) return;
    const c = cur, ans = flagAnswer(), how = flagHow(c), ver = `${c.sd == null ? '' : c.sd >>> 0}|${data.g || ''}|${data.level || ''}`;
    const mark = () => { const m = rget(FK, {}); m[flagKey(c.q)] = Date.now(); try { localStorage.setItem(FK, JSON.stringify(m)); } catch {} const row = $('.pr-flagrow'); if (row && cur === c) row.outerHTML = flagRowHTML(); };
    FL = document.createElement('div'); FL.className = 'pr-modal pr-fmodal';
    FL.innerHTML = `<form class="pr-card pr-fcard" role="dialog" aria-modal="true" aria-labelledby="pr-fttl" novalidate><div class="pr-bhead"><h2 id="pr-fttl" tabindex="-1">Report a mistake</h2><button type="button" class="pr-bclose" data-fx="close" aria-label="Close" title="Close">✕</button></div>
      <p class="m0">Does something in this problem look wrong? Tell your teacher so it can be fixed.</p>
      <fieldset class="pr-fset"><legend>Where is the mistake?</legend>
        <label class="pr-fopt"><input type="radio" name="pr-fw" value="problem"><span><b>In the problem</b><span class="pr-sm">The wording, the numbers or the diagram</span></span></label>
        <label class="pr-fopt"><input type="radio" name="pr-fw" value="solution"><span><b>In the answer or the solution</b><span class="pr-sm">The answer it checks against, the steps or the explanation</span></span></label></fieldset>
      <label class="pr-fl" for="pr-fnote"><span><b>What looks wrong?</b> <span class="pr-sm">(optional)</span></span><textarea class="pr-in pr-ta pr-fnote" id="pr-fnote" rows="3" maxlength="500" placeholder="For example: it says the box slides up the ramp, but the picture shows it sliding down"></textarea></label>
      <p class="pr-sm m0">Your teacher also sees the numbers you got and the answer you entered, but not your name.</p>
      <p class="pr-warn m0 pr-ferr" role="alert"></p>
      <div class="pr-acts"><button class="pr-btn pr-go" type="submit">${RT ? 'Send to my teacher' : 'Next'}</button><button class="pr-btn" type="button" data-fx="close">Cancel</button></div></form>`;
    document.body.appendChild(FL); root.inert = true; document.documentElement.classList.add('pr-lock');
    if (RT) sheetVersion(); // start checking the sheet now, so sending is quick
    const box = () => FL && FL.firstElementChild;
    const thanks = () => { box().outerHTML = `<div class="pr-card pr-fcard" role="dialog" aria-modal="true" aria-labelledby="pr-fttl"><h2 id="pr-fttl" class="pr-fh" tabindex="-1">${ico('check', 22)}Thanks! Your teacher will get your report.</h2><p class="m0">${navigator.onLine === false ? 'It sends as soon as this device is back online. ' : ''}Go back to the problem whenever you’re ready.</p><div class="pr-acts"><button class="pr-btn pr-go" type="button" data-fx="close">Back to the problem</button></div></div>`; const b = FL.querySelector('[data-fx=close]'); if (b) b.focus(); };
    const copyView = (r, offline) => { const txt = flagText(r);
      box().outerHTML = `<div class="pr-card pr-fcard" role="dialog" aria-modal="true" aria-labelledby="pr-fttl"><h2 id="pr-fttl" tabindex="-1">Send this report to your teacher</h2><p class="m0">${offline ? 'This device couldn’t reach your teacher’s sheet just now, so send the report yourself. ' : ''}Copy it, then send it to your teacher, for example as a private comment on the assignment in Google Classroom.</p><textarea class="pr-in pr-ftext" readonly rows="8" aria-label="Your report">${esc(txt)}</textarea><div class="pr-acts"><button class="pr-btn pr-go" type="button" data-fx="copy">Copy the report</button><button class="pr-btn" type="button" data-fx="close">Done</button></div></div>`;
      const b = FL.querySelector('[data-fx=copy]'); b.focus();
      b.onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(txt); ok = true; } catch { const ta = FL.querySelector('.pr-ftext'); ta.select(); try { ok = document.execCommand('copy'); } catch {} } b.textContent = ok ? 'Copied ✓' : 'Select the text and copy it'; if (ok) mark(); }; };
    FL.addEventListener('click', e => { if (e.target === FL || e.target.closest('[data-fx=close]')) closeFlag(); });
    FL.addEventListener('keydown', e => {
      if (e.key === 'Escape'){ e.preventDefault(); closeFlag(); return; }
      if (e.key === 'Tab'){ const fs = [...FL.querySelectorAll('button, input, textarea')].filter(x => !x.disabled && x.offsetParent); if (!fs.length) return; const a0 = fs[0], z = fs[fs.length - 1];
        if (e.shiftKey && document.activeElement === a0){ e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z){ e.preventDefault(); a0.focus(); } } });
    let busy = false;
    FL.querySelector('form').addEventListener('submit', async e => { e.preventDefault(); if (busy) return;
      const fm = e.target, w = (fm.querySelector('[name=pr-fw]:checked') || {}).value, err = fm.querySelector('.pr-ferr');
      if (!w){ err.textContent = 'Pick where the mistake is: in the problem, or in the answer or solution.'; fm.querySelector('[name=pr-fw]').focus(); return; }
      const r = {id:Math.random().toString(36).slice(2, 10), u:RT, ti:String(data.title || '').slice(0, 120), q:String(c.q.id), t:String(c.q.title || '').slice(0, 120), w, n:fm.querySelector('.pr-fnote').value.trim().slice(0, 500), x:pgFlagNums(c.inst).slice(0, 400), a:ans.slice(0, 300), o:how, nm:'', v:ver};
      busy = true; const sb = fm.querySelector('[type=submit]'); sb.disabled = true; if (RT) sb.textContent = 'Sending…';
      const v = RT ? await sheetVersion() : 0;
      if (!FL) return;
      if (v >= 2){ const q = rget(FQ, []); (Array.isArray(q) ? q : []).push(r); try { localStorage.setItem(FQ, JSON.stringify((Array.isArray(q) ? q : [r]).slice(-50))); } catch {} mark(); flagFlush(); thanks(); }
      else copyView(r, !!RT && !v);
    });
    const first = FL.querySelector('[name=pr-fw]'); if (first) first.focus();
  }
  // a page the study hub closed stops counting time (its root is gone), so it never writes over a newer copy of the same set
  const tick = setInterval(() => { if (!root.isConnected){ clearInterval(tick); return; } if (!document.hidden && Date.now() - lastAct < 120000 && !st.completedAt){ st.time = (st.time || 0) + 10000; save(); } }, 10000);
  function complete(){
    if (!A || st.completedAt || goalDone() < goalN()) return false;
    st.completedAt = new Date().toISOString(); st.certX = O.v >= 2 ? `s${st.skips || 0}f${st.flags || 0}` : ''; st.code = st.name ? rptCode() : ''; save(); view = 'cert'; return true;
  }
  // the report code, from the name the student types for the report (it stays on this device)
  const rptCode = () => pgRptCode(data.id, A.key, st.name || '', dayNum(st.completedAt), st.wid, st.certX || '');
  function certStats(){
    const tp = topics.filter(t => st.topics[t].done).length, pct = st.solved ? Math.round(st.first / st.solved * 100) : 0;
    return [`${st.solved} problem${st.solved === 1 ? '' : 's'} solved`, `${pct}% right on the first try`, ALL ? `all ${items.length} problems solved` : MAST && (A && A.goal !== 'count' || tp) ? `${tp} of ${topics.length} topic${topics.length === 1 ? '' : 's'} mastered` : '', `${mins()} minute${mins() === 1 ? '' : 's'} of practice`, O.v >= 2 ? `${st.skips || 0} skipped` : '', O.v >= 2 && st.flags ? `${st.flags} answer${st.flags === 1 ? '' : 's'} matched copied numbers` : ''].filter(Boolean);
  }
  const shortDay = d => new Date(d + 'T12:00').toLocaleDateString(undefined, {month:'long', day:'numeric'});
  const rptData = () => ({title:data.title || 'Practice', course:A && ownCourse(A.course) || '', name:st.name || '', finished:'Finished ' + fmtWhen(st.completedAt), due:A && A.due ? (late() ? `after the due date (${shortDay(A.due)})` : `on time, due ${shortDay(A.due)}`) : '', stats:certStats(), code:st.code || '', rows:Array.isArray(st.wk) ? st.wk : [],
    file:`Work report - ${(data.title || 'Practice').replace(/[^\w\- ]+/g, '')} - ${(st.name || 'Student').replace(/[^\w\- ]+/g, '')}`});
  function certHTML(){
    // the name goes only on the printed report; once the report has a code, the name can't change
    if (!st.name || !st.code) return `<main class="pr-card pr-cert-card"><div class="pr-confetti" aria-hidden="true">🎉</div><h2 class="pr-cert-h">Assignment complete!</h2>
      <form class="pr-name" data-f="rptname"><label for="pr-rn"><b>Your name for your work report</b> <span class="pr-sm">First and last name, as in Google Classroom. It is printed on the report and stays on this device. Check the spelling: it can’t be changed later.</span></label><input class="pr-in" id="pr-rn" autocomplete="name" required maxlength="60" placeholder="First and last name" value="${esc(st.name || '')}"><p class="pr-warn m0" id="pr-rnerr" role="alert"></p><button class="pr-btn pr-go" type="submit">Make my work report</button></form></main>`;
    return `<main class="pr-card pr-cert-card"><h2 class="pr-cert-h">Assignment complete!</h2><p class="pr-cert-p">Nice work, ${esc(st.name)}. Print your work report or save it as a PDF, and turn it in on Google Classroom.</p>
      <div class="pr-acts pr-center"><button class="pr-btn pr-go" data-a="printcert">Print or save as PDF</button><button class="pr-btn" data-a="keep">Keep practicing</button></div>
      <ol class="pr-steps"><li>Click <b>Print or save as PDF</b>. To get a file, pick <b>Save as PDF</b> as the printer.</li><li>In Google Classroom, open the assignment, click <b>Add or create</b> › <b>File</b>, and pick the PDF.</li><li>Click <b>Turn in</b>.</li></ol>
      <div class="pr-rpt">${pgRptBody(rptData())}</div></main>`;
  }
  const save = () => { try { st.sig = sigOf(st); localStorage.setItem(KEY, JSON.stringify(st)); const m = sticky(); localStorage.setItem(MAXK, JSON.stringify({s:Math.max(m.s || 0, st.skips || 0), f:Math.max(m.f || 0, st.flags || 0)})); } catch {} if (LIVE) try { liveSend(); } catch {} };
  const cfg = {g:data.g, courseLevel:data.level || '', boxes:[], vis:{}, layout:{}, preview:Object.assign({font:'Crimson Pro', accent:'cobalt'}, data.preview || {}, {scale:100, contrast:false})};
  const seed = () => (Math.random() * 4294967296) >>> 0;
  let cur = null, pick = st.pick || '', lastId = '';
  // Group study: everyone who types the same group code gets the same problems, in the same order, with the same numbers.
  // Group problems are for working together, so they never count toward mastery, skips or the certificate.
  const GROUP_OK = data.group !== false;
  if (GROUP_OK && HUB.group) st.mode = 'group'; // the study hub's "Study with a group" opens straight in group mode
  const gNorm = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
  const G = () => GROUP_OK && st.mode === 'group' && !!st.gcode;
  const gRec = () => { st.groups = st.groups || {}; return st.groups[st.gcode] || (st.groups[st.gcode] = {k:0, marks:{}}); };
  const gSeed = (k, x) => seedHash(`${data.id}|${st.gcode}|${k}${x ? '|' + x : ''}`) >>> 0;
  let gOrd = null, gOrdFor = '';
  const gQ = k => { if (gOrdFor !== st.gcode){ const r = mulberry32(seedHash('order|' + data.id + '|' + st.gcode)), a = items.map((_, i) => i); if (O.order !== 'seq') for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } gOrd = a; gOrdFor = st.gcode; } return items[gOrd[k % items.length]]; };
  const tStat = q => G() ? (cur.gT || (cur.gT = {streak:0, done:true, right:0, tried:0})) : st.topics[q.topic || 'General'];
  function gOpen(k, quiet){
    const R = gRec(); k = Math.max(0, Math.floor(+k || 0)); R.k = k; save();
    const q = gQ(k); cur = {q, sd:gSeed(k), inst:mk(q, gSeed(k)), tries:0, missed:false, solved:false, shown:false, out:false, hint:false, example:null, feedback:'', vals:null, gk:k};
    render(); if (quiet) return; window.scrollTo(0, 0); const f = firstField(); if (f) f.focus({preventScroll:true});
  }
  function gMark(v){ const R = gRec(); if (cur && cur.gk != null && R.marks[cur.gk] !== 'ok') R.marks[cur.gk] = v; save(); }
  function gAfter(){
    if (cur.solved){ gMark('ok'); cur.feedback = '<span class="pr-ok">✓ Correct!</span> Make sure everyone in your group has it too, then go on together.'; return; }
    if (cur.shown){ gMark('shown'); cur.feedback += ' Talk it through with your group before you go on.'; return; }
    if (cur.missed) cur.feedback += ` <span class="pr-gtip">${cur.inst.type === 'numerical' ? 'Compare your work with your group, and find the first step where your answers split.' : 'Talk it over with your group: each person says why they picked their answer.'}</span>`;
  }
  function gMode(m){
    if (m === 'group'){ if (st.mode === 'group') return; st.mode = 'group'; save(); if (st.gcode) gOpen(gRec().k); else { cur = null; render(); const i = $('#pr-gc'); if (i) i.focus(); } return; }
    if (st.mode !== 'group') return; st.mode = ''; save(); openSolo(); render();
  }
  // Group roles: on each problem everyone has a job, and the jobs move on one place for the next problem, so each person does each one.
  // st.gsz: people in the group (2 to 4). st.gme: which person this device is (0: the whole group shares this device).
  const G_ROLES = {2:[['Reader and checker', 'Read the problem out loud and say what it asks for. Before anyone presses Check, make sure the fingerprints match.'], ['Solver', 'Talk through the solution while everyone works. Say which idea you use.']],
    3:[['Reader', 'Read the problem out loud. Say what it asks for and what is given, with units.'], ['Solver', 'Talk through the solution while everyone works. Say which idea you use.'], ['Checker', 'Check units, signs and sig figs. Make sure everyone’s fingerprint matches before anyone presses Check.']]};
  G_ROLES[4] = G_ROLES[3].concat([['Questioner', 'At each step, ask “How do we know?” until the group can say why.']]);
  const gSz = () => [2, 3, 4].includes(+st.gsz) ? +st.gsz : 3, gMe = () => Math.max(0, Math.min(gSz(), Math.floor(+st.gme || 0)));
  const gRoleOf = (p, k) => G_ROLES[gSz()][(p - 1 + Math.max(0, +k || 0)) % gSz()];
  function gRolesHTML(k){
    const n = gSz(), me = gMe(), ps = Array.from({length:n}, (_, i) => i + 1);
    if (!me) return `<div class="pr-groles" role="note"><p class="m0"><b>Roles for this problem</b></p><ul class="pr-grl">${ps.map(p => { const [r, d] = gRoleOf(p, k); return `<li><b>Person ${p}: ${esc(r)}.</b> ${esc(d)}</li>`; }).join('')}</ul><p class="pr-sm m0">Roles move on one place for each problem.</p></div>`;
    const [r, d] = gRoleOf(me, k);
    return `<div class="pr-groles" role="note"><p class="m0"><b>You are the ${esc(r.toLowerCase())}</b> (person ${me}). ${esc(d)}</p><p class="pr-sm m0">${ps.filter(p => p !== me).map(p => `Person ${p}: ${esc(gRoleOf(p, k)[0].toLowerCase())}`).join(' · ')}. Roles move on one place for each problem.</p></div>`;
  }
  // Answer fingerprints: before anyone presses Check, each person shows a fingerprint of their answer: 3 colored shapes, a hash of the answer
  // (numbers to 2 significant figures) with the group code and problem. The same answer gives the same fingerprint on every device, so a
  // group can see whether they agree without showing the answer, and a fingerprint can't be looked up to get the answer.
  const FP_SH = [['●', 'circle'], ['▲', 'triangle'], ['■', 'square'], ['◆', 'diamond'], ['★', 'star'], ['✚', 'cross']];
  const FP_CO = [['#d62728', 'red'], ['#1f5fc4', 'blue'], ['#23893a', 'green'], ['#c96a00', 'orange'], ['#7b3fb5', 'purple'], ['#222', 'black']];
  function gAnswer(){
    const f = $('.pr-form'); if (!f) return null; const out = []; let any = false;
    $$('.pr-in[data-i]', f).forEach(x => { const v = String(x.value || '').trim().replace(/\s+/g, ' '), n = /\d/.test(v) ? parseNum(v) : NaN; if (v) any = true;
      out.push(x.dataset.i + ':' + (v && isFinite(n) ? String(+n.toPrecision(2)) : v.toLowerCase())); });
    $$('input[name^="pr-o"]', f).forEach(x => { if (x.checked){ any = true; out.push(x.name + '=' + x.value); } });
    const rk = $$('.pr-rk', f).map(x => x.dataset.l).join(''); if (rk){ any = true; out.push('rk:' + rk); }
    return any ? out.join('|') : '';
  }
  const gPrint = (ans, k) => { let x = (seedHash(`fp|${data.id}|${st.gcode}|${k}|${ans}`) >>> 0) % 46656; const out = []; for (let i = 0; i < 3; i++){ const d = x % 36; x = Math.floor(x / 36); out.push([FP_SH[d % 6], FP_CO[Math.floor(d / 6)]]); } return out; };
  const gPrintTxt = fp => fp.map(([s, c]) => c[1] + ' ' + s[1]).join(', ');
  const gFpHTML = () => !cur || !cur.gfp ? '' : `<span class="pr-fp" role="img" aria-label="Your fingerprint: ${gPrintTxt(cur.gfp.fp)}">${cur.gfp.fp.map(([s, c]) => `<span style="color:${c[0]}">${s[0]}</span>`).join('')}</span><span class="pr-sm">${gPrintTxt(cur.gfp.fp)}</span>`;
  const gFpBox = () => `<div class="pr-gfp"><button type="button" class="pr-btn" data-a="gfp">Show my answer fingerprint</button><span class="pr-gfpo" role="status" aria-live="polite">${gFpHTML()}</span><p class="pr-sm m0">Compare fingerprints before anyone presses Check. The same fingerprint means the same answer (to 2 significant figures). Different ones? Talk it through first.</p></div>`;
  function gFpShow(){ const o = $('.pr-gfpo'), a = gAnswer(); if (!o) return; if (!a){ cur.gfp = null; o.innerHTML = '<span class="pr-warn">Enter your answer first.</span>'; return; } cur.gfp = {a, fp:gPrint(a, cur.gk)}; o.innerHTML = gFpHTML(); }
  // an answer changed after its fingerprint was shown: the old one no longer matches
  function gFpStale(){ if (!cur || !cur.gfp || !G()) return; const a = gAnswer(); if (a === cur.gfp.a) return; cur.gfp = null; const o = $('.pr-gfpo'); if (o) o.innerHTML = 'Your answer changed. Show the fingerprint again.'; }
  const gMakeCode = () => ['ORBIT', 'COMET', 'PRISM', 'NOVA', 'QUARK', 'LASER', 'ATOM', 'VOLT', 'FORCE', 'WAVE', 'PULSE', 'PHOTON', 'VECTOR', 'TORQUE', 'MAGNET', 'ROCKET'][Math.floor(Math.random() * 16)] + '-' + (10 + Math.floor(Math.random() * 90));
  // Joining a group: the code (with Make a new code right beside it), then two labeled choices side by side, then Join. Ids stay the same.
  const gJoinHTML = () => `<main class="pr-card"><form class="pr-name pr-gjoin" data-f="group"><p class="m0">Everyone in your group gets the same problems with the same numbers, in the same order. Work them out together and compare answers.</p>
    <div class="pr-gf"><label for="pr-gc"><b>Group code</b> <span class="pr-sm">Everyone types the same code on their own device.</span></label><div class="pr-gcrow"><input class="pr-in pr-gin" id="pr-gc" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24" placeholder="e.g. ORBIT-27" value="${esc(st.gshow || '')}"><button class="pr-btn" type="button" data-a="gnew">Make a new code</button></div></div>
    <div class="pr-gwho"><div class="pr-gf"><label for="pr-gsz"><b>People in your group</b></label><select class="pr-in pr-gpick" id="pr-gsz">${[2, 3, 4].map(n => `<option value="${n}"${n === gSz() ? ' selected' : ''}>${n}</option>`).join('')}</select></div><div class="pr-gf"><label for="pr-gme"><b>Who are you?</b></label><select class="pr-in pr-gpick" id="pr-gme">${[1, 2, 3, 4].map(n => `<option value="${n}"${n === gMe() ? ' selected' : ''}>Person ${n}</option>`).join('')}<option value="0"${gMe() ? '' : ' selected'}>We share this device</option></select></div></div>
    <p class="pr-sm m0">Each problem gives everyone a role (reader, solver, checker), and the roles move on for the next one. Everyone picks the same group size and a different person number.</p><p class="pr-warn m0" id="pr-gerr" role="alert"></p><div class="pr-acts"><button class="pr-btn pr-go" type="submit">Join the group</button></div>${A ? '<p class="pr-sm m0">Group problems are for studying together, so they don’t count toward your assignment. Switch back to <b>On my own</b> to work on it.</p>' : ''}</form></main>`;
  function gNavHTML(){
    const n = items.length, k = cur.gk, round = Math.floor(k / n), R = gRec();
    const opts = items.map((_, i) => { const kk = round * n + i, m = R.marks[kk]; return `<option value="${kk}"${kk === k ? ' selected' : ''}>${i + 1}${m === 'ok' ? ' ✓' : m === 'shown' ? ' (answer shown)' : ''}</option>`; }).join('');
    return `<div class="pr-gnav"><button class="pr-btn" type="button" data-a="gprev"${k === 0 ? ' disabled' : ''}>← Back</button><label class="pr-gsel"><span class="pr-gw">Problem</span> <select data-gk aria-label="Problem number">${opts}</select> of ${n}${round ? ` · round ${round + 1}, new numbers` : ''}</label><button class="pr-btn" type="button" data-a="gnext">Next →</button></div>`;
  }
  const strip = s => String(s).replace(/ \(±[^)]*\)/g, '');
  const mk = (q, sd) => { const it = instantiate(q, mulberry32(sd), cfg); it.num = ''; it.boxes = []; it.partBoxes = null; it.fillPage = false; it.blank = null; return it; };
  // leaving a problem before it is solved or its answer is shown uses up a skip
  const isOpen = () => cur && !cur.solved && !cur.shown;
  const multiPart = it => it && it.type === 'numerical' && (it.parts.length > 1 || it.parts.some(p => p.kind && p.kind !== 'calc'));
  const firstField = () => $$('.pr-form .pr-in, .pr-form input[type=radio]').find(x => !x.disabled);
  const partState = () => cur.pt || (cur.pt = cur.inst.parts.map(() => ({tries:0, ok:false, out:false, fb:'', v:''})));
  function trySkip(){
    if (G() || !isOpen()) return true;
    if (+O.skips < 0){ if (SET){ result(cur.q, 'k'); st.open = null; save(); } return true; }
    if (skipsLeft() <= 0){ cur.feedback = `<span class="pr-warn">${+O.skips === 0 ? 'Skipping is turned off for this set.' : 'You’ve used all your skips.'} Finish this problem to go on.</span>`; const fb = $('.pr-fb'); if (fb) fb.innerHTML = cur.feedback; return false; }
    st.skips = (st.skips || 0) + 1; st.topics[cur.q.topic || 'General'].streak = 0; st.open = null; if (SET) result(cur.q, 'k'); save(); return true;
  }
  function next(sameQ){
    if (G()) return gOpen(cur && cur.gk != null ? cur.gk + 1 : gRec().k);
    if (cur && (cur.shown || cur.missed) && !cur.solved) owe('miss');
    if (speaking && TTS){ speechSynthesis.cancel(); speaking = false; }
    let q = sameQ && cur ? cur.q : null;
    if (!q && O.redo && !SET && st.owe){ const ow = Object.keys(st.owe).filter(id => st.owe[id] > 0 && byId(id) && id !== (cur && cur.q.id)); st.oweTick = (st.oweTick || 0) + 1; if (ow.length && st.oweTick % 2 === 0) q = byId(ow[0]); }
    // in order (a hub set that unlocks one question at a time): the first problem not solved yet, until all are
    if (!q && O.order === 'lock'){ const nx = items.find(x => !isSolved(x.id)); if (nx) q = nx; }
    if (!q && DECK && !(ALL && st.completedAt)){
      const d = deck(), want = id => byId(id) && (SET ? !isWorked(id) : !isSolved(id)), inPick = id => !pick || qTopic(byId(id)) === pick;
      const i0 = d.indexOf(st.atId), order = d.slice(i0 + 1).concat(d.slice(0, i0 + 1)), now = cur && cur.q.id;
      let id = order.find(x => want(x) && inPick(x) && x !== now) || order.find(x => want(x) && inPick(x));
      if (!id && pick){ pick = ''; st.pick = ''; id = order.find(x => want(x) && x !== now) || order.find(want); }
      if (!id){ cur = null; st.open = null; save(); if (SET){ view = 'done'; render(); window.scrollTo(0, 0); } else render(); return; }
      q = byId(id); st.atId = id;
    }
    if (!q){
      const open = topics.filter(t => !st.topics[t].done), from = pick ? [pick] : (open.length ? open : topics);
      let pool = items.filter(x => from.includes(x.topic || 'General'));
      if (!MAST){ const fresh = pool.filter(x => !isSolved(x.id)); if (fresh.length) pool = fresh; }
      if (O.order === 'seq'){ st.seq = st.seq || 0; const list = pool.length ? pool : items; q = list[st.seq % list.length]; st.seq++; save(); }
      else { if (pool.length > 1) pool = pool.filter(x => x.id !== lastId); q = pool[Math.floor(Math.random() * pool.length)]; }
    }
    if (!q) return;
    let sd = seed(), inst = mk(q, sd);
    if (typeof HUB.newNums === 'function') for (let k = 0; k < 15; k++){ let ok = true; try { ok = HUB.newNums(q.id, numKey(inst)); } catch {} if (ok) break; sd = seed(); inst = mk(q, sd); }
    lastId = q.id; cur = {q, sd, inst, tries:0, missed:false, solved:false, shown:false, out:false, hint:false, example:null, feedback:'', vals:null};
    st.open = {id:q.id, seed:sd, tries:0}; save();
    render(); const f = firstField(); if (f) f.focus();
  }
  function deck(){
    const ids = items.map(q => q.id);
    if (!Array.isArray(st.deck) || st.deck.length !== ids.length || ids.some(x => !st.deck.includes(x))){ const d = ids.slice(); if (O.order !== 'seq') for (let i = d.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } st.deck = d; st.atId = ''; save(); }
    return st.deck;
  }
  // Browse: every problem in the set, to scroll or search for a specific one to practice
  const TYPE_STU = {numerical:'Calculation', 'multiple-choice':'Multiple choice', 'multi-select':'Choose all that apply', 'true-false':'True or false', 'fill-blank':'Fill in the blank', ranking:'Ranking', matching:'Matching', 'label-diagram':'Label a diagram', 'short-answer':'Short answer'};
  const SUPM = {0:'⁰', 1:'¹', 2:'²', 3:'³', 4:'⁴', 5:'⁵', 6:'⁶', 7:'⁷', 8:'⁸', 9:'⁹', '-':'⁻', '−':'⁻', '+':'⁺', '∘':'°', '°':'°'}, SUBM = {0:'₀', 1:'₁', 2:'₂', 3:'₃', 4:'₄', 5:'₅', 6:'₆', 7:'₇', 8:'₈', 9:'₉'};
  const SNIP = new Map();
  function snipText(html, max){
    const d = document.createElement('div'); d.innerHTML = html || '';
    d.querySelectorAll('svg, script, style, img, figure, table, .sr-only').forEach(x => x.remove());
    d.querySelectorAll('.blank').forEach(x => { x.textContent = ' ___ '; });
    d.querySelectorAll('sup').forEach(x => { const t = x.textContent.trim(); x.textContent = t && [...t].every(c => SUPM[c]) ? [...t].map(c => SUPM[c]).join('') : '^' + t; });
    d.querySelectorAll('sub').forEach(x => { const t = x.textContent.trim(); if (t && [...t].every(c => SUBM[c])) x.textContent = [...t].map(c => SUBM[c]).join(''); });
    d.querySelectorAll('br, p, div, li').forEach(x => x.before(' '));
    let t = d.textContent.replace(/\s+/g, ' ').trim();
    if (t.length > max) t = t.slice(0, max).replace(/\s+\S*$/, '') + '…';
    return t;
  }
  // a short preview of each problem, with sample numbers (the real ones are new each time it opens)
  const snipOf = q => { if (!SNIP.has(q.id)){ let t = ''; try { const it = mk(q, seedHash('list|' + q.id) >>> 0); t = snipText(it.stemHtml, 190) || snipText(((it.parts || [])[0] || {}).promptHtml, 190); } catch {} SNIP.set(q.id, t); } return SNIP.get(q.id); };
  const canBrowse = () => items.length > 1 && !HUB.noChips && O.order !== 'lock' && view !== 'cert' && !NONAME() && !(GROUP_OK && st.mode === 'group' && !st.gcode);
  const lockOut = () => !G() && isOpen() && +O.skips >= 0 && skipsLeft() <= 0;
  const BADGE = {f:['ok', '✓ Right on the first try'], r:['ok', '✓ Right'], g:['ok', '✓ Solved together'], s:['sh', 'Answer shown'], k:['sk', 'Skipped']};
  let BR = null, brFilter = 'all', brQuery = '';
  function brRows(){
    const n = items.length;
    if (G()){ gQ(0); const round = cur && cur.gk != null ? Math.floor(cur.gk / n) : 0, R = gRec();
      return gOrd.map((ix, i) => { const k = round * n + i, m = R.marks[k]; return {q:items[ix], num:i + 1, k, st:m === 'ok' ? 'g' : m === 'shown' ? 's' : '', on:!!cur && cur.gk === k}; }); }
    return topics.flatMap(t => items.filter(q => qTopic(q) === t)).map((q, i) => ({q, num:i + 1, st:PS()[q.id] || '', on:!!cur && cur.q.id === q.id}));
  }
  function brNote(){
    const out = [];
    if (G()) out.push('Pick the same problem as everyone in your group.');
    else if (isOpen()){
      if (+O.skips < 0){ if (SET) out.push('If you leave the problem you’re on before you finish it, it’s marked skipped. You can come back to it later.'); }
      else if (skipsLeft() > 0) out.push(`Opening a different problem before you finish the one you’re on uses a skip. You have ${skipsLeft()} left.`);
      else out.push(`<b>Finish the problem you’re on before you open another one.</b> ${+O.skips === 0 ? 'Skipping is turned off for this set.' : 'You’ve used all your skips.'}`);
    }
    out.push('Each problem gets new numbers when you open it.');
    return out.join(' ');
  }
  function brChipsHTML(){
    if (G()) return '';
    const todo = items.filter(q => !PS()[q.id]).length, redo = items.filter(q => /^[sk]$/.test(PS()[q.id] || '')).length;
    if (brFilter === 'redo' && !redo || brFilter === 'todo' && !todo) brFilter = 'all';
    if (todo === items.length) return '';
    const c = (k, l, n) => `<button type="button" class="pr-chip" data-bf="${k}" aria-pressed="${brFilter === k}">${l} <span class="pr-sm">${n}</span></button>`;
    return `<div class="pr-chips pr-bf" role="group" aria-label="Show">${c('all', 'All', items.length)}${todo ? c('todo', 'Not done yet', todo) : ''}${redo ? c('redo', 'Missed or skipped', redo) : ''}</div>`;
  }
  const fold = t => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function brListHTML(){
    const rows = brRows(), words = fold(brQuery).split(/\s+/).filter(Boolean), lock = lockOut();
    const hit = r => { if (!G()){ if (brFilter === 'todo' && r.st) return false; if (brFilter === 'redo' && !/^[sk]$/.test(r.st)) return false; }
      if (!words.length) return true; const hay = fold(`${snipOf(r.q)} ${qTopic(r.q)} ${TYPE_STU[r.q.type] || ''} ${r.num}`); return words.every(w => hay.includes(w)); };
    const row = r => { const b = BADGE[r.st], dis = lock && !r.on, sn = snipOf(r.q);
      return `<li><button type="button" class="pr-bi${r.on ? ' on' : ''}" data-bq="${esc(r.q.id)}"${r.k != null ? ` data-bk="${r.k}"` : ''}${dis ? ' aria-disabled="true"' : ''}${r.on ? ' aria-current="true"' : ''}><span class="pr-bn">${r.num}</span><span class="pr-bt"><span class="pr-bx">${esc(sn || TYPE_STU[r.q.type] || 'Problem')}</span><span class="pr-bm">${esc(TYPE_STU[r.q.type] || '')}${G() && topics.length > 1 ? ' · ' + esc(qTopic(r.q)) : ''}</span></span><span class="pr-bb">${r.on ? '<span class="pr-bs on">You’re on this one</span>' : ''}${b ? `<span class="pr-bs ${b[0]}">${b[1]}</span>` : ''}</span></button></li>`; };
    const shown = rows.filter(hit);
    if (!shown.length) return `<p class="pr-bempty">${words.length ? `No problems match “${esc(brQuery.trim())}”.` : brFilter === 'todo' ? 'You’ve done every problem.' : 'Nothing to redo. Nice work!'}</p>`;
    if (G() || topics.length < 2) return `<ul class="pr-bl">${shown.map(row).join('')}</ul>`;
    return topics.map(t => { const rs = shown.filter(r => qTopic(r.q) === t); if (!rs.length) return ''; const P = tProg(t);
      return `<section class="pr-bsec" aria-label="${esc(t)}"><h3 class="pr-bh3"><span>${esc(t)}</span><span class="pr-sm">${SET ? P.w : P.ok} of ${P.n} ${SET ? 'done' : 'solved'}</span></h3><ul class="pr-bl">${rs.map(row).join('')}</ul></section>`; }).join('');
  }
  function closeBrowse(picked){
    if (!BR) return; BR.remove(); BR = null; root.inert = false; document.documentElement.classList.remove('pr-lock');
    if (!picked){ const b = $('.pr-browse') || $('[data-a=browse]'); if (b) b.focus(); }
  }
  // open one problem chosen from the list, with new numbers
  function openQ(q){
    if (/^[sk]$/.test(PS()[q.id] || '')){ st.re = st.re || {}; st.re[q.id] = 1; }
    const sd = seed(); lastId = q.id; if (DECK) st.atId = q.id;
    cur = {q, sd, inst:mk(q, sd), tries:0, missed:false, solved:false, shown:false, out:false, hint:false, example:null, feedback:'', vals:null};
    st.open = {id:q.id, seed:sd, tries:0}; save(); render(); window.scrollTo(0, 0); const f = firstField(); if (f) f.focus({preventScroll:true});
  }
  function openBrowse(){
    if (BR || !canBrowse()) return;
    BR = document.createElement('div'); BR.className = 'pr-modal pr-bmodal';
    BR.innerHTML = `<div class="pr-card pr-bcard" role="dialog" aria-modal="true" aria-labelledby="pr-bttl"><div class="pr-bhead"><h2 id="pr-bttl" tabindex="-1">All problems <span class="pr-bcount">${items.length}</span></h2><button type="button" class="pr-bclose" data-bx="close" aria-label="Close the list" title="Close">✕</button></div>
      <input class="pr-in pr-bq" type="search" placeholder="Search the problems" aria-label="Search the problems" autocomplete="off" spellcheck="false" value="${esc(brQuery)}">
      ${brChipsHTML()}<p class="pr-sm m0 pr-bnote" role="note">${brNote()}</p>
      <div class="pr-bscroll">${brListHTML()}</div></div>`;
    document.body.appendChild(BR); root.inert = true; document.documentElement.classList.add('pr-lock');
    const box = BR.firstElementChild, list = () => BR.querySelector('.pr-bscroll');
    const refresh = () => { const bf = BR.querySelector('.pr-bf'), nc = brChipsHTML(); if (bf) bf.outerHTML = nc || ''; list().innerHTML = brListHTML(); };
    BR.addEventListener('click', e => {
      if (e.target === BR || e.target.closest('[data-bx=close]')){ closeBrowse(); return; }
      const f = e.target.closest('[data-bf]'); if (f){ brFilter = f.dataset.bf; refresh(); const nf = BR.querySelector(`[data-bf="${brFilter}"]`); if (nf) nf.focus(); return; }
      const b = e.target.closest('[data-bq]'); if (!b) return;
      const q = byId(b.dataset.bq); if (!q) return;
      if (G()){ closeBrowse(true); gOpen(+b.dataset.bk); return; }
      if (cur && cur.q.id === q.id && isOpen()){ closeBrowse(true); if (view){ view = ''; render(); } const f1 = firstField(); if (f1) f1.focus(); return; }
      if (b.getAttribute('aria-disabled') === 'true'){ const nt = BR.querySelector('.pr-bnote'); if (nt){ nt.classList.remove('pr-flash'); void nt.offsetWidth; nt.classList.add('pr-flash'); } return; }
      if (!trySkip()) return;
      closeBrowse(true); view = ''; openQ(q);
    });
    BR.querySelector('.pr-bq').addEventListener('input', e => { brQuery = e.target.value; list().innerHTML = brListHTML(); list().scrollTop = 0; });
    BR.addEventListener('keydown', e => {
      if (e.key === 'Escape'){ e.preventDefault(); if (e.target.classList.contains('pr-bq') && e.target.value){ e.target.value = ''; brQuery = ''; list().innerHTML = brListHTML(); return; } closeBrowse(); return; }
      if (e.key === 'Tab'){ const fs = [...box.querySelectorAll('button, input')].filter(x => !x.disabled && x.offsetParent); if (!fs.length) return; const a0 = fs[0], z = fs[fs.length - 1];
        if (e.shiftKey && document.activeElement === a0){ e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z){ e.preventDefault(); a0.focus(); } } });
    const on = BR.querySelector('.pr-bi.on');
    if (on){ on.scrollIntoView({block:'center'}); on.focus({preventScroll:true}); } else BR.querySelector('#pr-bttl').focus();
  }
  // Reading tools: read the problem aloud, change the text size, open the equation sheet
  const TTS = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined', EQK0 = Array.isArray(data.rk) ? data.rk.filter(k => typeof REF_BLOCKS !== 'undefined' && REF_BLOCKS[k]) : [];
  // the equation sheet: the sheet for the student's course (from their period), else the set's course, else one that fits the topics
  const eqSheet = () => { const rs = data.rs && typeof data.rs === 'object' ? data.rs : null, k = rs && (data.pc && st.per != null && data.pc[st.per] || data.rd), c = k && rs[k];
    const own = b => typeof REF_BLOCKS !== 'undefined' && REF_BLOCKS[b] ? [{title:REF_BLOCKS[b].title, lines:REF_BLOCKS[b].lines}] : [];
    const offOf = b => c.o && Array.isArray(c.o[b]) ? c.o[b].map(String) : [], trim = (b, x) => x.map(o => Object.assign({}, o, {lines:o.lines.filter(l => !offOf(b).includes(String(l).trim()))})).filter(o => o.lines.length);
    if (c) return (Array.isArray(c.b) ? c.b.flatMap(b => trim(b, own(b))) : []).concat(Array.isArray(c.x) && Array.isArray(c.x[1]) ? [{title:String(c.x[0] || 'More equations'), lines:c.x[1].map(String)}] : []);
    return EQK0.flatMap(own); };
  let speaking = false, eqOpen = false;
  const zoomOf = () => { try { return Math.max(0.85, Math.min(1.6, +localStorage.getItem('physgen-pr-z') || 1)); } catch { return 1; } };
  const zoomSet = z => { try { localStorage.setItem('physgen-pr-z', String(z)); } catch {} root.style.setProperty('--prz', String(z)); };
  root.style.setProperty('--prz', String(zoomOf()));
  // Concept notes and videos: the problem's topics (sent with a practice file, else worked out from the built-in tags), the unit's topics,
  // and the teacher's own notes (data.cx). O.cx and O.vids turn them off for a set.
  const cxTopics = q => { const T = data.qt && data.qt[q.id]; if (Array.isArray(T)) return T; try { return typeof qTopics === 'function' ? qTopics(q) : []; } catch { return []; } };
  const cxUnit = u => { const T = data.ut && data.ut[u]; if (Array.isArray(T)) return T; try { return typeof builtinUnitTopics === 'function' ? builtinUnitTopics()[u] || [] : []; } catch { return []; } };
  const cxHas = q => O.cx !== false && cxTopics(q).concat(cxUnit(q.topic || 'General')).some(t => pgConceptOf(t, data.cx));
  const vidsOf = (q, on) => O.vids === false ? [] : pgVideos(q, on);
  function toolsHTML(){
    const EQ = eqSheet();
    return `<div class="pr-tools" role="toolbar" aria-label="Reading tools">${TTS ? `<button type="button" class="pr-tool" data-a="speak" aria-pressed="${speaking}">${speaking ? 'Stop reading' : 'Read aloud'}</button>` : ''}<span class="pr-tgrp" role="group" aria-label="Text size"><button type="button" class="pr-tool" data-a="zout" aria-label="A− smaller text">A−</button><button type="button" class="pr-tool" data-a="zin" aria-label="A+ bigger text">A+</button></span>${cur ? `<button type="button" class="pr-tool" data-a="sketch" aria-expanded="${!!(cur && cur.skOpen)}">Sketch pad</button>` : ''}${EQ.length ? `<button type="button" class="pr-tool" data-a="eqs" aria-expanded="${eqOpen}" aria-controls="pr-eqs">Equation sheet</button>` : ''}${cur && cxHas(cur.q) ? '<button type="button" class="pr-tool" data-a="cx" aria-haspopup="dialog">Concept notes</button>' : ''}</div>${EQ.length && eqOpen ? `<div class="pr-eqs" id="pr-eqs">${EQ.map(b => `<div class="pr-eqb"><h4>${esc(b.title)}</h4><ul>${b.lines.map(l => `<li>${typeof refLineHTML === 'function' ? refLineHTML(gText(l, gOf(cfg))) : refLine(gText(l, gOf(cfg)))}</li>`).join('')}</ul></div>`).join('')}</div>` : ''}`;
  }
  function speak(){
    if (!TTS) return; if (speaking){ speechSynthesis.cancel(); speaking = false; render(); return; }
    const p = $('.pr-paper'); if (!p) return; const c = p.cloneNode(true); c.querySelectorAll('svg, .rank-boxes, .lbl-ans, .salines').forEach(x => x.remove());
    let t = (c.innerText || c.textContent || '').replace(/\s+/g, ' ').replace(/Δ/g, 'change in ').replace(/²/g, ' squared').replace(/³/g, ' cubed').replace(/√/g, 'square root of ').replace(/θ/g, 'theta').replace(/μ/g, 'mu').replace(/m\/s/g, 'meters per second').replace(/ kg\b/g, ' kilograms').replace(/ N\b/g, ' newtons').replace(/ J\b/g, ' joules').trim();
    if (cur && cur.inst.type === 'ranking' && cur.inst.items) t += '. ' + cur.inst.items.map(x => `${x.letter}: ${x.plain}`).join('. ');
    const u = new SpeechSynthesisUtterance(t); u.rate = 0.95; u.onend = u.onerror = () => { speaking = false; const b = $('[data-a=speak]'); if (b){ b.textContent = 'Read aloud'; b.setAttribute('aria-pressed', 'false'); } };
    speechSynthesis.cancel(); speechSynthesis.speak(u); speaking = true; const b = $('[data-a=speak]'); if (b){ b.textContent = 'Stop reading'; b.setAttribute('aria-pressed', 'true'); }
  }
  // Homework mode for a game: each problem is worth points (full on the first try, half after)
  const PTS = data.pts && typeof data.pts === 'object' ? data.pts : null;
  const score = () => PTS ? items.reduce((a, q) => { const v = PS()[q.id]; return a + (v === 'f' ? +PTS[q.id] || 0 : v === 'r' ? Math.round((+PTS[q.id] || 0) / 2) : 0); }, 0) : 0;
  const scoreMax = () => PTS ? items.reduce((a, q) => a + (+PTS[q.id] || 0), 0) : 0;
  // Sketch pad: draw a free body diagram or a graph by hand, then compare it with the key's diagram
  function sketchHTML(){
    if (!cur || !cur.skOpen) return '';
    const im = cur.inst.image, key = (cur.solved || cur.shown) && im && im.svgKey && im.svgKey !== im.svg;
    return `<div class="pr-sk"><div class="pr-sktools" role="toolbar" aria-label="Sketch tools"><button type="button" class="pr-tool" data-a="skmode" data-m="pen" aria-pressed="${(cur.skMode || 'pen') === 'pen'}">Pen</button><button type="button" class="pr-tool" data-a="skmode" data-m="arrow" aria-pressed="${cur.skMode === 'arrow'}">Arrow</button><button type="button" class="pr-tool" data-a="skmode" data-m="dot" aria-pressed="${cur.skMode === 'dot'}">Dot</button><span class="pr-skgap"></span><button type="button" class="pr-tool" data-a="skundo">Undo</button><button type="button" class="pr-tool" data-a="skclear">Clear</button></div><canvas class="pr-skc" width="1200" height="600" role="img" aria-label="Your sketch. Draw with a mouse, finger or pen."></canvas>${key ? `<div class="pr-skkey"><div class="pr-sub">Compare with the key</div>${im.svgKey}</div>` : `<p class="pr-sm m0">Draw with a mouse, finger or pen. ${im && im.svgKey && im.svgKey !== im.svg ? 'When you finish the problem, the key’s diagram shows here to compare.' : 'Your sketch stays with this problem until you go on.'}</p>`}</div>`;
  }
  function skDraw(){
    const c = $('.pr-skc'); if (!c) return; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#14161b';
    (cur.sk || []).forEach(s => { x.lineWidth = 5;
      if (s.m === 'dot'){ x.beginPath(); x.arc(s.p[0][0], s.p[0][1], 9, 0, Math.PI * 2); x.fill(); return; }
      x.beginPath(); s.p.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke();
      if (s.m === 'arrow' && s.p.length > 1){ const [a, b] = [s.p[0], s.p[s.p.length - 1]], ang = Math.atan2(b[1] - a[1], b[0] - a[0]); x.beginPath(); x.moveTo(b[0], b[1]); x.lineTo(b[0] - 22 * Math.cos(ang - 0.42), b[1] - 22 * Math.sin(ang - 0.42)); x.lineTo(b[0] - 22 * Math.cos(ang + 0.42), b[1] - 22 * Math.sin(ang + 0.42)); x.closePath(); x.fill(); } });
  }
  root.addEventListener('pointerdown', e => { const c = e.target.closest && e.target.closest('.pr-skc'); if (!c || !cur) return; e.preventDefault(); c.setPointerCapture(e.pointerId);
    const r = c.getBoundingClientRect(), at = ev => [(ev.clientX - r.left) * c.width / r.width, (ev.clientY - r.top) * c.height / r.height], m = cur.skMode || 'pen', s = {m, p:[at(e)]}; cur.sk = (cur.sk || []).concat([s]); skDraw();
    if (m === 'dot') return;
    const mv = ev => { if (m === 'arrow') s.p[1] = at(ev); else s.p.push(at(ev)); skDraw(); }, up = () => { c.removeEventListener('pointermove', mv); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up); if (m === 'arrow' && s.p.length < 2) cur.sk.pop(); skDraw(); };
    c.addEventListener('pointermove', mv); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); });
  // Two right after a miss: a missed problem comes back (every other problem) until it's right on the first try twice
  function owe(kind){ if (!O.redo || G() || !cur || cur.oweDone) return; cur.oweDone = true; st.owe = st.owe || {}; const id = cur.q.id;
    if (kind === 'miss') st.owe[id] = 2; else if (st.owe[id] > 0){ st.owe[id]--; if (!st.owe[id]) delete st.owe[id]; } }
  // Feedback for a right answer: a streak toward mastery on old links, plain progress on new ones
  function rightFeedback(T, firstTry){
    owe(cur.missed || !firstTry ? 'miss' : 'ok');
    if (PTS && !G()){ const v = +PTS[cur.q.id] || 0, got = firstTry ? v : Math.round(v / 2); setTimeout(() => { const fb = $('.pr-fb'); if (fb && got) fb.insertAdjacentHTML('beforeend', ` <b class="pr-pts">+${got} points</b>`); }, 0); }
    if (MAST){
      if (firstTry){ T.streak++; if (T.streak >= need && !T.done){ T.done = true; cur.feedback = `<span class="pr-ok">✓ Correct! You mastered ${esc(cur.q.topic || 'this topic')}.</span>`; } else cur.feedback = `<span class="pr-ok">✓ Correct!</span> ${T.done ? '' : `${T.streak} of ${need} in a row.`}`; }
      else { T.streak = Math.max(0, T.streak); cur.feedback = `<span class="pr-ok">✓ Correct!</span> Get the next one right on the first try to build your streak.`; }
      if (!firstTry && cur.hint && O.hintCost && T.streak === 0) cur.feedback += ' (You used a hint, so this one doesn’t count toward your streak.)';
      return;
    }
    cur.feedback = `<span class="pr-ok">✓ Correct!</span>${firstTry ? (cur.tries === 1 ? ' Right on the first try.' : '') : cur.hint && O.hintCost && cur.tries === 1 ? ' You used a hint, so it doesn’t count as right on the first try.' : ''}`;
  }
  // The end of a practice set: how it went, and what to do next
  function sumHTML(){
    const n = items.length, cnt = v => items.filter(q => PS()[q.id] === v).length, w = workedN(), f = cnt('f'), r = cnt('r'), sh = cnt('s'), k = cnt('k'), miss = sh + k, all = w >= n;
    const box = (v, l) => `<div class="pr-stat"><b>${v}</b> <span>${l}</span></div>`;
    return `<main class="pr-card pr-sum"><h2 class="pr-cert-h">${all ? `You finished all ${n} problem${n === 1 ? '' : 's'}!` : 'Here’s how you’re doing'}</h2>
      <p class="pr-cert-p">${all ? (miss ? `Nice work. Redo the ${miss} you ${k && sh ? 'missed or skipped' : k ? 'skipped' : 'missed'} to lock ${miss === 1 ? 'it' : 'them'} in.` : 'Every one done. Nice work!') : `You’ve done ${w} of ${n}. Your place is saved on this device, so you can come back any time.`}</p>
      ${PTS ? `<div class="pr-score"><b>${score()}</b> of ${scoreMax()} points</div>` : ''}<div class="pr-stats">${box(f, 'right on the first try')}${box(r, 'right after another try')}${box(sh, 'answer shown')}${box(k, 'skipped')}</div>
      ${topics.length > 1 ? `<table class="pr-tt"><thead><tr><th scope="col">Topic</th><th scope="col">Right</th><th scope="col">Done</th></tr></thead><tbody>${topics.map(t => { const P = tProg(t); return `<tr><th scope="row">${esc(t)}</th><td>${P.ok} of ${P.n}</td><td>${P.w} of ${P.n}</td></tr>`; }).join('')}</tbody></table>` : ''}
      <p class="pr-sm m0">${mins()} minute${mins() === 1 ? '' : 's'} of practice.</p>
      <div class="pr-acts pr-center">${all ? '' : '<button class="pr-btn pr-go" data-a="resume">Keep going</button>'}${miss ? `<button class="pr-btn${all ? ' pr-go' : ''}" data-a="redo">Redo the ${miss} I ${k && sh ? 'missed or skipped' : k ? 'skipped' : 'missed'}</button>` : ''}${items.length > 1 ? '<button class="pr-btn" data-a="browse" aria-haspopup="dialog">Pick a problem to practice</button>' : ''}<button class="pr-btn" data-a="again">Start over with new numbers</button></div></main>`;
  }
  // Hint: the teacher's hint on the question, or for a calculation, the equation to start from
  function hintFor(it){
    if (it.hintText) return it.hintText;
    if (it.type === 'numerical' && it.parts.length){ const done = i => cur && cur.pt ? !!(cur.pt[i] && (cur.pt[i].ok || cur.pt[i].out)) : !!(cur && cur.vals && (cur.vals.cls[i] || '').includes(' ok'));
      const p0 = it.parts.find((p, i) => p.kind === 'calc' && !done(i)) || (it.parts.every((p, i) => p.kind !== 'calc' || done(i)) ? null : it.parts.find(p => p.kind === 'calc'));
      if (p0) return `Start from this equation${it.parts.length > 1 ? ` for part (${esc(p0.label)})` : ''}: <span class="pr-eq">${exprHTML(p0.raw.expr)}</span>`;
      const c0 = it.parts.find((p, i) => p.kind === 'choice' && !done(i)), w = c0 ? c0.options.filter(o => !o.correct) : [];
      if (c0 && w.length > 1) return `For part (${esc(c0.label)}), you can rule out choice <b>${esc(w[(it.seed || 0) % w.length].letter)}</b>.`;
      if (it.parts.some((p, i) => p.kind === 'short' && !done(i))) return 'For a written answer, use the physics words from the question and give the reason, not just the result.';
      return ''; }
    if (it.type === 'multiple-choice'){ const w = it.options.filter(o => !o.correct); if (w.length > 1){ const o = w[(it.seed || 0) % w.length] || w[0]; return `You can rule out choice <b>${esc(o.letter)}</b>. Think about why it doesn't fit, then pick from the rest.`; } }
    if (it.type === 'multi-select'){ const n = it.options.filter(o => o.correct).length; return `There ${n === 1 ? 'is 1 correct choice' : 'are ' + n + ' correct choices'}. Check each one on its own.`; }
    if (it.type === 'true-false') return 'Read the statement word by word. A single word like "always", "never" or "only" can make it false.';
    if (it.type === 'ranking') return `Find the ${esc(it.rankEnds[0].toLowerCase())} one and the ${esc(it.rankEnds[1].toLowerCase())} one first, then place the rest between them.`;
    if (it.type === 'matching') return `Start with the match you’re surest of${it.right.length > it.left.length ? '. Not every choice gets used' : ', and cross it off'}.`;
    if (it.type === 'label-diagram' && it.labels.length) return 'First letter' + (it.labels.length > 1 ? 's' : '') + ': ' + it.labels.map(l => `(${l.n}) <b>${esc(String(l.term).trim().charAt(0).toUpperCase())}</b>`).join(', ');
    if (it.type === 'short-answer') return 'Use the physics words from the question, and give the reason, not just the result.';
    if (it.type === 'fill-blank' && it.blanks.length) return 'First letter' + (it.blanks.length > 1 ? 's' : '') + ': ' + it.blanks.map((b, i) => `(${i + 1}) <b>${esc(String(b).trim().charAt(0).toUpperCase())}</b>`).join(', ');
    return '';
  }
  // Ranking: the student's current order (letters), starting shuffled and never already right
  function rankOrder(it){
    if (cur && cur.inst === it && Array.isArray(cur.rk) && cur.rk.length === it.items.length) return cur.rk;
    let o = it.items.map(x => x.letter);
    if (o.length > 1 && scoreItem(it, o.join('')).state === 'right') o = o.slice(1).concat(o[0]);
    if (o.length > 2 && scoreItem(it, o.join('')).state === 'right') o = o.reverse();
    if (cur && cur.inst === it) cur.rk = o;
    return o;
  }
  function rankMove(L, d){ const o = cur.rk || rankOrder(cur.inst), i = o.indexOf(L), j = i + d; if (i < 0 || j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; cur.rk = o; snap(); render(); const b = $(`[data-a="${d < 0 ? 'rkup' : 'rkdn'}"][data-l="${L}"]`); (b && !b.disabled ? b : $(`.pr-rk[data-l="${L}"] .pr-rkbtn:not(:disabled)`) || firstField())?.focus(); }
  // Step check: the student writes the equation they'll use, in the problem's symbols, before the number
  function eqStepHTML(it){
    if (O.eqStep === false || !cur || cur.inst !== it || ldOK(it) || it.data || it.parts.length !== 1 || (it.parts[0].kind && it.parts[0].kind !== 'calc') || cur.solved || cur.shown) return '';
    const sy = eqSymbols(it).filter(x => x.n !== '__gv' || true).filter((x, k, a) => a.findIndex(y => y.n === x.n) === k);
    return `<details class="pr-eqstep"${cur.eqOpen ? ' open' : ''}><summary>Check my equation first</summary><p class="pr-sm m0">Write the equation you’ll use, with the problem’s symbols. I’ll check it before you plug in numbers.</p><div class="pr-eqrow"><input class="pr-eqin" aria-label="Your equation" autocomplete="off" spellcheck="false" placeholder="for example ${esc(sy.slice(0, 2).map(x => x.d).join(' · ') || 'v₀ + a t')}" value="${esc(cur.eqv || '')}"><button type="button" class="pr-btn" data-a="eqchk">Check equation</button></div><div class="pr-eqsy" aria-label="Insert a symbol">${sy.map(x => `<button type="button" class="pr-tool" data-a="eqins" data-s="${esc(x.d)}">${esc(x.d)}</button>`).join('')}${['²', '√', '½', 'sin', 'cos'].map(t => `<button type="button" class="pr-tool" data-a="eqins" data-s="${t === 'sin' || t === 'cos' ? t + ' ' : t}">${t}</button>`).join('')}</div><div class="pr-eqfb" role="status" aria-live="polite">${cur.eqfb || ''}</div></details>`;
  }
  function eqCheck(){
    const inp = $('.pr-eqin'); if (!inp) return; cur.eqv = inp.value; cur.eqOpen = true; const p = cur.inst.parts[0], r = eqStudent(inp.value, cur.inst, gOf(cfg));
    cur.eqfb = r.err ? `<span class="pr-warn">${esc(r.err)}</span>` : withinTol(p, r.v) ? '<span class="pr-ok">✓ That equation works.</span> Now plug in the numbers and solve.' : `<span class="pr-bad">That equation gives ${esc(fmtNum(r.v, 3, true))}${p.units ? ' ' + esc(p.units) : ''}, which isn’t the answer.</span> ${esc(autoSlip(cur.inst, 0, r.v) || 'Check which equation fits what the problem asks for.')}`;
    if (!r.err) cur.eqTries = (cur.eqTries || 0) + 1;
    const fb = $('.pr-eqfb'); if (fb) fb.innerHTML = cur.eqfb;
  }
  /* ---------- Help ladder: one step at a time, and each step asks the student to do something ----------
     1 pick the unknown, 2 enter the givens with units, 3 pick the big idea, 4 write an equation and see where it leads,
     5 check a middle number, 6 a worked example of the same problem with other numbers, 7 the solution (when tries run out).
     The ladder fades: this device remembers how many steps the student used in each topic. */
  const LD_STEPS = ['What are you solving for?', 'What does the problem give you?', 'What is the big idea?', 'Which equation?', 'Check a middle number', 'A worked example', 'The solution'];
  const LDK = 'physgen-ladder';
  const isCalc = p => p && (!p.kind || p.kind === 'calc');
  function ldOK(it){ return !!LM && !!it && it.type === 'numerical' && !it.data && Array.isArray(it.parts) && it.parts.some(isCalc) && (!it.errors || !it.errors.length); }
  // the part the ladder helps with: the first calculation that isn't finished
  function ldPart(){ const it = cur && cur.inst; if (!ldOK(it) || cur.solved || cur.shown) return -1;
    if (O.hints === 'after1' && !cur.tries && !(cur.pt && cur.pt.some(x => x.tries))) return -1; /* the teacher offers help only after the first miss */
    return it.parts.findIndex((p, i) => isCalc(p) && !(cur.pt && cur.pt[i] && (cur.pt[i].ok || cur.pt[i].out))); }
  const ldMem = () => { const m = rget(LDK, {}); return m && typeof m === 'object' && !Array.isArray(m) ? Object.assign({t:{}, ex:[]}, m) : {t:{}, ex:[]}; };
  const ldMemSave = m => { m.ex = (Array.isArray(m.ex) ? m.ex : []).slice(-300); try { localStorage.setItem(LDK, JSON.stringify(m)); } catch {} };
  // the topic the ladder remembers: the hub's topic when there is one, else the question's
  const ldTopic = q => { let k = ''; try { k = typeof HUB.tkey === 'function' ? String(HUB.tkey(q) || '') : ''; } catch {} return (k ? 'hub:' + k : String(q.topic || 'General')).slice(0, 80); };
  function ldRecord(q, v, r){ if (G()) return; const m = ldMem(), t = ldTopic(q), T = m.t[t] = m.t[t] && typeof m.t[t] === 'object' ? m.t[t] : {}; T.h = (Array.isArray(T.h) ? T.h : []).concat([{r, v, d:Date.now()}]).slice(-12); ldMemSave(m); }
  // Fading: after the last 2 problems in this topic were right, the ladder starts folded with a nudge to use one step less
  function ldFade(q){
    const T = ldMem().t[ldTopic(q)] || {}, h = Array.isArray(T.h) ? T.h : [], l2 = h.slice(-2);
    if (l2.length < 2 || !l2.every(x => x && /^[fr]$/.test(x.v))) return null;
    const n = Math.max(...l2.map(x => +x.r || 0));
    return {n, text:n > 1 ? `Last time you needed ${n} help steps. Try with one less step this time.` : n === 1 ? 'Last time you needed 1 help step. Try it with none this time.' : 'You’ve been solving these without help. Try this one on your own too.'};
  }
  // Worked examples fade as the topic becomes Solid: the full example, then one with its last step blank, then none
  function ldExLevel(q){
    const T = ldMem().t[ldTopic(q)] || {}, h = Array.isArray(T.h) ? T.h : [];
    let s = ''; try { s = typeof HUB.status === 'function' ? String(HUB.status(q) || '') : ''; } catch {}
    const solid = s ? s === 'solid' : h.slice(-4).filter(x => x && x.v === 'f').length >= 3;
    return !solid ? 'full' : (+T.exB || 0) >= 2 ? 'none' : 'blank';
  }
  function seRecord(k, ok){ if (G()) return; const m = ldMem(); m.ex.push({d:Date.now(), k, ok:ok ? 1 : 0}); ldMemSave(m); if (typeof HUB.explain === 'function') try { HUB.explain({k, ok:!!ok}); } catch {} }
  const ldRng = tag => mulberry32(seedHash(`${cur.sd >>> 0}|${tag}`) >>> 0);
  const shuf = (a, rng) => { a = a.slice(); for (let k = a.length - 1; k > 0; k--){ const j = Math.floor(rng() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
  const symOf = v => texWrap(symHTML(v.sym || v.name));
  const unitTx = u => u ? (u === '°' ? '°' : ' ' + esc(u)) : '';
  // The worked-solution text of one part (its idea line and step formulas), or the question's explanation
  const partText = (it, i) => { const p = it.parts[i]; return String((p.raw && p.raw.sol) || '').trim() ? String(p.raw.sol) + ' ' + String(p.raw.expr || '') : String(it.q.explanation || '') + ' ' + String((p.raw && p.raw.expr) || ''); };
  // The big-idea choices for part i, from the idea list (null when the list has no sure match: then the step asks the student
  // to think it through and compare with the solution's idea line; other problems' idea lines are not offered, since they can be the same idea)
  const unitTopic = it => String((it.q && it.q.topic) || it.topic || '');
  function ideaChoices(it, i, tag){ return ldIdeaChoices(partText(it, i), unitTopic(it), ldRng(tag)); }
  // The first sentence of part i's idea line, to compare with after the student has thought it through
  const ideaLine = (it, i) => { const s = String((it.parts[i].raw && it.parts[i].raw.sol) || '').split('\n')[0].trim(); return s ? solInline(s.split(/(?<=\.)\s/)[0]) : ''; };
  // Everything the ladder needs for part i of this version, worked out once
  function ldData(i){
    cur.ldc = cur.ldc || {}; if (cur.ldc[i]) return cur.ldc[i];
    const it = cur.inst, p = it.parts[i], S = solOf(it), P = S && S.parts[i] && S.parts[i].ok ? S.parts[i] : null, rng = ldRng('u' + i);
    const known = solKnown(it).filter(v => v.word === undefined && isFinite(v.value));
    // 1: the unknown, among the quantities the problem gives
    const fin = P ? P.rows.filter(r => r.k === 'step').pop() : null, usym = fin ? S.alias[fin.sym] || fin.sym : '';
    const uLabel = `${usym ? texWrap(symHTML(usym)) + ' · ' : ''}${esc(ldName(p.units, usym))}${p.units ? ` <span class="pr-sm">(${esc(p.units)})</span>` : ''}`;
    let unk = [{h:uLabel, ok:true}];
    known.filter(v => !usym || solPlain(symHTML(v.sym || v.name)) !== solPlain(symHTML(usym))).slice(0, 3).forEach(v => unk.push({h:`${symOf(v)} · ${esc(ldName(v.unit, v.name))}${v.unit ? ` <span class="pr-sm">(${esc(v.unit)})</span>` : ''}`, ok:false, why:`That one is given in the problem: ${texGiven(v)}. Look for what the question asks you to find.`}));
    it.parts.forEach((q2, j) => { if (j !== i && isCalc(q2) && unk.length < 4) unk.push({h:`${esc(ldName(q2.units, ''))}${q2.units ? ` <span class="pr-sm">(${esc(q2.units)})</span>` : ''} for part (${esc(q2.label)})`, ok:false, why:`That’s what part (${esc(q2.label)}) asks. Read part (${esc(p.label)}) again.`}); });
    if (unk.length < 2) unk.push({h:'The time it takes <span class="pr-sm">(s)</span>', ok:false, why:'The problem doesn’t ask about time. Read the question sentence again.'});
    unk = shuf(unk, rng);
    // 5: a middle number, from a step of the worked solution, else a piece of the part's formula
    let mid = null;
    if (P){ const rows = (P.pre || []).flatMap(g => g.rows).concat(P.rows).filter(r => r.k === 'step' && !r.final && !r.given && !/^\s*__q\d+\s*$/.test(r.src));
      const r = rows.filter(x => !x.conv).pop() || rows.pop();
      if (r && isFinite(r.val)) mid = {lhs:texWrap(symHTML(S.alias[r.sym] || r.sym)), f:exprHTML(r.src, null, {html:S.symH, alias:S.alias}), v:r.val, unit:r.unit}; }
    if (!mid){ const sub = ldMidExpr(p.raw && p.raw.expr); if (sub) try { const sc = instScope(it); sc.__gv = it.g; const v = Expr.evaluate(sub, sc), al = {}; (it.vars || []).forEach(x => { if (x.sym) al[x.name] = x.sym; });
      const u = isFinite(v) && !withinTol(p, v) && !/^-?\(?[A-Za-z_]\w*\)?$/.test(sub.trim()) ? ldUnitOf(sub, it) : null; if (u != null) mid = {lhs:'', f:exprHTML(sub, null, {alias:al}), v, unit:u, none:!u}; } catch {} }
    return cur.ldc[i] = {p, unk, known, idea:ideaChoices(it, i, 'i' + i), line:ideaLine(it, i), mid, fin:!!P, uName:ldName(p.units, usym)};
  }
  // An equation is right when it gives part i's answer in this version and in up to 2 other versions of the problem
  // (so a typed number, or a number hidden in the equation, doesn't pass)
  function ldEqHolds(raw, i){ let n = 0;
    for (let k = 0; k < 12 && n < 2; k++){ const d = mk(cur.q, seedHash(`${cur.sd >>> 0}|eq|${k}`) >>> 0), dp = d && d.parts && d.parts[i]; if (!dp || (d.errors && d.errors.length) || !isFinite(dp.value) || withinTol(cur.inst.parts[i], dp.value)) continue;
      const r2 = eqStudent(raw, d, gOf(cfg)); if (r2.err || !(withinTol(dp, r2.v) || Math.abs(r2.v - dp.value) <= Math.max(0.005 * Math.abs(dp.value), 1e-9))) return false; n++; }
    return true; }
  const ldCostNote = () => LD_THR < 6 ? ` You opened help step ${LD_THR} or later, so it doesn’t count as right on the first try.` : ' You used the worked example, so it counts as right after help. Try the next one with fewer steps.';
  function ldState(i){ if (!cur.ld || cur.ld.i !== i) cur.ld = {i, r:1, done:{}, tries:{}, msg:{}, v:{}, sum:{}, picked:{}}; return cur.ld; }
  // The step from which help gives up first-try credit: 5 in an assignment; 6 (the worked example) in the hub or a study link,
  // so a problem solved by copying the example doesn't count toward Solid (and the examples don't fade before the student is ready).
  // It stays with the question until it is answered, so "New numbers" doesn't wipe it.
  const LD_THR = LM === 'assign' ? 5 : LM === 'study' ? 6 : 99;
  const ldCost = () => !!LM && !!(cur.ldPaid || (st.lc && st.lc[cur.q.id]));
  // in the hub, step 6 only costs when it really shows a worked example
  const ldExShows = () => O.example !== false && (cur.ldEx || (cur.ldEx = ldExLevel(cur.q))) !== 'none' && !!(cur.twin || (cur.twin = twinOf(cur)));
  const ldCostly = r => r >= LD_THR && (LD_THR < 6 || ldExShows());
  function ldTouch(r){ if (!cur.tries) cur.ldEarly = true; if (r > (cur.ldMax || 0)){ cur.ldMax = r; if (st.open && !G()){ st.open.lm = r; save(); } }
    if (ldCostly(r) && !G() && !cur.ldPaid){ cur.ldPaid = true; st.lc = Object.assign({}, st.lc, {[cur.q.id]:1}); save(); } }
  // A twin: the same problem with different numbers. Every answer differs from the student's, and as many givens as can.
  function twinOf(c){
    const it = c.inst, kn = (it.vars || []).filter(v => v.word === undefined && isFinite(v.value)), fixed = p => !/[A-Za-z_]/.test(String((p.raw && p.raw.expr) || '').replace(/\b(sqrt|a?(sin|cos|tan)d?|abs|ln|log10|log|exp|pi)\b/g, ''));
    const calc = it.parts.map((p, i) => i).filter(i => isCalc(it.parts[i]) && !fixed(it.parts[i])); // a part whose answer never changes (a = 0) can't differ
    let best = null, bs = -1;
    for (let k = 0; k < 60; k++){
      const sd = (G() && c.gk != null ? gSeed(c.gk, 'tw' + k) : seedHash(`${c.sd >>> 0}|twin|${k}`)) >>> 0, d = mk(c.q, sd);
      if (d.errors && d.errors.length) continue;
      if (!calc.every(i => d.parts[i] && isFinite(d.parts[i].value) && !withinTol(it.parts[i], d.parts[i].value) && !withinTol(d.parts[i], it.parts[i].value))) continue;
      const diff = kn.filter(v => { const w = (d.vars || []).find(x => x.name === v.name); return w && Math.abs(w.value - v.value) > 1e-9 * Math.max(1, Math.abs(v.value)); }).length;
      if (diff > bs){ best = {inst:d, sd}; bs = diff; } if (diff === kn.length) break;
    }
    return best;
  }
  const choiceHTML = (opts, attr, picked, done) => `<div class="pr-ldch" role="group">${opts.map((o, k) => `<button type="button" class="pr-ldc${picked && picked[k] ? (o.ok ? ' ok' : ' no') : ''}" ${attr}="${k}"${done ? ' disabled' : ''} aria-pressed="${!!(picked && picked[k])}">${o.h}</button>`).join('')}</div>`;
  const msgHTML = m => `<div class="pr-ldfb" role="status" aria-live="polite">${m || ''}</div>`;
  function rungHTML(L, C, r){
    const it = cur.inst, p = C.p, done = !!L.done[r], v = k => esc(L.v[k] || '');
    if (r === 1) return `<p class="m0">Which quantity does ${it.parts.length > 1 ? `part (${esc(p.label)})` : 'the question'} ask you to find?</p>${choiceHTML(C.unk, 'data-ldp', L.picked[1], done)}${msgHTML(L.msg[1])}`;
    if (r === 2){ if (!C.known.length) return '<p class="m0">This problem gives its numbers in words or a picture. Write each one down with its unit before you start.</p>';
      return `<form class="pr-ldform" data-f="ld" data-r="2"><p class="m0">Find each one in the problem. Type its number and its unit.</p><div class="pr-ldgv">${C.known.map((x, k) => `<label class="pr-ldrow"><span class="pr-ldsym">${symOf(x)} =</span><input class="pr-in pr-lin" data-lk="g${k}" inputmode="decimal" autocomplete="off" aria-label="Value of ${esc(x.sym || x.name)}" value="${v('g' + k)}"${done ? ' disabled' : ''}>${x.unit ? `<input class="pr-in pr-lin pr-lu" data-lk="u${k}" autocomplete="off" spellcheck="false" aria-label="Unit of ${esc(x.sym || x.name)}" placeholder="unit" value="${v('u' + k)}"${done ? ' disabled' : ''}>` : '<span class="pr-sm">no unit</span>'}<span class="pr-mark">${L.mk && L.mk[k] || ''}</span></label>`).join('')}</div>${done ? '' : '<div class="pr-acts"><button class="pr-btn" type="submit">Check my givens</button></div>'}${msgHTML(L.msg[2])}</form>`; }
    // the teacher's own hint on the question shows once this step is done (the ladder replaces the hint button)
    const tHint = r === 3 && (done || (L.tries[3] || 0) >= 2) && it.hintText ? `<p class="pr-hint m0"><b>Your teacher’s hint:</b> ${it.hintText}</p>` : '';
    if (r === 3){ if (!C.idea) return `<p class="m0">Ask yourself: what is changing, and what law connects the quantities you have to the one you want? Say it in your own words.</p>${C.line && !done ? '<div class="pr-acts"><button type="button" class="pr-btn" data-a="ldidea">I said it: compare with the idea</button></div>' : ''}${msgHTML(L.msg[3])}${it.hintText && (done || !C.line) ? `<p class="pr-hint m0"><b>Your teacher’s hint:</b> ${it.hintText}</p>` : ''}`;
      return `<p class="m0">Which idea connects what you know to what you want?</p>${choiceHTML(C.idea.opts, 'data-ldi', L.picked[3], done)}${msgHTML(L.msg[3])}${tHint}`; }
    if (r === 4){ const sy = eqSymbols(it).filter((x, k, a) => a.findIndex(y => y.n === x.n) === k);
      return `<form class="pr-ldform" data-f="ld" data-r="4"><p class="m0">Write an equation for ${p.units ? 'the ' + esc(C.uName) : 'the answer'} with the problem’s symbols. I’ll tell you if it leads to the right value.</p><div class="pr-eqrow"><input class="pr-in pr-eqin pr-lin" data-lk="eq" aria-label="Your equation" autocomplete="off" spellcheck="false" placeholder="for example ${esc(sy.slice(0, 2).map(x => x.d).join(' · ') || 'm · a')}" value="${v('eq')}"${done ? ' disabled' : ''}>${done ? '' : '<button type="submit" class="pr-btn">Check equation</button>'}</div>${done ? '' : `<div class="pr-eqsy" aria-label="Insert a symbol">${sy.map(x => `<button type="button" class="pr-tool" data-a="ldins" data-s="${esc(x.d)}">${esc(x.d)}</button>`).join('')}${['²', '√', '½', 'sin', 'cos'].map(t => `<button type="button" class="pr-tool" data-a="ldins" data-s="${t === 'sin' || t === 'cos' ? t + ' ' : t}">${t}</button>`).join('')}</div>`}${msgHTML(L.msg[4])}</form>`; }
    if (r === 5){ if (!C.mid) return '<p class="m0">This one goes straight from the equation to the answer, so there’s no middle number to check. Plug in your numbers with their units.</p>';
      return `<form class="pr-ldform" data-f="ld" data-r="5"><p class="m0">Work out this piece first, with your numbers.${C.mid.none ? ' This piece has no unit.' : ''}</p><div class="pr-ldrow pr-ldmid">${texWrap(`${C.mid.lhs ? C.mid.lhs.replace(/^<span class="tx">|<\/span>$/g, '') + TX_REL('=') : ''}${C.mid.f.replace(/^<span class="tx">|<\/span>$/g, '')}${TX_REL('=')}`)}<input class="pr-in pr-lin" data-lk="mid" inputmode="decimal" autocomplete="off" aria-label="Value of this piece" value="${v('mid')}"${done ? ' disabled' : ''}><span class="pr-unit">${esc(C.mid.unit || '')}</span></div>${done ? '' : '<div class="pr-acts"><button class="pr-btn" type="submit">Check</button></div>'}${msgHTML(L.msg[5])}</form>`; }
    if (r === 6) return exampleHTML(L, C);
    return `<p class="m0">${O.reveal === 'never' ? 'Keep trying: your teacher set this practice so the answer isn’t shown.' : limited() ? 'The full solution opens when your tries run out. Use the steps above and try again first.' : 'The full solution opens after a few more tries. Use the steps above and try again first.'}</p>`;
  }
  function exampleHTML(L, C){
    if (O.example === false) return '<p class="m0">Your teacher turned off worked examples for this practice. Use the steps above, then try yours.</p>';
    const lv = cur.ldEx || (cur.ldEx = ldExLevel(cur.q));
    if (lv === 'none') return '<p class="m0">You’re solid on this topic, so there’s no worked example this time. Use the steps above, then try yours.</p>';
    if (!cur.twin) cur.twin = twinOf(cur); const T = cur.twin; if (!T) return '<p class="m0">There’s no second version of this problem to show. Use the steps above.</p>';
    const d = T.inst, i = C.p && cur.inst.parts.indexOf(C.p), paper = `${paperOpen(cfg, 'pr-paper pr-mini', null)}${questionHTML(d, cfg, 'exam')}</div>`;
    const S = solOf(d), P = S && S.parts[i] && S.parts[i].ok ? S.parts[i] : null, steps = P ? solPartSteps(d, i) : null;
    if (lv === 'blank' && steps && steps.length){
      const r = P.rows.filter(x => x.k === 'step').pop(), dp = d.parts[i];
      const sym = exprHTML(r.src, null, {html:S.symH, alias:S.alias}), num = exprHTML(r.src, S.sc, {units:S.units, dec:S.dec, html:S.numH}), lhs = texWrap(symHTML(S.alias[r.sym] || r.sym));
      const body = steps.filter(s => !s.final).map(s => s.t === 'idea' ? `<p class="sol-idea">${s.h}</p>` : s.t === 'text' ? `<p class="sol-txt">${s.h}</p>` : s.h).join('');
      const fill = L.exOK || L.exOut ? `<span class="sol-ans">${texWrap(`<b>${texQty(dp.display, dp.units)}</b>`)}</span>` : `<input class="pr-in pr-lin pr-exin" data-lk="ex" inputmode="decimal" autocomplete="off" aria-label="The last step’s answer" value="${esc(L.v.ex || '')}"><span class="pr-unit">${esc(dp.units || '')}</span>`;
      return `<p class="m0"><b>The same problem with different numbers.</b> The last step is blank: finish it.</p>${paper}<div class="pr-ex pr-twin"><div class="sol-part">${body}<div class="sol-eq sol-fin"><span class="sol-c">${lhs}</span><span class="sol-c">${texWrap(TX_REL('='))}${sym}</span><span class="sol-c">${texWrap(TX_REL('='))}${num}</span><span class="sol-c pr-exfill">${texWrap(TX_REL('='))}${fill}</span></div></div></div>
        <form class="pr-ldform" data-f="ld" data-r="6">${L.exOK || L.exOut ? '' : '<div class="pr-acts"><button class="pr-btn" type="submit">Check the last step</button></div>'}${msgHTML(L.msg[6])}</form>${L.exOK || L.exOut ? '<p class="pr-sm m0">Now do yours the same way, with your numbers.</p>' : ''}`;
    }
    const why = C.idea ? `<div class="pr-se"><p class="m0"><b>Why does the first step work?</b></p>${choiceHTML(C.idea.opts, 'data-ldw', L.picked.w, !!L.wDone)}${msgHTML(L.msg.w)}</div>` : '';
    return `<p class="m0"><b>The same problem with different numbers.</b> Read each step and say to yourself why it works.</p>${paper}<div class="pr-ex pr-twin">${worked(d)}</div>${why}<p class="pr-sm m0">Now do yours the same way, with your numbers.</p>`;
  }
  function ldHTML(){
    const i = ldPart(); if (i < 0) return '';
    const L = ldState(i), C = ldData(i), F = cur.ldF === undefined ? (cur.ldF = ldFade(cur.q)) : cur.ldF;
    const open = cur.ldOpen != null ? cur.ldOpen : !F, many = cur.inst.parts.filter(isCalc).length > 1;
    const can = L.done[L.r] || (L.tries[L.r] || 0) >= 2 || !ldNeedsAct(L.r, C);
    const cost = L.r === LD_THR - 1 && !ldCost() && ldCostly(LD_THR) ? ` <span class="pr-sm pr-ldcost">Step ${LD_THR} and up: this problem won’t count as right on the first try.</span>` : '';
    const past = Object.keys(L.sum).map(Number).filter(k => k < L.r).sort((a, b) => a - b).map(k => `<li>${ico('check', 14)}<span>${L.sum[k]}</span></li>`).join('');
    return `<details class="pr-ld"${open ? ' open' : ''}><summary><b>Help, one step at a time${many ? ` · part (${esc(C.p.label)})` : ''}</b> <span class="pr-sm">${F && !open ? esc(F.text) : `Step ${L.r} of 7`}</span></summary>
      <ol class="pr-ldsteps" aria-label="Help steps">${LD_STEPS.map((n, k) => `<li class="${k + 1 < L.r ? 'done' : k + 1 === L.r ? 'on' : ''}" title="${esc(n)}"${k + 1 === L.r ? ' aria-current="step"' : ''}><span>${k + 1}</span></li>`).join('')}</ol>
      ${F && open ? `<p class="pr-sm m0 pr-ldfade">${esc(F.text)}</p>` : ''}${past ? `<ul class="pr-ldpast">${past}</ul>` : ''}
      <div class="pr-ldnow"><h3 class="pr-ldh" tabindex="-1">Step ${L.r}: ${esc(LD_STEPS[L.r - 1])}</h3>${L.r >= LD_THR && L.r < 7 && ldCost() ? `<p class="pr-sm m0 pr-ldcost">You opened step ${LD_THR}${LD_THR < 6 ? ' or later' : ''}, so this problem won’t count as right on the first try.</p>` : ''}${rungHTML(L, C, L.r)}</div>
      ${L.r < 7 ? `<div class="pr-acts">${can ? `<button type="button" class="pr-btn${L.done[L.r] ? ' pr-go' : ''}" data-a="ldnext">Next help step →</button>` : '<span class="pr-sm">Do this step to open the next one.</span>'}${cost}</div>` : ''}</details>`;
  }
  // a step with nothing to do (no givens to type, no middle number, the example) never blocks the next one
  const ldNeedsAct = (r, C) => r === 1 || r === 2 && C.known.length > 0 || r === 3 && !!C.idea || r === 4 || r === 5 && !!C.mid;
  function ldRedraw(focusSel){ snap(); render(); const f = focusSel && $(focusSel); if (f) f.focus({preventScroll:false}); }
  function ldNext(){ const i = ldPart(); if (i < 0) return; const L = ldState(i), C = ldData(i);
    if (!(L.done[L.r] || (L.tries[L.r] || 0) >= 2 || !ldNeedsAct(L.r, C))) return;
    if (!L.sum[L.r]) L.sum[L.r] = {1:'Unknown: found', 2:'Givens: written down', 3:'Big idea: thought it through', 4:'Equation: keep working on it', 5:C.mid ? 'Middle number: keep working on it' : 'No middle number in this one', 6:'Worked example: read'}[L.r] || 'Done';
    L.r = Math.min(7, L.r + 1); if (L.r >= 5) ldTouch(L.r); else if (!ldNeedsAct(L.r, C)) ldTouch(L.r);
    if (cur.ld === L && st.open) save(); ldRedraw('.pr-ldh'); }
  function ldPick(r, k){ const i = ldPart(); if (i < 0) return; const L = ldState(i), C = ldData(i), list = r === 1 ? C.unk : C.idea && C.idea.opts; if (!list || !list[k] || L.done[r]) return;
    ldTouch(r); L.picked[r] = Object.assign({}, L.picked[r], {[k]:1}); const o = list[k];
    if (o.ok){ L.done[r] = true; L.sum[r] = r === 1 ? `Solving for ${o.h}` : `Big idea: ${o.h}`; L.msg[r] = `<span class="pr-ok">✓ Yes.</span> ${r === 1 ? 'Now find what the problem gives you.' : 'Now find an equation that uses it.'}`; }
    else { L.tries[r] = (L.tries[r] || 0) + 1; const right = list.find(x => x.ok);
      L.msg[r] = `<span class="pr-bad">Not this one.</span> ${o.why || 'Look at what changes in the problem and what stays the same.'}${L.tries[r] >= 2 ? ` It’s <b>${right.h}</b>.` : ''}`; if (L.tries[r] >= 2) L.sum[r] = r === 1 ? `Solving for ${right.h}` : `Big idea: ${right.h}`; }
    ldRedraw(o.ok || L.tries[r] >= 2 ? '[data-a=ldnext]' : `[${r === 1 ? 'data-ldp' : 'data-ldi'}]:not([disabled])`); }
  // a typed value with its unit: "450 kg" in one box, or the number and the unit in two
  const ldMidSum = C => 'Middle number: ' + texWrap(`${C.mid.lhs ? C.mid.lhs.replace(/^<span class="tx">|<\/span>$/g, '') : C.mid.f.replace(/^<span class="tx">|<\/span>$/g, '')}${TX_REL('=')}${texQty(fmtSig(C.mid.v, 3, true), C.mid.unit || '')}`);
  // m/s2 and m/s/s count as m/s²; case matters only where it changes the unit (M is mega, m is meters), so "j" for J is fine
  const unitFix = u => String(u ?? '').trim().replace(/([A-Za-z])2\b/g, '$1²').replace(/([A-Za-z])3\b/g, '$1³').replace(/\/s\s*\/\s*s\b/g, '/s²');
  const unitOK = (typed, want) => { const t = unitFix(typed), w = String(want ?? '').trim(), a = normUnit(t), b = normUnit(w); if (b === '°') return !a || /^(°|deg|degrees?|º)$/.test(a);
    if (a !== b) return false; const tl = t.replace(/[^A-Za-z]/g, ''), wl = w.replace(/[^A-Za-z]/g, ''); return tl.length !== wl.length || ![...tl].some((c, k) => c !== wl[k] && c === c.toUpperCase()); };
  function ldCheck(r){ const i = ldPart(); if (i < 0) return; const L = ldState(i), C = ldData(i); if (L.done[r] && r !== 6) return; ldTouch(r);
    $$('.pr-lin').forEach(x => { L.v[x.dataset.lk] = x.value; });
    const near = (x, want, rel) => isFinite(x) && Math.abs(x - want) <= Math.max(rel * Math.abs(want), 1e-9);
    if (r === 2){ let bad = 0; L.mk = C.known.map((x, k) => { const raw = String(L.v['g' + k] || ''), n = parseNum(raw), uIn = L.v['u' + k] != null && String(L.v['u' + k]).trim() ? L.v['u' + k] : raw.replace(/^[^a-zA-Z°µμΩ%]*/, '').trim();
        const ok = near(n, x.value, 0.01) && (!x.unit || unitOK(uIn, x.unit)); if (!ok) bad++; return ok ? '✓' : '✗'; });
      if (!bad){ L.done[2] = true; L.sum[2] = 'Givens: ' + C.known.map(texGiven).join(', '); L.msg[2] = '<span class="pr-ok">✓ All there, with units.</span> Keeping units on every number catches mistakes.'; }
      else { L.tries[2] = (L.tries[2] || 0) + 1; L.msg[2] = `<span class="pr-bad">${bad === 1 ? 'One is' : bad + ' are'} not right yet.</span> Check the number and the unit of each one marked ✗.${L.tries[2] >= 2 ? ` Here they are: ${C.known.map(texGiven).join(', ')}.` : ''}`; if (L.tries[2] >= 2) L.sum[2] = 'Givens: ' + C.known.map(texGiven).join(', '); }
      return ldRedraw(L.done[2] || L.tries[2] >= 2 ? '[data-a=ldnext]' : '.pr-lin'); }
    if (r === 4){ const raw = String(L.v.eq || ''), res = eqStudent(raw, cur.inst, gOf(cfg)), p = C.p;
      if (res.err){ L.msg[4] = `<span class="pr-warn">${esc(res.err)}</span>`; return ldRedraw('.pr-eqin'); }
      // It must be an equation in the problem's symbols, not a number: one that holds for this version and for other
      // versions of the problem. The value it gives is never shown, so this step can't be used to test answers.
      if (!/[A-Za-z_]/.test(String(res.e || '').replace(/\b(sqrt|abs|ln|log10|log|exp|a?(sin|cos|tan)d?|pi)\b/g, ''))){ L.msg[4] = '<span class="pr-warn">Write it with the problem’s symbols, not just numbers.</span> Use the symbol buttons below.'; return ldRedraw('.pr-eqin'); }
      const good = withinTol(p, res.v) || near(res.v, p.value, 0.005), holds = good && ldEqHolds(raw, i);
      if (holds){ L.done[4] = true; L.sum[4] = 'Equation: ' + esc(raw.trim()); L.msg[4] = '<span class="pr-ok">✓ That equation leads to the right value.</span> Now put in your numbers with their units, and solve.'; }
      else { L.tries[4] = (L.tries[4] || 0) + 1; const sl = good ? '' : autoSlip(cur.inst, i, res.v);
        L.msg[4] = `<span class="pr-bad">${good ? 'That only works for these numbers.' : 'That equation doesn’t lead to the right value.'}</span> ${esc(good ? 'Write the rule with symbols, so it would work for any numbers.' : sl || 'Check that it fits the big idea, and that every symbol is the right one.')}${L.tries[4] >= 2 ? ' You can go on to the next step.' : ''}`; if (L.tries[4] >= 2) L.sum[4] = 'Equation: keep working on it'; }
      return ldRedraw(L.done[4] || L.tries[4] >= 2 ? '[data-a=ldnext]' : '.pr-eqin'); }
    if (r === 5 && C.mid){ const n = parseNum(L.v.mid);
      if (near(n, C.mid.v, 0.01)){ L.done[5] = true; L.sum[5] = ldMidSum(C); L.msg[5] = '<span class="pr-ok">✓ Right.</span> Carry on from there to your answer.'; }
      else { L.tries[5] = (L.tries[5] || 0) + 1; L.msg[5] = `<span class="pr-bad">Not yet.</span> ${!isFinite(n) ? 'Type a number.' : 'Check each number you put in, and your calculator’s order of operations.'}${L.tries[5] >= 2 ? ` It’s <b>${fmtSig(C.mid.v, 3)}${unitTx(C.mid.unit)}</b>.` : ''}`; if (L.tries[5] >= 2) L.sum[5] = ldMidSum(C); }
      return ldRedraw(L.done[5] || L.tries[5] >= 2 ? '[data-a=ldnext]' : '.pr-lin'); }
    if (r === 6 && cur.twin && !L.exOK && !L.exOut){ const dp = cur.twin.inst.parts[i], n = parseNum(L.v.ex);
      if (withinTol(dp, n) || near(n, dp.value, 0.01)){ L.exOK = true; L.done[6] = true; L.msg[6] = '<span class="pr-ok">✓ You finished the example.</span>'; const m = ldMem(), t = ldTopic(cur.q); if (!G()){ m.t[t] = m.t[t] || {}; m.t[t].exB = (+m.t[t].exB || 0) + 1; ldMemSave(m); } }
      else { L.tries[6] = (L.tries[6] || 0) + 1; L.msg[6] = `<span class="pr-bad">Not yet.</span> Use the numbers in the example, not yours.`; if (L.tries[6] >= 2){ L.exOut = true; L.msg[6] += ' Here’s the answer: compare it with yours.'; } }
      return ldRedraw('[data-a=ldnext]'); }
  }
  // "Why does the first step work?" on the worked example, and "Which idea did you use?" after a right answer
  function ldWhy(k){ const i = ldPart(); if (i < 0) return; const L = ldState(i), C = ldData(i); if (!C.idea || L.wDone) return; const o = C.idea.opts[k]; if (!o) return;
    L.wDone = true; L.picked.w = {[k]:1}; seRecord('step', o.ok); L.msg.w = o.ok ? '<span class="pr-ok">✓ Yes.</span> Saying why a step works is how you learn it.' : `<span class="pr-bad">Not quite.</span> It works because of this idea: <b>${C.idea.main}</b>.`; ldRedraw('[data-a=ldnext]'); }
  function seOffer(){
    if (!LM || !cur || cur.se || !cur.solved || seedHash(`${cur.sd >>> 0}|se`) % 3 !== 0) return;
    const it = cur.inst; let c = null;
    if (ldOK(it)){ const i = it.parts.findIndex(isCalc); c = ideaChoices(it, i, 'se'); }
    else if (it.type === 'multiple-choice'){ const ok = (it.options || []).filter(o => o.correct), txt = [it.q.explanation, ...ok.map(o => o.why)].join(' ').replace(/<[^>]+>/g, ' '); c = ldIdeaChoices(txt, unitTopic(it), ldRng('se')); }
    if (c) cur.se = {opts:c.opts, main:c.main, picked:null, msg:''};
  }
  const seHTML = () => !cur.se ? '' : `<div class="pr-se pr-card2"><p class="m0"><b>Which idea did you use?</b> <span class="pr-sm">Saying it helps you spot it next time.</span></p>${choiceHTML(cur.se.opts, 'data-se', cur.se.picked, !!cur.se.picked)}${msgHTML(cur.se.msg)}</div>`;
  function sePick(k){ const s = cur.se; if (!s || s.picked || !s.opts[k]) return; s.picked = {[k]:1}; const ok = s.opts[k].ok; seRecord('idea', ok);
    s.msg = ok ? '<span class="pr-ok">✓ Yes.</span> Knowing the idea is what lets you solve the next one.' : `<span class="pr-bad">Not quite.</span> The main idea here is <b>${s.main}</b>.`; snap(); render(); const n = $('[data-a=next]'); if (n) n.focus(); }
  // Choice questions: after a miss, "Why is this one wrong?" from the question's notes on each choice, or a reason to pick
  const WW_GEN = ['It uses the wrong rule or equation', 'It mixes up two quantities', 'It gets a direction or a sign wrong', 'It leaves out part of the situation'];
  function wwNotes(it){ if (cur.wwN) return cur.wwN; const rng = ldRng('wn'), out = [];
    for (const q of shuf(items.filter(x => x.id !== it.q.id && x.type === 'multiple-choice'), rng).slice(0, 12)){ if (out.length >= 4) break;
      try { const d = mk(q, seedHash(`${cur.sd >>> 0}|wn|${q.id}`) >>> 0); (d.options || []).filter(x => !x.correct && x.why).slice(0, 1).forEach(x => out.push(x.why)); } catch {} }
    return cur.wwN = out; }
  function wwOffer(letter){
    const it = cur.inst; if (!LM || it.type !== 'multiple-choice' || cur.shown || cur.solved) return;
    const o = (it.options || []).find(x => x.letter === letter); if (!o || o.correct){ cur.ww = null; return; }
    // The other choices are notes from OTHER questions in this set (never this question's notes on its other choices,
    // which would show which choices are wrong and leave the right one by elimination)
    const plain = h => String(h).replace(/<[^>]+>/g, '').trim().toLowerCase(), others = o.why ? [...new Map(wwNotes(it).filter(h => plain(h) !== plain(o.why)).map(h => [plain(h), h])).values()] : [];
    if (o.why && others.length >= 2) cur.ww = {L:letter, opts:shuf([{h:o.why, ok:true}].concat(shuf(others, ldRng('ww' + letter)).slice(0, 2).map(h => ({h, ok:false}))), ldRng('wo' + letter)), note:o.why, picked:null, msg:''};
    else cur.ww = {L:letter, opts:WW_GEN.map(h => ({h:esc(h), ok:true, gen:1})), note:o.why || '', picked:null, msg:''};
  }
  const wwHTML = () => !cur.ww || cur.solved || cur.shown ? '' : `<div class="pr-se pr-card2"><p class="m0"><b>Why is choice ${esc(cur.ww.L)} wrong?</b> <span class="pr-sm">Pick the reason before you try again.</span></p>${choiceHTML(cur.ww.opts, 'data-ww', cur.ww.picked, !!cur.ww.picked)}${msgHTML(cur.ww.msg)}</div>`;
  function wwPick(k){ const w = cur.ww; if (!w || w.picked || !w.opts[k]) return; w.picked = {[k]:1}; const o = w.opts[k]; if (!o.gen) seRecord('wrong', o.ok); // a general reason can't be checked, so it isn't counted as explaining
    w.msg = o.gen ? `<span class="pr-ok">Good.</span> Naming the mistake helps you not make it again.${w.note ? ` Here’s the note on ${esc(w.L)}: ${w.note}` : ''} Now pick again.` : o.ok ? '<span class="pr-ok">✓ Yes, that’s why.</span> Now pick again.' : `<span class="pr-bad">That note is about a different question.</span> ${esc(w.L)} is wrong because: ${w.note} Now pick again.`;
    snap(); render(); const f = firstField(); if (f) f.focus(); }
  // A tap on a printed choice ("B  Positive, equal to mgd") picks it, like the letter buttons under the problem
  function pickChoice(t){
    const li = t && t.closest && t.closest('ol.opts > li'); if (!li || !root.contains(li) || t.closest('a, button, input, label')) return false;
    const L = ((li.querySelector('.bubble') || {}).textContent || '').trim(); if (!L) return false;
    const part = li.parentElement.classList.contains('part-x') && li.parentElement.closest('li[data-p]');
    const pl = part ? ((part.querySelector('.pl') || {}).textContent || '').replace(/[)]\s*$/, '').trim() : '';
    const all = [...root.querySelectorAll(part ? 'input[name^="pr-o-"]' : 'input[name="pr-o"]')];
    const inp = all.find(x => x.value === L && (!part || (x.getAttribute('aria-label') || '').startsWith('Part ' + pl + ', choice')));
    if (!inp || inp.disabled) return false;
    inp.checked = inp.type === 'checkbox' ? !inp.checked : true; inp.focus({preventScroll:true});
    inp.dispatchEvent(new Event('change', {bubbles:true})); inp.dispatchEvent(new Event('input', {bubbles:true}));
    return true;
  }
  function inputsHTML(it){
    if (multiPart(it) && cur && it === cur.inst){ const pt = partState(), many = it.parts.length > 1; return it.parts.map((p, i) => { const S1 = pt[i], lock = S1.ok || S1.out || cur.solved || cur.shown, pl = esc(p.label);
      const btn = lock || !many ? '<span></span>' : `<button type="button" class="pr-btn pr-pchk" data-a="checkpart" data-i="${i}">${p.kind === 'short' ? `Done with ${pl}` : `Check ${pl}`}</button>`, fb = `<div class="pr-pfb" data-pf="${i}" role="status" aria-live="polite">${S1.fb || ''}</div>`;
      if (p.kind === 'choice') return `<div class="pr-row pr-row-m pr-row-c"><span class="pr-lbl" id="pr-l-${i}">${pl})</span><div class="pr-opts pr-popts" role="radiogroup" aria-labelledby="pr-l-${i}">${p.options.map(o => `<label class="pr-opt"><input type="radio" name="pr-o-${i}" value="${o.letter}" data-i="${i}" aria-label="Part ${pl}, choice ${o.letter}"><b>${o.letter}</b></label>`).join('')}</div><span class="pr-mark" data-m="${i}"></span>${btn}${fb}</div>`;
      if (p.kind === 'short') return `<div class="pr-row pr-row-m pr-row-s"><label class="pr-lbl" for="pr-in-${i}">${pl})</label><textarea class="pr-in pr-ta" id="pr-in-${i}" rows="3" maxlength="2000" data-i="${i}" aria-label="Your answer for part ${pl}" placeholder="Write your answer"></textarea><span class="pr-mark" data-m="${i}"></span>${btn}${fb}</div>`;
      return `<div class="pr-row pr-row-m"><label class="pr-lbl" for="pr-in-${i}">${esc(p.label)})</label><input class="pr-in" id="pr-in-${i}" inputmode="decimal" autocomplete="off" data-i="${i}" aria-label="Answer for part ${esc(p.label)}"><span class="pr-unit">${esc(p.units)}</span><span class="pr-mark" data-m="${i}"></span>${btn}<div class="pr-pfb" data-pf="${i}" role="status" aria-live="polite">${S1.fb || ''}</div></div>`; }).join(''); }
    if (it.type === 'numerical') return eqStepHTML(it) + it.parts.map((p, i) => `<label class="pr-row"><span class="pr-lbl">${it.parts.length > 1 ? esc(p.label) + ')' : 'Answer'}</span><input class="pr-in" inputmode="decimal" autocomplete="off" data-i="${i}" aria-label="Answer${it.parts.length > 1 ? ' for part ' + esc(p.label) : ''}"><span class="pr-unit">${esc(p.units)}</span><span class="pr-mark" data-m="${i}"></span></label>`).join('');
    if (it.type === 'multiple-choice' || it.type === 'multi-select') return `<div class="pr-opts" role="group" aria-label="Choices">${it.options.map(o => `<label class="pr-opt"><input type="${it.type === 'multi-select' ? 'checkbox' : 'radio'}" name="pr-o" value="${o.letter}"><b>${o.letter}</b></label>`).join('')}</div>`;
    if (it.type === 'true-false') return `<div class="pr-opts" role="group" aria-label="True or false"><label class="pr-opt"><input type="radio" name="pr-o" value="T"><b>True</b></label><label class="pr-opt"><input type="radio" name="pr-o" value="F"><b>False</b></label></div>`;
    if (it.type === 'fill-blank') return it.blanks.map((b, i) => `<label class="pr-row"><span class="pr-lbl">(${i + 1})</span><input class="pr-in" autocomplete="off" data-i="${i}" aria-label="Blank ${i + 1}"><span></span><span class="pr-mark" data-m="${i}"></span></label>`).join('');
    const cut = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
    if (it.type === 'ranking'){ const ord = rankOrder(it), e0 = esc(it.rankEnds[0].toLowerCase()), n = ord.length;
      return `<p class="pr-sm pr-rkhelp">Put them in order, ${e0} first. Drag a row, or use its arrows.</p><ol class="pr-rank" aria-label="Your order, ${e0} first">${ord.map((L, k) => { const o = it.items.find(x => x.letter === L) || {html:''}; return `<li class="pr-rk" data-l="${L}" draggable="true"><span class="pr-rkn">${k + 1}</span><b class="pr-rkl">${L}</b><span class="pr-rkt">${o.html}</span><span class="pr-rkb"><button type="button" class="pr-rkbtn" data-a="rkup" data-l="${L}" aria-label="Move ${L} up"${k ? '' : ' disabled'}>${ico('up', 16)}</button><button type="button" class="pr-rkbtn" data-a="rkdn" data-l="${L}" aria-label="Move ${L} down"${k < n - 1 ? '' : ' disabled'}>${ico('down', 16)}</button></span></li>`; }).join('')}</ol><div class="pr-rkend"><span class="pr-sm">${esc(it.rankEnds[1])} last</span><span class="pr-mark" data-m="0"></span></div>`; }
    if (it.type === 'matching') return `<div class="pr-match">${it.left.map((l, i) => `<label class="pr-row pr-mrow"><span class="pr-lbl">${l.n}.</span><span class="pr-mt">${l.html}</span><select class="pr-in pr-sel" data-i="${i}" aria-label="Match for ${l.n}"><option value="">Pick a match</option>${it.right.map(r => `<option value="${r.letter}">${r.letter}. ${esc(cut(r.plain, 48))}</option>`).join('')}</select><span class="pr-mark" data-m="${i}"></span></label>`).join('')}</div>`;
    if (it.type === 'label-diagram'){ const bank = it.labelBank ? [...new Set(it.labelBank)] : null;
      return it.labels.map((l, i) => `<label class="pr-row"><span class="pr-lbl">${l.n}.</span>${bank ? `<select class="pr-in pr-sel" data-i="${i}" aria-label="Label ${l.n}"><option value="">Pick a label</option>${bank.map(w => `<option value="${esc(w)}">${esc(w)}</option>`).join('')}</select>` : `<input class="pr-in" autocomplete="off" data-i="${i}" aria-label="Label ${l.n}">`}<span></span><span class="pr-mark" data-m="${i}"></span></label>`).join(''); }
    if (it.type === 'short-answer') return `<div class="pr-row pr-row-s"><label class="pr-lbl" for="pr-sa">Answer</label><textarea class="pr-in pr-ta" id="pr-sa" rows="4" maxlength="2000" data-i="0" placeholder="Write your answer"></textarea></div>`;
    return '';
  }
  function worked(it){ return pgWorkedHTML(it, cur && cur.q.topic); }
  function header(){
    const done = SET ? workedN() : goalDone(), N = SET ? items.length : goalN(), grp = G(), gs = grp ? Object.values(gRec().marks).filter(x => x === 'ok').length : 0;
    const sub = SET ? `${done} of ${N} problem${N === 1 ? '' : 's'} done · ${PTS ? `<b>${score()} points</b>` : `${firstN()} right on the first try`}${view !== 'done' && done ? ' · <button class="pr-link" data-a="stop">Stop and see how I did</button>' : ''}` : A ? (A.goal === 'count' ? `${done} of ${N} problems${A.firstTry ? ' right on the first try' : ' solved'}` : ALL ? `${done} of ${N} problems solved` : `${done} of ${N} topic${N === 1 ? '' : 's'} mastered · ${need} right in a row masters a topic`) + (A.due ? ` · due ${new Date(A.due + 'T12:00').toLocaleDateString(undefined, {weekday:'short', month:'short', day:'numeric'})}` : '') : MAST ? `${done} of ${N} topic${N === 1 ? '' : 's'} mastered · get ${need} right in a row to master a topic` : `${solvedN()} of ${items.length} problems solved · ${firstN()} right on the first try`;
    return `<header class="pr-head">${typeof HUB.back === 'function' ? `<div><button type="button" class="pr-btn pr-hubback" data-a="hub">← ${esc(HUB.backLabel || 'Back')}</button></div>` : ''}<div><div class="pr-hrow"><h1>${esc(data.title || 'Practice')}</h1>${(A || LIVE) && st.name ? `<span class="pr-who">${esc(st.name)}</span>` : ''}${canBrowse() ? `<button type="button" class="pr-btn pr-browse" data-a="browse" aria-haspopup="dialog">${ico('list', 16)}All problems</button>` : ''}</div>${A && ownCourse(A.course) ? `<div class="pr-sm">${esc(ownCourse(A.course))}</div>` : ''}${grp ? `<div class="pr-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${items.length}" aria-valuenow="${Math.min(gs, items.length)}" aria-label="Problems solved with your group"><span style="width:${Math.min(100, Math.round(gs / items.length * 100))}%"></span></div><div class="pr-sm">${gs} of ${items.length} problem${items.length === 1 ? '' : 's'} solved with your group${A ? ' · group problems don’t count toward the assignment' : ''}</div>` : `<div class="pr-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${N}" aria-valuenow="${done}" aria-label="${SET ? 'Problems done' : A ? 'Assignment progress' : MAST ? 'Topics mastered' : 'Problems solved'}"><span style="width:${Math.round((SET || A || MAST ? done / (N || 1) : solvedN() / (items.length || 1)) * 100)}%"></span></div><div class="pr-sm">${sub}${st.completedAt ? ' · <b class="pr-ok">Complete</b> <button class="pr-link" data-a="cert">View my work report</button>' : ''}</div>`}</div>
      ${GROUP_OK && view !== 'cert' && !NONAME() ? `<div class="pr-mode" role="group" aria-label="How are you studying?">${HUB.group ? '' : `<button class="pr-chip" data-mode="solo" aria-pressed="${st.mode !== 'group'}">On my own</button><button class="pr-chip" data-mode="group" aria-pressed="${st.mode === 'group'}">With a group</button>`}${grp ? `<span class="pr-gbar">Group code <b class="pr-gcode">${esc(st.gshow || st.gcode)}</b><button class="pr-link" data-a="gleave">Change</button></span>` : ''}</div>` : ''}
      ${view === 'cert' || view === 'done' || NONAME() || st.mode === 'group' && GROUP_OK || typeof HUB.back === 'function' && (topics.length < 2 || HUB.noChips || O.order === 'lock') ? '' : `<div class="pr-chips" role="group" aria-label="Topic"><button class="pr-chip" data-pick=""${!pick ? ' aria-pressed="true"' : ' aria-pressed="false"'}>Mix</button>${topics.map(t => { const T = st.topics[t]; if (!MAST){ const P = tProg(t), c = SET ? P.w : P.ok, full = c >= P.n; return `<button class="pr-chip${full ? ' done' : ''}" data-pick="${esc(t)}" aria-pressed="${pick === t}">${full ? '✓ ' : ''}${esc(t)} <span class="pr-sm">${c}/${P.n}</span></button>`; } return `<button class="pr-chip${T.done ? ' done' : ''}" data-pick="${esc(t)}" aria-pressed="${pick === t}">${T.done ? '✓ ' : ''}${esc(t)}${!T.done && T.streak ? ` <span class="pr-sm">${T.streak}/${need}</span>` : ''}</button>`; }).join('')}</div>`}</header>`;
  }
  // lite: on a problem, only the save note; moving, loading or clearing progress lives on the set's start page
  const foot = lite => `<footer class="pr-foot pr-sm">Your progress saves on this device automatically.${lite ? '' : `<br><button class="pr-link" data-a="savecode">Move my progress to another device</button> <button class="pr-link" data-a="loadcode">Load progress</button>${st.completedAt ? '' : ' <button class="pr-link" data-a="reset">Start over</button>'}`}${LIVE ? `<div>Your teacher can see your progress on this page.${!A && st.name ? ' <button class="pr-link" data-a="rename">Not you? Change the name</button>' : ''}${PERS.length && PERS.includes(st.per) ? ` · <label class="pr-perl">Class period <select class="pr-persel">${PERS.map(x => `<option value="${esc(x)}"${st.per === x ? ' selected' : ''}>${esc(perLabel(x))}</option>`).join('')}</select></label>` : ''}</div>` : ''}<div class="pr-made"><span>EZA Physics</span></div></footer>`;
  function render(){
    if (NONAME()){ root.innerHTML = header() + `<main class="pr-card"><form class="pr-name" data-f="name"><label for="pr-nm"><b>Your name</b> <span class="pr-sm">as it appears in Google Classroom. ${A && LIVE ? 'It goes on your certificate, and your teacher sees your progress on this page as you work.' : A ? 'It goes on your certificate.' : 'Your teacher sees your progress on this page as you work.'}</span></label><input class="pr-in" id="pr-nm" autocomplete="name" required maxlength="60" placeholder="First and last name" value="${esc(st.name || '')}"${A && st.name ? ' readonly' : ''}>${PERS.length ? `<label for="pr-per"><b>Class period</b></label><select class="pr-in" id="pr-per" required><option value="">Pick your class period</option>${PERS.map(x => `<option value="${esc(x)}"${st.per === x ? ' selected' : ''}>${esc(perLabel(x))}</option>`).join('')}</select>` : ''}<button class="pr-btn pr-go" type="submit">${A ? 'Start the assignment' : 'Start'}</button></form>
      <p class="pr-sm m0">${A ? `${A.goal === 'count' ? `Finish ${goalN()} problem${goalN() === 1 ? '' : 's'}${A.firstTry ? ' right on the first try' : ''}` : ALL ? `Solve all ${items.length} problem${items.length === 1 ? '' : 's'}. One you miss comes back later with new numbers` : `Master all ${topics.length} topic${topics.length === 1 ? '' : 's'} (${need} right in a row each)`}. Every problem has new numbers, and your answers are checked right away.` : SET ? `${items.length} problem${items.length === 1 ? '' : 's'}. You’ll go through each one once, with your own numbers, and see how you did at the end.` : `${items.length} practice problem${items.length === 1 ? '' : 's'}. Every time you start one you get new numbers, and your answers are checked right away.`}</p></main>` + foot(); const n = st.name && $('#pr-per') ? $('#pr-per') : $('#pr-nm'); if (n) n.focus(); return; }
    if (tampered){ tampered = false; setTimeout(() => { const m = document.createElement('div'); m.className = 'pr-hint'; m.innerHTML = '<b>Your saved progress was changed outside this page, so it was reset.</b>'; root.prepend(m); }, 0); }
    if (view === 'cert' && st.completedAt){ root.innerHTML = header() + certHTML() + foot(); return; }
    if (view === 'done' && SET){ root.innerHTML = header() + sumHTML() + foot(); return; }
    if (GROUP_OK && st.mode === 'group' && !st.gcode){ root.innerHTML = header() + gJoinHTML() + foot(); return; }
    if (!cur){ root.innerHTML = header() + `<main class="pr-card"><p>${SET ? `${items.length} problem${items.length === 1 ? '' : 's'}. You’ll go through each one once, with your own numbers, and see how you did at the end. Stop any time: your place is saved on this device.` : `${items.length} practice problem${items.length === 1 ? '' : 's'}. Every time you start one you get new numbers.${A ? ` ${A.goal === 'count' ? `Finish ${goalN()}${A.firstTry ? ' right on the first try' : ''} to complete the assignment.` : ALL ? 'Solve every problem to complete the assignment. One you miss comes back later with new numbers.' : 'Master every topic to complete the assignment.'}` : ''}`}</p><div class="pr-acts"><button class="pr-btn pr-go" data-a="next">${st.solved || (SET && workedN()) ? 'Keep going' : A ? 'Start the assignment' : SET ? 'Start' : 'Start practicing'}</button>${canBrowse() ? '<button class="pr-btn" data-a="browse" aria-haspopup="dialog">Pick a problem from the list</button>' : ''}</div></main>` + foot(); return; }
    const it = cur.inst, done = cur.solved || cur.shown, hint = O.hints !== 'off' && !done ? hintFor(it) : '';
    const lad = ldPart() >= 0, canHint = hint && !lad && !cur.hint && (O.hints === 'button' || cur.tries >= 1);
    const canEx = O.example && !lad && !done && !cur.example && cur.tries >= (+O.exampleAfter || 2);
    const canReveal = !done && O.reveal !== 'never' && (!limited() ? cur.tries >= (+O.revealAfter || 3) : O.reveal === 'button' && cur.tries >= (+O.revealAfter || 3));
    const left = limited() ? Math.max(0, +O.attempts - cur.tries) : null;
    // Wide screens (a Chromebook and up): the problem and its answer on the left, reading tools, help steps and looking back in a column on the right,
    // so a student never scrolls away from the question to use help. Only calculations with help steps (pr-two) get the second column, for the whole problem,
    // so the layout never jumps on Check. Other problems, and narrow screens: one column in the same order as always (CSS order puts the tools first).
    root.innerHTML = header() + `<main class="pr-card pr-run${ldOK(it) ? ' pr-two' : ''}"><div class="pr-runl">${G() ? gNavHTML() + gRolesHTML(cur.gk) : ''}<div class="pr-topic">${HUB.noChips ? 'Review' : esc(cur.q.topic || 'General')}${limited() && !done ? `<span class="pr-att">${multiPart(it) && it.parts.length > 1 ? `${+O.attempts} attempt${+O.attempts === 1 ? '' : 's'} per part` : `${left} attempt${left === 1 ? '' : 's'} left`}</span>` : ''}</div>${paperOpen(cfg, 'pr-paper', null)}${questionHTML(it, cfg, 'exam')}</div>
      <form class="pr-form${done || cur.sa ? ' pr-locked' : ''}" autocomplete="off">${inputsHTML(it)}${done || cur.sa ? '' : `${HUB.sure && !cur.tries && !G() ? `<div class="pr-sure" role="group" aria-label="Before you check: how sure are you?"><span class="pr-sm">How sure are you?</span><button type="button" class="pr-chip" data-a="sure" data-v="y" aria-pressed="${cur.sure === 'y'}">Sure</button><button type="button" class="pr-chip" data-a="sure" data-v="n" aria-pressed="${cur.sure === 'n'}">Not sure</button></div>` : ''}${G() ? gFpBox() : ''}<div class="pr-acts"><button class="pr-btn pr-go" type="submit">${multiPart(it) && it.parts.length > 1 ? 'Check all parts' : 'Check'}</button>${canHint ? '<button class="pr-btn" type="button" data-a="hint">Show a hint</button>' : ''}</div>`}</form>
      ${sketchHTML()}
      ${cur.hint && hint ? `<div class="pr-hint"><b>Hint</b> ${hint}</div>` : ''}
      <div class="pr-fb" role="status" aria-live="polite">${cur.feedback}</div>
      ${done ? rateHTML() : ''}
      ${wwHTML()}
      <div class="pr-acts pr-endacts">${canEx ? '<button class="pr-btn" data-a="example">Show a worked example</button>' : ''}${canReveal ? '<button class="pr-btn" data-a="show">Show the answer</button>' : ''}${G() ? (done ? '<button class="pr-btn pr-go" data-a="next">Next problem →</button>' : '') : done ? `${hasNums() ? '<button class="pr-btn" data-a="same" title="Same problem, new numbers">↻ Try it with new numbers</button>' : ''}<button class="pr-btn pr-go" data-a="next">${SET && !items.some(x => x.id !== cur.q.id && !isWorked(x.id)) ? 'See how I did →' : 'Next problem →'}</button>` : +O.skips < 0 ? `${hasNums() ? '<button class="pr-btn" data-a="same" title="Same problem, new numbers">↻ New numbers</button>' : ''}<button class="pr-btn" data-a="skip">Skip this problem →</button>` : skipsLeft() > 0 ? `<button class="pr-btn" data-a="skip" title="Skipped problems don’t count. Your teacher set a limit on skips.">Skip this problem · ${skipsLeft()} left</button>` : +O.skips > 0 ? `<span class="pr-sm pr-noskip">No skips left. Finish this problem to go on.</span>` : ''}</div>${FLAG_OK ? flagRowHTML() : ''}</div>
      <aside class="pr-runr" aria-label="Tools and help">${toolsHTML()}
      ${pgVideoRowHTML(vidsOf(cur.q, 'q'), done ? 'Videos' : 'Stuck? Watch')}
      ${cur.solved ? seHTML() : ''}${lad ? ldHTML() : ''}
      ${cur.shown ? `<div class="pr-ex pr-sol">${worked(it)}</div>` : ''}
      ${cur.solved && !cur.shown ? `<div class="pr-acts pr-solx"><button type="button" class="pr-btn" data-a="solx" aria-expanded="${!!cur.solx}">${cur.solx ? 'Hide the steps' : 'Compare with the step-by-step solution'}</button></div>${cur.solx ? `<div class="pr-ex pr-sol">${worked(it)}</div>` : ''}` : ''}
      ${done ? pgVideoRowHTML(vidsOf(cur.q, 'sol'), 'Watch the solution') : ''}
      ${done ? mkHTML() : ''}
      ${cur.example && !done ? `<div class="pr-ex"><div class="pr-sub">Worked example: the same problem with different numbers</div>${paperOpen(cfg, 'pr-paper pr-mini', null)}${questionHTML(cur.example, cfg, 'exam')}</div>${worked(cur.example)}<p class="pr-sm">Now try yours the same way.</p></div>` : ''}</aside></main>
      ${foot(true)}`;
    restore(); skDraw(); if (G() && cur.gfp && !done) gFpStale();
  }
  function snap(){ const f = $('.pr-form'); if (!f) return; cur.vals = {v:$$('.pr-in', f).map(x => x.value), sel:$$('input[name=pr-o]', f).map(x => x.checked), m:$$('.pr-mark', f).map(x => x.textContent), cls:$$('.pr-in', f).map(x => x.className), ps:$$('input[name^="pr-o-"]', f).map(x => x.checked)}; }
  function restore(){
    const f = $('.pr-form'), LK = 'input, select, textarea, .pr-rkbtn'; if (f && cur && cur.sa) $$(LK, f).forEach(x => { x.disabled = true; }); if (f && cur && cur.inst.type === 'ranking' && (cur.solved || cur.shown || cur.sa)) $$('.pr-rk', f).forEach(x => { x.draggable = false; });
    if (!f || !cur || !cur.vals) { if (f && cur && (cur.solved || cur.shown)) $$(LK, f).forEach(x => { x.disabled = true; }); return; }
    const V = cur.vals, lock = cur.solved || cur.shown || !!cur.sa; if (lock) $$('.pr-rkbtn', f).forEach(x => { x.disabled = true; });
    $$('.pr-in', f).forEach((x, i) => { x.value = V.v[i] ?? ''; x.className = V.cls[i] || x.className; x.disabled = lock; });
    $$('input[name=pr-o]', f).forEach((x, i) => { x.checked = !!V.sel[i]; x.disabled = lock; });
    $$('.pr-mark', f).forEach((x, i) => { x.textContent = V.m[i] || ''; });
    $$('input[name^="pr-o-"]', f).forEach((x, i) => { x.checked = !!(V.ps || [])[i]; x.disabled = lock; });
    if (cur.pt) $$('.pr-in, input[name^="pr-o-"]', f).forEach(x => { const S1 = cur.pt[+x.dataset.i]; if (S1 && (S1.ok || S1.out)) x.disabled = true; if (S1 && x.classList.contains('pr-in') && !V.cls.length) x.classList.toggle('ok', !!S1.ok), x.classList.toggle('bad', !S1.ok && !!S1.out); });
    if (cur.pt) cur.inst.parts.forEach((p, i) => { const S1 = cur.pt[i]; if (p.kind !== 'choice' || !S1 || !(S1.ok || S1.out || lock)) return; $$(`input[name="pr-o-${i}"]`, f).forEach(x => { const l = x.closest('.pr-opt'), right = p.options.some(o => o.correct && o.letter === x.value); if (right) l.classList.add('right'); else if (x.checked) l.classList.add('wrong'); }); });
    if (lock && (cur.inst.type === 'multiple-choice' || cur.inst.type === 'multi-select' || cur.inst.type === 'true-false')){
      const right = cur.inst.type === 'true-false' ? [cur.inst.answer ? 'T' : 'F'] : cur.inst.options.filter(o => o.correct).map(o => o.letter);
      $$('.pr-opt', f).forEach(l => { const inp = $('input', l); if (right.includes(inp.value)) l.classList.add('right'); else if (inp.checked) l.classList.add('wrong'); });
    }
  }
  // Sig figs: a right value with a very different number of significant figures gets a note (no penalty)
  function sigNote(p, raw){
    if (!p || p.roundMode !== 'sig' || !String(raw || '').trim()) return '';
    const m = String(raw).replace(/,/g, '').replace(/\s*[x×]\s*10\s*\^\s*/i, 'e').match(/[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i); if (!m) return '';
    const want = p.d == null ? 3 : +p.d, got = sigFigsOf(m[0]); if (Math.abs(got - want) <= 1) return '';
    return `Right value. Check your sig figs: you wrote ${got}, and the numbers in the problem support ${want}${p.plain ? ` (${esc(p.plain)})` : ''}.`;
  }
  function checkParts(idxs){
    const it = cur.inst, f = $('.pr-form'); if (!f) return;
    const pt = partState(), T = tStat(cur.q), field = i => $(`.pr-in[data-i="${i}"]`, f), picked = i => { const r = $(`input[name="pr-o-${i}"]:checked`, f); return r ? r.value : ''; };
    const valOf = i => it.parts[i].kind === 'choice' ? picked(i) : ((field(i) || {}).value || '').trim();
    idxs = idxs.filter(i => !pt[i].ok && !pt[i].out);
    const filled = idxs.filter(i => valOf(i));
    if (!filled.length){ const p1 = idxs.length === 1 ? it.parts[idxs[0]] : null; cur.feedback = `<span class="pr-warn">${p1 && p1.kind === 'choice' ? 'Pick a choice for that part first.' : p1 && p1.kind === 'short' ? 'Write your answer for that part first.' : idxs.length === 1 ? 'Enter an answer for that part first.' : 'Enter an answer first.'}</span>`; $('.pr-fb').innerHTML = cur.feedback; return; }
    let decoyHit = false, anyMiss = false; T.tried++;
    filled.forEach(i => { const p = it.parts[i], P1 = pt[i], raw = valOf(i), x = field(i), mk = $(`[data-m="${i}"]`, f); P1.tries++; P1.v = raw.slice(0, 2000);
      if (p.kind === 'short'){ P1.ok = true; P1.fb = `<span class="pr-ok">✓ Done.</span> ${p.model ? `Check yours against the model answer: <span class="pr-model">${p.model}</span>` : 'There’s no model answer for this part, so compare yours with your notes.'}`; return; }
      if (p.kind === 'choice'){ const ok = p.options.some(o => o.correct && o.letter === raw); if (mk) mk.textContent = ok ? '✓' : '✗';
        if (ok){ P1.ok = true; P1.fb = '<span class="pr-ok">✓ Correct</span>'; return; }
        anyMiss = true;
        if (limited() && P1.tries >= +O.attempts){ P1.out = true; P1.fb = `<span class="pr-bad">Out of attempts.</span> The answer is <b>${esc(p.plain)}</b>.`; }
        else { const l = limited() ? +O.attempts - P1.tries : null; P1.fb = `<span class="pr-bad">Not yet.</span> Read each choice again.${l != null ? ` ${l} attempt${l === 1 ? '' : 's'} left for this part.` : ''}`; }
        return; }
      const v = parseNum(raw);
      const ok = withinTol(p, v);
      if (mk) mk.textContent = ok ? '✓' : '✗'; x.classList.toggle('ok', ok); x.classList.toggle('bad', !ok);
      if (ok){ P1.ok = true; const sn = sigNote(p, raw); P1.fb = '<span class="pr-ok">✓ Correct</span>' + (sn ? ` <span class="pr-sig">${sn}</span>` : ''); return; }
      anyMiss = true;
      const dp = cur.decoy && cur.decoy.parts[i]; if (dp && isFinite(v) && withinTol(dp, v)) decoyHit = true;
      let tip = '';
      if (!isFinite(v)) tip = 'Type a number.';
      else { const m = mistakeMatch(it, i, v), sl = m && m.label ? '' : autoSlip(it, i, v); if (m && m.label) tip = esc(m.label); else if (sl) tip = esc(sl); else if (p.units && isFinite(p.value) && p.value !== 0){ const ratio = v / p.value; if ([1e3, 1e-3, 100, 0.01, 1e6, 1e-6].some(k => Math.abs(ratio / k - 1) < 0.02)) tip = 'Check your unit conversions.'; } }
      if (dp && isFinite(v) && withinTol(dp, v)) tip = 'That was worked out with different numbers than the ones in your problem.';
      slipNote(tip);
      if (limited() && P1.tries >= +O.attempts){ P1.out = true; P1.fb = `<span class="pr-bad">Out of attempts.</span> The answer is ${texWrap(`<b>${texQty(p.display)}</b>${p.units ? (p.units === '°' ? '<sup class="tx-deg">∘</sup>' : `<span class="tx-u">${texUnit(p.units)}</span>`) : ''}`)}`; }
      else { const l = limited() ? +O.attempts - P1.tries : null; P1.fb = `<span class="pr-bad">Not yet.</span>${tip ? ' ' + tip : ''}${l != null ? ` ${l} attempt${l === 1 ? '' : 's'} left for this part.` : ''}`; }
    });
    if (decoyHit && !cur.flagged && !G()){ cur.flagged = true; st.flags = (st.flags || 0) + 1; }
    cur.tries = Math.max(...pt.map(x => x.tries)); if (anyMiss){ cur.missed = true; T.streak = 0; }
    const all = pt.every(x => x.ok), fin = pt.every(x => x.ok || x.out), left = pt.filter(x => !x.ok && !x.out).length;
    if (all){
      const firstTry = pt.every(x => x.tries === 1) && !cur.example && !(cur.hint && O.hintCost) && !ldCost();
      cur.solved = true; T.right++; if (!G()){ st.solved++; if (firstTry) st.first++; result(cur.q, firstTry ? 'f' : 'r'); }
      rightFeedback(T, firstTry); if (!firstTry && pt.every(x => x.tries === 1) && ldCost()) cur.feedback += ldCostNote(); seOffer();
    } else if (fin){
      cur.shown = true; cur.out = true; if (!G()) result(cur.q, 's');
      cur.feedback = `<span class="pr-bad">Partly right, and you’re out of attempts.</span> Here’s how to solve it, one step at a time. The answer is at the end. Then try a new problem.`;
    } else cur.feedback = anyMiss ? `${decoyHit ? 'Use the numbers shown on this page. ' : ''}Fix the part${filled.length > 1 ? 's' : ''} marked ✗, or go on to the next part.` : `<span class="pr-ok">✓ Nice.</span> ${left} part${left === 1 ? '' : 's'} to go.`;
    if (HUB.sure && cur.sure && cur.tries === 1 && !cur.calDone && !G()){ cur.calDone = true; cur.feedback += calNote(all); }
    if (G()) gAfter(); else if (st.open){ if (cur.solved || cur.shown) st.open = null; else { st.open.tries = cur.tries; st.open.pt = pt; } }
    save(); snap(); if (complete()){ render(); window.scrollTo(0, 0); return; }
    render();
    if (cur.shown){ const sl = $('.pr-sol'); if (sl) sl.scrollIntoView({behavior:'smooth', block:'start'}); }
    const nb = cur.solved || cur.shown ? $('[data-a=next]') : ($('.pr-in.bad:not(:disabled)') || firstField()); if (nb) nb.focus({preventScroll:!!cur.shown});
  }
  // After a "Sure / Not sure" tap: one line on how well the student judged their own answer
  const calNote = ok => ` <span class="pr-cal">${cur.sure === 'y' ? (ok ? 'You were sure, and you were right.' : 'You felt sure, but it’s not right yet. Good to find out now.') : (ok ? 'You weren’t sure, but you got it. Trust yourself a little more.' : 'You weren’t sure. Try a hint or a worked example.')}</span>`;
  function check(){
    if (multiPart(cur.inst)) return checkParts(cur.inst.parts.map((_, i) => i));
    const it = cur.inst, f = $('.pr-form'); if (!f) return;
    let resp = '';
    if (it.type === 'short-answer') return checkShort();
    if (it.type === 'numerical' || it.type === 'fill-blank' || it.type === 'label-diagram') resp = $$('.pr-in', f).map(x => x.value.trim()).join(';');
    else if (it.type === 'ranking') resp = rankOrder(it).join('');
    else if (it.type === 'matching'){ const sel = $$('.pr-in', f); if (sel.some(x => !x.value)){ cur.feedback = '<span class="pr-warn">Pick a match for each one first.</span>'; $('.pr-fb').innerHTML = cur.feedback; const e1 = sel.find(x => !x.value); if (e1) e1.focus(); return; } resp = sel.map(x => x.value).join(''); }
    else resp = $$('input[name=pr-o]:checked', f).map(x => x.value).join('');
    if (!resp.replace(/;/g, '').trim()){ cur.feedback = '<span class="pr-warn">Enter an answer first.</span>'; $('.pr-fb').innerHTML = cur.feedback; return; }
    const r = scoreItem(it, resp), T = tStat(cur.q);
    let decoyHit = false;
    if (cur.decoy && it.type === 'numerical' && r.state !== 'right') $$('.pr-in', f).forEach((x, i) => { const v = parseNum(x.value), dp = cur.decoy.parts[i]; if (dp && isFinite(v) && !withinTol(it.parts[i], v) && withinTol(dp, v)) decoyHit = true; });
    if (decoyHit && !cur.flagged && !G()){ cur.flagged = true; st.flags = (st.flags || 0) + 1; }
    cur.tries++; T.tried++; const firstTry = cur.tries === 1 && !cur.example && !(cur.hint && O.hintCost) && !ldCost(); cur.ww = null;
    const tips = [];
    if (it.type === 'numerical') $$('.pr-in', f).forEach((x, i) => { const v = parseNum(x.value), ok = withinTol(it.parts[i], v); const mk = $(`[data-m="${i}"]`, f); if (mk) mk.textContent = x.value.trim() ? (ok ? '✓' : '✗') : ''; x.classList.toggle('ok', ok); x.classList.toggle('bad', !ok && !!x.value.trim());
      if (!ok && isFinite(v)){ const m = mistakeMatch(it, i, v), sl = m && m.label ? '' : autoSlip(it, i, v); if (m && m.label) tips.push(`${it.parts.length > 1 ? `Part ${esc(it.parts[i].label)}: ` : ''}${esc(m.label)}`); else if (sl) tips.push(`${it.parts.length > 1 ? `Part ${esc(it.parts[i].label)}: ` : ''}${esc(sl)}`); else if (it.parts[i].units && isFinite(it.parts[i].value) && it.parts[i].value !== 0){ const ratio = v / it.parts[i].value; if ([1e3, 1e-3, 100, 0.01, 1e6, 1e-6].some(k => Math.abs(ratio / k - 1) < 0.02)) tips.push(`${it.parts.length > 1 ? `Part ${esc(it.parts[i].label)}: ` : ''}Check your units: you’re off by a power of ten.`); else if (Math.abs(ratio + 1) < 0.02) tips.push(`${it.parts.length > 1 ? `Part ${esc(it.parts[i].label)}: ` : ''}Check the sign.`); } } });
    if (it.type === 'numerical'){ tips.forEach(slipNote); if (decoyHit) slipNote('different numbers'); }
    if (it.type === 'fill-blank') $$('.pr-in', f).forEach((x, i) => { const ok = normWord(x.value) === normWord(it.blanks[i]); const mk = $(`[data-m="${i}"]`, f); if (mk) mk.textContent = ok ? '✓' : '✗'; });
    if (it.type === 'label-diagram') $$('.pr-in', f).forEach((x, i) => { const ok = !!normWord(x.value) && normWord(x.value) === normWord(it.labels[i].term); const mk = $(`[data-m="${i}"]`, f); if (mk) mk.textContent = x.value.trim() ? (ok ? '✓' : '✗') : ''; });
    if (it.type === 'matching') $$('.pr-in', f).forEach((x, i) => { const ok = x.value === it.left[i].ans; const mk = $(`[data-m="${i}"]`, f); if (mk) mk.textContent = ok ? '✓' : '✗'; });
    if (it.type === 'ranking'){ const mk = $('[data-m="0"]', f); if (mk) mk.textContent = r.state === 'right' ? '✓' : '✗'; if (r.state !== 'right'){ const key = it.rankKey.split(/\s*[,<>=]\s*/), o = rankOrder(it), at = o.filter((L, i) => L === key[i]).length; tips.push(at ? `${at} of ${o.length} are in the right place.` : 'None are in the right place yet.'); } }
    if (r.state === 'right'){
      cur.solved = true; T.right++; if (!G()){ st.solved++; if (firstTry) st.first++; result(cur.q, firstTry ? 'f' : 'r'); }
      rightFeedback(T, firstTry); if (!firstTry && cur.tries === 1 && ldCost()) cur.feedback += ldCostNote(); seOffer();
      if (it.type === 'numerical'){ const sn = $$('.pr-in', f).map((x, i) => sigNote(it.parts[i], x.value)).filter(Boolean); if (sn.length) cur.feedback += ` <span class="pr-sig">${sn[0]}</span>`; }
    } else {
      cur.missed = true; T.streak = 0;
      if (limited() && cur.tries >= +O.attempts){
        cur.shown = true; cur.out = true; if (!G()) result(cur.q, 's');
        cur.feedback = `<span class="pr-bad">${r.state === 'partial' ? 'Partly right' : 'Not quite'}, and that was your last attempt.</span> Here’s how to solve it, one step at a time. The answer is at the end. Then try a new problem.`;
      } else {
        const lft = limited() ? +O.attempts - cur.tries : null;
        if (it.type === 'multiple-choice') wwOffer(resp);
        cur.feedback = `${O.redo && !G() && cur.tries === 1 ? '<span class="pr-sm pr-back">This one will come back later, so you can get it right twice.</span> ' : ''}<span class="pr-bad">${r.state === 'partial' ? 'Partly right.' : 'Not yet.'}</span> ${decoyHit ? 'That answer was worked out with different numbers than the ones in your problem. Use the numbers shown on this page. ' : ''}${tips.length ? tips.join(' ') : ldPart() >= 0 ? 'Use the help steps below, one at a time, or check your work.' : O.hints !== 'off' && hintFor(it) && !cur.hint ? 'Try a hint, or check your work.' : O.example && cur.tries >= (+O.exampleAfter || 2) ? 'Look at a worked example, then try again.' : 'Check your work and try again.'}${lft != null ? ` <b>${lft} attempt${lft === 1 ? '' : 's'} left.</b>` : ''}`;
      }
    }
    if (HUB.sure && cur.sure && cur.tries === 1 && !G()) cur.feedback += calNote(r.state === 'right');
    if (G()) gAfter(); else if (st.open){ if (cur.solved || cur.shown) st.open = null; else st.open.tries = cur.tries; }
    save(); snap(); if (complete()){ render(); window.scrollTo(0, 0); return; }
    render();
    if (cur.shown){ const s = $('.pr-sol'); if (s) s.scrollIntoView({behavior:'smooth', block:'start'}); }
    const nb = cur.solved || cur.shown ? $('[data-a=next]') : ($('.pr-in.bad') || $('.pr-in') || $('input[name=pr-o]')); if (nb) nb.focus({preventScroll:!!cur.shown});
  }
  // Short answer: the student compares with the model answer and says how it went
  function checkShort(){
    const it = cur.inst, f = $('.pr-form'), x = f && $('.pr-in', f), v = x ? x.value.trim() : '';
    if (v.length < 2){ cur.feedback = '<span class="pr-warn">Write your answer first.</span>'; $('.pr-fb').innerHTML = cur.feedback; if (x) x.focus(); return; }
    cur.tries++; tStat(cur.q).tried++; snap();
    if (!it.model){ shortDone(true); return; }
    cur.sa = 1;
    cur.feedback = `<div class="pr-sub">Compare yours with the model answer</div><div class="pr-model">${it.model}</div><div class="pr-acts"><button class="pr-btn pr-go" type="button" data-a="saok">Mine has the same ideas</button><button class="pr-btn" type="button" data-a="sano">Mine is missing something</button></div>`;
    save(); render(); const b = $('[data-a=saok]'); if (b) b.focus();
  }
  function shortDone(ok){
    const it = cur.inst, T = tStat(cur.q); cur.sa = 0;
    if (ok){ const firstTry = cur.tries === 1 && !cur.example && !(cur.hint && O.hintCost) && !ldCost();
      cur.solved = true; T.right++; if (!G()){ st.solved++; if (firstTry) st.first++; result(cur.q, firstTry ? 'f' : 'r'); }
      rightFeedback(T, firstTry); if (!it.model) cur.feedback = '<span class="pr-ok">✓ Done.</span> There’s no model answer for this one, so check yours against your notes.';
      else cur.feedback = cur.feedback.replace('✓ Correct!', '✓ Nice.') + `<div class="pr-model">${it.model}</div>`; }
    else { cur.missed = true; T.streak = 0;
      if (limited() && cur.tries >= +O.attempts){ cur.shown = true; cur.out = true; if (!G()) result(cur.q, 's'); cur.feedback = 'That was your last try. Read the model answer, then try a new problem.'; }
      else cur.feedback = `<span class="pr-bad">Add what’s missing,</span> then check again.${limited() ? ` <b>${+O.attempts - cur.tries} attempt${+O.attempts - cur.tries === 1 ? '' : 's'} left.</b>` : ''}<div class="pr-model">${it.model}</div>`; }
    if (G()) gAfter(); else if (st.open){ if (cur.solved || cur.shown) st.open = null; else st.open.tries = cur.tries; }
    save(); if (complete()){ render(); window.scrollTo(0, 0); return; }
    render(); const nb = cur.solved || cur.shown ? $('[data-a=next]') : $('.pr-in'); if (nb) nb.focus();
  }
  // Ranking: drag a row onto another to move it there
  let rkDrag = '';
  root.addEventListener('dragstart', e => { const li = e.target.closest && e.target.closest('.pr-rk'); if (!li || !li.draggable) return; rkDrag = li.dataset.l; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', rkDrag); } catch {} li.classList.add('pr-rkdrag'); });
  root.addEventListener('dragover', e => { const li = e.target.closest && e.target.closest('.pr-rk'); if (!li || !rkDrag) return; e.preventDefault(); $$('.pr-rk.pr-rkover').forEach(x => x.classList.remove('pr-rkover')); if (li.dataset.l !== rkDrag) li.classList.add('pr-rkover'); });
  root.addEventListener('dragend', () => { rkDrag = ''; $$('.pr-rkdrag, .pr-rkover').forEach(x => x.classList.remove('pr-rkdrag', 'pr-rkover')); });
  root.addEventListener('drop', e => { const li = e.target.closest && e.target.closest('.pr-rk'); if (!li || !rkDrag || !cur) return; e.preventDefault(); const o = (cur.rk || rankOrder(cur.inst)).slice(), from = o.indexOf(rkDrag), to = o.indexOf(li.dataset.l); rkDrag = ''; if (from < 0 || to < 0 || from === to) return render(); o.splice(to, 0, o.splice(from, 1)[0]); cur.rk = o; snap(); render(); });
  root.addEventListener('submit', e => { e.preventDefault();
    if (e.target.dataset.f === 'ld'){ ldCheck(+e.target.dataset.r); return; }
    if (e.target.dataset.f === 'group'){ const raw = $('#pr-gc').value.trim().toUpperCase().replace(/\s+/g, ' '), c = gNorm(raw); if (c.length < 3){ $('#pr-gerr').textContent = 'Use at least 3 letters or numbers, the same ones everyone in your group types.'; $('#pr-gc').focus(); return; } const sz = $('#pr-gsz') ? +$('#pr-gsz').value : 3, me = $('#pr-gme') ? +$('#pr-gme').value : 0; if (me > sz){ $('#pr-gerr').textContent = `Pick person 1 to ${sz}, or “We share this device”.`; $('#pr-gme').focus(); return; }
      st.gcode = c; st.gshow = raw.slice(0, 24); st.gsz = sz; st.gme = me; st.mode = 'group'; save(); gOpen(gRec().k); return; }
    if (e.target.dataset.f === 'rptname'){ if (!A || !st.completedAt || st.code) return; const v = $('#pr-rn').value.trim().replace(/\s+/g, ' ').slice(0, 60), er = $('#pr-rnerr'); if (v.length < 2 || !/[A-Za-z]/.test(v)){ if (er) er.textContent = 'Type your first and last name.'; $('#pr-rn').focus(); return; } st.name = v; st.code = rptCode(); save(); render(); window.scrollTo(0, 0); return; }
    if (e.target.dataset.f === 'name'){ const v = $('#pr-nm').value.trim().replace(/\s+/g, ' '), pe = $('#pr-per'); if (v.length < 2) return; if (pe && !PERS.includes(pe.value)){ pe.focus(); return; } st.name = v; if (pe) st.per = pe.value; st.started = st.started || new Date().toISOString(); save();
      // one press starts work: go straight to the first problem (or the open one) instead of a second start screen
      if (view || cur || GROUP_OK && st.mode === 'group' || !items.length) render(); else { next(false); if (!cur) render(); } return; }
    const ae = document.activeElement; if (cur && multiPart(cur.inst) && cur.inst.parts.length > 1 && !sureGate() && ae && (ae.classList.contains('pr-in') || ae.type === 'radio') && ae.dataset.i != null){ checkParts([+ae.dataset.i]); return; }
    if (document.activeElement && document.activeElement.classList.contains('pr-eqin')){ eqCheck(); return; }
    if (sureGate()) return;
    check(); });
  // help-ladder boxes keep what the student typed when the page redraws, and the ladder stays open or folded as they left it
  root.addEventListener('input', e => { const t = e.target; if (cur && cur.ld && t && t.dataset && t.dataset.lk) cur.ld.v[t.dataset.lk] = t.value; if (t && t.closest && t.closest('.pr-form')) gFpStale(); });
  root.addEventListener('toggle', e => { if (cur && e.target && e.target.classList && e.target.classList.contains('pr-ld')) cur.ldOpen = e.target.open; }, true);
  root.addEventListener('change', e => { const t = e.target; if (t && t.closest && t.closest('.pr-form')) gFpStale(); if (t && t.matches && t.matches('[data-gk]') && G()) gOpen(+t.value); if (t && t.classList && t.classList.contains('pr-persel') && PERS.includes(t.value)){ st.per = t.value; save(); } });
  root.addEventListener('click', e => {
    if (pickChoice(e.target)) return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'flag'){ openFlag(); return; }
    if (b.dataset.rate){ rate(b.dataset.rate); const box = b.closest('.pr-rate'); if (box){ box.outerHTML = rateHTML(); const nb = $(`.pr-rate [data-rate="${b.dataset.rate}"]`); if (nb) nb.focus(); } return; }
    if (b.dataset.mode){ gMode(b.dataset.mode); return; }
    if (b.dataset.pick != null){ if (!trySkip()) return; pick = b.dataset.pick; st.pick = pick; save(); next(false); return; }
    if (cur && b.dataset.ldp != null){ ldPick(1, +b.dataset.ldp); return; }
    if (cur && b.dataset.ldi != null){ ldPick(3, +b.dataset.ldi); return; }
    if (cur && b.dataset.ldw != null){ ldWhy(+b.dataset.ldw); return; }
    if (cur && b.dataset.se != null){ sePick(+b.dataset.se); return; }
    if (cur && b.dataset.ww != null){ wwPick(+b.dataset.ww); return; }
    const a = b.dataset.a;
    if (a === 'next'){ if (trySkip()) next(false); }
    else if (a === 'skip'){ if (trySkip()) next(false); }
    else if (a === 'browse'){ openBrowse(); }
    else if (a === 'checkpart'){ if (!sureGate()) checkParts([+b.dataset.i]); }
    else if (a === 'mk'){ mkPick(b.dataset.v); }
    else if (a === 'speak'){ speak(); }
    else if (a === 'sketch'){ snap(); cur.skOpen = !cur.skOpen; render(); const s2 = $('[data-a=sketch]'); if (s2) s2.focus(); }
    else if (a === 'skmode'){ cur.skMode = b.dataset.m; $$('[data-a=skmode]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.m === cur.skMode))); }
    else if (a === 'skundo'){ (cur.sk || []).pop(); skDraw(); }
    else if (a === 'skclear'){ cur.sk = []; skDraw(); }
    else if (a === 'eqchk'){ eqCheck(); }
    else if (a === 'ldnext' && cur){ ldNext(); }
    else if (a === 'ldidea' && cur){ const i = ldPart(); if (i >= 0){ const L = ldState(i), C = ldData(i); if (C.line){ ldTouch(3); L.done[3] = true; L.sum[3] = 'Big idea: ' + C.line; L.msg[3] = `The worked solution starts from this idea: <b>${C.line}</b> Was yours the same?`; ldRedraw('[data-a=ldnext]'); } } }
    else if (a === 'ldins' && cur){ const inp = $('.pr-lin[data-lk=eq]'); if (inp){ const s0 = inp.selectionStart ?? inp.value.length, s1 = inp.selectionEnd ?? s0, t = b.dataset.s; inp.value = inp.value.slice(0, s0) + t + inp.value.slice(s1); inp.focus(); inp.setSelectionRange(s0 + t.length, s0 + t.length); if (cur.ld) cur.ld.v.eq = inp.value; } }
    else if (a === 'eqins'){ const inp = $('.pr-eqin'); if (inp){ const s0 = inp.selectionStart ?? inp.value.length, s1 = inp.selectionEnd ?? s0, t = b.dataset.s; inp.value = inp.value.slice(0, s0) + t + inp.value.slice(s1); inp.focus(); inp.setSelectionRange(s0 + t.length, s0 + t.length); cur.eqv = inp.value; } }
    else if (a === 'zin' || a === 'zout'){ zoomSet(Math.max(0.85, Math.min(1.6, Math.round((zoomOf() + (a === 'zin' ? 0.1 : -0.1)) * 100) / 100))); }
    else if (a === 'eqs'){ eqOpen = !eqOpen; snap(); render(); const e2 = $('[data-a=eqs]'); if (e2) e2.focus(); }
    else if (a === 'cx' && cur){ snap(); pgOpenConcepts(cxTopics(cur.q), cxUnit(cur.q.topic || 'General'), data.cx, root, cur.q.topic || ''); }
    else if (a === 'vplay' && cur){ const v = (Array.isArray(cur.q.videos) ? cur.q.videos : [])[+b.dataset.vi]; if (v) pgPlayVideo(Object.assign({}, v, {p:pgVideoParse(v.url)}), root); }
    else if (a === 'rkup' || a === 'rkdn'){ rankMove(b.dataset.l, a === 'rkup' ? -1 : 1); }
    else if (a === 'saok' || a === 'sano'){ shortDone(a === 'saok'); }
    else if (a === 'cert'){ view = 'cert'; render(); window.scrollTo(0, 0); }
    else if (a === 'keep'){ view = ''; next(false); }
    else if (a === 'printcert'){ if (st.code) pgRptPrint(rptData()); }
    else if (a === 'savecode'){ const code = btoa(unescape(encodeURIComponent(JSON.stringify({id:data.id, st})))); const box = document.createElement('div'); box.className = 'pr-modal'; box.innerHTML = `<div class="pr-card"><b>Your progress code</b><p class="pr-sm m0">Copy it, then open this same link on the other device and choose <b>Load progress</b>.</p><textarea class="pr-in pr-code" readonly rows="4">${code}</textarea><div class="pr-acts"><button class="pr-btn pr-go" data-x="copy">Copy code</button><button class="pr-btn" data-x="close">Close</button></div></div>`; document.body.appendChild(box); const ta = box.querySelector('textarea'); ta.select();
      box.addEventListener('click', async ev => { const x = ev.target.dataset.x; if (x === 'copy'){ try { await navigator.clipboard.writeText(code); ev.target.textContent = 'Copied'; } catch { ta.select(); document.execCommand('copy'); ev.target.textContent = 'Copied'; } } if (x === 'close' || ev.target === box) box.remove(); }); }
    else if (a === 'loadcode'){ const code = prompt('Paste your progress code:'); if (!code) return; try { const o = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if (o.id !== data.id){ alert('That code is for a different assignment.'); return; } if (!o.st || (o.st.sig && o.st.sig !== sigOf(o.st)) || (!o.st.sig && O.v >= 2)){ alert('That progress code was changed, so it can’t be loaded.'); return; } const sk = Math.max(st.skips || 0, o.st.skips || 0), fl = Math.max(st.flags || 0, o.st.flags || 0); st = o.st; st.skips = sk; st.flags = fl; topics.forEach(t => { st.topics[t] = st.topics[t] || {streak:0, done:false, right:0, tried:0}; }); save(); cur = null; view = st.completedAt ? 'cert' : ''; render(); } catch { alert('That code didn’t work. Copy the whole code and try again.'); } }
    else if (a === 'rename'){ if (A) return; const v = prompt('Your name, as it appears in Google Classroom:', st.name || ''); if (v == null) return; const nm = v.trim().replace(/\s+/g, ' ').slice(0, 60); if (nm.length < 2) return; st.name = nm; save(); render(); }
    else if (a === 'stop'){ snap(); view = 'done'; render(); window.scrollTo(0, 0); }
    else if (a === 'resume'){ view = ''; if (cur && !cur.solved && !cur.shown) render(); else next(false); }
    else if (a === 'redo'){ const P = PS(); st.re = st.re || {}; items.forEach(q => { if (/^[sk]$/.test(P[q.id] || '')){ delete P[q.id]; st.re[q.id] = 1; } }); view = ''; pick = ''; st.pick = ''; st.atId = ''; cur = null; save(); next(false); }
    else if (a === 'again'){ if (!confirm('Start over with new numbers? Your results for this set on this device will be cleared.')) return; st.ps = {}; st.re = {}; st.deck = null; st.atId = ''; st.solved = 0; st.first = 0; st.open = null; topics.forEach(t => { st.topics[t] = {streak:0, done:false, right:0, tried:0}; }); view = ''; pick = ''; st.pick = ''; cur = null; save(); next(false); }
    else if (a === 'hub' && typeof HUB.back === 'function'){ if (speaking && TTS){ speechSynthesis.cancel(); speaking = false; } save(); HUB.back(); }
    else if (a === 'sure' && cur){ snap(); cur.sure = cur.sure === b.dataset.v ? '' : b.dataset.v; render(); const s2 = $(`[data-a=sure][data-v="${b.dataset.v}"]`); if (s2) s2.focus(); }
    else if (a === 'gprev'){ if (cur && cur.gk) gOpen(cur.gk - 1); }
    else if (a === 'gnext'){ if (cur && cur.gk != null) gOpen(cur.gk + 1); }
    else if (a === 'gleave'){ st.gcode = ''; save(); cur = null; render(); const i = $('#pr-gc'); if (i){ i.focus(); i.select(); } }
    else if (a === 'gfp'){ if (cur && G()) gFpShow(); }
    else if (a === 'gnew'){ const i = $('#pr-gc'); if (i){ i.value = gMakeCode(); i.focus(); i.select(); } }
    else if (a === 'same'){ if (trySkip()) next(true); }
    else if (a === 'solx'){ snap(); cur.solx = !cur.solx; render(); const b = $('[data-a=solx]'); if (b) b.focus(); }
    else if (a === 'example'){ snap(); cur.example = mk(cur.q, G() ? gSeed(cur.gk, 'ex') : seed()); render(); }
    else if (a === 'hint'){ snap(); cur.hint = true; if (st.open && !G()){ st.open.hint = true; save(); } render(); const h = $('.pr-hint'); if (h) h.scrollIntoView({block:'nearest'}); }
    else if (a === 'show'){ snap(); cur.shown = true; cur.missed = true; cur.btnShow = true; cur.feedback = G() ? 'Here’s how to solve it, one step at a time, with the answer at the end. Talk it through with your group, then go on.' : 'Here’s how to solve it, one step at a time. The answer is at the end. Then try a new problem.'; if (G()) gMark('shown'); else { st.topics[cur.q.topic || 'General'].streak = 0; st.open = null; result(cur.q, 's'); } save(); render(); }
    else if (a === 'reset'){ if (!confirm('Start over? Your progress will be cleared on this device.')) return; topics.forEach(t => { st.topics[t] = {streak:0, done:false, right:0, tried:0}; }); st.solved = 0; st.first = 0; st.open = null; st.groups = {}; st.ps = {}; st.re = {}; st.deck = null; st.atId = ''; view = ''; save(); cur = null; if (G()) gOpen(0, true); else render(); }
  });
  // AI guard: copying the problem either is blocked or gives the same problem with different numbers.
  // An answer that matches the copied numbers (and not the student's own) is counted on the certificate.
  function decoyFor(c){
    for (let k = 0; k < 12; k++){ const d = mk(c.q, seed());
      if (c.inst.type !== 'numerical' || d.parts.every((p, i) => c.inst.parts[i] && !withinTol(c.inst.parts[i], p.value) && !withinTol(p, c.inst.parts[i].value))) return d; }
    return mk(c.q, seed());
  }
  const plainText = html => { const d = document.createElement('div'); d.innerHTML = html.replace(/<(br|\/p|\/div|\/li|\/h\d|\/figcaption|\/figure|\/tr)[^>]*>/gi, '$&\n').replace(/<(div|p|li|tr|figure|figcaption|h\d)(?=[\s>])/gi, '\n$&').replace(/<\/(td|th|span)>/gi, '$& '); d.querySelectorAll('svg, script, style, .sr-only').forEach(x => x.remove()); return d.textContent.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim().replace(/^[.\s]+/, ''); };
  function guardCopy(e){
    if (O.aiGuard === 'off' || !cur || view === 'cert') return;
    const t = e.target && e.target.closest ? e.target : document.activeElement;
    if (t && t.closest && t.closest('input, textarea, .pr-modal')) return;
    const sl = window.getSelection ? window.getSelection() : null, sel = String(sl || '');
    const inQ = n => { const el = n && (n.nodeType === 1 ? n : n.parentElement); return !!(el && el.closest && el.closest('.pr-paper')); };
    if (e.type === 'copy' || e.type === 'cut'){ if (!sl || !sl.rangeCount || !(inQ(sl.anchorNode) || inQ(sl.focusNode) || inQ(sl.getRangeAt(0).commonAncestorContainer) || (sl.getRangeAt(0).commonAncestorContainer.querySelector && sl.getRangeAt(0).commonAncestorContainer.querySelector('.pr-paper')))) return; }
    if (!sel.trim() && e.type === 'copy') return;
    e.preventDefault();
    if (O.aiGuard === 'block' || e.type === 'contextmenu' && O.aiGuard === 'block'){ const fb = $('.pr-fb'); if (fb) fb.innerHTML = '<span class="pr-warn">Copying problems is turned off for this practice. Work it out on paper.</span>'; return; }
    if (e.type !== 'copy' && e.type !== 'cut') return;
    cur.decoy = cur.decoy || decoyFor(cur);
    const txt = plainText(questionHTML(cur.decoy, cfg, 'exam'));
    try { e.clipboardData.setData('text/plain', txt); e.clipboardData.setData('text/html', esc(txt).replace(/\n/g, '<br>')); } catch {}
  }
  ['copy', 'cut'].forEach(ev => root.addEventListener(ev, guardCopy));
  root.addEventListener('contextmenu', e => { if (O.aiGuard === 'block' && e.target.closest('.pr-paper')) e.preventDefault(); });
  root.addEventListener('dragstart', e => { if (O.aiGuard !== 'off' && e.target.closest && e.target.closest('.pr-paper')) e.preventDefault(); });
  if (O.aiGuard === 'block') root.classList.add('pr-nocopy');
  root._cur = () => cur;
  root._mk = (q, sd) => mk(q, sd >>> 0); root._twin = c => c || cur ? twinOf(c || cur) : null; root._ldData = i => cur ? ldData(i) : null; root._LM = LM; root._unitOK = (t, w) => unitOK(t, w);
  setTimeout(() => { rateFlush(); flagFlush(); if (LIVE) liveSend(); }, 1500);
  function openSolo(){ cur = null;
    if (st.open && !st.completedAt){ const q0 = items.find(x => x.id === st.open.id); if (q0){ lastId = q0.id; cur = {q:q0, sd:st.open.seed, inst:mk(q0, st.open.seed), tries:st.open.tries || 0, missed:(st.open.tries || 0) > 0, solved:false, shown:false, out:false, hint:!!st.open.hint, example:null, feedback:'', vals:null, ldMax:+st.open.lm || 0}; if (st.open.pt && multiPart(cur.inst) && st.open.pt.length === cur.inst.parts.length){ cur.pt = st.open.pt; const P = cur.inst.parts; cur.vals = {v:cur.pt.filter((x, i) => P[i].kind !== 'choice').map(x => x.ok || x.out ? x.v : ''), sel:[], m:cur.pt.map((x, i) => P[i].kind === 'short' ? '' : x.ok ? '✓' : x.out ? '✗' : ''), cls:[], ps:[].concat(...P.map((p, i) => p.kind === 'choice' ? p.options.map(o => !!(cur.pt[i].ok || cur.pt[i].out) && cur.pt[i].v === o.letter) : []))}; } } }
  }
  if (G()) gOpen(gRec().k, true); else { openSolo(); if (HUB.start && !cur && !view && !NONAME() && st.mode !== 'group'){ next(false); if (!cur) render(); } else render(); }
}
/* ---------- The study hub: what a course's students open from its one class link (#class=) ----------
   Like practiceRun, classRun only uses the core engine and practiceRun, so it can run on a light student page later.
   m is the class settings (resolved): u = [[unit, [[topic, code, open from, open until, [item indexes]]…]]…], items, opts,
   pp = the course's periods, tw = {period:[from, to]} test windows, rep = progress goes to the teacher's sheet, pv = teacher preview.
   Everything the student does stays in this browser (localStorage), except topic progress when the teacher turned reporting on. */
// Habit milestones: earned for how a student studies, never for scores. The hub shows them only to the student; the teacher's
// Student site view lists one student's only when that student ticked “show my teacher” on a handed-in file.
const HUB_MS = [
    ['plan', 'Planned a session and looked back', 'Planning, then checking how it went, helps you study smarter next time.', 'Make a plan at the start, do some work, then say how it went.'],
    ['rv1', 'First spaced review', 'Remembering on a new day is what makes it last.', 'Do a problem in Review today.'],
    ['wk3', 'Studied on 3 days in one week', 'Short sessions on different days beat one long cram.', 'Try 3 or more problems on 3 different days in a week.'],
    ['back', 'Came back to a missed problem and got it right', 'Fixing a miss on a later day is one of the best ways to learn.', 'On a later day, get a problem you missed right on the first try.'],
    ['less', 'Used less help on a topic', 'Doing more of the thinking yourself gets you ready for the test.', 'On a later day, get problems in a topic right with fewer help steps.'],
    ['nm10', 'Named your mistake 10 times', 'Naming a mistake helps you catch it next time.', 'After a miss, tap what kind of mistake it was.'],
    ['pt1', 'Guessed your practice test score within 1', 'Knowing what you know shows you what to study next.', 'Guess your score before a practice test, answer at least 3, and get at least 1 right.'],
    ['focus', 'Did 2 focus rounds in one day', 'Short, focused rounds with real breaks get more done than one long, distracted stretch.', 'Use the focus timer for two rounds of 10 minutes or more in one day.'],
    ['early', 'Finished an assigned set early', 'Finishing before the last day leaves time to review.', 'Finish an assigned set before the day it’s due.']];
// A study hub record's signature (classRun signs each save with it; the teacher's Student site view checks handed-in progress files with it).
// sid is the class id (with "pv" in front for a preview). Parts are only signed once they exist, so older records still check.
function hubSig(sid, o){
  const has = x => !!x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).length > 0;
  const plAny = Array.isArray(o.pl) && o.pl.length > 0 || has(o.ms) || has(o.pq), acAny = has(o.ac), rvAny = [o.rv, o.tr, o.mk].some(x => Array.isArray(x) && x.length);
  const snAny = has(o.sn), ptAny = Array.isArray(o.pt) && o.pt.length > 0 || has(o.sg);
  return pgCertCode(sid, 'hub', JSON.stringify([o.per || '', o.name || '', o.att || [], o.wu || [], o.wuDay || '', o.last || '', o.perLog || []].concat(Array.isArray(o.ex) && o.ex.length ? [o.ex] : []).concat(rvAny ? [o.rv || [], o.tr || [], o.mk || []] : []).concat(snAny || o.rd ? [snAny ? o.sn : {}, o.rd || null] : []).concat(ptAny ? [o.pt || [], o.sg || {}] : []).concat(acAny ? [o.ac] : []).concat(plAny ? [o.pl || [], o.ms || {}, o.pq || {}] : []).concat(Array.isArray(o.fc) && o.fc.length ? [o.fc] : [])), 0);
}
function classRun(m, root){
  if (m && m.sy) symStyleSet(m.sy);   // the teacher's force symbols (Settings → Symbols)
  const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const PV = !!m.pv, ID = String(m.id || 'class').replace(/[^\w-]/g, '').slice(0, 24) || 'class', SID = (PV ? 'pv' : '') + ID;
  const HKEY = 'physgen-hub-' + SID, SETK = 'physgen-practice-hub:' + SID + ':', MAXK = 'physgen-practice-max-hub:' + SID + ':';
  const items = Array.isArray(m.items) ? m.items : [], DAY = 864e5, now = () => Date.now();
  // ---- A teacher's study link (#class=…!w=…): "Here's what to work on". It is kept on this device (with its problems) so the card
  // stays when the student opens the plain class link later, until they hide it or 30 days pass. t: [{name, code, ids}], p: [{label, id}].
  const WK = 'physgen-hubw-' + SID; let FO = null;
  try { FO = JSON.parse(localStorage.getItem(WK) || 'null'); } catch {}
  if (m.w && typeof m.w === 'object' && Array.isArray(m.w.items)){ const w = m.w, wi = w.items, idOf = i => wi[i] && wi[i].id ? String(wi[i].id) : '';
    if (!FO || FO.id !== w.id) FO = {id:String(w.id || ''), d:now(), x:0};
    Object.assign(FO, {k:w.k === 'c' ? 'c' : 'r', n:String(w.n || '').slice(0, 80), items:wi.filter(q => q && q.id),
      t:(Array.isArray(w.t) ? w.t : []).slice(0, 6).map(x => Array.isArray(x) ? {name:String(x[0] || '').slice(0, 80), code:String(x[1] || '').slice(0, 12), ids:(Array.isArray(x[2]) ? x[2] : []).map(idOf).filter(Boolean)} : null).filter(x => x && x.code),
      p:(Array.isArray(w.p) ? w.p : []).slice(0, 12).map(x => Array.isArray(x) ? {label:String(x[0] || '').slice(0, 40), id:idOf(x[1])} : null).filter(x => x && x.id)});
    try { localStorage.setItem(WK, JSON.stringify(FO)); } catch {} }
  if (FO && (typeof FO !== 'object' || !Array.isArray(FO.items) || !Array.isArray(FO.t) || !Array.isArray(FO.p) || now() - (+FO.d || 0) > 30 * DAY)){ FO = null; try { localStorage.removeItem(WK); } catch {} }
  if (FO) FO.items.forEach(q => { if (q && q.id && !items.some(x => x && x.id === q.id)) items.push(q); });
  const foIds = () => FO && !FO.x ? new Set(FO.p.map(x => x.id).concat(...FO.t.map(t => t.ids))) : new Set();
  const RT = typeof m.rt === 'string' && /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(m.rt) ? m.rt : '';
  // Nothing about a student leaves the device: an older link's reporting setting (m.rep) is ignored.
  // The one exception is the anonymous "How spicy was this problem?" rating (no name, period or progress), which goes to the teacher's ratings sheet (RT).
  const REP = false;
  const PERS = (Array.isArray(m.pp) ? m.pp : []).map(x => String(x).trim().slice(0, 24)).filter(Boolean).slice(0, 20);
  const perLabel = x => /^\d{1,2}[A-Za-z]?$/.test(x) ? 'Period ' + x : x;
  const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const today = () => dayKey(now());
  const plural = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + 's')}`;
  // Unlock rules from the teacher (uo: {f: opens on a day, q: after the unit before it is finished}; a topic's 6th item: after the topic above it)
  const DAYRX = /^\d{4}-\d\d-\d\d$/, lockO = o => o && typeof o === 'object' && !Array.isArray(o) ? {f:DAYRX.test(o.f || '') ? o.f : '', q:!!o.q, o:!!o.o} : {f:'', q:false, o:false};
  const units = (Array.isArray(m.u) ? m.u : []).map(([name, ts, uo]) => ({name:String(name), lk:lockO(uo), topics:(Array.isArray(ts) ? ts : []).map(([t, code, from, to, idx, q]) => ({unit:String(name), name:String(t), code:String(code), from:from || '', to:to || '', q:!!q, qs:(Array.isArray(idx) ? idx : []).map(i => items[i]).filter(Boolean)}))}));
  units.forEach(u => u.topics.forEach(t => { t.u = u; }));
  const allT = units.flatMap(u => u.topics);
  const dayShow = v => new Date(v + 'T12:00').toLocaleDateString(undefined, {weekday:'short', month:'short', day:'numeric'});
  // Finished, for unlocking what comes after: a topic once it's Solid or every problem in it is done (kept in H.fin, so it never locks again),
  // a unit once all its topics are, a set once its goal is reached (H.ac)
  const tFinNow = (t, D) => t.qs.length > 0 && (tStatus(t) === 'solid' || tDone(t, D || doneIds()) >= t.qs.length);
  const tFin = (t, D) => !!(H.fin && H.fin[t.code]) || tFinNow(t, D);
  const uFin = (u, D) => u.topics.filter(t => t.qs.length).every(t => tFin(t, D));
  const finMark = () => { let D = null; allT.forEach(t => { if (!H.fin[t.code] && t.qs.length && tFinNow(t, D || (D = doneIds()))) H.fin[t.code] = dnum(now()); }); };
  // Why a unit or topic is still locked: {d: the day it opens} or {after: what to finish first}; null when it isn't
  // Dates that unlock work follow the web server's clock, not the device's, so changing the computer's clock can't open anything early.
  // The day is the teacher's (m.tz). Offline, it's the last day the server gave (H.tt, in the signed record); with none, dated items stay locked.
  const TZ = typeof m.tz === 'string' && /^[\w+\-/]{1,60}$/.test(m.tz) ? m.tz : '';
  const dayIn = t => { if (TZ) try { const v = new Date(t).toLocaleDateString('en-CA', {timeZone:TZ}); if (DAYRX.test(v)) return v; } catch {} return dayKey(t); };
  let SRV = null;   // {s: the server's time, p: performance.now() then}; performance.now() keeps counting the same when the clock is changed
  const srvNow = () => SRV ? SRV.s + (performance.now() - SRV.p) : null;
  const lockDay = () => { const t = srvNow(); return t != null ? dayIn(t) : +H.tt > 0 ? dayIn(+H.tt) : ''; };
  async function srvSync(){
    try { const t0 = performance.now(), r = await fetch(location.href.split('#')[0], {method:'HEAD', cache:'no-store'}), t1 = performance.now(), d = Date.parse(r.headers.get('date') || '');
      if (isNaN(d) || !root.isConnected) return; SRV = {s:d + 500, p:(t0 + t1) / 2}; fresh(); save(); if (view !== 'run' && view !== 'ptrun') render(); } catch {}
  }
  function uLock(u, D){ const d = lockDay(); if (u.lk.f && d < u.lk.f) return {d:u.lk.f};
    const i = units.indexOf(u), prev = i > 0 ? units[i - 1] : null; if (u.lk.q && prev && !uFin(prev, D)) return {after:prev.name, unit:1}; return null; }
  function tLock(t, D){ const ul = uLock(t.u, D); if (ul) return ul; if (t.from && lockDay() < t.from) return {d:t.from};
    const ts = t.u.topics, i = ts.indexOf(t), prev = i > 0 ? ts[i - 1] : null; if (t.q && prev && !tFin(prev, D)) return {after:prev.name}; return null; }
  const LOCK_ICO = '<svg class="hb-lki" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  const lockTxt = L => !L ? '' : L.d ? `Opens ${dayShow(L.d)}${!SRV && today() >= L.d ? '. Connect to the internet to open it' : ''}` : `Opens after you finish ${L.unit ? 'the ' : ''}“${L.after}”${L.unit ? ' unit' : ''}`;
  const isOpen = t => { const d = today(); return t.qs.length > 0 && (!t.to || d <= t.to) && !tLock(t); };
  // shown on the hub with a lock: not open yet, and not past its end date
  const isLater = t => t.qs.length > 0 && (!t.to || today() <= t.to) && !!tLock(t);
  const openT = () => allT.filter(isOpen);
  const tByCode = c => allT.find(t => t.code === c);
  // ---- Assigned sets (m.as): [[id, name, due (or {period: due}), goal (0: finish every question, N: N right on the first try), [items], key]] ----
  const AS = (Array.isArray(m.as) ? m.as : []).map(a => Array.isArray(a) ? {id:String(a[0] || '').replace(/\W/g, '').slice(0, 12), name:String(a[1] || 'Assigned set').slice(0, 80), due:a[2] && typeof a[2] === 'object' ? a[2] : String(a[2] || ''), goal:Math.max(0, Math.min(50, Math.round(+a[3] || 0))), qs:(Array.isArray(a[4]) ? a[4] : []).map(i => items[i]).filter(Boolean), key:String(a[5] || ''), lk:lockO(a[6])} : null).filter(a => a && a.id && a.qs.length);
  // a set that opens on a day, or after the set before it (in the teacher's order) is finished
  const asLock = a => { if (a.lk.f && lockDay() < a.lk.f) return {d:a.lk.f}; const i = AS.indexOf(a), prev = i > 0 ? AS[i - 1] : null; if (a.lk.q && prev && !H.ac[prev.id]) return {after:prev.name}; return null; };
  // a set with a due date per period: the student's period's date, or the earliest one when they haven't picked a period
  const asDueS = (a, per) => typeof a.due === 'object' ? (PV || !(per || H.per) || !PERS.includes(per || H.per) ? Object.values(a.due).filter(Boolean).sort()[0] : a.due[per || H.per]) : a.due;
  const asDue = (a, per) => { const v = asDueS(a, per), t = v ? new Date(v) : null; return t && !isNaN(t) ? t : null; };
  const myAs = () => AS.filter(a => asDue(a));
  const topicOfQ = id => (openT().find(t => t.qs.some(q => q.id === id)) || allT.find(t => t.qs.some(q => q.id === id)) || {}).code || '';
  // This student's hub record, signed like practice progress so an edited one is caught
  const sigH = o => hubSig(SID, o);
  let H, note = '';
  function load(){ try { const o = JSON.parse(localStorage.getItem(HKEY) || '{}'); if (o && o.sig && o.sig !== sigH(o)){ note = 'Your saved study record was changed outside this page, so it was reset.'; return {per:o.per, name:o.name, perLog:o.perLog}; } return o && typeof o === 'object' ? o : {}; } catch { return {}; } }
  const norm = o => { o = o && typeof o === 'object' ? o : {}; ['att', 'wu', 'perLog', 'ex', 'rv', 'tr', 'mk', 'pt', 'pl', 'fc'].forEach(k => { if (!Array.isArray(o[k])) o[k] = []; }); ['sn', 'sg', 'ac', 'ms', 'pq', 'fin'].forEach(k => { if (!o[k] || typeof o[k] !== 'object' || Array.isArray(o[k])) o[k] = {}; }); return o; };
  // Read the record again before each change, so two tabs of the hub never write over each other's work
  let DC = null;   // doneIds, worked out once per change (the unlock checks ask for it often)
  const fresh = () => { DC = null; H = norm(load()); return H; };
  fresh();
  const save = () => { H.att = H.att.slice(-1500); H.wu = H.wu.slice(-200); H.perLog = H.perLog.slice(-10); H.ex = H.ex.slice(-500); H.pt = H.pt.slice(-30); H.fc = H.fc.filter(x => x && typeof x === 'object' && +x.d > 0).slice(-300); H.pl = H.pl.filter(x => x && typeof x === 'object' && +x.d > 0).slice(-PL_MAX); if (Array.isArray(H.pq.sn)) H.pq.sn = H.pq.sn.slice(-20); DC = null; if (SRV) H.tt = Math.max(+H.tt || 0, Math.round(srvNow())); rvPrune(); msCheck(); finMark(); H.sig = sigH(H); try { localStorage.setItem(HKEY, JSON.stringify(H)); } catch {} };
  const logPer = p => { if (p) H.perLog.push({p:String(p).slice(0, 24), d:now()}); };
  const pst = code => { try { return JSON.parse(localStorage.getItem(SETK + code) || '{}') || {}; } catch { return {}; } };
  // Results: a question counts as done once it was right (first try or later) anywhere in the hub
  const doneIds = () => DC || (DC = doneIdsNow());
  const doneIdsNow = () => { const s = new Set(H.att.filter(a => a.r === 'f' || a.r === 'r').map(a => a.q)); allT.forEach(t => { const ps = pst(t.code).ps || {}; Object.keys(ps).forEach(id => { if (/^[fr]$/.test(ps[id])) s.add(id); }); }); return s; };
  const tDone = (t, D) => t.qs.filter(q => D.has(q.id)).length;
  // A topic's status, from this device's attempts in it
  function tStatus(t){
    const A = H.att.filter(a => a.t === t.code); if (!A.length) return 'new';
    const last = A[A.length - 1], recent = A.slice(-3), miss = recent.filter(a => a.r !== 'f').length, firstIds = new Set(A.filter(a => a.r === 'f').map(a => a.q));
    if (now() - last.d > 7 * DAY || (recent.length >= 3 && miss >= 2)) return 'review';
    if (firstIds.size >= Math.min(3, t.qs.length) && last.r === 'f') return 'solid';
    return 'going';
  }
  const ST_LABEL = {new:'Not started', going:'Practicing', solid:'Solid', review:'Needs review'};
  // ---- Missed list and Review today ----
  // H.rv: one entry per question missed (or right only after help): q, t topic, f first missed, m last missed, n misses, k kind of mistake (kg: the page's guess),
  //   s the day the schedule started, g the step (0..3), due the day it comes back, x when it was learned (right on the first try at the 14-day review), u last change.
  // H.tr: Solid topics coming back on the same schedule (t, s, g, due, u). H.mk: every miss with its kind of mistake, for the totals.
  // Days are whole local days, so a review is due from midnight on.  Spacing: 1, 3, 7 and 14 days after the miss.
  const GAPS = [1, 3, 7, 14], RV_MAX = 8, RV_CAP = 150, MK_CAP = 300, SN_CAP = 300;
  const dnum = t => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };   // the local calendar day, counted the same in every time zone
  const dshow = n => new Date(n * DAY).toLocaleDateString(undefined, {weekday:'short', month:'short', day:'numeric', timeZone:'UTC'});
  const qById = id => items.find(q => q.id === id);
  // open: in an open topic, an assigned set, or the teacher's study link
  const qOpen = id => openT().some(t => t.qs.some(q => q.id === id)) || myAs().filter(a => H.ac[a.id] || !asLock(a)).some(a => a.qs.some(q => q.id === id)) || foIds().has(id);
  const unitOf = code => { const t = tByCode(code); return t ? t.unit : ''; };
  function rvPrune(){
    const d = dnum(now()), codes = new Set(allT.map(t => t.code));
    H.rv = H.rv.filter(x => x && typeof x === 'object' && x.q && !(x.x && now() - x.x > 30 * DAY));   // learned ones leave after 30 days
    if (H.rv.length > RV_CAP){ const keep = H.rv.slice().sort((a, b) => (!!b.x === !!a.x ? (b.u || 0) - (a.u || 0) : a.x ? 1 : -1)).slice(0, RV_CAP); H.rv = H.rv.filter(x => keep.includes(x)); }
    H.tr = H.tr.filter(x => x && codes.has(x.t)).slice(-100);
    H.mk = H.mk.filter(x => x && now() - x.d < 180 * DAY).slice(-MK_CAP);
    const ks = Object.keys(H.sn); if (ks.length > SN_CAP) ks.slice(0, ks.length - SN_CAP).forEach(k => delete H.sn[k]);
    if (H.rd && H.rd.day !== d) delete H.rd;
  }
  // a right first try with no help, when it was due, moves it to the next gap; after the 14-day one a missed problem is learned, and a topic keeps coming back every 14 days.
  // The next gap counts from the day the review was done (1 -> 3 -> 7 -> 14 days after the miss when on time), so a late review never brings the next one too soon.
  function rvStep(x, d, learn){
    x.u = now(); const g0 = Math.max(0, Math.min(GAPS.length - 1, +x.g || 0)); x.g = g0 + 1;
    if (x.g >= GAPS.length){ if (learn){ x.x = now(); return; } x.g = GAPS.length - 1; x.due = d + GAPS[x.g]; return; }
    x.due = d + GAPS[x.g] - GAPS[g0];
  }
  // right on the first try but with help steps: not remembered yet, so it stays on the same step and comes back tomorrow
  const rvHold = (x, d) => Object.assign(x, {due:d + 1, u:now()});
  const rvMiss = (x, d) => Object.assign(x, {s:d, g:0, due:d + GAPS[0], x:0, u:now()});
  // what Review today holds: due missed problems first, then due Solid topics (one problem each), at most 8 a day, mixed so neighbours differ
  const rdToday = () => H.rd && H.rd.day === dnum(now()) ? H.rd : null;
  function rvCands(){
    const d = dnum(now()), rd = rdToday(), done = new Set(rd ? rd.done : []), room = Math.max(0, RV_MAX - done.size);
    const ms = H.rv.filter(x => !x.x && x.due <= d && !done.has(x.q) && qById(x.q) && qOpen(x.q)).sort((a, b) => a.due - b.due || (a.m || 0) - (b.m || 0)).map(x => ({q:x.q, t:x.t && tByCode(x.t) ? x.t : topicOfQ(x.q), w:'m'}));
    const ts = H.tr.filter(x => x.due <= d && tByCode(x.t) && isOpen(tByCode(x.t)) && !(rd && rd.list.some(y => y.w === 't' && y.t === x.t && done.has(y.q)))).sort((a, b) => a.due - b.due).map(x => ({t:x.t, w:'t'}));
    const nT = Math.min(ts.length, Math.max(room - ms.length, Math.min(3, room >> 1)));
    return ms.slice(0, room - nT).concat(ts.slice(0, nT));
  }
  const rvCount = () => rvCands().length;
  // all due misses and topics that are open, before the cap of 8 a day: the rest come back tomorrow
  const rvDueAll = () => { const d = dnum(now()); return H.rv.filter(x => !x.x && x.due <= d && qById(x.q) && qOpen(x.q)).length + H.tr.filter(x => x.due <= d && tByCode(x.t) && isOpen(tByCode(x.t))).length; };
  // Interleave: each next problem from a different unit (then topic) than the one before, taking from the biggest group first
  function rvMix(list){
    const out = [], rest = list.slice();
    while (rest.length){ const p = out[out.length - 1], sc = x => p ? (unitOf(x.t) === unitOf(p.t) ? 2 : 0) + (x.t === p.t ? 1 : 0) : 0, left = x => rest.filter(y => unitOf(y.t) === unitOf(x.t)).length;
      let b = 0; rest.forEach((x, i) => { if (sc(x) < sc(rest[b]) || sc(x) === sc(rest[b]) && left(x) > left(rest[b])) b = i; }); out.push(rest.splice(b, 1)[0]); }
    return out;
  }
  function rvBuild(){
    const c = rvCands(), last = {}, list = [], taken = new Set(c.filter(x => x.w === 'm').map(x => x.q)), onList = new Set(H.rv.filter(x => !x.x).map(x => x.q));
    H.att.forEach(a => { last[a.q] = Math.max(last[a.q] || 0, a.d); });
    c.forEach(x => { if (x.w === 'm'){ list.push(x); return; }
      const T = tByCode(x.t), pool = T.qs.filter(q => !taken.has(q.id)), pref = pool.filter(q => !onList.has(q.id)), q = (pref.length ? pref : pool).slice().sort((a, b) => (last[a.id] || 0) - (last[b.id] || 0) || Math.random() - .5)[0];
      if (q){ taken.add(q.id); list.push({q:q.id, t:x.t, w:'t'}); } });
    return rvMix(list);
  }
  // after every answer in the hub
  function rvAfter(a, t, kind){
    const d = dnum(now()), id = String(a.id), rd = rdToday(), slot = kind === 'rv' && rd ? rd.list.find(x => x.q === id) : null;
    if (a.h){ const L = Array.isArray(H.sn[id]) ? H.sn[id] : []; delete H.sn[id]; H.sn[id] = L.filter(x => x !== a.h).concat([a.h]).slice(-4); }
    if (slot && a.v !== 'k' && !rd.done.includes(id)) rd.done.push(id);   // a skip is not a review: it stays due
    let x = H.rv.find(y => y.q === id); const T = slot && slot.w === 't' ? H.tr.find(y => y.t === slot.t) : null;
    if (a.v === 'r' || a.v === 's'){
      if (!x){ x = {q:id, f:now(), n:0}; H.rv.push(x); }
      rvMiss(x, d); x.t = t || x.t || ''; x.m = now(); x.n = (+x.n || 0) + 1; x.k = a.mk || ''; x.kg = a.mk ? 1 : 0; x.r = a.v === 'r' && !(+a.tries > 1) ? 'h' : a.v;   // h: right on the first try, but only after help
      H.mk.push(Object.assign({d:now(), q:id, k:a.mk || '', g:a.mk ? 1 : 0}, x.r === 'h' ? {h:1} : {}));
      if (T) rvMiss(T, d);
    } else if (a.v === 'f'){
      const helped = +a.l > 0;
      if (x && !x.x && x.due <= d) (helped ? rvHold : rvStep)(x, d, true);
      if (T && T.due <= d) (helped ? rvHold : rvStep)(T, d, false);
    }
    const TT = t && tByCode(t); if (TT && !H.tr.some(y => y.t === t) && tStatus(TT) === 'solid') H.tr.push({t, s:d, g:0, due:d + GAPS[0], u:now()});
  }
  function rvMistake(e){ const id = String(e.id || ''), k = String(e.k || ''); if (!MK_TIP[k]) return; const x = H.rv.find(y => y.q === id); if (x){ x.k = k; x.kg = 0; x.u = now(); }
    for (let i = H.mk.length - 1; i >= 0; i--) if (H.mk[i].q === id){ H.mk[i].k = k; H.mk[i].g = 0; break; } }
  // mistake totals: "Most of your misses were units or sig figs"
  function mkTotals(){ const c = {}; H.mk.forEach(x => { if (x.k && MK_TIP[x.k]) c[x.k] = (c[x.k] || 0) + 1; }); const n = Object.values(c).reduce((a, b) => a + b, 0), top = Object.keys(c).sort((a, b) => c[b] - c[a] || MK_TYPES.findIndex(y => y[0] === a) - MK_TYPES.findIndex(y => y[0] === b))[0] || '';
    const second = Object.keys(c).filter(k => k !== top).reduce((a, k) => Math.max(a, c[k]), 0); if (top && (c[top] < 2 || c[top] === second)) return {c, n, top:'', line:''};   // no pattern yet
    return {c, n, top, line:top ? (c[top] * 2 > n ? `Most of your trouble was ${MK_SHORT[top]}` : `Your most common trouble: ${MK_SHORT[top]}`) + ` (${c[top]} of ${n}).` : ''}; }
  // The test window for this student's period
  const winOf = p => { const w = m.tw && p && m.tw[p]; if (!Array.isArray(w) || !w[0] || !w[1]) return null; const a = new Date(w[0]), b = new Date(w[1]); return isNaN(a) || isNaN(b) ? null : {a, b}; };
  // the server's clock when the page has it, so a changed computer clock doesn't skip a test window
  const winOn = p => { const w = winOf(p), t = srvNow() != null ? srvNow() : now(); return !!w && t >= w.a.getTime() && t <= w.b.getTime(); };
  // Closed when the test window is on for this student's period, or for any period they picked in the last 2 weeks
  // (so changing period doesn't open the hub during their own test)
  // (with no period picked, while any period's test window is on)
  const closedPer = () => !PV && PERS.length && !PERS.includes(H.per) ? PERS.find(winOn) || '' : [H.per].concat(H.perLog.filter(x => now() - x.d < 14 * DAY).map(x => x.p)).find(p => p && PERS.includes(p) && winOn(p)) || '';
  const closedNow = () => !!closedPer();
  let view = 'hub', sub = null;
  // Picking a period is optional (it sets due dates and test windows). It is asked only when the student opens it.
  let perAsk = false;
  const needFirst = () => !PV && perAsk && PERS.length > 0;
  // First name and last initial: "maya rodriguez" → "Maya R."
  const nameFix = v => { const w = String(v || '').trim().replace(/\s+/g, ' ').split(' ').filter(Boolean); if (w.length < 2) return ''; const cap = x => x.charAt(0).toUpperCase() + x.slice(1); return cap(w[0].slice(0, 20)) + ' ' + w[w.length - 1].charAt(0).toUpperCase() + '.'; };
  const privacy = () => REP ? 'Your teacher sees your first name, last initial, period and how many problems you have done in each topic. Your answers, warm-ups and study habits stay on this device.' : 'Everything you do here stays on this device. Nothing is sent to your teacher or anyone else.';
  const head = (sub2) => `<header class="pr-head hb-head"><div class="pr-hrow"><h1>${esc(m.title || 'Physics study hub')}</h1>${H.per && PERS.includes(H.per) ? `<span class="pr-who">${esc(perLabel(H.per))}${REP && H.name ? ' · ' + esc(H.name) : ''}</span>` : ''}</div>${m.cn ? `<div class="pr-sm">${esc(m.cn)}</div>` : ''}${sub2 || ''}</header>`;
  const pvBar = () => PV ? '<div class="hb-pv" role="note"><b>Preview.</b> This is what students see. Your clicks here are saved only in this browser, apart from students’ progress.</div>' : '';
  const foot = () => `<footer class="pr-foot pr-sm hb-foot"><div><button class="pr-link" data-h="savefile">Save my progress to a file</button> <button class="pr-link" data-h="loadfile">Load a progress file</button><input type="file" class="hb-file" hidden></div><div>Progress saves on this device. To use another device, save a file (you can keep it in Google Drive) and load it there.</div><div class="hb-priv">${esc(privacy())}</div><div class="pr-made"><span>EZA Physics</span></div></footer>`;
  // Every page under the hub starts the same way: Back on the left, the hub's name small beside it (one row, so the page itself starts high)
  const subHead = () => `<header class="pr-head hb-head hb-subtop"><div class="hb-subrow"><button type="button" class="pr-btn pr-hubback" data-h="hub">← Back to hub</button><span class="pr-sm hb-subname">${esc(m.title || 'Physics study hub')}${m.cn ? ' · ' + esc(m.cn) : ''}${H.per && PERS.includes(H.per) ? ' · ' + esc(perLabel(H.per)) : ''}</span></div></header>`;
  const bar = (n, of) => `<span class="hb-bar" role="img" aria-label="${n} of ${of} done"><span style="width:${of ? Math.round(n / of * 100) : 0}%"></span></span>`;
  // ---- First visit: period, and name only when the teacher's sheet gets progress ----
  function firstHTML(){
    return pvBar() + head() + `<main class="pr-card"><form class="pr-name hb-first" data-f="first">
      ${PERS.length ? `<fieldset class="hb-fs"><legend><b>What period are you in?</b></legend><div class="pr-chips">${PERS.map(p => `<button type="button" class="pr-chip" data-per="${esc(p)}" aria-pressed="${H.per === p}">${esc(perLabel(p))}</button>`).join('')}</div></fieldset>` : ''}
      <p class="pr-sm m0">Your period sets your due dates. It stays on this device.</p>
      ${REP ? `<label for="hb-nm"><b>Your name for your teacher</b> <span class="pr-sm">First name and last initial, like Maya R.</span></label><input class="pr-in" id="hb-nm" autocomplete="off" maxlength="40" placeholder="First name and last initial" value="${esc(H.name || '')}">` : ''}
      <p class="pr-warn m0" id="hb-err" role="alert"></p>
      <div class="pr-acts"><button class="pr-btn pr-go" type="submit">Save</button><button class="pr-btn" type="button" data-h="perno">Cancel</button></div>
      <p class="pr-sm m0">${esc(privacy())}</p></form></main>`;
  }
  // ---- The warm-up: 3 questions from open topics, ones seen before first (the longest ago first) ----
  function warmPick(){
    const pool = [...new Map(openT().flatMap(t => t.qs).map(q => [q.id, q])).values()]; if (!pool.length) return [];
    const lastSeen = {}; H.att.forEach(a => { lastSeen[a.q] = Math.max(lastSeen[a.q] || 0, a.d); });
    const r = () => Math.random(), seen = pool.filter(q => lastSeen[q.id] && now() - lastSeen[q.id] > 3600e3).sort((a, b) => lastSeen[a.id] - lastSeen[b.id] || r() - .5);
    const fresh = pool.filter(q => !seen.includes(q)).sort(() => r() - .5);
    return seen.slice(0, 3).concat(fresh).slice(0, 3);
  }
  const warmDue = () => H.wuDay !== today() && openT().length > 0;
  // ---- Habits: computed only from this device's record ----
  function habits(){
    const wk = now() - 7 * DAY, A = H.att.filter(a => a.d >= wk && a.r !== 'k');   // a skipped problem is not studying
    const dset = new Set(A.map(a => dayKey(a.d)).concat(H.wu.filter(w => w.d >= wk).map(w => dayKey(w.d))));
    // tried: problems worked on (right, or missed until the answer showed); read: answers shown by pressing "Show the answer"
    const tested = A.filter(a => a.r !== 'k').length, right = A.filter(a => a.r === 'f' || a.r === 'r').length, read = A.filter(a => a.r === 's' && a.b).length;
    const tw = [...new Set(A.map(a => a.t).filter(Boolean))], spaced = tw.filter(c => new Set(H.att.filter(a => a.t === c && a.r !== 'k').map(a => dayKey(a.d))).size >= 2).length;
    const sure = A.filter(a => a.s === 'y'), sureOk = sure.filter(a => a.r === 'f').length, unsure = A.filter(a => a.s === 'n'), unsureOk = unsure.filter(a => a.r === 'f').length;
    const days = []; for (let i = 6; i >= 0; i--){ const k = dayKey(now() - i * DAY); days.push({k, on:dset.has(k), d:new Date(now() - i * DAY)}); }
    // help steps per problem on calculations (the help ladder): the last 12, earlier half against later half
    const lad = H.att.filter(a => a.l != null && a.d >= now() - 28 * DAY).slice(-12), avg = x => x.length ? x.reduce((s2, a) => s2 + (+a.l || 0), 0) / x.length : 0, half = Math.floor(lad.length / 2);
    const help = lad.length >= 2 ? {n:lad.length, now:avg(lad.slice(half)), was:lad.length >= 4 ? avg(lad.slice(0, half)) : null} : null;
    const R = A.filter(a => a.rv), mk = H.mk.filter(x => x.d >= wk), MT = mkTotals();
    const rv = {n:R.length, first:R.filter(a => a.r === 'f' && !(+a.l > 0)).length, days:new Set(R.map(a => dayKey(a.d))).size, due:rvCount(), more:rvDueAll() - rvCount()};
    const PT = H.pt, pt = PT.length ? {n:PT.length, wk:PT.filter(x => (x.e || x.d) >= wk).length, off:PT.slice(-4).map(x => Math.abs(x.s - x.p))} : null;
    return {pt, days, nDays:dset.size, tested, right, read, topics:tw.length, spaced, sure:sure.length, sureOk, unsure:unsure.length, unsureOk, warm:H.wu.filter(w => w.d >= wk).length, help, explained:H.ex.filter(x => x && x.d >= wk).length, rv, miss:mk.length, named:mk.filter(x => x.k && !x.g).length, MT};
  }
  const fmt1 = x => String(Math.round(x * 10) / 10);
  function habitsHTML(full){
    const h = habits(), tips = [];
    if (h.nDays < 3) tips.push('Short sessions on 3 or more days beat one long one.');
    if (h.read && h.read * 2 >= h.tested) tips.push('Before you press Show the answer, take a hint or try once more.');
    if (h.topics && h.spaced < h.topics) tips.push('Come back to a topic on another day.');
    if (h.sure && h.sureOk < h.sure) tips.push('When you feel sure and miss, look for the step that tricked you.');
    if (h.help && h.help.now >= 1 && !(h.help.was != null && h.help.now < h.help.was - 0.2)) tips.push('Before you open a help step, try once more on your own.');
    if (h.tested >= 3 && !h.explained) tips.push('When the page asks which idea you used, answer it: explaining is how it sticks.');
    if (h.rv.due) tips.unshift(`Do your Review today (${h.rv.due}). A few minutes on the right day beats a long cram.`);
    if (h.miss && h.named < h.miss) tips.push('After a miss, tap what kind of mistake it was.');
    if (h.MT.top && h.MT.n >= 3) tips.push(MK_TIP[h.MT.top]);
    if (!h.pt && h.tested >= 5 && units.some(ptCan)) tips.push('Before your test, take a practice test and guess your score first.');
    if (h.pt && h.pt.off[h.pt.off.length - 1] >= 2) tips.push('Your practice test guess was off by 2 or more. Before the next one, look at which problems you missed and why.');
    return `<section class="pr-card hb-habits" aria-labelledby="hb-hh"><h2 class="hb-h2" id="hb-hh">Your study habits this week</h2>
      ${full ? '' : `<p class="pr-sm m0 hb-myl"><b>My habits:</b> <span data-hb="ms">${msGot()}</span> of ${MS.length} built. <button type="button" class="pr-link" data-h="myhabits">See them</button></p>`}
      <div class="hb-days" role="img" aria-label="Studied on ${plural(h.nDays, 'day')} of the last 7">${h.days.map(d => `<span class="hb-day${d.on ? ' on' : ''}" title="${esc(d.d.toLocaleDateString(undefined, {weekday:'long'}))}">${esc(d.d.toLocaleDateString(undefined, {weekday:'narrow'}))}</span>`).join('')}<span class="pr-sm"><b class="hb-n" data-hb="days">${h.nDays}</b> of 7 days</span></div>
      <ul class="hb-list">
        <li><b>Testing yourself:</b> you worked <b data-hb="tested">${h.tested}</b> problem${h.tested === 1 ? '' : 's'} yourself and got <b data-hb="right">${h.right}</b> right${h.read ? `. You pressed “Show the answer” <b data-hb="read">${h.read}</b> time${h.read === 1 ? '' : 's'}` : ''}.${h.tested > h.right ? ' Misses count too: trying is how you learn.' : ''}</li>
        <li><b>Spacing:</b> <b data-hb="spaced">${h.spaced}</b> of <b data-hb="topics">${h.topics}</b> topic${h.topics === 1 ? '' : 's'} you practiced this week ${h.topics === 1 ? 'was' : 'were'} studied on 2 or more days.</li>
        ${h.help ? `<li><b>Using less help:</b> ${h.help.was != null && h.help.now < h.help.was - 0.2 ? `you used <b data-hb="helpnow">${fmt1(h.help.now)}</b> help steps per problem lately, down from <b data-hb="helpwas">${fmt1(h.help.was)}</b>. Less help means you’re doing more of the thinking.` : `you used about <b data-hb="helpnow">${fmt1(h.help.now)}</b> help step${fmt1(h.help.now) === '1' ? '' : 's'} per problem${h.help.was != null ? `, about the same as before (${fmt1(h.help.was)})` : ''}. Try one less step next time.`}</li>` : ''}
        ${h.explained ? `<li><b>Explaining:</b> you explained your thinking <b data-hb="explained">${h.explained}</b> time${h.explained === 1 ? '' : 's'}.</li>` : ''}
        ${h.rv.n || h.rv.due ? `<li><b>Spaced review:</b> ${h.rv.n ? `you did <b data-hb="rvn">${h.rv.n}</b> review problem${h.rv.n === 1 ? '' : 's'} on <b data-hb="rvdays">${h.rv.days}</b> day${h.rv.days === 1 ? '' : 's'}, <b data-hb="rvfirst">${h.rv.first}</b> right on the first try.` : 'you have reviews waiting.'}${h.rv.due ? ` <b data-hb="rvdue">${h.rv.due}</b> due today.` : h.rv.more ? ` Done for today; <b data-hb="rvmore">${h.rv.more}</b> more tomorrow.` : ' All caught up.'}</li>` : ''}
        ${h.miss ? `<li><b>Learning from mistakes:</b> you named what went wrong for <b data-hb="named">${h.named}</b> of <b data-hb="miss">${h.miss}</b> problem${h.miss === 1 ? '' : 's'} you missed or needed help on.${h.MT.line ? ' ' + esc(h.MT.line) : ''}</li>` : ''}
        ${h.pt ? `<li><b>Practice tests:</b> you took <b data-hb="ptn">${h.pt.n}</b>${h.pt.wk !== h.pt.n ? ` (<b data-hb="ptwk">${h.pt.wk}</b> this week)` : ''}. Your guess was off by <b data-hb="ptoff">${h.pt.off.join(', then ')}</b>${h.pt.off.length > 1 && h.pt.off[h.pt.off.length - 1] < h.pt.off[0] ? ': getting closer.' : h.pt.off.every(x => !x) ? ': spot on.' : '.'}</li>` : ''}
        ${h.sure || h.unsure ? `<li><b>Knowing what you know:</b> when you said “sure”, you were right <b data-hb="sureok">${h.sureOk}</b> of <b data-hb="sure">${h.sure}</b> time${h.sure === 1 ? '' : 's'}${h.unsure ? `; when you said “not sure”, <b data-hb="unsureok">${h.unsureOk}</b> of <b data-hb="unsure">${h.unsure}</b>` : ''}.${h.sure >= 3 ? (h.sureOk * 10 >= h.sure * 8 ? ' Your “sure” is a good guide.' : ' Being sure and wrong shows what to fix first.') : ''}</li>` : ''}
      </ul>
      ${tips.length ? `<p class="pr-sm m0"><b>Next week:</b> ${esc(tips.slice(0, full ? 4 : 2).join(' '))}</p>` : h.nDays ? '<p class="pr-sm m0">Great habits. Keep it up.</p>' : '<p class="pr-sm m0">Nothing yet this week. A warm-up takes 2 minutes.</p>'}
      <p class="pr-sm m0">Only you see this. It’s worked out on this device.</p></section>`;
  }
  // ---- This week, on the hub's side rail: the days studied, two numbers and the one tip that matters most. The whole list is on My habits. ----
  function weekHTML(){
    const h = habits(), tip = h.rv.due ? `Do your Review today (${h.rv.due}). A few minutes on the right day beats a long cram.` : h.nDays < 3 ? 'Short sessions on 3 or more days beat one long one.' : h.topics && h.spaced < h.topics ? 'Come back to a topic on another day.' : h.read && h.read * 2 >= h.tested ? 'Before you press Show the answer, take a hint or try once more.' : '';
    return `<section class="pr-card hb-week" aria-labelledby="hb-wkh"><h2 class="hb-sh" id="hb-wkh">This week</h2>
      <div class="hb-days" role="img" aria-label="Studied on ${plural(h.nDays, 'day')} of the last 7">${h.days.map(d => `<span class="hb-day${d.on ? ' on' : ''}" title="${esc(d.d.toLocaleDateString(undefined, {weekday:'long'}))}">${esc(d.d.toLocaleDateString(undefined, {weekday:'narrow'}))}</span>`).join('')}</div>
      <p class="pr-sm m0"><b class="hb-n" data-hb="days">${h.nDays}</b> of 7 days · <b data-hb="tested">${h.tested}</b> problem${h.tested === 1 ? '' : 's'} tried · <b data-hb="right">${h.right}</b> right</p>
      ${tip ? `<p class="pr-sm m0 hb-why"><b>Next:</b> ${esc(tip)}</p>` : h.nDays ? '<p class="pr-sm m0">Great habits. Keep it up.</p>' : '<p class="pr-sm m0">Nothing yet this week. A warm-up takes 2 minutes.</p>'}
      <button type="button" class="pr-btn hb-wkb" data-h="habits">See all my study habits</button></section>`;
  }
  // ---- Review today tile: the count due, or a quiet "All caught up" ----
  function rvTile(){
    const n = rvCount(); if (n) return `<button type="button" class="hb-tile hb-rvt" data-h="review"><span class="hb-ic" aria-hidden="true">↻</span><span><b>Review today (${n})</b><small>Mixed topics, new numbers</small></span></button>`;
    const d = dnum(now()), more = rvDueAll();
    if (more) return `<div class="hb-tile hb-quiet" role="status"><span class="hb-ic" aria-hidden="true">✓</span><span><b>Done for today</b><small>${more} more tomorrow · ${RV_MAX} a day is plenty</small></span></div>`;
    const nx = H.rv.filter(x => !x.x).map(x => x.due).concat(H.tr.map(x => x.due)).filter(x => x > d).sort((a, b) => a - b)[0];
    return `<div class="hb-tile hb-quiet" role="status"><span class="hb-ic" aria-hidden="true">✓</span><span><b>All caught up</b><small>${nx ? 'Next review ' + esc(dshow(nx)) : 'Misses come back here on a schedule'}</small></span></div>`;
  }
  const missedSub = () => { const k = H.rv.filter(x => !x.x && qById(x.q)).length; return k ? `${plural(k, 'problem')} to learn` : 'Nothing yet'; };
  // ---- My missed list: by unit and topic, with the date, the kind of mistake and when it comes back ----
  function missedHTML(){
    const d = dnum(now()), L = H.rv.filter(x => qById(x.q)), T = mkTotals(), today = new Set(rvCands().map(x => x.q));
    const row = x => { const q = qById(x.q), op = qOpen(x.q), when = new Date(x.m || x.f || now()).toLocaleDateString(undefined, {month:'short', day:'numeric'}), K = MK_TYPES.find(y => y[0] === x.k);
      const st2 = x.x ? '<span class="hb-st st-solid">Learned</span>' : x.due <= d && (today.has(x.q) || !op) ? '<span class="hb-st st-review">Due today</span>' : x.due <= d ? `<span class="hb-st st-going">Back ${esc(dshow(d + 1))}</span>` : `<span class="hb-st st-going">Back ${esc(dshow(x.due))}</span>`;
      return `<li class="hb-ms" data-q="${esc(x.q)}"><span class="hb-tn"><b>${esc(q.title || 'Problem')}</b><small>${x.r === 'h' ? 'Right after help' : x.r === 'r' ? 'Right on a later try' : x.r === 'n' ? 'Marked “not yet”' : 'Missed'} ${esc(when)}${x.n > 1 ? ` · ${x.n} times` : ''}${K ? ` · ${esc(K[1].toLowerCase())}${x.kg ? ' (guess)' : ''}` : ''}</small></span>${st2}${op ? `<button type="button" class="pr-btn" data-h="one" data-q="${esc(x.q)}">Try it with new numbers</button>` : '<span class="pr-sm">Topic not open</span>'}</li>`; };
    const groups = units.map(u => ({u, ts:u.topics.map(t => ({t, xs:L.filter(x => (x.t || topicOfQ(x.q)) === t.code).sort((a, b) => (b.m || 0) - (a.m || 0))})).filter(g => g.xs.length)})).filter(g => g.ts.length);
    const loose = L.filter(x => !allT.some(t => t.code === (x.t || topicOfQ(x.q))));
    return pvBar() + subHead() + `<main class="pr-card"><h2 class="hb-h2">My missed list</h2>
      <p class="m0">Every problem you missed, got right only after help, or marked “not yet” on a study guide. Each one comes back in <b>Review today</b> with new numbers 1, 3, 7 and 14 days later. Right on the first try, with no help, moves it to the next step; a miss starts it over. After the 14-day one, it’s learned.</p>
      ${T.n ? `<div class="hb-mkt"><p class="m0">${T.top ? `<b>${esc(T.line)}</b> ${esc(MK_TIP[T.top])}` : `<b>What went wrong so far.</b> Keep naming it, and a pattern will show what to work on.`}</p><ul class="hb-mkl">${MK_TYPES.filter(([k]) => T.c[k]).map(([k, l]) => `<li><span>${esc(l)}</span><b>${T.c[k]}</b></li>`).join('')}</ul></div>` : ''}
      ${groups.length || loose.length ? groups.map(g => `<div class="hb-unit"><h3 class="hb-uh">${esc(g.u.name)}</h3>${g.ts.map(x => `<h4 class="hb-th4">${esc(x.t.name)}</h4><ul class="hb-msl">${x.xs.map(row).join('')}</ul>`).join('')}</div>`).join('') + (loose.length ? `<ul class="hb-msl">${loose.map(row).join('')}</ul>` : '') : '<p class="m0">Nothing here yet. When you miss a problem, it shows up here so you can learn from it.</p>'}
      </main>` + foot();
  }
  // ---- Assigned sets: progress counts only work done in the set (help step 5 or later gives up first-try credit there) ----
  // A goal of N right on the first try counts each problem once a day, and not after it was missed, or shown that day
  // (so redoing one easy problem, or picking the answer just shown, doesn't finish the set). A miss can count again on another day.
  const asGoal = a => Math.min(a.goal, a.qs.length);
  function asProg(a){
    const A = H.att.filter(x => x.a === a.id), ids = new Set(a.qs.map(q => q.id));
    let n;
    if (a.goal){ const ok = new Set(), bad = new Set(); A.forEach(x => { const k = x.q + '|' + dayKey(x.d); if (x.r === 'f' && !bad.has(k)) ok.add(k); else if (x.r === 's' || x.r === 'r') bad.add(k); }); n = Math.min(asGoal(a), ok.size); }
    else n = new Set(A.filter(x => (x.r === 'f' || x.r === 'r') && ids.has(x.q)).map(x => x.q)).size;
    return {n, of:a.goal ? asGoal(a) : a.qs.length, days:new Set(A.filter(x => x.r !== 'k').map(x => dayKey(x.d))).size, started:A.length > 0};
  }
  // finished: kept with the time, so the code and "after the due date" never change
  function asCheck(a){ if (!a || H.ac[a.id]) return false; const p = asProg(a); if (p.n < p.of) return false; H.ac[a.id] = Object.assign({d:now()}, H.per ? {p:H.per} : {}); return true; }
  const fmtDue = t => t.toLocaleString(undefined, {weekday:'short', month:'short', day:'numeric', hour:'numeric', minute:'2-digit'});
  const asLate = (a, t, per) => { const d = asDue(a, per); return !!d && (t == null ? now() : t) > d.getTime(); };
  // "Plan: a few today, a few Thu, Dec 10, and finish by Sat, Dec 12." (spacing), from today to the day before it's due
  function asPlan(a, p){
    // due before noon (like the start of class): the last day to work on it is the day before
    const due = asDue(a), d0 = dnum(now()), dd = dnum(due.getTime()) - (due.getHours() < 12 ? 1 : 0), gap = dd - d0, left = p.of - p.n;
    if (asLate(a)) return `It was due ${esc(fmtDue(due))}. It’s not too late: finish it, and your code shows the day you did.`;
    if (gap <= 0) return dd < dnum(due.getTime()) ? `It’s due ${esc(fmtDue(due))}, so finish it today.` : p.started ? 'Due today. A few more and you’re there.' : 'Due today. A few problems now still help.';
    if (p.days >= 2) return `You’ve worked on it on ${p.days} different days. That spacing helps it stick.`;
    if (p.days === 1 && dayKey(H.att.filter(x => x.a === a.id).slice(-1)[0].d) === today()) return gap === 1 ? 'Come back tomorrow to finish. Two short sessions beat one long one.' : `Come back on another day before it’s due, like ${esc(dshow(d0 + Math.max(1, Math.floor(gap / 2))))}.`;
    if (gap === 1) return `Do a few today and ${left > 1 ? 'the rest' : 'it'} tomorrow.`;
    if (gap === 2) return `Plan: a few today, a few tomorrow, and finish by ${esc(dshow(dd))}.`;
    return `Plan: a few today, a few on ${esc(dshow(d0 + Math.floor(gap / 2)))}, and finish by ${esc(dshow(dd - 1))}.`;
  }
  function asCardHTML(){
    const L = myAs().map(a => ({a, due:asDue(a), p:asProg(a), done:H.ac[a.id]})).filter(x => !(x.done && now() - Math.max(x.done.d, x.due.getTime()) > 14 * DAY));
    if (!L.length) return '';
    // done last, locked after the ones they can work on, then by due date (sets that unlock in order keep the teacher's order)
    const lkd = x => !x.done && !!asLock(x.a); L.sort((x, y) => (!!x.done - !!y.done) || (lkd(x) - lkd(y)) || (x.a.lk.q || y.a.lk.q ? AS.indexOf(x.a) - AS.indexOf(y.a) : 0) || x.due - y.due);
    const row = ({a, due, p, done}) => { const lk = !done && asLock(a);
      if (lk) return `<div class="hb-asr hb-lock" data-a="${esc(a.id)}"><div class="hb-ash"><span class="hb-tn"><b>${esc(a.name)}</b><small>${esc(lockTxt(lk))} · due ${esc(fmtDue(due))}</small></span><span class="hb-st">${LOCK_ICO}Locked</span></div></div>`;
      const late = !done && asLate(a), dLeft = dnum(due.getTime()) - dnum(now());
      const when = done ? `Finished ${esc(new Date(done.d).toLocaleDateString(undefined, {weekday:'short', month:'short', day:'numeric'}))}${asLate(a, done.d, done.p) ? ' (after the due date)' : ''}` : `Due ${esc(fmtDue(due))}${late ? '' : dLeft === 0 ? ' · today' : dLeft === 1 ? ' · tomorrow' : ` · in ${dLeft} days`}`;
      const st2 = done ? '<span class="hb-st st-solid">Done</span>' : late ? '<span class="hb-st st-late">Past due</span>' : dLeft <= 1 ? '<span class="hb-st st-review">Due soon</span>' : p.started ? '<span class="hb-st st-going">Started</span>' : '<span class="hb-st">Not started</span>';
      return `<div class="hb-asr${done ? ' done' : late ? ' late' : ''}" data-a="${esc(a.id)}"><div class="hb-ash"><span class="hb-tn"><b>${esc(a.name)}</b><small>${when}</small></span>${st2}</div>
        <div class="hb-asp">${bar(p.n, p.of)}<span class="pr-sm">${a.goal ? `${p.n} of ${p.of} right on the first try` : `${p.n} of ${p.of} done`}</span></div>
        ${done ? '' : `<p class="pr-sm m0 hb-asn">${asPlan(a, p)}${a.lk.o ? ' Its questions open one at a time, in order.' : ''}</p>`}
        <div class="pr-acts">${done ? `<button type="button" class="pr-btn pr-go" data-h="ascert" data-a="${esc(a.id)}" aria-label="Get my work report for ${esc(a.name)}">Get my work report</button><button type="button" class="pr-btn" data-h="as" data-a="${esc(a.id)}" aria-label="Keep practicing ${esc(a.name)}">Keep practicing</button>` : `<button type="button" class="pr-btn pr-go" data-h="as" data-a="${esc(a.id)}" aria-label="${p.started ? 'Keep going on' : 'Start'} ${esc(a.name)}">${p.started ? 'Keep going' : 'Start'}</button>`}</div></div>`; };
    return `<section class="pr-card hb-as" aria-labelledby="hb-ah"><h2 class="hb-h2" id="hb-ah">Assigned</h2>${L.map(row).join('')}
      <p class="pr-sm m0 hb-why"><b>Plan ahead.</b> Do a few on 2–3 different days before it’s due. Spacing it out helps it stick. ${L.some(x => x.a.goal) ? 'Right on the first try means no answer shown and no help past step 4. Each problem counts once a day.' : ''}</p></section>`;
  }
  // ---- Work report: the student prints it (or saves a PDF) and turns it in, and can paste its code in Google Classroom; the teacher checks it in EZA Physics ----
  let asSel = '', asFix = false;
  // the day is the student's own calendar day, and "|L" marks finished after the due date, so the teacher's check says what the student's page says.
  // The code is made once and kept (R.c), so it never changes after the student has turned it in.
  const asCode = (a, R) => { if (R.c) return R.c; const p = PERS.length ? R.p || H.per || '' : '', ex = (p ? 'p' + p : '') + (asLate(a, R.d, R.p) ? '|L' : ''), w = pst('as:' + a.id).wid, id = 'hub-' + ID + '-' + a.id;
    return /^[A-Z2-9]{4}$/.test(w || '') ? pgRptCode(id, a.key, R.n || '', dnum(R.d), w, ex) : pgCertCode(id, a.key, R.n || '', dnum(R.d), ex); };
  function asRpt(a, R){
    const P = pst('as:' + a.id), nm = R.n || H.name || '', pp = PERS.length ? R.p || H.per || '' : '', late = asLate(a, R.d, R.p), mn = Math.max(1, Math.round((+P.time || 0) / 60000)), sv = +P.solved || 0, fs = +P.first || 0;
    return {title:a.name, course:[m.cn || '', pp ? perLabel(pp) : ''].filter(Boolean).join(' · '), name:nm, finished:'Finished ' + new Date(R.d).toLocaleDateString(undefined, {weekday:'long', month:'long', day:'numeric', year:'numeric'}), due:asDue(a, R.p) ? (late ? 'after the due date' : 'by the due date') : '',
      stats:[`${sv} problem${sv === 1 ? '' : 's'} solved`, `${sv ? Math.round(fs / sv * 100) : 0}% right on the first try`, `${+P.skips || 0} skipped`, `${mn} minute${mn === 1 ? '' : 's'} of practice`], code:asCode(a, R), rows:Array.isArray(P.wk) ? P.wk : [], file:`Work report - ${a.name.replace(/[^\w\- ]+/g, '')} - ${nm.replace(/[^\w\- ]+/g, '')}`};
  }
  function asCertHTML(){
    const a = AS.find(x => x.id === asSel), R = a && H.ac[a.id]; if (!R) return hubHTML();
    if (!R.n) return pvBar() + subHead() + `<main class="pr-card"><form class="pr-name" data-f="asname"><h2 class="hb-h2">You finished “${esc(a.name)}”</h2><label for="hb-cn"><b>Your name for your work report</b> <span class="pr-sm">First name and last initial, like Maya R. It is printed on the report and stays on this device. Check it: it can’t be changed later.</span></label><input class="pr-in" id="hb-cn" autocomplete="off" maxlength="40" placeholder="First name and last initial" value="${esc(H.name || '')}"><p class="pr-warn m0" id="hb-cnerr" role="alert"></p><div class="pr-acts"><button class="pr-btn pr-go" type="submit">Make my work report</button></div></form></main>` + foot();
    const rd = asRpt(a, R), code = rd.code, pp = PERS.length ? R.p || H.per || '' : '', late = asLate(a, R.d, R.p), day = new Date(R.d).toLocaleDateString(undefined, {weekday:'long', month:'long', day:'numeric'});
    const txt = `${rd.name} finished “${a.name}”${m.cn ? ` (${m.cn}${pp ? ', ' + perLabel(pp) : ''})` : ''} on ${day}${late ? ', after the due date' : ''}. Report code: ${code}`;
    return pvBar() + subHead() + `<main class="pr-card hb-cert"><h2 class="hb-h2">Assignment complete</h2><p class="m0">Nice work, ${esc(rd.name.replace(/\.$/, ''))}. Print your work report or save it as a PDF, and turn it in on Google Classroom.</p>
      <div class="pr-acts"><button type="button" class="pr-btn pr-go" data-h="asprint">Print or save as PDF</button><button type="button" class="pr-btn" data-h="ascopy">Copy the code for Google Classroom</button><span class="pr-sm" id="hb-cpd" role="status"></span></div>
      <ol class="pr-steps"><li>Click <b>Print or save as PDF</b>. To get a file, pick <b>Save as PDF</b> as the printer.</li><li>In Google Classroom, open the assignment, click <b>Add or create</b> › <b>File</b>, and pick the PDF. You can also paste the code in a private comment.</li><li>Click <b>Turn in</b>.</li></ol>
      <label class="pr-sm" for="hb-ctxt">The code to paste</label><textarea class="pr-in hb-ctxt" id="hb-ctxt" readonly rows="3">${esc(txt)}</textarea>
      <div class="pr-rpt">${pgRptBody(rd)}</div></main>` + foot();
  }
  // ---- "Here's what to work on" (a teacher's study link from a test, a retake or corrections) ----
  function foHTML(){
    if (!FO || FO.x) return ''; const since = +FO.d || 0, okQ = id => H.att.some(a => a.q === id && a.d >= since && (a.r === 'f' || a.r === 'r'));
    const tRight = t => H.att.filter(a => a.d >= since && a.t === t.code && (a.r === 'f' || a.r === 'r')).length;
    const tCan = t => { const T = tByCode(t.code); return T && isOpen(T) || t.ids.some(id => qById(id)); };
    const P = FO.p.filter(x => qById(x.id)), TT = FO.t.filter(tCan); if (!P.length && !TT.length) return '';
    return `<section class="pr-card hb-fo" aria-labelledby="hb-foh"><h2 class="hb-h2" id="hb-foh">Here’s what to work on</h2>
      <p class="m0">${FO.n ? `From <b>${esc(FO.n)}</b>. ` : ''}<b>Fixing mistakes is how you learn the most.</b> ${P.length ? 'Redo each one with new numbers. If you get stuck, use one help step, then try again on your own.' : 'Practice these, then come back on another day to check it stuck.'}</p>
      ${P.length ? `<ul class="hb-msl">${P.map(x => { const q = qById(x.id), ok = okQ(x.id); return `<li class="hb-ms hb-fx"><span class="hb-tn"><b>${ok ? '<span class="hb-ok" aria-label="done">✓</span> ' : ''}${esc(x.label ? x.label + ': ' : '')}${esc(q.title || 'Problem')}</b><small>${ok ? 'Fixed. It comes back in Review today to check it stuck.' : 'New numbers, with step-by-step help'}</small></span><button type="button" class="pr-btn${ok ? '' : ' pr-go'}" data-h="fx" data-q="${esc(x.id)}">${ok ? 'Try again' : 'Redo it'}</button></li>`; }).join('')}</ul>` : ''}
      ${TT.length ? `${P.length ? '<h3 class="hb-th4">Then practice these topics</h3>' : ''}<div class="hb-unit">${TT.map(t => { const n = tRight(t); return `<button type="button" class="hb-topic hb-fot" data-h="ft" data-t="${esc(t.code)}"><span class="hb-tn"><b>${esc(t.name)}</b><small>${n ? `${n} right so far` : 'Not started yet'}</small></span><span></span><span class="hb-st st-${n >= 3 ? 'solid' : n ? 'going' : 'review'}">${n >= 3 ? 'Good work' : n ? 'Practicing' : 'To do'}</span></button>`; }).join('')}</div>` : ''}
      <div class="pr-acts"><button type="button" class="pr-link" data-h="fohide">Hide this card</button></div></section>`;
  }
  // ---- Hub home ----
  function hubHTML(){
    const D = doneIds(), ot = openT(), last = H.last && tByCode(H.last), cont = last && isOpen(last) ? last : null;
    // the side rail: one line per tool (a short note under it), grouped under headings, so each is easy to find
    // a tool's line under its name only when it says something that changes (what's due, how many built); fixed names stand alone
    const tile = (h, ic, title, sub2, extra = '') => `<button type="button" class="hb-tile hb-row" data-h="${h}"${extra}><span class="hb-ic" aria-hidden="true">${ic}</span><span><b>${title}</b>${sub2 ? `<small>${sub2}</small>` : ''}</span></button>`;
    const warm = warmDue() ? `<section class="pr-card hb-warm" aria-labelledby="hb-wh"><h2 class="hb-h2" id="hb-wh">What do you remember?</h2><p class="m0">3 quick questions from ${H.att.length ? 'topics you’ve studied' : 'your open topics'}. Answer from memory before you look anything up. Trying to remember is what makes it stick.</p><div class="pr-acts"><button class="pr-btn pr-go" data-h="warm">Start the warm-up</button><button class="pr-btn" data-h="skipwarm">Skip for today</button></div></section>` : '';
    // When the session plan is asking, the warm-up rides in the same card as one line, so open topics stay on the first screen
    let plw = plHTML();
    // one Start for both: a tick decides whether the session opens with the warm-up
    if (warm && plw.includes('id="hb-plh"')) plw = plw.replace('<div class="hb-plrow">', `<label class="hb-wtick"><input type="checkbox" id="hb-wu" checked> <span><b>Warm up first</b>: 3 quick questions from memory. Trying to remember is what makes it stick.</span></label><div class="hb-plrow">`);
    const topicRow = t => { const n = tDone(t, D), s = tStatus(t); return `<button type="button" class="hb-topic" data-h="topic" data-t="${esc(t.code)}"><span class="hb-tn"><b>${esc(t.name)}</b><small>${n} of ${t.qs.length} done${t.to ? ` · open until ${esc(new Date(t.to + 'T12:00').toLocaleDateString(undefined, {month:'short', day:'numeric'}))}` : ''}</small></span>${bar(n, t.qs.length)}<span class="hb-st st-${s}">${ST_LABEL[s]}</span></button>`; };
    // locked topics show too (greyed, with when they open), so students see what's coming
    const lockRow = t => `<div class="hb-topic hb-lock" data-t="${esc(t.code)}"><span class="hb-tn"><b>${esc(t.name)}</b><small>${esc(lockTxt(tLock(t, D)))}</small></span><span></span><span class="hb-st">${LOCK_ICO}Locked</span></div>`;
    const groups = units.map(u => ({u, ul:uLock(u, D), ts:u.topics.filter(t => isOpen(t) || isLater(t))})).filter(x => x.ts.length);
    const unitHTML = g => g.ul ? `<div class="hb-unit hb-ulock"><h3 class="hb-uh">${esc(g.u.name)}</h3><div class="hb-topic hb-lock"><span class="hb-tn"><b>${plural(g.ts.length, 'topic')}</b><small>${esc(lockTxt(g.ul))}</small></span><span></span><span class="hb-st">${LOCK_ICO}Locked</span></div></div>`
      : `<div class="hb-unit"><h3 class="hb-uh">${esc(g.u.name)}</h3>${g.ts.some(isOpen) ? unitTools(g.u, units.indexOf(g.u)) : ''}${g.ts.map(t => isOpen(t) ? topicRow(t) : lockRow(t)).join('')}</div>`;
    const per = PERS.length && !PV ? `<button type="button" class="pr-chip hb-perb" data-h="per" aria-label="${PERS.includes(H.per) ? esc(perLabel(H.per)) + '. Change my period' : 'Pick my period for due dates'}">${PERS.includes(H.per) ? esc(perLabel(H.per)) + ' <span class="pr-sm">· Change</span>' : 'Pick my period'}</button>` : '';
    const top = `<header class="pr-head hb-head hb-top"><div class="hb-toprow"><div><h1>${esc(m.title || 'Physics study hub')}</h1>${m.cn ? `<div class="pr-sm">${esc(m.cn)}</div>` : ''}</div>${per}</div></header>`;
    const topics = `<section class="pr-card hb-topics" aria-labelledby="hb-th"><h2 class="hb-h2" id="hb-th">${groups.some(g => g.ul || g.ts.some(t => !isOpen(t))) ? 'Topics' : 'Open topics'}</h2>${groups.length ? groups.map(unitHTML).join('') + (groups.some(g => !g.ul && g.ts.some(isOpen) && ptCan(g.u)) ? '<p class="pr-sm m0 hb-why"><b>Testing yourself beats rereading.</b> A practice test a few days before the real one shows what to study.</p>' : '') : '<p class="m0">No topics are open yet. Check back after your teacher opens one.</p>'}</section>`;
    const side = `<aside class="hb-side" aria-label="Study tools">
      <nav class="pr-card hb-tools" aria-labelledby="hb-tph"><h2 class="hb-sh" id="hb-tph">Practice</h2>${rvTile()}${cont ? tile('topic', '▶', 'Continue', `${esc(cont.name)} · ${tDone(cont, D)} of ${cont.qs.length} done`, ` data-t="${esc(cont.code)}"`) : ''}${ot.length > 1 ? tile('mix', '⇄', 'Mixed practice', '') : ''}${!warmDue() && ot.length ? tile('warm', '?', 'Warm-up', '') : ''}${ot.length ? tile('grp', '⚇', 'Study with a group', '') : ''}${tile('fc', '◷', 'Focus timer', fcTileSub())}${typeof vlOpen === 'function' ? tile('vlab', '▷', 'Video lab', '') : ''}
        <h2 class="hb-sh">Look back</h2>${tile('missed', '✎', 'My missed list', missedSub())}${tile('progress', '▦', 'My progress', '')}${tile('myhabits', '✓', 'My habits', `${msGot()} of ${MS.length} built`)}${tile('howto', '★', 'How to study', '')}</nav>
      ${weekHTML()}</aside>`;
    return pvBar() + (note ? `<div class="pr-hint" role="status"><b>Note</b>${esc(note)}</div>` : '') + top
      + `<div class="hb-layout"><div class="hb-main">${msNewHTML() + plw + foHTML() + asCardHTML() + (plw.includes('id="hb-plh"') ? '' : warm) + topics}</div>${side}</div>` + foot();
  }
  // ---- My progress: every topic, open or not ----
  function progressHTML(){
    const D = doneIds();
    return pvBar() + subHead() + `<main class="pr-card"><h2 class="hb-h2">My progress</h2>
      <div class="hb-legend">${Object.keys(ST_LABEL).map(k => `<span class="hb-st st-${k}">${ST_LABEL[k]}</span>`).join('')}</div>
      ${units.map(u => `<div class="hb-unit"><h3 class="hb-uh">${esc(u.name)}</h3><div class="hb-grid">${u.topics.map(t => { const s = tStatus(t), op = isOpen(t), n = tDone(t, D); return `<${op ? 'button type="button" data-h="topic" data-t="' + esc(t.code) + '"' : 'div'} class="hb-cell st-${s}${op ? '' : ' closed'}"><b>${esc(t.name)}</b><small>${ST_LABEL[s]} · ${n} of ${t.qs.length} done${op ? '' : ' · ' + esc(isLater(t) ? lockTxt(tLock(t, D)) : 'not open')}</small></${op ? 'button' : 'div'}>`; }).join('')}</div></div>`).join('') || '<p class="m0">No topics yet.</p>'}
      <p class="pr-sm m0"><b>How it decides.</b> Solid: you got 3 different problems right on the first try, and your last one was right. Needs review: you missed 2 of your last 3, or it has been more than a week. Practicing: anything in between.</p></main>` + foot();
  }
  // ---- How to study: plain tips, each with the hub tool that does it ----
  const TIPS = [
    ['Plan, then look back', 'Take 10 seconds to pick what you’ll work on and for how long. At the end, say how it went and what you’ll do next time.', 'plan', 'Plan a session'],
    ['Focus in short rounds', 'Set a goal, put your phone away, and work on just that until the timer rings. Then take a real 5-minute break. After each round, check: did you reach your goal?', 'fc', 'Start the focus timer'],
    ['Test yourself first', 'Before you reread notes, try to answer from memory. The effort of remembering is what makes it stick.', 'warm', 'Start a warm-up'],
    ['Space it out', 'Three 15-minute sessions on different days beat one 45-minute cram. Come back to a topic a few days later.', 'habits', 'See your study habits'],
    ['Mix your topics', 'Practice problems from different topics together. Then you learn to pick the right idea, like on a test.', 'mix', 'Mixed practice'],
    ['Say how sure you are', 'Before you check, tap Sure or Not sure. Being sure and wrong shows you what to fix first.', 'topics', 'Practice a topic'],
    ['Explain each step', 'When you read a worked answer, say why each step works before you go on. When the page asks which idea you used, answer it.', 'topics', 'Practice a topic'],
    ['Use the smallest help first', 'Stuck? Open one help step, do it, then try again on your own. Use one step less each time, until you need none.', 'topics', 'Practice a topic'],
    ['Review on a schedule', 'A problem you missed comes back 1, 3, 7 and 14 days later, with new numbers. Remembering it on a new day is what makes it last.', 'review', 'Review today'],
    ['Learn from your mistakes', 'A missed problem is the best one to study. Name what went wrong (units, a slip, the wrong idea), then try it again with new numbers.', 'missed', 'My missed list'],
    ['Take a practice test', 'A few days before the test, take a practice test with no notes and no help. Testing yourself beats rereading, and it shows what to study next.', 'topics', 'Find a practice test'],
    ['Guess your score, then check', 'Before a practice test, guess how many you’ll get right. If you guessed too high, you need more practice than it feels like. Close guesses mean you know what you know.', 'topics', 'Find a practice test']];
  function howtoHTML(){
    return pvBar() + subHead() + `<main class="pr-card"><h2 class="hb-h2">How to study</h2><p class="m0">These habits are backed by research on how people learn. Try one today. <button type="button" class="pr-link" data-h="myhabits">See the habits you’ve built</button></p>
      <ol class="hb-tips">${TIPS.map(([t, d, h, l]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span><button type="button" class="pr-btn" data-h="${h}">${esc(l)} →</button></li>`).join('')}</ol></main>` + foot();
  }
  function closedHTML(){
    const p = closedPer(), w = winOf(p);
    if (!w) return head() + `<main class="pr-card hb-closed" role="status"><h2 class="hb-h2">Closed during a test</h2><p class="m0">The study hub is closed while a class takes a test. Check back after class.</p></main>`;
    return head() + `<main class="pr-card hb-closed" role="status"><h2 class="hb-h2">Closed during your test</h2><p class="m0">The study hub is closed${p === H.per ? ' for ' + esc(perLabel(H.per)) : ''} until ${esc(w.b.toLocaleTimeString(undefined, {hour:'numeric', minute:'2-digit'}))}${dayKey(w.b) !== today() ? ' on ' + esc(w.b.toLocaleDateString(undefined, {weekday:'long', month:'short', day:'numeric'})) : ''}. Good luck!</p></main>`;
  }
  // ---- Practice: one topic, the mix or the warm-up, run by practiceRun inside the hub ----
  function practice(kind, code){
    let qs, id, title, opts = Object.assign({}, m.opts || {}), extra = {};
    fresh(); plEnsure(); save(); msFresh = [];
    if (kind === 'topic'){ const t = tByCode(code); if (!t || !isOpen(t)) return render(); qs = t.qs; id = 'hub:' + SID + ':' + t.code; title = t.name; H.last = t.code; save(); if (REP) extra = {rt:RT, live:true, per:PERS}; }
    else if (kind === 'mix'){ qs = [...new Map(openT().flatMap(t => t.qs).map(q => [q.id, q])).values()]; id = 'hub:' + SID + ':mix'; title = 'Mixed practice'; }
    // a group: everyone with the same class link and group code gets the same problems, with the same numbers (practiceRun's group mode). It never counts.
    else if (kind === 'grp'){ qs = [...new Map(openT().flatMap(t => t.qs).map(q => [q.id, q])).values()]; id = 'hub:' + SID + ':grp'; title = 'Study with a group'; }
    else if (kind === 'rv'){ const old = rdToday(), list = rvBuild(); if (!list.length) return render();
      H.rd = {day:dnum(now()), list:(old ? old.list.filter(x => old.done.includes(x.q)) : []).concat(list), done:old ? old.done.slice() : []}; save();
      qs = list.map(x => qById(x.q)); id = 'hub:' + SID + ':rv'; title = 'Review today'; try { localStorage.removeItem(SETK + 'rv'); } catch {}
      opts = Object.assign({}, opts, {order:'seq', skips:-1, skip:true, redo:false}); extra = {mode:'set'}; }
    else if (kind === 'sgq'){ const q = qById(code); if (!q || !qOpen(code)) return render(); qs = [q]; id = 'hub:' + SID + ':sg'; title = 'Study guide: ' + (q.title || 'a problem'); try { localStorage.removeItem(SETK + 'sg'); } catch {}
      opts = Object.assign({}, opts, {redo:false}); extra = {mode:'set'}; }
    else if (kind === 'one'){ const q = qById(code); if (!q || !qOpen(code)) return render(); qs = [q]; id = 'hub:' + SID + ':one'; title = 'Try it again: ' + (q.title || 'a missed problem'); try { localStorage.removeItem(SETK + 'one'); } catch {}
      opts = Object.assign({}, opts, {redo:false}); extra = {mode:'set'}; }
    else if (kind === 'as'){ const a = myAs().find(x => x.id === code); if (!a || !H.ac[a.id] && asLock(a)) return render(); qs = a.qs;
      // questions in order: each one opens once the one before is right, so no list to pick from and no skipping
      if (a.lk.o && !H.ac[a.id]) opts = Object.assign({}, opts, {order:'lock', skips:0}); id = 'hub:' + SID + ':as:' + a.id; title = a.name; if (REP) extra = {rt:RT, live:true, per:PERS}; }
    else if (kind === 'ft'){ const T = tByCode(code); if (T && isOpen(T)) return practice('topic', code); const t = FO && FO.t.find(x => x.code === code); qs = t ? t.ids.map(qById).filter(Boolean) : []; if (!qs.length) return render(); id = 'hub:' + SID + ':ft:' + code; title = t.name; }
    else if (kind === 'fx'){ const q = qById(code); if (!q || !foIds().has(code)) return render(); qs = [q]; id = 'hub:' + SID + ':fx'; title = 'Fix it: ' + (q.title || 'a missed problem'); try { localStorage.removeItem(SETK + 'fx'); } catch {}
      opts = Object.assign({}, opts, {redo:false, hints:opts.hints === 'off' ? 'button' : opts.hints}); extra = {mode:'set'}; }
    else { qs = warmPick(); if (!qs.length) return render(); id = 'hub:' + SID + ':wu'; title = 'Warm-up: what do you remember?'; H.wuDay = today(); H.wu.push({d:now(), n:qs.length}); save();
      try { localStorage.removeItem(SETK + 'wu'); } catch {}
      opts = Object.assign({}, opts, {attempts:1, hints:'off', example:false, reveal:'auto', skips:-1, skip:true, redo:false}); extra = {mode:'set'}; }
    // the help ladder: in an assigned set, step 5 or later gives up first-try credit; a correction always has it
    if (kind !== 'wu') opts.ladder = kind === 'fx' ? 'study' : opts.ladder === false || opts.ladder === 'off' ? 'off' : kind === 'as' ? 'assign' : 'study';
    const data = Object.assign({v:1, id, title, g:m.g, level:m.level || '', mastery:0, mode:'', group:kind === 'grp', opts:Object.assign({skips:-1, skip:true, v:2}, opts), preview:m.preview || null, items:qs.map(q => q), rt:RT, rk:m.rk, rs:m.rs, pc:m.pc, rd:m.rd, cx:m.cx, ut:m.ut, qt:m.qt}, extra);
    const tcode = kind === 'topic' || kind === 'ft' ? code : '', slotT = qid => { const rd = kind === 'rv' && rdToday(), x = rd && rd.list.find(y => y.q === qid); return x ? x.t : ''; };
    view = 'run'; root.innerHTML = '';
    if (kind === 'rv'){ const nu = new Set(qs.map(q => unitOf(slotT(q.id)))).size, nt = new Set(qs.map(q => slotT(q.id))).size; root.insertAdjacentHTML('beforeend', `<p class="hb-rvnote pr-sm" role="note"><b>Review today:</b> ${plural(qs.length, 'problem')} with new numbers${nt > 1 ? `, from ${plural(nt, 'topic')}${nu > 1 ? ` in ${nu} units` : ''}, mixed` : ''}. ${nt > 1 ? 'Mixing topics helps you pick the right idea on a test.' : 'Remembering the method on a new day is what makes it stick.'} Before each one, tap Sure or Not sure.</p>`); }
    const asA = kind === 'as' ? AS.find(x => x.id === code) : null; let asJust = false;
    const asNote = () => { const p = asProg(asA), done = H.ac[asA.id]; return `<b>${esc(asA.name)}:</b> ${asA.goal ? `${p.n} of ${p.of} right on the first try` : `${p.n} of ${p.of} done`}. ${done ? `<b>Done!</b> <button type="button" class="pr-link" data-h="ascert" data-a="${esc(asA.id)}">Get my work report</button>` : `Due ${esc(fmtDue(asDue(asA)))}.${asA.lk.o ? ' Each question opens once you get the one before it right.' : ''}${asA.goal ? ' Help steps 1–4 are free; step 5 or later, or showing the answer, doesn’t count as first try. Each problem counts once a day.' : ''}`}`; };
    if (asA) root.insertAdjacentHTML('beforeend', `<p class="hb-rvnote pr-sm" id="hb-asnote" role="status">${asNote()}</p>`);
    if (kind === 'fx' || kind === 'ft') root.insertAdjacentHTML('beforeend', `<p class="hb-rvnote pr-sm" role="note"><b>Fixing mistakes is how you learn the most.</b> ${kind === 'fx' ? 'Same problem, new numbers. Stuck? Open one help step, then try on your own.' : 'Try each one before you look at help.'}</p>`);
    sub = document.createElement('div'); sub.className = 'hb-run'; root.appendChild(sub);
    // Back to hub: focus goes to the row or tile the student came from, so keyboard and screen-reader users keep their place
    const backTo = () => { sub = null; view = kind === 'one' ? 'missed' : kind === 'sgq' ? 'sg' : 'hub'; fresh();
      if (asA && asJust && H.ac[asA.id]){ asSel = asA.id; view = 'ascert'; render(); window.scrollTo(0, 0); const t = $('.hb-h2'); if (t){ t.tabIndex = -1; t.focus(); } return; }
      render(); window.scrollTo(0, 0);
      if (kind === 'as' || kind === 'fx' || kind === 'ft'){ const r = $(kind === 'as' ? `[data-h=as][data-a="${CSS.escape(code)}"],[data-h=ascert][data-a="${CSS.escape(code)}"]` : kind === 'fx' ? `[data-h=fx][data-q="${CSS.escape(code)}"]` : `[data-h=ft][data-t="${CSS.escape(code)}"]`) || $('.hb-tile'); if (r) r.focus(); return; }
      if (kind === 'sgq'){ const r = $(`.hb-sgi[data-q="${CSS.escape(code)}"] [data-h=sgtry]`) || $('.hb-h2'); if (r){ if (r.tabIndex < 0) r.tabIndex = -1; r.focus(); } return; }
      if (kind === 'one'){ const r = $(`.hb-ms[data-q="${CSS.escape(code)}"] button`) || $('.hb-h2'); if (r){ r.tabIndex = r.tabIndex < 0 ? -1 : r.tabIndex; r.focus(); } return; }
      const f = (kind === 'topic' && ($(`.hb-topic[data-t="${CSS.escape(code)}"]`) || $(`.hb-tile[data-t="${CSS.escape(code)}"]`))) || $(`.hb-tile[data-h="${kind === 'wu' ? 'warm' : kind === 'rv' ? 'review' : kind}"]`) || $('.hb-tile'); if (f) f.focus(); };
    const grpHooks = h => kind !== 'grp' ? h : Object.assign(h, {group:true, sure:false, attempt:null, mistake:null, explain:null, newNums:null});
    practiceRun(data, sub, grpHooks({back:backTo, backLabel:kind === 'one' ? 'Back to my missed list' : kind === 'sgq' ? 'Back to the study guide' : 'Back to hub', sure:true, sureNeed:kind === 'rv', noChips:kind === 'rv', start:true, name:REP ? H.name : '', per:PERS.includes(H.per) ? H.per : '',
      attempt:a => { fresh(); const t = tcode || slotT(String(a.id)) || topicOfQ(a.id); H.att.push(Object.assign({q:String(a.id), t, d:now(), r:a.v, s:a.sure === 'y' || a.sure === 'n' ? a.sure : ''}, a.tries ? {n:Math.min(99, +a.tries || 0)} : {}, a.btn ? {b:1} : {}, kind === 'wu' ? {w:1} : {}, kind === 'rv' ? {rv:1} : {}, a.l != null ? {l:Math.max(0, Math.min(7, +a.l || 0))} : {}, asA ? {a:asA.id} : {}));
        rvAfter({id:a.id, v:a.v, tries:a.tries, l:a.l, h:typeof a.h === 'string' ? a.h.slice(0, 12) : '', mk:MK_TIP[a.mk] ? a.mk : ''}, t, kind);
        if (asA && asCheck(asA)){ asJust = true; if (H.name) H.ac[asA.id].n = H.name; } save();
        if (asA){ const n = document.getElementById('hb-asnote'); if (n && root.contains(n)) n.innerHTML = asNote(); } },
      mistake:e => { fresh(); rvMistake(e); save(); },
      newNums:(qid, h) => !h || !(Array.isArray(H.sn[qid]) && H.sn[qid].includes(h)),
      explain:e => { fresh(); H.ex.push({d:now(), k:String(e.k || '').slice(0, 8), ok:e.ok ? 1 : 0}); save(); },
      status:q => { const t = tByCode(tcode || slotT(q.id) || topicOfQ(q.id)); return t ? tStatus(t) : ''; }, tkey:q => tcode || slotT(q.id) || topicOfQ(q.id)}));
    window.scrollTo(0, 0);
  }
  // ---- Practice tests and study guides (one per unit, from the unit's open topics) ----
  // m.hv: each item's heat ("1" mild, "2" medium, "3" spicy), as the teacher's app judges it for this course. m.fm: items that are versions of one problem.
  // m.sg: the teacher's study guide for a unit ([title, [[heat, choose k, [items]]…]]). m.tm: minutes 5 problems get on the teacher's last unit test.
  const LEVEL_ICON_TXT = h => `<span class="hb-pep" aria-hidden="true">${'●'.repeat(h)}</span> `;
  const HV = String(m.hv || ''), qIdx = new Map(items.map((q, i) => [q && q.id, i])), heatQ = q => +HV[qIdx.get(q.id)] || 2;
  const HEAT_L = ['', 'Mild', 'Medium', 'Spicy'], PT_N = 5;
  const famOf = (() => { const f = new Map(); (Array.isArray(m.fm) ? m.fm : []).forEach((a, k) => { if (Array.isArray(a)) a.forEach(i => { if (items[i]) f.set(items[i].id, 'f' + k); }); }); return id => f.get(id) || id; })();
  const PCFG = {g:m.g, courseLevel:m.level || '', boxes:[], vis:{}, layout:{}, preview:Object.assign({font:'Crimson Pro', accent:'cobalt'}, m.preview || {}, {scale:100, contrast:false})};
  const NQ = new Map(), nq = q => { if (!NQ.has(q.id)) NQ.set(q.id, normalizeQuestion(q)); return NQ.get(q.id); };
  const mkInst = (q, sd) => { const it = instantiate(nq(q), mulberry32(sd >>> 0), PCFG); it.num = ''; it.boxes = []; it.partBoxes = null; it.fillPage = false; it.blank = null; return it; };
  // a unit's problems from its open topics, each with the first open topic that has it (never a test-only one)
  function unitPool(u){ const seen = new Map(); u.topics.filter(isOpen).forEach(t => t.qs.forEach(q => { if (q && q.use !== 'test' && !seen.has(q.id)) seen.set(q.id, {q, t:t.code, h:heatQ(q)}); })); return [...seen.values()]; }
  // a practice test asks only what it can check by itself at the end (no written parts, graphs or ranking)
  const PT_TYPES = ['numerical', 'multiple-choice', 'multi-select', 'true-false', 'fill-blank', 'matching', 'label-diagram'];
  const PTOK = new Map(), ptOK = q => { if (!PTOK.has(q.id)){ let ok = PT_TYPES.includes(q.type) && !(q.data && q.data.on); if (ok) try { const it = mkInst(q, 7); ok = !(it.errors || []).length && (it.type !== 'numerical' || it.parts.every(p => p.kind !== 'short')) && (it.type !== 'label-diagram' || (it.labels || []).length > 0); } catch { ok = false; } PTOK.set(q.id, ok); } return PTOK.get(q.id); };
  const famCount = list => new Set(list.map(x => famOf(x.q.id))).size;
  // m.pe[unit]: [the teacher's unit test items (never on a practice test), the unit's items that share no family or topic with that test (only to fill in)].
  // So a practice test asks the unit test's families and topics with new numbers. Without it (no unit test yet), any open problem of the unit.
  const PE = (() => { const o = {}, ids = a => new Set((Array.isArray(a) ? a : []).map(i => items[i] && items[i].id).filter(Boolean)); Object.keys(m.pe && typeof m.pe === 'object' ? m.pe : {}).forEach(u => { const v = m.pe[u]; if (Array.isArray(v)) o[u] = {ex:ids(v[0]), off:ids(v[1])}; }); return o; })();
  const ptPool = u => { const E = PE[u.name]; return unitPool(u).filter(x => ptOK(x.q) && !(E && E.ex.has(x.q.id))).map(x => Object.assign({}, x, {p:!(E && E.off.has(x.q.id))})); };
  const ptCan = u => !!HV && famCount(ptPool(u)) >= PT_N;
  const sgCan = u => { if (!HV) return false; const G = sgOf(u); return G.secs.reduce((a, s) => a + s.list.length, 0) >= (G.mine ? 3 : 4); };
  const ptMin = u => Math.max(5, Math.min(60, +((m.tm || {})[u.name]) || 25));
  const ptLast = u => H.pt.filter(x => x.u === u.name).slice(-1)[0] || null;
  // Pick 5: 2 mild, 2 medium, 1 spicy (the nearest heat fills in when a unit is short of one), never two versions of one problem,
  // from the unit test's families and topics when there are enough, not the problems of the last practice test when there are others,
  // and spread over the unit's topics. Then mix them so
  // neighbours come from different topics, spicy last.
  function ptPick(u){
    const pool = ptPool(u), last = new Set(((ptLast(u) || {}).q || []).map(x => x.q)), used = new Set(), tUse = {}, out = [], subs = [];
    [3, 1, 1, 2, 2].forEach(h => { let best = null, bs = Infinity;
      pool.forEach(x => { if (used.has(famOf(x.q.id))) return; const sc = Math.abs(x.h - h) * 1000 + (x.p ? 0 : 200) + (last.has(x.q.id) ? 50 : 0) + (tUse[x.t] || 0) * 10 + Math.random(); if (sc < bs){ bs = sc; best = x; } });
      if (!best) return; used.add(famOf(best.q.id)); tUse[best.t] = (tUse[best.t] || 0) + 1; out.push({q:best.q.id, t:best.t, h:best.h, w:h}); if (best.h !== h) subs.push([h, best.h]); });
    const sp = out.shift(), rest = out; let bestO = rest, bo = Infinity;
    const perm = a => a.length < 2 ? [a] : a.flatMap((x, i) => perm(a.slice(0, i).concat(a.slice(i + 1))).map(r => [x].concat(r)));
    perm(rest).forEach(o => { const all = o.concat(sp ? [sp] : []); let c = 0; for (let i = 1; i < all.length; i++){ if (all[i].t === all[i - 1].t) c += 10; if (all[i].h < all[i - 1].h) c += 1; } c += Math.random() * .5; if (c < bo){ bo = c; bestO = o; } });
    return {list:bestO.concat(sp ? [sp] : []), subs};
  }
  // new numbers: not ones this student has had for that problem
  function ptSeed(id){ const q = qById(id); let sd = (Math.random() * 4294967296) >>> 0; for (let k = 0; k < 15; k++){ const h = numKey(mkInst(q, sd)); if (!h || !(Array.isArray(H.sn[id]) && H.sn[id].includes(h))) break; sd = (Math.random() * 4294967296) >>> 0; } return sd; }
  // the test in progress lives in its own key, so typing never rewrites the signed record
  // (one per unit, so starting another unit's test never drops this one)
  const PTK = 'physgen-hubpt-' + SID, ptKey = n => PTK + '|' + n;
  try { const o0 = JSON.parse(localStorage.getItem(PTK) || 'null'); if (o0 && o0.u && !localStorage.getItem(ptKey(o0.u))) localStorage.setItem(ptKey(o0.u), JSON.stringify(o0)); localStorage.removeItem(PTK); } catch {}
  let ptCur = '';   // the unit of the test on screen
  const ptGet = n => { try { const o = JSON.parse(localStorage.getItem(ptKey(n == null ? ptCur : n)) || 'null'); return o && Array.isArray(o.list) && o.list.every(x => qById(x.q)) ? o : null; } catch { return null; } };
  const ptPut = (o, n) => { try { const k = ptKey(n == null ? ptCur : n); if (o) localStorage.setItem(k, JSON.stringify(o)); else localStorage.removeItem(k); } catch {} };
  let ptU = -1, ptPred = null, ptUseTimer = true, ptRes = null, ptTick = null, sgU = -1;
  const unitAt = i => units[i] || null, uIdx = name => units.findIndex(u => u.name === name);
  const clock = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  // inputs: the same fields a paper test has, one set per problem (field names pt<i>-<j>)
  function ptInputs(it, i){
    const nm = j => `pt${i}${j == null ? '' : '-' + j}`, cut = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
    const radios = (name, opts, lab) => `<div class="pr-opts" role="radiogroup" aria-label="${esc(lab)}">${opts.map(([v, l]) => `<label class="pr-opt"><input type="radio" name="${name}" value="${esc(v)}"><b>${esc(l)}</b></label>`).join('')}</div>`;
    if (it.type === 'numerical') return it.parts.map((p, j) => { const lab = it.parts.length > 1 ? `Part ${p.label}` : 'Answer';
      if (p.kind === 'choice') return `<div class="pr-row pr-row-c"><span class="pr-lbl">${esc(it.parts.length > 1 ? p.label + ')' : 'Answer')}</span>${radios(nm(j), p.options.map(o => [o.letter, o.letter]), `Problem ${i + 1}, ${lab}`)}</div>`;
      return `<label class="pr-row"><span class="pr-lbl">${esc(it.parts.length > 1 ? p.label + ')' : 'Answer')}</span><input class="pr-in" name="${nm(j)}" inputmode="decimal" autocomplete="off" aria-label="Problem ${i + 1}, ${esc(lab)}"><span class="pr-unit">${esc(p.units)}</span></label>`; }).join('');
    if (it.type === 'multiple-choice') return radios(nm(), it.options.map(o => [o.letter, o.letter]), `Problem ${i + 1} choices`);
    if (it.type === 'multi-select') return `<div class="pr-opts" role="group" aria-label="Problem ${i + 1} choices, pick all that apply">${it.options.map(o => `<label class="pr-opt"><input type="checkbox" name="${nm()}" value="${o.letter}"><b>${o.letter}</b></label>`).join('')}</div>`;
    if (it.type === 'true-false') return radios(nm(), [['T', 'True'], ['F', 'False']], `Problem ${i + 1}, true or false`);
    if (it.type === 'fill-blank') return it.blanks.map((b, j) => `<label class="pr-row"><span class="pr-lbl">(${j + 1})</span><input class="pr-in" name="${nm(j)}" autocomplete="off" aria-label="Problem ${i + 1}, blank ${j + 1}"></label>`).join('');
    if (it.type === 'matching') return `<div class="pr-match">${it.left.map((l, j) => `<label class="pr-row pr-mrow"><span class="pr-lbl">${l.n}.</span><span class="pr-mt">${l.html}</span><select class="pr-in pr-sel" name="${nm(j)}" aria-label="Problem ${i + 1}, match for ${l.n}"><option value="">Pick a match</option>${it.right.map(r => `<option value="${r.letter}">${r.letter}. ${esc(cut(r.plain, 48))}</option>`).join('')}</select></label>`).join('')}</div>`;
    if (it.type === 'label-diagram'){ const bank = it.labelBank ? [...new Set(it.labelBank)] : null;
      return it.labels.map((l, j) => `<label class="pr-row"><span class="pr-lbl">${l.n}.</span>${bank ? `<select class="pr-in pr-sel" name="${nm(j)}" aria-label="Problem ${i + 1}, label ${l.n}"><option value="">Pick a label</option>${bank.map(w => `<option value="${esc(w)}">${esc(w)}</option>`).join('')}</select>` : `<input class="pr-in" name="${nm(j)}" autocomplete="off" aria-label="Problem ${i + 1}, label ${l.n}">`}</label>`).join(''); }
    return '';
  }
  const ptRead = () => { const A = {}; $$('.hb-ptf input, .hb-ptf select').forEach(x => { const k = x.name; if (!k) return; if (x.type === 'radio'){ if (x.checked) A[k] = x.value; } else if (x.type === 'checkbox'){ A[k] = (A[k] || []).concat(x.checked ? [x.value] : []); } else if (String(x.value).trim()) A[k] = String(x.value).slice(0, 60); }); Object.keys(A).forEach(k => { if (Array.isArray(A[k]) && !A[k].length) delete A[k]; }); return A; };
  const ptFill = A => $$('.hb-ptf input, .hb-ptf select').forEach(x => { const v = A[x.name]; if (v == null) return; if (x.type === 'radio') x.checked = v === x.value; else if (x.type === 'checkbox') x.checked = Array.isArray(v) && v.includes(x.value); else x.value = v; });
  // right only when every part is right (one try, no help): b blank, f right, x not right
  function ptMark(it, i, A){
    const g = j => A[`pt${i}${j == null ? '' : '-' + j}`];
    const any = Object.keys(A).some(k => k === 'pt' + i || k.startsWith(`pt${i}-`)); if (!any) return 'b';
    let ok = false;
    if (it.type === 'numerical') ok = it.parts.every((p, j) => p.kind === 'choice' ? p.options.some(o => o.correct && o.letter === g(j)) : withinTol(p, parseNum(String(g(j) || ''))));
    else if (it.type === 'matching') ok = it.left.every((l, j) => g(j) === l.ans);
    else if (it.type === 'fill-blank' || it.type === 'label-diagram') ok = scoreItem(it, (it.type === 'fill-blank' ? it.blanks : it.labels).map((_, j) => g(j) || '').join(';')).state === 'right';
    else ok = scoreItem(it, [].concat(g() || []).join('')).state === 'right';
    return ok ? 'f' : 'x';
  }
  // the likely kind of mistake, from the slip the answer shows (a power of ten, a sign, a known wrong path), else nothing
  function ptGuess(it, i, A, r){
    if (r === 'b') return 'start'; if (it.type !== 'numerical') return '';
    for (let j = 0; j < it.parts.length; j++){ const p = it.parts[j]; if (p.kind === 'choice') continue; const v = parseNum(String(A[`pt${i}-${j}`] || '')); if (!isFinite(v) || withinTol(p, v)) continue;
      let t = ''; try { const mm = typeof mistakeMatch === 'function' ? mistakeMatch(it, j, v) : null; t = mm && mm.label ? mm.label : typeof autoSlip === 'function' ? autoSlip(it, j, v) || '' : ''; } catch {}
      const k = mkSlipKind(t); if (k) return k;
      if (isFinite(p.value) && p.value){ const ratio = v / p.value; if ([1e3, 1e-3, 100, 0.01, 1e6, 1e-6].some(x => Math.abs(ratio / x - 1) < 0.02)) return 'units'; if (Math.abs(ratio + 1) < 0.02) return 'careless'; } }
    return '';
  }
  const ansText = (it, i, A) => { const g = j => A[`pt${i}${j == null ? '' : '-' + j}`];
    if (it.type === 'numerical') return it.parts.map((p, j) => `${it.parts.length > 1 ? esc(p.label) + ') ' : ''}${g(j) != null ? esc(g(j)) + (p.kind === 'choice' ? '' : p.units ? ' ' + esc(p.units) : '') : '(blank)'}`).join('; ');
    if (it.type === 'multiple-choice' || it.type === 'multi-select' || it.type === 'true-false'){ const v = [].concat(g() || []).join(', '); return v ? esc(v === 'T' ? 'True' : v === 'F' ? 'False' : v) : '(blank)'; }
    const n = (it.blanks || it.labels || it.left || []).length; return Array.from({length:n}, (_, j) => `(${j + 1}) ${g(j) ? esc(g(j)) : '–'}`).join('; ');
  };
  // calibration: the prediction against the score, in one line
  const calLine = (p, s) => p === s ? 'Spot on. You knew what you knew.' : p > s ? `You expected ${p} and got ${s}. Feeling ready isn’t the same as being ready: study the ones you missed before the real test.` : `You expected ${p} and got ${s}. You know more than you think. Trust your studying a little more.`;
  const calTrend = () => { const P = H.pt.slice(-4).map(x => Math.abs(x.s - x.p)); if (P.length < 2) return ''; return `Your guesses were off by ${P.join(', then ')}${P[P.length - 1] < P[0] ? ': getting closer.' : P.every(x => !x) ? ': right every time.' : '.'}`; };
  // ---- Practice test: the start page (why, the prediction, the timer) ----
  function ptIntroHTML(){
    const u = unitAt(ptU), last = ptLast(u), cur0 = ptGet(u.name), mins = ptMin(u);
    return pvBar() + subHead() + `<main class="pr-card hb-pt"><h2 class="hb-h2">Practice test: ${esc(u.name)}</h2>
      <p class="m0">Like the real test: <b>5 problems</b> (2 mild, 2 medium, 1 spicy) from your open ${esc(u.name)} topics, with new numbers. No hints, no help steps, and nothing is checked until you hand it in.</p>
      <p class="pr-sm m0 hb-why"><b>Why?</b> Testing yourself beats rereading. It shows what you really know, so you study the right things.</p>
      ${cur0 ? `<div class="pr-hint" role="status"><b>You have a practice test in progress.</b> <button type="button" class="pr-btn pr-go" data-h="ptresume">Go back to it</button></div>` : ''}
      <form data-f="pt" class="pr-name"><fieldset class="hb-fs"><legend><b>How many of 5 will you get right?</b> <span class="pr-sm">Guess before you start. You’ll compare after.</span></legend>
        <div class="pr-chips" role="group" aria-label="Your guess">${[0, 1, 2, 3, 4, 5].map(n => `<button type="button" class="pr-chip" data-ptp="${n}" aria-pressed="${ptPred === n}">${n}</button>`).join('')}</div></fieldset>
        <label class="tog hb-tog"><input type="checkbox" id="hb-ptt"${ptUseTimer ? ' checked' : ''}> <span>Use a timer: <b>${mins} minutes</b>, about what 5 problems get on the real test. You can turn it off.</span></label>
        <p class="pr-warn m0" id="hb-pterr" role="alert"></p>
        <div class="pr-acts"><button class="pr-btn pr-go" type="submit">Start the practice test</button></div></form>
      ${last ? `<p class="pr-sm m0">Last time (${esc(new Date(last.e || last.d).toLocaleDateString(undefined, {month:'short', day:'numeric'}))}): you guessed ${last.p} and got ${last.s} of ${last.n}.</p>` : ''}</main>` + foot();
  }
  function ptStart(){
    const u = unitAt(ptU); if (!u || !ptCan(u)) { view = 'hub'; return render(); }
    fresh(); plEnsure(); save();
    const pk = ptPick(u), list = pk.list.map(x => Object.assign(x, {sd:ptSeed(x.q)}));
    ptCur = u.name; ptPut({u:u.name, d:now(), p:ptPred, tm:ptUseTimer ? ptMin(u) : 0, list, a:{}, sub:pk.subs});
    view = 'ptrun'; render(); window.scrollTo(0, 0); const h = $('.hb-ptq .pr-topic'); if (h){ h.tabIndex = -1; h.focus({preventScroll:true}); }
  }
  // ---- Practice test: all 5 problems on one page, like paper ----
  function ptRunHTML(){
    const P = ptGet(); if (!P) return '';
    const left = P.tm ? P.d + P.tm * 60e3 - now() : 0;
    return pvBar() + `<div class="hb-ptbar" role="timer" aria-live="off"><button type="button" class="pr-btn pr-hubback" data-h="ptleave">← Leave (answers are saved${P.tm ? ', the clock keeps running' : ''})</button><span class="hb-ptclock">${P.tm ? (left > 0 ? `<b data-pt="clock">${clock(left / 1000)}</b> left` : PT_UP) : P.off ? 'Timer off' : 'No timer'}</span>${P.tm && left > 0 ? '<button type="button" class="pr-link" data-h="ptnotimer">Turn off the timer</button>' : ''}</div><span data-pt="live" role="status" style="${SRO}"></span>`
      + `<main class="pr-card hb-pt"><h2 class="hb-h2">Practice test: ${esc(P.u)}</h2><p class="pr-sm m0">Answer what you can. Nothing is checked until you hand it in. You guessed <b>${P.p}</b> of 5.${(P.sub || []).length ? ` Your open topics are short of ${[...new Set(P.sub.map(x => HEAT_L[x[0]].toLowerCase()))].join(' and ')} problems, so the nearest level fills in.` : ''}</p>
      <ol class="hb-ptl">${P.list.map((x, i) => { const it = mkInst(qById(x.q), x.sd); return `<li class="hb-ptq"><div class="pr-topic">Problem ${i + 1} of ${P.list.length}<span class="pr-att">${HEAT_L[x.h]}</span></div>${paperOpen(PCFG, 'pr-paper', null)}${questionHTML(it, PCFG, 'exam')}</div><div class="pr-form hb-ptf">${ptInputs(it, i)}</div></li>`; }).join('')}</ol>
      <p class="pr-warn m0" id="hb-pterr2" role="alert"></p><div class="pr-acts"><button class="pr-btn pr-go" data-h="ptsubmit">Hand in my test</button></div></main>` + foot();
  }
  const PT_UP = '<b>Time’s up.</b> On the real test you’d hand it in now. Finish, then hand it in.', SRO = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
  function ptTimerOn(){
    if (ptTick) clearInterval(ptTick);
    ptTick = setInterval(() => { if (!root.isConnected || view !== 'ptrun'){ clearInterval(ptTick); ptTick = null; return; } const P = ptGet(), c = $('[data-pt=clock]'); if (!P || !P.tm || !c) return;
      const left = P.d + P.tm * 60e3 - now(); if (left > 0) c.textContent = clock(left / 1000); else { const w = $('.hb-ptclock'), o = $('[data-h=ptnotimer]'), lv = $('[data-pt=live]'); if (w) w.innerHTML = PT_UP; if (o) o.remove(); if (lv) lv.textContent = 'Time’s up.'; } }, 1000);
  }
  function ptSubmit(force){
    const P = ptGet(); if (!P) { view = 'hub'; return render(); }
    const A = Object.assign({}, P.a, ptRead()), blank = P.list.filter((x, i) => ptMark(mkInst(qById(x.q), x.sd), i, A) === 'b').length;
    if (blank === P.list.length){ const e = $('#hb-pterr2'); if (e) e.textContent = 'Answer at least one problem before you hand it in. Stuck on all of them? Leave, practice the topics, and come back.'; return; }
    if (blank && !force){ const e = $('#hb-pterr2'); if (e) e.innerHTML = `${plural(blank, 'problem')} ${blank === 1 ? 'is' : 'are'} blank. On a test, a try beats a blank. <button type="button" class="pr-link" data-h="ptforce">Hand it in anyway</button>`; return; }
    fresh(); const e1 = now(), sec = Math.round((e1 - P.d) / 1000), R = Object.assign({u:P.u, d:P.d, e:e1, p:+P.p || 0, n:P.list.length, s:0, tm:+P.tm || +P.off || 0, sec, q:[], a:A}, P.off ? {off:1} : {}, P.lv ? {lv:Math.min(99, +P.lv)} : {});
    if (P.late || (P.tm && sec > P.tm * 60)) R.late = 1;
    P.list.forEach((x, i) => { const it = mkInst(qById(x.q), x.sd), r = ptMark(it, i, A), g = r === 'f' ? '' : ptGuess(it, i, A, r); if (r === 'f') R.s++;
      R.q.push({q:x.q, t:x.t, h:x.h, sd:x.sd, r, k:g, g:g ? 1 : 0});
      H.att.push(Object.assign({q:x.q, t:x.t, d:e1, r:r === 'f' ? 'f' : 's', s:'', pt:1}, r === 'b' ? {b:1} : {}));
      rvAfter({id:x.q, v:r === 'f' ? 'f' : 's', tries:1, l:0, h:numKey(it), mk:r === 'b' ? '' : g}, x.t, 'pt'); });   // a blank's "where to start" is only a suggestion until tapped
    H.pt.push(R); save(); ptPut(null); ptRes = H.pt.length - 1; view = 'ptres'; render(); window.scrollTo(0, 0); const h = $('.hb-h2'); if (h){ h.tabIndex = -1; h.focus({preventScroll:true}); }
  }
  // ---- Practice test results: guess against score, then each problem with its worked solution and the kind of mistake ----
  function ptResHTML(){
    const R = H.pt[ptRes]; if (!R) return hubHTML();
    const miss = R.q.filter(x => x.r !== 'f').length, used = Math.round(R.sec / 60);
    return pvBar() + subHead() + `<main class="pr-card hb-pt"><h2 class="hb-h2">Practice test: ${esc(R.u)}</h2>
      <div class="hb-cal" role="group" aria-label="Your guess and your score"><div><small>You guessed</small><b data-pt="pred">${R.p}</b></div><div><small>You got</small><b data-pt="score">${R.s} of ${R.n}</b></div></div>
      <p class="m0 hb-calline" data-pt="cal"><b>${esc(calLine(R.p, R.s))}</b>${H.pt.length > 1 ? ' ' + esc(calTrend()) : ''}</p>
      <p class="pr-sm m0">${used ? `You took ${plural(used, 'minute')}${R.tm ? ` of ${R.tm}${R.late ? ', past the time' : ''}${R.off ? ' (you turned the timer off)' : ''}` : ''}.` : ''}${R.lv ? ' You left the test partway. If you looked anything up, the real test may go differently.' : ''} ${miss ? `${plural(miss, 'problem')} you missed ${miss === 1 ? 'is' : 'are'} on <button type="button" class="pr-link" data-h="missed">My missed list</button> and will come back in Review today with new numbers.` : 'All right. Nice work.'} This is practice: it doesn’t go to your teacher.</p>
      <ol class="hb-ptl">${R.q.map((x, i) => { const q = qById(x.q); if (!q) return ''; const it = mkInst(q, x.sd), K = MK_TYPES.find(y => y[0] === x.k);
        return `<li class="hb-ptq hb-ptr-${x.r}" data-i="${i}"><div class="pr-topic">Problem ${i + 1} · ${HEAT_L[x.h]}<span class="pr-att ${x.r === 'f' ? 'pr-ok' : 'pr-bad'}">${x.r === 'f' ? '✓ Right' : x.r === 'b' ? '✗ Blank' : '✗ Not right'}</span></div>${paperOpen(PCFG, 'pr-paper', null)}${questionHTML(it, PCFG, 'exam')}</div>
          <p class="m0"><b>Your answer:</b> ${ansText(it, i, R.a || {})}</p>
          <details class="hb-ptsol"${x.r === 'f' ? '' : ' open'}><summary>Worked solution</summary><div class="pr-ex pr-sol">${pgWorkedHTML(it, q.topic)}</div></details>
          ${x.r === 'f' ? '' : `<div class="pr-se pr-card2 pr-mk" role="group" aria-label="What kind of mistake was problem ${i + 1}?"><p class="m0"><b>What kind of mistake was it?</b> <span class="pr-sm">${x.k && !x.g ? 'Saved to your missed list.' : x.k ? 'Our guess is marked “likely”. Tap it if it’s right, or tap another.' : 'One tap. Naming it helps you not make it again.'}</span></p><details class="hb-ptcmp"><summary>Compare with the right answer</summary><p class="m0"><b>Right answer:</b> ${String(keyAnswer(it)).replace(/ \(±[^)]*\)/g, '')}</p><p class="pr-sm m0">Then work through the steps above to see where yours went off.</p></details><div class="pr-chips pr-mkc">${MK_TYPES.map(([k, l]) => { const sug = x.g && x.k === k; return `<button type="button" class="pr-chip${sug ? ' pr-sug' : ''}" data-h="ptmk" data-i="${i}" data-v="${k}" aria-pressed="${!x.g && x.k === k}">${esc(l)}${sug ? ' <span class="pr-sm">(likely)</span>' : ''}</button>`; }).join('')}</div>${K && !x.g ? `<p class="pr-sm m0 pr-mktip"><b>Tip:</b> ${esc(MK_TIP[x.k])}</p>` : ''}</div>`}</li>`; }).join('')}</ol>
      <div class="pr-acts"><button type="button" class="pr-btn" data-h="hub">Back to hub</button>${uIdx(R.u) >= 0 && ptCan(units[uIdx(R.u)]) ? `<button type="button" class="pr-btn pr-go" data-h="pt" data-u="${uIdx(R.u)}">Take another practice test</button>` : ''}</div></main>` + foot();
  }
  function ptMk(i, k){ fresh(); const R = H.pt[ptRes], x = R && R.q[+i]; if (!x || !MK_TIP[k]) return; x.k = k; x.g = 0; rvMistake({id:x.q, k}); save(); render(); const c = $(`[data-h=ptmk][data-i="${i}"][data-v="${k}"]`); if (c) c.focus(); }
  // ---- Study guide: the teacher's for the unit, or one made from the unit's open topics ----
  function sgOf(u){
    const ok = q => q && q.use !== 'test' && qOpen(q.id), tOf = id => topicOfQ(id), sgT = m.sg && m.sg[u.name];
    if (Array.isArray(sgT) && Array.isArray(sgT[1])){ const secs = sgT[1].map(([h, k, idx]) => ({h:+h || 2, k:+k || 0, list:(Array.isArray(idx) ? idx : []).map(i => items[i]).filter(ok).map(q => ({q, t:tOf(q.id)}))})).filter(s => s.list.length);
      if (secs.reduce((a, s) => a + s.list.length, 0) >= 3) return {title:String(sgT[0] || 'Study guide'), mine:true, secs}; }
    // made here: 4 mild, 4 medium, 2 spicy, spread over the topics, the same list every visit
    const pool = unitPool(u), rng = mulberry32(seedHash(SID + '|' + u.name) >>> 0), used = new Set(), secs = [];
    [[1, 4], [2, 4], [3, 2]].forEach(([h, n]) => { const have = shuffle(pool.filter(x => x.h === h), rng), byT = {}; have.forEach(x => { (byT[x.t] = byT[x.t] || []).push(x); });
      const got = [], ks = Object.keys(byT); while (got.length < n && ks.some(k => byT[k].length)) ks.forEach(k => { while (byT[k].length && got.length < n){ const x = byT[k].shift(); if (used.has(famOf(x.q.id))) continue; used.add(famOf(x.q.id)); got.push({q:x.q, t:x.t}); break; } });
      if (got.length) secs.push({h, k:0, list:got}); });
    return {title:'Study guide: ' + u.name, mine:false, secs};
  }
  const lastAtt = id => { for (let i = H.att.length - 1; i >= 0; i--) if (H.att[i].q === id && H.att[i].r !== 'k') return H.att[i]; return null; };
  function sgHTML(){
    const u = unitAt(sgU); if (!u) return hubHTML();
    const G = sgOf(u), mk = H.sg[u.name] || {}, all = G.secs.flatMap(s => s.list), y = all.filter(x => mk[x.q.id] === 'y').length, n = all.filter(x => mk[x.q.id] === 'n').length;
    let num = 0;
    const row = x => { const a = lastAtt(x.q.id), v = mk[x.q.id] || '', t = tByCode(x.t); num++;
      const st2 = !a ? 'Not tried yet' : a.r === 'f' ? 'Right on the first try' : a.r === 'r' ? 'Right after another try or help' : 'Missed last time';
      return `<li class="hb-sgi" data-q="${esc(x.q.id)}"><span class="hb-tn"><b>${num}. ${esc(x.q.title || 'Problem')}</b><small>${t ? esc(t.name) + ' · ' : ''}${st2}${v === 'y' && a && a.r === 's' ? ' · <b class="tx-warn">You marked this, but you missed it last time.</b>' : ''}</small></span>
        <span class="hb-sga"><button type="button" class="pr-btn" data-h="sgtry" data-q="${esc(x.q.id)}">Try it</button><span class="pr-chips" role="group" aria-label="Can you do problem ${num}?"><button type="button" class="pr-chip" data-h="sgmark" data-v="y" data-q="${esc(x.q.id)}" aria-pressed="${v === 'y'}">I can do this</button><button type="button" class="pr-chip" data-h="sgmark" data-v="n" data-q="${esc(x.q.id)}" aria-pressed="${v === 'n'}">Not yet</button></span></span></li>`; };
    return pvBar() + subHead() + `<main class="pr-card hb-sg"><h2 class="hb-h2">${esc(G.title)}</h2>
      <p class="m0">${G.mine ? 'Your teacher’s study guide, online.' : `Made from your open ${esc(u.name)} topics.`} Try each problem with new numbers (help steps are there if you need them). Then be honest: <b>I can do this</b>, or <b>Not yet</b>. “Not yet” problems come back in Review today.</p>
      <p class="pr-sm m0" data-sg="sum"><b>${y}</b> of ${all.length} marked “I can do this” · <b>${n}</b> not yet</p>
      ${G.secs.map(s => `<h3 class="hb-uh">${LEVEL_ICON_TXT(s.h)}${HEAT_L[s.h]}${s.k && s.k < s.list.length ? ` (Choose ${s.k})` : ''}</h3>${s.k && s.k < s.list.length ? `<p class="pr-sm m0">Do any ${s.k} of these ${s.list.length}.</p>` : ''}<ul class="hb-msl">${s.list.map(row).join('')}</ul>`).join('')}
      </main>` + foot();
  }
  function sgMark(qid, v){
    const u = unitAt(sgU); if (!u || !qById(qid)) return; fresh(); const M = H.sg[u.name] = Object.assign({}, H.sg[u.name] || {}), d = dnum(now());
    M[qid] = v; let x = H.rv.find(y => y.q === qid);
    if (v === 'n' && (!x || x.x)){ if (!x){ x = {q:qid, f:now(), n:0}; H.rv.push(x); } Object.assign(x, {s:d, g:0, due:d, x:0, u:now(), t:topicOfQ(qid), m:now(), r:'n'}); }   // comes back in today's review
    if (v === 'y' && x && x.r === 'n' && !(+x.n > 0)) H.rv = H.rv.filter(y => y !== x);   // marked by mistake, never missed: off the list
    save(); render(); const c = $(`[data-h=sgmark][data-q="${CSS.escape(qid)}"][data-v="${v}"]`); if (c) c.focus();
  }
  // the hub's buttons for a unit
  const unitTools = (u, ui) => { const pt = ptCan(u), sg = sgCan(u); if (!pt && !sg) return ''; const L = ptLast(u);
    return `<div class="hb-ut">${pt ? `<button type="button" class="hb-tile hb-utb" data-h="pt" data-u="${ui}"><span class="hb-ic" aria-hidden="true">⏱</span><span><b>Practice test</b><small>${ptGet(u.name) ? '<b>In progress.</b> Go back to it' : L ? `Last: ${L.s} of ${L.n} (you guessed ${L.p})` : '5 problems, like the real test'}</small></span></button>` : ''}${sg ? `<button type="button" class="hb-tile hb-utb" data-h="sg" data-u="${ui}"><span class="hb-ic" aria-hidden="true">☰</span><span><b>Study guide</b><small>${(() => { const G = sgOf(u), M = H.sg[u.name] || {}, all = G.secs.flatMap(s => s.list), y = all.filter(x => M[x.q.id] === 'y').length; return y ? `${y} of ${all.length} I can do` : G.mine ? 'From your teacher' : `${all.length} problems`; })()}</small></span></button>` : ''}</div>`; };
  // ---- Study plans, looking back, and private habit milestones (all on this device; nothing is sent) ----
  // H.pl: one entry per study session: d start, f what they planned ('' none), fl its words, m minutes, p when planned, sk skipped, i started without a plan,
  //   c closed (the last thing done, or when they looked back), ask (look back at the next start), rq ("Keep going" on the time's-up card), rs (look back skipped),
  //   w (real work was done), rf the look back {d, o how it went (y, s, o), n next-time key, nl its words, t own words}.
  // H.ms: habit milestones earned {key: time}. H.pq: {off: don't ask to plan, m: last minutes picked, sn: milestones already shown}.
  // A session ends after 2 hours with nothing done. Real work: 3 problems tried (skips don't count) or a practice test.
  const PL_GAP = 2 * 3600e3, PL_MAX = 30, PL_MIN = [10, 20, 30];
  const MK_PLAN = {start:'problems where I didn’t know where to start', idea:'my wrong-idea mistakes', math:'my math slips', units:'my units mistakes', misread:'problems I misread', careless:'my careless slips'};
  const cap1 = s => String(s).charAt(0).toUpperCase() + String(s).slice(1), low1 = s => String(s).charAt(0).toLowerCase() + String(s).slice(1);
  const plLast = () => H.pl[H.pl.length - 1] || null;
  const plMin = m => PL_MIN.includes(+m) ? +m : 20;   // planned minutes are always 10, 20 or 30 (a loaded file can't put anything else on the page)
  const plEnd = E => E.c || now();
  // a real try: not a skip, and not a practice-test answer left blank
  const ptBlanks = () => { const B = new Set(); H.pt.forEach(x => { if (x && Array.isArray(x.q)) x.q.forEach(y => { if (y && y.r === 'b') B.add(y.q + '|' + (x.e || x.d)); }); }); return B; };
  const tried = () => { const B = ptBlanks(); return a => !!a && a.r !== 'k' && !a.b && !(a.pt && B.has(a.q + '|' + a.d)); };
  const plAtt = E => H.att.filter(a => a.d >= E.d && a.d <= plEnd(E)).filter(tried());
  const plPts = E => H.pt.filter(x => x && (x.e || x.d) >= E.d && (x.e || x.d) <= plEnd(E));
  const plWork = E => plAtt(E).length >= 3 || plPts(E).length > 0;
  const plLastAct = E => plAtt(E).concat(plPts(E).map(x => ({d:x.e || x.d}))).reduce((t, a) => Math.max(t, a.d || 0), +E.p || E.d);
  const plOpenE = E => !!E && !E.c && now() - plLastAct(E) < PL_GAP;
  // a session left with nothing done for 2 hours is closed at its last activity; a planned one with real work asks "How did it go?" next time
  function plTidy(){
    const E = plLast(); if (!E || E.c || plOpenE(E)) return false;
    E.c = plLastAct(E); if (E.f && !E.sk && plWork(E) && !E.rf) E.ask = 1; return true;
  }
  // start a session when practice starts without one (so "Done for now?" can show after real work)
  function plEnsure(){ plTidy(); const E = plLast(); if (!E || E.c){ H.pl.push({d:now(), f:'', sk:1, i:1}); } }
  const plTestUnit = () => { const w = winOf(H.per), cand = units.filter(ptCan); if (!cand.length) return null; const u = cand[cand.length - 1];
    if (w && w.a.getTime() > now() && w.a.getTime() - now() < 10 * DAY) return {u, w};
    return !H.pt.some(x => x.u === u.name && now() - (x.e || x.d) < 7 * DAY) && H.att.filter(a => a.r !== 'k').length >= 5 ? {u, w:null} : null; };
  // what a plan or a next-time choice points to, if it can still be done
  // the teacher's "Here's what to work on" card: problems not fixed yet and topics with under 3 right
  function foLeft(){ if (!FO || FO.x) return 0; const since = +FO.d || 0, ok = a => a.d >= since && (a.r === 'f' || a.r === 'r');
    const P = FO.p.filter(x => qById(x.id) && !H.att.some(a => a.q === x.id && ok(a)));
    const TT = FO.t.filter(t => { const T = tByCode(t.code); return (T && isOpen(T) || t.ids.some(id => qById(id))) && H.att.filter(a => a.t === t.code && ok(a)).length < 3; });
    return P.length + TT.length; }
  function plValid(k){ k = String(k || ''); const [t, v] = [k.split(':')[0], k.slice(k.indexOf(':') + 1)];
    if (k === 'fo') return foLeft() > 0;
    if (k === 'rv') return rvCount() > 0; if (k === 'mix') return openT().length > 1; if (k === 'own') return true;
    if (t === 'as'){ const a = myAs().find(x => x.id === v); return !!a && !H.ac[a.id] && !asLock(a); }
    if (t === 'pt'){ const i = uIdx(v); return i >= 0 && ptCan(units[i]); }
    if (t === 'tp'){ const T = tByCode(v); return !!T && isOpen(T); }
    if (t === 'mk') return !!MK_PLAN[v] && H.rv.some(x => !x.x && x.k === v && qById(x.q) && qOpen(x.q));
    return false; }
  function plLabel(k){ k = String(k || ''); const t = k.split(':')[0], v = k.slice(k.indexOf(':') + 1);
    if (k === 'fo') return FO && FO.n ? 'Teacher’s list: ' + FO.n : 'My teacher’s list';
    if (k === 'rv') return 'Review today'; if (k === 'mix') return 'Mixed practice'; if (k === 'own') return 'Something else';
    if (t === 'as'){ const a = AS.find(x => x.id === v); return a ? a.name : 'An assigned set'; }
    if (t === 'pt') return 'Practice test: ' + v; if (t === 'tp'){ const T = tByCode(v); return T ? T.name : 'A topic'; }
    if (t === 'mk') return cap1(MK_PLAN[v] || 'my missed problems'); return ''; }
  // the plan's choices: what they said last time, Review today, assigned sets, a practice test before the test, a topic that needs review, their most common mistake
  function plFocus(){
    const out = [], add = (k, s) => { if (out.length < 5 && plValid(k) && !out.some(x => x.k === k)) out.push({k, l:plLabel(k), s:s || ''}); };
    add('fo', foLeft() + ' to do');   // what the teacher sent comes first
    const R = plSaidRf(); if (R && R.n) add(R.n, 'you said');
    const n = rvCount(); if (n) add('rv', n + ' due');
    myAs().filter(a => !H.ac[a.id]).sort((a, b) => asDue(a) - asDue(b)).slice(0, 2).forEach(a => add('as:' + a.id, asLate(a) ? 'past due' : 'due ' + dshow(dnum(asDue(a).getTime()))));
    const tu = plTestUnit(); if (tu) add('pt:' + tu.u.name, tu.w ? 'test ' + dshow(dnum(tu.w.a.getTime())) : '');
    openT().filter(t => tStatus(t) === 'review').slice(0, 1).forEach(t => add('tp:' + t.code, 'needs review'));
    const MT = mkTotals(); if (MT.top) add('mk:' + MT.top);
    if (openT().length > 1) add('mix'); else if (openT().length) add('tp:' + openT()[0].code);
    return out;
  }
  // next-time choices, from their own data
  function plNext(){
    const out = [], add = (k, l) => { if (out.length < 5 && !out.some(x => x.k === k)) out.push({k, l}); }, h = habits();
    const MT = mkTotals(); if (MT.top && plValid('mk:' + MT.top)) add('mk:' + MT.top, 'Start with ' + MK_PLAN[MT.top]);
    const a = myAs().filter(x => !H.ac[x.id]).sort((x, y) => asDue(x) - asDue(y))[0]; if (a) add('as:' + a.id, 'Work on ' + a.name);
    if (H.rv.some(x => !x.x)) add('rv', 'Do Review today first');
    const t = openT().find(x => tStatus(x) === 'review'); if (t) add('tp:' + t.code, 'Practice ' + t.name);
    const tu = plTestUnit(); if (tu) add('pt:' + tu.u.name, 'Take a practice test');
    if (h.help && h.help.now >= 1) add('h:help', 'Use one less help step');
    if (h.read) add('h:try', 'Try once more before I show the answer');
    if (h.nDays < 3) add('h:space', 'Study again on another day this week');
    if (out.length < 3 && openT().length > 1) add('mix', 'Mix my topics');
    return out;
  }
  // only the most recent look back counts as "last time", and only for 14 days
  const plSaidRf = () => { for (let i = H.pl.length - 1; i >= 0; i--){ const R = H.pl[i].rf; if (R && R.o) return (R.t || R.nl) && now() - (+R.d || H.pl[i].d) < 14 * DAY ? R : null; } return null; };
  // how much of the session went to the plan
  function plOnPlan(E){ const A = plAtt(E), k = String(E.f || ''), t = k.split(':')[0], v = k.slice(k.indexOf(':') + 1);
    if (k === 'fo'){ const S = foIds(), C = new Set(FO ? FO.t.map(x => x.code) : []); return A.filter(a => S.has(a.q) || C.has(a.t)).length; }
    if (k === 'rv') return A.filter(a => a.rv).length; if (t === 'as') return A.filter(a => a.a === v).length; if (t === 'tp') return A.filter(a => a.t === v).length;
    if (t === 'pt') return A.filter(a => a.pt && unitOf(a.t) === v).length; if (t === 'mk'){ const S = new Set(H.rv.filter(x => x.k === v).map(x => x.q)); return A.filter(a => S.has(a.q)).length; }
    return A.length; }
  const PL_O = {y:'Did my plan', s:'Did part of it', o:'Did something else'}, PL_O0 = {y:'Went well', s:'It was OK', o:'It was hard'};
  const plOL = (E, o) => (E.f ? PL_O : PL_O0)[o] || '';
  let plF = null, plM = null, plRf = false, plForce = false, plT2 = 0, plNk = '', msFresh = [];
  // what the top of the hub shows: a look back, the plan, the plan in progress, or nothing
  function plState(){
    const ask = H.pl.slice(-4).filter(E => E.ask && !E.rf && !E.rs && now() - E.d < 7 * DAY).pop();
    if (plT2){ const E = H.pl.find(x => x.d === plT2); if (E && E.rf) return {k:'rf2', E}; plT2 = 0; }
    if (ask) return {k:'rf', E:ask, old:true};
    const E = plLast();
    if (E && !E.c){
      if (plRf && plWork(E)) return {k:'rf', E};
      if (E.f && !E.rq && plWork(E) && now() - (E.p || E.d) >= plMin(E.m) * 60e3) return {k:'rf', E, up:true};
      if (plForce) return {k:'plan', E};
      return E.f ? {k:'on', E} : plWork(E) ? {k:'look', E} : null;
    }
    if (plForce || !H.pq.off && !(E && now() - (E.c || E.d) < PL_GAP) && (openT().length || myAs().length)) return {k:'plan'};
    return null;
  }
  function plHTML(){
    const st = plState(); if (!st) return '';
    if (st.k === 'plan'){
      const F = plFocus(), R = plSaidRf(); if (plF == null || !F.some(x => x.k === plF) && plF !== 'own') plF = F.length ? F[0].k : 'own'; if (plM == null) plM = PL_MIN.includes(+H.pq.m) ? +H.pq.m : 20;
      // one row: what, how long, Start (a 10-second plan; the warm-up tick goes above the row)
      return `<section class="pr-card hb-plan" aria-labelledby="hb-plh"><div class="hb-plhd"><h2 class="hb-h2" id="hb-plh">Plan this session <span class="pr-sm">10 seconds, so you use your time well</span></h2><button type="button" class="pr-link pr-sm" data-h="ploff">Don’t ask me at the start</button></div>
        ${R ? `<p class="m0 hb-said">Last time you said: <b>“${esc(R.t || R.nl)}”</b></p>` : ''}
        <div class="hb-plrow"><fieldset class="hb-fs"><legend><b>What will you work on?</b></legend><div class="pr-chips" data-g="plf">${F.concat([{k:'own', l:'Something else'}]).map(x => `<button type="button" class="pr-chip" data-h="plf" data-v="${esc(x.k)}" aria-pressed="${plF === x.k}">${esc(x.l)}${x.s ? ` <span class="pr-sm">· ${esc(x.s)}</span>` : ''}</button>`).join('')}</div></fieldset>
        <fieldset class="hb-fs"><legend><b>For how long?</b></legend><div class="pr-chips" data-g="plm">${PL_MIN.map(n => `<button type="button" class="pr-chip" data-h="plm" data-v="${n}" aria-pressed="${plM === n}">${n} min</button>`).join('')}</div></fieldset>
        <div class="pr-acts"><button type="button" class="pr-btn pr-go" data-h="plgo">Start</button><button type="button" class="pr-btn" data-h="plskip">Skip</button></div></div></section>`;
    }
    const E = st.E;
    if (st.k === 'on'){ const left = Math.ceil(((E.p || E.d) + plMin(E.m) * 60e3 - now()) / 60e3);
      return `<section class="pr-card hb-plan hb-plon" aria-label="Your plan"><p class="m0"><b>Your plan:</b> ${esc(E.fl || plLabel(E.f))} · ${plMin(E.m)} min. <span class="pr-sm">${left > 0 ? `About ${plural(left, 'minute')} left.` : 'Time’s up.'}</span></p>
        <div class="pr-acts">${E.f !== 'own' && plValid(E.f) ? '<button type="button" class="pr-btn pr-go" data-h="plgo2">Go to it</button>' : ''}${fcGet() ? '' : '<button type="button" class="pr-btn" data-h="fc">Use the focus timer</button>'}<button type="button" class="pr-btn" data-h="pldone">Done for now</button></div></section>`; }
    if (st.k === 'look') return `<section class="pr-card hb-plan hb-plon" aria-label="Look back"><p class="m0">Done studying for now? <button type="button" class="pr-link" data-h="pldone">Look back in 10 seconds</button></p></section>`;
    if (st.k === 'rf2'){ const N = plNext();
      return `<section class="pr-card hb-plan" aria-labelledby="hb-plh"><h2 class="hb-h2" id="hb-plh" tabindex="-1">What will you do next time?</h2><p class="pr-sm m0">Saved: “${esc(plOL(E, E.rf.o))}”. Pick one or write your own. You’ll see it when you come back.</p>
        <div class="pr-chips" data-g="pln">${N.map(x => `<button type="button" class="pr-chip" data-h="pln" data-v="${esc(x.k)}" aria-pressed="${plNk === x.k}">${esc(x.l)}</button>`).join('')}</div>
        <label class="pr-sm" for="hb-rft">Or in your own words (optional)</label><input class="pr-in" id="hb-rft" maxlength="80" autocomplete="off" placeholder="Like: start with the energy problems">
        <div class="pr-acts"><button type="button" class="pr-btn pr-go" data-h="plsave">Save</button><button type="button" class="pr-btn" data-h="plskip2">Skip</button></div></section>`; }
    // How did it go? One tap saves it.
    const A = plAtt(E), mins = Math.max(1, Math.round((plLastAct(E) - E.d) / 60e3)), right = A.filter(a => a.r === 'f').length, P = plPts(E), on = E.f && E.f !== 'own' ? plOnPlan(E) : -1;
    const O = E.f ? PL_O : PL_O0;
    return `<section class="pr-card hb-plan" aria-labelledby="hb-plh"><h2 class="hb-h2" id="hb-plh" tabindex="-1">${st.old ? `How did last time go? <span class="pr-sm">(${esc(dshow(dnum(E.d)))})</span>` : st.up ? 'Your time is up. How did it go?' : 'How did it go?'}</h2>
      <p class="m0">${E.f ? `You planned <b>${esc(E.fl || plLabel(E.f))}</b> for ${plMin(E.m)} minutes. ` : ''}You worked on <b data-pl="n">${plural(A.length, 'problem')}</b> in about ${plural(mins, 'minute')}${on >= 0 ? `, <b data-pl="on">${on}</b> on your plan` : ''}, and got <b>${right}</b> right on the first try${P.length ? `. You took ${plural(P.length, 'practice test')}` : ''}.</p>
      <div class="pr-chips" role="group" aria-label="How did it go?">${Object.keys(O).map(k => `<button type="button" class="pr-chip" data-h="plo" data-v="${k}">${esc(O[k])}</button>`).join('')}</div>
      <div class="pr-acts">${st.up ? '<button type="button" class="pr-btn" data-h="plnot">Keep going</button>' : ''}<button type="button" class="pr-btn" data-h="plskiprf">Skip</button></div></section>`;
  }
  // ---- Habit milestones: earned for how you study, never for scores; each once, and only you see them ----
  const MS = HUB_MS;
  function msHas(){
    const A = H.att.filter(tried()), g = {};   // skips and blank test answers never count
    g.rv1 = A.some(a => a.rv);
    const per = {}; A.forEach(a => { const k = dnum(a.d); per[k] = (per[k] || 0) + 1; }); const ds = Object.keys(per).filter(k => per[k] >= 3).map(Number).sort((a, b) => a - b);
    g.wk3 = ds.some((d, i) => i >= 2 && d - ds[i - 2] <= 6);
    g.pt1 = H.pt.some(x => x && Array.isArray(x.q) && x.q.filter(y => y && y.r !== 'b').length >= 3 && +x.s >= 1 && Math.abs((+x.s || 0) - (+x.p || 0)) <= 1);
    g.nm10 = new Set(H.mk.filter(x => x && x.k && MK_TIP[x.k] && !x.g).map(x => x.q + '|' + dnum(x.d))).size >= 10;   // one per problem a day: re-tapping doesn't add
    const miss = {}; g.back = A.slice().sort((a, b) => a.d - b.d).some(a => { const d = dnum(a.d); if (a.r === 's' || a.r === 'r'){ if (miss[a.q] == null) miss[a.q] = d; return false; } return a.r === 'f' && !(+a.l > 0) && miss[a.q] != null && d > miss[a.q]; });
    // less help: a topic's first day with 2+ calculations needed 1+ help steps each on average; a later day had 2+ right with at least 1 step fewer
    const byT = {}, avgL = L => L.reduce((s, a) => s + (+a.l || 0), 0) / L.length; A.forEach(a => { if (a.l == null || !a.t) return; const T = byT[a.t] = byT[a.t] || {}, k = dnum(a.d); (T[k] = T[k] || []).push(a); });
    g.less = Object.values(byT).some(T => { const ks = Object.keys(T).map(Number).sort((a, b) => a - b).filter(k => T[k].length >= 2); if (ks.length < 2) return false; const a0 = avgL(T[ks[0]]); return a0 >= 1 && ks.slice(1).some(k => T[k].filter(a => a.r === 'f' || a.r === 'r').length >= 2 && T[k].every(a => a.r === 'f' || a.r === 'r') && avgL(T[k]) <= a0 - 1); });
    g.early = AS.some(a => { const R = H.ac[a.id]; if (!R || !(+R.d > 0)) return false; const due = asDue(a, R.p); if (!due) return false; return dnum(R.d) < dnum(due.getTime()) - (due.getHours() < 12 ? 1 : 0); });
    g.plan = H.pl.some(E => E && E.f && !E.sk && E.w && E.rf && E.rf.o);
    const fd = {}; g.focus = H.fc.some(r => r && +r.m >= 10 && (fd[dnum(r.d)] = (fd[dnum(r.d)] || 0) + 1) >= 2);
    return g;
  }
  function msCheck(){ const g = msHas(); MS.forEach(([k]) => { if (g[k] && !(+H.ms[k] > 0)) H.ms[k] = now(); }); }
  const msGot = () => MS.filter(([k]) => +H.ms[k] > 0).length;
  // newly earned, shown once on the hub
  function msNewHTML(){
    if (!msFresh.length) return '';
    return `<section class="pr-card hb-msnew" role="status" aria-labelledby="hb-msh"><h2 class="hb-h2" id="hb-msh">New study habit</h2><ul class="hb-msl">${msFresh.map(k => { const x = MS.find(y => y[0] === k); return x ? `<li class="hb-hab on"><span class="hb-ic" aria-hidden="true">✓</span><span class="hb-tn"><b>${esc(x[1])}</b><small>${esc(x[2])}</small></span></li>` : ''; }).join('')}</ul>
      <div class="pr-acts"><button type="button" class="pr-btn" data-h="myhabits">See my habits</button><button type="button" class="pr-link" data-h="msok">OK</button></div></section>`;
  }
  function myHabitsHTML(){
    const got = MS.filter(([k]) => +H.ms[k] > 0).sort((a, b) => H.ms[a[0]] - H.ms[b[0]]), todo = MS.filter(([k]) => !(+H.ms[k] > 0));
    const S = H.pl.filter(E => E && (E.f || E.rf)).slice(-5).reverse();
    const row = E => `<li class="hb-hab"><span class="hb-tn"><b>${esc(dshow(dnum(E.d)))}: ${E.f ? `planned ${esc(/^(rv|mix|own|mk:)/.test(E.f) ? low1(E.fl || plLabel(E.f)) : E.fl || plLabel(E.f))}, ${plMin(E.m)} min` : 'no plan'}</b><small>${E.rf && E.rf.o ? esc(plOL(E, E.rf.o)) + '.' : E.c ? 'No look back.' : 'In progress.'}${E.rf && (E.rf.t || E.rf.nl) ? ` Next time: “${esc(E.rf.t || E.rf.nl)}”` : ''}</small></span></li>`;
    return pvBar() + subHead() + habitsHTML(true) + `<main class="pr-card hb-myh"><h2 class="hb-h2">Habits I’ve built</h2>
      <p class="m0">Habits you’ve built, not scores. Each one is a way of studying that works. Only you see this page.</p>
      ${got.length ? `<ul class="hb-msl">${got.map(([k, t, w]) => `<li class="hb-hab on" data-ms="${k}"><span class="hb-ic" aria-hidden="true">✓</span><span class="hb-tn"><b>${esc(t)}</b><small>${esc(w)} · ${esc(dshow(dnum(H.ms[k])))}</small></span></li>`).join('')}</ul>` : '<p class="m0">None yet. They come from how you study, like coming back to a topic on another day.</p>'}
      ${todo.length ? `<h3 class="hb-uh">Still ahead</h3><ul class="hb-msl">${todo.map(([k, t, w, how]) => `<li class="hb-hab" data-ms0="${k}"><span class="hb-ic" aria-hidden="true">○</span><span class="hb-tn"><b>${esc(t)}</b><small>${esc(how)} ${esc(w)}</small></span></li>`).join('')}</ul>` : ''}
      ${fcWeekHTML()}
      ${S.length ? `<h3 class="hb-uh">My recent plans</h3><ul class="hb-msl">${S.map(row).join('')}</ul>` : ''}
      <p class="pr-sm m0">There are no streaks to lose. Any day you study counts. <button type="button" class="pr-link" data-h="${H.pq.off ? 'plon' : 'ploff'}">${H.pq.off ? 'Ask me to plan at the start' : 'Don’t ask me to plan at the start'}</button></p></main>` + foot();
  }
  // My habits: this week's focus rounds, and what got in the way most
  function fcWeekHTML(){
    const R = H.fc.filter(r => r && now() - r.d < 7 * DAY); if (!R.length) return '';
    const mins = R.reduce((a, r) => a + (+r.m || 0), 0), said = R.filter(r => r.o === 'y' || r.o === 's' || r.o === 'n'), hit = said.filter(r => r.o === 'y').length;
    const X = {}; R.forEach(r => { if (r.x && r.x !== 'none') X[r.x] = (X[r.x] || 0) + 1; }); const top = Object.keys(X).sort((a, b) => X[b] - X[a])[0];
    const XL = {phone:'your phone', tabs:'other tabs or videos', people:'people around you', stuck:'getting stuck', tired:'being tired'};
    return `<h3 class="hb-uh">My focus rounds this week</h3><p class="m0 hb-fcwk">${plural(R.length, 'round')}, ${plural(mins, 'minute')} of focused work${said.length ? `. You reached your goal in ${hit} of ${said.length}` : ''}.${top && XL[top] ? ` What got in the way most: ${XL[top]}.` : ''}</p>`;
  }
  // go to what the plan points to
  function plGo(k){ k = String(k || ''); const t = k.split(':')[0], v = k.slice(k.indexOf(':') + 1);
    if (!plValid(k) || k === 'own'){ view = 'topics'; return render(); }
    if (k === 'rv') return practice('rv'); if (k === 'mix') return practice('mix'); if (t === 'as') return practice('as', v); if (t === 'tp') return practice('topic', v);
    if (t === 'pt') return ptOpen(uIdx(v));
    if (k === 'fo'){ view = 'hub'; render(); const c = $('.hb-fo'), h = $('#hb-foh'); if (c) c.scrollIntoView({block:'start'}); if (h){ h.tabIndex = -1; h.focus({preventScroll:true}); } return; }
    if (t === 'mk'){ view = 'missed'; render(); window.scrollTo(0, 0); const h = $('.hb-h2'); if (h){ h.tabIndex = -1; h.focus({preventScroll:true}); } } }
  const plFocusTop = () => { const h = $('#hb-plh') || $('.hb-plan button') || $('.hb-tile'); if (h){ if (h.tabIndex < 0 || h.id === 'hb-plh') h.tabIndex = -1; h.focus({preventScroll:false}); } };
  function plClick(h, b){
    const v = b.dataset.v || '';
    if (h === 'plf' || h === 'plm' || h === 'pln'){ if (h === 'plf') plF = v; else if (h === 'plm') plM = +v; else plNk = plNk === v ? '' : v;
      $$(`[data-g=${h}] .pr-chip`).forEach(x => x.setAttribute('aria-pressed', String(h === 'pln' ? x.dataset.v === plNk : x === b))); return true; }
    if (h === 'plgo'){ fresh(); plTidy(); const f = plF || 'own', E0 = plLast(), o = {f, fl:plLabel(f).slice(0, 80), m:PL_MIN.includes(plM) ? plM : 20, p:now(), sk:0};
      if (E0 && !E0.c && !plAtt(E0).length && !plPts(E0).length){ Object.assign(E0, o); delete E0.i; }   // nothing done yet: this is the plan's session
      else { let d = now(); if (E0 && !E0.c){ d = Math.max(d, plLastAct(E0) + 1); E0.c = d - 1; } H.pl.push(Object.assign({d}, o, {p:d})); }   // work before the plan doesn't count toward it
      H.pq.m = o.m; plForce = false; plF = null;
      const wu = $('#hb-wu'); if (wu && !wu.checked) H.wuDay = today();
      save(); if (wu && wu.checked && openT().length) practice('wu'); else plGo(f); return true; }
    if (h === 'plgo2'){ const E = plLast(); if (E) plGo(E.f); return true; }
    if (h === 'plskip' || h === 'ploff'){ fresh(); plTidy(); const E = plLast(); if (!E || E.c) H.pl.push({d:now(), f:'', sk:1}); if (h === 'ploff') H.pq.off = 1; plForce = false; save(); render(); const t = $('.hb-tile'); if (view === 'hub' && t) t.focus(); else if (h === 'ploff'){ const x = $('[data-h=plon]'); if (x) x.focus(); } return true; }
    if (h === 'plon'){ fresh(); delete H.pq.off; save(); render(); const x = $('[data-h=ploff]'); if (x) x.focus(); return true; }
    if (h === 'plan'){ fresh(); plTidy(); save(); plForce = true; view = 'hub'; render(); window.scrollTo(0, 0); plFocusTop(); return true; }
    if (h === 'pldone'){ fresh(); const E = plLast(); if (E && !E.c && plWork(E)){ plRf = true; render(); plFocusTop(); } else { if (E && !E.c) E.c = Math.max(now(), E.d); save(); note = 'Okay. Come back when you’re ready.'; render(); note = ''; } return true; }
    if (h === 'plnot'){ fresh(); const E = plLast(); if (E) E.rq = 1; save(); render(); return true; }
    if (h === 'plo'){ fresh(); const st = plState(); if (!st || st.k !== 'rf' || !PL_O[v]) return true; const E = st.E;
      if (!st.old) E.c = now(); E.w = plWork(E) ? 1 : 0; E.rf = {d:now(), o:v}; delete E.ask; plRf = false; plT2 = st.old ? 0 : E.d; plNk = ''; save(); if (st.old) note = 'Saved. Now plan today.'; render(); note = ''; plFocusTop(); return true; }
    if (h === 'plskiprf'){ fresh(); const st = plState(); if (st && st.k === 'rf'){ const E = st.E; if (!st.old) E.c = now(); E.rs = 1; delete E.ask; } plRf = false; save(); render(); const t = $('.hb-tile'); if (t) t.focus(); return true; }
    if (h === 'plsave' || h === 'plskip2'){ const txt = String(($('#hb-rft') || {}).value || '').replace(/\s+/g, ' ').trim().slice(0, 80); fresh(); const E = H.pl.find(x => x.d === plT2);
      if (E && E.rf && h === 'plsave'){ const N = plNext().find(x => x.k === plNk); if (N){ E.rf.n = N.k; E.rf.nl = N.l.slice(0, 80); } if (txt) E.rf.t = txt; }
      plT2 = 0; plNk = ''; save(); note = h === 'plsave' && E && E.rf && (E.rf.n || E.rf.t) ? 'Saved. You’ll see it next time.' : ''; render(); note = ''; const t = $('.hb-tile'); if (t) t.focus(); return true; }
    if (h === 'msok'){ msFresh = []; render(); const t = $('.hb-tile'); if (t) t.focus(); return true; }
    if (h === 'myhabits'){ msFresh = []; view = 'myhabits'; render(); window.scrollTo(0, 0); const t = $('.hb-h2'); if (t){ t.tabIndex = -1; t.focus({preventScroll:true}); } return true; }
    return false;
  }
  // ---- Focus timer: focus rounds with short breaks (the Pomodoro method), a goal for each round, and a quick look back after it ----
  // The running timer lives in its own key (FCK), so its ticking never rewrites the signed record, and it keeps going while the student
  // practices, opens another tab or reloads. Each finished round goes in H.fc: {d start, m minutes, o reached the goal (y, s, n), x what got
  // in the way}. The panel sits outside root (fixed, bottom right), so it stays on screen through every hub view. Nothing is sent anywhere.
  // T (the timer): {ph focus|rf (round done)|break|next (break over)|sum (done for now), m round minutes, g goal, s phase start, e phase end,
  //   pz ms left while paused, n rounds done this sitting, snd ring at the end}
  const FCK = 'physgen-hubfc-' + SID, FC_MIN = [10, 15, 25], FC_LONG = 4;
  const FC_O = {y:'Yes', s:'Partly', n:'Not yet'};
  const FC_X = {none:'Nothing', phone:'My phone', tabs:'Other tabs or videos', people:'People around me', stuck:'I got stuck', tired:'I was tired'};
  const FC_FIX = {phone:'Before you start, put your phone in another room or out of reach.', tabs:'Before you start, close every tab you don’t need.', people:'Try a quieter spot, or tell people you’re busy until the timer rings.', stuck:'When you get stuck, open one help step, then try again on your own.', tired:'Try a shorter round, or study earlier in the day.'};
  const fcMin = m => FC_MIN.includes(+m) ? +m : 25;
  const fcBrk = (m, n) => n > 0 && n % FC_LONG === 0 ? (m >= 25 ? 15 : m >= 15 ? 10 : 5) : (m >= 25 ? 5 : m >= 15 ? 3 : 2);   // every 4th break is longer
  let fcEl = null, fcOpen = false, fcTick = null, fcAC = null, fcNodes = [], fcPick = {m:null, o:'', x:''}, fcTitle = '';
  function fcGet(){
    let T = null; try { T = JSON.parse(localStorage.getItem(FCK) || 'null'); } catch {}
    if (!T || typeof T !== 'object' || !/^(focus|rf|break|next|sum)$/.test(T.ph) || !(+T.e > 0)) return null;
    T.m = fcMin(T.m); T.n = Math.max(0, Math.min(99, Math.round(+T.n || 0))); T.g = String(T.g || '').slice(0, 80); T.pz = Math.max(0, +T.pz || 0);
    // left for hours (the Chromebook slept, or they went home): start fresh next time
    if (!T.pz && now() - T.e > 3 * 3600e3){ fcClear(); return null; }
    return T;
  }
  const fcPut = T => { try { localStorage.setItem(FCK, JSON.stringify(T)); } catch {} };
  function fcClear(){ try { localStorage.removeItem(FCK); } catch {} }
  const fcRun = T => !!T && (T.ph === 'focus' || T.ph === 'break');
  const fcLeft = T => T.pz ? T.pz : Math.max(0, T.e - now());
  // the ring: a few soft notes, scheduled on the audio clock so it rings on time even when this tab is in the background
  function fcAudio(){ try { if (!fcAC){ const A = window.AudioContext || window.webkitAudioContext; if (A) fcAC = new A(); } if (fcAC && fcAC.state === 'suspended') fcAC.resume(); } catch { fcAC = null; } return fcAC; }
  function fcHush(){ fcNodes.forEach(o => { try { o.stop(); } catch {} }); fcNodes = []; }
  function fcRing(T, inMs){
    fcHush(); if (!T || !T.snd) return; const ac = fcAudio(); if (!ac) return;
    const t0 = ac.currentTime + Math.max(0, inMs) / 1000, notes = T.ph === 'focus' ? [784, 988, 1175] : [1175, 988];
    try { notes.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = t0 + i * .32; o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + .9);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 1); fcNodes.push(o); }); } catch {}
  }
  function fcRecord(T, mins){ fresh(); H.fc.push({d:T.s, m:Math.max(1, Math.min(60, Math.round(mins))), o:'', x:''}); save(); }
  function fcAnswer(T){ fresh(); const r = H.fc.filter(x => x && x.d === T.s).pop(); if (r){ if (FC_O[fcPick.o]) r.o = fcPick.o; if (FC_X[fcPick.x]) r.x = fcPick.x; } save(); }
  // a phase ran out (or the round was ended early): ask how the round went, or say the break is over
  function fcEnd(T, early){
    if (T.ph === 'focus'){ const mins = early ? (T.m * 60e3 - fcLeft(T)) / 60e3 : T.m;
      if (early && mins < 1){ fcClear(); fcOpen = true; fcDraw(); return; }   // under a minute: nothing to look back on
      fcRecord(T, mins); Object.assign(T, {ph:'rf', n:T.n + 1, e:now(), pz:0}); fcPick.o = ''; fcPick.x = ''; }
    else Object.assign(T, {ph:'next', e:now(), pz:0});
    if (early) fcHush(); else if (!fcNodes.length) fcRing(Object.assign({}, T, {ph:T.ph === 'rf' ? 'focus' : 'break'}), 0);
    fcPut(T); fcOpen = true; fcDraw(); fcFocus();
  }
  function fcStart(T0, g, m){
    const T = {ph:'focus', m:fcMin(m), g:String(g || '').replace(/\s+/g, ' ').trim().slice(0, 80), s:now(), pz:0, n:T0 ? T0.n : 0, snd:T0 ? T0.snd : 1};
    T.s0 = T0 && T0.s0 || T.s;   // when this sitting started (for "Done for now")
    const snd = fcEl && fcEl.querySelector('#hb-fcs'); if (snd) T.snd = snd.checked ? 1 : 0;
    T.e = T.s + T.m * 60e3; fcPut(T); fresh(); H.pq.fm = T.m; save(); fcAudio(); fcRing(T, T.e - now()); fcOpen = false; fcDraw(); fcFocus();
  }
  function fcBreak(T){ fcAnswer(T); const b = fcBrk(T.m, T.n); Object.assign(T, {ph:'break', b, s:now(), e:now() + b * 60e3, pz:0}); fcPut(T); fcAudio(); fcRing(T, b * 60e3); fcOpen = false; fcDraw(); fcFocus(); }
  // the goal to suggest: the session's plan, else what they set last
  function fcGoal(){ const E = plLast(); if (E && !E.c && E.f && E.f !== 'own') return E.fl || plLabel(E.f); return ''; }
  const fcChips = (g, O, cur) => `<div class="pr-chips" role="group" data-g="${g}">${Object.keys(O).map(k => `<button type="button" class="pr-chip" data-fc="${g}" data-v="${k}" aria-pressed="${cur === k}">${esc(O[k])}</button>`).join('')}</div>`;
  const fcClockH = T => `<p class="hb-fcbig" role="timer" aria-live="off"><b data-fc-clock>${clock(fcLeft(T) / 1000)}</b> <span class="pr-sm">${T.pz ? 'paused' : 'left'}</span></p>`;
  function fcPanel(T){
    const x = `<button type="button" class="hb-fcx" data-fc="${fcRun(T) ? 'hide' : 'close'}" aria-label="${fcRun(T) ? 'Make the timer small' : 'Close'}">${fcRun(T) ? '–' : '✕'}</button>`;
    if (!T){ const m = fcPick.m || fcMin(H.pq.fm), g = fcGoal();
      return `<div class="hb-fchd"><h2 class="hb-h2" id="hb-fch" tabindex="-1">Focus timer</h2>${x}</div>
        <p class="m0">Work on one thing until the timer rings, then take a short break. A few focused rounds get more done than a long, distracted hour.</p>
        <label for="hb-fcg"><b>Goal for this round</b></label><input class="pr-in" id="hb-fcg" maxlength="80" autocomplete="off" placeholder="Like: finish 3 energy problems" value="${esc(g)}">
        <fieldset class="hb-fs"><legend><b>Focus for</b></legend><div class="pr-chips" data-g="fcm">${FC_MIN.map(n => `<button type="button" class="pr-chip" data-fc="fcm" data-v="${n}" aria-pressed="${m === n}">${n} min</button>`).join('')}</div></fieldset>
        <p class="pr-sm m0" data-fc-brk>Then a ${fcBrk(m, 1)}-minute break. Every ${FC_LONG}th break is longer.</p>
        <label class="hb-tog"><input type="checkbox" id="hb-fcs" checked> <span>Ring when time’s up</span></label>
        <p class="pr-sm m0 hb-fctip"><b>Before you start:</b> put your phone away and close tabs you don’t need.</p>
        <div class="pr-acts"><button type="button" class="pr-btn pr-go" data-fc="start">Start focusing</button></div>`; }
    const goal = T.g ? `<p class="m0 hb-fcgoal">Goal: <b>${esc(T.g)}</b></p>` : '';
    if (T.ph === 'focus') return `<div class="hb-fchd"><h2 class="hb-h2" id="hb-fch" tabindex="-1">Round ${T.n + 1}: focus</h2>${x}</div>${fcClockH(T)}${goal}
        <div class="pr-acts"><button type="button" class="pr-btn pr-go" data-fc="pause">${T.pz ? 'Keep going' : 'Pause'}</button><button type="button" class="pr-btn" data-fc="endnow">End this round</button><button type="button" class="pr-btn" data-fc="stop">Stop the timer</button></div>`;
    if (T.ph === 'break') return `<div class="hb-fchd"><h2 class="hb-h2" id="hb-fch" tabindex="-1">Break time</h2>${x}</div>${fcClockH(T)}
        <p class="m0">Stand up, stretch and get some water. Look at something far away. Staying off your phone lets your brain really rest.</p>
        <div class="pr-acts"><button type="button" class="pr-btn" data-fc="pause">${T.pz ? 'Keep going' : 'Pause'}</button><button type="button" class="pr-btn" data-fc="skipbrk">End the break</button><button type="button" class="pr-btn" data-fc="stop">Stop the timer</button></div>`;
    if (T.ph === 'rf') return `<div class="hb-fchd"><h2 class="hb-h2" id="hb-fch" tabindex="-1">Round ${T.n} done. Nice work!</h2></div>
        <fieldset class="hb-fs"><legend><b>${T.g ? `Did you reach your goal: “${esc(T.g)}”?` : 'Did you get done what you wanted?'}</b></legend>${fcChips('fco', FC_O, fcPick.o)}</fieldset>
        <fieldset class="hb-fs"><legend><b>What got in the way?</b> <span class="pr-sm">(optional)</span></legend>${fcChips('fcx', FC_X, fcPick.x)}</fieldset>
        <div class="pr-acts"><button type="button" class="pr-btn pr-go" data-fc="brk">Start my ${fcBrk(T.m, T.n)}-minute break</button><button type="button" class="pr-btn" data-fc="done">Done for now</button></div>`;
    if (T.ph === 'next') return `<div class="hb-fchd"><h2 class="hb-h2" id="hb-fch" tabindex="-1">Break’s over</h2></div>
        <p class="m0">Ready for round ${T.n + 1}? Keep your goal or set a new one.</p>
        <label for="hb-fcg"><b>Goal for this round</b></label><input class="pr-in" id="hb-fcg" maxlength="80" autocomplete="off" placeholder="Like: fix 2 missed problems" value="${esc(T.g)}">
        <div class="pr-acts"><button type="button" class="pr-btn pr-go" data-fc="again">Start round ${T.n + 1}</button><button type="button" class="pr-btn" data-fc="done">Done for now</button></div>`;
    // done for now: what this sitting added up to, and one thing to try next time
    const R = H.fc.filter(r => r && r.d >= (T.s0 || 0)), mins = R.reduce((a, r) => a + (+r.m || 0), 0), hit = R.filter(r => r.o === 'y').length, said = R.filter(r => FC_O[r.o]).length;
    const X = {}; R.forEach(r => { if (FC_FIX[r.x]) X[r.x] = (X[r.x] || 0) + 1; }); const top = Object.keys(X).sort((a, b) => X[b] - X[a])[0];
    const st = plState(), look = st && (st.k === 'look' || st.k === 'on') && plWork(st.E);
    return `<div class="hb-fchd"><h2 class="hb-h2" id="hb-fch" tabindex="-1">Done for now</h2></div>
      <p class="m0">You focused for <b>${plural(R.length, 'round')}</b> (${plural(mins, 'minute')})${said ? ` and reached your goal in <b>${hit} of ${said}</b>` : ''}.</p>
      ${top ? `<p class="m0 hb-fctip"><b>Next time:</b> ${esc(FC_FIX[top])}</p>` : R.length ? '<p class="pr-sm m0">Coming back for another round on a different day helps it stick.</p>' : ''}
      <div class="pr-acts">${look ? '<button type="button" class="pr-btn pr-go" data-fc="look">Look back on this session</button>' : ''}<button type="button" class="pr-btn${look ? '' : ' pr-go'}" data-fc="ok">OK</button></div>`;
  }
  function fcDraw(){
    if (!root.isConnected){ fcGone(); return; }
    const T = fcGet(), shut = !PV && closedNow();
    if (!fcEl || !fcEl.isConnected){ fcEl = document.createElement('div'); fcEl.className = 'hb-fc'; fcEl.setAttribute('role', 'region'); fcEl.setAttribute('aria-label', 'Focus timer');
      fcEl.addEventListener('click', e => { const b = e.target.closest('[data-fc]'); if (b) fcAct(b.dataset.fc, b); });
      fcEl.addEventListener('keydown', e => { if (e.key === 'Escape' && fcOpen){ e.stopPropagation(); fcAct(fcRun(fcGet()) ? 'hide' : 'close', null); } }); document.body.appendChild(fcEl); }
    if (T && !fcRun(T)) fcOpen = true;   // a round or break that ended always shows its question
    const show = !shut && (T || fcOpen);
    fcEl.hidden = !show; document.body.classList.toggle('hb-fcpad', !!show);
    if (!show){ fcEl.innerHTML = ''; fcTitleSet(null); return fcTickSet(T); }
    fcEl.className = 'hb-fc' + (fcOpen ? ' open' : '') + (T && T.ph === 'break' ? ' ph-break' : '');
    fcEl.innerHTML = fcOpen ? `<div class="pr-card hb-fcp">${fcPanel(T)}</div>`
      : `<div class="hb-fcpill"><button type="button" class="hb-fcopen" data-fc="open" aria-expanded="false"><span class="hb-fcdot" aria-hidden="true"></span><span>${T.ph === 'focus' ? 'Focus' : 'Break'}</span> <b data-fc-clock>${clock(fcLeft(T) / 1000)}</b>${T.pz ? ' <span class="pr-sm">paused</span>' : ''}</button><button type="button" class="hb-fcb" data-fc="pause" aria-label="${T.pz ? 'Keep going' : 'Pause'}">${T.pz ? '▶' : '❚❚'}</button></div>`;
    fcTitleSet(T); fcTickSet(T);
  }
  // the tab's title shows the time left, so it can be seen from another tab
  function fcTitleSet(T){ const base = fcTitle || document.title.replace(/^\d+:\d\d (Focus|Break) · /, ''); if (!fcTitle) fcTitle = base;
    document.title = fcRun(T) ? `${clock(fcLeft(T) / 1000)} ${T.ph === 'focus' ? 'Focus' : 'Break'} · ${base}` : base; }
  function fcTickSet(T){
    if (fcTick){ clearInterval(fcTick); fcTick = null; } if (!fcRun(T) || T.pz) return;
    fcTick = setInterval(() => { if (!root.isConnected) return fcGone(); const T2 = fcGet(); if (!fcRun(T2) || T2.pz){ fcDraw(); return; }
      if (now() >= T2.e) return fcEnd(T2, false);
      if (fcEl) fcEl.querySelectorAll('[data-fc-clock]').forEach(c => { c.textContent = clock(fcLeft(T2) / 1000); }); fcTitleSet(T2); }, 1000);
  }
  function fcGone(){ if (fcTick) clearInterval(fcTick); fcTick = null; fcHush(); if (fcEl) fcEl.remove(); fcEl = null; document.body.classList.remove('hb-fcpad'); if (fcTitle) document.title = fcTitle; }
  function fcFocus(){ if (!fcEl) return; const t = fcOpen ? (fcEl.querySelector('#hb-fch')) : fcEl.querySelector('.hb-fcopen'); if (t) t.focus({preventScroll:true}); }
  // open the panel (the hub's Focus timer tile and tip, and the plan card)
  function fcShow(){ fcOpen = true; fcPick.m = null; fcDraw(); fcFocus(); }
  function fcAct(a, b){
    const v = b && b.dataset.v || '', T = fcGet();
    if (a === 'fcm' || a === 'fco' || a === 'fcx'){ const k = a === 'fcm' ? 'm' : a === 'fco' ? 'o' : 'x'; fcPick[k] = a === 'fcm' ? +v : fcPick[k] === v ? '' : v;
      fcEl.querySelectorAll(`[data-fc="${a}"]`).forEach(x => x.setAttribute('aria-pressed', String(a === 'fcm' ? x === b : x.dataset.v === fcPick[k])));
      if (a === 'fcm'){ const p = fcEl.querySelector('[data-fc-brk]'); if (p) p.textContent = `Then a ${fcBrk(+v, 1)}-minute break. Every ${FC_LONG}th break is longer.`; } return; }
    if (a === 'open'){ fcOpen = true; fcDraw(); fcFocus(); return; }
    if (a === 'hide'){ fcOpen = false; fcDraw(); fcFocus(); return; }
    if (a === 'close'){ fcOpen = false; if (T && T.ph === 'sum') fcClear(); fcDraw(); const t = document.querySelector('.hb-tile[data-h=fc]'); if (t) t.focus(); return; }
    if (a === 'start'){ const g = (fcEl.querySelector('#hb-fcg') || {}).value || ''; fcStart(null, g, fcPick.m || fcMin(H.pq.fm)); return; }
    if (!T){ fcDraw(); return; }
    if (a === 'pause'){ if (!fcRun(T)) return; if (T.pz){ T.e = now() + T.pz; T.pz = 0; fcAudio(); fcRing(T, T.e - now()); } else { T.pz = Math.max(1000, T.e - now()); fcHush(); } fcPut(T); const was = fcOpen; fcDraw(); if (was){ const p = fcEl.querySelector('[data-fc=pause]'); if (p) p.focus(); } else { const p = fcEl.querySelector('.hb-fcb'); if (p) p.focus(); } return; }
    if (a === 'endnow' && T.ph === 'focus') return fcEnd(T, true);
    if (a === 'skipbrk' && T.ph === 'break') return fcEnd(T, true);
    if (a === 'stop'){ fcHush(); if (T.ph === 'focus' && T.m * 60e3 - fcLeft(T) >= 60e3){ fcEnd(T, true); return; } if (T.n > 0){ Object.assign(T, {ph:'sum', e:now(), pz:0}); fcPut(T); } else fcClear(); fcOpen = !!fcGet(); fcDraw(); fcFocus(); return; }
    if (a === 'brk' && T.ph === 'rf') return fcBreak(T);
    if (a === 'again' && T.ph === 'next'){ const g = (fcEl.querySelector('#hb-fcg') || {}).value || ''; fcStart(T, g, T.m); return; }
    if (a === 'done'){ if (T.ph === 'rf') fcAnswer(T); Object.assign(T, {ph:'sum', e:now(), pz:0}); fcPut(T); fcHush(); fcDraw(); fcFocus(); return; }
    if (a === 'ok' || a === 'look'){ fcClear(); fcOpen = false; fcDraw();
      if (a === 'look'){ sub = null; view = 'hub'; plRf = true; render(); window.scrollTo(0, 0); plFocusTop(); } else { const t = document.querySelector('.hb-tile[data-h=fc]'); if (t) t.focus(); } }
  }
  // the hub's tile: what the timer is doing now
  const fcTileSub = () => { const T = fcGet(); return fcRun(T) ? `${T.ph === 'focus' ? 'Focusing' : 'On a break'} · ${clock(fcLeft(T) / 1000)} left` : ''; };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && fcEl && root.isConnected){ const T = fcGet(); if (fcRun(T) && !T.pz && now() >= T.e) fcEnd(T, false); } });
  window.addEventListener('storage', e => { if (e.key === FCK && root.isConnected) fcDraw(); });   // another tab started or stopped it
  function ptOpen(ui){ const u = unitAt(ui); if (!u || !ptCan(u)){ view = 'hub'; render(); return; } ptU = ui; ptPred = null; ptCur = u.name; view = ptGet() ? 'ptrun' : 'pt'; render(); window.scrollTo(0, 0); const t = $('.hb-h2'); if (t){ t.tabIndex = -1; t.focus({preventScroll:true}); } }
  function render(){
    DC = null;
    if (view === 'run' && sub && sub.isConnected) return;
    if (!PV && closedNow()){ root.innerHTML = closedHTML(); return; }
    if (needFirst()){ root.innerHTML = firstHTML(); const c = $('.pr-chip[aria-pressed=true]') || $('.pr-chip') || $('#hb-nm'); if (c) c.focus(); return; }
    if (view === 'ptrun' && !ptGet()) view = 'hub';
    if (view !== 'hub') msFresh = [];
    else { let ch = plTidy(); const sn = Array.isArray(H.pq.sn) ? H.pq.sn : [], nw = MS.map(x => x[0]).filter(k => +H.ms[k] > 0 && !sn.includes(k)); if (nw.length){ msFresh = msFresh.concat(nw.filter(k => !msFresh.includes(k))); H.pq.sn = sn.concat(nw); ch = true; } if (ch) save(); }
    if (myAs().filter(asCheck).length) save();
    root.innerHTML = view === 'ascert' ? asCertHTML() : view === 'progress' ? progressHTML() : view === 'myhabits' ? myHabitsHTML() : view === 'howto' ? howtoHTML() : view === 'missed' ? missedHTML() : view === 'pt' && unitAt(ptU) ? ptIntroHTML() : view === 'ptrun' ? ptRunHTML() : view === 'ptres' ? ptResHTML() : view === 'sg' && unitAt(sgU) ? sgHTML() : hubHTML();
    if (view === 'ptrun'){ const P = ptGet(); ptFill(P.a || {}); ptTimerOn(); }
    if (view === 'habits'){ const hb = $('.hb-habits'); if (hb){ hb.scrollIntoView({block:'start'}); hb.tabIndex = -1; hb.focus({preventScroll:true}); } view = 'hub'; }
    if (view === 'topics'){ const th = $('#hb-th'); if (th){ th.scrollIntoView({block:'start'}); const b = $('.hb-topic'); if (b) b.focus({preventScroll:true}); } view = 'hub'; }
  }
  // ---- Progress file: this hub's record and its practice sets, for another device ----
  function saveFile(){
    const sets = {}; try { for (let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if (k && (k.startsWith(SETK) || k.startsWith(MAXK))) sets[k.slice(k.indexOf(SID + ':') + SID.length + 1) + (k.startsWith(MAXK) ? '|max' : '')] = localStorage.getItem(k); } } catch {}
    save(); const o = {app:'physgen-hub', v:1, id:SID, saved:new Date().toISOString(), hub:H, sets};
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], {type:'application/json'})); a.download = `physics-progress-${today()}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function loadFile(text){
    let o; try { o = JSON.parse(text); } catch { o = null; }
    if (!o || o.app !== 'physgen-hub' || typeof o.hub !== 'object' || !o.hub){ alert('That isn’t an EZA Physics progress file.'); return; }
    if (o.id !== SID){ alert('That progress file is from a different class link.'); return; }
    if (o.kind === 'handin'){ alert('That file can’t load your progress. To move your progress, use a file from Save my progress.'); return; }
    if (!o.hub.sig || o.hub.sig !== sigH(o.hub)){ alert('That progress file was changed, so it can’t be loaded.'); return; }
    if (!confirm('Load this progress file? It is added to the progress already on this device for this class.')) return;
    // Combine, never replace: attempts and warm-ups are joined, and each practice set keeps the copy with more done
    const J = s2 => { try { return JSON.parse(s2) || {}; } catch { return {}; } }, score = x => { const ps = x.ps || {}, v = Object.values(ps); return v.filter(y => /^[fr]$/.test(y)).length * 1000 + v.length; };
    try { Object.keys(o.sets || {}).forEach(k => { const v = o.sets[k]; if (typeof v !== 'string' || !/^[\w:-]{1,40}(\|max)?$/.test(k)) return; const mx = k.endsWith('|max'), key = (mx ? MAXK : SETK) + k.replace(/\|max$/, ''), here = localStorage.getItem(key);
      if (here == null){ localStorage.setItem(key, v); return; }
      if (mx){ const a = J(here), b = J(v), c = {}; new Set(Object.keys(a).concat(Object.keys(b))).forEach(f => { c[f] = Math.max(+a[f] || 0, +b[f] || 0); }); localStorage.setItem(key, JSON.stringify(c)); return; }
      if (score(J(v)) > score(J(here))) localStorage.setItem(key, v); }); } catch {}
    fresh(); const F = norm(o.hub), seen = new Set(H.att.map(a => a.q + '|' + a.d + '|' + a.r));
    F.att.forEach(a => { if (a && typeof a === 'object' && !seen.has(a.q + '|' + a.d + '|' + a.r)) H.att.push(a); }); H.att.sort((a, b) => (a.d || 0) - (b.d || 0));
    const xd = new Set(H.ex.map(x => x.d + '|' + x.k)); F.ex.forEach(x => { if (x && typeof x === 'object' && !xd.has(x.d + '|' + x.k)) H.ex.push(x); }); H.ex.sort((a, b) => (a.d || 0) - (b.d || 0));
    const wd = new Set(H.wu.map(w => w.d)); F.wu.forEach(w => { if (w && !wd.has(w.d)) H.wu.push(w); }); H.wu.sort((a, b) => (a.d || 0) - (b.d || 0));
    H.perLog = H.perLog.concat(F.perLog).sort((a, b) => (a.d || 0) - (b.d || 0));
    const newer = (here, there, key) => { there.forEach(x => { if (!x || typeof x !== 'object' || !x[key]) return; const i = here.findIndex(y => y[key] === x[key]); if (i < 0) here.push(x); else if ((x.u || 0) > (here[i].u || 0)) here[i] = x; }); };
    newer(H.rv, F.rv, 'q'); newer(H.tr, F.tr, 't');
    Object.keys(F.fin).forEach(c => { if (!H.fin[c] && +F.fin[c] > 0) H.fin[c] = +F.fin[c]; });
    const pd = new Set(H.pt.map(x => x && x.d)); F.pt.forEach(x => { if (x && typeof x === 'object' && Array.isArray(x.q) && !pd.has(x.d)) H.pt.push(x); }); H.pt.sort((a, b) => (a.d || 0) - (b.d || 0));
    Object.keys(F.sg).forEach(u => { const b = F.sg[u]; if (!b || typeof b !== 'object') return; const a = H.sg[u] = Object.assign({}, H.sg[u] || {}); Object.keys(b).forEach(q => { if (!a[q] && (b[q] === 'y' || b[q] === 'n')) a[q] = b[q]; }); });
    Object.keys(F.sn).forEach(q => { const b = F.sn[q]; if (!Array.isArray(b)) return; const a = Array.isArray(H.sn[q]) ? H.sn[q] : []; delete H.sn[q]; H.sn[q] = a.concat(b.filter(h => typeof h === 'string' && !a.includes(h)).map(h => h.slice(0, 12))).slice(-4); });
    Object.keys(F.ac).forEach(k => { const b = F.ac[k]; if (b && typeof b === 'object' && +b.d > 0 && (!H.ac[k] || +b.d < +H.ac[k].d)) H.ac[k] = b; });
    const md = new Set(H.mk.map(x => x.d + '|' + x.q)); F.mk.forEach(x => { if (x && typeof x === 'object' && !md.has(x.d + '|' + x.q)) H.mk.push(x); }); H.mk.sort((a, b) => (a.d || 0) - (b.d || 0));
    // plans: one per session start; the copy that was looked back on wins. Milestones: the earliest. Plan settings stay this device's.
    F.pl.forEach(x => { if (!x || typeof x !== 'object' || !(+x.d > 0)) return; if (x.m != null) x.m = plMin(x.m); const i = H.pl.findIndex(y => y.d === x.d); if (i < 0) H.pl.push(x); else if (x.rf && !H.pl[i].rf || x.c && !H.pl[i].c) H.pl[i] = x; }); H.pl.sort((a, b) => a.d - b.d);
    const fcd = new Set(H.fc.map(x => x && x.d)); F.fc.forEach(x => { if (x && typeof x === 'object' && +x.d > 0 && !fcd.has(x.d)) H.fc.push(x); }); H.fc.sort((a, b) => a.d - b.d);
    Object.keys(F.ms).forEach(k => { const t = +F.ms[k]; if (MS.some(x => x[0] === k) && t > 0 && (!(+H.ms[k] > 0) || t < H.ms[k])) H.ms[k] = t; });
    if (Array.isArray(F.pq.sn)) H.pq.sn = [...new Set((Array.isArray(H.pq.sn) ? H.pq.sn : []).concat(F.pq.sn.filter(k => MS.some(x => x[0] === k))))];
    if (!H.per && F.per) H.per = F.per; if (!H.name && F.name) H.name = F.name; if (F.wuDay && (!H.wuDay || F.wuDay > H.wuDay)) H.wuDay = F.wuDay; if (!H.last && F.last) H.last = F.last;
    save(); note = 'Progress loaded and added to this device’s progress.'; view = 'hub'; render(); note = '';
  }
  root.addEventListener('submit', e => { e.preventDefault();
    if (e.target.dataset.f === 'pt'){ ptUseTimer = !!($('#hb-ptt') || {}).checked; if (ptPred == null){ const e2 = $('#hb-pterr'); if (e2) e2.textContent = 'First guess how many you’ll get right.'; const c = $('[data-ptp]'); if (c) c.focus(); return; } ptStart(); return; }
    if (e.target.dataset.f === 'asname'){ const v = nameFix(($('#hb-cn') || {}).value), e2 = $('#hb-cnerr'); if (!v){ if (e2) e2.textContent = 'Type your first name and last initial, like Maya R.'; $('#hb-cn').focus(); return; }
      fresh(); const a = AS.find(x => x.id === asSel), R = H.ac[asSel]; if (R && !R.n){ R.n = v; if (a) R.c = asCode(a, R); } if (!H.name) H.name = v; asFix = false; save(); render(); const c = $('[data-h=asprint]'); if (c) c.focus(); return; }
    if (e.target.dataset.f !== 'first') return;
    const err = $('#hb-err');
    const pk = H.per, nm = $('#hb-nm') ? $('#hb-nm').value : ''; fresh(); H.per = pk;
    if (PERS.length && !PERS.includes(H.per)){ err.textContent = 'Pick your period.'; const c = $('.pr-chip'); if (c) c.focus(); return; }
    if (REP){ const v = nameFix(nm); if (!v){ err.textContent = 'Type your first name and last initial, like Maya R.'; $('#hb-nm').focus(); return; } H.name = v; }
    logPer(H.per); save(); perAsk = false; view = 'hub'; render(); window.scrollTo(0, 0); });
  const ptKeep = e => { if (view !== 'ptrun' || !e.target.closest || !e.target.closest('.hb-ptf')) return; const P = ptGet(); if (P){ P.a = ptRead(); ptPut(P); } };
  root.addEventListener('input', ptKeep); root.addEventListener('change', ptKeep);
  root.addEventListener('change', e => { const f = e.target.closest && e.target.closest('.hb-file'); if (!f || !f.files || !f.files[0]) return; const rd = new FileReader(); rd.onload = () => loadFile(String(rd.result || '')); rd.readAsText(f.files[0]); f.value = ''; });
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    if (b.dataset.ptp != null && !b.dataset.h){ ptPred = +b.dataset.ptp; $$('[data-ptp]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); const e2 = $('#hb-pterr'); if (e2) e2.textContent = ''; return; }
    if (b.dataset.per != null && view !== 'run'){ H.per = b.dataset.per; $$('[data-per]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); return; }
    const h = b.dataset.h; if (!h) return;
    if (/^(pl|ms|myhabits$)/.test(h) && plClick(h, b)) return;
    if (h === 'hub'){ view = 'hub'; render(); window.scrollTo(0, 0); }
    else if (h === 'topic') practice('topic', b.dataset.t);
    else if (h === 'mix'){ if (openT().length) practice('mix'); else { view = 'hub'; render(); } }
    else if (h === 'grp'){ if (openT().length) practice('grp'); else { view = 'hub'; render(); } }
    else if (h === 'warm'){ if (openT().length) practice('wu'); else { view = 'hub'; render(); } }
    else if (h === 'skipwarm'){ fresh(); H.wuDay = today(); save(); render(); const t = $('.hb-tile'); if (t) t.focus(); }
    else if (h === 'review'){ if (rvCount()) practice('rv'); else { view = 'hub'; render(); window.scrollTo(0, 0); const t = $('.hb-quiet'); if (t){ t.tabIndex = -1; t.focus(); } } }
    else if (h === 'one') practice('one', b.dataset.q);
    else if (h === 'pt') ptOpen(+b.dataset.u);
    else if (h === 'ptresume'){ view = 'ptrun'; render(); window.scrollTo(0, 0); }
    else if (h === 'ptleave'){ const P = ptGet(); if (P){ P.a = Object.assign({}, P.a, ptRead()); P.lv = (+P.lv || 0) + 1; ptPut(P); } view = 'hub'; render(); window.scrollTo(0, 0); }
    else if (h === 'ptnotimer'){ const P = ptGet(); if (P){ P.a = Object.assign({}, P.a, ptRead()); if (P.tm && now() > P.d + P.tm * 60e3) P.late = 1; if (P.tm) P.off = P.tm; P.tm = 0; ptPut(P); } render(); }
    else if (h === 'ptsubmit') ptSubmit(false);
    else if (h === 'ptforce') ptSubmit(true);
    else if (h === 'ptmk') ptMk(b.dataset.i, b.dataset.v);
    else if (h === 'sg'){ const u = unitAt(+b.dataset.u); if (!u || !sgCan(u)){ view = 'hub'; render(); return; } sgU = +b.dataset.u; view = 'sg'; render(); window.scrollTo(0, 0); const t = $('.hb-h2'); if (t){ t.tabIndex = -1; t.focus({preventScroll:true}); } }
    else if (h === 'sgtry') practice('sgq', b.dataset.q);
    else if (h === 'sgmark') sgMark(b.dataset.q, b.dataset.v);
    else if (h === 'progress' || h === 'howto' || h === 'missed'){ view = h; render(); window.scrollTo(0, 0); const t = $('.hb-h2', root); if (t){ t.tabIndex = -1; t.focus({preventScroll:true}); } }
    else if (h === 'habits'){ msFresh = []; view = 'myhabits'; render(); window.scrollTo(0, 0); const t = $('#hb-hh'); if (t){ t.tabIndex = -1; t.focus({preventScroll:true}); } }
    else if (h === 'topics'){ view = h; render(); }
    else if (h === 'per'){ fresh(); logPer(H.per); save(); perAsk = true; render(); const c = $('.pr-chip[aria-pressed=true]') || $('.pr-chip'); if (c) c.focus(); }
    else if (h === 'perno'){ fresh(); perAsk = false; render(); }
    else if (h === 'savefile') saveFile();
    else if (h === 'loadfile'){ const f = $('.hb-file'); if (f) f.click(); }
    else if (h === 'as') practice('as', b.dataset.a);
    else if (h === 'asprint'){ const a = AS.find(x => x.id === asSel), R = a && H.ac[a.id]; if (R && R.n){ if (!R.c){ fresh(); const R2 = H.ac[a.id]; R2.c = asCode(a, R2); save(); } pgRptPrint(asRpt(a, H.ac[a.id])); } }
    else if (h === 'ascert'){ asSel = b.dataset.a; asFix = false; fresh(); const R = H.ac[asSel], a = AS.find(x => x.id === asSel); if (R && !R.c && R.n && a){ R.c = asCode(a, R); save(); } view = 'ascert'; render(); window.scrollTo(0, 0); const t = $('.hb-h2') || $('#hb-cn'); if (t){ t.tabIndex = t.tabIndex < 0 ? -1 : t.tabIndex; t.focus({preventScroll:true}); } }
    else if (h === 'ascopy'){ const t = $('#hb-ctxt'), say = x => { const c = $('#hb-cpd'); if (c) c.textContent = x; };
      const fb = () => { try { t.select(); say(document.execCommand('copy') ? 'Copied. Now paste it in Google Classroom.' : 'Select the text above and copy it.'); } catch { say('Select the text above and copy it.'); } };
      if (t && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(() => say('Copied. Now paste it in Google Classroom.'), fb); else if (t) fb(); }
    else if (h === 'fx') practice('fx', b.dataset.q);
    else if (h === 'ft') practice('ft', b.dataset.t);
    else if (h === 'fc') fcShow();
    else if (h === 'vlab' && typeof vlOpen === 'function') vlOpen({follow:!(m.opts && m.opts.vlFollow === false), sets:Array.isArray(m.vq) ? m.vq : []});
    else if (h === 'fohide'){ if (FO){ FO.x = 1; try { localStorage.setItem(WK, JSON.stringify(FO)); } catch {} } render(); const t = $('.hb-tile'); if (t) t.focus(); }
  });
  root._hub = () => ({H, save, fresh, msHas, plState, MS, plNext, plFocus, rvCount, rvBuild, dnum, ptPick, ptGet, mkInst, ptMark, sgOf, units, heatQ, ptCan, items, AS, FO, asProg, asCode});   // for tests
  // another tab of the hub saved: show its work here too (not while a problem or the first-visit form is open)
  const onStore = e => { if (!root.isConnected){ window.removeEventListener('storage', onStore); return; } if (e.key !== HKEY || view === 'run' || view === 'ptrun' || needFirst()) return; fresh(); render(); };
  window.addEventListener('storage', onStore);
  // the test window can start or end while the page is open
  const tw = setInterval(() => { if (!root.isConnected){ clearInterval(tw); return; } if (view !== 'run'){ const c = !PV && closedNow(), shown = !!$('.hb-closed'); if (c !== shown) render(); } else if (view === 'run' && !PV && closedNow()){ view = 'hub'; sub = null; render(); } }, 30000);
  render();
  srvSync(); window.addEventListener('online', () => { if (root.isConnected) srvSync(); });
  if (fcGet()) fcDraw();   // a timer started earlier (before a reload, or in another tab) keeps going
}
// Videos and concept notes (pgVideoRowHTML, pgDialog, pgConceptHTML). Part of PRACTICE_CSS; the teacher's app adds PG_MEDIA_BASE too.
const PG_MEDIA_CSS = `.pr-vids{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:2px 0}.pr-vids-l{font:600 13px Inter,system-ui,sans-serif;color:#4a5263;margin-right:2px}
.pr-vbtn{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:6px 14px 6px 10px;border:1.5px solid #c9d4ee;border-radius:99px;background:#f5f8ff;color:#173aa8;font:600 14px Inter,system-ui,sans-serif;cursor:pointer;text-decoration:none;max-width:100%}
.pr-vbtn:hover{background:#e8eefc;border-color:#1f4fd8}.pr-vbtn:focus-visible{outline:3px solid #b9cbff;outline-offset:2px}.pr-vico{flex:none}
.pr-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.pr-modal.pr-dmodal{position:fixed;inset:0;background:rgba(0,0,0,.45);display:grid;align-items:center;justify-items:center;padding:16px;z-index:60;overflow-y:auto;overscroll-behavior:contain}
.pr-dmodal .pr-card.pr-dcard{max-width:640px;width:100%;max-height:calc(100dvh - 32px);overflow-y:auto;gap:12px;zoom:1}.pr-dmodal .pr-card.pr-dwide{max-width:900px}
.pr-dhead{display:flex;align-items:flex-start;gap:10px}.pr-dhead>div{flex:1;min-width:0}.pr-dhead h2{font:650 20px Inter,system-ui,sans-serif;margin:0}.pr-dhead h2:focus{outline:none}
.pr-vframe{position:relative;width:100%;aspect-ratio:16/9;background:#0b0d12;border-radius:12px;overflow:hidden}.pr-vframe iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.pr-vnote a,.pr-cx a{color:#1f4fd8}
.pr-cx-wrap{display:grid;gap:12px}.pr-cx-tabs{display:flex;flex-wrap:wrap;gap:6px}.pr-cx{display:grid;gap:10px}.pr-cx .pr-cx-t{font:650 18px Inter,system-ui,sans-serif;margin:0;padding:0;letter-spacing:0;color:#14161b}
.pr-cx-s p{margin:2px 0 0;font:16px/1.5 Inter,system-ui,sans-serif;color:#1d222c}.pr-cx-eq{list-style:none;margin:4px 0 0;padding:10px 14px;display:grid;gap:8px;background:#f6f8fc;border:1px solid #e3e8f2;border-radius:10px;font-size:17px}
.pr-cx-w{border-left:4px solid #e8a33d;background:#fff9ef;padding:8px 12px;border-radius:0 10px 10px 0}.pr-cx-more summary{cursor:pointer;font:600 14px Inter,system-ui,sans-serif;color:#1f4fd8;padding:4px 0}.pr-cx-more .pr-cx-tabs{margin-top:6px}
@media (max-width:560px){.pr-modal.pr-dmodal{padding:0;align-items:stretch}.pr-dmodal .pr-card.pr-dcard{max-height:100dvh;border-radius:0;border:0}}
@media print{.pr-vids{display:none}}
`;
// The step-by-step walkthrough (swRender). Part of PRACTICE_CSS; the teacher's app adds it too (keys of solutions, the bank sample, games).
const ST_CSS = `.st-teach{display:grid;gap:10px}.st-lead{color:#5b6475}
.st-part{display:grid;gap:8px}.st-part .sol-ph{margin:0}
.st-steps{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.st-step{border-left:3px solid #c9d6f5;padding:2px 0 2px 12px;border-radius:0 6px 6px 0}.st-step.st-fin{border-left-color:#2f9e5b}
.st-step:focus{outline:3px solid #b9cbff;outline-offset:2px}
.st-h{font:700 14px Inter,system-ui,sans-serif;color:#1f2a44;display:flex;gap:8px;align-items:center;margin-bottom:2px}
.st-n{display:inline-grid;place-items:center;min-width:22px;height:22px;border:1.5px solid currentColor;border-radius:99px;font-size:12px;color:#1f4fd8;flex:none}
.st-b{font-size:1.05em;line-height:1.5;min-width:0;overflow-wrap:anywhere}.st-b .sol-eq{overflow-wrap:normal}
.st-p{margin:.15em 0}.st-chk{margin:.15em 0;padding-left:1.2em}.st-chk li{margin:.1em 0}
.st-fin .sol-ans{font-size:1.15em}
.st-ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.st-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media print{.st-teach [hidden]{display:block!important}.st-ctl,.st-lead{display:none}}`;
const PRACTICE_CSS = `body.pr-body{margin:0;background:#f4f6fb;font-family:Inter,system-ui,sans-serif;color:#14161b}
/* The app's own desktop layout keeps its page from scrolling (each panel scrolls instead). A practice page is one long page, so it always scrolls, on every screen. */
html:has(> body.pr-body){height:auto!important;overflow-y:auto!important}
body.pr-body{display:block!important;height:auto!important;min-height:100vh;min-height:100dvh;overflow:visible!important}
#pr-root{max-width:860px;margin:0 auto;padding:16px}
/* The root is a size container: wide layouts follow the page's own width (it can sit in a narrower frame than the screen) */
#pr-root{container-type:inline-size}#pr-root:has(.pr-two){max-width:1180px}
/* A problem: one column on narrow screens (reading tools first, Next/Skip last). From 940px wide: the problem on the left, tools, help and looking back on the right. */
.pr-runl,.pr-runr{display:contents}.pr-run .pr-tools{order:-1}.pr-run .pr-endacts,.pr-run .pr-flagrow{order:2}
@container (min-width:940px){.pr-two{grid-template-columns:minmax(0,1fr) 340px;align-items:start;column-gap:22px}.pr-two>.pr-runl,.pr-two>.pr-runr{display:grid;gap:14px;min-width:0;align-content:start}.pr-two>.pr-runl{grid-column:1;grid-row:1}.pr-two>.pr-runr{grid-column:2;grid-row:1;border-left:1px solid #e3e8f2;padding-left:20px}.pr-two .pr-tools{justify-content:flex-start;margin:0}.pr-two .pr-tools,.pr-two .pr-endacts,.pr-two .pr-flagrow{order:0}.pr-two .pr-ld{margin:0}}
.pr-head{display:grid;gap:12px;margin-bottom:14px}.pr-head h1{font-size:22px;margin:0 0 6px}
.pr-prog{height:10px;background:#e3e8f2;border-radius:99px;overflow:hidden;max-width:420px}.pr-prog span{display:block;height:100%;background:#2f9e5b}
.pr-sm{font-size:13px;color:#5b6475}
.pr-noskip{align-self:center;padding:0 4px}
.pr-rate{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:12px 0 2px;padding:10px 12px;border:1px dashed #d5dbe7;border-radius:12px;background:#fbfcfe}.pr-rate-l{font-size:14px;color:#3b4252}.pr-rate-b{display:flex;flex-wrap:wrap;gap:6px}
.pr-heat{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:4px 12px;border-radius:99px;border:1px solid #d5dbe7;background:#fff;font:600 14px Inter,system-ui,sans-serif;color:#14161b;cursor:pointer}.pr-heat .pep{display:inline-flex;gap:0;color:#d9480f}.pr-heat .pep svg{width:13px;height:13px}.pr-heat:hover{border-color:#e8603f}.pr-heat:focus-visible{outline:2px solid #1f4fd8;outline-offset:2px}
.pr-heat[aria-pressed=true]{background:#fff1eb;border-color:#e8603f;color:#9a2c0b}
.pr-flagrow{display:flex;justify-content:flex-end;margin-top:-6px}
.pr-flagbtn{display:inline-flex;align-items:center;gap:6px;padding:6px 4px;font-size:13.5px;color:#5b6475;text-decoration:none;border-radius:8px}.pr-flagbtn:hover{color:#b4232c;text-decoration:underline}.pr-flagbtn:focus-visible{outline:3px solid #b9cbff;outline-offset:2px}
.pr-flagged{display:inline-flex;align-items:center;gap:6px;padding:6px 4px}.pr-flagged:focus{outline:none}
.pr-fcard{gap:12px}.pr-fcard h2{font-size:20px;font-weight:650;margin:0}.pr-fcard h2:focus{outline:none}.pr-fh{display:flex;align-items:center;gap:8px;color:#1c6b3a}
.pr-fset{border:0;margin:0;padding:0;display:grid;gap:8px;min-width:0}.pr-fset legend{font-weight:600;font-size:15px;padding:0;margin-bottom:6px}
.pr-fopt{display:flex;gap:10px;align-items:flex-start;border:1.5px solid #cdd5e3;border-radius:12px;padding:10px 12px;cursor:pointer;font-size:15px;line-height:1.35}.pr-fopt>span{display:grid;gap:2px}.pr-fopt input{width:18px;height:18px;margin:1px 0 0;flex:none}.pr-fopt:has(input:checked){border-color:#1f4fd8;background:#f3f6ff}.pr-fopt:has(input:focus-visible){outline:3px solid #b9cbff;outline-offset:1px}
.pr-fl{display:grid;gap:6px;font-size:15px}.pr-fl .pr-ta{min-height:4.6em;resize:vertical;font:15px/1.45 Inter,system-ui,sans-serif}
.pr-ferr:empty{display:none}
.pr-ftext{width:100%;box-sizing:border-box;font:14px/1.5 Inter,system-ui,sans-serif;resize:vertical;background:#f8fafc}
.pr-row.pr-row-m{grid-template-columns:3em minmax(0,200px) minmax(3em,max-content) 1.5em max-content 1fr;margin-bottom:4px}
.pr-row-m .pr-pchk{padding:6px 12px;font-size:14px}
.pr-pfb{grid-column:2/-1;font-size:14px;min-height:0}.pr-pfb:empty{display:none}
.pr-row-m .pr-popts{grid-column:2/4}.pr-row-m .pr-popts .pr-opt{padding:6px 12px}
.pr-row.pr-row-s{align-items:start}.pr-row-s .pr-lbl{padding-top:9px}.pr-row-s .pr-ta{grid-column:2/-1;width:100%;box-sizing:border-box;min-height:5.2em;resize:vertical;font:16px/1.45 Inter,system-ui,sans-serif}.pr-row-s .pr-mark{display:none}.pr-row-s .pr-pchk{grid-column:2/-1;justify-self:start}
.pr-model{display:block;margin-top:4px;padding:8px 10px;border-left:3px solid #2f9e5b;background:#f3fbf6;border-radius:0 8px 8px 0;color:#14161b}
.pr-paper .part-x.salines{display:none}
@media (max-width:560px){.pr-row.pr-row-m{grid-template-columns:2.4em minmax(0,1fr) auto 1.2em}.pr-row-m .pr-pchk{grid-column:2/-1;justify-self:start}}
.pr-nocopy .pr-paper,.pr-nocopy .pr-ex{-webkit-user-select:none;user-select:none}
.pr-chips{display:flex;flex-wrap:wrap;gap:6px}
.pr-chip{border:1px solid #cdd5e3;background:#fff;border-radius:99px;padding:6px 12px;font:500 14px Inter,system-ui,sans-serif;cursor:pointer;color:#14161b}
.pr-chip[aria-pressed=true]{background:#1f4fd8;border-color:#1f4fd8;color:#fff}.pr-chip[aria-pressed=true] .pr-sm{color:#dbe5ff}
.pr-chip.done{border-color:#2f9e5b;color:#1c6b3a}.pr-chip.done[aria-pressed=true]{background:#2f9e5b;color:#fff}
.pr-card{background:#fff;border:1px solid #dfe5ef;border-radius:16px;padding:18px;display:grid;gap:14px;box-shadow:0 1px 3px rgba(0,0,0,.06)}
.pr-topic{font:600 13px Inter,system-ui,sans-serif;color:#5b6475;text-transform:uppercase;letter-spacing:.05em}
.paper.pr-paper{width:auto;min-height:0;margin:0;padding:0;box-shadow:none;font-size:18px}
.paper.pr-paper .q-num,.paper.pr-paper .q-pts,.paper.pr-paper .salines,.paper.pr-paper .explain,.pr-card .paper .ansline,.pr-card .paper .pu,.pr-card .paper .tf{display:none}.paper.pr-paper .q{margin:0}
.paper.pr-mini{font-size:15px}
.pr-form{display:grid;gap:8px}
.pr-row{display:grid;grid-template-columns:5.5em minmax(0,220px) auto 1.5em;gap:8px;align-items:center;font-size:16px}
.pr-lbl{font-weight:600}.pr-unit{color:#5b6475}
.pr-in{font:16px Inter,system-ui,sans-serif;padding:9px 10px;border:1.5px solid #cdd5e3;border-radius:10px;min-width:0}
.pr-in:focus{outline:3px solid #b9cbff;border-color:#1f4fd8}.pr-in.ok{border-color:#2f9e5b;background:#eefaf2}.pr-in.bad{border-color:#d4462d;background:#fff1ee}
.pr-mark{font-weight:700}
.pr-opts{display:flex;flex-wrap:wrap;gap:8px}.pr-opt{display:flex;gap:8px;align-items:center;border:1.5px solid #cdd5e3;border-radius:10px;padding:8px 14px;font-size:16px;cursor:pointer}
.pr-opt input{width:18px;height:18px}
ol.opts>li{cursor:pointer}ol.opts>li:hover .bubble{background:#e3ebfa}
.pr-acts{display:flex;flex-wrap:wrap;gap:8px}
.pr-btn{font:600 15px Inter,system-ui,sans-serif;padding:10px 16px;border-radius:10px;border:1px solid #cdd5e3;background:#fff;color:#14161b;cursor:pointer}
.pr-btn:hover{background:#f3f6fc}.pr-go{background:#1f4fd8;border-color:#1f4fd8;color:#fff}.pr-go:hover{background:#1a43b8}
.pr-btn:focus-visible,.pr-chip:focus-visible{outline:3px solid #b9cbff;outline-offset:2px}
.pr-fb{font-size:16px;min-height:1.2em}.pr-ok{color:#1c6b3a;font-weight:700}.pr-bad{color:#b4232c;font-weight:700}.pr-warn{color:#8a5200}
.pr-ex{border:1.5px solid #2f9e5b;border-radius:12px;padding:12px 14px;display:grid;gap:6px;font-size:15px;background:#fbfffc}
.pr-sub{font:700 12px Inter,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#5b6475;margin-top:4px}
.pr-final{font-size:17px}
.pr-att{float:right;text-transform:none;letter-spacing:0;font-weight:600;color:#8a5200;background:#fff4e0;border-radius:99px;padding:1px 10px}
.pr-hint{border-radius:12px;padding:12px 14px;background:#fffbea;border:1.5px solid #f1d27a;font-size:16px;line-height:1.5}.pr-hint b{display:block;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#8a5200;margin-bottom:2px}
.pr-eq{display:inline-block;font-size:1.05em;padding:0 2px}
.pr-sol{border-color:#1f4fd8;background:#f6f9ff}.pr-ansbig{font-size:20px;font-weight:700;margin-top:2px}
.pr-given{display:flex;flex-wrap:wrap;gap:6px}.pr-gv{background:#fff;border:1px solid #d6deee;border-radius:8px;padding:2px 8px}
${ST_CSS}
.pr-steps2{margin:0;padding-left:20px;display:grid;gap:8px;line-height:1.7}
.pr-locked .pr-in{background:#f6f7f9}.pr-opt.right{border-color:#2f9e5b;background:#eefaf2}.pr-opt.wrong{border-color:#d4462d;background:#fff1ee}
.pr-foot{margin:14px 0;text-align:center;line-height:1.9}.pr-made{font-style:normal}
.pr-hrow{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}.pr-who{font:600 14px Inter,system-ui,sans-serif;color:#1d1d1f;background:#e8eefc;border-radius:99px;padding:3px 12px}
.pr-name{display:grid;gap:10px;max-width:440px}#pr-per{background:#fff}.pr-perl{white-space:nowrap}.pr-persel{font:inherit;padding:1px 4px;border:1px solid #cdd5e3;border-radius:7px;background:#fff;color:#1d2433}.pr-name label{font-size:16px;line-height:1.5}.m0{margin:0}
.pr-cert-card{text-align:center;justify-items:center}.pr-confetti{font-size:44px;line-height:1}.pr-cert-h{font-size:26px;margin:0}.pr-cert-p{margin:0;color:#3c4043;font-size:16px}
.pr-rpt{width:100%;max-width:820px;border:1px solid #d5d9e2;border-radius:12px;padding:18px;background:#fff;box-sizing:border-box;overflow-x:auto}.pr-cert-card .pr-name{text-align:left;width:100%;max-width:520px}
${PG_RPT_CSS}
.pr-center{justify-content:center}.pr-steps{text-align:left;max-width:560px;margin:0;color:#3c4043;font-size:15px;line-height:1.6}
.pr-modal{position:fixed;inset:0;background:rgba(0,0,0,.35);display:grid;align-items:start;justify-items:center;padding:16px;z-index:50;overflow-y:auto;overscroll-behavior:contain}.pr-modal>*{margin-block:auto}.pr-modal .pr-card{max-width:520px;width:100%}.pr-code{font:12px ui-monospace,monospace;width:100%;resize:vertical}.pr-link{background:none;border:0;color:#1f4fd8;text-decoration:underline;cursor:pointer;font:inherit}
.pr-mode{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px}
.pr-gbar{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-left:6px;font-size:14px;color:#3b4252}
.pr-gcode{font:700 15px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em;background:#eef2ff;color:#1f3fb0;border-radius:8px;padding:2px 10px}
.pr-gnav{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:8px;padding-bottom:12px;border-bottom:1px solid #e6eaf2}.pr-gsel{justify-self:center;flex-wrap:wrap;justify-content:center}
.pr-gnav .pr-btn{padding:8px 14px}.pr-gnav .pr-btn:disabled{opacity:.45;cursor:default}
.pr-gsel{font:600 15px Inter,system-ui,sans-serif;display:inline-flex;align-items:center;gap:8px}
.pr-gjoin{max-width:560px}.pr-gf{display:grid;gap:6px;min-width:0}.pr-gcrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.pr-gcrow .pr-gin{flex:1 1 200px;min-width:0}.pr-gwho{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}.pr-gwho .pr-gpick{width:100%}.pr-gpick{font:inherit;min-height:44px;padding:6px 10px;border:1px solid #c9d1e0;border-radius:10px;background:#fff;color:inherit}
.pr-groles{margin:12px 0 4px;padding:10px 14px;border:1px solid #dbe3f4;border-left:4px solid #3f5fd0;border-radius:10px;background:#f6f8ff;display:grid;gap:4px}.pr-grl{margin:4px 0;padding-left:20px;display:grid;gap:4px}
.pr-gfp{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:10px 0;padding:10px 12px;border:1px dashed #b9c4dc;border-radius:10px}.pr-gfp p{flex-basis:100%}.pr-gfpo{display:inline-flex;align-items:center;gap:10px;flex-wrap:wrap}
.pr-fp{display:inline-flex;gap:6px;font-size:28px;line-height:1;padding:4px 10px;background:#fff;border:1px solid #d5dbe8;border-radius:10px}
.pr-gsel select{font:600 15px Inter,system-ui,sans-serif;padding:7px 8px;border:1.5px solid #cdd5e3;border-radius:10px;background:#fff;color:#14161b;min-height:40px}
.pr-gin{font:700 18px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase;max-width:260px}.pr-gin::placeholder{font:400 16px Inter,system-ui,sans-serif;letter-spacing:0;text-transform:none}
.pr-gtip{color:#3b4252;font-weight:400}#pr-gerr:empty{display:none}
@media (max-width:560px){.pr-row{grid-template-columns:3.5em minmax(0,1fr) auto 1.2em}.paper.pr-paper{font-size:16px}.pr-gbar{margin-left:0}.pr-gnav .pr-btn{padding:8px 10px}}
@media (max-width:420px){.pr-gw{display:none}}
.pr-sum{justify-items:center;text-align:center}
.pr-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;width:100%;max-width:640px}
.pr-stat{border:1px solid #dfe5ef;border-radius:12px;padding:10px 8px;display:grid;gap:2px;background:#fbfcfe}.pr-stat b{font-size:26px;line-height:1.1}.pr-stat span{font-size:13px;color:#5b6475}
.pr-tt{border-collapse:collapse;width:100%;max-width:640px;font-size:15px;text-align:left}.pr-tt th,.pr-tt td{padding:6px 10px;border-bottom:1px solid #e6eaf2}.pr-tt thead th{font:600 12px Inter,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#5b6475}.pr-tt tbody th{font-weight:600}
@media (max-width:560px){.pr-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
.pr-browse{margin-left:auto;align-self:center;display:inline-flex;align-items:center;gap:8px;padding:8px 14px;font-size:14px}.pr-browse .ic{flex:none}
html.pr-lock:has(> body.pr-body){overflow:hidden!important}
.pr-modal.pr-bmodal{align-items:center;padding:16px}
.pr-bmodal .pr-card.pr-bcard{max-width:720px;width:100%;max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);display:flex;flex-direction:column;gap:10px;padding:16px 16px 0;overflow:hidden;box-shadow:0 24px 60px -20px rgba(15,23,42,.45)}
.pr-bhead{display:flex;align-items:center;gap:10px}.pr-bhead h2{font-size:20px;font-weight:650;margin:0;flex:1;display:flex;align-items:center;gap:8px}.pr-bhead h2:focus{outline:none}
.pr-bcount{font:600 13px Inter,system-ui,sans-serif;color:#3a4355;background:#eef1f6;border-radius:99px;padding:2px 9px}
.pr-bclose{flex:none;border:0;background:transparent;font-size:18px;line-height:1;width:40px;height:40px;border-radius:10px;cursor:pointer;color:#3b4252}.pr-bclose:hover{background:#eef1f6}.pr-bclose:focus-visible{outline:3px solid #b9cbff}
.pr-bq{width:100%;box-sizing:border-box}
.pr-bf .pr-chip{padding:5px 12px;font-size:13.5px}
.pr-bnote{line-height:1.45}.pr-bnote b{color:#8a5200}
.pr-flash{animation:prFlash .9s ease}@keyframes prFlash{0%,100%{background:transparent}30%{background:#fff1d6}}
.pr-bscroll{flex:1;min-height:120px;overflow-y:auto;overscroll-behavior:contain;margin:0 -16px;padding:4px 16px 16px;border-top:1px solid #e6eaf2}
.pr-bsec+.pr-bsec{margin-top:4px}
.pr-bh3{position:sticky;top:-4px;z-index:1;background:#fff;margin:0;padding:10px 0 6px;font:700 12.5px Inter,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#5b6475;display:flex;justify-content:space-between;align-items:baseline;gap:8px}.pr-bh3 .pr-sm{text-transform:none;letter-spacing:0;font-weight:500;font-size:12.5px}
.pr-bl{list-style:none;margin:0;padding:0;display:grid;gap:6px}.pr-bscroll>.pr-bl{padding-top:8px}
.pr-bi{width:100%;display:grid;grid-template-columns:2.4em minmax(0,1fr) auto;gap:12px;align-items:center;text-align:left;border:1px solid #dfe5ef;border-radius:12px;background:#fff;padding:10px 12px;cursor:pointer;font:inherit;color:inherit;transition:border-color .15s,background-color .15s}
.pr-bi:hover{border-color:#9db4f5;background:#f7f9ff}.pr-bi:focus-visible{outline:3px solid #b9cbff;outline-offset:1px}
.pr-bi.on{border-color:#1f4fd8;box-shadow:inset 0 0 0 1px #1f4fd8;background:#f5f8ff}
.pr-bi[aria-disabled=true]{opacity:.5;cursor:not-allowed}.pr-bi[aria-disabled=true]:hover{border-color:#dfe5ef;background:#fff}
.pr-bn{font:700 14px Inter,system-ui,sans-serif;color:#3a4355;text-align:center;background:#f1f4f9;border-radius:8px;padding:5px 0}
.pr-bi.on .pr-bn{background:#1f4fd8;color:#fff}
.pr-bt{display:grid;gap:3px;min-width:0}.pr-bx{font-size:15px;line-height:1.4;color:#14161b;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.pr-bm{font-size:12.5px;color:#5b6475}
.pr-bb{display:flex;flex-direction:column;align-items:flex-end;gap:4px}.pr-bb:empty{display:none}
.pr-bs{font:600 12px Inter,system-ui,sans-serif;border-radius:99px;padding:2px 9px;white-space:nowrap}
.pr-bs.ok{background:#e8f6ec;color:#1c6b3a}.pr-bs.sh{background:#fff1d6;color:#8a5200}.pr-bs.sk{background:#eef1f6;color:#3a4355}.pr-bs.on{background:#e8eefc;color:#1f3fb0}
.pr-bempty{margin:20px 0;color:#5b6475;text-align:center}
@media (max-width:560px){.pr-modal.pr-bmodal{padding:0}.pr-bmodal .pr-card.pr-bcard{max-height:100vh;max-height:100dvh;height:100vh;height:100dvh;border-radius:0;border:0}.pr-bi{grid-template-columns:2.2em minmax(0,1fr);gap:10px}.pr-bb{grid-column:2;flex-direction:row;flex-wrap:wrap;align-items:center}.pr-browse{padding:7px 12px}}
.pr-paper .rank-items,.pr-paper .rank-boxes,.pr-paper .lbl-ans,.pr-paper .salines,.pr-paper .match>div:first-child{display:none}.pr-paper .match{display:block}
.pr-row.pr-mrow{grid-template-columns:2em minmax(0,1fr) minmax(0,250px) 1.5em;margin-bottom:6px}.pr-mt{line-height:1.4}.pr-sel{background:#fff;cursor:pointer}
.pr-rkhelp{margin:0 0 8px}.pr-rank{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.pr-rk{display:grid;grid-template-columns:1.6em 1.6em minmax(0,1fr) auto;gap:8px;align-items:center;padding:8px 8px 8px 12px;border:1.5px solid #cdd5e3;border-radius:10px;background:#fff;cursor:grab;transition:border-color .15s,box-shadow .15s,transform .15s}
.pr-rk:hover{border-color:#9fb4e6}.pr-rk.pr-rkdrag{opacity:.45}.pr-rk.pr-rkover{border-color:#1f4fd8;box-shadow:0 -3px 0 #1f4fd8}
.pr-locked .pr-rk{cursor:default}.pr-rkn{font-size:13px;color:#6b7385;font-variant-numeric:tabular-nums}.pr-rkl{color:#1f4fd8}.pr-rkt{line-height:1.4}
.pr-rkb{display:flex;gap:4px}.pr-rkbtn{display:grid;place-items:center;width:34px;height:34px;border:1.5px solid #cdd5e3;border-radius:8px;background:#fff;color:#14161b;cursor:pointer}
.pr-rkbtn:hover:not(:disabled){border-color:#1f4fd8;color:#1f4fd8}.pr-rkbtn:focus-visible{outline:3px solid #b9cbff}.pr-rkbtn:disabled{opacity:.3;cursor:default}
.pr-rkend{display:flex;gap:10px;align-items:center;margin-top:6px}
@media (max-width:560px){.pr-row.pr-mrow{grid-template-columns:2em minmax(0,1fr) 1.5em}.pr-mrow .pr-sel{grid-column:2/3}}

.pr-sig{display:block;margin-top:6px;padding:6px 10px;border-radius:8px;background:#fff8e6;color:#6b4a00;font-size:14.5px}

.pr-card{zoom:var(--prz,1)}.pr-tools{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;margin:-4px 0 6px}.pr-tgrp{display:inline-flex}.pr-tgrp .pr-tool:first-child{border-radius:8px 0 0 8px}.pr-tgrp .pr-tool:last-child{border-radius:0 8px 8px 0;margin-left:-1.5px}
.pr-tool{font:600 13px Inter,system-ui,sans-serif;padding:5px 10px;border:1.5px solid #dde3ee;border-radius:8px;background:#fff;color:#3b4456;cursor:pointer}.pr-tool:hover{border-color:#9fb4e6;color:#1f4fd8}.pr-tool:focus-visible{outline:3px solid #b9cbff}.pr-tool[aria-pressed=true],.pr-tool[aria-expanded=true]{background:#eef3ff;border-color:#1f4fd8;color:#1f4fd8}
.pr-eqs{columns:2 230px;column-gap:28px;column-rule:.5px solid #c9ced8;margin:0 0 12px;padding:10px 16px 6px;border-top:1.4px solid #222;border-bottom:1.4px solid #222;background:#fff;color:#111}.pr-eqb{break-inside:avoid;margin:0 0 10px}.pr-eqb h4{margin:0 0 3px;font:700 15px/1.3 PG_TeX_Main,'Latin Modern Roman','CMU Serif',Georgia,serif;color:#111}.pr-eqb ul{list-style:none;margin:0;padding:0 0 0 12px;font:16px/1.7 PG_TeX_Main,'Latin Modern Roman','CMU Serif',Georgia,serif}.pr-eqb li .tx{white-space:normal}
.pr-back{display:block;margin-bottom:4px;color:#5b6475}

/* Milestone celebrations (cheerShow): a quiet note at the bottom, a short burst of dots, nothing that loops */
.pr-cheer{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:60;display:flex;align-items:center;gap:12px;width:max-content;max-width:min(440px,calc(100vw - 24px));box-sizing:border-box;padding:10px 8px 10px 14px;background:#fff;color:#14161b;border:1px solid #dfe3ec;border-radius:14px;box-shadow:0 8px 28px rgba(20,22,27,.16);font:500 15px/1.35 Inter,system-ui,sans-serif;animation:prCheerIn .22s ease-out both}
.pr-cheer.out{animation:prCheerOut .2s ease-in both}
.pr-cheer-b{position:relative;flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#fff4d6;color:#d97706;font-size:19px;line-height:1}
.pr-cheer.big .pr-cheer-b{background:#e7f6ec;color:#16a34a}
.pr-cheer-b i{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:var(--c);opacity:0;transform:rotate(var(--a)) translateY(0);animation:prCheerDot .7s .08s ease-out both}
.pr-cheer.big .pr-cheer-b i{animation-duration:.9s}
.pr-cheer-t{flex:1;min-width:0}
.pr-cheer-x{flex:none;width:36px;height:36px;border:0;border-radius:10px;background:transparent;color:#5b6475;font-size:22px;line-height:1;cursor:pointer}
.pr-cheer-x:hover{background:#f1f3f8}.pr-cheer-x:focus-visible{outline:2px solid #1f4fd8;outline-offset:1px}
@keyframes prCheerIn{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translate(-50%,0)}}
@keyframes prCheerOut{to{opacity:0;transform:translate(-50%,8px)}}
@keyframes prCheerDot{0%{opacity:1;transform:rotate(var(--a)) translateY(0) scale(1)}100%{opacity:0;transform:rotate(var(--a)) translateY(-26px) scale(.5)}}
@media (prefers-reduced-motion:reduce){.pr-cheer,.pr-cheer.out{animation:none}.pr-cheer.out{opacity:0}.pr-cheer-b i{display:none}}
@media print{.pr-cheer{display:none!important}}
.pr-pts{color:#1f4fd8}.pr-score{font:700 15px Inter,system-ui,sans-serif;color:#3b4456;margin:4px 0 12px}.pr-score b{font-size:34px;color:#1f4fd8;margin-right:4px;font-variant-numeric:tabular-nums}

.pr-eqstep{margin:0 0 12px;border:1.5px dashed #cdd5e3;border-radius:10px;padding:8px 12px}.pr-eqstep summary{cursor:pointer;font:600 14px Inter,system-ui,sans-serif;color:#1f4fd8}.pr-eqstep[open]{border-style:solid;background:#fbfcfe}.pr-eqrow{display:flex;gap:8px;margin:8px 0 6px}.pr-eqin{flex:1;min-width:0;font:17px 'Latin Modern Roman','CMU Serif','Crimson Pro',Georgia,serif;padding:8px 10px;border:1.5px solid #cdd5e3;border-radius:10px}.pr-eqin:focus{outline:3px solid #b9cbff;border-color:#1f4fd8}.pr-eqsy{display:flex;flex-wrap:wrap;gap:4px}.pr-eqsy .pr-tool{font-family:'Latin Modern Roman','CMU Serif','Crimson Pro',Georgia,serif;font-size:15px;font-weight:400;min-width:34px}.pr-eqfb{margin-top:6px;font-size:15px}

.pr-ld{margin:0 0 12px;border:1.5px solid #c9d6f5;border-radius:12px;padding:10px 14px;background:#f8faff}.pr-ld>summary{cursor:pointer;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;font:600 15px Inter,system-ui,sans-serif;color:#1f4fd8;min-height:32px;align-content:center}.pr-ld>summary .pr-sm{font-weight:400;color:#4a5263}
.pr-ldsteps{list-style:none;margin:10px 0 6px;padding:0;display:flex;gap:4px}.pr-ldsteps li{flex:1;height:6px;border-radius:3px;background:#dde3ee;position:relative}.pr-ldsteps li span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.pr-ldsteps li.done{background:#2f9e5b}.pr-ldsteps li.on{background:#1f4fd8}
.pr-ldpast{list-style:none;margin:6px 0;padding:0;display:grid;gap:3px;font-size:14.5px;color:#3b4252}.pr-ldpast li{display:flex;gap:6px;align-items:baseline}.pr-ldpast svg{color:#1c6b3a;flex:none}
.pr-ldnow{display:grid;gap:8px;margin-top:6px}.pr-ldh{margin:0;font:700 16px Inter,system-ui,sans-serif;color:#14161b}.pr-ldh:focus{outline:none}.pr-ldfade{color:#1c6b3a}.pr-ldcost{color:#8a5200}
.pr-ldch{display:grid;gap:6px}.pr-ldc{text-align:left;border:1.5px solid #cdd5e3;background:#fff;border-radius:10px;padding:9px 12px;font:15.5px Inter,system-ui,sans-serif;color:#14161b;cursor:pointer;min-height:44px;line-height:1.4}.pr-ldc:hover:not(:disabled){border-color:#1f4fd8}.pr-ldc:disabled{cursor:default;color:#3b4252}.pr-ldc.ok{border-color:#2f9e5b;background:#eefaf2;color:#14161b}.pr-ldc.no{border-color:#d4462d;background:#fff1ee;color:#14161b}
.pr-ldform{display:grid;gap:8px;margin:0}.pr-ldgv{display:grid;gap:6px}.pr-ldrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.pr-ldsym{min-width:3.2em;font-size:17px}.pr-ldrow .pr-lin{width:8em}.pr-ldrow .pr-lu{width:5.5em}.pr-ldrow .pr-mark{min-width:1.2em;font-weight:700}.pr-ldmid{font-size:17px}.pr-ldfb{font-size:15px;min-height:1em}.pr-ldfb:empty{display:none}
.pr-twin{margin-top:4px}.pr-exfill .pr-in{width:7em;font-size:15px;padding:6px 8px}.pr-exfill{display:inline-flex;gap:6px;align-items:center}
.pr-se{display:grid;gap:8px;margin:0 0 12px}.pr-card2{border:1.5px solid #dde3ee;border-radius:12px;padding:10px 14px;background:#fff}
@media (max-width:560px){.pr-ld{padding:8px 10px}.pr-ldrow .pr-lin{width:6.5em}.pr-ldrow .pr-lu{width:4.8em}.pr-ldsym{min-width:2.6em}}
.pr-sk{margin:0 0 12px;border:1.5px solid #dde3ee;border-radius:12px;padding:10px;background:#fbfcfe}.pr-sktools{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}.pr-skgap{flex:1}.pr-skc{display:block;width:100%;aspect-ratio:2/1;background:#fff;border:1px solid #e3e7ef;border-radius:8px;touch-action:none;cursor:crosshair}.pr-skkey{margin-top:10px}.pr-skkey svg{max-width:100%;height:auto;max-height:320px}

.pr-hubback{padding:7px 14px;font-size:14px}
.pr-sure{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px}.pr-sure .pr-sm{margin-right:2px}
.pr-mkc{display:flex;flex-wrap:wrap;gap:6px}.pr-mkc .pr-chip{min-height:40px}.pr-mkc .pr-chip.pr-sug{border-style:dashed;border-color:#5b6fd6}
.pr-cal{display:block;margin-top:4px;font-size:14px;color:#3b4252}
/* UI review (Dec 2026), student pages tuned for Chromebooks: no blue underlined links (quiet pills), Start over looks different from harmless actions,
   New numbers / Skip read as secondary next to Check, the problem isn't a card inside a card, and "All caught up" is a status line, not a tile */
.pr-link{display:inline-flex;align-items:center;gap:5px;min-height:32px;padding:0 12px;margin:2px 0;border:1.5px solid #dde3ee;border-radius:999px;background:#fff;color:#1f4fd8;text-decoration:none;font-weight:600;cursor:pointer;vertical-align:middle}
.pr-link:hover{border-color:#9fb4e6;background:#f5f8ff}
.pr-link:focus-visible{outline:3px solid #b9cbff;outline-offset:1px}
.pr-link[data-a=reset]{color:#b42318;border-color:#f3cdc8}.pr-link[data-a=reset]:hover{background:#fff5f4;border-color:#e5a39a}
.pr-foot .pr-link,.hb-foot .pr-link{margin:3px 2px}
.pr-acts [data-a=same]:not(.pr-go),.pr-acts [data-a=skip]{background:transparent;border-color:transparent;color:#3b4456;box-shadow:none}
.pr-acts [data-a=same]:not(.pr-go):hover,.pr-acts [data-a=skip]:hover{background:#eef2fc;color:#1f4fd8}
.pr-paper{box-shadow:none!important}
.hb-tiles .hb-quiet{grid-column:1/-1;min-height:0;padding:8px 12px;background:transparent;border-color:transparent}
.hb-tiles .hb-quiet .hb-ic{width:24px;height:24px;font-size:13px;border-radius:8px}
.hb-tiles .hb-quiet small{display:inline;margin-left:6px}
${PG_MEDIA_CSS}`;
// The study hub's own look (classRun). It sits on top of the practice page's styles.
const HUB_CSS = `.hb-head h1{font-size:24px}
.hb-pv{background:#fff4e0;border:1px solid #f1d27a;border-radius:12px;padding:8px 12px;margin-bottom:12px;font-size:14px}
.hb-h2{font-size:18px;margin:0}
.hb-warm{border-color:#b9cbff;background:#f6f9ff;margin-bottom:14px}
.hb-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;margin:0 0 14px}
.hb-tile{display:flex;gap:10px;align-items:center;text-align:left;background:#fff;border:1px solid #dfe5ef;border-radius:14px;padding:12px 14px;cursor:pointer;font:inherit;color:#14161b;min-height:64px;box-shadow:0 1px 3px rgba(0,0,0,.05)}
.hb-tile:hover{border-color:#1f4fd8}.hb-tile b{display:block;font-size:15px}.hb-tile small{display:block;font-size:13px;color:#5b6475;margin-top:2px}
.hb-ic{display:grid;place-items:center;width:34px;height:34px;flex:none;border-radius:10px;background:#e8eefc;color:#1f3fb0;font-weight:700}
.hb-tile:focus-visible,.hb-topic:focus-visible,.hb-cell:focus-visible{outline:3px solid #b9cbff;outline-offset:2px}
.hb-unit{display:grid;gap:6px}.hb-uh{font:700 12px Inter,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#5b6475;margin:6px 0 0}
.hb-topic{display:grid;grid-template-columns:minmax(0,1fr) 110px auto;gap:10px;align-items:center;text-align:left;background:#fff;border:1px solid #dfe5ef;border-radius:12px;padding:10px 12px;cursor:pointer;font:inherit;color:#14161b;min-height:52px}
.hb-topic:hover{border-color:#1f4fd8}.hb-topic.hb-lock{cursor:default;background:#f6f7fa;border-style:dashed;color:#5b6475}.hb-topic.hb-lock:hover{border-color:#dfe5ef}.hb-asr.hb-lock{background:#f6f7fa;border-style:dashed}.hb-lock .hb-tn b{color:#3b4252}.hb-lki{vertical-align:-1px;margin-right:4px;flex:none}.hb-lock .hb-st{display:inline-flex;align-items:center;flex:none;justify-self:end;align-self:start}.hb-tn b{display:block;font-size:15px}.hb-tn small{font-size:13px;color:#5b6475}
.hb-bar{display:block;height:8px;background:#e3e8f2;border-radius:99px;overflow:hidden}.hb-bar span{display:block;height:100%;background:#2f9e5b}
.hb-st{font:600 12px Inter,system-ui,sans-serif;border-radius:99px;padding:2px 9px;white-space:nowrap;background:#eef1f6;color:#3b4252}
.st-going{background:#e8eefc;color:#1f3fb0}.st-solid{background:#e6f6ec;color:#1c6b3a}.st-review{background:#fff1e0;color:#8a4b00}
.hb-legend{display:flex;flex-wrap:wrap;gap:6px}
.hb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}
.hb-cell{display:grid;gap:2px;text-align:left;border:1px solid #dfe5ef;border-radius:12px;padding:10px 12px;font:inherit;color:#14161b;background:#fff;cursor:pointer}
.hb-cell.st-new{background:#fff}.hb-cell.closed{background:#f4f6fb;border-style:dashed;cursor:default}.hb-cell small{font-size:12.5px;color:#3b4252}
.hb-habits{margin-top:14px}.hb-days{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.hb-day{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#eef1f6;color:#5b6475;font:600 12px Inter,system-ui,sans-serif}.hb-day.on{background:#1c6b3a;color:#fff}
.hb-list{margin:0;padding-left:20px;display:grid;gap:6px;font-size:15px;line-height:1.45}
.hb-tips{margin:0;padding-left:22px;display:grid;gap:14px}.hb-tips li{display:grid;gap:4px;justify-items:start;line-height:1.45}.hb-tips .pr-btn{padding:7px 12px;font-size:14px}
.hb-fs{border:0;padding:0;margin:0;display:grid;gap:8px}.hb-fs legend{margin-bottom:8px;font-size:16px}
.hb-first .pr-chip{min-height:44px;min-width:96px}
.hb-foot{display:grid;gap:4px}.hb-priv{max-width:560px;margin:0 auto}
.hb-closed{text-align:center;justify-items:center;padding:28px 18px}
.hb-rvt{border-color:#b9cbff;background:#f6f9ff}.hb-quiet{cursor:default;box-shadow:none;background:#f7f9fc}.hb-quiet:hover{border-color:#dfe5ef}.hb-quiet .hb-ic{background:#e6f6ec;color:#1c6b3a}
.hb-rvnote{margin:0 0 10px;background:#f6f9ff;border:1px solid #d5e0fb;border-radius:12px;padding:8px 12px;line-height:1.45}
.hb-msl{list-style:none;margin:0;padding:0;display:grid;gap:6px}.hb-th4{font:600 14px Inter,system-ui,sans-serif;margin:4px 0 0}
.hb-ms{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px 10px;align-items:center;border:1px solid #dfe5ef;border-radius:12px;padding:8px 12px;background:#fff}.hb-ms .pr-btn{padding:7px 12px;font-size:14px}
.hb-mkt{display:grid;gap:8px;border:1px solid #f1d27a;background:#fffaf0;border-radius:12px;padding:10px 12px}.hb-mkl{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}.hb-mkl li{display:flex;gap:6px;border-radius:99px;background:#fff;border:1px solid #eadfc4;padding:2px 10px;font-size:13px}
@media (max-width:560px){.hb-ms{grid-template-columns:minmax(0,1fr) auto}.hb-ms .pr-btn{grid-column:1/-1;justify-self:start}.hb-topic{grid-template-columns:minmax(0,1fr) auto}.hb-topic .hb-bar{grid-column:1/-1;grid-row:2}.hb-tiles{grid-template-columns:1fr 1fr}.hb-tile{flex-direction:column;align-items:flex-start;gap:6px}}
.hb-ut{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}.hb-utb{min-height:56px;padding:10px 12px;border-color:#c9d6f5;background:#f8faff}
.hb-why{background:#f6f9ff;border-radius:10px;padding:6px 10px;line-height:1.45}
.hb-pt{display:grid;gap:12px}.hb-ptl{list-style:none;margin:0;padding:0;display:grid;gap:16px}.hb-ptq{display:grid;gap:8px;border-top:1px solid #e3e8f2;padding-top:12px}
.hb-ptf{display:grid;gap:8px}.hb-ptsol summary{cursor:pointer;font-weight:600;color:#1f3fb0;padding:6px 0}
.hb-ptbar{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;background:#fff;border:1px solid #dfe5ef;border-radius:12px;padding:8px 12px;margin-bottom:10px;box-shadow:0 2px 8px rgba(20,22,27,.06)}
.hb-ptclock{font-size:15px;margin-left:auto}.hb-ptclock b{font-variant-numeric:tabular-nums;font-size:17px}
.hb-ptr-f .pr-topic .pr-att{background:#e6f6ec;color:#1c6b3a}.hb-ptr-x .pr-topic .pr-att,.hb-ptr-b .pr-topic .pr-att{background:#fdecec;color:#a12828}
.hb-cal{display:flex;gap:10px;flex-wrap:wrap}.hb-cal div{display:grid;gap:2px;border:1px solid #dfe5ef;border-radius:12px;padding:10px 16px;min-width:120px;background:#f8faff}.hb-cal small{font-size:13px;color:#5b6475}.hb-cal b{font-size:26px}
.hb-calline{line-height:1.45}.hb-tog{display:flex;gap:8px;align-items:flex-start;line-height:1.4}.hb-tog input{width:20px;height:20px;margin-top:1px;flex:none}
.hb-pt [data-ptp]{min-width:48px;min-height:44px;font-size:17px}
.hb-sg{display:grid;gap:10px}.hb-sgi{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 12px;align-items:center;border:1px solid #dfe5ef;border-radius:12px;padding:8px 12px;background:#fff}
.hb-sga{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:flex-end}.hb-sga .pr-btn{padding:7px 12px;font-size:14px}.hb-pep{color:#d4502a;letter-spacing:-1px;font-size:10px}
@media (max-width:560px){.hb-sgi{grid-template-columns:minmax(0,1fr)}.hb-sga{justify-content:flex-start}.hb-ptclock{margin-left:0}}
.hb-as,.hb-fo{margin-bottom:14px;display:grid;gap:10px}.hb-fo{border-color:#b9cbff;background:#f6f9ff}
.hb-asr{display:grid;gap:6px;border:1px solid #dfe5ef;border-radius:12px;padding:10px 12px;background:#fff}.hb-asr.late{border-color:#f1d27a;background:#fffaf0}.hb-asr.done{background:#f4fbf6;border-color:#cde9d6}
.hb-ash{display:flex;gap:10px;align-items:flex-start;justify-content:space-between}.hb-asp{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center}.hb-asp .hb-bar{width:160px;max-width:100%;flex:none}.hb-asn{line-height:1.45}
.hb-asr .pr-acts{margin:0}.hb-asr .pr-btn{padding:7px 12px;font-size:14px}.st-late{background:#fff1e0;color:#8a4b00}.hb-ok{color:#1c6b3a}
.hb-fx{grid-template-columns:minmax(0,1fr) auto}.hb-fot{grid-template-columns:minmax(0,1fr) 0 auto}
.hb-hand form{display:grid;gap:10px}.hb-hck{display:flex;gap:8px;align-items:flex-start;min-height:32px;cursor:pointer}.hb-hck input{width:20px;height:20px;flex:none;margin-top:2px}.hb-cert{display:grid;gap:10px}.hb-certbox{display:grid;gap:4px;justify-items:center;text-align:center;border:2px solid #1c6b3a;border-radius:14px;padding:16px;background:#f4fbf6}.hb-certn{font-size:20px}.hb-code{font-size:15px}.hb-code b{font:700 24px ui-monospace,Menlo,monospace;letter-spacing:.06em}
.hb-ctxt{width:100%;font-size:14px;resize:vertical}
.hb-plan,.hb-msnew{margin-bottom:14px;display:grid;gap:10px;border-color:#b9cbff;background:#f6f9ff}.hb-plon{gap:6px;padding-block:10px}.hb-plon .pr-acts{margin:0}.hb-plon .pr-btn{padding:7px 12px;font-size:14px}
.hb-wrow{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;border-top:1px solid #d5e0fb;padding-top:12px}.hb-wrow p{flex:1 1 300px}.hb-wrow .pr-acts{margin:0}
.hb-wtick{display:flex;gap:8px;align-items:flex-start;font-size:14px;line-height:1.4;cursor:pointer}.hb-wtick input{width:18px;height:18px;margin:1px 0 0;flex:none;accent-color:#1f2937}
.hb-plan .pr-chip{min-height:44px}.hb-plan .pr-link,.hb-myh .pr-link{display:inline-block;min-height:32px;padding:4px 2px}.hb-said{background:#fff;border:1px solid #d5e0fb;border-radius:10px;padding:6px 10px}.hb-plan .pr-in{max-width:420px}
.hb-msnew{border-color:#cde9d6;background:#f4fbf6}.hb-hab{display:flex;gap:10px;align-items:center;border:1px solid #dfe5ef;border-radius:12px;padding:8px 12px;background:#fff}.hb-hab.on .hb-ic{background:#e6f6ec;color:#1c6b3a}.hb-hab small{display:block;line-height:1.4}
.hb-myh{display:grid;gap:10px}.hb-myl{margin-bottom:6px}
.hb-fc{position:fixed;right:16px;bottom:16px;z-index:45;font-family:Inter,system-ui,sans-serif}.hb-fc[hidden]{display:none}.hb-fcpad{padding-bottom:76px}
.hb-fcp{width:min(380px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow-y:auto;gap:10px;padding:14px 16px;border-color:#b9cbff;box-shadow:0 8px 28px rgba(20,22,27,.18);zoom:1}
.hb-fchd{display:flex;align-items:center;justify-content:space-between;gap:8px}.hb-fchd h2:focus{outline:none}
.hb-fcx{flex:none;width:36px;height:36px;border-radius:10px;border:1px solid #dfe5ef;background:#fff;cursor:pointer;font:600 16px Inter,system-ui,sans-serif;color:#3b4252}.hb-fcx:hover{background:#f3f6fc}
.hb-fcp .pr-chip{min-height:40px}.hb-fcp .pr-in{width:100%;box-sizing:border-box}.hb-fcp .pr-btn{padding:8px 13px;font-size:14px}
.hb-fcbig{margin:0;display:flex;align-items:baseline;gap:8px}.hb-fcbig b{font:700 40px/1.1 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums}
.hb-fcgoal{background:#f6f9ff;border:1px solid #d5e0fb;border-radius:10px;padding:6px 10px;line-height:1.4}.hb-fctip{background:#fffaf0;border:1px solid #f1d27a;border-radius:10px;padding:6px 10px;line-height:1.4}
.hb-fcpill{display:flex;align-items:center;background:#fff;border:1.5px solid #b9cbff;border-radius:99px;box-shadow:0 4px 16px rgba(20,22,27,.16);overflow:hidden}
.hb-fcopen{display:flex;align-items:center;gap:8px;min-height:44px;padding:6px 10px 6px 14px;border:0;background:none;cursor:pointer;font:600 15px Inter,system-ui,sans-serif;color:#14161b}.hb-fcopen b{font-variant-numeric:tabular-nums;font-size:17px}
.hb-fcb{min-width:44px;min-height:44px;border:0;border-left:1px solid #dfe5ef;background:none;cursor:pointer;font:600 13px Inter,system-ui,sans-serif;color:#1f3fb0}.hb-fcb:hover,.hb-fcopen:hover{background:#f3f6fc}
.hb-fcopen:focus-visible,.hb-fcb:focus-visible,.hb-fcx:focus-visible{outline:3px solid #b9cbff;outline-offset:-3px}
.hb-fcdot{width:10px;height:10px;border-radius:50%;background:#d4502a}.ph-break .hb-fcdot{background:#2f9e5b}.ph-break .hb-fcpill{border-color:#cde9d6}
.hb-fcwk{line-height:1.45}
/* Hub home: the day's work on the left, the study tools in a side rail (one line each, under headings). One column on narrow screens, tools before the topic list. */
.hb-toprow{display:flex;justify-content:space-between;align-items:flex-start;gap:10px 16px;flex-wrap:wrap}.hb-top h1{margin:0 0 2px}.hb-perb{min-height:40px;flex:none}
.hb-subtop{margin-bottom:12px}.hb-subrow{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap}.hb-subname{min-width:0}
.hb-layout{display:grid;gap:14px}.hb-main{display:contents}.hb-main>.pr-card{margin:0}.hb-topics{order:2}.hb-side{order:1;display:grid;gap:14px;align-content:start;min-width:0}
.hb-tools{display:grid;gap:2px;padding:10px}.hb-sh{font:700 12px Inter,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#5b6475;margin:10px 8px 4px}.hb-tools .hb-sh:first-child{margin-top:4px}
.hb-row{min-height:50px;padding:7px 10px;border-color:transparent;box-shadow:none;border-radius:10px;gap:10px}.hb-row:hover{background:#f3f6fc;border-color:#dfe5ef}.hb-row>span:last-child{min-width:0}
.hb-row small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hb-row .hb-ic{width:30px;height:30px}
.hb-tools .hb-rvt{border-color:#b9cbff;background:#f6f9ff}.hb-tools .hb-quiet{border-color:transparent;background:none}
.hb-week{gap:8px;padding:14px}.hb-week .hb-sh{margin:0}.hb-week .hb-days{gap:5px}.hb-wkb{justify-self:start;padding:7px 12px;font-size:14px}
@media (max-width:560px){.hb-tile.hb-row{flex-direction:row;align-items:center;gap:10px}}
.hb-plrow{display:flex;flex-wrap:wrap;align-items:flex-end;gap:10px 28px}.hb-plrow .pr-acts{margin:0}
.hb-plhd{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px}.hb-plhd .hb-h2 .pr-sm{font-weight:400;margin-left:6px}
.hb-subtop+.hb-habits{margin-top:0}.hb-habits+.hb-myh{margin-top:14px}
#pr-root:has(>.hb-layout){max-width:1180px}
@container (min-width:600px) and (max-width:939px){.hb-tools{grid-template-columns:1fr 1fr;column-gap:6px}.hb-tools .hb-sh{grid-column:1/-1}}
@container (min-width:940px){.hb-layout{grid-template-columns:minmax(0,1fr) 300px;align-items:start}.hb-main{display:grid;gap:14px;min-width:0}.hb-topics,.hb-side{order:0}}
/* Design pass (Dec 2026): one blue per screen. A chosen chip is a quiet gray with dark text and a text action is an ink pill, so the screen's
   one main button (Start, Check) is the only blue. The session plan's choices are iOS-style segmented controls: a gray track, the choice a raised white pill */
.pr-chip[aria-pressed=true]{background:#e8ebf1;border-color:#c5cbd6;color:#14161b;font-weight:600}.pr-chip[aria-pressed=true] .pr-sm{color:#3b4252}
.pr-chip.done[aria-pressed=true]{background:#2f9e5b;border-color:#2f9e5b;color:#fff}
.hb-plan .pr-chips{display:inline-flex;width:fit-content;max-width:100%;justify-self:start;align-self:start;gap:2px;background:#eceef3;border-radius:12px;padding:3px}
.hb-plan .pr-chips .pr-chip{border:0;background:transparent;border-radius:9px;color:#3b4252;font-weight:500;min-height:38px}
.hb-plan .pr-chips .pr-chip:hover{background:rgba(255,255,255,.6)}
.hb-plan .pr-chips .pr-chip[aria-pressed=true]{background:#fff;color:#14161b;font-weight:600;box-shadow:0 1px 2px rgba(20,22,27,.12),0 0 0 .5px rgba(20,22,27,.08)}
.pr-link{color:#14161b}
/* Headings: sentence case, not small capitals; card titles semibold */
.hb-uh{text-transform:none;letter-spacing:0;font:600 15px Inter,system-ui,sans-serif;color:#14161b}
.hb-sh{text-transform:none;letter-spacing:0;font:600 13px Inter,system-ui,sans-serif;color:#5b6475}
.hb-h2{font-weight:650}.pr-head h1{font-weight:700;letter-spacing:-.01em}
/* Topics at a glance: a grid of small cards (three across on a Chromebook, one on a phone). The badge shows once a topic is started */
.hb-unit{grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}.hb-unit>:not(.hb-topic){grid-column:1/-1}
.hb-unit>.hb-topic{grid-template-columns:minmax(0,1fr) auto;min-height:0;padding:9px 12px;gap:6px 10px;align-content:space-between}
.hb-unit>.hb-topic .hb-bar{grid-column:1/-1;grid-row:2;height:6px;width:auto}
.hb-unit>.hb-topic .hb-st.st-new{display:none}.hb-unit>.hb-topic .hb-tn b{font-size:14.5px}
/* Slow Chromebooks skip drawing topic cards far below the screen until they scroll near */
.hb-topic{content-visibility:auto;contain-intrinsic-size:auto 64px}`;
/*STUDENT-END*/


/* Teacher side: build the practice set, share it as a link or a file */
/*STUDENT-START*/
// The light student page loads built-in problems from one file per unit, bank/<slug>.json (build.py writes them). A class link names its files (bf).
const bankSlug = t => String(t || 'General').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'general';
const PRACTICE_TYPES = ['numerical', 'multiple-choice', 'multi-select', 'true-false', 'fill-blank', 'ranking', 'matching', 'label-diagram', 'short-answer'];
/*STUDENT-END*/
const GC_MAX = 2024; // Google Classroom refuses a link longer than this (its limit for a link attachment)
/* ---------- Short practice links ----------
   A practice page too big for a link (lots of the teacher's own problems, pictures) is kept in the teacher's own Google Sheet,
   and the link only names it: #practice=@id~script[~domain]. Any mix of problems then fits in Google Classroom. */
const PL_GS = String.raw`
// ---------- Short practice links: a practice page too big for a link is kept here, and the link only names it ----------
const PLINK = 'Practice links';
const PLHEAD = ['Saved', 'Link id', 'Practice page', 'Part', 'Parts', 'Data'];
const PL_ID_ = /^[a-z0-9]{8,24}$/, PL_D_ = /^[\w-]+$/;
function plinkPut_(d){
  const id = String(d.id || ''), data = String(d.d || '');
  if (!PL_ID_.test(id) || !data || data.length > 4000000 || !PL_D_.test(data)) return {ok:false, why:'bad'};
  if (!keyOk_(d.rk)) return {ok:false, why:'key'}; // only the teacher saves a page (a student opens one by its id)
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const s = sheet_(PLINK, PLHEAD), n = s.getLastRow();
    if (n > 1){ const ids = s.getRange(2, 2, n - 1, 1).getValues(); for (let i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === id) s.deleteRow(i + 2); }
    const parts = []; for (let i = 0; i < data.length; i += CHUNK) parts.push(data.slice(i, i + CHUNK));
    const now = new Date(); put_(s, parts.map((p, i) => [now, id, clean_(d.title, 120), i, parts.length, "'" + p]));
    return {ok:true, id:id, n:parts.length};
  } finally { lock.releaseLock(); }
}
function plink_(p){
  const id = String(p.id || ''); if (!PL_ID_.test(id)) return {ok:false, app:'physgen-ratings', v:VERSION, why:'bad'};
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PLINK), n = s ? s.getLastRow() : 0;
  if (n < 2) return {ok:false, app:'physgen-ratings', v:VERSION, why:'gone'};
  const rows = s.getRange(2, 2, n - 1, 5).getValues().filter(r => String(r[0]) === id).sort((a, b) => a[2] - b[2]);
  if (!rows.length) return {ok:false, app:'physgen-ratings', v:VERSION, why:'gone'};
  return {ok:true, app:'physgen-ratings', v:VERSION, d:rows.map(r => plain_(r[4])).join('')};
}
`;
const PL_NEED = 5;
// a lasting random id for a practice page's short link, kept with the page so editing it keeps the same link
const plNewId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
const plId = code => (pracCode(code) + pracCode(code.slice(code.length >> 1)) + pracCode(String(code.length))).slice(0, 16);
function plLink(id, url, kind, at){ const m = String(url).match(/^https:\/\/script\.google\.com\/(?:a\/macros\/([\w.-]+)|macros)\/s\/([\w-]+)\/exec$/), base = at || siteURL(); if (!m || !base) return ''; return base + '#' + (kind || 'practice') + '=@' + id + '~' + m[2] + (m[1] ? '~' + m[1] : ''); }
// Keep the page in the sheet and give back the short link, or {need:'setup'|'update', v} when the sheet isn't ready.
// A class link passes its own lasting id (and kind 'class'), so saving it again replaces the row and the link stays the same.
async function plShort(code, title, ownId, kind, at){
  const url = heatURL(); if (!url) return {need:'setup'};
  // a class link's row has a lasting public id, so only a sheet that saves with the teacher key (v6) may hold one
  const min = kind === 'class' ? Math.max(PL_NEED, HEAT_LOCK_V) : PL_NEED, v = await busVersion(url); if (v < min) return {need:'update', v, url, min};
  const id = ownId && /^[a-z0-9]{8,24}$/.test(ownId) ? ownId : plId(code), noKey = {need:'key', err:'This computer doesn’t have your teacher key yet. It comes from the computer you updated the sheet from, on the next sync. Try again in a minute.'};
  // a v6 sheet saves only with the teacher key; send each key this computer has (the settings' and this browser's copy)
  const keys = [...new Set([heatMetaKey(), heatLocalKey()].filter(Boolean))];
  if (v >= HEAT_LOCK_V && !keys.length) return noKey;
  for (const rk of (keys.length ? keys : [''])) try { await busPost(url, {app:'physgen', a:'plink', id, d:code, title:String(title || '').slice(0, 120), rk}); } catch {}
  for (let i = 0; i < 8; i++){ await new Promise(r => setTimeout(r, i ? 1500 : 700)); try { const j = await busGet(url, {a:'pl', id}); if (j && j.ok && j.d === code) return {link:plLink(id, url, kind, at)}; } catch {} }
  // not saved: the post can't be read back (no-cors), so ask the sheet whether it refuses this computer's key
  if (v >= HEAT_LOCK_V) try { if (heatLocked(await heatRead(url))) return keys.length ? {need:'key', upd:true, err:'Your sheet’s script has a different teacher key from this computer’s. Update your sheet script, then try again.'} : noKey; } catch {}
  return {err:'The sheet didn’t save it. Check your internet connection and try again.'};
}
/*STUDENT-START*/
// The student's side: a short link fetches the page from the teacher's sheet; a full link already holds it
// A class link kept by the EZA Physics site itself (#class=@<id>, no sheet named): the settings come from the site's small API (api/worker.js)
const LINK_API = 'https://website.eza-physics.workers.dev/api/l/';
async function plOpen(h, rootEl){
  const sm = String(h).match(/^@([a-z0-9]{10,24})$/);
  if (sm){ if (rootEl) rootEl.innerHTML = '<main class="pr-card"><p class="m0">Loading your study hub…</p></main>';
    for (let i = 0; i < 3; i++){ try { const ac = new AbortController(), t = setTimeout(() => ac.abort(), 12000), r = await fetch(LINK_API + sm[1], {cache:'no-store', signal:ac.signal}); clearTimeout(t);
      const j = await r.json(); if (j && j.ok && j.d) return j.d; if (r.status === 404) break; } catch {} await new Promise(r => setTimeout(r, 1200)); }
    throw new Error('gone'); }
  const m = String(h).match(/^@([a-z0-9]{8,24})~([\w-]+)(?:~([\w.-]+))?$/); if (!m) return h;
  if (rootEl) rootEl.innerHTML = '<main class="pr-card"><p class="m0">Loading your practice page…</p></main>';
  const url = 'https://script.google.com/' + (m[3] ? 'a/macros/' + m[3] : 'macros') + '/s/' + m[2] + '/exec';
  for (let i = 0; i < 3; i++){ try { const j = await busGet(url, {a:'pl', id:m[1]}); if (j && j.ok && j.d) return j.d; if (j && j.why === 'gone') break; } catch {} await new Promise(r => setTimeout(r, 1200)); }
  throw new Error('gone');
}
/*STUDENT-END*/
const plFixHTML = w => !w ? '' : `<div class="ok-box pp-fix flex flex-wrap items-center gap-2"><span class="flex-1"><b>Or get a short link that fits.</b> ${w.need === 'setup' ? 'EZA Physics keeps the problems in a Google Sheet you own, and the link only names them. Setting up the sheet takes about 5 minutes, once, and it also gives you ratings, mistake reports and live progress.' : w.need === 'update' ? 'Your Google Sheet can keep the problems so the link only names them. Its script needs a 2-minute update first.' : esc(w.err || 'The sheet didn’t answer.')}</span><button class="btn primary sm" data-mi-v="short">${w.need === 'setup' ? 'Set up the sheet' : w.need === 'update' || w.upd ? 'Update the sheet' : 'Try again'}</button></div>`;
const plNote = (len) => `<span class="pp-fit">${ico('check', 15)} Short link: the problems are kept in your Google Sheet, so it fits in Google Classroom however many you pick (${len.toLocaleString()} characters).</span>`;
// What to tell the teacher when a link is over that limit
const gcFitNote = len => `<span class="pp-fit">${ico('check', 15)} ${len.toLocaleString()} characters. Fits in Google Classroom, which takes links up to 2,024.</span>`;
const gcLongNote = (len, own) => { const mine = own.filter(x => !x.edited).length, ed = own.length - mine, list = own.slice().sort((a, b) => b.n - a.n);
  return `<div class="warn-box pp-long"><b>Too long for Google Classroom.</b> This link is ${len.toLocaleString()} characters, and Classroom only takes links up to 2,024, so it shows an error when you attach it. ${own.length ? `Problems that come with EZA Physics take almost no room. ${[mine ? `${mine} of your own problem${mine === 1 ? '' : 's'}` : '', ed ? `${ed} you edited` : ''].filter(Boolean).join(' and ')} take the most room, diagrams especially. ` : ''}Take some problems out or split them into two pages, or share the file below instead. The link still works by email or on a website.${own.length ? `<details class="pp-long-list"><summary>Which problems take the most room</summary><ul>${list.slice(0, 40).map(q => `<li>${esc(q.title || 'Untitled question')} <span class="help">${q.edited ? 'edited' : 'your own'}</span></li>`).join('')}${list.length > 40 ? `<li>and ${list.length - 40} more</li>` : ''}</ul></details>` : ''}</div>`; };
const PP_KINDS = [['numerical', 'Calculations'], ['choice', 'Multiple choice'], ['true-false', 'True or false'], ['fill-blank', 'Fill in the blank'], ['ranking', 'Ranking'], ['matching', 'Matching'], ['label-diagram', 'Label a diagram'], ['short-answer', 'Short answer']];
const ppKind = q => q.type === 'multiple-choice' || q.type === 'multi-select' ? 'choice' : q.type;
/*STUDENT-START*/
// What a problem needs on the practice page, with any drawing copied in. Left out: what students never see there (rubric, work boxes and spaces,
// points, print layout, standards, heat and class levels) and bookkeeping. So changing any of those doesn't make a built-in problem count as edited.
const PRAC_SKIP = ['rubric', 'boxKey', 'boxes', 'from', 'importedFrom', 'family', 'retired', 'draft', 'stats', 'usedIn', 'favorite', 'heatLock', 'points', 'fillPage', 'cols', 'standards', 'chapters', 'level', 'courseLevels', 'aiMade'];
function practiceClean(q){ const c = clone(q); PRAC_SKIP.forEach(k => delete c[k]); if (Array.isArray(c.parts)) c.parts.forEach(p => { if (p && typeof p === 'object'){ delete p.points; delete p.space; } }); if (c.image && c.image.mode === 'drawing' && c.image.drawId && typeof DRAW_LIB !== 'undefined' && DRAW_LIB[c.image.drawId]){ c.image.drawing = clone(DRAW_LIB[c.image.drawId]); delete c.image.drawId; } if (c.image && c.image.drawing && typeof c.image.drawing === 'object') ['id', 'name', 'unit', 'created', 'updated'].forEach(k => delete c.image.drawing[k]); return c; }
// Short links: a problem that comes with PhysGen and hasn't been changed travels by its name only, because every copy of the site already has it.
// The teacher's own problems and edited ones still travel in full. canonJSON (features.js) sorts keys, so field order never matters.
// pracCatalog: every problem that comes with PhysGen, by id, as it lands in a teacher's bank (sample, library and draft problems)
let PRAC_CAT = null;
function pracCatalog(){
  if (PRAC_CAT) return PRAC_CAT; const m = new Map();
  const add = raw => { if (!raw || raw.id == null || m.has(String(raw.id))) return; const c = Object.assign({}, raw); delete c.tbKey; m.set(String(raw.id), c); };
  try { sampleBank().forEach(add); } catch {}
  try { if (typeof textbookQuestions === 'function') textbookQuestions().forEach(add); } catch {}
  try { if (typeof draftLibrary === 'function') Object.keys(draftLibrary()).forEach(c => draftsFor(c).forEach(add)); } catch {}
  return PRAC_CAT = m;
}
// What a student would see of a problem, as one string, so a bank copy can be checked against the built-in one
const pracSig = q => canonJSON(practiceClean(normalizeQuestion(clone(q))));
const PRAC_SIG = new Map();
function pracUnchanged(q){
  const raw = pracCatalog().get(String(q.id)); if (!raw) return false;
  try { if (!PRAC_SIG.has(q.id)) PRAC_SIG.set(q.id, pracSig(raw)); return PRAC_SIG.get(q.id) === pracSig(q); } catch { return false; }
}
// In a link, a built-in problem is a 0 in items plus a 6-character code in r (FNV-1a hash of its id, in base 36), which keeps a whole unit
// under Google Classroom's 2,024-character limit for links. Codes that two built-in problems share are left out, and those go by id instead.
const pracCode = id => { let h = 0x811c9dc5; for (let i = 0; i < id.length; i++){ h ^= id.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return (h % 2176782336).toString(36).padStart(6, '0'); };
let PRAC_CODES = null;
function pracCodes(){
  if (PRAC_CODES) return PRAC_CODES; const m = new Map(), dup = new Set();
  pracCatalog().forEach((raw, id) => { const c = pracCode(id); if (m.has(c)) dup.add(c); else m.set(c, id); });
  dup.forEach(c => m.delete(c)); return PRAC_CODES = m;
}
// On the student's side: turn codes and names back into the full problems. A problem this copy of PhysGen doesn't have is left out.
// keep: a problem it can't find stays as null, so the positions still match (the class link's topics name problems by position)
function practiceResolve(d, keep){
  const items = d.items || [], r = String(d.r || ''); if (!items.some(x => typeof x === 'string' || x === 0 || (pracObj(x) && pracObj(x['~'])))) return items;
  const m = pracCatalog(), get = id => id != null && m.has(id) ? practiceClean(normalizeQuestion(clone(m.get(id)))) : null; let k = 0;
  const next = () => pracCodes().get(r.slice(6 * k, 6 * ++k));
  return items.map(x => { if (x === 0) return get(next()); if (typeof x === 'string') return get(x);
    if (pracObj(x) && pracObj(x['~'])){ const b = get(x.b != null ? String(x.b) : next()); return b ? clone(pracPatch(b, x['~'])) : null; }
    return x; }).filter(x => keep || x);
}
// An edited built-in problem travels as just its changes from the built-in one. pracDiff(a, b) is the patch that turns a into b and
// pracPatch(a, p) applies it. A patch is a plain value to put in place, [] to remove the field, [v] to put an object or list v in place,
// [at, cut, text, check] to change part of a long text (check is a hash of the old text, so a built-in text that changed later is left
// alone), or an object that changes field by field (a list of the same length by position). A list whose pieces all have an id (a
// diagram's shapes and arrows) is patched by id: {'-':[ids taken out]} or {$:[ids in their new order, or a new piece in full]}, plus id:patch.
const pracObj = v => v !== null && typeof v === 'object';
const pracById = a => Array.isArray(a) && a.length > 0 && a.every(x => pracObj(x) && typeof x.id === 'string') && new Set(a.map(x => x.id)).size === a.length;
const pracH = t => pracCode(String(t)).slice(0, 4);
function pracSplice(a, b){
  const m = Math.min(a.length, b.length); let p = 0, s = 0;
  while (p < m && a[p] === b[p]) p++;
  if (p > 0 && /[\ud800-\udbff]/.test(a[p - 1])) p--;
  while (s < m - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  if (s > 0 && /[\udc00-\udfff]/.test(a[a.length - s])) s--;
  return [p, a.length - p - s, b.slice(p, b.length - s), pracH(a)];
}
function pracDiff(a, b){
  if (canonJSON(a) === canonJSON(b)) return undefined;
  if (!pracObj(b)){
    if (typeof a === 'string' && typeof b === 'string' && a.length > 24){ const sp = pracSplice(a, b); if (JSON.stringify(sp).length < JSON.stringify(b).length) return sp; }
    return b;
  }
  if (pracById(a) && pracById(b)){
    const A = new Map(a.map(x => [x.id, x])), ids = b.map(x => x.id), p = {};
    if (ids.every(x => A.has(x)) && a.map(x => x.id).filter(x => ids.includes(x)).join('\u0001') === ids.join('\u0001')) p['-'] = a.map(x => x.id).filter(x => !ids.includes(x));
    else p.$ = b.map(x => A.has(x.id) ? x.id : x);
    b.forEach(x => { if (A.has(x.id)){ const d = pracDiff(A.get(x.id), x); if (d !== undefined) p[x.id] = d; } });
    return JSON.stringify(p).length < JSON.stringify(b).length + 2 ? p : [b];
  }
  if (pracObj(a) && Array.isArray(a) === Array.isArray(b) && (!Array.isArray(a) || a.length === b.length)){
    const p = {}; new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => { if (b[k] === undefined){ if (a[k] !== undefined) p[k] = []; return; } const d = pracDiff(a[k], b[k]); if (d !== undefined) p[k] = d; });
    return p;
  }
  return [b];
}
function pracPatch(a, p){
  if (!pracObj(p)) return p;
  if (Array.isArray(p)){
    if (!p.length) return undefined;
    if (p.length === 4 && typeof p[0] === 'number' && typeof p[1] === 'number' && typeof p[2] === 'string') return typeof a === 'string' && pracH(a) === p[3] ? a.slice(0, p[0]) + p[2] + a.slice(p[0] + p[1]) : a;
    return clone(p[0]);
  }
  if (Array.isArray(a) && (Array.isArray(p.$) || Array.isArray(p['-']))){
    const A = new Map(a.filter(pracObj).map(x => [x.id, x])), order = Array.isArray(p.$) ? p.$ : a.filter(x => pracObj(x) && !p['-'].includes(x.id)).map(x => x.id);
    return order.map(x => typeof x === 'string' ? (A.has(x) ? (p[x] !== undefined ? pracPatch(A.get(x), p[x]) : A.get(x)) : undefined) : clone(x)).filter(x => x !== undefined);
  }
  const out = Array.isArray(a) ? a.slice() : Object.assign({}, pracObj(a) ? a : {});
  Object.keys(p).forEach(k => { const v = pracPatch(pracObj(a) ? a[k] : undefined, p[k]); if (v === undefined) delete out[k]; else out[k] = v; });
  return out;
}
const PRAC_BASE = new Map(), pracBase = id => { if (!PRAC_BASE.has(id)) PRAC_BASE.set(id, practiceClean(normalizeQuestion(clone(pracCatalog().get(id))))); return PRAC_BASE.get(id); };
/*STUDENT-END*/
// Settings the practice page already assumes are left out of a link (it fills them back in)
const PRAC_OPT_DEF = {attempts:3, reveal:'auto', revealAfter:3, hints:'button', hintCost:true, example:true, exampleAfter:2, skip:true, order:'random'};
// "1, 2, 4, 6" or "Period 1; Period 2" or "Block A, Block B" → a clean list of class periods
// Class periods in number order (1, 2, 4, 6, 7, then any named ones), whatever order they were typed or which course they take
function perNumCmp(a, b){ const n = x => { const m = String(x).match(/\d+/); return m ? +m[0] : 1e9; }; return n(a) - n(b) || String(a).localeCompare(String(b), undefined, {numeric:true, sensitivity:'base'}); }
const ppPers = v => [...new Set((Array.isArray(v) ? v : String(v || '').split(/[,;\n]+/)).map(x => String(x).trim().replace(/^(period|per\.?|p)\s*(?=\d)/i, '').trim().slice(0, 24)).filter(Boolean))].slice(0, 20);
function pracSlim(d){
  const o = Object.assign({}, d);
  ['mastery', 'mode', 'level', 'rt', 'assign'].forEach(k => { if (!o[k]) delete o[k]; });
  if (o.group !== false) delete o.group;
  if (pracObj(o.opts)){ const x = {}; Object.keys(o.opts).forEach(k => { if (PRAC_OPT_DEF[k] !== o.opts[k]) x[k] = o.opts[k]; }); o.opts = x; }
  if (pracObj(o.preview)){ const x = {}; if (o.preview.font && o.preview.font !== 'Crimson Pro') x.font = o.preview.font; if (o.preview.accent && o.preview.accent !== 'cobalt') x.accent = o.preview.accent; if (Object.keys(x).length) o.preview = x; else delete o.preview; }
  if (pracObj(o.assign)){ const a = Object.assign({}, o.assign); ['firstTry', 'due', 'course'].forEach(k => { if (!a[k]) delete a[k]; }); o.assign = a; }
  const m = typeof o.rt === 'string' && o.rt.match(/^https:\/\/script\.google\.com\/macros\/s\/([\w-]+)\/exec$/); if (m) o.rt = '~' + m[1]; // the ratings sheet's address, without the parts every one has
  return o;
}
// The practice page's data. For a link (o.forLink): unchanged built-in problems go as codes, edited ones as their changes, and o.big
// lists the problems that take real room (the teacher's own and edited ones) for the too-long note.
// The equation sheet blocks a practice page offers, picked from its questions' topics (AP courses get their own sheet)
function pracRefKeys(qs, lv){
  const LV = lv ? levelOf({courseLevel:lv, levelSet:S.config.levelSet}) : levelOf(S.config), ap = LV && LV.sheet === 'ap' && COURSES[LV.key] && COURSES[LV.key].sheet; if (ap) return ap.slice();
  const t = qs.map(q => `${q.topic || ''} ${q.unit || ''}`).join(' ').toLowerCase(), k = ['constants'];
  [[/kinemat|motion|projectile|free fall|velocity|accelerat/, 'kinematics'], [/force|dynamic|newton|friction|incline/, 'forces'], [/energy|work|power/, 'energy'], [/momentum|impulse|collision/, 'momentum'], [/circuit|current|ohm|resist|wave|sound/, 'circuits'], [/rotat|torque|electro|charge|coulomb|gravit|orbit|circular/, 'rotation']].forEach(([re, key]) => { if (re.test(t)) k.push(key); });
  return k.length > 1 ? k : k.concat(['kinematics', 'forces', 'energy']);
}
// The equation sheet a practice set carries: block keys that fit its topics, and each course's own sheet
// (rs), with the period to course map (pc) and the set's own course (rd), so each student sees their course's sheet.
function pracRefData(qs, o){
  const out = {rk:pracRefKeys(qs, o.level)}; if (typeof courseRefData !== 'function') return out;
  const pcAll = (S.meta && S.meta.perCourse) || {}, pc = {}, rs = {};
  (Array.isArray(o.per) ? o.per : []).forEach(p => { const k = pcAll['Period ' + p] || pcAll[p]; if (k){ pc[p] = k; rs[k] = 1; } });
  const lv = o.level && (COURSES[o.level] || o.level === 'ap') ? o.level : ''; if (lv) rs[lv] = 1;
  if (!Object.keys(rs).length) return out;
  Object.keys(rs).forEach(k => { rs[k] = courseRefData(k); });
  return Object.assign(out, {rs}, Object.keys(pc).length ? {pc} : {}, lv ? {rd:lv} : {});
}
function practiceData(qs, o){
  let refs = ''; const big = [];
  const items = qs.filter(q => qPrac(q) && PRACTICE_TYPES.includes(q.type)).map(q => {
    const id = String(q.id), code = pracCode(id), coded = pracCodes().get(code) === id, inBank = () => { (o.bank = o.bank || new Set()).add(bankSlug(pracCatalog().get(id).topic)); };
    if (o.forLink && pracUnchanged(q)){ inBank(); if (coded){ refs += code; return 0; } return id; }
    const c = practiceClean(q), bigImg = x => { if (o.forLink && !o.keepImg && x.image && /^data:/.test(x.image.src || '') && x.image.src.length > 40000){ x.image = {mode:'none', src:''}; o.dropped = (o.dropped || 0) + 1; } return x; };
    bigImg(c);
    if (o.forLink && pracCatalog().has(id)){
      try { const a = pracBase(id), b = bigImg(practiceClean(normalizeQuestion(clone(q)))), d = pracDiff(a, b), n = d === undefined ? 0 : JSON.stringify(d).length;
        if (d !== undefined && n < JSON.stringify(c).length && canonJSON(pracPatch(a, d)) === canonJSON(b)){ big.push({title:q.title, edited:true, n}); inBank(); if (coded){ refs += code; return {'~':d}; } return {'~':d, b:id}; } } catch {}
    }
    if (o.forLink) big.push({title:q.title, edited:pracCatalog().has(id), n:JSON.stringify(c).length});
    return c;
  });
  if (o.forLink) o.big = big;
  const d = {v:1, g:S.config.g === 'asis' ? '' : S.config.g, id:o.id, title:o.title, mastery:o.mastery, mode:o.mode || '', level:o.level || '', assign:o.assign || null, group:o.group !== false, opts:o.opts || null, rt:o.rt || '', ...(o.rt && o.rate === false ? {rate:false} : {}), ...(o.flag === false ? {flag:false} : {}), ...(o.rt && o.live ? {live:true} : {}), ...(o.rt && o.live && Array.isArray(o.per) && o.per.length ? {per:o.per} : {}), preview:{font:(S.config.preview || {}).font, accent:(S.config.preview || {}).accent}, items, ...(refs ? {r:refs} : {}), ...(SYM_STY ? {sy:SYM_STY} : {}), ...(o.pts ? {pts:o.pts} : {}), ...((o.opts || {}).eqs === false ? {} : pracRefData(qs, o)), ...((o.opts || {}).cx === false || typeof pracConceptData !== 'function' ? {} : pracConceptData(qs, !o.forLink))};
  return o.forLink ? pracSlim(d) : d;
}
/*STUDENT-START*/
async function packPractice(obj){
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  const cs = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const buf = new Uint8Array(await new Response(cs).arrayBuffer());
  let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function unpackPractice(s){
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  const ds = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return JSON.parse(await new Response(ds).text());
}
/*STUDENT-END*/
function practiceFileHTML(data){
  const all = [...document.scripts].map(s => s.textContent).find(t => t.includes('/*CORE-START*/')) || '';
  const core = all.slice(all.indexOf('/*CORE-START*/'), all.indexOf('/*CORE-END*/') + 12);
  // everything practiceRun needs from this file besides itself: the certificate code, help ladder and mistake-type helpers
  const hs = [...document.scripts].map(s => s.textContent).find(t => t.includes('/*PRAC-HELPERS-START*/')) || '';
  const helpers = hs.slice(hs.indexOf('/*PRAC-HELPERS-START*/'), hs.indexOf('/*PRAC-HELPERS-END*/') + 20);
  const fonts = [...document.querySelectorAll('link[href*="fonts.googleapis"]')].map(l => l.outerHTML).join('');
  const css = [...document.querySelectorAll('style')].filter(s => s.id !== 'page-style').map(s => s.textContent).join('\n');
  const safe = t => t.replace(/<\/script/gi, '<\\/script');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(data.title)}</title>${fonts}<style>${css}\n${PRACTICE_CSS}</style></head><body class="pr-body"><div id="pr-root"></div><script>${safe(core)}\n${safe(helpers)}\n${safe(practiceRun.toString())}\npracticeRun(${safe(JSON.stringify(data))}, document.getElementById('pr-root'));<\/script></body></html>`;
}
function siteURL(){
  const h = location.href.split('#')[0];
  if (/^https?:/.test(h) && !/claude\.(ai|site)|claudeusercontent|anthropic/.test(location.hostname)) return h;
  return S.meta.siteUrl || 'https://website.eza-physics.workers.dev/physgen/';
}
async function practiceDialog(units, edit){
  if (S.dirty) regen();
  edit = edit || null;
  const sets = S.meta.practiceSets || [], savedQs = edit ? (edit.ids || []).map(id => S.bank.find(q => q.id === id)).filter(Boolean) : [], lostN = edit ? (edit.ids || []).length - savedQs.length : 0;
  const dayOf = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString(undefined, {month:'short', day:'numeric'}); };
  const onDoc = [...new Set((S.gen[0] ? S.gen[0].sections.flatMap(s => s.items.map(it => it.id)) : []))].map(id => S.bank.find(q => q.id === id)).filter(Boolean);
  const pre = new Set(units && units.length ? units : []), useDoc = onDoc.length > 0 && (!pre.size || onDoc.every(q => pre.has(q.topic || 'General')));
  const topicsAll = unitsOf(S.bank.filter(q => !q.retired && qPrac(q) && PRACTICE_TYPES.includes(q.type)));
  const F2 = (l, x) => `<label class="fld"><span class="fld-l">${l}</span>${x}</label>`;
  // the course the page is for: the course picked on Home, else the one teaching its unit
  const crs = myCourses().length, ppLv = courseFor(units) || S.config.courseLevel || '';
  // the problems in the set: what the source and kinds give, minus the ones taken out, plus the ones added from anywhere in the bank
  const PP = {base:[], removed:new Set(), added:[], final:[], noUnits:false, pick:''};
  let mainRun = null;
  // The unit picker: units in the teacher's courses first, then other built-in units, then units the teacher made
  const pracPool = S.bank.filter(q => !q.retired && qPrac(q) && PRACTICE_TYPES.includes(q.type));
  const uCnt = t => S.bank.filter(q => !q.retired && (q.topic || 'General') === t && PRACTICE_TYPES.includes(q.type)).length;
  const uMine = t => !MY_UNITS.size || MY_UNITS.has(t);
  const uGroups = [[MY_UNITS.size ? 'Your courses' : 'Units', topicsAll.filter(t => UNIT_ORDER.includes(t) && uMine(t))], ['Other courses', topicsAll.filter(t => UNIT_ORDER.includes(t) && !uMine(t))], ['Your own units', topicsAll.filter(t => !UNIT_ORDER.includes(t))]].filter(g => g[1].length);
  const srcCard = (v, t, s, on, dis) => `<label class="pp2-src${dis ? ' dis' : ''}"><input type="radio" name="pp-src" value="${v}"${on ? ' checked' : ''}${dis ? ' disabled' : ''}><span class="pp2-src-t"><b>${t}</b><span class="help">${s}</span></span></label>`;
  const row = (id, t, h, on) => `<label class="pp2-row"><input type="checkbox" id="${id}"${on ? ' checked' : ''}><span><b>${t}</b>${h ? `<span class="help">${h}</span>` : ''}</span></label>`;
  const sec = (id, n, t, s, inner) => `<section class="pp2-sec" id="${id}" aria-labelledby="${id}-h"><header class="pp2-sh"><span class="pp2-num" aria-hidden="true">${n}</span><div><h4 id="${id}-h">${t}</h4><p class="help m-0">${s}</p></div></header>${inner}</section>`;
  const docN = onDoc.filter(q => PRACTICE_TYPES.includes(q.type)).length;
  const r = await modal({title:edit ? 'Edit practice page' : 'Student practice page', wide:true, body:`<div class="pp2">
    <nav class="pp2-nav" aria-label="Sections of this page">
      ${[['pp-s-q', 'Problems'], ['pp-s-c', 'Course'], ['pp-s-e', 'On each problem'], ['pp-s-f', 'How students finish'], ['pp-s-g', 'Groups and live progress']].map(([id, l], i) => `<button type="button" class="pp2-nv${i ? '' : ' on'}" data-go="${id}"><span class="pp2-num" aria-hidden="true">${i + 1}</span><span class="pp2-nv-t"><b>${l}</b><span class="pp2-nv-s" data-ns="${id}"></span></span></button>`).join('')}
    </nav>
    <div class="pp2-main">
    <div class="pp2-top">
      <p class="help m-0">Students open the page on any device with no login and study on their own or with a group. Each problem gets new numbers and is checked right away. Progress stays on the student’s device.</p>
      ${sets.length ? `<div class="pp-from">${F2('Your practice pages', `<select class="inp" id="pp-from"><option value="">Make a new one</option>${sets.map(x => `<option value="${esc(x.sid)}"${edit && edit.sid === x.sid ? ' selected' : ''}>${esc(x.title)}${x.level && levelOf({courseLevel:x.level}) ? ' · ' + esc(levelOf({courseLevel:x.level, levelSet:S.config.levelSet}).name) : ''} · ${(x.ids || []).length} problem${(x.ids || []).length === 1 ? '' : 's'} · ${esc(dayOf(x.updated || x.made))}</option>`).join('')}</select>`)}<p class="help m-0">${edit ? `You’re editing “${esc(edit.title)}”. Add or remove problems or change settings, then update it to get a new link. Students who open the new link keep their progress.${lostN ? ` ${lostN} of its problem${lostN === 1 ? ' is' : 's are'} no longer in your bank.` : ''}` : 'Pick one you made before to add or remove problems, change its settings, or delete it.'}</p>${edit ? `<div><button type="button" class="btn sm danger" id="pp-del">Delete “${esc(edit.title)}”…</button></div>` : ''}</div>` : ''}
      ${F2('Title', `<input class="inp pp2-title" id="pp-title" value="${esc(edit ? edit.title : 'Practice: ' + (useDoc || !pre.size ? (S.config.title || 'Physics') : [...pre].join(' and ')))}">`)}
    </div>
    ${sec('pp-s-q', 1, 'Problems', 'Where the problems come from, and which ones are in the set.', `
      <div class="pp2-srcs" role="radiogroup" aria-label="Where the problems come from">
        ${edit ? srcCard('saved', 'Problems already on this page', `${savedQs.length} problem${savedQs.length === 1 ? '' : 's'} on “${esc(edit.title)}”`, true, false) : ''}
        ${srcCard('doc', 'Questions on this test', onDoc.length ? `${docN} from “${esc(S.config.title || 'this test')}”` : 'Make a test first', !edit && useDoc, !onDoc.length)}
        ${srcCard('units', 'Whole units', 'Pick units, then narrow by topic', !edit && !useDoc, false)}
      </div>
      <div class="pp2-units" id="pp-units">
        <div class="pp2-uh"><input class="inp" type="search" id="pp-uf" autocomplete="off" spellcheck="false" placeholder="Find a unit" aria-label="Find a unit"><span class="help" id="pp-usum" role="status"></span><button type="button" class="btn sm" id="pp-uclr">Clear</button></div>
        <div class="pp2-ugrid" role="group" aria-label="Units">${uGroups.map(([g, ts]) => `<div class="pp2-ug" role="presentation">${uGroups.length > 1 ? `<span class="pp2-ugh">${g}</span>` : ''}${ts.map(t => `<label class="pp2-u" data-un="${esc(t.toLowerCase())}"><input type="checkbox" class="pp-t" value="${esc(t)}"${pre.has(t) ? ' checked' : ''}><span class="pp2-un">${esc(t)}</span><span class="pp2-uc">${uCnt(t)}</span></label>`).join('')}</div>`).join('')}<p class="help pp2-unone" hidden>No units match.</p></div>
        <div class="pp2-tps" id="pp-tps">${topicsAll.map(t => { const h = lessonPickHTML(t, pracPool, 'pp-t'); return h ? `<div class="pp2-tp" data-tpu="${esc(t)}" hidden><div class="pp2-tph"><b>${esc(t)}</b><span class="help" data-tpn></span><button type="button" class="btn sm" data-tpall>All topics</button></div>${h}</div>` : ''; }).join('')}</div>
      </div>
      <div class="pp-kinds"><span class="fld-l">Kinds of questions</span><div class="pp2-chips">${PP_KINDS.map(([k, l]) => `<label class="tog"><input type="checkbox" class="pp-k" value="${k}" checked><span>${l} <span class="help" data-kc="${k}"></span></span></label>`).join('')}</div></div>
      <div class="pp-pick"><div class="pp-pick-h"><span class="fld-l">Problems in the set</span><span class="help" id="pp-kn" role="status"></span><span class="pp-pick-a"><button type="button" class="btn sm" id="pp-all">Include all</button></span></div>
      <input class="inp" type="search" id="pp-find" autocomplete="off" spellcheck="false" placeholder="Search to find or add a problem" aria-label="Find a problem in the set, or search your whole bank to add one">
      <div class="pp-list" id="pp-list" aria-label="Problems in the set"></div></div>
      <p class="help m-0">Calculation, multiple-choice, true/false and fill-in questions are included. Matching, ranking, labeling and short answer stay on paper.</p>`)}
    ${sec('pp-s-c', 2, 'Course', 'Which hints and parts students see.', `<div class="pp2-grid2">${F2(crs ? 'Course' : 'Class level', `<select class="inp" id="pp-l">${COURSE_LEVELS.map(([k]) => `<option value="${k}"${ppLv === k ? ' selected' : ''}>${esc(crs ? COURSES[k].name : (levelOf({courseLevel:k, levelSet:S.config.levelSet}) || {}).name)}</option>`).join('')}<option value=""${ppLv ? '' : ' selected'}>${crs ? 'No course (every part)' : 'Standard'}</option></select>`)}<div class="pp2-cside">${crs > 1 ? '<span class="help">A link is for one course. Make one page for each course.</span>' : ''}<button type="button" class="btn sm" id="pp-lvc">Compare ${esc(lvlWords('and'))}…</button></div></div>`)}
    ${sec('pp-s-e', 3, 'On each problem', 'Attempts, hints, answers and the help students can open.', `
      <div class="pp2-grid3">
        ${F2('Attempts', `<select class="inp" id="pp-att">${[[1, '1 try'], [2, '2 tries'], [3, '3 tries'], [4, '4 tries'], [5, '5 tries'], [0, 'Unlimited']].map(([v, l]) => `<option value="${v}"${v === 3 ? ' selected' : ''}>${l}</option>`).join('')}</select>`)}
        ${F2('Hints', `<select class="inp" id="pp-hint"><option value="button">A “Show a hint” button</option><option value="after1">Offered after the first miss</option><option value="off">No hints</option></select>`)}
        ${F2('Problem order', `<select class="inp" id="pp-ord"><option value="random">Random</option><option value="seq">In order</option></select>`)}
      </div>
      <details class="dn-more pp2-more"><summary>More: worked example, showing the answer, copying, skips, and help students can open</summary><div class="grid gap-3 pt-2"><div class="pp2-grid3">
        ${F2('Worked example', `<select class="inp" id="pp-ex"><option value="1">After 1 miss</option><option value="2" selected>After 2 misses</option><option value="3">After 3 misses</option><option value="0">Never</option></select>`)}
        ${F2('Show the answer', `<select class="inp" id="pp-rev"><option value="auto">When attempts run out</option><option value="button">Also a button after misses</option><option value="never">Never (unlimited attempts only)</option></select>`)}
        ${F2('Reveal button after', `<select class="inp" id="pp-reva"><option value="1">1 miss</option><option value="2">2 misses</option><option value="3" selected>3 misses</option><option value="5">5 misses</option></select>`)}
        ${F2('Copying a problem', `<select class="inp" id="pp-ai" title="What happens when a student copies a problem, for example to paste it into an AI chatbot"><option value="decoy" selected>Copies get different numbers</option><option value="block">Blocked</option><option value="off">Allowed</option></select>`)}
        ${F2('Skips allowed', `<select class="inp" id="pp-skip" title="How many problems a student can skip without solving them">${[[-1, 'Unlimited'], [0, 'None'], [1, '1 skip'], [2, '2 skips'], [3, '3 skips'], [5, '5 skips'], [10, '10 skips']].map(([v, l]) => `<option value="${v}"${v === 3 ? ' selected' : ''}>${l}</option>`).join('')}</select>`)}
      </div>
      <p class="help m-0 pp2-note" id="pp-exp-note"></p>
      <div class="pp2-rows">
        ${row('pp-hc', 'Using a hint gives up first-try credit', '', true)}
        ${row('pp-eqst', 'Students can check their equation before the number', '', true)}
        ${row('pp-lad', 'Step-by-step help on calculations', 'Instead of the hint and the worked example: pick the unknown, list the givens, pick the big idea, check an equation, check a middle number, then a worked example with other numbers. In an assignment, steps 1–4 are free and step 5 on gives up first-try credit. Otherwise only the worked example (step 6) does.', false)}
        ${row('pp-redo', 'A missed problem comes back until it’s right twice', '', false)}
        ${row('pp-eqs', 'Students can open an equation sheet', 'Each period sees its course’s sheet.', true)}
        ${row('pp-cx', 'Students can open concept notes', 'A short explainer for each problem’s topic. Edit them from a question’s Videos and concept notes card.', true)}
        ${row('pp-vids', 'Show the videos you added to problems', '', true)}
      </div></div></details>`)}
    ${sec('pp-s-f', 4, 'How students finish', 'An assignment with a work report, or a practice set.', `
      <div class="pp2-srcs pp2-kinds2" role="radiogroup" aria-label="How students finish">
        <label class="pp2-src"><input type="radio" name="pp-kind" value="cert" id="pp-on" checked><span class="pp2-src-t"><b>Assignment with a work report</b><span class="help">Students type their name and print (or save as PDF) a report of their work to turn in. It has a code you can check. Nothing is sent anywhere.</span></span></label>
        <label class="pp2-src"><input type="radio" name="pp-kind" value="set" id="pp-set"><span class="pp2-src-t"><b>Practice set, no report</b><span class="help"><span class="pp-nn">No name needed.</span> It goes through every problem once. At the end students see how they did and can redo the ones they missed.</span></span></label>
      </div>
      <div class="pp2-grid3 pp-asg-b">
        ${F2('Finished when', `<select class="inp" id="pp-goal"><option value="count">A number of problems are solved</option><option value="all">Every problem is solved</option></select>`)}
        ${F2('Problems to solve', `<input class="inp" type="number" id="pp-n" min="1" max="100" value="10">`)}
        ${F2('Due date (optional)', `<input class="inp" type="date" id="pp-due">`)}
        <label class="tog pp2-span3"><input type="checkbox" id="pp-first"><span>Only count problems right on the first try</span></label>
      </div>`)}
    ${sec('pp-s-g', 5, 'Groups and live progress', 'Study groups, live progress, ratings and mistake reports.', `
      <div class="pp2-rows">
        ${row('pp-grp', 'Let students study in a group, too', 'Students pick “On my own” or “With a group”. Everyone who types the same group code gets the same problems with the same numbers. Group problems don’t count toward a student’s own progress or the work report.', true)}
        ${heatURL() ? row('pp-rt', 'Ask students how spicy each problem felt', 'After each problem they can tap Mild, Medium or Spicy. Ratings go to your ratings sheet with no names attached, and you see them in Data → Ratings.', true) : `<div class="pp2-setup"><span class="help">Connect a ratings sheet to let students rate each problem mild, medium or spicy, with no names attached. It’s a one-time, 3-minute setup.</span><button class="btn sm" type="button" id="pp-heat">Set up the sheet…</button></div>`}
        ${row('pp-fl', 'Let students report a mistake', flagPracticeNote(), true)}
      </div>`)}
    </div></div>`,
    actions:[{label:'Check a work report…', value:'__cc'}].concat([{label:'Cancel', value:null}]).concat(edit ? [{label:'Save as a new page', run:root => { const x = mainRun(root); return x && Object.assign(x, {asNew:true}); }}] : []).concat([{label:edit ? 'Update practice page' : 'Make practice page', kind:'primary', run:mainRun = root => { const src = ($('[name=pp-src]:checked', root) || {}).value; const ts = $$('.pp-t', root).filter(c => c.checked).map(c => c.value);
      const kinds = $$('.pp-k', root).filter(c => c.checked).map(c => c.value);
      const noLsn = src === 'units' ? lessonPickEmpty(lessonPickRead(root, 'pp-t'), ts) : '';
      if (noLsn){ toast(`Pick at least one topic in ${noLsn}`, 'error'); return false; }
      if (!PP.final.length){ toast(src === 'units' && !ts.length && !PP.added.length ? 'Pick at least one unit, or search to add problems' : !kinds.length && !PP.added.length ? 'Pick at least one kind of question' : 'The set has no problems. Include at least one.', 'error'); return false; }
      const on = $('#pp-on', root).checked;
      const ex = +$('#pp-ex', root).value;
      const opts = {attempts:+$('#pp-att', root).value, hints:$('#pp-hint', root).value, hintCost:$('#pp-hc', root).checked, example:ex > 0, exampleAfter:ex || 2, reveal:$('#pp-rev', root).value, revealAfter:+$('#pp-reva', root).value, order:$('#pp-ord', root).value, skips:+$('#pp-skip', root).value, aiGuard:$('#pp-ai', root).value, redo:$('#pp-redo', root).checked, eqStep:$('#pp-eqst', root).checked, eqs:$('#pp-eqs', root).checked, v:2}; if (!$('#pp-cx', root).checked) opts.cx = false; if (!$('#pp-vids', root).checked) opts.vids = false; if ($('#pp-lad', root).checked && opts.hints !== 'off') opts.ladder = true;
      opts.skip = opts.skips !== 0;
      if (opts.reveal === 'never' && opts.attempts > 0) opts.reveal = 'auto';
      const rate = !!($('#pp-rt', root) && $('#pp-rt', root).checked), flag = $('#pp-fl', root).checked, live = false; // student pages send no student data
      const perIn = $('#pp-per', root), per = perIn ? ppPers(perIn.value) : []; if (perIn){ S.meta.periods = per; S.dirty = true; }
      return {opts, src, ts, ids:PP.final.map(q => q.id), rt:rate || flag || live ? heatURL() : '', rate, flag, live, per:live ? per : [], title:$('#pp-title', root).value.trim() || 'Practice', group:$('#pp-grp', root).checked, mastery:0, kinds, mode:on ? '' : 'set', level:$('#pp-l', root).value,
        assign:on ? {goal:$('#pp-goal', root).value, n:Math.max(1, Math.min(100, +$('#pp-n', root).value || 10)), firstTry:$('#pp-first', root).checked, due:$('#pp-due', root).value || '', course:$('#pp-l', root).value ? courseName($('#pp-l', root).value) : '', key:Math.random().toString(36).slice(2, 10)} : null}; }}, {label:'Set up ratings', kind:'hidden', value:'__heat'}, {label:'Edit', kind:'hidden', run:() => ({__edit:PP.pick})}]),
    onOpen:root => { const hb = $('#pp-heat', root); if (hb) hb.onclick = () => { const x = $('.mact .btn.hidden', root); if (x) x.click(); };
      const fromSel = $('#pp-from', root); if (fromSel) fromSel.onchange = () => { PP.pick = fromSel.value; const hs = $$('.mact .btn.hidden', root); hs[hs.length - 1].click(); };
      const delB = $('#pp-del', root); if (delB && edit) delB.onclick = () => { PP.pick = '__del:' + edit.sid; const hs = $$('.mact .btn.hidden', root); hs[hs.length - 1].click(); };
      if (edit){ const o = edit.opts || {}, v = (sel, val) => { const el = $(sel, root); if (el && val != null && [...el.options].some(x => x.value === String(val))) el.value = String(val); };
        v('#pp-l', edit.level || ''); v('#pp-att', o.attempts); v('#pp-hint', o.hints); v('#pp-ex', o.example === false ? 0 : o.exampleAfter); v('#pp-rev', o.reveal); v('#pp-reva', o.revealAfter); v('#pp-ord', o.order); v('#pp-ai', o.aiGuard); v('#pp-skip', o.skips);
        $('#pp-skip', root).dataset.touched = '1'; $('#pp-hc', root).checked = o.hintCost !== false; $('#pp-redo', root).checked = !!o.redo; $('#pp-eqst', root).checked = o.eqStep !== false; $('#pp-eqs', root).checked = o.eqs !== false; $('#pp-cx', root).checked = o.cx !== false; $('#pp-vids', root).checked = o.vids !== false; $('#pp-lad', root).checked = !!o.ladder;
        (edit.mode === 'set' ? $('#pp-set', root) : $('#pp-on', root)).checked = true;
        if (edit.assign){ v('#pp-goal', edit.assign.goal); $('#pp-n', root).value = edit.assign.n || 10; $('#pp-first', root).checked = !!edit.assign.firstTry; $('#pp-due', root).value = edit.assign.due || ''; }
        $('#pp-grp', root).checked = edit.group !== false; if ($('#pp-rt', root)) $('#pp-rt', root).checked = !!edit.rt; $('#pp-fl', root).checked = edit.flag !== false; if ($('#pp-live', root)) $('#pp-live', root).checked = edit.live !== false; if ($('#pp-per', root) && Array.isArray(edit.per) && edit.per.length) $('#pp-per', root).value = edit.per.join(', ');
        if (Array.isArray(edit.kinds) && edit.kinds.length) $$('.pp-k', root).forEach(c => { c.checked = edit.kinds.includes(c.value); }); }
      const sync = () => { const on = $('#pp-on', root).checked; $('.pp-asg-b', root).style.opacity = on ? 1 : .45; $$('.pp-asg-b input, .pp-asg-b select', root).forEach(x => { x.disabled = !on; }); if (on){ const cnt = $('#pp-goal', root).value === 'count'; $('#pp-n', root).disabled = !cnt; $('#pp-first', root).disabled = !cnt; } const lv = $('#pp-live', root), nn = $('.pp-nn', root), pi = $('#pp-per', root), lon = !!(lv && lv.checked), hasPer = lon && !!pi && ppPers(pi.value).length > 0; if (pi){ pi.disabled = !lon; pi.closest('.pp-per-b').classList.toggle('off', !lon); } if (nn) nn.textContent = lon ? (hasPer ? 'Students type their name and pick their class period, because live progress is on (below).' : 'Students type their name, because live progress is on (below).') : 'No name needed.'; }; $('#pp-on', root).onchange = sync; $('#pp-set', root).onchange = sync; $('#pp-goal', root).onchange = sync; if ($('#pp-live', root)) $('#pp-live', root).addEventListener('change', sync); if ($('#pp-per', root)) $('#pp-per', root).addEventListener('input', sync); sync();
      const KIND1 = {numerical:'Calculation', choice:'Multiple choice', 'true-false':'True or false', 'fill-blank':'Fill in the blank', ranking:'Ranking', matching:'Matching', 'label-diagram':'Label a diagram', 'short-answer':'Short answer'};
      const TXT = new Map(), txt = q => { if (!TXT.has(q.id)) TXT.set(q.id, `${q.title || ''} ${q.topic || ''} ${String(q.stem || '').replace(/<[^>]+>/g, ' ')} ${q.chapters || ''} ${q.standards || ''} ${qTopics(q).join(' ')}`.toLowerCase()); return TXT.get(q.id); };
      const meta = q => `${esc(q.topic || 'General')}${qTopics(q).length ? ` · ${esc(qTopics(q).join(', '))}` : ''} · ${KIND1[ppKind(q)] || ''}`, stemL = q => { const t = qStemLine(q); return t ? `<span class="pp-stem" title="${esc(t)}">${esc(t)}</span>` : ''; };
      const ppList = () => { const ids = new Set(PP.base.map(q => q.id)); return PP.base.concat(PP.added.map(id => S.bank.find(q => q.id === id)).filter(q => q && !ids.has(q.id))); };
      const ppCount = () => { const list = ppList(), baseIds = new Set(PP.base.map(q => q.id)); PP.final = list.filter(q => !PP.removed.has(q.id));
        const n = PP.final.length, rm = list.length - n, ad = PP.final.filter(q => !baseIds.has(q.id)).length;
        $('#pp-kn', root).textContent = PP.noUnits && !list.length ? 'Pick at least one unit above, or search to add problems.' : `${n} problem${n === 1 ? '' : 's'}${rm ? ` · ${rm} taken out` : ''}${ad ? ` · ${ad} added` : ''}`; };
      const ppRender = () => {
        { const pa = $("#pp-all", root); if (pa) pa.textContent = PP.removed.size ? "Include all" : "Remove all"; }
        const list = ppList(), words = ($('#pp-find', root).value || '').toLowerCase().split(/\s+/).filter(Boolean), hit = q => words.every(w => txt(q).includes(w));
        const shown = words.length ? list.filter(hit) : list, inIds = new Set(list.map(q => q.id)), baseIds = new Set(PP.base.map(q => q.id));
        const others = words.length ? S.bank.filter(q => !q.retired && qPrac(q) && PRACTICE_TYPES.includes(q.type) && !inIds.has(q.id) && hit(q)).slice(0, 12) : [];
        const row = q => { const on = !PP.removed.has(q.id); return `<label class="pp-row${on ? '' : ' off'}"><input type="checkbox" class="pp-c" value="${esc(q.id)}"${on ? ' checked' : ''}><span class="pp-rt"><b>${esc(q.title || 'Untitled')}</b>${stemL(q)}<span class="help">${meta(q)}</span></span><span class="pp-tags">${baseIds.has(q.id) ? '' : '<span class="chip pp-tag">Added</span>'}${lvlChip(heatOf(q))}</span></label>`; };
        const addRow = q => `<div class="pp-row pp-addrow" data-qpv-id="${esc(q.id)}"><span class="pp-rt"><b>${esc(q.title || 'Untitled')}</b>${stemL(q)}<span class="help">${meta(q)}</span></span><span class="pp-tags">${lvlChip(heatOf(q))}</span><button type="button" class="btn sm" data-add="${esc(q.id)}" aria-label="Add “${esc(q.title || 'this problem')}” to the set">Add</button></div>`;
        $('#pp-list', root).innerHTML = (shown.length ? shown.map(row).join('') : words.length ? (others.length ? '' : `<p class="help pp-none">No problems in your bank match “${esc(words.join(' '))}”.</p>`) : `<p class="help pp-none">${PP.noUnits ? 'Pick a unit above, or search to add problems from anywhere in your bank.' : PP.noLsn ? `Pick at least one lesson in ${esc(PP.noLsn)}.` : 'No problems here match the kinds of questions you picked.'}</p>`)
          + (others.length ? `<div class="pp-else"><span class="fld-l">Elsewhere in your bank</span>${others.map(addRow).join('')}</div>` : '');
        ppCount();
      };
      const kc = () => { const src = ($('[name=pp-src]:checked', root) || {}).value, ts = $$('.pp-t', root).filter(c => c.checked).map(c => c.value);
        const base = src === 'saved' ? savedQs : src === 'doc' ? onDoc : S.bank.filter(q => !q.retired && ts.includes(q.topic || 'General') && lessonPass(q, lessonPickRead(root, 'pp-t'))), on = new Set($$('.pp-k', root).filter(c => c.checked).map(c => c.value));
        PP_KINDS.forEach(([k]) => { const el = $(`[data-kc="${k}"]`, root); if (el) el.textContent = `(${base.filter(q => ppKind(q) === k).length})`; });
        PP.base = base.filter(q => qPrac(q) && PRACTICE_TYPES.includes(q.type) && on.has(ppKind(q))); PP.noUnits = src === 'units' && !ts.length; PP.noLsn = src === 'units' ? lessonPickEmpty(lessonPickRead(root, 'pp-t'), ts) : ''; ppRender(); };
      // the redesigned layout: wide sheet, section rail with live summaries, a unit picker with a search and topic chips, a summary in the footer
      { const mbx = $('.mbox', root); if (mbx) mbx.classList.add('pp2-box'); }
      const act = $('.mact', root); if (act) act.insertAdjacentHTML('afterbegin', '<div class="pp2-foot" id="pp2-foot" role="status" aria-live="polite"></div>');
      const uSync = () => { const src = ($('[name=pp-src]:checked', root) || {}).value, on = $$('.pp-t', root).filter(c => c.checked);
        $('#pp-units', root).hidden = src !== 'units';
        $$('.pp2-tp', root).forEach(d => { d.hidden = !on.some(c => c.value === d.dataset.tpu); const cs = $$('.pp-t-l', d), k = cs.filter(c => c.checked).length; $('[data-tpn]', d).textContent = `${k} of ${cs.length} topics`; $('[data-tpall]', d).textContent = k === cs.length ? 'No topics' : 'All topics'; });
        $('#pp-usum', root).textContent = on.length ? `${on.length} unit${on.length === 1 ? '' : 's'} picked` : 'No units picked'; $('#pp-uclr', root).disabled = !on.length; };
      $$('[name=pp-src], .pp-t, .pp-t-l', root).forEach(x => x.addEventListener('change', uSync));
      $('#pp-uclr', root).onclick = () => { const cs = $$('.pp-t', root).filter(c => c.checked); cs.forEach(c => { c.checked = false; }); if (cs.length) cs[0].dispatchEvent(new Event('change', {bubbles:true})); };
      $('#pp-uf', root).addEventListener('input', e => { const w = e.target.value.toLowerCase().split(/\s+/).filter(Boolean); let any = false;
        $$('.pp2-u', root).forEach(l => { const ok = w.every(x => l.dataset.un.includes(x)); l.hidden = !ok; any = any || ok; });
        $$('.pp2-ug', root).forEach(g => { g.hidden = !$$('.pp2-u', g).some(l => !l.hidden); }); $('.pp2-unone', root).hidden = any; });
      $$('[data-tpall]', root).forEach(b => b.onclick = () => { const cs = $$('.pp-t-l', b.closest('.pp2-tp')), all = cs.every(c => c.checked); cs.forEach(c => { c.checked = !all; }); cs[0].dispatchEvent(new Event('change', {bubbles:true})); });
      uSync();
      const navSum = () => { if (!$('#pp-on', root)) return; const n = PP.final.length, on = $('#pp-on', root).checked, at = +$('#pp-att', root).value, ls = $('#pp-l', root), ln = ls.options[ls.selectedIndex] ? ls.options[ls.selectedIndex].text : '', ck = id => !!($(id, root) && $(id, root).checked);
        const fin = on ? ($('#pp-goal', root).value === 'all' ? 'Work report, solve all' : `Work report, solve ${Math.max(1, Math.min(100, +$('#pp-n', root).value || 10))}`) : 'Practice set';
        const s = {'pp-s-q':`${n} problem${n === 1 ? '' : 's'}`, 'pp-s-c':ln, 'pp-s-e':`${at ? `${at} ${at === 1 ? 'try' : 'tries'}` : 'Unlimited tries'} · ${$('#pp-hint', root).value === 'off' ? 'no hints' : 'hints'}`, 'pp-s-f':fin, 'pp-s-g':[ck('#pp-grp') && 'Groups', ck('#pp-rt') && 'Ratings', ck('#pp-fl') && 'Reports'].filter(Boolean).join(' · ') || 'All off'};
        $$('[data-ns]', root).forEach(x => { x.textContent = s[x.dataset.ns] || ''; });
        $$('.pp-k', root).forEach(c => { const k = $(`[data-kc="${c.value}"]`, root); c.closest('.tog').classList.toggle('zero', !!k && k.textContent === '(0)'); });
        const f = $('#pp2-foot', root); if (f) f.innerHTML = `<b>${n} problem${n === 1 ? '' : 's'}</b><span>${esc(fin)}</span><span>${esc(ln)}</span>`; };
      let nsT = 0; const navSoon = () => { cancelAnimationFrame(nsT); nsT = requestAnimationFrame(navSum); };
      ['change', 'input', 'click'].forEach(ev => root.addEventListener(ev, navSoon));
      const MB = $('.mbody', root), secs = $$('.pp2-sec', root), navB = $$('.pp2-nv', root);
      const spy = () => { const top = MB.getBoundingClientRect().top + 90; let cur = secs[0]; secs.forEach(s => { if (s.getBoundingClientRect().top <= top) cur = s; }); if (MB.scrollTop + MB.clientHeight >= MB.scrollHeight - 4) cur = secs[secs.length - 1]; navB.forEach(b => { const on = b.dataset.go === cur.id; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); };
      MB.addEventListener('scroll', spy, {passive:true});
      navB.forEach(b => b.onclick = () => { const s = $('#' + b.dataset.go, root); MB.scrollTo({top:MB.scrollTop + s.getBoundingClientRect().top - MB.getBoundingClientRect().top - 8, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); });
      $$('[name=pp-src], .pp-t, .pp-t-l, .pp-k', root).forEach(x => x.addEventListener('change', kc)); kc();
      navSum(); spy();
      const LS = $('#pp-list', root);
      qpvAttach(root, LS);
      LS.addEventListener('change', e => { const c = e.target.closest('.pp-c'); if (!c) return; if (c.checked) PP.removed.delete(c.value); else PP.removed.add(c.value); c.closest('.pp-row').classList.toggle('off', !c.checked); ppCount(); });
      LS.addEventListener('click', e => { const b = e.target.closest('[data-add]'); if (!b) return; const id = b.dataset.add; if (!PP.added.includes(id)) PP.added.push(id); PP.removed.delete(id); ppRender();
        const c = [...LS.querySelectorAll('.pp-c')].find(x => x.value === id); if (c){ const rw = c.closest('.pp-row'); rw.classList.add('pp-new'); rw.scrollIntoView({block:'nearest'}); c.focus(); } });
      $('#pp-find', root).addEventListener('input', ppRender);
      $('#pp-lvc', root).onclick = () => lvcOpen({ids:$$('#pp-list .pp-c', root).filter(c => c.checked).map(c => c.value), noun:'practice pages', title:$('#pp-title', root).value || 'Practice page'});
      // one button: Include all while some are left out, Remove all once every one is in
      $('#pp-all', root).onclick = () => { if (PP.removed.size) PP.removed.clear(); else ppList().forEach(q => PP.removed.add(q.id)); ppRender(); };
      const note = () => { const at = +$('#pp-att', root).value, rv = $('#pp-rev', root).value; $('#pp-reva', root).disabled = !(rv === 'button' || (at === 0 && rv !== 'never')); const nv = $('#pp-rev', root).querySelector('[value=never]'); nv.disabled = at > 0; if (at > 0 && rv === 'never') $('#pp-rev', root).value = 'auto';
        const sk = +$('#pp-skip', root).value, ai = $('#pp-ai', root).value, skTxt = (sk < 0 ? ' They can skip as many problems as they like.' : sk === 0 ? ' They can’t skip a problem.' : ` They can skip ${sk} problem${sk === 1 ? '' : 's'} in the whole set.`) + (ai === 'decoy' ? ' If they copy a problem (say, into an AI chatbot), the copy has different numbers, and an answer worked from it is counted on the certificate.' : ai === 'block' ? ' Copying problem text is blocked.' : '');
        $('#pp-exp-note', root).textContent = (at > 0 ? `Students get ${at} ${at === 1 ? 'try' : 'tries'}. After the last one they see the correct answer with the steps and explanation, then go on to a new problem.` : `Students can keep trying until they get it${$('#pp-rev', root).value === 'never' ? '. The answer is never shown' : `, and can show the answer after ${$('#pp-reva', root).value} miss${$('#pp-reva', root).value === '1' ? '' : 'es'}`}.`) + skTxt; };
      ['#pp-att', '#pp-rev', '#pp-reva', '#pp-skip', '#pp-ai'].forEach(s => { $(s, root).addEventListener('change', note); }); note();
      const skSel = $('#pp-skip', root); skSel.addEventListener('change', () => { skSel.dataset.touched = '1'; });
      const skDef = () => { if (skSel.dataset.touched) return; skSel.value = $('#pp-set', root).checked ? '-1' : '3'; note(); };
      $('#pp-on', root).addEventListener('change', skDef); $('#pp-set', root).addEventListener('change', skDef); }});
  if (r === '__cc') return certCheckDialog();
  if (r === '__live') return progGo('');
  if (r === '__heat'){ if (await heatSetupDialog()) return practiceDialog(units, edit); return; }
  if (!r) return;
  if (typeof r.__edit === 'string' && r.__edit.startsWith('__del:')){
    const sid = r.__edit.slice(6), rec = sets.find(x => x.sid === sid); if (!rec) return practiceDialog(units, null);
    const ok = await confirmBox('Delete this practice page?', `“${rec.title}” comes off your list of practice pages. Links you already gave students keep working, because the page lives in the link itself. Any grades or progress you collected stay where they are.`, 'Delete', true);
    if (!ok) return practiceDialog(units, rec);
    S.meta.practiceSets = (S.meta.practiceSets || []).filter(x => x.sid !== sid); saveSoon(); toast(`Deleted “${rec.title}”`, 'success');
    return (S.meta.practiceSets || []).length ? practiceDialog(units, null) : undefined;
  }
  if (r.__edit !== undefined) return practiceDialog(units, sets.find(x => x.sid === r.__edit) || null);
  const qs = (r.ids || []).map(id => S.bank.find(q => q.id === id)).filter(Boolean);
  // updating a page keeps its link id (and assignment key), so students keep their progress on the new link
  const upd = !!edit && !r.asNew, keep = upd && !!edit.linkId && !!edit.assign === !!r.assign;
  if (r.assign && keep && edit.key) r.assign.key = edit.key;
  const o = {rt:r.rt || '', rate:r.rate, flag:r.flag, live:r.live, per:r.live && Array.isArray(r.per) ? r.per : [], opts:r.opts, id:keep ? edit.linkId : hashStr(r.title + '|' + qs.map(q => q.id).join(',') + '|' + (r.assign ? r.assign.key : r.mode || '')), title:r.title, mastery:r.mastery, mode:r.mode, level:r.level, assign:r.assign, group:r.group};
  const now = new Date().toISOString();
  if (r.assign){ const had = keep ? (S.meta.assignments || []).find(x => x.id === o.id) : null;
    if (had) Object.assign(had, {title:r.title, due:r.assign.due});
    else S.meta.assignments = (S.meta.assignments || []).concat([{id:o.id, key:r.assign.key, title:r.title, made:now, due:r.assign.due}]).slice(-200);
    S.dirty = true; }
  const rec = {sid:upd ? edit.sid : uid(), title:r.title, made:upd ? edit.made : now, updated:now, ids:qs.map(q => q.id), kinds:r.kinds, opts:r.opts, mode:r.mode || '', level:r.level || '', group:r.group !== false, rt:!!(r.rt && r.rate), flag:r.flag !== false, live:!!(r.rt && r.live), ...(r.rt && r.live && Array.isArray(r.per) && r.per.length ? {per:r.per} : {}), assign:r.assign ? {goal:r.assign.goal, n:r.assign.n, firstTry:r.assign.firstTry, due:r.assign.due} : null, key:r.assign ? r.assign.key : '', linkId:o.id};
  S.meta.practiceSets = [rec].concat((S.meta.practiceSets || []).filter(x => x.sid !== rec.sid)).slice(0, 40); saveSoon();
  const lo = Object.assign({forLink:true}, o), dataFile = practiceData(qs, o), dataLink = practiceData(qs, lo);
  if (!dataFile.items.length){ toast('None of those questions can be practiced online', 'error'); return; }
  const code = await packPractice(dataLink), base = siteURL(), own = lo.big || []; let link = base ? `${base}#practice=${code}` : '', short = false, shortWhy = null;
  // With a Google Sheet, the link is a short one with a lasting id (rec.pid), so editing the page later keeps the same link:
  // the link already posted opens the new version. Without a sheet (or if it can't save), a full link, as before.
  const pid = upd && edit.pid ? edit.pid : plNewId(), hadPid = upd && !!edit.pid;
  if (heatURL() || link.length > GC_MAX || lo.dropped){ toast(hadPid ? 'Updating your page…' : 'Making a short link through your Google Sheet…'); const big = await packPractice(practiceData(qs, Object.assign({forLink:true, keepImg:true}, o))), s = await plShort(big, r.title, pid); if (s.link){ link = s.link; short = true; rec.pid = pid; } else if (link.length > GC_MAX || lo.dropped) shortWhy = s; }
  const same = short && hadPid;
  // the page remembers its link (when it is short enough to keep), so a lesson plan can hand it out again
  const keepLink = () => { rec.link = link && link.length <= 6000 ? link : ''; saveSoon(); }; keepLink();
  const fname = r.title.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 50) + '.html';
  await modal({title:upd ? 'Your practice page is updated' : 'Your practice page is ready', wide:true, body:`<div class="grid gap-3">
    ${same ? `<div class="ok-box"><b>No new link needed.</b> The link you already posted now opens the updated page. ${keep ? 'Students who already started keep their progress.' : 'You switched between an assignment and a practice set, so students start fresh.'} Students with the page open see the change the next time they open the link.</div>`
      : upd ? `<div class="ok-box"><b>Post this new link in place of the old one.</b> ${keep ? 'Students who already started keep their progress when they open it.' : 'You switched between an assignment and a practice set, so students start fresh on the new link.'} The old link still works, with the old problems.${short ? ' From now on, editing this page keeps this link.' : ''} You can edit this page again any time from <b>Your practice pages</b>.</div>`
      : short && !shortWhy ? '<p class="m-0 help">To change this page later, open <b>Student practice page</b> and pick it under <b>Your practice pages</b>. The same link then opens the new version, so you never post it again.</p>' : ''}
    ${r.mode === 'set' ? `<div class="ok-box"><b>Practice set, no report:</b> students go through all ${dataFile.items.length} problems once, can stop any time, ${+r.opts.skips < 0 ? 'can skip as many as they like' : +r.opts.skips === 0 ? 'can’t skip a problem' : `can skip ${+r.opts.skips} problem${+r.opts.skips === 1 ? '' : 's'}`}, and see how they did at the end, with a button to redo the ones they missed.</div>` : ''}
    ${r.assign ? `<div class="ok-box"><b>Assignment:</b> ${r.assign.goal === 'count' ? `solve ${r.assign.n} problem${r.assign.n === 1 ? '' : 's'}${r.assign.firstTry ? ' right on the first try' : ''}` : r.assign.goal === 'all' ? `solve all ${dataFile.items.length} problems (one they miss comes back later with new numbers)` : 'master every topic'}${r.assign.due ? `, due ${esc(r.assign.due)}` : ''}. Students then print a work report you can check with <b>Check a work report</b>.</div>` : ''}
    <div class="boxrow"><b>${dataFile.items.length} questions in ${new Set(dataFile.items.map(q => q.topic)).size} topic${new Set(dataFile.items.map(q => q.topic)).size === 1 ? '' : 's'}: post this link</b><span class="help">In Google Classroom as Material, or by email. Students never see your bank or grades.${r.group ? ' They can work on their own or with a group.' : ''}${link ? '' : ' It needs the web address you open EZA Physics at, because this copy can’t be shared.'}</span>
      ${link ? `<textarea class="inp mono" id="pp-link" readonly rows="2" style="font-size:12px;min-height:0">${esc(link)}</textarea><div class="flex gap-2"><button class="btn primary sm" data-mi-v="copy">Copy link</button><button class="btn sm" data-mi-v="gc">Share to Google Classroom</button><button class="btn sm" data-mi-v="try">Try it</button><button class="btn sm" data-mi-v="qr" aria-expanded="false">QR code</button></div><div class="pp-qr" hidden></div>${short ? plNote(link.length) : link.length > GC_MAX ? gcLongNote(link.length, own) + plFixHTML(shortWhy) : gcFitNote(link.length) + (lo.dropped ? `<div class="warn-box pp-long"><b>${lo.dropped === 1 ? 'One picture is' : lo.dropped + ' pictures are'} too big for a link, so students won’t see ${lo.dropped === 1 ? 'it' : 'them'}.</b> A short link through your Google Sheet keeps every picture.</div>` + plFixHTML(shortWhy) : '')}` : `<div class="flex gap-2"><input class="inp" id="pp-site" placeholder="https://website.eza-physics.workers.dev/physgen/"><button class="btn sm" data-mi-v="site">Save address</button></div>`}</div>
    <details class="dn-more"><summary>More ways to share: ${r.assign && link ? 'the same set with no report, ' : ''}a file that works offline</summary><div class="grid gap-3 pt-2">
    ${r.assign && link ? `<div class="boxrow" id="pp-set-row"><b>Also: the same set with no report</b><span class="help">Same problems and settings, but no report. It goes through every problem once, then shows how the student did. Good for review before a test.</span><div class="flex flex-wrap items-center gap-2">${+r.opts.skips >= 0 ? `<label class="tog"><span>Skips</span><select class="inp" id="pp-set-skip" style="width:auto;min-height:32px;padding:3px 28px 3px 10px;font-size:13px"><option value="-1" selected>Unlimited</option><option value="same">Same as the assignment (${+r.opts.skips === 0 ? 'none' : +r.opts.skips})</option></select></label>` : ''}<button class="btn sm" data-mi-v="mkset">Make the no-certificate version</button></div></div>` : ''}
    <div class="boxrow"><b>A file</b><span class="help">One HTML file that works offline. Upload it to Google Drive or your LMS as an attachment students download and open in a browser.${framed ? ' Downloads are blocked in this preview; use the site itself to download.' : ''}</span><div><button class="btn sm" data-mi-v="file">Download ${esc(fname)}</button></div></div></div></details></div>`,
    onOpen:root => { $$('[data-mi-v]', root).forEach(b => b.onclick = async () => { const v = b.dataset.miV;
      if (v === 'copy') toast(await copyText(link) ? 'Link copied' : 'Copy failed. Select the link and copy it.', 'success');
      if (v === 'try') window.open(link, '_blank');
      // a QR code to put on the board: students scan it with a phone or a Chromebook's camera
      if (v === 'qr'){ const box = $('.pp-qr', root), open = box.hidden; box.hidden = !open; b.setAttribute('aria-expanded', open); if (!open) return;
        const qr = typeof qrSVG === 'function' ? qrSVG(link, 260) : '';
        box.innerHTML = qr ? `<div class="flex flex-wrap items-center gap-3">${qr}<span class="help" style="max-width:320px">Show this on the board. Students scan it with a phone or a Chromebook’s camera app to open the page.</span></div>`
          : `<p class="help m-0">This link is too long for a QR code.${short ? '' : ' A short link through your Google Sheet fits: use <b>Make a short link</b> below, then show the code again.'}</p>`; }
      if (v === 'short'){ const w = shortWhy || {}; if (w.need === 'setup'){ if (!await heatSetupDialog()) return; } else if (w.need === 'update'){ await busUpdateDialog(w.url, w.v, PL_NEED, 'short practice links'); } else if (w.upd){ await flagUpdateDialog('key'); }
        b.disabled = true; b.textContent = 'Making the short link…'; const big = await packPractice(practiceData(qs, Object.assign({forLink:true, keepImg:true}, o))), s = await plShort(big, r.title, pid); b.disabled = false; b.textContent = 'Make a short link';
        if (s.link){ link = s.link; short = true; rec.pid = pid; keepLink(); const t = $('#pp-link', root); if (t) t.value = link; $$('#pp-link ~ .pp-fit', root).forEach(x => x.remove()); const ln = $('.pp-long', root), fx = $('.pp-fix', root); if (ln) ln.outerHTML = plNote(link.length); if (fx) fx.remove(); toast('Short link ready. It fits in Google Classroom.', 'success'); }
        else { shortWhy = s; toast(s.err || (s.need === 'update' ? 'The sheet still needs the update. Follow the steps, then try again.' : 'Set up your Google Sheet first'), 'error'); } }
      if (v === 'live'){ const d = $('[data-mi="0"]', root); if (d) d.click(); setTimeout(() => progGo(o.id), 60); }
      if (v === 'gc'){ if (link.length > GC_MAX){ const w = $('.pp-long', root); if (w) w.scrollIntoView({block:'center', behavior:'smooth'}); toast('This link is too long for Google Classroom. The note under it says what to do.', 'error'); } else window.open('https://classroom.google.com/share?url=' + encodeURIComponent(link), '_blank', 'noopener'); }
      if (v === 'file'){ if (!download(fname, practiceFileHTML(dataFile), 'text/html')) toast('Download blocked here', 'error'); }
      if (v === 'mkset'){ const skS = $('#pp-set-skip', root), unl = !skS || skS.value === '-1', o2 = Object.assign({}, o, {assign:null, mode:'set', id:hashStr(o.id + '|set' + (unl ? '' : '|same')), opts:Object.assign({}, o.opts, unl ? {skips:-1, skip:true} : {})}); let link2 = `${base}#practice=${await packPractice(practiceData(qs, Object.assign({forLink:true}, o2)))}`, row = $('#pp-set-row', root);
        let short2 = false; if (link2.length > GC_MAX){ const s2 = await plShort(await packPractice(practiceData(qs, Object.assign({forLink:true, keepImg:true}, o2))), r.title + ' (review)'); if (s2.link){ link2 = s2.link; short2 = true; } }
        if (row){ row.innerHTML = `<b>Also: the same set with no report</b><span class="help">Post this one as Material for review. No report; it goes through every problem once${unl ? ', and students can skip as many as they like' : ''}.</span><textarea class="inp mono" id="pp-link2" readonly rows="3" style="font-size:12px">${esc(link2)}</textarea><div class="flex gap-2"><button class="btn primary sm" data-x="c2">Copy link</button><button class="btn sm" data-x="t2">Try it</button><button class="btn sm" data-x="f2">Download as a file</button></div>${short2 ? plNote(link2.length) : link2.length > GC_MAX ? gcLongNote(link2.length, own) : gcFitNote(link2.length)}`;
          row.querySelector('[data-x=c2]').onclick = async () => toast(await copyText(link2) ? 'Link copied' : 'Copy failed. Select the link and copy it.', 'success');
          row.querySelector('[data-x=t2]').onclick = () => window.open(link2, '_blank');
          row.querySelector('[data-x=f2]').onclick = () => { if (!download(fname.replace(/\.html$/, '-review.html'), practiceFileHTML(practiceData(qs, o2)), 'text/html')) toast('Download blocked here', 'error'); };
          const t = $('#pp-link2', root); if (t){ t.focus(); t.select(); } } }
      if (v === 'site'){ const u = $('#pp-site', root).value.trim(); if (!/^https?:\/\//.test(u)){ toast('Enter a web address that starts with https://', 'error'); return; } S.meta.siteUrl = u.split('#')[0]; saveSoon(); toast('Saved. Make the practice page again to get the link.', 'success'); } }); },
    actions:[{label:'Done', kind:'primary', value:true}]});
}
ACT['practice'] = b => practiceDialog(b && b.dataset && b.dataset.unit ? [b.dataset.unit] : null);
// A practice link for these questions: a plain link when it fits Google Classroom, else a short link through the sheet
async function pracLinkFor(qs, o){
  const base = siteURL(); if (!base) return {link:'', fail:{need:'site'}};
  const lo = Object.assign({forLink:true}, o); let link = `${base}#practice=${await packPractice(practiceData(qs, lo))}`, fail = null;
  if (link.length > GC_MAX || lo.dropped){ const s = await plShort(await packPractice(practiceData(qs, Object.assign({forLink:true, keepImg:true}, o))), o.title); if (s.link) link = s.link; else { fail = s; if (link.length > GC_MAX) link = ''; } }
  return {link, fail};
}
/* Homework mode for a review game: students play the board alone, for points */
async function gameHomeworkDialog(g){
  const tiles = [], ok = q => q && qPrac(q) && PRACTICE_TYPES.includes(q.type);
  if (g.mode === 'relay' || g.mode === 'bus') gmQIds(g).forEach(id => { const q = S.bank.find(x => x.id === id); if (ok(q)) tiles.push({q, pts:100}); });
  else g.cats.forEach(c => c.tiles.forEach((t, r) => { const q = t && gmQ(t); if (ok(q)) tiles.push({q, pts:gmPts(g, r)}); }));
  if (!tiles.length){ toast('None of this game’s questions can be played online', 'error'); return; }
  const pts = {}; tiles.forEach(x => { pts[x.q.id] = Math.max(pts[x.q.id] || 0, x.pts); });
  const qs = [...new Map(tiles.map(x => [x.q.id, x.q])).values()].sort((a, b) => pts[a.id] - pts[b.id]);
  toast('Making the homework link…');
  const r = await pracLinkFor(qs, {id:hashStr('game|' + g.id + '|' + qs.map(q => q.id).join(',')), title:`${g.name || 'Review game'}`, mode:'set', opts:{attempts:2, reveal:'auto', revealAfter:2, skips:-1, skip:true, eqs:true, order:'seq', v:2}, pts});
  if (!r.link){ toast(r.fail && r.fail.need === 'site' ? 'Set your site address in Settings first' : 'The link is too long. Set up your Google Sheet for short links', 'error'); return; }
  const skipped = g.mode !== 'relay' && g.mode !== 'bus' && tiles.length < g.cats.reduce((a, c) => a + c.tiles.filter(Boolean).length, 0);
  await modal({title:'Homework link', body:`<p class="m-0">Students play “${esc(g.name || 'the game')}” on their own device. Each problem is worth its tile’s points: full points right on the first try, half after another try. They see their score at the end.</p>${skipped ? '<p class="help m-0">Tiles with your own written clues are left out, since they can’t be checked automatically.</p>' : ''}<div class="flex gap-2 items-center mt-3"><input class="inp flex-1" readonly value="${esc(r.link)}" aria-label="Homework link" id="hw-link"><button class="btn primary" id="hw-copy">Copy link</button></div>`,
    actions:[{label:'Done', value:true}], onOpen:root => { $('#hw-copy', root).onclick = async () => { if (await copyText(r.link)) $('#hw-copy', root).textContent = 'Copied'; }; }});
}
/* Follow-up practice: each student gets a link to just the problems they missed on a graded test, with new numbers */
async function missedPracticeDialog(v, sts){
  const items = gradeItems(v), base = siteURL(), title = `Redo: ${S.config.title || v.title || 'test'}`.slice(0, 80);
  if (!base){ toast('Set your site address in Settings first, so links point to it', 'error'); return; }
  const rows = sts.map(st => { const per = studentScore(v, st).per, qs = [];
    items.forEach((it, j) => { const r = per[j]; if (!r || r.state === 'right' || r.state === 'dropped') return; const q = S.bank.find(x => x.id === it.id) || it.q; if (q && qPrac(q) && PRACTICE_TYPES.includes(q.type) && !qs.includes(q)) qs.push(q); });
    return {name:st.name || 'Student', qs, nums:items.filter((it, j) => per[j] && per[j].state !== 'right' && per[j].state !== 'dropped').map(it => it.num)}; });
  const need = rows.filter(r => r.qs.length);
  if (!need.length){ toast('Nobody missed a question that can be practiced online', 'success'); return; }
  toast(`Making ${need.length} link${need.length === 1 ? '' : 's'}…`);
  const cache = new Map(); let shortFail = null;
  for (const r of need){ const key = r.qs.map(q => q.id).sort().join(',');
    if (!cache.has(key)){ const x = await pracLinkFor(r.qs, {id:hashStr('redo|' + v.id + '|' + key), title, opts:{reveal:'auto', v:2}, mode:''}); if (x.fail) shortFail = x.fail; cache.set(key, x.link); }
    r.link = cache.get(key); }
  const skipped = rows.filter(r => !r.qs.length), bad = need.filter(r => !r.link);
  const tsv = need.filter(r => r.link).map(r => `${r.name}\t${r.link}`).join('\n');
  await modal({title:'Practice links for missed questions', wide:true, body:`<p class="m-0 help">Each link has only the questions that student missed, with new numbers each time. Paste a student’s link into a private comment on their Google Classroom work. Students with the same misses share a link.</p>
    <div class="mpl-wrap"><table class="mpl"><thead><tr><th scope="col">Student</th><th scope="col">Missed</th><th scope="col">Link</th></tr></thead><tbody>${need.map((r, i) => `<tr><th scope="row">${esc(r.name)}</th><td>${r.nums.length} <span class="help">(${esc(r.nums.slice(0, 8).join(', '))}${r.nums.length > 8 ? '…' : ''})</span></td><td>${r.link ? `<button class="btn sm" data-mpl="${i}">Copy link</button>` : '<span class="help">Too long. Set up your Google Sheet for short links.</span>'}</td></tr>`).join('')}</tbody></table></div>
    ${skipped.length ? `<p class="help m-0">${skipped.length} student${skipped.length === 1 ? '' : 's'} missed nothing that can be practiced online: ${esc(skipped.map(r => r.name).slice(0, 12).join(', '))}${skipped.length > 12 ? '…' : ''}.</p>` : ''}
    ${bad.length && shortFail ? `<p class="help m-0">${bad.length} link${bad.length === 1 ? ' was' : 's were'} too long for Google Classroom. ${shortFail.need === 'update' ? 'Update your Google Sheet script to make short links.' : shortFail.need === 'key' ? esc(shortFail.err) : 'Set up your Google Sheet to make short links.'}</p>` : ''}`,
    actions:[{label:'Copy all (name and link)', run:async () => { toast(await copyText(tsv) ? 'Copied. Paste into a spreadsheet for two columns' : 'Copy failed', 'success'); return false; }}, {label:'Done', kind:'primary', value:true}],
    onOpen:root => root.addEventListener('click', async e => { const b = e.target.closest('[data-mpl]'); if (!b) return; const r = need[+b.dataset.mpl]; if (await copyText(r.link)){ b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy link'; }, 1400); } })});
}
// Work report codes (pgRptCode): ID-AAAA-BBBB. Older completion codes (ABCD-EFGH, and ABCD-EFGH-JKLM from practice pages) still check.
const rptSplit = code => { const c = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 12 && /^[A-Z2-9]{4}$/.test(c.slice(0, 4)) ? {w:c.slice(0, 4), a:c.slice(4, 8), b:c.slice(8, 12)} : null; };
const rptH = (id, key, n, d, x) => pgCertCode(id, key, n, d, x).replace('-', '').slice(0, 4);
// A study hub's assigned set: the set, period, day (the student's calendar day as a UTC day number) and whether it was finished
// after the due time (L). Checks every hub set Check a work report knows. Null when nothing matches. w: the report ID (new codes).
function certHubFind(name, code, list){
  const c = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), n = String(name || '').trim(); if (c.length < 8 || !n) return null;
  const R = rptSplit(c), want = c.slice(0, 4) + '-' + c.slice(4, 8), today = Math.floor(Date.now() / 864e5) + 1;
  for (const a of (list || S.meta.assignments || []).slice().reverse()){ if (!a || !a.hub) continue; const from = Math.floor(new Date(a.made).getTime() / 864e5) - 1;
    // a period is optional on the hub, so a code may have none
    const pers = [''].concat(a.pd && typeof a.pd === 'object' ? Object.keys(a.pd) : []);
    for (let d = isFinite(from) ? from : today - 120; d <= today + 1; d++){
      if (R && rptH(a.id, a.key, n, d, 'w' + R.w) === R.a){
        for (const p of pers) for (const L of ['', '|L']) if (rptH(a.id, a.key, n, d, 'w' + R.w + '|' + (p ? 'p' + p : '') + L) === R.b) return {a, p, d, L:!!L, w:R.w};
      }
      if (c.length === 8) for (const p of pers) for (const L of ['', '|L']) if (pgCertCode(a.id, a.key, n, d, (p ? 'p' + p : '') + L) === want) return {a, p, d, L:!!L};
    } }
  return null;
}
// Two reports with one report ID (for the same set) are one student's work: the teacher's copy remembers each report it checked.
// Returns the name on the earlier report when it is someone else's.
function rptSeen(setId, w, name){
  if (!w) return '';
  const M = S.meta.rptSeen = S.meta.rptSeen && typeof S.meta.rptSeen === 'object' ? S.meta.rptSeen : {}, k = setId + '|' + w, key = x => { const w = String(x || '').replace(/,/g, ' ').toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean); return w.length < 2 ? w.join('') : /,/.test(String(x)) ? w[1] + w[0].charAt(0) : w[0] + w[w.length - 1].charAt(0); }; // "Maya Rivera", "Maya R." and "Rivera, Maya" are one name
  const was = M[k]; if (was && key(was.n) !== key(name)) return was.n;
  if (!was){ M[k] = {n:String(name).slice(0, 60), at:Date.now()}; const ks = Object.keys(M); if (ks.length > 4000) ks.sort((x, y) => M[x].at - M[y].at).slice(0, ks.length - 4000).forEach(x => delete M[x]); if (typeof saveSoon === 'function') saveSoon(); }
  return '';
}
const rptDupHTML = was => was ? `<div class="err-box mt-2"><b>Same work as ${esc(was)}’s report.</b> Both reports have the same report ID, so they come from one student’s practice, moved to another device. Talk with both students.</div>` : '';
async function certCheckDialog(){
  const list = S.meta.assignments || [];
  if (!list.length){ toast('No assignments yet. Make a practice page with “Make it an assignment” turned on.', 'error'); return; }
  const r = await modal({title:'Check a work report', body:`<div class="grid gap-3"><p class="help m-0">Type the student’s name exactly as it is on the report, and the report code.</p>
    ${F('Student name', '<input class="inp" id="cc-n" autocomplete="off">')}${F('Report code', '<input class="inp mono" id="cc-c" placeholder="ABCD-EFGH-JKLM" autocomplete="off" style="text-transform:uppercase">')}</div>`,
    actions:[{label:'Cancel', value:null}, {label:'Check', kind:'primary', run:root => ({n:$('#cc-n', root).value.trim(), c:$('#cc-c', root).value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')})}]});
  if (!r || !r.n || !r.c) return;
  const want = r.c.slice(0, 4) + '-' + r.c.slice(4, 8), today = Math.floor(Date.now() / 864e5) + 1, RC = rptSplit(r.c);
  // A study hub's assigned set (a.hub): certHubFind checks every period, day and "late" mark
  const hub = certHubFind(r.n, r.c, list);
  if (hub){ const a = hub.a, p = hub.p, due = p ? a.pd[p] : a.due, day = new Date(hub.d * 864e5).toLocaleDateString(undefined, {weekday:'long', month:'long', day:'numeric', year:'numeric', timeZone:'UTC'});
    await modal({title:'Report is real', body:`<div class="ok-box"><b>${esc(r.n)}</b>${p ? ` (Period ${esc(p)})` : ''} finished <b>${esc(a.title)}</b> on ${esc(day)}${due ? hub.L ? ' (after the due date)' : ' (by the due date)' : ''}.</div>${rptDupHTML(rptSeen(a.id, hub.w, r.n))}<p class="help m-0 mt-2">Completion credit: the code shows the set was finished, not a score. The problems and answers on the printout aren’t in the code.</p>`, actions:[{label:'Done', kind:'primary', value:true}]}); return; }
  const say = async (a, d, ex, w) => { const day = new Date(d * 864e5 + 43200000).toLocaleDateString(undefined, {weekday:'long', month:'long', day:'numeric', year:'numeric'});
    await modal({title:'Report is real', body:`<div class="ok-box"><b>${esc(r.n)}</b> completed <b>${esc(a.title)}</b> on ${esc(day)}${a.due && new Date(d * 864e5) > new Date(a.due + 'T23:59:59') ? ' (after the due date)' : ''}.</div>${rptDupHTML(rptSeen(a.id, w, r.n))}${ex === false ? '<p class="m-0 mt-2 tx-warn"><b>The last part of the code doesn’t match.</b> The skip or copy counts on this report may have been changed.</p>' : ''}${ex ? `<p class="m-0 mt-2">Skipped <b>${ex.k}</b> problem${ex.k === 1 ? '' : 's'}. ${ex.f ? `<b class="tx-warn">${ex.f} answer${ex.f === 1 ? '' : 's'} matched the numbers from a copied problem</b>. It can mean the student pasted it into an AI tool or another site, but it isn’t proof: talk with the student before deciding.` : 'No answers matched copied problem numbers.'}</p>` : ''}`, actions:[{label:'Done', kind:'primary', value:true}]}); };
  for (const a of list.slice().reverse()){ if (a.hub) continue; const from = Math.floor(new Date(a.made).getTime() / 864e5) - 1;
    for (let d = from; d <= today + 1; d++){
      // a work report: ID-AAAA-BBBB, where BBBB also checks the skip and copy counts
      if (RC && rptH(a.id, a.key, r.n, d, 'w' + RC.w) === RC.a){ let ex = false;
        if (rptH(a.id, a.key, r.n, d, 'w' + RC.w + '|') === RC.b) ex = null;
        else find: for (let f = 0; f <= 60; f++) for (let k = 0; k <= 500; k++) if (rptH(a.id, a.key, r.n, d, `w${RC.w}|s${k}f${f}`) === RC.b){ ex = {k, f}; break find; }
        await say(a, d, ex, RC.w); return; }
      // an older certificate
      let ex = ''; if (pgCertCode(a.id, a.key, r.n, d) !== want) continue; const tag = r.c.slice(8, 12);
      if (tag){ ex = false; find: for (let f = 0; f <= 60; f++) for (let k = 0; k <= 500; k++) if (pgCertCode(a.id, a.key, r.n, d, `s${k}f${f}`).replace('-', '').slice(0, 4) === tag){ ex = {k, f}; break find; } }
      await say(a, d, ex, ''); return; } }
  await modal({title:'Code doesn’t match', body:`<div class="err-box">No assignment matches that name and code. Check the spelling of the name (capitals and spaces don’t matter) and the code. Reports from practice pages made on another computer can only be checked there.</div>`, actions:[{label:'OK', kind:'primary', value:true}]});
}
ACT['cert-check'] = () => certCheckDialog();
// Opened from a #practice= link: show only the practice page
const PRACTICE_LINK = /^#practice=/.test(location.hash);
if (PRACTICE_LINK){
  const _init = init;
  init = function(){
    document.body.classList.add('pr-body'); [...document.body.children].forEach(el => { if (el.tagName !== 'SCRIPT') el.hidden = true; });
    const st = document.createElement('style'); st.textContent = PRACTICE_CSS; document.head.appendChild(st);
    const rootEl = document.createElement('div'); rootEl.id = 'pr-root'; document.body.appendChild(rootEl);
    plOpen(location.hash.slice(10), rootEl).then(code => unpackPractice(code)).then(d => { document.title = d.title || 'Practice'; const n0 = (d.items || []).length; d.items = practiceResolve(d); delete d.r; if (typeof d.rt === 'string' && /^~[\w-]+$/.test(d.rt)) d.rt = 'https://script.google.com/macros/s/' + d.rt.slice(1) + '/exec';
      if (n0 && !d.items.length){ rootEl.innerHTML = '<main class="pr-card"><b>The problems in this link aren’t in this version of EZA Physics.</b><p>Ask your teacher for a new link.</p></main>'; return; }
      practiceRun(d, rootEl); })
      .catch(() => { rootEl.innerHTML = '<main class="pr-card"><b>This practice link is incomplete.</b><p>Ask your teacher for the link again. If it came through email, the link may have been cut off.</p></main>'; });
    void _init;
  };
}
// Opened from a #class= link: show only the study hub (the teacher's app never starts)
const CLASS_LINK = /^#class=/.test(location.hash);
if (CLASS_LINK){
  const _init = init;
  init = function(){
    document.body.classList.add('pr-body'); [...document.body.children].forEach(el => { if (el.tagName !== 'SCRIPT') el.hidden = true; });
    const st = document.createElement('style'); st.textContent = PRACTICE_CSS + '\n' + HUB_CSS; document.head.appendChild(st);
    const rootEl = document.createElement('div'); rootEl.id = 'pr-root'; document.body.appendChild(rootEl);
    const bad = (t, p) => { rootEl.innerHTML = `<main class="pr-card"><b>${t}</b><p>${p}</p></main>`; };
    // a study link adds "!w=<focus>" (what to work on) after the class link's own part
    const h0 = location.hash.slice(7), wi = h0.indexOf('!w='), hw = wi < 0 ? '' : h0.slice(wi + 3);
    plOpen(wi < 0 ? h0 : h0.slice(0, wi), rootEl).then(code => unpackPractice(code)).then(async m => {
      if (!m || m.k !== 'hub'){ bad('This class link is incomplete.', 'Ask your teacher for the link again.'); return; }
      document.title = (m.cn ? m.cn + ' · ' : '') + (m.title || 'Study hub');
      const n0 = (m.items || []).length; m.items = practiceResolve(m, true); delete m.r;
      if (typeof m.rt === 'string' && /^~[\w-]+$/.test(m.rt)) m.rt = 'https://script.google.com/macros/s/' + m.rt.slice(1) + '/exec';
      if (n0 && !m.items.some(Boolean)){ bad('The problems in this link aren’t in this version of EZA Physics.', 'Ask your teacher for a new link.'); return; }
      if (hw) try { const w = await unpackPractice(hw); if (w && typeof w === 'object'){ w.items = practiceResolve(w, true); delete w.r; w.id = pgCertCode(hw, 'w', '', 0); m.w = w; } } catch {}
      classRun(m, rootEl); })
      .catch(() => bad('This class link is incomplete.', 'Ask your teacher for the link again. If it came through email, the link may have been cut off.'));
    void _init;
  };
}
