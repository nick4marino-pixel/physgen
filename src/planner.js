/* ---------- Lesson plans: a weekly planner laid out like a teacher's lesson plan sheet ----------
   One week on screen, Monday to Friday, with the rows most weekly plans ask for (Unit, Topic, Objectives, Standards,
   Lesson structure, Strategies, Resources, Textbook pages, Homework, Thoughts & reflection). Strategies and Textbook pages
   are there because district plan rules (e.g. Philadelphia Policy 111) ask for them; a check before printing names the
   days missing a required box (plChk). Everything in it is the teacher's own writing: EZA Physics
   adds no lesson content. It only fills in what the teacher already set up (a day type's structure, a unit's standards,
   the unit carried over from the day before).
   Data, in S.meta.planner (saved, synced and backed up with the rest of S.meta):
     cal:{first:'YYYY-MM-DD', last:'YYYY-MM-DD', off:{'YYYY-MM-DD':'OFF (Labor Day)'}}   one school calendar for every course
     plans:{<course>:{days:{'YYYY-MM-DD':{type, unit, topic, obj, std, struct, strat, res, book, hw, notes, resPrac, hwPrac}}, units:{<unit name>:{std}}}}
     resPrac/hwPrac:[{sid, t}]   practice pages (S.meta.practiceSets) handed out as a resource or as homework that day
     types:[{k, n, struct}]   day types, each with the lesson structure it starts with
   The course is one of the teacher's courses (Courses I teach), or 'mine' before any are set up. */
const PL_ROWS = [['unit', 'Unit'], ['topic', 'Topic'], ['obj', 'Objectives'], ['std', 'Standards'], ['struct', 'Lesson structure'], ['strat', 'Strategies'], ['res', 'Resources'], ['book', 'Textbook pages'], ['hw', 'Homework'], ['notes', 'Thoughts & reflection']];
const PL_FIELDS = PL_ROWS.map(r => r[0]);
/* Rows the teacher set up (Set up › Rows), in plData().rows = [{k, n, hide, noPrint, custom}], in order. A row can be
   renamed (n), hidden from the week, the daily plan and prints (hide), kept off prints and copies only (noPrint), and
   teachers can add their own rows (custom, key 'x…', saved on each day as d[key] like any box). Built-in rows keep what
   they do (the unit dropdown, + Standards, practice pages) whatever they are called. A built-in row missing from the saved
   list (one added in a later version) goes in its usual place. */
function plRowCfg(){
  const P = plData(), saved = Array.isArray(P.rows) ? P.rows : [], out = [], seen = new Set();
  saved.forEach(r => { if (!r || !r.k || seen.has(r.k)) return; const base = PL_ROWS.find(x => x[0] === r.k); if (!base && !/^x[a-z0-9]+$/.test(r.k)) return;
    seen.add(r.k); out.push({k:r.k, n:String(r.n || '').trim() || (base ? base[1] : 'My row'), def:base ? base[1] : '', hide:!!r.hide, noPrint:!!r.noPrint, custom:!base}); });
  PL_ROWS.forEach(([k, n], i) => { if (seen.has(k)) return; const prev = PL_ROWS.slice(0, i).map(x => x[0]).reverse().find(x => seen.has(x));
    out.splice(prev ? out.findIndex(r => r.k === prev) + 1 : 0, 0, {k, n, def:n, hide:false, noPrint:false, custom:false}); seen.add(k); });
  return out;
}
// [[key, name]] of the rows on screen; {print:true} leaves out rows kept off prints; {all:true} lists hidden rows too
const plRows = (o = {}) => plRowCfg().filter(r => o.all || (!r.hide && !(o.print && r.noPrint))).map(r => [r.k, r.n]);
// every box a day can have in the week, the teacher's own rows included
const plFields = () => plRowCfg().map(r => r.k);
const plRowName = f => (plRowCfg().find(r => r.k === f) || {}).n || (PL_ROWS.find(r => r[0] === f) || [])[1] || '';
const plRowHidden = f => !!(plRowCfg().find(r => r.k === f) || {}).hide;
const PL_TYPES0 = [
  {k:'lesson', n:'Lesson', struct:'QOD (5 min)\nNotes (15 min)\nExample problem (10 min)\nPractice (20 min)'},
  {k:'practice', n:'Practice day', struct:'QOD (5 min)\nPractice problems (45 min)'},
  {k:'lab', n:'Lab', struct:'QOD (5 min)\nLab introduction (10 min)\nData collection (25 min)\nClean up and analysis questions (10 min)'},
  {k:'review', n:'Review or game', struct:'QOD (5 min)\nReview game (45 min)'},
  {k:'quiz', n:'Quiz', struct:'QOD (5 min)\nReview problems (20 min)\nQuiz (25 min)'},
  {k:'test', n:'Test', struct:'Unit test (50 min)'},
  {k:'project', n:'Project day', struct:'QOD (5 min)\nWork on project (45 min)'}];
const PL_DOW = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const plISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const plDate = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const plAdd = (s, n) => { const d = plDate(s); d.setDate(d.getDate() + n); return plISO(d); };
const plMonday = s => { const d = plDate(s) || new Date(); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return plISO(d); };
const plUS = s => { const d = plDate(s); return d ? `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}` : ''; };
const plMD = s => { const d = plDate(s); return d ? `${d.getMonth() + 1}/${d.getDate()}` : ''; };
// File-name dates (no slashes): "Dec 7, 2026", "Dec 7-11, 2026", "Nov 30-Dec 4, 2026", "Dec 28, 2026-Jan 1, 2027"
function plSpan(a, b){
  const A = plDate(a), B = plDate(b || a); if (!A || !B) return '';
  const m = d => d.toLocaleDateString('en-US', {month:'short'});
  if (+A === +B) return `${m(A)} ${A.getDate()}, ${A.getFullYear()}`;
  if (A.getFullYear() !== B.getFullYear()) return `${m(A)} ${A.getDate()}, ${A.getFullYear()}-${m(B)} ${B.getDate()}, ${B.getFullYear()}`;
  return `${m(A)} ${A.getDate()}-${A.getMonth() === B.getMonth() ? '' : m(B) + ' '}${B.getDate()}, ${B.getFullYear()}`;
}
const plWeekend = s => { const d = plDate(s); return !d || d.getDay() === 0 || d.getDay() === 6; };

function plData(){
  if (!isObj(S.meta.planner)) S.meta.planner = {};
  const P = S.meta.planner;
  if (!isObj(P.cal)) P.cal = {};
  if (!isObj(P.cal.off)) P.cal.off = {};
  if (!isObj(P.plans)) P.plans = {};
  if (!Array.isArray(P.types) || !P.types.length) P.types = clone(PL_TYPES0);
  return P;
}
const plCourses = () => { const m = typeof myCourses === 'function' ? myCourses() : []; return m.length ? m : ['mine']; };
const plCourseName = k => k === 'mine' ? 'My classes' : (typeof courseName === 'function' ? courseName(k) : k);
function plCourse(){ const cs = plCourses(); if (!cs.includes(S.ui.planCourse)) S.ui.planCourse = (typeof homeCourse === 'function' && cs.includes(homeCourse())) ? homeCourse() : cs[0]; return S.ui.planCourse; }
function plBook(k = plCourse()){ const P = plData(); if (!isObj(P.plans[k])) P.plans[k] = {}; const b = P.plans[k]; if (!isObj(b.days)) b.days = {}; if (!isObj(b.units)) b.units = {}; return b; }
const plOff = s => plData().cal.off[s] || '';
// the daily plan's Technology items (dpsteps.js), which the week shows under Resources
const plTechOf = d => String((d && d.tech) || '').split('\n').map(l => (typeof rtLine === 'function' ? rtLine(l) : l).trim()).filter(Boolean);
const plTechHTML = (d, s) => { const ts = plTechOf(d); return ts.length ? `<div class="pl-tech" title="From the daily plan’s Technology. Change it there."><button type="button" class="pl-tech-l" data-act="dp-open" data-d="${s}">Technology</button>${ts.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''; };
/* Class days and length (Settings → Courses and classes, or Lesson plans → Set up): which weekdays each course meets
   (0 = Monday … 4 = Friday) and how long a class runs, in plData().meet[course] = {days, min}. Unset: every weekday,
   and the daily plan's Duration. The week shows only a course's class days, and "school days" (moving plans, the daily
   plan's previous/next day, printing a range) count only them. */
function plMeet(k = plCourse()){ const m = (plData().meet || {})[k] || {}; const days = Array.isArray(m.days) ? m.days.filter(i => i >= 0 && i <= 4).sort() : []; return {days:days.length ? days : [0, 1, 2, 3, 4], min:Math.max(0, Math.round(+m.min || 0))}; }
const plDowI = s => (plDate(s).getDay() + 6) % 7;
const plDowOf = s => PL_DOW[plDowI(s)];
const plClassDay = (s, k = plCourse()) => !plWeekend(s) && !plOff(s) && plMeet(k).days.includes(plDowI(s));
const plSchool = s => plClassDay(s);
const PL_PRAC = ['res', 'hw']; // the rows a practice page can sit in
const plPracOf = (d, f) => (d && Array.isArray(d[f + 'Prac']) ? d[f + 'Prac'] : []);
// files shown as chips in a box (planfiles.js): d[<box> + 'Files'] = [{u, t}]
const plFilesOf = (d, f) => (d && Array.isArray(d[f + 'Files']) ? d[f + 'Files'] : []);
// boxes only the daily lesson plan has (dayplan.js)
const PL_DAY_EXTRA = ['name', 'purpose', 'rationale', 'ant', 'diff', 'close', 'assess', 'tech', 'refplan'];
const plEmpty = d => !d || plFields().concat(PL_DAY_EXTRA).every(f => !String(d[f] || '').trim()) && !d.type && PL_PRAC.every(f => !plPracOf(d, f).length) && !(Array.isArray(d.links) && d.links.length) && plFields().concat(PL_DAY_EXTRA).every(f => !plFilesOf(d, f).length) && !(Array.isArray(d.resHide) && d.resHide.length);
// This week, or next week on a Saturday or Sunday (that's the week being planned)
const plThisWeek = () => { const d = new Date(); return plMonday(plAdd(plISO(d), d.getDay() === 6 ? 2 : d.getDay() === 0 ? 1 : 0)); };
function plWeek(){ if (!plDate(S.ui.planWeek)) S.ui.planWeek = plThisWeek(); return S.ui.planWeek; }
// The unit a day is in: its own, or the last unit written on an earlier school day (up to 10 weeks back)
// the course a plan book belongs to, so its own class days are used (a book may not be the course on screen)
function plKeyOf(b){ const P = plData(); return Object.keys(P.plans).find(k => P.plans[k] === b) || plCourse(); }
function plUnitOf(b, s){
  const own = String(((b.days[s] || {}).unit) || '').trim(); if (own) return {u:own, own:true};
  const k = plKeyOf(b); let t = s; for (let i = 0; i < 70; i++){ t = plAdd(t, -1); if (!plClassDay(t, k)) continue; const u = String(((b.days[t] || {}).unit) || '').trim(); if (u) return {u, own:false}; }
  return {u:'', own:false};
}
// A unit's record (standards, files) is found by name, loosely: "Work and Energy", "work & energy" and "Work & Energy "
// are one unit, so a day whose unit is spelled a little differently still shows the unit's standards and files.
const plUnitNorm = u => String(u || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
function plUnitKey(b, u){
  u = String(u || '').trim(); if (!u || !isObj(b.units)) return u;
  const has = k => isObj(b.units[k]) && (String(b.units[k].std || '').trim() || (Array.isArray(b.units[k].files) && b.units[k].files.length));
  if (has(u)) return u;
  const n = plUnitNorm(u), like = Object.keys(b.units).filter(k => k !== u && plUnitNorm(k) === n);
  return like.find(has) || (isObj(b.units[u]) ? u : like[0] || u);
}
const plUnitStd = (b, u) => { const k = plUnitKey(b, u); return k && isObj(b.units[k]) ? String(b.units[k].std || '') : ''; };
// School days from a to b, both included
function plSchoolDays(a, b, k){ const out = []; for (let s = a; s <= b; s = plAdd(s, 1)) if (k ? plClassDay(s, k) : plSchool(s)) out.push(s); return out; }
function plLastPlanned(){ let last = ''; Object.values(plData().plans).forEach(bk => Object.keys((bk && bk.days) || {}).forEach(s => { if (s > last) last = s; })); return last; }

/* ---------- Drawing ---------- */
function plStyle(){
  if ($('#pl-style')) return;
  const st = document.createElement('style'); st.id = 'pl-style';
  st.textContent = `
#plan-root{width:100%;min-width:0;box-sizing:border-box;max-width:1500px;margin:0 auto;padding:16px}
.pl-top{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin-bottom:10px}
.pl-top h2{margin:0;font-size:22px;font-weight:700;letter-spacing:-.01em}
.pl-top .grow{flex:1}
.pl-weeknav{display:flex;align-items:center;gap:8px}
.pl-wk{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:9px;background:var(--panel,#fff);overflow:hidden}
.pl-wk button{border:0;background:transparent;min-width:32px;min-height:32px;font-size:16px;line-height:1;cursor:pointer;color:inherit}
.pl-wk button:hover{background:var(--soft)}
.pl-weeknav>.btn{min-height:34px}
.pl-wkd{position:relative;display:inline-flex;border-left:1px solid var(--line);border-right:1px solid var(--line)}
.pl-wk .pl-wkb{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:0 12px;font-size:14px;font-weight:600;min-width:190px;white-space:nowrap;font-variant-numeric:tabular-nums}
.pl-wkb svg{color:var(--muted);flex:none}
#pl-goto{position:absolute;left:0;right:0;bottom:0;height:100%;width:100%;opacity:0;pointer-events:none;border:0;padding:0}
.pl-acts{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0}
.pl-acts>details>summary.btn{min-height:34px}
.pl-acts>.btn{min-height:34px}
/* a hidden formatting bar leaves no empty row: its Show button sits with the tools */
#plan-root .rtb-wrap.is-hidden{display:none}
#plan-root .pl-fmt{display:none}#plan-root:has(.rtb-wrap.is-hidden) .pl-fmt{display:inline-flex}
.pl-acts .menu-pop{min-width:240px}
.pl-tech{display:flex;flex-wrap:wrap;gap:3px 6px;align-items:center;margin:2px 0 4px;padding:0 10px;font-size:12px}.pl-tech span{padding:1px 8px;border-radius:99px;background:var(--soft,#eef2f7)}.pl-tech-l{border:0;background:none;padding:0;font:inherit;font-weight:600;color:var(--muted);cursor:pointer}
.pl-grid{display:grid;grid-template-columns:132px repeat(5,minmax(170px,1fr));border:1px solid var(--line);border-width:1px 0 0 1px;border-radius:12px;overflow:auto;background:var(--panel,#fff);box-shadow:0 1px 2px rgba(15,23,42,.04),0 4px 16px rgba(15,23,42,.04)}
.pl-grid>div{border-right:1px solid var(--line);border-bottom:1px solid var(--line);min-width:0;position:relative}
.pl-rh{background:var(--panel,#fff);font-weight:600;font-size:12.5px;color:var(--muted);padding:10px 12px;position:sticky;left:0;z-index:2;line-height:1.3}
.pl-ch{background:var(--panel,#fff);padding:10px 10px 8px;display:flex;flex-direction:column;gap:6px;border-bottom:1px solid var(--line)!important;box-shadow:0 1px 0 var(--line)}
.pl-rh.pl-corner{display:flex;align-items:flex-end;color:inherit;font-size:13px;font-weight:600;box-shadow:0 1px 0 var(--line)}
.pl-ch .pl-day{display:flex;align-items:center;gap:6px;min-height:30px}
.pl-ch .pl-day .pl-dn{flex:1;display:flex;align-items:baseline;gap:6px;min-width:0;font-size:15px;font-weight:650;letter-spacing:-.005em}
.pl-ch .pl-day .pl-dn small{font-size:13px;font-weight:500;color:var(--muted)}
.pl-today .pl-day .pl-dn small{color:#fff;background:var(--brand,#0071e3);border-radius:99px;padding:1px 8px;font-weight:600}
.pl-ch .pl-day summary.btn{min-height:28px;min-width:28px;padding:0 6px;border-color:transparent;background:transparent;color:var(--muted)}
.pl-ch .pl-day summary.btn:hover,.pl-ch .pl-day details[open] summary.btn{background:var(--soft);color:inherit}
.pl-ch .pl-day .pl-dp{flex:none;min-height:28px;min-width:28px;padding:0 6px;border-color:transparent;background:transparent;color:var(--muted);display:inline-flex;align-items:center;justify-content:center}.pl-ch .pl-day .pl-dp:hover{background:var(--soft);color:inherit}
.pl-kindrow{display:flex;gap:6px;align-items:center}
.pl-ch select.pl-kind{font-size:12.5px;min-height:28px;height:28px;padding:2px 8px;border-radius:8px;flex:1;min-width:0;width:auto}.pl-ch select.pl-kind:has(option[value=""]:checked){border-color:transparent;background-color:transparent;color:#8a93a3}.pl-ch:hover select.pl-kind,.pl-ch select.pl-kind:focus{border-color:var(--line,#d9dee7)}
.pl-ch .pl-dn{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pl-ch.pl-offh .pl-dn{color:var(--muted)}
.pl-ta{display:block;width:100%;border:0;resize:none;padding:8px 12px;font:13px/1.45 Inter,system-ui,sans-serif;background:transparent;color:inherit;min-height:36px;overflow:hidden}
.pl-ta:focus{outline:2px solid var(--brand,#0071e3);outline-offset:-2px;background:var(--panel,#fff)}
.pl-ta::placeholder{color:#8a93a3}
.pl-grid>div:not(.pl-rh):not(.pl-ch):not(.pl-off):hover{background:rgba(118,118,128,.035)}
.pl-rh.pl-rh-e{font-weight:500;color:#a1a1a6}.pl-rh.pl-rh-e:hover{color:var(--muted)}
.pl-grid>div:hover>.pl-ta.rt-empty[data-ph=""]:not(:focus)::before{content:'+';color:#a1a1a6;font-size:15px;line-height:1}
.pl-tags{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:6px 10px;min-height:36px}
.pl-tag{display:inline-flex;align-items:center;gap:2px;background:var(--soft,#eef1f6);border:0;border-radius:999px;padding:2px 3px 2px 10px;font:600 12px/1.4 Inter,system-ui,sans-serif}
.pl-tag-x{border:0;background:none;cursor:pointer;font-size:14px;line-height:1;padding:0 4px;color:var(--muted);border-radius:999px}.pl-tag-x:hover{background:rgba(118,118,128,.2);color:inherit}
.pl-tag-add,.pl-tag-new{min-height:24px;font:12px/1.3 Inter,system-ui,sans-serif;border:1px dashed var(--line,#c9cfd9);border-radius:999px;padding:2px 8px;background:transparent;color:var(--muted);max-width:100%;width:auto;cursor:pointer}.pl-tag-new{cursor:text;border-style:solid;color:inherit}
.pl-grid .pl-tag-add{opacity:.75;width:104px}select.pl-tag-add{-webkit-appearance:none;appearance:none;padding-right:20px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 12 12'%3E%3Cpath d='M3 4.5 6 7.5 9 4.5' fill='none' stroke='%236e6e73' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 7px center}.pl-grid>div:hover .pl-tag-add,.pl-grid .pl-tag-add:focus{opacity:1}
select.pl-ta{cursor:pointer;-webkit-appearance:none;appearance:none;padding:7px 26px 7px 8px;font-weight:600;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M3 4.5 6 7.5 9 4.5' fill='none' stroke='%236e6e73' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 8px center}select.pl-ta:has(option[value=""]:checked){color:#8a93a3;font-weight:400}
.pl-ta.rt-ed{min-height:36px;line-height:1.45}.pl-ta.rt-ed:focus{background:var(--panel,#fff)}
.pl-tooled .pl-ta.rt-ed{padding-right:38px}
.pl-clip:not(:focus){max-height:calc(1.45em * 6 + 16px);-webkit-mask-image:linear-gradient(#000 60%,transparent);mask-image:linear-gradient(#000 60%,transparent);cursor:text}
.pl-add{position:absolute;top:6px;right:8px;z-index:3}
.pl-add>summary{list-style:none;width:24px;height:24px;min-height:0;padding:0;border:0;border-radius:7px;display:flex;align-items:center;justify-content:center;color:var(--muted);background:rgba(118,118,128,.12);cursor:pointer;opacity:0;transition:opacity .15s,background .15s,color .15s}
.pl-add>summary svg{display:block}
.pl-add>summary::-webkit-details-marker{display:none}
.pl-grid>div:hover>.pl-add>summary,.pl-grid>div:focus-within>.pl-add>summary,.pl-add[open]>summary,.pl-add>summary:focus-visible{opacity:1}
.pl-add>summary:hover,.pl-add[open]>summary{color:#fff;background:var(--brand,#0071e3)}
.pl-add>summary:focus-visible{outline:2px solid var(--brand,#0071e3);outline-offset:2px}
@media (hover:none){.pl-add>summary{opacity:.8}}
.pl-add .menu-pop{min-width:230px;top:calc(100% + 4px)}
.pl-add.pl-up .menu-pop{top:auto;bottom:calc(100% + 4px)}
.pl-off{background:repeating-linear-gradient(135deg,rgba(118,118,128,.06) 0 8px,rgba(118,118,128,.12) 8px 16px);color:var(--muted);font-weight:600;font-size:13px;padding:24px 12px;display:flex;flex-direction:column;gap:10px;align-items:center;text-align:center}
.pl-off>span{font-size:14px;color:inherit;background:var(--panel,#fff);border:1px solid var(--line);border-radius:99px;padding:4px 14px}
.pl-off .btn{font-size:12.5px;min-height:28px;background:transparent}
.pl-foot{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}
.pl-cal-row{display:grid;grid-template-columns:150px 1fr auto;gap:6px;margin-bottom:6px}
.pl-type-row{border:1px solid var(--line);border-radius:8px;padding:8px;margin-bottom:8px;display:grid;gap:6px}
.pl-unit-row{margin-bottom:10px}
.pl-hint{font-size:12px;color:#5b6475}
.pl-tools{display:flex;flex-wrap:wrap;gap:4px;padding:0 10px 8px}
.pl-mini{font-size:11.5px;min-height:24px;padding:1px 8px}
.pl-chip{display:inline-flex;align-items:center;gap:5px;max-width:100%;font-size:12px;line-height:1.25;text-align:left;padding:4px 10px;border:1px solid var(--line);border-radius:999px;background:var(--panel,#fff);color:inherit;cursor:pointer}
.pl-chip:hover{border-color:var(--brand,#0071e3)}
.pl-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pl-chip.gone{opacity:.6;text-decoration:line-through}
.pl-files{padding-bottom:4px}
a.pl-file{text-decoration:none;color:inherit;background:var(--panel,#fff)}
.pl-fi{flex:none;display:block}
a.pl-ufile{border-style:dashed}
.pl-reuse{display:grid;grid-template-columns:1fr auto;gap:2px 8px;text-align:left;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel,#fff);color:inherit;font:inherit;cursor:pointer}
.pl-reuse:hover{border-color:var(--accent,#0071e3)}
.pl-reuse-t{grid-column:1/-1;font-size:12px;color:#5b6475;white-space:pre-wrap}
.pl-pick{display:grid;gap:4px;max-height:46vh;overflow:auto}
#print-root .pl-print{font:8.5pt/1.3 Arial,Helvetica,sans-serif;color:#000;break-after:page}
#print-root .pl-print:last-child{break-after:auto}
#print-root .pl-print h1{font-size:12pt;margin:0 0 6px}
#print-root .pl-print table{border-collapse:collapse;width:100%;table-layout:fixed}
#print-root .pl-print th,#print-root .pl-print td{border:1px solid #000;padding:3px 4px;vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere}
#print-root .pl-print thead th{background:#e6e6e6;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#print-root .pl-print tbody th{width:13%;text-align:left;background:#f2f2f2;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#print-root .pl-print ul,#print-root .pl-print ol{margin:0;padding-left:12px}#print-root .pl-print td.rt-rich{white-space:normal}#print-root .pl-print h3{font-size:10pt;margin:0}#print-root .pl-print h4{font-size:9pt;margin:0}#print-root .pl-print blockquote{margin:0 0 0 10px}#print-root .pl-print ul{list-style:disc}#print-root .pl-print ol{list-style:decimal}
#plan-root .pl-chk,.pl-chk{list-style:none;margin:0 0 8px;padding:0;display:grid;gap:4px}.pl-chk li{display:flex;gap:8px;align-items:baseline}
.pl-rh-b{all:unset;box-sizing:border-box;display:flex;align-items:flex-start;gap:6px;width:100%;cursor:pointer;border-radius:4px}.pl-rh-b:focus-visible{outline:2px solid var(--accent,#2563eb);outline-offset:2px}
.pl-rh-pen{flex:none;margin-top:2px;opacity:0}.pl-rh:hover .pl-rh-pen,.pl-rh-b:focus-visible .pl-rh-pen{opacity:.7}.pl-rh-b:hover span{color:var(--ink,#111)}
.pl-rfoot{grid-column:1/-1;padding:6px 8px;background:var(--panel,#fff);border-top:1px solid var(--line)}.pl-addrow{all:unset;cursor:pointer;font-size:12.5px;font-weight:500;color:var(--muted);padding:4px 6px;border-radius:6px}.pl-addrow:hover{background:rgba(118,118,128,.08);color:var(--ink,#111)}.pl-addrow:focus-visible{outline:2px solid var(--accent,#2563eb)}
.pl-rc-list{display:grid;gap:4px;margin-bottom:8px}.pl-row-cfg{display:grid;grid-template-columns:22px 1fr auto 30px;gap:8px;align-items:center;padding:3px 4px 3px 2px;border-radius:8px;background:var(--panel,#fff)}.pl-row-cfg[hidden]{display:none}
.pl-row-cfg .pl-rc-n{padding:5px 9px;min-height:0;font-size:14px}.pl-rc-h{all:unset;cursor:grab;display:flex;align-items:center;justify-content:center;height:28px;color:var(--muted);border-radius:4px;touch-action:none}.pl-rc-h:focus-visible{outline:2px solid var(--accent,#2563eb)}
.pl-rc-drag{box-shadow:0 4px 14px rgba(0,0,0,.16);position:relative;z-index:2}.pl-rc-drag .pl-rc-h{cursor:grabbing}.pl-rc-p{font-size:13px;margin:0}
.pl-rc-x{all:unset;cursor:pointer;display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:6px;color:var(--muted)}.pl-rc-x:hover{background:rgba(220,38,38,.1);color:#b91c1c}.pl-rc-x:focus-visible{outline:2px solid var(--accent,#2563eb)}
.pl-rc-hi{display:inline-flex;vertical-align:middle;color:var(--muted)}.pl-rc-gbox{margin-top:12px;padding-top:10px;border-top:1px solid var(--line)}.pl-rc-gl{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.pl-rc-chip{display:inline-flex;align-items:center;gap:6px;padding:2px 2px 2px 10px;border:1px solid var(--line);border-radius:999px;font-size:13px}
#print-root .pl-print td.off{text-align:center;vertical-align:middle;font-weight:700;color:#333}`;
  document.head.appendChild(st);
}
const PL_RH_PEN = '<svg class="pl-rh-pen" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M8.2 1.8l2 2L4.3 9.7 1.8 10.2l.5-2.5z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>';
function renderPlan(){
  const root = $('#plan-root'); if (!root) return;
  plStyle(); if (typeof plDragStyle === 'function') plDragStyle();
  if (typeof plFilesMigrate === 'function') plFilesMigrate();
  if (typeof plFileNamesSoon === 'function') setTimeout(plFileNamesSoon, 0);
  const P = plData(), k = plCourse(), b = plBook(k), mon = plWeek(), days = plMeet(k).days.map(i => plAdd(mon, i)), today = plISO(new Date());
  const cs = plCourses(), types = P.types;
  const unitsKnown = plUnitsKnown(k);
  const head = days.map((s, i) => {
    const off = plOff(s), d = b.days[s] || {}, tod = s === today ? ' pl-today' : '', dn = `<span class="pl-dn">${plDowOf(s)} <small${tod ? ' title="Today"' : ''}>${plMDy(s)}</small></span>`;
    if (off) return `<div class="pl-ch pl-offh${tod}" data-col="${s}"><div class="pl-day">${dn}</div></div>`;
    // the day's name is the handle for dragging its plan to another day (plandrag.js); ← → move it from the keyboard
    const dh = `<span class="pl-dn pl-dh" data-drag-day="${s}" tabindex="0" role="button" aria-label="${plDowOf(s)} ${plUS(s)}. Drag to move this plan to another day, or press left or right arrow" title="Drag to move this day’s plan. Hold Alt to copy it.">${typeof PLD_GRIP === 'string' ? PLD_GRIP : ''}${plDowOf(s)} <small${tod ? ' title="Today"' : ''}>${plMDy(s)}</small></span>`;
    return `<div class="pl-ch${tod}" data-col="${s}"><div class="pl-day">${dh}
      <button class="btn sm pl-dp" data-act="dp-open" data-d="${s}" title="Daily plan: this day in your daily lesson plan template" aria-label="Daily plan for ${plDowOf(s)} ${plUS(s)}">${ico('test', 15)}</button>
      <details class="menu menu-r"><summary class="btn sm" aria-haspopup="menu" aria-label="Options for ${plDowOf(s)} ${plUS(s)}" title="Options for this day">⋯</summary><div class="menu-pop" role="menu">
        <div class="menu-h">This day</div>
        <button role="menuitem" data-act="ct-day" data-d="${s}"><b>Run the class timer</b><span class="help">This day’s lesson structure as a countdown for the board</span></button>
        <button role="menuitem" data-act="ab-day" data-d="${s}"><b>Who was absent…</b><span class="help">Tick names from your class lists</span></button>
        <button role="menuitem" data-act="sp-print" data-d="${s}"><b>Sub plans…</b><span class="help">A printed page for a substitute, from this day's plan</span></button>
        <div class="menu-h">Move or change plans</div>
        <button role="menuitem" data-act="pl-bump" data-d="${s}"><b>Push plans forward a day</b><span class="help">This day and every later plan move one school day later</span></button>
        <button role="menuitem" data-act="pl-pull" data-d="${s}"><b>Pull plans back a day</b><span class="help">This day’s plan is removed and later plans move one school day earlier</span></button>
        <button role="menuitem" data-act="pl-offday" data-d="${s}"><b>Mark as no school…</b><span class="help">A snow day, holiday or PD day, for every course</span></button>
        <button role="menuitem" data-act="pl-copyday" data-d="${s}"><b>Copy this day to…</b><span class="help">Another day, or the same day in another course</span></button>
        <button role="menuitem" data-act="pl-clearday" data-d="${s}"><b>Clear this day</b></button>
      </div></details></div>
      <div class="pl-kindrow"><select class="inp pl-kind" data-pl-type="${s}" aria-label="Kind of day, ${plDowOf(s)}"><option value="">Kind of day…</option>${types.map(t => `<option value="${esc(t.k)}"${d.type === t.k ? ' selected' : ''}>${esc(t.n)}</option>`).join('')}</select></div></div>`;
  }).join('');
  const vis = plRows();
  // a row with nothing in it all week gets a lighter label, so filled rows stand out
  const rowEmpty = f => days.every(s => { const d = b.days[s]; return plOff(s) || !d || !String(d[f] || '').trim() && !(PL_PRAC.includes(f) && plPracOf(d, f).length) && !(typeof plFilesOf === 'function' && plFilesOf(d, f).length); });
  const rows = vis.map(([f, label], ri) => `<div class="pl-rh${rowEmpty(f) ? ' pl-rh-e' : ''}"><button type="button" class="pl-rh-b" data-act="pl-rows" data-k="${esc(f)}" title="Rename, move or delete this row"><span>${esc(label)}</span>${PL_RH_PEN}</button></div>` + days.map((s, i) => {
    const off = plOff(s);
    if (off){ if (ri) return ''; return `<div class="pl-off" data-col="${s}" style="grid-row:span ${vis.length}"><span>${esc(off)}</span><button class="btn sm" data-act="pl-onday" data-d="${s}">Make it a school day</button></div>`; }
    const d = b.days[s] || {}, v = String(d[f] || '');
    let ph = '';
    if (f === 'unit'){ const u = plUnitOf(b, s); if (!u.own && u.u) ph = u.u; }
    if (f === 'std' && !v){ const u = plUnitOf(b, s).u, us = plUnitStd(b, u); if (us) ph = us; }
    let tools = '';
    if (f === 'std') tools = typeof plStdTools === 'function' ? plStdTools(d, s) : `<div class="pl-tools"><button class="btn sm pl-mini" data-act="pl-std" data-d="${s}" title="Pick from the PA STEELS standards in EZA Physics">+ Standards</button></div>`;
    if (PL_PRAC.includes(f)) tools = plPracTools(d, s, f, label);
    if (f === 'res') tools = plTechHTML(d, s) + tools;
    if (f === 'struct' && typeof plLinkTools === 'function') tools = plLinkTools(d, s);
    if (typeof plFileChips === 'function') tools = plFileChips(d, s, f) + tools;
    if (f === 'topic') return `<div data-col="${s}">${plTagsHTML(s, v, plPickOpts('topic', k, s), true, `${label}, ${plDowOf(s)} ${plUS(s)}`)}${tools}</div>`;
    if (f !== 'unit') return `<div data-col="${s}"><div class="pl-ta rt-ed${v.trim() ? '' : ' rt-empty'}" contenteditable="true" role="textbox" aria-multiline="true" data-pl-d="${s}" data-pl-f="${f}" aria-label="${esc(label)}, ${plDowOf(s)} ${plUS(s)}" data-ph="${esc(ph)}">${rtHTMLOf(d, f)}</div>${tools}</div>`;
    // the unit is a dropdown of the course's units and the ones already used, with "Type a new unit…"
    return `<div data-col="${s}">${plUnitSelect(`class="pl-ta pl-usel" data-pl-d="${s}" data-pl-f="${f}" aria-label="${esc(label)}, ${plDowOf(s)} ${plUS(s)}"${ph ? ' title="Same unit as the day before"' : ''}`, v, ph, unitsKnown, plGridUnitBlank(ph))}${tools}</div>`;
  }).join('')).join('');
  // a grid cell is left out under a no-school day: its one cell spans every row
  root.innerHTML = `<div class="pl-top"><h2>Lesson plans</h2>
    ${cs.length > 1 ? `<div class="seg" role="group" aria-label="Course">${cs.map(c => `<button data-act="pl-course" data-k="${c}" aria-pressed="${c === k}">${esc(plCourseName(c))}</button>`).join('')}</div>` : `<span class="help">${esc(plCourseName(k))}</span>`}
    <span class="grow"></span>
    <div class="pl-weeknav">${mon === plThisWeek() ? '' : '<button class="btn sm" data-act="pl-week" data-n="0">This week</button>'}<div class="pl-wk"><button data-act="pl-week" data-n="-1" aria-label="Previous week" title="Previous week">‹</button><span class="pl-wkd"><button class="pl-wkb" data-act="pl-pick" title="Pick a week on the calendar" aria-label="Week of ${plUS(mon)}. Pick a week on the calendar"><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="1.75" y="2.75" width="12.5" height="11.5" rx="2.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M1.75 6.5h12.5M5 1v3M11 1v3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>${plWeekSpan(days.length ? days : [mon])}</button><input type="date" id="pl-goto" value="${mon}" tabindex="-1" aria-hidden="true"></span><button data-act="pl-week" data-n="1" aria-label="Next week" title="Next week">›</button></div></div>
  <div class="pl-acts" role="toolbar" aria-label="Lesson plan tools">
    <details class="menu"><summary class="btn sm" aria-haspopup="menu">Print &amp; export <span class="caret" aria-hidden="true"></span></summary><div class="menu-pop" role="menu">
      <div class="menu-h">Print</div>
      <button role="menuitem" data-act="pl-print"><b>This week</b><span class="help">The week on one landscape page</span></button>
      <button role="menuitem" data-act="pl-print-range"><b>Several weeks…</b><span class="help">Each week on its own landscape page</span></button>
      <button role="menuitem" data-act="dp-print"><b>Daily plans…</b><span class="help">One page per day in your daily lesson plan template</span></button>
      <button role="menuitem" data-act="sp-print"><b>Sub plans…</b><span class="help">Print a day for a substitute, and your notes for any sub</span></button>
      <button role="menuitem" data-act="sy-open" data-k="${esc(k)}"><b>Syllabus…</b><span class="help">A course syllabus with your units, dates and policies</span></button>
      <div class="menu-h">Export</div>
      <button role="menuitem" data-act="pl-copyweek"><b>Copy week for Google Sheets</b><span class="help">A table for Google Sheets, Docs or Word. In Sheets, Drive files and videos paste as smart chips</span></button>
      <button role="menuitem" data-act="pl-xlsx"><b>Download .xlsx…</b><span class="help">One or more weeks as a spreadsheet for Google Sheets or Excel</span></button></div></details>
    <details class="menu"><summary class="btn sm" aria-haspopup="menu">Tools <span class="caret" aria-hidden="true"></span></summary><div class="menu-pop" role="menu">
      <button role="menuitem" data-act="uv-open"><b>Unit view</b><span class="help">Every day of a unit on one screen: dates, topics covered, tests and what you hand out</span></button>
      <button role="menuitem" data-act="ct-today"><b>Class timer</b><span class="help">Today’s lesson structure as a countdown for the board</span></button>
      <button role="menuitem" data-act="sp-check"><b>Sub plan check-up</b><span class="help">Could a substitute run your coming days? What a sub would be missing</span></button>
      <button role="menuitem" data-act="ab-missing"><b>Missing work</b><span class="help">Who was absent and what they missed, practice not done and tests with no grade</span></button>
      <button role="menuitem" data-act="pl-copy"><b>Copy plans…</b><span class="help">Copy this week, a unit or any dates into another course, or to later dates</span></button>
      <button role="menuitem" data-act="plr-open"><b>Bring back plans…</b><span class="help">Days from a restore point, without undoing anything else</span></button>
      <div class="menu-h">Help</div>
      <button role="menuitem" data-act="pl-tips"><b>Tips for lesson plans</b></button></div></details>
    <button type="button" class="btn sm pl-fmt" data-bar-toggle="show" title="Show the formatting bar">Formatting</button>
    <details class="menu pl-setup"><summary class="btn sm" aria-haspopup="menu">Set up <span class="caret" aria-hidden="true"></span></summary><div class="menu-pop" role="menu">
      <div class="menu-h">Layout</div>
      <button role="menuitem" data-act="pl-rows"><b>Rows…</b><span class="help">Rename, reorder, delete or add rows</span></button>
      <div class="menu-h">Units</div>
      <button role="menuitem" data-act="pl-units"><b>Unit standards…</b><span class="help">The standards each unit covers</span></button>
      <button role="menuitem" data-act="pt-open"><b>Unit templates…</b><span class="help">Save a planned unit, then drop it on any start date</span></button>
      <div class="menu-h">Calendar</div>
      <button role="menuitem" data-act="pl-types"><b>Kinds of days…</b><span class="help">Lab, test, review and your own</span></button>
      <button role="menuitem" data-act="pl-meet"><b>Class days and length…</b><span class="help">Which days each course meets, and for how long</span></button>
      <button role="menuitem" data-act="pl-cal"><b>School calendar…</b><span class="help">Days off, half days and the school year</span></button>
      <button role="menuitem" data-act="ny-open"><b>New school year…</b><span class="help">A checklist for setting up next year</span></button>
      <div class="menu-h">Other</div>
      <button role="menuitem" data-act="pl-chk"><b>Plan check…</b><span class="help">Boxes every plan needs before it prints</span></button>
      <button role="menuitem" data-act="pl-import"><b>Import from a spreadsheet…</b><span class="help">Paste plans you already have</span></button></div></details>
  </div></div>
  <datalist id="pl-units">${unitsKnown.map(u => `<option value="${esc(u)}">`).join('')}</datalist>
  ${rtBar()}
  <div class="pl-grid" style="grid-template-columns:132px repeat(${days.length},minmax(170px,1fr))" role="group" aria-label="Plans for the week of ${plUS(mon)}"><div class="pl-rh pl-corner">${esc(plCourseName(k))}</div>${head}${rows}<div class="pl-rfoot"><button type="button" class="pl-addrow" data-act="pl-rows" data-new="1" title="Add a row of your own, or rename, move and delete rows">+ Add a row</button></div></div>`;
  plAddMenus(root);
  requestAnimationFrame(() => plClipLong(root));
  $$('.pl-ta.rt-ed', root).forEach(rtBind);
  $$('.pl-ta', root).forEach(plGrow);
}
// "Dec 7" and "Dec 7 – 11, 2026" for the day headers and the week switcher
const PL_MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function plMDy(s){ const d = plDate(s); return d ? `${PL_MON3[d.getMonth()]} ${d.getDate()}` : ''; }
function plWeekSpan(list){
  const a = plDate(list[0]), z = plDate(list[list.length - 1]); if (!a || !z) return '';
  if (a.getTime() === z.getTime()) return `${PL_MON3[a.getMonth()]} ${a.getDate()}, ${a.getFullYear()}`;
  const end = a.getMonth() === z.getMonth() ? `${z.getDate()}` : `${PL_MON3[z.getMonth()]} ${z.getDate()}`;
  return `${PL_MON3[a.getMonth()]} ${a.getDate()} – ${end}, ${z.getFullYear()}`;
}
// Each box's add buttons (+ Standards, + Practice page, + File, + Link…) go into one small "+" menu in the box's corner,
// shown on hover or focus, so the week reads like a plan instead of rows of buttons. The buttons keep their data-act.
const PL_ADD_NAMES = {'pl-std':'Pick standards…', 'pl-std-reuse':'Reuse standards…', 'pl-std-unit':'Use on every day of the unit', 'pl-prac':'Practice page…', 'pl-prac-make':'Make a practice page…', 'pl-file-add':'Google Drive file or link…', 'pl-link':'Bell ringer, game or test…'};
function plAddMenus(root){
  $$('.pl-grid>div', root).forEach(cell => {
    const bs = $$('.pl-tools>button.pl-mini[data-act]', cell).filter(x => PL_ADD_NAMES[x.dataset.act]); if (!bs.length) return;
    const box = $('.pl-ta[data-pl-f]', cell), f = box ? box.dataset.plF : '', lab = box ? box.getAttribute('aria-label') : '';
    const m = document.createElement('details'); m.className = 'menu menu-r pl-add' + (['hw', 'book', 'notes'].includes(f) ? ' pl-up' : '');
    m.innerHTML = `<summary aria-haspopup="menu" aria-label="Add to ${esc(lab)}" title="Add"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M6 1.5v9M1.5 6h9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></summary><div class="menu-pop" role="menu"><div class="menu-h">Add</div></div>`;
    const pop = $('.menu-pop', m);
    bs.forEach(x => { const t = x.title; x.className = ''; x.setAttribute('role', 'menuitem'); x.innerHTML = `<b>${esc(PL_ADD_NAMES[x.dataset.act])}</b>`; if (t) x.title = t; pop.appendChild(x); });
    $$('.pl-tools', cell).forEach(t => { if (!t.children.length) t.remove(); });
    cell.classList.add('pl-tooled'); cell.appendChild(m);
  });
}
// long standards text shows six lines and fades; clicking into the box shows all of it
function plClipLong(root){ $$('.pl-ta.rt-ed[data-pl-f="std"]', root).forEach(t => { t.classList.remove('pl-clip'); if (t.scrollHeight > t.clientHeight + 4 || t.offsetHeight > 6 * 13 * 1.45 + 24) t.classList.add('pl-clip'); }); }
async function plTips(){
  await modal({title:'Tips for lesson plans', body:`<ul class="pl-tips">
    <li>Type straight into the boxes. Plans save as you go, and the arrow keys move to the next box at the start or end of one.</li>
    <li>A blank unit carries over from the day before. A blank Standards box uses the unit’s standards (gray text), which also print.</li>
    <li>Point at a box and choose <b>+</b> to add standards, a practice page, a file, or a bell ringer, game or test.</li>
    <li>+ File → Choose from Google Drive adds files with their names. You can also paste or drag a Drive link into any box. Right-click a chip to rename it.</li>
    <li>For a file like a textbook chapter, tick “Show on every day of” the unit name when you add it.</li>
    <li>Drag a day by its name onto another day to move its plan there. A day that already has a plan swaps with it. Hold Alt while you drop to copy instead, hold over ‹ or › to reach another week, and press Esc to cancel. Undo appears right after.</li>
    <li>Format text with the toolbar above the week.</li>
    <li>Before plans print, a check lists days missing a required box (<b>Set up › Plan check</b>).</li></ul>
    <style>.pl-tips{margin:0;padding-left:18px;list-style:disc;display:grid;gap:8px;line-height:1.45}</style>`, actions:[{label:'Done', kind:'primary', value:true}]});
}
function plGrow(t){ if (t.isContentEditable || t.tagName === 'INPUT') return; t.style.height = 'auto'; t.style.height = Math.max(34, t.scrollHeight + 2) + 'px'; }

// The units a course can pick: its units in EZA Physics, then units set up in the planner or typed on a day
function plUnitsKnown(k){
  k = k || plCourse(); const b = plBook(k);
  const all = [].concat(typeof courseUnits === 'function' && COURSES[k] ? courseUnits(k, S.meta) : [], Object.keys(b.units || {}), Object.values(b.days).map(d => d && String(d.unit || '').trim()).filter(Boolean)), seen = new Set();
  // one entry per unit: names that differ only in "&"/"and", capitals or spaces are the same unit
  return all.filter(u => { const n = plUnitNorm(u); if (!n || seen.has(n)) return false; seen.add(n); return true; });
}
// The topics a unit can pick: the same list teachers tag questions with (Topics in each unit). A planner unit
// that names a bank unit loosely ("Work and Energy") uses that unit's list.
function plTopicUnit(u){ u = String(u || '').trim(); if (!u) return ''; if (typeof S !== 'undefined' && S.bank.some(q => (q.topic || 'General') === u)) return u; const m = plBankUnit(u); return m ? m[0] : u; }
function plTopicsKnown(k, u){
  const tu = plTopicUnit(u); if (!tu || typeof topicsOf !== 'function') return [];
  try { return topicsOf(tu, S.bank); } catch { return []; }
}
// a topic typed in the planner joins that unit's topic list, so questions can be tagged with it too
function plTopicJoin(u, name){
  const tu = plTopicUnit(u); name = String(name || '').trim(); if (!tu || !name || typeof topicAdd !== 'function') return name;
  const t = topicCanon(tu, name, S.bank); if (!topicsOf(tu, S.bank).includes(t) && topicAdd(tu, t, S.bank)){ S.dirty = true; saveSoon(); } return t;
}
// Unit and Topic are dropdowns. Blank keeps the unit from the day before (named in the first option);
// "Type a new …" turns the dropdown into a text box for one entry.
const PL_UNIT_NEW = '__new__';
const plUnitBlank = carried => carried ? `Same as before: ${carried}` : 'Pick a unit';
// the week grid names a carried unit once, in gray, with no "Same as before:" on every day
const plGridUnitBlank = carried => carried || 'Pick a unit';
const plPickBlank = (f, carried) => f === 'topic' ? 'Pick a topic' : plUnitBlank(carried);
const plPickOpts = (f, k, s, u) => f === 'topic' ? plTopicsKnown(k, u != null ? u : s ? plUnitOf(plBook(k), s).u : '') : plUnitsKnown(k);
const plPickLabel = v => { const t = typeof rtPlain === 'function' ? rtPlain(v) : v; return String(t).split('\n').map(x => x.trim()).filter(Boolean).join(' · '); };
function plPickSelect(f, attrs, v, carried, opts, blank){
  v = String(v || ''); const vt = v.trim(), us = !vt || opts.includes(vt) ? opts : [v].concat(opts);
  return `<select ${attrs}><option value="">${esc(blank || plPickBlank(f, carried))}</option>${us.map(u => `<option value="${esc(u)}"${u.trim() === vt && vt ? ' selected' : ''}>${esc(plPickLabel(u))}</option>`).join('')}<option value="${PL_UNIT_NEW}">${f === 'topic' ? 'Type a new topic…' : 'Type a new unit…'}</option></select>`;
}
const plUnitSelect = (attrs, v, carried, units, blank) => plPickSelect('unit', attrs, v, carried, units, blank);
// "Type a new …": the dropdown becomes a text box; leaving it shows the dropdown again with the new entry
function plPickType(sel){
  const old = sel.dataset.was || '', f = sel.dataset.plF || sel.dataset.f, inp = document.createElement('input');
  const ud = sel.dataset.plD || '', blank = sel.options[0] ? sel.options[0].textContent : ''; // no data-pl-d: the grid saves it on leaving, not per key
  inp.className = sel.className.replace(/\bpl-usel\b/, 'pl-unew');
  inp.setAttribute('aria-label', sel.getAttribute('aria-label') || f); inp.placeholder = f === 'topic' ? 'New topic' : 'New unit name'; inp.autocomplete = 'off'; inp.value = '';
  sel.value = old; sel.replaceWith(inp); inp.focus();
  inp.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); inp.blur(); } if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); inp.value = ''; inp.blur(); } });
  inp.addEventListener('blur', () => {
    if (!inp.isConnected) return;
    let v = inp.value.trim();
    if (v && f === 'topic'){ const us = ud ? null : (inp.closest('.mback, dialog, form') || document).querySelector('select.pl-usel[data-f="unit"]'), day = ud || sel.dataset.day || '';
      v = plTopicJoin(us && us.value ? us.value : day ? plUnitOf(plBook(), day).u : '', v); }
    const s2 = document.createElement('div'), list = [...sel.options].map(o => o.value).filter(x => x && x !== PL_UNIT_NEW);
    const at = [...sel.attributes].filter(a => a.name !== 'data-was').map(a => `${a.name}="${esc(a.value)}"`).join(' ');
    s2.innerHTML = plPickSelect(f, at, v || old, '', v && !list.includes(v) ? [v].concat(list) : list, blank);
    const ns = s2.firstChild; inp.replaceWith(ns);
    if (v && ud){ const b = plBook(), d = b.days[ud] || (b.days[ud] = {}); d[f] = v; Reflect.deleteProperty(d, f + 'H'); saveSoon(); if (f === 'unit') plUnitChanged(); else plRefreshPlaceholders(); }
    else if (v) ns.dispatchEvent(new Event('change', {bubbles:true}));
  });
}
// Topics are tags: a lesson can have several, picked from the unit's topic list (the one questions are tagged with).
// They are stored one per line in d.topic. In the week grid a change saves at once; in the daily plan a hidden
// .dp-f box holds the lines until Save.
const plTopicList = v => [...new Set(String(v || '').split('\n').map(x => (typeof rtPlain === 'function' ? rtPlain(x) : x).trim()).filter(Boolean))];
function plTagsHTML(s, v, opts, grid, label){
  const have = plTopicList(v), left = opts.filter(t => !have.some(h => topicKey(h) === topicKey(t)));
  return `<div class="pl-tags" data-day="${s}"${grid ? ` data-grid="1"` : ''}>${grid ? '' : `<input type="hidden" class="dp-f" data-f="topic" value="${esc(have.join('\n'))}">`}
    ${have.map((t, i) => `<span class="pl-tag"><span>${esc(t)}</span><button type="button" class="pl-tag-x" data-i="${i}" title="Take off ${esc(t)}" aria-label="Take off ${esc(t)}">×</button></span>`).join('')}
    <select class="pl-tag-add" aria-label="Add a topic${label ? ', ' + esc(label) : ''}"><option value="" hidden>${have.length ? '+ Topic' : 'Pick topics'}</option>${left.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}<option value="${PL_UNIT_NEW}">Type a new topic…</option><option value="__edit__">Edit topic list…</option></select></div>`;
}
// the unit a tag box's topics come from: the daily plan's Unit dropdown while it is open, else the day's unit
function plTagsUnit(box){ const us = box.dataset.grid ? null : (box.closest('.mback, dialog, form') || document).querySelector('select.pl-usel[data-f="unit"]'), s = box.dataset.day;
  return us && us.value ? us.value : s ? plUnitOf(plBook(), s).u : ''; }
function plTagsGet(box){ if (box.dataset.grid){ const d = plBook().days[box.dataset.day] || {}; return plTopicList(d.topic); } const h = box.querySelector('input.dp-f'); return plTopicList(h ? h.value : ''); }
function plTagsSet(box, list){
  const s = box.dataset.day, grid = !!box.dataset.grid;
  if (grid){ const b = plBook(), d = b.days[s] || (b.days[s] = {}); if (list.length) d.topic = list.join('\n'); else Reflect.deleteProperty(d, 'topic'); Reflect.deleteProperty(d, 'topicH'); plDayDrop(b, s); saveSoon(); }
  plTagsRedraw(box, list);
}
function plTagsRedraw(box, list){
  const w = document.createElement('div'); w.innerHTML = plTagsHTML(box.dataset.day, (list || plTagsGet(box)).join('\n'), plPickOpts('topic', plCourse(), null, plTagsUnit(box)), !!box.dataset.grid);
  const nb = w.firstElementChild; box.replaceWith(nb); return nb;
}
document.addEventListener('click', e => { const x = e.target.closest && e.target.closest('.pl-tag-x'); if (!x) return; const box = x.closest('.pl-tags'); if (!box) return;
  e.preventDefault(); e.stopPropagation(); const L = plTagsGet(box); L.splice(+x.dataset.i, 1); plTagsSet(box, L); }, true);
document.addEventListener('change', e => { const t = e.target; if (!t || !t.classList || !t.classList.contains('pl-tag-add')) return; const box = t.closest('.pl-tags'); if (!box) return;
  e.stopPropagation(); const v = t.value; if (!v) return;
  if (v === '__edit__'){ t.value = ''; plTopicsEdit(box); return; } // edit the unit's topic list in a panel beside the menu (pltopics.js)
  if (v !== PL_UNIT_NEW){ plTagsSet(box, plTagsGet(box).concat(v)); const nb = $(`.pl-tags[data-day="${box.dataset.day}"]${box.dataset.grid ? '[data-grid]' : ':not([data-grid])'} .pl-tag-add`); if (nb) nb.focus(); return; }
  // a new topic: a text box in place of the list; Enter or leaving adds it (and adds it to the unit's topics), Escape cancels
  const inp = document.createElement('input'); inp.className = 'pl-tag-new'; inp.placeholder = 'New topic'; inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'New topic');
  t.replaceWith(inp); inp.focus(); let done = false;
  const fin = keep => { if (done) return; done = true; const n = inp.value.trim(); if (keep && n){ const nt = plTopicJoin(plTagsUnit(box), n); plTagsSet(box, plTagsGet(box).concat(nt)); } else plTagsRedraw(box); };
  inp.addEventListener('keydown', ev => { if (ev.key === 'Enter'){ ev.preventDefault(); fin(true); } if (ev.key === 'Escape'){ ev.preventDefault(); ev.stopPropagation(); fin(false); } });
  inp.addEventListener('blur', () => fin(true));
}, true);
// a new unit changes the topics the days can pick, and the unit carried into later days
function plUnitChanged(){ clearTimeout(plSaveT); saveSoon(); const y = scrollY; renderPlan(); scrollTo(0, y); }
document.addEventListener('focusin', e => { const t = e.target; if (t && t.classList && t.classList.contains('pl-usel')) t.dataset.was = t.value; });
document.addEventListener('change', e => { const t = e.target; if (!t || !t.classList || !t.classList.contains('pl-usel')) return;
  if (t.value === PL_UNIT_NEW){ plPickType(t); return; }
  if (t.dataset.plD && t.dataset.plF === 'unit') setTimeout(plUnitChanged, 0);
  // the daily plan: a new unit refreshes its topic choices
  if (!t.dataset.plD && t.dataset.f === 'unit'){ const tb = (t.closest('.mback, dialog, form') || document).querySelector('.pl-tags:not([data-grid])'); if (tb) plTagsRedraw(tb); }
}, true);

/* ---------- Editing ---------- */
let plSaveT = 0;
document.addEventListener('input', e => {
  const t = e.target; if (!t || !t.dataset || !t.dataset.plD) return;
  if (t.value === PL_UNIT_NEW) return; // "Type a new unit…" opens a text box (plUnitType)
  const b = plBook(), s = t.dataset.plD, f = t.dataset.plF;
  const d = b.days[s] || (b.days[s] = {}); if (t.isContentEditable) rtSaveTo(d, f, t); else d[f] = t.value; if (plEmpty(d)) delete b.days[s];
  plGrow(t); clearTimeout(plSaveT); plSaveT = setTimeout(() => { saveSoon(); plRefreshPlaceholders(); }, 400);
});
// the unit carried into later days and the unit standards shown in their boxes follow a change to a unit
function plRefreshPlaceholders(){
  const root = $('#plan-root'); if (!root || S.ui.ws !== 'plan') return; const b = plBook();
  $$('.pl-ta', root).forEach(t => { const s = t.dataset.plD, f = t.dataset.plF; let ph = '';
    if (f === 'unit'){ const u = plUnitOf(b, s); if (!u.own && u.u) ph = u.u; }
    if (f === 'std'){ const us = plUnitStd(b, plUnitOf(b, s).u); if (us) ph = us; }
    // the standards box is a formatted box: its gray text is data-ph, shown while it is empty
    if (f === 'unit'){ if (t.tagName === 'SELECT'){ if (t.options[0]) t.options[0].textContent = plGridUnitBlank(ph); if (ph) t.title = 'Same unit as the day before'; else t.removeAttribute('title'); } else t.placeholder = ph; } else if (f === 'std'){ if (t.isContentEditable) t.dataset.ph = ph; else t.placeholder = ph; } });
}
document.addEventListener('change', e => {
  const t = e.target; if (!t) return;
  if (t.dataset && t.dataset.plType){
    const P = plData(), b = plBook(), s = t.dataset.plType, d = b.days[s] || (b.days[s] = {}), ty = P.types.find(x => x.k === t.value);
    d.type = t.value; if (!d.type) delete d.type;
    // an empty lesson structure starts with the kind of day's structure; one already written stays
    if (ty && ty.struct && !String(d.struct || '').trim()){ d.struct = ty.struct; const ta = $(`.pl-ta[data-pl-d="${s}"][data-pl-f="struct"]`); if (ta){ ta.value = d.struct; plGrow(ta); } }
    if (plEmpty(d)) delete b.days[s];
    saveSoon(); return;
  }
  if (t.id === 'pl-goto' && plDate(t.value)){ S.ui.planWeek = plMonday(t.value); saveSoon(); renderPlan(); }
});

/* ---------- Arrow keys move between the week's boxes, like a spreadsheet ----------
   An arrow key at the edge of a box’s text (← at its start, → at its end, ↑ on its first line, ↓ on its last) goes to the box beside it, so a
   week can be typed across a row or down a day without the mouse. Inside the text, arrows move the cursor as usual. */
function plCaretEdge(t){
  if (t.isContentEditable){
    const sel = getSelection(); if (!sel.rangeCount || !sel.isCollapsed) return {};
    const r = sel.getRangeAt(0), a = document.createRange(), z = document.createRange();
    a.selectNodeContents(t); a.setEnd(r.startContainer, r.startOffset);
    z.selectNodeContents(t); z.setStart(r.endContainer, r.endOffset);
    const text = rg => rg.toString().replace(/​/g, ''), start = !text(a).length, end = !text(z).length;
    // up and down leave from the first and last line, not only the very start and end
    const box = x => { const rs = x.getClientRects(); return rs.length ? rs[rs.length - 1] : null; }, c = box(r);
    const tw = document.createTreeWalker(t, NodeFilter.SHOW_TEXT, {acceptNode:n => n.nodeValue.replace(/​/g, '').trim() ? 1 : 3}), first = tw.nextNode(); let last = first; for (let n = first; n; n = tw.nextNode()) last = n;
    const at = (n, i) => { if (!n) return null; const x = document.createRange(); x.setStart(n, i); x.collapse(true); return box(x); };
    const sr = at(first, 0), er = at(last, last ? last.nodeValue.length : 0), lh = parseFloat(getComputedStyle(t).lineHeight) || 18;
    return {start, end, top:start || !!(c && sr && c.top - sr.top < lh / 2), bottom:end || !!(c && er && er.bottom - c.bottom < lh / 2)};
  }
  if (t.selectionStart !== t.selectionEnd) return {};
  const v = t.value, a = t.selectionStart;
  return {start:a === 0, end:a === v.length, top:!v.slice(0, a).includes('\n'), bottom:!v.slice(a).includes('\n')};
}
function plCaretTo(t, atEnd){
  t.focus({preventScroll:true}); t.scrollIntoView({block:'nearest', inline:'nearest'});
  if (t.isContentEditable){ const r = document.createRange(); r.selectNodeContents(t); r.collapse(!atEnd); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  else if (t.tagName !== 'SELECT'){ const n = atEnd ? t.value.length : 0; t.setSelectionRange(n, n); }
}
document.addEventListener('keydown', e => {
  const t = e.target; if (!t || !t.classList || !t.classList.contains('pl-ta') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) return;
  const dir = {ArrowLeft:[0, -1], ArrowRight:[0, 1], ArrowUp:[-1, 0], ArrowDown:[1, 0]}[e.key]; if (!dir) return;
  if (t.list && dir[0] && t.value) return; // up and down pick from the unit suggestions while the box has text
  if (t.tagName === 'SELECT' && dir[0]) return; // up and down pick a unit in the dropdown
  if ($('.rtb-pop:not([hidden]), .rtb-eq:not([hidden])')) return;
  const back = dir[0] < 0 || dir[1] < 0, edge = t.tagName === 'SELECT' ? {top:1, bottom:1, start:1, end:1} : plCaretEdge(t); if (!(dir[0] ? (back ? edge.top : edge.bottom) : (back ? edge.start : edge.end))) return;
  const root = t.closest('#plan-root'); if (!root) return;
  const boxes = $$('.pl-ta[data-pl-d][data-pl-f]', root), days = [...new Set(boxes.map(x => x.dataset.plD))], rows = plRows().map(r => r[0]);
  const at = (d, f) => boxes.find(x => x.dataset.plD === d && x.dataset.plF === f);
  let di = days.indexOf(t.dataset.plD), ri = rows.indexOf(t.dataset.plF), next = null;
  if (di < 0 || ri < 0) return;
  for (let i = 0; i < 12 && !next; i++){ di += dir[1]; ri += dir[0]; if (di < 0 || ri < 0 || di >= days.length || ri >= rows.length) return; next = at(days[di], rows[ri]); }
  if (!next) return;
  e.preventDefault(); plCaretTo(next, dir[1] < 0); // left lands at the end of the box, every other way at its start
});

/* ---------- Moving plans when the calendar changes ---------- */
// Every plan on a school day from `from` on moves `n` school days (1 later, -1 earlier). Only the courses listed move.
function plShift(from, n, courses){
  const end = plAdd(([plLastPlanned(), plData().cal.last, from].filter(Boolean).sort().pop()), 120);
  // each course moves along its own class days (a Monday-Wednesday-Friday course skips Tuesday and Thursday)
  courses.forEach(k => { const sd = plSchoolDays(from, end, k), b = plBook(k), arr = sd.map(s => b.days[s]);
    sd.forEach(s => delete b.days[s]);
    arr.forEach((d, i) => { const j = i + n; if (d && j >= 0 && j < sd.length) b.days[sd[j]] = d; }); });
}
// Plans sitting on a day that is now no school move forward with everything after them
function plMakeOff(s, label, courses){
  const moved = courses.filter(k => !plEmpty(plBook(k).days[s]));
  if (moved.length) plShift(s, 1, moved); // s is still a school day here, so its plan lands on the next school day and s is left empty
  plData().cal.off[s] = label;
}

/* ---------- Printing and copying ---------- */
// rows: the [[key, name]] to include (the printed rows unless given)
function plWeekTable(k, mon, links, rows = plRows({print:true})){
  const b = plBook(k), days = plMeet(k).days.map(i => plAdd(mon, i));
  const cell = (s, f) => { const d = b.days[s] || {}; let v = String(d[f] || '');
    if (!v && f === 'unit') v = plUnitOf(b, s).u;
    if (!v && f === 'std') v = plUnitStd(b, plUnitOf(b, s).u);
    const own = v, ownH = rtHOf(d, f);
    // the daily plan's Technology items go with Resources in the week
    if (f === 'res') plTechOf(d).forEach(t => { v += (v.trim() ? '\n' : '') + t; });
    // practice pages print by name; a copy for a sheet also carries each page's link
    if (PL_PRAC.includes(f)) plPracOf(d, f).forEach(p => { const rec = plPracRec(p.sid), ln = links && rec && rec.link ? '\n' + rec.link : '';
      v += (v.trim() ? '\n' : '') + plPracName((rec && rec.title) || p.t || 'Practice page') + ln; });
    if (f === 'struct' && typeof plLinkName === 'function') plLinksOf(d).forEach(l => { v += (v.trim() ? '\n' : '') + plLinkName(l); });
    // files print by name; a copy for a sheet also carries each link
    const fl = f === 'res' && typeof plUnitFilesOn === 'function' ? plUnitFilesOn(b, s).filter(x => !plFilesOf(d, f).some(y => y.u === x.u)).concat(plFilesOf(d, f)) : plFilesOf(d, f);
    if (typeof plFileName === 'function') fl.forEach(x => { v += (v.trim() ? '\n' : '') + plFileName(x) + (links ? '\n' + x.u : ''); });
    // the box's own formatting, then what the planner adds (practice pages, links, files) as plain lines
    const extra = v.slice(own.length).replace(/^\n/, ''), h = (ownH || rtToHTML(own)) + (extra ? (own.trim() ? '<br>' : '') + (links ? plCellHTML(extra) : rtToHTML(extra)) : '');
    return [v, h]; };
  const cells = rows.map(([f, label]) => [label].concat(days.map(s => plOff(s) ? [plOff(s), esc(plOff(s))] : cell(s, f))));
  return {days, keys:rows.map(r => r[0]), head:days.map(s => `${plDowOf(s)} ${plUS(s)}`), rows:cells.map(r => [r[0]].concat(r.slice(1).map(c => c[0]))), hrows:cells.map(r => [esc(r[0])].concat(r.slice(1).map(c => c[1])))};
}
function plPrintHTML(k, mons){
  const who = S.meta.me ? ` · ${S.meta.me}` : '';
  return mons.map(mon => { const t = plWeekTable(k, mon);
    return `<div class="pl-print"><h1>${esc(plCourseName(k))} lesson plans · Week of ${plUS(mon)}${esc(who)}</h1><table><thead><tr><th style="width:13%"></th>${t.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map((r, j) => `<tr><th>${esc(r[0])}</th>${r.slice(1).map((v, i) => plOff(t.days[i]) ? (j ? '' : `<td class="off" rowspan="${t.rows.length}">${esc(v)}</td>`) : `<td class="rt-rich">${t.hrows[j][i + 1]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }).join('');
}
/* ---------- Check before printing: the boxes a district's lesson plan rules ask for ----------
   Philadelphia's Policy 111, for one, asks for each day's topic, goals, strategies, resources/materials and textbook
   references. Before plans print, plChkGate lists the class days missing one of the boxes the teacher marked as required
   (plData().chk = {off, f:[box keys]}), with a link to each day. "Print anyway" prints as before. */
const PL_CHK0 = ['topic', 'obj', 'strat', 'res', 'book'];
function plChkSet(){ const P = plData(), c = isObj(P.chk) ? P.chk : {}; return {off:!!c.off, f:(Array.isArray(c.f) ? c.f : PL_CHK0).filter(f => plFields().includes(f) && !plRowHidden(f))}; }
// the class days in a list missing a required box: [{s, miss:[labels]}]. A box counts as filled by what prints in it
// (a unit's standards, files, practice pages and technology count too).
function plChkMissing(k, days){
  const need = plChkSet().f, tabs = {}, out = []; if (!need.length) return out;
  days.forEach(s => { if (!plClassDay(s, k)) return;
    const mon = plMonday(s), t = tabs[mon] || (tabs[mon] = plWeekTable(k, mon, false, plRows())), i = t.days.indexOf(s); if (i < 0) return;
    const d = plBook(k).days[s];
    if (plEmpty(d)){ out.push({s, miss:['No plan yet']}); return; }
    const miss = need.filter(f => { const j = t.keys.indexOf(f); return j >= 0 && !rtPlain(String(t.rows[j][i + 1] || '')).trim(); }).map(plRowName);
    if (miss.length) out.push({s, miss}); });
  return out;
}
// true: go ahead and print. Days with nothing missing (or the check turned off) print right away.
async function plChkGate(k, days){
  const c = plChkSet(); if (c.off) return true;
  const miss = plChkMissing(k, days); if (!miss.length) return true;
  let go = '';
  const n = days.filter(s => plClassDay(s, k)).length;
  const r = await modal({title:'Before you print: missing plan boxes', wide:true,
    body:`<p class="help mt-0">${miss.length === n ? (n === 1 ? 'This day is' : `All ${n} days are`) : `${miss.length} of ${n} days are`} missing a box your lesson plans need (${esc(c.f.map(f => plRowName(f)).join(', '))}). Click a day to fill it in.</p>
      <ul class="pl-chk">${miss.map(x => `<li><button type="button" class="btn sm" data-chk-go="${x.s}">${plDowOf(x.s).slice(0, 3)} ${plUS(x.s)}</button> <span>${esc(x.miss.join(', '))}</span></li>`).join('')}</ul>
      <p class="help m-0">Choose which boxes are required in <b>Set up › Plan check</b>.</p>`,
    onOpen:root => root.addEventListener('click', e => { const b = e.target.closest('[data-chk-go]'); if (!b) return; go = b.dataset.chkGo; const x = $('[data-mi="0"]', root); if (x) x.click(); }),
    actions:[{label:'Go back', value:null}, {label:'Print anyway', kind:'primary', value:true}]});
  if (go){ S.ui.planWeek = plMonday(go); saveSoon(); if (S.ui.ws === 'plan') renderPlan(); if (typeof dpDialog === 'function') dpDialog(go); }
  return !!r;
}
/* ---------- Rows: rename, reorder, delete and add the week's rows (click a row's name, + Add a row, or Set up › Rows) ----------
   A deleted row only leaves the week, prints and the daily plan: what was written in it stays on the days (saved as
   hide:true), so "Restore" brings it all back. A teacher's own row that was never used is dropped for good. */
const PL_RC_TRASH = '<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5M6.8 7v4M9.2 7v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PL_RC_GRIP = '<svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="3" cy="4" r="1.2"/><circle cx="7" cy="4" r="1.2"/><circle cx="3" cy="8" r="1.2"/><circle cx="7" cy="8" r="1.2"/><circle cx="3" cy="12" r="1.2"/><circle cx="7" cy="12" r="1.2"/></g></svg>';
const plRowUsed = k => Object.values(plData().plans || {}).some(bk => Object.values(bk.days || {}).some(d => d && (String(d[k] || '').trim() || plFilesOf(d, k).length)));
async function plRowsDialog(o = {}){
  const cfg = plRowCfg();
  const row = r => `<div class="pl-row-cfg${r.hide ? ' pl-rc-gone' : ''}" data-k="${esc(r.k)}" data-def="${esc(r.def || '')}"${r.hide ? ' hidden' : ''}>
    <button type="button" class="pl-rc-h" aria-label="Move ${esc(r.n || 'this row')} (arrow keys or drag)" title="Drag to move">${PL_RC_GRIP}</button>
    <input class="inp pl-rc-n" value="${esc(r.n)}" placeholder="${esc(r.def || 'Row name, e.g. Vocabulary')}" aria-label="Row name${r.def ? `, normally ${esc(r.def)}` : ''}">
    <label class="tog pl-rc-p" title="Off keeps this row on screen but out of printouts and copies for Google Sheets"><input type="checkbox" class="pl-rc-print"${r.noPrint ? '' : ' checked'}><span>Print</span></label>
    <button type="button" class="pl-rc-x" data-rc="del" aria-label="Delete ${esc(r.n || 'this row')}" title="Delete this row">${PL_RC_TRASH}</button></div>`;
  const gone = root => { const g = $$('.pl-rc-gone', root), box = $('#pl-rc-gone', root);
    box.hidden = !g.length;
    $('.pl-rc-gl', box).innerHTML = g.map(el => `<span class="pl-rc-chip">${esc($('.pl-rc-n', el).value.trim() || el.dataset.def || 'My row')}<button type="button" class="btn sm" data-rc="back" data-k="${esc(el.dataset.k)}">Restore</button></span>`).join(''); };
  const r = await modal({title:'Rows in the week',
    body:`<p class="help mt-0">Rename a row to match your school’s template, drag <span class="pl-rc-hi">${PL_RC_GRIP}</span> to change the order, or add your own (for example Vocabulary or Accommodations). Your own rows also appear at the end of the daily plan.</p>
      <div id="pl-rc-list" class="pl-rc-list">${cfg.map(row).join('')}</div>
      <button type="button" class="btn sm" id="pl-rc-add">+ Add a row</button>
      <div id="pl-rc-gone" class="pl-rc-gbox" hidden><div class="fld-l">Deleted rows</div><div class="pl-rc-gl"></div><p class="help m-0">What you wrote in a deleted row is kept. Restore it to see it again.</p></div>`,
    actions:[{label:'Reset to the starting rows', run:root => { const list = $('#pl-rc-list', root);
        list.innerHTML = PL_ROWS.map(([k, n]) => row({k, n, def:n})).join('') + cfg.filter(x => x.custom).map(x => row(Object.assign({}, x, {hide:true}))).join(''); gone(root); return false; }},
      {label:'Cancel', value:null},
      {label:'Save', kind:'primary', run:root => { const out = $$('.pl-row-cfg', root).map(el => { const def = el.dataset.def, n = $('.pl-rc-n', el).value.trim(), x = {k:el.dataset.k}, del = el.classList.contains('pl-rc-gone');
          if (!def && (del || !n) && !plRowUsed(x.k)) return null; // an unused row of the teacher's own (deleted, or never named) goes for good
          if (n && n !== def) x.n = n; else if (!def) x.n = n || 'My row';
          if (del) x.hide = true; if (!$('.pl-rc-print', el).checked) x.noPrint = true; return x; }).filter(Boolean);
        if (!out.some(x => !x.hide)){ toast('Keep at least one row', 'error'); return false; } return out; }}],
    onOpen:root => {
      const list = $('#pl-rc-list', root), live = () => $$('.pl-row-cfg:not(.pl-rc-gone)', list);
      const add = () => { list.insertAdjacentHTML('beforeend', row({k:'x' + Math.random().toString(36).slice(2, 9), n:'', def:'', custom:true})); const ins = $$('.pl-rc-n', list), n = ins[ins.length - 1]; n.setAttribute('autofocus', ''); n.focus(); };
      $('#pl-rc-add', root).addEventListener('click', add);
      root.addEventListener('click', e => { const b = e.target.closest('[data-rc]'); if (!b) return;
        if (b.dataset.rc === 'del'){ const el = b.closest('.pl-row-cfg'), nx = live()[live().indexOf(el) + 1] || live()[live().indexOf(el) - 1]; el.classList.add('pl-rc-gone'); el.hidden = true; gone(root); const f = nx && $('.pl-rc-x', nx); if (f) f.focus(); }
        if (b.dataset.rc === 'back'){ const el = $$('.pl-row-cfg', list).find(x => x.dataset.k === b.dataset.k); if (el){ el.classList.remove('pl-rc-gone'); el.hidden = false; gone(root); $('.pl-rc-n', el).focus(); } } });
      // reorder: drag the grip, or focus it and use the arrow keys
      list.addEventListener('keydown', e => { const h = e.target.closest('.pl-rc-h'); if (!h || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return; e.preventDefault();
        const el = h.closest('.pl-row-cfg'), L = live(), i = L.indexOf(el), t = L[i + (e.key === 'ArrowUp' ? -1 : 1)]; if (!t) return;
        if (e.key === 'ArrowUp') t.before(el); else t.after(el); h.focus(); });
      list.addEventListener('pointerdown', e => { const h = e.target.closest('.pl-rc-h'); if (!h || e.button) return; e.preventDefault();
        const el = h.closest('.pl-row-cfg'); el.classList.add('pl-rc-drag'); // moving the row in the page drops pointer capture, so the window listens
        const mv = ev => { const t = live().filter(x => x !== el).find(x => { const r = x.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; });
          if (t){ if (t.previousElementSibling !== el) t.before(el); } else { const L = live().filter(x => x !== el); if (L.length && L[L.length - 1].nextElementSibling !== el) L[L.length - 1].after(el); } };
        const up = () => { el.classList.remove('pl-rc-drag'); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); h.focus(); };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); });
      gone(root);
      if (o.add) add();
      else if (o.k){ const el = $$('.pl-row-cfg', list).find(x => x.dataset.k === o.k); if (el){ const n = $('.pl-rc-n', el); n.setAttribute('autofocus', ''); n.focus(); } } }});
  if (!r) return;
  plData().rows = r; saveSoon(); renderPlan(); toast('Rows saved', 'success');
}
async function plChkDialog(){
  const c = plChkSet();
  const r = await modal({title:'Plan check before printing',
    body:`<p class="help mt-0">Many districts require certain parts in every lesson plan (Philadelphia’s Policy 111 asks for the topic, goals, strategies, materials and textbook pages). Before plans print, EZA Physics lists the days missing a required box.</p>
      <label class="tog mb-2"><input type="checkbox" id="pl-chk-on"${c.off ? '' : ' checked'}><span>Check plans before printing</span></label>
      <fieldset class="fld m-0"><legend class="fld-l">Required boxes</legend><div class="flex flex-wrap gap-x-4 gap-y-1">${plRows().map(([f, l]) => `<label class="tog"><input type="checkbox" class="pl-chk-f" value="${f}"${c.f.includes(f) ? ' checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div></fieldset>`,
    actions:[{label:'Reset', run:root => { $$('.pl-chk-f', root).forEach(x => { x.checked = PL_CHK0.includes(x.value); }); $('#pl-chk-on', root).checked = true; return false; }}, {label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => ({off:!$('#pl-chk-on', root).checked, f:$$('.pl-chk-f', root).filter(x => x.checked).map(x => x.value)})}]});
  if (!r) return;
  plData().chk = r; saveSoon(); toast(r.off ? 'Plans print without a check' : 'Plan check saved', 'success');
}
async function plPrint(mons){
  const k0 = plCourse(); if (!await plChkGate(k0, mons.flatMap(m => plMeet(k0).days.map(i => plAdd(m, i))))) return;
  plStyle();
  $('#page-style').textContent = '@page{size:letter landscape;margin:.4in}';
  $('#print-root').innerHTML = plPrintHTML(plCourse(), mons);
  const ms = mons.slice().sort(), fri = s => { const d = plDate(s); d.setDate(d.getDate() + 4); return plISO(d); };
  printAs(`Lesson plans - ${plCourseName(plCourse())} - ${ms.length > 1 ? plSpan(ms[0], fri(ms[ms.length - 1])) : 'Week of ' + plSpan(ms[0])}`);
  if (framed) toast('If no print dialog opens, this preview frame is blocking it. Open EZA Physics in its own tab to print.', '');
  setTimeout(() => { try { window.print(); } catch { toast('Printing is blocked here.', 'error'); } }, 60);
}
// a sheet cell for the copied week: a name with its link on the next line pastes as a link with that name
function plCellHTML(v){
  const ls = String(v).split('\n'), out = [];
  ls.forEach((l, i) => { const u = l.trim(); if (/^https?:\/\/\S+$/.test(u) && out.length && !out[out.length - 1].startsWith('<a ')){ out[out.length - 1] = `<a href="${esc(u)}">${out[out.length - 1]}</a>`; return; } out.push(rtInline(l)); });
  return out.join('<br>');
}

/* ---------- Dialogs ---------- */
const PL_DOW3 = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
function plMeetSummary(){
  const cs = plCourses(), one = k => { const m = plMeet(k), d = m.days.length === 5 ? 'Every day' : m.days.map(i => PL_DOW3[i]).join(', '); return `${d}, ${m.min || (typeof dpPeriod === 'function' ? dpPeriod() : 50)} min`; };
  return cs.length === 1 ? one(cs[0]) : cs.map(k => `${typeof courseName === 'function' && k !== 'mine' && typeof COURSES !== 'undefined' && COURSES[k] ? COURSES[k].short : plCourseName(k)}: ${one(k)}`).join(' · ');
}
async function plMeetDialog(){
  const cs = plCourses(), P = plData(); if (!isObj(P.meet)) P.meet = {};
  const def = (() => { const m = String(dpDefaults().dur || '').match(/\d+/); return m ? +m[0] : 50; })();
  const row = k => { const m = plMeet(k); return `<div class="pl-meet" data-k="${esc(k)}"><b>${esc(plCourseName(k))}</b>
    <span class="pl-meet-d" role="group" aria-label="Days ${esc(plCourseName(k))} meets">${PL_DOW3.map((d, i) => `<label><input type="checkbox" value="${i}"${m.days.includes(i) ? ' checked' : ''}> ${d}</label>`).join('')}</span>
    <label class="pl-meet-m"><input class="inp" type="number" min="10" max="240" step="1" value="${m.min || def}" aria-label="Minutes per class"> min</label></div>`; };
  const r = await modal({title:'Class days and length',
    body:`<p class="help mt-0">Which weekdays each course meets and how long a class runs. The week in Lesson plans shows only those days, and the daily plan’s minutes bar uses the class length.</p>
      <div class="grid gap-2">${cs.map(row).join('')}</div>
      <style>.pl-meet{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:8px 10px;border:1px solid var(--line);border-radius:10px}.pl-meet b{min-width:130px}.pl-meet-d{display:inline-flex;gap:10px;flex-wrap:wrap}.pl-meet-d label{display:inline-flex;gap:4px;align-items:center}.pl-meet-m{display:inline-flex;align-items:center;gap:6px}.pl-meet-m .inp{width:76px}</style>`,
    actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => {
      const out = {}; for (const el of $$('.pl-meet', root)){ const days = $$('.pl-meet-d input:checked', el).map(x => +x.value), min = Math.round(+$('.pl-meet-m input', el).value || 0);
        if (!days.length){ toast(`Pick at least one day for ${plCourseName(el.dataset.k)}`, 'error'); return false; }
        if (min < 10 || min > 240){ toast('A class runs 10 to 240 minutes', 'error'); return false; }
        out[el.dataset.k] = {days, min}; }
      return out; }}]});
  if (!r) return;
  Object.entries(r).forEach(([k, m]) => { if (m.days.length === 5 && m.min === def) Reflect.deleteProperty(P.meet, k); else P.meet[k] = m; });
  saveSoon(); if (S.ui.ws === 'plan') renderPlan();
  toast('Class days saved', 'success');
}
async function plCalDialog(){
  const P = plData(), c = P.cal;
  const row = (s, l) => `<div class="pl-cal-row"><input type="date" class="inp pl-c-d" value="${esc(s || '')}" aria-label="Date"><input class="inp pl-c-l" value="${esc(l || '')}" placeholder="What it is, e.g. OFF (Labor Day) or PD Day" aria-label="What the day is"><button class="btn sm pl-c-x" type="button" aria-label="Remove this day">×</button></div>`;
  const list = Object.keys(c.off).sort().map(s => row(s, c.off[s])).join('');
  const r = await modal({title:'School calendar', wide:true,
    body:`<p class="help mt-0">The same calendar holds for every course. Weekends are always off. Days with no school show as one gray box in the planner, and pushing plans forward skips them.</p>
      <div class="flex gap-3 flex-wrap">${F('First day of school', `<input type="date" class="inp" id="pl-c-first" value="${esc(c.first || '')}">`)}${F('Last day of school', `<input type="date" class="inp" id="pl-c-last" value="${esc(c.last || '')}">`)}</div>
      <h4 class="mb-1">Days with no school or no classes</h4><div id="pl-c-list">${list}</div><button class="btn sm" type="button" id="pl-c-add">+ Add a day</button>
      <p class="pl-hint" id="pl-c-count"></p>`,
    actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => {
      const off = {}; $$('.pl-cal-row', root).forEach(rw => { const s = $('.pl-c-d', rw).value, l = $('.pl-c-l', rw).value.trim(); if (plDate(s)) off[s] = l || 'No school'; });
      return {first:$('#pl-c-first', root).value, last:$('#pl-c-last', root).value, off}; }}],
    onOpen:root => {
      const count = () => { const a = $('#pl-c-first', root).value, z = $('#pl-c-last', root).value, n = $('#pl-c-count', root);
        if (!plDate(a) || !plDate(z) || z < a){ n.textContent = ''; return; }
        const offs = new Set($$('.pl-c-d', root).map(x => x.value)); let k = 0; for (let s = a; s <= z; s = plAdd(s, 1)) if (!plWeekend(s) && !offs.has(s)) k++;
        n.textContent = `${k} school days.`; };
      $('#pl-c-add', root).onclick = () => { $('#pl-c-list', root).insertAdjacentHTML('beforeend', row('', '')); const ins = $$('.pl-c-d', root); ins[ins.length - 1].focus(); };
      const box = $('.mbox', root); box.addEventListener('click', e => { const x = e.target.closest('.pl-c-x'); if (x){ x.closest('.pl-cal-row').remove(); count(); } });
      box.addEventListener('input', count); count(); }});
  if (!r) return;
  const added = Object.keys(r.off).filter(s => !c.off[s]);
  const clash = added.filter(s => plCourses().some(k => !plEmpty(plBook(k).days[s])));
  // newly added days off that already have plans: those plans move forward, so nothing is lost
  c.first = r.first; c.last = r.last;
  Object.keys(c.off).forEach(s => { if (!(s in r.off)) delete c.off[s]; });
  Object.keys(r.off).forEach(s => { if (c.off[s]) c.off[s] = r.off[s]; });
  added.sort().forEach(s => plMakeOff(s, r.off[s], plCourses()));
  saveSoon(); renderPlan();
  toast(clash.length ? `Calendar saved. Plans on ${clash.length} new day${clash.length === 1 ? '' : 's'} off moved forward a day.` : 'Calendar saved', 'success');
}
async function plTypesDialog(){
  const P = plData();
  const row = t => `<div class="pl-type-row"><div class="flex gap-2"><input class="inp pl-t-n" value="${esc(t.n)}" placeholder="Name, e.g. Lab" aria-label="Name" data-k="${esc(t.k || '')}"><button class="btn sm pl-t-x" type="button" aria-label="Remove this kind of day">×</button></div><textarea class="inp pl-t-s" rows="4" aria-label="Lesson structure it starts with" placeholder="The lesson structure this kind of day starts with">${esc(t.struct || '')}</textarea></div>`;
  const r = await modal({title:'Kinds of days', wide:true,
    body:`<p class="help mt-0">Pick a kind of day at the top of a day, and an empty Lesson structure box fills with its structure. Change them to match how you teach.</p><div id="pl-t-list">${P.types.map(row).join('')}</div><button class="btn sm" type="button" id="pl-t-add">+ Add a kind of day</button>`,
    actions:[{label:'Reset to the starting list', run:root => { $('#pl-t-list', root).innerHTML = PL_TYPES0.map(row).join(''); return false; }}, {label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => $$('.pl-type-row', root).map(rw => { const n = $('.pl-t-n', rw).value.trim(); return n ? {k:$('.pl-t-n', rw).dataset.k || 't' + Math.random().toString(36).slice(2, 8), n, struct:$('.pl-t-s', rw).value} : null; }).filter(Boolean)}],
    onOpen:root => { $('#pl-t-add', root).onclick = () => $('#pl-t-list', root).insertAdjacentHTML('beforeend', row({k:'', n:'', struct:''})); $('.mbox', root).addEventListener('click', e => { const x = e.target.closest('.pl-t-x'); if (x) x.closest('.pl-type-row').remove(); }); }});
  if (!r) return;
  P.types = r.length ? r : clone(PL_TYPES0); saveSoon(); renderPlan(); toast('Kinds of days saved', 'success');
}
async function plUnitsDialog(drafts){
  const k = plCourse(), b = plBook(k);
  const used = [...new Set(Object.keys(b.days).sort().map(s => plUnitOf(b, s).u).filter(Boolean).concat(Object.keys(b.units), Object.keys(drafts || {})))];
  const row = u => `<div class="pl-unit-row"><label class="fld"><span class="fld-l">${esc(u)}</span><textarea class="inp pl-u-s" rows="4" data-unit="${esc(u)}" placeholder="Standards for this unit, e.g. HS-PS2-1 and its text">${esc(drafts && u in drafts ? drafts[u] : plUnitStd(b, u))}</textarea></label>
    <button class="btn sm pl-u-pick" type="button" data-unit="${esc(u)}" style="margin-top:4px">+ Pick PA STEELS standards…</button>
    ${typeof plUnitFiles === 'function' && plUnitFiles(b, u).length ? `<div class="pl-hint" style="margin-top:6px">Files on every day of this unit (uncheck to take one off):</div>${plUnitFiles(b, u).map(x => `<label class="tog"><input type="checkbox" class="pl-u-f" data-unit="${esc(u)}" data-url="${esc(x.u)}" checked>${plFileIcon(x.u, x.t)} ${esc(plFileName(x))}</label>`).join('')}` : ''}</div>`;
  const r = await modal({title:`Unit standards and files, ${plCourseName(k)}`, wide:true,
    body:`<p class="help mt-0">Write each unit’s standards once. Any day in that unit with an empty Standards box shows and prints them. To put a file on every day of a unit, use <b>+ File</b> under Resources and check “every day of the unit”.</p>${used.length ? used.map(row).join('') : '<p>No units yet. Type a unit in the Unit row of a day first.</p>'}
      ${F('Another unit', '<input class="inp" id="pl-u-new" placeholder="Unit name" list="pl-units">')}`,
    actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => { const o = {}; $$('.pl-u-s', root).forEach(t => { o[t.dataset.unit] = t.value; }); const n = $('#pl-u-new', root).value.trim(); if (n && !(n in o)) o[n] = ''; if (root.dataset.pick === undefined && typeof plUnitFilesSet === 'function') $$('.pl-u-f:not(:checked)', root).forEach(c => plUnitFilesSet(b, c.dataset.unit, plUnitFiles(b, c.dataset.unit).filter(x => x.u !== c.dataset.url)));
      return root.dataset.pick !== undefined ? {pick:root.dataset.pick, o} : o; }}],
    // one dialog shows at a time: picking standards keeps what was typed, opens the standards list, then comes back here
    onOpen:root => { delete root.dataset.pick; $('.mbox', root).addEventListener('click', e => { const bt = e.target.closest('.pl-u-pick'); if (!bt) return; root.dataset.pick = bt.dataset.unit; $('[data-mi="1"]', root).click(); }); }});
  if (r && r.pick !== undefined){ const o = r.o; await stdBrowse({get:() => plStdCodes(o[r.pick]).join(', '), set:v => { o[r.pick] = plStdWrite(o[r.pick], splitStd(v)); }}); return plUnitsDialog(o); }
  if (!r) return;
  Object.entries(r).forEach(([u, std]) => { const rec = isObj(b.units[u]) ? b.units[u] : null, files = rec && Array.isArray(rec.files) && rec.files.length;
    if (String(std).trim() || files) b.units[u] = Object.assign(rec || {}, {std}); else if (rec) delete b.units[u]; else if (!used.includes(u)) b.units[u] = {std:''}; });
  saveSoon(); renderPlan(); toast('Unit standards saved', 'success');
}
async function plPrintRange(){
  const mon = plWeek(), last = plLastPlanned() || mon;
  const r = await modal({title:'Print several weeks',
    body:`<p class="help mt-0">Each week prints on its own landscape page.</p><div class="flex gap-3 flex-wrap">${F('From the week of', `<input type="date" class="inp" id="pl-pr-a" value="${mon}">`)}${F('To the week of', `<input type="date" class="inp" id="pl-pr-z" value="${plMonday(last > mon ? last : mon)}">`)}</div>`,
    actions:[{label:'Cancel', value:null}, {label:'Print', kind:'primary', run:root => ({a:$('#pl-pr-a', root).value, z:$('#pl-pr-z', root).value})}]});
  if (!r || !plDate(r.a) || !plDate(r.z)) return;
  const mons = []; for (let m = plMonday(r.a); m <= plMonday(r.z) && mons.length < 60; m = plAdd(m, 7)) mons.push(m);
  plPrint(mons);
}
async function plOffDialog(s){
  const r = await modal({title:`No school on ${PL_DOW[(plDate(s).getDay() + 6) % 7]} ${plUS(s)}`,
    body:`${F('What it is', '<input class="inp" id="pl-o-l" placeholder="For example Snow day, OFF (Holiday) or PD Day" autofocus>')}<p class="help">Plans on this day, and every plan after it, move one school day later in every course.</p>`,
    actions:[{label:'Cancel', value:null}, {label:'Mark as no school', kind:'primary', run:root => $('#pl-o-l', root).value.trim() || 'No school'}]});
  if (!r) return;
  plMakeOff(s, r, plCourses()); saveSoon(); renderPlan(); toast(`${plUS(s)} is now ${r}. Later plans moved a day.`, 'success');
}
async function plCopyDayDialog(s){
  const cs = plCourses(), k = plCourse();
  const r = await modal({title:`Copy ${plUS(s)}`,
    body:`<div class="flex gap-3 flex-wrap">${F('To the day', `<input type="date" class="inp" id="pl-cp-d" value="${s}">`)}${cs.length > 1 ? F('In the course', `<select class="inp" id="pl-cp-k">${cs.map(c => `<option value="${c}"${c === k ? ' selected' : ''}>${esc(plCourseName(c))}</option>`).join('')}</select>`) : ''}</div><p class="help">The plan already on that day is replaced.</p>`,
    actions:[{label:'Cancel', value:null}, {label:'Copy', kind:'primary', run:root => { const o = {d:$('#pl-cp-d', root).value, k:cs.length > 1 ? $('#pl-cp-k', root).value : k};
      // a plan on a weekend, a day off or a day the course doesn't meet would be saved where the week never shows it
      if (plDate(o.d) && !plClassDay(o.d, o.k)){ toast(plWeekend(o.d) ? 'Pick a weekday' : plOff(o.d) ? `${plUS(o.d)} is ${plOff(o.d)}. Pick a school day.` : `${plCourseName(o.k)} doesn’t meet on ${plDowOf(o.d)}s. Pick one of its class days.`, 'error'); return false; }
      return o; }}]});
  if (!r || !plDate(r.d)) return;
  if (r.d === s && r.k === k) return;
  const src = plBook(k).days[s]; const to = plBook(r.k);
  if (src) to.days[r.d] = clone(src); else delete to.days[r.d];
  saveSoon(); renderPlan(); toast(`Copied to ${plUS(r.d)}${r.k !== k ? ' in ' + plCourseName(r.k) : ''}`, 'success');
}

/* ---------- Copy a week, a unit or any dates to another course, or to other dates (next year, after a snow week) ----------
   School day i of the range lands on school day i from the start date, so days off on either side are skipped. */
function plUnitRange(b, u){ const k = plKeyOf(b), ds = Object.keys(b.days).filter(s => plClassDay(s, k) && plUnitOf(b, s).u === u).sort(); return ds.length ? [ds[0], ds[ds.length - 1]] : null; }
// the run of a unit around the week on screen: a unit copied to next year is a second run, and only one is copied
const plCopyRange = (b, u) => typeof uvRange === 'function' ? uvRange(b, u, plWeek()) : plUnitRange(b, u);
function plCopyPlans(o){
  const from = plBook(o.from), to = plBook(o.to), src = plSchoolDays(o.a, o.b, o.from);
  const dst = []; for (let t = o.start; dst.length < src.length; t = plAdd(t, 1)){ if (plClassDay(t, o.to)) dst.push(t); if (t > plAdd(o.start, 800)) break; }
  let n = 0, kept = 0, units = 0; const pairs = [];
  // read every source day (and its unit) before writing: copying a week a few days later in the same course
  // writes onto days that are still to be read
  const snap = src.map(s => ({d:from.days[s] ? clone(from.days[s]) : null, u:plUnitOf(from, s).u}));
  src.forEach((s, i) => { const t = dst[i]; if (!t) return; const d0 = snap[i].d; if (plEmpty(d0) && i) return;
    const d = clone(d0 || {}), out = to.days[t] ? clone(to.days[t]) : {};
    // the first day writes the unit out, so the unit carries over in the course it lands in
    if (i === 0 && o.rows.includes('unit') && !String(d.unit || '').trim()){ const u = snap[0].u; if (u) d.unit = u; }
    if (plEmpty(d)) return;
    let any = false;
    o.rows.forEach(f => { const v = String(d[f] || ''); if (!v.trim()) return; if (o.mode === 'fill' && String(out[f] || '').trim()){ kept++; return; } out[f] = v; any = true; { const ik = f === 'struct' ? 'steps' : f + 'Items'; if (Array.isArray(d[ik])) out[ik] = clone(d[ik]); else Reflect.deleteProperty(out, ik); } if (d[f + 'H']) out[f + 'H'] = clone(d[f + 'H']); else Reflect.deleteProperty(out, f + 'H');
      if (PL_PRAC.includes(f) && plPracOf(d, f).length && (o.mode !== 'fill' || !plPracOf(out, f).length)) out[f + 'Prac'] = clone(plPracOf(d, f)); });
    PL_PRAC.forEach(f => { if (o.rows.includes(f) && !String(d[f] || '').trim() && plPracOf(d, f).length && (o.mode !== 'fill' || !plPracOf(out, f).length)){ out[f + 'Prac'] = clone(plPracOf(d, f)); any = true; } });
    o.rows.forEach(f => { if (plFilesOf(d, f).length && (o.mode !== 'fill' || !plFilesOf(out, f).length)){ out[f + 'Files'] = clone(plFilesOf(d, f)); any = true; } });
    if (o.rows.includes('struct') && Array.isArray(d.links) && d.links.length && (o.mode !== 'fill' || !(out.links || []).length)){ out.links = clone(d.links); any = true; }
    if (o.rows.includes('res') && Array.isArray(d.resHide) && d.resHide.length && (o.mode !== 'fill' || !(out.resHide || []).length)) out.resHide = clone(d.resHide);
    if (d.type && (o.mode !== 'fill' || !out.type)){ out.type = d.type; any = true; }
    if (any){ to.days[t] = out; n++; pairs.push([s, t]); } });
  // Standards and files set for a whole unit live on the unit, not on its days: bring them along to the unit each day lands in
  const done = new Set();
  pairs.forEach(([s, t]) => { const su = snap[src.indexOf(s)].u, tu = plUnitOf(to, t).u, sr = su && isObj(from.units[su]) ? from.units[su] : null;
    if (!sr || !tu || done.has(tu) || (o.from === o.to && su === tu)) return; done.add(tu);
    const tr = isObj(to.units[tu]) ? to.units[tu] : null;
    if (o.rows.includes('std') && String(sr.std || '').trim() && (o.mode !== 'fill' || !tr || !String(tr.std || '').trim())){ (to.units[tu] = tr || {}).std = sr.std; units++; }
    if (o.rows.includes('res') && Array.isArray(sr.files) && sr.files.length){ const r = to.units[tu] = to.units[tu] || {std:''}, have = Array.isArray(r.files) ? r.files : [];
      const add = sr.files.filter(x => !have.some(y => y.u === x.u)); if (add.length){ r.files = have.concat(clone(add)); units++; } } });
  return {n, kept, units, last:dst[src.length - 1] || ''};
}
// the units a course's plans name, each with its dates, for the "A whole unit" list
function plCopyUnitOpts(k, cur){ const b = plBook(k), units = [...new Set(Object.keys(b.days).sort().map(s => plUnitOf(b, s).u).filter(Boolean))];
  return units.map(u => { const g = plCopyRange(b, u); return `<option value="${esc(u)}"${u === cur ? ' selected' : ''}>${esc(u)}${g ? ` (${plMD(g[0])} to ${plMD(g[1])})` : ''}</option>`; }).join(''); }
async function plCopyDialog(){
  const cs = plCourses(), k0 = plCourse(), mon = plWeek(), fri = plAdd(mon, 4);
  const cur = plUnitOf(plBook(k0), mon).u || plUnitOf(plBook(k0), fri).u || '';
  const other = cs.find(c => c !== k0) || k0;
  const opts = sel => cs.map(c => `<option value="${c}"${c === sel ? ' selected' : ''}>${esc(plCourseName(c))}</option>`).join('');
  // the days being copied, from the What to copy choice (null, after a message, when it can't be worked out)
  const range = root => { const b = plBook($('#pl-cf', root).value), w = ($('input[name="pl-cw"]:checked', root) || {}).value;
    if (w === 'unit'){ const g = plCopyRange(b, $('#pl-cu', root).value); if (!g) toast('That unit has no planned days', 'error'); return g; }
    if (w === 'dates'){ const a = $('#pl-ca', root).value, z = $('#pl-cb', root).value; if (!plDate(a) || !plDate(z) || z < a){ toast('Pick a start and an end date', 'error'); return null; } return [a, z]; }
    return [mon, fri]; };
  const r = await modal({title:'Copy plans', wide:true,
    body:`<div class="grid gap-3">
      <div class="flex gap-3 flex-wrap items-end">${F('From', `<select class="inp" id="pl-cf" style="width:auto">${opts(k0)}</select>`)}<span aria-hidden="true" style="padding-bottom:10px">→</span>${F('Into', `<select class="inp" id="pl-ck" style="width:auto">${opts(other)}</select>`)}
        <span class="help" style="padding-bottom:10px">${cs.length > 1 ? 'Copy into another course, or into the same course on later dates.' : 'Add a second course in Settings → Courses to copy plans between courses.'}</span></div>
      <fieldset class="fld m-0"><legend class="fld-l">What to copy</legend>
        <label class="tog"><input type="radio" name="pl-cw" value="week" checked><span>This week, ${plMD(mon)} to ${plMD(fri)}</span></label>
        <label class="tog" id="pl-cw-u"><input type="radio" name="pl-cw" value="unit"><span>A whole unit <select class="inp" id="pl-cu" style="width:auto;display:inline-block;margin-left:6px">${plCopyUnitOpts(k0, cur)}</select></span></label>
        <label class="tog"><input type="radio" name="pl-cw" value="dates"><span>These dates <input type="date" class="inp" id="pl-ca" value="${mon}" style="width:auto;display:inline-block"> to <input type="date" class="inp" id="pl-cb" value="${fri}" style="width:auto;display:inline-block"></span></label></fieldset>
      <div class="flex gap-3 flex-wrap items-end">
        ${F('Starting on', `<span class="flex gap-2 flex-wrap items-center"><input type="date" class="inp" id="pl-cs" value="" aria-describedby="pl-cs-h" style="width:auto"><button type="button" class="btn sm" data-cs="next" title="The Monday after the days you copy">Next week</button><button type="button" class="btn sm" data-cs="year" title="The same weekday, 52 weeks later">Next school year</button><button type="button" class="btn sm" data-cs="same">Same dates</button></span><span class="help" id="pl-cs-h">Same dates copies into another course. Pick a later date to move the plans there.</span>`)}</div>
      <fieldset class="fld m-0"><legend class="fld-l">Boxes</legend><div class="flex flex-wrap gap-x-4 gap-y-1">${plRows({all:true}).map(([f, l]) => `<label class="tog"><input type="checkbox" class="pl-cr" value="${f}"${f === 'notes' ? '' : ' checked'}><span>${esc(l)}</span></label>`).join('')}<label class="tog"><input type="checkbox" class="pl-cr" value="__extra" checked><span>Daily plan sections</span></label></div>
        <span class="help">Standards bring the unit’s standards too. Practice pages and files go with Resources and Homework. Daily plan sections are the rest of the daily plan (anticipatory set, differentiation, closure, assessments, technology…). The kind of day always comes along.</span></fieldset>
      <fieldset class="fld m-0"><legend class="fld-l">Days that already have plans</legend>
        <label class="tog"><input type="radio" name="pl-cm" value="fill" checked><span>Fill only the empty boxes</span></label>
        <label class="tog"><input type="radio" name="pl-cm" value="replace"><span>Replace what's there</span></label></fieldset></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Copy plans', kind:'primary', run:root => {
      const k = $('#pl-cf', root).value, rows = $$('.pl-cr', root).filter(x => x.checked).flatMap(x => x.value === '__extra' ? PL_DAY_EXTRA : [x.value]);
      const g = range(root); if (!g) return false; const [a, z] = g;
      if (!rows.length){ toast('Pick at least one box', 'error'); return false; }
      const to = $('#pl-ck', root).value, start = $('#pl-cs', root).value || a;
      if (to === k && start === a){ toast('Pick another course to copy into, or a different start date', 'error'); return false; }
      return {from:k, to, a, b:z, start, rows, mode:($('input[name="pl-cm"]:checked', root) || {}).value || 'fill'}; }}],
    onOpen:root => { const f = $('#pl-cf', root), t = $('#pl-ck', root), u = $('#pl-cu', root);
      const sync = () => { u.innerHTML = plCopyUnitOpts(f.value, cur); $('#pl-cw-u', root).hidden = !u.options.length; };
      f.addEventListener('change', () => { if (t.value === f.value){ const o = cs.find(c => c !== f.value); if (o) t.value = o; } sync(); }); sync();
      // quick start dates: the week after the days being copied, the same weekday next school year, or the same dates
      $$('[data-cs]', root).forEach(bt => bt.addEventListener('click', () => { const g = range(root); if (!g) return; const box = $('#pl-cs', root), q = bt.dataset.cs;
        box.value = q === 'same' ? '' : q === 'next' ? plAdd(plMonday(g[1]), 7) : plAdd(g[0], 364); })); }});
  if (!r) return;
  const res = plCopyPlans(r);
  saveSoon(); renderPlan();
  toast(res.n ? `Copied ${res.n} day${res.n === 1 ? '' : 's'} into ${plCourseName(r.to)}${r.start !== r.a ? `, ${plMD(r.start)} to ${plMD(res.last)}` : ''}${res.units ? ', plus the unit’s standards and files' : ''}${res.kept ? `. ${res.kept} box${res.kept === 1 ? '' : 'es'} already filled stayed as they were` : ''}` : 'Nothing to copy: those days have no plans', res.n ? 'success' : '');
}

/* ---------- Import from a spreadsheet (.xlsx, as Google Sheets downloads it) ----------
   Reads any sheet laid out like a weekly plan: a row of day headers with dates (Monday 09/07/2026 …) in the columns
   after the first, then rows named in the first column (Unit, Topic, Objectives, …). Several weeks may sit in one sheet
   and in several sheets. A day whose every box says the same "OFF …", "PD Day", "Conferences …" and the like becomes a
   no-school day on the calendar. */
const PL_LABELS = [[/^unit/i, 'unit'], [/^topic/i, 'topic'], [/^(objective|swbat|goal)/i, 'obj'], [/^standard/i, 'std'], [/^(lesson\s*structure|structure|procedure|activities|agenda|lesson)/i, 'struct'], [/^(instructional\s*)?(strateg|method)/i, 'strat'], [/^(resource|material)/i, 'res'], [/^(text\s*book|reading|book\b|pages?\b)/i, 'book'], [/^home\s*work|^hw\b/i, 'hw'], [/^(thought|reflection|notes?)\b/i, 'notes']];
const PL_OFF_RE = /^(off\b|no school|pd\b|pd day|professional development|sel day|conferences?\b|benchmark|career day|holiday|snow day|in-?service|early dismissal)/i;
async function plUnzip(buf){
  const u8 = new Uint8Array(buf), dv = new DataView(buf), files = {};
  let e = u8.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
  for (let i = 0; i < n; i++){
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const meth = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
    files[name] = {meth, csz, lo}; p += 46 + nl + xl + cl;
  }
  const read = async name => { const f = files[name]; if (!f) return null;
    const start = f.lo + 30 + dv.getUint16(f.lo + 26, true) + dv.getUint16(f.lo + 28, true), data = u8.subarray(start, start + f.csz);
    if (f.meth === 0) return new TextDecoder().decode(data);
    const ds = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return await new Response(ds).text(); };
  return {names:Object.keys(files), read};
}
const plXml = t => new DOMParser().parseFromString(t, 'application/xml');
const plKids = (el, tag) => [...el.getElementsByTagName(tag)];
function plColNum(ref){ const m = /^([A-Z]+)(\d+)$/.exec(ref || ''); if (!m) return null; let c = 0; for (const ch of m[1]) c = c * 26 + ch.charCodeAt(0) - 64; return {c, r:+m[2]}; }
async function plReadXlsx(file){
  const z = await plUnzip(await file.arrayBuffer());
  const ssT = await z.read('xl/sharedStrings.xml'), ss = ssT ? plKids(plXml(ssT), 'si').map(si => plKids(si, 't').map(t => t.textContent).join('')) : [];
  const sheets = z.names.filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)));
  const out = [];
  for (const name of sheets){
    const doc = plXml(await z.read(name)), grid = {};
    // links on cells (a Drive file or a web page) come from the sheet's relationships
    const relT = await z.read(name.replace('worksheets/', 'worksheets/_rels/') + '.rels'), rel = {};
    if (relT) plKids(plXml(relT), 'Relationship').forEach(r => { rel[r.getAttribute('Id')] = r.getAttribute('Target'); });
    const links = {}; plKids(doc, 'hyperlink').forEach(h => { const id = h.getAttribute('r:id') || h.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'); if (id && rel[id]) links[h.getAttribute('ref')] = rel[id]; });
    plKids(doc, 'c').forEach(c => { const ref = c.getAttribute('r'), at = plColNum(ref); if (!at) return;
      const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0];
      let val = t === 's' ? (ss[+(v && v.textContent)] ?? '') : t === 'inlineStr' ? plKids(c, 't').map(x => x.textContent).join('') : v ? v.textContent : '';
      if (links[ref] && !String(val).includes(links[ref])) val = String(val) + (val ? '\n' : '') + links[ref];
      (grid[at.r] || (grid[at.r] = {}))[at.c] = String(val); });
    out.push(grid);
  }
  return out;
}
// a date in a header cell: "Monday 09/07/2026", "9/7/2026", "2026-09-07", or a spreadsheet date number
function plCellDate(v){
  const s = String(v || '').trim(); let m;
  if ((m = /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(s))){ const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return plISO(new Date(y, +m[1] - 1, +m[2])); }
  if ((m = /(\d{4})-(\d{2})-(\d{2})/.exec(s))) return `${m[1]}-${m[2]}-${m[3]}`;
  if (/^\d{5}(\.\d+)?$/.test(s) && +s > 30000 && +s < 70000){ const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(+s) * 864e5); return plISO(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); }
  return '';
}
function plParseGrids(grids){
  const days = {};
  grids.forEach(grid => {
    let cols = {};
    Object.keys(grid).map(Number).sort((a, b) => a - b).forEach(r => {
      const row = grid[r], lab = String(row[1] || '').trim();
      const dated = Object.keys(row).map(Number).filter(c => c > 1 && plCellDate(row[c]));
      // a row named like one of the teacher's rows (renamed or their own) goes there first
      const field = (plRowCfg().find(x => x.n.trim().toLowerCase() === String(lab).trim().toLowerCase().replace(/:$/, '')) || {}).k || (PL_LABELS.find(([re]) => re.test(lab)) || [])[1];
      if (dated.length >= 2 && !field){ cols = {}; dated.forEach(c => { cols[c] = plCellDate(row[c]); }); return; }
      if (!field) return;
      Object.entries(cols).forEach(([c, s]) => { const v = String(row[c] || '').trim(); if (!v) return; (days[s] || (days[s] = {}))[field] = v; });
    });
  });
  const plans = {}, off = {};
  Object.entries(days).forEach(([s, d]) => {
    const vals = Object.values(d).map(x => x.trim()), first = vals[0];
    if (plWeekend(s)) return;
    if (vals.length && vals.every(x => x === first) && PL_OFF_RE.test(first)){ off[s] = first; return; }
    plans[s] = typeof plDayToFiles === 'function' ? plDayToFiles(d) : d;
  });
  return {plans, off};
}
async function plImportDialog(){
  const cs = plCourses(), k = plCourse();
  let parsed = null;
  const r = await modal({title:'Import lesson plans from a spreadsheet', wide:true,
    body:`<p class="help mt-0">In Google Sheets choose <b>File › Download › Microsoft Excel (.xlsx)</b>, then pick that file here. EZA Physics reads weeks laid out with dated day headers and rows named Unit, Topic, Objectives, Standards, Lesson structure, Strategies, Resources, Textbook pages, Homework and Thoughts & reflection. The file stays on this computer.</p>
      ${F('Spreadsheet (.xlsx)', '<input type="file" class="inp" id="pl-im-f" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet">')}
      ${cs.length > 1 ? F('Into the course', `<select class="inp" id="pl-im-k">${cs.map(c => `<option value="${c}"${c === k ? ' selected' : ''}>${esc(plCourseName(c))}</option>`).join('')}</select>`) : ''}
      <label class="tog"><input type="checkbox" id="pl-im-off" checked>Add its days off (OFF, PD Day, Conferences…) to the school calendar</label>
      <label class="tog"><input type="checkbox" id="pl-im-rep">Replace days that already have a plan in EZA Physics</label>
      <p class="pl-hint" id="pl-im-sum" role="status"></p>`,
    actions:[{label:'Cancel', value:null}, {label:'Import', kind:'primary', run:root => { if (!parsed){ $('#pl-im-sum', root).textContent = 'Pick a spreadsheet first.'; return false; }
      return {k:cs.length > 1 ? $('#pl-im-k', root).value : k, off:$('#pl-im-off', root).checked, rep:$('#pl-im-rep', root).checked}; }}],
    onOpen:root => { $('#pl-im-f', root).addEventListener('change', async e => { const f = e.target.files[0], sum = $('#pl-im-sum', root); parsed = null; if (!f) return;
      sum.textContent = 'Reading…';
      try { parsed = plParseGrids(await plReadXlsx(f)); }
      catch (err){ sum.textContent = 'EZA Physics could not read that file. Download it from Google Sheets as Microsoft Excel (.xlsx) and try again.'; return; }
      const np = Object.keys(parsed.plans).length, no = Object.keys(parsed.off).length;
      if (!np && !no){ parsed = null; sum.textContent = 'No weekly plans found. The sheet needs a row of dated day headers and rows named Unit, Topic and so on.'; return; }
      const ds = Object.keys(parsed.plans).concat(Object.keys(parsed.off)).sort();
      sum.textContent = `Found ${np} day${np === 1 ? '' : 's'} with plans and ${no} day${no === 1 ? '' : 's'} off, from ${plUS(ds[0])} to ${plUS(ds[ds.length - 1])}.`; }); }});
  if (!r || !parsed) return;
  const P = plData(), b = plBook(r.k); let n = 0, kept = 0;
  if (r.off) Object.entries(parsed.off).forEach(([s, l]) => { P.cal.off[s] = l; });
  Object.entries(parsed.plans).forEach(([s, d]) => { if (!r.rep && !plEmpty(b.days[s])){ kept++; return; } b.days[s] = d; n++; });
  const ds = Object.keys(parsed.plans).concat(Object.keys(parsed.off)).sort();
  if (!P.cal.first && ds.length) P.cal.first = ds[0];
  S.ui.planCourse = r.k; if (ds.length) S.ui.planWeek = plMonday(Object.keys(parsed.plans).sort()[0] || ds[0]);
  saveSoon(); renderPlan();
  toast(`Imported ${n} day${n === 1 ? '' : 's'} of plans${kept ? `. ${kept} day${kept === 1 ? '' : 's'} that already had plans kept them` : ''}.`, 'success');
}

/* ---------- Standards from the site's PA STEELS list ----------
   A Standards box holds plain text, as the teacher's sheet does: each picked standard is its code (with the aligned NGSS code)
   on one line and its full text on the next. Picking again keeps anything else the teacher wrote in the box. */
const PL_STD_RE = /3\.\d\.9-12\.?[A-Za-z]{1,2}\b/g;
const plStdCodes = txt => [...new Set((String(txt || '').match(PL_STD_RE) || []).map(stdCanon).filter(c => stdInfo(c)))];
const plStdBlock = c => { const r = stdInfo(c); return r ? `${r.code}${r.ngss ? ` (${r.ngss})` : ''}\n${r.text}` : c; };
function plStdWrite(txt, codes){
  const lines = String(txt || '').split('\n'), keep = [];
  for (let i = 0; i < lines.length; i++){
    const ln = lines[i].trim(), m = ln.match(/^3\.\d\.9-12\.?[A-Za-z]{1,2}\b/), r = m ? stdInfo(m[0]) : null;
    if (r){ if (lines[i + 1] !== undefined && lines[i + 1].trim() === r.text) i++; continue; } // a picked standard's code line and its text line
    if (ln && Object.values(STD).some(x => x.text === ln)) continue;
    keep.push(lines[i]);
  }
  const own = keep.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return [own].concat(codes.filter(c => stdInfo(c)).map(plStdBlock)).filter(Boolean).join('\n');
}
function plDayDrop(b, s){ if (plEmpty(b.days[s])) Reflect.deleteProperty(b.days, s); }
async function plStdPick(s){
  const b = plBook(), had = String((b.days[s] || {}).std || '');
  // an empty box starts from the unit's standards, the gray text it shows
  const base = had.trim() ? had : plUnitStd(b, plUnitOf(b, s).u);
  await stdBrowse({get:() => plStdCodes(base).join(', '), set:v => {
    const d = b.days[s] || (b.days[s] = {}); d.std = plStdWrite(base, splitStd(v)); plDayDrop(b, s);
    saveSoon(); renderPlan(); }});
}

/* ---------- Practice pages handed out on a day (as a resource or as homework) ---------- */
const plPracName = t => /^practice\b/i.test(t) ? t : 'Practice: ' + t; // many page titles already start with "Practice:"
const plPracRec = sid => (S.meta.practiceSets || []).find(x => x.sid === sid) || null;
function plPracTools(d, s, f, label){
  const chips = plPracOf(d, f).map((p, i) => { const rec = plPracRec(p.sid), t = (rec && rec.title) || p.t || 'Practice page';
    return `<button class="pl-chip${rec ? '' : ' gone'}" data-act="pl-prac-open" data-d="${s}" data-f="${f}" data-i="${i}" title="${esc(rec ? t + ': copy its link, try it or edit it' : t + ' was deleted from your practice pages')}"><span>${esc(plPracName(t))}</span></button>`; }).join('');
  return `<div class="pl-tools">${chips}<button class="btn sm pl-mini" data-act="pl-prac" data-d="${s}" data-f="${f}" aria-label="Add a practice page to ${esc(label)}, ${plUS(s)}">+ Practice page</button><button class="btn sm pl-mini" data-act="pl-prac-make" data-d="${s}" data-f="${f}" title="Make a practice page from this day’s unit and topic" aria-label="Make practice from the unit and topic, ${plUS(s)}">Make practice</button><button class="btn sm pl-mini" data-act="pl-file-add" data-d="${s}" data-f="${f}" aria-label="Add a Google Drive file or link to ${esc(label)}, ${plUS(s)}" title="Add a Google Drive file or other link as a chip">+ File</button></div>`;
}
// the practice page dialog starts on the day's unit when it is one of the bank's units
// typed units match loosely ("Work and Energy" or "Energy" is Work & Energy), the same way Home reads them
function plBankUnit(u){ const hit = typeof homeBankUnit === 'function' ? homeBankUnit(u) : ''; return hit ? [hit] : null; }
function plPracSet(b, s, f, list){ const d = b.days[s] || (b.days[s] = {}); if (list.length) d[f + 'Prac'] = list; else Reflect.deleteProperty(d, f + 'Prac'); plDayDrop(b, s); saveSoon(); renderPlan(); }
async function plPracAdd(s, f){
  const b = plBook(), label = plRowName(f), have = plPracOf(b.days[s], f).map(p => p.sid), sets = S.meta.practiceSets || [];
  const day = iso => { const x = new Date(iso); return isNaN(x) ? '' : x.toLocaleDateString(undefined, {month:'short', day:'numeric'}); };
  const r = await modal({title:`Practice pages for ${label.toLowerCase()}, ${PL_DOW[(plDate(s).getDay() + 6) % 7]} ${plUS(s)}`, wide:true,
    body:`<p class="help mt-0">Pick practice pages you already made, or make a new one. They show on this day and print by name. <b>Copy week for Google Sheets</b> also copies their links.</p>
      ${sets.length ? `<input class="inp mb-2" id="pl-pp-q" placeholder="Search your practice pages" aria-label="Search your practice pages"><div class="pl-pick" id="pl-pp-list">${sets.map(x => `<label class="tog items-start" data-t="${esc(String(x.title || '').toLowerCase())}"><input type="checkbox" class="pl-pp-c" value="${esc(x.sid)}"${have.includes(x.sid) ? ' checked' : ''}><span><b>${esc(x.title || 'Practice page')}</b><div class="help">${(x.ids || []).length} problem${(x.ids || []).length === 1 ? '' : 's'}${x.assign ? ', assignment with a work report' : x.mode === 'set' ? ', practice set' : ''}${x.made ? `, made ${day(x.updated || x.made)}` : ''}</div></span></label>`).join('')}</div>` : '<p>You have no practice pages yet.</p>'}`,
    actions:[{label:'Make a new practice page…', value:'__new', kind:sets.length ? '' : 'primary'}, {label:'Cancel', value:null}].concat(sets.length ? [{label:'Use these', kind:'primary', run:root => $$('.pl-pp-c', root).filter(x => x.checked).map(x => x.value)}] : []),
    onOpen:root => { const q = $('#pl-pp-q', root); if (q) q.addEventListener('input', () => { const v = q.value.trim().toLowerCase(); $$('#pl-pp-list > label', root).forEach(l => { l.hidden = !!v && !l.dataset.t.includes(v); }); }); }});
  if (!r) return;
  let sel = r;
  if (r === '__new'){
    const before = new Set(sets.map(x => x.sid));
    await practiceDialog(plBankUnit(plUnitOf(b, s).u));
    const made = (S.meta.practiceSets || []).find(x => !before.has(x.sid));
    if (!made){ renderPlan(); return; }
    sel = have.concat(made.sid);
  }
  const old = plPracOf(b.days[s], f);
  // pages already on the day keep their place; a deleted page stays until it is taken off
  plPracSet(b, s, f, old.filter(p => sel.includes(p.sid) || !plPracRec(p.sid)).concat(sel.filter(id => !old.some(p => p.sid === id)).map(id => ({sid:id, t:(plPracRec(id) || {}).title || ''}))));
}
async function plPracOpen(s, f, i){
  const b = plBook(), p = plPracOf(b.days[s], f)[i]; if (!p) return;
  const rec = plPracRec(p.sid), t = (rec && rec.title) || p.t || 'Practice page';
  const drop = () => plPracSet(b, s, f, plPracOf(b.days[s], f).filter((_, j) => j !== i));
  if (!rec){ if (await confirmBox(`“${t}” was deleted`, 'This practice page is no longer in your practice pages. Take it off this day?', 'Take it off')) drop(); return; }
  const link = rec.link || '';
  const r = await modal({title:t, body:`<p class="help mt-0">${(rec.ids || []).length} problem${(rec.ids || []).length === 1 ? '' : 's'}${rec.assign ? ', an assignment with a work report' : rec.mode === 'set' ? ', a practice set' : ''}.</p>
      ${link ? `<textarea class="inp mono" readonly rows="3" style="font-size:12px" aria-label="Link">${esc(link)}</textarea>` : '<p class="m-0">EZA Physics doesn’t have this page’s link yet. Choose <b>Edit the practice page</b> and make it again. The link stays here after that.</p>'}`,
    actions:[{label:'Take it off this day', value:'drop'}, {label:'Edit the practice page', value:'edit'}].concat(link ? [{label:'Try it', value:'try'}, {label:'Copy link', kind:'primary', value:'copy'}] : [{label:'Close', kind:'primary', value:null}])});
  if (r === 'copy') toast(await copyText(link) ? 'Link copied' : 'Copy failed. Select the link and copy it.', 'success');
  if (r === 'try') window.open(link, '_blank');
  if (r === 'edit'){ await practiceDialog(null, rec); renderPlan(); }
  if (r === 'drop') drop();
}

Object.assign(ACT, {
  'pl-course':b => { S.ui.planCourse = b.dataset.k; saveSoon(); renderPlan(); },
  'pl-week':b => { const n = +b.dataset.n; S.ui.planWeek = n ? plAdd(plWeek(), 7 * n) : plThisWeek(); saveSoon(); renderPlan(); },
  'pl-print':() => plPrint([plWeek()]),
  'pl-tips':() => plTips(),
  'pl-pick':() => { const i = $('#pl-goto'); if (!i) return; try { i.showPicker(); } catch { i.style.pointerEvents = 'auto'; i.focus(); i.click(); i.style.pointerEvents = ''; } },
  'pl-print-range':() => plPrintRange(),
  'pl-chk':() => plChkDialog(),
  'pl-rows':b => plRowsDialog({k:b.dataset.k || '', add:!!b.dataset.new}),
  'pl-copyweek':() => plCopyWeek(),
  'pl-meet':() => plMeetDialog(),
  'pl-copy':() => plCopyDialog(),
  'pl-cal':() => plCalDialog(),
  'pl-types':() => plTypesDialog(),
  'pl-units':() => plUnitsDialog(),
  'pl-import':() => plImportDialog(),
  'pl-std':b => plStdPick(b.dataset.d),
  'pl-prac':b => plPracAdd(b.dataset.d, b.dataset.f),
  'pl-prac-open':b => plPracOpen(b.dataset.d, b.dataset.f, +b.dataset.i),
  'pl-bump':b => { plShift(b.dataset.d, 1, [plCourse()]); saveSoon(); renderPlan(); toast('Plans moved forward a school day', 'success'); },
  'pl-pull':async b => { const s = b.dataset.d, d = plBook().days[s];
    if (!plEmpty(d) && !await confirmBox('Pull plans back a day?', `The plan on ${plUS(s)} will be removed, and every later plan in ${plCourseName(plCourse())} moves one school day earlier.`, 'Pull back', true)) return;
    plShift(s, -1, [plCourse()]); saveSoon(); renderPlan(); },
  'pl-offday':b => plOffDialog(b.dataset.d),
  'pl-onday':b => { delete plData().cal.off[b.dataset.d]; saveSoon(); renderPlan(); },
  'pl-copyday':b => plCopyDayDialog(b.dataset.d),
  'pl-clearday':async b => { const s = b.dataset.d; if (plEmpty(plBook().days[s])) return; if (!await confirmBox('Clear this day?', `Everything planned on ${plUS(s)} in ${plCourseName(plCourse())} will be removed.`, 'Clear', true)) return; delete plBook().days[s]; saveSoon(); renderPlan(); }
});
