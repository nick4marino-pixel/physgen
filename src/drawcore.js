/* ---------- Diagram studio drawings (rendered with each version's numbers) ---------- */
var DRAW_LIB = {}; // library drawings by id; the ui keeps this in sync
const DRAW_TWO = ['line', 'spring', 'resistor', 'battery', 'capacitor', 'switch', 'dim', 'rope'];
const DRAW_BOX = ['rect', 'ellipse', 'image', 'axes', 'cart'];
const DRAW_R = ['dot', 'pulley', 'meter', 'bulb', 'charge', 'arc'];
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
  if (DRAW_BOX.includes(t)) return {x:n(el.x, 0), y:n(el.y, 0), w:n(el.w, 40), h:n(el.h, 40)};
  if (DRAW_TWO.includes(t)){ const x1 = n(el.x1, 0), y1 = n(el.y1, 0), x2 = n(el.x2, 0), y2 = n(el.y2, 0); return {x:Math.min(x1, x2), y:Math.min(y1, y2), w:Math.abs(x2 - x1), h:Math.abs(y2 - y1)}; }
  if (DRAW_R.includes(t)){ const r = n(el.r, 10); return {x:n(el.x, 0) - r, y:n(el.y, 0) - r, w:2 * r, h:2 * r}; }
  if (t === 'vector'){ const [x2, y2, , , x, y] = drawVecHead(el, DRAW_CTX); return {x:Math.min(x, x2), y:Math.min(y, y2), w:Math.abs(x2 - x), h:Math.abs(y2 - y)}; }
  if (t === 'poly' || t === 'pen'){ const p = el.pts || [[0, 0]]; const xs = p.map(q => q[0]), ys = p.map(q => q[1]); const x = Math.min(...xs), y = Math.min(...ys); return {x, y, w:Math.max(...xs) - x, h:Math.max(...ys) - y}; }
  if (t === 'incline'){ const w = n(el.w, 200), hgt = w * Math.tan(n(el.ang, 30) * Math.PI / 180); return {x:n(el.x, 0), y:n(el.y, 0) - hgt, w, h:hgt}; }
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
  if (!String(el.label ?? '').trim()) return '';
  const fs = drawNum(el.lfs, dflt);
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
  if (t === 'rect' || t === 'ellipse' || t === 'cart'){
    const {x, y, w, h:hh} = drawBox(el);
    if (t === 'ellipse') h += `<ellipse cx="${DR(x + w / 2)}" cy="${DR(y + hh / 2)}" rx="${DR(w / 2)}" ry="${DR(hh / 2)}" fill="${esc(fill)}" ${S}/>`;
    else if (t === 'rect') h += `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${n(el.rx, 0)}" fill="${esc(fill)}" ${S}/>`;
    else { const wr = Math.min(hh * 0.28, w * 0.14); h += `<rect x="${x}" y="${y}" width="${w}" height="${DR(hh - wr)}" rx="4" fill="${esc(fill)}" ${S}/><circle cx="${DR(x + w * 0.24)}" cy="${DR(y + hh - wr)}" r="${DR(wr)}" fill="#fff" ${S}/><circle cx="${DR(x + w * 0.76)}" cy="${DR(y + hh - wr)}" r="${DR(wr)}" fill="#fff" ${S}/>`; }
    h += drawLabel(el, x + w / 2, y + (t === 'cart' ? hh * 0.4 : hh / 2) + n(el.lfs, 16) * 0.35, ctx);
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
    if (L > 0.5){ const [ex, ey] = drawShort(x, y, x2, y2, hs * 0.8); h += `<line x1="${DR(x)}" y1="${DR(y)}" x2="${DR(ex)}" y2="${DR(ey)}" ${S}/>${drawHead(x, y, x2, y2, hs, st)}`; }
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
    const x = n(el.x, 0), y = n(el.y, 0), w = n(el.w, 200), A = n(el.ang, 30), hh = w * Math.tan(A * Math.PI / 180), fl = !!el.flip;
    const top = fl ? [x, y - hh] : [x + w, y - hh], corner = fl ? [x, y] : [x + w, y];
    h += `<polygon points="${x},${y} ${x + w},${y} ${DR(top[0])},${DR(top[1])}" fill="${esc(el.fill || '#f1f5f9')}" ${S}/>`;
    if (el.arc !== false){ const r = n(el.ar, 34), ax = fl ? x + w : x, s = fl ? -1 : 1, ex = ax + s * r * Math.cos(A * Math.PI / 180), ey = y - r * Math.sin(A * Math.PI / 180);
      h += `<path d="M${DR(ax + s * r)},${y} A${r},${r} 0 0 ${fl ? 1 : 0} ${DR(ex)},${DR(ey)}" fill="none" stroke="${esc(st)}" stroke-width="${Math.max(1, sw - 0.6)}"/>`;
      const mid = A / 2 * Math.PI / 180; h += drawLabel({label:el.label ?? 'θ', lcolor:el.lcolor, lfs:el.lfs, italic:el.italic}, ax + s * (r + 12) * Math.cos(mid), y - (r + 12) * Math.sin(mid) + 5, ctx); }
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
    const x = n(el.x, 0), y = n(el.y, 0), r = n(el.r, 30), a0 = n(el.a0, 0) * Math.PI / 180, a1 = n(el.a1, 45) * Math.PI / 180;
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
    const x = n(el.x, 0), y = n(el.y, 0), w = n(el.w, 240), amp = drawExpr(el.ampExpr, ctx, null) ?? n(el.amp, 30), wl = Math.max(4, n(el.wl, 120)), ph = n(el.phase, 0) * Math.PI / 180;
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
// Whole drawing; mode 'exam' leaves out elements marked for the key only, and the reverse
var DRAW_CTX = null; // context for bounds of chained vectors
function drawingSVG(d, ctx, mode){
  if (!d) return '';
  const map = {}; (d.els || []).forEach(e => { map[e.id] = e; }); ctx = Object.assign({}, ctx || {}, {els:map}); DRAW_CTX = ctx;
  let W = drawNum(d.w, 400), H = drawNum(d.h, 260), X0 = 0, Y0 = 0;
  const els = (d.els || []).filter(e => !e.hidden && !(mode === 'exam' && e.show === 'key') && !(mode === 'key' && e.show === 'exam'));
  if (d.fit && els.length){ // shrink-wrap around what is drawn, so numbers that change the size still fit
    const bs = (d.els || []).filter(e => !e.hidden).map(drawBox), pad = drawNum(d.pad, 46);
    X0 = Math.floor(Math.min(...bs.map(b => b.x)) - pad); Y0 = Math.floor(Math.min(...bs.map(b => b.y)) - pad);
    W = Math.ceil(Math.max(...bs.map(b => b.x + b.w)) + pad) - X0; H = Math.ceil(Math.max(...bs.map(b => b.y + b.h)) + pad) - Y0; }
  return `<svg viewBox="${X0} ${Y0} ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="${esc(d.font || 'Georgia,serif')}"${ctx && ctx.edit ? '' : ` role="img" aria-label="${esc(d.alt || d.name || 'Diagram')}"`}>${d.bg && d.bg !== 'none' ? `<rect x="${X0}" y="${Y0}" width="${W}" height="${H}" fill="${esc(d.bg)}"/>` : ''}${els.map(e => drawElWrap(e, ctx)).join('')}</svg>`;
}
function drawingFor(im){ return (im.drawId && DRAW_LIB[im.drawId]) || im.drawing || null; }
/*CORE-END*/
