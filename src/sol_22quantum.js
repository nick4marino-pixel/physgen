/* Modern Physics: photons, the photoelectric effect, atomic energy levels, matter waves */
SOL({
'tb-quantum-1': {a:`A photon’s energy is $E = h*f$, and $f = c/lam$, so $E = h*c/lam$. Change nanometers to meters first.
lam_m~lam = lam*{1e-9 m/1 nm} [m]
E = h_P*c/lam_m [J]`,
b:`To change joules to electron volts, divide by the energy of one electron volt, $1.60 × 10^-19$ J.
E_eV~E = E*{1 eV/1.60e-19 J} [eV]`},
'tb-quantum-2': {a:`Each photon gives all its energy to one electron. The electron uses the work function W to escape the metal and keeps the rest as kinetic energy: $KE_max = E - W$.
KE_max = E - W [eV]`},
'tb-quantum-3': {sym:{ni:'n_i'}, a:`The photon carries away the energy the electron loses. Find the energy of each level with $E_n = -13.6/n^2$ eV, then subtract: $E_photon = E_i - E_f$.
E_i = -13.6/ni^2 [eV]
E_f = -13.6/2^2 [eV]
E_photon = E_i - E_f [eV]`,
b:`A photon’s wavelength is $lam = h*c/E$. With hc = 1240 eV·nm and E in eV, the wavelength comes out in nanometers.
hc = {1240 eV·nm} [eV·nm]
lam = hc/E_photon [nm]`},
'tb-quantum-4': {a:`Every moving particle has a wavelength. The de Broglie wavelength is $lam = h/p = h/(m*v)$. Write the speed in m/s first.
v_ms~v = v*{1e6 m/s} [m/s]
lam = h_P/(m_e*v_ms) [m]`},
'tb-quantum-6': {a:`At the threshold frequency, a photon has just enough energy to free an electron: $h*f_0 = W$. Change the work function to joules, then $f_0 = W/h$.
W_J~W = W*{1.60e-19 J/1 eV} [J]
f_0 = W_J/h_P [Hz]`},
'tb-quantum-9': {a:`Each photon carries $E = h*c/lam$. The power is the energy given off each second, so the number of photons each second is the power divided by the energy of one photon. Change nanometers to meters and mW to W first.
lam_m~lam = lam*{1e-9 m/1 nm} [m]
E = h_P*c/lam_m [J]
P_W~P = P*{1e-3 W/1 mW} [W]
N = P_W/E [photons/s]`},
'tb-quantum-10': {sym:{K:'KE_max'}, a:`The stopping voltage does just enough work on each electron to take away its kinetic energy: $e*V_stop = KE_max$. Change the energy to joules, then divide by e.
> e*V_stop = KE_max
K_J~KE_max = K*{1.60e-19 J/1 eV} [J]
V_stop = K_J/q_e [V]`},
'xb-quantum-photon-energy-in-electron-volts': {a:`A photon’s energy is $E = h*f$. That gives joules; divide by $1.60 × 10^-19$ J for each electron volt.
f_Hz~f = f*{1e14 Hz} [Hz]
E = h_P*f_Hz [J]
E_eV~E = E*{1 eV/1.60e-19 J} [eV]`},
'xb-quantum-photons-from-a-radio-station': {a:`Each photon carries $E = h*f$. The power is the energy sent out each second, so the number of photons each second is the power divided by the energy of one photon. Change kW to W and MHz to Hz first.
f_Hz~f = f*{1e6 Hz/1 MHz} [Hz]
E = h_P*f_Hz [J]
P_W~P = P*{1e3 W/1 kW} [W]
N = P_W/E [photons/s]`},
'xb-quantum-threshold-wavelength': {a:`The longest wavelength that works has photons with just enough energy to free an electron: $h*c/lam = W$, so $lam = h*c/W$. With hc = 1240 eV·nm and W in eV, the answer comes out in nanometers.
hc = {1240 eV·nm} [eV·nm]
lam = hc/W [nm]`},
'xb-quantum-kinetic-energy-of-photoelectrons': {sym:{l:'lam'}, a:`First find the photon energy, $E = h*c/lam$ (with hc = 1240 eV·nm and λ in nm, E comes out in eV). The electron spends W escaping and keeps the rest: $KE_max = E - W$.
hc = {1240 eV·nm} [eV·nm]
E = hc/l [eV]
KE_max = E - W [eV]`},
'xb-quantum-x-ray-tube': {a:`Each electron gains $e*V$ of kinetic energy: an electron sent through 1 kV gains 1000 eV. The shortest wavelength comes from a photon that gets all of that energy: $lam = h*c/E$.
E = V*{1000 eV/1 kV} [eV]
hc = {1240 eV·nm} [eV·nm]
lam = hc/E [nm]`},
'xb-quantum-electron-gun-wavelength': {a:`The electric field does work $e*V$ on the electron, and it all becomes kinetic energy: $e*V = 1/2*m*v^2$. Solve for v.
KE = q_e*V [J]
> KE = 1/2*m*v^2
v = sqrt(2*KE/m_e) [m/s]`,
b:`The de Broglie wavelength is $lam = h/(m*v)$.
lam = h_P/(m_e*v) [m]`},
'xb-quantum-ionizing-hydrogen': {a:`Removing the electron means raising its energy from $E_n = -13.6/n^2$ eV up to 0, where it is free. The energy needed is the difference.
E_n = -13.6/n^2 [eV]
E_ion = 0 - E_n [eV]`},
'xb-quantum-temperature-of-a-star': {sym:{l:'lambda_max'}, a:`Wien’s law: $lambda_max*T = b$, where b = 2.90 × 10⁻³ m·K is the same for every star. Hotter stars peak at shorter wavelengths. Change nanometers to meters, then $T = b/lambda_max$.
b = {2.90e-3 m·K} [m·K]
lam_m~lambda_max = l*{1e-9 m/1 nm} [m]
T = b/lam_m [K]`},
'xb-quantum-momentum-of-a-photon': {sym:{l:'lam'}, a:`A photon has momentum even though it has no mass: $p = h/lam$. Change nanometers to meters first.
lam_m~lam = l*{1e-9 m/1 nm} [m]
p = h_P/lam_m [kg·m/s]`},
'draft-3.2.9-12.V-0': {a:`A photon’s energy is $E = h*f$. Write the frequency in hertz first.
f_Hz~f = f*{1e14 Hz} [Hz]
E = h_P*f_Hz [J]`},
});
