// The one piece of behaviour on the intro page (public/lifegrid/index.html): its "Import a CSV or
// JSON grid" button. Reads the chosen file with the app's own importer, packs it into a link and
// opens the app on it. Built to public/lifegrid/import.js by "npm run build:landing".
//
// The page's markup and styles are copied from https://ourok.com/lifegrid (scripts/sync-landing.mjs);
// this file is ours, so an import here always matches what the app itself reads and writes.
import { parseSheet } from './import';
import { encodeShared } from './share';

const button = document.querySelector<HTMLButtonElement>('.lifegrid-actions button');
const input = document.querySelector<HTMLInputElement>('.lifegrid-actions input[type=file]');

function say(text: string) {
  let p = document.querySelector<HTMLParagraphElement>('.lifegrid-import-msg');
  if (!text) { p?.remove(); return; }
  if (!p) {
    p = document.createElement('p');
    p.className = 'lifegrid-import-msg';
    p.setAttribute('role', 'alert');
    input!.after(p);
  }
  p.textContent = text;
}

if (button && input) {
  button.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    say('');
    try {
      const p = parseSheet((await file.text()).replace(/^\uFEFF/, ''));
      if (!p) return say('That file is not a Life Grid JSON export or a year-by-month CSV sheet.');
      const hash = await encodeShared({
        name: p.name,
        birth: { y: +p.first.slice(0, 4), m: +p.first.slice(5), place: p.bornPlace ?? '', d: p.birthDay },
        death: p.death, homes: p.homes ?? [], stays: p.stays ?? [], cells: p.cells,
      });
      location.href = '/#' + hash; // the owner's link: the app opens it for editing
    } catch {
      say('Could not read that file.');
    }
  });
}
