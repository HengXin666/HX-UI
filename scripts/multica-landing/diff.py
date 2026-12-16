# Pixel diff of the HX-UI landing page against the Chinese Multica baseline
#   python3 scripts/multica-landing/diff.py [width,...] [theme,...] [--montage name,...|*]
# Writes out/diff/report.json (per state: changed pixel share, any channel off by > 8) and montages baseline | HX-UI | diff
import json, os, sys
import numpy as np
from PIL import Image
OUT = os.environ.get('MZ_OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '.tmp-check', 'parity', 'multica-zh', 'out')
widths = (sys.argv[1] if len(sys.argv) > 1 else '1440,820,390').split(',')
themes = (sys.argv[2] if len(sys.argv) > 2 else 'light,dark').split(',')
mont = set(sys.argv[sys.argv.index('--montage') + 1].split(',')) if '--montage' in sys.argv else set()
os.makedirs(f'{OUT}/diff', exist_ok=True)
rep = {}
for w in widths:
    for t in themes:
        bdir, hdir = f'{OUT}/shots/{t}-{w}', f'{OUT}/hx/{t}-{w}'
        if not os.path.isdir(hdir): continue
        for f in sorted(os.listdir(hdir)):
            if not f.endswith('.png') or not os.path.exists(f'{bdir}/{f}'): continue
            a = np.asarray(Image.open(f'{bdir}/{f}').convert('RGB')).astype(int)
            b = np.asarray(Image.open(f'{hdir}/{f}').convert('RGB')).astype(int)
            if a.shape != b.shape:
                rep[f'{t}-{w}/{f[:-4]}'] = {'size': [a.shape, b.shape]}; continue
            d = np.abs(a - b).max(axis=2)
            mask = d > 8
            share = float(mask.mean())
            ys, xs = np.nonzero(mask)
            box = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())] if len(xs) else None
            rep[f'{t}-{w}/{f[:-4]}'] = {'changed': round(share * 100, 3), 'box': box}
            if f[:-4] in mont or '*' in mont:
                h, wd = a.shape[:2]
                heat = np.zeros_like(a); heat[...] = (a * 0.25).astype(int); heat[mask] = [255, 0, 80]
                m = Image.new('RGB', (wd * 3 + 16, h), 'white')
                for i, im in enumerate([a, b, heat]): m.paste(Image.fromarray(im.astype('uint8')), (i * (wd + 8), 0))
                m.save(f'{OUT}/diff/{f[:-4]}-{t}-{w}.png')
json.dump(rep, open(f'{OUT}/diff/report.json', 'w'), indent=1)
vals = [v.get('changed', 100) for v in rep.values()]
print('compared', len(rep), 'zero', sum(1 for v in vals if v == 0), 'under 0.5%', sum(1 for v in vals if v < 0.5), 'worst', sorted(((v.get('changed', 100), k) for k, v in rep.items()), reverse=True)[:12])
