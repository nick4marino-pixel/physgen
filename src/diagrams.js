/* ---------- Diagram studio: a library of reference images and free body diagrams, by unit ---------- */
const DG = {zoom:1, tool:'select', sel:[], hist:[], fut:[], base:'', drag:null, clip:null, prevQ:'', prevRoll:0, poly:null, keep:false};
const dgId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const elId = () => 'e' + Math.random().toString(36).slice(2, 9);
const dgMine = u => typeof MY_UNITS === 'undefined' || !MY_UNITS.size || MY_UNITS.has(u);
const DG_UNITS = () => TB_TOPICS.map(t => t[1]).concat(['General']).map((u, i) => [u, i]).sort((a, b) => (dgMine(b[0]) - dgMine(a[0])) || a[1] - b[1]).map(x => x[0]);
function drawSync(){ DRAW_LIB = {}; (S.diagrams || []).forEach(d => { DRAW_LIB[d.id] = d; }); }
const dgCur = () => (S.diagrams || []).find(d => d.id === S.ui.drawId) || null;
const dgUses = id => S.bank.filter(q => q.image && q.image.mode === 'drawing' && q.image.drawId === id);

/* Parts: [type, name, group, default element] */
const DG_PARTS = [
  ['select', 'Select and move (V)', 'Basic'],
  ['sketch', 'Sketch by hand: EZA Physics turns it into clean parts (S)', 'Basic', {sw:2}],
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
  ['optics', 'Ray diagram: lens or mirror. It finds the image for you', 'Smart physics', {kind:'lens', f:60, od:150, oh:40, h:150, w:180, rays:'123', info:true}],
  ['field', 'Field lines: they follow the charges you place', 'Smart physics', {w:300, h:200, n:8, stroke:'#64748b', sw:1.4}],
  ['traj', 'Projectile path: from launch speed and angle', 'Smart physics', {v:14, ang:50, scale:12, vs:3, label:'v_0', stroke:'#64748b', sw:1.8}],
  ['graph', 'Graph: numbered axes, plot a formula or data', 'Smart physics', {w:260, h:180, nums:true, xmin:0, xmax:10, ymin:0, ymax:10, ticks:5, yticks:5, grid:true, xl:'t (s)', yl:'v (m/s)', sw:1.6}],
  ['meas', 'Reading: a spring scale, ruler, graduated cylinder or thermometer at any value', 'Smart physics', {w:120, h:240, kind:'scale', val:3.4, min:0, max:10, major:1, minor:5, unit:'N'}],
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
  ['ac', 'AC source', 'Circuits', {}],
  ['diode', 'Diode', 'Circuits', {}],
  ['gnd', 'Ground symbol', 'Circuits', {r:12}],
  ['charge', 'Charge (+ or −)', 'Fields & waves', {r:16, sign:'+', q:1}],
  ['wave', 'Wave', 'Fields & waves', {w:240, amp:30, wl:120}],
  ['lens', 'Lens', 'Fields & waves', {h:140, f:70}],
  ['mirror', 'Plane mirror', 'Fields & waves', {}],
  ['magnet', 'Bar magnet', 'Fields & waves', {w:120, h:40}],
  ['bfield', 'Magnetic field: into or out of the page', 'Fields & waves', {w:200, h:140, dir:'in', gap:32, frame:true}],
  ['wire', 'Current in a wire, into or out of the page', 'Fields & waves', {r:13, dir:'out', rings:2}],
];
const DG_KEYS = {v:'select', s:'sketch', r:'rect', e:'ellipse', l:'line', a:'arrow', f:'vector', t:'text', p:'poly', d:'pen'};
const DG_TWO_TOOLS = ['line', 'arrow', 'rope', 'spring', 'resistor', 'battery', 'capacitor', 'switch', 'dim', 'ac', 'diode', 'mirror'];
const DG_BOX_TOOLS = ['rect', 'ellipse', 'cart', 'axes', 'image', 'magnet', 'bfield', 'field', 'graph', 'meas'];
const DG_NAMES = Object.fromEntries(DG_PARTS.map(p => [p[0], p[1].replace(/ \(.\)$/, '').replace(/:.*/, '')]));
DG_NAMES.line = 'Line'; DG_NAMES.poly = 'Polygon'; DG_NAMES.sketch = 'Sketch';
Object.assign(DG_NAMES, {meas:'Reading', optics:'Ray diagram', field:'Field lines', traj:'Projectile path', graph:'Graph', bfield:'Magnetic field', wire:'Wire with current'});
const DG_ALIAS = {arrow:'line', graph:'axes'};
const dgKind = el => el.t === 'line' && el.a1 ? 'arrow' : el.t === 'axes' && el.nums ? 'graph' : el.t;
const DG_HINTS = {optics:'drag the tip of the red object arrow to move it, or the round F handle to change the focal length', traj:'drag the tip of the launch arrow to change the speed and angle', field:'move the charges and the lines follow'};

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
  const d2 = (...a) => Object.defineProperty(d(...a), 'v', {value:2}); // added in the smart-physics update
  const d3 = (...a) => Object.defineProperty(d(...a), 'v', {value:3}); // added with the reading figures
  const Q = (x, y, sign, o) => Object.assign({t:'charge', x, y, r:15, sign, q:1}, o || {});
  return [
    d3('Measurement & Units', 'Spring scale reading', [P('meas', {x:140, y:10, w:120, h:240, kind:'scale', val:3.4, min:0, max:5, major:1, minor:10, unit:'N'})]),
    d3('Measurement & Units', 'Ruler reading', [P('meas', {x:20, y:110, w:360, h:110, kind:'ruler', val:7.35, min:0, max:10, major:1, minor:10, unit:'cm'})]),
    d3('Measurement & Units', 'Graduated cylinder reading', [P('meas', {x:120, y:10, w:160, h:240, kind:'cyl', val:36, min:0, max:50, major:10, minor:5, unit:'mL'})]),
    d3('Measurement & Units', 'Thermometer reading', [P('meas', {x:150, y:10, w:100, h:240, kind:'thermo', val:23.5, min:-10, max:50, major:10, minor:5, unit:'°C'})]),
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
    d('Forces & Dynamics', 'Atwood machine', [G(130, 8, 140, {rot:180}), P('pulley', {x:200, y:60, r:40, mount:26}), P('rope', {x1:160, y1:60, x2:160, y2:160, sw:1.5}), P('rope', {x1:240, y1:60, x2:240, y2:125, sw:1.5}), R(132, 160, 56, 56, 'm_1', {fill:'#fef3c7'}), R(212, 125, 56, 66, 'm_2', {fill:'#fef3c7'})]),
    d('Forces & Dynamics', 'Cart on a table with a hanging mass', [R(30, 120, 262, 14, '', {fill:'#e2e8f0'}), R(90, 80, 80, 40, 'm_1', {fill:'#e0e7ff'}), P('rope', {x1:170, y1:100, x2:292, y2:100, sw:1.5}), P('pulley', {x:292, y:112, r:12}), P('rope', {x1:304, y1:112, x2:304, y2:180, sw:1.5}), R(284, 180, 40, 40, 'm_2', {fill:'#fef3c7'})]),
    d('Work & Energy', 'Hill (roller coaster)', [G(10, 235, 380), P('pen', {pts:[[20, 60], [60, 62], [100, 110], [140, 190], [190, 222], [240, 200], [290, 140], [330, 120], [380, 135]], sw:2.5}), P('dot', {x:34, y:50, r:9, fill:'#dc2626', stroke:'#dc2626'}), T(28, 30, 'A'), T(185, 212, 'B'), T(325, 108, 'C'), P('dim', {x1:20, y1:62, x2:20, y2:235, label:'h', sw:1.5})]),
    d('Work & Energy', 'Spring and block', [R(20, 100, 20, 100, '', {fill:'#cbd5e1'}), G(20, 200, 340), P('spring', {x1:40, y1:165, x2:170, y2:165}), R(170, 135, 70, 65, 'm', {fill:'#fef3c7'}), P('dim', {x1:170, y1:112, x2:240, y2:112, label:'x', sw:1.5})]),
    d('Momentum', 'Collision: two carts', [G(20, 200, 360), P('cart', {x:40, y:140, w:100, h:60, label:'m_1', fill:'#e0e7ff'}), P('cart', {x:250, y:140, w:100, h:60, label:'m_2', fill:'#fee2e2'}), V(90, 118, 70, 0, 'v_1'), V(300, 118, 50, 180, 'v_2', {stroke:'#dc2626'})]),
    d('Circular Motion & Gravitation', 'Uniform circular motion', [P('ellipse', {x:100, y:30, w:200, h:200, fill:'none', sw:1.5}), P('dot', {x:200, y:130, r:3}), L(200, 130, 300, 130, {dash:'5 4', sw:1.5, label:'r', ly:-2}), P('dot', {x:300, y:130, r:8, fill:'#dc2626', stroke:'#dc2626'}), V(300, 130, 80, 90, 'v'), V(300, 130, 60, 180, 'a_c', {stroke:'#dc2626', lpos:'mid'})]),
    d('Waves', 'Transverse wave', [P('wave', {x:30, y:140, w:340, amp:50, wl:160}), P('dim', {x1:70, y1:66, x2:230, y2:66, label:'λ', sw:1.5}), P('dim', {x1:70, y1:140, x2:70, y2:90, label:'A', sw:1.5, off:-14})]),
    d('Electrostatics', 'Two point charges', [P('charge', {x:100, y:120, r:18, sign:'+', label:'q_1'}), P('charge', {x:300, y:120, r:18, sign:'-', label:'q_2'}), V(118, 120, 55, 0, 'F'), V(282, 120, 55, 180, 'F'), P('dim', {x1:100, y1:200, x2:300, y2:200, label:'r', sw:1.5})]),
    d('DC Circuits', 'Series circuit', [P('battery', {x1:60, y1:170, x2:60, y2:90, label:'V'}), L(60, 90, 60, 50), L(60, 50, 150, 50), P('resistor', {x1:150, y1:50, x2:250, y2:50, label:'R_1'}), L(250, 50, 340, 50), L(340, 50, 340, 90), P('resistor', {x1:340, y1:90, x2:340, y2:170, label:'R_2'}), L(340, 170, 340, 210), L(340, 210, 60, 210), L(60, 210, 60, 170)]),
    d('DC Circuits', 'Parallel circuit', [P('battery', {x1:60, y1:170, x2:60, y2:90, label:'V'}), L(60, 90, 60, 50), L(60, 50, 330, 50), L(60, 170, 60, 210), L(60, 210, 330, 210), L(200, 50, 200, 90), P('resistor', {x1:200, y1:90, x2:200, y2:170, label:'R_1'}), L(200, 170, 200, 210), L(330, 50, 330, 90), P('resistor', {x1:330, y1:90, x2:330, y2:170, label:'R_2'}), L(330, 170, 330, 210)]),
    d2('Refraction & Lenses', 'Ray diagram: converging lens', [P('optics', {kind:'lens', x:260, y:140, f:10, od:25, oh:6, scale:7, h:170, w:220, unit:'cm', info:true})], {w:520}),
    d2('Refraction & Lenses', 'Ray diagram: diverging lens', [P('optics', {kind:'dlens', x:300, y:135, f:10, od:20, oh:6, scale:7, h:170, w:240, unit:'cm', info:true})], {w:520}),
    d2('Light & Mirrors', 'Ray diagram: concave mirror', [P('optics', {kind:'cmirror', x:470, y:135, f:10, od:30, oh:6, scale:7, h:170, w:430, unit:'cm', info:true})], {w:520}),
    d2('Electrostatics', 'Field lines: + and − charges', [P('field', {x:0, y:0, w:400, h:260, n:10, stroke:'#64748b', sw:1.4}), Q(130, 130, '+'), Q(270, 130, '-')]),
    d2('Electrostatics', 'Uniform field between plates', [P('field', {kind:'uniform', x:110, y:40, w:180, h:180, gap:30, dir:'right', stroke:'#64748b', sw:1.4}), Q(200, 130, '+', {r:10}), V(210, 130, 55, 0, 'F_e', {stroke:'#dc2626'}), T(200, 26, 'Uniform field E', {fs:14, anchor:'middle', fill:'#475569'})]),
    d2('Vectors & Projectiles', 'Projectile path with velocity parts', [G(20, 220, 360), P('traj', {x:40, y:220, v:15, ang:55, scale:11, vs:2.6, dots:6, vel:true, comps:true, peak:true, range:true, label:'v_0', stroke:'#64748b', sw:1.8})]),
    d2('Kinematics', 'Velocity–time graph with numbers', [P('axes', {x:50, y:14, w:320, h:200, nums:true, xmin:0, xmax:10, ymin:0, ymax:30, ticks:5, yticks:6, grid:true, xl:'t (s)', yl:'v (m/s)', fn:'4 + 2*t', sw:1.6})]),
    d2('Kinematics', 'Position–time data and curve', [P('axes', {x:50, y:14, w:320, h:200, nums:true, xmin:0, xmax:5, ymin:0, ymax:25, ticks:5, yticks:5, grid:true, xl:'t (s)', yl:'x (m)', pts:'0,0; 1,1.1; 2,3.9; 3,9.2; 4,15.8; 5,25', fn:'t^2', pcolor:'#0071e3', psw:1.8, sw:1.6})]),
    d2('Magnetism', 'Magnetic force on a moving charge', [P('bfield', {x:30, y:20, w:340, h:220, dir:'in', gap:40, stroke:'#94a3b8'}), Q(120, 150, '+', {r:13}), V(133, 150, 80, 0, 'v'), V(120, 137, 70, 90, 'F_B', {stroke:'#dc2626'}), T(366, 252, 'B into the page', {fs:13, anchor:'end', fill:'#475569'})]),
    d2('Magnetism', 'Magnetic field around a wire', [P('wire', {x:200, y:122, r:13, dir:'out', rings:3, rgap:26, label:'I out of the page', lfs:14})]),
  ].map(x => { x.els = x.els.map(e => Object.assign({id:elId()}, e)); return x; });
}
function dgSeed(){
  if (!Array.isArray(S.diagrams)) S.diagrams = [];
  const was = +S.meta.dgSeeded || 0; if (was >= 3) return;
  const now = new Date().toISOString(); // a first visit gets every starter; an earlier one gets only the starters added since
  dgStarters().filter(d => !was || (d.v || 1) > was).forEach(d => S.diagrams.push(Object.assign(d, {id:dgId(), created:now, updated:now, starter:true})));
  S.meta.dgSeeded = 3; drawSync(); saveSoon();
}

/* ---------- Library view ---------- */
async function dgNewDialog(){
  const st = dgStarters();
  const r = await modal({title:'New diagram', wide:true, body:`<div class="grid gap-3">
    <div class="grid sm:grid-cols-2 gap-3">${F('Name', `<input class="inp" id="dn-name" value="New diagram">`)}${F('Unit', `<select class="inp" id="dn-unit">${DG_UNITS().map(u => `<option${u === (S.ui.dgNewUnit || (DG_UNITS().includes(S.ui.dgUnit) ? S.ui.dgUnit : '') || 'Forces & Dynamics') ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select>`)}</div>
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
function dgOpen(id, back){ dgSketchFlush(); S.ui.drawId = id; (((S.diagrams || []).find(x => x.id === id) || {}).els || []).forEach(e => { if (e.sk){ delete e.sk; delete e.stroke; delete e.op; } }); S.ui.drawBack = back || ''; DG.sel = []; DG.hist = []; DG.fut = []; DG.tool = 'select'; DG.prevQ = (back || '').replace(/^pv:/, '') || (dgUses(id)[0] || {}).id || ''; const d = dgCur(); DG.base = d ? dgJ(d) : ''; DG.fit = true; if (S.ui.ws !== 'draw') setWs('draw'); else { renderDraw(); navSync(); } }
async function dgUseDialog(id){
  const d = DRAW_LIB[id]; if (!d) return;
  const r = await modal({title:`Use “${esc(d.name)}” on a question`, wide:true, body:`<div class="grid gap-2"><input class="inp" id="du-q" type="search" placeholder="Search your questions by title or topic" aria-label="Search questions"><div id="du-list" class="grid gap-1" style="max-height:46vh;overflow:auto"></div><p class="help m-0">The question’s picture becomes this diagram. Later edits here show up on that question automatically.</p></div>`,
    onOpen:root => { const draw = () => { const s = $('#du-q', root).value.toLowerCase(); const qs = S.bank.filter(q => !q.retired && (!s || (q.title + ' ' + q.topic).toLowerCase().includes(s))).sort((a, b) => ((b.topic === d.unit) - (a.topic === d.unit))).slice(0, 60);
      $('#du-list', root).innerHTML = qs.map((q, i) => `<label class="tog"><input type="radio" name="du-r" value="${esc(q.id)}"${i === 0 ? ' checked' : ''}><span>${esc(q.title)} <span class="help">${esc(q.topic)}${q.image && q.image.mode !== 'none' ? ' · has a picture now' : ''}</span></span></label>`).join('') || '<p class="help">No matches.</p>'; };
      $('#du-q', root).oninput = draw; draw(); const f = $('#du-list input', root); qpvAttach(root, $('#du-list', root), {first:f ? f.value : null}); },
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
  if (f === 'svg') return download(name + '.svg', drawingSVG(d, null, 'key'), 'image/svg+xml');
  dgPngBlob(d).then(bl => download(name + '.png', bl, 'image/png')).catch(() => toast('Could not make the picture', 'error'));
}
// A sharp PNG (3x) of the answer-key version of a diagram
function dgPngBlob(d, sc = 3){
  return new Promise((res, rej) => {
    const svg = drawingSVG(d, null, 'key'), vb = (/viewBox="([^"]+)"/.exec(svg) || [])[1], [, , W, H] = vb ? vb.split(/\s+/).map(Number) : [0, 0, d.w, d.h], im = new Image();
    im.onload = () => { const cv = document.createElement('canvas'); cv.width = Math.round(W * sc); cv.height = Math.round(H * sc); const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height); cv.toBlob(b => b ? res(b) : rej(new Error('png')), 'image/png'); };
    im.onerror = () => rej(new Error('svg'));
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg width="${W}" height="${H}" `));
  });
}
async function dgCopyPic(d){
  d = d || dgCur(); if (!d) return;
  const name = (d.name || 'diagram').replace(/[^\w\- ]+/g, '').trim() || 'diagram', blob = dgPngBlob(d);
  try { if (!navigator.clipboard || !window.ClipboardItem) throw new Error('no clipboard'); await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]); toast('Copied as a picture. Paste it into slides, a doc or an email.', 'success'); }
  catch { try { download(name + '.png', await blob, 'image/png'); toast('This browser would not copy a picture here, so the PNG downloaded instead.'); } catch { toast('Could not make the picture', 'error'); } }
}
function dgImport(){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json,image/*';
  inp.onchange = async () => { const f = inp.files[0]; if (!f) return;
    if (/^image\//.test(f.type)){ const src = await readImage(f); const im = new Image(); im.onload = () => { const s = Math.min(1, 480 / im.naturalWidth, 360 / im.naturalHeight), w = Math.round(im.naturalWidth * s), h = Math.round(im.naturalHeight * s), now = new Date().toISOString();
      const d = {id:dgId(), name:f.name.replace(/\.\w+$/, ''), unit:S.ui.dgUnit || 'General', w, h, bg:'#ffffff', els:[{id:elId(), t:'image', x:0, y:0, w, h, src, lock:true}], created:now, updated:now};
      S.diagrams.push(d); drawSync(); saveSoon(); dgOpen(d.id); toast('Picture added. It is locked so you can draw on top of it.', 'success'); }; im.src = src; return; }
    try { const j = JSON.parse(await f.text()); const ds = j.kind === 'physgen-diagram' ? [j.diagram] : Array.isArray(j.diagrams) ? j.diagrams : [];
      if (!ds.length) throw 0; ds.forEach(d => S.diagrams.push(Object.assign(clone(d), {id:dgId()}))); drawSync(); saveSoon(); renderDraw(); toast(`Imported ${ds.length} diagram${ds.length === 1 ? '' : 's'}`, 'success'); }
    catch { toast('That file is not an EZA Physics diagram', 'error'); } };
  inp.click();
}

/* ---------- Editor ---------- */
function dgCtx(d){ const map = {}; (d.els || []).forEach(e => { map[e.id] = e; }); const c = Object.assign(dgPreviewCtx(d) || {}, {edit:true, els:map}); DRAW_CTX = c; return c; }
function dgPreviewCtx(d){
  const q = DG.prevQ && S.bank.find(x => x.id === DG.prevQ); if (!q) return null;
  try { const r = rollScope(q, rngFor('dg-prev', q.id, DG.prevRoll), new Set()); const fmt = Object.create(null); Object.keys(r.words || {}).forEach(n => { fmt[n] = () => r.words[n]; }); return {scope:r.scope, dec:r.dec, fmt, errors:[]}; } catch { return null; }
}
const DG_ICONS = {
  optics:'<line x1="2" y1="25" x2="38" y2="25" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="3 2"/><path d="M22 5Q29 20 22 37Q15 20 22 5Z" fill="#dbeafe" stroke="#1e293b" stroke-width="1.8"/><path d="M8 25V13" stroke="#dc2626" stroke-width="2.4"/><path d="M4.5 14L8 8L11.5 14Z" fill="#dc2626"/><path d="M8 11H22L37 33" fill="none" stroke="#e11d48" stroke-width="1.8"/>',
  field:'<circle cx="8" cy="20" r="5" fill="#fee2e2" stroke="#1e293b" stroke-width="1.6"/><circle cx="32" cy="20" r="5" fill="#dbeafe" stroke="#1e293b" stroke-width="1.6"/><path d="M13 20H27M11 15Q20 3 29 15M11 25Q20 37 29 25" fill="none" stroke="#64748b" stroke-width="1.7"/><path d="M17 16.5L22 20L17 23.5Z" fill="#64748b"/>',
  traj:'<path d="M3 34H37" stroke="#1e293b" stroke-width="1.6"/><path d="M6 33Q20 -4 35 33" fill="none" stroke="#64748b" stroke-width="1.8" stroke-dasharray="3 2.5"/><circle cx="6" cy="33" r="3.2" fill="#f97316" stroke="#1e293b" stroke-width="1"/><path d="M6 33L13 21" stroke="#1d4ed8" stroke-width="2.2"/><path d="M10 19.5L16 16L15.5 23Z" fill="#1d4ed8"/>',
  meas:'<rect x="13" y="4" width="14" height="26" rx="3" fill="#fff" stroke="#1e293b" stroke-width="2"/><path d="M15 9H20M15 13H18M15 17H20M15 21H18M15 25H20" stroke="#1e293b" stroke-width="1.3"/><path d="M22 17L27 15V19Z" fill="#1e293b"/><path d="M20 30V34Q20 38 16 37" fill="none" stroke="#1e293b" stroke-width="2"/>',
  graph:'<path d="M7 26H36M7 18H36M7 10H36M15 4V34M23 4V34M31 4V34" stroke="#cbd5e1" stroke-width="1"/><path d="M7 4V34H37" fill="none" stroke="#1e293b" stroke-width="2"/><path d="M7 31L35 8" stroke="#dc2626" stroke-width="2.4" stroke-linecap="round"/>',
  ac:'<path d="M2 20H9M31 20H38" stroke="#1e293b" stroke-width="2"/><circle cx="20" cy="20" r="11" fill="#fff" stroke="#1e293b" stroke-width="2"/><path d="M13 20Q16.5 12 20 20T27 20" fill="none" stroke="#1e293b" stroke-width="1.8"/>',
  diode:'<path d="M2 20H38" stroke="#1e293b" stroke-width="2"/><path d="M13 11V29L27 20Z" fill="#1e293b"/><path d="M27 11V29" stroke="#1e293b" stroke-width="2.4"/>',
  gnd:'<path d="M20 4V17M8 17H32M12.5 23.5H27.5M17 30H23" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round"/>',
  magnet:'<rect x="3" y="12" width="17" height="16" fill="#ef4444"/><rect x="20" y="12" width="17" height="16" fill="#3b82f6"/><rect x="3" y="12" width="34" height="16" rx="2" fill="none" stroke="#1e293b" stroke-width="1.6"/><text x="11.5" y="24.5" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="Arial,sans-serif">N</text><text x="28.5" y="24.5" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="Arial,sans-serif">S</text>',
  bfield:'<path d="M7 7L13 13M13 7L7 13M27 7L33 13M33 7L27 13M7 27L13 33M13 27L7 33M27 27L33 33M33 27L27 33M17 17L23 23M23 17L17 23" stroke="#475569" stroke-width="2" stroke-linecap="round"/>',
  wire:'<circle cx="20" cy="20" r="15" fill="none" stroke="#64748b" stroke-width="1.4"/><path d="M16.5 5L22 2.2V7.8Z" fill="#64748b"/><circle cx="20" cy="20" r="7" fill="#fff" stroke="#1e293b" stroke-width="2"/><circle cx="20" cy="20" r="2.2" fill="#1e293b"/>',
  mirror:'<path d="M14 4V36" stroke="#1e293b" stroke-width="3.2" stroke-linecap="round"/><path d="M16 9L22 4M16 15L22 10M16 21L22 16M16 27L22 22M16 33L22 28" stroke="#1e293b" stroke-width="1.2"/>',
};
function dgIcon(t){
  if (DG_ICONS[t]) return `<svg viewBox="0 0 40 40" width="22" height="22" aria-hidden="true">${DG_ICONS[t]}</svg>`;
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
function dgTopChange(e){
  const t = e.target, d = dgCur(); if (!d) return;
  if (t.dataset.actChange === 'dg-prevq'){ DG.prevQ = t.value; DG.prevRoll = 0; renderDraw(); return; }
  const k = t.dataset.dd; if (!k) return;
  d[k] = t.type === 'checkbox' ? t.checked : t.value; dgCommit(); dgCanvas();
}
const dgJ = d => JSON.stringify(Object.assign({}, d, {updated:0}));
function dgCommit(){ const d = dgCur(); if (!d) return; const j = dgJ(d); if (j === DG.base) return; dgUsedWarn(d, DG.base); DG.hist.push(DG.base); if (DG.hist.length > 150) DG.hist.shift(); DG.fut = []; DG.base = j; dgSave(); }
function dgRestore(j){ const d = dgCur(), o = JSON.parse(j); Object.keys(d).forEach(k => delete d[k]); Object.assign(d, o); DG.base = j; DG.sel = DG.sel.filter(id => d.els.some(e => e.id === id)); dgSave(); dgCanvas(); dgPanel(); }
function dgUndo(){ if (dgSketchDropLast()) return; dgCommit(); if (!DG.hist.length) return toast('Nothing to undo'); DG.fut.push(DG.base); dgRestore(DG.hist.pop()); }
function dgRedo(){ if (!DG.fut.length) return toast('Nothing to redo'); DG.hist.push(DG.base); dgRestore(DG.fut.pop()); }
const dgEl = id => (dgCur().els || []).find(e => e.id === id);
const dgSelEls = () => DG.sel.map(dgEl).filter(Boolean);
function dgSnapOn(){ const d = dgCur(); return d && d.snap !== false; }
function dgSn(v, force){ const d = dgCur(), g = +d.grid || 10; return (force ?? dgSnapOn()) ? Math.round(v / g) * g : DR(v); }
function dgCenter(el){ const b = drawBox(el); return [b.x + b.w / 2, b.y + b.h / 2]; }
function dgRotatable(el){ return !DRAW_TWO.includes(el.t) && !['vector', 'poly', 'pen', 'optics', 'field', 'traj'].includes(el.t); }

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
      if (DRAW_R.includes(el.t)) o += H(+el.x + (+el.r || (el.t === 'gnd' ? 12 : el.t === 'wire' ? 13 : 10)), +el.y, 'r', id);
      if (el.t === 'optics'){ const G = drawOptics(el, ctx); if (!el.odExpr && !el.ohExpr) o += C(G.ox, G.oy, 'ob', id); if (!el.fExpr) o += C(G.mirror && G.diverge ? G.x0 + G.fAbs : G.x0 - G.fAbs, G.y0, 'fo', id); o += H(G.x0, G.y0 - G.H / 2, 'h', id, ' alt'); }
      if (el.t === 'traj' && !el.vExpr && !el.angExpr){ const G = drawTraj(el, ctx); o += C(G.tip[0], G.tip[1], 'tv', id); }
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
  if (DG.anchor){ const [ax, ay] = DG.anchor; o += `<circle cx="${ax}" cy="${ay}" r="${DR(7 / z, 2)}" fill="none" stroke="#f97316" stroke-width="${DR(2 / z, 2)}" pointer-events="none"/><circle cx="${ax}" cy="${ay}" r="${DR(2 / z, 2)}" fill="#f97316" pointer-events="none"/>`; }
  if (DG.marq){ const m = DG.marq; o += `<rect x="${Math.min(m.x0, m.x1)}" y="${Math.min(m.y0, m.y1)}" width="${Math.abs(m.x1 - m.x0)}" height="${Math.abs(m.y1 - m.y0)}" fill="rgba(37,99,235,.08)" stroke="#2563eb" stroke-width="${sw}" pointer-events="none"/>`; }
  if (DG.poly && DG.poly.hover){ const p = DG.poly.el.pts, l = p[p.length - 1]; o += `<line x1="${l[0]}" y1="${l[1]}" x2="${DG.poly.hover[0]}" y2="${DG.poly.hover[1]}" stroke="#2563eb" stroke-width="${sw}" stroke-dasharray="${4 / z}" pointer-events="none"/>`; }
  return o;
}
function dgPt(e){ const svg = $('#dg-svg'); const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; }
function dgLocal(el, p, c){ const rot = dgRotatable(el) ? (+el.rot || 0) * Math.PI / 180 : 0; if (!rot) return p; const [cx, cy] = c, dx = p[0] - cx, dy = p[1] - cy; // undo rotate(-rot)
  return [cx + dx * Math.cos(rot) - dy * Math.sin(rot), cy + dx * Math.sin(rot) + dy * Math.cos(rot)]; }
function dgNewEl(t, p){
  const P = DG_PARTS.find(x => x[0] === t) || [], o = clone(P[3] || {}), el = Object.assign({id:elId(), t:DG_ALIAS[t] || t}, o);
  const [x, y] = p;
  if (DG_TWO_TOOLS.includes(t)) Object.assign(el, {x1:x, y1:y, x2:x, y2:y});
  else if (t === 'poly' || t === 'pen') el.pts = [[x, y]];
  else Object.assign(el, {x, y});
  if (t === 'poly') el.closed = true;
  return el;
}
/* Smart snapping: line ends, vector tails and tips find corners, centers, ends and tips of other parts */
function dgAnchors(skip){
  const d = dgCur(), ctx = DRAW_CTX, out = [], n = drawNum, add = (x, y) => { if (isFinite(x) && isFinite(y)) out.push([x, y]); };
  (d.els || []).forEach(el => { if (el.hidden || skip.has(el.id)) return; const t = el.t;
    if (DRAW_TWO.includes(t)){ const x1 = n(el.x1, 0), y1 = n(el.y1, 0), x2 = n(el.x2, 0), y2 = n(el.y2, 0); add(x1, y1); add(x2, y2); add((x1 + x2) / 2, (y1 + y2) / 2); return; }
    if (t === 'vector'){ const v = drawVecHead(el, ctx); add(v[4], v[5]); add(v[0], v[1]); return; }
    if (t === 'poly'){ (el.pts || []).forEach(q => add(q[0], q[1])); return; }
    if (t === 'pen' || t === 'text' || t === 'field' || t === 'image') return;
    if (t === 'optics'){ const G = drawOptics(el, ctx); add(G.x0, G.y0); add(G.ox, G.oy); add(G.ox, G.y0); add(G.x0, G.y0 - G.H / 2); add(G.x0, G.y0 + G.H / 2); if (isFinite(G.ix) && isFinite(G.iy)){ add(G.ix, G.iy); add(G.ix, G.y0); } return; }
    if (t === 'traj'){ const G = drawTraj(el, ctx); add(G.x0, G.y0); add(G.top[0], G.top[1]); add(G.land[0], G.land[1]); add(G.tip[0], G.tip[1]); return; }
    if (t === 'gnd'){ add(n(el.x, 0), n(el.y, 0)); return; }
    if (t === 'incline'){ const x = n(el.x, 0), y = n(el.y, 0), w = n(el.w, 200), hh = w * Math.tan(n(el.ang, 30) * Math.PI / 180), top = el.flip ? [x, y - hh] : [x + w, y - hh], low = el.flip ? [x + w, y] : [x, y]; add(x, y); add(x + w, y); add(top[0], top[1]); add((top[0] + low[0]) / 2, (top[1] + low[1]) / 2); return; }
    if (DRAW_R.includes(t)){ const x = n(el.x, 0), y = n(el.y, 0), r = n(el.r, 10); add(x, y); if (t !== 'dot' && t !== 'arc') [[r, 0], [-r, 0], [0, r], [0, -r]].forEach(([a, b]) => add(x + a, y + b)); return; }
    const b = drawBox(el), cx = b.x + b.w / 2, cy = b.y + b.h / 2, rot = dgRotatable(el) ? -(+el.rot || 0) * Math.PI / 180 : 0, c = Math.cos(rot), sn = Math.sin(rot);
    [[b.x, b.y], [cx, b.y], [b.x + b.w, b.y], [b.x, cy], [cx, cy], [b.x + b.w, cy], [b.x, b.y + b.h], [cx, b.y + b.h], [b.x + b.w, b.y + b.h]].forEach(([x, y]) => add(cx + (x - cx) * c - (y - cy) * sn, cy + (x - cx) * sn + (y - cy) * c));
  });
  return out;
}
function dgSnapAnchor(raw, skip){
  let best = null, bd = 9 / DG.zoom;
  dgAnchors(skip).forEach(q => { const dd = Math.hypot(q[0] - raw[0], q[1] - raw[1]); if (dd <= bd){ bd = dd; best = q; } });
  DG.anchor = best ? [DR(best[0], 2), DR(best[1], 2)] : null;
  return DG.anchor;
}
// Moving one part: let its ends (or tail, or center) land on an anchor
function dgMoveAnchor(orig, dx, dy){
  if (orig.length !== 1) return null;
  const o = orig[0], t = o.t, pts = DRAW_TWO.includes(t) ? [[+o.x1, +o.y1], [+o.x2, +o.y2]] : t === 'vector' && !o.from ? [[+o.x, +o.y]] : DRAW_R.includes(t) && t !== 'arc' ? [[+o.x, +o.y]] : null;
  if (!pts) return null;
  const all = dgAnchors(new Set([o.id])), tol = 9 / DG.zoom; let best = null;
  pts.forEach(q => { const x = q[0] + dx, y = q[1] + dy; all.forEach(a => { const dd = Math.hypot(a[0] - x, a[1] - y); if (dd <= tol && (!best || dd < best.dd)) best = {dd, dx:a[0] - q[0], dy:a[1] - q[1], a}; }); });
  if (!best) return null;
  DG.anchor = [DR(best.a[0], 2), DR(best.a[1], 2)]; return [DR(best.dx, 2), DR(best.dy, 2)];
}
// Copies keep head-to-tail links among themselves
function dgCloneSet(list){
  const ids = {}; const out = list.map(e => { const c = clone(e); c.id = elId(); ids[e.id] = c.id; return c; });
  out.forEach(c => { if (c.from && ids[c.from]) c.from = ids[c.from]; if (c.to && ids[c.to]) c.to = ids[c.to]; });
  return out;
}
function dgCanvasRAF(){ if (DG.raf) return; DG.raf = requestAnimationFrame(() => { DG.raf = 0; dgCanvas(); }); }
const dgNice = v => { const q = 10 ** Math.floor(Math.log10(v)), m = v / q; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * q; };
const dgRound = (v, u) => +(Math.round(v / u) * u).toFixed(6);
function dgReadHTML(el){
  const ctx = DRAW_CTX && DRAW_CTX.edit ? DRAW_CTX : dgCtx(dgCur());
  if (el.t === 'optics'){ const G = drawOptics(el, ctx), u = el.unit ? ' ' + esc(el.unit) : '';
    if (G.inf) return '<b>No image forms</b><span>The object is at the focal point, so the rays leave parallel.</span>';
    return `<b>${G.real ? 'Real' : 'Virtual'}, ${G.m < 0 ? 'inverted' : 'upright'}, ${Math.abs(G.m) > 1.005 ? 'larger' : Math.abs(G.m) < 0.995 ? 'smaller' : 'same size'}</b><span>Image distance ${drawFmt(G.dI / G.sc)}${u} · magnification ${drawFmt(G.m)}</span>`; }
  if (el.t === 'traj'){ const G = drawTraj(el, ctx); return `<b>In the air for ${drawFmt(G.T)} s</b><span>Range ${drawFmt(G.vx * G.T)} m · highest point ${drawFmt(Math.max(0, G.vy) ** 2 / (2 * G.g) + Math.max(0, G.hm))} m above the ground</span>`; }
  if (el.t === 'field' && el.kind !== 'uniform'){ const k = Object.values(ctx.els || {}).filter(c => c.t === 'charge' && !c.hidden).length;
    return k ? `<b>Drawn from ${k} charge${k === 1 ? '' : 's'}</b><span>Lines start on + and end on −. Drag a charge and they follow.</span>` : '<b>No charges yet</b><span>Add + and − charges with the Charge tool.</span>'; }
  return '';
}
function dgReadSync(){ const r = $('#dg-panel .dgp-read'), s = dgSelEls(); if (r && s.length === 1) r.innerHTML = dgReadHTML(s[0]); }
function dgDown(e){
  if (e.target.closest && e.target.closest('.dg-float, .dg-inline')) return; // the quick style bar and the text box on the canvas handle their own clicks
  if (DG.space || e.button === 1){ e.preventDefault(); const st = $('#dg-stage'); DG.drag = {kind:'pan', cx:e.clientX, cy:e.clientY, sl:st.scrollLeft, st:st.scrollTop}; return; }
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
  if (tool === 'sketch'){
    e.preventDefault(); clearTimeout(DG.skT); DG.skT = 0;
    const el = {id:elId(), t:'pen', sk:1, stroke:SK_INK, sw:2, pts:[[DR(raw[0]), DR(raw[1])]]}; d.els.push(el); DG.sel = [];
    DG.drag = {kind:'create', el, p0:raw, tool, moved:false};
    $('#dg-stage').setPointerCapture(e.pointerId); dgCanvas(); return;
  }
  if (tool !== 'select'){
    e.preventDefault();
    if (tool === 'image'){ dgPickImage(p); return; }
    const a0 = (DG_TWO_TOOLS.includes(tool) || tool === 'vector') && dgSnapOn() ? dgSnapAnchor(raw, new Set()) : null, p0 = a0 || p;
    const el = dgNewEl(tool, tool === 'pen' ? raw.map(v => DR(v)) : p0); if (tool === 'field') d.els.unshift(el); else d.els.push(el); DG.sel = [el.id];
    DG.drag = {kind:'create', el, p0, tool, moved:false};
    $('#dg-stage').setPointerCapture(e.pointerId); dgCanvas(); return;
  }
  const hEl = e.target.closest('[data-h]'), gEl = e.target.closest('[data-eid]');
  if (hEl){ e.preventDefault(); const el = dgEl(hEl.dataset.eid); if (!el) return; DG.drag = {kind:'handle', h:hEl.dataset.h, el, orig:clone(el), c:dgCenter(el), p0:raw}; $('#dg-stage').setPointerCapture(e.pointerId); return; }
  if (gEl && !e.target.closest('#dg-ov')){
    const id = gEl.dataset.eid, el = dgEl(id);
    // a second press on the same part soon after the first is a double-click (the browser's own dblclick is lost because the canvas redraws under the pointer)
    const lt = DG.lastTap, now = Date.now(); DG.lastTap = {id, t:now, x:e.clientX, y:e.clientY};
    if (lt && lt.id === id && now - lt.t < 450 && Math.hypot(e.clientX - lt.x, e.clientY - lt.y) < 8 && !e.shiftKey && el && !el.lock && !el.hidden){ e.preventDefault(); DG.lastTap = null; DG.sel = [id]; dgInlineEdit(el); return; }
    if (e.shiftKey || e.ctrlKey || e.metaKey){ DG.sel = DG.sel.includes(id) ? DG.sel.filter(x => x !== id) : DG.sel.concat(id); dgCanvas(); dgPanel(); return; }
    if (!DG.sel.includes(id)){ DG.sel = [id]; dgPanel(); }
    if (el && el.lock){ dgCanvas(); return; }
    e.preventDefault();
    const prevSel = DG.sel.slice(); let dup = false;
    if (e.altKey){ const cp = dgCloneSet(dgSelEls().filter(x => !x.lock)); if (cp.length){ d.els.push(...cp); DG.sel = cp.map(c => c.id); dup = true; } }
    DG.drag = {kind:'move', p0:raw, orig:dgSelEls().filter(x => !x.lock).map(x => clone(x)), moved:false, dup, prevSel}; DG.drag.ties = dup ? [] : dgTies(DG.drag.orig);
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
function dgHandle(dr, raw, shift, free){
  const el = dr.el, o = dr.orig, h = dr.h, snap = dgSnapOn() && !shift && !free, near = dgSnapOn() && !free;
  const lp = dgLocal(o, raw, dr.c), sn = v => snap ? dgSn(v, true) : DR(v), [px, py] = [sn(lp[0]), sn(lp[1])];
  const ang = (x, y, cx, cy) => Math.atan2(-(y - cy), x - cx) * 180 / Math.PI;
  if (DG_BOX_TOOLS.includes(el.t) && /^(n|s|e|w|ne|nw|se|sw)$/.test(h)){
    let x0 = +o.x, y0 = +o.y, x1 = x0 + +o.w, y1 = y0 + +o.h;
    if (h.includes('w')) x0 = px; if (h.includes('e')) x1 = px; if (h.includes('n')) y0 = py; if (h.includes('s')) y1 = py;
    if (shift && h.length === 2 && el.t !== 'axes'){ const ar = (+o.w || 1) / (+o.h || 1), w = Math.abs(x1 - x0); const nh = w / ar; if (h.includes('n')) y0 = y1 - nh; else y1 = y0 + nh; }
    Object.assign(el, {x:Math.min(x0, x1), y:Math.min(y0, y1), w:Math.max(2, Math.abs(x1 - x0)), h:Math.max(2, Math.abs(y1 - y0))});
  } else if (h === 'p1' || h === 'p2'){ const a = near ? dgSnapAnchor(raw, new Set([el.id])) : null; if (a){ el['x' + h[1]] = a[0]; el['y' + h[1]] = a[1]; return; } el['x' + h[1]] = sn(raw[0]); el['y' + h[1]] = sn(raw[1]); if (shift){ const k = h === 'p1' ? '2' : '1'; const dx = raw[0] - o['x' + k], dy = raw[1] - o['y' + k]; if (Math.abs(dx) > Math.abs(dy)) el['y' + h[1]] = o['y' + k]; else el['x' + h[1]] = o['x' + k]; } }
  else if (h === 'head' && near && dgSnapAnchor(raw, new Set([el.id]))){ const [tx, ty] = drawVecTail(o, dgCtx(dgCur())), a = DG.anchor; el.ang = DR(((ang(a[0], a[1], tx, ty) % 360) + 360) % 360, 2); el.len = Math.max(1, DR(Math.hypot(a[0] - tx, a[1] - ty), 2)); }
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
  else if (h === 'ob' || h === 'fo'){ const sc = Math.abs(+o.scale || 1) || 1, u = dgNice((+dgCur().grid || 10) / sc), x0 = +o.x || 0, y0 = +o.y || 0;
    if (h === 'ob'){ const od = (x0 - raw[0]) / sc, oh = (y0 - raw[1]) / sc; el.od = snap ? Math.max(u, dgRound(od, u)) : Math.max(0.01, DR(od, 2)); el.oh = (snap ? dgRound(oh, u) : DR(oh, 2)) || (oh < 0 ? -u : u); }
    else { const f = Math.abs(raw[0] - x0) / sc; el.f = snap ? Math.max(u, dgRound(f, u)) : Math.max(0.01, DR(f, 2)); } }
  else if (h === 'tv'){ const vs = Math.abs(+o.vs || 3) || 3, dx = raw[0] - (+o.x || 0), dy = (+o.y || 0) - raw[1]; let a = Math.atan2(dy, dx) * 180 / Math.PI, v = Math.hypot(dx, dy) / vs; if (snap){ a = Math.round(a / 5) * 5; v = Math.round(v * 2) / 2; } el.ang = DR(a, 2); el.v = Math.max(0, DR(v, 2)); }
  else if (h === 'rot'){ let a = Math.atan2(raw[1] - dr.c[1], raw[0] - dr.c[0]) * 180 / Math.PI + 90; a = -a; if (snap) a = Math.round(a / 15) * 15; a = ((a + 540) % 360) - 180; el.rot = DR(a); }
}
document.addEventListener('pointermove', e => {
  const dr = DG.drag; if (!dr && !DG.poly) return;
  if (!$('#dg-svg')) return;
  if (dr && dr.kind === 'pan'){ const st = $('#dg-stage'); st.scrollLeft = dr.sl - (e.clientX - dr.cx); st.scrollTop = dr.st - (e.clientY - dr.cy); return; }
  const raw = dgPt(e);
  if (!dr){ DG.poly.hover = [dgSn(raw[0]), dgSn(raw[1])]; const ov = $('#dg-ov'); if (ov) ov.innerHTML = dgOverlay(dgCtx(dgCur())); return; }
  const p = [dgSn(raw[0]), dgSn(raw[1])], free = e.ctrlKey || e.metaKey, near = dgSnapOn() && !free;
  DG.anchor = null;
  if (dr.kind === 'create'){
    const el = dr.el, t = dr.tool; dr.moved = dr.moved || Math.hypot(raw[0] - dr.p0[0], raw[1] - dr.p0[1]) > 3;
    if (DG_BOX_TOOLS.includes(t)){ let w = p[0] - dr.p0[0], h = p[1] - dr.p0[1]; if (e.shiftKey){ const m = Math.max(Math.abs(w), Math.abs(h)); w = Math.sign(w || 1) * m; h = Math.sign(h || 1) * m; } Object.assign(el, {x:Math.min(dr.p0[0], dr.p0[0] + w), y:Math.min(dr.p0[1], dr.p0[1] + h), w:Math.abs(w), h:Math.abs(h)}); }
    else if (DG_TWO_TOOLS.includes(t)){ const a = near && !e.shiftKey ? dgSnapAnchor(raw, new Set([el.id])) : null; el.x2 = a ? a[0] : p[0]; el.y2 = a ? a[1] : p[1]; if (!a && e.shiftKey){ if (Math.abs(p[0] - dr.p0[0]) > Math.abs(p[1] - dr.p0[1])) el.y2 = dr.p0[1]; else el.x2 = dr.p0[0]; } }
    else if (t === 'vector' && near && !e.shiftKey && dgSnapAnchor(raw, new Set([el.id]))){ const a = DG.anchor; el.ang = DR(((Math.atan2(-(a[1] - dr.p0[1]), a[0] - dr.p0[0]) * 180 / Math.PI % 360) + 360) % 360, 2); el.len = Math.max(1, DR(Math.hypot(a[0] - dr.p0[0], a[1] - dr.p0[1]), 2)); }
    else if (t === 'vector'){ let a = Math.atan2(-(raw[1] - dr.p0[1]), raw[0] - dr.p0[0]) * 180 / Math.PI; a = dgSnapOn() || e.shiftKey ? Math.round(a / (e.shiftKey ? 45 : 5)) * (e.shiftKey ? 45 : 5) : DR(a); el.ang = ((a % 360) + 360) % 360; el.len = Math.max(1, dgSnapOn() ? Math.round(Math.hypot(raw[0] - dr.p0[0], raw[1] - dr.p0[1]) / 5) * 5 : DR(Math.hypot(raw[0] - dr.p0[0], raw[1] - dr.p0[1]))); }
    else if (t === 'pen' || t === 'sketch'){ const gap = t === 'sketch' ? 1.5 : 3, evs = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (evs.length ? evs.map(dgPt) : [raw]).forEach(q => { const l = el.pts[el.pts.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > gap) el.pts.push([DR(q[0]), DR(q[1])]); }); }
    else { el.x = p[0]; el.y = p[1]; }
    dgCanvasRAF(); return;
  }
  if (dr.kind === 'move'){
    let dx = raw[0] - dr.p0[0], dy = raw[1] - dr.p0[1]; if (e.shiftKey){ if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    const an = near && !e.shiftKey ? dgMoveAnchor(dr.orig, dx, dy) : null;
    if (an){ [dx, dy] = an; DG.guides = []; }
    else { if (near){ const g = +dgCur().grid || 10; dx = Math.round(dx / g) * g; dy = Math.round(dy / g) * g; }
      if (near) [dx, dy] = dgGuideSnap(dr.orig, dx, dy); else DG.guides = []; }
    dr.moved = dr.moved || Math.abs(dx) + Math.abs(dy) > 0;
    dr.orig.forEach(o => { const el = dgEl(o.id); if (el) dgMoveEl(el, o, dx, dy); }); dgTieMove(dr.ties, dx, dy);
    dgCanvasRAF(); return;
  }
  if (dr.kind === 'handle'){ dgHandle(dr, raw, e.shiftKey, free); dgReadSync(); dgCanvasRAF(); return; }
  if (dr.kind === 'marq'){ DG.marq.x1 = raw[0]; DG.marq.y1 = raw[1]; const m = DG.marq, x0 = Math.min(m.x0, m.x1), x1 = Math.max(m.x0, m.x1), y0 = Math.min(m.y0, m.y1), y1 = Math.max(m.y0, m.y1);
    DG.sel = dr.add.concat(dgCur().els.filter(el => !el.hidden && !dr.add.includes(el.id)).filter(el => { const b = drawBox(el); return el.t === 'field' ? b.x >= x0 && b.x + b.w <= x1 && b.y >= y0 && b.y + b.h <= y1 : b.x < x1 && b.x + b.w > x0 && b.y < y1 && b.y + b.h > y0; }).map(el => el.id)); dgCanvasRAF(); }
});
document.addEventListener('pointerup', () => {
  const dr = DG.drag; if (!dr) return; DG.drag = null; DG.anchor = null;
  if (DG.guides && DG.guides.length){ DG.guides = []; if (dr.kind !== 'move') dgCanvas(); }
  if (dr.kind === 'move' && dr.dup && !dr.moved){ const ids = new Set(DG.sel); dgCur().els = dgCur().els.filter(x => !ids.has(x.id)); DG.sel = dr.prevSel; }
  if (dr.kind === 'pan') return;
  if (dr.kind === 'create' && dr.tool === 'sketch'){ DG.sel = []; dgSketchSchedule(); dgCanvas(); return; } // read together when the teacher pauses
  if (dr.kind === 'create'){
    const el = dr.el, t = dr.tool, P = DG_PARTS.find(x => x[0] === t) || [], o = P[3] || {};
    if (!dr.moved){ // a click: use a standard size
      if (t === 'field'){ const dd = dgCur(); Object.assign(el, {x:0, y:0, w:dd.w, h:dd.h}); }
      else if (DG_BOX_TOOLS.includes(t)){ el.w = o.w || 80; el.h = o.h || 50; }
      else if (DG_TWO_TOOLS.includes(t)){ el.x2 = el.x1 + (t === 'dim' ? 120 : 100); el.y2 = el.y1; }
      else if (t === 'pen'){ dgCur().els = dgCur().els.filter(x => x !== el); DG.sel = []; }
    }
    if (t === 'field' && el.kind !== 'uniform' && !dgCur().els.some(x => x.t === 'charge' && !x.hidden)){ // field lines need charges: start with a pair
      const cy = dgSn(el.y + el.h / 2), pair = [{id:elId(), t:'charge', x:dgSn(el.x + el.w / 3), y:cy, r:15, sign:'+', q:1}, {id:elId(), t:'charge', x:dgSn(el.x + el.w * 2 / 3), y:cy, r:15, sign:'-', q:1}];
      dgCur().els.push(...pair); toast('Added a + and a − charge. Drag them and the field lines follow.'); }
    if (t === 'text'){ DG.tool = 'select'; dgCommit(); dgCanvas(); dgPanel(); dgToolbar(); dgInlineEdit(el); return; }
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
  const g = e.target.closest('[data-eid]'); if (!g) return; const el = dgEl(g.dataset.eid); if (!el || el.lock) return;
  e.preventDefault(); DG.sel = [el.id]; dgInlineEdit(el); }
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
document.addEventListener('focusin', e => { if (e.target.closest && e.target.closest('#dg-panel') && /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'color' && e.target.type !== 'checkbox') DG.lastField = e.target; });
// Pointing at a layer outlines that part on the canvas
function dgLayerHover(id){ $$('#dg-svg g.dg-hov').forEach(g => g.classList.remove('dg-hov')); if (id) $$('#dg-svg g[data-eid]').forEach(g => { if (g.dataset.eid === id) g.classList.add('dg-hov'); }); }
document.addEventListener('pointerover', e => { const r = e.target.closest && e.target.closest('#dg-panel .dg-ly'); if (r || $('#dg-svg g.dg-hov')) dgLayerHover(r ? r.dataset.lyid : ''); });
function dgPanelInput(e, commit){
  const t = e.target, d = dgCur(); if (!d) return;
  if (t.dataset.dd2){ const k = t.dataset.dd2; d[k] = t.type === 'checkbox' ? t.checked : ['w', 'h', 'grid'].includes(k) ? Math.max(+t.min || 1, +t.value || 0) : t.value; if (commit) dgCommit(); dgCanvas(); return; }
  const k = t.dataset.dp; if (!k) return;
  const v = t.dataset.bool ? t.checked : t.dataset.num ? (t.value === '' ? '' : +t.value) : t.value;
  dgSelEls().forEach(el => { if (k === 'closed' && el.t === 'poly' && !v) el.fill = 'none'; el[k] = v; });
  if (commit){ dgCommit(); if (t.dataset.bool || t.tagName === 'SELECT' || t.type === 'color') dgPanel(); }
  dgCanvas(); dgReadSync();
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
  const n = dgCloneSet(list); n.forEach((c, i) => dgMoveEl(c, clone(list[i]), off, off));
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
  const slope0 = s && s.rot ? +s.rot : 0, ap = typeof homeCourse === 'function' && isApKey(homeCourse());
  const rows = [['g', 'Gravity (weight)', 'F_g', 270, 1], ['n', 'Normal force', 'F_N', 90, 1], ['a', 'Applied force', 'F_a', 0, 1], ['f', 'Friction', 'F_f', 180, 1], ['t', 'Tension', 'T', 90, 0], ['air', 'Air resistance', 'F_air', 90, 0], ['s', 'Spring force', 'F_s', 180, 0], ['e', 'Electric force', 'F_e', 0, 0]];
  const r = await modal({title:'Add forces', wide:true, body:`<div class="grid gap-3"><p class="help m-0">Arrows start at the center of ${s ? 'the selected object' : 'the canvas'}. Angles are measured from the right (+x), counterclockwise. Change any of them later by dragging the arrow tip.</p>
    <div class="grid grid-cols-2 gap-3">${F('Surface tilt (° , 0 = flat)', `<input class="inp" type="number" id="fz-slope" value="${slope0}">`)}${F('Arrow length', `<input class="inp" type="number" id="fz-len" value="70">`)}</div>
    <table class="w-full text-sm"><thead><tr><th></th><th class="text-left">Force</th><th class="text-left">Label</th><th class="text-left">Angle</th></tr></thead><tbody>${rows.map(([k, n, l, a, on]) => `<tr><td><input type="checkbox" class="fz-on" data-k="${k}"${on ? ' checked' : ''} aria-label="${n}"></td><td>${n}</td><td><input class="inp sm" data-l="${k}" value="${l}" aria-label="${n} label"></td><td><input class="inp sm" type="number" data-a="${k}" value="${a}" style="width:80px" aria-label="${n} angle"></td></tr>`).join('')}</tbody></table>
    <label class="tog"><input type="checkbox" id="fz-q">Make a draw-the-forces question: students get the object and a dot, the key gets the arrows, 1 point per force</label>
    <label class="tog"><input type="checkbox" id="fz-key">Show these arrows on the answer key only (students draw them)</label>
    <label class="tog"><input type="checkbox" id="fz-dot"${!s || ap ? ' checked' : ''}>Add a dot for the object${ap ? ' (AP style: forces drawn on a dot)' : ''}</label>
    <label class="tog"><input type="checkbox" id="fz-col"${S.meta.dgFcol ? ' checked' : ''}>Color by type: gravity red, normal blue, friction orange, tension green</label></div>`,
    onOpen:root => { const qz = $('#fz-q', root); qz.onchange = () => { if (qz.checked){ $('#fz-key', root).checked = true; $('#fz-dot', root).checked = true; } }; const sl = $('#fz-slope', root); sl.oninput = () => { const th = +sl.value || 0; const set = (k, a) => { $(`[data-a=${k}]`, root).value = a; }; set('n', 90 + th); set('f', 180 + th); set('a', th); }; if (slope0) sl.oninput(); },
    actions:[{label:'Cancel', value:null}, {label:'Add forces', kind:'primary', run:root => ({len:+$('#fz-len', root).value || 70, q:$('#fz-q', root).checked, col:$('#fz-col', root).checked, key:$('#fz-key', root).checked || $('#fz-q', root).checked, dot:$('#fz-dot', root).checked, list:$$('.fz-on', root).filter(x => x.checked).map(x => ({label:$(`[data-l=${x.dataset.k}]`, root).value, ang:+$(`[data-a=${x.dataset.k}]`, root).value || 0}))})}]});
  if (!r) return;
  const add = r.list.map(f => ({id:elId(), t:'vector', x:DR(c[0]), y:DR(c[1]), len:f.label === 'F_g' ? r.len : r.len, ang:((f.ang % 360) + 360) % 360, label:f.label, stroke:'#1d4ed8', sw:2.5, show:r.key ? 'key' : ''}));
  if (r.col !== !!S.meta.dgFcol){ S.meta.dgFcol = r.col; saveSoon(); }
  if (r.col) add.forEach(v => { v.stroke = dgForceColor(v.label) || v.stroke; });
  if (r.dot || r.q) add.unshift({id:elId(), t:'dot', x:DR(c[0]), y:DR(c[1]), r:5});
  d.els.push(...add); DG.sel = add.map(e => e.id); dgCommit(); dgCanvas(); dgPanel();
  if (r.q && r.list.length) dgForcesQuestion(d, r.list.map(f => ({label:f.label, ang:f.ang})));
}
document.addEventListener('keyup', e => { if (e.key === ' ' && DG.space){ DG.space = false; const st = $('#dg-stage'); if (st) st.dataset.tool = DG.tool; } });
window.addEventListener('blur', () => { DG.space = false; });
document.addEventListener('keydown', e => {
  if (S.ui.ws !== 'draw' || !dgCur() || $('#modal-root').innerHTML) return;
  const tg = e.target, typing = /INPUT|TEXTAREA|SELECT/.test(tg.tagName) || tg.isContentEditable;
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (mod && k === 'z' && !typing){ e.preventDefault(); e.shiftKey ? dgRedo() : dgUndo(); return; }
  if (mod && k === 'y' && !typing){ e.preventDefault(); dgRedo(); return; }
  if (mod && (e.key === '=' || e.key === '+' || e.key === '-')){ e.preventDefault(); ACT['dg-zoom']({dataset:{z:e.key === '-' ? -1 : 1}}); return; }
  if (mod && e.key === '0'){ e.preventDefault(); ACT['dg-zoom']({dataset:{z:0}}); return; }
  if (typing) return;
  if (e.key === ' ' && !DG.space){ e.preventDefault(); DG.space = true; const st = $('#dg-stage'); if (st) st.dataset.tool = 'pan'; return; }
  if (e.key === ' ') { e.preventDefault(); return; }
  if (e.key === '?'){ e.preventDefault(); dgShortcuts(); return; }
  if (e.key === '!' || (e.shiftKey && e.code === 'Digit1')){ e.preventDefault(); ACT['dg-zoom']({dataset:{z:0}}); return; }
  if (e.key === 'Enter' && DG.sel.length === 1 && !DG.poly){ const el = dgSelEls()[0]; if (el && !el.lock){ e.preventDefault(); dgInlineEdit(el); return; } }
  if (DG.poly && (e.key === 'Enter' || e.key === 'Escape')){ e.preventDefault(); dgPolyEnd(e.key === 'Enter'); return; }
  if (mod && k === 'd'){ e.preventDefault(); dgPaste(dgSelEls(), 10); return; }
  if (mod && e.shiftKey && k === 'c'){ e.preventDefault(); dgCopyPic(); return; }
  if (mod && k === 'c'){ DG.clip = clone(dgSelEls()); return; }
  if (mod && k === 'x'){ DG.clip = clone(dgSelEls()); dgDelete(); return; }
  if (mod && k === 'v'){ e.preventDefault(); dgPaste(DG.clip, 20); return; }
  if (mod && k === 'a'){ e.preventDefault(); DG.sel = dgCur().els.filter(x => !x.hidden).map(x => x.id); dgCanvas(); dgPanel(); return; }
  if (e.key === '[' || e.key === ']'){ e.preventDefault(); dgOrder(e.key === ']' ? (mod ? 'front' : 'up') : (mod ? 'back' : 'down')); return; }
  if (e.key === 'Delete' || e.key === 'Backspace'){ e.preventDefault(); dgDelete(); return; }
  if ((e.key === 'Enter' || e.key === 'Escape') && skPending().length){ e.preventDefault(); dgSketchFlush(); if (e.key === 'Escape'){ DG.tool = 'select'; dgToolbar(); dgCanvas(); } return; }
  if (e.key === 'Escape'){ if ($('#dg-menu')){ dgMenuClose(); return; } if (DG.tool !== 'select'){ DG.tool = 'select'; dgToolbar(); } else DG.sel = []; dgCanvas(); dgPanel(); return; }
  if (/^Arrow/.test(e.key) && DG.sel.length){ e.preventDefault(); const st = e.shiftKey ? 10 : 1, dx = e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0, dy = e.key === 'ArrowUp' ? -st : e.key === 'ArrowDown' ? st : 0; dgSelEls().filter(x => !x.lock).forEach(el => dgMoveEl(el, clone(el), dx, dy)); dgCanvas(); clearTimeout(DG.nudgeT); DG.nudgeT = setTimeout(() => { dgCommit(); dgPanel(); }, 400); return; }
  if (!mod && !e.altKey && DG_KEYS[k]){ if (DG_KEYS[k] !== 'sketch') dgSketchFlush(); DG.tool = DG_KEYS[k]; dgToolbar(); dgCanvas(); return; }
  if (!mod && k === 'g'){ const d = dgCur(); d.snap = d.snap === false; dgCommit(); renderDraw(); toast(d.snap ? 'Snap to grid on' : 'Snap to grid off'); }
});
Object.assign(ACT, {
  'dg-new':async () => { const d = await dgNewDialog(); if (d) dgOpen(d.id); },
  'dg-open':b => dgOpen(b.dataset.id),
  'dg-unit':b => { S.ui.dgUnit = b.dataset.u; saveSoon(); renderDraw(); },
  'dg-close':() => { dgSketchFlush(); dgCommit(); const back = S.ui.drawBack; S.ui.drawId = ''; S.ui.drawBack = ''; if (S.ui.ws === 'draw' && !/^pv:/.test(back || '') && !(back && S.bank.some(q => q.id === back))) setTimeout(navSync, 0); DG.sel = []; saveSoon(); if (/^pv:/.test(back || '')){ setWs('gen'); return; } if (back && S.bank.some(q => q.id === back)){ setWs('bank'); selectQ(back); renderBank(); } else renderDraw(); },
  'dg-use':b => dgUseDialog(b.dataset.id),
  'dg-dup':b => { if (b.dataset.id){ const o = DRAW_LIB[b.dataset.id]; if (!o) return; const now = new Date().toISOString(); S.diagrams.push(Object.assign(clone(o), {id:dgId(), name:o.name + ' (copy)', created:now, updated:now, starter:false})); drawSync(); saveSoon(); renderDraw(); toast('Duplicated', 'success'); } else dgPaste(dgSelEls(), 10); },
  'dg-rename':async b => { const d = DRAW_LIB[b.dataset.id]; if (!d) return;
    const r = await modal({title:'Rename or move', body:`<div class="grid gap-3">${F('Name', `<input class="inp" id="dr-n" value="${esc(d.name)}">`)}${F('Unit', `<select class="inp" id="dr-u">${DG_UNITS().map(u => `<option${u === d.unit ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select>`)}</div>`, actions:[{label:'Cancel', value:null}, {label:'Save', kind:'primary', run:root => ({n:$('#dr-n', root).value.trim(), u:$('#dr-u', root).value})}]});
    if (!r) return; d.name = r.n || d.name; d.unit = r.u; d.updated = new Date().toISOString(); saveSoon(); renderDraw(); },
  'dg-del':b => dgDeleteDiagram(b.dataset.id),
  'dg-export':b => { const d = DRAW_LIB[b.dataset.id]; if (d) dgDownload(d, b.dataset.f); },
  'dg-import':() => dgImport(),
  'dg-tool':b => { if (DG.poly) dgPolyEnd(true); if (b.dataset.t !== 'sketch') dgSketchFlush(); DG.tool = b.dataset.t; dgToolbar(); dgCanvas(); },
  'dg-undo':() => dgUndo(), 'dg-redo':() => dgRedo(),
  'dg-sk-sel':() => { const ids = dgSelEls().filter(e => e.t === 'pen' && !e.lock).map(e => e.id); if (!ids.length) return; const R = dgSketchConvert(ids); if (R && !R.add.length && !R.changed.length) toast('Those strokes look like handwriting, so they stay as drawn.'); },
  'dg-zoom':b => { const z = +b.dataset.z; if (!z){ DG.fit = true; renderDraw(); return; } DG.zoom = Math.max(0.25, Math.min(4, Math.round((DG.zoom + z * (DG.zoom >= 1 ? 0.25 : 0.1)) * 100) / 100)); $('#dg-zl').textContent = Math.round(DG.zoom * 100) + '%'; dgCanvas(); },
  'dg-reroll':() => { DG.prevRoll++; dgCanvas(); },
  'dg-forces':() => dgForces(),
  'dg-tab':b => { S.ui.dgTab = b.dataset.v === 'layers' ? 'layers' : ''; saveSoon(); dgPanel(); },
  'dg-sel':(b, e) => { const id = b.dataset.id; DG.sel = e && (e.shiftKey || e.ctrlKey || e.metaKey) ? (DG.sel.includes(id) ? DG.sel.filter(x => x !== id) : DG.sel.concat(id)) : [id]; dgCanvas(); dgPanel(); },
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
  'q-draw-new':async () => { const q = curQ(); if (!q) return; const pv = !!ED.q; const units = DG_UNITS(); S.ui.dgUnit = units.includes(q.topic) ? q.topic : S.ui.dgUnit; const d = await dgNewDialog(); if (!d) return; q.image = Object.assign({}, q.image, {mode:'drawing', drawId:d.id}); if (pv){ dgOpen(d.id, 'pv:' + q.id); return; } S.dirty = true; saveSoon(); dgOpen(d.id, q.id); },
  'q-draw-edit':() => { const q = curQ(); if (!q || !q.image) return;
    if (!DRAW_LIB[q.image.drawId] && q.image.drawing){ const now = new Date().toISOString(), units = DG_UNITS(); const d = Object.assign(clone(q.image.drawing), {id:dgId(), name:q.title, unit:units.includes(q.topic) ? q.topic : 'General', created:now, updated:now}); S.diagrams.push(d); drawSync(); q.image = Object.assign({}, q.image, {drawId:d.id}); S.dirty = true; saveSoon(); }
    if (DRAW_LIB[q.image.drawId]) dgOpen(q.image.drawId, (ED.q ? 'pv:' : '') + q.id); },
});

/* ===== Studio redesign ===== */

/* ---------- Studio look: icons, popover menus, undo toasts ---------- */
const DGI = {
  back:'<path d="M15 18l-6-6 6-6"/>', undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-4"/>', redo:'<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 000 10h4"/>',
  minus:'<path d="M5 12h14"/>', plus:'<path d="M12 5v14M5 12h14"/>', fit:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  grid:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16"/>', magnet:'<path d="M6 4v8a6 6 0 0012 0V4h-4v8a2 2 0 01-4 0V4z"/><path d="M6 8h4M14 8h4"/>',
  download:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', more:'<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M9 7V4h6v3M6 7l1 13h10l1-13"/>', copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>',
  front:'<rect x="9" y="9" width="11" height="11" rx="1.5" fill="currentColor" fill-opacity=".25"/><path d="M5 15V5h10"/>', backward:'<rect x="4" y="4" width="11" height="11" rx="1.5"/><path d="M19 9v10H9" stroke-dasharray="2 2"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>', unlock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 017.5-2"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', eyeoff:'<path d="M3 3l18 18M10.6 6.1A10 10 0 0112 6c6 0 10 6 10 6a17 17 0 01-3.2 3.8M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7a9.6 9.6 0 004.4-1"/>',
  key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3"/>', help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.2a2.6 2.6 0 015 .6c0 1.6-2.5 2-2.5 3.6M12 17h.01"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', link:'<path d="M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', upload:'<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>', forces:'<circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 9.5V3M10 5l2-2 2 2M12 14.5V21M10 19l2 2 2-2M14.5 12H21M19 10l2 2-2 2"/>',
  dash:'<path d="M3 12h4M10 12h4M17 12h4"/>', cut:'<circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8 16L18 4M16 16L6 4"/>', paste:'<rect x="6" y="5" width="12" height="16" rx="2"/><path d="M9 5V3h6v2"/>',
  layers:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>', alignL:'<path d="M4 3v18M8 7h10M8 13h6"/>', alignC:'<path d="M12 3v18M6 7h12M8 13h8"/>', alignR:'<path d="M20 3v18M6 7h10M10 13h6"/>',
  alignT:'<path d="M3 4h18M7 8v10M13 8v6"/>', alignM:'<path d="M3 12h18M7 6v12M13 8v8"/>', alignB:'<path d="M3 20h18M7 6v10M13 10v6"/>', distH:'<path d="M4 3v18M20 3v18M10 8v8M14 8v8"/>', distV:'<path d="M3 4h18M3 20h18M8 10h8M8 14h8"/>',
  sparkle:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>', crop:'<path d="M6 2v14a2 2 0 002 2h14M2 6h14a2 2 0 012 2v14"/>',
};
const dgI = (n, s = 18) => `<svg class="dgi" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DGI[n] || ''}</svg>`;
function dgMenuClose(){ const m = $('#dg-menu'); if (m){ const back = m._back; m.remove(); if (back && document.contains(back)) back.focus(); } document.removeEventListener('pointerdown', dgMenuOutside, true); }
function dgMenuOutside(e){ const m = $('#dg-menu'); if (m && !m.contains(e.target)) dgMenuClose(); }
// items: {label, icon, run, danger, hint, kbd, off} or '-' for a divider
function dgMenu(at, items, back){
  dgMenuClose();
  const m = document.createElement('div'); m.id = 'dg-menu'; m.className = 'dgm'; m.setAttribute('role', 'menu'); m._back = back || document.activeElement;
  m.innerHTML = items.map((it, i) => it === '-' ? '<div class="dgm-sep" role="separator"></div>' : `<button role="menuitem" class="dgm-i${it.danger ? ' danger' : ''}" data-i="${i}"${it.off ? ' disabled' : ''}>${it.icon ? dgI(it.icon, 16) : '<span class="dgm-sp"></span>'}<span class="dgm-l">${esc(it.label)}${it.hint ? `<span class="dgm-h">${esc(it.hint)}</span>` : ''}</span>${it.kbd ? `<kbd>${esc(it.kbd)}</kbd>` : ''}</button>`).join('');
  document.body.appendChild(m);
  let x, y; if (at && at.getBoundingClientRect){ const r = at.getBoundingClientRect(); x = r.right - m.offsetWidth; y = r.bottom + 6; if (x < 8) x = r.left; } else { x = at[0]; y = at[1]; }
  x = Math.max(8, Math.min(x, innerWidth - m.offsetWidth - 8)); if (y + m.offsetHeight > innerHeight - 8) y = Math.max(8, (at && at.getBoundingClientRect ? at.getBoundingClientRect().top - 6 : y) - m.offsetHeight);
  m.style.left = x + 'px'; m.style.top = y + 'px';
  const btns = $$('.dgm-i:not([disabled])', m); if (btns[0]) btns[0].focus();
  m.addEventListener('click', e => { const b = e.target.closest('.dgm-i'); if (!b) return; const it = items[+b.dataset.i]; dgMenuClose(); if (it && it.run) it.run(); });
  m.addEventListener('keydown', e => { const i = btns.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); btns[(i + (e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length].focus(); }
    else if (e.key === 'Escape' || e.key === 'Tab'){ e.preventDefault(); e.stopPropagation(); dgMenuClose(); } });
  setTimeout(() => document.addEventListener('pointerdown', dgMenuOutside, true), 0);
}
function dgUndoToast(msg, undo){ return toast(msg, '', {label:'Undo', run:undo}); }
function dgAgo(iso){
  const s = (Date.now() - new Date(iso || 0)) / 1000; if (!iso || !isFinite(s)) return '';
  if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)} min ago`; if (s < 86400) return `${Math.floor(s / 3600)} h ago`; if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return new Date(iso).toLocaleDateString(undefined, {month:'short', day:'numeric'});
}

/* ---------- Library ---------- */
function renderDraw(){
  dgSeed();
  const root = $('#draw-root'); if (!root) return;
  if (dgCur()) return dgEditor(root);
  const q = String(S.ui.dgSearch || '').toLowerCase().trim(), units = DG_UNITS(), sel = S.ui.dgUnit || '', sort = S.ui.dgSort || 'unit';
  const all = S.diagrams || [], cnt = u => all.filter(d => (d.unit || 'General') === u).length;
  const used = units.concat([...new Set(all.map(d => d.unit || 'General'))].filter(u => !units.includes(u))).filter(u => cnt(u));
  let list = all.filter(d => (!q || (d.name + ' ' + d.unit).toLowerCase().includes(q)) && (!sel || sel === '__recent' || (d.unit || 'General') === sel));
  if (sel === '__recent' || sort === 'recent') list = list.slice().sort((a, b) => String(b.updated || '').localeCompare(String(a.updated || '')));
  if (sel === '__recent') list = list.slice(0, 12);
  if (sort === 'name') list = list.slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const card = d => { const n = dgUses(d.id).length;
    return `<article class="dgc" data-dgid="${esc(d.id)}"><div class="dgc-thumb">${drawingSVG(d, null, 'key').replace(/^<svg /, '<svg aria-hidden="true" focusable="false" ').replace(/ role="img" aria-label="[^"]*"/, '')}<button class="dgc-hit" data-act="dg-open" data-id="${esc(d.id)}" aria-label="Open ${esc(d.name)}"><span class="dgc-open">${dgI('edit', 14)} Open</span></button></div>
      <div class="dgc-foot"><div class="dgc-txt"><div class="dgc-name" title="${esc(d.name)}">${esc(d.name)}</div><div class="dgc-sub">${n ? `<span class="dgc-badge">${dgI('link', 11)} ${n} question${n === 1 ? '' : 's'}</span>` : ''}${!sel || sel === '__recent' || sort !== 'unit' ? `<span>${esc(d.unit || 'General')}</span>` : ''}<span>${d.starter && d.created === d.updated ? 'Starter' : 'Edited ' + dgAgo(d.updated)}</span></div></div>
      <button class="dgc-more" data-act="dg-more" data-id="${esc(d.id)}" aria-label="More actions for ${esc(d.name)}" aria-haspopup="menu" title="More actions">${dgI('more')}</button></div></article>`; };
  const grid = ds => `<div class="dgc-grid">${ds.map(card).join('')}</div>`;
  let body;
  if (!list.length) body = `<div class="dgl-empty">${dgI(q ? 'search' : 'sparkle', 36)}<h3>${q ? 'No diagrams match your search' : `No diagrams in ${esc(sel)} yet`}</h3><p>${q ? 'Try another word, or clear the search.' : 'Start one from a template or a blank canvas.'}</p>${q ? '<button class="btn" data-act="dg-clearsearch">Clear search</button>' : '<button class="btn primary" data-act="dg-new">+ New diagram</button>'}</div>`;
  else if (!sel && sort === 'unit' && !q) body = used.map(u => { const ds = list.filter(d => (d.unit || 'General') === u); return ds.length ? `<section class="dgl-group"><div class="dgl-gh"><h2>${esc(u)}</h2><span>${ds.length}</span><button class="dgl-gadd" data-act="dg-new" data-u="${esc(u)}" title="New diagram in ${esc(u)}">${dgI('plus', 14)}</button></div>${grid(ds)}</section>` : ''; }).join('');
  else body = grid(list);
  const title = sel === '__recent' ? 'Recently edited' : sel || 'All diagrams';
  root.innerHTML = `<div class="dgl">
    <aside class="dgl-side" aria-label="Units"><div class="dgl-brand">${dgI('layers', 18)} Diagram studio</div>
      <nav class="dgl-nav"><button class="dgl-u${!sel ? ' on' : ''}" data-act="dg-unit" data-u="">All diagrams<span>${all.length}</span></button><button class="dgl-u${sel === '__recent' ? ' on' : ''}" data-act="dg-unit" data-u="__recent">Recently edited</button>
      <div class="dgl-cap">${MY_UNITS.size ? 'Your courses' : 'Units'}</div>${used.map((u, i) => `${MY_UNITS.size && !dgMine(u) && (i === 0 || dgMine(used[i - 1])) ? '<div class="dgl-cap">Other units</div>' : ''}<button class="dgl-u${sel === u ? ' on' : ''}" data-act="dg-unit" data-u="${esc(u)}">${esc(u)}<span>${cnt(u)}</span></button>`).join('')}</nav>
      <div class="dgl-tip"><b>Tip</b> Labels like <code>{m} kg</code> show each version’s numbers. Arrows set to “answer key only” print on the key but not the test.</div></aside>
    <section class="dgl-main">
      <header class="dgl-head"><div><h1>${esc(title)}</h1><p>${list.length} diagram${list.length === 1 ? '' : 's'}${sel && sel !== '__recent' ? '' : ' · reference images and free body diagrams, sorted by unit'}</p></div>
        <div class="dgl-tools"><label class="dgl-search">${dgI('search', 16)}<input type="search" id="dg-search" placeholder="Search" aria-label="Search diagrams" value="${esc(S.ui.dgSearch || '')}"></label>
        <select class="inp dgl-sort" aria-label="Sort" data-act-change="dg-sort"><option value="unit"${sort === 'unit' ? ' selected' : ''}>By unit</option><option value="recent"${sort === 'recent' ? ' selected' : ''}>Recently edited</option><option value="name"${sort === 'name' ? ' selected' : ''}>Name</option></select>
        <button class="btn" data-act="dg-import" title="A picture to trace over, or a diagram file a colleague sent">${dgI('upload', 16)} Import</button><button class="btn" data-act="dg-build" title="Free body diagrams and pulley setups from a few choices">${dgI('sparkle', 16)} Quick build</button><button class="btn primary" data-act="dg-new"${sel && sel !== '__recent' ? ` data-u="${esc(sel)}"` : ''}>${dgI('plus', 16)} New diagram</button></div></header>
      ${body}</section></div>`;
  const s = $('#dg-search'); if (s) s.oninput = () => { S.ui.dgSearch = s.value; const pos = s.selectionStart; renderDraw(); const n = $('#dg-search'); n.focus(); n.setSelectionRange(pos, pos); };
  const so = $('.dgl-sort', root); if (so) so.onchange = () => { S.ui.dgSort = so.value; saveSoon(); renderDraw(); };
  $$('.dgc', root).forEach(c => c.addEventListener('contextmenu', e => { e.preventDefault(); dgCardMenu(c.dataset.dgid, [e.clientX, e.clientY]); }));
}
function dgCardMenu(id, at, back){
  const d = DRAW_LIB[id]; if (!d) return;
  dgMenu(at, [{label:'Open', icon:'edit', run:() => dgOpen(id)}, {label:'Use on a question…', icon:'link', run:() => dgUseDialog(id)}, ...(dgUses(id).length ? [{label:`Questions using it (${dgUses(id).length})…`, icon:'layers', run:() => dgUsesDialog(id)}] : []), {label:'Duplicate', icon:'copy', run:() => ACT['dg-dup']({dataset:{id}})}, {label:'Rename or move to a unit…', icon:'layers', run:() => ACT['dg-rename']({dataset:{id}})}, {label:'Play on the projector', icon:'play', run:() => dgPlay(d)}, '-',
    {label:'Copy as picture', icon:'copy', hint:'Paste into slides or a doc', run:() => dgCopyPic(d)}, {label:'Download PNG picture', icon:'download', run:() => dgDownload(d, 'png')}, {label:'Download SVG', icon:'download', hint:'Scales to any size', run:() => dgDownload(d, 'svg')}, {label:'Download a share file', icon:'download', hint:'A colleague can import it', run:() => dgDownload(d, 'json')}, '-',
    {label:'Delete', icon:'trash', danger:true, run:() => dgDeleteDiagram(id)}], back);
}
async function dgDeleteDiagram(id){
  const d = DRAW_LIB[id]; if (!d) return; const uses = dgUses(id);
  if (uses.length && !await confirmBox(`Delete “${d.name}”?`, `It is the picture on ${uses.length} question${uses.length === 1 ? '' : 's'}. Those questions will have no picture.`, 'Delete', true)) return;
  const i = S.diagrams.indexOf(d), keep = clone(d), qs = uses.map(q => [q, clone(q.image)]);
  uses.forEach(q => { q.image = Object.assign({}, q.image, {mode:'none', drawId:''}); }); S.diagrams.splice(i, 1); drawSync(); S.dirty = true; saveSoon(); renderDraw();
  dgUndoToast(`Deleted “${d.name}”`, () => { S.diagrams.splice(Math.min(i, S.diagrams.length), 0, keep); qs.forEach(([q, im]) => { q.image = im; }); drawSync(); S.dirty = true; saveSoon(); renderDraw(); });
}

/* ---------- Editor shell ---------- */
function dgEditor(root){
  const d = dgCur(), back = S.ui.drawBack && S.bank.find(q => q.id === S.ui.drawBack.replace(/^pv:/, ''));
  if (!DG.base) DG.base = dgJ(d);
  const groups = [...new Set(DG_PARTS.map(p => p[2]))];
  const uses = dgUses(d.id), prevQs = uses.concat(S.bank.filter(q => !uses.includes(q) && (q.vars || []).length && (q.topic || '') === d.unit).slice(0, 40));
  const tb = (act, icon, label, extra = '') => `<button class="dge-ib" data-act="${act}" title="${esc(label)}" aria-label="${esc(label)}"${extra}>${dgI(icon)}</button>`;
  root.innerHTML = `<div class="dg-ed">
    <div class="dge-top">
      ${tb('dg-close', 'back', back ? (/^pv:/.test(S.ui.drawBack) ? 'Back to the test' : 'Back to the question') : 'All diagrams')}
      <div class="dge-title"><input class="dge-name" aria-label="Diagram name" data-dd="name" value="${esc(d.name)}" spellcheck="false"><div class="dge-meta"><select class="dge-unit" aria-label="Unit" data-dd="unit">${DG_UNITS().map(u => `<option${u === d.unit ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select><span class="dge-saved" id="dg-saved" role="status">${dgI('sparkle', 12)} Saved</span>${uses.length ? `<button class="dge-uses" data-act="dg-uses" data-id="${esc(d.id)}" title="Edits here change the picture on these questions">${dgI('link', 12)} On ${uses.length} question${uses.length === 1 ? '' : 's'}</button>` : ''}</div></div>
      <div class="dge-grp">${tb('dg-undo', 'undo', 'Undo (Ctrl+Z)')}${tb('dg-redo', 'redo', 'Redo (Ctrl+Y)')}</div>
      <div class="dge-grp">${tb('dg-zoom', 'minus', 'Zoom out (Ctrl+−)', ' data-z="-1"')}<button class="dge-zl" data-act="dg-zoom" data-z="0" id="dg-zl" title="Fit to window (Shift+1)">${Math.round(DG.zoom * 100)}%</button>${tb('dg-zoom', 'plus', 'Zoom in (Ctrl+=)', ' data-z="1"')}</div>
      <div class="dge-grp">${tb('dg-toggle', 'grid', 'Show grid', ` data-k="showGrid" aria-pressed="${d.showGrid !== false}"`)}${tb('dg-toggle', 'magnet', 'Snap to grid and guides (G)', ` data-k="snap" aria-pressed="${d.snap !== false}"`)}</div>
      <span class="dge-flex"></span>
      <div class="dge-prevw" title="See the labels and arrows with numbers from a question">${dgI('sparkle', 14)}<select class="dge-prev" aria-label="Show with numbers from a question" data-act-change="dg-prevq"><option value="">Labels as typed</option>${prevQs.map(q => `<option value="${esc(q.id)}"${q.id === DG.prevQ ? ' selected' : ''}>Numbers from: ${esc(q.title.slice(0, 44))}</option>`).join('')}</select>${DG.prevQ ? `<button class="dge-ib sm" data-act="dg-reroll" title="New numbers" aria-label="New numbers">${ico('dice', 16)}</button><button class="dge-ib sm" data-act="dg-strip" title="See 5 versions side by side" aria-label="See 5 versions side by side" aria-pressed="${!!DG.strip}">${dgI('layers', 16)}</button>` : ''}</div>
      ${dgLvlSelectHTML()}
      <button class="dge-btn" data-act="dg-forces" title="Add a set of forces in one step">${dgI('forces', 16)}<span class="dge-lab2"> Forces</span></button>
      <button class="dge-btn" data-act="dg-tools" aria-haspopup="menu" title="Tidy, check forces, solve a circuit and more">${dgI('sparkle', 16)}<span class="dge-lab2"> Tools</span></button>
      ${tb('dg-play', 'play', 'Play on the projector: the ball flies, waves move')}
      <button class="dge-btn" data-act="dg-use" data-id="${esc(d.id)}" title="Use on a question" aria-label="Use on a question">${dgI('link', 16)}<span class="dge-lab"> Use on a question</span></button>
      ${tb('dg-dlmenu', 'download', 'Download')}${tb('dg-help', 'help', 'Keyboard shortcuts (?)')}
      <button class="btn primary sm dge-done" data-act="dg-close">Done</button>
    </div>
    <div class="dg-body">
      <div class="dg-rail" role="toolbar" aria-label="Drawing tools" aria-orientation="vertical">${groups.map(g => `<div class="dg-rg">${g === 'Basic' ? '' : `<span class="dg-rl">${esc(g)}</span>`}${DG_PARTS.filter(p => p[2] === g).map(p => `<button class="dg-tool" data-act="dg-tool" data-t="${p[0]}" aria-pressed="${DG.tool === p[0]}" aria-label="${esc(p[1])}" data-tip="${esc(p[1])}">${dgIcon(p[0])}</button>`).join('')}</div>`).join('')}</div>
      <div class="dg-stage" id="dg-stage" tabindex="0" role="application" aria-label="Drawing canvas. Arrow keys move the selection." data-tool="${DG.tool}"></div>
      <aside class="dg-panel" id="dg-panel" aria-label="Properties"></aside>
    </div>
    <div class="dg-strip" id="dg-strip"${DG.strip && DG.prevQ ? '' : ' hidden'}></div>
    <div class="dg-status" id="dg-status"><span id="dg-hint"></span><span class="dge-flex"></span><span id="dg-xy"></span><span id="dg-count"></span></div></div>`;
  const stage = $('#dg-stage');
  if (DG.fit){ DG.fit = false; const r = stage.getBoundingClientRect(); DG.zoom = Math.max(0.4, Math.min(2.5, Math.floor(Math.min((r.width - 80) / d.w, (r.height - 80) / d.h) * 10) / 10 || 1)); $('#dg-zl').textContent = Math.round(DG.zoom * 100) + '%'; }
  stage.addEventListener('pointerdown', dgDown); stage.addEventListener('dblclick', dgDbl);
  stage.addEventListener('contextmenu', dgContext);
  stage.addEventListener('wheel', dgWheel, {passive:false});
  dgGesture(stage);
  stage.addEventListener('pointermove', e => { const svg = $('#dg-svg'); if (!svg) return; const p = dgPt(e), xy = $('#dg-xy'); if (xy) xy.textContent = p[0] >= 0 && p[1] >= 0 && p[0] <= d.w && p[1] <= d.h ? `${Math.round(p[0])}, ${Math.round(p[1])}` : ''; });
  root.querySelector('.dge-top').addEventListener('change', dgTopChange);
  root.querySelector('.dge-top').addEventListener('input', e => { if (e.target.dataset.dd === 'name'){ d.name = e.target.value; dgSave(false); } });
  $('.dge-name', root).addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); e.target.blur(); } });
  dgCanvas(); dgPanel();
}
function dgSave(full){
  const d = dgCur(); if (!d) return; d.updated = new Date().toISOString(); S.dirty = true; saveSoon();
  const s = $('#dg-saved'); if (s){ s.classList.add('busy'); s.innerHTML = 'Saving…'; clearTimeout(DG.savedT); DG.savedT = setTimeout(() => { const t = $('#dg-saved'); if (t){ t.classList.remove('busy'); t.innerHTML = `${dgI('sparkle', 12)} Saved`; } }, 700); }
  if (full) dgPanel();
}

/* ---------- Canvas ---------- */
function dgCanvas(){
  const d = dgCur(), stage = $('#dg-stage'); if (!d || !stage) return;
  if (DG.raf){ cancelAnimationFrame(DG.raf); DG.raf = 0; }
  const z = DG.zoom, W = d.w, H = d.h, g = +d.grid || 10, ctx = dgCtx(d);
  const pl = (pts, w) => `<polyline points="${pts.map(q => DR(q[0]) + ',' + DR(q[1])).join(' ')}" fill="none" stroke="transparent" stroke-width="${DR(w / z, 2)}"/>`;
  const els = (d.els || []).filter(e => !e.hidden && drawLvlOk(e, DG.lvl ? {level:{key:DG.lvl}} : null));
  const hit = el => {
    if (DRAW_TWO.includes(el.t)) return `<line x1="${el.x1}" y1="${el.y1}" x2="${el.x2}" y2="${el.y2}" stroke="transparent" stroke-width="${14 / z}"/>`;
    if (el.t === 'vector'){ const [x2, y2, , , x, y] = drawVecHead(el, ctx); return `<line x1="${DR(x)}" y1="${DR(y)}" x2="${DR(x2)}" y2="${DR(y2)}" stroke="transparent" stroke-width="${14 / z}"/>`; }
    if (el.t === 'field'){ const F = drawFieldLines(el, ctx), b = drawBox(el); return F.uniform ? `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="transparent"/>` : F.lines.length ? F.lines.map(L => pl(L, 10)).join('') : `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="none" stroke="transparent" stroke-width="${DR(12 / z, 2)}"/>`; }
    if (el.t === 'optics'){ const G = drawOptics(el, ctx), w = G.H * 0.12 + 4 / z, top = G.y0 - G.H / 2;
      return `<rect x="${DR(G.x0 - w)}" y="${DR(top)}" width="${DR(2 * w)}" height="${DR(G.H)}" fill="transparent"/>` + pl([[G.box.x, G.y0], [G.box.x + G.box.w, G.y0]], 10) + pl([[G.ox, G.y0], [G.ox, G.oy]], 14) + (isFinite(G.ix) && isFinite(G.iy) ? pl([[G.ix, G.y0], [G.ix, G.iy]], 14) : '') + G.rays.map(r => pl([r.inc[0], r.inc[1], r.out[1]], 8)).join(''); }
    if (el.t === 'traj'){ const G = drawTraj(el, ctx); return pl(G.path, 12) + pl([[G.x0, G.y0], G.tip], 12) + `<circle cx="${G.x0}" cy="${G.y0}" r="${DR(9 / z, 2)}" fill="transparent"/>`; }
    if (el.t === 'pen' || (el.t === 'poly' && el.closed === false)) return `<polyline points="${(el.pts || []).map(p => p.join(',')).join(' ')}" fill="none" stroke="transparent" stroke-width="${12 / z}"/>`;
    const b = drawBox(el), p = 4 / z; return `<rect x="${DR(b.x - p)}" y="${DR(b.y - p)}" width="${DR(b.w + 2 * p)}" height="${DR(b.h + 2 * p)}" fill="transparent"/>`;
  };
  let body = els.map(el => { const w = drawElWrap(el, ctx); return w.replace(/<\/g>$/, hit(el) + '</g>').replace(/^<g /, `<g class="${el.lock ? 'lk' : ''}${el.show === 'key' ? ' kk' : ''}" `); }).join('');
  if (d.showGrid !== false){ const G2 = g * 5; body = `<defs><pattern id="dg-grid" width="${g}" height="${g}" patternUnits="userSpaceOnUse"><path d="M${g} 0 L0 0 0 ${g}" fill="none" stroke="#eef2f7" stroke-width="${0.8 / z}"/></pattern><pattern id="dg-grid5" width="${G2}" height="${G2}" patternUnits="userSpaceOnUse"><rect width="${G2}" height="${G2}" fill="url(#dg-grid)"/><path d="M${G2} 0 L0 0 0 ${G2}" fill="none" stroke="#dde3ec" stroke-width="${1 / z}"/></pattern></defs><rect width="${W}" height="${H}" fill="url(#dg-grid5)" pointer-events="none"/>` + body; }
  const bg = `<rect width="${W}" height="${H}" fill="${esc(d.bg && d.bg !== 'none' ? d.bg : '#ffffff')}" data-bg="1"/>`;
  const guides = (DG.guides || []).map(gd => gd.x != null ? `<line x1="${gd.x}" y1="0" x2="${gd.x}" y2="${H}" class="dg-guide" stroke-width="${1 / z}"/>` : `<line x1="0" y1="${gd.y}" x2="${W}" y2="${gd.y}" class="dg-guide" stroke-width="${1 / z}"/>`).join('');
  const empty = !els.length && !(d.els || []).length ? `<div class="dg-emptyhint">${dgI('sparkle', 22)}<b>Start drawing</b><span>Pick a tool on the left, then click or drag here.<br>Or press <kbd>S</kbd> and sketch it by hand: EZA Physics turns your drawing into clean parts.<br>Try <kbd>F</kbd> for a force arrow, <kbd>R</kbd> for a block, <kbd>T</kbd> for text, or <button class="linkish" data-act="dg-forces">add a set of forces</button>.</span></div>` : '';
  const keep = [stage.scrollLeft, stage.scrollTop];
  stage.dataset.tool = DG.space ? 'pan' : DG.tool;
  stage.innerHTML = `<div class="dg-paper" style="width:${W * z}px;height:${H * z}px"><svg id="dg-svg" width="${W * z}" height="${H * z}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="${esc(d.font || 'Georgia,serif')}">${bg}${body}<g id="dg-ov">${dgOverlay(ctx)}${guides}</g></svg>${dgFloatHTML(d)}${empty}<span class="dg-size">${W} × ${H}</span></div>`;
  stage.scrollLeft = keep[0]; stage.scrollTop = keep[1];
  const s = dgSelEls(), hint = $('#dg-hint'), cnt = $('#dg-count');
  if (hint) hint.textContent = DG.tool === 'sketch' ? 'Draw it by hand: blocks, circles, a ramp, arrows from a block for forces, a zigzag spring, hatching for the ground. Pause and EZA Physics cleans it up. Ctrl+Z goes back to your sketch.' : DG.tool === 'poly' ? 'Click to add corners. Double-click or Enter to finish, Esc to stop.' : DG.tool === 'field' ? 'Click to fill the canvas with field lines, or drag a box. Lines come from the + and − charges.' : DG.tool !== 'select' ? `Click or drag to add: ${DG_NAMES[DG.tool]}. Ends snap to corners and centers (hold Ctrl to stop that). Shift for straight lines. Esc to stop.` : s.length === 1 ? `${DG_NAMES[dgKind(s[0])] || s[0].t} · ${DG_HINTS[s[0].t] || 'drag to move, handles to reshape, Alt+drag to copy, right-click for more'}` : s.length ? `${s.length} selected · align them in the panel` : 'Click to select · drag on empty space to select an area · Space+drag or scroll to pan · Ctrl+scroll to zoom';
  if (cnt) cnt.textContent = `${(d.els || []).length} item${(d.els || []).length === 1 ? '' : 's'}`;
  if (!DG.drag) dgStrip();
}
// Quick style bar that floats above the selection
function dgFloatHTML(d){
  const s = dgSelEls(); if (!s.length || DG.drag || DG.tool !== 'select' || DG.inline) return '';
  const bs = s.map(drawBox), z = DG.zoom, x0 = Math.min(...bs.map(b => b.x)), y0 = Math.min(...bs.map(b => b.y)), y1 = Math.max(...bs.map(b => b.y + b.h));
  const top = y0 * z - 52 > 4 ? y0 * z - 52 : y1 * z + 14, left = Math.max(4, Math.min(x0 * z, d.w * z - 330));
  const k = s.every(e => e.t === 'text') ? 'fill' : 'stroke', cur = s[0][k] || (k === 'fill' ? DRAW_INK : (s[0].stroke || DRAW_INK));
  const sw = +(s[0].sw ?? 2), key = s.every(e => e.show === 'key');
  return `<div class="dg-float" style="left:${DR(left)}px;top:${DR(top)}px" role="toolbar" aria-label="Quick style">
    ${DG_COLORS.slice(0, 6).map(c => `<button class="dgf-c${cur === c ? ' on' : ''}" data-act="dg-color" data-k="${k}" data-c="${c}" style="--c:${c}" aria-label="Color ${c}" title="${c}"></button>`).join('')}
    <span class="dgf-sep"></span>${k === 'stroke' ? [[1.5, 'Thin'], [2.5, 'Medium'], [4, 'Thick']].map(([w, l]) => `<button class="dgf-b${Math.abs(sw - w) < 0.3 ? ' on' : ''}" data-act="dg-sw" data-w="${w}" title="${l} line" aria-label="${l} line"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9h12" stroke="currentColor" stroke-width="${w}" stroke-linecap="round"/></svg></button>`).join('') + `<button class="dgf-b${s.every(e => e.dash) ? ' on' : ''}" data-act="dg-dashq" title="Dashed" aria-label="Dashed line">${dgI('dash', 16)}</button><span class="dgf-sep"></span>` : ''}
    <button class="dgf-b${key ? ' on' : ''}" data-act="dg-keyonly" title="${key ? 'On the answer key only (click to show on the test too)' : 'Show on the answer key only'}" aria-pressed="${key}" aria-label="Answer key only">${dgI('key', 16)}</button>
    <button class="dgf-b" data-act="dg-dup" title="Duplicate (Ctrl+D)" aria-label="Duplicate">${dgI('copy', 16)}</button><button class="dgf-b danger" data-act="dg-delel" title="Delete (Del)" aria-label="Delete">${dgI('trash', 16)}</button></div>`;
}
// Smart guides: line the moving selection up with other parts and the canvas middle
function dgGuideSnap(orig, dx, dy){
  const d = dgCur(), z = DG.zoom, tol = 6 / z, ids = new Set(orig.map(o => o.id));
  const box = e => e.t === 'optics' || e.t === 'traj' ? {x:+e.x || 0, y:+e.y || 0, w:0, h:0} : drawBox(e);
  const bs = orig.map(box), x0 = Math.min(...bs.map(b => b.x)) + dx, x1 = Math.max(...bs.map(b => b.x + b.w)) + dx, y0 = Math.min(...bs.map(b => b.y)) + dy, y1 = Math.max(...bs.map(b => b.y + b.h)) + dy;
  const others = (d.els || []).filter(e => !e.hidden && !ids.has(e.id) && e.t !== 'field').map(box);
  const xs = [0, d.w / 2, d.w].concat(...others.map(b => [b.x, b.x + b.w / 2, b.x + b.w])), ys = [0, d.h / 2, d.h].concat(...others.map(b => [b.y, b.y + b.h / 2, b.y + b.h]));
  const best = (mine, cands) => { let m = null; mine.forEach(v => cands.forEach(c => { const df = c - v; if (Math.abs(df) <= tol && (!m || Math.abs(df) < Math.abs(m.df))) m = {df, at:c}; })); return m; };
  const bx = best([x0, (x0 + x1) / 2, x1], xs), by = best([y0, (y0 + y1) / 2, y1], ys), g = [];
  if (bx){ dx += bx.df; g.push({x:DR(bx.at)}); } if (by){ dy += by.df; g.push({y:DR(by.at)}); }
  DG.guides = g; return [dx, dy];
}
function dgWheel(e){
  if (!(e.ctrlKey || e.metaKey)) return;
  e.preventDefault(); if (DG.gest) return; // Safari zooms through its gesture events below
  const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
  // A mouse wheel click is about 100 px: one 12% step. A trackpad pinch (Chrome sends it as Ctrl+wheel) is many small deltas: follow the fingers smoothly.
  dgZoomQ(Math.abs(dy) >= 50 ? (dy < 0 ? 1.12 : 1 / 1.12) : Math.exp(-dy * 0.01), e.clientX, e.clientY);
}
// Zoom by factor f around a screen point, at most once per frame (a pinch sends dozens of events a second)
function dgZoomQ(f, x, y){
  const q = DG.zq || (DG.zq = {f:1}); q.f *= f; q.x = x; q.y = y; if (q.raf) return;
  q.raf = requestAnimationFrame(() => { DG.zq = null; const svg = $('#dg-svg'), stage = $('#dg-stage'); if (!svg || !stage) return;
    const before = dgPt({clientX:q.x, clientY:q.y}); DG.zoom = Math.max(0.25, Math.min(5, Math.round(DG.zoom * q.f * 1000) / 1000));
    $('#dg-zl').textContent = Math.round(DG.zoom * 100) + '%'; dgCanvas();
    const r = $('#dg-svg').getBoundingClientRect(); stage.scrollLeft += r.left + before[0] * DG.zoom - q.x; stage.scrollTop += r.top + before[1] * DG.zoom - q.y; });
}
// Safari on a Mac sends a trackpad pinch as gesture events, not Ctrl+wheel. Without these it zooms the whole page.
function dgGesture(stage){
  stage.addEventListener('gesturestart', e => { e.preventDefault(); DG.gest = {s:1}; });
  stage.addEventListener('gesturechange', e => { e.preventDefault(); if (!DG.gest || !e.scale) return; const f = e.scale / DG.gest.s; DG.gest.s = e.scale; dgZoomQ(f, e.clientX, e.clientY); });
  stage.addEventListener('gestureend', e => { e.preventDefault(); DG.gest = null; });
}
function dgContext(e){
  e.preventDefault();
  const g = e.target.closest('[data-eid]'), id = g && g.dataset.eid;
  if (id && !DG.sel.includes(id)){ DG.sel = [id]; dgCanvas(); dgPanel(); }
  const s = dgSelEls(), one = s[0], at = [e.clientX, e.clientY];
  if (!s.length) return dgMenu(at, [{label:'Paste', icon:'paste', kbd:'Ctrl+V', off:!(DG.clip && DG.clip.length), run:() => dgPaste(DG.clip, 20)}, {label:'Select all', icon:'layers', kbd:'Ctrl+A', run:() => { DG.sel = dgCur().els.filter(x => !x.hidden).map(x => x.id); dgCanvas(); dgPanel(); }}, '-', {label:'Add forces…', icon:'forces', run:() => dgForces()}, {label:'Trim canvas to the drawing', icon:'crop', run:() => dgCrop()}, '-', {label:'Copy as picture', icon:'copy', kbd:'Ctrl+Shift+C', hint:'Paste into slides or a doc', run:() => dgCopyPic()}]);
  const key = s.every(x => x.show === 'key'), lk = s.every(x => x.lock);
  dgMenu(at, [one && s.length === 1 && (one.t === 'text' || 'label' in one || ['rect', 'vector', 'line', 'dim'].includes(one.t)) ? {label:one.t === 'text' ? 'Edit text' : 'Edit label', icon:'edit', kbd:'Enter', run:() => dgInlineEdit(one)} : null,
    {label:'Cut', icon:'cut', kbd:'Ctrl+X', run:() => { DG.clip = clone(dgSelEls()); dgDelete(); }}, {label:'Copy', icon:'copy', kbd:'Ctrl+C', run:() => { DG.clip = clone(dgSelEls()); }}, {label:'Duplicate', icon:'copy', kbd:'Ctrl+D', run:() => dgPaste(dgSelEls(), 10)}, '-',
    {label:'Bring to front', icon:'front', kbd:'Ctrl+]', run:() => dgOrder('front')}, {label:'Send to back', icon:'backward', kbd:'Ctrl+[', run:() => dgOrder('back')}, '-',
    {label:key ? 'Show on the test too' : 'Answer key only', icon:'key', hint:key ? '' : 'Students draw it; the key shows it', run:() => ACT['dg-keyonly']()}, {label:lk ? 'Unlock' : 'Lock in place', icon:lk ? 'unlock' : 'lock', run:() => ACT['dg-lock']()}, '-',
    {label:'Delete', icon:'trash', danger:true, kbd:'Del', run:() => dgDelete()}].filter(Boolean));
}
// Type straight onto the canvas
function dgInlineEdit(el){
  const paper = $('#dg-stage .dg-paper'); if (!paper || !el) return;
  const k = el.t === 'text' ? 'text' : 'label', b = drawBox(el), z = DG.zoom, fs = (+(el.t === 'text' ? el.fs : el.lfs) || 16) * z;
  DG.inline = true; dgCanvas(); const p2 = $('#dg-stage .dg-paper');
  const ta = document.createElement(k === 'text' ? 'textarea' : 'input'); ta.className = 'dg-inline'; ta.value = el[k] ?? (el.t === 'incline' ? 'θ' : ''); ta.setAttribute('aria-label', k === 'text' ? 'Text' : 'Label');
  const cx = el.t === 'text' ? b.x : b.x + b.w / 2 - 60 / z, cy = el.t === 'text' ? b.y : b.y + b.h / 2 - fs / z;
  Object.assign(ta.style, {left:Math.max(0, cx * z - 4) + 'px', top:Math.max(0, cy * z - 4) + 'px', fontSize:Math.max(12, fs) + 'px', minWidth:Math.max(140, b.w * z + 20) + 'px'});
  if (k === 'text') ta.rows = Math.max(1, String(ta.value).split('\n').length);
  p2.appendChild(ta); ta.focus(); ta.select();
  let done = false; const fin = ok => { if (done) return; done = true; DG.inline = false; if (ok){ el[k] = ta.value; dgCommit(); } ta.remove(); dgCanvas(); dgPanel(); $('#dg-stage').focus({preventScroll:true}); };
  ta.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape'){ e.preventDefault(); fin(false); } else if (e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); fin(true); } else if (k === 'text') setTimeout(() => { ta.rows = Math.max(1, ta.value.split('\n').length); }); });
  ta.addEventListener('blur', () => fin(true));
}
function dgShortcuts(){
  const row = (k, t) => `<tr><td><kbd>${k.split(' + ').join('</kbd> + <kbd>')}</kbd></td><td>${t}</td></tr>`;
  modal({title:'Keyboard shortcuts', wide:true, body:`<div class="grid sm:grid-cols-2 gap-4 dg-keys"><table><tbody>${[['V', 'Select'], ['S', 'Sketch by hand, cleaned up when you pause'], ['R', 'Rectangle or block'], ['E', 'Circle'], ['L', 'Line'], ['A', 'Arrow'], ['F', 'Force or vector'], ['T', 'Text'], ['P', 'Polygon'], ['D', 'Freehand pen'], ['G', 'Snap on or off'], ['Space + drag', 'Pan'], ['Ctrl + scroll', 'Zoom (or pinch the trackpad)'], ['Shift + 1', 'Fit to window']].map(([a, b]) => row(a, b)).join('')}</tbody></table>
    <table><tbody>${[['Enter', 'Edit the selected text or label'], ['Ctrl + Z', 'Undo'], [isMac() ? 'Shift + Ctrl + Z' : 'Ctrl + Y', 'Redo'], ['Ctrl + D', 'Duplicate'], ['Ctrl + C', 'Copy'], ['Ctrl + V', 'Paste'], ['Ctrl + A', 'Select all'], ['Delete', 'Delete'], ['Arrows', 'Nudge (Shift: 10)'], [']  /  [', 'Forward / backward'], ['Ctrl + ]', 'Bring to front'], ['Shift + drag', 'Straight lines, squares, 45°'], ['Alt + drag', 'Copy while you move it'], ['Hold Ctrl while dragging', 'No snapping'], ['Ctrl + Shift + C', 'Copy the diagram as a picture'], ['Esc', 'Stop the tool, then deselect']].map(([a, b]) => row(a, b)).join('')}</tbody></table></div>`, actions:[{label:'Got it', kind:'primary', value:true}]});
}

/* ---------- Properties panel ---------- */
function dgPanel(){
  const box = $('#dg-panel'), d = dgCur(); if (!box || !d) return;
  const s = dgSelEls(), F2 = (...a) => a.join(''), secOpen = S.ui.dgSec || {};
  const sec = (title, body, dflt = true) => body ? `<details class="dgp-sec" data-sec="${esc(title)}"${(secOpen[title] ?? dflt) ? ' open' : ''}><summary>${esc(title)}</summary><div class="dg-fields">${body}</div></details>` : '';
  const syms = `<div class="dg-syms" aria-label="Insert a symbol">${DG_SYMS.map(c => `<button class="dgs" data-act="dg-sym" data-s="${c}" title="${c === '_' ? 'Subscript: F_g or F_{net}' : c === '^' ? 'Superscript: m/s^2' : 'Insert ' + c}">${c}</button>`).join('')}</div>`;
  let labelName = null;
  const labelF = (el, nm = 'Label') => { labelName = nm; return ''; };
  const labelSec = el => labelName ? F2(dgField('label', labelName, 'text', el.label ?? (el.t === 'incline' ? 'θ' : ''), ' placeholder="e.g. F_g or {m} kg"'), syms, dgField('lfs', 'Size', 'num', el.lfs ?? 16), dgField('lcolor', 'Color', 'color', el.lcolor || el.stroke || DRAW_INK), dgField('bold', 'Bold', 'bool', el.bold), dgField('italic', 'Italic', 'bool', el.italic), el.t === 'text' ? '' : dgField('lblank', 'Blank for students (the key shows it)', 'bool', el.lblank), el.t === 'vector' && /^\s*(\\vec\{)?\s*[va](_|\}|\s|$)/.test(String(el.label || '')) && !el.dash ? dgField('solid', 'Solid line (velocity and acceleration arrows are dashed)', 'bool', el.solid) : '') : '';
  const style = el => {
    const t = el.t, fillable = ['rect', 'ellipse', 'cart', 'poly', 'pen', 'incline', 'pulley', 'meter', 'bulb', 'charge', 'lens', 'dot', 'wire', 'ac', 'diode', 'traj'].includes(t);
    return F2(t !== 'text' && t !== 'image' ? dgField('stroke', 'Line color', 'color', el.stroke || DRAW_INK) : '', t === 'text' ? dgField('fill', 'Text color', 'color', el.fill || DRAW_INK) : fillable ? dgField('fill', 'Fill', 'fill', el.fill || 'none') : '',
      t !== 'text' && t !== 'image' ? dgField('sw', 'Line width', 'num', el.sw ?? 2, ' min="0.5" max="12" step="0.5"') + dgField('dash', 'Line style', 'sel', el.dash || '', [['', 'Solid'], ['7 5', 'Dashed'], ['2 4', 'Dotted'], ['10 4 2 4', 'Dash-dot']]) : '',
      dgField('op', 'Opacity', 'num', el.op ?? 1, ' min="0.1" max="1" step="0.1"'), dgRotatable(el) ? dgField('rot', 'Rotate (°)', 'num', el.rot || 0) : '');
  };
  const two = el => F2(dgField('x1', 'Start X', 'num', el.x1), dgField('y1', 'Start Y', 'num', el.y1), dgField('x2', 'End X', 'num', el.x2), dgField('y2', 'End Y', 'num', el.y2));
  const xywh = el => F2(dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), dgField('w', 'Width', 'num', el.w), dgField('h', 'Height', 'num', el.h));
  const geo = {
    rect:el => F2(xywh(el), dgField('rx', 'Corner radius', 'num', el.rx || 0), labelF(el, 'Label inside')),
    ellipse:el => F2(xywh(el), labelF(el, 'Label inside')), cart:el => F2(xywh(el), labelF(el)),
    line:el => F2(two(el), dgField('a0', 'Arrowhead at start', 'bool', el.a0), dgField('a1', 'Arrowhead at end', 'bool', el.a1), dgField('hs', 'Arrowhead size', 'num', el.hs ?? ''), dgField('lx', 'Label nudge X', 'num', el.lx || 0), dgField('ly', 'Label nudge Y', 'num', el.ly || 0), labelF(el)),
    vector:el => F2(dgField('x', 'Tail X', 'num', el.x), dgField('y', 'Tail Y', 'num', el.y), dgField('len', 'Length', 'num', el.len), dgField('ang', 'Angle (°, up = 90)', 'num', el.ang), dgField('lpos', 'Label at', 'sel', el.lpos || 'head', [['head', 'Tip'], ['mid', 'Middle'], ['tail', 'Tail']]), dgField('lgap', 'Label gap', 'num', el.lgap ?? 14), dgField('hs', 'Arrowhead size', 'num', el.hs ?? ''), dgField('tailDot', 'Dot at the tail', 'bool', el.tailDot), labelF(el),
      `<details class="dg-more"${el.comps ? ' open' : ''}><summary>Components</summary>${F2(dgField('comps', 'Show x and y components', 'bool', el.comps), dgField('cxl', 'x label', 'text', el.cxl), dgField('cyl', 'y label', 'text', el.cyl), dgField('ccolor', 'Component color', 'color', el.ccolor || '#64748b'))}</details>`,
      (() => { const vs = dgCur().els.filter(v => v.t === 'vector' && v.id !== el.id), opts = [['', 'Nothing (use length and angle)']].concat(vs.map((v, i) => [v.id, `Arrow ${v.label || i + 1}`])); return vs.length ? `<details class="dg-more"${el.from || el.to ? ' open' : ''}><summary>Head to tail</summary><p class="help m-0">Keeps a vector sum connected when the numbers change.</p>${F2(dgField('from', 'Tail starts at the tip of', 'sel', el.from || '', opts), dgField('to', 'Tip ends at the tip of (resultant)', 'sel', el.to || '', opts))}</details>` : ''; })(),
      `<details class="dg-more"${el.lenExpr || el.angExpr ? ' open' : ''}><summary>Follow the question’s numbers</summary><p class="help m-0">A variable or formula, like <code>F</code> or <code>v0*cosd(th)</code>. The arrow is redrawn for each version.</p>${F2(dgField('lenExpr', 'Length from', 'text', el.lenExpr, ' placeholder="e.g. F"'), dgField('scale', 'Pixels per unit', 'num', el.scale ?? 1), dgField('angExpr', 'Angle from', 'text', el.angExpr, ' placeholder="e.g. theta"'))}</details>`),
    text:el => F2(dgField('text', 'Text (Shift+Enter for a new line)', 'area', el.text), syms, dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), dgField('fs', 'Size', 'num', el.fs ?? 16), dgField('anchor', 'Align', 'sel', el.anchor || 'start', [['start', 'Left'], ['middle', 'Center'], ['end', 'Right']]), dgField('font', 'Font', 'sel', el.font || '', [['', 'Same as diagram'], ['Georgia,serif', 'Serif'], ['Arial,Helvetica,sans-serif', 'Sans'], ['"Courier New",monospace', 'Typewriter'], ['"Comic Sans MS","Chalkboard SE",cursive', 'Handwritten']]), dgField('bold', 'Bold', 'bool', el.bold), dgField('italic', 'Italic', 'bool', el.italic)),
    poly:el => F2(dgField('closed', 'Closed shape', 'bool', el.closed !== false), el.closed === false ? dgField('a1', 'Arrowhead at end', 'bool', el.a1) : '', `<p class="help m-0 wide">Drag the round handles to move corners. ${(el.pts || []).length} corners.</p>`),
    pen:() => `<p class="help m-0 wide">Freehand line. Drag to move it.</p><button class="btn sm wide" data-act="dg-sk-sel">${dgI('sparkle', 14)} Clean up into parts</button>`,
    incline:el => F2(dgField('x', 'Corner X', 'num', el.x), dgField('y', 'Base Y', 'num', el.y), dgField('w', 'Base length', 'num', el.w), dgField('ang', 'Angle (°)', 'num', el.ang), dgField('flip', 'Slopes down to the right', 'bool', el.flip), dgField('arc', 'Angle mark', 'bool', el.arc !== false), dgField('ar', 'Mark size', 'num', el.ar ?? 34), dgField('square', 'Right-angle box', 'bool', el.square), labelF(el, 'Angle label'), `<details class="dg-more"${el.angExpr} ? ' open' : ''}><summary>Follow the question’s numbers</summary><p class="help m-0">A variable or formula, like <code>theta</code>. Each version of the test is drawn with its own numbers.</p>${F2(dgField('angExpr', 'Angle from', 'text', el.angExpr, ' placeholder="e.g. theta"'))}</details>`),
    ground:el => F2(dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), dgField('w', 'Length', 'num', el.w), dgField('hatch', 'Hatch depth', 'num', el.hatch ?? 10), dgField('gap', 'Hatch spacing', 'num', el.gap ?? 10)),
    spring:el => F2(two(el), dgField('coils', 'Coils', 'num', el.coils ?? 8), dgField('amp', 'Coil width', 'num', el.amp ?? 10), labelF(el)),
    resistor:el => F2(two(el), dgField('ohms', 'Resistance (Ω)', 'num', el.ohms ?? '', ' min="0" placeholder="from the label"'), dgField('coils', 'Zigzags', 'num', el.coils ?? 3), dgField('amp', 'Zigzag height', 'num', el.amp ?? 8), labelF(el)),
    battery:el => F2(two(el), dgField('volts', 'Voltage (V)', 'num', el.volts ?? '', ' min="0" placeholder="from the label"'), dgField('cells', 'Cells', 'num', el.cells ?? 1, ' min="1" max="6"'), dgField('signs', 'Show + and −', 'bool', el.signs !== false), labelF(el)),
    capacitor:el => F2(two(el), labelF(el)), switch:el => F2(two(el), dgField('closed', 'Closed', 'bool', el.closed), labelF(el)), rope:el => F2(two(el), labelF(el)),
    dim:el => F2(two(el), dgField('off', 'Offset', 'num', el.off || 0), dgField('hs', 'Arrowhead size', 'num', el.hs ?? ''), dgField('lbg', 'Label background', 'fill', el.lbg || '#ffffff'), labelF(el, 'Label (e.g. {d} m)')),
    dot:el => F2(dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), dgField('r', 'Radius', 'num', el.r), labelF(el)),
    pulley:el => F2(dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), dgField('r', 'Radius', 'num', el.r), dgField('mount', 'Mount length', 'num', el.mount || 0), labelF(el)),
    meter:el => F2(dgField('letter', 'Letter', 'text', el.letter || 'V'), dgField('r', 'Radius', 'num', el.r), labelF(el)), bulb:el => F2(dgField('ohms', 'Resistance (Ω)', 'num', el.ohms ?? '', ' min="0" placeholder="10"'), dgField('r', 'Radius', 'num', el.r), labelF(el)),
    charge:el => F2(dgField('sign', 'Sign', 'sel', el.sign || '+', [['+', 'Positive (+)'], ['-', 'Negative (−)']]), dgField('r', 'Radius', 'num', el.r), dgField('q', 'Size (for field lines)', 'num', el.q ?? 1, ' min="0" step="0.5"'), dgField('qExpr', 'Size from', 'text', el.qExpr, ' placeholder="optional, e.g. q1"'), labelF(el)),
    arc:el => F2(dgField('x', 'Center X', 'num', el.x), dgField('y', 'Center Y', 'num', el.y), dgField('r', 'Radius', 'num', el.r), dgField('a0', 'From (°)', 'num', el.a0), dgField('a1', 'To (°)', 'num', el.a1), dgField('a1h', 'Arrowhead', 'bool', el.a1h), dgField('lgap', 'Label distance', 'num', el.lgap ?? 12), labelF(el), `<details class="dg-more"${el.a0Expr || el.a1Expr} ? ' open' : ''}><summary>Follow the question’s numbers</summary><p class="help m-0">A variable or formula, like <code>theta</code>. Each version of the test is drawn with its own numbers.</p>${F2(dgField('a0Expr', 'From (°) from', 'text', el.a0Expr, ' placeholder="optional"'), dgField('a1Expr', 'To (°) from', 'text', el.a1Expr, ' placeholder="e.g. theta"'))}</details>`),
    axes:el => F2(xywh(el), dgField('xl', 'Across label', 'text', el.xl), dgField('yl', 'Up label', 'text', el.yl), dgField('nums', 'Numbers on the axes (a real graph)', 'bool', el.nums),
      el.nums ? F2(dgField('xmin', 'Across from', 'num', el.xmin ?? 0), dgField('xmax', 'Across to', 'num', el.xmax ?? 10), dgField('ymin', 'Up from', 'num', el.ymin ?? 0), dgField('ymax', 'Up to', 'num', el.ymax ?? 10), dgField('ticks', 'Steps across', 'num', el.ticks ?? 5, ' min="1" max="40"'), dgField('yticks', 'Steps up', 'num', el.yticks ?? el.ticks ?? 5, ' min="1" max="40"'), dgField('grid', 'Grid lines', 'bool', el.grid),
        `<p class="help m-0 wide">Plot a formula in <code>t</code> (or <code>x</code>). The question’s numbers work too, like <code>v0 + a*t</code>.</p>`, dgField('fn', 'Plot', 'text', el.fn, ' placeholder="e.g. 4 + 2*t"'), dgField('pcolor', 'Plot color', 'color', el.pcolor || '#dc2626'), dgField('fn2', 'Second plot', 'text', el.fn2, ' placeholder="optional"'), dgField('pcolor2', 'Second plot color', 'color', el.pcolor2 || '#0071e3'),
        dgField('pts', 'Data points (t, y; t, y; …)', 'area', el.pts), dgField('pline', 'Connect the points', 'bool', el.pline), dgField('psw', 'Plot line width', 'num', el.psw ?? 2.4, ' min="0.5" max="8" step="0.5"'), `<details class="dg-more"${el.xmaxExpr || el.ymaxExpr} ? ' open' : ''}><summary>Follow the question’s numbers</summary><p class="help m-0">A variable or formula, like <code>theta</code>. Each version of the test is drawn with its own numbers.</p>${F2(dgField('xmaxExpr', 'Across to', 'text', el.xmaxExpr, ' placeholder="e.g. t*1.2"'), dgField('ymaxExpr', 'Up to', 'text', el.ymaxExpr, ' placeholder="e.g. v0*1.5"'))}</details>`)
      : F2(dgField('ticks', 'Tick marks', 'num', el.ticks ?? 6), dgField('grid', 'Grid lines', 'bool', el.grid), dgField('ox', 'Origin across (0–1)', 'num', el.ox ?? 0, ' step="0.1" min="0" max="1"'), dgField('oy', 'Origin up (0–1)', 'num', el.oy ?? 0, ' step="0.1" min="0" max="1"')),
      dgField('lfs', 'Label size', 'num', el.lfs ?? 14)),
    optics:el => { const mir = el.kind === 'cmirror' || el.kind === 'vmirror', rd = dgReadHTML(el); return F2(dgField('kind', 'Type', 'sel', el.kind || 'lens', [['lens', 'Converging lens'], ['dlens', 'Diverging lens'], ['cmirror', 'Concave mirror'], ['vmirror', 'Convex mirror']]),
      dgField('f', 'Focal length', 'num', el.f ?? 50, ' min="0"'), dgField('od', 'Object distance', 'num', el.od ?? 120, ' min="0"'), dgField('oh', 'Object height', 'num', el.oh ?? 40), dgField('unit', 'Unit', 'text', el.unit || '', ' placeholder="e.g. cm"'),
      rd ? `<div class="dgp-read wide" aria-live="polite">${rd}</div>` : '', dgField('scale', 'Pixels per unit', 'num', el.scale ?? 1, ' min="0.01" step="any"'),
      dgField('rays', 'Rays', 'sel', el.rays ?? '123', [['123', 'All three'], ['12', 'Rays 1 and 2'], ['1', 'Ray 1 only'], ['', 'None']]), dgField('keyRays', 'Students draw the rays (rays and image print on the key only)', 'bool', el.keyRays),
      dgField('marks', mir ? 'F and C marks' : 'F and 2F marks', 'bool', el.marks !== false), dgField('image', 'Draw the image', 'bool', el.image !== false), dgField('info', 'Describe the image under the diagram', 'bool', el.info),
      dgField('olabel', 'Object label', 'text', el.olabel ?? 'Object'), dgField('ilabel', 'Image label', 'text', el.ilabel ?? 'Image'),
      dgField('x', mir ? 'Mirror X' : 'Lens X', 'num', el.x), dgField('y', 'Axis Y', 'num', el.y), dgField('h', mir ? 'Mirror height' : 'Lens height', 'num', el.h ?? 140), dgField('w', 'Room in front', 'num', el.w ?? 190),
      `<details class="dg-more"${el.fExpr || el.odExpr || el.ohExpr ? ' open' : ''}><summary>Follow the question’s numbers</summary><p class="help m-0">A variable or formula from the question. Every version gets its own accurate ray diagram.</p>${F2(dgField('fExpr', 'Focal length from', 'text', el.fExpr, ' placeholder="e.g. f"'), dgField('odExpr', 'Object distance from', 'text', el.odExpr, ' placeholder="e.g. d_o"'), dgField('ohExpr', 'Object height from', 'text', el.ohExpr, ' placeholder="optional"'))}</details>`, labelF(el, mir ? 'Label above the mirror' : 'Label above the lens')); },
    field:el => { const rd = dgReadHTML(el); return F2(dgField('kind', 'Type', 'sel', el.kind || '', [['', 'From charges'], ['uniform', 'Uniform']]),
      el.kind === 'uniform' ? F2(dgField('dir', 'Points', 'sel', el.dir || 'right', [['right', 'Right'], ['left', 'Left'], ['up', 'Up'], ['down', 'Down']]), dgField('gap', 'Line spacing', 'num', el.gap ?? 30, ' min="10"'), dgField('plates', 'Charged plates', 'bool', el.plates !== false))
        : F2(rd ? `<div class="dgp-read wide" aria-live="polite">${rd}</div>` : '', dgField('n', 'Lines per unit charge', 'num', el.n ?? 8, ' min="2" max="24"')),
      dgField('arrows', 'Arrowheads', 'bool', el.arrows !== false), xywh(el), labelF(el)); },
    traj:el => { const rd = dgReadHTML(el); return F2(dgField('v', 'Launch speed (m/s)', 'num', el.v ?? 14, ' min="0"'), dgField('ang', 'Launch angle (°)', 'num', el.ang ?? 50), dgField('hgt', 'Launch height (m)', 'num', el.hgt ?? 0), dgField('g', 'g (m/s²)', 'num', el.g ?? 9.8, ' min="0.1"'),
      rd ? `<div class="dgp-read wide" aria-live="polite">${rd}</div>` : '',
      dgField('dots', 'Motion-map dots', 'num', el.dots ?? 0, ' min="0" max="16"'), dgField('vel', 'Velocity arrows at the dots', 'bool', el.vel), dgField('comps', 'Show them as x and y parts', 'bool', el.comps),
      dgField('peak', 'Mark the highest point', 'bool', el.peak), dgField('range', 'Mark the range', 'bool', el.range), dgField('v0', 'Launch arrow', 'bool', el.v0 !== false), dgField('arc', 'Angle mark', 'bool', el.arc !== false), dgField('ball', 'Ball at the start', 'bool', el.ball !== false),
      dgField('alabel', 'Angle label', 'text', el.alabel ?? 'θ'), dgField('scale', 'Pixels per meter', 'num', el.scale ?? 12, ' min="0.1" step="any"'), dgField('vs', 'Arrow pixels per m/s', 'num', el.vs ?? 3, ' min="0.1" step="any"'), dgField('x', 'Launch X', 'num', el.x), dgField('y', 'Launch Y', 'num', el.y),
      `<details class="dg-more"${el.vExpr || el.angExpr || el.hExpr || el.gExpr ? ' open' : ''}><summary>Follow the question’s numbers</summary><p class="help m-0">Every version of the test gets its own accurate path.</p>${F2(dgField('vExpr', 'Speed from', 'text', el.vExpr, ' placeholder="e.g. v0"'), dgField('angExpr', 'Angle from', 'text', el.angExpr, ' placeholder="e.g. theta"'), dgField('hExpr', 'Height from', 'text', el.hExpr, ' placeholder="optional"'), dgField('gExpr', 'g from', 'text', el.gExpr, ' placeholder="optional"'))}</details>`, labelF(el, 'Launch arrow label')); },
    magnet:el => F2(xywh(el), dgField('flip', 'S on the left', 'bool', el.flip), labelF(el)),
    bfield:el => F2(dgField('dir', 'Field', 'sel', el.dir || 'in', [['in', 'Into the page (×)'], ['out', 'Out of the page (•)'], ['right', 'Right'], ['left', 'Left'], ['up', 'Up'], ['down', 'Down']]), dgField('gap', 'Spacing', 'num', el.gap ?? 32, ' min="12"'), dgField('sz', 'Symbol size', 'num', el.sz ?? 6, ' min="2"'), dgField('frame', 'Dashed border', 'bool', el.frame), xywh(el), labelF(el)),
    wire:el => F2(dgField('dir', 'Current', 'sel', el.dir || 'out', [['out', 'Out of the page (•)'], ['in', 'Into the page (×)']]), dgField('rings', 'Field circles', 'num', el.rings ?? 0, ' min="0" max="6"'), dgField('rgap', 'Circle spacing', 'num', el.rgap ?? 22, ' min="6"'), dgField('r', 'Radius', 'num', el.r ?? 13), dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), labelF(el)),
    gnd:el => F2(dgField('x', 'X', 'num', el.x), dgField('y', 'Y', 'num', el.y), dgField('r', 'Size', 'num', el.r ?? 12)),
    ac:el => F2(two(el), labelF(el)), diode:el => F2(two(el), labelF(el)),
    mirror:el => F2(two(el), dgField('flip', 'Shade the other side', 'bool', el.flip), labelF(el)),
    meas:el => F2(dgField('kind', 'Tool', 'sel', el.kind || 'scale', [['scale', 'Spring scale'], ['ruler', 'Ruler'], ['cyl', 'Graduated cylinder'], ['thermo', 'Thermometer']]),
      dgField('val', 'Reading', 'num', el.val ?? 3.4), dgField('unit', 'Unit', 'text', el.unit || '', ' placeholder="e.g. N, cm, mL, °C"'),
      dgField('min', 'Scale starts at', 'num', el.min ?? 0), dgField('max', 'Scale ends at', 'num', el.max ?? 10), dgField('major', 'Number every', 'num', el.major ?? 1, ' min="0" step="any"'), dgField('minor', 'Small marks per number', 'num', el.minor ?? 5, ' min="1" max="10"'),
      dgField('nums', 'Show the numbers', 'bool', el.nums !== false), dgField('fs', 'Number size', 'num', el.fs ?? 12, ' min="8" max="30"'), xywh(el), labelF(el),
      `<details class="dg-more"${el.valExpr ? ' open' : ''}><summary>Follow the question’s numbers</summary><p class="help m-0">A variable or formula from the question, like <code>F</code> or <code>m*g</code>. Every version shows its own reading.</p>${F2(dgField('valExpr', 'Reading from', 'text', el.valExpr || '', ' placeholder="e.g. F"'))}</details>`),
    wave:el => F2(dgField('x', 'Start X', 'num', el.x), dgField('y', 'Center Y', 'num', el.y), dgField('w', 'Length', 'num', el.w), dgField('amp', 'Amplitude', 'num', el.amp), dgField('wl', 'Wavelength', 'num', el.wl), dgField('phase', 'Phase (°)', 'num', el.phase || 0), dgField('kind', 'Shape', 'sel', el.kind || '', [['', 'Sine'], ['square', 'Square'], ['triangle', 'Triangle']]), dgField('axis', 'Center line', 'bool', el.axis !== false), dgField('ampExpr', 'Amplitude from a variable', 'text', el.ampExpr, ' placeholder="optional"'), dgField('wlExpr', 'Wavelength from a variable', 'text', el.wlExpr, ' placeholder="optional, e.g. lambda"'), el.wlExpr ? dgField('wscale', 'Pixels per unit', 'num', el.wscale ?? 1) : ''),
    lens:el => F2(dgField('x', 'X', 'num', el.x), dgField('y', 'Axis Y', 'num', el.y), dgField('h', 'Height', 'num', el.h), dgField('kind', 'Type', 'sel', el.kind || '', [['', 'Converging'], ['diverging', 'Diverging']]), dgField('f', 'Focal length (px)', 'num', el.f || 0), dgField('fExpr', 'Focal length from', 'text', el.fExpr, ' placeholder="optional, e.g. f"'), dgField('scale', 'Pixels per unit', 'num', el.scale ?? 1), dgField('axis', 'Principal axis', 'bool', el.axis !== false), dgField('axisLen', 'Axis half-length', 'num', el.axisLen ?? 150), labelF(el)),
    image:el => F2(xywh(el), dgField('fit', 'Fit', 'sel', el.fit || '', [['', 'Keep shape'], ['stretch', 'Stretch']]), `<button class="btn sm wide" data-act="dg-img-replace">Replace picture…</button>`, dgTraceHTML(el)),
  };
  const ib = (act, icon, label, extra = '') => `<button class="dgp-ib" data-act="${act}" title="${esc(label)}" aria-label="${esc(label)}"${extra}>${dgI(icon, 16)}</button>`;
  const acts = F2(ib('dg-dup', 'copy', 'Duplicate (Ctrl+D)'), ib('dg-order', 'front', 'Bring to front', ' data-o="front"'), ib('dg-order', 'backward', 'Send to back', ' data-o="back"'), ib('dg-lock', s.every(e => e.lock) ? 'unlock' : 'lock', s.every(e => e.lock) ? 'Unlock' : 'Lock in place'), ib('dg-delel', 'trash', 'Delete (Del)', ' data-danger="1"'));
  const showSel = el => `<div class="dgp-seg wide" role="group" aria-label="Show on">${[['', 'Test and key'], ['key', 'Key only'], ['exam', 'Test only']].map(([v, l]) => `<button data-act="dg-show" data-v="${v}" aria-pressed="${(el.show || '') === v}">${l}</button>`).join('')}</div><p class="help m-0 wide">${(el.show || '') === 'key' ? 'Hidden on the test. Students draw it, and the key shows it.' : (el.show || '') === 'exam' ? 'Printed on the test, left off the key.' : 'Printed on both.'}</p>`;
  let h = '';
  if (s.length === 1){
    const el = s[0], tk = dgKind(el), nm = DG_NAMES[tk] || el.t;
    const g = (geo[el.t] || (() => ''))(el);
    h = `<div class="dgp-head"><span class="dgp-ico">${dgIcon(tk)}</span><div class="dgp-ht"><b>${esc(nm)}</b><span>${el.lock ? 'Locked · ' : ''}${el.show === 'key' ? 'Answer key only' : el.show === 'exam' ? 'Test only' : 'On the test and key'}</span></div></div><div class="dgp-acts">${acts}</div>
      ${sec(el.t === 'text' ? 'Text' : 'Shape', g)}${labelName ? sec('Label', labelSec(el)) : ''}${sec('Appearance', style(el))}${sec('Printing', showSel(el) + dgLvlChips(el))}`;
  } else if (s.length > 1){
    h = `<div class="dgp-head"><span class="dgp-ico">${dgI('layers', 20)}</span><div class="dgp-ht"><b>${s.length} selected</b><span>Shift-click to add or remove</span></div></div><div class="dgp-acts">${acts}</div>
      ${sec('Align', `<div class="dgp-row wide">${[['l', 'alignL', 'Left edges'], ['c', 'alignC', 'Centers across'], ['r', 'alignR', 'Right edges'], ['t', 'alignT', 'Top edges'], ['m', 'alignM', 'Middles'], ['b', 'alignB', 'Bottom edges']].map(([k, i, l]) => ib('dg-align', i, 'Align ' + l, ` data-a="${k}"`)).join('')}${s.length > 2 ? ib('dg-align', 'distH', 'Space evenly across', ' data-a="dh"') + ib('dg-align', 'distV', 'Space evenly down', ' data-a="dv"') : ''}</div>`)}
      ${sec('Appearance', F2(dgField('stroke', 'Line color', 'color', s[0].stroke || DRAW_INK), dgField('fill', 'Fill', 'fill', s[0].fill || 'none'), dgField('sw', 'Line width', 'num', s[0].sw ?? 2, ' step="0.5"'), dgField('dash', 'Line style', 'sel', s[0].dash || '', [['', 'Solid'], ['7 5', 'Dashed'], ['2 4', 'Dotted'], ['10 4 2 4', 'Dash-dot']]), dgField('lfs', 'Label size', 'num', s[0].lfs ?? 16)))}
      ${sec('Printing', showSel(s[0]))}${s.every(e => e.t === 'pen') ? `<button class="btn sm wide dgp-skb" data-act="dg-sk-sel">${dgI('sparkle', 14)} Clean up into parts</button>` : ''}`;
  } else {
    h = `<div class="dgp-head"><span class="dgp-ico">${dgI('grid', 20)}</span><div class="dgp-ht"><b>Canvas</b><span>Select something to edit it</span></div></div>
      ${sec('Size', `<label class="dg-f"><span>Width</span><input class="inp sm" type="number" data-dd2="w" value="${d.w}" min="60" max="1600"></label><label class="dg-f"><span>Height</span><input class="inp sm" type="number" data-dd2="h" value="${d.h}" min="40" max="1600"></label>
        <div class="dgp-row wide">${[[400, 260, 'Standard'], [520, 260, 'Wide'], [360, 360, 'Square'], [300, 400, 'Tall']].map(([w, hh, l]) => `<button class="dgp-chip${d.w === w && d.h === hh ? ' on' : ''}" data-act="dg-size" data-w="${w}" data-h="${hh}">${l}</button>`).join('')}</div>
        <button class="btn sm wide" data-act="dg-crop">${dgI('crop', 14)} Trim to the drawing</button>
        <label class="tog sm dg-f wide"><input type="checkbox" data-dd2="fit"${d.fit ? ' checked' : ''}>On tests, shrink-wrap around the drawing (for arrows whose size follows the numbers)</label>`)}
      ${sec('Look', `<label class="dg-f"><span>Grid size</span><input class="inp sm" type="number" data-dd2="grid" value="${d.grid || 10}" min="2" max="100"></label>
        <label class="dg-f"><span>Font</span><select class="inp sm" data-dd2="font">${[['', 'Serif (matches tests)'], ['Arial,Helvetica,sans-serif', 'Sans'], ['"Comic Sans MS","Chalkboard SE",cursive', 'Handwritten']].map(([a, b]) => `<option value="${esc(a)}"${(d.font || '') === a ? ' selected' : ''}>${b}</option>`).join('')}</select></label>
        <div class="dg-f wide"><span>Background</span><div class="dg-sw">${['#ffffff', 'none', '#f8fafc', '#fffbeb'].map(c => `<button class="dg-c${(d.bg || '#ffffff') === c ? ' on' : ''}" data-act="dg-bg" data-c="${c}" style="background:${c === 'none' ? 'repeating-linear-gradient(45deg,#fff 0 4px,#e2e8f0 4px 8px)' : c}" aria-label="${c === 'none' ? 'Transparent' : c}"></button>`).join('')}</div></div>
        <label class="dg-f wide"><span>Description for screen readers</span><textarea class="inp sm" rows="3" data-dd2="alt" placeholder="${esc(drawDescribe(d, null, 'key') || d.name)}">${esc(d.alt || '')}</textarea></label><p class="help m-0 wide">${d.alt ? 'Your own words are used.' : 'Left blank, EZA Physics writes it from the parts, with each version’s numbers.'}</p>${d.alt ? '<button class="btn sm wide" data-act="dg-alt-auto">Go back to the automatic description</button>' : '<button class="btn sm wide" data-act="dg-alt-edit">Start from the automatic description</button>'}`)}
      <div class="dgp-tips"><b>Tips</b><ul><li>Labels: <code>F_g</code> subscript, <code>m/s^2</code> superscript, <code>{m}</code> a question’s number.</li><li>Double-click text to type on the canvas.</li><li>Right-click anything for more.</li><li>Press <kbd>?</kbd> for every shortcut.</li></ul></div>`;
  }
  h += dgPanelExtra(d, s, sec);
  const layers = (d.els || []).slice().reverse(), lyName = el => DG_NAMES[dgKind(el)] || el.t, lyText = el => String(el.text || el.label || '').trim();
  const nmAll = {}, nmNo = {}; (d.els || []).forEach(el => { if (!lyText(el)){ const k = lyName(el); nmAll[k] = (nmAll[k] || 0) + 1; nmNo[el.id] = nmAll[k]; } });
  const lyRow = (el, i) => { const tk = dgKind(el), nm = lyName(el), tx = lyText(el), on = DG.sel.includes(el.id), one = on && DG.sel.length === 1;
    const title = tx || (nmAll[nm] > 1 ? `${nm} ${nmNo[el.id]}` : nm);
    const ord = one ? `<button class="dg-ly-b" data-act="dg-order" data-o="up" aria-label="Move forward" title="Move forward (])"${i === 0 ? ' disabled' : ''}>${ico('up', 15)}</button><button class="dg-ly-b" data-act="dg-order" data-o="down" aria-label="Move backward" title="Move backward ([)"${i === layers.length - 1 ? ' disabled' : ''}>${ico('down', 15)}</button>` : '';
    return `<div class="dg-ly${on ? ' on' : ''}${el.hidden ? ' off' : ''}" data-lyid="${esc(el.id)}"><button class="dg-ly-n" data-act="dg-sel" data-id="${el.id}" title="Click to select. Shift-click to add more."><span class="dg-ly-i">${dgIcon(tk)}</span><span class="dg-ly-t">${esc(title)}${tx ? `<small>${esc(nm)}</small>` : ''}</span>${el.show === 'key' ? '<span class="dg-key">key</span>' : ''}</button>${ord}<button class="dg-ly-b${el.hidden ? ' act' : ''}" data-act="dg-vis" data-id="${el.id}" aria-label="${el.hidden ? 'Show' : 'Hide'} ${esc(title)}" title="${el.hidden ? 'Hidden. Click to show' : 'Hide'}">${dgI(el.hidden ? 'eyeoff' : 'eye', 15)}</button><button class="dg-ly-b${el.lock ? ' act' : ''}" data-act="dg-lk" data-id="${el.id}" aria-label="${el.lock ? 'Unlock' : 'Lock'} ${esc(title)}" title="${el.lock ? 'Locked. Click to unlock' : 'Lock in place'}">${dgI(el.lock ? 'lock' : 'unlock', 15)}</button></div>`; };
  // Properties and Layers are two tabs at the top of the panel: each fills the panel and scrolls on its own, so neither covers the other
  const lyTab = S.ui.dgTab === 'layers';
  const tabs = `<div class="dgp-tabs" role="tablist" aria-label="Panel">${[['props', 'Properties', ''], ['layers', 'Layers', `<span class="dgp-n">${layers.length}</span>`]].map(([v, l, n]) => `<button role="tab" data-act="dg-tab" data-v="${v}" aria-selected="${(v === 'layers') === lyTab}">${l}${n}</button>`).join('')}</div>`;
  const lyHTML = `<div class="dgp-lyrs" role="tabpanel" aria-label="Layers"${lyTab ? '' : ' hidden'}>${layers.length ? '<p class="dg-ly-hint">Top of the list is in front. Shift-click to pick several.</p>' : ''}<div class="dg-lyr">${layers.map(lyRow).join('') || '<p class="help m-0 dg-ly-hint">Nothing drawn yet.</p>'}</div></div>`;
  const selKey = DG.sel.join(','), same = box.dataset.sel === selKey, op = $('.dgp-props', box), ol = $('.dgp-lyrs', box), keepP = same && op ? op.scrollTop : 0, keepL = ol ? ol.scrollTop : 0;
  box.innerHTML = `${tabs}<div class="dgp-props" role="tabpanel" aria-label="Properties"${lyTab ? ' hidden' : ''}>${h}</div>${lyHTML}`; box.dataset.sel = selKey;
  const np = $('.dgp-props', box), nl = $('.dgp-lyrs', box); if (np) np.scrollTop = keepP;
  if (nl){ nl.scrollTop = keepL; const r = !same && lyTab && $('.dg-ly.on', nl); if (r){ const rb = r.getBoundingClientRect(), lb = nl.getBoundingClientRect(); if (rb.top < lb.top) nl.scrollTop -= lb.top - rb.top; else if (rb.bottom > lb.bottom) nl.scrollTop += rb.bottom - lb.bottom; } }
  $$('.dgp-sec', box).forEach(x => x.addEventListener('toggle', () => { S.ui.dgSec = Object.assign({}, S.ui.dgSec, {[x.dataset.sec]:x.open}); saveSoon(); }));
}
Object.assign(ACT, {
  'dg-more':b => dgCardMenu(b.dataset.id, b, b),
  'dg-clearsearch':() => { S.ui.dgSearch = ''; renderDraw(); },
  'dg-new':async b => { if (b && b.dataset && b.dataset.u) S.ui.dgNewUnit = b.dataset.u; const d = await dgNewDialog(); S.ui.dgNewUnit = ''; if (d) dgOpen(d.id); },
  'dg-toggle':b => { const d = dgCur(), k = b.dataset.k; d[k] = d[k] === false; dgCommit(); b.setAttribute('aria-pressed', String(d[k] !== false)); dgCanvas(); },
  'dg-dlmenu':b => { const d = dgCur(); dgMenu(b, [{label:'Copy as picture', icon:'copy', hint:'Paste into slides, Docs or Word', kbd:'Ctrl+Shift+C', run:() => dgCopyPic(d)}, '-', {label:'PNG picture', icon:'download', hint:'For slides and documents', run:() => dgDownload(d, 'png')}, {label:'SVG', icon:'download', hint:'Sharp at any size', run:() => dgDownload(d, 'svg')}, {label:'Share file (.json)', icon:'download', hint:'A colleague can import and edit it', run:() => dgDownload(d, 'json')}], b); },
  'dg-help':() => dgShortcuts(),
  'dg-sw':b => { dgSelEls().forEach(el => { el.sw = +b.dataset.w; }); dgCommit(); dgCanvas(); dgPanel(); },
  'dg-dashq':() => { const s = dgSelEls(), on = !s.every(e => e.dash); s.forEach(el => { el.dash = on ? '7 5' : ''; }); dgCommit(); dgCanvas(); dgPanel(); },
  'dg-keyonly':() => { const s = dgSelEls(), on = !s.every(e => e.show === 'key'); s.forEach(el => { el.show = on ? 'key' : ''; }); dgCommit(); dgCanvas(); dgPanel(); toast(on ? 'Answer key only: students won’t see it on the test' : 'Shown on the test and the key'); },
  'dg-show':b => { dgSelEls().forEach(el => { el.show = b.dataset.v; }); dgCommit(); dgCanvas(); dgPanel(); },
  'dg-size':b => { const d = dgCur(); d.w = +b.dataset.w; d.h = +b.dataset.h; dgCommit(); dgCanvas(); dgPanel(); },
});

/* ---------- Quick builders: pick a setup, tick what to show, and get a finished diagram to keep editing ----------
   Forces start at the body's center and are solid; velocity and acceleration are dashed and drawn beside the body.
   Labels can be blanks for students (the key shows them). Lengths show relative size, not a scale. */
const QB_INK = '#1e293b', QB_FORCE = '#1d4ed8', QB_MOTION = '#dc2626';
const QB_FORCES = [['g', 'Gravity', 270, 'F_g'], ['N', 'Normal', 90, 'F_N'], ['f', 'Friction', 180, 'F_f'], ['T', 'Tension', 30, 'F_T'], ['T2', 'Second tension', 150, 'F_T2'], ['a', 'Applied', 0, 'F_a'], ['s', 'Spring', 180, 'F_s'], ['air', 'Air resistance', 90, 'F_air'], ['F', 'Other force', 45, 'F']];
const QB_FBD_EX = {
  push:{name:'Box pushed across a floor', body:'block', on:{g:1, N:1, a:1, f:1}, vel:'right'},
  ramp:{name:'Block sliding down a 30° ramp', body:'block', on:{g:1, N:1, f:1}, ang:{N:120, f:30}, vel:'downleft'},
  sign:{name:'Sign hanging from two cables', body:'dot', on:{g:1, T:1, T2:1}, ang:{T:45, T2:135}, lab:{T:'F_T1', T2:'F_T2'}},
  fall:{name:'Falling ball with air resistance', body:'ball', on:{g:1, air:1}, len:{g:1.5, air:0.7}, vel:'down', acc:'down'},
  sled:{name:'Sled pulled at an angle', body:'block', on:{g:1, N:1, T:1, f:1}, comps:{T:1}, vel:'right'}
};
function qbFbdState(ex){ const e = QB_FBD_EX[ex] || {}; return {body:e.body || 'block', color:'color', vel:e.vel || 'none', acc:e.acc || 'none', forces:QB_FORCES.map(([k, , ang, lab]) => ({k, on:!!(e.on || {g:1, N:1})[k], ang:(e.ang || {})[k] ?? ang, len:(e.len || {})[k] ?? 1, label:(e.lab || {})[k] || lab, blank:false, comps:!!(e.comps || {})[k]}))}; }
const QB_DIRS = {right:0, upright:45, up:90, upleft:135, left:180, downleft:210, down:270, downright:330};
function qbBody(kind, cx, cy, label){
  if (kind === 'dot') return [{t:'dot', x:cx, y:cy, r:5, fill:QB_INK}];
  if (kind === 'ball') return [{t:'ellipse', x:cx - 26, y:cy - 26, w:52, h:52, label:label || '', fill:'#fef3c7'}];
  if (kind === 'cart') return [{t:'cart', x:cx - 42, y:cy - 28, w:84, h:56, label:label || '', fill:'#e0e7ff'}];
  return [{t:'rect', x:cx - 36, y:cy - 26, w:72, h:52, label:label || '', fill:'#fef3c7'}];
}
const qbHalf = kind => kind === 'dot' ? [6, 6] : kind === 'ball' ? [26, 26] : kind === 'cart' ? [42, 28] : [36, 26];
function qbMotion(dir, lab, cx, cy, half, taken, col){ // a dashed v or a arrow beside the body, in the emptiest direction, never on it
  if (!dir || dir === 'none' || !(dir in QB_DIRS)) return [];
  const A = QB_DIRS[dir], gap = (a, b) => { const d = Math.abs(((a - b) % 360 + 540) % 360 - 180); return d; };
  const spot = [45, 135, 225, 315, 90, 270, 0, 180].map(s => [s, Math.min(180, ...taken.map(t => gap(s, t)))]).sort((p, q) => q[1] - p[1])[0][0]; taken.push(spot);
  const R = Math.hypot(half[0], half[1]) + 50, mx = cx + R * Math.cos(spot * Math.PI / 180), my = cy - R * Math.sin(spot * Math.PI / 180), L = 46;
  return [{t:'vector', x:mx - L / 2 * Math.cos(A * Math.PI / 180), y:my + L / 2 * Math.sin(A * Math.PI / 180), len:L, ang:A, label:lab, stroke:col, sw:2, noSpread:true}];
}
function qbFbdBuild(st){
  const cx = 200, cy = 150, half = qbHalf(st.body), col = st.color === 'bw' ? QB_INK : QB_FORCE, mcol = st.color === 'bw' ? QB_INK : QB_MOTION;
  const els = qbBody(st.body, cx, cy, '');
  st.forces.filter(f => f.on).forEach(f => els.push({t:'vector', x:cx, y:cy, len:Math.round(70 * (+f.len || 1)), ang:+f.ang || 0, label:f.label, lblank:!!f.blank, comps:!!f.comps, stroke:col, sw:2.5}));
  const taken = st.forces.filter(f => f.on).map(f => ((+f.ang || 0) % 360 + 360) % 360);
  els.push(...qbMotion(st.vel, 'v', cx, cy, half, taken, mcol), ...qbMotion(st.acc, 'a', cx, cy, half, taken, mcol));
  return {w:400, h:300, bg:'#ffffff', els, fit:true, pad:40};
}
function qbFbdForm(st){
  const opt = (v, l, cur) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${l}</option>`;
  const dirSel = (k, cur) => `<select class="inp" data-b="${k}">${[['none', 'None'], ['right', 'Right'], ['left', 'Left'], ['up', 'Up'], ['down', 'Down'], ['upright', 'Up and right'], ['upleft', 'Up and left'], ['downright', 'Down and right'], ['downleft', 'Down and left']].map(([v, l]) => opt(v, l, cur)).join('')}</select>`;
  return `<div class="qb-row">${F('Start from an example', `<select class="inp" data-b="ex"><option value="">Choose one…</option>${Object.entries(QB_FBD_EX).map(([k, e]) => `<option value="${k}">${esc(e.name)}</option>`).join('')}</select>`)}
    ${F('Body', `<select class="inp" data-b="body">${[['dot', 'Dot'], ['block', 'Block'], ['ball', 'Ball'], ['cart', 'Cart']].map(([v, l]) => opt(v, l, st.body)).join('')}</select>`)}
    ${F('Colors', `<select class="inp" data-b="color">${opt('color', 'Color', st.color)}${opt('bw', 'Black and white', st.color)}</select>`)}</div>
    <div class="qb-forces"><div class="qb-fh"><span></span><span>Force</span><span>Direction (°)</span><span>Length</span><span>Label</span><span>Blank</span><span>Parts</span></div>
    ${st.forces.map((f, i) => `<div class="qb-f${f.on ? '' : ' off'}"><input type="checkbox" data-b="forces.${i}.on"${f.on ? ' checked' : ''} aria-label="Show ${QB_FORCES[i][1]}"><span>${QB_FORCES[i][1]}</span><input class="inp" type="number" step="any" data-b="forces.${i}.ang" value="${f.ang}" aria-label="Direction in degrees, 0 is right, 90 is up"><select class="inp" data-b="forces.${i}.len">${[0.5, 0.75, 1, 1.25, 1.5, 2].map(v => opt(v, v + '×', f.len)).join('')}</select><input class="inp" data-b="forces.${i}.label" value="${esc(f.label)}" aria-label="Label"><input type="checkbox" data-b="forces.${i}.blank"${f.blank ? ' checked' : ''} aria-label="Blank for students"><input type="checkbox" data-b="forces.${i}.comps"${f.comps ? ' checked' : ''} aria-label="Show x and y parts"></div>`).join('')}</div>
    <div class="qb-row">${F('Velocity (dashed)', dirSel('vel', st.vel))}${F('Acceleration (dashed)', dirSel('acc', st.acc))}</div>
    <p class="help m-0">Directions are degrees counterclockwise from the right: 0° right, 90° up, 180° left, 270° down. On a ramp rising to the right at θ, the normal force is 90° + θ. Lengths show which force is bigger, not a scale. A blank label prints as a line; the key shows the label.</p>`;
}
function qbPulleyState(){ return {setup:'atwood', color:'color', l:'m_1', r:'m_2', lb:false, rb:false, lower:'none', motion:'none', T:false, g:false, a:false, N:false, f:false, fdir:'away', ang:30, strands:2}; }
function qbPulleyBuild(st){
  const col = st.color === 'bw' ? QB_INK : QB_FORCE, mcol = st.color === 'bw' ? QB_INK : QB_MOTION, els = [];
  const V = (x, y, len, ang, label, o) => Object.assign({t:'vector', x, y, len, ang, label, stroke:col, sw:2.2, noSpread:true}, o || {});
  const M = (x, y, ang, label) => ({t:'vector', x, y, len:40, ang, label, stroke:mcol, sw:2, noSpread:true});
  const box = (x, y, w, h, label, blank, fill) => ({t:'rect', x, y, w, h, label, lblank:blank, fill:fill || '#fef3c7'});
  const fallR = st.motion === 'right', fallL = st.motion === 'left';
  if (st.setup === 'atwood'){
    const C = [200, 76], r = 30, yL = st.lower === 'left' ? 180 : st.lower === 'right' ? 130 : 150, yR = st.lower === 'right' ? 180 : st.lower === 'left' ? 130 : 150, w = 52, h = 48;
    els.push({t:'line', x1:140, y1:22, x2:260, y2:22, sw:3}, {t:'line', x1:200, y1:22, x2:200, y2:C[1], sw:2.5}, {t:'pulley', x:C[0], y:C[1], r},
      {t:'rope', x1:C[0] - r, y1:C[1], x2:C[0] - r, y2:yL, sw:1.6}, {t:'rope', x1:C[0] + r, y1:C[1], x2:C[0] + r, y2:yR, sw:1.6},
      box(C[0] - r - w / 2, yL, w, h, st.l, st.lb), box(C[0] + r - w / 2, yR, w, h, st.r, st.rb, '#e0e7ff'));
    if (st.T) els.push(V(C[0] - r - 12, yL, 42, 90, 'T'), V(C[0] + r + 12, yR, 42, 90, 'T'));
    if (st.g) els.push(V(C[0] - r, yL + h, 50, 270, 'F_g1'), V(C[0] + r, yR + h, 50, 270, 'F_g2'));
    if (st.a && (fallL || fallR)) els.push(M(C[0] - r - w / 2 - 26, yL + (fallL ? 4 : h - 4), fallL ? 270 : 90, 'a'), M(C[0] + r + w / 2 + 26, yR + (fallR ? 4 : h - 4), fallR ? 270 : 90, 'a'));
    return {w:400, h:280, bg:'#ffffff', els, fit:true, pad:44};
  }
  if (st.setup === 'table'){
    const top = 160, edge = 290, bw = 76, bh = 44, bx = 130, yr = top - bh / 2, r = 13, C = [edge, yr + r], hy = 236;
    els.push(box(40, top, edge - 40, 12, '', false, '#e2e8f0'), box(52, top + 12, 10, 80, '', false, '#cbd5e1'), box(edge - 22, top + 12, 10, 80, '', false, '#cbd5e1'),
      box(bx, top - bh, bw, bh, st.l, st.lb), {t:'rope', x1:bx + bw, y1:yr, x2:C[0], y2:yr, sw:1.6}, {t:'line', x1:edge - 6, y1:top, x2:C[0], y2:C[1], sw:2}, {t:'pulley', x:C[0], y:C[1], r},
      {t:'rope', x1:C[0] + r, y1:C[1], x2:C[0] + r, y2:hy, sw:1.6}, box(C[0] + r - 22, hy, 44, 44, st.r, st.rb, '#e0e7ff'));
    const cx = bx + bw / 2;
    if (st.T) els.push(V(bx + bw, yr, 46, 0, 'T'), V(C[0] + r + 12, hy, 42, 90, 'T'));
    if (st.g) els.push(V(cx + 22, yr, 50, 270, 'F_g1'), V(C[0] + r, hy + 44, 46, 270, 'F_g2'));
    if (st.N) els.push(V(cx - 22, yr, 50, 90, 'F_N'));
    if (st.f) els.push(V(bx, yr + 8, 40, st.fdir === 'toward' ? 0 : 180, 'F_f'));
    if (st.a && (fallL || fallR)) els.push(M(cx - 20, top - bh - 22, fallR ? 0 : 180, 'a'), M(C[0] + r + 48, hy + (fallR ? 4 : 40), fallR ? 270 : 90, 'a'));
    return {w:420, h:320, bg:'#ffffff', els, fit:true, pad:44};
  }
  if (st.setup === 'ramp'){
    const A = Math.max(10, Math.min(60, +st.ang || 30)), a = A * Math.PI / 180, w = Math.round(Math.min(260, 190 / Math.tan(a))), x0 = 60, y0 = 260, hh = w * Math.tan(a);
    const L = w / Math.cos(a), bw = 64, bh = 40, s = L * 0.5, ux = Math.cos(a), uy = -Math.sin(a), nx = -Math.sin(a), ny = -Math.cos(a);
    const P = [x0 + s * ux, y0 + s * uy], cx = P[0] + nx * bh / 2, cy = P[1] + ny * bh / 2, corner = [x0 + w, y0 - hh], r = 12;
    const C = [corner[0] + nx * (bh / 2 - r), corner[1] + ny * (bh / 2 - r)], T = [C[0] + nx * r, C[1] + ny * r], face = [cx + ux * bw / 2, cy + uy * bw / 2], hy = C[1] + 70;
    els.push({t:'incline', x:x0, y:y0, w, ang:A, label:'θ'}, {t:'rect', x:cx - bw / 2, y:cy - bh / 2, w:bw, h:bh, label:st.l, lblank:st.lb, fill:'#fef3c7', rot:A},
      {t:'rope', x1:face[0], y1:face[1], x2:T[0], y2:T[1], sw:1.6}, {t:'pulley', x:C[0], y:C[1], r}, {t:'rope', x1:C[0] + r, y1:C[1], x2:C[0] + r, y2:hy, sw:1.6}, box(C[0] + r - 22, hy, 44, 44, st.r, st.rb, '#e0e7ff'));
    if (st.T) els.push(V(face[0], face[1], 44, A, 'T'), V(C[0] + r + 12, hy, 42, 90, 'T'));
    if (st.g) els.push(V(cx + ux * 18, cy + uy * 18, 52, 270, 'F_g1'), V(C[0] + r, hy + 44, 46, 270, 'F_g2'));
    if (st.N) els.push(V(cx - ux * 18, cy - uy * 18, 50, 90 + A, 'F_N'));
    if (st.f) els.push(V(cx - ux * bw / 2, cy - uy * bw / 2, 40, st.fdir === 'toward' ? A : A + 180, 'F_f'));
    if (st.a && (fallL || fallR)) els.push(M(cx + nx * 46 - ux * 20, cy + ny * 46 - uy * 20, fallR ? A : A + 180, 'a'), M(C[0] + r + 48, hy + (fallR ? 4 : 40), fallR ? 270 : 90, 'a'));
    return {w:420, h:320, bg:'#ffffff', els, fit:true, pad:44};
  }
  // block and tackle: the load hangs from n strands
  const n = Math.max(1, Math.min(4, +st.strands || 2)), xs = Array.from({length:n}, (_, i) => n === 1 ? 200 : 186 + 28 * i / (n - 1)), topY = 60, botY = 170;
  els.push({t:'line', x1:140, y1:22, x2:260, y2:22, sw:3}, {t:'line', x1:200, y1:22, x2:200, y2:topY - 18, sw:2.5}, {t:'pulley', x:200, y:topY, r:20});
  if (n > 1) els.push({t:'pulley', x:200, y:botY, r:20}, {t:'line', x1:200, y1:botY + 20, x2:200, y2:212, sw:2});
  xs.forEach(x => els.push({t:'rope', x1:x, y1:topY + 8, x2:x, y2:n > 1 ? botY - 8 : 212, sw:1.6}));
  els.push({t:'rope', x1:180, y1:topY, x2:150, y2:150, sw:1.6}, box(165, 212, 70, 50, st.l, st.lb), {t:'text', x:262, y:(topY + botY) / 2 + 4, text:`${n} strand${n > 1 ? 's' : ''}`, fs:13});
  if (st.T) els.push(V(150, 150, 40, 252, 'F'));
  if (st.g) els.push(V(200, 262, 50, 270, 'F_g'));
  return {w:400, h:320, bg:'#ffffff', els, fit:true, pad:44};
}
function qbPulleyForm(st){
  const opt = (v, l, cur) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${l}</option>`, chk = (k, l) => `<label class="tog"><input type="checkbox" data-b="${k}"${st[k] ? ' checked' : ''}>${l}</label>`;
  const t = st.setup, two = t !== 'tackle';
  return `<div class="qb-row">${F('Setup', `<select class="inp" data-b="setup" data-redraw>${[['atwood', 'Atwood machine'], ['table', 'Table with a hanging mass'], ['ramp', 'Ramp with a hanging mass'], ['tackle', 'Block and tackle']].map(([v, l]) => opt(v, l, t)).join('')}</select>`)}${F('Colors', `<select class="inp" data-b="color">${opt('color', 'Color', st.color)}${opt('bw', 'Black and white', st.color)}</select>`)}</div>
    <div class="qb-row">${F(t === 'atwood' ? 'Left mass' : t === 'tackle' ? 'Load' : 'Block', `<input class="inp" data-b="l" value="${esc(st.l)}">`)}${two ? F(t === 'atwood' ? 'Right mass' : 'Hanging mass', `<input class="inp" data-b="r" value="${esc(st.r)}">`) : F('Strands holding the load', `<select class="inp" data-b="strands">${[1, 2, 3, 4].map(v => opt(v, v, st.strands)).join('')}</select>`)}</div>
    <div class="qb-checks">${chk('lb', 'First label blank')}${two ? chk('rb', 'Second label blank') : ''}${chk('T', two ? 'Tension' : 'Pulling force')}${chk('g', 'Gravity')}${t === 'table' || t === 'ramp' ? chk('N', 'Normal force') + chk('f', 'Friction') : ''}${two ? chk('a', 'Acceleration (dashed)') : ''}</div>
    <div class="qb-row">${t === 'atwood' ? F('Hangs lower', `<select class="inp" data-b="lower">${opt('none', 'Neither', st.lower)}${opt('left', 'Left', st.lower)}${opt('right', 'Right', st.lower)}</select>`) : ''}${two ? F('Motion', `<select class="inp" data-b="motion">${opt('none', 'Not shown', st.motion)}${opt('right', t === 'atwood' ? 'Right side falls' : 'Hanging mass falls', st.motion)}${opt('left', t === 'atwood' ? 'Left side falls' : 'Hanging mass rises', st.motion)}</select>`) : ''}${t === 'table' || t === 'ramp' ? F('Friction points', `<select class="inp" data-b="fdir">${opt('away', 'Away from the pulley', st.fdir)}${opt('toward', 'Toward the pulley', st.fdir)}</select>`) : ''}${t === 'ramp' ? F('Ramp angle (°)', `<input class="inp" type="number" min="10" max="60" data-b="ang" value="${st.ang}">`) : ''}</div>
    <p class="help m-0">Strings are drawn taut. One light string over a frictionless pulley has one tension, T. Labels like m_1 print as m₁; tick a blank to leave a line for students.</p>`;
}
const QB = {fbd:{name:'Free body diagram', unit:'Forces & Dynamics', state:() => qbFbdState(''), form:qbFbdForm, build:qbFbdBuild},
  pulley:{name:'Pulley setup', unit:'Forces & Dynamics', state:qbPulleyState, form:qbPulleyForm, build:qbPulleyBuild}};
async function qbDialog(kind){
  const B = QB[kind]; if (!B) return; let st = B.state();
  const draw = root => { const pv = $('#qb-pv', root); try { pv.innerHTML = drawingSVG(B.build(st), null, 'key'); } catch (e){ pv.textContent = e.message; } };
  const form = root => { $('#qb-form', root).innerHTML = B.form(st); };
  const r = await modal({title:`Build a ${B.name.toLowerCase()}`, wide:true, body:`<div class="qb"><div id="qb-form" class="qb-form"></div><div class="qb-side"><div id="qb-pv" class="qb-pv" aria-label="Preview"></div>${F('Name', `<input class="inp" id="qb-name" value="${esc(B.name)}">`)}</div></div>`,
    onOpen:root => { form(root); draw(root);
      root.addEventListener('input', e => { const el = e.target, k = el.dataset && el.dataset.b; if (!k) return;
        if (k === 'ex'){ if (el.value){ st = qbFbdState(el.value); $('#qb-name', root).value = QB_FBD_EX[el.value].name; form(root); } draw(root); return; }
        const v = el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' || el.type !== 'number' ? (el.type === 'number' ? +el.value : el.value) : (el.value === '' ? '' : +el.value);
        setPath(st, k, /\.(len)$/.test(k) || k === 'strands' ? +v : v);
        if (/\.on$/.test(k)){ const row = el.closest('.qb-f'); if (row) row.classList.toggle('off', !v); }
        if (el.hasAttribute('data-redraw')) form(root); draw(root); }); },
    actions:[{label:'Cancel', value:null}, {label:'Create diagram', kind:'primary', run:root => ($('#qb-name', root).value || '').trim() || B.name}]});
  if (!r) return;
  const now = new Date().toISOString(), base = B.build(st), d = Object.assign({}, base, {id:dgId(), name:r, unit:B.unit, created:now, updated:now});
  d.els = d.els.map(e => Object.assign({id:dgId()}, e));
  if (d.fit){ const bs = d.els.map(drawBox), pad = d.pad || 40, x0 = Math.min(...bs.map(b => b.x)) - pad, y0 = Math.min(...bs.map(b => b.y)) - pad, x1 = Math.max(...bs.map(b => b.x + b.w)) + pad, y1 = Math.max(...bs.map(b => b.y + b.h)) + pad;
    d.els.forEach(e => dgShiftEl(e, -x0, -y0)); d.w = Math.ceil(x1 - x0); d.h = Math.ceil(y1 - y0); delete d.fit; delete d.pad; }
  S.diagrams.push(d); drawSync(); saveSoon(); dgOpen(d.id); toast(`“${r}” is ready. Change anything in the editor, or put it on a question.`, 'success');
}
function dgShiftEl(e, dx, dy){ ['x', 'x1', 'x2'].forEach(k => { if (typeof e[k] === 'number') e[k] = Math.round((e[k] + dx) * 10) / 10; }); ['y', 'y1', 'y2'].forEach(k => { if (typeof e[k] === 'number') e[k] = Math.round((e[k] + dy) * 10) / 10; }); if (Array.isArray(e.pts)) e.pts = e.pts.map(p => [p[0] + dx, p[1] + dy]); }
async function qbPick(){
  const r = await modal({title:'Quick build', body:`<div class="grid gap-2">${Object.entries(QB).map(([k, b]) => `<button class="boxrow gv-opt" data-v="${k}"><b>${esc(b.name)}</b><span class="help">${k === 'fbd' ? 'A body with the forces you pick, plus dashed velocity and acceleration' : 'Atwood machine, table, ramp, or block and tackle, with the forces you pick'}</span></button>`).join('')}</div>`,
    onOpen:root => { $$('.gv-opt', root).forEach(b => b.onclick = () => { root.dataset.pick = b.dataset.v; $('.mbox [data-mi="1"]', root).click(); }); },
    actions:[{label:'Cancel', value:null}, {label:'Next', kind:'primary', run:root => root.dataset.pick || 'fbd'}]});
  if (r) qbDialog(r);
}
Object.assign(ACT, {'dg-build':() => qbPick(), 'dg-build-fbd':() => qbDialog('fbd'), 'dg-build-pulley':() => qbDialog('pulley')});
