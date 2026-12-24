// Copie la dernière version du jeu (maj/) dans jeu/, pour la mettre dans l'exe
const fs = require('fs'), v = JSON.parse(fs.readFileSync('maj/version.json', 'utf8')); fs.rmSync('jeu', {recursive: true, force: true}); fs.mkdirSync('jeu');
for (const [n, h] of Object.entries(v.fichiers)) fs.copyFileSync('maj/fichiers/' + h, 'jeu/' + n); fs.copyFileSync('maj/version.json', 'jeu/version.json'); console.log('version', v.v);
