/* Rotation & Torque: torque, balance, angular speed, rotational inertia, rolling, angular momentum */
SOL({
'tb-rot-1': {a:`Torque measures how strongly a force twists something. When the force is perpendicular to the wrench, $tau = r*F$, where r is the distance from the bolt to where the force acts.
tau = r*F [N·m]`,
b:`Only the part of the force perpendicular to the wrench twists it, $F*sind(th)$. The part along the wrench just pulls on the bolt. So $tau = r*F*sind(th)$.
tau_b~tau = r*F*sind(th) [N·m]`},
'tb-rot-2': {a:`To balance, the two children’s torques about the pivot must be equal: $m1*g*d1 = m2*g*d2$. The g cancels, so $d2 = m1*d1/m2$. The heavier child sits closer to the pivot.
d2 = m1*d1/m2 [m]`},
'tb-rot-3': {a:`Change revolutions per minute to revolutions per second, then use $omega = 2*pi*f$: each revolution is $2*pi$ radians.
f = rpm*{1 min/60 s} [rev/s]
omega = 2*pi*f [rad/s]`,
b:`A point on the rim moves r meters along the rim for each radian the wheel turns, so $v = r*omega$.
v = r*omega [m/s]`},
'tb-rot-6': {a:`Only the part of the force perpendicular to the handle twists the wrench, $F*sind(th)$, where θ is the angle between the force and the handle. So $tau = r*F*sind(th)$.
tau = r*F*sind(th) [N·m]`},
'tb-rot-9': {a:`Change revolutions per minute to revolutions per second, then use $omega = 2*pi*f$: each revolution is $2*pi$ radians.
f_s~f = f*{1 min/60 s} [rev/s]
omega = 2*pi*f_s [rad/s]`,
b:`The tip moves r meters for each radian the blade turns, so $v = r*omega$.
v = r*omega [m/s]`},
'tb-rot-10': {a:`The center of mass is the average position, weighted by mass. The first mass sits at x = 0, so it adds nothing to the top of the fraction.
> x_cm = (m1*x1 + m2*x2)/(m1 + m2)
x_cm = m2*d/(m1 + m2) [m]`},
'tb-rot-11': {a:`The plank isn’t turning, so the torques about any point balance. Take torques about the left end: the left support’s force acts there, so it has no lever arm and drops out. The plank’s weight acts at its center, $L/2$ from the left end: $F_R*L = M*g*(L/2) + m*g*x$.
F_R = (M*g*L/2 + m*g*x)/L [N]`,
b:`The plank isn’t moving up or down either, so the two supports together hold up the total weight: $F_L + F_R = (M + m)*g$.
F_L = (M + m)*g - F_R [N]`},
'xb-rot-spinning-up-a-wheel': {a:`Starting from rest with a steady angular acceleration, $omega = alpha*t$ (just like v = at).
omega = al*t [rad/s]`,
b:`The angle turned, in radians, is $theta = 1/2*alpha*t^2$ (just like d = ½at²). Each revolution is $2*pi$ radians.
theta = 1/2*al*t^2 [rad]
n = theta/(2*pi) [rev]`},
'xb-rot-torque-to-spin-a-disk': {sym:{w:'omega'}, a:`Newton’s second law for rotation: $tau = I*alpha$. Find the disk’s moment of inertia and its angular acceleration first.
I = 1/2*M*R^2 [kg·m²]
al = w/t [rad/s²]
tau = I*al [N·m]`},
'xb-rot-flywheel-energy': {a:`A spinning object’s kinetic energy is $KE = 1/2*I*omega^2$, with ω in rad/s. Change rpm to revolutions per second, then use $omega = 2*pi*f$.
f = n*{1 min/60 s} [rev/s]
omega = 2*pi*f [rad/s]
KE = 1/2*I*omega^2 [J]`},
'xb-rot-ball-rolling-down-a-ramp': {a:`A rolling ball both moves and spins, so its potential energy becomes two kinds of kinetic energy: $m*g*h = 1/2*m*v^2 + 1/2*I*omega^2$. For a solid ball $I = 2/5*m*r^2$, and rolling without slipping means $omega = v/r$, so the spinning part is $1/5*m*v^2$. Then $m*g*h = 7/10*m*v^2$, and the mass cancels.
v = sqrt(10*g*h/7) [m/s]`,
b:`A block sliding without friction doesn’t spin, so all of its potential energy becomes ordinary kinetic energy: $m*g*h = 1/2*m*v^2$.
v_b~v = sqrt(2*g*h) [m/s]`},
'xb-rot-ladder-against-a-wall': {a:`The ladder isn’t moving, so the forces and the torques both balance. Sideways, the floor’s friction must balance the wall’s push: $f_s = F_w$. Take torques about the foot of the ladder, where friction and the floor’s normal force act. The wall pushes at the top, $L*sind(th)$ above the floor; the weight acts at the middle, $L/2*cosd(th)$ out from the foot. So $F_w*L*sind(th) = m*g*(L/2)*cosd(th)$, and the length cancels.
F_w = m*g/(2*tand(th)) [N]
f_s = F_w [N]`},
'xb-rot-skater-pulls-in-her-arms': {sym:{w1:'omega_1'}, a:`No outside torque acts on the skater, so her angular momentum $L = I*omega$ stays the same: $I1*omega_1 = I2*omega_2$. A smaller moment of inertia means faster spinning.
omega_2 = w1*I1/I2 [rev/s]`},
'xb-rot-atwood-machine-with-a-heavy-pulley': {a:`The heavier mass pulls the system one way and the lighter one pulls back, so the driving force is $(m2 - m1)*g$. That force has to speed up both masses and also spin the pulley. For a solid disk, $I = 1/2*M*R^2$, and the rope turns it with $alpha = a/R$, so the pulley resists like an extra $M/2$ of mass on the rope.
F_net = (m2 - m1)*g [N]
m_eff = m1 + m2 + M/2 [kg]
a = F_net/m_eff [m/s²]`},
'xb-rot-belt-and-pulleys': {sym:{n:'n_1'}, a:`The belt doesn’t slip, so the rims of both pulleys move at the belt’s speed: $r1*omega_1 = r2*omega_2$. The turning rate is proportional to ω, so the bigger pulley turns more slowly.
n_2 = n*r1/r2 [rpm]`},
'xb-rot-how-many-turns-of-a-tire': {a:`Rolling without slipping, the bike moves forward one circumference, $2*pi*r$, for each turn of the tire.
C = 2*pi*r [m]
n = d/C [turns]`},
'xb-rot-holding-a-ball-in-your-hand': {a:`The forearm isn’t turning, so take torques about the elbow (the elbow joint’s own force has no lever arm there). The biceps’ torque balances the ball’s torque: $F_b*d = m*g*L$.
F_g = m*g [N]
F_b = F_g*L/d [N]`},
'xb-rot-hanging-mobile': {a:`To balance, the two toys’ torques about the pivot must be equal: $m1*g*d1 = m2*g*d2$. The g cancels, so $d2 = m1*d1/m2$.
d2 = m1*d1/m2 [cm]`},
});
