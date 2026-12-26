// Baut aus src/index.html (unveränderte Web-App) die App-Fassung in www/.
// Neue Web-Version: src/index.html ersetzen und "npm run build" ausführen.
import fs from 'node:fs';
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
h = h.replace(/const ABOUT_TEXT = '[^']*';/, "const ABOUT_TEXT = 'Markierungen und Notizen bleiben auf diesem Gerät.';");
if (!h.includes('bleiben auf diesem Gerät.')) throw new Error('ABOUT_TEXT nicht gefunden');
fs.writeFileSync('www/index.html', h);
console.log('www/ gebaut:', (h.length / 1e6).toFixed(1), 'MB');
