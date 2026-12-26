// Vers des Tages, tägliche Erinnerung, Vers teilen und Sprung vom Widget zum Vers
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Share } from '@capacitor/share';
import VERSE from '../ios/App/TagesversWidget/tagesverse.json';

const DATEI = { path: 'einstellungen.json', directory: Directory.Library, encoding: Encoding.UTF8 };
const TAGE = 60, ERSTE_ID = 1000; // iOS erlaubt höchstens 64 geplante Mitteilungen
const app = () => window.AppBruecke;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let einst = { an: false, zeit: '07:00' }, erlaubt = true;

// Gleiche Rechnung wie im Widget (TagesversAnsicht.swift): Kalendertage seit 1970
export const tagesvers = d => VERSE[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % VERSE.length];

function karte() {
  const v = tagesvers(new Date());
  return `<div class="card tagesvers"><h3>Vers des Tages</h3><p class="tv-text">${esc(v.text)}</p><p class="tv-ref">${esc(v.ref)}</p>
    <div class="btns"><button class="secondary" data-goto="${v.k.replace(/-/g, ',')}">Im Kapitel lesen</button><button class="secondary" data-app="teilen" data-text="${esc(v.text)}" data-ref="${esc(v.ref)}">Teilen</button></div>
    <div class="tv-er"><button class="toggle ${einst.an ? 'on' : ''}" data-app="erinnerung" aria-pressed="${einst.an}">Tägliche Erinnerung ${einst.an ? 'ein' : 'aus'}</button>${einst.an ? `<label>um <input type="time" id="erZeit" value="${esc(einst.zeit)}"></label>` : ''}</div>
    ${einst.an && !erlaubt ? '<p class="hint">Mitteilungen sind ausgeschaltet. Erlaube sie in den Einstellungen deines Geräts unter «Mitteilungen».</p>' : ''}</div>`;
}
const neuZeichnen = () => app().infoNeu();

let kette = Promise.resolve();
function planen() {
  kette = kette.then(async () => {
    const offen = (await LocalNotifications.getPending()).notifications.filter(n => n.id >= ERSTE_ID && n.id < ERSTE_ID + TAGE);
    if (offen.length) await LocalNotifications.cancel({ notifications: offen.map(n => ({ id: n.id })) });
    if (!einst.an || !erlaubt) return;
    const [std, min] = einst.zeit.split(':').map(Number), heute = new Date(), notifications = [];
    for (let i = 0; i < TAGE; i++) {
      const at = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() + i, std, min);
      if (at <= heute) continue;
      const v = tagesvers(at);
      notifications.push({ id: ERSTE_ID + i, title: `Vers des Tages: ${v.ref}`, body: v.text, sound: 'default', schedule: { at }, extra: { k: v.k } });
    }
    await LocalNotifications.schedule({ notifications });
  }).catch(() => app().toast('Die Erinnerung konnte nicht eingerichtet werden.', 5000));
  return kette;
}
async function merken() { try { await Filesystem.writeFile({ ...DATEI, data: JSON.stringify(einst) }); } catch (e) { app().toast('Die Einstellung konnte nicht gespeichert werden.', 5000); } }

async function umschalten() {
  if (!einst.an) {
    let r;
    try { r = (await LocalNotifications.requestPermissions()).display; } catch (e) { r = 'denied'; }
    if (r !== 'granted') { app().toast('Erlaube zuerst Mitteilungen für diese App in den Einstellungen deines Geräts.', 6000); return; }
    erlaubt = true;
  }
  einst.an = !einst.an;
  neuZeichnen(); await merken(); await planen();
  if (einst.an) app().toast(`Du bekommst täglich um ${einst.zeit} Uhr einen Vers.`);
}
async function teilen(text, ref) {
  const t = `«${text}»\n${ref} (Schlachter 1951)`;
  try {
    if (Capacitor.isNativePlatform() || navigator.share) await Share.share({ text: t });
    else { await navigator.clipboard.writeText(t); app().toast('Vers kopiert'); }
  } catch (e) { if (!/cancel|abort/i.test(String(e && (e.name + e.message)))) app().toast('Das Teilen hat nicht geklappt.', 5000); }
}

// Antippen von Widget oder Mitteilung öffnet den Vers, sobald der Bibeltext geladen ist
let bereit = false, wartet = null;
function oeffnen(k) {
  const m = /^(\d{1,2})-(\d{1,3})-(\d{1,3})$/.exec(k || ''); if (!m || +m[1] < 1 || +m[1] > 66) return;
  if (!bereit) { wartet = k; return; }
  app().oeffnen(+m[1], +m[2], +m[3]);
}
const link = url => { const m = /^jhwhdaswort:\/\/vers\/([\d-]+)$/.exec(url || ''); if (m) oeffnen(m[1]); };

async function auffrischen() {
  try { erlaubt = (await LocalNotifications.checkPermissions()).display === 'granted'; } catch (e) {}
  neuZeichnen();
  if (einst.an) await planen(); // immer wieder 60 Tage im Voraus
}
window.AppTagesvers = {
  karte,
  geplant: async () => (await LocalNotifications.getPending()).notifications, // für Tests
  async start() {
    bereit = true;
    if (wartet) { oeffnen(wartet); wartet = null; }
    try {
      const d = JSON.parse((await Filesystem.readFile(DATEI)).data);
      einst = { an: d.an === true, zeit: /^([01]\d|2[0-3]):[0-5]\d$/.test(d.zeit) ? d.zeit : '07:00' };
    } catch (e) {}
    await auffrischen();
    App.addListener('resume', auffrischen);
  }
};
App.addListener('appUrlOpen', e => link(e.url));
LocalNotifications.addListener('localNotificationActionPerformed', e => oeffnen(e.notification && e.notification.extra && e.notification.extra.k));

document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-app]'); if (!b) return;
  if (b.dataset.app === 'teilen') teilen(b.dataset.text, b.dataset.ref); else if (b.dataset.app === 'erinnerung') umschalten();
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'erZeit' || !e.target.value) return;
  einst.zeit = e.target.value; await merken(); await planen();
});
