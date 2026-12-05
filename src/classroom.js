/* ---------- Google Classroom: build a Google Forms quiz from one version of the test ----------
   EZA Physics writes a short Google Apps Script. The teacher pastes it into script.google.com and runs it once;
   it creates the quiz in their own Google Drive, ready to attach to a Classroom quiz assignment. */
const SUPS = {'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻','−':'⁻','+':'⁺','n':'ⁿ'};
const SUBS = {'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉','-':'₋','+':'₊'};
function htmlPlain(html){
  const d = document.createElement('div'); d.innerHTML = String(html || '');
  d.querySelectorAll('figure,img,svg,.ansline,.wbox-grid,.q-pts,.pp-pts,script,style').forEach(x => x.remove());
  d.querySelectorAll('sup').forEach(x => { const t = x.textContent; x.replaceWith([...t].every(c => SUPS[c]) ? [...t].map(c => SUPS[c]).join('') : '^(' + t + ')'); });
  d.querySelectorAll('sub').forEach(x => { const t = x.textContent; x.replaceWith([...t].every(c => SUBS[c]) ? [...t].map(c => SUBS[c]).join('') : '_' + t); });
  d.querySelectorAll('.blank').forEach((x, i) => x.replaceWith(` ____(${i + 1})____ `));
  d.querySelectorAll('br').forEach(x => x.replaceWith('\n'));
  d.querySelectorAll('p,div,li,tr,h1,h2,h3,h4').forEach(x => x.append('\n'));
  d.querySelectorAll('li').forEach(x => x.prepend('• '));
  d.querySelectorAll('td,th').forEach(x => x.append('   '));
  return d.textContent.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/[ \t]{2,}/g, ' ').trim();
}
/* Draw a question's picture onto a white canvas and return PNG base64 (no data: prefix), or '' */
function figPng(inst){
  const im = inst.image; if (!im) return Promise.resolve('');
  let src = '';
  if (im.svg){ let s = im.svg; if (!/xmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'); src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); }
  else if (/^data:image\//.test(im.src || '')) src = im.src;
  if (!src) return Promise.resolve('');
  return new Promise(res => {
    const img = new Image(); const t = setTimeout(() => res(''), 4000);
    img.onload = () => { clearTimeout(t); try {
      const w0 = img.naturalWidth || 600, h0 = img.naturalHeight || 400, s = Math.min(2, 900 / w0);
      const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w0 * s)); cv.height = Math.max(1, Math.round(h0 * s));
      const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
      res(cv.toDataURL('image/png').split(',')[1] || ''); } catch (e){ res(''); } };
    img.onerror = () => { clearTimeout(t); res(''); };
    img.src = src;
  });
}
async function formsData(v, opts){
  const items = [], skipped = [];
  for (const sec of v.sections){
    if (opts.sections && v.sections.length > 1) items.push({k:'sec', t:sec.sec.title || sec.sec.name || 'Section', h:htmlPlain(sec.sec.directions || '')});
    for (const it0 of sec.items){
      const it = typeof adjItem === 'function' && typeof adjOf === 'function' ? adjItem(it0, adjOf(S.config.seed, it0.id)) : it0;
      const num = it.num, pts = +it.points || 1, img = opts.images ? await figPng(it) : '';
      const imgNote = it.image && !img ? ' (See the diagram on your printed copy.)' : '';
      const stem = htmlPlain(it.type === 'fill-blank' ? it.stemHtml : it.stemHtml) + (it.data ? '\n\n' + dataPlain(it.data) + (it.data.d.paper !== 'none' ? '\n(Graph it on the paper copy or your own graph paper.)' : '') : '');
      const base = {img, cap:it.image && it.image.caption ? htmlPlain(it.image.caption) : ''};
      if (it.type === 'multiple-choice' || it.type === 'true-false' || it.type === 'multi-select'){
        const ch = it.type === 'true-false' ? [['True', it.answer === true], ['False', it.answer === false]] : it.options.map(o => [htmlPlain(o.plain || o.html) || o.letter, !!o.correct]);
        const why = it.type === 'true-false' ? htmlPlain(it.explanation || '') : htmlPlain(it.explanation || '');
        items.push(Object.assign(base, {k:it.type === 'multi-select' ? 'ms' : 'mc', t:`${num}. ${stem}${imgNote}`, pts, ch, fb:why}));
      } else if (it.type === 'numerical'){
        const multi = it.parts.length > 1;
        const mixed = it.parts.some(p => p.kind && p.kind !== 'calc');
        if (multi) items.push(Object.assign(base, {k:'sec', t:`${num}. ${stem}${imgNote}`, h:mixed ? 'Answer each part. For a number, leave out the units.' : 'Answer each part with a number. Leave out the units.'}));
        it.parts.forEach((p, i) => {
          const pp = p.points !== '' && p.points != null ? +p.points : Math.round(pts / it.parts.length * 100) / 100;
          const prompt = htmlPlain(p.promptHtml) + (p.units ? ` (${p.units})` : '');
          const t = multi ? `${num}${p.label}. ${prompt}` : `${num}. ${stem}${stem && prompt ? '\n' : ''}${prompt}${imgNote}`;
          if (p.kind === 'short') items.push(Object.assign(multi ? {} : base, {k:'para', t, pts:pp || 1}));
          else if (p.kind === 'choice') items.push(Object.assign(multi ? {} : base, {k:'mc', t, pts:pp || 1, ch:p.options.map(o => [htmlPlain(o.plain || o.html) || o.letter, !!o.correct]), fb:''}));
          else items.push(Object.assign(multi ? {} : base, {k:'num', t, pts:pp || 1, h:'Numbers only, no units. Use e for powers of ten, like 3.2e5.'}));
        });
      } else if (it.type === 'fill-blank'){
        items.push(Object.assign(base, {k:'sec', t:`${num}. ${stem}${imgNote}`, h:'Fill in each numbered blank.'}));
        it.blanks.forEach((b, i) => items.push({k:'text', t:`${num}${String.fromCharCode(97 + i)}. Blank ${i + 1}`, pts:Math.round(pts / it.blanks.length * 100) / 100 || 1}));
      } else if (it.type === 'short-answer'){
        items.push(Object.assign(base, {k:'para', t:`${num}. ${stem}${imgNote}`, pts}));
      } else if (it.type === 'matching' || it.type === 'ranking'){
        const full = htmlPlain(questionHTML(it, S.config, 'exam'));
        items.push(Object.assign(base, {k:'text', t:`${num}. ${full.replace(/^\d+\.\s*/, '')}${imgNote}`, pts, h:it.type === 'ranking' ? 'Type the letters in order, like CADB. Use = for a tie, like C=AB.' : 'Type the matching letters in order, like CADB.'}));
      } else skipped.push(`${num} (${TYPE_LABEL[it.type] || it.type})`);
    }
  }
  return {items, skipped};
}
function formsScript(title, v, data, opts){
  const D = {title, desc:opts.desc || '', name:opts.askName, email:opts.email, items:data.items};
  const json = JSON.stringify(D).replace(/[\u2028\u2029]/g, c => '\\u' + c.charCodeAt(0).toString(16));
  return `/* PhysGen: builds "${title.replace(/\*\//g, '')}" (Version ${v.letter}) as a Google Forms quiz in your Drive.
   1. Click Run (▶) above. The first time, Google asks you to approve it: Review permissions → your account →
      Advanced → Go to (unsafe) → Allow. It only creates this one form.
   2. When it finishes, open View → Logs (or the Execution log below) for the links. */
function makePhysGenQuiz() {
  var D = ${json};
  var f = FormApp.create(D.title);
  f.setIsQuiz(true).setDescription(D.desc).setProgressBar(true).setShuffleQuestions(false);
  if (D.email) { try { f.setCollectEmail(true); } catch (e) {} }
  if (D.name) f.addTextItem().setTitle('Name').setRequired(true);
  D.items.forEach(function (q) {
    var pic = function () {
      if (q.img) { try { f.addImageItem().setImage(Utilities.newBlob(Utilities.base64Decode(q.img), 'image/png', 'diagram.png')).setTitle(q.cap || '').setWidth(560); } catch (e) {} }
    };
    var it;
    if (q.k === 'sec') { f.addSectionHeaderItem().setTitle(q.t.slice(0, 4000)).setHelpText(q.h || ''); pic(); return; }
    pic();
    if (q.k === 'mc' || q.k === 'ms') {
      it = q.k === 'mc' ? f.addMultipleChoiceItem() : f.addCheckboxItem();
      it.setTitle(q.t.slice(0, 4000)).setPoints(Math.max(0, Math.round(q.pts)));
      it.setChoices(q.ch.map(function (c) { return it.createChoice(c[0], c[1]); }));
      if (q.fb) it.setFeedbackForIncorrect(FormApp.createFeedback().setText(q.fb.slice(0, 4000)).build());
      return;
    }
    if (q.k === 'para') { it = f.addParagraphTextItem(); }
    else {
      it = f.addTextItem();
      if (q.k === 'num') it.setValidation(FormApp.createTextValidation().setHelpText('Type a number only, like 12.5 or 3.2e5').requireNumber().build());
    }
    it.setTitle(q.t.slice(0, 4000)).setPoints(Math.max(0, Math.round(q.pts)));
    if (q.h) it.setHelpText(q.h);
  });
  Logger.log('Done. Check the quiz here:  ' + f.getEditUrl());
  Logger.log('Student link:  ' + f.getPublishedUrl());
  Logger.log('In Google Classroom: Classwork → Create → Quiz assignment → remove the blank form → Add (Google Drive) → pick "' + D.title + '".');
}
`;
}
async function classroomDialog(){
  if (S.dirty) regen();
  if (!S.gen.length || !S.gen[0].count){ toast('Build a test first', 'error'); return; }
  const vers = S.gen.map(v => v.letter);
  const r = await modal({title:'Give it in Google Classroom', wide:true, body:`<div class="grid gap-3">
    <p class="m-0">EZA Physics makes a <b>Google Forms quiz</b> from one version of “${esc(S.config.title || 'this test')}”, with the same numbers and answer choices as the printed copy. You attach it to a <b>Quiz assignment</b> in Classroom.</p>
    <div class="grid sm:grid-cols-3 gap-3">
      <label class="fld"><span class="fld-l">Version</span><select class="inp" id="gc-ver">${vers.map(l => `<option${l === (S.ui.ver || 'A') ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <label class="tog self-end"><input type="checkbox" id="gc-img" checked>Include diagrams</label>
      <label class="tog self-end"><input type="checkbox" id="gc-name" checked>Ask for the student’s name</label></div>
    <div class="ok-box m-0"><b>How it’s graded.</b> Multiple choice and true/false are graded by Google right away. Calculations are not: Google Forms can only check exact text, so download the responses and use <b>Grading → Import results</b> here, which checks every number with your tolerance and fills in the class report.</div>
  </div>`, actions:[{label:'Cancel', value:null}, {label:'Make the script', kind:'primary', run:root => ({ver:$('#gc-ver', root).value, images:$('#gc-img', root).checked, askName:$('#gc-name', root).checked})}]});
  if (!r) return;
  const v = S.gen.find(x => x.letter === r.ver) || S.gen[0];
  toast('Building the quiz script…');
  const data = await formsData(v, {images:r.images, sections:true});
  const title = (S.config.title || 'EZA Physics quiz') + (S.gen.length > 1 ? ` (Version ${v.letter})` : '');
  const code = formsScript(title, v, data, {askName:r.askName, email:true, desc:'Show your work on paper. Type numbers only, without units.'});
  const nQ = v.sections.reduce((a, s) => a + s.items.length, 0);
  await modal({title:'Your Classroom quiz script is ready', wide:true, body:`<div class="grid gap-3">
    <p class="m-0"><b>${nQ - data.skipped.length} of ${nQ} questions</b> from Version ${esc(v.letter)}${data.skipped.length ? `. Left out, since Forms has no matching kind: ${esc(data.skipped.join(', '))}` : ''}.</p>
    <ol class="m-0 pl-5 grid gap-2 list-decimal">
      <li><b>Copy the script</b> with the button below.</li>
      <li>Open <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener" style="color:var(--brand);text-decoration:underline">script.google.com → New project</a> (signed in with your school Google account). Select everything in the editor and paste over it.</li>
      <li>Click <b>Run ▶</b>. The first time, Google asks you to approve your own script: <b>Review permissions → your account → Advanced → Go to Untitled project → Allow</b>.</li>
      <li>When the log says Done, open the first link to check the quiz. Then in Classroom: <b>Classwork → Create → Quiz assignment</b>, remove the blank form it adds, and attach your new form from Google Drive.</li>
      <li>After students submit: in the form, <b>Responses → ⋮ → Download responses (.csv)</b>, then in EZA Physics <b>Grading → Import results</b> on Version ${esc(v.letter)}.</li>
    </ol>
    <p class="help m-0">You only approve once. Next time, make a new project or paste over the old script and run it again. The script is ${Math.round(code.length / 1024)} KB.</p>
  </div>`, actions:[{label:'Close', value:null}, {label:'Download as a file', run:() => { if (!download('physgen-classroom-quiz.gs', code, 'text/plain')) toast('Download blocked here. Use Copy instead.', 'error'); return false; }}, {label:'Copy the script', kind:'primary', run:async () => { toast(await copyText(code) ? 'Copied. Now paste it into script.google.com' : 'Copy failed. Use Download instead.', 'success'); return false; }}]});
}
/* Responses from a PhysGen Classroom quiz have one column per part ("3a. …", "3b. …"): join them into one answer per question */
function joinPartColumns(rows){
  if (!rows.length) return rows;
  const head = rows[0].map(h => String(h).trim()), groups = {};
  head.forEach((h, i) => { const m = h.match(/^(\d+)([a-z])\.\s/); if (m) (groups[m[1]] = groups[m[1]] || []).push(i); });
  const multi = Object.entries(groups).filter(([, ix]) => ix.length > 1);
  if (!multi.length) return rows;
  const drop = new Set(), first = {};
  multi.forEach(([n, ix]) => { first[ix[0]] = {n, ix}; ix.slice(1).forEach(i => drop.add(i)); });
  return rows.map((row, ri) => row.map((c, i) => first[i] ? (ri === 0 ? `${first[i].n}. (parts ${head[first[i].ix[0]].match(/^\d+([a-z])/)[1]}–${head[first[i].ix[first[i].ix.length - 1]].match(/^\d+([a-z])/)[1]})` : first[i].ix.map(j => String(row[j] ?? '').trim().replace(/[;|]/g, ',')).join(';')) : c).filter((c, i) => !drop.has(i)));
}
ACT['classroom-quiz'] = () => classroomDialog();
ACT['classroom-share'] = b => { const u = b.dataset.url; window.open('https://classroom.google.com/share?url=' + encodeURIComponent(u), '_blank', 'noopener'); };

/* True/false answer controls (word variables) */
Object.assign(ACT, {
  'tf-force':b => { const q = curQ(); if (!q) return; const v = b.dataset.v;
    if (String(q.answerRule || '').trim()) q.answerForce = v === 'either' ? '' : v; else { q.answer = v === 'true'; q.answerForce = ''; }
    afterBankChange(true); },
  'tf-rule':b => { const q = curQ(); if (!q) return; q.answerRule = b.dataset.r; if (q.answerForce == null) q.answerForce = ''; afterBankChange(true); },
});

// One-click overall looks, modeled on teacher-typed tests and AP-style exams.
const LOOK_SEC = {
  teacher:{mc:['Multiple Choice', 'Write the letter of the best answer in the blank (T or F for true/false). For “select all that apply,” write every correct letter.'],
    mid:['Fill-in-the-Blank and Matching', 'Read each item carefully and follow its directions.'],
    open:['Open-Ended', 'Requirements for Full Credit: write the equation you used, show your substitution with units, and box your final answer with the correct units and significant figures.']},
  ap:{mc:['Multiple Choice', 'Directions: Each of the questions or incomplete statements below is followed by suggested answers. Select the one that is best in each case.'],
    mid:['Short Response', 'Directions: Answer each part completely. Justify your answers.'],
    open:['Free Response', 'Directions: Show your work for each part in the space provided. Clearly label any equations you use and include units. Partial credit is possible.']},
  '':{mc:['Multiple choice and true/false', 'Circle the best answer. For “select all that apply,” mark every correct choice.'],
    mid:['Ranking, matching, labeling and fill-in', 'Follow the directions for each item.'],
    open:['Explain and solve', 'Show your work in the boxes. Include units with every answer.']},
};

const LOOK_ROMAN = ['I','II','III','IV','V','VI'];
function lookSections(look){
  const set = LOOK_SEC[look] || LOOK_SEC[''];
  let n = 0;
  (S.config.sections || []).forEach(s => {
    if (!/^(Part|Section) [IVX]+\b|^New section$/.test(String(s.title || '').trim())) return;
    const t = s.types || [];
    const kind = t.some(x => ['multiple-choice','multi-select','true-false'].includes(x)) ? 'mc' : t.some(x => ['numerical','short-answer'].includes(x)) ? 'open' : 'mid';
    const [name, inst] = set[kind];
    s.title = `${look ? 'Section' : 'Part'} ${LOOK_ROMAN[n++] || n}: ${name}`;
    s.instructions = inst;
    if (look === 'ap' && kind === 'open') s.newPage = true;
    else if (look !== 'ap' && kind === 'open') s.newPage = false;
  });
}
// Put a named look on a test's settings, or on the house style (Settings → House style), which has no ref or sections
function lookSet(c, look){
  c.layout = c.layout || defaultLayout(); c.vis = c.vis || defaultVis(); c.preview = c.preview || defaultPreview();
  if (look === 'teacher'){
    Object.assign(c.preview, {font:'Times New Roman', accent:'ink', header:'classic', headRule:'off', secStyle:'none', secColor:'black', secAlign:'left', secInst:'italic', qNum:'dot', qRule:'none', look:'teacher'});
    c.vis.qPoints = false;
    c.boxes = [mkBox('work', 'full', 'large', 'blank', '')];
    c.layout.guessBg = 'blank';
  } else if (look === 'ap'){
    Object.assign(c.preview, {font:'Times New Roman', accent:'ink', header:'lines', headRule:'on', secStyle:'thick', secColor:'black', secAlign:'center', secInst:'normal', qNum:'dot', qRule:'none', look:'ap'});
    c.vis.qPoints = true;
    c.boxes = [mkBox('work', 'full', 'large', 'blank', '')];
    c.layout.guessBg = 'blank';
    if (c.ref) c.ref.position = 'separate';
  } else {
    c.preview = Object.assign(defaultPreview(), {scale:c.preview.scale, paper:c.preview.paper, orientation:c.preview.orientation});
    c.vis.qPoints = true;
    c.boxes = BOX_PRESETS.guess.list();
    c.layout.guessBg = 'grid';
    if (c.ref && c.ref.position === 'separate') c.ref.position = 'end';
  }
  if (c.wspace && c.wspace.mode === 'blank') c.wspace = Object.assign({}, c.wspace, {mode:'boxes'}); // a look sets the work boxes, so show them
}
ACT['apply-look'] = b => {
  const look = b.dataset.v || '', c = S.config;
  lookSet(c, look);
  lookSections(look);
  if (look === 'teacher' && !c.brainDump) c.brainDump = {on:false, title:'Brain Dump', text:BRAIN_DEFAULT};
  afterCfgChange(true);
  toast(look === 'teacher' ? 'Teacher-made look applied' : look === 'ap' ? 'AP-style look applied' : 'Polished look applied');
};
