/* ---------- Videos and concept notes: the teacher's side.
   The question editor's "Videos and concept notes" card: video links on a question (q.videos: [{url, title, on:'q'|'sol'}]) and the
   concept notes for its topics. Notes come with EZA Physics (concepts.js). A teacher's own version of a note, a note for their own topic,
   or a hidden note ({off:1}) is kept in S.meta.concepts by topic name, syncs with their other settings and goes in backups.
   Videos are links only: EZA Physics never stores a video file. The student side is in practice.js (pgVideoParse, pgOpenConcepts). ---------- */
function conceptsOwn(){ if (!isObj(S.meta.concepts)) S.meta.concepts = {}; return S.meta.concepts; }
// What a practice page carries: the teacher's own notes for the set's topics (always), and for a downloaded file (full), every note
// the set needs plus each problem's topics and each unit's topic list, because a file doesn't have the rest of PhysGen.
function pracConceptData(qs, full){
  const own = isObj(S.meta && S.meta.concepts) ? S.meta.concepts : {}, names = new Set(), units = new Set(), qt = {}, ut = {}, cx = {};
  qs.forEach(q => { let T = []; try { T = qTopics(q); } catch {} if (full) qt[q.id] = T; T.forEach(t => names.add(t)); units.add(q.topic || 'General'); });
  units.forEach(u => { let T = []; try { T = topicsOf(u, S.bank); } catch {} let B = []; try { B = builtinUnitTopics()[u] || []; } catch {}
    if (full || T.join('|') !== B.join('|')) ut[u] = T; T.forEach(t => names.add(t)); });
  names.forEach(t => { if (own[t]) cx[t] = clone(own[t]); else if (full){ const c = conceptLib()[t]; if (c) cx[t] = c; } });
  const out = {}; if (Object.keys(cx).length) out.cx = cx; if (full) out.qt = qt; if (Object.keys(ut).length) out.ut = ut; return out;
}
const VID_ON = [['q', 'With the problem (any time)'], ['sol', 'With the solution (after they finish)']];
function vidStatusHTML(url){
  if (!String(url || '').trim()) return '<span class="help">Paste a YouTube, Google Drive or Vimeo link.</span>';
  const p = pgVideoParse(url); if (!p) return '<span class="help tx-warn">That isn’t a web address. It should start with https://</span>';
  return `<span class="help">${p.kind === 'yt' ? '✓ YouTube. Plays inside the page in privacy-enhanced mode, only after a student presses Play.' : p.kind === 'drive' ? '✓ Google Drive. Set sharing to your school (anyone at your school with the link) so students signed in on a school Chromebook can watch.' : p.kind === 'vimeo' ? '✓ Vimeo. Plays inside the page with tracking turned off.' : `Opens ${esc(p.site)} in a new tab.`}</span>`;
}
function mediaCardHTML(q){
  const V = Array.isArray(q.videos) ? q.videos : [];
  let T = []; try { T = qTopics(q); } catch {}
  const own = conceptsOwn(), lib = conceptLib();
  const tRow = t => { const o = own[t], b = lib[t], st = o && o.off ? 'Hidden from students' : o ? (b ? 'Your version' : 'Your note') : b ? 'Comes with EZA Physics' : 'No note yet';
    return `<div class="cx-row"><span class="cx-name">${esc(t)}</span><span class="chip${o && o.off ? '' : o || b ? ' chip-tp' : ''}">${st}</span><span class="flex gap-2 ml-auto">${(o && !o.off) || (!o && b) ? `<button class="btn sm" data-act="cx-view" data-t="${esc(t)}">Preview</button>` : ''}<button class="btn sm" data-act="cx-edit" data-t="${esc(t)}">${o || b ? 'Edit' : 'Write one'}</button></span></div>`; };
  return `<div class="card" id="media-card"><div class="card-h"><span>Videos and concept notes</span><button class="btn sm" data-act="vid-add">+ Video link</button></div><div class="card-b grid gap-3">
    ${V.length ? V.map((v, i) => `<div class="vid-row grid gap-2">
      <div class="grid sm:grid-cols-[1.4fr_1fr] gap-2">${I(`videos.${i}.url`, v.url || '', `data-rerender inputmode="url" spellcheck="false" aria-label="Video ${i + 1} link" placeholder="https://youtu.be/… or a Google Drive link"`)}${I(`videos.${i}.title`, v.title || '', `aria-label="Video ${i + 1} title" placeholder="Title students see (optional)"`)}</div>
      <div class="flex flex-wrap items-center gap-2">${SEL(`videos.${i}.on`, v.on === 'sol' ? 'sol' : 'q', VID_ON, `aria-label="When students see video ${i + 1}" style="max-width:20rem"`)}${(() => { const p = pgVideoParse(v.url); return p && p.kind !== 'link' ? `<button class="btn sm" data-act="vid-try" data-i="${i}">Play</button>` : ''; })()}${delBtn('vid-del', i, 'Remove this video')}</div>
      ${vidStatusHTML(v.url)}</div>`).join('') : '<p class="help m-0">No videos yet. Link a video that works an example, or record yourself teaching this problem.</p>'}
    <details class="help"><summary>How to add your own video</summary><p class="m-0 mt-1">Record it (Screencastify and the Chromebook screen recorder both work), save it to your school Google Drive, set sharing to people at your school with the link, and paste the link here. YouTube links work too. EZA Physics keeps only the link, never the video, so it stays small and nothing is uploaded.</p></details>
    <div class="fld"><span class="fld-l">Concept notes students can open</span>${T.length ? `<div class="grid gap-1">${T.map(tRow).join('')}</div>` : '<p class="help m-0">Give this question a topic (Topics in this unit, above) and students get that topic’s concept note.</p>'}
    <span class="help">A short, textbook-style explainer: the big idea, key equations, a quick example and a common mistake. Students open it with the Concept notes button on practice pages.</span></div>
  </div></div>`;
}
Object.assign(ACT, {
  'vid-add':() => listOp('videos', 'add', 0, () => ({url:'', title:'', on:'q'})),
  'vid-del':b => listOp('videos', 'del', +b.dataset.i),
  'vid-try':b => { const q = curQ(), v = q && (q.videos || [])[+b.dataset.i]; if (v) pgPlayVideo(Object.assign({}, v, {p:pgVideoParse(v.url)}), $('#app')); },
  'cx-view':b => { const t = b.dataset.t; pgOpenConcepts([t], [], conceptsOwn(), $('#app'), 'What students see'); },
  'cx-edit':b => conceptEditDialog(b.dataset.t),
});
async function conceptEditDialog(t){
  const own = conceptsOwn(), b = conceptLib()[t], o = own[t] && !own[t].off ? own[t] : null, c = o || b || {i:'', e:[], x:'', w:''};
  const TA = (id, label, val, rows, help) => `<label class="fld"><span class="fld-l">${label}</span><textarea class="inp" id="${id}" rows="${rows}">${esc(val || '')}</textarea>${help ? `<span class="help">${help}</span>` : ''}</label>`;
  const read = root => { const g = id => $(id, root).value.trim(); const n = {i:g('#cx-i'), e:g('#cx-e').split('\n').map(s => s.trim()).filter(Boolean), x:g('#cx-x'), w:g('#cx-w')};
    const vu = g('#cx-vu'); if (vu) n.v = {url:vu, title:g('#cx-vt')}; return n; };
  const pv = root => { const box = $('#cx-pv', root); if (box) box.innerHTML = pgConceptHTML(t, read(root)); };
  const actions = [{label:'Cancel', value:null}];
  if (b && !(own[t] && own[t].off)) actions.push({label:'Hide from students', value:'off'});
  if (own[t] && b) actions.push({label:own[t].off ? 'Show the built-in note' : 'Go back to the built-in note', value:'reset'});
  actions.push({label:'Save', kind:'primary', run:root => read(root)});
  const r = await modal({title:'Concept note: ' + t, wide:true, body:`<div class="grid md:grid-cols-2 gap-4"><div class="grid gap-3">
    ${own[t] && own[t].off ? '<p class="warn-box m-0">This note is hidden from students. Save to show your version, or show the built-in note.</p>' : ''}
    ${TA('cx-i', 'The big idea', c.i, 4, 'Plain sentences. Put math between dollar signs, like $F = ma$.')}
    ${TA('cx-e', 'Key equations (one per line)', (c.e || []).join('\n'), 3, 'LaTeX, like <code>v = v_0 + at</code> or <code>\\frac{1}{2}mv^2</code>.')}
    ${TA('cx-x', 'Quick example', c.x, 2)}
    ${TA('cx-w', 'Watch out (a common mistake)', c.w, 2)}
    <div class="grid sm:grid-cols-[1.4fr_1fr] gap-2"><label class="fld"><span class="fld-l">Video (optional)</span><input class="inp" id="cx-vu" inputmode="url" spellcheck="false" placeholder="YouTube or Google Drive link" value="${esc((c.v && c.v.url) || '')}"></label><label class="fld"><span class="fld-l">Video title</span><input class="inp" id="cx-vt" value="${esc((c.v && c.v.title) || '')}"></label></div>
    <p class="help m-0">${b ? 'Your version replaces the one that comes with EZA Physics, on every practice page and study hub you make from now on.' : 'Your note goes on every practice page and study hub you make from now on.'} Links you already shared keep the note they had.</p>
  </div><div><span class="fld-l">What students see</span><div class="cx-pv pr-cx-wrap" id="cx-pv">${pgConceptHTML(t, c)}</div></div></div>`,
    actions, onOpen:root => root.addEventListener('input', () => pv(root))});
  if (!r) return;
  if (r === 'off') own[t] = {off:1};
  else if (r === 'reset') delete own[t];
  else { const same = b && JSON.stringify({i:b.i, e:b.e, x:b.x, w:b.w}) === JSON.stringify({i:r.i, e:r.e, x:r.x, w:r.w}) && !r.v;
    if (same) delete own[t]; else if (!r.i && !r.e.length && !r.x && !r.w && !r.v){ if (b) own[t] = {off:1}; else delete own[t]; } else own[t] = r; }
  saveSoon(); const card = $('#media-card'), q = curQ(); if (card && q) card.outerHTML = mediaCardHTML(q);
  toast(r === 'off' ? `The “${t}” note is hidden from students` : r === 'reset' ? `“${t}” uses the built-in note again` : `Saved the “${t}” note`, 'success');
}
// The teacher's app has no practice-page styles, so the dialogs and the editor's preview get the few they use
const PG_MEDIA_BASE = `.pr-dmodal .pr-card,.cx-pv{background:#fff;border:1px solid #dfe5ef;border-radius:16px;padding:18px;display:grid;gap:12px;color:#14161b;font-family:Inter,system-ui,sans-serif}
.pr-dmodal .pr-sm,.cx-pv .pr-sm{font-size:13px;color:#4a5263}.pr-dmodal .m0,.cx-pv .m0{margin:0}
.pr-dmodal .pr-sub,.cx-pv .pr-sub{font:700 12px Inter,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#5b6475;margin-top:4px}
.pr-dmodal .pr-chip{border:1px solid #cdd5e3;background:#fff;border-radius:99px;padding:5px 12px;font:500 13.5px Inter,system-ui,sans-serif;cursor:pointer;color:#14161b}.pr-dmodal .pr-chip[aria-pressed=true]{background:#e8ebf1;border-color:#c5cbd6;color:#14161b;font-weight:600}
.pr-dmodal .pr-bclose{flex:none;border:0;background:transparent;font-size:18px;line-height:1;width:40px;height:40px;border-radius:10px;cursor:pointer;color:#3b4252}.pr-dmodal .pr-bclose:hover{background:#eef1f6}
.cx-pv{margin-top:4px;max-height:60vh;overflow-y:auto}.cx-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line,#e6eaf2)}.cx-name{font-weight:600}
.vid-row{padding:10px 0;border-bottom:1px solid var(--line,#e6eaf2)}`;
// The step-by-step walkthrough in the teacher's app: its buttons (games, the bank sample) and the printed step-by-step solutions
const ST_TEACH_CSS = `.st-teach .pr-btn{font:600 14px Inter,system-ui,sans-serif;padding:8px 14px;border-radius:10px;border:1px solid #cdd5e3;background:#fff;color:#14161b;cursor:pointer}
.st-teach .pr-btn:hover{background:#f3f6fc}.st-teach .pr-go{background:#1f4fd8;border-color:#1f4fd8;color:#fff}.st-teach .pr-go:hover{background:#1a43b8}
.st-teach .pr-btn:focus-visible{outline:3px solid #b9cbff;outline-offset:2px}.st-teach .pr-sm{font-size:13px;color:#4a5263}.st-teach .m0{margin:0}
.st-teach .pr-given{display:flex;flex-wrap:wrap;gap:6px}.st-teach .pr-gv{background:#fff;border:1px solid #d6deee;border-radius:8px;padding:2px 8px}
.st-teach .sol-part{font-family:PG_TeX_Main,"Latin Modern Roman","CMU Serif","Times New Roman",serif}
.sx-q{break-inside:auto;margin:0 0 1.2em;padding-top:.6em;border-top:1px solid #d6dbe4}.sx-q:first-of-type{border-top:0;padding-top:0}
.sx-q .sx-prob{margin-bottom:.5em}.sx-q .sx-prob .q{margin:0}.sx-sol .st-h{font-size:.95em}.sx-sol .st-step{break-inside:avoid}
.sx-prob,.sx-lab,.sx-sol .sol-ph{break-after:avoid}.sx-lab{font:700 .8em Inter,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#5b6475;margin:.2em 0 .4em}
.paper.hc .st-n,.paper.hc .st-h{color:#000}.paper.hc .st-step{border-left-color:#000}
.gm-steps{margin-top:14px;max-height:30vh;overflow-y:auto;text-align:left;background:#fff;color:#14161b;border-radius:14px;padding:14px 16px;font-size:clamp(16px,1.6vw,22px)}
.gm-steps .st-h,.rl-sx .st-h{font-size:.75em}.rl-sx .pr-btn,.rl-sx .pr-sm{font-size:.55em}.gm-steps .st-b,.rl-sx .st-b{font-size:1em}.gm-steps .st-n,.rl-sx .st-n{font-size:.9em;min-width:1.6em;height:1.6em}
.rl-sx .st-teach,.rl-sx .st-steps{gap:.45em}.rl-sx .st-step{padding-left:.5em}`;
if (typeof document !== 'undefined' && document.head && !window.__pgOut){ const st = document.createElement('style'); st.id = 'pg-media-css'; st.textContent = PG_MEDIA_CSS + '\n' + PG_MEDIA_BASE + '\n' + ST_CSS + '\n' + ST_TEACH_CSS; document.head.appendChild(st); }
