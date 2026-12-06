/* ---------- Formatted text in lesson plans: bold, italics, underline, bullets and numbered lists ----------
   Plan boxes stay plain text so the week grid, copying to a sheet and backups keep working. Formatting is written
   with a few marks, the way many teachers already type it:
     **bold**   *italics*   __underline__   "- " starts a bullet   "1. " starts a numbered line
   The daily plan edits them as real formatting (a toolbar, Ctrl+B / Ctrl+I / Ctrl+U), the week grid shows the marks,
   and both printouts show the formatting. A lone * between letters (m*a) stays a star. */
const RT_BUL = /^\s*[-•*]\s+/, RT_NUM = /^\s*(\d+)[.)]\s+/;
function rtInline(t){
  return esc(String(t || ''))
    .replace(/\*\*(?=\S)([^*\n]+?)\*\*/g, '<b>$1</b>')
    .replace(/__(?=\S)([^_\n]+?)__/g, '<u>$1</u>')
    .replace(/(^|[^\w*])\*(?=\S)([^*\n]+?)\*(?!\w)/g, '$1<i>$2</i>');
}
// a box's text → HTML: lines with <br>, bullet and number lines as lists (no newlines left, so pre-wrap cells are safe)
function rtToHTML(t){
  const out = []; let list = null;
  const close = () => { if (list){ out.push(`<${list.k}${list.k === 'ol' && list.start !== 1 ? ` start="${list.start}"` : ''}>${list.items.map(x => `<li>${x}</li>`).join('')}</${list.k}>`); list = null; } };
  String(t || '').split('\n').forEach(l => {
    const nb = l.match(RT_NUM), k = RT_BUL.test(l) && !/^\s*\*\*/.test(l) ? 'ul' : nb ? 'ol' : '';
    if (k){ if (!list || list.k !== k){ close(); list = {k, start:nb ? +nb[1] : 1, items:[]}; } list.items.push(rtInline(l.replace(k === 'ul' ? RT_BUL : RT_NUM, ''))); return; }
    close(); out.push(rtInline(l) + '<br>');
  });
  close();
  return out.join('').replace(/<br>$/, '');
}
// the marks taken out, for places that show plain text
const rtPlain = t => String(t || '').replace(/\*\*(?=\S)([^*\n]+?)\*\*/g, '$1').replace(/__(?=\S)([^_\n]+?)__/g, '$1').replace(/(^|[^\w*])\*(?=\S)([^*\n]+?)\*(?!\w)/g, '$1$2');
const rtLine = l => rtPlain(String(l || '').replace(/^\s*\*\*/.test(l) ? /^$/ : RT_BUL, '').replace(RT_NUM, ''));
// an editor's (or a paste's) HTML → the box's text with marks
function rtFromHTML(node){
  const lines = []; let cur = '';
  const nl = () => { lines.push(cur); cur = ''; };
  const walk = (n, fmt) => {
    if (n.nodeType === 3){ cur += n.nodeValue.replace(/ /g, ' ').replace(/\n/g, ' '); return; }
    if (n.nodeType !== 1) return;
    const tag = n.tagName, st = n.getAttribute('style') || '';
    if (tag === 'BR'){ nl(); return; }
    if (tag === 'UL' || tag === 'OL'){ if (cur.trim()) nl(); let i = +(n.getAttribute('start') || 1);
      [...n.children].forEach(li => { cur = tag === 'UL' ? '- ' : `${i++}. `; [...li.childNodes].forEach(c => walk(c, fmt)); nl(); }); return; }
    const b = (tag === 'B' || tag === 'STRONG') && !/font-weight:\s*(normal|[1-5]00)/.test(st) || /font-weight:\s*(bold|[6-9]00)/.test(st), it = tag === 'I' || tag === 'EM' || /font-style:\s*italic/.test(st), u = tag === 'U' || /text-decoration[^;]*underline/.test(st);
    const block = /^(DIV|P|H[1-6]|LI|TR|BLOCKQUOTE)$/.test(tag);
    if (block && cur.trim()) nl();
    // marks wrap the text inside, never the spaces around it
    const open = [b && !fmt.b ? '**' : '', it && !fmt.i ? '*' : '', u && !fmt.u ? '__' : ''].join('');
    const start = cur.length, lineAt = lines.length;
    [...n.childNodes].forEach(c => walk(c, {b:fmt.b || b, i:fmt.i || it, u:fmt.u || u}));
    // marks go around each line's text (a list line keeps its "- " or "1. " in front), so bold across lines stays bold
    if (open){ const shut = [...open.match(/\*\*|\*|__/g)].reverse().join('');
      const wrap = t => { const pre = (t.match(/^(\s*(?:- |\d+\. ))/) || [''])[0], body = t.slice(pre.length), lead = body.match(/^\s*/)[0], trail = body.match(/\s*$/)[0], core = body.trim();
        return core ? pre + lead + open + core + shut + trail : t; };
      if (lines.length === lineAt) cur = cur.slice(0, start) + wrap(cur.slice(start));
      else { lines[lineAt] = lines[lineAt].slice(0, start) + wrap(lines[lineAt].slice(start)); for (let k = lineAt + 1; k < lines.length; k++) lines[k] = wrap(lines[k]); cur = wrap(cur); } }
    if (block && cur.trim()) nl();
  };
  [...node.childNodes].forEach(c => walk(c, {}));
  if (cur) nl();
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '');
}
// The editor: a toolbar and a box that edits the formatting directly
const RT_TOOLS = [['bold', '<b>B</b>', 'Bold (Ctrl+B)'], ['italic', '<i>I</i>', 'Italics (Ctrl+I)'], ['underline', '<u>U</u>', 'Underline (Ctrl+U)'],
  ['insertUnorderedList', '• List', 'Bulleted list'], ['insertOrderedList', '1. List', 'Numbered list'], ['removeFormat', 'Clear', 'Take the formatting off the selected text']];
function rtEditor(f, text, ph, rows){
  return `<div class="rt-wrap"><div class="rt-bar" role="toolbar" aria-label="Formatting">${RT_TOOLS.map(([c, l, t]) => `<button type="button" class="rt-b" data-rt="${c}" title="${t}" aria-label="${t}">${l}</button>`).join('')}</div>
    <div class="inp rt-ed dp-f dp-rt${String(text || '').trim() ? '' : ' rt-empty'}" contenteditable="true" role="textbox" aria-multiline="true" data-f="${f}" data-ph="${esc(ph || '')}" style="min-height:${1.5 * rows + .8}em">${rtToHTML(text)}</div></div>`;
}
const RT_CSS = `.rt-wrap{display:grid;gap:3px}.rt-bar{display:flex;flex-wrap:wrap;gap:3px}
.rt-b{min-width:30px;height:26px;padding:0 7px;border:1px solid var(--line);border-radius:6px;background:var(--panel,#fff);color:inherit;font:inherit;font-size:12.5px;cursor:pointer}
.rt-b:hover{border-color:var(--accent,#0071e3)}.rt-b.on{background:var(--soft,#eef2f7);border-color:var(--accent,#0071e3)}
.rt-ed{white-space:normal;overflow-wrap:anywhere;line-height:1.5;cursor:text;height:auto}
.rt-ed ul,.rt-ed ol{margin:2px 0;padding-left:22px}.rt-ed ul{list-style:disc}.rt-ed ol{list-style:decimal}
.rt-ed.rt-empty::before{content:attr(data-ph);color:#8a93a3;white-space:pre-wrap;pointer-events:none}`;
function rtStyle(){ if ($('#rt-style')) return; const st = document.createElement('style'); st.id = 'rt-style'; st.textContent = RT_CSS; document.head.appendChild(st); }
const rtIsEmpty = el => !el.textContent.trim() && !el.querySelector('li');
// the toolbar keeps the selection (mousedown), and its buttons light up for the formatting under the cursor
document.addEventListener('mousedown', e => { const b = e.target.closest && e.target.closest('.rt-b'); if (b) e.preventDefault(); });
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.rt-b'); if (!b) return;
  const ed = $('.rt-ed', b.closest('.rt-wrap')); if (!ed) return;
  if (document.activeElement !== ed) ed.focus();
  document.execCommand('styleWithCSS', false, false);
  document.execCommand(b.dataset.rt, false, null);
  if (b.dataset.rt === 'removeFormat'){ document.execCommand('unlink', false, null); }
  ed.classList.toggle('rt-empty', rtIsEmpty(ed)); rtMarkBar(ed);
});
function rtMarkBar(ed){ const bar = ed && $('.rt-bar', ed.closest('.rt-wrap')); if (!bar) return;
  $$('.rt-b', bar).forEach(b => { let on = false; try { on = ['bold', 'italic', 'underline', 'insertUnorderedList', 'insertOrderedList'].includes(b.dataset.rt) && document.queryCommandState(b.dataset.rt); } catch {} b.classList.toggle('on', on); }); }
document.addEventListener('selectionchange', () => { const a = document.activeElement; if (a && a.classList && a.classList.contains('rt-ed')) rtMarkBar(a); });
document.addEventListener('input', e => { const t = e.target; if (t.classList && t.classList.contains('rt-ed')) t.classList.toggle('rt-empty', rtIsEmpty(t)); });
// a paste keeps bold, italics, underline and lists (from Google Docs too) and drops fonts, colors and sizes
document.addEventListener('paste', e => {
  const t = e.target.closest && e.target.closest('.rt-ed'); if (!t || !e.clipboardData) return;
  e.preventDefault();
  const html = e.clipboardData.getData('text/html'), txt = e.clipboardData.getData('text/plain');
  let md = txt;
  if (html){ const doc = new DOMParser().parseFromString(html, 'text/html'); $$('style,script,meta,title', doc).forEach(x => x.remove()); md = rtFromHTML(doc.body); }
  document.execCommand('insertHTML', false, rtToHTML(md));
  t.classList.toggle('rt-empty', rtIsEmpty(t));
});
