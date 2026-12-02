/* ---------- Lab data and graphing questions ----------
   A numerical question can carry q.data: a table of measurements made fresh for every version, with
   realistic lab scatter. The test shows the table and graph paper; the key shows the plotted points,
   the best-fit line and a slope triangle. Answer formulas can use slope, intercept and r2 (from the
   best-fit line of what students graph) and x1…, y1… for the table values. */
const dataWrapU = u => /^[A-Za-zΩμ°]+$/.test(u) ? u : `(${u})`;
const DATA_TX = {
  id:{f:v => v, sym:s => s, unit:u => u},
  sq:{f:v => v * v, sym:s => s + '²', unit:u => u ? dataWrapU(u) + '²' : ''},
  inv:{f:v => 1 / v, sym:s => '1/' + s, unit:u => u ? '1/' + dataWrapU(u) : ''},
  invsq:{f:v => 1 / (v * v), sym:s => '1/' + s + '²', unit:u => u ? '1/' + dataWrapU(u) + '²' : ''},
  sqrt:{f:v => Math.sqrt(v), sym:s => '√' + s, unit:u => u ? '√' + dataWrapU(u) : ''},
};
const DATA_DEF = {on:true, xName:'Stretch x', xUnit:'m', xStart:0.04, xStep:0.04, n:6, xDec:'', yName:'Force F', yUnit:'N', y:'k*x', yDec:'', noise:4, fit:'origin', gx:'id', gy:'id', paper:'titles', layout:'rows', fill:'students'};
function dataDefaults(d){
  const o = Object.assign({}, DATA_DEF, d && typeof d === 'object' ? d : {});
  if (!DATA_TX[o.gx]) o.gx = 'id'; if (!DATA_TX[o.gy]) o.gy = 'id';
  if (!['none', 'blank', 'titles', 'scaled'].includes(o.paper)) o.paper = 'titles';
  if (o.fit !== 'line') o.fit = 'origin';
  if (o.layout !== 'cols') o.layout = 'rows';
  if (o.fill !== 'given') o.fill = 'students';
  return o;
}
// The symbol at the end of a column name: "Stretch x" → x, "Period T" → T, "Time" → Time
const dataSym = name => { const t = String(name || '').trim().split(/\s+/), last = t[t.length - 1] || ''; return t.length > 1 && last.length <= 3 ? last : (String(name || '').trim() || '?'); };
const dataHead = (name, unit) => `${name}${unit ? ` (${unit})` : ''}`;
const dataRound = (v, d) => +(+v).toFixed(Math.max(0, Math.min(10, d)));
const dataDecOf = n => { const s = String(+(+n).toPrecision(10)); return /e/i.test(s) ? 3 : (s.split('.')[1] || '').length; };
const dataSigDec = (maxAbs, sig) => maxAbs > 0 && isFinite(maxAbs) ? Math.max(0, Math.min(6, sig - 1 - Math.floor(Math.log10(maxAbs)))) : 2;
function dataGauss(r){ let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function dataFit(xs, ys, origin){
  const n = xs.length; if (n < 2) return null;
  let m, b;
  if (origin){ const sxx = xs.reduce((a, x) => a + x * x, 0), sxy = xs.reduce((a, x, i) => a + x * ys[i], 0); if (!sxx) return null; m = sxy / sxx; b = 0; }
  else {
    const mx = xs.reduce((a, x) => a + x, 0) / n, my = ys.reduce((a, y) => a + y, 0) / n; let sxx = 0, sxy = 0;
    xs.forEach((x, i) => { sxx += (x - mx) ** 2; sxy += (x - mx) * (ys[i] - my); });
    if (!sxx) return null; m = sxy / sxx; b = my - m * mx;
  }
  const my = ys.reduce((a, y) => a + y, 0) / n, sst = ys.reduce((a, y) => a + (y - my) ** 2, 0), sse = ys.reduce((a, y, i) => a + (y - (m * xs[i] + b)) ** 2, 0);
  return {m, b, r2:sst ? Math.max(0, 1 - sse / sst) : 1};
}
// Names a lab data question provides to its formulas (so they aren't flagged as missing variables)
function dataNames(q){
  const d = dataDefaults(q.data), n = Math.max(3, Math.min(12, Math.round(+d.n) || 6)), s = new Set(['slope', 'intercept', 'r2', 'x']);
  for (let i = 1; i <= n; i++){ s.add('x' + i); s.add('y' + i); }
  const sym = dataSym(d.xName); if (VAR_NAME_RE.test(sym)) s.add(sym);
  return s;
}
function dataNum(v, scope){ if (typeof v === 'number') return v; const t = String(v ?? '').trim(); if (t === '') return NaN; try { return Expr.evaluate(t, scope); } catch { return NaN; } }
function dataGen(q, rng, scope, dec, errors){
  const d = dataDefaults(q.data), r = mulberry32(Math.floor(rng() * 4294967296));
  const n = Math.max(3, Math.min(12, Math.round(+d.n) || 6)), x0 = dataNum(d.xStart, scope), dx = dataNum(d.xStep, scope);
  if (!isFinite(x0) || !isFinite(dx) || !dx){ errors.push('Lab data: give the first column a starting value and a step.'); return null; }
  if (!String(d.y || '').trim()){ errors.push('Lab data: add a formula for the second column.'); return null; }
  const xDec = d.xDec === '' || d.xDec == null ? Math.min(6, Math.max(dataDecOf(x0), dataDecOf(dx))) : Math.max(0, Math.min(6, +d.xDec || 0));
  const xs = Array.from({length:n}, (_, i) => dataRound(x0 + i * dx, xDec));
  const sym = dataSym(d.xName), yt = [];
  for (const x of xs){
    const sc = Object.assign(Object.create(null), scope, {x}); if (VAR_NAME_RE.test(sym)) sc[sym] = x;
    let v; try { v = Expr.evaluate(d.y, sc); } catch (e){ errors.push(`Lab data formula: ${e.message}`); return null; }
    if (!isFinite(v)){ errors.push(`Lab data formula gives no number when ${sym} = ${x}.`); return null; }
    yt.push(v);
  }
  const sig = Math.max(0, Math.min(30, +d.noise || 0)) / 100, mAbs = yt.reduce((a, v) => a + Math.abs(v), 0) / n;
  const yn = yt.map(v => v + Math.max(-2.2, Math.min(2.2, dataGauss(r))) * sig * (0.7 * Math.abs(v) + 0.3 * mAbs));
  const yDec = d.yDec === '' || d.yDec == null ? dataSigDec(Math.max(...yn.map(Math.abs)), 3) : Math.max(0, Math.min(6, +d.yDec || 0));
  const ys = yn.map(v => dataRound(v, yDec));
  const TX = DATA_TX[d.gx], TY = DATA_TX[d.gy], gx = xs.map(TX.f), gy = ys.map(TY.f);
  if (gx.concat(gy).some(v => !isFinite(v))){ errors.push('Lab data: some values can’t be graphed that way. Check for zeros or negatives under the square root or 1 ÷ choices.'); return null; }
  const fit = dataFit(gx, gy, d.fit === 'origin');
  if (!fit){ errors.push('Lab data: the first column needs at least two different values.'); return null; }
  const put = (k, v, dd) => { if (!hasOwn(scope, k)){ scope[k] = v; dec[k] = dd; } };
  put('slope', fit.m, null); put('intercept', fit.b, null); put('r2', fit.r2, 3);
  xs.forEach((v, i) => put('x' + (i + 1), v, xDec)); ys.forEach((v, i) => put('y' + (i + 1), v, yDec));
  const ySym = dataSym(d.yName);
  const D = {d, xs, ys, gx, gy, xDec, yDec, fit, sym, ySym, xHead:dataHead(d.xName, d.xUnit), yHead:dataHead(d.yName, d.yUnit)};
  D.gxHead = d.gx !== 'id' ? dataHead(TX.sym(sym), TX.unit(d.xUnit)) : null;
  D.gyHead = d.gy !== 'id' ? dataHead(TY.sym(ySym), TY.unit(d.yUnit)) : null;
  D.gxDec = dataSigDec(Math.max(...gx.map(Math.abs)), 3); D.gyDec = dataSigDec(Math.max(...gy.map(Math.abs)), 3);
  D.axX = D.gxHead || dataHead(d.xName, d.xUnit); D.axY = D.gyHead || dataHead(d.yName, d.yUnit);
  D.symX = TX.sym(sym); D.symY = TY.sym(ySym);
  D.slopeUnit = dataSlopeUnitOf(d); D.intUnit = TY.unit(d.yUnit);
  return D;
}
// Units of the slope of what students graph, with the common cancellations (W/m² ÷ 1/m² → W, m ÷ 1/Hz → m/s)
function dataSlopeUnitOf(d){
  const uy = DATA_TX[d.gy].unit(d.yUnit || ''), ux0 = d.xUnit || '';
  if (!uy && !ux0) return '';
  if (d.gx === 'inv' || d.gx === 'invsq'){
    const p = d.gx === 'invsq' ? '²' : '';
    if (!ux0) return uy;
    if (ux0 === 'Hz' && !p) return uy ? `${uy}/s` : '1/s';
    const tail = '/' + ux0 + p; if (uy.endsWith(tail)) return uy.slice(0, -tail.length);
    return uy ? `${uy}·${dataWrapU(ux0)}${p}` : `${ux0}${p}`;
  }
  const ux = DATA_TX[d.gx].unit(ux0);
  return uy && ux ? `${uy}/${dataWrapU(ux)}` : uy || (ux ? '1/' + dataWrapU(ux) : '');
}
// The slope's units in the key: a part whose answer is just the slope names them best
const dataSlopeUnit = inst => { const sp = (inst.parts || []).find(p => /^\s*slope\s*$/.test((p.raw && p.raw.expr) || '')); return sp && sp.units ? sp.units : inst.data.slopeUnit; };
const dataFmt = (v, d) => fmtNum(v, d);
const dataG = v => String(+(+v).toPrecision(6));
function dataTableHTML(D, key){
  const cols = [{h:D.xHead, v:D.xs, d:D.xDec}, {h:D.yHead, v:D.ys, d:D.yDec}];
  if (D.gxHead) cols.push({h:D.gxHead, v:D.gx, d:D.gxDec, calc:1});
  if (D.gyHead) cols.push({h:D.gyHead, v:D.gy, d:D.gyDec, calc:1});
  const ask = D.d.fill !== 'given';
  const cell = (c, i) => c.calc && ask && !key ? '<td class="dt-blank"></td>' : `<td${c.calc && ask ? ' class="dt-k"' : ''}>${dataFmt(c.v[i], c.d)}</td>`;
  if (D.d.layout === 'cols') return `<table class="dt dt-cols"><thead><tr>${cols.map(c => `<th scope="col"${c.calc ? ' class="dt-ch"' : ''}>${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${D.xs.map((_, i) => `<tr>${cols.map(c => cell(c, i)).join('')}</tr>`).join('')}</tbody></table>`;
  return `<table class="dt dt-rows"><tbody>${cols.map(c => `<tr><th scope="row"${c.calc ? ' class="dt-ch"' : ''}>${esc(c.h)}</th>${D.xs.map((_, i) => cell(c, i)).join('')}</tr>`).join('')}</tbody></table>`;
}
// Axis ranges for the key graph (and a scaled student grid)
function dataRange(vals){
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (lo >= 0 && lo <= 0.6 * hi) lo = 0;
  if (hi <= 0 && hi >= 0.6 * lo) hi = 0;
  if (hi - lo < 1e-12){ const a = Math.abs(hi) || 1; lo -= a * 0.5; hi += a * 0.5; }
  const st = niceStep(hi - lo, 6), top = Math.max(...vals), bot = Math.min(...vals);
  lo = Math.floor(lo / st + 1e-9) * st; hi = Math.ceil(hi / st - 1e-9) * st;
  if (hi - top < st * 0.04) hi += st;
  if (lo !== 0 && bot - lo < st * 0.04) lo -= st;
  return {lo, hi, st};
}
const LDG_W = 540, LDG_H = 352, LDG_L = 64, LDG_B = 46, LDG_T = 12, LDG_R = 16;
function dataFrame(D, scaled){
  const X = dataRange(D.gx), Y = dataRange(D.gy), pw = LDG_W - LDG_L - LDG_R, ph = LDG_H - LDG_T - LDG_B;
  const px = x => LDG_L + (x - X.lo) / (X.hi - X.lo) * pw, py = y => LDG_T + ph - (y - Y.lo) / (Y.hi - Y.lo) * ph;
  let h = '';
  const nx = Math.round((X.hi - X.lo) / X.st), ny = Math.round((Y.hi - Y.lo) / Y.st);
  for (let i = 0; i <= nx * 5; i++){ const x = LDG_L + i / (nx * 5) * pw; h += `<line x1="${x.toFixed(1)}" y1="${LDG_T}" x2="${x.toFixed(1)}" y2="${LDG_T + ph}" stroke="${i % 5 ? '#e2e8f0' : '#b6c2d3'}" stroke-width="${i % 5 ? 0.7 : 1}"/>`; }
  for (let i = 0; i <= ny * 5; i++){ const y = LDG_T + i / (ny * 5) * ph; h += `<line x1="${LDG_L}" y1="${y.toFixed(1)}" x2="${LDG_L + pw}" y2="${y.toFixed(1)}" stroke="${i % 5 ? '#e2e8f0' : '#b6c2d3'}" stroke-width="${i % 5 ? 0.7 : 1}"/>`; }
  if (scaled){
    for (let i = 0; i <= nx; i++){ const v = X.lo + i * X.st; h += `<text x="${px(v).toFixed(1)}" y="${LDG_T + ph + 15}" text-anchor="middle" font-size="11" fill="#334155">${dataG(v)}</text>`; }
    for (let i = 0; i <= ny; i++){ const v = Y.lo + i * Y.st; h += `<text x="${LDG_L - 6}" y="${(py(v) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#334155">${dataG(v)}</text>`; }
  }
  const ax0 = px(Math.max(X.lo, Math.min(0, X.hi))), ay0 = py(Math.max(Y.lo, Math.min(0, Y.hi)));
  h += `<line x1="${ax0.toFixed(1)}" y1="${LDG_T}" x2="${ax0.toFixed(1)}" y2="${LDG_T + ph}" stroke="#0f172a" stroke-width="1.5"/><line x1="${LDG_L}" y1="${ay0.toFixed(1)}" x2="${LDG_L + pw}" y2="${ay0.toFixed(1)}" stroke="#0f172a" stroke-width="1.5"/>`;
  h += `<text x="${LDG_L + pw / 2}" y="${LDG_H - 8}" text-anchor="middle" font-size="13" fill="#0f172a">${esc(D.axX)}</text><text x="15" y="${LDG_T + ph / 2}" text-anchor="middle" font-size="13" fill="#0f172a" transform="rotate(-90 15 ${LDG_T + ph / 2})">${esc(D.axY)}</text>`;
  return {h, X, Y, px, py, pw, ph};
}
// Graph paper for the test: blank squares, axis titles only, or titles and a numbered scale
function dataPaperSVG(D){
  const open = `<svg viewBox="0 0 ${LDG_W} ${LDG_H}" xmlns="http://www.w3.org/2000/svg" font-family="Georgia,serif" role="img" aria-label="Graph paper">`;
  if (D.d.paper === 'scaled') return open + dataFrame(D, true).h + '</svg>';
  const pw = LDG_W - LDG_L - LDG_R, cols = 30, s = pw / cols, rows = Math.floor((LDG_H - LDG_T - LDG_B) / s), ph = rows * s, top = LDG_T + (LDG_H - LDG_T - LDG_B - ph);
  let h = open;
  for (let i = 0; i <= cols; i++){ const x = LDG_L + i * s; h += `<line x1="${x.toFixed(1)}" y1="${top.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(top + ph).toFixed(1)}" stroke="${i % 5 ? '#dbe2ec' : '#a8b6c8'}" stroke-width="${i % 5 ? 0.7 : 1}"/>`; }
  for (let i = 0; i <= rows; i++){ const y = top + i * s; h += `<line x1="${LDG_L}" y1="${y.toFixed(1)}" x2="${LDG_L + pw}" y2="${y.toFixed(1)}" stroke="${(rows - i) % 5 ? '#dbe2ec' : '#a8b6c8'}" stroke-width="${(rows - i) % 5 ? 0.7 : 1}"/>`; }
  h += `<line x1="${LDG_L}" y1="${(top + ph).toFixed(1)}" x2="${LDG_L}" y2="${(top - 2).toFixed(1)}" stroke="#0f172a" stroke-width="1.6"/><path d="M${LDG_L - 4.5},${(top + 5).toFixed(1)} L${LDG_L},${(top - 4).toFixed(1)} L${LDG_L + 4.5},${(top + 5).toFixed(1)}" fill="none" stroke="#0f172a" stroke-width="1.6"/>`;
  h += `<line x1="${LDG_L}" y1="${(top + ph).toFixed(1)}" x2="${LDG_L + pw + 2}" y2="${(top + ph).toFixed(1)}" stroke="#0f172a" stroke-width="1.6"/><path d="M${LDG_L + pw - 5},${(top + ph - 4.5).toFixed(1)} L${LDG_L + pw + 4},${(top + ph).toFixed(1)} L${LDG_L + pw - 5},${(top + ph + 4.5).toFixed(1)}" fill="none" stroke="#0f172a" stroke-width="1.6"/>`;
  if (D.d.paper === 'titles') h += `<text x="${LDG_L + pw / 2}" y="${LDG_H - 8}" text-anchor="middle" font-size="13" fill="#0f172a">${esc(D.axX)}</text><text x="15" y="${(top + ph / 2).toFixed(1)}" text-anchor="middle" font-size="13" fill="#0f172a" transform="rotate(-90 15 ${(top + ph / 2).toFixed(1)})">${esc(D.axY)}</text>`;
  return h + '</svg>';
}
// The answer key graph: points, best-fit line and a slope triangle
function dataKeySVG(D, unit){
  const F = dataFrame(D, true), {X, Y, px, py} = F, m = D.fit.m, b = D.fit.b;
  let h = `<svg viewBox="0 0 ${LDG_W} ${LDG_H}" xmlns="http://www.w3.org/2000/svg" font-family="Georgia,serif" role="img" aria-label="Answer key graph with best-fit line">${F.h}`;
  // best-fit line clipped to the plot area
  let a = X.lo, c = X.hi; const yAt = x => m * x + b;
  if (Math.abs(m) > 1e-15){ const xa = (Y.lo - b) / m, xb = (Y.hi - b) / m; a = Math.max(a, Math.min(xa, xb)); c = Math.min(c, Math.max(xa, xb)); }
  if (c > a) h += `<line x1="${px(a).toFixed(1)}" y1="${py(yAt(a)).toFixed(1)}" x2="${px(c).toFixed(1)}" y2="${py(yAt(c)).toFixed(1)}" stroke="#1f4fd8" stroke-width="2.2" stroke-linecap="round"/>`;
  // slope triangle between two points on the line (not data points)
  const span = Math.max(...D.gx) - Math.min(...D.gx), x1 = Math.min(...D.gx) + span * 0.18, x2 = Math.min(...D.gx) + span * 0.86;
  const ta = Math.max(a, Math.min(c, x1)), tb = Math.max(a, Math.min(c, x2));
  if (tb - ta > 1e-12){
    const A = [px(ta), py(yAt(ta))], B = [px(tb), py(yAt(tb))], dX = tb - ta, dY = yAt(tb) - yAt(ta);
    h += `<path d="M${A[0].toFixed(1)},${A[1].toFixed(1)} L${B[0].toFixed(1)},${A[1].toFixed(1)} L${B[0].toFixed(1)},${B[1].toFixed(1)}" fill="none" stroke="#b45309" stroke-width="1.6" stroke-dasharray="5 4"/>`;
    h += `<circle cx="${A[0].toFixed(1)}" cy="${A[1].toFixed(1)}" r="3" fill="#b45309"/><circle cx="${B[0].toFixed(1)}" cy="${B[1].toFixed(1)}" r="3" fill="#b45309"/>`;
    const below = dY >= 0 ? 15 : -7;
    h += `<text x="${((A[0] + B[0]) / 2).toFixed(1)}" y="${(A[1] + below).toFixed(1)}" text-anchor="middle" font-size="12" fill="#92400e">Δ${esc(D.symX)} = ${dataG(+dX.toPrecision(3))}</text>`;
    h += `<text x="${(B[0] + 6).toFixed(1)}" y="${((A[1] + B[1]) / 2 + 4).toFixed(1)}" font-size="12" fill="#92400e">Δ${esc(D.symY)} = ${dataG(+dY.toPrecision(3))}</text>`;
  }
  h += D.gx.map((x, i) => `<circle cx="${px(x).toFixed(1)}" cy="${py(D.gy[i]).toFixed(1)}" r="3.8" fill="#0f172a" stroke="#fff" stroke-width="1"/>`).join('');
  const lab = `slope ≈ ${fmtSig(m, 3, true)}${unit ? ' ' + unit : ''}`, w = Math.max(96, lab.length * 6.9 + 18), bx = m >= 0 ? LDG_L + 10 : LDG_W - LDG_R - w - 10;
  h += `<rect x="${bx}" y="${LDG_T + 8}" width="${w.toFixed(0)}" height="24" rx="6" fill="#fff" stroke="#1f4fd8" stroke-width="1.2"/><text x="${(bx + w / 2).toFixed(1)}" y="${LDG_T + 24.5}" text-anchor="middle" font-size="13" fill="#1f4fd8" font-weight="700">${esc(lab)}</text>`;
  return h + '</svg>';
}
function dataHTML(inst, key){
  const D = inst.data; if (!D) return '';
  let h = `<div class="dt-wrap">${dataTableHTML(D, key)}</div>`;
  if (key) h += dataKeyFig(inst, 'dt-key', true);
  else if (D.d.paper !== 'none') h += `<figure class="dt-fig dt-paper">${dataPaperSVG(D)}</figure>`;
  return h;
}
// The key graph with its best-fit equation (test key, rubric and compact key)
function dataKeyFig(inst, cls, note){
  const D = inst.data; if (!D) return '';
  const unit = dataSlopeUnit(inst);
  const m = fmtSig(D.fit.m, 3, true), b = D.fit.b, eq = `${D.symY} = ${m}${D.symX.length > 1 ? '·' : ''}${D.symX}${D.d.fit === 'origin' ? '' : ` ${b < 0 ? '−' : '+'} ${fmtSig(Math.abs(b), 3, true)}`}`;
  return `<figure class="dt-fig ${cls}">${dataKeySVG(D, unit)}<figcaption>Best-fit line: <b>${esc(eq)}</b> · R² = ${D.fit.r2.toFixed(3)}${note ? '. Accept slopes from students’ own lines within the part’s tolerance.' : ''}</figcaption></figure>`;
}
// The table as plain text (Google Forms and other text exports)
const dataPlain = D => D ? [[D.xHead, D.xs, D.xDec], [D.yHead, D.ys, D.yDec]].map(([h, v, d]) => `${h}: ${v.map(x => fmtNum(x, d, true)).join(', ')}`).join('\n') : '';
// Ready-made lab setups for the question editor
const DATA_LABS = {
  hooke:{title:'Graph: spring constant from stretch data', topic:'Forces & Dynamics', stem:'A student hangs different weights from a spring and measures how far it stretches each time. Plot the data, draw a best-fit line, and use your line to answer the questions.', name:'Spring stretch (Hooke’s law)', data:{xName:'Stretch x', xUnit:'m', xStart:0.04, xStep:0.04, n:6, yName:'Force F', yUnit:'N', y:'k*x', fit:'origin', gx:'id', gy:'id'}, vars:[['k', 20, 80, 5, 'N/m', 0]], part:['Use your best-fit line to find the spring constant.', 'slope', 'N/m']},
  cart:{title:'Graph: velocity from position data', topic:'Kinematics', stem:'A motion sensor records the position of a cart rolling at a steady speed. Plot position against time and draw a best-fit line.', name:'Constant-velocity cart (x vs t)', data:{xName:'Time t', xUnit:'s', xStart:0.5, xStep:0.5, n:6, yName:'Position x', yUnit:'m', y:'x0 + v*t', fit:'line', gx:'id', gy:'id'}, vars:[['x0', 0.2, 1.5, 0.1, 'm', 1], ['v', 0.4, 2.5, 0.1, 'm/s', 1]], part:['Use the slope of your best-fit line to find the cart’s velocity.', 'slope', 'm/s']},
  accel:{title:'Graph: acceleration from velocity data', topic:'Kinematics', stem:'A cart speeds up as it rolls down a ramp, and a motion sensor records its velocity. Plot velocity against time and draw a best-fit line.', name:'Accelerating cart (v vs t)', data:{xName:'Time t', xUnit:'s', xStart:0.4, xStep:0.4, n:6, yName:'Velocity v', yUnit:'m/s', y:'v0 + a*t', fit:'line', gx:'id', gy:'id'}, vars:[['v0', 0.2, 2, 0.1, 'm/s', 1], ['a', 0.5, 3, 0.1, 'm/s²', 1]], part:['Use your best-fit line to find the acceleration.', 'slope', 'm/s²']},
  newton:{title:'Graph: mass from force and acceleration', topic:'Forces & Dynamics', stem:'A student pulls a cart with several different net forces and measures its acceleration each time. Plot force against acceleration and draw a best-fit line.', name:'Newton’s second law (F vs a)', data:{xName:'Acceleration a', xUnit:'m/s²', xStart:0.5, xStep:0.5, n:6, yName:'Net force F', yUnit:'N', y:'m*a', fit:'origin', gx:'id', gy:'id'}, vars:[['m', 0.5, 4, 0.25, 'kg', 2]], part:['Use your best-fit line to find the mass of the cart.', 'slope', 'kg']},
  ohm:{title:'Graph: resistance from voltage and current', topic:'Electric Potential & Current', stem:'A student measures the voltage across a resistor at several different currents. Plot voltage against current and draw a best-fit line.', name:'Ohm’s law (V vs I)', data:{xName:'Current I', xUnit:'A', xStart:0.1, xStep:0.1, n:6, yName:'Voltage V', yUnit:'V', y:'R*I', fit:'origin', gx:'id', gy:'id'}, vars:[['R', 10, 60, 5, 'Ω', 0]], part:['Use your best-fit line to find the resistance.', 'slope', 'Ω']},
  density:{title:'Graph: density from mass and volume', topic:'Measurement & Units', stem:'A student measures the mass and volume of several samples cut from the same material. Plot mass against volume and draw a best-fit line.', name:'Density (m vs V)', data:{xName:'Volume V', xUnit:'cm³', xStart:5, xStep:5, n:6, yName:'Mass m', yUnit:'g', y:'rho*V', fit:'origin', gx:'id', gy:'id'}, vars:[['rho', 1.5, 8.9, 0.1, 'g/cm³', 1]], part:['Use your best-fit line to find the density of the material.', 'slope', 'g/cm³']},
  pendulum:{title:'Graph: finding g with a pendulum', topic:'Waves', stem:'A student times a pendulum at several lengths. Complete the T² row, plot T² against length, and draw a best-fit line.', name:'Pendulum (graph T² vs L)', data:{xName:'Length L', xUnit:'m', xStart:0.2, xStep:0.15, n:6, yName:'Period T', yUnit:'s', y:'2*pi*sqrt(L/g)', fit:'origin', gx:'id', gy:'sq', noise:2}, vars:[['g', 3.5, 12, 0.1, 'm/s²', 1]], part:['Use the slope of your T² vs L graph to find g where the experiment was done.', '4*pi^2/slope', 'm/s²']},
  light:{title:'Graph: bulb power from intensity data', topic:'Light & Mirrors', stem:'A light meter measures the intensity of a small bulb at several distances. Complete the 1/r² row, plot intensity against 1/r², and draw a best-fit line.', name:'Light intensity (graph I vs 1/r²)', data:{xName:'Distance r', xUnit:'m', xStart:0.5, xStep:0.25, n:6, yName:'Intensity I', yUnit:'W/m²', y:'P/(4*pi*r^2)', fit:'origin', gx:'invsq', gy:'id'}, vars:[['P', 20, 100, 5, 'W', 0]], part:['Use the slope of your graph to find the power of the bulb.', '4*pi*slope', 'W']},
};
