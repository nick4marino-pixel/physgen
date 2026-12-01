# Independent reference solutions for every new numerical question, written separately from the
# question formulas (often by a different route). Compared with the engine's answers in vet.json.
import math, json, sys
g = 9.8
r = math.radians
S, C, T = (lambda d: math.sin(r(d))), (lambda d: math.cos(r(d))), (lambda d: math.tan(r(d)))
deg = math.degrees

def quad_pos(a, b, c):  # positive root of a t^2 + b t + c = 0
    d = math.sqrt(b*b - 4*a*c); return max((-b + d)/(2*a), (-b - d)/(2*a))

def lens(f, do):  # image distance from thin lens / mirror equation
    return 1.0/(1.0/f - 1.0/do)

R = {
 # ---- batch 2 (textbank2) ----
 'Grams to kilograms': {'a': lambda v: v['m']*1e-3},
 'Minutes to seconds': {'a': lambda v: v['t']*60},
 'Density of a block': {'a': lambda v: v['L']*v['W']*v['H'], 'b': lambda v: v['m']/(v['L']*v['W']*v['H'])},
 'Average speed of a bike ride': {'a': lambda v: (v['d']*1000)/(v['t']*60), 'b': lambda v: ((v['d']*1000)/(v['t']*60))*3.6},
 'There and back': {'a': lambda v: v['a']+v['b'], 'b': lambda v: abs(v['a']-v['b']), 'c': lambda v: abs(v['a']-v['b'])/v['t']},
 'Speeding up from rest': {'a': lambda v: v['a']*v['t'], 'b': lambda v: (0 + v['a']*v['t'])/2*v['t']},
 'How long a runway?': {'a': lambda v: (v['v']/2)*(v['v']/v['a']), 'b': lambda v: v['v']/v['a']},
 'Falling for a few seconds': {'a': lambda v: g*v['t'], 'b': lambda v: (g*v['t']/2)*v['t']},
 'Reaction distance': {'a': lambda v: v['v']*v['r']},
 'Catching the bus': {'a': lambda v: quad_pos(0, 1, 0) if False else (v['vb']*v['td'])/(v['vc']-v['vb']), 'b': lambda v: v['vb']*(v['td'] + (v['vb']*v['td'])/(v['vc']-v['vb']))},
 'Slowing down a bike': {'a': lambda v: -(v['v0']-v['v'])/v['t']},
 'Supply drop': {'a': lambda v: math.sqrt(v['h']/(g/2)), 'b': lambda v: v['v']*math.sqrt(v['h']/(g/2))},
 'Launched over level ground': {'a': lambda v: quad_pos(-g/2, v['v']*S(v['th']), 0), 'b': lambda v: v['v']*C(v['th'])*quad_pos(-g/2, v['v']*S(v['th']), 0), 'c': lambda v: (v['v']*S(v['th']))*(v['v']*S(v['th'])/g) - g/2*(v['v']*S(v['th'])/g)**2},
 'Two ropes at right angles': {'a': lambda v: math.hypot(v['F1'], v['F2']), 'b': lambda v: deg(math.atan2(v['F2'], v['F1']))},
 'Plane in a crosswind': {'a': lambda v: math.hypot(v['vp'], v['vw']), 'b': lambda v: deg(math.atan2(v['vw'], v['vp']))},
 'Weight on Earth and the Moon': {'a': lambda v: v['m']*g, 'b': lambda v: v['m']*1.6},
 'Friction on a sliding box': {'a': lambda v: v['m']*g, 'b': lambda v: v['mu']*v['m']*g},
 'Hanging a sign': {'a': lambda v: (v['m']*g/2)/S(v['th'])},
 'Two blocks pushed together': {'a': lambda v: v['F']/(v['m1']+v['m2']), 'b': lambda v: v['F'] - v['m1']*v['F']/(v['m1']+v['m2'])},
 'Braking force on a car': {'a': lambda v: v['v']/v['t'], 'b': lambda v: (v['m']*v['v'])/v['t']},
 'Pushing a cart': {'a': lambda v: v['F']*v['d']},
 'Lifting a box onto a shelf': {'a': lambda v: v['m']*g*v['h']},
 'Bottom of a slide': {'a': lambda v: math.sqrt(2*g*v['h'])},
 'Power of a motor': {'a': lambda v: v['W']/v['t']},
 'Puck sliding to a stop': {'a': lambda v: v['m']*v['v']**2/2, 'b': lambda v: v['m']*(v['v']**2/(2*v['d']))},
 'Efficiency of a lift motor': {'a': lambda v: v['m']*g*v['h'], 'b': lambda v: (v['m']*g*v['h'])/v['Ein']*100},
 'Momentum of a ball': {'a': lambda v: v['m']*v['v']},
 'Bouncing off a wall': {'a': lambda v: abs(v['m']*(-v['v2']) - v['m']*v['v'])},
 'Recoil of a cannon': {'a': lambda v: v['m']*v['v']/v['M']},
 'Elastic hit on a ball at rest': {'a': lambda v: v['v']*(v['m1']-v['m2'])/(v['m1']+v['m2']), 'b': lambda v: v['v'] + v['v']*(v['m1']-v['m2'])/(v['m1']+v['m2'])},
 'Ball on a string': {'a': lambda v: v['t']/v['n'], 'b': lambda v: 2*math.pi*v['r']/(v['t']/v['n']), 'c': lambda v: v['m']*4*math.pi**2*v['r']/(v['t']/v['n'])**2},
 'Wrench at an angle': {'a': lambda v: v['r']*v['F']*S(v['th'])},
 'Pressure of a box on the floor': {'a': lambda v: (v['m']*g)/(v['a']*v['b'])},
 'Specific heat of a metal': {'a': lambda v: v['Q']/v['m']/v['dT']},
 'Expanding bridge': {'a': lambda v: 12e-6*v['dT']*v['L']*100},
 'Wavelength of a radio station': {'a': lambda v: 3e8/(v['f']*1e6)},
 'Bobbing buoy': {'a': lambda v: v['n']/v['t'], 'b': lambda v: 1/(v['n']/v['t'])},
 'How far is the lightning?': {'a': lambda v: 343*v['t']},
 'Pipe open at both ends': {'a': lambda v: 343/(2*v['L']), 'b': lambda v: 2*343/(2*v['L'])},
 'Pipe closed at one end': {'a': lambda v: 343/(4*v['L'])},
 'Beats': {'a': lambda v: abs(v['f1']-v['f2'])},
 'Into the water': {'a': lambda v: deg(math.asin(S(v['th'])/1.33))},
 'Magnifying glass': {'a': lambda v: lens(v['f'], v['d_o']), 'b': lambda v: -lens(v['f'], v['d_o'])/v['d_o']},
 'Field from a force': {'a': lambda v: v['F']/(v['q']*1e-6)},
 'Counting extra electrons': {'a': lambda v: v['q']*1e-9/1.6e-19},
 'Hair dryer': {'a': lambda v: v['P']/120, 'b': lambda v: 120/(v['P']/120)},
 'Three resistors in series': {'a': lambda v: v['R1']+v['R2']+v['R3'], 'b': lambda v: v['V']/(v['R1']+v['R2']+v['R3']), 'c': lambda v: v['R3']*v['V']/(v['R1']+v['R2']+v['R3'])},
 'Three resistors in parallel': {'a': lambda v: v['V']/(v['V']/v['R1']+v['V']/v['R2']+v['V']/v['R3']), 'b': lambda v: v['V']/v['R1']+v['V']/v['R2']+v['V']/v['R3'], 'c': lambda v: v['V']/v['R1']},
 'Series and parallel together': {'a': lambda v: v['R1'] + 1/(1/v['R2']+1/v['R3']), 'b': lambda v: v['V']/(v['R1'] + 1/(1/v['R2']+1/v['R3'])), 'c': lambda v: v['V'] - v['R1']*v['V']/(v['R1'] + 1/(1/v['R2']+1/v['R3']))},
 'Bulbs in parallel': {'a': lambda v: (v['V']/v['R1'])*v['V'], 'b': lambda v: v['V']*(v['V']/v['R1']+v['V']/v['R2'])},
 'Threshold frequency': {'a': lambda v: v['W']*1.6e-19/6.63e-34},
 'Finding a half-life': {'a': lambda v: (v['n']*v['h'])/math.log2(v['N0']/(v['N0']/2**v['n']))},
 'Carbon dating': {'a': lambda v: 5730*math.log2(2**v['n'])},
 'Lorentz factor': {'a': lambda v: (1 - v['f']**2)**-0.5},
 # ---- batch 3 (textbank4) ----
 'Milliliters to cubic meters': {'a': lambda v: v['v']/1e6},
 'Percent error': {'a': lambda v: abs(v['gm']-9.8)*100/9.8},
 'Thrown down from a bridge': {'a': lambda v: math.sqrt(v['v0']**2 + 2*g*v['h'])},
 'Thrown up from a cliff': {'a': lambda v: quad_pos(-g/2, v['v0'], v['h'])},
 'Half the trip at each speed': {'a': lambda v: 100/(50/v['v1'] + 50/v['v2'])},
 'Acceleration from a timed run': {'a': lambda v: v['d']/(v['t']**2/2)},
 'Cars driving toward each other': {'a': lambda v: v['d']/(v['v1']+v['v2']), 'b': lambda v: v['d'] - v['v2']*v['d']/(v['v1']+v['v2'])},
 'Launched upward from a cliff': {'a': lambda v: quad_pos(-g/2, v['v']*S(v['th']), v['h']), 'b': lambda v: v['v']*C(v['th'])*quad_pos(-g/2, v['v']*S(v['th']), v['h'])},
 'Finding launch speed from where it lands': {'a': lambda v: v['x']/quad_pos(-g/2, 0, v['h'])},
 'Angle at impact': {'a': lambda v: g*quad_pos(-g/2, 0, v['h']), 'b': lambda v: deg(math.atan2(g*quad_pos(-g/2, 0, v['h']), v['v']))},
 'Rain on a moving car': {'a': lambda v: deg(math.atan2(v['vc'], v['vr']))},
 'Two legs at an angle': {'a': lambda v: math.sqrt(v['a']**2 + v['b']**2 + 2*v['a']*v['b']*C(v['th'])), 'b': lambda v: deg(math.atan2(v['b']*S(v['th']), v['a']+v['b']*C(v['th'])))},
 'Finding the friction coefficient': {'a': lambda v: v['F']/v['m']/g},
 'Atwood machine': {'a': lambda v: g*(v['m2']-v['m1'])/(v['m2']+v['m1']), 'b': lambda v: v['m2']*(g - g*(v['m2']-v['m1'])/(v['m2']+v['m1']))},
 'Pulling at an angle with friction': {'a': lambda v: v['m']*g - v['F']*S(v['th']), 'b': lambda v: (v['F']*C(v['th']) - v['mu']*v['m']*g + v['mu']*v['F']*S(v['th']))/v['m']},
 'Getting a crate to move': {'a': lambda v: v['mus']*v['m']*g},
 'Stretching a spring': {'a': lambda v: 100*v['m']*g/v['k']},
 'Pressing down on a book': {'a': lambda v: v['F'] + v['m']*g},
 'Pendulum released at an angle': {'a': lambda v: v['L'] - v['L']*C(v['th']), 'b': lambda v: math.sqrt(2*g*(v['L'] - v['L']*C(v['th'])))},
 'Power at a constant speed': {'a': lambda v: v['v']*v['F']},
 'Sliding down a rough ramp': {'a': lambda v: v['f']*v['L'], 'b': lambda v: math.sqrt((2*g*v['h']) - 2*v['f']*v['L']/v['m'])},
 'Energy lost in a bounce': {'a': lambda v: (v['h1']-v['h2'])/v['h1']*100},
 'Bullet into a block': {'a': lambda v: (v['m']*v['v']/1000)/(v['m']/1000 + v['M']), 'b': lambda v: ((v['m']*v['v']/1000)/(v['m']/1000 + v['M']))**2/(2*g)},
 'Head-on and stuck': {'a': lambda v: (v['m1']*v['v1'] + v['m2']*(-v['v2']))/(v['m1']+v['m2'])},
 'Push for a short time': {'a': lambda v: v['F']*v['t'], 'b': lambda v: (v['F']/v['m'])*v['t']},
 'Time for one lap': {'a': lambda v: 2*math.pi*v['r']/v['v']},
 'Bottom of a vertical loop': {'a': lambda v: v['m']*g + v['m']*v['v']**2/v['r']},
 'Fastest safe speed on a curve': {'a': lambda v: math.sqrt(v['mu']*g*v['r'])},
 'Period of an orbit': {'a': lambda v: 2*math.pi*(v['r']*1e6)/math.sqrt(6.67e-11*5.97e24/(v['r']*1e6))/3600},
 'Weight far from Earth': {'a': lambda v: v['W']*(1/v['n'])**2},
 'Revolutions per minute': {'a': lambda v: v['f']/60*2*math.pi, 'b': lambda v: v['f']/60*2*math.pi*v['r']},
 'Center of mass of two masses': {'a': lambda v: v['d'] - v['m1']*v['d']/(v['m1']+v['m2'])},
 'Plank on two supports': {'a': lambda v: g*(v['M']*0.5 + v['m']*v['x']/v['L']), 'b': lambda v: g*(v['M']*0.5 + v['m']*(v['L']-v['x'])/v['L'])},
 'Weighing a rock under water': {'a': lambda v: (v['m'] - v['Vr']/1000)*g},
 'Density from two weighings': {'a': lambda v: (v['W']/g)/(((v['W']-v['Wa'])/g)/1000)},
 'Mercury barometer': {'a': lambda v: v['Pk']*1e3/(13600*g)*1e3},
 'Boiling water away': {'a': lambda v: 2.26e6*v['m']},
 'Melting ice and warming it': {'a': lambda v: v['m']*(3.34e5 + 4186*v['T'])},
 'Hot metal in cool water': {'a': lambda v: (lambda a, b: (a*v['T1'] + b*v['T2'])/(a+b))(v['m1']*900, v['m2']*4186)},
 'Ideal gas law': {'a': lambda v: v['n']*8.31*v['T']/(v['Vl']*1e-3)/1e3},
 'Heating a sealed tank': {'a': lambda v: v['T2']*(v['P1']/v['T1'])},
 'Squeezing a gas': {'a': lambda v: v['P1']*(v['V1']/v['V2'])},
 'Refrigerator performance': {'a': lambda v: v['W'] + v['Qc'], 'b': lambda v: v['Qc']/v['W']},
 'Ocean wave speed': {'a': lambda v: v['d']*(1/v['T'])},
 'Wave speed from tension': {'a': lambda v: math.sqrt(v['F']*1000/v['mu'])},
 'Harmonics on a string': {'a': lambda v: v['n']*(v['v']/(2*v['L']))},
 'Speed of sound and temperature': {'a': lambda v: 331 + 0.6*v['T']},
 'Moving away from a speaker': {'a': lambda v: v['I1']*(v['r1']/(v['k']*v['r1']))**2},
 'Resonance tube': {'a': lambda v: v['f']*(4*v['L']/100)},
 'Decibels from intensity': {'a': lambda v: 10*math.log10(10**v['n']/1e-12)},
 'Convex mirror': {'a': lambda v: lens(-v['f'], v['d_o']), 'b': lambda v: -lens(-v['f'], v['d_o'])/v['d_o']},
 'Brightness and distance': {'a': lambda v: v['I1']*v['r1']**2/v['r2']**2},
 'Two polarizing filters': {'a': lambda v: v['I0']*C(v['th'])**2},
 'Apparent depth of a pool': {'a': lambda v: v['d']/1.33},
 'Index from speed': {'a': lambda v: 3e8/(v['v']*1e8)},
 'Lens power': {'a': lambda v: 1/(v['f']/100)},
 'Glass into water': {'a': lambda v: deg(math.asin(1.5*S(v['th'])/1.33))},
 'Diverging lens': {'a': lambda v: lens(-v['f'], v['d_o']), 'b': lambda v: -lens(-v['f'], v['d_o'])/v['d_o']},
 'First dark band from one slit': {'a': lambda v: deg(math.asin(v['lam']*1e-9/(v['a']*1e-6)))},
 'Thinnest bright soap film': {'a': lambda v: (v['lam']/1.33)/4},
 'Field between parallel plates': {'a': lambda v: v['V']*100/v['d']},
 'Electron in a field': {'a': lambda v: v['E']*1.6e-19, 'b': lambda v: v['E']*1.6e-19/9.11e-31},
 'Charge between two charges': {'a': lambda v: abs(8.99e9*v['q']*1e-6*v['q1']*1e-6/(v['r2']/200)**2 - 8.99e9*v['q']*1e-6*v['q2']*1e-6/(v['r2']/200)**2)},
 'Potential near a point charge': {'a': lambda v: 8.99e9*(v['q']*1e-9)/v['r']},
 'Power from current and resistance': {'a': lambda v: (v['I']*v['R'])*v['I']},
 'Energy in a phone battery': {'a': lambda v: v['c']*3.6, 'b': lambda v: v['c']*3.6*v['V']},
 'Will the breaker trip?': {'a': lambda v: v['P1']/120 + v['P2']/120},
 'A real battery': {'a': lambda v: v['E']/(v['R']+v['r']), 'b': lambda v: v['R']*v['E']/(v['R']+v['r'])},
 'Voltage divider': {'a': lambda v: v['V'] - v['V']*v['R1']/(v['R1']+v['R2'])},
 'Charging a capacitor': {'a': lambda v: v['C']*1e-6*v['V'], 'b': lambda v: (v['C']*1e-6*v['V'])*v['V']/2},
 'Proton moving in a circle': {'a': lambda v: (1.67e-27*v['v']*1e6)/(1.6e-19*v['B'])},
 'Force between parallel wires': {'a': lambda v: 2e-7*v['I1']*v['I2']/(v['d']/100)},
 'Field inside a solenoid': {'a': lambda v: 4*math.pi*1e-7*v['I']*v['n']},
 'Peak voltage of a generator': {'a': lambda v: v['N']*v['A']*v['B']*v['w']},
 'Transformer currents': {'a': lambda v: v['Ip']/(v['Ns']/v['Np'])},
 'Power lost in transmission lines': {'a': lambda v: v['R']*(v['Pm']*1e6/(v['kV']*1e3))**2},
 'Photons from a laser pointer': {'a': lambda v: (v['P']/1000)*(v['lam']*1e-9)/(6.63e-34*3e8)},
 'Stopping voltage': {'a': lambda v: v['K']},
 'Binding energy from mass defect': {'a': lambda v: 931.5*v['dm']},
 'Decay over part of a half-life': {'a': lambda v: v['N0']*math.exp(-math.log(2)*v['t']/v['h'])},
}

d = json.load(open('/tmp/vet.json'))
bad = 0; checked = 0; missing = []
for q in d['num']:
    ref = R.get(q['title'])
    if ref is None: missing.append(q['title']); continue
    for s in q['samples']:
        for p in s['parts']:
            f = ref.get(p['l'])
            if f is None: missing.append(q['title'] + ' ' + p['l']); continue
            want = f(s['vars']); got = p['v']; checked += 1
            if got is None or abs(want - got) > 1e-6*max(1, abs(want)):
                bad += 1
                if bad < 25: print('MISMATCH', q['id'], q['title'], p['l'], s['vars'], 'engine', got, 'ref', want)
print('checked', checked, 'mismatches', bad)
print('no reference (older questions, not checked here):', len(set(missing)))
