/* Worked solutions for the problems that come with PhysGen, by question id. A calculation part gets its steps as one string
   (see the notes on p.sol in core.js): the idea in words on the first line, then one step per line. x: replaces a question's
   explanation, why: the choices' reasons, and sym: shows a variable as another symbol in the steps. Every step is checked against the answer key on hundreds of random versions before it ships. */
var SOLN = typeof SOLN !== 'undefined' ? SOLN : {};
function SOL(o){ Object.assign(SOLN, o); }
// Give a question from the library its worked solution
function solApply(q){
  const e = q && SOLN[q.id]; if (!e) return q;
  if (Array.isArray(q.parts)) q.parts = q.parts.map(p => p && typeof e[p.label] === 'string' ? Object.assign({}, p, {sol:e[p.label]}) : p);
  if (typeof e.x === 'string') q.explanation = e.x;
  if (e.sym && Array.isArray(q.vars)) q.vars = q.vars.map(v => v && Object.prototype.hasOwnProperty.call(e.sym, v.name) ? Object.assign({}, v, {sym:e.sym[v.name]}) : v);   // show a variable as another symbol (t1 → θ₁)
  if (Array.isArray(e.why) && Array.isArray(q.options)) q.options = q.options.map((o, i) => typeof e.why[i] === 'string' ? Object.assign({}, o, {why:e.why[i]}) : o);
  return q;
}
