/* ---------- Sub plans: one printed page per course for a substitute, from a day's lesson plan ----------
   The page holds the day's unit, topic, objectives, lesson structure (as a checklist), resources, practice pages and
   homework, the teacher's standing notes for any sub (attendance, where things are, emergencies), and, when the plan
   is empty, the teacher's own emergency activity. With class rosters, each period gets an attendance list.
   The standing notes and the emergency activity are saved with the plans (S.meta.planner.sub). Nothing is written for the teacher. */
function spData(){ const P = plData(); if (!isObj(P.sub)) P.sub = {notes:'', emergency:''}; return P.sub; }
const spLines = t => String(t || '').split('\n').map(x => (typeof rtLine === 'function' ? rtLine(x) : x).trim()).filter(Boolean);
const spHost = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
const spNoUrls = t => String(t || '').replace(/https?:\/\/\S+/g, m => spHost(m));
function spRoster(p){ const ro = typeof rosterForPeriod === 'function' ? rosterForPeriod(p) : null; return ro ? (ro.students || []).map(x => typeof x === 'string' ? x : (x && x.name) || '').filter(Boolean) : []; }
function spPageHTML(k, s, o){
  const b = plBook(k), d = b.days[s] || {}, u = plUnitOf(b, s).u, std = String(d.std || '').trim() || plUnitStd(b, u);
  const empty = plEmpty(d), sub = spData(), pers = typeof coursePeriods === 'function' && k !== 'mine' ? coursePeriods(k) : [];
  const day = `${PL_DOW[(plDate(s).getDay() + 6) % 7]} ${plUS(s)}`;
  const files = typeof plDayFiles === 'function' ? plDayFiles(d, undefined, b, s) : [];
  const urls = files.map(x => x.u).concat((String(d.res || '') + '\n' + String(d.hw || '')).match(/https?:\/\/[^\s<>"')]+/g) || []);
  const fileList = f => files.filter(x => x.f === f).length ? list(files.filter(x => x.f === f).map(x => x.name).join('\n')) : '';
  const pracs = typeof plPracOf === 'function' ? ['res', 'hw'].flatMap(f => plPracOf(d, f).map(p => ({f, rec:plPracRec(p.sid), t:p.t}))) : [];
  const sec = (h, body) => body ? `<section class="sp-s"><h2>${h}</h2>${body}</section>` : '';
  const list = t => { const ls = spLines(t); return ls.length ? `<ul>${ls.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''; };
  const steps = ls => ls.length ? `<ol class="sp-steps">${ls.map(l => `<li><span class="sp-box"></span>${esc(l)}</li>`).join('')}</ol>` : '';
  const prac = pracs.map(x => { const link = x.rec && x.rec.link, qr = link && typeof qrSVG === 'function' ? qrSVG(link, link.length > 300 ? 170 : 120) : ''; // longer links make denser codes, printed bigger so a phone can read them
    return `<div class="sp-pr">${qr ? `<div class="sp-qr">${qr}</div>` : ''}<div><b>${esc(plPracName((x.rec && x.rec.title) || x.t || 'Practice page'))}</b>${x.f === 'hw' ? ' (homework)' : ''}<br>${qr ? 'Students scan the code or open it from Google Classroom.' : 'Students open it from Google Classroom.'}</div></div>`; }).join('');
  const rosters = o.roster ? pers.map(p => [p, spRoster(p)]).filter(([, ns]) => ns.length) : [];
  const timed = typeof dpTimedText === 'function' ? dpTimedText(d) : d.struct;
  const structLs = spLines(timed).length ? spLines(timed) : spLines((plData().types.find(t => t.k === d.type) || {}).struct);
  const today = empty
    ? sec('Today', sub.emergency.trim() ? list(sub.emergency) : '<p>There is no plan for this day.</p>')
    : sec('Today', `<p>${[u && `<b>Unit:</b> ${esc(u)}`, d.topic && `<b>Topic:</b> ${esc(spLines(d.topic).join('; '))}`].filter(Boolean).join(' &nbsp;·&nbsp; ')}</p>${d.obj ? `<p><b>Objectives:</b></p>${list(d.obj)}` : ''}${o.std && std ? `<p class="sp-std"><b>Standards:</b> ${esc(spLines(std).join('; '))}</p>` : ''}`)
      + sec('What to do', structLs.length ? steps(structLs) : sub.emergency.trim() ? `<p>No steps are planned for this day. Use this activity:</p>${steps(spLines(sub.emergency))}` : '')
      + sec('Materials and links', (d.res ? list(spNoUrls(d.res)) : '') + fileList('res') + (d.book ? `<p><b>Textbook pages:</b></p>${list(spNoUrls(d.book))}` : '') + prac + (typeof plLinksOf === 'function' && plLinksOf(d).length ? list(plLinksOf(d).map(plLinkName).join('\n')) : ''))
      + sec('Homework', (d.hw ? list(spNoUrls(d.hw)) : '') + fileList('hw'));
  return `<article class="sp-page">
    <header class="sp-h"><div><div class="sp-k">Substitute plan</div><h1>${esc(plCourseName(k))}${pers.length ? ` · ${esc(pers.join(', '))}` : ''}</h1></div><div class="sp-d">${esc(day)}${S.meta.me ? `<br>${esc(S.meta.me)}` : ''}</div></header>
    ${today}
    ${sec('Notes for the sub', list(sub.notes))}
    ${urls.length ? `<p class="sp-foot">Links: ${urls.map(x => esc(x)).join(' · ')}</p>` : ''}
    ${rosters.map(([p, ns]) => `<section class="sp-s sp-ro"><h2>${esc(p)} attendance</h2><div class="sp-names">${ns.map(n => `<div><span class="sp-box"></span>${esc(n)}</div>`).join('')}</div></section>`).join('')}
    <section class="sp-s"><h2>How did it go?</h2><div class="sp-lines">${'<i></i>'.repeat(4)}</div></section>
  </article>`;
}
const SP_CSS = `.sp-page{font:11.5pt/1.4 Inter,system-ui,sans-serif;color:#000;page-break-after:always;break-after:page}
.sp-page:last-child{page-break-after:auto;break-after:auto}
.sp-h{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #000;padding-bottom:6px;margin-bottom:10px}
.sp-h h1{font-size:18pt;margin:0}.sp-k{font-size:9.5pt;text-transform:uppercase;letter-spacing:.08em;font-weight:700}.sp-d{text-align:right;font-weight:600}
.sp-s{margin:0 0 10px;break-inside:avoid}.sp-s h2{font-size:12pt;margin:0 0 4px;border-bottom:1px solid #999}
.sp-s p{margin:3px 0}.sp-s ul{margin:2px 0 2px 18px;padding:0}.sp-std{font-size:9.5pt}
.sp-steps{list-style:none;margin:0;padding:0}.sp-steps li{display:flex;align-items:flex-start;margin:3px 0}
.sp-box{display:inline-block;flex:none;width:11px;height:11px;border:1.3px solid #000;margin:3px 8px 0 0}
.sp-pr{display:flex;gap:10px;align-items:center;margin:6px 0}.sp-qr{width:1.1in;height:1.1in}.sp-qr svg{width:100%;height:100%}
.sp-names{columns:3;font-size:10pt}.sp-names div{break-inside:avoid;margin:1px 0}
.sp-lines i{display:block;height:.3in;border-bottom:1px solid #888}
.sp-foot{font-size:8pt;color:#333;overflow-wrap:anywhere}`;
async function subPlanDialog(s){
  const cs = plCourses(), sub = spData();
  s = plDate(s) ? s : plISO(new Date()); for (let i = 0; i < 14 && !plSchool(s); i++) s = plAdd(s, 1);
  const hasRo = (S.rosters || []).length > 0;
  const r = await modal({title:'Sub plans', wide:true,
    body:`<div class="grid gap-3"><p class="help m-0">One printed page per course from that day's plan, for a substitute. Your notes below are saved and go on every sub plan.</p>
      <div class="flex gap-3 flex-wrap items-end">${F('Day', `<input type="date" class="inp" id="sp-d" value="${s}" style="width:auto">`)}
        ${cs.length > 1 ? `<fieldset class="fld m-0"><legend class="fld-l">Courses</legend><div class="flex gap-3">${cs.map(c => `<label class="tog"><input type="checkbox" class="sp-k" value="${c}" checked><span>${esc(plCourseName(c))}</span></label>`).join('')}</div></fieldset>` : ''}</div>
      ${F('Notes for any sub', `<textarea class="inp" id="sp-notes" rows="4" placeholder="Attendance, where the seating charts are, who to call, fire drill route…">${esc(sub.notes)}</textarea>`)}
      ${F('If a day has no plan (emergency plan)', `<textarea class="inp" id="sp-em" rows="3" placeholder="Your standing activity, one step per line">${esc(sub.emergency)}</textarea>`)}
      <div class="flex gap-4 flex-wrap"><label class="tog"><input type="checkbox" id="sp-std"><span>Include standards</span></label>${hasRo ? '<label class="tog"><input type="checkbox" id="sp-ro" checked><span>Attendance list for each period</span></label>' : '<span class="help">Add classes in Grading to get attendance lists.</span>'}</div></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Print', kind:'primary', run:root => ({d:$('#sp-d', root).value, ks:cs.length > 1 ? $$('.sp-k', root).filter(x => x.checked).map(x => x.value) : cs,
      notes:$('#sp-notes', root).value, em:$('#sp-em', root).value, std:$('#sp-std', root).checked, roster:!!($('#sp-ro', root) || {}).checked})}]});
  if (!r) return;
  sub.notes = r.notes; sub.emergency = r.em; saveSoon();
  if (!plDate(r.d) || !r.ks.length){ toast('Pick a day and a course', 'error'); return; }
  $('#page-style').textContent = '@page{size:letter portrait;margin:.5in}' + SP_CSS;
  $('#print-root').innerHTML = r.ks.map(k => spPageHTML(k, r.d, r)).join('');
  printAs(`Sub plans - ${r.ks.length === 1 ? plCourseName(r.ks[0]) + ' - ' : ''}${plSpan(r.d)}`);
  if (framed) toast('If no print dialog opens, this preview frame is blocking it. Open EZA Physics in its own tab to print.', '');
  setTimeout(() => { try { window.print(); } catch { toast('Printing is blocked here.', 'error'); } }, 60);
}
Object.assign(ACT, {'sp-print':b => subPlanDialog(b && b.dataset && b.dataset.d)});
