/* Magnetism: force on moving charges and wires, fields of wires, loops and solenoids, circular motion in a field */
SOL({
'tb-magnet-1': {a:`A charge moving at right angles to a magnetic field feels the full magnetic force, $F = q*v*B$ (because sin 90° = 1). A proton’s charge is e. Write the speed in m/s first.
v_ms~v = v*{1e6 m/s} [m/s]
F = q_e*v_ms*B [N]`},
'tb-magnet-2': {a:`A wire carrying a current at right angles to a magnetic field feels a force $F = I*L*B$.
F = I*L*B [N]`},
'tb-magnet-3': {a:`The field of a long straight wire circles the wire and gets weaker with distance: $B = mu_0*I/(2*pi*r)$.
B = mu_0*I/(2*pi*r) [T]`},
'tb-magnet-8': {a:`The magnetic force is what bends the proton into a circle, so it supplies the centripetal force: $q*v*B = m*v^2/r$. Solve for r: $r = m*v/(q*B)$. Write the speed in m/s first.
v_ms~v = v*{1e6 m/s} [m/s]
> q*v*B = m*v^2/r
r = m_p*v_ms/(q_e*B) [m]`},
'tb-magnet-9': {a:`Each wire sits in the other wire’s magnetic field. The first wire’s field at the second wire is $B_1 = mu_0*I_1/(2*pi*d)$, and the force on each meter of the second wire is $I_2*B_1$. Change centimeters to meters first. (Currents in the same direction attract; opposite currents repel.)
d_m~d = d*{1 m/100 cm} [m]
B_1 = mu_0*I1/(2*pi*d_m) [T]
f~"F/L" = I2*B_1 [N/m]`},
'tb-magnet-10': {a:`Inside a long solenoid the field is uniform. It depends only on the turns per meter and the current: $B = mu_0*n*I$.
B = mu_0*n*I [T]`},
'xb-magnet-electron-crossing-a-magnetic-field': {a:`A charge moving at right angles to a magnetic field feels the full force $F = q*v*B$. The electron’s charge has size e. (The force points the opposite way from the force on a proton.) Write the speed in m/s first.
v_ms~v = v*{1e6 m/s} [m/s]
F = q_e*v_ms*B [N]`},
'xb-magnet-speed-from-the-circle-size': {a:`The magnetic force supplies the centripetal force: $q*v*B = m*v^2/r$. One v cancels, so $v = q*B*r/m$. Change mT to T and centimeters to meters first.
B_T~B = B*{1e-3 T/1 mT} [T]
r_m~r = r*{1 m/100 cm} [m]
> q*v*B = m*v^2/r
v = q_e*B_T*r_m/m_e [m/s]`},
'xb-magnet-mass-spectrometer': {sym:{A:'m'}, a:`The magnetic force supplies the centripetal force, so $r = m*v/(q*B)$. The ion has one positive charge, so q = e. First change the mass to kilograms and write the speed in m/s.
m_kg~m = A*{1.66e-27 kg/1 u} [kg]
v_ms~v = v*{1e5 m/s} [m/s]
> q*v*B = m*v^2/r
r = m_kg*v_ms/(q_e*B) [m]`},
'xb-magnet-cyclotron-frequency': {a:`The magnetic force supplies the centripetal force, so $r = m*v/(q*B)$. One trip around takes $T = 2*pi*r/v = 2*pi*m/(q*B)$: the speed cancels, so every proton takes the same time. The frequency is $f = 1/T$.
> T = 2*pi*m/(q*B)
T = 2*pi*m_p/(q_e*B) [s]
f = 1/T [Hz]`},
'xb-magnet-wire-at-an-angle-to-a-field': {a:`Only the part of the field perpendicular to the wire pushes on it, so $F = I*L*B*sind(theta)$, where θ is the angle between the wire and the field.
F = I*L*B*sind(th) [N]`},
'xb-magnet-field-at-the-center-of-a-loop': {a:`At the center of a circular loop, every piece of the wire adds field in the same direction: $B = mu_0*I/(2*R)$. Change centimeters to meters first.
R_m~R = R*{1 m/100 cm} [m]
B = mu_0*I/(2*R_m) [T]`},
'xb-magnet-torque-on-a-motor-coil': {a:`The torque on a coil is largest when its plane is parallel to the field: $tau = N*I*A*B$. Change cm² to m² first (1 m² = 10 000 cm²).
A_m~A = A*{1 m²/1e4 cm²} [m²]
tau = N*I*A_m*B [N·m]`},
'xb-magnet-designing-a-solenoid': {a:`Inside a solenoid $B = mu_0*n*I$. Solve for the turns per meter: $n = B/(mu_0*I)$. Change mT to T first.
B_T~B = B*{1e-3 T/1 mT} [T]
> B = mu_0*n*I
n = B_T/(mu_0*I) [turns/m]`},
'xb-magnet-velocity-selector': {a:`A particle goes straight when the electric and magnetic forces balance: $q*E = q*v*B$. The charge cancels, so $v = E/B$ for any charge.
E_NC~E = E*{1e3 N/C} [N/C]
> q*E = q*v*B
v = E_NC/B [m/s]`},
'xb-magnet-earth-s-field-on-a-power-line': {a:`The line is at right angles to Earth’s field, so the force is $F = I*L*B$, with B = 5.0 × 10⁻⁵ T.
B = {5.0e-5 T} [T]
F = I*L*B [N]`},
});
