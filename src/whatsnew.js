/* ---------- What's new, send an idea, and the "no AI inside" note (Help) ----------
   WN_LIST is a short, dated list of changes teachers would notice, newest first. When it has an entry the teacher
   hasn't opened yet, the Help button gets a dot. "Send an idea" writes an email the teacher sends from their own mail;
   EZA Physics sends nothing itself. IDEA_TO is the address ideas go to ('' leaves the To line empty). */
const IDEA_TO = 'nick4marino@gmail.com';
const WN_LIST = [
  {d:'2026-12-06', t:'Google Drive files as chips in lesson plans', x:'Lesson plans: paste a file chip or link from Google Docs, Sheets, Slides or Drive into any box and it shows as a named chip with an icon, not a long address. Resources and Homework also have + File. Right-click a chip to rename or remove it. Links already in your plans turned into chips.'},
  {d:'2026-12-06', t:'Daily lesson plans', x:'Lesson plans: each day has a Daily plan button that opens it in a daily template (1.0 Details through 2.1 Reflection on planning). Boxes the week grid has are shared, and Print daily plans prints one page per day.'},
  {d:'2026-12-06', t:'Topic mastery grid', x:'Data → Topics shows each class or student’s score on every topic of a unit, from graded tests, colored like Standards. It prints too.'},
  {d:'2026-12-06', t:'Absent and missing work', x:'Lesson plans: a day’s ⋯ menu → Who was absent, then Missing work lists what each student missed, practice not done and tests with no grade. Print it or copy it.'},
  {d:'2026-12-06', t:'Unit view', x:'Lesson plans → Unit view shows every day of a unit on one screen, with tests, days off and which topics your plans cover yet. It prints too.'},
  {d:'2026-12-06', t:'Link a day to a bell ringer, game or test', x:'Lesson plans → + Link under Lesson structure. Linked items show on Home, in the class timer and on sub plans.'},
  {d:'2026-12-06', t:'Reteach day', x:'Grading → Item analysis → Plan a reteach day writes your weakest topics into a lesson plan, moving later plans a day if you want.'},
  {d:'2026-12-06', t:'Sub plans', x:'Lesson plans → Set up → Sub plans (or a day’s ⋯ menu) prints a page per course for a substitute from that day’s plan, with your standing notes, an emergency plan and attendance lists.'},
  {d:'2026-12-06', t:'Today mode', x:'The class timer gives each part its materials: a bell ringer for QOD, a board problem for the example, the practice link and your slides. Home → Start class opens it.'},
  {d:'2026-12-06', t:'Copy plans', x:'Lesson plans → Copy plans copies a week or a whole unit into your other course, or onto next year’s dates.'},
  {d:'2026-12-06', t:'Answer circuit', x:'Games → Answer circuit prints a worksheet that checks itself: each answer points to the next problem, and right answers loop back to the start.'},
  {d:'2026-12-06', t:'Reading figures', x:'Diagrams: a spring scale, ruler, graduated cylinder or thermometer at any reading, or at the question’s own number on each version.'},
  {d:'2026-12-06', t:'Challenger round', x:'Games → Challenger round: one student answers against the class with three lifelines. A miss passes the seat on, so nobody is out.'},
  {d:'2026-12-06', t:'Lock code', x:'Games → Lock code: students solve a few problems, and each right answer opens a lock on the board.'},
  {d:'2026-12-06', t:'Class timer', x:'Lesson plans → Class timer runs a day’s lesson structure (QOD 5 min, Notes 15 min…) as a big countdown on the board.'},
  {d:'2026-12-06', t:'Today’s plan on Home', x:'Home shows today’s lesson plan, and question pickers start with the topics taught so far.'},
  {d:'2026-12-06', t:'Guided tour', x:'The tour now lights up each part of the real screens. Replay any chapter from Help.'},
  {d:'2026-12-06', t:'Standards and practice pages in plans', x:'+ Standards picks from the PA STEELS list, and + Practice page hands out a student practice page on a day.'},
  {d:'2026-12-05', t:'Weekly lesson planner', x:'A plan grid like a lesson plan sheet, with a school calendar, kinds of days, printing and import from Google Sheets.'},
  {d:'2026-12-05', t:'Your own symbols', x:'Settings → Symbols: type in LaTeX how each quantity looks (v_0 or v_i, F_net or ΣF), and everything follows.'},
  {d:'2026-12-05', t:'Step-by-step solutions', x:'Solutions teach the method one step at a time, answer last, on tests, games and student pages.'},
  {d:'2026-12-05', t:'Videos and concept notes', x:'Add a video link to a problem or solution, and give students a short concept note for each topic.'},
  {d:'2026-12-05', t:'Light student page', x:'Class links open a fast student page that works on Chromebooks and keeps working offline.'}];
const wnUnseen = () => WN_LIST.filter(w => !S.meta.wnSeen || w.d > S.meta.wnSeen).length;
function wnBadge(){ const b = $('[data-act="help"]'); if (!b) return; const n = wnUnseen(); b.classList.toggle('wn-dot', n > 0); b.setAttribute('aria-label', n ? 'Help (something new)' : 'Help'); }
function wnStyle(){
  if ($('#wn-style')) return;
  const st = document.createElement('style'); st.id = 'wn-style';
  st.textContent = `[data-act="help"].wn-dot{position:relative}
[data-act="help"].wn-dot::after{content:'';position:absolute;top:3px;right:3px;width:8px;height:8px;border-radius:50%;background:var(--hot,#ff3b30);box-shadow:0 0 0 2px var(--panel,#fff)}
.wn-list{display:grid;gap:10px;margin:0;padding:0;list-style:none}
.wn-list li{display:grid;grid-template-columns:5.5em 1fr;gap:10px;padding:10px 12px;border-radius:12px;background:var(--soft)}
.wn-list time{font-size:13px;color:var(--muted);padding-top:1px}
.wn-list li.new b::after{content:'New';margin-left:8px;padding:1px 7px;border-radius:999px;font-size:11px;font-weight:600;background:var(--brand,#0071e3);color:#fff;vertical-align:1px}
.noai{display:flex;gap:10px;align-items:flex-start}
.noai svg{flex:none;margin-top:2px}`;
  document.head.appendChild(st);
}
const NOAI_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/></svg>';
const noAIHTML = () => `<div class="hp-note noai">${NOAI_SVG}<span><b>No AI inside</b><span class="help" style="display:block">EZA Physics has no AI features. Questions, keys and plans come from you and the built-in bank, and nothing you or your students type is sent to an AI.</span></span></div>`;
const wnDate = s => { const d = new Date(s + 'T12:00:00'); return isNaN(d) ? s : d.toLocaleDateString(undefined, {month:'short', day:'numeric'}); };
async function whatsNewDialog(){
  wnStyle();
  const seen = S.meta.wnSeen || '';
  await modal({title:'What’s new', wide:true, body:`<ul class="wn-list">${WN_LIST.map(w => `<li class="${!seen || w.d > seen ? 'new' : ''}"><time datetime="${w.d}">${esc(wnDate(w.d))}</time><span><b>${esc(w.t)}</b><span class="help" style="display:block">${esc(w.x)}</span></span></li>`).join('')}</ul>`,
    actions:[{label:'Send an idea…', value:'idea'}, {label:'Close', kind:'primary', value:null}]}).then(r => { if (r === 'idea') ideaDialog(); });
  S.meta.wnSeen = WN_LIST[0].d; saveSoon(); wnBadge();
}
async function ideaDialog(){
  const WS = {home:'Home', bank:'Questions', draw:'Diagrams', gen:'Test generator', lib:'Test library', grade:'Grading', plan:'Lesson plans', games:'Review games', data:'Data'};
  const r = await modal({title:'Send an idea', wide:true,
    body:`<p class="help mt-0">Something EZA Physics should do, a figure it can’t draw yet, or something that got in your way. This writes an email you send from your own mail. Nothing is sent until you press Send there.</p>
      <div class="grid gap-3"><label class="fld"><span class="fld-l">Your idea or problem</span><textarea class="inp" id="idea-t" rows="5" autofocus placeholder="I wish I could…"></textarea></label>
      <label class="fld"><span class="fld-l">Where in EZA Physics</span><select class="inp" id="idea-w">${Object.entries(WS).map(([k, n]) => `<option value="${esc(n)}"${k === S.ui.ws ? ' selected' : ''}>${esc(n)}</option>`).join('')}<option>Student pages</option><option>Somewhere else</option></select></label></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Copy it', value:'copy', run:root => ideaText(root)}, {label:'Write the email', kind:'primary', run:root => ({mail:ideaText(root)})}]});
  if (!r) return;
  if (typeof r === 'string'){ toast(await copyText(r) ? 'Idea copied' : 'Copy failed', 'success'); return; }
  const a = document.createElement('a'); a.href = `mailto:${encodeURIComponent(IDEA_TO)}?subject=${encodeURIComponent('EZA Physics idea')}&body=${encodeURIComponent(r.mail)}`; document.body.appendChild(a); a.click(); a.remove();
}
function ideaText(root){
  const t = $('#idea-t', root).value.trim(); if (!t){ toast('Type your idea first', 'error'); $('#idea-t', root).focus(); return false; }
  return `${t}\n\nWhere: ${$('#idea-w', root).value}`;
}
Object.assign(ACT, {'wn-open':() => whatsNewDialog(), 'idea-open':() => ideaDialog()});
