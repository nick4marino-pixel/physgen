/* ---------- print-accurate preview: split the page into real sheets ---------- */
// A copy's first problem, over half a page tall, which would leave more than SPLIT_GAP of page 1 empty under the header by
// moving whole to page 2, may break before its parts, its work boxes or its answer lines (never inside one, nor between its
// question and picture). Print tries it with .q-split and then cuts the problem in two there (splitTallForPrint, cutQ);
// the preview cuts it the same way and lays the paper out again. Later problems stay whole, as before.
// A filled-in key or rubric (.paper.exam.fkey) has the test's sizes everywhere, so it measures the same and its first
// problem splits at the same piece: key page N still matches test page N.
const SPLIT_GAP = 0.4;
function splitAt(el){ return el.matches('ol.parts,.qpart,.wbox-grid,.salines'); }
function splitQ(q, H){ if (!q.classList.contains('q') || q.classList.contains('fill') || q.classList.contains('cont') || q.closest('.sec-cols') || q.getBoundingClientRect().height <= H * 0.5) return false;
  return [...q.querySelectorAll(':scope > .q-body > *')].some((k, j) => j && splitAt(k) && k.getBoundingClientRect().height > 0.5); }
// Cuts problem q in two before the at-th piece of its body. The second block starts a new page and says
// "Question n (continued)" (.q.cont in shell.html). Print drops its data-qid; the preview keeps it for the question tools.
function cutQ(q, at, print){
  const body = q.querySelector(':scope > .q-body'), cont = q.cloneNode(false), cb = body.cloneNode(false), n = q.querySelector(':scope > .q-num .qn-v');
  if (print) cont.removeAttribute('data-qid');
  cont.classList.add('cont', 'pbrk'); if (n) cb.dataset.qn = n.textContent.trim();
  cont.append(cb); cb.append(...[...body.children].slice(at));
  const kp = q.parentElement; (kp.classList.contains('keep') && kp.lastElementChild === q ? kp : q).after(cont);
}
// The preview is laid out as one long sheet, then cut into pages at the same
// places the printer will cut it: same page size, margins, forced page breaks,
// questions kept whole, and headings kept with what follows them.
let pgRetry = 0;
function paginatePreview(){
  const wrap = $('#preview'); if (!wrap) return;
  if (typeof drawTighten === 'function') drawTighten(wrap); // frame each diagram around what is drawn, before measuring pages
  $$('.paper', wrap).forEach(p => { if (!p.classList.contains('mini') && !p.classList.contains('sheet')) paginatePaper(p); });
  if (typeof fkFit === 'function') fkFit(wrap); // key text laid over a box shrinks to fit it
  // Pictures and fonts that finish loading later change heights, so cut again once they are in.
  const late = $$('img', wrap).filter(i => !i.complete);
  if (late.length && pgRetry < 3){ pgRetry++; let n = late.length; late.forEach(i => i.addEventListener('load', () => { if (--n === 0) renderPreview(); }, {once:true})); }
  else pgRetry = 0;
}
if (document.fonts && document.fonts.addEventListener){ let t; document.fonts.addEventListener('loadingdone', () => { clearTimeout(t); t = setTimeout(() => { if ($('#preview .paper.sheet') && !document.body.classList.contains('wb-resizing') && !document.body.classList.contains('pk-dragging')) renderPreview(); }, 120); }); }
function paginatePaper(paper, cut){
  paper.classList.add('sheet', 'measuring');
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;width:1px;top:0;left:0;height:calc(var(--ph) - var(--pm) * 2 - .15in)';
  paper.appendChild(probe); const H = probe.offsetHeight; probe.remove();
  if (!(H > 150)) return;
  const foot = paper.querySelector(':scope > .pfoot'); if (foot) foot.remove();
  const blocks = [], theads = new Map();
  const isBox = el => ['SECTION', 'TABLE', 'TBODY'].includes(el.tagName) || el.classList.contains('ans-list') || el.classList.contains('st-steps'); // st-steps: step-by-step solutions break between steps
  // A problem taller than a page may break between its parts: the number and question stay with part (a), each part stays with its own work boxes
  // A multi-part problem with work boxes under each part, more than half a page tall, may also break between parts, so it doesn't leave the rest of a page empty
  const tallQ = c => { if (!c.classList.contains('q') || c.closest('.sec-cols') || (c.querySelector(':scope > .q-body') || {children:[]}).children.length < 2) return false;
    const h = c.getBoundingClientRect().height; return h > H + 1 || (h > H * 0.5 && c.querySelectorAll(':scope > .q-body > .qpart').length > 1); };
  const walk = (el, chain, forced, inQ) => {
    [...el.children].forEach((c, i) => {
      const cs = getComputedStyle(c);
      const f = (i === 0 && forced) || c.classList.contains('pb') || c.classList.contains('pbrk') || /page|always/.test(cs.breakBefore);
      if ((isBox(c) && c.children.length && cs.breakInside !== 'avoid') || (inQ && c.classList.contains('q-body'))){
        if (c.tagName === 'TABLE'){ const th = c.querySelector(':scope > thead'); if (th) theads.set(c, th.cloneNode(true)); }
        walk(c, chain.concat(c), f, inQ); return;
      }
      if (c.classList.contains('keep') && !inQ && c.querySelector(':scope > .q') && (c.getBoundingClientRect().height > H + 1 || [...c.querySelectorAll(':scope > .q')].some(tallQ))){ walk(c, chain.concat(c), f, false); return; } // a section heading kept with a first problem that is taller than a page
      if (tallQ(c)){ const qn = c.querySelector(':scope > .q-num .qn-v'), qb = c.querySelector(':scope > .q-body'); if (qn && qb) qb.dataset.qn = qn.textContent.trim(); // its next page says "Question n (continued)"
        const n0 = blocks.length; walk(c, chain.concat(c), f, true); if (c.matches('.q.fill') && blocks.length > n0) blocks[blocks.length - 1].after = true; return; }
      const r = c.getBoundingClientRect();
      let bot = r.bottom;
      if (inQ && c.matches('.q-num')){ const rg = document.createRange(); rg.selectNodeContents(c); const rr = rg.getBoundingClientRect(); if (rr.height) bot = Math.min(bot, rr.bottom); } // the number stretches beside the whole problem; only its own line counts
      const keepNext = inQ && (c.matches('.q-num,.q-stem,.q-hint,.q-img,.dt-wrap,.crit,.pv-qbar') || (c.matches('ol.parts') && c.nextElementSibling && c.nextElementSibling.matches('.qpart')));
      blocks.push({el:c, chain, forced:f, after:c.matches('.q.fill'), head:keepNext || c.matches('h2,h3,.sec-title,.sec-inst,thead,.sol-ph,.sx-prob'),
        h:cs.display === 'none' || cs.position === 'absolute' ? 0 : bot - r.top, top:r.top, bot});
    });
  };
  walk(paper, [], false);
  const pages = [[]]; let top0 = null, over = new Set();
  const nextReal = i => { for (let j = i + 1; j < blocks.length; j++) if (blocks[j].h) return blocks[j]; return null; };
  blocks.forEach((b, i) => {
    let cur = pages[pages.length - 1];
    const has = cur.some(x => x.h);
    if (b.forced && has){ cur = []; pages.push(cur); top0 = null; }
    if (!b.h){ cur.push(b); return; }
    if (top0 == null) top0 = b.top;
    // keep a heading with the block after it
    let end = b.bot;
    if (b.head){ let k = i, nb; while ((nb = nextReal(k)) && !nb.forced){ end = Math.max(end, nb.bot); if (!nb.head) break; k = blocks.indexOf(nb); }
      if (end - b.top > H + 1) end = b.bot; } // the question, picture and part (a) can't share one page: let part (a) start the next
    if (end - top0 > H + 1 && cur.some(x => x.h)){ cur = []; pages.push(cur); top0 = b.top; }
    cur.push(b);
    if (b.bot - top0 > H + 1) over.add(pages.length - 1);
    if (b.after){ pages.push([]); top0 = null; }
  });
  // The copy's first problem moved whole to page 2, leaving page 1 over SPLIT_GAP empty: cut it before the last piece
  // that still fits on page 1 (as splitTallForPrint does), then lay the paper out again with the real pieces.
  const q1 = !cut && paper.querySelector('.q');
  if (q1 && splitQ(q1, H)){ // a tall one too (cut into its pieces above): its question and part (a), kept together, left the header alone on page 1
    const u = q1.parentElement.classList.contains('keep') ? q1.parentElement : q1, ub = blocks.find(b => b.el === u || (b.h && u.contains(b.el))), p = ub ? pages.findIndex(pg => pg.includes(ub)) : -1; // a tall one is in pieces: its first (the section heading kept above it, or its number)
    const on = pg => pg.filter(x => x.h), prev = p === 1 ? on(pages[0]) : [];
    if (prev.length && on(pages[1])[0] === ub){
      const t0 = prev[0].top, used = Math.max(...prev.map(x => x.bot)) - t0;
      if (H - used > H * SPLIT_GAP){
        const kids = [...q1.querySelector(':scope > .q-body').children];
        let at = -1; kids.forEach((x, j) => { if (j && splitAt(x) && kids[j - 1].getBoundingClientRect().bottom - t0 <= H + 1) at = j; });
        if (at > 0){ paper.classList.remove('measuring'); if (foot) paper.appendChild(foot); cutQ(q1, at, false); paginatePaper(paper, true); return; } } } }
  paper.classList.remove('measuring');
  const used = new Set(), frag = document.createDocumentFragment();
  const real = pages.filter(p => p.some(x => x.h) || p === pages[0]);
  real.forEach((pg, n) => {
    const sheet = paper.cloneNode(false), made = new Map();
    sheet.dataset.page = n + 1;
    const host = chain => { let parent = sheet; chain.forEach(c => { let k = made.get(c);
      if (!k){ k = c.cloneNode(false); if (used.has(c)){ k.classList.remove('pb'); k.classList.add('cont'); if (theads.has(c)) k.appendChild(theads.get(c).cloneNode(true)); }
        used.add(c); made.set(c, k); parent.appendChild(k); }
      parent = k; }); return parent; };
    pg.forEach(b => host(b.chain).appendChild(b.el));
    if (foot){ const f = foot.cloneNode(true), pn = f.querySelector('.pfoot-pn'); if (pn) pn.textContent = `Page ${n + 1} of ${real.length}`; sheet.appendChild(f); }
    else { sheet.insertAdjacentHTML('beforeend', `<footer class="pfoot"><span></span><span class="pfoot-pn">Page ${n + 1} of ${real.length}</span></footer>`); }
    if (over.has(pages.indexOf(pg))) sheet.classList.add('over');
    frag.appendChild(sheet);
  });
  // pages left empty after a forced break still hold zero-height markers; keep them on the last sheet
  pages.filter(p => !real.includes(p)).forEach(p => p.forEach(b => frag.lastChild && frag.lastChild.appendChild(b.el)));
  paper.replaceWith(frag);
}
