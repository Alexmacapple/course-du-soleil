// Génère les icônes PNG (180, 192, 512 px) et l'icône SVG : un croissant clair
// sur fond vert. PNG encodé à la main (zlib) : aucune dépendance.
//
// Usage : node scripts/generer-icones.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const FOND = [0x0b, 0x5a, 0x4a];
const CROISSANT = [0xfb, 0xfa, 0xf6];
const dossier = new URL('../public/icones/', import.meta.url);
mkdirSync(dossier, { recursive: true });

// Croissant : disque (0,5 ; 0,5 ; r 0,3) moins disque décalé (0,62 ; 0,42 ; r 0,25), en fraction du côté.
function dansCroissant(x, y) {
  const d1 = (x - 0.5) ** 2 + (y - 0.5) ** 2 <= 0.3 ** 2;
  const d2 = (x - 0.62) ** 2 + (y - 0.42) ** 2 <= 0.25 ** 2;
  return d1 && !d2;
}

const table = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = table[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function bloc(type, donnees) {
  const longueur = Buffer.alloc(4);
  longueur.writeUInt32BE(donnees.length);
  const corps = Buffer.concat([Buffer.from(type, 'ascii'), donnees]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(corps));
  return Buffer.concat([longueur, corps, crc]);
}

function png(taille) {
  const echantillons = 4;
  const lignes = [];
  for (let y = 0; y < taille; y++) {
    const ligne = Buffer.alloc(1 + taille * 3);
    for (let x = 0; x < taille; x++) {
      let n = 0;
      for (let sy = 0; sy < echantillons; sy++)
        for (let sx = 0; sx < echantillons; sx++) if (dansCroissant((x + (sx + 0.5) / echantillons) / taille, (y + (sy + 0.5) / echantillons) / taille)) n++;
      const a = n / echantillons ** 2;
      for (let k = 0; k < 3; k++) ligne[1 + x * 3 + k] = Math.round(FOND[k] * (1 - a) + CROISSANT[k] * a);
    }
    lignes.push(ligne);
  }
  const entete = Buffer.alloc(13);
  entete.writeUInt32BE(taille, 0);
  entete.writeUInt32BE(taille, 4);
  entete[8] = 8; // profondeur
  entete[9] = 2; // RVB
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), bloc('IHDR', entete), bloc('IDAT', deflateSync(Buffer.concat(lignes))), bloc('IEND', Buffer.alloc(0))]);
}

for (const taille of [180, 192, 512]) writeFileSync(new URL(`icone-${taille}.png`, dossier), png(taille));
writeFileSync(
  new URL('icone.svg', dossier),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#0b5a4a"/><mask id="m"><rect width="100" height="100" fill="#fff"/><circle cx="62" cy="42" r="25" fill="#000"/></mask><circle cx="50" cy="50" r="30" fill="#fbfaf6" mask="url(#m)"/></svg>\n`,
);
console.log('Icônes écrites dans public/icones/');
