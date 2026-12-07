/* ---------- Guided tour: walks through the real screens and lights up the part it is talking about ----------
   tourDialog(start) opens it. start is a step number, or a chapter key ('home', 'bank', 'gen', …) to begin at that chapter.
   Each step names a workspace (ws) and a target: a CSS selector, a list of selectors (the first one that is showing wins), or a function
   that returns an element. A step with no target, or whose target isn't on screen, shows the card in the middle with no spotlight. */
const TOUR_CH = [
  ['start', 'Welcome', 'sparkle', '#0071e3'],
  ['home', 'Home', 'target', '#0071e3'],
  ['bank', 'Questions', 'list', '#5e5ce6'],
  ['gen', 'Tests and versions', 'test', '#ff9f0a'],
  ['practice', 'Practice and the student site', 'check', '#30b158'],
  ['games', 'Review games', 'flag', '#ff375f'],
  ['plan', 'Lesson plans', 'pencil', '#bf5af2'],
  ['grade', 'Grading', 'users', '#0a84ff'],
  ['data', 'Library and data', 'chart', '#30b158'],
  ['setup', 'Settings and backups', 'gear', '#8e8e93']];
const tourEl = (...sels) => () => { for (const s of sels){ const e = $(s); if (e && e.getClientRects().length) return e; } return null; };
const tourUp = (sel, up) => () => { const e = $(sel); return e && e.getClientRects().length ? e.closest(up) || e : null; };
const TOUR = [
  {ch:'start', title:'Welcome to EZA Physics', text:'This tour walks through the real screens and lights up each part as it goes. Pick a chapter, or press Start to see it all (about 3 minutes).', menu:true},
  {ch:'home', ws:'home', t:'#hm-unit', title:'Pick the unit you’re teaching', text:'Everything on Home starts from this unit: the test, the practice page, the game and the study guide.'},
  {ch:'home', ws:'home', t:tourUp('.hm-t.main', '.hm-card, section, div'), title:'One click to the job you came for', text:'Make a test, reuse a past one with new numbers, hand out tonight’s practice, run a review game, or grade a stack.', tip:'The smaller buttons underneath make a bell ringer, a board problem, a homework set or a study guide.'},
  {ch:'home', ws:'home', t:'#hdr-tools [data-act=search]', title:'Find anything', text:'Search every test, question, student and setting from one box.', tip:'Press Ctrl K (⌘K on a Mac) from any screen.'},
  {ch:'bank', ws:'bank', t:'#side-bank', title:'Your question bank', text:'Every question you write or load lives here, grouped by unit. Search, or open Filters to narrow by topic, kind, level or heat.', tip:'+ Add question starts a new one. More has ready-made drafts by standard and textbook-style sets.'},
  {ch:'bank', ws:'bank', t:tourEl('#ed-card-0', '#editor'), title:'Write a question once', text:'Type {m} where a number should change between versions, and {=m*9.8} for an answer worked out from it. Each version then gets its own numbers and its own key.', tip:'Tag topics, standards and Regular, Honors or AP here, so filters and reports work later.'},
  {ch:'bank', ws:'bank', t:'[data-act="hv-make"]', title:'Milder or spicier in one click', text:'Make an easier or harder copy of a problem, tagged mild, medium or spicy, for different levels or a retake.'},
  {ch:'bank', ws:'bank', t:tourUp('#sample', '.card'), title:'Check it before students see it', text:'The live sample shows the question with real numbers, the rubric and the worked steps. Roll new values to try a few.'},
  {ch:'gen', ws:'gen', t:'#pk-tray', title:'Build the test', text:'Your test’s questions, points and heat mix. Drag problems in from the problem bank below, or reorder them here.', tip:'Keep my order off means each version also mixes the order, so neighbors can’t copy.'},
  {ch:'gen', ws:'gen', t:tourUp('#toolbar [data-act="ver"]', '.seg, div'), title:'Versions for every period', text:'Each letter is a version with its own numbers and question order. Set how many in Setup, for the whole test or for each period.', tip:'Style can print the version letter small at the bottom left of the last page, so students can’t easily find a match.'},
  {ch:'gen', ws:'gen', t:tourUp('#toolbar [data-act="view"]', '.seg, div'), title:'Exam, keys and rubric', text:'Switch between the student exam, an answer sheet, each version’s key, a master key for all versions, the rubric and worked steps.'},
  {ch:'gen', ws:'gen', t:'#preview .q', title:'Edit right on the page', text:'Point at any question for Edit, New numbers and More. Drag a work box’s handles to give students more or less room.'},
  {ch:'gen', ws:'gen', t:tourEl('#toolbar [data-act="give-test"]', '[data-act="give-test"]'), title:'Print and give it', text:'Print sets up double-sided copies with every version on a fresh sheet. Give this test saves it to your library so grades attach to it.'},
  {ch:'practice', ws:'home', t:'.hm-t[data-act="practice"]', title:'Practice pages', text:'Pick problems and get a link for Google Classroom. Students work on any Chromebook, get each answer checked, and see the steps when they’re stuck.'},
  {ch:'practice', ws:'home', t:'.hm-site', title:'Your student site', text:'One link per course. Students study the topics you open, with no sign-in, and learn to quiz themselves, space out practice and learn from mistakes.'},
  {ch:'practice', ws:'data', t:tourEl('#side-data [data-act="data-view"]:nth-child(n+5)', '#side-data'), title:'See how practice is going', text:'Under Data → Student site you can follow progress by period, read problem ratings and print reports.'},
  {ch:'games', ws:'games', t:tourUp('.gm-mode', 'div'), title:'Five ways to review', text:'Category board, speed quiz and team race run on the projector with fresh numbers every time. Newton’s Relay is for groups at whiteboards, and Bus race has students answering on their computers.'},
  {ch:'games', ws:'games', t:'[data-act="gm-from-test"]', title:'A game from your test', text:'Turn the test you’re working on into a review game in one step, the day before the exam.'},
  {ch:'plan', ws:'plan', t:tourEl('.pl-grid', '#plan-root table', '#plan-root'), title:'Plan the week', text:'One column per day. Type straight into the boxes and plans save as you go. A blank unit carries over from the day before.', tip:'Kind of day marks labs, tests and days with no school. Point at a box and choose + to add standards, files or practice. Each day’s ⋯ menu pushes plans forward a day or copies the day.'},
  {ch:'plan', ws:'plan', t:'[data-act="pl-std"]', title:'Standards on each day', text:'+ Standards picks from the PA STEELS list. Leave it blank and the unit’s standards show in gray and still print.'},
  {ch:'plan', ws:'plan', t:'[data-act="pl-prac"]', title:'Hand out a practice page', text:'+ Practice page puts one of your practice pages on that day, as class work or homework.'},
  {ch:'plan', ws:'plan', t:'[data-act="pl-print"]', title:'Print or copy the week', text:'Print one week or several, or copy the week into Google Sheets.'},
  {ch:'grade', ws:'grade', t:tourUp('#gq-in', '.card'), title:'Quick entry', text:'Type one student’s answers on one line, like 12.5 2 CADB, and press Enter. Scores and item analysis fill in as you go.'},
  {ch:'grade', ws:'grade', t:'[data-act="bx-open"]', title:'Grade papers box by box', text:'Type a student’s name, pick the version they took, and type the points each work box lost. The score and what each question lost stay on screen to copy onto the paper.'},
  {ch:'grade', ws:'grade', t:tourUp('#g-roster', '.card'), title:'Your classes', text:'Add each period’s names once. Then results split by class, and exports go straight to your gradebook.'},
  {ch:'data', ws:'lib', t:tourEl('#side-lib', '#lib-main'), title:'Test library', text:'Every test you give is kept with its versions, keys and grades. Reprint it exactly, or make a retake from questions students haven’t seen.'},
  {ch:'data', ws:'data', t:tourEl('#side-data', '#data-main'), title:'Which questions work', text:'After grading, each question gets a verdict: keep, revise or replace. Follow classes, standards and students across tests and years.', tip:'If a key was wrong, Fix scoring regrades every past test at once.'},
  {ch:'setup', ws:'home', t:'#settings-btn', title:'Settings', text:'Your courses and periods, house style for printing, symbols, notifications and help, all in one place.'},
  {ch:'setup', ws:'home', t:'#backup-btn', title:'Back up and share', text:'Your work is saved in this browser. Download a backup often, link a sync file to use two computers, and share questions or a whole test with a colleague.'},
  {ch:'setup', ws:'home', t:'[data-act="help"]', title:'Help for each screen', text:'The ? button explains whatever screen you’re on. You can replay this tour from Help, one chapter at a time.'},
  {ch:'end', title:'You’re set', text:'A good first step: open the Generator and print the sample test as two versions. Then try entering a few answers in Grading.', menu:true}];
const TR = {i:0, back:null, from:'home', kd:null, rz:null, tm:0};
function tourStyle(){
  if ($('#tour-style')) return;
  document.head.insertAdjacentHTML('beforeend', `<style id="tour-style">
#tour-root{position:fixed;inset:0;z-index:70}
#tour-root .tr-catch{position:absolute;inset:0}
#tour-root .tr-hole{position:fixed;border-radius:12px;box-shadow:0 0 0 9999px rgba(12,16,24,.55);outline:3px solid var(--brand);outline-offset:3px;pointer-events:none;transition:left .3s var(--ease,ease),top .3s var(--ease,ease),width .3s var(--ease,ease),height .3s var(--ease,ease)}
#tour-root .tr-hole.none{left:50%!important;top:50%!important;width:0!important;height:0!important;outline:0}
#tour-root .tr-card{position:fixed;width:360px;max-width:calc(100vw - 24px);background:var(--panel,#fff);color:var(--ink,#1d1d1f);border-radius:16px;box-shadow:0 24px 60px -12px rgba(0,0,0,.45),0 2px 8px rgba(0,0,0,.12);padding:18px 18px 14px;transition:left .3s var(--ease,ease),top .3s var(--ease,ease);font-size:14.5px;line-height:1.45}
#tour-root .tr-card.wide{width:620px}
#tour-root .tr-ch{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;color:var(--muted)}
#tour-root .tr-ic{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:8px;color:#fff;flex:none}
#tour-root .tr-n{margin-left:auto;font-weight:500}
#tour-root h3{margin:10px 0 6px;font-size:18px;line-height:1.25;font-weight:700}
#tour-root .tr-x{margin-left:6px;width:28px;height:28px;border:0;border-radius:8px;background:transparent;color:var(--muted);font-size:15px;cursor:pointer;display:grid;place-items:center}
#tour-root .tr-x:hover{background:var(--soft)}
#tour-root p{margin:0}
#tour-root .tr-tip{margin-top:10px;padding:8px 10px;border-radius:10px;background:var(--soft,#eef4ff);font-size:13.5px}
#tour-root .tr-bar{display:flex;gap:3px;margin:14px 0 12px}
#tour-root .tr-bar span{flex:1;height:4px;border-radius:3px;background:var(--line)}
#tour-root .tr-bar span.on{background:var(--brand)}
#tour-root .tr-act{display:flex;gap:8px;align-items:center}
#tour-root .tr-act .sp{flex:1}
#tour-root .tr-keys{font-size:12px;color:var(--muted)}
#tour-root .tr-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px}
#tour-root .tr-tile{display:flex;align-items:center;gap:10px;text-align:left;padding:10px;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:inherit;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;line-height:1.25}
#tour-root .tr-tile:hover,#tour-root .tr-tile:focus-visible{border-color:var(--brand);background:var(--soft)}
#tour-root .tr-tile small{display:block;font-weight:400;color:var(--muted);font-size:12px}
@media (prefers-reduced-motion:reduce){#tour-root .tr-hole,#tour-root .tr-card{transition:none}}
@media (max-width:700px){#tour-root .tr-grid{grid-template-columns:1fr 1fr}}
@media print{#tour-root{display:none}}
</style>`);
}
const tourChapters = () => TOUR_CH.filter(c => c[0] !== 'start').map(c => [c[0], c[1], c[2], c[3], TOUR.findIndex(s => s.ch === c[0]), TOUR.filter(s => s.ch === c[0]).length]);
async function tourDialog(start = 0){
  if (typeof closeSettings === 'function') closeSettings();
  if ($('#modal-root') && $('#modal-root').innerHTML) $('#modal-root').innerHTML = '';
  S.meta.toured = true; saveSoon(); const nb = $('#tour-nudge'); if (nb) nb.remove();
  const i = typeof start === 'string' ? Math.max(0, TOUR.findIndex(s => s.ch === start)) : start;
  tourStyle();
  if (!$('#tour-root')){
    TR.from = S.ui.ws || 'home'; TR.back = document.activeElement;
    document.body.insertAdjacentHTML('beforeend', '<div id="tour-root" role="dialog" aria-modal="true" aria-labelledby="tr-h"><div class="tr-catch"></div><div class="tr-hole none"></div><div class="tr-card" tabindex="-1"></div></div>');
    ['header', 'main:not([hidden])', '#backup-banner', '#skip-link'].flatMap(q => $$(q)).forEach(x => { x.setAttribute('inert', ''); x.dataset.trInert = '1'; });
    TR.kd = e => { if (!$('#tour-root')) return;
      if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); tourEnd(); }
      else if ((e.key === 'ArrowRight' || (e.key === 'Enter' && !e.target.closest('button'))) && !e.target.closest('input,select,textarea')){ e.preventDefault(); tourGo(TR.i + 1); }
      else if (e.key === 'ArrowLeft'){ e.preventDefault(); if (TR.i) tourGo(TR.i - 1); }
      else if (e.key === 'Tab'){ const f = $$('#tour-root .tr-card button'); if (!f.length) return; const a = document.activeElement, first = f[0], last = f[f.length - 1];
        if (!$('#tour-root .tr-card').contains(a)){ e.preventDefault(); first.focus(); } else if (e.shiftKey && a === first){ e.preventDefault(); last.focus(); } else if (!e.shiftKey && a === last){ e.preventDefault(); first.focus(); } } };
    document.addEventListener('keydown', TR.kd, true);
    TR.rz = () => { clearTimeout(TR.tm); TR.tm = setTimeout(() => tourPlace(false), 60); }; addEventListener('resize', TR.rz);
    $('#tour-root').addEventListener('click', e => { const b = e.target.closest('[data-tr]'); if (!b) return; const v = b.dataset.tr;
      if (v === 'next') tourGo(TR.i + 1); else if (v === 'back') tourGo(TR.i - 1); else if (v === 'end') tourEnd(); else tourGo(TOUR.findIndex(s => s.ch === v)); });
  }
  tourGo(i);
}
function tourGo(i){
  if (i >= TOUR.length) return tourEnd(); if (i < 0) i = 0;
  TR.i = i; const s = TOUR[i];
  const ws = s.ws;
  if (ws && S.ui.ws !== ws) setWs(ws);
  tourCard(s, i);
  // the workspace draws on the next frame (the generator a little later), so find the target after that
  requestAnimationFrame(() => setTimeout(() => tourPlace(true), ws ? 120 : 0));
}
function tourTarget(s){
  if (!s.t) return null;
  const e = typeof s.t === 'function' ? s.t() : $(s.t);
  if (!e || !e.getClientRects().length) return null;
  const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 ? e : null;
}
function tourCard(s, i){
  const card = $('#tour-root .tr-card'); if (!card) return;
  const ch = TOUR_CH.find(c => c[0] === s.ch) || TOUR_CH[0], inCh = TOUR.filter(x => x.ch === s.ch), k = inCh.indexOf(s) + 1;
  const real = TOUR.filter(x => !x.menu), at = real.indexOf(s);
  const menu = s.menu ? `<div class="tr-grid">${tourChapters().map(([key, name, ic, col, , n]) => `<button class="tr-tile" data-tr="${key}"><span class="tr-ic" style="background:${col}">${ico(ic, 15)}</span><span>${esc(name)}<small>${n} stop${n === 1 ? '' : 's'}</small></span></button>`).join('')}</div>` : '';
  const last = i === TOUR.length - 1;
  card.classList.toggle('wide', !!s.menu);
  card.innerHTML = `<div class="tr-ch"><span class="tr-ic" style="background:${ch[3]}">${ico(s.ch === 'end' ? 'check' : ch[2], 15)}</span>${s.menu ? 'Tour' : esc(ch[1])}${s.menu ? '' : `<span class="tr-n">${k} of ${inCh.length}</span>`}<button class="tr-x" data-tr="end" aria-label="Close the tour" title="Close (Esc)"${s.menu ? ' style="margin-left:auto"' : ''}>✕</button></div>
    <h3 id="tr-h">${esc(s.title)}</h3><p>${esc(lvlText(s.text))}</p>${s.tip ? `<div class="tr-tip">${esc(lvlText(s.tip))}</div>` : ''}${menu}
    ${s.menu ? '<div style="height:14px"></div>' : `<div class="tr-bar" aria-hidden="true">${real.map((_, j) => `<span class="${j <= at ? 'on' : ''}"></span>`).join('')}</div>`}
    <div class="tr-act">${i === 0 ? '<button class="btn" data-tr="end">Not now</button>' : '<button class="btn" data-tr="back">Back</button>'}
      <span class="sp tr-keys">${s.menu ? '' : 'or use ← →'}</span>
      <button class="btn primary" data-tr="${last ? 'end' : 'next'}">${i === 0 ? 'Start' : last ? 'Done' : 'Next'}</button></div>`;
  const p = $('.btn.primary', card); if (p) p.focus({preventScroll:true});
}
function tourPlace(scroll){
  const root = $('#tour-root'); if (!root) return;
  const s = TOUR[TR.i], hole = $('.tr-hole', root), card = $('.tr-card', root), el = tourTarget(s);
  const W = innerWidth, H = innerHeight, cw = card.offsetWidth, chh = card.offsetHeight, gap = 16, pad = 6;
  const center = () => { hole.classList.add('none'); card.style.left = Math.max(12, (W - cw) / 2) + 'px'; card.style.top = Math.max(12, (H - chh) / 2) + 'px'; };
  if (!el) return center();
  if (scroll){ const r0 = el.getBoundingClientRect(); if (r0.top < 60 || r0.bottom > H - 20) el.scrollIntoView({block:r0.height > H * .6 ? 'start' : 'center', behavior:'auto'}); }
  const r = el.getBoundingClientRect(), top = Math.max(r.top, 0), bot = Math.min(r.bottom, H), left = Math.max(r.left, 0), right = Math.min(r.right, W);
  if (bot - top < 4 || right - left < 4) return center();
  hole.classList.remove('none');
  Object.assign(hole.style, {left:left - pad + 'px', top:top - pad + 'px', width:right - left + pad * 2 + 'px', height:bot - top + pad * 2 + 'px'});
  // put the card beside the lit part: right, left, below, above; else over the corner where it covers least
  const fitsY = y => Math.min(Math.max(12, y), H - chh - 12), fitsX = x => Math.min(Math.max(12, x), W - cw - 12);
  let x, y;
  if (W - right - pad - gap >= cw + 12){ x = right + pad + gap; y = fitsY(top + (bot - top) / 2 - chh / 2); }
  else if (left - pad - gap >= cw + 12){ x = left - pad - gap - cw; y = fitsY(top + (bot - top) / 2 - chh / 2); }
  else if (H - bot - pad - gap >= chh + 12){ y = bot + pad + gap; x = fitsX(left + (right - left) / 2 - cw / 2); }
  else if (top - pad - gap >= chh + 12){ y = top - pad - gap - chh; x = fitsX(left + (right - left) / 2 - cw / 2); }
  else { x = W - cw - 24; y = H - chh - 24; }
  card.style.left = x + 'px'; card.style.top = y + 'px';
}
function tourEnd(){
  const root = $('#tour-root'); if (!root) return;
  document.removeEventListener('keydown', TR.kd, true); removeEventListener('resize', TR.rz);
  root.remove(); $$('[data-tr-inert]').forEach(x => { x.removeAttribute('inert'); delete x.dataset.trInert; });
  if (TR.from && S.ui.ws !== TR.from) setWs(TR.from);
  if (TR.back && TR.back.isConnected && TR.back.focus) TR.back.focus({preventScroll:true});
}
/* The tour chapter that fits the screen the teacher is on, for Help's "Tour this screen" */
const tourHere = () => ({home:'home', bank:'bank', draw:'bank', gen:'gen', plan:'plan', games:'games', grade:'grade', lib:'data', data:'data'})[S.ui.ws] || 'start';
