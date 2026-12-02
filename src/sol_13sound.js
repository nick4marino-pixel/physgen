/* Sound: echoes, wavelength, pipes and strings, beats, intensity and decibels, the Doppler effect */
SOL({
'tb-sound-1': {a:`The shout travels to the cliff and back, a total distance of 2d, in the echo time: $2*d = v*t$. So the cliff is half that distance away.
v = {343 m/s} [m/s]
d = v*t/2 [m]`},
'tb-sound-2': {a:`For any wave, $v = f*lam$, so $lam = v/f$.
v = {343 m/s} [m/s]
lam = v/f [m]`},
'tb-sound-3': {a:`A pipe open at both ends has an antinode (the air moves most) at each end, so its fundamental fits half a wavelength in the pipe: $lambda_1 = 2*L$. Then $f_1 = v/lambda_1$.
v = {343 m/s} [m/s]
lam_1~lambda_1 = 2*L [m]
f_1 = v/lam_1 [Hz]`,
b:`Closed at one end, the pipe has a node at the closed end (the air can’t move there) and an antinode at the open end, so its fundamental fits only a quarter wavelength: $lambda_1 = 4*L$. The same pipe plays an octave lower.
lam_c~lambda_1 = 4*L [m]
f_c~f_1 = v/lam_c [Hz]`},
'tb-sound-4': {a:`A string held at both ends has a node at each end, so its fundamental fits half a wavelength on the string: $lambda_1 = 2*L$. Then $f_1 = v/lambda_1$.
lam_1~lambda_1 = 2*L [m]
f_1 = v/lam_1 [Hz]`,
b:`The second harmonic fits a whole wavelength on the string, so its frequency is twice the fundamental: $f_2 = 2*f_1$.
f_2 = 2*f_1 [Hz]`},
'tb-sound-7': {a:`Light reaches you almost instantly, so the delay is the time the sound took to travel: $d = v*t$.
v = {343 m/s} [m/s]
d = v*t [m]`},
'tb-sound-8': {a:`Open at both ends, the pipe has an antinode at each end, so its fundamental fits half a wavelength: $lambda_1 = 2*L$. Then $f_1 = v/lambda_1$.
v = {343 m/s} [m/s]
lam_1~lambda_1 = 2*L [m]
f_1 = v/lam_1 [Hz]`,
b:`An open pipe plays every whole-number multiple of its fundamental. The second harmonic is twice the fundamental: $f_2 = 2*f_1$.
f_2 = 2*f_1 [Hz]`},
'tb-sound-9': {a:`Closed at one end, the pipe has a node at the closed end and an antinode at the open end, so its fundamental fits a quarter wavelength: $lambda_1 = 4*L$. Then $f_1 = v/lambda_1$.
v = {343 m/s} [m/s]
lam_1~lambda_1 = 4*L [m]
f_1 = v/lam_1 [Hz]`},
'tb-sound-10': {a:`Two close frequencies drift in and out of step, so the loudness rises and falls. The number of beats per second is the difference of the two frequencies.
f_beat = f2 - f1 [Hz]`},
'tb-sound-13': {a:`Sound travels faster in warmer air: about 331 m/s at 0 °C, plus 0.6 m/s for every degree Celsius.
v = {331 m/s} + {0.6 m/(s·°C)}*T [m/s]`},
'tb-sound-14': {a:`A small speaker spreads its sound over a sphere, so the intensity falls with the square of the distance: $I2/I1 = (r1/r2)^2$. Going k times as far divides the intensity by $k^2$.
r_2 = k*r1 [m|given]
I_2 = I1*(r1/r_2)^2 []`},
'tb-sound-15': {a:`In a tube closed at the bottom, the first resonance has a node at the closed end and an antinode at the top, so the air column is a quarter wavelength: $lam = 4*L$. Then $v = f*lam$. Change centimeters to meters first.
L_m~L = L*{1 m/100 cm} [m]
lam = 4*L_m [m]
v = f*lam [m/s]`},
'tb-sound-16': {a:`The decibel level compares the intensity to the threshold of hearing, $I_0 = 10^-12$ W/m²: $beta = 10*log(I/I_0)$. Each factor of 10 in intensity adds 10 dB.
I = 10^n [W/m²]
I_0 = {1e-12 W/m²} [W/m²]
beta = {10 dB}*log(I/I_0) [dB]`},
'xb-sound-bat-echolocation': {a:`The chirp travels to the insect and back, a total distance of 2d, in the echo time: $2*d = v*t$. Change milliseconds to seconds first.
t_s~t = t*{1 s/1000 ms} [s]
v = {343 m/s} [m/s]
d = v*t_s/2 [m]`},
'xb-sound-siren-coming-toward-you': {a:`The Doppler effect: a source moving toward you squeezes its sound waves closer together, so you hear a higher frequency: $f_o = f*v/(v - v_s)$, where v is the speed of sound and $v_s$ the source’s speed.
v = {343 m/s} [m/s]
f_o = f*v/(v - vs) [Hz]`},
'xb-sound-train-horn-moving-away': {a:`The Doppler effect: a source moving away from you stretches its sound waves apart, so you hear a lower frequency: $f_o = f*v/(v + v_s)$.
v = {343 m/s} [m/s]
f_o = f*v/(v + vs) [Hz]`},
'xb-sound-walking-away-to-make-it-quieter': {a:`Each 10 dB drop means the intensity is 10 times smaller, so a drop of ΔL decibels divides the intensity by $10^(dL/10)$. Intensity falls with the square of the distance, so the distance has to grow by the square root of that factor.
r2 = r1*sqrt(10^(dL/10)) [m]`},
'xb-sound-more-machines-more-decibels': {a:`Intensities add, so n identical mowers give n times the intensity of one. Multiplying the intensity by n adds $10*log(n)$ decibels.
L_n = L + {10 dB}*log(n) [dB]`},
'xb-sound-length-of-a-flute': {a:`Open at both ends, the flute’s lowest note fits half a wavelength in the air column: $L = lam/2$, with $lam = v/f$.
v = {343 m/s} [m/s]
lam = v/f [m]
L = lam/2 [m]`},
'xb-sound-blowing-across-a-bottle': {a:`Closed at one end, the air column’s lowest note fits a quarter wavelength: $lam = 4*L$. Then $f = v/lam$. Change centimeters to meters first.
L_m~L = L*{1 m/100 cm} [m]
lam = 4*L_m [m]
v = {343 m/s} [m/s]
f = v/lam [Hz]`},
'xb-sound-sonar-depth': {a:`The ping travels down to the sea floor and back up, a total distance of 2d: $2*d = v*t$.
v = {1500 m/s} [m/s]
d = v*t/2 [m]`},
'xb-sound-pressing-a-guitar-fret': {sym:{f:'f_1'}, a:`The wave speed on the string doesn’t change, and the fundamental’s wavelength is twice the vibrating length, so the frequency goes up as the length goes down: $f_1*L_1 = f_2*L_2$.
f_2 = f*L1/L2 [Hz]`},
'xb-sound-wavelength-of-a-sound': {a:`For any wave, $v = f*lam$, so $lam = v/f$.
v = {343 m/s} [m/s]
lam = v/f [m]`},
'xb-sound-hearing-the-start-gun-late': {a:`The sound of the gun takes time to reach the finish line, $t = d/v$. The watch starts that much late, so every recorded time is that much too short.
v = {343 m/s} [m/s]
t = d/v [s]`},
});
