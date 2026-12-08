/* ---------- Video lab: measure motion from a video, frame by frame ----------
   Teachers open it from Games; students open it from the study hub (student.html), so it needs only esc() from core.js and the browser.
   The video opens from the device and never leaves it. Nothing is saved anywhere except files the user downloads.
   Set up: scale (two clicks on a known length), axes (origin and tilt), lens (fix wide-lens bend), then mark the object frame by frame
   (or auto-track it by plain template matching: no AI). Graphs (vlgraph.js) and a table update as you go.
   Coordinates: clicks are stored in raw video pixels. A point becomes meters by: lens fix (vlUndist) -> origin and tilt -> +y up -> scale.
   Lens model (the standard radial one): r_image = r_true (1 + k1 r² + k2 r⁴), r from the picture's center in half-diagonals. */
const VL_COLORS = ['#1f6fe5', '#e8590c', '#0f9d58', '#a23fd1'];
const VL_KEYS = {x:['x', 'pos'], y:['y', 'pos'], vx:['v_x', 'vel'], vy:['v_y', 'vel'], speed:['speed', 'vel'], ax:['a_x', 'acc'], ay:['a_y', 'acc'], ke:['KE', 'J'], pe:['PE', 'J'], e:['KE + PE', 'J'], px:['p_x', 'mom'], py:['p_y', 'mom'], ptot:['p_x', 'mom'], ketot:['KE', 'J']};
const VL_HTMLK = {x:'x', y:'y', vx:'v<sub>x</sub>', vy:'v<sub>y</sub>', speed:'speed', ax:'a<sub>x</sub>', ay:'a<sub>y</sub>', path:'y vs x', ke:'KE', pe:'PE', e:'KE + PE', px:'p<sub>x</sub>', py:'p<sub>y</sub>', ptot:'total p<sub>x</sub>', ketot:'total KE'};
const VL_SLOPE = {x:'x-velocity', y:'y-velocity', vx:'x-acceleration', vy:'y-acceleration', px:'net x-force', py:'net y-force', ke:'power', ptot:'net outside x-force'};
// the quantity menu, in groups
const VL_QMENU = [['Motion', [['x', 'Position x'], ['y', 'Position y'], ['vx', 'Velocity v<sub>x</sub>'], ['vy', 'Velocity v<sub>y</sub>'], ['speed', 'Speed'], ['ax', 'Acceleration a<sub>x</sub>'], ['ay', 'Acceleration a<sub>y</sub>'], ['path', 'Path: y against x']]],
  ['Energy and momentum (needs the mass)', [['ke', 'Kinetic energy, ½mv²'], ['pe', 'Potential energy, mgy'], ['e', 'Total, KE + PE'], ['px', 'Momentum p<sub>x</sub>'], ['py', 'Momentum p<sub>y</sub>']]],
  ['Collisions (two or more objects, each with its mass)', [['ptot', 'Momentum p<sub>x</sub>: each object and the total'], ['ketot', 'Kinetic energy: each object and the total']]]];
const VL_SURE = 0.82; // auto-follow marks scoring below this (out of 1) are flagged for a check
const VL_SWATCH = ['#1f6fe5', '#e8590c', '#0f9d58', '#a23fd1', '#d6336c', '#0b7285', '#8a6d00', '#10131a'];
const vlGOpt = key => ({key, style:'both', grid:'major', yr:{m:'auto'}, xr:{m:'auto'}, eq:true, equal:true, title:''});
const VL_LENS = {
  main:['Main (1×)', 'The 1× lens bends straight lines very little. Usually no fix is needed. If the motion reaches the edges of the picture, check with the straight-line fix.'],
  uw:['Ultra wide (0.5×)', 'The 0.5× lens bends lines near the edges a lot, so distances there come out short. Use the straight-line fix below, or film again on the 1× lens from farther back.'],
  tele:['Telephoto (2× to 5×)', 'Telephoto lenses barely bend lines and have the least perspective error. Best choice when there is room to stand back.'],
  other:['Other camera', 'Webcams and Chromebook cameras vary. Check with the straight-line fix.']};
let VL = {open:false};
function vlFresh(){ return {tracks:[{name:'A', color:VL_COLORS[0], pts:{}}], cur:0, scale:null, axes:{o:null, ang:0}, lens:{k1:0, k2:0, id:'main'}, lines:[]}; }
// o.follow === false: the teacher turned off "Let the computer follow it" (study hub setting)
function vlOpen(o){
  if (VL.open) return;
  VL = Object.assign({open:true, url:'', name:'', W:0, H:0, ffps:30, fps:30, n:0, f:0, every:1, mode:'scale', tmp:[], view:'split', tab:'graph', corr:false, grid:false,
    g:['x', 'vx', 'ax', 'y'].map(vlGOpt), gn:2, gUser:false, smooth:0, link:true, focus:null, zm:{s:1, x:0, y:0}, touches:new Map(), rad:16, hist:[], redo:[], busy:false, model:{}, rep:{}, hovBack:null, auto:false, fpsGuess:null, lensMsg:''}, vlFresh());
  VL.noFollow = !!(o && o.follow === false);
  // o.teacher: opened from the teacher app (writes question sets); o.sets: the question sets a study hub link carries
  VL.teacher = !!(o && o.teacher); VL.sets = (o && Array.isArray(o.sets) ? o.sets : []).slice(0, 20).map(vlqClean).filter(Boolean); VL.qs = null; VL.qa = null; VL.qe = null;
  if (!document.getElementById('vl-css')){ const st = document.createElement('style'); st.id = 'vl-css'; st.textContent = VL_CSS + VLQ_CSS; document.head.appendChild(st); }
  const el = document.createElement('div'); el.id = 'vl'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'vl-h');
  el.innerHTML = `<header class="vl-top"><h2 id="vl-h">Video lab</h2><span class="vl-file" id="vl-file"></span><span class="vl-sp"></span>
      <div class="vl-seg" role="group" aria-label="Layout">${[['video', 'Video'], ['split', 'Both'], ['graph', 'Big graphs']].map(([k, l]) => `<button type="button" data-vl="view" data-v="${k}">${l}</button>`).join('')}</div>
      <button type="button" class="vl-b" data-vl="fs" title="Full screen (F)">⤢<span class="vl-hide-s"> Full screen</span></button>
      <label class="vl-b vl-pri" title="Open a video from this device">Open a video…<input type="file" accept="video/*,.mov,.mp4,.m4v,.webm" id="vl-in" hidden></label>
      <button type="button" class="vl-b vl-ic" data-vl="file-menu" aria-label="Save, open and export" title="Save, open and export">⋯</button>
      <button type="button" class="vl-b vl-ic" data-vl="help" aria-label="Help and filming tips" title="Help and filming tips">?</button>
      <button type="button" class="vl-b vl-ic" data-vl="close" aria-label="Close the video lab" title="Close (Esc)">✕</button></header>
    <div class="vl-body"><section class="vl-left" aria-label="Video">
      <nav class="vl-steps" id="vl-steps" aria-label="Setup steps"></nav>
      <div class="vl-stage" id="vl-stage"><div class="vl-view" id="vl-view"><video id="vl-v" playsinline muted preload="auto"></video><canvas id="vl-gl" hidden></canvas><svg id="vl-o" class="vl-ov" aria-hidden="true"></svg></div>
        <div class="vl-zm" id="vl-zm" hidden><button type="button" class="vl-b vl-vecb" data-vl="vec" id="vl-vecb" aria-haspopup="true" aria-expanded="false" hidden title="Show velocity and acceleration as arrows on the video">→ Arrows</button><button type="button" class="vl-b vl-ic" data-vl="vzoom" data-k="out" aria-label="Zoom out of the video" title="Zoom out (−)">−</button><span id="vl-zp">100%</span><button type="button" class="vl-b vl-ic" data-vl="vzoom" data-k="in" aria-label="Zoom into the video" title="Zoom in on the object (+). Pinch or Ctrl+scroll zooms where you point; scroll moves around.">+</button><button type="button" class="vl-b vl-ic" data-vl="vzoom" data-k="fit" id="vl-zfit" aria-label="Fill the screen with the video" title="Fill the screen with the video">⤢</button></div>
        <canvas id="vl-loupe" class="vl-loupe" hidden></canvas><div class="vl-hint" id="vl-hint" hidden></div>
        <div class="vl-empty" id="vl-empty"><b>Open a video of something moving</b><span>Film with the phone held still and square to the motion, with a meter stick in the same plane as the motion. The video stays on this device.</span>
          <div class="vl-eb"><label class="vl-b vl-pri vl-lg">Open a video…<input type="file" accept="video/*,.mov,.mp4,.m4v,.webm" class="vl-in2" hidden></label><button type="button" class="vl-b vl-lg" data-vl="sample">Try a sample video</button></div><small>Or drop a video file here.</small>${VL.sets.length ? `<div class="vlq-es"><span>Your teacher’s labs, with questions:</span><div class="vl-eb">${VL.sets.map((s, i) => `<button type="button" class="vl-b" data-vl="q-use" data-i="${i}">${esc(s.t)}</button>`).join('')}</div></div>` : ''}</div></div>
      <div class="vl-ctl" id="vl-ctl"></div></section>
      <section class="vl-right" aria-label="Results"><div class="vl-tabs" role="tablist">${[['graph', 'Graphs'], ['table', 'Table'], ['lens', 'Lens'], ['qs', 'Questions']].map(([k, l]) => `<button type="button" role="tab" data-vl="tab" data-t="${k}" id="vl-tab-${k}">${l}</button>`).join('')}</div>
        <div class="vl-panes"><div class="vl-pane" id="vl-p-graph" role="tabpanel" aria-labelledby="vl-tab-graph"><div class="vl-gbar" id="vl-gbar"></div><div class="vl-fbar" id="vl-fbar"></div><div class="vl-graphs" id="vl-graphs"></div></div>
        <div class="vl-pane" id="vl-p-table" role="tabpanel" aria-labelledby="vl-tab-table" hidden></div>
        <div class="vl-pane" id="vl-p-lens" role="tabpanel" aria-labelledby="vl-tab-lens" hidden></div>
        <div class="vl-pane" id="vl-p-qs" role="tabpanel" aria-labelledby="vl-tab-qs" hidden></div></div></section></div>`;
  document.body.appendChild(el); VL.el = el; VL.prev = document.activeElement;
  const v = VL.v = el.querySelector('#vl-v');
  const pick = f => { if (f) vlLoad(f); };
  el.querySelector('#vl-in').addEventListener('change', e => { pick(e.target.files && e.target.files[0]); e.target.value = ''; });
  el.querySelector('.vl-in2').addEventListener('change', e => { pick(e.target.files && e.target.files[0]); e.target.value = ''; });
  const stg = el.querySelector('#vl-stage');
  stg.addEventListener('dragover', e => { e.preventDefault(); stg.classList.add('drop'); }); stg.addEventListener('dragleave', () => stg.classList.remove('drop'));
  stg.addEventListener('drop', e => { e.preventDefault(); stg.classList.remove('drop'); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f && /^video\//.test(f.type || 'video/')) vlLoad(f); });
  v.addEventListener('loadedmetadata', () => vlMeta());
  v.addEventListener('error', () => vlBad());
  v.addEventListener('seeked', () => { if (VL.pendF != null && !VL.busy){ const f = VL.pendF; VL.pendF = null; vlGo(f); return; } vlFrameShown(); });
  v.addEventListener('pause', () => vlCtl());
  ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerleave'].forEach(t => stg.addEventListener(t, e => vlPtr(e)));
  stg.addEventListener('contextmenu', e => vlMarkMenu(e));
  stg.addEventListener('wheel', e => { if (!VL.W) return; const r = stg.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey){ e.preventDefault(); vlZoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.01)), e.clientX - r.left, e.clientY - r.top); }
    else if (VL.zm.s > 1){ e.preventDefault(); VL.zm.x -= e.deltaX; VL.zm.y -= e.deltaY; vlZoom(1); } }, {passive:false});
  el.addEventListener('click', e => vlAct(e));
  ['input', 'change'].forEach(ev => el.addEventListener(ev, e => vlqInput(e)));
  el.addEventListener('input', e => { const t = e.target.closest('[data-mod]'); if (!t) return; const [ax, k] = t.dataset.mod.split(':'), v = parseFloat(t.value); if (!isFinite(v) || !VL.model[ax]) return; VL.model[ax][k] = v; VL.graphs.forEach(g => g.draw()); vlKeep(); });
  VL.kd = e => vlKey(e); document.addEventListener('keydown', VL.kd, true);
  VL.fsc = () => { if (!document.fullscreenElement && VL.bigPrev){ VL.view = VL.bigPrev; VL.bigPrev = null; } vlLayout(); vlZmBtn(); }; document.addEventListener('fullscreenchange', VL.fsc);
  VL.ro = new ResizeObserver(() => { vlPaint(); }); VL.ro.observe(stg);
  VL.rro = new ResizeObserver(() => { if (VL.qs && !!vlqDock() !== (VL.el.dataset.qdock === '1')) vlLayout(); }); VL.rro.observe(el.querySelector('.vl-right'));
  VL.graphs = [];
  if (VL.sets.length === 1) vlqUse(VL.sets[0]); // one lab from the teacher: its questions are ready at once
  vlqTabs(); vlLayout(); vlPaint();
  const ob = el.querySelector('.vl-in2'); if (ob) ob.closest('label').focus();
}
function vlClose(force){
  if (!force && vlCount() > 2){ vlAsk('Close the video lab?', '<p>Save the analysis as a file to open it again on any computer. Your marks also stay in this browser, so opening this video here again offers to pick up where you left off.</p>', 'Save and close', false, {alt:'Close without saving'}).then(ok => {
    if (ok === true){ vlSaveFile(); vlKeep(true); setTimeout(() => vlClose(true), 300); } else if (ok === 'alt'){ vlForget(); vlClose(true); } }); return; }
  if (!force) vlKeep(true);
  if (VL.url && VL.url.startsWith('blob:')) URL.revokeObjectURL(VL.url);
  (VL.graphs || []).forEach(g => g.destroy()); if (VL.ro) VL.ro.disconnect(); if (VL.rro) VL.rro.disconnect(); if (VL.gro) VL.gro.disconnect();
  document.removeEventListener('keydown', VL.kd, true); document.removeEventListener('fullscreenchange', VL.fsc);
  if (document.fullscreenElement === VL.el) document.exitFullscreen().catch(() => {});
  VL.el.remove(); const p = VL.prev; VL = {open:false}; if (p && p.focus) p.focus();
}
const vlQ = s => VL.el && VL.el.querySelector(s);
const stg0 = () => vlQ('#vl-stage');
// a track's marks split where frames were skipped (more than 3 times the usual step): a lone mark far from the rest is
// usually a click by mistake (often on the first frame), and lines must not join across the gap
function vlRuns(fr){ if (fr.length < 2) return [fr]; const d = fr.slice(1).map((f, i) => f - fr[i]).sort((a, b) => a - b), med = d[Math.floor(d.length / 2)], lim = Math.max(3 * med, 4 * (VL.every || 1));
  const out = [[fr[0]]]; for (let i = 1; i < fr.length; i++){ if (fr[i] - fr[i - 1] > lim) out.push([]); out[out.length - 1].push(fr[i]); } return out; }
const vlUnsure = ti => { const T = VL.tracks[ti]; return T ? Object.keys(T.pts).map(Number).filter(f => T.pts[f][2] != null && T.pts[f][2] < VL_SURE).sort((a, b) => a - b) : []; };
function vlStrays(){ const out = []; VL.tracks.forEach((T, ti) => { const fr = Object.keys(T.pts).map(Number).sort((a, b) => a - b); if (fr.length < 5) return; const R = vlRuns(fr), big = Math.max(...R.map(r => r.length)); if (big < 4) return; R.forEach(r => { if (r.length <= 2 && r.length < big) r.forEach(f => out.push({ti, f})); }); }); return out; }
const vlCount = () => VL.tracks ? VL.tracks.reduce((a, t) => a + Object.keys(t.pts).length, 0) : 0;
function vlToast(msg){ let t = vlQ('#vl-toast'); if (!t){ t = document.createElement('div'); t.id = 'vl-toast'; t.className = 'vl-toast'; t.setAttribute('role', 'status'); VL.el.appendChild(t); } t.textContent = msg; t.classList.add('on'); clearTimeout(VL.tt); VL.tt = setTimeout(() => t.classList.remove('on'), 3200); }
function vlSave(name, data, mime){ const b = data instanceof Blob ? data : new Blob([data], {type:mime}), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); }
// a small dialog inside the lab (the study hub has no app dialogs)
function vlAsk(title, body, ok = 'OK', danger = false, onOpen){
  return new Promise(res => { const w = document.createElement('div'); w.className = 'vl-dlgw';
    w.innerHTML = `<form class="vl-dlg${onOpen && onOpen.wide ? ' vl-dlg-w' : ''}" role="dialog" aria-modal="true" aria-labelledby="vl-dh"><h3 id="vl-dh">${esc(title)}</h3><div class="vl-dlgb">${body}</div><div class="vl-dlga">${onOpen && onOpen.alt ? `<button type="button" class="vl-b" data-x="alt">${esc(onOpen.alt)}</button><span class="vl-sp"></span>` : ''}<button type="button" class="vl-b" data-x="no"${onOpen && onOpen.noCancel ? ' hidden' : ''}>Cancel</button><button type="submit" class="vl-b ${danger ? 'vl-dng' : 'vl-pri'}">${esc(ok)}</button></div></form>`;
    VL.el.appendChild(w); const f = w.querySelector('form'), prev = document.activeElement;
    const end = v => { w.remove(); VL.dlg = null; if (prev && prev.focus) prev.focus(); res(v); };
    VL.dlg = () => end(null);
    f.addEventListener('submit', e => { e.preventDefault(); end(onOpen && onOpen.read ? onOpen.read(f) : true); });
    w.querySelector('[data-x="no"]').addEventListener('click', () => end(null)); const al = w.querySelector('[data-x="alt"]'); if (al) al.addEventListener('click', () => end('alt')); w.addEventListener('pointerdown', e => { if (e.target === w) end(null); });
    if (onOpen && onOpen.init) onOpen.init(f); (f.querySelector('input') || f.querySelector('[type=submit]')).focus(); });
}
// a small menu or panel under a button
function vlPop(btn, html, onPick){
  vlPopClose(); const p = document.createElement('div'); p.className = 'vl-pop'; p.innerHTML = html; VL.el.appendChild(p);
  const r = btn.getBoundingClientRect(), R = VL.el.getBoundingClientRect(); p.style.top = (r.bottom - R.top + 6) + 'px';
  const left = Math.min(r.left - R.left, R.width - p.offsetWidth - 8); p.style.left = Math.max(8, left) + 'px';
  if (r.bottom + p.offsetHeight + 10 > window.innerHeight) p.style.top = Math.max(8, r.top - R.top - p.offsetHeight - 6) + 'px';
  VL.pop = p; VL.popBtn = btn; btn.setAttribute('aria-expanded', 'true');
  p.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b){ e.stopPropagation(); const keep = onPick(b.dataset.p, b, p); if (!keep || keep instanceof Promise) vlPopClose(); } });
  setTimeout(() => { VL.popOut = e => { if (!p.contains(e.target) && !btn.contains(e.target)) vlPopClose(); }; document.addEventListener('pointerdown', VL.popOut, true); });
  const first = p.querySelector('button,input'); if (first) first.focus();
}
function vlPopClose(){ if (VL.pop){ VL.pop.remove(); VL.pop = null; if (VL.popBtn){ VL.popBtn.setAttribute('aria-expanded', 'false'); } } if (VL.popOut){ document.removeEventListener('pointerdown', VL.popOut, true); VL.popOut = null; } }

/* ---------- loading a video ---------- */
function vlLoad(f, url){
  if (VL.url && VL.url.startsWith('blob:')) URL.revokeObjectURL(VL.url);
  VL.url = url || URL.createObjectURL(f); VL.name = f ? f.name : 'Sample: ball thrown across a tiled wall';
  Object.assign(VL, vlFresh(), {mode:'scale', tmp:[], hist:[], redo:[], f:0, W:0, H:0, fpsGuess:null, gUser:false, vid:'', doneMark:false, refs:{}, fc:null, fcBad:false, snapC:null});
  VL.v.src = VL.url; vlQ('#vl-file').textContent = VL.name; vlQ('#vl-empty').hidden = true; vlPaint();
}
function vlBad(){ if (!VL.v || !VL.v.getAttribute('src')) return; vlQ('#vl-empty').hidden = false;
  vlQ('#vl-empty').innerHTML = `<b>This video won't play in this browser</b><span>iPhones save video as HEVC by default, and some Chromebooks can't play it. On the iPhone, open Settings → Camera → Formats and choose Most Compatible, then film again. Or open the video on a computer that plays it and save it as MP4.</span><div class="vl-eb"><label class="vl-b vl-pri vl-lg">Open another video…<input type="file" accept="video/*,.mov,.mp4,.m4v,.webm" class="vl-in3" hidden></label></div>`;
  vlQ('.vl-in3').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (f) vlLoad(f); }); }
async function vlMeta(){
  const v = VL.v; if (!v.videoWidth){ vlBad(); return; }
  VL.W = v.videoWidth; VL.H = v.videoHeight; VL.ft = {}; VL.el.dataset.tall = VL.H > VL.W ? '1' : ''; vlQ('#vl-zm').hidden = false; VL.zm = {s:1, x:0, y:0}; vlZoom(1);
  const g = await vlDetectFps(v); VL.fpsGuess = g; if (g){ VL.ffps = g; VL.fps = g; }
  VL.n = Math.max(1, Math.round(v.duration * VL.ffps)); VL.f = 0;
  vlGL(); vlGo(0); vlLayout(); vlPaint();
  VL.vid = [VL.name, VL.W, VL.H, Math.round(v.duration * 100)].join('|');
  if (VL.loadAfter){ const a = VL.loadAfter; VL.loadAfter = null; vlApplyFile(a); return; }
  // marks kept on this device from the last time this video was open
  const k = vlKept().find(x => x.id === VL.vid);
  if (k && !vlCount() && await vlAsk('Pick up where you left off?', `<p>This video was marked on this device ${vlAgo(k.at)}. Pick up those marks, or start over.</p>`, 'Pick up', false, {alt:'Start over', noCancel:true}) === true) vlApplyFile(k.data, 'Picked up where you left off.');
}
/* ---------- keeping the marks on this device (never sent anywhere), so closing by accident loses nothing ---------- */
function vlKept(){ try { return JSON.parse(localStorage.getItem('vl-kept') || '[]'); } catch (e){ return []; } }
function vlAnalysis(){ return {kind:'eza-video-lab', v:1, video:VL.name, W:VL.W, H:VL.H, fps:VL.fps, ffps:VL.ffps, every:VL.every, tracks:VL.tracks, scale:VL.scale, axes:VL.axes, lens:VL.lens, lines:VL.lines, graphs:{g:VL.g, gn:VL.gn, smooth:VL.smooth, link:VL.link, gUser:VL.gUser}, model:VL.model, rep:VL.rep, ...(VL.ft && Object.keys(VL.ft).length ? {ft:VL.ft} : {}), ...(VL.qs ? {qs:VL.qs, qa:VL.qa} : {})}; }
function vlKeep(now){ clearTimeout(VL.keepT); if (!VL.vid || VL.name.startsWith('Sample')) return; const go = () => { try { const L = vlKept().filter(x => x.id !== VL.vid); if (vlCount() || VL.scale) L.push({id:VL.vid, at:Date.now(), data:vlAnalysis()}); localStorage.setItem('vl-kept', JSON.stringify(L.slice(-6))); } catch (e){} }; if (now) go(); else VL.keepT = setTimeout(go, 1200); }
function vlForget(){ clearTimeout(VL.keepT); try { localStorage.setItem('vl-kept', JSON.stringify(vlKept().filter(x => x.id !== VL.vid))); } catch (e){} }
function vlAgo(t){ const m = Math.round((Date.now() - t) / 60000); return m < 2 ? 'a moment ago' : m < 90 ? `${m} minutes ago` : m < 36 * 60 ? `${Math.round(m / 60)} hours ago` : `on ${new Date(t).toLocaleDateString()}`; }
function vlSaveFile(){ vlSave((VL.name || 'video').replace(/\.[^.]+$/, '') + '.videolab.json', JSON.stringify(vlAnalysis()), 'application/json'); }
// the frame rate the file plays at: let it play a moment at quarter speed and read each frame's time
function vlDetectFps(v){
  if (!v.requestVideoFrameCallback) return Promise.resolve(null);
  return new Promise(res => { const ts = []; let done = false;
    const fin = () => { if (done) return; done = true; v.pause(); v.playbackRate = 1;
      const d = []; for (let i = 1; i < ts.length; i++){ const x = ts[i] - ts[i - 1]; if (x > 1e-4) d.push(x); } d.sort((a, b) => a - b);
      if (d.length < 3) return res(null); const one = d.filter(x => x < d[0] * 1.6), dt = one.reduce((a, b) => a + b, 0) / one.length, f = 1 / dt; // gaps of one frame (files round times to the millisecond)
      const std = [23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60, 100, 119.88, 120, 239.76, 240];
      const near = std.filter(s => Math.abs(s - f) / s < 0.03).sort((a, b) => Math.abs(a - f) - Math.abs(b - f))[0]; res(near ? Math.round(near * 1000) / 1000 : Math.round(f * 10) / 10); };
    const cb = (now, m) => { ts.push(m.mediaTime); if (ts.length >= 16) fin(); else if (!done) v.requestVideoFrameCallback(cb); };
    v.requestVideoFrameCallback(cb); v.playbackRate = 0.25; v.play().catch(fin); setTimeout(fin, 2500); });
}
const vlT = f => f / VL.fps;                                  // time of a frame, from the rate it was filmed at
// go to a frame: the middle of its time on screen, so the browser shows that exact frame. While a seek is still running
// (dragging the slider fires many), keep only the newest frame and go there when it lands, so the picture follows the drag.
function vlGo(f){ const v = VL.v; if (!v || !VL.n) return; f = Math.max(0, Math.min(VL.n - 1, Math.round(f))); VL.f = f; if (!v.paused) v.pause();
  vlCtl(); vlSyncGraphs(); if (v.seeking){ VL.pendF = f; return; } VL.pendF = null;
  const t = (f + 0.5) / VL.ffps; if (Math.abs(v.currentTime - t) > 1e-4){ vlFtWatch(f); v.currentTime = Math.min(t, Math.max(0, v.duration - 1e-3)); } else vlFrameShown(); }
// each frame's own time in the file, read when the browser shows it. A phone can film at an uneven rate (more often in dim
// light), and then counting frames at the nominal rate gives the wrong times; vlData uses these when they differ.
// The callback is asked for once the seek lands, so it can only be the frame that seek shows.
function vlFtWatch(f){ const v = VL.v; if (!v || !v.requestVideoFrameCallback) return; const tok = VL.ftTok = (VL.ftTok || 0) + 1;
  v.addEventListener('seeked', () => { if (VL.ftTok !== tok) return; v.requestVideoFrameCallback((now, m) => { if (VL.v === v && VL.ftTok === tok && v.paused && isFinite(m.mediaTime)) (VL.ft || (VL.ft = {}))[f] = m.mediaTime; }); }, {once:true}); }
function vlFrameShown(){ if (!VL.v || VL.v.paused === false) return; vlRender(); vlPaint(); vlZoomLoupe(); }
function vlPlay(){ const v = VL.v; if (!v || !VL.n) return; if (!v.paused){ v.pause(); return; }
  if (VL.f >= VL.n - 1) vlGo(0); v.play(); vlCtl();
  const tick = (now, m) => { if (v.paused || !VL.open) return; VL.f = Math.max(0, Math.min(VL.n - 1, Math.floor(m.mediaTime * VL.ffps + 0.01))); vlRender(); vlPaint(); vlCtlTime(); vlSyncGraphs(); v.requestVideoFrameCallback(tick); };
  if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(tick); }

/* ---------- lens model ---------- */
function vlLensDist(p, k1 = VL.lens.k1, k2 = VL.lens.k2){ const R = Math.hypot(VL.W, VL.H) / 2, cx = VL.W / 2, cy = VL.H / 2, u = (p[0] - cx) / R, v = (p[1] - cy) / R, r2 = u * u + v * v, f = 1 + k1 * r2 + k2 * r2 * r2; return [cx + u * f * R, cy + v * f * R]; }
function vlUndist(p, k1 = VL.lens.k1, k2 = VL.lens.k2){ if (!k1 && !k2) return p; const R = Math.hypot(VL.W, VL.H) / 2, cx = VL.W / 2, cy = VL.H / 2, u = (p[0] - cx) / R, v = (p[1] - cy) / R, rd = Math.hypot(u, v); if (rd < 1e-9) return p;
  let r = rd; for (let i = 0; i < 25; i++){ const r2 = r * r, g = r * (1 + k1 * r2 + k2 * r2 * r2) - rd, d = 1 + 3 * k1 * r2 + 5 * k2 * r2 * r2; if (Math.abs(d) < 1e-6) break; const n = r - g / d; if (!isFinite(n) || n < 0) break; if (Math.abs(n - r) < 1e-12){ r = n; break; } r = n; }
  const s = r / rd; return [cx + u * s * R, cy + v * s * R]; }
// what's on screen: the raw frame, or the straightened one
const vlDisp = p => VL.corr ? vlUndist(p) : p;
const vlFromDisp = p => VL.corr ? vlLensDist(p) : p;
// the corrected picture, drawn by the graphics card: each output pixel looks up where the lens put it
function vlGL(){
  const cv = vlQ('#vl-gl'); if (!cv || !VL.W) return; const s = Math.min(1, 1600 / Math.max(VL.W, VL.H)); cv.width = Math.round(VL.W * s); cv.height = Math.round(VL.H * s); VL.glS = s;
  const gl = cv.getContext('webgl', {preserveDrawingBuffer:true}) || null; VL.gl = gl; if (!gl) return;
  const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 q;void main(){q=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 q;uniform sampler2D T;uniform vec2 S;uniform float k1,k2;void main(){vec2 p=(q-.5)*S;float R=length(S)*.5;vec2 u=p/R;float r2=dot(u,u);vec2 w=u*(1.+k1*r2+k2*r2*r2)*R/S+.5;if(w.x<0.||w.y<0.||w.x>1.||w.y>1.)gl_FragColor=vec4(.04,.05,.07,1.);else gl_FragColor=texture2D(T,w);}'));
  gl.linkProgram(pr); gl.useProgram(pr); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
  VL.glu = {S:gl.getUniformLocation(pr, 'S'), k1:gl.getUniformLocation(pr, 'k1'), k2:gl.getUniformLocation(pr, 'k2')};
}
function vlRender(){ const cv = vlQ('#vl-gl'); if (!cv) return; const on = VL.corr && VL.gl && VL.W; cv.hidden = !on; VL.v.style.visibility = on ? 'hidden' : ''; if (!on) return;
  const gl = VL.gl; try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, VL.v); } catch (e){ return; }
  gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(VL.glu.S, VL.W, VL.H); gl.uniform1f(VL.glu.k1, VL.lens.k1); gl.uniform1f(VL.glu.k2, VL.lens.k2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

/* ---------- from clicks to meters ---------- */
function vlOrigin(){ if (VL.axes.o) return VL.axes.o; for (const T of VL.tracks){ const k = Object.keys(T.pts).map(Number).sort((a, b) => a - b)[0]; if (k != null) return T.pts[k]; } return [VL.W / 2, VL.H / 2]; }
function vlMPerPx(){ const s = VL.scale; if (!s) return null; const a = vlUndist(s.a), b = vlUndist(s.b), d = Math.hypot(b[0] - a[0], b[1] - a[1]); return d > 0 ? s.len / d : null; }
function vlWorld(p){ const q = vlUndist(p), o = vlUndist(vlOrigin()), m = vlMPerPx() || 1, dx = q[0] - o[0], dy = -(q[1] - o[1]), c = Math.cos(VL.axes.ang), s = Math.sin(VL.axes.ang); return [(dx * c + dy * s) * m, (-dx * s + dy * c) * m]; }
const vlU = () => vlMPerPx() ? 'm' : 'px';
// every object's data: t, x, y, and velocities and accelerations from centered differences: (value after − value before) ÷ (time between).
// The first and last points have no point on one side, so they get no velocity (and the first and last two, no acceleration).
function vlData(){
  let f0 = Infinity; VL.tracks.forEach(T => Object.keys(T.pts).forEach(k => { f0 = Math.min(f0, +k); }));
  // rates never reach across skipped frames (a stray mark far from the rest would give a huge made-up velocity): g[i] is the stretch point i belongs to
  let G = [];
  // with even spacing this is (after − before) ÷ (time between); where a frame is missing (skipped, or a mark deleted) the two
  // sides are weighted so it is still the slope at this point, not halfway into the gap (exact for any steady acceleration)
  const d1 = (t, y) => y.map((_, i) => { if (!(i > 0 && i < y.length - 1 && G[i - 1] === G[i] && G[i + 1] === G[i] && isFinite(y[i - 1]) && isFinite(y[i + 1]))) return NaN; const h1 = t[i] - t[i - 1], h2 = t[i + 1] - t[i];
    return Math.abs(h1 - h2) < 1e-9 ? (y[i + 1] - y[i - 1]) / (h1 + h2) : ((y[i + 1] - y[i]) * h1 / h2 + (y[i] - y[i - 1]) * h2 / h1) / (h1 + h2); });
  // smoothing: a parabola through 2h + 1 points around each one; its slope is the velocity there, twice its x² number the acceleration
  const sg = (t, y, h) => { const v = y.map(() => NaN), a = y.map(() => NaN);
    for (let i = h; i < y.length - h; i++){ if (G[i - h] !== G[i] || G[i + h] !== G[i]) continue; const X = [], Y = []; for (let j = i - h; j <= i + h; j++) if (isFinite(y[j])){ X.push(t[j] - t[i]); Y.push(y[j]); } if (X.length < 2 * h + 1) continue; const F = vgFit(X, Y, 'quad'); if (F){ v[i] = F.c[1]; a[i] = 2 * F.c[0]; } } return [v, a]; };
  const h = VL.smooth || 0, m = vlU() === 'm';
  const tOf = vlTimes(f0);
  return VL.tracks.map(T => { let fr = Object.keys(T.pts).map(Number).sort((a, b) => a - b); if (tOf.dup) fr = fr.filter(f => !tOf.dup.has(f)); G = []; vlRuns(fr).forEach((r, k) => r.forEach(() => G.push(k))); const t = fr.map(tOf), P = fr.map(f => vlWorld(T.pts[f])), x = P.map(p => p[0]), y = P.map(p => p[1]);
    // split at bounces and hits too, so no velocity, acceleration or fit mixes the motion before one with the motion after it
    const hits = vlHits(t, x, y, G); if (hits.length){ let k = 0; G = G.map((g, i) => { while (k < hits.length && hits[k].i < i) k++; return g * 100 + k; }); }
    const pc = G.slice(), parts = vlParts(pc, hits, t);
    let vx, vy, ax, ay; if (h){ [vx, ax] = sg(t, x, h); [vy, ay] = sg(t, y, h); } else { vx = d1(t, x); vy = d1(t, y); ax = d1(t, vx); ay = d1(t, vy); }
    const speed = vx.map((v, i) => Math.hypot(v, vy[i])), M = m && T.m > 0 ? T.m : NaN, ke = speed.map(v => 0.5 * M * v * v), pe = y.map(q => M * 9.8 * q);
    return {T, fr, t, x, y, vx, vy, ax, ay, speed, ke, pe, e:ke.map((k, i) => k + pe[i]), px:vx.map(v => M * v), py:vy.map(v => M * v), pc, hits, parts}; });
}
// a fall with air: y'' = −g − k·v|v| (air pushes against the motion, harder the faster it goes). Least squares for the start
// height y0, start velocity v0, g and k, by Gauss–Newton steps with Levenberg damping, from the plain curve fit's numbers.
// Returns {g, k, seG, seK, a0, a1, ok} or null. a0, a1: the acceleration at the first and last point. No AI: classical fitting.
function vlAirFit(t, y){
  const n = t.length; if (n < 10) return null; const Q = vgFit(t, y, 'quad'); if (!Q) return null; const T0 = t[0];
  let dmin = Infinity; for (let i = 1; i < n; i++) dmin = Math.min(dmin, t[i] - t[i - 1]); if (!(dmin > 0)) return null; const h = dmin / 6;
  const sim = p => { const [y0, v0, g, k] = p, out = new Array(n); let Y = y0, V = v0, tt = T0, j = 0; const acc = v => -g - k * v * Math.abs(v);
    while (j < n){ while (j < n && t[j] <= tt + 1e-12){ out[j] = Y; j++; } if (j >= n) break; const s = Math.min(h, t[j] - tt);
      const k1v = acc(V), k1y = V, k2v = acc(V + s / 2 * k1v), k2y = V + s / 2 * k1v, k3v = acc(V + s / 2 * k2v), k3y = V + s / 2 * k2v, k4v = acc(V + s * k3v), k4y = V + s * k3v;
      Y += s / 6 * (k1y + 2 * k2y + 2 * k3y + k4y); V += s / 6 * (k1v + 2 * k2v + 2 * k3v + k4v); tt += s; } return out; };
  const res = p => { const m = sim(p); return y.map((v, i) => v - m[i]); }, ss = r => r.reduce((a, b) => a + b * b, 0);
  let p = [Q.f(T0), 2 * Q.c[0] * T0 + Q.c[1], -2 * Q.c[0], 0], r = res(p), S = ss(r), lam = 1e-3;
  const solve = (A, b) => { const m = b.length, M = A.map((row, i) => [...row, b[i]]); for (let c = 0; c < m; c++){ let q = c; for (let i = c + 1; i < m; i++) if (Math.abs(M[i][c]) > Math.abs(M[q][c])) q = i; [M[c], M[q]] = [M[q], M[c]]; if (Math.abs(M[c][c]) < 1e-300) return null; for (let i = 0; i < m; i++) if (i !== c){ const f = M[i][c] / M[c][c]; for (let j = c; j <= m; j++) M[i][j] -= f * M[c][j]; } } return M.map((row, i) => row[m] / row[i]); };
  const jac = p => { const J = Array.from({length:n}, () => new Array(4)); const m0 = sim(p); for (let c = 0; c < 4; c++){ const d = c === 3 ? 1e-4 : Math.max(1e-6, Math.abs(p[c]) * 1e-6), q = p.slice(); q[c] += d; const m = sim(q); for (let i = 0; i < n; i++) J[i][c] = (m[i] - m0[i]) / d; } return J; };
  let J = jac(p);
  for (let it = 0; it < 40; it++){ const A = [0, 1, 2, 3].map(a => [0, 1, 2, 3].map(b => J.reduce((s, row) => s + row[a] * row[b], 0))), g = [0, 1, 2, 3].map(a => J.reduce((s, row, i) => s + row[a] * r[i], 0));
    const Ad = A.map((row, i) => row.map((v, j) => i === j ? v * (1 + lam) : v)), dp = solve(Ad, g); if (!dp) break; const q = p.map((v, i) => v + dp[i]); q[3] = Math.max(0, q[3]);
    const r2 = res(q), S2 = ss(r2); if (S2 < S){ const done = S - S2 < S * 1e-10; p = q; r = r2; S = S2; lam = Math.max(1e-7, lam / 4); J = jac(p); if (done) break; } else { lam *= 8; if (lam > 1e8) break; } }
  const A = [0, 1, 2, 3].map(a => [0, 1, 2, 3].map(b => J.reduce((s, row) => s + row[a] * row[b], 0))), s2 = S / Math.max(1, n - 4);
  const inv = [0, 1, 2, 3].map(c => solve(A, [0, 1, 2, 3].map(i => i === c ? 1 : 0))); if (inv.some(x => !x)) return null;
  const [, v0, g, k] = p, m = sim(p), v1 = (() => { const i = n - 1; return (m[i] - m[i - 1]) / (t[i] - t[i - 1]); })(), acc = v => -g - k * v * Math.abs(v);
  return {g, k, seG:Math.sqrt(Math.max(0, inv[2][2] * s2)), seK:Math.sqrt(Math.max(0, inv[3][3] * s2)), a0:acc(v0), a1:acc(v1), rms:Math.sqrt(S / n), qa:2 * Q.c[0]};
}
// "Why not −9.8?": what a fall's own marks say about the difference. Air shows as an acceleration that weakens as the
// object speeds up (vlAirFit); a steady acceleration that is still off points to the scale or the frame rate, which the
// marks can't show, so the advice names them. a: the fit's acceleration; ta, tb: the times it used. Returns HTML or ''.
function vlWhy(d, ta, tb, a){
  if (vlU() !== 'm' || !(a < -4 && a > -16)) return ''; let ix = d.t.map((t, i) => i).filter(i => d.t[i] >= ta - 1e-9 && d.t[i] <= tb + 1e-9);
  const cnt = {}; ix.forEach(i => { cnt[d.pc[i]] = (cnt[d.pc[i]] || 0) + 1; }); const big = +Object.keys(cnt).sort((p, q) => cnt[q] - cnt[p])[0]; ix = ix.filter(i => d.pc[i] === big);
  const off = (Math.abs(a) - 9.8) / 9.8, n2 = v => vgSig(v, 2), n3 = v => vgSig(v, 3), R = ix.length >= 10 ? vlAirFit(ix.map(i => d.t[i]), ix.map(i => d.y[i])) : null;
  const air = R && R.k > 3 * R.seK && Math.abs(R.a1 - R.a0) > 0.3 && R.g > 8 && R.g < 11.6;
  if (air) return `<details class="vg-det" data-k="why"><summary>Why not −9.8? Air slowed it</summary><div class="vg-dp"><p class="vg-sm">Its acceleration got weaker as it sped up: about ${n2(R.a0)} m/s² at the start and ${n2(R.a1)} m/s² at the end. That is air pushing against the motion, harder the faster it goes. A curve that allows for air gives <b>g = ${n3(R.g)} ± ${vgSig(R.seG, 1)} m/s²</b>. A heavier ball, such as a tennis ball, feels the air less.</p></div></details>`;
  if (Math.abs(off) < 0.04) return '';
  const fn = v => String(+(+v).toFixed(3)), fr = VL.fps !== VL.ffps ? `${fn(VL.fps)} fps (the file plays at ${fn(VL.ffps)})` : `${fn(VL.fps)} fps`;
  return `<details class="vg-det" data-k="why"><summary>Why not −9.8? ${Math.round(Math.abs(off) * 100)}% ${off < 0 ? 'under' : 'over'}</summary><div class="vg-dp"><p class="vg-sm">${R ? 'The acceleration stayed steady as it sped up, so air isn’t the cause. ' : ''}A steady miss like this almost always comes from the scale or the frame rate:</p><ul class="vg-sm vg-ul">
    <li>The meter stick must be exactly as far from the camera as the ball. A stick 10 cm closer than the ball, with the camera 3 m away, makes every number about 3% too ${off < 0 ? 'small' : 'big'}${off < 0 ? '' : ' (here the stick was probably farther than the ball)'}. Stand back farther so a small gap matters less.</li>
    <li>The frame rate must be the rate it was filmed at. This video uses ${fr}${VL.tReal ? ', with each frame’s own time from the file' : ''}. A slow-motion video needs its filmed rate, such as 240 fps (change it under the video).</li>
    <li>Use the 1× lens, not 0.5×, and keep the ball away from the edges of the picture.</li></ul></div></details>`; }
// bounces and hits: places where the velocity jumps from one value to another (a ball meeting the floor, a cart meeting a wall).
// At each place, a curve through about 0.1 s of marks before it and one through the marks after it are compared with a single
// curve through all of them. A real hit makes the two curves fit far better than one, and their velocities differ there by a lot.
// A hand letting go changes the acceleration but not the velocity, so it is not split; one bad mark is found and left alone.
// Returns [{i, t, up}]: split after point i; up: the jump was mostly up or down (a bounce).
function vlHits(t, x, y, G){
  const n = t.length; if (n < 10) return [];
  const dts = []; for (let i = 1; i < n; i++) if (G[i] === G[i - 1] && t[i] > t[i - 1]) dts.push(t[i] - t[i - 1]); if (!dts.length) return []; dts.sort((a, b) => a - b);
  const k = Math.max(5, Math.min(36, Math.round(0.12 / dts[Math.floor(dts.length / 2)])));
  const fit = (a, b) => { const T = t.slice(a, b + 1), F = [x, y].map(P => vgFit(T, P.slice(a, b + 1), 'quad')); return F[0] && F[1] ? {F, ssr:F.reduce((s, f) => s + f.rmse * f.rmse * f.n, 0)} : null; };
  const span = Math.max(Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)) || 1, floor = (span * 2e-4) ** 2;
  const sp = []; for (let i = 1; i < n; i++) if (G[i] === G[i - 1] && t[i] > t[i - 1]) sp.push(Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]) / (t[i] - t[i - 1])); sp.sort((a, b) => a - b);
  const vTyp = sp[Math.floor(sp.length / 2)] || 0, C = [], cand = [];
  // first pass: the two curves at every place, and how far the marks stray from them (their typical scatter is the noise)
  for (let i = 3; i < n - 4; i++){
    let a = i, b = i + 1; while (a > 0 && i - a + 1 < k && G[a - 1] === G[i]) a--; while (b < n - 1 && b - i < k && G[b + 1] === G[i + 1]) b++;
    if (G[i] !== G[i + 1] || i - a + 1 < 4 || b - i < 4) continue;
    const P = fit(a, i), Q = fit(i + 1, b); if (!P || !Q) continue; cand.push({i, a, b, P, Q, nz:(P.ssr + Q.ssr) / (2 * (b - a + 1 - 6))}); }
  const nzs = cand.map(c => c.nz).sort((p, q) => p - q), noise = Math.max(floor, nzs[Math.floor(nzs.length / 2)] || 0);
  for (const {i, a, b, P, Q} of cand){ const tb = (t[i] + t[i + 1]) / 2, d = f => 2 * f.c[0] * tb + f.c[1];
    const dv = Math.hypot(d(Q.F[0]) - d(P.F[0]), d(Q.F[1]) - d(P.F[1])); if (!(dv > 0.35 * vTyp)) continue;
    const J = fit(a, b); if (!J) continue; const m = b - a + 1;
    // how much better two curves fit than one, against the scatter of the marks (an F-test); ordinary motion stays under about 10
    const Fs = (J.ssr - P.ssr - Q.ssr) / 6 / noise; if (Fs < 20) continue;
    // one bad mark: take out the point the single curve misses most; if one curve then fits fine, it was a bad mark, not a hit
    let w = -1, wr = -1; for (let q = a; q <= b; q++){ const r = (x[q] - J.F[0].f(t[q])) ** 2 + (y[q] - J.F[1].f(t[q])) ** 2; if (r > wr){ wr = r; w = q; } }
    const keep = []; for (let q = a; q <= b; q++) if (q !== w) keep.push(q); const T2 = keep.map(q => t[q]), J2 = [x, y].map(Pp => vgFit(T2, keep.map(q => Pp[q]), 'quad'));
    if (J2[0] && J2[1] && J2.reduce((s, f) => s + f.rmse * f.rmse * f.n, 0) / Math.max(1, m - 1 - 6) < 6 * noise) continue;
    C.push({i, dv, S:P.ssr + Q.ssr, up:Math.abs(d(Q.F[1]) - d(P.F[1])) >= Math.abs(d(Q.F[0]) - d(P.F[0]))}); }
  // places near a hit look like hits too (their curves reach across it): in each run of them, keep the one where the two curves fit best
  const out = []; let grp = []; const close = () => { if (grp.length) out.push(grp.reduce((p, q) => q.S < p.S ? q : p)); grp = []; };
  C.forEach(c => { if (grp.length && c.i - grp[grp.length - 1].i >= 1.5 * k) close(); grp.push(c); }); close();
  const res = out.map(c => { const ci = vlHitCut(t, x, y, G, c.i, c.i); return {i:ci, t:(t[ci] + t[ci + 1]) / 2, up:c.up}; }).filter((h, q, A) => !q || h.i !== A[q - 1].i);
  return res.length * 8 > n ? [] : res; }
// the exact place to split: the floor is often met between two frames, so the frame next to the jump can belong to either side.
// Try each split near the jump and keep the one where a curve through the points before it and one through the points after
// it fit best (a point on the wrong side would pull a fit, and the acceleration it gives, away from the truth).
function vlHitCut(t, x, y, G, i, e){ const W = 8, n = t.length, run = G[i];
  const ssr = (a, b) => { if (b - a + 1 < 4) return 0; let s = 0; for (const P of [x, y]){ const F = vgFit(t.slice(a, b + 1), P.slice(a, b + 1), 'quad'); if (!F) return Infinity; s += F.rmse * F.rmse * F.n; } return s; };
  let best = i, bc = Infinity;
  for (let k = Math.max(1, i - 1); k <= Math.min(n - 2, e + 1); k++){ if (G[k] !== run || G[k + 1] !== run) continue; let a = k; while (a > 0 && k - a + 1 < W && G[a - 1] === run) a--; let b = k + 1; while (b < n - 1 && b - k < W && G[b + 1] === run) b++;
    const c = ssr(a, k) + ssr(k + 1, b); if (c < bc - 1e-12){ bc = c; best = k; } }
  return best; }
// a name for each piece of the data: "Before the bounce", "After the bounce", "After bounce 2", or "Part 2" after a gap in the marks
function vlParts(pc, hits, t){ const ids = [...new Set(pc)], word = h => h.up ? 'bounce' : 'hit', one = hits.length === 1;
  const o = {}; ids.forEach((id, k) => { const i0 = pc.indexOf(id), h = hits.filter(q => q.i < i0).length;
    o[id] = !hits.length ? (ids.length > 1 ? `Part ${k + 1}` : '') : h === 0 ? `Before the ${word(hits[0])}` : one ? `After the ${word(hits[0])}` : `After ${word(hits[h - 1])} ${h}`; }); return o; }
// the time of each marked frame from the first one: the frame count at the filmed rate, unless the file's own frame times
// (VL.ft) are known for every marked frame and differ from that by more than a third of a frame. A frame the file repeats
// (same time as the marked frame before it) is the same picture twice, so it is left out (dup).
function vlTimes(f0){ const nom = f => vlT(f - f0), ft = VL.ft || {}, all = [...new Set(VL.tracks.flatMap(T => Object.keys(T.pts).map(Number)))].sort((a, b) => a - b);
  VL.tReal = false; if (!all.length || all.some(f => !isFinite(ft[f]))) return nom;
  const k = VL.ffps / VL.fps, real = f => (ft[f] - ft[all[0]]) * k + vlT(all[0] - f0), dup = new Set(); for (let i = 1; i < all.length; i++) if (Math.abs(ft[all[i]] - ft[all[i - 1]]) < 1e-6) dup.add(all[i]);
  const off = Math.max(...all.map(f => Math.abs(real(f) - nom(f)))); if (off < 0.34 / VL.fps && !dup.size) return nom;
  VL.tReal = true; const r = f => real(f); if (dup.size) r.dup = dup; return r; }
function vlUnit(kind){ const u = vlU(); return kind === 'J' ? 'J' : kind === 'mom' ? 'kg·m/s' : kind === 'pos' ? u : kind === 'vel' ? `${u}/s` : `${u}/s²`; }
const VL_NEEDM = {ke:1, pe:1, e:1, px:1, py:1, ptot:1, ketot:1};

/* ---------- pointer on the video ---------- */
function vlAt(e){ const r = VL.v.getBoundingClientRect(), W = VL.W || 1, H = VL.H || 1, s = Math.min(r.width / W, r.height / H), ox = r.left + (r.width - W * s) / 2, oy = r.top + (r.height - H * s) / 2;
  return {d:[(e.clientX - ox) / s, (e.clientY - oy) / s], s, ox, oy}; }
// zoom the video around a point of the stage (in stage pixels), keeping the picture covering the stage
// zoom the video by f around a point of the stage (in stage pixels): that point stays put. center: the point also moves to the
// middle of the stage (the + and − buttons bring the object to the middle). The picture never slides past its own edges, and a
// picture narrower than the stage stays centered, so zooming never fills the view with the black margin.
function vlZoom(f, px, py, center){ const st = vlQ('#vl-stage'), z = VL.zm; if (!st) return; const W = st.clientWidth, H = st.clientHeight;
  if (px == null){ px = W / 2; py = H / 2; } const s = Math.max(1, Math.min(8, z.s * f)), ux = (px - z.x) / z.s, uy = (py - z.y) / z.s; // the point before zooming
  z.x = center ? W / 2 - ux * s : px - ux * s; z.y = center ? H / 2 - uy * s : py - uy * s; z.s = s;
  const s0 = VL.W && VL.H ? Math.min(W / VL.W, H / VL.H) : 1, cw = (VL.W || W) * s0, ch = (VL.H || H) * s0, cx = (W - cw) / 2, cy = (H - ch) / 2; // the picture, unzoomed
  const fit = (t, n, c0, cn) => cn * s <= n ? n / 2 - (c0 + cn / 2) * s : Math.min(-c0 * s, Math.max(n - (c0 + cn) * s, t));
  z.x = fit(z.x, W, cx, cw); z.y = fit(z.y, H, cy, ch); if (s === 1){ z.x = 0; z.y = 0; }
  vlQ('#vl-view').style.transform = s === 1 ? '' : `translate(${z.x}px,${z.y}px) scale(${s})`; vlQ('#vl-zp').textContent = Math.round(s * 100) + '%'; vlZmBtn(); vlPaint(); }
// where + and − aim (video pixels): the object (its mark on this frame, or where its last marks say it is now), the scale end
// just clicked, else nothing (the middle)
function vlZoomAim(){ const T = VL.tracks[VL.cur];
  if (VL.mode === 'scale' || !VL.scale){ if (VL.tmp.length) return VL.tmp[VL.tmp.length - 1]; if (VL.scale) return [(VL.scale.a[0] + VL.scale.b[0]) / 2, (VL.scale.a[1] + VL.scale.b[1]) / 2]; return null; }
  if (VL.mode === 'axes') return vlOrigin();
  if (!T) return null; if (T.pts[VL.f]) return T.pts[VL.f];
  const fr = Object.keys(T.pts).map(Number).sort((a, b) => a - b), bf = fr.filter(f => f < VL.f), af = fr.filter(f => f > VL.f);
  const a = bf[bf.length - 1], b = bf[bf.length - 2];
  if (a != null && b != null && VL.f - a <= 6 * (VL.every || 1)){ const k = (VL.f - a) / (a - b), P = T.pts[a], Q = T.pts[b]; return [Math.min(VL.W, Math.max(0, P[0] + (P[0] - Q[0]) * k)), Math.min(VL.H, Math.max(0, P[1] + (P[1] - Q[1]) * k))]; }
  if (a != null) return T.pts[a]; if (af.length) return T.pts[af[0]]; return null; }
// the + and − buttons and keys: around the pointer when it is over the video (keys only), else around the object, brought to the middle
function vlZoomStep(f, keys){ const st = vlQ('#vl-stage'); if (!st || !VL.W) return;
  if (keys && VL.hovP){ vlZoom(f, VL.hovP[0], VL.hovP[1]); return; }
  const q = f > 1 ? vlZoomAim() : null; if (!q){ vlZoom(f); return; }
  const A = vlAt({clientX:0, clientY:0}), r = st.getBoundingClientRect(), d = vlDisp(q); vlZoom(f, A.ox + d[0] * A.s - r.left, A.oy + d[1] * A.s - r.top, true); }
// the button beside the zoom: zoomed in, it shows the whole video again; at 100 %, it fills the screen with the video (and back)
function vlZmBtn(){ const b = vlQ('#vl-zfit'); if (!b) return; const z = VL.zm.s > 1, big = !!document.fullscreenElement;
  const [t, l] = z ? ['⤡', 'Show the whole video (0)'] : big ? ['⤡', 'Leave full screen (Esc)'] : ['⤢', 'Fill the screen with the video'];
  b.textContent = t; if (b.hasAttribute('data-tip')) b.dataset.tip = l; else b.title = l; b.setAttribute('aria-label', l.replace(/ \(.*\)$/, '')); }
function vlHandles(){ // things that can be dragged in the current step, in screen-space video pixels
  const H = []; if (VL.mode === 'scale' && VL.scale){ H.push(['sa', vlDisp(VL.scale.a)], ['sb', vlDisp(VL.scale.b)]); }
  if (VL.mode === 'axes'){ const o = vlDisp(vlOrigin()), L = Math.max(VL.W, VL.H) * 0.14; H.push(['o', o], ['rot', [o[0] + L * Math.cos(VL.axes.ang), o[1] - L * Math.sin(VL.axes.ang)]]); }
  return H; }
function vlPtr(e){
  if (!VL.W || VL.busy || (e.target.closest && e.target.closest('.vl-zm'))) return;
  if (e.pointerType === 'touch'){ const T = VL.touches;
    if (e.type === 'pointerdown') T.set(e.pointerId, [e.clientX, e.clientY]); else if (e.type === 'pointermove' && T.has(e.pointerId)) T.set(e.pointerId, [e.clientX, e.clientY]); else if (e.type !== 'pointermove') T.delete(e.pointerId);
    if (T.size >= 2){ const [a, b] = [...T.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = vlQ('#vl-stage').getBoundingClientRect();
      if (VL.pinch){ VL.zm.x += m[0] - VL.pinch.m[0]; VL.zm.y += m[1] - VL.pinch.m[1]; vlZoom(d / Math.max(1, VL.pinch.d), m[0] - r.left, m[1] - r.top); }
      VL.pinch = {m, d}; VL.aim = null; vlLoupe(null); return; }
    if (VL.pinch){ if (!T.size) VL.pinch = null; return; } }
  const A = vlAt(e), p = A.d, inside = p[0] >= 0 && p[1] >= 0 && p[0] <= VL.W && p[1] <= VL.H, grab = 14 / A.s;
  { const r = stg0().getBoundingClientRect(); VL.hovP = e.type !== 'pointerleave' && inside && e.pointerType === 'mouse' ? [e.clientX - r.left, e.clientY - r.top] : null; }
  if (e.type === 'pointerleave'){ if (!VL.aim) vlLoupe(null); if (VL.hovMk != null && !VL.aim){ VL.hovMk = null; stg0().classList.remove('vl-grab'); vlPaint(); } return; }
  if (e.type === 'pointerdown'){ if (!inside || e.button > 0) return; vlPopClose(); e.preventDefault(); VL.el.querySelector('#vl-stage').setPointerCapture(e.pointerId);
    const h = vlHandles().find(x => Math.hypot(x[1][0] - p[0], x[1][1] - p[1]) < grab), mk = h ? null : vlMarkAt(p, e.pointerType === 'mouse' ? grab : grab * 1.6);
    // fine aim: pressing on an empty spot and sliding moves the aim slower than the pointer, about one magnifier pixel for each
    // pointer pixel, so the magnifier can put it on an exact spot; letting go places it there. Arrow keys nudge it meanwhile.
    VL.aim = {id:e.pointerId, h:h && h[0], p, p0:p, c0:[e.clientX, e.clientY], mk, touch:e.pointerType !== 'mouse', moved:false, fine:!h && mk == null, nud:[0, 0]}; if (h) vlSnap();
    vlLoupe(A, VL.aim.touch); return; }
  if (e.type === 'pointermove'){ const a = VL.aim;
    if (a && a.id === e.pointerId){ if (a.fine){ const f = vlFineK(A); p[0] = a.p0[0] + ((e.clientX - a.c0[0]) * f) / A.s + a.nud[0]; p[1] = a.p0[1] + ((e.clientY - a.c0[1]) * f) / A.s + a.nud[1]; }
      a.moved = a.moved || Math.hypot(p[0] - a.p0[0], p[1] - a.p0[1]) * A.s > 1.5; a.p = p; A.d = p;
      // dragging a dot moves that mark (a few pixels of wobble is still a click, which marks this frame as usual)
      if (a.mk != null && !a.drag && Math.hypot(p[0] - a.p0[0], p[1] - a.p0[1]) * A.s > (a.touch ? 10 : 6)){ a.drag = true; vlSnap(); vlQ('#vl-stage').classList.add('vl-grabbing'); if (a.mk !== VL.f) vlGo(a.mk); }
      if (a.drag){ const T = VL.tracks[VL.cur]; if (T) T.pts[a.mk] = vlFromDisp(p); VL.hovMk = a.mk; vlPaint(); vlLoupe(inside ? A : null, a.touch); return; }
      if (a.h){ const raw = vlFromDisp(p); if (a.h === 'sa') VL.scale.a = raw; else if (a.h === 'sb') VL.scale.b = raw; else if (a.h === 'o') VL.axes.o = raw;
        else if (a.h === 'rot'){ const o = vlDisp(vlOrigin()); let ang = Math.atan2(-(p[1] - o[1]), p[0] - o[0]); if (Math.abs(ang) < 0.035) ang = 0; VL.axes.ang = ang; } vlPaint(); } }
    if (!a && e.pointerType === 'mouse'){ const hm = inside ? vlMarkAt(p, grab) : null; if (hm !== VL.hovMk){ VL.hovMk = hm; vlQ('#vl-stage').classList.toggle('vl-grab', hm != null); vlPaint(); } }
    vlLoupe(inside ? A : null, a && a.touch); return; }
  if (e.type === 'pointerup' || e.type === 'pointercancel'){ const a = VL.aim; VL.aim = null; if (!a || a.id !== e.pointerId) return; if (e.pointerType !== 'mouse') vlLoupe(null);
    if (a.drag){ vlQ('#vl-stage').classList.remove('vl-grabbing'); VL.lastMk = null; const R = (VL.refs || {})[VL.cur];
      if (R && R.f === a.mk && VL.f === a.mk) vlRefSet(VL.cur, VL.tracks[VL.cur].pts[a.mk]); // moved the first mark: its new spot is the pattern
      vlPaint(); vlRes(); return; }
    if (a.h){ vlPaint(); vlRes(); return; } if (e.type === 'pointercancel') return; const q = a.fine ? a.p : p; vlAimMark(null);
    if (!(q[0] >= 0 && q[1] >= 0 && q[0] <= VL.W && q[1] <= VL.H)) return; vlClick(vlFromDisp(q)); }
}
// the current object's mark near a point (video pixels as shown): the one on this frame wins, else the nearest
function vlMarkAt(p, grab){ const T = VL.tracks[VL.cur]; if (!T || VL.mode !== 'track' || VL.busy || VL.auto) return null; const d = k => { const q = vlDisp(T.pts[k]); return Math.hypot(q[0] - p[0], q[1] - p[1]); };
  if (T.pts[VL.f] && d(VL.f) < grab) return VL.f; let best = null, bd = grab; Object.keys(T.pts).forEach(k => { const x = d(k); if (x < bd){ bd = x; best = +k; } }); return best; }
// right-click (or a long press on a touch screen) on a dot: a small menu to fix it
function vlMarkMenu(e){ if (!VL.W) return; const A = vlAt(e), f = vlMarkAt(A.d, (e.pointerType === 'touch' ? 22 : 14) / A.s); if (f == null) return; e.preventDefault(); VL.aim = null; vlLoupe(null);
  const T = VL.tracks[VL.cur], later = Object.keys(T.pts).filter(k => +k > f).length, x = e.clientX, y = e.clientY;
  const at = {getBoundingClientRect:() => ({left:x, right:x, top:y, bottom:y}), contains:() => false, setAttribute(){}};
  vlPop(at, `<div class="vl-menu" role="menu"><div class="vl-mh">Mark at frame ${f + 1}</div>${f !== VL.f ? '<button type="button" role="menuitem" data-p="go">Go to this frame</button>' : ''}<button type="button" role="menuitem" data-p="del">Remove this mark</button>${later ? `<button type="button" role="menuitem" data-p="after">Remove this mark and the ${later} after it</button>` : ''}<p class="vl-sm vl-mtip">To move a mark, drag its dot.</p></div>`, k => {
    if (k === 'go') vlGo(f); else { vlSnap(); Object.keys(T.pts).forEach(q => { if (+q === f || (k === 'after' && +q > f)) delete T.pts[q]; }); VL.hovMk = null; vlGo(f); vlPaint(); vlRes(); vlToast(k === 'after' ? `Removed ${later + 1} marks. Undo brings them back.` : 'Removed the mark. Undo brings it back.'); } }); }
// Delete or Backspace: the mark on this frame, or else the one just placed (the video has already stepped past it)
function vlDelMark(){ const T = VL.tracks[VL.cur]; if (!T) return; const L = VL.lastMk, f = T.pts[VL.f] ? VL.f : (L && L.ti === VL.cur && T.pts[L.f] ? L.f : null);
  if (f == null){ vlToast('No mark on this frame.'); return; } vlSnap(); delete T.pts[f]; VL.lastMk = null; VL.hovMk = null; if (f !== VL.f) vlGo(f); vlPaint(); vlRes(); }
// the magnifier beside the pointer. Pointer moves only note where it is; the drawing waits for the screen's next frame, so a fast
// mouse never queues more drawing than the screen shows. It moves by transform (no page layout) and flips sides only when it must.
function vlLoupe(A, touch){ const c = vlQ('#vl-loupe'); if (!c) return; const mk = VL.mode === 'track' || VL.mode === 'scale' || VL.mode === 'axes' || VL.mode === 'line';
  if (!A || !mk){ c.hidden = true; VL.lp = null; vlAimMark(null); return; } VL.lp = {A, touch};
  if (!VL.lpRaf) VL.lpRaf = requestAnimationFrame(() => { VL.lpRaf = 0; vlZoomLoupe(); }); }
// how much the magnifier enlarges: enough that one video pixel is about 4 screen pixels in it, between 3× and 6×
const vlLoupeZ = A => Math.max(3, Math.min(6, 4 / Math.max(0.05, A.s)));
// fine aim speed: about one magnifier pixel per pointer pixel, never slower than a quarter
const vlFineK = A => Math.max(0.25, Math.min(1, 1.2 / vlLoupeZ(A)));
function vlZoomLoupe(){ const c = vlQ('#vl-loupe'); if (!c || !VL.lp || !VL.W) return; const {A, touch} = VL.lp, p = A.d, Z = vlLoupeZ(A), S = touch ? 164 : 150, dpr = window.devicePixelRatio || 1;
  const cs = Math.round(S * dpr); if (c.width !== cs || c.height !== cs || c.style.width !== S + 'px'){ c.width = c.height = cs; c.style.width = c.style.height = S + 'px'; } // a new canvas is 300 × 150: check both sides
  const st = vlQ('#vl-stage').getBoundingClientRect(), x = A.ox + p[0] * A.s - st.left, y = A.oy + p[1] * A.s - st.top;
  // above and to the right of the point; the other side only when it would leave the video (and back only with room to spare)
  const sd = VL.lpSide || (VL.lpSide = {l:false, d:false}), gap = touch ? 44 : 26;
  if (!sd.l && x + gap + S > st.width - 4) sd.l = true; else if (sd.l && x + gap + S < st.width - 40) sd.l = false;
  if (!sd.d && y - gap - S < 4) sd.d = true; else if (sd.d && y - gap - S > 40) sd.d = false;
  const lx = sd.l ? x - gap - S : x + gap, ly = sd.d ? y + gap : y - gap - S;
  c.style.transform = `translate3d(${Math.round(lx)}px,${Math.round(ly)}px,0)`; c.hidden = false;
  const g = c.getContext('2d'), src = VL.corr && VL.gl ? vlQ('#vl-gl') : VL.v, k = VL.corr && VL.gl ? VL.glS : 1, w = S / (Z * A.s); // w: video pixels across
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  try { g.drawImage(src, (p[0] - w / 2) * k, (p[1] - w / 2) * k, w * k, w * k, 0, 0, S, S); } catch (e){}
  const m = S / 2, px = Z * A.s; // magnifier pixels per video pixel
  // where a click here would snap to: a green ring (the click lands there, on the same spot as the first mark)
  const sn = VL.mode === 'track' && !(VL.aim && (VL.aim.drag || VL.aim.h)) ? vlSnapAt(vlFromDisp(p)) : null;
  if (sn){ const q = vlDisp(sn.p), sx = m + (q[0] - p[0]) * px, sy = m + (q[1] - p[1]) * px;
    g.lineWidth = 2.5; g.strokeStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(sx, sy, 7, 0, 7); g.stroke(); g.lineWidth = 1.6; g.strokeStyle = '#40c057'; g.beginPath(); g.arc(sx, sy, 7, 0, 7); g.stroke();
    g.fillStyle = '#40c057'; g.beginPath(); g.arc(sx, sy, 1.6, 0, 7); g.fill(); }
  // crosshair: thin lines with a gap, dark edge so it shows on light and dark pictures, and a one-pixel dot at the exact spot
  const ln = (x0, y0, x1, y1) => { g.moveTo(x0, y0); g.lineTo(x1, y1); };
  g.beginPath(); ln(m, 8, m, m - 5); ln(m, m + 5, m, S - 8); ln(8, m, m - 5, m); ln(m + 5, m, S - 8, m); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.45)'; g.stroke(); g.lineWidth = 1; g.strokeStyle = '#fff'; g.stroke();
  g.fillStyle = '#ff2d55'; g.fillRect(m - 1, m - 1, 2, 2);
  vlAimMark(VL.aim && VL.aim.fine && VL.aim.moved ? [x, y] : null); }
// a small cross on the video at the fine aim (the pointer itself drifts away from it while aiming finely)
function vlAimMark(xy){ let d = vlQ('#vl-aim'); if (!xy){ if (d) d.hidden = true; return; }
  if (!d){ d = document.createElement('div'); d.id = 'vl-aim'; d.className = 'vl-aim'; vlQ('#vl-stage').appendChild(d); }
  d.hidden = false; d.style.transform = `translate3d(${xy[0] - 9}px,${xy[1] - 9}px,0)`; }
function vlSnap(){ VL.hist.push(JSON.stringify({tracks:VL.tracks, scale:VL.scale, axes:VL.axes, lens:VL.lens, lines:VL.lines})); if (VL.hist.length > 200) VL.hist.shift(); VL.redo = []; }
function vlRestore(from, to){ if (!from.length) return; to.push(JSON.stringify({tracks:VL.tracks, scale:VL.scale, axes:VL.axes, lens:VL.lens, lines:VL.lines})); Object.assign(VL, JSON.parse(from.pop())); VL.cur = Math.min(VL.cur, VL.tracks.length - 1); vlRender(); vlLayout(); vlPaint(); }
async function vlClick(p){
  if (VL.mode === 'scale'){ VL.tmp.push(p); vlPaint(); if (VL.tmp.length < 2) return; await vlScaleLen(); return; }
  if (VL.mode === 'axes'){ vlSnap(); VL.axes.o = p; vlPaint(); vlRes(); return; }
  if (VL.mode === 'line'){ vlSnap(); if (!VL.lines.length) VL.lines.push([]); VL.lines[VL.lines.length - 1].push(p); vlSolveLines(); vlPaint(); vlLensPane(); return; }
  if (VL.mode !== 'track') return;
  // the same spot on the object as its first mark, when the picture shows it clearly near the click
  const sn = vlSnapAt(p); if (sn) p = sn.p;
  vlSnap(); VL.tracks[VL.cur].pts[VL.f] = p; VL.lastMk = {ti:VL.cur, f:VL.f}; if (!vlRef()) vlRefSet(VL.cur, p);
  if (sn && !VL.snapTold){ VL.snapTold = true; vlToast('Your click moved to the same spot on the object as your first mark. Drag a dot to put it anywhere; turn snapping off under Adjust.'); }
  vlPaint(); vlRes(); vlGo(VL.f + VL.every);
}
async function vlScaleLen(){
    const len = await vlAsk('How long is that?', `<label class="vl-fl">Real length between the two points<span class="vl-row"><input class="vl-inp" id="vl-len" type="number" step="any" min="0" value="${VL.scale ? VL.scale.uv : 1}" inputmode="decimal"><span class="vl-seg vl-useg" role="group" aria-label="Unit"><button type="button" data-u="1" aria-pressed="${!VL.scale || VL.scale.uu !== 0.01}">m</button><button type="button" data-u="0.01" aria-pressed="${!!VL.scale && VL.scale.uu === 0.01}">cm</button></span></span></label><p class="vl-sm">Tip: a meter stick in the same plane as the motion. Something closer to the camera than the motion makes every distance come out too small.</p>`, 'Set scale', false,
      {init:f => f.querySelectorAll('[data-u]').forEach(b => b.addEventListener('click', () => f.querySelectorAll('[data-u]').forEach(x => x.setAttribute('aria-pressed', x === b)))), read:f => { const u = +f.querySelector('[data-u][aria-pressed="true"]').dataset.u, v = +f.querySelector('#vl-len').value; return v > 0 ? {len:v * u, uv:v, uu:u} : null; }});
    if (!len){ VL.tmp = []; vlPaint(); return; }
    const re = !!VL.scale; vlSnap(); VL.scale = {a:VL.tmp[0], b:VL.tmp[1], len:len.len, uv:len.uv, uu:len.uu}; VL.tmp = []; if (!re) VL.mode = 'track'; vlLayout(); vlPaint();
}
/* ---------- matching how a small square of picture looks (normalized cross-correlation): plain image arithmetic, no AI.
   Auto-follow and snapping a click to the same spot both use these. D: RGBA pixels of a w×h picture. ---------- */
// the RGB values of the (2r+1)² square around (cx, cy); a fractional center is read between pixels (bilinear)
function vlPatch(D, w, h, cx, cy, r){ const o = new Float32Array((2 * r + 1) ** 2 * 3); let i = 0;
  if (cx === Math.round(cx) && cy === Math.round(cy)){ for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++){ const X = Math.min(w - 1, Math.max(0, cx + x)), Y = Math.min(h - 1, Math.max(0, cy + y)), j = (Y * w + X) * 4; o[i++] = D[j]; o[i++] = D[j + 1]; o[i++] = D[j + 2]; } return o; }
  const at = (X, Y, c) => D[(Math.min(h - 1, Math.max(0, Y)) * w + Math.min(w - 1, Math.max(0, X))) * 4 + c];
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++){ const fx = cx + x, fy = cy + y, x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0;
    for (let c = 0; c < 3; c++) o[i++] = (at(x0, y0, c) * (1 - ax) + at(x0 + 1, y0, c) * ax) * (1 - ay) + (at(x0, y0 + 1, c) * (1 - ax) + at(x0 + 1, y0 + 1, c) * ax) * ay; }
  return o; }
// minus the mean, divided by the size: two squares' dot product is then their match score, from −1 to 1
function vlNorm(a){ let m = 0; for (let i = 0; i < a.length; i++) m += a[i]; m /= a.length; let s = 0; const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++){ o[i] = a[i] - m; s += o[i] * o[i]; } const q = Math.sqrt(s) || 1; for (let i = 0; i < o.length; i++) o[i] /= q; return o; }
// mean color and contrast of a square: matching shapes isn't enough once the object leaves the picture
function vlStats(a){ const m = [0, 0, 0]; for (let i = 0; i < a.length; i++) m[i % 3] += a[i]; m.forEach((v, i) => { m[i] = v / (a.length / 3); }); let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m[i % 3]) ** 2; return {m, sd:Math.sqrt(s / a.length)}; }
const vlDot = (a, b) => { let c = 0; for (let i = 0; i < a.length; i++) c += a[i] * b[i]; return c; };
// the match score of the square around whole pixel (x, y) with a normalized pattern tn, read straight from the picture (no copies):
// tn sums to zero, so tn·x = tn·(x − mean), and the score is that over the size of (x − mean)
function vlNccAt(F, x, y, r, tn){ if (x < r || y < r || x >= F.w - r || y >= F.h - r) return vlDot(vlNorm(vlPatch(F.D, F.w, F.h, x, y, r)), tn);
  const D = F.D, w = F.w; let i = 0, d = 0, s = 0, q = 0;
  for (let yy = y - r; yy <= y + r; yy++){ let j = (yy * w + x - r) * 4; for (let xx = -r; xx <= r; xx++, j += 4){ const a = D[j], b = D[j + 1], c = D[j + 2]; d += tn[i] * a + tn[i + 1] * b + tn[i + 2] * c; s += a + b + c; q += a * a + b * b + c * c; i += 3; } }
  const v = q - s * s / i; return v > 1e-6 ? d / Math.sqrt(v) : 0; }
// sub-pixel: the peak of a parabola through three scores in a row
const vlSub = (a, b, c) => { const d = a - 2 * b + c; return Math.abs(d) < 1e-9 ? 0 : Math.max(-0.5, Math.min(0.5, 0.5 * (a - c) / d)); };

/* ---------- snapping a click to the same spot on the object: the first mark of each object is the pattern; a later click
   moves to the nearby spot that looks most like it (within about the object's size), so every mark sits on the same point of
   the object. Only a clear match moves the click. Off when the teacher turned off computer following, or under Adjust. ---------- */
const VL_SNAPPX = 960;  // frames are read at most this many pixels across for matching (fast on a Chromebook, still sub-pixel)
const VL_SNAPOK = 0.72; // the least match score (out of 1) that moves a click
// the shown frame at matching size, read once per frame
function vlFrameImg(){ const v = VL.v; if (!v || !VL.W || v.seeking || !v.paused || v.readyState < 2 || VL.fcBad) return null;
  if (VL.fc && VL.fc.f === VL.f && VL.fc.t === v.currentTime) return VL.fc;
  const k = Math.min(1, VL_SNAPPX / Math.max(VL.W, VL.H)), w = Math.round(VL.W * k), h = Math.round(VL.H * k), c = VL.fcv || (VL.fcv = document.createElement('canvas'));
  if (c.width !== w || c.height !== h){ c.width = w; c.height = h; }
  try { const g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(v, 0, 0, w, h); VL.fc = {f:VL.f, t:v.currentTime, k, w, h, D:g.getImageData(0, 0, w, h).data}; } catch (e){ VL.fc = null; VL.fcBad = true; }
  VL.snapC = null; return VL.fc; }
const vlSnapOn = () => VL.mode === 'track' && !VL.noFollow && !VL.snapOff;
// the current object's pattern, if its first mark is still where it was taken
function vlRef(ti = VL.cur){ const R = (VL.refs || {})[ti], T = VL.tracks[ti]; if (!R || !T) return null; const q = T.pts[R.f];
  if (!q || Math.hypot(q[0] - R.p[0], q[1] - R.p[1]) > 0.01 || R.rad !== VL.rad){ delete VL.refs[ti]; return null; } return R; }
function vlRefSet(ti, p){ const F = vlFrameImg(); if (!F) return; const r = Math.max(5, Math.round(VL.rad * F.k)), t = vlPatch(F.D, F.w, F.h, p[0] * F.k, p[1] * F.k, r);
  if (vlStats(t).sd < 4) return; // a blank patch (plain wall) matches everywhere: no pattern
  (VL.refs || (VL.refs = {}))[ti] = {f:VL.f, p:[p[0], p[1]], k:F.k, r, rad:VL.rad, tn:vlNorm(t), st:vlStats(t)}; }
// where a click at p (raw video pixels) would land: {p, c} for a clear match, else null
function vlSnapAt(p){
  if (!vlSnapOn()) return null; const R = vlRef(); if (!R || R.f === VL.f) return null; const F = vlFrameImg(); if (!F || F.k !== R.k) return null;
  const r = R.r, S = Math.round(r * 0.8) + 2, cx = Math.round(p[0] * F.k), cy = Math.round(p[1] * F.k), key = cx + ',' + cy;
  if (VL.snapC && VL.snapC.key === key && VL.snapC.f === VL.f) return VL.snapC.out;
  const N = 2 * S + 1, sc = new Float32Array(N * N).fill(-2); let best = -2, bi = -1, bj = -1;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){ const x = cx - S + i, y = cy - S + j; if (x < 0 || y < 0 || x >= F.w || y >= F.h) continue;
    const c = vlNccAt(F, x, y, r, R.tn); sc[j * N + i] = c; if (c > best){ best = c; bi = i; bj = j; } }
  let out = null;
  // a clear match only: a high score, a peak inside the searched square (not still climbing at its edge), and the same color and contrast
  if (best >= VL_SNAPOK && bi > 0 && bj > 0 && bi < N - 1 && bj < N - 1){ const bs = vlStats(vlPatch(F.D, F.w, F.h, cx - S + bi, cy - S + bj, r)), off = Math.hypot(bs.m[0] - R.st.m[0], bs.m[1] - R.st.m[1], bs.m[2] - R.st.m[2]), con = bs.sd / Math.max(1, R.st.sd);
    if (off <= 45 && con >= 0.5 && con <= 2){ const at = (i, j) => sc[j * N + i] > -2 ? sc[j * N + i] : best;
      const x = cx - S + bi + vlSub(at(bi - 1, bj), best, at(bi + 1, bj)), y = cy - S + bj + vlSub(at(bi, bj - 1), best, at(bi, bj + 1));
      out = {p:[x / F.k, y / F.k], c:best}; } }
  VL.snapC = {key, f:VL.f, out}; return out; }

/* ---------- auto-tracking: plain template matching (normalized cross-correlation), no AI ---------- */
async function vlAuto(){
  if (VL.auto){ VL.auto = false; return; }
  if (VL.noFollow) return;
  const T = VL.tracks[VL.cur]; if (!T.pts[VL.f]){ const back = Object.keys(T.pts).map(Number).filter(f => f < VL.f).sort((a, b) => b - a)[0]; if (back == null){ vlToast('Click the object once first, then let the computer follow it.'); return; } VL.f = back; }
  const p0 = T.pts[VL.f];
  const v = VL.v, k = Math.min(1, 640 / Math.max(VL.W, VL.H)), w = Math.round(VL.W * k), h = Math.round(VL.H * k), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', {willReadFrequently:true});
  const grab = () => { g.drawImage(v, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
  const seek = f => new Promise(res => { const t = (f + 0.5) / VL.ffps; VL.f = f; const done = () => { v.removeEventListener('seeked', done); res(); }; v.addEventListener('seeked', done); vlFtWatch(f); v.currentTime = t; setTimeout(done, 1500); });
  const r = Math.max(4, Math.round(VL.rad * k)), patch = (D, cx, cy) => vlPatch(D, w, h, cx, cy, r), norm = vlNorm, stats = vlStats;
  VL.auto = true; VL.busy = true; vlLayout();
  await seek(VL.f); let D = grab(), tpl = patch(D, Math.round(p0[0] * k), Math.round(p0[1] * k)), tn = norm(tpl); const t0 = tn, st0 = stats(tpl); // t0, st0: how it looked when clicked, so the template can't drift onto the background
  let last = [p0[0] * k, p0[1] * k], prev = null, prev2 = null, f = VL.f, got = 0, why = '', still = 0, moved = 0; const added = [], rest = [];
  // score every spot in a square around a guess; returns the best spot, its score and the scores (for sub-pixel)
  const search = (pc, S) => { let best = -2, bx = 0, by = 0; const sc = {};
    for (let y = -S; y <= S; y++) for (let x = -S; x <= S; x++){ const cx = Math.round(pc[0]) + x, cy = Math.round(pc[1]) + y; if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
      const pn = norm(patch(D, cx, cy)); let c = 0; for (let i = 0; i < pn.length; i++) c += pn[i] * tn[i]; sc[cx + ',' + cy] = c; if (c > best){ best = c; bx = cx; by = cy; } }
    const bp = patch(D, bx, by), bs = stats(bp); let c0 = 0; { const pn = norm(bp); for (let i = 0; i < pn.length; i++) c0 += pn[i] * t0[i]; }
    const colOff = Math.hypot(bs.m[0] - st0.m[0], bs.m[1] - st0.m[1], bs.m[2] - st0.m[2]), conR = bs.sd / Math.max(1, st0.sd);
    return {best, bx, by, sc, ok:!(best < 0.65 || c0 < 0.5 || colOff > 45 || conR < 0.5 || conR > 2), conf:Math.min(best, c0 + 0.25)}; };
  while (VL.auto && VL.open){
    const nf = f + VL.every; if (nf >= VL.n){ why = 'Reached the end of the video.'; break; }
    await seek(nf); if (!VL.open) return; D = grab(); f = nf;
    // guess where it is now: steady acceleration from the last three spots (a thrown or falling object), else steady speed
    const pred = prev2 ? [3 * last[0] - 3 * prev[0] + prev2[0], 3 * last[1] - 3 * prev[1] + prev2[1]] : prev ? [2 * last[0] - prev[0], 2 * last[1] - prev[1]] : last;
    const sp = prev ? Math.hypot(last[0] - prev[0], last[1] - prev[1]) : 0, S = Math.round(Math.min(90, r * 1.5 + sp * 0.8 + 6));
    let m = search(pred, S), retried = false;
    // lost it? look again over a wider area, around the guess and around the last spot, before giving up
    if (!m.ok){ retried = true; const m2 = search(pred, Math.min(140, S * 2)); if (m2.ok) m = m2; else { const m3 = search(last, Math.min(140, S * 2)); if (m3.ok) m = m3; } }
    if (!m.ok){ why = `The computer stopped at frame ${f + 1}: the object left the picture, hid, or changed how it looks. If it is still moving there, click it and let the computer follow it again.`; VL.f = f; break; }
    // sub-pixel: a parabola through the scores on each side
    const sub = vlSub;
    const at = (x, y) => m.sc[x + ',' + y] != null ? m.sc[x + ',' + y] : m.best;
    const px = m.bx + sub(at(m.bx - 1, m.by), m.best, at(m.bx + 1, m.by)), py = m.by + sub(at(m.bx, m.by - 1), m.best, at(m.bx, m.by + 1));
    if (got === 0) vlSnap();
    const conf = Math.round((retried ? Math.min(m.conf, VL_SURE - 0.01) : m.conf) * 100) / 100;
    T.pts[f] = [px / k, py / k, conf]; got++; added.push(f);
    // stop once the object has come to rest (on the floor, at the end of a ramp): keep the first resting mark only
    const step = Math.hypot(px - last[0], py - last[1]); if (step > 2) moved++; if (moved >= 3 && step < 0.6 * (VL.every || 1)){ still++; rest.push(f); } else { still = 0; rest.length = 0; }
    prev2 = prev; prev = last; last = [px, py];
    if (still >= 6){ rest.slice(1).forEach(q => { delete T.pts[q]; added.splice(added.indexOf(q), 1); }); got = added.length; VL.f = rest[0]; why = `It stopped moving at frame ${rest[0] + 1}, so the computer stopped there.`; break; }
    // let the template follow slow changes in how the object looks (20% each frame)
    const np = patch(D, m.bx, m.by); for (let i = 0; i < tpl.length; i++) tpl[i] = tpl[i] * 0.8 + np[i] * 0.2; tn = norm(tpl);
    vlRender(); vlPaint(); vlCtl(); if (got % 3 === 0) vlRes();
  }
  VL.lastAuto = got ? {ti:VL.tracks.indexOf(T), fr:added.slice()} : null;
  VL.auto = false; VL.busy = false; vlGo(VL.f); vlLayout(); vlRes(); vlToast(why || `Marked ${got} frame${got === 1 ? '' : 's'}.`);
}

/* ---------- the straight-line fix: find k1 (and k2) that make the clicked edges straight ---------- */
function vlLineErr(k1, k2){ let e = 0, used = 0;
  VL.lines.forEach(L => { if (L.length < 3) return; const P = L.map(p => vlUndist(p, k1, k2)), n = P.length, mx = P.reduce((a, p) => a + p[0], 0) / n, my = P.reduce((a, p) => a + p[1], 0) / n;
    let sxx = 0, syy = 0, sxy = 0; P.forEach(p => { const x = p[0] - mx, y = p[1] - my; sxx += x * x; syy += y * y; sxy += x * y; });
    const tr = sxx + syy, dt = sxx * syy - sxy * sxy, l1 = tr / 2 + Math.sqrt(Math.max(0, tr * tr / 4 - dt)), l2 = tr - l1; e += l2 / Math.max(l1, 1e-9); used++; });
  return used ? e : null; }
function vlLineRms(k1, k2){ let s = 0, n = 0; VL.lines.forEach(L => { if (L.length < 3) return; const P = L.map(p => vlUndist(p, k1, k2)), m = P.length, mx = P.reduce((a, p) => a + p[0], 0) / m, my = P.reduce((a, p) => a + p[1], 0) / m;
  let sxx = 0, syy = 0, sxy = 0; P.forEach(p => { const x = p[0] - mx, y = p[1] - my; sxx += x * x; syy += y * y; sxy += x * y; }); const tr = sxx + syy, dt = sxx * syy - sxy * sxy; s += tr / 2 - Math.sqrt(Math.max(0, tr * tr / 4 - dt)); n += m; }); return n ? Math.sqrt(Math.max(0, s) / n) : null; }
function vlSolveLines(){
  const pts = VL.lines.reduce((a, L) => a + (L.length >= 3 ? L.length : 0), 0); if (vlLineErr(0, 0) == null){ VL.lensMsg = ''; return; }
  const useK2 = VL.lines.filter(L => L.length >= 4).length >= 2 && pts >= 10;
  let best = [0, 0, vlLineErr(0, 0)];
  for (let i = 0; i <= 120; i++){ const k1 = -0.6 + i * 0.01, e = vlLineErr(k1, 0); if (e < best[2]) best = [k1, 0, e]; }
  let st1 = 0.01, st2 = 0.02; for (let it = 0; it < 60; it++){ let moved = false;
    for (const [d1, d2] of [[st1, 0], [-st1, 0], [0, st2], [0, -st2]]){ if (d2 && !useK2) continue; const a = best[0] + d1, b = best[1] + d2, e = vlLineErr(a, b); if (e < best[2] - 1e-15){ best = [a, b, e]; moved = true; } }
    if (!moved){ st1 /= 2; st2 /= 2; if (st1 < 1e-5) break; } }
  VL.lens.k1 = Math.round(best[0] * 10000) / 10000; VL.lens.k2 = useK2 ? Math.round(best[1] * 10000) / 10000 : 0;
  const before = vlLineRms(0, 0), after = vlLineRms(VL.lens.k1, VL.lens.k2);
  const px = v => v < 0.1 ? 'less than 0.1 px' : `${vgSig(v, 2)} px`;
  VL.lensMsg = `Before the fix, the points sit ${px(before)} off a straight line on average. After: ${px(after)}.`; vlRender(); vlRes(); }

/* ---------- drawing the overlay, steps and controls ---------- */
function vlPaint(){
  if (!VL.open) return; const o = vlQ('#vl-o'), W = VL.W || 1, H = VL.H || 1; if (!o) return;
  o.setAttribute('viewBox', `0 0 ${W} ${H}`); o.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  const r = VL.v.getBoundingClientRect(), s = 1 / Math.max(1e-6, Math.min(r.width / W, r.height / H)); // one screen pixel in video pixels (zoom included)
  const P = q => vlDisp(q), f2 = v => v.toFixed(1); let g = '';
  if (VL.grid && VL.W){ // lines that are straight in the real world, drawn the way this lens shows them
    let d = ''; const N = 8; for (let i = 0; i <= N; i++){ const a = [], b = []; for (let j = 0; j <= 40; j++){ a.push(vlLensDist([W * i / N, H * j / 40])); b.push(vlLensDist([W * j / 40, H * i / N])); }
      [a, b].forEach(L => { d += 'M' + L.map(q => { const z = VL.corr ? vlUndist(q) : q; return f2(z[0]) + ' ' + f2(z[1]); }).join('L'); }); }
    g += `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="${1.2 * s}"/>`; }
  VL.lines.forEach((L, li) => { if (!L.length) return; const Q = L.map(P); g += `<polyline points="${Q.map(q => f2(q[0]) + ',' + f2(q[1])).join(' ')}" fill="none" stroke="#f59f00" stroke-width="${1.6 * s}" stroke-dasharray="${5 * s} ${4 * s}"/>` + Q.map(q => `<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="${4 * s}" fill="#f59f00" stroke="#000" stroke-width="${0.8 * s}"/>`).join(''); });
  if (VL.scale){ const a = P(VL.scale.a), b = P(VL.scale.b), on = VL.mode === 'scale', mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    g += `<line x1="${f2(a[0])}" y1="${f2(a[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}" stroke="#12b886" stroke-width="${3 * s}"/>` + [a, b].map(q => `<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="${(on ? 8 : 5) * s}" fill="${on ? '#fff' : '#12b886'}" stroke="#12b886" stroke-width="${2.5 * s}"/>`).join('')
      + `<text x="${f2(mx)}" y="${f2(my - 12 * s)}" font-size="${14 * s}" text-anchor="middle" fill="#fff" stroke="#000" stroke-width="${3 * s}" paint-order="stroke" font-weight="600">${esc(vlLenTxt())}</text>`; }
  VL.tmp.forEach(q => { const z = P(q); g += `<circle cx="${f2(z[0])}" cy="${f2(z[1])}" r="${5 * s}" fill="#12b886" stroke="#fff" stroke-width="${1.5 * s}"/>`; });
  if (VL.W && (VL.axes.o || VL.mode === 'axes' || vlCount())){ const o = P(vlOrigin()), L = Math.max(W, H) * 0.14, c = Math.cos(VL.axes.ang), sn = Math.sin(VL.axes.ang), ex = [o[0] + L * c, o[1] - L * sn], ey = [o[0] - L * sn, o[1] - L * c], on = VL.mode === 'axes';
    const arrow = (e, lab) => { const dx = e[0] - o[0], dy = e[1] - o[1], m = Math.hypot(dx, dy), ux = dx / m, uy = dy / m, hs = 10 * s; return `<line x1="${f2(o[0])}" y1="${f2(o[1])}" x2="${f2(e[0])}" y2="${f2(e[1])}" stroke="#fab005" stroke-width="${2.2 * s}"/><path d="M${f2(e[0])} ${f2(e[1])}L${f2(e[0] - ux * hs - uy * hs * 0.5)} ${f2(e[1] - uy * hs + ux * hs * 0.5)}L${f2(e[0] - ux * hs + uy * hs * 0.5)} ${f2(e[1] - uy * hs - ux * hs * 0.5)}Z" fill="#fab005"/><text x="${f2(e[0] + ux * 14 * s)}" y="${f2(e[1] + uy * 14 * s + 5 * s)}" font-size="${15 * s}" text-anchor="middle" fill="#fab005" stroke="#000" stroke-width="${3 * s}" paint-order="stroke" font-weight="700" font-style="italic">${lab}</text>`; };
    g += `<g opacity="${on || !vlCount() ? 1 : 0.7}">${arrow(ex, 'x')}${arrow(ey, 'y')}<circle cx="${f2(o[0])}" cy="${f2(o[1])}" r="${(on ? 7 : 4) * s}" fill="${on ? '#fff' : '#fab005'}" stroke="#fab005" stroke-width="${2.2 * s}"/>${on ? `<circle cx="${f2(ex[0])}" cy="${f2(ex[1])}" r="${9 * s}" fill="#fff" fill-opacity=".9" stroke="#fab005" stroke-width="${2.2 * s}"/>` : ''}</g>`; }
  VL.tracks.forEach((T, ti) => { const fr = Object.keys(T.pts).map(Number).sort((a, b) => a - b); if (!fr.length) return; const Q = fr.map(f => P(T.pts[f])), cur = ti === VL.cur;
    vlRuns(fr).forEach(run => { if (run.length > 1) g += `<polyline points="${run.map(f => P(T.pts[f])).map(q => f2(q[0]) + ',' + f2(q[1])).join(' ')}" fill="none" stroke="${T.color}" stroke-opacity=".5" stroke-width="${1.4 * s}"/>`; });
    // marks the computer wasn't sure of get an orange ring until someone checks them (clicking a mark replaces it)
    g += Q.map((q, i) => { const now = fr[i] === VL.f, un = T.pts[fr[i]][2] != null && T.pts[fr[i]][2] < VL_SURE; return `<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="${(now ? 6 : un ? 4.6 : 3.6) * s}" fill="${now ? 'none' : T.color}" stroke="${now ? T.color : un ? '#f76707' : '#fff'}" stroke-width="${(now ? 2.6 : un ? 2.2 : 1) * s}"/>`; }).join('');
    if (cur && VL.hovMk != null && T.pts[VL.hovMk]){ const q = P(T.pts[VL.hovMk]); g += `<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="${11 * s}" fill="${T.color}" fill-opacity=".18" stroke="#fff" stroke-width="${2 * s}"/><circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="${5 * s}" fill="${T.color}" stroke="#fff" stroke-width="${1.6 * s}"/>`; }
    if (cur && VL.mode === 'track' && T.pts[VL.f]){ const q = P(T.pts[VL.f]); g += `<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="${VL.rad}" fill="none" stroke="${T.color}" stroke-dasharray="${4 * s} ${3 * s}" stroke-width="${1.2 * s}" opacity=".8"/>`; } });
  g += vlVecSVG(s); const vb = vlQ('#vl-vecb'); if (vb){ vb.hidden = vlCount() < 3; vb.classList.toggle('on', !!VL.vec); }
  o.innerHTML = g;
  // the hint over the video
  // the label over the video: only in-the-moment messages; the guide above the video carries the steps
  const hint = vlQ('#vl-hint'), msg = !VL.W ? '' : VL.busy ? 'Following the object… press Stop or Esc to stop.' : VL.hovMk != null && VL.tracks[VL.cur].pts[VL.hovMk] ? (VL.aim && VL.aim.drag ? `Moving the mark at frame ${VL.hovMk + 1}` : `Frame ${VL.hovMk + 1} · drag to move · right-click to remove`) : VL.mode === 'scale' && VL.tmp.length ? 'Now click the other end.' : VL.mode === 'track' && !vlCount() && !VL.doneMark ? 'Click the object' : '';
  hint.hidden = !msg; hint.textContent = msg || '';
  vlSteps(); vlEditBar(); vlTicks();
}
// Arrows on the video (as in Tracker and Vernier Video Analysis): velocity and acceleration drawn from the object, one fixed
// scale for the whole video so a longer arrow always means a bigger value, with a key showing what a round value looks like.
// VL.vec: '' off, 'v' velocity, 'va' velocity and acceleration. VL.vecAll: on every mark, not only the frame shown.
// v is the graphs' own velocity at that mark; a is the curve fit through the marks within about 0.1 s each side (same piece of
// the motion only, so never across a bounce), because a from differences of differences jumps around too much to draw.
function vlVecData(){
  const key = [VL.hist.length, VL.redo.length, vlCount(), JSON.stringify(VL.scale), VL.axes.ang, JSON.stringify(VL.axes.o), VL.smooth, VL.fps, VL.every].join('|');
  if (VL.vecC && VL.vecC.key === key) return VL.vecC;
  const D = vlData().map(d => { const n = d.t.length, ax = d.t.map(() => NaN), ay = ax.slice(), dt = n > 1 ? (d.t[n - 1] - d.t[0]) / (n - 1) : 1, h = Math.max(2, Math.round(0.1 / Math.max(dt, 1e-6)));
    for (let i = 0; i < n; i++){ const X = [], Px = [], Py = []; for (let j = Math.max(0, i - h); j <= Math.min(n - 1, i + h); j++) if (d.pc[j] === d.pc[i]){ X.push(d.t[j] - d.t[i]); Px.push(d.x[j]); Py.push(d.y[j]); }
      if (X.length < 5) continue; const Fx = vgFit(X, Px, 'quad'), Fy = vgFit(X, Py, 'quad'); if (Fx && Fy){ ax[i] = 2 * Fx.c[0]; ay[i] = 2 * Fy.c[0]; } }
    return {d, ax, ay}; });
  // one scale per quantity: the 90th-percentile size becomes about a fifth of the picture (a rare bad value can't shrink every arrow)
  const big = A => { const m = A.filter(isFinite).sort((a, b) => a - b); return m.length ? m[Math.min(m.length - 1, Math.floor(m.length * 0.9))] : 0; };
  const vs = [], as = []; D.forEach(({d, ax, ay}) => d.t.forEach((_, i) => { const v = Math.hypot(d.vx[i], d.vy[i]), a = Math.hypot(ax[i], ay[i]); if (isFinite(v)) vs.push(v); if (isFinite(a)) as.push(a); }));
  const L = 0.2 * Math.min(VL.W || 1, VL.H || 1), vb = big(vs), ab = big(as);
  VL.vecC = {key, D, kv:vb > 0 ? L / vb : 0, ka:ab > 0 ? L / ab : 0, vb, ab}; // k: video pixels per unit (m/s or m/s²)
  return VL.vecC;
}
// a round number (1, 2 or 5 × a power of ten) close to half of x, for the arrow key
const vlRound = x => { if (!(x > 0)) return 0; const e = Math.pow(10, Math.floor(Math.log10(x / 2))), f = x / 2 / e; return (f < 1.5 ? 1 : f < 3.5 ? 2 : 5) * e; };
function vlVecSVG(s){
  if (!VL.vec || !VL.W || vlCount() < 3) return ''; const C = vlVecData(), f2 = v => v.toFixed(1), c = Math.cos(VL.axes.ang), sn = Math.sin(VL.axes.ang), u = vlU();
  // a world vector (x right, y up, along the tilted axes) as a video-picture vector (y down)
  const pic = (X, Y, k) => [(X * c - Y * sn) * k, -(X * sn + Y * c) * k];
  const arrow = (p, d, col, w, lab) => { const L = Math.hypot(d[0], d[1]); if (!(L > 2 * s)) return ''; const ux = d[0] / L, uy = d[1] / L, hs = Math.min(L * 0.45, (w > 2 ? 11 : 8) * s), e = [p[0] + d[0], p[1] + d[1]], b = [e[0] - ux * hs, e[1] - uy * hs];
    return `<line x1="${f2(p[0])}" y1="${f2(p[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}" stroke="#000" stroke-opacity=".55" stroke-width="${(w + 2.4) * s}" stroke-linecap="round"/><line x1="${f2(p[0])}" y1="${f2(p[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}" stroke="${col}" stroke-width="${w * s}" stroke-linecap="round"/>`
      + `<path d="M${f2(e[0])} ${f2(e[1])}L${f2(b[0] - uy * hs * 0.55)} ${f2(b[1] + ux * hs * 0.55)}L${f2(b[0] + uy * hs * 0.55)} ${f2(b[1] - ux * hs * 0.55)}Z" fill="${col}" stroke="#000" stroke-opacity=".55" stroke-width="${1.2 * s}"/>`
      + (lab ? `<text x="${f2(e[0] + ux * 10 * s)}" y="${f2(e[1] + uy * 10 * s + 5 * s)}" font-size="${14 * s}" text-anchor="${ux > 0.35 ? 'start' : ux < -0.35 ? 'end' : 'middle'}" fill="${col}" stroke="#000" stroke-width="${3 * s}" paint-order="stroke" font-weight="700">${lab}</text>` : ''); };
  const VC = '#3bc9db', AC = '#f783ac'; let g = '';
  C.D.forEach(({d, ax, ay}) => d.fr.forEach((f, i) => { const now = f === VL.f; if (!now && !(VL.vecAll && i % Math.max(1, Math.ceil(d.fr.length / 14)) === 0)) return; /* every mark: about 14 per object, so they don't pile up */ const p = vlDisp(d.T.pts[f]), w = now ? 3 : 1.8;
    if (VL.vec === 'va' && isFinite(ax[i]) && C.ka) g += arrow(p, pic(ax[i], ay[i], C.ka), AC, w, now ? `a = ${vgSig(Math.hypot(ax[i], ay[i]), 2)} ${u}/s²` : '');
    if (isFinite(d.vx[i]) && C.kv) g += arrow(p, pic(d.vx[i], d.vy[i], C.kv), VC, w, now ? `v = ${vgSig(Math.hypot(d.vx[i], d.vy[i]), 2)} ${u}/s` : ''); }));
  // the key, bottom left: what a round value's arrow looks like at this scale
  const keyRow = (k, val, unit, col, row) => { if (!(k > 0 && val > 0)) return ''; const x = 12 * s, y = (VL.H || 1) - (14 + row * 22) * s, L = val * k;
    return arrow([x, y], [L, 0], col, 2.4, '') + `<text x="${f2(x + L + 8 * s)}" y="${f2(y + 5 * s)}" font-size="${13 * s}" fill="#fff" stroke="#000" stroke-width="${3 * s}" paint-order="stroke" font-weight="600">${vgSig(val, 2)} ${unit}</text>`; };
  const vr = vlRound(C.vb), ar = vlRound(C.ab);
  g += keyRow(C.kv, vr, u + '/s', VC, VL.vec === 'va' ? 1 : 0) + (VL.vec === 'va' ? keyRow(C.ka, ar, u + '/s²', AC, 0) : '');
  return `<g class="vl-vec" pointer-events="none">${g}</g>`;
}
function vlLenTxt(){ const s = VL.scale; if (!s) return ''; return s.uu === 0.01 ? `${vgSig(s.uv)} cm` : `${vgSig(s.uv)} m`; }
// the guide above the video: three steps (scale, mark, graphs), one instruction and the one or two buttons that step needs.
// Origin, tilt, lens fix and object size wait under Adjust, so a first-timer sees only what the next click needs.
function vlStage(){ if (VL.mode === 'axes' || VL.mode === 'line') return 0; if (VL.mode === 'scale' || !VL.scale) return 1; return VL.doneMark && vlCount() >= 2 ? 3 : 2; }
function vlSteps(){
  const el = vlQ('#vl-steps'); if (!el || (VL.aim && VL.aim.drag)) return; if (!VL.W){ el.innerHTML = ''; return; }
  const stg = vlStage(), tot = vlCount(), T = VL.tracks[VL.cur], n = Object.keys(T.pts).length, multi = VL.tracks.length > 1, obj = multi ? `object ${esc(T.name)}` : 'the object';
  const pill = (i, t, done) => `<button type="button" class="vl-pill${stg === i ? ' on' : ''}${done ? ' done' : ''}" data-vl="go-step" data-k="${i}"${stg === i ? ' aria-current="step"' : ''}><span class="vl-stn">${done && stg !== i ? '✓' : i}</span>${t}</button>`;
  const B = (a, t, cls = '', more = '') => `<button type="button" class="vl-b ${cls}" data-vl="${a}"${more}>${t}</button>`;
  let h = '', p = '', act = '';
  if (stg === 1){ h = VL.scale ? `Scale set: ${vlLenTxt()}` : VL.tmp.length ? 'Now click the other end' : 'Click both ends of your meter stick';
    p = VL.scale ? 'Drag an end to adjust it, or go on to marking.' : VL.tmp.length ? 'For an exact spot, hold the click down and slide: the magnifier aims finely. Let go to place it.' : 'Or anything else in the video whose length you know. For an exact spot, hold the click down and slide to aim in the magnifier, then let go.';
    act = VL.scale ? B('go-step', 'Next: mark the object', 'vl-pri', ' data-k="2"') + B('scale-len', 'Change length…') : ''; }
  else if (stg === 2){ const auto = VL.auto, preQ = VL.qs && !tot ? VL.qs.q.filter((q, i) => q.pre && !String(vlqAns(i).v).trim()).length : 0;
    const many = n >= 5;
    h = auto ? `Following ${obj}…` : many ? `${n} marks on ${obj}` : n ? `Click ${obj} again · ${n} mark${n === 1 ? '' : 's'}` : tot ? `Click ${obj}` : `Find ${obj}, then click it`;
    const LA = !auto && VL.lastAuto && VL.lastAuto.ti === VL.cur ? VL.lastAuto.fr.filter(f => T.pts[f]) : [], un = vlUnsure(VL.cur);
    p = auto ? 'Press Stop if it loses the object, then click it yourself.' : LA.length ? `The computer marked ${LA.length} frame${LA.length === 1 ? '' : 's'}.${un.length ? ` ${un.length} look${un.length === 1 ? 's' : ''} unsure (orange ring): go to ${un.length === 1 ? 'it' : 'each'} and click the right spot.` : ' Step back with ◀ to check the dots sit on the object.'} If the motion goes on, keep going; then press Done.` : many ? 'Step back with ◀ to check the dots sit on the object; drag a dot to fix it. Keep going to the end of the motion, then press Done.' : n ? (VL.noFollow ? 'The video stepped forward a frame. Keep clicking the object in each frame. Wrong spot? Press Undo, or drag the dot.' : 'The video stepped forward a frame. Keep clicking, or let the computer follow it from here. Wrong spot? Press Undo, or drag the dot.') : tot ? `Go to the frame where it starts moving (◀ ▶), then click the middle of ${obj}.` : `Press Watch to see what moves. Then step with ◀ ▶ to the moment it starts moving, and click the middle of it. Your first click is the starting point, 0, 0.`;
    if (preQ) p = `First answer the ${preQ === 1 ? 'prediction' : `${preQ} predictions`} in the Questions tab. ` + p;
    act = (preQ && VL.tab !== 'qs' && !vlqDock() ? B('q-go', 'Make your prediction' + (preQ > 1 ? 's' : '')) : '') + (!n && !tot && !auto ? B('watch', '▶ Watch the video', 'vl-pri', ' title="Play the video (press again to pause)"') : '') + (auto ? B('auto', 'Stop', 'vl-dng') : (n && !VL.noFollow ? B('auto', 'Let the computer follow it', !many ? 'vl-pri' : '', ' title="Finds the object in each next frame by matching how it looks (no AI)"') : '')
      + (un.length ? B('unsure-go', un.length > 1 ? 'Next unsure mark' : 'Go to the unsure mark') : '') + (LA.length ? B('auto-undo', 'Undo the computer’s marks', 'vl-q') : '')
      + (tot >= 2 && !auto ? B('go-step', 'Done: see the graphs', many ? 'vl-pri' : '', ' data-k="3"') : '')); }
  else if (stg === 3){ h = 'Read the graphs';
    p = 'Each dot is one moment: time goes across, the measurement goes up. Under each graph it says in words what the motion did. Point at a dot to see that moment in the video.';
    act = (VL.view !== 'graph' ? B('view', 'Big graphs', 'vl-pri', ' data-v="graph"') : B('view', 'Show the video too', '', ' data-v="split"')) + (VL.qs && VL.tab !== 'qs' && !vlqDock() ? B('q-go', `Answer the questions (${vlqDone()}/${VL.qs.q.length})`) : '') + B('report', 'Lab report…', '', ' title="A printable page with your graphs, data and a claim-evidence-reasoning section"') + B('go-step', 'Mark more', '', ' data-k="2"') + (VL.tracks.length < 4 ? B('obj-add', '+ Another object') : ''); }
  else if (VL.mode === 'axes'){ h = 'Move the origin or tilt the axes'; p = 'Click where x = 0, y = 0 should be. For a ramp, drag the x arrow (or use the buttons) to tilt the axes along it.';
    act = `<button type="button" class="vl-b" data-vl="tilt" data-d="-1" aria-label="Tilt 1 degree clockwise">↻ 1°</button><span class="vl-num">${vgNum(VL.axes.ang * 180 / Math.PI, 1)}°</span><button type="button" class="vl-b" data-vl="tilt" data-d="1" aria-label="Tilt 1 degree counterclockwise">↺ 1°</button><button type="button" class="vl-b" data-vl="tilt0">Level</button>${VL.axes.o ? B('axes-reset', 'Origin at first mark', 'vl-q') : ''}<span class="vl-sp"></span>` + B('mode', 'Done', 'vl-pri', ' data-m="track"'); }
  else { h = 'Fix wide-lens bend'; p = 'Click points along a straight edge, as the Lens tab says. Press Done there when finished.'; }
  const sv = stg >= 2 ? vlStrays() : [];
  const jp = !sv.length && stg >= 2 && !VL.auto ? vlJump() : null;
  // a warning takes the guide's place (same three lines: what's wrong, what to do, buttons) so the video doesn't jump under the pointer
  let warn = false; if (jp){ warn = true; h = `⚠ Frames ${jp.a + 1} and ${jp.b + 1} are far apart${jp.sp ? ` (${vgNum(jp.sp, 0)} m/s in one step)` : ''}`; p = 'One is probably a misclick. Drag the wrong dot onto the object, or remove it.';
    act = B('jump-del', `Remove frame ${jp.b + 1}’s mark`, 'vl-pri', ` data-f="${jp.b}"`) + B('jump-go', `Show frame ${jp.a + 1}`, '', ` data-f="${jp.a}"`) + B('jump-go', `Show frame ${jp.b + 1}`, '', ` data-f="${jp.b}"`); }
  else if (sv.length){ warn = true; h = `⚠ ${sv.length === 1 ? `The mark at frame ${sv[0].f + 1} is far from the others` : `${sv.length} marks sit far from the others`}`; p = 'It may be a stray click, and it stretches the time axis and spoils fits.';
    act = B('stray-del', sv.length === 1 ? 'Remove it' : 'Remove them', 'vl-pri') + B('stray-go', 'Show me'); }
  el.innerHTML = `<div class="vl-prog">${pill(1, 'Scale', !!VL.scale)}<i class="vl-pl" aria-hidden="true"></i>${pill(2, 'Mark', tot >= 2)}<i class="vl-pl" aria-hidden="true"></i>${pill(3, 'Graphs', stg === 3)}<span class="vl-sp"></span>`
    + (multi ? `<span class="vl-objs">${VL.tracks.map((Q, i) => `<button type="button" class="vl-chip${i === VL.cur ? ' on' : ''}" data-vl="obj" data-i="${i}" aria-pressed="${i === VL.cur}" title="Mark object ${esc(Q.name)}"><i style="background:${Q.color}"></i>${esc(Q.name)}<small>${Object.keys(Q.pts).length}</small></button>`).join('')}</span>` : '')
    + `<button type="button" class="vl-b vl-q" data-vl="adjust" aria-haspopup="true" title="Origin and tilt, wide-lens fix, object size, more objects">Adjust ▾</button></div>
    <div class="vl-coach${warn ? ' vl-cwarn' : ''}" aria-live="polite"><div class="vl-ch1">${h}</div><div class="vl-ch2">${p}</div>${act ? `<div class="vl-trow">${act}</div>` : ''}</div>`;
}
function vlCtlTime(){ const t = vlQ('#vl-ft'); if (t) t.innerHTML = `Frame <b>${VL.f + 1}</b> of ${VL.n} · <b>${vgNum(vlT(VL.f), 3)} s</b>`; const s = vlQ('#vl-seek'); if (s && +s.value !== VL.f) s.value = VL.f; const pct = VL.n > 1 ? VL.f / (VL.n - 1) * 100 : 0; if (s) s.style.setProperty('--p', pct + '%'); }
function vlCtl(){
  const el = vlQ('#vl-ctl'); if (!el) return; if (!VL.W){ el.innerHTML = ''; VL.ctlKey = ''; return; } const pl = VL.v && !VL.v.paused;
  const key = [VL.n, VL.fps, VL.ffps, VL.every].join('|'); // rebuilt only when these change; otherwise just updated
  if (VL.ctlKey === key){ const b = vlQ('[data-vl="play"]'); if (b) b.textContent = pl ? 'Pause' : 'Play'; vlCtlTime(); return; }
  VL.ctlKey = key;
  el.innerHTML = `<button type="button" class="vl-b vl-ic" data-vl="step" data-d="-1" aria-label="Back one frame" title="Back one frame (←)">◀</button><button type="button" class="vl-b vl-play" data-vl="play" title="Play or pause (Space)">${pl ? 'Pause' : 'Play'}</button><button type="button" class="vl-b vl-ic" data-vl="step" data-d="1" aria-label="Forward one frame" title="Forward one frame (→)">▶</button>
    <span class="vl-ft" id="vl-ft"></span><span class="vl-seekw"><input type="range" id="vl-seek" min="0" max="${VL.n - 1}" step="1" value="${VL.f}" aria-label="Frame"><svg class="vl-ticks" id="vl-ticks" viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true"></svg></span><span class="vl-edit" id="vl-edit"></span>
    <button type="button" class="vl-b" data-vl="fps" aria-haspopup="true" title="Frame rate it was filmed at, and how far the video steps after each mark">${vgNum(VL.fps, VL.fps % 1 ? 2 : 0)} fps${VL.fps !== VL.ffps ? ' · slow-mo' : ''}${VL.every > 1 ? ` · every ${VL.every}` : ''}</button>`;
  vlCtlTime(); VL.editK = VL.tickK = ''; vlEditBar(); vlTicks(); const s = vlQ('#vl-seek');
  s.addEventListener('pointerdown', () => { VL.scrub = true; }); s.addEventListener('input', () => vlGo(+s.value));
  s.addEventListener('change', () => { VL.scrub = false; vlGo(+s.value); });
}
// Undo, Redo and Remove mark sit under the video in every step, so a misclick is easy to take back
const vlKeyTip = t => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? t.replace('Ctrl+Shift+', '⇧⌘').replace('Ctrl+', '⌘') : t;
function vlEditBar(){ const e = vlQ('#vl-edit'); if (!e) return; const T = VL.tracks[VL.cur], here = !!(T && T.pts[VL.f] && VL.mode === 'track'), u = VL.hist.length > 0, r = VL.redo.length > 0, k = [u, r, here, VL.auto].join();
  if (VL.editK === k) return; VL.editK = k; const off = VL.auto ? ' disabled' : '';
  e.innerHTML = `<button type="button" class="vl-b" data-vl="undo"${u ? off : ' disabled'} title="${vlKeyTip('Undo (Ctrl+Z)')}">↶ Undo</button><button type="button" class="vl-b vl-ic" data-vl="redo"${r ? off : ' disabled'} aria-label="Redo" title="${vlKeyTip('Redo (Ctrl+Shift+Z)')}">↷</button>`
    + (here ? `<button type="button" class="vl-b" data-vl="del"${off} title="Remove the mark on this frame (Delete)">✕ Remove mark</button>` : ''); }
// the marked frames, as ticks under the time slider (the object being marked in full color)
function vlTicks(){ const sv = vlQ('#vl-ticks'); if (!sv || !VL.n) return; const k = VL.tracks.map(T => Object.keys(T.pts).join(',')).join('|') + VL.cur + '/' + VL.n; if (VL.tickK === k) return; VL.tickK = k;
  const w = Math.max(2.5, 1000 / VL.n * 0.7), N = Math.max(1, VL.n - 1); sv.innerHTML = VL.tracks.map((T, ti) => Object.keys(T.pts).map(Number).filter(isFinite).map(f => `<rect x="${(f / N * 1000 - w / 2).toFixed(1)}" y="${ti === VL.cur ? 0 : 5}" width="${w.toFixed(1)}" height="${ti === VL.cur ? 10 : 5}" fill="${esc(String(T.color))}"${ti === VL.cur ? '' : ' opacity=".6"'}/>`).join('')).join(''); }
// two marks next to each other that are much too far apart for one step: almost always a misclick (a 10th grader's thrown ball is under 35 m/s)
function vlJump(){ const T = VL.tracks[VL.cur]; if (!T) return null; const fr = Object.keys(T.pts).map(Number).sort((a, b) => a - b); if (fr.length < 2) return null; const m = vlMPerPx(), D = Math.hypot(VL.W, VL.H); let w = null;
  vlRuns(fr).forEach(run => { for (let i = 1; i < run.length; i++){ const a = vlUndist(T.pts[run[i - 1]]), b = vlUndist(T.pts[run[i]]), px = Math.hypot(b[0] - a[0], b[1] - a[1]), steps = run[i] - run[i - 1], sp = m ? px * m * VL.fps / steps : null;
    const bad = Math.max(sp != null ? sp / 35 : 0, px / steps / (0.3 * D)); if (bad > 1 && (!w || bad > w.bad)) w = {a:run[i - 1], b:run[i], sp, bad}; } }); return w; }
function vlLayout(){
  if (!VL.el) return; const el = VL.el, fs = document.fullscreenElement === el;
  el.dataset.view = VL.view; el.classList.toggle('vl-fs', fs);
  el.querySelectorAll('[data-vl="view"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === VL.view));
  el.querySelectorAll('[data-vl="tab"]').forEach(b => { const on = b.dataset.t === VL.tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  // questions sit beside the graphs when there's room (VL.qDock), otherwise in their own tab
  const dock = vlqDock(); if (dock && VL.tab === 'qs') VL.tab = 'graph'; el.dataset.qdock = dock ? '1' : '';
  vlqTabs(); ['graph', 'table', 'lens', 'qs'].forEach(k => { vlQ('#vl-p-' + k).hidden = !(k === VL.tab || (dock && k === 'qs' && VL.tab === 'graph')); });
  vlCtl(); vlPaint(); vlRes();
}
function vlSyncGraphs(){ const d = VL.graphs; if (!d) return; d.forEach(g => { g.cursorX = vlCount() ? vlT(VL.f - vlF0()) : null; g.draw(); }); }
const vlF0 = () => { let f0 = Infinity; VL.tracks.forEach(T => Object.keys(T.pts).forEach(k => { f0 = Math.min(f0, +k); })); return isFinite(f0) ? f0 : 0; };

// a number for a table: plain decimals (never powers of ten), with a true minus sign and no "−0.000"
const vlFix = (x, d) => { if (!isFinite(x)) return '—'; const t = x.toFixed(d); return /^-0\.?0*$/.test(t) ? t.slice(1) : t.replace('-', VG_MINUS); };
/* ---------- strobe picture and lab report ---------- */
// wait for the video to show frame f (for pictures made frame by frame)
const vlSeekWait = f => new Promise(res => { const v = VL.v, t = (f + 0.5) / VL.ffps; let ok = false; const done = () => { if (ok) return; ok = true; v.removeEventListener('seeked', done); res(); }; v.addEventListener('seeked', done); if (Math.abs(v.currentTime - t) < 1e-4) done(); else { vlFtWatch(f); } if (!ok) v.currentTime = Math.min(t, Math.max(0, v.duration - 1e-3)); setTimeout(done, 1500); });
// a strobe picture: the object at equal time steps in one image. The first picture is the background; a circle around the mark
// in each later frame is copied on top, so each copy of the object sits where it really was.
async function vlStrobe(){
  const T = VL.tracks[VL.cur], fr = Object.keys(T.pts).map(Number).sort((a, b) => a - b); if (fr.length < 2 || VL.busy || !VL.v) return null;
  const step = Math.max(1, Math.round(fr.length / 12)), pick = fr.filter((f, i) => i % step === 0);
  const k = Math.min(1, 1280 / Math.max(VL.W, VL.H)), w = Math.round(VL.W * k), h = Math.round(VL.H * k), out = document.createElement('canvas'); out.width = w; out.height = h; const g = out.getContext('2d');
  const back = VL.f, R = Math.max(10, VL.rad * 1.5) * k; VL.busy = true; vlLayout();
  try { for (let i = 0; i < pick.length; i++){ await vlSeekWait(pick[i]); if (!VL.open) return null; const p = T.pts[pick[i]];
      if (!i) g.drawImage(VL.v, 0, 0, w, h); else { g.save(); g.beginPath(); g.arc(p[0] * k, p[1] * k, R, 0, 7); g.clip(); g.drawImage(VL.v, 0, 0, w, h); g.restore(); } } }
  catch (e){ return null; } finally { VL.busy = false; if (VL.open){ vlGo(back); vlLayout(); } }
  const dt = (pick.length > 1 ? (pick[1] - pick[0]) : 1) / VL.fps;
  return {url:out.toDataURL('image/jpeg', 0.9), n:pick.length, dt, w, h, name:T.name};
}
async function vlStrobeShow(){ if (vlCount() < 2){ vlToast('Mark the object first.'); return; } vlToast('Making the strobe picture…');
  const S = await vlStrobe(); if (!S){ vlToast('The strobe picture didn’t work for this video.'); return; } VL.strobe = S;
  const r = await vlAsk('Strobe picture', `<img class="vl-strobe" src="${S.url}" alt="The object at ${S.n} moments, ${vgSig(S.dt, 2)} s apart"><p class="vl-sm">${S.n} pictures of ${VL.tracks.length > 1 ? `object ${esc(S.name)}` : 'the object'}, each ${vgSig(S.dt, 2)} s after the one before. Equal times, so wider gaps mean faster motion.</p>`, 'Download picture', false, {wide:true});
  if (r) vlSave((VL.name || 'video').replace(/\.[^.]+$/, '') + '-strobe.jpg', await (await fetch(S.url)).blob()); }
// a graph drawn again, light and sharp, for the printed report: same quantity, view, tool, fit and range as on screen
function vlGraphImg(i, W = 700, H = 250){ const src = VL.graphs[i]; if (!src || !src.s || src.emptyMsg) return null;
  const host = document.createElement('div'); host.style.cssText = `position:fixed;left:-5000px;top:0;width:${W}px;height:${H}px;--ink:#10131a;--muted:#4a5363;--line:#d5dbe4;--panel:#fff;--brand:#1f4fd8;background:#fff`; VL.el.appendChild(host);
  const g = new VLGraph(host, {}); g.dpr = 2; g.hint = false; g.tool = src.tool; g.fitType = src.fitType; g.sel = src.sel; g.active = src.active; g.set(src.s);
  if (!src.autoView && src.view){ g.view = Object.assign({}, src.view); g.autoView = false; } host.querySelector('.vg-plot').style.height = H + 'px'; g.draw();
  const url = g.cv.width ? g.cv.toDataURL('image/png') : null, cap = g.rd.textContent.trim(); g.destroy(); host.remove(); return url && {url, cap}; }
async function vlReport(){
  if (vlCount() < 2){ vlToast('Mark the object first.'); return; } const R = VL.rep = VL.rep || {}, inc = Object.assign({strobe:true, graphs:true, table:true, cer:true, qs:true}, R.inc);
  const box = (n, lab, help) => `<label class="vl-fl">${lab}<span class="vl-sm">${help}</span><textarea class="vl-inp vl-ta" name="${n}" rows="2" maxlength="600">${esc(R[n] || '')}</textarea></label>`;
  const ck = (n, lab) => `<label class="vl-tg"><input type="checkbox" name="i-${n}"${inc[n] ? ' checked' : ''}> ${lab}</label>`;
  const r = await vlAsk('Print a lab report', `<label class="vl-fl">Title<input class="vl-inp" name="title" maxlength="80" value="${esc(R.title || 'Video lab: ' + (VL.name || 'motion').replace(/\.[^.]+$/, ''))}"></label>
    <label class="vl-fl">Question<span class="vl-sm">What did you set out to find? (Optional)</span><input class="vl-inp" name="q" maxlength="200" value="${esc(R.q || '')}" placeholder="Does the ball speed up at 9.8 m/s² as it falls?"></label>
    <div class="vl-inc"><span class="vl-gsl">On the page</span>${ck('strobe', 'Strobe picture of the motion')}${ck('graphs', `The ${VL.gn > 1 ? `${VL.gn} graphs` : 'graph'}, as they look now`)}${ck('table', 'Data table')}${ck('cer', 'Claim, evidence and reasoning')}${VL.qs ? ck('qs', `My answers to “${esc(VL.qs.t)}”`) : ''}</div>
    <div class="vl-cer">${box('claim', 'Claim', 'One sentence that answers the question.')}${box('ev', 'Evidence', 'Numbers from your graphs: a fit, a slope, an area, with units.')}${box('reas', 'Reasoning', 'The physics idea that links your evidence to your claim.')}
    <p class="vl-sm">Leave a box empty to get lines to write on by hand. Nothing is sent anywhere. To get a file, pick Save as PDF in the print window.</p></div>`, 'Print', false,
    {wide:true, read:f => { const o = {}; ['title', 'q', 'claim', 'ev', 'reas'].forEach(n => { o[n] = f.elements[n].value.trim(); }); o.inc = {}; ['strobe', 'graphs', 'table', 'cer', 'qs'].forEach(n => { const c = f.elements['i-' + n]; o.inc[n] = c ? c.checked : true; }); return o; },
     init:f => { const tg = () => { f.querySelector('.vl-cer').hidden = !f.elements['i-cer'].checked; }; f.elements['i-cer'].addEventListener('change', tg); tg(); }});
  if (!r) return; Object.assign(R, r); vlKeep();
  let S = null; if (R.inc.strobe){ vlToast('Making the report…'); S = await vlStrobe(); }
  const G = R.inc.graphs ? VL.g.slice(0, VL.gn).map((g, i) => { const im = vlGraphImg(i); return im && {t:vlGTitle(g), im}; }).filter(Boolean) : [];
  vlPrint(vlReportHTML(R, S, G), R.title || 'Video lab report');
}
function vlReportHTML(R, S, G){
  const D = vlData().filter(d => d.fr.length), u = vlU(), m = u === 'm', n2 = (x, d) => vlFix(x, m ? d : 1), e = esc;
  const lines = k => `<div class="ln"></div>`.repeat(k);
  const facts = [`Video: ${e(VL.name || '')}`, `${vgSig(VL.fps)} frames each second`, VL.scale ? `Scale: ${vlLenTxt()}` : 'No scale set (pixels)', `${vlCount()} marks`, 'Times start at the first mark'].join(' · ');
  // the table in two side-by-side halves, at most 20 rows in all, so it fits beside everything else on the page
  const tab = R.inc.table ? D.map(d => { const step = Math.max(1, Math.ceil(d.fr.length / 20)), ix = d.fr.map((f, i) => i).filter(i => i % step === 0), half = Math.ceil(ix.length / 2);
    const tb = rows => `<table><thead><tr><th>t (s)</th><th>x (${u})</th><th>y (${u})</th><th>v<sub>x</sub> (${u}/s)</th><th>v<sub>y</sub> (${u}/s)</th></tr></thead><tbody>${rows.map(i => `<tr><td>${vgNum(d.t[i], 3)}</td><td>${n2(d.x[i], 3)}</td><td>${n2(d.y[i], 3)}</td><td>${n2(d.vx[i], 2)}</td><td>${n2(d.vy[i], 2)}</td></tr>`).join('')}</tbody></table>`;
    return `<div class="sec"><h2>Data${D.length > 1 ? `: object ${e(d.T.name)}` : ''}${step > 1 ? ` <small>(every ${step === 2 ? 'other' : step + 'th'} row; the CSV file has them all)</small>` : ''}</h2><div class="tt">${tb(ix.slice(0, half))}${ix.length > 1 ? tb(ix.slice(half)) : ''}</div></div>`; }).join('') : '';
  const tall = S && S.h > S.w;
  const strobe = S ? `<figure class="sb${tall ? ' tall' : ''}"><img src="${S.url}" alt=""><figcaption>Strobe picture: ${S.n} moments, ${vgSig(S.dt, 2)} s apart.</figcaption></figure>` : '';
  const graphs = G.length ? `<div class="gr g${Math.min(G.length, 2)}">${G.map(g => `<figure><figcaption>${g.t}</figcaption><img src="${g.im.url}" alt=""></figure>`).join('')}</div>` : '';
  const cer = R.inc.cer ? `<div class="cer"><h2>Claim, evidence, reasoning</h2>${[['claim', 'Claim', 'What did you find? Answer the question in one sentence.'], ['ev', 'Evidence', 'Which numbers from your graphs or data back it up? Give units.'], ['reas', 'Reasoning', 'Which physics idea explains why that evidence supports the claim?']].map(([k, l, h]) => `<div class="cb"><b>${l}</b> <span>${h}</span>${R[k] ? `<p>${e(R[k]).replace(/\n/g, '<br>')}</p>` : lines(k === 'claim' ? 2 : 3)}</div>`).join('')}</div>` : '';
  return `<div class="rp"><h1>${e(R.title || 'Video lab report')}</h1><div class="who"><span>Name <i></i></span><span>Period <i class="s"></i></span><span>Date <i class="s"></i></span></div>
    ${R.q ? `<p class="q"><b>Question:</b> ${e(R.q)}</p>` : ''}<p class="facts">${facts}</p>
    ${tall ? `<div class="two">${strobe}<div>${graphs}</div></div>` : strobe + graphs}${VL.qs && R.inc.qs !== false ? `<div class="sec"><h2>${e(VL.qs.t)}</h2><div class="qs">${vlqItemsHTML(VL.qs, VL.qa ? VL.qa.a : [])}</div></div>` : ''}${cer}${tab}</div>`;
}
const VL_PRINT_CSS = `.tt{display:grid;grid-template-columns:1fr 1fr;gap:8pt;align-items:start}body{margin:0;font:11pt/1.35 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#10131a}.rp h1{font-size:17pt;margin:0 0 6pt}.who{display:flex;gap:18pt;margin-bottom:6pt}.who span{display:flex;align-items:flex-end;gap:4pt;flex:1}.who span:nth-child(n+2){flex:0 0 auto}
.who i{display:inline-block;border-bottom:1px solid #10131a;flex:1;min-width:1.2in;height:12pt}.who i.s{min-width:.9in}.q{margin:4pt 0}.facts{color:#4a5363;font-size:9pt;margin:2pt 0 8pt}
figure{margin:0 0 8pt;break-inside:avoid}figure img{width:100%;display:block;border:1px solid #d5dbe4;border-radius:4pt}figcaption{font-size:9pt;color:#4a5363;margin:2pt 0}.sb img{max-height:3.2in;width:auto;max-width:100%}
.two{display:grid;grid-template-columns:2.1in 1fr;gap:10pt;align-items:start}.two .sb img{width:100%;max-height:none}.gr.g2{display:grid;grid-template-columns:1fr 1fr;gap:8pt}.two .gr.g2{grid-template-columns:1fr}
h2{font-size:12pt;margin:8pt 0 4pt}h2 small{font-weight:400;color:#4a5363;font-size:8.5pt}.sec{break-inside:avoid}table{border-collapse:collapse;font-size:8.5pt;width:100%}th,td{border:1px solid #c5ccd6;padding:1.5pt 5pt;text-align:right}th{background:#f1f3f6}
.cb{border:1px solid #c5ccd6;border-radius:4pt;padding:5pt 8pt;margin-bottom:6pt;break-inside:avoid}.cb span{color:#4a5363;font-size:9pt}.cb p{margin:4pt 0 0}.ln{border-bottom:1px solid #9aa3b1;height:20pt}.cer h2{break-after:avoid}`;
// print from a hidden frame (no pop-up to allow); Chrome's print window can also save a PDF
function vlPrint(body, title){ const f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  const d = f.contentDocument; d.open(); d.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:letter;margin:0.5in}${VL_PRINT_CSS}${VLQ_PRINT_CSS}</style></head><body>${body}</body></html>`); d.close();
  const go = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e){} setTimeout(() => f.remove(), 60000); };
  const imgs = [...d.images]; Promise.all(imgs.map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; }))).then(() => setTimeout(go, 100)); VL.lastPrint = d; }

/* ---------- results: graphs, table, lens ---------- */
function vlRes(){ if (!VL.open) return; vlKeep(); if (VL.tab === 'graph') vlGraphs(); else if (VL.tab === 'table') vlTable(); else if (VL.tab === 'qs') vlqPane(); else vlLensPane(); if (VL.tab === 'graph' && vlqDock()) vlqPane(); vlqTabs(); }
function vlSeries(G, D){
  const u = vlU(), key = G.key, opt = {style:G.style, grid:G.grid, xr:G.xr, yr:G.yr, eq:G.eq, equal:key === 'path' && G.equal !== false}, nm = d => VL.tracks.length > 1 ? `Object ${d.T.name}` : '';
  if (key === 'path') return {key, opt, fitAuto:'quad', cont:true, xl:'x', xu:u, yl:'y', yu:u, series:D.filter(d => d.fr.length).map(d => ({xs:d.x, ys:d.y, fr:d.fr, pc:d.pc, parts:d.parts, ti:VL.tracks.indexOf(d.T), color:d.T.color, name:nm(d)}))};
  const [lab, kind] = VL_KEYS[key];
  if (key === 'ptot' || key === 'ketot') return vlTotals(G, D, opt, lab, kind);
  return {key, opt, model:vlModelFn(key, D), fitAuto:/^(x|y)$/.test(key) ? 'quad' : 'lin', xl:'t', xu:'s', yl:lab, yu:vlUnit(kind), slopeName:VL_SLOPE[key], cont:/^(x|y)$/.test(key), series:D.filter(d => d.fr.length).map(d => { const ok = d[key].map(isFinite), k = (a) => a.filter((_, i) => ok[i]); return {xs:k(d.t), ys:k(d[key]), fr:k(d.fr), pc:k(d.pc), parts:d.parts, hits:d.hits.map(h => h.t), hitW:d.hits.map(h => h.up ? 'bounce' : 'hit'), ti:VL.tracks.indexOf(d.T), color:d.T.color, name:nm(d), why:/^v?y$/.test(key) ? (ta, tb, a) => vlWhy(d, ta, tb, a) : null}; }).filter(S => S.xs.length || !VL_NEEDM[key])};
}
const vlGName = G => G.key === 'path' ? 'y against x (the path)' : `${VL_HTMLK[G.key]} against t`;
const vlGTitle = G => G.title ? esc(G.title) : vlGName(G);
// totals for a collision: each object's momentum (or kinetic energy) and their sum. The sum is found at each frame where every
// object with a mass has a value; an object's value between two of its marks is read off the straight line joining them.
function vlTotals(G, D, opt, lab, kind){
  const base = G.key === 'ptot' ? 'px' : 'ke', Ds = D.filter(d => d.T.m > 0 && d.fr.length), out = {key:G.key, opt, fitAuto:'lin', xl:'t', xu:'s', yl:lab, yu:vlUnit(kind), slopeName:VL_SLOPE[G.key], series:[]};
  const P = Ds.map(d => { const i = d[base].map((v, k) => k).filter(k => isFinite(d[base][k])); return {d, t:i.map(k => d.t[k]), v:i.map(k => d[base][k]), fr:i.map(k => d.fr[k])}; }).filter(q => q.t.length);
  P.forEach(q => out.series.push({xs:q.t, ys:q.v, fr:q.fr, ti:VL.tracks.indexOf(q.d.T), color:q.d.T.color, name:`Object ${q.d.T.name}`}));
  if (P.length < 2){ out.need = 'Mark two or more objects and add each one’s mass (Graph options, ⚙ above) to see the total.'; return out; }
  const at = (q, t) => { const n = q.t.length, med = n > 1 ? q.t.slice(1).map((x, i) => x - q.t[i]).sort((a, b) => a - b)[Math.floor((n - 1) / 2)] : 0;
    for (let i = 0; i < n; i++){ if (Math.abs(q.t[i] - t) < 1e-9) return q.v[i]; if (i < n - 1 && q.t[i] < t && t < q.t[i + 1] && q.t[i + 1] - q.t[i] <= 3 * med + 1e-9) return q.v[i] + (q.v[i + 1] - q.v[i]) * (t - q.t[i]) / (q.t[i + 1] - q.t[i]); } return NaN; };
  const ref = P.reduce((a, q) => q.t.length > a.t.length ? q : a), xs = [], ys = [], fr = [];
  ref.t.forEach((t, i) => { let sum = 0; for (const q of P){ const v = at(q, t); if (!isFinite(v)) return; sum += v; } xs.push(t); ys.push(sum); fr.push(ref.fr[i]); });
  out.series.push({xs, ys, fr, color:'#10131a', name:'Total'}); return out;
}
// the model the student types for one direction: start position x₀, start velocity v₀ and a steady acceleration a, timed from the
// object's first mark. It gives x = x₀ + v₀t + ½at² on the position graph, v = v₀ + at on the velocity graph and a on the acceleration graph.
// the graph tools: key, name, tooltip, and the question each one answers (shown under the tools)
const VL_TOOLS = [['examine', 'Examine', 'Read one dot', 'Where was it, and when? Point at a dot to read it and see that moment in the video.'],
  ['slope', 'Slope', 'How steep the graph is at one moment', 'How fast is it changing right now? Slope of position = velocity; slope of velocity = acceleration.'],
  ['area', 'Area', 'The area under the graph over a stretch', 'How much did it change over a stretch? Drag across a graph. Area under velocity = how far it moved.'],
  ['fit', 'Fit', 'A line or curve through the dots', 'One number for a steady velocity or acceleration, or the time for one swing.'],
  ['model', 'Model', 'Predict the motion and compare', 'Can you predict it? Type a start and an acceleration, then match the dots.']];
const VL_MAX = {x:['x', 0], vx:['x', 1], ax:['x', 2], y:['y', 0], vy:['y', 1], ay:['y', 2]};
function vlModelStart(ax, D){ const d = D[Math.min(VL.cur, D.length - 1)]; if (!d || !d.fr.length) return {p0:0, v0:0, a:0, t0:0};
  // start velocity: the slope at the first mark of a curve through the first few marks (a line if there are only a few)
  const P = d[ax], n = Math.min(6, P.length), ty = n >= 5 ? 'quad' : 'lin', F = n >= 2 ? vgFit(d.t.slice(0, n), P.slice(0, n), ty) : null, r = v => +vgSig(v, 3).replace('−', '-') || 0;
  return {p0:r(P[0]), v0:F ? r(ty === 'quad' ? F.c[1] + 2 * F.c[0] * d.t[0] : F.c[0]) : 0, a:0}; }
function vlModelFn(key, D){ const m = VL_MAX[key]; if (!m) return null; const [ax, k] = m, d = () => D[Math.min(VL.cur, D.length - 1)];
  const M = () => { if (!VL.model[ax]) VL.model[ax] = vlModelStart(ax, D); return VL.model[ax]; }, t0 = () => { const q = d(); return q && q.t.length ? q.t[0] : 0; };
  const u = vlU(), f = t => { const q = M(), s = t - t0(); return k === 0 ? q.p0 + q.v0 * s + 0.5 * q.a * s * s : k === 1 ? q.v0 + q.a * s : q.a; };
  const eq = () => { const q = M(), T0 = t0(), tt = Math.abs(T0) > 1e-9 ? `(t ${VG_MINUS} ${vgSig(T0)})` : 't', n = v => vgSig(v);
    const v = ax === 'x' ? 'v_x' : 'v_y', a = ax === 'x' ? 'a_x' : 'a_y', pn = x => x < 0 ? `(${n(x)})` : n(x);
    return k === 0 ? `${ax} = ${n(q.p0)} + ${pn(q.v0)}${tt} + ½${pn(q.a)}${tt}²` : k === 1 ? `${v} = ${n(q.v0)} + ${pn(q.a)}${tt}` : `${a} = ${n(q.a)} ${u}/s²`; };
  return {f, eq, t0}; }
// which graphs fit the motion: up and down → y, v_y, a_y; sideways → x, v_x, a_x; both → x, y, v_x, v_y. Stops once the user picks a graph.
function vlPickKeys(D){ if (VL.gUser) return; const d = (D[VL.cur] && D[VL.cur].fr.length > 2) ? D[VL.cur] : D.find(q => q.fr.length > 2); if (!d) return;
  const rng = a => { const f = a.filter(isFinite); return f.length ? Math.max(...f) - Math.min(...f) : 0; }, rx = rng(d.x), ry = rng(d.y);
  const ks = ry > 2 * rx ? ['y', 'vy', 'ay', 'x'] : rx > 2 * ry ? ['x', 'vx', 'ax', 'y'] : ['x', 'y', 'vx', 'vy']; ks.forEach((k, i) => { VL.g[i].key = k; }); }
function vlGraphs(){
  const bar = vlQ('#vl-gbar'), box = vlQ('#vl-graphs'); if (!bar) return; const D = vlData(), n = vlCount(), G0 = VL.graphs[0];
  const tool = G0 ? G0.tool : 'examine', fitT = G0 ? G0.fitType : 'auto'; vlPickKeys(D);
  bar.innerHTML = `<div class="vl-seg" role="group" aria-label="Graph tool">${VL_TOOLS.map(([k, l, t]) => `<button type="button" data-vl="tool" data-k="${k}" aria-pressed="${tool === k}" title="${t}">${l}</button>`).join('')}</div>
    <span class="vl-sp"></span><span class="vl-sm vl-hide-s">Graphs</span><div class="vl-seg vl-gnum" role="group" aria-label="How many graphs">${[1, 2, 3, 4].map(k => `<button type="button" data-vl="gn" data-k="${k}" aria-pressed="${VL.gn === k}" title="Show ${k} graph${k > 1 ? 's' : ''}" aria-label="${k} graph${k > 1 ? 's' : ''}">${k}</button>`).join('')}</div>
    <button type="button" class="vl-b vl-ic" data-vl="gopts" aria-label="Graph options" title="Graph options: smoothing, linked time axes, object colors and masses">⚙</button>`;
  bar.hidden = n < 2; // the tools wait until there is something to use them on
  // under the tools: the question the picked tool answers, so a student knows which one to reach for
  const fb = vlQ('#vl-fbar'), tq = VL_TOOLS.find(q => q[0] === tool) || VL_TOOLS[0], ask = `<span class="vl-tq"><b>${tq[1]}:</b> ${tq[3]}</span>`; fb.hidden = n < 2;
  fb.innerHTML = tool === 'model' ? ask + vlModelBar(D) : tool === 'fit' ? `${ask}<div class="vl-seg" role="group" aria-label="Fit type">${[['auto', 'Best fit', 'A curve (quadratic) for position, a line for velocity and the rest'], ['lin', 'Line', 'A straight line'], ['quad', 'Curve', 'A quadratic curve, y = At² + Bt + C'], ['prop', 'Line through 0', 'A straight line through the origin'], ['sin', 'Wave', 'A sine wave, for springs and pendulums: gives the time for one swing (the period)']].map(([k, l, t]) => `<button type="button" data-vl="fitt" data-k="${k}" aria-pressed="${fitT === k}" title="${t}">${l}</button>`).join('')}</div><span class="vl-sm">Drag across a graph to fit part of it.</span>` : ask;
  // keep one VLGraph per slot so zoom and picks survive updates
  while (VL.graphs.length > VL.gn){ const g = VL.graphs.pop(); g.destroy(); g.slot.remove(); }
  while (VL.graphs.length < VL.gn){ const i = VL.graphs.length, slot = document.createElement('div'); slot.className = 'vl-gslot';
    slot.innerHTML = `<div class="vl-gh"><button type="button" class="vl-gpick" data-vl="gvar" data-i="${i}" aria-haspopup="true" title="Pick what this graph shows"></button><span class="vl-sp"></span><span class="vl-zq"><button type="button" class="vl-b vl-ic vl-q" data-vl="zoom" data-i="${i}" data-k="out" aria-label="Zoom out" title="Zoom out (−)">−</button><button type="button" class="vl-b vl-ic vl-q" data-vl="zoom" data-i="${i}" data-k="in" aria-label="Zoom in" title="Zoom in (+)">+</button></span><button type="button" class="vl-b vl-ic vl-q" data-vl="zoom" data-i="${i}" data-k="fit" aria-label="Show every point" title="Show every point (0, or double-click the graph)">⤢</button><button type="button" class="vl-b vl-ic vl-q" data-vl="gset" data-i="${i}" aria-label="Graph settings" title="Settings for this graph: dots or lines, gridlines, axis ranges, title">⚙</button><button type="button" class="vl-b vl-ic vl-q vl-gfoc" data-vl="gfocus" data-i="${i}" aria-label="Enlarge this graph" title="Enlarge this graph">⛶</button><button type="button" class="vl-b vl-ic vl-q" data-vl="gpng" data-i="${i}" aria-label="Download this graph as a picture" title="Download as a picture">⤓</button></div><div class="vl-gc"></div>`; box.appendChild(slot);
    const g = new VLGraph(slot.querySelector('.vl-gc'), {onHover:h => vlGraphHover(g, h), onDelete:(s, j) => vlGraphDel(g, s, j), onPick:(s, j) => { VL.hovBack = null; const S = g.s.series[s]; if (S && S.fr) vlGo(S.fr[j]); VL.graphs.forEach(o => { if (o !== g && o.s && o.s.series[s] && o.s.series[s].fr && o.s.series[s].fr.indexOf(S.fr[j]) >= 0){ o.pick = {s, i:o.s.series[s].fr.indexOf(S.fr[j])}; o.draw(); } }); },
      // linked time axes: zooming or moving one time graph moves the others the same way
      onView:(src, kind) => { if (!VL.link || !src.s || src.s.xl !== 't' || kind === 'sel') return; VL.graphs.forEach(o => { if (o === src || !o.s || o.s.xl !== 't' || o.emptyMsg) return; if (kind === 'fit') o.fitAll(true); else o.setX(src.view.x0, src.view.x1); }); }});
    g.slot = slot; g.tool = tool; g.fitType = fitT; VL.graphs.push(g); }
  if (VL.focus != null && VL.focus >= VL.gn) VL.focus = null;
  if (!VL.gro){ VL.gro = new ResizeObserver(() => vlGridFit()); VL.gro.observe(box); }
  box.dataset.n = VL.gn; if (VL.focus != null) box.dataset.focus = VL.focus; else delete box.dataset.focus;
  const big = VL.view === 'graph' || document.fullscreenElement === VL.el || VL.focus != null;
  VL.graphs.forEach((g, i) => { const G = VL.g[i], k = G.key; g.slot.classList.toggle('vl-on', VL.focus === i);
    g.slot.querySelector('.vl-gpick').innerHTML = `${vlGTitle(G)} <span aria-hidden="true" class="vl-car">▾</span>`;
    const fb2 = g.slot.querySelector('.vl-gfoc'); fb2.setAttribute('aria-pressed', VL.focus === i); fb2.title = VL.focus === i ? 'Show all the graphs again' : 'Enlarge this graph'; fb2.hidden = VL.gn === 1;
    g.big = big; const needM = VL_NEEDM[k] && (vlU() !== 'm' ? 'Set the scale first: energy and momentum need meters.' : !VL.tracks.some(T => T.m > 0) ? 'Add the mass in Graph options (⚙ above) to see this graph.' : ''), ser = vlSeries(G, D);
    g.emptyMsg = n < 2 ? (VL.W ? 'Mark the object in two or more frames to see a graph.' : 'Open a video to start.') : needM || ser.need || '';
    g.about = n >= 2 && !g.emptyMsg ? vlDescribe(G.key, ser) : ''; g.hint = i === 0; g.active = Math.min(VL.cur, VL.tracks.length - 1, Math.max(0, ser.series.length - 1)); g.set(ser); });
  vlGridFit(); vlSyncGraphs();
}
// the numbers for the model, one row for each direction a shown graph uses. Typing redraws the graphs at once.
function vlModelBar(D){ const axs = ['x', 'y'].filter(ax => VL.g.slice(0, VL.gn).some(G => VL_MAX[G.key] && VL_MAX[G.key][0] === ax)), u = vlU();
  if (!axs.length) return '<span class="vl-sm">A model goes on graphs of x, y, a velocity or an acceleration against t. Pick one with the name at the top of a graph.</span>';
  const nm = vlCount() && VL.tracks.length > 1 ? ` (object ${esc(VL.tracks[VL.cur].name)})` : '';
  return `<div class="vl-mod">${axs.map(ax => { const q = VL.model[ax] || (VL.model[ax] = vlModelStart(ax, D)), v = ax === 'x' ? 'v<sub>x</sub>' : 'v<sub>y</sub>', a = ax === 'x' ? 'a<sub>x</sub>' : 'a<sub>y</sub>', inp = (k, lab, un, ph) => `<label class="vl-mf">${lab} = <input class="vl-inp vl-n" type="number" step="any" data-mod="${ax}:${k}" value="${+q[k] || 0}"${ph ? ` title="${ph}"` : ''}> <span>${un}</span></label>`;
    return `<div class="vl-mrow"><b class="vl-mx">Model ${ax}${nm}</b>${inp('p0', `${ax}<sub>0</sub>`, u, 'Where it starts, at its first mark')}${inp('v0', `${v}<sub>0</sub>`, u + '/s', 'How fast it starts')}${inp('a', a, u + '/s²', ax === 'y' ? 'Falling freely? Try −9.8' : 'Steady speed? Leave it at 0')}<button type="button" class="vl-b vl-q" data-vl="mod-reset" data-k="${ax}" title="Start position and velocity from the first marks, and a = 0">Start from my data</button></div>`; }).join('')}
    <span class="vl-sm">${axs.includes('y') && u === 'm' ? 'Something falling freely has a<sub>y</sub> = −9.8 m/s². ' : ''}The pink line is the model. Change the numbers until it runs through the dots.</span></div>`; }
// Delete on a picked graph point: remove that frame's mark for its object, so the point leaves every graph and the video.
// The pick moves on to the next point (so a run of bad points goes with a few presses), and Ctrl+Z brings it back.
function vlGraphDel(g, s, j){ const S = g.s && g.s.series[s]; if (!S || S.ti == null || !S.fr) return; const T = VL.tracks[S.ti], f = S.fr[j]; if (!T || !T.pts[f]) return;
  const all = Object.keys(T.pts).map(Number).sort((a, b) => a - b), k = all.indexOf(f), nx = all[k + 1] != null ? all[k + 1] : all[k - 1];
  const tf = vlT(f - vlF0()); vlSnap(); delete T.pts[f]; VL.lastMk = null; VL.hovMk = null; VL.hovBack = null; VL.cur = S.ti; vlPaint(); vlRes();
  VL.graphs.forEach(o => { const q = o.s && o.s.series.find(x => x.ti === S.ti); if (!q) return; const si = o.s.series.indexOf(q); let i = nx != null ? q.fr.indexOf(nx) : -1; if (i < 0 && q.fr.length) i = Math.min(j, q.fr.length - 1); o.pick = i >= 0 ? {s:si, i} : null; o.draw(); });
  if (nx != null) vlGo(nx); g.cv.focus(); vlToast(`Removed the mark at t = ${vgSig(tf, 3)} s. Ctrl+Z brings it back.`); }
function vlGraphHover(g, h){ if (!VL.v || !VL.n || VL.busy || VL.auto || !VL.v.paused) return; const S = h && g.s && g.s.series[h.s];
  if (S && S.fr && S.fr[h.i] != null){ if (VL.hovBack == null) VL.hovBack = VL.f; vlGo(S.fr[h.i]); }
  else if (!h && VL.hovBack != null){ const f = VL.hovBack; VL.hovBack = null; vlGo(f); } }
// what a graph says, in words a student who is new to graphs can follow: the shape (steady, curving, a peak), what that
// means for the motion, and one number. Worked out from straight-line and curve fits; no AI.
function vlDescribe(key, S){
  const A = S.series && S.series[Math.min(VL.cur, S.series.length - 1)]; if (!A || S.xl !== 't') return '';
  let ix = A.xs.map((x, i) => i).filter(i => isFinite(A.ys[i])); if (ix.length < 4) return '';
  const u = S.yu, m = u === 'm' || u === 'm/s' || u === 'm/s²', n2 = v => vgSig(v, 2);
  const kind = /^(x|y)$/.test(key) ? 'pos' : /^(vx|vy)$/.test(key) ? 'vel' : /^(ax|ay)$/.test(key) ? 'acc' : key === 'speed' ? 'spd' : ''; if (!kind) return '';
  // bounces split the data: say where, then describe the longest piece on its own (one curve can't describe a bounce)
  let pre = ''; const H = A.hits || [];
  if (H.length && A.pc){ const w = (A.hitW && A.hitW[0]) || 'bounce', cnt = {}; ix.forEach(i => { cnt[A.pc[i]] = (cnt[A.pc[i]] || 0) + 1; }); const big = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    pre = `${H.length === 1 ? `It ${w === 'bounce' ? 'bounces' : 'hits something'} at t = ${n2(H[0])} s` : `${H.length} ${w}s, at t = ${H.map(n2).join(', ')} s`}. `;
    if (kind !== 'acc'){ const k2 = ix.filter(i => A.pc[i] === big); if (k2.length >= 4){ ix = k2; const nm = A.parts && A.parts[big]; if (nm) pre += `${nm}: `; } } }
  const t = ix.map(i => A.xs[i]), y = ix.map(i => A.ys[i]);
  const said = vlDescribe1(kind, key, t, y, u, m, n2); return pre ? pre + said.charAt(0).toLowerCase() + said.slice(1) : said; }
function vlDescribe1(kind, key, t, y, u, m, n2){
  const ax = key.slice(-1), pos = ax === 'x' ? 'right' : 'up', neg = ax === 'x' ? 'left' : 'down', way = ax === 'x' ? 'sideways' : 'up or down';
  const lo = Math.min(...y), hi = Math.max(...y), rng = hi - lo, mean = y.reduce((a, b) => a + b, 0) / y.length, T = t[t.length - 1] - t[0] || 1;
  const L = vgFit(t, y, 'lin'), Q = vgFit(t, y, 'quad'), still = kind === 'pos' ? rng < (m ? 0.02 : 6) : rng < (m ? 0.15 : 40) && Math.abs(mean) < (m ? 0.15 : 40);
  const dw = v => ax === 'x' ? (v > 0 ? 'to the right' : 'to the left') : (v > 0 ? 'upward' : 'downward');
  if (kind === 'acc') return `Around ${n2(mean)} ${u}${Math.abs(mean) > (m ? 0.5 : 100) ? `: it accelerates ${dw(mean)}${ax === 'y' && m && Math.abs(mean + 9.8) < 1.5 ? ', close to free fall (−9.8 m/s²)' : ''}` : ': hardly any acceleration'}. The dots jump because small marking errors grow here; look at the middle of them.`;
  if (still) return `Flat near ${n2(mean)} ${u}: it hardly moves ${way}.`;
  const curved = Q && L && Q.r2 - L.r2 > 0.02 && L.r2 < 0.985;
  if (kind === 'pos'){
    if (!curved){ const v = L.c[0]; return `Straight line: it moves ${v > 0 ? pos : neg} at a steady ${n2(Math.abs(v))} ${u}/s. Steeper means faster.`; }
    const tv = -Q.c[1] / (2 * Q.c[0]), inside = tv > t[0] + 0.1 * T && tv < t[t.length - 1] - 0.1 * T;
    if (inside) return Q.c[0] < 0 ? `Up to its ${ax === 'y' ? 'highest' : 'farthest'}, ${n2(hi)} ${u} at t = ${n2(tv)} s, then back. Flat at the top means stopped for an instant.${ax === 'y' ? ' (Height against time, not the path.)' : ''}` : `Down to its lowest, ${n2(lo)} ${u} at t = ${n2(tv)} s, then back. Flat at the bottom means stopped for an instant.`;
    const s0 = Math.abs(Q.c[1] + 2 * Q.c[0] * t[0]), s1 = Math.abs(Q.c[1] + 2 * Q.c[0] * t[t.length - 1]), dir = y[y.length - 1] > y[0] ? pos : neg;
    return `Curve getting ${s1 > s0 ? 'steeper' : 'flatter'}: it moves ${dir} and ${s1 > s0 ? 'speeds up' : 'slows down'}. Steeper means faster.`; }
  const a = L.c[0], flat = Math.abs(a) * T < Math.max(rng * 0.3, m ? 0.2 : 50);
  if (flat) return `Level at about ${n2(mean)} ${u}: steady ${kind === 'spd' ? 'speed' : `motion ${mean > 0 ? pos : neg}`}, no acceleration.`;
  const t0 = -L.c[1] / a, cross = kind === 'vel' && t0 > t[0] && t0 < t[t.length - 1];
  return `${a > 0 ? 'Rises' : 'Falls'} by about ${n2(Math.abs(a))} ${u} each second: that is the acceleration${kind === 'vel' ? ` (${n2(a)} ${m ? 'm/s²' : u + '/s'})` : ''}.${cross ? ` At 0 (t = ${n2(t0)} s) it stops for an instant${ax === 'y' ? ': the top' : ''}.` : ''}`;
}
// lay the graphs out to fit the space: the number of columns that gives each graph the most room to read
// (a plot wants to be about 1.5 times as wide as tall). If even that is too short, the panel scrolls.
function vlGridFit(){
  const box = vlQ('#vl-graphs'); if (!box || !VL.graphs || !VL.graphs.length || !box.clientWidth) return;
  const W = box.clientWidth - 20, H = box.clientHeight - 10, gap = 8, n = VL.focus != null ? 1 : VL.graphs.length; let best = null;
  for (let c = 1; c <= n; c++){ const r = Math.ceil(n / c), cw = (W - gap * (c - 1)) / c, ch = (H - gap * (r - 1)) / r, sc = Math.min((cw - 70) / 1.5, ch - 90); if (cw < 240 && c > 1) break; if (!best || sc > best.sc + 6) best = {c, r, sc}; }
  const k = `${best.c}/${best.r}/${n}`; if (box.dataset.grid === k) return; box.dataset.grid = k;
  box.style.gridTemplateColumns = `repeat(${best.c},minmax(0,1fr))`; box.style.gridTemplateRows = `repeat(${best.r},minmax(190px,1fr))`;
  const left = n % best.c; VL.graphs.forEach((g, i) => { g.slot.style.gridColumn = left && VL.focus == null && i === n - 1 ? `span ${best.c - left + 1}` : ''; });
}
// settings for one graph, in a panel under its ⚙
function vlGsetHTML(i){ const G = VL.g[i], g = VL.graphs[i], V = g && g.view, n3 = v => isFinite(v) ? +vgSig(v, 3).replace('−', '-') : '';
  const seg = (lab, p, cur, opts) => `<div class="vl-gsr"><span class="vl-gsl">${lab}</span><div class="vl-seg" role="group" aria-label="${lab}">${opts.map(([k, l]) => `<button type="button" data-p="${p}:${k}" aria-pressed="${cur === k}">${l}</button>`).join('')}</div></div>`;
  const rng = (lab, p, R, lo, hi, zero) => `${seg(lab, p, R.m, [['auto', 'Fit the data'], ...(zero ? [['zero', 'Include 0']] : []), ['fix', 'Set']])}${R.m === 'fix' ? `<div class="vl-gsr vl-gsi"><label>From <input class="vl-inp vl-n" type="number" step="any" data-in="${p}lo" value="${isFinite(R.lo) ? R.lo : n3(lo)}"></label><label>to <input class="vl-inp vl-n" type="number" step="any" data-in="${p}hi" value="${isFinite(R.hi) ? R.hi : n3(hi)}"></label></div>` : ''}`;
  const path = G.key === 'path';
  return `<div class="vl-gset"><div class="vl-gsh"><b>Graph settings</b><span class="vl-sp"></span><button type="button" class="vl-b vl-q" data-p="reset">Reset</button></div>
    <label class="vl-gsr"><span class="vl-gsl">Title</span><input class="vl-inp" data-in="title" maxlength="60" placeholder="${path ? 'y against x (the path)' : `${VL_KEYS[G.key][0].replace('_', '')} against t`}" value="${esc(G.title || '')}"></label>
    ${seg('Show', 'st', G.style, [['dots', 'Dots'], ['line', 'Line'], ['both', 'Both']])}
    ${seg('Gridlines', 'gr', G.grid, [['none', 'None'], ['major', 'Lines'], ['fine', 'Graph paper']])}
    ${rng(path ? 'Across (x)' : 'Time axis', 'xr', G.xr, V && V.x0, V && V.x1, path)}
    ${rng(path ? 'Up (y)' : 'Vertical axis', 'yr', G.yr, V && V.y0, V && V.y1, true)}
    ${path ? `<label class="vl-tg"><input type="checkbox" data-in="equal"${G.equal !== false ? ' checked' : ''}> Same scale both ways (the path keeps its true shape)</label>` : ''}
    <label class="vl-tg"><input type="checkbox" data-in="eq"${G.eq !== false ? ' checked' : ''}> Show fit, slope and area results on the graph</label>
    <p class="vl-sm">Results on the graph also show in its downloaded picture.</p></div>`; }
function vlGset(b){ const i = +b.dataset.i, G = VL.g[i]; const redraw = pop => { vlGraphs(); pop.innerHTML = vlGsetHTML(i); };
  vlPop(b, vlGsetHTML(i), (v, btn, pop) => { const [k, x] = v.split(':');
    if (k === 'reset') Object.assign(G, vlGOpt(G.key)); else if (k === 'st') G.style = x; else if (k === 'gr') G.grid = x;
    else if (k === 'xr' || k === 'yr'){ const V = VL.graphs[i] && VL.graphs[i].view; G[k] = {m:x}; if (x === 'fix' && V){ G[k].lo = +vgSig(k === 'xr' ? V.x0 : V.y0, 3).replace('−', '-'); G[k].hi = +vgSig(k === 'xr' ? V.x1 : V.y1, 3).replace('−', '-'); } }
    redraw(pop); return true; });
  const pop = VL.pop; if (!pop) return;
  pop.addEventListener('change', e => { const t = e.target.closest('[data-in]'); if (!t) return; const k = t.dataset.in;
    if (k === 'title') G.title = t.value.trim(); else if (k === 'eq' || k === 'equal') G[k] = t.checked;
    else { const R = G[k.slice(0, 2)], lo = k.endsWith('lo'), v = parseFloat(t.value); if (isFinite(v)) R[lo ? 'lo' : 'hi'] = v; if (!(R.hi > R.lo)) return; }
    vlGraphs(); });
}
// options for every graph: smoothing, linked time axes, each object's color and mass
function vlGoptsHTML(){
  return `<div class="vl-gset"><b>Graph options</b>
    <div class="vl-gsr vl-gsc"><span class="vl-gsl">Velocity and acceleration from</span><div class="vl-seg" role="group">${[[0, 'Neighbors'], [2, '5 points'], [4, '9 points']].map(([k, l]) => `<button type="button" data-p="sm:${k}" aria-pressed="${VL.smooth === k}">${l}</button>`).join('')}</div>
      <span class="vl-sm">${VL.smooth ? `Each value comes from a curve through ${VL.smooth * 2 + 1} points around it. Smoother, but the first and last ${VL.smooth} points get none.` : 'Each value uses only the points just before and after it, so you can check it by hand. Shaky marks make jumpy graphs: try 5 points.'}</span></div>
    <label class="vl-tg"><input type="checkbox" data-in="link"${VL.link ? ' checked' : ''}> Line up time axes (zoom one, zoom all)</label>
    <div class="vl-gsc"><span class="vl-gsl">Objects</span>${VL.tracks.map((T, i) => `<div class="vl-gobj"><b>${esc(T.name)}</b><div class="vl-sws" role="group" aria-label="Color for object ${esc(T.name)}">${VL_SWATCH.map(c => `<button type="button" class="vl-sw" data-p="col:${i}:${c}" style="background:${c}" aria-pressed="${T.color === c}" aria-label="Color ${c}"></button>`).join('')}</div>
      <label class="vl-sm vl-row">Mass <input class="vl-inp vl-n" type="number" min="0" step="any" data-in="m${i}" value="${T.m > 0 ? T.m : ''}" placeholder="kg"> kg</label></div>`).join('')}
      <span class="vl-sm">The mass is only for energy and momentum graphs. Potential energy uses g = 9.8 m/s² and is zero at the origin.</span></div></div>`; }
function vlGopts(b){ vlPop(b, vlGoptsHTML(), (v, btn, pop) => { const q = v.split(':');
    if (q[0] === 'sm') VL.smooth = +q[1]; else if (q[0] === 'col'){ vlSnap(); VL.tracks[+q[1]].color = q[2]; vlPaint(); vlSteps(); }
    vlGraphs(); if (VL.tab === 'table') vlTable(); pop.innerHTML = vlGoptsHTML(); return true; });
  const pop = VL.pop; if (!pop) return;
  pop.addEventListener('change', e => { const t = e.target.closest('[data-in]'); if (!t) return; const k = t.dataset.in;
    if (k === 'link') VL.link = t.checked; else if (k[0] === 'm'){ const T = VL.tracks[+k.slice(1)], v = parseFloat(t.value); if (T){ vlSnap(); T.m = v > 0 ? v : 0; } }
    vlGraphs(); });
}
function vlTable(){
  const box = vlQ('#vl-p-table'); if (!box) return; const D = vlData().filter(d => d.fr.length), u = vlU(), v = u + '/s', a = u + '/s²';
  if (!D.length){ box.innerHTML = `<p class="vl-sm vl-pad">${VL.W ? 'Marks show up here as you click.' : 'Open a video to start.'}</p>`; return; }
  const m = u === 'm', n2 = (x, d) => vlFix(x, m ? d : 1); // meters: mm for positions, 0.01 for rates
  box.innerHTML = `<div class="vl-tbar"><button type="button" class="vl-b" data-vl="copy">Copy table</button><button type="button" class="vl-b" data-vl="csv">Download CSV</button><span class="vl-sp"></span><span class="vl-sm">${VL.smooth ? `Velocity and acceleration come from a curve through ${VL.smooth * 2 + 1} points around each one (Graph options).` : 'Velocity and acceleration use the points before and after each one.'}</span></div>`
    + D.map(d => `${D.length > 1 ? `<h4 class="vl-th"><i style="background:${d.T.color}"></i>Object ${esc(d.T.name)}</h4>` : ''}<div class="vl-tw"><table class="vl-tab"><thead><tr><th scope="col">t (s)</th><th scope="col">x (${u})</th><th scope="col">y (${u})</th><th scope="col">v<sub>x</sub> (${v})</th><th scope="col">v<sub>y</sub> (${v})</th><th scope="col">a<sub>x</sub> (${a})</th><th scope="col">a<sub>y</sub> (${a})</th><th scope="col"><span class="vl-vh">Remove</span></th></tr></thead><tbody>${d.fr.map((f, i) => `<tr data-vl="row" data-f="${f}"${f === VL.f ? ' class="on"' : ''}><td>${vgNum(d.t[i], 3)}</td><td>${n2(d.x[i], 3)}</td><td>${n2(d.y[i], 3)}</td><td>${n2(d.vx[i], 2)}</td><td>${n2(d.vy[i], 2)}</td><td>${n2(d.ax[i], 2)}</td><td>${n2(d.ay[i], 2)}</td><td class="vl-rd"><button type="button" class="vl-x" data-vl="row-del" data-ti="${VL.tracks.indexOf(d.T)}" data-f="${f}" aria-label="Remove the mark at ${vgNum(d.t[i], 3)} s" title="Remove this mark">✕</button></td></tr>`).join('')}</tbody></table></div>`).join('');
}
function vlTSV(sep){ const D = vlData().filter(d => d.fr.length), u = vlU(); const rows = [];
  D.forEach(d => { if (D.length > 1) rows.push(`Object ${d.T.name}`); rows.push(['t (s)', `x (${u})`, `y (${u})`, `vx (${u}/s)`, `vy (${u}/s)`, `ax (${u}/s^2)`, `ay (${u}/s^2)`].join(sep));
    d.fr.forEach((f, i) => rows.push([d.t[i].toFixed(4), d.x[i].toFixed(5), d.y[i].toFixed(5), d.vx[i].toFixed(5), d.vy[i].toFixed(5), d.ax[i].toFixed(5), d.ay[i].toFixed(5)].join(sep))); });
  return rows.join('\n'); }
function vlLensPane(){
  const box = vlQ('#vl-p-lens'); if (!box) return; const L = VL.lens, saved = vlLensSaved(), lines = VL.lines.filter(x => x.length).length;
  box.innerHTML = `<div class="vl-pad vl-lens">
    <h3 class="vl-h3">Which lens filmed it?</h3><div class="vl-seg vl-wrap" role="group" aria-label="Lens">${Object.keys(VL_LENS).map(k => `<button type="button" data-vl="lensid" data-k="${k}" aria-pressed="${L.id === k}">${VL_LENS[k][0]}</button>`).join('')}</div>
    <p class="vl-sm">${VL_LENS[L.id][1]}</p>
    <div class="vl-card"><div class="vl-ch"><b>Straight-line fix</b><span class="vl-sp"></span>${VL.mode === 'line' ? `<button type="button" class="vl-b" data-vl="line-new"${VL.lines.length && VL.lines[VL.lines.length - 1].length >= 3 ? '' : ' disabled'}>Next line</button><button type="button" class="vl-b vl-pri" data-vl="line-done">Done</button>` : `<button type="button" class="vl-b vl-pri" data-vl="line-go">${lines ? 'Add points' : 'Start'}</button>`}</div>
      <p class="vl-sm">Find an edge that is straight in real life, near the side, top or bottom of the picture (not through the middle): a door frame, a tile line, a meter stick. Click 4 or more points along it. Two or more lines, far apart, also fix the outer edges.</p>
      ${VL.lensMsg ? `<p class="vl-ok">${esc(VL.lensMsg)}</p>` : ''}${lines ? `<p class="vl-sm">${lines} line${lines === 1 ? '' : 's'} · ${VL.lines.reduce((a, x) => a + x.length, 0)} points <button type="button" class="vl-b vl-q" data-vl="line-clear">Clear lines</button></p>` : ''}</div>
    <div class="vl-card"><div class="vl-ch"><b>Bend</b><span class="vl-sp"></span><span class="vl-num">k<sub>1</sub> = ${vgNum(L.k1, 3)}</span></div>
      <input type="range" class="vl-rng" data-vl-k="k1" min="-0.5" max="0.3" step="0.002" value="${L.k1}" aria-label="Lens bend, k1"><div class="vl-rl"><span>Barrel (wide lens)</span><span>None</span><span>Pincushion</span></div>
      <details${L.k2 ? ' open' : ''}><summary class="vl-sm">Edges (k<sub>2</sub> = ${vgNum(L.k2, 3)})</summary><input type="range" class="vl-rng" data-vl-k="k2" min="-0.3" max="0.3" step="0.002" value="${L.k2}" aria-label="Lens bend at the edges, k2"></details></div>
    <div class="vl-card"><label class="vl-tg"><input type="checkbox" data-vl-c="corr"${VL.corr ? ' checked' : ''}${VL.gl ? '' : ' disabled'}> Show the corrected video${VL.gl ? '' : ' (this device can’t)'}</label><label class="vl-tg"><input type="checkbox" data-vl-c="grid"${VL.grid ? ' checked' : ''}> Show a grid of real-world straight lines</label>
      <p class="vl-sm">Marks are always corrected before they become meters, whether or not the corrected video shows. Changing the fix updates every number.</p></div>
    <div class="vl-card"><div class="vl-ch"><b>My lenses</b><span class="vl-sp"></span><button type="button" class="vl-b" data-vl="lens-save"${L.k1 || L.k2 ? '' : ' disabled'}>Save this fix…</button><button type="button" class="vl-b" data-vl="lens-reset"${L.k1 || L.k2 ? '' : ' disabled'}>No fix</button></div>
      ${saved.length ? `<div class="vl-seg vl-wrap">${saved.map((s, i) => `<button type="button" data-vl="lens-use" data-i="${i}" title="k1 = ${s.k1}, k2 = ${s.k2}">${esc(s.name)}</button>`).join('')}</div>` : '<p class="vl-sm">Film a printed checkerboard or a tiled wall once with each phone lens, fix it here, and save it. It stays on this device for the next video from the same lens.</p>'}</div>
  </div>`;
  box.querySelectorAll('[data-vl-k]').forEach(r => { r.addEventListener('pointerdown', () => vlSnap(), {once:true}); r.addEventListener('input', () => { VL.lens[r.dataset.vlK] = +r.value; VL.lensMsg = ''; const s = r.closest('.vl-card').querySelector('.vl-num'); if (s && r.dataset.vlK === 'k1') s.innerHTML = `k<sub>1</sub> = ${vgNum(+r.value, 3)}`; vlRender(); vlPaint(); }); r.addEventListener('change', () => { vlLensPane(); vlSteps(); }); });
  box.querySelectorAll('[data-vl-c]').forEach(c => c.addEventListener('change', () => { VL[c.dataset.vlC] = c.checked; vlRender(); vlPaint(); }));
}
function vlLensSaved(){ try { return JSON.parse(localStorage.getItem('vl-lenses') || '[]'); } catch (e){ return []; } }

/* ---------- actions ---------- */
async function vlAct(e){
  const b = e.target.closest('[data-vl]'); if (!b || !VL.el.contains(b) || b.disabled) return; const a = b.dataset.vl;
  if (a === 'close') vlClose(); else if (a === 'step') vlGo(VL.f + +b.dataset.d); else if (a === 'play' || a === 'watch') vlPlay();
  else if (a === 'sample') vlSample();
  else if (a.startsWith('q-')) vlqAct(a, b);
  else if (a === 'vzoom'){ if (b.dataset.k === 'fit'){ if (VL.zm.s > 1){ VL.zm = {s:1, x:0, y:0}; vlZoom(1); } else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else { VL.bigPrev = VL.view; VL.view = 'video'; vlLayout(); (VL.el.requestFullscreen ? VL.el.requestFullscreen() : Promise.reject()).catch(() => vlToast('Full screen isn’t available here, so the video now has the whole window. Press Both to see the graphs again.')); } } else vlZoomStep(b.dataset.k === 'in' ? 1.5 : 1 / 1.5); }
  else if (a === 'view'){ VL.view = b.dataset.v; vlLayout(); }
  else if (a === 'fs'){ if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else (VL.el.requestFullscreen ? VL.el.requestFullscreen() : Promise.reject()).catch(() => vlToast('Full screen isn’t available here.')); }
  else if (a === 'tab'){ VL.tab = b.dataset.t; if (VL.tab !== 'lens' && VL.mode === 'line') vlLineDone(); vlLayout(); }
  else if (a === 'mode'){ const m = b.dataset.m; if (m === 'lens'){ VL.tab = 'lens'; vlLayout(); return; } if (!VL.W) return; VL.mode = m; VL.tmp = []; if (m === 'track' && VL.tab === 'lens') VL.tab = 'graph'; vlLayout(); }
  else if (a === 'obj'){ VL.cur = +b.dataset.i; vlPaint(); vlRes(); }
  else if (a === 'obj-add') vlObjAdd();
  else if (a === 'del') vlDelMark();
  else if (a === 'undo' || a === 'redo'){ VL.lastMk = null; VL.hovMk = null; if (a === 'undo') vlRestore(VL.hist, VL.redo); else vlRestore(VL.redo, VL.hist); }
  else if (a === 'jump-go') vlGo(+b.dataset.f);
  else if (a === 'jump-del'){ const f = +b.dataset.f, T = VL.tracks[VL.cur]; if (T.pts[f]){ vlSnap(); delete T.pts[f]; vlGo(f); vlPaint(); vlRes(); vlToast('Removed it. Click the object to mark this frame again.'); } }
  else if (a === 'row-del'){ const T = VL.tracks[+b.dataset.ti], f = +b.dataset.f; if (T && T.pts[f]){ vlSnap(); delete T.pts[f]; vlPaint(); vlRes(); } }
  else if (a === 'auto') vlAuto();
  else if (a === 'go-step'){ const k = +b.dataset.k; if (k === 1){ VL.mode = 'scale'; VL.doneMark = false; } else if (!VL.scale){ vlToast('Set the scale first: click both ends of the meter stick.'); return; } else if (k === 2){ VL.mode = 'track'; VL.doneMark = false; } else { if (vlCount() < 2){ vlToast('Mark the object in two or more frames first.'); return; } if (!VL.doneMark && await vlqPreGate()) return; VL.mode = 'track'; VL.doneMark = true; VL.tab = 'graph'; if (VL.view === 'split' && window.innerWidth < 1600 && !VL.bigOnce){ VL.bigOnce = true; VL.view = 'graph'; } } /* on a laptop screen the graphs get the room (once; the guide offers the video back) */ VL.tmp = []; vlLayout(); }
  else if (a === 'stray-del'){ const sv = vlStrays(); if (sv.length){ vlSnap(); sv.forEach(x => { delete VL.tracks[x.ti].pts[x.f]; }); vlPaint(); vlRes(); vlLayout(); vlToast(`Removed ${sv.length} stray mark${sv.length === 1 ? '' : 's'}. Ctrl+Z brings ${sv.length === 1 ? 'it' : 'them'} back.`); } }
  else if (a === 'stray-go'){ const sv = vlStrays(); if (sv.length){ VL.cur = sv[0].ti; vlGo(sv[0].f); vlLayout(); } }
  else if (a === 'unsure-go'){ const un = vlUnsure(VL.cur); if (un.length){ vlGo(un.find(f => f > VL.f) ?? un[0]); } }
  else if (a === 'auto-undo'){ const L = VL.lastAuto; if (L){ vlSnap(); L.fr.forEach(f => { delete VL.tracks[L.ti].pts[f]; }); VL.lastAuto = null; const left = Object.keys(VL.tracks[L.ti].pts).map(Number).sort((x, y) => x - y); if (left.length) vlGo(left[left.length - 1]); vlPaint(); vlRes(); vlLayout(); vlToast('Removed the computer’s marks.'); } }
  else if (a === 'axes-reset'){ vlSnap(); VL.axes.o = null; vlPaint(); vlRes(); }
  else if (a === 'adjust') vlPop(b, `<div class="vl-menu" role="menu"><button type="button" role="menuitem" data-p="axes"${VL.W ? '' : ' disabled'}>Move the origin or tilt the axes</button><button type="button" role="menuitem" data-p="lens">Fix wide-lens bend</button><button type="button" role="menuitem" data-p="scale"${VL.scale ? '' : ' disabled'}>Change the scale</button><hr><button type="button" role="menuitem" data-p="size">Object size for following: ${VL.rad * 2} px</button>${VL.noFollow ? '' : `<button type="button" role="menuitemcheckbox" aria-checked="${!VL.snapOff}" data-p="snap">Snap clicks to the same spot on the object</button>`}${VL.tracks.length < 4 ? '<button type="button" role="menuitem" data-p="obj">Mark another object (for a collision)</button>' : ''}<hr><button type="button" role="menuitem" data-p="clear"${vlCount() ? '' : ' disabled'}>Clear all marks…</button></div>`,
      k => { if (k === 'axes'){ VL.mode = 'axes'; VL.tmp = []; vlLayout(); } else if (k === 'lens'){ VL.tab = 'lens'; vlLayout(); } else if (k === 'scale'){ VL.mode = 'scale'; VL.tmp = []; vlLayout(); } else if (k === 'obj') vlObjAdd(); else if (k === 'clear') vlClearAll(); else if (k === 'snap'){ VL.snapOff = !VL.snapOff; VL.snapC = null; vlToast(VL.snapOff ? 'Snapping is off: marks go exactly where you click.' : 'Snapping is on: clicks move to the same spot on the object as its first mark.'); } else if (k === 'size') setTimeout(() => vlSizePop(vlQ('[data-vl="adjust"]')), 0); });
  else if (a === 'size') vlSizePop(b);
  else if (a === 'tilt'){ vlSnap(); VL.axes.ang += +b.dataset.d * Math.PI / 180; vlPaint(); vlRes(); }
  else if (a === 'tilt0'){ vlSnap(); VL.axes.ang = 0; vlPaint(); vlRes(); }
  else if (a === 'scale-len'){ VL.tmp = [VL.scale.a, VL.scale.b]; vlScaleLen(); }
  else if (a === 'fps') vlPop(b, `<div class="vl-menu vl-fpsm"><p class="vl-sm">Filmed at (frames per second)</p><div class="vl-seg vl-wrap">${[24, 25, 30, 60, 120, 240].map(r => `<button type="button" data-p="${r}" aria-pressed="${VL.fps === r}">${r}</button>`).join('')}</div>
      <label class="vl-sm vl-row">Other <input class="vl-inp vl-n" type="number" min="1" max="2000" step="any" value="${VL.fps}" id="vl-fpsin"><button type="button" class="vl-b" data-p="in">Set</button></label>
      <p class="vl-sm">${VL.fpsGuess ? `The file plays at ${vgNum(VL.fpsGuess, VL.fpsGuess % 1 ? 2 : 0)} fps.` : 'This browser couldn’t read the file’s frame rate; 30 is a guess.'} A slow-motion clip was filmed faster than it plays (often 120 or 240). Pick the rate it was filmed at, or times come out too long.</p>
      <p class="vl-sm vl-fph">After each mark, step forward</p><div class="vl-seg vl-wrap">${[1, 2, 3, 5, 10].map(r => `<button type="button" data-p="e${r}" aria-pressed="${VL.every === r}">${r === 1 ? 'Every frame' : r}</button>`).join('')}</div></div>`,
      (v, btn, pop) => { if (v[0] === 'e'){ VL.every = +v.slice(1); vlCtl(); return false; } const r = v === 'in' ? +pop.querySelector('#vl-fpsin').value : +v; if (!(r > 0)) return true; vlSnap(); VL.fps = r; vlCtl(); vlRes(); return false; })
  else if (a === 'tool'){ VL.graphs.forEach(g => { g.tool = b.dataset.k; g.hov = null; }); vlGraphs(); }
  else if (a === 'mod-reset'){ VL.model[b.dataset.k] = vlModelStart(b.dataset.k, vlData()); vlGraphs(); }
  else if (a === 'vec'){ const it = (k, t) => `<button type="button" role="menuitemradio" data-p="${k}" aria-checked="${(VL.vec || '') === k}">${(VL.vec || '') === k ? '✓ ' : ''}${t}</button>`;
    vlPop(b, `<div class="vl-menu" role="menu"><p class="vl-sm">Arrows on the video</p>${it('', 'No arrows')}${it('v', 'Velocity')}${it('va', 'Velocity and acceleration')}<hr><button type="button" role="menuitemcheckbox" data-p="all" aria-checked="${!!VL.vecAll}">${VL.vecAll ? '✓ ' : ''}Along the whole path</button><p class="vl-sm">One scale for the whole video: a longer arrow means a bigger value. The key in the corner shows the scale.</p></div>`,
      k => { if (k === 'all') VL.vecAll = !VL.vecAll; else VL.vec = k; vlPaint(); return false; }); }
  else if (a === 'strobe') vlStrobeShow();
  else if (a === 'report') vlReport();
  else if (a === 'fitt'){ VL.graphs.forEach(g => { g.fitType = b.dataset.k; }); vlGraphs(); }
  else if (a === 'gn'){ VL.gn = +b.dataset.k; VL.focus = null; vlGraphs(); }
  else if (a === 'gset') vlGset(b);
  else if (a === 'gopts') vlGopts(b);
  else if (a === 'gfocus'){ const i = +b.dataset.i; VL.focus = VL.focus === i ? null : i; vlGraphs(); }
  else if (a === 'zoom'){ const g = VL.graphs[+b.dataset.i]; if (g){ if (b.dataset.k === 'fit') g.fitAll(); else g.zoom(b.dataset.k === 'in' ? 0.8 : 1.25); } }
  else if (a === 'gvar'){ const i = +b.dataset.i; vlPop(b, `<div class="vl-menu vl-qm" role="menu">${VL_QMENU.map(([h, L]) => `<div class="vl-mh">${h}</div>${L.map(([k, l]) => `<button type="button" role="menuitemradio" aria-checked="${VL.g[i].key === k}" data-p="${k}">${l}</button>`).join('')}`).join('')}</div>`, k => { VL.g[i].key = k; VL.g[i].xr = {m:'auto'}; VL.g[i].yr = {m:'auto'}; VL.gUser = true; vlGraphs(); }); }
  else if (a === 'gpng'){ const i = +b.dataset.i, g = VL.graphs[i]; if (g && g.s){ const G = VL.g[i], t = G.title || (G.key === 'path' ? 'y against x' : `${VL_KEYS[G.key][0].replace('_', '')} against t`); g.png(t).then(bl => vlSave(`video-lab-${(G.title || g.s.key).replace(/[^\w-]+/g, '-').toLowerCase()}.png`, bl)); } }
  else if (a === 'row') vlGo(+b.dataset.f);
  else if (a === 'copy'){ try { await navigator.clipboard.writeText(vlTSV('\t')); vlToast('Copied. Paste it into a spreadsheet.'); } catch (err){ vlToast('Copy didn’t work here. Use Download CSV.'); } }
  else if (a === 'csv') vlSave('video-lab.csv', vlTSV(','), 'text/csv');
  else if (a === 'lensid'){ VL.lens.id = b.dataset.k; vlLensPane(); }
  else if (a === 'line-go'){ if (!VL.W) return; VL.mode = 'line'; if (!VL.lines.length || VL.lines[VL.lines.length - 1].length >= 3) VL.lines.push([]); vlLensPane(); vlPaint(); }
  else if (a === 'line-new'){ VL.lines.push([]); vlLensPane(); }
  else if (a === 'line-done') vlLineDone();
  else if (a === 'line-clear'){ vlSnap(); VL.lines = []; VL.lensMsg = ''; vlLensPane(); vlPaint(); }
  else if (a === 'lens-reset'){ vlSnap(); VL.lens.k1 = 0; VL.lens.k2 = 0; VL.lensMsg = ''; vlRender(); vlLensPane(); vlPaint(); }
  else if (a === 'lens-use'){ const s = vlLensSaved()[+b.dataset.i]; if (s){ vlSnap(); VL.lens.k1 = s.k1; VL.lens.k2 = s.k2; VL.lensMsg = `Using “${s.name}”.`; vlRender(); vlLensPane(); vlPaint(); } }
  else if (a === 'lens-save'){ const name = await vlAsk('Save this lens fix', `<label class="vl-fl">Name<input class="vl-inp" id="vl-ln" maxlength="40" placeholder="My phone, 0.5× lens"></label><p class="vl-sm">It stays in this browser on this device.</p>`, 'Save', false, {read:f => (f.querySelector('#vl-ln').value || '').trim() || null});
    if (name){ const s = vlLensSaved().filter(x => x.name !== name); s.push({name, k1:VL.lens.k1, k2:VL.lens.k2}); try { localStorage.setItem('vl-lenses', JSON.stringify(s.slice(-12))); vlToast('Saved on this device.'); } catch (err){ vlToast('This browser won’t save it.'); } vlLensPane(); } }
  else if (a === 'file-menu') vlPop(b, `<div class="vl-menu" role="menu"><button type="button" role="menuitem" data-p="save"${vlCount() ? '' : ' disabled'}>Save analysis…</button><button type="button" role="menuitem" data-p="open">Open an analysis…</button><hr><button type="button" role="menuitem" data-p="copy"${vlCount() ? '' : ' disabled'}>Copy table</button><button type="button" role="menuitem" data-p="csv"${vlCount() ? '' : ' disabled'}>Download CSV</button><hr><button type="button" role="menuitem" data-p="strobe"${vlCount() > 1 ? '' : ' disabled'}>Strobe picture…</button><button type="button" role="menuitem" data-p="report"${vlCount() > 1 ? '' : ' disabled'}>Print a lab report…</button><hr><button type="button" role="menuitem" data-p="clear"${vlCount() ? '' : ' disabled'}>Clear all marks</button></div>`, async k => {
      if (k === 'save') vlSaveFile();
      else if (k === 'open'){ const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.addEventListener('change', async () => { const f = i.files && i.files[0]; if (!f) return; try { const o = JSON.parse(await f.text()); if (o.kind !== 'eza-video-lab') throw 0; if (!VL.W){ VL.loadAfter = o; vlToast(`Now open the video: ${o.video || 'the same one'}.`); vlQ('#vl-in').click(); } else vlApplyFile(o); } catch (err){ vlToast('That isn’t a video lab file.'); } }); i.click(); }
      else if (k === 'strobe') vlStrobeShow();
      else if (k === 'report') vlReport();
      else if (k === 'csv') vlSave('video-lab.csv', vlTSV(','), 'text/csv');
      else if (k === 'copy') navigator.clipboard.writeText(vlTSV('\t')).then(() => vlToast('Copied. Paste it into a spreadsheet.'), () => vlToast('Copy didn’t work here. Use Download CSV.'));
      else if (k === 'clear') vlClearAll(); });
  else if (a === 'help') vlPop(b, `<div class="vl-menu vl-help"><b>Film it well</b><ol><li>Use the 1× or 2× lens, not 0.5×. Stand back 3 m or more.</li><li>Hold the phone still and square to the motion (a tripod or a stack of books).</li><li>Put a meter stick in the same plane as the motion: right where the ball falls, as far from the camera as the ball. A stick 10 cm closer, from 3 m away, makes every number about 3% small.</li><li>Use a heavy ball, such as a tennis ball. Air slows a ping-pong ball enough to read about −8.5 m/s².</li><li>Film in bright light at 60 fps or more.</li><li>Keep the motion in the middle of the picture.</li><li>On iPhones, Settings → Camera → Formats → Most Compatible plays on every Chromebook.</li></ol>
      <b>Keys</b><ul><li>← → step a frame (Shift: 10 frames), Space plays</li><li>Ctrl+Z undo, Ctrl+Shift+Z redo, Delete removes this frame’s mark (or the one you just placed)</li><li>Drag a dot to move it; right-click a dot to remove it</li><li>On a graph: ← → move along the points, + − zoom, 0 fits all</li><li>F full screen, Esc closes</li></ul><p class="vl-sm">Velocity is (x after − x before) ÷ (time between them), so you can check any row by hand.</p></div>`, () => false);
}
async function vlClearAll(){ if (await vlAsk('Clear all marks?', '<p>Every object’s marks go, so you can start marking again. Undo brings them back.</p>', 'Clear marks', true)){ vlSnap(); VL.tracks.forEach(T => { T.pts = {}; }); VL.doneMark = false; VL.lastMk = null; VL.lastAuto = null; vlPaint(); vlRes(); vlLayout(); } }
function vlSample(){ VL.v.crossOrigin = 'anonymous'; vlLoad(null, 'media/vl-sample.webm'); VL.v.addEventListener('error', () => { vlQ('#vl-empty').hidden = false; vlToast('The sample video isn’t available here.'); }, {once:true}); }
function vlObjAdd(){ vlSnap(); VL.mode = 'track'; VL.doneMark = false; const i = VL.tracks.length; VL.tracks.push({name:'ABCD'[i], color:VL_COLORS[i], pts:{}}); VL.cur = i; const f0 = vlF0(); if (vlCount()) vlGo(f0); vlPaint(); vlRes(); vlLayout(); vlToast(`Now marking object ${'ABCD'[i]}. Start at the same frame as A.`); }
function vlSizePop(b){ vlPop(b, `<div class="vl-menu" role="menu">${[8, 12, 16, 24, 32, 48].map(r => `<button type="button" role="menuitemradio" aria-checked="${VL.rad === r}" data-p="${r}">${r * 2} px${r === 16 ? ' (most balls)' : ''}</button>`).join('')}</div>`, v => { VL.rad = +v; vlPaint(); }); }
function vlLineDone(){ VL.lines = VL.lines.filter(x => x.length); VL.mode = VL.scale ? 'track' : 'scale'; vlLensPane(); vlPaint(); }
function vlApplyFile(o, msg){ vlSnap(); Object.assign(VL, {tracks:o.tracks || vlFresh().tracks, scale:o.scale || null, axes:o.axes || {o:null, ang:0}, lens:Object.assign({k1:0, k2:0, id:'main'}, o.lens), lines:o.lines || [], fps:+o.fps || VL.fps, every:+o.every || 1, cur:0, mode:o.scale ? 'track' : 'scale'});
  VL.ft = {}; if (o.ft && typeof o.ft === 'object') Object.keys(o.ft).forEach(f => { const v = +o.ft[f]; if (/^\d+$/.test(f) && isFinite(v)) VL.ft[f] = v; });
  const G = o.graphs; if (G && Array.isArray(G.g)){ VL.g = [0, 1, 2, 3].map(i => Object.assign(vlGOpt(['x', 'vx', 'ax', 'y'][i]), G.g[i] || {})); VL.gn = Math.max(1, Math.min(4, +G.gn || 2)); VL.smooth = +G.smooth || 0; VL.link = G.link !== false; VL.gUser = !!G.gUser; }
  VL.model = {}; if (o.model && typeof o.model === 'object') ['x', 'y'].forEach(k => { const q = o.model[k]; if (q && typeof q === 'object') VL.model[k] = {p0:+q.p0 || 0, v0:+q.v0 || 0, a:+q.a || 0}; }); VL.rep = o.rep && typeof o.rep === 'object' ? o.rep : {};
  // guided questions saved with the analysis (files from before them have none: the current set stays)
  const qs = vlqClean(o.qs); if (qs){ VL.qs = qs; const A = o.qa && Array.isArray(o.qa.a) ? o.qa.a : []; VL.qa = {id:qs.id, a:A.slice(0, 30).map(x => ({v:x && typeof x.v === 'string' ? x.v.slice(0, 800) : '', r:x && /^(ok|no|sign)$/.test(x.r) ? x.r : '', n:x && +x.n || 0}))}; }
  if (o.W && (o.W !== VL.W || o.H !== VL.H)) vlToast('This video is a different size from the one the analysis was made with.'); else vlToast(msg || 'Analysis opened.'); vlRender(); vlLayout(); }
function vlKey(e){
  if (!VL.open) return; const t = e.target, typing = t && (/^(INPUT|TEXTAREA)$/.test(t.tagName) && !/^(range|checkbox)$/.test(t.type));
  if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); if (VL.dlg) VL.dlg(); else if (VL.pop) vlPopClose(); else if (VL.auto) VL.auto = false; else if (VL.mode === 'line') vlLineDone(); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else vlClose(); return; }
  if (!VL.dlg && vlqKey(e)) return;
  if (VL.dlg || typing) return;
  const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), inGraph = t && t.closest && t.closest('.vg');
  if (ctrl && k === 'z'){ e.preventDefault(); if (e.shiftKey) vlRestore(VL.redo, VL.hist); else vlRestore(VL.hist, VL.redo); return; }
  if (ctrl && k === 'y'){ e.preventDefault(); vlRestore(VL.redo, VL.hist); return; }
  if (ctrl || e.altKey || inGraph) return;
  // while the button is held down to aim, arrow keys nudge the aim (half a video pixel; with Shift, 3)
  const nk = {ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1]}[e.key], a = VL.aim;
  if (nk && a && a.fine && VL.lp){ e.preventDefault(); const d = e.shiftKey ? 3 : 0.5; a.nud[0] += nk[0] * d; a.nud[1] += nk[1] * d; a.p = [a.p[0] + nk[0] * d, a.p[1] + nk[1] * d]; a.moved = true; VL.lp.A.d = a.p; vlLoupe(VL.lp.A, VL.lp.touch); return; }
  if (e.key === 'ArrowRight' || e.key === '.'){ e.preventDefault(); vlGo(VL.f + (e.shiftKey ? 10 : 1)); }
  else if (e.key === 'ArrowLeft' || e.key === ','){ e.preventDefault(); vlGo(VL.f - (e.shiftKey ? 10 : 1)); }
  else if (e.key === ' ' && !(t && /^(BUTTON|SUMMARY)$/.test(t.tagName))){ e.preventDefault(); vlPlay(); }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && VL.mode === 'track' && !VL.auto){ e.preventDefault(); vlDelMark(); }
  else if ((e.key === '+' || e.key === '=') && VL.W){ e.preventDefault(); vlZoomStep(1.5, true); }
  else if ((e.key === '-' || e.key === '_') && VL.W){ e.preventDefault(); vlZoomStep(1 / 1.5, true); }
  else if (e.key === '0' && VL.W){ e.preventDefault(); VL.zm = {s:1, x:0, y:0}; vlZoom(1); }
  else if (k === 'f' && VL.W){ e.preventDefault(); vlAct({target:vlQ('[data-vl="fs"]')}); }
}
try { if (typeof ACT !== 'undefined') Object.assign(ACT, {'video-lab':() => vlOpen({teacher:true})}); } catch (e){}

const VL_CSS = `
.vl-fph{margin:10px 0 4px!important;font-weight:600}
.vl-seekw{flex:1;min-width:120px;position:relative;display:flex;align-items:center}
.vl-seekw #vl-seek{flex:1;min-width:0}
.vl-ticks{position:absolute;left:10px;right:10px;width:calc(100% - 20px);bottom:1px;height:6px;pointer-events:none}
.vl-edit{display:inline-flex;gap:4px;align-items:center}
.vl-edit:empty{display:none}
.vl-stage.vl-grab{cursor:grab}
.vl-stage.vl-grabbing,.vl-stage.vl-grabbing *{cursor:grabbing}
.vl-x{border:0;background:transparent;color:var(--muted,#5b6474);width:26px;height:26px;border-radius:50%;cursor:pointer;font:inherit;line-height:1}
.vl-x:hover,.vl-x:focus-visible{background:#ffe3e3;color:#c92a2a}
.vl-tab td.vl-rd{padding:0 4px;text-align:center}
.vl-vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.vl-menu .vl-mh{font-size:11.5px;font-weight:650;color:var(--muted,#5b6474);padding:6px 10px 2px}
.vl-menu .vl-mtip{padding:4px 10px 2px;margin:0}

#vl{position:fixed;inset:0;z-index:58;background:var(--bg,#eef0f4);color:var(--ink,#10131a);display:flex;flex-direction:column;font:14px/1.45 Inter,system-ui,-apple-system,sans-serif;--vlr:10px}
#vl *{box-sizing:border-box}#vl sub{font-size:.72em;line-height:0}
.vl-top{display:flex;align-items:center;gap:8px;padding:8px 14px;border-bottom:1px solid var(--line,#dde2ea);background:var(--panel,#fff);min-height:52px}
.vl-top h2{font-size:17px;font-weight:650;margin:0;white-space:nowrap}.vl-file{color:var(--muted,#5b6474);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;max-width:30ch}
.vl-sp{flex:1}
.vl-b{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:34px;padding:5px 12px;border:1px solid var(--line,#dde2ea);background:var(--panel,#fff);color:inherit;border-radius:999px;font:500 13.5px/1.2 inherit;font-family:inherit;cursor:pointer;white-space:nowrap;user-select:none}
.vl-b:hover{background:var(--soft,#eef3ff)}.vl-b:disabled{opacity:.45;cursor:default}.vl-b:focus-visible,#vl button:focus-visible,#vl input:focus-visible,#vl label:focus-within{outline:2px solid var(--brand,#1f4fd8);outline-offset:2px}
.vl-pri{background:var(--brand,#1f4fd8);border-color:var(--brand,#1f4fd8);color:#fff}.vl-pri:hover{background:var(--brand-d,#163aa3)}
.vl-dng{background:#e03131;border-color:#e03131;color:#fff}.vl-dng:hover{background:#c92a2a}
.vl-ic{width:34px;padding:0;font-size:15px}.vl-lg{min-height:44px;padding:8px 18px;font-size:15px}.vl-q{border-color:transparent;background:transparent}
.vl-seg{display:inline-flex;padding:2px;border-radius:999px;background:var(--bg,#eef0f4);border:1px solid var(--line,#dde2ea);gap:2px}
.vl-seg button{border:0;background:transparent;color:inherit;font:500 13px/1 inherit;font-family:inherit;padding:7px 11px;border-radius:999px;cursor:pointer;white-space:nowrap;min-height:30px}
.vl-seg button[aria-pressed="true"]{background:var(--panel,#fff);box-shadow:0 1px 2px rgba(0,0,0,.16);font-weight:600}.vl-seg.vl-wrap{flex-wrap:wrap;border-radius:14px}
.vl-body{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(380px,40%)}
#vl[data-view="video"] .vl-body{grid-template-columns:minmax(0,1fr) 0}#vl[data-view="video"] .vl-right{display:none}
#vl[data-view="graph"] .vl-body{grid-template-columns:minmax(300px,30%) minmax(0,1fr)}
.vl-left{display:flex;flex-direction:column;min-height:0;min-width:0;padding:10px 12px;gap:8px}
.vl-steps{display:grid;gap:8px}
.vl-prog{display:flex;align-items:center;gap:4px;flex-wrap:wrap}.vl-pl{width:14px;height:2px;background:var(--line,#dde2ea);border-radius:2px}
.vl-pill{display:inline-flex;align-items:center;gap:7px;border:1px solid transparent;background:transparent;color:var(--muted,#5b6474);font:600 13.5px inherit;font-family:inherit;padding:4px 10px 4px 4px;border-radius:999px;cursor:pointer}
.vl-pill:hover{background:var(--panel,#fff)}.vl-pill.on{background:var(--panel,#fff);color:var(--ink,#10131a);border-color:var(--brand,#1f4fd8)}.vl-pill.on .vl-stn{background:var(--brand,#1f4fd8);color:#fff}.vl-pill.done .vl-stn{background:#d3f9d8;color:#2b8a3e}
.vl-objs{display:inline-flex;gap:4px;margin-right:4px}
.vl-warn{margin-top:2px;padding:7px 10px;border-radius:8px;background:#fff4e6;color:#7a3b00;font-size:13px;display:grid;gap:6px}.vl-warn .vl-trow{margin:0}
html.dk #vl .vl-warn{background:#3a2410;color:#ffd8a8}
html.dk #vl .vl-coach.vl-cwarn{background:#3a2410;color:#ffd8a8;border-color:#7a4a1a}
.vl-coach.vl-cwarn{background:#fff4e6;border-color:#ffc078;color:#7a3b00}
.vl-coach{min-height:94px;align-content:start;background:var(--panel,#fff);border:1px solid var(--line,#dde2ea);border-radius:var(--vlr);padding:8px 12px;display:grid;gap:3px}.vl-ch1{font-weight:650;font-size:15px}.vl-ch2{font-size:13px;color:var(--muted,#5b6474)}.vl-coach .vl-trow{margin-top:3px}.vl-coach .vl-b{min-height:30px;padding:4px 11px}
@media (max-height:760px){.vl-ch2{font-size:12.5px;line-height:1.35}.vl-left{gap:6px;padding-top:8px}}.vl-strow{display:flex;gap:6px;flex-wrap:wrap}
.vl-stn{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:700;background:var(--bg,#eef0f4);color:var(--muted,#5b6474)}
.vl-trow{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.vl-chip{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:3px 10px;border:1px solid var(--line,#dde2ea);border-radius:999px;background:var(--panel,#fff);color:inherit;font:500 13px inherit;font-family:inherit;cursor:pointer}
.vl-chip i{width:10px;height:10px;border-radius:50%}.vl-chip small{color:var(--muted,#5b6474)}.vl-chip.on{border-color:var(--brand,#1f4fd8);box-shadow:0 0 0 1px var(--brand,#1f4fd8) inset;font-weight:600}
.vl-stage{position:relative;flex:1;min-height:200px;background:#0b0d12;border-radius:12px;overflow:hidden;cursor:crosshair;touch-action:none;user-select:none}
.vl-stage.drop{box-shadow:0 0 0 3px var(--brand,#1f4fd8) inset}
.vl-view{position:absolute;inset:0;transform-origin:0 0}.vl-stage video,.vl-stage #vl-gl,.vl-ov{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.vl-zm{position:absolute;right:10px;top:10px;transition:opacity .15s;display:flex;align-items:center;gap:4px;background:rgba(10,12,18,.72);border-radius:999px;padding:3px;color:#fff;font-size:12px;z-index:3}.vl-zm[hidden]{display:none}
.vl-zm .vl-b.vl-vecb{width:auto;padding:0 10px;margin-right:2px}.vl-zm .vl-vecb[hidden]{display:none}.vl-zm .vl-b.vl-vecb.on{background:rgba(255,255,255,.22)}
.vl-zm .vl-b{background:transparent;border-color:transparent;color:#fff;width:30px;min-height:30px}.vl-zm .vl-b:hover{background:rgba(255,255,255,.16)}#vl-zp{min-width:3.2em;text-align:center;font-variant-numeric:tabular-nums}
#vl[data-tall="1"][data-view="split"] .vl-body{grid-template-columns:minmax(560px,44%) minmax(0,1fr)}.vl-ov{pointer-events:none;overflow:visible}
.vl-loupe{position:absolute;left:0;top:0;will-change:transform;border-radius:50%;box-shadow:0 0 0 2px #fff,0 6px 20px rgba(0,0,0,.45);pointer-events:none;z-index:2}
.vl-aim{position:absolute;left:0;top:0;width:18px;height:18px;pointer-events:none;z-index:2;will-change:transform;background:linear-gradient(#fff,#fff) center/1.5px 100% no-repeat,linear-gradient(#fff,#fff) center/100% 1.5px no-repeat;filter:drop-shadow(0 0 1px #000) drop-shadow(0 0 1px #000)}.vl-aim[hidden]{display:none}
.vl-hint{position:absolute;left:10px;top:10px;max-width:calc(100% - 190px);background:rgba(10,12,18,.78);color:#fff;font-size:13px;padding:6px 11px;border-radius:999px;pointer-events:none}
.vl-empty{position:absolute;inset:0;display:grid;place-content:center;gap:10px;text-align:center;color:#c9d1de;padding:30px;max-width:560px;margin:auto;cursor:default}.vl-empty b{color:#fff;font-size:18px}.vl-empty small{color:#98a2b3}
.vl-eb{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:6px}.vl-empty .vl-b:not(.vl-pri){background:#1d222c;border-color:#343b48;color:#fff}
.vl-ctl{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.vl-play{min-width:72px}
.vl-ft{font-variant-numeric:tabular-nums;font-size:13px;white-space:nowrap;min-width:13.5em}#vl-seek{flex:1;min-width:120px;height:30px;-webkit-appearance:none;appearance:none;background:transparent;cursor:pointer;touch-action:none;--p:0%}
#vl-seek::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:linear-gradient(90deg,var(--brand,#1f4fd8) var(--p),var(--line,#dde2ea) var(--p))}
#vl-seek::-moz-range-track{height:6px;border-radius:3px;background:linear-gradient(90deg,var(--brand,#1f4fd8) var(--p),var(--line,#dde2ea) var(--p))}
#vl-seek::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;margin-top:-7px;border-radius:50%;background:#fff;border:2px solid var(--brand,#1f4fd8);box-shadow:0 1px 4px rgba(0,0,0,.25);cursor:grab}
#vl-seek::-moz-range-thumb{width:18px;height:18px;border-radius:50%;background:#fff;border:2px solid var(--brand,#1f4fd8);cursor:grab}#vl-seek:active::-webkit-slider-thumb{cursor:grabbing;transform:scale(1.1)}
.vl-sm{font-size:12.5px;color:var(--muted,#5b6474)}.vl-num{font-variant-numeric:tabular-nums;font-size:13px;min-width:3.5em;text-align:center;white-space:nowrap}
.vl-gbar[hidden]{display:none}@media (hover:hover){.vl-gslot:not(:hover):not(:focus-within) .vl-gh .vl-q{display:none}}
.vl-fbar{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;padding:0 10px 8px}.vl-fbar[hidden]{display:none}.vl-tq{font-size:13px;color:var(--muted,#5b6474);line-height:1.35}.vl-tq b{color:var(--ink,#10131a);font-weight:650}.vl-fbar .vl-mod{flex-basis:100%}
.vl-mod{display:grid;gap:6px;width:100%}.vl-mrow{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center}.vl-mx{color:#d6336c;min-width:64px}.vl-mf{display:inline-flex;align-items:center;gap:4px;font-size:14px}.vl-mf .vl-n{width:78px}.vl-mf span{color:var(--muted,#5b6474);font-size:13px}
.vl-dlg.vl-dlg-w{width:min(640px,calc(100vw - 24px));max-height:calc(100% - 24px);overflow:auto}.vl-strobe{display:block;max-width:100%;max-height:60vh;margin:0 auto;border-radius:8px}
.vl-inc{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center}.vl-cer{display:grid;gap:8px}.vl-cer[hidden]{display:none}.vl-ta{resize:vertical;min-height:44px;font:inherit;width:100%;box-sizing:border-box}.vl-fl .vl-sm{font-weight:400}
.vl-right{border-left:1px solid var(--line,#dde2ea);background:var(--panel,#fff);display:flex;flex-direction:column;min-height:0;min-width:0}
.vl-tabs{display:flex;gap:2px;padding:8px 10px 0;border-bottom:1px solid var(--line,#dde2ea)}
.vl-tabs button{border:0;background:transparent;color:var(--muted,#5b6474);font:600 13.5px inherit;font-family:inherit;padding:8px 14px;border-bottom:2px solid transparent;cursor:pointer;margin-bottom:-1px}
.vl-tabs button[aria-selected="true"]{color:var(--ink,#10131a);border-bottom-color:var(--brand,#1f4fd8)}
.vl-pane{flex:1;min-height:0;min-width:0;overflow:auto;display:flex;flex-direction:column}.vl-pane[hidden]{display:none}.vl-panes{flex:1;min-height:0;display:flex}
#vl[data-qdock="1"] #vl-p-qs{flex:0 0 min(380px,40%);border-left:1px solid var(--line,#dde2ea)}
.vl-gbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 10px}
.vl-graphs{flex:1;min-height:0;display:grid;grid-template-rows:minmax(190px,1fr);gap:8px;padding:0 10px 10px}
.vl-graphs[data-focus] .vl-gslot:not(.vl-on){display:none}
.vl-gslot{display:flex;flex-direction:column;min-height:0;min-width:0;background:var(--panel,#fff);border:1px solid var(--line,#dde2ea);border-radius:12px;padding:4px 8px 8px;container:vls/inline-size}
.vl-gh{display:flex;align-items:center;gap:2px;min-width:0}.vl-gh .vl-q{color:var(--muted,#5b6474)}.vl-gh .vl-q:hover{color:var(--ink,#10131a)}.vl-gh [hidden]{display:none}.vl-zq{display:inline-flex;gap:2px}
.vl-gpick{border:0;background:transparent;color:inherit;font:650 14px inherit;font-family:inherit;padding:6px 8px;border-radius:8px;cursor:pointer;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}.vl-gpick:hover{background:var(--soft,#eef3ff)}.vl-car{color:var(--muted,#5b6474);font-size:11px}
@container vls (max-width:380px){.vl-zq{display:none}.vl-gpick{font-size:13px}}@container vls (max-width:470px){.vg-co{display:none}}
.vl-gc{flex:1;min-height:0;display:flex;flex-direction:column}
.vg{--x:0}.vg-plot{position:relative;flex:1;min-height:110px}.vg-plot canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:crosshair;border-radius:6px}
.vg-read{min-height:0;font-size:13px;padding:4px 4px 0;font-variant-numeric:tabular-nums;display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center}.vg-r1{font-weight:650;font-size:14px}.vg-r2{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center}
.vl-graphs[data-n="3"] .vg-co,.vl-graphs[data-n="4"] .vg-co{display:none}.vl-graphs[data-focus] .vg-co{display:inline-flex}.vl-graphs[data-n="3"] .vg-about,.vl-graphs[data-n="4"] .vg-about{display:none}.vl-graphs[data-focus] .vg-about{display:inline}
.vg-chip{display:inline-flex;align-items:center;padding:1px 8px;border:1px solid var(--line,#dde2ea);border-radius:999px;font-size:12.5px;white-space:nowrap}.vg-key{background:var(--soft,#eef3ff);border-color:transparent;font-weight:650}
.vg-about{font-size:13px;line-height:1.35;color:var(--ink,#10131a)}.vg-det{font-size:12.5px}.vg-det>summary{cursor:pointer;color:var(--muted,#5b6474);font-size:12.5px;padding:1px 8px;border:1px solid var(--line,#dde2ea);border-radius:999px;list-style:none;display:inline-block}.vg-det>summary::-webkit-details-marker{display:none}.vg-det>summary::after{content:' ▾'}.vg-det[open]>summary::after{content:' ▴'}.vg-read{position:relative}.vg-dp{position:absolute;left:0;bottom:calc(100% + 6px);width:min(560px,100%);max-height:min(60vh,420px);overflow:auto;z-index:5;background:var(--panel,#fff);border:1px solid var(--line,#dde2ea);border-radius:10px;box-shadow:0 8px 24px rgba(15,23,42,.16);padding:10px 12px;font-size:13px;line-height:1.4}.vg-dp .vg-r2{margin:2px 0 6px}.vg-dp p{margin:4px 0 0}.vg-dp .vg-sm{font-size:13px;color:var(--ink,#10131a)}.vg-pn{font-size:12.5px;margin-right:2px}.vg-btn{font:inherit;font-size:12.5px;padding:1px 9px;border:1px solid var(--line,#dde2ea);border-radius:999px;background:var(--panel,#fff);color:var(--ink,#10131a);cursor:pointer}.vg-btn:hover{border-color:var(--muted,#5b6474)}.vg-ul{margin:4px 0 0;padding-left:18px}.vg-ul li{margin:2px 0}.vg-warn{color:#b54708;font-size:12.5px;font-weight:600}
.vg-sm{color:var(--muted,#5b6474);font-size:12px}.vg-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px}
.vl-gnum button{padding:6px 0;min-width:30px;font-variant-numeric:tabular-nums}.vl-gi{display:grid;width:16px;height:14px;gap:2px}.vl-gi i{background:currentColor;opacity:.55;border-radius:2px}.vl-gi1 i:nth-child(n+2),.vl-gi2 i:nth-child(n+3),.vl-gi3 i:nth-child(n+4){display:none}
.vl-gi2{grid-template-rows:1fr 1fr}.vl-gi3{grid-template-rows:1fr 1fr 1fr;gap:1.5px}.vl-gi4{grid-template:1fr 1fr/1fr 1fr}[aria-pressed="true"]>.vl-gi i{opacity:1}
.vl-gset{display:grid;gap:10px;padding:8px;width:min(360px,calc(100vw - 32px))}.vl-gsh{display:flex;align-items:center}.vl-gsr{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.vl-gsl{font-size:12.5px;color:var(--muted,#5b6474);min-width:84px}
.vl-gsr .vl-inp{flex:1}.vl-gsi{padding-left:92px;flex-wrap:nowrap}.vl-gsi label{display:flex;gap:5px;align-items:center;font-size:13px}.vl-gsi .vl-inp{flex:none;width:5.6em}.vl-gsc{display:grid;gap:6px}.vl-gsc .vl-gsl{min-width:0}
.vl-gobj{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.vl-sws{display:flex;gap:4px}.vl-sw{width:22px;height:22px;border-radius:50%;border:2px solid var(--panel,#fff);box-shadow:0 0 0 1px var(--line,#dde2ea);cursor:pointer;padding:0}.vl-sw[aria-pressed="true"]{box-shadow:0 0 0 2px var(--ink,#10131a)}
.vl-qm .vl-mh{font-size:11.5px;font-weight:650;color:var(--muted,#5b6474);padding:8px 10px 2px;text-transform:none}
#vl[data-view="graph"] .vg-read,#vl.vl-fs .vg-read,.vl-graphs[data-focus] .vg-read{font-size:15px}#vl[data-view="graph"] .vg-r1,#vl.vl-fs .vg-r1,.vl-graphs[data-focus] .vg-r1{font-size:16px}
.vl-pad{padding:12px 14px}.vl-tbar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:10px 12px}
.vl-th{margin:6px 12px 4px;font-size:13px;display:flex;align-items:center;gap:6px}.vl-th i{width:10px;height:10px;border-radius:50%}
.vl-tw{margin:0 12px 12px;border:1px solid var(--line,#dde2ea);border-radius:8px;overflow:auto;max-height:60vh}
.vl-tab{width:100%;border-collapse:collapse;font-size:12.5px;font-variant-numeric:tabular-nums}.vl-tab th,.vl-tab td{padding:4px 8px;text-align:right;border-bottom:1px solid var(--line,#dde2ea);white-space:nowrap}
.vl-tab thead th{position:sticky;top:0;background:var(--panel,#fff);font-weight:600}.vl-tab tbody tr{cursor:pointer}.vl-tab tbody tr:hover,.vl-tab tr.on{background:var(--soft,#eef3ff)}
.vl-lens{display:grid;gap:12px}.vl-h3{margin:0;font-size:15px}.vl-lens p{margin:0}
.vl-card{border:1px solid var(--line,#dde2ea);border-radius:var(--vlr);padding:10px 12px;display:grid;gap:8px}.vl-ch{display:flex;align-items:center;gap:6px}
.vl-ok{color:#2b8a3e;font-weight:600;font-size:13px}.vl-rng{width:100%;accent-color:var(--brand,#1f4fd8)}.vl-rl{display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted,#5b6474)}
.vl-tg{display:flex;gap:8px;align-items:center;font-size:13.5px;cursor:pointer}.vl-tg input{width:18px;height:18px;accent-color:var(--brand,#1f4fd8)}
.vl-pop{position:absolute;z-index:70;background:var(--panel,#fff);color:var(--ink,#10131a);border:1px solid var(--line,#dde2ea);border-radius:12px;box-shadow:0 12px 32px rgba(15,23,42,.22);padding:6px;max-width:min(380px,calc(100vw - 16px))}
.vl-menu{display:grid;gap:1px;min-width:180px}.vl-menu>button{text-align:left;border:0;background:transparent;color:inherit;font:inherit;padding:8px 10px;border-radius:8px;cursor:pointer;white-space:nowrap}
.vl-menu>button:hover:not(:disabled){background:var(--soft,#eef3ff)}.vl-menu>button:disabled{opacity:.45;cursor:default}.vl-menu>button[aria-checked="true"]{font-weight:650}.vl-menu>button[aria-checked="true"]::after{content:" ✓";color:var(--brand,#1f4fd8)}
.vl-menu hr{border:0;border-top:1px solid var(--line,#dde2ea);margin:4px 0}.vl-fpsm,.vl-help{padding:6px 8px;gap:8px;white-space:normal}.vl-fpsm p,.vl-help p{margin:0}
.vl-help ol,.vl-help ul{margin:2px 0 8px;padding-left:20px;font-size:13px}.vl-help ol{list-style:decimal}.vl-help ul{list-style:disc}.vl-help li{margin:2px 0}
.vl-row{display:flex;gap:8px;align-items:center}.vl-inp{border:1px solid var(--line,#dde2ea);border-radius:8px;padding:7px 9px;font:inherit;font-size:15px;background:var(--panel,#fff);color:inherit;min-width:0}.vl-n{width:6em}
.vl-dlgw{position:absolute;inset:0;background:rgba(10,12,18,.42);display:grid;place-items:center;z-index:80}
.vl-dlg{background:var(--panel,#fff);color:var(--ink,#10131a);border-radius:14px;padding:18px;width:min(460px,calc(100vw - 24px));box-shadow:0 20px 50px rgba(0,0,0,.3);display:grid;gap:12px}
.vl-dlg h3{margin:0;font-size:17px}.vl-dlgb{display:grid;gap:8px}.vl-dlgb p{margin:0}.vl-dlga{display:flex;justify-content:flex-end;gap:8px}.vl-dlga [hidden]{display:none}.vl-fl{display:grid;gap:6px;font-weight:500}.vl-fl .vl-inp{flex:1}
.vl-toast{position:absolute;left:50%;top:66px;transform:translate(-50%,-12px);box-shadow:0 6px 20px rgba(0,0,0,.25);background:#1d222c;color:#fff;padding:9px 16px;border-radius:999px;font-size:13.5px;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;z-index:90;max-width:calc(100vw - 30px)}.vl-toast.on{opacity:1;transform:translate(-50%,0)}
@media (prefers-reduced-motion:reduce){.vl-toast{transition:none}}
@media (hover:hover){.vl-stage:not(:hover) .vl-zm:not(:focus-within){opacity:.55}}
@media (max-width:1100px){.vl-hide-s{display:none}.vl-file{display:none}}
@media (max-width:900px){.vl-body{display:block;overflow:auto}.vl-left .vl-stage{flex:none;height:clamp(260px,72vw,62vh)}#vl .vl-right{display:flex;border-left:0;border-top:1px solid var(--line,#dde2ea);min-height:420px}.vl-top .vl-seg{display:none}}
html.dk #vl .vl-pill.done .vl-stn{background:#1e3a26;color:#8ce99a}`;
