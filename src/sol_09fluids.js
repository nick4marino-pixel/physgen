/* Fluids: pressure, depth, Pascal's principle, buoyancy, flow rate, Bernoulli */
SOL({
'tb-fluids-1': {a:`The water above the diver pushes down with its weight, so the pressure from the water grows with depth: $P = rho*g*h$. This is the gauge pressure, the pressure on top of the air’s.
rho = {1000 kg/m³} [kg/m³]
P_gauge = rho*g*h [Pa]`,
b:`The air also presses on the lake’s surface, and that pressure is passed down through the water. The absolute pressure is the air’s pressure plus the water’s.
P_atm = {101300 Pa} [Pa]
P_abs = P_atm + P_gauge [Pa]`},
'tb-fluids-2': {a:`Archimedes’ principle: the buoyant force equals the weight of the water the block pushes aside. Completely under water, the block pushes aside its own volume of water: $F_b = rho*V*g$.
rho = {1000 kg/m³} [kg/m³]
F_b = rho*V*g [N]`},
'tb-fluids-3': {a:`A floating block sinks until the water it pushes aside weighs as much as the block: $rho_w*V_sub*g = rho*V*g$. So the fraction under water is $V_sub/V = rho/rho_w$.
rho_w = {1000 kg/m³} [kg/m³]
pct~"% under water" = rho/rho_w*{100 %} [%]`},
'tb-fluids-4': {sym:{a1:'A_1', a2:'A_2'}, a:`Pascal’s principle: pressure in a closed fluid is the same everywhere (at the same height), so both pistons feel the same pressure. Find it from the small piston, then multiply by the large piston’s area.
P = F1/a1 [Pa]
F2 = P*a2 [N]`},
'tb-fluids-5': {a:`Water can’t pile up inside the pipe, so the same volume passes every point each second: $A1*v1 = A2*v2$. Where the pipe is narrower, the water moves faster.
v2 = v1*A1/A2 [m/s]`},
'tb-fluids-7': {a:`Pressure is force per area: $P = F/A$. The force on the floor is the box’s weight, and the area is the face it rests on.
F_g = m*g [N]
A = a*b [m²]
P = F_g/A [Pa]`},
'tb-fluids-9': {a:`The scale holds up whatever the water doesn’t. The water pushes up with the buoyant force, the weight of the water the rock pushes aside, so the scale reads the true weight minus the buoyant force. Change cm³ to m³ first.
F_g = m*g [N]
V = Vr*{1 m³/1e6 cm³} [m³]
rho_w = {1000 kg/m³} [kg/m³]
F_b = rho_w*V*g [N]
F_scale = F_g - F_b [N]`},
'tb-fluids-10': {a:`Under water the sample seems lighter by the buoyant force, $F_b = W - W_a$. The buoyant force is the weight of the water the sample pushes aside, $rho_w*V*g$, so it tells you the sample’s volume. Its mass comes from its weight in air. Then density = mass ÷ volume.
F_b = W - Wa [N]
rho_w = {1000 kg/m³} [kg/m³]
V = F_b/(rho_w*g) [m³]
m = W/g [kg]
rho = m/V [kg/m³]`},
'tb-fluids-11': {a:`The air pressure holds up the column of mercury, so the column’s pressure, $rho*g*h$, equals the air pressure. Solve for $h = P/(rho*g)$. Change kPa to Pa first, and meters to millimeters at the end.
P = Pk*{1000 Pa/1 kPa} [Pa]
rho_Hg = {13600 kg/m³} [kg/m³]
h = P/(rho_Hg*g) [m]
h_mm~h = h*{1000 mm/1 m} [mm]`},
'xb-fluids-submarine-at-depth': {a:`The total pressure is the air’s pressure on the ocean’s surface plus the pressure of the seawater above the hull, $rho*g*h$.
rho = {1025 kg/m³} [kg/m³]
P_w = rho*g*h [Pa]
P_atm = {1.01e5 Pa} [Pa]
P = P_atm + P_w [Pa]`},
'xb-fluids-force-on-an-aquarium-window': {a:`Water pressure grows steadily with depth, so the average pressure on the window is the pressure at its center: $P = rho*g*h$. Force = pressure × area.
rho = {1000 kg/m³} [kg/m³]
P = rho*g*h [Pa]
F = P*A [N]`},
'xb-fluids-iceberg': {sym:{r:'rho_sw'}, a:`A floating object sinks until the water it pushes aside weighs as much as the object: $rho_sw*V_sub*g = rho_ice*V*g$. So the fraction under water is $V_sub/V = rho_ice/rho_sw$.
rho_ice = {917 kg/m³} [kg/m³]
pct~"% under water" = rho_ice/r*{100 %} [%]`},
'xb-fluids-hot-air-balloon-lift': {sym:{rh:'rho_in'}, a:`The buoyant force is the weight of the outside air the balloon pushes aside, $rho_out*V*g$. The hot air inside weighs $rho_in*V*g$. What’s left over holds up the balloon, basket and riders: $m*g = (rho_out - rho_in)*V*g$. The g cancels.
rho_out = {1.20 kg/m³} [kg/m³]
m = (rho_out - rh)*V [kg]`},
'xb-fluids-blood-pressure-head-to-foot': {a:`Like water in a pool, blood’s pressure grows with depth below the heart: $dP = rho*g*h$.
rho = {1060 kg/m³} [kg/m³]
dP = rho*g*h [Pa]`},
'xb-fluids-garden-hose-nozzle': {sym:{v:'v_1'}, a:`The same volume of water passes each point every second: $A1*v1 = A2*v2$. A circle’s area is proportional to the square of its diameter, so $v2 = v1*(d1/d2)^2$.
v2 = v*(d1/d2)^2 [m/s]`},
'xb-fluids-filling-a-pool': {a:`The flow rate is the volume of water leaving the hose each second: $Q = A*v$, where A is the area of the hose’s opening. Time = volume to fill ÷ flow rate.
d_m~d = d*{1 m/100 cm} [m]
r = d_m/2 [m]
A = pi*r^2 [m²]
Q = A*v [m³/s]
t = V/Q [s]
t_h~t = t*{1 h/3600 s} [h]`},
'xb-fluids-leak-in-a-water-tank': {a:`Torricelli’s result: water leaves the hole as fast as if it had fallen freely from the surface down to the hole, $1/2*m*v^2 = m*g*h$. The mass cancels.
v = sqrt(2*g*h) [m/s]`},
'xb-fluids-raft-load-limit': {a:`Just before it sinks, the raft is all the way under water, so it pushes aside its whole volume of water. The buoyant force then holds up that much water’s weight, $rho*V*g$. Take away the raft’s own mass to get the load. The g cancels throughout.
rho = {1000 kg/m³} [kg/m³]
m_w = rho*V [kg]
m_load = m_w - m [kg]`},
'xb-fluids-snowshoes': {a:`Pressure is force per area: $P = F/A$. The force on the snow is the hiker’s weight.
F_g = m*g [N]
P = F_g/A [Pa]`},
'xb-fluids-lift-on-a-wing': {a:`Bernoulli’s principle: where air moves faster, its pressure is lower. The air under the wing is slower, so it pushes up harder than the air on top pushes down. The pressure difference is $dP = 1/2*rho*(v1^2 - v2^2)$, and lift = pressure difference × wing area.
rho = {1.20 kg/m³} [kg/m³]
dP = 1/2*rho*(v1^2 - v2^2) [Pa]
F_L = dP*A [N]`},
});
