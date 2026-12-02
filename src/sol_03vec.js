/* Vectors & Projectiles: adding vectors, components, relative velocity, projectile motion */
SOL({
'tb-proj-1': {a:`The east walk and the north walk are at right angles, so they are the two legs of a right triangle. The displacement runs straight from the start to the finish: it is the hypotenuse.
d = sqrt(a^2 + b^2) [m]`,
b:`In that triangle the north leg is opposite the angle and the east leg is beside it, so $tand(th) = b/a$.
th = atand(b/a) [°]`},
'tb-proj-2': {a:`The ball leaves the table moving only sideways, so its vertical motion starts from rest, exactly like a dropped ball: $h = 1/2*g*t^2$. Solve for t.
t = sqrt(2*h/g) [s]`,
b:`Nothing pushes the ball sideways while it flies, so it keeps its horizontal speed the whole time. Distance = speed × time in the air.
x = v*t [m]`},
'tb-proj-3': {a:`Only the vertical part of the launch velocity, $v_0y = v*sind(th)$, carries the ball upward. It rises until that part is used up: $0 = v_0y^2 - 2*g*h$.
v_0y = v*sind(th) [m/s]
h = v_0y^2/(2*g) [m]`,
b:`The ball takes $v_0y/g$ to reach the top and just as long to come back down. Meanwhile it moves sideways at a steady $v_x = v*cosd(th)$.
t = 2*v_0y/g [s]
v_x = v*cosd(th) [m/s]
R = v_x*t [m]`},
'tb-proj-4': {a:`The boat’s own velocity (straight across) and the current (downstream) are at right angles, so the velocity relative to the shore is the hypotenuse.
v = sqrt(vb^2 + vc^2) [m/s]`,
b:`Measured from straight across, the current is the side opposite the angle and the boat’s own velocity is the side beside it: $tand(th) = vc/vb$.
th = atand(vc/vb) [°]`},
'tb-proj-7': {a:`The package leaves the plane moving only sideways, so it falls just like a dropped object: $h = 1/2*g*t^2$. Solve for t.
t = sqrt(2*h/g) [s]`,
b:`The package keeps the plane’s horizontal speed while it falls, so distance = speed × time.
x = v*t [m]`},
'tb-proj-8': {a:`Split the launch velocity. The vertical part, $v_0y = v*sind(th)$, takes $v_0y/g$ to drop to zero at the top, and the fall back down takes just as long.
v_0y = v*sind(th) [m/s]
t = 2*v_0y/g [s]`,
b:`Sideways the ball moves at a steady $v_x = v*cosd(th)$ for the whole flight.
v_x = v*cosd(th) [m/s]
R = v_x*t [m]`,
c:`It rises until its vertical velocity is zero: $0 = v_0y^2 - 2*g*h$.
h = v_0y^2/(2*g) [m]`},
'tb-proj-9': {a:`The two pulls are at right angles, so the resultant is the hypotenuse of a right triangle with the two forces as legs.
F = sqrt(F1^2 + F2^2) [N]`,
b:`The north force is opposite the angle and the east force is beside it: $tand(th) = F2/F1$.
th = atand(F2/F1) [°]`},
'tb-proj-10': {a:`The plane’s own velocity (north) and the wind (east) are at right angles, so the ground velocity is the hypotenuse.
v = sqrt(vp^2 + vw^2) [km/h]`,
b:`Measured from north, the wind is opposite the angle and the plane’s own velocity is beside it: $tand(th) = vw/vp$.
th = atand(vw/vp) [°]`},
'tb-proj-13': {a:`Take up as positive. The ball lands h below where it started. First find its vertical velocity when it lands, from $v_y^2 = v_0y^2 + 2*g*h$; it is moving down then, so it is negative. Gravity changes the vertical velocity by g every second, so the time is the change divided by g.
v_0y = v*sind(th) [m/s]
v_y = -sqrt(v_0y^2 + 2*g*h) [m/s]
t = (v_0y - v_y)/g [s]`,
b:`Sideways the ball moves at a steady $v_x = v*cosd(th)$ for the whole flight.
v_x = v*cosd(th) [m/s]
x = v_x*t [m]`},
'tb-proj-14': {a:`The marble leaves the table moving only sideways, so the height alone sets the fall time: $h = 1/2*g*t^2$. In that time it covers x at a steady speed.
t = sqrt(2*h/g) [s]
v = x/t [m/s]`},
'tb-proj-15': {a:`The throw is horizontal, so the vertical motion starts from rest, like a drop: $v_y^2 = 2*g*h$.
v_y = sqrt(2*g*h) [m/s]`,
b:`At impact the velocity has a sideways part v (it never changed) and a downward part $v_y$, at right angles: $tand(th) = v_y/v$.
th = atand(v_y/v) [°]`},
'tb-proj-16': {a:`To the driver, the rain falls down at vr and also streams backward at vc, the car’s speed. Measured from vertical, the backward part is opposite the angle and the downward part is beside it.
th = atand(vc/vr) [°]`},
'tb-proj-17': {a:`Add the walks by components, with east as x and north as y. The first walk is all east. The second has an east part $b*cosd(th)$ and a north part $b*sind(th)$.
R_x = a + b*cosd(th) [km]
R_y = b*sind(th) [km]
R = sqrt(R_x^2 + R_y^2) [km]`,
b:`The direction is the angle φ above the east axis: $tand(phi) = R_y/R_x$.
phi = atand(R_y/R_x) [°]`},
'cw-p-maze-reg': {a:`Due south has no east–west part.
A_x = 0 [m]`,
b:`Due south points straight along the negative y-axis.
A_y = -A [m]`,
c:`“West of north” means: face north, then turn θ toward the west. The west part is opposite θ, so it uses sine, and west is negative.
B_x = -B*sind(th) [m]`,
d:`The north part is beside θ, so it uses cosine, and north is positive.
B_y = B*cosd(th) [m]`,
e:`Add the x parts and the y parts, then use the Pythagorean theorem.
R_x = A_x + B_x [m]
R_y = A_y + B_y [m]
R = sqrt(R_x^2 + R_y^2) [m]`},
'cw-p-maze-hon': {sym:{t1:'th1', t2:'th2'}, x:'For an angle measured from north, the east part of a walk is (length) × sin(angle) and the north part is (length) × cos(angle); west and south parts are negative. Add the components, then find the size with the Pythagorean theorem and the direction with the inverse tangent.', a:`“East of north” means: face north, then turn $th1$ toward the east. The east part is opposite the angle (sine) and is positive.
A_x = A*sind(t1) [m]`,
b:`The north part is beside the angle (cosine).
A_y = A*cosd(t1) [m]`,
c:`“West of north”: the west part is opposite $th2$ (sine), and west is negative.
B_x = -B*sind(t2) [m]`,
d:`The north part is beside $th2$ (cosine).
B_y = B*cosd(t2) [m]`,
e:`Add the x parts and the y parts, then use the Pythagorean theorem.
R_x = A_x + B_x [m]
R_y = A_y + B_y [m]
R = sqrt(R_x^2 + R_y^2) [m]`,
f:`$R_x$ is negative and $R_y$ is positive, so the resultant points west of north. Measured from north, the west part is opposite the angle and the north part is beside it.
phi = atand(abs(R_x)/R_y) [°]`},
'cw-p-drone': {a:`“North of west” means: face west, then turn θ toward the north. The west part is beside θ, so it uses cosine, and west is negative.
B_x = -B*cosd(th) [m]`,
b:`The north part is opposite θ, so it uses sine, and north is positive.
B_y = B*sind(th) [m]`,
c:`The first leg is all east, (A, 0), so it adds only to the x part. The y part comes from the second leg alone. Then use the Pythagorean theorem.
R_x = A + B_x [m]
R = sqrt(R_x^2 + B_y^2) [m]`},
'cw-p-hiker': {sym:{t1:'th1', t2:'th2'}, a:`Split each walk into parts: east is beside the angle (cosine), north is opposite it (sine). Add the matching parts, then use the Pythagorean theorem.
R_x = A*cosd(t1) + B*cosd(t2) [m]
R_y = A*sind(t1) + B*sind(t2) [m]
R = sqrt(R_x^2 + R_y^2) [m]`,
b:`The direction is the angle φ above the east axis: $tand(phi) = R_y/R_x$.
phi = atand(R_y/R_x) [°]`},
'cw-p-pumpkin': {a:`The kick is horizontal, so the pumpkin starts with no vertical speed and falls just like a dropped one: $h = 1/2*g*t^2$. Solve for t.
t = sqrt(2*h/g) [s]`,
b:`Sideways it keeps its kick speed the whole time, so distance = speed × time.
x = v*t [m]`},
'cw-p-boulder': {a:`The launch is horizontal, so vertically the boulder falls from rest: $h = 1/2*g*t^2$. Solve for t.
t = sqrt(2*h/g) [s]`,
b:`Sideways it keeps its launch speed the whole time.
x = v*t [m]`,
c:`Gravity adds g of downward speed every second. Up is positive, so the vertical velocity is negative.
v_y = -g*t [m/s]`},
'cw-p-spidey': {a:`He leaps horizontally, so vertically he falls from rest: $h = 1/2*g*t^2$. Solve for t.
t = sqrt(2*h/g) [s]`,
b:`Sideways he keeps his running speed the whole time.
x = v*t [m]`,
c:`Gravity adds g of downward speed every second. Up is positive, so the vertical velocity is negative.
v_y = -g*t [m/s]`},
'cw-p-train': {a:`He jumps horizontally, so vertically he falls from rest: $h = 1/2*g*t^2$. Solve for t.
t = sqrt(2*h/g) [s]`,
b:`Sideways he keeps his jump speed the whole time.
x = v*t [m]`,
c:`Gravity adds g of downward speed every second. Up is positive, so the vertical velocity is negative.
v_y = -g*t [m/s]`,
d:`His speed combines the sideways part v and the vertical part $v_y$, which are at right angles: use the Pythagorean theorem.
v_f = sqrt(v^2 + v_y^2) [m/s]`},
'cw-p-hawkeye': {sym:{yc:'y'}, a:`The arrow leaves horizontally, so it drops from rest vertically: $y = 1/2*g*t^2$. Change the drop to meters first, then solve for t.
y = yc*{1 m/100 cm} [m]
t = sqrt(2*y/g) [s]`,
b:`In that time the arrow covers the distance to the target at a steady speed.
v = d/t [m/s]`},
'cw-p-chunkin': {a:`The launch is horizontal, so the height alone sets the fall time: $h = 1/2*g*t^2$. Solve for t.
t = sqrt(2*h/g) [s]`,
b:`To reach the target, the pumpkin must cover d sideways in that time.
v = d/t [m/s]`},
'cw-p-drone-drop': {a:`The package keeps the drone’s sideways speed v and starts with no vertical speed. Its total speed is $sqrt(v^2 + v_y^2)$. For that to equal $2*v$, we need $v^2 + v_y^2 = 4*v^2$, so $v_y = sqrt(3)*v$. Gravity adds g of vertical speed every second.
v_y = sqrt(3)*v [m/s]
t = v_y/g [s]`,
b:`It fell from rest for that time: $d = 1/2*g*t^2$.
d = 1/2*g*t^2 [m]`},
'cw-p-falls': {a:`The water leaves the edge moving only sideways, so it falls from rest vertically: $h = 1/2*g*t^2$. Solve for t.
t = sqrt(2*h/g) [s]`,
b:`Sideways it keeps the river’s speed the whole way down.
x = v*t [m]`,
c:`At the bottom the water still moves sideways at v, and it has gained a downward speed $v_y = g*t$. Those are at right angles, so combine them with the Pythagorean theorem.
v_y = g*t [m/s]
v_f = sqrt(v^2 + v_y^2) [m/s]`},
'cw-p-monument': {a:`The throw is horizontal, so the height alone sets the time: $h = 1/2*g*t^2$. Sideways the ball keeps its throw speed.
t = sqrt(2*h/g) [s]
x = v*t [m]`,
b:`When caught, the ball moves sideways at v and downward at $v_y = g*t$. Combine the two parts with the Pythagorean theorem.
v_y = g*t [m/s]
v_f = sqrt(v^2 + v_y^2) [m/s]`,
c:`Below the horizontal, the downward part is opposite the angle and the sideways part is beside it: $tand(th) = v_y/v$.
th = atand(v_y/v) [°]`},
'wk-3-2a': {a:`The east part is the side beside the angle, so it uses cosine.
A_x = A*cosd(th) [m]`,
b:`The north part is the side opposite the angle, so it uses sine.
A_y = A*sind(th) [m]`},
'wk-3-3a': {a:`Change in velocity = final velocity − initial velocity. Taking away “east at v” is the same as adding “west at v”, so Δv has a north part v and a west part v. Those are at right angles.
dv = sqrt(v^2 + v^2) [m/s]`},
'wk-3-4a': {sym:{ax:'A_x', ay:'A_y', bx:'B_x', by:'B_y'}, a:`The two components are at right angles, so the magnitude is the hypotenuse.
A = sqrt(ax^2 + ay^2) [m]`,
b:`Add vectors by adding their matching components. Then find the magnitude with the Pythagorean theorem.
R_x = ax + bx [m]
R_y = ay + by [m]
R = sqrt(R_x^2 + R_y^2) [m]`},
'wk-3-5a': {a:`Average velocity = displacement ÷ time. The east and north moves are at right angles, so the displacement is the hypotenuse.
d = sqrt(dx^2 + dy^2) [m]
v_avg = d/t [m/s]`,
b:`The velocity points the same way as the displacement. The north part is opposite the angle and the east part is beside it.
th = atand(dy/dx) [°]`},
'wk-3-6a': {a:`Walking with the walkway, her velocity and the walkway’s point the same way, so they add. Call her speed relative to the ground $v_g$.
v_g = v + w [m/s]`,
b:`Walking against it, the two velocities point opposite ways, so they partly cancel.
v_g2~v_g = v - w [m/s]`},
'wk-3-6b': {a:`Watch from the truck’s point of view: the car creeps forward at the difference of their speeds, and it has to gain one truck length.
v_rel = v1 - v2 [m/s]
t = L/v_rel [s]`},
'wk-4-1a': {a:`With no friction the puck keeps both velocity components. Along x: position = velocity × time.
x = vx*t [m]`,
b:`Along y the same way, $y = vy*t$. The distance from the origin is the hypotenuse of x and y.
y = vy*t [m]
d = sqrt(x^2 + y^2) [m]`},
'wk-4-3a': {a:`Sideways the ball keeps its speed v. Downward it starts from rest and falls h, so $v_y^2 = 2*g*h$. The two parts are at right angles, so combine them with the Pythagorean theorem.
v_y = sqrt(2*g*h) [m/s]
v_f = sqrt(v^2 + v_y^2) [m/s]`},
'wk-4-4a': {a:`Sideways the ball moves at a steady $v_x = v*cosd(th)$, so time = horizontal distance ÷ $v_x$.
v_x = v*cosd(th) [m/s]
t = x/v_x [s]`,
b:`Vertically it starts 2.0 m above the floor moving up at $v_0y = v*sind(th)$, and gravity pulls it down: $y = y_0 + v_0y*t - 1/2*g*t^2$.
v_0y = v*sind(th) [m/s]
y = {2.0 m} + v_0y*t - 1/2*g*t^2 [m]`},
'wk-4-4b': {a:`On level ground the range is $R = v^2*sind(2*th)/g$. Solve for $sind(2*th)$ and undo the sine. The inverse sine gives the smaller of the two angles that work: the flatter shot.
th = 1/2*asind(g*R/v^2) [°]`},
'xb-proj-treasure-map': {a:`Take east as +x and north as +y. The east and west walks partly cancel. The north walk is the only y part.
R_x = a - c [m]
R = sqrt(R_x^2 + b^2) [m]`},
'xb-proj-flying-due-north-in-a-crosswind': {a:`To end up going due north, the plane must aim a little west, so that the west part of its own velocity cancels the wind: $v*sind(th) = w$.
th = asind(w/v) [°]`,
b:`What is left of the plane’s own velocity points north. The plane’s velocity is the hypotenuse and the wind is one leg, so the ground speed is the other leg.
v_g = sqrt(v^2 - w^2) [km/h]`},
'xb-proj-swimming-straight-across': {a:`To land straight across, she must aim upstream so that the upstream part of her swimming velocity cancels the current: $v*sind(th) = u$.
th = asind(u/v) [°]`,
b:`What is left of her velocity points straight across. Her swimming velocity is the hypotenuse and the current is one leg, so her speed across is the other leg.
v_across = sqrt(v^2 - u^2) [m/s]
t = W/v_across [s]`},
'xb-proj-long-jump': {a:`Treat the jumper as a projectile. The vertical part of the takeoff velocity sets the time in the air (up and back down), and the horizontal part sets how far the jumper goes in that time.
v_0y = v*sind(th) [m/s]
t = 2*v_0y/g [s]
v_x = v*cosd(th) [m/s]
R = v_x*t [m]`},
'xb-proj-thrown-downward-from-a-cliff': {a:`Take down as positive. The rock starts moving down at $v_0y = v*sind(th)$. Find its downward speed at the ground from $v_y^2 = v_0y^2 + 2*g*h$. Gravity adds g of downward speed each second, so the time is the gain in speed divided by g.
v_0y = v*sind(th) [m/s]
v_y = sqrt(v_0y^2 + 2*g*h) [m/s]
t = (v_y - v_0y)/g [s]`,
b:`Sideways the rock moves at a steady $v_x = v*cosd(th)$.
v_x = v*cosd(th) [m/s]
x = v_x*t [m]`},
'xb-proj-ball-hits-a-wall': {a:`The ball reaches the wall after $t = d/v$, because its sideways speed never changes. In that time it falls from rest vertically.
t = d/v [s]
dy = 1/2*g*t^2 [m]`},
'xb-proj-dart-below-the-bullseye': {a:`The dart leaves horizontally, so it drops from rest: $Δy = 1/2*g*t^2$. Change the drop to meters, find the flight time, and then the speed that covers d in that time.
dy = y*{1 m/100 cm} [m]
t = sqrt(2*dy/g) [s]
v = d/t [m/s]`},
'xb-proj-field-goal': {a:`First find when the ball reaches the posts, using its steady sideways speed. Then find its height at that moment: $y = v_0y*t - 1/2*g*t^2$.
v_x = v*cosd(th) [m/s]
t = x/v_x [s]
v_0y = v*sind(th) [m/s]
y = v_0y*t - 1/2*g*t^2 [m]`},
'xb-proj-speed-at-the-top-of-the-arc': {a:`At the very top the vertical velocity is zero for an instant. All that is left is the horizontal part, which never changes during the flight.
v_x = v*cosd(th) [m/s]`},
'xb-proj-distance-between-friends': {a:`Ana’s position and Ben’s position are at right angles from the entrance, so the distance between them is the hypotenuse.
d = sqrt(a^2 + b^2) [m]`},
});
