/* Thermodynamics: the first law, work on P–V graphs, gas laws, heat engines and pumps, kinetic theory */
SOL({
'tb-thermo-1': {a:`The first law of thermodynamics is energy conservation for a gas: $dU = Q - W$, where Q is the heat added to the gas and W is the work the gas does on its surroundings.
dU = Q - W [J]`},
'tb-thermo-2': {a:`At constant pressure, the work a gas does as it expands is pressure × change in volume: $W = P*dV$. A pascal times a cubic meter is a joule.
W = P*dV [J]`},
'tb-thermo-3': {a:`Energy is conserved: the heat the engine takes in either becomes work or is released, $Q_h = W + Q_c$.
W = Qh - Qc [J]`,
b:`Efficiency is the useful work out ÷ the heat taken in.
eff = W/Qh*{100 %} [%]`},
'tb-thermo-4': {a:`No engine working between two temperatures can beat the Carnot efficiency, $eff = 1 - T_c/T_h$, with both temperatures in kelvins.
eff = (1 - Tc/Th)*{100 %} [%]`},
'tb-thermo-7': {a:`Ideal gas law: $P*V = n*R*T$, so $P = n*R*T/V$, with V in cubic meters (1 L = 0.001 m³). Then change pascals to kilopascals.
V = Vl*{1 m³/1000 L} [m³]
P = n*R_u*T/V [Pa]
P_kPa~P = P*{1 kPa/1000 Pa} [kPa]`},
'tb-thermo-8': {a:`In a sealed, rigid tank the volume and the amount of gas stay the same, so $P/T$ stays the same, with T in kelvins: $P1/T1 = P2/T2$.
P2 = P1*T2/T1 [kPa]`},
'tb-thermo-9': {a:`At constant temperature, Boyle’s law says $P1*V1 = P2*V2$: squeezing the gas into less space raises its pressure.
P2 = P1*V1/V2 [kPa]`},
'tb-thermo-10': {a:`Energy is conserved: the heat released into the kitchen is the heat removed from inside plus the electrical work, $Q_h = Q_c + W$.
Q_h = Qc + W [J]`,
b:`The coefficient of performance is the heat removed per joule of work: $Q_c/W$.
COP~"COP" = Qc/W []`},
'xb-thermo-work-when-pressure-changes': {a:`The work a gas does is the area under its path on a P–V graph. Here the path is a straight line, so the area is a trapezoid: average pressure × change in volume. A kPa·L is exactly a joule (1000 Pa × 0.001 m³).
P_avg = (p1 + p2)/2 [kPa]
dV = v2 - v1 [L]
W = P_avg*dV [J]`},
'xb-thermo-squeezing-a-bike-pump': {a:`The first law: work done on the air adds energy to it, and heat that leaks out takes energy away. So $dU = W - Q$.
dU = W - Q [J]`},
'xb-thermo-power-plant-efficiency-limit': {a:`The best any engine can do is the Carnot efficiency, $eff = 1 - T_c/T_h$, and it only works with temperatures in kelvins. Change both temperatures first.
T_h = Th + 273 [K]
T_c = Tc + 273 [K]
eff = (1 - T_c/T_h)*{100 %} [%]`},
'xb-thermo-heat-thrown-away-by-an-engine': {sym:{e:'eta', P:'P_out'}, a:`Efficiency = useful power out ÷ power in, so $P_in = P_out/eta$. Write the efficiency as a decimal first.
eta_d~eta = e*{1/100 %} []
P_in = P/eta_d [kW]`,
b:`Energy is conserved: the power from the fuel either does useful work or leaves as waste heat, $P_in = P_out + P_waste$.
P_waste = P_in - P [kW]`},
'xb-thermo-tire-on-a-cold-morning': {a:`With the volume and the amount of air fixed, $P/T$ stays the same, but only with T in kelvins (absolute temperature). Change both temperatures to kelvins first.
T1K~T1 = T1 + 273 [K]
T2K~T2 = T2 + 273 [K]
p2 = p1*T2K/T1K [kPa]`},
'xb-thermo-balloon-in-the-freezer': {sym:{v1:'V_1'}, a:`At constant pressure, $V/T$ stays the same (Charles’s law), with T in kelvins. Change both temperatures to kelvins first.
T1K~T1 = T1 + 273 [K]
T2K~T2 = T2 + 273 [K]
V_2 = v1*T2K/T1K [L]`},
'xb-thermo-diver-s-bubble': {sym:{v:'V_1'}, a:`At constant temperature, Boyle’s law says $P1*V1 = P2*V2$. Deep down, the bubble feels the air’s pressure plus the water’s, $P1 = P_atm + rho*g*h$. At the surface it feels only the air’s, so it grows.
P_atm = {1.01e5 Pa} [Pa]
rho = {1000 kg/m³} [kg/m³]
P_1 = P_atm + rho*g*h [Pa]
V_2 = v*P_1/P_atm [cm³]`},
'xb-thermo-moles-of-air-in-a-classroom': {a:`Ideal gas law: $P*V = n*R*T$, so $n = P*V/(R*T)$, with T in kelvins. First find the room’s volume.
V = L*W*{3.0 m} [m³]
T_K~T = T + 273 [K]
P = {1.01e5 Pa} [Pa]
n = P*V/(R_u*T_K) [mol]`},
'xb-thermo-heat-pump': {sym:{Q:'Q_h'}, a:`A heat pump’s coefficient of performance is the heat it delivers per unit of work: $COP = Q_h/W$.
COP~"COP" = Q/W []`,
b:`Energy is conserved: the heat delivered inside is the heat pulled from outside plus the work, $Q_h = Q_c + W$.
Q_c = Q - W [kJ]`},
'xb-thermo-energy-of-a-gas-molecule': {a:`Temperature measures the average kinetic energy of the molecules: $KE_avg = 3/2*k_B*T$, with T in kelvins.
T_K~T = T + 273 [K]
KE_avg = 3/2*k_B*T_K [J]`},
'xb-thermo-how-fast-nitrogen-molecules-move': {a:`Each molecule’s average kinetic energy is $3/2*k_B*T$. For a whole mole of molecules that gives $1/2*M*v_rms^2 = 3/2*R*T$, where M is the molar mass in kg/mol. Solve for $v_rms$.
M = {0.028 kg/mol} [kg/mol]
v_rms = sqrt(3*R_u*T/M) [m/s]`},
'xb-thermo-work-around-a-rectangular-cycle': {a:`Around a closed cycle, the net work is the area enclosed by the path on the P–V graph. Here that’s a rectangle: (pressure difference) × (volume difference). A kPa·L is exactly a joule.
dP = p2 - p1 [kPa]
dV = v2 - v1 [L]
W = dP*dV [J]`},
});
