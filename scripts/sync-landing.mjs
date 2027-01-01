// Copies the Life Grid intro page from its source, https://ourok.com/lifegrid, into public/lifegrid/,
// so the same page is served at https://mygrid.fyi/lifegrid.
//
//   npm run sync:landing     fetch the source page and rewrite public/lifegrid/
//   npm run check:landing    exit 1 if public/lifegrid/ no longer matches the source page
//
// The source page is the one to edit. Everything under public/lifegrid/ except import.js is written
// by this script and is overwritten on the next sync. See docs/landing-page.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE = 'https://ourok.com/lifegrid';
const HOME = 'https://mygrid.fyi/lifegrid';
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/lifegrid');
const check = process.argv.includes('--check');

// The source site's global reset, reduced to the rules this page depends on. The page's own
// styles (every ".lifegrid-" rule) are copied from the source as they are.
const BASE = `*,:after,:before{box-sizing:border-box;border:0 solid #e5e7eb}
html{line-height:1.5;-webkit-text-size-adjust:100%;font-family:ui-sans-serif,system-ui,sans-serif,Apple Color Emoji,Segoe UI Emoji,Segoe UI Symbol,Noto Color Emoji;-webkit-tap-highlight-color:transparent}
body{margin:0;line-height:inherit;background:#fff}
h1,h2,h3{font-size:inherit;font-weight:inherit}
a{color:inherit;text-decoration:inherit}
b{font-weight:bolder}
button,input{font-family:inherit;font-size:100%;font-weight:inherit;line-height:inherit;letter-spacing:inherit;color:inherit;margin:0;padding:0}
button{text-transform:none;-webkit-appearance:button;background-color:transparent;background-image:none;cursor:pointer}
blockquote,figure,h1,h2,h3,p{margin:0}
ol,ul{list-style:none;margin:0;padding:0}
img,svg{display:block;vertical-align:middle}
img{max-width:100%;height:auto}
[hidden]{display:none}
`;

const get = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} from ${url}`);
  return r;
};
const abs = (u) => new URL(u, SOURCE).href;
const unescape = (s) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');

const page = await (await get(SOURCE)).text();
const main = page.match(/<main class="lifegrid-page">[\s\S]*?<\/main>/)?.[0];
if (!main) throw new Error(`No <main class="lifegrid-page"> in ${SOURCE}. Has the page changed shape?`);
const title = unescape(page.match(/<title>([^<]*)<\/title>/)?.[1] ?? 'Life Grid');
const description = unescape(page.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');

// The page's stylesheet is whichever one holds its rules.
let css = '';
for (const [, href] of page.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)) {
  const text = await (await get(abs(href))).text();
  if (text.includes('.lifegrid-page')) css += text;
}
if (!css) throw new Error('No stylesheet with .lifegrid-page rules was found.');
if (/url\(/.test(css)) throw new Error('The page stylesheet now loads files with url(); teach this script to copy them.');

const files = new Map(); // path under public/lifegrid/ -> contents
for (const src of new Set([...main.matchAll(/ src="(\/lifegrid\/[^"]+)"/g)].map((m) => m[1]))) {
  files.set(src.replace('/lifegrid/', ''), Buffer.from(await (await get(abs(src))).arrayBuffer()));
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
files.set('landing.css', Buffer.from(`/* Copied from ${SOURCE} by scripts/sync-landing.mjs. Do not edit: change the source page and run "npm run sync:landing". */\n${BASE}${css}\n`));
files.set('index.html', Buffer.from(`<!doctype html>
<!-- Copied from ${SOURCE} by scripts/sync-landing.mjs. Do not edit: change the source page and run "npm run sync:landing". -->
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <title>${title}</title>
    <meta name="description" content="${esc(description)}" />
    <link rel="canonical" href="${HOME}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${HOME}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <link rel="stylesheet" href="/lifegrid/landing.css" />
  </head>
  <body>
    ${main}
    <script type="module" src="/lifegrid/import.js"></script>
  </body>
</html>
`));

const keep = new Set(['import.js']); // built from src/landing.ts, not copied
const onDisk = (dir = OUT, base = '') => !fs.existsSync(dir) ? [] : fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? onDisk(path.join(dir, e.name), base + e.name + '/') : [base + e.name]).filter((f) => !keep.has(f) && !f.endsWith('.DS_Store'));

const changed = [...files].filter(([f, buf]) => { const p = path.join(OUT, f); return !fs.existsSync(p) || !fs.readFileSync(p).equals(buf); }).map(([f]) => f);
const extra = onDisk().filter((f) => !files.has(f));

if (check) {
  if (!changed.length && !extra.length) { console.log(`public/lifegrid/ matches ${SOURCE} (${files.size} files).`); process.exit(0); }
  console.error(`public/lifegrid/ is out of date with ${SOURCE}.`);
  for (const f of changed) console.error(`  differs: ${f}`);
  for (const f of extra) console.error(`  no longer on the source page: ${f}`);
  console.error('Run "npm run sync:landing" and commit the result.');
  process.exit(1);
}

for (const [f, buf] of files) { const p = path.join(OUT, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, buf); }
for (const f of extra) fs.rmSync(path.join(OUT, f));
console.log(changed.length || extra.length
  ? `Synced public/lifegrid/ from ${SOURCE}: ${changed.length} written, ${extra.length} removed, ${files.size} files in all.`
  : `public/lifegrid/ already matches ${SOURCE} (${files.size} files).`);
