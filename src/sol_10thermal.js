/* Thermal Energy: temperature scales, specific heat, mixing, latent heat, expansion, conduction */
SOL({
'tb-heat-1': {a:`The heat needed to change a substance’s temperature is $Q = m*c*dT$, where c, the specific heat, is the energy it takes to warm 1 kg by 1 °C.
c = {4186 J/(kg·°C)} [J/(kg·°C)]
Q = m*c*dT [J]`},
'tb-heat-2': {sym:{C:'T_C'}, a:`The kelvin scale starts at absolute zero, but a kelvin is the same size as a Celsius degree, so just add 273.15.
T_K = C + 273.15 [K]`,
b:`A Celsius degree is 9/5 as big as a Fahrenheit degree, and water freezes at 0 °C, which is 32 °F.
T_F = 9/5*C + 32 [°F]`},
'tb-heat-3': {a:`In an insulated container, the heat the hot water loses is the heat the cold water gains. Both are water, so the specific heat cancels, and the final temperature is the average of the two, weighted by mass.
> m1*c*(T1 - T) = m2*c*(T - T2)
T = (m1*T1 + m2*T2)/(m1 + m2) [°C]`},
'tb-heat-4': {a:`Melting takes energy without changing the temperature. The latent heat of fusion, $L_f$, is the energy it takes to melt 1 kg: $Q = m*L_f$.
L_f = {3.33e5 J/kg} [J/kg]
Q = m*L_f [J]`},
'tb-heat-7': {a:`Solve $Q = m*c*dT$ for the specific heat: $c = Q/(m*dT)$.
c = Q/(m*dT) [J/(kg·°C)]`},
'tb-heat-8': {a:`Solids grow longer when they warm: $dL = alpha*L*dT$. Then change meters to centimeters.
alpha = {12e-6 /°C} [/°C]
dL = alpha*L*dT [m]
dL_cm~dL = dL*{100 cm/1 m} [cm]`},
'tb-heat-10': {a:`Boiling takes energy without changing the temperature. The latent heat of vaporization, $L_v$, is the energy it takes to boil away 1 kg: $Q = m*L_v$.
L_v = {2.26e6 J/kg} [J/kg]
Q = m*L_v [J]`},
'tb-heat-11': {a:`There are two steps. First the ice melts at 0 °C, which takes $Q_1 = m*L_f$. Then the melted water warms from 0 °C to the final temperature, which takes $Q_2 = m*c*dT$. Add them.
L_f = {3.34e5 J/kg} [J/kg]
Q_1 = m*L_f [J]
c = {4186 J/(kg·°C)} [J/(kg·°C)]
dT = T - {0 °C} [°C]
Q_2 = m*c*dT [J]
Q = Q_1 + Q_2 [J]`},
'tb-heat-12': {a:`Ignoring the container, the heat the aluminum loses is the heat the water gains, and both end at the same temperature T.
c_1 = {900 J/(kg·°C)} [J/(kg·°C)]
c_2 = {4186 J/(kg·°C)} [J/(kg·°C)]
> m1*c_1*(T1 - T) = m2*c_2*(T - T2)
Solve for T: move every term with T to one side.
T = (m1*c_1*T1 + m2*c_2*T2)/(m1*c_1 + m2*c_2) [°C]`},
'xb-heat-cooling-coffee': {a:`The heat lost is $Q = m*c*dT$, where ΔT is how much the temperature drops. Change grams to kilograms first.
m_kg~m = m*{1 kg/1000 g} [kg]
c = {4186 J/(kg·°C)} [J/(kg·°C)]
dT = T1 - T2 [°C]
Q = m_kg*c*dT [J]`},
'xb-heat-electric-kettle': {a:`First find the heat the water needs, $Q = m*c*dT$. Power is energy per second, so the time is $t = Q/P$.
c = {4186 J/(kg·°C)} [J/(kg·°C)]
dT = {100 °C} - T [°C]
Q = m*c*dT [J]
t = Q/P [s]`},
'xb-heat-ice-cubes-in-lemonade': {a:`The heat the lemonade gives up as it cools to 0 °C is the heat that melts the ice: $m_ice*L_f = m*c*dT$. Work in kilograms, then change the answer to grams.
m_kg~m = m*{1 kg/1000 g} [kg]
c = {4186 J/(kg·°C)} [J/(kg·°C)]
dT = T - {0 °C} [°C]
Q = m_kg*c*dT [J]
L_f = {3.34e5 J/kg} [J/kg]
m_icekg~m_ice = Q/L_f [kg]
m_ice = m_icekg*{1000 g/1 kg} [g]`},
'xb-heat-steam-burn': {a:`Two things heat your skin. First the steam condenses into water at 100 °C, giving off $Q_1 = m*L_v$. Then that water cools from 100 °C to 37 °C, giving off $Q_2 = m*c*dT$. Change grams to kilograms first.
m_kg~m = m*{1 kg/1000 g} [kg]
L_v = {2.26e6 J/kg} [J/kg]
Q_1 = m_kg*L_v [J]
c = {4186 J/(kg·°C)} [J/(kg·°C)]
dT = {100 °C} - {37 °C} [°C]
Q_2 = m_kg*c*dT [J]
Q = Q_1 + Q_2 [J]`},
'xb-heat-aluminum-pan-in-the-oven': {a:`Solids grow when they warm: $dL = alpha*L*dT$. With L in centimeters, the answer comes out in centimeters.
alpha = {2.3e-5 /°C} [/°C]
dT = T2 - T1 [°C]
dL = alpha*L*dT [cm]`},
'xb-heat-heat-through-a-window': {sym:{T:'dT'}, a:`Heat conducts through the glass at the rate $P = k*A*dT/d$: a bigger window or a bigger temperature difference means faster flow, and thicker glass means slower. Change millimeters to meters first.
d_m~d = d*{1 m/1000 mm} [m]
k = {0.84 W/(m·°C)} [W/(m·°C)]
P = k*A*T/d_m [W]`},
'xb-heat-hot-brakes': {a:`All of the car’s kinetic energy becomes heat in the brakes: $1/2*m*v^2 = m_b*c*dT$. Solve for ΔT.
KE = 1/2*m*v^2 [J]
c = {450 J/(kg·°C)} [J/(kg·°C)]
dT = KE/(mb*c) [°C]`},
'xb-heat-warmer-at-the-bottom-of-a-waterfall': {a:`Each kilogram of water gives up potential energy $m*g*h$ as it falls, and that energy heats it: $m*g*h = m*c*dT$. The mass cancels, so $dT = g*h/c$.
c = {4186 J/(kg·°C)} [J/(kg·°C)]
dT = g*h/c [°C]`},
'xb-heat-gas-can-overflow': {a:`Liquids expand when they warm: $dV = beta*V*dT$. The can was full to the brim (and we ignore its own expansion), so all of the extra volume spills out.
beta = {9.5e-4 /°C} [/°C]
dT = T2 - T1 [°C]
dV = beta*V*dT [L]`},
'xb-heat-warming-a-swimming-pool': {a:`First find the mass of the water from its density, $m = rho*V$. Then $Q = m*c*dT$.
rho = {1000 kg/m³} [kg/m³]
m = rho*V [kg]
c = {4186 J/(kg·°C)} [J/(kg·°C)]
Q = m*c*dT [J]`},
'gx-heat-graph-heating-water': {sym:{Pw:'P'}, a:`The slope of a temperature–time graph is how fast the temperature rises. Use two points far apart on your best-fit line, not two data points.
k~"slope" = slope [°C/s]`,
b:`Each second the heater delivers P joules, and that warms the water: $P = m*c*(dT/t)$. The rate $dT/t$ is your slope, so $m = P/(c*slope)$.
c = {4186 J/(kg·°C)} [J/(kg·°C)]
m_w~m = Pw/(c*k) [kg]`},
'draft-3.2.9-12.R-0': {a:`In an insulated cup, the heat the hot water loses is the heat the cold water gains. Both are water, so the specific heat cancels, and the final temperature is the average of the two, weighted by mass. The masses can stay in grams, because only their ratio matters.
> m1*c*(T1 - T) = m2*c*(T - T2)
T = (m1*T1 + m2*T2)/(m1 + m2) [°C]`},
});
