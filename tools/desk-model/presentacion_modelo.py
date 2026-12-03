"""MODELO DE ESCRITORIO DE PRESENTACIÓN. NO es la interfaz ni código de producción.
Aplica la matriz propuesta en docs/06-matriz-presentacion-propuesta.md a un resultado del servicio, solo para
comprobar que las expectativas de texto propuestas son coherentes con la matriz. Lee el resultado; no lo modifica."""

REDES = {'rupay': 'RuPay', 'troy': 'Troy', 'dankort': 'Dankort', 'gpn': 'otra red (GPN)'}
CONFLICTOS = {
    'C1': 'Aviso: el prefijo 55 figura también para Diners Club en una fuente secundaria. Está pendiente de verificar.',
    'C2': 'Aviso: este intervalo figura para Discover y para UnionPay en fuentes públicas. Está pendiente de verificar.',
    'C4': 'Aviso: el subrango 300–305 de Diners Club no está verificado.',
    'C6': 'Aviso: el prefijo 81 figura también para RuPay en una fuente secundaria. La atribución de rangos está pendiente.',
}
K1 = 'Dígito de control correcto. No confirma que la tarjeta exista ni que pueda utilizarse.'
K3 = 'No supera la comprobación de Luhn.'

def lista(nombres):
    if len(nombres) == 1: return nombres[0]
    return ', '.join(nombres[:-1]) + ' y ' + nombres[-1]

def causa_provisional(reasons):
    """Causa breve de M4 con prioridad DETERMINISTA, independiente del orden de brand.reasons.
    Prioridad: 1) scope-limited:<alcance> (alcance literal; si hay varios, el menor por orden alfabético);
    2) not-verified-primary:official-scope-limited; 3) not-verified-primary:secondary; 4) sin causa.
    Los conflictos y los solapes no son causas: se muestran en Avisos y no se repiten aquí."""
    conj = set(reasons)
    alcances = sorted(r.split(':', 1)[1] for r in conj if r.startswith('scope-limited:'))
    if alcances: return f', con alcance limitado ({alcances[0]})'
    if 'not-verified-primary:official-scope-limited' in conj: return ', con evidencia de alcance limitado'
    if 'not-verified-primary:secondary' in conj: return ', respaldada por fuentes secundarias'
    return ''

def render(result, nombres):
    inp, ch, br = result['input'], result['checks'], result['brand']
    out = {'entrada': None, 'marca': None, 'luhn': None, 'avisos': [], 'avisosPrefijo': None}
    st = inp['status']
    if st == 'structurally-invalid':
        e = inp['error']
        out['entrada'] = (f"Carácter no permitido en la posición {e['index'] + 1}. Use solo dígitos, espacios o guiones."
                          if e['kind'] == 'forbidden-character' else 'Hay más de 19 dígitos.')
        return out                      # E1 y E2: exclusivos
    if st == 'empty':
        out['entrada'] = 'Introduzca el número de la tarjeta.'
        return out                      # E3: exclusivo
    cands = br['candidates']
    matches = [c for c in cands if c['role'] == 'match']
    partials = [c for c in cands if c['role'] == 'partial']
    N = lambda c: nombres[c['brand']]
    # Entrada
    if st == 'incomplete':
        out['entrada'] = 'Faltan dígitos para cumplir la política (mínimo 10).'          # E4
    elif not matches:
        out['entrada'] = 'Cumple la política. Sin marca determinada: no se comprueba la longitud por marca.'   # E8, antes de los segmentos
    else:
        by = ch['lengthByBrand']['byCandidate']
        I = [nombres[b] for b in sorted(by) if by[b] == 'incomplete']
        F = [nombres[b] for b in sorted(by) if by[b] == 'fail']
        P = [nombres[b] for b in sorted(by) if by[b] == 'pass']
        if not I and not F:
            out['entrada'] = f'La longitud es compatible con {lista(P)}.'                # E7
        else:
            seg = ['Cumple la política.']
            if I: seg.append(f'Faltan dígitos para la longitud de {lista(I)}.')           # E5
            if F: seg.append(f'La longitud no coincide con la de {lista(F)}.')            # E6
            if P: seg.append(f'La longitud es compatible con {lista(P)}.')                # E9
            out['entrada'] = ' '.join(seg)
    # Marca
    s = br['status']
    if s == 'unknown':
        out['marca'] = 'Marca no reconocida en el alcance actual. No significa que el número sea inválido.'
    elif s == 'indeterminate':
        if 'prefix-incomplete' in br['reasons']:
            base = 'Marca aún no determinada. Siga introduciendo dígitos.'
            out['marca'] = base + (f" Posibles: {lista([N(c) for c in partials])}." if partials else '')
        else:
            B = [N(c) for c in partials]
            out['marca'] = (f"Marca aún no determinada. Por ahora coincide con {N(matches[0])}, pero "
                            f"{lista(B)} {'sigue siendo posible' if len(B) == 1 else 'siguen siendo posibles'}.")
    elif s == 'provisional':
        causa = causa_provisional(br['reasons'])
        out['marca'] = f"Marca provisional: {N(matches[0])}{causa}. No está confirmada."
    elif s == 'ambiguous':
        n = [N(c) for c in matches]
        out['marca'] = f"Varias marcas posibles: {lista(n)}. El número coincide con {'ambas' if len(n) == 2 else 'todas'}."
    elif s == 'identified':
        raise ValueError('identified: sin texto aprobado (decisión D7)')
    # Luhn
    lu = ch['luhn']
    if lu['status'] == 'pass':
        out['luhn'] = K1
    elif lu['status'] == 'fail':
        by = ch['lengthByBrand'].get('byCandidate', {})
        I = [nombres[b] for b in sorted(by) if by[b] == 'incomplete']
        F = [nombres[b] for b in sorted(by) if by[b] == 'fail']
        P = [b for b in by if by[b] == 'pass']
        if I and not P:
            out['luhn'] = f'No concluyente: faltan dígitos para la longitud de {lista(I)}.'
            if F: out['luhn'] += f' Para {lista(F)}, la longitud ya no coincide.'          # K2 mixto
        else:
            out['luhn'] = K3
    # lu not-run: sin línea (K4 oculto cuando E4 ya lo comunica)
    # Avisos: conflictos visibles; solapes en control expandible, sin descartar ninguno
    conf = sorted({k for c in cands for k in c['conflicts']})
    for k in conf:
        if k not in CONFLICTOS: raise ValueError(f'conflicto sin texto: {k}')
        out['avisos'].append(CONFLICTOS[k])
    pares = sorted({(o['red'], o['estado']) for c in cands for o in c['overlaps']}, key=lambda p: (p[0], 0 if p[1] == 'match' else 1))
    lineas = []
    for red, estado in pares:
        rv = REDES.get(red, red)
        lineas.append(f'Aviso: este prefijo también aparece en fuentes para {rv}. Es una advertencia de prefijo, no una colisión confirmada.' if estado == 'match'
                      else f'Aviso: con más dígitos, el número podría coincidir con un prefijo de {rv}. Es una advertencia, no una colisión confirmada.')
    if lineas:
        out['avisosPrefijo'] = {'etiqueta': f'Avisos de prefijo ({len(lineas)})', 'lineas': lineas}
    return out
