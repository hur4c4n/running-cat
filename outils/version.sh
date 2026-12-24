#!/bin/sh
# Nouvelle version du jeu dans maj/ : sh outils/version.sh <dossier du jeu>. Garde aussi les fichiers de la version d'avant (GitHub sert l'ancienne liste encore quelques minutes).
set -e; cd "$(dirname "$0")/.."; n=$(python3 -c "import json;print(json.load(open('maj/version.json'))['v']+1)" 2>/dev/null || echo 1)
python3 outils/version.py "$n" "$1" maj
