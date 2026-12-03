"""Pruebas específicas de presentación en el modelo de escritorio (NO son pruebas de una interfaz).
Ejecuta: (A) PM01–PM16, (B) prioridad de causas de M4 con todas las permutaciones de brand.reasons,
(C) alineación de PR01 y PR10 con los motivos reales del servicio, (D) mutantes de control."""
import copy, importlib.util, itertools, json, os, subprocess, sys, tempfile, types
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
def load(path):
    spec = importlib.util.spec_from_file_location('p', path); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
J = lambda rel: json.load(open(os.path.join(ROOT, rel), encoding='utf-8'))
def service(data, inputs):
    with tempfile.TemporaryDirectory() as t:
        json.dump(data, open(t + '/d.json', 'w')); json.dump(inputs, open(t + '/i.json', 'w'))
        return json.loads(subprocess.run(['node', os.path.join(HERE, 'ts_dump.js'), t + '/d.json', t + '/i.json'], capture_output=True, text=True, check=True).stdout)
SRC = open(os.path.join(HERE, 'presentacion_modelo.py'), encoding='utf-8').read()
def mod(src):
    m = types.ModuleType('m'); exec(compile(src, 'm', 'exec'), m.__dict__); return m
P = mod(SRC)
brands = J('docs/datos/card-brands.draft-0.8.json'); names = {b['id']: b['nombre'] for b in brands['redes']}
fails = 0
def report(label, total, bad, detail=''):
    global fails; fails += bad
    print(f'{label:62} casos={total:5} fallos={bad} {detail}')

# A. PM01–PM16 (longitud mixta), con el servicio compilado
fx = J('docs/datos/sinteticos/card-presentation-mixed-length.synthetic.json')
nm = {b['id']: b['nombre'] for b in fx['redes']}
out = service(fx, [c['entrada'] for c in fx['casos']])
badA = [c['id'] for c, r in zip(fx['casos'], out) if P.render(r, nm) != c['esperado']]
report('A. PM01–PM16 (longitud mixta)', len(fx['casos']), len(badA), badA)

# B. causa de M4: todas las permutaciones de brand.reasons
co = J('docs/datos/sinteticos/card-presentation-cause-order.synthetic.json')
base = service(brands, [co['entradaBase']])[0]
def check_cause(module):
    bad = []; perms = 0
    for c in co['casos']:
        ref = None
        for perm in itertools.permutations(c['reasons']):
            r = copy.deepcopy(base); r['brand']['reasons'] = list(perm); perms += 1
            o = module.render(r, names)
            if o['marca'] != c['esperadoMarca']: bad.append((c['id'], list(perm)))
            full = json.dumps(o, ensure_ascii=False, sort_keys=True)
            if ref is None: ref = full
            elif full != ref: bad.append((c['id'], 'respuesta completa depende del orden'))
    return bad, perms
bad, perms = check_cause(P)
report('B. causa de M4 invariante al orden de brand.reasons', len(co['casos']), len(bad), f'(permutaciones evaluadas: {perms})')

# C. alineación de PR01 y PR10 con los motivos reales del servicio
badC = []
for a in co['alineacionConElServicio']:
    r = service(brands, [a['entrada']])[0]
    if r['brand']['reasons'] != a['motivosDelServicio']: badC.append((a['id'], 'motivos', r['brand']['reasons']))
    o = P.render(r, names)
    for k, v in a['esperado'].items():
        if o[k] != v: badC.append((a['id'], k))
report('C. PR01 y PR10 alineados con los motivos reales', len(co['alineacionConElServicio']), len(badC), badC)

# D. mutantes de control
old = "    if alcances: return f', con alcance limitado ({alcances[0]})'\n    if 'not-verified-primary:official-scope-limited' in conj: return ', con evidencia de alcance limitado'\n    if 'not-verified-primary:secondary' in conj: return ', respaldada por fuentes secundarias'\n    return ''"
assert old in SRC
mut1 = SRC.replace(old, "    c = ''\n    for r in reasons:\n        if r == 'not-verified-primary:secondary': c = ', respaldada por fuentes secundarias'\n        elif r == 'not-verified-primary:official-scope-limited': c = ', con evidencia de alcance limitado'\n        elif r.startswith('scope-limited:'): c = f\", con alcance limitado ({r.split(':',1)[1]})\"\n    return c")
b1, _ = check_cause(mod(mut1)); print(f'D1. mutante «gana la última razón» (dependiente del orden) -> fallos detectados: {len(b1)}')
mut2 = SRC.replace(old, "    if 'not-verified-primary:secondary' in conj: return ', respaldada por fuentes secundarias'\n    if 'not-verified-primary:official-scope-limited' in conj: return ', con evidencia de alcance limitado'\n    return ''")
b2, _ = check_cause(mod(mut2)); print(f'D2. mutante «prioridad invertida» -> fallos detectados: {len(b2)}')
print('RESULTADO GLOBAL:', 'sin fallos' if fails == 0 and b1 and b2 else 'HAY FALLOS')
sys.exit(1 if fails or not (b1 and b2) else 0)
