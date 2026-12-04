/* Work & Energy: work, kinetic and potential energy, conservation of energy, power, efficiency */
SOL({
's-coaster': {a:`Gravitational potential energy, measured from the bottom of the hill, is $PE_g = m*g*h$.
PE_g = m*g*h [J]`,
b:`With no friction, all of that potential energy becomes kinetic energy at the bottom: $PE_g = 1/2*m*v^2$. Solve for v.
v = sqrt(2*PE_g/m) [m/s]`},
'n-spring': {a:`Hooke’s law: the spring pulls back with a force proportional to the stretch.
F_s = k*x [N]`,
b:`Elastic potential energy: $PE_s = 1/2*k*x^2$.
PE_s = 1/2*k*x^2 [J]`},
'tb-energy-1': {a:`Only the part of the force along the motion does work: $W = F*d*cosd(th)$, where θ is the angle between the force and the motion.
W = F*d*cosd(th) [J]`},
'tb-energy-2': {a:`Kinetic energy: $KE = 1/2*m*v^2$.
KE = 1/2*m*v^2 [J]`,
b:`KE depends on the square of the speed, so doubling the speed multiplies KE by $2^2 = 4$.
KE_2 = 4*KE [J]`},
'tb-energy-3': {a:`With no friction, the potential energy lost in dropping from $h$ down to $h2$ becomes kinetic energy: $m*g*(h - h2) = 1/2*m*v^2$. The mass cancels.
v = sqrt(2*g*(h - h2)) [m/s]`,
b:`KE grows with $v^2$, so half the bottom speed means one-fourth of the bottom kinetic energy. The car has then dropped one-fourth of the hill’s height, $h/4$.
h_half = h - h/4 [m]`},
'tb-energy-4': {a:`Lifting your body up a height h takes work equal to the potential energy you gain.
W = m*g*h [J]`,
b:`Power is work done per second.
P = W/t [W]`},
'tb-energy-5': {a:`Elastic potential energy: $PE_s = 1/2*k*x^2$.
PE_s = 1/2*k*x^2 [J]`,
b:`All of the spring’s energy becomes the ball’s kinetic energy: $PE_s = 1/2*m*v^2$. Change the mass to kilograms first.
m_kg~m = m*{1 kg/1000 g} [kg]
v = sqrt(2*PE_s/m_kg) [m/s]`},
'tb-energy-8': {a:`The force points along the motion, so work = force × distance.
W = F*d [J]`},
'tb-energy-9': {a:`Gravitational potential energy gained: $PE_g = m*g*h$.
PE_g = m*g*h [J]`},
'tb-energy-10': {a:`With no friction, the potential energy at the top becomes kinetic energy at the bottom: $m*g*h = 1/2*m*v^2$. The mass cancels.
v = sqrt(2*g*h) [m/s]`},
'tb-energy-11': {a:`Power is work done per second.
P = W/t [W]`},
'tb-energy-12': {a:`Kinetic energy: $KE = 1/2*m*v^2$.
KE = 1/2*m*v^2 [J]`,
b:`Friction is the only force doing work, and it takes away all of the kinetic energy over the distance d: $f*d = KE$.
f = KE/d [N]`},
'tb-energy-13': {a:`The useful work is the potential energy the load gains.
W_out = m*g*h [J]`,
b:`Efficiency = useful energy out ÷ energy in, as a percent.
eff = W_out/Ein*{100 %} [%]`},
'tb-energy-18': {a:`At the bottom the bob hangs L below the pivot. Pulled back by θ, it is only $L*cosd(th)$ below the pivot, so it is higher by the difference.
h = L - L*cosd(th) [m]`,
b:`The potential energy at the start becomes kinetic energy at the bottom: $m*g*h = 1/2*m*v^2$.
v = sqrt(2*g*h) [m/s]`},
'tb-energy-19': {a:`At constant speed the engine’s force just balances drag and friction. Power = force × speed.
P = F*v [W]`},
'tb-energy-20': {a:`Friction acts along the whole ramp, so the energy it takes is force × distance.
W_f = f*L [J]`,
b:`Energy at the top = energy at the bottom + energy taken by friction: $m*g*h = 1/2*m*v^2 + W_f$.
KE = m*g*h - W_f [J]
v = sqrt(2*KE/m) [m/s]`},
'tb-energy-21': {a:`Potential energy is proportional to height, so the fraction of the energy the ball keeps is $h2/h1$. The rest was lost, to sound and heat.
lost~"% lost" = (1 - h2/h1)*{100 %} [%]`},
'wk-7-1a': {a:`Gravity pulls down and the rock moves down, so gravity does positive work: force × distance.
W = m*g*h [J]`},
'wk-7-2a': {a:`The work–energy theorem: the net work equals the change in kinetic energy.
KE_1 = 1/2*m*v1^2 [J]
KE_2 = 1/2*m*v2^2 [J]
W_net = KE_2 - KE_1 [J]`},
'wk-7-3a': {a:`The work you do equals the increase in the spring’s stored energy, $1/2*k*x^2$. Change centimeters to meters first.
x_1 = x1*{1 m/100 cm} [m]
x_2 = x2*{1 m/100 cm} [m]
W = 1/2*k*x_2^2 - 1/2*k*x_1^2 [J]`},
'wk-7-3b': {a:`Work is the area under a force–displacement graph. Here that area is a triangle: ½ × base × height.
W = 1/2*F*d [J]`},
'wk-7-4a': {a:`From rest, the car gains $KE = 1/2*m*v^2$. Average power = energy ÷ time.
KE = 1/2*m*v^2 [J]
P = KE/t [W]`,
b:`Change watts to horsepower.
P_hp~P = P*{1 hp/746 W} [hp]`},
'wk-8-2a': {a:`The change in gravitational potential energy depends only on the change in height: $dPE_g = m*g*(h2 - h1)$.
dPE_g = m*g*(h2 - h1) [J]`},
'wk-8-3a': {a:`With no friction, the potential energy lost going from $h1$ down to $h2$ becomes kinetic energy: $m*g*(h1 - h2) = 1/2*m*v^2$.
v = sqrt(2*g*(h1 - h2)) [m/s]`},
'wk-8-4a': {a:`The work done by friction and air equals the change in mechanical energy: $W_nc = dKE + dPE$. The skier gains $1/2*m*v^2$ of kinetic energy and loses $m*g*h$ of potential energy.
dKE = 1/2*m*v^2 [J]
dPE = -m*g*h [J]
W_nc = dKE + dPE [J]`},
'xb-energy-bungee-jump': {a:`From the bridge to the lowest point she starts and ends at rest, so all the gravitational energy she loses ends up in the stretched cord. She falls the slack length L plus the stretch x: $m*g*(L + x) = 1/2*k*x^2$. That is a quadratic, $1/2*k*x^2 - m*g*x - m*g*L = 0$; the quadratic formula’s positive root is the stretch.
F_g = m*g [N]
x = (F_g + sqrt(F_g^2 + 2*k*F_g*L))/k [m]`},
'xb-energy-pole-vault': {a:`All the kinetic energy becomes potential energy: $1/2*m*v^2 = m*g*h$. The mass cancels.
h = v^2/(2*g) [m]`},
'xb-energy-hydroelectric-dam': {sym:{e:'eta'}, a:`Each second, $r$ kilograms of water fall through the height $h$, so the water gives up potential energy at the rate $P_in = r*g*h$. The plant turns the fraction $eta$ of that into electrical power, so write the efficiency as a decimal first.
P_in = r*g*h [W]
eta_d~eta = e*{1/100 %} []
P_out = eta_d*P_in [W]`},
'xb-energy-burning-off-a-snack': {a:`Change food Calories to joules. If all of it goes into height, $E = m*g*h$, so $h = E/(m*g)$.
E = c*{4184 J/1 Cal} [J]
h = E/(m*g) [m]`},
'xb-energy-kinetic-energy-of-a-meteor': {a:`Change km/s to m/s first, then use $KE = 1/2*m*v^2$.
v_ms~v = v*{1000 m/1 km} [m/s]
KE = 1/2*m*v_ms^2 [J]`},
'xb-energy-braking-force-from-energy': {a:`The brakes do negative work that removes all of the kinetic energy over the stopping distance: $F*d = 1/2*m*v^2$.
KE = 1/2*m*v^2 [J]
F = KE/d [N]`},
'xb-energy-spring-gun-fired-straight-up': {a:`The spring’s stored energy becomes the ball’s potential energy at the top: $1/2*k*x^2 = m*g*h$. Change to meters and kilograms first.
x_m~x = x*{1 m/100 cm} [m]
m_kg~m = m*{1 kg/1000 g} [kg]
PE_s = 1/2*k*x_m^2 [J]
h = PE_s/(m_kg*g) [m]`},
'xb-energy-loop-the-loop': {a:`At the top of the loop the marble just stays on the track when gravity alone supplies the centripetal force: $m*g = m*v^2/R$, so $v^2 = g*R$. Energy from the start (height h, at rest) to the top of the loop (height 2R): $m*g*h = m*g*(2*R) + 1/2*m*v^2 = 2*m*g*R + 1/2*m*g*R$. Everything but h and R cancels.
h = 2*R + R/2 [cm]`},
'xb-energy-efficiency-of-a-light-bulb': {a:`Efficiency = useful power out ÷ power in, as a percent. Here the useful output is the visible light.
eff = Pout/Pin*{100 %} [%]`},
'xb-energy-power-of-a-cyclist': {a:`At a steady speed her push just balances drag and friction. Power = force × speed.
P = F*v [W]`},
'xb-energy-escalator-power': {a:`Each minute the escalator lifts n people of 70 kg each up h. Power is the potential energy gained per second.
m = n*{70 kg} [kg]
PE_g = m*g*h [J]
P = PE_g/{60 s} [W]`},
'gx-energy-graph-kinetic-energy-and-speed-squared': {a:`Use two points far apart on your best-fit line: slope = rise ÷ run = change in KE ÷ change in $v^2$.
k~"slope" = slope [kg]`,
b:`$KE = 1/2*m*v^2$, so a graph of KE against $v^2$ is a straight line with slope $1/2*m$. The mass is twice the slope.
m_g~m = 2*k [kg]`},
'draft-3.2.9-12.O-0': {a:`Electrical energy used = power × time.
E = P*t [J]`,
b:`Energy is conserved: whatever didn’t go into the water was lost to the surroundings.
E_lost = E - Q [J]`},
'draft-3.2.9-12.P-0': {a:`Gravitational potential energy at the top: $PE_g = m*g*h$.
PE_g = m*g*h [J]`,
b:`As it falls, potential energy becomes kinetic energy: $m*g*h = 1/2*m*v^2$. The mass cancels.
v = sqrt(2*g*h) [m/s]`},
'draft-3.2.9-12.Q-0': {a:`The useful output is the potential energy the load gains.
PE_g = m*g*h [J]`,
b:`Efficiency = useful energy out ÷ energy in, as a percent.
eff = PE_g/E*{100 %} [%]`},
'xb-energy-energy-bars-ball-dropped-from-a-ledge': {a:`Gravitational potential energy above the ground: $PE_g = m*g*h$.
PE_g = m*g*h [J]`,
b:`With no air resistance, all of the potential energy becomes kinetic energy just before landing.
KE = PE_g [J]`,
c:`Set the kinetic energy equal to $1/2*m*v^2$ and solve for v.
v = sqrt(2*KE/m) [m/s]`},
'xb-energy-energy-bars-spring-popper': {a:`Elastic potential energy: $PE_s = 1/2*k*x^2$.
PE_s = 1/2*k*x^2 [J]`,
b:`At the top the ball is at rest and the spring is relaxed, so all of the spring’s energy is now gravitational: $PE_s = m*g*h$.
h = PE_s/(m*g) [m]`},
'xb-energy-energy-bars-box-sliding-to-a-stop': {a:`Kinetic energy: $KE = 1/2*m*v^2$.
KE = 1/2*m*v^2 [J]`,
b:`The box stops, so all of its kinetic energy becomes thermal energy in the box and floor.
E_th = KE [J]`,
c:`The friction force times the sliding distance equals the thermal energy produced: $f*d = E_th$.
f = E_th/d [N]`},
'xb-energy-energy-bars-pushing-a-moving-cart': {a:`Kinetic energy before the push: $KE = 1/2*m*v^2$.
KE_1 = 1/2*m*v0^2 [J]`,
b:`The push is along the motion, so work = force × distance.
W = F*d [J]`,
c:`Energy before + work in = energy after.
KE_2 = KE_1 + W [J]`,
d:`Solve $KE_2 = 1/2*m*v^2$ for v.
v = sqrt(2*KE_2/m) [m/s]`},
'xb-energy-energy-position-graph-coaster-track': {a:`The car starts at rest, so its total energy is its GPE at x = 0, read from the graph.
E = P0 [kJ]`,
b:`With no friction the total stays the same, so KE = total − GPE at x = 20 m.
KE = E - P1 [kJ]`,
c:`Change kilojoules to joules, then solve $KE = 1/2*m*v^2$ for v.
KE_J~KE = KE*{1000 J/1 kJ} [J]
v = sqrt(2*KE_J/m) [m/s]`},
'xb-energy-graph-gpe-against-height': {a:`Slope = rise ÷ run, from (0 m, 0 J) to (2 m, E2).
slope = E2/{2 m} [N]`,
b:`GPE = mgh, so the slope is the weight mg. Divide by g.
m = slope/g [kg]`},
'xb-energy-energy-time-graph-a-winch': {a:`Power is the slope of the work–time graph.
P = E/T [W]`,
b:`At constant speed the KE does not change, so all of the work becomes GPE: $W = m*g*h$.
h = E/(m*g) [m]`,
c:`Constant speed = distance ÷ time.
v = h/T [m/s]`},
});
