/* ---------- Seating charts ----------
   A room is a set of tables (a single desk is a table with one seat). Each class (a roster in Classes) keeps its rules
   and its past charts: ones made here, and ones the teacher imports from a spreadsheet, PDF or Word file. A new chart is
   found by a rule-based search (simulated annealing over seat swaps, no AI): it keeps apart who must be apart, keeps
   front-seat students near the board, and above all avoids putting students with partners and neighbors they sat with
   on recent charts. Student names stay in the teacher's own saved work (S.meta.seating), like class lists. */
const SEAT = {open:false, edit:false, selK:'', selT:'', viewId:'', undo:[], proj:false, bg:[], prevFocus:null, ro:null};
Object.assign(IC, {seat:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', upload:'<path d="M12 15V3M7 8l5-5 5 5"/><path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/>'});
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
  const sh = seatShown(c); return sh && sh.ch.room === b.id && sh.ch.src !== 'import' ? seatEff(b, sh.ch.extra) : seatEff(b, seatFixedExtra(c, b));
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
function seatTW(t){ const n = Math.max(1, t.n | 0); if (t.shape === 'block' && n > 1){ const c = Math.ceil(n / 2); return t.rot ? [2, c] : [c, 2]; } return t.rot ? [1, n] : [n, 1]; }
function seatPos(t, i){ const n = Math.max(1, t.n | 0); if (t.shape === 'block' && n > 1){ const c = Math.ceil(n / 2); return t.rot ? [t.x + Math.floor(i / c), t.y + i % c] : [t.x + i % c, t.y + Math.floor(i / c)]; } return t.rot ? [t.x, t.y + i] : [t.x + i, t.y]; }
// A table's turn in degrees (clockwise, any angle); its seats turn with it about the table's centre
const seatAng = t => (((+t.ang || 0) % 360) + 360) % 360;
function seatCenter(t, i){ const [w, h] = seatTW(t), [sx, sy] = seatPos(t, i), cx = t.x + w / 2, cy = t.y + h / 2, a = seatAng(t) * Math.PI / 180, dx = sx + 0.5 - cx, dy = sy + 0.5 - cy;
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)]; }
function seatTBox(t){ const [w, h] = seatTW(t), cx = t.x + w / 2, cy = t.y + h / 2, a = seatAng(t) * Math.PI / 180, ex = (Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))) / 2, ey = (Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a))) / 2;
  return [cx - ex, cy - ey, cx + ex, cy + ey]; }
function seatModel(room){
  const tables = ((room && room.tables) || []).slice().sort((a, b) => a.y - b.y || a.x - b.x), seats = [], idx = new Map(), tno = {};
  tables.forEach((t, ti) => { tno[t.id] = ti + 1; for (let i = 0; i < Math.max(1, t.n | 0); i++){ const [cx, cy] = seatCenter(t, i); idx.set(t.id + '.' + i, seats.length); seats.push({k:t.id + '.' + i, t:t.id, tn:ti + 1, x:cx - 0.5, y:cy - 0.5, ang:seatAng(t), size:Math.max(1, t.n | 0)}); } });
  const N = seats.length, rel = new Uint8Array(N * N), rels = [];
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++){
    const a = seats[i], b = seats[j]; let k = 0;
    if (a.t === b.t && a.size > 1) k = 2; else if (Math.hypot(a.x - b.x, a.y - b.y) <= SEAT_NEAR) k = 1;
    if (k){ rel[i * N + j] = rel[j * N + i] = k; rels.push([i, j, k]); } }
  const minY = N ? Math.min(...seats.map(s => s.y)) : 0, maxY = N ? Math.max(...seats.map(s => s.y)) : 0;
  const front = seats.map(s => Math.max(0, s.y - minY - 1.1));
  let bx = [0, 0, 1, 1]; if (tables.length){ bx = [Infinity, Infinity, -Infinity, -Infinity]; tables.forEach(t => { const b = seatTBox(t); bx[0] = Math.min(bx[0], b[0]); bx[1] = Math.min(bx[1], b[1]); bx[2] = Math.max(bx[2], b[2]); bx[3] = Math.max(bx[3], b[3]); }); }
  return {tables, seats, idx, tno, N, rel, rels, front, minY, maxY, box:bx};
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
  const [w, h] = seatTW({n, shape}), gx = n === 1 ? G[0] / 3 : G[0], gy = n === 1 ? G[0] / 3 : face ? G[0] : G[1];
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
      const draw = () => { const T = seatTplTables(st.kind, st), M = seatModel({tables:T}), [x0, y0, x1, y1] = M.box, bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0);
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
  const apart = new Set(c.rules.apart.map(([a, b]) => seatPK(a, b)));
  const Wtm = new Float32Array(P * P), Wnb = new Float32Array(P * P);
  for (let p = 0; p < P; p++) for (let q = p + 1; q < P; q++){ const key = seatPK(names[p], names[q]), h = H.get(key), w = h ? h.w : 0, ap = apart.has(key);
    Wtm[p * P + q] = Wtm[q * P + p] = (ap ? 3000 : 0) + 60 * w; Wnb[p * P + q] = Wnb[q * P + p] = (ap ? 900 : 0) + 18 * w; }
  const together = c.rules.together.map(([a, b]) => [pIdx.get(seatNorm(a)), pIdx.get(seatNorm(b))]).filter(([p, q]) => p != null && q != null);
  const front = new Set(c.rules.front.map(seatNorm)), last = seatLatest(c), lastSeat = new Array(P).fill(-1), lastTab = new Array(P).fill('');
  if (last && last.room === room.id) Object.entries(last.seats || {}).forEach(([k, n]) => { const p = pIdx.get(seatNorm(n)), s = M.idx.get(k); if (p != null && s != null){ lastSeat[p] = s; lastTab[p] = M.seats[s].t; } });
  const empties = N - P, U = new Float32Array(Math.max(1, P * N));
  for (let p = 0; p < P; p++) for (let s = 0; s < N; s++){ const st = M.seats[s];
    U[p * N + s] = (front.has(seatNorm(names[p])) ? M.front[s] * 150 : 0) + (c.opts.move !== false && lastSeat[p] === s ? 14 : 0) + (c.opts.move !== false && lastTab[p] === st.t && st.size > 1 ? 5 : 0) + (empties > 0 && c.opts.empty !== 'any' ? (st.y - M.minY) * 1.5 : 0); }
  const tagOf = names.map(n => { const t = String(c.rules.tags[seatNorm(n)] || '').trim().toLowerCase(); return t; }), mix = !!c.opts.mix && tagOf.some(Boolean);
  const tabOf = M.seats.map(s => s.t), tabIds = [...new Set(tabOf)];
  // locks: a student pinned to a seat that still exists stays there
  const lockSeat = new Array(P).fill(-1), lockedS = new Set();
  Object.entries(c.rules.lock).forEach(([nk, k]) => { const p = pIdx.get(nk), s = M.idx.get(k); if (p != null && s != null && !lockedS.has(s)){ lockSeat[p] = s; lockedS.add(s); } });
  const free = []; for (let s = 0; s < N; s++) if (!lockedS.has(s)) free.push(s);
  const cost = (A, pos) => {
    let v = 0;
    for (let s = 0; s < N; s++){ const p = A[s]; if (p >= 0) v += U[p * N + s]; }
    for (const [i, j, k] of M.rels){ const p = A[i], q = A[j]; if (p >= 0 && q >= 0) v += k === 2 ? Wtm[p * P + q] : Wnb[p * P + q]; }
    for (const [p, q] of together){ const a = pos[p], b = pos[q]; if (a < 0 || b < 0 || !M.rel[a * N + b]) v += 400; else if (M.rel[a * N + b] === 1) v += 40; }
    if (mix){ const cnt = {}; for (let s = 0; s < N; s++){ const p = A[s]; if (p < 0 || !tagOf[p]) continue; const key = tabOf[s] + '\u0001' + tagOf[p]; cnt[key] = (cnt[key] || 0) + 1; } for (const key in cnt) if (cnt[key] > 1) v += (cnt[key] - 1) * 30; }
    return v;
  };
  let best = null;
  for (let t = 0; t < tries; t++){
    const A = new Int16Array(N).fill(-1), pos = new Int16Array(P).fill(-1);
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
  const seats = {}; if (best) best.A.forEach((p, s) => { if (p >= 0) seats[M.seats[s].k] = names[p]; });
  return seats;
}

/* --- what a chart does well and where it falls short --- */
function seatReport(c, ro, room, ch){
  const M = seatModel(room), seats = (ch && ch.seats) || {}, H = seatHist(c, ch && ch.id), out = {repeat:[], repNb:0, apart:[], together:[], front:[], unseated:[], gone:[], same:0, pairs:0, flag:{}};
  const at = {}; Object.entries(seats).forEach(([k, n]) => { if (M.idx.has(k)) at[seatNorm(n)] = k; else out.gone.push(n); });
  const apart = new Set(c.rules.apart.map(([a, b]) => seatPK(a, b))), flag = (k, v) => { if (!out.flag[k] || v === 'bad') out.flag[k] = v; };
  M.rels.forEach(([i, j, k]) => { const a = seats[M.seats[i].k], b = seats[M.seats[j].k]; if (!a || !b) return; const key = seatPK(a, b), h = H.get(key);
    if (k === 2) out.pairs++;
    if (apart.has(key)){ out.apart.push([a, b, k]); flag(M.seats[i].k, 'bad'); flag(M.seats[j].k, 'bad'); }
    else if (k === 2 && h && h.n){ out.repeat.push([a, b, h.n, h.last]); flag(M.seats[i].k, 'rep'); flag(M.seats[j].k, 'rep'); }
    else if (k === 1 && h && (h.n || h.nn)) out.repNb++; });
  c.rules.together.forEach(([a, b]) => { const x = at[seatNorm(a)], y = at[seatNorm(b)]; if (!x || !y || !M.rel[M.idx.get(x) * M.N + M.idx.get(y)]) out.together.push([a, b]); });
  c.rules.front.forEach(n => { const k = at[seatNorm(n)]; if (k && M.front[M.idx.get(k)] > 0.5) out.front.push(n); });
  out.unseated = seatStudents(c, ro).filter(n => !at[seatNorm(n)]);
  const last = seatLatest(c); if (last && ch && last.id !== ch.id && last.room === room.id) Object.entries(last.seats || {}).forEach(([k, n]) => { if (at[seatNorm(n)] === k) out.same++; });
  return out;
}

/* --- opening and drawing --- */
function seatOpen(cid){
  if (SEAT.open){ if (cid){ S.ui.seatCls = cid; seatRender(); } return; }
  if (cid) S.ui.seatCls = cid;
  SEAT.open = true; SEAT.edit = false; SEAT.viewId = ''; SEAT.selK = ''; SEAT.selT = ''; SEAT.undo = []; SEAT.prevFocus = document.activeElement;
  let root = $('#seat-root'); if (!root){ root = document.createElement('div'); root.id = 'seat-root'; document.body.appendChild(root); }
  root.innerHTML = `<div class="seat" role="dialog" aria-modal="true" aria-labelledby="seat-title"><div class="seat-top" id="seat-top"></div><div class="seat-main"><div class="seat-stagewrap"><div class="seat-stage" id="seat-stage"></div><div class="seat-tray" id="seat-tray"></div></div><aside class="seat-side" id="seat-side"></aside></div><div id="seat-live" class="sr-only" aria-live="polite"></div></div>`;
  SEAT.bg = ['header', 'main:not([hidden])', '#backup-banner', '#tour-nudge', '#skip-link'].flatMap(q => $$(q)); SEAT.bg.forEach(x => x.setAttribute('inert', ''));
  document.body.classList.add('seat-on');
  const st = $('#seat-stage'); st.addEventListener('pointerdown', seatDown);
  $('#seat-tray').addEventListener('pointerdown', seatDown);
  root.addEventListener('keydown', seatKey); root.addEventListener('change', seatChange); root.addEventListener('input', seatInput);
  if (typeof ResizeObserver !== 'undefined'){ SEAT.ro = new ResizeObserver(() => { cancelAnimationFrame(SEAT.raf); SEAT.raf = requestAnimationFrame(seatDrawStage); }); SEAT.ro.observe(st); }
  seatRender();
  const f = $('.seat-top .btn.primary') || $('.seat-top .btn'); if (f) f.focus();
}
function seatClose(){
  if (!SEAT.open) return; SEAT.open = false; SEAT.proj = false;
  if (SEAT.ro){ SEAT.ro.disconnect(); SEAT.ro = null; }
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  const root = $('#seat-root'); if (root) root.remove();
  SEAT.bg.forEach(x => x.removeAttribute('inert')); document.body.classList.remove('seat-on');
  if (SEAT.prevFocus && SEAT.prevFocus.focus) SEAT.prevFocus.focus();
}
function seatSay(m){ const el = $('#seat-live'); if (el){ el.textContent = ''; setTimeout(() => { el.textContent = m; }, 30); } }
// The chart on screen: one being viewed from Past charts, else the unsaved new one, else the chart in use
function seatShown(c){
  if (!c) return null;
  if (SEAT.viewId){ const v = c.charts.find(x => x.id === SEAT.viewId); if (v) return {ch:v, kind:'view'}; SEAT.viewId = ''; }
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
  $('#seat-top').innerHTML = SEAT.proj ? `<h2 id="seat-title" class="seat-t">${esc(ro ? ro.name : 'Seating chart')}</h2><span class="seat-flipnote">${S.ui.seatFlip ? 'Board at the bottom' : 'Board at the top'}</span><span class="ml-auto flex gap-1"><button class="btn sm" data-act="seat-flip" title="Turn the chart around">⟲ Turn around</button><button class="btn sm" data-act="seat-proj" title="Back to editing (Esc)">✕ Exit</button></span>` :
    `<h2 id="seat-title" class="seat-t">${ico('seat', 22)} Seating charts</h2>
    ${rs.length ? `<label class="seat-pick"><span>Class</span><select class="inp" id="seat-cls">${rs.map(r => `<option value="${esc(r.id)}"${ro && r.id === ro.id ? ' selected' : ''}>${esc(r.name || 'Untitled class')} (${seatNames(r).length})</option>`).join('')}</select></label>` : ''}
    ${d.rooms.length ? `<label class="seat-pick"><span>Room</span><select class="inp" id="seat-room">${d.rooms.map(r => `<option value="${esc(r.id)}"${room && r.id === room.id ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}<option value="+">New room…</option></select></label>
      <button class="btn sm${SEAT.edit ? ' primary' : ''}" data-act="seat-edit" aria-pressed="${SEAT.edit}" title="Move, add and rotate tables">${ico('pencil', 15)} ${SEAT.edit ? 'Done with room' : 'Edit room'}</button>` : ''}
    <span class="ml-auto flex gap-1 items-center flex-wrap">
      ${ro && room && !SEAT.edit ? `<button class="btn primary" data-act="seat-new" title="A new chart that keeps your rules and avoids past partners (N)">${ico('dice', 16)} New chart <kbd>N</kbd></button>
      <button class="btn sm" data-act="seat-import" title="Add charts you made before, so new charts avoid those partners">${ico('upload', 15)} Import past charts</button>
      <details class="menu seat-menu"><summary class="btn sm">More <span class="caret" aria-hidden="true"></span></summary><div class="menu-pop">
        <button data-act="seat-print">Print…</button><button data-act="seat-proj">Show on the projector</button><button data-act="seat-flip">${S.ui.seatFlip ? 'Board at the top (students’ view)' : 'Board at the bottom (your view)'}</button><button data-act="seat-csv"${sh ? '' : ' disabled'}>Download as a spreadsheet (.csv)</button><button data-act="seat-history">Who has sat with whom</button><button data-act="rosters">Edit class lists</button></div></details>` : ''}
      <button class="btn sm" data-act="seat-close" title="Close (Esc)">✕ Close</button></span>`;
  seatDrawStage(); seatDrawSide(); seatDrawTray();
}
function seatDrawStage(){
  const st = $('#seat-stage'); if (!st || !SEAT.open) return;
  const ro = seatRoster(), c = ro ? seatCls(ro.id) : null, room = seatRoom(c);
  if (!seatRosters().length){ st.innerHTML = `<div class="seat-empty"><h3>Add your classes first</h3><p>Seating charts use the class lists in Classes. Paste each period’s names, one per line, or import them from your SIS.</p><p><button class="btn primary" data-act="rosters">Add classes…</button></p></div>`; return; }
  if (!room){ st.innerHTML = `<div class="seat-empty"><h3>What does your room look like?</h3><p>Pick the closest layout. You can drag tables, add seats and rotate them after. Every class can use the same room.</p><div class="seat-tplgrid">${SEAT_TPL.map(([k, l, h]) => `<button class="seat-tplb" data-act="seat-tpl" data-k="${k}"><b>${l}</b><small>${h}</small></button>`).join('')}</div></div>`; return; }
  const M = seatModel(room), sh = SEAT.edit ? null : seatShown(c), seats = sh ? sh.ch.seats || {} : {};
  if (SEAT.freeze) M.box = SEAT.freeze; // while a table is being turned, the room keeps its size on screen
  if (!SEAT.edit && sh && sh.ch.src === 'import'){ st.innerHTML = seatGridView(sh.ch); return; }
  const rep = !SEAT.edit && sh ? seatReport(c, ro, room, sh.ch) : null;
  const [x0, y0, x1, y1] = M.box, bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0);
  const W = st.clientWidth - 40, Hh = st.clientHeight - (SEAT.proj ? 70 : 84), U = Math.max(22, Math.min(W / (bw + 0.3), Hh / (bh + 0.3), SEAT.proj ? 220 : 150));
  const flip = !!S.ui.seatFlip, ox = (W - bw * U) / 2 + 20, oy = (flip ? 20 : SEAT.proj ? 52 : 60) + Math.max(0, (Hh - bh * U) / 2);
  const X = (x, w) => ox + (flip ? (x1 - x - w) : (x - x0)) * U, Y = (y, h) => oy + (flip ? (y1 - y - h) : (y - y0)) * U;
  const fs = Math.max(10, Math.min(U * (SEAT.proj ? 0.23 : 0.17), SEAT.proj ? 40 : 20)), lk = c ? c.rules.lock : {};
  const lockAt = {}; Object.entries(lk).forEach(([n, k]) => { lockAt[k] = n; });
  let h = `<div class="seat-board${flip ? ' bot' : ''}" style="left:${ox}px;width:${bw * U}px;${flip ? `top:${oy + bh * U + 14}px` : `top:${oy - 40}px`}">Board · front of the room</div>`;
  M.tables.forEach(t => { const [w, hh] = seatTW(t), pad = U * 0.1;
    const a = seatAng(t), tf = a ? `rotate(${a}deg)` : '', sel = SEAT.edit && SEAT.selT === t.id;
    h += `<div class="seat-tb${t.n > 1 ? '' : ' one'}${sel ? ' sel' : ''}" data-t="${esc(t.id)}" data-tf="${tf}" style="left:${X(t.x, w) - pad}px;top:${Y(t.y, hh) - pad}px;width:${w * U + 2 * pad}px;height:${hh * U + 2 * pad}px;${tf ? 'transform:' + tf : ''}">${t.n > 1 || SEAT.edit ? `<span class="seat-tn" style="${tf ? `transform:rotate(${-a}deg)` : ''}"${t.extra ? ` title="${t.extra} extra seat${t.extra === 1 ? '' : 's'} for this class"` : ''}>${M.tno[t.id]}${t.extra ? ` · +${t.extra}` : ''}</span>` : ''}${sel ? `<i class="seat-rh" title="Drag to turn the table (hold Alt for any angle)" aria-hidden="true"></i>` : ''}</div>`; });
  M.seats.forEach(s => { const n = seats[s.k] || '', f = rep && rep.flag[s.k], locked = !SEAT.edit && lockAt[s.k] && n && seatNorm(lockAt[s.k]) === seatNorm(n);
    const parts = String(n).trim().split(/\s+/), nm = parts.length > 1 ? `${esc(parts[0])}<br><span>${esc(parts.slice(1).join(' '))}</span>` : esc(n);
    const tf = s.ang ? `rotate(${s.ang}deg)` : '', sf = s.ang % 90 ? 0.9 : 1;
    h += `<div class="seat-s${n ? '' : ' open'}${f ? ' ' + f : ''}${!SEAT.edit && SEAT.selK === s.k ? ' sel' : ''}" data-k="${esc(s.k)}"${n ? ` data-n="${esc(n)}" title="${esc(n)}${locked ? ' (locked in this seat)' : ''}"` : ''} style="left:${X(s.x, 1) + U * 0.05}px;top:${Y(s.y, 1) + U * 0.05}px;width:${U * 0.9}px;height:${U * 0.9}px;font-size:${fs * sf}px;${tf ? 'transform:' + tf : ''}" data-tf="${tf}" ${SEAT.edit ? '' : 'tabindex="0"'}>${SEAT.edit || !n ? '' : `<div class="seat-in"${tf ? ` style="transform:rotate(${-s.ang}deg)"` : ''}>${nm}</div>`}${locked ? `<i class="seat-lk" aria-label="locked">${ico('lock', Math.max(10, fs * 0.7))}</i>` : ''}</div>`; });
  if (SEAT.edit && !M.tables.length) h += `<div class="seat-empty" style="position:absolute;inset:0"><p>This room has no tables. Add some on the right.</p></div>`;
  if (!SEAT.edit && !sh) h += `<div class="seat-hint">${c && c.charts.length ? '' : 'No chart for this class yet. '}Press <b>New chart</b> to seat everyone.</div>`;
  st.innerHTML = h;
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
  tr.innerHTML = `<span class="seat-trh">${out.length ? 'No seat yet:' : 'Everyone has a seat.'}</span>${out.map(n => `<span class="seat-chip" data-n="${esc(n)}" tabindex="0" title="Drag onto a seat">${esc(n)}</span>`).join('')}<span class="help ml-auto">Drag a name onto another seat to swap. Click a name for details.</span>`;
}

/* --- the side panel --- */
function seatDrawSide(){
  const sd = $('#seat-side'); if (!sd) return;
  const ro = seatRoster(), c = ro ? seatCls(ro.id) : null, room = seatRoom(c);
  if (!c || !room){ sd.innerHTML = `<div class="seat-sec"><h3>How it works</h3><ol class="seat-steps"><li>Set up your room once.</li><li>Import the charts you used before (a spreadsheet, PDF or Word file), so new charts know who already sat together.</li><li>Add rules: who to keep apart, who sits up front.</li><li>Press New chart. Shuffle until you like it, then use it.</li></ol></div>`; return; }
  if (SEAT.edit){ sd.innerHTML = seatEditSide(room); return; }
  const tab = ['chart', 'rules', 'past'].includes(S.ui.seatTab) ? S.ui.seatTab : 'chart';
  const seg = `<div class="seg seat-seg" role="tablist">${[['chart', 'This chart'], ['rules', 'Rules'], ['past', `Past charts (${c.charts.length})`]].map(([k, l]) => `<button role="tab" data-act="seat-tab" data-k="${k}" aria-pressed="${tab === k}" aria-selected="${tab === k}">${l}</button>`).join('')}</div>`;
  sd.innerHTML = seg + `<div class="seat-pane">${tab === 'rules' ? seatRulesHTML(c, ro) : tab === 'past' ? seatPastHTML(c) : seatChartHTML(c, ro, room)}</div>`;
}
function seatChartHTML(c, ro, room){
  const sh = seatShown(c); let h = '';
  if (!sh) return `<div class="seat-sec"><h3>No chart yet</h3><p class="help">Press <b>New chart</b> to seat ${esc(ro.name)}.</p>${c.charts.length ? '' : `<p class="help">Have charts from earlier this year? <button class="btn sm" data-act="seat-import">Import past charts</button> New charts will then avoid putting the same partners together.</p>`}</div>`;
  const ch = sh.ch, R = seatReport(c, ro, room, ch), used = seatUsed(c).filter(x => x.id !== ch.id).length;
  if (sh.kind === 'draft') h += `<div class="seat-draft"><b>New chart, not saved yet</b><span class="help">Shuffle again, or drag names to swap. Then use it.</span><div class="flex gap-1 flex-wrap"><button class="btn primary" data-act="seat-use">Use this chart</button><button class="btn" data-act="seat-new">${ico('dice', 15)} Shuffle again</button><button class="btn ghost" data-act="seat-drop">Discard</button></div></div>`;
  if (sh.kind === 'view') h += `<div class="seat-draft"><b>${esc(ch.label || 'Past chart')}</b><span class="help">${esc(seatFmt(ch.at))} · ${ch.src === 'import' ? 'imported' : 'made here'}</span><div class="flex gap-1"><button class="btn sm" data-act="seat-view" data-id="">Back to the current chart</button></div></div>`;
  if (sh.kind === 'saved') h += `<div class="seat-cur"><b>In use since ${esc(seatFmt(ch.at))}</b>${ch.label ? `<span class="help">${esc(ch.label)}</span>` : ''}</div>`;
  if (ch.src === 'import') return h + `<p class="help">${(ch.tm || []).length} partner pairs and ${(ch.nb || []).length} neighbor pairs were read from this chart.</p>`;
  const ok = (good, txt) => `<li class="${good ? 'ok' : 'warn'}">${good ? '✓' : '!'} <span>${txt}</span></li>`;
  const two = ([a, b]) => `${esc(a)} and ${esc(b)}`;
  h += `<div class="seat-sec"><h3>How this chart does</h3><ul class="seat-rep">`;
  h += ok(!R.repeat.length, R.repeat.length ? `${R.repeat.length} of ${R.pairs} partner pair${R.pairs === 1 ? '' : 's'} sat together before` : used ? `No repeat partners, looking back at ${used} chart${used === 1 ? '' : 's'}` : 'No past charts yet to compare with');
  if (R.repeat.length) h += `<li class="sub">${R.repeat.slice(0, 8).map(([a, b, n, l]) => `<span>${two([a, b])} <span class="help">(${n}×, last ${esc(seatFmt(l))})</span></span>`).join('')}</li>`;
  if (used) h += ok(R.repNb < 3, `${R.repNb} neighbor pair${R.repNb === 1 ? '' : 's'} sat near each other before`);
  if (c.rules.apart.length) h += ok(!R.apart.length, R.apart.length ? 'Kept-apart students are next to each other: ' + R.apart.map(two).join('; ') : `All ${c.rules.apart.length} keep-apart rule${c.rules.apart.length === 1 ? '' : 's'} kept`);
  if (c.rules.together.length) h += ok(!R.together.length, R.together.length ? 'Not next to each other: ' + R.together.map(two).join('; ') : 'Sit-together rules kept');
  if (c.rules.front.length) h += ok(!R.front.length, R.front.length ? 'Not near the board: ' + R.front.map(esc).join(', ') : 'Front-seat students are up front');
  if (sh.kind !== 'saved' && seatLatest(c) && c.opts.move !== false) h += ok(R.same === 0, R.same ? `${R.same} student${R.same === 1 ? ' keeps the same seat' : 's keep the same seat'}` : 'Everyone moves to a new seat');
  if (R.unseated.length) h += ok(false, `${R.unseated.length} without a seat${seatModel(room).N < seatStudents(c, ro).length ? ': the room has fewer seats than students' : ''}`) + (seatModel(room).N < seatStudents(c, ro).length ? `<li class="sub"><span><button class="btn sm" data-act="seat-extra-auto">Add the extra seats and make a new chart</button></span></li>` : '');
  if (ch.extra && Object.keys(ch.extra).length){ const M0 = seatModel(room), ex = Object.entries(ch.extra).filter(([, v]) => v > 0); h += `<li class="ok">+ <span>${ex.map(([id, v]) => `Table ${M0.tno[id] || '?'} has ${v} extra seat${v === 1 ? '' : 's'}`).join('; ')} for this class</span></li>`; }
  if (R.gone.length) h += ok(false, `${R.gone.length} sat at tables no longer in this room`);
  h += `</ul></div>`;
  h += seatSelHTML(c, ro, room, ch);
  return h;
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
  return `<div class="seat-sec seat-selbox"><h3>${esc(n)}</h3>
    <p class="help m-0">${mine.length ? 'Partners before: ' + mine.slice(0, 10).map(([x, k]) => `${esc(real(x))}${k > 1 ? ' ×' + k : ''}`).join(', ') : 'No partners on past charts.'}</p>
    <div class="flex gap-1 flex-wrap mt-2"><button class="btn sm" data-act="seat-lock" aria-pressed="${locked}">${ico('lock', 14)} ${locked ? 'Unlock seat' : 'Lock in this seat'}</button><button class="btn sm" data-act="seat-front" aria-pressed="${front}">${front ? 'Not a front seat' : 'Needs a front seat'}</button></div>
    <div class="flex gap-1 items-center mt-2"><select class="inp" id="seat-apart-w" aria-label="Keep apart from"><option value="">Keep apart from…</option>${others.map(x => `<option>${esc(x)}</option>`).join('')}</select></div></div>`;
}
function seatPairList(c, k, label){
  const L = c.rules[k];
  return `<div class="seat-sec"><h3>${label}</h3>${L.length ? `<ul class="seat-pl">${L.map(([a, b], i) => `<li><span>${esc(a)} <span class="help">and</span> ${esc(b)}</span><button class="btn icon ghost sm" data-act="seat-rm" data-k="${k}" data-i="${i}" aria-label="Remove">✕</button></li>`).join('')}</ul>` : '<p class="help m-0">None.</p>'}
    <div class="seat-add" data-k="${k}"><select class="inp seat-a1" aria-label="First student"><option value="">Student…</option>${seatOpts(c)}</select><select class="inp seat-a2" aria-label="Second student"><option value="">and…</option>${seatOpts(c)}</select><button class="btn sm" data-act="seat-add" data-k="${k}">Add</button></div></div>`;
}
const seatOpts = c => seatNames(seatRoster()).map(n => `<option>${esc(n)}</option>`).join('');
function seatNameList(c, k, label, help){
  const L = c.rules[k];
  return `<div class="seat-sec"><h3>${label}</h3><p class="help m-0">${help}</p><div class="seat-chips">${L.map((n, i) => `<span class="seat-tag">${esc(n)}<button data-act="seat-rmn" data-k="${k}" data-i="${i}" aria-label="Remove ${esc(n)}">✕</button></span>`).join('')}</div>
    <select class="inp seat-addn" data-k="${k}" aria-label="${esc(label)}: add a student"><option value="">Add a student…</option>${seatNames(seatRoster()).filter(n => !L.some(x => seatNorm(x) === seatNorm(n))).map(n => `<option>${esc(n)}</option>`).join('')}</select></div>`;
}
function seatRulesHTML(c, ro){
  const nTag = Object.values(c.rules.tags).filter(Boolean).length, nLock = Object.keys(c.rules.lock).length;
  return seatPairList(c, 'apart', 'Keep apart') + seatPairList(c, 'together', 'Seat near each other')
    + seatNameList(c, 'front', 'Near the board', 'Vision, hearing, focus or a plan that calls for it.')
    + seatNameList(c, 'skip', 'Not seated', 'Students who are out for a while. They stay on the class list.')
    + seatExtraHTML(c, ro) + `<div class="seat-sec"><h3>Locked seats</h3><p class="help m-0">${nLock ? `${nLock} student${nLock === 1 ? ' stays' : 's stay'} in the same seat on every new chart.` : 'Click a name on the chart, then Lock in this seat.'}</p>${nLock ? '<button class="btn sm mt-1" data-act="seat-unlock-all">Unlock everyone</button>' : ''}</div>
    <div class="seat-sec"><h3>Mix groups</h3><label class="tog"><input type="checkbox" id="seat-mix"${c.opts.mix ? ' checked' : ''}><span>Spread each group across the tables</span></label><p class="help m-0">Give students a group (a level, a language, anything). ${nTag ? `${nTag} student${nTag === 1 ? ' has' : 's have'} a group.` : ''}</p><button class="btn sm mt-1" data-act="seat-tags">Set groups…</button></div>
    <div class="seat-sec"><h3>New charts</h3>
      <label class="fld"><span class="fld-l">Avoid partners from</span><select class="inp" id="seat-look">${[[0, 'All past charts'], [1, 'The last chart'], [2, 'The last 2 charts'], [3, 'The last 3 charts'], [5, 'The last 5 charts'], [10, 'The last 10 charts']].map(([v, l]) => `<option value="${v}"${(+c.opts.look || 0) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="fld mt-2"><span class="fld-l">Empty seats</span><select class="inp" id="seat-emptyo"><option value="back"${c.opts.empty !== 'any' ? ' selected' : ''}>At the back</option><option value="any"${c.opts.empty === 'any' ? ' selected' : ''}>Anywhere</option></select></label>
      <label class="tog mt-2"><input type="checkbox" id="seat-move"${c.opts.move !== false ? ' checked' : ''}><span>Everyone moves to a new seat and table</span></label>
      <p class="help m-0 mt-1">Recent charts count most. A partner from the last chart is avoided hardest.</p></div>`;
}
// More students than seats: extra seats for this class only
function seatExtraHTML(c, ro){
  const b = seatBase(c); if (!b) return ''; const M = seatModel(b), n = seatStudents(c, ro).length, mode = c.opts.extra || 'auto', short = n - M.N;
  const tabs = M.tables.map(t => `<option value="${esc(t.id)}"${c.opts.extraAt === t.id ? ' selected' : ''}>Table ${M.tno[t.id]} (${t.n} seat${t.n === 1 ? '' : 's'})</option>`).join('');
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
function seatEditSide(room){
  const t = (room.tables || []).find(x => x.id === SEAT.selT), M = seatModel(room);
  return `<div class="seat-sec"><label class="fld"><span class="fld-l">Room name</span><input class="inp" id="seat-rname" value="${esc(room.name)}"></label><p class="help m-0 mt-1">${M.N} seats at ${M.tables.length} table${M.tables.length === 1 ? '' : 's'}. The board is at the top.</p></div>
    <div class="seat-sec"><h3>Add</h3><div class="seat-addt">${[[1, 'line', 'Desk'], [2, 'line', 'Pair'], [4, 'block', 'Table of 4'], [6, 'block', 'Table of 6'], [3, 'line', 'Bench of 3'], [4, 'line', 'Bench of 4']].map(([n, s, l]) => `<button class="btn sm" data-act="seat-addt" data-n="${n}" data-s="${s}">+ ${l}</button>`).join('')}</div></div>
    <div class="seat-sec"><h3>${t ? 'Table ' + M.tno[t.id] : 'Selected table'}</h3>${t ? `<div class="flex items-center gap-2"><span>Seats</span><button class="btn sm" data-act="seat-tn" data-d="-1" aria-label="One seat fewer">−</button><b>${t.n}</b><button class="btn sm" data-act="seat-tn" data-d="1" aria-label="One seat more">+</button></div>
      <div class="flex gap-1 flex-wrap mt-2">${t.n > 2 ? `<button class="btn sm" data-act="seat-tshape">${t.shape === 'block' ? 'Seats in one row' : 'Seats facing each other'}</button>` : ''}<button class="btn sm" data-act="seat-tdup">Duplicate</button><button class="btn sm danger" data-act="seat-tdel">Delete</button></div><div class="flex items-center gap-1 flex-wrap mt-2"><span>Turn</span><button class="btn sm" data-act="seat-tturn" data-d="-45" title="Turn 45° to the left">↺ 45°</button><button class="btn sm" data-act="seat-tturn" data-d="-5" title="Turn 5° to the left">↺ 5°</button><input type="number" class="inp" id="seat-tang" value="${seatAng(t)}" step="5" min="-360" max="360" style="width:72px;padding:3px 6px" aria-label="Angle in degrees"><span>°</span><button class="btn sm" data-act="seat-tturn" data-d="5" title="Turn 5° to the right">↻ 5°</button><button class="btn sm" data-act="seat-tturn" data-d="45" title="Turn 45° to the right">↻ 45°</button>${seatAng(t) % 90 ? '<button class="btn sm" data-act="seat-tturn" data-d="0">Straighten</button>' : ''}</div>
      <p class="help m-0 mt-1">Drag to move. Drag the round handle to turn it. Arrow keys nudge it.</p>` : '<p class="help m-0">Click a table to change it. Drag tables to move them.</p>'}</div>
    <div class="seat-sec"><h3>Room</h3><div class="flex gap-1 flex-wrap"><button class="btn sm" data-act="seat-tpl-over">Start over from a layout…</button><button class="btn sm" data-act="seat-room-copy">Copy room</button>${seatData().rooms.length > 1 ? '<button class="btn sm danger" data-act="seat-room-del">Delete room</button>' : ''}</div>
      <p class="help m-0 mt-1">Students at the same table count as partners. Desks next to each other count as neighbors. A class bigger than the room gets extra seats on its own (Rules → More students than seats).</p></div>
    <button class="btn primary w-full" data-act="seat-edit">Done with room</button>`;
}

/* --- pointer: drag tables (room) or names (chart) --- */
function seatDown(e){
  if (e.button > 0 || SEAT.proj) return;
  const ro = seatRoster(), c = ro ? seatCls(ro.id) : null, room = seatRoom(c); if (!c || !room) return;
  const stage = $('#seat-stage');
  if (SEAT.edit){
    const tb = e.target.closest('.seat-tb, .seat-s'), sEl = tb && tb.classList.contains('seat-s') ? tb : null;
    const id = sEl ? sEl.dataset.k.split('.')[0] : tb && tb.dataset.t; const t = (room.tables || []).find(x => x.id === id);
    if (!t){ SEAT.selT = ''; seatDrawStage(); seatDrawSide(); return; }
    e.preventDefault(); SEAT.selT = t.id;
    if (e.target.closest('.seat-rh')){ // turn the table by dragging its handle: 5° steps, snapping to 45°; Alt turns it freely
      const el = e.target.closest('.seat-tb'), r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      SEAT.freeze = seatModel(room).box.slice(); stage.setPointerCapture(e.pointerId);
      const mv = ev => { let a = Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180 / Math.PI + 90;
        if (!ev.altKey){ a = Math.round(a / 5) * 5; const q = Math.round(a / 45) * 45; if (Math.abs(a - q) <= 5) a = q; } else a = Math.round(a);
        t.ang = ((a % 360) + 360) % 360; seatDrawStage(); const lab = $('#seat-tang'); if (lab) lab.value = t.ang; };
      const up = () => { stage.removeEventListener('pointermove', mv); stage.removeEventListener('pointerup', up); stage.removeEventListener('pointercancel', up); SEAT.freeze = null; saveSoon(); seatDrawStage(); seatDrawSide(); };
      stage.addEventListener('pointermove', mv); stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); return;
    }
    const M = seatModel(room), [x0, y0, x1, y1] = M.box;
    const U = (() => { const s = $('.seat-s', stage); return s ? s.offsetWidth / 0.9 : 40; })(), sx = e.clientX, sy = e.clientY, ox = t.x, oy = t.y, flip = S.ui.seatFlip ? -1 : 1;
    let moved = false; stage.setPointerCapture(e.pointerId);
    const mv = ev => { const dx = (ev.clientX - sx) / U * flip, dy = (ev.clientY - sy) / U * flip; if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return; moved = true;
      t.x = Math.round((ox + dx) * 2) / 2; t.y = Math.round((oy + dy) * 2) / 2;
      // move the drawn table and its seats without a full redraw (the room's box stays as it was until the drop)
      const ddx = (t.x - ox) * U * flip, ddy = (t.y - oy) * U * flip;
      $$(`.seat-tb[data-t="${CSS.escape(t.id)}"], .seat-s[data-k^="${CSS.escape(t.id)}."]`, stage).forEach(el => { el.style.transform = `translate(${ddx}px,${ddy}px) ${el.dataset.tf || ''}`; }); };
    const up = () => { stage.removeEventListener('pointermove', mv); stage.removeEventListener('pointerup', up); stage.removeEventListener('pointercancel', up);
      if (moved) saveSoon(); seatDrawStage(); seatDrawSide(); };
    stage.addEventListener('pointermove', mv); stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    seatDrawStage(); seatDrawSide(); stage.setPointerCapture(e.pointerId); return;
  }
  const sh = seatShown(c); if (!sh || sh.ch.src === 'import') return;
  const src = e.target.closest('.seat-s[data-n], .seat-chip'); if (!src) { if (e.target.closest('.seat-s')){ SEAT.selK = ''; seatDrawStage(); seatDrawSide(); } return; }
  const name = src.dataset.n, fromK = src.classList.contains('seat-s') ? src.dataset.k : '', sx = e.clientX, sy = e.clientY, host = e.currentTarget;
  let ghost = null; host.setPointerCapture(e.pointerId);
  const mv = ev => { if (!ghost){ if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return; ghost = document.createElement('div'); ghost.className = 'seat-ghost'; ghost.textContent = name; document.body.appendChild(ghost); src.classList.add('dragging'); }
    ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px';
    $$('.seat-s.drop').forEach(x => x.classList.remove('drop')); const over = document.elementFromPoint(ev.clientX, ev.clientY), tgt = over && over.closest('.seat-s'); if (tgt && tgt !== src) tgt.classList.add('drop'); };
  const up = ev => { host.removeEventListener('pointermove', mv); host.removeEventListener('pointerup', up); host.removeEventListener('pointercancel', up);
    $$('.seat-s.drop').forEach(x => x.classList.remove('drop'));
    if (!ghost){ if (fromK){ SEAT.selK = SEAT.selK === fromK ? '' : fromK; seatDrawStage(); seatDrawSide(); } return; }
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
function seatUndo(){
  const ro = seatRoster(), c = ro ? seatCls(ro.id) : null; const u = SEAT.undo.pop(); if (!c || !u) return;
  const ch = u.kind === 'draft' ? c.draft : c.charts.find(x => x.id === u.id); if (!ch){ return; }
  ch.seats = u.seats; seatRepair(c, ch); saveSoon(); seatRender(); seatSay('Undone');
}

/* --- keyboard and form controls --- */
function seatKey(e){
  const t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  if (e.key === 'Escape'){ if ($('#modal-root').innerHTML.trim()) return; e.preventDefault(); e.stopPropagation(); if (SEAT.proj) ACT['seat-proj'](); else if (SEAT.edit) ACT['seat-edit'](); else seatClose(); return; }
  if (typing) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey){ e.preventDefault(); e.stopPropagation(); seatUndo(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (SEAT.edit && SEAT.selT && /^Arrow/.test(e.key)){ const room = seatRoom(seatCls()), tb = room && room.tables.find(x => x.id === SEAT.selT); if (!tb) return; e.preventDefault();
    const f = S.ui.seatFlip ? -1 : 1, d = 0.5 * f; if (e.key === 'ArrowLeft') tb.x -= d; if (e.key === 'ArrowRight') tb.x += d; if (e.key === 'ArrowUp') tb.y -= d; if (e.key === 'ArrowDown') tb.y += d; saveSoon(); seatDrawStage(); return; }
  if (SEAT.edit && SEAT.selT && (e.key === 'Delete' || e.key === 'Backspace')){ e.preventDefault(); ACT['seat-tdel'](); return; }
  if (!SEAT.edit && e.key.toLowerCase() === 'n' && $('[data-act="seat-new"]')){ e.preventDefault(); ACT['seat-new'](); return; }
  if (!SEAT.edit && (e.key === 'Enter' || e.key === ' ') && t.classList && t.classList.contains('seat-s')){ e.preventDefault(); SEAT.selK = SEAT.selK === t.dataset.k ? '' : t.dataset.k; seatDrawStage(); seatDrawSide(); const el = $(`.seat-s[data-k="${CSS.escape(t.dataset.k)}"]`); if (el) el.focus(); }
}
function seatChange(e){
  const t = e.target, ro = seatRoster(), c = ro ? seatCls(ro.id) : null;
  if (t.id === 'seat-cls'){ S.ui.seatCls = t.value; SEAT.viewId = ''; SEAT.selK = ''; SEAT.undo = []; saveSoon(); seatRender(); return; }
  if (t.id === 'seat-room'){ if (t.value === '+'){ seatTplDialog('pods').then(r => { if (r && c){ c.room = r.id; SEAT.edit = true; } seatRender(); }); return; }
    if (c){ c.room = t.value; } S.ui.seatRoom = t.value; SEAT.selT = ''; saveSoon(); seatRender(); return; }
  if (!c) return;
  if (t.dataset.seatUse){ const x = c.charts.find(y => y.id === t.dataset.seatUse); if (x){ x.use = t.checked; saveSoon(); seatDrawSide(); } return; }
  if (t.name === 'seat-ex'){ c.opts.extra = t.value; if (t.value === 'fixed' && !c.opts.extraAt){ const b = seatBase(c), M = b && seatModel(b); if (M && M.tables.length) c.opts.extraAt = M.tables[M.tables.length - 1].id; } saveSoon(); seatRender(); return; }
  if (t.id === 'seat-exat'){ c.opts.extraAt = t.value; saveSoon(); seatRender(); return; }
  if (t.id === 'seat-exn'){ c.opts.extraN = +t.value; saveSoon(); seatRender(); return; }
  if (t.id === 'seat-look'){ c.opts.look = +t.value; saveSoon(); return; }
  if (t.id === 'seat-emptyo'){ c.opts.empty = t.value; saveSoon(); return; }
  if (t.id === 'seat-move'){ c.opts.move = t.checked; saveSoon(); return; }
  if (t.id === 'seat-mix'){ c.opts.mix = t.checked; saveSoon(); return; }
  if (t.classList.contains('seat-addn') && t.value){ const L = c.rules[t.dataset.k]; if (!L.some(x => seatNorm(x) === seatNorm(t.value))) L.push(t.value); saveSoon(); seatRender(); return; }
  if (t.id === 'seat-apart-w' && t.value){ const sh = seatShown(c), n = sh && sh.ch.seats[SEAT.selK]; if (n) seatAddPair(c, 'apart', n, t.value); return; }
}
function seatInput(e){ const t = e.target;
  if (t.id === 'seat-tang'){ const room = seatRoom(seatCls()), tb = room && room.tables.find(x => x.id === SEAT.selT), v = parseFloat(t.value); if (tb && isFinite(v)){ tb.ang = ((v % 360) + 360) % 360; saveSoon(); seatDrawStage(); } return; }
  if (t.id === 'seat-rname'){ const room = seatRoom(seatCls()); if (room){ room.name = t.value.trim() || 'My room'; saveSoon(); const o = $(`#seat-room option[value="${CSS.escape(room.id)}"]`); if (o) o.textContent = room.name; } } }
function seatAddPair(c, k, a, b){
  if (!a || !b || seatNorm(a) === seatNorm(b)){ toast('Pick two different students', 'error'); return; }
  const key = seatPK(a, b), other = k === 'apart' ? 'together' : 'apart';
  if (c.rules[other].some(([x, y]) => seatPK(x, y) === key)){ toast(`${a} and ${b} are already in “${other === 'apart' ? 'Keep apart' : 'Seat near each other'}”. Remove that first.`, 'error'); return; }
  if (!c.rules[k].some(([x, y]) => seatPK(x, y) === key)) c.rules[k].push([a, b]);
  saveSoon(); seatRender(); toast(k === 'apart' ? `${a} and ${b} will be kept apart` : `${a} and ${b} will sit near each other`, 'success');
}

/* --- actions --- */
Object.assign(ACT, {
  seating:() => seatOpen(),
  'seat-close':() => seatClose(),
  'seat-tab':b => { S.ui.seatTab = b.dataset.k; saveSoon(); seatDrawSide(); },
  'seat-tpl':async b => { const r = await seatTplDialog(b.dataset.k); if (r){ const c = seatCls(); if (c) c.room = r.id; S.ui.seatRoom = r.id; saveSoon(); } seatRender(); },
  'seat-tpl-over':async () => { const room = seatRoom(seatCls()); if (!room) return; if (room.tables.length && !await confirmBox('Start this room over?', 'Its tables are replaced by the layout you pick. Charts already saved keep their names but may lose seats that no longer exist.', 'Choose a layout')) return; await seatTplDialog('pods', room); SEAT.selT = ''; seatRender(); },
  'seat-edit':() => { SEAT.edit = !SEAT.edit; SEAT.selT = ''; SEAT.selK = ''; if (!SEAT.edit) saveSoon(); seatRender(); },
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
  'seat-add':b => { const c = seatCls(); if (!c) return; const box = b.closest('.seat-add'); seatAddPair(c, b.dataset.k, $('.seat-a1', box).value, $('.seat-a2', box).value); },
  'seat-rm':b => { const c = seatCls(); if (!c) return; c.rules[b.dataset.k].splice(+b.dataset.i, 1); saveSoon(); seatRender(); },
  'seat-rmn':b => { const c = seatCls(); if (!c) return; c.rules[b.dataset.k].splice(+b.dataset.i, 1); saveSoon(); seatRender(); },
  'seat-lock':() => { const c = seatCls(), sh = seatShown(c), n = sh && sh.ch.seats[SEAT.selK]; if (!n) return; const k = seatNorm(n);
    if (c.rules.lock[k] === SEAT.selK) delete c.rules.lock[k]; else c.rules.lock[k] = SEAT.selK; saveSoon(); seatRender(); },
  'seat-unlock-all':() => { const c = seatCls(); if (!c) return; c.rules.lock = {}; saveSoon(); seatRender(); },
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
    room.tables.push(t); SEAT.selT = t.id; saveSoon(); seatRender(); },
  'seat-tn':b => { const room = seatRoom(seatCls()), t = room && room.tables.find(x => x.id === SEAT.selT); if (!t) return; t.n = Math.max(1, Math.min(10, t.n + +b.dataset.d)); if (t.n < 3 && t.shape === 'block' && t.n < 2) t.shape = 'line'; saveSoon(); seatRender(); },
  'seat-tshape':() => { const room = seatRoom(seatCls()), t = room && room.tables.find(x => x.id === SEAT.selT); if (!t) return; t.shape = t.shape === 'block' ? 'line' : 'block'; saveSoon(); seatRender(); },
  'seat-tturn':b => { const room = seatRoom(seatCls()), t = room && room.tables.find(x => x.id === SEAT.selT); if (!t) return; const d = +b.dataset.d;
    t.ang = d ? ((seatAng(t) + d) % 360 + 360) % 360 : Math.round(seatAng(t) / 90) * 90 % 360; saveSoon(); seatRender(); },
  'seat-tdup':() => { const room = seatRoom(seatCls()), t = room && room.tables.find(x => x.id === SEAT.selT); if (!t) return; const [w] = seatTW(t), n = Object.assign({}, t, {id:'t' + Math.random().toString(36).slice(2, 8), x:t.x + w + 1}); room.tables.push(n); SEAT.selT = n.id; saveSoon(); seatRender(); },
  'seat-tdel':() => { const room = seatRoom(seatCls()); if (!room) return; room.tables = room.tables.filter(x => x.id !== SEAT.selT); SEAT.selT = ''; saveSoon(); seatRender(); },
  'seat-room-copy':() => { const room = seatRoom(seatCls()); if (!room) return; const r = {id:uid(), name:room.name + ' (copy)', tables:clone(room.tables).map(t => Object.assign(t, {id:'t' + Math.random().toString(36).slice(2, 8)}))}; seatData().rooms.push(r); const c = seatCls(); if (c) c.room = r.id; saveSoon(); seatRender(); toast('Room copied. Changes now go to the copy.', 'success'); },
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
    <fieldset class="fld m-0"><legend class="fld-l">Board at</legend><div class="flex gap-3"><label class="tog"><input type="radio" name="sp-f" value="0"${S.ui.seatFlip ? '' : ' checked'}><span>The top (students’ view)</span></label><label class="tog"><input type="radio" name="sp-f" value="1"${S.ui.seatFlip ? ' checked' : ''}><span>The bottom (your view)</span></label></div></fieldset>
    <label class="tog"><input type="checkbox" id="sp-list" checked><span>Add an A–Z list of names with table numbers (for a sub)</span></label>
    ${rs.length > 1 ? `<label class="tog"><input type="checkbox" id="sp-all"><span>Every class with a chart, one page each</span></label>` : ''}</div>`,
    actions:[{label:'Cancel', value:null}, {label:'Print', kind:'primary', run:root => ({flip:($('input[name=sp-f]:checked', root) || {}).value === '1', list:$('#sp-list', root).checked, all:!!($('#sp-all', root) || {}).checked})}]});
  if (!r) return;
  const pages = (r.all ? rs : [ro]).map(x => { const c = seatCls(x.id), sh = seatShown(c); return sh && sh.ch.src !== 'import' ? [x, c, sh.ch] : null; }).filter(Boolean);
  if (!pages.length){ toast('No chart to print yet', 'error'); return; }
  $('#page-style').textContent = '@page{size:letter landscape;margin:.4in}' + SEAT_PRINT_CSS;
  $('#print-root').innerHTML = pages.map(([x, c, ch]) => seatPrintPage(x, c, ch, r)).join('');
  printAs(`Seating chart - ${pages.length === 1 ? pages[0][0].name : 'all classes'}`);
  if (framed) toast('If no print dialog opens, this preview frame is blocking it. Open EZA Physics in its own tab to print.', '');
  setTimeout(() => { try { window.print(); } catch { toast('Printing is blocked here.', 'error'); } }, 60);
}
const SEAT_PRINT_CSS = `.spp{page-break-after:always;break-after:page;font-family:Inter,Arial,sans-serif;color:#000}.spp:last-child{page-break-after:auto;break-after:auto}.spp h1{font-size:18pt;margin:0}.spp .sph{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:.12in}.spp .spd{font-size:11pt}
.spr{position:relative;width:10.2in;height:6.7in}.spb{position:absolute;border:1.5pt solid #000;text-align:center;font-size:10pt;font-weight:700;padding:2pt 0;letter-spacing:.06em;text-transform:uppercase}
.spt{position:absolute;border:1pt solid #000;border-radius:5pt}.spt i{position:absolute;top:-1pt;left:3pt;font-style:normal;font-size:8pt;font-weight:700}
.sps{position:absolute;border:1pt solid #000;border-radius:3pt;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.1;font-weight:600;overflow:hidden;padding:1pt}.sps.e{border-style:dashed}
.spl{columns:3;column-gap:.3in;font-size:11pt;margin-top:.1in}.spl div{break-inside:avoid;padding:2pt 0;border-bottom:.5pt solid #999;display:flex;justify-content:space-between;gap:8pt}`;
function seatPrintPage(ro, c, ch, o){
  const room = seatRoomOfChart(c, ch), M = seatModel(room), [x0, y0, x1, y1] = M.box, bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0);
  const top = 0.45, U = Math.min(10.2 / (bw + 0.2), (6.7 - top - 0.1) / (bh + 0.2), 1.5), ox = (10.2 - bw * U) / 2, oy = o.flip ? 0.1 : top;
  const X = (x, w) => ox + (o.flip ? x1 - x - w : x - x0) * U, Y = (y, h) => oy + (o.flip ? y1 - y - h : y - y0) * U, pt = Math.max(7, Math.min(U * 72 * 0.19, 16));
  let h = `<div class="spb" style="left:${ox}in;width:${bw * U}in;top:${o.flip ? oy + bh * U + 0.12 : 0.05}in">Board · front of the room</div>`;
  M.tables.forEach(t => { const [w, hh] = seatTW(t), p = U * 0.08, a = seatAng(t); h += `<div class="spt" style="left:${X(t.x, w) - p}in;top:${Y(t.y, hh) - p}in;width:${w * U + 2 * p}in;height:${hh * U + 2 * p}in${a ? `;transform:rotate(${a}deg)` : ''}">${t.n > 1 ? `<i${a ? ` style="transform:rotate(${-a}deg)"` : ''}>${M.tno[t.id]}</i>` : ''}</div>`; });
  M.seats.forEach(s => { const n = ch.seats[s.k] || ''; h += `<div class="sps${n ? '' : ' e'}" style="left:${X(s.x, 1) + U * 0.06}in;top:${Y(s.y, 1) + U * 0.06}in;width:${U * 0.88}in;height:${U * 0.88}in;font-size:${pt * (s.ang % 90 ? 0.9 : 1)}pt${s.ang ? `;transform:rotate(${s.ang}deg)` : ''}"><span${s.ang ? ` style="transform:rotate(${-s.ang}deg)"` : ''}>${esc(n)}</span></div>`; });
  const list = o.list ? Object.entries(ch.seats).filter(([k]) => M.idx.has(k)).map(([k, n]) => { const s = M.seats[M.idx.get(k)]; return [n, s.size > 1 ? `Table ${s.tn}` : `Desk ${s.tn}`]; }).sort((a, b) => a[0].localeCompare(b[0])) : [];
  return `<section class="spp"><div class="sph"><h1>${esc(ro.name)} seating chart</h1><span class="spd">${esc(ch.label ? ch.label + ' · ' : '')}${esc(seatFmt(ch.at))}</span></div><div class="spr">${h}</div></section>`
    + (list.length ? `<section class="spp"><div class="sph"><h1>${esc(ro.name)}: where each student sits</h1><span class="spd">${esc(seatFmt(ch.at))}</span></div><div class="spl">${list.map(([n, t]) => `<div><span>${esc(n)}</span><b>${t}</b></div>`).join('')}</div></section>` : '');
}
