// Erzeugt aus src/tagesverse.txt und dem Bibeltext in src/index.html die Datei,
// die Widget und App gemeinsam nutzen. So zeigen beide immer denselben Vers.
import fs from 'node:fs';
export const ZIEL = 'ios/App/TagesversWidget/tagesverse.json';
const UEBERSCHRIFT = /^(Dem Vorsänger\. |Ein Psalm Davids\. |Von David\. |Ein Wallfahrtslied\. |Eine Unterweisung von den Kindern Korahs\. |Von den Kindern Korahs\. |Auf Alamoth\. |Ein Lied\. |Nach Jedutun\. )+/;

export function tagesverse(h) {
  const buecher = JSON.parse(/const BOOKS=(\[\[.*?\]\]);/s.exec(h)[1]);
  const i = h.indexOf('id="emb-sch"');
  const text = new Map(h.slice(h.indexOf('>', i) + 1, h.indexOf('</script>', i)).split('\n').map(l => l.split('|'))
    .filter(p => p.length > 3).map(p => [p.slice(0, 3).map(Number).join('-'), p.slice(3).join('|')]));
  const liste = fs.readFileSync('src/tagesverse.txt', 'utf8').split('\n').map(s => s.trim()).filter(Boolean).map(s => {
    const m = /^(\S+) (\d+),(\d+)$/.exec(s), b = m ? buecher.findIndex(x => x[0] === m[1]) + 1 : 0, k = m && `${b}-${m[2]}-${m[3]}`;
    if (!b || !text.has(k)) throw new Error(`Tagesvers nicht gefunden: ${s}`);
    let t = text.get(k).replace(UEBERSCHRIFT, '').replace(/ \(Pause\.\)$/, '').replace(/[,;]$/, '').trim();
    if (t.endsWith('»') && !t.includes('«')) t = t.slice(0, -1);
    if (/[[\]<>|]/.test(t)) throw new Error(`Sonderzeichen im Tagesvers: ${s}`);
    return { k, ref: `${buecher[b - 1][1]} ${m[2]},${m[3]}`, text: t };
  });
  if (new Set(liste.map(x => x.k)).size !== liste.length) throw new Error('Tagesvers doppelt');
  // Feste, gemischte Reihenfolge, damit nicht wochenlang nur Psalmen kommen
  let z = 1951;
  const zufall = () => { z = (z * 1103515245 + 12345) % 2147483648; return z / 2147483648; };
  for (let j = liste.length - 1; j > 0; j--) { const r = Math.floor(zufall() * (j + 1)); [liste[j], liste[r]] = [liste[r], liste[j]]; }
  fs.writeFileSync(ZIEL, JSON.stringify(liste, null, 1) + '\n');
  return liste.length;
}
