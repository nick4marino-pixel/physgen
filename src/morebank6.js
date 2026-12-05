/* Work & Energy, more kinds of questions: energy bar charts (LOL charts), energy graphs, pie charts, written explanations
   with rubrics, fill in the blank and matching. All are original EZA Physics questions. They join the library like the others,
   so every teacher's bank gets them once (syncTextbook in ui.js). */
PG_LIBS.push(function(){
  const {P, V, O, NUM, MC, lib} = pgLibHelpers('f');
  const id = title => key => `xb-${key}-` + title;
  const BARS = (spec, caption, extra) => ({mode:'bars', size:'medium', caption:caption || '', bars:Object.assign({spec}, extra || {})});
  const GRAPH = (xLabel, yLabel, points, caption) => ({mode:'graph', size:'medium', caption:caption || '', graph:{xLabel, yLabel, points, xMax:'', yMax:'', dots:true}});
  const SA = (slug, title, level, stem, modelAnswer, rubric, extra) => key => Object.assign({id:id(slug)(key), title, type:'short-answer', level, stem, modelAnswer, rubric, lines:6, points:rubric.reduce((a, r) => a + r.pts, 0)}, extra || {});
  const FB = (slug, title, level, stem, extra) => key => Object.assign({id:id(slug)(key), title, type:'fill-blank', level, stem, wordBank:true, points:(stem.match(/\[\[/g) || []).length}, extra || {});
  const MATCH = (slug, title, level, stem, pairs, extra) => key => Object.assign({id:id(slug)(key), title, type:'matching', level, stem, pairs, points:pairs.length}, extra || {});
  const R = (text, pts) => ({text, pts});
  const LOL = 'Energy bar charts. Each block is the same amount of energy.';
  const CONS = '3.2.9-12.O, 3.2.9-12.P', DEF = '3.2.9-12.P';
  return {
    energy:lib('energy', [
      // ---- energy bar charts (LOL charts) ----
      NUM('Energy bars: ball dropped from a ledge', 'mild', 'A {m} kg ball is dropped from rest {h} m above the ground. Ignore air resistance. The system is the ball and Earth. Position 1 is the release point. Position 2 is just before the ball lands. Draw the bars for position 2.',
        [V('m', 0.2, 2, 0.1, 'kg', 1), V('h', 2, 15, 1, 'm', 0)],
        [P('a', 'What is the ball’s gravitational potential energy at position 1?', 'm*9.8*h', 'J', 3, 2), P('b', 'What is its kinetic energy at position 2?', 'ans_a', 'J', 3, 1), P('c', 'How fast is it moving at position 2?', 'sqrt(2*9.8*h)', 'm/s', 3, 2)],
        {standards:CONS, image:BARS('[Position 1]\nKE: 0\nGPE: 4\n[= Position 2]\n?KE: 4\n?GPE: 0', LOL),
          explanation:'Nothing outside the ball–Earth system does work, so the total energy stays the same. All of the gravitational potential energy becomes kinetic energy: the GPE bars move to the KE column.'}),
      NUM('Energy bars: spring popper', 'medium', 'A toy launcher shoots a {m} kg ball straight up. Its spring (k = {k} N/m) starts compressed {x} m. Ignore air resistance and the launcher’s height. The system is the ball, the spring and Earth. Position 1: the spring is compressed and the ball is at rest. Position 2: the ball is at its highest point. Draw the bars for position 2.',
        [V('k', 200, 600, 50, 'N/m', 0), V('x', 0.04, 0.1, 0.01, 'm', 2), V('m', 0.05, 0.2, 0.01, 'kg', 2)],
        [P('a', 'How much elastic potential energy is stored in the spring at position 1?', '0.5*k*x^2', 'J', 3, 2), P('b', 'How high above the launcher does the ball rise?', 'ans_a/(m*9.8)', 'm', 3, 2)],
        {standards:CONS, constraint:'0.5*k*x^2/(m*9.8) > 0.5 && 0.5*k*x^2/(m*9.8) < 8', image:BARS('[Position 1]\nKE: 0\nGPE: 0\nEPE: 4\n[= Position 2]\n?KE: 0\n?GPE: 4\n?EPE: 0', LOL),
          explanation:'At the top the ball is momentarily at rest and the spring is relaxed, so all of the elastic potential energy has become gravitational potential energy: ½kx² = mgh.'}),
      NUM('Energy bars: box sliding to a stop', 'medium', 'A {m} kg box slides across a rough, level floor at {v} m/s and stops after {d} m. The system is the box, the floor and Earth. Position 1: the box moves at {v} m/s. Position 2: the box has stopped. Draw the bars for position 2. (Eth is the thermal energy gained by the box and floor.)',
        [V('m', 2, 20, 1, 'kg', 0), V('v', 2, 8, 0.5, 'm/s', 1), V('d', 1, 8, 0.5, 'm', 1)],
        [P('a', 'What is the box’s kinetic energy at position 1?', '0.5*m*v^2', 'J', 3, 2), P('b', 'How much thermal energy is produced as it slides to a stop?', 'ans_a', 'J', 3, 1), P('c', 'What is the size of the friction force on the box?', 'ans_a/d', 'N', 3, 2)],
        {standards:CONS, image:BARS('[Position 1]\nKE: 4\nGPE: 0\nEth: 0\n[= Position 2]\n?KE: 0\n?GPE: 0\n?Eth: 4', LOL),
          explanation:'The floor is inside the system, so friction does not take energy out of it. It turns kinetic energy into thermal energy: the KE bars move to the Eth column. The friction force times the sliding distance equals that thermal energy.'}),
      NUM('Energy bars: pushing a moving cart', 'spicy', 'A {m} kg cart rolls at {v0} m/s on a level track with negligible friction. A student pushes it forward with a constant {F} N force for {d} m. The system is the cart only, so the student’s push is work done on the system from outside. The chart shows the cart’s kinetic energy before the push and the work done. Draw the bar for after the push.',
        [V('m', 2, 8, 1, 'kg', 0), V('v0', 1.5, 4, 0.5, 'm/s', 1), V('F', 10, 30, 5, 'N', 0), V('d', 1, 3, 0.5, 'm', 1)],
        [P('a', 'What is the cart’s kinetic energy before the push?', '0.5*m*v0^2', 'J', 3, 1), P('b', 'How much work does the student do on the cart?', 'F*d', 'J', 3, 1), P('c', 'What is the cart’s kinetic energy after the push?', 'ans_a + ans_b', 'J', 3, 2), P('d', 'How fast is the cart moving after the push?', 'sqrt(2*ans_c/m)', 'm/s', 3, 2)],
        {standards:CONS, image:BARS('[Before]\nKE: 0.5*m*v0^2\n[+ Work in]\nW: F*d\n[= After]\n?KE: 0.5*m*v0^2 + F*d', 'Energy bar chart', {ticks:true, max:120, yLabel:'energy (J)'}),
          constraint:'0.5*m*v0^2 >= 8 && 0.5*m*v0^2 + F*d <= 110',
          explanation:'Work done on the system from outside adds energy: KE before + W = KE after. Then solve KE = ½mv² for the new speed.'}),
      // The correct chart moves with c (1 to 4), so versions differ. Chart k shows candidate (k − c) mod 4: 0 is correct.
      (() => {
        const KE = [2, 4, 2, 1], GPE = [2, 0, 4, 2];
        const why = ['Halfway down half of the GPE has become KE and the total is still 4 blocks.', 'That chart is the bottom of the hill: the GPE is all gone only at zero height.', 'The total grew from 4 to 6 blocks. Energy cannot appear from nowhere.', 'The total shrank to 3 blocks but no friction or outside force took energy away.'];
        const d = k => `((${k} - c + 4) % 4)`, pick = (k, arr) => arr.map((v, i) => `${v}*(${d(k)} == ${i})`).join(' + ');
        const spec = [1, 2, 3, 4].map(k => `--- Chart ${k}\n[1]\nKE: 0\nGPE: 4\n[= 2]\nKE: ${pick(k, KE)}\nGPE: ${pick(k, GPE)}`).join('\n');
        const W = (name, words, follows) => ({name, kind:'word', words, follows, min:'', max:'', step:'', decimals:'', unit:''});
        const vars = [V('c', 1, 4, 1, '', 0)].concat([1, 2, 3, 4].map(k => W('why' + k, [1, 2, 3, 4].map(cc => why[(k - cc + 4) % 4]).join(' | '), 'c')));
        return MC('Pick the bar chart: cart halfway down', 'medium', 'A cart starts at rest at the top of a hill with negligible friction. Position 1 is the top. Position 2 is halfway down, at half the starting height. The system is the cart and Earth. Which chart shows the energy correctly?',
          [1, 2, 3, 4].map(k => Object.assign(O('Chart ' + k, 0, `{why${k}}`), {correctIf:`c == ${k}`})),
          {standards:CONS, shuffle:false, vars, image:BARS(spec, 'Each block is the same amount of energy.'),
            explanation:'GPE is proportional to height, so at half the height half of the GPE remains. With no friction, the missing half is now KE and the total stays at 4 blocks.'});
      })(),
      // ---- energy graphs ----
      NUM('Energy–position graph: coaster track', 'medium', 'A {m} kg coaster car is released from rest at x = 0 m. The graph shows its gravitational potential energy along the track. Friction is negligible.',
        [V('m', 400, 800, 50, 'kg', 0), V('P0', 40, 60, 5, 'kJ', 0), V('P1', 10, 20, 5, 'kJ', 0), V('P2', 25, 35, 5, 'kJ', 0), V('P3', 0, 5, 5, 'kJ', 0)],
        [P('a', 'What is the car’s total mechanical energy?', 'P0', 'kJ', 3, 1), P('b', 'What is its kinetic energy at x = 20 m?', 'P0 - P1', 'kJ', 3, 2), P('c', 'How fast is it moving at x = 20 m?', 'sqrt(2*ans_b*1000/m)', 'm/s', 3, 2)],
        {standards:CONS, image:GRAPH('position (m)', 'GPE (kJ)', '0, P0\n20, P1\n40, P2\n60, P3', 'Gravitational potential energy of the car along the track'),
          explanation:'The car starts at rest, so its total energy is its starting GPE. At any point, KE = total − GPE, the gap between the starting level and the graph. Change kJ to J before using KE = ½mv².'}),
      NUM('Graph: GPE against height', 'mild', 'A student lifts a backpack and records its gravitational potential energy at several heights. The graph shows the results.',
        [V('E2', 40, 300, 10, 'J', 0)],
        [P('a', 'What is the slope of the graph? Give its units.', 'E2/2', 'N', 3, 2), P('b', 'What is the backpack’s mass?', 'ans_a/9.8', 'kg', 3, 2)],
        {standards:DEF, constraint:'E2 % 50 == 0 || (E2 <= 120 && E2 % 20 == 0)', image:GRAPH('height (m)', 'GPE (J)', '0, 0\n1, E2/2\n2, E2', 'Gravitational potential energy of the backpack'),
          explanation:'GPE = mgh, so a GPE–height graph is a straight line with slope mg, the backpack’s weight. A joule per meter is a newton. Divide the weight by g to get the mass.'}),
      NUM('Energy–time graph: a winch', 'spicy', 'An electric winch lifts a {m} kg crate at a constant speed. The graph shows the total work the winch has done since it started.',
        [V('m', 20, 80, 10, 'kg', 0), V('T', 4, 10, 2, 's', 0), V('E', 600, 3000, 50, 'J', 0)],
        [P('a', 'What is the winch’s power output?', 'E/T', 'W', 3, 2), P('b', 'How high has the crate been lifted at t = {T} s?', 'E/(m*9.8)', 'm', 3, 2), P('c', 'How fast is the crate rising?', 'ans_b/T', 'm/s', 3, 1)],
        {standards:CONS, constraint:'E/(m*9.8) > 1 && ((E <= 1200 && E % 100 == 0) || (E >= 1000 && E % 250 == 0))', image:GRAPH('time (s)', 'work done (J)', '0, 0\nT, E', 'Work done by the winch'),
          explanation:'Power is the slope of a work–time graph (joules per second). At constant speed the crate’s KE does not change, so all of the work becomes GPE: W = mgh.'}),
      // ---- written explanations ----
      SA('why-the-first-coaster-hill-is-tallest', 'Why the first coaster hill is the tallest', 'medium', 'A motor pulls a roller coaster up its first hill. After that, the cars coast for the rest of the ride. Use energy to explain why no later hill can be as tall as the first one.',
        'At the top of the first hill the car has its most gravitational potential energy and almost no kinetic energy. That is all the mechanical energy it gets, because nothing pushes it after the lift. Going up a later hill turns KE back into GPE, but friction and air resistance keep turning some mechanical energy into thermal energy. A hill as tall as the first would need more GPE than the car has left, so the car would stop and roll back before the top.',
        [R('Says the car’s energy comes from being lifted up the first hill (its GPE there is all the mechanical energy it has)', 1), R('Connects height to GPE: a taller or equal hill needs at least as much energy as the car started with', 1), R('Explains that friction and air resistance change some energy to thermal energy, so later hills must be lower', 1)],
        {standards:CONS, explanation:'Mechanical energy can only stay the same or decrease once the lift lets go, and friction makes it decrease.'}),
      SA('pendulum-energy-pie-charts', 'Pendulum energy pie charts', 'medium', 'A pendulum bob is released from rest at position A. The pie charts show how its energy is divided at A and at a lower point B. Ignore air resistance. (a) Explain why the KE slice grows from A to B. (b) Pie charts show fractions, not amounts. Explain why the whole pie at B stands for the same total energy as the whole pie at A.',
        '(a) As the bob swings down it loses height, so its GPE decreases. That energy becomes kinetic energy, so at B it is moving faster and KE is a bigger fraction (3 of 4 parts). (b) With no air resistance or friction, no energy leaves the bob–Earth system, so the total mechanical energy is the same at A and B. Each pie is the same total, just divided differently. If energy were lost, the pie could not show it; a bar chart or a thermal-energy slice would.',
        [R('(a) Lower height means less GPE, and that energy becomes KE, so the bob speeds up', 1), R('(b) No friction or air resistance, so no energy leaves the system', 1), R('(b) The total is constant; only the split between GPE and KE changes', 1)],
        {standards:CONS, image:BARS('[pie: Position A]\nGPE: 1\nKE: 0\n[pie: Position B]\nGPE: 1\nKE: 3', 'Energy pie charts for the pendulum')}),
      SA('carrying-a-box-across-the-room', 'Carrying a box across the room', 'medium', 'You carry a heavy box across a level room at a constant speed, holding it at the same height the whole time. Explain why you do no work on the box, even though your arms get tired.',
        'Work is W = Fd cos θ: only the part of a force along the displacement does work. You push up on the box to hold it, but the box moves sideways, so θ = 90° and cos 90° = 0. The box’s kinetic energy and gravitational potential energy do not change either, which agrees with zero work. Your arms get tired because your muscles use chemical energy to stay tight, and that energy becomes thermal energy in your body, not work on the box.',
        [R('Uses W = Fd cos θ: your force is up and the motion is sideways (θ = 90°)', 1), R('Concludes W = 0, and/or notes the box’s KE and GPE do not change', 1), R('Explains the tired arms: muscles use chemical energy that becomes thermal energy, not work on the box', 1)],
        {standards:DEF}),
      SA('speed-and-braking-distance', 'Speed and braking distance', 'spicy', 'A car brakes to a stop with the same braking force every time. Use the work–energy theorem to explain why stopping from twice the speed takes four times the distance.',
        'The braking force does negative work, −Fd, that removes all of the car’s kinetic energy: Fd = ½mv². With the same force and mass, the distance is proportional to v². At twice the speed the car has (2)² = 4 times as much kinetic energy, so the same force must act over 4 times the distance to remove it.',
        [R('States that the braking force does work −Fd that removes the car’s kinetic energy', 1), R('Writes Fd = ½mv², so d is proportional to v² when F and m stay the same', 2), R('Shows that doubling v gives 2² = 4 times the KE and so 4 times the distance', 1)],
        {standards:CONS}),
      // ---- fill in the blank ----
      FB('forms-of-energy-and-units', 'Forms of energy and units', 'mild', 'The energy an object has because it is moving is [[kinetic]] energy. The energy stored because of an object’s height above the ground is [[gravitational potential]] energy. Energy and work are both measured in [[joules]]. The rate at which work is done is called [[power]].',
        {standards:DEF, extraWords:'newtons, momentum, elastic', explanation:'KE = ½mv² and GPE = mgh are both in joules (1 J = 1 N·m). Power is work per second, in watts.'}),
      FB('work-and-energy-changes', 'Work and energy changes', 'medium', 'When the net work done on an object is positive, its kinetic energy [[increases]]. Friction on a box sliding across a floor does [[negative]] work, changing mechanical energy into [[thermal]] energy. A force does no work when it is [[perpendicular]] to the motion.',
        {standards:CONS, extraWords:'decreases, positive, parallel', explanation:'Work–energy theorem: W_net = ΔKE. Friction points against the motion (cos 180° = −1). A perpendicular force has cos 90° = 0, so it does no work.'}),
      // ---- matching ----
      MATCH('energy-quantities-and-si-units', 'Energy quantities and SI units', 'mild', 'Match each quantity with its SI unit. One unit is not used.',
        [{left:'Work', right:'joule (J)'}, {left:'Power', right:'watt (W)'}, {left:'Spring constant, k', right:'newton per meter (N/m)'}, {left:'Gravitational field strength, g', right:'newton per kilogram (N/kg)'}, {left:'Compression of a spring, x', right:'meter (m)'}],
        {standards:DEF, leftTitle:'Quantity', rightTitle:'SI unit', distractors:'newton-second (N·s)', explanation:'1 J = 1 N·m, 1 W = 1 J/s, and 1 N/kg = 1 m/s². The newton-second is the unit of impulse, not an energy quantity.'}),
      MATCH('energy-terms-and-definitions', 'Energy terms and definitions', 'medium', 'Match each term with its definition. One definition is not used.',
        [{left:'Kinetic energy', right:'Energy an object has because it is moving'}, {left:'Gravitational potential energy', right:'Energy stored by an object’s height above a reference level'}, {left:'Elastic potential energy', right:'Energy stored in a stretched or compressed spring'}, {left:'Work', right:'Energy transferred when a force acts through a displacement'}, {left:'Power', right:'The rate at which work is done'}],
        {standards:DEF, leftTitle:'Term', rightTitle:'Definition', distractors:'Mass times velocity', explanation:'Mass times velocity is momentum, which is not a form of energy.'}),
    ]),
  };
});
