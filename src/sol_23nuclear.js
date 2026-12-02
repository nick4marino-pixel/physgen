/* Nuclear Physics: half-life, radioactive decay, mass-energy, binding energy, fission and fusion */
SOL({
'tb-nuclear-1': {sym:{h:'T_half'}, a:`Each half-life cuts the amount in half. First find how many half-lives fit in the time, $n = t/T_half$. After n half-lives, $N = N_0/2^n$ is left.
t = n*h [days|given]
n_h~n = t/h [|1]
N = N0/2^n_h [g]`},
'tb-nuclear-2': {a:`Mass and energy are linked by $E = m*c^2$. Change grams to kilograms first.
m_kg~m = m*{1 kg/1000 g} [kg]
E = m_kg*c^2 [J]`},
'tb-nuclear-7': {a:`Each half-life cuts the mass in half, so the starting mass is $2^n$ times the final mass, where n is the number of half-lives. Find n (count the halvings, or use logs), then divide the total time by n.
N = N0/2^n [g|given]
t = n*h [days|given]
> N_0/N = 2^n
n_h~n = log(N0/N)/log(2) [|1]
T_h~T_half = t/n_h [days]`},
'tb-nuclear-8': {a:`Each half-life leaves half as much carbon-14, so after n half-lives the bone has $1/2^n$ of what it started with: the starting amount is $2^n$ times what is left. Find n from the fraction (or count the halvings), then the age is n half-lives.
r~"N₀/N" = 2^n [|given]
n_h~n = log(r)/log(2) [|1]
T_h~T_half = {5730 years} [years]
t = n_h*T_h [years]`},
'tb-nuclear-11': {a:`The binding energy is the energy equivalent of the mass defect, $E = dm*c^2$. Each atomic mass unit is equivalent to 931.5 MeV.
E = dm*{931.5 MeV/1 u} [MeV]`},
'tb-nuclear-12': {sym:{h:'T_half', N0:'N_0'}, a:`After a time t, the amount left is $N = N_0*(1/2)^(t/T_half)$. The number of half-lives, $t/T_half$, does not have to be a whole number.
n_h~n = t/h []
N = N0*(1/2)^n_h [mg]`},
'xb-nuclear-medical-tracer': {sym:{A:'A_0'}, a:`Activity halves every half-life, like the number of nuclei: $A = A_0*(1/2)^n$, where $n = t/T_half$ is the number of half-lives.
T_h~T_half = {6.0 h} [h]
n_h~n = t/T_h [|1]
A_t~A = A*(1/2)^n_h [MBq]`},
'xb-nuclear-decay-constant': {sym:{T:'T_half'}, a:`The decay constant λ is the fraction of the nuclei that decay each second. It is linked to the half-life by $lam = ln(2)/T_half$ (ln 2 ≈ 0.693).
lam = ln(2)/T [s⁻¹]`},
'xb-nuclear-energy-from-fusion': {a:`Change the energy of one fusion to joules, then multiply by the number of fusions.
E_1 = {17.6 MeV}*{1.60e-13 J/1 MeV} [J]
N = n*{1e20} [|given]
E = N*E_1 [J]`},
'xb-nuclear-energy-in-a-kilogram-of-uranium': {a:`Count the atoms: change kilograms to grams, divide by 235 g per mole to get moles, and multiply by Avogadro’s number. Each fission releases 200 MeV; change that to joules and multiply by the number of atoms.
m_g~m = m*{1000 g/1 kg} [g]
n = m_g*{1 mol/235 g} [mol]
N = n*N_A [atoms]
E_1 = {200 MeV}*{1.60e-13 J/1 MeV} [J]
E = N*E_1 [J]`},
'xb-nuclear-size-of-a-nucleus': {a:`A nucleus’s volume grows in step with its mass number A, so its radius grows as the cube root of A: $R = R_0*cbrt(A)$, with $R_0$ = 1.2 × 10⁻¹⁵ m.
R_0 = {1.2e-15 m} [m]
R = R_0*cbrt(A) [m]`},
'xb-nuclear-below-one-percent': {a:`After n half-lives, the fraction left is $(1/2)^n$, so the starting amount is $2^n$ times what is left. Take the log of both sides to solve for n.
r~"N₀/N" = {100 %}/p []
> N_0/N = 2^n
n = log(r)/log(2) [half-lives]`},
'xb-nuclear-radon-in-a-basement': {sym:{N:'N_0', d:'t'}, a:`After a time t, the amount left is $N = N_0*(1/2)^(t/T_half)$. The number of half-lives, $t/T_half$, does not have to be a whole number. Work in millions of atoms, as the question does.
T_h~T_half = {3.8 days} [days]
n_h~n = d/T_h []
N_t~N = N*(1/2)^n_h [× 10⁶]`},
'draft-3.2.9-12.H-0': {sym:{h:'T_half', m0:'m_0'}, a:`Each half-life cuts the amount in half. First find how many half-lives fit in the time, $n = t/T_half$. After n half-lives, $m = m_0/2^n$ is left.
t = n*h [days|given]
n_h~n = t/h [|1]
m = m0/2^n_h [g]`,
b:`After n half-lives the fraction still left is $1/2^n$. The rest has decayed.
f_l~"fraction left" = 1/2^n_h []
f_d~"fraction decayed" = 1 - f_l []`},
});
