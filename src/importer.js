/* ---------- Import questions from slides, documents and old tests ---------- */
/* Reads .docx, .pptx, .pdf, .txt and pasted text (or the same files from Google Drive),
   finds the numbered problems in them, and lets the teacher review before adding to the bank. */
const IMP_MIME = {
  docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  gdoc:'application/vnd.google-apps.document', gslides:'application/vnd.google-apps.presentation'};

/* --- tiny zip reader (Office files are zip archives) --- */
async function unzip(buf){
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  let eo = -1; for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50){ eo = i; break; }
  if (eo < 0) throw new Error('This file is not a Word or PowerPoint file.');
  const n = dv.getUint16(eo + 10, true); let p = dv.getUint32(eo + 16, true);
  const files = {}, td = new TextDecoder();
  for (let k = 0; k < n; k++){
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const name = td.decode(u8.subarray(p + 46, p + 46 + nl));
    files[name] = {method, csize, lo};
    p += 46 + nl + xl + cl;
  }
  const get = async (name, asText) => {
    const f = files[name]; if (!f) return null;
    const s = f.lo + 30 + dv.getUint16(f.lo + 26, true) + dv.getUint16(f.lo + 28, true);
    let data = u8.slice(s, s + f.csize);
    if (f.method === 8) data = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    else if (f.method !== 0) throw new Error('Unsupported compression in ' + name);
    return asText ? td.decode(data) : data;
  };
  return {names:Object.keys(files), text:n => get(n, true), bytes:n => get(n, false)};
}
const xmlDoc = s => new DOMParser().parseFromString(s, 'application/xml');
const kids = (el, ln) => Array.from(el ? el.children : []).filter(c => !ln || c.localName === ln);
const desc = (el, ln) => el ? Array.from(el.getElementsByTagNameNS('*', ln)) : [];
const attrNS = (el, ln) => { if (!el) return null; for (const a of el.attributes) if (a.localName === ln) return a.value; return null; };
const relPath = (base, target) => { if (target.startsWith('/')) return target.slice(1); const parts = base.split('/').slice(0, -1); target.split('/').forEach(s => { if (s === '..') parts.pop(); else if (s !== '.') parts.push(s); }); return parts.join('/'); };
async function readRels(z, partPath){
  const dir = partPath.split('/').slice(0, -1).join('/'), file = partPath.split('/').pop();
  const x = await z.text(`${dir}/_rels/${file}.rels`); const m = {};
  if (x) desc(xmlDoc(x), 'Relationship').forEach(r => { m[r.getAttribute('Id')] = {target:relPath(partPath, r.getAttribute('Target')), type:r.getAttribute('Type') || '', external:r.getAttribute('TargetMode') === 'External'}; });
  return m;
}
const IMG_EXT = {png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', gif:'image/gif', bmp:'image/bmp', svg:'image/svg+xml', webp:'image/webp'};
async function zipImage(z, path){
  const ext = (path.split('.').pop() || '').toLowerCase(); const type = IMG_EXT[ext]; if (!type) return null;
  const b = await z.bytes(path); if (!b || b.length < 400) return null;
  try { return await readImage(new Blob([b], {type})); } catch { return null; }
}
const SUP = {'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻','+':'⁺','n':'ⁿ'};
const SUB = {'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉'};
const supText = t => [...t].every(c => SUP[c]) ? [...t].map(c => SUP[c]).join('') : '^' + (t.length > 1 ? `(${t})` : t);
const subText = t => [...t].every(c => SUB[c]) ? [...t].map(c => SUB[c]).join('') : '_' + t;
const ROMAN = n => { const r = [[10,'x'],[9,'ix'],[5,'v'],[4,'iv'],[1,'i']]; let s = ''; r.forEach(([v, l]) => { while (n >= v){ s += l; n -= v; } }); return s; };
const listNum = (fmt, n) => /upperLetter|alphaUc/.test(fmt) ? String.fromCharCode(64 + ((n - 1) % 26) + 1) : /lowerLetter|alphaLc/.test(fmt) ? String.fromCharCode(96 + ((n - 1) % 26) + 1) : /upperRoman|romanUc/.test(fmt) ? ROMAN(n).toUpperCase() : /lowerRoman|romanLc/.test(fmt) ? ROMAN(n) : String(n);

/* --- Word (.docx, also Google Docs exported as Word) --- */
async function readDocx(buf){
  const z = await unzip(buf);
  const doc = xmlDoc(await z.text('word/document.xml') || '');
  const rels = await readRels(z, 'word/document.xml');
  const numX = await z.text('word/numbering.xml'); const num = {}, abs = {};
  if (numX){ const nd = xmlDoc(numX);
    desc(nd, 'abstractNum').forEach(a => { const id = attrNS(a, 'abstractNumId'); abs[id] = {}; kids(a, 'lvl').forEach(l => { const f = kids(l, 'numFmt')[0], t = kids(l, 'lvlText')[0]; abs[id][attrNS(l, 'ilvl')] = {fmt:attrNS(f, 'val') || 'decimal', text:attrNS(t, 'val') || '%1.'}; }); });
    desc(nd, 'num').forEach(n => { const a = kids(n, 'abstractNumId')[0]; num[attrNS(n, 'numId')] = attrNS(a, 'val'); }); }
  const stX = await z.text('word/styles.xml'), stNum = {};
  if (stX){ const sd = xmlDoc(stX), raw = {};
    desc(sd, 'style').forEach(st => { const id = attrNS(st, 'styleId'), pp = kids(st, 'pPr')[0], np = kids(pp, 'numPr')[0];
      raw[id] = {based:attrNS(kids(st, 'basedOn')[0], 'val'), np:np ? {numId:attrNS(kids(np, 'numId')[0], 'val'), ilvl:attrNS(kids(np, 'ilvl')[0], 'val')} : null}; });
    const res = (id, d) => { const r = raw[id]; if (!r || d > 8) return null; return r.np || res(r.based, d + 1); };
    Object.keys(raw).forEach(id => { const r = res(id, 0); if (r) stNum[id] = r; }); }
  const counters = {};
  const lines = [];
  const runText = r => { let s = '';
    const rp = kids(r, 'rPr')[0], va = attrNS(kids(rp, 'vertAlign')[0], 'val');
    const bold = !!kids(rp, 'b')[0] && attrNS(kids(rp, 'b')[0], 'val') !== '0' && attrNS(kids(rp, 'b')[0], 'val') !== 'false';
    const hi = !!kids(rp, 'highlight')[0] || (kids(rp, 'shd')[0] && !/^(auto|FFFFFF)$/i.test(attrNS(kids(rp, 'shd')[0], 'fill') || 'auto'));
    const imgs = [];
    for (const c of r.children){
      if (c.localName === 't') s += c.textContent;
      else if (c.localName === 'tab') s += ' ';
      else if (c.localName === 'br' || c.localName === 'cr') s += '\n';
      else if (c.localName === 'drawing' || c.localName === 'pict' || c.localName === 'object'){ desc(c, 'blip').forEach(b => imgs.push(attrNS(b, 'embed'))); desc(c, 'imagedata').forEach(b => imgs.push(attrNS(b, 'id'))); }
    }
    if (va === 'superscript' && s.trim()) s = supText(s.trim()); else if (va === 'subscript' && s.trim()) s = subText(s.trim());
    return {s, bold, hi, imgs};
  };
  const para = p => {
    let text = '', marks = {chars:0, bold:0, hi:0}, imgs = [];
    const walk = el => { for (const c of el.children){
      if (c.localName === 'r'){ const r = runText(c); text += r.s; const k = r.s.replace(/\s/g, '').length; marks.chars += k; if (r.bold) marks.bold += k; if (r.hi) marks.hi += k; imgs.push(...r.imgs); }
      else if (c.localName === 'oMath' || c.localName === 'oMathPara') text += desc(c, 't').map(t => t.textContent).join('');
      else if (['hyperlink', 'ins', 'smartTag', 'sdt', 'sdtContent', 'fldSimple'].includes(c.localName)) walk(c);
    } };
    walk(p);
    const ppr = kids(p, 'pPr')[0], np = kids(ppr, 'numPr')[0], sn = stNum[attrNS(kids(ppr, 'pStyle')[0], 'val') || ''];
    let prefix = '', listKey = null;
    if (np || sn){ const id = (np && attrNS(kids(np, 'numId')[0], 'val')) || (sn && sn.numId), lv = (np && attrNS(kids(np, 'ilvl')[0], 'val')) || (sn && sn.ilvl) || '0'; const a = abs[num[id]]; const L = a && a[lv];
      if (L && L.fmt !== 'bullet' && L.fmt !== 'none' && id !== '0'){
        const c = counters[id] = counters[id] || {}; c[lv] = (c[lv] || 0) + 1; Object.keys(c).forEach(k => { if (+k > +lv) c[k] = 0; });
        listKey = id + ':' + lv;
        prefix = L.text.replace(/%(\d)/g, (m, d) => listNum((a[String(+d - 1)] || L).fmt, c[String(+d - 1)] || 1)) + ' ';
        if (!/[.)]\s$/.test(prefix)) prefix = prefix.trim() + '. ';
      } else if (L && L.fmt === 'bullet') prefix = '• ';
    }
    const style = attrNS(kids(ppr, 'pStyle')[0], 'val') || '';
    const strong = marks.chars > 0 && (marks.bold >= marks.chars * 0.9 || marks.hi >= marks.chars * 0.9);
    const out = (prefix + text).split('\n');
    out.forEach((t, i) => lines.push({text:t, emph:strong, heading:/^(Heading|Title)/i.test(style) && i === 0, lk:i === 0 && prefix && prefix !== '• ' ? listKey : null, body:i === 0 ? text : t}));
    if (imgs.length) lines[lines.length - 1].imgs = imgs.map(id => rels[id] && !rels[id].external ? rels[id].target : null).filter(Boolean);
  };
  const block = el => { for (const c of el.children){
    if (c.localName === 'p') para(c);
    else if (c.localName === 'tbl') desc(c, 'tc').forEach(tc => kids(tc, 'p').forEach(para));
    else if (c.localName === 'sdt') kids(c, 'sdtContent').forEach(block);
  } };
  block(kids(doc.documentElement, 'body')[0] || doc.documentElement);
  // The question list is the first auto-numbered list with real text; other numbered lists under it are choices or parts
  const main = (lines.find(l => l.lk && l.body.trim().length > 20) || {}).lk;
  if (main){ let run = 0, prevKey = null;
    lines.forEach((l, i) => { if (!l.lk){ if (l.text.trim()) prevKey = null; return; } if (l.lk === main){ run = 0; prevKey = main; return; }
      if (qMatch(l.text) && !RX_OPT.test(l.text)){
        if (prevKey !== l.lk) run = 0; prevKey = l.lk; run++;
        let j = i, grp = []; while (j < lines.length && (lines[j].lk === l.lk || !lines[j].text.trim())){ if (lines[j].lk === l.lk) grp.push(lines[j]); j++; }
        const partsLike = l.partsLike != null ? l.partsLike : grp.some(g => /\?\s*$/.test(g.body) || RX_PART_WORD.test(g.body.trim()));
        grp.forEach(g => { g.partsLike = partsLike; });
        const letter = String.fromCharCode(64 + run); l.text = (partsLike ? letter.toLowerCase() + ') ' : letter + '. ') + l.body;
      } });
  }
  const cache = {};
  for (const l of lines) if (l.imgs){ const out = []; for (const pth of l.imgs){ if (!(pth in cache)) cache[pth] = await zipImage(z, pth); if (cache[pth]) out.push(cache[pth]); } l.imgs = out; }
  return {kind:'doc', lines};
}

/* --- PowerPoint (.pptx, also Google Slides exported as PowerPoint) --- */
async function readPptx(buf){
  const z = await unzip(buf);
  const pres = xmlDoc(await z.text('ppt/presentation.xml') || '');
  const prel = await readRels(z, 'ppt/presentation.xml');
  let order = desc(pres, 'sldId').map(s => prel[attrNS(s, 'id')]).filter(Boolean).map(r => r.target);
  if (!order.length) order = z.names.filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)));
  const slides = [];
  for (let si = 0; si < order.length; si++){
    const path = order[si]; const x = await z.text(path); if (!x) continue;
    const d = xmlDoc(x), rels = await readRels(z, path);
    const shapes = desc(d, 'sp').map(sp => {
      const ph = desc(sp, 'ph')[0], phType = ph ? (ph.getAttribute('type') || 'body') : '';
      const off = desc(sp, 'off')[0]; const y = off ? +off.getAttribute('y') : 0, xx = off ? +off.getAttribute('x') : 0;
      const counters = {};
      const paras = desc(sp, 'p').filter(p => p.namespaceURI && /drawingml/.test(p.namespaceURI)).map(p => {
        let t = '', bold = 0, chars = 0;
        for (const c of p.children){
          if (c.localName === 'r' || c.localName === 'fld'){ const rp = kids(c, 'rPr')[0]; const tx = kids(c, 't').map(e => e.textContent).join(''); const base = rp ? +(rp.getAttribute('baseline') || 0) : 0;
            const k = tx.replace(/\s/g, '').length; chars += k; if (rp && (rp.getAttribute('b') === '1' || desc(rp, 'highlight')[0])) bold += k;
            t += base > 0 && tx.trim() ? supText(tx.trim()) : base < 0 && tx.trim() ? subText(tx.trim()) : tx; }
          else if (c.localName === 'br') t += '\n';
          else if (c.localName === 'm' || c.localName === 'oMath') t += desc(c, 't').map(e => e.textContent).join('');
        }
        const pPr = kids(p, 'pPr')[0], lvl = pPr ? +(pPr.getAttribute('lvl') || 0) : 0, an = desc(pPr, 'buAutoNum')[0];
        let prefix = '';
        if (an){ const ty = an.getAttribute('type') || 'arabicPeriod'; counters[lvl] = (counters[lvl] || +(an.getAttribute('startAt') || 1) - 1) + 1; Object.keys(counters).forEach(k => { if (+k > lvl) delete counters[k]; });
          const v = listNum(ty, counters[lvl]); prefix = /ParenBoth/.test(ty) ? `(${v}) ` : /ParenR/.test(ty) ? `${v}) ` : `${v}. `; }
        return {text:prefix + t, emph:chars > 0 && bold >= chars * 0.9};
      }).filter(p => p.text.trim());
      return {phType, y, x:xx, paras};
    }).filter(s => s.paras.length);
    const title = shapes.filter(s => /title/i.test(s.phType)).map(s => s.paras.map(p => p.text).join(' ')).join(' ').trim();
    const body = shapes.filter(s => !/title|sldNum|dt|ftr/i.test(s.phType)).sort((a, b) => a.y - b.y || a.x - b.x);
    const lines = []; body.forEach(s => { s.paras.forEach(p => p.text.split('\n').forEach(t => lines.push({text:t, emph:p.emph}))); lines.push({text:''}); });
    const imgs = []; for (const b of desc(d, 'blip')){ const r = rels[attrNS(b, 'embed')]; if (r && !r.external){ const im = await zipImage(z, r.target); if (im) imgs.push(im); } }
    let notes = ''; const nr = Object.values(rels).find(r => /notesSlide/.test(r.type));
    if (nr){ const nx = await z.text(nr.target); if (nx){ const nd = xmlDoc(nx); notes = desc(nd, 'sp').filter(sp => { const ph = desc(sp, 'ph')[0]; return !ph || /body/.test(ph.getAttribute('type') || 'body'); }).map(sp => desc(sp, 'p').map(p => desc(p, 't').map(t => t.textContent).join('')).join('\n')).join('\n').trim(); } }
    slides.push({n:si + 1, title, lines, imgs, notes});
  }
  return {kind:'slides', slides};
}

/* --- PDF (text only), loads Mozilla's pdf.js the first time --- */
let pdfjsP = null;
async function readPdf(buf){
  if (!pdfjsP) pdfjsP = import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs'; return m; });
  let lib; try { lib = await pdfjsP; } catch { pdfjsP = null; throw new Error('Could not load the PDF reader. In the Claude preview this is blocked; open EZA Physics from its web address, or copy the text out of the PDF and paste it.'); }
  const pdf = await lib.getDocument({data:new Uint8Array(buf)}).promise; const lines = [];
  for (let i = 1; i <= pdf.numPages; i++){
    const tc = await (await pdf.getPage(i)).getTextContent(); const rows = [];
    tc.items.forEach(it => { if (!it.str) return; const y = it.transform[5], x = it.transform[4]; let r = rows.find(r => Math.abs(r.y - y) < 3); if (!r){ r = {y, parts:[]}; rows.push(r); } r.parts.push({x, s:it.str}); });
    rows.sort((a, b) => b.y - a.y); let lastY = null;
    rows.forEach(r => { if (lastY != null && lastY - r.y > 22) lines.push({text:''}); lastY = r.y; lines.push({text:r.parts.sort((a, b) => a.x - b.x).map(p => p.s).join(' ').replace(/\s+/g, ' ')}); });
    lines.push({text:''});
  }
  return {kind:'doc', lines};
}

/* --- pasted HTML (copying from Google Docs keeps list numbers only in the HTML) --- */
function htmlToLines(html){
  const d = new DOMParser().parseFromString(html, 'text/html'); const lines = []; let cur = '';
  const flush = () => { if (cur.trim() || (lines.length && lines[lines.length - 1].text.trim())) lines.push({text:cur}); cur = ''; };
  const styleType = el => { const s = (el.getAttribute('style') || '') + ' ' + (el.getAttribute('type') || ''); return /lower-alpha|lower-latin|\ba\b/.test(s) ? 'lowerLetter' : /upper-alpha|upper-latin|\bA\b/.test(s) ? 'upperLetter' : /lower-roman|\bi\b/.test(s) ? 'lowerRoman' : 'decimal'; };
  const walk = (el, depth) => { for (const c of el.childNodes){
    if (c.nodeType === 3){ cur += c.textContent.replace(/\s+/g, ' '); continue; }
    if (c.nodeType !== 1) continue; const tag = c.tagName;
    if (/^(SCRIPT|STYLE|META|TITLE)$/.test(tag)) continue;
    if (tag === 'BR'){ flush(); continue; }
    if (tag === 'SUP'){ cur += supText(c.textContent.trim()); continue; }
    if (tag === 'SUB'){ cur += subText(c.textContent.trim()); continue; }
    if (tag === 'OL' || tag === 'UL'){ if (cur.trim()) flush(); let n = +(c.getAttribute('start') || 1) - 1;
      for (const li of c.children){ if (li.tagName !== 'LI'){ if (cur.trim()) flush(); walk({childNodes:[li]}, depth); continue; } n++; const ft = styleType(li.getAttribute('style') ? li : c);
        cur += tag === 'OL' ? listNum(ft, n) + '. ' : '• '; walk(li, depth + 1); flush(); }
      continue; }
    const blockish = /^(P|DIV|H\d|TR|LI|TABLE|SECTION|BLOCKQUOTE|PRE)$/.test(tag);
    const onlyPrefix = () => /^\s*(?:[0-9A-Za-z]{1,5}[.)]|•)\s*$/.test(cur);
    if (blockish && cur.trim() && !onlyPrefix()) flush();
    walk(c, depth); if (tag === 'TD' || tag === 'TH') cur += ' ';
    if (blockish && !onlyPrefix()) flush();
  } };
  walk(d.body, 0); if (cur.trim()) flush();
  return {kind:'doc', lines:lines.map(l => ({text:l.text.replace(/ /g, ' ').trim()}))};
}
const textToLines = t => ({kind:'doc', lines:String(t).replace(/\r/g, '').split('\n').map(text => ({text}))});

async function readAnyFile(file){
  const name = file.name || 'file', ext = (name.split('.').pop() || '').toLowerCase();
  const buf = await file.arrayBuffer();
  if (ext === 'docx' || file.type === IMP_MIME.docx) return readDocx(buf);
  if (ext === 'pptx' || file.type === IMP_MIME.pptx) return readPptx(buf);
  if (ext === 'pdf' || file.type === 'application/pdf') return readPdf(buf);
  if (ext === 'doc' || ext === 'ppt') throw new Error(`${name} is an old Office format. Open it and save as .${ext}x first.`);
  const txt = new TextDecoder().decode(buf);
  if (ext === 'html' || ext === 'htm') return htmlToLines(txt);
  return textToLines(txt);
}

/* --- finding the questions --- */
const RX_Q0 = /^\s*(?:(?:question|problem|prob\.?|q|#|no\.?)\s*(\d{1,3})\s*[.):\-–]?|(\d{1,3})\s*[.)])(?:\s+|$)(.*)$/i;
const qMatch = t => { const m = String(t).match(RX_Q0); return m ? {n:+(m[1] || m[2]), text:m[3] || ''} : null; };
const RX_OPT = /^\s*(?:\(([A-Ha-h])\)|([A-Ha-h])[.)])\s+(.+)$/;
const RX_ANS = /^\s*(?:correct\s+answer|answer\s*key|answers?|ans\.?|key|solution)\s*[:=\-–]\s*(.+)$/i;
const RX_PART_WORD = /^(find|calculate|determine|what|how|why|explain|compute|show|draw|sketch|describe|identify|which|label|predict|compare|use|solve|estimate|list|state|if|when|where|is|does|are|can)\b/i;
const RX_UNIT = /(-?\d+(?:[.,]\d+)?(?:\s*[×x*]\s*10\^?[-−]?\d+)?)\s*(m\/s²|m\/s\^2|m\/s2|m\/s|km\/h|mph|km|cm|mm|kg|g|N·m|N|J|kJ|W|kW|V|A|Ω|ohms?|Hz|Pa|kPa|°C|K|s|min|h|m|C|T|eV|L|mL)\b/;
const RX_ASK = /^(find|calculate|determine|explain|compute|solve|estimate|predict|compare|describe|sketch|draw|show that|why|how|what|which|who|when)\b/i;
function isTitleLine(t){ return /^(name|date|period|class|block|score|teacher)\b.*[:_]/i.test(t) || /^_{4,}$/.test(t); }

function segment(src, opts = {}){
  // Returns raw items: {lines:[…], imgs:[…], slide, title, notes}
  const items = [];
  if (src.kind === 'slides'){
    src.slides.forEach(sl => {
      const ls = sl.lines; const qIdx = ls.map((l, i) => qMatch(l.text) ? i : -1).filter(i => i >= 0);
      const hasMulti = qIdx.length >= 2 || (qIdx.length === 1 && qIdx[0] > 0 && ls.slice(0, qIdx[0]).some(l => l.text.trim().length > 30));
      if (hasMulti) splitNumbered(ls).forEach(it => items.push(Object.assign(it, {slide:sl.n, imgs:it.imgs.length ? it.imgs : sl.imgs.slice(0, 1), notes:sl.notes})));
      else items.push({lines:ls, imgs:sl.imgs, slide:sl.n, title:sl.title, notes:sl.notes});
    });
    return items;
  }
  const ls = src.lines;
  if (ls.some(l => qMatch(l.text))) return splitNumbered(ls, true);
  // No numbers: one item per paragraph group
  let cur = null; ls.forEach(l => { if (!l.text.trim()){ cur = null; return; } if (!cur){ cur = {lines:[], imgs:[]}; items.push(cur); } cur.lines.push(l); if (l.imgs) cur.imgs.push(...l.imgs); });
  return items;
}
function splitNumbered(ls, allowAnswerSection){
  const items = []; let cur = null, depthNum = null, answers = null;
  ls.forEach(l => {
    const t = l.text.trim();
    if (/^(answer key|answers|key)\s*:?$/i.test(t) && allowAnswerSection){ answers = {}; cur = null; return; }
    if (answers){ const m = t.match(/^(\d{1,3})\s*[.):\-]\s*(.+)$/); if (m) answers[m[1]] = m[2]; else { const all = [...t.matchAll(/(\d{1,3})\s*[.):\-]\s*([A-Ha-h]|[^\s,;]+(?:\s+[^\s\d,;][^\s,;]*)?)/g)]; all.forEach(x => { answers[x[1]] = x[2]; }); } return; }
    const m = qMatch(t);
    // A numbered line counts as a new question only if its number continues the sequence (so "2. 5 kg" inside a problem doesn't split it)
    if (m && (depthNum == null || m.n === depthNum + 1 || m.n === 1 || !cur)){
      depthNum = m.n; cur = {num:depthNum, numbered:true, lines:[{text:m.text, emph:l.emph}], imgs:[]}; items.push(cur);
      if (l.imgs) cur.imgs.push(...l.imgs); return;
    }
    if (!cur) return;
    cur.lines.push(l); if (l.imgs) cur.imgs.push(...l.imgs);
  });
  if (answers) items.forEach(it => { if (answers[it.num] != null && !it.lines.some(l => RX_ANS.test(l.text))) it.lines.push({text:'Answer: ' + answers[it.num]}); });
  return items.map(it => Object.assign({imgs:[]}, it));
}

function buildQuestion(raw, opts){
  let lines = [];
  raw.lines.forEach(l => { const t = l.text.replace(/ /g, ' ').trimEnd(); if (isTitleLine(t.trim())) return;
    // "A. 2 N   B. 4 N   C. 6 N" on one line, or choices right after the question text
    const st = t.search(/(?:^|\s)\(?[Aa][.)]\s+\S/);
    if (st >= 0 && !RX_ANS.test(t) && /\s\(?[Bb][.)]\s+\S/.test(t.slice(st))){ const head = t.slice(0, st).trim(); if (head) lines.push(Object.assign({}, l, {text:head}));
      t.slice(st).trim().split(/\s+(?=\(?[B-Hb-h][.)]\s)/).forEach(x => lines.push({text:x})); return; }
    lines.push(Object.assign({}, l, {text:t})); });
  let answer = '', explain = [];
  const notes = String(raw.notes || '');
  const nm = notes.match(/(?:correct\s+answer|answers?|ans\.?|key|solution)\s*[:=\-–]\s*([^\n]+)/i); if (nm) answer = nm[1].trim();
  const stem = [], opt = [], parts = [];
  let inAns = false;
  lines.forEach(l => {
    const t = l.text.trim(); if (!t){ if (stem.length && !opt.length && !parts.length) stem.push(''); return; }
    const am = t.match(RX_ANS); if (am){ answer = am[1].trim(); inAns = true; return; }
    if (inAns){ explain.push(t); return; }
    const om = t.match(RX_OPT); if (om){ opt.push({letter:(om[1] || om[2]), text:om[3].trim(), emph:!!l.emph, lower:/[a-h]/.test(om[1] || om[2])}); return; }
    if (/^•\s*/.test(t) && opt.length) { opt.push({letter:'', text:t.replace(/^•\s*/, ''), emph:!!l.emph}); return; }
    if (opt.length){ opt[opt.length - 1].text += ' ' + t; return; }
    stem.push(t.replace(/^•\s*/, ''));
  });
  // Lower-case lettered items that read like sub-questions are parts, not choices
  let isParts = false;
  if (opt.length && opt.every(o => o.lower)){
    const q = opt.filter(o => /\?\s*$/.test(o.text) || RX_PART_WORD.test(o.text)).length;
    if (q >= Math.ceil(opt.length / 2) || opt.some(o => o.text.length > 90)) isParts = true;
  }
  if (isParts){ parts.push(...opt.map(o => ({label:o.letter.toLowerCase(), prompt:o.text}))); opt.length = 0; }
  let stemText = stem.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const title0 = raw.title && raw.title.length < 80 && raw.title !== stemText ? raw.title.replace(/^(slide|question|problem)\s*\d*[:.\-–]?\s*/i, '').trim() : '';
  if (!stemText && title0){ stemText = title0; }
  const autoTitle = s => { const w = s.replace(/\[\[[^\]]*\]\]|_{3,}/g, '…').replace(/\{[^}]+\}/g, '').replace(/[_]{2,}/g, '').replace(/\s+/g, ' ').trim().split(' ').slice(0, 7).join(' '); return w.length > 50 ? w.slice(0, 48) + '…' : w + (s.split(' ').length > 7 ? '…' : ''); };
  const q = {title:title0 || autoTitle(stemText) || 'Imported question', topic:opts.topic || 'Imported', stem:stemText, points:1, source:opts.source || ''};
  const flags = [];
  const optsLow = opt.map(o => o.text.replace(/[.\s]+$/, '').toLowerCase());
  const tf = /^\s*(true\s*(or|\/)\s*false|t\s*\/\s*f)\b[:.\s]*/i;
  if ((opt.length === 2 && optsLow.includes('true') && optsLow.includes('false')) || (!opt.length && tf.test(stemText))){
    q.type = 'true-false'; q.stem = stemText.replace(tf, '').trim();
    const a = answer.toLowerCase(); q.answer = /^f/.test(a) ? false : true;
    if (!answer){ const e = opt.find(o => o.emph); if (e) q.answer = /true/i.test(e.text); else flags.push('Pick true or false'); }
    if (opt.length === 2 && !answer){ const e = opt.find(o => o.emph); if (e) q.answer = /^true/i.test(e.text); }
  } else if (opt.length >= 2){
    const letters = (answer.match(/\b[A-Ha-h]\b/g) || []).map(s => s.toUpperCase());
    const answerText = answer.replace(/^\(?[A-Ha-h][.)]\s*/, '').trim().toLowerCase();
    let correct = opt.map((o, i) => letters.includes((o.letter || String.fromCharCode(65 + i)).toUpperCase()));
    if (!correct.some(Boolean) && answerText) correct = opt.map(o => o.text.toLowerCase() === answerText);
    if (!correct.some(Boolean)){ const e = opt.map(o => o.emph); if (e.filter(Boolean).length && e.filter(Boolean).length < opt.length) correct = e; }
    q.type = correct.filter(Boolean).length > 1 ? 'multi-select' : 'multiple-choice';
    q.options = opt.map((o, i) => ({text:o.text, correct:!!correct[i], why:''}));
    if (!correct.some(Boolean)){ q.options[0].correct = true; flags.push('Mark the correct choice'); }
    q.shuffle = !opt.some(o => /\b(all|none|both)\s+of\s+(the\s+)?(above|these)\b|^[A-H]\s+and\s+[A-H]$/i.test(o.text));
  } else if (/_{3,}|\[\[/.test(stemText)){
    q.type = 'fill-blank';
    const ans = answer ? answer.split(/\s*[,;]\s*/) : [];
    let k = 0; q.stem = stemText.replace(/_{3,}/g, () => `[[${ans[k++] || '?'}]]`);
    if (!answer) flags.push('Fill in the blank answers');
  } else {
    const hasNums = RX_UNIT.test(stemText) || parts.some(p => RX_UNIT.test(p.prompt));
    const ansNum = answer.match(/^\s*(-?\d+(?:\.\d+)?(?:\s*[×x*]\s*10\^?[-−]?\d+)?)\s*(.*)$/);
    if (hasNums || parts.length){
      q.type = 'numerical'; q.vars = [];
      const ansParts = answer ? answer.split(/\s*[;]\s*|\s+(?=\(?[a-h][.)]\s)/i).map(s => s.replace(/^\(?[a-h][.)]\s*/i, '').trim()) : [];
      const mkPart = (label, prompt, ans) => { const am = String(ans || '').match(/^\s*(-?\d+(?:\.\d+)?)(?:\s*[×x*]\s*10\^?([-−]?\d+))?\s*(.*)$/);
        const expr = am ? (am[2] ? `${am[1]}*10^(${am[2].replace('−', '-')})` : am[1]) : ''; const dec = am && am[1].includes('.') ? am[1].split('.')[1].length : 0;
        return {label, prompt, expr, tol:2, tolType:'%', units:am ? am[3].replace(/^[\s.]+|[\s.]+$/g, '') : '', decimals:dec, roundMode:'dec', points:''}; };
      q.parts = parts.length ? parts.map((p, i) => mkPart(p.label, p.prompt, ansParts[i])) : [mkPart('a', '', ansNum ? answer : '')];
      if (!parts.length && !ansNum && answer) q.explanation = 'Answer: ' + answer;
      if (q.parts.some(p => !p.expr)) flags.push('Add the answer' + (q.parts.length > 1 ? 's' : ''));
      q.points = Math.max(1, q.parts.length * 2);
      if (opts.vars) makeVars(q);
    } else {
      q.type = 'short-answer'; q.modelAnswer = [answer, ...explain].filter(Boolean).join(' '); q.lines = stemText.length > 160 ? 6 : 4; q.points = 2;
      explain = [];
    }
  }
  if (!title0 && q.stem !== stemText) q.title = autoTitle(q.stem) || q.title;
  if (explain.length && !q.explanation) q.explanation = explain.join(' ');
  if (raw.imgs && raw.imgs.length && opts.images !== false){ q.image = {mode:'upload', src:raw.imgs[0], caption:'', size:'medium'}; if (raw.imgs.length > 1) flags.push(`${raw.imgs.length} pictures found, kept the first`); }
  if (!q.stem.trim()) flags.push('No question text');
  const looks = !!(q.options || q.type === 'fill-blank' || q.type === 'true-false' || q.type === 'numerical' || /\?/.test(stemText) || stemText.split('\n').some(x => RX_ASK.test(x.trim())));
  return {q:normalizeQuestion(q), flags, slide:raw.slide, numbered:!!raw.numbered, looks};
}
// Turn numbers with units in the stem into random variables (the teacher writes the answer formula)
function makeVars(q){
  const used = new Set(); let n = 0; const re = new RegExp(RX_UNIT.source, 'g');
  const letterFor = u => ({'m/s':'v','m/s²':'a','m/s^2':'a','m/s2':'a','kg':'m','g':'m','N':'F','J':'E','kJ':'E','W':'P','kW':'P','s':'t','min':'t','h':'t','m':'d','km':'d','cm':'d','mm':'d','V':'V','A':'I','Ω':'R','ohm':'R','ohms':'R','Hz':'f','Pa':'p','kPa':'p','°C':'T','K':'T','C':'q'}[u] || 'x');
  q.stem = q.stem.replace(re, (all, num, unit) => {
    if (/[×x*]/.test(num)) return all;
    const v = parseFloat(num.replace(',', '.')); if (!isFinite(v) || v === 0) return all;
    let base = letterFor(unit), name = base, k = 1; while (used.has(name)) name = base + (++k); used.add(name); n++;
    const dec = num.includes('.') ? num.split('.')[1].length : 0, step = dec ? +(10 ** -dec).toFixed(dec) : (Math.abs(v) >= 100 ? 10 : 1);
    const lo = +(v * 0.5).toFixed(dec), hi = +(v * 1.5).toFixed(dec);
    q.vars.push({name, min:Math.min(lo, hi), max:Math.max(lo, hi), step, decimals:dec, unit});
    return `{${name}} ${unit}`;
  });
  if (n){ q.parts.forEach(p => { p.expr = ''; }); }
  return n;
}

/* --- Google Drive --- */
const GDRIVE_DEFAULT = {clientId:'', apiKey:'', appId:''};
const gcfg = () => { const c = Object.assign({}, GDRIVE_DEFAULT, S.meta.gdrive || {}); return c.clientId && c.apiKey ? c : null; };
const loadScript = src => new Promise((res, rej) => { if ($(`script[src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.async = true; s.onload = res; s.onerror = () => rej(new Error('Could not reach Google. Check your connection; Google sign-in does not work inside the Claude preview.')); document.head.appendChild(s); });
let gToken = null;
async function drivePick(){
  const c = gcfg(); if (!c){ await driveSetupDialog(); return null; }
  await Promise.all([loadScript('https://accounts.google.com/gsi/client'), loadScript('https://apis.google.com/js/api.js')]);
  await new Promise(r => gapi.load('picker', r));
  if (!gToken || gToken.exp < Date.now()) gToken = await new Promise((res, rej) => {
    const tc = google.accounts.oauth2.initTokenClient({client_id:c.clientId, scope:'https://www.googleapis.com/auth/drive.file',
      callback:r => r.error ? rej(new Error(r.error_description || r.error)) : res({tok:r.access_token, exp:Date.now() + (r.expires_in - 60) * 1000}),
      error_callback:e => rej(new Error(e.type === 'popup_closed' ? 'Google sign-in was closed' : (e.message || 'Google sign-in failed')))});
    tc.requestAccessToken({prompt:''});
  });
  const picked = await new Promise(res => {
    const P = google.picker;
    const view = new P.DocsView(P.ViewId.DOCS).setIncludeFolders(true).setSelectFolderEnabled(false).setMode(P.DocsViewMode.LIST)
      .setMimeTypes([IMP_MIME.gdoc, IMP_MIME.gslides, IMP_MIME.docx, IMP_MIME.pptx, 'application/pdf', 'text/plain'].join(','));
    let b = new P.PickerBuilder().addView(view).enableFeature(P.Feature.MULTISELECT_ENABLED).setOAuthToken(gToken.tok).setDeveloperKey(c.apiKey).setTitle('Choose slides, problem sets or tests')
      .setCallback(d => { if (d.action === P.Action.PICKED) res(d.docs); else if (d.action === P.Action.CANCEL) res([]); });
    if (c.appId) b = b.setAppId(c.appId);
    b.build().setVisible(true);
  });
  const out = [];
  for (const d of picked){
    const id = d.id, mt = d.mimeType, H = {Authorization:'Bearer ' + gToken.tok};
    let url = `https://www.googleapis.com/drive/v3/files/${id}?alt=media`, name = d.name, type = mt;
    if (mt === IMP_MIME.gdoc){ url = `https://www.googleapis.com/drive/v3/files/${id}/export?mimeType=${encodeURIComponent(IMP_MIME.docx)}`; name += '.docx'; type = IMP_MIME.docx; }
    if (mt === IMP_MIME.gslides){ url = `https://www.googleapis.com/drive/v3/files/${id}/export?mimeType=${encodeURIComponent(IMP_MIME.pptx)}`; name += '.pptx'; type = IMP_MIME.pptx; }
    const r = await fetch(url, {headers:H});
    if (!r.ok){ const msg = r.status === 403 ? 'Google said no (it may be too large to export, or your school blocks this app)' : 'Google Drive error ' + r.status; toast(`${d.name}: ${msg}`, 'error'); continue; }
    out.push(new File([await r.blob()], name, {type}));
  }
  return out;
}
function driveSetupDialog(){
  const c = Object.assign({}, GDRIVE_DEFAULT, S.meta.gdrive || {});
  const origin = /^https?:/.test(location.origin) ? location.origin : 'https://nick4marino-pixel.github.io';
  return modal({title:'Connect Google Drive', wide:true, body:`<p class="help" style="font-size:14px;margin-top:0">This is a one-time setup, about 10 minutes. Google needs to know EZA Physics is allowed to open the files you pick. EZA Physics can only see files you choose in Google’s picker.</p>
    <ol class="help" style="font-size:13.5px;line-height:1.55;padding-left:22px;list-style:decimal">
      <li>Go to <b>console.cloud.google.com</b> and create a project (any name, like “EZA Physics”).</li>
      <li>In <b>APIs &amp; Services → Library</b>, turn on <b>Google Drive API</b> and <b>Google Picker API</b>.</li>
      <li>In <b>OAuth consent screen</b> (or “Google Auth Platform”), choose <b>External</b> (or Internal if offered), fill in the app name and your email, and add yourself as a test user.</li>
      <li>In <b>Credentials → Create credentials → OAuth client ID</b>, pick <b>Web application</b>, and add <span class="mono">${esc(origin)}</span> under Authorized JavaScript origins. Copy the <b>Client ID</b>.</li>
      <li>In <b>Credentials → Create credentials → API key</b>. Copy the key.</li>
      <li>The <b>project number</b> is on the project’s Dashboard (Cloud overview).</li></ol>
    <div class="grid gap-2"><label class="fld"><span class="fld-l">Client ID</span><input class="inp mono" id="gd-cid" value="${esc(c.clientId)}" placeholder="1234…apps.googleusercontent.com"></label>
    <label class="fld"><span class="fld-l">API key</span><input class="inp mono" id="gd-key" value="${esc(c.apiKey)}" placeholder="AIza…"></label>
    <label class="fld"><span class="fld-l">Project number</span><input class="inp mono" id="gd-app" value="${esc(c.appId)}" placeholder="123456789012"></label></div>
    <p class="help">Saved in this browser with your other EZA Physics data. On a school Google account, your IT admin may need to allow the app.</p>`,
    actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => { const g = {clientId:$('#gd-cid', root).value.trim(), apiKey:$('#gd-key', root).value.trim(), appId:$('#gd-app', root).value.trim()}; if (g.clientId && !/\.apps\.googleusercontent\.com$/.test(g.clientId)){ toast('The client ID should end in .apps.googleusercontent.com', 'error'); return false; } return g; }}]})
    .then(g => { if (!g) return null; S.meta.gdrive = g; gToken = null; saveSoon(); toast(g.clientId ? 'Google Drive is set up' : 'Google Drive turned off', 'success'); return g; });
}

/* --- the dialogs --- */
async function docImportDialog(){
  const hasDrive = !!gcfg();
  let files = [], pasted = null;
  const r = await modal({title:'Import from slides, problem sets or tests', wide:true,
    body:`<p class="help" style="font-size:14px;margin-top:0">EZA Physics finds the numbered problems, answer choices and answers, then shows you everything to check before it’s added. Works best when problems are numbered (1. 2. 3.) and choices are lettered (A. B. C.).</p>
      <div class="grid gap-3">
        <div class="boxrow"><b>Google Drive</b><span class="help">Google Docs, Slides, and Word, PowerPoint or PDF files in your Drive.</span>
          <div class="flex gap-2 flex-wrap"><button class="btn primary" data-mi-v="drive">${hasDrive ? 'Choose from Google Drive…' : 'Set up Google Drive…'}</button>${hasDrive ? '<button class="btn sm" data-mi-v="drive-setup" style="align-self:center">Drive settings</button>' : ''}</div></div>
        <div class="boxrow"><b>Files on this computer</b><span class="help">.docx, .pptx, .pdf or .txt. Choose several at once, or drop them here. In Google, use File → Download → Microsoft Word or PowerPoint.</span>
          <div><input type="file" id="di-file" aria-label="Choose files to import" multiple accept=".docx,.pptx,.pdf,.txt,.md,.html,${IMP_MIME.docx},${IMP_MIME.pptx},application/pdf,text/plain"></div><div id="di-flist" class="help"></div></div>
        <div class="boxrow"><b>Paste</b><span class="help">Copy problems from a Google Doc, slide, website or email and paste them here.</span>
          <textarea class="inp" id="di-paste" rows="6" placeholder="1. A 2 kg cart accelerates at 3 m/s². What net force acts on it?&#10;A. 1.5 N&#10;B. 5 N&#10;C. 6 N&#10;D. 9 N&#10;Answer: C"></textarea></div>
      </div>
      <div class="grid grid-cols-2 gap-2 mt-3"><label class="fld"><span class="fld-l">Topic for these questions</span><input class="inp" id="di-topic" list="di-topics" placeholder="Name of the file"><datalist id="di-topics">${[...new Set(S.bank.map(q => q.topic))].map(t => `<option value="${esc(t)}">`).join('')}</datalist></label>
        <label class="tog" style="align-self:end;padding-bottom:8px"><input type="checkbox" id="di-vars"${S.ui.impVars ? ' checked' : ''}><span>Turn numbers into random variables <span class="help">(you then write each answer formula)</span></span></label></div>`,
    onOpen:root => {
      $$('[data-mi-v]', root).forEach(b => b.onclick = () => { root.dataset.pick = b.dataset.miV; $('.mbox [data-mi="1"]', root).click(); });
      const show = () => { $('#di-flist', root).textContent = files.length ? files.map(f => f.name).join(', ') : ''; };
      $('#di-file', root).addEventListener('change', e => { files = [...e.target.files]; show(); });
      const box = $('.mbox', root);
      box.addEventListener('dragover', e => { e.preventDefault(); box.style.outline = '3px dashed var(--brand)'; });
      box.addEventListener('dragleave', e => { if (!box.contains(e.relatedTarget)) box.style.outline = ''; });
      box.addEventListener('drop', e => { e.preventDefault(); box.style.outline = ''; files = files.concat([...e.dataTransfer.files]); show(); });
      $('#di-paste', root).addEventListener('paste', e => { const h = e.clipboardData && e.clipboardData.getData('text/html'); if (h && /<(ol|li)\b/i.test(h)){ e.preventDefault(); const lines = htmlToLines(h).lines.map(l => l.text); const ta = e.target; ta.value = (ta.value ? ta.value + '\n' : '') + lines.join('\n'); } });
    },
    actions:[{label:'Cancel', value:null},
      {label:'Find questions', kind:'primary', run:root => {
        const pick = root.dataset.pick || ''; delete root.dataset.pick;
        const topic = $('#di-topic', root).value.trim(), vars = $('#di-vars', root).checked; S.ui.impVars = vars;
        const paste = $('#di-paste', root).value;
        if (!pick && !files.length && !paste.trim()){ toast('Choose a file, use Google Drive, or paste some problems', 'error'); return false; }
        return {pick, topic, vars, files, paste};
      }}]});
  if (!r) return;
  if (r.pick === 'drive-setup'){ await driveSetupDialog(); return docImportDialog(); }
  let list = r.files.slice();
  if (r.pick === 'drive'){
    if (!gcfg()){ const g = await driveSetupDialog(); if (g && g.clientId) return docImportDialog(); return; }
    try { const got = await drivePick(); if (!got || !got.length) return; list = got; } catch (e){ toast(e.message, 'error'); return; }
  }
  const out = [];
  for (const f of list){
    try { toast(`Reading ${f.name}…`); const src = await readAnyFile(f); const base = f.name.replace(/\.[^.]+$/, '');
      segment(src).forEach(raw => out.push(Object.assign(buildQuestion(raw, {topic:r.topic || base, vars:r.vars, source:f.name}), {file:f.name})));
    } catch (e){ toast(`${f.name}: ${e.message}`, 'error'); }
  }
  if (r.paste.trim() && r.pick !== 'drive') segment(textToLines(r.paste)).forEach(raw => out.push(Object.assign(buildQuestion(raw, {topic:r.topic || 'Imported', vars:r.vars, source:'Pasted text'}), {file:'Pasted text'})));
  if (!out.length){ toast('No problems found. Try numbering them 1. 2. 3., or paste them in.', 'error'); return; }
  return docImportReview(out);
}
async function docImportReview(items){
  items.forEach(it => { it.keep = it.q.stem.trim().length >= 12 && (it.numbered || it.looks); });
  const types = TYPES.filter(t => t !== 'label-diagram' && t !== 'ranking' && t !== 'matching');
  const card = (it, i) => {
    const q = it.q, extra = [];
    if (q.options) extra.push(`${q.options.length} choices, answer ${q.options.map((o, j) => o.correct ? String.fromCharCode(65 + j) : '').filter(Boolean).join(', ') || '?'}`);
    if (q.type === 'true-false') extra.push('Answer: ' + (q.answer ? 'True' : 'False'));
    if (q.parts && q.type === 'numerical') extra.push(q.parts.map(p => `(${p.label}) ${p.expr ? p.expr + (p.units ? ' ' + p.units : '') : '?'}`).join('  '));
    if (q.vars && q.vars.length) extra.push(`variables: ${q.vars.map(v => v.name).join(', ')}`);
    if (q.modelAnswer) extra.push('Answer: ' + q.modelAnswer.slice(0, 80));
    const where = it.slide ? `Slide ${it.slide}` : '';
    return `<div class="imp-card${it.keep ? '' : ' off'}" data-i="${i}">
      <label class="imp-chk"><input type="checkbox" data-k="keep"${it.keep ? ' checked' : ''} aria-label="Import question ${i + 1}"></label>
      <div class="imp-main">
        <div class="flex gap-2 items-center flex-wrap"><input class="inp" data-k="title" value="${esc(q.title)}" aria-label="Title" style="flex:1;min-width:180px;font-weight:600">
          <select class="inp" data-k="type" aria-label="Type" style="width:auto">${types.map(t => `<option value="${t}"${q.type === t ? ' selected' : ''}>${TYPE_LABEL[t]}</option>`).join('')}</select></div>
        <textarea class="inp" data-k="stem" rows="${Math.min(6, Math.max(2, Math.ceil(q.stem.length / 90)))}" aria-label="Question text">${esc(q.stem)}</textarea>
        ${q.options ? `<ol class="imp-opts">${q.options.map(o => `<li${o.correct ? ' class="ok"' : ''}>${esc(o.text)}</li>`).join('')}</ol>` : ''}
        ${q.parts && q.type === 'numerical' && q.parts.some(p => p.prompt) ? `<ol class="imp-opts" style="list-style:lower-alpha">${q.parts.map(p => `<li>${esc(p.prompt)}</li>`).join('')}</ol>` : ''}
        <div class="help flex gap-3 flex-wrap items-center">${q.image.mode === 'upload' && q.image.src ? `<img src="${esc(q.image.src)}" alt="" class="imp-thumb">` : ''}<span>${esc([where, ...extra].filter(Boolean).join(' · '))}</span>${it.flags.map(f => `<span class="imp-flag">${esc(f)}</span>`).join('')}</div>
      </div></div>`;
  };
  const files = [...new Set(items.map(i => i.file))];
  const r = await modal({title:`Check ${items.length} question${items.length === 1 ? '' : 's'}`, wide:true,
    body:`<p class="help" style="font-size:14px;margin-top:0">Uncheck anything that isn’t a question. You can fix wording and types here, and everything else in the editor afterward. Questions with a yellow note need something filled in. ${files.length > 1 ? `From ${files.length} files.` : `From ${esc(files[0])}.`}</p>
      <div class="flex gap-2 mb-2"><button class="btn sm" data-imp="all">Select all</button><button class="btn sm" data-imp="none">Select none</button><span class="help" id="imp-count" style="align-self:center"></span></div>
      <div class="imp-list">${items.map(card).join('')}</div>`,
    onOpen:root => {
      const count = () => { const n = items.filter(i => i.keep).length; $('#imp-count', root).textContent = `${n} selected`; $('.mbox [data-mi="1"]', root).textContent = `Add ${n} to the bank`; };
      root.addEventListener('input', e => { const c = e.target.closest('.imp-card'); if (!c) return; const it = items[+c.dataset.i], k = e.target.dataset.k;
        if (k === 'keep'){ it.keep = e.target.checked; c.classList.toggle('off', !it.keep); count(); }
        else if (k === 'title') it.q.title = e.target.value; else if (k === 'stem') it.q.stem = e.target.value; });
      root.addEventListener('change', e => { if (e.target.dataset.k !== 'type') return; const c = e.target.closest('.imp-card'), it = items[+c.dataset.i];
        const from = it.q.type, to = e.target.value; it.q.type = to;
        if ((to === 'multiple-choice' || to === 'multi-select') && !(it.q.options || []).length) it.q.options = null;
        if (to === 'short-answer' && from === 'numerical' && it.q.parts){ it.q.modelAnswer = it.q.parts.map(p => p.expr ? `${p.expr} ${p.units}`.trim() : '').filter(Boolean).join('; '); }
        if (to === 'fill-blank' && !/\[\[/.test(it.q.stem)) it.flags.push('Wrap each answer in [[double brackets]]');
        ensureTypeFields(it.q); });
      $$('[data-imp]', root).forEach(b => b.onclick = () => { const v = b.dataset.imp === 'all'; items.forEach(i => { i.keep = v; }); $$('.imp-card', root).forEach(c => { c.classList.toggle('off', !v); $('[data-k=keep]', c).checked = v; }); count(); });
      count();
    },
    actions:[{label:'Cancel', value:null}, {label:'Add to the bank', kind:'primary', run:() => { const k = items.filter(i => i.keep); if (!k.length){ toast('Select at least one question', 'error'); return false; } return k; }}]});
  if (!r) return;
  r.forEach(it => { it.q.importedFrom = it.file; S.bank.push(it.q); });
  S.ui.selId = r[0].q.id; S.ui.search = ''; S.ui.ftype = ''; S.ui.ftopic = ''; S.ui.flevel = '';
  afterBankChange(true); if (S.ui.ws !== 'bank') setWs('bank');
  const need = r.filter(i => i.flags.length).length;
  toast(`Added ${r.length} question${r.length === 1 ? '' : 's'} under “${r[0].q.topic}”.${need ? ` ${need} need an answer or a quick fix.` : ''}`, 'success');
}
ACT['doc-import'] = () => docImportDialog();
ACT['drive-setup'] = () => driveSetupDialog();
