/* Electromagnetic Induction: Faraday's law, motional emf, generators, transformers, transmission, inductors, AC */
SOL({
'tb-induct-1': {sym:{dphi:'dPhi', t:'dt'}, a:`Faraday’s law: the size of the average induced emf is the number of turns times how fast the flux changes, $eps = N*dPhi/dt$.
eps = N*dphi/t [V]`},
'tb-induct-2': {sym:{Vp:'V_p', Np:'N_p', Ns:'N_s'}, a:`In a transformer the voltage ratio equals the turns ratio: $V_s/V_p = N_s/N_p$. Solve for $V_s$. Fewer turns on the secondary means a lower voltage.
> V_s/V_p = N_s/N_p
V_s = Vp*Ns/Np [V]`},
'tb-induct-3': {a:`A conductor moving through a magnetic field has an emf across its ends (motional emf): $eps = B*L*v$.
eps = B*L*v [V]`},
'tb-induct-7': {sym:{w:'omega'}, a:`A coil spinning in a field makes the largest emf when it cuts the field lines fastest: $eps_max = N*B*A*omega$.
eps_max = N*B*A*w [V]`},
'tb-induct-8': {sym:{Ip:'I_p', Np:'N_p', Ns:'N_s'}, a:`An ideal transformer loses no power, so $V_p*I_p = V_s*I_s$. The voltages are in the turns ratio, so the currents are in the inverse ratio: $I_s/I_p = N_p/N_s$. Stepping the voltage down steps the current up.
> I_s/I_p = N_p/N_s
I_s = Ip*Np/Ns [A]`},
'tb-induct-9': {sym:{Pm:'P', kV:'V'}, a:`The current in the lines is $I = P/V$, and the power lost as heat in the lines is $P_loss = I^2*R$. Change MW to W and kV to V first.
P_w~P = Pm*{1e6 W/1 MW} [W]
V_l~V = kV*{1e3 V/1 kV} [V]
I = P_w/V_l [A]
P_loss = I^2*R [W]`},
'xb-induct-flipping-a-coil': {sym:{t:'dt'}, a:`Face-on, the flux through each turn is $Phi = B*A$. Edge-on, no field lines pass through it, so the flux drops to 0, and the change in flux is $B*A$. Faraday’s law: $eps = N*dPhi/dt$. Change cm² to m² first.
A_m~A = A*{1 m²/1e4 cm²} [m²]
dPhi = B*A_m [Wb]
eps = N*dPhi/t [V]`},
'xb-induct-voltage-across-an-airplane-s-wings': {a:`The wings are a conductor moving through Earth’s vertical field, so the emf between the wingtips is $eps = B*L*v$, with B = 5.0 × 10⁻⁵ T.
B = {5.0e-5 T} [T]
eps = B*L*v [V]`},
'xb-induct-peak-emf-from-spin-rate': {a:`A generator’s peak emf is $eps_max = N*B*A*omega$. First change turns per second into angular speed: $omega = 2*pi*f$.
omega = 2*pi*f [rad/s]
eps_max = N*B*A*omega [V]`},
'xb-induct-neon-sign-transformer': {sym:{Vs:'V_s', Np:'N_p'}, a:`The turns ratio equals the voltage ratio: $N_s/N_p = V_s/V_p$, with $V_p$ = 120 V from the outlet. Solve for $N_s$.
V_p = {120 V} [V]
> N_s/N_p = V_s/V_p
N_s = Np*Vs/V_p [turns]`},
'xb-induct-sliding-rod-on-rails': {a:`The moving rod has a motional emf $eps = B*L*v$. Ohm’s law gives the current around the circuit: $I = eps/R$.
eps = B*L*v [V]
I = eps/R [A]`,
b:`The current in the rod feels a magnetic force $F = I*L*B$ that opposes the motion (Lenz’s law). To keep the speed constant you must push with an equal force.
F = I*L*B [N]`},
'xb-induct-energy-in-an-inductor': {a:`An inductor stores energy in its magnetic field: $U = 1/2*L*I^2$. Change mH to H first.
L_H~L = L*{1e-3 H/1 mH} [H]
U = 1/2*L_H*I^2 [J]`},
'xb-induct-peak-voltage-of-a-wall-outlet': {sym:{V:'V_rms'}, a:`For a sine-wave voltage, the rms value is the peak divided by √2: $V_rms = V_max/sqrt(2)$. So the peak is the rms value times √2.
> V_rms = V_max/sqrt(2)
V_max = V*sqrt(2) [V]`},
'xb-induct-current-in-a-heater-on-ac': {a:`Average power uses rms values: $P = I_rms*V_rms$. Solve for the current: $I_rms = P/V_rms$.
V_rms = {120 V} [V]
I_rms = P/V_rms [A]`,
b:`For a sine wave, the peak is the rms value times √2.
I_max = I_rms*sqrt(2) [A]`},
});
