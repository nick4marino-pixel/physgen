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
/* ---------- The editors: the week grid's boxes and the daily plan's boxes ----------
   Each box keeps two things: its text with marks (d[f], which everything else reads: Home, sub plans, the class timer,
   standards, copying to a sheet) and, when it has formatting the marks can't hold, its formatted HTML in d[f + 'H'] =
   {h, t}. The HTML is used only while t still matches the text, so a change made elsewhere (a standards pick, an import)
   wins over old formatting. One toolbar serves every box on the screen: it acts on the box last typed in. */
const RT_TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'SUB', 'SUP', 'UL', 'OL', 'LI', 'BR', 'DIV', 'P', 'SPAN', 'FONT', 'A', 'H3', 'H4', 'BLOCKQUOTE']);
const RT_DROP = new Set(['STYLE', 'SCRIPT', 'META', 'TITLE', 'LINK', 'IMG', 'SVG', 'IFRAME', 'OBJECT', 'VIDEO', 'AUDIO', 'INPUT', 'BUTTON', 'SELECT', 'TEXTAREA', 'NOSCRIPT', 'TEMPLATE']);
const RT_STY = ['color', 'background-color', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-decoration-line', 'text-align', 'margin-left', 'padding-left', 'vertical-align'];
// keep only formatting: allowed tags and styles, safe links. A paste also drops fonts and sizes (the planner's own look wins)
function rtClean(html, paste){
  const doc = new DOMParser().parseFromString(`<div>${String(html || '')}</div>`, 'text/html'), top = doc.body.firstElementChild;
  if (!top) return '';
  const unwrap = el => { el.replaceWith(...el.childNodes); };
  const fix = el => {
    [...el.children].forEach(fix);
    if (el === top) return;
    let tag = el.tagName;
    if (RT_DROP.has(tag)){ el.remove(); return; }
    if (/^H[12]$/.test(tag) || /^H[56]$/.test(tag)){ const h = doc.createElement(/^H[12]$/.test(tag) ? 'h3' : 'h4'); h.append(...el.childNodes); el.replaceWith(h); el = h; tag = h.tagName; }
    if (!RT_TAGS.has(tag)){ if (/^(TR|TABLE|TBODY|SECTION|ARTICLE|HEADER|FOOTER)$/.test(tag)){ const dv = doc.createElement('div'); dv.append(...el.childNodes); el.replaceWith(dv); } else unwrap(el); return; }
    const keep = {};
    RT_STY.forEach(p => { const v = el.style.getPropertyValue(p); if (v && !/^(inherit|initial|unset|revert)$/.test(v)) keep[p] = v; });
    const td = el.style.getPropertyValue('text-decoration'); if (!keep['text-decoration-line'] && /underline|line-through/.test(td)) keep['text-decoration-line'] = td.match(/underline|line-through/g).join(' ');
    if (paste){ Reflect.deleteProperty(keep, 'font-family'); Reflect.deleteProperty(keep, 'font-size'); Reflect.deleteProperty(keep, 'margin-left'); Reflect.deleteProperty(keep, 'padding-left');
      if (/^(#000000|#000|black|rgb\(0, 0, 0\))$/i.test(keep.color || '')) Reflect.deleteProperty(keep, 'color');
      if (/^(transparent|#ffffff|#fff|white|rgb\(255, 255, 255\)|rgba\(0, 0, 0, 0\))$/i.test(keep['background-color'] || '')) Reflect.deleteProperty(keep, 'background-color');
      if (/^(normal|400)$/.test(keep['font-weight'] || '')) Reflect.deleteProperty(keep, 'font-weight');
      if (keep['font-style'] === 'normal') Reflect.deleteProperty(keep, 'font-style');
      if (/^(left|start)$/.test(keep['text-align'] || '')) Reflect.deleteProperty(keep, 'text-align');
      if (/^(baseline)$/.test(keep['vertical-align'] || '')) Reflect.deleteProperty(keep, 'vertical-align'); }
    // Google Docs wraps a whole copy in <b style="font-weight:normal">
    if ((tag === 'B' || tag === 'STRONG') && /normal|[1-5]00/.test(el.style.fontWeight || '')){ unwrap(el); return; }
    const href = tag === 'A' ? el.getAttribute('href') || '' : '', font = tag === 'FONT' ? {color:el.getAttribute('color'), face:paste ? null : el.getAttribute('face'), size:paste ? null : el.getAttribute('size')} : null;
    [...el.attributes].forEach(a => el.removeAttribute(a.name));
    const css = Object.entries(keep).map(([p, v]) => `${p}:${v}`).join(';'); if (css) el.setAttribute('style', css);
    if (tag === 'A'){ if (/^(https?:|mailto:)/i.test(href)){ el.setAttribute('href', href); el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener'); } else { unwrap(el); return; } }
    if (font) Object.entries(font).forEach(([k2, v]) => { if (v && /^[#\w\s,'-]{1,60}$/.test(v)) el.setAttribute(k2, v); });
    if ((tag === 'SPAN' || tag === 'FONT') && !el.attributes.length) unwrap(el);
  };
  fix(top);
  return top.innerHTML.replace(/(<br>)+$/, '').trim();
}
// a box's formatted HTML: its own when still current, otherwise its text with marks
const rtHOf = (d, f) => { const H = d && d[f + 'H']; return H && H.h && H.t === String(d[f] || '') ? H.h : ''; };
const rtHTMLOf = (d, f) => rtHOf(d, f) || rtToHTML(d && d[f]);
// save an editor into a day: the text with marks, plus the formatted HTML when the marks lose something
function rtSaveTo(d, f, ed){
  const t = rtFromHTML(ed), h = rtClean(ed.innerHTML);
  if (String(t).trim()) d[f] = t; else Reflect.deleteProperty(d, f);
  if (String(t).trim() && h && h !== rtToHTML(t)) d[f + 'H'] = {h, t}; else Reflect.deleteProperty(d, f + 'H');
}
// a grid box behaves like the textarea it replaced: .value is its text with marks, .placeholder its gray text
function rtBind(el){
  if (el.__rt) return; el.__rt = 1;
  Object.defineProperty(el, 'value', {configurable:true, get(){ return rtFromHTML(this); }, set(v){ this.innerHTML = rtToHTML(v); this.classList.toggle('rt-empty', rtIsEmpty(this)); }});
  Object.defineProperty(el, 'placeholder', {configurable:true, get(){ return this.dataset.ph || ''; }, set(v){ this.dataset.ph = v || ''; }});
}
const RT_FONTS = [['', 'Font'], ['Arial', 'Arial'], ['Calibri', 'Calibri'], ['Georgia', 'Georgia'], ['Times New Roman', 'Times New Roman'], ['Verdana', 'Verdana'], ['Courier New', 'Courier New'], ['Comic Sans MS', 'Comic Sans MS']];
const RT_SIZES = [['', 'Size'], ['1', 'Tiny'], ['2', 'Small'], ['3', 'Normal'], ['4', 'Large'], ['5', 'Larger'], ['6', 'Huge']];
const RT_BTNS = [['bold', '<b>B</b>', 'Bold (Ctrl+B)'], ['italic', '<i>I</i>', 'Italics (Ctrl+I)'], ['underline', '<u>U</u>', 'Underline (Ctrl+U)'], ['strikeThrough', '<s>S</s>', 'Strikethrough'],
  ['subscript', 'x<sub>2</sub>', 'Subscript'], ['superscript', 'x<sup>2</sup>', 'Superscript'], '|',
  ['justifyLeft', '⯇≡', 'Align left'], ['justifyCenter', '≡', 'Center'], ['justifyRight', '≡⯈', 'Align right'], '|',
  ['insertUnorderedList', '• List', 'Bulleted list'], ['insertOrderedList', '1. List', 'Numbered list'], ['outdent', '⇤', 'Decrease indent'], ['indent', '⇥', 'Increase indent'], '|',
  ['link', 'Link', 'Link the selected text'], ['removeFormat', 'Clear', 'Take the formatting off the selected text']];
function rtBar(){
  rtStyle();
  const sel = (cmd, list, t) => `<select class="rtb-s" data-rtb="${cmd}" title="${t}" aria-label="${t}">${list.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select>`;
  return `<div class="rtb" role="toolbar" aria-label="Text formatting">
    ${sel('formatBlock', [['div', 'Normal text'], ['h3', 'Heading'], ['h4', 'Subheading']], 'Paragraph style')}${sel('fontName', RT_FONTS, 'Font')}${sel('fontSize', RT_SIZES, 'Text size')}<span class="rtb-sep"></span>
    ${RT_BTNS.slice(0, 6).map(rtBtn).join('')}<span class="rtb-sep"></span>
    <label class="rtb-c" title="Text color"><span style="border-bottom:3px solid #c00000">A</span><input type="color" data-rtb="foreColor" value="#c00000" aria-label="Text color"></label>
    <label class="rtb-c" title="Highlight"><span style="background:#fff59d;padding:0 3px">ab</span><input type="color" data-rtb="hiliteColor" value="#fff59d" aria-label="Highlight color"></label><span class="rtb-sep"></span>
    ${RT_BTNS.slice(7).map(x => x === '|' ? '<span class="rtb-sep"></span>' : rtBtn(x)).join('')}
    <span class="rtb-link" hidden><input class="inp" placeholder="https://…" aria-label="Link address"><button type="button" class="rtb-b rtb-go">Add link</button></span>
    <span class="rtb-hint">Select text in a box, then pick formatting.</span></div>`;
}
const rtBtn = ([c, l, t]) => `<button type="button" class="rtb-b" data-rtb="${c}" title="${t}" aria-label="${t}">${l}</button>`;
// the editor for the daily plan's boxes (the toolbar sits once at the top of the dialog)
function rtEditor(f, html, ph, rows){
  return `<div class="inp rt-ed dp-f dp-rt${String(html || '').replace(/<br>/g, '').trim() ? '' : ' rt-empty'}" contenteditable="true" role="textbox" aria-multiline="true" data-f="${f}" data-ph="${esc(ph || '')}" style="min-height:${1.5 * rows + .8}em">${html || ''}</div>`;
}
const RT_CSS = `.rtb{display:flex;flex-wrap:wrap;align-items:center;gap:3px;padding:5px 6px;border:1px solid var(--line);border-radius:10px;background:var(--panel,#fff);position:sticky;top:0;z-index:5}
.rtb-b,.rtb-s{height:28px;min-width:30px;padding:0 7px;border:1px solid var(--line);border-radius:6px;background:var(--panel,#fff);color:inherit;font:inherit;font-size:12.5px;cursor:pointer}
.rtb-s{padding:0 4px;max-width:140px}.rtb-b:hover,.rtb-s:hover,.rtb-c:hover{border-color:var(--accent,#0071e3)}.rtb-b.on{background:var(--soft,#eef2f7);border-color:var(--accent,#0071e3)}
.rtb-c{position:relative;display:inline-flex;align-items:center;justify-content:center;height:28px;min-width:32px;border:1px solid var(--line);border-radius:6px;cursor:pointer;font-weight:700;font-size:13px}
.rtb-c input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}
.rtb-sep{width:1px;height:20px;background:var(--line);margin:0 3px}.rtb-link{display:inline-flex;gap:4px}.rtb-link .inp{height:28px;width:220px;font-size:12.5px}
.rtb-hint{font-size:11.5px;color:#5b6475;margin-left:4px}
.rt-ed{white-space:normal;overflow-wrap:anywhere;line-height:1.5;cursor:text;height:auto}
.rt-ed ul,.rt-ed ol,.rt-rich ul,.rt-rich ol{margin:2px 0;padding-left:22px}.rt-ed ul,.rt-rich ul{list-style:disc}.rt-ed ol,.rt-rich ol{list-style:decimal}
.rt-ed h3,.rt-rich h3{font-size:1.4em;font-weight:700;margin:2px 0}.rt-ed h4,.rt-rich h4{font-size:1.2em;font-weight:700;margin:2px 0}
.rt-ed blockquote,.rt-rich blockquote{margin:0 0 0 24px}.rt-ed a,.rt-rich a{color:inherit;text-decoration:underline}
.rt-ed.rt-empty::before{content:attr(data-ph);color:#8a93a3;white-space:pre-wrap;pointer-events:none}`;
function rtStyle(){ if ($('#rt-style')) return; const st = document.createElement('style'); st.id = 'rt-style'; st.textContent = RT_CSS; document.head.appendChild(st); }
const rtIsEmpty = el => !el.textContent.trim() && !el.querySelector('li');
// the box and selection the toolbar acts on
let RT_LAST = null;
document.addEventListener('selectionchange', () => {
  const sel = getSelection(); if (!sel || !sel.rangeCount) return;
  const n = sel.anchorNode, el = n && (n.nodeType === 1 ? n : n.parentElement), ed = el && el.closest('.rt-ed');
  if (ed){ RT_LAST = {ed, r:sel.getRangeAt(0).cloneRange()}; rtMarkBars(); }
});
function rtBack(){
  if (!RT_LAST || !RT_LAST.ed.isConnected) return null;
  const ed = RT_LAST.ed; ed.focus(); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(RT_LAST.r); return ed;
}
function rtDo(cmd, val){
  const ed = rtBack(); if (!ed){ toast('Click into a box first, then pick formatting.', ''); return; }
  document.execCommand('styleWithCSS', false, !['bold', 'italic', 'underline'].includes(cmd));
  document.execCommand(cmd, false, val == null ? null : val);
  if (cmd === 'removeFormat'){ document.execCommand('unlink', false, null); document.execCommand('formatBlock', false, 'div'); }
  if (cmd === 'createLink') $$('a[href]', ed).forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
  ed.classList.toggle('rt-empty', rtIsEmpty(ed));
  ed.dispatchEvent(new Event('input', {bubbles:true}));
  const s = getSelection(); if (s.rangeCount) RT_LAST = {ed, r:s.getRangeAt(0).cloneRange()};
  rtMarkBars();
}
function rtMarkBars(){
  $$('.rtb .rtb-b[data-rtb]').forEach(b => { let on = false; try { on = ['bold', 'italic', 'underline', 'strikeThrough', 'subscript', 'superscript', 'insertUnorderedList', 'insertOrderedList'].includes(b.dataset.rtb) && document.queryCommandState(b.dataset.rtb); } catch {} b.classList.toggle('on', on); });
}
// toolbar buttons keep the box's selection (mousedown), selects and colors put it back first
document.addEventListener('mousedown', e => { const b = e.target.closest && e.target.closest('.rtb-b'); if (b && !b.classList.contains('rtb-go')) e.preventDefault(); });
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.rtb-b'); if (!b) return;
  const bar = b.closest('.rtb'), box = $('.rtb-link', bar);
  if (b.classList.contains('rtb-go')){ const u = $('input', box).value.trim(); box.hidden = true; if (!u) return; rtDo('createLink', /^(https?:|mailto:)/i.test(u) ? u : 'https://' + u); return; }
  if (b.dataset.rtb === 'link'){ box.hidden = !box.hidden; if (!box.hidden){ const i = $('input', box); i.value = ''; i.focus(); } return; }
  rtDo(b.dataset.rtb);
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest && e.target.closest('.rtb-link')){ e.preventDefault(); $('.rtb-go', e.target.closest('.rtb-link')).click(); } });
document.addEventListener('change', e => { const s = e.target; if (!s.classList || !s.classList.contains('rtb-s') || !s.value) return; rtDo(s.dataset.rtb, s.value); s.selectedIndex = 0; });
document.addEventListener('input', e => {
  const t = e.target; if (!t.classList) return;
  if (t.closest && t.closest('.rtb-c')){ rtDo(t.dataset.rtb, t.value); t.closest('.rtb-c').firstElementChild.style[t.dataset.rtb === 'foreColor' ? 'borderBottomColor' : 'background'] = t.value; return; }
  if (t.classList.contains('rt-ed')) t.classList.toggle('rt-empty', rtIsEmpty(t));
});
// a paste keeps its formatting (Google Docs too) but not its fonts and sizes. Links pasted into a plan box become file chips (planfiles.js)
document.addEventListener('paste', e => {
  const t = e.target.closest && e.target.closest('.rt-ed'); if (!t || !e.clipboardData) return;
  if (t.dataset.plD && typeof plPasteParts === 'function' && plPasteParts(e.clipboardData).files.length) return;
  e.preventDefault();
  const html = e.clipboardData.getData('text/html'), txt = e.clipboardData.getData('text/plain');
  document.execCommand('insertHTML', false, html ? rtClean(html, true) : rtToHTML(txt));
  t.classList.toggle('rt-empty', rtIsEmpty(t));
});
