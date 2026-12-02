/* Measurement & Units */
SOL({
'tb-units-1': {a:`To change units, multiply by conversion factors that each equal 1, set up so the old units cancel: kilometers on the bottom to cancel km, and hours on top to cancel h.
v_SI~v = v*{1000 m/1 km}*{1 h/3600 s} [m/s]`},
'tb-units-2': {x:'Change each length to meters before you multiply. (Or find the area in cm² and divide by 10 000, because 1 m² = 100 cm × 100 cm = 10 000 cm².)', a:`Change each side to meters first (100 cm = 1 m), then multiply length by width.
L_m~L = L*{1 m/100 cm} [m]
W_m~W = W*{1 m/100 cm} [m]
A = L_m*W_m [m²]`},
'tb-units-7': {a:`There are 1000 g in 1 kg, so multiply by a factor with kilograms on top and grams on the bottom.
m_kg~m = m*{1 kg/1000 g} [kg]`},
'tb-units-8': {a:`Each minute is 60 seconds, so multiply by a factor with seconds on top and minutes on the bottom.
t_s~t = t*{60 s/1 min} [s]`},
'tb-units-9': {a:`The volume of a rectangular block is length × width × height.
V = L*W*H [cm³]`,
b:`Density is mass per unit volume: $rho = m/V$.
rho = m/V [g/cm³]`},
'tb-units-13': {sym:{v:'V'}, a:`1 mL is the same as 1 cm³, and 1 cm³ is $10^-6$ m³, because a cubic meter is 100 cm × 100 cm × 100 cm = 1 000 000 cm³.
V_SI~V = v*{1e-6 m³/1 mL} [m³]`},
'tb-units-14': {a:`Percent error is how far the measurement is from the accepted value, as a percentage of the accepted value: |measured − accepted| ÷ accepted × 100%.
pct~"% error" = abs(gm - {9.81 m/s²})/{9.81 m/s²}*{100 %} [%]`},
'wk-1-2a': {a:`The prefix micro- (µ) means $10^-6$, so 1 µm = $10^-6$ m.
d_m~d = d*{1e-6 m/1 µm} [m]`},
'wk-1-5a': {a:`Change each unit separately: centimeters to kilometers (1 km = 100 000 cm) and seconds to hours (1 h = 3600 s). Seconds are on the bottom, so the factor puts seconds on top.
v_kmh~v = v*{1 km/1e5 cm}*{3600 s/1 h} [km/h]`},
'wk-1-5b': {a:`Change each side to meters, then multiply. (Converting the area directly needs the factor squared, $0.3048^2$, because both sides change.)
L_m~L = L*{0.3048 m/1 ft} [m]
W_m~W = W*{0.3048 m/1 ft} [m]
A = L_m*W_m [m²]`},
'wk-1-5c': {a:`Each yard is 0.9144 m, so multiply by a factor with meters on top and yards on the bottom.
L_m~L = L*{0.9144 m/1 yd} [m]`},
'xb-units-race-distance-in-miles': {a:`One mile is 1.609 km, so the factor goes with miles on top and kilometers on the bottom to cancel km.
d_mi~d = d*{1 mi/1.609 km} [mi]`},
'xb-units-distance-to-a-star': {a:`A light-year is a distance: how far light travels in one year. Multiply the number of light-years by the meters in each one.
d = n*{9.46e15 m/1 ly} [m]`},
'xb-units-filling-a-fish-tank': {a:`Find the volume in cubic centimeters, then change to liters (1 L = 1000 cm³).
V = L*W*H [cm³]
V_L~V = V*{1 L/1000 cm³} [L]`},
'xb-units-density-by-water-displacement': {a:`The stone pushes aside its own volume of water, so its volume is how much the water level rose. 1 mL is the same as 1 cm³.
V = v2 - v1 [cm³]`,
b:`Density is mass divided by volume.
rho = m/V [g/cm³]`},
'xb-units-gas-mileage-in-km-per-liter': {a:`Change miles to kilometers on top and gallons to liters on the bottom. Gallons are on the bottom, so that factor puts gallons on top to cancel them.
r = m*{1.609 km/1 mi}*{1 gal/3.785 L} [km/L]`},
'xb-units-molecules-in-a-glass-of-water': {a:`First find how many moles of water there are (18.0 g per mole), then multiply by the number of molecules in each mole.
n = m*{1 mol/18.0 g} [mol]
N = n*{6.02e23 molecules/1 mol} [molecules]`},
'xb-units-density-in-si-units': {sym:{r:'rho'}, a:`Change grams to kilograms on top and cubic centimeters to cubic meters on the bottom. A cubic meter holds $10^6$ cm³.
rho_SI~rho = r*{1 kg/1000 g}*{1e6 cm³/1 m³} [kg/m³]`},
'xb-units-light-crossing-a-stadium': {a:`Light moves at a steady speed, so time = distance ÷ speed.
t = d/c [s]`},
'xb-units-blood-pumped-in-a-day': {a:`Multiply the volume per beat by the beats per minute to get the volume per minute. Then change minutes to a day (24 × 60 = 1440 min) and milliliters to liters.
V_min = v*b [mL/min]
V_day = V_min*{1440 min/1 day}*{1 L/1000 mL} [L/day]`},
'gx-units-graph-density-from-mass-and-volume': {a:`On a graph of mass against volume, the slope is rise ÷ run = mass ÷ volume, which is the density. Use two points far apart on your best-fit line, not two data points.
rho_g~rho = slope [g/cm³]`,
b:`Density = mass ÷ volume, so volume = mass ÷ density.
V = mp/rho_g [cm³]`},
});
