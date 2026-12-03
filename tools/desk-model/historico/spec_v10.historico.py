# HISTÓRICO, NO NORMATIVO. Copia inmutable del modelo de escritorio v10 (2026-10-12).
# Semántica distinta de §7.4 en la condición 5 de identified: solo miraba los solapes de las entradas que coinciden.
# No usar como referencia. La versión vigente es tools/desk-model/spec_modelo_vigente.py.
"""Modelo de escritorio, contrato draft-0.8 con la regla de identified alineada con §7.4 (NO es el servicio)."""
import json
RANK = {'secondary': 0, 'official-scope-limited': 1, 'verified-primary': 2}

def luhn(d):
    s = 0
    for i, ch in enumerate(reversed(d)):
        n = int(ch)
        if i % 2 == 1:
            n *= 2
            if n > 9: n -= 9
        s += n
    return s % 10 == 0

def m_match(d, f, t):
    n = len(f); return len(d) >= n and f <= d[:n] <= t
def m_partial(d, f, t):
    n = len(f); k = len(d); return 0 < k < n and f[:k] <= d <= t[:k]

def make_evaluator(D):
    MIN_D = D['politicaEstructural']['minimoDigitos']; MAX_D = D['politicaEstructural']['maximoDigitos']
    BR = {b['id']: b for b in D['redes']}
    RANGES = []
    for b in D['redes']:
        for r in b['rangos']:
            assert len(r['from']) == len(r['to'])
            RANGES.append(dict(id=r['id'], brand=b['id'], f=r['from'], t=r['to'], cert=r['certeza'],
                               alcance=r.get('alcance', 'global'), fuentes=r['fuentes'],
                               conflicts=r['conflictos'], overlaps=r['solapesFueraDeAlcance']))

    def lenst(n, lens):
        if n in lens: return 'pass'
        if any(l > n for l in lens): return 'incomplete'
        return 'fail'

    def evaluate(text):
        # 1) estructura
        for i, ch in enumerate(text):
            if ch not in '0123456789 -':
                return {'input': {'status': 'structurally-invalid', 'error': {'kind': 'forbidden-character', 'index': i}},
                        'checks': {'structure': 'fail', 'lengthPolicy': {'status': 'not-run'}, 'lengthByBrand': {'status': 'not-run'}, 'luhn': {'status': 'not-run', 'notRunReason': 'input-invalid'}},
                        'brand': {'status': 'not-evaluated', 'candidates': [], 'reasons': []}}
        d = ''.join(c for c in text if c.isdigit()); n = len(d)
        if n > MAX_D:
            return {'input': {'status': 'structurally-invalid', 'error': {'kind': 'too-long', 'max': MAX_D}},
                    'checks': {'structure': 'fail', 'lengthPolicy': {'status': 'fail'}, 'lengthByBrand': {'status': 'not-run'}, 'luhn': {'status': 'not-run', 'notRunReason': 'input-invalid'}},
                    'brand': {'status': 'not-evaluated', 'candidates': [], 'reasons': []}}
        if n == 0:
            return {'input': {'status': 'empty', 'digitCount': 0},
                    'checks': {'structure': 'not-run', 'lengthPolicy': {'status': 'not-run'}, 'lengthByBrand': {'status': 'not-run'}, 'luhn': {'status': 'not-run', 'notRunReason': 'input-empty'}},
                    'brand': {'status': 'not-evaluated', 'candidates': [], 'reasons': []}}
        in_status = 'incomplete' if n < MIN_D else 'complete'
        lp = 'incomplete' if n < MIN_D else 'pass'
        # 2) coincidencias y parciales por marca
        matched, partial = {}, {}
        for r in RANGES:
            if m_match(d, r['f'], r['t']): matched.setdefault(r['brand'], []).append(r)
            elif m_partial(d, r['f'], r['t']): partial.setdefault(r['brand'], []).append(r)
        cands = []
        for b in sorted(set(matched) | set(partial)):
            rs = matched.get(b, [])
            cert = min((r['cert'] for r in rs), key=lambda c: RANK[c]) if rs else None
            conflicts = sorted({c for r in rs for c in r['conflicts']})
            brand_ranges = [r for r in RANGES if r['brand'] == b and (m_match(d, r['f'], r['t']) or m_partial(d, r['f'], r['t']))]
            adv = sorted({(o['red'], o['certeza'], 'match' if m_match(d, o['from'], o['to']) else 'partial')
                          for r in brand_ranges for o in r['overlaps']
                          if m_match(d, o['from'], o['to']) or m_partial(d, o['from'], o['to'])})
            prov = [{'rangeId': r['id'], 'certeza': r['cert'], 'alcance': r['alcance'], 'fuentes': r['fuentes']} for r in rs]
            cands.append({'brand': b, 'role': 'match' if rs else 'partial', 'certainty': cert, 'conflicts': conflicts,
                          'overlaps': [{'red': a, 'certeza': c, 'estado': e} for a, c, e in adv], 'provenance': prov,
                          'length': lenst(n, BR[b]['longitudes']) if rs else None, 'rs': rs})
        M = [c for c in cands if c['role'] == 'match']
        P = [c for c in cands if c['role'] == 'partial']
        reasons = []
        # 3) estado de marca, en el orden de §7.4
        if len(M) >= 2:
            status = 'ambiguous'; reasons.append('overlapping-match')
        elif len(M) == 1:
            c = M[0]
            if P:                                     # paso a): otra marca parcial -> indeterminate
                status = 'indeterminate'; reasons.append('other-brand-may-match:' + ','.join(p['brand'] for p in P))
            else:                                     # paso b): cinco condiciones de identified
                rs = c['rs']
                cond3 = all(r['cert'] == 'verified-primary' and r['alcance'] == 'global' for r in rs)
                cond4 = not any(r['conflicts'] for r in rs)
                matched_ovl = [o for r in rs for o in r['overlaps'] if m_match(d, o['from'], o['to'])]
                partial_ovl = [o for r in rs for o in r['overlaps'] if m_partial(d, o['from'], o['to'])]
                cond5 = not matched_ovl and not partial_ovl
                if cond3 and cond4 and cond5:         # paso c): todas se cumplen
                    status = 'identified'
                else:                                 # paso d): provisional con razones
                    status = 'provisional'
                    if not cond3:
                        if c['certainty'] != 'verified-primary':
                            reasons.append('not-verified-primary:' + c['certainty'])
                        else:
                            reasons.append('scope-limited:' + min((r['alcance'] for r in rs)))
                    if c['conflicts']: reasons.append('pending-conflict:' + ','.join(c['conflicts']))
                    # advertencias independientes: coincidencia directa y posibilidad de coincidencia parcial
                    reasons += ['overlap-out-of-scope:' + o['red'] + ':' + o['certeza'] for o in c['overlaps'] if o['estado'] == 'match']
                    reasons += ['overlap-partial-out-of-scope:' + o['red'] + ':' + o['certeza'] for o in c['overlaps'] if o['estado'] == 'partial']
        else:
            if P:
                status = 'indeterminate'; reasons.append('prefix-incomplete')
            else:
                status = 'unknown'; reasons.append('no-known-rule')
        lb = {c['brand']: c['length'] for c in M}
        if M:
            lbs = 'pass' if 'pass' in lb.values() else ('incomplete' if 'incomplete' in lb.values() else 'fail')
            lbc = {'status': lbs, 'byCandidate': lb}
        else:
            lbc = {'status': 'not-run'}
        luhn_res = {'status': 'pass' if luhn(d) else 'fail'} if in_status == 'complete' else {'status': 'not-run', 'notRunReason': 'input-incomplete'}
        return {'input': {'status': in_status, 'digitCount': n},
                'checks': {'structure': 'pass', 'lengthPolicy': {'status': lp}, 'lengthByBrand': lbc, 'luhn': luhn_res},
                'brand': {'status': status,
                          'candidates': [{k: c[k] for k in ('brand', 'role', 'certainty', 'conflicts', 'overlaps', 'provenance')} for c in cands],
                          'reasons': reasons}}
    return evaluate

if __name__ == '__main__':
    import sys
    D = json.load(open('/Users/no/Desktop/Project/Polymorph/docs/datos/card-brands.draft-0.8.json', encoding='utf-8'))
    ev = make_evaluator(D)
    for t in sys.argv[1:]:
        print(repr(t), json.dumps(ev(t), ensure_ascii=False)[:300])
