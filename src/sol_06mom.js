/* Momentum: momentum, impulse, collisions, center of mass, recoil */
SOL({
's-carts': {a:`Momentum is mass × velocity. Only the first cart is moving.
p = m1*v1 [kg·m/s]`,
b:`Momentum is conserved in the collision, and afterward the two carts move together as one mass.
v = p/(m1 + m2) [m/s]`},
'tb-mom-1': {a:`Impulse = average force × time.
J = F*t [N·s]`,
b:`Impulse equals the change in momentum. The ball starts at rest, so $J = m*v$.
v = J/m [m/s]`},
'tb-mom-2': {a:`Momentum is conserved when the cars couple: $m1*v1 = (m1 + m2)*v$.
v = m1*v1/(m1 + m2) [m/s]`,
b:`Kinetic energy is not conserved when objects stick together. Compare the kinetic energy before and after.
KE_1 = 1/2*m1*v1^2 [J]
KE_2 = 1/2*(m1 + m2)*v^2 [J]
KE_lost = KE_1 - KE_2 [J]`},
'tb-mom-3': {a:`The skaters start at rest, so the total momentum is zero before and after: they move apart with equal and opposite momenta, $m1*v1 = m2*v_2$.
v_2 = m1*v1/m2 [m/s]`},
'tb-mom-4': {a:`The ball goes from v to a stop, so the size of its change in momentum is $m*v$.
dp = m*v [kg·m/s]`,
b:`Impulse = change in momentum: $F*t = dp$.
F = dp/t [N]`},
'tb-mom-7': {a:`Momentum is mass × velocity.
p = m*v [kg·m/s]`},
'tb-mom-8': {a:`Take the bounce-back direction as positive. The ball’s velocity goes from $-v$ to $+v2$, a change of $v2 - (-v) = v + v2$: bigger than either speed, because the direction reversed.
dp = m*(v + v2) [kg·m/s]`},
'tb-mom-9': {a:`Everything starts at rest, so the total momentum stays zero: the ball’s forward momentum equals the cannon’s backward momentum, $M*V = m*v$.
V = m*v/M [m/s]`},
'tb-mom-10': {a:`In an elastic head-on collision with the second ball at rest, momentum and kinetic energy are both conserved. Solving those two equations together gives the first ball’s velocity. (A negative answer means it bounces back.)
v_1f = (m1 - m2)/(m1 + m2)*v [m/s]`,
b:`The same two equations give the second ball’s velocity. Check: $m1*v_1f + m2*v_2f$ equals the momentum before, $m1*v$.
v_2f = 2*m1/(m1 + m2)*v [m/s]`},
'tb-mom-14': {a:`Momentum is conserved in the hit, which is over before the block has time to swing: $m*v = (m + M)*V$. Change grams to kilograms first.
m_kg~m = m*{1 kg/1000 g} [kg]
V = m_kg*v/(m_kg + M) [m/s]`,
b:`During the swing, kinetic energy becomes potential energy: $1/2*(m + M)*V^2 = (m + M)*g*h$. The mass cancels.
h = V^2/(2*g) [m]`},
'tb-mom-15': {a:`Take east as positive, so the west-moving cart’s momentum counts as negative. Momentum is conserved, and the carts move together afterward.
p = m1*v1 - m2*v2 [kg·m/s]
v = p/(m1 + m2) [m/s]`},
'tb-mom-16': {a:`Impulse = force × time.
J = F*t [N·s]`,
b:`Impulse equals the change in momentum: $J = m*dv$.
dv = J/m [m/s]`},
'wk-9-3a': {a:`Impulse is the area under a force–time graph. Here that area is a triangle: ½ × base × height. Change milliseconds to seconds first.
t_s~t = t*{1 s/1000 ms} [s]
J = 1/2*F*t_s [N·s]`},
'wk-9-5a': {a:`Work backward. During the swing, kinetic energy becomes potential energy: $1/2*V^2 = g*h$ (the mass cancels). Change centimeters to meters first.
h_m~h = h*{1 m/100 cm} [m]
V = sqrt(2*g*h_m) [m/s]`,
b:`Momentum is conserved in the collision: $m*v = (m + M)*V$. Change grams to kilograms and solve for v.
m_kg~m = m*{1 kg/1000 g} [kg]
v = (m_kg + M)*V/m_kg [m/s]`},
'wk-9-5b': {a:`First find the shared speed from momentum conservation, $m1*v = (m1 + m2)*V$. Then compare the kinetic energy before and after.
V = m1*v/(m1 + m2) [m/s]
KE_1 = 1/2*m1*v^2 [J]
KE_2 = 1/2*(m1 + m2)*V^2 [J]
KE_lost = KE_1 - KE_2 [J]`},
'wk-9-6a': {a:`In an elastic head-on hit on a puck at rest, the second puck leaves with $v_2 = 2*m1/(m1 + m2)*v$. The fraction handed over is its kinetic energy divided by the first puck’s starting kinetic energy. The starting speed cancels, so pick v = 1 m/s.
v_2 = 2*m1/(m1 + m2)*{1 m/s} [m/s]
KE_1 = 1/2*m1*{1 m/s}^2 [J]
KE_2 = 1/2*m2*v_2^2 [J]
f~"fraction" = KE_2/KE_1 []`},
'wk-9-7a': {a:`Put the origin at the left end. The center of mass is the mass-weighted average of the positions; the left mass sits at 0, so it adds nothing to the top.
x_cm = m2*L/(m1 + m2) [m]`},
'wk-9-7b': {a:`The center of mass is the mass-weighted average of the positions: multiply each mass by its position, add, and divide by the total mass.
x_cm = (m1*{0.0 m} + m2*x2 + m3*x3)/(m1 + m2 + m3) [m]`},
'wk-9-8a': {a:`Each second the engine throws r kilograms of exhaust backward at speed u, giving the exhaust $r*u$ of momentum every second. By Newton’s third law, the exhaust pushes the rocket forward with that force.
F = r*u [N]`},
'xb-mom-stranded-astronaut': {a:`She and the wrench start at rest, so their momenta must cancel: $M*V = m*v$.
V = m*v/M [m/s]`,
b:`She drifts at a steady speed, so time = distance ÷ speed.
t = d/V [s]`},
'xb-mom-skaters-collide-at-right-angles': {a:`Momentum is a vector. Before the collision the east momentum is $m1*v1$ and the north momentum is $m2*v2$. Afterward the two skaters move together with that same total momentum.
p_x = m1*v1 [kg·m/s]
p_y = m2*v2 [kg·m/s]
p = sqrt(p_x^2 + p_y^2) [kg·m/s]
v = p/(m1 + m2) [m/s]`,
b:`They move in the direction of the total momentum. The north part is opposite the angle and the east part is beside it.
th = atand(p_y/p_x) [°]`},
'xb-mom-airbag-force': {a:`The airbag’s impulse removes all of the driver’s momentum: $F*t = m*v$.
p = m*v [kg·m/s]
F = p/t [N]`},
'xb-mom-egg-drop': {a:`On either surface the impulse must remove all of the egg’s momentum, $m*v$. Force = impulse ÷ stopping time, so change grams and milliseconds to SI units first.
m_kg~m = m*{1 kg/1000 g} [kg]
p = m_kg*v [kg·m/s]
t_1s~t_1 = t1*{1 s/1000 ms} [s]
F_1 = p/t_1s [N]`,
b:`The same momentum is removed over a much longer time, so the force is much smaller.
t_2s~t_2 = t2*{1 s/1000 ms} [s]
F_2 = p/t_2s [N]`},
'xb-mom-tackle-on-the-field': {a:`Take the linebacker’s direction as positive, so the runner’s momentum counts as negative. Momentum is conserved, and they move together after the hit.
p = m1*v1 - m2*v2 [kg·m/s]
v = p/(m1 + m2) [m/s]`},
'xb-mom-firework-splits': {a:`The shell is at rest, so the total momentum is zero before and after the burst. The other piece has mass $M - m$ and moves west with the same size of momentum: $(M - m)*v_2 = m*v$.
v_2 = m*v/(M - m) [m/s]`},
'xb-mom-golf-drive': {a:`Impulse = change in momentum, and the ball starts at rest. Change grams to kilograms first.
m_kg~m = m*{1 kg/1000 g} [kg]
J = m_kg*v [N·s]`,
b:`Average force = impulse ÷ contact time, with the time in seconds.
t_s~t = t*{1 s/1000 ms} [s]
F = J/t_s [N]`},
'xb-mom-ball-dropped-and-bouncing': {a:`Find the speed just before the bounce (falling from rest through $h1$) and just after it (rising to $h2$). The velocity flips from down to up, so the change in momentum is $m*(v_1 + v_2)$.
v_1 = sqrt(2*g*h1) [m/s]
v_2 = sqrt(2*g*h2) [m/s]
m_kg~m = m*{1 kg/1000 g} [kg]
dp = m_kg*(v_1 + v_2) [kg·m/s]`},
'xb-mom-momentum-of-a-running-back': {a:`Momentum is mass × velocity.
p = m*v [kg·m/s]`,
b:`The same momentum with a 0.145 kg baseball: $v = p/m$.
v_b = p/{0.145 kg} [m/s]`},
'xb-mom-catching-a-medicine-ball': {a:`Momentum is conserved when the student catches the ball, and afterward they move together: $m*v = (M + m)*V$.
V = m*v/(M + m) [m/s]`},
'xb-mom-glancing-pool-shot': {why:['For equal masses in an elastic collision, momentum and energy conservation together force a right angle.', 'Moving off in the same direction happens only in a head-on hit where the moving ball is the heavier one.', 'Their total momentum must still point forward.', 'The angle between them is 90°, not 45°.']},
'draft-3.2.9-12.J-0': {a:`Momentum is mass × velocity. Only the first cart is moving.
p = m1*v1 [kg·m/s]`,
b:`Momentum is conserved, and the carts move together afterward as one mass.
v = p/(m1 + m2) [m/s]`},
'draft-3.2.9-12.J-1': {a:`Everything starts at rest, so the total momentum stays zero: the launcher’s backward momentum equals the ball’s forward momentum, $M*V = m*v$.
V = m*v/M [m/s]`},
'draft-3.2.9-12.K-0': {a:`The dummy goes from v to a stop, so the size of its change in momentum is $m*v$.
dp = m*v [kg·m/s]`,
b:`Impulse = change in momentum: $F*t = dp$.
F = dp/t [N]`},
});
