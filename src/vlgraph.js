/* ---------- Lab graph: a canvas graph with numbered axes, examine, slope, area, fits, zoom and pan ----------
   Used by the video lab (teacher app and the student study hub), so it needs nothing but the browser.
   new VLGraph(host, {onPick, onView}) draws into host. g.set({series:[{xs, ys, color, name}], xl, xu, yl, yu, key}) gives it data.
   Tools: 'examine' (tap a point for its values; drag pans), 'slope' (tangent at the nearest point; drag pans),
   'area' (drag across a range for the area under the curve), 'fit' (drag a range, or use every point; linear, quadratic or proportional).
   Wheel or pinch zooms (over an axis: that axis only); double-click fits everything again; arrow keys step the examined point. */
const VG_MINUS = '−';
function vgNum(v, d){ if (!isFinite(v)) return '—'; const s = Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-3 && v !== 0) ? v.toExponential(2).replace(/e([+-])(\d+)/, (m, g, e) => ` × 10${(g === '-' ? '⁻' : '') + [...e].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')}`) : v.toFixed(Math.max(0, d)); return s.replace(/^-/, VG_MINUS); }
// 3 significant figures, the way a lab report gives them
function vgSig(v, n = 3){ if (!isFinite(v)) return '—'; if (v === 0) return '0'; const d = Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(v)))); return vgNum(v, Math.min(d, 6)); }
function vgNice(range, n){ const raw = Math.max(range, 1e-12) / Math.max(1, n), p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; }
// units of a slope (y per x) and of an area (y times x), written the way students write them
function vgUnitDiv(yu, xu){ if (!xu) return yu; if (yu === xu) return 'no unit'; const m = {'m|s':'m/s', 'm/s|s':'m/s²', 'm/s²|s':'m/s³', 'px|s':'px/s', 'px/s|s':'px/s²', 'px/s²|s':'px/s³'}; return m[yu + '|' + xu] || `${yu}/${xu}`; }
function vgUnitMul(yu, xu){ const m = {'m/s|s':'m', 'm/s²|s':'m/s', 'px/s|s':'px', 'px/s²|s':'px/s', 'm|s':'m·s', 'px|s':'px·s'}; return m[yu + '|' + xu] || `${yu}·${xu}`; }
// least squares: 'lin' y = Ax + B, 'prop' y = Ax, 'quad' y = Ax² + Bx + C
function vgFit(X, Y, type){
  const n = X.length; if (n < (type === 'quad' ? 3 : type === 'lin' ? 2 : 1)) return null;
  let c;
  if (type === 'prop'){ let sxy = 0, sxx = 0; for (let i = 0; i < n; i++){ sxy += X[i] * Y[i]; sxx += X[i] * X[i]; } if (!sxx) return null; c = [sxy / sxx]; }
  else { const k = type === 'quad' ? 3 : 2, M = Array.from({length:k}, () => new Array(k + 1).fill(0));
    // center x for numerical safety, then expand back
    const mx = X.reduce((a, b) => a + b, 0) / n;
    for (let i = 0; i < n; i++){ const x = X[i] - mx, row = k === 3 ? [x * x, x, 1] : [x, 1]; for (let r = 0; r < k; r++){ for (let s = 0; s < k; s++) M[r][s] += row[r] * row[s]; M[r][k] += row[r] * Y[i]; } }
    for (let r = 0; r < k; r++){ let p = r; for (let q = r + 1; q < k; q++) if (Math.abs(M[q][r]) > Math.abs(M[p][r])) p = q; [M[r], M[p]] = [M[p], M[r]]; if (Math.abs(M[r][r]) < 1e-14) return null;
      for (let q = 0; q < k; q++) if (q !== r){ const f = M[q][r] / M[r][r]; for (let s = r; s <= k; s++) M[q][s] -= f * M[r][s]; } }
    const s = M.map((row, r) => row[k] / row[r]);
    c = k === 3 ? [s[0], s[1] - 2 * s[0] * mx, s[0] * mx * mx - s[1] * mx + s[2]] : [s[0], s[1] - s[0] * mx]; }
  const f = x => type === 'prop' ? c[0] * x : type === 'lin' ? c[0] * x + c[1] : c[0] * x * x + c[1] * x + c[2];
  const my = Y.reduce((a, b) => a + b, 0) / n; let ssr = 0, sst = 0; for (let i = 0; i < n; i++){ ssr += (Y[i] - f(X[i])) ** 2; sst += (Y[i] - my) ** 2; }
  return {type, c, f, r2:sst ? 1 - ssr / sst : 1, rmse:Math.sqrt(ssr / n), n};
}
// area under y(x) from a to b by trapezoids, with the ends found by straight-line interpolation
function vgArea(X, Y, a, b){
  if (a > b) [a, b] = [b, a]; const P = []; const at = x => { for (let i = 1; i < X.length; i++) if (x <= X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1] || 1); return Y[Y.length - 1]; };
  if (X.length < 2) return null; a = Math.max(a, X[0]); b = Math.min(b, X[X.length - 1]); if (b <= a) return null;
  P.push([a, at(a)]); X.forEach((x, i) => { if (x > a && x < b) P.push([x, Y[i]]); }); P.push([b, at(b)]);
  let s = 0; for (let i = 1; i < P.length; i++) s += (P[i][0] - P[i - 1][0]) * (P[i][1] + P[i - 1][1]) / 2; return {area:s, a, b, P};
}
// slope at point i from a straight-line fit through it and up to 2 neighbors each side (what a ruler laid along the curve gives)
function vgSlopeAt(X, Y, i){ const lo = Math.max(0, i - 2), hi = Math.min(X.length - 1, i + 2); if (hi - lo < 1) return null; const f = vgFit(X.slice(lo, hi + 1), Y.slice(lo, hi + 1), 'lin'); return f ? f.c[0] : null; }

class VLGraph {
  constructor(host, o = {}){
    this.o = o; this.host = host; this.tool = 'examine'; this.fitType = 'quad'; this.sel = null; this.pick = null; this.view = null; this.cursorX = null; this.active = 0; this.big = false;
    host.classList.add('vg'); host.innerHTML = '<div class="vg-plot"><canvas tabindex="0" role="img"></canvas></div><div class="vg-read" aria-live="polite"></div>';
    this.cv = host.querySelector('canvas'); this.rd = host.querySelector('.vg-read'); this.ptr = new Map();
    this.ro = new ResizeObserver(() => this.draw()); this.ro.observe(host.querySelector('.vg-plot'));
    const cv = this.cv;
    cv.addEventListener('pointerdown', e => this.down(e)); cv.addEventListener('pointermove', e => this.move(e)); cv.addEventListener('pointerup', e => this.up(e)); cv.addEventListener('pointercancel', e => this.up(e));
    cv.addEventListener('pointerleave', () => { if (!this.ptr.size){ this.hov = null; this.draw(); } });
    cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, L = this.lay; const ax = L && y > L.b ? 'x' : L && x < L.l ? 'y' : 'xy';
      this.zoom(Math.exp(Math.max(-1, Math.min(1, e.deltaY / (e.deltaMode ? 3 : 120))) * 0.2), x, y, ax); }, {passive:false});
    cv.addEventListener('dblclick', () => this.fitAll());
    cv.addEventListener('keydown', e => { const S = this.s && this.s.series[this.active]; if (!S) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ e.preventDefault(); e.stopPropagation(); const n = S.xs.length; let i = this.pick && this.pick.s === this.active ? this.pick.i : -1; i = Math.max(0, Math.min(n - 1, i + (e.key === 'ArrowRight' ? 1 : -1))); this.setPick(this.active, i, true); }
      else if (e.key === '+' || e.key === '='){ e.preventDefault(); this.zoom(0.8); } else if (e.key === '-' || e.key === '_'){ e.preventDefault(); this.zoom(1.25); } else if (e.key === '0'){ e.preventDefault(); this.fitAll(); } });
  }
  destroy(){ this.ro.disconnect(); }
  set(s){ const same = this.s && this.s.key === s.key; this.s = s; if (!same){ this.view = null; this.pick = null; this.sel = null; } else if (this.pick && !(s.series[this.pick.s] && s.series[this.pick.s].xs.length > this.pick.i)) this.pick = null;
    if (!this.view || this.autoView) this.view = this.dataBox(); this.draw(); }
  dataBox(){ let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; (this.s ? this.s.series : []).forEach(S => S.xs.forEach((x, i) => { const y = S.ys[i]; if (!isFinite(x) || !isFinite(y)) return; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
    if (!isFinite(x0)) return {x0:0, x1:1, y0:0, y1:1, auto:true};
    if (this.s && this.s.xl === 't') x0 = Math.min(x0, 0);
    // keep zero in view when the data is near it, so students see where the axis is
    if (y0 > 0 && y0 < (y1 - y0) * 0.6) y0 = 0; if (y1 < 0 && -y1 < (y1 - y0) * 0.6) y1 = 0;
    let dx = x1 - x0, dy = y1 - y0; if (dx < 1e-9) dx = Math.abs(x0) || 1; if (dy < 1e-9) dy = Math.abs(y0) || 1;
    return {x0:x0 - dx * 0.04, x1:x1 + dx * 0.04, y0:y0 - dy * 0.08, y1:y1 + dy * 0.08}; }
  fitAll(){ this.autoView = true; this.view = this.dataBox(); this.draw(); this.o.onView && this.o.onView(); }
  zoom(f, px, py, ax = 'xy'){ const V = this.view, L = this.lay; if (!V || !L) return; this.autoView = false;
    const cx = px == null ? (V.x0 + V.x1) / 2 : this.ix(px), cy = py == null ? (V.y0 + V.y1) / 2 : this.iy(py);
    if (ax.includes('x')){ V.x0 = cx - (cx - V.x0) * f; V.x1 = cx + (V.x1 - cx) * f; } if (ax.includes('y')){ V.y0 = cy - (cy - V.y0) * f; V.y1 = cy + (V.y1 - cy) * f; } this.draw(); }
  // screen <-> data
  sx(x){ const L = this.lay, V = this.view; return L.l + (x - V.x0) / (V.x1 - V.x0) * (L.r - L.l); }
  sy(y){ const L = this.lay, V = this.view; return L.b - (y - V.y0) / (V.y1 - V.y0) * (L.b - L.t); }
  ix(px){ const L = this.lay, V = this.view; return V.x0 + (px - L.l) / (L.r - L.l) * (V.x1 - V.x0); }
  iy(py){ const L = this.lay, V = this.view; return V.y0 + (L.b - py) / (L.b - L.t) * (V.y1 - V.y0); }
  nearest(px, py, only){ let best = null; (this.s ? this.s.series : []).forEach((S, s) => { if (only != null && s !== only) return; S.xs.forEach((x, i) => { const d = Math.hypot(this.sx(x) - px, this.sy(S.ys[i]) - py); if (!best || d < best.d) best = {s, i, d}; }); }); return best; }
  nearestX(px, s){ const S = this.s && this.s.series[s]; if (!S || !S.xs.length) return null; let b = 0; S.xs.forEach((x, i) => { if (Math.abs(this.sx(x) - px) < Math.abs(this.sx(S.xs[b]) - px)) b = i; }); return {s, i:b}; }
  setPick(s, i, tell){ this.pick = {s, i}; this.draw(); if (tell && this.o.onPick) this.o.onPick(s, i); }
  pos(e){ const r = this.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  down(e){ if (!this.lay) return; this.cv.setPointerCapture(e.pointerId); const p = this.pos(e); this.ptr.set(e.pointerId, p);
    if (this.ptr.size === 2){ const [a, b] = [...this.ptr.values()]; this.pinch = {d:Math.hypot(a[0] - b[0], a[1] - b[1]), v:Object.assign({}, this.view), m:[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]}; this.drag = null; return; }
    this.drag = {p0:p, v:Object.assign({}, this.view), moved:false, sel:this.tool === 'area' || this.tool === 'fit'}; }
  move(e){ const p = this.pos(e);
    if (this.ptr.has(e.pointerId)) this.ptr.set(e.pointerId, p);
    if (this.pinch && this.ptr.size === 2){ const [a, b] = [...this.ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), f = this.pinch.d / Math.max(d, 1), V0 = this.pinch.v, m = this.pinch.m;
      this.view = Object.assign({}, V0); const cx = this.ix(m[0]), cy = this.iy(m[1]); this.view = {x0:cx - (cx - V0.x0) * f, x1:cx + (V0.x1 - cx) * f, y0:cy - (cy - V0.y0) * f, y1:cy + (V0.y1 - cy) * f}; this.autoView = false; this.draw(); return; }
    const D = this.drag;
    if (D){ const dx = p[0] - D.p0[0], dy = p[1] - D.p0[1]; if (Math.hypot(dx, dy) > 4) D.moved = true; if (!D.moved) return;
      if (D.sel){ const a = this.ix(D.p0[0]), b = this.ix(p[0]); this.sel = {a:Math.min(a, b), b:Math.max(a, b)}; this.draw(); return; }
      const V = D.v, L = this.lay, kx = (V.x1 - V.x0) / (L.r - L.l), ky = (V.y1 - V.y0) / (L.b - L.t); this.view = {x0:V.x0 - dx * kx, x1:V.x1 - dx * kx, y0:V.y0 + dy * ky, y1:V.y1 + dy * ky}; this.autoView = false; this.draw(); return; }
    if (e.pointerType === 'mouse'){ this.hov = this.tool === 'slope' ? this.nearestX(p[0], this.active) : (() => { const n = this.nearest(p[0], p[1]); return n && n.d < 40 ? n : null; })(); this.draw(); }
  }
  up(e){ const D = this.drag, p = this.pos(e); this.ptr.delete(e.pointerId); if (this.ptr.size < 2) this.pinch = null; if (!D) return; this.drag = null;
    if (D.moved){ if (D.sel) this.o.onView && this.o.onView(); return; }
    // a tap: pick the nearest point (slope: the nearest in time on the active object); in area/fit a tap on empty space clears the range
    const n = this.tool === 'slope' ? this.nearestX(p[0], this.active) : this.nearest(p[0], p[1]);
    if (n && (this.tool === 'slope' || n.d < 40)){ if (this.tool !== 'slope') this.active = n.s; this.setPick(n.s, n.i, true); }
    else if (D.sel){ this.sel = null; this.draw(); this.o.onView && this.o.onView(); }
  }
  colors(){ const cs = getComputedStyle(this.host); const g = (n, d) => (cs.getPropertyValue(n) || '').trim() || d; return {ink:g('--ink', '#10131a'), mut:g('--muted', '#5b6474'), line:g('--line', '#dde2ea'), bg:g('--panel', '#fff'), acc:g('--brand', '#1f4fd8')}; }
  draw(){
    const cv = this.cv, box = cv.parentElement, W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
    const dpr = window.devicePixelRatio || 1; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)){ cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const C = this.colors(), fs = this.big ? 15 : 12.5, S = this.s; c.font = `${fs}px Inter, system-ui, sans-serif`;
    if (!S || !this.view){ this.rd.textContent = ''; return; }
    if (this.emptyMsg){ c.fillStyle = C.mut; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(this.emptyMsg, W / 2, H / 2); this.rd.textContent = ''; this.lay = null; return; }
    if (!this.view.x1 || this.view.x1 === this.view.x0) this.view = this.dataBox();
    const V = this.view;
    // y tick labels set the left margin
    const yStepN = Math.max(2, Math.round(H / 56)), ys = vgNice(V.y1 - V.y0, yStepN), yd = Math.max(0, -Math.floor(Math.log10(ys) + 1e-9));
    const yt = []; for (let v = Math.ceil(V.y0 / ys) * ys; v <= V.y1 + ys * 1e-6; v += ys) yt.push(Math.abs(v) < ys * 1e-6 ? 0 : v);
    const ylw = Math.max(...yt.map(v => c.measureText(vgNum(v, yd)).width), 10);
    this.lay = {l:Math.round(ylw + fs * 2.6), r:W - 12, t:fs + 10, b:H - fs * 2.9};
    const L = this.lay; if (L.r - L.l < 40 || L.b - L.t < 30) return;
    const xs = vgNice(V.x1 - V.x0, Math.max(2, Math.round((L.r - L.l) / 84))), xd = Math.max(0, -Math.floor(Math.log10(xs) + 1e-9));
    // grid
    c.lineWidth = 1; c.strokeStyle = C.line; c.beginPath();
    for (let v = Math.ceil(V.x0 / xs) * xs; v <= V.x1 + xs * 1e-6; v += xs){ const x = Math.round(this.sx(v)) + 0.5; c.moveTo(x, L.t); c.lineTo(x, L.b); }
    yt.forEach(v => { const y = Math.round(this.sy(v)) + 0.5; c.moveTo(L.l, y); c.lineTo(L.r, y); }); c.stroke();
    // zero lines and the frame
    c.strokeStyle = C.mut; c.lineWidth = 1.2; c.beginPath(); if (V.y0 < 0 && V.y1 > 0){ const y = Math.round(this.sy(0)) + 0.5; c.moveTo(L.l, y); c.lineTo(L.r, y); } if (V.x0 < 0 && V.x1 > 0){ const x = Math.round(this.sx(0)) + 0.5; c.moveTo(x, L.t); c.lineTo(x, L.b); } c.stroke();
    c.strokeStyle = C.line; c.strokeRect(L.l + 0.5, L.t + 0.5, L.r - L.l - 1, L.b - L.t - 1);
    // numbers
    c.fillStyle = C.mut; c.textBaseline = 'middle'; c.textAlign = 'right'; yt.forEach(v => c.fillText(vgNum(v, yd), L.l - 6, this.sy(v)));
    c.textAlign = 'center'; c.textBaseline = 'top'; for (let v = Math.ceil(V.x0 / xs) * xs; v <= V.x1 + xs * 1e-6; v += xs){ const x = this.sx(v); if (x > L.l - 2 && x < L.r + 2) c.fillText(vgNum(Math.abs(v) < xs * 1e-6 ? 0 : v, xd), x, L.b + 5); }
    // axis titles
    c.fillStyle = C.ink; c.font = `600 ${fs}px Inter, system-ui, sans-serif`; c.textBaseline = 'bottom'; c.textAlign = 'center'; c.fillText(`${S.xl} (${S.xu})`, (L.l + L.r) / 2, H - 2);
    c.save(); c.translate(fs * 0.2, (L.t + L.b) / 2); c.rotate(-Math.PI / 2); c.textBaseline = 'top'; c.fillText(`${S.yl} (${S.yu})`, 0, 0); c.restore(); c.font = `${fs}px Inter, system-ui, sans-serif`;
    c.save(); c.beginPath(); c.rect(L.l, L.t, L.r - L.l, L.b - L.t); c.clip();
    const A = S.series[this.active] || S.series[0];
    // selected range
    if (this.sel && (this.tool === 'area' || this.tool === 'fit')){ c.fillStyle = 'rgba(120,130,150,.12)'; c.fillRect(this.sx(this.sel.a), L.t, this.sx(this.sel.b) - this.sx(this.sel.a), L.b - L.t); }
    let info = '';
    if (this.tool === 'area' && this.sel && A){ const r = vgArea(A.xs, A.ys, this.sel.a, this.sel.b);
      if (r){ c.beginPath(); c.moveTo(this.sx(r.a), this.sy(0)); r.P.forEach(p => c.lineTo(this.sx(p[0]), this.sy(p[1]))); c.lineTo(this.sx(r.b), this.sy(0)); c.closePath(); c.fillStyle = this.alpha(A.color, 0.22); c.fill();
        info = `<b>Area</b> from ${S.xl} = ${vgSig(r.a)} to ${vgSig(r.b)} ${S.xu}: <b>${vgSig(r.area)} ${vgUnitMul(S.yu, S.xu)}</b> <span class="vg-sm">(below the axis counts as negative)</span>`; } }
    // the video's current time
    if (this.cursorX != null && S.xl === 't'){ const x = this.sx(this.cursorX); c.strokeStyle = C.acc; c.globalAlpha = 0.5; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x, L.t); c.lineTo(x, L.b); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    // data: a light line through the points, then the points
    S.series.forEach((s, k) => { c.strokeStyle = this.alpha(s.color, k === this.active ? 0.45 : 0.25); c.lineWidth = 1.4; c.beginPath(); let on = false; s.xs.forEach((x, i) => { const y = s.ys[i]; if (!isFinite(y)){ on = false; return; } const X = this.sx(x), Y = this.sy(y); on ? c.lineTo(X, Y) : c.moveTo(X, Y); on = true; }); c.stroke();
      const r = this.big ? 4.2 : 3.4; c.fillStyle = s.color; s.xs.forEach((x, i) => { const y = s.ys[i]; if (!isFinite(y)) return; c.beginPath(); c.arc(this.sx(x), this.sy(y), r, 0, 7); c.fill(); }); });
    // fit
    if (this.tool === 'fit' && A){ const ix = A.xs.map((x, i) => i).filter(i => isFinite(A.ys[i]) && (!this.sel || (A.xs[i] >= this.sel.a && A.xs[i] <= this.sel.b)));
      const F = vgFit(ix.map(i => A.xs[i]), ix.map(i => A.ys[i]), this.fitType); this.lastFit = F;
      if (F){ const a = this.sel ? this.sel.a : V.x0, b = this.sel ? this.sel.b : V.x1; c.strokeStyle = '#e8590c'; c.lineWidth = 2; c.setLineDash([6, 4]); c.beginPath(); for (let k = 0; k <= 80; k++){ const x = a + (b - a) * k / 80, X = this.sx(x), Y = this.sy(F.f(x)); k ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); c.setLineDash([]);
        info = this.fitText(F, S); } else info = `Pick at least ${this.fitType === 'quad' ? 3 : 2} points for a fit.`; }
    // slope (tangent) at the picked or hovered point
    const P = (this.tool === 'slope' && this.hov) || this.pick;
    if (this.tool === 'slope' && P && S.series[P.s]){ const s = S.series[P.s], m = vgSlopeAt(s.xs, s.ys, P.i);
      if (m != null){ const x = s.xs[P.i], y = s.ys[P.i], w = (V.x1 - V.x0) * 0.18; c.strokeStyle = '#e8590c'; c.lineWidth = 2; c.beginPath(); c.moveTo(this.sx(x - w), this.sy(y - m * w)); c.lineTo(this.sx(x + w), this.sy(y + m * w)); c.stroke();
        info = `<b>Slope</b> at ${S.xl} = ${vgSig(x)} ${S.xu}: <b>${vgSig(m)} ${vgUnitDiv(S.yu, S.xu)}</b>${S.slopeName ? ` <span class="vg-sm">(the ${S.slopeName})</span>` : ''}`; } }
    // picked / hovered point
    [this.hov, this.pick].forEach((p, k) => { if (!p || !S.series[p.s]) return; const s = S.series[p.s], X = this.sx(s.xs[p.i]), Y = this.sy(s.ys[p.i]); c.strokeStyle = s.color; c.lineWidth = 2; c.fillStyle = C.bg; c.beginPath(); c.arc(X, Y, k ? 7 : 6, 0, 7); c.fill(); c.stroke(); c.fillStyle = s.color; c.beginPath(); c.arc(X, Y, 3, 0, 7); c.fill(); });
    c.restore();
    // the value label beside the picked (or hovered) point
    const Q = this.hov || this.pick;
    if (Q && S.series[Q.s] && this.tool !== 'slope'){ const s = S.series[Q.s], x = s.xs[Q.i], y = s.ys[Q.i], X = this.sx(x), Y = this.sy(y);
      if (X >= L.l && X <= L.r && Y >= L.t && Y <= L.b){ const t = `${S.xl} = ${vgSig(x)} ${S.xu}, ${S.yl} = ${vgSig(y)} ${S.yu}`; c.font = `600 ${fs}px Inter, system-ui, sans-serif`; const w = c.measureText(t).width + 14, h = fs + 12;
        let bx = X + 12, by = Y - h - 8; if (bx + w > L.r) bx = X - w - 12; if (by < L.t) by = Y + 10;
        c.fillStyle = C.bg; c.strokeStyle = C.line; c.beginPath(); c.roundRect ? c.roundRect(bx, by, w, h, 7) : c.rect(bx, by, w, h); c.fill(); c.stroke(); c.fillStyle = C.ink; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t, bx + 7, by + h / 2); }
      if (!info && this.tool === 'examine') info = `${s.name ? `<span class="vg-dot" style="background:${s.color}"></span>${s.name}: ` : ''}${S.xl} = <b>${vgSig(x)} ${S.xu}</b>, ${S.yl} = <b>${vgSig(y)} ${S.yu}</b>`; }
    if (!info) info = {examine:'Tap a point to read it. Drag to move the graph; scroll or pinch to zoom.', slope:'Point at the graph to see the slope there. Tap to keep it.', area:'Drag across the graph to pick a range.', fit:''}[this.tool] || '';
    this.rd.innerHTML = info;
    this.cv.setAttribute('aria-label', `Graph of ${S.yl} against ${S.xl}`);
  }
  fitText(F, S){ const xu = S.xu, yu = S.yu, x = S.xl, y = S.yl, A = F.c[0];
    const term = (v, s) => (v < 0 ? ` ${VG_MINUS} ` : ' + ') + vgSig(Math.abs(v)) + s;
    const eq = F.type === 'prop' ? `${y} = ${vgSig(A)}${x}` : F.type === 'lin' ? `${y} = ${vgSig(A)}${x}${term(F.c[1], '')}` : `${y} = ${vgSig(A)}${x}²${term(F.c[1], x)}${term(F.c[2], '')}`;
    const u2 = yu === xu ? `1/${xu}` : vgUnitDiv(vgUnitDiv(yu, xu), xu), u1 = vgUnitDiv(yu, xu);
    const co = F.type === 'quad' ? `A = ${vgSig(A)} ${u2}, B = ${vgSig(F.c[1])} ${u1}, C = ${vgSig(F.c[2])} ${yu}` : F.type === 'lin' ? `slope = ${vgSig(A)} ${u1}, intercept = ${vgSig(F.c[1])} ${yu}` : `slope = ${vgSig(A)} ${u1}`;
    const phys = S.xl === 't' && F.type === 'quad' && /^(x|y)$/.test(S.key) ? ` · acceleration = 2A = <b>${vgSig(2 * A)} ${u2}</b>` : S.xl === 't' && F.type !== 'quad' && S.slopeName ? ` · ${S.slopeName} = <b>${vgSig(A)} ${u1}</b>` : '';
    return `<b>${eq}</b> <span class="vg-sm">${co} · r² = ${F.r2.toFixed(4)} · ${F.n} points${this.sel ? ' in the range' : ''}</span>${phys}`; }
  alpha(col, a){ const m = /^#([0-9a-f]{6})$/i.exec(col); if (!m) return col; const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
  png(){ return new Promise(res => { const c2 = document.createElement('canvas'), cv = this.cv; c2.width = cv.width; c2.height = cv.height; const x = c2.getContext('2d'); x.fillStyle = this.colors().bg; x.fillRect(0, 0, c2.width, c2.height); x.drawImage(cv, 0, 0); c2.toBlob(res, 'image/png'); }); }
}
