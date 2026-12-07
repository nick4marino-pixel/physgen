/* Honors Newton's laws problems in the style of the teacher's honors exam: multi-part, show all work,
   free body diagrams, g = 9.81 m/s². Numbers change with every version. Each problem carries a drawing:
   the test shows the situation, and the answer key adds the labeled free body diagram. */
PG_LIBS.push(function(){
  const {P, V, NUM} = pgLibHelpers('h');
  const CH = 'Holt Ch. 4 · Walker Ch. 5–6 · Honors Newton’s laws exam';
  const H = (title, stem, vars, parts, extra) => key => Object.assign(NUM(title, 'spicy', stem, vars, parts, extra)(key), {id:'hx-' + key + '-' + String(title).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48), chapters:CH});
  const Z0 = {tolType:'abs', tol:0.5, roundMode:'dec'};
  // ---------- drawing parts ----------
  const CG = '#dc2626', CN = '#059669', CA = '#1d4ed8', CF = '#b45309', CT = '#7c3aed', GR = '#64748b';
  let n = 0;
  const E = (t, o) => Object.assign({id:'h' + (++n), t}, o);
  const Vc = (x, y, len, ang, label, stroke, o) => E('vector', Object.assign({x, y, len, ang, label, stroke, sw:2.5, lfs:16}, o || {}));
  const KV = (x, y, len, ang, label, stroke, o) => Vc(x, y, len, ang, label, stroke, Object.assign({show:'key'}, o || {}));
  const Bx = (x, y, w, h, label, o) => E('rect', Object.assign({x, y, w, h, label, fill:'#fef3c7', lfs:14}, o || {}));
  const Gd = (x, y, w, o) => E('ground', Object.assign({x, y, w}, o || {}));
  const Tx = (x, y, text, o) => E('text', Object.assign({x, y, text, fs:14}, o || {}));
  const Ac = (x, y, r, a0, a1, label, o) => E('arc', Object.assign({x, y, r, a0, a1, label, sw:1.5, lfs:14}, o || {}));
  const Ln = (x1, y1, x2, y2, o) => E('line', Object.assign({x1, y1, x2, y2, sw:1.5}, o || {}));
  const Rp = (x1, y1, x2, y2) => E('rope', {x1, y1, x2, y2, sw:1.5});
  const IMG = els => ({mode:'drawing', size:'medium', caption:'Not to scale.', drawing:{w:400, h:240, bg:'#ffffff', fit:true, els}});
  const dashA = {dash:'6 4', sw:2};
  // A box on a floor, center (200, 165)
  const floor = label => [Gd(30, 200, 340), Bx(140, 130, 120, 70, ''), Tx(192, 170, label, {anchor:'end', fs:13})];
  const weightNormal = N => [KV(200, 165, 70, 270, 'F_g', CG), KV(200, 165, N, 90, 'F_N', CN)];
  // A rope pulling up and to the right from the box's right side
  const ropeUp = (label, comps) => [Vc(260, 145, 85, 30, label, CA), Ac(260, 145, 34, 0, 30, 'θ'), Ln(260, 145, 340, 145, {dash:'4 4', sw:1, stroke:GR, show:'exam'})]
    .concat(comps ? [KV(260, 145, 85, 30, '', CA, {comps:true, cxl:'F_Ax', cyl:'F_Ay'})] : []);
  // A push down and to the right onto the box's top-left corner
  const pushDown = label => [Vc(70, 91, 82, -32, label, CA, {lpos:'tail', lgap:-14}), Ac(70, 91, 30, -32, 0, 'θ'), Ln(70, 91, 130, 91, {dash:'4 4', sw:1, stroke:GR, show:'exam'}), KV(70, 91, 82, -32, '', CA, {comps:true, cxl:'F_Ax', cyl:'F_Ay'})];
  const fricL = (label, len) => KV(140, 186, len || 45, 180, label, CF);
  // A person on a scale inside an elevator car
  const elevator = () => [Ln(185, 4, 185, 30, {sw:2}), Bx(110, 30, 150, 178, '', {fill:'#f8fafc'}), E('ellipse', {x:172, y:76, w:26, h:26, fill:'#fde68a', sw:2}), Bx(165, 102, 40, 94, '', {fill:'#fde68a'}), Bx(150, 196, 70, 12, '', {fill:'#94a3b8'})];
  const dotFBD = (x, title, nExpr, gLen) => [E('dot', {x, y:118, r:5, show:'key'}), KV(x, 118, 55, 90, 'F_N', CN, {lenExpr:nExpr}), KV(x, 118, gLen || 55, 270, 'F_g', CG), Tx(x, 222, title, {anchor:'middle', show:'key'})];
  const tFBD = (x, title, tExpr) => [E('dot', {x, y:118, r:5, show:'key'}), KV(x, 118, 55, 90, 'F_T', CT, {lenExpr:tExpr}), KV(x, 118, 55, 270, 'F_g', CG), Tx(x, 222, title, {anchor:'middle', show:'key'})];
  // A block on a 30° ramp (drawn at 30°; the label gives the real angle), block center (185.9, 112.7)
  const ramp = () => [E('incline', {x:40, y:220, w:300, ang:30, label:'{th}°'}), Bx(155.9, 92.7, 60, 40, '', {rot:30})];
  // Drawn at 30°, F_g = 70 splits into 60.6 into the ramp (so F_N = 60) and 35 down the slope, which friction is sized against
  const rampKey = (fAng, fLabel, fLen) => [KV(185.9, 112.7, 70, 270, 'F_g', CG), KV(185.9, 112.7, 60, 120, 'F_N', CN)].concat(fAng == null ? [] : [KV(192.9, 124.8, fLen || 35, fAng, fLabel, CF)]);

  return {
    forces:[
      // ---------- the teacher's own honors exam problems, with new numbers each version ----------
      H('Bathroom scale in an elevator, both directions', 'A {m} kg passenger stands on a calibrated bathroom scale inside an elevator. Draw a free body diagram for each scenario and determine what the scale reads when the elevator is:',
        [V('m', 55, 95, 0.5, 'kg', 1), V('a1', 1, 3, 0.05, 'm/s²', 2), V('a2', 1, 3, 0.05, 'm/s²', 2)],
        [P('a', 'Accelerating upward at {a1} m/s².', 'm*(9.81 + a1)', 'N', 3, 3), P('b', 'Accelerating downward at {a2} m/s².', 'm*(9.81 - a2)', 'N', 3, 3)],
        {hint:'The scale reads the normal force. Take up as positive and write ΣF = F_N − mg = ma.', explanation:'Take up as positive: F_N − mg = ma. (a) a = +{a1} m/s², so F_N = m(g + a), more than the passenger’s weight of {=m*9.81:0} N. (b) a = −{a2} m/s², so F_N = m(g − a), less than the weight. The free body diagram has only two forces: F_N up from the scale and F_g down.',
          image:IMG(elevator().concat(dotFBD(330, '(a)', '55*(9.81 + a1)/9.81'), dotFBD(415, '(b)', '55*(9.81 - a2)/9.81')))}),
      H('Crate pulled by a slanted rope on a frictionless floor', 'A worker pulls a crate across a smooth, frictionless warehouse floor using a rope angled at θ = {th}° above the horizontal. As the crate accelerates to the right at {a} m/s², the horizontal net force acting on the crate is {F} N.',
        [V('th', 25, 45, 0.5, '°', 1), V('a', 1.5, 3.5, 0.05, 'm/s²', 2), V('F', 40, 90, 0.5, 'N', 1)],
        [P('a', 'Calculate the mass of the crate.', 'F/a', 'kg', 3, 2),
          P('b', 'Draw a complete, labeled free body diagram for the crate, and calculate the magnitude of the total pulling force on the rope.', 'F/cosd(th)', 'N', 3, 3),
          P('c', 'Calculate the vertical component of the pulling force.', 'ans_b*sind(th)', 'N', 3, 1),
          P('d', 'Calculate the normal force exerted by the floor on the crate.', 'ans_a*9.81 - ans_c', 'N', 3, 2)],
        {hint:'The floor is frictionless, so the only horizontal force is the horizontal component of the pull: F_A cos θ = F_net,x.', explanation:'m = F_net/a. Only the rope has a horizontal part, so F_A cos θ = F_net,x and F_A = F_net,x / cos θ. Vertically the crate does not accelerate: F_N + F_A sin θ − mg = 0, so F_N = mg − F_A sin θ. The rope lifts a little, so the floor pushes up less than the crate’s weight.',
          image:IMG(floor('crate').concat(ropeUp('F_A', true), [Vc(60, 112, 50, 0, 'a', GR, dashA)], weightNormal(45)))}),
      H('Crate sliding to a stop on a rough floor', 'After being given a brief shove, a {m} kg wooden crate is sliding to the right across a rough horizontal warehouse floor with nothing pushing or pulling it. As it slides, the crate slows down at a rate of {a} m/s².',
        [V('m', 8, 30, 0.5, 'kg', 1), V('a', 1, 4, 0.05, 'm/s²', 2)],
        [P('a', 'Draw a complete, labeled free body diagram for the crate while it is sliding to the right and slowing down. Then calculate the normal force exerted by the floor on the crate.', 'm*9.81', 'N', 3, 3),
          P('b', 'Calculate the magnitude of the kinetic friction force acting on the crate.', 'm*a', 'N', 3, 2),
          P('c', 'Calculate the coefficient of kinetic friction between the crate and the floor.', 'ans_b/ans_a', '', 3, 2)],
        {hint:'Nothing pushes the crate forward. Friction is the only horizontal force, so it is the net force.', explanation:'Vertically: F_N = mg. Horizontally, friction is the only force, so F_fk = ma. Then μₖ = F_fk / F_N = a/g. There is no forward force on the diagram: the crate keeps sliding because of its inertia, not because something pushes it.',
          image:IMG(floor('{m} kg').concat([Vc(265, 150, 50, 0, 'v', GR, {sw:2})], weightNormal(70), [fricL('F_fk', 50), KV(140, 112, 45, 180, 'a', GR, dashA)]))}),
      H('Pushing down on a crate that will not budge', 'A worker pushes forward and downward on a {m} kg crate sitting at rest on a rough horizontal warehouse floor where μₛ = {mus}. The worker applies a constant push of {F} N directed at θ = {th}° below the horizontal, yet the crate does not move.',
        [V('m', 20, 40, 0.5, 'kg', 1), V('mus', 0.4, 0.7, 0.05, '', 2), V('F', 80, 180, 5, 'N', 1), V('th', 20, 40, 1, '°', 1)],
        [P('a', 'Draw a complete, labeled free body diagram for the crate, and calculate the horizontal component of the worker’s push.', 'F*cosd(th)', 'N', 3, 3),
          P('b', 'Calculate the vertical component of the worker’s push.', 'F*sind(th)', 'N', 3, 1),
          P('c', 'Calculate the normal force exerted by the floor on the crate.', 'm*9.81 + ans_b', 'N', 3, 2),
          P('d', 'Calculate the maximum possible static friction force, and show mathematically why the crate remains at rest.', 'mus*ans_c', 'N', 3, 2),
          P('e', 'Determine the actual size of the static friction force acting on the crate right now, and justify your answer using Newton’s first law.', 'ans_a', 'N', 3, 2)],
        {constraint:'F*cosd(th) < mus*(m*9.81 + F*sind(th)) - 5', hint:'Pushing down presses the crate into the floor, so the normal force is more than mg.', explanation:'F_N = mg + F sin θ. The crate stays put because the horizontal push, {=F*cosd(th):1} N, is less than F_fs,max = μₛF_N = {=mus*(m*9.81 + F*sind(th)):1} N. The crate is at rest, so by Newton’s first law the net force is zero, and static friction exactly matches the horizontal push. It is not at its maximum.',
          image:IMG(floor('{m} kg').concat(pushDown('F_A'), weightNormal(113.5), [fricL('F_fs', 69.5)]))}),
      H('Two crates tied together on a rough floor', 'Two crates rest on a rough horizontal warehouse floor where μₖ = {muk} for both crates. Block A ({mA} kg) is connected to block B ({mB} kg) by a rope. A worker pulls block B to the right with a constant horizontal force of {F} N, causing both crates to accelerate together to the right.',
        [V('muk', 0.15, 0.35, 0.01, '', 2), V('mA', 5, 10, 0.5, 'kg', 1), V('mB', 10, 16, 0.5, 'kg', 1), V('F', 70, 150, 5, 'N', 1)],
        [P('a', 'Draw two separate, clearly labeled free body diagrams, one for block A and one for block B. Then calculate the acceleration of the two-crate system.', '(F - muk*(mA + mB)*9.81)/(mA + mB)', 'm/s²', 3, 4),
          P('b', 'Calculate the tension in the rope connecting block A and block B.', 'mA*ans_a + muk*mA*9.81', 'N', 3, 2)],
        {constraint:'F > muk*(mA + mB)*9.81 + 10', hint:'Treat both crates as one system first. The rope tension is an internal force and cancels.', explanation:'System: F − μₖ(m_A + m_B)g = (m_A + m_B)a. Block A alone: the rope pulls it forward and friction pulls back, so F_T − μₖm_A g = m_A a. A neat check: F_T = F × m_A/(m_A + m_B), which does not depend on friction at all.',
          image:IMG([Gd(10, 200, 440), Bx(30, 150, 70, 50, ''), Tx(36, 143, 'A'), Rp(100, 178, 290, 178), Bx(290, 140, 90, 60, ''), Tx(296, 133, 'B'), Vc(380, 170, 70, 0, 'F_A', CA),
            KV(65, 175, 45, 90, 'F_N', CN), KV(65, 175, 45, 270, 'F_g', CG), KV(100, 164, 35, 0, 'F_T', CT), KV(30, 190, 22, 180, 'F_fk', CF),
            KV(335, 170, 55, 90, 'F_N', CN), KV(335, 170, 55, 270, 'F_g', CG), KV(290, 160, 35, 180, 'F_T', CT), KV(290, 192, 28, 180, 'F_fk', CF)])}),

      // ---------- more problems in the same style ----------
      H('Elevator cable tension, start to stop', 'An elevator car and its riders have a total mass of {M} kg. Starting from rest, the car speeds up going upward at {a1} m/s², rides at a constant speed, then slows to a stop at {a2} m/s².',
        [V('M', 800, 1600, 50, 'kg', 0), V('a1', 0.8, 2, 0.05, 'm/s²', 2), V('a2', 0.8, 2, 0.05, 'm/s²', 2)],
        [P('a', 'Draw a free body diagram for the car while it speeds up. Calculate the tension in the cable.', 'M*(9.81 + a1)', 'N', 3, 3),
          P('b', 'Calculate the tension while the car moves at constant speed.', 'M*9.81', 'N', 3, 1),
          P('c', 'Calculate the tension while the car slows to a stop going up.', 'M*(9.81 - a2)', 'N', 3, 2)],
        {hint:'Slowing down while moving up means the acceleration points down.', explanation:'Up is positive: F_T − Mg = Ma. Speeding up going up, a = +{a1} m/s². At constant speed, a = 0, so F_T = Mg. Slowing down going up, a = −{a2} m/s², so the cable pulls less than the car’s weight.',
          image:IMG([Ln(130, 4, 130, 40, {sw:2}), Bx(60, 40, 140, 150, 'elevator', {fill:'#f8fafc'})].concat(tFBD(260, '(a)', '55*(9.81 + a1)/9.81'), tFBD(335, '(b)', '55'), tFBD(410, '(c)', '55*(9.81 - a2)/9.81')))}),
      H('What the elevator scale tells you', 'A {m} kg student stands on a bathroom scale in an elevator. As the elevator starts moving, the scale reads {R1} N. Later in the trip, the scale reads {R2} N.',
        [V('m', 50, 80, 0.5, 'kg', 1), V('R1', 550, 1050, 5, 'N', 0), V('R2', 300, 760, 5, 'N', 0)],
        [P('a', 'Draw a free body diagram for the student during the first reading. Calculate the elevator’s acceleration then. (Use + for up and − for down.)', 'R1/m - 9.81', 'm/s²', 3, 3),
          P('b', 'Calculate the acceleration during the second reading. (Use + for up and − for down.)', 'R2/m - 9.81', 'm/s²', 3, 2),
          P('c', 'If the cable snapped and the elevator fell freely, what would the scale read?', '0', 'N', 0, 1, Z0)],
        {constraint:'R1 > m*9.81 + 40 && R1 < m*9.81 + 250 && R2 < m*9.81 - 40 && R2 > m*9.81 - 250', hint:'The scale reads F_N. Solve F_N − mg = ma for a.', explanation:'a = F_N/m − g. A reading above the student’s weight ({=m*9.81:0} N) means the acceleration points up: speeding up going up, or slowing down going down. A reading below the weight means it points down. In free fall the scale and the student fall together, so the scale reads zero.',
          image:IMG(elevator().concat(dotFBD(330, 'first reading', '55*R1/(m*9.81)')))}),
      H('Dragging a kayak across the sand', 'A camper drags a {m} kg kayak across a level, sandy beach with a rope held at {th}° above the horizontal. The tension in the rope is {F} N, and μₖ = {muk} between the kayak and the sand.',
        [V('m', 15, 30, 0.5, 'kg', 1), V('th', 20, 45, 1, '°', 1), V('F', 60, 150, 2, 'N', 1), V('muk', 0.25, 0.45, 0.01, '', 2)],
        [P('a', 'Draw a complete, labeled free body diagram for the kayak. Calculate the normal force on the kayak.', 'm*9.81 - F*sind(th)', 'N', 3, 3),
          P('b', 'Calculate the kinetic friction force on the kayak.', 'muk*ans_a', 'N', 3, 1),
          P('c', 'Calculate the kayak’s acceleration.', '(F*cosd(th) - ans_b)/m', 'm/s²', 3, 2),
          P('d', 'If the camper pulled horizontally with the same tension, what would the acceleration be?', '(F - muk*m*9.81)/m', 'm/s²', 3, 2)],
        {constraint:'F*cosd(th) > muk*(m*9.81 - F*sind(th)) + 5 && F*sind(th) < m*9.81 - 20 && F > muk*m*9.81 + 5', hint:'The rope pulls partly upward, so the sand does not have to hold up the kayak’s full weight.', explanation:'Vertically: F_N = mg − F sin θ. Friction: F_fk = μₖF_N. Horizontally: F cos θ − F_fk = ma. Pulling horizontally gives more forward force but more friction too, so compare the two answers to see which wins for these numbers.',
          image:IMG(floor('kayak').concat(ropeUp('F_T', true), weightNormal(45), [fricL('F_fk', 40)]))}),
      H('Pushing a dresser at constant velocity', 'A mover pushes a {m} kg dresser across a wooden floor at constant velocity. The push is directed {th}° below the horizontal, and μₖ = {muk} between the dresser and the floor.',
        [V('m', 30, 70, 0.5, 'kg', 1), V('th', 15, 40, 1, '°', 1), V('muk', 0.2, 0.45, 0.01, '', 2)],
        [P('a', 'Draw a complete, labeled free body diagram for the dresser and write ΣFₓ = 0 and ΣF_y = 0. Solve them for the size of the push.', 'muk*m*9.81/(cosd(th) - muk*sind(th))', 'N', 3, 4),
          P('b', 'Calculate the normal force on the dresser.', 'm*9.81 + ans_a*sind(th)', 'N', 3, 1),
          P('c', 'How much less force would the mover need if the push were horizontal?', 'ans_a - muk*m*9.81', 'N', 3, 2, {tol:1, tolType:'abs'})],
        {hint:'Constant velocity means zero net force in both directions. The normal force depends on the push, so solve the two equations together.', explanation:'ΣF_y = 0: F_N = mg + F sin θ. ΣFₓ = 0: F cos θ = μₖF_N = μₖ(mg + F sin θ). Solve for F: F = μₖmg / (cos θ − μₖ sin θ). Pushing downward adds to the normal force and so to the friction, which wastes effort.',
          image:IMG(floor('{m} kg').concat(pushDown('F_A'), weightNormal(113.5), [fricL('F_fk', 69.5)]))}),
      H('Finding μₖ from a steady angled pull', 'A student drags a {m} kg duffel bag across a gym floor at constant velocity by pulling its strap with {F} N at {th}° above the horizontal.',
        [V('m', 10, 25, 0.5, 'kg', 1), V('F', 30, 90, 2, 'N', 1), V('th', 20, 45, 1, '°', 1)],
        [P('a', 'Draw a complete, labeled free body diagram for the bag. Calculate the normal force on the bag.', 'm*9.81 - F*sind(th)', 'N', 3, 3),
          P('b', 'Calculate the kinetic friction force on the bag.', 'F*cosd(th)', 'N', 3, 2),
          P('c', 'Calculate the coefficient of kinetic friction.', 'ans_b/ans_a', '', 3, 2)],
        {constraint:'F*sind(th) < m*9.81 - 20 && F*cosd(th)/(m*9.81 - F*sind(th)) > 0.1 && F*cosd(th)/(m*9.81 - F*sind(th)) < 0.8', hint:'Constant velocity: the horizontal part of the pull exactly balances friction.', explanation:'Vertically: F_N = mg − F sin θ. Constant velocity means F_fk = F cos θ. Then μₖ = F_fk / F_N. A common mistake is to use F_N = mg, which ignores the upward part of the pull.',
          image:IMG(floor('bag').concat(ropeUp('F_A', true), weightNormal(45), [fricL('F_fk', 73.6)]))}),
      H('Pulling a wagon at a steady speed', 'You pull a {m} kg wagon at constant velocity across a level parking lot by its handle, which makes {th}° with the horizontal. Rolling resistance acts like friction with μ = {mu}.',
        [V('m', 15, 50, 1, 'kg', 1), V('th', 20, 50, 1, '°', 1), V('mu', 0.05, 0.25, 0.01, '', 2)],
        [P('a', 'Draw a complete, labeled free body diagram for the wagon. Write ΣFₓ = 0 and ΣF_y = 0, and solve for the pulling force.', 'mu*m*9.81/(cosd(th) + mu*sind(th))', 'N', 3, 4),
          P('b', 'Calculate the normal force on the wagon.', 'm*9.81 - ans_a*sind(th)', 'N', 3, 1),
          P('c', 'How much force would you need if you pulled horizontally instead?', 'mu*m*9.81', 'N', 3, 2)],
        {hint:'The upward part of your pull lightens the load on the ground, which reduces the resistance.', explanation:'ΣF_y = 0: F_N = mg − F sin θ. ΣFₓ = 0: F cos θ = μ(mg − F sin θ). So F = μmg / (cos θ + μ sin θ). Pulling at an angle takes a little less force than pulling horizontally, because it reduces the normal force.',
          image:IMG(floor('wagon').concat(ropeUp('F_A', true), weightNormal(45), [fricL('F_f', 73.6)]))}),
      H('Box resting on a ramp', 'A {m} kg box rests on a ramp tilted {th}° above the horizontal. The coefficient of static friction between the box and the ramp is μₛ = {mus}, and the box does not slide.',
        [V('m', 5, 25, 0.5, 'kg', 1), V('th', 10, 30, 1, '°', 0), V('mus', 0.5, 0.9, 0.05, '', 2)],
        [P('a', 'Draw a complete, labeled free body diagram for the box, using axes parallel and perpendicular to the ramp. Calculate the component of gravity along the ramp.', 'm*9.81*sind(th)', 'N', 3, 3),
          P('b', 'Calculate the normal force on the box.', 'm*9.81*cosd(th)', 'N', 3, 1),
          P('c', 'Calculate the maximum static friction force, and show why the box stays put.', 'mus*ans_b', 'N', 3, 2),
          P('d', 'What is the actual static friction force on the box?', 'ans_a', 'N', 3, 1),
          P('e', 'At what ramp angle would the box just begin to slide?', 'atand(mus)', '°', 3, 2)],
        {constraint:'tand(th) < mus - 0.08', hint:'Tilt your axes: gravity splits into mg sin θ down the ramp and mg cos θ into the ramp.', explanation:'Along the ramp, gravity’s component is mg sin θ; into the ramp it is mg cos θ, so F_N = mg cos θ. Since mg sin θ is less than μₛF_N, the box stays put and friction equals mg sin θ exactly. It slips when tan θ = μₛ, so θ = tan⁻¹(μₛ), whatever the mass.',
          image:IMG(ramp().concat(rampKey(30, 'F_fs', 35)))}),
      H('Toboggan sliding down a snowy hill', 'A {m} kg toboggan with its rider slides down a snowy hill inclined at {th}°. The coefficient of kinetic friction is μₖ = {muk}. It starts from rest at the top.',
        [V('m', 40, 90, 1, 'kg', 1), V('th', 15, 35, 1, '°', 0), V('muk', 0.05, 0.25, 0.01, '', 2), V('d', 20, 80, 5, 'm', 0)],
        [P('a', 'Draw a complete, labeled free body diagram for the toboggan. Calculate the normal force.', 'm*9.81*cosd(th)', 'N', 3, 3),
          P('b', 'Calculate the kinetic friction force.', 'muk*ans_a', 'N', 3, 1),
          P('c', 'Calculate the acceleration down the hill.', '9.81*sind(th) - ans_b/m', 'm/s²', 3, 2),
          P('d', 'How fast is it going after sliding {d} m?', 'sqrt(2*ans_c*d)', 'm/s', 3, 2)],
        {constraint:'9.81*(sind(th) - muk*cosd(th)) > 0.8', hint:'Friction points up the slope, opposite the motion.', explanation:'F_N = mg cos θ, and F_fk = μₖF_N points up the slope. Along the slope: mg sin θ − μₖmg cos θ = ma, so a = g(sin θ − μₖ cos θ). The mass cancels. Then v² = 2ad from rest.',
          image:IMG(ramp().concat(rampKey(30, 'F_fk', 22)))}),
      H('Pushing a crate up a loading ramp', 'A worker pushes a {m} kg crate up a loading ramp inclined at {th}° at constant speed. The push is parallel to the ramp, and μₖ = {muk}.',
        [V('m', 10, 40, 1, 'kg', 1), V('th', 15, 35, 1, '°', 0), V('muk', 0.15, 0.4, 0.01, '', 2)],
        [P('a', 'Draw a complete, labeled free body diagram for the crate. Calculate the normal force.', 'm*9.81*cosd(th)', 'N', 3, 3),
          P('b', 'Calculate the kinetic friction force.', 'muk*ans_a', 'N', 3, 1),
          P('c', 'How hard must the worker push?', 'm*9.81*sind(th) + ans_b', 'N', 3, 2),
          P('d', 'The worker suddenly lets go while the crate is still sliding up. What is the size of its acceleration then?', '9.81*sind(th) + ans_b/m', 'm/s²', 3, 2)],
        {hint:'The crate moves up the ramp, so kinetic friction points down the ramp, the same way as the downhill part of gravity.', explanation:'F_N = mg cos θ. Moving up, friction points down the slope, so the push must balance mg sin θ + μₖmg cos θ. After letting go, both of those forces point down the slope: a = g(sin θ + μₖ cos θ), directed down the ramp, so the crate slows quickly.',
          image:IMG(ramp().concat([Vc(105.7, 159.2, 60, 30, 'F_A', CA, {lpos:'mid'})], rampKey(210, 'F_fk', 25)))}),
      H('Two boxes pushed side by side', 'Two boxes sit side by side on a floor where μₖ = {muk}. A worker pushes box A ({mA} kg) to the right with a horizontal force of {F} N, and box A pushes on box B ({mB} kg). Both slide together.',
        [V('muk', 0.1, 0.3, 0.01, '', 2), V('mA', 8, 20, 0.5, 'kg', 1), V('mB', 4, 12, 0.5, 'kg', 1), V('F', 80, 200, 5, 'N', 1)],
        [P('a', 'Draw a free body diagram for box B. Then calculate the acceleration of the boxes.', '(F - muk*(mA + mB)*9.81)/(mA + mB)', 'm/s²', 3, 3),
          P('b', 'Calculate the force that box A exerts on box B.', 'mB*ans_a + muk*mB*9.81', 'N', 3, 2),
          P('c', 'If the worker pushed on box B from the other side with the same force, what would the contact force between the boxes be?', 'mA*F/(mA + mB)', 'N', 3, 2)],
        {constraint:'F > muk*(mA + mB)*9.81 + 15', hint:'For the whole system, the contact forces are internal. For box B alone, the push from A is the only forward force.', explanation:'System: F − μₖ(m_A + m_B)g = (m_A + m_B)a. Box B: F_AB − μₖm_B g = m_B a. This works out to F_AB = F × m_B/(m_A + m_B), so the contact force is bigger when the push is on the lighter box’s far side, because then it has to move the heavier box.',
          image:IMG([Gd(20, 200, 380), Bx(110, 140, 80, 60, '', {fill:'#fef3c7'}), Tx(116, 132, 'A'), Bx(190, 150, 80, 50, '', {fill:'#e0e7ff'}), Tx(196, 142, 'B'), Vc(30, 170, 75, 0, 'F_A', CA),
            KV(230, 172, 50, 0, 'F_AB', CA), KV(230, 192, 30, 180, 'F_fk', CF), KV(230, 172, 40, 90, 'F_N', CN), KV(230, 172, 40, 270, 'F_g', CG)])}),
      H('Three crates in a row', 'Three crates are tied in a line by two ropes on a frictionless floor: crate 1 ({m1} kg), crate 2 ({m2} kg), and crate 3 ({m3} kg). A forklift pulls crate 3 forward with a horizontal force of {F} N.',
        [V('m1', 5, 15, 0.5, 'kg', 1), V('m2', 5, 15, 0.5, 'kg', 1), V('m3', 5, 15, 0.5, 'kg', 1), V('F', 60, 200, 5, 'N', 1)],
        [P('a', 'Calculate the acceleration of the crates.', 'F/(m1 + m2 + m3)', 'm/s²', 3, 2),
          P('b', 'Calculate the tension in the rope between crates 1 and 2.', 'm1*ans_a', 'N', 3, 2),
          P('c', 'Draw a complete, labeled free body diagram for crate 2. Calculate the tension in the rope between crates 2 and 3.', '(m1 + m2)*ans_a', 'N', 3, 3)],
        {hint:'Each rope only has to accelerate the crates behind it.', explanation:'All three crates share a = F/(m₁ + m₂ + m₃). The first rope pulls only crate 1: F_T1 = m₁a. The second rope pulls crates 1 and 2: F_T2 = (m₁ + m₂)a. On crate 2’s diagram, F_T2 pulls forward and F_T1 pulls back, and the difference is m₂a.',
          image:IMG([Gd(0, 200, 440), Bx(10, 155, 60, 45, ''), Tx(16, 148, '1'), Rp(70, 178, 150, 178), Bx(150, 150, 70, 50, ''), Tx(156, 143, '2'), Rp(220, 178, 300, 178), Bx(300, 145, 80, 55, ''), Tx(306, 138, '3'), Vc(380, 172, 55, 0, 'F', CA),
            KV(150, 165, 30, 180, 'F_T1', CT), KV(220, 165, 35, 0, 'F_T2', CT, {lenExpr:'min(75, 30*(m1 + m2)/m1)'}), KV(185, 175, 45, 90, 'F_N', CN), KV(185, 175, 45, 270, 'F_g', CG)])}),
      H('Atwood machine released from rest', 'Two masses, {m1} kg and {m2} kg, hang from the ends of a light rope over a frictionless pulley. The system starts from rest with the heavier mass {h} m above the floor.',
        [V('m1', 3, 8, 0.5, 'kg', 1), V('m2', 2, 6, 0.5, 'kg', 1), V('h', 0.5, 2, 0.1, 'm', 2)],
        [P('a', 'Draw a free body diagram for each mass. Calculate the size of the acceleration.', '(m1 - m2)*9.81/(m1 + m2)', 'm/s²', 3, 3),
          P('b', 'Calculate the tension in the rope.', '2*m1*m2*9.81/(m1 + m2)', 'N', 3, 2),
          P('c', 'How long does the heavier mass take to reach the floor?', 'sqrt(2*h/ans_a)', 's', 3, 2),
          P('d', 'How fast is it moving just before it lands?', 'ans_a*ans_c', 'm/s', 3, 1)],
        {constraint:'m1 > m2 + 0.5', hint:'The same rope pulls up on both masses with the same tension. Write ΣF = ma for each mass, with each one’s direction of motion as positive.', explanation:'Heavier mass: m₁g − F_T = m₁a. Lighter mass: F_T − m₂g = m₂a. Adding them: a = (m₁ − m₂)g/(m₁ + m₂). Then F_T = m₂(g + a). Constant acceleration from rest: h = ½at², and v = at.',
          image:IMG([Gd(130, 8, 140, {rot:180}), E('pulley', {x:200, y:60, r:26, mount:26}), Rp(174, 60, 174, 150), Rp(226, 60, 226, 120), Bx(149, 150, 50, 50, '{m1} kg', {lfs:11}), Bx(201, 120, 50, 60, '{m2} kg', {lfs:11}), Gd(110, 250, 180), E('dim', {x1:135, y1:200, x2:135, y2:250, label:'h', sw:1.5}),
            KV(188, 162, 40, 90, 'F_T', CT), KV(160, 190, 55, 270, 'F_g', CG, {lenExpr:'min(58, 40*(m1 + m2)/(2*m2))'}), KV(240, 132, 40, 90, 'F_T', CT), KV(212, 170, 30, 270, 'F_g', CG, {lenExpr:'40*(m1 + m2)/(2*m1)'})])}),
      H('Crate in a pickup truck bed', 'A {m} kg crate rests in the bed of a pickup truck. The coefficient of static friction between the crate and the bed is μₛ = {mus}. The truck speeds up from a stoplight at {a} m/s², and the crate does not slide.',
        [V('m', 10, 60, 1, 'kg', 1), V('mus', 0.3, 0.6, 0.05, '', 2), V('a', 1, 3, 0.1, 'm/s²', 1), V('v', 10, 20, 1, 'm/s', 0)],
        [P('a', 'Draw a complete, labeled free body diagram for the crate. Calculate the friction force on it.', 'm*a', 'N', 3, 3),
          P('b', 'What is the greatest acceleration the truck can have without the crate sliding?', 'mus*9.81', 'm/s²', 3, 2),
          P('c', 'At that greatest acceleration, how long would the truck take to reach {v} m/s from rest?', 'v/ans_b', 's', 3, 1)],
        {constraint:'a < mus*9.81 - 0.5', hint:'Which force makes the crate speed up along with the truck? It must point forward.', explanation:'Static friction is the only horizontal force on the crate, and it points forward, the same way the crate accelerates: F_fs = ma. It can be at most μₛmg, so a_max = μₛg, no matter how heavy the crate is.',
          image:IMG([Gd(20, 200, 380), E('cart', {x:90, y:130, w:240, h:70, fill:'#dbeafe', label:''}), Bx(150, 82, 100, 48, ''), Tx(198, 110, '{m} kg', {anchor:'end', fs:12}), Vc(345, 108, 45, 0, 'a', GR, dashA),
            KV(212, 106, 50, 90, 'F_N', CN), KV(212, 106, 50, 270, 'F_g', CG), KV(250, 122, 45, 0, 'F_fs', CF)])}),
      H('Stacked blocks pulled together', 'A {m1} kg block rests on top of a {m2} kg block. The bottom block sits on a frictionless table, and μₛ = {mus} between the two blocks. A horizontal force pulls the bottom block to the right.',
        [V('m1', 1, 5, 0.5, 'kg', 1), V('m2', 3, 10, 0.5, 'kg', 1), V('mus', 0.3, 0.7, 0.05, '', 2), V('F', 5, 40, 1, 'N', 0)],
        [P('a', 'Draw a free body diagram for each block. What is the greatest acceleration the top block can have without slipping?', 'mus*9.81', 'm/s²', 3, 3),
          P('b', 'What is the largest pull on the bottom block that keeps the blocks moving together?', '(m1 + m2)*mus*9.81', 'N', 3, 2),
          P('c', 'If the pull is {F} N, what friction force acts on the top block?', 'm1*F/(m1 + m2)', 'N', 3, 2)],
        {constraint:'F < (m1 + m2)*mus*9.81 - 2', hint:'Only static friction from the bottom block can speed up the top block.', explanation:'The top block’s only horizontal force is static friction, so its acceleration is at most μₛg. Both blocks then share that acceleration: F_max = (m₁ + m₂)μₛg. For a smaller pull, a = F/(m₁ + m₂), and friction on the top block is m₁a. The bottom block feels the same friction pointing backward (Newton’s third law).',
          image:IMG([Gd(30, 200, 340), Bx(120, 150, 160, 50, '', {fill:'#e0e7ff'}), Tx(250, 182, 'm_2'), Bx(160, 105, 80, 45, ''), Tx(166, 133, 'm_1'), Vc(280, 175, 70, 0, 'F', CA),
            KV(212, 127, 30, 90, 'F_N1', CN), KV(212, 127, 30, 270, 'F_g1', CG), KV(240, 140, 40, 0, 'F_fs', CF), KV(120, 186, 35, 180, 'F_fs', CF),
            KV(146, 151, 30, 270, 'F_N1', CN, {lpos:'tail'}), KV(128, 175, 70, 90, 'F_N2', CN, {lenExpr:'min(60, max(18, 34*m2/m1)) + 30'}), KV(128, 175, 40, 270, 'F_g2', CG, {lenExpr:'min(60, max(18, 34*m2/m1))'})])}),
    ].map(f => f('forces')),
  };
});
