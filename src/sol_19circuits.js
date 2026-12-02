/* DC Circuits: series and parallel resistors, Ohm's law in circuits, power, real batteries, capacitors */
SOL({
'n-parallel': {a:`In parallel, each resistor gives the current another path, so the total resistance is less than either one alone: $1/R_eq = 1/R1 + 1/R2$.
> 1/R_eq = 1/R1 + 1/R2
R_eq = 1/(1/R1 + 1/R2) [Ω]`,
b:`Ohm’s law for the whole circuit: the battery’s voltage divided by the equivalent resistance.
I = V/R_eq [A]`},
'tb-circuits-1': {a:`In series there is only one path, so the same current passes through both resistors, and their resistances add.
R_eq = R1 + R2 [Ω]`,
b:`Ohm’s law for the whole circuit: the battery’s voltage divided by the total resistance.
I = V/R_eq [A]`,
c:`Ohm’s law for one resistor: the voltage across it is the current through it times its resistance.
V_1 = I*R1 [V]`},
'tb-circuits-2': {a:`In parallel, $1/R_eq = 1/R1 + 1/R2$. For two resistors that works out to their product over their sum.
> 1/R_eq = 1/R1 + 1/R2
R_eq = R1*R2/(R1 + R2) [Ω]`,
b:`Ohm’s law for the whole circuit: the battery’s voltage divided by the equivalent resistance.
I = V/R_eq [A]`},
'tb-circuits-3': {a:`Find the current first: in series the resistances add, and $I = V/R_eq$. The same current flows through each bulb, so each one uses $P = I^2*R$.
R_eq = R1 + R2 [Ω]
I = V/R_eq [A]
P_1 = I^2*R1 [W]`,
b:`The same current flows through the second bulb, so $P_2 = I^2*R2$. In series, the bigger resistance uses more power.
P_2 = I^2*R2 [W]`},
'tb-circuits-6': {a:`In series there is only one path, so the resistances add.
R_eq = R1 + R2 + R3 [Ω]`,
b:`Ohm’s law for the whole circuit: the battery’s voltage divided by the total resistance.
I = V/R_eq [A]`,
c:`The same current flows through every resistor in series. Ohm’s law for $R3$ alone: $V_3 = I*R3$.
V_3 = I*R3 [V]`},
'tb-circuits-7': {a:`In parallel, each resistor adds another path: $1/R_eq = 1/R1 + 1/R2 + 1/R3$. The total is smaller than the smallest resistor.
> 1/R_eq = 1/R1 + 1/R2 + 1/R3
R_eq = 1/(1/R1 + 1/R2 + 1/R3) [Ω]`,
b:`Ohm’s law for the whole circuit.
I = V/R_eq [A]`,
c:`In parallel, every branch has the full battery voltage across it, so $I_1 = V/R1$.
I_1 = V/R1 [A]`},
'tb-circuits-8': {a:`Combine the parallel pair first (product over sum), then add $R1$, which is in series with the pair.
R_p = R2*R3/(R2 + R3) [Ω]
R_eq = R1 + R_p [Ω]`,
b:`Ohm’s law for the whole circuit.
I = V/R_eq [A]`,
c:`All of the current flows through the parallel pair, which acts like one resistor $R_p$. Ohm’s law: $V_p = I*R_p$.
V_p = I*R_p [V]`},
'tb-circuits-9': {a:`In parallel, each bulb gets the full source voltage, so its power is $P = V^2/R$.
P_1 = V^2/R1 [W]`,
b:`Find the second bulb’s power the same way. The total power is the sum.
P_2 = V^2/R2 [W]
P = P_1 + P_2 [W]`},
'tb-circuits-13': {sym:{E:'eps'}, a:`A real battery’s internal resistance r is in series with the outside resistor, so the total resistance is $R + r$ and $I = eps/(R + r)$.
R_tot = R + r [Ω]
I = E/R_tot [A]`,
b:`Part of the emf is used up pushing the current through the battery’s own resistance, so the voltage at the terminals is $V = eps - I*r$.
V = E - I*r [V]`},
'tb-circuits-14': {a:`In series the same current flows through both resistors. Find it from the total resistance, then use Ohm’s law on $R2$. (The voltage splits in proportion to the resistances.)
R_eq = R1 + R2 [Ω]
I = V/R_eq [A]
V_2 = I*R2 [V]`},
'tb-circuits-15': {a:`A capacitor stores charge in proportion to the voltage across it: $Q = C*V$. Change microfarads to farads first (1 μF = $10^-6$ F).
C_F~C = C*{1e-6 F/1 μF} [F]
Q = C_F*V [C]`,
b:`The energy stored in a capacitor is $U = 1/2*C*V^2$.
U = 1/2*C_F*V^2 [J]`},
'xb-circuits-identical-resistors-in-parallel': {a:`With n identical resistors in parallel, $1/R_eq = n/R$, so $R_eq = R/n$.
R_eq = R/n [Ω]`},
'xb-circuits-string-of-holiday-lights': {a:`In series, the 120 V is shared equally among the n identical bulbs.
V = {120 V} [V]
V_1 = V/n [V]`,
b:`Ohm’s law for one bulb: $I = V_1/R$. In series, the same current flows through every bulb.
I = V_1/R [A]`},
'xb-circuits-two-in-series-one-across-them': {a:`The two in series add to one resistance, $R_s$. That combination is in parallel with $R3$: product over sum.
R_s = R1 + R2 [Ω]
R_eq = R_s*R3/(R_s + R3) [Ω]`},
'xb-circuits-batteries-facing-opposite-ways': {a:`The batteries push against each other, so their voltages subtract. Then use Ohm’s law.
V_net = V1 - V2 [V]
I = V_net/R [A]`},
'xb-circuits-voltmeter-across-one-resistor': {a:`In series the same current flows through both resistors. Find it from the total resistance, then use Ohm’s law on $R1$.
R_eq = R1 + R2 [Ω]
I = V/R_eq [A]
V_1 = I*R1 [V]`},
'xb-circuits-splitting-the-current': {a:`Parallel resistors have the same voltage across them. The total current makes that voltage across the pair, $V = I*R_eq$; then Ohm’s law gives the current through $R1$. More current takes the path with less resistance.
R_eq = R1*R2/(R1 + R2) [Ω]
V = I*R_eq [V]
I_1 = V/R1 [A]`},
'xb-circuits-camera-flash': {a:`The energy stored in a capacitor is $U = 1/2*C*V^2$. Change microfarads to farads first.
C_F~C = C*{1e-6 F/1 µF} [F]
U = 1/2*C_F*V^2 [J]`,
b:`Average power = energy ÷ time. Change milliseconds to seconds first.
t_s~t = t*{1 s/1000 ms} [s]
P = U/t_s [W]`},
'xb-circuits-capacitors-in-series': {a:`Capacitors in series combine like resistors in parallel: $1/C_eq = 1/C1 + 1/C2$, which is product over sum for two.
> 1/C_eq = 1/C1 + 1/C2
C_s~C_eq = C1*C2/(C1 + C2) [µF]`,
b:`In parallel, capacitances simply add, like resistors in series.
C_p~C_eq = C1 + C2 [µF]`},
'xb-circuits-time-constant-of-an-rc-circuit': {a:`The time constant of an RC circuit is $tau = R*C$, with R in ohms and C in farads (an ohm times a farad is a second).
R_ohm~R = R*{1000 Ω/1 kΩ} [Ω]
C_F~C = C*{1e-6 F/1 µF} [F]
tau = R_ohm*C_F [s]`},
'xb-circuits-balancing-a-bridge': {a:`When the bridge balances, the given ratio holds: $R_x/R_3 = R_2/R_1$. Multiply both sides by $R_3$.
R_x = R3*R2/R1 [Ω]`},
'xb-circuits-strand-of-lights-in-parallel': {a:`The bulbs’ powers add. Then $I = P/V$.
P_tot = n*P [W]
V = {120 V} [V]
I = P_tot/V [A]`,
b:`In parallel every bulb gets the full 120 V, so for one bulb $P = V^2/R$, and $R = V^2/P$.
R = V^2/P [Ω]`},
});
