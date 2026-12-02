/* Starter question drafts for the PA STEELS physics standards (3.2.9-12.H–X, plus orbits in 3.3.9-12.D).
   Each draft is a normal bank question: the teacher reviews and edits it before using it. */
function draftLibrary(){
  const P = (label, prompt, expr, units, decimals, points, extra) => Object.assign({label, prompt, expr, units, decimals, points, tol:2, tolType:'%', roundMode:'dec'}, extra || {});
  const V = (name, min, max, step, unit) => ({name, min, max, step, unit:unit || ''});
  const O = (text, correct, why) => ({text, correct:!!correct, why:why || ''});
  return {
    '3.2.9-12.H':[
      {title:'Half-life of a sample', topic:'Nuclear Physics', type:'numerical', points:4, level:'medium',
        stem:'A radioactive isotope has a half-life of {h} days. A lab starts with {m0} g of it.',
        vars:[V('h', 2, 12, 1, 'days'), V('m0', 40, 160, 20, 'g'), V('n', 2, 4, 1)],
        parts:[P('a','How much remains after {=n*h} days?','m0/2^n','g',2,2), P('b','What fraction of the original sample has decayed by then?','1 - 1/2^n','',3,2)]},
      {title:'Fission, fusion or decay?', topic:'Nuclear Physics', type:'multiple-choice', points:2, level:'mild',
        stem:'In the Sun’s core, hydrogen nuclei join to form helium and release energy. Which process is this?',
        options:[O('Nuclear fusion',1,'Light nuclei combine into a heavier nucleus.'), O('Nuclear fission',0,'Fission splits a heavy nucleus.'), O('Alpha decay',0,'Decay is a single unstable nucleus emitting a particle.'), O('Chemical combustion',0,'Combustion rearranges electrons, not nuclei.')]}],
    '3.2.9-12.I':[
      {title:'Net force and acceleration', topic:'Forces & Dynamics', type:'numerical', points:4, level:'mild',
        stem:'A {m} kg crate is pushed across a floor with a {F} N force. Friction on the crate is {f} N.',
        vars:[V('m', 10, 40, 5, 'kg'), V('F', 120, 300, 20, 'N'), V('f', 30, 90, 10, 'N')], constraint:'F > f',
        parts:[P('a','Find the net force on the crate.','F - f','N',1,2), P('b','Find the crate’s acceleration.','ans_a/m','m/s²',2,2)]},
      {title:'Doubling the mass', topic:'Forces & Dynamics', type:'multiple-choice', points:2, level:'medium',
        stem:'The same net force acts on two carts. Cart B has twice the mass of cart A. How does cart B’s acceleration compare?',
        options:[O('Half of cart A’s',1,'a = F/m, so doubling m halves a.'), O('The same as cart A’s',0,'Only true if the masses were equal.'), O('Twice cart A’s',0,'Mass and acceleration are inversely related.'), O('Four times cart A’s',0,'No squared relationship here.')]}],
    '3.2.9-12.J':[
      {title:'Carts stick together', topic:'Momentum', type:'numerical', points:4, level:'medium',
        stem:'A {m1} kg cart moving at {v1} m/s collides with a {m2} kg cart at rest. They stick together.',
        vars:[V('m1', 1, 4, 0.5, 'kg'), V('v1', 2, 6, 0.5, 'm/s'), V('m2', 1, 4, 0.5, 'kg')],
        parts:[P('a','Find the total momentum before the collision.','m1*v1','kg·m/s',2,2), P('b','Find the speed of the carts after they stick.','ans_a/(m1 + m2)','m/s',2,2)]},
      {title:'Recoil of a launcher', topic:'Momentum', type:'numerical', points:3, level:'spicy',
        stem:'A {M} kg launcher at rest fires a {m} kg ball forward at {v} m/s on frictionless ice.',
        vars:[V('M', 4, 12, 1, 'kg'), V('m', 0.2, 1, 0.1, 'kg'), V('v', 10, 30, 2, 'm/s')],
        parts:[P('a','Find the recoil speed of the launcher.','m*v/M','m/s',2,3)]}],
    '3.2.9-12.K':[
      {title:'Air bag stopping force', topic:'Momentum', type:'numerical', points:4, level:'medium',
        stem:'A {m} kg crash-test dummy moving at {v} m/s is stopped by an air bag in {t} s.',
        vars:[V('m', 50, 80, 5, 'kg'), V('v', 10, 20, 1, 'm/s'), V('t', 0.1, 0.3, 0.05, 's')],
        parts:[P('a','Find the dummy’s change in momentum (magnitude).','m*v','kg·m/s',1,2), P('b','Find the average force from the air bag.','ans_a/t','N',0,2)]},
      {title:'Design a safer helmet', topic:'Momentum', type:'short-answer', points:3, level:'medium', lines:5,
        stem:'A team is redesigning a bike helmet. Explain, using impulse, how changing the foam can reduce the force on a rider’s head in a crash, and name one trade-off.',
        modelAnswer:'Impulse F·Δt equals the change in momentum, which is fixed by the crash. Softer or thicker foam stretches the stopping time, so the average force is smaller. Trade-off: a thicker helmet is heavier, bulkier or more expensive.',
        rubric:[{text:'Uses impulse: FΔt = Δp',pts:1},{text:'Longer stopping time means smaller force',pts:1},{text:'Names a realistic trade-off (mass, size, cost, ventilation)',pts:1}]}],
    '3.2.9-12.L':[
      {title:'Gravitational force between two masses', topic:'Gravitation', type:'numerical', points:3, level:'medium',
        stem:'Two lead spheres of {m1} kg and {m2} kg have centers {r} m apart. (G = 6.67 × 10⁻¹¹ N·m²/kg²)',
        vars:[V('m1', 50, 200, 25, 'kg'), V('m2', 1, 10, 1, 'kg'), V('r', 0.2, 1, 0.1, 'm')],
        parts:[P('a','Find the gravitational force between them.','6.67e-11*m1*m2/r^2','N',3,3,{roundMode:'sig'})]},
      {title:'Coulomb’s law: doubling the distance', topic:'Electrostatics', type:'multiple-choice', points:2, level:'mild',
        stem:'Two charges are moved twice as far apart. What happens to the electric force between them?',
        options:[O('It becomes one fourth as large',1,'Inverse-square: (1/2)² = 1/4.'), O('It becomes half as large',0,'That would be an inverse relationship, not inverse-square.'), O('It doubles',0,'Force decreases with distance.'), O('It stays the same',0,'Force depends on distance.')]}],
    '3.2.9-12.M':[
      {title:'Inducing a current', topic:'Electromagnetism', type:'multi-select', points:2, level:'medium', scoring:'partial',
        stem:'A coil of wire is connected to a meter. Which actions will produce a current in the coil?',
        options:[O('Pushing a magnet into the coil',1), O('Pulling the magnet out of the coil',1), O('Holding the magnet still inside the coil',0,'No change in magnetic field, so no current.'), O('Rotating the coil near a magnet',1), O('Leaving the coil far from any magnet',0)]},
      {title:'Current makes a magnetic field', topic:'Electromagnetism', type:'true-false', points:1, level:'mild',
        stem:'A compass needle placed next to a wire will deflect when current flows through the wire.', answer:true}],
    '3.2.9-12.O':[
      {title:'Energy bookkeeping for a heater', topic:'Work & Energy', type:'numerical', points:4, level:'medium',
        stem:'A {P} W immersion heater runs for {t} s in water. The water gains {Q} J of thermal energy; the rest is lost to the surroundings.',
        vars:[V('P', 300, 1000, 100, 'W'), V('t', 60, 300, 30, 's'), V('Q', 10000, 200000, 10000, 'J')], constraint:'Q < P*t',
        parts:[P('a','How much electrical energy does the heater use?','P*t','J',0,2), P('b','How much energy is lost to the surroundings?','P*t - Q','J',0,2)]}],
    '3.2.9-12.P':[
      {title:'Falling ball: KE and PE', topic:'Work & Energy', type:'numerical', points:4, level:'mild',
        stem:'A {m} kg ball is dropped from {h} m above the ground. Ignore air resistance (g = 9.8 m/s²).',
        vars:[V('m', 0.2, 2, 0.2, 'kg'), V('h', 2, 20, 1, 'm')],
        parts:[P('a','Find its gravitational potential energy at the top.','m*9.8*h','J',2,2), P('b','Find its speed just before it hits the ground.','sqrt(2*9.8*h)','m/s',2,2)]},
      {title:'Where is the energy?', topic:'Work & Energy', type:'multiple-choice', points:2, level:'mild',
        stem:'A pendulum swings from its highest point to its lowest point. Which energy change happens?',
        options:[O('Gravitational potential energy changes into kinetic energy',1), O('Kinetic energy changes into potential energy',0,'That happens on the way up.'), O('Thermal energy changes into kinetic energy',0), O('No energy changes form',0)]}],
    '3.2.9-12.Q':[
      {title:'Efficiency of a motor', topic:'Work & Energy', type:'numerical', points:3, level:'medium',
        stem:'An electric motor uses {E} J of electrical energy to lift a {m} kg load {h} m.',
        vars:[V('E', 800, 2000, 100, 'J'), V('m', 5, 20, 1, 'kg'), V('h', 2, 8, 1, 'm')], constraint:'m*9.8*h < E',
        parts:[P('a','Find the useful energy output (gain in potential energy).','m*9.8*h','J',0,1), P('b','Find the motor’s efficiency as a percent.','100*ans_a/E','%',1,2)]},
      {title:'Energy converter design', topic:'Work & Energy', type:'short-answer', points:3, level:'spicy', lines:6,
        stem:'Describe a device you could build from classroom materials that converts one form of energy into another. Name the input and output forms, one constraint, and how you would measure its efficiency.',
        modelAnswer:'Example: a small wind turbine (kinetic energy of air to electrical energy) built from a fan motor; constraint: must fit on a desk; measure input with an anemometer and output with a voltmeter and ammeter, then efficiency = output / input.',
        rubric:[{text:'Correct input and output energy forms',pts:1},{text:'States a realistic constraint',pts:1},{text:'Describes a way to measure efficiency',pts:1}]}],
    '3.2.9-12.R':[
      {title:'Mixing hot and cold water', topic:'Thermal Energy', type:'numerical', points:3, level:'medium',
        stem:'{m1} g of water at {T1} °C is mixed with {m2} g of water at {T2} °C in an insulated cup.',
        vars:[V('m1', 100, 300, 50, 'g'), V('T1', 60, 90, 5, '°C'), V('m2', 100, 300, 50, 'g'), V('T2', 10, 25, 5, '°C')],
        parts:[P('a','Find the final temperature of the mixture.','(m1*T1 + m2*T2)/(m1 + m2)','°C',1,3)]},
      {title:'Direction of heat flow', topic:'Thermal Energy', type:'true-false', points:1, level:'mild',
        stem:'When a cold spoon is placed in hot soup, thermal energy flows from the spoon into the soup.', answer:false}],
    '3.2.9-12.S':[
      {title:'Energy of a charge in an electric field', topic:'Electrostatics', type:'numerical', points:3, level:'spicy',
        stem:'A charge of {q} μC moves through a potential difference of {V} V.',
        vars:[V('q', 1, 10, 1, 'μC'), V('V', 50, 500, 50, 'V')],
        parts:[P('a','How much energy does the electric field transfer to the charge?','q*1e-6*V','J',2,3,{roundMode:'sig'})]},
      {title:'Magnets attract: what happens to energy?', topic:'Electromagnetism', type:'multiple-choice', points:2, level:'medium',
        stem:'Two magnets attract and snap together. As they move closer, what happens to the energy stored in their magnetic field?',
        options:[O('It decreases as the magnets gain kinetic energy',1), O('It increases as the magnets speed up',0), O('It stays the same',0), O('It is destroyed when they touch',0,'Energy is conserved; it becomes sound and thermal energy.')]}],
    '3.2.9-12.T':[
      {title:'Wave speed, frequency and wavelength', topic:'Waves', type:'numerical', points:4, level:'mild',
        stem:'A wave on a rope has a frequency of {f} Hz and a wavelength of {lam} m.',
        vars:[V('f', 2, 10, 1, 'Hz'), V('lam', 0.5, 3, 0.25, 'm')],
        parts:[P('a','Find the wave speed.','f*lam','m/s',2,2), P('b','If the frequency doubles and the speed stays the same, find the new wavelength.','lam/2','m',3,2)]},
      {title:'Sound in different media', topic:'Waves', type:'numerical', points:2, level:'medium',
        stem:'A {f} Hz sound travels from air (343 m/s) into water (1480 m/s).',
        vars:[V('f', 200, 1000, 100, 'Hz')],
        parts:[P('a','Find the wavelength in water.','1480/f','m',2,1), P('b','Find the wavelength in air.','343/f','m',3,1)]}],
    '3.2.9-12.U':[
      {title:'Why digital signals?', topic:'Waves & Information', type:'multiple-choice', points:2, level:'mild',
        stem:'Which is the main advantage of sending information digitally rather than as an analog signal?',
        options:[O('Digital signals can be copied and sent with little loss, because noise can be corrected',1), O('Digital signals travel faster than light',0), O('Digital signals never need electricity',0), O('Analog signals cannot be stored',0)]}],
    '3.2.9-12.V':[
      {title:'Photon energy', topic:'Modern Physics', type:'numerical', points:3, level:'spicy',
        stem:'Light has a frequency of {f} × 10¹⁴ Hz. (h = 6.63 × 10⁻³⁴ J·s)',
        vars:[V('f', 4, 8, 0.5, '')],
        parts:[P('a','Find the energy of one photon.','6.63e-34*f*1e14','J',3,3,{roundMode:'sig'})]},
      {title:'Wave or particle?', topic:'Modern Physics', type:'multiple-choice', points:2, level:'medium',
        stem:'Which experiment is best explained by treating light as particles (photons)?',
        options:[O('The photoelectric effect',1,'Electron emission depends on frequency, not brightness.'), O('Two-slit interference',0,'Interference is a wave behavior.'), O('Diffraction around an edge',0,'Diffraction is a wave behavior.'), O('Refraction in a prism',0,'Refraction comes from light changing speed in glass, which the wave model explains.')]}],
    '3.2.9-12.W':[
      {title:'Which radiation can ionize?', topic:'Electromagnetic Spectrum', type:'multiple-choice', points:2, level:'mild',
        stem:'Which type of electromagnetic radiation has enough energy per photon to ionize atoms and damage DNA?',
        options:[O('X-rays',1), O('Radio waves',0), O('Microwaves',0), O('Visible red light',0)]},
      {title:'Evaluate a health claim', topic:'Electromagnetic Spectrum', type:'short-answer', points:3, level:'spicy', lines:6,
        stem:'A website claims cell phones cause sunburn. Use what you know about the frequency of radio waves and ultraviolet light to evaluate the claim.',
        modelAnswer:'Sunburn is caused by ultraviolet light, whose high-frequency photons carry enough energy to damage skin cells. Cell phones emit radio waves with far lower frequency and photon energy, so they cannot cause sunburn. The claim is not supported.',
        rubric:[{text:'Identifies UV as the cause of sunburn',pts:1},{text:'Compares frequency / photon energy of radio vs UV',pts:1},{text:'Reaches a supported conclusion',pts:1}]}],
    '3.2.9-12.X':[
      {title:'How fiber optics carry signals', topic:'Waves & Information', type:'multiple-choice', points:2, level:'medium',
        stem:'Fiber-optic cables keep light inside the glass over long distances mainly because of',
        options:[O('Total internal reflection',1), O('Diffraction',0), O('Absorption',0), O('The Doppler effect',0)]}],
    '3.3.9-12.D':[
      {title:'Orbital speed of a satellite', topic:'Gravitation', type:'numerical', points:3, level:'spicy',
        stem:'A satellite orbits {h} km above Earth’s surface. (Earth’s radius = 6.37 × 10⁶ m, mass = 5.97 × 10²⁴ kg, G = 6.67 × 10⁻¹¹ N·m²/kg²)',
        vars:[V('h', 300, 2000, 100, 'km')],
        parts:[P('a','Find the satellite’s orbital speed.','sqrt(6.67e-11*5.97e24/(6.37e6 + h*1000))','m/s',0,3)]}]
  };
}
