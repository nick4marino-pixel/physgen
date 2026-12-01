# Independent reference solutions for the team's questions (textbank5), g = 9.81.
# Written separately from the question formulas, often by a different route (e.g. step-by-step kinematics).
import math, json
g = 9.81
r = math.radians
S, C = (lambda d: math.sin(r(d))), (lambda d: math.cos(r(d)))
deg = math.degrees
def qpos(a, b, c):
    d = math.sqrt(b*b - 4*a*c); return max((-b + d)/(2*a), (-b - d)/(2*a))
def fall_t(h): return qpos(0.5*g, 0, -h)

def spike(h, v0):  # down positive, step: impact speed then time
    vf = math.sqrt(v0*v0 + 2*g*h); return (vf - v0)/g
def chest(v):
    H, d1 = v['H'], v['d1']; T = fall_t(H); t1 = fall_t(d1); dt = T - t1
    # second chestnut: H = v0*dt + g dt^2 / 2
    return (H - g*dt*dt/2)/dt
def maze_h(v):
    rx = v['A']*S(v['t1']) - v['B']*S(v['t2']); ry = v['A']*C(v['t1']) + v['B']*C(v['t2'])
    return rx, ry
def hik(v):
    rx = v['A']*C(v['t1']) + v['B']*C(v['t2']); ry = v['A']*S(v['t1']) + v['B']*S(v['t2']); return rx, ry
def tb_a(v):  # two blocks, system
    return (v['F'] - v['muk']*(v['mA'] + v['mB'])*g)/(v['mA'] + v['mB'])
def tba(v):
    NA = v['mA']*g; NB = v['mB']*g - v['F']*S(v['th']); a = (v['F']*C(v['th']) - v['muk']*(NA + NB))/(v['mA'] + v['mB'])
    return NA, NB, a, v['mA']*a + v['muk']*NA
def table(v):
    # solve 2x2: mB g - T = mB a ; T - muk mA g = mA a
    a = (v['mB']*g - v['muk']*v['mA']*g)/(v['mA'] + v['mB']); return a, v['muk']*v['mA']*g + v['mA']*a
def rh(v):
    a = (v['mA']*g*S(v['th']) - v['mB']*g - v['muk']*v['mA']*g*C(v['th']))/(v['mA'] + v['mB'])
    T = v['mA']*g*S(v['th']) - v['muk']*v['mA']*g*C(v['th']) - v['mA']*a  # from block A's equation
    return a, T
def wedge(v):
    fa = v['mA']*g*S(v['tA']); fb = v['mB']*g*S(v['tB'])
    fr = 0.12*(v['mA']*g*C(v['tA']) + v['mB']*g*C(v['tB']))
    a = (fb - fa - fr)/(v['mA'] + v['mB'])
    T = v['mB']*g*S(v['tB']) - 0.12*v['mB']*g*C(v['tB']) - v['mB']*a  # from block B's equation
    return fa, fb, a, T
def pushramp(v):
    N = v['m']*g*C(v['th']) + v['F']*S(v['th'])
    return N, (v['F']*C(v['th']) - v['m']*g*S(v['th']) - v['muk']*N)/v['m']

R = {
 'Train at constant speed': {'a': lambda v: v['d']/v['v']},
 'Fan running into the mosh pit': {'a': lambda v: (v['vi'] + (v['vi'] + v['a']*v['t']))/2*v['t']},
 'Hinata’s spike': {'a': lambda v: spike(v['h'], v['v0'])},
 'Run steady, then accelerate': {'a': lambda v: v['v']*v['t1'], 'b': lambda v: (v['v'] + v['v'] + v['a']*v['t2'])/2*v['t2'], 'c': lambda v: v['v']*v['t1'] + (2*v['v'] + v['a']*v['t2'])/2*v['t2']},
 'Sprinter: accelerate, then cruise': {'a': lambda v: (v['a']*v['t1'])/2*v['t1'], 'b': lambda v: v['a']*v['t1']*v['t2'], 'c': lambda v: (v['a']*v['t1'])/2*v['t1'] + v['a']*v['t1']*v['t2']},
 'The Flash catches a falling phone': {'a': lambda v: fall_t(v['h']), 'b': lambda v: 2*v['d']/fall_t(v['h'])**2, 'c': lambda v: (2*v['d']/fall_t(v['h'])**2)*fall_t(v['h'])},
 'Jump, then spike from the peak': {'a': lambda v: (v['vj']/2)*(v['vj']/g), 'b': lambda v: spike((v['vj']/2)*(v['vj']/g), v['vs'])},
 'Stone thrown up from a cliff': {'a': lambda v: v['h'] + (v['v0']/2)*(v['v0']/g), 'b': lambda v: qpos(-0.5*g, v['v0'], v['h'])},
 'Velocity gained each second': {'a': lambda v: v['a']},
 'Time up equals time down': {'a': lambda v: v['t'], 'b': lambda v: 2*v['t']},
 'Displacement from rest': {'a': lambda v: (v['a']*v['t'])/2*v['t']},
 'Sprint out, walk back': {'a': lambda v: v['d']/v['t1'], 'b': lambda v: -v['d']/v['t2'], 'c': lambda v: 0, 'd': lambda v: 2*v['d']/(v['t1'] + v['t2'])},
 'Hopping kangaroo': {'a': lambda v: v['v']*1000/3600, 'b': lambda v: v['v']*1000/3600*v['tm']*60, 'c': lambda v: v['dk']*1000/(v['v']*1000/3600)},
 'Late for the wedding': {'a': lambda v: (v['D'] - v['v1']*15/60)/(15/60)},
 'Dog running between owners': {'a': lambda v: v['vd']*(v['s']/(v['vo'] + v['vo']))},
 'Average speed over two equal legs': {'a': lambda v: v['d']/v['v1'] + v['d']/v['v2'], 'b': lambda v: 2*v['v1']*v['v2']/(v['v1'] + v['v2'])},
 'Toy car position equation': {'a': lambda v: v['x0'] + v['v']*v['t']},
 'Cyclist speeding up from rest': {'a': lambda v: v['a']*v['t'], 'b': lambda v: (v['a']*v['t'])**2/(2*v['a'])},
 'Toy car pursuit': {'a': lambda v: v['td'] + v['v1']*v['td']/(v['v2'] - v['v1']), 'b': lambda v: v['v1']*(v['td'] + v['v1']*v['td']/(v['v2'] - v['v1']))},
 'Will the car hit the obstacle?': {'a': lambda v: v['v']*v['tr'] + v['v']**2/(2*v['a']), 'b': lambda v: math.sqrt(v['v']**2 - 2*v['a']*(v['D'] - v['v']*v['tr']))},
 'Final kick in a 100 m race': {'a': lambda v: math.sqrt(v['v']**2 + 2*v['a']*v['d']), 'b': lambda v: qpos(0.5*v['a'], v['v'], -v['d'])},
 '100 m race in two parts': {'a': lambda v: math.sqrt(v['v']**2 + 2*v['a']*v['d']), 'b': lambda v: (100 - v['d'])/v['v'] + qpos(0.5*v['a'], v['v'], -v['d'])},
 'Phone dropped off the bleachers': {'a': lambda v: g*fall_t(v['h']), 'b': lambda v: g/2},
 'Throwing the phone back up': {'a': lambda v: math.sqrt(2*g*v['h']), 'b': lambda v: 2*v['h']/math.sqrt(2*g*v['h'])},
 'Dropped lemon': {'a': lambda v: fall_t(v['h']), 'b': lambda v: g*fall_t(v['h'])},
 'Seagull drops a clam': {'a': lambda v: g*fall_t(v['h'])},
 'Trampoline jump': {'a': lambda v: v['v0']/g, 'b': lambda v: v['v0']/2*(v['v0']/g), 'c': lambda v: 2*v['v0']/g},
 'Volcanic lava bomb': {'a': lambda v: v['v0'] - g*v['t1'], 'b': lambda v: v['v0'] - g*(v['t1'] + 2)},
 'Ruler-drop reaction time': {'a': lambda v: fall_t(v['dc']/100)},
 'Sandbag from a rising balloon': {'a': lambda v: v['h'] + v['v0']**2/(2*g), 'b': lambda v: qpos(-0.5*g, v['v0'], v['h'])},
 'Two chestnuts land together': {'a': chest},
 'Lost in the corn maze': {'a': lambda v: 0, 'b': lambda v: -v['A'], 'c': lambda v: v['B']*C(90 + v['th']), 'd': lambda v: v['B']*S(90 + v['th']), 'e': lambda v: math.hypot(v['B']*C(90 + v['th']), v['B']*S(90 + v['th']) - v['A'])},
 'Corn maze: magnitude and direction': {'a': lambda v: v['A']*C(90 - v['t1']), 'b': lambda v: v['A']*S(90 - v['t1']), 'c': lambda v: v['B']*C(90 + v['t2']), 'd': lambda v: v['B']*S(90 + v['t2']), 'e': lambda v: math.hypot(*maze_h(v)), 'f': lambda v: deg(math.atan2(-maze_h(v)[0], maze_h(v)[1]))},
 'Delivery drone route': {'a': lambda v: v['B']*C(180 - v['th']), 'b': lambda v: v['B']*S(180 - v['th']), 'c': lambda v: math.hypot(v['A'] + v['B']*C(180 - v['th']), v['B']*S(180 - v['th']))},
 'Hiker’s two walks': {'a': lambda v: math.hypot(*hik(v)), 'b': lambda v: deg(math.atan2(hik(v)[1], hik(v)[0]))},
 'Pumpkin kicked off a balcony': {'a': lambda v: fall_t(v['h']), 'b': lambda v: v['v']*fall_t(v['h'])},
 'Boulder off a skyscraper': {'a': lambda v: fall_t(v['h']), 'b': lambda v: v['v']*fall_t(v['h']), 'c': lambda v: -math.sqrt(2*g*v['h'])},
 'Leap to the dumpster': {'a': lambda v: fall_t(v['h']), 'b': lambda v: v['v']*fall_t(v['h']), 'c': lambda v: -math.sqrt(2*g*v['h'])},
 'Jumping off a train car': {'a': lambda v: fall_t(v['h']), 'b': lambda v: v['v']*fall_t(v['h']), 'c': lambda v: -g*fall_t(v['h']), 'd': lambda v: math.hypot(v['v'], g*fall_t(v['h']))},
 'Hawkeye’s arrow drops': {'a': lambda v: fall_t(v['yc']/100), 'b': lambda v: v['d']/fall_t(v['yc']/100)},
 'Pumpkin chunkin’ target': {'a': lambda v: fall_t(v['h']), 'b': lambda v: v['d']/fall_t(v['h'])},
 'Package from a drone': {'a': lambda v: math.sqrt((2*v['v'])**2 - v['v']**2)/g, 'b': lambda v: ((2*v['v'])**2 - v['v']**2)/(2*g)},
 'Water over Victoria Falls': {'a': lambda v: fall_t(v['h']), 'b': lambda v: v['v']*fall_t(v['h']), 'c': lambda v: math.hypot(v['v'], g*fall_t(v['h']))},
 'Baseball off the Washington Monument': {'a': lambda v: v['v']*fall_t(v['h']), 'b': lambda v: math.hypot(v['v'], g*fall_t(v['h'])), 'c': lambda v: deg(math.atan2(g*fall_t(v['h']), v['v']))},
 'Pushing a crate on a smooth floor': {'a': lambda v: v['m']*g, 'b': lambda v: v['F']/v['m']},
 'Pulling a block at constant velocity': {'a': lambda v: v['F'], 'b': lambda v: v['F']/v['m']/g},
 'Will the file cabinet move?': {'a': lambda v: v['mus']*v['m']*g, 'b': lambda v: v['F']},
 'Scale in an elevator speeding up': {'a': lambda v: v['m']*g + v['m']*v['a']},
 'Elevator going down, slowing': {'a': lambda v: v['m']*g + v['m']*v['a']},
 'Curling stone slowing down': {'a': lambda v: v['m']*v['a'], 'b': lambda v: v['m']*v['a']/(v['m']*g)},
 'Pulling a suitcase at an angle': {'a': lambda v: v['m']*g - v['F']*C(90 - v['th']), 'b': lambda v: (v['F']*S(90 - v['th']) - v['muk']*(v['m']*g - v['F']*C(90 - v['th'])))/v['m']},
 'Pushing down on a mop bucket': {'a': lambda v: v['m']*g + v['F']*S(v['th']), 'b': lambda v: v['mus']*(v['m']*g + v['F']*S(v['th'])), 'c': lambda v: v['F']*C(v['th'])},
 'Two blocks pulled by a rope': {'a': tb_a, 'b': lambda v: v['F'] - v['muk']*v['mB']*g - v['mB']*tb_a(v)},
 'Holding a book against the wall': {'a': lambda v: (v['m']*g - v['F']*S(v['th']))/(v['F']*C(v['th']))},
 'Two blocks, pulled at an angle': {'a': lambda v: tba(v)[0], 'b': lambda v: tba(v)[1], 'c': lambda v: tba(v)[2], 'd': lambda v: tba(v)[3]},
 'Sled on a frictionless hill': {'a': lambda v: v['m']*g*S(v['th']), 'b': lambda v: v['m']*g*C(v['th']), 'c': lambda v: g*S(v['th'])},
 'Pushing a sofa up a ramp': {'a': lambda v: v['m']*g*S(v['th']) + v['muk']*v['m']*g*C(v['th'])},
 'Finding friction from a sliding crate': {'a': lambda v: v['m']*g*S(v['th']), 'b': lambda v: v['m']*g*C(v['th']), 'c': lambda v: v['m']*(g*S(v['th']) - v['a']), 'd': lambda v: (g*S(v['th']) - v['a'])/(g*C(v['th']))},
 'Buckets over a pulley': {'a': lambda v: (v['m2'] - v['m1'])*g/(v['m1'] + v['m2']), 'b': lambda v: v['m1']*(g + (v['m2'] - v['m1'])*g/(v['m1'] + v['m2']))},
 'Block on a table pulled by a hanging block': {'a': lambda v: table(v)[0], 'b': lambda v: table(v)[1]},
 'Pushing a crate up a ramp horizontally': {'a': lambda v: pushramp(v)[0], 'b': lambda v: pushramp(v)[1]},
 'Squashing a bug on the windshield': {'a': lambda v: (v['Fp'] + v['m']*g*S(v['th']))/(v['Fn'] - v['m']*g*C(v['th']))},
 'Ramp block and hanging block': {'a': lambda v: rh(v)[0], 'b': lambda v: rh(v)[1]},
 'Double-ramp wedge': {'a': lambda v: wedge(v)[0], 'b': lambda v: wedge(v)[1], 'c': lambda v: wedge(v)[2], 'd': lambda v: wedge(v)[3]},
}

# The colleagues' original numbers and their answer keys, checked with the same reference functions.
ORIG = [
 ('Train at constant speed', {'v': 25, 'd': 5000}, {'a': 200}), ('Train at constant speed', {'v': 20, 'd': 6100}, {'a': 305}),
 ('Hinata’s spike', {'h': 3.5, 'v0': 15}, {}), ('The Flash catches a falling phone', {'h': 19.6, 'd': 30}, {}),
 ('Sprint out, walk back', {'d': 50, 't1': 8, 't2': 40}, {'a': 6.25, 'b': -1.25, 'd': 2.08}),
 ('Hopping kangaroo', {'v': 65, 'tm': 3.2, 'dk': 0.25}, {'a': 18.1, 'b': 3470, 'c': 13.8}),
 ('Late for the wedding', {'D': 10, 'v1': 5}, {'a': 35.0}), ('Dog running between owners', {'vo': 1.3, 'vd': 2.7, 's': 8.2}, {'a': 8.52}),
 ('Average speed over two equal legs', {'d': 2, 'v1': 0.4, 'v2': 0.1}, {'a': 25, 'b': 0.16}),
 ('Toy car pursuit', {'v1': 0.15, 'td': 2, 'v2': 0.25}, {'a': 5, 'b': 0.75}),
 ('Will the car hit the obstacle?', {'v': 30, 'D': 80, 'tr': 0.75, 'a': 6}, {'b': 14.5}),
 ('Dropped lemon', {'h': 3.15}, {'a': 0.80, 'b': 7.86}), ('Seagull drops a clam', {'h': 17}, {'a': 18.3}),
 ('Trampoline jump', {'v0': 6.5}, {'a': 0.663, 'b': 2.15, 'c': 1.33}), ('Volcanic lava bomb', {'v0': 28, 't1': 1}, {}),
 ('Ruler-drop reaction time', {'dc': 12}, {'a': 0.156}), ('Sandbag from a rising balloon', {'v0': 6.5, 'h': 20}, {'a': 22.2, 'b': 2.79}),
 ('Two chestnuts land together', {'H': 10, 'd1': 2.5}, {'a': 10.5}),
 ('Pumpkin kicked off a balcony', {'v': 18, 'h': 19.6}, {'a': 2.00, 'b': 36.0}), ('Boulder off a skyscraper', {'h': 60, 'v': 18.5}, {'a': 3.50, 'b': 64.7, 'c': -34.3}),
 ('Leap to the dumpster', {'v': 9.5, 'h': 8}, {'a': 1.28, 'b': 12.1, 'c': -12.5}), ('Jumping off a train car', {'h': 6, 'v': 8}, {'a': 1.11, 'b': 8.85, 'c': -10.9, 'd': 13.5}),
 ('Hawkeye’s arrow drops', {'d': 15, 'yc': 52}, {'a': 0.326, 'b': 46.1}), ('Pumpkin chunkin’ target', {'h': 9, 'd': 3.5}, {'a': 1.35, 'b': 2.58}),
 ('Package from a drone', {'v': 6.8}, {'a': 1.20, 'b': 7.08}), ('Water over Victoria Falls', {'v': 3.6, 'h': 108}, {'a': 4.69, 'b': 16.9, 'c': 46.2}),
 ('Baseball off the Washington Monument', {'v': 5, 'h': 169.2}, {'a': 29.4, 'b': 57.8, 'c': 85.0}),
 ('Pushing a crate on a smooth floor', {'m': 14, 'F': 49}, {'a': 137, 'b': 3.50}), ('Pulling a block at constant velocity', {'m': 6.5, 'F': 19.1}, {'a': 19.1, 'b': 0.300}),
 ('Will the file cabinet move?', {'m': 25, 'mus': 0.42, 'F': 95}, {'a': 103, 'b': 95}), ('Scale in an elevator speeding up', {'m': 58, 'a': 1.6}, {'a': 662}),
 ('Elevator going down, slowing', {'m': 68, 'a': 2.15}, {'a': 813}), ('Curling stone slowing down', {'m': 18, 'a': 1.45}, {'a': 26.1, 'b': 0.148}),
 ('Pulling a suitcase at an angle', {'m': 22, 'mus': 0.38, 'muk': 0.25, 'F': 95, 'th': 32}, {'a': 165, 'b': 1.78}),
 ('Pushing down on a mop bucket', {'m': 16, 'F': 80, 'th': 28, 'mus': 0.5}, {'a': 195, 'b': 97.3, 'c': 70.6}),
 ('Two blocks pulled by a rope', {'mA': 5, 'mB': 9, 'muk': 0.22, 'F': 65}, {'a': 2.48, 'b': 23.2}),
 ('Holding a book against the wall', {'m': 2, 'F': 40, 'th': 20}, {'a': 0.158}),
 ('Two blocks, pulled at an angle', {'mA': 4, 'mB': 8, 'muk': 0.25, 'F': 70, 'th': 30}, {'a': 39.2, 'b': 43.5, 'c': 3.33, 'd': 23.1}),
 ('Sled on a frictionless hill', {'m': 9, 'th': 22}, {'a': 33.1, 'b': 81.9, 'c': 3.67}), ('Pushing a sofa up a ramp', {'m': 35, 'th': 20, 'muk': 0.3}, {'a': 214}),
 ('Finding friction from a sliding crate', {'m': 11, 'th': 34, 'a': 2.85}, {'a': 60.3, 'b': 89.5, 'c': 29.0, 'd': 0.324}),
 ('Buckets over a pulley', {'m1': 4.2, 'm2': 6.8}, {'a': 2.32, 'b': 50.9}), ('Block on a table pulled by a hanging block', {'mA': 7, 'muk': 0.2, 'mB': 3}, {'a': 1.57, 'b': 24.7}),
 ('Pushing a crate up a ramp horizontally', {'m': 12, 'th': 25, 'muk': 0.2, 'F': 120}, {'a': 157, 'b': 2.29}),
 ('Squashing a bug on the windshield', {'th': 25, 'Fn': 50, 'Fp': 15, 'm': 0.5}, {'a': 0.375}),
 ('Ramp block and hanging block', {'mA': 10, 'th': 30, 'mus': 0.25, 'muk': 0.15, 'mB': 2}, {'a': 1.39, 'b': 22.4}),
 ('Double-ramp wedge', {'mA': 10, 'tA': 15, 'mB': 7.5, 'tB': 45}, {'a': 25.4, 'b': 52.0, 'c': 0.516, 'd': 41.9}),
]

d = json.load(open('/tmp/vet.json'))
bad = checked = 0; missing = set(); seen = set()
for q in d['num']:
    if not q['id'].startswith('cw-'): continue
    seen.add(q['title']); ref = R.get(q['title'])
    if ref is None: missing.add(q['title']); continue
    for s in q['samples']:
        for p in s['parts']:
            f = ref.get(p['l'])
            if f is None: missing.add(q['title'] + ' ' + p['l']); continue
            want = f(s['vars']); got = p['v']; checked += 1
            if got is None or abs(want - got) > 1e-6*max(1, abs(want)):
                bad += 1
                if bad < 25: print('MISMATCH', q['title'], p['l'], s['vars'], 'engine', got, 'ref', want)
print('engine vs reference:', checked, 'checks,', bad, 'mismatches; missing refs:', sorted(missing))
kb = 0
for title, v, key in ORIG:
    for l, want in key.items():
        got = R[title][l](v)
        if abs(got - want) > 0.011*max(abs(want), 0.05) + 0.006: kb += 1; print('KEY DIFFERS', title, l, 'key', want, 'ref', round(got, 4))
print('original answer keys checked:', sum(len(k) for _, _, k in ORIG), 'differences:', kb)
