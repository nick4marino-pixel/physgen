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
function vgUnitDiv(yu, xu){ if (!xu) return yu; if (yu === xu) return 'no unit'; const m = {'m|s':'m/s', 'm/s|s':'m/s²', 'm/s²|s':'m/s³', 'px|s':'px/s', 'px/s|s':'px/s²', 'px/s²|s':'px/s³', 'm/s³|s':'m/s⁴', 'J|s':'W', 'kg·m/s|s':'N'}; return m[yu + '|' + xu] || `${yu}/${xu}`; }
function vgUnitMul(yu, xu){ const m = {'m/s|s':'m', 'm/s²|s':'m/s', 'px/s|s':'px', 'px/s²|s':'px/s', 'm|s':'m·s', 'px|s':'px·s'}; return m[yu + '|' + xu] || `${yu}·${xu}`; }
// least squares: 'lin' y = Ax + B, 'prop' y = Ax, 'quad' y = Ax² + Bx + C
function vgFit(X, Y, type){
  if (type === 'sin') return vgFitSin(X, Y);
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
// a sine wave, for springs and pendulums: y = A·sin(2πx/T + φ) + C. For one period T this is a straight least-squares problem
// (y = a·sin ωx + b·cos ωx + C), so every period from two point-gaps to twice the time span is tried and the best one is
// narrowed down (golden-section search). No AI: classical fitting. c = [A, T, φ, C]; se from the 4×4 Jacobian at the answer.
function vgFitSin(X, Y){
  const n = X.length; if (n < 5) return null; const x0 = Math.min(...X), span = Math.max(...X) - x0; if (!(span > 0)) return null;
  const gaps = X.slice(1).map((x, i) => Math.abs(x - X[i])).filter(g => g > 0).sort((a, b) => a - b), gap = gaps[Math.floor(gaps.length / 2)] || span / n;
  const lin = w => { const M = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; for (let i = 0; i < n; i++){ const t = X[i] - x0, r = [Math.sin(w * t), Math.cos(w * t), 1]; for (let a = 0; a < 3; a++){ for (let b = 0; b < 3; b++) M[a][b] += r[a] * r[b]; M[a][3] += r[a] * Y[i]; } }
    for (let r = 0; r < 3; r++){ let p = r; for (let q = r + 1; q < 3; q++) if (Math.abs(M[q][r]) > Math.abs(M[p][r])) p = q; [M[r], M[p]] = [M[p], M[r]]; if (Math.abs(M[r][r]) < 1e-12) return null; for (let q = 0; q < 3; q++) if (q !== r){ const f = M[q][r] / M[r][r]; for (let k = r; k < 4; k++) M[q][k] -= f * M[r][k]; } }
    const c = M.map((row, r) => row[3] / row[r]); let ss = 0; for (let i = 0; i < n; i++){ const t = X[i] - x0; ss += (Y[i] - c[0] * Math.sin(w * t) - c[1] * Math.cos(w * t) - c[2]) ** 2; } return {c, ss}; };
  const T0 = 2.5 * gap, T1 = 2 * span, N = 500; let best = null;
  for (let k = 0; k <= N; k++){ const T = T0 * Math.pow(T1 / T0, k / N), L = lin(2 * Math.PI / T); if (L && (!best || L.ss < best.ss)) best = {T, ss:L.ss}; }
  if (!best) return null; let lo = best.T * Math.pow(T1 / T0, -1 / N), hi = best.T * Math.pow(T1 / T0, 1 / N); const g = (Math.sqrt(5) - 1) / 2, ssT = T => { const L = lin(2 * Math.PI / T); return L ? L.ss : Infinity; };
  for (let it = 0; it < 60; it++){ const a = hi - g * (hi - lo), b = lo + g * (hi - lo); if (ssT(a) < ssT(b)) hi = b; else lo = a; }
  const T = (lo + hi) / 2, w = 2 * Math.PI / T, L = lin(w); if (!L) return null; const [sa, cb, C] = L.c, A = Math.hypot(sa, cb), ph = Math.atan2(cb, sa) - w * x0;
  const f = x => A * Math.sin(w * x + ph) + C, my = Y.reduce((a, b) => a + b, 0) / n; let sst = 0; Y.forEach(v => { sst += (v - my) ** 2; });
  // give-or-take: s² (JᵀJ)⁻¹ with J the change of y with each of A, T, φ, C
  const P = [A, T, ph, C], fp = (q, x) => q[0] * Math.sin(2 * Math.PI / q[1] * x + q[2]) + q[3], J = X.map(x => P.map((v, j) => { const h = Math.max(Math.abs(v), 1e-3) * 1e-6, q = P.slice(); q[j] += h; return (fp(q, x) - fp(P, x)) / h; }));
  const M = P.map((_, a) => P.map((_, b) => J.reduce((s, r) => s + r[a] * r[b], 0))), s2 = L.ss / Math.max(1, n - 4);
  const se = P.map((_, c) => { const Q = M.map((r, i) => [...r, i === c ? 1 : 0]); for (let q = 0; q < 4; q++){ let p = q; for (let i = q + 1; i < 4; i++) if (Math.abs(Q[i][q]) > Math.abs(Q[p][q])) p = i; [Q[q], Q[p]] = [Q[p], Q[q]]; if (Math.abs(Q[q][q]) < 1e-300) return NaN; for (let i = 0; i < 4; i++) if (i !== q){ const k = Q[i][q] / Q[q][q]; for (let j = q; j <= 4; j++) Q[i][j] -= k * Q[q][j]; } } const v = Q[c][4] / Q[c][c] * s2; return v >= 0 ? Math.sqrt(v) : NaN; });
  return {type:'sin', c:[A, T, ph, C], f, r2:sst ? 1 - L.ss / sst : 1, rmse:Math.sqrt(L.ss / n), n, se0:se, cycles:span / T};
}
// a fit that leaves out marks far from the rest (one bad click shouldn't move the answer): fit, then drop the points that miss
// the fit by more than 5 times the typical miss (from the median, so bad points can't hide themselves), at most 1 in 10, and fit again.
function vgFitR(X, Y, type){ let F = vgFit(X, Y, type); if (!F || X.length < 8) return F && Object.assign(F, {out:[]});
  let keep = X.map((x, i) => i); const out = [];
  for (let pass = 0; pass < 2; pass++){ const r = keep.map(i => Math.abs(Y[i] - F.f(X[i]))), med = [...r].sort((a, b) => a - b)[Math.floor(r.length / 2)], s = 1.4826 * med;
    const span = Math.max(...Y) - Math.min(...Y) || 1, lim = Math.max(5 * s, span * 1e-4), bad = keep.map((i, k) => [i, r[k]]).filter(q => q[1] > lim).sort((a, b) => b[1] - a[1]).slice(0, Math.max(0, Math.floor(X.length / 10) - out.length));
    if (!bad.length) break; bad.forEach(q => out.push(q[0])); keep = keep.filter(i => !out.includes(i)); const G = vgFit(keep.map(i => X[i]), keep.map(i => Y[i]), type); if (!G) break; F = G; }
  F.out = out.sort((a, b) => a - b); return F; }
// the give-or-take on each number of a fit (one standard error, from the scatter of the dots about it): s² (XᵀX)⁻¹
function vgSE(X, F){ if (F.se0) return F.se0; const k = F.c.length, n = X.length; if (n <= k) return F.c.map(() => NaN); const row = x => F.type === 'quad' ? [x * x, x, 1] : F.type === 'lin' ? [x, 1] : [x];
  const mx = X.reduce((a, b) => a + b, 0) / n, M = Array.from({length:k}, () => new Array(k).fill(0)); X.forEach(x => { const r = row(x); for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) M[a][b] += r[a] * r[b]; });
  const inv = M.map((_, c) => { const A = M.map((r, i) => [...r, i === c ? 1 : 0]); for (let q = 0; q < k; q++){ let p = q; for (let i = q + 1; i < k; i++) if (Math.abs(A[i][q]) > Math.abs(A[p][q])) p = i; [A[q], A[p]] = [A[p], A[q]]; if (Math.abs(A[q][q]) < 1e-300) return null; for (let i = 0; i < k; i++) if (i !== q){ const f = A[i][q] / A[q][q]; for (let j = q; j <= k; j++) A[i][j] -= f * A[q][j]; } } return A[c][k] / A[c][c]; });
  const s2 = F.rmse * F.rmse * n / (n - k); void mx; return inv.map(v => v == null || v < 0 ? NaN : Math.sqrt(v * s2)); }
// area under y(x) from a to b by trapezoids, with the ends found by straight-line interpolation
function vgArea(X, Y, a, b){
  if (a > b) [a, b] = [b, a]; const P = []; const at = x => { for (let i = 1; i < X.length; i++) if (x <= X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1] || 1); return Y[Y.length - 1]; };
  if (X.length < 2) return null; a = Math.max(a, X[0]); b = Math.min(b, X[X.length - 1]); if (b <= a) return null;
  P.push([a, at(a)]); X.forEach((x, i) => { if (x > a && x < b) P.push([x, Y[i]]); }); P.push([b, at(b)]);
  let s = 0; for (let i = 1; i < P.length; i++) s += (P[i][0] - P[i - 1][0]) * (P[i][1] + P[i - 1][1]) / 2; return {area:s, a, b, P};
}
// slope at point i from a straight-line fit through it and up to 2 neighbors each side (what a ruler laid along the curve gives)
function vgSlopeAt(X, Y, i){ const lo = Math.max(0, i - 2), hi = Math.min(X.length - 1, i + 2); if (hi - lo < 1) return null; const f = vgFit(X.slice(lo, hi + 1), Y.slice(lo, hi + 1), 'lin'); return f ? f.c[0] : null; }

// a label written with "_" for subscripts ("v_x") as HTML
const vgH = s => String(s).replace(/_([A-Za-z0-9]+)/g, '<sub>$1</sub>');

class VLGraph {
  constructor(host, o = {}){
    this.o = o; this.host = host; this.tool = 'examine'; this.fitType = 'auto'; this.sel = null; this.pick = null; this.view = null; this.autoView = true; this.cursorX = null; this.active = 0; this.big = false;
    host.classList.add('vg'); host.innerHTML = '<div class="vg-plot"><canvas tabindex="0" role="img"></canvas></div><div class="vg-read" aria-live="polite"></div>';
    this.cv = host.querySelector('canvas'); this.rd = host.querySelector('.vg-read'); this.ptr = new Map();
    this.rd.addEventListener('click', e => { const b = e.target.closest('[data-vg="all"]'); if (b){ this.keepAll = !this.keepAll; this.draw(); } });
    this.detOpen = {}; this.rd.addEventListener('toggle', e => { if (e.target.matches('details')) this.detOpen[e.target.dataset.k || 'det'] = e.target.open; }, true);
    this.ro = new ResizeObserver(() => this.draw()); this.ro.observe(host.querySelector('.vg-plot'));
    const cv = this.cv;
    cv.addEventListener('pointerdown', e => this.down(e)); cv.addEventListener('pointermove', e => this.move(e)); cv.addEventListener('pointerup', e => this.up(e)); cv.addEventListener('pointercancel', e => this.up(e));
    cv.addEventListener('pointerleave', () => { if (!this.ptr.size){ this.hov = null; this.draw(); this.tellHov(); } });
    cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, L = this.lay; const ax = L && y > L.b ? 'x' : L && x < L.l ? 'y' : 'xy';
      this.zoom(Math.exp(Math.max(-1, Math.min(1, e.deltaY / (e.deltaMode ? 3 : 120))) * 0.2), x, y, ax); }, {passive:false});
    cv.addEventListener('dblclick', () => this.fitAll());
    cv.addEventListener('keydown', e => { const S = this.s && this.s.series[this.active]; if (!S) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ e.preventDefault(); e.stopPropagation(); const n = S.xs.length; let i = this.pick && this.pick.s === this.active ? this.pick.i : -1; i = Math.max(0, Math.min(n - 1, i + (e.key === 'ArrowRight' ? 1 : -1))); this.setPick(this.active, i, true); }
      // Delete (or Backspace) takes the picked point out of the data: the page removes that mark, so it leaves every graph
      else if ((e.key === 'Delete' || e.key === 'Backspace') && this.pick && this.o.onDelete){ e.preventDefault(); e.stopPropagation(); this.o.onDelete(this.pick.s, this.pick.i); }
      else if (e.key === '+' || e.key === '='){ e.preventDefault(); this.zoom(0.8); } else if (e.key === '-' || e.key === '_'){ e.preventDefault(); this.zoom(1.25); } else if (e.key === '0'){ e.preventDefault(); this.fitAll(); } });
  }
  destroy(){ this.ro.disconnect(); }
  // s: {key, xl, xu, yl, yu, slopeName, series:[{xs, ys, color, name}], opt:{style, grid, xr, yr, eq, equal}}
  set(s){ const same = this.s && this.s.key === s.key, rk = JSON.stringify([(s.opt || {}).xr, (s.opt || {}).yr, (s.opt || {}).equal]);
    this.s = s; if (!same){ this.view = null; this.pick = null; this.sel = null; this.autoView = true; } else if (this.pick && !(s.series[this.pick.s] && s.series[this.pick.s].xs.length > this.pick.i)) this.pick = null;
    if (rk !== this.rk){ this.rk = rk; this.autoView = true; }
    if (!this.view || this.autoView) this.view = this.dataBox(); this.draw(); }
  dataBox(){ let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; const S = this.s, O = (S && S.opt) || {}, xr = O.xr || {}, yr = O.yr || {};
    (S ? S.series : []).forEach(T => T.xs.forEach((x, i) => { const y = T.ys[i]; if (!isFinite(x) || !isFinite(y)) return; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
    if (!isFinite(x0)){ x0 = 0; x1 = 1; y0 = 0; y1 = 1; }
    if (S && S.xl === 't') x0 = Math.min(x0, 0);
    if (xr.m === 'zero'){ x0 = Math.min(x0, 0); x1 = Math.max(x1, 0); }
    if (yr.m === 'zero'){ y0 = Math.min(y0, 0); y1 = Math.max(y1, 0); }
    // keep zero in view when the data is near it, so students see where the axis is
    else if (!O.equal){ if (y0 > 0 && y0 < (y1 - y0) * 0.6) y0 = 0; if (y1 < 0 && -y1 < (y1 - y0) * 0.6) y1 = 0; }
    let dx = x1 - x0, dy = y1 - y0; if (dx < 1e-9) dx = Math.abs(x0) || 1; if (dy < 1e-9) dy = Math.abs(y0) || 1;
    // x: a little room at each end; y: out to round numbers (like graph paper), plus room for the dots
    const V = {x0:x0 - (x0 === 0 && S && S.xl === 't' ? 0 : dx * 0.03), x1:x1 + dx * 0.03};
    const st = vgNice(dy, 10); let a = Math.floor(y0 / st - 1e-9) * st, b = Math.ceil(y1 / st + 1e-9) * st; if (y0 - a < dy * 0.02 && y0 !== 0) a -= st / 2; if (b - y1 < dy * 0.02 && y1 !== 0) b += st / 2;
    if (y0 === 0) a = -dy * 0.02; if (y1 === 0) b = dy * 0.02; V.y0 = a; V.y1 = b;
    if (V.x0 === 0 && S && S.xl === 't') V.x0 = -dx * 0.015;
    if (xr.m === 'fix' && isFinite(xr.lo) && isFinite(xr.hi) && xr.hi > xr.lo){ V.x0 = xr.lo; V.x1 = xr.hi; }
    if (yr.m === 'fix' && isFinite(yr.lo) && isFinite(yr.hi) && yr.hi > yr.lo){ V.y0 = yr.lo; V.y1 = yr.hi; }
    return V; }
  view0(){ return Object.assign({}, this.view); }
  told(kind){ if (this.o.onView) this.o.onView(this, kind); }
  fitAll(quiet){ this.autoView = true; this.view = this.dataBox(); this.draw(); if (!quiet) this.told('fit'); }
  zoom(f, px, py, ax = 'xy'){ const V = this.view, L = this.lay; if (!V || !L) return; this.autoView = false;
    const cx = px == null ? (V.x0 + V.x1) / 2 : this.ix(px), cy = py == null ? (V.y0 + V.y1) / 2 : this.iy(py);
    if (ax.includes('x')){ V.x0 = cx - (cx - V.x0) * f; V.x1 = cx + (V.x1 - cx) * f; } if (ax.includes('y')){ V.y0 = cy - (cy - V.y0) * f; V.y1 = cy + (V.y1 - cy) * f; } this.draw(); this.told('view'); }
  // another graph's time axis (linked graphs)
  setX(x0, x1){ if (!this.view) return; this.autoView = false; this.view.x0 = x0; this.view.x1 = x1; this.draw(); }
  // screen <-> data
  sx(x){ const L = this.lay, V = this.view; return L.l + (x - V.x0) / (V.x1 - V.x0) * (L.r - L.l); }
  sy(y){ const L = this.lay, V = this.view; return L.b - (y - V.y0) / (V.y1 - V.y0) * (L.b - L.t); }
  ix(px){ const L = this.lay, V = this.view; return V.x0 + (px - L.l) / (L.r - L.l) * (V.x1 - V.x0); }
  iy(py){ const L = this.lay, V = this.view; return V.y0 + (L.b - py) / (L.b - L.t) * (V.y1 - V.y0); }
  nearest(px, py, only){ let best = null; (this.s ? this.s.series : []).forEach((S, s) => { if (only != null && s !== only) return; S.xs.forEach((x, i) => { const d = Math.hypot(this.sx(x) - px, this.sy(S.ys[i]) - py); if (!best || d < best.d) best = {s, i, d}; }); }); return best; }
  nearestX(px, s){ const S = this.s && this.s.series[s]; if (!S || !S.xs.length) return null; let b = 0; S.xs.forEach((x, i) => { if (Math.abs(this.sx(x) - px) < Math.abs(this.sx(S.xs[b]) - px)) b = i; }); return {s, i:b}; }
  // tell the page which point the mouse is over (the video lab shows that moment of the video); null when it leaves
  tellHov(){ const h = this.hov, k = h ? h.s + ':' + h.i : ''; if (k === this.hk) return; this.hk = k; if (this.o.onHover) this.o.onHover(h); }
  setPick(s, i, tell){ this.pick = {s, i}; this.draw(); if (tell && this.o.onPick) this.o.onPick(s, i); }
  pos(e){ const r = this.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  down(e){ if (!this.lay) return; this.cv.setPointerCapture(e.pointerId); const p = this.pos(e); this.ptr.set(e.pointerId, p);
    if (this.ptr.size === 2){ const [a, b] = [...this.ptr.values()]; this.pinch = {d:Math.hypot(a[0] - b[0], a[1] - b[1]), v:this.view0(), m:[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]}; this.drag = null; return; }
    this.drag = {p0:p, v:this.view0(), moved:false, sel:this.tool === 'area' || this.tool === 'fit'}; }
  move(e){ const p = this.pos(e);
    if (this.ptr.has(e.pointerId)) this.ptr.set(e.pointerId, p);
    if (this.pinch && this.ptr.size === 2){ const [a, b] = [...this.ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), f = this.pinch.d / Math.max(d, 1), V0 = this.pinch.v, m = this.pinch.m;
      this.view = Object.assign({}, V0); const cx = this.ix(m[0]), cy = this.iy(m[1]); this.view = {x0:cx - (cx - V0.x0) * f, x1:cx + (V0.x1 - cx) * f, y0:cy - (cy - V0.y0) * f, y1:cy + (V0.y1 - cy) * f}; this.autoView = false; this.draw(); this.told('view'); return; }
    const D = this.drag;
    if (D){ const dx = p[0] - D.p0[0], dy = p[1] - D.p0[1]; if (Math.hypot(dx, dy) > 4) D.moved = true; if (!D.moved) return;
      if (D.sel){ const a = this.ix(D.p0[0]), b = this.ix(p[0]); this.sel = {a:Math.min(a, b), b:Math.max(a, b)}; this.draw(); return; }
      const V = D.v, L = this.lay, kx = (V.x1 - V.x0) / (L.r - L.l), ky = (V.y1 - V.y0) / (L.b - L.t); this.view = {x0:V.x0 - dx * kx, x1:V.x1 - dx * kx, y0:V.y0 + dy * ky, y1:V.y1 + dy * ky}; this.autoView = false; this.draw(); this.told('view'); return; }
    if (e.pointerType === 'mouse'){ this.hov = this.tool === 'slope' ? this.nearestX(p[0], this.active) : (() => { const n = this.nearest(p[0], p[1]); return n && n.d < 40 ? n : null; })(); this.draw(); this.tellHov(); }
  }
  up(e){ const D = this.drag, p = this.pos(e); this.ptr.delete(e.pointerId); if (this.ptr.size < 2) this.pinch = null; if (!D) return; this.drag = null;
    if (D.moved){ if (D.sel) this.told('sel'); return; }
    // a tap: pick the nearest point (slope: the nearest in time on the active object); in area/fit a tap on empty space clears the range
    const n = this.tool === 'slope' ? this.nearestX(p[0], this.active) : this.nearest(p[0], p[1]);
    if (n && (this.tool === 'slope' || n.d < 40)){ if (this.tool !== 'slope') this.active = n.s; this.setPick(n.s, n.i, true); }
    else if (D.sel){ this.sel = null; this.draw(); this.told('sel'); }
  }
  colors(){ const cs = getComputedStyle(this.host); const g = (n, d) => (cs.getPropertyValue(n) || '').trim() || d; return {ink:g('--ink', '#10131a'), mut:g('--muted', '#5b6474'), line:g('--line', '#dde2ea'), bg:g('--panel', '#fff'), acc:g('--brand', '#1f4fd8')}; }
  font(w, z){ return `${w} ${z}px Inter, system-ui, -apple-system, "Segoe UI", sans-serif`; }
  // text where "_x" is a subscript ("v_x"); returns the width. measure: only measure.
  tx(c, s, x, y, al = 'left', measure){
    const f0 = c.font, m = /(\d+(?:\.\d+)?)px/.exec(f0), z = m ? +m[1] : 12, fsub = f0.replace(/(\d+(?:\.\d+)?)px/, (z * 0.74).toFixed(1) + 'px');
    const segs = String(s).split(/(_[A-Za-z0-9]+)/).filter(Boolean).map(p => p[0] === '_' && p.length > 1 ? {t:p.slice(1), sub:true} : {t:p, sub:false});
    let w = 0; segs.forEach(g => { c.font = g.sub ? fsub : f0; g.w = c.measureText(g.t).width; w += g.w; }); c.font = f0; if (measure) return w;
    let X = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x; const ta = c.textAlign; c.textAlign = 'left';
    segs.forEach(g => { c.font = g.sub ? fsub : f0; c.fillText(g.t, X, y + (g.sub ? z * 0.3 : 0)); X += g.w; }); c.font = f0; c.textAlign = ta; return w; }
  rr(c, x, y, w, h, r){ c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  // a label card in the plot corner with the fewest points under it (the fit equation, the slope, the area)
  // nb: how many lines (from the top) are the result, in bold; the rest are notes. Returns false when it doesn't fit.
  card(c, C, lines, fs, nb = 1){
    const L = this.lay, pad = 8, lh = fs + 7, bold = k => k < nb; c.textBaseline = 'middle';
    const ws = lines.map((t, k) => { c.font = this.font(bold(k) ? 650 : 500, bold(k) ? fs : fs - 1); return this.tx(c, t, 0, 0, 'left', true); }), w = Math.max(...ws) + pad * 2, h = lines.length * lh + pad;
    if (w > L.r - L.l - 8 || h > (L.b - L.t) * 0.6) return false;
    const mid = (L.l + L.r - w) / 2, spots = [[L.l + 8, L.t + 6], [L.r - w - 8, L.t + 6], [mid, L.t + 6], [L.l + 8, L.b - h - 6], [L.r - w - 8, L.b - h - 6], [mid, L.b - h - 6]];
    // count the dots and the fit line under each spot, and take the clearest (ties go to the earlier spot)
    const under = ([x, y]) => { let n = 0; const inn = (X, Y) => X > x - 6 && X < x + w + 6 && Y > y - 6 && Y < y + h + 6; (this.s ? this.s.series : []).forEach(S => S.xs.forEach((xx, i) => { if (inn(this.sx(xx), this.sy(S.ys[i]))) n++; })); (this.fitPts || []).forEach(p => { if (inn(p[0], p[1])) n += 0.5; }); (this.avoid || []).forEach(p => { if (inn(p[0], p[1])) n += 3; });
      // keep off the hovered point and the space its value card needs beside it
      const q = this.hov || this.pick, sq = q && this.s && this.s.series[q.s]; if (sq && this.tool !== 'slope'){ const X = this.sx(sq.xs[q.i]), Y = this.sy(sq.ys[q.i]), tw = fs * 11, th = fs * 4.5; if (x < X + tw && x + w > X - tw && y < Y + th && y + h > Y - th) n += 40; } return n; };
    let best = spots[0], bn = under(best); spots.slice(1).forEach(s => { const n = under(s); if (n < bn){ best = s; bn = n; } });
    if (bn > 2) return false; // nowhere clear of the data: the results go under the graph instead
    const [x, y] = best; this.cardBox = {x, y, w, h}; c.save(); c.shadowColor = 'rgba(15,23,42,.12)'; c.shadowBlur = 10; c.shadowOffsetY = 2; c.fillStyle = C.bg; this.rr(c, x, y, w, h, 8); c.fill(); c.restore();
    c.strokeStyle = C.line; c.lineWidth = 1; this.rr(c, x + 0.5, y + 0.5, w - 1, h - 1, 8); c.stroke();
    lines.forEach((t, k) => { c.font = this.font(bold(k) ? 650 : 500, bold(k) ? fs : fs - 1); c.fillStyle = bold(k) ? C.ink : C.mut; this.tx(c, t, x + pad, y + pad / 2 + lh * k + lh / 2, 'left'); });
    return true;
  }
  draw(){
    const cv = this.cv, box = cv.parentElement, W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
    const dpr = this.dpr || window.devicePixelRatio || 1; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)){ cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const C = this.colors(), fs = this.big ? 14 : 12, S = this.s, O = (S && S.opt) || {}, F = w => this.font(w, fs); c.font = F(400); this.cardBox = null; this.fitPts = null; this.avoid = [];
    if (!S || !this.view){ this.rd.textContent = ''; return; }
    if (this.emptyMsg){ c.fillStyle = C.mut; c.textAlign = 'center'; c.textBaseline = 'middle'; const ln = []; let cur = ''; this.emptyMsg.split(' ').forEach(w => { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > W - 32 && cur){ ln.push(cur); cur = w; } else cur = t; }); ln.push(cur); ln.forEach((t, k) => c.fillText(t, W / 2, H / 2 + (k - (ln.length - 1) / 2) * (fs + 6))); this.rd.textContent = ''; this.lay = null; return; }
    if (!(this.view.x1 > this.view.x0) || !(this.view.y1 > this.view.y0)) this.view = this.dataBox();
    const yTicks = V => { const n = Math.max(2, Math.round((H - 60) / (this.big ? 58 : 46))), st = vgNice(V.y1 - V.y0, n), d = Math.max(0, -Math.floor(Math.log10(st) + 1e-9)), t = [];
      for (let v = Math.ceil(V.y0 / st - 1e-9) * st; v <= V.y1 + st * 1e-6; v += st) t.push(Math.abs(v) < st * 1e-6 ? 0 : v); return {st, d, t}; };
    // a short graph drops the time-axis title (its header already says "against t") to keep room for the data
    const tight = H < 200; c.font = F(600); const xtw = c.measureText(`${S.xl} (${S.xu})`).width; c.font = F(400); const lay = Y => { const lw = Math.max(...Y.t.map(v => c.measureText(vgNum(v, Y.d)).width), 14); return {l:Math.round(lw + 18), r:W - 16 - (tight ? xtw + 10 : 0), t:Math.round(fs * 2.4 + 6), b:Math.round(H - (tight ? fs + 12 : fs * 2.9 + 6))}; };
    let Y = yTicks(this.view); this.lay = lay(Y); let L = this.lay; if (L.r - L.l < 40 || L.b - L.t < 24){ this.lay = null; this.rd.innerHTML = '<span class="vg-sm">Too small to draw: make the window taller or show fewer graphs.</span>'; return; }
    // same scale on both axes (the path of the object keeps its true shape)
    if (O.equal && this.autoView){ const V = this.view, kx = (V.x1 - V.x0) / (L.r - L.l), ky = (V.y1 - V.y0) / (L.b - L.t);
      if (kx > ky){ const m = (V.y0 + V.y1) / 2, h = kx * (L.b - L.t) / 2; V.y0 = m - h; V.y1 = m + h; } else { const m = (V.x0 + V.x1) / 2, h = ky * (L.r - L.l) / 2; V.x0 = m - h; V.x1 = m + h; }
      Y = yTicks(V); this.lay = lay(Y); L = this.lay; }
    const V = this.view, xst = vgNice(V.x1 - V.x0, Math.max(2, Math.round((L.r - L.l) / (this.big ? 96 : 80)))), xd = Math.max(0, -Math.floor(Math.log10(xst) + 1e-9));
    const xt = []; for (let v = Math.ceil(V.x0 / xst - 1e-9) * xst; v <= V.x1 + xst * 1e-6; v += xst) xt.push(Math.abs(v) < xst * 1e-6 ? 0 : v);
    const grid = O.grid || 'major';
    // fine grid: 5 (or 4) small squares in each big one, like graph paper
    if (grid === 'fine'){ const sub = st => st / (Math.round(st / Math.pow(10, Math.floor(Math.log10(st) + 1e-9))) === 2 ? 4 : 5);
      c.strokeStyle = C.line; c.globalAlpha = 0.45; c.lineWidth = 1; c.beginPath(); const xs2 = sub(xst), ys2 = sub(Y.st);
      for (let v = Math.ceil(V.x0 / xs2) * xs2; v <= V.x1; v += xs2){ const x = Math.round(this.sx(v)) + 0.5; c.moveTo(x, L.t); c.lineTo(x, L.b); }
      for (let v = Math.ceil(V.y0 / ys2) * ys2; v <= V.y1; v += ys2){ const y = Math.round(this.sy(v)) + 0.5; c.moveTo(L.l, y); c.lineTo(L.r, y); } c.stroke(); c.globalAlpha = 1; }
    if (grid !== 'none'){ c.strokeStyle = C.line; c.lineWidth = 1; c.beginPath();
      xt.forEach(v => { const x = Math.round(this.sx(v)) + 0.5; if (x > L.l + 1) { c.moveTo(x, L.t); c.lineTo(x, L.b); } });
      Y.t.forEach(v => { const y = Math.round(this.sy(v)) + 0.5; if (y < L.b - 1){ c.moveTo(L.l, y); c.lineTo(L.r, y); } }); c.stroke(); }
    // axes: left and bottom, plus a zero line where zero is inside the graph
    c.strokeStyle = C.mut; c.globalAlpha = 0.55; c.lineWidth = 1; c.beginPath(); c.moveTo(L.l + 0.5, L.t); c.lineTo(L.l + 0.5, L.b + 0.5); c.lineTo(L.r, L.b + 0.5);
    xt.forEach(v => { const x = Math.round(this.sx(v)) + 0.5; if (x >= L.l && x <= L.r){ c.moveTo(x, L.b); c.lineTo(x, L.b + 4); } }); Y.t.forEach(v => { const y = Math.round(this.sy(v)) + 0.5; if (y >= L.t && y <= L.b){ c.moveTo(L.l - 4, y); c.lineTo(L.l, y); } }); c.stroke();
    c.globalAlpha = 0.8; c.lineWidth = 1.25; c.beginPath(); if (V.y0 < 0 && V.y1 > 0){ const y = Math.round(this.sy(0)) + 0.5; c.moveTo(L.l, y); c.lineTo(L.r, y); } if (V.x0 < 0 && V.x1 > 0 && S.xl !== 't'){ const x = Math.round(this.sx(0)) + 0.5; c.moveTo(x, L.t); c.lineTo(x, L.b); } c.stroke(); c.globalAlpha = 1;
    // numbers on the axes
    c.font = F(400); c.fillStyle = C.mut; c.textBaseline = 'middle'; c.textAlign = 'right'; Y.t.forEach(v => { const y = this.sy(v); if (y >= L.t - 1 && y <= L.b + 1) c.fillText(vgNum(v, Y.d), L.l - 8, y); });
    c.textAlign = 'center'; c.textBaseline = 'top'; xt.forEach(v => { const x = this.sx(v), t = vgNum(v, xd); if (x > L.l - 2 && x < L.r + 2 && !(tight && x + c.measureText(t).width / 2 > L.r + 6)) c.fillText(t, x, L.b + 8); }); // the last number would run into the axis name beside it
    // axis titles: the vertical one sits above its axis, reading across; the horizontal one under its numbers
    c.font = F(600); c.fillStyle = C.ink; c.textBaseline = 'middle'; const yT = `${S.yl} (${S.yu})`; this.tx(c, yT, 6, fs * 0.9 + 2, 'left');
    c.textBaseline = 'alphabetic'; if (!tight) this.tx(c, `${S.xl} (${S.xu})`, (L.l + L.r) / 2, H - 6, 'center'); else { c.font = F(600); c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(`${S.xl} (${S.xu})`, L.r + 10, L.b + 8); }
    // legend, top right, when there is more than one object
    if (S.series.length > 1){ c.font = F(500); let x = W - 10; c.textBaseline = 'middle'; const y = fs * 0.9 + 2;
      [...S.series].reverse().forEach(s => { const t = s.name || ''; const w = c.measureText(t).width; c.fillStyle = C.ink; c.textAlign = 'right'; c.fillText(t, x, y); x -= w + 7; c.fillStyle = s.color; c.beginPath(); c.arc(x - 4, y, 4.5, 0, 7); c.fill(); x -= 22; }); }
    c.font = F(400);
    c.save(); c.beginPath(); c.rect(L.l + 1, L.t - 6, L.r - L.l + 6, L.b - L.t + 6); c.clip();
    const A = S.series[this.active] || S.series[0];
    // the selected range
    if (this.sel && (this.tool === 'area' || this.tool === 'fit')){ const a = this.sx(this.sel.a), b = this.sx(this.sel.b); c.fillStyle = C.mut; c.globalAlpha = 0.09; c.fillRect(a, L.t, b - a, L.b - L.t); c.globalAlpha = 0.6; c.strokeStyle = C.mut; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(Math.round(a) + 0.5, L.t); c.lineTo(Math.round(a) + 0.5, L.b); c.moveTo(Math.round(b) + 0.5, L.t); c.lineTo(Math.round(b) + 0.5, L.b); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    let info = '', card = null;
    if (this.tool === 'area' && this.sel && A){ const r = vgArea(A.xs, A.ys, this.sel.a, this.sel.b);
      if (r){ c.beginPath(); c.moveTo(this.sx(r.a), this.sy(0)); r.P.forEach(p => c.lineTo(this.sx(p[0]), this.sy(p[1]))); c.lineTo(this.sx(r.b), this.sy(0)); c.closePath(); c.fillStyle = this.alpha(A.color, 0.2); c.fill();
        const u = vgUnitMul(S.yu, S.xu); card = [`Area = ${vgSig(r.area)} ${u}`, `${S.xl} from ${vgSig(r.a)} to ${vgSig(r.b)} ${S.xu}`];
        info = `<div class="vg-r1">Area = ${vgSig(r.area)} ${u}</div><div class="vg-r2"><span class="vg-chip">${vgH(S.xl)} from ${vgSig(r.a)} to ${vgSig(r.b)} ${S.xu}</span><span class="vg-chip">${A.xs.filter(x => x >= r.a && x <= r.b).length} points</span><span class="vg-sm vg-co">Below the axis counts as negative.</span></div>`; } }
    // the video's current time
    if (this.cursorX != null && S.xl === 't'){ const x = Math.round(this.sx(this.cursorX)) + 0.5; c.strokeStyle = C.acc; c.globalAlpha = 0.55; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, L.t); c.lineTo(x, L.b); c.stroke(); c.globalAlpha = 1; }
    // where the data was split at a bounce or hit: a dotted line, named at the top
    const hitL = [];
    if (A && A.hits && A.hits.length && S.xl === 't'){
      A.hits.forEach((t, k) => { const x = Math.round(this.sx(t)) + 0.5; if (x < L.l || x > L.r) return; c.strokeStyle = C.mut; c.globalAlpha = 0.6; c.lineWidth = 1; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(x, L.t); c.lineTo(x, L.b); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; hitL.push([(A.hitW && A.hitW[k]) || 'bounce', x + 4]); this.avoid.push([x + 4, L.t + 6], [x + 30, L.t + 6]); });
      c.font = F(400); }
    // hover guide (time graphs)
    if (this.hov && S.series[this.hov.s] && this.tool !== 'slope'){ const s = S.series[this.hov.s], X = Math.round(this.sx(s.xs[this.hov.i])) + 0.5, Yp = Math.round(this.sy(s.ys[this.hov.i])) + 0.5; c.strokeStyle = C.mut; c.globalAlpha = 0.45; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X, L.t); c.lineTo(X, L.b); c.moveTo(L.l, Yp); c.lineTo(L.r, Yp); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    // data: lines, then dots with a ring of the background so they stay apart
    const style = O.style || 'both', many = S.series.reduce((a, s) => a + s.xs.length, 0) > 160, r = (this.big ? 4.6 : 4) * (many && style === 'both' ? 0.8 : 1);
    S.series.forEach(s => {
      // the line breaks where points were skipped (more than 3.5 times the usual spacing), so it never joins a stray point to the rest
      const gx = S.xl === 't' && s.xs.length > 2 ? (() => { const d = s.xs.slice(1).map((x, i) => x - s.xs[i]).sort((a, b) => a - b); return d[Math.floor(d.length / 2)] * 3.5; })() : Infinity;
      if (style !== 'dots'){ c.strokeStyle = s.color; c.globalAlpha = style === 'both' ? 0.55 : 1; c.lineWidth = style === 'both' ? 1.5 : 2.25; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); let on = false; s.xs.forEach((x, i) => { const y = s.ys[i]; if (!isFinite(y) || (i && (x - s.xs[i - 1] > gx || (s.pc && !S.cont && s.pc[i] !== s.pc[i - 1])))){ on = false; } if (!isFinite(y)) return; const X = this.sx(x), Yp = this.sy(y); on ? c.lineTo(X, Yp) : c.moveTo(X, Yp); on = true; }); c.stroke(); c.globalAlpha = 1; }
      if (style !== 'line'){ c.lineWidth = 1.5; c.strokeStyle = C.bg; c.fillStyle = s.color; s.xs.forEach((x, i) => { const y = s.ys[i]; if (!isFinite(y)) return; c.beginPath(); c.arc(this.sx(x), this.sy(y), r, 0, 7); c.fill(); c.stroke(); }); } });
    // fit
    // the bounce names go over the dots, with a ring of background so they stay readable
    if (hitL.length){ c.font = this.font(500, fs - 2); c.textAlign = 'left'; c.textBaseline = 'top'; c.lineJoin = 'round'; hitL.forEach(([lb, x]) => { c.strokeStyle = C.bg; c.lineWidth = 3; c.strokeText(lb, x, L.t + 2); c.fillStyle = C.mut; c.fillText(lb, x, L.t + 2); }); c.font = F(400); }
    // fit: to the range the student dragged across, or else to each piece of the data on its own (a bounce splits the data)
    let nb = 1;
    if (this.tool === 'fit' && A){ const ft = this.fitType === 'auto' ? S.fitAuto || 'lin' : this.fitType, need = (ft === 'sin' ? 5 : ft === 'quad' ? 3 : ft === 'lin' ? 2 : 1) + (this.sel ? 0 : 1);
      const ok = A.xs.map((x, i) => i).filter(i => isFinite(A.ys[i]) && (!this.sel || (A.xs[i] >= this.sel.a && A.xs[i] <= this.sel.b))), groups = [];
      if (this.sel || !A.pc) groups.push({ix:ok, name:''}); else { const m = new Map(); ok.forEach(i => { const k = A.pc[i]; if (!m.has(k)) m.set(k, []); m.get(k).push(i); }); m.forEach((ix, k) => groups.push({ix, name:(A.parts && A.parts[k]) || ''})); }
      if (groups.length === 1) groups[0].name = '';
      const fits = groups.filter(q => q.ix.length >= need).map(q => { const X = q.ix.map(i => A.xs[i]), F = this.keepAll ? vgFit(X, q.ix.map(i => A.ys[i]), ft) : vgFitR(X, q.ix.map(i => A.ys[i]), ft);
        if (F){ F.out = (F.out || []).map(k => q.ix[k]); const used = q.ix.filter(i => !F.out.includes(i)); F.se = vgSE(used.map(i => A.xs[i]), F); } return Object.assign(q, {F}); }).filter(q => q.F);
      this.lastFit = fits.length ? fits.reduce((a, q) => q.ix.length > a.ix.length ? q : a).F : null; this.fitPts = [];
      fits.forEach(q => { const xs = q.ix.map(i => A.xs[i]), a = this.sel ? this.sel.a : Math.min(...xs), b = this.sel ? this.sel.b : Math.max(...xs); c.strokeStyle = C.ink; c.globalAlpha = 0.85; c.lineWidth = 2; c.setLineDash([7, 5]); c.beginPath();
        for (let k = 0; k <= 120; k++){ const x = a + (b - a) * k / 120, X = this.sx(x), Yp = this.sy(q.F.f(x)); k ? c.lineTo(X, Yp) : c.moveTo(X, Yp); if (k % 6 === 0) this.fitPts.push([X, Yp]); } c.stroke(); c.setLineDash([]); c.globalAlpha = 1; });
      // marks the fit left out: an orange ring, so the student can see them (and delete them, or ask for every point)
      fits.forEach(q => q.F.out.forEach(i => { const X = this.sx(A.xs[i]), Yp = this.sy(A.ys[i]); c.strokeStyle = '#e8590c'; c.lineWidth = 2; c.beginPath(); c.arc(X, Yp, r + 4, 0, 7); c.stroke(); }));
      if (fits.length){ const T = this.fitText(fits, S, A); info = T.html; card = T.card; nb = T.nb; } else info = `<div class="vg-r2"><span class="vg-sm">Pick at least ${need} points for a fit.</span></div>`; }
    // a model the student typed (x = x₀ + v₀t + ½at², and the v and a that go with it), drawn from the object's first mark on
    if (this.tool === 'model' && S.model && A){ const M = S.model, t0 = M.t0(), a = Math.max(t0, V.x0), b = V.x1;
      if (b > a){ c.strokeStyle = '#d6336c'; c.lineWidth = 2.5; c.beginPath(); let on = false; for (let k = 0; k <= 160; k++){ const x = a + (b - a) * k / 160, y = M.f(x); if (!isFinite(y)){ on = false; continue; } const X = this.sx(x), Yp = this.sy(y); on ? c.lineTo(X, Yp) : c.moveTo(X, Yp); on = true; } c.stroke(); }
      let ss = 0, nn = 0; A.xs.forEach((x, i) => { const y = A.ys[i], m = M.f(x); if (isFinite(y) && isFinite(m) && x >= t0 - 1e-9){ ss += (y - m) ** 2; nn++; } }); const miss = nn ? Math.sqrt(ss / nn) : NaN; this.lastMiss = miss;
      const eq = M.eq(); card = [`Model: ${eq}`, nn ? `Typical miss from the data: ${vgSig(miss, 2)} ${S.yu}` : ''].filter(Boolean);
      info = `<div class="vg-r1"><span class="vg-dot" style="background:#d6336c"></span>Model: ${vgH(eq)}</div><div class="vg-r2">${nn ? `<span class="vg-chip vg-key">Typical miss: ${vgSig(miss, 2)} ${S.yu}</span>` : ''}<span class="vg-sm vg-co">Change the numbers above until the line runs through the dots.</span></div>`; }
    // slope (tangent) at the picked or hovered point
    const P = (this.tool === 'slope' && this.hov) || this.pick;
    if (this.tool === 'slope' && P && S.series[P.s]){ const s = S.series[P.s], m = vgSlopeAt(s.xs, s.ys, P.i);
      if (m != null){ const x = s.xs[P.i], y = s.ys[P.i], w = (V.x1 - V.x0) * 0.18; c.strokeStyle = C.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(this.sx(x - w), this.sy(y - m * w)); c.lineTo(this.sx(x + w), this.sy(y + m * w)); c.stroke();
        const u = vgUnitDiv(S.yu, S.xu); card = [`Slope = ${vgSig(m)} ${u}`, `at ${S.xl} = ${vgSig(x)} ${S.xu}`];
        info = `<div class="vg-r1">Slope = ${vgSig(m)} ${u}</div><div class="vg-r2"><span class="vg-chip">at ${vgH(S.xl)} = ${vgSig(x)} ${S.xu}</span>${S.slopeName ? `<span class="vg-chip vg-key">${S.slopeName} = ${vgSig(m)} ${u}</span>` : ''}<span class="vg-sm vg-co">From a line through the point and two on each side.</span></div>`; } }
    // picked / hovered point
    [this.pick, this.hov].forEach(p => { if (!p || !S.series[p.s]) return; const s = S.series[p.s], X = this.sx(s.xs[p.i]), Yp = this.sy(s.ys[p.i]); c.fillStyle = C.bg; c.beginPath(); c.arc(X, Yp, r + 4, 0, 7); c.fill(); c.strokeStyle = s.color; c.lineWidth = 2.5; c.beginPath(); c.arc(X, Yp, r + 3, 0, 7); c.stroke(); c.fillStyle = s.color; c.beginPath(); c.arc(X, Yp, r - 0.5, 0, 7); c.fill(); });
    c.restore();
    // results go on the graph when there is room for them (and so into its picture); the line under the graph then skips the repeat
    const onG = card && card.length && O.eq !== false && L.r - L.l >= 340 && L.b - L.t >= 160 && this.card(c, C, card, fs, nb); if (onG) info = info.replace(/<div class="vg-r1">[\s\S]*?<\/div>/g, '');
    // the value card beside the hovered (or picked) point
    const Q = this.hov || this.pick;
    if (Q && S.series[Q.s] && this.tool !== 'slope'){ const s = S.series[Q.s], x = s.xs[Q.i], y = s.ys[Q.i], X = this.sx(x), Yp = this.sy(y);
      // a value far smaller than the axis steps is just 0 (no "5.3 × 10⁻⁴ m" for a ball at the origin)
      const hv = (v, d) => Math.abs(v) < Math.pow(10, -d - 2) ? '0' : vgSig(v);
      if (X >= L.l && X <= L.r && Yp >= L.t && Yp <= L.b){ const rows = [[S.xl, `${hv(x, xd)} ${S.xu}`], [S.yl, `${hv(y, Y.d)} ${S.yu}`]]; c.textBaseline = 'middle';
        c.font = F(500); const lw = Math.max(...rows.map(q => this.tx(c, q[0], 0, 0, 'left', true))); c.font = F(650); const vw = Math.max(...rows.map(q => c.measureText(q[1]).width));
        const head = s.name || '', hw = head ? (c.font = F(600), c.measureText(head).width + 16) : 0, w = Math.max(lw + vw + 30, hw + 16), lh = fs + 7, h = (rows.length + (head ? 1 : 0)) * lh + 10;
        // beside the point: above right, above left, below right or below left, whichever stays on the graph and off the result card
        const K = this.cardBox, hit = (x0, y0) => K && x0 < K.x + K.w + 4 && x0 + w > K.x - 4 && y0 < K.y + K.h + 4 && y0 + h > K.y - 4, inside = (x0, y0) => x0 >= 4 && x0 + w <= W - 4 && y0 >= 4 && y0 + h <= H - 4;
        const cand = [[X + 14, Yp - h - 10], [X - w - 14, Yp - h - 10], [X + 14, Yp + 14], [X - w - 14, Yp + 14]], pick = cand.find(q => inside(...q) && !hit(...q)) || cand.find(q => inside(...q)) || cand[0];
        let [bx, by] = pick; bx = Math.max(4, Math.min(W - w - 4, bx)); by = Math.max(4, Math.min(H - h - 4, by));
        c.save(); c.shadowColor = 'rgba(15,23,42,.16)'; c.shadowBlur = 12; c.shadowOffsetY = 3; c.fillStyle = C.bg; this.rr(c, bx, by, w, h, 8); c.fill(); c.restore(); c.strokeStyle = C.line; c.lineWidth = 1; this.rr(c, bx + 0.5, by + 0.5, w - 1, h - 1, 8); c.stroke();
        let yy = by + 5 + lh / 2; if (head){ c.fillStyle = s.color; c.beginPath(); c.arc(bx + 12, yy, 4.5, 0, 7); c.fill(); c.font = F(600); c.fillStyle = C.ink; c.textAlign = 'left'; c.fillText(head, bx + 22, yy); yy += lh; }
        rows.forEach(q => { c.font = F(500); c.fillStyle = C.mut; this.tx(c, q[0], bx + 10, yy, 'left'); c.font = F(650); c.fillStyle = C.ink; c.textAlign = 'right'; c.fillText(q[1], bx + w - 10, yy); c.textAlign = 'left'; yy += lh; }); }
      if (!info && this.tool === 'examine'){ const Pk = this.pick && S.series[this.pick.s] ? this.pick : Q, sp = S.series[Pk.s]; info = `<div class="vg-r1">${sp.name ? `<span class="vg-dot" style="background:${sp.color}"></span>${sp.name}: ` : ''}${vgH(S.xl)} = ${vgSig(sp.xs[Pk.i])} ${S.xu}, ${vgH(S.yl)} = ${vgSig(sp.ys[Pk.i])} ${S.yu}</div>${this.pick && this.o.onDelete && sp.ti != null ? '<div class="vg-r2"><span class="vg-sm">Press Delete to remove this point from every graph.</span></div>' : ''}`; } }
    if (!info && this.about && this.tool === 'examine') info = `<div class="vg-r2"><span class="vg-about">${this.about}</span></div>`;
    if (!info && this.hint !== false) info = `<div class="vg-r2"><span class="vg-sm vg-co">${{examine:'Tap a point to read it. Drag to move the graph; scroll or pinch to zoom.', model:'This graph has no model: pick x, y, a velocity or an acceleration against t.', slope:'Point at the graph to see the slope there. Tap to keep it.', area:'Drag across the graph to pick a range.', fit:''}[this.tool] || ''}</span></div>`;
    if (this.rd.innerHTML !== info) this.rd.innerHTML = info;
    this.cv.setAttribute('aria-label', `Graph of ${S.yl.replace('_', '')} against ${S.xl}`);
  }
  // the fit results, plain words first: "a_y = −9.68 m/s²" for a curve on a position graph or a line on a velocity graph,
  // "v_x = 1.20 m/s" for a line on a position graph. The equation, what each number in it means, and r² go under "Details".
  fitText(fits, S, A){ const xu = S.xu, yu = S.yu, x = S.xl, y = S.yl, k = S.key || '', isT = x === 't', ax = /x$/.test(k) ? 'x' : /y$/.test(k) ? 'y' : '';
    const u1 = vgUnitDiv(yu, xu), u2 = yu === xu ? `1/${xu}` : vgUnitDiv(u1, xu), term = (v, s) => (v < 0 ? ` ${VG_MINUS} ` : ' + ') + vgSig(Math.abs(v)) + s;
    const main = F => F.type === 'sin' ? null : isT && ax && F.type === 'quad' && /^(x|y)$/.test(k) ? {sym:`a_${ax}`, v:2 * F.c[0], u:u2, what:'acc'} : isT && ax && F.type !== 'quad' && /^v(x|y)$/.test(k) ? {sym:`a_${ax}`, v:F.c[0], u:u1, what:'acc'} : isT && ax && F.type !== 'quad' && /^(x|y)$/.test(k) ? {sym:`v_${ax}`, v:F.c[0], u:u1, what:'vel'} : null;
    // ± only where the dots are independent (position): on velocity graphs neighbors share marks, so a ± from their scatter misleads
    const pm = F => { const M = main(F); if (!M || !/^(x|y)$/.test(k) || !F.se) return ''; const e = F.type === 'quad' ? 2 * F.se[0] : F.se[0]; return isFinite(e) && e >= 1e-3 ? ` ± ${vgSig(e, 1)}` : ''; };
    const lead = F => { if (F.type === 'sin'){ const e = F.se[1], d = /^(x|y)$/.test(k) && isFinite(e) && e >= 1e-4 ? Math.min(4, Math.max(0, -Math.floor(Math.log10(e)))) : -1; return `Period T = ${d < 0 ? vgSig(F.c[1], 3) : `${F.c[1].toFixed(d)} ± ${Math.max(e, Math.pow(10, -d)).toFixed(d)}`} ${xu}`; } const M = main(F); if (M) return `${M.sym} = ${vgSig(M.v)}${pm(F)} ${M.u}`; if (F.type !== 'quad' && S.slopeName) return `${S.slopeName} = ${vgSig(F.c[0])} ${u1}`; return eqOf(F); };
    const eqOf = F => F.type === 'sin' ? `${y} = ${vgSig(F.c[0])} sin(2π${x}/${vgSig(F.c[1], 3)}${term(F.c[2], '')})${term(F.c[3], '')}` : F.type === 'prop' ? `${y} = ${vgSig(F.c[0])}${x}` : F.type === 'lin' ? `${y} = ${vgSig(F.c[0])}${x}${term(F.c[1], '')}` : `${y} = ${vgSig(F.c[0])}${x}²${term(F.c[1], x)}${term(F.c[2], '')}`;
    const at0 = isT ? ' at t = 0' : ` at ${x} = 0`;
    const co = F => F.type === 'sin' ? [`period ${vgSig(F.c[1], 3)} ${xu}: the time for one full swing`, `amplitude ${vgSig(F.c[0])} ${yu}: how far it goes from the middle`, `middle ${vgSig(F.c[3])} ${yu}`, `frequency ${vgSig(1 / F.c[1], 3)} ${xu === 's' ? 'Hz' : `1/${xu}`}: swings each ${xu === 's' ? 'second' : xu}`] : F.type === 'quad' ? [`${vgSig(F.c[0])} ${u2}: the ${x}² number${isT && main(F) ? ', half the acceleration' : ''}`, `${vgSig(F.c[1])} ${u1}: the slope${at0}${isT && main(F) ? ' (the velocity then)' : ''}`, `${vgSig(F.c[2])} ${yu}: the value${at0}`]
      : F.type === 'lin' ? [`slope ${vgSig(F.c[0])} ${u1}${S.slopeName && isT ? ` = ${S.slopeName}` : ''}`, `${vgSig(F.c[1])} ${yu}: the value${at0}`] : [`slope ${vgSig(F.c[0])} ${u1}${S.slopeName && isT ? ` = ${S.slopeName}` : ''}`];
    const M0 = main(fits[0].F), m = /^m/.test(yu);
    // what the sign means, and how it compares with free fall
    const note = M0 ? (ax === 'y' ? `Negative means downward.${M0.what === 'acc' && m ? ' Falling freely: −9.8 m/s².' : ''}` : 'Negative means to the left.') + (M0.what === 'acc' && /^v/.test(k) ? ` For the most exact number, fit a curve on the ${ax} graph: its dots scatter less.` : '') : '';
    const sw = fits.find(q => q.F.type === 'sin'), swN = sw ? (sw.F.cycles < 1 ? `Less than one full swing is marked, so the period is a rough guess: mark more of the motion.` : `Amplitude ${vgSig(sw.F.c[0], 2)} ${yu}, ${vgSig(sw.F.cycles, 2)} swings marked.`) : '';
    const nOut = fits.reduce((a, q) => a + q.F.out.length, 0), outH = nOut ? `<span class="vg-warn">Left out ${nOut} point${nOut > 1 ? 's' : ''} far from the rest (orange ring).</span><button type="button" class="vg-btn" data-vg="all">Use every point</button>` : this.keepAll ? '<button type="button" class="vg-btn" data-vg="all">Leave out points far from the rest</button>' : '';
    const nm = q => q.name ? `${q.name}: ` : '';
    // a fall: what its own marks say about any difference from 9.8 (the page works it out; see vlWhy)
    const qb = fits.reduce((p, q) => q.ix.length > p.ix.length ? q : p), Mb = main(qb.F), qt = qb.ix.map(i => A.xs[i]);
    const why = A && A.why && Mb && Mb.what === 'acc' && ax === 'y' ? A.why(this.sel ? this.sel.a : Math.min(...qt), this.sel ? this.sel.b : Math.max(...qt), Mb.v) : '';
    const lines = fits.map(q => nm(q) + lead(q.F)), cross = this.sel && A && A.hits && A.hits.some(t => t > this.sel.a && t < this.sel.b);
    const det = fits.map(q => `<div class="vg-r2">${q.name ? `<b class="vg-pn">${q.name}</b>` : ''}<span class="vg-chip">${vgH(eqOf(q.F))}</span>${co(q.F).map(t => `<span class="vg-chip vg-co">${vgH(t)}</span>`).join('')}<span class="vg-chip" title="How close the dots are to the fit: 1 means every dot is on it">r² = ${q.F.r2.toFixed(4)}</span><span class="vg-sm">${q.F.n} points${this.sel ? ' in the range' : ''}${q.F.out.length ? `, ${q.F.out.length} left out` : ''}</span></div>`).join('');
    const html = lines.map(t => `<div class="vg-r1">${vgH(t)}</div>`).join('') + `<div class="vg-r2">${cross ? `<span class="vg-warn">This range crosses a ${(A.hitW && A.hitW[0]) || 'bounce'}, so the fit mixes two motions. Drag over one side of it.</span>` : ''}${outH}${note ? `<span class="vg-sm">${note}</span>` : ''}${swN ? `<span class="vg-sm">${swN}</span>` : ''}<details class="vg-det" data-k="det"><summary>Details</summary><div class="vg-dp">${det}<p class="vg-sm">r² tells how close the dots are to the fit: 1 means every dot is on it. The ± is the give-or-take from how much the dots scatter about the fit (one standard error).</p></div></details>${why}</div>`.replace(/<details class="vg-det" data-k="(\w+)"/g, (m, k) => this.detOpen[k] ? m + ' open' : m);
    return {card:lines, nb:lines.length, html}; }
  alpha(col, a){ const m = /^#([0-9a-f]{6})$/i.exec(col); if (!m) return col; const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
  // a picture of the graph, with its title on top
  png(title){ return new Promise(res => { const cv = this.cv, d = cv.width / Math.max(1, cv.clientWidth), C = this.colors(), band = title ? Math.round(40 * d) : 0, c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height + band;
    const x = c2.getContext('2d'); x.fillStyle = C.bg; x.fillRect(0, 0, c2.width, c2.height); if (title){ x.fillStyle = C.ink; x.font = this.font(650, 17 * d); x.textBaseline = 'middle'; x.fillText(title, 14 * d, band / 2 + 4 * d); } x.drawImage(cv, 0, band); c2.toBlob(res, 'image/png'); }); }
}
