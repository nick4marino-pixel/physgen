/* ---------- Diagram studio: a library of reference images and free body diagrams, by unit ---------- */
const DG = {zoom:1, tool:'select', sel:[], hist:[], fut:[], base:'', drag:null, clip:null, prevQ:'', prevRoll:0, poly:null, keep:false};
const dgId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const elId = () => 'e' + Math.random().toString(36).slice(2, 9);
const DG_UNITS = () => TB_TOPICS.map(t => t[1]).concat(['General']);
function drawSync(){ DRAW_LIB = {}; (S.diagrams || []).forEach(d => { DRAW_LIB[d.id] = d; }); }
const dgCur = () => (S.diagrams || []).find(d => d.id === S.ui.drawId) || null;
const dgUses = id => S.bank.filter(q => q.image && q.image.mode === 'drawing' && q.image.drawId === id);

/* Parts: [type, name, group, default element] */
const DG_PARTS = [
  ['select', 'Select and move (V)', 'Basic'],
  ['rect', 'Rectangle or block (R)', 'Basic', {w:80, h:50, fill:'#ffffff'}],
  ['ellipse', 'Circle or ellipse (E)', 'Basic', {w:60, h:60, fill:'#ffffff'}],
  ['line', 'Line (L)', 'Basic', {}],
  ['arrow', 'Arrow (A)', 'Basic', {a1:true}],
  ['vector', 'Force or vector (F)', 'Basic', {len:80, ang:0, label:'F', stroke:'#1d4ed8', sw:2.5}],
  ['text', 'Text (T)', 'Basic', {text:'Text', fs:16}],
  ['poly', 'Polygon: click points, double-click to finish (P)', 'Basic', {fill:'#ffffff'}],
  ['pen', 'Freehand pen (D)', 'Basic', {sw:2}],
  ['dot', 'Dot or point object', 'Basic', {r:5}],
  ['image', 'Picture to trace or place', 'Basic', {w:160, h:120}],
  ['ground', 'Ground, wall or ceiling (rotate it)', 'Mechanics', {w:200}],
  ['incline', 'Inclined plane', 'Mechanics', {w:240, ang:30}],
  ['cart', 'Cart', 'Mechanics', {w:100, h:50, fill:'#e0e7ff'}],
  ['pulley', 'Pulley', 'Mechanics', {r:20, mount:0}],
  ['rope', 'Rope or string', 'Mechanics', {sw:1.5}],
  ['spring', 'Spring', 'Mechanics', {coils:8, amp:10}],
  ['arc', 'Angle mark', 'Mechanics', {r:30, a0:0, a1:40, label:'θ', sw:1.5}],
  ['dim', 'Dimension (length) line', 'Mechanics', {label:'d', sw:1.5}],
  ['axes', 'Axes for a graph', 'Mechanics', {w:240, h:160, ticks:6, xl:'t (s)', yl:'v (m/s)'}],
  ['battery', 'Battery', 'Circuits', {cells:1, label:'V'}],
  ['resistor', 'Resistor', 'Circuits', {label:'R', coils:3, amp:8}],
  ['capacitor', 'Capacitor', 'Circuits', {label:'C'}],
  ['switch', 'Switch', 'Circuits', {}],
  ['bulb', 'Light bulb', 'Circuits', {r:16}],
  ['meter', 'Meter (V, A, G)', 'Circuits', {r:15, letter:'V'}],
  ['charge', 'Charge (+ or −)', 'Fields & waves', {r:16, sign:'+'}],
  ['wave', 'Wave', 'Fields & waves', {w:240, amp:30, wl:120}],
  ['lens', 'Lens', 'Fields & waves', {h:140, f:70}],
];
const DG_KEYS = {v:'select', r:'rect', e:'ellipse', l:'line', a:'arrow', f:'vector', t:'text', p:'poly', d:'pen'};
const DG_TWO_TOOLS = ['line', 'arrow', 'rope', 'spring', 'resistor', 'battery', 'capacitor', 'switch', 'dim'];
const DG_BOX_TOOLS = ['rect', 'ellipse', 'cart', 'axes', 'image'];
const DG_NAMES = Object.fromEntries(DG_PARTS.map(p => [p[0], p[1].replace(/ \(.\)$/, '').replace(/:.*/, '')]));
DG_NAMES.line = 'Line'; DG_NAMES.poly = 'Polygon';

/* ---------- Starter diagrams by unit ---------- */
function dgStarters(){
  const V = (x, y, len, ang, label, o) => Object.assign({t:'vector', x, y, len, ang, label, stroke:'#1d4ed8', sw:2.5}, o || {});
  const R = (x, y, w, h, label, o) => Object.assign({t:'rect', x, y, w, h, label, fill:'#ffffff'}, o || {});
  const L = (x1, y1, x2, y2, o) => Object.assign({t:'line', x1, y1, x2, y2}, o || {});
  const G = (x, y, w, o) => Object.assign({t:'ground', x, y, w}, o || {});
  const T = (x, y, text, o) => Object.assign({t:'text', x, y, text, fs:16}, o || {});
  const P = (t, o) => Object.assign({t}, o);
  const par = []; for (let x = 90; x <= 360; x += 15){ const dx = x - 90; par.push([x, DR(104 - Math.tan(35 * Math.PI / 180) * dx + 0.004321 * dx * dx)]); }
  const d = (unit, name, els, o) => Object.assign({name, unit, w:400, h:260, bg:'#ffffff', els}, o || {});
  return [
    d('Kinematics', 'Car on a road', [G(20, 200, 360), P('cart', {x:60, y:150, w:110, h:50, fill:'#e0e7ff'}), V(115, 130, 90, 0, 'v_i'), P('dim', {x1:60, y1:232, x2:330, y2:232, label:'Δx', sw:1.5})]),
    d('Kinematics', 'Motion diagram: speeding up', [40, 62, 96, 142, 200, 270].map((x, i) => P('dot', {x, y:150, r:5})).concat([40, 62, 96, 142, 200].map((x, i) => V(x, 120, 12 + i * 12, 0, '', {sw:2, hs:8}))).concat([T(40, 190, 'Equal time between dots', {fs:14, fill:'#475569'})])),
    d('Kinematics', 'Position–time axes', [P('axes', {x:50, y:20, w:320, h:210, ticks:8, grid:true, xl:'t (s)', yl:'x (m)'})]),
    d('Vectors & Projectiles', 'Head-to-tail vector addition', [V(60, 200, 160, 20, 'A'), V(210.4, 145.3, 110, 70, 'B', {stroke:'#059669'}), V(60, 200, 245.6, 40.06, 'R', {stroke:'#dc2626', dash:'7 5', lpos:'mid', lgap:16})]),
    d('Vectors & Projectiles', 'Vector components', [V(80, 210, 200, 37, 'A', {comps:true, cxl:'A_x', cyl:'A_y'}), P('arc', {x:80, y:210, r:40, a0:0, a1:37, label:'θ', sw:1.5})]),
    d('Vectors & Projectiles', 'Projectile from a cliff', [G(0, 230, 400), R(0, 110, 90, 120, '', {fill:'#e2e8f0'}), P('pen', {pts:par, dash:'6 5', sw:1.5, stroke:'#64748b'}), P('dot', {x:90, y:104, r:6}), V(90, 104, 70, 35, 'v_0'), P('arc', {x:90, y:104, r:30, a0:0, a1:35, label:'θ', sw:1.5}), P('dim', {x1:40, y1:110, x2:40, y2:230, label:'h', sw:1.5, lbg:'#e2e8f0'})]),
    d('Forces & Dynamics', 'FBD: point object', [P('dot', {x:200, y:130, r:6}), V(200, 130, 85, 90, 'F_N'), V(200, 130, 85, 270, 'F_g'), V(200, 130, 100, 0, 'F_a'), V(200, 130, 60, 180, 'F_f')]),
    d('Forces & Dynamics', 'FBD: box on the floor', [G(40, 200, 320), R(150, 130, 100, 70, 'm', {fill:'#fef3c7'}), V(200, 165, 62, 270, 'F_g'), V(200, 165, 75, 90, 'F_N'), V(250, 165, 80, 0, 'F_a'), V(150, 165, 60, 180, 'F_f')]),
    d('Forces & Dynamics', 'FBD: block on an incline', [P('incline', {x:40, y:220, w:300, ang:30}), R(155.9, 92.7, 60, 40, 'm', {fill:'#fef3c7', rot:30}), V(185.9, 112.7, 75, 270, 'F_g'), V(185.9, 112.7, 65, 120, 'F_N'), V(185.9, 112.7, 55, 30, 'F_f')]),
    d('Forces & Dynamics', 'Hanging mass (tension)', [G(120, 30, 160, {rot:180}), P('rope', {x1:200, y1:30, x2:200, y2:120, sw:1.5}), R(165, 120, 70, 60, 'm', {fill:'#fef3c7'}), V(250, 150, 70, 90, 'T'), V(250, 150, 70, 270, 'F_g')]),
    d('Forces & Dynamics', 'Atwood machine', [G(130, 8, 140, {rot:180}), P('pulley', {x:200, y:60, r:26, mount:26}), P('rope', {x1:174, y1:60, x2:174, y2:150, sw:1.5}), P('rope', {x1:226, y1:60, x2:226, y2:120, sw:1.5}), R(149, 150, 50, 50, 'm_1', {fill:'#fef3c7'}), R(201, 120, 50, 60, 'm_2', {fill:'#fef3c7'})]),
    d('Forces & Dynamics', 'Cart on a table with a hanging mass', [R(30, 120, 262, 14, '', {fill:'#e2e8f0'}), R(90, 80, 80, 40, 'm_1', {fill:'#e0e7ff'}), P('rope', {x1:170, y1:100, x2:292, y2:100, sw:1.5}), P('pulley', {x:292, y:112, r:12}), P('rope', {x1:304, y1:112, x2:304, y2:180, sw:1.5}), R(284, 180, 40, 40, 'm_2', {fill:'#fef3c7'})]),
    d('Work & Energy', 'Hill (roller coaster)', [G(10, 235, 380), P('pen', {pts:[[20, 60], [60, 62], [100, 110], [140, 190], [190, 222], [240, 200], [290, 140], [330, 120], [380, 135]], sw:2.5}), P('dot', {x:34, y:50, r:9, fill:'#dc2626', stroke:'#dc2626'}), T(28, 30, 'A'), T(185, 212, 'B'), T(325, 108, 'C'), P('dim', {x1:20, y1:62, x2:20, y2:235, label:'h', sw:1.5})]),
    d('Work & Energy', 'Spring and block', [R(20, 100, 20, 100, '', {fill:'#cbd5e1'}), G(20, 200, 340), P('spring', {x1:40, y1:165, x2:170, y2:165}), R(170, 135, 70, 65, 'm', {fill:'#fef3c7'}), P('dim', {x1:170, y1:112, x2:240, y2:112, label:'x', sw:1.5})]),
    d('Momentum', 'Collision: two carts', [G(20, 200, 360), P('cart', {x:40, y:140, w:100, h:60, label:'m_1', fill:'#e0e7ff'}), P('cart', {x:250, y:140, w:100, h:60, label:'m_2', fill:'#fee2e2'}), V(90, 118, 70, 0, 'v_1'), V(300, 118, 50, 180, 'v_2', {stroke:'#dc2626'})]),
    d('Circular Motion & Gravitation', 'Uniform circular motion', [P('ellipse', {x:100, y:30, w:200, h:200, fill:'none', sw:1.5}), P('dot', {x:200, y:130, r:3}), L(200, 130, 300, 130, {dash:'5 4', sw:1.5, label:'r', ly:-2}), P('dot', {x:300, y:130, r:8, fill:'#dc2626', stroke:'#dc2626'}), V(300, 130, 80, 90, 'v'), V(300, 130, 60, 180, 'a_c', {stroke:'#dc2626', lpos:'mid'})]),
    d('Waves', 'Transverse wave', [P('wave', {x:30, y:140, w:340, amp:50, wl:160}), P('dim', {x1:70, y1:66, x2:230, y2:66, label:'λ', sw:1.5}), P('dim', {x1:70, y1:140, x2:70, y2:90, label:'A', sw:1.5, off:-14})]),
    d('Refraction & Lenses', 'Converging lens with an object', [P('lens', {x:220, y:140, h:160, f:80}), V(100, 140, 55, 90, 'object', {stroke:'#dc2626', lpos:'head'})]),
    d('Electrostatics', 'Two point charges', [P('charge', {x:100, y:120, r:18, sign:'+', label:'q_1'}), P('charge', {x:300, y:120, r:18, sign:'-', label:'q_2'}), V(118, 120, 55, 0, 'F'), V(282, 120, 55, 180, 'F'), P('dim', {x1:100, y1:200, x2:300, y2:200, label:'r', sw:1.5})]),
    d('DC Circuits', 'Series circuit', [P('battery', {x1:60, y1:170, x2:60, y2:90, label:'V'}), L(60, 90, 60, 50), L(60, 50, 150, 50), P('resistor', {x1:150, y1:50, x2:250, y2:50, label:'R_1'}), L(250, 50, 340, 50), L(340, 50, 340, 90), P('resistor', {x1:340, y1:90, x2:340, y2:170, label:'R_2'}), L(340, 170, 340, 210), L(340, 210, 60, 210), L(60, 210, 60, 170)]),
    d('DC Circuits', 'Parallel circuit', [P('battery', {x1:60, y1:170, x2:60, y2:90, label:'V'}), L(60, 90, 60, 50), L(60, 50, 330, 50), L(60, 170, 60, 210), L(60, 210, 330, 210), L(200, 50, 200, 90), P('resistor', {x1:200, y1:90, x2:200, y2:170, label:'R_1'}), L(200, 170, 200, 210), L(330, 50, 330, 90), P('resistor', {x1:330, y1:90, x2:330, y2:170, label:'R_2'}), L(330, 170, 330, 210)]),
  ].map(x => { x.els = x.els.map(e => Object.assign({id:elId()}, e)); return x; });
}
function dgSeed(){
  if (!Array.isArray(S.diagrams)) S.diagrams = [];
  if (S.meta.dgSeeded) return;
  const now = new Date().toISOString();
  dgStarters().forEach(d => S.diagrams.push(Object.assign(d, {id:dgId(), created:now, updated:now, starter:true})));
  S.meta.dgSeeded = 1; drawSync(); saveSoon();
}

/* ---------- Library view ---------- */
function renderDraw(){
  dgSeed();
  const root = $('#draw-root'); if (!root) return;
  if (dgCur()) return dgEditor(root);
  const q = String(S.ui.dgSearch || '').toLowerCase(), units = DG_UNITS();
  const list = S.diagrams.filter(d => !q || (d.name + ' ' + d.unit).toLowerCase().includes(q));
  const groups = units.concat([...new Set(list.map(d => d.unit))].filter(u => !units.includes(u))).map(u => [u, list.filter(d => (d.unit || 'General') === u)]).filter(g => g[1].length);
  const unitOpen = S.ui.dgUnit || '';
  root.innerHTML = `<div class="p-4 sm:p-6 max-w-7xl mx-auto grid gap-4">
    <div class="flex flex-wrap items-center gap-2"><div class="mr-auto"><h1 class="home-h" style="margin:0">Diagram studio</h1><p class="help m-0">Reference images and free body diagrams, sorted by unit. Edit any of them, then use them on questions. Labels can show each version’s numbers, and arrows can be set to appear only on the answer key.</p></div>
      <input class="inp" style="max-width:220px" type="search" placeholder="Search diagrams" aria-label="Search diagrams" value="${esc(S.ui.dgSearch || '')}" id="dg-search">
      <button class="btn" data-act="dg-import">Import…</button><button class="btn primary" data-act="dg-new">+ New diagram</button></div>
    <div class="flex flex-wrap gap-1" role="toolbar" aria-label="Units"><button class="chip${!unitOpen ? ' on' : ''}" data-act="dg-unit" data-u="">All units</button>${groups.map(([u, ds]) => `<button class="chip${unitOpen === u ? ' on' : ''}" data-act="dg-unit" data-u="${esc(u)}">${esc(u)} <span class="help">${ds.length}</span></button>`).join('')}</div>
    ${groups.filter(g => !unitOpen || g[0] === unitOpen).map(([u, ds]) => `<section><h2 class="dg-unit-h">${esc(u)}</h2><div class="dg-cards">${ds.map(d => { const n = dgUses(d.id).length; return `<div class="dg-card"><button class="dg-thumb" data-act="dg-open" data-id="${esc(d.id)}" aria-label="Edit ${esc(d.name)}">${drawingSVG(d, null, 'key')}</button>
      <div class="dg-card-b"><b class="block truncate" title="${esc(d.name)}">${esc(d.name)}</b><span class="help">${n ? `On ${n} question${n === 1 ? '' : 's'}` : 'Not on a question yet'}</span></div>
      <div class="dg-card-a"><button class="btn sm primary" data-act="dg-open" data-id="${esc(d.id)}">Edit</button><button class="btn sm" data-act="dg-use" data-id="${esc(d.id)}">Use on a question…</button>
      <details class="menu menu-r"><summary class="btn sm" aria-label="More for ${esc(d.name)}">⋯</summary><div class="menu-pop" role="menu">
        <button role="menuitem" data-act="dg-dup" data-id="${esc(d.id)}">Duplicate</button><button role="menuitem" data-act="dg-rename" data-id="${esc(d.id)}">Rename or move to a unit…</button>
        <button role="menuitem" data-act="dg-export" data-id="${esc(d.id)}" data-f="png">Download PNG</button><button role="menuitem" data-act="dg-export" data-id="${esc(d.id)}" data-f="svg">Download SVG</button><button role="menuitem" data-act="dg-export" data-id="${esc(d.id)}" data-f="json">Download to share (.json)</button>
        <button role="menuitem" data-act="dg-del" data-id="${esc(d.id)}" style="color:#b91c1c">Delete…</button></div></details></div></div>`; }).join('')}</div></section>`).join('') || '<p class="help">No diagrams match.</p>'}
  </div>`;
  const s = $('#dg-search'); if (s) s.oninput = () => { S.ui.dgSearch = s.value; const pos = s.selectionStart; renderDraw(); const n = $('#dg-search'); n.focus(); n.setSelectionRange(pos, pos); };
}
async function dgNewDialog(){
  const st = dgStarters();
  const r = await modal({title:'New diagram', wide:true, body:`<div class="grid gap-3">
    <div class="grid sm:grid-cols-2 gap-3">${F('Name', `<input class="inp" id="dn-name" value="New diagram">`)}${F('Unit', `<select class="inp" id="dn-unit">${DG_UNITS().map(u => `<option${u === (S.ui.dgUnit || 'Forces & Dynamics') ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select>`)}</div>
    ${F('Size', `<select class="inp" id="dn-size"><option value="400x260">Standard (400 × 260)</option><option value="520x260">Wide (520 × 260)</option><option value="360x360">Square (360 × 360)</option><option value="300x400">Tall (300 × 400)</option><option value="600x200">Strip (600 × 200)</option></select>`)}
    <fieldset class="fld"><legend class="fld-l">Start from</legend><div class="dg-cards sm" style="max-height:40vh;overflow:auto"><label class="dg-pick"><input type="radio" name="dn-from" value="" checked><span class="dg-thumb blank">Blank</span><span class="help">Blank canvas</span></label>${st.map((d, i) => `<label class="dg-pick"><input type="radio" name="dn-from" value="${i}"><span class="dg-thumb">${drawingSVG(d)}</span><span class="help">${esc(d.unit)}: ${esc(d.name)}</span></label>`).join('')}</div></fieldset></div>`,
    actions:[{label:'Cancel', value:null}, {label:'Create', kind:'primary', run:root => ({name:$('#dn-name', root).value.trim() || 'New diagram', unit:$('#dn-unit', root).value, size:$('#dn-size', root).value, from:($('[name=dn-from]:checked', root) || {}).value || ''})}]});
  if (!r) return null;
  const [w, h] = r.size.split('x').map(Number), now = new Date().toISOString();
  const base = r.from !== '' ? st[+r.from] : {els:[], w, h, bg:'#ffffff'};
  const d = Object.assign(clone(base), {id:dgId(), name:r.name, unit:r.unit, created:now, updated:now});
  if (r.from === ''){ d.w = w; d.h = h; }
  S.diagrams.push(d); drawSync(); saveSoon();
  return d;
}
function dgOpen(id, back){ S.ui.drawId = id; S.ui.drawBack = back || ''; DG.sel = []; DG.hist = []; DG.fut = []; DG.tool = 'select'; DG.prevQ = back || (dgUses(id)[0] || {}).id || ''; const d = dgCur(); DG.base = d ? dgJ(d) : ''; DG.fit = true; if (S.ui.ws !== 'draw') setWs('draw'); else renderDraw(); }
async function dgUseDialog(id){
  const d = DRAW_LIB[id]; if (!d) return;
  const r = await modal({title:`Use “${esc(d.name)}” on a question`, wide:true, body:`<div class="grid gap-2"><input class="inp" id="du-q" type="search" placeholder="Search your questions by title or topic" aria-label="Search questions"><div id="du-list" class="grid gap-1" style="max-height:46vh;overflow:auto"></div><p class="help m-0">The question’s picture becomes this diagram. Later edits here show up on that question automatically.</p></div>`,
    onOpen:root => { const draw = () => { const s = $('#du-q', root).value.toLowerCase(); const qs = S.bank.filter(q => !q.retired && (!s || (q.title + ' ' + q.topic).toLowerCase().includes(s))).sort((a, b) => ((b.topic === d.unit) - (a.topic === d.unit))).slice(0, 60);
      $('#du-list', root).innerHTML = qs.map((q, i) => `<label class="tog"><input type="radio" name="du-r" value="${esc(q.id)}"${i === 0 ? ' checked' : ''}><span>${esc(q.title)} <span class="help">${esc(q.topic)}${q.image && q.image.mode !== 'none' ? ' · has a picture now' : ''}</span></span></label>`).join('') || '<p class="help">No matches.</p>'; };
      $('#du-q', root).oninput = draw; draw(); },
    actions:[{label:'Cancel', value:null}, {label:'Use on this question', kind:'primary', run:root => ($('[name=du-r]:checked', root) || {}).value || null}]});
  if (!r) return;
  const q = S.bank.find(x => x.id === r); if (!q) return;
  q.image = Object.assign({}, q.image || {}, {mode:'drawing', drawId:id}); S.dirty = true; saveSoon();
  toast(`“${d.name}” is now the picture on “${q.title}”`, 'success');
  if (S.ui.ws === 'draw' && !dgCur()) renderDraw();
}
function dgDownload(d, f){
  const name = (d.name || 'diagram').replace(/[^\w\- ]+/g, '').trim() || 'diagram';
  if (f === 'json') return download(name + '.physgen-diagram.json', JSON.stringify({kind:'physgen-diagram', diagram:d}, null, 1), 'application/json');
  const svg = drawingSVG(d, null, 'key');
  if (f === 'svg') return download(name + '.svg', svg, 'image/svg+xml');
  const im = new Image(), sc = 3;
  im.onload = () => { const cv = document.createElement('canvas'); cv.width = d.w * sc; cv.height = d.h * sc; const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
    const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = name + '.png'; document.body.appendChild(a); a.click(); a.remove(); };
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg width="${d.w}" height="${d.h}" `));
}
function dgImport(){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json,image/*';
  inp.onchange = async () => { const f = inp.files[0]; if (!f) return;
    if (/^image\//.test(f.type)){ const src = await readImage(f); const im = new Image(); im.onload = () => { const s = Math.min(1, 480 / im.naturalWidth, 360 / im.naturalHeight), w = Math.round(im.naturalWidth * s), h = Math.round(im.naturalHeight * s), now = new Date().toISOString();
      const d = {id:dgId(), name:f.name.replace(/\.\w+$/, ''), unit:S.ui.dgUnit || 'General', w, h, bg:'#ffffff', els:[{id:elId(), t:'image', x:0, y:0, w, h, src, lock:true}], created:now, updated:now};
      S.diagrams.push(d); drawSync(); saveSoon(); dgOpen(d.id); toast('Picture added. It is locked so you can draw on top of it.', 'success'); }; im.src = src; return; }
    try { const j = JSON.parse(await f.text()); const ds = j.kind === 'physgen-diagram' ? [j.diagram] : Array.isArray(j.diagrams) ? j.diagrams : [];
      if (!ds.length) throw 0; ds.forEach(d => S.diagrams.push(Object.assign(clone(d), {id:dgId()}))); drawSync(); saveSoon(); renderDraw(); toast(`Imported ${ds.length} diagram${ds.length === 1 ? '' : 's'}`, 'success'); }
    catch { toast('That file is not a PhysGen diagram', 'error'); } };
  inp.click();
}

/* ---------- Editor ---------- */
function dgCtx(d){ const map = {}; (d.els || []).forEach(e => { map[e.id] = e; }); const c = Object.assign(dgPreviewCtx(d) || {}, {edit:true, els:map}); DRAW_CTX = c; return c; }
function dgPreviewCtx(d){
  const q = DG.prevQ && S.bank.find(x => x.id === DG.prevQ); if (!q) return null;
  try { const r = rollScope(q, rngFor('dg-prev', q.id, DG.prevRoll), new Set()); const fmt = Object.create(null); Object.keys(r.words || {}).forEach(n => { fmt[n] = () => r.words[n]; }); return {scope:r.scope, dec:r.dec, fmt, errors:[]}; } catch { return null; }
}
function dgIcon(t){
  if (t === 'select') return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 3 L6 19 L10 15 L13 21 L15.5 20 L12.5 14 L18 14 Z" fill="#1e293b"/></svg>`;
  const P = DG_PARTS.find(p => p[0] === t), o = Object.assign({}, P[3] || {});
  const el = Object.assign({id:'i', t:t === 'arrow' ? 'line' : t}, o);
  const box = {x:6, y:8, w:28, h:22};
  if (DG_BOX_TOOLS.includes(t) || t === 'poly'){ Object.assign(el, box); if (t === 'axes'){ el.ticks = 0; el.xl = ''; el.yl = ''; el.hs = 5; } if (t === 'poly'){ el.pts = [[8, 30], [20, 8], [34, 26]]; } if (t === 'image') return `<svg viewBox="0 0 40 40" width="22" height="22" aria-hidden="true"><rect x="5" y="8" width="30" height="24" rx="2" fill="#e0e7ff" stroke="#1e293b" stroke-width="2"/><circle cx="14" cy="16" r="3" fill="#1e293b"/><path d="M7 30 L17 21 L23 26 L28 22 L34 30" fill="none" stroke="#1e293b" stroke-width="2"/></svg>`; }
  else if (DG_TWO_TOOLS.includes(t)) Object.assign(el, {x1:4, y1:t === 'line' || t === 'arrow' || t === 'rope' ? 32 : 20, x2:36, y2:t === 'line' || t === 'arrow' || t === 'rope' ? 8 : 20, label:'', amp:t === 'spring' ? 6 : 5, coils:t === 'spring' ? 5 : 3, hs:9, sw:2, signs:false});
  else if (t === 'vector') Object.assign(el, {x:6, y:32, len:34, ang:45, label:'', hs:10});
  else if (t === 'text') return `<svg viewBox="0 0 40 40" width="22" height="22" aria-hidden="true"><text x="20" y="29" text-anchor="middle" font-size="26" font-family="Georgia,serif" fill="#1e293b">T</text></svg>`;
  else if (t === 'pen') return `<svg viewBox="0 0 40 40" width="22" height="22" aria-hidden="true"><path d="M5 30 C12 6 20 36 35 10" fill="none" stroke="#1e293b" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  else if (t === 'incline') Object.assign(el, {x:4, y:32, w:32, ang:35, label:'', ar:9, sw:2});
  else if (t === 'ground') Object.assign(el, {x:4, y:18, w:32, hatch:8, gap:7});
  else if (t === 'wave') Object.assign(el, {x:3, y:20, w:34, amp:9, wl:17, axis:false});
  else if (t === 'lens') Object.assign(el, {x:20, y:20, h:32, f:0, axis:false});
  else if (t === 'arc') Object.assign(el, {x:8, y:30, r:24, label:'', a0:0, a1:50, sw:2});
  else Object.assign(el, {x:20, y:20, r:t === 'dot' ? 5 : t === 'pulley' ? 12 : 13, mount:0, label:''});
  if (t === 'dim') Object.assign(el, {label:'', hs:7});
  return drawingSVG({w:40, h:40, els:[el]}).replace('<svg ', '<svg width="22" height="22" aria-hidden="true" ');
}
function dgEditor(root){
  const d = dgCur(), back = S.ui.drawBack && S.bank.find(q => q.id === S.ui.drawBack);
  if (!DG.base) DG.base = dgJ(d);
  const groups = [...new Set(DG_PARTS.map(p => p[2]))];
  const uses = dgUses(d.id), prevQs = uses.concat(S.bank.filter(q => !uses.includes(q) && (q.vars || []).length && (q.topic || '') === d.unit).slice(0, 40));
  root.innerHTML = `<div class="dg-ed">
    <div class="dg-top">
      <button class="btn sm" data-act="dg-close">${back ? '← Back to the question' : '← All diagrams'}</button>
      <input class="inp dg-name" aria-label="Diagram name" data-dd="name" value="${esc(d.name)}">
      <select class="inp dg-unit" aria-label="Unit" data-dd="unit">${DG_UNITS().map(u => `<option${u === d.unit ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select>
      <span class="dg-sep"></span>
      <button class="btn sm" data-act="dg-undo" title="Undo (Ctrl+Z)" aria-label="Undo">↶</button><button class="btn sm" data-act="dg-redo" title="Redo (Ctrl+Y)" aria-label="Redo">↷</button>
      <span class="dg-sep"></span>
      <button class="btn sm" data-act="dg-zoom" data-z="-1" aria-label="Zoom out">−</button><button class="btn sm" data-act="dg-zoom" data-z="0" title="Fit to window" id="dg-zl">${Math.round(DG.zoom * 100)}%</button><button class="btn sm" data-act="dg-zoom" data-z="1" aria-label="Zoom in">+</button>
      <label class="tog sm"><input type="checkbox" data-dd="showGrid"${d.showGrid !== false ? ' checked' : ''}>Grid</label><label class="tog sm"><input type="checkbox" data-dd="snap"${d.snap !== false ? ' checked' : ''}>Snap</label>
      <span class="dg-sep"></span>
      <button class="btn sm" data-act="dg-forces" title="Add a set of forces in one step">＋ Forces…</button>
      <select class="inp dg-prev" aria-label="Show with numbers from a question" data-act-change="dg-prevq"><option value="">Labels as typed ({variables} shown)</option>${prevQs.map(q => `<option value="${esc(q.id)}"${q.id === DG.prevQ ? ' selected' : ''}>Numbers from: ${esc(q.title.slice(0, 50))}</option>`).join('')}</select>${DG.prevQ ? '<button class="btn sm" data-act="dg-reroll" title="New numbers">🎲</button>' : ''}
      <span class="ml-auto"></span>
      <details class="menu menu-r"><summary class="btn sm">Download ▾</summary><div class="menu-pop" role="menu"><button role="menuitem" data-act="dg-export" data-id="${esc(d.id)}" data-f="png">PNG picture</button><button role="menuitem" data-act="dg-export" data-id="${esc(d.id)}" data-f="svg">SVG (scalable)</button><button role="menuitem" data-act="dg-export" data-id="${esc(d.id)}" data-f="json">Share file (.json)</button></div></details>
      <button class="btn sm" data-act="dg-use" data-id="${esc(d.id)}">Use on a question…</button>
    </div>
    <div class="dg-body">
      <div class="dg-rail" role="toolbar" aria-label="Drawing tools" aria-orientation="vertical">${groups.map(g => `<div class="dg-rg">${g === 'Basic' ? '' : `<span class="dg-rl">${esc(g)}</span>`}${DG_PARTS.filter(p => p[2] === g).map(p => `<button class="dg-tool" data-act="dg-tool" data-t="${p[0]}" aria-pressed="${DG.tool === p[0]}" title="${esc(p[1])}" aria-label="${esc(p[1])}">${dgIcon(p[0])}</button>`).join('')}</div>`).join('')}</div>
      <div class="dg-stage" id="dg-stage" tabindex="0" role="application" aria-label="Drawing canvas. Arrow keys move the selection."></div>
      <aside class="dg-panel" id="dg-panel" aria-label="Properties"></aside>
    </div>
    <div class="dg-status help" id="dg-status"></div></div>`;
  const stage = $('#dg-stage');
  if (DG.fit){ DG.fit = false; const r = stage.getBoundingClientRect(); DG.zoom = Math.max(0.4, Math.min(2.5, Math.floor(Math.min((r.width - 60) / d.w, (r.height - 60) / d.h) * 10) / 10 || 1)); $('#dg-zl').textContent = Math.round(DG.zoom * 100) + '%'; }
  stage.addEventListener('pointerdown', dgDown); stage.addEventListener('dblclick', dgDbl);
  root.querySelector('.dg-top').addEventListener('change', dgTopChange);
  root.querySelector('.dg-top').addEventListener('input', e => { if (e.target.dataset.dd === 'name'){ d.name = e.target.value; dgSave(false); } });
  dgCanvas(); dgPanel();
}
function dgTopChange(e){
  const t = e.target, d = dgCur(); if (!d) return;
  if (t.dataset.actChange === 'dg-prevq'){ DG.prevQ = t.value; DG.prevRoll = 0; renderDraw(); return; }
  const k = t.dataset.dd; if (!k) return;
  d[k] = t.type === 'checkbox' ? t.checked : t.value; dgCommit(); dgCanvas();
}
function dgSave(full){ const d = dgCur(); if (!d) return; d.updated = new Date().toISOString(); S.dirty = true; saveSoon(); if (full) dgPanel(); }
const dgJ = d => JSON.stringify(Object.assign({}, d, {updated:0}));
function dgCommit(){ const d = dgCur(); if (!d) return; const j = dgJ(d); if (j === DG.base) return; DG.hist.push(DG.base); if (DG.hist.length > 150) DG.hist.shift(); DG.fut = []; DG.base = j; dgSave(); }
function dgRestore(j){ const d = dgCur(), o = JSON.parse(j); Object.keys(d).forEach(k => delete d[k]); Object.assign(d, o); DG.base = j; DG.sel = DG.sel.filter(id => d.els.some(e => e.id === id)); dgSave(); dgCanvas(); dgPanel(); }
function dgUndo(){ dgCommit(); if (!DG.hist.length) return toast('Nothing to undo'); DG.fut.push(DG.base); dgRestore(DG.hist.pop()); }
function dgRedo(){ if (!DG.fut.length) return toast('Nothing to redo'); DG.hist.push(DG.base); dgRestore(DG.fut.pop()); }
const dgEl = id => (dgCur().els || []).find(e => e.id === id);
const dgSelEls = () => DG.sel.map(dgEl).filter(Boolean);
function dgSnapOn(){ const d = dgCur(); return d && d.snap !== false; }
function dgSn(v, force){ const d = dgCur(), g = +d.grid || 10; return (force ?? dgSnapOn()) ? Math.round(v / g) * g : DR(v); }
function dgCenter(el){ const b = drawBox(el); return [b.x + b.w / 2, b.y + b.h / 2]; }
function dgRotatable(el){ return !DRAW_TWO.includes(el.t) && el.t !== 'vector' && el.t !== 'poly' && el.t !== 'pen'; }

function dgCanvas(){
  const d = dgCur(), stage = $('#dg-stage'); if (!d || !stage) return;
  const z = DG.zoom, W = d.w, H = d.h, g = +d.grid || 10, ctx = dgCtx(d);
  const els = (d.els || []).filter(e => !e.hidden);
  const hit = el => {
    if (DRAW_TWO.includes(el.t)) return `<line x1="${el.x1}" y1="${el.y1}" x2="${el.x2}" y2="${el.y2}" stroke="transparent" stroke-width="${14 / z}"/>`;
    if (el.t === 'vector'){ const [x2, y2, , , x, y] = drawVecHead(el, ctx); return `<line x1="${DR(x)}" y1="${DR(y)}" x2="${DR(x2)}" y2="${DR(y2)}" stroke="transparent" stroke-width="${14 / z}"/>`; }
    if (el.t === 'pen' || (el.t === 'poly' && el.closed === false)) return `<polyline points="${(el.pts || []).map(p => p.join(',')).join(' ')}" fill="none" stroke="transparent" stroke-width="${12 / z}"/>`;
    const b = drawBox(el), p = 4 / z; return `<rect x="${DR(b.x - p)}" y="${DR(b.y - p)}" width="${DR(b.w + 2 * p)}" height="${DR(b.h + 2 * p)}" fill="transparent"/>`;
  };
  let body = els.map(el => { const w = drawElWrap(el, ctx); const ins = hit(el); return w.replace(/<\/g>$/, ins + '</g>'); }).join('');
  if (d.showGrid !== false){ body = `<defs><pattern id="dg-grid" width="${g}" height="${g}" patternUnits="userSpaceOnUse"><path d="M${g} 0 L0 0 0 ${g}" fill="none" stroke="#e2e8f0" stroke-width="${0.8 / z}"/></pattern></defs><rect width="${W}" height="${H}" fill="url(#dg-grid)" pointer-events="none"/>` + body; }
  const bg = `<rect width="${W}" height="${H}" fill="${esc(d.bg && d.bg !== 'none' ? d.bg : '#ffffff')}" data-bg="1"/>`;
  stage.innerHTML = `<div class="dg-paper" style="width:${W * z}px;height:${H * z}px"><svg id="dg-svg" width="${W * z}" height="${H * z}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="${esc(d.font || 'Georgia,serif')}">${bg}${body}<g id="dg-ov">${dgOverlay(ctx)}</g></svg></div>`;
  const st = $('#dg-status'); if (st){ const s = dgSelEls(); st.textContent = (s.length === 1 ? `${DG_NAMES[s[0].t === 'line' && s[0].a1 ? 'arrow' : s[0].t] || s[0].t} selected. Drag to move, use the handles to reshape. ` : s.length > 1 ? `${s.length} selected. ` : '') + (DG.tool === 'poly' ? 'Click to add points. Double-click or press Enter to finish.' : DG.tool !== 'select' ? `Click or drag on the canvas to add: ${DG_NAMES[DG.tool]}. Esc to stop.` : 'Shift-click to select more. Drag on empty space to select an area. Ctrl+D duplicates, Delete removes.'); }
}
function dgOverlay(ctx){
  const z = DG.zoom, s = dgSelEls(), hs = 9 / z, sw = 1.2 / z;
  const H = (x, y, h, id, cls = '') => `<rect class="dg-h${cls}" data-h="${h}" data-eid="${esc(id)}" x="${DR(x - hs / 2, 2)}" y="${DR(y - hs / 2, 2)}" width="${DR(hs, 2)}" height="${DR(hs, 2)}" stroke-width="${sw}"/>`;
  const C = (x, y, h, id) => `<circle class="dg-h round" data-h="${h}" data-eid="${esc(id)}" cx="${DR(x, 2)}" cy="${DR(y, 2)}" r="${DR(hs * 0.6, 2)}" stroke-width="${sw}"/>`;
  let o = '';
  s.forEach(el => {
    const b = drawBox(el), [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2], rot = dgRotatable(el) ? +el.rot || 0 : 0;
    const tr = rot ? ` transform="rotate(${-rot} ${DR(cx)} ${DR(cy)})"` : '';
    o += `<g${tr}><rect x="${DR(b.x - 3 / z)}" y="${DR(b.y - 3 / z)}" width="${DR(b.w + 6 / z)}" height="${DR(b.h + 6 / z)}" fill="none" stroke="#2563eb" stroke-width="${sw}" stroke-dasharray="${4 / z} ${3 / z}" pointer-events="none"/>`;
    if (s.length === 1 && !el.lock){
      const id = el.id;
      if (DG_BOX_TOOLS.includes(el.t)) [['nw', b.x, b.y], ['n', cx, b.y], ['ne', b.x + b.w, b.y], ['e', b.x + b.w, cy], ['se', b.x + b.w, b.y + b.h], ['s', cx, b.y + b.h], ['sw', b.x, b.y + b.h], ['w', b.x, cy]].forEach(([h, x, y]) => { o += H(x, y, h, id); });
      if (DRAW_TWO.includes(el.t)){ o += C(el.x1, el.y1, 'p1', id) + C(el.x2, el.y2, 'p2', id); if (el.t === 'dim'){ const L = Math.hypot(el.x2 - el.x1, el.y2 - el.y1) || 1, off = +el.off || 0; o += H((el.x1 + el.x2) / 2 - (el.y2 - el.y1) / L * off, (el.y1 + el.y2) / 2 + (el.x2 - el.x1) / L * off, 'off', id, ' alt'); } }
      if (el.t === 'vector' && !el.to){ const [x2, y2] = drawVecHead(el, ctx); o += C(x2, y2, 'head', id); }
      if (el.t === 'poly') (el.pts || []).forEach((p, i) => { o += C(p[0], p[1], 'v' + i, id); });
      if (['dot', 'pulley', 'meter', 'bulb', 'charge', 'arc'].includes(el.t)) o += H(+el.x + (+el.r || 10), +el.y, 'r', id);
      if (el.t === 'arc'){ const r = +el.r || 30; [['a0', +el.a0 || 0], ['a1', +el.a1 || 0]].forEach(([h, a]) => { o += C(el.x + r * Math.cos(a * Math.PI / 180), el.y - r * Math.sin(a * Math.PI / 180), h, id); }); }
      if (el.t === 'incline'){ const w = +el.w || 200, hh = w * Math.tan((+el.ang || 30) * Math.PI / 180); o += H(el.x + w, el.y, 'w', id) + C(el.flip ? el.x : el.x + w, el.y - hh, 'ang', id); }
      if (el.t === 'ground') o += H(el.x + (+el.w || 200), el.y, 'w', id);
      if (el.t === 'wave'){ const wl = +el.wl || 120; o += H(el.x + (+el.w || 240), el.y, 'w', id) + C(el.x + wl / 4, el.y - (+el.amp || 30), 'amp', id) + H(el.x + wl, el.y, 'wl', id, ' alt'); }
      if (el.t === 'lens') o += H(el.x, el.y - (+el.h || 120) / 2, 'h', id);
      if (el.t === 'text') o += H(b.x + b.w, b.y + b.h, 'fs', id, ' alt');
      if (rot !== undefined && dgRotatable(el)) o += `<line x1="${DR(cx)}" y1="${DR(b.y - 3 / z)}" x2="${DR(cx)}" y2="${DR(b.y - 22 / z)}" stroke="#2563eb" stroke-width="${sw}" pointer-events="none"/>` + C(cx, b.y - 24 / z, 'rot', id);
    }
    o += `</g>`;
  });
  if (DG.marq){ const m = DG.marq; o += `<rect x="${Math.min(m.x0, m.x1)}" y="${Math.min(m.y0, m.y1)}" width="${Math.abs(m.x1 - m.x0)}" height="${Math.abs(m.y1 - m.y0)}" fill="rgba(37,99,235,.08)" stroke="#2563eb" stroke-width="${sw}" pointer-events="none"/>`; }
  if (DG.poly && DG.poly.hover){ const p = DG.poly.el.pts, l = p[p.length - 1]; o += `<line x1="${l[0]}" y1="${l[1]}" x2="${DG.poly.hover[0]}" y2="${DG.poly.hover[1]}" stroke="#2563eb" stroke-width="${sw}" stroke-dasharray="${4 / z}" pointer-events="none"/>`; }
  return o;
}
function dgPt(e){ const svg = $('#dg-svg'); const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; }
function dgLocal(el, p, c){ const rot = dgRotatable(el) ? (+el.rot || 0) * Math.PI / 180 : 0; if (!rot) return p; const [cx, cy] = c, dx = p[0] - cx, dy = p[1] - cy; // undo rotate(-rot)
  return [cx + dx * Math.cos(rot) - dy * Math.sin(rot), cy + dx * Math.sin(rot) + dy * Math.cos(rot)]; }
function dgNewEl(t, p){
  const P = DG_PARTS.find(x => x[0] === t) || [], o = clone(P[3] || {}), el = Object.assign({id:elId(), t:t === 'arrow' ? 'line' : t}, o);
  const [x, y] = p;
  if (DG_TWO_TOOLS.includes(t)) Object.assign(el, {x1:x, y1:y, x2:x, y2:y});
  else if (t === 'poly' || t === 'pen') el.pts = [[x, y]];
  else Object.assign(el, {x, y});
  if (t === 'poly') el.closed = true;
  return el;
}
function dgDown(e){
  if (e.button > 0) return;
  const d = dgCur(); if (!d || !$('#dg-svg')) return;
  const raw = dgPt(e), p = [dgSn(raw[0]), dgSn(raw[1])];
  $('#dg-stage').focus({preventScroll:true});
  const tool = DG.tool;
  if (tool === 'poly'){
    e.preventDefault();
    if (!DG.poly){ const el = dgNewEl('poly', p); d.els.push(el); DG.poly = {el}; DG.sel = [el.id]; }
    else { const f = DG.poly.el.pts[0]; if (DG.poly.el.pts.length > 2 && Math.hypot(p[0] - f[0], p[1] - f[1]) < 8 / DG.zoom) return dgPolyEnd(true); DG.poly.el.pts.push(p); }
    dgCanvas(); return;
  }
  if (tool !== 'select'){
    e.preventDefault();
    if (tool === 'image'){ dgPickImage(p); return; }
    const el = dgNewEl(tool, tool === 'pen' ? raw.map(v => DR(v)) : p); d.els.push(el); DG.sel = [el.id];
    DG.drag = {kind:'create', el, p0:p, tool, moved:false};
    $('#dg-stage').setPointerCapture(e.pointerId); dgCanvas(); return;
  }
  const hEl = e.target.closest('[data-h]'), gEl = e.target.closest('[data-eid]');
  if (hEl){ e.preventDefault(); const el = dgEl(hEl.dataset.eid); if (!el) return; DG.drag = {kind:'handle', h:hEl.dataset.h, el, orig:clone(el), c:dgCenter(el), p0:raw}; $('#dg-stage').setPointerCapture(e.pointerId); return; }
  if (gEl && !e.target.closest('#dg-ov')){
    const id = gEl.dataset.eid, el = dgEl(id);
    if (e.shiftKey || e.ctrlKey || e.metaKey){ DG.sel = DG.sel.includes(id) ? DG.sel.filter(x => x !== id) : DG.sel.concat(id); dgCanvas(); dgPanel(); return; }
    if (!DG.sel.includes(id)){ DG.sel = [id]; dgPanel(); }
    if (el && el.lock){ dgCanvas(); return; }
    e.preventDefault();
    DG.drag = {kind:'move', p0:raw, orig:dgSelEls().filter(x => !x.lock).map(x => clone(x)), moved:false};
    $('#dg-stage').setPointerCapture(e.pointerId); dgCanvas(); return;
  }
  if (!e.shiftKey){ DG.sel = []; dgPanel(); }
  DG.drag = {kind:'marq', add:e.shiftKey ? DG.sel.slice() : []}; DG.marq = {x0:raw[0], y0:raw[1], x1:raw[0], y1:raw[1]};
  $('#dg-stage').setPointerCapture(e.pointerId); dgCanvas();
}
function dgMoveEl(el, o, dx, dy){
  ['x', 'x1', 'x2'].forEach(k => { if (o[k] != null && o[k] !== '') el[k] = DR(+o[k] + dx); });
  ['y', 'y1', 'y2'].forEach(k => { if (o[k] != null && o[k] !== '') el[k] = DR(+o[k] + dy); });
  if (o.pts) el.pts = o.pts.map(p => [DR(p[0] + dx), DR(p[1] + dy)]);
}
function dgHandle(dr, raw, shift){
  const el = dr.el, o = dr.orig, h = dr.h, snap = dgSnapOn() && !shift;
  const lp = dgLocal(o, raw, dr.c), sn = v => snap ? dgSn(v, true) : DR(v), [px, py] = [sn(lp[0]), sn(lp[1])];
  const ang = (x, y, cx, cy) => Math.atan2(-(y - cy), x - cx) * 180 / Math.PI;
  if (DG_BOX_TOOLS.includes(el.t) && /^(n|s|e|w|ne|nw|se|sw)$/.test(h)){
    let x0 = +o.x, y0 = +o.y, x1 = x0 + +o.w, y1 = y0 + +o.h;
    if (h.includes('w')) x0 = px; if (h.includes('e')) x1 = px; if (h.includes('n')) y0 = py; if (h.includes('s')) y1 = py;
    if (shift && h.length === 2 && el.t !== 'axes'){ const ar = (+o.w || 1) / (+o.h || 1), w = Math.abs(x1 - x0); const nh = w / ar; if (h.includes('n')) y0 = y1 - nh; else y1 = y0 + nh; }
    Object.assign(el, {x:Math.min(x0, x1), y:Math.min(y0, y1), w:Math.max(2, Math.abs(x1 - x0)), h:Math.max(2, Math.abs(y1 - y0))});
  } else if (h === 'p1' || h === 'p2'){ el['x' + h[1]] = sn(raw[0]); el['y' + h[1]] = sn(raw[1]); if (shift){ const k = h === 'p1' ? '2' : '1'; const dx = raw[0] - o['x' + k], dy = raw[1] - o['y' + k]; if (Math.abs(dx) > Math.abs(dy)) el['y' + h[1]] = o['y' + k]; else el['x' + h[1]] = o['x' + k]; } }
  else if (h === 'head'){ const [tx, ty] = drawVecTail(o, dgCtx(dgCur())); let a = ang(raw[0], raw[1], tx, ty); a = snap ? Math.round(a / 5) * 5 : DR(a); el.ang = DR(((a % 360) + 360) % 360); el.len = Math.max(1, snap ? Math.round(Math.hypot(raw[0] - tx, raw[1] - ty) / 5) * 5 : DR(Math.hypot(raw[0] - tx, raw[1] - ty))); }
  else if (h[0] === 'v' && el.pts){ el.pts[+h.slice(1)] = [sn(raw[0]), sn(raw[1])]; }
  else if (h === 'r') el.r = Math.max(2, DR(Math.hypot(raw[0] - o.x, raw[1] - o.y)));
  else if (h === 'a0' || h === 'a1'){ let a = ang(raw[0], raw[1], +o.x, +o.y); el[h] = snap ? Math.round(a / 5) * 5 : DR(a); }
  else if (h === 'w') el.w = Math.max(10, DR(px - o.x));
  else if (h === 'ang'){ const a = ang(raw[0], raw[1], o.flip ? +o.x + +o.w : +o.x, +o.y); el.ang = Math.max(3, Math.min(80, snap ? Math.round((o.flip ? 180 - a : a)) : DR(o.flip ? 180 - a : a))); }
  else if (h === 'amp') el.amp = DR(o.y - py);
  else if (h === 'wl') el.wl = Math.max(8, DR(px - o.x));
  else if (h === 'h') el.h = Math.max(10, DR(2 * (o.y - py)));
  else if (h === 'fs'){ const b = drawBox(o); el.fs = Math.max(6, Math.round((+o.fs || 16) * (lp[1] - b.y) / (b.h || 1))); }
  else if (h === 'off'){ const L = Math.hypot(o.x2 - o.x1, o.y2 - o.y1) || 1, nx = -(o.y2 - o.y1) / L, ny = (o.x2 - o.x1) / L; el.off = DR((raw[0] - (o.x1 + o.x2) / 2) * nx + (raw[1] - (o.y1 + o.y2) / 2) * ny); }
  else if (h === 'rot'){ let a = Math.atan2(raw[1] - dr.c[1], raw[0] - dr.c[0]) * 180 / Math.PI + 90; a = -a; if (snap) a = Math.round(a / 15) * 15; a = ((a + 540) % 360) - 180; el.rot = DR(a); }
}
document.addEventListener('pointermove', e => {
  const dr = DG.drag; if (!dr && !DG.poly) return;
  if (!$('#dg-svg')) return;
  const raw = dgPt(e);
  if (!dr){ DG.poly.hover = [dgSn(raw[0]), dgSn(raw[1])]; const ov = $('#dg-ov'); if (ov) ov.innerHTML = dgOverlay(dgCtx(dgCur())); return; }
  const p = [dgSn(raw[0]), dgSn(raw[1])];
  if (dr.kind === 'create'){
    const el = dr.el, t = dr.tool; dr.moved = dr.moved || Math.hypot(raw[0] - dr.p0[0], raw[1] - dr.p0[1]) > 3;
    if (DG_BOX_TOOLS.includes(t)){ let w = p[0] - dr.p0[0], h = p[1] - dr.p0[1]; if (e.shiftKey){ const m = Math.max(Math.abs(w), Math.abs(h)); w = Math.sign(w || 1) * m; h = Math.sign(h || 1) * m; } Object.assign(el, {x:Math.min(dr.p0[0], dr.p0[0] + w), y:Math.min(dr.p0[1], dr.p0[1] + h), w:Math.abs(w), h:Math.abs(h)}); }
    else if (DG_TWO_TOOLS.includes(t)){ el.x2 = p[0]; el.y2 = p[1]; if (e.shiftKey){ if (Math.abs(p[0] - dr.p0[0]) > Math.abs(p[1] - dr.p0[1])) el.y2 = dr.p0[1]; else el.x2 = dr.p0[0]; } }
    else if (t === 'vector'){ let a = Math.atan2(-(raw[1] - dr.p0[1]), raw[0] - dr.p0[0]) * 180 / Math.PI; a = dgSnapOn() || e.shiftKey ? Math.round(a / (e.shiftKey ? 45 : 5)) * (e.shiftKey ? 45 : 5) : DR(a); el.ang = ((a % 360) + 360) % 360; el.len = Math.max(1, dgSnapOn() ? Math.round(Math.hypot(raw[0] - dr.p0[0], raw[1] - dr.p0[1]) / 5) * 5 : DR(Math.hypot(raw[0] - dr.p0[0], raw[1] - dr.p0[1]))); }
    else if (t === 'pen'){ const l = el.pts[el.pts.length - 1]; if (Math.hypot(raw[0] - l[0], raw[1] - l[1]) > 3) el.pts.push([DR(raw[0]), DR(raw[1])]); }
    else { el.x = p[0]; el.y = p[1]; }
    dgCanvas(); return;
  }
  if (dr.kind === 'move'){
    let dx = raw[0] - dr.p0[0], dy = raw[1] - dr.p0[1]; if (e.shiftKey){ if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    if (dgSnapOn()){ const g = +dgCur().grid || 10; dx = Math.round(dx / g) * g; dy = Math.round(dy / g) * g; }
    dr.moved = dr.moved || Math.abs(dx) + Math.abs(dy) > 0;
    dr.orig.forEach(o => { const el = dgEl(o.id); if (el) dgMoveEl(el, o, dx, dy); });
    dgCanvas(); return;
  }
  if (dr.kind === 'handle'){ dgHandle(dr, raw, e.shiftKey); dgCanvas(); return; }
  if (dr.kind === 'marq'){ DG.marq.x1 = raw[0]; DG.marq.y1 = raw[1]; const m = DG.marq, x0 = Math.min(m.x0, m.x1), x1 = Math.max(m.x0, m.x1), y0 = Math.min(m.y0, m.y1), y1 = Math.max(m.y0, m.y1);
    DG.sel = dr.add.concat(dgCur().els.filter(el => !el.hidden && !dr.add.includes(el.id)).filter(el => { const b = drawBox(el); return b.x < x1 && b.x + b.w > x0 && b.y < y1 && b.y + b.h > y0; }).map(el => el.id)); dgCanvas(); }
});
document.addEventListener('pointerup', () => {
  const dr = DG.drag; if (!dr) return; DG.drag = null;
  if (dr.kind === 'create'){
    const el = dr.el, t = dr.tool, P = DG_PARTS.find(x => x[0] === t) || [], o = P[3] || {};
    if (!dr.moved){ // a click: use a standard size
      if (DG_BOX_TOOLS.includes(t)){ el.w = o.w || 80; el.h = o.h || 50; }
      else if (DG_TWO_TOOLS.includes(t)){ el.x2 = el.x1 + (t === 'dim' ? 120 : 100); el.y2 = el.y1; }
      else if (t === 'pen'){ dgCur().els = dgCur().els.filter(x => x !== el); DG.sel = []; }
    }
    if (t === 'text'){ DG.tool = 'select'; dgCommit(); dgCanvas(); dgPanel(); dgToolbar(); const f = $('#dg-panel [data-dp=text]'); if (f){ f.focus(); f.select(); } return; }
    if (!DG.keep && t !== 'pen'){ DG.tool = 'select'; dgToolbar(); }
  }
  if (dr.kind === 'marq'){ DG.marq = null; }
  dgCommit(); dgCanvas(); dgPanel();
});
function dgToolbar(){ $$('.dg-tool').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === DG.tool)); const st = $('#dg-stage'); if (st) st.dataset.tool = DG.tool; }
function dgPolyEnd(close){
  const pl = DG.poly; if (!pl) return; DG.poly = null;
  const d = dgCur(); if (pl.el.pts.length < 2){ d.els = d.els.filter(e => e !== pl.el); DG.sel = []; }
  else { pl.el.closed = close !== false && pl.el.pts.length > 2; if (!pl.el.closed) pl.el.fill = 'none'; }
  DG.tool = 'select'; dgToolbar(); dgCommit(); dgCanvas(); dgPanel();
}
function dgDbl(e){ if (DG.poly){ e.preventDefault(); const p = DG.poly.el.pts; if (p.length > 2 && Math.hypot(p[p.length - 1][0] - p[p.length - 2][0], p[p.length - 1][1] - p[p.length - 2][1]) < 1) p.pop(); dgPolyEnd(true); return; }
  const g = e.target.closest('[data-eid]'); if (!g) return; const el = dgEl(g.dataset.eid); if (!el) return;
  const f = $(`#dg-panel [data-dp=${el.t === 'text' ? 'text' : 'label'}]`); if (f){ f.focus(); f.select(); } }
function dgPickImage(p){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => { const f = inp.files[0]; if (!f) return; const src = await readImage(f); const im = new Image(); im.onload = () => { const d = dgCur(), s = Math.min(1, d.w * 0.8 / im.naturalWidth, d.h * 0.8 / im.naturalHeight); const el = Object.assign(dgNewEl('image', p), {w:Math.round(im.naturalWidth * s), h:Math.round(im.naturalHeight * s), src}); d.els.unshift(el); DG.sel = [el.id]; DG.tool = 'select'; dgToolbar(); dgCommit(); dgCanvas(); dgPanel(); }; im.src = src; };
  inp.click();
}

/* ---------- Properties panel ---------- */
const DG_COLORS = ['#1e293b', '#1d4ed8', '#dc2626', '#059669', '#d97706', '#7c3aed', '#64748b', '#ffffff'];
const DG_FILLS = ['none', '#ffffff', '#fef3c7', '#e0e7ff', '#dcfce7', '#fee2e2', '#f1f5f9', '#cbd5e1'];
const DG_SYMS = ['θ', 'Δ', 'μ', 'Σ', 'α', 'β', 'ω', 'λ', 'π', 'φ', '°', '²', '·', '→', '⊥', '∥', '±', '_', '^'];
function dgField(k, label, kind, val, extra){
  const v = val ?? '';
  if (kind === 'num') return `<label class="dg-f"><span>${label}</span><input class="inp sm" type="number" step="any" data-dp="${k}" data-num="1" value="${esc(v)}"${extra || ''}></label>`;
  if (kind === 'text') return `<label class="dg-f wide"><span>${label}</span><input class="inp sm" data-dp="${k}" value="${esc(v)}"${extra || ''}></label>`;
  if (kind === 'area') return `<label class="dg-f wide"><span>${label}</span><textarea class="inp sm" rows="2" data-dp="${k}">${esc(v)}</textarea></label>`;
  if (kind === 'bool') return `<label class="tog sm dg-f wide"><input type="checkbox" data-dp="${k}" data-bool="1"${v ? ' checked' : ''}>${label}</label>`;
  if (kind === 'sel') return `<label class="dg-f"><span>${label}</span><select class="inp sm" data-dp="${k}">${extra.map(([a, b]) => `<option value="${esc(a)}"${String(v) === String(a) ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select></label>`;
  if (kind === 'color' || kind === 'fill'){ const list = kind === 'fill' ? DG_FILLS : DG_COLORS; return `<div class="dg-f wide"><span>${label}</span><div class="dg-sw">${list.map(c => `<button class="dg-c${String(v) === c ? ' on' : ''}" data-act="dg-color" data-k="${k}" data-c="${c}" style="background:${c === 'none' ? 'repeating-linear-gradient(45deg,#fff 0 4px,#e2e8f0 4px 8px)' : c}" title="${c === 'none' ? 'No fill' : c}" aria-label="${c === 'none' ? 'No fill' : 'Color ' + c}"></button>`).join('')}<input type="color" data-dp="${k}" value="${/^#[0-9a-f]{6}$/i.test(v) ? v : '#000000'}" aria-label="${label}: pick any color"></div></div>`; }
  return '';
}
function dgPanel(){
  const box = $('#dg-panel'), d = dgCur(); if (!box || !d) return;
  const s = dgSelEls(), F2 = (...a) => a.join('');
  const syms = `<div class="dg-syms" aria-label="Insert a symbol">${DG_SYMS.map(c => `<button class="btn xs" data-act="dg-sym" data-s="${c}" title="${c === '_' ? 'Subscript: F_g or F_{net}' : c === '^' ? 'Superscript: m/s^2' : 'Insert ' + c}">${c}</button>`).join('')}</div>`;
  const style = el => {
    const t = el.t, fillable = ['rect', 'ellipse', 'cart', 'poly', 'pen', 'incline', 'pulley', 'meter', 'bulb', 'charge', 'lens', 'dot'].includes(t);
    return F2(t !== 'text' && t !== 'image' ? dgField('stroke', 'Line color', 'color', el.stroke || DRAW_INK) : '', t === 'text' ? dgField('fill', 'Text color', 'color', el.fill || DRAW_INK) : fillable ? dgField('fill', 'Fill', 'fill', el.fill || 'none') : '',
      t !== 'text' && t !== 'image' ? dgField('sw', 'Line width', 'num', el.sw ?? 2, ' min="0.5" max="12"') + dgField('dash', 'Line style', 'sel', el.dash || '', [['', 'Solid'], ['7 5', 'Dashed'], ['2 4', 'Dotted'], ['10 4 2 4', 'Dash-dot']]) : '',
      dgField('op', 'Opacity', 'num', el.op ?? 1, ' min="0.1" max="1" step="0.1"'), dgRotatable(el) ? dgField('rot', 'Rotate (°)', 'num', el.rot || 0) : '');
  };
  const labelF = (el, nm = 'Label') => F2(dgField('label', nm, 'text', el.label, ' placeholder="e.g. F_g or {m} kg"'), dgField('lfs', 'Label size', 'num', el.lfs ?? 16), dgField('lcolor', 'Label color', 'color', el.lcolor || el.stroke || DRAW_INK), dgField('bold', 'Bold', 'bool', el.bold), dgField('italic', 'Italic', 'bool', el.italic));
  const geo = {
    rect:el => F2(dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), dgField('w', 'Width', 'num', el.w), dgField('h', 'Height', 'num', el.h), dgField('rx', 'Rounded corners', 'num', el.rx || 0), labelF(el, 'Label inside')),
    ellipse:el => F2(dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), dgField('w', 'Width', 'num', el.w), dgField('h', 'Height', 'num', el.h), labelF(el, 'Label inside')),
    cart:el => F2(dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), dgField('w', 'Width', 'num', el.w), dgField('h', 'Height', 'num', el.h), labelF(el, 'Label')),
    line:el => F2(dgField('x1', 'Start X', 'num', el.x1), dgField('y1', 'Start Y', 'num', el.y1), dgField('x2', 'End X', 'num', el.x2), dgField('y2', 'End Y', 'num', el.y2), dgField('a0', 'Arrowhead at start', 'bool', el.a0), dgField('a1', 'Arrowhead at end', 'bool', el.a1), dgField('hs', 'Arrowhead size', 'num', el.hs ?? ''), labelF(el), dgField('lx', 'Label nudge X', 'num', el.lx || 0), dgField('ly', 'Label nudge Y', 'num', el.ly || 0)),
    vector:el => F2(dgField('x', 'Tail X', 'num', el.x), dgField('y', 'Tail Y', 'num', el.y), dgField('len', 'Length', 'num', el.len), dgField('ang', 'Angle (° from +x, up is 90)', 'num', el.ang), labelF(el), dgField('lpos', 'Label at', 'sel', el.lpos || 'head', [['head', 'Head'], ['mid', 'Middle (beside)'], ['tail', 'Tail (beside)']]), dgField('lgap', 'Label gap', 'num', el.lgap ?? 14), dgField('lx', 'Label nudge X', 'num', el.lx || 0), dgField('ly', 'Label nudge Y', 'num', el.ly || 0), dgField('hs', 'Arrowhead size', 'num', el.hs ?? ''), dgField('tailDot', 'Dot at the tail', 'bool', el.tailDot),
      (() => { const vs = dgCur().els.filter(v => v.t === 'vector' && v.id !== el.id), opts = [['', 'Nothing (use the numbers above)']].concat(vs.map((v, i) => [v.id, `Vector ${v.label || i + 1}`])); return vs.length ? `<details class="dg-more"${el.from || el.to ? ' open' : ''}><summary>Head to tail</summary><p class="help m-0">Attach this arrow to others so a sum stays connected when the numbers change.</p>${F2(dgField('from', 'Tail starts at the head of', 'sel', el.from || '', opts), dgField('to', 'Head ends at the head of (resultant)', 'sel', el.to || '', opts))}</details>` : ''; })(),
      `<details class="dg-more"${el.comps ? ' open' : ''}><summary>Components</summary>${F2(dgField('comps', 'Show x and y components (dashed)', 'bool', el.comps), dgField('cxl', 'x label', 'text', el.cxl), dgField('cyl', 'y label', 'text', el.cyl), dgField('ccolor', 'Component color', 'color', el.ccolor || '#64748b'))}</details>`,
      `<details class="dg-more"${el.lenExpr || el.angExpr ? ' open' : ''}><summary>Tie to question numbers</summary><p class="help m-0">Use a variable or formula, like <code>F</code> or <code>v0*cosd(th)</code>. The arrow is redrawn for each version. Blank uses the length and angle above.</p>${F2(dgField('lenExpr', 'Length from', 'text', el.lenExpr, ' placeholder="e.g. F"'), dgField('scale', 'Pixels per unit', 'num', el.scale ?? 1), dgField('angExpr', 'Angle from', 'text', el.angExpr, ' placeholder="e.g. theta"'))}</details>`),
    text:el => F2(dgField('text', 'Text (Enter for a new line)', 'area', el.text), dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), dgField('fs', 'Size', 'num', el.fs ?? 16), dgField('anchor', 'Align', 'sel', el.anchor || 'start', [['start', 'Left'], ['middle', 'Center'], ['end', 'Right']]), dgField('font', 'Font', 'sel', el.font || '', [['', 'Same as diagram'], ['Georgia,serif', 'Serif'], ['Arial,Helvetica,sans-serif', 'Sans'], ['"Courier New",monospace', 'Typewriter'], ['"Comic Sans MS","Chalkboard SE",cursive', 'Handwritten']]), dgField('bold', 'Bold', 'bool', el.bold), dgField('italic', 'Italic', 'bool', el.italic)),
    poly:el => F2(dgField('closed', 'Closed shape', 'bool', el.closed !== false), el.closed === false ? dgField('a1', 'Arrowhead at end', 'bool', el.a1) : '', `<p class="help m-0 wide">Drag the round handles to move corners. ${(el.pts || []).length} points.</p>`),
    pen:() => `<p class="help m-0 wide">Freehand line. Drag to move it.</p>`,
    incline:el => F2(dgField('x', 'Bottom corner X', 'num', el.x), dgField('y', 'Bottom Y', 'num', el.y), dgField('w', 'Base length', 'num', el.w), dgField('ang', 'Angle (°)', 'num', el.ang), dgField('flip', 'Slope down to the right', 'bool', el.flip), dgField('arc', 'Show angle mark', 'bool', el.arc !== false), dgField('ar', 'Angle mark size', 'num', el.ar ?? 34), dgField('square', 'Right-angle box', 'bool', el.square), labelF(Object.assign({}, el, {label:el.label ?? 'θ'}), 'Angle label')),
    ground:el => F2(dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), dgField('w', 'Length', 'num', el.w), dgField('hatch', 'Hatch depth (0 = none)', 'num', el.hatch ?? 10), dgField('gap', 'Hatch spacing', 'num', el.gap ?? 10)),
    spring:el => F2(geo.line(el).split('<label class="tog')[0], dgField('coils', 'Coils', 'num', el.coils ?? 8), dgField('amp', 'Coil width', 'num', el.amp ?? 10), labelF(el)),
    resistor:el => F2(dgField('coils', 'Zigzags', 'num', el.coils ?? 3), dgField('amp', 'Zigzag height', 'num', el.amp ?? 8), labelF(el)),
    battery:el => F2(dgField('cells', 'Cells', 'num', el.cells ?? 1, ' min="1" max="6"'), dgField('signs', 'Show + and −', 'bool', el.signs !== false), labelF(el)),
    capacitor:el => labelF(el), switch:el => F2(dgField('closed', 'Closed', 'bool', el.closed), labelF(el)),
    rope:el => geo.line(el),
    dim:el => F2(dgField('off', 'Offset from the object', 'num', el.off || 0), dgField('hs', 'Arrowhead size', 'num', el.hs ?? ''), dgField('lbg', 'Label background', 'fill', el.lbg || '#ffffff'), labelF(el, 'Label (e.g. {d} m)')),
    dot:el => F2(dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), dgField('r', 'Radius', 'num', el.r), labelF(el)),
    pulley:el => F2(dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), dgField('r', 'Radius', 'num', el.r), dgField('mount', 'Mount length', 'num', el.mount || 0), labelF(el)),
    meter:el => F2(dgField('letter', 'Letter', 'text', el.letter || 'V'), dgField('r', 'Radius', 'num', el.r), labelF(el)),
    bulb:el => F2(dgField('r', 'Radius', 'num', el.r), labelF(el)),
    charge:el => F2(dgField('sign', 'Sign', 'sel', el.sign || '+', [['+', 'Positive (+)'], ['-', 'Negative (−)']]), dgField('r', 'Radius', 'num', el.r), labelF(el)),
    arc:el => F2(dgField('x', 'Center X', 'num', el.x), dgField('y', 'Center Y', 'num', el.y), dgField('r', 'Radius', 'num', el.r), dgField('a0', 'From angle (°)', 'num', el.a0), dgField('a1', 'To angle (°)', 'num', el.a1), dgField('a1h', 'Arrowhead (rotation)', 'bool', el.a1h), dgField('lgap', 'Label distance', 'num', el.lgap ?? 12), labelF(el)),
    axes:el => F2(dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), dgField('w', 'Width', 'num', el.w), dgField('h', 'Height', 'num', el.h), dgField('xl', 'Horizontal label', 'text', el.xl), dgField('yl', 'Vertical label', 'text', el.yl), dgField('ticks', 'Tick marks', 'num', el.ticks ?? 6), dgField('grid', 'Grid lines', 'bool', el.grid), dgField('ox', 'Origin across (0–1)', 'num', el.ox ?? 0, ' step="0.1" min="0" max="1"'), dgField('oy', 'Origin up (0–1)', 'num', el.oy ?? 0, ' step="0.1" min="0" max="1"'), dgField('lfs', 'Label size', 'num', el.lfs ?? 14)),
    wave:el => F2(dgField('x', 'Start X', 'num', el.x), dgField('y', 'Center Y', 'num', el.y), dgField('w', 'Length', 'num', el.w), dgField('amp', 'Amplitude', 'num', el.amp), dgField('wl', 'Wavelength', 'num', el.wl), dgField('phase', 'Phase (°)', 'num', el.phase || 0), dgField('kind', 'Shape', 'sel', el.kind || '', [['', 'Sine'], ['square', 'Square'], ['triangle', 'Triangle']]), dgField('axis', 'Center line', 'bool', el.axis !== false), dgField('ampExpr', 'Amplitude from a variable', 'text', el.ampExpr, ' placeholder="optional, e.g. A*10"')),
    lens:el => F2(dgField('x', 'X', 'num', el.x), dgField('y', 'Axis Y', 'num', el.y), dgField('h', 'Height', 'num', el.h), dgField('kind', 'Type', 'sel', el.kind || '', [['', 'Converging (convex)'], ['diverging', 'Diverging (concave)']]), dgField('f', 'Focal length (pixels, 0 hides F)', 'num', el.f || 0), dgField('fExpr', 'Focal length from a variable', 'text', el.fExpr, ' placeholder="optional, e.g. f"'), dgField('scale', 'Pixels per unit', 'num', el.scale ?? 1), dgField('axis', 'Principal axis', 'bool', el.axis !== false), dgField('axisLen', 'Axis half-length', 'num', el.axisLen ?? 150), labelF(el)),
    image:el => F2(dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), dgField('w', 'Width', 'num', el.w), dgField('h', 'Height', 'num', el.h), dgField('fit', 'Fit', 'sel', el.fit || '', [['', 'Keep shape'], ['stretch', 'Stretch to box']]), `<button class="btn sm wide" data-act="dg-img-replace">Replace picture…</button>`),
  };
  ['spring', 'resistor', 'battery', 'capacitor', 'switch', 'dim'].forEach(t => { const g = geo[t]; if (t !== 'spring') geo[t] = el => F2(dgField('x1', 'Start X', 'num', el.x1), dgField('y1', 'Start Y', 'num', el.y1), dgField('x2', 'End X', 'num', el.x2), dgField('y2', 'End Y', 'num', el.y2), g(el)); });
  geo.spring = el => F2(dgField('x1', 'Start X', 'num', el.x1), dgField('y1', 'Start Y', 'num', el.y1), dgField('x2', 'End X', 'num', el.x2), dgField('y2', 'End Y', 'num', el.y2), dgField('coils', 'Coils', 'num', el.coils ?? 8), dgField('amp', 'Coil width', 'num', el.amp ?? 10), labelF(el));
  const arrange = `<div class="dg-row"><button class="btn xs" data-act="dg-order" data-o="front" title="Bring to front (Ctrl+])">⇈ Front</button><button class="btn xs" data-act="dg-order" data-o="up" title="Forward (])">↑</button><button class="btn xs" data-act="dg-order" data-o="down" title="Backward ([)">↓</button><button class="btn xs" data-act="dg-order" data-o="back" title="Send to back (Ctrl+[)">⇊ Back</button></div>
    <div class="dg-row"><button class="btn xs" data-act="dg-dup" title="Ctrl+D">Duplicate</button><button class="btn xs" data-act="dg-copy" title="Ctrl+C">Copy</button><button class="btn xs" data-act="dg-lock">${s.every(e => e.lock) ? 'Unlock' : 'Lock'}</button><button class="btn xs" data-act="dg-delel" style="color:#b91c1c" title="Delete">Delete</button></div>`;
  const showF = el => dgField('show', 'Show on', 'sel', el.show || '', [['', 'Test and key'], ['key', 'Answer key only'], ['exam', 'Test only (hidden on key)']]);
  let h = '';
  if (s.length === 1){
    const el = s[0], nm = DG_NAMES[el.t === 'line' && el.a1 ? 'arrow' : el.t] || el.t;
    h = `<div class="dg-ph"><b>${esc(nm)}</b>${el.lock ? ' <span class="help">locked</span>' : ''}</div>${arrange}<div class="dg-fields">${(geo[el.t] || (() => ''))(el)}${['text', 'label', 'lenExpr'].some(k => k in el) || ['rect', 'vector', 'line', 'dim', 'text'].includes(el.t) ? syms : ''}${style(el)}${showF(el)}</div>
      <p class="help m-0">Labels: <code>F_g</code> makes a subscript, <code>F_{net}</code> a longer one, <code>m/s^2</code> a superscript, <code>{m}</code> shows a question’s number.</p>`;
  } else if (s.length > 1){
    h = `<div class="dg-ph"><b>${s.length} selected</b></div>${arrange}
      <div class="dg-row"><span class="help">Align</span>${[['l', '⇤ Left'], ['c', 'Center'], ['r', 'Right ⇥'], ['t', '⤒ Top'], ['m', 'Middle'], ['b', 'Bottom ⤓']].map(([k, l]) => `<button class="btn xs" data-act="dg-align" data-a="${k}">${l}</button>`).join('')}</div>
      ${s.length > 2 ? `<div class="dg-row"><span class="help">Spread out</span><button class="btn xs" data-act="dg-align" data-a="dh">Evenly across</button><button class="btn xs" data-act="dg-align" data-a="dv">Evenly down</button></div>` : ''}
      <div class="dg-fields">${dgField('stroke', 'Line color', 'color', s[0].stroke || DRAW_INK)}${dgField('fill', 'Fill', 'fill', s[0].fill || 'none')}${dgField('sw', 'Line width', 'num', s[0].sw ?? 2)}${dgField('dash', 'Line style', 'sel', s[0].dash || '', [['', 'Solid'], ['7 5', 'Dashed'], ['2 4', 'Dotted'], ['10 4 2 4', 'Dash-dot']])}${dgField('lfs', 'Label size', 'num', s[0].lfs ?? 16)}${showF(s[0])}</div>`;
  } else {
    h = `<div class="dg-ph"><b>Diagram</b></div><div class="dg-fields">
      <label class="dg-f"><span>Width</span><input class="inp sm" type="number" data-dd2="w" value="${d.w}" min="60" max="1600"></label><label class="dg-f"><span>Height</span><input class="inp sm" type="number" data-dd2="h" value="${d.h}" min="40" max="1600"></label>
      <label class="dg-f"><span>Grid size</span><input class="inp sm" type="number" data-dd2="grid" value="${d.grid || 10}" min="2" max="100"></label>
      <label class="dg-f"><span>Font</span><select class="inp sm" data-dd2="font">${[['', 'Serif (matches tests)'], ['Arial,Helvetica,sans-serif', 'Sans'], ['"Comic Sans MS","Chalkboard SE",cursive', 'Handwritten']].map(([a, b]) => `<option value="${esc(a)}"${(d.font || '') === a ? ' selected' : ''}>${b}</option>`).join('')}</select></label>
      <div class="dg-f wide"><span>Background</span><div class="dg-sw">${['#ffffff', 'none', '#f8fafc', '#fffbeb'].map(c => `<button class="dg-c${(d.bg || '#ffffff') === c ? ' on' : ''}" data-act="dg-bg" data-c="${c}" style="background:${c === 'none' ? 'repeating-linear-gradient(45deg,#fff 0 4px,#e2e8f0 4px 8px)' : c}" aria-label="${c === 'none' ? 'Transparent' : c}"></button>`).join('')}</div></div>
      <label class="dg-f wide"><span>Description for screen readers</span><input class="inp sm" data-dd2="alt" value="${esc(d.alt || '')}" placeholder="${esc(d.name)}"></label>
      <label class="tog sm dg-f wide"><input type="checkbox" data-dd2="fit"${d.fit ? ' checked' : ''}>On tests, shrink-wrap around the drawing (for arrows whose size follows the numbers)</label>
      <button class="btn xs wide" data-act="dg-crop" title="Shrink the canvas to fit what you drew">Trim canvas to the drawing</button></div>
      <p class="help m-0" style="margin-top:.5rem">Pick a tool on the left, then click or drag on the canvas. Hold Shift for straight lines, squares and 45° angles. Ctrl+Z undoes.</p>`;
  }
  const layers = (d.els || []).slice().reverse();
  h += `<details class="dg-layers" ${S.ui.dgLayers !== false ? 'open' : ''}><summary>Layers <span class="help">${layers.length}</span></summary><div class="dg-lyr">${layers.map(el => { const nm = DG_NAMES[el.t === 'line' && el.a1 ? 'arrow' : el.t] || el.t, tx = String(el.text || el.label || '').slice(0, 18); return `<div class="dg-ly${DG.sel.includes(el.id) ? ' on' : ''}"><button class="dg-ly-n" data-act="dg-sel" data-id="${el.id}">${esc(nm)}${tx ? ` <span class="help">${esc(tx)}</span>` : ''}${el.show === 'key' ? ' <span class="dg-key">key</span>' : ''}</button><button class="dg-ly-b" data-act="dg-vis" data-id="${el.id}" aria-label="${el.hidden ? 'Show' : 'Hide'} ${esc(nm)}" title="${el.hidden ? 'Show' : 'Hide'}">${el.hidden ? '◌' : '◉'}</button><button class="dg-ly-b" data-act="dg-lk" data-id="${el.id}" aria-label="${el.lock ? 'Unlock' : 'Lock'} ${esc(nm)}" title="${el.lock ? 'Unlock' : 'Lock'}">${el.lock ? '🔒' : '·'}</button></div>`; }).join('') || '<p class="help m-0">Nothing drawn yet.</p>'}</div></details>`;
  box.innerHTML = h;
}
document.addEventListener('focusin', e => { if (e.target.closest && e.target.closest('#dg-panel') && /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'color' && e.target.type !== 'checkbox') DG.lastField = e.target; });
function dgPanelInput(e, commit){
  const t = e.target, d = dgCur(); if (!d) return;
  if (t.dataset.dd2){ const k = t.dataset.dd2; d[k] = t.type === 'checkbox' ? t.checked : ['w', 'h', 'grid'].includes(k) ? Math.max(+t.min || 1, +t.value || 0) : t.value; if (commit) dgCommit(); dgCanvas(); return; }
  const k = t.dataset.dp; if (!k) return;
  const v = t.dataset.bool ? t.checked : t.dataset.num ? (t.value === '' ? '' : +t.value) : t.value;
  dgSelEls().forEach(el => { if (k === 'closed' && el.t === 'poly' && !v) el.fill = 'none'; el[k] = v; });
  if (commit){ dgCommit(); if (t.dataset.bool || t.tagName === 'SELECT' || t.type === 'color') dgPanel(); }
  dgCanvas();
}
document.addEventListener('input', e => { if (e.target.closest && e.target.closest('#dg-panel')) dgPanelInput(e, false); });
document.addEventListener('change', e => { if (e.target.closest && e.target.closest('#dg-panel')) dgPanelInput(e, true); });
function dgAlign(a){
  const s = dgSelEls().filter(e => !e.lock); if (s.length < 2) return;
  const bs = s.map(drawBox), x0 = Math.min(...bs.map(b => b.x)), x1 = Math.max(...bs.map(b => b.x + b.w)), y0 = Math.min(...bs.map(b => b.y)), y1 = Math.max(...bs.map(b => b.y + b.h));
  if (a === 'dh' || a === 'dv'){
    const ix = s.map((el, i) => i).sort((i, j) => a === 'dh' ? bs[i].x - bs[j].x : bs[i].y - bs[j].y), tot = ix.reduce((q, i) => q + (a === 'dh' ? bs[i].w : bs[i].h), 0), gap = ((a === 'dh' ? x1 - x0 : y1 - y0) - tot) / (s.length - 1);
    let pos = a === 'dh' ? x0 : y0; ix.forEach(i => { const o = clone(s[i]); dgMoveEl(s[i], o, a === 'dh' ? pos - bs[i].x : 0, a === 'dv' ? pos - bs[i].y : 0); pos += (a === 'dh' ? bs[i].w : bs[i].h) + gap; });
  } else s.forEach((el, i) => { const b = bs[i], o = clone(el);
    const dx = a === 'l' ? x0 - b.x : a === 'r' ? x1 - (b.x + b.w) : a === 'c' ? (x0 + x1) / 2 - (b.x + b.w / 2) : 0, dy = a === 't' ? y0 - b.y : a === 'b' ? y1 - (b.y + b.h) : a === 'm' ? (y0 + y1) / 2 - (b.y + b.h / 2) : 0; dgMoveEl(el, o, dx, dy); });
  dgCommit(); dgCanvas(); dgPanel();
}
function dgOrder(o){
  const d = dgCur(), ids = new Set(DG.sel), sel = d.els.filter(e => ids.has(e.id)), rest = d.els.filter(e => !ids.has(e.id));
  if (o === 'front') d.els = rest.concat(sel); else if (o === 'back') d.els = sel.concat(rest);
  else { const a = d.els.slice(); if (o === 'up') for (let i = a.length - 2; i >= 0; i--){ if (ids.has(a[i].id) && !ids.has(a[i + 1].id)) [a[i], a[i + 1]] = [a[i + 1], a[i]]; } else for (let i = 1; i < a.length; i++){ if (ids.has(a[i].id) && !ids.has(a[i - 1].id)) [a[i], a[i - 1]] = [a[i - 1], a[i]]; } d.els = a; }
  dgCommit(); dgCanvas(); dgPanel();
}
function dgPaste(list, off){
  const d = dgCur(); if (!d || !list || !list.length) return;
  const n = list.map(e => { const c = clone(e); c.id = elId(); dgMoveEl(c, clone(e), off, off); return c; });
  d.els.push(...n); DG.sel = n.map(e => e.id); dgCommit(); dgCanvas(); dgPanel();
}
function dgDelete(){ const d = dgCur(); if (!DG.sel.length) return; d.els = d.els.filter(e => !DG.sel.includes(e.id) || e.lock); DG.sel = DG.sel.filter(id => d.els.some(e => e.id === id)); dgCommit(); dgCanvas(); dgPanel(); }
function dgCrop(){
  const d = dgCur(); if (!d.els.length) return;
  const bs = d.els.filter(e => !e.hidden).map(drawBox), pad = 14;
  const x0 = Math.floor(Math.min(...bs.map(b => b.x)) - pad), y0 = Math.floor(Math.min(...bs.map(b => b.y)) - pad - 10), x1 = Math.ceil(Math.max(...bs.map(b => b.x + b.w)) + pad), y1 = Math.ceil(Math.max(...bs.map(b => b.y + b.h)) + pad + 10);
  d.els.forEach(el => dgMoveEl(el, clone(el), -x0, -y0)); d.w = Math.max(60, x1 - x0); d.h = Math.max(40, y1 - y0); dgCommit(); dgCanvas(); dgPanel();
}
async function dgForces(){
  const d = dgCur(), s = dgSelEls()[0], c = s ? dgCenter(s) : [d.w / 2, d.h / 2];
  const slope0 = s && s.rot ? +s.rot : 0;
  const rows = [['g', 'Gravity (weight)', 'F_g', 270, 1], ['n', 'Normal force', 'F_N', 90, 1], ['a', 'Applied force', 'F_a', 0, 1], ['f', 'Friction', 'F_f', 180, 1], ['t', 'Tension', 'T', 90, 0], ['air', 'Air resistance', 'F_air', 90, 0], ['s', 'Spring force', 'F_s', 180, 0], ['e', 'Electric force', 'F_e', 0, 0]];
  const r = await modal({title:'Add forces', wide:true, body:`<div class="grid gap-3"><p class="help m-0">Arrows start at the center of ${s ? 'the selected object' : 'the canvas'}. Angles are measured from the right (+x), counterclockwise. Change any of them later by dragging the arrow tip.</p>
    <div class="grid grid-cols-2 gap-3">${F('Surface tilt (° , 0 = flat)', `<input class="inp" type="number" id="fz-slope" value="${slope0}">`)}${F('Arrow length', `<input class="inp" type="number" id="fz-len" value="70">`)}</div>
    <table class="w-full text-sm"><thead><tr><th></th><th class="text-left">Force</th><th class="text-left">Label</th><th class="text-left">Angle</th></tr></thead><tbody>${rows.map(([k, n, l, a, on]) => `<tr><td><input type="checkbox" class="fz-on" data-k="${k}"${on ? ' checked' : ''} aria-label="${n}"></td><td>${n}</td><td><input class="inp sm" data-l="${k}" value="${l}" aria-label="${n} label"></td><td><input class="inp sm" type="number" data-a="${k}" value="${a}" style="width:80px" aria-label="${n} angle"></td></tr>`).join('')}</tbody></table>
    <label class="tog"><input type="checkbox" id="fz-key">Show these arrows on the answer key only (students draw them)</label>
    <label class="tog"><input type="checkbox" id="fz-dot"${s ? '' : ' checked'}>Add a dot for the object</label></div>`,
    onOpen:root => { const sl = $('#fz-slope', root); sl.oninput = () => { const th = +sl.value || 0; const set = (k, a) => { $(`[data-a=${k}]`, root).value = a; }; set('n', 90 + th); set('f', 180 + th); set('a', th); }; if (slope0) sl.oninput(); },
    actions:[{label:'Cancel', value:null}, {label:'Add forces', kind:'primary', run:root => ({len:+$('#fz-len', root).value || 70, key:$('#fz-key', root).checked, dot:$('#fz-dot', root).checked, list:$$('.fz-on', root).filter(x => x.checked).map(x => ({label:$(`[data-l=${x.dataset.k}]`, root).value, ang:+$(`[data-a=${x.dataset.k}]`, root).value || 0}))})}]});
  if (!r) return;
  const add = r.list.map(f => ({id:elId(), t:'vector', x:DR(c[0]), y:DR(c[1]), len:f.label === 'F_g' ? r.len : r.len, ang:((f.ang % 360) + 360) % 360, label:f.label, stroke:'#1d4ed8', sw:2.5, show:r.key ? 'key' : ''}));
  if (r.dot) add.unshift({id:elId(), t:'dot', x:DR(c[0]), y:DR(c[1]), r:5});
  d.els.push(...add); DG.sel = add.map(e => e.id); dgCommit(); dgCanvas(); dgPanel();
}
document.addEventListener('keydown', e => {
  if (S.ui.ws !== 'draw' || !dgCur() || $('#modal-root').innerHTML) return;
  const tg = e.target, typing = /INPUT|TEXTAREA|SELECT/.test(tg.tagName) || tg.isContentEditable;
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (mod && k === 'z' && !typing){ e.preventDefault(); e.shiftKey ? dgRedo() : dgUndo(); return; }
  if (mod && k === 'y' && !typing){ e.preventDefault(); dgRedo(); return; }
  if (typing) return;
  if (DG.poly && (e.key === 'Enter' || e.key === 'Escape')){ e.preventDefault(); dgPolyEnd(e.key === 'Enter'); return; }
  if (mod && k === 'd'){ e.preventDefault(); dgPaste(dgSelEls(), 10); return; }
  if (mod && k === 'c'){ DG.clip = clone(dgSelEls()); return; }
  if (mod && k === 'x'){ DG.clip = clone(dgSelEls()); dgDelete(); return; }
  if (mod && k === 'v'){ e.preventDefault(); dgPaste(DG.clip, 20); return; }
  if (mod && k === 'a'){ e.preventDefault(); DG.sel = dgCur().els.filter(x => !x.hidden).map(x => x.id); dgCanvas(); dgPanel(); return; }
  if (e.key === '[' || e.key === ']'){ e.preventDefault(); dgOrder(e.key === ']' ? (mod ? 'front' : 'up') : (mod ? 'back' : 'down')); return; }
  if (e.key === 'Delete' || e.key === 'Backspace'){ e.preventDefault(); dgDelete(); return; }
  if (e.key === 'Escape'){ if (DG.tool !== 'select'){ DG.tool = 'select'; dgToolbar(); } else DG.sel = []; dgCanvas(); dgPanel(); return; }
  if (/^Arrow/.test(e.key) && DG.sel.length){ e.preventDefault(); const st = e.shiftKey ? 10 : 1, dx = e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0, dy = e.key === 'ArrowUp' ? -st : e.key === 'ArrowDown' ? st : 0; dgSelEls().filter(x => !x.lock).forEach(el => dgMoveEl(el, clone(el), dx, dy)); dgCanvas(); clearTimeout(DG.nudgeT); DG.nudgeT = setTimeout(() => { dgCommit(); dgPanel(); }, 400); return; }
  if (!mod && !e.altKey && DG_KEYS[k]){ DG.tool = DG_KEYS[k]; dgToolbar(); dgCanvas(); return; }
  if (!mod && k === 'g'){ const d = dgCur(); d.snap = d.snap === false; dgCommit(); renderDraw(); toast(d.snap ? 'Snap to grid on' : 'Snap to grid off'); }
});
Object.assign(ACT, {
  'dg-new':async () => { const d = await dgNewDialog(); if (d) dgOpen(d.id); },
  'dg-open':b => dgOpen(b.dataset.id),
  'dg-unit':b => { S.ui.dgUnit = b.dataset.u; saveSoon(); renderDraw(); },
  'dg-close':() => { dgCommit(); const back = S.ui.drawBack; S.ui.drawId = ''; S.ui.drawBack = ''; DG.sel = []; saveSoon(); if (back && S.bank.some(q => q.id === back)){ setWs('bank'); selectQ(back); renderBank(); } else renderDraw(); },
  'dg-use':b => dgUseDialog(b.dataset.id),
  'dg-dup':b => { if (b.dataset.id){ const o = DRAW_LIB[b.dataset.id]; if (!o) return; const now = new Date().toISOString(); S.diagrams.push(Object.assign(clone(o), {id:dgId(), name:o.name + ' (copy)', created:now, updated:now, starter:false})); drawSync(); saveSoon(); renderDraw(); toast('Duplicated', 'success'); } else dgPaste(dgSelEls(), 10); },
  'dg-rename':async b => { const d = DRAW_LIB[b.dataset.id]; if (!d) return;
    const r = await modal({title:'Rename or move', body:`<div class="grid gap-3">${F('Name', `<input class="inp" id="dr-n" value="${esc(d.name)}">`)}${F('Unit', `<select class="inp" id="dr-u">${DG_UNITS().map(u => `<option${u === d.unit ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select>`)}</div>`, actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => ({n:$('#dr-n', root).value.trim(), u:$('#dr-u', root).value})}]});
    if (!r) return; d.name = r.n || d.name; d.unit = r.u; d.updated = new Date().toISOString(); saveSoon(); renderDraw(); },
  'dg-del':async b => { const d = DRAW_LIB[b.dataset.id]; if (!d) return; const uses = dgUses(d.id);
    if (!await confirmBox(`Delete “${d.name}”?`, uses.length ? `It is the picture on ${uses.length} question${uses.length === 1 ? '' : 's'}. Those questions will have no picture.` : 'This can’t be undone, except by restoring a backup.', 'Delete', true)) return;
    uses.forEach(q => { q.image = Object.assign({}, q.image, {mode:'none', drawId:''}); }); S.diagrams = S.diagrams.filter(x => x.id !== d.id); drawSync(); S.dirty = true; saveSoon(); renderDraw(); toast('Deleted'); },
  'dg-export':b => { const d = DRAW_LIB[b.dataset.id]; if (d) dgDownload(d, b.dataset.f); },
  'dg-import':() => dgImport(),
  'dg-tool':b => { if (DG.poly) dgPolyEnd(true); DG.tool = b.dataset.t; dgToolbar(); dgCanvas(); },
  'dg-undo':() => dgUndo(), 'dg-redo':() => dgRedo(),
  'dg-zoom':b => { const z = +b.dataset.z; if (!z){ DG.fit = true; renderDraw(); return; } DG.zoom = Math.max(0.25, Math.min(4, Math.round((DG.zoom + z * (DG.zoom >= 1 ? 0.25 : 0.1)) * 100) / 100)); $('#dg-zl').textContent = Math.round(DG.zoom * 100) + '%'; dgCanvas(); },
  'dg-reroll':() => { DG.prevRoll++; dgCanvas(); },
  'dg-forces':() => dgForces(),
  'dg-sel':b => { DG.sel = [b.dataset.id]; dgCanvas(); dgPanel(); },
  'dg-vis':b => { const el = dgEl(b.dataset.id); if (!el) return; el.hidden = !el.hidden; if (el.hidden) DG.sel = DG.sel.filter(x => x !== el.id); dgCommit(); dgCanvas(); dgPanel(); },
  'dg-lk':b => { const el = dgEl(b.dataset.id); if (!el) return; el.lock = !el.lock; dgCommit(); dgCanvas(); dgPanel(); },
  'dg-lock':() => { const s = dgSelEls(), on = !s.every(e => e.lock); s.forEach(e => { e.lock = on; }); dgCommit(); dgCanvas(); dgPanel(); },
  'dg-delel':() => dgDelete(),
  'dg-copy':() => { DG.clip = clone(dgSelEls()); toast('Copied. Ctrl+V pastes, even in another diagram.'); },
  'dg-order':b => dgOrder(b.dataset.o),
  'dg-align':b => dgAlign(b.dataset.a),
  'dg-color':b => { const k = b.dataset.k; dgSelEls().forEach(el => { el[k] = b.dataset.c; }); dgCommit(); dgCanvas(); dgPanel(); },
  'dg-bg':b => { dgCur().bg = b.dataset.c; dgCommit(); dgCanvas(); dgPanel(); },
  'dg-crop':() => dgCrop(),
  'dg-sym':b => { const f = DG.lastField && document.contains(DG.lastField) ? DG.lastField : $('#dg-panel [data-dp=label], #dg-panel [data-dp=text]'); if (!f) return; const a = f.selectionStart ?? f.value.length, z = f.selectionEnd ?? a, s = b.dataset.s; f.value = f.value.slice(0, a) + s + f.value.slice(z); f.focus(); f.setSelectionRange(a + s.length, a + s.length); f.dispatchEvent(new Event('input', {bubbles:true})); f.dispatchEvent(new Event('change', {bubbles:true})); },
  'dg-img-replace':() => { const el = dgSelEls()[0]; if (!el) return; const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.onchange = async () => { const f = inp.files[0]; if (!f) return; el.src = await readImage(f); dgCommit(); dgCanvas(); }; inp.click(); },
  'q-draw-new':async () => { const q = curQ(); if (!q) return; const units = DG_UNITS(); S.ui.dgUnit = units.includes(q.topic) ? q.topic : S.ui.dgUnit; const d = await dgNewDialog(); if (!d) return; q.image = Object.assign({}, q.image, {mode:'drawing', drawId:d.id}); S.dirty = true; saveSoon(); dgOpen(d.id, q.id); },
  'q-draw-edit':() => { const q = curQ(); if (!q || !q.image) return;
    if (!DRAW_LIB[q.image.drawId] && q.image.drawing){ const now = new Date().toISOString(), units = DG_UNITS(); const d = Object.assign(clone(q.image.drawing), {id:dgId(), name:q.title, unit:units.includes(q.topic) ? q.topic : 'General', created:now, updated:now}); S.diagrams.push(d); drawSync(); q.image = Object.assign({}, q.image, {drawId:d.id}); S.dirty = true; saveSoon(); }
    if (DRAW_LIB[q.image.drawId]) dgOpen(q.image.drawId, q.id); },
});
