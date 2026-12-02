/* Electric Potential & Current: current, Ohm's law, resistance, power, energy and cost */
SOL({
'tb-current-1': {a:`Current is the charge that passes a point each second: $I = Q/t$. One coulomb per second is one ampere.
I = Q/t [A]`},
'tb-current-2': {a:`Ohm’s law: $V = I*R$, so $I = V/R$.
I = V/R [A]`,
b:`Power is $P = I*V$. Since $I = V/R$, that is $P = V^2/R$.
P = V^2/R [W]`},
'tb-current-3': {a:`Energy = power × time. Using kilowatts and hours gives kilowatt-hours, the unit on an electric bill.
P_kW~P = P*{1 kW/1000 W} [kW]
E = P_kW*h [kWh]`,
b:`Cost = energy used × price per kilowatt-hour.
rate~"price" = c/{1 kWh} [¢/kWh]
cost~"cost" = E*rate [¢]`},
'tb-current-4': {a:`Voltage is energy per charge, so the work done on a charge q moved through a potential difference V is $W = q*V$.
W = q*V [J]`},
'tb-current-6': {a:`Power = current × voltage, $P = I*V$, so $I = P/V$.
V = {120 V} [V]
I = P/V [A]`,
b:`Since $P = V^2/R$, the resistance is $R = V^2/P$.
R = V^2/P [Ω]`},
'tb-current-9': {a:`Power in a resistor is $P = I*V$, and Ohm’s law gives $V = I*R$, so $P = I^2*R$.
P = I^2*R [W]`},
'tb-current-10': {a:`A milliamp-hour is a current of 1 mA flowing for 1 hour. Charge = current × time, and one ampere for one second is one coulomb.
Q = c*{1 A/1000 mA}*{3600 s/1 h} [C]`,
b:`Each coulomb gets V joules from the battery, so energy = charge × voltage: $E = Q*V$.
E = Q*V [J]`},
'tb-current-11': {a:`On one circuit the appliances’ powers add. Then $I = P/V$. A standard 15 A breaker trips when the current is more than 15 A.
P = P1 + P2 [W]
V = {120 V} [V]
I = P/V [A]`},
'xb-current-resistance-of-a-copper-wire': {a:`A wire’s resistance grows with its length and shrinks with its cross-sectional area: $R = rho*L/A$. The area is the wire’s round end, $A = pi*r^2$, with the radius half the diameter.
rho = {1.68e-8 Ω·m} [Ω·m]
d_m~d = d*{1 m/1000 mm} [m]
r = d_m/2 [m]
A = pi*r^2 [m²]
R = rho*L/A [Ω]`},
'xb-current-current-in-a-lamp': {a:`Power = current × voltage, $P = I*V$, so $I = P/V$.
I = P/V [A]`},
'xb-current-switching-to-led-bulbs': {a:`The LED uses $P1 - P2$ less power. Energy saved = power saved × time on, and money saved = energy saved × price per kWh.
dP = P1 - P2 [W]
dP_kW~dP = dP*{1 kW/1000 W} [kW]
t = h*{365} [h]
E = dP_kW*t [kWh]
rate~"price" = c/{1 kWh} [$/kWh]
S~"savings" = E*rate [$]`},
'xb-current-electrons-through-a-wire': {a:`Charge = current × time. Each electron carries charge e, so divide the charge by e.
Q = I*t [C]
n = Q/q_e [electrons]`},
'xb-current-phone-battery-life': {a:`A battery’s rating in mAh is current × time. Divide by the current the phone draws to get the time.
t = C/I [h]`},
'xb-current-space-heater-resistance': {a:`Power is $P = V^2/R$, so $R = V^2/P$.
V = {120 V} [V]
R = V^2/P [Ω]`},
'xb-current-hot-wire-more-resistance': {a:`A metal’s resistance grows as it heats up: $R = R_0*(1 + alpha*dT)$, where ΔT is the rise from 20 °C.
alpha = {4.5e-3 /°C} [/°C]
dT = T - {20 °C} [°C]
R = R0*(1 + alpha*dT) [Ω]`},
'xb-current-energy-to-make-toast': {a:`Energy = power × time, with the time in seconds. A watt is a joule per second.
t_s~t = t*{60 s/1 min} [s]
E = P*t_s [J]`},
'xb-current-electric-car-range': {a:`Range = energy stored ÷ energy used per kilometer. Change kWh to Wh to match.
E_Wh~E = E*{1000 Wh/1 kWh} [Wh]
d = E_Wh/r [km]`},
'xb-current-energy-gained-by-an-electron': {a:`Voltage is energy per charge, so an electron moving through V volts gains $e*V$ joules.
E = q_e*V [J]`,
b:`An electron volt is the energy an electron gains moving through 1 V: 1 eV = $1.60 × 10^-19$ J. So an electron moving through V volts gains V electron volts.
E_eV~E = E*{1 eV/1.60e-19 J} [eV]`},
'gx-current-graph-resistance-from-voltage-and-current': {sym:{Ip:'I'}, a:`Ohm’s law, $V = I*R$: a graph of voltage against current is a straight line through the origin with slope R. Use two points far apart on your best-fit line.
R_g~R = slope [Ω]`,
b:`Use Ohm’s law with your resistance: $V = I*R$.
V = R_g*Ip [V]`},
});
