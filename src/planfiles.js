/* ---------- Files in lesson plans: Google Drive, Docs, Sheets, Slides and other links shown as named chips ----------
   A link in a plan shows as a chip with a small icon and the file's name, like a smart chip in Google Docs, not as a long address.
   Each box keeps its chips in d[<box> + 'Files'] = [{u, t}] (address and name). Chips come in four ways:
   - pasting into a plan box: a chip copied from Google Docs, Sheets or Slides brings its name; a bare address becomes a chip too
   - + File under Resources and Homework
   - importing a spreadsheet: a cell's link becomes a chip named after the cell's text above it
   - plans saved before chips existed: their addresses turn into chips once (plFilesMigrate)
   Google gives no file names to a page without signing in, so a bare address is named for its kind ("Google Doc") until renamed. */
const PL_FILE_KINDS = [
  [/docs\.google\.com\/document\//, 'doc', 'Google Doc', '#4285F4'],
  [/docs\.google\.com\/spreadsheets\//, 'sheet', 'Google Sheet', '#0F9D58'],
  [/docs\.google\.com\/presentation\//, 'slides', 'Google Slides', '#F4B400'],
  [/docs\.google\.com\/forms\/|forms\.gle\//, 'form', 'Google Form', '#7248B9'],
  [/docs\.google\.com\/drawings\//, 'drawing', 'Google Drawing', '#DB4437'],
  [/drive\.google\.com\/drive\/(u\/\d+\/)?folders\//, 'folder', 'Drive folder', '#5F6368'],
  [/drive\.google\.com\//, 'file', 'Drive file', '#5F6368'],
  [/classroom\.google\.com\//, 'classroom', 'Google Classroom', '#1E8E3E'],
  [/(youtube\.com|youtu\.be)\//, 'video', 'YouTube video', '#FF0000'],
  [/desmos\.com\//, 'link', 'Desmos', '#2F7D32'],
  [/phet\.colorado\.edu\//, 'link', 'PhET simulation', '#5b6475']];
const PL_URL_RE = /https?:\/\/[^\s<>"']+/g;
function plFileKind(u, t){
  const k = PL_FILE_KINDS.find(([re]) => re.test(u)) || [null, 'link', '', '#5b6475'];
  let kind = k[1], color = k[3];
  if (kind === 'file' && /\.pdf$/i.test(String(t || ''))){ kind = 'pdf'; color = '#DB4437'; }
  let label = k[2]; if (!label){ try { label = new URL(u).hostname.replace(/^www\./, ''); } catch { label = 'Link'; } }
  return {kind, label, color};
}
const PL_FILE_GLYPH = {doc:'<path d="M5 6h6M5 8.5h6M5 11h4" stroke="#fff" stroke-width="1.2"/>', sheet:'<path d="M4.5 6h7v5.5h-7zM4.5 8.7h7M8 6v5.5" stroke="#fff" stroke-width="1.1" fill="none"/>',
  slides:'<rect x="4.5" y="6" width="7" height="5" rx=".6" stroke="#fff" stroke-width="1.2" fill="none"/>', form:'<circle cx="5.3" cy="6.5" r=".8" fill="#fff"/><circle cx="5.3" cy="9.5" r=".8" fill="#fff"/><path d="M7 6.5h4.5M7 9.5h4.5" stroke="#fff" stroke-width="1.2"/>',
  drawing:'<path d="M5 11l4.5-4.5 1.5 1.5L6.5 12.5H5z" fill="#fff"/>', folder:'<path d="M4 6.2h3l1 1h4v4.3H4z" fill="#fff"/>', file:'<path d="M5.5 4.8h3.5l2 2v5h-5.5z" fill="#fff"/>', pdf:'<text x="8" y="10.8" font-size="5" font-family="Arial" font-weight="700" fill="#fff" text-anchor="middle">PDF</text>',
  classroom:'<circle cx="8" cy="7.5" r="1.4" fill="#fff"/><path d="M5 11.5c.5-1.6 1.6-2.2 3-2.2s2.5.6 3 2.2" fill="#fff"/>', video:'<path d="M6.5 5.8l4 2.4-4 2.4z" fill="#fff"/>', link:'<path d="M6.8 9.2l2.4-2.4M7.6 5.9l.8-.8a1.7 1.7 0 012.4 2.4l-.8.8M8.4 10.1l-.8.8a1.7 1.7 0 01-2.4-2.4l.8-.8" stroke="#fff" stroke-width="1.1" fill="none"/>'};
function plFileIcon(u, t){ const k = plFileKind(u, t); return `<svg class="pl-fi" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><rect x="1.5" y="1.5" width="13" height="13" rx="3" fill="${k.color}"/>${PL_FILE_GLYPH[k.kind] || PL_FILE_GLYPH.link}</svg>`; }
const plFileName = x => String((x && x.t) || '').trim() || plFileKind((x && x.u) || '').label;
const plIsUrl = l => /^https?:\/\/\S+$/.test(String(l || '').trim());
// Text with addresses in it → the text without them, and a chip for each. A line just before an address names it
// ("Chapter 2.pdf" then its link) when asked, which is how a spreadsheet cell with a link imports.
function plSplitFiles(text, pairNames){
  const lines = String(text || '').split('\n'), keep = [], files = [];
  lines.forEach(l => {
    const urls = l.match(PL_URL_RE);
    if (!urls){ keep.push(l); return; }
    const rest = l.replace(PL_URL_RE, '').replace(/\s{2,}/g, ' ').trim();
    if (!rest && urls.length === 1 && pairNames && keep.length && keep[keep.length - 1].trim() && !plIsUrl(keep[keep.length - 1])){ files.push({u:urls[0], t:keep.pop().trim()}); return; }
    // "Lab handout: <link>" names its link
    if (urls.length === 1 && /^[^:]{1,80}\s*[:\-–]$/.test(rest)){ files.push({u:urls[0].replace(/[.,;)]+$/, ''), t:rest.replace(/\s*[:\-–]$/, '').trim()}); return; }
    urls.forEach(u => files.push({u:u.replace(/[.,;)]+$/, ''), t:''}));
    if (rest && rest !== ':' && rest !== '-') keep.push(rest.replace(/[:\-–]\s*$/, '').trim());
  });
  return {text:keep.join('\n').replace(/\n{3,}/g, '\n\n').trim(), files};
}
// every box of a day: addresses in the text become chips
function plDayToFiles(d){
  if (!d) return d;
  plFields().concat(typeof PL_DAY_EXTRA !== 'undefined' ? PL_DAY_EXTRA : []).forEach(f => {
    const v = String(d[f] || ''); if (!PL_URL_RE.test(v)) return; PL_URL_RE.lastIndex = 0;
    const r = plSplitFiles(v, f === 'res' || f === 'hw');
    if (!r.files.length) return;
    if (r.text) d[f] = r.text; else Reflect.deleteProperty(d, f);
    d[f + 'Files'] = plFilesOf(d, f).concat(r.files.filter(x => !plFilesOf(d, f).some(y => y.u === x.u)));
  });
  PL_URL_RE.lastIndex = 0;
  return d;
}
// plans written before chips: once per computer's data, their links turn into chips
function plFilesMigrate(){
  const P = plData(); if (P.filesV >= 1) return;
  Object.values(P.plans || {}).forEach(bk => Object.values((bk && bk.days) || {}).forEach(plDayToFiles));
  P.filesV = 1; saveSoon();
}
// a day's files in Resources and Homework (or other boxes), for Home, the class timer, sub plans and the daily plan
// with the plan book and date it also holds the unit's files (planreuse.js), first, as on the planner
function plDayFiles(d, fs = ['res', 'hw'], b, s){
  const own = fs.flatMap(f => plFilesOf(d, f).map(x => ({u:x.u, t:x.t, f, name:plFileName(x)})));
  const un = b && s && fs.includes('res') && typeof plUnitFilesOn === 'function' ? plUnitFilesOn(b, s).filter(x => !own.some(y => y.u === x.u)).map(x => ({u:x.u, t:x.t, f:'res', name:plFileName(x), unit:true})) : [];
  return un.concat(own);
}
function plFileChips(d, s, f){
  const fs = plFilesOf(d, f), un = f === 'res' && typeof plUnitChips === 'function' ? plUnitChips(plBook(), s) : '';
  if (!fs.length) return un;
  return un + `<div class="pl-tools pl-files">${fs.map((x, i) => `<a class="pl-chip pl-file" href="${esc(x.u)}" target="_blank" rel="noopener" data-pl-file="${i}" data-d="${s}" data-f="${f}" title="${esc(plFileName(x))}: click to open, right-click to rename or remove">${plFileIcon(x.u, x.t)}<span>${esc(plFileName(x))}</span></a>`).join('')}</div>`;
}
function plFilesSet(b, s, f, list){ const d = b.days[s] || (b.days[s] = {}); if (list.length) d[f + 'Files'] = list; else Reflect.deleteProperty(d, f + 'Files'); plDayDrop(b, s); saveSoon(); }
function plFilesAdd(s, f, add){
  const b = plBook(), have = plFilesOf(b.days[s], f);
  const fresh = add.filter(x => x.u && !have.some(y => y.u === x.u));
  if (fresh.length) plFilesSet(b, s, f, have.concat(fresh));
  return fresh.length;
}
// What a paste holds: links with their names (a chip copied from Google Docs or Sheets is a named link), and the rest as text
function plPasteParts(dt){
  const html = dt.getData('text/html'), txt = dt.getData('text/plain'), files = [];
  if (html && /<a\s/i.test(html)){
    const doc = new DOMParser().parseFromString(html, 'text/html');
    $$('a[href]', doc.body).forEach(a => { const u = a.getAttribute('href'); if (!/^https?:\/\//.test(u)) return; const t = a.textContent.trim(); files.push({u, t:plIsUrl(t) || t === u ? '' : t}); a.remove(); });
    if (files.length){ $$('br', doc.body).forEach(x => x.replaceWith('\n')); $$('p,div,li,tr', doc.body).forEach(x => x.append('\n'));
      const rest = plSplitFiles(doc.body.textContent.replace(/ /g, ' '), false);
      return {files:files.concat(rest.files), text:rest.text.replace(/\n{2,}/g, '\n').trim()}; }
  }
  if (!txt || !PL_URL_RE.test(txt)){ PL_URL_RE.lastIndex = 0; return {files:[], text:txt}; }
  PL_URL_RE.lastIndex = 0;
  return plSplitFiles(txt, false);
}
document.addEventListener('paste', e => {
  const t = e.target && e.target.closest ? e.target.closest('.pl-ta') : null; if (!t || !e.clipboardData) return;
  const p = plPasteParts(e.clipboardData); if (!p.files.length) return;
  e.preventDefault();
  const s = t.dataset.plD, f = t.dataset.plF;
  if (p.text){ if (t.isContentEditable) document.execCommand('insertText', false, p.text); else t.setRangeText(p.text, t.selectionStart, t.selectionEnd, 'end'); t.dispatchEvent(new Event('input', {bubbles:true})); }
  const b = plBook(), d = b.days[s] || (b.days[s] = {}); if (t.isContentEditable) rtSaveTo(d, f, t); else d[f] = t.value; // the text first, so the day is not dropped as empty
  const n = plFilesAdd(s, f, p.files);
  renderPlan(); const again = $(`.pl-ta[data-pl-d="${s}"][data-pl-f="${f}"]`); if (again) again.focus();
  const unnamed = p.files.filter(x => !x.t).length;
  toast(n ? `${n === 1 ? 'Added as a chip' : n + ' chips added'}${unnamed ? '. Right-click a chip to give it a name.' : ''}` : 'That link is already on this day', 'success');
});
// Dropping a link (dragged from a Drive tab, the address bar or a document) on a plan box adds it like a paste
document.addEventListener('dragover', e => { const t = e.target && e.target.closest ? e.target.closest('.pl-ta') : null; if (!t || !e.dataTransfer || !e.dataTransfer.types.includes('text/uri-list')) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
document.addEventListener('drop', e => {
  const t = e.target && e.target.closest ? e.target.closest('.pl-ta') : null; if (!t || !e.dataTransfer || !e.dataTransfer.types.includes('text/uri-list')) return;
  const p = plPasteParts(e.dataTransfer); if (!p.files.length) return;
  e.preventDefault(); const s = t.dataset.plD, f = t.dataset.plF, n = plFilesAdd(s, f, p.files); renderPlan();
  toast(n ? `${n === 1 ? 'Added as a chip' : n + ' chips added'}` : 'That link is already on this day', 'success');
});
// Right-click (or long-press) a chip: rename, copy its link or take it off. A plain click opens the file.
document.addEventListener('contextmenu', e => { const a = e.target.closest && e.target.closest('a[data-pl-file]'); if (!a) return; e.preventDefault(); plFileEdit(a.dataset.d, a.dataset.f, +a.dataset.plFile); });
// A chip's name box: while it's empty (or was filled here), a Google file's real name fills it by itself when Google
// shares it quietly (gdNameQuiet); otherwise a "Get name" button asks Drive once (gdNameAsk).
function plNameWire(root, uSel, nSel){
  const U = $(uSel, root), N = $(nSel, root); if (!U || !N) return;
  const box = document.createElement('span'); box.className = 'pl-nm'; N.replaceWith(box); box.appendChild(N);
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn sm pl-nm-get'; btn.textContent = 'Get name'; btn.title = 'Show the file’s name from Google Drive'; btn.hidden = true; box.appendChild(btn);
  let auto = !N.value.trim(), seq = 0, tm = 0;
  N.addEventListener('input', () => { auto = !N.value.trim(); if (!auto) btn.hidden = true; });
  const look = async () => { const u = U.value.trim(), my = ++seq; btn.hidden = true;
    if (!auto || !gdIdOf(u)) return;
    const n = await gdNameQuiet(u); if (my !== seq || !auto) return;
    N.value = n; btn.hidden = !!n || !gdCfg(); };
  U.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(look, 300); });
  U.addEventListener('paste', () => setTimeout(look, 0));
  btn.addEventListener('click', async e => { e.preventDefault(); e.stopPropagation(); const was = root.style.visibility; root.style.visibility = 'hidden';
    let n = ''; try { n = await gdNameAsk(U.value.trim()); } finally { root.style.visibility = was; }
    if (n){ N.value = n; auto = true; btn.hidden = true; } else N.focus(); });
  look();
}
// Chips with no name anywhere in the plans get their file's name when Google shares it quietly (public files, or files
// EZA Physics can open), once per file per visit. Runs after each redraw of the planner.
let plNmBusy = false;
async function plFileNamesSoon(){
  if (plNmBusy || typeof gdCfg !== 'function' || !gdCfg()) return; plNmBusy = true;
  try {
    const want = new Map(), take = xs => (Array.isArray(xs) ? xs : []).forEach(x => { if (x && !x.t && gdIdOf(x.u)){ if (!want.has(x.u)) want.set(x.u, []); want.get(x.u).push(x); } });
    Object.values(plData().plans || {}).forEach(bk => { if (!isObj(bk)) return;
      Object.values(bk.days || {}).forEach(d => { if (isObj(d)) Object.keys(d).forEach(k => { if (/Files$/.test(k)) take(d[k]); }); });
      Object.values(bk.units || {}).forEach(r => { if (isObj(r)) take(r.files); }); });
    let got = 0;
    for (const [u, xs] of want){ const n = await gdNameQuiet(u); if (n){ xs.forEach(x => { x.t = n; }); got++; } }
    if (got){ saveSoon(); if ($('#plan-root')) renderPlan(); }
  } finally { plNmBusy = false; }
}
async function plFileEdit(s, f, i){
  const b = plBook(), x = plFilesOf(b.days[s], f)[i]; if (!x) return;
  const r = await modal({title:plFileName(x),
    body:`${F('Name', `<input class="inp" id="pl-fe-n" value="${esc(x.t || '')}" placeholder="${esc(plFileKind(x.u).label)}" autofocus>`)}${F('Link', `<input class="inp mono" id="pl-fe-u" value="${esc(x.u)}" style="font-size:12px">`)}`,
    actions:[].concat(f === 'res' && typeof plFileToUnit === 'function' && plUnitOf(b, s).u ? [{label:'Every day of the unit', value:{unit:true}}] : [], {label:'Take it off', value:{drop:true}}, {label:'Copy link', run:async () => { toast(await copyText(x.u) ? 'Link copied' : 'Copy failed', 'success'); return false; }}, {label:'Save', kind:'primary', run:root => ({t:$('#pl-fe-n', root).value.trim(), u:$('#pl-fe-u', root).value.trim()})}), onOpen:root => { gdPreload(); plNameWire(root, '#pl-fe-u', '#pl-fe-n'); }});
  if (!r) return;
  if (r.unit){ plFileToUnit(s, f, i); return; }
  const list = plFilesOf(b.days[s], f).slice();
  if (r.drop) list.splice(i, 1); else if (/^https?:\/\//.test(r.u)) list[i] = {u:r.u, t:r.t}; else { toast('A link starts with http:// or https://', 'error'); return; }
  plFilesSet(b, s, f, list); renderPlan();
}
const PL_GD_MARK = '<svg class="pl-fa-gdi" viewBox="0 0 24 21" width="24" height="21" aria-hidden="true"><path d="M8 0h8l8 13.9h-8z" fill="#FFBA00"/><path d="M8 0L0 13.9 4 20.8l8-13.9z" fill="#0F9D58"/><path d="M4 20.8h16l4-6.9H8z" fill="#4285F4"/></svg>';
async function plFileAddDialog(s, f){
  const label = plRowName(f), unit = f === 'res' && typeof plUnitFilesSet === 'function' ? plUnitOf(plBook(), s).u : '';
  let got = [], r;
  const gdSub = !gdCfg() ? 'Connect your Google account' : gdUser() ? gdUser() : 'Sign in once, then pick files';
  r = await modal({title:`Add to ${label} · ${PL_DOW3[(plDate(s).getDay() + 6) % 7]} ${plUS(s).replace(/\/\d{4}$/, "")}`,
    body:`<button class="pl-fa-gd" type="button" id="pl-fa-gd">${PL_GD_MARK}<span class="pl-fa-gdt"><b>Choose from Google Drive</b><small>${esc(gdSub)}</small></span><span class="pl-fa-chev" aria-hidden="true">›</span></button>
      <div class="pl-fa-or" aria-hidden="true"><span>or paste a link</span></div>
      <div class="pl-fa-fields">${F('Link', '<input class="inp" id="pl-fa-u" placeholder="https://docs.google.com/…" autofocus title="A chip copied from Google Docs brings its name. Several links at once work too.">')}${F('Name', '<input class="inp" id="pl-fa-n" placeholder="Optional">')}</div>
      ${unit ? `<label class="tog pl-fa-unit" title="Good for a textbook chapter. You can still hide it on one day."><input type="checkbox" id="pl-fa-unit"${plData().fileToUnit ? ' checked' : ''}><span>Show on every day of <b>${esc(unit)}</b></span></label>` : ''}
      <p class="pl-hint" id="pl-fa-more" role="status"></p>`,
    actions:[{label:'Cancel', value:null}, {label:'Add', kind:'primary', run:async root => { const u = $('#pl-fa-u', root).value.trim();
      if (root.dataset.pick === 'drive'){ delete root.dataset.pick; const toU = !!($('#pl-fa-unit', root) && $('#pl-fa-unit', root).checked); if (unit) plData().fileToUnit = toU; return {drive:true, toUnit:toU}; }
      const t = $('#pl-fa-n', root).value.trim() || (got.length > 1 ? '' : await gdNameQuiet(u));
      const list = got.length > 1 ? got : /^https?:\/\//.test(u) ? [{u, t}] : [];
      if (!list.length){ $('#pl-fa-more', root).textContent = 'Paste a link that starts with https://'; return false; }
      const toUnit = !!($('#pl-fa-unit', root) && $('#pl-fa-unit', root).checked); if (unit) plData().fileToUnit = toUnit; return toUnit ? {unit:list} : list; }}],
    onOpen:root => { gdPreload(); plNameWire(root, '#pl-fa-u', '#pl-fa-n');
      $('#pl-fa-gd', root).addEventListener('click', () => { root.dataset.pick = 'drive'; $('.mbox [data-mi="1"]', root).click(); });
      // the name box shows what the chip will be called if left empty ("Google Slides")
      $('#pl-fa-u', root).addEventListener('input', e => { const u = e.target.value.trim(); got = []; $('#pl-fa-more', root).textContent = ''; $('#pl-fa-n', root).placeholder = /^https?:\/\/\S/.test(u) ? plFileKind(u).label : 'Optional'; });
      // a pasted chip, or text with several links in it (a list copied from a doc or a sheet column)
      $('#pl-fa-u', root).addEventListener('paste', e => { const p = plPasteParts(e.clipboardData); if (!p.files.length) return; e.preventDefault(); got = p.files;
      $('#pl-fa-u', root).value = p.files[0].u; if (p.files[0].t) $('#pl-fa-n', root).value = p.files[0].t;
      $('#pl-fa-more', root).textContent = p.files.length > 1 ? `${p.files.length} files will be added: ${p.files.map(plFileName).join(', ')}` : ''; }); }});
  if (!r) return;
  if (r.drive){
    const picked = await gdPick('plan'); if (!picked.length) return;
    const list = picked.map(d => ({u:d.url || `https://drive.google.com/open?id=${encodeURIComponent(d.id)}`, t:d.name}));
    if (r.toUnit) r = {unit:list}; else { const n = plFilesAdd(s, f, list); renderPlan(); toast(n ? `${n === 1 ? list[0].t : n + ' files'} added` : 'Already on this day', 'success'); return; }
  }
  if (r.unit){ const b = plBook(), have = plUnitFiles(b, unit), fresh = r.unit.filter(x => !have.some(y => y.u === x.u)); if (fresh.length) plUnitFilesSet(b, unit, have.concat(fresh)); renderPlan();
    toast(fresh.length ? `On every day of ${unit}` : 'Already on this unit', 'success'); return; }
  const n = plFilesAdd(s, f, r); renderPlan(); toast(n ? `${n === 1 ? 'File' : n + ' files'} added` : 'Already on this day', 'success');
}
Object.assign(ACT, {'pl-file-add':b => plFileAddDialog(b.dataset.d, b.dataset.f)});
