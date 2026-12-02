/* Refraction & Lenses: index of refraction, Snell's law, total internal reflection, thin lenses, optical instruments */
SOL({
'tb-refr-1': {sym:{th:'theta_1', n:'n_2'}, a:`Snell’s law: $n_1*sind(theta_1) = n_2*sind(theta_2)$, with n = 1.00 for air. Light slows down as it enters the glass, so it bends toward the normal.
> n_1*sind(theta_1) = n_2*sind(theta_2)
th_2~theta_2 = asind(sind(th)/n) [°]`,
b:`The index of refraction tells how many times slower light travels in the material: $n = c/v$, so $v = c/n$.
v = c/n [m/s]`},
'tb-refr-2': {sym:{d:'d_o'}, a:`Thin-lens equation: $1/f = 1/d_o + 1/d_i$, with f positive for a converging lens. Solve for $1/d_i$, then flip it.
> 1/f = 1/d_o + 1/d_i
d_i = 1/(1/f - 1/d) [cm]`,
b:`Magnification: $M = -d_i/d_o$. Negative means the image is upside down (inverted).
M = -d_i/d []`},
'tb-refr-3': {a:`At the critical angle, the refracted ray just skims along the surface, at 90° in the air: $n*sind(theta_c) = 1.00*sind(90°)$. So $sind(theta_c) = 1/n$. Past this angle, all of the light reflects back inside.
th_c~theta_c = asind(1/n) [°]`},
'tb-refr-6': {sym:{th:'theta_1'}, a:`Snell’s law: $n_1*sind(theta_1) = n_2*sind(theta_2)$, with n = 1.00 for air. Light slows down in water, so it bends toward the normal.
n_2 = {1.33} []
> n_1*sind(theta_1) = n_2*sind(theta_2)
th_2~theta_2 = asind(sind(th)/n_2) [°]`},
'tb-refr-7': {a:`Thin-lens equation: $1/f = 1/d_o + 1/d_i$. The stamp is inside the focal length, so $d_i$ comes out negative: the image is on the same side as the stamp (virtual).
> 1/f = 1/d_o + 1/d_i
d_i = 1/(1/f - 1/d_o) [cm]`,
b:`Magnification: $M = -d_i/d_o$. Positive means upright, and more than 1 means enlarged.
M = -d_i/d_o []`},
'tb-refr-10': {a:`Light from the coin bends away from the normal as it leaves the water, so the coin looks closer than it is. Looking straight down, apparent depth = real depth ÷ n.
n = {1.33} []
d_app = d/n [m]`},
'tb-refr-11': {a:`The index of refraction is how many times slower light is in the material: $n = c/v$.
v_ms~v = v*{1e8 m/s} [m/s]
n = c/v_ms []`},
'tb-refr-12': {a:`Lens power in diopters is $P = 1/f$ with f in meters. Change centimeters to meters first.
f_m~f = f*{1 m/100 cm} [m]
P = 1/f_m [D]`},
'tb-refr-13': {sym:{th:'theta_1'}, a:`Snell’s law: $n_1*sind(theta_1) = n_2*sind(theta_2)$. Light speeds up going from glass into water, so it bends away from the normal.
n_1 = {1.50} []
n_2 = {1.33} []
> n_1*sind(theta_1) = n_2*sind(theta_2)
th_2~theta_2 = asind(n_1*sind(th)/n_2) [°]`},
'tb-refr-14': {a:`Thin-lens equation: $1/f = 1/d_o + 1/d_i$, with a negative focal length for a diverging lens. Solve for $1/d_i$, then flip it. A negative $d_i$ means the image is on the same side as the object (virtual).
f_d~f = -f [cm|2]
> 1/f = 1/d_o + 1/d_i
d_i = 1/(1/f_d - 1/d_o) [cm]`,
b:`Magnification: $M = -d_i/d_o$. Positive and less than 1 means upright and smaller, as it always is for a diverging lens.
M = -d_i/d_o []`},
'xb-refr-light-entering-a-diamond': {sym:{th:'theta_1'}, a:`Snell’s law: $n_1*sind(theta_1) = n_2*sind(theta_2)$, with n = 1.00 for air. Diamond slows light a lot, so it bends sharply toward the normal.
n_2 = {2.42} []
> n_1*sind(theta_1) = n_2*sind(theta_2)
th_2~theta_2 = asind(sind(th)/n_2) [°]`},
'xb-refr-speed-of-light-in-a-material': {a:`The index of refraction tells how many times slower light travels in the material: $n = c/v$, so $v = c/n$.
v = c/n [m/s]`},
'xb-refr-why-diamonds-sparkle': {a:`At the critical angle, the refracted ray just skims along the surface, at 90° in the air: $n*sind(theta_c) = 1.00*sind(90°)$. So $sind(theta_c) = 1/n$.
th_c~theta_c = asind(1/n) [°]`},
'xb-refr-camera-focus': {a:`Thin-lens equation: $1/f = 1/d_o + 1/d_i$. Put the object distance in millimeters, the same unit as f, then solve for $d_i$.
d_o = d*{1000 mm/1 m} [mm]
d_i = 1/(1/f - 1/d_o) [mm]`},
'xb-refr-classroom-projector': {a:`The image forms on the screen, so $d_i$ is the screen distance. Put it in centimeters, the same unit as f, and solve the thin-lens equation for $d_o$.
d_i = D*{100 cm/1 m} [cm]
> 1/f = 1/d_o + 1/d_i
d_o = 1/(1/f - 1/d_i) [cm]`,
b:`Image size ÷ object size = $d_i/d_o$. (The image is also upside down, which is why slides go into a projector upside down.)
ratio~"image ÷ slide" = d_i/d_o [×]`},
'xb-refr-backyard-telescope': {a:`A telescope’s magnification is the ratio of the two focal lengths: $M = f_o/f_e$.
M = fo/fe [×]`,
b:`Light from a distant star focuses at the objective’s focal point, and the eyepiece’s focal point has to sit at that same spot. So the lenses are $f_o + f_e$ apart.
L = fo + fe [cm]`},
'xb-refr-reading-glasses': {a:`The glasses take a page at 25 cm and make an image of it at her near point, where she can see it clearly. That image is on the same side as the page (virtual), so $d_i = -d$. Use the thin-lens equation in meters: $P = 1/f = 1/d_o + 1/d_i$.
d_o = {0.25 m} [m]
d_i = -d*{1 m/100 cm} [m]
P = 1/d_o + 1/d_i [D]`},
'xb-refr-wavelength-inside-glass': {sym:{l:'lam'}, a:`In the glass the frequency stays the same, but the light slows down by the factor n, so the wavelength shrinks by the same factor: $lambda_n = lam/n$.
lam_n~lambda_n = l/n [nm]`},
'xb-refr-water-into-air-at-an-angle': {sym:{th:'theta_1'}, a:`Snell’s law: $n_1*sind(theta_1) = n_2*sind(theta_2)$, with n = 1.00 for air. Light speeds up as it leaves the water, so it bends away from the normal.
n_1 = {1.33} []
> n_1*sind(theta_1) = n_2*sind(theta_2)
th_2~theta_2 = asind(n_1*sind(th)) [°]`},
});
