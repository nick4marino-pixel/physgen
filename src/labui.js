/* ---------- Lab data and graph: question editor card ---------- */
const labTxOpts = sym => [['id', sym], ['sq', sym + '²'], ['inv', '1/' + sym], ['invsq', '1/' + sym + '²'], ['sqrt', '√' + sym]];
const labPresetSel = (lead) => `<select class="inp lab-preset" aria-label="Start from a lab setup" style="width:auto;min-height:32px;padding:3px 28px 3px 10px;font-size:13px"><option value="">${esc(lead)}</option>${Object.keys(DATA_LABS).map(k => `<option value="${k}">${esc(DATA_LABS[k].name)}</option>`).join('')}</select>`;
function labDataCardHTML(q){
  const on = q.data && q.data.on, d = on ? dataDefaults(q.data) : null;
  if (!on) return `<div class="card" id="lab-card"><div class="card-h"><span>Lab data and graph</span></div><div class="card-b grid gap-2">
    <p class="help m-0">Give students a table of measurements to graph. Every version gets its own data with realistic lab scatter, and the key shows the plotted points, the best-fit line and a slope triangle.</p>
    <div class="flex flex-wrap gap-2 items-center"><button class="btn sm" data-act="lab-on">+ Add a data table</button>${labPresetSel('Or start from a lab…')}</div></div></div>`;
  const xs = dataSym(d.xName), ys = dataSym(d.yName), calc = d.gx !== 'id' || d.gy !== 'id', n = Math.max(3, Math.min(12, Math.round(+d.n) || 6));
  return `<div class="card" id="lab-card"><div class="card-h"><span>Lab data and graph</span><span class="flex gap-2 items-center">${labPresetSel('Switch to a lab…')}<button class="btn sm ghost" data-act="lab-off" title="Take the data table off this question">Remove</button></span></div><div class="card-b grid gap-3">
    <fieldset class="lab-col"><legend>First column <span>· what the student changes</span></legend>
      <div class="grid grid-cols-[1.6fr_1fr] gap-2">${F('Name and symbol', I('data.xName', d.xName, 'placeholder="Stretch x"'))}${F('Unit', I('data.xUnit', d.xUnit, 'placeholder="m"'))}</div>
      <div class="grid grid-cols-4 gap-2">${F('Start', I('data.xStart', d.xStart, 'class="inp mono" spellcheck="false"'))}${F('Step', I('data.xStep', d.xStep, 'class="inp mono" spellcheck="false"'))}${F('Rows', N('data.n', d.n, 'min="3" max="12"'))}${F('Decimals', N('data.xDec', d.xDec, 'min="0" max="6" placeholder="Auto"'))}</div>
    </fieldset>
    <fieldset class="lab-col"><legend>Second column <span>· what the student measures</span></legend>
      <div class="grid grid-cols-[1.6fr_1fr] gap-2">${F('Name and symbol', I('data.yName', d.yName, 'placeholder="Force F"'))}${F('Unit', I('data.yUnit', d.yUnit, 'placeholder="N"'))}</div>
      ${F(`True value, using <code>${esc(VAR_NAME_RE.test(xs) ? xs : 'x')}</code> for the first column`, I('data.y', d.y, 'class="inp mono" spellcheck="false" placeholder="k*x"'))}
      <div class="grid grid-cols-2 gap-2">${F('Decimals', N('data.yDec', d.yDec, 'min="0" max="6" placeholder="Auto"'))}${F('Lab scatter (%)', N('data.noise', d.noise, 'min="0" max="30"'))}</div>
    </fieldset>
    <div class="grid grid-cols-2 gap-3">
      ${F('Students graph', SEL('data.gy', d.gy, labTxOpts(ys), 'data-rerender'))}
      ${F('against', SEL('data.gx', d.gx, labTxOpts(xs), 'data-rerender'))}
      ${F('Best-fit line', SEL('data.fit', d.fit, [['origin', 'Through the origin'], ['line', 'Any straight line']]))}
      ${F('Graph paper on the test', SEL('data.paper', d.paper, [['titles', 'Grid with axis titles'], ['blank', 'Blank grid'], ['scaled', 'Grid with a scale'], ['none', 'None']]))}
      ${F('Table', SEL('data.layout', d.layout, [['rows', 'Across the page'], ['cols', 'Down the page']]))}
      ${calc ? F('Calculated row', SEL('data.fill', d.fill, [['students', 'Students fill it in'], ['given', 'Filled in for them']])) : ''}
    </div>
    <p class="help m-0">Answer formulas can use <code>slope</code>, <code>intercept</code> and <code>r2</code> from the best-fit line of what students graph, and <code>x1</code>…<code>x${n}</code>, <code>y1</code>…<code>y${n}</code> for the table values. Give slope answers a tolerance near 8% so careful hand-drawn lines get full credit. Start and step can be formulas with your variables.</p>
  </div></div>`;
}
function labApply(q, k, fresh){
  const L = DATA_LABS[k]; if (!L) return;
  q.data = dataDefaults(Object.assign({}, L.data, {on:true}));
  if (fresh){ q.vars = []; q.parts = []; q.stem = L.stem || q.stem; q.title = L.title || q.title; if (L.topic) q.topic = L.topic; }
  L.vars.forEach(([name, min, max, step, unit, decimals]) => { if (!q.vars.some(v => v.name === name)) q.vars.push({name, min, max, step, decimals, unit}); });
  if (!q.parts.some(p => /\bslope\b/.test(String(p.expr || '')))){
    const label = String.fromCharCode(97 + q.parts.length);
    q.parts.push({label, prompt:L.part[0], expr:L.part[1], tol:8, tolType:'%', units:L.part[2], decimals:3, roundMode:'sig', points:''});
  }
  if (!String(q.stem || '').trim() && L.stem) q.stem = L.stem;
  if (fresh) q.points = Math.max(3, q.parts.length * 3);
}
const labStarter = q => (q.title === 'New question' && q.parts.length === 1 && q.parts[0].expr === 'a*t' && /cart accelerates from rest/.test(q.stem || '')) || Object.values(DATA_LABS).some(L => L.title === q.title);
Object.assign(ACT, {
  'lab-on':() => { const q = curQ(); if (!q) return; q.data = dataDefaults(Object.assign({}, q.data || {}, {on:true})); afterBankChange(true); const f = $('#lab-card [data-q="data.xName"]'); if (f){ f.focus(); f.select(); } toast('Data table added. The live sample shows it.'); },
  'lab-off':() => { const q = curQ(); if (!q || !q.data) return; q.data.on = false; afterBankChange(true); toast('Data table removed. Undo brings it back.'); },
  'add-graph-q':() => { const q = newQuestion(); labApply(q, 'hooke', true); S.bank.unshift(q); S.config.selected.push(q.id); S.ui.selId = q.id; S.ui.search = ''; S.ui.ftype = ''; S.ui.ftopic = ''; afterBankChange(true); const c = $('#lab-card'); if (c) c.scrollIntoView({block:'start', behavior:'smooth'}); toast('Graphing question added. Pick a different lab in its Lab data card.'); },
});
document.addEventListener('change', e => {
  const s = e.target; if (!s.classList || !s.classList.contains('lab-preset') || !s.value) return;
  const inPv = pvDraft && s.closest('.pv-form'), q = inPv ? pvDraft.q : curQ(); if (!q) return; const k = s.value;
  labApply(q, k, labStarter(q)); if (inPv) pvRefresh(); else afterBankChange(true);
  toast(`Set up as “${DATA_LABS[k].name}”. Check the variables and parts.`, 'success');
});
