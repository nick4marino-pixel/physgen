/* ---------- Equations in lesson plans: type LaTeX, see it typeset ----------
   The formatting bar's π button opens a small equation editor: type LaTeX (or click a symbol), see the equation as it
   will look, then Insert. Click an equation in a box to change it. An equation is kept in the box's text as \( LaTeX \)
   and shown with the same typesetter as the reference sheets (texLatex in core.js), on screen and in print. Places that
   show plain text (the class timer, sub plans, a sheet) get a plain version such as v = (Δx)/(t) or x². */
const RT_EQ_RE = /\\\((.+?)\\\)/g;
function rtEqHTML(tex){ return `<span class="rt-eq" contenteditable="false" data-tex="${esc(tex)}">${texLatex(tex)}</span>`; }
const RT_SUPS = {'0':'⁰', '1':'¹', '2':'²', '3':'³', '4':'⁴', '5':'⁵', '6':'⁶', '7':'⁷', '8':'⁸', '9':'⁹', '-':'⁻', '−':'⁻', '+':'⁺', n:'ⁿ'};
const RT_SUBS = {'0':'₀', '1':'₁', '2':'₂', '3':'₃', '4':'₄', '5':'₅', '6':'₆', '7':'₇', '8':'₈', '9':'₉', '-':'₋', '+':'₊'};
// the equation as plain text, read off the typeset version
function rtEqPlain(tex){
  if (typeof document === 'undefined' || typeof texLatex !== 'function') return String(tex);
  const box = document.createElement('div'); box.innerHTML = texLatex(tex);
  const wrap = t => t.length > 1 ? `(${t})` : t;
  const walk = n => {
    if (n.nodeType === 3) return n.nodeValue.replace(/\u00a0/g, ' ');
    if (n.nodeType !== 1) return '';
    const c = n.className || '', inner = () => [...n.childNodes].map(walk).join('');
    if (/txl-ar/.test(c)) return '';
    if (/txl-quad|txl-med|tx-th/.test(c)) return ' ';
    if (/txl-fr/.test(c)){ const [a, b] = [...n.children].map(walk); return `${wrap((a || '').trim())}/${wrap((b || '').trim())}`; }
    if (/tx-sqrt/.test(c)) return `√${wrap(inner().trim())}`;
    if (/tx-r/.test(c)) return ` ${inner().trim()} `;
    if (/tx-b/.test(c)) return ` ${inner().trim()} `;
    if (n.tagName === 'SUP'){ const t = inner(); return [...t].every(x => RT_SUPS[x]) ? [...t].map(x => RT_SUPS[x]).join('') : `^${wrap(t)}`; }
    if (n.tagName === 'SUB'){ const t = inner(); return [...t].every(x => RT_SUBS[x]) ? [...t].map(x => RT_SUBS[x]).join('') : `_${wrap(t)}`; }
    return inner();
  };
  return walk(box).replace(/\s+/g, ' ').trim();
}
function rtEqToPlain(t){ return String(t || '').replace(/\\\((.+?)\\\)/g, (m, x) => rtEqPlain(x)); }
// the bar's button and its editor
const RT_EQ_SNIPS = [['\\frac{a}{b}', 'a/b', 'Fraction'], ['^{2}', 'x²', 'Exponent'], ['_{0}', 'x₀', 'Subscript'], ['\\sqrt{x}', '√x', 'Square root'], ['\\Delta ', 'Δ', 'Delta'], ['\\theta ', 'θ', 'theta'],
  ['\\mu ', 'μ', 'mu'], ['\\omega ', 'ω', 'omega'], ['\\lambda ', 'λ', 'lambda'], ['\\Sigma ', 'Σ', 'Sigma'], ['\\pi ', 'π', 'pi'], ['\\cdot ', '·', 'Times dot'], ['\\times ', '×', 'Times'],
  ['\\approx ', '≈', 'About equal'], ['\\vec{F}', 'F⃗', 'Vector'], ['\\sin\\theta ', 'sin θ', 'Sine'], ['\\cos\\theta ', 'cos θ', 'Cosine'], ['\\,\\mathrm{m/s^2}', 'm/s²', 'Units']];
function rtEqPanel(){
  return `<div class="rtb-eq" hidden role="dialog" aria-label="Equation">
    <div class="rtb-eq-top"><b>Equation</b><span class="help">Type LaTeX, for example <code>v = v_0 + at</code> or <code>KE = \\frac{1}{2}mv^2</code></span></div>
    <div class="rtb-eq-snips">${RT_EQ_SNIPS.map(([s, l, tip]) => `<button type="button" class="rtb-eq-s" data-ins="${esc(s)}" title="${esc(tip)}">${esc(l)}</button>`).join('')}</div>
    <textarea class="inp rtb-eq-in" rows="2" spellcheck="false" aria-label="Equation in LaTeX" placeholder="F_{net} = ma"></textarea>
    <div class="rtb-eq-pv" aria-live="polite"></div>
    <div class="rtb-eq-act"><button type="button" class="btn sm rtb-eq-x">Cancel</button><button type="button" class="btn sm primary rtb-eq-go">Insert</button></div></div>`;
}
let RT_EQ_EDIT = null;
function rtEqOpen(wrap, el){
  const p = $('.rtb-eq', wrap); if (!p) return;
  RT_EQ_EDIT = el || null;
  const i = $('.rtb-eq-in', p); i.value = el ? el.dataset.tex || '' : ''; $('.rtb-eq-go', p).textContent = el ? 'Update' : 'Insert';
  p.hidden = false; rtEqPreview(p); i.focus();
}
function rtEqPreview(p){ const v = $('.rtb-eq-in', p).value.trim(); $('.rtb-eq-pv', p).innerHTML = v ? texLatex(v) : '<span class="help">The equation shows here.</span>'; }
function rtEqInsert(p){
  const tex = $('.rtb-eq-in', p).value.replace(/\s*\n\s*/g, ' ').trim(); p.hidden = true;
  const el = RT_EQ_EDIT; RT_EQ_EDIT = null;
  if (el && el.isConnected){ const ed = el.closest('.rt-ed'); ed.focus(); const r = document.createRange(); r.selectNode(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    document.execCommand(tex ? 'insertHTML' : 'delete', false, tex ? rtEqHTML(tex).replace('<span class="rt-eq"', '<span class="rt-eq" data-rtnew="1"') : null); rtEqCaretAfter(ed); rtAfter(ed); return; }
  if (!tex) return;
  const ed = rtBack(); if (!ed){ toast('Click into a box first, then add the equation.', ''); return; }
  document.execCommand('insertHTML', false, rtEqHTML(tex).replace('<span class="rt-eq"', '<span class="rt-eq" data-rtnew="1"') + '&nbsp;');
  rtEqCaretAfter(ed); rtAfter(ed);
}
// the cursor goes just after the new equation (and its space), so typing carries on after it
function rtEqCaretAfter(ed){
  const el = $('.rt-eq[data-rtnew]', ed); if (!el) return; el.removeAttribute('data-rtnew');
  const n = el.nextSibling, r = document.createRange();
  if (n && n.nodeType === 3 && /^[\u00a0 ]/.test(n.nodeValue)) r.setStart(n, 1); else r.setStartAfter(el);
  r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
}
const rtEqWrap = el => { const scope = el.closest('#modal-root .modal, #modal-root') || document; return $('.rtb-wrap', scope) || $('.rtb-wrap'); };
document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('.rtb-eqb,.rtb-eq-s')) e.preventDefault(); });
document.addEventListener('click', e => {
  const t = e.target; if (!t.closest) return;
  if (t.closest('.rtb-eqb')){ const w = t.closest('.rtb-wrap'), p = $('.rtb-eq', w); if (p && !p.hidden){ p.hidden = true; return; } rtEqOpen(w); return; }
  const eq = t.closest('.rt-ed .rt-eq'); if (eq){ e.preventDefault(); rtEqOpen(rtEqWrap(eq), eq); return; }
  const p = t.closest('.rtb-eq'); if (!p) return;
  const sn = t.closest('.rtb-eq-s'); if (sn){ const i = $('.rtb-eq-in', p), a = i.selectionStart, z = i.selectionEnd, s = sn.dataset.ins; i.value = i.value.slice(0, a) + s + i.value.slice(z); i.focus(); i.selectionStart = i.selectionEnd = a + s.length; rtEqPreview(p); return; }
  if (t.closest('.rtb-eq-x')){ p.hidden = true; RT_EQ_EDIT = null; return; }
  if (t.closest('.rtb-eq-go')) rtEqInsert(p);
});
document.addEventListener('input', e => { const p = e.target.closest && e.target.closest('.rtb-eq'); if (p) rtEqPreview(p); });
window.addEventListener('keydown', e => { const p = e.target.closest && e.target.closest('.rtb-eq'); if (!p) return;
  if (e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); rtEqInsert(p); }
  if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); p.hidden = true; RT_EQ_EDIT = null; } }, true);
function rtEqCss(){ return RT_EQ_CSS; }
const RT_EQ_CSS = `.rtb-wrap{position:sticky}.rtb-eq{position:absolute;z-index:40;top:46px;left:0;width:min(460px,92vw);background:var(--panel,#fff);color:var(--ink,#1f1f1f);border:1px solid var(--line,#ccc);border-radius:12px;box-shadow:0 8px 28px rgba(0,0,0,.18);padding:10px;display:grid;gap:8px;font:13px/1.35 Inter,Arial,sans-serif}
.rtb-eq[hidden]{display:none}.rtb-eq-top{display:grid;gap:2px}.rtb-eq-top code{font-size:12px}
.rtb-eq-snips{display:flex;flex-wrap:wrap;gap:3px}.rtb-eq-s{height:26px;min-width:30px;padding:0 6px;border:1px solid var(--line,#ccc);border-radius:6px;background:transparent;color:inherit;font:13px/1 Georgia,serif;cursor:pointer}.rtb-eq-s:hover{background:rgba(68,71,70,.08)}
.rtb-eq-in{font:13px/1.4 ui-monospace,Consolas,monospace}.rtb-eq-pv{min-height:2.4em;padding:6px 8px;border-radius:8px;background:var(--soft,#f4f6fa);font-size:16px;overflow-x:auto}
.rtb-eq-act{display:flex;justify-content:flex-end;gap:6px}
.rt-ed .rt-eq{cursor:pointer;border-radius:3px;padding:0 1px}.rt-ed .rt-eq:hover{background:rgba(11,87,208,.08);outline:1px dashed rgba(11,87,208,.4)}
.rt-eq{white-space:nowrap}`;
