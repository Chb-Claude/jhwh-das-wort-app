// Baut aus src/index.html (unveränderte Web-App) die App-Fassung in www/.
// Neue Web-Version: src/index.html ersetzen und "npm run build" ausführen.
import fs from 'node:fs';
import { buildSync } from 'esbuild';
import { tagesverse } from './tagesverse.mjs';
let h = fs.readFileSync('src/index.html', 'utf8');
const once = (a, b, was) => {
  if (h.split(a).length !== 2) throw new Error(`Stelle nicht eindeutig gefunden: ${was}`);
  h = h.replace(a, () => b);
};
fs.rmSync('www', { recursive: true, force: true });
fs.mkdirSync('www/fonts', { recursive: true });
fs.copyFileSync('src/terrain.png', 'www/terrain.png');

// 1. Schriften liegen in der App statt bei Google
const F = [['Crimson Pro','crimson-pro','latin',400,'normal'],['Crimson Pro','crimson-pro','latin',600,'normal'],['Crimson Pro','crimson-pro','latin',400,'italic'],
  ['Source Sans 3','source-sans-3','latin',400,'normal'],['Source Sans 3','source-sans-3','latin',600,'normal'],['Source Sans 3','source-sans-3','latin',700,'normal'],
  ['Noto Serif Hebrew','noto-serif-hebrew','hebrew',500,'normal']];
let css = '';
for (const [fam, slug, sub, w, st] of F) {
  const f = `${slug}-${sub}-${w}-${st}.woff2`;
  fs.copyFileSync(`node_modules/@fontsource/${slug}/files/${f}`, `www/fonts/${f}`);
  css += `@font-face{font-family:"${fam}";font-weight:${w};font-style:${st};font-display:swap;src:url(${f}) format("woff2")${sub === 'hebrew' ? ';unicode-range:U+0590-05FF,U+FB1D-FB4F' : ''}}\n`;
}
for (const s of ['crimson-pro', 'source-sans-3', 'noto-serif-hebrew']) fs.copyFileSync(`node_modules/@fontsource/${s}/LICENSE`, `www/fonts/${s}-LICENSE.txt`);
const n = h.length;
h = h.replace(/<link[^>]+fonts\.(googleapis|gstatic)\.com[^>]*>\n?/g, '');
if (h.length === n || /fonts\.(googleapis|gstatic)/.test(h)) throw new Error('Google Fonts nicht entfernt');
once('</head>\n<body', `<link rel="stylesheet" href="fonts/fonts.css">\n<link rel="stylesheet" href="app.css">\n</head>\n<body`, 'Ende des Kopfs');
fs.writeFileSync('www/fonts/fonts.css', css);
fs.copyFileSync('src/app.css', 'www/app.css');

// 2. Texte, die nur für die Web-Fassung stimmen
h = h.replace(/const ABOUT_TEXT = '[^']*';/, "const ABOUT_TEXT = 'Markierungen und Notizen bleiben auf diesem Gerät. Mit einer Sicherung kannst du sie aufbewahren oder auf ein anderes iPhone oder iPad übertragen.';");
once('<p>${esc(ABOUT_TEXT)}</p></div>', '<p>${esc(ABOUT_TEXT)}</p><div class="btns"><button class="primary" data-app="sichern">Notizen sichern</button><button class="secondary" data-app="wiederherstellen">Sicherung einlesen</button></div></div>', 'Karte Speicherung');
once('<div class="card"><h3>Speicherung</h3>', '<div class="card"><h3>Notizen und Markierungen</h3>', 'Titel Speicherung');

const QUELLEN = `<div class="card"><h3>Quellen und Lizenzen</h3><p><strong>Bibeltext:</strong> Schlachter 1951, © 1951 Genfer Bibelgesellschaft, CC BY 4.0, über eBible.org. Markierungen der Verszählung wurden entfernt. Beim Vers des Tages fehlen Psalmüberschriften und Satzzeichen am Versende.</p><p><strong>Gelände der Reisekarten:</strong> GEBCO Compilation Group (2026), GEBCO 2026 Grid, doi:10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa. Verkleinert und überhöht dargestellt.</p><p><strong>Schriften:</strong> Crimson Pro, Source Sans 3 und Noto Serif Hebrew, SIL Open Font License 1.1.</p><p><strong>Technik:</strong> Capacitor, MIT-Lizenz.</p></div><div class="card"><h3>Datenschutz und Kontakt</h3><p>Die App sammelt keine Daten. Anbieter: Christian Born, born13@me.com</p><div class="btns"><a class="secondary" href="https://chb-claude.github.io/jhwh-das-wort-app/datenschutz.html" target="_blank" rel="noopener">Datenschutzerklärung</a><a class="secondary" href="https://chb-claude.github.io/jhwh-das-wort-app/" target="_blank" rel="noopener">Hilfe</a></div></div>`;
once('  $(\'#dataView\').innerHTML = h;', '  h += ' + JSON.stringify(QUELLEN).replace(/<\//g, '<\\/') + ';\n  $(\'#dataView\').innerHTML = h;', 'Quellen');

// 3. Notizen in Dateien der App speichern (src/notizen.js)
once('async function loadNotes(){\n', "async function loadNotes(){\n  if (window.AppNotizen){ NOTES = await window.AppNotizen.laden(() => NOTES); lsSet('notes', NOTES); return; }\n", 'loadNotes');
once("lsSet('notes', NOTES); pushNote(k);\n}", `lsSet('notes', NOTES); if (window.AppNotizen) window.AppNotizen.geaendert(k, NOTES); else pushNote(k);
}
window.AppBruecke = { holen:() => NOTES, setzen(n){ NOTES = n; lsSet('notes', NOTES); renderChapter(); if (curTab === 'more') renderMore(); }, toast:(m, ms) => toast(m, ms), setNote, kapitel:() => [st.b, st.c], infoNeu:() => renderData(), oeffnen(b, c, v){ closeSheet(); goTo(b, c, v); } };`, 'setNote');

// 4. Vers des Tages, Erinnerung, Teilen (src/tagesvers.js)
console.log('Tagesverse:', tagesverse(h));
once('let h = `<div class="card"><h3>JHWH Das Wort</h3>', 'let h = (window.AppTagesvers ? window.AppTagesvers.karte() : \'\') + `<div class="card"><h3>JHWH Das Wort</h3>', 'Karte Vers des Tages');
once('<div class="btns"><button class="small" data-act="copy" data-copy="${esc(t + ', '<div class="btns"><button class="small" data-app="teilen" data-text="${esc(t)}" data-ref="${esc(BOOKS[src.b-1][1] + \' \' + src.c + \',\' + src.v + (src.v2 > src.v ? \'–\' + src.v2 : \'\'))}">Teilen</button><button class="small" data-act="copy" data-copy="${esc(t + ', 'Teilen im Versfenster');
once('let h = `<div class="chap-head ${tst(b)}">', 'let h = (window.AppTagesvers ? window.AppTagesvers.oben() : \'\') + `<div class="chap-head ${tst(b)}">', 'Vers des Tages auf der Leseseite');
{ const n = h.length; h = h.replace(/(<button[^>]*class="quizbtn"[^>]*>)Prüfe dein Wissen(<\/button>)/g, '$1Quiz$2'); if (h.length === n) throw new Error('Quiz-Knopf nicht gefunden'); }
once('  await loadNotes();\n  renderChapter();\n', '  await loadNotes();\n  renderChapter();\n  if (window.AppTagesvers) window.AppTagesvers.start();\n', 'Start');
once('<main>', '<script src="app.js"></script>\n<main>', 'main');
buildSync({ entryPoints: ['src/app.js'], outfile: 'www/app.js', bundle: true, minify: true, format: 'iife', target: 'safari15' });
fs.writeFileSync('www/index.html', h);
console.log('www/ gebaut:', (h.length / 1e6).toFixed(1), 'MB');
