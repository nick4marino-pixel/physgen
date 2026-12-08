/* ---------- Diagram studio drawings (rendered with each version's numbers) ---------- */
var DRAW_LIB = {}; // library drawings by id; the ui keeps this in sync
const DRAW_TWO = ['line', 'spring', 'resistor', 'battery', 'capacitor', 'switch', 'dim', 'rope', 'ac', 'diode', 'mirror'];
const DRAW_BOX = ['rect', 'ellipse', 'image', 'axes', 'cart', 'magnet', 'bfield', 'field', 'meas'];
const DRAW_R = ['dot', 'pulley', 'meter', 'bulb', 'charge', 'arc', 'wire', 'gnd'];
const DRAW_MAG = ['magnet', 'bfield', 'wire', 'gnd', 'ac', 'diode', 'mirror'];
const DRAW_INK = '#1e293b';
const DR = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
function drawNum(v, fb){ const n = +v; return v === '' || v == null || !isFinite(n) ? fb : n; }
// A field that may hold an expression with question variables, like "F*3" or "{theta}"
function drawExpr(src, ctx, fb){
  const s = String(src ?? '').trim(); if (!s) return fb;
  if (/^-?\d*\.?\d+(e-?\d+)?$/i.test(s)) return +s;
  if (!ctx || !ctx.scope) return fb;
  try { const x = Expr.evaluate(s.replace(/[{}]/g, ''), ctx.scope); return isFinite(x) ? x : fb; } catch { return fb; }
}
// Text with {vars}, {=expr:d}, x_sub, x_{sub}, x^2, x^{sup}; one tspan per line
function drawTextSpans(str, ctx, x, fs){
  let s = String(str ?? '');
  if (ctx && ctx.scope) s = tpl(s, ctx, true);
  return s.split('\n').map((line, li) => {
    let out = '', m, shift = 0; const re = /([_^])(\{([^}]*)\}|([A-Za-z0-9θΔμαβωλπφ°+\-−′]+))/g; let last = 0;
    const plainSeg = t => { if (!t) return ''; const r = shift ? `<tspan dy="${DR(-shift)}">${esc(t)}</tspan>` : esc(t); shift = 0; return r; };
    while ((m = re.exec(line))){ out += plainSeg(line.slice(last, m.index)); const dy = m[1] === '_' ? fs * 0.3 : -fs * 0.42, ds = DR(dy - shift); out += `<tspan dy="${ds}" font-size="${DR(fs * 0.7)}">${esc(m[3] ?? m[4])}</tspan>`; shift = dy; last = re.lastIndex; }
    out += plainSeg(line.slice(last));
    if (shift) out += `<tspan dy="${DR(-shift)}">&#8203;</tspan>`;
    return `<tspan x="${x}"${li ? ` dy="${DR(fs * 1.2)}"` : ''}>${out || ' '}</tspan>`;
  }).join('');
}
function drawHead(x1, y1, x2, y2, sz, color){ // arrowhead at (x2,y2) pointing away from (x1,y1)
  const a = Math.atan2(y2 - y1, x2 - x1), w = sz * 0.42;
  const bx = x2 - sz * Math.cos(a), by = y2 - sz * Math.sin(a);
  return `<polygon points="${DR(x2)},${DR(y2)} ${DR(bx - w * Math.sin(a))},${DR(by + w * Math.cos(a))} ${DR(bx + w * Math.sin(a))},${DR(by - w * Math.cos(a))}" fill="${color}" stroke="none"/>`;
}
function drawShort(x1, y1, x2, y2, by){ const L = Math.hypot(x2 - x1, y2 - y1) || 1; return [x2 - (x2 - x1) / L * by, y2 - (y2 - y1) / L * by]; }
// Unrotated bounds, used for rotation centers and selection boxes
function drawBox(el){
  const t = el.t, n = drawNum;
  if (t === 'optics') return drawOptics(el, DRAW_CTX).box;
  if (t === 'traj') return drawTraj(el, DRAW_CTX).box;
  if (t === 'gnd'){ const r = n(el.r, 12); return {x:n(el.x, 0) - r, y:n(el.y, 0), w:2 * r, h:r * 1.84}; }
  if (t === 'wire'){ const r = n(el.r, 13) + n(el.rgap, 22) * Math.max(0, Math.min(6, Math.round(n(el.rings, 0)))); return {x:n(el.x, 0) - r, y:n(el.y, 0) - r, w:2 * r, h:2 * r}; }
  if (DRAW_BOX.includes(t)) return {x:n(el.x, 0), y:n(el.y, 0), w:n(el.w, 40), h:n(el.h, 40)};
  if (DRAW_TWO.includes(t)){ const x1 = n(el.x1, 0), y1 = n(el.y1, 0), x2 = n(el.x2, 0), y2 = n(el.y2, 0); return {x:Math.min(x1, x2), y:Math.min(y1, y2), w:Math.abs(x2 - x1), h:Math.abs(y2 - y1)}; }
  if (DRAW_R.includes(t)){ const r = n(el.r, 10); return {x:n(el.x, 0) - r, y:n(el.y, 0) - r, w:2 * r, h:2 * r}; }
  if (t === 'vector'){ const [x2, y2, , , x, y] = drawVecHead(el, DRAW_CTX); return {x:Math.min(x, x2), y:Math.min(y, y2), w:Math.abs(x2 - x), h:Math.abs(y2 - y)}; }
  if (t === 'poly' || t === 'pen'){ const p = el.pts || [[0, 0]]; const xs = p.map(q => q[0]), ys = p.map(q => q[1]); const x = Math.min(...xs), y = Math.min(...ys); return {x, y, w:Math.max(...xs) - x, h:Math.max(...ys) - y}; }
  if (t === 'incline'){ const w = n(el.w, 200), hgt = w * Math.tan(drawV(el, 'ang', DRAW_CTX, 30) * Math.PI / 180); return {x:n(el.x, 0), y:n(el.y, 0) - hgt, w, h:hgt}; }
  if (t === 'ground') return {x:n(el.x, 0), y:n(el.y, 0), w:n(el.w, 200), h:n(el.hatch, 10)};
  if (t === 'wave') return {x:n(el.x, 0), y:n(el.y, 0) - n(el.amp, 30), w:n(el.w, 240), h:2 * n(el.amp, 30)};
  if (t === 'lens'){ const h = n(el.h, 120); return {x:n(el.x, 0) - h * 0.1, y:n(el.y, 0) - h / 2, w:h * 0.2, h}; }
  if (t === 'text'){ const fs = n(el.fs, 16), lines = String(el.text || '').split('\n'); const w = Math.max(...lines.map(l => l.length)) * fs * 0.52; const a = el.anchor || 'start'; return {x:n(el.x, 0) - (a === 'middle' ? w / 2 : a === 'end' ? w : 0), y:n(el.y, 0) - fs * 0.85, w, h:fs * 1.2 * lines.length}; }
  return {x:n(el.x, 0), y:n(el.y, 0), w:0, h:0};
}
// A vector's tail can sit on another vector's head (from), and its head on another's head (to), for head-to-tail sums
function drawVecTail(el, ctx, depth = 0){
  const f = el.from && ctx && ctx.els && ctx.els[el.from];
  if (f && f.t === 'vector' && depth < 12){ const h = drawVecHead(f, ctx, depth + 1); return [h[0], h[1]]; }
  return [drawNum(el.x, 0), drawNum(el.y, 0)];
}
function drawVecHead(el, ctx, depth = 0){
  const [x, y] = drawVecTail(el, ctx, depth), to = el.to && ctx && ctx.els && ctx.els[el.to];
  if (to && to.t === 'vector' && depth < 12){ const h = drawVecHead(to, ctx, depth + 1); return [h[0], h[1], Math.hypot(h[0] - x, h[1] - y), Math.atan2(-(h[1] - y), h[0] - x), x, y]; }
  const len = drawExpr(el.lenExpr, ctx, null), ang = drawExpr(el.angExpr, ctx, null);
  const L = len != null ? len * drawNum(el.scale, 1) : drawNum(el.len, 60), A = (ang != null ? ang : drawNum(el.ang, 0)) * Math.PI / 180;
  return [x + L * Math.cos(A), y - L * Math.sin(A), L, A, x, y];
}
function drawLabel(el, x, y, ctx, anchor = 'middle', dflt = 16){
  if (el.t === 'vector' && SYM_STY) el = Object.assign({}, el, {label:symLabel(el.label)});   // a force arrow in the teacher's symbols (Settings → Symbols)
  const fs = drawNum(el.lfs, dflt);
  if (el.lblank && !(ctx && ctx.mode === 'key')){ // a blank for students to fill in (the key shows the label)
    const w = Math.max(fs * 2.2, String(el.label || '').length * fs * 0.5), x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
    return `<line x1="${DR(x0)}" y1="${DR(y + 2)}" x2="${DR(x0 + w)}" y2="${DR(y + 2)}" stroke="${el.lcolor || DRAW_INK}" stroke-width="1.2"/>`; }
  if (!String(el.label ?? '').trim()) return '';
  return `<text x="${DR(x)}" y="${DR(y)}" text-anchor="${anchor}" font-size="${fs}" fill="${el.lcolor || el.stroke || DRAW_INK}"${el.italic ? ' font-style="italic"' : ''}${el.bold ? ' font-weight="700"' : ''}>${drawTextSpans(el.label, ctx, DR(x), fs)}</text>`;
}
function drawZig(x1, y1, x2, y2, n, amp, lead){ // zigzag along a segment (springs, resistors)
  const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, px = -uy, py = ux;
  const a = L * lead, b = L - L * lead, pts = [[x1, y1], [x1 + ux * a, y1 + uy * a]];
  const segs = n * 2;
  for (let i = 1; i < segs; i++){ const d = a + (b - a) * i / segs, s = i % 2 ? 1 : -1; pts.push([x1 + ux * d + px * amp * s, y1 + uy * d + py * amp * s]); }
  pts.push([x1 + ux * b, y1 + uy * b], [x2, y2]);
  return pts.map(p => DR(p[0]) + ',' + DR(p[1])).join(' ');
}
function drawElSVG(el, ctx){
  const n = drawNum, t = el.t, st = el.stroke || DRAW_INK, sw = n(el.sw, 2), fill = el.fill || 'none';
  const dash = el.dash ? ` stroke-dasharray="${esc(el.dash)}"` : '';
  const S = `stroke="${esc(st)}" stroke-width="${sw}"${dash} stroke-linecap="round" stroke-linejoin="round"`;
  const hs = n(el.hs, 6 + sw * 2.5);
  let h = '';
  if (t === 'optics') return drawOpticsSVG(el, ctx);
  if (t === 'field') return drawFieldSVG(el, ctx);
  if (t === 'traj') return drawTrajSVG(el, ctx);
  if (t === 'axes' && el.nums) return drawAxesNumSVG(el, ctx, S, st);
  if (DRAW_MAG.includes(t)) return drawMagSVG(el, ctx);
  if (t === 'meas') return drawMeasSVG(el, ctx);
  if (t === 'rect' || t === 'ellipse' || t === 'cart'){
    const {x, y, w, h:hh} = drawBox(el);
    if (t === 'ellipse') h += `<ellipse cx="${DR(x + w / 2)}" cy="${DR(y + hh / 2)}" rx="${DR(w / 2)}" ry="${DR(hh / 2)}" fill="${esc(fill)}" ${S}/>`;
    else if (t === 'rect') h += `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${n(el.rx, 0)}" fill="${esc(fill)}" ${S}/>`;
    else { const wr = Math.min(hh * 0.28, w * 0.14); h += `<rect x="${x}" y="${y}" width="${w}" height="${DR(hh - wr)}" rx="4" fill="${esc(fill)}" ${S}/><circle cx="${DR(x + w * 0.24)}" cy="${DR(y + hh - wr)}" r="${DR(wr)}" fill="#fff" ${S}/><circle cx="${DR(x + w * 0.76)}" cy="${DR(y + hh - wr)}" r="${DR(wr)}" fill="#fff" ${S}/>`; }
    const lfs = n(el.lfs, 16), lw = String(el.label ?? '').replace(/[_^{}\\]/g, '').trim().length * lfs * 0.55;
    if (t === 'rect' && String(el.label ?? '').trim() && !el.rot && hh < lfs + 2) h += drawLabel(Object.assign({}, el, {lcolor:el.lcolor || DRAW_INK}), x + w + 6, y + hh / 2 + lfs * 0.35, ctx, 'start'); // too thin to hold its label (a scale plate): write it beside the block
    else { const fs2 = t === 'rect' && lw > w - 4 && !el.rot ? Math.max(10, Math.floor(lfs * (w - 4) / lw)) : lfs; // a label wider than its block gets smaller type
      h += drawLabel(fs2 === lfs ? el : Object.assign({}, el, {lfs:fs2}), x + w / 2, y + (t === 'cart' ? hh * 0.4 : hh / 2) + fs2 * 0.35, ctx); }
  } else if (t === 'line' || t === 'rope'){
    let x1 = n(el.x1, 0), y1 = n(el.y1, 0), x2 = n(el.x2, 0), y2 = n(el.y2, 0);
    const [ex, ey] = el.a1 ? drawShort(x1, y1, x2, y2, hs * 0.8) : [x2, y2], [sx, sy] = el.a0 ? drawShort(x2, y2, x1, y1, hs * 0.8) : [x1, y1];
    h += `<line x1="${DR(sx)}" y1="${DR(sy)}" x2="${DR(ex)}" y2="${DR(ey)}" ${S}/>`;
    if (el.a1) h += drawHead(x1, y1, x2, y2, hs, st); if (el.a0) h += drawHead(x2, y2, x1, y1, hs, st);
    h += drawLabel(el, (x1 + x2) / 2 + n(el.lx, 0), (y1 + y2) / 2 - 8 + n(el.ly, 0), ctx);
  } else if (t === 'vector'){
    const [x2, y2, L, A, x, y] = drawVecHead(el, ctx);
    if (el.comps){ const cd = ' stroke-dasharray="5 4"'; h += `<line x1="${DR(x)}" y1="${DR(y)}" x2="${DR(x2)}" y2="${DR(y)}" stroke="${esc(el.ccolor || '#64748b')}" stroke-width="${Math.max(1, sw - 0.6)}"${cd}/>${drawHead(x, y, x2, y, hs * 0.8, el.ccolor || '#64748b')}<line x1="${DR(x2)}" y1="${DR(y)}" x2="${DR(x2)}" y2="${DR(y2)}" stroke="${esc(el.ccolor || '#64748b')}" stroke-width="${Math.max(1, sw - 0.6)}"${cd}/>${drawHead(x2, y, x2, y2, hs * 0.8, el.ccolor || '#64748b')}`;
      if (el.cxl) h += drawLabel({label:el.cxl, lcolor:el.ccolor || '#475569', lfs:el.lfs}, (x + x2) / 2, y + (y2 < y ? 18 : -8), ctx);
      if (el.cyl) h += drawLabel({label:el.cyl, lcolor:el.ccolor || '#475569', lfs:el.lfs}, x2 + (x2 >= x ? 8 : -8), (y + y2) / 2 + 5, ctx, x2 >= x ? 'start' : 'end'); }
    const motion = !el.dash && !el.solid && /^\s*(\\vec\{)?\s*[va](_|\}|\s|$)/.test(String(el.label || '')); // velocity and acceleration arrows are dashed, so they're never read as forces
    if (L > 0.5){ const [ex, ey] = drawShort(x, y, x2, y2, hs * 0.8); h += `<line x1="${DR(x)}" y1="${DR(y)}" x2="${DR(ex)}" y2="${DR(ey)}" ${S}${motion ? ' stroke-dasharray="7 5"' : ''}/>${drawHead(x, y, x2, y2, hs, st)}`; }
    if (el.tailDot) h += `<circle cx="${DR(x)}" cy="${DR(y)}" r="${DR(sw + 1.5)}" fill="${esc(st)}"/>`;
    const pos = el.lpos || 'head', f = pos === 'mid' ? 0.5 : pos === 'tail' ? 0 : 1, gap = n(el.lgap, 14), fs = n(el.lfs, 16);
    const ux = pos === 'head' ? Math.cos(A) : -Math.sin(A), uy = pos === 'head' ? -Math.sin(A) : -Math.cos(A); // away from the arrow
    const lx = x + (x2 - x) * f + ux * gap, ly = y + (y2 - y) * f + uy * gap + (uy > 0.3 ? fs * 0.45 : 0);
    const anc = Math.abs(gap) < 1 ? 'middle' : ux * Math.sign(gap) > 0.35 ? 'start' : ux * Math.sign(gap) < -0.35 ? 'end' : 'middle';
    h += drawLabel(el, lx + n(el.lx, 0), ly + fs * 0.35 + n(el.ly, 0), ctx, anc);
  } else if (t === 'text'){
    const fs = n(el.fs, 16);
    h += `<text x="${n(el.x, 0)}" y="${n(el.y, 0)}" text-anchor="${el.anchor || 'start'}" font-size="${fs}" fill="${esc(el.fill && el.fill !== 'none' ? el.fill : DRAW_INK)}"${el.bold ? ' font-weight="700"' : ''}${el.italic ? ' font-style="italic"' : ''}${el.font ? ` font-family="${esc(el.font)}"` : ''}>${drawTextSpans(el.text, ctx, n(el.x, 0), fs)}</text>`;
  } else if (t === 'poly'){
    const p = (el.pts || []).map(q => DR(q[0]) + ',' + DR(q[1])).join(' ');
    h += el.closed === false ? `<polyline points="${p}" fill="none" ${S}/>` : `<polygon points="${p}" fill="${esc(fill)}" ${S}/>`;
    if (el.closed === false && el.a1 && el.pts.length > 1){ const a = el.pts[el.pts.length - 2], b = el.pts[el.pts.length - 1]; h += drawHead(a[0], a[1], b[0], b[1], hs, st); }
  } else if (t === 'pen'){
    const p = el.pts || []; let d = p.length ? `M${DR(p[0][0])},${DR(p[0][1])}` : '';
    for (let i = 1; i < p.length - 1; i++){ const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; d += ` Q${DR(p[i][0])},${DR(p[i][1])} ${DR(mx)},${DR(my)}`; }
    if (p.length > 1) d += ` L${DR(p[p.length - 1][0])},${DR(p[p.length - 1][1])}`;
    h += `<path d="${d}" fill="${esc(fill)}" ${S}/>`;
  } else if (t === 'incline'){
    const x = n(el.x, 0), y = n(el.y, 0), w = n(el.w, 200), A = Math.max(1, Math.min(85, drawV(el, 'ang', ctx, 30))), hh = w * Math.tan(A * Math.PI / 180), fl = !!el.flip;
    const top = fl ? [x, y - hh] : [x + w, y - hh], corner = fl ? [x, y] : [x + w, y];
    h += `<polygon points="${x},${y} ${x + w},${y} ${DR(top[0])},${DR(top[1])}" fill="${esc(el.fill || '#f1f5f9')}" ${S}/>`;
    if (el.arc !== false){ const r = n(el.ar, 34), ax = fl ? x + w : x, s = fl ? -1 : 1, ex = ax + s * r * Math.cos(A * Math.PI / 180), ey = y - r * Math.sin(A * Math.PI / 180);
      h += `<path d="M${DR(ax + s * r)},${y} A${r},${r} 0 0 ${fl ? 1 : 0} ${DR(ex)},${DR(ey)}" fill="none" stroke="${esc(st)}" stroke-width="${Math.max(1, sw - 0.6)}"/>`;
      // The angle label sits inside the corner, past the arc and clear of both sides; if the corner is too thin, it goes just outside it
      const lb = {label:el.label ?? 'θ', lcolor:el.lcolor, lfs:el.lfs, italic:el.italic}, fs = drawNum(el.lfs, 16), pad = 4;
      const lw = String(drawPlain(lb.label, ctx) || '').length * fs * 0.58, lh = fs * 0.74, tn = Math.tan(A * Math.PI / 180);
      const x0 = Math.max(r + 6, (lh + 2 * pad) / tn);
      if (x0 + lw <= w * 0.75) h += drawLabel(lb, ax + s * x0, y - pad, ctx, fl ? 'end' : 'start');
      else h += drawLabel(lb, ax - s * 8, y - pad, ctx, fl ? 'start' : 'end'); }
    if (el.square){ const q = 10; h += `<polyline points="${DR(corner[0] - (fl ? -q : q))},${y} ${DR(corner[0] - (fl ? -q : q))},${y - q} ${corner[0]},${y - q}" fill="none" stroke="${esc(st)}" stroke-width="1"/>`; }
  } else if (t === 'ground'){
    const x = n(el.x, 0), y = n(el.y, 0), w = n(el.w, 200), hk = n(el.hatch, 10), gap = n(el.gap, 10);
    h += `<line x1="${x}" y1="${y}" x2="${x + w}" y2="${y}" ${S}/>`;
    if (hk > 0) for (let i = 0; i <= w - hk / 2; i += gap) h += `<line x1="${DR(x + i + hk * 0.8)}" y1="${y}" x2="${DR(x + i)}" y2="${DR(y + hk)}" stroke="${esc(st)}" stroke-width="1"/>`;
  } else if (t === 'spring' || t === 'resistor'){
    const x1 = n(el.x1, 0), y1 = n(el.y1, 0), x2 = n(el.x2, 0), y2 = n(el.y2, 0);
    h += `<polyline points="${drawZig(x1, y1, x2, y2, n(el.coils, t === 'spring' ? 8 : 3), n(el.amp, t === 'spring' ? 10 : 8), t === 'spring' ? 0.08 : 0.3)}" fill="none" ${S}/>`;
    const L = Math.hypot(x2 - x1, y2 - y1) || 1; h += drawLabel(el, (x1 + x2) / 2 + (y2 - y1) / L * 22, (y1 + y2) / 2 - (x2 - x1) / L * 22 + 5, ctx);
  } else if (t === 'battery' || t === 'capacitor' || t === 'switch'){
    const x1 = n(el.x1, 0), y1 = n(el.y1, 0), x2 = n(el.x2, 0), y2 = n(el.y2, 0), L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, px = -uy, py = ux;
    const P = (d, o) => [x1 + ux * d + px * o, y1 + uy * d + py * o], ln = (a, b, w = sw) => `<line x1="${DR(a[0])}" y1="${DR(a[1])}" x2="${DR(b[0])}" y2="${DR(b[1])}" stroke="${esc(st)}" stroke-width="${w}" stroke-linecap="round"/>`;
    if (t === 'switch'){ const a = L * 0.35, b = L * 0.65; h += ln(P(0, 0), P(a, 0)) + ln(P(b, 0), P(L, 0)) + `<circle cx="${DR(P(a, 0)[0])}" cy="${DR(P(a, 0)[1])}" r="3" fill="#fff" ${S}/><circle cx="${DR(P(b, 0)[0])}" cy="${DR(P(b, 0)[1])}" r="3" fill="#fff" ${S}/>` + ln(P(a, 0), el.closed ? P(b, 0) : P(b - L * 0.04, -L * 0.14)); }
    else { const cells = t === 'capacitor' ? 1 : Math.max(1, Math.round(n(el.cells, 1))), gap = 8, tot = (cells * 2 - 1) * gap, a = L / 2 - tot / 2;
      h += ln(P(0, 0), P(a, 0)) + ln(P(a + tot, 0), P(L, 0));
      for (let i = 0; i < cells * 2; i++){ const d = a + i * gap; const long = t === 'capacitor' || i % 2 === 0; h += ln(P(d, long ? 16 : 8), P(d, long ? -16 : -8), long ? sw : sw * 2); if (t === 'capacitor' && i === 1) break; }
      if (t === 'capacitor'){ /* two equal plates drawn above */ }
      if (t === 'battery' && el.signs !== false){ const pp = P(a - 6, -22), mm = P(a + tot + 6, -22); h += `<text x="${DR(pp[0])}" y="${DR(pp[1])}" text-anchor="middle" font-size="13" fill="${esc(st)}">+</text><text x="${DR(mm[0])}" y="${DR(mm[1])}" text-anchor="middle" font-size="13" fill="${esc(st)}">−</text>`; } }
    h += drawLabel(el, (x1 + x2) / 2 + px * 30, (y1 + y2) / 2 + py * 30 + 5, ctx);
  } else if (t === 'dim'){
    const x1 = n(el.x1, 0), y1 = n(el.y1, 0), x2 = n(el.x2, 0), y2 = n(el.y2, 0), L = Math.hypot(x2 - x1, y2 - y1) || 1, o = n(el.off, 0), px = -(y2 - y1) / L * o, py = (x2 - x1) / L * o;
    const a = [x1 + px, y1 + py], b = [x2 + px, y2 + py], thin = `stroke="${esc(st)}" stroke-width="${Math.max(1, sw - 0.8)}"`;
    if (o) h += `<line x1="${x1}" y1="${y1}" x2="${DR(a[0])}" y2="${DR(a[1])}" ${thin} stroke-dasharray="2 3"/><line x1="${x2}" y1="${y2}" x2="${DR(b[0])}" y2="${DR(b[1])}" ${thin} stroke-dasharray="2 3"/>`;
    const [s0x, s0y] = drawShort(b[0], b[1], a[0], a[1], hs * 0.7), [s1x, s1y] = drawShort(a[0], a[1], b[0], b[1], hs * 0.7);
    h += `<line x1="${DR(s0x)}" y1="${DR(s0y)}" x2="${DR(s1x)}" y2="${DR(s1y)}" ${thin}${dash}/>${drawHead(b[0], b[1], a[0], a[1], hs * 0.85, st)}${drawHead(a[0], a[1], b[0], b[1], hs * 0.85, st)}`;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; const fs = n(el.lfs, 15), tw = String(el.label || '').length * fs * 0.5 + 8;
    if (String(el.label || '').trim()) h += `<rect x="${DR(mx - tw / 2)}" y="${DR(my - fs * 0.75)}" width="${DR(tw)}" height="${DR(fs * 1.3)}" fill="${esc(el.lbg || '#fff')}"/>` + drawLabel(el, mx, my + fs * 0.35, ctx, 'middle', 15);
  } else if (t === 'dot' || t === 'pulley' || t === 'meter' || t === 'bulb' || t === 'charge'){
    const x = n(el.x, 0), y = n(el.y, 0), r = n(el.r, t === 'dot' ? 4 : 18);
    if (t === 'dot') h += `<circle cx="${x}" cy="${y}" r="${r}" fill="${esc(el.fill && el.fill !== 'none' ? el.fill : st)}" ${S}/>`;
    else if (t === 'pulley'){ if (n(el.mount, 0) > 0) h += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - r - n(el.mount, 0)}" ${S}/>`; h += `<circle cx="${x}" cy="${y}" r="${r}" fill="${esc(el.fill || '#e2e8f0')}" ${S}/><circle cx="${x}" cy="${y}" r="${DR(Math.max(2, r * 0.15))}" fill="${esc(st)}"/>`; }
    else if (t === 'bulb'){ const q = r * 0.55; h += `<circle cx="${x}" cy="${y}" r="${r}" fill="${esc(el.fill || '#fff')}" ${S}/><path d="M${DR(x - q)},${DR(y + q)} L${DR(x - q * 0.4)},${DR(y - q * 0.3)} Q${x},${DR(y - q * 1.2)} ${DR(x + q * 0.4)},${DR(y - q * 0.3)} L${DR(x + q)},${DR(y + q)}" fill="none" stroke="${esc(st)}" stroke-width="${Math.max(1, sw - 0.6)}"/>`; }
    else { const tx = t === 'charge' ? (el.sign === '-' ? '−' : '+') : (el.letter || 'V'); h += `<circle cx="${x}" cy="${y}" r="${r}" fill="${esc(el.fill || (t === 'charge' ? (el.sign === '-' ? '#dbeafe' : '#fee2e2') : '#fff'))}" ${S}/><text x="${x}" y="${DR(y + r * 0.38)}" text-anchor="middle" font-size="${DR(r * (t === 'charge' ? 1.3 : 1.05))}" font-weight="700" fill="${esc(st)}">${esc(tx)}</text>`; }
    h += drawLabel(el, x, y + r + n(el.lfs, 16) + 2, ctx);
  } else if (t === 'arc'){
    const x = n(el.x, 0), y = n(el.y, 0), r = n(el.r, 30), a0 = drawV(el, 'a0', ctx, 0) * Math.PI / 180, a1 = drawV(el, 'a1', ctx, 45) * Math.PI / 180;
    const big = Math.abs(a1 - a0) > Math.PI ? 1 : 0, sweep = a1 > a0 ? 0 : 1;
    h += `<path d="M${DR(x + r * Math.cos(a0))},${DR(y - r * Math.sin(a0))} A${r},${r} 0 ${big} ${sweep} ${DR(x + r * Math.cos(a1))},${DR(y - r * Math.sin(a1))}" fill="none" ${S}/>`;
    if (el.a1h) h += drawHead(x + r * Math.cos(a1 - 0.2 * Math.sign(a1 - a0)), y - r * Math.sin(a1 - 0.2 * Math.sign(a1 - a0)), x + r * Math.cos(a1), y - r * Math.sin(a1), hs, st);
    const m = (a0 + a1) / 2, rr = r + n(el.lgap, 12); h += drawLabel(el, x + rr * Math.cos(m), y - rr * Math.sin(m) + 5, ctx);
  } else if (t === 'axes'){
    const {x, y, w, h:hh} = drawBox(el), ox = x + w * drawNum(el.ox, 0), oy = y + hh * (1 - drawNum(el.oy, 0)), tk = Math.round(n(el.ticks, 0));
    if (el.grid && tk > 0) for (let i = 1; i <= tk; i++){ const gx = x + w * i / tk, gy = y + hh - hh * i / tk; h += `<line x1="${DR(gx)}" y1="${y}" x2="${DR(gx)}" y2="${y + hh}" stroke="#cbd5e1" stroke-width="1"/><line x1="${x}" y1="${DR(gy)}" x2="${x + w}" y2="${DR(gy)}" stroke="#cbd5e1" stroke-width="1"/>`; }
    h += `<line x1="${x}" y1="${DR(oy)}" x2="${x + w - hs * 0.8}" y2="${DR(oy)}" ${S}/>${drawHead(x, oy, x + w, oy, hs, st)}<line x1="${DR(ox)}" y1="${y + hh}" x2="${DR(ox)}" y2="${y + hs * 0.8}" ${S}/>${drawHead(ox, y + hh, ox, y, hs, st)}`;
    if (tk > 0 && !el.grid) for (let i = 1; i < tk; i++){ const gx = x + w * i / tk, gy = y + hh - hh * i / tk; h += `<line x1="${DR(gx)}" y1="${DR(oy - 4)}" x2="${DR(gx)}" y2="${DR(oy + 4)}" stroke="${esc(st)}" stroke-width="1"/><line x1="${DR(ox - 4)}" y1="${DR(gy)}" x2="${DR(ox + 4)}" y2="${DR(gy)}" stroke="${esc(st)}" stroke-width="1"/>`; }
    if (el.xl) h += drawLabel({label:el.xl, lfs:el.lfs || 14, lcolor:el.lcolor || st}, x + w - 2, oy + 20, ctx, 'end');
    if (el.yl) h += drawLabel({label:el.yl, lfs:el.lfs || 14, lcolor:el.lcolor || st}, ox + 8, y + 12, ctx, 'start');
  } else if (t === 'wave'){
    const x = n(el.x, 0), y = n(el.y, 0), w = n(el.w, 240), amp = drawExpr(el.ampExpr, ctx, null) ?? n(el.amp, 30), wl = Math.max(4, drawV(el, 'wl', ctx, 120) * (el.wlExpr ? n(el.wscale, 1) : 1)), ph = n(el.phase, 0) * Math.PI / 180;
    let d = ''; const N = Math.max(24, Math.round(w / 3));
    for (let i = 0; i <= N; i++){ const xx = x + w * i / N, yy = el.kind === 'square' ? y - amp * Math.sign(Math.sin(2 * Math.PI * (xx - x) / wl + ph) || 1) : el.kind === 'triangle' ? y - amp * 2 / Math.PI * Math.asin(Math.sin(2 * Math.PI * (xx - x) / wl + ph)) : y - amp * Math.sin(2 * Math.PI * (xx - x) / wl + ph); d += (i ? ' L' : 'M') + DR(xx) + ',' + DR(yy); }
    if (el.axis !== false) h += `<line x1="${x}" y1="${y}" x2="${x + w}" y2="${y}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="4 4"/>`;
    h += `<path d="${d}" fill="none" ${S}/>`;
  } else if (t === 'lens'){
    const x = n(el.x, 0), y = n(el.y, 0), hh = n(el.h, 120), w = hh * 0.1, cc = el.kind === 'diverging';
    h += cc ? `<path d="M${DR(x - w)},${DR(y - hh / 2)} L${DR(x + w)},${DR(y - hh / 2)} Q${DR(x + w * 0.1)},${y} ${DR(x + w)},${DR(y + hh / 2)} L${DR(x - w)},${DR(y + hh / 2)} Q${DR(x - w * 0.1)},${y} ${DR(x - w)},${DR(y - hh / 2)} Z" fill="${esc(el.fill || '#dbeafe')}" ${S}/>`
      : `<path d="M${x},${DR(y - hh / 2)} Q${DR(x + w * 2)},${y} ${x},${DR(y + hh / 2)} Q${DR(x - w * 2)},${y} ${x},${DR(y - hh / 2)} Z" fill="${esc(el.fill || '#dbeafe')}" ${S}/>`;
    if (el.axis !== false){ const ext = n(el.axisLen, 150); h += `<line x1="${x - ext}" y1="${y}" x2="${x + ext}" y2="${y}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="6 4"/>`; }
    const f = drawExpr(el.fExpr, ctx, null) ?? n(el.f, 0), sc = n(el.scale, 1);
    if (f) [-1, 1].forEach(s => { const fx = x + s * f * sc; h += `<circle cx="${DR(fx)}" cy="${y}" r="3" fill="${esc(st)}"/><text x="${DR(fx)}" y="${y + 18}" text-anchor="middle" font-size="13" fill="${esc(st)}">F</text>`; });
    h += drawLabel(el, x, y - hh / 2 - 8, ctx);
  } else if (t === 'image' && el.src){
    const {x, y, w, h:hh} = drawBox(el);
    h += `<image href="${esc(el.src)}" x="${x}" y="${y}" width="${w}" height="${hh}" preserveAspectRatio="${el.fit === 'stretch' ? 'none' : 'xMidYMid meet'}"/>`;
  }
  return h;
}
function drawElWrap(el, ctx){
  const inner = drawElSVG(el, ctx); if (!inner) return '';
  const rot = drawNum(el.rot, 0), op = drawNum(el.op, 1);
  let tr = '';
  if (rot && !DRAW_TWO.includes(el.t) && el.t !== 'vector'){ const b = drawBox(el); tr = ` transform="rotate(${-rot} ${DR(b.x + b.w / 2)} ${DR(b.y + b.h / 2)})"`; }
  return `<g${ctx && ctx.edit ? ` data-eid="${esc(el.id)}"` : ''}${tr}${op < 1 ? ` opacity="${op}"` : ''}>${inner}</g>`;
}

// A number that may follow the question: el[k + 'Expr'] wins when it evaluates
function drawV(el, k, ctx, fb){ const v = drawExpr(el[k + 'Expr'], ctx, null); return v != null ? v : drawNum(el[k], fb); }
// Parts can be limited to some class levels (el.levels), e.g. numbers for Regular and symbols for AP
function drawLvlOk(e, ctx){ return !(ctx && ctx.level && Array.isArray(e.levels) && e.levels.length && typeof levelHas === 'function' && !levelHas(e.levels, ctx.level)); }
// A plain-language description for screen readers, built from the parts
const DRAW_SAY = {meas:'measuring tool', rect:'block', ellipse:'circle', cart:'cart', line:'line', vector:'arrow', text:'text', poly:'shape', pen:'freehand line', dot:'dot', image:'picture', optics:'ray diagram', field:'field lines', traj:'projectile path', axes:'axes', ground:'surface', incline:'ramp', pulley:'pulley', rope:'rope', spring:'spring', arc:'angle mark', dim:'length marker', battery:'battery', resistor:'resistor', capacitor:'capacitor', switch:'switch', bulb:'light bulb', meter:'meter', ac:'AC source', diode:'diode', gnd:'ground symbol', charge:'charge', wave:'wave', lens:'lens', mirror:'mirror', magnet:'bar magnet', bfield:'magnetic field', wire:'wire with current'};
function drawPlain(src, ctx){
  return String(src ?? '').replace(/\{=?([^}:]+)(?::\d+)?\}/g, (m, k) => { const v = drawExpr(k, ctx, null); return v != null ? String(+v.toPrecision(3)) : k.trim(); })
    .replace(/_\{([^}]*)\}|_(\w)/g, (m, a, b) => ' sub ' + (a || b)).replace(/\^\{([^}]*)\}|\^(\w)/g, (m, a, b) => ' to the ' + (a || b)).replace(/\s+/g, ' ').trim();
}
function drawDir(deg){ const a = ((deg % 360) + 360) % 360, k = Math.round(a / 45) % 8; return ['right', 'up and to the right', 'up', 'up and to the left', 'left', 'down and to the left', 'down', 'down and to the right'][k]; }
function drawDescribe(d, ctx, mode){
  if (!d) return ''; ctx = ctx || {};
  const els = (d.els || []).filter(e => !e.hidden && !(mode === 'exam' && e.show === 'key') && !(mode === 'key' && e.show === 'exam') && drawLvlOk(e, ctx));
  if (!els.length) return '';
  const bits = [], count = {}, vec = [], words = [];
  els.forEach(e => {
    const t = e.t === 'line' && e.a1 ? 'arrow' : e.t === 'axes' && e.nums ? 'graph' : e.t;
    if (t === 'vector'){ const h = drawVecHead(e, Object.assign({}, ctx, {els:Object.fromEntries((d.els || []).map(x => [x.id, x]))})); const lab = drawPlain(e.label, ctx); vec.push(`${lab ? lab + ' ' : 'an arrow '}pointing ${drawDir(h[3] * 180 / Math.PI)}`); return; }
    if (t === 'text'){ const tx = drawPlain(e.text, ctx); if (tx) words.push(tx); return; }
    if (t === 'incline'){ bits.push(`a ramp at ${drawPlain(e.label ?? 'θ', ctx) === 'θ' ? DR(drawV(e, 'ang', ctx, 30)) + ' degrees' : drawPlain(e.label, ctx)}`); return; }
    if (t === 'traj'){ const v = drawV(e, 'v', ctx, 14), a = drawV(e, 'ang', ctx, 50); bits.push(`a projectile launched at ${DR(v)} m/s and ${DR(a)} degrees`); return; }
    if (t === 'optics'){ bits.push(`a ray diagram for a ${({lens:'converging lens', dlens:'diverging lens', cmirror:'concave mirror', vmirror:'convex mirror'})[e.kind || 'lens']}`); return; }
    if (t === 'graph'){ bits.push(`a graph of ${drawPlain(e.yl, ctx) || 'y'} against ${drawPlain(e.xl, ctx) || 'x'}`); return; }
    if (t === 'charge'){ const k = e.sign === '-' ? 'negative charge' : 'positive charge'; count[k] = (count[k] || 0) + 1; return; }
    const nm = DRAW_SAY[t] || t, lab = drawPlain(e.label, ctx);
    if (lab && !['incline', 'arc'].includes(t)) words.push(`${nm} labeled ${lab}`);
    else count[nm] = (count[nm] || 0) + 1;
  });
  Object.entries(count).forEach(([k, n]) => { if (k === 'line' && els.length > 3) return; bits.push(n === 1 ? (/^[aeiou]/.test(k) ? 'an ' : 'a ') + k : `${n} ${k === 'switch' ? 'switches' : k + 's'}`); });
  words.forEach(w => bits.push(/labeled/.test(w) ? (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w : `the text “${w}”`));
  let out = `${d.name || 'Diagram'}: ` + (bits.length ? bits.slice(0, 10).join(', ') : 'a diagram');
  if (vec.length) out += `. ${vec.length === 1 ? 'One force' : vec.length + ' arrows'}: ${vec.join('; ')}`;
  return out + '.';
}
// Whole drawing; mode 'exam' leaves out elements marked for the key only, and the reverse
var DRAW_CTX = null; // context for bounds of chained vectors
// A picture mirrored left to right for a flipped question: the shapes flip, the words still read normally
function drawFlipSVG(svg){
  const s = String(svg || ''), m = s.match(/^<svg\b[^>]*>/); if (!m || !/<\/svg>\s*$/.test(s)) return s;
  const vb = (m[0].match(/viewBox="([^"]+)"/) || [])[1]; let X0 = 0, W = 0;
  if (vb){ const n = vb.trim().split(/[\s,]+/).map(Number); X0 = n[0] || 0; W = n[2] || 0; } else { W = +((m[0].match(/\swidth="([\d.]+)"/) || [])[1] || 0); }
  if (!W) return s;
  let body = s.slice(m[0].length, s.lastIndexOf('</svg>'));
  body = body.replace(/<text\b([^>]*)>/g, (t, at) => {
    const x = +((at.match(/\sx="(-?[\d.]+)/) || [])[1] || 0), tr = (at.match(/\stransform="([^"]*)"/) || [])[1] || '';
    let a = at.replace(/\stransform="[^"]*"/, '');
    const an = (a.match(/\stext-anchor="([^"]*)"/) || [])[1] || 'start', na = an === 'start' ? 'end' : an === 'end' ? 'start' : an;
    a = /\stext-anchor=/.test(a) ? a.replace(/\stext-anchor="[^"]*"/, ` text-anchor="${na}"`) : a + ` text-anchor="${na}"`;
    return `<text${a} transform="matrix(-1 0 0 1 ${DR(2 * x)} 0)${tr ? ' ' + tr : ''}">`;
  });
  return `${m[0]}<g transform="matrix(-1 0 0 1 ${DR(2 * X0 + W)} 0)">${body}</g></svg>`;
}
// Masses hanging from a pulley that overlap side to side (an Atwood machine drawn with blocks too wide): narrow each about its own
// center, so its rope still meets it, until there is a clear gap. Only for drawings with a pulley; the saved drawing is not changed.
// Frame each diagram on the page around what is actually drawn, so a small picture in a big canvas shows and prints bigger.
// Measured in the page (labels included), so nothing is cut off. Zooms at most 1.5×, and keeps the shape wider than tall.
// Frames each diagram around what is drawn. Every drawing is measured first and changed after, so the page is laid out once
// (a change between two measurements made the browser lay the whole test out again for each diagram), and the answer for a
// drawing is remembered, so redrawing the same test (another version, the key) doesn't measure it again.
const DT_MEMO = new Map();
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => DT_MEMO.clear()); // labels measure differently once a font is in
function drawTighten(root){
  const todo = (root ? [...root.querySelectorAll('.q-img .svgwrap > svg')] : []).filter(svg => !svg.dataset.tight).map(svg => {
    svg.dataset.tight = '1'; const vb0 = svg.getAttribute('viewBox') || ''; svg.dataset.vb0 = vb0;
    return {svg, key:vb0 + '|' + (svg.getAttribute('width') || '') + '|' + svg.innerHTML};
  });
  const plan = todo.map(t => { let r = DT_MEMO.get(t.key); if (!r){ r = drawTightPlan(t.svg); if (DT_MEMO.size > 400) DT_MEMO.clear(); DT_MEMO.set(t.key, r); } return r; });
  todo.forEach((t, i) => { const r = plan[i], svg = t.svg; if (!r) return;
    const kids = [...svg.children]; r.clear.forEach(j => kids[j] && kids[j].setAttribute('fill', 'none')); // a white background: see-through, so only the drawing shows
    if (r.vb){ svg.setAttribute('viewBox', r.vb); if (r.h) svg.setAttribute('height', r.h); } });
}
function drawTightPlan(svg){
  const out = {clear:[], vb:'', h:''};
  const vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number); if (vb.length !== 4 || vb.some(v => !isFinite(v)) || !(vb[2] > 0) || !(vb[3] > 0)) return out;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  [...svg.children].forEach((c, j) => { if (/^(defs|title|desc|style)$/i.test(c.tagName)) return; let b; try { b = c.getBBox(); } catch { return; }
    if (!(b.width || b.height)) return; if (c.tagName.toLowerCase() === 'rect' && b.width >= vb[2] - 1 && b.height >= vb[3] - 1){ if (/^(#fff(fff)?|white)$/i.test(String(c.getAttribute('fill') || '').trim())) out.clear.push(j); return; }
    x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); });
  if (!isFinite(x0)) return out;
  const pad = Math.max(8, 0.05 * Math.max(x1 - x0, y1 - y0)); x0 = Math.max(vb[0], x0 - pad); y0 = Math.max(vb[1], y0 - pad); x1 = Math.min(vb[0] + vb[2], x1 + pad); y1 = Math.min(vb[1] + vb[3], y1 + pad);
  let w = Math.max(x1 - x0, vb[2] / 1.5), h = Math.max(y1 - y0, vb[3] / 1.5);
  if (h > w * 0.8) w = h / 0.8; if (w > h * 2.6) h = w / 2.6; w = Math.min(w, vb[2]); h = Math.min(h, vb[3]);
  if (w * h > vb[2] * vb[3] * 0.8) return out; // already well framed
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, X = Math.min(Math.max(cx - w / 2, vb[0]), vb[0] + vb[2] - w), Y = Math.min(Math.max(cy - h / 2, vb[1]), vb[1] + vb[3] - h);
  out.vb = [X, Y, w, h].map(v => Math.round(v * 10) / 10).join(' ');
  const sw = svg.getAttribute('width'), sh = svg.getAttribute('height'); if (sw && sh && +sw && +sh) out.h = String(Math.round(+sw * h / w));
  return out;
}
function drawUnstack(els){ return drawSideBySide(drawUnstackBlocks(els)); }
// Two forces from the same point in the same direction would be drawn on top of each other: put them side by side
function drawSideBySide(els){
  const vs = els.filter(e => e.t === 'vector' && !e.from && !e.to && !e.noSpread);
  if (vs.length < 2) return els;
  const groups = new Map();
  vs.forEach(e => { let h; try { h = drawVecHead(e, DRAW_CTX); } catch { return; } if (!(h[2] > 0.5)) return;
    const k = Math.round(h[4]) + ',' + Math.round(h[5]) + ',' + Math.round(((h[3] * 180 / Math.PI) % 360 + 360) % 360 / 3); (groups.get(k) || groups.set(k, []).get(k)).push([e, h]); });
  const moved = new Map();
  groups.forEach(g => { if (g.length < 2) return; const A = g[0][1][3], px = -Math.sin(A), py = -Math.cos(A); // perpendicular to the arrows, on screen
    g.forEach(([e, h], i) => { const off = (i - (g.length - 1) / 2) * (drawNum(e.sw, 2.5) * 2 + 9); moved.set(e, Object.assign({}, e, {x:h[4] + px * off, y:h[5] + py * off})); }); });
  return moved.size ? els.map(e => moved.get(e) || e) : els;
}
function drawUnstackBlocks(els){
  if (!els.some(e => e.t === 'pulley')) return els;
  const num = v => typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && isFinite(+v));
  const out = els.map(e => e.t === 'rect' && !e.rot && String(e.label ?? '').trim() && ['x', 'y', 'w', 'h'].every(k => num(e[k])) ? Object.assign({}, e, {x:+e.x, y:+e.y, w:+e.w, h:+e.h}) : e);
  const bl = out.filter((e, i) => e !== els[i]);
  for (let i = 0; i < bl.length; i++) for (let j = i + 1; j < bl.length; j++){
    let a = bl[i], b = bl[j]; if (a.x + a.w / 2 > b.x + b.w / 2){ const t = a; a = b; b = t; }
    const ca = a.x + a.w / 2, cb = b.x + b.w / 2, gapNeed = 8;
    const xo = a.x + a.w - b.x, yo = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (xo <= -gapNeed || yo <= 0 || cb - ca < 20) continue;
    const half = (cb - ca - gapNeed) / 2; // the widest each can be
    [a, b].forEach(e => { const c = e.x + e.w / 2; if (e.w / 2 > half){ e.w = 2 * half; e.x = c - half; } });
  }
  return out;
}
function drawingSVG(d, ctx, mode){
  if (!d) return '';
  const onPaper = !!ctx && !ctx.edit; // a question on the test (not the editor, not an export): a white background is left off
  const map = {}; (d.els || []).forEach(e => { map[e.id] = e; }); ctx = Object.assign({}, ctx || {}, {els:map, mode:mode || (ctx && ctx.mode) || ''}); DRAW_CTX = ctx;
  let W = drawNum(d.w, 400), H = drawNum(d.h, 260), X0 = 0, Y0 = 0;
  const els = drawUnstack((d.els || []).filter(e => !e.hidden && !(mode === 'exam' && e.show === 'key') && !(mode === 'key' && e.show === 'exam') && drawLvlOk(e, ctx)));
  if (d.fit && els.length){ // shrink-wrap around what is drawn, so numbers that change the size still fit
    const bs = (d.els || []).filter(e => !e.hidden).map(drawBox), pad = drawNum(d.pad, 46);
    X0 = Math.floor(Math.min(...bs.map(b => b.x)) - pad); Y0 = Math.floor(Math.min(...bs.map(b => b.y)) - pad);
    W = Math.ceil(Math.max(...bs.map(b => b.x + b.w)) + pad) - X0; H = Math.ceil(Math.max(...bs.map(b => b.y + b.h)) + pad) - Y0; }
  return `<svg viewBox="${X0} ${Y0} ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="${esc(d.font || 'Georgia,serif')}"${ctx && ctx.edit ? '' : ` role="img" aria-label="${esc(d.alt || drawDescribe(d, ctx, mode) || d.name || 'Diagram')}"`}>${d.bg && d.bg !== 'none' && !(onPaper && /^(#fff(fff)?|white)$/i.test(String(d.bg).trim())) ? `<rect x="${X0}" y="${Y0}" width="${W}" height="${H}" fill="${esc(d.bg)}"/>` : ''}${els.map(e => drawElWrap(e, ctx)).join('')}</svg>`;
}
/* ---------- Physics generators: ray diagrams, field lines, projectile paths, magnetism and more ----------
   Each one computes real physics from its settings (or a question's numbers), so every test version gets an accurate picture. */
const DRAW_RAY_COLORS = ['#e11d48', '#0071e3', '#059669'];
const drawFmt = v => { if (!isFinite(v)) return '∞'; const a = Math.abs(v); return String(+(a >= 1000 || a < 0.01 && a > 0 ? v.toPrecision(3) : (+v.toPrecision(3)).toFixed(Math.max(0, 2 - Math.floor(Math.log10(a || 1)))))).replace(/\.0+$/, '').replace('-', '−'); };
function drawPolyD(pts){ return pts.map((p, i) => (i ? 'L' : 'M') + DR(p[0]) + ',' + DR(p[1])).join(''); }
function drawMidHead(a, b, sz, color, at = 0.5){ // arrowhead partway along a segment, pointing from a to b
  const x = a[0] + (b[0] - a[0]) * at, y = a[1] + (b[1] - a[1]) * at, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return drawHead(x - (b[0] - a[0]) / L, y - (b[1] - a[1]) / L, x + (b[0] - a[0]) / L * sz * 0.5, y + (b[1] - a[1]) / L * sz * 0.5, sz, color);
}
function drawPathHead(pts, frac, sz, color){ // arrowhead at a fraction of a polyline's length
  if (pts.length < 2) return ''; let L = 0; const seg = []; for (let i = 1; i < pts.length; i++){ const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l; }
  let want = L * frac; for (let i = 0; i < seg.length; i++){ if (want <= seg[i] || i === seg.length - 1){ const a = pts[i], b = pts[i + 1], f = seg[i] ? Math.min(1, want / seg[i]) : 0; return drawMidHead(a, b, sz, color, f); } want -= seg[i]; }
  return '';
}
// Ray along a direction until it leaves a box
function drawToBox(p, d, b){
  let t = Infinity; const [x, y] = p, [dx, dy] = d;
  if (dx > 1e-9) t = Math.min(t, (b.x + b.w - x) / dx); else if (dx < -1e-9) t = Math.min(t, (b.x - x) / dx);
  if (dy > 1e-9) t = Math.min(t, (b.y + b.h - y) / dy); else if (dy < -1e-9) t = Math.min(t, (b.y - y) / dy);
  if (!isFinite(t) || t < 0) t = 0; return [x + dx * t, y + dy * t];
}

/* Ray diagram: thin lens or spherical mirror. Object on the left; the three principal rays go through the image point. */
function drawOptics(el, ctx){
  const n = drawNum, x0 = n(el.x, 0), y0 = n(el.y, 0), sc = Math.abs(n(el.scale, 1)) || 1;
  const kind = el.kind || 'lens', mirror = kind === 'cmirror' || kind === 'vmirror', diverge = kind === 'dlens' || kind === 'vmirror';
  const fAbs = Math.max(1, Math.abs(drawExpr(el.fExpr, ctx, null) ?? n(el.f, 50)) * sc), f = diverge ? -fAbs : fAbs;
  const dO = Math.max(2, Math.abs(drawExpr(el.odExpr, ctx, null) ?? n(el.od, 120)) * sc);
  const hO = (drawExpr(el.ohExpr, ctx, null) ?? n(el.oh, 40)) * sc || 40;
  const H = Math.max(30, n(el.h, 140));
  const inf = Math.abs(dO - f) < 1e-6 * fAbs;
  const dI = inf ? Infinity : f * dO / (dO - f), m = inf ? NaN : -dI / dO, hI = inf ? NaN : m * hO, real = !inf && dI > 0;
  const ox = x0 - dO, oy = y0 - hO, ix = inf ? NaN : mirror ? x0 - dI : x0 + dI, iy = inf ? NaN : y0 - hI;
  const far = v => isFinite(v) && Math.abs(v) < 4000;
  const left = Math.max(n(el.w, 190), dO + 36, mirror && real && far(dI) ? dI + 36 : 0, !mirror && !real && far(dI) ? -dI + 36 : 0, mirror ? 2 * fAbs + 24 : 2 * fAbs + 24);
  const right = mirror ? Math.max(40, diverge ? 2 * fAbs + 24 : 40, !real && far(dI) ? -dI + 36 : 0) : Math.max(n(el.w, 190), real && far(dI) ? dI + 36 : 0, 2 * fAbs + 24);
  const infoW = el.info ? 345 : 0; let rightR = right; if (Math.min(2400, left) + rightR < infoW) rightR = infoW - Math.min(2400, left);
  const vh = Math.max(H / 2 + 22, Math.abs(hO) + 30, far(hI) ? Math.min(900, Math.abs(hI) + 30) : 0, n(el.vh, 0));
  const box = {x:DR(x0 - Math.min(2400, left)), y:DR(y0 - vh), w:DR(Math.min(2400, left) + Math.min(2400, rightR)), h:DR(2 * vh)};
  const sag = Math.min(12, H * 0.07), surf = yy => mirror ? x0 + (diverge ? 1 : -1) * sag * Math.min(1, ((yy - y0) / (H / 2)) ** 2) : x0;
  const P = [ox, oy], I = [ix, iy], out = (Hp) => {
    if (inf){ const d = mirror ? [-(x0 - ox), y0 - oy] : [x0 - ox, y0 - oy]; return d; }
    return real ? [I[0] - Hp[0], I[1] - Hp[1]] : [Hp[0] - I[0], Hp[1] - I[1]];
  };
  const rays = [], fx = x0 - f, want = new Set(String(el.rays ?? '123').split('').filter(c => '123'.includes(c)));
  const addRay = (k, hy, pre) => {
    const Hp = [surf(hy), hy], d = out(Hp), L = Math.hypot(d[0], d[1]); if (!(L > 1e-9)) return;
    const u = [d[0] / L, d[1] / L], E = drawToBox(Hp, u, box);
    rays.push({k, pre, inc:[P, Hp], out:[Hp, E], back:!inf && !real ? [Hp, I] : null, miss:Math.abs(hy - y0) > H / 2});
  };
  if (want.has('1')) addRay(1, oy);
  if (want.has('2')) addRay(2, y0);
  if (want.has('3') && Math.abs(fx - ox) > 1e-6){ const hy = oy + (y0 - oy) * (x0 - ox) / (fx - ox); if (Math.abs(hy - y0) < vh * 1.4) addRay(3, hy, fx < ox ? [[fx, y0], P] : null); }
  return {box, x0, y0, H, sc, mirror, diverge, f, fAbs, dO, hO, dI, hI, m, real, inf, ox, oy, ix, iy, rays, surf, sag, kind};
}
function drawOpticsSVG(el, ctx){
  const G = drawOptics(el, ctx), n = drawNum, st = el.stroke || DRAW_INK, sw = n(el.sw, 2), {x0, y0, H, box} = G;
  const keyOnly = el.keyRays && ctx && ctx.mode === 'exam', rc = k => el.rayColor ? el.rayColor : DRAW_RAY_COLORS[(k - 1) % 3], rsw = n(el.rsw, 1.6);
  let h = `<line x1="${box.x}" y1="${y0}" x2="${DR(box.x + box.w)}" y2="${y0}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="6 4"/>`;
  // lens or mirror
  const w = H * 0.1, top = y0 - H / 2, bot = y0 + H / 2;
  if (!G.mirror){
    h += G.diverge ? `<path d="M${DR(x0 - w)},${DR(top)} L${DR(x0 + w)},${DR(top)} Q${DR(x0 + w * 0.15)},${y0} ${DR(x0 + w)},${DR(bot)} L${DR(x0 - w)},${DR(bot)} Q${DR(x0 - w * 0.15)},${y0} ${DR(x0 - w)},${DR(top)} Z" fill="${esc(el.fill || '#dbeafe')}" fill-opacity=".75" stroke="${esc(st)}" stroke-width="${Math.max(1, sw - 0.5)}"/>`
      : `<path d="M${x0},${DR(top)} Q${DR(x0 + w * 2)},${y0} ${x0},${DR(bot)} Q${DR(x0 - w * 2)},${y0} ${x0},${DR(top)} Z" fill="${esc(el.fill || '#dbeafe')}" fill-opacity=".75" stroke="${esc(st)}" stroke-width="${Math.max(1, sw - 0.5)}"/>`;
  } else {
    const pts = []; for (let i = 0; i <= 24; i++){ const yy = top + H * i / 24; pts.push([G.surf(yy), yy]); }
    h += `<path d="${drawPolyD(pts)}" fill="none" stroke="${esc(st)}" stroke-width="${sw + 0.6}" stroke-linecap="round"/>`;
    for (let i = 1; i < 24; i += 2){ const [px, py] = pts[i]; h += `<line x1="${DR(px + 1)}" y1="${DR(py)}" x2="${DR(px + 9)}" y2="${DR(py - 7)}" stroke="${esc(st)}" stroke-width="1"/>`; }
  }
  // focal points: F and 2F on both sides of a lens; F and C on the mirror's focal side
  if (el.marks !== false){
    const mk = (x, t) => `<circle cx="${DR(x)}" cy="${y0}" r="3" fill="${esc(st)}"/><text x="${DR(x)}" y="${y0 + 17}" text-anchor="middle" font-size="12.5" font-style="italic" fill="${esc(st)}">${t}</text>`;
    if (!G.mirror) [-1, 1].forEach(s => { h += mk(x0 + s * G.fAbs, 'F') + mk(x0 + s * 2 * G.fAbs, '2F'); });
    else { h += mk(x0 - G.f, 'F') + mk(x0 - 2 * G.f, 'C'); }
  }
  if (Math.max(...G.rays.map(r => r.miss ? 1 : 0), 0) && !keyOnly) h += `<line x1="${x0}" y1="${DR(Math.min(...G.rays.map(r => r.inc[1][1]), top))}" x2="${x0}" y2="${DR(Math.max(...G.rays.map(r => r.inc[1][1]), bot))}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="3 3"/>`;
  // object
  const oc = el.ocolor || '#dc2626', ol = el.olabel ?? 'Object';
  h += `<line x1="${DR(G.ox)}" y1="${y0}" x2="${DR(G.ox)}" y2="${DR(G.oy + (G.hO > 0 ? 7 : -7))}" stroke="${esc(oc)}" stroke-width="${sw + 0.5}" stroke-linecap="round"/>${drawHead(G.ox, y0, G.ox, G.oy, 11, oc)}`;
  if (String(ol).trim()) h += drawLabel({label:ol, lfs:n(el.lfs, 13), lcolor:oc}, G.ox, G.hO > 0 ? G.oy - 8 : G.oy + 18, ctx);
  if (!keyOnly){
    G.rays.forEach(r => { const c = rc(r.k);
      if (r.pre) h += `<line x1="${DR(r.pre[0][0])}" y1="${DR(r.pre[0][1])}" x2="${DR(r.pre[1][0])}" y2="${DR(r.pre[1][1])}" stroke="${c}" stroke-width="${rsw}" stroke-dasharray="4 4" opacity=".8"/>`;
      h += `<path d="${drawPolyD([r.inc[0], r.inc[1], r.out[1]])}" fill="none" stroke="${c}" stroke-width="${rsw}" stroke-linejoin="round"/>${drawMidHead(r.inc[0], r.inc[1], 8, c)}${Math.hypot(r.out[1][0] - r.out[0][0], r.out[1][1] - r.out[0][1]) > 24 ? drawMidHead(r.out[0], r.out[1], 8, c, 0.45) : ''}`;
      if (r.back) h += `<line x1="${DR(r.back[0][0])}" y1="${DR(r.back[0][1])}" x2="${DR(r.back[1][0])}" y2="${DR(r.back[1][1])}" stroke="${c}" stroke-width="${Math.max(1, rsw - 0.4)}" stroke-dasharray="5 4" opacity=".85"/>`; });
    // image
    if (!G.inf && el.image !== false && Math.abs(G.ix - x0) < 3000 && Math.abs(G.iy - y0) < 3000){
      const ic = el.icolor || '#7c3aed', il = el.ilabel ?? 'Image', dash = G.real ? '' : ' stroke-dasharray="6 4"', down = G.iy > y0;
      h += `<line x1="${DR(G.ix)}" y1="${y0}" x2="${DR(G.ix)}" y2="${DR(G.iy + (down ? -7 : 7))}" stroke="${esc(ic)}" stroke-width="${sw + 0.5}" stroke-linecap="round"${dash}/>${drawHead(G.ix, y0, G.ix, G.iy, 11, ic)}`;
      if (String(il).trim()) h += drawLabel({label:il, lfs:n(el.lfs, 13), lcolor:ic}, G.ix, down ? G.iy + 18 : G.iy - 8, ctx);
    }
    if (el.info){
      const u = el.unit ? ' ' + el.unit : '', s = G.sc;
      const txt = G.inf ? 'The object is at the focal point: no image forms (the rays leave parallel).' : `Image: ${G.real ? 'real' : 'virtual'}, ${G.m < 0 ? 'inverted' : 'upright'}, ${Math.abs(G.m) > 1.005 ? 'larger' : Math.abs(G.m) < 0.995 ? 'smaller' : 'same size'} · d_i = ${drawFmt(G.dI / s)}${u} · m = ${drawFmt(G.m)}`;
      h += `<text x="${DR(box.x + 4)}" y="${DR(box.y + box.h - 6)}" font-size="12.5" fill="#475569">${drawTextSpans(txt, null, DR(box.x + 4), 12.5)}</text>`;
    }
  }
  return h + drawLabel(el, x0, top - 9, ctx);
}

/* Electric field lines from the charges in the same drawing (or a uniform field between plates) */
const DRAW_FIELD_CACHE = new Map();
function drawFieldLines(el, ctx){
  const n = drawNum, bx = n(el.x, 0), by = n(el.y, 0), bw = Math.max(10, n(el.w, 300)), bh = Math.max(10, n(el.h, 200));
  if (el.kind === 'uniform'){
    const gap = Math.max(10, n(el.gap, 30)), dir = el.dir || 'right', horiz = dir === 'right' || dir === 'left', lines = [];
    if (horiz) for (let y = by + (bh % gap) / 2 + gap / 2; y < by + bh; y += gap) lines.push(dir === 'right' ? [[bx, y], [bx + bw, y]] : [[bx + bw, y], [bx, y]]);
    else for (let x = bx + (bw % gap) / 2 + gap / 2; x < bx + bw; x += gap) lines.push(dir === 'down' ? [[x, by], [x, by + bh]] : [[x, by + bh], [x, by]]);
    return {lines, uniform:true};
  }
  const qs = Object.values((ctx && ctx.els) || {}).filter(c => c.t === 'charge' && !c.hidden).map(c => ({x:n(c.x, 0), y:n(c.y, 0), r:Math.max(3, n(c.r, 16)), q:(c.sign === '-' ? -1 : 1) * Math.abs(drawExpr(c.qExpr, ctx, null) ?? n(c.q, 1))})).filter(c => c.q);
  const per = Math.max(2, Math.min(24, Math.round(n(el.n, 8))));
  const key = JSON.stringify([bx, by, bw, bh, per, qs]);
  if (DRAW_FIELD_CACHE.has(key)) return DRAW_FIELD_CACHE.get(key);
  const E = (x, y) => { let ex = 0, ey = 0; for (const c of qs){ const dx = x - c.x, dy = y - c.y, r2 = dx * dx + dy * dy || 1e-9, k = c.q / (r2 * Math.sqrt(r2)); ex += k * dx; ey += k * dy; } return [ex, ey]; };
  const inside = (x, y) => x >= bx && x <= bx + bw && y >= by && y <= by + bh;
  const ds = 2.4, lines = [], arrive = qs.map(() => []);
  const trace = (src, ang, sign) => {
    const c = qs[src]; let x = c.x + (c.r + 0.8) * Math.cos(ang), y = c.y + (c.r + 0.8) * Math.sin(ang); const pts = [[x, y]]; let end = -1;
    for (let i = 0; i < 2200; i++){
      let [ex, ey] = E(x, y), m = Math.hypot(ex, ey); if (m < 1e-14) break;
      const mx = x + sign * ex / m * ds / 2, my = y + sign * ey / m * ds / 2; [ex, ey] = E(mx, my); m = Math.hypot(ex, ey); if (m < 1e-14) break;
      x += sign * ex / m * ds; y += sign * ey / m * ds;
      if (!inside(x, y)){ x = Math.min(bx + bw, Math.max(bx, x)); y = Math.min(by + bh, Math.max(by, y)); pts.push([x, y]); break; }
      let hit = -1; for (let j = 0; j < qs.length; j++){ if (j !== src && Math.hypot(x - qs[j].x, y - qs[j].y) < qs[j].r + 0.5){ hit = j; break; } }
      if (hit >= 0){ const q = qs[hit], a = Math.atan2(y - q.y, x - q.x); pts.push([q.x + q.r * Math.cos(a), q.y + q.r * Math.sin(a)]); end = hit; arrive[hit].push(a); break; }
      if (i % 3 === 2){ const l = pts[pts.length - 1]; if (Math.hypot(x - l[0], y - l[1]) < ds * 0.6) break; pts.push([x, y]); }
    }
    if (pts.length > 1 && (pts[pts.length - 1][0] !== x || pts[pts.length - 1][1] !== y) && end < 0 && inside(x, y)) pts.push([x, y]);
    return {pts:sign > 0 ? pts : pts.reverse(), end};
  };
  const pos = qs.map((c, i) => i).filter(i => qs[i].q > 0), neg = qs.map((c, i) => i).filter(i => qs[i].q < 0);
  const offsetFor = i => { const c = qs[i], others = qs.filter((o, j) => j !== i && Math.sign(o.q) !== Math.sign(c.q)); if (!others.length){ const any = qs.filter((o, j) => j !== i); if (!any.length) return 0; const o = any.reduce((a, b) => Math.hypot(b.x - c.x, b.y - c.y) < Math.hypot(a.x - c.x, a.y - c.y) ? b : a); return Math.atan2(o.y - c.y, o.x - c.x) + Math.PI / Math.max(2, Math.round(per * Math.abs(c.q))); } const o = others.reduce((a, b) => Math.hypot(b.x - c.x, b.y - c.y) < Math.hypot(a.x - c.x, a.y - c.y) ? b : a); return Math.atan2(o.y - c.y, o.x - c.x); };
  pos.forEach(i => { const N = Math.max(1, Math.round(per * Math.abs(qs[i].q))), off = offsetFor(i); for (let k = 0; k < N; k++){ const L = trace(i, off + 2 * Math.PI * k / N, 1); if (L.pts.length > 2) lines.push(L.pts); } });
  neg.forEach(i => { const N = Math.max(1, Math.round(per * Math.abs(qs[i].q))), need = N - arrive[i].length; if (need <= 0) return;
    const off = pos.length ? 0 : offsetFor(i), have = arrive[i].slice(), cand = Array.from({length:120}, (_, k) => off + 2 * Math.PI * k / 120), angDist = (a, b) => { const d = Math.abs(((a - b) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); return d; };
    const picks = []; if (!have.length) for (let k = 0; k < need; k++) picks.push(off + 2 * Math.PI * k / need);
    else for (let k = 0; k < need; k++){ let best = cand[0], bd = -1; cand.forEach(a => { const dmin = Math.min(...have.concat(picks).map(b => angDist(a, b))); if (dmin > bd){ bd = dmin; best = a; } }); picks.push(best); }
    picks.forEach(a => { const L = trace(i, a, -1); if (L.pts.length > 2) lines.push(L.pts); }); });
  const out = {lines, uniform:false};
  DRAW_FIELD_CACHE.set(key, out); if (DRAW_FIELD_CACHE.size > 60) DRAW_FIELD_CACHE.delete(DRAW_FIELD_CACHE.keys().next().value);
  return out;
}
function drawFieldSVG(el, ctx){
  const F = drawFieldLines(el, ctx), n = drawNum, st = el.stroke || '#64748b', sw = n(el.sw, 1.4);
  let h = '';
  if (F.uniform && el.plates !== false){ const bx = n(el.x, 0), by = n(el.y, 0), bw = n(el.w, 300), bh = n(el.h, 200), dir = el.dir || 'right', P = (a, b, s) => `<line x1="${DR(a[0])}" y1="${DR(a[1])}" x2="${DR(b[0])}" y2="${DR(b[1])}" stroke="${esc(el.pcolor || DRAW_INK)}" stroke-width="4" stroke-linecap="round"/><text x="${DR((a[0] + b[0]) / 2 + s[0])}" y="${DR((a[1] + b[1]) / 2 + s[1] + 5)}" text-anchor="middle" font-size="17" font-weight="700" fill="${esc(el.pcolor || DRAW_INK)}">${s[2]}</text>`;
    if (dir === 'right' || dir === 'left'){ const plus = dir === 'right' ? bx : bx + bw, minus = dir === 'right' ? bx + bw : bx; h += P([plus, by], [plus, by + bh], [dir === 'right' ? -14 : 14, 0, '+']) + P([minus, by], [minus, by + bh], [dir === 'right' ? 14 : -14, 0, '−']); }
    else { const plus = dir === 'down' ? by : by + bh, minus = dir === 'down' ? by + bh : by; h += P([bx, plus], [bx + bw, plus], [0, dir === 'down' ? -14 : 18, '+']) + P([bx, minus], [bx + bw, minus], [0, dir === 'down' ? 18 : -14, '−']); } }
  if (!F.lines.length && ctx && ctx.edit){ const bx = n(el.x, 0), by = n(el.y, 0), bw = n(el.w, 300), bh = n(el.h, 200); h += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="none" stroke="#94a3b8" stroke-dasharray="6 5"/><text x="${DR(bx + bw / 2)}" y="${DR(by + bh / 2)}" text-anchor="middle" font-size="13" fill="#64748b">Add + and − charges: field lines appear here</text>`; }
  F.lines.forEach(L => { h += `<path d="${drawPolyD(L)}" fill="none" stroke="${esc(st)}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${el.dash ? ` stroke-dasharray="${esc(el.dash)}"` : ''}/>`; if (el.arrows !== false) h += drawPathHead(L, F.uniform ? 0.5 : 0.42, 7 + sw * 1.5, st); });
  return h + drawLabel(el, n(el.x, 0) + n(el.w, 300) - 10, n(el.y, 0) + 18, ctx, 'end');
}

/* Projectile path from launch speed, angle and height. Motion-map dots, velocity arrows and components optional. */
function drawTraj(el, ctx){
  const n = drawNum, x0 = n(el.x, 0), y0 = n(el.y, 0), sc = Math.abs(n(el.scale, 12)) || 12;
  const v = Math.max(0, drawExpr(el.vExpr, ctx, null) ?? n(el.v, 14)), A = (drawExpr(el.angExpr, ctx, null) ?? n(el.ang, 50)) * Math.PI / 180;
  const g = Math.max(0.01, Math.abs(drawExpr(el.gExpr, ctx, null) ?? n(el.g, 9.8))), hm = drawExpr(el.hExpr, ctx, null) ?? n(el.hgt, 0);
  const vx = v * Math.cos(A), vy = v * Math.sin(A), disc = vy * vy + 2 * g * hm, T = disc > 0 ? Math.max(0, (vy + Math.sqrt(disc)) / g) : 0;
  const P = t => [x0 + vx * t * sc, y0 - (vy * t - g * t * t / 2) * sc];
  const path = Array.from({length:65}, (_, i) => P(T * i / 64)), tTop = Math.min(T, Math.max(0, vy / g)), top = P(tTop), land = P(T), vs = Math.abs(n(el.vs, 3)) || 3;
  const tip = [x0 + vx * vs, y0 - vy * vs], xs = path.map(p => p[0]).concat(el.v0 !== false ? [tip[0]] : []), ys = path.map(p => p[1]).concat(el.v0 !== false ? [tip[1]] : [], [y0 + Math.max(0, hm) * sc], el.range ? [land[1] + 36] : []);
  const box = {x:DR(Math.min(...xs) - 8), y:DR(Math.min(...ys) - 8), w:DR(Math.max(...xs) - Math.min(...xs) + 16), h:DR(Math.max(...ys) - Math.min(...ys) + 16)};
  return {path, P, T, vx, vy, g, sc, vs, top, land, tip, tTop, box, v, A, x0, y0, hm};
}
function drawTrajSVG(el, ctx){
  const G = drawTraj(el, ctx), n = drawNum, st = el.stroke || '#64748b', sw = n(el.sw, 1.8), ink = el.vcolor || '#1d4ed8';
  const vec = (p, dx, dy, c, w) => { const L = Math.hypot(dx, dy); if (L < 2) return ''; const e = [p[0] + dx, p[1] + dy], s = drawShort(p[0], p[1], e[0], e[1], 7); return `<line x1="${DR(p[0])}" y1="${DR(p[1])}" x2="${DR(s[0])}" y2="${DR(s[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>${drawHead(p[0], p[1], e[0], e[1], 8 + w, c)}`; };
  let h = '';
  const lvl = G.land[1];
  if (el.peak && G.vy > 0) h += `<line x1="${DR(G.top[0])}" y1="${DR(G.top[1])}" x2="${DR(G.top[0])}" y2="${DR(Math.max(lvl, G.y0))}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="4 4"/>` + drawLabel({label:el.plabel ?? 'h_max', lfs:13, lcolor:'#475569'}, G.top[0] + 6, (G.top[1] + Math.max(lvl, G.y0)) / 2 + 4, ctx, 'start');
  if (el.range){ const yy = lvl + 18; h += `<line x1="${DR(G.x0)}" y1="${DR(yy)}" x2="${DR(G.land[0])}" y2="${DR(yy)}" stroke="#475569" stroke-width="1"/>${drawHead(G.land[0], yy, G.x0, yy, 7, '#475569')}${drawHead(G.x0, yy, G.land[0], yy, 7, '#475569')}` + drawLabel({label:el.rlabel ?? 'R', lfs:13, lcolor:'#475569'}, (G.x0 + G.land[0]) / 2, yy + 16, ctx); }
  h += `<path d="${drawPolyD(G.path)}" fill="none" stroke="${esc(st)}" stroke-width="${sw}" stroke-linecap="round"${(el.dash ?? '7 5') ? ` stroke-dasharray="${esc(el.dash ?? '7 5')}"` : ''}/>`;
  const k = Math.max(0, Math.min(16, Math.round(n(el.dots, 0))));
  for (let i = 0; i <= k && k; i++){ const t = G.T * i / k, p = G.P(t);
    if (el.vel){ const dx = G.vx * G.vs, dy = -(G.vy - G.g * t) * G.vs; if (el.comps){ h += vec(p, dx, 0, '#0071e3', 1.4) + vec(p, 0, dy, '#e11d48', 1.4); } else h += vec(p, dx, dy, ink, 1.6); }
    h += `<circle cx="${DR(p[0])}" cy="${DR(p[1])}" r="3.4" fill="${esc(DRAW_INK)}"/>`; }
  if (el.ball !== false) h += `<circle cx="${G.x0}" cy="${G.y0}" r="6.5" fill="${esc(el.fill && el.fill !== 'none' ? el.fill : '#f97316')}" stroke="${esc(DRAW_INK)}" stroke-width="1.2"/>`;
  if (el.v0 !== false && G.v > 0){ h += vec([G.x0, G.y0], G.tip[0] - G.x0, G.tip[1] - G.y0, ink, 2.4) + drawLabel({label:el.label ?? 'v_0', lfs:n(el.lfs, 15), lcolor:ink}, G.tip[0] + 6 * Math.cos(G.A), G.tip[1] - 8 - 4 * Math.sin(G.A), ctx, Math.cos(G.A) < -0.3 ? 'end' : 'start');
    if (el.arc !== false && Math.abs(G.A) > 0.05){ const r = 26, a = G.A; h += `<path d="M${G.x0 + r},${G.y0} A${r},${r} 0 0 ${a > 0 ? 0 : 1} ${DR(G.x0 + r * Math.cos(a))},${DR(G.y0 - r * Math.sin(a))}" fill="none" stroke="${esc(DRAW_INK)}" stroke-width="1.2"/>` + drawLabel({label:el.alabel ?? 'θ', lfs:13}, G.x0 + (r + 10) * Math.cos(a / 2), G.y0 - (r + 10) * Math.sin(a / 2) + 5, ctx); } }
  return h;
}

/* Graph helpers for numbered axes */
function drawAxesMap(el){
  const n = drawNum, {x, y, w, h} = drawBox(el), hs = n(el.hs, 6 + n(el.sw, 2) * 2.5), pad = hs + 6;
  const x0 = drawV(el, 'xmin', DRAW_CTX, 0), x1 = drawV(el, 'xmax', DRAW_CTX, 10), y0 = drawV(el, 'ymin', DRAW_CTX, 0), y1 = drawV(el, 'ymax', DRAW_CTX, 10);
  const X = v => x + (v - x0) / ((x1 - x0) || 1) * (w - pad), Y = v => y + h - (v - y0) / ((y1 - y0) || 1) * (h - pad);
  return {X, Y, x0, x1, y0, y1, pad, x, y, w, h, hs};
}
function drawTick(v){ const a = Math.abs(v); return a >= 1e5 || (a < 1e-3 && a > 0) ? (+v.toPrecision(2)).toExponential().replace('e+', 'e') : String(+(+v).toPrecision(4)).replace('-', '−'); }
function drawPlotPts(src){ return String(src || '').split(/[;\n]+/).map(s => s.trim().replace(/[()]/g, '').split(/[,\s]+/).map(Number)).filter(p => p.length >= 2 && isFinite(p[0]) && isFinite(p[1])); }
function drawAxesNumSVG(el, ctx, S, st){
  const M = drawAxesMap(el), n = drawNum, tk = Math.max(1, Math.round(n(el.ticks, 5))), tky = Math.max(1, Math.round(n(el.yticks, tk)));
  const cx = M.X(Math.min(M.x1, Math.max(M.x0, 0))), cy = M.Y(Math.min(M.y1, Math.max(M.y0, 0))), fs = n(el.nfs, 11.5);
  let h = '';
  if (el.grid) { for (let i = 0; i <= tk; i++){ const gx = M.X(M.x0 + (M.x1 - M.x0) * i / tk); h += `<line x1="${DR(gx)}" y1="${DR(M.y + M.pad)}" x2="${DR(gx)}" y2="${DR(M.y + M.h)}" stroke="#dbe2ea" stroke-width="1"/>`; }
    for (let i = 0; i <= tky; i++){ const gy = M.Y(M.y0 + (M.y1 - M.y0) * i / tky); h += `<line x1="${M.x}" y1="${DR(gy)}" x2="${DR(M.x + M.w - M.pad)}" y2="${DR(gy)}" stroke="#dbe2ea" stroke-width="1"/>`; } }
  h += `<line x1="${M.x}" y1="${DR(cy)}" x2="${DR(M.x + M.w - M.hs * 0.8)}" y2="${DR(cy)}" ${S}/>${drawHead(M.x, cy, M.x + M.w, cy, M.hs, st)}<line x1="${DR(cx)}" y1="${M.y + M.h}" x2="${DR(cx)}" y2="${DR(M.y + M.hs * 0.8)}" ${S}/>${drawHead(cx, M.y + M.h, cx, M.y, M.hs, st)}`;
  if (el.nums !== false){
    for (let i = 0; i <= tk; i++){ const v = M.x0 + (M.x1 - M.x0) * i / tk, gx = M.X(v); if (Math.abs(gx - cx) < 0.5 && i === 0 && M.y0 >= 0 && M.x0 >= 0){ h += `<text x="${DR(cx - 5)}" y="${DR(cy + fs + 4)}" text-anchor="end" font-size="${fs}" fill="${esc(st)}">0</text>`; continue; } if (Math.abs(gx - cx) < 0.5) continue; h += `<line x1="${DR(gx)}" y1="${DR(cy - 4)}" x2="${DR(gx)}" y2="${DR(cy + 4)}" stroke="${esc(st)}" stroke-width="1"/><text x="${DR(gx)}" y="${DR(cy + fs + 6)}" text-anchor="middle" font-size="${fs}" fill="${esc(st)}">${drawTick(v)}</text>`; }
    for (let i = 0; i <= tky; i++){ const v = M.y0 + (M.y1 - M.y0) * i / tky, gy = M.Y(v); if (Math.abs(gy - cy) < 0.5) continue; h += `<line x1="${DR(cx - 4)}" y1="${DR(gy)}" x2="${DR(cx + 4)}" y2="${DR(gy)}" stroke="${esc(st)}" stroke-width="1"/><text x="${DR(cx - 7)}" y="${DR(gy + fs * 0.36)}" text-anchor="end" font-size="${fs}" fill="${esc(st)}">${drawTick(v)}</text>`; }
  }
  // plots: a formula in x (or t), and data points
  const pc = el.pcolor || '#dc2626', psw = n(el.psw, 2.4), inR = (px, py) => px >= M.x - 0.5 && px <= M.x + M.w - M.pad + 0.5 && py >= M.y + M.pad - 0.5 && py <= M.y + M.h + 0.5;
  [[el.fn, pc], [el.fn2, el.pcolor2 || '#0071e3']].forEach(([fx, col]) => { const src = String(fx || '').trim(); if (!src) return;
    const sc = Object.assign(Object.create(null), (ctx && ctx.scope) || {}); let d = '', pen = false;
    for (let i = 0; i <= 240; i++){ const xv = M.x0 + (M.x1 - M.x0) * i / 240; sc.x = xv; sc.t = xv; let yv; try { yv = Expr.evaluate(src.replace(/[{}]/g, ''), sc); } catch { yv = NaN; }
      const px = M.X(xv), py = M.Y(yv); if (isFinite(yv) && inR(px, py)){ d += (pen ? ' L' : ' M') + DR(px) + ',' + DR(py); pen = true; } else pen = false; }
    if (d) h += `<path d="${d.trim()}" fill="none" stroke="${esc(col)}" stroke-width="${psw}" stroke-linecap="round" stroke-linejoin="round"/>`; });
  const pts = drawPlotPts(el.pts).map(p => [M.X(p[0]), M.Y(p[1])]);
  if (pts.length){ if (el.pline) h += `<polyline points="${pts.map(p => DR(p[0]) + ',' + DR(p[1])).join(' ')}" fill="none" stroke="${esc(pc)}" stroke-width="${psw}" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (!el.pline || el.pdots !== false) h += pts.map(p => `<circle cx="${DR(p[0])}" cy="${DR(p[1])}" r="${n(el.pr, 3.6)}" fill="${esc(pc)}"/>`).join(''); }
  if (el.xl) h += drawLabel({label:el.xl, lfs:el.lfs || 14, lcolor:el.lcolor || st}, M.x + M.w - 2, cy + (el.nums !== false ? fs + 24 : 20), ctx, 'end');
  if (el.yl) h += drawLabel({label:el.yl, lfs:el.lfs || 14, lcolor:el.lcolor || st}, cx + 8, M.y + 12, ctx, 'start');
  return h;
}

/* Magnetism and extra circuit symbols */
function drawMagSVG(el, ctx){
  const n = drawNum, t = el.t, st = el.stroke || DRAW_INK, sw = n(el.sw, 2);
  if (t === 'magnet'){ const {x, y, w, h} = drawBox(el), fl = !!el.flip, half = w / 2, N = fl ? '#3b82f6' : '#ef4444', Sc = fl ? '#ef4444' : '#3b82f6';
    return `<rect x="${x}" y="${y}" width="${DR(half)}" height="${h}" fill="${N}" stroke="none"/><rect x="${DR(x + half)}" y="${y}" width="${DR(half)}" height="${h}" fill="${Sc}" stroke="none"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="none" stroke="${esc(st)}" stroke-width="${sw}"/>
      <text x="${DR(x + half / 2)}" y="${DR(y + h / 2 + Math.min(h, half) * 0.2)}" text-anchor="middle" font-size="${DR(Math.min(h * 0.55, half * 0.6))}" font-weight="700" fill="#fff" font-family="Arial,Helvetica,sans-serif">${fl ? 'S' : 'N'}</text><text x="${DR(x + half * 1.5)}" y="${DR(y + h / 2 + Math.min(h, half) * 0.2)}" text-anchor="middle" font-size="${DR(Math.min(h * 0.55, half * 0.6))}" font-weight="700" fill="#fff" font-family="Arial,Helvetica,sans-serif">${fl ? 'N' : 'S'}</text>` + drawLabel(el, x + w / 2, y + h + n(el.lfs, 16) + 4, ctx); }
  if (t === 'bfield'){ const {x, y, w, h} = drawBox(el), gap = Math.max(12, n(el.gap, 32)), dir = el.dir || 'in', c = el.stroke || '#475569', s = n(el.sz, 6); let o = '';
    if (el.frame) o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#94a3b8" stroke-width="1" stroke-dasharray="5 4"/>`;
    const nx = Math.max(1, Math.floor(w / gap)), ny = Math.max(1, Math.floor(h / gap)), ox = x + (w - (nx - 1) * gap) / 2, oy = y + (h - (ny - 1) * gap) / 2;
    if (dir === 'in' || dir === 'out') for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++){ const cx = ox + i * gap, cy = oy + j * gap; o += dir === 'in' ? `<path d="M${DR(cx - s)},${DR(cy - s)}L${DR(cx + s)},${DR(cy + s)}M${DR(cx + s)},${DR(cy - s)}L${DR(cx - s)},${DR(cy + s)}" stroke="${esc(c)}" stroke-width="${Math.max(1.2, sw * 0.75)}" stroke-linecap="round"/>` : `<circle cx="${DR(cx)}" cy="${DR(cy)}" r="${DR(s * 0.45)}" fill="${esc(c)}"/>`; }
    else { const hz = dir === 'left' || dir === 'right'; for (let k = 0; k < (hz ? ny : nx); k++){ const a = hz ? [dir === 'right' ? x : x + w, oy + k * gap] : [ox + k * gap, dir === 'down' ? y : y + h], b = hz ? [dir === 'right' ? x + w : x, a[1]] : [a[0], dir === 'down' ? y + h : y]; o += `<line x1="${DR(a[0])}" y1="${DR(a[1])}" x2="${DR(b[0])}" y2="${DR(b[1])}" stroke="${esc(c)}" stroke-width="${Math.max(1.2, sw * 0.75)}"/>${drawMidHead(a, b, 9, c)}`; } }
    return o + drawLabel(el, x + w - 4, y - 6, ctx, 'end'); }
  if (t === 'wire'){ const x = n(el.x, 0), y = n(el.y, 0), r = n(el.r, 13), out = el.dir === 'out'; let o = '';
    const rings = Math.max(0, Math.min(6, Math.round(n(el.rings, 0)))), gap = n(el.rgap, 22), rc = el.rcolor || '#64748b';
    for (let i = 1; i <= rings; i++){ const R = r + gap * i; o += `<circle cx="${x}" cy="${y}" r="${DR(R)}" fill="none" stroke="${esc(rc)}" stroke-width="1.3"/>` + drawHead(out ? x + 6 : x - 6, y - R, out ? x - 1 : x + 1, y - R, 8, rc) + drawHead(out ? x - 6 : x + 6, y + R, out ? x + 1 : x - 1, y + R, 8, rc); }
    o += `<circle cx="${x}" cy="${y}" r="${r}" fill="${esc(el.fill || '#ffffff')}" stroke="${esc(st)}" stroke-width="${sw}"/>`;
    o += out ? `<circle cx="${x}" cy="${y}" r="${DR(Math.max(2, r * 0.26))}" fill="${esc(st)}"/>` : `<path d="M${DR(x - r * 0.6)},${DR(y - r * 0.6)}L${DR(x + r * 0.6)},${DR(y + r * 0.6)}M${DR(x + r * 0.6)},${DR(y - r * 0.6)}L${DR(x - r * 0.6)},${DR(y + r * 0.6)}" stroke="${esc(st)}" stroke-width="${sw}" stroke-linecap="round"/>`;
    return o + drawLabel(el, x, y + r + (rings ? gap * rings : 0) + n(el.lfs, 16) + 2, ctx); }
  if (t === 'gnd'){ const x = n(el.x, 0), y = n(el.y, 0), r = n(el.r, 12), L = (a, b, c, d) => `<line x1="${DR(a)}" y1="${DR(b)}" x2="${DR(c)}" y2="${DR(d)}" stroke="${esc(st)}" stroke-width="${sw}" stroke-linecap="round"/>`;
    return L(x, y, x, y + r) + L(x - r, y + r, x + r, y + r) + L(x - r * 0.62, y + r * 1.42, x + r * 0.62, y + r * 1.42) + L(x - r * 0.25, y + r * 1.84, x + r * 0.25, y + r * 1.84); }
  // two-point symbols: AC source, diode, plane mirror
  const x1 = n(el.x1, 0), y1 = n(el.y1, 0), x2 = n(el.x2, 0), y2 = n(el.y2, 0), L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, px = -uy, py = ux;
  const Pt = (d, o) => [x1 + ux * d + px * o, y1 + uy * d + py * o], ln = (a, b, w = sw) => `<line x1="${DR(a[0])}" y1="${DR(a[1])}" x2="${DR(b[0])}" y2="${DR(b[1])}" stroke="${esc(st)}" stroke-width="${w}" stroke-linecap="round"/>`;
  if (t === 'ac'){ const R = Math.max(2, Math.min(18, L / 2 - 2)), m = L / 2, c = Pt(m, 0); let wave = ''; for (let i = 0; i <= 20; i++){ const s = -R * 0.6 + R * 1.2 * i / 20, q = Pt(m + s, -Math.sin(Math.PI * 2 * i / 20) * R * 0.32); wave += (i ? 'L' : 'M') + DR(q[0]) + ',' + DR(q[1]); }
    return ln(Pt(0, 0), Pt(m - R, 0)) + ln(Pt(m + R, 0), Pt(L, 0)) + `<circle cx="${DR(c[0])}" cy="${DR(c[1])}" r="${DR(R)}" fill="${esc(el.fill || '#ffffff')}" stroke="${esc(st)}" stroke-width="${sw}"/><path d="${wave}" fill="none" stroke="${esc(st)}" stroke-width="${Math.max(1.2, sw * 0.8)}"/>` + drawLabel(el, (x1 + x2) / 2 + px * 32, (y1 + y2) / 2 + py * 32 + 5, ctx); }
  if (t === 'diode'){ const s = Math.min(14, L / 3), m = L / 2, a = Pt(m - s * 0.8, s), b = Pt(m - s * 0.8, -s), tip = Pt(m + s * 0.8, 0);
    return ln(Pt(0, 0), Pt(m - s * 0.8, 0)) + ln(Pt(m + s * 0.8, 0), Pt(L, 0)) + `<polygon points="${DR(a[0])},${DR(a[1])} ${DR(b[0])},${DR(b[1])} ${DR(tip[0])},${DR(tip[1])}" fill="${esc(el.fill && el.fill !== 'none' ? el.fill : st)}" stroke="${esc(st)}" stroke-width="${sw}" stroke-linejoin="round"/>` + ln(Pt(m + s * 0.8, s), Pt(m + s * 0.8, -s)) + drawLabel(el, (x1 + x2) / 2 + px * 28, (y1 + y2) / 2 + py * 28 + 5, ctx); }
  if (t === 'mirror'){ const side = el.flip ? -1 : 1; let o = ln(Pt(0, 0), Pt(L, 0), sw + 1.2); for (let d = 4; d < L - 2; d += 9){ const a = Pt(d, side * 2), b = Pt(d + 7, side * 9); o += ln(a, b, 1); }
    return o + drawLabel(el, (x1 + x2) / 2 - px * side * 18, (y1 + y2) / 2 - py * side * 18 + 5, ctx); }
  return '';
}
function drawingFor(im){ return (im.drawId && DRAW_LIB[im.drawId]) || im.drawing || null; }
// The EZA Physics mark (the same wave icon as the header), drawn inline so it works offline. h = height in px.
function appMarkSVG(h){ h = h || 26; return `<svg class="app-mark" width="${h}" height="${h}" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12" fill="#0071e3"/><path d="M5 18 Q9 4 13 13 T21 8" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M17.5 6.5 21 8 19.6 11.5" stroke="#e8452c" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }
/* Reading figures: a spring scale, ruler, graduated cylinder or thermometer showing a reading (el.val, or el.valExpr
   from the question's numbers). Scale from el.min to el.max, numbered every el.major, el.minor small marks per major.
   Black and white, so it prints cleanly. */
function drawMeasSVG(el, ctx){
  const n = drawNum, {x, y, w, h} = drawBox(el), st = el.stroke || DRAW_INK, kind = el.kind || 'scale';
  const lo = n(el.min, kind === 'thermo' ? -10 : 0), hi = Math.max(lo + 1e-9, n(el.max, 10)), major = Math.max((hi - lo) / 40, n(el.major, (hi - lo) / 10)), sub = Math.max(1, Math.min(10, Math.round(n(el.minor, 5))));
  let v = drawV(el, 'val', ctx, (lo + hi) / 2); v = Math.max(lo, Math.min(hi, v));
  const fs = n(el.fs, 12), unit = el.unit || '', num = el.nums !== false, L = (a, b, c, d, sw = 1) => `<line x1="${DR(a)}" y1="${DR(b)}" x2="${DR(c)}" y2="${DR(d)}" stroke="${esc(st)}" stroke-width="${sw}"/>`;
  const T = (tx, ty, s, anchor = 'middle', size = fs) => `<text x="${DR(tx)}" y="${DR(ty)}" text-anchor="${anchor}" font-size="${size}" fill="${esc(st)}" font-family="Arial,Helvetica,sans-serif">${esc(s)}</text>`;
  const fmt = val => String(+val.toPrecision(6));
  const steps = Math.round((hi - lo) / (major / sub)); const marks = []; for (let i = 0; i <= steps && i <= 400; i++) marks.push({v:lo + i * major / sub, big:i % sub === 0, mid:sub % 2 === 0 && i % sub === sub / 2});
  let o = '';
  if (kind === 'ruler'){ // a strip along the bottom, an object from the zero mark to the reading
    const pad = Math.min(16, w * 0.05), x0 = x + pad, x1 = x + w - pad, rh = Math.min(h * 0.5, 46), ry = y + h - rh, P = val => x0 + (val - lo) / (hi - lo) * (x1 - x0);
    o += `<rect x="${x}" y="${DR(ry)}" width="${w}" height="${DR(rh)}" fill="#ffffff" stroke="${esc(st)}" stroke-width="1.4"/>`;
    marks.forEach(m => { const px = P(m.v); o += L(px, ry, px, ry + (m.big ? rh * 0.42 : m.mid ? rh * 0.3 : rh * 0.2), m.big ? 1.3 : 0.8); if (m.big && num) o += T(px, ry + rh * 0.42 + fs + 1, fmt(m.v)); });
    if (unit) o += T(x1, y + h - 4, unit, 'end', fs * 0.9);
    const oh = Math.min(h - rh - 6, 34), oy = ry - oh - 2;
    o += `<rect x="${DR(P(lo))}" y="${DR(oy)}" width="${DR(P(v) - P(lo))}" height="${DR(oh)}" fill="#e5e7eb" stroke="${esc(st)}" stroke-width="1.4"/>` + L(P(v), oy, P(v), ry, 1) ;
    return o + drawLabel(el, x + w / 2, oy - 6, ctx);
  }
  if (kind === 'cyl'){ // graduated cylinder: marks on the left, liquid up to the bottom of the meniscus
    const tw = Math.min(w * 0.45, 70), tx = x + (w - tw) / 2 + 10, top = y + 10, bot = y + h - 14, y0 = bot - (bot - top) * 0.04, y1 = top + (bot - top) * 0.08, P = val => y0 - (val - lo) / (hi - lo) * (y0 - y1);
    const lv = P(v), men = Math.min(8, tw * 0.12);
    o += `<path d="M${DR(tx)},${DR(lv - men)} Q${DR(tx + tw / 2)},${DR(lv + men)} ${DR(tx + tw)},${DR(lv - men)} L${DR(tx + tw)},${DR(bot)} L${DR(tx)},${DR(bot)} Z" fill="#d1d5db" stroke="none"/>`;
    o += `<path d="M${DR(tx)},${DR(lv - men)} Q${DR(tx + tw / 2)},${DR(lv + men)} ${DR(tx + tw)},${DR(lv - men)}" fill="none" stroke="${esc(st)}" stroke-width="1.2"/>`;
    o += `<path d="M${DR(tx)},${DR(top)} L${DR(tx)},${DR(bot)} L${DR(tx + tw)},${DR(bot)} L${DR(tx + tw)},${DR(top)}" fill="none" stroke="${esc(st)}" stroke-width="1.8"/>` + L(tx - 14, bot, tx + tw + 14, bot, 2.4);
    marks.forEach(m => { const py = P(m.v); o += L(tx, py, tx + (m.big ? tw * 0.42 : m.mid ? tw * 0.3 : tw * 0.18), py, m.big ? 1.2 : 0.8); if (m.big && num) o += T(tx - 5, py + fs * 0.35, fmt(m.v), 'end'); });
    if (unit) o += T(tx + tw + 6, top + fs, unit, 'start', fs * 0.9);
    return o + drawLabel(el, tx + tw / 2, y + h + 2, ctx);
  }
  if (kind === 'thermo'){ // thermometer: bulb at the bottom, column up to the reading
    const tw = Math.min(16, w * 0.2), cx = x + w / 2 - 8, br = tw * 1.05, bot = y + h - br * 2, top = y + 6, y0 = bot - 10, y1 = top + 10, P = val => y0 - (val - lo) / (hi - lo) * (y0 - y1);
    o += `<path d="M${DR(cx - tw / 2)},${DR(bot)} L${DR(cx - tw / 2)},${DR(top + tw / 2)} A${DR(tw / 2)},${DR(tw / 2)} 0 0 1 ${DR(cx + tw / 2)},${DR(top + tw / 2)} L${DR(cx + tw / 2)},${DR(bot)}" fill="#ffffff" stroke="${esc(st)}" stroke-width="1.6"/>`;
    o += `<rect x="${DR(cx - tw * 0.2)}" y="${DR(P(v))}" width="${DR(tw * 0.4)}" height="${DR(bot - P(v) + 2)}" fill="#6b7280"/><circle cx="${DR(cx)}" cy="${DR(bot + br * 0.8)}" r="${DR(br)}" fill="#6b7280" stroke="${esc(st)}" stroke-width="1.6"/>`;
    marks.forEach(m => { const py = P(m.v); o += L(cx + tw / 2, py, cx + tw / 2 + (m.big ? 12 : m.mid ? 9 : 6), py, m.big ? 1.2 : 0.8); if (m.big && num) o += T(cx + tw / 2 + 15, py + fs * 0.35, fmt(m.v), 'start'); });
    if (unit) o += T(cx, top - 2 > y ? y + fs : top, unit, 'middle', fs * 0.9);
    return o + drawLabel(el, cx, y + h + 14, ctx);
  }
  // spring scale (hanging): body with a slot, scale beside it, pointer at the reading, hook below
  const bw = Math.min(w * 0.42, 56), bx = x + (w - bw) / 2, top = y + 14, bot = y + h - 36, y0 = top + (bot - top) * 0.08, y1 = bot - (bot - top) * 0.06, P = val => y0 + (val - lo) / (hi - lo) * (y1 - y0);
  o += `<circle cx="${DR(bx + bw / 2)}" cy="${DR(y + 6)}" r="6" fill="none" stroke="${esc(st)}" stroke-width="1.6"/>` + L(bx + bw / 2, y + 12, bx + bw / 2, top, 1.6);
  o += `<rect x="${DR(bx)}" y="${DR(top)}" width="${DR(bw)}" height="${DR(bot - top)}" rx="6" fill="#ffffff" stroke="${esc(st)}" stroke-width="1.8"/>`;
  const sx = bx + bw * 0.62; o += `<rect x="${DR(sx - 2)}" y="${DR(y0 - 4)}" width="4" height="${DR(y1 - y0 + 8)}" fill="#e5e7eb" stroke="none"/>`;
  marks.forEach(m => { const py = P(m.v); o += L(sx - (m.big ? bw * 0.36 : m.mid ? bw * 0.26 : bw * 0.16), py, sx - 3, py, m.big ? 1.2 : 0.8); if (m.big && num) o += T(bx + 4, py + fs * 0.35, fmt(m.v), 'start', Math.min(fs, bw * 0.24)); });
  const py = P(v); o += `<path d="M${DR(sx - 3)},${DR(py)} L${DR(sx + bw * 0.3)},${DR(py - 5)} L${DR(sx + bw * 0.3)},${DR(py + 5)} Z" fill="${esc(st)}"/>` + L(sx, py, sx, bot, 1.4);
  if (unit) o += T(bx + bw / 2, top + fs + 2 > y0 ? top - 3 : top + fs, unit, 'middle', fs * 0.9);
  const hx = bx + bw / 2; o += L(hx, bot, hx, bot + 14, 1.6) + `<path d="M${DR(hx)},${DR(bot + 14)} q0,10 -7,10 q-7,0 -7,-7" fill="none" stroke="${esc(st)}" stroke-width="1.8"/>`;
  return o + drawLabel(el, hx, y + h - 2, ctx);
}
/*CORE-END*/
