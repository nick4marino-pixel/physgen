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
// the periods a course's sub plan covers: the ones tied to it in Classes. With one course and none tied, every class list.
function spPeriods(k){
  const tied = typeof coursePeriods === 'function' && k !== 'mine' ? coursePeriods(k) : [];
  if (tied.length || plCourses().length > 1) return tied;
  return (S.rosters || []).map(r => String(r.period || r.name || '').trim()).filter(Boolean);
}
// a class's latest chart made in Seating charts (imported charts have no room map to print)
function spChart(ro){
  if (!ro || !ro.id || typeof seatData !== 'function') return null;
  const c = seatData().cls[ro.id]; if (!isObj(c) || !Array.isArray(c.charts)) return null;
  const ch = seatLatest(c); return ch && isObj(ch.seats) ? {c, ch} : null;
}
function spPageHTML(k, s, o){
  const b = plBook(k), d = b.days[s] || {}, u = plUnitOf(b, s).u, std = String(d.std || '').trim() || plUnitStd(b, u);
  const empty = plEmpty(d), sub = spData(), pers = spPeriods(k);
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
  </article>${o.seat ? spSeatPages(pers, o) : ''}`;
}
// each period's seating chart after its sub plan, on a landscape page (or portrait for a tall room), with the A-Z list
function spSeatPages(pers, o){
  if (typeof seatPrintPage !== 'function') return '';
  return pers.map(p => { const ro = typeof rosterForPeriod === 'function' ? rosterForPeriod(p) : null, x = spChart(ro); if (!x) return '';
    const M = seatModel(seatRoomOfChart(x.c, x.ch)), [a0, b0, a1, b1] = M.box, port = (b1 - b0) > (a1 - a0) * 1.05;
    return `<div class="sp-seat${port ? ' port' : ''}">${seatPrintPage(ro, x.c, x.ch, {port, flip:!!S.ui.seatFlip, list:true})}</div>`; }).join('');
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
.sp-foot{font-size:8pt;color:#333;overflow-wrap:anywhere}
@page spseat{size:letter landscape;margin:.4in}@page spseatp{size:letter portrait;margin:.4in}
.sp-seat{page:spseat;break-before:page}.sp-seat.port{page:spseatp}.sp-seat .spp:last-child{page-break-after:always;break-after:page}
.sp-page:has(+.sp-seat){page-break-after:auto;break-after:auto}.sp-seat:last-child .spp:last-child{page-break-after:auto;break-after:auto}`;
async function subPlanDialog(s){
  const cs = plCourses(), sub = spData();
  s = plDate(s) ? s : plISO(new Date()); for (let i = 0; i < 14 && !plSchool(s); i++) s = plAdd(s, 1);
  const hasRo = (S.rosters || []).length > 0, hasSeat = (S.rosters || []).some(ro => spChart(ro));
  let check = false;
  scStyle();
  const r = await modal({title:'Sub plans', wide:true,
    body:`<div class="grid gap-3"><p class="help m-0">One printed page per course from that day's plan, for a substitute. Your notes below are saved and go on every sub plan.</p>
      <div class="flex gap-3 flex-wrap items-end">${F('Day', `<input type="date" class="inp" id="sp-d" value="${s}" style="width:auto">`)}
        ${cs.length > 1 ? `<fieldset class="fld m-0"><legend class="fld-l">Courses</legend><div class="flex gap-3">${cs.map(c => `<label class="tog"><input type="checkbox" class="sp-k" value="${c}" checked><span>${esc(plCourseName(c))}</span></label>`).join('')}</div></fieldset>` : ''}</div>
      ${F('Notes for any sub', `<textarea class="inp" id="sp-notes" rows="4" placeholder="Attendance, where the seating charts are, who to call, fire drill route…">${esc(sub.notes)}</textarea>`)}
      ${F('If a day has no plan (emergency plan)', `<textarea class="inp" id="sp-em" rows="3" placeholder="Your standing activity, one step per line">${esc(sub.emergency)}</textarea>`)}
      <div class="flex gap-4 flex-wrap"><label class="tog"><input type="checkbox" id="sp-std"><span>Include standards</span></label>${hasRo ? '<label class="tog"><input type="checkbox" id="sp-ro" checked><span>Attendance list for each period</span></label>' : '<span class="help">Add classes in Grading to get attendance lists.</span>'}${hasSeat ? '<label class="tog"><input type="checkbox" id="sp-seat" checked><span>Seating chart for each period</span></label>' : ''}</div>
      <div class="sc-mini"><span>${esc(scSummary(scRun(10)).line)}</span><button type="button" class="btn sm" data-sp-check>Check-up…</button></div></div>`,
    onOpen:root => root.addEventListener('click', e => { if (!e.target.closest('[data-sp-check]')) return; check = true; sub.notes = $('#sp-notes', root).value; sub.emergency = $('#sp-em', root).value; saveSoon(); const x = $('[data-mi="0"]', root); if (x) x.click(); }),
    actions:[{label:'Cancel', value:null}, {label:'Print', kind:'primary', run:root => ({d:$('#sp-d', root).value, ks:cs.length > 1 ? $$('.sp-k', root).filter(x => x.checked).map(x => x.value) : cs,
      notes:$('#sp-notes', root).value, em:$('#sp-em', root).value, std:$('#sp-std', root).checked, roster:!!($('#sp-ro', root) || {}).checked, seat:!!($('#sp-seat', root) || {}).checked})}]});
  if (check){ scDialog(); return; }
  if (!r) return;
  sub.notes = r.notes; sub.emergency = r.em; saveSoon();
  if (!plDate(r.d) || !r.ks.length){ toast('Pick a day and a course', 'error'); return; }
  $('#page-style').textContent = '@page{size:letter portrait;margin:.5in}' + SP_CSS + (r.seat && typeof SEAT_PRINT_CSS === 'string' ? SEAT_PRINT_CSS : '');
  $('#print-root').innerHTML = r.ks.map(k => spPageHTML(k, r.d, r)).join('');
  printAs(`Sub plans - ${r.ks.length === 1 ? plCourseName(r.ks[0]) + ' - ' : ''}${plSpan(r.d)}`);
  if (framed) toast('If no print dialog opens, this preview frame is blocking it. Open EZA Physics in its own tab to print.', '');
  setTimeout(() => { try { window.print(); } catch { toast('Printing is blocked here.', 'error'); } }, 60);
}
Object.assign(ACT, {'sp-print':b => subPlanDialog(b && b.dataset && b.dataset.d)});

/* ---------- Sub plan check-up: could a substitute run the coming days? ----------
   Rules only, no AI: it reads the teacher's own plans, sub notes, emergency plan, class lists and seating charts and lists
   what a sub would be missing. "x" items leave the sub stuck (no steps, no emergency plan, a practice page with no link);
   "!" items are worth a look (steps that need the teacher, like notes or a demo; "TBD"; no materials listed). */
const SC_NEEDS_YOU = /\b(notes|lecture|demo|demos|demonstrat\w*|lab|labs|experiment|teach|explain|i will|i'll|discuss(?:ion)?)\b/i;
const SC_ALONE = /\b(video|worksheet|handout|reading|read|packet|guided|practice page|classroom|copies|textbook|book|page|pages|edpuzzle|slides posted)\b/i;
const SC_TBD = /\b(tbd|tba|todo|to do|fill in)\b|\?\?|\bxxx\b/i;
const scLines = t => spLines(t).map(l => l.replace(/\s*\(\s*\d+\s*min\w*\s*\)\s*$/i, '').trim()).filter(Boolean);
// the standing items every sub plan needs
function scStanding(){
  const sub = spData(), out = [], em = spLines(sub.emergency), notes = String(sub.notes || '');
  if (!em.length) out.push({l:'x', t:'No emergency plan. On a day with no plan the sub has nothing for students to do. Write a standing activity students can do alone, one step per line.', fix:'notes'});
  else if (em.length < 2) out.push({l:'!', t:'The emergency plan is one line. Add the steps and where the copies or links are.', fix:'notes'});
  if (!notes.trim()) out.push({l:'x', t:'No notes for the sub: how to take attendance, where things are, who to call for help, and what to do in a fire drill or lockdown.', fix:'notes'});
  else {
    if (!/attend|roll|absent|sign.?in/i.test(notes)) out.push({l:'!', t:'Your sub notes don’t say how to take attendance.', fix:'notes'});
    if (!/fire|drill|emergenc|lockdown|evacuat|shelter/i.test(notes)) out.push({l:'!', t:'Your sub notes don’t say what to do in a fire drill or emergency.', fix:'notes'});
    if (!/call|phone|office|ext\b|extension|next door|neighbor|room\s*\d|help/i.test(notes)) out.push({l:'!', t:'Your sub notes don’t say who to ask for help (the office, a teacher next door, a phone extension).', fix:'notes'});
  }
  return out;
}
// each period the sub will teach: a class list for attendance and a seating chart
function scClasses(){
  const out = [], seen = new Set();
  plCourses().forEach(k => spPeriods(k).forEach(p => { const key = typeof perKey === 'function' ? perKey(p) : p; if (seen.has(key)) return; seen.add(key);
    const ro = typeof rosterForPeriod === 'function' ? rosterForPeriod(p) : null, items = [];
    if (!ro || !(ro.students || []).length) items.push({l:'x', t:'No class list, so the sub plan has no attendance list.', fix:'rosters'});
    else if (typeof seatData === 'function'){
      const x = spChart(ro);
      if (!x) items.push({l:'!', t:'No seating chart made in Seating charts. A sub learns names much faster with one.', fix:'seat', id:ro.id});
      else { const sat = new Set(Object.values(x.ch.seats).map(seatNorm)), skip = new Set(((x.c.rules || {}).skip || []).map(seatNorm));
        const off = seatNames(ro).filter(n => !sat.has(seatNorm(n)) && !skip.has(seatNorm(n)));
        if (off.length) items.push({l:'!', t:`${off.length === 1 ? '1 student isn’t' : `${off.length} students aren’t`} on the seating chart: ${off.slice(0, 4).join(', ')}${off.length > 4 ? '…' : ''}.`, fix:'seat', id:ro.id}); }
    }
    out.push({p, k, ro, items}); }));
  return out;
}
// one day of one course
function scDay(k, s){
  const b = plBook(k), d = b.days[s] || {}, sub = spData(), out = [], hasEm = spLines(sub.emergency).length > 0;
  if (plEmpty(d)){ out.push(hasEm ? {l:'!', np:true, t:'No plan yet. The sub plan will use your emergency plan.'} : {l:'x', np:true, t:'No plan, and no emergency plan to fall back on.'}); return out; }
  const own = spLines(typeof dpTimedText === 'function' ? dpTimedText(d) : d.struct), steps = scLines(own.join('\n'));
  const type = (plData().types.find(t => t.k === d.type) || {});
  if (!steps.length) out.push(type.struct ? {l:'!', t:`No steps of its own: the sub plan shows the usual “${type.n}” steps. Say what students do today.`} : hasEm ? {l:'!', t:'No steps for the sub to follow. The sub plan will use your emergency activity.'} : {l:'x', t:'No steps for the sub to follow (Lesson structure is empty).'});
  steps.filter(l => SC_NEEDS_YOU.test(l) && !SC_ALONE.test(l)).slice(0, 3).forEach(l => out.push({l:'!', t:`“${l}” may need you. Give the sub something students can do alone, like a video, a reading or a worksheet, and say where it is.`}));
  if (!String(d.topic || '').trim() && !String(d.obj || '').trim()) out.push({l:'!', t:'No topic or objective, so the sub can’t tell students what today is about.'});
  const pracs = PL_PRAC.flatMap(f => plPracOf(d, f));
  pracs.forEach(p => { const rec = plPracRec(p.sid), n = plPracName((rec && rec.title) || p.t || 'Practice page');
    if (!rec) out.push({l:'x', t:`The practice page “${n}” was deleted. Students have nothing to open.`});
    else if (!rec.link) out.push({l:'x', t:`The practice page “${n}” has no student link yet, so it prints with no code to scan.`}); });
  (typeof plLinksOf === 'function' ? plLinksOf(d) : []).forEach(l => { if (typeof plLinkRec === 'function' && !plLinkRec(l)) out.push({l:'x', t:`“${plLinkName(l)}” was deleted.`}); });
  const files = typeof plDayFiles === 'function' ? plDayFiles(d, undefined, b, s) : [];
  if (!String(d.res || '').trim() && !String(d.book || '').trim() && !pracs.length && !files.length && !(typeof plLinksOf === 'function' && plLinksOf(d).length))
    out.push({l:'!', t:'No materials listed. If students need a handout, a lab kit or the textbook, say where it is.'});
  const tbd = ['topic', 'obj', 'res', 'hw', 'book'].map(f => d[f]).concat(own).find(v => SC_TBD.test(String(v || '')));
  if (tbd) out.push({l:'!', t:`Still says “${String(tbd).match(SC_TBD)[0]}”. Finish it before a sub sees it.`});
  return out;
}
// the next n class days of every course, from today
function scRun(n = 10){
  const today = localDay(), days = [];
  plCourses().forEach(k => { let s = today; for (let i = 0, got = 0; got < n && i < 120; i++, s = plAdd(s, 1)) if (plClassDay(s, k)){ got++; days.push({k, s, items:scDay(k, s)}); } });
  days.sort((a, b) => a.s.localeCompare(b.s) || plCourses().indexOf(a.k) - plCourses().indexOf(b.k));
  return {n, standing:scStanding(), classes:scClasses(), days};
}
function scSummary(R){
  const stuck = R.days.filter(x => x.items.some(i => i.l === 'x')).length, look = R.days.filter(x => x.items.length && !x.items.some(i => i.l === 'x')).length;
  const ready = R.days.length - stuck - look, other = R.standing.length + R.classes.reduce((a, c) => a + c.items.length, 0);
  const each = plCourses().length > 1 ? ' in each course' : '', parts = [`${ready} ready for a sub`, stuck && `${stuck} a sub couldn’t run`, look && `${look} worth a look`].filter(Boolean);
  const line = !R.days.length ? 'No class days coming up.' : !stuck && !look && !other ? `A sub could run every one of your next ${R.n} class days${each}.`
    : `Next ${R.n} class days${each}: ${parts.join(', ')}.${other ? ` ${other} thing${other === 1 ? '' : 's'} to fix for any sub.` : ''}`;
  return {stuck, look, ready, other, line};
}
const SC_CSS = `.sc-mini{display:flex;gap:10px;align-items:center;justify-content:space-between;border-top:1px solid var(--line);padding-top:10px;font-size:13.5px}
.sc-sum{margin:0 0 4px;font-weight:600}.sc-h{display:flex;align-items:center;gap:10px;margin:14px 0 6px}.sc-h h4{margin:0;font-size:14px}.sc-h .grow{flex:1}
.sc-list{list-style:none;margin:0;padding:0;display:grid;gap:6px}.sc-row{border:1px solid var(--line);border-radius:10px;padding:8px 10px}
.sc-rh{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.sc-rh b{font-size:13.5px}.sc-rh .grow{flex:1}
.sc-it{display:flex;gap:8px;align-items:flex-start;margin:5px 0 0;font-size:13.5px;line-height:1.35}
.sc-ic{flex:none;width:18px;height:18px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;margin-top:1px}
.sc-ic.x{background:#b42318;color:#fff}.sc-ic.w{background:#f5c04a;color:#3b2a00}.sc-ic.ok{background:#1f7a4d;color:#fff}
.sc-tag{font-size:12px;font-weight:600;padding:1px 8px;border-radius:999px;border:1px solid var(--line)}
.sc-ok{color:var(--muted,#555);font-size:13px;margin:4px 0 0}`;
function scStyle(){ if (!$('#sc-style')){ const st = document.createElement('style'); st.id = 'sc-style'; st.textContent = SC_CSS; document.head.appendChild(st); } }
const scIcon = l => l === 'x' ? '<span class="sc-ic x" aria-label="A sub couldn’t run this" title="A sub couldn’t run this">×</span>' : l === '!' ? '<span class="sc-ic w" aria-label="Worth a look" title="Worth a look">!</span>' : '<span class="sc-ic ok" aria-label="Ready" title="Ready">✓</span>';
const scItems = its => its.map(i => `<div class="sc-it">${scIcon(i.l)}<span>${esc(i.t)}</span></div>`).join('');
async function scDialog(n){
  n = [5, 10, 20].includes(+n) ? +n : (S.ui.scN || 10); S.ui.scN = n;
  scStyle();
  const R = scRun(n), Sm = scSummary(R), multi = plCourses().length > 1;
  const cls = R.classes.filter(c => c.items.length), clsOk = R.classes.length - cls.length;
  const dayRow = x => { const st = x.items.some(i => i.l === 'x') ? 'x' : x.items.length ? '!' : 'ok';
    return `<li class="sc-row"><div class="sc-rh">${scIcon(st)}<b>${plDowOf(x.s)} ${plUS(x.s)}</b>${multi ? `<span class="sc-tag">${esc(plCourseName(x.k))}</span>` : ''}<span class="grow"></span>
      <button type="button" class="btn sm" data-sc="day" data-k="${esc(x.k)}" data-d="${x.s}">Daily plan</button><button type="button" class="btn sm" data-sc="print" data-d="${x.s}">Sub plan…</button></div>
      ${x.items.length ? scItems(x.items) : '<p class="sc-ok">Ready: steps, materials and links are all there.</p>'}</li>`; };
  // days with no plan at all: one row per course, listing the dates
  const np = x => x.items.length === 1 && x.items[0].np, bad = R.days.filter(x => x.items.length && !np(x)), good = R.days.filter(x => !x.items.length);
  const none = plCourses().map(k => ({k, ds:R.days.filter(x => x.k === k && np(x))})).filter(g => g.ds.length);
  const noneRow = g => { const l = g.ds[0].items[0].l; return `<li class="sc-row"><div class="sc-rh">${scIcon(l)}<b>No plan yet${multi ? `: ${esc(plCourseName(g.k))}` : ''}</b><span class="grow"></span><button type="button" class="btn sm" data-sc="day" data-k="${esc(g.k)}" data-d="${g.ds[0].s}">Daily plan</button></div>
    <div class="sc-it"><span>${g.ds.map(x => `${plDowOf(x.s).slice(0, 3)} ${plMD(x.s)}`).join(', ')}. ${l === 'x' ? 'With no emergency plan either, a sub would have nothing for students to do.' : 'A sub plan on these days uses your emergency plan.'}</span></div></li>`; };
  let go = null;
  await modal({title:'Sub plan check-up', wide:true,
    body:`<p class="sc-sum">${esc(Sm.line)}</p>
      <p class="help mt-0">If you’re out tomorrow, could a substitute run your class from the printed sub plan? This lists what a sub would be missing. It only reads your own plans, notes, class lists and seating charts.</p>
      <div class="sc-h"><h4>Every sub plan</h4><span class="grow"></span><button type="button" class="btn sm" data-sc="notes">Sub notes and emergency plan…</button></div>
      ${R.standing.length ? `<div class="sc-row">${scItems(R.standing)}</div>` : `<div class="sc-row"><div class="sc-it">${scIcon('ok')}<span>Your sub notes and emergency plan are written.</span></div></div>`}
      ${R.classes.length ? `<div class="sc-h"><h4>Classes</h4></div><ul class="sc-list">${cls.map(c => `<li class="sc-row"><div class="sc-rh">${scIcon(c.items.some(i => i.l === 'x') ? 'x' : '!')}<b>${esc(c.ro ? c.ro.name : /^\d/.test(c.p) ? 'Period ' + c.p : c.p)}</b><span class="grow"></span>${c.items.some(i => i.fix === 'seat') ? `<button type="button" class="btn sm" data-sc="seat" data-id="${esc((c.items.find(i => i.id) || {}).id || '')}">Seating charts</button>` : '<button type="button" class="btn sm" data-sc="rosters">Class lists</button>'}</div>${scItems(c.items)}</li>`).join('')}
        ${clsOk ? `<li class="sc-row"><div class="sc-it">${scIcon('ok')}<span>${cls.length ? `The other ${clsOk === 1 ? 'class has' : clsOk + ' classes have'}` : clsOk === 1 ? 'Your class has' : `All ${clsOk} classes have`} a class list and an up-to-date seating chart.</span></div></li>` : ''}</ul>`
        : `<div class="sc-h"><h4>Classes</h4></div><div class="sc-row"><div class="sc-it">${scIcon('!')}<span>No class periods yet. Add class lists in Grading → Classes so each sub plan gets an attendance list.</span></div></div>`}
      <div class="sc-h"><h4>Coming days</h4><span class="grow"></span><div class="seg" role="group" aria-label="How many class days">${[5, 10, 20].map(v => `<button type="button" data-sc="n" data-n="${v}" aria-pressed="${v === n}">Next ${v}</button>`).join('')}</div></div>
      ${R.days.length ? `<ul class="sc-list">${bad.map(dayRow).join('')}${none.map(noneRow).join('')}</ul>${good.length ? `<div class="sc-row" style="margin-top:6px"><div class="sc-it">${scIcon('ok')}<span>Ready for a sub: ${good.map(x => `${plDowOf(x.s).slice(0, 3)} ${plMD(x.s)}${multi ? ` (${esc(plCourseName(x.k))})` : ''}`).join(', ')}.</span></div></div>` : ''}` : '<p class="help">No class days in this range.</p>'}`,
    onOpen:root => root.addEventListener('click', e => { const b = e.target.closest('[data-sc]'); if (!b) return; go = Object.assign({a:b.dataset.sc}, b.dataset); const x = $('[data-mi="0"]', root); if (x) x.click(); }),
    actions:[{label:'Close', value:null}]});
  if (!go) return;
  if (go.a === 'n') return scDialog(go.n);
  if (go.a === 'notes') return spNotesDialog();
  if (go.a === 'rosters') return ACT.rosters && ACT.rosters();
  if (go.a === 'seat'){ if (go.id) S.ui.seatCls = go.id; return seatOpen(go.id || undefined); }
  if (go.a === 'print') return subPlanDialog(go.d);
  if (go.a === 'day'){ if (plCourses().includes(go.k)) S.ui.planCourse = go.k; S.ui.planWeek = plMonday(go.d); if (S.ui.ws !== 'plan' && typeof setWs === 'function') setWs('plan'); else if (S.ui.ws === 'plan') renderPlan(); saveSoon(); if (typeof dpDialog === 'function') dpDialog(go.d); }
}
// edit the standing sub notes and emergency plan, then back to the check-up
async function spNotesDialog(){
  const sub = spData();
  const r = await modal({title:'Sub notes and emergency plan', wide:true,
    body:`<div class="grid gap-3">${F('Notes for any sub', `<textarea class="inp" id="sp-notes" rows="6" placeholder="How to take attendance, where the seating charts and copies are, who to call for help (office, teacher next door), fire drill route and lockdown steps…">${esc(sub.notes)}</textarea>`)}
      ${F('Emergency plan (for a day with no plan)', `<textarea class="inp" id="sp-em" rows="5" placeholder="A standing activity students can do alone, one step per line, and where the copies or links are">${esc(sub.emergency)}</textarea>`)}
      <p class="help m-0">Both print on every sub plan.</p></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => ({notes:$('#sp-notes', root).value, em:$('#sp-em', root).value})}]});
  if (r){ sub.notes = r.notes; sub.emergency = r.em; saveSoon(); toast('Saved', 'success'); }
  scDialog();
}
Object.assign(ACT, {'sp-check':() => scDialog()});
