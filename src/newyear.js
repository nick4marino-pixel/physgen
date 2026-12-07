/* ---------- New school year: a checklist that rolls EZA Physics over each summer ----------
   One dialog lists what a teacher sets up for a new school year, in order, and opens the tool for each step: back up,
   the school calendar, courses and periods, class days, class lists, seating charts, lesson plans, the student site,
   tests and the syllabus. A step EZA Physics can check (a recent backup, a calendar that starts in the new year, plans on
   its days, nothing open on the student site) ticks itself; the teacher ticks the rest. Nothing is deleted: the one change
   it makes itself, closing every student site topic, keeps a copy that "Bring them back" restores.
   Data, saved with the lesson plans: S.meta.planner.newYear = {y:'2027', by:{'2027':{done:{step:true}, hide:true}}, ss:{<course>:{open, uo, tw}}}
     y: the first calendar year of the school year being set up (2027 = 2027–28). hide: no Home card for that year. ss: the
     student site settings from before "Close every topic". */
function nyData(){ const P = plData(); if (!isObj(P.newYear)) P.newYear = {}; const N = P.newYear; if (!isObj(N.by)) N.by = {}; return N; }
// The school year a teacher is most likely getting ready for: the one starting this summer from January to September, the next one after that
function nyGuess(){ const d = new Date(); return String(d.getMonth() >= 9 ? d.getFullYear() + 1 : d.getFullYear()); }
const nyYear = () => { const y = String(nyData().y || ''); return /^\d{4}$/.test(y) ? y : nyGuess(); };
const nyLabel = y => `${y}–${String(+y + 1).slice(2)}`;
function nyRec(y){ const N = nyData(); if (!isObj(N.by[y])) N.by[y] = {}; const R = N.by[y]; if (!isObj(R.done)) R.done = {}; return R; }
const nyOffTxt = c => { const n = Object.keys(c.off || {}).filter(s => s >= c.first && s <= c.last).length; return n ? `, ${n} day${n === 1 ? '' : 's'} off` : ', no days off yet'; };
const nyFmt = s => { const d = plDate(s); return d ? d.toLocaleDateString(undefined, {month:'short', day:'numeric', year:'numeric'}) : ''; };
// topics open on the student site (now or later), per course
function nyOpen(){
  const W = isObj(S.meta.studentSite) ? S.meta.studentSite : null; if (!W || !isObj(W.c) || typeof ssCounts !== 'function') return {};
  const o = {}; Object.keys(W.c).forEach(k => { if (!COURSES[k] && k !== 'mine') return; try { const n = ssCounts(k, W); if (n.open + n.later) o[k] = n.open + n.later; } catch {} }); return o;
}
/* The steps. Each: k, t (title), why (one line), st (what's set up now), auto (true when EZA Physics can see it's done), btns [[label, go, primary]] */
function nySteps(y){
  const P = plData(), c = P.cal || {}, y0 = `${y}-07-01`, y1 = `${+y + 1}-06-30`, cs = plCourses(), out = [];
  const lb = S.meta.lastBackup || '';
  out.push({k:'back', t:'Back up last year', why:'A copy of everything before you change it, so last year is safe.',
    st:lb ? `Last backup ${fmtDate(lb)}` : 'No backup yet', auto:!!lb && lb.slice(0, 10) >= `${y}-05-01`, btns:[['Back up now', 'backup', true]]});
  const calNew = plDate(c.first) && c.first >= y0 && c.first <= y1;
  out.push({k:'cal', t:'School calendar', why:'The first and last day and the days off. Lesson plans skip days off, and pushing plans forward uses them.',
    st:plDate(c.first) && plDate(c.last) ? `${calNew ? '' : 'Still last year’s: '}${nyFmt(c.first)} to ${nyFmt(c.last)}${nyOffTxt(c)}` : 'Not set up yet',
    auto:!!calNew, btns:[['School calendar…', 'pl-cal', true]]});
  const m = typeof myCourses === 'function' ? myCourses() : [], pers = typeof ppPers === 'function' ? ppPers(S.meta.periods) : [];
  out.push({k:'courses', t:'Courses and periods', why:'The courses you teach this year, their units, and which period takes which course.',
    st:m.length ? `${m.map(k => COURSES[k].short).join(', ')}${pers.length ? ` · Periods ${pers.slice().sort(perNumCmp).join(', ')}` : ''}` : 'No courses picked yet', btns:[['Courses I teach…', 'courses', true]]});
  out.push({k:'meet', t:'Class days and length', why:'Which weekdays each course meets and how long a class runs, if your schedule changed.',
    st:typeof plMeetSummary === 'function' ? plMeetSummary() : '', btns:[['Class days…', 'pl-meet']]});
  const nr = (S.rosters || []).length;
  out.push({k:'rosters', t:'Class lists', why:'This year’s students in each class, for grading, seating charts, absences and group pickers. Paste names from your SIS.',
    st:nr ? `${nr} class${nr === 1 ? '' : 'es'} saved. Swap in this year’s names.` : 'No classes yet', btns:[['Classes and rosters…', 'rosters', true]]});
  out.push({k:'seating', t:'Seating charts', why:'Your room’s layout and a first chart for each class.', st:'', btns:[['Seating charts', 'seating']]});
  const first = calNew ? c.first : y0, planned = cs.filter(k => Object.keys(plBook(k).days).some(s => s >= first && s <= y1 && !plEmpty(plBook(k).days[s])));
  out.push({k:'plans', t:'Lesson plans', why:'Copy last year’s plans onto the new dates (Next school year lines up the weekdays), or drop a saved unit template on its start date.',
    st:planned.length ? `Plans in ${planned.map(plCourseName).join(', ')}` : 'No plans in the new school year yet', auto:planned.length === cs.length,
    btns:[['Copy plans…', 'pl-copy', true], ['Unit templates…', 'pt-open']]});
  const op = nyOpen(), nOp = Object.values(op).reduce((a, b) => a + b, 0), kept = isObj(nyData().ss) && Object.keys(nyData().ss).length;
  out.push({k:'site', t:'Student site', why:'Start the year with nothing open, then open topics as you teach them. Each course keeps its class link: post it in this year’s Google Classroom.',
    st:nOp ? `${nOp} topic${nOp === 1 ? '' : 's'} open or scheduled (${Object.keys(op).map(courseName).join(', ')})` : 'Nothing open', auto:!nOp,
    btns:[nOp ? ['Close every topic', 'ny-close', true] : null, kept ? ['Bring them back', 'ny-back'] : null, ['Student site…', 'student-site']].filter(Boolean)});
  const old = (S.history || []).length;
  out.push({k:'tests', t:'Tests for the new year', why:'In the Library, “Copy for next year” makes a test with new numbers and this school year in its name, and swaps questions your results say to replace.',
    st:old ? `${old} test${old === 1 ? '' : 's'} in the Library` : '', btns:[['Open the Library', 'ny-lib']]});
  if (typeof ACT['sy-open'] === 'function') out.push({k:'syl', t:'Syllabus', why:'A printed syllabus for each course, with this year’s units and dates from your plans and calendar.', st:'', btns:[['Syllabus…', 'sy-open', true]]});
  return out;
}
const nyDone = (R, s) => !!(R.done[s.k] || s.auto);
function nyCount(y){ const R = nyRec(y), st = nySteps(y); return {n:st.filter(s => nyDone(R, s)).length, of:st.length}; }
const NY_CSS = `.ny-list{display:grid;gap:8px;margin:0;padding:0;list-style:none}
.ny-row{display:grid;grid-template-columns:30px 1fr auto;gap:4px 12px;align-items:start;padding:10px 12px;border:1px solid var(--line);border-radius:12px}
.ny-row.done{background:color-mix(in srgb,var(--line) 25%,transparent)}.ny-row.done .ny-t{color:var(--muted,#64748b)}
.ny-tick{width:26px;height:26px;border-radius:50%;border:2px solid var(--line);background:transparent;display:grid;place-items:center;cursor:pointer;padding:0;color:#fff}
.ny-row.done .ny-tick{background:#16a34a;border-color:#16a34a}.ny-tick svg{opacity:0}.ny-row.done .ny-tick svg{opacity:1}.ny-tick[disabled]{cursor:default}
.ny-t{font-weight:600;font-size:15px}.ny-why{font-size:13px;color:var(--muted,#64748b);margin-top:1px}.ny-st{font-size:13px;margin-top:3px}
.ny-b{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;align-self:center}
.ny-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px}.ny-bar{flex:1;min-width:120px;height:8px;border-radius:5px;background:var(--line);overflow:hidden}.ny-bar span{display:block;height:100%;background:#16a34a}
@media (max-width:640px){.ny-row{grid-template-columns:30px 1fr}.ny-b{grid-column:2;justify-content:flex-start}}`;
const NY_CHECK = '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function nyBodyHTML(y){
  const R = nyRec(y), st = nySteps(y), n = st.filter(s => nyDone(R, s)).length, g = +nyGuess(), next = (st.find(s => !nyDone(R, s)) || {}).k;
  const years = [...new Set([g - 1, g, g + 1, +y])].sort();
  return `<div class="ny-top"><div class="seg" role="group" aria-label="School year">${years.map(v => `<button type="button" data-ny-y="${v}" aria-pressed="${String(v) === y}">${nyLabel(v)}</button>`).join('')}</div>
      <div class="ny-bar" aria-hidden="true"><span style="width:${Math.round(n / st.length * 100)}%"></span></div><b>${n} of ${st.length} done</b></div>
    <ol class="ny-list">${st.map((s, i) => { const d = nyDone(R, s);
      return `<li class="ny-row${d ? ' done' : ''}"><button type="button" class="ny-tick" data-ny-tick="${s.k}" role="checkbox" aria-checked="${d}" aria-label="${esc(s.t)} done"${s.auto ? ' disabled title="Done: EZA Physics can see this is set up"' : ' title="Mark done"'}>${NY_CHECK}</button>
        <div><div class="ny-t">${i + 1}. ${esc(s.t)}</div><div class="ny-why">${esc(s.why)}</div>${s.st ? `<div class="ny-st">${esc(s.st)}</div>` : ''}</div>
        <div class="ny-b">${s.btns.map(([l, go, p]) => `<button type="button" class="btn sm${p && s.k === next ? ' primary' : ''}" data-ny-go="${go}">${esc(l)}</button>`).join('')}</div></li>`; }).join('')}</ol>`;
}
const NY = {go:''};
async function newYearDialog(){
  let y = nyYear();
  const r = await modal({title:'New school year', wide:true,
    body:`<style>${NY_CSS}</style><p class="help mt-0">Everything to set up for a new school year, in order. Each button opens the tool for that step. Steps EZA Physics can check tick themselves; tick the others when you’re done. Nothing here deletes your work.</p><div id="ny-body">${nyBodyHTML(y)}</div>`,
    actions:[{label:'Close', value:null}],
    onOpen:root => {
      const redraw = () => { $('#ny-body', root).innerHTML = nyBodyHTML(y); };
      root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
        if (b.dataset.nyY){ y = b.dataset.nyY; nyData().y = y; saveSoon(); return redraw(); }
        if (b.dataset.nyTick && !b.disabled){ const R = nyRec(y); if (R.done[b.dataset.nyTick]) delete R.done[b.dataset.nyTick]; else R.done[b.dataset.nyTick] = true; saveSoon(); redraw(); const t = $(`[data-ny-tick="${b.dataset.nyTick}"]`, root); if (t) t.focus(); if (S.ui.ws === 'home' && typeof renderHome === 'function') renderHome(); return; }
        if (b.dataset.nyGo){ NY.go = b.dataset.nyGo; $('[data-mi="0"]', root).click(); }
      });
    }});
  return r;
}
// Run a step's tool, then come back to the checklist (tools that open their own screen don't come back)
async function nyRun(go){
  if (go === 'seating'){ if (typeof seatOpen === 'function') seatOpen(); return; }
  if (go === 'ny-lib'){ setWs('lib'); return; }
  if (go === 'ny-close') await nyClose();
  else if (go === 'ny-back') await nyBack();
  else if (typeof ACT[go] === 'function'){ try { await ACT[go]({dataset:{}}); } catch (e){ console.error(e); } }
  return nyOpenDialog();
}
async function nyOpenDialog(){
  // a step's button closes the dialog and leaves the step to run in NY.go
  NY.go = '';
  await newYearDialog(); const go = NY.go; NY.go = '';
  if (S.ui.ws === 'home' && typeof renderHome === 'function') renderHome();
  if (go) return nyRun(go);
}
// Close every topic and test window on the student site, keeping a copy to bring back
async function nyClose(){
  const W = isObj(S.meta.studentSite) ? S.meta.studentSite : null; if (!W || !isObj(W.c)) return;
  if (!await confirmBox('Close every topic on the student site?', 'Students see nothing open until you open topics again. Test windows and unlock dates are cleared too. Class links stay the same. You can bring it all back from this checklist.', 'Close every topic')) return;
  const N = nyData(); N.ss = {};
  Object.keys(W.c).forEach(k => { const C = W.c[k]; if (!isObj(C)) return; N.ss[k] = clone({open:C.open || {}, uo:C.uo || {}, tw:C.tw || {}});
    // keep each topic's code (c) so progress on a topic reopened later still lines up
    Object.values(C.open || {}).forEach(O => Object.keys(O || {}).forEach(t => { const s = O[t]; if (isObj(s)) O[t] = s.c ? {c:s.c} : {}; }));
    C.uo = {}; C.tw = {}; });
  saveSoon(); await nyPush(W);
}
async function nyBack(){
  const W = ssAll(), N = nyData(); if (!isObj(N.ss)) return;
  Object.keys(N.ss).forEach(k => { const C = ssOf(W, k), o = N.ss[k]; C.open = o.open || {}; C.uo = o.uo || {}; C.tw = o.tw || {}; });
  delete N.ss; saveSoon(); await nyPush(W); toast('The student site is back the way it was', 'success');
}
async function nyPush(W){
  if (typeof ssPush !== 'function' || !Object.values(W.c || {}).some(C => C && C.sent)) { toast('Saved', 'success'); return; }
  toast('Saving to your sheet…'); const n = await ssPush(W); saveSoon();
  toast(n < 0 ? 'Saved here, but your sheet didn’t take it. Open Student site and press Save to try again.' : 'Saved. Students see the change the next time they open the link.', n < 0 ? 'error' : 'success');
}
/* Home, from July through September: a small card until the checklist is done or hidden */
function nyHomeHTML(){
  const d = new Date(), mo = d.getMonth(); if (mo < 6 || mo > 8) return '';
  const y = String(d.getFullYear()), R = nyRec(y); if (R.hide) return '';
  const {n, of} = nyCount(y); if (n >= of) return '';
  return `<section class="hm-card hm-ny" aria-labelledby="hm-ny"><h3 class="hm-ch" id="hm-ny">Getting ready for ${nyLabel(y)}</h3><div class="hm-li"><span class="min-w-0 grid"><span class="help">${n} of ${of} steps done</span><span class="help">Calendar, classes, plans and the student site</span></span>
    <span class="flex gap-1 flex-none"><button class="btn sm" data-act="ny-open" title="The new school year checklist">Open</button><button class="btn sm" data-act="ny-hide" data-y="${y}" title="Hide this card for this school year">Hide</button></span></div></section>`;
}
Object.assign(ACT, {'ny-open':() => nyOpenDialog(),
  'ny-hide':b => { nyRec(b.dataset.y).hide = true; saveSoon(); if (typeof renderHome === 'function') renderHome(); toast('Hidden. The checklist is in Settings → Courses and classes.', 'success'); }});
