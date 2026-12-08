/* ---------- Seating charts ----------
   A room is a set of tables (a single desk is a table with one seat). Each class (a roster in Classes) keeps its rules
   and its past charts: ones made here, and ones the teacher imports from a spreadsheet, PDF or Word file. A new chart is
   found by a rule-based search (simulated annealing over seat swaps, no AI): it keeps apart who must be apart, keeps
   front-seat students near the board, and above all avoids putting students with partners and neighbors they sat with
   on recent charts. Student names stay in the teacher's own saved work (S.meta.seating), like class lists. */
const SEAT = {open:false, edit:false, selK:'', selT:'', viewId:'', undo:[], proj:false, bg:[], prevFocus:null, ro:null};
Object.assign(IC, {seat:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', upload:'<path d="M12 15V3M7 8l5-5 5 5"/><path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/>'});
if (!IC.plus) IC.plus = '<path d="M12 5v14M5 12h14"/>';
if (!IC.search) IC.search = '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>';
const SEAT_NEAR = 1.6; // seats this close (centre to centre, in seat widths) at different tables count as neighbors
const SEAT_DECAY = 0.8; // each older chart counts this much less than the one after it

/* --- saved data --- */
function seatData(){
  let d = S.meta.seating; if (!isObj(d)) d = S.meta.seating = {v:1, rooms:[], cls:{}};
  if (!Array.isArray(d.rooms)) d.rooms = []; if (!isObj(d.cls)) d.cls = {};
  return d;
}
function seatRosters(){ return (S.rosters || []).filter(r => r && r.id); }
function seatRoster(){ const rs = seatRosters(); return rs.find(r => r.id === S.ui.seatCls) || rs[0] || null; }
function seatCls(id){
  const d = seatData(); id = id || (seatRoster() || {}).id || ''; if (!id) return null;
  let c = d.cls[id]; if (!isObj(c)) c = d.cls[id] = {};
  if (!isObj(c.rules)) c.rules = {}; const R = c.rules;
  ['apart', 'together'].forEach(k => { if (!Array.isArray(R[k])) R[k] = []; });
  ['front', 'skip'].forEach(k => { if (!Array.isArray(R[k])) R[k] = []; });
  if (!isObj(R.lock)) R.lock = {}; if (!isObj(R.tags)) R.tags = {};
  // Keep-apart and sit-together rules are groups of any size; older pair rules become groups of two
  if (!Array.isArray(R.groups)) R.groups = [];
  ['apart', 'together'].forEach(k => { R[k].splice(0).forEach(([a, b]) => { if (a && b && !seatFindGroup(R, k, [a, b])) R.groups.push({id:uid(), k, names:[a, b], near:true}); }); });
  if (!isObj(c.opts)) c.opts = {look:0, empty:'back', move:true, mix:false};
  if (!Array.isArray(c.charts)) c.charts = [];
  return c;
}
function seatBase(c){ const d = seatData(); return d.rooms.find(r => r.id === (c && c.room)) || d.rooms.find(r => r.id === S.ui.seatRoom) || d.rooms[0] || null; }
/* A class bigger than its room gets extra seats at some tables, for that class only: {tableId: seats added}. The room itself
   doesn't change, so a class of 32 and a class of 33 share it. Each chart keeps the extra seats it was made with. */
function seatEff(room, extra){
  if (!room || !isObj(extra) || !Object.keys(extra).some(k => extra[k] > 0)) return room;
  return Object.assign({}, room, {tables:room.tables.map(t => extra[t.id] > 0 ? Object.assign({}, t, {n:Math.max(1, t.n | 0) + extra[t.id], extra:extra[t.id]}) : t)});
}
function seatFixedExtra(c, b){ const o = c.opts; return o.extra === 'fixed' && b && b.tables.some(t => t.id === o.extraAt) ? {[o.extraAt]:Math.max(1, Math.min(4, o.extraN | 0 || 1))} : {}; }
function seatRoomOfChart(c, ch){ const b = seatData().rooms.find(r => r.id === (ch && ch.room)) || seatBase(c); return seatEff(b, ch && ch.extra); }
// The room as the screen shows it: while editing, the room itself; otherwise with the extra seats of the chart on show
function seatRoom(c){
  const b = seatBase(c); if (SEAT.edit || !b || !c || !c.opts) return b;
  const sh = seatShown(c); if (sh && sh.kind === 'view' && sh.ch.src !== 'import' && sh.ch.room !== b.id){ const r = seatData().rooms.find(x => x.id === sh.ch.room); if (r) return seatEff(r, sh.ch.extra); }
  return sh && sh.ch.room === b.id && sh.ch.src !== 'import' ? seatEff(b, sh.ch.extra) : seatEff(b, seatFixedExtra(c, b));
}
// Where extra seats go when the generator picks: one table at a time, trying each and keeping the one whose chart scores best,
// so the bigger group lands where it keeps past partners apart (and moves around from chart to chart). One extra per table first.
function seatPickExtra(c, ro, base, need){
  const ex = {}, multi = base.tables.filter(t => (t.n | 0) > 1), pool = multi.length ? multi : base.tables;
  const last = seatLatest(c), was = (last && last.room === base.id && last.extra) || {}; // the bigger table moves around: last chart's costs a little more
  for (let k = 0; k < need && pool.length; k++){
    const low = Math.min(...pool.map(t => ex[t.id] || 0)); let best = null;
    pool.filter(t => (ex[t.id] || 0) === low).forEach(t => { const tr = Object.assign({}, ex, {[t.id]:(ex[t.id] || 0) + 1}); seatSolve(c, ro, seatEff(base, tr), 1, 0.35); const v = SEAT.lastCost + (was[t.id] ? 40 : 0); if (!best || v < best.cost) best = {cost:v, id:t.id}; });
    ex[best.id] = (ex[best.id] || 0) + 1;
  }
  return ex;
}
// A group of the given kind holding exactly these students
function seatFindGroup(R, k, names){ const key = names.map(seatNorm).sort().join('|'); return R.groups.find(g => g.k === k && g.names.map(seatNorm).sort().join('|') === key); }
// Every pair inside the groups: keep-apart pairs (and whether neighbors count too), sit-together pairs
function seatGroupPairs(c){
  const apart = new Map(), together = [];
  c.rules.groups.forEach(g => { const L = g.names.filter(Boolean); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++){
    if (g.k === 'apart'){ const key = seatPK(L[i], L[j]), o = apart.get(key); apart.set(key, {near:!!(o && o.near) || g.near !== false, g:o ? o.g : g}); } else together.push([L[i], L[j], g]); } });
  return {apart, together};
}
const seatNorm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’.]/g, '').replace(/[^a-z0-9 -]+/g, ' ').replace(/\s+/g, ' ').trim();
const seatPK = (a, b) => { const x = seatNorm(a), y = seatNorm(b); return x < y ? x + '|' + y : y + '|' + x; };
function seatNames(ro){ const seen = new Set(), out = []; ((ro && ro.students) || []).forEach(n => { n = String(n || '').trim(); const k = seatNorm(n); if (n && k && !seen.has(k)){ seen.add(k); out.push(n); } }); return out; }
// The students to seat: the class list minus anyone marked "not seated"
function seatStudents(c, ro){ const skip = new Set(c.rules.skip.map(seatNorm)); return seatNames(ro).filter(n => !skip.has(seatNorm(n))); }
// Saved charts that count, newest first
function seatUsed(c){ return c.charts.map((x, i) => [x, i]).filter(([x]) => x.use !== false).sort((a, b) => String(b[0].at || '').localeCompare(String(a[0].at || '')) || b[1] - a[1]).map(([x]) => x); }
function seatLatest(c){ return seatUsed(c).find(x => x.src === 'made') || null; }
const seatToday = () => typeof localDay === 'function' ? localDay() : new Date().toISOString().slice(0, 10);
const seatFmt = s => { const d = s && new Date(s + 'T12:00:00'); return d && !isNaN(d) ? d.toLocaleDateString(undefined, {month:'short', day:'numeric', year:'numeric'}) : (s || 'No date'); };

/* --- room geometry: a table's seats sit one seat-width apart; x grows to the right, y grows away from the board --- */
const seatRoundD = n => Math.max(2.2, n * 1.3 / Math.PI + 1.2); // a round table's width, in seat widths
function seatTW(t){ const n = Math.max(1, t.n | 0); if (t.shape === 'round' && n > 1){ const D = seatRoundD(n); return [D, D]; } if (t.shape === 'block' && n > 1){ const c = Math.ceil(n / 2); return t.rot ? [2, c] : [c, 2]; } return t.rot ? [1, n] : [n, 1]; }
function seatPos(t, i){ const n = Math.max(1, t.n | 0); if (t.shape === 'round' && n > 1){ const D = seatRoundD(n), r = D / 2 - 0.5, f = -Math.PI / 2 + i * 2 * Math.PI / n; return [t.x + D / 2 + r * Math.cos(f) - 0.5, t.y + D / 2 + r * Math.sin(f) - 0.5]; } if (t.shape === 'block' && n > 1){ const c = Math.ceil(n / 2); return t.rot ? [t.x + Math.floor(i / c), t.y + i % c] : [t.x + i % c, t.y + Math.floor(i / c)]; } return t.rot ? [t.x, t.y + i] : [t.x + i, t.y]; }
// A table's turn in degrees (clockwise, any angle); its seats turn with it about the table's centre
const seatAng = t => (((+t.ang || 0) % 360) + 360) % 360;
function seatCenter(t, i){ const [w, h] = seatTW(t), [sx, sy] = seatPos(t, i), cx = t.x + w / 2, cy = t.y + h / 2, a = seatAng(t) * Math.PI / 180, dx = sx + 0.5 - cx, dy = sy + 0.5 - cy;
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)]; }
function seatTBox(t){ const [w, h] = seatTW(t), cx = t.x + w / 2, cy = t.y + h / 2, a = seatAng(t) * Math.PI / 180, ex = (Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))) / 2, ey = (Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a))) / 2;
  return [cx - ex, cy - ey, cx + ex, cy + ey]; }
/* Parts of the room drawn on the map: a board, door, windows, desks and so on. Each is a box {id, k, x, y, w, h, ang, label}
   in seat widths (about 2 feet), turned about its centre like a table. A room that never placed its own parts gets a board
   across the front of its tables, which follows the tables until the teacher moves it. */
const SEAT_ITEMS = [
  ['board', 'Board', 8, 0.45], ['screen', 'Projector screen', 5, 0.3], ['door', 'Door', 1.8, 0.3], ['window', 'Windows', 4, 0.3],
  ['desk', 'Teacher’s desk', 3, 1.4], ['station', 'Lab station', 3, 1.3], ['sink', 'Sink', 2, 1.2], ['cabinet', 'Cabinets', 4, 1],
  ['shelf', 'Shelves', 3, 0.6], ['outlet', 'Outlet', 0.6, 0.35], ['walls', 'Walls', 16, 12], ['label', 'Label', 2.5, 1],
  ['hood', 'Fume hood', 3, 1.3], ['shower', 'Safety shower', 1.5, 1.5], ['eyewash', 'Eyewash', 1, 0.8], ['extinguisher', 'Fire extinguisher', 0.6, 0.6],
  ['cart', 'Cart', 2, 1], ['computer', 'Computers', 3, 1.2], ['bin', 'Trash / recycling', 1.2, 0.8], ['rug', 'Rug', 6, 4], ['pillar', 'Pillar', 1, 1], ['plant', 'Plant', 0.9, 0.9]];
const SEAT_ITEM_GROUPS = [['Walls and front', ['walls', 'board', 'screen', 'door', 'window']], ['Furniture', ['desk', 'station', 'sink', 'cabinet', 'shelf', 'cart', 'computer', 'rug']],
  ['Safety', ['shower', 'eyewash', 'extinguisher', 'hood']], ['Other', ['outlet', 'bin', 'pillar', 'plant', 'label']]];
const SEAT_COLORS = [['', 'Standard'], ['gray', 'Gray'], ['wood', 'Wood'], ['blue', 'Blue'], ['green', 'Green'], ['yellow', 'Yellow'], ['red', 'Red'], ['purple', 'Purple'], ['dark', 'Dark']];
const SEAT_TCOLORS = [['', 'Standard'], ['wood', 'Wood'], ['gray', 'Gray'], ['white', 'White'], ['dark', 'Black lab top']];
// short names on the map for small parts; round parts keep their label upright
const SEAT_ISHORT = {shower:'Shower', eyewash:'Eyewash', extinguisher:'Fire', bin:'Bins', computer:'Computers'}, SEAT_IROUND = new Set(['shower', 'eyewash', 'extinguisher', 'bin', 'plant', 'pillar']);
const SEAT_ITEM = Object.fromEntries(SEAT_ITEMS.map(([k, l, w, h]) => [k, {l, w, h}]));
function seatTablesBox(tables){
  if (!tables.length) return [0, 0, 1, 1]; const bx = [Infinity, Infinity, -Infinity, -Infinity];
  tables.forEach(t => { const b = seatTBox(t); bx[0] = Math.min(bx[0], b[0]); bx[1] = Math.min(bx[1], b[1]); bx[2] = Math.max(bx[2], b[2]); bx[3] = Math.max(bx[3], b[3]); }); return bx;
}
function seatItems(room){
  if (!room) return []; if (Array.isArray(room.items)) return room.items;
  const [x0, y0, x1] = seatTablesBox(room.tables || []); return [{id:'board', k:'board', x:x0, y:y0 - 1.3, w:Math.max(3, x1 - x0), h:0.45, ang:0, auto:true}];
}
// Before a part is changed, the room keeps its own list (the board stops following the tables)
function seatItemsMat(room){ if (!Array.isArray(room.items)) room.items = seatItems(room).map(i => { const o = Object.assign({}, i); delete o.auto; return o; }); return room.items; }
function seatRBox(x, y, w, h, ang){ const cx = x + w / 2, cy = y + h / 2, a = (+ang || 0) * Math.PI / 180, ex = (Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))) / 2, ey = (Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a))) / 2; return [cx - ex, cy - ey, cx + ex, cy + ey]; }
// Distance from a point to a turned box (0 inside it)
function seatDistBox(px, py, it){ const cx = it.x + it.w / 2, cy = it.y + it.h / 2, a = -(+it.ang || 0) * Math.PI / 180, dx = px - cx, dy = py - cy;
  const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a); return Math.hypot(Math.max(0, Math.abs(lx) - it.w / 2), Math.max(0, Math.abs(ly) - it.h / 2)); }
function seatModel(room){
  const tables = ((room && room.tables) || []).slice().sort((a, b) => a.y - b.y || a.x - b.x), seats = [], idx = new Map(), tno = {};
  tables.forEach((t, ti) => { tno[t.id] = ti + 1; for (let i = 0; i < Math.max(1, t.n | 0); i++){ const [cx, cy] = seatCenter(t, i); idx.set(t.id + '.' + i, seats.length); seats.push({k:t.id + '.' + i, t:t.id, tn:ti + 1, x:cx - 0.5, y:cy - 0.5, ang:seatAng(t), size:Math.max(1, t.n | 0)}); } });
  const N = seats.length, rel = new Uint8Array(N * N), rels = [];
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++){
    const a = seats[i], b = seats[j]; let k = 0;
    if (a.t === b.t && a.size > 1) k = 2; else if (Math.hypot(a.x - b.x, a.y - b.y) <= SEAT_NEAR) k = 1;
    if (k){ rel[i * N + j] = rel[j * N + i] = k; rels.push([i, j, k]); } }
  const minY = N ? Math.min(...seats.map(s => s.y)) : 0, maxY = N ? Math.max(...seats.map(s => s.y)) : 0, items = seatItems(room);
  // how far each seat is from the front: from the board (or the projector screen) wherever it is, else from the top row
  const brd = items.find(i => i.k === 'board') || items.find(i => i.k === 'screen'), dist = seats.map(s => brd ? seatDistBox(s.x + 0.5, s.y + 0.5, brd) : s.y);
  const d0 = N ? Math.min(...dist) : 0, depth = dist.map(d => d - d0), front = depth.map(d => Math.max(0, d - 1.1));
  let bx = tables.length ? seatTablesBox(tables) : [Infinity, Infinity, -Infinity, -Infinity];
  items.forEach(i => { const b = seatRBox(i.x, i.y, i.w, i.h, i.ang); bx[0] = Math.min(bx[0], b[0]); bx[1] = Math.min(bx[1], b[1]); bx[2] = Math.max(bx[2], b[2]); bx[3] = Math.max(bx[3], b[3]); });
  if (bx[0] === Infinity) bx = [0, 0, 1, 1];
  return {tables, seats, idx, tno, N, rel, rels, front, depth, minY, maxY, box:bx, items, board:brd || null};
}
// Which students were partners (same table) and neighbors (next to each other at different tables) in a chart
function seatPairsOf(M, seats){
  const tm = [], nb = [];
  M.rels.forEach(([i, j, k]) => { const a = seats[M.seats[i].k], b = seats[M.seats[j].k]; if (a && b) (k === 2 ? tm : nb).push([a, b]); });
  return {tm, nb};
}

/* --- layouts to start a room from --- */
const SEAT_TPL = [
  ['pods', 'Tables of 4', 'Groups of four facing each other'],
  ['benches', 'Lab benches', 'Long benches, 2 to 4 students each'],
  ['pairs', 'Desks in pairs', 'Rows of two-person tables'],
  ['rows', 'Rows of desks', 'Single desks in rows'],
  ['pods6', 'Tables of 6', 'Bigger groups'],
  ['horse', 'Horseshoe', 'A U of single desks facing the board']];
// Each layout's starting numbers: rows of tables, tables in each row, seats at a table, seats facing each other
const SEAT_TPL_DEF = {pods:{rows:3, per:3, seats:4, face:true}, benches:{rows:4, per:2, seats:3, face:false}, pairs:{rows:4, per:3, seats:2, face:false}, rows:{rows:5, per:6, seats:1, face:false}, pods6:{rows:2, per:3, seats:6, face:true}, horse:{total:24}};
const SEAT_GAP = {narrow:[1, 0.5], normal:[1.5, 0.6], wide:[2.2, 1]}; // space between tables: [beside and between grouped tables, between rows of long tables]
function seatTplTables(kind, o){
  const T = [], add = (x, y, n, shape = 'line', rot = 0) => T.push({id:'t' + Math.random().toString(36).slice(2, 8), x, y, n, shape, rot});
  o = Object.assign({gap:'normal'}, SEAT_TPL_DEF[kind] || SEAT_TPL_DEF.pods, o || {});
  const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(+v) || lo)), G = SEAT_GAP[o.gap] || SEAT_GAP.normal;
  if (kind === 'horse'){ const N = cl(o.total, 6, 40), side = Math.max(2, Math.round(N / 3.2)), back = Math.max(2, N - 2 * side), s = 1 + G[0] / 3;
    for (let i = 0; i < side; i++){ add(0, i * s, 1); add((back + 1) * s, i * s, 1); }
    for (let i = 0; i < back; i++) add((i + 1) * s, side * s, 1);
    return T; }
  const rows = cl(o.rows, 1, 12), per = cl(o.per, 1, 12), n = kind === 'rows' ? 1 : cl(o.seats, 1, 10), face = n > 2 && !!o.face, shape = face ? 'block' : 'line';
  const [w, h] = seatTW({n, shape}), gx = n === 1 ? G[0] / 3 : G[0], gy = n === 1 ? G[0] / 3 : face ? G[0] * 0.75 : G[1];
  for (let r = 0; r < rows; r++) for (let c = 0; c < per; c++) add(c * (w + gx), r * (h + gy), n, shape);
  return T;
}
// The layout dialog: pick a layout, change its numbers with − and +, or drag across the grid; the room is drawn as it changes
async function seatTplDialog(kind, room){
  kind = SEAT_TPL_DEF[kind] ? kind : 'pods';
  const st = Object.assign({kind, gap:'normal'}, SEAT_TPL_DEF[kind]);
  const r = await modal({title:room ? 'Start this room over from a layout' : 'Set up your room', wide:true,
    body:`<div class="seat-tplw"><div class="grid gap-3 content-start">
      <div class="seat-tpls">${SEAT_TPL.map(([k, l, h]) => `<button type="button" class="seat-tpl" data-k="${k}" aria-pressed="${k === kind}"><b>${l}</b><small>${h}</small></button>`).join('')}</div>
      <div id="seat-tpl-n" class="grid gap-2"></div>
      ${room ? '' : F('Room name', '<input class="inp" id="seat-rn" value="My room" style="max-width:260px">')}</div>
      <div class="seat-tplp"><div id="seat-tpl-v" class="seat-tplv" aria-label="Preview of the room"></div><p class="m-0 font-semibold" id="seat-tpl-c" aria-live="polite"></p>
        <div id="seat-tpl-g"></div></div></div>`,
    onOpen:root => {
      const step = (k, l, v, lo, hi) => `<div class="seat-step" data-k="${k}" data-lo="${lo}" data-hi="${hi}"><span>${l}</span><button type="button" class="btn sm" data-d="-1" aria-label="${l}: one fewer"${v <= lo ? ' disabled' : ''}>−</button><b>${v}</b><button type="button" class="btn sm" data-d="1" aria-label="${l}: one more"${v >= hi ? ' disabled' : ''}>+</button></div>`;
      const ctl = () => { const k = st.kind;
        $('#seat-tpl-n', root).innerHTML = k === 'horse' ? step('total', 'Desks', st.total, 6, 40) :
          step('rows', k === 'rows' ? 'Rows' : 'Rows of tables', st.rows, 1, 12) + step('per', k === 'rows' ? 'Desks in each row' : 'Tables in each row', st.per, 1, 12)
          + (k === 'rows' ? '' : step('seats', 'Seats at each table', st.seats, 1, 10))
          + (k !== 'rows' && st.seats > 2 ? `<label class="tog"><input type="checkbox" id="seat-tpl-face"${st.face ? ' checked' : ''}><span>Seats facing each other (two sides of the table)</span></label>` : '')
          + `<div class="seat-step gap"><span>Space between tables</span><span class="seg">${[['narrow', 'Narrow'], ['normal', 'Normal'], ['wide', 'Wide']].map(([v, l]) => `<button type="button" data-gap="${v}" aria-pressed="${st.gap === v}">${l}</button>`).join('')}</span></div>`; };
      const pick = () => { const g = $('#seat-tpl-g', root); if (st.kind === 'horse'){ g.innerHTML = ''; return; }
        g.innerHTML = `<p class="help m-0 mb-1">Or drag across the grid: rows down, ${st.kind === 'rows' ? 'desks' : 'tables'} across.</p><div class="seat-gp" role="grid" aria-label="Rows and ${st.kind === 'rows' ? 'desks' : 'tables'} in each row">${Array.from({length:10}, (_, rr) => Array.from({length:12}, (_, cc) => `<i data-r="${rr + 1}" data-c="${cc + 1}"${rr < st.rows && cc < st.per ? ' class="on"' : ''}></i>`).join('')).join('')}</div>`; };
      const draw = () => { const T = seatTplTables(st.kind, st), M = seatModel({tables:T, items:[]}), [x0, y0, x1, y1] = M.box, bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0);
        const W = 440, H = 300, U = Math.min((W - 20) / bw, (H - 44) / bh, 46), ox = (W - bw * U) / 2, oy = 34;
        let s = `<svg viewBox="0 0 ${W} ${oy + bh * U + 10}" width="100%" role="img" aria-label="${M.N} seats"><rect x="${ox}" y="6" width="${bw * U}" height="16" rx="4" class="b"/><text x="${W / 2}" y="18" text-anchor="middle">BOARD</text>`;
        T.forEach(t => { const [w, h] = seatTW(t), p = Math.min(U * 0.12, 4); s += `<rect x="${ox + (t.x - x0) * U - p}" y="${oy + (t.y - y0) * U - p}" width="${w * U + 2 * p}" height="${h * U + 2 * p}" rx="${Math.min(6, U * 0.15)}" class="${t.n > 1 ? 't' : 'o'}"/>`; });
        M.seats.forEach(q => { s += `<rect x="${ox + (q.x - x0) * U + U * 0.08}" y="${oy + (q.y - y0) * U + U * 0.08}" width="${U * 0.84}" height="${U * 0.84}" rx="${Math.min(4, U * 0.12)}" class="s"/>`; });
        $('#seat-tpl-v', root).innerHTML = s + '</svg>';
        $('#seat-tpl-c', root).textContent = `${M.N} seats at ${T.length} ${T.length === 1 ? 'table' : T.length && T[0].n === 1 ? 'desks' : 'tables'}`.replace(/(\d+) seats at \1 desks/, '$1 desks');
        $$('.seat-gp i', root).forEach(i => i.classList.toggle('on', +i.dataset.r <= st.rows && +i.dataset.c <= st.per)); };
      const all = () => { ctl(); pick(); draw(); };
      root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
        if (b.classList.contains('seat-tpl')){ Object.assign(st, SEAT_TPL_DEF[b.dataset.k], {kind:b.dataset.k}); $$('.seat-tpl', root).forEach(x => x.setAttribute('aria-pressed', x === b)); all(); return; }
        if (b.dataset.gap){ st.gap = b.dataset.gap; ctl(); draw(); return; }
        const sp = b.closest('.seat-step'); if (sp && b.dataset.d){ const k = sp.dataset.k; st[k] = Math.max(+sp.dataset.lo, Math.min(+sp.dataset.hi, (+st[k] || 0) + +b.dataset.d)); ctl(); draw(); const nb = $(`.seat-step[data-k="${k}"] [data-d="${b.dataset.d}"]`, root); if (nb && !nb.disabled) nb.focus(); } });
      root.addEventListener('change', e => { if (e.target.id === 'seat-tpl-face'){ st.face = e.target.checked; draw(); } });
      // drag across the small grid to set rows × tables at once
      let down = false; const at = e => { const i = e.target.closest && e.target.closest('.seat-gp i'); if (!i) { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest && el.closest('.seat-gp i'); } return i; };
      const setTo = i => { if (!i) return; const rr = +i.dataset.r, cc = +i.dataset.c; if (rr === st.rows && cc === st.per) return; st.rows = rr; st.per = cc; ctl(); draw(); };
      root.addEventListener('pointerdown', e => { const i = e.target.closest('.seat-gp i'); if (!i) return; e.preventDefault(); down = true; try { e.target.closest('.seat-gp').setPointerCapture(e.pointerId); } catch {} setTo(i); });
      root.addEventListener('pointermove', e => { if (down) setTo(at(e)); });
      root.addEventListener('pointerup', () => { down = false; }); root.addEventListener('pointercancel', () => { down = false; });
      all(); },
    actions:[{label:'Cancel', value:null}, {label:room ? 'Use this layout' : 'Make the room', kind:'primary', run:root => ({kind:st.kind, o:Object.assign({}, st), name:(($('#seat-rn', root) || {}).value || '').trim()})}]});
  if (!r) return null;
  const tables = seatTplTables(r.kind, r.o);
  if (room){ room.tables = tables; saveSoon(); return room; }
  const nr = {id:uid(), name:r.name || 'My room', tables}; seatData().rooms.push(nr); saveSoon(); return nr;
}

/* --- making a chart --- */
// Partner history: for each pair, how strongly recent charts put them together (newest chart counts most)
function seatHist(c, skipId){
  const H = new Map(), look = +c.opts.look || 0;
  seatUsed(c).filter(x => x.id !== skipId).slice(0, look || 9999).forEach((ch, k) => {
    const d = Math.pow(SEAT_DECAY, k);
    const add = (a, b, tm) => { const key = seatPK(a, b); let h = H.get(key); if (!h) H.set(key, h = {w:0, n:0, nn:0, last:''}); h.w += tm ? d : d * 0.4; if (tm){ h.n++; if (!h.last || String(ch.at) > h.last) h.last = String(ch.at || ''); } else h.nn++; };
    (ch.tm || []).forEach(([a, b]) => add(a, b, true)); (ch.nb || []).forEach(([a, b]) => add(a, b, false));
  });
  return H;
}
function seatSolve(c, ro, room, tries = 4, speed = 1){
  const M = seatModel(room), names = seatStudents(c, ro), P = names.length, N = M.N;
  const pIdx = new Map(names.map((n, i) => [seatNorm(n), i])), H = seatHist(c, '');
  const GP = seatGroupPairs(c), apart = GP.apart;
  const Wtm = new Float32Array(P * P), Wnb = new Float32Array(P * P);
  for (let p = 0; p < P; p++) for (let q = p + 1; q < P; q++){ const key = seatPK(names[p], names[q]), h = H.get(key), w = h ? h.w : 0, ap = apart.get(key);
    Wtm[p * P + q] = Wtm[q * P + p] = (ap ? 3000 : 0) + 60 * w; Wnb[p * P + q] = Wnb[q * P + p] = (ap && ap.near ? 900 : 0) + 18 * w; }
  const together = GP.together.map(([a, b]) => [pIdx.get(seatNorm(a)), pIdx.get(seatNorm(b))]).filter(([p, q]) => p != null && q != null);
  const front = new Set(c.rules.front.map(seatNorm)), last = seatLatest(c), lastSeat = new Array(P).fill(-1), lastTab = new Array(P).fill('');
  if (last && last.room === room.id) Object.entries(last.seats || {}).forEach(([k, n]) => { const p = pIdx.get(seatNorm(n)), s = M.idx.get(k); if (p != null && s != null){ lastSeat[p] = s; lastTab[p] = M.seats[s].t; } });
  const empties = N - P, U = new Float32Array(Math.max(1, P * N));
  for (let p = 0; p < P; p++) for (let s = 0; s < N; s++){ const st = M.seats[s];
    U[p * N + s] = (front.has(seatNorm(names[p])) ? M.front[s] * 150 : 0) + (c.opts.move !== false && lastSeat[p] === s ? 14 : 0) + (c.opts.move !== false && lastTab[p] === st.t && st.size > 1 ? 5 : 0) + (empties > 0 && c.opts.empty !== 'any' ? M.depth[s] * 1.5 : 0); }
  const tagOf = names.map(n => { const t = String(c.rules.tags[seatNorm(n)] || '').trim().toLowerCase(); return t; }), mix = !!c.opts.mix && tagOf.some(Boolean);
  const tabOf = M.seats.map(s => s.t), tabIds = [...new Set(tabOf)];
  // fewest students at a table (or at a group of desks): a table with anyone at it gets at least this many, or as many as it seats
  const minN = Math.max(0, +c.opts.minN || 0), tIx = new Map(tabIds.map((t, i) => [t, i])), tOf = M.seats.map(s => tIx.get(s.t)), tMin = tabIds.map(id => { const t = M.tables.find(x => x.id === id); return t && t.n > 1 ? Math.min(minN, t.n) : 0; }), tCnt = new Int16Array(tabIds.length);
  // locks: a student pinned to a seat that still exists stays there
  const lockSeat = new Array(P).fill(-1), lockedS = new Set();
  Object.entries(c.rules.lock).forEach(([nk, k]) => { const p = pIdx.get(nk), s = M.idx.get(k); if (p != null && s != null && !lockedS.has(s)){ lockSeat[p] = s; lockedS.add(s); } });
  // more students than seats: spare places off the chart (index N and up), so the search also picks who waits under the chart.
  // A student who needs a front seat or sits with a partner waits last.
  const waitC = names.map(n => front.has(seatNorm(n)) ? 2000 : 0), NS = N + Math.max(0, P - N), free = []; for (let s = 0; s < NS; s++) if (!lockedS.has(s)) free.push(s);
  const cost = (A, pos) => {
    let v = 0;
    for (let s = 0; s < N; s++){ const p = A[s]; if (p >= 0) v += U[p * N + s]; }
    for (let s = N; s < NS; s++){ const p = A[s]; if (p >= 0) v += waitC[p]; }
    for (const [i, j, k] of M.rels){ const p = A[i], q = A[j]; if (p >= 0 && q >= 0) v += k === 2 ? Wtm[p * P + q] : Wnb[p * P + q]; }
    for (const [p, q] of together){ const a = pos[p], b = pos[q]; if (a < 0 || b < 0 || a >= N || b >= N || !M.rel[a * N + b]) v += 400; else if (M.rel[a * N + b] === 1) v += 40; }
    if (minN > 1){ tCnt.fill(0); for (let s = 0; s < N; s++) if (A[s] >= 0) tCnt[tOf[s]]++; for (let i = 0; i < tCnt.length; i++) if (tCnt[i] > 0 && tCnt[i] < tMin[i]) v += (tMin[i] - tCnt[i]) * 700; }
    if (mix){ const cnt = {}; for (let s = 0; s < N; s++){ const p = A[s]; if (p < 0 || !tagOf[p]) continue; const key = tabOf[s] + '\u0001' + tagOf[p]; cnt[key] = (cnt[key] || 0) + 1; } for (const key in cnt) if (cnt[key] > 1) v += (cnt[key] - 1) * 30; }
    return v;
  };
  let best = null;
  for (let t = 0; t < tries; t++){
    const A = new Int16Array(NS).fill(-1), pos = new Int16Array(P).fill(-1);
    for (let p = 0; p < P; p++) if (lockSeat[p] >= 0){ A[lockSeat[p]] = p; pos[p] = lockSeat[p]; }
    const order = shuffle(names.map((_, p) => p).filter(p => lockSeat[p] < 0), Math.random), fs = shuffle(free.slice(), Math.random);
    order.forEach((p, i) => { if (i < fs.length){ A[fs[i]] = p; pos[p] = fs[i]; } });
    let cur = cost(A, pos);
    const F = free.length, iters = F < 2 ? 0 : Math.round((30000 + 800 * F) * speed); let T = 60;
    const cool = Math.pow(0.3 / 60, 1 / Math.max(1, iters));
    for (let it = 0; it < iters; it++, T *= cool){
      const i = free[(Math.random() * F) | 0], j = free[(Math.random() * F) | 0]; if (i === j) continue;
      const p = A[i], q = A[j]; if (p < 0 && q < 0) continue;
      A[i] = q; A[j] = p; if (q >= 0) pos[q] = i; if (p >= 0) pos[p] = j;
      const nv = cost(A, pos), d = nv - cur;
      if (d <= 0 || Math.random() < Math.exp(-d / T)) cur = nv;
      else { A[i] = p; A[j] = q; if (p >= 0) pos[p] = i; if (q >= 0) pos[q] = j; }
    }
    if (!best || cur < best.cost) best = {cost:cur, A:Array.from(A)};
  }
  SEAT.lastCost = best ? best.cost : 0;
  const seats = {}; if (best) best.A.forEach((p, s) => { if (p >= 0 && s < N) seats[M.seats[s].k] = names[p]; });
  return seats;
}

/* --- what a chart does well and where it falls short --- */
function seatReport(c, ro, room, ch){
  const M = seatModel(room), seats = (ch && ch.seats) || {}, H = seatHist(c, ch && ch.id), out = {repeat:[], repNb:0, apart:[], together:[], front:[], unseated:[], gone:[], same:0, pairs:0, flag:{}};
  const at = {}; Object.entries(seats).forEach(([k, n]) => { if (M.idx.has(k)) at[seatNorm(n)] = k; else out.gone.push(n); });
  const GP = seatGroupPairs(c), apart = GP.apart, flag = (k, v) => { if (!out.flag[k] || v === 'bad') out.flag[k] = v; };
  M.rels.forEach(([i, j, k]) => { const a = seats[M.seats[i].k], b = seats[M.seats[j].k]; if (!a || !b) return; const key = seatPK(a, b), h = H.get(key);
    if (k === 2) out.pairs++;
    const ap = apart.get(key);
    if (ap && (k === 2 || ap.near)){ out.apart.push([a, b, k]); flag(M.seats[i].k, 'bad'); flag(M.seats[j].k, 'bad'); }
    else if (k === 2 && h && h.n){ out.repeat.push([a, b, h.n, h.last]); flag(M.seats[i].k, 'rep'); flag(M.seats[j].k, 'rep'); }
    else if (k === 1 && h && (h.n || h.nn)) out.repNb++; });
  const inCls = new Set(seatStudents(c, ro).map(seatNorm));
  GP.together.forEach(([a, b]) => { if (!inCls.has(seatNorm(a)) || !inCls.has(seatNorm(b))) return; const x = at[seatNorm(a)], y = at[seatNorm(b)]; if (!x || !y || !M.rel[M.idx.get(x) * M.N + M.idx.get(y)]) out.together.push([a, b]); });
  c.rules.front.forEach(n => { const k = at[seatNorm(n)]; if (k && M.front[M.idx.get(k)] > 0.5) out.front.push(n); });
  out.unseated = seatStudents(c, ro).filter(n => !at[seatNorm(n)]);
  const minN = Math.max(0, +c.opts.minN || 0); out.small = [];
  if (minN > 1) M.tables.forEach(t => { if (t.n < 2) return; const cnt = M.seats.filter(s => s.t === t.id && seats[s.k]).length; if (cnt > 0 && cnt < Math.min(minN, t.n)) out.small.push([t.label || 'Table ' + M.tno[t.id], cnt]); });
  const last = seatLatest(c); if (last && ch && last.id !== ch.id && last.room === room.id) Object.entries(last.seats || {}).forEach(([k, n]) => { if (at[seatNorm(n)] === k && c.rules.lock[seatNorm(n)] !== k) out.same++; }); // a locked student stays on purpose
  return out;
}

/* --- opening and drawing --- */
function seatOpen(cid){
  if (SEAT.open){ if (cid){ S.ui.seatCls = cid; seatRender(); } return; }
  if (cid) S.ui.seatCls = cid;
  SEAT.open = true; SEAT.edit = false; SEAT.zoom = 1; SEAT.find = ''; SEAT.selI = ''; SEAT.viewId = ''; SEAT.selK = ''; SEAT.selT = ''; SEAT.undo = []; SEAT.prevFocus = document.activeElement;
  let root = $('#seat-root'); if (!root){ root = document.createElement('div'); root.id = 'seat-root'; document.body.appendChild(root); }
  root.innerHTML = `<div class="seat" role="dialog" aria-modal="true" aria-labelledby="seat-title"><div class="seat-top" id="seat-top"></div><div class="seat-main"><div class="seat-stagewrap"><div class="seat-vbar" id="seat-vbar"></div><div class="seat-stage" id="seat-stage"></div><div class="seat-tray" id="seat-tray"></div></div><aside class="seat-side" id="seat-side"></aside></div><div id="seat-live" class="sr-only" aria-live="polite"></div></div>`;
  SEAT.bg = ['header', 'main:not([hidden])', '#backup-banner', '#tour-nudge', '#skip-link'].flatMap(q => $$(q)); SEAT.bg.forEach(x => x.setAttribute('inert', ''));
  document.body.classList.add('seat-on');
  const st = $('#seat-stage'); st.addEventListener('pointerdown', seatDown); st.addEventListener('wheel', seatWheel, {passive:false});
  // Safari's trackpad pinch
  let g0 = 1; st.addEventListener('gesturestart', e => { e.preventDefault(); g0 = SEAT.zoom || 1; }); st.addEventListener('gesturechange', e => { e.preventDefault(); seatZoomTo(g0 * e.scale, e.clientX, e.clientY); });
  window.addEventListener('keydown', seatZoomKey, true);
  $('#seat-tray').addEventListener('pointerdown', seatDown);
  root.addEventListener('pointermove', () => { if (!SEAT.proj) return; const el = $('#seat-root .seat'); if (!el) return; el.classList.add('seat-mv'); clearTimeout(SEAT.mvT); SEAT.mvT = setTimeout(() => el.classList.remove('seat-mv'), 2500); });
  window.addEventListener('keydown', seatKey, true); window.addEventListener('keydown', seatEsc); root.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('seat-opts')) SEAT.optsOpen = e.target.open; }, true); root.addEventListener('change', seatChange); root.addEventListener('input', seatInput);
  if (typeof ResizeObserver !== 'undefined'){ SEAT.ro = new ResizeObserver(() => { cancelAnimationFrame(SEAT.raf); SEAT.raf = requestAnimationFrame(seatDrawStage); }); SEAT.ro.observe(st); }
  seatRender();
  const f = $('.seat-top .btn.primary') || $('.seat-top .btn'); if (f) f.focus();
}
function seatClose(){
  if (!SEAT.open) return; SEAT.open = false; SEAT.proj = false;
  if (SEAT.ro){ SEAT.ro.disconnect(); SEAT.ro = null; } window.removeEventListener('keydown', seatZoomKey, true); window.removeEventListener('keydown', seatKey, true); window.removeEventListener('keydown', seatEsc);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  const root = $('#seat-root'); if (root) root.remove();
  SEAT.bg.forEach(x => x.removeAttribute('inert')); document.body.classList.remove('seat-on');
  if (SEAT.prevFocus && SEAT.prevFocus.focus) SEAT.prevFocus.focus();
}
function seatSay(m){ const el = $('#seat-live'); if (el){ el.textContent = ''; setTimeout(() => { el.textContent = m; }, 30); } }
// The chart on screen: one being viewed from Past charts, else the unsaved new one, else the chart in use
function seatShown(c){
  if (!c) return null;
  if (SEAT.viewId){ const v = c.charts.find(x => x.id === SEAT.viewId); if (v) return {ch:v, kind:'view'}; }
  if (isObj(c.draft) && isObj(c.draft.seats)) return {ch:c.draft, kind:'draft'};
  const l = seatLatest(c); return l ? {ch:l, kind:'saved'} : null;
}
function seatRender(){
  if (!SEAT.open) return;
  const ro = seatRoster(), c = ro ? seatCls(ro.id) : null, d = seatData(), room = seatRoom(c);
  if (c && room && !c.room){ c.room = room.id; }
  const rs = seatRosters(), sh = seatShown(c);
  $('#seat-root .seat').classList.toggle('seat-proj', SEAT.proj);
  $('#seat-root .seat').classList.toggle('seat-editing', SEAT.edit);
  $('#seat-top').innerHTML = SEAT.proj ? `<h2 id="seat-title" class="seat-t">${esc(ro ? ro.name : 'Seating chart')}</h2><span class="seat-flipnote">${S.ui.seatFlip ? 'Seen from the front' : 'Seen from the back'}</span><span class="ml-auto flex gap-1"><button class="btn sm" data-act="seat-leaders" title="Today’s leader at each table, taking turns fairly">Group leaders</button><button class="btn sm" data-act="seat-flip" title="Turn the chart around">⟲ Turn around</button><button class="btn sm" data-act="seat-proj" title="Back to editing (Esc)">✕ Exit</button></span>` :
    `<h2 id="seat-title" class="seat-t">${ico('seat', 22)} Seating charts</h2>
    ${rs.length ? `<label class="seat-pick"><span>Class</span><select class="inp" id="seat-cls">${rs.map(r => `<option value="${esc(r.id)}"${ro && r.id === ro.id ? ' selected' : ''}>${esc(r.name || 'Untitled class')} (${seatNames(r).length})</option>`).join('')}</select></label>` : ''}
    ${d.rooms.length ? `<label class="seat-pick"><span>Room</span><select class="inp" id="seat-room">${d.rooms.map(r => `<option value="${esc(r.id)}"${room && r.id === room.id ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}<option value="+">New room…</option></select></label>
      <button class="btn sm${SEAT.edit ? ' primary' : ''}" data-act="seat-edit" aria-pressed="${SEAT.edit}" title="Move, add and rotate tables">${ico('pencil', 15)} ${SEAT.edit ? 'Done with room' : 'Edit room'}</button>` : ''}
    <span class="ml-auto flex gap-1 items-center flex-wrap">
      ${ro && room && !SEAT.edit ? `<button class="btn${sh && sh.kind !== 'draft' ? ' primary' : ''}" data-act="seat-new" title="A new chart that keeps your rules and avoids past partners (N)">${ico('dice', 16)} New chart</button>
      <button class="btn sm" data-act="seat-import" title="Add charts you made before, so new charts avoid those partners">${ico('upload', 15)} Import past charts</button>
      <details class="menu seat-menu"><summary class="btn sm">More <span class="caret" aria-hidden="true"></span></summary><div class="menu-pop">
        <div class="menu-h">Share</div><button data-act="seat-print">Print…</button><button data-act="seat-proj">Show on the projector</button><button data-act="seat-csv"${sh ? '' : ' disabled'}>Download a spreadsheet (.csv)</button>
        <div class="menu-h">View</div><button data-act="seat-flip">${S.ui.seatFlip ? 'Students’ view (board at the front)' : 'Teacher’s view (from the board)'}</button>
        <div class="menu-h">Class</div><button data-act="seat-leaders">Today’s group leaders</button><button data-act="seat-history">Who has sat with whom</button><button data-act="rosters">Edit class lists</button></div></details>` : ''}
      <button class="btn sm" data-act="seat-close" title="Close (Esc)">✕ Close</button></span>`;
  seatDrawVbar(); seatDrawStage(); seatDrawSide(); seatDrawTray();
}
// A small drawing of a starting layout, for the first-run tiles
function seatTplMini(kind){
  const T = seatTplTables(kind, {}), M = seatModel({tables:T, items:[]}), [x0, y0, x1, y1] = M.box, bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0), W = 180, H = 92, U = Math.min((W - 16) / bw, (H - 22) / bh), ox = (W - bw * U) / 2, oy = 18;
  let g = `<rect x="${ox}" y="4" width="${bw * U}" height="7" rx="2" class="b"/>`;
  T.forEach(t => { const [w, h] = seatTW(t); if (t.n > 1) g += `<rect x="${ox + (t.x - x0) * U - 1.5}" y="${oy + (t.y - y0) * U - 1.5}" width="${w * U + 3}" height="${h * U + 3}" rx="3" class="t"/>`; });
  M.seats.forEach(q => { g += `<rect x="${ox + (q.x - x0) * U + U * 0.12}" y="${oy + (q.y - y0) * U + U * 0.12}" width="${U * 0.76}" height="${U * 0.76}" rx="${Math.min(2, U * 0.15)}" class="s"/>`; });
  return `<svg class="seat-mini" viewBox="0 0 ${W} ${H}" aria-hidden="true">${g}</svg>`;
}
// How the room maps onto the screen. Seats may grow wider than tall (up to 2×) so a tall room fills a wide screen,
// unless something in the room is turned to an odd angle. SEAT.zoom multiplies the fitted size; the stage scrolls when zoomed in.
function seatViewFor(st, M){
  const [x0, y0, x1, y1] = M.box, bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0), m = 0.7, top = SEAT.proj ? 12 : 52;
  const W = Math.max(200, st.clientWidth - 32), H = Math.max(160, st.clientHeight - 24 - top), cap = SEAT.proj ? 240 : 160;
  const square = !SEAT.freeze && M.tables.every(t => seatAng(t) % 90 === 0); // parts of the room at odd angles are drawn turned in the stretched view
  let uy = Math.min(W / (bw + m), H / (bh + m), cap), ux = uy;
  if (square) ux = Math.min(W / (bw + m), uy * 2);
  const z = SEAT.zoom || 1; ux = Math.max(12, ux * z); uy = Math.max(12, uy * z);
  const cw = Math.max(st.clientWidth, (bw + m) * ux + 32), chh = Math.max(st.clientHeight, (bh + m) * uy + 24 + top);
  const ox = (cw - bw * ux) / 2, oy = top + (chh - top - bh * uy) / 2, flip = !!S.ui.seatFlip;
  return {ux, uy, cw, chh, flip, square, X:x => ox + (flip ? x1 - x : x - x0) * ux, Y:y => oy + (flip ? y1 - y : y - y0) * uy};
}
// A box centred at (cx, cy), w × h seat widths, turned a degrees: where it sits on screen. Quarter turns are drawn
// without a CSS turn (so stretched seats stay boxes); the inner size is the box's own width and depth for its contents.
function seatRect(V, cx, cy, w, h, a){
  a = ((+a || 0) % 360 + 360) % 360; const q = a % 90 === 0 ? (a / 90) % 2 : -1, X = V.X(cx), Y = V.Y(cy);
  if (q >= 0 && V.square){ const ow = (q ? h : w) * V.ux, oh = (q ? w : h) * V.uy; return {l:X - ow / 2, t:Y - oh / 2, w:ow, h:oh, tf:'', iw:w * (q ? V.uy : V.ux), ih:h * (q ? V.ux : V.uy), rot:false}; }
  const ow = w * V.ux, oh = h * V.uy; return {l:X - ow / 2, t:Y - oh / 2, w:ow, h:oh, tf:a ? `rotate(${a}deg)` : '', iw:ow, ih:oh, rot:!!a};
}
const seatBoxCss = R => `left:${R.l}px;top:${R.t}px;width:${R.w}px;height:${R.h}px;${R.tf ? 'transform:' + R.tf : ''}`;
// How a name shows on a seat: full name (first name, last name under it), first name and last initial, or first name only
// (with an initial when two students share the first name)
function seatNameParts(n, style, dup){
  const p = String(n || '').trim().split(/\s+/), f = p[0] || '', rest = p.slice(1).join(' ');
  if (!rest || style === 'full' || !style) return [f, rest];
  const ini = rest.charAt(0).toUpperCase() + '.';
  return style === 'first' ? [dup && dup.has(seatNorm(f)) ? `${f} ${ini}` : f, ''] : [`${f} ${ini}`, ''];
}
// The name a class's charts show for a student: their class-list name, or the one the teacher typed on the chart
// (a nickname or a corrected spelling). Kept per class in c.nick by the class-list name; charts keep the class-list name.
function seatShow(c, n){ return (n && c && isObj(c.nick) && c.nick[seatNorm(n)]) || n; }
function seatSetShow(c, n, v){ if (!c || !n) return; if (!isObj(c.nick)) c.nick = {}; v = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!v || v === n) delete c.nick[seatNorm(n)]; else c.nick[seatNorm(n)] = v; }
function seatDupFirst(ro){ const c = {}; seatNames(ro).forEach(n => { const f = seatNorm(n.split(/\s+/)[0]); c[f] = (c[f] || 0) + 1; }); return new Set(Object.keys(c).filter(k => c[k] > 1)); }
const seatNameStyle = () => ['full', 'initial', 'first'].includes(S.ui.seatNames) ? S.ui.seatNames : 'full';
// Shrink names that don't fit their seat (never break a name in the middle)
// Names fit their seat: measured with the font that is really showing (checked again once the site's fonts arrive),
// inside the seat's own shape (a seat turned 45° has less room at the sides), same size on every seat where it fits
const SEAT_MC = document.createElement('canvas').getContext('2d');
function seatTextW(el, px){
  const cs = getComputedStyle(el); SEAT_MC.font = `${cs.fontStyle} ${cs.fontWeight} ${px}px ${cs.fontFamily}`;
  return SEAT_MC.measureText(el.textContent || '').width + 1;
}
function seatRoomW(w, h, ang, T){ // widest flat line of height T through the middle of a w × h seat turned ang degrees
  const p = ((+ang || 0) % 90 + 90) % 90 * Math.PI / 180, c = Math.cos(p), sn = Math.sin(p), y = T / 2;
  if (sn < 0.01) return w; if (c < 0.01) return h;
  return Math.max(0, 2 * Math.min((w / 2 - y * sn) / c, (h / 2 - y * c) / sn));
}
function seatFitNames(root){
  const L = $$('.seat-in', root).map(el => {
    const s = el.parentElement, f = parseFloat(s.style.fontSize) || parseFloat(getComputedStyle(s).fontSize) || 14, ln = [...el.children];
    const m = /rotate\((-?[\d.]+)deg\)/.exec(s.style.transform || ''), ang = m ? +m[1] : 0;
    const w = s.clientWidth - 6, h = s.clientHeight - 4, sz = ln.map((x, i) => f * (i ? 0.82 : 1)), nat = ln.map((x, i) => seatTextW(x, sz[i]));
    const T1 = sz.reduce((a, b) => a + b * 1.12, 0) + (ln.length > 1 ? 1 : 0);
    let k = 1; for (let i = 0; i < 4; i++){ const room = seatRoomW(w, h, ang, T1 * k) - 2; k = Math.min(1, h / T1, room / Math.max(1, ...nat)); }
    return {ln, sz, nat, w, k:Math.max(0.1, k)};
  });
  if (!L.length) return;
  const ks = L.map(o => o.k).sort((a, b) => a - b), g = Math.min(1, Math.max(0.74, ks[Math.floor(ks.length * 0.12)] || 1));
  L.forEach(o => { const k = Math.min(g, o.k); o.ln.forEach((x, i) => { x.style.fontSize = Math.max(6.5, o.sz[i] * k).toFixed(2) + 'px'; }); });
}
if (document.fonts && document.fonts.addEventListener){ // the site's fonts load after the page shows: fit the names again with them
  const re = () => { if (SEAT.open){ const st = $('#seat-stage'); if (st) seatFitNames(st); } };
  document.fonts.addEventListener('loadingdone', re); if (document.fonts.ready) document.fonts.ready.then(re);
}
// Which side of a seat its chair back is on (t, r, b, l on screen): away from the table's middle; a desk or a bench faces the board
function seatBack(t, i, rot, flip){
  const S4 = ['t', 'r', 'b', 'l']; if (!t) return 'b'; let k = 2;
  if (t.shape === 'block' || t.shape === 'round'){ const [w, h] = seatTW(t), [sx, sy] = seatPos(t, i), dx = sx + 0.5 - (t.x + w / 2), dy = sy + 0.5 - (t.y + h / 2); k = Math.abs(dx) > Math.abs(dy) + 0.01 ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0); }
  else if (t.rot) k = 3;
  return S4[(k + (rot ? 0 : Math.round(seatAng(t) / 90)) + (flip ? 2 : 0)) % 4];
}
// chair back of an upright name card: on the card's side away from its table's middle (a desk or bench faces the board)
function seatBackCard(t, s, R, V){
  if (!t || !(t.shape === 'block' || t.shape === 'round')) return seatBack(t, +s.k.split('.')[1], false, V.flip);
  const [w, h] = seatTW(t), dx = V.X(s.x + 0.5) - V.X(t.x + w / 2), dy = V.Y(s.y + 0.5) - V.Y(t.y + h / 2);
  return Math.abs(dx) > Math.abs(dy) + 1 ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'b' : 't');
}
function seatItemHTML(it, V, sel){
  const d = SEAT_ITEM[it.k] || SEAT_ITEM.label, R = seatRect(V, it.x + it.w / 2, it.y + it.h / 2, it.w, it.h, it.ang), a = (+it.ang || 0) + (V.flip ? 180 : 0);
  const inner = R.rot ? (V.flip ? 180 : 0) : a, tot = ((a % 360) + 360) % 360, up = tot > 90 && tot <= 270 ? 180 : 0;
  const fs = Math.max(9, Math.min(14, Math.min(R.iw, R.ih) * 0.55 + 4, V.uy * 0.28)), lab = it.label || SEAT_ISHORT[it.k] || d.l, lrot = SEAT_IROUND.has(it.k) ? -tot + (inner || 0) : up;
  const grid = it.k === 'walls' && V.grid ? `;background-size:${R.iw / Math.max(0.5, it.w)}px ${R.ih / Math.max(0.5, it.h)}px` : '';
  return `<div class="seat-it k-${esc(it.k)}${it.color ? ' c-' + esc(it.color) : ''}${it.k === 'walls' && V.grid ? ' grid' : ''}${sel ? ' sel' : ''}" data-i="${esc(it.id)}" data-tf="${R.tf}" style="${seatBoxCss(R)}">`
    + `<div class="seat-iti" style="width:${R.iw}px;height:${R.ih}px;left:${(R.w - R.iw) / 2}px;top:${(R.h - R.ih) / 2}px;${inner ? `transform:rotate(${inner}deg)` : ''}${grid}">${it.k === 'door' ? '<i class="sw" aria-hidden="true"></i>' : ''}`
    + `<span class="seat-itl" style="font-size:${fs}px;${lrot % 360 ? `transform:rotate(${lrot}deg)` : ''}">${esc(lab)}</span></div>`
    + (sel ? `<i class="seat-rh" title="Drag to turn (hold Alt for any angle)" aria-hidden="true"></i><i class="seat-rz" title="Drag to resize" aria-hidden="true"></i>` : '') + `</div>`;
}
// Name cards on a chart: every seat shows an upright card (a seat at a turned table too), and a card with a long name
// grows outward from its table into free floor, as far as the next card allows, so names stay big and whole
function seatCards(M, V, seats, style, dup, fs, st){
  const TB = {}; M.tables.forEach(t => { TB[t.id] = t; });
  const fam = typeof st === 'string' ? st : getComputedStyle(st).fontFamily, tw = (x, wt, px) => { SEAT_MC.font = `${wt} ${px}px ${fam}`; return SEAT_MC.measureText(x).width; }, u = Math.min(V.ux, V.uy);
  const C = M.seats.map(s => {
    const R = seatRect(V, s.x + 0.5, s.y + 0.5, 0.9, 0.9, s.ang), cx = R.l + R.w / 2, cy = R.t + R.h / 2, n = seats[s.k] || '';
    let w = R.w, h = R.h;
    if (R.rot){ const a = ((s.ang % 90) + 90) % 90 * Math.PI / 180; w = 0.9 * u; h = Math.min(0.9, 0.96 / (Math.cos(a) + Math.sin(a))) * u; }
    const t = TB[s.t], [tw0, th0] = t ? seatTW(t) : [1, 1], dx = t && t.n > 1 ? cx - V.X(t.x + tw0 / 2) : 0;
    const dir = dx > 0.15 * V.ux ? 'r' : dx < -0.15 * V.ux ? 'l' : 'b';
    let need = 0; if (n){ const [a1, a2] = seatNameParts(n, style, dup); need = Math.max(tw(a1, 700, fs), a2 ? tw(a2, 500, fs * 0.82) : 0) + 12; }
    return {k:s.k, cx, cy, w, h, dir, need, nw:Math.max(1, need - 12)};
  });
  C.forEach(o => {
    let L = 1.6 * u, Rr = 1.6 * u;
    C.forEach(j => { if (j === o || Math.abs(j.cy - o.cy) >= (j.h + o.h) / 2 - 1) return;
      if (j.cx > o.cx){ const g = (j.cx - j.w / 2) - (o.cx + o.w / 2); Rr = Math.min(Rr, g - (j.dir !== 'r' ? Math.min(Math.max(0, j.need - j.w), g / 2) : 0) - 3); }
      else { const g = (o.cx - o.w / 2) - (j.cx + j.w / 2); L = Math.min(L, g - (j.dir !== 'l' ? Math.min(Math.max(0, j.need - j.w), g / 2) : 0) - 3); } });
    L = Math.max(0, L); Rr = Math.max(0, Rr); const ext = Math.max(0, o.need - o.w);
    o.gl = o.dir === 'l' ? Math.min(ext, L) : o.dir === 'b' ? Math.min(ext / 2, L, Rr) : 0;
    o.gr = o.dir === 'r' ? Math.min(ext, Rr) : o.dir === 'b' ? Math.min(ext / 2, L, Rr) : 0;
  });
  const out = {}; C.forEach(o => { out[o.k] = {l:o.cx - o.w / 2 - o.gl, t:o.cy - o.h / 2, w:o.w + o.gl + o.gr, h:o.h, tf:'', rot:false, nw:o.nw}; });
  return out;
}
function seatDrawStage(){
  const st = $('#seat-stage'); if (!st || !SEAT.open) return;
  const ro = seatRoster(), c = ro ? seatCls(ro.id) : null, room = seatRoom(c);
  if (!seatRosters().length){ st.innerHTML = `<div class="seat-empty"><h3>Add your classes first</h3><p>Seating charts use the class lists in Classes. Paste each period’s names, one per line, or import them from your SIS.</p><p><button class="btn primary" data-act="rosters">Add classes…</button></p></div>`; return; }
  if (!room){ st.innerHTML = `<div class="seat-empty seat-first"><h3>What does your room look like?</h3><p>Pick the closest layout. You choose how many tables next, and can drag, add and turn them after. Every class can share the room.</p><div class="seat-tplgrid">${SEAT_TPL.map(([k, l, h]) => `<button class="seat-tplb" data-act="seat-tpl" data-k="${k}">${seatTplMini(k)}<b>${l}</b><small>${h}</small></button>`).join('')}</div></div>`; return; }
  const M = seatModel(room), sh = SEAT.edit ? null : seatShown(c), seats = sh ? sh.ch.seats || {} : {};
  if (SEAT.freeze) M.box = SEAT.freeze; // while something is being turned, the room keeps its size on screen
  if (!SEAT.edit && sh && sh.ch.src === 'import'){ st.innerHTML = seatGridView(sh.ch); return; }
  const rep = !SEAT.edit && sh ? seatReport(c, ro, room, sh.ch) : null, V = SEAT.view = seatViewFor(st, M);
  const fs = Math.max(11, Math.min(V.uy * 0.3, V.ux * 0.26, SEAT.proj ? 44 : 22)), lk = c ? c.rules.lock : {}, style = seatNameStyle(), dup = seatDupFirst(ro), q = seatNorm(SEAT.find || '');
  const lockAt = {}; Object.entries(lk).forEach(([n, k]) => { lockAt[k] = n; }); const TB = Object.fromEntries(M.tables.map(t => [t.id, t]));
  const SH = {}; Object.entries(seats).forEach(([k, n]) => { SH[k] = seatShow(c, n); });
  const CARD = SEAT.edit ? null : seatCards(M, V, SH, style, dup, fs, st);
  let h = '';
  V.grid = room.grid !== false; h = `<div class="seat-cv"${room.tcolor ? ` data-tc="${esc(room.tcolor)}"` : ''} style="width:${V.cw}px;height:${V.chh}px">`;
  const lay = it => it.k === 'walls' ? 0 : it.k === 'rug' ? 1 : 2;
  M.items.slice().sort((a, b) => lay(a) - lay(b)).forEach(it => { h += seatItemHTML(it, V, SEAT.edit && SEAT.selI === it.id); });
  M.tables.forEach(t => { const [w, hh] = seatTW(t), a = seatAng(t), R = seatRect(V, t.x + w / 2, t.y + hh / 2, w + 0.2, hh + 0.2, a), sel = SEAT.edit && SEAT.selT === t.id;
    h += `<div class="seat-tb${t.n > 1 ? '' : ' one'}${t.shape === 'round' && t.n > 1 ? ' round' : ''}${sel ? ' sel' : ''}" data-t="${esc(t.id)}" data-tf="${R.tf}" style="${seatBoxCss(R)}">${t.n > 1 || SEAT.edit ? `<span class="seat-tn" style="${R.rot ? `transform:rotate(${-a}deg)` : ''}"${t.extra ? ` title="${t.extra} extra seat${t.extra === 1 ? '' : 's'} for this class"` : ''}>${esc(t.label || String(M.tno[t.id]))}${t.extra ? `<i class="seat-tx">+${t.extra} seat${t.extra === 1 ? '' : 's'}</i>` : ''}</span>` : ''}${sel ? `<i class="seat-rh" title="Drag to turn the table (hold Alt for any angle)" aria-hidden="true"></i>` : ''}</div>`; });
  M.seats.forEach(s => { const n = seats[s.k] || '', f = rep && rep.flag[s.k], locked = !SEAT.edit && lockAt[s.k] && n && seatNorm(lockAt[s.k]) === seatNorm(n);
    const shn = seatShow(c, n), [a1, a2] = seatNameParts(shn, style, dup), nm = `<b>${esc(a1)}</b>${a2 ? `<span>${esc(a2)}</span>` : ''}`, R = (CARD && CARD[s.k]) || seatRect(V, s.x + 0.5, s.y + 0.5, 0.9, 0.9, s.ang);
    const hit = q && n ? (seatNorm(n).includes(q) || seatNorm(shn).includes(q) ? ' hit' : ' dim') : '', bk = CARD ? seatBackCard(TB[s.t], s, R, V) : seatBack(TB[s.t], +s.k.split('.')[1], R.rot, V.flip);
    h += `<div class="seat-s bk-${bk}${n ? '' : ' open'}${f ? ' ' + f : ''}${hit}${!SEAT.edit && SEAT.selK === s.k ? ' sel' : ''}" data-k="${esc(s.k)}"${n ? ` data-n="${esc(n)}" title="${esc(shn !== n ? `${shn} (${n} on the class list)` : n)}${locked ? ' (locked in this seat)' : ''}${!SEAT.edit ? '. Click again to change the name shown' : ''}"` : ''} style="${seatBoxCss(R)};font-size:${fs}px" data-tf="${R.tf}" ${SEAT.edit ? '' : 'tabindex="0"'}>${SEAT.edit || !n ? '' : `<div class="seat-in"${R.rot ? ` style="transform:rotate(${-s.ang}deg)"` : ''}>${nm}</div>`}${locked ? `<i class="seat-lk" aria-label="locked">${ico('lock', Math.max(10, fs * 0.6))}</i>` : ''}</div>`; });
  h += '</div>';
  if (SEAT.edit && !M.tables.length) h += `<div class="seat-empty" style="position:absolute;inset:0;pointer-events:none"><p>This room has no tables. Add some on the right.</p></div>`;
  st.innerHTML = h; seatFitNames(st);
  const zl = $('#seat-zl'); if (zl) zl.textContent = Math.round((SEAT.zoom || 1) * 100) + '%';
}
// The bar over the room: find a student and how names show (on a chart), zoom (always)
function seatDrawVbar(){
  const vb = $('#seat-vbar'); if (!vb) return;
  const ro = seatRoster(), c = ro ? seatCls(ro.id) : null, room = seatRoom(c), sh = c && !SEAT.edit ? seatShown(c) : null;
  if (!room || !c){ vb.innerHTML = ''; vb.hidden = true; return; } vb.hidden = false;
  const chart = sh && sh.ch.src !== 'import', st = seatNameStyle();
  vb.innerHTML = `<div class="seat-vg">${chart ? `<label class="seat-find">${ico('search', 15)}<input type="search" id="seat-find" placeholder="Find a student" value="${esc(SEAT.find || '')}" aria-label="Find a student on the chart" autocomplete="off"></label>
    <span class="seg seat-nseg" role="group" aria-label="Names on seats">${[['full', 'Full names'], ['initial', 'First + initial'], ['first', 'First names']].map(([k, l]) => `<button type="button" data-act="seat-names" data-k="${k}" aria-pressed="${st === k}">${l}</button>`).join('')}</span>` : SEAT.edit ? '<span class="seat-vnote">Drag tables and room parts. Click one to change it.</span>' : !sh ? '<span class="seat-vnote">No chart yet. Press <b>New chart</b> to seat everyone.</span>' : ''}</div>
    <div class="seat-vg seat-zoom" role="group" aria-label="Zoom"><button type="button" class="btn sm icon" data-act="seat-zoom" data-d="-1" title="Zoom out (Ctrl+−)" aria-label="Zoom out">−</button><button type="button" class="btn sm seat-zl" data-act="seat-zoom" data-d="0" title="Fit the room on screen (Ctrl+0)" id="seat-zl">${Math.round((SEAT.zoom || 1) * 100)}%</button><button type="button" class="btn sm icon" data-act="seat-zoom" data-d="1" title="Zoom in (Ctrl+=)" aria-label="Zoom in">+</button></div>`;
}
// Zoom to z (1 = whole room fits), keeping the point under (px, py) (screen coordinates) still
function seatZoomTo(z, px, py){
  const st = $('#seat-stage'); if (!st) return; const r = st.getBoundingClientRect();
  z = Math.max(0.5, Math.min(4, Math.round(z * 100) / 100)); if (Math.abs(z - 1) < 0.04) z = 1; if (z === (SEAT.zoom || 1)) return;
  const mx = (px == null ? r.width / 2 : px - r.left), my = (py == null ? r.height / 2 : py - r.top);
  const fx = (st.scrollLeft + mx) / Math.max(1, st.scrollWidth), fy = (st.scrollTop + my) / Math.max(1, st.scrollHeight);
  SEAT.zoom = z; seatDrawStage(); st.scrollLeft = fx * st.scrollWidth - mx; st.scrollTop = fy * st.scrollHeight - my;
}
function seatZoomKey(e){
  if (!SEAT.open || !(e.ctrlKey || e.metaKey) || e.altKey || $('#modal-root').innerHTML.trim()) return;
  const k = e.key; let z = null; const cur = SEAT.zoom || 1;
  if (k === '=' || k === '+') z = cur * 1.25; else if (k === '-' || k === '_') z = cur / 1.25; else if (k === '0') z = 1; else return;
  e.preventDefault(); e.stopPropagation(); seatZoomTo(z);
}
function seatWheel(e){
  if (!e.ctrlKey) return; e.preventDefault(); // a trackpad pinch arrives as a wheel event with Ctrl held
  seatZoomTo((SEAT.zoom || 1) * Math.exp(-Math.max(-30, Math.min(30, e.deltaY)) * 0.01), e.clientX, e.clientY);
}
// Light up the seats whose names match the search, dim the rest; scroll the first match into view
function seatFindApply(){
  const q = seatNorm(SEAT.find || ''), c = seatCls(); let first = null;
  $$('#seat-stage .seat-s').forEach(el => { const n = el.dataset.n, on = !!(q && n && (seatNorm(n).includes(q) || seatNorm(seatShow(c, n)).includes(q))); el.classList.toggle('hit', on); el.classList.toggle('dim', !!(q && n && !on)); if (on && !first) first = el; });
  if (first) first.scrollIntoView({block:'nearest', inline:'nearest'});
}
// An imported chart is shown the way its file had it, as a grid of names
function seatGridView(ch){
  const g = ch.grid || []; const cols = Math.max(1, ...g.map(r => r.length));
  return `<div class="seat-gridv"><p class="help">Imported ${esc(ch.label || 'chart')}${ch.at ? ' · ' + esc(seatFmt(ch.at)) : ''}. It is kept as it was in the file, for partner history.</p><table class="seat-gt"><tbody>${g.map(r => `<tr>${Array.from({length:cols}, (_, i) => { const v = r[i] || ''; return `<td class="${v ? 'on' : ''}">${esc(v)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function seatDrawTray(){
  const tr = $('#seat-tray'); if (!tr) return;
  const ro = seatRoster(), c = ro ? seatCls(ro.id) : null, room = seatRoom(c), sh = seatShown(c);
  if (SEAT.edit || SEAT.proj || !c || !room || !sh || sh.ch.src === 'import'){ tr.hidden = true; tr.innerHTML = ''; return; }
  const M = seatModel(room), here = new Set(Object.entries(sh.ch.seats || {}).filter(([k]) => M.idx.has(k)).map(([, n]) => seatNorm(n)));
  const out = seatStudents(c, ro).filter(n => !here.has(seatNorm(n)));
  tr.hidden = false;
  tr.innerHTML = `<span class="seat-trh${out.length ? ' warn' : ' ok'}">${out.length ? `${out.length} without a seat:` : '✓ Everyone has a seat'}</span>${out.map(n => `<span class="seat-chip" data-n="${esc(n)}" tabindex="0" title="Drag onto a seat">${esc(seatShow(c, n))}</span>`).join('')}<span class="help ml-auto">Drag a name onto another seat to swap. Click a name for details.</span>`;
}

/* --- the side panel --- */
function seatDrawSide(){
  const sd = $('#seat-side'); if (!sd) return;
  const ro = seatRoster(), c = ro ? seatCls(ro.id) : null, room = seatRoom(c);
  if (!c || !room){ sd.innerHTML = `<div class="seat-sec"><h3>How it works</h3><ol class="seat-steps"><li><b>Set up your room</b><span>Once. Every class can share it.</span></li><li><b>Import past charts</b><span>A spreadsheet, PDF or Word file, so new charts know who already sat together.</span></li><li><b>Add rules</b><span>Who to keep apart, who sits up front, who keeps a seat.</span></li><li><b>Make a chart</b><span>Shuffle until you like it, then use it.</span></li></ol></div>`; return; }
  if (SEAT.edit){ sd.innerHTML = seatEditSide(room); const k = SEAT.selT + '|' + SEAT.selI; if (k !== SEAT.lastSel){ SEAT.lastSel = k; if (k !== '|') sd.scrollTop = 0; } return; }
  const tab = ['chart', 'rules', 'past'].includes(S.ui.seatTab) ? S.ui.seatTab : 'chart';
  const seg = `<div class="seg seat-seg" role="tablist">${[['chart', 'This chart'], ['rules', 'Rules'], ['past', `Past charts (${c.charts.length})`]].map(([k, l]) => `<button role="tab" data-act="seat-tab" data-k="${k}" aria-pressed="${tab === k}" aria-selected="${tab === k}">${l}</button>`).join('')}</div>`;
  sd.innerHTML = seg + `<div class="seat-pane">${tab === 'rules' ? seatRulesHTML(c, ro) : tab === 'past' ? seatPastHTML(c) : seatChartHTML(c, ro, room)}</div>`;
}
function seatChartHTML(c, ro, room){
  const sh = seatShown(c); let h = '';
  if (!sh) return `<div class="seat-draft seat-start"><b>No chart for ${esc(ro.name)} yet</b><span class="help">A new chart follows your rules${c.charts.length ? ' and avoids past partners' : ''}.</span><button class="btn primary" data-act="seat-new">${ico('dice', 16)} Make a chart</button></div>${c.charts.length ? '' : `<div class="seat-sec"><h3>Used charts earlier this year?</h3><p class="help m-0">Import them first, so new charts avoid putting the same partners together.</p><button class="btn sm mt-2" data-act="seat-import">${ico('upload', 14)} Import past charts</button></div>`}`;
  const ch = sh.ch, R = seatReport(c, ro, room, ch), used = seatUsed(c).filter(x => x.id !== ch.id).length;
  if (sh.kind === 'draft') h += `<div class="seat-draft"><b>New chart, not saved yet</b><span class="help">Shuffle until you like it, then use it.</span><div class="flex gap-1 flex-wrap"><button class="btn primary" data-act="seat-use">Use this chart</button><button class="btn" data-act="seat-new">${ico('dice', 15)} Shuffle again</button><button class="btn ghost" data-act="seat-drop">Discard</button></div></div>`;
  if (sh.kind === 'view') h += `<div class="seat-draft"><b>${esc(ch.label || 'Past chart')}</b><span class="help">${esc(seatFmt(ch.at))} · ${ch.src === 'import' ? 'imported' : 'made here'}</span><div class="flex gap-1"><button class="btn sm" data-act="seat-view" data-id="">Back to the current chart</button></div></div>`;
  if (sh.kind === 'saved') h += `<div class="seat-cur"><b>In use since ${esc(seatFmt(ch.at))}</b>${ch.label ? `<span class="help">${esc(ch.label)}</span>` : ''}</div>`;
  if (ch.src === 'import') return h + `<p class="help">${(ch.tm || []).length} partner pairs and ${(ch.nb || []).length} neighbor pairs were read from this chart.</p>`;
  const ok = (good, txt) => `<li class="${good ? 'ok' : 'warn'}">${good ? '✓' : '!'} <span>${txt}</span></li>`;
  const two = ([a, b]) => `${esc(a)} and ${esc(b)}`;
  h += `<div class="seat-sec"><h3>How this chart does</h3><ul class="seat-rep">`;
  h += ok(!R.repeat.length, R.repeat.length ? `${R.repeat.length} of ${R.pairs} partner pair${R.pairs === 1 ? '' : 's'} sat together before` : used ? `No repeat partners, looking back at ${used} chart${used === 1 ? '' : 's'}` : 'No past charts yet to compare with');
  if (R.repeat.length) h += `<li class="sub">${R.repeat.slice(0, 8).map(([a, b, n, l]) => `<span>${two([a, b])} <span class="help">(${n}×, last ${esc(seatFmt(l))})</span></span>`).join('')}</li>`;
  if (used) h += ok(R.repNb < 3, `${R.repNb} neighbor pair${R.repNb === 1 ? '' : 's'} sat near each other before`);
  const gA = c.rules.groups.filter(g => g.k === 'apart' && g.names.length > 1).length, gT = c.rules.groups.filter(g => g.k === 'together' && g.names.length > 1).length;
  if (gA) h += ok(!R.apart.length, R.apart.length ? `Keep-apart students ${R.apart.some(x => x[2] === 2) ? 'share a table' : 'sit next to each other'}: ` + R.apart.map(x => two(x) + (x[2] === 2 ? '' : ' (next to each other)')).join('; ') : `All ${gA} keep-apart group${gA === 1 ? '' : 's'} kept apart`);
  if (gT) h += ok(!R.together.length, R.together.length ? 'Not together: ' + R.together.map(two).join('; ') : `All ${gT} sit-together group${gT === 1 ? '' : 's'} together`);
  if (c.rules.front.length) h += ok(!R.front.length, R.front.length ? 'Not near the board: ' + R.front.map(esc).join(', ') : 'Front-seat students are up front');
  if (sh.kind !== 'saved' && seatLatest(c) && c.opts.move !== false) h += ok(R.same === 0, R.same ? `${R.same} student${R.same === 1 ? ' keeps the same seat' : 's keep the same seat'}` : 'Everyone moves to a new seat');
  if (R.unseated.length) h += ok(false, `${R.unseated.length} without a seat${seatModel(room).N < seatStudents(c, ro).length ? ': the room has fewer seats than students' : ''}`) + (seatModel(room).N < seatStudents(c, ro).length ? `<li class="sub"><span><button class="btn sm" data-act="seat-extra-auto">Add the extra seats and make a new chart</button></span></li>` : '');
  if (ch.extra && Object.keys(ch.extra).length){ const M0 = seatModel(room), ex = Object.entries(ch.extra).filter(([, v]) => v > 0); h += `<li class="ok">+ <span>${ex.map(([id, v]) => `${esc(((M0.tables.find(t => t.id === id) || {}).label) || 'Table ' + (M0.tno[id] || '?'))} has ${v} extra seat${v === 1 ? '' : 's'}`).join('; ')} for this class</span></li>`; }
  if ((+c.opts.minN || 0) > 1) h += ok(!R.small.length, R.small.length ? `Fewer than ${+c.opts.minN} at ${R.small.map(([l, n]) => `${esc(l)} (${n})`).join(', ')}` : `Every table in use has at least ${+c.opts.minN} students`);
  if (R.gone.length) h += ok(false, `${R.gone.length} sat at seats no longer in this room`);
  h += `</ul></div>`;
  h += seatSelHTML(c, ro, room, ch);
  return h;
}
// Type the name a student goes by right on their bubble (Enter or clicking away saves, Escape cancels)
function seatNameEdit(k){
  const ro = seatRoster(), c = ro ? seatCls(ro.id) : null, sh = c && seatShown(c), n = sh && (sh.ch.seats || {})[k], el = $(`#seat-stage .seat-s[data-k="${CSS.escape(k)}"]`);
  if (!n || !el) return; SEAT.selK = k; seatDrawSide();
  const r = el.getBoundingClientRect(), st = $('#seat-stage'), sr = st.getBoundingClientRect(), inp = document.createElement('input'), w = Math.max(150, r.width + 40);
  inp.className = 'inp seat-nmed'; inp.value = seatShow(c, n); inp.setAttribute('aria-label', `Name shown for ${n}`); inp.placeholder = n; inp.maxLength = 60;
  Object.assign(inp.style, {left:(r.left + r.width / 2 - w / 2 - sr.left + st.scrollLeft) + 'px', top:(r.top + r.height / 2 - 17 - sr.top + st.scrollTop) + 'px', width:w + 'px'});
  st.appendChild(inp); inp.focus(); inp.select();
  let done = false; const fin = save => { if (done) return; done = true; if (save){ const was = seatShow(c, n); seatSetShow(c, n, inp.value); const now = seatShow(c, n); if (now !== was){ saveSoon(); seatSay(now === n ? `${n} shows by their class-list name` : `${n} shows as ${now}`); } }
    inp.remove(); seatDrawStage(); seatDrawSide(); const b = $(`#seat-stage .seat-s[data-k="${CSS.escape(k)}"]`); if (b) b.focus(); };
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter'){ e.preventDefault(); fin(true); } else if (e.key === 'Escape'){ e.preventDefault(); fin(false); } });
  inp.addEventListener('pointerdown', e => e.stopPropagation()); inp.addEventListener('blur', () => fin(true));
}
// The student picked on the chart: who they sat with before, and quick rules
function seatSelHTML(c, ro, room, ch){
  const n = SEAT.selK && (ch.seats || {})[SEAT.selK]; if (!n) return `<p class="help">Click a name to see who that student sat with before, or to lock them in their seat.</p>`;
  const H = seatHist(c, ch.id), mine = [], key = seatNorm(n);
  H.forEach((h, k) => { const [a, b] = k.split('|'); if ((a === key || b === key) && h.n) mine.push([a === key ? b : a, h.n, h.last]); });
  const real = x => seatNames(ro).find(y => seatNorm(y) === x) || x;
  mine.sort((a, b) => b[1] - a[1] || String(b[2]).localeCompare(String(a[2])));
  const locked = c.rules.lock[key] === SEAT.selK, front = c.rules.front.some(x => seatNorm(x) === key);
  const others = seatStudents(c, ro).filter(x => seatNorm(x) !== key);
  const shn = seatShow(c, n);
  return `<div class="seat-sec seat-selbox"><h3>${esc(shn)}</h3>${shn !== n ? `<p class="help m-0">${esc(n)} on the class list</p>` : ''}
    <div class="flex gap-1 items-center mt-2"><label class="seat-fl" for="seat-shown">Name shown</label><input class="inp" id="seat-shown" value="${esc(shn)}" placeholder="${esc(n)}" maxlength="60">${shn !== n ? `<button class="btn sm" data-act="seat-shown-reset">Reset</button>` : ''}</div>
    <p class="help m-0 mt-1 mb-2">A nickname or corrected spelling for this class’s charts. The class list stays the same.</p>
    <p class="help m-0">${mine.length ? 'Partners before: ' + mine.slice(0, 10).map(([x, k]) => `${esc(real(x))}${k > 1 ? ' ×' + k : ''}`).join(', ') : 'No partners on past charts.'}</p>
    <div class="flex gap-1 flex-wrap mt-2"><button class="btn sm" data-act="seat-lock" aria-pressed="${locked}">${ico('lock', 14)} ${locked ? 'Unlock seat' : 'Lock in this seat'}</button><button class="btn sm" data-act="seat-front" aria-pressed="${front}">${front ? 'Not a front seat' : 'Needs a front seat'}</button></div>
    <div class="grid gap-1 mt-2"><select class="inp" id="seat-apart-w" aria-label="Keep apart from"><option value="" hidden>Keep apart from…</option>${others.map(x => `<option value="${esc(x)}">${esc(seatShow(c, x))}</option>`).join('')}</select>
    <select class="inp" id="seat-tog-w" aria-label="Seat together with"><option value="" hidden>Seat together with…</option>${others.map(x => `<option value="${esc(x)}">${esc(seatShow(c, x))}</option>`).join('')}</select></div>
    <button class="btn sm mt-2" data-act="seat-skipme">Not seated for now</button></div>`;
}
// Keep-apart or sit-together groups: each group is a card of names with its own add list
// Rules: one short row per rule (who, and what it does); a row opens to edit it. New rules come from one menu
// or from a student's name on the chart. Settings for every new chart sit folded under "Chart options".
function seatRuleRow(id, icon, title, sum, body, warn){
  const open = SEAT.ruleOpen === id;
  return `<div class="seat-rule${open ? ' open' : ''}" data-r="${esc(id)}"><button class="seat-rh2" data-act="seat-ropen" data-r="${esc(id)}" aria-expanded="${open}"><span class="seat-ric" aria-hidden="true">${icon}</span><span class="min-w-0 flex-1"><b>${esc(title)}</b><span class="seat-rsum">${sum}</span></span>${warn ? '<span class="seat-rwarn" title="Check this rule">!</span>' : ''}<span class="seat-chev" aria-hidden="true">›</span></button>${open ? `<div class="seat-rbody">${body}</div>` : ''}</div>`;
}
const seatWho = (L, c) => L.length ? esc(L.map(n => seatShow(c, n).split(/\s+/)[0]).join(', ')) : '<i>No students yet</i>';
function seatGroupRow(c, g, all, nT, base){
  const k = g.k, big = k === 'apart' && nT && g.names.length > nT, fit = k === 'together' && base && g.names.length > Math.max(...seatModel(base).tables.map(t => t.n | 0));
  const body = `<div class="seat-chips">${g.names.map((n, i) => `<span class="seat-tag">${esc(seatShow(c, n))}<button data-act="seat-grm" data-g="${esc(g.id)}" data-i="${i}" aria-label="Remove ${esc(n)}">✕</button></span>`).join('')}</div>
      <select class="inp seat-gadd" data-g="${esc(g.id)}" aria-label="Add a student to this group"><option value="" hidden>Add a student…</option>${all.filter(n => !g.names.some(x => seatNorm(x) === seatNorm(n))).map(n => `<option value="${esc(n)}">${esc(seatShow(c, n))}</option>`).join('')}</select>
      ${k === 'apart' ? `<label class="tog mt-1"><input type="checkbox" class="seat-gnear" data-g="${esc(g.id)}"${g.near !== false ? ' checked' : ''}><span>Not at tables next to each other either</span></label>` : ''}
      ${big ? `<p class="seat-warn m-0 mt-1">The room has ${nT} tables, so some of these ${g.names.length} must share one.</p>` : fit ? `<p class="seat-warn m-0 mt-1">No table seats ${g.names.length}, so they sit at tables next to each other.</p>` : ''}
      <div class="flex mt-2"><button class="btn sm danger ml-auto" data-act="seat-gdel" data-g="${esc(g.id)}">Delete rule</button></div>`;
  return seatRuleRow(g.id, k === 'apart' ? '↔' : '●', k === 'apart' ? 'Keep apart' : 'Sit together', seatWho(g.names, c), body, big || fit);
}
function seatListRow(c, k, all){
  const L = c.rules[k], title = k === 'front' ? 'Near the board' : 'Not seated for now';
  const body = `${k === 'front' ? '<p class="help m-0">Vision, hearing, focus or a plan that calls for it.</p>' : '<p class="help m-0">Out for a while. They stay on the class list.</p>'}<div class="seat-chips">${L.map((n, i) => `<span class="seat-tag">${esc(seatShow(c, n))}<button data-act="seat-rmn" data-k="${k}" data-i="${i}" aria-label="Remove ${esc(n)}">✕</button></span>`).join('')}</div>
    <select class="inp seat-addn" data-k="${k}" aria-label="${esc(title)}: add a student"><option value="" hidden>Add a student…</option>${all.filter(n => !L.some(x => seatNorm(x) === seatNorm(n))).map(n => `<option value="${esc(n)}">${esc(seatShow(c, n))}</option>`).join('')}</select>
    ${L.length ? `<div class="flex mt-2"><button class="btn sm danger ml-auto" data-act="seat-rclear" data-k="${k}">Clear</button></div>` : ''}`;
  return seatRuleRow(k, k === 'front' ? '▲' : '–', title, seatWho(L, c), body);
}
function seatRulesHTML(c, ro){
  const nTag = Object.values(c.rules.tags).filter(Boolean).length, nLock = Object.keys(c.rules.lock).length, all = seatNames(ro), base = seatBase(c), nT = base ? seatModel(base).tables.length : 0;
  const rows = c.rules.groups.map(g => seatGroupRow(c, g, all, nT, base))
    .concat(['front', 'skip'].filter(k => c.rules[k].length || SEAT.ruleOpen === k).map(k => seatListRow(c, k, all)));
  if (nLock) rows.push(seatRuleRow('lock', '🔒︎', 'Locked seats', `${nLock} student${nLock === 1 ? '' : 's'}: ${seatWho(Object.keys(c.rules.lock).map(x => all.find(n => seatNorm(n) === x) || x), c)}`, `<p class="help m-0">They stay in the same seat on every new chart. To unlock one, click their name on the chart.</p><div class="flex mt-2"><button class="btn sm danger ml-auto" data-act="seat-unlock-all">Unlock everyone</button></div>`));
  const look = [[0, 'All past charts'], [1, 'The last chart'], [2, 'The last 2 charts'], [3, 'The last 3 charts'], [5, 'The last 5 charts'], [10, 'The last 10 charts']], lk = look.find(x => x[0] === (+c.opts.look || 0)) || look[0];
  const M = base && seatModel(base), short = M && c.opts.extra === 'off' ? seatStudents(c, ro).length - M.N : 0;
  const optSum = [`avoids partners from ${lk[1].toLowerCase()}`, c.opts.move !== false ? 'everyone moves' : '', (+c.opts.minN || 0) > 1 ? `at least ${+c.opts.minN} per table` : '', c.opts.mix ? 'mixes groups' : ''].filter(Boolean).join(' · ');
  return `<div class="seat-sec seat-rtop"><div class="flex items-center gap-2"><h3 class="m-0 flex-1">Rules for this class</h3>
      <details class="menu seat-radd"><summary class="btn sm">+ Add a rule</summary><div class="menu-pop">
        <button data-act="seat-gnew" data-k="apart">↔ Keep students apart</button><button data-act="seat-gnew" data-k="together">● Seat students together</button>
        <button data-act="seat-radd" data-k="front">▲ Seat near the board</button><button data-act="seat-radd" data-k="skip">– Not seated for now</button>
        <div class="menu-h">From the chart</div><p class="help m-0 px-3 pb-2">Click a student’s name to lock their seat or keep them apart from someone.</p></div></details></div>
    ${rows.length ? `<div class="seat-rules">${rows.join('')}</div>` : `<p class="help m-0 mt-2">No rules yet. New charts already keep past partners apart.</p>`}
    ${short > 0 ? `<p class="seat-warn m-0 mt-2">${short} more student${short === 1 ? '' : 's'} than seats. See Chart options.</p>` : ''}</div>
    <details class="seat-sec seat-opts"${SEAT.optsOpen ? ' open' : ''}><summary><b>Chart options</b><span class="seat-rsum">${esc(optSum)}</span></summary>
      <label class="fld mt-2"><span class="fld-l">Avoid partners from</span><select class="inp" id="seat-look">${look.map(([v, l]) => `<option value="${v}"${lk[0] === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="fld mt-2"><span class="fld-l">Empty seats</span><select class="inp" id="seat-emptyo"><option value="back"${c.opts.empty !== 'any' ? ' selected' : ''}>At the back</option><option value="any"${c.opts.empty === 'any' ? ' selected' : ''}>Anywhere</option></select></label>
      <label class="fld mt-2"><span class="fld-l">Fewest students at a table</span><select class="inp" id="seat-minn">${[[0, 'No minimum'], [2, 'At least 2'], [3, 'At least 3'], [4, 'At least 4'], [5, 'At least 5']].map(([v, l]) => `<option value="${v}"${(+c.opts.minN || 0) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <p class="help m-0 mt-1">No one sits alone or in a tiny group. A table may stay empty; a table with fewer seats fills up.</p>
      <label class="tog mt-2"><input type="checkbox" id="seat-move"${c.opts.move !== false ? ' checked' : ''}><span>Everyone moves to a new seat and table</span></label>
      <label class="tog mt-1"><input type="checkbox" id="seat-mix"${c.opts.mix ? ' checked' : ''}><span>Spread student groups across the tables</span></label>
      <p class="help m-0 ml-6">${nTag ? `${nTag} student${nTag === 1 ? ' has' : 's have'} a group.` : 'A group can be a level, a language, anything.'} <button class="btn sm" data-act="seat-tags">Set groups…</button></p>
      ${seatExtraHTML(c, ro)}</details>`;
}
// More students than seats: extra seats for this class only
function seatExtraHTML(c, ro){
  const b = seatBase(c); if (!b) return ''; const M = seatModel(b), n = seatStudents(c, ro).length, mode = c.opts.extra || 'auto', short = n - M.N;
  const tabs = M.tables.map(t => `<option value="${esc(t.id)}"${c.opts.extraAt === t.id ? ' selected' : ''}>${esc(t.label || 'Table ' + M.tno[t.id])} (${t.n} seat${t.n === 1 ? '' : 's'})</option>`).join('');
  return `<div class="seat-sec"><h3>More students than seats</h3><p class="m-0 ${short > 0 ? 'seat-warn' : 'help'}">${n} student${n === 1 ? '' : 's'} · ${M.N} seats in ${esc(b.name)}${short > 0 ? ` · ${short} short` : ''}</p>
    <div class="grid gap-1 mt-1"><label class="tog"><input type="radio" name="seat-ex" value="auto"${mode === 'auto' ? ' checked' : ''}><span>When the class is bigger, each new chart adds a seat where it fits best (one per table, so a table of 4 becomes 5)</span></label>
    <label class="tog"><input type="radio" name="seat-ex" value="fixed"${mode === 'fixed' ? ' checked' : ''}><span>Always add extra seats at one table</span></label>
    ${mode === 'fixed' ? `<div class="flex gap-1 items-center ml-6"><select class="inp" id="seat-exat" style="width:auto;font-size:13px;padding:3px 6px"><option value="">Pick a table…</option>${tabs}</select><span>+</span><select class="inp" id="seat-exn" style="width:auto;font-size:13px;padding:3px 6px">${[1, 2, 3, 4].map(v => `<option${(c.opts.extraN || 1) === v ? ' selected' : ''}>${v}</option>`).join('')}</select></div>` : ''}
    <label class="tog"><input type="radio" name="seat-ex" value="off"${mode === 'off' ? ' checked' : ''}><span>Don’t add seats (extra students wait under the chart)</span></label></div>
    <p class="help m-0 mt-1">Extra seats belong to this class only. The room stays the same for your other classes.</p></div>`;
}
function seatPastHTML(c){
  const L = c.charts.map((x, i) => [x, i]).sort((a, b) => String(b[0].at || '').localeCompare(String(a[0].at || '')) || b[1] - a[1]).map(([x]) => x);
  return `<div class="seat-sec"><p class="help m-0">Charts that count shape new ones: students who were partners on them are kept apart. Untick one to leave it out.</p><div class="flex gap-1 mt-2"><button class="btn sm" data-act="seat-import">${ico('upload', 14)} Import past charts</button><button class="btn sm" data-act="seat-history">Who has sat with whom</button></div></div>
    ${L.length ? `<ul class="seat-past">${L.map(x => `<li${SEAT.viewId === x.id ? ' class="on"' : ''}><label class="tog" title="Count it when making new charts"><input type="checkbox" data-seat-use="${esc(x.id)}"${x.use !== false ? ' checked' : ''}><span class="sr-only">Counts</span></label>
      <span class="min-w-0 flex-1"><b class="block truncate">${esc(x.label || (x.src === 'import' ? 'Imported chart' : 'Seating chart'))}</b><span class="help">${esc(seatFmt(x.at))} · ${x.src === 'import' ? 'imported' : 'made here'} · ${(x.tm || []).length} partner pairs</span></span>
      <button class="btn sm" data-act="seat-view" data-id="${esc(x.id)}">View</button><button class="btn icon ghost sm" data-act="seat-del" data-id="${esc(x.id)}" aria-label="Delete this chart" title="Delete">✕</button></li>`).join('')}</ul>` : '<p class="help">No past charts yet. Charts you use here are kept automatically.</p>'}`;
}
function seatTurnHTML(a){
  return `<div class="seat-turn mt-2"><span class="seat-fl">Turn</span><span class="seat-tg"><button data-act="seat-tturn" data-d="-45" title="Turn 45° to the left" aria-label="Turn 45° to the left">↺ 45°</button><button data-act="seat-tturn" data-d="-5" title="Turn 5° to the left" aria-label="Turn 5° to the left">↺ 5°</button><label class="seat-ang"><input type="number" id="seat-tang" value="${a}" step="5" min="-360" max="360" aria-label="Angle in degrees">°</label><button data-act="seat-tturn" data-d="5" title="Turn 5° to the right" aria-label="Turn 5° to the right">↻ 5°</button><button data-act="seat-tturn" data-d="45" title="Turn 45° to the right" aria-label="Turn 45° to the right">↻ 45°</button></span></div>${a % 90 ? '<button class="btn sm mt-1" data-act="seat-tturn" data-d="0">Straighten</button>' : ''}`;
}
// The selected table, or the selected part of the room
function seatSelObj(room){ return (room.tables || []).find(x => x.id === SEAT.selT) || (SEAT.selI ? seatItems(room).find(x => x.id === SEAT.selI) : null) || null; }
function seatEditSide(room){
  const t = (room.tables || []).find(x => x.id === SEAT.selT), it = !t && SEAT.selI ? seatItems(room).find(x => x.id === SEAT.selI) : null, M = seatModel(room);
  const ft = v => `${Math.round(v * 2 * 10) / 10} ft`, walls = seatItems(room).find(i => i.k === 'walls');
  const stepper = (k, l, v, act = 'seat-isz', d = 0.5) => `<div class="seat-step"><span class="seat-fl">${l}</span><button class="btn sm" data-act="${act}" data-k="${k}" data-d="${-d}" aria-label="${l}: smaller">−</button><b class="seat-szv">${ft(v)}</b><button class="btn sm" data-act="${act}" data-k="${k}" data-d="${d}" aria-label="${l}: bigger">+</button></div>`;
  const swatches = (act, cur, list) => `<span class="seat-sw" role="group" aria-label="Color">${list.map(([k, l]) => `<button type="button" class="c-${k || 'none'}" data-act="${act}" data-c="${k}" aria-pressed="${(cur || '') === k}" title="${l}" aria-label="${l}"></button>`).join('')}</span>`;
  let sel = '';
  if (t){ const shp = t.shape === 'round' ? 'round' : t.shape === 'block' ? 'block' : 'line';
    sel = `<div class="seat-sec seat-selp"><h3>${esc(t.label || 'Table ' + M.tno[t.id])}</h3>
      <div class="seat-step"><span class="seat-fl">Seats</span><button class="btn sm" data-act="seat-tn" data-d="-1" aria-label="One seat fewer">−</button><b>${t.n}</b><button class="btn sm" data-act="seat-tn" data-d="1" aria-label="One seat more">+</button></div>
      ${t.n > 1 ? `<div class="seat-step mt-1"><span class="seat-fl">Shape</span><span class="seg seat-shp">${[['block', 'Facing', t.n > 2], ['line', 'One row', true], ['round', 'Round', t.n > 2]].filter(x => x[2]).map(([k, l]) => `<button type="button" data-act="seat-tshape" data-s="${k}" aria-pressed="${shp === k}">${l}</button>`).join('')}</span></div>` : ''}
      <label class="seat-step mt-1"><span class="seat-fl">Name</span><input class="inp seat-tlab" id="seat-tlab" value="${esc(t.label || '')}" placeholder="Table ${M.tno[t.id]}" maxlength="24"></label>
      ${seatTurnHTML(seatAng(t))}<div class="flex gap-1 flex-wrap mt-2"><button class="btn sm" data-act="seat-tdup">Duplicate</button><button class="btn sm danger" data-act="seat-tdel">Delete</button></div>
      <p class="help m-0 mt-1">Drag to move. Drag the round handle to turn it. Arrow keys nudge it; Delete removes it.</p></div>`; }
  else if (it) sel = `<div class="seat-sec seat-selp"><h3>${esc(SEAT_ITEM[it.k] ? SEAT_ITEM[it.k].l : 'Part of the room')}</h3><label class="fld"><span class="fld-l">Label on the map</span><input class="inp" id="seat-ilab" value="${esc(it.label || '')}" placeholder="${esc((SEAT_ITEM[it.k] || SEAT_ITEM.label).l)}"></label>
      <div class="grid gap-1 mt-2">${stepper('w', it.k === 'walls' ? 'Width' : 'Length', it.w)}${stepper('h', 'Depth', it.h)}</div>
      ${it.k === 'walls' ? '' : `<div class="seat-step mt-2"><span class="seat-fl">Color</span>${swatches('seat-icol', it.color, SEAT_COLORS)}</div>`}
      ${seatTurnHTML(+it.ang || 0)}<div class="flex gap-1 flex-wrap mt-2"><button class="btn sm" data-act="seat-idup">Duplicate</button><button class="btn sm danger" data-act="seat-idel">Delete</button></div>
      <p class="help m-0 mt-1">Drag to move; ${SEAT_SNAP[it.k] ? 'it snaps onto the nearest wall (hold Alt to place it freely). ' : ''}Drag the corner to resize, the round handle to turn it. ${it.k === 'board' || it.k === 'screen' ? 'Front seats are the ones nearest the board, wherever it is.' : ''}</p></div>`;
  return `<div class="seat-sec"><label class="fld"><span class="fld-l">Room name</span><input class="inp" id="seat-rname" value="${esc(room.name)}"></label><p class="help m-0 mt-1">${M.N} seats at ${M.tables.length} table${M.tables.length === 1 ? '' : 's'}.</p></div>
    ${sel}
    <div class="seat-sec"><h3>Room</h3>
      ${walls ? `<div class="grid gap-1">${stepper('w', 'Width', walls.w, 'seat-rsz', 1)}${stepper('h', 'Depth', walls.h, 'seat-rsz', 1)}</div>` : `<button class="btn sm" data-act="seat-walls">${ico('plus', 14)} Draw the walls</button><p class="help m-0 mt-1">Walls give the map its real size; doors, windows and the board snap onto them.</p>`}
      <label class="tog mt-2"><input type="checkbox" id="seat-grid"${room.grid !== false ? ' checked' : ''}><span>Floor grid (each square is 2 ft)</span></label>
      <div class="seat-step mt-2"><span class="seat-fl">Tables</span>${swatches('seat-tcol', room.tcolor, SEAT_TCOLORS)}</div></div>
    <div class="seat-sec"><h3>Add tables</h3><div class="seat-addt">${[[1, 'line', 'Desk'], [2, 'line', 'Pair'], [4, 'block', 'Table of 4'], [6, 'block', 'Table of 6'], [4, 'round', 'Round of 4'], [6, 'round', 'Round of 6'], [3, 'line', 'Bench of 3'], [4, 'line', 'Bench of 4']].map(([n, s, l]) => `<button class="btn sm" data-act="seat-addt" data-n="${n}" data-s="${s}">+ ${l}</button>`).join('')}</div></div>
    <div class="seat-sec"><h3>Add to the map</h3><p class="help m-0 mb-1">All optional. Place the board where it really is; front seats follow it.</p>
      ${SEAT_ITEM_GROUPS.map(([g, ks]) => `<p class="seat-ig">${g}</p><div class="seat-addi">${ks.map(k => `<button class="seat-ib" data-act="seat-addi" data-k="${k}"><i class="seat-ibi k-${k}" aria-hidden="true"></i><span>${esc(SEAT_ITEM[k].l)}</span></button>`).join('')}</div>`).join('')}</div>
    <div class="seat-sec"><h3>Start over or copy</h3><div class="flex gap-1 flex-wrap"><button class="btn sm" data-act="seat-tpl-over">Start over from a layout…</button><button class="btn sm" data-act="seat-room-copy">Copy room</button>${seatData().rooms.length > 1 ? '<button class="btn sm danger" data-act="seat-room-del">Delete room</button>' : ''}</div>
      <p class="help m-0 mt-1">Students at the same table count as partners. Desks next to each other count as neighbors. A class bigger than the room gets extra seats on its own (Rules → More students than seats).</p></div>
    <button class="btn primary w-full" data-act="seat-edit">Done with room</button>`;
}
// Doors, windows and outlets sit on a wall line; the board, cabinets and the like stand against the inside of a wall
const SEAT_SNAP = {door:'on', window:'on', outlet:'on', board:'in', screen:'in', shelf:'in', cabinet:'in', sink:'in', station:'in', hood:'in', shower:'in', eyewash:'in', extinguisher:'in'};
function seatSnapWall(room, it, force){
  const W = seatItems(room).find(i => i.k === 'walls'), mode = SEAT_SNAP[it.k]; if (!W || !mode || ((+W.ang || 0) % 180)) return;
  const cx = it.x + it.w / 2, cy = it.y + it.h / 2, x0 = W.x, y0 = W.y, x1 = W.x + W.w, y1 = W.y + W.h;
  const E = [['t', Math.abs(cy - y0), 0], ['r', Math.abs(cx - x1), 90], ['b', Math.abs(cy - y1), 180], ['l', Math.abs(cx - x0), 270]].filter(e => force || e[1] < 1.6).sort((a, b) => a[1] - b[1]);
  if (!E.length) return; const [side, , ang] = E[0], off = mode === 'on' ? 0 : it.h / 2 + 0.12, half = it.w / 2;
  const clampX = v => Math.max(x0 + half, Math.min(x1 - half, v)), clampY = v => Math.max(y0 + half, Math.min(y1 - half, v));
  const c = side === 't' ? [clampX(cx), y0 + off] : side === 'b' ? [clampX(cx), y1 - off] : side === 'l' ? [x0 + off, clampY(cy)] : [x1 - off, clampY(cy)];
  it.ang = ang; it.x = c[0] - it.w / 2; it.y = c[1] - it.h / 2;
  // slide along the wall past anything already there (tables, other parts)
  const B = room.tables.map(t => { const [tw, th] = seatTW(t); return seatRBox(t.x, t.y, tw, th, seatAng(t)); })
    .concat(seatItems(room).filter(i => i !== it && i.id !== it.id && i.k !== 'walls' && i.k !== 'rug').map(i => seatRBox(i.x, i.y, i.w, i.h, i.ang)));
  const hit = (px, py) => { const b = seatRBox(px - it.w / 2, py - it.h / 2, it.w, it.h, ang); return B.some(o => b[0] < o[2] - 0.05 && b[2] > o[0] + 0.05 && b[1] < o[3] - 0.05 && b[3] > o[1] + 0.05); };
  if (!hit(c[0], c[1])){ return; }
  const along = side === 't' || side === 'b', lo = (along ? x0 : y0) + half, hi = (along ? x1 : y1) - half, v0 = along ? c[0] : c[1];
  for (let dd = 0.5; dd < 60; dd += 0.5) for (const v of [v0 + dd, v0 - dd]){ if (v < lo || v > hi) continue; const px = along ? v : c[0], py = along ? c[1] : v;
    if (!hit(px, py)){ it.x = px - it.w / 2; it.y = py - it.h / 2; return; } }
}

// A free place inside the walls for a new w × h part or table (none when the room has no walls or no room is left)
function seatFreeSpot(room, w, h){
  const W = seatItems(room).find(i => i.k === 'walls'); if (!W || ((+W.ang || 0) % 180)) return null;
  const B = room.tables.map(t => { const [tw, th] = seatTW(t); return seatRBox(t.x, t.y, tw, th, seatAng(t)); })
    .concat(seatItems(room).filter(i => i.k !== 'walls' && i.k !== 'rug').map(i => seatRBox(i.x, i.y, i.w, i.h, i.ang)));
  const free = (x, y) => !B.some(b => x < b[2] + 0.5 && x + w > b[0] - 0.5 && y < b[3] + 0.5 && y + h > b[1] - 0.5);
  for (let y = W.y + 1; y + h <= W.y + W.h - 0.5; y += 0.5) for (let x = W.x + 1; x + w <= W.x + W.w - 0.5; x += 0.5) if (free(x, y)) return {x, y};
  return null;
}

/* --- pointer: drag tables (room) or names (chart) --- */
// Drag the empty floor to move around a zoomed-in room. Returns true when it handled the press.
function seatPan(e, onClick){
  const st = $('#seat-stage'), sx = e.clientX, sy = e.clientY, l0 = st.scrollLeft, t0 = st.scrollTop; let moved = false;
  try { st.setPointerCapture(e.pointerId); } catch {}
  const mv = ev => { if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return; moved = true; st.classList.add('panning'); st.scrollLeft = l0 - (ev.clientX - sx); st.scrollTop = t0 - (ev.clientY - sy); };
  const up = () => { st.removeEventListener('pointermove', mv); st.removeEventListener('pointerup', up); st.removeEventListener('pointercancel', up); st.classList.remove('panning'); if (!moved && onClick) onClick(); };
  st.addEventListener('pointermove', mv); st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
}
function seatDown(e){
  if (e.button > 0) return;
  const ro = seatRoster(), c = ro ? seatCls(ro.id) : null, room = seatRoom(c); if (!c || !room) return;
  const stage = $('#seat-stage');
  if (SEAT.proj){ if (!e.target.closest('.seat-s')) seatPan(e); return; }
  if (SEAT.edit){
    const itEl = e.target.closest('.seat-it'), tb = itEl ? null : e.target.closest('.seat-tb, .seat-s'), sEl = tb && tb.classList.contains('seat-s') ? tb : null;
    const id = sEl ? sEl.dataset.k.split('.')[0] : tb && tb.dataset.t, t = (room.tables || []).find(x => x.id === id);
    let it = null; if (itEl){ const L = seatItemsMat(room); it = L.find(x => x.id === itEl.dataset.i); }
    if (!t && !it){ seatPan(e, () => { SEAT.selT = ''; SEAT.selI = ''; seatDrawStage(); seatDrawSide(); }); return; }
    e.preventDefault(); SEAT.selT = t ? t.id : ''; SEAT.selI = it ? it.id : ''; const obj = t || it, el0 = itEl || e.target.closest('.seat-tb') || $(`.seat-tb[data-t="${CSS.escape(t.id)}"]`, stage);
    const fin = ev => { stage.removeEventListener('pointermove', ev.mv); stage.removeEventListener('pointerup', ev.up); stage.removeEventListener('pointercancel', ev.up); };
    const run = (mv, done) => { const h = {mv, up:null}; h.up = ev => { fin(h); done(ev); }; stage.addEventListener('pointermove', mv); stage.addEventListener('pointerup', h.up); stage.addEventListener('pointercancel', h.up); stage.setPointerCapture(e.pointerId); };
    if (e.target.closest('.seat-rh')){ // turn by dragging the handle: 5° steps, snapping to 45°; Alt turns freely
      const r = el0.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      SEAT.freeze = seatModel(room).box.slice(); const ang = (x, y) => Math.atan2(y - cy, x - cx) * 180 / Math.PI, p0 = ang(e.clientX, e.clientY), a0 = +obj.ang || 0;
      run(ev => { let a = a0 + ang(ev.clientX, ev.clientY) - p0;
        if (!ev.altKey){ a = Math.round(a / 5) * 5; const q = Math.round(a / 45) * 45; if (Math.abs(a - q) <= 5) a = q; } else a = Math.round(a);
        obj.ang = ((a % 360) + 360) % 360; seatDrawStage(); const lab = $('#seat-tang'); if (lab) lab.value = obj.ang; },
        () => { SEAT.freeze = null; saveSoon(); seatDrawStage(); seatDrawSide(); });
      return;
    }
    const V = SEAT.view || {ux:40, uy:40}, f = S.ui.seatFlip ? -1 : 1, sx = e.clientX, sy = e.clientY;
    if (it && e.target.closest('.seat-rz')){ // resize along the part's own length and depth
      const w0 = it.w, h0 = it.h, a = (+it.ang || 0) * Math.PI / 180;
      SEAT.freeze = seatModel(room).box.slice();
      run(ev => { const dx = (ev.clientX - sx) / V.ux * f, dy = (ev.clientY - sy) / V.uy * f, lx = dx * Math.cos(a) + dy * Math.sin(a), ly = -dx * Math.sin(a) + dy * Math.cos(a);
        it.w = Math.max(0.3, Math.round((w0 + lx) * 4) / 4); it.h = Math.max(0.2, Math.round((h0 + ly) * 4) / 4); seatDrawStage(); },
        () => { SEAT.freeze = null; saveSoon(); seatDrawStage(); seatDrawSide(); });
      return;
    }
    const ox = obj.x, oy = obj.y, step = it ? 4 : 2; let moved = false;
    const sel = it ? `.seat-it[data-i="${CSS.escape(it.id)}"]` : `.seat-tb[data-t="${CSS.escape(t.id)}"], .seat-s[data-k^="${CSS.escape(t.id)}."]`;
    run(ev => { if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return; moved = true;
      obj.x = Math.round((ox + (ev.clientX - sx) / V.ux * f) * step) / step; obj.y = Math.round((oy + (ev.clientY - sy) / V.uy * f) * step) / step;
      // move what is drawn without a full redraw (the room's size on screen stays as it was until the drop)
      const ddx = (obj.x - ox) * V.ux * f, ddy = (obj.y - oy) * V.uy * f;
      $$(sel, stage).forEach(el => { el.style.transform = `translate(${ddx}px,${ddy}px) ${el.dataset.tf || ''}`; }); },
      ev => { if (moved){ if (it && !(ev && ev.altKey)) seatSnapWall(room, it); saveSoon(); } seatDrawStage(); seatDrawSide(); });
    seatDrawStage(); seatDrawSide(); stage.setPointerCapture(e.pointerId); return;
  }
  const sh = seatShown(c); if (!sh || sh.ch.src === 'import') return;
  const src = e.target.closest('.seat-s[data-n], .seat-chip'); if (!src) { if (e.target.closest('.seat-s')){ SEAT.selK = ''; seatDrawStage(); seatDrawSide(); } else if (e.currentTarget === stage) seatPan(e); return; }
  const name = src.dataset.n, fromK = src.classList.contains('seat-s') ? src.dataset.k : '', sx = e.clientX, sy = e.clientY, host = e.currentTarget;
  let ghost = null; host.setPointerCapture(e.pointerId);
  const mv = ev => { if (!ghost){ if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return; ghost = document.createElement('div'); ghost.className = 'seat-ghost'; ghost.textContent = name; document.body.appendChild(ghost); src.classList.add('dragging'); }
    ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px';
    $$('.seat-s.drop').forEach(x => x.classList.remove('drop')); const over = document.elementFromPoint(ev.clientX, ev.clientY), tgt = over && over.closest('.seat-s'); if (tgt && tgt !== src) tgt.classList.add('drop'); };
  const up = ev => { host.removeEventListener('pointermove', mv); host.removeEventListener('pointerup', up); host.removeEventListener('pointercancel', up);
    $$('.seat-s.drop').forEach(x => x.classList.remove('drop'));
    if (!ghost){ if (fromK){ if (SEAT.selK === fromK) seatNameEdit(fromK); else { SEAT.selK = fromK; S.ui.seatTab = 'chart'; seatDrawStage(); seatDrawSide(); } } return; }
    ghost.remove(); src.classList.remove('dragging');
    const over = document.elementFromPoint(ev.clientX, ev.clientY), tgt = over && over.closest('.seat-s'), toTray = over && over.closest('#seat-tray');
    if (tgt && tgt.dataset.k !== fromK) seatMove(c, sh, name, fromK, tgt.dataset.k);
    else if (toTray && fromK) seatMove(c, sh, name, fromK, ''); };
  host.addEventListener('pointermove', mv); host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
}
// Move a name to a seat (swapping with whoever sits there) or off the chart. A saved chart is changed in place.
function seatMove(c, sh, name, fromK, toK){
  const ch = sh.ch, seats = ch.seats; SEAT.undo.push({id:ch.id, kind:sh.kind, seats:Object.assign({}, seats)}); if (SEAT.undo.length > 40) SEAT.undo.shift();
  const other = toK ? seats[toK] : ''; if (fromK) delete seats[fromK]; else Object.keys(seats).forEach(k => { if (seatNorm(seats[k]) === seatNorm(name)) delete seats[k]; });
  if (toK){ seats[toK] = name; if (other && fromK) seats[fromK] = other; }
  // a moved student loses a lock on the old seat
  const lk = c.rules.lock; [name, other].forEach(n => { if (n && lk[seatNorm(n)] && lk[seatNorm(n)] !== Object.keys(seats).find(k => seats[k] === n)) delete lk[seatNorm(n)]; });
  seatRepair(c, ch); SEAT.selK = toK; saveSoon(); seatRender(); seatSay(other && toK ? `Swapped ${name} and ${other}` : toK ? `Moved ${name}` : `${name} has no seat`);
}
// A saved chart's partner lists follow its seats
function seatRepair(c, ch){ if (!ch || ch.src === 'import' || ch === c.draft) return; const room = seatRoomOfChart(c, ch); if (!room) return; Object.assign(ch, seatPairsOf(seatModel(room), ch.seats)); }
// Edit room: deleting a table or a part can be undone (Ctrl+Z)
function seatRoomSnap(room){ SEAT.rundo = SEAT.rundo || []; SEAT.rundo.push({id:room.id, tables:JSON.parse(JSON.stringify(room.tables || [])), items:room.items ? JSON.parse(JSON.stringify(room.items)) : null}); if (SEAT.rundo.length > 40) SEAT.rundo.shift(); }
function seatRoomUndo(){
  const u = (SEAT.rundo || []).pop(); if (!u) return; const room = seatData().rooms.find(r => r.id === u.id); if (!room) return;
  room.tables = u.tables; if (u.items) room.items = u.items; else delete room.items; SEAT.selT = ''; SEAT.selI = ''; saveSoon(); seatRender(); seatSay('Undone');
}
function seatUndo(){
  const ro = seatRoster(), c = ro ? seatCls(ro.id) : null; const u = SEAT.undo.pop(); if (!c || !u) return;
  const ch = u.kind === 'draft' ? c.draft : c.charts.find(x => x.id === u.id); if (!ch){ return; }
  ch.seats = u.seats; seatRepair(c, ch); saveSoon(); seatRender(); seatSay('Undone');
}

/* --- keyboard and form controls --- */
// Escape leaves the projector, then Edit room, then the seating charts (heard last, so open menus and boxes close first)
function seatEsc(e){
  if (!SEAT.open || e.key !== 'Escape' || e.defaultPrevented || $('#modal-root').innerHTML.trim()) return;
  e.preventDefault(); e.stopPropagation(); if (SEAT.proj) ACT['seat-proj'](); else if (SEAT.edit) ACT['seat-edit'](); else seatClose();
}
function seatKey(e){
  if (!SEAT.open) return; const mr = $('#modal-root'); if (mr && (mr.contains(e.target) || mr.innerHTML.trim()) && e.key !== 'Escape') return;
  if (e.target !== document.body && e.target !== document.documentElement && !(e.target.closest && e.target.closest('#seat-root'))) return;
  const t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  if (e.key === 'Escape'){ // an open menu closes first; anything else is handled by seatEsc, after the name box has had it
    const m = $$('#seat-root details.menu[open]'); if (m.length){ e.preventDefault(); m.forEach(d => { d.open = false; const s = $('summary', d); if (s) s.focus(); }); } return; }
  if (typing) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey){ e.preventDefault(); e.stopPropagation(); if (SEAT.edit) seatRoomUndo(); else seatUndo(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (SEAT.edit && (SEAT.selT || SEAT.selI) && /^Arrow/.test(e.key)){ const room = seatRoom(seatCls()); if (!room) return; if (SEAT.selI) seatItemsMat(room); const tb = seatSelObj(room); if (!tb) return; e.preventDefault();
    const f = S.ui.seatFlip ? -1 : 1, d = (SEAT.selI ? 0.25 : 0.5) * f * (e.shiftKey ? 4 : 1); if (e.key === 'ArrowLeft') tb.x -= d; if (e.key === 'ArrowRight') tb.x += d; if (e.key === 'ArrowUp') tb.y -= d; if (e.key === 'ArrowDown') tb.y += d; saveSoon(); seatDrawStage(); return; }
  if (SEAT.edit && (SEAT.selT || SEAT.selI) && (e.key === 'Delete' || e.key === 'Backspace')){ e.preventDefault(); ACT[SEAT.selI ? 'seat-idel' : 'seat-tdel'](); return; }
  if (!SEAT.edit && SEAT.selK && (e.key === 'Delete' || e.key === 'Backspace')){ const c = seatCls(), sh = c && seatShown(c), n = sh && sh.ch.src !== 'import' && (sh.ch.seats || {})[SEAT.selK];
    if (n){ e.preventDefault(); const k = SEAT.selK; seatMove(c, sh, n, k, ''); SEAT.selK = ''; seatDrawStage(); seatDrawSide(); toast(`${seatShow(c, n)} is off the chart. Ctrl+Z puts them back.`); } return; }
  if (!SEAT.edit && e.key.toLowerCase() === 'n' && $('[data-act="seat-new"]')){ e.preventDefault(); ACT['seat-new'](); return; }
  if (!SEAT.edit && e.key === 'F2' && t.classList && t.classList.contains('seat-s') && t.dataset.n){ e.preventDefault(); seatNameEdit(t.dataset.k); return; }
  if (!SEAT.edit && (e.key === 'Enter' || e.key === ' ') && t.classList && t.classList.contains('seat-s')){ e.preventDefault(); if (SEAT.selK === t.dataset.k && t.dataset.n){ seatNameEdit(t.dataset.k); return; } SEAT.selK = t.dataset.k; seatDrawStage(); seatDrawSide(); const el = $(`.seat-s[data-k="${CSS.escape(t.dataset.k)}"]`); if (el) el.focus(); }
}
function seatChange(e){
  const t = e.target, ro = seatRoster(), c = ro ? seatCls(ro.id) : null;
  if (t.id === 'seat-cls'){ S.ui.seatCls = t.value; SEAT.viewId = ''; SEAT.selK = ''; SEAT.undo = []; saveSoon(); seatRender(); return; }
  if (t.id === 'seat-room'){ if (t.value === '+'){ seatTplDialog('pods').then(r => { if (r && c){ c.room = r.id; SEAT.edit = true; } seatRender(); }); return; }
    if (c){ c.room = t.value; } S.ui.seatRoom = t.value; SEAT.selT = ''; saveSoon(); seatRender(); return; }
  if (t.id === 'seat-grid'){ const room = seatRoom(c); if (room){ if (t.checked) delete room.grid; else room.grid = false; saveSoon(); seatDrawStage(); } return; }
  if (!c) return;
  if (t.id === 'seat-shown'){ const sh = seatShown(c), n = sh && (sh.ch.seats || {})[SEAT.selK]; if (n){ seatSetShow(c, n, t.value); saveSoon(); seatDrawStage(); seatDrawSide(); } return; }
  if (t.dataset.seatUse){ const x = c.charts.find(y => y.id === t.dataset.seatUse); if (x){ x.use = t.checked; saveSoon(); seatDrawSide(); } return; }
  if (t.name === 'seat-ex'){ c.opts.extra = t.value; if (t.value === 'fixed' && !c.opts.extraAt){ const b = seatBase(c), M = b && seatModel(b); if (M && M.tables.length) c.opts.extraAt = M.tables[M.tables.length - 1].id; } saveSoon(); seatRender(); return; }
  if (t.id === 'seat-exat'){ c.opts.extraAt = t.value; saveSoon(); seatRender(); return; }
  if (t.id === 'seat-exn'){ c.opts.extraN = +t.value; saveSoon(); seatRender(); return; }
  if (t.id === 'seat-look'){ c.opts.look = +t.value; saveSoon(); return; }
  if (t.id === 'seat-emptyo'){ c.opts.empty = t.value; saveSoon(); return; }
  if (t.id === 'seat-move'){ c.opts.move = t.checked; saveSoon(); return; }
  if (t.id === 'seat-minn'){ c.opts.minN = +t.value || 0; if (!c.opts.minN) delete c.opts.minN; saveSoon(); seatDrawSide(); return; }
  if (t.id === 'seat-mix'){ c.opts.mix = t.checked; saveSoon(); return; }
  if (t.classList.contains('seat-addn') && t.value){ const L = c.rules[t.dataset.k]; if (!L.some(x => seatNorm(x) === seatNorm(t.value))) L.push(t.value); saveSoon(); seatRender(); return; }
  if (t.classList.contains('seat-gadd') && t.value){ const g = c.rules.groups.find(x => x.id === t.dataset.g); if (g && !g.names.some(x => seatNorm(x) === seatNorm(t.value))){
      const other = c.rules.groups.find(x => x.k !== g.k && x.names.some(y => seatNorm(y) === seatNorm(t.value)) && x.names.some(y => g.names.some(z => seatNorm(z) === seatNorm(y))));
      if (other){ toast(`${t.value} is in a ${other.k === 'apart' ? 'keep-apart' : 'sit-together'} group with someone here. Remove them there first.`, 'error'); seatDrawSide(); return; }
      g.names.push(t.value); saveSoon(); seatRender(); const sel = $(`.seat-gadd[data-g="${CSS.escape(g.id)}"]`); if (sel) sel.focus(); } return; }
  if (t.classList.contains('seat-gnear')){ const g = c.rules.groups.find(x => x.id === t.dataset.g); if (g){ g.near = t.checked; saveSoon(); seatRender(); } return; }
  if (t.id === 'seat-tog-w' && t.value){ const sh = seatShown(c), n = sh && sh.ch.seats[SEAT.selK]; if (n) seatAddPair(c, 'together', n, t.value); return; }
  if (t.id === 'seat-apart-w' && t.value){ const sh = seatShown(c), n = sh && sh.ch.seats[SEAT.selK]; if (n) seatAddPair(c, 'apart', n, t.value); return; }
}
function seatInput(e){ const t = e.target;
  if (t.id === 'seat-find'){ SEAT.find = t.value; seatFindApply(); return; }
  if (t.id === 'seat-tlab'){ const room = seatRoom(seatCls()), tb = room && room.tables.find(x => x.id === SEAT.selT); if (tb){ tb.label = t.value.trim(); if (!tb.label) delete tb.label; saveSoon(); seatDrawStage(); } return; }
  if (t.id === 'seat-ilab'){ const room = seatRoom(seatCls()); if (!room) return; seatItemsMat(room); const it = seatSelObj(room); if (it && SEAT.selI){ it.label = t.value.trim(); if (!it.label) delete it.label; saveSoon(); seatDrawStage(); } return; }
  if (t.id === 'seat-tang'){ const room = seatRoom(seatCls()); if (room && SEAT.selI) seatItemsMat(room); const tb = room && seatSelObj(room), v = parseFloat(t.value); if (tb && isFinite(v)){ tb.ang = ((v % 360) + 360) % 360; saveSoon(); seatDrawStage(); } return; }
  if (t.id === 'seat-rname'){ const room = seatRoom(seatCls()); if (room){ room.name = t.value.trim() || 'My room'; saveSoon(); const o = $(`#seat-room option[value="${CSS.escape(room.id)}"]`); if (o) o.textContent = room.name; } } }
function seatAddPair(c, k, a, b){
  if (!a || !b || seatNorm(a) === seatNorm(b)){ toast('Pick two different students', 'error'); return; }
  const other = k === 'apart' ? 'together' : 'apart', clash = c.rules.groups.find(g => g.k === other && [a, b].every(n => g.names.some(x => seatNorm(x) === seatNorm(n))));
  if (clash){ toast(`${a} and ${b} are already in a ${other === 'apart' ? 'keep-apart' : 'sit-together'} group. Remove one of them there first.`, 'error'); return; }
  if (!seatFindGroup(c.rules, k, [a, b])) c.rules.groups.push({id:uid(), k, names:[a, b], near:true});
  saveSoon(); seatRender(); toast(k === 'apart' ? `${a} and ${b} will be kept apart` : `${a} and ${b} will sit together`, 'success');
}

/* --- actions --- */
Object.assign(ACT, {
  seating:() => seatOpen(),
  'seat-close':() => seatClose(),
  'seat-tab':b => { S.ui.seatTab = b.dataset.k; saveSoon(); seatDrawSide(); },
  'seat-tpl':async b => { const r = await seatTplDialog(b.dataset.k); if (r){ const c = seatCls(); if (c) c.room = r.id; S.ui.seatRoom = r.id; saveSoon(); } seatRender(); },
  'seat-tpl-over':async () => { const room = seatRoom(seatCls()); if (!room) return; if (room.tables.length && !await confirmBox('Start this room over?', 'Its tables are replaced by the layout you pick. Charts already saved keep their names but may lose seats that no longer exist.', 'Choose a layout')) return; await seatTplDialog('pods', room); SEAT.selT = ''; seatRender(); },
  'seat-edit':() => { SEAT.edit = !SEAT.edit; SEAT.selT = ''; SEAT.selI = ''; SEAT.selK = ''; if (!SEAT.edit) saveSoon(); seatRender(); },
  'seat-names':b => { S.ui.seatNames = b.dataset.k; saveSoon(); seatDrawVbar(); seatDrawStage(); },
  'seat-zoom':b => { const d = +b.dataset.d; seatZoomTo(d ? (SEAT.zoom || 1) * (d > 0 ? 1.25 : 0.8) : 1); },
  'seat-flip':() => { S.ui.seatFlip = !S.ui.seatFlip; saveSoon(); seatRender(); },
  'seat-proj':() => { SEAT.proj = !SEAT.proj; const el = $('#seat-root .seat');
    if (SEAT.proj){ SEAT.edit = false; if (el && el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().catch(() => {}); }
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    seatRender(); },
  'seat-new':() => {
    const ro = seatRoster(), c = ro ? seatCls(ro.id) : null, base = seatBase(c); if (!c || !base) return;
    const n = seatStudents(c, ro).length; if (!n){ toast('This class has no names yet. Add them in Classes.', 'error'); return; }
    const Nb = seatModel(base).N; if (!Nb){ toast('This room has no seats yet. Edit the room first.', 'error'); return; }
    if (c.draft) { SEAT.undo.push({id:'', kind:'draft', seats:Object.assign({}, c.draft.seats)}); }
    const mode = c.opts.extra || 'auto', extra = mode === 'fixed' ? seatFixedExtra(c, base) : mode === 'auto' && n > Nb ? seatPickExtra(c, ro, base, n - Nb) : {};
    const room = seatEff(base, extra);
    c.room = base.id; c.draft = {id:uid(), room:base.id, extra, seats:seatSolve(c, ro, room), at:seatToday(), src:'made'};
    SEAT.viewId = ''; SEAT.selK = ''; S.ui.seatTab = 'chart'; saveSoon(); seatRender(); seatSay('New chart made');
  },
  'seat-use':async () => {
    const ro = seatRoster(), c = ro ? seatCls(ro.id) : null; if (!c || !c.draft) return;
    const r = await modal({title:'Use this chart', body:`<div class="grid gap-3">${F('Starting', `<input type="date" class="inp" id="seat-ud" value="${seatToday()}" style="width:auto">`)}${F('Name (optional)', '<input class="inp" id="seat-ul" placeholder="e.g. Unit 4: Forces">')}<p class="help m-0">It joins Past charts, so the next chart keeps these partners apart.</p></div>`,
      actions:[{label:'Cancel', value:null}, {label:'Use this chart', kind:'primary', run:root => ({at:$('#seat-ud', root).value || seatToday(), label:$('#seat-ul', root).value.trim()})}]});
    if (!r) return;
    const room = seatRoomOfChart(c, c.draft), ch = Object.assign({}, c.draft, {at:r.at, label:r.label, use:true}, seatPairsOf(seatModel(room), c.draft.seats));
    c.charts.push(ch); delete c.draft; SEAT.undo = []; saveSoon(); seatRender(); toast('Chart saved. It is now the one in use.', 'success');
  },
  'seat-extra-auto':() => { const c = seatCls(); if (!c) return; c.opts.extra = 'auto'; ACT['seat-new'](); },
  'seat-drop':() => { const c = seatCls(); if (!c) return; delete c.draft; SEAT.undo = []; saveSoon(); seatRender(); },
  'seat-view':b => { SEAT.viewId = b.dataset.id || ''; SEAT.selK = ''; S.ui.seatTab = SEAT.viewId ? S.ui.seatTab : 'chart'; seatRender(); },
  'seat-del':async b => { const c = seatCls(); if (!c) return; const x = c.charts.find(y => y.id === b.dataset.id); if (!x) return;
    if (!await confirmBox('Delete this chart?', `“${x.label || seatFmt(x.at)}” is removed, and new charts stop avoiding its partners.`, 'Delete', true)) return;
    c.charts = c.charts.filter(y => y !== x); if (SEAT.viewId === x.id) SEAT.viewId = ''; saveSoon(); seatRender(); },
  'seat-ropen':b => { SEAT.ruleOpen = SEAT.ruleOpen === b.dataset.r ? '' : b.dataset.r; seatDrawSide(); },
  'seat-radd':b => { SEAT.ruleOpen = b.dataset.k; S.ui.seatTab = 'rules'; seatDrawSide(); const sel = $(`.seat-addn[data-k="${CSS.escape(b.dataset.k)}"]`); if (sel){ sel.scrollIntoView({block:'nearest'}); sel.focus(); } },
  'seat-rclear':b => { const c = seatCls(); if (!c) return; c.rules[b.dataset.k] = []; SEAT.ruleOpen = ''; saveSoon(); seatRender(); },
  'seat-gnew':b => { const c = seatCls(); if (!c) return; const g = {id:uid(), k:b.dataset.k, names:[], near:true}; c.rules.groups.push(g); SEAT.ruleOpen = g.id; S.ui.seatTab = 'rules'; saveSoon(); seatDrawSide();
    const sel = $(`.seat-gadd[data-g="${CSS.escape(g.id)}"]`); if (sel){ sel.scrollIntoView({block:'nearest'}); sel.focus(); } },
  'seat-gdel':b => { const c = seatCls(); if (!c) return; c.rules.groups = c.rules.groups.filter(g => g.id !== b.dataset.g); saveSoon(); seatRender(); },
  'seat-grm':b => { const c = seatCls(), g = c && c.rules.groups.find(x => x.id === b.dataset.g); if (!g) return; g.names.splice(+b.dataset.i, 1); saveSoon(); seatRender(); },
  'seat-rm':b => { const c = seatCls(); if (!c) return; c.rules[b.dataset.k].splice(+b.dataset.i, 1); saveSoon(); seatRender(); },
  'seat-rmn':b => { const c = seatCls(); if (!c) return; c.rules[b.dataset.k].splice(+b.dataset.i, 1); saveSoon(); seatRender(); },
  'seat-shown-reset':() => { const c = seatCls(), sh = c && seatShown(c), n = sh && (sh.ch.seats || {})[SEAT.selK]; if (!n) return; seatSetShow(c, n, ''); saveSoon(); seatDrawStage(); seatDrawSide(); },
  'seat-lock':() => { const c = seatCls(), sh = seatShown(c), n = sh && sh.ch.seats[SEAT.selK]; if (!n) return; const k = seatNorm(n);
    if (c.rules.lock[k] === SEAT.selK) delete c.rules.lock[k]; else c.rules.lock[k] = SEAT.selK; saveSoon(); seatRender(); },
  'seat-unlock-all':() => { const c = seatCls(); if (!c) return; c.rules.lock = {}; saveSoon(); seatRender(); },
  'seat-skipme':() => { const c = seatCls(), sh = seatShown(c), n = sh && sh.ch.seats[SEAT.selK]; if (!n) return; if (!c.rules.skip.some(x => seatNorm(x) === seatNorm(n))) c.rules.skip.push(n); saveSoon(); seatRender(); seatSay(`${seatShow(c, n)} won’t get a seat on new charts. Undo it under Rules.`); },
  'seat-front':() => { const c = seatCls(), sh = seatShown(c), n = sh && sh.ch.seats[SEAT.selK]; if (!n) return; const i = c.rules.front.findIndex(x => seatNorm(x) === seatNorm(n));
    if (i >= 0) c.rules.front.splice(i, 1); else c.rules.front.push(n); saveSoon(); seatRender(); },
  'seat-tags':() => seatTagsDialog(),
  'seat-history':() => seatHistoryDialog(),
  'seat-import':() => seatImportDialog(),
  'seat-print':() => seatPrintDialog(),
  'seat-csv':() => { const ro = seatRoster(), c = ro ? seatCls(ro.id) : null, sh = seatShown(c); if (!sh) return; const room = seatRoom(c), M = seatModel(room);
    const q = v => /[",\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
    const rows = [['Table', 'Seat', 'Name']].concat(M.seats.map(s => [M.tno[s.t], +s.k.split('.')[1] + 1, sh.ch.seats[s.k] || ''])).map(r => r.map(q).join(','));
    download(`${(ro.name || 'Class').replace(/[\\/:*?"<>|]+/g, '')} seating chart ${sh.ch.at || seatToday()}.csv`, rows.join('\n'), 'text/csv'); },
  // room editing
  'seat-addt':b => { const room = seatRoom(seatCls()); if (!room) return; const M = seatModel(room), n = +b.dataset.n;
    const t = {id:'t' + Math.random().toString(36).slice(2, 8), x:M.tables.length ? M.box[0] : 0, y:M.tables.length ? M.box[3] + 1 : 0, n, shape:b.dataset.s, rot:0};
    const [tw, th] = seatTW(t), sp = seatFreeSpot(room, tw, th); if (sp) Object.assign(t, sp);
    room.tables.push(t); SEAT.selT = t.id; saveSoon(); seatRender(); },
  'seat-tn':b => { const room = seatRoom(seatCls()), t = room && room.tables.find(x => x.id === SEAT.selT); if (!t) return; t.n = Math.max(1, Math.min(10, t.n + +b.dataset.d)); if (t.n < 2 && t.shape !== 'line') t.shape = 'line'; saveSoon(); seatRender(); },
  'seat-tshape':b => { const room = seatRoom(seatCls()), t = room && room.tables.find(x => x.id === SEAT.selT); if (!t) return;
    // keep the table's middle where it was when its shape changes
    const [w0, h0] = seatTW(t); t.shape = b.dataset.s || (t.shape === 'block' ? 'line' : 'block'); const [w1, h1] = seatTW(t); t.x += (w0 - w1) / 2; t.y += (h0 - h1) / 2; saveSoon(); seatRender(); },
  'seat-tcol':b => { const room = seatRoom(seatCls()); if (!room) return; room.tcolor = b.dataset.c || ''; if (!room.tcolor) delete room.tcolor; saveSoon(); seatRender(); },
  'seat-icol':b => { const room = seatRoom(seatCls()); if (!room) return; seatItemsMat(room); const it = seatSelObj(room); if (!it || SEAT.selT) return; it.color = b.dataset.c || ''; if (!it.color) delete it.color; saveSoon(); seatRender(); },
  'seat-walls':() => { const room = seatRoom(seatCls()); if (!room) return; const L = seatItemsMat(room), M = seatModel(room), bx = seatTablesBox(M.tables);
    L.filter(i => !SEAT_SNAP[i.k] && i.k !== 'walls').forEach(i => { const b = seatRBox(i.x, i.y, i.w, i.h, i.ang); bx[0] = Math.min(bx[0], b[0]); bx[1] = Math.min(bx[1], b[1]); bx[2] = Math.max(bx[2], b[2]); bx[3] = Math.max(bx[3], b[3]); });
    L.push({id:'i' + Math.random().toString(36).slice(2, 8), k:'walls', x:Math.floor(bx[0] - 2), y:Math.floor(bx[1] - 2.5), w:Math.ceil(bx[2] - bx[0] + 4), h:Math.ceil(bx[3] - bx[1] + 4.5), ang:0});
    L.filter(i => SEAT_SNAP[i.k]).forEach(i => seatSnapWall(room, i, true)); saveSoon(); seatRender(); },
  'seat-rsz':b => { const room = seatRoom(seatCls()); if (!room) return; const W = seatItemsMat(room).find(i => i.k === 'walls'); if (!W) return; const k = b.dataset.k;
    W[k] = Math.max(4, W[k] + +b.dataset.d); saveSoon(); seatRender(); },
  'seat-tturn':b => { const room = seatRoom(seatCls()); if (!room) return; if (SEAT.selI) seatItemsMat(room); const t = seatSelObj(room); if (!t) return; const d = +b.dataset.d, a = ((+t.ang || 0) % 360 + 360) % 360;
    t.ang = d ? ((a + d) % 360 + 360) % 360 : Math.round(a / 90) * 90 % 360; saveSoon(); seatRender(); },
  'seat-addi':b => { const room = seatRoom(seatCls()); if (!room) return; const L = seatItemsMat(room), d = SEAT_ITEM[b.dataset.k], M = seatModel(room), [x0, y0, x1, y1] = seatTablesBox(M.tables);
    const k = b.dataset.k, it = {id:'i' + Math.random().toString(36).slice(2, 8), k, w:d.w, h:d.h, ang:0};
    if (k === 'walls'){ const bx = M.box; Object.assign(it, {x:bx[0] - 1, y:bx[1] - 1, w:Math.max(4, bx[2] - bx[0] + 2), h:Math.max(4, bx[3] - bx[1] + 2)}); }
    else if (k === 'board' || k === 'screen'){ it.x = (x0 + x1) / 2 - d.w / 2; it.y = M.box[1] - 1.2; }
    else if (k === 'door' || k === 'window'){ it.x = k === 'door' ? x1 + 1.5 : (x0 + x1) / 2 - d.w / 2; it.y = k === 'door' ? y1 - d.w : y1 + 1.5; if (k === 'door') it.ang = 90; }
    else { it.x = x1 + 1.5; it.y = y0; const hit = y => L.some(o => o.k !== 'walls' && o.k !== 'board' && o.x < it.x + it.w && o.x + o.w > it.x && o.y < y + it.h && o.y + o.h > y); while (hit(it.y) && it.y < y1 + 20) it.y += 0.5; }
    if (k !== 'walls'){ if (SEAT_SNAP[k]) seatSnapWall(room, it, true); else { const sp = seatFreeSpot(room, it.w, it.h); if (sp) Object.assign(it, sp); } }
    L.push(it); SEAT.selI = it.id; SEAT.selT = ''; saveSoon(); seatRender(); },
  'seat-isz':b => { const room = seatRoom(seatCls()); if (!room) return; seatItemsMat(room); const it = seatSelObj(room); if (!it || SEAT.selT) return; const k = b.dataset.k;
    it[k] = Math.max(k === 'w' ? 0.5 : 0.2, Math.round((it[k] + +b.dataset.d) * 4) / 4); saveSoon(); seatRender(); },
  'seat-idup':() => { const room = seatRoom(seatCls()); if (!room) return; const L = seatItemsMat(room), it = L.find(x => x.id === SEAT.selI); if (!it) return; const n = Object.assign({}, it, {id:'i' + Math.random().toString(36).slice(2, 8), x:it.x + 1, y:it.y + 1}); L.push(n); SEAT.selI = n.id; saveSoon(); seatRender(); },
  'seat-idel':() => { const room = seatRoom(seatCls()); if (!room) return; seatRoomSnap(room); toast('Deleted. Ctrl+Z brings it back.'); room.items = seatItemsMat(room).filter(x => x.id !== SEAT.selI); SEAT.selI = ''; saveSoon(); seatRender(); },
  'seat-tdup':() => { const room = seatRoom(seatCls()), t = room && room.tables.find(x => x.id === SEAT.selT); if (!t) return; const [w] = seatTW(t), n = Object.assign({}, t, {id:'t' + Math.random().toString(36).slice(2, 8), x:t.x + w + 1}); room.tables.push(n); SEAT.selT = n.id; saveSoon(); seatRender(); },
  'seat-tdel':() => { const room = seatRoom(seatCls()); if (!room) return; seatRoomSnap(room); toast('Table deleted. Ctrl+Z brings it back.'); room.tables = room.tables.filter(x => x.id !== SEAT.selT); SEAT.selT = ''; saveSoon(); seatRender(); },
  'seat-room-copy':() => { const room = seatRoom(seatCls()); if (!room) return; const r = {id:uid(), name:room.name + ' (copy)', tables:clone(room.tables)}; if (Array.isArray(room.items)) r.items = clone(room.items); seatData().rooms.push(r); const c = seatCls(); if (c) c.room = r.id; saveSoon(); seatRender(); toast('Room copied. Changes now go to the copy.', 'success'); },
  'seat-room-del':async () => { const d = seatData(), room = seatRoom(seatCls()); if (!room || d.rooms.length < 2) return;
    if (!await confirmBox('Delete this room?', `“${room.name}” is removed. Classes that used it switch to another room. Past charts stay in each class’s history.`, 'Delete', true)) return;
    d.rooms = d.rooms.filter(r => r !== room); Object.values(d.cls).forEach(c => { if (c.room === room.id) c.room = d.rooms[0].id; }); SEAT.edit = false; saveSoon(); seatRender(); },
});

/* --- groups to mix --- */
async function seatTagsDialog(){
  const ro = seatRoster(), c = ro ? seatCls(ro.id) : null; if (!c) return;
  const names = seatNames(ro);
  const r = await modal({title:'Groups to mix', wide:true, body:`<p class="help">Type a short group for any student, such as a level (1, 2, 3), a language, or A and B. With “Spread each group across the tables” on, new charts avoid putting two students of the same group at one table. Leave a box empty for no group.</p>
    <div class="seat-tagg">${names.map(n => `<label class="seat-tagr"><span>${esc(n)}</span><input class="inp" data-n="${esc(n)}" value="${esc(c.rules.tags[seatNorm(n)] || '')}" maxlength="20"></label>`).join('')}</div>`,
    actions:[{label:'Cancel', value:null}, {label:'Save groups', kind:'primary', run:root => { const o = {}; $$('input[data-n]', root).forEach(i => { const v = i.value.trim(); if (v) o[seatNorm(i.dataset.n)] = v; }); return o; }}]});
  if (!r) return; c.rules.tags = r; if (Object.keys(r).length) c.opts.mix = true; saveSoon(); seatRender();
}
/* --- who has sat with whom --- */
function seatHistoryDialog(){
  const ro = seatRoster(), c = ro ? seatCls(ro.id) : null; if (!c) return;
  const names = seatStudents(c, ro), H = seatHist(Object.assign({}, c, {opts:Object.assign({}, c.opts, {look:0})}), '');
  const rows = names.map(n => { const k = seatNorm(n), with_ = [], never = [];
    names.forEach(m => { if (m === n) return; const h = H.get(seatPK(n, m)); if (h && h.n) with_.push([m, h.n]); else never.push(m); });
    with_.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); return {n, with_, never}; });
  const charts = seatUsed(c).length;
  modal({title:`Who has sat with whom: ${ro.name}`, wide:true, body:`<p class="help">From ${charts} chart${charts === 1 ? '' : 's'} that count. Partners are students at the same table.</p>
    <table class="seat-ht"><thead><tr><th>Student</th><th>Partners so far</th><th>Never partners</th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(r.n)}</b></td><td>${r.with_.map(([m, k]) => `${esc(m)}${k > 1 ? ` <b>×${k}</b>` : ''}`).join(', ') || '<span class="help">None</span>'}</td><td class="help">${r.never.length}</td></tr>`).join('')}</tbody></table>`,
    actions:[{label:'Close', kind:'primary', value:null}]});
}

/* ---------- Importing past charts ----------
   A file becomes one or more grids of cells: a spreadsheet sheet, a PDF page, the tables of a Word file, or pasted
   cells. A grid is then read either as a map (names where students sat; touching names are table partners) or as a
   list (a table or group label, then its students). Names are matched to the class list by plain rules. */
function seatGridText(text){
  const t = String(text || '').replace(/^﻿/, ''), first = t.split(/\r?\n/).find(l => l.trim()) || '';
  const delim = (first.match(/\t/g) || []).length ? '\t' : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++){ const ch = t[i];
    if (q){ if (ch === '"'){ if (t[i + 1] === '"'){ cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"' && !cell) q = true;
    else if (ch === delim){ row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r'){ if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch; }
  if (cell !== '' || row.length){ row.push(cell); rows.push(row); }
  // a list typed without a separator ("Table 1: Ava, Ben") stays one cell; split it into label and names
  return rows.map(r => r.map(x => String(x).trim()));
}
async function seatXlsx(buf){
  const z = await unzip(buf), wbx = await z.text('xl/workbook.xml'); if (!wbx) throw new Error('This is not a spreadsheet file.');
  const wb = xmlDoc(wbx), rels = await readRels(z, 'xl/workbook.xml'), ssx = await z.text('xl/sharedStrings.xml'), ss = [];
  if (ssx) desc(xmlDoc(ssx), 'si').forEach(si => ss.push(desc(si, 't').map(t => t.textContent).join('')));
  const out = [];
  for (const sh of desc(wb, 'sheet')){
    const rel = rels[attrNS(sh, 'id')]; if (!rel) continue; const x = await z.text(rel.target); if (!x) continue;
    const g = [];
    desc(xmlDoc(x), 'c').forEach(cEl => { const ref = cEl.getAttribute('r') || '', m = ref.match(/^([A-Z]+)(\d+)$/); if (!m) return;
      const col = [...m[1]].reduce((s, ch) => s * 26 + ch.charCodeAt(0) - 64, 0) - 1, row = +m[2] - 1, ty = cEl.getAttribute('t'), v = desc(cEl, 'v')[0];
      let s = ty === 's' ? ss[+(v && v.textContent)] : ty === 'inlineStr' ? desc(cEl, 't').map(t => t.textContent).join('') : v ? v.textContent : '';
      s = String(s || '').trim(); if (!s || row > 400 || col > 100) return; (g[row] = g[row] || [])[col] = s; });
    for (let i = 0; i < g.length; i++) g[i] = Array.from({length:(g[i] || []).length}, (_, j) => (g[i] || [])[j] || '');
    if (g.some(r => r.some(v => /[a-z]/i.test(v)))) out.push({label:sh.getAttribute('name') || 'Sheet', grid:g});
  }
  return out;
}
async function seatDocx(buf){
  const z = await unzip(buf), x = await z.text('word/document.xml'); if (!x) throw new Error('This is not a Word file.');
  const g = [];
  desc(xmlDoc(x), 'tbl').forEach(tb => { if (tb.parentNode && tb.parentNode.closest && tb.parentNode.closest('tbl')) return; if (g.length) g.push([]);
    kids(tb, 'tr').forEach(tr => g.push(kids(tr, 'tc').map(tc => kids(tc, 'p').map(p => desc(p, 't').map(t => t.textContent).join('')).filter(s => s.trim()).join('\n').trim()))); });
  if (!g.length) throw new Error('No table found in this Word file. Save the chart as a PDF and import that.');
  return [{label:'Word file', grid:g}];
}
// A PDF page's words placed on a grid by where they sit on the page
async function seatPdf(buf){
  if (!pdfjsP) pdfjsP = import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs'; return m; });
  let lib; try { lib = await pdfjsP; } catch { pdfjsP = null; throw new Error('Could not load the PDF reader. Open EZA Physics from its web address, or copy the names from the PDF and paste them.'); }
  const pdf = await lib.getDocument({data:new Uint8Array(buf)}).promise, out = [];
  for (let i = 1; i <= pdf.numPages; i++){
    const tc = await (await pdf.getPage(i)).getTextContent(), its = [];
    tc.items.forEach(it => { const s = String(it.str || '').trim(); if (!s) return; its.push({s, x:it.transform[4], y:it.transform[5], w:it.width || s.length * 5, h:Math.abs(it.transform[3]) || 10}); });
    if (!its.length) continue;
    out.push({label:`Page ${i}`, grid:seatPlace(its)});
  }
  if (!out.length) throw new Error('This PDF has no text to read (it may be a scanned picture). Type the names into a spreadsheet, or paste them.');
  return out;
}
function seatPlace(its){
  // words on one line that touch become one name
  its.sort((a, b) => b.y - a.y || a.x - b.x); const words = [];
  its.forEach(it => { const w = words.find(o => Math.abs(o.y - it.y) < it.h * 0.4 && it.x - (o.x + o.w) < it.h * 0.6 && it.x >= o.x); if (w){ w.s += ' ' + it.s; w.w = it.x + it.w - w.x; } else words.push(Object.assign({}, it)); });
  // a name on two lines (first name above last name) in the same box joins up
  words.sort((a, b) => b.y - a.y || a.x - b.x);
  const clus = (vals, tol) => { const v = [...vals].sort((a, b) => a - b), c = []; v.forEach(x => { const l = c[c.length - 1]; if (l && x - l.max <= tol) { l.max = x; l.sum += x; l.n++; } else c.push({min:x, max:x, sum:x, n:1}); }); return c.map(k => k.sum / k.n); };
  const hMed = words.map(w => w.h).sort((a, b) => a - b)[words.length >> 1] || 10;
  const ys = clus(words.map(w => -w.y), hMed * 0.6), xs = clus(words.map(w => w.x + w.w / 2), hMed * 2.2);
  const gap = arr => { const d = []; for (let i = 1; i < arr.length; i++) d.push(arr[i] - arr[i - 1]); const m = d.slice().sort((a, b) => a - b)[d.length >> 1] || 1; return d.map(x => x > m * 1.6); };
  const rowAt = [], colAt = []; let r = 0; const gy = gap(ys); ys.forEach((_, i) => { if (i && gy[i - 1]) r++; rowAt.push(r++); });
  let cc = 0; const gx = gap(xs); xs.forEach((_, i) => { if (i && gx[i - 1]) cc++; colAt.push(cc++); });
  const near = (arr, v) => { let bi = 0; arr.forEach((a, i) => { if (Math.abs(a - v) < Math.abs(arr[bi] - v)) bi = i; }); return bi; };
  const g = [];
  words.forEach(w => { const R = rowAt[near(ys, -w.y)], C = colAt[near(xs, w.x + w.w / 2)]; g[R] = g[R] || []; g[R][C] = g[R][C] ? g[R][C] + '\n' + w.s : w.s; });
  for (let i = 0; i < g.length; i++) g[i] = Array.from({length:(g[i] || []).length}, (_, j) => (g[i] || [])[j] || '');
  return g;
}
async function seatReadFile(f){
  const ext = (f.name.split('.').pop() || '').toLowerCase(), base = f.name.replace(/\.[^.]+$/, '');
  if (ext === 'xlsx' || ext === 'xlsm') return (await seatXlsx(await f.arrayBuffer())).map(x => Object.assign(x, {label:seatSheetName(x.label, base)}));
  if (ext === 'docx') return (await seatDocx(await f.arrayBuffer())).map(x => Object.assign(x, {label:base}));
  if (ext === 'pdf') return (await seatPdf(await f.arrayBuffer())).map((x, i, a) => Object.assign(x, {label:a.length > 1 ? `${base} (${x.label})` : base}));
  if (ext === 'xls') throw new Error('Old .xls files can’t be read. In Excel or Google Sheets, save it as .xlsx or .csv.');
  if (/^(png|jpe?g|heic|gif|webp)$/.test(ext)) throw new Error('Photos can’t be read. Type the names into a spreadsheet (one cell per seat) and import that.');
  return [{label:base, grid:seatGridText(await readFileText(f))}];
}
const seatSheetName = (sheet, base) => /^sheet\s*\d*$/i.test(sheet) ? base : sheet;
// Names on a chart matched to the class list: full name, "Last, First", first name and last initial, or a first or last name only one student has
function seatMatcher(names){
  const keys = new Map(), add = (k, n) => { k = seatNorm(k); if (!k) return; const s = keys.get(k); if (s) s.add(n); else keys.set(k, new Set([n])); };
  names.forEach(n => { let first, last; if (n.includes(',')){ const [l, ...f] = n.split(','); first = seatNorm(f.join(' ')); last = seatNorm(l); } else { const w = seatNorm(n).split(' '); first = w[0] || ''; last = w.slice(1).join(' '); }
    const fw = first.split(' ')[0] || '', lw = last.split(' ').pop() || '';
    [first + ' ' + last, last + ' ' + first, fw + ' ' + last, fw + ' ' + lw, lw + ' ' + fw, fw, lw].forEach(k => add(k, n));
    if (lw){ add(fw + ' ' + lw[0], n); add(fw[0] + ' ' + lw, n); add(lw + ' ' + fw[0], n); } });
  return text => { const raw = String(text || '').trim(); if (!raw) return null;
    const tries = [raw]; if (raw.includes(',')){ const [l, ...f] = raw.split(','); tries.push(f.join(' ') + ' ' + l); }
    for (const t of tries){ const s = keys.get(seatNorm(t)); if (s && s.size === 1) return [...s][0]; }
    return null; };
}
const SEAT_NOISE = /^(front|back|board|white\s*board|smart\s*board|screen|projector|teacher'?s?(\s*desk)?|desk|door|doors?|window|windows|sink|cabinet|lab|row|seat|table|group|bench|pod|period|class|date|room|empty|absent|open|x+|-+|n\/?a|\d+[.)]?|[a-z]|seating.*|.*\d{1,2}[\/-]\d{1,2}.*)$/i;
const SEAT_LABEL = /^(table|group|bench|pod|lab\s*(table|group|bench)?|team|station|desk|row)\s*#?\s*([0-9a-z]{1,3})\s*[:.)\-–]?\s*(.*)$/i;
// Turn one cell into names: the whole cell if it is a name, else its parts split on new lines, slashes, "&", "and", commas
function seatCellNames(cell, match, raw){
  const t = String(cell || '').trim(); if (!t) return [];
  const one = s => { s = s.trim(); if (!s) return null; const m = match(s); if (m) return {n:m}; if (SEAT_NOISE.test(s) || !/[a-z]/i.test(s) || s.length > 40) return null; return {u:s}; };
  const whole = match(t); if (whole) return [{n:whole}];
  if (SEAT_NOISE.test(t) || /seating|^period\b|^(mr|mrs|ms|dr)\.?\s/i.test(t)) return [];
  let parts = t.split(/\n|\/|;|&|\+|\||\band\b/i).map(s => s.trim()).filter(Boolean);
  if (parts.length === 1 && t.includes(',')){ const cs = t.split(',').map(s => s.trim()).filter(Boolean); if (cs.length > 2 || cs.every(s => match(s))) parts = cs; }
  if (parts.length === 1 && raw && /\s/.test(t) && t.split(/\s+/).length === 2 && !match(t)){ /* "First Last" not on the list stays one unknown name */ }
  return parts.map(one).filter(Boolean);
}
// Read one grid with a given rule for who sat together; returns names on cells, partner and neighbor pairs, and unknown names
function seatInterpret(grid, how, match, map){
  const resolve = x => x.n || (map && map[x.u] ? map[x.u] : null);
  const tm = new Map(), nb = new Map(), unknown = new Set(), shown = [];
  const pair = (M, a, b) => { if (!a || !b || seatNorm(a) === seatNorm(b)) return; const k = seatPK(a, b); if (!M.has(k)) M.set(k, [a, b]); };
  // list form: "Table 3 | Ava | Ben" rows, or "Table 3: Ava, Ben" lines, or a Name column with a Table column
  const rows = grid.filter(r => r.some(v => v));
  const labelRow = r => { const f = r.find(v => v) || '', m = f.match(SEAT_LABEL); return m ? {label:m[1] + ' ' + m[3], rest:[m[4]].concat(r.slice(r.indexOf(f) + 1)).filter(Boolean)} : /^\d{1,2}[:.)]?$/.test(f) && r.filter(Boolean).length > 1 ? {label:f, rest:r.slice(r.indexOf(f) + 1).filter(Boolean)} : null; };
  const head = (grid[0] || []).map(v => String(v).toLowerCase()), hT = head.findIndex(v => /^(table|group|bench|pod|team|station|lab\s*group|seat\s*group)\b/.test(v)), hN = head.findIndex(v => /name|student/.test(v));
  let groups = null;
  if (how === 'list' || how === 'auto'){
    if (hT >= 0 && hN >= 0){ const by = {}; grid.slice(1).forEach(r => { const g = String(r[hT] || '').trim(), n = String(r[hN] || '').trim(); if (g && n) (by[g] = by[g] || []).push(n); }); groups = Object.entries(by); }
    else { const lab = rows.map(labelRow); if (lab.filter(Boolean).length >= Math.max(2, rows.length * 0.6)) groups = lab.filter(Boolean).map(x => [x.label, x.rest]); }
  }
  if (how === 'list' && !groups) groups = rows.map((r, i) => [String(i + 1), r.filter(Boolean)]);
  if (groups){
    groups.forEach(([label, cells]) => { const ns = []; cells.forEach(cell => seatCellNames(cell, match, true).forEach(x => { const n = resolve(x); if (n) ns.push(n); else if (x.u) unknown.add(x.u); }));
      for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) pair(tm, ns[i], ns[j]);
      shown.push([label].concat(ns)); });
    return {form:'list', tm:[...tm.values()], nb:[], unknown:[...unknown], grid:shown, seated:new Set(shown.flatMap(r => r.slice(1).map(seatNorm))).size, tables:groups.length};
  }
  // map form
  const R = grid.length, C = Math.max(0, ...grid.map(r => r.length)), cellN = [];
  for (let r = 0; r < R; r++){ cellN[r] = []; for (let c = 0; c < C; c++){ const xs = seatCellNames((grid[r] || [])[c], match, false), ns = []; xs.forEach(x => { const n = resolve(x); if (n) ns.push(n); else if (x.u) unknown.add(x.u); }); cellN[r][c] = ns; } }
  const on = (r, c) => r >= 0 && c >= 0 && r < R && c < C && cellN[r][c].length > 0;
  // components of touching filled cells (side by side or above and below)
  const comp = [], cid = cellN.map(r => r.map(() => -1));
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (on(r, c) && cid[r][c] < 0){ const q = [[r, c]], cells = []; cid[r][c] = comp.length;
    while (q.length){ const [a, b] = q.pop(); cells.push([a, b]); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dy, dx]) => { const y = a + dy, x = b + dx; if (on(y, x) && cid[y][x] < 0){ cid[y][x] = comp.length; q.push([y, x]); } }); }
    comp.push(cells); }
  const big = Math.max(0, ...comp.map(k => k.reduce((s, [a, b]) => s + cellN[a][b].length, 0)));
  let rule = how === 'auto' ? (big <= 6 ? 'block' : 'row') : how;
  const tableOf = cellN.map(r => r.map(() => -1)); let tn = 0;
  if (rule === 'block') comp.forEach(cells => { cells.forEach(([a, b]) => { tableOf[a][b] = tn; }); tn++; });
  else if (rule === 'row') { for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (on(r, c)){ if (c > 0 && on(r, c - 1)) tableOf[r][c] = tableOf[r][c - 1]; else tableOf[r][c] = tn++; } }
  else if (rule === 'cell') { for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (on(r, c)) tableOf[r][c] = tn++; }
  else { const k = Math.max(1, +rule || 2); for (let r = 0; r < R; r++){ let run = 0; for (let c = 0; c < C; c++){ if (on(r, c)){ if (run % k === 0) tn++; tableOf[r][c] = tn - 1; run++; } else run = 0; } } }
  const byT = {}; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (on(r, c)) (byT[tableOf[r][c]] = byT[tableOf[r][c]] || []).push(...cellN[r][c]);
  Object.values(byT).forEach(ns => { for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) pair(tm, ns[i], ns[j]); });
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (on(r, c)) [[0, 1], [1, -1], [1, 0], [1, 1]].forEach(([dy, dx]) => { const y = r + dy, x = c + dx; if (!on(y, x) || tableOf[y][x] === tableOf[r][c]) return;
    cellN[r][c].forEach(a => cellN[y][x].forEach(b => { const k = seatPK(a, b); if (!tm.has(k)) pair(nb, a, b); })); });
  const shownG = cellN.map(r => r.map(ns => ns.join(' / ')));
  return {form:'map', rule, tm:[...tm.values()], nb:[...nb.values()], unknown:[...unknown], grid:shownG, seated:new Set(cellN.flat(2).map(seatNorm)).size, tables:Object.values(byT).filter(ns => ns.length > 1).length};
}
async function seatImportDialog(){
  const ro = seatRoster(), c = ro ? seatCls(ro.id) : null; if (!c) { toast('Add your classes first', 'error'); return; }
  const roster = seatNames(ro), noList = !roster.length;
  let found = [], map = {};
  const match = noList ? (s => { s = String(s || '').trim(); return s && !SEAT_NOISE.test(s) && /[a-z]/i.test(s) && s.length <= 40 && /\s/.test(s) ? s : null; }) : seatMatcher(roster);
  const r = await modal({title:`Import past charts: ${ro.name}`, wide:true,
    body:`<div class="grid gap-3"><p class="help m-0">Add the seating charts you used before, so new charts avoid putting the same partners together. Use a spreadsheet with one name per seat (Excel, Google Sheets as .xlsx or .csv, or copy and paste the cells), a list like “Table 1: Ava, Ben, Cal”, a Word table, or a PDF. Each sheet of a workbook and each page of a PDF counts as one chart.${noList ? ' <b>This class has no names yet:</b> names in the charts become its class list.' : ''}</p>
      <div class="flex gap-2 flex-wrap items-center"><label class="btn">${ico('upload', 15)} Choose files…<input type="file" id="si-f" multiple accept=".csv,.tsv,.txt,.xlsx,.xlsm,.docx,.pdf" hidden></label>${typeof gdCfg === 'function' && gdCfg() ? '<button class="btn" id="si-gd">Google Drive…</button>' : ''}<span class="help" id="si-st"></span></div>
      <details class="seat-paste"><summary>Paste cells instead</summary><textarea class="inp mono" id="si-p" rows="6" placeholder="Copy the chart’s cells in Google Sheets or Excel and paste here. Blank cells between tables keep tables apart."></textarea><button class="btn sm mt-1" id="si-pr">Read the pasted cells</button></details>
      <div id="si-out" class="grid gap-3"></div><div id="si-un"></div></div>`,
    onOpen:root => {
      const st = $('#si-st', root);
      const add = list => { list.forEach(x => { x.how = 'auto'; x.use = true; found.push(x); }); dateFill(); draw(); };
      const dateFill = () => { const n = found.length; found.forEach((x, i) => { if (x.at) return; let d = seatGuessDate(x.label) || seatGuessDate(x.grid.slice(0, 3).flat().join(' '));
        if (!d){ d = new Date(); d.setDate(d.getDate() - 28 * (n - i)); }
        x.at = d.toISOString().slice(0, 10); }); };
      const read = async files => { for (const f of files){ st.textContent = `Reading ${f.name}…`; try { add(await seatReadFile(f)); } catch (e){ toast(`${f.name}: ${e.message}`, 'error'); } } st.textContent = found.length ? `${found.length} chart${found.length === 1 ? '' : 's'} found` : ''; };
      $('#si-f', root).onchange = e => read([...e.target.files]);
      const gd = $('#si-gd', root); if (gd) gd.onclick = async () => { const picked = await gdPick('sheet'); for (const d of picked){ try { await read([await gdDownload(d)]); } catch (e){ toast(`${d.name}: ${e.message}`, 'error'); } } };
      $('#si-pr', root).onclick = () => { const t = $('#si-p', root).value; if (!t.trim()) return; add([{label:'Pasted chart', grid:seatGridText(t)}]); $('#si-p', root).value = ''; };
      root.addEventListener('change', e => { const t = e.target, i = +(t.dataset.i || -1);
        if (t.dataset.f === 'how' && found[i]){ found[i].how = t.value; draw(); }
        if (t.dataset.f === 'use' && found[i]){ found[i].use = t.checked; draw(); }
        if (t.dataset.f === 'at' && found[i]) found[i].at = t.value;
        if (t.dataset.u != null){ if (t.value) map[t.dataset.u] = t.value; else delete map[t.dataset.u]; draw(); } });
      root.addEventListener('input', e => { const t = e.target, i = +(t.dataset.i || -1); if (t.dataset.f === 'label' && found[i]) found[i].label = t.value; });
      const draw = () => {
        const un = new Set();
        $('#si-out', root).innerHTML = found.map((x, i) => { const R = x.res = seatInterpret(x.grid, x.how, match, map); if (x.use) R.unknown.forEach(u => un.add(u));
          return `<div class="seat-imp${x.use ? '' : ' off'}"><div class="flex gap-2 items-end flex-wrap"><label class="tog"><input type="checkbox" data-f="use" data-i="${i}"${x.use ? ' checked' : ''}><span class="sr-only">Import it</span></label>
            ${F('Name', `<input class="inp" data-f="label" data-i="${i}" value="${esc(x.label)}">`, 'flex-1')}${F('Used from', `<input type="date" class="inp" data-f="at" data-i="${i}" value="${esc(x.at)}" style="width:auto">`)}
            ${F('Who sat together', `<select class="inp" data-f="how" data-i="${i}" style="width:auto">${[['auto', 'Work it out'], ['block', 'Names in touching cells'], ['row', 'Side by side in a row'], ['2', 'Every 2 across'], ['3', 'Every 3 across'], ['4', 'Every 4 across'], ['cell', 'Only names in the same cell'], ['list', 'Each row is one table']].map(([v, l]) => `<option value="${v}"${x.how === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`)}</div>
            <p class="help m-0">${R.seated} student${R.seated === 1 ? '' : 's'} found · ${R.tm.length} partner pair${R.tm.length === 1 ? '' : 's'} at ${R.tables} table${R.tables === 1 ? '' : 's'}${R.nb.length ? ` · ${R.nb.length} neighbor pairs` : ''}${R.form === 'map' && x.how === 'auto' ? ` · read as ${R.rule === 'block' ? 'tables of touching cells' : 'pairs side by side'}` : R.form === 'list' ? ' · read as a list of tables' : ''}${R.unknown.length ? ` · <b>${R.unknown.length} not matched</b>` : ''}</p>
            <div class="seat-impg">${seatMiniGrid(R.grid, R.form)}</div></div>`; }).join('') || '';
        $('#si-un', root).innerHTML = un.size && !noList ? `<div class="seat-sec"><h3>Names not on the class list</h3><p class="help m-0">Pick who each one is, or leave it skipped.</p><div class="seat-ung">${[...un].map(u => `<label class="seat-unr"><span>${esc(u)}</span><select class="inp" data-u="${esc(u)}"><option value="">Skip</option>${roster.map(n => `<option${map[u] === n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`).join('')}</div></div>` : '';
      };
    },
    actions:[{label:'Cancel', value:null}, {label:'Import charts', kind:'primary', run:() => { const ok = found.filter(x => x.use && x.res && (x.res.tm.length || x.res.nb.length)); if (!ok.length){ toast('No partners found yet. Choose a file or paste a chart.', 'error'); return false; } return ok; }}]});
  if (!r) return;
  if (noList){ const all = new Set(); r.forEach(x => x.res.grid.flat().forEach(v => String(v).split(' / ').forEach(n => { if (n && match(n)) all.add(n); }))); if (all.size){ ro.students = [...all].sort((a, b) => a.localeCompare(b)); } }
  r.forEach(x => c.charts.push({id:uid(), at:x.at || seatToday(), label:x.label, src:'import', grid:x.res.grid, tm:x.res.tm, nb:x.res.nb, use:true}));
  S.ui.seatTab = 'past'; saveSoon(); seatRender();
  toast(`Imported ${r.length} chart${r.length === 1 ? '' : 's'}. New charts will avoid those partners.`, 'success');
}
// A date in a sheet name, file name or title: 11/20, 11-20-26, Nov 20, 20 November, Sept 8
function seatGuessDate(t){
  t = String(t || ''); const now = new Date(), mk = (y, m, d) => { const x = new Date(y == null ? now.getFullYear() : y < 100 ? 2000 + y : y, m, d, 12); if (isNaN(x) || x.getMonth() !== m) return null; if (y == null && x > now) x.setFullYear(x.getFullYear() - 1); return x; };
  let m = t.match(/\b(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\b/); if (m && +m[1] <= 12) return mk(m[3] ? +m[3] : null, +m[1] - 1, +m[2]);
  const mon = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  m = t.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:\w{0,2},?\s+(\d{4}))?/i); if (m) return mk(m[3] ? +m[3] : null, mon.indexOf(m[1].slice(0, 3).toLowerCase()), +m[2]);
  m = t.match(/\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?:\s+(\d{4}))?/i); if (m) return mk(m[3] ? +m[3] : null, mon.indexOf(m[2].slice(0, 3).toLowerCase()), +m[1]);
  return null;
}
function seatMiniGrid(g, form){
  const rows = g.slice(0, 18), cols = Math.min(14, Math.max(1, ...rows.map(r => r.length)));
  return `<table class="seat-mini${form === 'list' ? ' list' : ''}"><tbody>${rows.map(r => `<tr>${Array.from({length:cols}, (_, i) => { const v = r[i] || ''; return `<td class="${v ? 'on' : ''}">${esc(v)}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
}

/* ---------- Printing ---------- */
async function seatPrintDialog(){
  const rs = seatRosters(), ro = seatRoster();
  const r = await modal({title:'Print seating charts', body:`<div class="grid gap-3">
    <fieldset class="fld m-0"><legend class="fld-l">View</legend><div class="flex gap-3"><label class="tog"><input type="radio" name="sp-f" value="0"${S.ui.seatFlip ? '' : ' checked'}><span>Students’ view</span></label><label class="tog"><input type="radio" name="sp-f" value="1"${S.ui.seatFlip ? ' checked' : ''}><span>Turned around (from the board)</span></label></div></fieldset>
    <fieldset class="fld m-0"><legend class="fld-l">Names</legend><div class="flex gap-3 flex-wrap">${[['full', 'Full names'], ['initial', 'First name + initial'], ['first', 'First names']].map(([k, l]) => `<label class="tog"><input type="radio" name="sp-n" value="${k}"${seatNameStyle() === k ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>
    <label class="tog"><input type="checkbox" id="sp-list" checked><span>Add an A–Z list of names with table numbers (for a sub)</span></label>
    ${rs.length > 1 ? `<label class="tog"><input type="checkbox" id="sp-all"><span>Every class with a chart, one page each</span></label>` : ''}</div>`,
    actions:[{label:'Cancel', value:null}, {label:'Print', kind:'primary', run:root => ({names:($('input[name=sp-n]:checked', root) || {}).value, flip:($('input[name=sp-f]:checked', root) || {}).value === '1', list:$('#sp-list', root).checked, all:!!($('#sp-all', root) || {}).checked})}]});
  if (!r) return;
  const pages = (r.all ? rs : [ro]).map(x => { const c = seatCls(x.id), sh = seatShown(c); return sh && sh.ch.src !== 'import' ? [x, c, sh.ch] : null; }).filter(Boolean);
  if (!pages.length){ toast('No chart to print yet', 'error'); return; }
  // a tall room prints on a tall page
  const M0 = seatModel(seatRoomOfChart(pages[0][1], pages[0][2])), [a0, b0, a1, b1] = M0.box; r.port = (b1 - b0) > (a1 - a0) * 1.05;
  $('#page-style').textContent = `@page{size:letter ${r.port ? 'portrait' : 'landscape'};margin:.4in}` + SEAT_PRINT_CSS;
  $('#print-root').innerHTML = pages.map(([x, c, ch]) => seatPrintPage(x, c, ch, r)).join('');
  printAs(`Seating chart - ${pages.length === 1 ? pages[0][0].name : 'all classes'}`);
  if (framed) toast('If no print dialog opens, this preview frame is blocking it. Open EZA Physics in its own tab to print.', '');
  setTimeout(() => { try { window.print(); } catch { toast('Printing is blocked here.', 'error'); } }, 60);
}
const SEAT_PRINT_CSS = `.spp{page-break-after:always;break-after:page;font-family:Inter,Arial,sans-serif;color:#000}.spp:last-child{page-break-after:auto;break-after:auto}.spp h1{font-size:18pt;margin:0}.spp .sph{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:.12in}.spp .spd{font-size:11pt}
.spr{position:relative;width:10.2in;height:6.7in}.spp.port .spr{width:7.7in;height:9.2in}.spb{position:absolute;border:1.5pt solid #000;text-align:center;font-size:10pt;font-weight:700;padding:2pt 0;letter-spacing:.06em;text-transform:uppercase}
.spt{position:absolute;border:1pt solid #000;border-radius:5pt}.spt i{position:absolute;top:-1pt;left:3pt;font-style:normal;font-size:8pt;font-weight:700}
.sps{position:absolute;border:1pt solid #000;border-radius:3pt;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.1;font-weight:600;overflow:hidden;padding:1pt;background:#fff}.sps.e{border-style:dashed}
.sps b{display:block;white-space:nowrap;font-weight:700}.sps small{display:block;white-space:nowrap;font-size:.85em;font-weight:500}
.spi{position:absolute;border:1pt solid #000;display:flex;align-items:center;justify-content:center;text-align:center;font-weight:700;letter-spacing:.04em;text-transform:uppercase;line-height:1}.spi span{white-space:nowrap}
.spi.k-board{border-width:2pt}.spi.k-screen{border-style:dashed}.spi.k-window{border-width:.75pt;border-style:double;border-width:2.5pt}.spi.k-walls{border-width:2.5pt;align-items:flex-start;justify-content:flex-start;padding:2pt}.spi.k-walls span{opacity:.5}.spi.k-label{border-style:dotted}.spi.k-outlet{font-size:6pt}.spi.k-door{border-width:1.5pt;background:#fff}
.spl{columns:3;column-gap:.3in;font-size:11pt;margin-top:.1in}.spl div{break-inside:avoid;padding:2pt 0;border-bottom:.5pt solid #999;display:flex;justify-content:space-between;gap:8pt}`;
function seatPrintPage(ro, c, ch, o){
  const room = seatRoomOfChart(c, ch), M = seatModel(room), [x0, y0, x1, y1] = M.box, bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0);
  const PW = o.port ? 7.7 : 10.2, PH = o.port ? 9.2 : 6.7, top = 0.1, U = Math.min(PW / (bw + 0.2), (PH - top - 0.1) / (bh + 0.2), 1.5), ox = (PW - bw * U) / 2, oy = top + Math.max(0, (PH - 0.2 - bh * U) / 2) * 0.4;
  const X = (x, w) => ox + (o.flip ? x1 - x - w : x - x0) * U, Y = (y, h) => oy + (o.flip ? y1 - y - h : y - y0) * U, pt = Math.max(7, Math.min(U * 72 * 0.19, 16));
  let h = '';
  // parts of the room: the board, door, windows… (labels kept upright)
  M.items.forEach(it => { const d = SEAT_ITEM[it.k] || SEAT_ITEM.label, a = (+it.ang || 0) + (o.flip ? 180 : 0), tot = ((a % 360) + 360) % 360, up = tot > 90 && tot <= 270 ? 180 : 0, cx = it.x + it.w / 2, cy = it.y + it.h / 2;
    const L = X(cx, 0) - it.w * U / 2, T = Y(cy, 0) - it.h * U / 2, f = Math.max(6, Math.min(10, Math.min(it.w, it.h) * U * 72 * 0.5));
    h += `<div class="spi k-${esc(it.k)}" style="left:${L}in;top:${T}in;width:${it.w * U}in;height:${it.h * U}in${a % 360 ? `;transform:rotate(${a}deg)` : ''}"><span style="font-size:${f}pt${up ? ';transform:rotate(180deg)' : ''}">${esc(it.label || d.l)}</span></div>`; });
  M.tables.forEach(t => { const [w, hh] = seatTW(t), p = U * 0.08, a = seatAng(t); h += `<div class="spt" style="left:${X(t.x, w) - p}in;top:${Y(t.y, hh) - p}in;width:${w * U + 2 * p}in;height:${hh * U + 2 * p}in${t.shape === 'round' ? ';border-radius:50%' : ''}${a ? `;transform:rotate(${a}deg)` : ''}">${t.n > 1 || t.label ? `<i${a ? ` style="transform:rotate(${-a}deg)"` : ''}>${esc(t.label || String(M.tno[t.id]))}</i>` : ''}</div>`; });
  const style = o.names || seatNameStyle(), dup = seatDupFirst(ro);
  // the same upright name cards as on screen, measured in points: long names grow into free floor, never break mid-word
  const SH = {}; Object.entries(ch.seats || {}).forEach(([k, n]) => { SH[k] = seatShow(c, n); });
  const CARD = seatCards(M, {ux:U * 72, uy:U * 72, square:true, X:x => X(x, 0) * 72, Y:y => Y(y, 0) * 72}, SH, style, dup, pt, 'Inter, Arial, sans-serif');
  M.seats.forEach(s => { const n = SH[s.k] || '', [a1, a2] = seatNameParts(n, style, dup), C = CARD[s.k];
    const f = Math.max(5.5, Math.min(pt, pt * (C.w - 5) / C.nw, (C.h - 3) / (a2 ? 2.15 : 1.15)));
    h += `<div class="sps${n ? '' : ' e'}" style="left:${C.l / 72}in;top:${C.t / 72}in;width:${C.w / 72}in;height:${C.h / 72}in;font-size:${f.toFixed(2)}pt"><span><b>${esc(a1)}</b>${a2 ? `<small>${esc(a2)}</small>` : ''}</span></div>`; });
  const list = o.list ? Object.entries(ch.seats).filter(([k]) => M.idx.has(k)).map(([k, n]) => { const s = M.seats[M.idx.get(k)]; const tl = (M.tables.find(t => t.id === s.t) || {}).label; return [seatShow(c, n), tl || (s.size > 1 ? `Table ${s.tn}` : `Desk ${s.tn}`)]; }).sort((a, b) => a[0].localeCompare(b[0])) : [];
  return `<section class="spp${o.port ? ' port' : ''}"><div class="sph"><h1>${esc(ro.name)} seating chart</h1><span class="spd">${esc(ch.label ? ch.label + ' · ' : '')}${esc(seatFmt(ch.at))}</span></div><div class="spr">${h}</div></section>`
    + (list.length ? `<section class="spp"><div class="sph"><h1>${esc(ro.name)}: where each student sits</h1><span class="spd">${esc(seatFmt(ch.at))}</span></div><div class="spl">${list.map(([n, t]) => `<div><span>${esc(n)}</span><b>${esc(t)}</b></div>`).join('')}</div></section>` : '');
}
