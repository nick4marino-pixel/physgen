SOL({
'q_incline': {
a:`The block slides, so kinetic friction acts on it: $f_k = mu*F_N$. On a ramp the surface only pushes back against the part of gravity that presses into it, so the normal force is $m*g*cosd(theta)$, not $m*g$.
F_N = m*g*cosd(theta) [N]
f_k = mu*F_N [N]`,
b:`Along the ramp, the downhill part of gravity, $m*g*sind(theta)$, pulls the block down and friction pulls back up the ramp. Newton’s second law along the ramp, $F_net = m*a$, gives the acceleration.
F_net = m*g*sind(theta) - f_k [N]
a = F_net/m [m/s²]`},
'q_circuit': {
a:`In series there is only one path, so the same current passes through both resistors, and their resistances add.
R_eq = R1 + R2 [Ω]`,
b:`Ohm’s law for the whole circuit: the battery’s voltage divided by the total resistance gives the current.
I = V/R_eq [A]`,
c:`Ohm’s law for one resistor: the voltage across $R1$ is the current through it times its resistance.
V_1 = I*R1 [V]`},
'q_projectile': {
a:`Split the launch velocity into parts. The vertical part is the side opposite the launch angle, so it uses sine.
v_0y = v0*sind(theta) [m/s]`,
b:`The ball rises until its vertical velocity is zero. Use $v_y^2 = v_0y^2 - 2*g*dy$ with $v_y = 0$ to find how far it rises above the cliff, then add the height of the cliff.
dy = v_0y^2/(2*g) [m]
y_max = h + dy [m]`},
'q-highway-2': {
a:`Acceleration is how fast the velocity changes: the change in velocity divided by the time it took.
a = (vf - v0)/t [m/s²]`,
b:`The acceleration is steady, so use $dx = v0*t + 1/2*a*t^2$.
dx = v0*t + 1/2*a*t^2 [m]`},
});
