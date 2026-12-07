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
    ${DP_SECS.map(([n, l, f]) => `<h2>${dpSecName(n, l, true)}:</h2><div class="dp-b">${dpSecPrint(b, s, f, vb)}</div>`).join('')}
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
  const box = (f, label, rows, ph) => `<label class="fld"><span class="fld-l">${esc(label)}${DP_SHARED[f] ? ` <span class="help">(same as ${esc(DP_SHARED[f])} in the week)</span>` : ''}</span><textarea class="inp dp-f" data-f="${f}" rows="${rows}"${ph ? ` placeholder="${esc(ph)}"` : ''}>${esc(d[f] || '')}</textarea></label>`;
  const fill = f => String(d[f] || '').trim() ? '' : dpVal(b, s, f); // what is filled in shows as gray text
  // every box but the name edits formatting (richtext.js); the week grid shows it as **bold**, *italics*, __underline__ and - lists
  const rich = (f, label, rows, ph) => `<div class="fld"><span class="fld-l">${esc(label)}${DP_SHARED[f] ? ` <span class="help">(same as ${esc(DP_SHARED[f])} in the week)</span>` : ''}${typeof dpReuseBtn === 'function' ? dpReuseBtn(f, s) : ''}</span>${rtEditor(f, rtHTMLOf(d, f), ph, rows)}</div>`;
  rtStyle();
  const durNow = plMeet(k).min ? `${plMeet(k).min} minutes` : String(D.dur || '');
  // files and practice pages on the day print with Materials; the list shows them as a note
  const extraRes = (() => { const full = dpVal(b, s, 'res'), own = String(d.res || ''); return own.trim() ? (full.startsWith(own) ? full.slice(own.length).replace(/^\n/, '') : '') : full; })();
  const read = (root, print, go) => ({print, go, lists:typeof dpListsRead === 'function' ? dpListsRead(root) : null, f:Object.fromEntries($$('.dp-f', root).map(t => { if (!t.classList.contains('rt-ed')) return [t.dataset.f, {t:t.value}]; const o = {}; rtSaveTo(o, 'x', t); return [t.dataset.f, {t:o.x || '', H:o.xH}]; })),
    D:{area:$('#dp-area', root).value.trim(), grade:$('#dp-grade', root).value.trim(), dur:$('#dp-dur', root).value.trim(), who:$('#dp-who', root).value.trim()}});
  const r = await modal({title:`Daily lesson plan, ${dpDayName(s)}`, wide:true,
    body:`<div class="grid gap-2">
      <p class="help m-0">Your daily template. Each section is a list: give each item a title and, if you like, a description. The week grid shows the titles; sections marked “same as” are the week grid’s boxes. The anticipatory set, procedures and closure have minutes, which add up against your period. Select text in a description and use the toolbar for fonts, sizes, colors, lists and links.</p>
      ${rtBar()}
      ${typeof dpCopyIn === 'function' ? `<div class="dp-tools"><span class="help">Start from another day’s plan:</span><input type="date" class="inp" id="dp-from" value="${dpNear(s, -1) || ''}" aria-label="Day to copy from" style="width:auto"><button type="button" class="btn sm" id="dp-copy">Copy into empty boxes</button></div>` : ''}
      <h4 class="m-0">1.0 Details</h4>
      ${(() => { const cu = plUnitOf(b, s); return `<div class="grid gap-2" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))"><label class="fld"><span class="fld-l">Unit <span class="help">(same as in the week)</span></span>${plUnitSelect(`class="inp dp-f pl-usel" data-f="unit" data-day="${s}" aria-label="Unit"`, d.unit, !cu.own && cu.u ? cu.u : '', plUnitsKnown(k))}</label>
        <div class="fld"><span class="fld-l">Topics <span class="help">(same as in the week)</span></span>${plTagsHTML(s, d.topic, plPickOpts('topic', k, s), false)}</div></div>`; })()}
      ${box('name', 'Name', 1, fill('name') || 'The lesson’s name (the topic if blank)')}
      <div class="grid gap-2" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">
        ${F('Curricular Area <span class="help">(every day)</span>', `<input class="inp" id="dp-area" value="${esc(D.area || '')}">`)}
        ${F('Subject/Grade Level <span class="help">(every day)</span>', `<input class="inp" id="dp-grade" value="${esc(D.grade || '')}" placeholder="For example 10th Grade">`)}
        ${F('Duration <span class="help">(this course, every day)</span>', `<input class="inp" id="dp-dur" value="${esc(durNow)}">`)}
        ${F('Your name <span class="help">(top of each page)</span>', `<input class="inp" id="dp-who" value="${esc(D.who || S.meta.me || '')}">`)}</div>
      ${rich('purpose', 'Purpose', 2, '')}${rich('rationale', 'Rationale', 2, '')}
      ${DP_SECS.map(([n, l, f]) => typeof dpListHTML === 'function' && DP_LISTS[f] ? dpListHTML(d, s, f, dpSecName(n, l), DP_SHARED[f] ? `same as ${DP_SHARED[f]} in the week` : '', f === 'res' && extraRes ? `Also printed with this section: ${esc(extraRes.split('\n').join(', '))}` : '') : rich(f, dpSecName(n, l), f === 'struct' ? 6 : 3, fill(f) || DP_HINT[f] || '')).join('')}
    </div>`,
    onOpen:root => { if (typeof DP_STEPS_CSS === 'string' && !$('#dp-steps-style')){ const st = document.createElement('style'); st.id = 'dp-steps-style'; st.textContent = DP_STEPS_CSS; document.head.appendChild(st); }
      if (typeof dpStepsWire === 'function') dpStepsWire(root, d); if (typeof dpReuseWire === 'function') dpReuseWire(root, s);
      const cp = $('#dp-copy', root); if (cp) cp.onclick = () => { const v = $('#dp-from', root).value; if (plDate(v)) dpCopyIn(root, v, k); }; },
    actions:[{label:'Cancel', value:null}].concat(prev ? [{label:'← Save, previous day', run:root => read(root, false, prev)}] : [], next ? [{label:'Save, next day →', run:root => read(root, false, next)}] : [],
      [{label:'Save and print', run:root => read(root, true)}, {label:'Save', kind:'primary', run:root => read(root, false)}])});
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
