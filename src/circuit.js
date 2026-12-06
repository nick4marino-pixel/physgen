/* ---------- Answer circuit: a self-checking printed worksheet ----------
   Each box has an answer at the top and a new problem below. Students start at any box, solve its problem, then
   look for that answer at the top of another box: that box is next. Right answers take them through every box and
   back to the start; a wrong answer shows up as an answer that isn't on the sheet. Problems come from the bank
   with fresh numbers every print, and the answer key prints on its own page after the sheet. */
const crPool = topic => S.bank.filter(q => (q.topic || 'General') === topic && gmFits(q, true) && q.type === 'numerical' && (q.parts || []).length === 1 && !((q.parts[0] || {}).kind && q.parts[0].kind !== 'calc'));
function crInst(q, seed, i){
  try { const inst = instantiate(q, mulberry32(seedHash(seed + '|cr|' + i)), gmCfg()); inst.num = ''; inst.boxes = []; inst.partBoxes = null; inst.fillPage = false; inst.blank = null; return inst; } catch { return null; }
}
const crAns = inst => { const p = inst.parts[0]; try { return texWrap(texQty(p.display, p.units)); } catch { return esc(p.display + ' ' + (p.units || '')); } };
async function crSetup(){
  const ts = gmTopics(true).map(([t]) => [t, crPool(t).length]).filter(([, n]) => n >= 5);
  if (!ts.length){ toast('Your bank needs at least 5 short calculation problems in one unit', 'error'); return; }
  const last = S.meta.circuit || {};
  const r = await modal({title:'Answer circuit',
    body:`<p class="help mt-0">A printed sheet that checks itself. Each box shows an answer at the top and a new problem below. Students solve a box, then find their answer at the top of another box, and keep going. Getting every box and landing back at the start means every answer was right. Each print has new numbers, with the answer key on its own page.</p>
      <div class="grid gap-3"><label class="fld"><span class="fld-l">Unit</span><select class="inp" id="cr-t">${ts.map(([t, n]) => `<option value="${esc(t)}"${t === last.topic ? ' selected' : ''}>${esc(t)} (${n})</option>`).join('')}</select></label>
      <label class="fld"><span class="fld-l">Boxes</span><select class="inp" id="cr-n">${[6, 8, 10, 12].map(n => `<option${n === (last.n || 8) ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="fld"><span class="fld-l">Copies with different numbers</span><select class="inp" id="cr-c">${[1, 2, 3, 4, 5].map(n => `<option${n === (last.copies || 1) ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Print', kind:'primary', run:root => ({topic:$('#cr-t', root).value, n:+$('#cr-n', root).value, copies:+$('#cr-c', root).value})}]});
  if (!r) return;
  S.meta.circuit = r; saveSoon();
  const sheets = [], keys = [];
  for (let c = 0; c < r.copies; c++){
    const made = crMake(r.topic, r.n, c);
    if (!made){ toast('Couldn’t find enough problems with different answers. Try fewer boxes.', 'error'); return; }
    // teachers print double-sided: a one- or three-page sheet gets a blank back so the next copy starts on a fresh sheet
    sheets.push(made.sheet + (Math.ceil(r.n / 6) % 2 ? '<div class="cr-blank" aria-hidden="true"></div>' : '')); keys.push(made.key);
  }
  crStyle();
  doPrint(sheets.concat(keys).join(''), [], 'Answer circuit - ' + r.topic);
}
// One copy: problems in a cycle, boxes laid out in a shuffled order and lettered A, B, C…
function crMake(topic, n, copy){
  for (let tries = 0; tries < 12; tries++){
    const seed = Math.random().toString(36).slice(2, 10), rng = mulberry32(seedHash(seed)), pool = crPool(topic).slice(), qs = [];
    while (qs.length < n && pool.length) qs.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    if (qs.length < n) return null;
    const insts = qs.map((q, i) => crInst(q, seed, i)); if (insts.some(x => !x)) continue;
    const ans = insts.map(crAns), plain = insts.map(x => String(x.parts[0].plain || x.parts[0].display) + '|' + (x.parts[0].units || ''));
    if (new Set(plain).size < n) continue; // two equal answers would make the path ambiguous
    // box k (in the cycle) shows the answer to problem k-1 on top and problem k below
    const place = insts.map((_, i) => i); for (let i = n - 1; i > 0; i--){ const j = Math.floor(rng() * (i + 1)); [place[i], place[j]] = [place[j], place[i]]; }
    const letterOf = {}; place.forEach((k, pos) => { letterOf[k] = String.fromCharCode(65 + pos); });
    const cfg = gmCfg();
    const box = k => `<section class="cr-box"><div class="cr-top"><b class="cr-l">${letterOf[k]}</b><span class="cr-a">${ans[(k + n - 1) % n]}</span></div><div class="cr-q">${questionHTML(insts[k], cfg, 'exam')}</div></section>`;
    const sv = typeof rlPaperVars === 'function' ? rlPaperVars() : '';
    const sheet = `<div class="paper cr-sheet" style="${sv}"><header class="cr-h"><h2>${esc(topic)}: answer circuit${copy ? ` (${String.fromCharCode(65 + copy)})` : ''}</h2><p>Name ________________________</p></header>
      <p class="cr-how">Start at any box and solve its problem. Find your answer at the top of another box: that is your next problem. Write each letter as you go. If you visit every box and end up back where you started, you got them all right. If your answer isn’t on the sheet, check your work.</p>
      <p class="cr-path">My path: ${Array(n + 1).fill('____').join(' → ')}</p>
      <div class="cr-grid">${place.map(box).join('')}</div></div>`;
    const order = insts.map((_, k) => letterOf[k]);
    const key = `<div class="paper cr-sheet cr-key" style="${sv}"><h2>${esc(topic)}: answer circuit${copy ? ` (${String.fromCharCode(65 + copy)})` : ''} · answer key</h2>
      <p class="cr-how">Any starting box works. The path goes around in this order:</p><p class="cr-path"><b>${order.concat(order[0]).join(' → ')}</b></p>
      <table class="cr-kt"><thead><tr><th>Box</th><th>Its problem’s answer</th><th>Next box</th></tr></thead><tbody>${place.map(k => `<tr><td>${letterOf[k]}</td><td>${ans[k]}</td><td>${letterOf[(k + 1) % n]}</td></tr>`).join('')}</tbody></table></div>`;
    return {sheet, key};
  }
  return null;
}
function crStyle(){
  if ($('#cr-style')) return;
  const st = document.createElement('style'); st.id = 'cr-style';
  st.textContent = `#print-root .cr-sheet{break-after:page;page-break-after:always}
#print-root .cr-sheet:last-child{break-after:auto;page-break-after:auto}
#print-root .cr-blank{break-after:page;page-break-after:always;height:1px}
#print-root .cr-h{display:flex;justify-content:space-between;align-items:baseline;gap:1em}
#print-root .cr-h h2,#print-root .cr-key h2{margin:0;font-size:1.3em}
#print-root .cr-h p{margin:0}
#print-root .cr-how{margin:.4em 0;font-size:.92em}
#print-root .cr-path{margin:.3em 0 .8em;font-size:.95em}
#print-root .cr-grid{display:grid;grid-template-columns:1fr 1fr;gap:.6em}
#print-root .cr-box{border:1.5px solid #000;break-inside:avoid;page-break-inside:avoid;display:flex;flex-direction:column;min-height:2.6in}
#print-root .cr-top{display:flex;align-items:center;gap:.6em;padding:.3em .5em;border-bottom:1.5px solid #000;background:#eee;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#print-root .cr-l{display:inline-grid;place-items:center;width:1.6em;height:1.6em;border:1.5px solid #000;border-radius:50%;font-size:.95em;background:#fff}
#print-root .cr-a{font-weight:700;font-size:1.05em}
#print-root .cr-q{padding:.4em .6em;font-size:.92em;flex:1}
#print-root .cr-q .q-num,#print-root .cr-q .q-pts,#print-root .cr-q .workspace,#print-root .cr-q .salines{display:none}
#print-root .cr-q .q{margin:0}
#print-root .cr-kt{border-collapse:collapse;margin-top:.6em}
#print-root .cr-kt th,#print-root .cr-kt td{border:1px solid #000;padding:.3em .8em;text-align:left}`;
  document.head.appendChild(st);
}
Object.assign(ACT, {'cr-new':() => crSetup()});
