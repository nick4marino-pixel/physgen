/*CORE-START*/
const TYPES = ['numerical','multiple-choice','multi-select','true-false','ranking','matching','fill-blank','short-answer','label-diagram'];
const TYPE_LABEL = {numerical:'Numerical','multiple-choice':'Multiple choice','multi-select':'Multiple select','true-false':'True / false',ranking:'Ranking',matching:'Matching','fill-blank':'Fill in the blank','short-answer':'Short answer','label-diagram':'Label a diagram'};
const LEVELS = ['mild','medium','spicy'];
const LEVEL_LABEL = {mild:'Mild', medium:'Medium', spicy:'Spicy'};
// Student heat ratings. HEAT.counts[id] = [mild, medium, spicy] from the teacher's ratings sheet.
// Once a question has HEAT.min ratings, the students' average sets the heat level tests draw by (unless the teacher locks it).
const HEAT = {counts:{}, use:true, min:5};
function heatInfo(q){
  const c = q && HEAT.counts[q.id], n = c ? (+c[0] || 0) + (+c[1] || 0) + (+c[2] || 0) : 0;
  if (!n) return {n:0, c:[0, 0, 0], avg:0, lvl:''};
  const avg = ((+c[0] || 0) + 2 * (+c[1] || 0) + 3 * (+c[2] || 0)) / n;
  return {n, c:[+c[0] || 0, +c[1] || 0, +c[2] || 0], avg, lvl:avg < 5 / 3 ? 'mild' : avg < 7 / 3 ? 'medium' : 'spicy'};
}
const heatByStudents = q => !!(q && HEAT.use && !q.heatLock && heatInfo(q).n >= HEAT.min);
function heatOf(q){ if (!q) return ''; return heatByStudents(q) ? heatInfo(q).lvl : (q.level || ''); }
const IC = {up:'<path d="M6 15l6-6 6 6"/>', down:'<path d="M6 9l6 6 6-6"/>', 
  dice:'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.5" cy="8.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.3" fill="currentColor" stroke="none"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 015.4.9c0 1.9-2.7 2.4-2.7 4"/><circle cx="12" cy="17.4" r=".9" fill="currentColor" stroke="none"/>',
  sparkle:'<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  bell:'<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
  bulb:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>',
  check:'<circle cx="12" cy="12" r="9.5"/><path d="M7.8 12.3l2.8 2.8 5.6-5.8"/>',
  list:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
  flag:'<path d="M5.5 21V3.8"/><path d="M5.5 4.2h11.8l-2.6 4.3 2.6 4.3H5.5"/>',
  pencil:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  hash:'<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>',
  ruler:'<rect x="2.5" y="8" width="19" height="8" rx="1.5"/><path d="M6.5 8v3M10 8v4M13.5 8v3M17 8v4"/>',
  alert:'<path d="M12 3.5L2.5 20h19z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r=".9" fill="currentColor" stroke="none"/>',
  stop:'<path d="M8.2 3h7.6L21 8.2v7.6L15.8 21H8.2L3 15.8V8.2z"/><path d="M12 7.5v5.5"/><circle cx="12" cy="16.2" r=".9" fill="currentColor" stroke="none"/>',
  info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6"/><circle cx="12" cy="7.8" r=".9" fill="currentColor" stroke="none"/>',
  printer:'<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  expand:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  why:'<path d="M4 5h16v11H9l-5 4z"/><path d="M10 9a2 2 0 013.9.6c0 1.2-1.9 1.5-1.9 2.6"/>',
  image:'<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M21 16l-5-5-8 8.5"/>',
  diagram:'<path d="M4 20L20 4v16z"/><path d="M15 20v-3h3"/>',
  test:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  archive:'<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 002 2h10a2 2 0 002-2V9M10 13h4"/>',
  chart:'<path d="M4 20V4M4 20h16"/><rect x="7" y="12" width="3" height="5" rx=".8"/><rect x="12" y="8" width="3" height="9" rx=".8"/><rect x="17" y="5" width="3" height="12" rx=".8"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.6 3.2-5.5 6.5-5.5s6 1.9 6.5 5.5"/><path d="M16 4.8a3.3 3.3 0 010 6.4M18 14.8c1.9.7 3.2 2.3 3.5 5.2"/>',
  undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>',
  redo:'<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 000 11H13"/>',
  pepper:'<path d="M15.5 6.2c.2-1.7 1-2.7 2.7-3"/><path d="M14 6.5c3.4-.6 5.5 1.8 4.6 5.4C17.4 17 11.6 21 5 20.6c-.8 0-1-.9-.3-1.3 4.2-2.3 5.4-5.8 5.9-9 .4-2.2 1.6-3.4 3.4-3.8z" fill="currentColor" fill-opacity=".9"/>',
};
const ico = (n, s = 16, cls = '') => `<svg class="ic${cls ? ' ' + cls : ''}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${IC[n] || ''}</svg>`;
const emptyState = (icon, title, text, btns = '', tint = ['#3a8dff', '#0062d6']) => `<div class="es"><div class="es-art" aria-hidden="true" style="--c1:${tint[0]};--c2:${tint[1]}"><span class="es-ring"></span><span class="es-tile">${ico(icon, 34)}</span></div><h2 class="es-t">${title}</h2><p class="es-p">${text}</p>${btns ? `<div class="es-b">${btns}</div>` : ''}</div>`;
const LEVEL_ICON = {mild:'<span class="pep">' + ico('pepper', 13) + '</span>', medium:'<span class="pep">' + ico('pepper', 13).repeat(2) + '</span>', spicy:'<span class="pep">' + ico('pepper', 13).repeat(3) + '</span>'};
const MOD_FLAGS = {largePrint:'Large print (125%+)', contrast:'High contrast', reduce:'Fewer choices (answer + 2 distractors)', wordBank:'Word banks on fill-ins and labels', space:'Extra work space', oneCol:'One-column choices'};
const DOC_TYPES = {test:'Test', homework:'Homework', review:'Review'};
const docName = cfg => DOC_TYPES[(cfg && cfg.docType) || 'test'] || 'Test';
// Answers printed at the back of homework and review sheets so students can check themselves
function answersHTML(ver, cfg){
  const mode = cfg.answersAtEnd || 'none'; if (mode === 'none' || (cfg.docType || 'test') === 'test') return '';
  const items = ver.sections.flatMap(s => s.items);
  const row = it => {
    let h = `<li><span class="an-n">${it.num}.</span><span class="an-a">${keyAnswer(it).replace(/ \(±[^)]*\)/g, '')}</span>`;
    if (mode === 'worked'){
      if (it.type === 'numerical') h += it.parts.map((p, i) => { const st = solPartHTML(it, i); return `<div class="an-w">${st ? `<div class="tx-al"><span class="tx-lab">${esc(p.label)})</span><div class="sol-col">${st}</div></div>` : texChain(p, it, {label:esc(p.label) + ')'})}</div>`; }).join('');
      if (it.explanation) h += `<div class="an-w">${texIdea(it.explanation)}</div>`;
      if ((it.type === 'multiple-choice' || it.type === 'multi-select')) { const w = it.options.filter(o => o.correct && o.why).map(o => o.why); if (w.length) h += `<div class="an-w">${esc(w.join(' '))}</div>`; }
    }
    return h + '</li>';
  };
  return `<section class="sec pb ans-sec"><div class="keep"><h2 class="sec-title"><span>${mode === 'worked' ? 'Answers and solutions' : 'Answers'}</span></h2><p class="sec-inst">Check your work after you try each problem.</p></div><ol class="ans-list">${items.map(row).join('')}</ol></section>`;
}
const COURSE_LEVELS = [['regular','Regular'],['honors','Honors'],['ap','AP']]; // the teacher's courses replace these (coursesApply)
/* ---------- The courses a teacher can teach ---------- */
// units: the bank's units the course covers, in teaching order. ap: College Board units, each with the bank units it uses.
const COURSES = {
  regular:{name:'Regular Physics', short:'Regular', units:['Measurement & Units', 'Kinematics', 'Vectors & Projectiles', 'Forces & Dynamics', 'Work & Energy', 'Momentum', 'Circular Motion & Gravitation', 'Thermal Energy', 'Waves', 'Sound', 'Light & Mirrors', 'Electrostatics', 'DC Circuits', 'Magnetism']},
  honors:{name:'Honors Physics', short:'Honors', units:['Measurement & Units', 'Kinematics', 'Vectors & Projectiles', 'Forces & Dynamics', 'Work & Energy', 'Momentum', 'Circular Motion & Gravitation', 'Rotation & Torque', 'Thermal Energy', 'Waves', 'Sound', 'Light & Mirrors', 'Refraction & Lenses', 'Electrostatics', 'Electric Potential & Current', 'DC Circuits', 'Magnetism', 'Electromagnetic Induction', 'Modern Physics']},
  ap1:{name:'AP Physics 1', short:'AP 1', ap:true, sheet:['ap1'], ap_units:[
    ['1', 'Kinematics', ['Kinematics', 'Vectors & Projectiles']], ['2', 'Force and Translational Dynamics', ['Forces & Dynamics', 'Circular Motion & Gravitation']],
    ['3', 'Work, Energy, and Power', ['Work & Energy']], ['4', 'Linear Momentum', ['Momentum']], ['5', 'Torque and Rotational Dynamics', ['Rotation & Torque']],
    ['6', 'Energy and Momentum of Rotating Systems', ['Rotation & Torque']], ['7', 'Oscillations', ['Waves']], ['8', 'Fluids', ['Fluids']]]},
  ap2:{name:'AP Physics 2', short:'AP 2', ap:true, sheet:['ap2'], ap_units:[
    ['9', 'Thermodynamics', ['Thermal Energy', 'Thermodynamics']], ['10', 'Electric Force, Field, and Potential', ['Electrostatics', 'Electric Potential & Current']],
    ['11', 'Electric Circuits', ['DC Circuits', 'Electric Potential & Current']], ['12', 'Magnetism and Electromagnetism', ['Magnetism', 'Electromagnetic Induction']],
    ['13', 'Geometric Optics', ['Light & Mirrors', 'Refraction & Lenses']], ['14', 'Waves, Sound, and Physical Optics', ['Waves', 'Sound', 'Interference & Diffraction']],
    ['15', 'Modern Physics', ['Modern Physics', 'Nuclear Physics']]]},
  apc:{name:'AP Physics C', short:'AP C', ap:true, sheet:['apcm', 'apce'], ap_units:[
    ['M1', 'Kinematics', ['Kinematics', 'Vectors & Projectiles']], ['M2', 'Force and Translational Dynamics', ['Forces & Dynamics', 'Circular Motion & Gravitation']],
    ['M3', 'Work, Energy, and Power', ['Work & Energy']], ['M4', 'Linear Momentum', ['Momentum']], ['M5', 'Torque and Rotational Dynamics', ['Rotation & Torque']],
    ['M6', 'Energy and Momentum of Rotating Systems', ['Rotation & Torque']], ['M7', 'Oscillations', ['Waves']],
    ['E1', 'Electric Charges, Fields, and Gauss’s Law', ['Electrostatics']], ['E2', 'Electric Potential', ['Electric Potential & Current']], ['E3', 'Conductors and Capacitors', ['Electric Potential & Current']],
    ['E4', 'Electric Circuits', ['DC Circuits']], ['E5', 'Magnetic Fields and Electromagnetism', ['Magnetism']], ['E6', 'Electromagnetic Induction', ['Electromagnetic Induction']]]},
};
Object.values(COURSES).forEach(c => { if (c.ap_units && !c.units) c.units = [...new Set(c.ap_units.flatMap(u => u[2]))]; });
const isApKey = k => /^ap/.test(k || '');
// The level menus become the teacher's own courses. Questions tagged with the old "AP" level count for every AP course.
// The standard course names are the defaults. meta.courseNames holds a teacher's own name for a course,
// used everywhere the course shows: level menus, Home, periods, games, data and reference sheets.
const COURSE_STD = {}; Object.keys(COURSES).forEach(k => { COURSE_STD[k] = {name:COURSES[k].name, short:COURSES[k].short}; });
let COURSE_OWN = {};
function courseNamesApply(meta){
  const own = {}, src = meta && meta.courseNames && typeof meta.courseNames === 'object' ? meta.courseNames : {};
  Object.keys(COURSES).forEach(k => { const v = String(src[k] || '').replace(/\s+/g, ' ').trim().slice(0, 40); if (v && v !== COURSE_STD[k].name && v !== COURSE_STD[k].short) own[k] = v;
    COURSES[k].name = own[k] || COURSE_STD[k].name; COURSES[k].short = own[k] || COURSE_STD[k].short; });
  COURSE_OWN = own;
}
function coursesApply(meta){
  courseNamesApply(meta);
  symStyleSet(meta && meta.symStyle);   // the teacher's force symbols (Settings → Symbols)
  const keys = ((meta && meta.courses) || []).filter(k => COURSES[k]), list = keys.length ? keys.map(k => [k, COURSES[k].short]) : [['regular', COURSES.regular.short], ['honors', COURSES.honors.short], ['ap', 'AP']];
  COURSE_LEVELS.splice(0, COURSE_LEVELS.length, ...list);
  MY_UNITS = new Set(keys.flatMap(k => courseUnits(k, meta))); MY_COURSES = keys;
}
let MY_UNITS = new Set(), MY_COURSES = [];
// The class line a page prints. Earlier builds started every test with "Physics 10 · Period 3", which counts as not set.
function ownCourse(t){ t = String(t || '').trim(); return t === 'Physics 10 · Period 3' ? '' : t; }
// The teacher's own class line, else the test's course from Courses I teach ("Honors Physics, Period 1"), else their one course, else "Physics"
function classLine(cfg){
  const own = ownCourse(cfg && cfg.course); if (own && own !== String(cfg.courseAuto || '').trim()) return own;
  const k = cfg && cfg.courseLevel, nm = COURSES[k] ? COURSES[k].name : k === 'ap' ? 'AP Physics' : MY_COURSES.length === 1 ? COURSES[MY_COURSES[0]].name : '';
  return nm ? (k && cfg.period ? `${nm}, ${cfg.period}` : nm) : own || 'Physics';
}
// "Exam (Honors)" from "Exam" and "Honors", unless the title already says Honors
function withTag(t, tag){ t = String(t || ''); tag = String(tag || '').trim(); if (!tag) return t;
  const re = new RegExp(`(^|[^a-z0-9])${tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`, 'i');
  return re.test(t) ? t : `${t} (${tag})`; }
// "Regular, Honors or AP" from the teacher's own courses
const lvlWords = (w = 'or') => { const n = COURSE_LEVELS.map(x => x[1]); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' ' + w + ' ' + n[n.length - 1]; };
const courseUnits = (k, meta) => { const own = meta && meta.courseUnits && meta.courseUnits[k]; return Array.isArray(own) ? own : (COURSES[k] ? COURSES[k].units : []); };
// "AP 1 · Unit 2: Force and Translational Dynamics" for a bank unit, in the AP courses the teacher teaches
const apUnitsOf = (topic, keys) => (keys || []).filter(k => COURSES[k] && COURSES[k].ap_units).flatMap(k => COURSES[k].ap_units.filter(u => u[2].includes(topic)).map(u => ({k, n:u[0], name:u[1], label:`${COURSES[k].short} · Unit ${u[0]}: ${u[1]}`})));
const explainLines = (lbl, n) => `<div class="explain"><span>${lbl}</span><span class="line"></span></div>` + '<div class="explain"><span class="line"></span></div>'.repeat(Math.max(0, n - 1));
const LEVEL_FLAGS = {hints:'Hints on homework, study guides and games', testHints:'Hints on tests', scaffold:'Step-by-step work boxes (givens, equation, solve, answer)', open:'One open work box instead of labeled boxes', reduce:'Fewer choices (answer + 2 distractors)', four:'Four choices (A to D), like the AP exam', wordBank:'Word banks on fill-ins and labels', space:'Extra work space', ref:'Include the reference sheet'};
const LEVEL_SEED = {regular:'REG', honors:'HON', ap:'AP', ap1:'AP1', ap2:'AP2', apc:'APC'};
const defaultLevels0 = () => ({regular:{name:'Regular', hints:true, testHints:false, scaffold:true, reduce:false, wordBank:true, space:true, ref:true, heat:'mild'}, honors:{name:'Honors', hints:false, testHints:false, scaffold:false, ref:true, heat:''}, ap:{name:'AP', testHints:false, open:true, ref:true, heat:'spicy'}, ap1:{name:'AP Physics 1', testHints:false, open:true, four:true, ref:true, heat:'spicy', sheet:'ap'}, ap2:{name:'AP Physics 2', testHints:false, open:true, four:true, ref:true, heat:'spicy', sheet:'ap'}, apc:{name:'AP Physics C', testHints:false, open:true, four:true, ref:true, heat:'spicy', sheet:'ap'}});
// a course the teacher renamed shows their name on its level too
const defaultLevels = () => { const d = defaultLevels0(); Object.keys(COURSE_OWN).forEach(k => { if (d[k]) d[k].name = COURSE_OWN[k]; }); return d; };
// A level's settings: the teacher's own over the defaults. Hints on tests are off for every level unless the teacher turns them on.
function levelFill(k, own){ return Object.assign({}, defaultLevels()[k] || {}, own || {}); }
// Once, for settings saved before there was a separate switch for tests (no level has testHints yet):
// hints stay on tests only for a level where the teacher turned hints on themselves (hints are off there by default).
function levelSetOld(ls){ if (!ls || typeof ls !== 'object' || Object.values(ls).some(o => o && typeof o.testHints === 'boolean')) return ls;
  const d = defaultLevels0(); Object.keys(ls).forEach(k => { const o = ls[k]; if (o && typeof o === 'object' && LEVEL_SEED[k]) o.testHints = !!(o.hints && !(d[k] || {}).hints); }); return ls; }
function levelOf(cfg){ const k = cfg && cfg.courseLevel; if (!k || !LEVEL_SEED[k]) return null; return Object.assign(levelFill(k, (cfg.levelSet || {})[k]), {key:k}); }
// A test's settings: docType test, or a document from before docTypes (it has a header). Games, the board and practice pages build bare settings.
const isTestDoc = cfg => !!cfg && (cfg.docType ? cfg.docType === 'test' : !!cfg.header);
// Whether a level prints the hints written on questions in this document
const lvHints = (L, cfg) => !!L && !!(isTestDoc(cfg) ? L.testHints : L.hints);
const levelHas = (arr, L) => !L || !Array.isArray(arr) || !arr.length || arr.includes(L.key) || (isApKey(L.key) && L.key !== 'ap' && arr.includes('ap')) || (L.key === 'ap' && arr.some(k => isApKey(k)));
const defaultMod = (code = 'M', name = 'IEP / 504') => ({code, name, on:true, largePrint:true, contrast:true, reduce:true, wordBank:true, space:true, oneCol:true});
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hasOwn = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
const RICH_RE = /&lt;(\/?)(b|i|u|sub|sup|strong|em)&gt;/gi;
const rich = h => h.replace(RICH_RE, '<$1$2>');                 // allow a few safe formatting tags in teacher text
const stripRich = s => String(s ?? '').replace(/<\/?(b|i|u|sub|sup|strong|em)>/gi, '');
const richText = s => rich(esc(s)).replace(/\n/g, '<br>');
const SUB_RE = /([A-Za-z\u0391-\u03A9\u03B1-\u03C9])_([A-Za-z0-9\u2225\u22A5]+(?:,[A-Za-z0-9\u2225\u22A5]+)*)/g;
const subs = h => symText(h).replace(SUB_RE, '$1<sub>$2</sub>');   // v_f → v<sub>f</sub> in teacher text

/* ---------- Safe expression parser (recursive descent, no eval) ---------- */
const Expr = (() => {
  const D = Math.PI / 180;
  const FN = Object.assign(Object.create(null), {
    sin:Math.sin, cos:Math.cos, tan:Math.tan, asin:Math.asin, acos:Math.acos, atan:Math.atan, atan2:Math.atan2,
    sind:x=>Math.sin(x*D), cosd:x=>Math.cos(x*D), tand:x=>Math.tan(x*D),
    asind:x=>Math.asin(x)/D, acosd:x=>Math.acos(x)/D, atand:x=>Math.atan(x)/D, atan2d:(y,x)=>Math.atan2(y,x)/D,
    sqrt:Math.sqrt, cbrt:Math.cbrt, abs:Math.abs, exp:Math.exp, ln:Math.log, log:Math.log10, log10:Math.log10,
    floor:Math.floor, ceil:Math.ceil, round:(x,n=0)=>{const f=10**n;return Math.round(x*f)/f;},
    min:Math.min, max:Math.max, pow:Math.pow, rad:x=>x*D, deg:x=>x/D,
  });
  const CONST = Object.assign(Object.create(null), {pi:Math.PI, e:Math.E});
  // g: every 9.8, 9.80 or 9.81 written in a formula follows the test's value of g, so one test never mixes two values.
  // null means "as written" (tests given before g was a setting keep their exact numbers).
  const G_LIT = /^9\.8[01]?$/;
  let G_NOW = 9.81;
  const gNow = sc => sc && Object.prototype.hasOwnProperty.call(sc, '__g') ? sc.__g : G_NOW;
  const WORD_OPS = {and:'&&', or:'||', not:'!'};
  const normalize = s => String(s ?? '')
    .replace(/[×·∙]/g,'*').replace(/÷/g,'/').replace(/[−–]/g,'-').replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/≠/g,'!=')
    .replace(/π/g,' pi ').replace(/²/g,'^2').replace(/³/g,'^3').replace(/√/g,' sqrt ');
  function tokenize(src){
    const s = normalize(src), out = []; let i = 0;
    while (i < s.length){
      const c = s[i];
      if (/\s/.test(c)){ i++; continue; }
      const rest = s.slice(i); let m;
      if ((m = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest))){ out.push({t:'num', v:parseFloat(m[0]), raw:m[0]}); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))){ out.push(WORD_OPS[m[0]] ? {t:'op', v:WORD_OPS[m[0]]} : {t:'id', v:m[0]}); i += m[0].length; continue; }
      if ((m = /^(\*\*|<=|>=|==|!=|&&|\|\|)/.exec(rest))){ out.push({t:'op', v:m[0] === '**' ? '^' : m[0]}); i += 2; continue; }
      if ('+-*/%^(),<>!'.includes(c)){ out.push({t:'op', v:c}); i++; continue; }
      throw new Error(`Unexpected character "${c}"`);
    }
    return out;
  }
  function parse(src){
    const tk = tokenize(src); let k = 0;
    if (!tk.length) throw new Error('Empty expression');
    const isOp = v => tk[k] && tk[k].t === 'op' && tk[k].v === v;
    const expect = v => { if (!isOp(v)) throw new Error(tk[k] ? `Expected "${v}" but found "${tk[k].v}"` : `Missing "${v}"`); k++; };
    const bin = (next, ops) => { let n = next(); while (tk[k] && tk[k].t === 'op' && ops.includes(tk[k].v)){ const op = tk[k++].v; n = {t:'bin', op, a:n, b:next()}; } return n; };
    const expr = () => bin(andE, ['||']);
    const andE = () => bin(cmpE, ['&&']);
    const cmpE = () => bin(addE, ['<','>','<=','>=','==','!=']);
    const addE = () => bin(term, ['+','-']);
    function term(){
      let n = unary();
      for(;;){
        if (isOp('*') || isOp('/') || isOp('%')){ const op = tk[k++].v; n = {t:'bin', op, a:n, b:unary()}; }
        else if (tk[k] && (tk[k].t === 'num' || tk[k].t === 'id' || isOp('('))){ n = {t:'bin', op:'*', a:n, b:power()}; } // implicit: 2pi, 3(x+1)
        else break;
      }
      return n;
    }
    function unary(){ if (isOp('-')){ k++; return {t:'neg', a:unary()}; } if (isOp('+')){ k++; return unary(); } if (isOp('!')){ k++; return {t:'not', a:unary()}; } return power(); }
    function power(){ const b = primary(); if (isOp('^')){ k++; return {t:'bin', op:'^', a:b, b:unary()}; } return b; }
    function primary(){
      const t = tk[k];
      if (!t) throw new Error('Expression ends too early');
      if (t.t === 'num'){ k++; return G_LIT.test(t.raw || '') ? {t:'g', lit:t.v} : {t:'num', v:t.v, raw:t.raw}; }
      if (t.t === 'id'){
        k++;
        if (FN[t.v]){
          if (isOp('(')){
            k++; const args = [];
            if (!isOp(')')){ args.push(expr()); while (isOp(',')){ k++; args.push(expr()); } }
            expect(')');
            if (!args.length) throw new Error(`${t.v}() needs an argument`);
            return {t:'call', n:t.v, args};
          }
          return {t:'call', n:t.v, args:[power()]}; // √x
        }
        return {t:'var', n:t.v};
      }
      if (isOp('(')){ k++; const n = expr(); expect(')'); return n; }
      throw new Error(`Unexpected "${t.v}"`);
    }
    const ast = expr();
    if (k < tk.length) throw new Error(`Unexpected "${tk[k].v}"`);
    return ast;
  }
  const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  function ev(n, sc){
    switch (n.t){
      case 'num': return n.v;
      case 'g': { const G = gNow(sc); return G == null ? n.lit : G; }
      case 'var':
        if (sc && hasOwn(sc, n.n)) return +sc[n.n];
        if (n.n in CONST) return CONST[n.n];
        if (n.n === 'g'){ const G = gNow(sc); return G == null ? 9.81 : G; }
        throw new Error(`Unknown variable "${n.n}"`);
      case 'neg': return -ev(n.a, sc);
      case 'not': return ev(n.a, sc) ? 0 : 1;
      case 'call': return FN[n.n](...n.args.map(x => ev(x, sc)));
      case 'bin': {
        if (n.op === '&&') return ev(n.a, sc) && ev(n.b, sc) ? 1 : 0;
        if (n.op === '||') return ev(n.a, sc) || ev(n.b, sc) ? 1 : 0;
        const a = ev(n.a, sc), b = ev(n.b, sc);
        switch (n.op){
          case '+': return a+b; case '-': return a-b; case '*': return a*b; case '/': return a/b; case '%': return a%b; case '^': return Math.pow(a,b);
          case '<': return a<b?1:0; case '>': return a>b?1:0; case '<=': return a<=b?1:0; case '>=': return a>=b?1:0;
          case '==': return near(a,b)?1:0; case '!=': return near(a,b)?0:1;
        }
      }
    }
    throw new Error('Invalid expression');
  }
  const cache = new Map();
  function compile(src){
    const key = String(src ?? '');
    if (!cache.has(key)){
      if (cache.size > 800) cache.clear();
      try { cache.set(key, {ast:parse(key)}); } catch (e){ cache.set(key, {err:e.message}); }
    }
    const c = cache.get(key);
    if (c.err) throw new Error(c.err);
    return c.ast;
  }
  function identifiers(src){
    const out = new Set();
    const walk = n => { if (!n) return; if (n.t === 'var') out.add(n.n); if (n.a) walk(n.a); if (n.b) walk(n.b); if (n.args) n.args.forEach(walk); };
    try { walk(compile(src)); } catch {}
    return [...out].filter(x => !(x in CONST) && x !== 'g');
  }
  // "v0*sind(th)" -> "18·sind(35)" for worked solutions
  function substitute(src, scope){
    const G = gNow(scope);
    return normalize(src).replace(/(^|[^\d.A-Za-z_])(9\.8[01]?)(?![\d.])/g, (m, a, lit) => a + (G == null ? lit : String(G))).replace(/\b([A-Za-z_][A-Za-z0-9_]*)\b(\s*\()?/g, (m, id, call) => {
      if (call && FN[id]) return m;
      if (scope && hasOwn(scope, id)){ const v = +scope[id]; const s = isFinite(v) ? String(+v.toPrecision(4)) : '?'; return (v < 0 ? `(${s})` : s) + (call || ''); }
      if (id === 'g' && !call){ const v = G == null ? 9.81 : G; return String(v); }
      return m;
    }).replace(/\*/g, '·').replace(/\s+/g, ' ').trim();
  }
  return { evaluate:(src, scope) => ev(compile(src), scope), compile, identifiers, substitute, FUNCTIONS:Object.keys(FN), isFunction:n => !!FN[n], setG:v => { G_NOW = v; }, getG:() => G_NOW, gNow };
})();

/* ---------- Seeded randomness ---------- */
function seedHash(str){
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++){ h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}
function mulberry32(a){
  return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const rngFor = (...parts) => mulberry32(seedHash(parts.map(String).join('|')));
function shuffle(arr, rng){ const a = arr.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function shufflePinned(arr, rng){
  const free = arr.map((x,i) => x.pin ? -1 : i).filter(i => i >= 0);
  const mixed = shuffle(free, rng), out = arr.slice();
  free.forEach((pos, j) => { out[pos] = arr[mixed[j]]; });
  return out;
}
const decimalsOf = n => { const s = String(n); if (/e/i.test(s)) return null; return (s.split('.')[1] || '').length; };
const wordList = v => String(v.words ?? '').split(/\s*[|,\n]\s*/).map(w => w.trim()).filter(Boolean);
const isWordVar = v => v && v.kind === 'word';
function rollVar(v, rng){
  if (isWordVar(v)){ const ws = wordList(v); const i = ws.length ? Math.floor(rng() * ws.length) : 0; return {value:i + 1, d:0, word:ws[i] ?? ''}; }
  const a = +v.min, b = (v.max === '' || v.max == null) ? a : +v.max;
  const lo = Math.min(a, b), hi = Math.max(a, b), step = +v.step;
  let d = (v.decimals === '' || v.decimals == null) ? (step > 0 ? decimalsOf(step) : null) : +v.decimals;
  let x;
  if (step > 0){ const n = Math.floor((hi - lo) / step + 1e-9); x = lo + step * Math.floor(rng() * (n + 1)); }
  else x = lo + rng() * (hi - lo);
  x = d != null && Math.abs(x) >= 1e-3 ? Math.round(x * 10**d) / 10**d : +x.toPrecision(12);
  return {value:x, d};
}
const VAR_NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
// Rolls every variable, retrying until the constraint holds and (when possible) the roll differs from other versions.
function rollScope(q, rng, used){
  const vars = (q.vars || []).filter(v => v && v.name && VAR_NAME_RE.test(v.name) && (isWordVar(v) ? wordList(v).length : v.min !== '' && isFinite(+v.min)));
  const cons = String(q.constraint || '').trim();
  const rule = String(q.answerRule || '').trim(), force = q.type === 'true-false' && rule && (q.answerForce === 'true' || q.answerForce === 'false') ? q.answerForce === 'true' : null;
  const once = () => { const scope = Object.create(null), dec = Object.create(null), words = Object.create(null);
    vars.forEach(v => { const r = rollVar(v, rng); scope[v.name] = r.value; dec[v.name] = r.d; if (isWordVar(v)) words[v.name] = r.word; });
    vars.forEach(v => { if (!isWordVar(v) || !v.follows || !hasOwn(scope, v.follows) || v.follows === v.name) return; const ws = wordList(v), i = Math.min(ws.length, Math.max(1, scope[v.follows])); scope[v.name] = i; words[v.name] = ws[i - 1] ?? ''; });
    return {scope, dec, words}; };
  const fits = r => { if (cons && !Expr.evaluate(cons, r.scope)) return false; if (force !== null && !!Expr.evaluate(rule, r.scope) !== force) return false; return true; };
  if (!vars.length) return Object.assign(once(), {warn:null, err:null});
  let firstOk = null, last = null, err = null;
  for (let a = 0; a < 80; a++){
    const r = once(); last = r;
    if (cons || force !== null){ try { if (!fits(r)) continue; } catch (e){ err = e.message; break; } }
    const sig = vars.map(v => r.scope[v.name]).join('|');
    if (!used || !used.has(sig)){ if (used) used.add(sig); return Object.assign(r, {warn:null, err:null}); }
    if (!firstOk) firstOk = r;
  }
  if (err) return Object.assign(last, {warn:null, err:`Constraint: ${err}`});
  if (firstOk) return Object.assign(firstOk, {warn:null, err:null});
  return Object.assign(last, {warn:force !== null && !cons ? `No choice of words makes the answer ${force ? 'True' : 'False'}. Check the answer rule.` : `No roll satisfied the constraint "${cons}" after 80 tries. Widen the variable ranges.`, err:null});
}

/* ---------- Number formatting & templates ---------- */
function sciStr(x, sig, plain){
  const [m, e] = x.toExponential(Math.max(0, sig - 1)).split('e');
  return plain ? `${m} × 10^${+e}` : `${m} × 10<sup>${+e}</sup>`;
}
function fmtNum(x, d, plain){
  if (typeof x !== 'number' || !isFinite(x)) return '—';
  const ax = Math.abs(x);
  if (ax !== 0 && (ax >= 1e6 || ax < 1e-3)) return sciStr(x, d != null && d > 0 && d < 6 ? Math.max(d, 2) + 1 : 3, plain);
  let s = d == null ? String(+x.toPrecision(4)) : x.toFixed(d);
  if (/^-0(\.0*)?$/.test(s)) s = s.slice(1);
  return s;
}
function fmtSig(x, n, plain){
  if (typeof x !== 'number' || !isFinite(x)) return '—';
  n = Math.max(1, Math.min(8, Math.round(+n) || 3));
  if (x === 0) return n > 1 ? '0.' + '0'.repeat(n - 1) : '0';
  const ax = Math.abs(x);
  if (ax >= 1e6 || ax < 1e-3) return sciStr(x, n, plain);
  const s = x.toPrecision(n);
  return /e/.test(s) ? String(+s) : s;
}
const fmtPart = (p, plain) => p.roundMode === 'sig' ? fmtSig(p.value, p.d == null ? 3 : p.d, plain) : fmtNum(p.value, p.d, plain);
/* ---------- One value of g per test ---------- */
const G_DEFAULT = 9.81;
const G_CHOICES = [['9.81', '9.81', 'Holt and Walker'], ['9.8', '9.8', 'AP Physics 1 equation sheet'], ['10', '10', 'quick estimates']];
// cfg.g: a number, or 'asis' for tests given before g was a setting (each question keeps the g it was written with)
function gOf(cfg){ const v = cfg && cfg.g; if (v === 'asis') return null; return v !== '' && v != null && isFinite(+v) && +v > 0 ? +v : G_DEFAULT; }
const gStr = G => G == null ? '' : String(+(+G).toPrecision(4));
// "g = 9.8 m/s²", "a = −9.81 m/s²", "9.8 N/kg" in text show the test's g
function gText(s, G){
  if (G == null || !/9\.8/.test(s)) return s;
  const v = gStr(G);
  return String(s).replace(/(^|[^\d.])9\.8[01]?(?=\s*(?:\\[,;]\s*)?(?:\\mathrm\{\s*)?(?:m\/s²|m\/s\^2|m\/s<sup>2<\/sup>|m\/s\/s|N\/kg))/g, (m, a) => a + v)
    .replace(/(\bg\s*(?:=|≈)\s*[−-]?\s*)9\.8[01]?(?![\d.])/g, (m, a) => a + v);
}
function tpl(text, ctx, plain){
  const s = String(text ?? ''); const re = /\{(=?)\s*([^{}]+?)\s*\}/g;
  const G = ctx && ctx.scope ? Expr.gNow(ctx.scope) : Expr.getG(), lit = t => gText(t, G);
  let out = '', last = 0, m;
  while ((m = re.exec(s))){
    out += plain ? lit(s.slice(last, m.index)) : subs(esc(lit(s.slice(last, m.index))));
    let rep = null;
    try {
      if (m[1] === '='){
        let ex = m[2], d = null, sig = false; const mm = /^([\s\S]*?):\s*(\d+)(s?)$/.exec(ex); // {=expr:2} two decimals, {=expr:3s} three sig figs
        if (mm){ ex = mm[1]; d = +mm[2]; sig = !!mm[3]; }
        rep = sig ? fmtSig(Expr.evaluate(ex, ctx.scope), d, plain) : fmtNum(Expr.evaluate(ex, ctx.scope), d, plain);
      } else if (hasOwn(ctx.scope, m[2])) rep = ctx.fmt && ctx.fmt[m[2]] ? ctx.fmt[m[2]](plain) : fmtNum(ctx.scope[m[2]], ctx.dec[m[2]], plain);
      else if (m[2] === 'g') rep = gStr(G == null ? G_DEFAULT : G);
    } catch (e){ ctx.errors && ctx.errors.push(`{${m[1]}${m[2]}}: ${e.message}`); }
    out += rep == null ? (plain ? m[0] : `<span class="tpl-err">${esc(m[0])}</span>`) : rep;
    last = re.lastIndex;
  }
  out += plain ? lit(s.slice(last)) : subs(esc(lit(s.slice(last))));
  return plain ? stripRich(out) : rich(out).replace(/\n/g, '<br>');
}

/* ---------- Work boxes (GUESS, scaffolds, custom) ---------- */
const BOX_KINDS = {given:'Given', unknown:'Unknown', equation:'Equation', substitute:'Substitute', solve:'Solve', picture:'Picture / diagram', work:'Show work', answer:'Final answer (with units)', forces:'Force chart'};
const mkBox = (kind, width, height, bg = 'inherit', label, fc) => Object.assign({kind, label:label || BOX_KINDS[kind], width, height, bg}, kind === 'forces' ? {fc:fcNorm(fc)} : {});
/* A force chart: one row per force, with its components in each direction, and a row for the net force.
   rows: blank rows for forces (1 to 12). ex: extra columns the teacher names (0 to 3). axes: 'xy' (x and y) or 'tilt' (along and across a slope).
   name: a column to name each force. mag: a column for its size. sum: the net force row. */
const FC_AXES = {xy:'x and y', tilt:'Along and across a slope (∥ and ⊥)'};
const FC_MAX_ROWS = 12;
function fcNorm(f){ f = f && typeof f === 'object' ? f : {}; const on = (v, d) => v == null || v === '' ? d : !(v === false || v === 0 || v === '0' || v === 'false' || v === 'off');
  const txt = (o, max) => { const out = {}; if (o && typeof o === 'object') Object.keys(o).forEach(k => { const v = String(o[k] ?? '').replace(/\s+/g, ' ').trim().slice(0, max); if (v && /^[\w.]{1,12}$/.test(k)) out[k] = v; }); return out; };
  return {rows:Math.max(1, Math.min(FC_MAX_ROWS, Math.round(+f.rows) || 4)), ex:Math.max(0, Math.min(3, Math.round(+f.ex) || 0)), axes:FC_AXES[f.axes] ? f.axes : 'xy', name:on(f.name, true), mag:on(f.mag, false), sum:on(f.sum, true), h:txt(f.h, 50), cells:txt(f.cells, 60)}; }
/* Every heading and cell can hold the teacher's own text: f.h holds headings (name, mag, x, y, net), f.cells holds "row.col" text */
function fcHTML(f){
  f = fcNorm(f); const tilt = f.axes === 'tilt';
  const ed = (k, t) => `<span class="fc-ed" data-fk="${k}">${esc(t)}</span>`;
  const H = (k, d) => f.h[k] != null ? f.h[k] : d;
  const defs = tilt ? ['Along the slope', 'Across the slope'] : ['x-component', 'y-component'];
  const exk = Array.from({length:f.ex}, (_, i) => 'e' + i); // extra columns: blank headings the teacher types
  const head = ['x', 'y'].map((k, i) => `<th scope="col">${ed('h.' + k, H(k, defs[i]))}</th>`).concat(exk.map(k => `<th scope="col" class="fc-e">${ed('h.' + k, H(k, ''))}</th>`));
  const cols = (f.name ? 1 : 0) + (f.mag ? 1 : 0) + 2 + f.ex, keys = [f.name ? 'n' : '', f.mag ? 'm' : '', 'x', 'y', ...exk].filter(Boolean);
  const cell = (r, c) => ed(`c.${r}.${c}`, f.cells[`${r}.${c}`] || '');
  const row = r => `<tr>${keys.map(c => `<td${c === 'n' ? ' class="fc-n"' : c === 'm' ? ' class="fc-m"' : ''}>${cell(r, c)}</td>`).join('')}</tr>`;
  const sum = f.sum ? `<tr class="fc-sum">${f.name ? `<th scope="row" class="fc-n">${ed('h.net', H('net', 'Net force'))}</th>` : ''}${f.mag ? `<td class="fc-m">${cell('s', 'm')}</td>` : ''}${['x', 'y', ...exk].map(c => `<td>${cell('s', c)}</td>`).join('')}</tr>` : '';
  return `<table class="fchart fc-c${cols}"><thead><tr>${f.name ? `<th scope="col" class="fc-n">${ed('h.name', H('name', 'Force'))}</th>` : ''}${f.mag ? `<th scope="col" class="fc-m">${ed('h.mag', H('mag', 'Size'))}</th>` : ''}${head.join('')}</tr></thead><tbody>${Array.from({length:f.rows}, (_, r) => row(r)).join('')}${sum}</tbody></table>`;
}
const BOX_PRESETS = {
  guess:{name:'GUESS (5 boxes)', list:() => [mkBox('given','half','compact'), mkBox('unknown','half','compact'), mkBox('equation','full','compact'), mkBox('substitute','half','standard'), mkBox('solve','half','standard')]},
  'guess-picture':{name:'Givens, picture, work, answer', list:() => [mkBox('given','half','compact','inherit','Givens'), mkBox('unknown','half','compact','inherit','Unknowns'), mkBox('picture','full','compact','grid'), mkBox('work','full','standard','inherit','Show work & equations'), mkBox('answer','full','answer','blank')]},
  scaffold:{name:'Givens, equation, solve, answer', list:() => [mkBox('given','half','compact','blank','Givens'), mkBox('unknown','half','compact','blank','Unknowns / equation'), mkBox('work','full','standard','grid','Substitute & solve'), mkBox('answer','full','answer','blank')]},
  single:{name:'One work box', list:() => [mkBox('work','full','standard')]},
  'work-answer':{name:'Work box and answer line', list:() => [mkBox('work','full','standard'), mkBox('answer','full','answer','blank')]},
  fbd:{name:'Free-body diagram', list:() => [mkBox('picture','full','standard','blank','Free-body diagram')]},
  'fbd-work':{name:'Free-body diagram and work', list:() => [mkBox('picture','half','standard','blank','Free-body diagram'), mkBox('work','half','standard','inherit','Equations and work')]},
  'fbd-chart':{name:'Free-body diagram and force chart', list:() => [mkBox('picture','half','large','blank','Free-body diagram'), mkBox('forces','half','large','blank')]},
  'fbd-chart-work':{name:'Free-body diagram, force chart, work and answer', list:() => [mkBox('picture','half','large','blank','Free-body diagram'), mkBox('forces','half','large','blank'), mkBox('work','full','standard','inherit','Newton’s second law and work'), mkBox('answer','full','answer','blank')]},
  chart:{name:'Force chart', list:() => [mkBox('forces','full','standard','blank')]},
  sketch:{name:'Sketch or graph', list:() => [mkBox('picture','full','standard','grid','Sketch')]},
  none:{name:'No boxes', list:() => []},
};
// Blank work space (no box borders): a height in inches, half a page, or the rest of the page
const BLANK_SIZES = [['1', '1 inch'], ['2', '2 inches'], ['3', '3 inches'], ['4', '4 inches'], ['half', 'Half a page'], ['rest', 'Rest of the page'], ['custom', 'Custom height']];
// A custom height left empty or 0 uses 2 in (pick "No work space" for none)
function blankSize(sp){ sp = sp || {}; const s = String(sp.size ?? '2'); if (s === 'half' || s === 'rest') return s; let n = s === 'custom' ? +sp.inches : +s; if (s === 'custom' && !(n > 0)) n = 2; return n > 0 ? Math.min(9, Math.max(0.25, Math.round(n * 4) / 4)) : null; }
const blankPage = cfg => { // the printable page height in inches on this paper
  const p = (cfg && cfg.preview) || {}, L = (cfg && cfg.layout) || {}, land = p.orientation === 'landscape', a4 = p.paper === 'a4';
  return (land ? (a4 ? 8.27 : 8.5) : (a4 ? 11.69 : 11)) - 2 * (MARGINS[L.margins] || MARGINS.normal) - 0.15;
};
// The tallest blank space that still fits on one page with its question (1 in left for the question), to 1/4 in
const blankMax = cfg => Math.max(1, Math.floor((blankPage(cfg) - 1) * 4) / 4);
function blankIn(h, cfg){ // a blank space's height in inches on this paper ('half' = half the printable page, rounded down to 1/4 in)
  if (h !== 'half') return typeof h === 'number' && h > 0 ? Math.min(h, blankMax(cfg)) : 0;
  return Math.floor(blankPage(cfg) / 2 * 4) / 4;
}
// A section's own work space: a box layout, or blank space at the exam's height
function secCfg(cfg, sec){
  if (!sec || !sec.boxes) return cfg;
  if (sec.boxes === 'blank') return Object.assign({}, cfg, {wspace:Object.assign({size:'2'}, cfg.wspace, sec.ws && typeof sec.ws === 'object' ? sec.ws : {}, {mode:'blank'})}); // the section's own height, or the Style tab's
  return BOX_PRESETS[sec.boxes] ? Object.assign({}, cfg, {boxes:BOX_PRESETS[sec.boxes].list(), wspace:Object.assign({}, cfg.wspace, {mode:'boxes'})}) : cfg;
}
// A part's own work space: 'default' (the exam's boxes), a layout name, 'none', 'blank' space, or 'custom' boxes
function partSpace(sp, def){ sp = sp || {}; const m = sp.mode || 'default'; if (m === 'default') return def || []; if (m === 'custom') return (Array.isArray(sp.list) ? sp.list : []).map(normBox); if (m === 'none' || m === 'blank' || !BOX_PRESETS[m]) return []; return BOX_PRESETS[m].list(); }
function normBox(b){
  b = b || {};
  const o = {kind:BOX_KINDS[b.kind] ? b.kind : 'work', label:b.label ?? BOX_KINDS[b.kind] ?? 'Show work', width:b.width === 'half' ? 'half' : 'full',
    height:['compact','standard','large','answer'].includes(b.height) ? b.height : 'standard', bg:['inherit','blank','grid','ruled'].includes(b.bg) ? b.bg : 'inherit'};
  if (b.pts !== '' && b.pts != null && isFinite(+b.pts) && +b.pts >= 0) o.pts = Math.round(+b.pts * 100) / 100; // points for this box (its share of the question)
  if (o.kind === 'forces') o.fc = fcNorm(b.fc);
  return o;
}

/* ---------- Parameterized diagrams (redrawn with each version's numbers) ---------- */
const DIAGRAMS = {
  'inclined-plane':{name:'Block on an incline', slots:['m','theta','mu'], svg:v => {
    // drawn at the question's own angle (a missing or odd angle draws 22°), the block halfway up the slope
    const t0 = parseFloat(v.theta), A = (isFinite(t0) && t0 >= 5 && t0 <= 70 ? t0 : 21.8) * Math.PI / 180, tn = Math.tan(A);
    const x0 = 40, y0 = 142, W = Math.min(255, 118 / tn), x1 = x0 + W, y1 = y0 - W * tn, cx = x0 + W * 0.58, cy = y0 - W * 0.58 * tn;
    const bx = cx - 17 * Math.sin(A), by = cy - 17 * Math.cos(A), R = n => n.toFixed(1);
    return `<svg viewBox="0 0 340 165" xmlns="http://www.w3.org/2000/svg"><defs><marker id="dg-a1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L10 5L0 9z" fill="#b91c1c"/></marker></defs><line x1="20" y1="142" x2="320" y2="142" stroke="#334155" stroke-width="2"/><polygon points="${x0},${y0} ${R(x1)},${y0} ${R(x1)},${R(y1)}" fill="#f1f5f9" stroke="#1e293b" stroke-width="2"/><path d="M${x0 + 44},${y0} A44,44 0 0 0 ${R(x0 + 44 * Math.cos(A))},${R(y0 - 44 * Math.sin(A))}" fill="none" stroke="#1e293b" stroke-width="1.6"/><text x="${x0 + 50}" y="${y0 - 6}" font-family="Georgia,serif" font-size="14" fill="#111">${v.theta}°</text><g transform="translate(${R(cx)},${R(cy)}) rotate(${R(-A * 180 / Math.PI)})"><rect x="-30" y="-34" width="60" height="34" rx="3" fill="#dbe4fb" stroke="#1e293b" stroke-width="2"/><text x="0" y="-40" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="#111">${v.m} kg</text></g>${v.mu != null ? `<text x="${R(x0 + W / 2)}" y="160" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="#111">μ = ${v.mu}</text>` : ''}<line x1="${R(bx)}" y1="${R(by)}" x2="${R(bx)}" y2="${R(by + 40)}" stroke="#b91c1c" stroke-width="1.8" stroke-dasharray="3,2" marker-end="url(#dg-a1)"/><text x="${R(bx + 6)}" y="${R(by + 34)}" font-family="Georgia,serif" font-size="12" font-style="italic" fill="#b91c1c">F<tspan font-size="9" dy="3">g</tspan></text></svg>`; }},
  'dc-circuit':{name:'Series DC circuit', slots:['V','R1','R2'], svg:v => `<svg viewBox="0 0 340 165" xmlns="http://www.w3.org/2000/svg"><polyline points="65,62 65,30 125,30" fill="none" stroke="#1e293b" stroke-width="2.2"/><polyline points="215,30 275,30 275,55" fill="none" stroke="#1e293b" stroke-width="2.2"/><polyline points="275,115 275,140 65,140 65,98" fill="none" stroke="#1e293b" stroke-width="2.2"/><line x1="47" y1="62" x2="83" y2="62" stroke="#1e293b" stroke-width="2.5"/><line x1="56" y1="72" x2="74" y2="72" stroke="#1e293b" stroke-width="3.5"/><line x1="47" y1="84" x2="83" y2="84" stroke="#1e293b" stroke-width="2.5"/><line x1="56" y1="94" x2="74" y2="94" stroke="#1e293b" stroke-width="3.5"/><text x="40" y="83" text-anchor="end" font-family="Georgia,serif" font-size="13" fill="#111">${v.V} V</text><text x="86" y="58" font-family="Georgia,serif" font-size="13" fill="#111">+</text><polyline points="125,30 133,20 145,40 157,20 169,40 181,20 193,40 205,20 215,30" fill="none" stroke="#1e293b" stroke-width="2.2"/><text x="170" y="14" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="#111">R₁ = ${v.R1} Ω</text><polyline points="275,55 285,61 265,70 285,79 265,88 285,97 265,106 275,115" fill="none" stroke="#1e293b" stroke-width="2.2"/><text x="292" y="88" font-family="Georgia,serif" font-size="13" fill="#111">R₂</text><text x="292" y="104" font-family="Georgia,serif" font-size="13" fill="#111">${v.R2} Ω</text><defs><marker id="dg-a5" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L10 5L0 9z" fill="#444"/></marker></defs><line x1="188" y1="130" x2="152" y2="130" stroke="#444" stroke-width="1.5" marker-end="url(#dg-a5)"/><text x="170" y="124" text-anchor="middle" font-family="Georgia,serif" font-size="12" font-style="italic" fill="#444">I</text></svg>`},
  projectile:{name:'Projectile from a cliff', slots:['v0','theta','h'], svg:v => `<svg viewBox="0 0 340 165" xmlns="http://www.w3.org/2000/svg"><defs><marker id="dg-a2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L10 5L0 9z" fill="#1e293b"/></marker></defs><path d="M15,85 L80,85 L80,145 L325,145" fill="none" stroke="#1e293b" stroke-width="2.2"/><rect x="15" y="85" width="65" height="60" fill="#f1f5f9"/><line x1="65" y1="88" x2="65" y2="142" stroke="#64748b" stroke-width="1.5" stroke-dasharray="3,2"/><text x="58" y="120" text-anchor="end" font-family="Georgia,serif" font-size="12" fill="#111">h = ${v.h} m</text><path d="M80,85 Q175,12 285,145" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5,4"/><line x1="80" y1="85" x2="138" y2="48" stroke="#1e293b" stroke-width="2.5" marker-end="url(#dg-a2)"/><line x1="80" y1="85" x2="142" y2="85" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="3,2"/><circle cx="80" cy="85" r="4.5" fill="#1e293b"/><text x="135" y="42" font-family="Georgia,serif" font-size="13" fill="#111">v₀ = ${v.v0} m/s</text><text x="114" y="80" font-family="Georgia,serif" font-size="12" fill="#111">${v.theta}°</text></svg>`},
  atwood:{name:'Atwood machine', slots:['m1','m2'], svg:v => `<svg viewBox="66 0 208 172" xmlns="http://www.w3.org/2000/svg"><line x1="110" y1="12" x2="230" y2="12" stroke="#1e293b" stroke-width="3"/><line x1="170" y1="12" x2="170" y2="50" stroke="#1e293b" stroke-width="2.5"/><circle cx="170" cy="50" r="34" fill="#f1f5f9" stroke="#1e293b" stroke-width="2.2"/><circle cx="170" cy="50" r="4" fill="#1e293b"/><line x1="136" y1="50" x2="136" y2="100" stroke="#334155" stroke-width="2"/><line x1="204" y1="50" x2="204" y2="122" stroke="#334155" stroke-width="2"/><rect x="108" y="100" width="56" height="38" rx="3" fill="#dbe4fb" stroke="#1e293b" stroke-width="2"/><text x="136" y="124" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="#111">${v.m1} kg</text><text x="102" y="124" text-anchor="end" font-family="Georgia,serif" font-size="13" fill="#444">m₁</text><rect x="176" y="122" width="56" height="42" rx="3" fill="#c7d5f7" stroke="#1e293b" stroke-width="2"/><text x="204" y="148" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="#111">${v.m2} kg</text><text x="238" y="148" font-family="Georgia,serif" font-size="13" fill="#444">m₂</text></svg>`},
  'fbd-box':{name:'Box pulled on a surface', slots:['m','F','mu'], svg:v => `<svg viewBox="0 0 340 145" xmlns="http://www.w3.org/2000/svg"><defs><marker id="dg-a3" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L10 5L0 9z" fill="#1e293b"/></marker></defs><line x1="25" y1="108" x2="315" y2="108" stroke="#1e293b" stroke-width="2.2"/>${v.mu != null ? `<text x="170" y="130" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="#444">μ = ${v.mu}</text>` : ''}<rect x="108" y="54" width="84" height="54" rx="4" fill="#dbe4fb" stroke="#1e293b" stroke-width="2"/><text x="150" y="86" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="#111">${v.m} kg</text><line x1="192" y1="81" x2="275" y2="81" stroke="#1e293b" stroke-width="2.8" marker-end="url(#dg-a3)"/><text x="234" y="71" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="#111">F = ${v.F} N</text></svg>`},
};
const DG_T = (x, y, t, a = 'start', sz = 13) => `<text x="${x}" y="${y}" text-anchor="${a}" font-family="Georgia,serif" font-size="${sz}" fill="#111">${t}</text>`;
Object.assign(DIAGRAMS, {
  'pulley-table':{name:'Cart on a table with a hanging mass', slots:['m1','m2','mu'], svg:v => `<svg viewBox="0 0 340 170" xmlns="http://www.w3.org/2000/svg"><rect x="20" y="60" width="240" height="12" fill="#f1f5f9" stroke="#1e293b" stroke-width="2"/><line x1="40" y1="72" x2="40" y2="160" stroke="#1e293b" stroke-width="3"/><line x1="240" y1="72" x2="240" y2="160" stroke="#1e293b" stroke-width="3"/><rect x="80" y="26" width="70" height="34" rx="3" fill="#dbe4fb" stroke="#1e293b" stroke-width="2"/>${DG_T(115, 48, v.m1 + ' kg', 'middle', 12)}${DG_T(115, 20, 'm₁', 'middle', 12)}<line x1="150" y1="43" x2="268" y2="43" stroke="#334155" stroke-width="2"/><circle cx="270" cy="60" r="16" fill="#f1f5f9" stroke="#1e293b" stroke-width="2"/><circle cx="270" cy="60" r="3" fill="#1e293b"/><line x1="260" y1="66" x2="260" y2="72" stroke="#1e293b" stroke-width="2"/><line x1="286" y1="60" x2="286" y2="110" stroke="#334155" stroke-width="2"/><rect x="266" y="110" width="40" height="36" rx="3" fill="#c7d5f7" stroke="#1e293b" stroke-width="2"/>${DG_T(286, 132, v.m2 + ' kg', 'middle', 11)}${DG_T(312, 132, 'm₂', 'start', 12)}${v.mu != null ? DG_T(115, 90, 'μ = ' + v.mu, 'middle', 12) : ''}</svg>`},
  spring:{name:'Mass on a horizontal spring', slots:['k','m','x'], svg:v => {
    // the dashed line is where the block's left side rests; the block is drawn pulled to the right, x measured between the two
    const E = 150, B = 222, zig = [[26, 70], [44, 70]]; for (let i = 1; i < 12; i++) zig.push([44 + i * 14, i % 2 ? 55 : 85]); zig.push([B - 14, 70], [B, 70]);
    return `<svg viewBox="0 0 340 140" xmlns="http://www.w3.org/2000/svg"><defs><marker id="dg-a4" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#1e293b"/></marker></defs><rect x="14" y="20" width="12" height="80" fill="#cbd5e1" stroke="#1e293b" stroke-width="2"/><line x1="14" y1="100" x2="326" y2="100" stroke="#1e293b" stroke-width="2"/><polyline points="${zig.map(p => p.join(',')).join(' ')}" fill="none" stroke="#1e293b" stroke-width="2"/>${DG_T(96, 44, 'k = ' + v.k + ' N/m', 'middle', 12)}<line x1="${E}" y1="30" x2="${E}" y2="124" stroke="#64748b" stroke-dasharray="3,2"/>${DG_T(E, 24, 'equilibrium', 'middle', 11)}<rect x="${B}" y="46" width="64" height="54" rx="3" fill="#dbe4fb" stroke="#1e293b" stroke-width="2"/>${DG_T(B + 32, 78, v.m + ' kg', 'middle', 13)}<line x1="${E}" y1="116" x2="${B}" y2="116" stroke="#1e293b" stroke-width="1.5" marker-start="url(#dg-a4)" marker-end="url(#dg-a4)"/>${DG_T((E + B) / 2, 134, 'x = ' + v.x + ' m', 'middle', 12)}<line x1="${B}" y1="104" x2="${B}" y2="124" stroke="#64748b" stroke-dasharray="3,2"/></svg>`; }},
  lens:{name:'Converging lens with an object', slots:['f','d_o'], svg:v => {
    // to scale when both numbers are known (so an object inside F, between F and 2F, or past 2F looks it), with F and 2F marked
    const f = parseFloat(v.f), d = parseFloat(v.d_o), ok = f > 0 && d > 0, X = 190;
    const sc = ok ? Math.min(165 / Math.max(d, 2 * f), 132 / (2 * f)) : 0, F = ok ? f * sc : 60, ox = X - (ok ? d * sc : 140), R = n => n.toFixed(1);
    const mk = (x, t) => `<circle cx="${R(x)}" cy="90" r="3.2" fill="#1e293b"/>${DG_T(R(x), 106, t, 'middle', 11)}`;
    const dim = (a, b) => `<line x1="${R(a)}" y1="126" x2="${R(b)}" y2="126" stroke="#1e293b" stroke-width="1.2"/><line x1="${R(a)}" y1="120" x2="${R(a)}" y2="132" stroke="#1e293b"/><line x1="${R(b)}" y1="120" x2="${R(b)}" y2="132" stroke="#1e293b"/>`;
    return `<svg viewBox="0 0 340 160" xmlns="http://www.w3.org/2000/svg"><line x1="10" y1="90" x2="330" y2="90" stroke="#64748b" stroke-width="1.2" stroke-dasharray="6,3"/><path d="M${X},22 Q${X + 16},90 ${X},158 Q${X - 16},90 ${X},22z" fill="#e0ecff" stroke="#1e293b" stroke-width="2"/>${mk(X - F, 'F')}${mk(X + F, 'F')}${ok ? mk(X - 2 * F, '2F') + mk(X + 2 * F, '2F') : ''}<line x1="${R(ox)}" y1="90" x2="${R(ox)}" y2="48" stroke="#b91c1c" stroke-width="3"/><path d="M${R(ox - 7)},56 L${R(ox)},44 L${R(ox + 7)},56z" fill="#b91c1c"/>${DG_T(R(ox), 38, 'object', 'middle', 11)}${dim(ox, X)}${DG_T(R((ox + X) / 2), 146, 'd₀ = ' + v.d_o + ' cm', 'middle', 12)}${dim(X, X + F)}${DG_T(R(X + 10), 146, 'f = ' + v.f + ' cm', 'start', 12)}</svg>`; }},
  'parallel-circuit':{name:'Parallel DC circuit', slots:['V','R1','R2'], svg:v => `<svg viewBox="0 0 340 170" xmlns="http://www.w3.org/2000/svg"><polyline points="60,64 60,24 280,24 280,40" fill="none" stroke="#1e293b" stroke-width="2.2"/><polyline points="60,100 60,150 280,150 280,130" fill="none" stroke="#1e293b" stroke-width="2.2"/><line x1="42" y1="64" x2="78" y2="64" stroke="#1e293b" stroke-width="2.5"/><line x1="51" y1="74" x2="69" y2="74" stroke="#1e293b" stroke-width="3.5"/><line x1="42" y1="88" x2="78" y2="88" stroke="#1e293b" stroke-width="2.5"/><line x1="51" y1="98" x2="69" y2="98" stroke="#1e293b" stroke-width="3.5"/>${DG_T(36, 86, v.V + ' V', 'end', 13)}<line x1="160" y1="24" x2="160" y2="45" stroke="#1e293b" stroke-width="2.2"/><polyline points="160,45 170,51 150,60 170,69 150,78 170,87 150,96 170,105 160,111" fill="none" stroke="#1e293b" stroke-width="2.2"/><line x1="160" y1="111" x2="160" y2="150" stroke="#1e293b" stroke-width="2.2"/>${DG_T(176, 74, 'R₁', 'start', 13)}${DG_T(176, 92, v.R1 + ' Ω', 'start', 13)}<polyline points="280,40 290,46 270,55 290,64 270,73 290,82 270,91 290,100 280,106 280,130" fill="none" stroke="#1e293b" stroke-width="2.2"/>${DG_T(296, 70, 'R₂', 'start', 13)}${DG_T(296, 88, v.R2 + ' Ω', 'start', 13)}<circle cx="160" cy="24" r="3" fill="#1e293b"/><circle cx="160" cy="150" r="3" fill="#1e293b"/></svg>`},
  wave:{name:'Transverse wave', slots:['lambda','A'], svg:v => { let d = 'M20,80'; for (let i = 0; i <= 120; i++){ const x = 20 + i * 2.5, y = 80 - 42 * Math.sin(i / 60 * 2 * Math.PI); d += ` L${x.toFixed(1)},${y.toFixed(1)}`; } return `<svg viewBox="0 0 340 170" xmlns="http://www.w3.org/2000/svg"><defs><marker id="dg-a5" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#1e293b"/></marker></defs><line x1="14" y1="80" x2="326" y2="80" stroke="#94a3b8" stroke-dasharray="4,3"/><path d="${d}" fill="none" stroke="#1f4fd8" stroke-width="2.4"/><line x1="57.5" y1="22" x2="207.5" y2="22" stroke="#1e293b" stroke-width="1.4" marker-start="url(#dg-a5)" marker-end="url(#dg-a5)"/>${v.lambda !== '?' ? DG_T(132, 16, 'λ = ' + v.lambda + ' m', 'middle', 12) : ''}<line x1="57.5" y1="80" x2="57.5" y2="40" stroke="#b91c1c" stroke-width="1.4" marker-start="url(#dg-a5)" marker-end="url(#dg-a5)"/>${v.A !== '?' ? DG_T(52, 64, 'A = ' + v.A + ' m', 'end', 12) : ''}</svg>`; }},
});
function niceStep(range, n){ const raw = range / n, mag = Math.pow(10, Math.floor(Math.log10(raw || 1))); for (const m of [1, 2, 2.5, 5, 10]) if (m * mag >= raw - 1e-12) return m * mag; return 10 * mag; }
// Generated graph: one "x, y" pair of formulas per line; redrawn with each version's numbers.
function graphSVG(g, ctx){
  g = g || {};
  const pts = [];
  String(g.points || '').split('\n').map(l => l.trim()).filter(Boolean).forEach((l, i) => {
    const m = l.split(/[,;]/); if (m.length < 2){ ctx.errors && ctx.errors.push(`Graph point ${i + 1}: write it as "x, y"`); return; }
    try { const x = Expr.evaluate(m[0], ctx.scope), y = Expr.evaluate(m.slice(1).join(','), ctx.scope); if (isFinite(x) && isFinite(y)) pts.push([x, y]); }
    catch (e){ ctx.errors && ctx.errors.push(`Graph point ${i + 1}: ${e.message}`); }
  });
  const blank = !!g.blank || !pts.length;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  let x0 = Math.min(0, ...xs), x1 = g.xMax !== '' && g.xMax != null && isFinite(+g.xMax) && +g.xMax > 0 ? +g.xMax : Math.max(1, ...xs);
  let y0 = Math.min(0, ...ys), y1 = g.yMax !== '' && g.yMax != null && isFinite(+g.yMax) && +g.yMax > 0 ? +g.yMax : Math.max(1, ...ys);
  const sx = niceStep(x1 - x0, 8), sy = niceStep(y1 - y0, 6);
  x0 = Math.floor(x0 / sx) * sx; x1 = Math.ceil(x1 / sx - 1e-9) * sx; y0 = Math.floor(y0 / sy) * sy; y1 = Math.ceil(y1 / sy - 1e-9) * sy;
  const W = 360, H = 230, L = 52, B = 40, T = 12, Rr = 14, pw = W - L - Rr, ph = H - T - B;
  const X = x => L + (x - x0) / (x1 - x0) * pw, Y = y => T + ph - (y - y0) / (y1 - y0) * ph;
  const lab = n => String(+n.toPrecision(6));
  let h = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Georgia,serif">`;
  for (let i = 0; i <= Math.round((x1 - x0) / sx) * 2; i++){ const x = X(x0 + i * sx / 2); h += `<line x1="${x}" y1="${T}" x2="${x}" y2="${T + ph}" stroke="${i % 2 ? '#e5e9f0' : '#c9d1dd'}" stroke-width="1"/>`; if (i % 2 === 0) h += `<text x="${x}" y="${T + ph + 15}" text-anchor="middle" font-size="11" fill="#333">${lab(x0 + i * sx / 2)}</text>`; }
  for (let i = 0; i <= Math.round((y1 - y0) / sy) * 2; i++){ const y = Y(y0 + i * sy / 2); h += `<line x1="${L}" y1="${y}" x2="${L + pw}" y2="${y}" stroke="${i % 2 ? '#e5e9f0' : '#c9d1dd'}" stroke-width="1"/>`; if (i % 2 === 0) h += `<text x="${L - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="#333">${lab(y0 + i * sy / 2)}</text>`; }
  h += `<line x1="${X(Math.max(x0, Math.min(0, x1)))}" y1="${T}" x2="${X(Math.max(x0, Math.min(0, x1)))}" y2="${T + ph}" stroke="#1e293b" stroke-width="1.6"/><line x1="${L}" y1="${Y(Math.max(y0, Math.min(0, y1)))}" x2="${L + pw}" y2="${Y(Math.max(y0, Math.min(0, y1)))}" stroke="#1e293b" stroke-width="1.6"/>`;
  if (!blank){ h += `<polyline points="${pts.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="#1f4fd8" stroke-width="2.4" stroke-linejoin="round"/>`;
    if (g.dots !== false) h += pts.map(p => `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="3.2" fill="#1f4fd8"/>`).join(''); }
  h += `<text x="${L + pw / 2}" y="${H - 6}" text-anchor="middle" font-size="12.5" fill="#111">${esc(g.xLabel || 'x')}</text><text x="14" y="${T + ph / 2}" text-anchor="middle" font-size="12.5" fill="#111" transform="rotate(-90 14 ${T + ph / 2})">${esc(g.yLabel || 'y')}</text></svg>`;
  return h;
}
/* Energy bar charts (LOL charts) and pie charts, in black and white so they print cleanly; redrawn with each version's numbers.
   b.spec, one item per line:  "--- Chart 1" starts another chart (to pick from);  "[Initial]" starts a panel ("[+ W]" or "[= Final]"
   draws the + or = before it, "[pie: At the top]" makes it a pie chart);  "KE: 0.5*m*v^2" is a bar (a formula);  "?KE: …" is a bar
   students draw: blank on the test, drawn on the key. Same scale for every bar. b.ticks numbers the energy axis, b.vals writes each value. */
function barsParse(b, ctx){
  const charts = []; let ch = null, pn = null;
  const err = m => ctx.errors && ctx.errors.push('Bar chart: ' + m);
  const newChart = t => { ch = {title:t, panels:[]}; charts.push(ch); pn = null; };
  String((b || {}).spec || '').split('\n').map(l => l.trim()).filter(Boolean).forEach(l => {
    let m;
    if ((m = /^-{3,}\s*(.*)$/.exec(l))){ newChart(tpl(m[1], ctx, true)); return; }
    if (!ch) newChart('');
    if ((m = /^\[\s*([+=]?)\s*(pie\s*:)?\s*(.*?)\s*\]$/i.exec(l))){ pn = {sym:m[1], pie:!!m[2], title:tpl(m[3], ctx, true), bars:[]}; ch.panels.push(pn); return; }
    if (!pn){ pn = {sym:'', pie:false, title:'', bars:[]}; ch.panels.push(pn); }
    const hide = l[0] === '?', s = hide ? l.slice(1).trim() : l, k = s.indexOf(':');
    if (k < 1){ err(`write “${l}” as “label: formula”`); return; }
    let v = 0; const ex = s.slice(k + 1).trim();
    if (ex) try { v = Expr.evaluate(ex, ctx.scope); if (!isFinite(v)) throw new Error('not a number'); } catch (e){ err(`${s.slice(0, k)}: ${e.message}`); v = 0; }
    pn.bars.push({label:tpl(s.slice(0, k).trim(), ctx, true), v, hide});
  });
  return charts.filter(c => c.panels.length);
}
function barsSVG(b, ctx, key){
  b = b || {}; const charts = barsParse(b, ctx); if (!charts.length) return '';
  const all = charts.flatMap(c => c.panels.filter(p => !p.pie).flatMap(p => p.bars.map(x => x.v)));
  const blocks = !b.ticks && all.every(v => Math.abs(v - Math.round(v)) < 1e-9) && Math.max(0, ...all.map(Math.abs)) <= 14;
  let top = +b.max > 0 ? +b.max : Math.max(1, ...all) + (blocks ? 1 : 0), bot = Math.min(0, ...all);
  const step = blocks ? 1 : niceStep(top - bot, 6); top = Math.ceil(top / step - 1e-9) * step; bot = Math.floor(bot / step + 1e-9) * step;
  const PH = blocks ? Math.min(160, Math.max(90, (top - bot) * 16)) : 150, BW = 26, GAP = 10, PAD = 10, SYM = 22, TT = charts.some(c => c.title) ? 20 : 4, HT = 18, LB = 34;
  const lab = n => String(+(+n).toPrecision(6)), AX = b.ticks ? 40 : 8, R = 1.2;
  const T = (x, y, t, a = 'middle', sz = 12, w = '') => `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${sz}"${w ? ` font-weight="${w}"` : ''} fill="#000">${esc(t)}</text>`;
  const pieW = 170, pw = p => p.pie ? pieW : PAD * 2 + p.bars.length * BW + Math.max(0, p.bars.length - 1) * GAP;
  const cw = c => AX + c.panels.reduce((a, p, i) => a + pw(p) + (i ? SYM : 0), 0) + 6, chH = TT + HT + PH + LB;
  const cols = charts.length > 1 ? 2 : 1, colW = Math.max(...charts.map(cw)), W = cols * colW + (cols - 1) * 24, H = Math.ceil(charts.length / cols) * (chH + 8);
  const Y = v => HT + PH - (v - bot) / (top - bot) * PH;
  let h = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Georgia,serif"><g>`; // one plain outer group, so drawTighten measures the translated charts correctly
  charts.forEach((c, ci) => {
    const ox = (ci % cols) * (colW + 24) + (colW - cw(c)) / 2, oy = Math.floor(ci / cols) * (chH + 8);
    h += `<g transform="translate(${ox.toFixed(1)},${oy})">`;
    if (c.title) h += T(cw(c) / 2, 14, c.title, 'middle', 13, 'bold');
    h += `<g transform="translate(0,${TT})">`;
    let x = AX;
    c.panels.forEach((p, i) => {
      if (i){ if (p.sym) h += T(x + SYM / 2, HT + PH / 2 + 7, p.sym === '=' ? '=' : '+', 'middle', 20, 'bold'); x += SYM; }
      const w = pw(p);
      if (p.title) h += T(x + w / 2, 12, p.title, 'middle', 12, 'bold');
      if (p.pie){
        const cx = x + w / 2, cy = HT + PH / 2, r = Math.min(58, PH / 2 - 4), tot = p.bars.reduce((a, s) => a + Math.max(0, s.v), 0), blank = !key && p.bars.some(s => s.hide);
        const fills = ['#ffffff', '#c8c8c8', '#7a7a7a', '#e6e6e6', '#a0a0a0', '#3c3c3c'];
        h += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#000" stroke-width="${R}"/>`;
        if (!blank && tot > 0){ let a0 = -Math.PI / 2;
          p.bars.forEach((s, j) => { const f = Math.max(0, s.v) / tot; if (f <= 0) return; const a1 = a0 + f * 2 * Math.PI, P = a => `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
            h += f > 0.9999 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fills[j % fills.length]}" stroke="#000" stroke-width="${R}"/>` : `<path d="M${cx},${cy} L${P(a0)} A${r},${r} 0 ${f > 0.5 ? 1 : 0} 1 ${P(a1)} Z" fill="${fills[j % fills.length]}" stroke="#000" stroke-width="${R}"/>`;
            const am = (a0 + a1) / 2, rr = f > 0.9999 ? 0 : f < 0.12 ? r + 14 : r * 0.6, dark = (j % fills.length) === 2 || (j % fills.length) === 5;
            const tx = cx + rr * Math.cos(am), ty = cy + rr * Math.sin(am);
            h += `<text x="${tx.toFixed(1)}" y="${(ty - 1).toFixed(1)}" text-anchor="middle" font-size="11" fill="${dark && f >= 0.12 ? '#fff' : '#000'}">${esc(s.label)}</text>`;
            if (f >= 0.12) h += `<text x="${tx.toFixed(1)}" y="${(ty + 11).toFixed(1)}" text-anchor="middle" font-size="10" fill="${dark ? '#fff' : '#000'}">${Math.round(f * 100)}%</text>`;
            a0 = a1; }); }
        x += w; return;
      }
      // grid, zero line, panel frame
      for (let v = bot; v <= top + 1e-9; v += step){ const y = Y(v).toFixed(1); h += `<line x1="${x}" y1="${y}" x2="${x + w}" y2="${y}" stroke="#bdbdbd" stroke-width="0.8"/>`; if (b.ticks && i === 0) h += T(x - 5, +y + 4, lab(v), 'end', 10.5); }
      h += `<rect x="${x}" y="${HT}" width="${w}" height="${PH}" fill="none" stroke="#000" stroke-width="${R}"/><line x1="${x}" y1="${Y(0).toFixed(1)}" x2="${x + w}" y2="${Y(0).toFixed(1)}" stroke="#000" stroke-width="2"/>`;
      p.bars.forEach((s, j) => { const bx = x + PAD + j * (BW + GAP), show = key || !s.hide;
        if (show && Math.abs(s.v) > 1e-12){ const y0 = Y(Math.max(0, s.v)), y1 = Y(Math.min(0, s.v)); h += `<rect x="${bx}" y="${y0.toFixed(1)}" width="${BW}" height="${(y1 - y0).toFixed(1)}" fill="#9e9e9e" stroke="#000" stroke-width="${R}"/>`;
          if (b.vals) h += T(bx + BW / 2, (s.v >= 0 ? y0 - 3 : y1 + 11).toFixed(1), lab(s.v), 'middle', 10); }
        h += T(bx + BW / 2, HT + PH + 14, s.label, 'middle', 11.5); });
      x += w;
    });
    if (b.ticks && b.yLabel) h += `<text x="9" y="${HT + PH / 2}" text-anchor="middle" font-size="11" fill="#000" transform="rotate(-90 9 ${HT + PH / 2})">${esc(tpl(b.yLabel, ctx, true))}</text>`;
    h += '</g></g>';
  });
  return h + '</g></svg>';
}
function diagramSVG(id, ctx){
  const d = DIAGRAMS[id]; if (!d) return '';
  const vals = {};
  d.slots.forEach(s => { vals[s] = ctx && hasOwn(ctx.scope, s) ? esc(fmtNum(ctx.scope[s], ctx.dec[s], true)) : (s === 'mu' ? null : '?'); });
  return d.svg(vals);
}

/* ---------- Question model ---------- */
const uid = () => 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// A question tagged for tests only: the test generator (tests and retakes) can use it, nothing a student practices with can
const qTest = q => !!q && q.use === 'test';
const qPrac = q => !!q && q.use !== 'test';
function normalizeQuestion(raw){
  const q = Object.assign({}, raw || {});
  if (q.use !== 'test') delete q.use;
  q.id = q.id ? String(q.id) : uid();
  if (!TYPES.includes(q.type)) q.type = 'numerical';
  q.title = q.title ?? 'Untitled question'; q.topic = q.topic ?? 'General'; q.stem = q.stem ?? '';
  q.points = q.points === '' || q.points == null ? 1 : q.points;
  q.vars = Array.isArray(q.vars) ? q.vars : [];
  q.constraint = q.constraint ?? ''; q.explanation = q.explanation ?? '';
  q.rubric = Array.isArray(q.rubric) ? q.rubric : [];
  q.image = Object.assign({mode:'', src:'', caption:'', size:'medium', template:'inclined-plane'}, q.image || {});
  if (!q.image.mode) q.image.mode = q.image.src ? 'upload' : 'none';
  q.boxes = Object.assign({mode:'default', list:[]}, q.boxes || {});
  q.boxes.list = (q.boxes.list || []).map(normBox);
  if (Array.isArray(q.parts)) q.parts.forEach(p => { if (p && p.space && typeof p.space === "object" && Array.isArray(p.space.list)) p.space.list = p.space.list.map(normBox); });
  q.fillPage = !!q.fillPage;
  q.level = LEVELS.includes(q.level) ? q.level : '';
  q.standards = q.standards ?? '';
  q.image.graph = Object.assign({xLabel:'time (s)', yLabel:'velocity (m/s)', points:'', xMax:'', yMax:'', dots:true, blank:false}, q.image.graph || {});
  if (q.data && typeof q.data === 'object') q.data = dataDefaults(q.data); else delete q.data;
  if ('boxKey' in q){ const bk = boxKeyClean(q.boxKey); if (bk) q.boxKey = bk; else delete q.boxKey; } // answer key text for each work box (never added when missing)
  ensureTypeFields(q);
  return q;
}
function ensureTypeFields(q){
  if (q.type === 'numerical' && !Array.isArray(q.parts)) q.parts = [{label:'a', prompt:'', expr:'', tol:2, tolType:'%', units:'', decimals:2, roundMode:'dec', points:''}];
  if (q.type === 'numerical') q.parts.forEach(p => { if (!p || typeof p !== 'object') return; // part kinds: a calculation (no kind), a written answer, or a multiple choice
    if (p.kind === 'short'){ p.lines = Math.max(1, Math.min(20, Math.floor(+p.lines || 3))); if (p.model == null) p.model = ''; }
    else if (p.kind === 'choice'){ if (!Array.isArray(p.options) || !p.options.length) p.options = [{text:'', correct:true}, {text:'', correct:false}]; p.options = p.options.map(o => ({text:String((o && o.text) ?? ''), correct:!!(o && o.correct)})); }
    else delete p.kind; });
  if (q.type === 'multiple-choice'){
    if (!Array.isArray(q.options)) q.options = [{text:'',correct:true},{text:'',correct:false},{text:'',correct:false},{text:'',correct:false}];
    if (q.shuffle == null) q.shuffle = true;
    if (q.cols == null) q.cols = 'auto';
  }
  if (q.type === 'multi-select'){
    if (!Array.isArray(q.options)) q.options = [{text:'',correct:true},{text:'',correct:true},{text:'',correct:false},{text:'',correct:false}];
    if (q.shuffle == null) q.shuffle = true;
    if (q.cols == null) q.cols = 'auto';
    if (q.scoring == null) q.scoring = 'partial';
  }
  if (q.type === 'short-answer'){ if (q.lines == null || q.lines === '') q.lines = 4; q.modelAnswer = q.modelAnswer ?? ''; }
  if (q.type === 'label-diagram'){ if (!Array.isArray(q.labels)) q.labels = [{term:'',x:25,y:30},{term:'',x:60,y:30},{term:'',x:45,y:70}]; if (q.labelBank == null) q.labelBank = true; }
  if (q.type === 'true-false'){ if (typeof q.answer !== 'boolean') q.answer = q.answer === 'false' ? false : true; if (q.explainFalse == null) q.explainFalse = false; }
  if (q.type === 'ranking'){ if (!Array.isArray(q.items)) q.items = [{text:'',value:''},{text:'',value:''},{text:'',value:''}]; q.order = q.order || 'desc'; q.criterion = q.criterion ?? ''; }
  if (q.type === 'matching'){ if (!Array.isArray(q.pairs)) q.pairs = [{left:'',right:''},{left:'',right:''},{left:'',right:''}]; q.distractors = q.distractors ?? ''; q.leftTitle = q.leftTitle ?? 'Term'; q.rightTitle = q.rightTitle ?? 'Match'; }
  if (q.type === 'fill-blank'){ if (q.wordBank == null) q.wordBank = false; q.extraWords = q.extraWords ?? ''; }
  return q;
}
// Question total: for multi-part numerical questions where every part has points, the sum of the parts.
function questionPoints(q){
  if (q.type === 'numerical' && Array.isArray(q.parts) && q.parts.length && q.parts.every(p => p.points !== '' && p.points != null && isFinite(+p.points)))
    return q.parts.reduce((a, p) => a + (+p.points), 0);
  return +q.points || 0;
}
// Names used anywhere in the question (for auto-detecting variables).
function usedNames(q){
  const names = new Set();
  const scanText = t => { String(t ?? '').replace(/\{(?!=)\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}/g, (_, n) => { names.add(n); return ''; }); String(t ?? '').replace(/\{=\s*([^{}]+?)\s*\}/g, (_, ex) => { Expr.identifiers(ex.replace(/:\s*\d+$/, '')).forEach(n => names.add(n)); return ''; }); };
  const scanExpr = e => Expr.identifiers(e).forEach(n => names.add(n));
  scanText(q.modelAnswer); (q.labels || []).forEach(l => scanText(l.term));
  if (q.image && q.image.mode === 'bars') String((q.image.bars || {}).spec || '').split('\n').forEach(l => { const k = l.indexOf(':'); if (k > 0 && !/^\s*\[/.test(l)) try { scanExpr(l.slice(k + 1)); } catch {} scanText(l); });
  if (q.image && q.image.mode === 'graph') String((q.image.graph || {}).points || '').split('\n').forEach(l => l.split(/[,;]/).forEach(e => { if (e.trim()) try { scanExpr(e); } catch {} }));
  if (q.image && q.image.mode === 'drawing'){ const d = drawingFor(q.image); ((d || {}).els || []).forEach(e => { ['text', 'label', 'cxl', 'cyl', 'xl', 'yl'].forEach(k => e[k] && scanText(e[k])); ['lenExpr', 'angExpr', 'ampExpr', 'fExpr'].forEach(k => { if (String(e[k] || '').trim()) try { scanExpr(String(e[k]).replace(/[{}]/g, '')); } catch {} }); }); }
  scanText(q.stem); scanText(q.explanation); scanText(q.image && q.image.caption); scanText(q.criterion); scanText(q.distractors); scanText(q.extraWords);
  (q.parts || []).forEach(p => { scanText(p.prompt); if (p.kind === 'short') scanText(p.model); else if (p.kind === 'choice') (p.options || []).forEach(o => scanText(o.text)); else scanExpr(p.expr); });
  (q.options || []).forEach(o => scanText(o.text));
  (q.items || []).forEach(it => { scanText(it.text); if (String(it.value ?? '').trim()) scanExpr(it.value); });
  (q.pairs || []).forEach(p => { scanText(p.left); scanText(p.right); });
  (q.rubric || []).forEach(s => scanText(s.text));
  boxKeyTexts(q.boxKey).forEach(scanText);
  if (String(q.constraint || '').trim()) scanExpr(q.constraint);
  if (String(q.answerRule || '').trim()) try { scanExpr(q.answerRule); } catch {}
  (q.options || []).forEach(o => { if (String(o.correctIf || '').trim()) try { scanExpr(o.correctIf); } catch {} });
  if (q.type !== 'label-diagram' && q.image && q.image.mode === 'template' && DIAGRAMS[q.image.template]) DIAGRAMS[q.image.template].slots.filter(s => s !== 'mu' || (q.vars || []).some(v => v.name === 'mu')).forEach(s => names.add(s));
  const dn = q.type === 'numerical' && q.data && q.data.on ? dataNames(q) : null;
  if (dn) try { Expr.identifiers(q.data.y || '').forEach(n => names.add(n)); ['xStart', 'xStep'].forEach(k => { if (typeof q.data[k] === 'string' && q.data[k].trim() && !isFinite(+q.data[k])) Expr.identifiers(q.data[k]).forEach(n => names.add(n)); }); } catch {}
  return [...names].filter(n => !/^ans_/.test(n) && !(dn && dn.has(n)));
}

// A multiple-choice question with q.choices set shows that many choices; the wrong ones after that are spares. A wrong choice is
// skipped when, with this version's numbers, it reads the same as the answer or an earlier choice, is within 2% of the answer,
// or its formula can't be worked out (—); the next spare takes its place. Choices made from common mistakes rely on this.
function mcSpares(o2, n){
  const right = o2.filter(o => o.correct), seen = new Set(right.map(o => o.plain.trim())), rv = right.map(o => parseNum(o.plain)).filter(isFinite), keep = new Set(right);
  let room = n - right.length;
  for (const o of o2){ if (o.correct || room <= 0) continue; const t = o.plain.trim(), x = parseNum(t);
    if (!t || seen.has(t) || (o.calc && (/—|NaN|Infinity/.test(t) || !isFinite(x)))) continue;
    if (o.calc && rv.some(c => Math.abs(x - c) <= 0.02 * Math.max(Math.abs(x), Math.abs(c)) || (x === 0 && c !== 0))) continue; // a choice that rounds to 0 gives itself away
    seen.add(t); keep.add(o); room--; }
  return o2.filter(o => keep.has(o));
}
function instantiate(q, rng, cfg, opts){
  cfg = cfg || {}; opts = opts || {};
  const G = gOf(cfg); Expr.setG(G);
  const M0 = opts.modified ? (opts.modified === true ? defaultMod() : opts.modified) : null;
  const L = levelOf(cfg);
  const M = M0 || L ? Object.assign({}, L ? {reduce:L.reduce, wordBank:L.wordBank, space:L.space} : {}, M0 ? Object.fromEntries(Object.entries(M0).filter(([, v]) => v !== false)) : {}) : null;
  const mod = !!M0;
  const errors = [], warnings = [];
  for (const v of q.vars || []){
    if (!v.name) continue;
    if (!VAR_NAME_RE.test(v.name)) errors.push(`Variable name "${v.name}" is not valid (letters, digits, _ only)`);
    else if (isWordVar(v)){ if (!wordList(v).length) errors.push(`Variable ${v.name}: add at least one word`); }
    else if (v.min === '' || !isFinite(+v.min)) errors.push(`Variable ${v.name}: min is not a number`);
  }
  const roll = rollScope(q, rng, opts.used);
  if (roll.err) errors.push(roll.err);
  if (roll.warn) warnings.push(roll.warn);
  const scope = roll.scope, dec = roll.dec, fmt = Object.create(null);
  Object.defineProperty(scope, '__g', {value:G, enumerable:false, writable:true, configurable:true});
  Object.keys(roll.words || {}).forEach(n => { const w = roll.words[n]; fmt[n] = () => w; });
  const ctx = {scope, dec, fmt, errors};
  const inst = {g:G, q, id:q.id, type:q.type, title:q.title, topic:q.topic, level:heatOf(q), standards:q.standards || '', points:questionPoints(q), errors, warnings, modified:mod, constraintWarn:!!roll.warn,
    vars:(q.vars||[]).filter(v => hasOwn(scope, v.name)).map(v => ({name:v.name, value:scope[v.name], d:dec[v.name], unit:isWordVar(v) ? '' : v.unit || '', word:roll.words && hasOwn(roll.words, v.name) ? roll.words[v.name] : undefined, sym:typeof v.sym === 'string' && v.sym ? v.sym : undefined})), fillPage:!!q.fillPage};
  if (q.type === 'numerical' && q.data && q.data.on) inst.data = dataGen(q, rng, scope, dec, errors); // lab data: a fresh table for this version
  if (q.type === 'numerical'){
    inst.parts = (q.parts || []).map((p, i) => {
      const label = String(p.label || String.fromCharCode(97 + i)).trim();
      if (p.kind === 'short' || p.kind === 'choice') return {label, label0:label, kind:p.kind, value:NaN, d:null, roundMode:'dec', units:'', tol:0, tolType:'%', points:p.points === '' || p.points == null ? '' : +p.points, raw:p, subst:''};
      let value = NaN;
      try { value = Expr.evaluate(p.expr, scope); if (!isFinite(value)) errors.push(`Part ${label}: result is not a finite number (check for division by zero or sqrt of a negative)`); }
      catch (e){ errors.push(`Part ${label}: ${e.message}`); }
      const d = p.decimals === '' || p.decimals == null ? null : +p.decimals;
      const part = {label, label0:label, kind:'calc', value, d, roundMode:p.roundMode === 'sig' ? 'sig' : 'dec', units:p.units || '', tol:p.tol, tolType:p.tolType || '%', points:p.points === '' || p.points == null ? '' : +p.points, raw:p};
      part.subst = Expr.substitute(p.expr, scope);
      scope['ans_' + label] = value; dec['ans_' + label] = d; fmt['ans_' + label] = plain => fmtPart(part, plain);
      return part;
    });
    inst.parts.forEach(p => { p.promptHtml = tpl(p.raw.prompt, ctx);
      if (p.kind === 'short'){ p.model = String(p.raw.model || '').trim() ? tpl(p.raw.model, ctx) : ''; p.lines = Math.max(1, Math.min(20, Math.floor(+p.raw.lines || 3))); p.display = p.model; p.plain = p.model.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }
      else if (p.kind === 'choice'){
        p.options = (p.raw.options || []).filter(o => String(o.text ?? '').trim() !== '').map((o, j) => ({letter:String.fromCharCode(65 + j), html:tpl(o.text, ctx), correct:!!o.correct}));
        p.options.forEach(o => { o.plain = o.html.replace(/<[^>]+>/g, '').trim(); });
        p.display = p.plain = p.options.filter(o => o.correct).map(o => o.letter).join('');
        if (p.options.length < 2) errors.push(`Part ${p.label}: add at least two choices`); else if (!p.display) errors.push(`Part ${p.label}: mark the right choice`);
      }
      else { p.display = fmtPart(p); p.plain = fmtPart(p, true); } });
    if (L){ const all = inst.parts.length; inst.allParts = inst.parts; inst.parts = inst.parts.filter(p => levelHas(p.raw.levels, L));
      if (inst.parts.length < all){ inst.parts.forEach((p, i) => { p.label = String.fromCharCode(97 + i); });
        if (inst.parts.length && inst.parts.every(p => p.points !== '')) inst.points = inst.parts.reduce((a, p) => a + p.points, 0); } }
    if (!inst.parts.length) errors.push('Add at least one answer part.');
    else if (inst.parts.every(p => /^[a-z]$/.test(p.label)) && inst.parts.some((p, i) => p.label !== String.fromCharCode(97 + i))) inst.parts.forEach((p, i) => { p.label = String.fromCharCode(97 + i); }); // parts deleted from the start or middle: print a, b, c
    if (inst.parts.length === 1 && /:\s*(<[^>]*>\s*)*$/.test(String(q.stem || ''))) warnings.push('The question ends with a colon but shows only one part now. Reword the question so it reads as one sentence.');
  }
  if (q.type === 'fill-blank'){
    const segs = String(q.stem || '').split(/\[\[([\s\S]+?)\]\]/);
    let html = '', keyHtml = ''; inst.blanks = [];
    segs.forEach((sg, i) => {
      if (i % 2 === 0){ const h = tpl(sg, ctx); html += h; keyHtml += h; }
      else { const ans = tpl(sg, ctx, true); inst.blanks.push(ans); const n = inst.blanks.length;
        html += `<span class="blank"></span>`;
        keyHtml += `<span class="blank filled"><span class="blank-n">${n}</span><span class="ans">${esc(ans)}</span></span>`; }
    });
    inst.stemHtml = html; inst.stemKeyHtml = keyHtml;
    if (!inst.blanks.length) errors.push('No blanks found. Wrap each answer in [[double brackets]].');
    if (q.wordBank || (M && M.wordBank)){
      const extra = String(q.extraWords || '').split(',').map(s => tpl(s.trim(), ctx, true)).filter(Boolean);
      inst.wordBank = shuffle([...new Set(inst.blanks.concat(extra))], rng);
    }
  } else {
    inst.stemHtml = tpl(q.stem, ctx);
  }
  if (q.type === 'multiple-choice' || q.type === 'multi-select'){
    const multi = q.type === 'multi-select';
    let o2 = (q.options || []).map((o, ri) => ({o, ri})).filter(({o}) => String(o.text ?? '').trim() !== '').map(({o, ri}) => ({ri, html:tpl(o.text, ctx), plain:tpl(o.text, ctx, true), correct:String(o.correctIf || '').trim() ? (() => { try { return !!Expr.evaluate(o.correctIf, scope); } catch (e){ errors.push(`Option “${String(o.text).slice(0, 20)}” rule: ${e.message}`); return false; } })() : !!o.correct, pin:!!o.pin, why:String(o.why || '').trim() ? tpl(o.why, ctx) : '', mk:String(o.mk || '').trim(), calc:/\{=/.test(String(o.text))}));
    if (!multi && +q.choices >= 2) o2 = mcSpares(o2, +q.choices);
    if (!o2.some(o => o.correct)) errors.push('No option is marked correct.');
    if (o2.length < 2) errors.push('Add at least two options.');
    if (new Set(o2.map(o => o.plain.trim())).size < o2.length) warnings.push('Two options look identical for this roll of the variables.');
    if (M && M.reduce && o2.length > 3){ // modified version: the correct answer(s) plus two distractors
      const correct = o2.filter(o => o.correct).slice(0, multi ? 99 : 1);
      const keep = new Set(correct.concat(shuffle(o2.filter(o => !o.correct && !o.pin), rng).slice(0, multi ? 2 : 3 - correct.length)));
      o2 = o2.filter(o => keep.has(o));
    } else if (L && L.four && !multi && o2.length > 4){ // AP courses: the answer and three distractors, A to D
      const c = o2.find(o => o.correct), keep = new Set([c].concat(o2.filter(o => !o.correct && o.pin), shuffle(o2.filter(o => !o.correct && !o.pin), rng)).slice(0, 4));
      o2 = o2.filter(o => keep.has(o));
    }
    if (q.shuffle !== false && cfg.shuffleOptions !== false) o2 = shufflePinned(o2, rng);
    inst.options = o2.map((o, i) => Object.assign(o, {letter:LETTERS[i]}));
    const cols = String(q.cols ?? 'auto');
    inst.multi = multi; if (multi) inst.scoring = q.scoring || 'partial'; inst.explainChoice = !!q.explainChoice;
    inst.twoCol = !(M && M.oneCol) && (cols === '2' || (cols === 'auto' && o2.length >= 4 && o2.every(o => o.plain.length <= 26)));
  }
  if (q.type === 'short-answer'){ inst.lines = Math.max(1, Math.min(30, Math.round(+q.lines || 4))) + (M && M.space ? 2 : 0); inst.model = String(q.modelAnswer || '').trim() ? tpl(q.modelAnswer, ctx) : ''; }
  if (q.type === 'label-diagram'){
    const flipPins = !!(q.image && q.image.mirror && (q.image.mode === 'drawing' || q.image.mode === 'template')); // a mirrored picture takes its numbered pins with it
    inst.labels = (q.labels || []).filter(l => String(l.term ?? '').trim()).map((l, i) => ({n:i + 1, term:tpl(l.term, ctx, true), x:(x => flipPins ? 100 - x : x)(Math.max(0, Math.min(100, +l.x || 0))), y:Math.max(0, Math.min(100, +l.y || 0))}));
    if (!inst.labels.length) errors.push('Add at least one label.');
    if (!q.image || q.image.mode === 'none' || ((q.image.mode === 'upload' || q.image.mode === 'url') && !q.image.src)) errors.push('Choose an image or diagram to label.');
    if (q.labelBank || (M && M.wordBank)) inst.labelBank = shuffle(inst.labels.map(l => l.term), rng);
  }
  if (q.type === 'true-false'){ inst.answer = q.answer !== false && q.answer !== 'false'; inst.explainFalse = !!q.explainFalse;
    if (String(q.answerRule || '').trim()){ try { inst.answer = !!Expr.evaluate(q.answerRule, scope); } catch (e){ errors.push(`Answer rule: ${e.message}`); } } }
  if (q.type === 'ranking'){
    const items = (q.items || []).filter(it => String(it.text ?? '').trim() !== '').map((it, i) => {
      let value = null;
      if (it.value != null && String(it.value).trim() !== ''){ try { value = Expr.evaluate(it.value, scope); } catch (e){ errors.push(`Ranking item ${i+1} value: ${e.message}`); } }
      return {html:tpl(it.text, ctx), plain:tpl(it.text, ctx, true), value, idx:i};
    });
    const byValue = q.order !== 'listed' && items.length > 0 && items.every(it => it.value != null && isFinite(it.value));
    const correct = items.slice();
    if (byValue) correct.sort((a, b) => q.order === 'asc' ? a.value - b.value : b.value - a.value);
    const shown = shuffle(items, rng).map((it, i) => Object.assign({}, it, {letter:LETTERS[i]}));
    const letterOf = new Map(shown.map(s => [s.idx, s.letter]));
    let key = '';
    correct.forEach((it, i) => {
      if (i){ const p = correct[i-1]; const tie = byValue && Math.abs(it.value - p.value) <= 1e-9 * Math.max(1, Math.abs(it.value));
        key += tie ? ' = ' : byValue ? (q.order === 'asc' ? ' < ' : ' > ') : ', '; }
      key += letterOf.get(it.idx);
    });
    if (byValue && key.includes('=')) warnings.push('Two items tie for this roll; the key shows them with "=".');
    if (items.length < 2) errors.push('Add at least two items to rank.');
    inst.items = shown; inst.rankKey = key; inst.criterion = tpl(q.criterion, ctx);
    inst.rankEnds = q.order === 'asc' ? ['Least','Greatest'] : q.order === 'listed' ? ['First','Last'] : ['Greatest','Least'];
  }
  if (q.type === 'matching'){
    const pairs = (q.pairs || []).filter(p => String(p.left ?? '').trim() !== '' || String(p.right ?? '').trim() !== '').map((p, i) => ({left:tpl(p.left, ctx), right:tpl(p.right, ctx), rightPlain:tpl(p.right, ctx, true), idx:i, hasLeft:String(p.left ?? '').trim() !== ''}));
    const extras = String(q.distractors || '').split('\n').map(s => s.trim()).filter(Boolean).map(t => ({html:tpl(t, ctx), plain:tpl(t, ctx, true), idx:-1}));
    const rights = shuffle(pairs.filter(p => String(p.rightPlain).trim()).map(p => ({html:p.right, plain:p.rightPlain, idx:p.hasLeft ? p.idx : -1})).concat(extras), rng).map((r, i) => Object.assign(r, {letter:LETTERS[i]}));
    const withLeft = pairs.filter(p => p.hasLeft);
    const lefts = q.shuffleLeft ? shuffle(withLeft, rng) : withLeft;
    inst.left = lefts.map((p, i) => ({html:p.left, n:i+1, ans:(rights.find(r => r.idx === p.idx) || {}).letter}));
    inst.right = rights; inst.leftTitle = q.leftTitle || 'Term'; inst.rightTitle = q.rightTitle || 'Match';
    if (withLeft.length < 2) errors.push('Add at least two pairs.');
  }
  inst.rubric = (q.rubric || []).filter(s => String(s.text ?? '').trim() !== '').map(s => ({html:tpl(s.text, ctx), pts:s.pts === '' || s.pts == null ? '' : +s.pts}));
  inst.explanation = String(q.explanation || '').trim() ? tpl(q.explanation, ctx) : '';
  inst.hint = lvHints(L, cfg) && String(q.hint || '').trim() ? tpl(q.hint, ctx) : '';
  inst.hintText = String(q.hint || '').trim() ? tpl(q.hint, ctx) : '';
  const rsum = inst.rubric.reduce((a, s) => a + (+s.pts || 0), 0);
  if (inst.rubric.length && rsum && Math.abs(rsum - inst.points) > 1e-9) warnings.push(`Rubric steps add to ${rsum} pts but the question is worth ${inst.points}.`);
  const im = q.image || {};
  if (im.mode === 'graph') inst.image = {svg:graphSVG(im.graph, ctx), caption:tpl(im.caption, ctx), size:im.size || 'medium'};
  else if (im.mode === 'bars' && String((im.bars || {}).spec || '').trim()){ const sv = barsSVG(im.bars, ctx, false), sk = barsSVG(im.bars, Object.assign({}, ctx, {errors:null}), true); inst.image = sv ? {svg:sv, svgKey:sk !== sv ? sk : undefined, caption:tpl(im.caption, ctx), size:im.size || 'medium'} : null; }
  else if (im.mode === 'template' && DIAGRAMS[im.template]) inst.image = {svg:diagramSVG(im.template, ctx), caption:tpl(im.caption, ctx), size:im.size || 'medium'};
  else if (im.mode === 'drawing' && drawingFor(im)){ const d = drawingFor(im); const dctx = Object.assign({}, ctx, {level:L}); inst.image = {svg:drawingSVG(d, dctx, 'exam'), svgKey:drawingSVG(d, dctx, 'key'), caption:tpl(im.caption, ctx), size:im.size || 'medium'}; }
  else if ((im.mode === 'upload' || im.mode === 'url') && im.src) inst.image = {src:im.src, caption:tpl(im.caption, ctx), size:im.size || 'medium'};
  else inst.image = null;
  // Only pictures of a situation flip; a graph or a bar chart keeps its axes (time still runs left to right)
  if (inst.image && im.mirror && (im.mode === 'drawing' || im.mode === 'template') && typeof drawFlipSVG === 'function'){ if (inst.image.svg) inst.image.svg = drawFlipSVG(inst.image.svg); if (inst.image.svgKey) inst.image.svgKey = drawFlipSVG(inst.image.svgKey); }
  if (inst.image){ inst.image.w = Math.max(0, Math.min(100, +im.w || 0)); inst.image.text = figObj(im.text) ? im.text : null; inst.image.capx = figObj(im.capx) ? im.capx : null; }
  const bm = q.boxes || {};
  const W = cfg.wspace && cfg.wspace.mode === 'blank' ? cfg.wspace : null; // the exam's default: blank space instead of boxes (it also replaces a level's step-by-step or open boxes)
  let list = bm.mode === 'custom' ? bm.list : bm.mode === 'none' || bm.mode === 'blank' ? [] : q.type === 'numerical' ? (W ? [] : cfg.boxes || BOX_PRESETS.guess.list()) : [];
  if (L && !W && q.type === 'numerical' && ['default', 'parts'].includes(bm.mode || 'default')){ if (L.scaffold) list = BOX_PRESETS.scaffold.list(); else if (L.open) list = BOX_PRESETS.single.list(); }
  const grow = h => M && M.space && typeof h === 'number' ? Math.min(9, h + 1) : h; // Extra work space: one more inch
  const blank = {q:null, p:null, x:M && M.space ? 1 : 0}; // blank work space: inches, 'half' or 'rest' (the question's, and each part's)
  if (bm.mode === 'blank') blank.q = blankSize(bm);
  else if ((bm.mode || 'default') === 'default' && W && (q.type === 'numerical' || W.all)) blank.q = blankSize(W);
  list = (list || []).map(normBox);
  if (M && M.space) list = list.map(b => Object.assign({}, b, {height:b.height === 'compact' ? 'standard' : b.height === 'standard' ? 'large' : b.height}));
  inst.boxes = list; inst.partBoxes = null;
  if (q.type === 'numerical' && bm.mode === 'parts'){ // each part gets its own work space
    const growB = l => M && M.space ? l.map(b => Object.assign({}, b, {height:b.height === 'compact' ? 'standard' : b.height === 'standard' ? 'large' : b.height})) : l;
    inst.partBoxes = inst.parts.map(p => { const sp = p.raw.space || {}; return !sp.mode || sp.mode === 'default' ? (p.kind === 'calc' ? list : []) : growB(partSpace(sp)); });
    blank.p = inst.parts.map(p => { const sp = p.raw.space || {}; const d = !sp.mode || sp.mode === 'default'; return sp.mode === 'blank' ? blankSize(sp) : d && W && p.kind === 'calc' ? blankSize(W) : null; });
    inst.boxes = [];
  }
  else if (blank.q != null && blank.q !== 'rest' && (bm.mode || 'default') === 'default' && q.type === 'numerical' && splitParts(inst, cfg)){ blank.p = inst.parts.map(p => p.kind === 'calc' ? blank.q : null); blank.q = null; } // like boxes: after each calculation
  // a class period's tweak of a question uses the boxes (and box points) set for the question it stands in for, unless it has its own
  const beK = slotBoxKey(q, cfg, opts), be = beK ? cfg.boxEdit[beK] : null; if (beK) inst.beKey = beK;
  if (be && typeof be === 'object'){ // boxes added, removed or renamed on the test preview, for this test only
    const fit = l => (Array.isArray(l) ? l : []).map(normBox).map(b => M && M.space ? Object.assign({}, b, {height:b.height === 'compact' ? 'standard' : b.height === 'standard' ? 'large' : b.height}) : b);
    const multi = q.type === 'numerical' && inst.parts && inst.parts.length;
    const split = multi && splitParts(inst, cfg);
    if (multi && !inst.partBoxes && split && inst.parts.some((p, i) => be['p' + i])){ inst.partBoxes = inst.parts.map(p => p.kind === 'calc' ? inst.boxes : []); inst.boxes = []; }
    if (inst.partBoxes) inst.partBoxes = inst.partBoxes.map((l, i) => be['p' + i] ? fit(be['p' + i]) : l);
    else if (be.q) inst.boxes = fit(be.q);
  }
  if (blank.p && blank.p.includes('rest')){ blank.p = blank.p.map(h => h === 'rest' ? null : h); blank.q = 'rest'; } // a part can't have the rest of the page: the question gets it
  if (inst.boxes.length) blank.q = null; // boxes added on the paper replace the blank space
  if (blank.p && inst.partBoxes) blank.p = blank.p.map((h, i) => (inst.partBoxes[i] || []).length ? null : h);
  blank.q = grow(blank.q); if (blank.p) blank.p = blank.p.map(grow);
  inst.blank = blank;
  if (blank.q === 'rest') inst.fillPage = true;
  inst.boxRubric = boxRubricOf(inst, cfg);
  inst.boxKeyIn = boxKeyIn(q, cfg, ctx, warnings); // answer key text the teacher typed for each box, with this version's numbers
  if (im.mode === 'drawing' && drawingFor(im)) inst.keyForces = keyForcesOf(drawingFor(im), Object.assign({}, ctx, {level:L, errors:null}), !!im.mirror);
  return inst;
}
// Which saved box edits a question uses on this test: its own, else (a period's tweak) its slot's when the two have the same shape
function slotBoxKey(q, cfg, opts){
  const m = cfg && cfg.boxEdit; if (!m || typeof m !== 'object') return '';
  if (m[q.id] && typeof m[q.id] === 'object') return q.id;
  const sq = opts && opts.slotQ; if (!sq || sq.id === q.id || !m[sq.id] || typeof m[sq.id] !== 'object' || sq.type !== q.type) return '';
  return (q.parts || []).length === (sq.parts || []).length ? sq.id : '';
}
// Work boxes go under each part when the Style says so, or when a question mixes calculations with written or choice parts
function splitParts(inst, cfg){ return inst.type === 'numerical' && Array.isArray(inst.parts) && inst.parts.length > 1 && (((cfg || {}).layout || {}).multipart === 'split' || inst.parts.some(p => p.kind && p.kind !== 'calc')); }
// Work boxes with points: the question is worth their total, and they are its rubric (one step per box, in the order they print)
function boxRowsOf(inst, cfg){ // every work box as it prints: k = which set and which box ('q.0', 'p1.2'), pi = its part (or -1)
  const rows = [], parts = inst.type === 'numerical' && inst.parts ? inst.parts : [];
  const split = splitParts(inst, cfg);
  const add = (list, k, pre, pi) => (list || []).forEach((b, j) => rows.push({k:k + '.' + j, pi, html:(pre ? esc(pre) + ' ' : '') + esc(b.label || BOX_KINDS[b.kind] || 'Box'), text:(pre ? pre + ' ' : '') + (b.label || BOX_KINDS[b.kind] || 'Box'), pts:b.pts}));
  if (inst.partBoxes) inst.partBoxes.forEach((l, i) => add(l, 'p' + i, parts.length > 1 ? `(${parts[i].label})` : '', i));
  else if (split) parts.forEach((p, i) => add(p.kind === 'calc' ? inst.boxes : [], 'p' + i, `(${p.label})`, i));
  else add(inst.boxes, 'q', '', -1);
  return rows;
}
function boxRubricOf(inst, cfg){
  const rows = boxRowsOf(inst, cfg), parts = inst.type === 'numerical' && inst.parts ? inst.parts : [];
  if (!rows.some(r => r.pts != null)) return null;
  const steps = rows.map(r => ({k:r.k, pi:r.pi, html:r.html, pts:r.pts != null ? r.pts : 0}));
  const total = Math.round(steps.reduce((a, r) => a + r.pts, 0) * 100) / 100;
  return {steps, total, byPart:rows.some(r => r.pi >= 0) ? parts.map((p, i) => Math.round(steps.filter(r => r.pi === i).reduce((a, r) => a + r.pts, 0) * 100) / 100) : null};
}
/* Split a total over shares so the pieces add to the total exactly. A split that already lands on half points stays as it is
   (equal parts stay equal: 5 over two parts is 2.5 + 2.5). Otherwise whole points where every share gets at least one,
   then half points, then quarters; when there are more shares than quarter points, hundredths (2 over ten steps is 0.2 each).
   Largest remainder, so a question of 5 over three parts reads 2 + 2 + 1, never 1.67 + 1.67 + 1.67. No piece is 0 unless its share is 0. */
function ptsRound(total, w){
  const n = (w || []).length, T = +total || 0; if (!n) return [];
  const ww = w.map(x => isFinite(+x) && +x > 0 ? +x : 0), W = ww.reduce((a, x) => a + x, 0), raw = ww.map(x => W > 0 ? T * x / W : T / n);
  const on = (x, u) => Math.abs(x / u - Math.round(x / u)) < 1e-9, pos = raw.filter(x => x > 0).length;
  if (raw.every(x => on(x, 0.5))) return raw.map(x => Math.round(x * 100) / 100);
  const split = u => { const U = Math.round(T / u), base = raw.map(x => Math.floor(x / u + 1e-9));
    let left = U - base.reduce((a, x) => a + x, 0);
    raw.map((x, i) => [x / u - base[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0){ base[i]++; left--; } });
    for (let k = 0; k < n; k++){ const z = base.findIndex((x, i) => x === 0 && raw[i] > 0); if (z < 0) break; const m = base.indexOf(Math.max(...base)); if (base[m] < 2) break; base[m]--; base[z]++; }
    return base.map(x => Math.round(x * u * 100) / 100); };
  const u = [1, 0.5, 0.25].find(u => on(T, u) && Math.round(T / u) >= pos && raw.every(x => x >= 0.75 * u || x === 0)) || [0.5, 0.25, 0.01].find(u => on(T, u) && Math.round(T / u) >= pos) || 0.01;
  const out = split(u), fair = o => ww.every((x, i) => ww.every((y, j) => x !== y || o[i] === o[j]));
  // equal parts get equal points: when whole points can't do that and half points can, use half points (2.4 + 1.2 + 2.4 reads 2.5 + 1 + 2.5)
  if (u === 1 && !fair(out) && on(T, 0.5)){ const h = split(0.5); if (fair(h)) return h; }
  return out;
}
/* Tests saved before points were rounded (cfg.ptsR === 0, set once when PhysGen updates) keep the exact shares they were printed
   and graded with (2.4 + 1.2 + 2.4), so their saved grades score the same. */
function ptsFit(old, total, w){
  if (!old) return ptsRound(total, w);
  const ww = w.map(x => +x || 0), W = ww.reduce((a, x) => a + x, 0);
  return ww.map(x => Math.round((W > 0 ? x * total / W : total / ww.length) * 100) / 100);
}
/* The key a question's points on this test are kept under: for a class period's tweak, the question it stands in for (its slot),
   so every period of a course gives that question the same points. Older tests kept points typed on a tweak under its own id.
   A course level's own version of a question (Regular vs Honors) keeps its own points, falling back to the test's question. */
const ptsKey = inst => inst.slotId || inst.id;
function ptsQOf(cfg, inst){
  const m = cfg && cfg.ptsQ; if (!m) return null;
  const v = m[ptsKey(inst)] ?? m[inst.id] ?? (inst.srcId ? m[inst.srcId] : undefined);
  return v !== '' && v != null && isFinite(+v) && +v >= 0 ? Math.round(+v * 100) / 100 : null;
}
// A question's points set for this test: box points win, then points typed on the preview, then the section's points. Its parts show their share.
// A class period's tweak is worth what the question it stands in for is worth, so every period's test has the same points.
function ptsSet(inst, cfg, sec){
  if (cfg && cfg.ptsR === 0) inst.ptsOld = true;
  if (inst.slotPts != null && inst.slotPts > 0) inst.points = inst.slotPts;
  if (sec && sec.pts !== '' && sec.pts != null && +sec.pts > 0) inst.points = +sec.pts;
  const pq = ptsQOf(cfg, inst); if (pq != null) inst.points = pq;
  if (inst.boxRubric) inst.points = inst.boxRubric.total;
  if (inst.type !== 'numerical' || !inst.parts || !inst.parts.length) return inst;
  if (inst.boxRubric && inst.boxRubric.byPart){ inst.parts.forEach((p, i) => { p.points = inst.boxRubric.byPart[i]; }); return inst; }
  const sum = inst.parts.reduce((a, p) => a + (p.points === '' ? 0 : +p.points), 0);
  if (inst.parts.every(p => p.points !== '') && sum > 0 && Math.abs(sum - inst.points) > 1e-9){ const sh = ptsFit(inst.ptsOld, inst.points, inst.parts.map(p => +p.points)); inst.parts.forEach((p, i) => { p.points = sh[i]; }); }
  return inst;
}

function tolText(p, plain){
  const t = +p.tol; if (!(t > 0)) return '';
  return p.tolType === 'abs' ? ` (±${t}${p.units ? ' ' + (plain ? p.units : esc(p.units)) : ''})` : ` (±${t}%)`;
}
function keyAnswer(inst, plain){
  const E = plain ? (s => s) : esc;
  switch (inst.type){
    case 'numerical': return inst.parts.map(p => p.kind === 'short' ? (plain ? `${p.label}) ${p.plain || '(graded by hand)'}` : `${esc(p.label)}) ${p.model || '<i>graded by hand</i>'}`) : p.kind === 'choice' ? (plain ? `${p.label}) ${p.plain}` : `${esc(p.label)}) <b>${p.plain}</b>`) : plain ? `${p.label}) ${p.plain}${p.units ? ' ' + p.units : ''}${tolText(p, true)}` : `${esc(p.label)}) ${texWrap(`<b>${texQty(p.display)}</b>${p.units ? (p.units === '°' ? '<sup class="tx-deg">∘</sup>' : `<span class="tx-u">${texUnit(p.units)}</span>`) : ''}`)}${tolText(p)}`).join('<br>');
    case 'multiple-choice': return inst.options.filter(o => o.correct).map(o => plain ? `${o.letter} (${o.plain})` : `<b>${o.letter}</b> <span class="muted">${o.html}</span>`).join(plain ? '; ' : '<br>');
    case 'multi-select': { const c = inst.options.filter(o => o.correct); return plain ? c.map(o => o.letter).join(', ') : `<b>${c.map(o => o.letter).join(', ')}</b>`; }
    case 'short-answer': return inst.model ? (plain ? stripRich(inst.model.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '')) : inst.model) : (plain ? 'Teacher graded' : '<span class="muted">Teacher graded</span>');
    case 'label-diagram': return inst.labels.map(l => `${l.n}–${E(l.term)}`).join(', ');
    case 'true-false': return plain ? (inst.answer ? 'True' : 'False') : `<b>${inst.answer ? 'True' : 'False'}</b>`;
    case 'ranking': return plain ? inst.rankKey : `<b>${esc(inst.rankKey)}</b>`;
    case 'matching': return inst.left.map(l => `${l.n}–${l.ans || '?'}`).join(', ');
    case 'fill-blank': return inst.blanks.map((b, i) => `(${i+1}) ${E(b)}`).join(', ');
  }
  return '';
}

/* ---------- Exam generation ---------- */
function sectionMatches(sec, q){
  const types = sec.types || [];
  const topics = String(sec.topics || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const stds = String(sec.standards || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const qStd = String(q.standards || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  return (!types.length || types.includes(q.type)) && (!topics.length || topics.includes(String(q.topic || '').toLowerCase())) && (!stds.length || stds.some(s => qStd.includes(s)));
}
// A class level uses the version of each problem closest to its heat (mild, medium and spicy versions share q.family),
// or the version the teacher chose for that level on the preview. Questions are picked first, so every level gets the same problems.
// A pin can also name a different question altogether: that level of this test gets its own question in this spot.
function heatPickFor(q, LV, cfg, fams, excl, byId){
  if (!LV) return q;
  const fam = q.family ? fams.get(q.family) || [] : [], ok = x => x && !x.retired && !excl.has(x.id) && levelHas(x.courseLevels, LV);
  const pin = ((cfg.heatPin || {})[LV.key] || {})[q.id];
  if (pin){ const x = pin === q.id ? q : fam.find(y => y.id === pin) || (byId && byId.get(pin)); if (x === q || ok(x)) return x; }
  if (!q.family || cfg.keepHeat) return q; // a study guide keeps the mild, medium and spicy problems it picked
  const t = LEVELS.indexOf(LV.heat); if (t < 0) return q;
  const rk = x => LEVELS.indexOf(x.level || 'medium');
  let best = q, bd = Math.abs(rk(q) - t);
  fam.forEach(x => { if (x === q || !ok(x)) return; const d = Math.abs(rk(x) - t); if (d < bd){ best = x; bd = d; } });
  return best;
}
function generateVersion(bank, cfg, letter, used, modified){
  const seed = String(cfg.seed ?? '');
  const sel = new Set(cfg.selected || []);
  const excl = new Set(cfg.exclude || []);
  const LV = levelOf(cfg);
  const pseed = LV && cfg.seedBase != null ? String(cfg.seedBase) : seed; // every level picks the same questions
  const PP = cfg.period ? (cfg.perPin || {})[cfg.period] || null : null; // the questions this class period gets in place of the test's own
  const fams = new Map(), byId = new Map(); if (LV || PP) bank.forEach(q => { byId.set(q.id, q); if (q.family){ if (!fams.has(q.family)) fams.set(q.family, []); fams.get(q.family).push(q); } });
  const onLv = q => levelHas(q.courseLevels, LV) && levelHas((cfg.lvOnly || {})[q.id], LV); // the question's own levels, and this test's choice
  const srcOf = new Map(), seenV = new Set(); // the version a level prints, and the question on the test it stands for
  const perPick = q => { const id = PP && PP[q.id], x = id && byId.get(id); return x && !x.retired && !excl.has(x.id) ? x : null; };
  const perSlot = new Map(); // a period's tweak → the test's own question (same course, so it is worth the same)
  const verOf = qs => !LV && !PP ? qs : qs.map(q => { const pp = perPick(q), v = pp || (LV ? heatPickFor(q, LV, cfg, fams, excl, byId) : q); if (v !== q) srcOf.set(v.id, q.id); if (pp && pp !== q) perSlot.set(pp.id, LV ? heatPickFor(q, LV, cfg, fams, excl, byId) : q); return v; }).filter(q => !seenV.has(q.id) && !!seenV.add(q.id));
  let pool = bank.filter(q => sel.has(q.id) && !excl.has(q.id));
  if (cfg.manualOrder){ const ix = new Map((cfg.selected || []).map((id, i) => [id, i])); pool = pool.slice().sort((a, b) => ix.get(a.id) - ix.get(b.id)); } // the teacher's own order
  const notes = [];
  const levelSum = sec => LEVELS.reduce((a, l) => a + Math.max(0, Math.floor(+((sec.levels || {})[l]) || 0)), 0);
  const assign = cfg.assign || {};
  const usedQ = new Set(), sections = [];
  const secs = (cfg.sections && cfg.sections.length) ? cfg.sections : [{id:'all', title:'', instructions:'', types:[], topics:'', count:0, shuffle:true}];
  const secIds = new Set(secs.map(s => s.id));
  const secOf = q => assign[q.id] && secIds.has(assign[q.id]) ? secs.find(s => s.id === assign[q.id]) : secs.find(s => sectionMatches(s, q));
  const target = +cfg.target > 0 ? +cfg.target : 0;
  if (target){
    const cand = pool.filter(q => secOf(q) || cfg.includeUnmatched !== false);
    const ptsOf = q => { const s = secOf(q); return s && s.pts !== '' && s.pts != null && +s.pts > 0 ? +s.pts : questionPoints(q); };
    const r = pickTarget(cand, target, ptsOf, cfg.samePick === false ? rngFor(pseed, letter, 'target') : rngFor(pseed, 'target'));
    pool = r.picked;
    if (r.sum !== target) notes.push(`No set of the selected questions adds to exactly ${fmtNum(target)} points; this version has ${fmtNum(r.sum)}. Select more questions or change point values.`);
  }
  const scfgFor = sec => secCfg(cfg, sec);
  const build = (sec, qs) => qs.map(q => {
    used[q.id] = used[q.id] || new Set();
    const rQ = +((cfg.rerolls || {})[letter + ':' + q.id]) || 0; // "new numbers" asked for on the preview
    const slotQ = perSlot.get(q.id) || null; // a class period's tweak: the question on the test it stands in for
    const inst = instantiate(q, rQ ? rngFor(seed, letter, 'q', q.id, 'r', rQ) : rngFor(seed, letter, 'q', q.id), scfgFor(sec), {used:used[q.id], modified, slotQ});
    if (srcOf.has(q.id)) inst.srcId = srcOf.get(q.id);
    if (slotQ){ inst.slotId = slotQ.id; inst.slotPts = questionPoints(slotQ); }
    return ptsSet(inst, cfg, sec);
  });
  for (const sec of secs){
    let qs = pool.filter(q => !usedQ.has(q.id) && (assign[q.id] && secIds.has(assign[q.id]) ? assign[q.id] === sec.id : sectionMatches(sec, q)));
    qs.forEach(q => usedQ.add(q.id));
    const cnt = Math.floor(+sec.count || 0);
    const pr0 = () => cfg.samePick === false ? rngFor(pseed, letter, 'pick', sec.id) : rngFor(pseed, 'pick', sec.id);
    if (!target && levelSum(sec) > 0){ // draw by heat level: mild / medium / spicy
      const pr = pr0(), picked = new Set();
      LEVELS.forEach(l => { const n = Math.max(0, Math.floor(+((sec.levels || {})[l]) || 0)); if (!n) return;
        const have = qs.filter(q => heatOf(q) === l);
        if (have.length < n) notes.push(`${sec.title || 'A section'} asks for ${n} ${LEVEL_LABEL[l].toLowerCase()} question${n === 1 ? '' : 's'} but only ${have.length} ${have.length === 1 ? 'is' : 'are'} available.`);
        shuffle(have, pr).slice(0, n).forEach(q => picked.add(q.id)); });
      qs = qs.filter(q => picked.has(q.id));
    } else if (!target && cnt > 0 && cnt < qs.length){
      const pr = cfg.samePick === false ? rngFor(pseed, letter, 'pick', sec.id) : rngFor(pseed, 'pick', sec.id);
      const picked = new Set(shuffle(qs, pr).slice(0, cnt).map(q => q.id));
      qs = qs.filter(q => picked.has(q.id));
    }
    if (sec.shuffle && !cfg.keepOrder) qs = shuffle(qs, rngFor(seed, letter, 'order', sec.id)); // "Keep my order" overrides every section
    qs = verOf(qs.filter(onLv)); // a question limited to other levels leaves this level's test; a level may print another version
    if (qs.length) sections.push({sec, items:build(sec, qs)});
  }
  const left = pool.filter(q => !usedQ.has(q.id) && onLv(q));
  if (left.length && cfg.includeUnmatched !== false){
    const sec = {id:'_other', title:'Additional questions', instructions:'', newPage:false};
    sections.push({sec, items:build(sec, verOf(left))});
  }
  let n = 1, total = 0; const errors = [];
  sections.forEach(s => s.items.forEach(it => { it.num = n++; total += it.points;
    it.errors.forEach(e => errors.push({num:it.num, id:it.id, title:it.title, msg:e}));
    if (it.constraintWarn) it.warnings.forEach(w => errors.push({num:it.num, id:it.id, title:it.title, msg:w, warn:true})); }));
  notes.forEach(m => errors.push({num:0, id:'', title:'Exam setup', msg:m, warn:true}));
  const modObj = modified ? (modified === true ? defaultMod() : modified) : null;
  return {letter, modified:!!modified, mod:modObj, sections, total, count:n-1, errors};
}
function modsOf(cfg){
  const seen = new Set(LETTERS.slice(0, 6).split(''));
  const list = Array.isArray(cfg.mods) ? cfg.mods : cfg.modifiedM ? [defaultMod()] : [];
  return list.filter(m => m && String(m.code || '').trim()).map(m => Object.assign({}, m, {code:String(m.code).trim().slice(0, 4).replace(/[^A-Za-z0-9]/g, '') || 'M'})).filter(m => { if (seen.has(m.code)) return false; seen.add(m.code); return true; });
}
// Pick questions whose points add to the target exactly (or as close as possible below it), in a seeded random order.
function pickTarget(pool, target, ptsOf, rng){
  const items = shuffle(pool, rng), T = Math.round(target * 2), w = items.map(q => Math.round(ptsOf(q) * 2));
  const from = new Int32Array(T + 1).fill(-2); from[0] = -1;
  items.forEach((q, i) => { if (w[i] <= 0) return; for (let s = T; s >= w[i]; s--) if (from[s] === -2 && from[s - w[i]] !== -2) from[s] = i; });
  let best = T; while (best > 0 && from[best] === -2) best--;
  const picked = new Set(); let s = best;
  while (s > 0){ const i = from[s]; picked.add(items[i].id); s -= w[i]; }
  return {picked:pool.filter(q => picked.has(q.id)), sum:best / 2};
}
// Edits made for one test only live in cfg.overrides and replace the bank's copy for that test.
function applyOverrides(bank, cfg){ const o = cfg && cfg.overrides; if (!o || typeof o !== 'object' || !Object.keys(o).length) return bank; return bank.map(q => o[q.id] ? normalizeQuestion(Object.assign({}, o[q.id], {id:q.id})) : q); }
// How many versions print: a class period may have its own count (cfg.perVer), up to 6
function verCount(cfg){ const p = cfg && cfg.period, own = p && cfg.perVer ? +cfg.perVer[p] : 0; return Math.max(1, Math.min(6, Math.floor(own || +(cfg && cfg.versions) || 1))); }
function generateAll(bank, cfg){
  if ((cfg.docType || 'test') !== 'test') bank = bank.filter(qPrac); // homework and review sheets are practice
  bank = applyOverrides(bank, cfg);
  const nv = verCount(cfg);
  const used = {}; // rolls already used per question, so versions get different numbers
  const out = Array.from({length:nv}, (_, i) => generateVersion(bank, cfg, LETTERS[i], used, false));
  modsOf(cfg).filter(m => m.on !== false).forEach(m => out.push(generateVersion(bank, cfg, m.code, used, m)));
  return out;
}

/* ---------- Rendering (HTML strings) ---------- */
const REF_BLOCKS = {
  constants:{title:'Constants', lines:[String.raw`g = 9.8\,\mathrm{m/s^2}`, String.raw`G = 6.67 \times 10^{-11}\,\mathrm{N\,m^2/kg^2}`, String.raw`k = 8.99 \times 10^{9}\,\mathrm{N\,m^2/C^2}`, String.raw`e = 1.60 \times 10^{-19}\,\mathrm{C}`, String.raw`c = 3.00 \times 10^{8}\,\mathrm{m/s}`, String.raw`v_{\text{sound}} \approx 343\,\mathrm{m/s}\ \text{(at 20 °C)}`]},
  kinematics:{title:'Kinematics', lines:[String.raw`v = v_0 + at`, String.raw`\Delta x = v_0 t + \frac{1}{2}at^2`, String.raw`v^2 = v_0^2 + 2a\,\Delta x`, String.raw`\Delta x = \frac{1}{2}(v_0 + v)\,t`, String.raw`v_x = v\cos\theta, \quad v_y = v\sin\theta`, String.raw`a = \frac{\Delta v}{\Delta t}`]},
  forces:{title:'Forces and Dynamics', lines:[String.raw`\Sigma F = ma`, String.raw`F_g = mg`, String.raw`f = \mu F_N`, String.raw`F_s = -kx`, String.raw`F_c = \frac{mv^2}{r}`, String.raw`F_\parallel = mg\sin\theta, \quad F_\perp = mg\cos\theta`]},
  energy:{title:'Work and Energy', lines:[String.raw`W = Fd\cos\theta`, String.raw`KE = \frac{1}{2}mv^2`, String.raw`PE_g = mgh`, String.raw`PE_s = \frac{1}{2}kx^2`, String.raw`P = \frac{W}{t}`, String.raw`KE_i + PE_i = KE_f + PE_f`]},
  momentum:{title:'Momentum', lines:[String.raw`p = mv`, String.raw`J = F\,\Delta t = \Delta p`, String.raw`m_1 v_1 + m_2 v_2 = m_1 v_1' + m_2 v_2'`, String.raw`\text{Stick together: } m_1 v_1 + m_2 v_2 = (m_1 + m_2)\,v'`]},
  circuits:{title:'DC Circuits and Waves', lines:[String.raw`V = IR`, String.raw`P = IV = I^2 R`, String.raw`I = \frac{Q}{t}`, String.raw`R_s = R_1 + R_2 + \cdots`, String.raw`\frac{1}{R_p} = \frac{1}{R_1} + \frac{1}{R_2} + \cdots`, String.raw`v = f\lambda, \quad T = \frac{1}{f}`]},
  team:{title:'Team Kinematics Sheet', lines:[String.raw`\Delta x = x_f - x_i`, String.raw`v_{\text{avg}} = \frac{\Delta x}{\Delta t}`, String.raw`v_f = v_i + a\,\Delta t`, String.raw`v_f^2 = v_i^2 + 2a\,\Delta x`, String.raw`\Delta x = v_i\,\Delta t + \frac{1}{2}a(\Delta t)^2`, String.raw`\Delta x = \frac{1}{2}(v_f + v_i)\,\Delta t`, String.raw`g = 9.81\,\mathrm{m/s^2}`, String.raw`\text{Free fall: } a = -9.81\,\mathrm{m/s^2} \ \text{(up is +)}`, String.raw`\Sigma F = ma, \quad F_g = mg, \quad F_f = \mu F_N`]},
  ap1:{title:'AP Physics 1 Equations', ap:true, lines:[String.raw`g = 9.8\,\mathrm{m/s^2}, \quad G = 6.67 \times 10^{-11}\,\mathrm{N\,m^2/kg^2}`, String.raw`v_x = v_{x0} + a_x t`, String.raw`x = x_0 + v_{x0} t + \frac{1}{2}a_x t^2`, String.raw`v_x^2 = v_{x0}^2 + 2a_x (x - x_0)`, String.raw`a = \frac{\Sigma F}{m}`, String.raw`\left|F_f\right| \le \mu \left|F_n\right|`, String.raw`a_c = \frac{v^2}{r}`, String.raw`F_g = \frac{G m_1 m_2}{r^2}`, String.raw`F_s = -k\,\Delta x`, String.raw`K = \frac{1}{2}mv^2`, String.raw`W = Fd\cos\theta`, String.raw`\Delta U_g = mg\,\Delta y`, String.raw`U_s = \frac{1}{2}k(\Delta x)^2`, String.raw`U_G = -\frac{G m_1 m_2}{r}`, String.raw`P = \frac{\Delta E}{\Delta t}`, String.raw`p = mv`, String.raw`J = F\,\Delta t = \Delta p`, String.raw`\tau = rF\sin\theta`, String.raw`\alpha = \frac{\tau_{\text{net}}}{I}`, String.raw`I = \Sigma m r^2`, String.raw`L = I\omega, \quad K = \frac{1}{2}I\omega^2`, String.raw`v = r\omega, \quad a_t = r\alpha`, String.raw`\omega = \omega_0 + \alpha t`, String.raw`\theta = \theta_0 + \omega_0 t + \frac{1}{2}\alpha t^2`, String.raw`T_s = 2\pi\sqrt{\frac{m}{k}}, \quad T_p = 2\pi\sqrt{\frac{\ell}{g}}`, String.raw`T = \frac{1}{f}, \quad x = A\cos(2\pi f t)`, String.raw`\rho = \frac{m}{V}, \quad P = \frac{F}{A}`, String.raw`P = P_0 + \rho g h`, String.raw`F_b = \rho V g`, String.raw`A_1 v_1 = A_2 v_2`, String.raw`P_1 + \rho g y_1 + \frac{1}{2}\rho v_1^2 = P_2 + \rho g y_2 + \frac{1}{2}\rho v_2^2`]},
  ap2:{title:'AP Physics 2 Equations', ap:true, lines:[String.raw`k = 8.99 \times 10^{9}\,\mathrm{N\,m^2/C^2}, \quad e = 1.60 \times 10^{-19}\,\mathrm{C}`, String.raw`\epsilon_0 = 8.85 \times 10^{-12}\,\mathrm{C^2/(N\,m^2)}, \quad \mu_0 = 4\pi \times 10^{-7}\,\mathrm{T\,m/A}`, String.raw`c = 3.00 \times 10^{8}\,\mathrm{m/s}, \quad h = 6.63 \times 10^{-34}\,\mathrm{J\,s}`, String.raw`k_B = 1.38 \times 10^{-23}\,\mathrm{J/K}, \quad R = 8.31\,\mathrm{J/(mol\,K)}`, String.raw`PV = nRT = Nk_B T`, String.raw`K_{\text{avg}} = \frac{3}{2}k_B T`, String.raw`\Delta U = Q + W, \quad W = -P\,\Delta V`, String.raw`\frac{Q}{\Delta t} = \frac{kA\,\Delta T}{L}`, String.raw`F_E = \frac{k\left|q_1 q_2\right|}{r^2}`, String.raw`E = \frac{F_E}{q}, \quad E = \frac{k\left|q\right|}{r^2}`, String.raw`U_E = \frac{k q_1 q_2}{r}, \quad V = \frac{kq}{r}`, String.raw`\left|E\right| = \left|\frac{\Delta V}{\Delta r}\right|`, String.raw`C = \frac{\kappa \epsilon_0 A}{d}, \quad Q = C\,\Delta V`, String.raw`U_C = \frac{1}{2}Q\,\Delta V = \frac{1}{2}C(\Delta V)^2`, String.raw`I = \frac{\Delta Q}{\Delta t}, \quad R = \frac{\rho \ell}{A}`, String.raw`I = \frac{\Delta V}{R}, \quad P = I\,\Delta V`, String.raw`R_s = \Sigma R, \quad \frac{1}{R_p} = \Sigma \frac{1}{R}`, String.raw`C_p = \Sigma C, \quad \frac{1}{C_s} = \Sigma \frac{1}{C}`, String.raw`F_B = qvB\sin\theta`, String.raw`F_B = I\ell B\sin\theta`, String.raw`B = \frac{\mu_0 I}{2\pi r}`, String.raw`\Phi_B = BA\cos\theta, \quad \varepsilon = -\frac{\Delta \Phi_B}{\Delta t}`, String.raw`\varepsilon = B\ell v`, String.raw`v = f\lambda, \quad n = \frac{c}{v}`, String.raw`n_1\sin\theta_1 = n_2\sin\theta_2`, String.raw`\frac{1}{s_i} + \frac{1}{s_o} = \frac{1}{f}, \quad M = \frac{h_i}{h_o} = -\frac{s_i}{s_o}`, String.raw`d\sin\theta = m\lambda`, String.raw`E = hf, \quad K_{\max} = hf - \phi`, String.raw`\lambda = \frac{h}{p}`, String.raw`E = mc^2`]},
  apcm:{title:'AP Physics C: Mechanics Equations', ap:true, lines:[String.raw`v = \frac{dx}{dt}, \quad a = \frac{dv}{dt}`, String.raw`\Sigma F = ma = \frac{dp}{dt}`, String.raw`J = \int F\,dt = \Delta p`, String.raw`W = \int \vec{F} \cdot d\vec{r}`, String.raw`P = \frac{dW}{dt} = \vec{F} \cdot \vec{v}`, String.raw`F = -\frac{dU}{dx}`, String.raw`K = \frac{1}{2}mv^2`, String.raw`x_{\text{cm}} = \frac{\Sigma m x}{\Sigma m}`, String.raw`\vec{\tau} = \vec{r} \times \vec{F}, \quad \tau_{\text{net}} = I\alpha`, String.raw`I = \int r^2\,dm, \quad I = I_{\text{cm}} + Md^2`, String.raw`\vec{L} = \vec{r} \times \vec{p} = I\omega`, String.raw`K = \frac{1}{2}I\omega^2`, String.raw`\omega = \sqrt{\frac{k}{m}}, \quad T = \frac{2\pi}{\omega}`, String.raw`x = A\cos(\omega t + \phi)`, String.raw`F_g = \frac{G m_1 m_2}{r^2}, \quad U_G = -\frac{G m_1 m_2}{r}`]},
  apce:{title:'AP Physics C: E&M Equations', ap:true, lines:[String.raw`\epsilon_0 = 8.85 \times 10^{-12}\,\mathrm{C^2/(N\,m^2)}, \quad \mu_0 = 4\pi \times 10^{-7}\,\mathrm{T\,m/A}`, String.raw`F = \frac{1}{4\pi\epsilon_0}\frac{q_1 q_2}{r^2}`, String.raw`\oint \vec{E} \cdot d\vec{A} = \frac{Q_{\text{enc}}}{\epsilon_0}`, String.raw`E = -\frac{dV}{dr}`, String.raw`V = \frac{1}{4\pi\epsilon_0}\frac{q}{r}`, String.raw`U = qV`, String.raw`C = \frac{Q}{\Delta V}, \quad C = \frac{\kappa\epsilon_0 A}{d}`, String.raw`U_C = \frac{1}{2}CV^2`, String.raw`I = \frac{dQ}{dt}`, String.raw`\tau = RC`, String.raw`\vec{F} = q\vec{v} \times \vec{B}, \quad \vec{F} = I\vec{\ell} \times \vec{B}`, String.raw`d\vec{B} = \frac{\mu_0}{4\pi}\frac{I\,d\vec{\ell} \times \hat{r}}{r^2}`, String.raw`\oint \vec{B} \cdot d\vec{\ell} = \mu_0 I_{\text{enc}}`, String.raw`B = \mu_0 n I \quad \text{(solenoid)}`, String.raw`\Phi_B = \int \vec{B} \cdot d\vec{A}`, String.raw`\varepsilon = -\frac{d\Phi_B}{dt}`, String.raw`\varepsilon = -L\frac{dI}{dt}, \quad U_L = \frac{1}{2}LI^2`, String.raw`\tau = \frac{L}{R}`]},
  rotation:{title:'Rotation and Electrostatics', lines:[String.raw`\tau = rF\sin\theta`, String.raw`K_{\text{rot}} = \frac{1}{2}I\omega^2`, String.raw`v = r\omega`, String.raw`F_e = \frac{k\left|q_1 q_2\right|}{r^2}`, String.raw`F = \frac{G m_1 m_2}{r^2}`]},
};
/* ---------- LaTeX for the reference sheet: a small TeX math typesetter ----------
   Covers what an equation sheet needs: \frac, ^ and _, \sqrt, \text and \mathrm, Greek, \vec, \Delta, \sum,
   \int, \oint, relations and operators with TeX spacing, \left( … \right). Output uses the embedded Computer Modern fonts. */
const TEXL_SYM = {alpha:'α', beta:'β', gamma:'γ', delta:'δ', epsilon:'ϵ', varepsilon:'ε', zeta:'ζ', eta:'η', theta:'θ', vartheta:'ϑ', iota:'ι', kappa:'κ', lambda:'λ', mu:'μ', nu:'ν', xi:'ξ', pi:'π', rho:'ρ', sigma:'σ', tau:'τ', upsilon:'υ', phi:'ϕ', varphi:'φ', chi:'χ', psi:'ψ', omega:'ω', ell:'ℓ', hbar:'ℏ'};
const TEXL_UP = {Gamma:'Γ', Delta:'Δ', Theta:'Θ', Lambda:'Λ', Xi:'Ξ', Pi:'Π', Sigma:'Σ', Phi:'Φ', Psi:'Ψ', Omega:'Ω', infty:'∞', partial:'∂', nabla:'∇', prime:'′', circ:'∘', degree:'°', ldots:'…', cdots:'⋯', '%':'%', '{':'{', '}':'}', '$':'$', '#':'#', '&':'&amp;', lvert:'|', rvert:'|', vert:'|', lbrace:'{', rbrace:'}', langle:'⟨', rangle:'⟩'};
const TEXL_BIN = {cdot:'⋅', times:'×', pm:'±', mp:'∓', div:'÷', '+':'+', '-':'−', '*':'∗'};
const TEXL_REL = {'=':'=', '<':'&lt;', '>':'&gt;', le:'≤', leq:'≤', ge:'≥', geq:'≥', ne:'≠', neq:'≠', approx:'≈', sim:'∼', propto:'∝', equiv:'≡', to:'→', rightarrow:'→', Rightarrow:'⇒', leftrightarrow:'↔', parallel:'∥', perp:'⊥', ll:'≪', gg:'≫'};
const TEXL_BIG = {sum:'∑', int:'∫', oint:'∮', prod:'∏'};
const TEXL_FN = new Set(['sin', 'cos', 'tan', 'ln', 'log', 'exp', 'max', 'min', 'arcsin', 'arccos', 'arctan']);
function texLatex(src){
  const s = String(src || ''); let i = 0;
  const atom = (h, o = {}) => Object.assign({h, k:'ord'}, o);
  function arg(){ while (s[i] === ' ') i++; if (s[i] === '{'){ i++; const r = group('}'); return r; } if (s[i] === '\\'){ const r = one(); return r ? [r] : []; } const c = s[i++]; return c == null ? [] : [ch(c)]; }
  function rawArg(){ while (s[i] === ' ') i++; if (s[i] !== '{') return s[i++] || ''; let d = 0, st = ++i; for (; i < s.length; i++){ if (s[i] === '{') d++; else if (s[i] === '}'){ if (!d) break; d--; } } const t = s.slice(st, i); i++; return t; }
  function ch(c){
    if (/[A-Za-z]/.test(c)) return atom(`<i>${c}</i>`, {it:1});
    if (/[0-9.]/.test(c)){ let n = c; while (/[0-9.]/.test(s[i] || '') && !(s[i] === '.' && !/[0-9]/.test(s[i + 1] || ''))) n += s[i++]; return atom(n); }
    if (TEXL_REL[c]) return atom(TEXL_REL[c], {k:'rel'});
    if (c === '+' || c === '-' || c === '*') return atom(TEXL_BIN[c], {k:'bin'});
    if (c === ',') return atom(',', {k:'punct'});
    if (c === ':') return atom(':', {k:'rel'});
    if (c === "'") return atom('<span class="txl-pr">′</span>', {k:'sup'});
    if (c === '~') return atom('&nbsp;', {k:'sp'});
    if (/[α-ωϑϕϵ]/.test(c)) return atom(`<i>${c}</i>`, {it:1});
    if (c === '−') return atom('−', {k:'bin'});
    if (c === '×' || c === '⋅' || c === '·') return atom(c === '·' ? '⋅' : c, {k:'bin'});
    if (c === '≈' || c === '≤' || c === '≥' || c === '≠') return atom(c, {k:'rel'});
    return atom(esc(c));
  }
  function text(t){ return atom(`<span class="txl-rm">${esc(t).replace(/ /g, '&nbsp;')}</span>`); }
  function one(){
    if (s[i] !== '\\') return null; i++;
    let name = /[A-Za-z]/.test(s[i] || '') ? /^[A-Za-z]+/.exec(s.slice(i))[0] : s[i] || ''; i += name.length;
    if (name === ',') return atom('<span class="tx-th"></span>', {k:'sp'});
    if (name === ';' || name === ':' || name === ' ') return atom('<span class="txl-med"></span>', {k:'sp'});
    if (name === '!') return atom('<span class="txl-neg"></span>', {k:'sp'});
    if (name === 'quad') return atom('<span class="txl-quad"></span>', {k:'sp'});
    if (name === 'qquad') return atom('<span class="txl-quad"></span><span class="txl-quad"></span>', {k:'sp'});
    if (name === '\\') return atom('<br>', {k:'sp'});
    if (TEXL_SYM[name]) return atom(`<i>${TEXL_SYM[name]}</i>`, {it:1});
    if (TEXL_UP[name]) return atom(TEXL_UP[name], name === 'prime' ? {k:'sup'} : {});
    if (TEXL_BIN[name]) return atom(TEXL_BIN[name], {k:'bin'});
    if (TEXL_REL[name]) return atom(TEXL_REL[name], {k:'rel'});
    if (TEXL_BIG[name]) return atom(`<span class="txl-big">${TEXL_BIG[name]}</span>`, {k:'op', big:1});
    if (TEXL_FN.has(name)) return atom(`<span class="tx-f">${name}</span>`, {k:'op', fn:1});
    if (name === 'text' || name === 'textrm' || name === 'mathrm' || name === 'rm' || name === 'operatorname'){ const t = rawArg(); return name === 'mathrm' ? atom(`<span class="txl-rm">${texRm(t)}</span>`) : text(t); }
    if (name === 'textit' || name === 'mathit') return atom(`<i>${esc(rawArg())}</i>`, {it:1});
    if (name === 'mathbf' || name === 'textbf' || name === 'boldsymbol') return atom(`<b>${render(arg())}</b>`);
    if (name === 'frac' || name === 'dfrac' || name === 'tfrac'){ const a = arg(), b = arg(); return atom(`<span class="fr txl-fr"><span>${render(a)}</span><span>${render(b)}</span></span>`, {tall:1}); }
    if (name === 'sqrt'){ let idx = ''; if (s[i] === '['){ const e = s.indexOf(']', i); idx = s.slice(i + 1, e); i = e + 1; } const a = arg(), t = a.some(x => x.tall); return atom(`<span class="tx-sqrt${t ? ' tall' : ''}">${idx ? `<sup class="tx-idx">${esc(idx)}</sup>` : ''}<span class="tx-rad">√</span><span class="tx-rc">${render(a)}</span></span>`, {tall:t}); }
    if (name === 'vec' || name === 'overrightarrow') return atom(`<span class="txl-acc"><span class="txl-ab">${render(arg())}</span><span class="txl-ar" aria-hidden="true">→</span></span>`);
    if (name === 'hat') return atom(`<span class="txl-acc"><span class="txl-ab">${render(arg())}</span><span class="txl-ar txl-hat" aria-hidden="true">^</span></span>`);
    if (name === 'bar' || name === 'overline') return atom(`<span class="txl-ol">${render(arg())}</span>`);
    if (name === 'left' || name === 'right' || name === 'big' || name === 'Big' || name === 'bigg'){ let d = s[i] === '\\' ? (i++, /^[A-Za-z]+/.exec(s.slice(i)) || [s[i]])[0] : s[i]; i += d.length; const m = {lvert:'|', rvert:'|', vert:'|', '{':'{', '}':'}', lbrace:'{', rbrace:'}', langle:'⟨', rangle:'⟩', '.':''}; d = m[d] != null ? m[d] : d; return atom(`<span class="tx-dl txl-d">${esc(d)}</span>`, {k:name === 'left' ? 'open' : name === 'right' ? 'close' : 'ord', delim:1}); }
    return text('\\' + name);
  }
  function group(end){
    const out = [];
    while (i < s.length){ const c = s[i];
      if (end && c === end){ i++; break; }
      if (c === ' ' || c === '\t' || c === '\n'){ i++; continue; }
      if (c === '{'){ i++; const g = group('}'); out.push(atom(render(g), {tall:g.some(x => x.tall)})); continue; }
      if (c === '^' || c === '_'){ i++; const a = arg(), prev = out[out.length - 1] || atom(''), sh = rscript(a);
        if (prev.big){ prev.h = `<span class="txl-lim">${prev.h}<span class="txl-${c === '^' ? 'hi' : 'lo'}">${sh}</span></span>`; }
        else { // v_0^2 stacks the two scripts, as TeX does
          if (prev.base == null) prev.base = prev.h; if (c === '^') prev.sp = sh; else prev.sb = sh;
          prev.h = prev.sp != null && prev.sb != null ? `${prev.base}<span class="txl-ss"><sup>${prev.sp}</sup><sub>${prev.sb}</sub></span>` : prev.base + (prev.sp != null ? `<sup>${prev.sp}</sup>` : `<sub>${prev.sb}</sub>`);
          if (prev.k === 'sup') prev.k = 'ord'; }
        if (!out.length) out.push(prev); continue; }
      if (c === '&'){ i++; continue; }
      if (c === '\\'){ const r = one(); if (r){ if (r.k === 'sup' && out.length){ out[out.length - 1].h += r.h; } else out.push(r); } continue; }
      i++; const a = ch(c); if (a.k === 'sup' && out.length) out[out.length - 1].h += a.h; else out.push(a);
    }
    // \left( … \right) around something tall: tall delimiters
    const tall = out.some(x => x.tall); out.forEach(x => { if (x.delim && tall) x.h = x.h.replace('tx-dl txl-d', 'tx-dl txl-d tall'); });
    return out;
  }
  // TeX spacing: binary operators get medium space, relations thick space, unless an operator starts a group (a sign)
  function render(list){
    let h = '';
    list.forEach((a, k) => { const p = list[k - 1];
      if (a.k === 'bin' && (!p || p.k === 'bin' || p.k === 'rel' || p.k === 'open' || p.k === 'punct' || p.k === 'op' && !p.fn)) h += a.h;
      else if (a.k === 'bin') h += `<span class="tx-b">${a.h}</span>`;
      else if (a.k === 'rel') h += `<span class="tx-r">${a.h}</span>`;
      else if (a.k === 'punct') h += a.h + '<span class="tx-th"></span>';
      else if (a.fn) h += a.h + '<span class="tx-th"></span>';
      else if (a.big) h += `<span class="txl-bigw">${a.h}</span>`;
      else h += a.h; });
    return h;
  }
  // inside a script TeX drops the spacing around relations and operators
  function rscript(list){ return list.map(a => a.h).join(''); }
  const list = group(null);
  // break a long line only between the parts set apart by \quad, never inside a formula
  const segs = [[]]; list.forEach(a => { if (a.k === 'sp' && /txl-quad/.test(a.h)) segs.push([]); else segs[segs.length - 1].push(a); });
  if (segs.length < 2) return `<span class="tx txl">${render(list)}</span>`;
  return `<span class="tx txl">${segs.filter(g => g.length).map(g => `<span class="txl-seg">${render(g)}</span>`).join('<span class="txl-quad"></span> ')}</span>`;
}
// \mathrm{m/s^2}: letters upright inside, with ^ and _ and a few symbols
function texRm(t){ return esc(String(t)).replace(/ +/g, '&nbsp;').replace(/\^\{([^}]*)\}|\^(-?[0-9A-Za-z])/g, (m, a, b) => `<sup>${(a ?? b).replace(/-/g, '−')}</sup>`).replace(/_\{([^}]*)\}|_([0-9A-Za-z])/g, (m, a, b) => `<sub>${a ?? b}</sub>`).replace(/\\,/g, '<span class="tx-th"></span>').replace(/\\cdot/g, '⋅').replace(/\\Omega/g, 'Ω').replace(/\\mu/g, 'μ').replace(/\\circ/g, '∘'); }
// A reference sheet line: LaTeX when it has TeX markup; a plain line (older edits) gets the same fonts
// LaTeX when there is TeX markup; a line with _ and only plain ASCII (F_g = mg) is LaTeX too. Older edits typed with ², ₀ or − stay plain.
const texIsLatex = s => { s = String(s || ''); return /\\[A-Za-z,;!]|[_^]\{|\^[0-9A-Za-z]/.test(s) || /_/.test(s) && !/[^\x00-\x7f]/.test(s); };
function refLineHTML(s){ s = String(s ?? '');
  // words with $math$ inside, like a note: "Use $g = 9.8\,\mathrm{m/s^2}$ unless told otherwise."
  // the teacher's symbols (Settings → Symbols) apply here too
  if (/\$[^$]+\$/.test(s)) return `<span class="tx tx-t">${s.split(/(\$[^$]+\$)/).map(t => /^\$[^$]+\$$/.test(t) ? texLatex(symLatex(t.slice(1, -1))) : esc(t)).join('')}</span>`;
  if (texIsLatex(s)) return texLatex(symLatex(s));
  if (SYM_STY && !/[^\x00-\x7f]/.test(s)){ const l = symLatex(s); if (l !== s) return texLatex(l); }   // a plain line like V = IR reads as LaTeX too
  const h = texText(SYM_STY ? symText(esc(s)).replace(/_\{([^}]+)\}|_([A-Za-z0-9]+)/g, (m, a, b) => `<sub>${a || b}</sub>`) : refLine(s)); return h.startsWith('<span class="tx') ? h : `<span class="tx tx-t">${h}</span>`; }

const refLine = s => esc(s).replace(/_\{([^}]+)\}|_([A-Za-z0-9]+)/g, (m, a, b) => `<sub>${a || b}</sub>`);
// One equation turned off: off[blockKey] lists the lines (as written) to leave off the sheet
const refOffList = (off, k) => off && Array.isArray(off[k]) ? off[k].map(x => String(x).trim()) : [];
const refKeep = (lines, offL) => offL.length ? lines.filter(l => !offL.includes(String(l).trim())) : lines;
function refBlocks(cfg){
  const r = cfg.ref || {}, edits = r.edits || {}, off = r.off || {};
  const out = Object.keys(REF_BLOCKS).filter(k => r.blocks && r.blocks[k]).map(k => {
    const e = edits[k] || {};
    return {title:e.title != null && String(e.title).trim() ? e.title : REF_BLOCKS[k].title, lines:refKeep(e.text != null ? String(e.text).split('\n').filter(l => l.trim()) : REF_BLOCKS[k].lines, refOffList(off, k))};
  }).filter(b => b.lines.length);
  (r.custom || []).forEach((c, i) => { if (c && c.on !== false && (String(c.title || '').trim() || String(c.text || '').trim())) out.push({title:c.title || 'Custom', lines:refKeep(String(c.text || '').split('\n').filter(l => l.trim()), refOffList(off, 'c' + i))}); });
  return out;
}
const FONTS = {'Crimson Pro':"'Crimson Pro', Georgia, serif",'Times New Roman':"'Times New Roman', Times, 'Liberation Serif', 'Tinos', serif",'Libre Baskerville':"'Libre Baskerville', Georgia, serif",'Georgia':"Georgia, 'Times New Roman', serif",'Inter':"'Inter', system-ui, sans-serif",'Source Sans 3':"'Source Sans 3', system-ui, sans-serif",'JetBrains Mono':"'JetBrains Mono', ui-monospace, monospace"};
const BRAIN_DEFAULT = 'Write down anything you remember about this unit that was not asked on the test: equations, definitions, examples. Every 2 correct new facts earn back 1 lost point (your score cannot go above 100%).';
const ACCENTS = {cobalt:'#1f4fd8', ink:'#1e293b', crimson:'#b4232c', teal:'#0f766e', plum:'#7e22ce', forest:'#166534', copper:'#b45309', graphite:'#374151'};
const PAPER = {letter:['8.5in','11in'], a4:['210mm','297mm']};
const MARGINS = {narrow:0.45, normal:0.6, wide:0.85};

function refSheetHTML(cfg, own){
  const r = cfg.ref || {}, LVr = levelOf(cfg), apSheet = LVr && LVr.sheet === 'ap' && LVr.ref !== false && COURSES[LVr.key] && COURSES[LVr.key].sheet;
  if (!r.on && !apSheet) return '';
  if (LVr && LVr.ref === false) return '';
  const blocks = apSheet ? (typeof courseSheetBlocks === 'function' ? courseSheetBlocks(LVr.key) : apSheet.map(k => ({title:REF_BLOCKS[k].title, lines:REF_BLOCKS[k].lines}))) : refBlocks(cfg), note = apSheet ? '' : String(r.note || '').trim();
  if (!blocks.length && !note) return '';
  return `<div class="refsheet${own ? ' own' : ''}"><h3>Reference sheet</h3>${blocks.length ? `<div class="ref-grid">${blocks.map(b => `<div class="ref-block${b.lines.length > 12 ? ' long' : ''}"><h4>${esc(b.title)}</h4><ul>${b.lines.map(l => `<li>${refLineHTML(gText(l, gOf(cfg)))}</li>`).join('')}</ul></div>`).join('')}</div>` : ''}${note ? `<p class="ref-note">${refLineHTML(note)}</p>` : ''}</div>`;
}
const ed = (opts, path) => opts && opts.editable ? ` contenteditable="true" spellcheck="true" data-edit="${path}" class="editable"` : '';
const edc = (opts, path, cls) => opts && opts.editable ? ` contenteditable="true" spellcheck="true" data-edit="${path}" class="editable ${cls}"` : ` class="${cls}"`;
const DEFAULT_FIELDS = () => [{label:'Name', grow:3, on:true}, {label:'Date', grow:1.3, on:true}, {label:'Period', grow:1, on:true}, {label:'Teacher', grow:1.6, on:false}, {label:'Student ID', grow:1.4, on:false}];
function headerHTML(ver, cfg, mode, opts){
  const vis = cfg.vis || {}, style = (cfg.preview || {}).header || 'lines', H = cfg.header || {};
  const title = esc(cfg.title || 'Physics Exam'), course = esc(classLine(cfg)), date = esc(cfg.date || ''), sub = esc(cfg.subtitle || '');
  const student = mode === 'exam' || mode === 'sheet';
  const showVer = !student || (vis.version && vis.verAt === 'title') || mode === 'sheet'; // student copies: the letter is in the footer unless the teacher puts it in the title
  const modName = ver.mod && ver.mod.name ? ` (${esc(ver.mod.name)})` : ' (modified)';
  let badge = showVer ? `<span class="ver-badge">Version ${esc(ver.letter)}${ver.modified && !student ? modName : ''}</span>` : '';
  if (opts && opts.fill){ const code = ver.code && ver.code !== ver.letter ? ` (${esc(ver.code)})` : ''; badge += `<span class="fk-stamp${badge ? ' fk-stamp2' : ''}">${opts.fill === 'rubric' ? 'Rubric' : 'Answer key'} · Version ${esc(ver.letter)}${code}${ver.modified && ver.mod && ver.mod.name ? ' ' + esc(ver.mod.name) : ''}</span>`; } // a filled-in key: the student's paper with a stamp
  const meta = [course, date].filter(Boolean).join(' · ');
  const dupSub = sub && course.toLowerCase().includes(sub.toLowerCase()); // "Honors Physics" in both: print it once
  const logo = H.logo ? `<img class="xh-logo lg-${esc(H.logoSize || 'medium')}" src="${esc(H.logo)}" alt="School logo">` : '';
  const sheetTitle = mode === 'sheet' ? ' · Answer sheet' + (opts && opts.key ? ' key' : '') : '';
  const titleBlock = `<div class="xh-tb">${logo}<div><h1${ed(opts, 'title')}>${title}${sheetTitle}</h1>${opts && opts.editable ? `<p${edc(opts, 'subtitle', 'xh-subt' + (dupSub ? ' xh-dup' : ''))}${dupSub ? ' title="Also in the course line, so it prints once"' : ''}>${sub}</p>` : sub && !dupSub ? `<p class="xh-subt">${sub}</p>` : ''}${meta ? `<p class="xh-meta">${meta}</p>` : ''}</div></div>`;
  if (!student){
    const kind = (cfg.docType && cfg.docType !== 'test' ? docName(cfg) + ' ' : '') + (mode === 'key' ? (cfg.docType && cfg.docType !== 'test' ? 'answer key' : 'Answer key') : (cfg.docType && cfg.docType !== 'test' ? 'worked rubric' : 'Worked rubric'));
    const LVh = levelOf(cfg);
    return `<header class="xh xh-teacher"><div class="xh-row">${titleBlock}${badge}</div><div class="xh-sub">${kind}${LVh ? ' · ' + esc(LVh.name) + ' level' : ''} · ${ver.count} questions · ${fmtNum(ver.total)} points</div></header>`;
  }
  const dirText = mode === 'sheet' ? 'Fill in each bubble completely. Write numerical answers in the boxes, with units.' : cfg.directions;
  const dirs = dirText ? `<p class="xh-dir"><b>Directions:</b> <span${mode === 'exam' ? ed(opts, 'directions') : ''}>${richText(opts && opts.editable ? dirText : String(dirText).replace(/([^.!?:;)\s])\s*$/, '$1.'))}</span></p>` : '';
  // A paper printed for one student (retake packets): their name goes on the Name line, or beside the title if there is none
  const who = opts && opts.who ? esc(opts.who) : '', whoBadge = who ? `<span class="ver-badge">${who}</span>` : '';
  if (style === 'none') return `<header class="xh xh-none"><div class="xh-row">${titleBlock}${badge}${whoBadge}</div>${dirs}</header>`;
  const score = vis.totalPoints ? `<span class="line short"></span><span class="of">/ ${fmtNum(ver.total)}</span>` : null;
  let fields = (Array.isArray(H.fields) && H.fields.length ? H.fields : DEFAULT_FIELDS()).filter(f => f && f.on !== false && String(f.label || '').trim());
  if (style === 'minimal') fields = fields.slice(0, 1);
  const whoAt = who ? fields.findIndex(f => /^\s*(student(\s*'?s)?\s+)?(full\s+)?name\s*:?\s*$/i.test(f.label)) : -1;
  badge += who && whoAt < 0 ? whoBadge : '';
  if (style === 'boxed'){
    const sum = fields.reduce((a, f) => a + (+f.grow || 1), 0) || 1, room = score ? 84 : 100;
    const cells = fields.map((f, i) => `<td style="width:${((+f.grow || 1) / sum * room).toFixed(1)}%"><span class="bx-l">${esc(f.label)}</span>${i === whoAt ? ` ${who}` : ''}</td>`).join('') + (score ? `<td class="bx-score"><span class="bx-l">Score</span><span class="of">/ ${fmtNum(ver.total)}</span></td>` : '');
    return `<header class="xh xh-boxed"><div class="xh-row">${titleBlock}${badge}</div>${cells ? `<table class="bx"><tr>${cells}</tr></table>` : ''}${dirs}</header>`;
  }
  const fieldRow = fields.map((f, i) => `<span class="f" style="flex:${+f.grow || 1}"><span class="fl">${esc(f.label)}</span><span class="line"${i === whoAt ? ' style="padding-left:.4em;line-height:1"' : ''}>${i === whoAt ? who : ''}</span></span>`).join('') + (score ? `<span class="f f-score"><span class="fl">Score</span>${score}</span>` : '');
  const fr = fieldRow ? `<div class="fields">${fieldRow}</div>` : '';
  if (style === 'classic') return `<header class="xh xh-classic">${fr}<div class="xh-ctr">${titleBlock}${badge}</div>${dirs}</header>`;
  if (style === 'banner') return `<header class="xh xh-banner"><div class="band">${titleBlock}${badge}</div>${fr}${dirs}</header>`;
  return `<header class="xh xh-${style === 'minimal' ? 'minimal' : 'lines'}"><div class="xh-row">${titleBlock}${badge}</div>${fr}${dirs}</header>`;
}
// A diagram's size, labels and caption can be changed for one test on the preview (cfg.imgEdit) or kept with the question (image.w, image.text, image.capx).
// Every version draws the same labels with its own numbers. A change is saved against the label's shape, its text with the numbers taken out
// ("0|F = # N": the first label shaped like that), with each number the teacher kept saved as a slot. So "F_app = 50 N" typed on version A
// shows "F_app = 80 N" on version B. A change with a number the teacher typed (a fixed value) is saved against that exact label ("=0|F = 50 N"),
// so it only reaches versions that show that exact label. Captions work the same way ("~shape" or "=caption").
const figObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const figHas = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function figEdit(inst, cfg){
  const e = cfg && figObj(cfg.imgEdit) && figObj(cfg.imgEdit[inst.id]) ? cfg.imgEdit[inst.id] : null, im = inst.image || {};
  return {w:e && +e.w > 0 ? Math.min(100, +e.w) : +im.w || 0,
    t:Object.assign({}, figObj(im.text) ? im.text : {}, e && figObj(e.t) ? e.t : {}),
    cap:Object.assign({}, figObj(im.capx) ? im.capx : {}, e && figObj(e.cap) ? e.cap : {})};
}
// Label text: F_g, F_net and F_{net} make subscripts, m/s^2 a power (the same rules as drawings)
const figLabel = s => esc(String(s)).replace(/([_^])(?:\{([^}]*)\}|([A-Za-z0-9θΔμαβωλπφ°+\-−′]+))/g, (m, k, a, b) => `<tspan baseline-shift="${k === '_' ? 'sub' : 'super'}" font-size="75%">${a != null ? a : b}</tspan>`);
// A label or caption (as drawn) with its numbers taken out. Digits in a subscript or a power (F_1, m/s^2) belong to the symbol and stay.
function figShape(html){
  const nums = [], st = [];
  const shape = String(html || '').replace(/(<(\/?)(tspan|sub|sup)\b([^>]*)>)|(<[^>]*>|&#?\w+;)|([^<&]+|&)/g, (m, tg, close, name, attrs, other, txt) => {
    if (tg){ if (close) st.pop(); else if (!/\/\s*$/.test(attrs)) st.push(name !== 'tspan' || /font-size|baseline-shift/.test(attrs)); return m; }
    if (other) return m;
    return st.some(Boolean) ? txt : txt.replace(/\d+(?:[.,]\d+)*/g, n => { nums.push(n); return '#'; });
  });
  return {shape, nums};
}
// What the teacher typed, with each number that was in the label turned into a slot. A number that was not there makes it a fixed value.
function figSlots(v, nums){
  const used = new Set(); let fixed = false;
  const out = String(v).replace(/([_^](?:\{[^}]*\}|[A-Za-z0-9θΔμαβωλπφ°+\-−′]+))|(\d+(?:[.,]\d+)*)/g, (m, sym, n) => {
    if (sym) return sym;
    const i = nums.findIndex((x, j) => x === n && !used.has(j)); if (i < 0){ fixed = true; return n; }
    used.add(i); return `${i}`;
  });
  return {out, fixed};
}
const figFill = (v, nums) => String(v).replace(/(\d+)/g, (m, i) => nums[+i] != null ? nums[+i] : '');
const SVG_TEXT_RE = /<text\b([^>]*)>([\s\S]*?)<\/text>/g;
// every label in a drawing: its shape key (k), its exact key (x), its numbers and its markup
function svgTextKeys(svg){
  const seenS = new Map(), seenI = new Map(), out = [];
  String(svg || '').replace(SVG_TEXT_RE, (m, a, inner) => { const f = figShape(inner), ks = seenS.get(f.shape) || 0, ki = seenI.get(inner) || 0; seenS.set(f.shape, ks + 1); seenI.set(inner, ki + 1);
    out.push({k:ks + '|' + f.shape, x:'=' + ki + '|' + inner, nums:f.nums, inner}); return m; });
  return out;
}
function svgRetext(svg, t){
  if (!svg || !t || !Object.keys(t).length) return svg;
  let i = -1; const keys = svgTextKeys(svg);
  return svg.replace(SVG_TEXT_RE, (m, a) => { const k = keys[++i], v = figHas(t, k.x) ? t[k.x] : figHas(t, k.k) ? figFill(t[k.k], k.nums) : null;
    return v != null && String(v).trim() !== '' ? `<text${a}>${figLabel(v)}</text>` : m; });
}
// the caption as it prints: changed (or removed) by the teacher, or as the question draws it
function figCaption(c0, cap){
  c0 = c0 || ''; if (!cap || !Object.keys(cap).length) return c0;
  if (figHas(cap, '=' + c0)) return esc(String(cap['=' + c0]));
  const f = figShape(c0); return figHas(cap, '~' + f.shape) ? esc(figFill(cap['~' + f.shape], f.nums)) : c0;
}
function imageHTML(inst, key, cfg){
  if (!inst.image) return '';
  if (key && inst.image.svgKey) inst = Object.assign({}, inst, {image:Object.assign({}, inst.image, {svg:inst.image.svgKey})});
  const fe = figEdit(inst, cfg), capH = figCaption(inst.image.caption, fe.cap);
  const cap = capH ? `<figcaption>${capH}</figcaption>` : '';
  const svg = svgRetext(inst.image.svg, fe.t), cls = `q-img img-${esc(inst.image.size)}${fe.w ? ' img-w' : ''}"${fe.w ? ` style="--imgw:${fe.w}%"` : ''}`; // cls closes the class attribute itself
  const pins = inst.labels ? inst.labels.map(l => `<span class="lblpin" style="left:${l.x}%;top:${l.y}%">${l.n}</span>`).join('') : '';
  if (pins){
    const media = svg || `<img src="${esc(inst.image.src)}" alt="Diagram to label">`;
    return `<figure class="${cls}><div class="lblwrap">${media}${pins}</div>${cap}</figure>`;
  }
  if (svg) return `<figure class="${cls}><div class="svgwrap">${svg}</div>${cap}</figure>`;
  return `<figure class="${cls}><img src="${esc(inst.image.src)}" alt="${capH ? esc(String(capH).replace(/<[^>]+>/g, '')) : 'Question diagram'}">${cap}</figure>`;
}
// at = {id, k}: which question and which set of boxes ('q' for the question, 'p0', 'p1'… for a part), so sizes dragged on the preview stick
// fill = {inst, rub} on a filled-in key or rubric: each box gets its solution (and, on the rubric, what earns its points)
function boxesHTML(list, cfg, prefix, at, fill){
  if (!list || !list.length) return at ? `<div class="wbox-grid wb-empty" data-bs="${esc(at.k)}" hidden></div>` : ''; // an empty spot the preview can add a box to
  const bg0 = (cfg.layout || {}).guessBg || 'grid', sz = at && cfg.boxSize && cfg.boxSize[at.id] || null, wd = at && cfg.boxWidth && cfg.boxWidth[at.id] || null;
  return `<div class="wbox-grid"${at ? ` data-bs="${esc(at.k)}"` : ''}>${list.map((b, j) => { const k = at ? at.k + '.' + j : '', h = sz && +sz[k] > 0 ? Math.min(9, Math.max(0.3, +sz[k])) : 0, w = wd && +wd[k] > 0 ? Math.min(100, Math.max(10, +wd[k])) : 0;
    const st = [h ? `min-height:${h}in` : '', w ? `flex:0 0 ${w}%;max-width:${w}%` : ''].filter(Boolean).join(';');
    const showBp = !!(fill && fill.rub) || !!(cfg.vis && (cfg.vis.boxPoints ?? cfg.vis.qPoints)), pt = b.pts > 0 ? ` <span class="g-pts${showBp ? '' : ' g-pts-hid'}"${showBp ? '' : ' title="Only you see this. It does not print."'}>(${fmtNum(b.pts)} pt${b.pts === 1 ? '' : 's'})</span>` : '';
    const fc = b.kind === 'forces';
    let wk = '', fcb = b.fc;
    if (fill && k){ const kt = boxKeyOf(fill.inst, k); if (kt){
      const kf = fill.inst.keyForces, f0 = fc ? fcNorm(b.fc) : null;
      if (fc && kt.auto && kf && kf.length && f0.name && kf.length <= f0.rows){ const cells = Object.assign({}, f0.cells); kf.forEach((x, r) => { if (!cells[r + '.n']) cells[r + '.n'] = (x.lab || 'Force').replace(/_/g, ''); }); fcb = Object.assign({}, f0, {cells}); } // the forces go in the chart's name column
      else wk = kt.html ? `<div class="wk">${kt.html}</div>` : '';
      if (fill.rub && kt.rub && b.height !== 'answer') wk += `<div class="wk-rub">${kt.rub}</div>`; // a one-line answer box has no room: its criteria are in the rubric notes
      if (wk) wk = `<div class="fk-ov${fc ? ' fk-fc' : ''}">${fc ? '' : `<span class="g-lab fk-ghost" aria-hidden="true">${prefix ? `<span class="g-pre">${esc(prefix)} </span>` : ''}<span class="g-txt">${esc(b.label)}</span>${pt}</span>`}${wk}</div>`; } } // laid over the box, so the box keeps the student's size
    return `<div class="wbox w-${b.width} h-${b.height} bg-${b.bg === 'inherit' ? esc(bg0) : esc(b.bg)}${fc ? ' k-forces' : ''}"${k ? ` data-bk="${esc(k)}"` : ''}${st ? ` style="${st}"` : ''}>${fc ? `${prefix || pt ? `<span class="g-lab fc-lab">${prefix ? `<span class="g-pre">${esc(prefix)}</span>` : ''}${pt}</span>` : ''}${fcHTML(fcb)}` : `<span class="g-lab">${prefix ? `<span class="g-pre">${esc(prefix)} </span>` : ''}<span class="g-txt">${esc(b.label)}</span>${pt}</span>`}${wk}</div>`; }).join('')}</div>`;
}
// Blank work space under a question or a part: no border, and no lines or grid unless the Style tab picks them.
// k is 'q' or 'p0', 'p1'…; a height dragged on the preview (cfg.spaceEdit) wins, and 0 keeps an empty spot to drag from.
// Its height: inches (0 = an empty spot), 'rest', or null when there is none.
function blankH(inst, cfg, k){
  const B = inst.blank; if (!B) return null;
  const base = k === 'q' ? B.q : B.p ? B.p[+k.slice(1)] : null, se = cfg.spaceEdit && cfg.spaceEdit[inst.id], ed = se && se[k] != null && isFinite(+se[k]) ? Math.max(0, Math.min(9, +se[k])) : null;
  if (base == null && !ed) return null;
  if (ed == null && base === 'rest') return 'rest';
  return ed != null ? (ed > 0 ? blankIn(ed + (B.x || 0), cfg) : 0) : blankIn(base, cfg);
}
// Does the question's own blank space print? (Boxes anywhere on the question replace it.)
const blankQOn = inst => !inst.boxes.length && !(inst.partBoxes || []).some(l => l.length);
// fill: a filled-in key or rubric writes the worked answer inside the space, laid over it so the space keeps the test's height
function blankSpaceHTML(inst, cfg, k, fill){
  const h = blankH(inst, cfg, k); if (h == null) return '';
  const x = (inst.blank || {}).x || 0, bg = esc(((cfg.wspace || {}).bg) || 'blank');
  const wk = fill && h ? blankKeyHTML(inst, k, cfg) : '', ov = wk ? `<div class="fk-ov fk-ws"><div class="wk">${wk}</div></div>` : '';
  if (h === 'rest') return `<div class="wspace ws-rest bg-${bg}" data-ws="${k}">${ov}</div>`;
  return `<div class="wspace bg-${bg}${h ? '' : ' ws-0'}" data-ws="${k}"${x ? ` data-x="${x}"` : ''} style="height:${h}in">${ov}</div>`;
}
// The key written in a blank space: a numerical question's worked solution (under the question: every part that has
// no space of its own; in a part's space: that part)
function blankKeyHTML(inst, k, cfg){
  if (inst.type !== 'numerical' || !Array.isArray(inst.parts)) return '';
  if (k === 'q'){ const h = fillSolHTML(inst, i => bkPartSpace(inst, i, cfg)); return h.replace(/^<div class="wk">([\s\S]*)<\/div>$/, '$1'); }
  const i = +k.slice(1), p = inst.parts[i]; if (!p || p.kind !== 'calc') return '';
  try { return solPartHTML(inst, i, {idea:false, compact:true}) || texChain(p, inst); } catch { return ''; }
}
// Does part i have a blank space of its own, with room to write in?
function bkPartSpace(inst, i, cfg){
  if (inst.type !== 'numerical' || !inst.blank) return false;
  const own = blankH(inst, cfg, 'p' + i); return own != null && own !== 0 && (inst.parts[i] || {}).kind === 'calc' && !!(inst.partBoxes || splitParts(inst, cfg));
}
// Does part i's answer print in a blank space? Then a filled-in key writes it there, not after the part.
function bkAnsInSpace(inst, i, cfg){
  if (inst.type !== 'numerical' || !inst.blank) return false;
  if (bkPartSpace(inst, i, cfg)) return true;
  const q = blankQOn(inst) ? blankH(inst, cfg, 'q') : null; return q != null && q !== 0;
}
// mode: 'exam', 'key' or 'rubric' (answers inline, no work space), or 'key-fill' / 'rubric-fill': the student's paper with the answers written in
function questionHTML(inst, cfg, mode, extraCls){
  const key = mode !== 'exam', fill = /-fill$/.test(mode), ws = !key || fill; // ws: the student's work space prints
  const F = fill ? {inst, rub:mode === 'rubric-fill'} : null;
  const showPts = fill ? !!(cfg.vis && cfg.vis.qPoints) : key || (cfg.vis && cfg.vis.qPoints); // a filled-in key keeps the student's layout
  const pts = showPts ? `<span class="q-pts">${fmtNum(inst.points)} pt${inst.points === 1 ? '' : 's'}</span>` : '';
  const split = splitParts(inst, cfg);
  let body = '';
  let bi = 0; // a filled-in key writes each word on the student's own blank, so the line doesn't change length
  const stem = inst.type === 'fill-blank' && fill ? String(inst.stemHtml || '').replace(/<span class="blank"><\/span>/g, () => `<span class="blank">${fkIn(esc((inst.blanks || [])[bi++] ?? ''))}</span>`) : inst.stemHtml;
  const stemK = inst.type === 'fill-blank' && key && !fill ? inst.stemKeyHtml : stem;
  const warn = key && inst.constraintWarn ? ' <span class="cwarn">constraint not met</span>' : '';
  body += `<div class="q-stem">${pts}${stemK || ''}${warn}</div>${inst.hint ? `<div class="q-hint"><b>Hint:</b> ${inst.hint}</div>` : ''}${imageHTML(inst, key, cfg)}${inst.data ? dataHTML(inst, key) : ''}`;
  switch (inst.type){
    case 'numerical': {
      const partX = p => p.kind === 'short' ? (fill ? `<div class="part-x${p.model ? ' wk-stack wk-sa' : ''}"><div class="salines">${'<div class="saline"></div>'.repeat(p.lines)}</div>${p.model ? fkOver(p.model) : ''}</div>` : key ? `<div class="part-x model"><b>Model answer:</b> ${p.model || '<i>Graded by hand.</i>'}</div>` : `<div class="part-x salines">${'<div class="saline"></div>'.repeat(p.lines)}</div>`)
        : p.kind === 'choice' ? `<ol class="part-x opts">${p.options.map(o => `<li class="${key && o.correct ? 'is-correct' : ''}"><span class="bubble">${o.letter}</span><span>${o.html}${key && !o.correct && o.mk ? `<span class="mk-key">${esc(o.mk)}</span>` : ''}</span></li>`).join('')}</ol>` : '';
      const ansTxt = p => `${p.display}${p.units ? (p.units === '°' ? '°' : '&nbsp;' + esc(p.units)) : ''}`, noPu = (cfg.vis || {}).noUnits !== false;
      const partAns = p => fill ? ((cfg.vis || {}).ansLines ? `<span class="ans-u"><span class="ansline fk-has">${fkIn(`<span class="ans">${noPu ? ansTxt(p) : p.display}</span>`)}</span><span class="pu">${esc(p.units)}</span></span>` : bkAnsInBox(inst, inst.parts.indexOf(p), cfg) || bkAnsInSpace(inst, inst.parts.indexOf(p), cfg) ? '' : `<span class="ans-u"><span class="ans-box"><span class="ans">${ansTxt(p)}</span></span></span>`)
        : key ? `<span class="ans-u"><span class="ans-box"><span class="ans">${ansTxt(p)}</span></span></span>` : (cfg.vis || {}).ansLines ? `<span class="ans-u"><span class="ansline"></span><span class="pu">${esc(p.units)}</span></span>` : '';
      const partLi = p => p.kind !== 'calc' ? `<li class="part-${p.kind}" data-p="${esc(p.label0 || p.label)}"><span class="pl">${esc(p.label)})</span><span class="pp">${p.promptHtml}${showPts && p.points !== '' && inst.parts.length > 1 ? ` <span class="pp-pts">[${fmtNum(p.points)} pt${p.points === 1 ? '' : 's'}]</span>` : ''}</span>${partX(p)}</li>` : `<li data-p="${esc(p.label0 || p.label)}"><span class="pl">${esc(p.label)})</span><span class="pp">${p.promptHtml}${showPts && p.points !== '' && inst.parts.length > 1 ? ` <span class="pp-pts">[${fmtNum(p.points)} pt${p.points === 1 ? '' : 's'}]</span>` : ''}</span>${partAns(p)}</li>`;
      if (inst.partBoxes && ws) body += inst.parts.map((p, i) => `<div class="qpart"><ol class="parts">${partLi(p)}</ol>${boxesHTML(inst.partBoxes[i], cfg, '', {id:inst.id, k:'p' + i}, F)}${blankSpaceHTML(inst, cfg, 'p' + i, fill)}</div>`).join('');
      else if (split && ws) body += inst.parts.map((p, i) => `<div class="qpart"><ol class="parts">${partLi(p)}</ol>${boxesHTML(p.kind === 'calc' ? inst.boxes : [], cfg, '', {id:inst.id, k:'p' + i}, F)}${blankSpaceHTML(inst, cfg, 'p' + i, fill)}</div>`).join('');
      else body += `<ol class="parts">${inst.parts.map(partLi).join('')}</ol>`;
      break;
    }
    case 'multi-select':
      body += `<p class="crit"><i>Select all that apply.</i></p><ol class="opts${inst.twoCol ? ' two' : ''}">${inst.options.map(o => `<li class="${key && o.correct ? 'is-correct' : ''}"><span class="bubble sq">${o.letter}</span><span>${o.html}</span></li>`).join('')}</ol>`;
      if (inst.explainChoice && ws) body += wkStack(explainLines('Explain your choices:', 3), fill && whyOf(inst), 'Explain your choices:');
      break;
    case 'short-answer':
      if (fill) body += wkStack(`<div class="salines">${'<div class="saline"></div>'.repeat(inst.lines)}</div>`, inst.model || '<i>Graded by hand.</i>', null, 'wk-sa');
      else if (key) body += inst.model ? `<div class="model"><b>Model answer:</b> ${inst.model}</div>` : '';
      else body += `<div class="salines">${'<div class="saline"></div>'.repeat(inst.lines)}</div>`;
      break;
    case 'label-diagram':
      if (inst.labelBank && ws) body += `<div class="wordbank"><span class="wb-l">Labels</span>${inst.labelBank.map(w => `<span class="wb">${esc(w)}</span>`).join('')}</div>`;
      body += `<div class="lbl-ans">${inst.labels.map(l => `<div class="mrow"><span class="mn">${l.n}.</span><span class="ansline lbl-line${fill ? ' fk-has' : ''}">${fill ? fkIn(`<span class="ans">${esc(l.term)}</span>`) : key ? `<span class="ans">${esc(l.term)}</span>` : ''}</span></div>`).join('')}</div>`;
      break;
    case 'multiple-choice':
      body += `<ol class="opts${inst.twoCol ? ' two' : ''}">${inst.options.map(o => `<li class="${key && o.correct ? 'is-correct' : ''}"><span class="bubble">${o.letter}</span><span>${o.html}${key && !o.correct && o.mk ? `<span class="mk-key">${esc(o.mk)}</span>` : ''}</span></li>`).join('')}</ol>`;
      if (inst.explainChoice && ws) body += wkStack(explainLines('Explain your choice:', 3), fill && whyOf(inst), 'Explain your choice:');
      break;
    case 'true-false':
      body += `<div class="tf"><span class="${key && inst.answer ? 'is-correct' : ''}"><span class="bubble">T</span>True</span><span class="${key && !inst.answer ? 'is-correct' : ''}"><span class="bubble">F</span>False</span></div>`;
      if (inst.explainFalse && ws) body += wkStack(`<div class="explain"><span>If false, explain why:</span><span class="line"></span></div><div class="explain"><span class="line"></span></div>`, fill && !inst.answer && inst.explanation, 'If false, explain why:');
      break;
    case 'ranking': {
      body += inst.criterion ? `<p class="crit">${inst.criterion}</p>` : '';
      body += `<ol class="rank-items">${inst.items.map(it => `<li><span class="bubble sq">${it.letter}</span><span>${it.html}</span></li>`).join('')}</ol>`;
      const order = key ? inst.rankKey.split(/\s*[,<>=]\s*/) : [];
      const seps = String(inst.rankKey || '').match(/[,<>=]/g) || []; // a filled-in key marks ties between the boxes, so it keeps the student's layout
      body += `<div class="rank-boxes"><span class="re">${inst.rankEnds[0]}</span>${inst.items.map((_, i) => (i ? `<span class="rsep${fill && seps[i - 1] === '=' ? ' fk-tie' : ''}">${fill && seps[i - 1] === '=' ? '=' : '›'}</span>` : '') + `<span class="rbox">${key ? esc(order[i] || '') : ''}</span>`).join('')}<span class="re">${inst.rankEnds[1]}</span></div>`;
      if (key && !fill && inst.rankKey.includes('=')) body += `<p class="note">Ties: ${esc(inst.rankKey)}</p>`;
      break;
    }
    case 'matching':
      body += `<div class="match"><div><div class="mh">${esc(inst.leftTitle)}</div>${inst.left.map(l => `<div class="mrow"><span class="mblank">${fill ? fkIn(`<span class="ans">${l.ans}</span>`) : key ? `<span class="ans">${l.ans}</span>` : ''}</span><span class="mn">${l.n}.</span><span>${l.html}</span></div>`).join('')}</div><div><div class="mh">${esc(inst.rightTitle)}</div>${inst.right.map(r => `<div class="mrow"><span class="mn">${r.letter}.</span><span>${r.html}</span></div>`).join('')}</div></div>`;
      break;
    case 'fill-blank':
      if (inst.wordBank) body += `<div class="wordbank"><span class="wb-l">Word bank</span>${inst.wordBank.map(w => `<span class="wb">${esc(w)}</span>`).join('')}</div>`;
      break;
  }
  if (ws && !split) body += boxesHTML(inst.boxes, cfg, '', inst.partBoxes ? null : {id:inst.id, k:'q'}, F);
  const qSpace = ws && blankQOn(inst) ? blankSpaceHTML(inst, cfg, 'q', fill) : '';
  body += qSpace;
  if (ws && inst.fillPage && !qSpace && !inst.boxes.length && !(inst.partBoxes || []).some(l => l.length)) body += `<div class="workspace fillspace bg-${esc((cfg.layout || {}).guessBg || 'grid')}">${fill ? fkOver(fillSolHTML(inst)) : ''}</div>`;
  const lineAns = inst.type === 'multiple-choice' || inst.type === 'multi-select' ? inst.options.filter(o => o.correct).map(o => o.letter).join('') : inst.type === 'true-false' ? (inst.answer ? 'T' : 'F') : null;
  const qBlank = lineAns != null ? `<span class="q-blank">${fill ? fkIn(`<span class="ans">${lineAns}</span>`) : key ? `<span class="ans">${lineAns}</span>` : ''}</span>` : '';
  const fkPts = F && F.rub && !showPts ? `<span class="fk-qpts">${fmtNum(inst.points)} pt${inst.points === 1 ? '' : 's'}</span>` : ''; // the rubric's points sit under the number, where they take no room
  return `<div class="q q-${inst.type}${inst.fillPage && ws ? ' fill' : ''}${extraCls || ''}" data-qid="${esc(inst.id)}"><div class="q-num">${fkPts}${qBlank}<span class="qn-v">${inst.num}</span><span class="qn-d">.</span></div><div class="q-body">${body}</div></div>`;
}
// The reason a choice is right, for the explain lines on a filled-in key
function whyOf(inst){ const w = (inst.options || []).filter(o => o.correct && o.why).map(o => o.why); return w.length ? w.join(' ') : inst.explanation || ''; }
// A question given the rest of the page: the key writes the whole worked solution there
function fillSolHTML(inst, skip){ // skip(i): a part whose solution is written somewhere else
  if (inst.type !== 'numerical' || !inst.parts) return inst.model ? `<div class="wk">${inst.model}</div>` : '';
  const multi = inst.parts.length > 1, ps = inst.parts.map((p, i) => [p, i]).filter(([, i]) => !(skip && skip(i)));
  if (!ps.length) return '';
  return `<div class="wk">${ps.map(([p, i]) => { let st = ''; try { st = p.kind === 'calc' ? solPartHTML(inst, i, {idea:false, compact:true}) || texChain(p, inst) : partAnsHTML(p); } catch {} return multi ? `<div class="wk-p"><span class="wk-pl">(${esc(p.label)})</span><div class="wk-pb">${st}</div></div>` : st; }).join('')}</div>`;
}
function paperOpen(cfg, extra, ver){
  const p = cfg.preview || {}, L = cfg.layout || {};
  const [w, h] = PAPER[p.paper] || PAPER.letter; const land = p.orientation === 'landscape';
  const mod = ver && ver.modified ? (ver.mod || defaultMod()) : null;
  const contrast = p.contrast || (mod && mod.contrast);
  const scale = mod && mod.largePrint ? Math.max(+p.scale || 100, 125) : (+p.scale || 100);
  const sf = {compact:0.75, normal:1, spacious:1.35}[L.spacing] || 1;
  const style = `--pw:${land ? h : w};--ph:${land ? w : h};--pm:${MARGINS[L.margins] || MARGINS.normal}in;--pf:${FONTS[p.font] || FONTS['Crimson Pro']};--ps:${scale / 100};--plh:${+p.lineHeight || 1.45};--sf:${sf};--acc:${contrast ? '#000' : (ACCENTS[p.accent] || ACCENTS.cobalt)}`;
  const fx = ` ss-${esc(p.secStyle || 'line')} sc-${esc(p.secColor || 'accent')} sa-${esc(p.secAlign || 'left')} si-${esc(p.secInst || 'italic')} hr-${esc(p.headRule || 'on')} qr-${esc(p.qRule || 'none')} qn-${esc(p.qNum || 'dot')}`;
  const lk = p.look === 'teacher' || p.look === 'ap' ? ' look-' + p.look : '';
  return `<div class="paper sp-${esc(L.spacing || 'normal')}${lk}${(cfg.vis || {}).noUnits !== false ? ' no-pu' : ''}${fx}${contrast ? ' hc' : ''}${p.figBW ? ' fig-bw' : ''}${extra ? ' ' + extra : ''}"${ver ? ` data-ver="${esc(ver.letter)}" data-pg="${esc(String(ver.code || ver.letter).replace(/[^A-Za-z0-9]/g, ''))}"` : ''} style="${style}">`;
}
function verLastOn(cfg){ const V = cfg.vis || {}; return !!V.version && V.verAt !== 'foot' && V.verAt !== 'title'; } // student copies show the version once, after the last question
function footerText(ver, cfg){
  const f = cfg.footer || {};
  if (f.show === false) return '';
  let t = cfg.title || 'Physics Exam';
  const vis = cfg.vis || {}; if (vis.version && (vis.verAt === 'foot' || vis.verAt === 'title')) t += ` — Version ${ver.letter}`; // by default the letter is only at the end of the test
  if (String(f.text || '').trim()) t += ` · ${f.text.trim()}`;
  return t;
}
function footerHTML(ver, cfg){
  const t = footerText(ver, cfg), pn = (cfg.footer || {}).pageNumbers !== false;
  if (!t && !pn) return '';
  return `<footer class="pfoot"><span>${esc(t)}</span>${pn ? '<span class="pfoot-pn">Page numbers are added when printing</span>' : ''}</footer>`;
}
function sectionPtsTxt(s){ const t = s.items.reduce((a, it) => a + it.points, 0); return `${s.items.length} question${s.items.length === 1 ? '' : 's'} · ${fmtNum(t)} pts`; }
// opts.fill = 'key' or 'rubric': the same pages with the answers written in (the paper stays a teacher paper: .key / .rubric)
function examHTML(ver, cfg, opts){
  const L = cfg.layout || {}, r = cfg.ref || {}, fill = opts && opts.fill;
  const qh = (it, cls) => questionHTML(it, cfg, fill ? fill + '-fill' : 'exam', cls); // a filled-in key adds nothing to the page, so it breaks where the test breaks
  let h = paperOpen(cfg, fill ? 'exam ' + fill + ' fkey' : 'exam', ver) + headerHTML(ver, cfg, 'exam', opts); // 'exam': numbered pages per version when printed, like the test
  if (r.position === 'start') h += refSheetHTML(cfg);
  let first = true;
  ver.sections.forEach((s, si) => {
    const pbSec = si > 0 && (L.pageBreak === 'section' || s.sec.newPage) ? ' pb' : '';
    const look = (s.sec.spacing ? ` sp-${esc(s.sec.spacing)}` : '') + (+s.sec.cols === 2 ? ' cols2' : '');
    h += `<section class="sec${pbSec}${look}" data-sec="${esc(s.sec.id)}"><div class="keep">`;
    const realSec = s.sec.id !== '_other' && opts && opts.editable ? (cfg.sections || []).findIndex(x => x.id === s.sec.id) : -1;
    if (s.sec.title) h += `<h2 class="sec-title"><span${realSec >= 0 ? ed(opts, `sections.${realSec}.title`) : ''}>${esc(s.sec.title)}</span>${cfg.vis && cfg.vis.qPoints ? `<span class="sec-pts">${sectionPtsTxt(s)}</span>` : ''}</h2>`;
    if (s.sec.instructions) h += `<p${realSec >= 0 ? edc(opts, `sections.${realSec}.instructions`, 'sec-inst') : ' class="sec-inst"'}>${richText(s.sec.instructions)}</p>`;
    if (+s.sec.cols === 2){ h += `</div><div class="sec-cols">${s.items.map(it => qh(it)).join('')}</div>`; first = false; }
    else s.items.forEach((it, j) => { const pbq = !first && L.pageBreak === 'question' ? ' pb' : ''; h += qh(it, pbq) + (j === 0 ? '</div>' : ''); first = false; });
    h += `</section>`;
  });
  if (cfg.brainDump && cfg.brainDump.on) h += `<section class="sec brain"><h2 class="sec-title"><span>${esc(cfg.brainDump.title || 'Brain Dump')}</span></h2><p class="sec-inst">${richText(cfg.brainDump.text || BRAIN_DEFAULT)}</p><div class="brain-space"></div></section>`;
  if (r.position === 'end' || !r.position) h += refSheetHTML(cfg);
  if (r.position === 'separate'){ const rs = refSheetHTML(cfg, true); if (rs) h += `<div class="pb"></div>${rs}`; }
  h += answersHTML(ver, cfg);
  if (verLastOn(cfg)) h += `<p class="ver-last" title="Version: only here, at the end of the test">${esc(ver.code || ver.letter)}</p>`;
  if (fill === 'rubric') h += rubricNotesHTML(ver, cfg);
  return h + footerHTML(ver, cfg) + `</div>`;
}
// The rubric's notes that have no box to sit in (the teacher's own steps, why each choice is right or wrong, notes):
// on their own pages after the test, so every page before them matches the student's page
function rubricNotesHTML(ver, cfg){
  const rows = []; ver.sections.forEach(s => s.items.forEach(it => { let rb = ''; try { rb = rubricBlock(it, {fill:true, cfg}); } catch {}
    try { boxSlots(it, cfg).filter(x => x.b.height === 'answer').forEach(x => { const kt = boxKeyOf(it, x.bk); if (kt && kt.rub) rb += `<p class="rub-note"><b>${x.pre ? esc(x.pre) + ' ' : ''}${esc(x.b.label || 'Answer')}${x.b.pts > 0 ? ` (${fmtNum(x.b.pts)} pt${x.b.pts === 1 ? '' : 's'})` : ''}:</b> ${kt.rub}</p>`; }); } catch {}
    if (rb) rows.push(`<div class="fk-note"><div class="fk-nn">${esc(String(it.num))}.<span class="fk-np">${fmtNum(it.points)} pt${it.points === 1 ? '' : 's'}</span></div><div class="fk-nb">${rb}</div></div>`); }));
  return rows.length ? `<section class="sec fk-notes pb"><h2 class="sec-title"><span>Rubric notes</span></h2>${rows.join('')}</section>` : '';
}
// The answer key and rubric: the student's own pages with each answer written in its box (the default),
// or the compact table ("Compact key (table)" on the toolbar, cfg.keyStyle 'table'). Every print path comes through these two.
function keyHTML(ver, cfg){ return cfg && cfg.keyStyle === 'table' ? keyTableHTML(ver, cfg) : examHTML(ver, cfg, {fill:'key'}); }
function rubricHTML(ver, cfg){ return cfg && cfg.keyStyle === 'table' ? rubricTableHTML(ver, cfg) : examHTML(ver, cfg, {fill:'rubric'}); }
function keyTableHTML(ver, cfg){
  const details = !!cfg.keyDetails;
  let h = paperOpen(cfg, 'key', null) + headerHTML(ver, cfg, 'key');
  h += `<table class="ktab"><thead><tr><th class="kn">#</th><th>Question</th><th>Answer</th><th class="kp">Pts</th></tr></thead><tbody>`;
  ver.sections.forEach(s => {
    if (s.sec.title) h += `<tr class="ksec"><td colspan="4">${esc(s.sec.title)}</td></tr>`;
    s.items.forEach(it => {
      let extra = '';
      if (details && it.vars.length) extra += `<div class="kdet">Given: ${it.vars.map(texGiven).join(', ')}</div>`;
      if (details && it.type === 'numerical') extra += it.parts.map((p, i) => { const st = solPartHTML(it, i, {idea:false, compact:true}); return `<div class="kdet">${st ? `<div class="tx-al"><span class="tx-lab">${esc(p.label)})</span><div class="sol-col">${st}</div></div>` : texChain(p, it, {label:esc(p.label) + ')'})}</div>`; }).join('');
      if (it.data) extra += dataKeyFig(it, 'dt-kmini', false);
      h += `<tr><td class="kn">${it.num}</td><td><span class="kt">${esc(it.title)}</span><span class="ktype">${TYPE_LABEL[it.type]}${it.level ? ' · ' + LEVEL_LABEL[it.level] : ''}${it.standards ? ' · ' + esc(it.standards) : ''}</span></td><td>${keyAnswer(it)}${extra}</td><td class="kp">${fmtNum(it.points)}</td></tr>`;
    });
  });
  h += `</tbody><tfoot><tr><td></td><td colspan="2">Total</td><td class="kp">${fmtNum(ver.total)}</td></tr></tfoot></table>`;
  return h + `</div>`;
}
// o.fill: under a question on the filled-in rubric. The box points and box solutions are in the boxes, so this keeps
// only the teacher's own steps, the choice notes and the note (and the worked solution when the question printed no boxes).
// A rubric's step points as they print and grade: when the question's points on this test changed, the steps scale to add to it
function rubricPts(it){
  const raw = (it.rubric || []).map(x => x.pts === '' || x.pts == null ? 0 : +x.pts || 0), sum = raw.reduce((a, x) => a + x, 0);
  return sum > 0 && Math.abs(sum - it.points) > 1e-9 ? ptsFit(it.ptsOld, it.points, raw) : raw;
}
function rubricBlock(it, o = {}){
  let rub = '';
  const fill = !!o.fill, boxes = fill && boxRowsOf(it, o.cfg || {}).length > 0;
  if (it.boxRubric && !fill) rub += `<div class="rub rub-boxes"><div class="rub-h">Points by work box <span class="muted">(${fmtNum(it.boxRubric.total)} pt${it.boxRubric.total === 1 ? '' : 's'})</span></div><ol class="rub-steps">${it.boxRubric.steps.map(st => `<li><span class="rchk"></span><span>${st.html}</span><span class="rub-pts">${fmtNum(st.pts)} pt${st.pts === 1 ? '' : 's'}</span></li>`).join('')}</ol></div>`;
  let main = '';
  if (!it.rubric.length && it.type === 'numerical'){
    if (!boxes && !(fill && it.fillPage)){
      main += `<div class="rub-h">Worked solution${solOf(it) ? '' : ' <span class="muted">(from formulas)</span>'}</div>`;
      if (it.vars.length) main += `<p class="rub-given"><b>Given:</b> ${it.vars.map(texGiven).join(', ')}</p>`;
      main += `<ol class="rub-steps">${it.parts.map((p, i) => { const st = solPartHTML(it, i); return `<li><span class="rchk"></span><span class="rub-tx">${st ? `<div class="tx-al"><span class="tx-lab">(${esc(p.label)})</span><div class="sol-col">${p.kind && p.kind !== 'calc' ? `<div class="sol-eq sol-fin"><span class="sol-ans">${partAnsHTML(p)}</span></div>` : ''}${st}</div></div>` : texChain(p, it, {label:'(' + esc(p.label) + ')'})}<span class="rub-meta">${tolText(p)} <span class="unr">unrounded ${isFinite(p.value) ? +p.value.toPrecision(6) : '—'}</span></span></span>${p.points !== '' ? `<span class="rub-pts">${fmtNum(p.points)} pt${p.points === 1 ? '' : 's'}</span>` : ''}</li>`; }).join('')}</ol>`;
    }
  } else {
    if (it.rubric.length){ const rp = rubricPts(it); main += `<div class="rub-h">${fill ? 'Rubric steps' : 'Worked solution'}</div><ol class="rub-steps">${it.rubric.map((st, i) => `<li><span class="rchk"></span><span>${texText(st.html)}</span>${st.pts !== '' ? `<span class="rub-pts">${fmtNum(rp[i])} pt${rp[i] === 1 ? '' : 's'}</span>` : ''}</li>`).join('')}</ol>`; }
    else if (!fill) main += `<div class="rub-h">Worked solution</div><p class="rub-ans">Answer: ${keyAnswer(it)}</p>`;
  }
  if (it.options && it.options.some(o => o.why)) main += `<ul class="why">${it.options.filter(o => o.why).map(o => `<li><b>${o.letter}</b>${o.correct ? ' (correct)' : ''}: ${o.why}</li>`).join('')}</ul>`;
  if (it.explanation) main += `<p class="rub-note"><b>Note:</b> ${it.explanation}</p>`;
  if (main) rub += `<div class="rub${fill ? ' rub-fill' : ''}">${main}</div>`;
  return rub;
}
function rubricTableHTML(ver, cfg){
  let h = paperOpen(cfg, 'rubric', null) + headerHTML(ver, cfg, 'rubric');
  ver.sections.forEach(s => {
    if (s.sec.title) h += `<h2 class="sec-title"><span>${esc(s.sec.title)}</span><span class="sec-pts">${sectionPtsTxt(s)}</span></h2>`;
    s.items.forEach(it => { h += questionHTML(it, cfg, 'rubric').replace(/<\/div><\/div>$/, rubricBlock(it) + '</div></div>'); });
  });
  return h + `</div>`;
}
/* ---------- Bubble answer sheet (and its key, to use as a grading overlay) ---------- */
function sheetItemHTML(it, key){
  const bub = (l, on, sq) => `<span class="sb${sq ? ' sq' : ''}${key && on ? ' on' : ''}">${l}</span>`;
  let body = '';
  switch (it.type){
    case 'multiple-choice': case 'multi-select': body = it.options.map(o => bub(o.letter, o.correct, it.multi)).join(''); break;
    case 'true-false': body = bub('T', it.answer) + bub('F', !it.answer); break;
    case 'numerical': body = it.parts.map(p => p.kind === 'choice' ? `<span class="sbox-w">${it.parts.length > 1 ? `<span class="sl">${esc(p.label)})</span>` : ''}${p.options.map(o => bub(o.letter, o.correct)).join('')}</span>` : p.kind === 'short' ? `<span class="sbox-w">${it.parts.length > 1 ? `<span class="sl">${esc(p.label)})</span>` : ''}<span class="muted sl">on the test</span></span>` : `<span class="sbox-w">${it.parts.length > 1 ? `<span class="sl">${esc(p.label)})</span>` : ''}<span class="sbox">${key ? `<span class="ans">${p.display}</span>` : ''}</span><span class="su">${esc(p.units)}</span></span>`).join(''); break;
    case 'fill-blank': body = it.blanks.map((b, i) => `<span class="sbox-w"><span class="sl">(${i + 1})</span><span class="sbox wide">${key ? `<span class="ans">${esc(b)}</span>` : ''}</span></span>`).join(''); break;
    case 'matching': body = it.left.map(l => `<span class="sbox-w"><span class="sl">${l.n}.</span><span class="sbox sm">${key ? `<span class="ans">${l.ans || ''}</span>` : ''}</span></span>`).join(''); break;
    case 'ranking': { const order = it.rankKey.split(/\s*[,<>=]\s*/); body = `<span class="sl">${it.rankEnds[0]}</span>` + it.items.map((_, i) => `<span class="sbox sm">${key ? `<span class="ans">${esc(order[i] || '')}</span>` : ''}</span>`).join('') + `<span class="sl">${it.rankEnds[1]}</span>`; break; }
    case 'label-diagram': body = it.labels.map(l => `<span class="sbox-w"><span class="sl">${l.n}.</span><span class="sbox wide">${key ? `<span class="ans">${esc(l.term)}</span>` : ''}</span></span>`).join(''); break;
    default: body = `<span class="muted sl">Answer on the test</span>`;
  }
  return `<div class="srow"><span class="sn">${it.num}</span><span class="sbody">${body}</span></div>`;
}
function answerSheetHTML(ver, cfg, key){
  let h = paperOpen(cfg, 'sheet' + (key ? ' sheetkey' : ''), ver) + headerHTML(ver, cfg, 'sheet', {key});
  ver.sections.forEach(s => {
    if (s.sec.title) h += `<h2 class="sec-title"><span>${esc(s.sec.title)}</span></h2>`;
    h += `<div class="sgrid">${s.items.map(it => sheetItemHTML(it, key)).join('')}</div>`;
  });
  if (key) h += `<p class="note">Print this key on a transparency (or hold it over a student’s sheet against a window) to grade the bubbles at a glance.</p>`;
  return h + `</div>`;
}
function csvForVersions(vers){
  const q = s => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const rows = [['Version','Number','Part','Section','Question','Topic','Level','Standards','Type','Points','Answer'].join(',')];
  vers.forEach(v => v.sections.forEach(s => s.items.forEach(it => {
    if (it.type === 'numerical' && it.parts.length > 1) it.parts.forEach(p => rows.push([v.letter, it.num, p.label, s.sec.title, it.title, it.topic, LEVEL_LABEL[it.level] || '', it.standards, TYPE_LABEL[it.type], p.points, `${p.plain}${p.units ? ' ' + p.units : ''}${tolText(p, true)}`].map(q).join(',')));
    else rows.push([v.letter, it.num, '', s.sec.title, it.title, it.topic, LEVEL_LABEL[it.level] || '', it.standards, TYPE_LABEL[it.type], it.points, keyAnswer(it, true)].map(q).join(','));
  })));
  return rows.join('\r\n');
}

/* ---------- Scoring typed-in responses ---------- */
const normWord = s => String(s ?? '').toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9.\-+]+/g, ' ').trim();
const lettersIn = s => String(s ?? '').toUpperCase().replace(/[^A-Z]/g, '').split('');
function partShare(it){
  const n = it.parts.length, sum = it.parts.reduce((a, p) => a + (p.points === '' ? 0 : +p.points), 0);
  return it.parts.map(p => it.parts.every(x => x.points !== '') && sum > 0 ? +p.points * it.points / sum : it.points / n);
}
// Each part's points as they print and are box graded: the parts' own points when they add to the question, else the question's points split in whole points
function partPts(it){
  const ps = it.parts || [], own = ps.map(p => p.points === '' ? NaN : +p.points);
  if (ps.length && own.every(x => isFinite(x) && x >= 0) && Math.abs(own.reduce((a, x) => a + x, 0) - it.points) < 1e-6) return own;
  return it.ptsOld ? partShare(it).map(x => Math.round(x * 100) / 100) : ptsRound(it.points, partShare(it));
}
function withinTol(p, x){
  if (!isFinite(x) || !isFinite(p.value)) return false;
  const t = +p.tol > 0 ? +p.tol : 0;
  const shown = parseFloat(String(p.plain).replace(/\s*×\s*10\^/, 'e'));
  if (t === 0) return Math.abs(x - p.value) <= 1e-9 * Math.max(1, Math.abs(p.value)) || (isFinite(shown) && Math.abs(x - shown) <= 1e-9 * Math.max(1, Math.abs(shown)));
  const lim = p.tolType === 'abs' ? t : Math.abs(p.value) * t / 100;
  return Math.abs(x - p.value) <= lim + 1e-12;
}
const parseNum = s => { const m = String(s ?? '').replace(/,/g, '').replace(/\s*[x×]\s*10\s*\^\s*/i, 'e').match(/[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i); return m ? parseFloat(m[0]) : NaN; };
// Optional checks on typed number answers: units and significant figures (penalties are % of that part's points)
var GRADE_OPTS = {units:false, unitPen:25, sig:false, sigPen:10, sigTol:1};
const UNIT_ALIAS = {meters:'m', meter:'m', metres:'m', metre:'m', seconds:'s', second:'s', sec:'s', secs:'s', newtons:'n', newton:'n', kilograms:'kg', kilogram:'kg', joules:'j', joule:'j', watts:'w', watt:'w', mps:'m/s', degrees:'°', degree:'°', deg:'°', volts:'v', volt:'v', amps:'a', amp:'a', ohms:'ω', ohm:'ω'};
function normUnit(u){
  const s = String(u ?? '').trim().toLowerCase().replace(/\s+per\s+/g, '/').replace(/[\s·*]+/g, '').replace(/\^2|\*\*2/g, '²').replace(/\^3/g, '³').replace(/s\^?-2$/, '/s²').replace(/s\^?-1$/, '/s').replace(/Ω/gi, 'ω').replace(/\.$/, '');
  return s.split('/').map(x => UNIT_ALIAS[x] || x).join('/');
}
function sigFigsOf(tok){
  const m = String(tok).replace(/^[-+]/, '').toLowerCase().split('e')[0]; if (!/\d/.test(m)) return 0;
  if (m.includes('.')){ const d = m.replace('.', '').replace(/^0+/, ''); return d.length || 1; }
  return m.replace(/^0+/, '').replace(/0+$/, '').length || 1;
}
function numCheck(p, seg){
  const out = {notes:[], pen:0}, s = String(seg ?? '').replace(/,/g, '').trim();
  const sci = s.replace(/\s*[x×]\s*10\s*\^\s*/i, 'e'), m = sci.match(/[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i); if (!m) return out;
  if (GRADE_OPTS.units && String(p.units || '').trim()){
    const after = sci.slice(m.index + m[0].length).trim();
    if (!after){ out.notes.push(`${p.label}) no units`); out.pen += +GRADE_OPTS.unitPen; }
    else if (normUnit(after) !== normUnit(p.units)){ out.notes.push(`${p.label}) units “${after}”, key has ${p.units}`); out.pen += +GRADE_OPTS.unitPen; }
  }
  if (GRADE_OPTS.sig && p.roundMode === 'sig'){ const want = p.d == null ? 3 : p.d, got = sigFigsOf(m[0]); if (Math.abs(got - want) > (+GRADE_OPTS.sigTol || 0)){ out.notes.push(`${p.label}) ${got} sig figs, key has ${want}`); out.pen += +GRADE_OPTS.sigPen; } }
  return out;
}
function scoreItem(it, resp, over){
  const max = it.points;
  if (over != null && over !== '' && isFinite(+over)) { const pts = Math.max(0, Math.min(max, +over)); return {pts, max, state:pts >= max ? 'right' : pts > 0 ? 'partial' : 'wrong', manual:true}; }
  const r = String(resp ?? '').trim();
  if (!r) return {pts:0, max, state:'blank'};
  const frac = f => { const pts = Math.round(max * Math.max(0, Math.min(1, f)) * 100) / 100; return {pts, max, state:f >= 1 - 1e-9 ? 'right' : f > 0 ? 'partial' : 'wrong'}; };
  switch (it.type){
    case 'multiple-choice': { const c = it.options.filter(o => o.correct).map(o => o.letter); return frac(c.includes(lettersIn(r)[0]) ? 1 : 0); }
    case 'multi-select': { const c = new Set(it.options.filter(o => o.correct).map(o => o.letter)), g = new Set(lettersIn(r));
      let right = 0, wrong = 0; g.forEach(l => c.has(l) ? right++ : wrong++);
      if (it.scoring === 'all') return frac(right === c.size && !wrong ? 1 : 0);
      return frac((right - wrong) / (c.size || 1)); }
    case 'true-false': { const t = /^t/i.test(r) ? true : /^f/i.test(r) ? false : null; return frac(t === it.answer ? 1 : 0); }
    case 'numerical': { const vals = r.split(/[;|\n]/), sh = partPts(it); let pts = 0, hand = false; const notes = [];
      it.parts.forEach((p, i) => { const v = String(vals[i] ?? '').trim();
        if (p.kind === 'choice'){ if (p.options.some(o => o.correct && o.letter === lettersIn(v)[0])) pts += sh[i]; return; }
        if (p.kind === 'short'){ const n = /^[\d.]+$/.test(v) ? +v : NaN; if (isFinite(n)) pts += Math.max(0, Math.min(sh[i], n)); else if (v) hand = true; return; }
        if (!withinTol(p, parseNum(vals[i]))) return; const ck = GRADE_OPTS.units || GRADE_OPTS.sig ? numCheck(p, vals[i]) : {pen:0, notes:[]}; pts += sh[i] * Math.max(0, 1 - ck.pen / 100); notes.push(...ck.notes); });
      const res = frac(pts / (max || 1)); if (notes.length){ res.notes = notes; if (res.state === 'right') res.state = 'partial'; }
      if (hand){ res.state = 'manual'; res.notes = (res.notes || []).concat('A written part needs your points: type them in its place, or tick the rubric'); } return res; }
    case 'fill-blank': { const v = r.split(/[;|\n]/); let ok = 0; it.blanks.forEach((b, i) => { if (normWord(v[i]) && normWord(v[i]) === normWord(b)) ok++; }); return frac(ok / (it.blanks.length || 1)); }
    case 'label-diagram': { const v = r.split(/[;|\n]/); let ok = 0; it.labels.forEach((l, i) => { if (normWord(v[i]) && normWord(v[i]) === normWord(l.term)) ok++; }); return frac(ok / (it.labels.length || 1)); }
    case 'matching': { const g = lettersIn(r); let ok = 0; it.left.forEach((l, i) => { if (g[i] && g[i] === l.ans) ok++; }); return frac(ok / (it.left.length || 1)); }
    case 'ranking': { const g = lettersIn(r).join(''); const groups = it.rankKey.split(/\s*[<>,]\s*/).map(x => x.split(/\s*=\s*/));
      let i = 0, good = g.length === it.items.length;
      groups.forEach(gr => { const seg = g.slice(i, i + gr.length).split('').sort().join(''); if (seg !== gr.slice().sort().join('')) good = false; i += gr.length; });
      return frac(good ? 1 : 0); }
    case 'short-answer': { const n = parseNum(r); return isFinite(n) ? frac(n / (max || 1)) : {pts:0, max, state:'manual'}; }
  }
  return {pts:0, max, state:'blank'};
}
function responseHint(it){
  switch (it.type){
    case 'multiple-choice': return 'Letter, e.g. B';
    case 'multi-select': return 'Letters, e.g. AC';
    case 'true-false': return 'T or F';
    case 'numerical': return it.parts.some(p => p.kind !== 'calc') ? `Answers separated by ; (${it.parts.map(p => p.kind === 'choice' ? p.label + ': letter' : p.kind === 'short' ? p.label + ': points earned' : p.label).join('; ')})` : it.parts.length > 1 ? `Values separated by ; (${it.parts.map(p => p.label).join('; ')})` : 'Number';
    case 'fill-blank': return `Words separated by ; (${it.blanks.length})`;
    case 'label-diagram': return `Labels separated by ; (${it.labels.length})`;
    case 'matching': return `Letters in order, e.g. ${it.left.map(l => l.ans).join('')}`;
    case 'ranking': return 'Letters in order';
    case 'short-answer': return `Points earned (0–${fmtNum(it.points)})`;
  }
  return '';
}

/* ---------- Near-duplicate detection ---------- */
const QTOK_CACHE = new WeakMap(); // the word set only changes when the question's text does
function qTokens(q){
  const t = [q.stem, (q.options || []).map(o => o.text).join(' '), (q.parts || []).map(p => p.prompt + ' ' + (p.expr || '') + ' ' + (p.model || '') + ' ' + (p.options || []).map(o => o.text).join(' ')).join(' '), (q.pairs || []).map(p => p.left + ' ' + p.right).join(' '), (q.items || []).map(i => i.text).join(' ')].join(' ');
  const c = QTOK_CACHE.get(q); if (c && c.t === t) return c.s;
  const set = new Set(t.toLowerCase().replace(/\{[^{}]*\}|\[\[|\]\]|<[^>]+>/g, ' ').replace(/[^a-z0-9θμλΔ]+/g, ' ').split(' ').filter(w => w.length > 2));
  if (q && typeof q === 'object') QTOK_CACHE.set(q, {t, s:set}); return set;
}
function similarity(a, b){
  const A = qTokens(a), B = qTokens(b); if (!A.size || !B.size) return 0;
  let n = 0; A.forEach(w => { if (B.has(w)) n++; });
  return n / (A.size + B.size - n);
}
function findDuplicates(bank, min){
  const out = [], toks = bank.map(q => qTokens(q));
  for (let i = 0; i < bank.length; i++) for (let j = i + 1; j < bank.length; j++){
    const A = toks[i], B = toks[j]; if (!A.size || !B.size) continue;
    let n = 0; A.forEach(w => { if (B.has(w)) n++; }); const sim = n / (A.size + B.size - n);
    if (sim >= (min || 0.6)) out.push({a:bank[i], b:bank[j], sim});
  }
  return out.sort((x, y) => y.sim - x.sim);
}

/* ---------- Corrections handout ---------- */
function correctionsHTML(ver, cfg, name, resp, per){
  const items = ver.sections.flatMap(s => s.items);
  const missed = items.map((it, j) => ({it, r:per[j]})).filter(x => x.r.pts < x.r.max - 1e-9);
  const got = per.reduce((a, r) => a + r.pts, 0), outOf = per.reduce((a, r) => a + r.max, 0);
  let h = paperOpen(cfg, 'exam corr', ver) + `<header class="xh xh-lines"><div class="xh-row"><div><h1>Test corrections</h1><p class="xh-meta">${esc(cfg.title || 'Physics Exam')} · Version ${esc(ver.letter)}</p></div><span class="ver-badge">${esc(name || 'Student')}</span></div>
    <div class="fields"><span class="f"><span class="fl">Score</span><span>${fmtNum(Math.round(got * 100) / 100)} / ${fmtNum(outOf)}</span></span><span class="f"><span class="fl">Questions to correct</span><span>${missed.length}</span></span></div>
    <p class="xh-dir"><b>Directions:</b> For each question, rework it in the box and explain what you will do differently next time.</p></header>`;
  if (!missed.length) h += `<p><b>Every question is correct. Nice work!</b></p>`;
  missed.forEach(({it, r}) => {
    const shown = Object.assign({}, it, {boxes:[], partBoxes:null, fillPage:false, blank:null});
    h += questionHTML(shown, Object.assign({}, cfg, {vis:Object.assign({}, cfg.vis, {qPoints:true})}), 'exam').replace(/<\/div><\/div>$/, `<p class="your">Your answer: ${esc(String(resp[it.num] ?? '').trim() || 'blank')} · ${fmtNum(r.pts)} of ${fmtNum(r.max)} pts</p><div class="redo"><span class="redo-l">Rework</span></div><div class="explain"><span>What I will do differently:</span><span class="line"></span></div></div></div>`);
  });
  return h + `</div>`;
}

/* ---------- Item-analysis statistics ---------- */
function pearson(xs, ys){
  const n = xs.length; if (n < 3) return null;
  const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++){ const dx = xs[i] - mx, dy = ys[i] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
  if (sxx < 1e-12 || syy < 1e-12) return null;
  return sxy / Math.sqrt(sxx * syy);
}
const variance = a => { const n = a.length; if (n < 2) return 0; const m = a.reduce((x, y) => x + y, 0) / n; return a.reduce((x, y) => x + (y - m) * (y - m), 0) / (n - 1); };
// Cronbach's alpha (equals KR-20 when every item is right/wrong). rows: students, cols: item scores in points.
function cronbachAlpha(rows){
  const k = rows.length ? rows[0].length : 0; if (k < 2 || rows.length < 3) return null;
  const itemVar = Array.from({length:k}, (_, j) => variance(rows.map(r => r[j]))).reduce((a, b) => a + b, 0);
  const totVar = variance(rows.map(r => r.reduce((a, b) => a + b, 0)));
  if (totVar < 1e-12) return null;
  return k / (k - 1) * (1 - itemVar / totVar);
}
function alphaIfRemoved(rows){
  const k = rows.length ? rows[0].length : 0;
  return Array.from({length:k}, (_, j) => cronbachAlpha(rows.map(r => r.filter((_, i) => i !== j))));
}
const alphaLabel = a => a == null ? 'Not enough data' : a >= 0.8 ? 'Good' : a >= 0.7 ? 'Acceptable' : a >= 0.6 ? 'Questionable' : 'Poor';
// Common mistakes: wrong-answer formulas a teacher names on a question, matched against a student's number
function instScope(inst){ const sc = Object.create(null); if (inst && 'g' in inst) Object.defineProperty(sc, '__g', {value:inst.g, enumerable:false, writable:true, configurable:true}); if (inst.data){ const D = inst.data; sc.slope = D.fit.m; sc.intercept = D.fit.b; sc.r2 = D.fit.r2; D.xs.forEach((v, i) => { sc['x' + (i + 1)] = v; }); D.ys.forEach((v, i) => { sc['y' + (i + 1)] = v; }); } (inst.vars || []).forEach(v => { sc[v.name] = v.value; }); (inst.allParts || inst.parts || []).forEach(p => { sc['ans_' + (p.label0 || p.label)] = p.value; }); return sc; }   // ans_a is always the question's own part (a), even when some parts are hidden
function mistakeMatch(inst, partIdx, x){
  const p = (inst.parts || [])[partIdx], list = (inst.q && inst.q.mistakes) || []; if (!p || p.kind !== 'calc' || !isFinite(x) || withinTol(p, x)) return null;
  const sc = instScope(inst);
  const first = (inst.allParts || inst.parts)[0] || {};
  for (const m of list){ if (!m || !String(m.expr || '').trim() || String(m.part || first.label0 || first.label) !== (p.label0 || p.label)) continue;
    let val; try { val = Expr.evaluate(m.expr, sc); } catch { continue; }
    if (!isFinite(val) || withinTol(p, val)) continue;
    const t = +p.tol > 0 ? +p.tol : 2, lim = p.tolType === 'abs' ? t : Math.abs(val) * t / 100;
    if (Math.abs(x - val) <= Math.max(lim, Math.abs(val) * 0.01) + 1e-12) return m; }
  return null;
}

// A student's equation in the problem's symbols ("v0 t + ½ a t²", "m g sin θ") -> its value with this problem's numbers
const SUB_D = '₀₁₂₃₄₅₆₇₈₉';
function eqSymbols(inst){
  const out = [], seen = new Set(), add = (d, n) => { if (d && !seen.has(d)){ seen.add(d); out.push({d, n}); } };
  (inst.vars || []).filter(v => v && v.name && isFinite(v.value) && v.word === undefined).forEach(v => { const m = /^([A-Za-z]+?)_?(\d+|[A-Za-z]+)?$/.exec(v.name) || [v.name, v.name, ''];
    let base = GREEK[m[1]] || m[1], sub = m[2] || ''; if (GREEK[v.name]){ base = GREEK[v.name]; sub = ''; }
    const d = base + (/^\d+$/.test(sub) ? [...sub].map(c => SUB_D[+c]).join('') : sub ? '_' + sub : '');
    add(d, v.name); add(v.name, v.name); if (sub) add(m[1] + sub, v.name); });
  if (!out.some(x => x.d === 'g')) add('g', '__gv');
  return out;
}
function eqStudent(str, inst, G){
  const syms = eqSymbols(inst).sort((a, b) => b.d.length - a.d.length), FNS = ['asind', 'acosd', 'atand', 'sind', 'cosd', 'tand', 'sqrt', 'abs', 'ln', 'log10', 'log', 'exp'];
  let s = String(str || '').trim().replace(/^[A-Za-zα-ωΑ-Ω_₀-₉0-9 ]{1,12}=/, '').replace(/[×·]/g, '*').replace(/[−–]/g, '-').replace(/÷/g, '/').replace(/²/g, '^2').replace(/³/g, '^3').replace(/½/g, '(1/2)').replace(/√/g, 'sqrt').replace(/π/g, ' pi ')
    .replace(/\b(a?)(sin|cos|tan)\s*\(/g, '$1$2d(').replace(/\b(a?)(sin|cos|tan)\s+([A-Za-zα-ωθ]\S*)/g, '$1$2d($3)');
  if (!s) return {err:'Type an equation first.'};
  const parts = []; let i = 0;
  while (i < s.length){ const c = s[i];
    if (/\s/.test(c)){ i++; continue; }
    if (/[\d.]/.test(c)){ const m = /^\d*\.?\d+(e[-+]?\d+)?/i.exec(s.slice(i)); parts.push({t:'n', v:m[0]}); i += m[0].length; continue; }
    if ('+-*/^(),'.includes(c)){ parts.push({t:c === '(' ? '(' : c === ')' ? ')' : 'o', v:c}); i++; continue; }
    const fn = FNS.find(f => s.startsWith(f, i) && /^\s*\(/.test(s.slice(i + f.length))); if (fn){ parts.push({t:'f', v:fn}); i += fn.length; continue; }
    if (s.startsWith('pi', i) && !syms.some(x => s.startsWith(x.d, i) && x.d.length > 2)){ parts.push({t:'v', v:'pi'}); i += 2; continue; }
    const sy = syms.find(x => s.startsWith(x.d, i)); if (sy){ parts.push({t:'v', v:sy.n}); i += sy.d.length; continue; }
    const bad = /^[^\s\d.+\-*/^(),]+/.exec(s.slice(i)); return {err:`I don’t know the symbol “${bad ? bad[0] : c}”. Use the symbols from the problem.`}; }
  let e = ''; parts.forEach((p, k) => { const q = parts[k - 1]; if (q && (q.t === 'n' || q.t === 'v' || q.t === ')') && (p.t === 'n' || p.t === 'v' || p.t === '(' || p.t === 'f')) e += '*'; e += p.v; });
  const sc = instScope(inst); sc.__gv = G == null ? 9.81 : G;
  try { const v = Expr.evaluate(e, sc); return isFinite(v) ? {v, e} : {err:'That equation doesn’t give a number.'}; } catch (x){ return {err:'I couldn’t read that equation. Check the brackets and operators.'}; }
}
// Common slips any calculation can have, found without the teacher naming them: calculator in radians,
// sine for cosine, a flipped fraction, a missing square or root, a missing factor of 2
function autoSlip(inst, partIdx, x){
  const p = (inst.parts || [])[partIdx]; if (!p || (p.kind && p.kind !== 'calc') || !isFinite(x) || !isFinite(p.value) || p.value === 0 || withinTol(p, x)) return '';
  const t = +p.tol > 0 ? +p.tol : 2, near = val => isFinite(val) && !withinTol(p, val) && Math.abs(x - val) <= Math.max(p.tolType === 'abs' ? t : Math.abs(val) * t / 100, Math.abs(val) * 0.01) + 1e-12;
  const ex = String((p.raw && p.raw.expr) || ''), sc = instScope(inst);
  const ev = e => { try { return Expr.evaluate(e, sc); } catch { return NaN; } };
  if (/\b(sind|cosd|tand)\s*\(/.test(ex) && near(ev(ex.replace(/\b(sin|cos|tan)d\s*\(/g, '$1(')))) return 'Your calculator looks like it’s in radians mode. Switch it to degrees and try again.';
  if (/\b(asind|acosd|atand)\s*\(/.test(ex) && near(ev(ex.replace(/\ba(sin|cos|tan)d\s*\(/g, 'a$1(')))) return 'Your calculator looks like it’s in radians mode. Switch it to degrees and try again.';
  if (/\b(sind|cosd)\s*\(/.test(ex) && near(ev(ex.replace(/\b(sin|cos)d\s*\(/g, m => m[0] === 's' ? 'cosd(' : 'sind(')))) return 'Check whether this needs sine or cosine. Look at which side of the triangle you want.';
  const v = p.value, a = Math.abs(v);
  if (a > 1.05 || a < 0.95){
    if (near(1 / v)) return 'Your answer is upside down. Check which quantity goes on top of the fraction.';
    if (near(v * v) || near(-v * v)) return 'Your answer is the square of the right one. Did you forget a square root, or square something you shouldn’t have?';
    if (near(Math.sqrt(a)) || near(-Math.sqrt(a))) return 'Your answer is the square root of the right one. Did you forget to square something?'; }
  if (near(v * 2)) return 'You’re off by a factor of 2. Check for a ½ or a 2 in the equation.';
  if (near(v / 2)) return 'You’re off by a factor of 2. Check for a ½ or a 2 in the equation.';
  return '';
}

/* ---------- The teacher's symbols (Settings → Symbols) ----------
   A teacher can type, in LaTeX, how a quantity looks: v_i or v_0 for the initial velocity, F_f or f for friction, \Sigma F for the net
   force... SYM_Q lists the quantities, with the names the bank uses for each (v0, v_0, vi, v_i all mean the initial velocity). A letter
   that also names other things (N, W, T, f) counts only with the right unit. Any other symbol can be swapped by how it looks (r: v_0 → u).
   SYM_STY is {q:{key:latex}, r:[[from, to]]}, or null when the teacher hasn't set any, and then nothing changes. Student pages get it
   from the link (sy), so they match the teacher's keys. Solutions mark each quantity with a token, "§key|sub|name", that symHTML draws. */
var SYM_STY = null, SYM_R = {};
const SYM_N = u => u === 'N' || u === 'kN';
// [key, unit, quantity, PhysGen's symbol, common choices, names that always mean it, names that mean it only when the unit test passes, unit test]
// A name's first bracket is an extra subscript (F_NA is the normal force on A), added to the teacher's symbol.
const SYM_Q = [
  ['v0', 'Kinematics', 'Initial velocity', 'v_0', ['v_0', 'v_i', 'v_o', 'u'], /^v_?[0io]$/],
  ['vf', 'Kinematics', 'Final velocity', 'v_f', ['v_f', 'v', 'v_{\\text{f}}'], /^v_?f$/],
  ['v0x', 'Kinematics', 'Initial velocity, x part', 'v_{0x}', ['v_{0x}', 'v_{ix}', 'v_{x0}', 'v_{xi}'], /^v_?[0i]_?x$/],
  ['v0y', 'Kinematics', 'Initial velocity, y part', 'v_{0y}', ['v_{0y}', 'v_{iy}', 'v_{y0}', 'v_{yi}'], /^v_?[0i]_?y$/],
  ['vavg', 'Kinematics', 'Average velocity', 'v_{\\text{avg}}', ['v_{\\text{avg}}', '\\bar{v}', 'v_{\\text{av}}'], /^v_?avg$/],
  ['x0', 'Kinematics', 'Starting position', 'x_0', ['x_0', 'x_i'], /^x_?[0i]$/],
  ['xf', 'Kinematics', 'Final position', 'x_f', ['x_f', 'x'], /^x_?f$/],
  ['dx', 'Kinematics', 'Displacement', '\\Delta x', ['\\Delta x', 'd', 's', 'x'], /^d_?x$/],
  ['dy', 'Kinematics', 'Vertical displacement', '\\Delta y', ['\\Delta y', 'h', 'y'], /^d_?y$/],
  ['dt', 'Kinematics', 'Time interval', '\\Delta t', ['\\Delta t', 't'], /^dt$/],
  ['fric', 'Forces', 'Friction', 'f', ['f', 'F_f', 'F_{fr}'], /^F_f$/, /^f$/, SYM_N],
  ['fk', 'Forces', 'Kinetic friction', 'f_k', ['f_k', 'F_{fk}', 'F_{f,k}', 'F_k'], /^(?:f_k|F_fk)$/],
  ['fs', 'Forces', 'Static friction', 'f_s', ['f_s', 'F_{fs}', 'F_{f,s}', 'F_s'], /^F_fs$/, /^f_s$/, SYM_N],
  ['fsmax', 'Forces', 'Largest static friction', 'f_{\\text{max}}', ['f_{\\text{max}}', 'f_{s,\\text{max}}', 'F_{fs,\\text{max}}'], null, /^f_s?max$/, SYM_N],
  ['norm', 'Forces', 'Normal force', 'F_N', ['F_N', 'N', 'n', 'F_n'], /^F_N([A-Z0-9]?)$/, /^(?:N|n|F_n)_?([A-Z0-9]?)$/, SYM_N],
  ['grav', 'Forces', 'Weight (force of gravity)', 'F_g', ['F_g', 'W', 'w', 'F_w', 'mg'], /^F_g([A-Z0-9]?)$/, /^[Ww]_?([A-Z0-9]?)$/, SYM_N],
  ['tens', 'Forces', 'Tension', 'F_T', ['F_T', 'T', 'F_t'], /^F_T([A-Z0-9]?)$/, /^T_?([A-Z0-9]?)$/, SYM_N],
  ['net', 'Forces', 'Net force', 'F_{\\text{net}}', ['F_{\\text{net}}', '\\Sigma F', 'F_{\\text{NET}}'], /^F_net$/],
  ['Fc', 'Circular motion', 'Centripetal force', 'F_c', ['F_c', 'F_{\\text{c}}', 'F_{\\text{net}}'], /^F_c$/],
  ['ac', 'Circular motion', 'Centripetal acceleration', 'a_c', ['a_c', 'a_{\\text{c}}'], /^a_c$/],
  ['KE', 'Energy', 'Kinetic energy', 'KE', ['KE', 'K', 'E_k', 'E_K'], /^KE_?([0-9if]?)$/],
  ['PEg', 'Energy', 'Gravitational potential energy', 'PE_g', ['PE_g', 'U_g', 'GPE', 'E_g', 'PE'], /^(?:PE_g|GPE|U_g)$/],
  ['PEs', 'Energy', 'Elastic (spring) potential energy', 'PE_s', ['PE_s', 'U_s', 'EPE', 'E_e'], /^(?:PE_s|EPE|U_s)$/],
  ['V', 'Electricity', 'Potential difference (voltage)', 'V', ['V', '\\Delta V'], null, /^V_?([0-9A-Z]?)$/, u => u === 'V'],
  ['emf', 'Electricity', 'Emf', '\\varepsilon', ['\\varepsilon', '\\epsilon', 'V', 'E'], /^(?:emf|eps)$/]
].map(([k, g, name, def, ch, n, nu, ut]) => ({k, g, name, def, ch, n, nu, ut}));
const SYM_BY = Object.fromEntries(SYM_Q.map(q => [q.k, q]));
// Keep only real entries; null when nothing is set
function symStyleClean(o){
  if (!o || typeof o !== 'object') return null;
  const L = x => typeof x === 'string' ? x.trim().slice(0, 60) : '', q = {}, r = [];
  if (o.q && typeof o.q === 'object') Object.keys(o.q).forEach(k => { if (SYM_BY[k] && L(o.q[k])) q[k] = L(o.q[k]); });
  if (Array.isArray(o.r)) o.r.slice(0, 40).forEach(x => { if (Array.isArray(x) && L(x[0]) && L(x[1])) r.push([L(x[0]), L(x[1])]); });
  return Object.keys(q).length || r.length ? {q, r} : null;
}
function symStyleSet(o){
  SYM_STY = symStyleClean(o); SYM_R = {};
  if (SYM_STY) SYM_STY.r.forEach(([a, b]) => { const k = symKeyHTML(texLatex(a)); if (k) SYM_R[k] = b; });
  return SYM_STY;
}
const symOrig = x => { const s = String(x ?? ''); return s[0] === '§' ? s.split('|').slice(2).join('|') : s; };   // a token's own name: f_k for §fk||f_k
// How a symbol looks, as plain text with _ for a subscript: <i>v</i><sub>0</sub> → v_0. Two symbols that look the same get the same key.
const symKeyHTML = h => String(h || '').replace(/<sub>(.*?)<\/sub>/g, (m, a) => '_' + a.replace(/<[^>]+>/g, '')).replace(/<sup>.*?<\/sup>/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;|[\s​]/g, '');
// The token for a quantity's name, or ''. unit is the quantity's unit ('' when unknown: then only names that always mean it count).
function symTok(name, unit){
  const n = String(name || '');
  for (const q of SYM_Q){ const m = q.n && q.n.exec(n) || q.nu && q.ut(unit) && q.nu.exec(n); if (m) return `§${q.k}|${m[1] || ''}|${n}`; }
  return '';
}
// The teacher's LaTeX for a quantity, with an extra subscript (F_N plus A is F_{NA}; W plus A is W_{A})
function symAddSub(l, x){
  if (!x) return l;
  let m; if ((m = /^(.*)_\{([^{}]*)\}$/.exec(l))) return `${m[1]}_{${m[2]}${x}}`;
  if ((m = /^(.*)_([A-Za-z0-9])$/.exec(l))) return `${m[1]}_{${m[2]}${x}}`;
  return /^[A-Za-z]$|^\\[A-Za-z]+$/.test(l) ? `${l}_{${x}}` : `{${l}}_{${x}}`;
}
const symLatexFor = (k, x) => { const l = SYM_STY && SYM_STY.q[k]; return l ? symAddSub(l, x) : ''; };
const symTeX = l => texLatex(l).replace(/^<span class="tx txl">/, '<span class="txl">');   // LaTeX as math inside a formula
// LaTeX as a diagram label (drawTextSpans reads _ and ^): \text{net} → net, \Sigma → Σ, \vec{v} → v
function symLatexLabel(l){
  return String(l).replace(/\\(?:text|mathrm|mathit|mathbf|textrm|operatorname|vec|overrightarrow|mathcal)\s*\{([^{}]*)\}/g, '$1').replace(/\\(?:bar|overline)\s*\{([^{}]*)\}/g, '$1̄')
    .replace(/\\([A-Za-z]+)\s*/g, (m, n) => TEXL_SYM[n] || TEXL_UP[n] || '').replace(/\\[,;:! ]/g, ' ').trim();
}
// Text with symbols written out (F_N, v₀, F_{net}): each one the teacher changed is swapped. tex: the text is LaTeX (concept notes),
// else HTML (teacher text, read by subs). A letter alone (N, W, T) is left. F_g is left in universal gravitation (G m₁m₂/r²), and
// f_s where nothing mentions friction (it is a source frequency in the Doppler effect).
const SYM_TXT_RE = /(^|[^A-Za-z0-9_\\])([A-Za-z]{1,3})(?:_(\{(?:[^{}]|\{[^{}]*\}){1,24}\}|[A-Za-z0-9]{1,6})|([₀-₉ᵢₒₓᵧₖₛₜ]{1,3}))(?![A-Za-z0-9_₀-₉])/g;
const SYM_UNI = {'₀':'0', '₁':'1', '₂':'2', '₃':'3', '₄':'4', '₅':'5', '₆':'6', '₇':'7', '₈':'8', '₉':'9', 'ᵢ':'i', 'ₒ':'o', 'ₓ':'x', 'ᵧ':'y', 'ₖ':'k', 'ₛ':'s', 'ₜ':'t'};
function symText(h, tex){
  if (!SYM_STY || !h) return h;
  const s = String(h), grav = !/\bG ?[mM(*·⋅]|\bGm|G\s*\\frac|\\frac\{G/.test(s), unit = /fric|μ|\\mu|mu_/i.test(s) ? 'N' : '';
  const keep = [], put = l => { keep.push(tex ? (/^[A-Za-z]+(?:_(?:\{[^{}]*\}|[A-Za-z0-9]))?$/.test(l) ? l : `{${l}}`) : texLatex(l)); return `\u0001${keep.length - 1}\u0002`; };   // a swapped symbol isn't read again
  const lat = (name, u) => { const t = symTok(name, u).split('|'), k = t[0].slice(1); return k && !(k === 'grav' && !grav) ? symLatexFor(k, t[1]) : ''; };
  let out = s;
  // LaTeX (equation sheets, concept notes) also writes some quantities without a subscript: \Delta x, \Sigma F, KE, f = \mu F_N, V = IR
  if (tex){
    const one = (re, name, u) => { out = out.replace(re, (all, ...g) => { const pre = typeof g[0] === 'string' ? g[0] : '', l = lat(name(all.slice(pre.length)), u); return l ? pre + put(l) : all; }); };
    one(/\\Delta\s*[xyt](?![A-Za-z_])/g, m => 'd' + m.slice(-1));
    one(/\\Sigma\s*F(?![A-Za-z_])/g, () => 'F_net');
    one(/(^|[^A-Za-z\\{_])KE(?![A-Za-z_])/g, () => 'KE');
    one(/(^|[^A-Za-z\\{_])f(?=\s*(?:=|\\le|\\leq|≤)\s*\\mu)/g, () => 'f', 'N');
    if (/(^|[^A-Za-z\\])I(?![A-Za-z])|IR|IV/.test(out)) one(/(?<!\\Delta\s*)(^|[^A-Za-z\\{_]|I)V(?![A-Za-z_])/g, () => 'V', 'V');   // V beside a current is a voltage (not a volume)
  }
  out = out.replace(SYM_TXT_RE, (all, pre, base, sub, uni) => {
    const sb = sub ? sub.replace(/^\{|\}$/g, '').replace(/\\(?:text|mathrm)\{([^{}]*)\}/g, '$1') : [...uni].map(c => SYM_UNI[c]).join('');
    if (/[^A-Za-z0-9,]/.test(sb)) return all;
    const l = lat(base + '_' + sb, unit) || SYM_R[base + '_' + sb] || '';
    return l ? pre + put(l) : all;
  });
  return keep.length ? out.replace(/\u0001(\d+)\u0002/g, (m, i) => keep[+i]) : out;
}
const symLatex = src => symText(src, true);
// A diagram arrow's label: the whole label is one quantity. On a force arrow a letter alone counts (an arrow labeled T is a tension).
function symLabel(label){
  if (!SYM_STY) return label;
  const s = String(label ?? '').trim(), n = s.replace(/^\\vec\{(.+)\}$/, '$1').replace(/_\{(\w+)\}$/, '_$1');
  if (s === 'mg') return label;
  const t = symTok(n, 'N').split('|'), k = t[0].slice(1);
  let l = k ? symLatexFor(k, t[1]) : '';
  if (!l){ const m = /^([A-Za-z]+)_(\w+)$/.exec(n); l = SYM_R[m ? m[1] + '_' + m[2] : n] || ''; }
  return l ? symLatexLabel(l) : label;
}
/* ---------- Readable math for worked solutions: "mu*m*9.8*cosd(theta)" -> μ · m · g · cos θ ---------- */
const GREEK = {al:'α', alpha:'α', beta:'β', gamma:'γ', delta:'δ', Delta:'Δ', epsilon:'ε', eps:'ε', eta:'η', theta:'θ', th:'θ', lambda:'λ', lam:'λ', mu:'μ', nu:'ν', rho:'ρ', sigma:'σ', tau:'τ', phi:'φ', omega:'ω', Omega:'Ω', Phi:'Φ', pi:'π'};
const SYM_WORDS = new Set(['up', 'down', 'dir', 'who', 'rpm', 'kV', 'max', 'min', 'avg', 'net', 'tot', 'sum', 'out', 'in', 'eff', 'KE', 'PE', 'ME', 'GPE', 'EPE', 'emf', 'hc']);   // hc is h times c, not h with a subscript
function symHTML(name){
  name = String(name);
  if (name[0] === '§'){ const t = name.slice(1).split('|'), l = t[0] ? symLatexFor(t[0], t[1]) : ''; return l ? symTeX(l) : symHTML1(t.slice(2).join('|')); }   // a quantity's token (an empty key keeps the name as it is)
  if (SYM_STY){ const t = symTok(name, ''); if (t) return symHTML(t); }
  return symHTML1(name);
}
// A symbol the teacher swapped by how it looks (Settings → Symbols, any other symbol), else PhysGen's own
function symHTML1(name){ const h = symHTML0(name); if (!SYM_STY || !SYM_STY.r.length) return h; const l = SYM_R[symKeyHTML(h)]; return l ? symTeX(l) : h; }
function symHTML0(name){
  name = String(name);
  if (/^ans_/.test(name)) return `<span class="ansref">answer (${esc(name.slice(4))})</span>`;
  if (name[0] === '"') return `<span class="tx-up">${esc(name.replace(/^"|"$/g, ''))}</span>`;   // a label in words, like "% error"
  let base = name, sub = '', m;
  if ((m = /^([A-Za-z]+)_([A-Za-z0-9]+)$/.exec(name))){ base = m[1]; sub = m[2]; }
  else if ((m = /^([A-Za-z]+?)(\d+)$/.exec(name))){ base = m[1]; sub = m[2]; }
  if (GREEK[base]) base = GREEK[base];
  else if (/^d[a-zA-Z]$/.test(base)) return `<span class="tx-up">Δ</span><i>${esc(base[1])}</i>${GREEK[sub] || sub ? `<sub>${esc(GREEK[sub] || sub)}</sub>` : ''}`;
  else if (/^d(KE|PE|ME)$/.test(base)) return `<span class="tx-up">Δ</span><i>${base.slice(1)}</i>${sub ? `<sub>${esc(sub)}</sub>` : ''}`;   // ΔKE, ΔPE_g
  else if (/^d(phi|theta|Phi)$/.test(base)) return `<span class="tx-up">Δ</span><i>${GREEK[base.slice(1)] || 'Φ'}</i>${sub ? `<sub>${esc(sub)}</sub>` : ''}`;
  else if ((m = /^([vxyFRaPEtqKW])([ifoxy0])$/.exec(base)) && !sub){ base = m[1]; sub = m[2]; }
  else if (!sub && (m = /^(alpha|beta|gamma|delta|theta|lambda|mu|rho|sigma|tau|phi|omega)([A-Za-z]{1,3})$/.exec(base))){ base = GREEK[m[1]]; sub = m[2]; }
  else if (!sub && !SYM_WORDS.has(base) && (m = /^([A-Za-z])([A-Za-z]{1,3})$/.exec(base)) && !/^[A-Z]+$/.test(base)){ base = m[1]; sub = m[2]; }  // mA → m_A, Th → T_h, Ein → E_in
  else if (base.length > 4 || SYM_WORDS.has(base) && base.length > 2 && !/^[A-Z]+$/.test(base)) return `<span class="tx-up">${esc(base)}</span>${sub ? `<sub>${esc(GREEK[sub] || sub)}</sub>` : ''}`;  // words stay upright
  if (GREEK[sub]) sub = GREEK[sub];
  if (sub === 'half') sub = '½';   // T_half → T½
  return `<i>${esc(base)}</i>${sub ? `<sub>${esc(sub)}</sub>` : ''}`;
}
/* TeX-style math: variables in math italic, numbers, units and functions upright, stacked fractions, TeX spacing.
   Rendered with the Computer Modern (KaTeX) fonts embedded by texFonts(). */
const TX_OP = s => `<span class="tx-b">${s}</span><wbr>`, TX_REL = s => `<span class="tx-r">${s}</span><wbr>`;
function texUnit(u){
  u = String(u || ''); if (!u) return '';
  let h = esc(u).replace(/\^(-?\d+)/g, '<sup>$1</sup>').replace(/²/g, '<sup>2</sup>').replace(/³/g, '<sup>3</sup>').replace(/[·*]/g, '⋅');
  h = h.replace(/°/g, '<sup class="tx-deg">∘</sup>');
  return h;
}
// a number (string from fmtNum) with an optional unit, in TeX style: 9.8 m/s² with a thin space
function texQty(numStr, unit){
  const n = String(numStr).replace(/^-/, '−').replace(/ × 10/, '<span class="tx-b">×</span>10');
  if (!unit) return n;
  if (unit === '°') return n + '<sup class="tx-deg">∘</sup>';
  return `${n}<span class="tx-u">${texUnit(unit)}</span>`;
}
const texWrap = h => `<span class="tx">${h}</span>`;
function texGiven(v){
  if (v.word !== undefined) return `${esc(v.name)} = ${esc(v.word)}`;
  return texWrap(`${symHTML(v.sym || symTok(v.name, v.unit) || v.name)}${TX_REL('=')}${texQty(fmtNum(v.value, v.d), v.unit)}`);
}
function exprHTML(src, scope, o = {}){
  let ast; try { ast = Expr.compile(src); } catch { return esc(src); }
  const units = o.units || {}, dec = o.dec || {}, N = !!scope;
  const paren = (x, force) => x.t || force === 't' ? `<span class="tx-dl tall">(</span>${x.h}<span class="tx-dl tall">)</span>` : `(${x.h})`;
  const W = (x, need) => x.p < need ? {h:paren(x), t:x.t} : x;
  const isG = v => v === 9.8 || v === 9.81;
  const isNumLike = x => x.k === 'n';
  // flatten a*b*c into factors
  const factors = n => n.t === 'bin' && n.op === '*' ? [...factors(n.a), ...factors(n.b)] : [n];
  const R = n => {
    switch (n.t){
      case 'g': {
        if (!N) return {h:'<i>g</i>', p:9};
        const G = Expr.gNow(scope);
        return {h:texQty(gStr(G == null ? n.lit : G), 'm/s²'), p:3, q:1};
      }
      case 'num':
        if (isG(n.v)) return N ? {h:texQty(String(n.v), 'm/s²'), p:3, q:1} : {h:'<i>g</i>', p:9};
        { const s = n.raw && !/e/i.test(n.raw) && n.raw.length <= 9 ? n.raw.replace(/^\./, '0.') : fmtNum(n.v); const sci = /×/.test(s); return {h:texQty(s), p:n.v < 0 || sci ? 2.5 : 9, k:'n', neg:n.v < 0}; }   // a number as it was written: 273.15
      case 'var': {
        if (o.html && hasOwn(o.html, n.n)) return o.html[n.n];
        if (!N && o.alias && hasOwn(o.alias, n.n)) return {h:symHTML(o.alias[n.n]), p:/^".*[\/\s+−-].*"$/.test(o.alias[n.n]) ? 2 : 9};   // a label like "N₀/N" gets brackets: log(N₀/N)
        if (N && n.n === 'g' && !(n.n in scope)){ const G = Expr.gNow(scope); return {h:texQty(gStr(G == null ? G_DEFAULT : G), 'm/s²'), p:3, q:1}; }
        if (!N || !(n.n in scope)){ if (n.n === 'pi') return {h:'<i>π</i>', p:9}; if (n.n === 'e') return {h:'e', p:9}; return {h:symHTML(n.n), p:9}; }
        const v = +scope[n.n], u = units[n.n] || '', s = fmtNum(v, dec[n.n]), neg = v < 0;
        if (u === '°') return {h:texQty(s, '°'), p:neg ? 3 : 9, deg:1, k:'n', neg};
        if (u) return {h:texQty(s, u), p:3, q:1, neg};
        return {h:texQty(s), p:neg || /×/.test(s) ? 2.5 : 9, k:'n', v:1, neg};
      }
      case 'neg': {
        if (N && n.a.t === 'var' && n.a.n in scope && !(o.html && hasOwn(o.html, n.a.n))){ const u = units[n.a.n] || ''; if (u && u !== '°'){ const v = -scope[n.a.n]; return {h:texQty(fmtNum(v, dec[n.a.n]), u), p:3, q:1, neg:v < 0}; } }   // −(2 m/s) reads −2 m/s
        const a0 = R(n.a), a = N && a0.tb && !a0.neg ? a0 : W(a0, 4); return {h:'−' + a.h, p:3, t:a.t, nq:N && (a0.q || a0.nq || a0.tb) ? 1 : 0, neg:N, un:1}; }
      case 'not': { const a = W(R(n.a), 9); return {h:'¬' + a.h, p:3, t:a.t}; }
      case 'call': {
        const f = n.n, a = n.args.map(R), a0 = a[0] || {h:''};
        const trig = /^(sin|cos|tan)(d?)$/.exec(f), inv = /^a(sin|cos|tan)(d?)$/.exec(f);
        const fn = s => `<span class="tx-f">${s}</span>`;
        if (trig){ const deg = trig[2] && N && !a0.deg && a0.p >= 9 ? '<sup class="tx-deg">∘</sup>' : ''; return a0.p >= 9 && !a0.t ? {h:`${fn(trig[1])}${a0.h}${deg}`, p:3, fn:1} : {h:`${fn(trig[1])}${paren(a0)}`, p:3, t:a0.t, fn:1}; }
        if (inv) return {h:`${fn(inv[1])}<sup>−1</sup>${paren(a0)}`, p:9, t:a0.t, fn:1};
        if (f === 'sqrt' || f === 'cbrt') return {h:`<span class="tx-sqrt${a0.t ? ' tall' : ''}">${f === 'cbrt' ? '<sup class="tx-idx">3</sup>' : ''}<span class="tx-rad">√</span><span class="tx-rc">${a0.h}</span></span>`, p:9, t:a0.t, fn:1};
        if (f === 'abs') return {h:`<span class="tx-dl${a0.t ? ' tall' : ''}">|</span>${a0.h}<span class="tx-dl${a0.t ? ' tall' : ''}">|</span>`, p:9, t:a0.t};
        if (f === 'exp') return {h:`e<sup>${a0.h}</sup>`, p:9};
        if (f === 'pow' && a[1]) { const b = W(a0, 9); return {h:`${b.h}<sup>${a[1].h}</sup>`, p:4, t:b.t}; }
        if (/^(ln|log|log10)$/.test(f)) return {h:`${fn(f === 'ln' ? 'ln' : 'log')}${a0.p >= 9 && !a0.t ? a0.h : paren(a0)}`, p:3, t:a0.t, fn:1};
        return {h:`${fn(esc(f))}(${a.map(x => x.h).join(', ')})`, p:9, t:a.some(x => x.t)};
      }
      case 'bin': {
        const op = n.op;
        if (op === '/'){ const a = R(n.a), b = R(n.b); return {h:`<span class="fr"><span>${a.h}</span><span>${b.h}</span></span>`, p:8, t:1}; }
        if (op === '^'){ const a0 = R(n.a), a = W(a0, 9), b = R(n.b); return {h:`${a.h}<sup>${b.h}</sup>`, p:4, t:a.t, q:N && a0.q ? 1 : 0, pw:1}; }   // (0.0100 m)² counts as a quantity: π(0.0100 m)²
        if (op === '*'){
          const fs = factors(n).map(R);
          const t = fs.some(x => x.t);
          if (N && fs.some(x => x.q || x.nq)){
            // textbook style: (0.30)(2.0 kg)(9.8 m/s²) cos 30°, and −(72 m) sin 49°
            const h = fs.map((x, i) => x.pw || x.nq && !i ? x.h : x.q || x.nq || (isNumLike(x) && (i > 0 || x.v)) || x.p < 2.5 ? paren(x) : x.h).join('');
            return {h, p:2, t, nq:fs[0].nq, neg:fs[0].neg, tb:1, q:1};
          }
          if (N) return {h:fs.map((x, i) => (i && !x.fn && !(x.p >= 9 && !x.t && !isNumLike(x) && /^<i>/.test(x.h)) ? TX_OP('×') : '') + W(x, 2.5).h).join(''), p:2, t};   // 2π√…, 4 × 9.81
          // symbolic: juxtapose with a thin space; use a centered dot between two numbers
          let h = '';
          fs.forEach((x, i) => { const w = W(x, 2.5).h; if (i) h += isNumLike(fs[i - 1]) && /^10<sup>/.test(w) ? TX_OP('×') : isNumLike(x) || /^\d/.test(w) ? TX_OP('⋅') : ''; h += w; });   // 1.60 × 10⁻¹⁹, 2⋅3²
          return {h, p:2, t};
        }
        const a = R(n.a), b = R(n.b), t = a.t || b.t;
        const Wn = (x, need) => (N && x.neg) || x.un ? {h:paren(x), t:x.t} : W(x, need);   // a − (−b), 16.3 m + (−54.3 m)
        if (op === '+') return {h:`${W(a, 1).h}${TX_OP('+')}${Wn(b, 1).h}`, p:1, t, q:a.q || b.q};
        if (op === '-') return {h:`${W(a, 1).h}${TX_OP('−')}${Wn(b, 1.5).h}`, p:1, t, q:a.q || b.q};
        const sym = {'%':' mod ', '<':'&lt;', '>':'&gt;', '<=':'≤', '>=':'≥', '==':'=', '!=':'≠', '&&':' and ', '||':' or '}[op] || esc(op);
        return {h:`${W(a, 1).h}${/^[<>=≤≥≠&]/.test(sym) || sym.length === 1 ? TX_REL(sym) : sym}${W(b, 1).h}`, p:0.5, t};
      }
    }
    return {h:'', p:9};
  };
  return texWrap(R(ast).h);
}
// Typeset a teacher-written solution line (e.g. "R<sub>eq</sub> = R<sub>1</sub> + R<sub>2</sub> = 15.0 Ω") in TeX style:
// single-letter symbols in math italic, words, numbers and units upright. Lines without "=" are left as prose.
const TX_WORDS = new Set(['a','an','am','as','at','be','by','do','go','if','in','is','it','me','my','no','of','on','or','so','to','up','us','we','he','i','the','and','for','not','but','use','net','new','sum','per','off','all','its','top','set','let','get','has','via','eq','ok']);
function texText(html){
  html = String(html || '');
  if (!/=|≈/.test(html.replace(/<[^>]+>/g, ''))) return html;
  let out = '', depth = 0, unitCtx = false;
  const parts = html.split(/(<[^>]+>)/);
  for (const seg of parts){
    if (!seg) continue;
    if (seg[0] === '<'){ if (/^<sub|^<sup/i.test(seg)) depth++; else if (/^<\/(sub|sup)/i.test(seg)) depth = Math.max(0, depth - 1); out += seg; continue; }
    if (depth){ out += seg; continue; }
    // tokens: words, numbers, other
    out += seg.replace(/(&[a-z]+;|&#\d+;)|([0-9][0-9.,]*)|([A-Za-zα-ωΑ-Ω]+)|([^A-Za-zα-ωΑ-Ω0-9&]+)/g, (m, ent, num, word, other) => {
      if (ent) return m;
      if (num){ unitCtx = true; return m; }
      if (other){ if (!/^[\s\/·⋅]*$/.test(other)) unitCtx = false; return m.replace(/\s*=\s*/g, '<span class="tx-r">=</span>').replace(/\s+(?:-|([+−×÷]))\s+/g, (x, o) => `<span class="tx-b">${o || '−'}</span>`); }
      if (word){
        if (unitCtx) return m;                                  // units after a number stay upright
        const lw = word.toLowerCase();
        if (word.length > 2 || TX_WORDS.has(lw) && word.length > 1) return m;  // words stay roman, like \text{}
        if (word.length === 2 && /^(sin|cos|tan|ln)$/.test(lw)) return m;
        return [...word].map(ch => /[Α-Ω]/.test(ch) ? ch : `<i>${ch}</i>`).join('');
      }
      return m;
    });
  }
  return `<span class="tx tx-t">${out}</span>`;
}
// The answer to a written or multiple-choice part, for answer reveals
function partAnsHTML(p){
  if (!p) return '';
  if (p.kind === 'short') return p.model || '<i>Written answer, graded by hand.</i>';
  if (p.kind === 'choice'){ const c = (p.options || []).filter(x => x.correct); return `<b>${esc(p.plain)}</b>${c.length ? ' ' + c.map(x => x.html).join('; ') : ''}`; }
  return '';
}
// A worked numerical part as aligned TeX lines:  formula  = numbers with units  = answer
function texChain(p, inst, o = {}){
  if (p && p.kind === 'short') return `${o.label ? o.label + ' ' : ''}${p.model ? `<b>Model answer:</b> ${p.model}` : '<i>Written answer, graded by hand.</i>'}`;
  if (p && p.kind === 'choice'){ const c = (p.options || []).filter(x => x.correct); return `${o.label ? o.label + ' ' : ''}<b>Answer: ${p.plain}</b>${c.length ? ` (${c.map(x => x.html).join('; ')})` : ''}`; }
  const sc = instScope(inst), units = {}, dec = {};
  if (inst.data){ units.slope = dataSlopeUnit(inst); units.intercept = inst.data.intUnit; dec.slope = null; dec.intercept = null; }
  (inst.vars || []).forEach(v => { if (v.unit) units[v.name] = v.unit; dec[v.name] = v.d; });
  (inst.allParts || inst.parts || []).forEach(q => { units['ans_' + (q.label0 || q.label)] = q.units; dec['ans_' + (q.label0 || q.label)] = q.d; });
  const sym = exprHTML(p.raw.expr), num = exprHTML(p.raw.expr, sc, {units, dec});
  const ans = texWrap(`<b>${String(p.display).replace(/^-/, '−').replace(/ × 10/, '<span class="tx-b">×</span>10')}</b>${p.units ? (p.units === '°' ? '<sup class="tx-deg">∘</sup>' : `<span class="tx-u"><b>${texUnit(p.units)}</b></span>`) : ''}`);
  const eq = texWrap(TX_REL('='));
  const rows = [sym];
  if (num.replace(/<[^>]+>/g, '') !== sym.replace(/<[^>]+>/g, '')) rows.push(num);
  rows.push(ans);
  if (o.inline) return `<span class="tx-inl">${rows.join(eq)}</span>`;
  return `<div class="tx-al">${o.label ? `<span class="tx-lab">${o.label}</span>` : ''}<span class="tx-col">${rows.map((r, i) => `<span class="tx-row">${i ? eq : ''}${r}</span>`).join('')}</span></div>`;
}
/* ---------- Step-by-step worked solutions ----------
   A calculation part can carry p.sol, one string. Its first line is the idea in words. Each line after it is one of:
     F_N = m*g*cosd(theta) [N]     a step: a new quantity, shown as  F_N = formula = numbers with units = result
     > 1/f = 1/d_o + 1/d_i         a law or relation, in symbols only
     any other line                a sentence between steps
   In sentences, $…$ is math (written like a formula). In formulas, {343 m/s} is a number with units and {1 mi/1.609 km}
   a conversion factor. A step can use the question's variables, earlier steps (in any part), and the constants in SOL_K.
   The last step of a part has to give that part's answer. If it doesn't (say the teacher changed the formula), EZA Physics
   shows the plain formula chain instead, so a solution never disagrees with the key. */
const SOL_K = {G:[6.67e-11, 'N·m²/kg²'], k_C:[8.99e9, 'N·m²/C²', 'k'], c:[3.00e8, 'm/s', '', '3.00 × 10<sup>8</sup>'], q_e:[1.60e-19, 'C', 'e', '1.60 × 10<sup>−19</sup>'],
  h_P:[6.63e-34, 'J·s', 'h'], m_e:[9.11e-31, 'kg'], m_p:[1.67e-27, 'kg'], N_A:[6.02e23, 'mol⁻¹'], R_u:[8.31, 'J/(mol·K)', 'R'], k_B:[1.38e-23, 'J/K'],
  M_E:[5.97e24, 'kg'], R_E:[6.37e6, 'm'], mu_0:[4e-7 * Math.PI, 'T·m/A', '', '4π × 10<sup>−7</sup>']};
const SOL_STEP = /^([A-Za-z_][A-Za-z0-9_]*)(?:~([A-Za-z_][A-Za-z0-9_]*|"[^"]+"))?\s*=\s*(.+?)\s*(?:\[([^\]]*)\])?$/;
const solLit = s => { const m = /^([-+]?[\d.]+)e([-+]?\d+)$/i.exec(String(s).trim()); if (!m) return String(s).trim(); const e = `10<sup>${+m[2] < 0 ? '−' + Math.abs(+m[2]) : +m[2]}</sup>`; return m[1] === '1' ? e : `${m[1]} × ${e}`; };
// The variables a student is given: the ones the question's text shows (a variable used only to make lab data or a hidden choice isn't given)
// Show only some parts of a problem (a relay's part switches). The hidden parts still count: later parts use their
// answers, and a shown part's worked solution starts with the hidden steps it needs.
function instKeepParts(inst, keep){
  const all = inst.allParts || inst.parts || [], shown = inst.parts || all, vis = shown.filter(keep); // narrows what is shown (a class level may already hide parts)
  if (!vis.length || vis.length === shown.length) return inst;
  inst.allParts = all; inst.parts = vis; vis.forEach((p, i) => { p.label = String.fromCharCode(97 + i); });
  if (vis.every(p => p.points !== '')) inst.points = vis.reduce((a, p) => a + p.points, 0);
  delete inst.__sol; delete inst.__bk; return inst;
}
function solKnown(inst){
  const q = inst && inst.q || {}, shownParts = Array.isArray(inst.parts) ? inst.parts.map(p => p && p.raw) : q.parts || [];   // only the parts on the page
  const txt = [q.stem, ...shownParts.map(p => p && p.prompt), ...(q.options || []).map(o => o && o.text), q.image ? JSON.stringify(q.image).slice(0, 20000) : ''].join(' ');
  // {v} and {=v:1} show v itself; a variable seen only inside a calculation ({=n*h} days) isn't given: the student sees the result
  const shown = new Set(); String(txt).replace(/\{(=?)([^{}]+)\}/g, (m, eq, x) => { const ex = String(x).replace(/:\s*\d+\s*$/, '').trim(); if (!eq || /^[A-Za-z_][A-Za-z0-9_]*$/.test(ex)) ex.replace(/[A-Za-z_][A-Za-z0-9_]*/g, id => { shown.add(id); return id; }); return m; });
  return (inst.vars || []).filter(v => v.word === undefined && (shown.has(v.name) || !q.stem));
}
const solPlain = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[\s  ]+/g, '');
// Math written like a formula, for sentences: "F_N = m*g*cosd(theta)" in TeX style; anything that isn't a formula is set as text
function solMath(src, alias){
  const sides = String(src).replace(/([<>!=])=/g, '$1\u0001').split('=').map(x => x.replace(/\u0001/g, '='));
  try { return texWrap(sides.map(x => { const t = x.trim(); if (!t) return ''; Expr.compile(t); return exprHTML(t, null, alias ? {alias} : {}).replace(/^<span class="tx">|<\/span>$/g, ''); }).join(TX_REL('='))); }
  catch { return texText(esc(src)); }
}
// Numbers inside worked steps: 3 significant figures when that is exact, otherwise a 4th (guard) digit, so the
// arithmetic shown checks out when a student redoes it. A step can ask for its own count: [m/s|2].
const solVal = t => +String(t).replace(/\s*×\s*10\^/, 'e').replace(/[−–]/g, '-');
const solSigs = t => { const m = String(t).split('×')[0], d = m.replace(/[^0-9]/g, '').replace(/^0+/, ''); return (m.includes('.') ? d : d.replace(/0+$/, '')).length || 1; };   // trailing zeros of a whole number aren't significant
function solNum(x, n){ if (n) return fmtSig(x, n); const v3 = solVal(fmtSig(x, 3, true)); return Math.abs(v3 - x) <= 1e-9 * Math.abs(x) ? fmtSig(x, 3) : fmtSig(x, 4); }
function solInline(t, alias){ return String(t).split(/\$([^$]+)\$/).map((x, i) => i % 2 ? solMath(x, alias) : texProse(subs(esc(x)))).join(''); }
// Math written straight into a sentence ("KE = ½mv²", "F<sub>N</sub> = mg cos θ", "9.8 m/s²") set the way TeX would set it:
// variables in math italic; numbers, units and sin/cos upright; TeX spacing around = and +. Words, and anything that is not
// clearly math, are left alone. Works on HTML: tags other than <sub>/<sup> are kept as they are and end a piece of math.
const TP_SUB = {'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9','ₐ':'a','ₑ':'e','ₒ':'o','ₓ':'x','ₕ':'h','ₖ':'k','ₗ':'l','ₘ':'m','ₙ':'n','ₚ':'p','ₛ':'s','ₜ':'t','ᵢ':'i','ᵣ':'r','ᵥ':'v','ᵧ':'y','ⱼ':'j'};
const TP_SUP = {'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'−','ⁿ':'n'};
const TP_FN = new Set(['sin', 'cos', 'tan', 'sqrt', 'ln', 'log', 'exp', 'max', 'min']);
const TP_UP = new Set(['KE', 'PE', 'ME', 'GPE', 'EPE', 'TE', 'emf']);
const TP_UNIT = /^(?:kg|g|mg|m|cm|mm|km|nm|s|ms|min|h|hr|N|kN|J|kJ|W|kW|Hz|kHz|Pa|kPa|atm|V|mV|kV|A|mA|Ω|kΩ|C|μC|K|eV|rad|L|mL|rev|cal|kWh)$/;
const TP_STOP = new Set('a an am as at be by do go he if in is it me my no of on or so to up us we and are but can did for has her him his how its let may not now off one our out own per put run say see set she the too try two use was way who why yes you all any few get got had new old saw six ten top yet far big low end add own day ago due fit hit key lab lot met odd pay pen red sum tie war car'.split(' '));
function texIdea(h){ return texProse(subs(String(h || ''))); }   // a question's explanation ("the big idea")
function texProse(h){
  const src = String(h || ''); if (!src || !/[A-Za-zα-ω]/.test(src)) return src;
  const T = [], re = /(<su([bp])>(.*?)<\/su\2>)|(<[^>]+>)|(&lt;|&gt;)|(&[#a-z0-9]+;)|(\d+(?:\.\d+)?|[½¼¾])|([ΓΔΘΛΞΠΣΦΨΩ√]|[A-Za-zα-ωμ]+)|([=≈≠≤≥+−×÷·/^∝])|(-)|([()])|( +)|([₀-₉ₐₑₒₓₕₖₗₘₙₚₛₜᵢᵣᵥᵧⱼ]+)|([⁰-⁹²³¹⁺⁻ⁿ]+)|(°)|([\s\S])/gy;
  let m; while ((m = re.exec(src))){
    if (m[1]) T.push({t:'att', h:m[1]});
    else if (m[4] || m[6]) T.push({t:'brk', h:m[0]});
    else if (m[5]) T.push({t:'op', h:m[0], o:m[0] === '&lt;' ? '<' : '>'});
    else if (m[7]) T.push({t:'num', h:m[7]});
    else if (m[8]) T.push({t:'w', h:m[8]});
    else if (m[9]) T.push({t:'op', h:m[9], o:m[9]});
    else if (m[10]){ const a = src[m.index - 1], b = src[m.index + 1]; T.push(a === ' ' || b === ' ' || /\d/.test(b || '') && !/[A-Za-z]/.test(a || '') ? {t:'op', h:'-', o:'−'} : {t:'brk', h:'-'}); }
    else if (m[11]) T.push({t:m[11] === '(' ? 'lp' : 'rp', h:m[11]});
    else if (m[12]) T.push({t:'sp', h:m[12]});
    else if (m[13]) T.push({t:'att', h:'<sub>' + [...m[13]].map(c => TP_SUB[c]).join('') + '</sub>'});
    else if (m[14]) T.push({t:'att', h:'<sup>' + [...m[14]].map(c => TP_SUP[c]).join('') + '</sup>'});
    else if (m[15]) T.push({t:'att', h:'<sup class="tx-deg">∘</sup>'});
    else T.push({t:'brk', h:m[0]});
  }
  // what each word is: a function, an upright symbol, a unit after a number, a variable (or a product like mg), or a word
  let lastNum = false;
  T.forEach((x, i) => {
    if (x.t === 'num'){ lastNum = true; return; }
    if (x.t === 'sp' || x.t === 'att') return;
    if (x.t === 'w'){
      const w = x.h, pv = T[i - 1], nx = T[i + 1];
      const unitCtx = lastNum && pv && pv.t === 'sp' || (pv && pv.t === 'op' && pv.o === '/' && T[i - 2] && T[i - 2].k === 'u') || (nx && nx.t === 'op' && nx.o === '/' && T[i + 2] && T[i + 2].t === 'w' && TP_UNIT.test(T[i + 2].h) && TP_UNIT.test(w) && w.length > 1);
      const pn = T.slice(0, i).reverse().find(y => y.t !== 'sp'), nn = T.slice(i + 1).find(y => y.t !== 'sp');
      const glued = pv && (pv.t === 'num' || pv.t === 'op' || pv.t === 'att') || nx && nx.t === 'att' || pn && pn.t === 'op' && /[=≈+−×÷·]/.test(pn.o) && (!nn || nn.t !== 'w' || nn.k === 'u');
      if (unitCtx && TP_UNIT.test(w)) x.k = 'u';
      else if (w === '√') x.k = 'fn';
      else if (TP_FN.has(w)) x.k = 'fn';
      else if (TP_UP.has(w)) x.k = 'up';
      else if (/^[Α-Ω]$/.test(w)) x.k = 'up';   // capital Greek (Δ, Σ) upright, as in TeX
      else if (w.length === 1) x.k = 'v';
      else if (w.length <= 3 && (!TP_STOP.has(w.toLowerCase()) || glued) && /^[a-zA-Zα-ωμ]+$/.test(w) && !/^[A-Z][a-z]+$/.test(w)) x.k = 'vv';   // mg, ma, mgh; at in ½at²
      else x.t = 'brk';
    }
    lastNum = x.t === 'w' && x.k === 'u' ? lastNum : false;
  });
  // pieces of math: runs of math tokens, kept only when clearly math
  const out = []; let i = 0;
  const isM = x => x && (x.t === 'num' || x.t === 'w' || x.t === 'op' || x.t === 'lp' || x.t === 'rp' || x.t === 'sp' || x.t === 'att');
  while (i < T.length){
    if (!isM(T[i]) || T[i].t === 'sp' || T[i].t === 'att' && !(T[i - 1] && T[i - 1].t === 'rp')){ out.push(T[i].h); i++; continue; }
    let j = i; while (j < T.length && isM(T[j])) j++;
    let a = i, b = j; while (b > a && (T[b - 1].t === 'sp' || T[b - 1].t === 'op' && !/[)\w]/.test(T[b - 1].h))) b--;
    while (a < b && (T[a].t === 'op' && T[a].o !== '−' || T[a].t === 'sp')) a++;
    // a letter glued to a word by an apostrophe ends that word (the s of Earth’s, the t of don’t): it's prose, so the math starts after it
    if (a < b && T[a].t === 'w' && T[a - 1] && T[a - 1].t === 'brk' && /^(['’]|&#0?39;|&#x27;|&rsquo;|&apos;)$/.test(T[a - 1].h) && T[a - 2] && /[A-Za-zα-ω]$/.test(T[a - 2].h)){ out.push(...T.slice(i, a + 1).map(x => x.h)); i = a + 1; continue; }
    const run = T.slice(a, b), bal = run.filter(x => x.t === 'lp').length - run.filter(x => x.t === 'rp').length;
    if (bal > 0 && run[0] && run[0].t === 'lp'){ out.push(...T.slice(i, a + 1).map(x => x.h)); i = a + 1; continue; }   // "(mg sin θ)": the bracket is the sentence's
    let rb = b; if (bal < 0 && run.length && run[run.length - 1].t === 'rp') rb = b - 1;
    const piece = T.slice(a, rb), vars = piece.filter(x => x.t === 'w' && (x.k === 'v' || x.k === 'vv')), ops = piece.filter(x => x.t === 'op');
    const strong = ops.length || piece.some(x => x.t === 'w' && (x.k === 'fn' || x.k === 'u' || /[α-ωμΑ-Ω]/.test(x.h))) || piece.some((x, k) => x.t === 'att' && k > 0 && piece[k - 1].t === 'w');
    const lone = vars.length === 1 && piece.length <= 2 && /^[aAI]$/.test(vars[0].h);
    const pw = T.slice(0, a).reverse().find(y => y.t !== 'sp'), nxc = src[(T.slice(0, rb).reduce((n, y) => n + y.h.length, 0))] || '';
    const sym1 = piece.length === 1 && piece[0].t === 'w' && piece[0].k === 'v' && (!/^[aAI]$/.test(piece[0].h) || /^(for|find|and)$/i.test(pw && pw.h || '') && /^[.,;:)]?$/.test(nxc)) && !/['’\-]/.test(nxc) && !(pw && /^(part|parts|group|problem|letter|choice|option|point|points|vitamin|grade|type|plan|section|step)$/i.test(pw.h));
    if (sym1){ out.push(...T.slice(i, a).map(x => x.h), texWrap(`<i>${piece[0].h}</i>`), ...T.slice(rb, j).map(x => x.h)); i = j; continue; }
    if (!piece.length || !strong || lone || (!ops.length && piece.every(x => x.t !== 'w' || x.k === 'vv'))){ out.push(...T.slice(i, j).map(x => x.h)); i = j; continue; }
    out.push(...T.slice(i, a).map(x => x.h));
    let h = '', sup = null;
    piece.forEach((x, k) => {
      const prev = piece[k - 1], next = piece[k + 1];
      if (sup){   // inside x^…: the sign, a bracket, or one number or letter
        if (x.t === 'op' && x.o === '−' && !sup.on){ h += '−'; return; }
        if (x.t === 'lp'){ sup.d++; sup.on = 1; h += '('; return; }
        if (x.t === 'rp'){ sup.d--; h += ')'; if (sup.d <= 0){ h += '</sup>'; sup = null; } return; }
        if (sup.d > 0 || x.t === 'num' || x.t === 'w'){ h += x.t === 'w' && (x.k === 'v' || x.k === 'vv') ? `<i>${x.h}</i>` : x.t === 'op' ? x.o : x.h; sup.on = 1; if (sup.d <= 0){ h += '</sup>'; sup = null; } return; }
        h += '</sup>'; sup = null;
      }
      if (x.t === 'sp'){ if (prev && next && prev.t !== 'op' && next.t !== 'op') h += prev.t === 'num' && next.k === 'u' ? '' : ' '; return; }
      if (x.t === 'w') h += x.k === 'v' || x.k === 'vv' ? (/^[Α-Ω]$/.test(x.h) ? x.h : `<i>${x.h}</i>`) : x.k === 'u' ? (prev && prev.t === 'op' && prev.o === '/' || prev && prev.t !== 'num' && prev.t !== 'sp' ? x.h : `<span class="tx-u">${x.h}</span>`) : x.h;
      else if (x.t === 'op' && x.o === '^'){ h += '<sup>'; sup = {d:0, on:0}; }
      else if (x.t === 'op' && x.o === '−' && (!prev || prev.t === 'lp' || prev.t === 'op' || prev.t === 'sp' && (!piece[k - 2] || piece[k - 2].t === 'op'))) h += '−';   // a minus sign, not a subtraction
      else if (x.t === 'op') h += /[=≈≠≤≥<>∝]/.test(x.o) ? TX_REL(x.o === '<' ? '&lt;' : x.o === '>' ? '&gt;' : x.o) : /[+−×÷·]/.test(x.o) ? TX_OP(x.o) : x.o;
      else h += x.h;
    });
    if (sup) h += '</sup>';
    out.push(texWrap(h)); out.push(...T.slice(rb, j).map(x => x.h)); i = j;
  }
  return out.join('');
}
// Work out every step of every part of one version of a question. Cached on the version.
function solOf(inst){
  if (!inst || inst.type !== 'numerical' || !Array.isArray(inst.parts)) return null;
  if (inst.__sol !== undefined) return inst.__sol;
  if (!inst.parts.some(p => p.raw && typeof p.raw.sol === 'string' && p.raw.sol.trim())) return inst.__sol = null;
  const sc = instScope(inst), units = {}, dec = {}, symH = {}, numH = {}, alias = {}, own = new Set(Object.keys(sc));
  const all = inst.allParts || inst.parts, vis = new Set(inst.parts), byPart = new Map(), owner = {}; let ord = 0;   // hidden parts (a level, a relay's part switches) still feed the later parts
  (inst.vars || []).forEach(v => { if (v.unit) units[v.name] = v.unit; dec[v.name] = v.d; if (v.sym) alias[v.name] = v.sym; });
  all.forEach(q => { units['ans_' + (q.label0 || q.label)] = q.units; dec['ans_' + (q.label0 || q.label)] = q.d; });
  if (inst.data){ units.slope = dataSlopeUnit(inst); units.intercept = inst.data.intUnit; dec.slope = null; dec.intercept = null; }
  Object.keys(SOL_K).forEach(k => { if (own.has(k)) return; const [v, u, s, vs] = SOL_K[k]; sc[k] = v; numH[k] = {h:texQty(vs || fmtNum(v), u), p:3, q:1}; if (s) alias[k] = s; });
  const made = new Set(); let qn = 0;
  const brace = src => src.replace(/\{([^{}]+)\}/g, (m, body) => {
    const qs = body.split(/\/\s*(?=[-+]?[\d.])/).map(t => /^\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)\s*(.*?)\s*$/i.exec(t));
    if (qs.length > 2 || !qs.every(Boolean)) throw new Error('Not a quantity: ' + m);
    const id = '__q' + (qn++), one = x => texQty(solLit(x[1]), x[2]);
    sc[id] = qs.length === 2 ? +qs[0][1] / +qs[1][1] : +qs[0][1];
    symH[id] = numH[id] = qs.length === 2 ? {h:`<span class="fr"><span>${one(qs[0])}</span><span>${one(qs[1])}</span></span>`, p:8, t:1} : {h:one(qs[0]), p:qs[0][2] ? 3 : 9, q:qs[0][2] ? 1 : 0};
    return id; });
  const S = {sc, units, dec, symH, numH, alias, parts:[], bad:[]};
  all.forEach(p => {
    const raw = p.raw && typeof p.raw.sol === 'string' ? p.raw.sol.trim() : '';
    if (!raw){ byPart.set(p, null); return; }
    const lines = raw.split('\n'), P = {idea:lines[0].trim(), rows:[], ok:true};
    lines.slice(1).forEach(line => {
      const t = line.trim(); if (!t) return;
      if (t[0] === '>'){ P.rows.push({k:'law', src:t.slice(1).trim()}); return; }
      const m = SOL_STEP.exec(t);
      if (!m || /\s/.test(m[1])){ P.rows.push({k:'text', src:t}); return; }
      try {
        const [, sym, shown, f, u0] = m, src = brace(f), uu = String(u0 || '').split('|'), val = Expr.evaluate(src, sc);
        if (own.has(sym) || made.has(sym)) throw new Error(`${sym} is already used`);
        if (!isFinite(val)) throw new Error(`${sym} is not a number`);
        sc[sym] = val; made.add(sym); units[sym] = uu[0].trim(); if (shown) alias[sym] = shown;
        const r = {k:'step', sym, src, val, unit:uu[0].trim(), dig:+uu[1] || 0, given:/^\s*given\s*$/i.test(uu[1] || ''), ord:ord++,   // a conversion, or a step that rewrites a quantity under its own symbol (r = (35)(10⁶ m)), skips the row in symbols
          conv:/\{[^{}]*\/\s*[-+]?[\d.][^{}]*\}/.test(f) || (src.match(/[A-Za-z_][A-Za-z0-9_]*/g) || []).some(id => solPlain(symHTML(alias[id] || id)) === solPlain(symHTML(shown || sym)))};
        owner[sym] = {p, r, P};
        const gd = /^\s*[A-Za-z_]\w*\s*$/.test(src) && dec[src.trim()] != null ? dec[src.trim()] : null; r.gd = gd;
        const nf = r.given ? fmtNum(val, gd) : solNum(val, r.dig);   // a value the question states as a number ({=n*h} days) is written the way the question writes it
        numH[sym] = r.unit ? {h:texQty(nf, r.unit), p:3, q:1, neg:val < 0} : {h:texQty(nf), p:val < 0 ? 2.5 : 9, k:'n', v:1, neg:val < 0};
        if (/^\s*__q\d+\s*$/.test(src)) numH[sym] = numH[src.trim()];   // a given constant keeps the form it was written in: 1.01 × 10⁵ Pa   // a plain number gets brackets in a product: (0.750)(5.30 × 10⁶ W)
        P.rows.push(r);
      } catch (e){ P.ok = false; S.bad.push(`Part ${p.label}: ${e.message}`); }
    });
    const steps = P.rows.filter(r => r.k === 'step'), last = steps[steps.length - 1];
    if (p.kind === 'calc'){
      if (!last){ P.ok = false; S.bad.push(`Part ${p.label}: no steps`); }
      else { last.final = true; const rel = Math.abs(last.val - p.value) / Math.max(1e-300, Math.abs(p.value));
        if (!(rel < 1e-6 || Math.abs(last.val - p.value) < 1e-12)){ P.ok = false; S.bad.push(`Part ${p.label}: the steps give ${+last.val.toPrecision(6)}, the key ${+p.value.toPrecision(6)}`); }
        else if (vis.has(p)){ const u = last.unit || p.units, shown = solVal(p.plain), keep = Math.abs(shown - p.value) <= 1e-9 * Math.abs(p.value);   // a later part uses this answer: unrounded, with a guard digit, if rounding changed it
          const h = texQty(keep ? p.display : fmtSig(p.value, Math.max(4, solSigs(p.plain) + 1)), u);
          numH[last.sym] = u ? {h, p:3, q:1, neg:p.value < 0} : {h, p:p.value < 0 ? 2.5 : 9, k:'n', v:1, neg:p.value < 0}; } }
    }
    byPart.set(p, P);
  });
  // Quantities in the teacher's symbols (Settings → Symbols): each one's name becomes a token that symHTML draws. Gravity between two
  // masses (a step that uses G) keeps F_g, since a teacher who writes W for weight still writes F_g there.
  const usesG = new Set(); byPart.forEach(P => P && P.rows.forEach(r => { if (r.k === 'step' && !own.has('G') && /\bG\b/.test(r.src)) usesG.add(r.sym); }));
  [...made, ...(inst.vars || []).filter(v => v && v.word === undefined).map(v => v.name)].forEach(n => { const shown = alias[n] || n; if (/^["§]/.test(shown)) return;
    const t = symTok(shown, units[n]); if (t) alias[n] = usesG.has(n) && t.startsWith('§grav|') ? `§||${shown}` : t; });
  // A shown part that uses a hidden part's results starts with those steps (and that part's idea), so it still starts from the givens
  const done = new Set();
  inst.parts.forEach(p => { const P = byPart.get(p); if (!P || !P.ok) return; const want = new Set();
    const visit = r => (r.src.match(/[A-Za-z_][A-Za-z0-9_]*/g) || []).forEach(id => { const o = owner[id]; if (o && !vis.has(o.p) && o.P.ok && !want.has(o.r) && !done.has(o.r)){ want.add(o.r); visit(o.r); } });
    P.rows.forEach(r => { if (r.k === 'step') visit(r); });
    const rows = [...want].sort((a, b) => a.ord - b.ord); rows.forEach(r => done.add(r));
    P.pre = []; rows.forEach(r => { const o = owner[r.sym], last = P.pre[P.pre.length - 1]; if (last && last.P === o.P) last.rows.push(r); else P.pre.push({P:o.P, idea:o.P.idea, rows:[r]}); }); });
  S.parts = inst.parts.map(p => byPart.get(p) || null);
  return inst.__sol = S;
}
// One step as  symbol = formula = numbers with units = result, wrapping before an "=" when the line is full
function solStepHTML(S, r, p, o = {}){
  const sym = exprHTML(r.src, null, {html:S.symH, alias:S.alias}), num = exprHTML(r.src, S.sc, {units:S.units, dec:S.dec, html:S.numH});
  const fin = r.final && !o.pre, val = fin ? `<span class="sol-ans">${texWrap(`<b>${texQty(p.display, o.noUnits ? '' : p.units)}</b>`)}</span>` : texWrap(texQty(solNum(r.val, r.dig), r.unit));
  const lhs = texWrap(symHTML(S.alias[r.sym] || r.sym)), chunks = [];
  if (!fin && /^\s*__q\d+\s*$/.test(r.src)) return `<div class="sol-eq"><span class="sol-c">${lhs}</span><span class="sol-c">${texWrap(TX_REL('='))}${sym}</span></div>`;   // a given constant: ρ = 1000 kg/m³
  if (!fin && r.given) return `<div class="sol-eq"><span class="sol-c">${lhs}</span><span class="sol-c">${texWrap(TX_REL('='))}${texWrap(texQty(fmtNum(r.val, r.gd), r.unit))}</span></div>`;   // a value the question gives: t = 15 days, v/c = 0.80
  if (solPlain(sym) !== solPlain(lhs) && !r.conv) chunks.push(sym);
  if (solPlain(num) !== solPlain(sym) && solPlain(num) !== solPlain(val) && !/^\s*[A-Za-z_]\w*\s*$/.test(r.src)) chunks.push(num);
  chunks.push(val);
  return `<div class="sol-eq${fin ? ' sol-fin' : ''}"><span class="sol-c">${lhs}</span>${chunks.map(c => `<span class="sol-c">${texWrap(TX_REL('='))}${c}</span>`).join('')}</div>`;
}
// The worked solution of one part: the idea, then each step. o.idea:false leaves the idea out; o.compact leaves sentences out too.
// Returns '' when the part has no steps (or they don't match the key), so callers can fall back to texChain.
function solPartHTML(inst, i, o = {}){
  const S = solOf(inst), P = S && S.parts[i], p = inst.parts[i];
  if (!P || !P.ok) return '';
  let h = (P.pre || []).map(G => (o.idea === false || !G.idea ? '' : `<p class="sol-idea">${solInline(G.idea, S.alias)}</p>`) + G.rows.map(r => solStepHTML(S, r, null, {pre:1})).join('')).join('');
  h += o.idea === false || !P.idea ? '' : `<p class="sol-idea">${solInline(P.idea, S.alias)}</p>`;
  P.rows.forEach(r => {
    if (r.k === 'text'){ if (!o.compact) h += `<p class="sol-txt">${solInline(r.src, S.alias)}</p>`; }
    else if (r.k === 'law') h += `<div class="sol-eq sol-law"><span class="sol-c">${solMath(r.src, S.alias)}</span></div>`;
    else h += solStepHTML(S, r, p);
  });
  return `<div class="sol-part">${h}</div>`;
}
// Each step of a part on its own, for the board's one-step-at-a-time reveal: [{t:'idea'|'text'|'law'|'step', h, final}]
function solPartSteps(inst, i, o = {}){
  const S = solOf(inst), P = S && S.parts[i], p = inst.parts[i];
  if (!P || !P.ok) return null;
  const out = []; (P.pre || []).forEach(G => { if (G.idea) out.push({t:'idea', h:solInline(G.idea, S.alias)}); G.rows.forEach(r => out.push({t:'step', h:solStepHTML(S, r, null, {pre:1})})); });
  if (P.idea) out.push({t:'idea', h:solInline(P.idea, S.alias)});
  P.rows.forEach(r => out.push(r.k === 'text' ? {t:'text', h:solInline(r.src, S.alias)} : r.k === 'law' ? {t:'law', h:`<div class="sol-eq sol-law"><span class="sol-c">${solMath(r.src, S.alias)}</span></div>`} : {t:'step', h:solStepHTML(S, r, p, r.final ? o : {}), final:!!r.final}));
  return out;
}
/* ---------- Filled-in answer keys: each work box's solution, written inside that box ----------
   q.boxKey (the master question) and cfg.boxKey[id] (this test only) hold the teacher's own key text:
   {<set>:{<slot>:{t:'key text', r:'what earns the points', none:true}}}. set is 'q' (boxes under the whole question)
   or 'p:<label>' (boxes under one part; a question with one part always uses 'q'). slot is the box's kind, with a count
   when the kind repeats in the set ('work', 'work2'). Missing text means EZA Physics fills the box in from the question. */
const BK_SET_RE = /^(q|p:[A-Za-z0-9]{1,8})$/, BK_SLOT_RE = /^[a-z]{2,12}\d{0,2}$/;
const bkObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
function boxKeyClean(m){
  if (!bkObj(m)) return null; const out = {};
  Object.keys(m).forEach(set => { const S0 = m[set]; if (!BK_SET_RE.test(set) || !bkObj(S0)) return;
    Object.keys(S0).forEach(slot => { const e = S0[slot]; if (!BK_SLOT_RE.test(slot) || !bkObj(e)) return;
      const o = {}; ['t', 'r'].forEach(k => { if (typeof e[k] === 'string' && e[k].trim()) o[k] = e[k].slice(0, 2000); }); if (e.none === true) o.none = true; if (e.a === true && !o.t && !o.none) o.a = true; // a: use the automatic answer here, whatever the master question says
      if (Object.keys(o).length) (out[set] = out[set] || {})[slot] = o; }); });
  return Object.keys(out).length ? out : null;
}
const boxKeyTexts = m => { const out = []; if (bkObj(m)) Object.values(m).forEach(S0 => { if (bkObj(S0)) Object.values(S0).forEach(e => { if (bkObj(e)) ['t', 'r'].forEach(k => { if (typeof e[k] === 'string') out.push(e[k]); }); }); }); return out; };
// The teacher's key text for one version: the test's entries win over the master question's, slot by slot. {var} and {=expr} get this version's numbers.
function boxKeyIn(q, cfg, ctx, warnings){
  const a = boxKeyClean(q.boxKey), b = boxKeyClean(cfg && bkObj(cfg.boxKey) ? cfg.boxKey[q.id] : null); if (!a && !b) return null;
  const out = {}, errs = [], c2 = Object.assign({}, ctx, {errors:errs});
  [a, b].forEach(m => { if (m) Object.keys(m).forEach(set => { Object.keys(m[set]).forEach(slot => { const e = m[set][slot];
    const T = x => { if (!x) return ''; const h = tpl(x, c2); (h.match(/<span class="tpl-err">([^<]*)<\/span>/g) || []).forEach(m => errs.push(`${m.replace(/<[^>]+>/g, '').replace(/&#39;|&quot;/g, '')} is not a variable`)); return texText(h); };
    (out[set] = out[set] || {})[slot] = {t:T(e.t), r:T(e.r), none:!!e.none}; }); }); });
  [...new Set(errs)].forEach(e => warnings.push('Box key: ' + e));
  return out;
}
// Forces the key shows that students draw: arrows in the question's drawing marked "Answer key only"
function keyForcesOf(d, ctx, mirror){
  const els = (d && d.els || []).filter(e => e.t === 'vector' && e.show === 'key' && !e.hidden && drawLvlOk(e, ctx)); if (!els.length) return null;
  const c2 = Object.assign({}, ctx, {els:Object.fromEntries((d.els || []).map(x => [x.id, x]))});
  return els.map(e => { let deg = 0; try { deg = drawVecHead(e, c2)[3] * 180 / Math.PI; } catch {} if (mirror) deg = 180 - deg;
    const lab = String(e.label || '').replace(/_\{([^}]*)\}/g, '_$1').replace(/\{=?([^{}:]+)(?::\d+)?\}/g, (m, k) => { const v = drawExpr(k, c2, null); return v != null ? String(+v.toPrecision(3)) : k.trim(); });
    return {lab:lab.trim(), dir:drawDir(deg)}; });
}
const BK_ORDER = ['given', 'unknown', 'equation', 'substitute', 'solve', 'work', 'answer', 'fbd', 'forces', 'picture'];
// What a box is for, from its kind and its title: "Unknowns / equation" is two jobs, "Free-body diagram" is a picture of forces
function boxRole(b){
  if (!b) return ['work']; if (b.kind === 'forces') return ['forces'];
  const s = String(b.label || '').toLowerCase(), r = new Set();
  if (/free.?body|\bfbd\b/.test(s)) r.add('fbd');
  if (/force chart/.test(s)) r.add('forces');
  if (/given/.test(s)) r.add('given');
  if (/unknown|find\b/.test(s)) r.add('unknown');
  if (/equation|formula|newton|\blaw\b/.test(s)) r.add('equation');
  if (/substitut|plug/.test(s)) r.add('substitute');
  if (/solve|calculat/.test(s)) r.add('solve');
  if (/work/.test(s)) r.add('work');
  if (/answer|final|result/.test(s)) r.add('answer');
  if (!r.size && /sketch|graph|picture|diagram|draw/.test(s)) r.add('picture');
  if (r.has('work')) ['equation', 'substitute', 'solve'].forEach(x => r.delete(x)); // "Show work & equations": the whole solution
  if (!r.size) r.add(BOX_KINDS[b.kind] ? b.kind : 'work');
  return BK_ORDER.filter(x => r.has(x));
}
function boxSetName(inst, rs){ // 'q' or 'p0' (a printed set of boxes) → the name its key text is saved under
  const all = inst.type === 'numerical' ? (inst.allParts || inst.parts || []) : [];
  if (rs === 'q' || all.length <= 1) return 'q';
  const p = (inst.parts || [])[+String(rs).slice(1)]; const l = p ? String(p.label0 || p.label).replace(/[^A-Za-z0-9]/g, '').slice(0, 8) : '';
  return 'p:' + (l || String(rs).slice(1));
}
function boxSlotNames(list){ const n = {}; return (list || []).map(b => { const k = BOX_KINDS[b && b.kind] ? b.kind : 'work'; n[k] = (n[k] || 0) + 1; return n[k] > 1 ? k + n[k] : k; }); }
function boxListAt(inst, rs){ if (rs === 'q') return inst.boxes || []; const i = +String(rs).slice(1); return inst.partBoxes ? inst.partBoxes[i] || [] : inst.parts && inst.parts[i] && inst.parts[i].kind === 'calc' ? inst.boxes || [] : []; }
// Every printed box with where its key text lives (for the editors): [{bk, rs, j, b, set, slot, pre, roles}]
function boxSlots(inst, cfg){
  return boxRowsOf(inst, cfg).map(r => { const m = /^(q|p\d+)\.(\d+)$/.exec(r.k); if (!m) return null; const list = boxListAt(inst, m[1]), j = +m[2], b = list[j]; if (!b) return null;
    const pi = m[1] === 'q' ? -1 : +m[1].slice(1), p = pi >= 0 && inst.parts ? inst.parts[pi] : null;
    return {bk:r.k, rs:m[1], j, b, set:boxSetName(inst, m[1]), slot:boxSlotNames(list)[j], pre:p && (inst.allParts || inst.parts).length > 1 ? `(${p.label})` : '', roles:boxRole(b)}; }).filter(Boolean);
}
// The numbers and formulas of one calculation part, ready to write into boxes
const BK_UNIT_SYM = {'m/s':'v', 'm/s²':'a', 'm/s^2':'a', 's':'t', 'N':'F', 'kg':'m', 'W':'P', 'Hz':'f', 'Ω':'R', 'A':'I', 'N/m':'k', 'kg·m/s':'p', '°':'θ'};
const bkLine = (lhs, ...rhs) => `<div class="wk-l">${texWrap(lhs)}${rhs.map(x => texWrap(TX_REL('=')) + x).join('')}</div>`;
function bkPart(inst, i){
  inst.__bk = inst.__bk || {}; if (inst.__bk[i]) return inst.__bk[i];
  const p = inst.parts[i], S = solOf(inst), P0 = S && S.parts[i], P = P0 && P0.ok ? P0 : null;
  const rows = P ? [...(P.pre || []).flatMap(G => G.rows), ...P.rows] : [];
  const steps = rows.filter(r => r.k === 'step'), fin = steps.find(r => r.final) || null;
  const sc = instScope(inst), units = {}, dec = {};
  if (inst.data){ units.slope = dataSlopeUnit(inst); units.intercept = inst.data.intUnit; dec.slope = null; dec.intercept = null; }
  (inst.vars || []).forEach(v => { if (v.unit) units[v.name] = v.unit; dec[v.name] = v.d; });
  (inst.allParts || inst.parts || []).forEach(q => { units['ans_' + (q.label0 || q.label)] = q.units; dec['ans_' + (q.label0 || q.label)] = q.d; });
  const ans = texWrap(`<b>${texQty(p.display, p.units)}</b>`);
  const guess = BK_UNIT_SYM[p.units];
  const unk = fin ? symHTML(S.alias[fin.sym] || fin.sym) : guess ? `<i>${guess}</i>` : '';
  // the variables this answer uses: its formula, the answers it builds on, and its worked steps
  const ids = new Set(), all = inst.allParts || inst.parts, seen = new Set();
  const scan = src => { let a = []; try { a = Expr.identifiers(String(src || '')); } catch {} a.forEach(n => { ids.add(n); const m = /^ans_(.+)$/.exec(n), q = m && all.find(x => (x.label0 || x.label) === m[1]); if (q && !seen.has(q)){ seen.add(q); scan(q.raw && q.raw.expr); } }); if (/(^|[^A-Za-z0-9_.])g([^A-Za-z0-9_(]|$)/.test(String(src || ''))) ids.add('g'); };
  scan(p.raw.expr); steps.forEach(r => scan(r.src));
  return inst.__bk[i] = {p, S, P, rows, steps, fin, sc, units, dec, ans, unk, ids};
}
function bkGivens(inst, pis){
  const known = solKnown(inst), ids = new Set(); let g = false;
  pis.forEach(i => { const p = inst.parts[i]; if (!p || p.kind !== 'calc') return; const K = bkPart(inst, i); K.ids.forEach(n => ids.add(n)); });
  if (ids.has('g') && !(inst.vars || []).some(v => v.name === 'g') && inst.g != null) g = true;
  let list = known.filter(v => ids.has(v.name)); if (!list.length && !g) list = known;
  return list.map(v => `<div class="wk-l">${texGiven(v)}</div>`).join('') + (g ? `<div class="wk-l">${texWrap(`<i>g</i>${TX_REL('=')}${texQty(gStr(inst.g), 'm/s²')}`)}</div>` : '');
}
const bkConst = r => r.given || /^\s*__q\d+\s*$/.test(r.src);
function bkRole(inst, i, role){
  const p = inst.parts[i]; if (!p) return '';
  if (p.kind !== 'calc') return /^(work|answer|solve)$/.test(role) ? partAnsHTML(p) : '';
  const K = bkPart(inst, i), {S, P, fin, ans, unk} = K;
  const chain = () => { const sym = exprHTML(p.raw.expr), num = exprHTML(p.raw.expr, K.sc, {units:K.units, dec:K.dec}); return {sym, num}; };
  switch (role){
    case 'unknown': { const u = p.units ? ` <span class="wk-u">(${texWrap(texUnit(p.units))})</span>` : ''; return unk ? bkLine(unk, texWrap('?') + u) : `<div class="wk-l">?${u}</div>`; }
    case 'equation': {
      if (P){ const out = K.rows.map(r => {
          if (r.k === 'law') return `<div class="wk-l">${solMath(r.src, S.alias)}</div>`;
          if (r.k !== 'step' || bkConst(r) || r.conv) return '';
          const sym = exprHTML(r.src, null, {html:S.symH, alias:S.alias}), lhs = symHTML(S.alias[r.sym] || r.sym);
          return solPlain(sym) === solPlain(lhs) ? '' : bkLine(lhs, sym); }).join('');
        if (out) return out; }
      const c = chain(); return unk ? bkLine(unk, c.sym) : `<div class="wk-l">${c.sym}</div>`;
    }
    case 'substitute': {
      if (P){ const out = K.steps.map(r => { if (bkConst(r)) return '';
          const num = exprHTML(r.src, S.sc, {units:S.units, dec:S.dec, html:S.numH}), lhs = symHTML(S.alias[r.sym] || r.sym);
          if (/^\s*[A-Za-z_]\w*\s*$/.test(r.src) && !r.final) return '';
          return r.final ? bkLine(lhs, num) : bkLine(lhs, num, texWrap(texQty(solNum(r.val, r.dig), r.unit))); }).join('');
        if (out) return out; }
      const c = chain(); return unk ? bkLine(unk, c.num) : `<div class="wk-l">${c.num}</div>`;
    }
    case 'solve': return fin ? bkLine(symHTML(S.alias[fin.sym] || fin.sym), ans) : unk ? bkLine(unk, ans) : `<div class="wk-l">${texChain(p, inst, {inline:true})}</div>`;
    case 'answer': return `<div class="wk-l">${ans}</div>`;
    case 'work': return solPartHTML(inst, i, {idea:false, compact:true}) || texChain(p, inst);
  }
  return '';
}
function bkForces(inst){
  const f = inst.keyForces;
  if (f && f.length) return f.map(x => `<div class="wk-l">${x.lab ? texIdea(esc(x.lab)) : 'Force'} <span class="wk-u">(${esc(x.dir)})</span></div>`).join('');
  return inst.image && inst.image.svgKey && inst.image.svgKey !== inst.image.svg ? '<div class="wk-l"><i>See the key diagram.</i></div>' : '';
}
// What PhysGen writes in a box by itself: each of the box's jobs, for each part it covers
function boxAutoHTML(inst, roles, pis){
  const num = inst.type === 'numerical' && Array.isArray(inst.parts);
  return roles.map(r => {
    if (r === 'fbd' || r === 'forces') return bkForces(inst);
    if (r === 'picture') return '';
    if (!num) return r === 'answer' || r === 'solve' ? `<div class="wk-l">${keyAnswer(inst)}</div>` : r === 'work' ? `<div class="wk-l">${inst.model || keyAnswer(inst)}</div>` : '';
    if (r === 'given'){ const g = bkGivens(inst, pis); return g ? `<div class="wk-giv">${g}</div>` : ''; }
    const multi = pis.length > 1;
    return pis.map(i => { let h = ''; try { h = bkRole(inst, i, r); } catch { h = ''; } return h ? (multi ? `<div class="wk-p"><span class="wk-pl">(${esc(inst.parts[i].label)})</span><div class="wk-pb">${h}</div></div>` : h) : ''; }).join('');
  }).filter(Boolean).join('');
}
// One box on the key: {html, rub, auto}. bk is the printed box ('q.2', 'p1.0'); o.pi keeps only one part's lines (box grading).
function boxKeyOf(inst, bk, o = {}){
  const m = /^(q|p\d+)\.(\d+)$/.exec(String(bk || '')); if (!m) return null;
  const rs = m[1], j = +m[2], list = boxListAt(inst, rs), b = list[j]; if (!b) return null;
  const set = boxSetName(inst, rs), slot = boxSlotNames(list)[j], E = (inst.boxKeyIn || {})[set] || {}, own = E[slot], roles = boxRole(b);
  const parts = inst.type === 'numerical' && inst.parts ? inst.parts : [];
  let pis = rs === 'q' ? parts.map((p, i) => i) : [+rs.slice(1)]; if (o.pi != null && o.pi >= 0) pis = pis.filter(i => i === o.pi);
  const other = r => r !== b.kind && E[r] && !E[r].none ? E[r] : null; // text typed for a box that does this job in another layout
  let html;
  if (own && own.none) html = '';
  else if (own && own.t) html = `<div class="wk-l wk-own">${own.t}</div>`;
  else {
    const one = (r, ps) => { const e = other(r); return e && e.t ? `<div class="wk-l wk-own">${e.t}</div>` : boxAutoHTML(inst, [r], ps); };
    const steps = roles.filter(r => /^(unknown|equation|substitute|solve|work|answer)$/.test(r));
    if (pis.length > 1 && steps.length > 1 && !steps.some(r => other(r) && other(r).t)) // "Substitute & solve" for parts (a) and (b): each part's lines stay together
      html = roles.filter(r => !steps.includes(r)).map(r => one(r, pis)).concat(pis.map(i => { const h = steps.map(r => boxAutoHTML(inst, [r], [i])).join(''); return h ? `<div class="wk-p"><span class="wk-pl">(${esc(parts[i].label)})</span><div class="wk-pb">${h}</div></div>` : ''; })).filter(Boolean).join('');
    else html = roles.map(r => one(r, pis)).filter(Boolean).join('');
  }
  let rub = own && own.r ? own.r : roles.map(r => { const e = other(r); return e && e.r ? e.r : ''; }).filter(Boolean).join(' ');
  if (!rub && roles.includes('answer')){ const ps = pis.map(i => parts[i]).filter(p => p && p.kind === 'calc');
    const tl = [...new Set(ps.map(p => tolText(p)))]; // one tolerance, or each part's own
    if (ps.length) rub = `Correct value${tl.length > 1 ? 's ' + ps.map(p => `(${esc(p.label)}) ${tolText(p).trim().replace(/^\(|\)$/g, '') || 'exact'}`).join(', ') : tl[0]}, with units${ps.some(p => p.roundMode === 'sig') ? ' and sig figs' : ''}`; }
  return {html, rub, b, set, slot, roles, auto:!(own && (own.t || own.none))};
}
// Does part i's answer print in one of its boxes? If not, the key writes it after the part, as the compact key does.
function bkAnsInBox(inst, i, cfg){
  const rs = inst.partBoxes || splitParts(inst, cfg) ? 'p' + i : 'q', list = boxListAt(inst, rs);
  return list.some(b => boxRole(b).some(r => r === 'solve' || r === 'work' || r === 'answer'));
}
// Key text laid over the student's writing lines (lead: the label the first line starts with), so the lines keep their size
const fkOver = (h, lead) => h ? `<div class="fk-ov fk-lines">${lead ? `<span class="fk-ghost" aria-hidden="true">${esc(lead)}</span> ` : ''}<div class="wk">${h}</div></div>` : '';
const wkStack = (under, over, lead, cls) => over ? `<div class="wk-stack${lead ? ' wk-ex' : ''}${cls ? ' ' + cls : ''}">${under}${fkOver(over, lead)}</div>` : under;
// A word written on the student's own blank line, without changing its size
const fkIn = h => `<span class="fk-in">${h}</span>`;
// Shrink key text that doesn't fit the space it is laid over (preview and print). Text on writing lines first
// shrinks on the lines, then packs closer than the lines. Past the smallest size it may run past the space.
function fkFit(root){
  if (!root || !root.querySelectorAll) return;
  const over = o => o.scrollHeight > o.clientHeight + 1 || o.scrollWidth > o.clientWidth + 1;
  const shrink = (o, min) => { let k = 1; o.style.setProperty('--fk', 1); while (k > min && over(o)){ k = Math.round((k - 0.05) * 100) / 100; o.style.setProperty('--fk', k); } };
  root.querySelectorAll('.fkey .fk-ov').forEach(o => { o.style.removeProperty('--fk'); o.classList.remove('fk-spill', 'fk-tight'); if (!over(o)) return;
    const lines = o.classList.contains('fk-lines');
    shrink(o, lines ? 0.8 : 0.6);
    if (lines && over(o)){ o.classList.add('fk-tight'); shrink(o, 0.55); }
    if (over(o)) o.classList.add('fk-spill'); });
}
const UNIT_NAMES = {N:'newtons', J:'joules', W:'watts', 'm':'meters', 's':'seconds', kg:'kilograms', g:'grams', 'm/s':'meters per second', 'm/s²':'meters per second squared', 'm/s^2':'meters per second squared', 'kg·m/s':'kilogram meters per second', 'N·s':'newton seconds', 'N·m':'newton meters', Pa:'pascals', kPa:'kilopascals', Hz:'hertz', V:'volts', A:'amperes', 'Ω':'ohms', C:'coulombs', K:'kelvins', '°C':'degrees Celsius', '°':'degrees', 'rad/s':'radians per second', 'rad':'radians', 'kg/m³':'kilograms per cubic meter', 'm²':'square meters', 'm³':'cubic meters', 'N/m':'newtons per meter', 'cm':'centimeters', 'km':'kilometers', 'km/h':'kilometers per hour', 'mA':'milliamperes', 'kW':'kilowatts', 'kJ':'kilojoules', 'eV':'electron volts', 'nm':'nanometers', 'dB':'decibels', 'min':'minutes', 'h':'hours', 'L':'liters', 'cal':'calories', 'F':'farads', 'T':'teslas'};
