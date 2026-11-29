// Reconstruit catalogue.json à partir de tous les dossiers modeles/*/modele.json
const fs = require('fs');
const path = require('path');
const RACINE = path.join(__dirname, '..');
const DEPOT = 'https://raw.githubusercontent.com/watchmanD/watchman-modeles/main/modeles/';
const dossiers = fs.readdirSync(path.join(RACINE, 'modeles')).filter((d) => fs.existsSync(path.join(RACINE, 'modeles', d, 'modele.json')));
const modeles = dossiers.map((d) => {
  const j = JSON.parse(fs.readFileSync(path.join(RACINE, 'modeles', d, 'modele.json'), 'utf8'));
  return { id: d, nom: j.nom, ajoute: j.ajoute || '', version: j.version || '', base: DEPOT + d + '/', fichiers: ['modele.json', 'modele.psd', 'apercu.jpg'] };
}).sort((a, b) => (b.ajoute + b.id).localeCompare(a.ajoute + a.id));
fs.writeFileSync(path.join(RACINE, 'catalogue.json'), JSON.stringify({ mis_a_jour: new Date().toISOString(), total: modeles.length, modeles }, null, 2));
console.log(`catalogue.json : ${modeles.length} modèles`);
