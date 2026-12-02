/* ---------- Sketch: draw by hand, PhysGen turns it into clean parts ----------
   Strokes drawn with the Sketch tool wait in gray. When the teacher pauses, they are read together:
   boxes, circles, ramps, springs, waves, pulleys, axes and arrows become real parts, and arrows that
   start on an object become forces with standard names. Anything it can't read stays as handwriting. */
const SK_INK = '#64748b', SK_WAIT = 1000;
DG_ICONS.sketch = '<path d="M9 31l2.2-7.4L26.5 8.3a2.6 2.6 0 0 1 3.7 0l1.5 1.5a2.6 2.6 0 0 1 0 3.7L16.4 28.8Z" fill="#fde68a" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 31l2.2-7.4 5.2 5.2Z" fill="#1e293b"/><path d="M8 5l1.4 3.6L13 10l-3.6 1.4L8 15l-1.4-3.6L3 10l3.6-1.4Z" fill="#7c3aed"/><path d="M30 27l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9Z" fill="#7c3aed"/>';
const skD = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const skU = (a, b) => { const L = skD(a, b) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
const skDot = (u, v) => u[0] * v[0] + u[1] * v[1];
const skCrs = (u, v) => u[0] * v[1] - u[1] * v[0];
const skMid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const skN360 = a => ((a % 360) + 360) % 360;
const skDeg = (a, b) => skN360(Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180 / Math.PI); // studio angle: right 0, up 90
const skDiff = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);
const skVec = deg => [Math.cos(deg * Math.PI / 180), -Math.sin(deg * Math.PI / 180)]; // studio angle to a screen direction
function skLen(P){ let L = 0; for (let i = 1; i < P.length; i++) L += skD(P[i - 1], P[i]); return L; }
function skCum(P){ const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + skD(P[i - 1], P[i])); return c; }
function skBox(P){
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  P.forEach(([x, y]) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; });
  return {x:x0, y:y0, w:x1 - x0, h:y1 - y0, cx:(x0 + x1) / 2, cy:(y0 + y1) / 2, D:Math.hypot(x1 - x0, y1 - y0)};
}
function skResample(P, n){ // n points evenly spaced along the stroke
  const L = skLen(P); if (P.length < 2 || L < 1e-6) return Array.from({length:n}, () => P[0].slice());
  const I = L / (n - 1), out = [P[0].slice()]; let acc = 0, prev = P[0];
  for (let i = 1; i < P.length; i++){
    const q = P[i]; let d = skD(prev, q);
    while (acc + d >= I && out.length < n){ const t = (I - acc) / d, r = [prev[0] + t * (q[0] - prev[0]), prev[1] + t * (q[1] - prev[1])]; out.push(r); prev = r; d = skD(prev, q); acc = 0; }
    acc += d; prev = q;
  }
  while (out.length < n) out.push(P[P.length - 1].slice());
  return out;
}
function skFit(P){ // best straight line: center and direction
  let cx = 0, cy = 0; P.forEach(p => { cx += p[0]; cy += p[1]; }); cx /= P.length; cy /= P.length;
  let xx = 0, yy = 0, xy = 0; P.forEach(p => { const dx = p[0] - cx, dy = p[1] - cy; xx += dx * dx; yy += dy * dy; xy += dx * dy; });
  const th = 0.5 * Math.atan2(2 * xy, xx - yy);
  return {c:[cx, cy], u:[Math.cos(th), Math.sin(th)]};
}
function skCross(l1, l2){ const d = skCrs(l1.u, l2.u); if (Math.abs(d) < 0.2) return null; const t = skCrs([l2.c[0] - l1.c[0], l2.c[1] - l1.c[1]], l2.u) / d; return [l1.c[0] + t * l1.u[0], l1.c[1] + t * l1.u[1]]; }
function skPerp(p, a, b){ const L = skD(a, b); return L < 1e-6 ? skD(p, a) : Math.abs(skCrs([b[0] - a[0], b[1] - a[1]], [p[0] - a[0], p[1] - a[1]])) / L; }
function skProjT(p, a, b){ const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1; return ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2; }
function skAt(a, b, t){ return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
function skSegDist(p, a, b){ const t = Math.max(0, Math.min(1, skProjT(p, a, b))); return skD(p, skAt(a, b, t)); }
function skSolve3(M, b){
  const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const d = det(M); if (!isFinite(d) || Math.abs(d) < 1e-9) return null;
  return [0, 1, 2].map(k => det(M.map((row, i) => row.map((v, j) => j === k ? b[i] : v))) / d);
}
function skCircle(P){ // best circle (algebraic fit): center, radius, and how far off it is (share of the radius)
  const n = P.length; let mx = 0, my = 0; P.forEach(p => { mx += p[0]; my += p[1]; }); mx /= n; my /= n;
  let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sxz = 0, syz = 0, sz = 0;
  P.forEach(p => { const x = p[0] - mx, y = p[1] - my, z = x * x + y * y; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; sxz += x * z; syz += y * z; sz += z; });
  const s = skSolve3([[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n]], [-sxz, -syz, -sz]); if (!s) return null;
  const cx = -s[0] / 2, cy = -s[1] / 2, r = Math.sqrt(Math.max(0, cx * cx + cy * cy - s[2]));
  if (!(r > 0) || !isFinite(r)) return null;
  let e = 0; P.forEach(p => { const d = Math.hypot(p[0] - mx - cx, p[1] - my - cy) - r; e += d * d; });
  return {c:[cx + mx, cy + my], r, err:Math.sqrt(e / n) / r};
}
// Turning at each point, over a window of w points on each side (radians, signed)
function skTurns(P, closed, w){
  const n = P.length, T = new Array(n).fill(0);
  for (let i = 0; i < n; i++){
    let a = i - w, b = i + w;
    if (closed){ a = ((a % n) + n) % n; b = b % n; }
    else { if (i < 1 || i > n - 2) continue; a = Math.max(0, a); b = Math.min(n - 1, b); }
    const v1 = [P[i][0] - P[a][0], P[i][1] - P[a][1]], v2 = [P[b][0] - P[i][0], P[b][1] - P[i][1]];
    if (!(v1[0] || v1[1]) || !(v2[0] || v2[1])) continue;
    T[i] = Math.atan2(skCrs(v1, v2), skDot(v1, v2));
  }
  return T;
}
function skCorners(P, closed, w, thr){ // sharp turns, one per corner
  const T = skTurns(P, closed, w), n = P.length, idx = [];
  for (let i = 0; i < n; i++){
    const t = Math.abs(T[i]); if (t < thr) continue;
    let top = true;
    for (let k = 1; k <= w && top; k++) for (const s of [-1, 1]){ let j = i + s * k; if (closed) j = ((j % n) + n) % n; else if (j < 0 || j >= n) continue; const tj = Math.abs(T[j]); if (tj > t || (tj === t && s < 0)){ top = false; break; } }
    if (top) idx.push(i);
  }
  return {idx, T};
}
// A tiny hook where the pen lands or lifts is noise
function skTrimHooks(P){
  const L = skLen(P); if (P.length < 6 || L < 30) return P;
  const lim = Math.max(4, Math.min(8, L * 0.06));
  const trim = Q => { const c = skCum(Q); let k = 1; while (k < Q.length - 1 && c[k] < lim) k++;
    let m = k; while (m < Q.length - 1 && c[m] < c[k] + Math.max(10, lim * 2)) m++;
    if (k >= Q.length - 2 || m >= Q.length - 1) return Q;
    return skDot(skU(Q[0], Q[k]), skU(Q[k], Q[m])) < 0.5 ? Q.slice(k) : Q; };
  return trim(trim(P).slice().reverse()).reverse();
}
/* ---- one stroke at a time ---- */
function skAnalyze(P0){
  let P = []; (P0 || []).forEach(p => { const q = [+p[0], +p[1]]; if (isFinite(q[0]) && isFinite(q[1]) && (!P.length || skD(P[P.length - 1], q) > 0.4)) P.push(q); });
  if (!P.length) return {k:'none', P:[], B:skBox([[0, 0]]), L:0};
  const B0 = skBox(P);
  if (P.length < 3 || B0.D < 7) return {k:'dot', c:[B0.cx, B0.cy], P, B:B0, L:skLen(P)};
  P = skTrimHooks(P);
  const B = skBox(P), L = skLen(P), base = {P, B, L};
  const loop = skLoop(P, L, B);
  return Object.assign(loop ? skClosedShape(loop, B) : skOpenShape(P, L, B), base);
}
function skLoop(P, L, B){ // a closed loop, with any overshoot cut off
  if (L < 1.7 * B.D || B.D < 8) return null;
  const c = skCum(P), tol = Math.max(10, 0.22 * B.D); let best = null;
  for (let i = 0; i < P.length && c[i] <= 0.3 * L; i++) for (let j = P.length - 1; j > i && c[j] >= 0.7 * L; j--){ const d = skD(P[i], P[j]); if (!best || d < best.d) best = {d, i, j}; }
  if (!best || best.d > tol) return null;
  const Q = P.slice(best.i, best.j + 1);
  return skLen(Q) >= 1.5 * B.D ? Q : null;
}
function skEllipse(R, D){
  const f = skFit(R), th0 = Math.atan2(f.u[1], f.u[0]), cs = Math.cos(th0), sn = Math.sin(th0);
  const UV = R.map(p => { const dx = p[0] - f.c[0], dy = p[1] - f.c[1]; return [dx * cs + dy * sn, -dx * sn + dy * cs]; });
  const us = UV.map(q => q[0]), vs = UV.map(q => q[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
  const a = (u1 - u0) / 2 || 1, b = (v1 - v0) / 2 || 1, mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
  const c = [f.c[0] + mu * cs - mv * sn, f.c[1] + mu * sn + mv * cs];
  let err = 0; UV.forEach(([u, v]) => { const x = u - mu, y = v - mv, rr = Math.hypot(x / a, y / b) || 1, rho = Math.hypot(x, y); err += Math.abs(rho - rho / rr); });
  return {c, a, b, th:th0, err:err / R.length / D};
}
function skPolyFit(R, idx, closed, D){
  const n = R.length, k = idx.length;
  const segs = closed ? idx.map((s, j) => [s, idx[(j + 1) % k]]) : [[0, k ? idx[0] : n - 1]].concat(idx.map((s, j) => [s, j + 1 < k ? idx[j + 1] : n - 1]));
  const lines = segs.map(([s, e]) => { const cnt = closed ? ((e - s + n) % n || n) : e - s, pts = [];
    for (let t = 1; t < cnt; t++) pts.push(R[(s + t) % n]);
    if (pts.length < 2){ pts.length = 0; pts.push(R[s % n], R[e % n]); }
    return skFit(pts); });
  const onLine = (ln, p) => { const t = (p[0] - ln.c[0]) * ln.u[0] + (p[1] - ln.c[1]) * ln.u[1]; return [ln.c[0] + ln.u[0] * t, ln.c[1] + ln.u[1] * t]; };
  const corner = (l1, l2, raw) => { const x = skCross(l1, l2); return x && skD(x, raw) < 0.2 * D ? x : raw; };
  const V = closed ? lines.map((ln, j) => corner(lines[(j - 1 + k) % k], ln, R[idx[j]]))
    : [onLine(lines[0], R[0])].concat(idx.map((ci, j) => corner(lines[j], lines[j + 1], R[ci])), [onLine(lines[lines.length - 1], R[n - 1])]);
  const sides = closed ? V.map((v, j) => [v, V[(j + 1) % V.length]]) : V.slice(0, -1).map((v, j) => [v, V[j + 1]]);
  let err = 0; R.forEach(p => { let m = Infinity; sides.forEach(([a, b]) => { const dd = skSegDist(p, a, b); if (dd < m) m = dd; }); err += m; });
  const m = V.length, turns = (closed ? V.map((v, j) => j) : V.slice(1, -1).map((v, j) => j + 1)).map(j => { const u1 = skU(V[(j - 1 + m) % m], V[j]), u2 = skU(V[j], V[(j + 1) % m]); return Math.acos(Math.max(-1, Math.min(1, skDot(u1, u2)))); });
  return {V, err:err / R.length / D, turns};
}
function skClosedShape(Q, B){
  const D = B.D; if (D < 12) return {k:'dot', c:[B.cx, B.cy]};
  const R = skResample(Q, 65); R.pop();
  const E = skEllipse(R, D);
  let idx = skCorners(R, true, 2, 0.8).idx, poly = null;
  for (let pass = 0; pass < 6 && idx.length >= 3; pass++){
    poly = skPolyFit(R, idx, true, D);
    let wj = -1; poly.turns.forEach((t, j) => { if (t < 0.44 && (wj < 0 || t < poly.turns[wj])) wj = j; });
    if (wj < 0) break;
    idx = idx.filter((_, j) => j !== wj); poly = null;
  }
  if (idx.length < 3) poly = null;
  const ellOK = E.err < 0.05, polyOK = poly && poly.err < 0.032 && idx.length <= 8;
  if (polyOK && (!ellOK || poly.err < E.err * 0.8)) return skPolyShape(poly.V);
  if (ellOK) return {k:'ellipse', c:E.c, a:E.a, b:E.b, th:E.th};
  if (poly && poly.err < 0.05 && idx.length <= 8) return skPolyShape(poly.V);
  return {k:'ink'};
}
function skPolyShape(V){
  if (V.length === 3) return {k:'tri', V};
  if (V.length === 4){
    const ang = V.map((v, j) => Math.acos(Math.max(-1, Math.min(1, skDot(skU(v, V[(j + 3) % 4]), skU(v, V[(j + 1) % 4]))))) * 180 / Math.PI);
    if (ang.every(a => Math.abs(a - 90) < 17)) return Object.assign({k:'rect'}, skRectOf(V));
  }
  return {k:'poly', V, closed:true};
}
function skRectOf(V){ // a tilted box from its four corners: center, half sizes, and the angle of its sides (screen radians)
  let sx = 0, sy = 0; V.forEach((p, j) => { const q = V[(j + 1) % V.length], a = Math.atan2(q[1] - p[1], q[0] - p[0]); sx += Math.cos(4 * a); sy += Math.sin(4 * a); });
  let phi = Math.atan2(sy, sx) / 4; if (Math.abs(phi) < 6 * Math.PI / 180) phi = 0;
  const c = [V.reduce((s, p) => s + p[0], 0) / V.length, V.reduce((s, p) => s + p[1], 0) / V.length], cs = Math.cos(phi), sn = Math.sin(phi);
  const L = V.map(p => { const dx = p[0] - c[0], dy = p[1] - c[1]; return [dx * cs + dy * sn, -dx * sn + dy * cs]; });
  return {c, hw:L.reduce((s, q) => s + Math.abs(q[0]), 0) / L.length, hh:L.reduce((s, q) => s + Math.abs(q[1]), 0) / L.length, phi};
}
function skOpenShape(P, L, B){
  const a = P[0], b = P[P.length - 1], ch = skD(a, b), D = B.D;
  if (D < 18 && L > 3 * D) return {k:'dot', c:[B.cx, B.cy]}; // a scribbled point
  if (ch > 4){ let dev = 0; P.forEach(p => { const dd = skPerp(p, a, b); if (dd > dev) dev = dd; }); if (ch / L > 0.93 && dev < Math.max(3, 0.075 * ch)) return {k:'line', a:a.slice(), b:b.slice()}; }
  const s = Math.max(1, Math.min(5, L / 80)), n = Math.max(14, Math.round(L / s) + 1), R = skResample(P, n), cum = skCum(R);
  const {idx, T} = skCorners(R, false, 3, 0.87);
  const ar = skArrow1(R, cum, idx, T); if (ar) return ar;
  const os = skOsc(R, idx, T, ch); if (os) return os;
  if (idx.length === 1){ const v = skVee(R, cum, idx[0]); if (v) return v; }
  if (idx.length >= 1 && idx.length <= 6){ const pf = skPolyFit(R, idx, false, D); if (pf.err < 0.03 && pf.turns.every(t => t > 0.35)) return {k:'poly', V:pf.V, closed:false}; }
  if (idx.length === 0){ const cv = skCurve(R, D); if (cv) return cv; }
  return {k:'ink'};
}
function skArrow1(R, cum, idx, T){ // an arrow drawn in one stroke: shaft, then a sharp turn into a short head (or head first)
  const n = R.length, Lr = cum[n - 1];
  for (const c of idx){
    if (Math.abs(T[c]) < 1.75) continue;
    const f = cum[c] / Lr, shaftFirst = f >= 0.45; if (!shaftFirst && f > 0.4) continue;
    const tail = shaftFirst ? R[0] : R[n - 1], shL = shaftFirst ? cum[c] : Lr - cum[c], shC = skD(tail, R[c]);
    if (shC < 18 || shC / shL < 0.9) continue;
    const head = shaftFirst ? R.slice(c) : R.slice(0, c + 1), hL = Lr - shL, hR = Math.max(...head.map(p => skD(p, R[c])));
    if (hL > 0.9 * shL || hR > Math.max(14, 0.5 * shC) || hR < 3) continue;
    return {k:'line', a:tail.slice(), b:R[c].slice(), h1:true};
  }
  return null;
}
function skOsc(R, idx, T, ch){ // zigzags and coils (springs, resistors) and smooth waves
  const n = R.length, Lr = skLen(R); if (Lr < 1.25 * ch || ch < 24) return null;
  let u = skU(R[0], R[n - 1]); const f = skFit(R); if (Math.abs(skDot(f.u, u)) > 0.9) u = skDot(f.u, u) > 0 ? f.u : [-f.u[0], -f.u[1]];
  const nv = [-u[1], u[0]], c0 = R[0];
  const t = R.map(p => (p[0] - c0[0]) * u[0] + (p[1] - c0[1]) * u[1]), o = R.map(p => (p[0] - c0[0]) * nv[0] + (p[1] - c0[1]) * nv[1]);
  const so = o.slice().sort((x, y) => x - y), lo = so[Math.floor(n * 0.08)], hi = so[Math.floor(n * 0.92)], mid = (hi + lo) / 2, amp0 = (hi - lo) / 2;
  const t0 = Math.min(...t), t1 = Math.max(...t), span = t1 - t0;
  if (amp0 < 3 || amp0 > 0.6 * span || span < 24) return null;
  let st = 0, runs = 0, best = -1; const ext = [];
  for (let i = 0; i < n; i++){ const v = o[i] - mid, s = v > amp0 * 0.35 ? 1 : v < -amp0 * 0.35 ? -1 : 0;
    if (s && s !== st){ if (best >= 0) ext.push(best); st = s; runs++; best = i; }
    else if (s && Math.abs(v) > Math.abs(o[best] - mid)) best = i; }
  if (best >= 0) ext.push(best);
  if (runs < 4) return null;
  let back = 0, fwd = 0; for (let i = 1; i < n; i++){ const dt = t[i] - t[i - 1]; if (dt >= 0) fwd += dt; else back -= dt; }
  if (fwd < 0.6 * span) return null;
  const amp = ext.reduce((s2, e) => s2 + Math.abs(o[e] - mid), 0) / ext.length;
  // between two peaks a zigzag runs straight and a wave curves like a cosine: see which fits
  let eLin = 0, eCos = 0;
  for (let k = 1; k < ext.length; k++){ const i1 = ext[k - 1], i2 = ext[k], ta = t[i1], tb = t[i2], va = o[i1], vb = o[i2]; if (Math.abs(tb - ta) < 1e-6) continue;
    for (let j = i1 + 1; j < i2; j++){ const q = Math.max(0, Math.min(1, (t[j] - ta) / (tb - ta))), l = va + (vb - va) * q, c = (va + vb) / 2 + (va - vb) / 2 * Math.cos(Math.PI * q); eLin += (o[j] - l) ** 2; eCos += (o[j] - c) ** 2; } }
  const loops = skCrossings(R) >= 2 || back > 0.4 * fwd, horiz = Math.abs(u[1]) < 0.2, sharp = eCos < 0.7 * eLin ? 0 : 1;
  const A = [c0[0] + u[0] * t0 + nv[0] * mid, c0[1] + u[1] * t0 + nv[1] * mid], Bp = [c0[0] + u[0] * t1 + nv[0] * mid, c0[1] + u[1] * t1 + nv[1] * mid];
  if (!loops && sharp < 0.5 && horiz && runs <= 16){
    const ts = ext.map(e => t[e]).sort((x, y) => x - y), gaps = ts.slice(1).map((x, i) => x - ts[i]), wl = 2 * gaps.reduce((s2, g) => s2 + g, 0) / Math.max(1, gaps.length);
    const x0 = Math.min(A[0], Bp[0]), w = Math.abs(Bp[0] - A[0]), y = (A[1] + Bp[1]) / 2;
    const e0 = ext.slice().sort((i, j) => R[i][0] - R[j][0])[0], crest = R[e0][1] < y;
    return {k:'wave', x:x0, y, w, amp, wl, ph:skN360((crest ? 90 : 270) - 360 * (R[e0][0] - x0) / (wl || 1))};
  }
  return {k:'spring', e0:A, e1:Bp, runs, amp};
}
function skCrossings(R){ // how many times a stroke crosses itself
  let k = 0; const n = R.length;
  for (let i = 0; i < n - 1; i++) for (let j = i + 2; j < n - 1; j++){ const a = R[i], b = R[i + 1], c = R[j], d = R[j + 1], r = [b[0] - a[0], b[1] - a[1]], s2 = [d[0] - c[0], d[1] - c[1]], den = skCrs(r, s2); if (Math.abs(den) < 1e-9) continue;
    const qa = [c[0] - a[0], c[1] - a[1]], t1 = skCrs(qa, s2) / den, t2 = skCrs(qa, r) / den; if (t1 >= 0 && t1 < 1 && t2 >= 0 && t2 < 1) k++; }
  return k;
}
function skVee(R, cum, c){ // one corner and two straight arms
  const n = R.length, v = R[c], a1 = R[0], a2 = R[n - 1], l1 = cum[c], l2 = cum[n - 1] - cum[c], c1 = skD(a1, v), c2 = skD(a2, v);
  if (c1 < 4 || c2 < 4 || c1 / (l1 || 1) < 0.88 || c2 / (l2 || 1) < 0.88) return null;
  const x = c > 2 && c < n - 3 ? skCross(skFit(R.slice(0, c - 1)), skFit(R.slice(c + 2))) : null, vv = x && skD(x, v) < 8 ? x : v.slice();
  const u1 = skU(vv, a1), u2 = skU(vv, a2), s = [u1[0] + u2[0], u1[1] + u2[1]], sl = Math.hypot(s[0], s[1]) || 1;
  return {k:'V', v:vv, a1:a1.slice(), a2:a2.slice(), l1:skD(vv, a1), l2:skD(vv, a2), open:Math.acos(Math.max(-1, Math.min(1, skDot(u1, u2)))) * 180 / Math.PI, dir:[-s[0] / sl, -s[1] / sl]};
}
function skCurve(R, D){ // a smooth curve: a projectile's path, or part of a circle
  const n = R.length, C = skCircle(R), Pb = skParab(R);
  if (Pb && (!C || Pb.rms <= C.err * C.r * 1.25)) return Pb.shape;
  if (C && C.err < 0.06 && C.r < 4 * D && C.r > 4){
    let tot = 0, pos = 0, neg = 0, prev = Math.atan2(-(R[0][1] - C.c[1]), R[0][0] - C.c[0]); const a0 = prev;
    for (let i = 1; i < n; i++){ const a = Math.atan2(-(R[i][1] - C.c[1]), R[i][0] - C.c[0]); let d = a - prev; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; tot += d; if (d >= 0) pos += d; else neg -= d; prev = a; }
    const span = Math.abs(tot) * 180 / Math.PI;
    if (span >= 20 && span <= 330 && Math.min(pos, neg) < 0.12 * (pos + neg)) return {k:'arc', c:C.c, r:C.r, a0:a0 * 180 / Math.PI, a1:(a0 + tot) * 180 / Math.PI};
  }
  return null;
}
function skParab(R){ // y = A·x² + B·x + C, opening down on the page, x always moving one way
  const n = R.length, xs = R.map(p => p[0]), ys = R.map(p => p[1]);
  let dir = 0, bad = 0; for (let i = 1; i < n; i++){ const dx = xs[i] - xs[i - 1]; if (Math.abs(dx) < 0.05) continue; const s = Math.sign(dx); if (!dir) dir = s; else if (s !== dir) bad++; }
  const W = Math.abs(xs[n - 1] - xs[0]); if (!dir || bad > 0.06 * n || W < 40) return null;
  const x0 = xs[0]; let s1 = 0, s2 = 0, s3 = 0, s4 = 0, t0 = 0, t1 = 0, t2 = 0;
  R.forEach(([x, y]) => { const X = x - x0, X2 = X * X; s1 += X; s2 += X2; s3 += X2 * X; s4 += X2 * X2; t0 += y; t1 += X * y; t2 += X2 * y; });
  const sol = skSolve3([[s4, s3, s2], [s3, s2, s1], [s2, s1, n]], [t2, t1, t0]); if (!sol) return null;
  const [A, Bq, Cq] = sol; if (!(A > 0)) return null;
  let e = 0; R.forEach(([x, y]) => { const X = x - x0, d = y - (A * X * X + Bq * X + Cq); e += d * d; }); const rms = Math.sqrt(e / n);
  const H = Math.max(...ys) - Math.min(...ys), sag = Math.max(...R.map(p => skPerp(p, R[0], R[n - 1])));
  if (H < 12 || rms > 0.05 * Math.max(H, 20) || sag < 0.12 * skD(R[0], R[n - 1])) return null;
  const Xv = -Bq / (2 * A), Xe = xs[n - 1] - x0;
  if (dir > 0 ? (Xv < -0.1 * W || Xv > Xe) : (Xv > 0.1 * W || Xv < Xe)) return null;
  return {rms, shape:{k:'parab', x0, y0:Cq, A, dir, ang:skN360(Math.atan2(-dir * Bq, dir) * 180 / Math.PI), yEnd:A * Xe * Xe + Bq * Xe + Cq}};
}
/* ---- the parts already in the drawing, in the same shapes ---- */
function skScene(els){
  const n = drawNum, S = [];
  els.forEach(el => { const t = el.t;
    if (t === 'line' || t === 'rope') S.push({k:t, a:[n(el.x1, 0), n(el.y1, 0)], b:[n(el.x2, 0), n(el.y2, 0)], el});
    else if (t === 'rect' || t === 'cart'){ const b = drawBox(el); S.push({k:'rect', c:[b.x + b.w / 2, b.y + b.h / 2], hw:b.w / 2, hh:b.h / 2, phi:-n(el.rot, 0) * Math.PI / 180, el}); }
    else if (t === 'ellipse'){ const b = drawBox(el); S.push({k:'ellipse', c:[b.x + b.w / 2, b.y + b.h / 2], a:b.w / 2, b:b.h / 2, th:-n(el.rot, 0) * Math.PI / 180, el}); }
    else if (t === 'dot' || t === 'charge') S.push({k:'dot', c:[n(el.x, 0), n(el.y, 0)], r:n(el.r, 5), el});
    else if (t === 'pulley') S.push({k:'pulley', c:[n(el.x, 0), n(el.y, 0)], r:n(el.r, 20), el});
    else if (t === 'incline') S.push(Object.assign({k:'incline', el}, skIncGeo({x:n(el.x, 0), y:n(el.y, 0), w:n(el.w, 200), ang:n(el.ang, 30), flip:!!el.flip})));
    else if (t === 'ground'){ const g = skGroundGeo(el); S.push({k:'ground', a:g.a, b:g.b, nrm:g.nrm, el}); }
    else if (t === 'vector'){ const h = drawVecHead(el, DRAW_CTX); S.push({k:'vector', a:[h[4], h[5]], b:[h[0], h[1]], el}); }
  });
  return S;
}
function skIncGeo(g){ // the slope of a ramp: from the corner with the angle up to the top, and which way is "out"
  const H = g.w * Math.tan(g.ang * Math.PI / 180), top = g.flip ? [g.x, g.y - H] : [g.x + g.w, g.y - H], low = g.flip ? [g.x + g.w, g.y] : [g.x, g.y];
  const nAng = g.flip ? 90 - g.ang : 90 + g.ang;
  return {g, low, top, nAng, nrm:skVec(nAng), corners:[[g.x, g.y], [g.x + g.w, g.y], top]};
}
function skGroundGeo(el){ // a ground part's surface line after its rotation, and the side away from the hatching
  const n = drawNum, x = n(el.x, 0), y = n(el.y, 0), w = n(el.w, 200), hk = n(el.hatch, 10), al = -n(el.rot, 0) * Math.PI / 180, c = [x + w / 2, y + hk / 2];
  const rot = p => { const dx = p[0] - c[0], dy = p[1] - c[1]; return [c[0] + dx * Math.cos(al) - dy * Math.sin(al), c[1] + dx * Math.sin(al) + dy * Math.cos(al)]; };
  return {a:rot([x, y]), b:rot([x + w, y]), nrm:[Math.sin(al), -Math.cos(al)]};
}
function skMk(t, props){ const P = DG_PARTS.find(x => x[0] === t) || []; return Object.assign({id:elId(), t:DG_ALIAS[t] || t}, clone(P[3] || {}), props); }
function skGround(a, b, side, opt){ // a ground part whose surface runs from a to b, hatched on the given side
  let d = skU(a, b); if (skDot([-d[1], d[0]], side) < 0){ const t = a; a = b; b = t; d = [-d[0], -d[1]]; }
  let rot = Math.atan2(-d[1], d[0]) * 180 / Math.PI; const r90 = Math.round(rot / 90) * 90; rot = Math.abs(rot - r90) < 8 ? r90 : Math.round(rot);
  rot = ((rot + 540) % 360) - 180; if (rot === -180) rot = 180;
  const w = Math.max(20, opt.sn(skD(a, b))), hk = 10, al = -rot * Math.PI / 180, M = skMid(a, b);
  const c = [M[0] - hk / 2 * Math.sin(al), M[1] + hk / 2 * Math.cos(al)];
  return skMk('ground', Object.assign({x:DR(c[0] - w / 2), y:DR(c[1] - hk / 2), w}, rot ? {rot} : {}));
}
/* ---- reading the strokes together ---- */
function skRecognize(strokes, sceneEls, opt){
  opt = Object.assign({snap:true, grid:10, circuit:false}, opt || {});
  opt.sn = v => opt.snap ? Math.round(v / opt.grid) * opt.grid : DR(v);
  const prims = strokes.map(s => Object.assign(skAnalyze(s.pts), {src:[s.id]}));
  const scene = skScene(sceneEls), out = [], changed = [];
  const add = (el, layer, noun, src) => { out.push({el, layer, noun}); (src || []).forEach(p => { p.used = true; }); };
  skDashes(prims);
  skHeads(prims, scene, changed);
  skHatches(prims, scene, add, changed, opt);
  skCharges(prims, add);
  skChains(prims);
  skInk(prims);
  skAxes(prims, scene, add, opt);
  skPulleys(prims, scene, add, changed);
  skTris(prims, opt);
  skAngles(prims, scene, add, changed);
  skPlace(prims, scene, out);
  skForces(prims, scene, add, opt);
  prims.forEach(p => { if (!p.used && p.k !== 'ink' && p.k !== 'none'){ const b = skBuild(p, opt); if (b) add(b.el, b.layer, b.noun, [p]); } });
  const keep = prims.filter(p => !p.used && p.k === 'ink').flatMap(p => p.src);
  return {add:out, changed, keep, inkCount:keep.length};
}
// Short strokes in a row along one line: a dashed line
function skDashes(prims){
  const ds = prims.filter(p => !p.used && p.k === 'line' && !p.h1 && skD(p.a, p.b) >= 3 && skD(p.a, p.b) <= 30);
  if (ds.length < 3) return;
  const done = new Set();
  ds.forEach(seed => { if (done.has(seed)) return;
    const u = skU(seed.a, seed.b), grp = ds.filter(q => !done.has(q) && Math.abs(skDot(skU(q.a, q.b), u)) > 0.97 && skPerp(skMid(q.a, q.b), seed.a, seed.b) < 5);
    if (grp.length < 3) return;
    const ts = grp.flatMap(q => [q.a, q.b]).map(p => (p[0] - seed.a[0]) * u[0] + (p[1] - seed.a[1]) * u[1]), t0 = Math.min(...ts), t1 = Math.max(...ts);
    const segL = grp.reduce((s, q) => s + skD(q.a, q.b), 0); if (segL > 0.85 * (t1 - t0) || (t1 - t0) > 6 * segL) return; // there must be gaps, but not huge ones
    const f = skFit(grp.flatMap(q => [q.a, q.b])), dir = skDot(f.u, u) > 0 ? f.u : [-f.u[0], -f.u[1]];
    const at = t => { const p = [seed.a[0] + u[0] * t, seed.a[1] + u[1] * t], k = (p[0] - f.c[0]) * dir[0] + (p[1] - f.c[1]) * dir[1]; return [f.c[0] + dir[0] * k, f.c[1] + dir[1] * k]; };
    grp.forEach(q => { done.add(q); q.used = true; });
    prims.push({k:'line', a:at(t0), b:at(t1), dash:'7 5', src:grp.flatMap(q => q.src), B:skBox(grp.flatMap(q => [q.a, q.b]))});
  });
}
// Arrowheads: a V near the end of a line (or two short barbs) makes it an arrow
function skHeads(prims, scene, changed){
  const shafts = [];
  const both = (owner, a, b, ends = [0, 1]) => { const L = skD(a, b); if (ends.includes(1)) shafts.push({owner, end:1, E:b, out:skU(a, b), L}); if (ends.includes(0)) shafts.push({owner, end:0, E:a, out:skU(b, a), L}); };
  prims.forEach(p => { if (p.used) return;
    if (p.k === 'line') both(p, p.a, p.b);
    else if (p.k === 'poly' && !p.closed){ const V = p.V; shafts.push({owner:p, end:1, E:V[V.length - 1], out:skU(V[V.length - 2], V[V.length - 1]), L:skD(V[V.length - 2], V[V.length - 1])}, {owner:p, end:0, E:V[0], out:skU(V[1], V[0]), L:skD(V[0], V[1])}); }
    else if (p.k === 'arc'){ [0, 1].forEach(end => { const ang = end ? p.a1 : p.a0, E = [p.c[0] + p.r * Math.cos(ang * Math.PI / 180), p.c[1] - p.r * Math.sin(ang * Math.PI / 180)], s = Math.sign(p.a1 - p.a0) * (end ? 1 : -1), tg = skVec(ang + 90 * s); shafts.push({owner:p, end, E, out:tg, L:p.r * Math.abs(p.a1 - p.a0) * Math.PI / 180}); }); }
  });
  scene.forEach(s => { if (s.k === 'line') both(s, s.a, s.b, [s.el.a1 ? null : 1, s.el.a0 ? null : 0]); });
  const setHead = (sh, tip) => { const o = sh.owner;
    if (o.el){ o.el[sh.end ? 'a1' : 'a0'] = true; changed.push({noun:'arrow', el:o.el}); return; }
    if (o.k === 'line'){ o[sh.end ? 'h1' : 'h0'] = true; if (tip){ const a = sh.end ? o.a : o.b, b = sh.end ? o.b : o.a, t = skProjT(tip, a, b); if (t > 0.6 && t < 1.4){ const q = skAt(a, b, t); if (sh.end) o.b = q; else o.a = q; } } }
    else o.head = sh.end; };
  prims.forEach(v => {
    if (v.used || v.k !== 'V' || v.open < 15 || v.open > 125) return;
    const lm = Math.max(v.l1, v.l2); if (lm > 70 || Math.min(v.l1, v.l2) < 4 || lm > 3 * Math.min(v.l1, v.l2)) return;
    let best = null;
    shafts.forEach(sh => { if (sh.owner === v || sh.owner.used || sh.L < lm * 1.2) return;
      const d = skD(sh.E, v.v), tol = Math.max(10, 0.6 * lm), al = skDot(v.dir, sh.out); if (d > tol || al < 0.8) return;
      const sc = d / tol - al; if (!best || sc < best.sc) best = {sh, sc}; });
    if (best){ v.used = true; setHead(best.sh, v.v); }
  });
  const barbs = prims.filter(p => !p.used && p.k === 'line' && !p.h1 && skD(p.a, p.b) <= 40);
  shafts.forEach(sh => { if (sh.owner.used || (sh.owner.k === 'line' && !sh.owner.el && sh.owner[sh.end ? 'h1' : 'h0'])) return;
    const found = [];
    barbs.forEach(bb => { if (bb.used || bb === sh.owner) return; const L = skD(bb.a, bb.b); if (sh.L < 2 * L) return;
      const tol = Math.max(7, 0.35 * L); let far; if (skD(bb.a, sh.E) <= tol) far = bb.b; else if (skD(bb.b, sh.E) <= tol) far = bb.a; else return;
      const u = skU(sh.E, far), c = skDot(u, [-sh.out[0], -sh.out[1]]); if (c < 0.45 || c > 0.985) return;
      found.push({bb, side:Math.sign(skCrs(sh.out, u))}); });
    const l = found.find(f => f.side < 0), r = found.find(f => f.side > 0);
    if (l && r){ l.bb.used = r.bb.used = true; setHead(sh, null); }
  });
}
// Short slanted strokes along one side of a line: the ground, a wall or a ceiling
function skHatches(prims, scene, add, changed, opt){
  const surfs = prims.filter(p => !p.used && p.k === 'line' && !p.h0 && !p.h1 && skD(p.a, p.b) >= 40).map(p => ({p, a:p.a, b:p.b}))
    .concat(scene.filter(s => s.k === 'line' && !s.el.a0 && !s.el.a1 && skD(s.a, s.b) >= 30).map(s => ({s, a:s.a, b:s.b})));
  surfs.forEach(sf => { if (sf.p && sf.p.used) return;
    const u = skU(sf.a, sf.b), nrm = [-u[1], u[0]], hs = {1:[], '-1':[]};
    prims.forEach(h => { if (h.used || h === sf.p) return;
      if (h.k === 'line' && !h.h0 && !h.h1){ const hl = skD(h.a, h.b); if (hl < 4 || hl > 35) return;
        const da = skSegDist(h.a, sf.a, sf.b), db = skSegDist(h.b, sf.a, sf.b), near = da < db ? h.a : h.b, far = da < db ? h.b : h.a;
        if (Math.min(da, db) > 7) return; const t = skProjT(near, sf.a, sf.b); if (t < -0.05 || t > 1.05) return;
        const side = skDot([far[0] - near[0], far[1] - near[1]], nrm); if (Math.abs(side) < 3 || Math.abs(skDot(skU(h.a, h.b), u)) > 0.94) return;
        hs[side > 0 ? 1 : -1].push(h); }
      else if (h.k === 'spring' || h.k === 'wave'){ const A = h.k === 'spring' ? h.e0 : [h.x, h.y], Bp = h.k === 'spring' ? h.e1 : [h.x + h.w, h.y];
        if (Math.abs(skDot(skU(A, Bp), u)) < 0.95) return; const m = skMid(A, Bp), off = skDot([m[0] - sf.a[0], m[1] - sf.a[1]], nrm);
        if (Math.abs(Math.abs(off) - h.amp) > 8) return; const t = skProjT(m, sf.a, sf.b); if (t < 0 || t > 1) return;
        hs[off > 0 ? 1 : -1].push(h, h); }
    });
    const side = hs[1].length >= 2 ? 1 : hs[-1].length >= 2 ? -1 : 0; if (!side) return;
    hs[side].forEach(h => { h.used = true; });
    const el = skGround(sf.a, sf.b, side > 0 ? nrm : [-nrm[0], -nrm[1]], opt);
    const r = +el.rot || 0, noun = r === 0 ? 'floor' : Math.abs(r) === 180 ? 'ceiling' : Math.abs(r) === 90 ? 'wall' : 'surface';
    if (sf.p) add(el, 1, noun, [sf.p]);
    else { el.id = sf.s.el.id; changed.push({noun, replace:sf.s.el, el}); sf.s.k = 'ground-done'; }
  });
}
// A circle with + or − inside: a charge
function skCharges(prims, add){
  prims.filter(p => !p.used && p.k === 'ellipse').forEach(c => {
    const r = (c.a + c.b) / 2; if (Math.abs(c.a - c.b) > 0.3 * r || r < 7 || r > 45) return;
    const ins = prims.filter(l => !l.used && l.k === 'line' && !l.h1 && skD(skMid(l.a, l.b), c.c) < 0.6 * r && skD(l.a, l.b) > 0.4 * r && skD(l.a, l.b) < 1.9 * r);
    const hz = ins.filter(l => Math.abs(skU(l.a, l.b)[1]) < 0.35), vt = ins.filter(l => Math.abs(skU(l.a, l.b)[0]) < 0.35);
    const sign = hz.length && vt.length ? '+' : hz.length === 1 && ins.length === 1 ? '-' : null; if (!sign) return;
    add(skMk('charge', {x:DR(c.c[0]), y:DR(c.c[1]), r:Math.max(10, Math.round(r)), sign}), 5, sign === '+' ? 'positive charge' : 'negative charge', [c].concat(sign === '+' ? [hz[0], vt[0]] : [hz[0]]));
  });
}
// Three or four lines that meet end to end: one closed shape
function skChains(prims){
  const ls = prims.filter(p => !p.used && p.k === 'line' && !p.h0 && !p.h1 && skD(p.a, p.b) >= 15); if (ls.length < 3) return;
  const meet = (l1, e1, l2, e2) => { const p1 = e1 ? l1.b : l1.a, p2 = e2 ? l2.b : l2.a, x = skCross({c:l1.a, u:skU(l1.a, l1.b)}, {c:l2.a, u:skU(l2.a, l2.b)}) || skMid(p1, p2);
    const t1 = Math.max(12, 0.2 * skD(l1.a, l1.b)), t2 = Math.max(12, 0.2 * skD(l2.a, l2.b)); return skD(x, p1) <= t1 && skD(x, p2) <= t2 ? x : null; };
  const tryLoop = set => { const V = []; let cur = 0, end = 1; const seen = new Set([0]);
    for (let step = 0; step < set.length; step++){
      let nxt = null; for (let j = 0; j < set.length && !nxt; j++){ if (j === cur || (seen.has(j) && !(j === 0 && step === set.length - 1))) continue; for (const e of [0, 1]){ const x = meet(set[cur], end, set[j], e); if (x){ nxt = {j, e, x}; break; } } }
      if (!nxt) return null; V.push(nxt.x); if (nxt.j === 0) return step === set.length - 1 && nxt.e === 0 ? V : null; seen.add(nxt.j); cur = nxt.j; end = 1 - nxt.e; }
    return null; };
  const pick = (k, from, acc, res) => { if (acc.length === k){ res.push(acc.slice()); return; } for (let i = from; i < ls.length; i++){ acc.push(ls[i]); pick(k, i + 1, acc, res); acc.pop(); } };
  [3, 4].forEach(k => { if (ls.length < k || ls.length > 12) return; const combos = []; pick(k, 0, [], combos);
    combos.forEach(set => { if (set.some(l => l.used)) return; const V = tryLoop(set); if (!V) return;
      const sh = skPolyShape(V); set.forEach(l => { l.used = true; });
      prims.push(Object.assign(sh, {src:set.flatMap(l => l.src), B:skBox(V), P:V})); });
  });
}
// Little strokes close together are handwriting: keep them as drawn
function skInk(prims){
  const small = p => !p.used && p.B && p.k !== 'none' && (p.k === 'ink' || p.B.D < 40);
  const cand = prims.filter(small), near = (p, q) => { const a = p.B, b = q.B, g = 8; return a.x - g <= b.x + b.w && b.x - g <= a.x + a.w && a.y - g <= b.y + b.h && b.y - g <= a.y + a.h; };
  const grp = new Map(); cand.forEach(p => grp.set(p, [p]));
  cand.forEach((p, i) => cand.slice(i + 1).forEach(q => { if (near(p, q)){ const gp = grp.get(p), gq = grp.get(q); if (gp !== gq){ gq.forEach(x => { gp.push(x); grp.set(x, gp); }); } } }));
  new Set(grp.values()).forEach(g => { const bb = skBox(g.flatMap(p => [[p.B.x, p.B.y], [p.B.x + p.B.w, p.B.y + p.B.h]]));
    if (g.length >= 2 && bb.D < 120) g.forEach(p => { p.k = 'ink'; });
    else if (g.length === 1){ const p = g[0]; if (p.k === 'V' || (p.k === 'poly' && !p.closed) || (p.k === 'line' && skD(p.a, p.b) < 10 && !p.h1 && !p.h0) || (p.k === 'arc' && p.r < 10)) p.k = 'ink'; } });
}
// An L: axes for a graph (unless something rests on it, then it's a floor and a wall)
function skAxes(prims, scene, add, opt){
  const objs = prims.filter(p => !p.used && (p.k === 'rect' || p.k === 'ellipse')).concat(scene.filter(s => s.k === 'rect' || s.k === 'ellipse'));
  const tryL = (corner, up, right, src) => {
    if (up[1] > corner[1] - 50 || right[0] < corner[0] + 50) return false;
    if (objs.some(o => skInside(o, corner, 6))) return false;
    if (prims.filter(q => !q.used && q.k === 'line' && !src.includes(q) && (skD(q.a, corner) < 14 || skD(q.b, corner) < 14)).length) return false;
    const H = corner[1] - up[1], W = right[0] - corner[0]; if (H > 4 * W || W > 5 * H) return false;
    if (objs.some(o => { const b = o.k === 'rect' ? o.c[1] + o.hh : o.c[1] + (o.b || o.r || 0); const l = o.k === 'rect' ? o.c[0] - o.hw : o.c[0] - (o.a || o.r || 0);
      return (Math.abs(b - corner[1]) < 12 && o.c[0] > corner[0] && o.c[0] < right[0]) || (Math.abs(l - corner[0]) < 12 && o.c[1] < corner[1] && o.c[1] > up[1]); })) return false;
    add(skMk('axes', {x:opt.sn(corner[0]), y:opt.sn(up[1]), w:opt.sn(W), h:opt.sn(H)}), 0, 'set of axes', src); return true; };
  const isUp = (from, to) => { const u = skU(from, to); return u[1] < -0.97; }, isRight = (from, to) => { const u = skU(from, to); return u[0] > 0.97; };
  prims.forEach(p => { if (p.used) return;
    if (p.k === 'V' && p.open > 70 && p.open < 110){ const [e1, e2] = isUp(p.v, p.a1) ? [p.a1, p.a2] : [p.a2, p.a1]; if (isUp(p.v, e1) && isRight(p.v, e2)) tryL(p.v, e1, e2, [p]); }
    else if (p.k === 'poly' && !p.closed && p.V.length === 3){ const [a, v, b] = p.V, [e1, e2] = isUp(v, a) ? [a, b] : [b, a]; if (isUp(v, e1) && isRight(v, e2)) tryL(v, e1, e2, [p]); }
  });
  const ls = prims.filter(p => !p.used && p.k === 'line' && skD(p.a, p.b) >= 50);
  ls.forEach(v => { if (v.used) return; const vu = skU(v.a, v.b); if (Math.abs(vu[0]) > 0.17) return;
    const vb = v.a[1] > v.b[1] ? v.a : v.b, vt = vb === v.a ? v.b : v.a;
    ls.forEach(h => { if (h.used || v.used || h === v) return; const hu = skU(h.a, h.b); if (Math.abs(hu[1]) > 0.17) return;
      const hl = h.a[0] < h.b[0] ? h.a : h.b, hr = hl === h.a ? h.b : h.a; if (skD(hl, vb) > 14) return;
      const corner = [vb[0], hl[1]]; if ((v.h0 || v.h1) && skD(v.h1 ? v.b : v.a, vt) > 1) return; tryL(corner, [vb[0], vt[1]], [hr[0], hl[1]], [v, h]); }); });
}
// A circle with a rope running off its side: a pulley
function skPulleys(prims, scene, add, changed){
  const circ = prims.filter(p => !p.used && p.k === 'ellipse' && Math.abs(p.a - p.b) < 0.25 * Math.max(p.a, p.b)).map(p => ({p, c:p.c, r:(p.a + p.b) / 2}))
    .concat(scene.filter(s => s.k === 'pulley' || (s.k === 'ellipse' && Math.abs(s.a - s.b) < 0.25 * Math.max(s.a, s.b))).map(s => ({s, c:s.c, r:s.k === 'pulley' ? s.r : (s.a + s.b) / 2})));
  circ.forEach(C => { if (C.r < 8 || C.r > 60 || (C.p && C.p.used)) return;
    const ropes = [];
    prims.forEach(l => { if (l.used || l.k !== 'line' || l.h0 || l.h1) return;
      [[l.a, 'a'], [l.b, 'b']].forEach(([e, key]) => { if (ropes.some(r => r.l === l)) return; const d = skD(e, C.c); if (d < 0.5 * C.r || d > 1.6 * C.r) return;
        const u = skU(l.a, l.b), off = skCrs(u, [C.c[0] - l.a[0], C.c[1] - l.a[1]]); if (Math.abs(Math.abs(off) - C.r) > Math.max(5, 0.3 * C.r)) return;
        const t = skDot([C.c[0] - l.a[0], C.c[1] - l.a[1]], u), T = [l.a[0] + u[0] * t, l.a[1] + u[1] * t]; if (skD(e, T) > Math.max(10, 0.8 * C.r)) return;
        const tp = [C.c[0] + (T[0] - C.c[0]) / (skD(T, C.c) || 1) * C.r, C.c[1] + (T[1] - C.c[1]) / (skD(T, C.c) || 1) * C.r]; ropes.push({l, key, tp}); }); });
    if (!ropes.length) return;
    let mount = 0; const mt = prims.find(l => !l.used && l.k === 'line' && !ropes.some(r => r.l === l) && Math.abs(skU(l.a, l.b)[0]) < 0.26 && [l.a, l.b].some(e => skD(e, C.c) < 0.5 * C.r || skD(e, [C.c[0], C.c[1] - C.r]) < 0.4 * C.r));
    if (mt){ const top = mt.a[1] < mt.b[1] ? mt.a : mt.b; if (top[1] < C.c[1] - C.r){ mount = Math.round(C.c[1] - C.r - top[1]); mt.used = true; mt.src.forEach(() => {}); C.mountSrc = mt; } }
    ropes.forEach(r => { r.l[r.key] = r.tp; r.l.rope = true; });
    if (C.p){ add(skMk('pulley', {x:DR(C.c[0]), y:DR(C.c[1]), r:Math.round(C.r), mount}), 3, 'pulley', [C.p].concat(mt ? [mt] : [])); C.p.pul = true; }
    else if (C.s.k === 'ellipse'){ const el = skMk('pulley', {x:DR(C.c[0]), y:DR(C.c[1]), r:Math.round(C.r), mount}); el.id = C.s.el.id; changed.push({noun:'pulley', replace:C.s.el, el}); C.s.k = 'pulley'; C.s.r = C.r; }
    else if (mount && !C.s.el.mount){ C.s.el.mount = mount; }
  });
}
// A triangle with a flat bottom and one upright side: a ramp
function skTris(prims, opt){
  prims.forEach(p => { if (p.used || p.k !== 'tri') return; const g = skIncline(p.V); if (!g) return;
    g.ang = Math.max(5, Math.min(75, Math.round(g.ang / 5) * 5)); g.x = opt.sn(g.x); g.y = opt.sn(g.y); g.w = Math.max(20, opt.sn(g.w));
    p.k = 'incline'; Object.assign(p, skIncGeo(g)); });
}
function skIncline(V){
  for (let i = 0; i < 3; i++){
    const a = V[i], b = V[(i + 1) % 3], apex = V[(i + 2) % 3], an = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI) % 180;
    if (Math.min(an, 180 - an) > 10) continue;
    const baseY = (a[1] + b[1]) / 2; if (apex[1] > baseY - 12) continue;
    const L = a[0] < b[0] ? a : b, R = a[0] < b[0] ? b : a, W = R[0] - L[0], nearR = Math.abs(apex[0] - R[0]) < 0.15 * W, nearL = Math.abs(apex[0] - L[0]) < 0.15 * W;
    if (!nearR && !nearL) continue;
    const flip = nearL && !nearR, vx = flip ? R[0] : L[0], w = Math.abs(apex[0] - vx);
    return {x:flip ? apex[0] : L[0], y:baseY, w, ang:Math.atan2(baseY - apex[1], w) * 180 / Math.PI, flip};
  }
  return null;
}
// A small arc where two lines meet: an angle mark (a very flat one may have been read as a short line)
function skAngles(prims, scene, add, changed){
  const V = []; // corners: the point, the directions of the lines leaving it, and the ramp it belongs to
  prims.forEach(p => { if (p.k === 'incline' && !p.used) V.push({p:p.low, dirs:[p.g.flip ? 180 : 0, skDeg(p.low, p.top)], inc:p}); });
  scene.forEach(s => { if (s.k === 'incline') V.push({p:s.low, dirs:[s.g.flip ? 180 : 0, skDeg(s.low, s.top)], inc:s}); });
  const segs = prims.filter(p => !p.used && p.k === 'line' && skD(p.a, p.b) > 40).map(p => [p.a, p.b]).concat(scene.filter(s => s.k === 'line' || s.k === 'rope' || s.k === 'vector').map(s => [s.a, s.b]));
  segs.forEach(([a, b], i) => segs.slice(i + 1).forEach(([c, d]) => { const x = skCross({c:a, u:skU(a, b)}, {c, u:skU(c, d)}); if (!x) return;
    if (skSegDist(x, a, b) > 8 || skSegDist(x, c, d) > 8) return;
    const dirs = []; [a, b, c, d].forEach(e => { if (skD(e, x) > 12) dirs.push(skDeg(x, e)); });
    V.push({p:x, dirs}); }));
  if (!V.length) return;
  const mark = (p, c, r, a0, a1, v) => {
    if (v.inc){ p.used = true; if (v.inc.el && v.inc.el.arc === false){ v.inc.el.arc = true; changed.push({noun:'angle mark', el:v.inc.el}); } return; }
    const nice = a => { const r = Math.round(a / 15) * 15; return skN360(Math.abs(a - r) < 3 ? r : DR(a)); }, snapA = a => { let m = null; v.dirs.forEach(dd => { const df = skDiff(a, dd); if (df < 15 && (!m || df < m.df)) m = {df, dd}; }); return m ? nice(m.dd) : Math.round(a); };
    let s0 = snapA(skN360(a0)), s1 = snapA(skN360(a1)); if (skN360(s1 - s0) > 180){ const t = s0; s0 = s1; s1 = t; } // the short way round, counterclockwise
    if (s1 < s0) s1 += 360;
    add(skMk('arc', {x:DR(c[0]), y:DR(c[1]), r:Math.max(10, Math.round(r)), a0:s0, a1:s1}), 5, 'angle mark', [p]); };
  prims.forEach(p => { if (p.used) return;
    if (p.k === 'arc'){ if (Math.abs(p.a1 - p.a0) > 150 || p.r < 6 || p.r > 90) return;
      let best = null; V.forEach(v => { const d = skD(v.p, p.c); if (d < Math.max(10, 0.5 * p.r) && (!best || d < best.d)) best = {v, d}; });
      if (!best) return; const c = best.v.p, r = p.P && p.P.length ? p.P.reduce((s2, q) => s2 + skD(q, c), 0) / p.P.length : p.r;
      const e0 = p.P && p.P.length ? p.P[0] : [p.c[0] + p.r * Math.cos(p.a0 * Math.PI / 180), p.c[1] - p.r * Math.sin(p.a0 * Math.PI / 180)], e1 = p.P && p.P.length ? p.P[p.P.length - 1] : [p.c[0] + p.r * Math.cos(p.a1 * Math.PI / 180), p.c[1] - p.r * Math.sin(p.a1 * Math.PI / 180)];
      mark(p, c, r, skDeg(c, e0), skDeg(c, e1), best.v); }
    else if (p.k === 'line' && !p.h0 && !p.h1){ const len = skD(p.a, p.b); if (len < 6 || len > 70) return;
      let best = null; V.forEach(v => { const d1 = skD(v.p, p.a), d2 = skD(v.p, p.b), r = (d1 + d2) / 2; if (r < 10 || r > 90 || Math.abs(d1 - d2) > 0.3 * r) return;
        const a1 = skDeg(v.p, p.a), a2 = skDeg(v.p, p.b); if (!v.dirs.some(dd => skDiff(dd, a1) < 15) || !v.dirs.some(dd => skDiff(dd, a2) < 15) || skDiff(a1, a2) < 8) return;
        if (!best || r < best.r) best = {v, r, a1, a2}; });
      if (best) mark(p, best.v.p, best.r, best.a1, best.a2, best.v); }
  });
}
// Blocks and balls drawn near a floor or a ramp sit on it
function skSurfaces(prims, scene, out){
  const S = [], up = [0, -1];
  const inc = (low, top, nrm, ref) => S.push({a:low, b:top, nrm, ref});
  prims.forEach(p => { if (p.k === 'incline' && !p.used) inc(p.low, p.top, p.nrm, p); });
  scene.forEach(s => { if (s.k === 'incline') inc(s.low, s.top, s.nrm, s); if (s.k === 'ground') S.push({a:s.a, b:s.b, nrm:s.nrm, ref:s}); if (s.k === 'line' && Math.abs(skU(s.a, s.b)[1]) < 0.1) S.push({a:s.a, b:s.b, nrm:up, ref:s}); });
  prims.forEach(p => { if (!p.used && p.k === 'line' && !p.h0 && !p.h1 && Math.abs(skU(p.a, p.b)[1]) < 0.1 && skD(p.a, p.b) >= 30) S.push({a:p.a, b:p.b, nrm:up, ref:p}); });
  out.forEach(o => { if (o.el.t === 'ground'){ const g = skGroundGeo(o.el); S.push({a:g.a, b:g.b, nrm:g.nrm, ref:o}); } });
  return S;
}
function skContact(o, sf){ // how far an object's bottom (toward the surface) is from it; null when it isn't resting there
  const u = skU(sf.a, sf.b), n = sf.nrm;
  let foot, half;
  if (o.k === 'rect'){ const ax = [Math.cos(o.phi || 0), Math.sin(o.phi || 0)], ay = [-ax[1], ax[0]];
    const sides = [[ay, o.hh, o.hw], [[-ay[0], -ay[1]], o.hh, o.hw], [ax, o.hw, o.hh], [[-ax[0], -ax[1]], o.hw, o.hh]];
    const best = sides.reduce((m, s) => skDot(s[0], n) < skDot(m[0], n) ? s : m); if (skDot(best[0], n) > -0.95) return null;
    foot = [o.c[0] + best[0][0] * best[1], o.c[1] + best[0][1] * best[1]]; half = best[2]; }
  else if (o.k === 'ellipse'){ const r = (o.a + o.b) / 2; foot = [o.c[0] - n[0] * r, o.c[1] - n[1] * r]; half = 0; }
  else return null;
  const d = skDot([foot[0] - sf.a[0], foot[1] - sf.a[1]], n), t = skDot([foot[0] - sf.a[0], foot[1] - sf.a[1]], u), L = skD(sf.a, sf.b);
  if (t < -half * 0.5 || t > L + half * 0.5) return null;
  return {d, u};
}
function skPlace(prims, scene, out){
  const S = skSurfaces(prims, scene, out);
  const objs = prims.filter(p => !p.used && (p.k === 'rect' || p.k === 'ellipse')).concat(scene.filter(s => s.k === 'rect' || s.k === 'ellipse'));
  objs.forEach(o => { let best = null;
    S.forEach(sf => { if (sf.ref === o) return;
      if (o.k === 'rect' && !o.el){ const sa = Math.atan2(sf.b[1] - sf.a[1], sf.b[0] - sf.a[0]); let dphi = ((o.phi - sa) % (Math.PI / 2) + Math.PI * 2.5) % (Math.PI / 2); if (dphi > Math.PI / 4) dphi -= Math.PI / 2; if (Math.abs(dphi) > 18 * Math.PI / 180) return; }
      const tryO = o.k === 'rect' && !o.el ? Object.assign({}, o, {phi:skSnapPhi(o.phi, sf)}) : o, c = skContact(tryO, sf); if (!c) return;
      const sink = o.k === 'rect' ? Math.min(o.hw, o.hh) : (o.a + o.b) / 2; // drawn a little into the surface still counts
      if (o.el ? Math.abs(c.d) > 4 : c.d > 18 || c.d < -(0.8 * sink + 8)) return;
      if (!best || Math.abs(c.d) < Math.abs(best.c.d)) best = {sf, c, phi:tryO.phi}; });
    if (!best) return;
    o.on = {nrm:best.sf.nrm, nAng:skDeg([0, 0], best.sf.nrm), along:best.c.u, ramp:!!(best.sf.ref && best.sf.ref.k === 'incline')};
    if (!o.el){ o.c0 = o.c.slice(); o.phi0 = o.phi; if (o.k === 'rect') o.phi = best.phi; o.c = [o.c[0] - best.sf.nrm[0] * best.c.d, o.c[1] - best.sf.nrm[1] * best.c.d]; o.placed = true; }
  });
}
function skSnapPhi(phi, sf){ // turn a box to lie flat along a surface, keeping it as close as possible to how it was drawn
  const sa = Math.atan2(sf.b[1] - sf.a[1], sf.b[0] - sf.a[0]); let best = phi, bd = Infinity;
  for (let k = -4; k <= 4; k++){ const c = sa + k * Math.PI / 2, d = Math.abs(c - phi); if (d < bd){ bd = d; best = c; } }
  while (best > Math.PI / 2) best -= Math.PI; while (best <= -Math.PI / 2) best += Math.PI;
  if (Math.abs(best) > Math.PI / 4){ best += best > 0 ? -Math.PI / 2 : Math.PI / 2; } // keep the angle small; the box's sides swap
  return best;
}
// Arrows that start on an object are forces on it, named the usual way
function skInside(o, p, m = 0){
  const dx = p[0] - o.c[0], dy = p[1] - o.c[1];
  if (o.k === 'rect'){ const cs = Math.cos(o.phi || 0), sn = Math.sin(o.phi || 0), lx = dx * cs + dy * sn, ly = -dx * sn + dy * cs; return Math.abs(lx) <= o.hw + m && Math.abs(ly) <= o.hh + m; }
  if (o.k === 'ellipse'){ const cs = Math.cos(o.th || 0), sn = Math.sin(o.th || 0), lx = dx * cs + dy * sn, ly = -dx * sn + dy * cs; return Math.hypot(lx / Math.max(1, o.a + m), ly / Math.max(1, o.b + m)) <= 1; }
  if (o.k === 'dot' || o.k === 'point') return Math.hypot(dx, dy) <= (o.r || 5) + m + 8;
  return false;
}
const skArea = o => o.k === 'rect' ? 4 * o.hw * o.hh : o.k === 'ellipse' ? Math.PI * o.a * o.b : 50;
function skForces(prims, scene, add, opt){
  const arrows = prims.filter(p => !p.used && p.k === 'line' && !!p.h1 !== !!p.h0 && !p.rope);
  arrows.forEach(p => { if (p.h0){ const t = p.a; p.a = p.b; p.b = t; p.h1 = true; p.h0 = false; } });
  const objs = prims.filter(p => !p.used && (p.k === 'rect' || p.k === 'ellipse' || p.k === 'dot')).concat(scene.filter(s => s.k === 'rect' || s.k === 'ellipse' || s.k === 'dot'));
  const inks = prims.filter(p => p.k === 'ink' && p.B);
  const groups = new Map(), loose = [], drawn = o => o.c0 ? Object.assign({}, o, {c:o.c0, phi:o.phi0}) : o; // arrows were drawn on the object where it was drawn
  arrows.forEach(ar => { let best = null, push = false;
    objs.forEach(o => { if (skInside(drawn(o), ar.a, 6) && !skInside(drawn(o), ar.b, -3) && (!best || skArea(o) < skArea(best))) best = o; });
    if (!best) objs.forEach(o => { if (!skInside(drawn(o), ar.a, 0) && skInside(drawn(o), ar.b, 4) && (!best || skArea(o) < skArea(best))){ best = o; push = true; } });
    if (best){ ar.push = push; if (!groups.has(best)) groups.set(best, []); groups.get(best).push(ar); } else loose.push(ar); });
  // arrows from one shared point: a point object
  loose.forEach(ar => { if (ar.grouped) return; const mates = loose.filter(q => !q.grouped && skD(q.a, ar.a) < 14); if (mates.length < 2) return;
    const c = [mates.reduce((s, q) => s + q.a[0], 0) / mates.length, mates.reduce((s, q) => s + q.a[1], 0) / mates.length];
    const dot = objs.find(o => o.k === 'dot' && skD(o.c, c) < 14), pt = dot || {k:'point', c, r:0};
    mates.forEach(q => { q.grouped = true; }); if (!groups.has(pt)) groups.set(pt, []); groups.get(pt).push(...mates); });
  const lines = prims.filter(p => !p.used && p.k === 'line' && !p.h0 && !p.h1).map(p => [p.a, p.b]).concat(scene.filter(s => s.k === 'line' || s.k === 'rope').map(s => [s.a, s.b]));
  groups.forEach((list, o) => {
    const ropes = []; lines.forEach(([a, b]) => { [[a, b], [b, a]].forEach(([e, f]) => { if (o.k !== 'point' && skInside(o, e, 8) && !skInside(o, f, 0)) ropes.push(skDeg(e, f)); }); });
    const on = o.on, taken = scene.filter(s => s.k === 'vector' && o.k !== 'point' && skInside(o, s.a, 4)).map(s => String(s.el.label || ''));
    const vs = list.map(ar => {
      const og = drawn(o), c = og.c, mv = o.c0 ? [o.c[0] - o.c0[0], o.c[1] - o.c0[1]] : [0, 0];
      let tail = ar.a.slice(), tip = ar.b.slice(), snapped = false;
      if (!ar.push){ if (o.k === 'point' || o.k === 'dot') snapped = true;
        else { const cs = Math.cos(og.phi || og.th || 0), sn = Math.sin(og.phi || og.th || 0), dx = tail[0] - c[0], dy = tail[1] - c[1], lx = dx * cs + dy * sn, ly = -dx * sn + dy * cs, hw = o.k === 'rect' ? o.hw : o.a, hh = o.k === 'rect' ? o.hh : o.b;
          if (Math.abs(lx) < 0.5 * hw && Math.abs(ly) < 0.5 * hh) snapped = true; } }
      if (snapped){ tip = [tip[0] + c[0] - tail[0], tip[1] + c[1] - tail[1]]; tail = c.slice(); }
      tail = [tail[0] + mv[0], tail[1] + mv[1]]; tip = [tip[0] + mv[0], tip[1] + mv[1]];
      let ang = skDeg(tail, tip), len = skD(tail, tip);
      const cands = (on ? [on.nAng, on.nAng + 180, on.nAng + 90, on.nAng - 90] : []).map(skN360);
      const sc = cands.find(a => skDiff(a, ang) < 10); if (sc != null) ang = sc; else { const r15 = Math.round(ang / 15) * 15; ang = skDiff(r15, ang) < 7 ? skN360(r15) : skN360(Math.round(ang / 5) * 5); }
      return {ar, tail, ang, len:Math.max(15, Math.round(len / 5) * 5)};
    });
    skNameForces(vs, o, on, ropes, taken);
    vs.forEach(v => { const tip = [v.tail[0] + Math.cos(v.ang * Math.PI / 180) * v.len, v.tail[1] - Math.sin(v.ang * Math.PI / 180) * v.len];
      if (inks.some(k => skD(tip, [k.B.cx, k.B.cy]) < 30 + k.B.D / 2)) v.label = '';
      add(skMk('vector', {x:DR(v.tail[0]), y:DR(v.tail[1]), len:v.len, ang:DR(v.ang), label:v.label}), 6, 'force', [v.ar]); });
  });
}
function skNameForces(vs, o, on, ropes, taken){
  const along = [];
  if (!on && o.k === 'rect' && vs.some(v => !v.ar.push && skDiff(v.ang, 90) <= 15) && !ropes.some(r => skDiff(r, 90) <= 15)) on = {nAng:90, ramp:false};
  vs.forEach(v => { const a = v.ang;
    if (v.ar.push){ v.label = 'F_a'; return; }
    if (skDiff(a, 270) <= 15){ v.label = 'F_g'; return; }
    if (ropes.some(r => skDiff(r, a) <= 15)){ v.label = 'T'; return; }
    if (on && skDiff(a, on.nAng) <= 15){ v.label = 'F_N'; return; }
    if (on && (skDiff(a, on.nAng + 90) <= 15 || skDiff(a, on.nAng - 90) <= 15)){ along.push(v); return; }
    if (!on && skDiff(a, 90) <= 15){ v.label = o.k === 'ellipse' ? 'F_air' : 'F_N'; return; }
    v.label = 'F_a'; });
  if (along.length === 1) along[0].label = on && on.ramp ? 'F_f' : 'F_a';
  else if (along.length >= 2){ along.sort((x, y) => y.len - x.len); along.forEach((v, i) => { v.label = i === 0 ? 'F_a' : 'F_f'; }); }
  const all = vs.map(v => v.label).concat(taken), count = l => all.filter(x => x === l).length, seen = {};
  vs.forEach(v => { if (count(v.label) > 1){ const base = v.label === 'F_a' ? 'F' : v.label; seen[base] = (seen[base] || 0) + 1; v.label = base === 'F' ? `F_${seen[base]}` : `${base}_${seen[base]}`; } });
}
/* ---- turning a read stroke into a part ---- */
function skBuild(p, opt){
  const sn = opt.sn, n2 = v => DR(v);
  switch (p.k){
    case 'dot': return {el:skMk('dot', {x:n2(p.c[0]), y:n2(p.c[1])}), layer:7, noun:'dot'};
    case 'line': {
      let a = p.a, b = p.b; if (p.h0 && !p.h1){ const t = a; a = b; b = t; }
      const both = p.h0 && p.h1, one = !both && (p.h0 || p.h1), t = p.rope ? 'rope' : one ? 'arrow' : 'line';
      const el = skMk(t, {x1:n2(a[0]), y1:n2(a[1]), x2:n2(b[0]), y2:n2(b[1])}); if (both) Object.assign(el, {a0:true, a1:true}); if (p.dash) el.dash = p.dash;
      return {el, layer:p.rope ? 4 : 5, noun:p.rope ? 'rope' : one ? 'arrow' : both ? 'two-way arrow' : p.dash ? 'dashed line' : 'line'}; }
    case 'rect': {
      let hw = p.hw, hh = p.hh; if (Math.abs(hw - hh) < 0.08 * Math.max(hw, hh)) hw = hh = (hw + hh) / 2;
      const rot = DR(-(p.phi || 0) * 180 / Math.PI);
      if (!rot && !p.placed){ const x = sn(p.c[0] - hw), y = sn(p.c[1] - hh); return {el:skMk('rect', {x, y, w:Math.max(opt.grid, sn(p.c[0] + hw) - x), h:Math.max(opt.grid, sn(p.c[1] + hh) - y)}), layer:3, noun:'block'}; }
      const w = Math.max(6, Math.round(2 * hw)), h = Math.max(6, Math.round(2 * hh));
      return {el:skMk('rect', Object.assign({x:DR(p.c[0] - w / 2), y:DR(p.c[1] - h / 2), w, h}, rot ? {rot} : {})), layer:3, noun:'block'}; }
    case 'ellipse': {
      let a = p.a, b = p.b, rot = 0; const th = ((p.th || 0) * 180 / Math.PI % 180 + 180) % 180;
      if (Math.abs(a - b) < 0.12 * Math.max(a, b)) a = b = (a + b) / 2; else if (Math.abs(th - 90) < 12){ const t = a; a = b; b = t; } else if (Math.min(th, 180 - th) >= 12) rot = DR(-(th > 90 ? th - 180 : th));
      if (a < 6 && b < 6) return {el:skMk('dot', {x:n2(p.c[0]), y:n2(p.c[1]), r:5}), layer:7, noun:'dot'};
      const round = a === b && !p.placed, w = round ? Math.max(opt.grid, sn(2 * a)) : Math.round(2 * a), h = round ? w : Math.round(2 * b), cx = round ? sn(p.c[0]) : p.c[0], cy = round ? sn(p.c[1]) : p.c[1];
      return {el:skMk('ellipse', Object.assign({x:DR(cx - w / 2), y:DR(cy - h / 2), w, h}, rot ? {rot} : {})), layer:3, noun:a === b ? 'circle' : 'oval'}; }
    case 'incline': return {el:skMk('incline', Object.assign({x:p.g.x, y:p.g.y, w:p.g.w, ang:p.g.ang}, p.g.flip ? {flip:true} : {})), layer:1, noun:'ramp'};
    case 'tri': case 'poly': return {el:skMk('poly', {pts:p.V.map(v => [n2(v[0]), n2(v[1])]), closed:p.closed !== false, a1:p.head === 1 || undefined}), layer:p.closed === false ? 5 : 3, noun:p.k === 'tri' ? 'triangle' : p.closed === false ? 'bent line' : 'shape'};
    case 'spring': {
      let A = p.e0, B = p.e1; const u = skU(A, B); if (Math.abs(u[1]) < 0.14){ const y = (A[1] + B[1]) / 2; A = [A[0], y]; B = [B[0], y]; } else if (Math.abs(u[0]) < 0.14){ const x = (A[0] + B[0]) / 2; A = [x, A[1]]; B = [x, B[1]]; }
      const t = opt.circuit ? 'resistor' : 'spring', coils = Math.max(opt.circuit ? 2 : 3, Math.min(opt.circuit ? 6 : 20, Math.round(p.runs / 2)));
      return {el:skMk(t, {x1:n2(A[0]), y1:n2(A[1]), x2:n2(B[0]), y2:n2(B[1]), coils, amp:Math.max(3, Math.min(24, Math.round(p.amp)))}), layer:4, noun:t}; }
    case 'wave': return {el:skMk('wave', {x:sn(p.x), y:sn(p.y), w:Math.max(30, sn(p.w)), amp:Math.max(4, Math.round(p.amp)), wl:Math.max(10, Math.round(p.wl)), phase:Math.round(p.ph / 5) * 5 % 360}), layer:4, noun:'wave'};
    case 'arc': { const el = skMk('arc', {x:n2(p.c[0]), y:n2(p.c[1]), r:Math.round(p.r), a0:Math.round(p.a0), a1:Math.round(p.a1), label:''}); if (p.head === 0){ const t = el.a0; el.a0 = el.a1; el.a1 = t; } if (p.head != null) el.a1h = true; return {el, layer:5, noun:p.head != null ? 'turning arrow' : 'curve'}; }
    case 'parab': { const ang = Math.max(0, Math.min(180, Math.round(p.ang / 5) * 5)), cs = Math.cos(ang * Math.PI / 180), g = 9.8; let sc = 12, v = Math.sqrt(g / (2 * sc * p.A * cs * cs || 1));
      if (!isFinite(v) || v < 3 || v > 50){ v = 15; sc = Math.max(1, Math.min(80, DR(g / (2 * v * v * p.A * cs * cs), 2))); } else v = Math.round(v * 2) / 2;
      const drop = (p.yEnd - p.y0) / sc;
      return {el:skMk('traj', Object.assign({x:n2(p.x0), y:n2(p.y0), v, ang, scale:sc}, Math.abs(p.yEnd - p.y0) > 10 ? {hgt:DR(drop, 1)} : {})), layer:4, noun:'projectile path'}; }
  }
  return null;
}
/* ---- the studio side: pending strokes, the pause, and Undo ---- */
const skPending = () => { const d = dgCur(); return d ? (d.els || []).filter(e => e.sk) : []; };
function dgSketchSchedule(){ clearTimeout(DG.skT); DG.skT = setTimeout(() => { DG.skT = 0; dgSketchFlush(); }, SK_WAIT); }
function dgSketchFlush(){ clearTimeout(DG.skT); DG.skT = 0; if (DG.drag && DG.drag.tool === 'sketch') return; const p = skPending(); if (p.length) dgSketchConvert(p.map(e => e.id)); }
function dgSketchDropLast(){ const d = dgCur(), p = skPending(); if (!p.length) return false; const last = p[p.length - 1]; d.els = d.els.filter(e => e !== last); if (p.length > 1) dgSketchSchedule(); else clearTimeout(DG.skT); dgCanvas(); return true; }
function skCircuitish(d){ return /circuit|electric|current|resist/i.test(d.unit || '') || (d.els || []).some(e => ['battery', 'bulb', 'capacitor', 'switch', 'meter', 'ac', 'diode', 'gnd', 'resistor'].includes(e.t)); }
const SK_PLURAL = {'set of axes':'sets of axes'};
function skSummary(nouns){
  const cnt = {}; nouns.forEach(n => { cnt[n] = (cnt[n] || 0) + 1; });
  const parts = Object.keys(cnt).map(n => cnt[n] === 1 ? (/^[aeiou]/.test(n) ? 'an ' : 'a ') + n : `${cnt[n]} ${SK_PLURAL[n] || n + 's'}`);
  return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0] || '';
}
function dgSketchConvert(ids){
  const d = dgCur(); if (!d) return null;
  const strokes = ids.map(id => (d.els || []).find(e => e.id === id)).filter(e => e && e.t === 'pen' && (e.pts || []).length);
  if (!strokes.length) return null;
  strokes.forEach(e => { if (e.sk){ delete e.sk; delete e.stroke; delete e.op; } }); // first the plain ink, so Undo goes back to the sketch as drawn
  dgCommit();
  const color = strokes.map(e => e.stroke).find(c => c && c !== SK_INK && c !== DRAW_INK);
  const idSet = new Set(strokes.map(e => e.id)), scene = d.els.filter(e => !idSet.has(e.id) && !e.hidden);
  let R; try { R = skRecognize(strokes.map(e => ({id:e.id, pts:e.pts})), scene, {snap:dgSnapOn(), grid:+d.grid || 10, circuit:skCircuitish(d)}); }
  catch (err){ console.error(err); dgCanvas(); dgPanel(); toast('Could not read that sketch. It stays as you drew it.'); return null; }
  if (!R.add.length && !R.changed.length){ dgCanvas(); dgPanel(); return R; }
  const keep = new Set(R.keep), gone = new Set([...idSet].filter(id => !keep.has(id)));
  R.changed.forEach(c => { if (c.replace){ const i = d.els.indexOf(c.replace); if (i >= 0) d.els[i] = c.el; } });
  if (color) R.add.forEach(o => { if (o.el.t !== 'vector') o.el.stroke = color; });
  const add = R.add.slice().sort((x, y) => x.layer - y.layer), back = add.filter(o => o.layer <= 1).map(o => o.el), front = add.filter(o => o.layer > 1).map(o => o.el);
  let at = d.els.findIndex(e => gone.has(e.id)); if (at < 0) at = d.els.length;
  const rest = d.els.filter(e => !gone.has(e.id)), cut = d.els.slice(0, at).filter(e => !gone.has(e.id)).length;
  d.els = back.concat(rest.slice(0, cut), front, rest.slice(cut));
  skSnapEnds(d, front);
  DG.sel = []; dgCommit(); dgCanvas(); dgPanel();
  const after = DG.base, made = skSummary(add.map(o => o.noun).concat(R.changed.map(c => c.noun)));
  const msg = `${made ? `Cleaned up your sketch: ${made}.` : 'Cleaned up your sketch.'}${R.inkCount ? ` Kept ${R.inkCount === 1 ? 'one stroke' : R.inkCount + ' strokes'} as handwriting.` : ''}`;
  if ($('#dg-svg')) dgUndoToast(msg, () => { if (DG.base === after && dgJ(dgCur()) === after) dgUndo(); else toast('Use Undo (Ctrl+Z) to step back'); });
  return R;
}
// Line ends land on corners, centers and ends of other parts; free lines straighten when they are nearly level or upright
function skSnapEnds(d, made){
  const tol = 14 / (DG.zoom || 1);
  made.forEach(el => { if (!DRAW_TWO.includes(el.t)) return;
    const an = dgAnchors(new Set([el.id])), fixed = [false, false];
    [['x1', 'y1'], ['x2', 'y2']].forEach(([kx, ky], i) => { const p = [el[kx], el[ky]]; let best = null, bd = tol;
      an.forEach(q => { const dd = skD(p, q); if (dd < bd){ bd = dd; best = q; } });
      if (!best && (el.t === 'spring' || el.t === 'rope' || el.t === 'resistor')){ // onto the side of a wall or a block
        (d.els || []).forEach(o => { if (o === el || o.hidden) return; const segs = DRAW_TWO.includes(o.t) ? [[[+o.x1, +o.y1], [+o.x2, +o.y2]]] : o.t === 'ground' ? [[skGroundGeo(o).a, skGroundGeo(o).b]] : (o.t === 'rect' || o.t === 'cart') && !+o.rot ? (b => [[[b.x, b.y], [b.x + b.w, b.y]], [[b.x + b.w, b.y], [b.x + b.w, b.y + b.h]], [[b.x, b.y + b.h], [b.x + b.w, b.y + b.h]], [[b.x, b.y], [b.x, b.y + b.h]]])(drawBox(o)) : [];
          segs.forEach(([a, b]) => { const t = Math.max(0, Math.min(1, skProjT(p, a, b))), q = skAt(a, b, t), dd = skD(p, q); if (dd < Math.min(bd, 10)){ bd = dd; best = q; } }); }); }
      if (best){ el[kx] = DR(best[0], 2); el[ky] = DR(best[1], 2); fixed[i] = true; } });
    if (fixed[0] && fixed[1]) return;
    const a = [el.x1, el.y1], b = [el.x2, el.y2], L = skD(a, b); if (L < 1) return;
    const ang = skDeg(a, b), r45 = Math.round(ang / 45) * 45, tolA = r45 % 90 === 0 ? 7 : 4; if (skDiff(ang, r45) > tolA) return;
    const u = skVec(r45);
    if (fixed[1]){ el.x1 = DR(b[0] - u[0] * L); el.y1 = DR(b[1] - u[1] * L); }
    else if (fixed[0]){ el.x2 = DR(a[0] + u[0] * L); el.y2 = DR(a[1] + u[1] * L); }
    else { const m = skMid(a, b); el.x1 = DR(m[0] - u[0] * L / 2); el.y1 = DR(m[1] - u[1] * L / 2); el.x2 = DR(m[0] + u[0] * L / 2); el.y2 = DR(m[1] + u[1] * L / 2); }
  });
}
