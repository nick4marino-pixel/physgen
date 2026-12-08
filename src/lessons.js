/* Topics inside a unit. A unit (q.topic, e.g. Forces & Dynamics) is a few weeks; a topic is one idea in it (Hooke's law, tension, systems).
   A question can have several topics.
   Where a question's topics come from, first match wins:
   1. q.topics, an array the teacher set (an empty array means "no topic");
   2. q.lesson, the single string older builds saved (kept as it is, read as one topic; '' means "no topic");
   3. the built-in map below, by question id (or the id it was copied or tweaked from), looked up when needed, so a bank made
      before topics existed has them too. A built-in topic only counts while the question is still in that topic's unit.
   The teacher's own topic list for each unit (order, renames, deletions) is kept in settings (S.meta.topicSets, see topicSetsGet)
   and applied when read: renaming or deleting a built-in topic goes in a rename map, so built-in data is never rewritten. */

// ---- Built-in data. To tag more built-in questions, only these three functions need more entries. Run node tools/check_topics.js after a change. ----
// The default topics of each unit, in teaching order
function builtinUnitTopics(){
  return {
    'Measurement & Units':['SI units and prefixes', 'Unit conversions', 'Scientific notation and significant figures', 'Accuracy, precision, and error', 'Dimensional analysis', 'Estimation', 'Scalars and vectors', 'Density', 'Graphs and relationships'],
    'Kinematics':['Position and displacement', 'Speed and velocity', 'Acceleration', 'Motion graphs', 'Free fall', 'Projectile motion'],
    'Vectors & Projectiles':['Vectors and components', 'Relative velocity', 'Projectiles launched horizontally', 'Projectiles launched at an angle'],
    'Forces & Dynamics':['Newton’s first law', 'Newton’s second law', 'Newton’s third law', 'Weight and normal force', 'Friction', 'Tension', 'Hooke’s law', 'Inclined planes', 'Systems', 'Pulleys and Atwood machines'],
    'Circular Motion & Gravitation':['Uniform circular motion', 'Centripetal force', 'Universal gravitation', 'Orbits and Kepler’s laws'],
    'Gravitation':['Universal gravitation', 'Orbits'],
    'Work & Energy':['Work', 'Kinetic energy and the work-energy theorem', 'Potential energy', 'Conservation of energy', 'Power and efficiency'],
    'Momentum':['Momentum and impulse', 'Conservation of momentum', 'Collisions', 'Center of mass'],
    'Rotation & Torque':['Rotational motion', 'Torque', 'Equilibrium and center of mass', 'Rotational inertia', 'Rotational kinetic energy', 'Angular momentum'],
    'Fluids':['Density and pressure', 'Pressure with depth', 'Buoyancy and Archimedes’ principle', 'Pascal’s principle', 'Fluid flow and Bernoulli’s principle'],
    'Thermal Energy':['Temperature and thermal equilibrium', 'Specific heat and calorimetry', 'Phase changes and latent heat', 'Thermal expansion', 'Conduction, convection, and radiation'],
    'Thermodynamics':['Gas laws', 'Kinetic theory of gases', 'First law and work by a gas', 'Heat engines and refrigerators', 'Second law and entropy'],
    'Waves':['Simple harmonic motion', 'Wave properties', 'Wave speed, frequency, and wavelength', 'Reflection and changing media', 'Interference and standing waves', 'Sound and light waves'],
    'Sound':['Speed of sound and echoes', 'Pitch, loudness, and decibels', 'Doppler effect', 'Resonance and harmonics', 'Beats'],
    'Light & Mirrors':['Light and the EM spectrum', 'Intensity and polarization', 'Reflection and plane mirrors', 'Curved mirrors', 'Color'],
    'Refraction & Lenses':['Index of refraction and Snell’s law', 'Total internal reflection', 'Dispersion and rainbows', 'Lenses and images', 'Optical instruments and vision'],
    'Interference & Diffraction':['Path difference and interference', 'Double-slit interference', 'Single-slit diffraction and resolution', 'Diffraction gratings', 'Thin films'],
    'Electrostatics':['Electric charge', 'Coulomb’s law', 'Electric field', 'Electric potential and energy'],
    'Electric Potential & Current':['Potential difference', 'Electric current', 'Resistance and Ohm’s law', 'Electric power and energy'],
    'DC Circuits':['Ohm’s law', 'Series circuits', 'Parallel circuits', 'Combination circuits', 'Electric power in circuits', 'Meters, batteries, and safety', 'Capacitors'],
    'Magnetism':['Magnets and magnetic fields', 'Force on a moving charge', 'Force on a current-carrying wire', 'Magnetic fields from currents'],
    'Electromagnetic Induction':['Induced emf and Faraday’s law', 'Lenz’s law', 'Generators and AC', 'Transformers and power lines'],
    'Electromagnetism':['Magnetic fields from currents', 'Electromagnetic induction', 'Energy in magnetic fields'],
    'Waves & Information':['Digital and analog signals', 'Fiber optics'],
    'Electromagnetic Spectrum':['The EM spectrum', 'Ionizing radiation'],
    'Modern Physics':['Photons and photon energy', 'Photoelectric effect', 'Atomic energy levels and spectra', 'Matter waves'],
    'Nuclear Physics':['Nuclei and isotopes', 'Radioactive decay', 'Half-life', 'Fission and fusion', 'Mass-energy and binding energy'],
    'Relativity':['Postulates of relativity', 'Time dilation', 'Length contraction', 'Relativistic energy'],
  };
}
// {unit: {topic: [question ids]}}. An id may be listed under several topics of its unit.
function builtinTopicLists(){
  const B = {
    'Measurement & Units':{
      'SI units and prefixes':['s-match-units', 'tb-units-5', 'tb-units-11', 'tb-units-12', 'wk-1-2a', 'wk-1-2b', 'xb-units-biggest-length'],
      'Unit conversions':['tb-units-1', 'tb-units-2', 'tb-units-7', 'tb-units-8', 'tb-units-13', 'wk-1-2a', 'wk-1-5a', 'wk-1-5b', 'wk-1-5c', 'xb-units-race-distance-in-miles',
        'xb-units-distance-to-a-star', 'xb-units-filling-a-fish-tank', 'xb-units-gas-mileage-in-km-per-liter', 'xb-units-density-in-si-units',
        'xb-units-blood-pumped-in-a-day', 'xb-units-biggest-length'],
      'Scientific notation and significant figures':['tb-units-3', 'tb-units-4', 'tb-units-10', 'wk-1-4a', 'wk-1-4b', 'xb-units-distance-to-a-star', 'xb-units-molecules-in-a-glass-of-water',
        'xb-units-light-crossing-a-stadium', 'xb-units-significant-figures-on-a-scale', 'xb-units-counted-numbers-are-exact'],
      'Accuracy, precision, and error':['tb-units-6', 'tb-units-14', 'tb-units-15'],
      'Dimensional analysis':['tb-units-11', 'wk-1-3a', 'wk-1-3b'],
      'Estimation':['wk-1-6a', 'wk-1-6b'],
      'Scalars and vectors':['wk-1-7a'],
      'Density':['tb-units-9', 'xb-units-density-by-water-displacement', 'xb-units-density-in-si-units', 'gx-units-graph-density-from-mass-and-volume'],
      'Graphs and relationships':['tb-units-16', 'gx-units-graph-density-from-mass-and-volume'],
    },
    'Kinematics':{
      'Position and displacement':['ms-vectors', 'tb-kin1-7', 'tb-kin1-9', 'tb-kin1-16', 'cw-k-pace-graph', 'cw-k-cliff-dd', 'cw-k-bridge-sign', 'cw-k-cliff-ocean', 'cw-k-dog-walk',
        'cw-k-odometer', 'cw-k-neg-pos', 'cw-k-athlete', 'cw-k-toy-car', 'wk-2-1a'],
      'Speed and velocity':['ms-vectors', 'tb-kin1-6', 'tb-kin1-8', 'tb-kin1-9', 'tb-kin1-13', 'tb-kin1-14', 'tb-kin1-17', 'tb-kin1-23', 'tb-kin1-25', 'tb-kin1-27', 'cw-k-pace-graph',
        'cw-k-unit-v', 'cw-k-dv', 'cw-k-xt-curve', 'cw-k-odometer', 'cw-k-tennis', 'cw-k-avg-speed-why', 'cw-k-neg-pos', 'cw-k-subway', 'cw-k-two-phase', 'cw-k-flash',
        'cw-k-athlete', 'cw-k-kangaroo', 'cw-k-wedding', 'cw-k-dog-owners', 'cw-k-avg-two-legs', 'cw-k-toy-car', 'cw-k-pursuit', 'cw-k-runner-total', 'wk-2-2a',
        'wk-2-3a', 'wk-2-3b', 'xb-kin1-speed-camera', 'xb-kin1-bus-route-with-stops', 'xb-kin1-cheetah-chases-a-gazelle', 'xb-kin1-bowling-ball-to-the-pins',
        'gx-kin1-graph-velocity-of-a-rolling-ball'],
      'Acceleration':['q-highway-2', 's-brake', 's-accel', 'n-vt-graph', 'tb-kin1-1', 'tb-kin1-3', 'tb-kin1-10', 'tb-kin1-11', 'tb-kin1-15', 'tb-kin1-19', 'tb-kin1-20', 'tb-kin1-24',
        'cw-k-vt-graph', 'cw-k-unit-a', 'cw-k-negneg', 'cw-k-pospos', 'cw-k-nonzero-a', 'cw-k-dv', 'cw-k-vt-slope', 'cw-k-at-area', 'cw-k-balloon-acc', 'cw-k-vt-cross',
        'cw-k-reverse-brake', 'cw-k-signs', 'cw-k-moshpit', 'cw-k-two-phase', 'cw-k-sprinter-two', 'cw-k-scooter', 'cw-k-from-rest', 'cw-k-cyclist', 'cw-k-pursuit',
        'cw-k-obstacle', 'cw-k-runner', 'cw-k-runner-total', 'wk-2-4a', 'wk-2-5a', 'wk-2-5b', 'wk-2-6a', 'xb-kin1-drag-race', 'xb-kin1-crash-in-g-s',
        'xb-kin1-ball-rolling-up-a-ramp', 'xb-kin1-model-rocket', 'xb-kin1-distance-from-a-speeding-up-graph', 'xb-kin1-parachute-opens',
        'xb-kin1-landing-on-an-aircraft-carrier', 'xb-kin1-elevator-speeding-up', 'gx-kin1-graph-acceleration-down-a-ramp'],
      'Motion graphs':['n-vt-graph', 'tb-kin1-6', 'tb-kin1-16', 'tb-kin1-17', 'cw-k-pace-graph', 'cw-k-vt-graph', 'cw-k-vt-slope', 'cw-k-at-area', 'cw-k-vt-cross', 'cw-k-xt-curve',
        'cw-k-flat', 'wk-2-3a', 'wk-2-3b', 'xb-kin1-distance-from-a-speeding-up-graph', 'gx-kin1-graph-velocity-of-a-rolling-ball',
        'gx-kin1-graph-acceleration-down-a-ramp', 'gx-kin1-graph-distance-fallen-and-time-squared'],
      'Free fall':['s-tf-free', 'tb-kin1-2', 'tb-kin1-4', 'tb-kin1-5', 'tb-kin1-12', 'tb-kin1-18', 'tb-kin1-21', 'tb-kin1-22', 'tb-kin1-26', 'cw-k-vacuum', 'cw-k-gdir',
        'cw-k-release', 'cw-k-cliff-dd', 'cw-k-peak', 'cw-k-balloon-acc', 'cw-k-bridge-sign', 'cw-k-cliff-ocean', 'cw-k-spike', 'cw-k-flash', 'cw-k-jump-spike',
        'cw-k-cliff-stone', 'cw-k-up-down', 'cw-k-phone-drop', 'cw-k-phone-throw', 'cw-k-lemon', 'cw-k-seagull', 'cw-k-trampoline', 'cw-k-lava', 'cw-k-ruler',
        'cw-k-sandbag', 'cw-k-chestnuts', 'wk-2-7a', 'wk-2-7b', 'xb-kin1-coin-down-a-well', 'xb-kin1-model-rocket', 'xb-kin1-dropping-a-tool-on-mars',
        'xb-kin1-same-height-different-throws', 'gx-kin1-graph-distance-fallen-and-time-squared'],
      'Projectile motion':['q_projectile', 'q-tf-projectile'],
    },
    'Vectors & Projectiles':{
      'Vectors and components':['tb-proj-1', 'tb-proj-9', 'tb-proj-17', 'tb-proj-18', 'cw-p-maze-reg', 'cw-p-maze-hon', 'cw-p-drone', 'cw-p-hiker', 'wk-3-2a', 'wk-3-3a', 'wk-3-4a', 'wk-3-5a',
        'wk-4-1a', 'xb-proj-treasure-map', 'xb-proj-distance-between-friends'],
      'Relative velocity':['tb-proj-4', 'tb-proj-10', 'tb-proj-16', 'wk-3-6a', 'wk-3-6b', 'xb-proj-flying-due-north-in-a-crosswind', 'xb-proj-swimming-straight-across'],
      'Projectiles launched horizontally':['tb-proj-2', 'tb-proj-6', 'tb-proj-7', 'tb-proj-11', 'tb-proj-14', 'tb-proj-15', 'cw-p-pumpkin', 'cw-p-boulder', 'cw-p-spidey', 'cw-p-train', 'cw-p-hawkeye',
        'cw-p-chunkin', 'cw-p-drone-drop', 'cw-p-falls', 'cw-p-monument', 'wk-4-3a', 'xb-proj-ball-hits-a-wall', 'xb-proj-dart-below-the-bullseye'],
      'Projectiles launched at an angle':['tb-proj-3', 'tb-proj-5', 'tb-proj-8', 'tb-proj-11', 'tb-proj-12', 'tb-proj-13', 'wk-4-4a', 'wk-4-4b', 'wk-4-5a', 'wk-4-5b', 'xb-proj-long-jump',
        'xb-proj-thrown-downward-from-a-cliff', 'xb-proj-field-goal', 'xb-proj-speed-at-the-top-of-the-arc', 'xb-proj-monkey-and-the-hunter',
        'xb-proj-acceleration-at-the-top'],
    },
    'Forces & Dynamics':{
      'Newton’s first law':['q_forces_match', 's-fill-newton', 'sa-seatbelt', 'tb-forces-6', 'tb-forces-7', 'tb-forces-10', 'tb-forces-15', 'tb-forces-23', 'cw-f-block-const', 'wk-6-3a',
        'xb-forces-terminal-speed', 'xb-forces-car-at-constant-speed-on-a-highway', 'hx-forces-pushing-a-dresser-at-constant-velocity',
        'hx-forces-finding-k-from-a-steady-angled-pull', 'hx-forces-pulling-a-wagon-at-a-steady-speed'],
      'Newton’s second law':['q_fbd_tf', 'q_forces_match', 'tb-forces-1', 'tb-forces-2', 'tb-forces-4', 'tb-forces-11', 'tb-forces-12', 'tb-forces-15', 'tb-forces-24', 'cw-f-crate',
        'cw-f-elev-up', 'cw-f-elev-down-slow', 'cw-f-curling', 'wk-5-3a', 'wk-5-3b', 'wk-5-4a', 'wk-5-5a', 'wk-6-2a', 'xb-forces-tug-of-war', 'xb-forces-rocket-liftoff',
        'xb-forces-pulling-a-trailer', 'xb-forces-box-in-a-pickup-truck', 'xb-forces-air-drag-on-a-skydiver', 'xb-forces-elevator-cable-going-down',
        'xb-forces-spring-scale-in-an-elevator', 'xb-forces-air-hockey-puck', 'hx-forces-bathroom-scale-in-an-elevator-both-directions',
        'hx-forces-crate-pulled-by-a-slanted-rope-on-a-frictionless', 'hx-forces-crate-sliding-to-a-stop-on-a-rough-floor',
        'hx-forces-elevator-cable-tension-start-to-stop', 'hx-forces-what-the-elevator-scale-tells-you', 'hx-forces-crate-in-a-pickup-truck-bed',
        'gx-forces-graph-mass-of-a-lab-cart', 'draft-3.2.9-12.I-0', 'draft-3.2.9-12.I-1'],
      'Newton’s third law':['q_forces_match', 'q-mc-newton3', 'tb-forces-5', 'tb-forces-13', 'cw-f-n3l-scale', 'wk-5-4a', 'xb-forces-horse-and-cart',
        'hx-forces-two-boxes-pushed-side-by-side'],
      'Weight and normal force':['tb-forces-2', 'tb-forces-3', 'tb-forces-8', 'tb-forces-9', 'tb-forces-14', 'tb-forces-16', 'tb-forces-19', 'tb-forces-22', 'cw-f-crate', 'cw-f-elev-up',
        'cw-f-elev-down-slow', 'cw-f-n3l-scale', 'cw-f-suitcase', 'cw-f-mop', 'cw-f-book-wall', 'cw-f-crate-push-ramp', 'cw-f-windshield', 'wk-5-1a', 'wk-5-6a',
        'wk-5-7a', 'hx-forces-bathroom-scale-in-an-elevator-both-directions', 'hx-forces-pushing-down-on-a-crate-that-will-not-budge',
        'hx-forces-what-the-elevator-scale-tells-you'],
      'Friction':['q_incline', 'q_fbd_tf', 'tb-forces-1', 'tb-forces-9', 'tb-forces-17', 'tb-forces-19', 'tb-forces-20', 'cw-f-block-const', 'cw-f-cabinet', 'cw-f-curling',
        'cw-f-suitcase', 'cw-f-mop', 'cw-f-two-blocks', 'cw-f-book-wall', 'cw-f-two-blocks-angle', 'cw-f-sofa', 'cw-f-crate-ramp-a', 'cw-f-table-hang',
        'cw-f-crate-push-ramp', 'cw-f-windshield', 'wk-6-1a', 'wk-6-1b', 'xb-forces-box-in-a-pickup-truck', 'xb-forces-sliding-down-at-constant-speed',
        'xb-forces-pushing-a-box-up-a-ramp', 'xb-forces-finding-from-a-sliding-puck', 'hx-forces-crate-sliding-to-a-stop-on-a-rough-floor',
        'hx-forces-pushing-down-on-a-crate-that-will-not-budge', 'hx-forces-two-crates-tied-together-on-a-rough-floor', 'hx-forces-dragging-a-kayak-across-the-sand',
        'hx-forces-pushing-a-dresser-at-constant-velocity', 'hx-forces-finding-k-from-a-steady-angled-pull', 'hx-forces-pulling-a-wagon-at-a-steady-speed',
        'hx-forces-box-resting-on-a-ramp', 'hx-forces-toboggan-sliding-down-a-snowy-hill', 'hx-forces-pushing-a-crate-up-a-loading-ramp',
        'hx-forces-two-boxes-pushed-side-by-side', 'hx-forces-crate-in-a-pickup-truck-bed', 'hx-forces-stacked-blocks-pulled-together'],
      'Tension':['n-pulley-table', 'tb-forces-10', 'tb-forces-16', 'tb-forces-18', 'cw-f-two-blocks', 'cw-f-two-blocks-angle', 'cw-f-buckets', 'wk-6-2a', 'wk-6-3a',
        'xb-forces-pulling-a-trailer', 'xb-forces-elevator-cable-going-down', 'hx-forces-crate-pulled-by-a-slanted-rope-on-a-frictionless',
        'hx-forces-two-crates-tied-together-on-a-rough-floor', 'hx-forces-elevator-cable-tension-start-to-stop', 'hx-forces-dragging-a-kayak-across-the-sand',
        'hx-forces-three-crates-in-a-row', 'hx-forces-atwood-machine-released-from-rest'],
      'Hooke’s law':['tb-forces-21', 'tb-forces-25', 'tb-forces-26', 'xb-forces-spring-scale-in-an-elevator', 'gx-forces-graph-stiffness-of-a-spring'],
      'Inclined planes':['q_incline', 'tb-forces-3', 'cw-f-sled', 'cw-f-sofa', 'cw-f-crate-ramp-a', 'cw-f-crate-push-ramp', 'cw-f-ramp-hang', 'cw-f-wedge', 'wk-5-7a', 'wk-6-1b',
        'xb-forces-sliding-down-at-constant-speed', 'xb-forces-pushing-a-box-up-a-ramp', 'hx-forces-box-resting-on-a-ramp',
        'hx-forces-toboggan-sliding-down-a-snowy-hill', 'hx-forces-pushing-a-crate-up-a-loading-ramp'],
      'Systems':['q_atwood_mc', 'n-pulley-table', 'tb-forces-11', 'tb-forces-18', 'cw-f-two-blocks', 'cw-f-two-blocks-angle', 'cw-f-buckets', 'cw-f-table-hang', 'cw-f-ramp-hang',
        'cw-f-wedge', 'hx-forces-two-crates-tied-together-on-a-rough-floor', 'hx-forces-two-boxes-pushed-side-by-side', 'hx-forces-three-crates-in-a-row',
        'hx-forces-atwood-machine-released-from-rest', 'hx-forces-stacked-blocks-pulled-together'],
      'Pulleys and Atwood machines':['q_atwood_mc', 'n-pulley-table', 'tb-forces-18', 'cw-f-buckets', 'cw-f-table-hang', 'cw-f-ramp-hang', 'cw-f-wedge',
        'hx-forces-atwood-machine-released-from-rest'],
    },
    'Circular Motion & Gravitation':{
      'Uniform circular motion':['tb-circ-1', 'tb-circ-6', 'tb-circ-7', 'tb-circ-9', 'tb-circ-14', 'wk-6-5a', 'xb-circ-merry-go-round', 'xb-circ-centrifuge'],
      'Centripetal force':['tb-circ-1', 'tb-circ-7', 'tb-circ-10', 'tb-circ-11', 'wk-6-5b', 'xb-circ-top-of-the-ferris-wheel', 'xb-circ-minimum-speed-at-the-top-of-a-loop',
        'xb-circ-cresting-a-hill', 'xb-circ-swing-ride', 'xb-circ-merry-go-round'],
      'Universal gravitation':['tb-circ-2', 'tb-circ-4', 'tb-circ-5', 'tb-circ-13', 'xb-circ-gravity-on-a-bigger-planet', 'xb-circ-escape-speed', 'xb-circ-pull-of-earth-on-a-satellite'],
      'Orbits and Kepler’s laws':['tb-circ-3', 'tb-circ-8', 'tb-circ-12', 'xb-circ-orbit-for-a-chosen-period', 'xb-circ-escape-speed', 'xb-circ-kepler-s-third-law',
        'xb-circ-pull-of-earth-on-a-satellite', 'xb-circ-doubling-an-orbit-s-radius', 'xb-circ-the-moon-is-falling'],
    },
    'Gravitation':{
      'Universal gravitation':['draft-3.2.9-12.L-0'],
      'Orbits':['draft-3.3.9-12.D-0'],
    },
    'Work & Energy':{
      'Work':['tb-energy-1', 'tb-energy-6', 'tb-energy-8', 'tb-energy-15', 'tb-energy-23', 'wk-7-1a', 'wk-7-1b', 'wk-7-3b', 'xb-energy-carrying-a-box-across-the-room',
        'wk-7-3a', 'wk-8-4a', 'tb-energy-4', 'xb-energy-energy-quantities-and-si-units'],
      'Kinetic energy and the work-energy theorem':['q_energy_rank', 's-tf-ke', 'tb-energy-2', 'tb-energy-12', 'tb-energy-22', 'wk-7-2a', 'xb-energy-kinetic-energy-of-a-meteor',
        'xb-energy-braking-force-from-energy', 'xb-energy-kinetic-energy-is-never-negative', 'gx-energy-graph-kinetic-energy-and-speed-squared',
        'xb-energy-energy-bars-pushing-a-moving-cart', 'xb-energy-speed-and-braking-distance', 'xb-energy-work-and-energy-changes', 'wk-7-1b',
        'xb-energy-forms-of-energy-and-units', 'xb-energy-energy-terms-and-definitions'],
      'Potential energy':['n-spring', 'tb-energy-9', 'wk-7-3a', 'wk-8-2a', 'xb-energy-graph-gpe-against-height', 's-coaster', 'tb-energy-5', 'draft-3.2.9-12.P-0',
        'xb-energy-forms-of-energy-and-units', 'xb-energy-energy-quantities-and-si-units', 'xb-energy-energy-terms-and-definitions'],
      'Conservation of energy':['s-coaster', 'tb-energy-3', 'tb-energy-5', 'tb-energy-7', 'tb-energy-10', 'tb-energy-14', 'tb-energy-16', 'tb-energy-18', 'tb-energy-20', 'tb-energy-21',
        'wk-8-1a', 'wk-8-3a', 'wk-8-4a', 'wk-8-5a', 'xb-energy-bungee-jump', 'xb-energy-pole-vault', 'xb-energy-burning-off-a-snack',
        'xb-energy-spring-gun-fired-straight-up', 'xb-energy-loop-the-loop', 'xb-energy-twice-the-drop-height', 'draft-3.2.9-12.P-0', 'draft-3.2.9-12.P-1',
        'xb-energy-energy-bars-ball-dropped-from-a-ledge', 'xb-energy-energy-bars-spring-popper', 'xb-energy-energy-bars-box-sliding-to-a-stop',
        'xb-energy-pick-the-bar-chart-cart-halfway-down', 'xb-energy-energy-position-graph-coaster-track', 'xb-energy-why-the-first-coaster-hill-is-tallest',
        'xb-energy-pendulum-energy-pie-charts'],
      'Power and efficiency':['tb-energy-4', 'tb-energy-11', 'tb-energy-13', 'tb-energy-17', 'tb-energy-19', 'wk-7-4a', 'xb-energy-hydroelectric-dam', 'xb-energy-efficiency-of-a-light-bulb',
        'xb-energy-power-of-a-cyclist', 'xb-energy-escalator-power', 'draft-3.2.9-12.O-0', 'draft-3.2.9-12.Q-0', 'draft-3.2.9-12.Q-1',
        'xb-energy-energy-time-graph-a-winch', 'xb-energy-forms-of-energy-and-units', 'xb-energy-energy-quantities-and-si-units',
        'xb-energy-energy-terms-and-definitions'],
    },
    'Momentum':{
      'Momentum and impulse':['s-rank-p', 'tb-mom-1', 'tb-mom-4', 'tb-mom-5', 'tb-mom-7', 'tb-mom-8', 'tb-mom-13', 'tb-mom-16', 'tb-mom-17', 'wk-9-3a', 'wk-9-8a', 'xb-mom-airbag-force',
        'xb-mom-egg-drop', 'xb-mom-golf-drive', 'xb-mom-ball-dropped-and-bouncing', 'xb-mom-momentum-of-a-running-back', 'xb-mom-bouncing-gives-a-bigger-impulse',
        'draft-3.2.9-12.K-0', 'draft-3.2.9-12.K-1'],
      'Conservation of momentum':['q-blank-momentum', 's-carts', 'tb-mom-2', 'tb-mom-3', 'tb-mom-9', 'tb-mom-10', 'tb-mom-12', 'tb-mom-14', 'tb-mom-15', 'wk-9-5a', 'wk-9-8a', 'wk-9-4a',
        'xb-mom-stranded-astronaut', 'xb-mom-skaters-collide-at-right-angles', 'xb-mom-tackle-on-the-field', 'xb-mom-firework-splits', 'xb-mom-catching-a-medicine-ball',
        'draft-3.2.9-12.J-0', 'draft-3.2.9-12.J-1'],
      'Collisions':['q-blank-momentum', 's-carts', 'tb-mom-2', 'tb-mom-6', 'tb-mom-10', 'tb-mom-11', 'tb-mom-12', 'tb-mom-14', 'tb-mom-15', 'tb-mom-18', 'wk-9-5a', 'wk-9-5b',
        'wk-9-6a', 'xb-mom-skaters-collide-at-right-angles', 'xb-mom-tackle-on-the-field', 'xb-mom-catching-a-medicine-ball', 'xb-mom-glancing-pool-shot',
        'draft-3.2.9-12.J-0'],
      'Center of mass':['wk-9-7a', 'wk-9-7b'],
    },
    'Rotation & Torque':{
      'Rotational motion':['tb-rot-3', 'tb-rot-9', 'xb-rot-spinning-up-a-wheel', 'xb-rot-belt-and-pulleys', 'xb-rot-how-many-turns-of-a-tire'],
      'Torque':['tb-rot-1', 'tb-rot-2', 'tb-rot-4', 'tb-rot-6', 'tb-rot-7', 'tb-rot-8', 'tb-rot-11', 'xb-rot-torque-to-spin-a-disk', 'xb-rot-ladder-against-a-wall',
        'xb-rot-holding-a-ball-in-your-hand', 'xb-rot-hanging-mobile'],
      'Equilibrium and center of mass':['tb-rot-2', 'tb-rot-10', 'tb-rot-11', 'tb-rot-13', 'xb-rot-ladder-against-a-wall', 'xb-rot-holding-a-ball-in-your-hand', 'xb-rot-hanging-mobile'],
      'Rotational inertia':['tb-rot-5', 'xb-rot-torque-to-spin-a-disk', 'xb-rot-atwood-machine-with-a-heavy-pulley', 'xb-rot-hoop-or-disk'],
      'Rotational kinetic energy':['xb-rot-flywheel-energy', 'xb-rot-ball-rolling-down-a-ramp', 'xb-rot-hoop-or-disk'],
      'Angular momentum':['tb-rot-12', 'xb-rot-skater-pulls-in-her-arms'],
    },
    'Fluids':{
      'Density and pressure':['tb-fluids-7', 'tb-fluids-10', 'xb-fluids-snowshoes'],
      'Pressure with depth':['tb-fluids-1', 'tb-fluids-11', 'xb-fluids-submarine-at-depth', 'xb-fluids-force-on-an-aquarium-window', 'xb-fluids-blood-pressure-head-to-foot',
        'xb-fluids-how-high-a-straw-can-work'],
      'Buoyancy and Archimedes’ principle':['tb-fluids-2', 'tb-fluids-3', 'tb-fluids-8', 'tb-fluids-9', 'tb-fluids-10', 'tb-fluids-12', 'xb-fluids-iceberg', 'xb-fluids-hot-air-balloon-lift',
        'xb-fluids-raft-load-limit'],
      'Pascal’s principle':['tb-fluids-4'],
      'Fluid flow and Bernoulli’s principle':['tb-fluids-5', 'tb-fluids-6', 'xb-fluids-garden-hose-nozzle', 'xb-fluids-filling-a-pool', 'xb-fluids-leak-in-a-water-tank', 'xb-fluids-lift-on-a-wing'],
    },
    'Thermal Energy':{
      'Temperature and thermal equilibrium':['tb-heat-2', 'tb-heat-5', 'tb-heat-13', 'draft-3.2.9-12.R-1'],
      'Specific heat and calorimetry':['tb-heat-1', 'tb-heat-3', 'tb-heat-7', 'tb-heat-11', 'tb-heat-12', 'xb-heat-cooling-coffee', 'xb-heat-electric-kettle', 'xb-heat-ice-cubes-in-lemonade',
        'xb-heat-steam-burn', 'xb-heat-hot-brakes', 'xb-heat-warmer-at-the-bottom-of-a-waterfall', 'xb-heat-warming-a-swimming-pool', 'xb-heat-mild-coastal-weather',
        'gx-heat-graph-heating-water', 'draft-3.2.9-12.R-0'],
      'Phase changes and latent heat':['tb-heat-4', 'tb-heat-10', 'tb-heat-11', 'tb-heat-15', 'xb-heat-ice-cubes-in-lemonade', 'xb-heat-steam-burn'],
      'Thermal expansion':['tb-heat-8', 'xb-heat-aluminum-pan-in-the-oven', 'xb-heat-gas-can-overflow'],
      'Conduction, convection, and radiation':['tb-heat-5', 'tb-heat-6', 'tb-heat-9', 'tb-heat-14', 'xb-heat-heat-through-a-window', 'xb-heat-twice-as-hot-how-much-brighter', 'draft-3.2.9-12.R-1'],
    },
    'Thermodynamics':{
      'Gas laws':['tb-thermo-7', 'tb-thermo-8', 'tb-thermo-9', 'xb-thermo-tire-on-a-cold-morning', 'xb-thermo-balloon-in-the-freezer', 'xb-thermo-diver-s-bubble',
        'xb-thermo-moles-of-air-in-a-classroom'],
      'Kinetic theory of gases':['xb-thermo-energy-of-a-gas-molecule', 'xb-thermo-how-fast-nitrogen-molecules-move'],
      'First law and work by a gas':['tb-thermo-1', 'tb-thermo-2', 'xb-thermo-work-when-pressure-changes', 'xb-thermo-squeezing-a-bike-pump', 'xb-thermo-work-around-a-rectangular-cycle',
        'xb-thermo-adiabatic-process'],
      'Heat engines and refrigerators':['tb-thermo-3', 'tb-thermo-4', 'tb-thermo-5', 'tb-thermo-10', 'xb-thermo-power-plant-efficiency-limit', 'xb-thermo-heat-thrown-away-by-an-engine',
        'xb-thermo-heat-pump', 'xb-thermo-moving-heat-from-cold-to-hot'],
      'Second law and entropy':['tb-thermo-4', 'tb-thermo-5', 'tb-thermo-6', 'xb-thermo-power-plant-efficiency-limit', 'xb-thermo-moving-heat-from-cold-to-hot'],
    },
    'Waves':{
      'Simple harmonic motion':['tb-waves-2', 'tb-waves-3', 'xb-waves-pendulum-for-a-chosen-period', 'xb-waves-pendulum-on-the-moon', 'xb-waves-spring-constant-from-a-bounce',
        'xb-waves-top-speed-on-a-spring', 'gx-waves-graph-finding-g-with-a-pendulum'],
      'Wave properties':['q_waves_fib', 'ld-wave', 'tb-waves-4', 'tb-waves-6', 'tb-waves-8', 'tb-waves-14', 'xb-waves-hummingbird-wings', 'xb-waves-tripling-the-amplitude',
        'xb-waves-period-and-frequency'],
      'Wave speed, frequency, and wavelength':['s-wave', 'tb-waves-1', 'tb-waves-7', 'tb-waves-11', 'tb-waves-12', 'xb-waves-stadium-wave', 'xb-waves-tsunami-speed', 'xb-waves-microwave-oven-wavelength',
        'xb-waves-how-far-away-was-the-earthquake', 'xb-waves-tightening-a-rope', 'gx-waves-graph-wave-speed-on-a-string', 'draft-3.2.9-12.T-0', 'draft-3.2.9-12.T-1'],
      'Reflection and changing media':['tb-waves-10', 'tb-waves-16', 'draft-3.2.9-12.T-1'],
      'Interference and standing waves':['tb-waves-5', 'tb-waves-9', 'tb-waves-13', 'tb-waves-15', 'xb-waves-notes-on-a-guitar-string'],
      'Sound and light waves':['n-lens', 'tb-waves-7', 'xb-waves-microwave-oven-wavelength', 'draft-3.2.9-12.T-1'],
    },
    'Sound':{
      'Speed of sound and echoes':['tb-sound-1', 'tb-sound-2', 'tb-sound-7', 'tb-sound-12', 'tb-sound-13', 'tb-sound-17', 'xb-sound-bat-echolocation', 'xb-sound-sonar-depth',
        'xb-sound-wavelength-of-a-sound', 'xb-sound-hearing-the-start-gun-late'],
      'Pitch, loudness, and decibels':['tb-sound-6', 'tb-sound-11', 'tb-sound-14', 'tb-sound-16', 'tb-sound-18', 'xb-sound-walking-away-to-make-it-quieter', 'xb-sound-more-machines-more-decibels'],
      'Doppler effect':['tb-sound-5', 'xb-sound-siren-coming-toward-you', 'xb-sound-train-horn-moving-away'],
      'Resonance and harmonics':['tb-sound-3', 'tb-sound-4', 'tb-sound-8', 'tb-sound-9', 'tb-sound-15', 'xb-sound-length-of-a-flute', 'xb-sound-blowing-across-a-bottle',
        'xb-sound-pressing-a-guitar-fret', 'xb-sound-breaking-a-glass-with-sound'],
      'Beats':['tb-sound-10', 'xb-sound-tuning-with-beats'],
    },
    'Light & Mirrors':{
      'Light and the EM spectrum':['tb-light-1', 'tb-light-3', 'tb-light-5', 'xb-light-laser-to-the-moon', 'xb-light-am-radio-wavelength'],
      'Intensity and polarization':['tb-light-9', 'tb-light-10', 'xb-light-three-polarizers', 'gx-light-graph-bulb-power-from-intensity-data'],
      'Reflection and plane mirrors':['tb-light-4', 'tb-light-6', 'xb-light-full-length-mirror', 'xb-light-rotating-a-mirror', 'xb-light-images-between-two-mirrors',
        'xb-light-plane-mirror-images-are-virtual'],
      'Curved mirrors':['tb-light-2', 'tb-light-8', 'tb-light-12', 'xb-light-makeup-mirror', 'xb-light-focus-of-a-satellite-dish'],
      'Color':['tb-light-7', 'tb-light-11', 'xb-light-why-the-sky-is-blue', 'xb-light-yellow-light-on-a-blue-shirt'],
    },
    'Refraction & Lenses':{
      'Index of refraction and Snell’s law':['tb-refr-1', 'tb-refr-5', 'tb-refr-6', 'tb-refr-8', 'tb-refr-10', 'tb-refr-11', 'tb-refr-13', 'xb-refr-light-entering-a-diamond',
        'xb-refr-speed-of-light-in-a-material', 'xb-refr-wavelength-inside-glass', 'xb-refr-water-into-air-at-an-angle'],
      'Total internal reflection':['tb-refr-3', 'tb-refr-15', 'xb-refr-why-diamonds-sparkle'],
      'Dispersion and rainbows':['tb-refr-4', 'xb-refr-where-to-look-for-a-rainbow'],
      'Lenses and images':['tb-refr-2', 'tb-refr-7', 'tb-refr-12', 'tb-refr-14', 'xb-refr-camera-focus', 'xb-refr-classroom-projector', 'xb-refr-object-at-the-focal-point'],
      'Optical instruments and vision':['tb-refr-7', 'tb-refr-9', 'tb-refr-12', 'xb-refr-camera-focus', 'xb-refr-classroom-projector', 'xb-refr-backyard-telescope', 'xb-refr-reading-glasses'],
    },
    'Interference & Diffraction':{
      'Path difference and interference':['tb-interf-8', 'xb-interf-dead-spot-between-speakers'],
      'Double-slit interference':['tb-interf-1', 'tb-interf-8', 'xb-interf-wavelength-from-a-double-slit', 'xb-interf-red-or-blue-fringes'],
      'Single-slit diffraction and resolution':['tb-interf-4', 'tb-interf-5', 'tb-interf-6', 'tb-interf-9', 'xb-interf-central-bright-band-from-a-slit', 'xb-interf-seeing-two-headlights',
        'xb-interf-narrow-slit-wide-pattern'],
      'Diffraction gratings':['tb-interf-2', 'xb-interf-lines-on-a-grating-from-its-pattern', 'xb-interf-how-many-orders', 'xb-interf-cd-rainbow'],
      'Thin films':['tb-interf-3', 'tb-interf-7', 'xb-interf-anti-glare-coating'],
    },
    'Electrostatics':{
      'Electric charge':['tb-estat-5', 'tb-estat-7', 'tb-estat-8', 'tb-estat-9', 'tb-estat-14', 'xb-estat-rubbing-a-balloon', 'xb-estat-touching-two-spheres',
        'xb-estat-no-field-inside-a-conductor'],
      'Coulomb’s law':['tb-estat-1', 'tb-estat-4', 'tb-estat-9', 'tb-estat-12', 'xb-estat-moving-charges-farther-apart', 'xb-estat-middle-charge-between-opposite-charges',
        'xb-estat-proton-and-electron-in-hydrogen', 'xb-estat-gravity-versus-electric-force', 'draft-3.2.9-12.L-1'],
      'Electric field':['tb-estat-2', 'tb-estat-3', 'tb-estat-6', 'tb-estat-10', 'tb-estat-11', 'tb-estat-15', 'xb-estat-field-at-the-corner', 'xb-estat-where-the-field-is-zero',
        'xb-estat-stopping-a-proton', 'xb-estat-oil-drop-experiment', 'xb-estat-no-field-inside-a-conductor'],
      'Electric potential and energy':['tb-estat-10', 'tb-estat-13', 'xb-estat-electron-gun', 'draft-3.2.9-12.S-0'],
    },
    'Electric Potential & Current':{
      'Potential difference':['tb-current-4', 'xb-current-energy-gained-by-an-electron', 'xb-current-batteries-and-constant-current'],
      'Electric current':['tb-current-1', 'tb-current-7', 'tb-current-10', 'tb-current-11', 'xb-current-electrons-through-a-wire', 'xb-current-phone-battery-life',
        'xb-current-batteries-and-constant-current'],
      'Resistance and Ohm’s law':['tb-current-2', 'tb-current-5', 'tb-current-6', 'tb-current-12', 'tb-current-13', 'xb-current-resistance-of-a-copper-wire', 'xb-current-space-heater-resistance',
        'xb-current-hot-wire-more-resistance', 'xb-current-60-w-or-100-w', 'gx-current-graph-resistance-from-voltage-and-current'],
      'Electric power and energy':['tb-current-2', 'tb-current-3', 'tb-current-6', 'tb-current-8', 'tb-current-9', 'tb-current-10', 'tb-current-11', 'xb-current-current-in-a-lamp',
        'xb-current-switching-to-led-bulbs', 'xb-current-space-heater-resistance', 'xb-current-energy-to-make-toast', 'xb-current-electric-car-range',
        'xb-current-60-w-or-100-w'],
    },
    'DC Circuits':{
      'Ohm’s law':['q_circuit', 's-fill-ohm', 'tb-circuits-13', 'tb-circuits-14', 'xb-circuits-batteries-facing-opposite-ways'],
      'Series circuits':['q_circuit', 'tb-circuits-1', 'tb-circuits-3', 'tb-circuits-6', 'tb-circuits-11', 'tb-circuits-14', 'tb-circuits-16', 'xb-circuits-string-of-holiday-lights',
        'xb-circuits-voltmeter-across-one-resistor', 'xb-circuits-bulbs-use-up-current'],
      'Parallel circuits':['n-parallel', 'tb-circuits-2', 'tb-circuits-4', 'tb-circuits-7', 'tb-circuits-9', 'tb-circuits-10', 'tb-circuits-12', 'tb-circuits-16',
        'xb-circuits-identical-resistors-in-parallel', 'xb-circuits-splitting-the-current', 'xb-circuits-strand-of-lights-in-parallel'],
      'Combination circuits':['tb-circuits-8', 'xb-circuits-two-in-series-one-across-them', 'xb-circuits-balancing-a-bridge'],
      'Electric power in circuits':['tb-circuits-3', 'tb-circuits-9', 'tb-circuits-16', 'xb-circuits-camera-flash', 'xb-circuits-strand-of-lights-in-parallel'],
      'Meters, batteries, and safety':['tb-circuits-5', 'tb-circuits-13', 'tb-circuits-17', 'xb-circuits-batteries-facing-opposite-ways', 'xb-circuits-voltmeter-across-one-resistor',
        'xb-circuits-bird-on-a-power-line'],
      'Capacitors':['tb-circuits-15', 'xb-circuits-camera-flash', 'xb-circuits-capacitors-in-series', 'xb-circuits-time-constant-of-an-rc-circuit'],
    },
    'Magnetism':{
      'Magnets and magnetic fields':['tb-magnet-4', 'tb-magnet-5', 'tb-magnet-6', 'tb-magnet-11'],
      'Force on a moving charge':['tb-magnet-1', 'tb-magnet-7', 'tb-magnet-8', 'tb-magnet-12', 'xb-magnet-electron-crossing-a-magnetic-field', 'xb-magnet-speed-from-the-circle-size',
        'xb-magnet-mass-spectrometer', 'xb-magnet-cyclotron-frequency', 'xb-magnet-velocity-selector', 'xb-magnet-right-hand-rule',
        'xb-magnet-magnetic-forces-do-no-work'],
      'Force on a current-carrying wire':['tb-magnet-2', 'tb-magnet-9', 'xb-magnet-wire-at-an-angle-to-a-field', 'xb-magnet-torque-on-a-motor-coil', 'xb-magnet-earth-s-field-on-a-power-line'],
      'Magnetic fields from currents':['tb-magnet-3', 'tb-magnet-5', 'tb-magnet-9', 'tb-magnet-10', 'xb-magnet-field-at-the-center-of-a-loop', 'xb-magnet-designing-a-solenoid'],
    },
    'Electromagnetic Induction':{
      'Induced emf and Faraday’s law':['tb-induct-1', 'tb-induct-3', 'tb-induct-6', 'xb-induct-flipping-a-coil', 'xb-induct-voltage-across-an-airplane-s-wings', 'xb-induct-sliding-rod-on-rails',
        'xb-induct-energy-in-an-inductor', 'xb-induct-induction-cooktop'],
      'Lenz’s law':['tb-induct-4', 'xb-induct-magnet-dropped-through-a-copper-pipe'],
      'Generators and AC':['tb-induct-5', 'tb-induct-7', 'xb-induct-peak-emf-from-spin-rate', 'xb-induct-peak-voltage-of-a-wall-outlet', 'xb-induct-current-in-a-heater-on-ac'],
      'Transformers and power lines':['tb-induct-2', 'tb-induct-8', 'tb-induct-9', 'tb-induct-10', 'xb-induct-neon-sign-transformer', 'xb-induct-transformers-and-dc'],
    },
    'Electromagnetism':{
      'Magnetic fields from currents':['draft-3.2.9-12.M-1'],
      'Electromagnetic induction':['draft-3.2.9-12.M-0'],
      'Energy in magnetic fields':['draft-3.2.9-12.S-1'],
    },
    'Waves & Information':{
      'Digital and analog signals':['draft-3.2.9-12.U-0'],
      'Fiber optics':['draft-3.2.9-12.X-0'],
    },
    'Electromagnetic Spectrum':{
      'The EM spectrum':['draft-3.2.9-12.W-0', 'draft-3.2.9-12.W-1'],
      'Ionizing radiation':['draft-3.2.9-12.W-0', 'draft-3.2.9-12.W-1'],
    },
    'Modern Physics':{
      'Photons and photon energy':['tb-quantum-1', 'tb-quantum-8', 'tb-quantum-9', 'xb-quantum-photon-energy-in-electron-volts', 'xb-quantum-photons-from-a-radio-station', 'xb-quantum-x-ray-tube',
        'xb-quantum-temperature-of-a-star', 'xb-quantum-momentum-of-a-photon', 'xb-quantum-ultraviolet-or-infrared', 'draft-3.2.9-12.V-0', 'draft-3.2.9-12.V-1'],
      'Photoelectric effect':['tb-quantum-2', 'tb-quantum-5', 'tb-quantum-6', 'tb-quantum-7', 'tb-quantum-10', 'xb-quantum-threshold-wavelength',
        'xb-quantum-kinetic-energy-of-photoelectrons', 'draft-3.2.9-12.V-1'],
      'Atomic energy levels and spectra':['tb-quantum-3', 'tb-quantum-11', 'xb-quantum-ionizing-hydrogen'],
      'Matter waves':['tb-quantum-4', 'tb-quantum-12', 'xb-quantum-electron-gun-wavelength', 'xb-quantum-electrons-interfere'],
    },
    'Nuclear Physics':{
      'Nuclei and isotopes':['tb-nuclear-6', 'tb-nuclear-14', 'xb-nuclear-size-of-a-nucleus', 'xb-nuclear-neutrons-in-carbon-14'],
      'Radioactive decay':['tb-nuclear-3', 'tb-nuclear-5', 'tb-nuclear-9', 'tb-nuclear-13', 'xb-nuclear-carbon-14-decays-to'],
      'Half-life':['tb-nuclear-1', 'tb-nuclear-7', 'tb-nuclear-8', 'tb-nuclear-12', 'xb-nuclear-medical-tracer', 'xb-nuclear-decay-constant', 'xb-nuclear-below-one-percent',
        'xb-nuclear-radon-in-a-basement', 'xb-nuclear-heat-and-half-life', 'draft-3.2.9-12.H-0'],
      'Fission and fusion':['tb-nuclear-4', 'tb-nuclear-10', 'tb-nuclear-15', 'xb-nuclear-energy-from-fusion', 'xb-nuclear-energy-in-a-kilogram-of-uranium', 'draft-3.2.9-12.H-1'],
      'Mass-energy and binding energy':['tb-nuclear-2', 'tb-nuclear-11', 'xb-nuclear-energy-from-fusion', 'xb-nuclear-energy-in-a-kilogram-of-uranium'],
    },
    'Relativity':{
      'Postulates of relativity':['tb-relat-3', 'xb-relat-adding-speeds-near-c', 'xb-relat-simultaneous-for-whom'],
      'Time dilation':['tb-relat-1', 'tb-relat-4', 'xb-relat-muons-reach-the-ground', 'xb-relat-twin-trip', 'xb-relat-speed-for-a-given-time-stretch'],
      'Length contraction':['tb-relat-2', 'tb-relat-6', 'xb-relat-muons-reach-the-ground'],
      'Relativistic energy':['tb-relat-5', 'xb-relat-rest-energy-of-an-electron', 'xb-relat-kinetic-energy-near-light-speed'],
    },
  };
  // the state-test style questions (morebank7.js) carry their own topic tags
  if (typeof stBankTopics === 'function'){ const X = stBankTopics(); Object.keys(X).forEach(u => { B[u] = B[u] || {}; Object.keys(X[u]).forEach(t => { B[u][t] = (B[u][t] || []).concat(X[u][t]); }); }); }
  return B;
}
// Words that suggest a topic, by topic name in lower case (any unit). A topic's own name also counts, minus words of its unit's name.
function topicKeywords(){
  return {
    'position and displacement':['displacement', 'position', 'distance traveled', 'odometer'],
    'speed and velocity':['speed', 'velocity', 'km/h', 'mph', 'average velocity'],
    'acceleration':['accelerat', 'speeds up', 'slows down', 'brakes', 'm/s²'],
    'motion graphs':['graph', 'slope', 'area under', 'position-time', 'velocity-time'],
    'free fall':['dropped', 'free fall', 'falls', 'thrown straight up', 'tossed', 'cliff', 'g = 9.8'],
    'projectile motion':['projectile', 'launched at', 'horizontally', 'range', 'angle above'],
    'newton’s first law':['inertia', 'first law', 'constant velocity', 'at rest', 'net force is zero', 'equilibrium'],
    'newton’s second law':['second law', 'net force', 'f = ma', 'fnet'],
    'newton’s third law':['third law', 'reaction', 'action', 'force pair', 'pushes back'],
    'weight and normal force':['weight', 'normal force', 'scale reads', 'elevator', 'apparent weight'],
    'friction':['friction', 'coefficient', 'μ', 'kinetic friction', 'static friction', 'rough'],
    'inclined planes':['incline', 'ramp', 'slope', 'hill', 'angle of'],
    'hooke’s law':['spring', 'hooke', 'stretch', 'compress', 'spring constant', 'n/m', 'elastic'],
    'tension':['tension', 'rope', 'string', 'cable', 'cord', 'hangs', 'suspended'],
    'systems':['system', 'connected', 'two blocks', 'atwood', 'pulley', 'tied together', 'train of'],
    'pulleys':['pulley', 'atwood'],
    'free-body diagrams':['free-body', 'free body', 'force diagram', 'fbd'],
    'work':['work done', 'joules of work', 'pushes', 'pulls', 'lifts', 'carries', 'w = fd'],
    'kinetic energy and the work-energy theorem':['kinetic energy', 'ke', 'work-energy', '½mv²', 'braking distance'],
    'potential energy':['potential energy', 'gpe', 'pe', 'height', 'spring', 'mgh'],
    'conservation of energy':['conserv', 'roller coaster', 'coaster', 'pendulum', 'swings', 'bar chart', 'energy bar', 'mechanical energy'],
    'power and efficiency':['power', 'watt', 'efficien', 'per second', 'horsepower', 'kwh'],
    'momentum and impulse':['momentum', 'impulse', 'kg·m/s', 'force-time', 'airbag', 'follow through'],
    'conservation of momentum':['conserv', 'recoil', 'explod', 'push off', 'together'],
    'collisions':['collision', 'collide', 'elastic', 'inelastic', 'stick together', 'bounce', 'crash'],
    'center of mass':['center of mass', 'balanc', 'balance point'],
    'pulleys and atwood machines':['pulley', 'atwood', 'hanging block', 'hanging mass', 'over a'],
    // other units
    'si units and prefixes':['si unit', 'base unit', 'prefix', 'milli', 'kilo', 'micro'],
    'unit conversions':['convert', 'in meters', 'in kilometers', 'per liter', 'miles', 'km/h', 'in seconds'],
    'scientific notation and significant figures':['significant', 'sig fig', 'scientific notation', 'rounded', 'decimal places'],
    'accuracy, precision, and error':['accura', 'precis', 'percent error', 'accepted value', 'uncertainty'],
    'dimensional analysis':['dimension', 'dimensionally', 'base units'],
    'estimation':['estimate', 'roughly', 'about how many', 'order of magnitude'],
    'scalars and vectors':['scalar', 'vector'],
    'density':['density', 'kg/m³', 'g/cm³'],
    'graphs and relationships':['proportional', 'plot', 'best-fit', 'slope'],
    'vectors and components':['component', 'resultant', 'north of east', 'east of north', 'vector', 'walks', 'displacement'],
    'relative velocity':['relative to', 'current', 'crosswind', 'wind blows', 'river', 'walkway'],
    'projectiles launched horizontally':['horizontally', 'rolls off', 'off the edge', 'off a table', 'drops a', 'dropped from a plane'],
    'projectiles launched at an angle':['above the horizontal', 'above horizontal', 'launch angle', 'kicked', 'range', 'highest point'],
    'uniform circular motion':['circle', 'circular', 'centripetal acceleration', 'revolution', 'period', 'rpm', 'lap'],
    'centripetal force':['centripetal force', 'curve', 'loop', 'banked', 'ferris', 'string', 'top of', 'bottom of'],
    'universal gravitation':['gravitational force', 'g = 6.67', '6.67', 'gravity on', 'planet', 'earth radii'],
    'orbits and kepler’s laws':['orbit', 'satellite', 'kepler', 'escape'],
    'orbits':['orbit', 'satellite', 'kepler', 'escape'],
    'rotational motion':['angular speed', 'angular velocity', 'rad/s', 'revolutions', 'rpm', 'spins'],
    'torque':['torque', 'wrench', 'lever arm', 'hinge', 'n·m'],
    'equilibrium and center of mass':['balanc', 'seesaw', 'center of mass', 'tip over', 'plank', 'supports', 'ladder'],
    'rotational inertia':['rotational inertia', 'moment of inertia', 'hoop', 'disk'],
    'rotational kinetic energy':['rotational kinetic', 'rolls without slipping', 'flywheel', 'rolling'],
    'angular momentum':['angular momentum', 'pulls in', 'arms in', 'spins faster'],
    'density and pressure':['pressure', 'pascal', 'pa', 'n/m²', 'area'],
    'pressure with depth':['below the surface', 'depth', 'deep', 'barometer', 'gauge pressure'],
    'buoyancy and archimedes’ principle':['buoyan', 'float', 'sink', 'archimedes', 'under water', 'submerged'],
    'pascal’s principle':['hydraulic', 'pascal', 'piston'],
    'fluid flow and bernoulli’s principle':['flow', 'bernoulli', 'pipe', 'nozzle', 'hose', 'wing'],
    'temperature and thermal equilibrium':['temperature', 'kelvin', 'fahrenheit', 'celsius', 'thermal equilibrium', 'heat flow'],
    'specific heat and calorimetry':['specific heat', 'c = ', 'heat', 'warm', 'cool', 'mixed', 'calorimeter'],
    'phase changes and latent heat':['melt', 'boil', 'freez', 'condens', 'latent', 'ice', 'steam', 'vapor'],
    'thermal expansion':['expan', 'expand', 'α', 'wider', 'longer'],
    'conduction, convection, and radiation':['conduct', 'convect', 'radiat', 'insulat', 'vacuum bottle'],
    'gas laws':['ideal gas', 'pv = nrt', 'pressure', 'volume', 'mol', 'sealed', 'boyle', 'charles'],
    'kinetic theory of gases':['molecule', 'rms', 'average kinetic energy', 'k_b'],
    'first law and work by a gas':['first law', 'internal energy', 'work done by the gas', 'expands', 'adiabatic', 'p–v'],
    'heat engines and refrigerators':['engine', 'refrigerator', 'heat pump', 'efficien', 'reservoir', 'carnot'],
    'second law and entropy':['entropy', 'second law', '100%', 'cold to hot'],
    'simple harmonic motion':['pendulum', 'oscillat', 'bounces on a spring', 'period', 'mass on a spring', 'simple harmonic'],
    'wave properties':['amplitude', 'crest', 'trough', 'transverse', 'longitudinal', 'medium', 'period', 'frequency'],
    'wave speed, frequency, and wavelength':['wave speed', 'wavelength', 'v = fλ', 'how fast'],
    'reflection and changing media':['reflect', 'fixed end', 'free end', 'new medium', 'into water'],
    'interference and standing waves':['interfer', 'standing wave', 'node', 'antinode', 'harmonic', 'superposition', 'pulses'],
    'sound and light waves':['sound', 'light', 'radio', 'microwave', 'lens'],
    'speed of sound and echoes':['echo', 'speed of sound', '343', 'sonar', 'thunder', 'hear'],
    'pitch, loudness, and decibels':['decibel', 'db', 'intensity', 'loud', 'pitch', 'ultrasound', 'w/m²'],
    'doppler effect':['doppler', 'toward you', 'moving away', 'siren', 'approach'],
    'resonance and harmonics':['resonan', 'harmonic', 'fundamental', 'pipe', 'open at both ends', 'closed at one end', 'string', 'overtone'],
    'beats':['beat'],
    'light and the em spectrum':['electromagnetic', 'em spectrum', 'speed of light', 'c = 3.00', 'radio', 'frequency', 'wavelength'],
    'intensity and polarization':['polariz', 'intensity', 'brightness', 'w/m²'],
    'reflection and plane mirrors':['plane mirror', 'flat mirror', 'angle of reflection', 'reflect'],
    'curved mirrors':['concave', 'convex', 'focal length', 'mirror equation', 'magnification'],
    'color':['color', 'colour', 'red', 'blue', 'green', 'yellow', 'shirt', 'sky'],
    'index of refraction and snell’s law':['refract', 'index of refraction', 'snell', 'from the normal', 'bent'],
    'total internal reflection':['critical angle', 'total internal reflection', 'fiber', 'optical fiber', 'sparkle'],
    'dispersion and rainbows':['dispersion', 'prism', 'rainbow', 'white light'],
    'lenses and images':['lens', 'converging', 'diverging', 'focal', 'image distance', 'magnif'],
    'optical instruments and vision':['glasses', 'eye', 'camera', 'projector', 'telescope', 'microscope', 'magnifying', 'diopter', 'nearsighted', 'farsighted'],
    'path difference and interference':['path difference', 'in step', 'constructive', 'destructive', 'speakers'],
    'double-slit interference':['double slit', 'double-slit', 'two slits', 'fringe'],
    'single-slit diffraction and resolution':['single slit', 'single-slit', 'slit', 'diffraction', 'resolv', 'around a corner', 'pupil'],
    'diffraction gratings':['grating', 'lines per', 'order', 'cd'],
    'thin films':['thin film', 'soap', 'coating', 'oil slick', 'film'],
    'electric charge':['charge', 'electron', 'rubb', 'neutral', 'conductor', 'insulator', 'induction'],
    'coulomb’s law':['coulomb', 'electric force', 'k = 8.99', 'attract', 'repel', 'apart'],
    'electric field':['electric field', 'field lines', 'n/c', 'parallel plates', 'test charge'],
    'electric potential and energy':['potential', 'volt', 'potential difference', 'electron volt', 'ev', 'speeded up through', 'accelerated through'],
    'potential difference':['potential difference', 'volt', 'voltage', 'battery', 'ev'],
    'electric current':['current', 'ampere', 'amp', 'coulombs', 'electrons pass', 'mah', 'charge'],
    'resistance and ohm’s law':['resistance', 'resist', 'ohm', 'Ω', 'v = ir', 'resistivity', 'wire'],
    'electric power and energy':['power', 'watt', 'kwh', 'kilowatt-hour', 'cost', 'energy', 'bulb'],
    'ohm’s law':['ohm', 'v = ir', 'potential difference', 'resistance'],
    'series circuits':['series'],
    'parallel circuits':['parallel', 'branch'],
    'combination circuits':['series and parallel', 'combination', 'in series with a parallel', 'bridge', 'equivalent resistance'],
    'electric power in circuits':['power', 'watt', 'brighter', 'brightness'],
    'meters, batteries, and safety':['ammeter', 'voltmeter', 'emf', 'internal resistance', 'short circuit', 'fuse', 'breaker', 'shock'],
    'capacitors':['capacitor', 'capacitance', 'farad', 'μf', 'µf', 'rc circuit'],
    'magnets and magnetic fields':['magnet', 'compass', 'north pole', 'south pole', 'field lines', 'bar magnet'],
    'force on a moving charge':['moving charge', 'qvb', 'proton', 'electron', 'ion', 'circle', 'cyclotron', 'right-hand'],
    'force on a current-carrying wire':['current-carrying', 'force on the wire', 'bil', 'motor', 'wire carries'],
    'magnetic fields from currents':['solenoid', 'long straight wire', 'loop', 'μ₀', 'compass', 'current makes'],
    'induced emf and faraday’s law':['induc', 'faraday', 'flux', 'emf', 'coil', 'moving rod', 'rails'],
    'lenz’s law':['lenz', 'oppos', 'copper pipe', 'eddy'],
    'generators and ac':['generator', 'alternating', 'ac', 'rms', 'peak voltage', 'spins'],
    'transformers and power lines':['transformer', 'primary', 'secondary', 'turns', 'power line', 'transmission', 'step-up', 'step-down'],
    'electromagnetic induction':['induc', 'faraday', 'flux', 'coil', 'generator'],
    'energy in magnetic fields':['energy', 'magnets attract'],
    'digital and analog signals':['digital', 'analog', 'signal', 'bits'],
    'fiber optics':['fiber', 'optical', 'total internal reflection'],
    'the em spectrum':['radio', 'microwave', 'infrared', 'ultraviolet', 'x-ray', 'gamma', 'frequency'],
    'ionizing radiation':['ioniz', 'ultraviolet', 'x-ray', 'gamma', 'dna', 'sunburn'],
    'photons and photon energy':['photon', 'e = hf', 'planck', 'h = 6.63', 'quantum'],
    'photoelectric effect':['photoelectric', 'work function', 'threshold', 'stopping', 'ejects electrons'],
    'atomic energy levels and spectra':['energy level', 'spectral line', 'spectrum', 'n = ', 'hydrogen atom', 'emission', 'absorption', 'ioniz'],
    'matter waves':['de broglie', 'matter wave', 'wavelength of an electron', 'electron diffraction', 'electrons interfere'],
    'nuclei and isotopes':['isotope', 'neutrons', 'protons', 'mass number', 'atomic number', 'nucleus'],
    'radioactive decay':['alpha', 'beta', 'gamma', 'decay', 'radiation'],
    'half-life':['half-life', 'half life', 'remains', 'carbon dating', 'decay constant'],
    'fission and fusion':['fission', 'fusion', 'splits', 'chain reaction', 'reactor', 'sun'],
    'mass-energy and binding energy':['e = mc²', 'mc²', 'mass defect', 'binding energy', 'mass into energy', 'mev'],
    'postulates of relativity':['speed of light', 'postulate', 'simultaneous', 'observer', 'frame'],
    'time dilation':['clock', 'time dilation', 'runs slow', 'lifetime', 'twin', 'γ', 'lorentz'],
    'length contraction':['length contraction', 'shorter', 'contract', 'long when at rest'],
    'relativistic energy':['rest energy', 'mc²', 'kinetic energy', 'speed of light', 'mass'],
  };
}

// ---- Teacher settings. ui.js points this at S.meta.topicSets: {unit: {order:[topics], ren:{built-in name: current name, or '' when deleted}}}
var topicSetsGet = () => ({});
// Spaces tidied, and a typed straight apostrophe (Hooke's) made the same as the built-in names' curly one (Hooke’s)
function topicNorm(s){ return String(s == null ? '' : s).replace(/\s+/g, ' ').replace(/(\w)['`‘]/g, '$1’').trim(); }
function topicKey(s){ return topicNorm(s).toLowerCase().replace(/['‘’`]/g, '’'); }
function topicSet(unit){ const S0 = topicSetsGet() || {}; return S0[unit] && typeof S0[unit] === 'object' ? S0[unit] : null; }
// The name a built-in topic has now ('' when the teacher deleted it)
function topicRen(unit, name){ const s = topicSet(unit), r = s && s.ren; return r && Object.prototype.hasOwnProperty.call(r, name) ? topicNorm(r[name]) : name; }

var TOPIC_BY_ID = null;
// The built-in topics of a question id: [{unit, topic}]
function builtinTopicsOfId(id){
  if (!TOPIC_BY_ID){ TOPIC_BY_ID = {}; const B = builtinTopicLists();
    Object.keys(B).forEach(u => Object.keys(B[u]).forEach(t => B[u][t].forEach(x => { (TOPIC_BY_ID[x] = TOPIC_BY_ID[x] || []).push({unit:u, topic:t}); }))); }
  return id && TOPIC_BY_ID[id] || [];
}
// The built-in topics of a question, by its id or the one it came from (tweaks, practice twins, copies). Only those of its current unit.
function qBuiltinTopics(q){
  const u = q.topic || 'General';
  for (const id of [q.id, q.srcId, q.twistOf, q.twinOf, q.family]){
    const hit = builtinTopicsOfId(id); if (!hit.length) continue;
    return [...new Set(hit.filter(x => x.unit === u).map(x => topicRen(u, x.topic)).filter(Boolean))];
  }
  return [];
}
// True when the teacher (or an older build's lesson box) set this question's topics
function qTopicsOwn(q){ return !!q && (Array.isArray(q.topics) || typeof q.lesson === 'string'); }
// A question's topics, in the unit's teaching order ([] for none)
function qTopics(q){
  if (!q) return [];
  let L;
  if (Array.isArray(q.topics)) L = q.topics.map(topicNorm).filter(Boolean);
  else if (typeof q.lesson === 'string') L = topicNorm(q.lesson) ? [topicNorm(q.lesson)] : [];
  else L = qBuiltinTopics(q);
  L = [...new Set(L)];
  if (L.length > 1){ const u = q.topic || 'General'; L.sort((a, b) => topicRank(u, a) - topicRank(u, b) || a.localeCompare(b)); }
  return L;
}
// The first topic, for code that needs one ('' for none)
function qLesson(q){ return qTopics(q)[0] || ''; }
function qHasTopic(q, t){ return qTopics(q).includes(t); }
// Give a question exactly these topics (the teacher's choice from now on; an older q.lesson is left as it was)
function qSetTopics(q, list){ q.topics = [...new Set((list || []).map(topicNorm).filter(Boolean))]; return q; }

// The topic list of a unit in teaching order, before topics found only on questions
function topicOrder(unit){
  const s = topicSet(unit), base = (builtinUnitTopics()[unit] || []).map(t => topicRen(unit, t)).filter(Boolean);
  const own = s && Array.isArray(s.order) ? s.order.map(topicNorm).filter(Boolean) : null;
  return [...new Set(own ? own.concat(base.filter(t => !own.includes(t))) : base)];
}
// The topics of a unit in teaching order: the unit's list first, then any other topic its questions have (A–Z)
function topicsOf(unit, pool){
  const base = topicOrder(unit), extra = new Set();
  (pool || []).forEach(q => { if ((q.topic || 'General') !== unit) return; qTopics(q).forEach(t => { if (!base.includes(t)) extra.add(t); }); });
  return base.concat([...extra].sort((a, b) => a.localeCompare(b)));
}
function topicRank(unit, t){ const i = topicOrder(unit).indexOf(t); return !t ? 999 : i < 0 ? 500 : i; }
// Older names, kept so older callers work
function unitLessons(){ return builtinUnitTopics(); }
function lessonsOf(unit, pool){ return topicsOf(unit, pool); }
function lessonRank(unit, l){ return topicRank(unit, l); }
// Shuffle-friendly spread: take one question from each topic in turn, so a short list still covers the unit
function lessonSpread(list){
  const lanes = new Map(); list.forEach(q => { const k = (q.topic || 'General') + '|' + qLesson(q); if (!lanes.has(k)) lanes.set(k, []); lanes.get(k).push(q); });
  const L = [...lanes.values()], out = [];
  while (L.some(a => a.length)) L.forEach(a => { if (a.length) out.push(a.shift()); });
  return out;
}
// Two questions share a topic
function topicsOverlap(a, b){ const A = qTopics(a); return !!A.length && qTopics(b).some(t => A.includes(t)); }

// ---- Changing topics. Each returns how many questions changed. Settings changes go into topicSetsGet(). ----
function topicSetEnsure(unit, pool){
  const S0 = topicSetsGet(); if (!S0) return {order:[], ren:{}};
  const s = S0[unit] = topicSet(unit) || {};
  if (!Array.isArray(s.order)) s.order = topicsOf(unit, pool);
  if (!s.ren || typeof s.ren !== 'object') s.ren = {};
  return s;
}
// The unit's existing topic that a typed name means (same words, any capitals), or the typed name when it is new
function topicCanon(unit, name, pool, not){ name = topicNorm(name); const k = topicKey(name); return topicsOf(unit, pool).find(t => t !== not && topicKey(t) === k) || name; }
function topicAdd(unit, name, pool){ name = topicNorm(name); if (!name) return false; const s = topicSetEnsure(unit, pool); if (s.order.some(t => topicKey(t) === topicKey(name)) || topicCanon(unit, name, pool) !== name) return false; s.order.push(name); return true; }
// Rename a topic, or merge it into another (when "to" already exists). Every question with it follows.
function topicRename(unit, from, to, pool){
  from = topicNorm(from); to = topicNorm(to); if (!from || !to || from === to) return 0;
  const s = topicSetEnsure(unit, pool); let n = 0;
  (pool || []).forEach(q => { if ((q.topic || 'General') !== unit) return; const L = qTopics(q); if (!L.includes(from)) return; n++;
    if (qTopicsOwn(q)) qSetTopics(q, L.map(t => t === from ? to : t)); });
  topicBuiltinNames(unit).forEach(b => { if (topicRen(unit, b) === from) s.ren[b] = to; });
  const i = s.order.indexOf(from); if (i >= 0){ if (s.order.includes(to)) s.order.splice(i, 1); else s.order[i] = to; } else if (!s.order.includes(to)) s.order.push(to);
  if (typeof plTopicRenamed === 'function') plTopicRenamed(unit, from, to); // lesson plan days that list it follow
  if (typeof ssTopicRenamed === 'function') ssTopicRenamed(unit, from, to); // the student site keeps the topic open, with students' progress
  return n;
}
// The built-in names of a unit's topics (before any rename)
function topicBuiltinNames(unit){ return [...new Set((builtinUnitTopics()[unit] || []).concat(Object.keys(builtinTopicLists()[unit] || {})))]; }
// Delete a topic: questions keep everything else
function topicDelete(unit, name, pool){
  name = topicNorm(name); if (!name) return 0;
  const s = topicSetEnsure(unit, pool); let n = 0;
  (pool || []).forEach(q => { if ((q.topic || 'General') !== unit) return; const L = qTopics(q); if (!L.includes(name)) return; n++;
    if (qTopicsOwn(q)) qSetTopics(q, L.filter(t => t !== name)); });
  topicBuiltinNames(unit).forEach(b => { if (topicRen(unit, b) === name) s.ren[b] = ''; });
  s.order = s.order.filter(t => t !== name);
  return n;
}
function topicMove(unit, name, dir, pool){
  const s = topicSetEnsure(unit, pool), i = s.order.indexOf(name), j = i + dir;
  if (i < 0 || j < 0 || j >= s.order.length) return false;
  [s.order[i], s.order[j]] = [s.order[j], s.order[i]]; return true;
}
// Add or remove one topic on some questions (the bank's bulk buttons). Returns how many changed.
function topicTag(qs, name, on){
  name = topicNorm(name); if (!name) return 0; let n = 0;
  qs.forEach(q => { const L = qTopics(q), has = L.includes(name); if (has === !!on) return; n++; qSetTopics(q, on ? L.concat(name) : L.filter(t => t !== name)); });
  return n;
}

// ---- Suggestions from words in the question ----
var TOPIC_STOP = new Set(['and', 'the', 'of', 'in', 'on', 'for', 'law', 'laws', 'with', 'a', 'an', 'to', 'its', 'newton’s', 'newtons', 'first', 'second', 'third', 'theorem']);
function topicWords(unit, t){
  const own = topicKeywords()[topicKey(t)] || [], uw = topicKey(unit).split(/[^a-z’]+/).filter(w => w.length > 2);
  // words of the topic's name count too, except small words and words of the unit's name (force, forces, energy...)
  const nameW = topicKey(t).split(/[^a-z’²]+/).filter(w => w.length > 2 && !TOPIC_STOP.has(w) && !uw.some(x => x.startsWith(w) || w.startsWith(x)));
  return [...new Set(own.map(w => w.toLowerCase()).concat(nameW, [topicKey(t)]))];
}
// frictionless is not friction; a short word (KE, PE) must be the whole word, so "pe" does not match "per" or "people"
var topicWordRe = w => new RegExp((/^\w/.test(w) ? '\\b' : '') + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (w.length <= 3 && /\w$/.test(w) ? '\\b' : '(?!less)'), 'i');
// The unit's topics this question's words point to, best first (never ones it already has)
function topicSuggest(q, pool, max){
  const u = q.topic || 'General', have = qTopics(q);
  const txt = String((q.title || '') + ' ' + (q.stem || '') + ' ' + (q.modelAnswer || '') + ' ' + ((q.parts || []).map(p => p && p.prompt || '').join(' '))).replace(/<[^>]+>/g, ' ');
  return topicsOf(u, pool).filter(t => !have.includes(t)).map(t => ({t, n:topicWords(u, t).reduce((a, w) => a + (topicWordRe(w).test(txt) ? (w.length > 5 ? 2 : 1) : 0), 0)}))
    .filter(x => x.n > 0).sort((a, b) => b.n - a.n).filter((x, i, a) => x.n * 2 >= a[0].n).slice(0, max || 3).map(x => x.t); // close to the best match only
}

// One line of a question's text for a picker row: tags stripped, each {variable} shown with a middle value
function qStemLine(q, max){
  max = max || 130;
  const vars = {}; (q.vars || []).forEach(v => { if (!v || !v.name) return;
    if (Array.isArray(v.words) && v.words.length) { vars[v.name] = String(v.words[0]); return; }
    const a = +v.min, b = +v.max, st = +v.step;
    if (!isFinite(a)) { vars[v.name] = v.name; return; }
    let x = isFinite(b) && b > a ? (st > 0 ? a + st * Math.floor((b - a) / st / 2) : (a + b) / 2) : a;
    vars[v.name] = String(+x.toPrecision(4)); });
  let s = String(q.stem || '').replace(/<[^>]+>/g, ' ').replace(/\[\[([\s\S]*?)\]\]/g, '___')
    .replace(/\{=[^}]*\}/g, '…').replace(/\{(\w+)\}/g, (m, n) => vars[n] != null ? vars[n] : n)
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : s;
}
// Topic checkboxes for each unit in a unit picker (cls is the unit checkboxes' class). Shown while the unit is ticked.
// A question counts when ANY of its topics is ticked.
function lessonPickHTML(unit, pool, cls){
  const inU = pool.filter(q => (q.topic || 'General') === unit), cnt = new Map(); let none = 0;
  inU.forEach(q => { const L = qTopics(q); if (!L.length) none++; L.forEach(t => cnt.set(t, (cnt.get(t) || 0) + 1)); });
  const ls = topicsOf(unit, inU).filter(t => cnt.has(t));
  if (!ls.length) return '';
  // the unit you're teaching now starts with only the topics your lesson plans have reached (unchecked ones are one click away)
  const tt = typeof plTaught === 'function' ? plTaught(unit) : null, on = l => !tt || !l || tt.includes(l);
  // folded to one line ("All 6 topics") until the teacher wants to leave some out; open when some start unticked
  const all = ls.concat(none ? [''] : []), nOn = all.filter(on).length;
  return `<details class="lsn-fold"${nOn < all.length ? ' open' : ''}><summary>${lsnSumText(nOn, all.length)}</summary><div class="lsn-pick" role="group" aria-label="Topics in ${esc(unit)}">${all.map(l => `<label class="tog sm"><input type="checkbox" class="${cls}-l" data-unit="${esc(unit)}" value="${esc(l)}"${on(l) ? ' checked' : ''}><span>${l ? esc(l) : 'No topic'} <span class="help">${l ? cnt.get(l) : none}</span></span></label>`).join('')}</div></details>`;
}
const lsnSumText = (n, of) => n === of ? `All ${of} topics` : `${n} of ${of} topics`;
document.addEventListener('change', e => { const f = e.target.closest && e.target.closest('.lsn-fold'); if (!f) return; const c = [...f.querySelectorAll('.lsn-pick input')]; f.querySelector('summary').textContent = lsnSumText(c.filter(x => x.checked).length, c.length); });
// Which topics were ticked, for the units where some were left out: {unit: [topics]} ('' is "No topic")
function lessonPickRead(root, cls){
  const by = {}, all = {};
  root.querySelectorAll(`.${cls}-l`).forEach(c => { const u = c.dataset.unit; (all[u] = all[u] || []).push(c); });
  Object.keys(all).forEach(u => { if (all[u].some(c => !c.checked)) by[u] = all[u].filter(c => c.checked).map(c => c.value); });
  return by;
}
// An unticked topic means the class hasn't covered it: a question on it stays out, even when its other topics are ticked
function lessonPass(q, by){ const L = by && by[q.topic || 'General']; if (!L) return true; const T = qTopics(q); return T.length ? T.every(t => L.includes(t)) : L.includes(''); }
// A ticked unit whose topics are all unticked ('' when none)
function lessonPickEmpty(by, topics){ return (topics || []).find(t => by && by[t] && !by[t].length) || ''; }
// The question editor's topic chips: remove with ×, add from the unit's list, by suggestion, or by typing a new one
function topicChipsHTML(q, bank){
  const have = qTopics(q), all = topicsOf(q.topic || 'General', bank || []), sug = topicSuggest(q, bank || [], 3);
  const id = 'topic-dl-' + Math.random().toString(36).slice(2, 7);
  // One tag box: the question's topics, then a box to add one (the unit's other topics are its drop-down list). Suggestions from the question's words sit under it.
  const chip = t => `<span class="tp-chip">${esc(t)}<button type="button" class="tp-x" data-act="q-topic-del" data-t="${esc(t)}" aria-label="Remove topic ${esc(t)}">×</button></span>`;
  const add = t => `<button type="button" class="tp-add sug" data-act="q-topic-add" data-t="${esc(t)}" title="Suggested from the question’s words">+ ${esc(t)}</button>`;
  return `<div class="tp-ed" id="tp-ed"><div class="tp-box">${have.map(chip).join('')}<input class="tp-in" id="tp-new" list="${id}" placeholder="${have.length ? 'Add a topic' : 'Add a topic, e.g. ' + esc(all[0] || 'Hooke’s law')}" autocomplete="off" aria-label="Add a topic"><datalist id="${id}">${all.filter(t => !have.includes(t)).map(t => `<option value="${esc(t)}">`).join('')}</datalist></div>
    <div class="tp-foot">${sug.length ? `<span class="tp-sl">Suggested</span>${sug.map(add).join('')}` : ''}<button type="button" class="tp-edit" data-act="topics-manage" data-unit="${esc(q.topic || 'General')}">Edit the topic list…</button></div></div>`;
}
// Older name
function lessonInputHTML(q, bank){ return topicChipsHTML(q, bank); }
function lessonOptsHTML(unit, bank){ return topicsOf(unit || '', bank || []).map(l => `<option value="${esc(l)}">`).join(''); }
