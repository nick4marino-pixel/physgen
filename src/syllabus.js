/* ---------- Syllabus: a printed course syllabus built from the teacher's own data ----------
   One letter page (or more) per course, in black and white: the course name, school year, periods and the teacher's contact
   details at the top, then sections the teacher turns on, renames and puts in order. Some sections fill themselves from what
   the teacher already set up: Units and pacing (the units in the course's lesson plans, with their dates), Important dates
   (the school calendar's first and last day and days off, and test days in the plans), Standards by unit (from Unit standards)
   and Signatures (lines to sign). The rest are the teacher's own writing; every box starts empty and an empty section does not
   print. EZA Physics writes no syllabus text (no AI, no built-in content).
   Data, saved with the lesson plans (so it syncs and goes in backups): S.meta.planner.syllabus =
     {who:{name, room, email, phone, hours, web}, c:{<course>:{title, year, pers, logo, qr, dates, extra, secs:[{k, t, on, body, rows}]}}}
     k: a kind from SY_KINDS, or 'x…' for a section of the teacher's own. t: a title the teacher typed ('' = the usual one).
     rows: Grading's categories [{n, p}] (name and percent). dates: how Units and pacing shows dates ('days' | 'months' | 'none').
     extra: Units and pacing also lists the course's units that have no plans yet. */
const SY_KINDS = [
  ['about', 'Course description', 'text', 'What this course is about and what students will be able to do, in your words.'],
  ['units', 'Units and pacing', 'units', 'A note under the units, if you want one.'],
  ['dates', 'Important dates', 'dates', 'A note under the dates, if you want one.'],
  ['grade', 'Grading', 'grade', 'How grades work in your class: grading scale, rounding, retakes.'],
  ['mat', 'Materials', 'text', 'What students bring each day. Start a line with a dash (-) for a bulleted list.'],
  ['book', 'Textbook and resources', 'text', 'Your textbook, online resources and where students find class files.'],
  ['rules', 'Class expectations', 'text', 'Your expectations and lab safety rules. Start lines with a dash (-) or 1. for a list.'],
  ['late', 'Late work, makeup work and retakes', 'text', 'Your policies for late work, absences and retakes.'],
  ['help', 'Getting help', 'text', 'When and where students can get extra help.'],
  ['std', 'Standards by unit', 'std', 'A note under the standards, if you want one.'],
  ['sign', 'Signatures', 'sign', 'What students and families sign for, in your words.']];
const SY_KIND = Object.fromEntries(SY_KINDS.map(x => [x[0], x]));
const SY_WHO = [['name', 'Your name', 'name'], ['room', 'Room', 'off'], ['email', 'Email', 'email'], ['phone', 'Phone', 'tel'], ['hours', 'Help hours', 'off'], ['web', 'Class website or code', 'url']];
function syData(){ const P = plData(); if (!isObj(P.syllabus)) P.syllabus = {}; const Y = P.syllabus; if (!isObj(Y.who)) Y.who = {}; if (!isObj(Y.c)) Y.c = {}; return Y; }
function syOf(k){
  const Y = syData(); if (!isObj(Y.c[k])) Y.c[k] = {};
  const C = Y.c[k];
  if (!Array.isArray(C.secs) || !C.secs.length) C.secs = SY_KINDS.map(([x]) => ({k:x, t:'', on:x !== 'std', body:''}));
  C.secs = C.secs.filter(s => isObj(s) && (SY_KIND[s.k] || /^x[a-z0-9]+$/.test(s.k || '')));
  // a kind added to EZA Physics later goes at the end, turned off
  SY_KINDS.forEach(([x]) => { if (!C.secs.some(s => s.k === x)) C.secs.push({k:x, t:'', on:false, body:''}); });
  if (!['days', 'months', 'none'].includes(C.dates)) C.dates = 'days';
  ['pers', 'logo', 'qr'].forEach(f => { if (typeof C[f] !== 'boolean') C[f] = true; });
  return C;
}
const syTitle = s => String(s.t || '').trim() || (SY_KIND[s.k] ? SY_KIND[s.k][1] : 'My section');
const syMon = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// The school year the syllabus is for: the school calendar's first and last day, else the year we're in (school years start in July)
function syWindow(){
  const c = plData().cal || {};
  if (plDate(c.first) && plDate(c.last) && c.last >= c.first) return [c.first, c.last];
  const d = new Date(), y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return [`${y}-07-01`, `${y + 1}-06-30`];
}
function syYearOf(C){ if (String(C.year || '').trim()) return String(C.year).trim(); const [a, z] = syWindow(); return `${a.slice(0, 4)}–${z.slice(2, 4)}`; }
// "Aug 24", "Aug 24 – 28", "Aug 31 – Sep 24"
function syRange(a, z){
  if (!z || a === z) return plMDy(a);
  const A = plDate(a), Z = plDate(z);
  return A.getMonth() === Z.getMonth() && A.getFullYear() === Z.getFullYear() ? `${plMDy(a)} – ${Z.getDate()}` : `${plMDy(a)} – ${plMDy(z)}`;
}
function syMonths(a, z){ const A = plDate(a), Z = plDate(z || a); return A.getMonth() === Z.getMonth() ? syMon[A.getMonth()] : `${syMon[A.getMonth()]} – ${syMon[Z.getMonth()]}`; }
/* The units in a course's lesson plans this school year, in the order they're taught: [{u, a, z, n}] (first and last class day,
   number of class days). A unit taught twice (a review unit, say) shows once, from its first day to its last. */
function syUnits(k){
  const b = plBook(k), [w0, w1] = syWindow(), ds = Object.keys(b.days).filter(s => s >= w0 && s <= w1 && !plEmpty(b.days[s])).sort();
  if (!ds.length) return [];
  const last = ds[ds.length - 1], out = [], by = new Map();
  for (let s = ds[0]; s <= last; s = plAdd(s, 1)){
    if (!plClassDay(s, k)) continue;
    const u = plUnitOf(b, s).u; if (!u) continue;
    const key = plUnitNorm(u); let r = by.get(key);
    if (!r){ r = {u, a:s, z:s, n:0}; by.set(key, r); out.push(r); }
    r.z = s; r.n++;
  }
  return out;
}
// The course's units from Courses I teach that no plan names yet (a plan's "1D Kinematics" counts as the bank's unit it matches)
function syMoreUnits(k, have){
  if (k === 'mine' || typeof courseUnits !== 'function') return [];
  const got = new Set(have.flatMap(r => [plUnitNorm(r.u), plUnitNorm(plTopicUnit(r.u))]));
  return courseUnits(k, S.meta).filter(u => !got.has(plUnitNorm(u)));
}
const syIsTest = (t, types) => { const ty = (types || []).find(x => x.k === t); return t === 'test' || !!(ty && /\b(test|exam|midterm|final)\b/i.test(ty.n)); };
// Important dates: first and last day, days off (a run of days with the same label is one line) and test days in the plans
function syDates(k){
  const P = plData(), c = P.cal || {}, [w0, w1] = syWindow(), out = [];
  if (plDate(c.first)) out.push({a:c.first, t:'First day of school'});
  const offs = Object.keys(c.off || {}).filter(s => s >= w0 && s <= w1).sort();
  offs.forEach(s => { const prev = out[out.length - 1], l = c.off[s];
    // Friday to the next Monday is still one break
    if (prev && prev.off && prev.t === l && syGap(prev.z || prev.a, s)) prev.z = s; else out.push({a:s, t:l, off:true}); });
  const b = plBook(k);
  Object.keys(b.days).filter(s => s >= w0 && s <= w1 && syIsTest((b.days[s] || {}).type, P.types)).sort().forEach(s => {
    const u = plUnitOf(b, s).u, ty = P.types.find(x => x.k === b.days[s].type);
    out.push({a:s, t:`${ty ? ty.n : 'Test'}${u ? ': ' + u : ''}`}); });
  if (plDate(c.last)) out.push({a:c.last, t:'Last day of school'});
  return out.sort((x, y) => x.a < y.a ? -1 : x.a > y.a ? 1 : 0);
}
// no school day between two dates (weekends between them are fine)
function syGap(a, b){ for (let s = plAdd(a, 1); s < b; s = plAdd(s, 1)) if (!plWeekend(s) && !plOff(s)) return false; return true; }
const SY_NGSS = /\bHS-(?:PS|ESS|ETS|LS)\d-\d+\b/g;
function syStd(k, units){
  const b = plBook(k);
  return units.map(r => { const t = plUnitStd(b, r.u), codes = [...new Set(plStdCodes(t).concat(String(t).match(SY_NGSS) || []))];
    return {u:r.u, s:codes.length ? codes.join(', ') : spLines(t).join('; ')}; }).filter(x => x.s);
}
// The teacher's text: a blank line starts a new paragraph; lines starting with -, • or * are a bulleted list, 1. or 1) a numbered one
function syText(t){
  const out = []; let list = null;
  const end = () => { if (list){ out.push(`<${list.tag}>${list.items.map(x => `<li>${esc(x)}</li>`).join('')}</${list.tag}>`); list = null; } };
  let para = [];
  const flush = () => { if (para.length){ out.push(`<p>${para.map(esc).join('<br>')}</p>`); para = []; } };
  String(t || '').replace(/\r/g, '').split('\n').forEach(raw => {
    const l = raw.trim(), bul = /^[-•*]\s+(.*)$/.exec(l), num = /^\d+[.)]\s+(.*)$/.exec(l);
    if (!l){ flush(); end(); return; }
    if (bul || num){ flush(); const tag = bul ? 'ul' : 'ol'; if (!list || list.tag !== tag){ end(); list = {tag, items:[]}; } list.items.push((bul || num)[1]); return; }
    end(); para.push(l);
  });
  flush(); end();
  return out.join('');
}
const syHas = t => !!String(t || '').trim();
// What one section prints ('' when it has nothing, so it's left out)
function sySecHTML(k, C, s){
  const kind = (SY_KIND[s.k] || [])[2] || 'text', note = syHas(s.body) ? syText(s.body) : '';
  const box = inner => inner ? `<section class="sy-s sy-${esc(kind)}"><h2>${esc(syTitle(s))}</h2>${inner}</section>` : '';
  if (kind === 'text') return box(note);
  if (kind === 'units'){
    const us = syUnits(k), more = C.extra || !us.length ? syMoreUnits(k, us) : [];
    if (!us.length && !more.length) return box(note);
    const when = r => C.dates === 'months' ? syMonths(r.a, r.z) : syRange(r.a, r.z);
    const rows = us.map((r, i) => `<tr><td class="sy-n">${i + 1}</td><td>${esc(r.u)}</td>${C.dates === 'none' ? '' : `<td>${esc(when(r))}</td>`}</tr>`).join('')
      + more.map((u, i) => `<tr><td class="sy-n">${us.length + i + 1}</td><td>${esc(u)}</td>${C.dates === 'none' ? '' : '<td></td>'}</tr>`).join('');
    return box(`<table class="sy-t"><thead><tr><th class="sy-n">#</th><th>Unit</th>${C.dates === 'none' ? '' : '<th class="sy-w">When</th>'}</tr></thead><tbody>${rows}</tbody></table>${note}`);
  }
  if (kind === 'dates'){
    const ds = syDates(k); if (!ds.length) return box(note);
    return box(`<div class="sy-dl">${ds.map(d => `<div><b>${esc(syRange(d.a, d.z))}</b><span>${esc(d.t)}</span></div>`).join('')}</div>${note}`);
  }
  if (kind === 'grade'){
    const rows = (Array.isArray(s.rows) ? s.rows : []).filter(r => r && (syHas(r.n) || syHas(r.p)));
    const tbl = rows.length ? `<table class="sy-t sy-gt"><thead><tr><th>Category</th><th class="sy-p">Share of grade</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.n || '')}</td><td class="sy-p">${esc(syPct(r.p))}</td></tr>`).join('')}</tbody></table>` : '';
    return box(tbl + note);
  }
  if (kind === 'std'){
    const st = syStd(k, syUnits(k)); if (!st.length) return box(note);
    return box(`<div class="sy-std">${st.map(x => `<p><b>${esc(x.u)}:</b> ${esc(x.s)}</p>`).join('')}</div>${note}`);
  }
  if (kind === 'sign'){
    const line = who => `<div class="sy-sig"><span>${who} name</span><i></i><span>Signature</span><i></i><span>Date</span><i class="sy-dt"></i></div>`;
    return box(`${note}${line('Student')}${line('Parent or guardian')}`);
  }
  return '';
}
const syPct = p => { const v = String(p == null ? '' : p).trim(); return /^\d+(\.\d+)?$/.test(v) ? v + '%' : v; };
function syPageHTML(k){
  const C = syOf(k), W = syData().who, me = String(W.name || S.meta.me || '').trim();
  const pers = C.pers && typeof coursePeriods === 'function' && k !== 'mine' ? coursePeriods(k).filter(p => /^Period\s/i.test(p)).map(p => p.replace(/^Period\s+/i, '')).sort(perNumCmp) : [];
  const logo = C.logo && typeof hsGet === 'function' ? (hsGet().header || {}).logo || '' : '';
  const web = String(W.web || '').trim(), qr = C.qr && /^https?:\/\/\S+$/.test(web) && typeof qrSVG === 'function' ? qrSVG(web, 110) : '';
  const contact = [['Room', W.room], ['Email', W.email], ['Phone', W.phone], ['Help hours', W.hours], ['Class site', web]].filter(x => syHas(x[1]))
    .map(([l, v]) => `<div><span>${l}</span> ${esc(String(v).trim())}</div>`).join('');
  const secs = C.secs.filter(s => s.on).map(s => sySecHTML(k, C, s)).join('');
  return `<article class="sy-page">
    <header class="sy-h">${logo ? `<img class="sy-logo" src="${esc(logo)}" alt="">` : ''}
      <div class="sy-ht"><div class="sy-k">Course syllabus · ${esc(syYearOf(C))}</div><h1>${esc(String(C.title || '').trim() || plCourseName(k))}</h1>
        ${me || pers.length ? `<div class="sy-who">${esc(me)}${me && pers.length ? ' · ' : ''}${pers.length ? `Period${pers.length === 1 ? '' : 's'} ${esc(pers.join(', '))}` : ''}</div>` : ''}</div>
      ${qr ? `<div class="sy-qr">${qr}</div>` : ''}</header>
    ${contact ? `<div class="sy-c">${contact}</div>` : ''}
    ${secs || '<p class="sy-empty">Turn on a section and write in it, and it shows here.</p>'}</article>`;
}
const SY_CSS = `.sy-page{font:10.5pt/1.42 Inter,system-ui,sans-serif;color:#000;background:#fff}
.sy-h{display:flex;align-items:flex-end;gap:14px;border-bottom:2px solid #000;padding-bottom:7px}
.sy-ht{flex:1;min-width:0}.sy-h h1{font-size:20pt;line-height:1.15;margin:2px 0 2px;font-weight:700}
.sy-k{font-size:9pt;text-transform:uppercase;letter-spacing:.08em;font-weight:700}.sy-who{font-size:11pt;font-weight:600}
.sy-logo{height:.75in;max-width:1.6in;object-fit:contain;filter:grayscale(1)}
.sy-qr{width:.95in;height:.95in;flex:none}.sy-qr svg{width:100%;height:100%;display:block}
.sy-c{display:flex;flex-wrap:wrap;gap:2px 22px;padding:6px 0 4px;border-bottom:1px solid #999;margin-bottom:10px;font-size:10pt}
.sy-c span{font-weight:700}
.sy-s{margin:0 0 11px}.sy-s h2{font-size:12pt;margin:0 0 4px;padding-bottom:2px;border-bottom:1px solid #999;break-after:avoid;page-break-after:avoid}
.sy-page h1,.sy-page h2{font-family:inherit;color:#000;letter-spacing:0}.sy-s h2{font-weight:700}.sy-s p{margin:3px 0}.sy-s ul,.sy-s ol{margin:3px 0 3px 20px;padding:0}.sy-s ul{list-style:disc}.sy-s ol{list-style:decimal}.sy-s li{margin:1px 0}
.sy-t{border-collapse:collapse;width:100%;font-size:10pt;margin:2px 0 4px}.sy-t th{text-align:left;font-size:9pt;text-transform:uppercase;letter-spacing:.04em;border-bottom:1.3px solid #000;padding:2px 6px}
.sy-t td{border-bottom:1px solid #bbb;padding:3px 6px;vertical-align:top}.sy-t tr{break-inside:avoid}.sy-n{width:2.2em;text-align:right}.sy-t th.sy-n{text-align:right}
.sy-w{width:32%}.sy-gt{width:auto;min-width:55%}.sy-p{text-align:right;white-space:nowrap}
.sy-dl{columns:2;column-gap:26px;font-size:10pt}.sy-dl div{break-inside:avoid;display:flex;gap:10px;padding:1px 0}.sy-dl b{flex:none;min-width:7.4em;font-weight:600}
.sy-std p{font-size:9.5pt}
.sy-sig{display:flex;align-items:flex-end;gap:6px;margin:16px 0 4px;font-size:9.5pt;break-inside:avoid}.sy-sig span{white-space:nowrap}.sy-sig i{flex:1;border-bottom:1px solid #000;height:1em}.sy-sig i.sy-dt{flex:.45}
.sy-sign{break-inside:avoid}
.sy-empty{color:#555;font-style:italic}`;

/* ---------- The editor: settings on the left, the page as it will print on the right ---------- */
const SY = {k:'', open:'about'};
function syEdSecHTML(k, C, s, i){
  const kind = (SY_KIND[s.k] || [])[2] || 'text', n = C.secs.length, own = !SY_KIND[s.k];
  const auto = kind === 'units' ? (() => { const us = syUnits(k); return us.length ? `${us.length} unit${us.length === 1 ? '' : 's'} from your lesson plans` : syMoreUnits(k, []).length ? 'The units from Courses I teach (no plans yet)' : 'No units yet'; })()
    : kind === 'dates' ? (() => { const n2 = syDates(k).length; return n2 ? `${n2} date${n2 === 1 ? '' : 's'} from your calendar and plans` : 'No dates yet'; })()
    : kind === 'std' ? (() => { const n2 = syStd(k, syUnits(k)).length; return n2 ? `Standards for ${n2} unit${n2 === 1 ? '' : 's'}` : 'No unit standards yet'; })()
    : kind === 'sign' ? 'Lines for the student and a parent or guardian' : '';
  const empty = !sySecHTML(k, C, s);
  const state = !s.on ? 'Off' : empty ? 'Empty, so it won’t print' : auto || 'Prints';
  const rows = Array.isArray(s.rows) ? s.rows : [], tot = rows.reduce((t, r) => t + (parseFloat(r.p) || 0), 0);
  let inner = '';
  if (kind === 'units') inner = `<div class="sy-opt"><span>Dates</span><div class="seg seg-xs" role="group" aria-label="Dates for each unit">${[['days', 'Aug 31 – Sep 24'], ['months', 'Months'], ['none', 'No dates']].map(([v, l]) => `<button type="button" data-sy-dates="${v}" aria-pressed="${C.dates === v}">${l}</button>`).join('')}</div></div>
    ${k === 'mine' ? '' : `<label class="tog"><input type="checkbox" data-sy-extra${C.extra ? ' checked' : ''}><span>Also list the course’s units that have no plans yet</span></label>`}
    <p class="help m-0">Units come from the Unit row of your lesson plans this school year. Change a unit’s name or dates in Lesson plans.</p>`;
  if (kind === 'dates') inner = '<p class="help m-0">From Lesson plans → Set up → School calendar (first and last day, days off) and the days you marked as a test.</p>';
  if (kind === 'std') inner = '<p class="help m-0">From Lesson plans → Set up → Unit standards.</p>';
  if (kind === 'grade') inner = `<div class="sy-rows">${rows.map((r, j) => `<div class="sy-row"><input class="inp" data-sy-rn="${j}" value="${esc(r.n || '')}" placeholder="Category" aria-label="Category ${j + 1}"><input class="inp sy-pc" data-sy-rp="${j}" value="${esc(r.p == null ? '' : r.p)}" placeholder="%" inputmode="decimal" aria-label="Percent for category ${j + 1}"><button type="button" class="btn sm" data-sy-rx="${j}" aria-label="Remove category ${j + 1}">×</button></div>`).join('')}</div>
    <div class="flex gap-2 items-center"><button type="button" class="btn sm" data-sy-radd>+ Category</button>${rows.length ? `<span class="help sy-tot${Math.abs(tot - 100) > 0.01 && tot ? ' bad' : ''}">${tot ? `Adds up to ${Math.round(tot * 100) / 100}%` : ''}</span>` : ''}</div>`;
  const ph = own ? 'Your text. Start a line with a dash (-) for a bulleted list.' : SY_KIND[s.k][3];
  return `<details class="sy-sec${s.on ? '' : ' off'}" data-sy-i="${i}"${SY.open === s.k ? ' open' : ''}>
    <summary><input type="checkbox" data-sy-on${s.on ? ' checked' : ''} aria-label="Print ${esc(syTitle(s))}" title="Print this section"><b>${esc(syTitle(s))}</b><small>${esc(state)}</small>
      <span class="sy-mv"><button type="button" class="btn sm" data-sy-mv="-1"${i ? '' : ' disabled'} aria-label="Move ${esc(syTitle(s))} up" title="Move up">↑</button><button type="button" class="btn sm" data-sy-mv="1"${i < n - 1 ? '' : ' disabled'} aria-label="Move ${esc(syTitle(s))} down" title="Move down">↓</button></span></summary>
    <div class="sy-sb">
      <div class="flex gap-2 items-end">${F('Heading', `<input class="inp" data-sy-t value="${esc(s.t || '')}" placeholder="${esc(own ? 'My section' : SY_KIND[s.k][1])}" maxlength="80">`, 'grow m-0')}${own ? `<button type="button" class="btn sm danger" data-sy-del title="Delete this section">Delete</button>` : ''}</div>
      ${inner}
      ${F(kind === 'text' ? 'Text' : kind === 'grade' ? 'Notes under the table' : kind === 'sign' ? 'Text above the lines' : 'Note', `<textarea class="inp" data-sy-body rows="${kind === 'text' ? 5 : 2}" placeholder="${esc(ph)}">${esc(s.body || '')}</textarea>`, 'm-0')}
    </div></details>`;
}
function syEdHTML(){
  const cs = plCourses(), k = SY.k, C = syOf(k), W = syData().who;
  const hasLogo = typeof hsGet === 'function' && !!(hsGet().header || {}).logo, others = cs.filter(x => x !== k && isObj(syData().c[x]));
  return `${cs.length > 1 ? `<div class="seg" role="group" aria-label="Course">${cs.map(c => `<button type="button" data-sy-k="${c}" aria-pressed="${c === k}">${esc(plCourseName(c))}</button>`).join('')}</div>` : ''}
    <details class="sy-sec sy-top"${SY.open === '_who' ? ' open' : ''} data-sy-top="_who"><summary><b>You and your contact details</b><small>The same on every course’s syllabus</small></summary>
      <div class="sy-sb sy-who-g">${SY_WHO.map(([f, l, ac]) => F(l, `<input class="inp" data-sy-who="${f}" value="${esc(W[f] != null ? W[f] : f === 'name' ? S.meta.me || '' : '')}" autocomplete="${ac}" maxlength="${f === 'web' ? 300 : 120}"${f === 'web' ? ' placeholder="A link or a Google Classroom code"' : ''}>`, 'm-0')).join('')}</div></details>
    <details class="sy-sec sy-top"${SY.open === '_head' ? ' open' : ''} data-sy-top="_head"><summary><b>Top of the page</b><small>${esc(String(C.title || '').trim() || plCourseName(k))} · ${esc(syYearOf(C))}</small></summary>
      <div class="sy-sb"><div class="flex gap-2 flex-wrap">${F('Course title', `<input class="inp" data-sy-c="title" value="${esc(C.title || '')}" placeholder="${esc(plCourseName(k))}" maxlength="80">`, 'grow m-0')}${F('School year', `<input class="inp" data-sy-c="year" value="${esc(C.year || '')}" placeholder="${esc(syYearOf({}))}" maxlength="20" style="width:120px">`, 'm-0')}</div>
        <div class="flex gap-4 flex-wrap">${k === 'mine' ? '' : `<label class="tog"><input type="checkbox" data-sy-b="pers"${C.pers ? ' checked' : ''}><span>Periods</span></label>`}
          <label class="tog" title="${hasLogo ? '' : 'Add a logo in Settings → House style'}"><input type="checkbox" data-sy-b="logo"${C.logo ? ' checked' : ''}${hasLogo ? '' : ' disabled'}><span>School logo${hasLogo ? '' : ' (none in House style)'}</span></label>
          <label class="tog"><input type="checkbox" data-sy-b="qr"${C.qr ? ' checked' : ''}><span>QR code for the class website</span></label></div></div></details>
    <h4 class="sy-h4">Sections <span class="help">Tick to print, open to write, arrows to reorder</span></h4>
    <div class="sy-secs">${C.secs.map((s, i) => syEdSecHTML(k, C, s, i)).join('')}</div>
    <div class="flex gap-2 flex-wrap"><button type="button" class="btn sm" data-sy-add>+ Add a section</button>${others.length ? `<span class="menu-anchor"><button type="button" class="btn sm" data-sy-from="${others[0]}" title="Copy every section’s text and settings from another course’s syllabus">Copy sections from ${esc(plCourseName(others[0]))}</button></span>` : ''}</div>`;
}
const SY_ED_CSS = `.sy-wrap{display:grid;grid-template-columns:minmax(0,1fr);gap:18px}
@media (min-width:1080px){.sy-wrap{grid-template-columns:minmax(380px,460px) minmax(0,1fr)}}
.sy-ed{display:grid;gap:10px;align-content:start}
.sy-sec{border:1px solid var(--line);border-radius:10px;background:var(--card,#fff)}.sy-sec.off>summary b{opacity:.6}
.sy-sec>summary{display:flex;align-items:center;gap:8px;padding:7px 10px;cursor:pointer;list-style:none}.sy-sec>summary::-webkit-details-marker{display:none}
.sy-sec>summary b{flex:none;max-width:52%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sy-sec>summary small{flex:1;min-width:0;color:var(--muted,#64748b);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sy-mv{display:inline-flex;gap:2px}.sy-mv .btn{min-width:26px;padding:0 6px}
.sy-sb{display:grid;gap:8px;padding:2px 12px 12px}.sy-who-g{grid-template-columns:1fr 1fr}
.sy-secs{display:grid;gap:6px}.sy-h4{margin:6px 0 0}
.sy-row{display:flex;gap:6px;margin-bottom:4px}.sy-row .inp{flex:1}.sy-row .sy-pc{flex:none;width:70px}.sy-tot.bad{color:#b45309;font-weight:600}
.sy-opt{display:flex;align-items:center;gap:10px}
.sy-pv{position:relative;background:#e9ebef;border-radius:12px;padding:16px;overflow:auto;max-height:calc(90vh - 150px)}
@media (min-width:1080px){.sy-pv{position:sticky;top:0}}
.sy-pv .sy-sheet{background:#fff;box-shadow:0 2px 12px rgba(0,0,0,.18);width:8.5in;min-height:11in;padding:.6in;box-sizing:border-box;transform-origin:top left}
.sy-pv-h{font-size:12px;color:#475569;margin:0 0 8px}`;
function syPreview(root){
  const pv = $('.sy-pv', root); if (!pv) return;
  const sh = $('.sy-sheet', pv); sh.innerHTML = syPageHTML(SY.k);
  // scale the letter page to the room there is
  const w = pv.clientWidth - 32, full = 8.5 * 96, s = Math.min(1, w / full);
  sh.style.transform = `scale(${s})`; sh.style.marginBottom = `${-(1 - s) * sh.offsetHeight}px`; sh.style.marginRight = `${-(1 - s) * full}px`;
}
function syRedraw(root, keepScroll){
  const ed = $('.sy-ed', root), y = ed ? ed.scrollTop : 0, mb = $('.mbody', root), my = mb ? mb.scrollTop : 0;
  ed.innerHTML = syEdHTML(); if (keepScroll){ ed.scrollTop = y; if (mb) mb.scrollTop = my; }
  syPreview(root);
}
let syT = 0;
function sySoon(root){ saveSoon(); clearTimeout(syT); syT = setTimeout(() => syPreview(root), 160); }
async function syllabusDialog(k){
  const cs = plCourses(); SY.k = cs.includes(k) ? k : plCourse(); SY.open = 'about'; syOf(SY.k);
  await modal({title:'Syllabus', wide:true,
    body:`<style>${SY_CSS}${SY_ED_CSS}</style><p class="help mt-0">A syllabus for each course, in black and white on letter paper. Units, dates and standards come from your lesson plans and school calendar. Everything else is your own writing, and a section with nothing in it doesn’t print. It saves as you type.</p>
      <div class="sy-wrap"><div class="sy-ed"></div><div class="sy-pv" aria-label="How the syllabus prints"><p class="sy-pv-h">How it prints</p><div class="sy-sheet"></div></div></div>`,
    actions:[{label:'Close', value:null}, {label:'Copy for Google Docs', run:async () => { const ok = await syCopy(SY.k); toast(ok ? 'Copied. Paste it into a Google Doc or Word.' : 'Copy failed', ok ? 'success' : 'error'); return false; }},
      {label:'Print', kind:'primary', run:() => { syPrint(SY.k); return false; }}],
    onOpen:root => {
      const box = $('.mbox', root); if (box) box.style.width = 'min(1240px, 100%)';
      syRedraw(root);
      const rs = () => { if (!root.isConnected) return removeEventListener('resize', rs); syPreview(root); }; addEventListener('resize', rs);
      const secOf = el => { const d = el.closest('[data-sy-i]'); return d ? syOf(SY.k).secs[+d.dataset.syI] : null; };
      root.addEventListener('toggle', e => { const d = e.target; if (!d.matches || !d.matches('details.sy-sec') || !d.open) return; const s = d.dataset.syTop || (secOf(d) || {}).k; if (s) SY.open = s; }, true);
      root.addEventListener('input', e => {
        const t = e.target, C = syOf(SY.k), s = secOf(t);
        if (t.dataset.syWho !== undefined){ syData().who[t.dataset.syWho] = t.value; return sySoon(root); }
        if (t.dataset.syC !== undefined){ C[t.dataset.syC] = t.value; return sySoon(root); }
        if (!s) return;
        if ('syT' in t.dataset){ s.t = t.value; const b = t.closest('details').querySelector('summary b'); if (b) b.textContent = syTitle(s); }
        else if ('syBody' in t.dataset) s.body = t.value;
        else if (t.dataset.syRn !== undefined || t.dataset.syRp !== undefined){ const j = +(t.dataset.syRn ?? t.dataset.syRp); s.rows[j][t.dataset.syRn !== undefined ? 'n' : 'p'] = t.value;
          const tot = s.rows.reduce((a, r) => a + (parseFloat(r.p) || 0), 0), el = t.closest('.sy-sb').querySelector('.sy-tot'); if (el){ el.textContent = tot ? `Adds up to ${Math.round(tot * 100) / 100}%` : ''; el.classList.toggle('bad', !!tot && Math.abs(tot - 100) > 0.01); } }
        sySoon(root);
      });
      root.addEventListener('change', e => {
        const t = e.target, C = syOf(SY.k), s = secOf(t);
        if (t.dataset.syB){ C[t.dataset.syB] = t.checked; return sySoon(root); }
        if ('syExtra' in t.dataset){ C.extra = t.checked; saveSoon(); return syRedraw(root, true); }
        if ('syOn' in t.dataset && s){ s.on = t.checked; saveSoon(); return syRedraw(root, true); }
        if ('syT' in t.dataset || 'syBody' in t.dataset || t.dataset.syRn !== undefined || t.dataset.syRp !== undefined){ // the state beside the heading
          const d = t.closest('details'), i = +d.dataset.syI, tmp = document.createElement('div'); tmp.innerHTML = syEdSecHTML(SY.k, C, C.secs[i], i);
          const a = d.querySelector('summary small'), b = tmp.querySelector('summary small'); if (a && b) a.textContent = b.textContent; }
      });
      root.addEventListener('click', async e => {
        const b = e.target.closest('button, input[type=checkbox]'); if (!b || !root.contains(b)) return;
        const C = syOf(SY.k), s = secOf(b), d = b.dataset;
        if (b.matches('input[type=checkbox]')) return; // the change handler takes ticks
        if (d.syK){ SY.k = d.syK; syOf(SY.k); return syRedraw(root); }
        if (d.syMv && s){ e.preventDefault(); const i = C.secs.indexOf(s), j = i + +d.syMv; if (j < 0 || j >= C.secs.length) return; C.secs.splice(i, 1); C.secs.splice(j, 0, s); saveSoon(); syRedraw(root, true);
          const nb = $(`[data-sy-i="${j}"] [data-sy-mv="${d.syMv}"]`, root) || $(`[data-sy-i="${j}"] [data-sy-mv]:not([disabled])`, root); if (nb) nb.focus(); return; }
        if (d.syDates){ C.dates = d.syDates; saveSoon(); return syRedraw(root, true); }
        if ('syRadd' in d && s){ s.rows = (Array.isArray(s.rows) ? s.rows : []).concat({n:'', p:''}); saveSoon(); syRedraw(root, true); const ins = $$(`[data-sy-i="${C.secs.indexOf(s)}"] [data-sy-rn]`, root); if (ins.length) ins[ins.length - 1].focus(); return; }
        if (d.syRx !== undefined && s){ s.rows.splice(+d.syRx, 1); saveSoon(); return syRedraw(root, true); }
        if ('syAdd' in d){ const x = {k:'x' + Math.random().toString(36).slice(2, 8), t:'', on:true, body:''}; C.secs.push(x); SY.open = x.k; saveSoon(); syRedraw(root, true);
          const t = $(`[data-sy-i="${C.secs.length - 1}"] [data-sy-t]`, root); if (t){ t.focus(); t.scrollIntoView({block:'center'}); } return; }
        if ('syDel' in d && s){ if (syHas(s.body) && !await confirmBox(`Delete “${syTitle(s)}”?`, 'Its text goes too.', 'Delete', true)) return; C.secs.splice(C.secs.indexOf(s), 1); saveSoon(); return syRedraw(root, true); }
        if (d.syFrom){ const src = syData().c[d.syFrom]; if (!src) return;
          if (C.secs.some(x => syHas(x.body)) && !await confirmBox(`Copy sections from ${plCourseName(d.syFrom)}?`, `Every section of the ${plCourseName(SY.k)} syllabus is replaced with a copy of the ${plCourseName(d.syFrom)} one. The title, school year and units stay this course’s own.`, 'Copy sections')) return;
          C.secs = clone(syOf(d.syFrom).secs); C.dates = src.dates; C.extra = !!src.extra; ['pers', 'logo', 'qr'].forEach(f => { C[f] = src[f] !== false; }); saveSoon(); syRedraw(root, true); toast('Sections copied', 'success'); }
      });
    }});
}
function syPrint(k){
  $('#page-style').textContent = '@page{size:letter portrait;margin:.6in}' + SY_CSS;
  $('#print-root').innerHTML = syPageHTML(k);
  printAs(`Syllabus - ${String(syOf(k).title || '').trim() || plCourseName(k)} - ${syYearOf(syOf(k))}`);
  if (framed) toast('If no print dialog opens, this preview frame is blocking it. Open EZA Physics in its own tab to print.', '');
  setTimeout(() => { try { window.print(); } catch { toast('Printing is blocked here.', 'error'); } }, 60);
}
// The syllabus as formatted text for Google Docs or Word (inline styles, since pasted text keeps no style sheet)
async function syCopy(k){
  const tmp = document.createElement('div'); tmp.innerHTML = syPageHTML(k);
  $$('.sy-qr, .sy-logo', tmp).forEach(x => x.remove());
  const css = {h1:'font-size:20pt;margin:0', h2:'font-size:13pt;margin:14px 0 4px;border-bottom:1px solid #999', '.sy-k':'font-size:9pt;font-weight:bold;text-transform:uppercase', 'th':'text-align:left;border-bottom:1px solid #000;padding:2px 8px', 'td':'border-bottom:1px solid #bbb;padding:2px 8px', 'table':'border-collapse:collapse'};
  Object.entries(css).forEach(([q, st]) => $$(q, tmp).forEach(el => el.setAttribute('style', st)));
  $$('.sy-dl > div', tmp).forEach(el => { el.outerHTML = `<p style="margin:1px 0"><b>${el.querySelector('b').innerHTML}</b> &nbsp; ${el.querySelector('span').innerHTML}</p>`; });
  $$('.sy-sig', tmp).forEach(el => { el.outerHTML = `<p style="margin:18px 0 4px">${$$('span', el).map(x => x.textContent).join(' ________________________ ')} __________</p>`; });
  const html = tmp.innerHTML, text = tmp.innerText || tmp.textContent;
  try { await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html], {type:'text/html'}), 'text/plain':new Blob([text], {type:'text/plain'})})]); return true; }
  catch { return copyText(text); }
}
Object.assign(ACT, {'sy-open':b => syllabusDialog(b && b.dataset && b.dataset.k)});
