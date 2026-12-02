/* Waves: wave speed, frequency and period, pendulums and springs, strings and harmonics (and the sample lens problem) */
SOL({
'n-lens': {a:`Thin-lens equation: $1/f = 1/d_o + 1/d_i$. Solve for $1/d_i$, then flip it to get $d_i$.
> 1/f = 1/d_o + 1/d_i
d_i = 1/(1/f - 1/d_o) [cm]`,
b:`Magnification compares the image’s size to the object’s, and it equals the ratio of the distances: $abs(M) = d_i/d_o$.
M = d_i/d_o []`},
'tb-waves-1': {a:`Each second, f waves pass by, and each one is a wavelength long, so the wave travels $v = f*lam$ every second.
v = f*lam [m/s]`,
b:`The period is the time for one wave to pass: $T = 1/f$.
T = 1/f [s]`},
'tb-waves-2': {a:`For small swings, a simple pendulum’s period depends only on its length and g: $T = 2*pi*sqrt(L/g)$. The mass doesn’t matter.
T = 2*pi*sqrt(L/g) [s]`,
b:`Each complete swing takes one period, so the number of swings in one minute is 60 s ÷ T.
n = {60 s}/T [swings]`},
'tb-waves-3': {a:`A mass on a spring bounces with period $T = 2*pi*sqrt(m/k)$: a heavier mass is slower, a stiffer spring is faster.
T = 2*pi*sqrt(m/k) [s]`,
b:`Frequency is the number of bounces per second, the inverse of the period: $f = 1/T$.
f = 1/T [Hz]`},
'tb-waves-7': {a:`Radio waves travel at the speed of light, so $lam = c/f$. Change MHz to Hz first (1 MHz = $10^6$ Hz).
f_Hz~f = f*{1e6 Hz/1 MHz} [Hz]
lam = c/f_Hz [m]`},
'tb-waves-8': {a:`Frequency is the number of cycles per second: cycles ÷ time.
f = n/t [Hz]`,
b:`The period is the time for one cycle: time ÷ cycles. (It is also $1/f$.)
T = t/n [s]`},
'tb-waves-11': {sym:{d:'lam'}, a:`The distance between neighboring crests is one wavelength, and one wavelength passes the pier every period: $v = lam/T$.
v = d/T [m/s]`},
'tb-waves-12': {sym:{F:'F_T'}, a:`Waves move faster on a tighter, lighter string: $v = sqrt(F_T/mu)$, where μ is the mass per meter in kg/m. Change g/m to kg/m first.
mu_kg~mu = mu*{1 kg/1000 g} [kg/m]
v = sqrt(F/mu_kg) [m/s]`},
'tb-waves-13': {a:`A string fixed at both ends has a node at each end, so harmonic n fits exactly n half-wavelengths on the string: $L = n*lambda_n/2$. Then $f_n = v/lambda_n$.
lam_n~lambda_n = 2*L/n [m]
f_n = v/lam_n [Hz]`},
'xb-waves-stadium-wave': {a:`Speed = distance ÷ time. The wave travels around the stadium even though each fan only stands up and sits back down.
v = d/t [m/s]`},
'xb-waves-tsunami-speed': {a:`Use the formula the problem gives: $v = sqrt(g*d)$.
v = sqrt(g*d) [m/s]`,
b:`Change m/s to km/h: 3600 seconds in an hour and 1000 meters in a kilometer.
v_kmh~v = v*{3600 s/1 h}*{1 km/1000 m} [km/h]`},
'xb-waves-microwave-oven-wavelength': {a:`Microwaves travel at the speed of light, so $lam = c/f$. Change GHz to Hz first (1 GHz = $10^9$ Hz).
f_Hz~f = f*{1e9 Hz/1 GHz} [Hz]
lam = c/f_Hz [m]`},
'xb-waves-pendulum-for-a-chosen-period': {a:`Solve the pendulum formula, $T = 2*pi*sqrt(L/g)$, for L. Squaring both sides gives $T^2 = 4*pi^2*L/g$, so $L = g*T^2/(4*pi^2)$.
L = g*T^2/(4*pi^2) [m]`},
'xb-waves-pendulum-on-the-moon': {a:`Use the pendulum formula, $T = 2*pi*sqrt(L/g)$, with the Moon’s g.
g_M = {1.62 m/s²} [m/s²]
T_M~T = 2*pi*sqrt(L/g_M) [s]`,
b:`The same pendulum with Earth’s g. Stronger gravity makes it swing faster, so the period is shorter on Earth.
T_E~T = 2*pi*sqrt(L/g) [s]`},
'xb-waves-spring-constant-from-a-bounce': {a:`Solve the period of a mass on a spring, $T = 2*pi*sqrt(m/k)$, for k. Squaring both sides gives $T^2 = 4*pi^2*m/k$, so $k = 4*pi^2*m/T^2$.
k = 4*pi^2*m/T^2 [N/m]`},
'xb-waves-top-speed-on-a-spring': {a:`The mass moves fastest as it passes equilibrium, where all of the spring’s stored energy has become kinetic energy: $1/2*k*A^2 = 1/2*m*v_max^2$. So $v_max = A*sqrt(k/m)$. Change centimeters to meters first.
A_m~A = A*{1 m/100 cm} [m]
v_max = A_m*sqrt(k/m) [m/s]`},
'xb-waves-notes-on-a-guitar-string': {a:`Held at both ends, the string’s lowest note (the fundamental) fits half a wavelength on the string, so $lambda_1 = 2*L$. Then $f_1 = v/lambda_1$.
lam_1~lambda_1 = 2*L [m]
f_1 = v/lam_1 [Hz]`,
b:`Harmonic number n has n times the fundamental frequency: $f_n = n*f_1$.
f_n = n*f_1 [Hz]`},
'xb-waves-hummingbird-wings': {a:`The period is the time for one wingbeat, the inverse of the frequency: $T = 1/f$.
T = 1/f [s]`},
'xb-waves-how-far-away-was-the-earthquake': {a:`Both kinds of waves travel the same distance d, but the slower S waves take longer, and the difference is the delay: $d/v_s - d/v_p = dt$. Factor out d and solve.
> d/v_s - d/v_p = dt
d = dt/(1/vs - 1/vp) [km]`},
'gx-waves-graph-finding-g-with-a-pendulum': {a:`Squaring the pendulum formula gives $T^2 = (4*pi^2/g)*L$, so a graph of T² against L is a straight line through the origin with slope $4*pi^2/g$. Use two points far apart on your best-fit line, not two data points.
k~"slope" = slope [s²/m]`,
b:`The slope is $4*pi^2/g$, so $g = 4*pi^2/slope$.
g_p~g = 4*pi^2/k [m/s²]`},
'gx-waves-graph-wave-speed-on-a-string': {a:`Since $v = f*lam$, the wavelength is $lam = v*(1/f)$: a graph of wavelength against 1/f is a straight line through the origin whose slope is the wave speed. Use two points far apart on your best-fit line.
v_g~v = slope [m/s]`},
'draft-3.2.9-12.T-0': {a:`Each second, f waves pass, each one a wavelength long: $v = f*lam$.
v = f*lam [m/s]`,
b:`The speed stays the same, so if the frequency doubles, each wave has to be half as long: $lambda_2 = v/f_2$.
f_2 = 2*f [Hz]
lam_2~lambda_2 = v/f_2 [m]`},
'draft-3.2.9-12.T-1': {a:`The frequency is set by the source, so it is the same in air and in water. Only the speed changes, and $lam = v/f$.
v_w = {1480 m/s} [m/s]
lam_w~lambda_w = v_w/f [m]`,
b:`Same frequency, but sound is much slower in air, so its wavelength is shorter.
v_a = {343 m/s} [m/s]
lam_a~lambda_a = v_a/f [m]`},
});
