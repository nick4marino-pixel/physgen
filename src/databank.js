/* Graphing questions with lab data: every version gets its own table with realistic scatter.
   Students plot it, draw a best-fit line and use the slope. Original wording. */
PG_LIBS.push(function(){
  const {P, V, lib} = pgLibHelpers('g');
  const G = (title, level, stem, data, vars, parts) => key => ({
    id:'gx-' + key + '-' + String(title).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48),
    title, type:'numerical', level, stem, vars, parts, points:parts.reduce((a, p) => a + (+p.points || 0), 0),
    data:Object.assign({on:true, noise:4, paper:'titles', layout:'rows', fill:'students', xDec:'', yDec:''}, data),
    boxes:{mode:'custom', list:[{kind:'work', label:'Work', width:'full', height:'standard', bg:'inherit'}]},
    chapters:'Lab skills: graphing and best-fit lines'});
  const S = (label, prompt, expr, units, points, extra) => P(label, prompt, expr, units, 3, points, Object.assign({tol:8, tolType:'%', roundMode:'sig'}, extra || {}));
  return {
    kin1:lib('kin1', [
      G('Graph: velocity of a rolling ball', 'medium', 'A motion sensor records the position of a ball rolling across the floor at a steady speed. Plot position against time and draw a best-fit line.',
        {xName:'Time t', xUnit:'s', xStart:0.5, xStep:0.5, n:6, yName:'Position x', yUnit:'m', y:'x0 + v*t', fit:'line'},
        [V('x0', 0.2, 1.5, 0.1, 'm', 1), V('v', 0.4, 2.5, 0.1, 'm/s', 1), V('tp', 4, 6, 0.5, 's', 1)],
        [S('a', 'Use the slope of your best-fit line to find the ball’s velocity.', 'slope', 'm/s', 3), S('b', 'Use your line to predict the ball’s position at t = {tp} s.', 'slope*tp + intercept', 'm', 2, {tol:10})]),
      G('Graph: acceleration down a ramp', 'medium', 'A cart speeds up as it rolls down a ramp, and a motion sensor records its velocity. Plot velocity against time and draw a best-fit line.',
        {xName:'Time t', xUnit:'s', xStart:0.4, xStep:0.4, n:6, yName:'Velocity v', yUnit:'m/s', y:'v0 + a*t', fit:'line'},
        [V('v0', 0.3, 2, 0.1, 'm/s', 1), V('a', 0.5, 3, 0.1, 'm/s²', 1)],
        [S('a', 'Use your best-fit line to find the cart’s acceleration.', 'slope', 'm/s²', 3), P('b', 'Read the cart’s velocity when the timer started from your line.', 'intercept', 'm/s', 2, 2, {tol:0.3, tolType:'abs', roundMode:'dec'})]),
      G('Graph: distance fallen and time squared', 'spicy', 'A ball is dropped from rest and a photogate records how far it has fallen at several times. Complete the t² row, plot distance against t², and draw a best-fit line.',
        {xName:'Time t', xUnit:'s', xStart:0.1, xStep:0.1, n:6, xDec:1, yName:'Distance d', yUnit:'m', y:'4.9*t^2', fit:'origin', gx:'sq', noise:3},
        [],
        [S('a', 'Find the slope of your d vs t² line.', 'slope', 'm/s²', 3), S('b', 'Use the slope to find the acceleration due to gravity.', '2*slope', 'm/s²', 2)]),
    ]),
    forces:lib('forces', [
      G('Graph: stiffness of a spring', 'medium', 'A student hangs different weights from a spring and measures how far it stretches each time. Plot force against stretch, draw a best-fit line, and use your line to answer the questions.',
        {xName:'Stretch x', xUnit:'m', xStart:0.04, xStep:0.04, n:6, yName:'Force F', yUnit:'N', y:'k*x', fit:'origin'},
        [V('k', 20, 80, 5, 'N/m', 0), V('xs', 0.3, 0.45, 0.05, 'm', 2)],
        [S('a', 'Use your best-fit line to find the spring constant.', 'slope', 'N/m', 3), S('b', 'How much force would stretch this spring {xs} m?', 'slope*xs', 'N', 2)]),
      G('Graph: mass of a lab cart', 'medium', 'A student pulls a cart with several different net forces and measures its acceleration each time. Plot force against acceleration and draw a best-fit line.',
        {xName:'Acceleration a', xUnit:'m/s²', xStart:0.5, xStep:0.5, n:6, yName:'Net force F', yUnit:'N', y:'m*a', fit:'origin'},
        [V('m', 0.5, 4, 0.25, 'kg', 2), V('ap', 4, 6, 0.5, 'm/s²', 1)],
        [S('a', 'Use the slope of your best-fit line to find the cart’s mass.', 'slope', 'kg', 3), S('b', 'What net force would give the cart an acceleration of {ap} m/s²?', 'slope*ap', 'N', 2)]),
    ]),
    energy:lib('energy', [
      G('Graph: kinetic energy and speed squared', 'spicy', 'A cart is launched at several speeds, and its kinetic energy is measured each time. Complete the v² row, plot kinetic energy against v², and draw a best-fit line.',
        {xName:'Speed v', xUnit:'m/s', xStart:1, xStep:1, n:6, yName:'Kinetic energy KE', yUnit:'J', y:'0.5*m*v^2', fit:'origin', gx:'sq'},
        [V('m', 0.5, 4, 0.25, 'kg', 2)],
        [S('a', 'Find the slope of your KE vs v² line.', 'slope', 'kg', 3), S('b', 'Use the slope to find the cart’s mass.', '2*slope', 'kg', 2)]),
    ]),
    current:lib('current', [
      G('Graph: resistance from voltage and current', 'medium', 'A student measures the voltage across a resistor at several different currents. Plot voltage against current and draw a best-fit line.',
        {xName:'Current I', xUnit:'A', xStart:0.1, xStep:0.1, n:6, yName:'Voltage V', yUnit:'V', y:'R*I', fit:'origin'},
        [V('R', 10, 60, 5, 'Ω', 0), V('Ip', 0.8, 1.2, 0.1, 'A', 1)],
        [S('a', 'Use the slope of your best-fit line to find the resistance.', 'slope', 'Ω', 3), S('b', 'What voltage would push a current of {Ip} A through this resistor?', 'slope*Ip', 'V', 2)]),
    ]),
    units:lib('units', [
      G('Graph: density from mass and volume', 'mild', 'A student measures the mass and volume of several samples cut from the same material. Plot mass against volume and draw a best-fit line.',
        {xName:'Volume V', xUnit:'cm³', xStart:5, xStep:5, n:6, yName:'Mass m', yUnit:'g', y:'rho*V', fit:'origin'},
        [V('rho', 1.5, 8.9, 0.1, 'g/cm³', 1), V('mp', 150, 300, 10, 'g', 0)],
        [S('a', 'Use the slope of your best-fit line to find the density of the material.', 'slope', 'g/cm³', 3), S('b', 'What volume of this material has a mass of {mp} g?', 'mp/slope', 'cm³', 2)]),
    ]),
    waves:lib('waves', [
      G('Graph: finding g with a pendulum', 'spicy', 'A student on another planet times a pendulum at several lengths. Complete the T² row, plot T² against length, and draw a best-fit line.',
        {xName:'Length L', xUnit:'m', xStart:0.2, xStep:0.15, n:6, yName:'Period T', yUnit:'s', y:'2*pi*sqrt(L/g)', fit:'origin', gy:'sq', noise:2},
        [V('g', 3.5, 12, 0.1, 'm/s²', 1)],
        [S('a', 'Find the slope of your T² vs L line.', 'slope', 's²/m', 3), S('b', 'Use the slope to find g on this planet.', '4*pi^2/slope', 'm/s²', 2)]),
      G('Graph: wave speed on a string', 'spicy', 'A vibrator shakes a string at several frequencies, and a student measures the wavelength each time. Complete the 1/f row, plot wavelength against 1/f, and draw a best-fit line.',
        {xName:'Frequency f', xUnit:'Hz', xStart:20, xStep:10, n:6, yName:'Wavelength λ', yUnit:'m', y:'v/f', fit:'origin', gx:'inv'},
        [V('v', 8, 30, 1, 'm/s', 0)],
        [S('a', 'Use the slope of your best-fit line to find the wave speed on the string.', 'slope', 'm/s', 3)]),
    ]),
    light:lib('light', [
      G('Graph: bulb power from intensity data', 'spicy', 'A light meter measures the intensity of a small bulb at several distances. Complete the 1/r² row, plot intensity against 1/r², and draw a best-fit line.',
        {xName:'Distance r', xUnit:'m', xStart:0.5, xStep:0.25, n:6, xDec:2, yName:'Intensity I', yUnit:'W/m²', y:'P/(4*pi*r^2)', fit:'origin', gx:'invsq'},
        [V('P', 20, 100, 5, 'W', 0)],
        [S('a', 'Find the slope of your I vs 1/r² line.', 'slope', 'W', 3), S('b', 'Use the slope to find the power of the bulb.', '4*pi*slope', 'W', 2)]),
    ]),
    heat:lib('heat', [
      G('Graph: heating water', 'spicy', 'An immersion heater warms a beaker of water, and a student records the temperature every 30 s. Plot temperature against time and draw a best-fit line.',
        {xName:'Time t', xUnit:'s', xStart:30, xStep:30, n:6, yName:'Temperature T', yUnit:'°C', y:'T0 + Pw*t/(m*4186)', fit:'line', noise:1.5},
        [V('T0', 18, 24, 1, '°C', 0), V('Pw', 300, 900, 50, 'W', 0), V('m', 0.25, 0.6, 0.05, 'kg', 2)],
        [S('a', 'Use your best-fit line to find how fast the temperature rises.', 'slope', '°C/s', 3), S('b', 'The heater delivers {Pw} W, and water’s specific heat is 4186 J/(kg·°C). Use your slope to find the mass of the water.', 'Pw/(4186*slope)', 'kg', 3, {tol:10})]),
    ]),
  };
});
