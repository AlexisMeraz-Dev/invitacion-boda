# Crea las imágenes de cada estilo a partir de las del café y dorado, conservando su textura.
# Solo se corre al agregar o cambiar un estilo: python3 herramientas/estilos.py   (necesita pillow, numpy y scipy)
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img'))

def abre(f):
    a = np.asarray(Image.open(f + '.webp').convert('RGBA')).astype(float) / 255
    return a[..., :3], a[..., 3]
def guarda(rgb, alfa, f):
    os.makedirs(os.path.dirname(f), exist_ok=True)
    x = np.dstack([rgb, alfa]) if alfa.min() < 1 else rgb
    Image.fromarray((np.clip(x, 0, 1) * 255).round().astype('uint8')).save(f + '.webp', quality=88, method=6)
luz = lambda x: x @ np.array([.3, .59, .11])
def tinte(rgb, zona, puntos):
    """Cambia cada tono por el de la escala nueva; la luz original se reparte entre los percentiles 2 y 98."""
    l = luz(rgb); lo, hi = np.percentile(l[zona], [2, 98]); t = np.clip((l - lo) / (hi - lo), -.15, 1.15)
    x = np.linspace(0, 1, len(puntos)); c = np.array([[int(p[i:i + 2], 16) / 255 for i in (0, 2, 4)] for p in puntos])
    fuera = (t - np.clip(t, 0, 1))[..., None] * .5
    return np.dstack([np.interp(np.clip(t, 0, 1), x, c[:, i]) for i in range(3)]) + fuera

ESTILOS = {
    'olivo': dict(sobre=['5c6345', '78805d', '929a76'], fondo=['1c2114', '2e3521', '3b432b'], piedra=(.985, 1.0, .955)),
    'noche': dict(sobre=['1c2a44', '2c3d5c', '435777'], fondo=['0b1322', '15213a', '1e2d4c'], piedra=(.93, .975, 1.05),
                  sello=['3d444f', '8b94a1', 'c3cad3', 'f6f8fa'], dibujo=['1c2740', '33425f']),
}
frente, af = abre('sobre-frente'); atras, aa = abre('sobre-atras')
# Papel del sobre visto por detrás: lo saturado que toca la orilla. El forro de acuarela queda aparte por su borde blanco.
sat = atras.max(2) - atras.min(2); solido = aa > .5
nucleo = solido & (sat > .2); n, _ = nd.label(nucleo); orilla = solido & ~nd.binary_erosion(solido, iterations=14)
toca = np.unique(n[orilla & nucleo]); toca = toca[(toca > 0)]
papel = np.isin(n, [i for i in toca if (n == i).sum() > 3000]) | (af > .5)
papel[330:, 200:480] &= af[330:, 200:480] > .5  # la puerta de la iglesia es café, pero no es papel
papel = nd.binary_closing(papel, iterations=3); m = nd.gaussian_filter(papel.astype(float), 1)[..., None]
for nombre, e in ESTILOS.items():
    guarda(tinte(frente, af > .9, e['sobre']), af, f'{nombre}/sobre-frente')
    guarda(atras * (1 - m) + tinte(atras, papel & (aa > .9), e['sobre']) * m, aa, f'{nombre}/sobre-atras')
    r, a = abre('terciopelo'); guarda(tinte(r, a > .5, e['fondo']), a, f'{nombre}/terciopelo')
    r, a = abre('piedra'); g = luz(r)[..., None]; guarda((g + (r - g) * .45) * np.array(e['piedra']), a, f'{nombre}/piedra')
    for f in ('iglesia', 'salon') if 'dibujo' in e else ():
        r, a = abre(f); guarda(tinte(r, a > .5, e['dibujo']), a, f'{nombre}/{f}')
    if 'sello' in e:
        r, a = abre('sello'); guarda(tinte(r, a > .9, e['sello']), a, f'{nombre}/sello')
        r, a = abre('etiqueta'); g = luz(r)[..., None]; guarda(g * np.array([.985, 1, 1.02]), a, f'{nombre}/etiqueta')
