/* Electrostatics: charge, Coulomb's law, electric fields, potential, charges in fields */
SOL({
'tb-estat-1': {a:`Coulomb’s law: $F = k*q1*q2/r^2$. Change microcoulombs to coulombs first (1 μC = $10^-6$ C).
q_1 = q1*{1e-6 C/1 μC} [C]
q_2 = q2*{1e-6 C/1 μC} [C]
F = k_C*q_1*q_2/r^2 [N]`},
'tb-estat-2': {a:`The field of a point charge is $E = k*q/r^2$: the force per coulomb a test charge would feel there. Change microcoulombs to coulombs first.
q_C~q = q*{1e-6 C/1 μC} [C]
E = k_C*q_C/r^2 [N/C]`},
'tb-estat-3': {a:`An electric field pushes on a charge with $F = q*E$. Change microcoulombs to coulombs first.
q_C~q = q*{1e-6 C/1 μC} [C]
F = q_C*E [N]`},
'tb-estat-6': {a:`The electric field is the force per coulomb: $E = F/q$. Change microcoulombs to coulombs first.
q_C~q = q*{1e-6 C/1 μC} [C]
E = F/q_C [N/C]`},
'tb-estat-7': {a:`Each extra electron carries a charge of size e, so the number of electrons is the size of the total charge ÷ e. Change nanocoulombs to coulombs first (1 nC = $10^-9$ C).
q_C~q = q*{1e-9 C/1 nC} [C]
n = q_C/q_e [electrons]`},
'tb-estat-10': {a:`Between parallel plates the field is uniform: $E = V/d$, with d in meters.
d_m~d = d*{1 m/100 cm} [m]
E = V/d_m [V/m]`},
'tb-estat-11': {a:`A field pushes on a charge with $F = q*E$. An electron’s charge has size e.
F = q_e*E [N]`,
b:`Newton’s second law: $a = F/m$. The electron’s tiny mass makes the acceleration enormous.
a = F/m_e [m/s²]`},
'tb-estat-12': {a:`Both outer charges are positive, so each one pushes the middle charge away from itself: the two pushes point in opposite directions. Both are $r/2$ away, so the bigger outer charge wins, and the net force is the difference of the two Coulomb forces.
r_m~r = r2*{1 m/100 cm} [m]
s = r_m/2 [m]
q_m~q = q*{1e-6 C/1 μC} [C]
q_1 = q1*{1e-6 C/1 μC} [C]
q_2 = q2*{1e-6 C/1 μC} [C]
F_1 = k_C*q_m*q_1/s^2 [N]
F_2 = k_C*q_m*q_2/s^2 [N]
F_net = F_1 - F_2 [N]`},
'tb-estat-13': {a:`The electric potential of a point charge is $V = k*q/r$ (r, not r²). Change nanocoulombs to coulombs first.
q_C~q = q*{1e-9 C/1 nC} [C]
V = k_C*q_C/r [V]`},
'xb-estat-rubbing-a-balloon': {a:`Each electron carries a charge of size e, so the total charge is (number of electrons) × e.
N = n*{1e12} []
q = N*q_e [C]`},
'xb-estat-moving-charges-farther-apart': {sym:{F:'F_1'}, a:`Coulomb’s law says the force falls with the square of the distance: $F_2 = F_1*(r1/r2)^2$. The distances can stay in centimeters because only their ratio matters.
F_2 = F*(r1/r2)^2 [N]`},
'xb-estat-middle-charge-between-opposite-charges': {a:`The positive outer charge pushes the middle charge away, toward the negative charge, and the negative charge pulls it closer, the same way. Both forces point toward the negative charge, so they add. Each outer charge is $d/2$ away.
d_m~d = d*{1 m/100 cm} [m]
s = d_m/2 [m]
q_3 = q3*{1e-6 C/1 µC} [C]
q_1 = q1*{1e-6 C/1 µC} [C]
q_2 = q2*{1e-6 C/1 µC} [C]
F_1 = k_C*q_3*q_1/s^2 [N]
F_2 = k_C*q_3*q_2/s^2 [N]
F_net = F_1 + F_2 [N]`},
'xb-estat-field-at-the-corner': {a:`Find each charge’s field at P. The left charge’s field points to the right (away from it), and the lower charge’s field points up. The two fields are perpendicular, so add them like the sides of a right triangle.
q_1 = q1*{1e-9 C/1 nC} [C]
q_2 = q2*{1e-9 C/1 nC} [C]
a_m~a = a*{1 m/100 cm} [m]
b_m~b = b*{1 m/100 cm} [m]
E_1 = k_C*q_1/a_m^2 [N/C]
E_2 = k_C*q_2/b_m^2 [N/C]
E = sqrt(E_1^2 + E_2^2) [N/C]`},
'xb-estat-proton-and-electron-in-hydrogen': {a:`Coulomb’s law, with two charges of size e: $F = k*e^2/r^2$.
r_m~r = r*{1e-11 m} [m]
F = k_C*q_e^2/r_m^2 [N]`},
'xb-estat-where-the-field-is-zero': {a:`Between two positive charges their fields point in opposite directions, so the field is zero where the two are equal in size. Call the distance from the first charge x. Taking the square root of both sides gives $(d - x)/x = sqrt(q2/q1)$, so $x = d/(1 + sqrt(q2/q1))$. It is closer to the smaller charge.
> k*q1/x^2 = k*q2/(d - x)^2
x = d/(1 + sqrt(q2/q1)) [cm]`},
'xb-estat-electron-gun': {a:`The field does work $e*V$ on the electron, and all of it becomes kinetic energy: $1/2*m*v^2 = e*V$.
KE = q_e*V [J]
v = sqrt(2*KE/m_e) [m/s]`},
'xb-estat-stopping-a-proton': {a:`The field pushes back on the proton with $F = e*E$. That force does negative work over the stopping distance d until the kinetic energy is gone: $F*d = 1/2*m*v^2$.
v_ms~v = v*{1e5 m/s} [m/s]
KE = 1/2*m_p*v_ms^2 [J]
F = q_e*E [N]
d = KE/F [m]`},
'xb-estat-touching-two-spheres': {a:`Charge is conserved. When identical spheres touch, their total charge spreads out equally between them, so each ends with half of the total.
Q = q1 - q2 [nC]
q = Q/2 [nC]`},
'xb-estat-oil-drop-experiment': {a:`The drop hangs still, so the electric force up balances gravity down: $q*E = m*g$, and $q = m*g/E$.
m_kg~m = m*{1e-15 kg} [kg]
E_NC~E = E*{1e4 N/C} [N/C]
F_g = m_kg*g [N]
q = F_g/E_NC [C]`,
b:`Divide by the charge of one electron. Millikan found that it always comes out a whole number.
n = q/q_e [electrons]`},
'draft-3.2.9-12.S-0': {a:`Voltage is energy per charge, so the energy the field transfers to a charge moving through a potential difference V is $W = q*V$. Change microcoulombs to coulombs first.
q_C~q = q*{1e-6 C/1 μC} [C]
W = q_C*V [J]`},
});
