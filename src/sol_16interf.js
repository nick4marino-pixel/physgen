/* Interference & Diffraction: double slits, gratings, single slits, thin films, resolution, sound interference */
SOL({
'tb-interf-1': {a:`Neighboring bright fringes are where the path difference from the two slits grows by one more wavelength. For small angles, their spacing on the screen is $dy = lam*L/d$. Work in meters, then change to millimeters.
lam_m~lam = lam*{1e-9 m/1 nm} [m]
d_m~d = d*{1 m/1000 mm} [m]
dy = lam_m*L/d_m [m]
dy_mm~dy = dy*{1000 mm/1 m} [mm]`},
'tb-interf-2': {a:`The grating’s line spacing is $d = 1/N$. The first-order bright line is where light from neighboring lines differs in path by one wavelength: $d*sind(theta) = lam$. Work in meters.
d_mm~d = 1/N [mm]
d_m~d = d_mm*{1 m/1000 mm} [m]
lam_m~lam = lam*{1e-9 m/1 nm} [m]
th~theta = asind(lam_m/d_m) [°]`},
'tb-interf-6': {a:`For a single slit, the first dark band is where light from the top half of the slit cancels light from the bottom half: $a*sind(theta) = lam$. Work in meters.
lam_m~lam = lam*{1e-9 m/1 nm} [m]
a_m~a = a*{1e-6 m/1 μm} [m]
th~theta = asind(lam_m/a_m) [°]`},
'tb-interf-7': {a:`Light reflecting off the front of the film flips over (it reflects off a slower material); light reflecting off the back doesn’t. Because of that one flip, the two reflections reinforce when the extra round trip through the film, 2t, is half a wavelength in the film: $2*t = lambda_n/2$, so $t = lambda_n/4$, with $lambda_n = lam/n$.
n = {1.33} []
lam_n~lambda_n = lam/n [nm]
t = lam_n/4 [nm]`},
'xb-interf-wavelength-from-a-double-slit': {sym:{y:'dy'}, a:`Solve the fringe-spacing formula, $dy = lam*L/d$, for the wavelength: $lam = dy*d/L$. Work in meters, then change to nanometers.
y_m~dy = y*{1 m/1000 mm} [m]
d_m~d = d*{1 m/1000 mm} [m]
lam = y_m*d_m/L [m]
lam_nm~lam = lam*{1e9 nm/1 m} [nm]`},
'xb-interf-lines-on-a-grating-from-its-pattern': {sym:{l:'lam'}, a:`First order: $d*sind(theta) = lam$, so the line spacing is $d = lam/sind(theta)$. The number of lines per millimeter is 1 ÷ (the spacing in mm).
lam_m~lam = l*{1e-9 m/1 nm} [m]
d = lam_m/sind(th) [m]
d_mm~d = d*{1000 mm/1 m} [mm]
N = 1/d_mm [lines/mm]`},
'xb-interf-how-many-orders': {sym:{l:'lam'}, a:`Order m appears at $sind(theta) = m*lam/d$, and sin θ can’t be more than 1, so m can be at most $d/lam$. The highest order you can see is the whole number just below $d/lam$.
d_mm~d = 1/N [mm]
d_m~d = d_mm*{1 m/1000 mm} [m]
lam_m~lam = l*{1e-9 m/1 nm} [m]
r~"d/λ" = d_m/lam_m []
m = floor(r) []`},
'xb-interf-central-bright-band-from-a-slit': {sym:{l:'lam'}, a:`The first dark bands are at $sind(theta) = lam/a$ on each side of the center. For small angles each one is $y_1 = lam*L/a$ from the center, and the central bright band stretches from one to the other: twice that.
lam_m~lam = l*{1e-9 m/1 nm} [m]
a_m~a = a*{1 m/1000 mm} [m]
y_1 = lam_m*L/a_m [m]
w = 2*y_1 [m]
w_mm~w = w*{1000 mm/1 m} [mm]`},
'xb-interf-anti-glare-coating': {sym:{l:'lam'}, a:`Both reflections, at the front of the coating and at the glass behind it, flip the wave over, so the flips cancel out. The two reflections cancel each other when the extra round trip through the coating, 2t, is half a wavelength in the coating: $2*t = lambda_n/2$, so $t = lambda_n/4$, with $lambda_n = lam/n$.
lam_n~lambda_n = l/n [nm]
t = lam_n/4 [nm]`},
'xb-interf-cd-rainbow': {sym:{l:'lam'}, a:`The tracks act like the lines of a grating, with spacing d. First order: $d*sind(theta) = lam$. Work in meters.
lam_m~lam = l*{1e-9 m/1 nm} [m]
d_m~d = d*{1e-6 m/1 µm} [m]
th~theta = asind(lam_m/d_m) [°]`},
'xb-interf-seeing-two-headlights': {a:`Light spreads out (diffracts) as it passes through the round pupil, which blurs each point of light. Rayleigh’s criterion: two points can just be told apart when the angle between them is $theta_min = 1.22*lam/D$, in radians.
lam = {550e-9 m} [m]
D_m~D = D*{1 m/1000 mm} [m]
th_min~theta_min = 1.22*lam/D_m [rad]`,
b:`For small angles, angle (in radians) = separation ÷ distance: $theta = s/L$. So the farthest you can be is $L = s/theta_min$.
s = {1.5 m} [m]
L = s/th_min [m]`},
'xb-interf-dead-spot-between-speakers': {sym:{d:'dL'}, a:`The first quiet spot is where one path is half a wavelength longer than the other, so the waves arrive exactly out of step and cancel: $dL = lam/2$. Then $f = v/lam$.
v = {343 m/s} [m/s]
lam = 2*d [m]
f = v/lam [Hz]`},
});
