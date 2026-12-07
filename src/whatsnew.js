/* ---------- What's new pop-up, send an idea, and the "no AI inside" note (Help) ----------
   WN_LIST is a short, dated list of changes teachers would notice, newest first. Each entry pops up once, a few seconds after
   EZA Physics opens, for a teacher who has used it before the entry's date. A brand-new teacher never sees the backlog: on first
   run everything already listed counts as seen. Write each entry for someone who has never seen an earlier version: say what the
   feature does and where to find it, not what changed. Settings → Notifications can turn the pop-up off.
   "Send an idea" writes an email the teacher sends from their own mail; EZA Physics sends nothing itself.
   IDEA_TO is the address ideas go to ('' leaves the To line empty). */
const IDEA_TO = 'nick4marino@gmail.com';
const WN_LIST = [
  {d:'2026-12-07', t:'A tidier Games page', x:'Games lists every kind of game in an even grid under Start a new game, with your saved games below it as matching cards.'},
  {d:'2026-12-07', t:'Home uses the whole screen', x:'On a laptop or bigger screen, Home spreads across the full width: your unit and buttons on the left, and “Pick up where you left off” and your student site in a column on the right, so it all fits without scrolling. Games also use the full width.'},
  {d:'2026-12-07', t:'Make the lesson plan rows your own', x:'In Lesson plans, click a row’s name (or + Add a row under the week) to rename rows to match your school’s template, drag them into a new order, delete rows you don’t use, keep a row off printouts, or add your own rows such as Vocabulary or Accommodations. A deleted row keeps what you wrote, so Restore brings it back. Your own rows also appear in the daily plan.'},
  {d:'2026-12-07', t:'A cleaner week of lesson plans', x:'Plans shows each week as a clean grid. Point at a box and choose + to add standards, a practice page, a file or a link. Printing and export sit in menus at the top, and ? lists tips.'},
  {d:'2026-12-07', t:'Cleaner drop-down lists and Grade papers page', x:'Every drop-down list and name list now opens a light menu that matches the page (dark in dark mode). Type to narrow it down, use ↑ ↓ to move, and Enter to pick. Grading → Grade papers starts with one card: type the name and the code on the paper, then grade.'},
  {d:'2026-12-07', t:'Unlock study hub work by date or in order', x:'Home → Student site: give a unit or an assigned set an “Opens on” day, or have a unit, topic or set wait until students finish the one above it. An assigned set can also open its questions one at a time, in order. Students see locked items greyed out, with when they open.'},
  {d:'2026-12-07', t:'Midterm or final from your plans', x:'A test’s level menu → Midterm or final from my plans… makes a blueprint row for each unit your lesson plans covered this year, 4 questions each. Rows can be whole units now, and it can leave out questions on tests you gave since a date.'},
  {d:'2026-12-07', t:'Edit a practice page and keep its link', x:'Open Student practice page, pick a page under Your practice pages, change it, and press Update practice page. With your Google Sheet set up, the link you already posted opens the new version, and students keep their progress. There’s nothing new to post.'},
  {d:'2026-12-07', t:'Quiz from what I taught', x:'Home’s plan card → Quiz on what I taught (or a test’s level menu → Quiz from what I taught…) fills a quiz with the topics your lesson plans name since the last test or quiz. Change the days and it fills again, for each course from its own questions.'},
  {d:'2026-12-07', t:'Item analysis for every version and period', x:'Grading → Item analysis counts each question once across Versions A to E and every period, even when it printed as a different number or as a tweaked or flipped copy. Pick Version only, All versions or All periods above it, and Show each version to compare how each version and period did on that question. Grading by class now shows the analysis under the class table.'},
  {d:'2026-12-07', t:'Strategies, textbook pages and a plan check', x:'Lesson plans have Strategies and Textbook pages rows in the week and matching sections in the daily plan, and both print. Before plans print, a check lists any day missing a box your district requires, with a link to fill it in. Pick the required boxes, or turn the check off, in Lesson plans › Set up › Plan check.'},
  {d:'2026-12-07', t:'See each standard planned, taught and tested', x:'Data → Standards now lists every PA STEELS standard with the class days your lesson plans cover it (still to come and taught so far), the saved tests that include it, your bank questions and how students did. Show only standards taught but not yet tested, or ones missing from your plans, click a date to open that plan, and print the table.'},
  {d:'2026-12-07', t:'A roomier study hub for students', x:'On a Chromebook or bigger screen, the study hub shows the day’s work on the left (plan, assigned sets, warm-up, open topics) and the study tools on the right, one line each under Practice and Look back, with a short This week card. In a calculation, the help steps, reading tools and worked solution sit beside the problem, so students never scroll away from the question to get help. Phones still get one column.'},
  {d:'2026-12-07', t:'A simpler Print', x:'In the Generator and the Library, Print opens one short dialog: pick all versions or just one, tick any mix of papers (exams, keys, answer sheets, rubrics, master key, solutions), and set double-sided. Your choices are remembered. Sharing and the answer key spreadsheet moved to the Share menu, and menus everywhere now show one line per item, with details when you point at one.'},
  {d:'2026-12-07', t:'Big picture problems stay with their headers', x:'When the first problem on a test, retake, key or rubric has a big picture and work boxes, it no longer jumps to page 2 and leaves the header alone on page 1. The question and picture print under the header, and the parts and their boxes continue on the next page.'},
  {d:'2026-12-07', t:'Built-in diagrams match their numbers', x:'Ramp pictures are drawn at the question’s angle, lens pictures are to scale with F and 2F marked, and spring pictures show the block pulled past equilibrium. In answer-key free body diagrams, forces that balance are drawn the same length and the bigger force is drawn longer. A flipped copy of a question keeps its graphs and bar charts the right way around.'},
  {d:'2026-12-07', t:'75 new questions in state-test styles', x:'Your question bank has 75 new questions written in the styles of state physics exams and research-based tasks: ranking tasks, “which student is right?”, “what, if anything, is wrong?”, “what situation fits the equation?”, claim-and-evidence short answers and multi-part problems. They cover kinematics through nuclear physics, each with topics, an explanation, and new numbers on every version. Find them in Questions with the rest of each unit.'},
  {d:'2026-12-07', t:'Layers stay in view while you draw', x:'Diagrams: the right-hand panel has two tabs at the top, Properties and Layers, and each one uses the whole panel. Point at a layer to outline it on the canvas, Shift-click to pick several, and use the arrows on the selected layer to move it forward or back. The quick color bar above a selected part works with one click, and double-clicking text types on the canvas.'},
  {d:'2026-12-07', t:'Study hub progress stays on students’ devices', x:'The study hub no longer has Hand in my progress, so students never send a file with their name and study record. To see who finished an assigned set, use the work report codes: Data → Student site → Paste report codes.'},
  {d:'2026-12-07', t:'Several topics on one lesson', x:'Lesson plans: Topic works like tags. Pick as many topics as a lesson covers from the unit’s topic list (the one you tag questions with), take one off with its ×, or type a new one. Make practice uses all of the day’s topics.'},
  {d:'2026-12-07', t:'Work reports replace certificates', x:'Students start practice pages and the study hub without typing a name or period, and nothing about them is sent anywhere. When they finish an assignment, they type their name and print a work report (or save it as a PDF) for Google Classroom: each problem with their own numbers, their answer and how it went, plus a report code. Check it with Check a work report (Practice page) or Paste report codes (Data → Student site). Two reports made from the same student’s work are flagged as “Same work”. Ratings and mistake reports still work, with no names.'},
  {d:'2026-12-07', t:'Whole-unit standards and files follow the unit', x:'Lesson plans: standards and files set for a whole unit show on every day of that unit, even when the unit’s name is spelled a little differently on some days (“Work and Energy” and “Work & Energy” are one unit).'},
  {d:'2026-12-06', t:'Make practice from a day’s unit and topic', x:'Lesson plans: Make practice (under Resources and Homework) picks practice problems from your question bank for the day’s unit and topic, at your course’s level. Set how many and how hard, uncheck any you don’t want, and it makes a practice page and puts it on the day. Test-only questions are never used. The Topic list is the same one you tag questions with, and a topic you type in a plan joins it.'},
  {d:'2026-12-06', t:'Pick the unit and topic from a list', x:'Lesson plans: Unit and Topic are dropdowns in the week and the daily plan. Units come from your courses and the units you’ve used; topics come from the chosen unit’s topics. Pick “Type a new unit…” or “Type a new topic…” to add your own.'},
  {d:'2026-12-06', t:'Cleaner Procedures in daily plan printouts', x:'When the Procedures table runs onto a new page, its header no longer repeats, and the Total stays with the last step. Descriptions drop empty bullets and a first line that only repeats the step’s title.'},
  {d:'2026-12-06', t:'Printouts save with the right name', x:'When you print or save as PDF, the file name now matches what you print, for example “Daily plans - Honors Physics - Dec 7-11, 2026”. This covers lesson plans, sub plans, the unit view, games and reports. Older daily plans that start Procedures with a QOD or warm-up now show it under Anticipatory set.'},
  {d:'2026-12-06', t:'QR codes for practice pages', x:'Student practice page: when your page is ready, QR code shows a code for the board that students scan with a phone or Chromebook camera. Longer links get a code too, and the class timer offers a short link through your Google Sheet when one is still too long.'},
  {d:'2026-12-06', t:'Unit templates', x:'Lesson plans → Set up → Unit templates: save a unit you’ve planned, every class day in order with its standards and files. Use it next year or in another course: each day lands on the next class day, skipping days off.'},
  {d:'2026-12-06', t:'Copy plans to next week in a click', x:'Lesson plans → Copy plans: Next week and Next school year fill in the start date, right after the days you copy or on the same weekday a year later.'},
  {d:'2026-12-06', t:'Move around the week with arrow keys', x:'Lesson plans: at the start or end of a box’s text, the arrow keys go to the box beside it, above or below, so you can type a whole week without the mouse.'},
  {d:'2026-12-06', t:'Technology shows in the week', x:'Lesson plans: what you list under Technology in a daily plan shows in that day’s Resources in the week grid, and prints and copies with it.'},
  {d:'2026-12-06', t:'Copy plans: pick the course, and standards come along', x:'Lesson plans → Copy plans has From and Into at the top, so you choose which course to copy into. Unit standards and unit files now copy too, and so do the daily plan sections.'},
  {d:'2026-12-06', t:'Class days and length', x:'Settings → Courses and classes → Class days and length (or Lesson plans → Set up): pick the weekdays each course meets and how long a class runs. The week in Lesson plans shows only those days, and the daily plan’s minutes bar uses the class length.'},
  {d:'2026-12-06', t:'Daily plan sections as lists', x:'Lesson plans → Daily plan: objectives, anticipatory set, differentiation, closure, assessments, materials, technology and reflections are lists like Procedures. Each item has a title and a description, quick-add buttons and Reuse. The anticipatory set and closure have minutes, which count toward your period with the procedures and run in the class timer. The week grid shows the titles.'},
  {d:'2026-12-06', t:'Equations in lesson plans', x:'Lesson plans: the π button on the formatting bar inserts an equation. Type LaTeX (for example KE = \\frac{1}{2}mv^2) or click the symbol buttons, and see it typeset before you insert it. Click an equation to change it. Equations show in the week grid and the daily plan, and print.'},
  {d:'2026-12-06', t:'Lesson plans in a spreadsheet', x:'Lesson plans: Copy week for Google Sheets pastes a ready-to-read week with wide day columns, wrapped text, bold labels, borders and linked files. Download .xlsx saves one or more weeks as a spreadsheet to open in Google Sheets or Excel.'},
  {d:'2026-12-06', t:'Procedures as steps in daily plans', x:'Lesson plans → Daily plan: 1.4 Procedures is a list of steps, each with a title, minutes and a description. Drag or use the arrows to reorder, and the bar shows your total against the period. The week grid\u2019s Lesson structure lists the step titles between your anticipatory set and closure, and the class timer runs the steps with their minutes. Each section has a Reuse list of what you wrote on other days, you can copy another day\u2019s plan into empty boxes, and you can save and move to the previous or next day.'},
  {d:'2026-12-06', t:'A Google Docs style formatting bar', x:'Lesson plans: the formatting bar now looks and works like Google Docs, with undo and redo, styles, fonts, a point size you can step up and down, color and highlight palettes, alignment, lists and indents. Hide it with the arrow at its right end and bring it back with Formatting; EZA Physics remembers which you chose.'},
  {d:'2026-12-06', t:'Full text formatting in lesson plans', x:'Lesson plans: the week grid and the daily plan have a formatting toolbar: headings, fonts, sizes, bold, italics, underline, strikethrough, subscript and superscript, text color, highlight, alignment, lists, indents and links. Formatting shows in both printouts, and pastes from Google Docs keep it.'},
  {d:'2026-12-06', t:'Focus timer for students', x:'The study hub has a Focus timer: students set a goal, focus for 10, 15 or 25 minutes, then take a short break (every 4th break is longer). After each round they say whether they reached the goal and what got in the way. The timer keeps running while they practice, and My habits shows their focus rounds for the week. Everything stays on the student’s device.'},
  {d:'2026-12-06', t:'Colleagues can get their own sign-in', x:'A teacher new to EZA Physics can now get a sign-in code without anyone making one: on the sign-in page, Get my own sign-in code walks them through making their own Google Sheet, which keeps their work and their students’ ratings. You can still invite colleagues from the cloud button at the top.'},
  {d:'2026-12-06', t:'Formatting in daily plans', x:'Lesson plans → Daily plan: bold, italics, underline, bulleted and numbered lists, from the buttons or Ctrl+B, Ctrl+I, Ctrl+U. Formatting pasted from Google Docs stays. The week grid shows it as **bold**, *italics*, __underline__ and - lists, and both printouts show the formatting.'},
  {d:'2026-12-06', t:'Unit files and reusing standards', x:'Lesson plans: + File → “Every day of the unit” puts a file such as a textbook chapter on every day of a unit (right-click to hide it on one day). Standards have Reuse (standards you have used before) and Whole unit (this day’s standards on every day of the unit).'},
  {d:'2026-12-06', t:'Google Drive files as chips in lesson plans', x:'Lesson plans: paste a file chip or link from Google Docs, Sheets, Slides or Drive into any box and it shows as a named chip with an icon, not a long address. Resources and Homework also have + File. Right-click a chip to rename or remove it.'},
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
  {d:'2026-12-06', t:'Today’s plan on Home', x:'Home shows today’s lesson plan, and question pickers start with the topics you’ve taught so far.'},
  {d:'2026-12-06', t:'Guided tour', x:'The tour lights up each part of the real screens as it explains them. Replay any chapter from Help → Tour this screen.'},
  {d:'2026-12-06', t:'Standards and practice pages in plans', x:'+ Standards picks from the PA STEELS list, and + Practice page hands out a student practice page on a day.'},
  {d:'2026-12-05', t:'Weekly lesson planner', x:'A plan grid like a lesson plan sheet, with a school calendar, kinds of days, printing and import from Google Sheets.'},
  {d:'2026-12-05', t:'Your own symbols', x:'Settings → Symbols: type in LaTeX how each quantity looks (v_0 or v_i, F_net or ΣF), and everything follows.'},
  {d:'2026-12-05', t:'Step-by-step solutions', x:'Solutions teach the method one step at a time, answer last, on tests, games and student pages.'},
  {d:'2026-12-05', t:'Videos and concept notes', x:'Add a video link to a problem or solution, and give students a short concept note for each topic.'},
  {d:'2026-12-05', t:'Light student page', x:'Class links open a fast student page that works on Chromebooks and keeps working offline.'}];
const wnUnseen = () => S.meta.wnSeen ? WN_LIST.filter(w => w.d > S.meta.wnSeen) : [];
function wnStyle(){
  if ($('#wn-style')) return;
  const st = document.createElement('style'); st.id = 'wn-style';
  st.textContent = `.wn-list{display:grid;gap:10px;margin:0;padding:0;list-style:none}
.wn-list li{padding:10px 12px;border-radius:12px;background:var(--soft)}
.wn-more{margin:10px 0 0}
.noai{display:flex;gap:10px;align-items:flex-start}
.noai svg{flex:none;margin-top:2px}`;
  document.head.appendChild(st);
}
/* Called once at startup. A first run marks the whole list seen. A teacher from before the pop-up existed (no wnSeen yet) gets
   only the newest day's entries, once. After that, each new entry pops up once. */
function wnBoot(firstRun){
  if (!WN_LIST.length) return;
  if (firstRun){ S.meta.wnSeen = WN_LIST[0].d; saveSoon(); return; }
  if (!S.meta.wnSeen){ const d = WN_LIST[0].d; S.meta.wnSeen = WN_LIST.filter(w => w.d < d).map(w => w.d)[0] || ''; if (!S.meta.wnSeen){ S.meta.wnSeen = d; saveSoon(); return; } }
  if (wnUnseen().length) setTimeout(whatsNewPop, 2500);
}
async function whatsNewPop(tries = 0){
  if (window.__noWelcome || (S.meta.quiet && S.meta.quiet.whatsnew)){ wnMarkSeen(); return; }
  const list = wnUnseen(); if (!list.length) return;
  if ($('#modal-root').innerHTML || $('#tour-root')){ if (tries < 60) setTimeout(() => whatsNewPop(tries + 1), 1500); return; }
  wnStyle(); wnMarkSeen();
  const show = list.slice(0, 6), more = list.length - show.length;
  const r = await modal({title:'New in EZA Physics', wide:true,
    body:`<ul class="wn-list">${show.map(w => `<li><b>${esc(w.t)}</b><span class="help" style="display:block">${esc(w.x)}</span></li>`).join('')}</ul>${more ? `<p class="help wn-more">And ${more} more small addition${more === 1 ? '' : 's'}. Help on each screen explains them.</p>` : ''}`,
    actions:[{label:'Send an idea…', value:'idea'}, {label:'Got it', kind:'primary', value:null}]});
  if (r === 'idea') ideaDialog();
}
function wnMarkSeen(){ if (WN_LIST.length && S.meta.wnSeen !== WN_LIST[0].d){ S.meta.wnSeen = WN_LIST[0].d; saveSoon(); } }
const NOAI_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/></svg>';
const noAIHTML = () => `<div class="hp-note noai">${NOAI_SVG}<span><b>No AI inside</b><span class="help" style="display:block">EZA Physics has no AI features. Questions, keys and plans come from you and the built-in bank, and nothing you or your students type is sent to an AI.</span></span></div>`;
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
Object.assign(ACT, {'idea-open':() => ideaDialog()});
