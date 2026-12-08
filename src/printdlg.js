/* ---------- Print dialog ----------
   One dialog for every print of a test: which versions, which papers (tick any mix), and double-sided.
   It replaces the long Print menu, where every mix of papers was its own item and settings sat among the actions.
   The teacher's last choices are remembered (S.ui.printInc, S.ui.printWhich), so most prints are one click on Print. */
const PR_PAPERS = [
  ['exams', 'Exams', 'What students write on'],
  ['sheets', 'Answer sheets', 'Bubble sheet students fill in'],
  ['keys', 'Answer keys', ''],
  ['sheetkeys', 'Answer-sheet keys', 'The bubble sheet, filled in'],
  ['rubrics', 'Worked rubrics', 'Points for each step'],
  ['master', 'Master key', 'Every version on one key'],
  ['sols', 'Step-by-step solutions', 'To hand back after the test']];
// The old one-pick scopes, still used by Give this test and older saved choices
const PR_SCOPE = {'exams+keys':['exams', 'keys'], exams:['exams'], 'exams+sheets':['exams', 'sheets'], 'exams+rubrics':['exams', 'rubrics'], keys:['keys'], master:['master'], 'exams+master':['exams', 'master'], rubrics:['rubrics'], sheets:['sheets'], sheetkeys:['sheetkeys'], sols:['sols']};
function prInc(){
  const a = Array.isArray(S.ui.printInc) ? S.ui.printInc.filter(k => PR_PAPERS.some(p => p[0] === k)) : null;
  return a && a.length ? a : (PR_SCOPE[S.ui.printScope] || PR_SCOPE['exams+keys']).slice();
}
// Every paper the teacher ticked, in handing-out order: student papers first, then the teacher's
function prPapersHTML(G, cfg, inc, opts = {}){
  const on = k => inc.includes(k) && !(opts.skip || []).includes(k); let h = '';
  if (on('exams')) h += G.map(v => examHTML(v, cfg)).join('');
  if (on('sheets')) h += G.map(v => answerSheetHTML(v, cfg, false)).join('');
  if (on('keys')) h += G.map(v => keyHTML(v, cfg)).join('');
  if (on('sheetkeys')) h += G.map(v => answerSheetHTML(v, cfg, true)).join('');
  if (on('rubrics')) h += G.map(v => rubricHTML(v, cfg)).join('');
  if (on('master')) h += masterKeyHTML();
  if (on('sols')) h += G.map(v => solutionsHTML(v, cfg)).join('');
  return h;
}
const PR_ONE = {exams:'exam', sheets:'answer sheet', keys:'answer key', sheetkeys:'answer-sheet key', rubrics:'worked rubric', master:'master key', sols:'set of step-by-step solutions'};
const PR_MANY = {exams:'exams', sheets:'answer sheets', keys:'answer keys', sheetkeys:'answer-sheet keys', rubrics:'worked rubrics', master:'master keys', sols:'sets of step-by-step solutions'};
// "2 exams, 2 answer keys and 1 master key": what Print will make, in words
const prCount = (inc, nVer, which) => PR_PAPERS.filter(p => inc.includes(p[0])).map(([k]) => { const n = k === 'master' ? 1 : which === 'cur' ? 1 : nVer;
  return which === 'periods' && k !== 'master' ? PR_MANY[k] + ' for each period' : `${n} ${n === 1 ? PR_ONE[k] : PR_MANY[k]}`; });
// src: 'gen' (the test being built) or 'lib' (a saved test in the library)
async function printDialog(src = 'gen'){
  const lib = src === 'lib', e = lib ? libEntry() : null; if (lib && !e) return;
  if (!lib && S.dirty) regen();
  const G0 = lib ? libGens(e) : S.gen, cfg = lib ? e.config : S.config;
  if (!G0.length) { toast('Add questions to the test first', 'error'); return; }
  const cur = lib ? (G0.find(v => v.letter === S.ui.libVer) || G0[0]) : (curVer() || G0[0]);
  const pers = !lib && typeof perList === 'function' && perList().length > 1;
  let which = S.ui.printWhich === 'cur' || (S.ui.printWhich === 'periods' && pers) ? S.ui.printWhich : 'all';
  let inc = prInc(); const dx0 = duplexOn();
  const nV = G0.length, letters = nV === 1 ? 'Version A' : `All ${nV} versions (A–${G0[nV - 1].letter})`;
  const keyHelp = (cfg.keyStyle === 'table') ? 'One table of answers per version' : 'The test with each answer in its box';
  const whichSeg = [['all', letters], ['cur', `Only version ${cur.letter}`]].concat(pers ? [['periods', 'Every class period']] : []);
  const other = [['retake', 'Retake pages…']].concat(pers ? [['per-makeup', 'Makeup copy…']] : []);
  const body = `<div class="prd">
    <section class="prd-sec"><h4 class="prd-h">Versions</h4><div class="seg prd-seg" role="radiogroup" aria-label="Which versions">${whichSeg.map(([k, l]) => `<button type="button" role="radio" data-prw="${k}" aria-checked="${which === k}" aria-pressed="${which === k}">${esc(l)}</button>`).join('')}</div>
      <p class="help m-0 prd-whelp" id="prd-whelp"></p></section>
    <section class="prd-sec"><h4 class="prd-h">Papers <span class="prd-hint">Tick any mix</span></h4><div class="prd-grid">${PR_PAPERS.map(([k, l, h]) => `<label class="prd-pap" data-k="${k}"><input type="checkbox" data-prp="${k}"${inc.includes(k) ? ' checked' : ''}><span><b>${esc(l)}</b><span class="help">${esc(k === 'keys' ? keyHelp : h)}</span></span></label>`).join('')}</div></section>
    <section class="prd-row"><label class="prd-dx"><input type="checkbox" role="switch" id="prd-dx"${dx0 ? ' checked' : ''}><span><b>Double-sided</b><span class="help" id="prd-dxh"></span></span></label>
      <div class="prd-pills"><span class="prd-h">Also</span>${other.map(([a, l]) => `<button type="button" class="btn sm" data-pro="${a}">${esc(l)}</button>`).join('')}</div></section>
    <p class="prd-sum" id="prd-sum" aria-live="polite"></p></div>`;
  const r = await modal({title:lib ? `Print “${e.title || 'Test'}”` : 'Print', body,
    onOpen:root => {
      const upd = () => {
        $$('[data-prw]', root).forEach(b => { const on = b.dataset.prw === which; b.setAttribute('aria-checked', on); b.setAttribute('aria-pressed', on); });
        const perBuild = which === 'periods' && S.config.perPrint;
        // A master key covers every version, and the library can't rebuild one; a saved Build for all periods setup decides its own papers
        $$('.prd-pap', root).forEach(l => { const k = l.dataset.k, off = !!perBuild || (k === 'master' && (lib || which !== 'all')); l.classList.toggle('off', off); $('input', l).disabled = off; });
        $('#prd-whelp', root).textContent = which === 'cur' ? `Just version ${cur.letter}, the one on screen.` : which === 'periods' ? (perBuild ? 'Each period’s versions in bell order, with the papers you chose in Build for all periods.' : 'Each class period’s versions, one period after another.') : 'Every version, one after another.';
        $('#prd-dxh', root).textContent = $('#prd-dx', root).checked ? 'Each copy starts on the front of a sheet.' : 'Copies follow one another, no blank pages.';
        const live = perBuild ? ['x'] : inc.filter(k => !(k === 'master' && (lib || which !== 'all')));
        const sum = $('#prd-sum', root), go = $('.mact .btn.primary', root);
        sum.textContent = perBuild ? 'Ready to print every period.' : live.length ? 'Prints ' + prCount(live, nV, which).join(', ').replace(/, ([^,]*)$/, ' and $1') + '.' : 'Tick at least one paper.';
        if (go) go.disabled = !live.length;
      };
      root.addEventListener('click', ev => {
        const w = ev.target.closest('[data-prw]'); if (w){ which = w.dataset.prw; upd(); return; }
        const o = ev.target.closest('[data-pro]'); if (o){ root.dataset.other = o.dataset.pro; $('.mact [data-mi="0"]', root).click(); }
      });
      root.addEventListener('change', ev => { const c = ev.target.closest('[data-prp]'); if (c){ inc = PR_PAPERS.map(p => p[0]).filter(k => $(`[data-prp="${k}"]`, root).checked); } upd(); });
      const act = $('.mact', root), sm = $('#prd-sum', root); if (act && sm) act.prepend(sm); // the summary sits beside the Print button
      upd();
    },
    actions:[{label:'Cancel', value:null, run:root => root.dataset.other ? {other:root.dataset.other} : null},
      {label:'Print', kind:'primary', run:root => ({dx:$('#prd-dx', root).checked})}]});
  if (!r) return;
  if (r.other){ setTimeout(() => ACT[r.other] && ACT[r.other](), 30); return; }
  S.ui.printInc = inc; S.ui.printWhich = which; S.ui.duplex = r.dx; saveSoon();
  if (lib){ const all = typeof perCodeVers === 'function' ? perCodeVers(G0.map(v => Object.assign({}, v)), cfg) : G0, G = which === 'cur' ? all.filter(v => v.letter === cur.letter) : all;
    const keep = S.config; S.config = cfg; doPrint(prPapersHTML(G, cfg, inc, {skip:['master']}), G); S.config = keep; return; }
  if (which === 'periods'){ perPrintCheck(); return; }
  const G = which === 'cur' ? [cur] : S.gen;
  if (typeof libKeepPrinted === 'function') libKeepPrinted([effectiveCfg()]); // printed papers always have a library copy to grade and reprint from
  doPrint(prPapersHTML(G, S.config, inc, which === 'cur' ? {skip:['master']} : {}), G);
}
ACT['print-dialog'] = () => printDialog('gen');
ACT['lib-print'] = () => printDialog('lib');
