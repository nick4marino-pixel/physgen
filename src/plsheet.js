/* ---------- The week in a spreadsheet: Copy week for Google Sheets, and a ready-made .xlsx ----------
   Both come out ready to read with nothing to fix by hand: a wide column per day, wrapped text at the top of each cell,
   bold row labels, borders, a shaded header and days off in gray. Lesson structure goes as plain lines (the step titles,
   with the anticipatory set first and closure last); other boxes keep bold, italics and lists.
   Google Sheets only makes smart chips from its own clipboard format (application/x-vnd.google-spreadsheet-compact-table+json):
   HTML links always paste as plain blue links, and Insert → Smart chips → Convert can't handle linked names. So the copy
   carries three formats: Sheets' own table (Drive, Docs, Slides, Sheets, Forms and YouTube links become chips, several per
   cell, other links stay links), a plain HTML table for Docs and Word (no Sheets-only markup: with it, Sheets drops line
   breaks and links), and tab-separated text. Custom formats can only be set in a copy event, so the copy uses execCommand. */
const PS_W = {label:120, day:230};
// one cell of the week for a sheet: plain lines, links found as "name, then its URL on the next line"
function psParts(v){
  const out = []; String(v || '').split('\n').forEach(l => { const u = l.trim();
    if (/^https?:\/\/\S+$/.test(u) && out.length && !out[out.length - 1].u){ out[out.length - 1].u = u; return; }
    out.push({t:rtPlain(l).replace(/^\s*[-*•] /, '')}); });
  while (out.length && !out[out.length - 1].t.trim() && !out[out.length - 1].u) out.pop();
  return out;
}
// equations go to a sheet as plain text (v = (Δx)/(t)); a sheet can't show the typeset form
function psEqPlain(h){
  if (!/rt-eq/.test(h || '') || typeof rtEqPlain !== 'function') return h;
  const box = document.createElement('div'); box.innerHTML = h;
  box.querySelectorAll('.rt-eq').forEach(e => e.replaceWith(document.createTextNode(rtEqPlain(e.getAttribute('data-tex') || ''))));
  return box.innerHTML;
}
function psWeek(k, mon){
  const t = plWeekTable(k, mon, true), si = t.keys.indexOf('struct');
  return {t, rows:t.keys.map((f, j) => [f, t.rows[j][0]]).map(([f, label], j) => ({f, label, cells:t.days.map((s, i) => {
    if (plOff(s)) return {off:plOff(s)};
    const v = t.rows[j][i + 1];
    // Lesson structure as plain lines with no formatting, so it reads cleanly
    if (j === si) return {parts:psParts(v).filter(p => p.t.trim() || p.u)};
    return {parts:psParts(v), h:psEqPlain(t.hrows[j][i + 1])}; })}))};
}
const PS_TD = 'border:1px solid #000000;overflow:hidden;padding:2px 3px 2px 3px;vertical-align:top;wrap-strategy:4;white-space:normal;word-wrap:break-word;font-family:Arial;font-size:10pt;';
function psCellHTML(c){
  if (c.off) return `<td style="${PS_TD}background-color:#d9d9d9;font-weight:bold;text-align:center;vertical-align:middle;">${esc(c.off)}</td>`;
  // the box's own formatting when it has some, minus underlines (in a sheet they read as links)
  let h = c.h != null && /<(b|strong|i|em|ul|ol|li|span|font)\b/i.test(c.h) && !c.parts.some(p => p.u) ? c.h : c.parts.map(p => p.u ? `<a href="${esc(p.u)}">${esc(p.t)}</a>` : esc(p.t)).join('<br>');
  h = h.replace(/<\/?u>/gi, '').replace(/text-decoration[^;"]*;?/gi, '');
  // lists become plain lines with bullets, which a sheet keeps
  h = h.replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (m, x) => { let n = 0; return x.replace(/<li[^>]*>/gi, () => `${++n}. `).replace(/<\/li>/gi, '<br>'); }).replace(/<\/?ul[^>]*>/gi, '').replace(/<li[^>]*>/gi, '').replace(/<\/li>/gi, '<br>').replace(/(<br>)+$/i, '');
  h = h.replace(/<\/?(div|p|h3|h4|blockquote)[^>]*>/gi, m => /^<\//.test(m) ? '<br>' : '').replace(/(<br>\s*)+$/i, '');
  return `<td style="${PS_TD}">${h}</td>`;
}
/* Sheets' own clipboard table, worked out by copying cells in Sheets (Dec 2026). Per cell: "2" flags (194 empty, 195 text,
   +4096 chip runs in "19", +3072 links: blue underline runs in "17", link runs in "18"; Sheets also writes a cell link
   in "16" with +512, but that turns the whole cell blue), "5" format index into "4", text values in "3"."4" (row by row, empty
   cells left out). Lists of per-cell numbers can be shortened as [-n, v] = v n times; we always list them in full.
   Runs, like Sheets writes them: no run for plain text before the first chip or link, then {"1":start,"2":{"2":{"1":url}}}
   for a chip or {"1":start,"2":url} for a link, and {"1":start} where plain text starts again. */
const PS_CHIP = /^https:\/\/(?:docs\.google\.com\/(?:document|spreadsheets|presentation|forms|drawings|file)\/(?:u\/\d+\/)?d\/[\w-]{10,}|drive\.google\.com\/(?:file\/(?:u\/\d+\/)?d\/[\w-]{10,}|open\?id=[\w-]{10,})|(?:www\.|m\.)?youtube\.com\/watch\?v=[\w-]{6,}|youtu\.be\/[\w-]{6,})/;
const psIsChip = u => PS_CHIP.test(String(u || '').trim());
function psCompact(w, mon){
  const B = {'1':[{'1':2, '2':0, '5':{'1':2, '2':0}}, {'1':0, '2':0, '3':3}, {'1':1, '2':0, '4':1}]};
  const brd = {'5':B, '6':B, '7':B, '8':B}, base = {'10':0, '11':4, '15':'Arial'};
  // 0 header (shaded, bold, centered), 1 row label (bold), 2 plain box, 3 day off (gray, bold, centered in the middle)
  const fmts = [{'2':20990, '4':{'1':2, '2':0xf3f3f3}, ...brd, '9':1, ...base, '17':1}, {'2':20924, ...brd, ...base, '17':1},
    {'2':4540, ...brd, ...base}, {'2':20990, '4':{'1':2, '2':0xd9d9d9}, ...brd, '9':1, ...base, '10':2, '17':1}];
  const grid = [[{t:plUS(mon), f:0}].concat(w.t.head.map(h => ({t:h, f:0})))]
    .concat(w.rows.map(r => [{t:r.label, f:1}].concat(r.cells.map(c => c.off ? {t:c.off, f:3} : {parts:c.parts.filter((p, i, a) => p.t.trim() || p.u || (i && i < a.length - 1)), f:2}))));
  const flags = [], fi = [], vals = [], c17 = [], c18 = [], c19 = [];
  grid.flat().forEach(c => {
    fi.push(c.f);
    if (!c.parts){ flags.push(c.t ? 195 : 194); if (c.t) vals.push(c.t); return; }
    let txt = ''; const chips = [], links = [];
    c.parts.forEach((p, i) => { if (i) txt += '\n'; const a = txt.length, t = p.t.trim() || p.u || '';
      txt += t; if (p.u && t) (psIsChip(p.u) ? chips : links).push([a, txt.length, p.u.trim()]); });
    if (!txt){ flags.push(194); return; }
    vals.push(txt);
    const runs = (list, run) => { const out = []; let at = 0;
      list.forEach(([a, b, u]) => { if (a > at && out.length) out.push({'1':at}); out.push(run(a, u)); at = b; });
      if (at < txt.length) out.push({'1':at});
      return out; };
    let fl = 195;
    if (chips.length){ fl += 4096; c19.push({'1':runs(chips, (a, u) => ({'1':a, '2':{'2':{'1':u}}}))}); }
    if (links.length){ fl += 3072;
      c17.push({'1':runs(links, a => ({'1':a, '2':{'2':{'1':2, '2':0x1155cc}, '9':1}}))});
      c18.push({'1':runs(links, (a, u) => ({'1':a, '2':u}))}); }
    flags.push(fl);
  });
  const n = flags.length, cols = grid[0].length, o = {'1':1, '2':flags, '3':{'1':vals.map(() => 2), '4':vals}, '4':fmts, '5':fi,
    '12':flags.map(() => 1), '13':flags.map(() => 1), '15':{'1':grid.length, '2':cols}, '20':n};
  if (c17.length) Object.assign(o, {'17':c17, '18':c18});
  if (c19.length) o['19'] = c19;
  return JSON.stringify(o);
}
// put several formats on the clipboard at once; returns false where the browser won't
function psClip(data){
  let done = false;
  const on = e => { Object.entries(data).forEach(([t, v]) => e.clipboardData.setData(t, v)); e.preventDefault(); done = true; };
  document.addEventListener('copy', on, true);
  try { document.execCommand('copy'); } catch {}
  document.removeEventListener('copy', on, true);
  return done;
}
async function plCopyWeek(){
  const k = plCourse(), mon = plWeek(), w = psWeek(k, mon);
  const head = [`<td width="${PS_W.label}" style="${PS_TD}width:${PS_W.label}px;background-color:#f3f3f3;font-weight:bold;">${esc(plUS(mon))}</td>`].concat(w.t.head.map(h => `<td width="${PS_W.day}" style="${PS_TD}width:${PS_W.day}px;background-color:#f3f3f3;font-weight:bold;text-align:center;">${esc(h)}</td>`));
  const body = w.rows.map(r => `<tr><td style="${PS_TD}font-weight:bold;">${esc(r.label)}</td>${r.cells.map(psCellHTML).join('')}</tr>`);
  const html = `<meta charset="utf-8"><style type="text/css"><!--td {border: 1px solid #000000;}br {mso-data-placement:same-cell;}--></style>`
    + `<table xmlns="http://www.w3.org/1999/xhtml" cellspacing="0" cellpadding="0" dir="ltr" border="1" style="table-layout:fixed;font-size:10pt;font-family:Arial;width:0px;border-collapse:collapse;border:none">`
    + `<colgroup><col width="${PS_W.label}"/>${w.t.days.map(() => `<col width="${PS_W.day}"/>`).join('')}</colgroup><tbody><tr>${head.join('')}</tr>${body.join('')}</tbody></table>`;
  const plain = c => c.off || c.parts.map(p => p.t).join('\n');
  const all = [[plUS(mon)].concat(w.t.head)].concat(w.rows.map(r => [r.label].concat(r.cells.map(plain))));
  const tsv = all.map(r => r.map(v => /[\t\n"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v).join('\t')).join('\n');
  const chips = w.rows.some(r => r.cells.some(c => c.parts && c.parts.some(p => psIsChip(p.u))));
  const done = chips ? 'Week copied. Paste it into your sheet: Drive files and videos come in as smart chips.' : 'Week copied. Click a cell in your sheet and paste.';
  let sheets = '';
  try { sheets = psCompact(w, mon); } catch {}
  if (psClip(Object.assign({'text/html':html, 'text/plain':tsv}, sheets ? {'application/x-vnd.google-spreadsheet-compact-table+json':sheets} : {}))) return toast(done, 'success');
  try { await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html], {type:'text/html'}), 'text/plain':new Blob([tsv], {type:'text/plain'})})]); toast('Week copied. Click a cell in your sheet and paste.', 'success'); }
  catch { const ok = await copyText(tsv); toast(ok ? 'Week copied. Paste it into your sheet.' : 'Copy failed here.', ok ? 'success' : 'error'); }
}

/* ---------- .xlsx: one or more weeks stacked like a lesson plan sheet, with a blank row between weeks ---------- */
const psCol = n => { let s = ''; n++; while (n){ const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
function plXlsxWeeks(k, mons){
  const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const strs = [], idx = new Map(), si = s => { s = String(s); if (!idx.has(s)){ idx.set(s, strs.length); strs.push(s); } return idx.get(s); };
  const rows = [], merges = [], links = [];
  let r = 0;
  const cell = (c, ri, txt, st) => txt === '' ? `<c r="${psCol(c)}${ri}" s="${st}"/>` : `<c r="${psCol(c)}${ri}" s="${st}" t="s"><v>${si(txt)}</v></c>`;
  mons.forEach((mon, wi) => {
    const w = psWeek(k, mon);
    if (wi) rows.push(`<row r="${++r}"/>`);
    const hr = ++r; rows.push(`<row r="${hr}">${cell(0, hr, plUS(mon), 2)}${w.t.head.map((h, i) => cell(i + 1, hr, h, 3)).join('')}</row>`);
    const first = r + 1;
    w.rows.forEach((row, j) => { const ri = ++r;
      rows.push(`<row r="${ri}">${cell(0, ri, row.label, 2)}${row.cells.map((c, i) => {
        if (c.off) return cell(i + 1, ri, j ? '' : c.off, 4);
        const ps = c.parts, ls = ps.filter(p => p.u);
        // a cell that is one link opens it; otherwise each link's address goes under its name
        if (ls.length === 1 && ps.filter(p => p.t.trim()).length === 1){ links.push([`${psCol(i + 1)}${ri}`, ls[0].u]); return cell(i + 1, ri, ls[0].t, 5); }
        return cell(i + 1, ri, ps.map(p => p.u ? `${p.t}\n${p.u}` : p.t).join('\n'), 1); }).join('')}</row>`); });
    w.t.days.forEach((s, i) => { if (plOff(s)) merges.push(`${psCol(i + 1)}${first}:${psCol(i + 1)}${r}`); });
  });
  const cols = `<cols><col min="1" max="1" width="17" customWidth="1"/><col min="2" max="6" width="34" customWidth="1"/></cols>`;
  const sheet = H + `<worksheet xmlns="${NS}" xmlns:r="${R}"><sheetViews><sheetView workbookViewId="0"/></sheetViews>${cols}<sheetData>${rows.join('')}</sheetData>`
    + (merges.length ? `<mergeCells count="${merges.length}">${merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : '')
    + (links.length ? `<hyperlinks>${links.map(([ref], i) => `<hyperlink ref="${ref}" r:id="rL${i + 1}"/>`).join('')}</hyperlinks>` : '')
    + `<pageMargins left="0.4" right="0.4" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup orientation="landscape"/></worksheet>`;
  const font = (b, u) => `<font>${b ? '<b/>' : ''}${u ? '<u/><color rgb="FF1155CC"/>' : ''}<sz val="10"/><name val="Arial"/></font>`;
  const brd = '<border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border>';
  const xf = (f, fill, al) => `<xf numFmtId="0" fontId="${f}" fillId="${fill}" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment ${al} wrapText="1"/></xf>`;
  const styles = H + `<styleSheet xmlns="${NS}"><fonts count="3">${font(0)}${font(1)}${font(0, 1)}</fonts>`
    + `<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF3F3F3"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/><bgColor indexed="64"/></patternFill></fill></fills>`
    + `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>${brd}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>`
    + `<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${xf(0, 0, 'vertical="top"')}${xf(1, 2, 'vertical="top"')}${xf(1, 2, 'horizontal="center" vertical="top"')}${xf(1, 3, 'horizontal="center" vertical="center"')}${xf(2, 0, 'vertical="top"')}</cellXfs>`
    + `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const name = `${plCourseName(k)} plans`.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31);
  return gmZip([
    {name:'[Content_Types].xml', data:H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'},
    {name:'_rels/.rels', data:H + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name:'xl/workbook.xml', data:H + `<workbook xmlns="${NS}" xmlns:r="${R}"><sheets><sheet name="${gmX(name)}" sheetId="1" r:id="rId1"/></sheets></workbook>`},
    {name:'xl/_rels/workbook.xml.rels', data:H + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/sharedStrings" Target="sharedStrings.xml"/><Relationship Id="rId3" Type="${R}/styles" Target="styles.xml"/></Relationships>`},
    {name:'xl/worksheets/_rels/sheet1.xml.rels', data:H + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${links.map(([, u], i) => `<Relationship Id="rL${i + 1}" Type="${R}/hyperlink" Target="${gmX(u)}" TargetMode="External"/>`).join('')}</Relationships>`},
    {name:'xl/styles.xml', data:styles},
    {name:'xl/worksheets/sheet1.xml', data:sheet},
    {name:'xl/sharedStrings.xml', data:H + `<sst xmlns="${NS}" count="${strs.length}" uniqueCount="${strs.length}">${strs.map(s => `<si><t xml:space="preserve">${gmX(s)}</t></si>`).join('')}</sst>`}]);
}
async function plXlsxDialog(){
  const mon = plWeek();
  const r = await modal({title:'Download as a spreadsheet',
    body:`<p class="help mt-0">An .xlsx file with each week as a block, ready to read: wide day columns, wrapped text, bold labels and borders. Open it in Google Sheets (File → Import, or upload it to Drive) or Excel. Files and practice pages come with their links.</p>
      <div class="flex gap-3 flex-wrap">${F('First week', `<input type="date" class="inp" id="ps-a" value="${mon}">`)}${F('Weeks', `<input type="number" class="inp" id="ps-n" min="1" max="20" value="1" style="width:90px">`)}</div>`,
    actions:[{label:'Cancel', value:null}, {label:'Download', kind:'primary', run:root => ({a:$('#ps-a', root).value, n:Math.max(1, Math.min(20, Math.round(+$('#ps-n', root).value || 1)))})}]});
  if (!r || !plDate(r.a)) return;
  const d = plDate(r.a), m0 = plAdd(r.a, -((d.getDay() + 6) % 7)), mons = Array.from({length:r.n}, (_, i) => plAdd(m0, 7 * i)), k = plCourse();
  const file = `${plCourseName(k)} lesson plans ${m0}${r.n > 1 ? ` (${r.n} weeks)` : ''}.xlsx`.replace(/[\\/:*?"<>|]+/g, ' ');
  download(file, plXlsxWeeks(k, mons), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
Object.assign(ACT, {'pl-xlsx':() => plXlsxDialog()});
