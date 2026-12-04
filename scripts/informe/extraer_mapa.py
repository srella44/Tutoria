# Genera src/lib/informe/mapa.ts a partir de la plantilla «Informe trimestrau» (decisión 0034).
#
#   python3 -I scripts/informe/extraer_mapa.py RUTA/plantilla.pdf > src/lib/informe/mapa.ts
#
# La plantilla NO está en el repositorio (es del centro): el tutor la carga en la app. Este script solo mide la
# cuadrícula (líneas y rectángulos) y lee los textos de los indicadores. Coordenadas PDF (origen abajo-izquierda).
# Necesita pdfplumber (pip install pdfplumber).
import sys, json, re
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import pdfplumber
from taules import components

GRIS = (0.8549, 0.8, 0.7882)
BLOCS = {  # nombre en la plantilla → (id, sección)
    'Un madeish': ('unMadeish', 'transversal'), 'Damb es auti': ('dambEsAuti', 'transversal'),
    'Coma ciutadan o ciutadana': ('ciutadan', 'transversal'), 'Orde personau': ('ordePersonau', 'transversal'),
    'Apréner': ('aprener', 'transversal'),
    (5, 'Escotar'): ('escotar', 'linguistic'), (5, 'Parlar'): ('parlar', 'linguistic'),
    (6, 'Liéger'): ('lieger', 'linguistic'), (7, 'Escríuer'): ('escriuer', 'linguistic'),
    (8, 'Escotar'): ('leEscotar', 'lengues'), (8, 'Liéger'): ('leLieger', 'lengues'),
    (8, 'Parlar'): ('leParlar', 'lengues'), (8, 'Escríuer'): ('leEscriuer', 'lengues'),
    'En entorn naturau, sociau e culturau': ('entorn', 'entorn'), 'Damb es matematiques': ('matematiques', 'matematiques'),
    'Interpretaci on, produccion e creacion': ('interpretacion', 'artistic'), 'En percéber e escotar': ('percebre', 'artistic'),
    'Quan hèsqui activitat fisica e jògui': ('fisica', 'fisica'),
}
NOMS = {'Interpretaci on, produccion e creacion': 'Interpretacion, produccion e creacion'}
MATERIES = {5: ['aranes', 'catalan', 'castelhan'], 6: ['aranes', 'catalan', 'castelhan'], 7: ['aranes', 'catalan', 'castelhan'],
            8: ['frances', 'angles'], 11: ['musica', 'plastica']}
# Separación vertical de las cajas Satisfaccion/Milhora: x → [izquierda, derecha]
PARTICIONS = {4: (421.1, ['alumnat', 'mestres']), 8: (401.2, ['frances', 'angles']), 11: (430.3, ['musica', 'plastica'])}

def r2(v): return round(v, 2)

def words_in(ws, x0, x1, t0, t1):
    sel = [w for w in ws if x0 < (w['x0'] + w['x1']) / 2 < x1 and t0 < (w['top'] + w['bottom']) / 2 < t1]
    sel.sort(key=lambda w: (round(w['top'] / 3), w['x0']))
    return re.sub(r'\s+', ' ', ' '.join(w['text'] for w in sel)).strip()

def main(ruta):
    pdf = pdfplumber.open(ruta)
    alt = float(pdf.pages[0].height)
    Y = lambda top: r2(alt - top)
    blocs, caixes = [], []
    for pg in range(2, len(pdf.pages) + 1):
        p = pdf.pages[pg - 1]
        # Sin el texto blanco (Canva deja palabras invisibles detrás de algunas celdas).
        wall = p.extract_words(extra_attrs=['non_stroking_color'])
        ws = [w for w in wall if w['non_stroking_color'] != (1.0, 1.0, 1.0)]
        comps = components(p)
        estrets = lambda xs: all(b - a < 45 for a, b in zip(xs, xs[1:]))
        taules = [c for c in comps if len(c[0]) > 2 and 140 < c[0][1] - c[0][0] < 360 and estrets(c[0][1:])]
        graelles = [c for c in comps if len(c[0]) > 4 and estrets(c[0])]
        caixa_comps = [c for c in comps if c not in taules and c not in graelles]
        grises = [r for r in p.rects if isinstance(r.get('non_stroking_color'), (list, tuple)) and len(r['non_stroking_color']) == 3
                  and all(abs(a - b) < 0.02 for a, b in zip(r['non_stroking_color'], GRIS))]
        etiquetes = [r for r in p.rects if r['width'] < 120 and r['height'] > 60 and r.get('fill')]
        for txs, tys in taules:
            y0, y1 = tys[0], tys[-1]
            altres = sorted([g for g in graelles if g[1][0] < y1 and g[1][-1] > y0], key=lambda g: g[0][0])
            grops = [(txs[1:], tys)] + altres
            noms_g = ['alumnat', 'mestres', 'familhes'][:len(grops)]
            for ta, tb in zip(tys, tys[1:]):
                text = words_in(ws, txs[0], txs[1], ta, tb)
                if not text:
                    continue
                lab = [r for r in etiquetes if r['x1'] <= txs[0] + 3 and r['top'] < (ta + tb) / 2 < r['bottom']][0]
                nom = words_in(wall, lab['x0'], lab['x1'], lab['top'], lab['bottom'])
                bid, seccio = BLOCS.get((pg, nom)) or BLOCS[nom]
                bloc = next((b for b in blocs if b['id'] == bid), None)
                if not bloc:
                    bloc = {'id': bid, 'pagina': pg, 'seccio': seccio, 'nom': NOMS.get(nom, nom),
                            'materies': MATERIES.get(pg, []), 'grops': {}, 'indicadors': []}
                    for ng, (gxs, _) in zip(noms_g, grops):
                        bloc['grops'][ng] = [r2(x) for x in gxs]
                    blocs.append(bloc)
                ind = {'id': f"{bid}.{len(bloc['indicadors']) + 1}", 'text': text, 'files': {}}
                for ng, (gxs, gys) in zip(noms_g, grops):
                    millor = None
                    for ga, gb in zip(gys, gys[1:]):
                        ov = min(tb, gb) - max(ta, ga)
                        if ov > 0.5 * min(tb - ta, gb - ga) and (millor is None or ov > millor[0]):
                            millor = (ov, ga, gb)
                    assert millor, (pg, text, ng)
                    _, ga, gb = millor
                    cx = [(a + b) / 2 for a, b in zip(gxs, gxs[1:])]
                    gris = [any(r['x0'] < x < r['x1'] and r['top'] < (ga + gb) / 2 < r['bottom'] for r in grises) for x in cx]
                    assert all(gris) or not any(gris), (pg, text, ng)
                    ind['files'][ng] = [Y(gb), Y(ga)] + ([1] if all(gris) else [])
                bloc['indicadors'].append(ind)
        etiq = sorted([w for w in wall if w['text'] in ('Satisfaccion', 'Milhora')], key=lambda w: (round(w['top'] / 4), w['x0']))
        ordre = {}
        for w in etiq:
            rect = max([r for r in p.rects if r['x0'] <= w['x0'] and r['x1'] >= w['x1'] and r['top'] <= w['top'] + 1
                        and r['bottom'] >= w['bottom'] - 1 and 300 < r['width'] < 800], key=lambda r: r['width'])
            ys = sorted(set(y for c in caixa_comps for y in c[1]))
            baix = min(y for y in ys if y > rect['bottom'] + 4)
            dalt = max([y for y in ys if y <= rect['bottom'] + 4] or [rect['bottom']])
            tipus = 'satisfaccion' if w['text'] == 'Satisfaccion' else 'milhora'
            x0, x1 = r2(rect['x0']), r2(rect['x1'])
            part = PARTICIONS.get(pg)
            if pg == 4:
                grop = 'alumnat' if w['x0'] < part[0] else 'mestres'
                trossos = [(x0, part[0], None)] if grop == 'alumnat' else [(part[0], x1, None)]
            else:
                n = ordre[tipus] = ordre.get(tipus, 0) + 1
                grop = 'alumnat' if n == 1 else 'mestres'
                trossos = [(x0, part[0], part[1][0]), (part[0], x1, part[1][1])] if part else [(x0, x1, None)]
            for a, b, materia in trossos:
                cid = f"p{pg}.{tipus}.{grop}" + (f".{materia}" if materia else '')
                caixes.append({'id': cid, 'pagina': pg, 'tipus': tipus, 'grop': grop, 'materia': materia,
                               'caixa': [r2(a + 3), Y(baix), r2(b - 3), Y(dalt)]})
    img = [i for i in pdf.pages[0].images if i['srcsize'][0] > 500][0]
    clip = [r for r in pdf.pages[0].rects if abs(r['x0'] - img['x0']) < 3 and r['height'] > 300][0]
    nom = [w for w in pdf.pages[0].extract_words() if w['text'] == 'Nòm:'][0]
    portada = {'foto': [r2(clip['x0']), Y(clip['bottom']), r2(clip['x1']), Y(clip['top'])],
               'nom': [r2(nom['x1'] + 4), r2(alt - nom['bottom'] + 1.2), r2(clip['x0'] - 12)], 'midaNom': 9}
    return {'pagines': len(pdf.pages), 'amplada': r2(float(pdf.pages[0].width)), 'alcada': r2(alt), 'portada': portada,
            'blocs': blocs, 'caixes': caixes}

if __name__ == '__main__':
    m = main(sys.argv[1])
    print('// GENERADO por scripts/informe/extraer_mapa.py a partir de la plantilla del centro (que NO está en el repo).')
    print('// Mapa de la plantilla «Informe trimestrau» de Primaria (decisión 0034): coordenadas PDF (origen abajo-izquierda).')
    print('// No editar a mano: volver a generar si cambia la plantilla.')
    print("import type { MapaPlantilla } from './tipus'\n")
    j = json.dumps(m, ensure_ascii=False, separators=(',', ':'))
    j = j.replace('{"id":', '\n  {"id":').replace(',"blocs":', ',\n "blocs":').replace(',"caixes":', ',\n "caixes":')
    print('export const MAPA: MapaPlantilla = ' + j + '\n')
