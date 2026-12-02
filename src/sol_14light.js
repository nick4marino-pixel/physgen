/* Light & Mirrors: the speed of light, plane and curved mirrors, intensity, polarization */
SOL({
'tb-light-1': {a:`Light travels at c, and for any wave $c = f*lam$, so $f = c/lam$. Change nanometers to meters first (1 nm = $10^-9$ m).
lam_m~lam = lam*{1e-9 m/1 nm} [m]
f = c/lam_m [Hz]`},
'tb-light-2': {sym:{d:'d_o'}, a:`Mirror equation: $1/f = 1/d_o + 1/d_i$, with f positive for a concave mirror. Solve for $1/d_i$, then flip it to get $d_i$.
> 1/f = 1/d_o + 1/d_i
d_i = 1/(1/f - 1/d) [cm]`,
b:`Magnification: $M = -d_i/d_o$. A negative M means the image is upside down (inverted); its size compared with the object is $abs(M)$.
M = -d_i/d []`},
'tb-light-3': {a:`Time = distance ÷ speed. Change millions of kilometers to meters first: 1 million km = $10^6$ km = $10^9$ m.
d_m~d = d*{1e9 m/1 million km} [m]
t = d_m/c [s]`,
b:`There are 60 seconds in a minute.
t_min~t = t*{1 min/60 s} [min]`},
'tb-light-8': {a:`Mirror equation: $1/f = 1/d_o + 1/d_i$. A convex mirror’s focal length is negative. Solve for $1/d_i$, then flip it. A negative $d_i$ means the image is behind the mirror (virtual).
f_c~f = -f [cm|2]
> 1/f = 1/d_o + 1/d_i
d_i = 1/(1/f_c - 1/d_o) [cm]`,
b:`Magnification: $M = -d_i/d_o$. Positive and less than 1 means upright and smaller, which is why objects in the mirror look farther away than they are.
M = -d_i/d_o []`},
'tb-light-9': {a:`Light from a small lamp spreads out over a sphere, so the intensity falls with the square of the distance: $I2 = I1*(r1/r2)^2$.
I2 = I1*(r1/r2)^2 [W/m²]`},
'tb-light-10': {a:`Malus’s law: a polarizing filter turned θ from the light’s polarization lets through $I = I0*cosd(th)^2$ of polarized light.
I = I0*cosd(th)^2 [W/m²]`},
'xb-light-laser-to-the-moon': {a:`The pulse travels to the Moon and back, a total distance of 2d, at the speed of light: $2*d = c*t$.
d = c*t/2 [m]`},
'xb-light-full-length-mirror': {a:`By the law of reflection, light from your feet reaches your eyes by bouncing off the mirror halfway between your eyes and your feet, and light from the top of your head bounces halfway between it and your eyes. So the mirror only needs to be half your height, at any distance.
L = h/2 [cm]`},
'xb-light-makeup-mirror': {sym:{d:'d_o'}, a:`Mirror equation, with f positive for a concave mirror: $1/f = 1/d_o + 1/d_i$. Your face is inside the focal point, so $d_i$ comes out negative: the image is behind the mirror (virtual).
> 1/f = 1/d_o + 1/d_i
d_i = 1/(1/f - 1/d) [cm]`,
b:`Magnification: $M = -d_i/d_o$. Positive means upright, and more than 1 means enlarged.
M = -d_i/d []`},
'xb-light-focus-of-a-satellite-dish': {a:`A curved mirror’s focal point is halfway between the mirror and its center of curvature: $f = R/2$. Signals from a far-away satellite all reflect through the focal point.
f = R/2 [cm]`},
'xb-light-rotating-a-mirror': {a:`Turning the mirror by θ turns its normal by θ. The angle of incidence changes by θ, and the angle of reflection changes by the same θ, so the reflected beam turns through 2θ.
phi = 2*th [°]`},
'xb-light-images-between-two-mirrors': {a:`Two mirrors at angle θ split the circle around their corner into $360/θ$ equal wedges. The candle sits in one wedge, and an image appears in each of the others.
N = {360 °}/th - 1 [images]`},
'xb-light-three-polarizers': {a:`The first polarizer lets through half of unpolarized light. Each later polarizer, turned θ from the one before it, lets through $cosd(th)^2$ of the light that reaches it (Malus’s law).
I_1 = I/2 [W/m²]
I_2 = I_1*cosd(th)^2 [W/m²]
I_3 = I_2*cosd(th)^2 [W/m²]`},
'xb-light-am-radio-wavelength': {a:`Radio waves travel at the speed of light, so $lam = c/f$. Change kHz to Hz first.
f_Hz~f = f*{1000 Hz/1 kHz} [Hz]
lam = c/f_Hz [m]`},
'gx-light-graph-bulb-power-from-intensity-data': {a:`A small bulb spreads its power over a sphere of area $4*pi*r^2$, so $I = (P/(4*pi))*(1/r^2)$. A graph of I against $1/r^2$ is a straight line through the origin with slope $P/(4*pi)$. Use two points far apart on your best-fit line.
k~"slope" = slope [W]`,
b:`The slope is $P/(4*pi)$, so the power is $4*pi$ times the slope.
P_b~P = 4*pi*k [W]`},
});
