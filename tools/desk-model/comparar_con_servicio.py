"""Compara la RESPUESTA COMPLETA del modelo de escritorio con la del servicio compilado.
Normalización aplicada (única): se omite dataVersion (el modelo no lo emite) y la clave certainty cuando es nula en candidatas parciales.
Todo lo demás (input, checks, brand.status, brand.reasons, candidates con overlaps, conflicts, provenance) se compara por igualdad exacta."""
import importlib.util, itertools, json, os, random, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
def load(path, name):
    spec = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
vig = load(os.path.join(HERE, 'spec_modelo_vigente.py'), 'vigente')
his = load(os.path.join(HERE, 'historico', 'spec_v10.historico.py'), 'historico')
J = lambda rel: json.load(open(os.path.join(ROOT, rel), encoding='utf-8'))

def service(data, inputs):
    with tempfile.TemporaryDirectory() as t:
        dp, ip = os.path.join(t, 'd.json'), os.path.join(t, 'i.json')
        json.dump(data, open(dp, 'w')); json.dump(inputs, open(ip, 'w'))
        return json.loads(subprocess.run(['node', os.path.join(HERE, 'ts_dump.js'), dp, ip], capture_output=True, text=True, check=True).stdout)

def norm(x):
    x = json.loads(json.dumps(x)); x.pop('dataVersion', None)
    for c in x['brand']['candidates']:
        if c.get('certainty') is None: c.pop('certainty', None)
    return x

def compare(label, data, inputs, models):
    ts = service(data, inputs)
    for name, mod in models:
        ev = mod.make_evaluator(data)
        diffs = [s for s, t in zip(inputs, ts) if norm(ev(s)) != norm(t)]
        print(f"{label:34} {name:10} entradas={len(inputs):6} respuestas completas distintas={len(diffs)} {diffs[:3] if diffs else ''}")

brands = J('docs/datos/card-brands.draft-0.8.json')
cases = J('docs/datos/card-validation-cases.draft-0.8.json')
synth = J('docs/datos/sinteticos/card-identified-rule.synthetic.json')
models = [('vigente', vig), ('histórico', his)]

random.seed(11)
inputs = [''.join(t) for L in range(1, 5) for t in itertools.product('0123456789', repeat=L)]
ranges = [(r['from'], r['to']) for b in brands['redes'] for r in b['rangos']]
for _ in range(30000):
    f, t = random.choice(ranges); base = f if random.random() < 0.5 else t
    inputs.append((base + ''.join(random.choice('0123456789') for _ in range(random.randint(0, 19 - len(base)))))[:19])
inputs += ['', ' - ', '4242a4242', '12345678901234567890']
compare('datos aprobados: barrido+muestras', brands, inputs, models)
compare('datos aprobados: 91 casos', brands, [c['entrada'] for c in cases['casos'] if c.get('tipoEntrada')], models)
compare('fixture sintético SI01–SI12', synth, [c['entrada'] for c in synth['casos']], models)

# Conjunto diferencial (temporal, no forma parte del proyecto): una misma marca con una entrada coincidente y otra parcial
# cuyo solape es aplicable al número. Aísla la diferencia entre la condición 5 histórica y la vigente.
diff = {"dataVersion": "diferencial", "politicaEstructural": {"minimoDigitos": 10, "maximoDigitos": 19}, "redes": [
  {"id": "dif-a", "longitudes": [16], "rangos": [
    {"id": "dif-a-8", "from": "8", "to": "8", "certeza": "verified-primary", "alcance": "global", "fuentes": ["D"], "conflictos": [], "solapesFueraDeAlcance": []},
    {"id": "dif-a-812", "from": "812", "to": "812", "certeza": "verified-primary", "alcance": "global", "fuentes": ["D"], "conflictos": [],
     "solapesFueraDeAlcance": [{"id": "dif-x", "red": "dif-x", "from": "8", "to": "8", "fuente": "D", "certeza": "secondary"}]}]}]}
compare('conjunto diferencial (entrada "8")', diff, ['8', '81', '812', '9'], models)
print('estado de "8": servicio =', service(diff, ['8'])[0]['brand']['status'], '| vigente =', vig.make_evaluator(diff)('8')['brand']['status'], '| histórico =', his.make_evaluator(diff)('8')['brand']['status'])
