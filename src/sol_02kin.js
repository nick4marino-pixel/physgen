/* Kinematics: motion in a straight line, free fall, motion graphs */
SOL({
's-brake': {a:`The car loses speed at a steady rate until it stops, so the time is the speed it must lose divided by how fast it loses it.
t = v0/a [s]`,
b:`With steady braking, the average speed is halfway between the starting speed and zero. Distance = average speed × time.
v_avg = v0/2 [m/s]
d = v_avg*t [m]`},
's-accel': {why:['Average acceleration = change in velocity ÷ time = (final − initial) ÷ time.', 'That adds the two velocities. Acceleration uses their difference.', 'That leaves out the starting velocity. Acceleration uses the change in velocity.', 'One of the choices is correct: (final − initial) ÷ time.']},
's-tf-free': {x:'True. Near Earth’s surface a falling object’s acceleration is g ≈ 9.8 m/s² downward, so its speed grows by about 9.8 m/s each second.'},
'n-vt-graph': {a:`Acceleration is the slope of a velocity–time graph: the rise (the change in velocity) over the run (the time).
a = v/t1 [m/s²]`,
b:`Displacement is the area under a velocity–time graph. Here it is a triangle (while she speeds up) plus a rectangle (while her velocity is constant).
A_1 = 1/2*t1*v [m]
A_2 = (t2 - t1)*v [m]
d = A_1 + A_2 [m]`},
'ms-vectors': {x:'A vector has a size and a direction: velocity, force and displacement. Mass, temperature and speed have only a size, so they are scalars.'},
'tb-kin1-1': {a:`Acceleration is the change in velocity divided by the time it took.
a = (v - v0)/t [m/s²]`,
b:`With steady acceleration, the average velocity is halfway between the starting and ending velocities. Distance = average velocity × time.
v_avg = (v0 + v)/2 [m/s]
d = v_avg*t [m]`},
'tb-kin1-2': {a:`The stone starts from rest and speeds up at g, so $h = 1/2*g*t^2$. Solve for t.
t = sqrt(2*h/g) [s]`,
b:`Use $v^2 = v_0^2 + 2*g*h$ with $v_0 = 0$, because it was dropped from rest.
v = sqrt(2*g*h) [m/s]`},
'tb-kin1-3': {a:`The car loses speed at a steady rate until it stops: time = speed to lose ÷ rate of slowing.
t = v/a [s]`,
b:`Use $v_f^2 = v^2 - 2*a*d$ with $v_f = 0$ at the stop, and solve for d.
d = v^2/(2*a) [m]`},
'tb-kin1-4': {a:`At the top the ball stops for an instant. Use $v_top^2 = v^2 - 2*g*h$ with $v_top = 0$ and solve for h.
h = v^2/(2*g) [m]`,
b:`On the way up the ball loses g of speed every second, so it reaches the top after $v/g$. The fall back down takes just as long.
t_up = v/g [s]
t = 2*t_up [s]`},
'tb-kin1-8': {a:`Average speed = distance ÷ time. Change kilometers to meters and minutes to seconds first.
d_m~d = d*{1000 m/1 km} [m]
t_s~t = t*{60 s/1 min} [s]
v_SI~v = d_m/t_s [m/s]`,
b:`Keep the distance in kilometers and change the time to hours.
t_h~t = t*{1 h/60 min} [h]
v_k~v = d/t_h [km/h]`},
'tb-kin1-9': {a:`Distance adds up every stretch walked, whatever the direction.
s~"distance" = a + b [m]`,
b:`Displacement only compares where the walk ends with where it started. Take east as positive: east is +, west is −.
dx = a - b [m]`,
c:`Average velocity = displacement ÷ time (not distance ÷ time).
v_avg = dx/t [m/s]`},
'tb-kin1-10': {a:`Starting from rest, the velocity grows by a each second: $v = a*t$.
v = a*t [m/s]`,
b:`From rest, $d = 1/2*a*t^2$.
d = 1/2*a*t^2 [m]`},
'tb-kin1-11': {a:`The runway must be long enough for the jet to reach takeoff speed. From rest, $v^2 = 2*a*d$, so solve for d.
d = v^2/(2*a) [m]`,
b:`From rest, the speed grows by a each second, so $t = v/a$.
t = v/a [s]`},
'tb-kin1-12': {a:`In free fall from rest, the speed grows by g every second: $v = g*t$.
v = g*t [m/s]`,
b:`From rest, $d = 1/2*g*t^2$.
d = 1/2*g*t^2 [m]`},
'tb-kin1-13': {a:`Until the brakes go on, the car keeps its full speed, so distance = speed × time.
d = v*r [m]`},
'tb-kin1-14': {a:`When the car leaves, the bus already has a head start of $vb*td$. The car closes that gap at the difference of their speeds, $vc - vb$.
d_0 = vb*td [m]
t = d_0/(vc - vb) [s]`,
b:`Where they meet = how far the car has driven: its speed × its driving time.
d = vc*t [m]`},
'tb-kin1-15': {a:`Acceleration = change in velocity ÷ time. The bike slows down while moving in the positive direction, so the acceleration comes out negative.
a = (v - v0)/t [m/s²]`},
'tb-kin1-21': {a:`Take down as positive. Gravity speeds the ball up on the way down: $v^2 = v0^2 + 2*g*h$.
v = sqrt(v0^2 + 2*g*h) [m/s]`},
'tb-kin1-22': {a:`Take up as positive. First find how fast the ball is moving when it lands: $v_f^2 = v0^2 + 2*g*h$. Its velocity changes from $+v0$ (up) to $-v_f$ (down), a change of $v0 + v_f$, and gravity changes it by g every second.
v_f = sqrt(v0^2 + 2*g*h) [m/s]
t = (v0 + v_f)/g [s]`},
'tb-kin1-23': {a:`Average speed = total distance ÷ total time, not the average of the two speeds: the driver spends more time at the slower speed. The answer doesn’t depend on the trip’s length, so pick an easy one: 60 km for each half.
t_1 = {60 km}/v1 [h]
t_2 = {60 km}/v2 [h]
v_avg = {120 km}/(t_1 + t_2) [km/h]`},
'tb-kin1-24': {a:`From rest, $d = 1/2*a*t^2$. Solve for a.
a = 2*d/t^2 [m/s²]`},
'tb-kin1-25': {a:`The cars close the gap between them at the sum of their speeds.
v_c = v1 + v2 [m/s]
t = d/v_c [s]`,
b:`The first car drives at $v1$ for that time.
d_1 = v1*t [m]`},
'cw-k-pace-graph': {a:`Velocity is the slope of a position–time graph: change in position ÷ change in time. The parent walks from 0 m to $x1$.
v_1 = x1/t1 [m/s]`,
b:`While the parent stands still, the position doesn’t change, so the graph is flat and its slope is zero.
v_2 = (x1 - x1)/t2 [m/s]`,
c:`On the way back the position drops from $x1$ to $x3$, so the slope is negative: the parent is walking west.
v_3 = (x3 - x1)/t3 [m/s]`,
d:`Displacement = final position − starting position. The parent started at 0 m.
dx = x3 - {0 m} [m]`,
e:`Distance adds every stretch walked: $x1$ out to the east, then from $x1$ back to $x3$.
s~"distance" = x1 + (x1 - x3) [m]`},
'cw-k-vt-graph': {a:`Acceleration is the slope of the velocity–time graph: the velocity rises from 0 to $v$ in $t1$.
a_1 = v/t1 [m/s²]`,
b:`While slowing, the velocity drops from $v$ to 0 in $t3$, so the slope is negative.
a_3 = ({0 m/s} - v)/t3 [m/s²]`,
c:`Displacement is the area under the graph: a triangle while it speeds up, a rectangle while it cruises, and a triangle while it slows down.
A_1 = 1/2*t1*v [m]
A_2 = t2*v [m]
A_3 = 1/2*t3*v [m]
d = A_1 + A_2 + A_3 [m]`},
'cw-k-signs': {x:'When velocity and acceleration point the same way, the speed grows. When they point opposite ways, the speed shrinks.'},
'cw-k-bridge-sign': {x:'Positions are measured from the origin. With up as positive, anything below the release point has a negative position.'},
'cw-k-cliff-ocean': {x:'Displacement compares only the start and the end. The rock ends far below where it started, so its displacement points down.'},
'cw-k-xt-curve': {x:'The slope of a position–time graph is the velocity. A curve that keeps getting steeper means the velocity keeps growing, so the object speeds up and its acceleration is positive.'},
'cw-k-flat': {x:'A flat position graph means the position isn’t changing: the object is at rest. A flat velocity graph means the velocity isn’t changing: constant velocity and zero acceleration.'},
'cw-k-subway': {a:`At constant speed, time = distance ÷ speed.
t = d/v [s]`},
'cw-k-moshpit': {a:`The fan speeds up steadily, starting at $vi$, so use $dx = vi*t + 1/2*a*t^2$.
dx = vi*t + 1/2*a*t^2 [m]`},
'cw-k-spike': {a:`Take down as positive. First find the ball’s speed at the floor with $v_f^2 = v0^2 + 2*g*h$. The speed grows by g each second, so the time is the speed gained ÷ g.
v_f = sqrt(v0^2 + 2*g*h) [m/s]
t = (v_f - v0)/g [s]`},
'cw-k-two-phase': {a:`At constant speed, displacement = velocity × time.
dx_1 = v*t1 [m]`,
b:`Now the fan speeds up, starting from $v$: $dx = v*t + 1/2*a*t^2$.
dx_2 = v*t2 + 1/2*a*t2^2 [m]`,
c:`Add the two pieces of the trip.
dx = dx_1 + dx_2 [m]`},
'cw-k-sprinter-two': {a:`From rest, $dx = 1/2*a*t^2$.
dx_1 = 1/2*a*t1^2 [m]`,
b:`Her top speed is what she reached while speeding up, $v = a*t1$. Then she runs at that speed.
v_top = a*t1 [m/s]
dx_2 = v_top*t2 [m]`,
c:`Add the two pieces of the run.
dx = dx_1 + dx_2 [m]`},
'cw-k-flash': {a:`The phone falls from rest, so $h = 1/2*g*t^2$. Barry has exactly that long.
t = sqrt(2*h/g) [s]`,
b:`Barry starts from rest and covers $d$ in the same time: $d = 1/2*a*t^2$, so $a = 2*d/t^2$.
a = 2*d/t^2 [m/s²]`,
c:`Starting from rest, his speed after time t is $v = a*t$.
v = a*t [m/s]`},
'cw-k-jump-spike': {a:`At the peak Hinata’s vertical velocity is zero: $0 = vj^2 - 2*g*h$, so $h = vj^2/(2*g)$.
h = vj^2/(2*g) [m]`,
b:`Take down as positive. The ball starts down at $vs$ from height h. Find its speed at the floor, then time = speed gained ÷ g.
v_f = sqrt(vs^2 + 2*g*h) [m/s]
t = (v_f - vs)/g [s]`},
'cw-k-cliff-stone': {a:`Above the cliff the stone rises until it stops: $dy = v0^2/(2*g)$. Add the cliff’s height.
dy = v0^2/(2*g) [m]
y_max = h + dy [m]`,
b:`Take up as positive. Its speed at the ground comes from $v_f^2 = v0^2 + 2*g*h$. The velocity changes from $+v0$ (up) to $-v_f$ (down), a change of $v0 + v_f$, at g per second.
v_f = sqrt(v0^2 + 2*g*h) [m/s]
t = (v0 + v_f)/g [s]`},
'cw-k-scooter': {a:`Acceleration is how much the velocity changes each second: $dv = a*dt$.
dv = a*{1.0 s} [m/s]`},
'cw-k-up-down': {a:`Without air resistance, the trip down is the mirror image of the trip up, so it takes the same time.
t_down = t [s]`,
b:`Total time in the air = time up + time down.
t_tot = t + t_down [s]`},
'cw-k-from-rest': {a:`From rest, $dx = 1/2*a*t^2$.
dx = 1/2*a*t^2 [m]`},
'cw-k-athlete': {a:`Average velocity = displacement ÷ time. During the sprint the displacement is $+d$.
v_1 = d/t1 [m/s]`,
b:`Walking back, the displacement is $-d$, the opposite direction from the sprint.
v_2 = -d/t2 [m/s]`,
c:`The athlete ends back at the starting line, so the total displacement is zero, and so is the average velocity.
dx = d - d [m]
v_avg = dx/(t1 + t2) [m/s]`,
d:`Average speed uses distance, not displacement: the athlete covered $d$ out and $d$ back.
s~"distance" = 2*d [m]
s_avg~"average speed" = s/(t1 + t2) [m/s]`},
'cw-k-kangaroo': {a:`Change kilometers to meters and hours to seconds.
v_SI~v = v*{1000 m/1 km}*{1 h/3600 s} [m/s]`,
b:`Change the time to seconds, then distance = speed × time.
t_s~t = tm*{60 s/1 min} [s]
d = v_SI*t_s [m]`,
c:`Change the distance to meters, then time = distance ÷ speed.
d_m~d = dk*{1000 m/1 km} [m]
t = d_m/v_SI [s]`},
'cw-k-wedding': {a:`Find how far you got in the first 15 min (0.25 h). The rest of the distance has to be covered in the last 0.25 h.
d_1 = v1*{0.25 h} [km]
d_2 = D - d_1 [km]
v_2 = d_2/{0.25 h} [km/h]`},
'cw-k-dog-owners': {a:`Don’t follow each lap. The owners close the gap at $2*vo$, so they meet after $t = s/(2*vo)$, and the dog runs at a constant speed that whole time.
t = s/(2*vo) [s]
d = vd*t [m]`},
'cw-k-avg-two-legs': {a:`Find the time for each leg (time = distance ÷ speed), then add them.
t_1 = d/v1 [s]
t_2 = d/v2 [s]
t = t_1 + t_2 [s]`,
b:`Average speed = total distance ÷ total time.
v_avg = 2*d/t [m/s]`},
'cw-k-toy-car': {a:`At constant velocity, position = starting position + velocity × time.
x = x0 + v*t [m]`},
'cw-k-cyclist': {a:`From rest, the speed grows by a each second: $v = a*t$.
v = a*t [m/s]`,
b:`From rest, $dx = 1/2*a*t^2$.
dx = 1/2*a*t^2 [m]`},
'cw-k-pursuit': {a:`When the second car starts, the first car is already $v1*td$ ahead, and the gap closes at $v2 - v1$. Add the waiting time, because the timer started when the first car passed.
d_0 = v1*td [m]
t_c~t_chase = d_0/(v2 - v1) [s]
t = td + t_c [s]`,
b:`They meet where the first car is at that time.
x = v1*t [m]`},
'cw-k-obstacle': {a:`During the reaction time the car keeps its full speed. Then it brakes to a stop: $0 = v^2 - 2*a*d_b$.
d_r = v*tr [m]
d_b = v^2/(2*a) [m]
d = d_r + d_b [m]`,
b:`The car has only $D - d_r$ of braking room before the obstacle. Use $v_f^2 = v^2 - 2*a*dx$ over that distance.
dx = D - d_r [m]
v_f = sqrt(v^2 - 2*a*dx) [m/s]`},
'cw-k-runner': {a:`She speeds up steadily over the last stretch: $v_f^2 = v^2 + 2*a*d$.
v_f = sqrt(v^2 + 2*a*d) [m/s]`,
b:`Her speed grows by a each second, so time = speed gained ÷ a.
t = (v_f - v)/a [s]`},
'cw-k-runner-total': {a:`She speeds up steadily over the last stretch: $v_f^2 = v^2 + 2*a*d$.
v_f = sqrt(v^2 + 2*a*d) [m/s]`,
b:`Add the time for the steady part (distance ÷ speed) to the time for the speeding-up part (speed gained ÷ a).
t_1 = ({100 m} - d)/v [s]
t_2 = (v_f - v)/a [s]
t = t_1 + t_2 [s]`},
'cw-k-phone-drop': {a:`From rest, $v^2 = 2*g*h$.
v = sqrt(2*g*h) [m/s]`,
b:`From rest, $dy = 1/2*g*t^2$, with t = 1.00 s.
dy = 1/2*g*{1.00 s}^2 [m]`},
'cw-k-phone-throw': {a:`The phone just stops at the top: $0 = v_0^2 - 2*g*h$, so $v_0 = sqrt(2*g*h)$.
v_0 = sqrt(2*g*h) [m/s]`,
b:`It loses g of speed every second until it stops.
t = v_0/g [s]`},
'cw-k-lemon': {a:`From rest, $h = 1/2*g*t^2$, so $t = sqrt(2*h/g)$.
t = sqrt(2*h/g) [s]`,
b:`From rest, $v^2 = 2*g*h$.
v = sqrt(2*g*h) [m/s]`},
'cw-k-seagull': {a:`Use $v^2 = v_0^2 + 2*g*h$ with $v_0 = 0$, because the clam starts from rest.
v = sqrt(2*g*h) [m/s]`},
'cw-k-trampoline': {a:`Going up, the performer loses g of speed every second until stopping at the top.
t = v0/g [s]`,
b:`At the top $v = 0$: $0 = v0^2 - 2*g*h$.
h = v0^2/(2*g) [m]`,
c:`The fall back down takes as long as the rise.
t_tot = 2*t [s]`},
'cw-k-lava': {a:`Take up as positive. Gravity changes the velocity by $-g$ every second: $v = v0 - g*t$.
v_1 = v0 - g*t1 [m/s]`,
b:`Same equation at a later time. The answer is negative because by then the lava is past its peak and falling.
t_2 = t1 + {2 s} [s]
v_2 = v0 - g*t_2 [m/s]`},
'cw-k-ruler': {a:`The ruler falls from rest during your reaction time: $dy = 1/2*g*t^2$. Change centimeters to meters first.
dy = dc*{1 m/100 cm} [m]
t = sqrt(2*dy/g) [s]`},
'cw-k-sandbag': {a:`The sandbag keeps the balloon’s upward velocity when it comes loose, so it rises a little more before falling: $dy = v0^2/(2*g)$.
dy = v0^2/(2*g) [m]
y_max = h + dy [m]`,
b:`Take up as positive. Its velocity changes from $+v0$ (up) to $-v_f$ (down) at the ground. Find $v_f$ with $v_f^2 = v0^2 + 2*g*h$. Time = change in velocity ÷ g.
v_f = sqrt(v0^2 + 2*g*h) [m/s]
t = (v0 + v_f)/g [s]`},
'cw-k-chestnuts': {a:`The first chestnut falls the whole height from rest, which takes $T = sqrt(2*H/g)$. By the time the second is thrown, the first has already fallen $d1$, which took $t_1 = sqrt(2*d1/g)$. The second has only the time left, $dt = T - t_1$, to fall H: $H = v_0*dt + 1/2*g*dt^2$.
T = sqrt(2*H/g) [s]
t_1 = sqrt(2*d1/g) [s]
dt = T - t_1 [s]
v_0 = (H - 1/2*g*dt^2)/dt [m/s]`},
'wk-2-1a': {a:`Each floor is 3.0 m apart. Distance adds the trip up ($b - a$ floors) and the trip down ($b - c$ floors).
s~"distance" = ((b - a) + (b - c))*{3.0 m} [m]`,
b:`Displacement only compares the end with the start: floor $c$ minus floor $a$, with up positive.
dy = (c - a)*{3.0 m} [m]`},
'wk-2-2a': {a:`Average velocity = change in position ÷ change in time.
v_avg = (x2 - x1)/(t2 - t1) [m/s]`},
'wk-2-3b': {a:`The instantaneous velocity is the slope of the tangent line: rise over run between two points on it.
v = (y2 - y1)/({6 s} - {2 s}) [m/s]`},
'wk-2-4a': {a:`Take right as positive. The velocity changes from $+v1$ to $-v2$. Its average acceleration is that change divided by the contact time.
dv = -v2 - v1 [m/s]
a = abs(dv)/t [m/s²]`},
'wk-2-5a': {a:`The car slows steadily: $v^2 = v0^2 - 2*a*d$.
v = sqrt(v0^2 - 2*a*d) [m/s]`},
'wk-2-5b': {a:`From rest, $v^2 = 2*a*d$, so $a = v^2/(2*d)$.
a = v^2/(2*d) [m/s²]`,
b:`With steady acceleration from rest, the average speed is half the final speed. Time = distance ÷ average speed.
v_avg = v/2 [m/s]
t = d/v_avg [s]`},
'wk-2-6a': {a:`During the reaction time the car keeps its full speed. Then it brakes to a stop: $0 = v^2 - 2*a*d_b$.
d_r = v*tr [m]
d_b = v^2/(2*a) [m]
d = d_r + d_b [m]`},
'wk-2-7a': {a:`The player spends half the hang time going up and half coming down. From the peak the player falls from rest for $T/2$: $h = 1/2*g*(T/2)^2$.
t_down = T/2 [s]
h = 1/2*g*t_down^2 [m]`},
'wk-2-7b': {a:`Take up as positive. Find the landing speed with $v_f^2 = v^2 + 2*g*h$. The velocity changes from $+v$ to $-v_f$, a change of $v + v_f$, at g per second.
v_f = sqrt(v^2 + 2*g*h) [m/s]
t = (v + v_f)/g [s]`,
b:`This is the landing speed found on the way to part (a): $v_f^2 = v^2 + 2*g*h$.
v_l~v_f = v_f [m/s]`},
'xb-kin1-speed-camera': {a:`Speed = distance ÷ time.
v = d/t [m/s]`,
b:`Change meters to kilometers and seconds to hours.
v_k~v = v*{1 km/1000 m}*{3600 s/1 h} [km/h]`},
'xb-kin1-bus-route-with-stops': {a:`Average speed = total distance ÷ total time, and the total time includes the time spent waiting at the stop.
d = d1 + d2 [km]
t = (t1 + w + t2)*{1 h/60 min} [h]
v_avg = d/t [km/h]`},
'xb-kin1-drag-race': {a:`From rest, $v^2 = 2*a*d$.
v = sqrt(2*a*d) [m/s]`,
b:`From rest, $d = 1/2*a*t^2$, so $t = sqrt(2*d/a)$.
t = sqrt(2*d/a) [s]`},
'xb-kin1-crash-in-g-s': {a:`The car stops within distance d: $0 = v^2 - 2*a*d$.
a = v^2/(2*d) [m/s²]`,
b:`Divide by g to compare it with the acceleration of gravity.
n = a/g [g]`},
'xb-kin1-cheetah-chases-a-gazelle': {a:`The cheetah closes the gap at the difference of their speeds.
v_c = v1 - v2 [m/s]
t = d/v_c [s]`,
b:`Distance = the cheetah’s speed × time.
d_c = v1*t [m]`},
'xb-kin1-ball-rolling-up-a-ramp': {a:`It slows to a stop: $0 = v^2 - 2*a*d$.
d = v^2/(2*a) [m]`,
b:`It loses a of speed every second until it stops.
t = v/a [s]`},
'xb-kin1-coin-down-a-well': {a:`The coin falls from rest for the whole time: $d = 1/2*g*t^2$.
d = 1/2*g*t^2 [m]`},
'xb-kin1-model-rocket': {a:`During the burn, the rocket speeds up from rest: $h = 1/2*a*t^2$.
h_1 = 1/2*a*t^2 [m]`,
b:`At burnout it is moving up at $v = a*t$. After that only gravity acts, so it coasts up until it stops: $dy = v^2/(2*g)$. Add the two heights.
v = a*t [m/s]
dy = v^2/(2*g) [m]
h = h_1 + dy [m]`},
'xb-kin1-distance-from-a-speeding-up-graph': {a:`The distance is the area under the velocity–time graph, a trapezoid. That is the average velocity × time.
v_avg = (v1 + v2)/2 [m/s]
d = v_avg*t [m]`},
'xb-kin1-parachute-opens': {a:`Use $v2^2 = v1^2 - 2*a*d$ and solve for the deceleration a.
a = (v1^2 - v2^2)/(2*d) [m/s²]`},
'xb-kin1-bowling-ball-to-the-pins': {a:`At a steady speed, time = distance ÷ speed.
t = {18.3 m}/v [s]`},
'xb-kin1-dropping-a-tool-on-mars': {a:`From rest, $h = 1/2*g*t^2$, so $t = sqrt(2*h/g)$, using Mars’s g.
t_M = sqrt(2*h/{3.71 m/s²}) [s]`,
b:`Same equation with Earth’s g. Earth’s stronger gravity makes the drop quicker.
t_E = sqrt(2*h/g) [s]`},
'xb-kin1-landing-on-an-aircraft-carrier': {a:`With steady braking the average speed is half the landing speed, so time = distance ÷ average speed.
v_avg = v/2 [m/s]
t = d/v_avg [s]`,
b:`It stops within distance d: $0 = v^2 - 2*a*d$.
a = v^2/(2*d) [m/s²]`},
'xb-kin1-elevator-speeding-up': {a:`From rest, $v = a*t$.
v = a*t [m/s]`,
b:`From rest, $d = 1/2*a*t^2$.
d = 1/2*a*t^2 [m]`},
'gx-kin1-graph-velocity-of-a-rolling-ball': {a:`On a position–time graph, the slope is the velocity. Use two points far apart on your best-fit line, not two data points.
v_g~v = slope [m/s]`,
b:`Your line is $x = v*t + x_0$, where $x_0$ is its intercept. Put in the time.
x = v_g*tp + intercept [m]`},
'gx-kin1-graph-acceleration-down-a-ramp': {a:`On a velocity–time graph, the slope is the acceleration. Use two points far apart on your best-fit line.
a_g~a = slope [m/s²]`,
b:`The velocity when the timer started (t = 0) is where the line crosses the velocity axis: its intercept.
v_i = intercept [m/s]`},
'gx-kin1-graph-distance-fallen-and-time-squared': {a:`A ball dropped from rest falls $d = 1/2*g*t^2$, so a graph of d against $t^2$ is a straight line through the origin with slope $1/2*g$. Use two points far apart on your line.
k~"slope" = slope [m/s²]`,
b:`The slope is $1/2*g$, so g is twice the slope.
g_x~g = 2*k [m/s²]`},
});
