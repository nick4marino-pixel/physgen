/* Forces & Dynamics: Newton's laws, friction, ramps, elevators, connected objects */
SOL({
'n-pulley-table': {a:`Treat the cart and the hanging mass as one system. Only the hanging mass’s weight drives it (the table has no friction, and the string’s pulls are inside the system), and it has to speed up both masses: $a = F_net/m_total$.
F_g = m2*g [N]
a = F_g/(m1 + m2) [m/s²]`,
b:`The string is the only horizontal force on the cart, so Newton’s second law for the cart alone gives the tension.
F_T = m1*a [N]`},
'tb-forces-1': {a:`On a level floor the normal force equals the weight. Kinetic friction is $mu*F_N$.
F_N = m*g [N]
f_k = mu*F_N [N]`,
b:`The net force is the pull minus friction. Then Newton’s second law: $a = F_net/m$.
F_net = F - f_k [N]
a = F_net/m [m/s²]`},
'tb-forces-2': {a:`Take up as positive. Two forces act on the student: the scale’s push up, $F_N$, and gravity down, $m*g$. The elevator accelerates up, so the net force points up: $F_N - m*g = m*a$.
F_N = m*(g + a) [N]`,
b:`At rest the acceleration is zero, so the scale only has to balance gravity.
F_N0~F_N = m*g [N]`},
'tb-forces-3': {a:`Only gravity’s part along the ramp, $m*g*sind(th)$, pulls the box down the ramp. The normal force is perpendicular to the ramp, so it doesn’t speed the box up or slow it down. Dividing by m, the mass cancels.
a = g*sind(th) [m/s²]`,
b:`Perpendicular to the ramp the box doesn’t accelerate, so the normal force balances gravity’s perpendicular part.
F_N = m*g*cosd(th) [N]`},
'tb-forces-4': {a:`Both pushes point the same way, so they add.
F_net = F1 + F2 [N]`,
b:`Newton’s second law: acceleration = net force ÷ mass.
a = F_net/m [m/s²]`},
'tb-forces-8': {a:`Weight is the force of gravity: $F_g = m*g$.
F_g = m*g [N]`,
b:`Mass is the same on the Moon. Only g changes.
F_gM~F_g = m*{1.6 m/s²} [N]`},
'tb-forces-9': {a:`On a level floor with no other vertical forces, the floor holds up the box’s whole weight.
F_N = m*g [N]`,
b:`Kinetic friction is the coefficient times the normal force.
f_k = mu*F_N [N]`},
'tb-forces-10': {a:`The sign is at rest, so the forces balance. Each cable pulls up and to the side, and the sideways parts cancel. The upward parts, $F_T*sind(th)$ from each cable, together hold up the weight: $2*F_T*sind(th) = m*g$.
F_T = m*g/(2*sind(th)) [N]`},
'tb-forces-11': {a:`Both blocks move together with one acceleration, so treat them as one object of mass $m1 + m2$.
a = F/(m1 + m2) [m/s²]`,
b:`Block B moves only because A pushes it, so that push is the whole net force on B.
F_AB = m2*a [N]`},
'tb-forces-12': {a:`The car loses all its speed in t seconds.
a = v/t [m/s²]`,
b:`Newton’s second law: the braking force is what gives the car that acceleration.
F = m*a [N]`},
'tb-forces-17': {a:`Constant speed means zero net force, so friction exactly balances your push: $f_k = F$. On a level floor $F_N = m*g$, and $f_k = mu_k*F_N$.
F_N = m*g [N]
mu_k = F/F_N []`},
'tb-forces-18': {a:`Treat both masses as one system. The heavier side’s weight beats the lighter side’s, so the net force is $(m2 - m1)*g$, and it has to accelerate both masses.
F_net = (m2 - m1)*g [N]
a = F_net/(m1 + m2) [m/s²]`,
b:`Look at the lighter mass alone. It accelerates upward, so the tension must be bigger than its weight: $F_T - m1*g = m1*a$.
F_T = m1*(g + a) [N]`},
'tb-forces-19': {a:`Vertically the sled doesn’t accelerate. The pull’s upward part, $F*sind(th)$, helps hold the sled up, so the snow pushes up less than the full weight: $F_N + F*sind(th) = m*g$.
F_N = m*g - F*sind(th) [N]`,
b:`Friction is $mu*F_N$. Along the snow, the forward part of the pull minus friction is the net force.
f_k = mu*F_N [N]
F_net = F*cosd(th) - f_k [N]
a = F_net/m [m/s²]`},
'tb-forces-20': {a:`The crate starts to slide when your push just reaches the greatest friction the floor can supply, $mu_s*F_N$. On a level floor $F_N = m*g$.
F_N = m*g [N]
F = mus*F_N [N]`},
'tb-forces-21': {a:`At rest, the spring’s upward pull balances the weight: $k*x = m*g$. Solve for x, then change meters to centimeters.
x = m*g/k [m]
x_cm~x = x*{100 cm/1 m} [cm]`},
'tb-forces-22': {a:`The book is at rest, so the table’s upward push balances both downward forces: the book’s weight and your push.
F_N = m*g + F [N]`},
'tb-forces-26': {why:['x = F/k, so the same pull stretches a spring more only when k gets smaller.', 'x = F/k, so the same pull stretches a spring less only when k gets larger.', 'Stretch depends on k: x = F/k.', 'Any pull stretches a spring some.']},
'cw-f-crate': {a:`Vertically nothing accelerates, so the floor’s push balances gravity.
F_N = m*g [N]`,
b:`With no friction, the worker’s push is the only horizontal force.
a = F/m [m/s²]`},
'cw-f-block-const': {a:`Constant velocity means zero net force, so friction exactly balances the pull.
f_k = F [N]`,
b:`$f_k = mu_k*F_N$, and on a level table $F_N = m*g$.
F_N = m*g [N]
mu_k = f_k/F_N []`},
'cw-f-cabinet': {a:`The greatest friction the carpet can supply is $mu_s*F_N$. On a level floor $F_N = m*g$.
F_N = m*g [N]
f_max = mus*F_N [N]`,
b:`Your push is less than that maximum, so the cabinet stays put. At rest the net force is zero, so static friction is only as big as your push.
f_s = F [N]`},
'cw-f-elev-up': {a:`Take up as positive. The elevator speeds up going up, so the acceleration points up: $F_N - m*g = m*a$.
F_N = m*(g + a) [N]`},
'cw-f-elev-down-slow': {a:`Moving down while slowing means the acceleration points opposite the motion: up. With up as positive, $F_N - m*g = m*a$, so the scale reads more than the passenger’s weight.
F_N = m*(g + a) [N]`},
'cw-f-curling': {a:`Once the stone is released, friction is the only horizontal force, so it alone causes the slowing.
f_k = m*a [N]`,
b:`$f_k = mu_k*F_N$ with $F_N = m*g$. (The mass cancels: $mu_k = a/g$.)
F_N = m*g [N]
mu_k = f_k/F_N []`},
'cw-f-suitcase': {a:`Vertically the suitcase doesn’t accelerate. The strap’s upward part, $F*sind(th)$, helps hold it up, so the floor pushes up less than the full weight.
F_N = m*g - F*sind(th) [N]`,
b:`It slides, so kinetic friction acts: $f_k = mu_k*F_N$. The forward part of the pull minus friction is the net force.
f_k = muk*F_N [N]
F_net = F*cosd(th) - f_k [N]
a = F_net/m [m/s²]`},
'cw-f-mop': {a:`Pushing down at an angle adds to what the floor must hold up: the weight plus the downward part of the push.
F_N = m*g + F*sind(th) [N]`,
b:`The greatest friction the floor can supply is $mu_s*F_N$.
f_max = mus*F_N [N]`,
c:`The bucket doesn’t move, so the net force is zero. Static friction only matches the horizontal part of the push, which is less than the maximum.
f_s = F*cosd(th) [N]`},
'cw-f-two-blocks': {a:`Treat both blocks and the rope as one system. The rope’s pulls on A and B are inside the system, so they cancel. The outside forces along the floor are the worker’s pull and friction on both blocks.
f_k = muk*(mA + mB)*g [N]
a = (F - f_k)/(mA + mB) [m/s²]`,
b:`Now look at block A alone. The rope pulls it forward and friction on A pulls back: $F_T - mu_k*mA*g = mA*a$.
F_T = mA*a + muk*mA*g [N]`},
'cw-f-book-wall': {a:`Your push has a part into the wall, $F*cosd(th)$, which the wall balances with its normal force, and a part up, $F*sind(th)$. The book is about to slip down, so static friction points up and is at its maximum, $mu_s*F_N$. Vertically: $F*sind(th) + mu_s*F_N = m*g$.
F_N = F*cosd(th) [N]
f_s = m*g - F*sind(th) [N]
mu_s = f_s/F_N []`},
'cw-f-two-blocks-angle': {a:`Nothing pulls block A up or down except gravity and the floor, so the floor holds up its whole weight.
F_NA = mA*g [N]`,
b:`Block B also gets the upward part of the pull, so the floor pushes up on it less.
F_NB = mB*g - F*sind(th) [N]`,
c:`Treat both blocks as one system. Friction acts on each block: $mu_k*(F_NA + F_NB)$ in all. The forward part of the pull minus all the friction accelerates both masses.
f_k = muk*(F_NA + F_NB) [N]
a = (F*cosd(th) - f_k)/(mA + mB) [m/s²]`,
d:`Look at block A alone. The rope pulls it forward and friction pulls it back: $F_T - mu_k*F_NA = mA*a$.
F_T = mA*a + muk*F_NA [N]`},
'cw-f-sled': {a:`Tilt your axes: x along the slope (downhill) and y perpendicular to it. Gravity’s part along the slope uses the sine of the hill’s angle.
F_x = m*g*sind(th) [N]`,
b:`Perpendicular to the slope nothing accelerates, so the normal force balances gravity’s perpendicular part.
F_N = m*g*cosd(th) [N]`,
c:`With no friction, gravity’s part along the slope is the whole net force.
a = F_x/m [m/s²]`},
'cw-f-sofa': {a:`Constant velocity means the forces along the ramp balance. The push up the ramp must match gravity’s part down the ramp, $m*g*sind(th)$, plus kinetic friction, which also points down the ramp because the sofa slides up.
F_N = m*g*cosd(th) [N]
f_k = muk*F_N [N]
F = m*g*sind(th) + f_k [N]`},
'cw-f-crate-ramp-a': {a:`Gravity’s part along the ramp uses the sine of the ramp’s angle.
F_x = m*g*sind(th) [N]`,
b:`Perpendicular to the ramp nothing accelerates, so the normal force balances gravity’s perpendicular part.
F_N = m*g*cosd(th) [N]`,
c:`Along the ramp (down is positive), gravity’s part pulls down and friction pulls up: $F_x - f_k = m*a$.
f_k = F_x - m*a [N]`,
d:`$f_k = mu_k*F_N$, so divide.
mu_k = f_k/F_N []`},
'cw-f-buckets': {a:`Treat both buckets as one system. The heavier bucket’s weight beats the lighter one’s, so the net force is $(m2 - m1)*g$, and it has to accelerate both.
F_net = (m2 - m1)*g [N]
a = F_net/(m1 + m2) [m/s²]`,
b:`Look at the lighter bucket alone. It accelerates upward, so the tension beats its weight: $F_T - m1*g = m1*a$.
F_T = m1*(g + a) [N]`},
'cw-f-table-hang': {a:`Treat both blocks as one system. B’s weight drives it and kinetic friction on A resists. Both masses accelerate together.
F_g = mB*g [N]
f_k = muk*mA*g [N]
a = (F_g - f_k)/(mA + mB) [m/s²]`,
b:`Look at B alone. It accelerates down, so its weight beats the tension: $mB*g - F_T = mB*a$.
F_T = mB*(g - a) [N]`},
'cw-f-crate-push-ramp': {a:`Tilt your axes along the ramp and into it. The horizontal push splits into a part up the ramp, $F*cosd(th)$, and a part into the ramp, $F*sind(th)$. Into the ramp nothing accelerates, so the normal force balances gravity’s part and the push’s part.
F_N = m*g*cosd(th) + F*sind(th) [N]`,
b:`Along the ramp, the push’s part points up. Gravity’s part and friction (the crate moves up) point down.
f_k = muk*F_N [N]
F_net = F*cosd(th) - m*g*sind(th) - f_k [N]
a = F_net/m [m/s²]`},
'cw-f-windshield': {sym:{Fn:'F_press', Fp:'F_swipe'}, a:`Your hand is under the glass. Perpendicular to the glass, your press pushes the hand in, while gravity’s perpendicular part, $m*g*cosd(th)$, pulls it away, so the glass pushes back with $F_N = F_press - m*g*cosd(th)$. Along the glass, your swipe and gravity’s part, $m*g*sind(th)$, both point down the slope, and static friction holds them back. About to slip means friction is at its maximum, $mu_s*F_N$.
F_N = Fn - m*g*cosd(th) [N]
f_s = Fp + m*g*sind(th) [N]
mu_s = f_s/F_N []`},
'cw-f-ramp-hang': {a:`Treat the two blocks as one system moving together: A down the ramp, B up. Gravity’s part along the ramp on A drives the motion. B’s weight and kinetic friction on A resist it.
F_x = mA*g*sind(th) [N]
f_k = muk*mA*g*cosd(th) [N]
a = (F_x - mB*g - f_k)/(mA + mB) [m/s²]`,
b:`Look at B alone. It accelerates upward, so the tension beats its weight: $F_T - mB*g = mB*a$.
F_T = mB*(g + a) [N]`},
'cw-f-wedge': {sym:{tA:'th_A', tB:'th_B'}, a:`Gravity’s part along a ramp is $m*g*sind(th)$.
F_A = mA*g*sind(tA) [N]`,
b:`The same for block B on its steeper side.
F_B = mB*g*sind(tB) [N]`,
c:`B’s pull wins, so B slides down and A slides up. Kinetic friction acts on both blocks against the motion, $mu_k*m*g*cosd(th)$ on each. Treat the blocks and string as one system.
f_k = 0.12*(mA*g*cosd(tA) + mB*g*cosd(tB)) [N]
a = (F_B - F_A - f_k)/(mA + mB) [m/s²]`,
d:`Look at A alone. It speeds up going up its ramp, so the tension must beat gravity’s part and friction: $F_T - F_A - mu_k*mA*g*cosd(th_A) = mA*a$.
F_T = F_A + 0.12*mA*g*cosd(tA) + mA*a [N]`},
'wk-5-3a': {a:`Newton’s second law, $F = m*a$, solved for the mass.
m = F/a [kg]`},
'wk-5-3b': {a:`First find his acceleration: he loses all his speed in t seconds. Then use Newton’s second law.
a = v/t [m/s²]
F = m*a [N]`},
'wk-5-4a': {a:`The astronaut’s push is the only force on the satellite.
a_2 = F/m2 [m/s²]`,
b:`By Newton’s third law the satellite pushes back on the astronaut just as hard, in the opposite direction.
a_1 = F/m1 [m/s²]`},
'wk-5-5a': {a:`Add the forces by components. East (x): $F1 + F2*cosd(th)$. North (y): $F2*sind(th)$. Then use the Pythagorean theorem.
F_x = F1 + F2*cosd(th) [N]
F_y = F2*sind(th) [N]
F_net = sqrt(F_x^2 + F_y^2) [N]`,
b:`Newton’s second law with the net force.
a = F_net/m [m/s²]`},
'wk-5-7a': {a:`Perpendicular to the ramp the box doesn’t accelerate, so the normal force balances gravity’s perpendicular part.
F_N = m*g*cosd(th) [N]`},
'wk-6-1a': {a:`Friction is the only horizontal force: $mu_k*m*g = m*a$, so $a = mu_k*g$ and the mass cancels. Then use $v_f^2 = v^2 - 2*a*d$ with $v_f = 0$.
a = mu*g [m/s²]
d = v^2/(2*a) [m]`},
'wk-6-1b': {sym:{mu:'mu_s'}, a:`As the board tilts, gravity’s part along it, $m*g*sind(th)$, grows and the greatest friction, $mu_s*m*g*cosd(th)$, shrinks. The book starts to slide when they are equal, which gives $tand(th) = mu_s$.
th = atand(mu) [°]`},
'wk-6-2a': {a:`Take up as positive. The tension pulls up, gravity pulls down, and the bucket accelerates up: $F_T - m*g = m*a$.
F_T = m*(g + a) [N]`},
'wk-6-3a': {a:`The lamp is at rest, so the forces balance. The horizontal cable can’t pull up, so the angled cable’s upward part holds the whole weight: $F_T1*sind(th) = m*g$.
F_T1 = m*g/sind(th) [N]`,
b:`Sideways, the horizontal cable balances the angled cable’s horizontal part.
F_T2 = F_T1*cosd(th) [N]`},
'xb-forces-tug-of-war': {a:`The two pulls point opposite ways, so the net force is their difference, and it accelerates the whole mass.
F_net = F1 - F2 [N]
a = F_net/m [m/s²]`},
'xb-forces-rocket-liftoff': {sym:{T:'F_thrust'}, a:`Take up as positive. The engines push up and gravity pulls down: $F_thrust - m*g = m*a$.
F_g = m*g [N]
a = (T - F_g)/m [m/s²]`},
'xb-forces-pulling-a-trailer': {a:`With no friction, the hitch’s pull is the only horizontal force on the trailer.
F = m*a [N]`},
'xb-forces-box-in-a-pickup-truck': {sym:{mu:'mu_s'}, a:`Static friction is the only horizontal force on the box, so it alone must give the box the truck’s acceleration: $f_s = m*a$. It can be at most $mu_s*m*g$, so the mass cancels.
a_max = mu*g [m/s²]`},
'xb-forces-air-drag-on-a-skydiver': {a:`Take down as positive. Gravity pulls down and drag pushes up: $m*g - F_D = m*a$.
F_D = m*(g - a) [N]`},
'xb-forces-sliding-down-at-constant-speed': {a:`Constant speed means the forces along the ramp balance: friction equals gravity’s part along the ramp, $mu_k*m*g*cosd(th) = m*g*sind(th)$. Everything but the angle cancels.
mu_k = tand(th) []`},
'xb-forces-pushing-a-box-up-a-ramp': {sym:{mu:'mu_k'}, a:`At constant speed the forces along the ramp balance. Your push must match gravity’s part down the ramp plus kinetic friction, which also points down the ramp because the box slides up.
F_N = m*g*cosd(th) [N]
f_k = mu*F_N [N]
F = m*g*sind(th) + f_k [N]`},
'xb-forces-elevator-cable-going-down': {a:`Take up as positive. Speeding up going down means the acceleration points down: $F_T - m*g = -m*a$.
F_T = m*(g - a) [N]`},
'xb-forces-spring-scale-in-an-elevator': {a:`Take up as positive. The spring pulls up and gravity pulls down, and the fish accelerates up with the elevator: $F_s - m*g = m*a$. Then Hooke’s law, $F_s = k*x$, gives the stretch.
F_s = m*(g + a) [N]
x = F_s/k [m]`},
'xb-forces-terminal-speed': {a:`At terminal speed the ball stops speeding up, so drag balances weight: $b*v = m*g$.
v_t = m*g/b [m/s]`},
'xb-forces-air-hockey-puck': {a:`The jets push at right angles, so the net force is the hypotenuse.
F_net = sqrt(Fx^2 + Fy^2) [N]`,
b:`The puck accelerates along the net force. The north push is opposite the angle and the east push is beside it.
th = atand(Fy/Fx) [°]`},
'xb-forces-finding-from-a-sliding-puck': {a:`First find how fast the puck slowed down, from $0 = v^2 - 2*a*d$. Friction is the only horizontal force: $mu_k*m*g = m*a$, so $mu_k = a/g$.
a = v^2/(2*d) [m/s²]
mu_k = a/g []`},
'hx-forces-bathroom-scale-in-an-elevator-both-directions': {a:`Take up as positive. The diagram has two forces: the scale’s push $F_N$ up and gravity $m*g$ down. Accelerating up: $F_N - m*g = m*a$.
F_N1~F_N = m*(g + a1) [N]`,
b:`Accelerating down, the acceleration is negative: $F_N - m*g = -m*a$.
F_N2~F_N = m*(g - a2) [N]`},
'hx-forces-crate-pulled-by-a-slanted-rope-on-a-frictionless': {a:`Newton’s second law along the floor, $F_net = m*a$, solved for the mass.
m = F/a [kg]`,
b:`The floor has no friction, so the rope’s horizontal part is the whole horizontal net force: $F_A*cosd(th) = F_net$.
F_A = F/cosd(th) [N]`,
c:`The rope’s vertical part is opposite the angle, so it uses sine.
F_Ay = F_A*sind(th) [N]`,
d:`Vertically the crate doesn’t accelerate: $F_N + F_Ay - m*g = 0$. The rope lifts a little, so the floor pushes up less than the weight.
F_N = m*g - F_Ay [N]`},
'hx-forces-crate-sliding-to-a-stop-on-a-rough-floor': {a:`Vertically nothing accelerates, so the floor’s push balances gravity.
F_N = m*g [N]`,
b:`Friction is the only horizontal force, so it alone causes the slowing.
f_k = m*a [N]`,
c:`$f_k = mu_k*F_N$, so divide.
mu_k = f_k/F_N []`},
'hx-forces-pushing-down-on-a-crate-that-will-not-budge': {a:`The push points below the horizontal. Its forward part is beside the angle, so it uses cosine.
F_x = F*cosd(th) [N]`,
b:`Its downward part is opposite the angle, so it uses sine.
F_y = F*sind(th) [N]`,
c:`Vertically the crate doesn’t accelerate, so the floor holds up the weight plus the downward part of the push.
F_N = m*g + F_y [N]`,
d:`The greatest friction the floor can supply is $mu_s*F_N$. It is bigger than the forward push $F_x$, so the crate stays put.
f_max = mus*F_N [N]`,
e:`The crate is at rest, so by Newton’s first law the net force is zero: static friction exactly matches the forward push. It is less than its maximum.
f_s = F_x [N]`},
'hx-forces-two-crates-tied-together-on-a-rough-floor': {a:`Treat both crates and the rope as one system. The rope’s pulls are inside the system, so they cancel. The outside forces along the floor are the worker’s pull and friction on both crates.
f_k = muk*(mA + mB)*g [N]
a = (F - f_k)/(mA + mB) [m/s²]`,
b:`Now look at block A alone. The rope pulls it forward and friction pulls it back: $F_T - mu_k*mA*g = mA*a$.
F_T = mA*a + muk*mA*g [N]`},
'hx-forces-elevator-cable-tension-start-to-stop': {a:`Take up as positive: $F_T - M*g = M*a$. Speeding up going up, the acceleration points up.
F_T1~F_T = M*(g + a1) [N]`,
b:`At constant speed the acceleration is zero, so the cable just balances the weight.
F_T2~F_T = M*g [N]`,
c:`Slowing down while going up, the acceleration points down.
F_T3~F_T = M*(g - a2) [N]`},
'hx-forces-what-the-elevator-scale-tells-you': {a:`Take up as positive. The scale reads the normal force: $F_N - m*g = m*a$, so $a = F_N/m - g$.
a_1 = R1/m - g [m/s²]`,
b:`The same law with the second reading. It is less than the weight, so the acceleration comes out negative (down).
a_2 = R2/m - g [m/s²]`,
c:`In free fall the student and the scale both accelerate at g, so the scale doesn’t need to push at all.
F_N = 0 [N]`},
'hx-forces-dragging-a-kayak-across-the-sand': {a:`Vertically the kayak doesn’t accelerate. The rope’s upward part, $F*sind(th)$, helps hold it up, so the sand pushes up less than the weight.
F_N = m*g - F*sind(th) [N]`,
b:`Kinetic friction is the coefficient times the normal force.
f_k = muk*F_N [N]`,
c:`Horizontally, the forward part of the pull minus friction is the net force.
a = (F*cosd(th) - f_k)/m [m/s²]`,
d:`Pulling horizontally, all of the tension pulls forward, but now the sand holds up the full weight, so friction is bigger: $mu_k*m*g$.
f_k2~f_k = muk*m*g [N]
a_2~a = (F - f_k2)/m [m/s²]`},
'hx-forces-pushing-a-dresser-at-constant-velocity': {a:`Constant velocity, so the forces balance both ways. Vertically: $F_N = m*g + F*sind(th)$, because the push is partly downward. Horizontally: $F*cosd(th) = mu_k*F_N$. Put the first into the second and solve for F: $F = mu_k*m*g/(cosd(th) - mu_k*sind(th))$.
F = muk*m*g/(cosd(th) - muk*sind(th)) [N]`,
b:`Vertically: the floor holds up the weight plus the downward part of the push.
F_N = m*g + F*sind(th) [N]`,
c:`Pushing horizontally, nothing adds to the normal force, so $F_N = m*g$ and the push only has to match $mu_k*m*g$. Subtract that from your answer to (a).
F_h = muk*m*g [N]
dF = F - F_h [N]`},
'hx-forces-finding-k-from-a-steady-angled-pull': {a:`Vertically the bag doesn’t accelerate. The strap’s upward part helps hold it up, so the floor pushes up less than the weight.
F_N = m*g - F*sind(th) [N]`,
b:`Constant velocity, so friction balances the forward part of the pull.
f_k = F*cosd(th) [N]`,
c:`$f_k = mu_k*F_N$, so divide. (Using $F_N = m*g$ here is the common mistake.)
mu_k = f_k/F_N []`},
'hx-forces-pulling-a-wagon-at-a-steady-speed': {a:`Constant velocity, so the forces balance both ways. Vertically: $F_N = m*g - F*sind(th)$, because the handle pulls partly up. Horizontally: $F*cosd(th) = mu*F_N$. Put the first into the second and solve for F: $F = mu*m*g/(cosd(th) + mu*sind(th))$.
F = mu*m*g/(cosd(th) + mu*sind(th)) [N]`,
b:`Vertically: the handle’s upward part means the ground holds up less than the weight.
F_N = m*g - F*sind(th) [N]`,
c:`Pulling horizontally, the ground holds up the full weight, so the pull must match $mu*m*g$.
F_h = mu*m*g [N]`},
'hx-forces-box-resting-on-a-ramp': {a:`With axes along and into the ramp, gravity’s part along the ramp uses the sine of the angle.
F_x = m*g*sind(th) [N]`,
b:`Into the ramp nothing accelerates, so the normal force balances gravity’s perpendicular part.
F_N = m*g*cosd(th) [N]`,
c:`The greatest friction the ramp can supply is $mu_s*F_N$. It is more than $F_x$, so the box stays put.
f_max = mus*F_N [N]`,
d:`The box is at rest, so the forces along the ramp balance: friction matches gravity’s part along the ramp exactly.
f_s = F_x [N]`,
e:`It just begins to slip when gravity’s part along the ramp reaches the maximum friction: $m*g*sind(th) = mu_s*m*g*cosd(th)$, so $tand(th) = mu_s$. The mass doesn’t matter.
th_c = atand(mus) [°]`},
'hx-forces-toboggan-sliding-down-a-snowy-hill': {a:`Perpendicular to the hill nothing accelerates, so the normal force balances gravity’s perpendicular part.
F_N = m*g*cosd(th) [N]`,
b:`Kinetic friction is the coefficient times the normal force. It points up the hill.
f_k = muk*F_N [N]`,
c:`Along the hill, gravity’s part pulls down and friction pulls up: $m*g*sind(th) - f_k = m*a$.
a = (m*g*sind(th) - f_k)/m [m/s²]`,
d:`It starts from rest with steady acceleration, so $v^2 = 2*a*d$.
v = sqrt(2*a*d) [m/s]`},
'hx-forces-pushing-a-crate-up-a-loading-ramp': {a:`Perpendicular to the ramp nothing accelerates, so the normal force balances gravity’s perpendicular part.
F_N = m*g*cosd(th) [N]`,
b:`Kinetic friction is the coefficient times the normal force.
f_k = muk*F_N [N]`,
c:`At constant speed the push balances gravity’s part down the ramp and friction, which also points down the ramp because the crate moves up.
F = m*g*sind(th) + f_k [N]`,
d:`With no push, gravity’s part and friction both point down the ramp while the crate still slides up, so they add.
a = (m*g*sind(th) + f_k)/m [m/s²]`},
'hx-forces-two-boxes-pushed-side-by-side': {a:`Treat both boxes as one system. The outside forces along the floor are the push and friction on both boxes.
f_k = muk*(mA + mB)*g [N]
a = (F - f_k)/(mA + mB) [m/s²]`,
b:`Box B alone: A’s push moves it forward and friction holds it back: $F_AB - mu_k*mB*g = mB*a$.
F_AB = mB*a + muk*mB*g [N]`,
c:`The boxes have the same acceleration as before. Now B pushes A, so look at box A alone: $F_BA - mu_k*mA*g = mA*a$.
F_BA = mA*a + muk*mA*g [N]`},
'hx-forces-three-crates-in-a-row': {a:`All three crates move together, so treat them as one object. The ropes’ pulls are inside the system.
a = F/(m1 + m2 + m3) [m/s²]`,
b:`The rope between crates 1 and 2 is the only horizontal force on crate 1.
F_T1 = m1*a [N]`,
c:`The rope between crates 2 and 3 pulls crates 1 and 2 together. (On crate 2’s diagram, $F_T2$ pulls forward, $F_T1$ pulls back, and the difference is $m2*a$.)
F_T2 = (m1 + m2)*a [N]`},
'hx-forces-atwood-machine-released-from-rest': {a:`Treat both masses as one system. The heavier side’s weight beats the lighter side’s, so the net force is $(m1 - m2)*g$, and it has to accelerate both masses.
F_net = (m1 - m2)*g [N]
a = F_net/(m1 + m2) [m/s²]`,
b:`Look at the lighter mass alone. It accelerates up, so the tension beats its weight: $F_T - m2*g = m2*a$.
F_T = m2*(g + a) [N]`,
c:`From rest with steady acceleration, $h = 1/2*a*t^2$. Solve for t.
t = sqrt(2*h/a) [s]`,
d:`From rest, the speed grows by a every second.
v = a*t [m/s]`},
'hx-forces-crate-in-a-pickup-truck-bed': {a:`The crate moves with the truck, and static friction is the only horizontal force on it, so friction gives it the truck’s acceleration.
f_s = m*a [N]`,
b:`Friction can be at most $mu_s*m*g$, so $m*a_max = mu_s*m*g$ and the mass cancels.
a_max = mus*g [m/s²]`,
c:`From rest at steady acceleration, $v = a_max*t$.
t = v/a_max [s]`},
'hx-forces-stacked-blocks-pulled-together': {a:`Static friction from the bottom block is the only horizontal force on the top block, and it can be at most $mu_s*m1*g$. So the top block’s acceleration can be at most $mu_s*g$.
a_max = mus*g [m/s²]`,
b:`Moving together, both blocks share that acceleration, and the pull is the only horizontal force on the pair.
F_max = (m1 + m2)*a_max [N]`,
c:`This pull is below the maximum, so the blocks move together with $a = F/(m1 + m2)$. Friction is what accelerates the top block.
a = F/(m1 + m2) [m/s²]
f_s = m1*a [N]`},
'gx-forces-graph-stiffness-of-a-spring': {sym:{xs:'x'}, a:`Hooke’s law, $F = k*x$, says a graph of force against stretch is a straight line with slope k. Use two points far apart on your best-fit line, not two data points.
k_g~k = slope [N/m]`,
b:`Use Hooke’s law with your k.
F = k_g*xs [N]`},
'gx-forces-graph-mass-of-a-lab-cart': {sym:{ap:'a'}, a:`Newton’s second law, $F = m*a$, says a graph of force against acceleration is a straight line with slope m. Use two points far apart on your best-fit line.
m_g~m = slope [kg]`,
b:`Use Newton’s second law with your mass.
F = m_g*ap [N]`},
'draft-3.2.9-12.I-0': {a:`The push and friction point opposite ways, so the net force is their difference.
F_net = F - f [N]`,
b:`Newton’s second law: acceleration = net force ÷ mass.
a = F_net/m [m/s²]`},
});
