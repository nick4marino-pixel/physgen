/* ---------- Video lab: measure motion from a video, frame by frame ----------
   The teacher (or a student) opens a video file from their computer. It never leaves the browser.
   1. Set the scale: click both ends of something of known length and type its length.
   2. Set the origin (optional): click where x = 0, y = 0.
   3. Track: click the object in each frame; the video steps forward on each click.
   The table and graphs update as you go, and the data copies out as a table or CSV. */
const VL = {open:false, pts:[], scale:null, origin:null, step:'scale', fps:30, every:1, tmp:[], url:'', name:'', axis:'x'};
function vlOpen(){
  if (VL.open) return; VL.open = true;
  const el = document.createElement('div'); el.id = 'vl'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'vl-h');
  el.innerHTML = `<div class="vl-top"><h2 id="vl-h">Video lab</h2><span class="vl-file" id="vl-file"></span><span class="ml-auto"></span><label class="btn sm">Open a video…<input type="file" accept="video/*" id="vl-in" hidden></label><button class="btn sm ghost" data-vl="close" aria-label="Close the video lab">✕</button></div>
    <div class="vl-body"><div class="vl-left"><div class="vl-stage" id="vl-stage"><video id="vl-v" playsinline muted preload="auto"></video><svg id="vl-o" class="vl-ov" aria-hidden="true"></svg><div class="vl-empty" id="vl-empty"><b>Open a video of something moving</b><span>A phone video works well: hold the camera still, side on to the motion, with a meter stick or other known length in view. The video stays on this computer.</span></div></div>
      <div class="vl-ctl"><button class="btn sm" data-vl="back" aria-label="Back one frame">◀ Frame</button><button class="btn sm" data-vl="play">Play</button><button class="btn sm" data-vl="fwd" aria-label="Forward one frame">Frame ▶</button><span class="vl-t" id="vl-t">0.000 s</span><input type="range" id="vl-seek" min="0" max="1000" value="0" aria-label="Position in the video"><label class="vl-sm">Frames per second <input class="inp vl-num" id="vl-fps" type="number" min="1" max="1000" value="30"></label><label class="vl-sm">Mark every <select class="inp vl-num" id="vl-every"><option>1</option><option selected>2</option><option>3</option><option>5</option><option>10</option></select> frames</label></div></div>
      <div class="vl-right"><ol class="vl-steps" id="vl-steps"></ol><div id="vl-res"></div></div></div>`;
  document.body.appendChild(el);
  const v = $('#vl-v'), prev = document.activeElement;
  const close = () => { if (VL.url) URL.revokeObjectURL(VL.url); el.remove(); VL.open = false; document.removeEventListener('keydown', kd, true); if (prev && prev.focus) prev.focus(); };
  const kd = e => { if (e.key === 'Escape'){ e.preventDefault(); close(); return; } const t = e.target; if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
    if (e.key === 'ArrowRight' || e.key === '.'){ e.preventDefault(); vlStep(1); } else if (e.key === 'ArrowLeft' || e.key === ','){ e.preventDefault(); vlStep(-1); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z'){ e.preventDefault(); vlUndo(); } };
  document.addEventListener('keydown', kd, true);
  $('#vl-in').onchange = e => { const f = e.target.files && e.target.files[0]; if (!f) return; if (VL.url) URL.revokeObjectURL(VL.url); VL.url = URL.createObjectURL(f); VL.name = f.name; v.src = VL.url; Object.assign(VL, {pts:[], scale:null, origin:null, step:'scale', tmp:[]}); $('#vl-file').textContent = f.name; $('#vl-empty').hidden = true; };
  v.addEventListener('loadedmetadata', () => { v.currentTime = 0; vlPaint(); });
  v.addEventListener('timeupdate', () => vlTime());
  v.addEventListener('seeked', () => { vlTime(); vlPaint(); });
  $('#vl-seek').oninput = e => { if (v.duration) v.currentTime = +e.target.value / 1000 * v.duration; };
  $('#vl-fps').onchange = e => { VL.fps = Math.max(1, Math.min(1000, +e.target.value || 30)); vlRes(); };
  $('#vl-every').onchange = e => { VL.every = +e.target.value || 1; };
  VL.every = 2;
  el.addEventListener('click', e => { const b = e.target.closest('[data-vl]'); if (!b) return; const a = b.dataset.vl;
    if (a === 'close') close(); else if (a === 'back') vlStep(-1); else if (a === 'fwd') vlStep(1);
    else if (a === 'play'){ if (v.paused){ v.play(); b.textContent = 'Pause'; } else { v.pause(); b.textContent = 'Play'; } }
    else if (a === 'undo') vlUndo(); else if (a === 'redo-scale'){ VL.scale = null; VL.step = 'scale'; VL.tmp = []; vlPaint(); }
    else if (a === 'origin'){ VL.step = 'origin'; vlPaint(); } else if (a === 'skip-origin'){ VL.step = 'track'; vlPaint(); }
    else if (a === 'axis'){ VL.axis = b.dataset.ax; vlRes(); }
    else if (a === 'copy'){ copyText(vlTable('\t')).then(ok => toast(ok ? 'Copied. Paste into a spreadsheet' : 'Copy failed', 'success')); }
    else if (a === 'csv') download('video-lab.csv', vlTable(','), 'text/csv');
    else if (a === 'clear'){ VL.pts = []; vlPaint(); } });
  $('#vl-stage').addEventListener('click', e => vlClick(e));
  vlPaint(); const ob = $('#vl-in').closest('label'); if (ob) ob.focus();
}
function vlStep(n){ const v = $('#vl-v'); if (!v || !v.duration) return; v.pause(); v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + n / VL.fps)); }
function vlTime(){ const v = $('#vl-v'); if (!v) return; $('#vl-t').textContent = v.currentTime.toFixed(3) + ' s'; if (v.duration) $('#vl-seek').value = Math.round(v.currentTime / v.duration * 1000); }
// a click in video pixels (the video keeps its own aspect ratio inside the stage)
function vlAt(e){ const v = $('#vl-v'), r = v.getBoundingClientRect(), W = v.videoWidth || 1, H = v.videoHeight || 1, s = Math.min(r.width / W, r.height / H), ox = r.left + (r.width - W * s) / 2, oy = r.top + (r.height - H * s) / 2;
  const x = (e.clientX - ox) / s, y = (e.clientY - oy) / s; return x < 0 || y < 0 || x > W || y > H ? null : [x, y]; }
async function vlClick(e){
  const v = $('#vl-v'); if (!v || !v.videoWidth) return; const p = vlAt(e); if (!p) return;
  if (VL.step === 'scale'){ VL.tmp.push(p); if (VL.tmp.length < 2){ vlPaint(); return; }
    const r = await modal({title:'How long is that?', body:`<label class="fld"><span class="fld-l">Real length between the two points</span><div class="flex gap-2"><input class="inp" id="vl-len" type="number" step="any" min="0" value="1" autofocus><select class="inp" id="vl-u"><option value="1">m</option><option value="0.01">cm</option></select></div></label>`, actions:[{label:'Cancel', value:null}, {label:'Set scale', kind:'primary', run:root => (+$('#vl-len', root).value || 0) * +$('#vl-u', root).value}]});
    if (!r || r <= 0){ VL.tmp = []; vlPaint(); return; }
    const [a, b] = VL.tmp, px = Math.hypot(b[0] - a[0], b[1] - a[1]); VL.scale = {a, b, m:r / px}; VL.tmp = []; VL.step = 'origin'; vlPaint(); return; }
  if (VL.step === 'origin'){ VL.origin = p; VL.step = 'track'; vlPaint(); return; }
  const t = v.currentTime, i = VL.pts.findIndex(q => Math.abs(q.t - t) < 0.5 / VL.fps); const pt = {t, p};
  if (i >= 0) VL.pts[i] = pt; else { VL.pts.push(pt); VL.pts.sort((a, b) => a.t - b.t); }
  vlPaint(); vlStep(VL.every);
}
function vlUndo(){ if (VL.step === 'track' && VL.pts.length){ VL.pts.pop(); vlPaint(); } else if (VL.tmp.length){ VL.tmp.pop(); vlPaint(); } }
const vlXY = p => { const o = VL.origin || (VL.pts[0] && VL.pts[0].p) || [0, 0], m = VL.scale ? VL.scale.m : 1; return [(p[0] - o[0]) * m, -(p[1] - o[1]) * m]; };
function vlData(){ const t0 = VL.pts.length ? VL.pts[0].t : 0; return VL.pts.map(q => { const [x, y] = vlXY(q.p); return {t:q.t - t0, x, y}; }); }
function vlTable(sep){ const u = VL.scale ? 'm' : 'px', d = vlData(); return [['t (s)', `x (${u})`, `y (${u})`].join(sep)].concat(d.map(r => [r.t.toFixed(3), r.x.toFixed(4), r.y.toFixed(4)].join(sep))).join('\n'); }
function vlPaint(){
  const v = $('#vl-v'), o = $('#vl-o'); if (!v || !o) return; const W = v.videoWidth || 1, H = v.videoHeight || 1;
  o.setAttribute('viewBox', `0 0 ${W} ${H}`); o.setAttribute('preserveAspectRatio', 'xMidYMid meet'); const s = Math.max(W, H) / 400;
  let g = '';
  if (VL.scale){ const [a, b] = [VL.scale.a, VL.scale.b]; g += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#22c55e" stroke-width="${2 * s}"/><circle cx="${a[0]}" cy="${a[1]}" r="${3 * s}" fill="#22c55e"/><circle cx="${b[0]}" cy="${b[1]}" r="${3 * s}" fill="#22c55e"/>`; }
  VL.tmp.forEach(p => { g += `<circle cx="${p[0]}" cy="${p[1]}" r="${3.5 * s}" fill="#22c55e"/>`; });
  if (VL.origin){ const [x, y] = VL.origin; g += `<path d="M${x - 14 * s} ${y}H${x + 14 * s}M${x} ${y - 14 * s}V${y + 14 * s}" stroke="#f59e0b" stroke-width="${1.6 * s}"/>`; }
  VL.pts.forEach((q, i) => { g += `<circle cx="${q.p[0]}" cy="${q.p[1]}" r="${3 * s}" fill="${i === VL.pts.length - 1 ? '#ef4444' : '#3b82f6'}" stroke="#fff" stroke-width="${0.8 * s}"/>`; });
  o.innerHTML = g;
  const step = (k, n, txt, extra) => `<li class="${VL.step === k ? 'on' : (k === 'scale' && VL.scale) || (k === 'origin' && (VL.origin || VL.step === 'track')) ? 'done' : ''}"><b>${n}. ${txt}</b>${extra || ''}</li>`;
  $('#vl-steps').innerHTML = !v.videoWidth ? '<li class="on"><b>Open a video to start.</b></li>'
    : step('scale', 1, VL.scale ? `Scale set: 1 m = ${Math.round(1 / VL.scale.m)} px` : `Click both ends of something you know the length of${VL.tmp.length ? ' (one more)' : ''}`, VL.scale ? ' <button class="linkbtn" data-vl="redo-scale">Redo</button>' : '')
      + step('origin', 2, VL.origin ? 'Origin set' : VL.step === 'track' ? 'Origin: the first mark' : 'Click where x = 0, y = 0', VL.step === 'origin' ? ' <button class="linkbtn" data-vl="skip-origin">Skip: start at the first mark</button>' : VL.step === 'track' ? ' <button class="linkbtn" data-vl="origin">Move it</button>' : '')
      + step('track', 3, `Click the object in each frame${VL.pts.length ? ` (${VL.pts.length} marked)` : ''}`, VL.step === 'track' ? '<span class="vl-sm">The video steps forward after each click. Ctrl+Z undoes a mark; arrow keys step frames.</span>' : '');
  vlRes();
}
function vlRes(){
  const box = $('#vl-res'); if (!box) return; const d = vlData(); if (d.length < 2){ box.innerHTML = ''; return; }
  const u = VL.scale ? 'm' : 'px', ax = VL.axis, ys = d.map(r => r[ax]), ts = d.map(r => r.t), vs = d.slice(1).map((r, i) => ({t:(r.t + d[i].t) / 2, v:(r[ax] - d[i][ax]) / (r.t - d[i].t || 1e-9)}));
  const fit = (X, Y) => { const n = X.length, mx = X.reduce((a, b) => a + b, 0) / n, my = Y.reduce((a, b) => a + b, 0) / n, sxx = X.reduce((a, x) => a + (x - mx) ** 2, 0), sxy = X.reduce((a, x, i) => a + (x - mx) * (Y[i] - my), 0); const m = sxx ? sxy / sxx : 0; return {m, b:my - m * mx}; };
  const vf = vs.length >= 2 ? fit(vs.map(x => x.t), vs.map(x => x.v)) : null, pf = fit(ts, ys);
  const plot = (X, Y, yl, line) => { const W = 300, H = 150, P = 30, x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(0, ...Y), y1 = Math.max(0, ...Y), sx = x => P + (x - x0) / (x1 - x0 || 1) * (W - P - 8), sy = y => H - 18 - (y - y0) / (y1 - y0 || 1) * (H - 28);
    return `<svg viewBox="0 0 ${W} ${H}" class="vl-plot" role="img" aria-label="${esc(yl)} against time"><line x1="${P}" y1="${sy(0)}" x2="${W - 8}" y2="${sy(0)}" stroke="#c7ced9"/><line x1="${P}" y1="10" x2="${P}" y2="${H - 18}" stroke="#c7ced9"/>${line ? `<line x1="${sx(x0)}" y1="${sy(line.m * x0 + line.b)}" x2="${sx(x1)}" y2="${sy(line.m * x1 + line.b)}" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="4 3"/>` : ''}${X.map((x, i) => `<circle cx="${sx(x)}" cy="${sy(Y[i])}" r="2.6" fill="#1f4fd8"/>`).join('')}<text x="${P + 4}" y="12" font-size="10" fill="#5b6474">${esc(yl)}</text><text x="${W - 8}" y="${H - 4}" font-size="10" fill="#5b6474" text-anchor="end">t (s)</text></svg>`; };
  box.innerHTML = `<div class="vl-seg" role="group" aria-label="Graph direction"><button class="btn sm${ax === 'x' ? ' primary' : ''}" data-vl="axis" data-ax="x" aria-pressed="${ax === 'x'}">Horizontal (x)</button><button class="btn sm${ax === 'y' ? ' primary' : ''}" data-vl="axis" data-ax="y" aria-pressed="${ax === 'y'}">Vertical (y)</button></div>
    ${plot(ts, ys, `${ax} (${u})`, null)}${vs.length >= 2 ? plot(vs.map(x => x.t), vs.map(x => x.v), `v${ax} (${u}/s)`, vf) : ''}
    <p class="vl-sm m-0">${vf ? `Best-fit acceleration: <b>${fmtNum(Math.abs(vf.m) < 1e-6 ? 0 : vf.m, 3, true)} ${u}/s²</b> · ` : ''}average velocity: <b>${fmtNum(pf.m, 3, true)} ${u}/s</b>${VL.scale ? '' : ' (set a scale for meters)'}</p>
    <div class="vl-tw"><table class="vl-tab"><thead><tr><th scope="col">t (s)</th><th scope="col">x (${u})</th><th scope="col">y (${u})</th></tr></thead><tbody>${d.map(r => `<tr><td>${r.t.toFixed(3)}</td><td>${r.x.toFixed(3)}</td><td>${r.y.toFixed(3)}</td></tr>`).join('')}</tbody></table></div>
    <div class="flex gap-2 flex-wrap"><button class="btn sm" data-vl="copy">Copy table</button><button class="btn sm" data-vl="csv">Download CSV</button><button class="btn sm ghost" data-vl="clear">Clear marks</button></div>`;
}
Object.assign(ACT, {'video-lab':() => vlOpen()});
