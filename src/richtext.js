/* ---------- Formatted text in lesson plans: bold, italics, underline, bullets and numbered lists ----------
   Plan boxes stay plain text so the week grid, copying to a sheet and backups keep working. Formatting is written
   with a few marks, the way many teachers already type it:
     **bold**   *italics*   __underline__   "- " starts a bullet   "1. " starts a numbered line
   The daily plan edits them as real formatting (a toolbar, Ctrl+B / Ctrl+I / Ctrl+U), the week grid shows the marks,
   and both printouts show the formatting. A lone * between letters (m*a) stays a star. */
const RT_BUL = /^\s*[-•*]\s+/, RT_NUM = /^\s*(\d+)[.)]\s+/;
function rtInline(t){
  // equations, \( LaTeX \) (rteq.js), are set aside so the marks never reach inside them
  const eqs = []; t = String(t || '').replace(/\\\((.+?)\\\)/g, (m, x) => { eqs.push(x); return `\uE010${eqs.length - 1}\uE011`; });
  return esc(t)
    .replace(/\*\*(?=\S)([^*\n]+?)\*\*/g, '<b>$1</b>')
    .replace(/__(?=\S)([^_\n]+?)__/g, '<u>$1</u>')
    .replace(/(^|[^\w*])\*(?=\S)([^*\n]+?)\*(?!\w)/g, '$1<i>$2</i>')
    .replace(/\uE010(\d+)\uE011/g, (m, n) => typeof rtEqHTML === 'function' ? rtEqHTML(eqs[+n]) : esc(eqs[+n]));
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
const rtPlain = t => (typeof rtEqToPlain === 'function' ? rtEqToPlain(t) : String(t || '')).replace(/\*\*(?=\S)([^*\n]+?)\*\*/g, '$1').replace(/__(?=\S)([^_\n]+?)__/g, '$1').replace(/(^|[^\w*])\*(?=\S)([^*\n]+?)\*(?!\w)/g, '$1$2');
const rtLine = l => rtPlain(String(l || '').replace(/^\s*\*\*/.test(l) ? /^$/ : RT_BUL, '').replace(RT_NUM, ''));
// an editor's (or a paste's) HTML → the box's text with marks
function rtFromHTML(node){
  const lines = []; let cur = '';
  const nl = () => { lines.push(cur); cur = ''; };
  const walk = (n, fmt) => {
    if (n.nodeType === 3){ cur += n.nodeValue.replace(/\u200B/g, '').replace(/ /g, ' ').replace(/\n/g, ' '); return; }
    if (n.nodeType !== 1) return;
    const tag = n.tagName, st = n.getAttribute('style') || '';
    if (n.classList.contains('rt-eq')){ const x = String(n.getAttribute('data-tex') || '').replace(/\s*\n\s*/g, ' ').trim(); if (x) cur += `\\(${x}\\)`; return; }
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
  const doc = new DOMParser().parseFromString(`<div>${String(html || '').replace(/\u200B/g, '')}</div>`, 'text/html'), top = doc.body.firstElementChild;
  if (!top) return '';
  // an equation keeps only its LaTeX; it is typeset again from that
  const eqs = []; [...top.querySelectorAll('.rt-eq')].forEach(el => { const x = String(el.getAttribute('data-tex') || '').trim(); el.replaceWith(doc.createTextNode(x ? `\uE010${eqs.push(x) - 1}\uE011` : '')); });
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
  return top.innerHTML.replace(/(<br>)+$/, '').trim().replace(/\uE010(\d+)\uE011/g, (m, n) => typeof rtEqHTML === 'function' ? rtEqHTML(eqs[+n]) : esc(eqs[+n]));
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
/* The formatting bar, laid out like Google Docs: undo and redo | style, font, size | bold … highlight | link |
   alignment, lists, indents | clear | hide. Hiding it (or showing it again) is remembered for the planner (planner.barHidden). */
const RT_ICON = {
  undo:'M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z',
  redo:'M18.4 10.6C16.55 8.99 14.15 8 11.5 8c-4.65 0-8.58 3.03-9.96 7.22L3.9 16c1.05-3.19 4.05-5.5 7.6-5.5 1.95 0 3.73.72 5.12 1.88L13 16h9V7l-3.6 3.6z',
  bold:'M15.6 10.79c.97-.67 1.65-1.77 1.65-2.79 0-2.26-1.75-4-4-4H7v14h7.04c2.09 0 3.71-1.7 3.71-3.79 0-1.52-.86-2.82-2.15-3.42zM10 6.5h3c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5h-3v-3zm3.5 9H10v-3h3.5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5z',
  italic:'M10 4v3h2.21l-3.42 8H6v3h8v-3h-2.21l3.42-8H18V4z',
  underline:'M12 17c3.31 0 6-2.69 6-6V3h-2.5v8c0 1.93-1.57 3.5-3.5 3.5S8.5 12.93 8.5 11V3H6v8c0 3.31 2.69 6 6 6zm-7 2v2h14v-2H5z',
  strikeThrough:'M10 19h4v-3h-4v3zM5 4v3h5v3h4V7h5V4H5zM3 14h18v-2H3v2z',
  foreColor:'M5.49 17h2.42l1.27-3.58h5.65L16.09 17h2.42L13.25 3h-2.5L5.49 17zm4.42-5.61 2.03-5.79h.12l2.03 5.79H9.91z',
  hiliteColor:'M13.06 5.19l3.75 3.75L7.75 18H4v-3.75l9.06-9.06zm4.82 2.68-3.75-3.75 1.83-1.83c.39-.39 1.02-.39 1.41 0l2.34 2.34c.39.39.39 1.02 0 1.41l-1.83 1.83z',
  link:'M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z',
  justifyLeft:'M15 15H3v2h12v-2zm0-8H3v2h12V7zM3 13h18v-2H3v2zm0 8h18v-2H3v2zM3 3v2h18V3H3z',
  justifyCenter:'M7 15v2h10v-2H7zm-4 6h18v-2H3v2zm0-8h18v-2H3v2zm4-6v2h10V7H7zM3 3v2h18V3H3z',
  justifyRight:'M3 21h18v-2H3v2zm6-4h12v-2H9v2zm-6-4h18v-2H3v2zm6-4h12V7H9v2zM3 3v2h18V3H3z',
  justifyFull:'M3 21h18v-2H3v2zm0-4h18v-2H3v2zm0-4h18v-2H3v2zm0-4h18V7H3v2zm0-6v2h18V3H3z',
  insertUnorderedList:'M4 10.5c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5-.67-1.5-1.5-1.5zm0-6c-.83 0-1.5.67-1.5 1.5S3.17 7.5 4 7.5 5.5 6.83 5.5 6 4.83 4.5 4 4.5zm0 12c-.83 0-1.5.68-1.5 1.5s.68 1.5 1.5 1.5 1.5-.68 1.5-1.5-.67-1.5-1.5-1.5zM7 19h14v-2H7v2zm0-6h14v-2H7v2zm0-8v2h14V5H7z',
  insertOrderedList:'M2 17h2v.5H3v1h1v.5H2v1h3v-4H2v1zm1-9h1V4H2v1h1v3zm-1 3h1.8L2 13.1v.9h3v-1H3.2L5 10.9V10H2v1zm5-6v2h14V5H7zm0 14h14v-2H7v2zm0-6h14v-2H7v2z',
  outdent:'M11 17h10v-2H11v2zm-8-5 4 4V8l-4 4zm0 9h18v-2H3v2zM3 3v2h18V3H3zm8 6h10V7H11v2zm0 4h10v-2H11v2z',
  indent:'M3 21h18v-2H3v2zM3 8v8l4-4-4-4zm8 9h10v-2H11v2zM3 3v2h18V3H3zm8 6h10V7H11v2zm0 4h10v-2H11v2z',
  removeFormat:'M3.27 5 2 6.27l6.97 6.97L6.5 19h3l1.57-3.66L16.73 21 18 19.73 3.55 5.27 3.27 5zM6 5v.18L8.82 8h2.4l-.72 1.68 2.1 2.1L14.21 8H20V5H6z',
  hide:'M12 8l-6 6 1.41 1.41L12 10.83l4.59 4.58L18 14z',
  show:'M5 17v2h14v-2H5zm4.5-4.2h5l.9 2.2h2.1L12.75 4h-1.5L6.5 15h2.1l.9-2.2zM12 5.98 13.87 11h-3.74L12 5.98z',
  caret:'M7 10l5 5 5-5z'};
const rtSvg = (k, extra) => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="${RT_ICON[k]}" fill="currentColor"/>${extra || ''}</svg>`;
const RT_FONTS = ['Arial', 'Calibri', 'Cambria', 'Comic Sans MS', 'Courier New', 'Georgia', 'Inter', 'Times New Roman', 'Trebuchet MS', 'Verdana'];
const RT_STYLES = [['div', 'Normal text'], ['h3', 'Heading'], ['h4', 'Subheading']];
// Google Docs' standard palette: a gray row, a bright row, then lighter and darker shades
const RT_PALETTE = ['#000000', '#434343', '#666666', '#999999', '#b7b7b7', '#cccccc', '#d9d9d9', '#efefef', '#f3f3f3', '#ffffff',
  '#980000', '#ff0000', '#ff9900', '#ffff00', '#00ff00', '#00ffff', '#4a86e8', '#0000ff', '#9900ff', '#ff00ff',
  '#e6b8af', '#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3', '#d0e0e3', '#c9daf8', '#cfe2f3', '#d9d2e9', '#ead1dc',
  '#dd7e6b', '#ea9999', '#f9cb9c', '#ffe599', '#b6d7a8', '#a2c4c9', '#a4c2f4', '#9fc5e8', '#b4a7d6', '#d5a6bd',
  '#a61c00', '#cc0000', '#e69138', '#f1c232', '#6aa84f', '#45818e', '#3c78d8', '#3d85c6', '#674ea7', '#a64d79',
  '#5b0f00', '#660000', '#783f04', '#7f6000', '#274e13', '#0c343d', '#1c4587', '#073763', '#20124d', '#4c1130'];
// The formatting bar starts tucked away (a "Formatting" button shows it); once a teacher shows or hides it, that choice sticks
const rtBarHidden = () => { try { const b = plData().barHidden; return b === undefined ? true : !!b; } catch { return false; } };
const rtB = (cmd, tip, inner) => `<button type="button" class="rtb-b" data-rtb="${cmd}" title="${tip}" aria-label="${tip}">${inner || rtSvg(cmd)}</button>`;
const rtSep = '<span class="rtb-sep" aria-hidden="true"></span>';
function rtPop(cmd, tip, icon, bar){
  return `<span class="rtb-dd"><button type="button" class="rtb-b rtb-ddb" data-pop="${cmd}" title="${tip}" aria-label="${tip}" aria-haspopup="true">${icon}<span class="rtb-bar" data-bar="${cmd}" style="background:${bar}"></span></button>
    <div class="rtb-pop" data-for="${cmd}" hidden><button type="button" class="rtb-none" data-c="${cmd === 'hiliteColor' ? 'transparent' : 'inherit'}">${cmd === 'hiliteColor' ? 'None' : 'Reset'}</button>
    <div class="rtb-sw">${RT_PALETTE.map(c => `<button type="button" class="rtb-swb" data-c="${c}" style="background:${c}" title="${c}" aria-label="${c}"></button>`).join('')}</div>
    <label class="rtb-cus">Custom… <input type="color" data-cus="${cmd}" value="${bar}"></label></div></span>`;
}
function rtBar(){
  rtStyle();
  const hid = rtBarHidden();
  return `<div class="rtb-wrap${hid ? ' is-hidden' : ''}"><div class="rtb" role="toolbar" aria-label="Text formatting">
    ${rtB('undo', 'Undo (Ctrl+Z)')}${rtB('redo', 'Redo (Ctrl+Y)')}${rtSep}
    <select class="rtb-s rtb-style" data-rtb="formatBlock" title="Styles" aria-label="Styles">${RT_STYLES.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>${rtSep}
    <select class="rtb-s rtb-font" data-rtb="fontName" title="Font" aria-label="Font"><option value="">Font</option>${RT_FONTS.map(f => `<option value="${f}" style="font-family:'${f}'">${f}</option>`).join('')}</select>${rtSep}
    <span class="rtb-size"><button type="button" class="rtb-b rtb-sz" data-sz="-1" title="Decrease font size" aria-label="Decrease font size">−</button><input class="rtb-szn" inputmode="numeric" value="" placeholder="10" title="Font size (points)" aria-label="Font size in points"><button type="button" class="rtb-b rtb-sz" data-sz="1" title="Increase font size" aria-label="Increase font size">+</button></span>${rtSep}
    ${rtB('bold', 'Bold (Ctrl+B)')}${rtB('italic', 'Italic (Ctrl+I)')}${rtB('underline', 'Underline (Ctrl+U)')}${rtB('strikeThrough', 'Strikethrough')}
    ${rtB('subscript', 'Subscript', '<span class="rtb-t">x<sub>2</sub></span>')}${rtB('superscript', 'Superscript', '<span class="rtb-t">x<sup>2</sup></span>')}
    ${rtPop('foreColor', 'Text color', rtSvg('foreColor'), '#000000')}${rtPop('hiliteColor', 'Highlight color', rtSvg('hiliteColor'), '#ffff00')}${rtSep}
    ${rtB('link', 'Insert link')}<button type="button" class="rtb-b rtb-eqb" title="Insert equation (LaTeX)" aria-label="Insert equation"><span class="rtb-t">π</span></button>${rtSep}
    ${rtB('justifyLeft', 'Left align')}${rtB('justifyCenter', 'Center align')}${rtB('justifyRight', 'Right align')}${rtB('justifyFull', 'Justify')}${rtSep}
    ${rtB('insertUnorderedList', 'Bulleted list')}${rtB('insertOrderedList', 'Numbered list')}${rtB('outdent', 'Decrease indent')}${rtB('indent', 'Increase indent')}${rtSep}
    ${rtB('removeFormat', 'Clear formatting')}
    ${rtSep}<button type="button" class="rtb-b rtb-toggle" data-bar-toggle="hide" title="Hide the formatting bar" aria-label="Hide the formatting bar">${rtSvg('hide')}</button>
    <span class="rtb-link" hidden><input class="inp" placeholder="Paste or type a link" aria-label="Link address"><button type="button" class="rtb-go">Apply</button></span></div>
    ${typeof rtEqPanel === 'function' ? rtEqPanel() : ''}
    <button type="button" class="rtb-show" data-bar-toggle="show" title="Show the formatting bar">${rtSvg('show')}<span>Formatting</span></button></div>`;
}
const RT_CSS = `.rtb-wrap{position:sticky;top:0;z-index:6;margin-bottom:8px}.rtb-wrap.is-hidden .rtb{display:none}.rtb-wrap:not(.is-hidden) .rtb-show{display:none}
.rtb{display:flex;flex-wrap:wrap;align-items:center;gap:1px;width:fit-content;max-width:100%;box-sizing:border-box;padding:4px 8px;min-height:40px;border-radius:24px;background:#edf2fa;color:#444746;font:13px/1 Inter,Arial,sans-serif;box-shadow:0 1px 2px rgba(60,64,67,.12)}
html.dk .rtb{background:#2a2d33;color:#e3e3e3}
.rtb-b{display:inline-flex;align-items:center;justify-content:center;gap:2px;height:28px;min-width:28px;padding:0 4px;border:0;border-radius:4px;background:transparent;color:inherit;font:inherit;cursor:pointer}
.rtb-b:hover{background:rgba(68,71,70,.08)}.rtb-b.on{background:#d3e3fd;color:#041e49}html.dk .rtb-b.on{background:#3c4a63;color:#fff}
.rtb-b:focus-visible,.rtb-s:focus-visible,.rtb-szn:focus-visible{outline:2px solid #0b57d0;outline-offset:1px}
.rtb-t{font:600 14px/1 Georgia,serif}.rtb-t sub,.rtb-t sup{font-size:9px}
.rtb-sep{width:1px;height:20px;background:#c7c7c7;margin:0 6px}
.rtb-s{height:28px;border:0;border-radius:4px;background:transparent;color:inherit;font:inherit;padding:0 4px;cursor:pointer}.rtb-s:hover{background:rgba(68,71,70,.08)}
.rtb-style{width:118px}.rtb-font{width:120px}
.rtb-size{display:inline-flex;align-items:center;gap:1px}.rtb-sz{font-size:17px;min-width:24px}
.rtb-szn{width:34px;height:24px;border:1px solid #747775;border-radius:4px;text-align:center;font:inherit;background:transparent;color:inherit;padding:0}
.rtb-dd{position:relative;display:inline-flex}.rtb-ddb{flex-direction:column;gap:0;padding-top:2px}.rtb-ddb svg{height:15px}
.rtb-bar{display:block;width:16px;height:4px;border-radius:1px;border:1px solid rgba(0,0,0,.15);margin-top:1px}
.rtb-pop{position:absolute;top:32px;left:0;z-index:20;background:#fff;color:#1f1f1f;border-radius:8px;box-shadow:0 2px 6px rgba(60,64,67,.3),0 1px 2px rgba(60,64,67,.2);padding:8px;width:228px}
.rtb-none{width:100%;height:28px;border:0;border-radius:4px;background:transparent;text-align:left;padding:0 6px;cursor:pointer;font:inherit}.rtb-none:hover{background:#f1f3f4}
.rtb-sw{display:grid;grid-template-columns:repeat(10,18px);gap:4px;margin:6px 0}
.rtb-swb{width:18px;height:18px;border-radius:50%;border:1px solid rgba(0,0,0,.12);cursor:pointer;padding:0}.rtb-swb:hover{box-shadow:0 0 0 2px #fff,0 0 0 3px #747775}
.rtb-cus{position:relative;display:block;padding:4px 6px;border-radius:4px;cursor:pointer}.rtb-cus:hover{background:#f1f3f4}.rtb-cus input{position:absolute;inset:0;opacity:0;cursor:pointer}
.rtb-grow{flex:1}
.rtb-link{display:inline-flex;gap:4px;align-items:center;margin-left:6px}.rtb-link .inp{height:28px;width:240px;font-size:12.5px}.rtb-go{height:28px;padding:0 12px;border:0;border-radius:14px;background:#0b57d0;color:#fff;font:inherit;cursor:pointer}
.rtb-show{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 14px 0 10px;border:0;border-radius:16px;background:#edf2fa;color:#444746;font:500 13px Inter,Arial,sans-serif;cursor:pointer;box-shadow:0 1px 2px rgba(60,64,67,.12)}.rtb-show:hover{background:#dfe6f3}
.rt-ed{white-space:normal;overflow-wrap:anywhere;line-height:1.5;cursor:text;height:auto}
.rt-ed ul,.rt-ed ol,.rt-rich ul,.rt-rich ol{margin:2px 0;padding-left:22px}.rt-ed ul,.rt-rich ul{list-style:disc}.rt-ed ol,.rt-rich ol{list-style:decimal}
.rt-ed h3,.rt-rich h3{font-size:1.4em;font-weight:700;margin:2px 0}.rt-ed h4,.rt-rich h4{font-size:1.2em;font-weight:700;margin:2px 0}
.rt-ed blockquote,.rt-rich blockquote{margin:0 0 0 24px}.rt-ed a,.rt-rich a{color:#0b57d0;text-decoration:underline}
.rt-ed.rt-empty::before{content:attr(data-ph);color:#8a93a3;white-space:pre-wrap;pointer-events:none}`;
function rtStyle(){ const css = RT_CSS + (typeof rtEqCss === 'function' ? '\n' + rtEqCss() : ''), old = $('#rt-style'); if (old && old.textContent === css) return; if (old) old.remove(); const st = document.createElement('style'); st.id = 'rt-style'; st.textContent = css; document.head.appendChild(st); }
const rtIsEmpty = el => !el.textContent.replace(/\u200B/g, '').trim() && !el.querySelector('li');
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
function rtAfter(ed){
  ed.classList.toggle('rt-empty', rtIsEmpty(ed));
  ed.dispatchEvent(new Event('input', {bubbles:true}));
  const s = getSelection(); if (s.rangeCount) RT_LAST = {ed, r:s.getRangeAt(0).cloneRange()};
  rtMarkBars();
}
/* With only a cursor (nothing selected), a style button turns the style on for what is typed next, like Google Docs:
   an empty styled piece (holding a zero-width space, removed on save) goes in at the cursor and the cursor goes inside it.
   Turning a style off at the cursor, and every command with a selection, uses the browser's own commands. */
const RT_CARET = {bold:() => document.createElement('b'), italic:() => document.createElement('i'), underline:() => document.createElement('u'),
  strikeThrough:() => rtSpan('textDecorationLine', 'line-through'), subscript:() => rtSpan('verticalAlign', 'sub'), superscript:() => rtSpan('verticalAlign', 'super'),
  foreColor:v => rtSpan('color', v), hiliteColor:v => rtSpan('backgroundColor', v), fontName:v => rtSpan('fontFamily', v), fontSizePt:v => rtSpan('fontSize', v + 'pt')};
function rtSpan(k, v){ const sp = document.createElement('span'); sp.style[k] = v; return sp; }
function rtCaret(ed, cmd, val){
  const sel = getSelection(); if (!sel.rangeCount || !sel.isCollapsed || !RT_CARET[cmd]) return false;
  if (['bold', 'italic', 'underline', 'strikeThrough', 'subscript', 'superscript'].includes(cmd)){ let on = false; try { on = document.queryCommandState(cmd); } catch {} if (on) return false; }
  const r = sel.getRangeAt(0); if (!ed.contains(r.startContainer)) return false;
  // a styled piece still empty at the cursor takes the new style too, so color then bold both apply
  const host = r.startContainer.nodeType === 3 ? r.startContainer.parentElement : r.startContainer;
  if (host && host !== ed && ed.contains(host) && host.textContent === '\u200B' && host.closest('[data-rtc]')){
    const inner = RT_CARET[cmd](val); if (inner.tagName === 'SPAN' && host.tagName === 'SPAN'){ host.style.cssText += ';' + inner.style.cssText; rtPutIn(host); return true; }
    inner.setAttribute('data-rtc', ''); inner.textContent = '\u200B'; host.textContent = ''; host.appendChild(inner); rtPutIn(inner); return true; }
  const el = RT_CARET[cmd](val); el.setAttribute('data-rtc', ''); el.textContent = '\u200B';
  r.insertNode(el); rtPutIn(el); return true;
}
function rtPutIn(el){ const r = document.createRange(); r.setStart(el.firstChild, 1); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
// styled pieces left empty (the cursor moved on without typing) go away
function rtCaretTidy(ed){ $$('[data-rtc]', ed).forEach(x => { if (x.textContent.replace(/\u200B/g, '') === '' && !x.contains(getSelection().anchorNode)) x.remove(); else if (x.textContent.replace(/\u200B/g, '') !== ''){ x.removeAttribute('data-rtc'); x.childNodes.forEach(n => { if (n.nodeType === 3 && /\u200B/.test(n.nodeValue) && n.nodeValue.replace(/\u200B/g, '')){ const sel = getSelection(), at = sel.anchorNode === n ? sel.anchorOffset : -1, cut = n.nodeValue.slice(0, Math.max(0, at)).split('\u200B').length - 1; n.nodeValue = n.nodeValue.replace(/\u200B/g, ''); if (at >= 0){ const r = document.createRange(); r.setStart(n, Math.max(0, at - cut)); r.collapse(true); sel.removeAllRanges(); sel.addRange(r); } } }); } }); }
document.addEventListener('selectionchange', () => { if (RT_LAST && RT_LAST.ed.isConnected && RT_LAST.ed.querySelector('[data-rtc]')) rtCaretTidy(RT_LAST.ed); });
function rtDo(cmd, val){
  const ed = rtBack(); if (!ed){ toast('Click into a box first, then pick formatting.', ''); return; }
  if (rtCaret(ed, cmd, val)){ rtAfter(ed); return; }
  document.execCommand('styleWithCSS', false, !['bold', 'italic', 'underline', 'undo', 'redo'].includes(cmd));
  document.execCommand(cmd, false, val == null ? null : val);
  if (cmd === 'removeFormat'){ document.execCommand('unlink', false, null); document.execCommand('formatBlock', false, 'div'); }
  if (cmd === 'createLink') $$('a[href]', ed).forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
  rtAfter(ed);
}
// a size in points, like Docs: the selection is wrapped at size 7, then each of those becomes the exact size
function rtSize(pt){
  pt = Math.max(6, Math.min(72, Math.round(+pt || 0))); if (!pt) return;
  const ed = rtBack(); if (!ed){ toast('Click into a box first, then pick formatting.', ''); return; }
  if (rtCaret(ed, 'fontSizePt', pt)){ rtAfter(ed); return; }
  document.execCommand('styleWithCSS', false, false);
  document.execCommand('fontSize', false, '7');
  const made = $$('font[size="7"]', ed).map(f => { const sp = document.createElement('span'); sp.style.fontSize = pt + 'pt'; if (f.color) sp.style.color = f.color; if (f.face) sp.style.fontFamily = f.face; sp.append(...f.childNodes); f.replaceWith(sp); return sp; });
  // keep the whole selection selected, so the next click (+, a color) applies to all of it
  if (made.length){ const r = document.createRange(); r.setStart(made[0], 0); r.setEnd(made[made.length - 1], made[made.length - 1].childNodes.length); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  $$('span', ed).forEach(sp => { if (/xxx-large/.test(sp.style.fontSize)) sp.style.fontSize = pt + 'pt'; });
  rtAfter(ed);
}
// the size, font and style of the text under the cursor show in the bar, and buttons light up
function rtMarkBars(){
  $$('.rtb .rtb-b[data-rtb]').forEach(b => { let on = false; try { on = ['bold', 'italic', 'underline', 'strikeThrough', 'subscript', 'superscript', 'insertUnorderedList', 'insertOrderedList', 'justifyCenter', 'justifyRight', 'justifyFull'].includes(b.dataset.rtb) && document.queryCommandState(b.dataset.rtb); } catch {} b.classList.toggle('on', on); });
  if (!RT_LAST || !RT_LAST.ed.isConnected) return;
  const n = RT_LAST.r.startContainer, el = n.nodeType === 1 ? n : n.parentElement; if (!el) return;
  const cs = getComputedStyle(el), pt = Math.round(parseFloat(cs.fontSize) * .75), fam = (cs.fontFamily.split(',')[0] || '').replace(/["']/g, '').trim();
  const blk = el.closest('h3,h4'), style = blk && RT_LAST.ed.contains(blk) ? blk.tagName.toLowerCase() : 'div';
  $$('.rtb').forEach(bar => { const sz = $('.rtb-szn', bar); if (sz && document.activeElement !== sz) sz.value = pt || '';
    const fs = $('.rtb-font', bar); if (fs) fs.value = RT_FONTS.includes(fam) ? fam : '';
    const st = $('.rtb-style', bar); if (st) st.value = style; });
}
function rtPopsClose(but){ $$('.rtb-pop').forEach(p => { if (p !== but) p.hidden = true; }); }
function rtBarShow(show){ try { plData().barHidden = !show; saveSoon(); } catch {} $$('.rtb-wrap').forEach(w => w.classList.toggle('is-hidden', !show)); }
// toolbar buttons keep the box's selection (mousedown); selects, colors and the size box put it back first
document.addEventListener('mousedown', e => { const b = e.target.closest && e.target.closest('.rtb-b,.rtb-swb,.rtb-none'); if (b) e.preventDefault(); });
document.addEventListener('click', e => {
  const t = e.target.closest ? e.target : null; if (!t) return;
  const tog = t.closest('[data-bar-toggle]'); if (tog){ rtBarShow(tog.dataset.barToggle === 'show'); return; }
  const sw = t.closest('.rtb-swb,.rtb-none'); if (sw){ const pop = sw.closest('.rtb-pop'), cmd = pop.dataset.for, c = sw.dataset.c; pop.hidden = true;
    if (c !== 'inherit' && c !== 'transparent') $$(`.rtb-bar[data-bar="${cmd}"]`).forEach(x => { x.style.background = c; });
    rtDo(cmd, c === 'inherit' ? '#000000' : c); if (c === 'inherit' && RT_LAST) $$('span,font', RT_LAST.ed).forEach(x => { if (/^(rgb\(0, 0, 0\)|#000000)$/.test(x.style.color)) x.style.removeProperty('color'); }); return; }
  const dd = t.closest('.rtb-ddb'); if (dd){ const pop = $(`.rtb-pop[data-for="${dd.dataset.pop}"]`, dd.closest('.rtb-dd')); rtPopsClose(pop); pop.hidden = !pop.hidden; return; }
  if (!t.closest('.rtb-pop')) rtPopsClose();
  const sz = t.closest('.rtb-sz'); if (sz){ const box = $('.rtb-szn', sz.closest('.rtb')); const cur = +box.value || 10; rtSize(cur + +sz.dataset.sz); box.value = Math.max(6, Math.min(72, cur + +sz.dataset.sz)); return; }
  if (t.closest('.rtb-go')){ const box = t.closest('.rtb-link'), u = $('input', box).value.trim(); box.hidden = true; if (u) rtDo('createLink', /^(https?:|mailto:)/i.test(u) ? u : 'https://' + u); return; }
  const b = t.closest('.rtb-b[data-rtb]'); if (!b) return;
  if (b.dataset.rtb === 'link'){ const box = $('.rtb-link', b.closest('.rtb')); box.hidden = !box.hidden; if (!box.hidden){ const i = $('input', box); i.value = ''; i.focus(); } return; }
  rtDo(b.dataset.rtb);
});
document.addEventListener('keydown', e => {
  const t = e.target; if (!t.closest) return;
  if (e.key === 'Enter' && t.closest('.rtb-link')){ e.preventDefault(); $('.rtb-go', t.closest('.rtb-link')).click(); }
  if (e.key === 'Enter' && t.classList.contains('rtb-szn')){ e.preventDefault(); rtSize(t.value); }
  if (e.key === 'Escape' && t.closest('.rtb')) rtPopsClose();
});
document.addEventListener('change', e => { const s = e.target; if (!s.classList) return;
  if (s.classList.contains('rtb-szn')) rtSize(s.value);
  if (s.classList.contains('rtb-s') && s.value) rtDo(s.dataset.rtb, s.value); });
document.addEventListener('input', e => {
  const t = e.target; if (!t.classList) return;
  if (t.dataset && t.dataset.cus){ $$(`.rtb-bar[data-bar="${t.dataset.cus}"]`).forEach(x => { x.style.background = t.value; }); rtDo(t.dataset.cus, t.value); return; }
  if (t.classList.contains('rt-ed')) t.classList.toggle('rt-empty', rtIsEmpty(t));
});
// the editor for the daily plan's boxes (the toolbar sits once at the top of the dialog)
function rtEditor(f, html, ph, rows){
  return `<div class="inp rt-ed dp-f dp-rt${String(html || '').replace(/<br>/g, '').trim() ? '' : ' rt-empty'}" contenteditable="true" role="textbox" aria-multiline="true" data-f="${f}" data-ph="${esc(ph || '')}" style="min-height:${1.5 * rows + .8}em">${html || ''}</div>`;
}
// a paste keeps its formatting (Google Docs too) but not its fonts and sizes. Links pasted into a plan box become file chips (planfiles.js)
document.addEventListener('paste', e => {
  const t = e.target.closest && e.target.closest('.rt-ed'); if (!t || !e.clipboardData) return;
  if (t.dataset.plD && typeof plPasteParts === 'function' && plPasteParts(e.clipboardData).files.length) return;
  e.preventDefault();
  const html = e.clipboardData.getData('text/html'), txt = e.clipboardData.getData('text/plain');
  document.execCommand('insertHTML', false, html ? rtClean(html, true) : rtToHTML(txt));
  t.classList.toggle('rt-empty', rtIsEmpty(t));
});
