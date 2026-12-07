/* ---------- Daily lesson plan: one day's plan in the teacher's daily template ----------
   The week grid is the weekly overview. This is the daily plan, with numbered sections like a district daily template:
   1.0 Details (name, curricular area, subject/grade level, duration, purpose, rationale), 1.1 Learning outcomes, 1.2 Standards,
   1.3 Anticipatory set, 1.4 Procedures (then Instructional strategies, unnumbered), 1.5 Differentiation, 1.6 Closure, 1.7 Assessments, 1.8 Materials (then Textbook pages, unnumbered), 1.9 Technology,
   2.0 Reflection on teaching, 2.1 Reflection on planning.
   Sections the week grid already has are the same boxes (objectives, standards, lesson structure, resources, reflection), so
   writing in either place fills both. The rest are saved on the day (PL_DAY_EXTRA). Area, grade level, duration and the name
   at the top of each page are written once (S.meta.planner.dayDefaults). Nothing is written for the teacher. */
const DP_DETAILS = [['name', 'Name'], ['area', 'Curricular Area'], ['grade', 'Subject/Grade Level'], ['dur', 'Duration'], ['purpose', 'Purpose'], ['rationale', 'Rationale']];
const DP_SECS = [['1.1', 'Learning Outcomes/Learning Objectives', 'obj'], ['1.2', 'Standards', 'std'], ['1.3', 'Anticipatory Set', 'ant'], ['1.4', 'Procedures', 'struct'], ['', 'Instructional Strategies', 'strat'],
  ['1.5', 'Differentiation', 'diff'], ['1.6', 'Closure', 'close'], ['1.7', 'Formative/Summative Assessments', 'assess'], ['1.8', 'Material/Equipment', 'res'], ['', 'Textbook Pages', 'book'],
  ['1.9', 'Technology', 'tech'], ['2.0', 'Reflection on Teaching', 'notes'], ['2.1', 'Reflection on Planning', 'refplan']];
const DP_SHARED = {obj:'Objectives', std:'Standards', struct:'Lesson structure', ant:'the first line of Lesson structure', close:'the last line of Lesson structure', strat:'Strategies', res:'Resources', book:'Textbook pages', notes:'Thoughts & reflection'};
const DP_HINT = {ant:'How the lesson opens, e.g. the QOD', diff:'Supports and extensions', close:'How the lesson ends, e.g. exit ticket or summary', assess:'How you check understanding', tech:'Chromebooks, Desmos, Google Sheets…', refplan:'', purpose:'', rationale:''};
// a section's heading: its number (if it has one) and name
// the sections on screen and on paper: the template's, less Strategies or Textbook pages when hidden in the week
// (Set up › Rows), then the teacher's own rows, unnumbered, at the end
function dpSecs(){
  const own = typeof plRowCfg === 'function' ? plRowCfg() : [];
  return DP_SECS.filter(([, , f]) => !((f === 'strat' || f === 'book') && own.some(r => r.k === f && r.hide)))
    .concat(own.filter(r => r.custom && !r.hide).map(r => ['', r.n, r.k]));
}
// the week row a section shares its box with, by the name the teacher gave it ('' when it has none or the row is hidden)
function dpShared(f){
  const own = typeof plRowCfg === 'function' ? plRowCfg() : [], r = own.find(x => x.k === f);
  if (r) return r.hide ? '' : r.n;
  if (f === 'ant' || f === 'close'){ const st = own.find(x => x.k === 'struct'); return st && st.hide ? '' : DP_SHARED[f].replace('Lesson structure', st ? st.n : 'Lesson structure'); }
  return DP_SHARED[f] || '';
}
const dpSecName = (n, l, html) => { const t = [n, l].filter(Boolean).join(' '); return html ? esc(t) : t; };
function dpDefaults(){ const P = plData(); if (!isObj(P.dayDefaults)) P.dayDefaults = {who:S.meta.me || '', area:'Physics', grade:'', dur:'50 minutes'}; return P.dayDefaults; }
const dpDayName = s => `${PL_DOW[(plDate(s).getDay() + 6) % 7]} ${plUS(s)}`;
// What a section shows: the day's own text, or what the planner fills in (the topic as the name, the unit's standards, the set values)
function dpVal(b, s, f){
  const d = b.days[s] || {}, own = String(d[f] || '');
  // files on the day always print with Resources (as Material/Equipment), after its own text
  if (f === 'res' && own.trim()) return [own].concat(typeof plDayFiles === 'function' ? plDayFiles(d, undefined, b, s).map(x => x.name) : []).join('\n');
  if (own.trim()) return own;
  const D = dpDefaults();
  if (f === 'name') return String(d.topic || '').split('\n')[0];
  if (f === 'dur' && typeof plMeet === 'function' && plMeet().min) return `${plMeet().min} minutes`;
  if (f === 'area' || f === 'grade' || f === 'dur') return String(D[f] || '');
  if (f === 'std') return plUnitStd(b, plUnitOf(b, s).u);
  if (f === 'res'){ const extra = [].concat(typeof plPracOf === 'function' ? ['res', 'hw'].flatMap(x => plPracOf(d, x).map(p => plPracName(p.t || 'Practice page'))) : [], typeof plLinksOf === 'function' ? plLinksOf(d).map(plLinkName) : [], typeof plDayFiles === 'function' ? plDayFiles(d, undefined, b, s).map(x => x.name) : []); return extra.join('\n'); }
  return '';
}
function dpPageHTML(k, s){
  if (typeof dpSyncAC === 'function') dpSyncAC(plBook(k).days[s]);
  const b = plBook(k), D = dpDefaults(), v = f => rtInline(dpVal(b, s, f)).replace(/\n/g, '<br>'), vb = f => { const d = b.days[s] || {}, h = rtHOf(d, f); if (!h) return rtToHTML(dpVal(b, s, f));
    // the box's own formatting, then the files and pages the planner adds to Resources
    const full = dpVal(b, s, f), own = String(d[f] || ''), extra = full.startsWith(own) ? full.slice(own.length).replace(/^\n/, '') : ''; return h + (extra ? '<br>' + rtToHTML(extra) : ''); };
  return `<article class="dp-page">
    <div class="dp-top"><b>${esc(D.who || S.meta.me || '')}</b><span>${esc(plCourseName(k))} · ${esc(dpDayName(s))}</span></div>
    <h2>1.0 Details:</h2><div class="dp-det">${DP_DETAILS.map(([f, l]) => `<p><b>${esc(l)}:</b> ${v(f)}</p>`).join('')}</div>
    ${dpSecs().map(([n, l, f]) => `<h2>${dpSecName(n, l, true)}:</h2><div class="dp-b">${dpSecPrint(b, s, f, vb)}</div>`).join('')}
  </article>`;
}
// one section on the printed plan: a list's titles and descriptions (with minutes for timed ones), else the box
function dpSecPrint(b, s, f, vb){
  const lp = typeof dpListPrint === 'function' && typeof DP_LISTS !== 'undefined' && DP_LISTS[f] ? dpListPrint(b, s, f) : '';
  if (lp){ if (f !== 'res') return lp; const d = b.days[s] || {}, full = dpVal(b, s, f), own = String(d[f] || ''), extra = full.startsWith(own) ? full.slice(own.length).replace(/^\n/, '') : ''; return lp + (extra ? rtToHTML(extra) : ''); }
  if (f === 'struct' && typeof dpSplit === 'function' && Object.keys(dpSplit(dpVal(b, s, f)).ac).length) return rtToHTML(dpSplit(dpVal(b, s, f)).rest.trim());
  return vb(f);
}
const DP_CSS = `.dp-page{font:11pt/1.4 Arial,Helvetica,sans-serif;color:#000;break-after:page;page-break-after:always}
.dp-page:last-child{break-after:auto;page-break-after:auto}
.dp-top{text-align:center;margin-bottom:12px}.dp-top b{display:block;font-size:12pt}.dp-top span{font-size:9pt;color:#333}
.dp-page h2{font-size:11.5pt;font-weight:700;margin:14px 0 4px}
.dp-det{margin-left:.3in}.dp-det p{margin:2px 0}
.dp-b{margin-left:.3in;overflow-wrap:anywhere;min-height:.35in}.dp-b h3{font-size:12.5pt;margin:2px 0}.dp-b h4{font-size:11.5pt;margin:2px 0}.dp-b blockquote{margin:0 0 0 .3in}.dp-b a{color:inherit}
.dp-b ul,.dp-b ol{margin:2px 0;padding-left:.3in}.dp-b ul{list-style:disc}.dp-b ol{list-style:decimal}.dp-b li{margin:1px 0}
.dp-proc{width:100%;border-collapse:collapse;font-size:10.5pt}.dp-proc th,.dp-proc td{border:1px solid #000;padding:3px 6px;vertical-align:top;text-align:left}.dp-proc th{background:#eee}
.dp-items{margin:2px 0;padding-left:.3in;list-style:decimal}.dp-items li{margin:2px 0}
.dp-proc-h{margin-top:2px}.dp-proc-h ul,.dp-proc-h ol{margin:2px 0;padding-left:.25in}.dp-proc-h ul{list-style:disc}.dp-proc-h ol{list-style:decimal}.dp-proc-tot td{font-weight:700}.dp-proc-hd{display:table-row-group}.dp-proc tr{break-inside:avoid;page-break-inside:avoid}.dp-proc-end{break-inside:avoid;page-break-inside:avoid}`;
async function dpPrint(k, days){
  if (!days.length){ toast('No school days to print', 'error'); return; }
  if (typeof plChkGate === 'function' && !await plChkGate(k, days)) return;
  $('#page-style').textContent = '@page{size:letter portrait;margin:.6in}' + DP_CSS;
  $('#print-root').innerHTML = days.map(s => dpPageHTML(k, s)).join('');
  const ds = days.slice().sort();
  printAs(`${ds.length > 1 ? 'Daily plans' : 'Daily plan'} - ${plCourseName(k)} - ${plSpan(ds[0], ds[ds.length - 1])}`);
  if (framed) toast('If no print dialog opens, this preview frame is blocking it. Open it in its own tab to print.', '');
  setTimeout(() => { try { window.print(); } catch { toast('Printing is blocked here.', 'error'); } }, 60);
}
async function dpDialog(s){
  if (!plDate(s) || !plSchool(s)) return;
  const k0 = plCourse(); if (typeof dpSyncAC === 'function') dpSyncAC(plBook(k0).days[s]);
  const k = k0, b = plBook(k), d = b.days[s] || {}, D = dpDefaults(), prev = dpNear(s, -1), next = dpNear(s, 1);
  const fill = f => String(d[f] || '').trim() ? '' : dpVal(b, s, f); // what is filled in shows as gray text
  rtStyle();
  const durNow = plMeet(k).min ? `${plMeet(k).min} minutes` : String(D.dur || '');
  // files and practice pages on the day print with Materials; the list shows them as a note
  const extraRes = (() => { const full = dpVal(b, s, 'res'), own = String(d.res || ''); return own.trim() ? (full.startsWith(own) ? full.slice(own.length).replace(/^\n/, '') : '') : full; })();
  const read = (root, print, go) => ({print, go, lists:typeof dpListsRead === 'function' ? dpListsRead(root) : null, f:Object.fromEntries($$('.dp-f', root).map(t => { if (!t.classList.contains('rt-ed')) return [t.dataset.f, {t:t.value}]; const o = {}; rtSaveTo(o, 'x', t); return [t.dataset.f, {t:o.x || '', H:o.xH}]; })),
    D:{area:$('#dp-area', root).value.trim(), grade:$('#dp-grade', root).value.trim(), dur:$('#dp-dur', root).value.trim(), who:$('#dp-who', root).value.trim()}});
  // the dialog: a rail of numbered sections on the left (a dot when one has something in it), each section a card on the right
  const DP_SHORT = {obj:'Learning outcomes', strat:'Strategies', assess:'Assessments', res:'Materials', notes:'Teaching reflection', refplan:'Planning reflection'};
  const wk = f => dpShared(f) ? `<span class="dp-wk" title="Same as ${esc(dpShared(f))} in the week grid. Writing in either place fills both.">In week</span>` : '';
  const ru = f => typeof dpReuseBtn === 'function' ? dpReuseBtn(f, s) : '';
  const card = (f, n, l, inner, extra) => `<section class="dp-card" id="dp-s-${f}" data-s="${f}"><div class="dp-card-h"><h4>${n ? `<span class="dp-n">${esc(n)}</span>` : ''}${esc(l)}</h4>${wk(f)}<span class="grow"></span>${extra || ''}</div>${inner}</section>`;
  const sub = (f, label) => `<div class="dp-subf"><div class="dp-subf-h"><span class="fld-l">${esc(label)}</span>${ru(f)}</div>${rtEditor(f, rtHTMLOf(d, f), '', 2)}</div>`;
  const cu = plUnitOf(b, s);
  const details = card('det', '1.0', 'Details', `<div class="dp-grid2">
      <label class="fld"><span class="fld-l">Unit</span>${plUnitSelect(`class="inp dp-f pl-usel" data-f="unit" data-day="${s}" aria-label="Unit"`, d.unit, !cu.own && cu.u ? cu.u : '', plUnitsKnown(k))}</label>
      <div class="fld"><span class="fld-l">Topics</span>${plTagsHTML(s, d.topic, plPickOpts('topic', k, s), false)}</div></div>
    <label class="fld"><span class="fld-l">Name</span><textarea class="inp dp-f dp-name" data-f="name" rows="1" placeholder="${esc(fill('name') || 'The lesson’s name (the topic if blank)')}">${esc(d.name || '')}</textarea></label>
    <div class="dp-grid4">
      ${F('Curricular area', `<input class="inp" id="dp-area" value="${esc(D.area || '')}" title="The same on every day">`)}
      ${F('Subject/grade level', `<input class="inp" id="dp-grade" value="${esc(D.grade || '')}" placeholder="For example 10th Grade" title="The same on every day">`)}
      ${F('Duration', `<input class="inp" id="dp-dur" value="${esc(durNow)}" title="This course’s class length, every day">`)}
      ${F('Your name', `<input class="inp" id="dp-who" value="${esc(D.who || S.meta.me || '')}" title="At the top of each printed page">`)}</div>
    <p class="help m-0">Area, grade level, duration and your name are the same on every day.</p>
    ${sub('purpose', 'Purpose')}${sub('rationale', 'Rationale')}`, wk('unit'));
  const secs = dpSecs();
  const cards = secs.map(([n, l, f]) => {
    const isList = typeof dpListHTML === 'function' && DP_LISTS[f];
    const inner = isList ? dpListHTML(d, s, f, null, '', f === 'res' && extraRes ? `Also printed with this section: ${esc(extraRes.split('\n').join(', '))}` : '')
      : rtEditor(f, rtHTMLOf(d, f), fill(f) || DP_HINT[f] || '', f === 'struct' ? 6 : 3);
    return card(f, n, l, inner, f === 'struct' && isList ? '' : ru(f)); }).join('');
  const rail = [['det', '1.0', 'Details']].concat(secs.map(([n, l, f]) => [f, n, DP_SHORT[f] || l])).map(([f, n, l]) => `<button type="button" class="dp-go" data-go="${f}"><span class="dp-gn">${esc(n)}</span><span class="dp-gl">${esc(l)}</span><i class="dp-dot" aria-hidden="true"></i></button>`).join('');
  const unitNow = d.unit || cu.u || '';
  const r = await modal({title:`${PL_DOW[(plDate(s).getDay() + 6) % 7]}, ${plMDy(s)} · Daily lesson plan`, wide:true,
    body:`<div class="dp-wrap">
      <nav class="dp-rail" aria-label="Sections">${rail}
        ${typeof dpCopyIn === 'function' ? `<div class="dp-from"><span class="fld-l">Start from another day</span><input type="date" class="inp" id="dp-from" value="${dpNear(s, -1) || ''}" aria-label="Day to copy from"><button type="button" class="btn sm" id="dp-copy" title="Fills only the sections that are still empty here">Copy into empty sections</button></div>` : ''}</nav>
      <div class="dp-main">
        <p class="dp-sub">${esc(plCourseName(k))}${unitNow ? ` · ${esc(unitNow)}` : ''} · ${esc(plUS(s))}<span class="help"> · Sections marked <span class="dp-wk">In week</span> are the same boxes as the week grid.</span></p>
        ${rtBar()}
        <div class="dp-doc">${details}${cards}</div>
      </div></div>`,
    onOpen:root => { if (typeof DP_STEPS_CSS === 'string' && !$('#dp-steps-style')){ const st = document.createElement('style'); st.id = 'dp-steps-style'; st.textContent = DP_STEPS_CSS; document.head.appendChild(st); }
      dpSheetStyle(); dpSheetWire(root);
      if (typeof dpStepsWire === 'function') dpStepsWire(root, d); if (typeof dpReuseWire === 'function') dpReuseWire(root, s);
      const cp = $('#dp-copy', root); if (cp) cp.onclick = () => { const v = $('#dp-from', root).value; if (plDate(v)) dpCopyIn(root, v, k); }; },
    actions:[].concat(prev ? [{label:'← Previous day', kind:'dp-nav', run:root => read(root, false, prev)}] : [], next ? [{label:'Next day →', kind:'dp-nav', run:root => read(root, false, next)}] : [],
      [{label:'Cancel', kind:'dp-cancel', value:null}, {label:'Save and print', run:root => read(root, true)}, {label:'Save', kind:'primary', run:root => read(root, false)}])});
  if (!r) return;
  const day = b.days[s] || (b.days[s] = {});
  Object.entries(r.f).forEach(([f, v]) => { if ((f === 'unit' || f === 'topic') && String(v.t) === String(day[f] || '')) return; // an untouched dropdown keeps the box's formatting
    if (String(v.t).trim()) day[f] = v.t; else Reflect.deleteProperty(day, f); if (v.H) day[f + 'H'] = v.H; else Reflect.deleteProperty(day, f + 'H'); });
  if (r.lists) Object.entries(r.lists).forEach(([f, items]) => dpListSave(day, f, items));
  const steps = r.lists && r.lists.struct;
  if (Array.isArray(steps)){ Reflect.deleteProperty(day, 'structH');
    const st = dpStructText(steps, day);
    if (steps.length) day.steps = steps; else Reflect.deleteProperty(day, 'steps');
    if (st.text) day.struct = st.text; else Reflect.deleteProperty(day, 'struct');
    if (st.ac.length) day.structAC = st.ac; else Reflect.deleteProperty(day, 'structAC'); }
  plDayDrop(b, s);
  // a new Duration sets this course's class length (Settings → Class days and length)
  if (r.D.dur !== durNow){ const n = +(String(r.D.dur).match(/\d+/) || [0])[0], P = plData(); if (n >= 10 && n <= 240){ if (!isObj(P.meet)) P.meet = {}; P.meet[k] = Object.assign({days:plMeet(k).days}, P.meet[k], {min:n}); } }
  if (r.D.dur === durNow) Reflect.deleteProperty(r.D, 'dur');
  Object.assign(dpDefaults(), r.D);
  saveSoon(); if (S.ui.ws === 'plan') renderPlan();
  if (r.print) dpPrint(k, [s]); else if (r.go) dpDialog(r.go); else toast('Daily plan saved', 'success');
}
// The daily plan dialog as a wide sheet: section rail, cards, and the rail following the scroll
function dpSheetStyle(){
  if ($('#dp-sheet-style')) return;
  const st = document.createElement('style'); st.id = 'dp-sheet-style';
  st.textContent = `.mbox.dp-sheet{width:min(1180px,100%);height:min(92vh,1100px)}
.dp-sheet .mbody{padding:0 22px 0 0;scroll-padding-top:120px}
.dp-wrap{display:grid;grid-template-columns:224px minmax(0,1fr);gap:22px;align-items:start}
.dp-rail{position:sticky;top:0;display:grid;gap:1px;padding:4px 10px 16px 22px;max-height:100%;align-content:start}
.dp-go{display:grid;grid-template-columns:30px minmax(0,1fr) 8px;align-items:center;gap:6px;border:0;background:transparent;border-radius:8px;padding:6px 8px;font:inherit;font-size:13px;color:inherit;text-align:left;cursor:pointer}
.dp-go:hover{background:rgba(118,118,128,.1)}.dp-go.on{background:var(--soft);color:var(--brand,#0071e3);font-weight:600}
.dp-gn{color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums}.dp-go.on .dp-gn{color:inherit}
.dp-gl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dp-dot{width:7px;height:7px;border-radius:99px;background:transparent;border:1.5px solid rgba(118,118,128,.4)}.dp-go.has .dp-dot{background:#34c759;border-color:#34c759}
.dp-from{display:grid;gap:6px;margin-top:14px;padding-top:14px;border-top:1px solid var(--line)}.dp-from .inp{min-height:32px;font-size:13px;padding:3px 8px}.dp-from .btn{justify-content:center}
.dp-main{display:grid;gap:14px;padding:2px 0 22px;min-width:0}
.dp-sub{margin:0;font-size:14px;font-weight:600;color:var(--muted)}.dp-sub .help{font-weight:400}
.dp-doc{border:1px solid var(--line);border-radius:14px;background:var(--panel,#fff);padding:0 22px}
.dp-card{padding:18px 0 20px;display:grid;gap:10px;scroll-margin-top:110px;border-top:1px solid var(--line)}.dp-card:first-child{border-top:0}
.dp-card-h{display:flex;align-items:center;gap:8px;min-height:28px}.dp-card-h .grow{flex:1}
.dp-card-h h4{margin:0;font-size:15px;font-weight:650;display:flex;align-items:baseline;gap:8px;letter-spacing:-.005em}
.dp-n{font-size:12.5px;font-weight:600;color:var(--muted);font-variant-numeric:tabular-nums;min-width:22px}
.dp-wk{display:inline-block;font-size:11px;font-weight:600;line-height:1;padding:4px 7px;border-radius:99px;background:var(--soft);color:var(--brand,#0071e3);white-space:nowrap;vertical-align:1px}
.dp-card-h .dp-ru .btn{min-height:28px;font-size:12.5px;border-color:transparent;background:transparent;color:var(--muted)}.dp-card-h .dp-ru .btn:hover{background:rgba(118,118,128,.12);color:inherit}
.dp-card .dp-sec{margin:0}
.dp-grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px}
.dp-grid4{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
.dp-name{resize:none;min-height:40px;height:40px;font-weight:600;field-sizing:content}
.dp-subf{display:grid;gap:4px}.dp-subf-h{display:flex;align-items:center;gap:6px;min-height:28px}.dp-subf-h .dp-ru .btn{min-height:26px;font-size:12px;border-color:transparent;background:transparent;color:var(--muted)}
.dp-sheet .mact{align-items:center}.dp-sheet .mact .dp-cancel{margin-left:auto}
.dp-sheet .mact .dp-nav{border-color:transparent;background:transparent;color:var(--muted)}.dp-sheet .mact .dp-nav:hover{background:rgba(118,118,128,.12);color:inherit}
.dp-sheet .rtb-wrap{margin:0}
.dp-scrolling .dp-main{pointer-events:none}
@media (max-width:860px){.dp-wrap{grid-template-columns:1fr}.dp-rail{display:none}.dp-sheet .mbody{padding:0 14px}}`;
  document.head.appendChild(st);
}
function dpSheetWire(root){
  const box = $('.mbox', root), body = $('.mbody', root); if (!box || !body) return;
  box.classList.add('dp-sheet');
  const has = sec => $$('.dp-st-t, textarea.dp-f, .rt-ed', sec).some(x => String(x.isContentEditable ? x.textContent : x.value).trim()) || !!$('.pl-tag', sec) || ($('select.pl-usel', sec) || {}).value;
  const marks = () => $$('.dp-go', root).forEach(g => { const sec = $('#dp-s-' + g.dataset.go, root); g.classList.toggle('has', !!(sec && has(sec))); });
  // the rail follows the scroll with an observer (no layout reads while scrolling)
  const seen = new Map(), cards = $$('.dp-card', root); let lock = '', lockT = 0;
  const pick = () => { let cur = lock;
    if (!lock){ for (const c of cards){ const r = seen.get(c); if (r && r.top <= r.root + 130) cur = c.dataset.s; }
    if (body.scrollTop + body.clientHeight >= body.scrollHeight - 4 && cards.length) cur = cards[cards.length - 1].dataset.s; }
    $$('.dp-go', root).forEach(g => { const on = g.dataset.go === (cur || 'det'); if (g.classList.contains('on') !== on) g.classList.toggle('on', on); }); };
  if ('IntersectionObserver' in window){ const io = new IntersectionObserver(es => { const rt = body.getBoundingClientRect().top; es.forEach(e => seen.set(e.target, {top:e.boundingClientRect.top, root:rt})); pick(); }, {root:body, threshold:[0, 1], rootMargin:'0px 0px -60% 0px'});
    cards.forEach(c => io.observe(c)); }
  // while the page scrolls, the pointer doesn't light up items it passes over (hover restyling made scrolling choppy)
  let st = 0; const spy = () => { if (!box.classList.contains('dp-scrolling')) box.classList.add('dp-scrolling'); clearTimeout(st); st = setTimeout(() => { box.classList.remove('dp-scrolling'); if (!('IntersectionObserver' in window)) return; pick(); }, 140); };
  let t = 0; const later = () => { cancelAnimationFrame(t); t = requestAnimationFrame(marks); };
  root.addEventListener('input', later); root.addEventListener('change', later); root.addEventListener('click', e => { later();
    const g = e.target.closest('.dp-go'); if (!g) return; lock = g.dataset.go; clearTimeout(lockT); lockT = setTimeout(() => { lock = ''; }, 1500); pick(); const sec = $('#dp-s-' + g.dataset.go, root); if (sec){ sec.scrollIntoView({block:'start', behavior:'smooth'}); const f = $('input:not([type=hidden]), .rt-ed, textarea, select', sec); if (f) setTimeout(() => f.focus({preventScroll:true}), 350); } });
  body.addEventListener('scroll', spy, {passive:true}); body.addEventListener('wheel', () => { if (lock){ lock = ''; clearTimeout(lockT); } }, {passive:true}); marks();
}
// the school day before (dir -1) or after (dir 1), within six weeks
function dpNear(s, dir){ for (let i = 1; i <= 42; i++){ const x = plAdd(s, dir * i); if (plSchool(x)) return x; } return ''; }
async function dpPrintRange(){
  const mon = plWeek();
  const r = await modal({title:'Print daily lesson plans',
    body:`<p class="help mt-0">One page per school day, in your daily template.</p><div class="flex gap-3 flex-wrap">${F('From', `<input type="date" class="inp" id="dp-a" value="${mon}">`)}${F('To', `<input type="date" class="inp" id="dp-z" value="${plAdd(mon, 4)}">`)}</div>`,
    actions:[{label:'Cancel', value:null}, {label:'Print', kind:'primary', run:root => ({a:$('#dp-a', root).value, z:$('#dp-z', root).value})}]});
  if (!r || !plDate(r.a) || !plDate(r.z) || r.z < r.a) return;
  dpPrint(plCourse(), plSchoolDays(r.a, r.z).slice(0, 60));
}
Object.assign(ACT, {'dp-open':b => dpDialog(b.dataset.d), 'dp-print':() => dpPrintRange()});
