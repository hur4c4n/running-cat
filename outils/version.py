# Prépare une version du jeu. Usage : python3 outils/version.py <numéro> <dossier du jeu> <dossier de sortie> [--app]
# Sortie : version.json et fichiers/<empreinte>. Avec --app : copie simple, à mettre dans l'exe.
import sys, os, json, hashlib, shutil
v, src, out = int(sys.argv[1]), sys.argv[2], sys.argv[3]; seul = '--app' in sys.argv; os.makedirs(out if seul else out + '/fichiers', exist_ok=True); F = {}
def pose(n, b): h = hashlib.sha256(b).hexdigest(); F[n] = h; open(f'{out}/{n}' if seul else f'{out}/fichiers/{h}', 'wb').write(b)
h = open(src + '/index.html', encoding='utf8').read(); assert h.count('<script data-g src="lib.js">') == 1
import re      # le numéro dans la page, et ?v= après chaque script : un navigateur ne mélange jamais deux versions
h = h.replace('<script data-g src="lib.js">', '<script src="peerjs.min.js"></script><script data-g src="lib.js">').replace('<script>window.frais', f'<script>window.VERSION = {v}; window.frais', 1); h = re.sub(r'(<script(?: data-g)? src="[\w.]+\.js)"', rf'\1?v={v}"', h); assert f'window.VERSION = {v}' in h
pose('index.html', h.encode()); pose('peerjs.min.js', open(src + '/../vendor/peerjs.min.js', 'rb').read())      # liaison directe entre joueurs
for n in sorted(os.listdir(src)):
    if n != 'index.html' and n.endswith(('.js', '.mp4')): pose(n, open(f'{src}/{n}', 'rb').read())
avant = set()
if not seul and os.path.exists(out + '/version.json'): avant = set(json.load(open(out + '/version.json'))['fichiers'].values())
if not seul:
    for f in os.listdir(out + '/fichiers'):      # ne garde que cette version et celle d'avant
        if f not in avant and f not in F.values(): os.remove(f'{out}/fichiers/{f}')
json.dump({'v': v, 'fichiers': F}, open(out + '/version.json', 'w'), indent=1); print('version', v, len(F), 'fichiers')
