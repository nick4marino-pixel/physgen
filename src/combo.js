/* ---------- Dropdown menus in the site's own style ----------
   The browser draws its own pop-up for a <select> and for a text box with suggestions (<input list>): a dark or grey system
   list that follows the computer's theme, not the page's, with a black ▼ on suggestion boxes. Every one of them opens this
   menu instead. The real <select> / <input> stays the source of truth: picking sets its value and fires input + change,
   so the code that reads them doesn't change. Phones and tablets keep their own wheel pickers for <select>.
   Keys: ↓ ↑ move, Enter or Space picks, Esc closes, typing filters (a <select> shows what's typed at the top of the menu). */
(function(){
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof MutationObserver === 'undefined' || !document.documentElement || window.__cbOn) return; window.__cbOn = 1;
  const mm = q => !!(window.matchMedia && window.matchMedia(q).matches);
  const fine = () => mm('(hover: hover) and (pointer: fine)') || !mm('(pointer: coarse)');
  const CHECK = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  let M = null, uid = 0, quiet = false;

  /* Text boxes with suggestions: take the list away from the browser (no ▼, no system pop-up) and remember it */
  function adopt(inp){
    const id = inp.getAttribute('list'); if (!id) return;
    inp.dataset.cbList = id; inp.removeAttribute('list'); inp.classList.add('cb-in');
    inp.setAttribute('autocomplete', 'off'); inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-expanded', 'false');
  }
  const scan = root => { if (root.nodeType !== 1) return; if (root.matches('input[list]')) adopt(root); else if (root.firstElementChild) root.querySelectorAll('input[list]').forEach(adopt); };
  const start = () => { scan(document.documentElement); new MutationObserver(ms => { for (const m of ms){ if (m.type === 'attributes'){ if (m.target.matches && m.target.matches('input[list]')) adopt(m.target); } else m.addedNodes.forEach(scan); } if (M && !M.ctl.isConnected) close(); })
    .observe(document.documentElement, {childList:true, subtree:true, attributes:true, attributeFilter:['list']}); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  /* What the menu lists */
  function itemsOf(ctl){
    const out = [];
    if (ctl.tagName === 'SELECT'){
      const add = (o, grp) => { if (o.hidden || o.style.display === 'none') return; out.push({v:o.value, t:o.label || o.textContent, idx:o.index, dis:o.disabled || !!(grp && grp.disabled), on:o.selected, grp:grp ? grp.label : ''}); };
      [...ctl.children].forEach(c => { if (c.tagName === 'OPTGROUP') [...c.children].forEach(o => o.tagName === 'OPTION' && add(o, c)); else if (c.tagName === 'OPTION') add(c); });
    } else {
      const dl = document.getElementById(ctl.dataset.cbList || ''), v = ctl.value.trim().toLowerCase();
      if (dl) [...dl.querySelectorAll('option')].forEach(o => { const val = o.value, t = o.label && o.label !== val ? o.label : val; if (val || t) out.push({v:val, t, sub:o.label && o.label !== val ? val : '', on:v !== '' && val.toLowerCase() === v}); });
    }
    return out;
  }
  function filtered(){
    const q = (M.kind === 'sel' ? M.q : M.ctl.value).trim().toLowerCase();
    if (!q || (M.kind === 'inp' && M.all.some(x => x.on) && !M.typed)) return M.all;
    const hit = x => (x.t + ' ' + (x.sub || '')).toLowerCase();
    const a = M.all.filter(x => hit(x).startsWith(q)), b = M.all.filter(x => !hit(x).startsWith(q) && hit(x).includes(q));
    return a.concat(b);
  }

  /* Drawing */
  function draw(){
    const L = M.list = filtered(), el = M.el;
    let h = M.kind === 'sel' && (M.q || M.all.length > 12) ? `<div class="cb-q${M.q ? '' : ' cb-q0'}" aria-hidden="true">${M.q ? esc(M.q) : 'Type to search'}</div>` : '', g = null;
    if (!L.length) h += `<div class="cb-none">No matches</div>`;
    L.forEach((x, i) => { if (M.kind === 'sel' && !M.q && x.grp !== g){ g = x.grp; if (g) h += `<div class="cb-h" role="presentation">${esc(g)}</div>`; }
      h += `<div class="cb-o${x.on ? ' on' : ''}${i === M.act ? ' act' : ''}${x.dis ? ' dis' : ''}" role="option" id="cb-o${M.id}-${i}" data-i="${i}" aria-selected="${x.on}"${x.dis ? ' aria-disabled="true"' : ''}><span class="cb-ck">${x.on ? CHECK : ''}</span><span class="cb-t">${esc(x.t)}${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span></div>`; });
    el.innerHTML = h;
    if (M.kind === 'inp' && !L.length && !M.all.length) return close();
    mark(); place();
  }
  function mark(){
    M.el.querySelectorAll('.cb-o').forEach(o => o.classList.toggle('act', +o.dataset.i === M.act));
    const a = M.el.querySelector('.cb-o.act');
    if (a){ M.ctl.setAttribute('aria-activedescendant', a.id); const r = a.getBoundingClientRect(), b = M.el.getBoundingClientRect(); if (r.top < b.top + 4 || r.bottom > b.bottom - 4) a.scrollIntoView({block:'nearest'}); }
    else M.ctl.removeAttribute('aria-activedescendant');
  }
  function place(){
    const r = M.ctl.getBoundingClientRect(), el = M.el, vw = window.innerWidth, vh = window.innerHeight;
    if (r.bottom < 0 || r.top > vh || (!r.width && !r.height)) return close();
    el.style.minWidth = Math.max(160, r.width) + 'px'; el.style.maxWidth = Math.max(r.width, Math.min(440, vw - 16)) + 'px';
    const below = vh - r.bottom - 10, above = r.top - 10, want = Math.min(el.scrollHeight, 340), up = below < Math.min(want, 200) && above > below;
    el.style.maxHeight = Math.max(120, Math.min(360, up ? above : below)) + 'px';
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = Math.max(8, Math.min(r.left, vw - w - 8)) + 'px';
    el.style.top = (up ? Math.max(8, r.top - h - 4) : r.bottom + 4) + 'px';
    el.classList.toggle('up', up);
  }

  /* Opening, moving, picking */
  function open(ctl, kind){
    if (M && M.ctl === ctl) return;
    close();
    const all = itemsOf(ctl); if (kind === 'inp' && !all.length) return;
    const el = document.createElement('div'); el.className = 'cb-menu'; el.setAttribute('role', 'listbox'); el.id = 'cb-menu-' + (++uid);
    const lab = ctl.getAttribute('aria-label') || (ctl.labels && ctl.labels[0] ? ctl.labels[0].textContent.trim() : ''); if (lab) el.setAttribute('aria-label', lab.slice(0, 80));
    M = {ctl, kind, el, all, q:'', typed:false, id:uid, act:-1, list:[]};
    const cs = getComputedStyle(ctl); el.style.fontSize = Math.max(13, Math.min(17, parseFloat(cs.fontSize) || 14)) + 'px';
    document.body.appendChild(el);
    ctl.setAttribute('aria-expanded', 'true'); ctl.setAttribute('aria-controls', el.id); ctl.classList.add('cb-open');
    draw();
    const on = M.list.findIndex(x => x.on); M.act = on >= 0 ? on : (kind === 'sel' ? M.list.findIndex(x => !x.dis) : -1); mark();
    if (on >= 0){ const a = el.querySelector('.cb-o.act'); if (a) el.scrollTop = Math.max(0, a.offsetTop - el.clientHeight / 2 + a.offsetHeight / 2); }
    el.addEventListener('mousedown', e => e.preventDefault()); // keep the focus in the box
    el.addEventListener('click', e => { const o = e.target.closest('.cb-o'); if (o && !o.classList.contains('dis')) pick(+o.dataset.i); });
    el.addEventListener('mousemove', e => { const o = e.target.closest('.cb-o'); if (o && +o.dataset.i !== M.act && !o.classList.contains('dis')){ M.act = +o.dataset.i; M.el.querySelectorAll('.cb-o').forEach(x => x.classList.toggle('act', x === o)); M.ctl.setAttribute('aria-activedescendant', o.id); } });
  }
  function close(){
    if (!M) return; const m = M; M = null;
    m.el.remove(); m.ctl.setAttribute('aria-expanded', 'false'); m.ctl.removeAttribute('aria-activedescendant'); m.ctl.removeAttribute('aria-controls'); m.ctl.classList.remove('cb-open');
  }
  function move(d){
    const L = M.list; if (!L.length) return; let i = M.act;
    for (let n = 0; n < L.length; n++){ i = i < 0 ? (d > 0 ? 0 : L.length - 1) : Math.max(0, Math.min(L.length - 1, i + d)); if (!L[i].dis) break; if ((i === 0 && d < 0) || (i === L.length - 1 && d > 0)) break; }
    if (!L[i].dis){ M.act = i; mark(); }
  }
  const fire = (ctl, t) => ctl.dispatchEvent(new Event(t, {bubbles:true}));
  function pick(i){
    const x = M.list[i]; if (!x || x.dis) return; const ctl = M.ctl, kind = M.kind; close();
    if (kind === 'sel'){ if (ctl.selectedIndex !== x.idx){ ctl.selectedIndex = x.idx; fire(ctl, 'input'); fire(ctl, 'change'); } }
    else if (ctl.value !== x.v){ quiet = true; ctl.value = x.v; try { fire(ctl, 'input'); } finally { quiet = false; } fire(ctl, 'change'); }
    if (ctl.isConnected && document.activeElement !== ctl) ctl.focus({preventScroll:true});
  }

  /* <select>: a click or the keys that open the system list open this menu (mouse and trackpad only) */
  const usable = s => s && s.tagName === 'SELECT' && !s.multiple && !(s.size > 1) && !s.disabled && !s.closest('[data-cb-off]') && fine();
  document.addEventListener('mousedown', e => {
    if (M && !M.el.contains(e.target) && e.target !== M.ctl) close();
    const s = e.target.closest && e.target.closest('select');
    if (e.button !== 0 || !usable(s)) return;
    e.preventDefault(); if (document.activeElement !== s) s.focus({preventScroll:true});
    if (M && M.ctl === s) close(); else open(s, 'sel');
  }, true);
  document.addEventListener('pointerdown', e => { if (M && e.pointerType !== 'mouse' && !M.el.contains(e.target) && e.target !== M.ctl) close(); }, true);
  // window capture runs before every other key handler (dialogs close on Esc, the grader moves on Enter), so the menu gets its keys first
  window.addEventListener('keydown', e => {
    const t = e.target, k = e.key;
    if (M && t === M.ctl){
      const stop = () => { e.preventDefault(); e.stopPropagation(); };
      if (k === 'Escape'){ stop(); close(); return; }
      if (k === 'ArrowDown' || k === 'ArrowUp'){ stop(); if (e.altKey && k === 'ArrowUp' && M.act >= 0) return pick(M.act); move(k === 'ArrowDown' ? 1 : -1); return; }
      if (k === 'PageDown' || k === 'PageUp'){ stop(); move(k === 'PageDown' ? 8 : -8); return; }
      if (M.kind === 'sel' && (k === 'Home' || k === 'End')){ stop(); M.act = -1; move(k === 'Home' ? 1 : -1); return; }
      if (k === 'Enter' || (k === ' ' && M.kind === 'sel' && !M.q)){ if (M.act >= 0){ if (M.kind === 'sel') stop(); pick(M.act); } else if (M.kind === 'sel'){ stop(); close(); } else close(); return; }
      // (a suggestion box passes Enter on after picking, so the form's own Enter, like moving to the next box or Add, still runs)
      if (k === 'Tab'){ if (M.kind === 'sel' && M.act >= 0 && M.q) pick(M.act); else close(); return; }
      if (M.kind === 'sel' && !e.metaKey && !e.ctrlKey && !e.altKey){
        if (k === 'Backspace'){ stop(); M.q = M.q.slice(0, -1); M.act = 0; draw(); M.act = M.list.findIndex(x => !x.dis); mark(); return; }
        if (k.length === 1){ stop(); M.q += k; draw(); M.act = M.list.findIndex(x => !x.dis); mark(); return; }
      }
      return;
    }
    if (usable(t) && !e.metaKey && !e.ctrlKey && (k === ' ' || k === 'Enter' || k === 'F4' || k === 'ArrowDown' || k === 'ArrowUp')){
      if (k === 'Enter' && t.form && !e.altKey) return; // Enter in a form still submits it
      e.preventDefault(); e.stopPropagation(); open(t, 'sel'); return;
    }
    if (t && t.classList && t.classList.contains('cb-in') && !M && (k === 'ArrowDown' || (e.altKey && k === 'ArrowDown'))){ e.preventDefault(); e.stopPropagation(); open(t, 'inp'); }
  }, true);

  /* Text boxes with suggestions: typing filters the list, a click shows it */
  document.addEventListener('input', e => {
    const t = e.target; if (quiet || !t.classList || !t.classList.contains('cb-in')) return;
    if (!M || M.ctl !== t){ if (!t.value.trim()) return; open(t, 'inp'); if (!M) return; }
    M.typed = true; M.all = itemsOf(t); M.act = -1; draw();
    if (M){ const q = t.value.trim().toLowerCase(); if (q && M.list.length && M.list[0].t.toLowerCase().startsWith(q)){ M.act = 0; mark(); } if (!M.list.length) close(); }
  }, true);
  document.addEventListener('click', e => {
    const t = e.target; if (!t.classList || !t.classList.contains('cb-in')) return;
    if (M && M.ctl === t){ const r = t.getBoundingClientRect(); if (e.clientX > r.right - 34) close(); return; }
    open(t, 'inp');
  });
  document.addEventListener('focusout', e => { if (M && e.target === M.ctl) setTimeout(() => { if (M && document.activeElement !== M.ctl) close(); }, 0); });
  window.addEventListener('scroll', e => { if (M && !(e.target instanceof Node && M.el.contains(e.target))) place(); }, true);
  window.addEventListener('resize', () => close());
  window.addEventListener('blur', () => close());
})();
