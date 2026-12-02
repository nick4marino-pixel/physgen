/* Special Relativity: time dilation, length contraction, the Lorentz factor, mass-energy, velocity addition */
SOL({
'tb-relat-1': {sym:{f:'v', t:'dt_0'}, a:`A moving clock runs slow. Earth measures a longer time than the clock on board: $dt = gamma*dt_0$, where $gamma = 1/sqrt(1 - v^2/c^2)$ and $dt_0$ is the time on the moving clock. The speed is given as a fraction of c, so v/c is just that number.
vc~"v/c" = f [|given]
gamma = 1/sqrt(1 - vc^2) []
dt = gamma*t [s]`},
'tb-relat-2': {sym:{f:'v', L:'L_0'}, a:`A moving object is shorter along its direction of motion: $L = L_0*sqrt(1 - v^2/c^2)$, where $L_0$ is its length at rest. The speed is given as a fraction of c, so v/c is just that number.
vc~"v/c" = f [|given]
L_E~L = L*sqrt(1 - vc^2) [m]`},
'tb-relat-4': {sym:{f:'v'}, a:`The Lorentz factor is $gamma = 1/sqrt(1 - v^2/c^2)$. The speed is given as a fraction of c, so v/c is just that number.
vc~"v/c" = f [|given]
gamma = 1/sqrt(1 - vc^2) []`},
'xb-relat-muons-reach-the-ground': {sym:{f:'v'}, a:`Seen from the ground, the muon’s clock runs slow, so its lifetime is stretched: $dt = gamma*dt_0$, with $gamma = 1/sqrt(1 - v^2/c^2)$ and $dt_0$ = 2.2 µs, its lifetime at rest.
vc~"v/c" = f [|given]
gamma = 1/sqrt(1 - vc^2) []
dt_0 = {2.2 µs} [µs]
dt = gamma*dt_0 [µs]`,
b:`Distance = speed × time, measured from the ground. Change the speed to m/s and the time to seconds. (Without time dilation, a muon would get only about 650 m.)
v_ms~v = vc*c [m/s]
t_s~dt = dt*{1e-6 s/1 µs} [s]
d = v_ms*t_s [m]`},
'xb-relat-rest-energy-of-an-electron': {a:`Even at rest, mass has energy: $E_0 = m*c^2$. That gives joules; divide by $1.60 × 10^-13$ J for each MeV.
E_J~E_0 = m_e*c^2 [J]
E_0 = E_J*{1 MeV/1.60e-13 J} [MeV]`},
'xb-relat-kinetic-energy-near-light-speed': {sym:{f:'v'}, a:`The total energy is $E = gamma*m*c^2$, and the rest energy is $m*c^2$. The kinetic energy is the difference: $KE = (gamma - 1)*m*c^2$. Here $m*c^2$ = 938 MeV. (Using $1/2*m*v^2$ would give far too little at this speed.)
vc~"v/c" = f [|given]
gamma = 1/sqrt(1 - vc^2) []
E_0 = {938 MeV} [MeV]
KE = (gamma - 1)*E_0 [MeV]`},
'xb-relat-adding-speeds-near-c': {a:`Near the speed of light, speeds don’t simply add. Earth sees the probe move at $w = (u + v)/(1 + u*v/c^2)$. Both speeds are given as fractions of c, so $u*v/c^2$ is just the product of the two fractions.
a~"u/c" = u [|given]
b~"v/c" = v [|given]
w = (u + v)/(1 + a*b) [c]`},
'xb-relat-twin-trip': {sym:{f:'v'}, a:`Earth sees the twin travel to the star and back, a distance of 2d, at speed v, so $t = 2*d/v$. Light travels 1 light-year per year, so c = 1 ly/year.
D = 2*d [ly]
vc~"v/c" = f [|given]
c_y~c = {1 ly/year} [ly/year]
v_y~v = vc*c_y [ly/year]
t = D/v_y [years]`,
b:`The traveling twin’s clock runs slow, so the twin ages less: $t_0 = t/gamma = t*sqrt(1 - v^2/c^2)$.
t_0 = t*sqrt(1 - vc^2) [years]`},
'xb-relat-speed-for-a-given-time-stretch': {sym:{g:'gamma'}, a:`Time on the moving clock runs slow by the Lorentz factor, so γ is the given stretch factor. Solve $gamma = 1/sqrt(1 - v^2/c^2)$ for v/c: square both sides and rearrange to get $v/c = sqrt(1 - 1/gamma^2)$.
> gamma = 1/sqrt(1 - v^2/c^2)
vc~"v/c" = sqrt(1 - 1/g^2) []`},
});
