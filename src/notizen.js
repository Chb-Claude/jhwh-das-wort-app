// Notizen und Markierungen dauerhaft in Dateien der App speichern (nicht nur im Browserspeicher).
// Zwei Dateien werden nacheinander geschrieben: Bricht ein Schreibvorgang ab, bleibt immer eine gültige übrig.
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const DATEIEN = ['notizen.json', 'notizen-kopie.json'];
const KENNUNG = 'jhwh-das-wort-notizen';
const app = () => window.AppBruecke;

export function pruefen(roh) {
  const aus = {};
  if (!roh || typeof roh !== 'object' || Array.isArray(roh)) return aus;
  for (const [k, n] of Object.entries(roh)) {
    const m = /^(\d{1,2})-(\d{1,3})-(\d{1,3})$/.exec(k);
    if (!m || +m[1] < 1 || +m[1] > 66 || !n || typeof n !== 'object') continue;
    const color = ['y', 'g', 'b', 'r'].includes(n.color) ? n.color : '';
    const note = typeof n.note === 'string' ? n.note : '';
    if (color || note) aus[k] = { color, note, t: Number(n.t) || 0 };
  }
  return aus;
}
async function lesen(path) {
  let data;
  try { ({ data } = await Filesystem.readFile({ path, directory: Directory.Library, encoding: Encoding.UTF8 })); }
  catch (e) { return null; }
  try {
    const d = JSON.parse(data);
    return d.art === KENNUNG ? { stand: Number(d.stand) || 0, notizen: pruefen(d.notizen) } : null;
  } catch (e) { return null; }
}
const inhalt = (notizen, stand) => JSON.stringify({ art: KENNUNG, version: 1, stand, notizen });

let geladen = false, kette = Promise.resolve(), stand = 0;
const vorher = new Map(); // Änderungen, bevor die Datei gelesen war

const AppNotizen = {
  async laden(holeAktuell) {
    const gut = (await Promise.all(DATEIEN.map(lesen))).filter(Boolean).sort((a, b) => b.stand - a.stand)[0];
    // Ohne Datei (erster Start) zählt, was schon im Browserspeicher liegt
    const notizen = gut ? gut.notizen : pruefen(holeAktuell());
    stand = gut ? gut.stand : 0;
    for (const [k, n] of vorher) { if (n) notizen[k] = n; else delete notizen[k]; }
    geladen = true;
    if (vorher.size || (!gut && Object.keys(notizen).length)) this.schreiben(notizen);
    vorher.clear();
    return notizen;
  },
  geaendert(k, notizen) {
    if (!geladen) { vorher.set(k, notizen[k] || null); return; }
    this.schreiben(notizen);
  },
  schreiben(notizen) {
    stand = Math.max(Date.now(), stand + 1);
    const data = inhalt(notizen, stand);
    kette = kette.then(async () => {
      for (const path of DATEIEN) await Filesystem.writeFile({ path, directory: Directory.Library, encoding: Encoding.UTF8, data });
    }).catch(() => app().toast('Achtung: Die Notiz konnte nicht gespeichert werden. Ist der Speicher voll?', 6000));
    return kette;
  }
};
window.AppNotizen = AppNotizen;

async function sichern() {
  const notizen = app().holen(), zahl = Object.keys(notizen).length;
  if (!zahl) { app().toast('Es gibt noch keine Notizen oder Markierungen.'); return; }
  const d = new Date(), z = n => String(n).padStart(2, '0');
  const path = `Bibelnotizen ${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.json`;
  const data = inhalt(notizen, Date.now());
  if (!Capacitor.isNativePlatform()) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = path; a.click();
    return;
  }
  let uri;
  try { ({ uri } = await Filesystem.writeFile({ path, directory: Directory.Cache, encoding: Encoding.UTF8, data })); }
  catch (e) { app().toast('Die Sicherung konnte nicht erstellt werden.', 5000); return; }
  try { await Share.share({ files: [uri] }); }
  catch (e) { if (!/cancel/i.test(String(e && e.message))) app().toast('Das Teilen hat nicht geklappt.', 5000); }
}
function wiederherstellen() {
  const f = document.createElement('input');
  f.type = 'file'; f.accept = '.json,application/json'; f.style.display = 'none';
  f.addEventListener('change', async () => {
    const datei = f.files[0]; f.remove(); if (!datei) return;
    let d = null;
    try { d = JSON.parse(await datei.text()); } catch (e) {}
    if (!d || d.art !== KENNUNG) { app().toast('Das ist keine Sicherung aus dieser App.', 5000); return; }
    // Zusammenführen: Nichts geht verloren, bei gleichem Vers gilt der neuere Eintrag
    const neu = pruefen(d.notizen), alle = { ...app().holen() };
    let zahl = 0;
    for (const [k, n] of Object.entries(neu)) if (!alle[k] || n.t > (alle[k].t || 0)) { alle[k] = n; zahl++; }
    if (zahl) { app().setzen(alle); await AppNotizen.schreiben(alle); }
    app().toast(zahl ? `${zahl} ${zahl === 1 ? 'Eintrag' : 'Einträge'} übernommen.` : 'Alle Einträge sind schon auf dem neuesten Stand.', 5000);
  });
  document.body.append(f); f.click();
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-app]'); if (!b) return;
  if (b.dataset.app === 'sichern') sichern(); else if (b.dataset.app === 'wiederherstellen') wiederherstellen();
});
