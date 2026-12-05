/* ---------- Concept notes: a short, textbook-style explainer for each built-in topic that students can open from a problem.
   Every note is original to EZA Physics (never copied from a textbook). Fields:
   i  the big idea (plain sentences; $...$ is math set by the LaTeX typesetter)
   e  key equations (LaTeX)
   x  a quick example with numbers
   w  a common mistake to watch out for
   A teacher can rewrite any note, add one for their own topic, and attach a video to it (S.meta.concepts, edited in conceptEditDialog).
   Run node tools/check_concepts.js after a change: it checks that every built-in topic has a note. ---------- */
function conceptLib(){
  if (conceptLib.cache) return conceptLib.cache;
  const R = String.raw, L = {};
  const add = (name, i, e, x, w) => { L[name] = {i, e, x, w}; };
  // ---- Measurement & Units
  add('SI units and prefixes', R`Scientists measure with one shared system, the SI. The base units you use most are the meter (m) for length, the kilogram (kg) for mass and the second (s) for time. A prefix in front of a unit is a power of ten: kilo- means $10^3$, centi- means $10^{-2}$, milli- means $10^{-3}$, micro- means $10^{-6}$ and nano- means $10^{-9}$.`,
    [R`1\,\mathrm{km} = 10^{3}\,\mathrm{m}`, R`1\,\mathrm{mm} = 10^{-3}\,\mathrm{m}`, R`1\,\mu\mathrm{s} = 10^{-6}\,\mathrm{s}`],
    R`A 250 mg pill has a mass of $250 \times 10^{-3}$ g, which is 0.25 g.`,
    R`The kilogram, not the gram, is the SI base unit of mass. Change grams to kilograms before you use $F = ma$ or energy equations.`);
  add('Unit conversions', R`To change units, multiply by a fraction that equals 1, such as $\frac{1\,\mathrm{km}}{1000\,\mathrm{m}}$. Put the unit you want to cancel on the bottom. The number changes but the amount stays the same.`,
    [R`1\,\mathrm{h} = 3600\,\mathrm{s}`, R`1\,\frac{\mathrm{m}}{\mathrm{s}} = 3.6\,\frac{\mathrm{km}}{\mathrm{h}}`],
    R`72 km/h × (1000 m / 1 km) × (1 h / 3600 s) = 20 m/s.`,
    R`For squared or cubed units, square or cube the conversion too: 1 m² = 10 000 cm², not 100 cm².`);
  add('Scientific notation and significant figures', R`Scientific notation writes a number as a value from 1 to 10 times a power of ten, like $3.0 \times 10^8$. Significant figures are the digits you actually measured. An answer can’t be more precise than the least precise number you started with.`,
    [R`a \times 10^{n}, \quad 1 \le a < 10`],
    R`2.5 m ÷ 1.25 s = 2.0 m/s. The answer gets 2 significant figures, because 2.5 has only 2.`,
    R`Zeros that only hold place (0.004) are not significant. Zeros after a decimal point at the end (4.00) are.`);
  add('Accuracy, precision, and error', R`Accuracy is how close a measurement is to the true value. Precision is how close repeated measurements are to each other. You can be precise but not accurate if your tool is off the same way every time. Percent error compares your result with the accepted value.`,
    [R`\%\,\text{error} = \frac{|\text{measured} - \text{accepted}|}{\text{accepted}} \times 100\%`],
    R`You measure g as 9.5 m/s². Percent error = |9.5 − 9.8| / 9.8 × 100% ≈ 3%.`,
    R`Divide by the accepted value, not by your measured value.`);
  add('Dimensional analysis', R`Every term in a correct equation has the same units. Checking units is a fast way to catch a wrong equation or a slip. Treat units like algebra: they multiply, divide and cancel.`,
    [R`[F] = \mathrm{kg\cdot m/s^2} = \mathrm{N}`, R`[KE] = \mathrm{kg\cdot m^2/s^2} = \mathrm{J}`],
    R`Is $d = vt^2$ right? The units are (m/s)(s²) = m·s, not m, so no. $d = vt$ gives (m/s)(s) = m.`,
    R`Matching units does not prove an equation is right (a missing ½ won’t show up), but mismatched units prove it is wrong.`);
  add('Estimation', R`An estimate (a Fermi problem) gets an answer to the nearest power of ten using round numbers you can defend. Break the problem into smaller pieces you can guess, then multiply.`,
    [],
    R`Heartbeats in a year: about 70 per minute × 60 min/h × 24 h/day × 365 days ≈ $4 \times 10^7$.`,
    R`State the numbers you assumed. An estimate is only as good as its assumptions.`);
  add('Scalars and vectors', R`A scalar has only a size (magnitude), like mass, time, speed or energy. A vector has a size and a direction, like displacement, velocity, acceleration and force. Vectors are drawn as arrows, and their direction is shown with a sign or an angle.`,
    [],
    R`“5 m/s” is a speed (scalar). “5 m/s east” is a velocity (vector).`,
    R`Two vectors of 3 and 4 units don’t always add to 7. Their sum depends on their directions (it is 5 if they are at right angles).`);
  add('Density', R`Density is how much mass is packed into each unit of volume. It is a property of the material, so a small and a large piece of the same metal have the same density.`,
    [R`\rho = \frac{m}{V}`],
    R`A 270 g block of aluminum has a volume of 100 cm³, so ρ = 270 g / 100 cm³ = 2.7 g/cm³.`,
    R`1 g/cm³ = 1000 kg/m³. Check which units the problem wants.`);
  add('Graphs and relationships', R`The shape of a graph tells you how two quantities are related. A straight line through the origin means direct proportion ($y \propto x$). A curve that falls as x grows can mean inverse proportion ($y \propto 1/x$). The slope of a straight line is rise over run, with units.`,
    [R`\text{slope} = \frac{\Delta y}{\Delta x}`, R`y = mx + b`],
    R`A mass vs. volume graph with slope 2.7 g/cm³ means the material’s density is 2.7 g/cm³.`,
    R`Read the units on both axes. The slope’s units are (y units)/(x units).`);
  // ---- Kinematics
  add('Position and displacement', R`Position is where something is compared with a chosen origin. Displacement is the change in position, a vector that points from start to finish. Distance is the total path length, a scalar.`,
    [R`\Delta x = x_f - x_i`],
    R`You walk 4 m east, then 1 m west. Distance = 5 m. Displacement = +3 m (3 m east).`,
    R`Displacement can be zero even when distance is not, as on a full lap of a track.`);
  add('Speed and velocity', R`Average speed is distance divided by time. Average velocity is displacement divided by time, so it has a direction. Instantaneous velocity is the velocity at one moment: the slope of a position-time graph.`,
    [R`v_{\text{avg}} = \frac{\Delta x}{\Delta t}`, R`\text{speed}_{\text{avg}} = \frac{\text{distance}}{\Delta t}`],
    R`A runner goes 400 m around a track in 80 s and ends at the start. Average speed = 5 m/s. Average velocity = 0.`,
    R`The average velocity is not always the average of the starting and ending velocities. That shortcut only works when the acceleration is constant.`);
  add('Acceleration', R`Acceleration is how fast velocity changes. If velocity and acceleration point the same way, the object speeds up. If they point opposite ways, it slows down. A negative acceleration does not always mean slowing down.`,
    [R`a = \frac{\Delta v}{\Delta t}`, R`v = v_0 + at`, R`\Delta x = v_0 t + \tfrac{1}{2}at^2`, R`v^2 = v_0^2 + 2a\,\Delta x`],
    R`A car goes from 10 m/s to 30 m/s in 5 s. a = (30 − 10)/5 = 4 m/s².`,
    R`Pick one direction as positive and stick with it. A car moving in the − direction and speeding up has a negative acceleration.`);
  add('Motion graphs', R`On a position-time graph the slope is velocity. On a velocity-time graph the slope is acceleration, and the area between the line and the time axis is displacement. On an acceleration-time graph the area is the change in velocity.`,
    [R`v = \text{slope of } x\text{-}t`, R`a = \text{slope of } v\text{-}t`, R`\Delta x = \text{area under } v\text{-}t`],
    R`A v-t graph is a flat line at 3 m/s for 4 s. The displacement is the rectangle’s area: 3 × 4 = 12 m.`,
    R`Don’t read a v-t graph as if it were a picture of the path. A line sloping down on a v-t graph means slowing down (or speeding up in the − direction), not going downhill.`);
  add('Free fall', R`An object in free fall moves only under gravity. Near Earth it accelerates downward at $g = 9.8\,\mathrm{m/s^2}$, no matter its mass, while it goes up, at the top and on the way down. With up as +, $a = -g$.`,
    [R`v = v_0 - gt`, R`\Delta y = v_0 t - \tfrac{1}{2}gt^2`, R`v^2 = v_0^2 - 2g\,\Delta y`],
    R`A ball dropped from rest falls for 2.0 s: v = −9.8 × 2.0 = −19.6 m/s, and Δy = −½(9.8)(2.0)² = −19.6 m.`,
    R`At the very top the velocity is 0, but the acceleration is still 9.8 m/s² downward.`);
  add('Projectile motion', R`A projectile moves sideways and up-and-down at the same time, and the two motions don’t affect each other. Sideways, the velocity stays constant (no air resistance). Up and down, it is free fall with $a = -g$. Time is the one thing both motions share.`,
    [R`x = v_x t`, R`y = v_{0y}t - \tfrac{1}{2}gt^2`],
    R`A ball rolls off a 1.25 m table at 2 m/s. It falls for t = √(2 × 1.25 / 9.8) ≈ 0.51 s and lands 2 × 0.51 ≈ 1.0 m from the table.`,
    R`Don’t put the horizontal speed into the vertical equations. Solve for time in one direction, then use it in the other.`);
  // ---- Vectors & Projectiles
  add('Vectors and components', R`Any vector can be split into an x-component and a y-component at right angles. To add vectors, add their x-components, add their y-components, then put the result back together with the Pythagorean theorem and inverse tangent.`,
    [R`A_x = A\cos\theta, \quad A_y = A\sin\theta`, R`A = \sqrt{A_x^2 + A_y^2}`, R`\theta = \tan^{-1}\!\left(\frac{A_y}{A_x}\right)`],
    R`A 10 m displacement at 30° above the +x axis has components 10 cos 30° ≈ 8.7 m and 10 sin 30° = 5.0 m.`,
    R`Cosine goes with the side next to the angle you were given. If the angle is measured from the y-axis, the sine and cosine swap.`);
  add('Relative velocity', R`Velocity depends on who is watching. To find an object’s velocity relative to the ground, add its velocity relative to the moving thing (water, air, train) and that thing’s velocity relative to the ground, as vectors.`,
    [R`\vec v_{A/G} = \vec v_{A/B} + \vec v_{B/G}`],
    R`A boat moves 4 m/s north relative to the water, and the river flows 3 m/s east. The boat’s ground speed is √(4² + 3²) = 5 m/s.`,
    R`Add the velocities as vectors. Only when they are along the same line can you just add or subtract the numbers.`);
  add('Projectiles launched horizontally', R`An object launched sideways starts with no vertical velocity. It falls just like a dropped object, while it keeps its horizontal speed. Its fall time depends only on the height.`,
    [R`h = \tfrac{1}{2}gt^2`, R`x = v_0 t`],
    R`From 4.9 m high, the fall takes t = √(2 × 4.9 / 9.8) = 1.0 s. At 6 m/s the object lands 6.0 m away.`,
    R`A ball launched sideways and a ball dropped from the same height land at the same time.`);
  add('Projectiles launched at an angle', R`Split the launch velocity into $v_0\cos\theta$ sideways and $v_0\sin\theta$ up. The vertical part slows, stops at the top and comes back. On level ground the time up equals the time down, and the range is largest at 45°.`,
    [R`v_{0x} = v_0\cos\theta, \quad v_{0y} = v_0\sin\theta`, R`t_{\text{flight}} = \frac{2v_0\sin\theta}{g}`, R`R = \frac{v_0^2\sin 2\theta}{g}`],
    R`At 20 m/s and 30°: v₀y = 10 m/s, so the flight lasts 2 × 10/9.8 ≈ 2.0 s and the range is 17.3 × 2.0 ≈ 35 m.`,
    R`The range formula only works when the projectile lands at the same height it started.`);
  // ---- Forces & Dynamics
  add('Newton’s first law', R`An object keeps doing what it is doing (staying at rest, or moving in a straight line at constant speed) unless a net force acts on it. This resistance to changes in motion is inertia, and mass measures it.`,
    [R`\Sigma \vec F = 0 \text{ means } \vec v \text{ is constant}`],
    R`A hockey puck slides across ice at almost constant velocity because almost no net force acts on it.`,
    R`Motion doesn’t need a force to keep it going. A force is needed to change the motion.`);
  add('Newton’s second law', R`The net force on an object equals its mass times its acceleration, and the acceleration points the same way as the net force. First add up all the forces (with signs), then divide by the mass.`,
    [R`\Sigma F = ma`, R`a = \frac{\Sigma F}{m}`],
    R`A 2.0 kg cart is pulled with 10 N right while friction pulls 4 N left. ΣF = 6 N right, so a = 6/2.0 = 3.0 m/s² right.`,
    R`Use the net force, not just the biggest force. Draw a free-body diagram first.`);
  add('Newton’s third law', R`Forces come in pairs. If A pushes on B, then B pushes on A with a force of the same size in the opposite direction. The two forces act on different objects, so they never cancel each other.`,
    [R`\vec F_{A\,\text{on}\,B} = -\vec F_{B\,\text{on}\,A}`],
    R`A truck and a small car collide. The force on the car is exactly as big as the force on the truck. The car speeds up or slows down more because its mass is smaller.`,
    R`Weight and the normal force on a book are not a third-law pair. They act on the same object (the book).`);
  add('Weight and normal force', R`Weight is the pull of gravity on an object, $F_g = mg$, pointing down. The normal force is a surface pushing back, at right angles to the surface. On a flat floor with nothing else pushing, the normal force equals the weight.`,
    [R`F_g = mg`],
    R`A 60 kg student stands still: F_g = 60 × 9.8 = 588 N, so the floor pushes up with 588 N.`,
    R`The normal force is not always equal to mg. In an elevator speeding up, or on a ramp, or with an extra push, it is different.`);
  add('Friction', R`Friction acts along a surface and opposes sliding. Static friction holds an object still and adjusts up to a maximum. Kinetic friction acts while it slides. Both depend on how hard the surfaces press together (the normal force).`,
    [R`f_s \le \mu_s F_N`, R`f_k = \mu_k F_N`],
    R`A 10 kg box slides on a floor with μk = 0.30: f = 0.30 × 98 N ≈ 29 N, opposite the motion.`,
    R`μsF_N is the largest static friction can be, not what it always is. If you push with 5 N and the box doesn’t move, static friction is 5 N.`);
  add('Tension', R`Tension is the pull of a rope, string or cable. It pulls away from the object along the rope. A light rope over a frictionless pulley has the same tension all along it.`,
    [R`T - mg = ma \quad (\text{hanging mass, up} = +)`],
    R`A 5.0 kg bucket is lifted at constant speed: T = mg = 49 N. Lifted with a = 2.0 m/s² up: T = 5.0(9.8 + 2.0) = 59 N.`,
    R`A rope can only pull, never push. And tension is not automatically equal to the weight unless the acceleration is zero.`);
  add('Hooke’s law', R`A spring pushes or pulls back in proportion to how far it is stretched or squeezed from its natural length. The spring constant k says how stiff the spring is.`,
    [R`F_s = -kx`, R`|F_s| = kx`],
    R`A spring with k = 200 N/m is stretched 0.05 m. It pulls back with 200 × 0.05 = 10 N.`,
    R`x is the stretch from the spring’s natural length, not the spring’s total length.`);
  add('Inclined planes', R`On a ramp, tilt your axes so x runs along the slope. Then gravity splits into a part down the slope, $mg\sin\theta$, and a part into the slope, $mg\cos\theta$. The normal force balances the part into the slope.`,
    [R`F_\parallel = mg\sin\theta`, R`F_N = mg\cos\theta`, R`a = g\sin\theta \ (\text{no friction})`],
    R`A block slides down a frictionless 30° ramp: a = 9.8 × sin 30° = 4.9 m/s².`,
    R`Check your calculator is in degrees. At θ = 0 the down-slope force should be zero, which tells you sine goes with the parallel part.`);
  add('Systems', R`You can treat objects that move together as one system. Forces between parts of the system (like the rope connecting two carts) are internal and cancel. Only outside forces change the motion of the whole system.`,
    [R`a = \frac{\Sigma F_{\text{ext}}}{m_{\text{total}}}`],
    R`A 30 N pull drags two connected carts of 2 kg and 4 kg: a = 30/6 = 5 m/s². The rope between them pulls the 2 kg rear cart with 2 × 5 = 10 N.`,
    R`To find a force inside the system (like the connecting rope’s tension), go back and look at one object by itself.`);
  add('Pulleys and Atwood machines', R`In an Atwood machine, two masses hang from a rope over a pulley. The heavier side wins, and both masses move with the same size of acceleration. The difference in weights drives the whole system.`,
    [R`a = \frac{(m_2 - m_1)g}{m_1 + m_2}`, R`T = \frac{2m_1 m_2 g}{m_1 + m_2}`],
    R`With 3 kg and 1 kg: a = (2 × 9.8)/4 = 4.9 m/s², and T = 2(3)(1)(9.8)/4 = 14.7 N.`,
    R`The tension is not the weight of either mass. It is between the two weights.`);
  // ---- Circular Motion & Gravitation
  add('Uniform circular motion', R`An object moving in a circle at constant speed is still accelerating, because its direction keeps changing. The acceleration points toward the center of the circle (centripetal).`,
    [R`v = \frac{2\pi r}{T}`, R`a_c = \frac{v^2}{r}`],
    R`A car takes a 50 m radius curve at 10 m/s: a_c = 10²/50 = 2.0 m/s² toward the center.`,
    R`There is no outward “centrifugal” force on the object. What you feel is your inertia trying to keep you going straight.`);
  add('Centripetal force', R`Centripetal force is not a new kind of force. It is the name for the net force pointing toward the center, supplied by tension, friction, gravity or a normal force.`,
    [R`F_c = \frac{mv^2}{r}`],
    R`A 1000 kg car on a 50 m curve at 10 m/s needs F_c = 1000 × 10²/50 = 2000 N, supplied by friction from the road.`,
    R`Don’t draw “F_c” as an extra arrow on a free-body diagram. Ask which real force points to the center.`);
  add('Universal gravitation', R`Every mass pulls on every other mass. The pull grows with both masses and falls off with the square of the distance between their centers. Doubling the distance makes the force one fourth as big.`,
    [R`F_g = \frac{Gm_1 m_2}{r^2}`, R`g = \frac{GM}{r^2}`],
    R`Moving a satellite from 1 Earth radius to 2 Earth radii from Earth’s center cuts its weight to ¼.`,
    R`r is measured between centers. For a satellite, add Earth’s radius to its height above the ground.`);
  add('Orbits and Kepler’s laws', R`A satellite in orbit is falling around the planet: gravity supplies the centripetal force. Kepler’s laws say orbits are ellipses, a planet sweeps out equal areas in equal times (so it moves fastest when closest), and $T^2$ is proportional to $r^3$.`,
    [R`\frac{GMm}{r^2} = \frac{mv^2}{r}`, R`v = \sqrt{\frac{GM}{r}}`, R`T^2 = \frac{4\pi^2}{GM}r^3`],
    R`A planet 4 times as far from the Sun as Earth takes √(4³) = 8 years per orbit.`,
    R`Orbital speed doesn’t depend on the satellite’s own mass.`);
  add('Orbits', R`A satellite in orbit is falling around the planet: gravity supplies exactly the centripetal force it needs. Closer orbits are faster and take less time.`,
    [R`v = \sqrt{\frac{GM}{r}}`, R`T = 2\pi\sqrt{\frac{r^3}{GM}}`],
    R`Astronauts in the space station feel weightless because they and the station fall together, not because gravity is gone (it is still about 90% of its value at the ground).`,
    R`Orbital speed doesn’t depend on the satellite’s own mass.`);
  // ---- Work & Energy
  add('Work', R`A force does work when it moves an object along the direction of the force. Only the part of the force along the motion counts. Work is a scalar measured in joules (1 J = 1 N·m).`,
    [R`W = Fd\cos\theta`],
    R`Pulling a sled 10 m with 50 N at 60° above the ground: W = 50 × 10 × cos 60° = 250 J.`,
    R`A force at right angles to the motion does no work. Carrying a box level across a room does no work on it by the upward force.`);
  add('Kinetic energy and the work-energy theorem', R`Kinetic energy is energy of motion. The net work done on an object equals its change in kinetic energy. Because speed is squared, doubling the speed makes four times the kinetic energy.`,
    [R`KE = \tfrac{1}{2}mv^2`, R`W_{\text{net}} = \Delta KE`],
    R`A 1000 kg car at 20 m/s has KE = ½ × 1000 × 20² = 200 000 J.`,
    R`Use the net work (all forces together), not the work done by one force.`);
  add('Potential energy', R`Potential energy is energy stored by position or shape. Lifting an object stores gravitational potential energy. Stretching or squeezing a spring stores elastic potential energy. Only changes in potential energy matter, so you choose where h = 0.`,
    [R`PE_g = mgh`, R`PE_s = \tfrac{1}{2}kx^2`],
    R`Lifting a 2.0 kg book 1.5 m onto a shelf stores 2.0 × 9.8 × 1.5 ≈ 29 J.`,
    R`h is height measured from your chosen zero, not the distance traveled along a ramp.`);
  add('Conservation of energy', R`Energy is never made or destroyed, only changed from one form to another. With no friction, kinetic plus potential energy stays the same. With friction, some becomes thermal energy.`,
    [R`KE_i + PE_i = KE_f + PE_f`, R`KE_i + PE_i = KE_f + PE_f + E_{\text{thermal}}`],
    R`A cart rolls from rest down a 5.0 m drop with no friction: v = √(2 × 9.8 × 5.0) ≈ 9.9 m/s, whatever the cart’s mass.`,
    R`Pick the same zero height for the start and the end.`);
  add('Power and efficiency', R`Power is how fast energy is transferred or work is done. One watt is one joule per second. Efficiency compares the useful energy out with the energy put in.`,
    [R`P = \frac{W}{t} = \frac{\Delta E}{t}`, R`P = Fv`, R`\text{efficiency} = \frac{E_{\text{useful out}}}{E_{\text{in}}} \times 100\%`],
    R`Lifting 500 J of bricks in 10 s takes 50 W. A motor that uses 80 W to do it is 500/800 = 62.5% efficient.`,
    R`No real machine is 100% efficient. An efficiency over 100% means a slip in the math.`);
  // ---- Momentum
  add('Momentum and impulse', R`Momentum is mass times velocity, a vector. A force acting over a time gives an impulse, which changes the momentum. Spreading a stop over a longer time (an airbag) makes the force smaller.`,
    [R`p = mv`, R`J = F\,\Delta t = \Delta p`],
    R`A 0.15 kg ball goes from +20 m/s to −20 m/s off a bat: Δp = 0.15(−20 − 20) = −6.0 kg·m/s.`,
    R`When something bounces, its velocity changes sign. The change is bigger than if it just stopped.`);
  add('Conservation of momentum', R`When objects push only on each other (no outside net force), their total momentum before equals their total momentum after. This holds in every collision and explosion.`,
    [R`m_1 v_1 + m_2 v_2 = m_1 v_1' + m_2 v_2'`],
    R`A 60 kg skater at rest pushes a 40 kg skater, who moves off at 3 m/s. The first skater moves at 40 × 3/60 = 2 m/s the other way.`,
    R`Momentum is a vector. Give opposite directions opposite signs.`);
  add('Collisions', R`In every collision, momentum is conserved. In an elastic collision kinetic energy is also conserved. In an inelastic collision some kinetic energy turns into heat and sound. When objects stick together, the collision is perfectly inelastic and the most kinetic energy is lost.`,
    [R`m_1 v_1 + m_2 v_2 = (m_1 + m_2)v' \ (\text{stick together})`],
    R`A 2 kg cart at 3 m/s hits and sticks to a 1 kg cart at rest: v' = (2 × 3)/3 = 2 m/s.`,
    R`Kinetic energy is not conserved when objects stick together. Use momentum to find the final speed.`);
  add('Center of mass', R`The center of mass is the average position of a system’s mass, weighted by mass. With no outside net force, the center of mass keeps moving at constant velocity, even if the parts fly apart.`,
    [R`x_{\text{cm}} = \frac{m_1 x_1 + m_2 x_2}{m_1 + m_2}`],
    R`A 2 kg mass at x = 0 and a 6 kg mass at x = 4 m: x_cm = (0 + 24)/8 = 3 m, closer to the heavier mass.`,
    R`The center of mass can be where there is no material, like the middle of a ring.`);
  // ---- Rotation & Torque
  add('Rotational motion', R`Spinning objects are described with angle (θ, in radians), angular velocity (ω) and angular acceleration (α). The rotation equations look just like the straight-line ones. A point at radius r moves at $v = r\omega$.`,
    [R`\omega = \frac{\Delta\theta}{\Delta t}`, R`\omega = \omega_0 + \alpha t`, R`v = r\omega`, R`a_t = r\alpha`],
    R`A wheel of radius 0.30 m spins at 10 rad/s, so a point on its rim moves at 0.30 × 10 = 3.0 m/s.`,
    R`Use radians, not degrees or revolutions, in v = rω. One revolution is 2π rad.`);
  add('Torque', R`Torque is a force’s turning effect. It is bigger when the force is larger, applied farther from the pivot, and closer to perpendicular to the lever arm.`,
    [R`\tau = rF\sin\theta`],
    R`Pushing a door with 20 N at 0.80 m from the hinges, at right angles: τ = 0.80 × 20 = 16 N·m.`,
    R`r is measured from the pivot to where the force acts, not the length of the whole object.`);
  add('Equilibrium and center of mass', R`An object is in equilibrium when the net force and the net torque on it are both zero. Pick a pivot, then set the clockwise torques equal to the counterclockwise torques. An object’s weight acts at its center of mass.`,
    [R`\Sigma F = 0`, R`\Sigma \tau = 0`],
    R`A 30 kg child sits 1.0 m from a seesaw’s pivot. A 20 kg child balances them at 30 × 1.0 / 20 = 1.5 m on the other side.`,
    R`Choosing the pivot where an unknown force acts removes it from the torque equation and makes the math easier.`);
  add('Rotational inertia', R`Rotational inertia (moment of inertia) is how hard it is to change an object’s spin. It depends on the mass and on how far the mass is from the axis. Mass far from the axis counts much more.`,
    [R`I = \Sigma m r^2`, R`\tau_{\text{net}} = I\alpha`],
    R`A hoop and a solid disk of the same mass and radius: the hoop has twice the rotational inertia (MR² vs. ½MR²), so it spins up more slowly.`,
    R`I depends on which axis you spin around, not only on the object.`);
  add('Rotational kinetic energy', R`A spinning object has kinetic energy of rotation. A rolling object has both kinds: moving forward and spinning. That is why a rolling ball reaches the bottom of a ramp slower than a sliding block with no friction.`,
    [R`KE_{\text{rot}} = \tfrac{1}{2}I\omega^2`, R`KE_{\text{total}} = \tfrac{1}{2}mv^2 + \tfrac{1}{2}I\omega^2`],
    R`A solid ball rolling at 2 m/s has ½mv² of moving energy plus another 40% of that in spin (I = ⅖mR²).`,
    R`For rolling without slipping, use v = rω to link the two energies.`);
  add('Angular momentum', R`Angular momentum is the spinning version of momentum. With no outside torque, it stays the same. If the rotational inertia shrinks, the spin speeds up.`,
    [R`L = I\omega`, R`I_i\omega_i = I_f\omega_f`],
    R`A spinning skater pulls their arms in, cutting I in half. Their spin rate doubles.`,
    R`Angular momentum is conserved, but rotational kinetic energy is not: pulling in the arms takes work.`);
  // ---- Fluids
  add('Density and pressure', R`Pressure is force spread over an area. The same force on a smaller area makes a bigger pressure. One pascal (Pa) is one newton per square meter. Air pressure at sea level is about 101 kPa.`,
    [R`P = \frac{F}{A}`, R`\rho = \frac{m}{V}`],
    R`A 600 N person standing on 0.04 m² of shoe sole presses on the floor with 600/0.04 = 15 000 Pa.`,
    R`Change cm² to m² before you divide: 1 cm² = 10⁻⁴ m².`);
  add('Pressure with depth', R`In a fluid, pressure grows with depth because of the weight of the fluid above. It depends only on depth and the fluid’s density, not on the shape of the container.`,
    [R`P = P_0 + \rho g h`],
    R`10 m under water, the water adds 1000 × 9.8 × 10 ≈ 98 000 Pa, about one extra atmosphere.`,
    R`Gauge pressure is ρgh. Absolute pressure adds the air pressure P₀ on top.`);
  add('Buoyancy and Archimedes’ principle', R`A fluid pushes up on anything in it. The buoyant force equals the weight of the fluid the object pushes aside (displaces). An object floats if it is less dense than the fluid.`,
    [R`F_b = \rho_{\text{fluid}} V_{\text{displaced}}\, g`],
    R`A 0.002 m³ rock fully under water gets F_b = 1000 × 0.002 × 9.8 = 19.6 N of lift.`,
    R`Use the density of the fluid, not of the object, in the buoyant force.`);
  add('Pascal’s principle', R`Pressure added to a trapped fluid spreads to every part of it. A hydraulic lift uses this: a small force on a small piston makes a large force on a large piston.`,
    [R`\frac{F_1}{A_1} = \frac{F_2}{A_2}`],
    R`Pushing 100 N on a 0.01 m² piston lifts 100 × (0.5/0.01) = 5000 N on a 0.5 m² piston.`,
    R`The small piston has to move much farther. The work in equals the work out, so energy is not created.`);
  add('Fluid flow and Bernoulli’s principle', R`A fluid speeds up where a pipe narrows, because the same volume must pass each point every second. Where a fluid moves faster, its pressure is lower.`,
    [R`A_1 v_1 = A_2 v_2`, R`P + \tfrac{1}{2}\rho v^2 + \rho g h = \text{constant}`],
    R`Water at 2 m/s enters a pipe that narrows to half the area. It leaves the narrow part at 4 m/s.`,
    R`Faster flow means lower pressure in the fluid, not higher.`);
  // ---- Thermal Energy
  add('Temperature and thermal equilibrium', R`Temperature measures the average kinetic energy of the particles in a substance. Heat is energy that flows from hotter to colder. Objects in contact reach thermal equilibrium when they are at the same temperature.`,
    [R`T_K = T_C + 273`, R`T_F = \tfrac{9}{5}T_C + 32`],
    R`Room temperature, 20 °C, is 293 K.`,
    R`Temperature and heat are not the same. A bathtub of warm water holds more thermal energy than a cup of boiling water.`);
  add('Specific heat and calorimetry', R`Specific heat is the energy needed to warm 1 kg of a substance by 1 °C. Water’s is large, so it warms and cools slowly. In a calorimeter, the heat lost by the hot object equals the heat gained by the cold one.`,
    [R`Q = mc\,\Delta T`, R`Q_{\text{lost}} = Q_{\text{gained}}`],
    R`Heating 2.0 kg of water by 10 °C takes 2.0 × 4186 × 10 ≈ 84 000 J.`,
    R`ΔT is final minus initial. In a mixing problem, both objects end at the same final temperature.`);
  add('Phase changes and latent heat', R`While a substance melts or boils, its temperature stays the same. The energy goes into breaking bonds between particles instead. Latent heat is the energy per kilogram for the change.`,
    [R`Q = mL`],
    R`Melting 0.50 kg of ice at 0 °C takes 0.50 × 334 000 ≈ 167 000 J, with no temperature change.`,
    R`Don’t use Q = mcΔT during a phase change: ΔT is zero there. Use Q = mL for that step.`);
  add('Thermal expansion', R`Most materials get bigger when heated because their particles move more and spread out. The change in length is proportional to the original length and to the temperature change.`,
    [R`\Delta L = \alpha L_0\,\Delta T`, R`\Delta V = \beta V_0\,\Delta T`],
    R`A 100 m steel bridge (α ≈ 12 × 10⁻⁶ /°C) warming by 30 °C grows by about 3.6 cm, so bridges have expansion joints.`,
    R`Water is unusual: it expands as it cools from 4 °C to 0 °C, which is why ice floats on lakes.`);
  add('Conduction, convection, and radiation', R`Heat moves three ways. Conduction passes energy through direct contact. Convection carries energy as a warm fluid moves. Radiation carries energy as electromagnetic waves and needs no material, so sunlight crosses empty space.`,
    [],
    R`A metal spoon in hot soup warms by conduction. Warm air rising from a heater is convection. Feeling a campfire’s warmth on your face is radiation.`,
    R`Cold doesn’t flow in. Energy flows out of the warmer object.`);
  // ---- Thermodynamics
  add('Gas laws', R`For a fixed amount of gas, pressure, volume and temperature are linked. Squeezing a gas raises its pressure, and heating it raises its pressure or volume. Always use kelvin.`,
    [R`PV = nRT`, R`\frac{P_1V_1}{T_1} = \frac{P_2V_2}{T_2}`],
    R`A tire at 200 kPa and 280 K warms to 308 K at the same volume: P = 200 × 308/280 = 220 kPa.`,
    R`Change °C to K first. Using °C can give a nonsense answer, like a negative volume.`);
  add('Kinetic theory of gases', R`A gas is many tiny particles moving fast and bouncing off the walls. Pressure comes from those collisions. Temperature measures the particles’ average kinetic energy.`,
    [R`KE_{\text{avg}} = \tfrac{3}{2}k_B T`, R`v_{\text{rms}} = \sqrt{\frac{3k_BT}{m}}`],
    R`Doubling the kelvin temperature doubles the particles’ average kinetic energy and raises their typical speed by √2.`,
    R`At the same temperature, lighter gas particles move faster, but their average kinetic energy is the same.`);
  add('First law and work by a gas', R`The first law of thermodynamics is energy conservation for a gas. Heat added goes into the gas’s internal energy and into work the gas does when it expands.`,
    [R`\Delta U = Q - W`, R`W = P\,\Delta V`],
    R`A gas takes in 500 J of heat and does 200 J of work pushing a piston. Its internal energy rises by 300 J.`,
    R`Sign conventions differ between books. Here W is work done by the gas, so expansion means W > 0.`);
  add('Heat engines and refrigerators', R`A heat engine takes heat from a hot place, turns part of it into work and dumps the rest into a cold place. A refrigerator uses work to move heat the other way, from cold to hot.`,
    [R`W = Q_H - Q_C`, R`e = \frac{W}{Q_H}`, R`e_{\text{max}} = 1 - \frac{T_C}{T_H}`],
    R`An engine takes in 1000 J and releases 600 J, so it does 400 J of work at 40% efficiency.`,
    R`No engine can turn all the heat into work. The best possible (Carnot) efficiency uses kelvin temperatures.`);
  add('Second law and entropy', R`Heat flows on its own only from hot to cold. Entropy measures how spread out energy is, and the total entropy of an isolated system never goes down. That is why some processes only run one way.`,
    [R`\Delta S = \frac{Q}{T}`],
    R`An ice cube melts in a warm room, but a glass of water never freezes on its own in that room.`,
    R`Entropy can go down in one part (a freezer) as long as it goes up more somewhere else.`);
  // ---- Waves
  add('Simple harmonic motion', R`An object in simple harmonic motion moves back and forth because a restoring force pulls it toward the middle. Its period doesn’t depend on how big the swing is (for small swings).`,
    [R`T = 2\pi\sqrt{\frac{m}{k}} \ (\text{spring})`, R`T = 2\pi\sqrt{\frac{L}{g}} \ (\text{pendulum})`, R`f = \frac{1}{T}`],
    R`A 1.0 m pendulum has T = 2π√(1.0/9.8) ≈ 2.0 s.`,
    R`A pendulum’s period doesn’t depend on its mass. A spring’s period does.`);
  add('Wave properties', R`A wave carries energy from place to place without carrying matter along. In a transverse wave the medium moves at right angles to the wave. In a longitudinal wave it moves back and forth along the wave. Amplitude, wavelength, frequency and period describe a wave.`,
    [R`T = \frac{1}{f}`],
    R`A wave that passes 5 crests per second has f = 5 Hz and T = 0.2 s.`,
    R`Amplitude is measured from the middle (rest position) to a crest, not from crest to trough.`);
  add('Wave speed, frequency, and wavelength', R`A wave moves one wavelength in one period, so its speed is frequency times wavelength. The speed is set by the medium. Changing the frequency changes the wavelength, not the speed.`,
    [R`v = f\lambda`],
    R`A sound at 343 m/s with f = 686 Hz has λ = 343/686 = 0.50 m.`,
    R`Making a wave faster to shake (higher f) gives a shorter wavelength in the same medium, not a faster wave.`);
  add('Reflection and changing media', R`When a wave reaches a boundary, part bounces back and part goes through. Going into a new medium, the frequency stays the same, but the speed and wavelength change. A wave reflecting off a fixed end flips upside down.`,
    [R`f_1 = f_2`, R`\frac{v_1}{\lambda_1} = \frac{v_2}{\lambda_2}`],
    R`A wave going into a medium where it is half as fast keeps its frequency, so its wavelength is cut in half.`,
    R`The frequency is set by the source, so it never changes at a boundary.`);
  add('Interference and standing waves', R`When waves overlap, their displacements add. Crest on crest builds up (constructive), crest on trough cancels (destructive). A standing wave forms when a wave and its reflection overlap, with nodes that never move and antinodes that move the most.`,
    [R`\lambda_n = \frac{2L}{n}`, R`f_n = \frac{nv}{2L}`],
    R`A 0.60 m string fixed at both ends has a fundamental wavelength of 1.2 m.`,
    R`Nodes are half a wavelength apart, not a whole wavelength.`);
  add('Sound and light waves', R`Sound is a longitudinal wave of pressure that needs a medium, so it can’t cross empty space. Light is a transverse electromagnetic wave that needs no medium and travels much faster.`,
    [R`v_{\text{sound}} \approx 343\,\mathrm{m/s}`, R`c = 3.00 \times 10^{8}\,\mathrm{m/s}`],
    R`You see lightning before you hear thunder. Each 3 s of delay is about 1 km of distance.`,
    R`Sound travels faster in solids and liquids than in air. Light travels slower in them.`);
  // ---- Sound
  add('Speed of sound and echoes', R`Sound travels about 343 m/s in room-temperature air, faster in warm air and much faster in water and solids. An echo goes to the wall and back, so it covers twice the distance.`,
    [R`d = vt`, R`d_{\text{wall}} = \frac{vt}{2}`],
    R`An echo returns in 0.40 s: the wall is 343 × 0.40 / 2 ≈ 69 m away.`,
    R`For an echo, remember to halve the round-trip distance.`);
  add('Pitch, loudness, and decibels', R`Pitch is how high or low a sound is, set by its frequency. Loudness is set by its amplitude and intensity. The decibel scale is logarithmic: every 10 dB is 10 times the intensity.`,
    [R`\beta = 10\log\!\left(\frac{I}{I_0}\right)`, R`I_0 = 10^{-12}\,\mathrm{W/m^2}`],
    R`A 70 dB sound is 100 times as intense as a 50 dB sound.`,
    R`20 dB is not twice 10 dB in intensity. It is 10 times.`);
  add('Doppler effect', R`When a sound source and a listener move toward each other, the listener hears a higher frequency. When they move apart, the frequency is lower. The source’s own frequency doesn’t change.`,
    [R`f' = f\,\frac{v \pm v_o}{v \mp v_s}`],
    R`A siren sounds higher as the ambulance comes toward you and drops in pitch as it passes.`,
    R`Pick the signs so the frequency goes up when the two get closer.`);
  add('Resonance and harmonics', R`Every object has natural frequencies. Pushing it at one of those frequencies makes large vibrations: resonance. Strings and air columns vibrate at a fundamental frequency and whole-number multiples called harmonics.`,
    [R`f_n = n\frac{v}{2L} \ (\text{open pipe or string})`, R`f_n = n\frac{v}{4L},\ n = 1,3,5,\ldots \ (\text{closed pipe})`],
    R`An open pipe 0.50 m long has a fundamental of 343/(2 × 0.50) ≈ 343 Hz.`,
    R`A pipe closed at one end has only odd harmonics.`);
  add('Beats', R`Two sounds with slightly different frequencies go in and out of step, so the loudness rises and falls. The number of beats per second equals the difference in their frequencies.`,
    [R`f_{\text{beat}} = |f_1 - f_2|`],
    R`Tuning forks at 440 Hz and 444 Hz make 4 beats per second.`,
    R`The beat frequency can’t tell you which sound is higher. You need one more clue (like tightening a string).`);
  // ---- Light & Mirrors
  add('Light and the EM spectrum', R`Light is an electromagnetic wave. All EM waves travel at c in a vacuum. From long wavelength to short, the spectrum runs radio, microwave, infrared, visible, ultraviolet, X-ray and gamma ray. Shorter wavelength means higher frequency and more energy per photon.`,
    [R`c = f\lambda`],
    R`Green light with λ = 500 nm has f = 3.00 × 10⁸ / 500 × 10⁻⁹ = 6.0 × 10¹⁴ Hz.`,
    R`Change nanometers to meters (× 10⁻⁹) before using c = fλ.`);
  add('The EM spectrum', R`Electromagnetic waves all travel at c in a vacuum and differ only in wavelength and frequency. In order of rising frequency: radio, microwave, infrared, visible, ultraviolet, X-ray, gamma ray.`,
    [R`c = f\lambda`],
    R`An FM station at 100 MHz broadcasts waves 3.00 × 10⁸ / 1.00 × 10⁸ = 3.0 m long.`,
    R`Radio waves are electromagnetic waves, not sound waves.`);
  add('Intensity and polarization', R`Light from a small source spreads out, so its intensity falls with the square of the distance. A polarizing filter lets through only the part of the light vibrating along its axis.`,
    [R`I = \frac{P}{4\pi r^2}`, R`I = I_0\cos^2\theta`],
    R`Moving twice as far from a bulb makes it ¼ as bright. Unpolarized light through one polarizer keeps half its intensity.`,
    R`For unpolarized light hitting the first filter, use ½I₀, not cos²θ.`);
  add('Reflection and plane mirrors', R`When light reflects, the angle of reflection equals the angle of incidence, both measured from the normal. A flat mirror makes an upright, same-size, virtual image as far behind the mirror as the object is in front.`,
    [R`\theta_r = \theta_i`],
    R`If you stand 2 m in front of a mirror, your image is 2 m behind it, 4 m from you.`,
    R`Measure angles from the normal (the line at right angles to the surface), not from the mirror.`);
  add('Curved mirrors', R`A concave mirror can focus light and make real or virtual images. A convex mirror spreads light and always makes small, upright, virtual images. The mirror equation links the focal length and the object and image distances.`,
    [R`\frac{1}{f} = \frac{1}{d_o} + \frac{1}{d_i}`, R`m = -\frac{d_i}{d_o} = \frac{h_i}{h_o}`, R`f = \frac{R}{2}`],
    R`An object 30 cm from a concave mirror with f = 10 cm: 1/d_i = 1/10 − 1/30, so d_i = 15 cm and m = −0.5 (real, inverted, half size).`,
    R`A convex mirror has a negative focal length.`);
  add('Color', R`White light is a mix of all visible colors. An object’s color comes from the light it reflects (or lets through). Adding red, green and blue light makes white. Paints and filters work by taking colors away.`,
    [],
    R`A red shirt in blue light looks nearly black, because there is no red light for it to reflect.`,
    R`Mixing light (adding) and mixing paint (subtracting) follow different rules.`);
  // ---- Refraction & Lenses
  add('Index of refraction and Snell’s law', R`Light slows down in materials like water and glass. The index of refraction n says how much. Light bends toward the normal going into a slower (higher n) material and away from it going into a faster one.`,
    [R`n = \frac{c}{v}`, R`n_1\sin\theta_1 = n_2\sin\theta_2`],
    R`Light hits water (n = 1.33) at 30°: sin θ₂ = sin 30°/1.33, so θ₂ ≈ 22°, bent toward the normal.`,
    R`Measure both angles from the normal, not from the surface.`);
  add('Total internal reflection', R`Light going from a slower material to a faster one bends away from the normal. Past the critical angle it can’t get out at all and reflects completely. Fiber optics and diamonds use this.`,
    [R`\sin\theta_c = \frac{n_2}{n_1} \quad (n_1 > n_2)`],
    R`For glass (n = 1.50) to air, sin θc = 1/1.50, so θc ≈ 42°.`,
    R`Total internal reflection only happens going from higher n to lower n.`);
  add('Dispersion and rainbows', R`A material’s index of refraction is slightly different for each color, so colors bend by different amounts and spread apart. Violet bends the most and red the least. Raindrops do this to make rainbows.`,
    [],
    R`White light through a glass prism comes out as a spread of colors, red at one edge and violet at the other.`,
    R`The colors were already in the white light. The prism separates them, it doesn’t add them.`);
  add('Lenses and images', R`A converging (convex) lens bends light toward a focal point and can make real, inverted images or a magnified virtual image. A diverging (concave) lens spreads light and makes small, upright, virtual images. The thin lens equation works like the mirror equation.`,
    [R`\frac{1}{f} = \frac{1}{d_o} + \frac{1}{d_i}`, R`m = -\frac{d_i}{d_o}`],
    R`An object 20 cm from a lens with f = 10 cm makes a real image 20 cm on the other side, inverted and the same size.`,
    R`A negative image distance means a virtual image on the same side as the object.`);
  add('Optical instruments and vision', R`Your eye’s lens focuses images on the retina. Nearsighted eyes focus in front of the retina and need diverging lenses. Farsighted eyes focus behind it and need converging lenses. Microscopes and telescopes combine lenses to magnify.`,
    [R`P = \frac{1}{f} \ (\text{diopters, } f \text{ in m})`],
    R`A lens with f = −0.50 m has a power of −2 diopters, a common glasses prescription for nearsightedness.`,
    R`Lens power uses the focal length in meters.`);
  // ---- Interference & Diffraction
  add('Path difference and interference', R`Two waves from in-step sources arrive at a point after traveling different distances. If the difference is a whole number of wavelengths, they add (bright or loud). If it is a half-number, they cancel (dark or quiet).`,
    [R`\Delta L = m\lambda \ (\text{constructive})`, R`\Delta L = (m + \tfrac{1}{2})\lambda \ (\text{destructive})`],
    R`Two speakers play a 0.50 m wave. A spot 1.5 m farther from one speaker (3 whole wavelengths) is loud.`,
    R`Use the difference in the two distances, not either distance alone.`);
  add('Double-slit interference', R`Light through two narrow slits makes a pattern of bright and dark bands. It is evidence that light is a wave. Bright bands appear where the path difference is a whole number of wavelengths.`,
    [R`d\sin\theta = m\lambda`, R`y \approx \frac{m\lambda L}{d}`],
    R`Slits 0.10 mm apart, 600 nm light and a screen 2.0 m away: bright bands are 600 × 10⁻⁹ × 2.0 / 1.0 × 10⁻⁴ = 1.2 cm apart.`,
    R`The small-angle shortcut y = mλL/d only works when the screen is far away compared with y.`);
  add('Single-slit diffraction and resolution', R`Waves spread out after passing through an opening. The narrower the opening compared with the wavelength, the more they spread. This spreading limits how much detail a telescope or eye can see.`,
    [R`a\sin\theta = m\lambda \ (\text{dark bands})`, R`\theta_{\text{min}} \approx 1.22\frac{\lambda}{D}`],
    R`Sound (long wavelengths) bends around doorways easily. Light (tiny wavelengths) barely does.`,
    R`For a single slit, the formula with mλ gives the dark bands, not the bright ones.`);
  add('Diffraction gratings', R`A grating has thousands of evenly spaced slits. It makes very sharp, bright lines at angles that depend on wavelength, so it separates colors well. Spectrometers use gratings.`,
    [R`d\sin\theta = m\lambda`, R`d = \frac{1}{\text{lines per meter}}`],
    R`A 500 lines/mm grating has d = 2.0 × 10⁻⁶ m. 600 nm light makes its first bright line at sin θ = 0.30, θ ≈ 17°.`,
    R`Change lines per millimeter into slit spacing in meters first.`);
  add('Thin films', R`Light reflects off the top and bottom of a thin film like a soap bubble or oil slick. The two reflections interfere, so some colors get stronger and others cancel, depending on the film’s thickness.`,
    [R`2nt = m\lambda \ \text{or} \ (m + \tfrac{1}{2})\lambda`],
    R`A soap film’s colors shift as it drains and gets thinner, and it turns dark just before it pops.`,
    R`A reflection off a higher-n material flips the wave by half a wavelength. Count those flips before you pick the condition.`);
  // ---- Electrostatics
  add('Electric charge', R`Charge comes in two kinds, positive and negative. Like charges repel and opposite charges attract. Charge is conserved and comes in whole-number multiples of the electron’s charge. Rubbing moves electrons from one object to the other.`,
    [R`q = ne`, R`e = 1.60 \times 10^{-19}\,\mathrm{C}`],
    R`A balloon gains 5.0 × 10¹² extra electrons: q = −5.0 × 10¹² × 1.60 × 10⁻¹⁹ = −8.0 × 10⁻⁷ C.`,
    R`Only electrons move when objects are charged by rubbing. An object becomes positive by losing electrons, not by gaining protons.`);
  add('Coulomb’s law', R`Two charges push or pull on each other with a force that grows with both charges and falls off with the square of the distance. Doubling the distance makes the force one fourth as big.`,
    [R`F = \frac{k|q_1q_2|}{r^2}`, R`k = 8.99 \times 10^{9}\,\mathrm{N\,m^2/C^2}`],
    R`Two 1.0 μC charges 0.10 m apart: F = 8.99 × 10⁹ × (10⁻⁶)² / 0.10² ≈ 0.90 N.`,
    R`Square the distance, and change μC to C (× 10⁻⁶) first.`);
  add('Electric field', R`A charge creates an electric field in the space around it. The field points the way a positive test charge would be pushed: away from positive charges and toward negative ones. A charge in a field feels a force.`,
    [R`E = \frac{F}{q}`, R`E = \frac{kq}{r^2}`, R`F = qE`],
    R`An electron in a 1000 N/C field feels 1.60 × 10⁻¹⁹ × 1000 = 1.6 × 10⁻¹⁶ N, opposite the field.`,
    R`A negative charge is pushed opposite to the field direction.`);
  add('Electric potential and energy', R`Electric potential (voltage) is electric potential energy per unit charge. Moving a charge between two points with a potential difference ΔV changes its energy by qΔV. Positive charges naturally move toward lower potential.`,
    [R`\Delta PE = q\,\Delta V`, R`V = \frac{kq}{r}`, R`E = \frac{\Delta V}{d} \ (\text{uniform field})`],
    R`A proton crossing a 100 V difference gains 1.60 × 10⁻¹⁹ × 100 = 1.6 × 10⁻¹⁷ J of kinetic energy.`,
    R`Potential is a scalar. Add potentials from several charges as plain numbers with signs, not as vectors.`);
  // ---- Electric Potential & Current
  add('Potential difference', R`Potential difference (voltage) is the energy each coulomb of charge gains or loses between two points. A 9 V battery gives each coulomb 9 J. Voltage pushes current through a circuit.`,
    [R`\Delta V = \frac{W}{q}`],
    R`Moving 2.0 C through a 12 V battery gives that charge 24 J.`,
    R`Voltage is measured between two points. “The voltage at a point” means compared with a chosen zero.`);
  add('Electric current', R`Current is the rate at which charge flows past a point. One ampere is one coulomb per second. By convention, current points the way positive charge would flow, which is opposite to how electrons actually move in a wire.`,
    [R`I = \frac{\Delta q}{\Delta t}`],
    R`6.0 C passing a point in 3.0 s is a current of 2.0 A.`,
    R`Current isn’t used up in a bulb. The same current comes out as goes in. Energy is what gets used.`);
  add('Resistance and Ohm’s law', R`Resistance is how much an object opposes current. For many materials, current is proportional to voltage (Ohm’s law). A wire’s resistance grows with its length and shrinks with its thickness.`,
    [R`V = IR`, R`R = \rho\frac{L}{A}`],
    R`A 12 V battery across a 4.0 Ω resistor drives I = 12/4.0 = 3.0 A.`,
    R`Use the voltage across that resistor, not the battery voltage, when the resistor is one of several.`);
  add('Ohm’s law', R`For many conductors, the current through them is proportional to the voltage across them. The constant of proportion is the resistance, measured in ohms (Ω).`,
    [R`V = IR`],
    R`A 6.0 V drop across a 3.0 Ω resistor means a current of 2.0 A through it.`,
    R`V, I and R must all belong to the same part of the circuit.`);
  add('Electric power and energy', R`Electric power is how fast a device uses electrical energy. Energy companies bill in kilowatt-hours: 1 kWh is 1000 W for one hour, which is 3.6 million joules.`,
    [R`P = IV = I^2R = \frac{V^2}{R}`, R`E = Pt`],
    R`A 1500 W heater used for 2.0 h uses 3.0 kWh. At 15 cents per kWh, that costs 45 cents.`,
    R`For cost, change watts to kilowatts and seconds to hours first.`);
  // ---- DC Circuits
  add('Series circuits', R`In a series circuit, there is only one path, so the same current flows through every part. The resistances add, and the battery’s voltage is shared among the parts. If one bulb breaks, everything goes out.`,
    [R`R_{\text{eq}} = R_1 + R_2 + \cdots`, R`I = I_1 = I_2`, R`V = V_1 + V_2 + \cdots`],
    R`A 12 V battery with 2 Ω and 4 Ω in series: R = 6 Ω, I = 2 A, and the drops are 4 V and 8 V.`,
    R`Adding a resistor in series always lowers the current.`);
  add('Parallel circuits', R`In a parallel circuit, each branch connects straight across the battery, so every branch has the full voltage. The branch currents add up to the total. Adding a branch lowers the total resistance and raises the total current.`,
    [R`\frac{1}{R_{\text{eq}}} = \frac{1}{R_1} + \frac{1}{R_2} + \cdots`, R`V = V_1 = V_2`, R`I = I_1 + I_2 + \cdots`],
    R`6 Ω and 3 Ω in parallel: 1/R = 1/6 + 1/3 = 1/2, so R_eq = 2 Ω, less than either one.`,
    R`Remember to flip the fraction at the end: 1/R_eq = 1/2 means R_eq = 2 Ω, not 0.5 Ω.`);
  add('Combination circuits', R`Simplify a combination circuit step by step: replace each group of parallel or series resistors with one equivalent resistor until only one is left. Then work back out to find each current and voltage.`,
    [R`R_{\text{series}} = R_1 + R_2`, R`R_{\parallel} = \frac{R_1R_2}{R_1 + R_2}`],
    R`A 2 Ω resistor in series with 6 Ω and 3 Ω in parallel: the parallel pair is 2 Ω, so the total is 4 Ω.`,
    R`Redraw the circuit after every step. It is easy to mistake series for parallel in a messy drawing.`);
  add('Electric power in circuits', R`Each part of a circuit uses power equal to the current through it times the voltage across it. The total power from the battery equals the sum of the power in every part. In parallel, a smaller resistance uses more power. In series, a larger one does.`,
    [R`P = IV = I^2R = \frac{V^2}{R}`],
    R`Two bulbs in parallel on 120 V: a 240 Ω bulb uses 60 W, a 144 Ω bulb uses 100 W.`,
    R`Pick the form of the power equation that uses quantities you know for that part.`);
  add('Meters, batteries, and safety', R`An ammeter measures current and goes in series. A voltmeter measures voltage and goes in parallel. Real batteries have a little internal resistance, so their terminal voltage drops as they deliver more current. Fuses and breakers open the circuit if the current gets too high.`,
    [R`V_{\text{terminal}} = \varepsilon - Ir`],
    R`A 9.0 V battery with 0.5 Ω internal resistance supplying 2.0 A has a terminal voltage of 9.0 − 1.0 = 8.0 V.`,
    R`An ammeter placed in parallel acts like a short circuit and can be damaged.`);
  add('Capacitors', R`A capacitor stores charge on two plates separated by an insulator. The more charge, the bigger the voltage between the plates. It also stores energy in its electric field.`,
    [R`C = \frac{Q}{V}`, R`U = \tfrac{1}{2}CV^2`, R`C = \varepsilon_0\frac{A}{d}`],
    R`A 100 μF capacitor at 12 V holds Q = 100 × 10⁻⁶ × 12 = 1.2 × 10⁻³ C.`,
    R`Capacitors in parallel add like resistors in series, and the other way around.`);
  // ---- Magnetism
  add('Magnets and magnetic fields', R`Every magnet has a north and a south pole, and you can’t get one without the other. Like poles repel and opposite poles attract. Magnetic field lines go out of the north pole and into the south pole. Earth itself acts like a big magnet.`,
    [],
    R`A compass needle’s north pole points toward Earth’s geographic north, which is near a magnetic south pole.`,
    R`Cutting a magnet in half gives two smaller magnets, each with its own north and south.`);
  add('Force on a moving charge', R`A charge moving through a magnetic field feels a force at right angles to both its velocity and the field. The force is biggest when the charge moves perpendicular to the field and zero when it moves along the field. It can steer the charge in a circle.`,
    [R`F = qvB\sin\theta`, R`r = \frac{mv}{qB}`],
    R`A proton at 1.0 × 10⁶ m/s at right angles to a 0.50 T field feels 1.60 × 10⁻¹⁹ × 10⁶ × 0.50 = 8.0 × 10⁻¹⁴ N.`,
    R`Use the right-hand rule for positive charges. For electrons, the force is the opposite way.`);
  add('Force on a current-carrying wire', R`A wire carrying current in a magnetic field feels a force, because the moving charges in it each feel a force. Motors work this way.`,
    [R`F = ILB\sin\theta`],
    R`A 0.20 m wire carrying 5.0 A at right angles to a 0.40 T field feels 5.0 × 0.20 × 0.40 = 0.40 N.`,
    R`A wire parallel to the field feels no force.`);
  add('Magnetic fields from currents', R`An electric current makes a magnetic field. Around a straight wire the field lines are circles. Wind the wire into a coil (a solenoid) and you get a strong, nearly uniform field inside: an electromagnet.`,
    [R`B = \frac{\mu_0 I}{2\pi r} \ (\text{straight wire})`, R`B = \mu_0 n I \ (\text{solenoid})`],
    R`A wire carrying 10 A makes a field of 4π × 10⁻⁷ × 10 / (2π × 0.02) = 1.0 × 10⁻⁴ T at 2 cm away.`,
    R`Use the right-hand grip rule: thumb along the current, fingers curl the way the field goes.`);
  // ---- Electromagnetic Induction
  add('Induced emf and Faraday’s law', R`A changing magnetic flux through a loop of wire makes a voltage (emf) in it. The faster the flux changes and the more turns of wire, the bigger the emf. Moving a magnet, changing the field or turning the loop all work.`,
    [R`\Phi = BA\cos\theta`, R`\varepsilon = -N\frac{\Delta\Phi}{\Delta t}`],
    R`A 100-turn coil whose flux drops from 0.020 Wb to 0 in 0.10 s gets an emf of 100 × 0.020/0.10 = 20 V.`,
    R`A strong but steady field makes no emf. Only a change in flux does.`);
  add('Electromagnetic induction', R`A changing magnetic field through a coil makes a voltage and can drive a current. This is how generators, transformers and wireless chargers work.`,
    [R`\varepsilon = -N\frac{\Delta\Phi}{\Delta t}`],
    R`Pushing a magnet into a coil makes the meter swing one way. Pulling it out makes it swing the other way.`,
    R`Holding the magnet still inside the coil makes no current.`);
  add('Lenz’s law', R`The current induced in a loop always flows so that its own magnetic field opposes the change that caused it. That is what the minus sign in Faraday’s law means, and it follows from conservation of energy.`,
    [R`\varepsilon = -N\frac{\Delta\Phi}{\Delta t}`],
    R`Drop a magnet through a copper tube and it falls slowly: the induced currents push back against its motion.`,
    R`The induced field opposes the change in the field, not the field itself.`);
  add('Generators and AC', R`A generator spins a coil in a magnetic field, so the flux keeps changing and the emf keeps reversing. That is alternating current (AC). U.S. outlets are AC at 60 Hz.`,
    [R`\varepsilon = NBA\omega\sin(\omega t)`, R`V_{\text{rms}} = \frac{V_{\text{peak}}}{\sqrt{2}}`],
    R`A U.S. outlet is 120 V rms, so its peak voltage is about 170 V.`,
    R`A generator doesn’t make energy. It changes mechanical energy into electrical energy.`);
  add('Transformers and power lines', R`A transformer changes AC voltage using two coils on one iron core. More turns on the output side raise the voltage and lower the current. Power lines carry electricity at high voltage so the current, and the energy lost heating the wires, is small.`,
    [R`\frac{V_s}{V_p} = \frac{N_s}{N_p}`, R`V_pI_p = V_sI_s`, R`P_{\text{loss}} = I^2R`],
    R`A transformer with 100 primary turns and 2000 secondary turns steps 120 V up to 2400 V.`,
    R`Transformers only work with AC. Steady DC makes no changing flux.`);
  add('Energy in magnetic fields', R`A magnetic field stores energy. A coil (inductor) carrying a current stores energy in its field, and it resists sudden changes in current.`,
    [R`U = \tfrac{1}{2}LI^2`],
    R`A 0.20 H coil carrying 3.0 A stores ½ × 0.20 × 3.0² = 0.90 J.`,
    R`Switching off a coil’s current suddenly can cause a spark, because that stored energy has to go somewhere.`);
  // ---- Waves & Information
  add('Digital and analog signals', R`An analog signal changes smoothly and can take any value, like the groove of a record. A digital signal uses only a few set values, usually 0 and 1. Digital signals resist noise and can be copied without losing quality.`,
    [R`\text{values} = 2^{\,\text{bits}}`],
    R`An 8-bit sample can take 2⁸ = 256 different values.`,
    R`More bits per sample and more samples per second give a more faithful copy, but a bigger file.`);
  add('Fiber optics', R`An optical fiber carries light by total internal reflection: the light keeps bouncing off the inside walls and can’t escape. Fibers carry huge amounts of information as pulses of light.`,
    [R`\sin\theta_c = \frac{n_2}{n_1}`],
    R`A fiber core with n = 1.48 and cladding with n = 1.46 has a critical angle of about 81°.`,
    R`The core must have a higher index than the cladding, or no total internal reflection happens.`);
  add('Ionizing radiation', R`High-frequency radiation (ultraviolet, X-rays, gamma rays) carries enough energy per photon to knock electrons off atoms. That can damage cells and DNA. Lower-frequency waves like radio and visible light can’t ionize, no matter how bright.`,
    [R`E = hf`],
    R`Sunscreen blocks UV, while visible light from a bright lamp doesn’t cause sunburn.`,
    R`What matters for ionization is the energy of each photon (the frequency), not the total brightness.`);
  // ---- Modern Physics
  add('Photons and photon energy', R`Light comes in packets of energy called photons. Each photon’s energy depends only on its frequency. Brighter light means more photons, not more energetic ones.`,
    [R`E = hf = \frac{hc}{\lambda}`, R`h = 6.63 \times 10^{-34}\,\mathrm{J\,s}`],
    R`A 500 nm photon has E = 6.63 × 10⁻³⁴ × 3.00 × 10⁸ / 500 × 10⁻⁹ ≈ 4.0 × 10⁻¹⁹ J.`,
    R`Use the wavelength in meters, and keep track of joules vs. electron-volts (1 eV = 1.60 × 10⁻¹⁹ J).`);
  add('Photoelectric effect', R`Light shining on a metal can knock out electrons, but only if each photon has more energy than the metal’s work function. Below that frequency no electrons come out, however bright the light. This showed that light comes in photons.`,
    [R`KE_{\text{max}} = hf - \phi`],
    R`Photons of 5.0 eV hitting a metal with φ = 2.3 eV free electrons with up to 2.7 eV of kinetic energy.`,
    R`Brighter light gives more electrons, not faster ones.`);
  add('Atomic energy levels and spectra', R`Electrons in atoms can only have certain energies. When an electron drops to a lower level, the atom gives off a photon whose energy equals the difference between the levels. Each element has its own set of spectral lines, like a fingerprint.`,
    [R`E_{\text{photon}} = E_i - E_f = hf`],
    R`An electron dropping from −1.5 eV to −3.4 eV gives off a 1.9 eV photon (red light).`,
    R`The photon energy is the difference between levels, not the value of either level.`);
  add('Matter waves', R`Particles like electrons also act like waves. Their wavelength gets shorter as their momentum grows. It is too small to notice for everyday objects but matters for electrons in atoms and electron microscopes.`,
    [R`\lambda = \frac{h}{p} = \frac{h}{mv}`],
    R`An electron at 1.0 × 10⁶ m/s has λ = 6.63 × 10⁻³⁴ / (9.11 × 10⁻³¹ × 10⁶) ≈ 7.3 × 10⁻¹⁰ m, about the size of an atom.`,
    R`A baseball has a wavelength too, but it is so tiny (about 10⁻³⁴ m) that it never shows.`);
  // ---- Nuclear Physics
  add('Nuclei and isotopes', R`A nucleus is made of protons and neutrons. The number of protons (atomic number Z) sets the element. Isotopes of an element have the same number of protons but different numbers of neutrons. The mass number A counts protons plus neutrons.`,
    [R`A = Z + N`, R`{}^{A}_{Z}\mathrm{X}`],
    R`Carbon-14 has 6 protons and 14 − 6 = 8 neutrons.`,
    R`Isotopes of one element behave the same in chemistry but can differ a lot in stability.`);
  add('Radioactive decay', R`Unstable nuclei change into more stable ones by giving off radiation. Alpha decay emits a helium nucleus. Beta decay changes a neutron into a proton and emits an electron. Gamma decay emits a high-energy photon. In every decay, mass number and charge stay balanced.`,
    [R`{}^{238}_{92}\mathrm{U} \to {}^{234}_{90}\mathrm{Th} + {}^{4}_{2}\mathrm{He}`, R`{}^{14}_{6}\mathrm{C} \to {}^{14}_{7}\mathrm{N} + {}^{0}_{-1}e + \bar\nu`],
    R`Uranium-238 alpha decays: the mass number drops by 4 and the atomic number by 2, making thorium-234.`,
    R`Check both the top numbers and the bottom numbers balance on each side.`);
  add('Half-life', R`The half-life is the time for half of the radioactive nuclei in a sample to decay. After each half-life, half of what was left remains. You can’t predict when one nucleus will decay, only how a large group behaves.`,
    [R`N = N_0\left(\tfrac{1}{2}\right)^{t/t_{1/2}}`],
    R`A 80 g sample with a 5-year half-life has 40 g after 5 years, 20 g after 10, and 10 g after 15.`,
    R`After two half-lives a quarter is left, not none.`);
  add('Fission and fusion', R`Fission splits a heavy nucleus (like uranium) into smaller ones. Fusion joins light nuclei (like hydrogen) into a heavier one. Both release energy because the products are bound more tightly, so a little mass turns into energy.`,
    [R`E = \Delta m\,c^2`],
    R`Nuclear power plants use fission. The Sun shines by fusing hydrogen into helium.`,
    R`Only heavy nuclei release energy by splitting, and only light nuclei release energy by joining.`);
  add('Mass-energy and binding energy', R`Mass and energy are two forms of the same thing. A nucleus has slightly less mass than its separate protons and neutrons. That mass defect is the binding energy that holds the nucleus together.`,
    [R`E = mc^2`, R`E_{\text{binding}} = \Delta m\,c^2`],
    R`1 gram of mass turned fully into energy gives 0.001 × (3.00 × 10⁸)² = 9.0 × 10¹³ J.`,
    R`Use the mass in kilograms. 1 u of mass is about 931.5 MeV of energy.`);
  // ---- Relativity
  add('Postulates of relativity', R`Special relativity rests on two ideas. The laws of physics are the same in every frame moving at constant velocity. The speed of light in a vacuum is the same for every observer, however fast they move. Strange effects on time and length follow from these.`,
    [R`c = 3.00 \times 10^{8}\,\mathrm{m/s}`],
    R`A spaceship shining a light forward measures it at c, and so does someone watching from Earth.`,
    R`Speeds don’t simply add near light speed. Nothing with mass reaches c.`);
  add('Time dilation', R`A clock moving relative to you runs slow. The proper time is measured by a clock at rest with the event. The faster the motion, the bigger the effect.`,
    [R`\Delta t = \gamma\,\Delta t_0`, R`\gamma = \frac{1}{\sqrt{1 - v^2/c^2}}`],
    R`At 0.80c, γ = 1/0.60 ≈ 1.67, so 3.0 s on the moving clock lasts 5.0 s for you.`,
    R`γ is always 1 or more, so the dilated time is always longer than the proper time.`);
  add('Length contraction', R`An object moving relative to you is shorter along its direction of motion. Its proper length is measured at rest with it. Lengths at right angles to the motion don’t change.`,
    [R`L = \frac{L_0}{\gamma}`],
    R`A 100 m ship at 0.80c measures 100/1.67 = 60 m to an observer it passes.`,
    R`Only the length along the motion shrinks.`);
  add('Relativistic energy', R`An object has energy even at rest: its rest energy $mc^2$. As it speeds up its total energy is $\gamma mc^2$, which grows without limit near light speed. That is why no object with mass can reach c.`,
    [R`E_0 = mc^2`, R`E = \gamma mc^2`, R`KE = (\gamma - 1)mc^2`],
    R`An electron (rest energy 0.511 MeV) at γ = 2 has 0.511 MeV of kinetic energy.`,
    R`At everyday speeds, (γ − 1)mc² gives the same answer as ½mv².`);
  conceptLib.cache = L;
  return L;
}
