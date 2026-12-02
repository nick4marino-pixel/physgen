/* Circular Motion & Gravitation: centripetal acceleration and force, curves and loops, Newton's law of gravitation, orbits */
SOL({
'tb-circ-1': {a:`Moving in a circle at a steady speed is still accelerating, because the direction of the velocity keeps changing. That acceleration points toward the center of the circle: $a_c = v^2/r$.
a_c = v^2/r [m/s²]`,
b:`On a flat curve the only sideways force on the car is static friction from the road (the tires grip without sliding), so friction has to supply the whole centripetal force: $f_s = m*a_c$.
f_s = m*a_c [N]`},
'tb-circ-2': {a:`Newton’s law of universal gravitation: any two masses attract each other with $F_g = G*m1*m2/r^2$, where r is the distance between their centers.
F_g = G*m1*m2/r^2 [N]`},
'tb-circ-3': {a:`The radius of an orbit is measured from Earth’s center, so add Earth’s radius to the height above the surface. Change kilometers to meters first.
h_m~h = h*{1000 m/1 km} [m]
r = R_E + h_m [m]`,
b:`Gravity is the centripetal force that keeps the satellite on its circle: $G*M_E*m/r^2 = m*v^2/r$. The satellite’s own mass cancels, so $v = sqrt(G*M_E/r)$.
v = sqrt(G*M_E/r) [m/s]`,
c:`One orbit is one circumference, $2*pi*r$, traveled at speed v, so the period is $T = 2*pi*r/v$. Then change seconds to minutes.
T_s~T = 2*pi*r/v [s]
T_min~T = T_s*{1 min/60 s} [min]`},
'tb-circ-4': {a:`Surface gravity is $g = G*M/R^2$. With the same radius as Earth, g is proportional to the planet’s mass, so k times Earth’s mass gives k times Earth’s g.
g_p = k*g [m/s²]`,
b:`Weight is mass times the free-fall acceleration where you are: $F_g = m*g_p$. The student’s mass is the same on every planet; only the weight changes.
F_g = m*g_p [N]`},
'tb-circ-7': {a:`The period is the time for one turn: total time ÷ number of turns.
T = t/n [s]`,
b:`In each turn the ball travels one circumference, $2*pi*r$, in one period T: $v = 2*pi*r/T$.
v = 2*pi*r/T [m/s]`,
c:`With gravity’s effect ignored, the string’s tension is the only force pulling the ball toward the center, so the tension is the centripetal force: $F_T = m*v^2/r$.
F_T = m*v^2/r [N]`},
'tb-circ-9': {a:`One lap is one circumference, $2*pi*r$. Time = distance ÷ speed.
T = 2*pi*r/v [s]`},
'tb-circ-10': {a:`At the bottom the center of the circle is straight up, so take up as positive. The string pulls up and gravity pulls down, and their difference is the centripetal force: $F_T - m*g = m*v^2/r$. So $F_T = m*(g + v^2/r)$: the string holds up the weight and also turns the ball.
a_c = v^2/r [m/s²]
F_T = m*(g + a_c) [N]`},
'tb-circ-11': {sym:{mu:'mu_s'}, x:'At the fastest safe speed, static friction is at its maximum, μ<sub>s</sub>mg, and it supplies the centripetal force: μ<sub>s</sub>mg = mv²/r, so v = √(μ<sub>s</sub>gr). The mass cancels.',
a:`Static friction supplies the centripetal force. The fastest the car can go is when friction is at its maximum, $mu_s*m*g$: $mu_s*m*g = m*v^2/r$. The mass cancels, so $v = sqrt(mu_s*g*r)$.
v = sqrt(mu*g*r) [m/s]`},
'tb-circ-12': {x:'Gravity supplies the centripetal force, which gives Kepler’s third law: T = 2π√(r³/GM). The satellite’s own mass cancels, so every satellite at the same radius has the same period.', a:`Gravity supplies the centripetal force: $G*M_E*m/r^2 = m*(2*pi*r/T)^2/r$. Solving for the period gives $T = 2*pi*sqrt(r^3/(G*M_E))$ (Kepler’s third law). Write r in meters first, and change seconds to hours at the end.
r_m~r = r*{1e6 m} [m]
T_s~T = 2*pi*sqrt(r_m^3/(G*M_E)) [s]
T_h~T = T_s*{1 h/3600 s} [h]`},
'tb-circ-13': {a:`Gravity gets weaker with the square of the distance from Earth’s center. At n Earth radii the distance is n times as big, so the weight is $1/n^2$ as big.
W_n = W/n^2 [N]`},
'wk-6-5a': {a:`In one turn the point travels one circumference, $2*pi*r$, in one period T.
v = 2*pi*r/T [m/s]`,
b:`Centripetal acceleration points toward the axle: $a_c = v^2/r$.
a_c = v^2/r [m/s²]`},
'wk-6-5b': {a:`With no friction, only the normal force and gravity act on the car. The normal force tilts with the road: its vertical part holds the car up, $F_N*cosd(th) = m*g$, and its horizontal part is the centripetal force, $F_N*sind(th) = m*v^2/r$. Dividing the second equation by the first gives $tand(th) = v^2/(g*r)$.
v = sqrt(r*g*tand(th)) [m/s]`},
'xb-circ-top-of-the-ferris-wheel': {a:`At the top, the center of the wheel is below the rider, so take down as positive. Gravity pulls down and the seat pushes up, and their difference is the centripetal force: $m*g - F_N = m*v^2/r$. So $F_N = m*(g - v^2/r)$: the seat pushes less than her weight, and she feels lighter.
a_c = v^2/r [m/s²]
F_N = m*(g - a_c) [N]`,
b:`At the bottom the center is above the rider, so take up as positive. Now the seat has to hold up her weight and also turn her: $F_N - m*g = m*v^2/r$, so $F_N = m*(g + v^2/r)$, and she feels heavier.
F_Nb~F_N = m*(g + a_c) [N]`},
'xb-circ-minimum-speed-at-the-top-of-a-loop': {a:`Upside down at the top, both gravity and the track push the car toward the center: $m*g + F_N = m*v^2/r$. The slowest speed is when the track’s push drops to zero, so gravity alone supplies the centripetal force: $m*g = m*v^2/r$.
v = sqrt(g*r) [m/s]`},
'xb-circ-merry-go-round': {a:`In one turn the child travels one circumference, $2*pi*r$, in one period T.
v = 2*pi*r/T [m/s]`,
b:`Static friction supplies the centripetal force. At the smallest coefficient that works, friction is at its maximum: $mu_s*m*g = m*v^2/r$. The mass cancels, so $mu_s = a_c/g$ with $a_c = v^2/r$.
a_c = v^2/r [m/s²]
mu_s = a_c/g []`},
'xb-circ-orbit-for-a-chosen-period': {x:'Setting gravity equal to the centripetal force gives r³ = GMT²/4π². With T ≈ 24 h (one turn of Earth, 23.9 h to be exact) the satellite stays over one spot on the equator: that is the geostationary orbit.',
a:`Gravity supplies the centripetal force: $G*M_E*m/r^2 = 4*pi^2*m*r/T^2$. Solving for the radius gives $r^3 = G*M_E*T^2/(4*pi^2)$. Change hours to seconds first.
T_s~T = T*{3600 s/1 h} [s]
r = (G*M_E*T_s^2/(4*pi^2))^(1/3) [m]`},
'xb-circ-gravity-on-a-bigger-planet': {a:`Surface gravity is $g = G*M/R^2$. Multiplying the mass by a multiplies g by a, and multiplying the radius by b divides g by $b^2$.
g_p = g*a/b^2 [m/s²]`},
'xb-circ-centrifuge': {a:`Change the radius to meters and the spin rate to revolutions per second. Each revolution the sample travels one circumference, so $v = 2*pi*r*f$. Then $a_c = v^2/r$.
r_m~r = r*{1 m/100 cm} [m]
f = n*{1 min/60 s} [rev/s]
v = 2*pi*r_m*f [m/s]
a_c = v^2/r_m [m/s²]`,
b:`To say how many g’s, divide by the free-fall acceleration g.
n_g~"number of g’s" = a_c/g [g]`},
'xb-circ-escape-speed': {a:`To escape, the object’s kinetic energy has to be enough to climb all the way out of the planet’s gravity: $1/2*m*v^2 = G*M*m/R$. The object’s mass cancels, so $v = sqrt(2*G*M/R)$. Write M and R in kilograms and meters first.
M_kg~M = M*{1e24 kg} [kg]
R_m~R = R*{1e6 m} [m]
v_esc = sqrt(2*G*M_kg/R_m) [m/s]`},
'xb-circ-cresting-a-hill': {a:`Over the crest, the center of the curve is below the car. Gravity down minus the road’s push up gives the centripetal force: $m*g - F_N = m*v^2/r$. The faster the car goes, the less the road pushes. The wheels leave the road when $F_N$ reaches zero: $m*g = m*v^2/r$.
v = sqrt(g*r) [m/s]`},
'xb-circ-swing-ride': {a:`Only the chain’s tension and gravity act on a seat. The chain’s vertical part holds the seat up, $F_T*cosd(th) = m*g$, and its horizontal part pulls it toward the center, $F_T*sind(th) = m*v^2/r$. Dividing the second equation by the first gives $tand(th) = v^2/(g*r)$.
v = sqrt(r*g*tand(th)) [m/s]`},
'xb-circ-kepler-s-third-law': {a:`Kepler’s third law: for everything orbiting the Sun, $T^2/a^3$ is the same. Earth has T = 1 year at a = 1 AU, so measured in years and AU, $T^2 = a^3$ and $T = a^(3/2)$.
T = {1 yr}*(a/{1 AU})^(3/2) [years]`},
'xb-circ-pull-of-earth-on-a-satellite': {a:`Newton’s law of gravitation uses the distance from Earth’s center, $r = R_E + h$. Change kilometers to meters first.
h_m~h = h*{1000 m/1 km} [m]
r = R_E + h_m [m]
F_g = G*M_E*m/r^2 [N]`},
'draft-3.2.9-12.L-0': {a:`Newton’s law of universal gravitation: any two masses attract each other with $F_g = G*m1*m2/r^2$, where r is the distance between their centers. The force is tiny unless a mass is enormous.
F_g = G*m1*m2/r^2 [N]`},
'draft-3.3.9-12.D-0': {a:`Gravity is the centripetal force that keeps the satellite on its circle: $G*M_E*m/r^2 = m*v^2/r$. The satellite’s own mass cancels, so $v = sqrt(G*M_E/r)$. The orbit’s radius is measured from Earth’s center, so add Earth’s radius to the height. Change kilometers to meters first.
h_m~h = h*{1000 m/1 km} [m]
r = R_E + h_m [m]
> G*M_E*m/r^2 = m*v^2/r
v = sqrt(G*M_E/r) [m/s]`},
});
