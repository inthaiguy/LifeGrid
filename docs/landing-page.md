# The intro page

The intro page is served at two addresses and must read the same at both:

- https://ourok.com/lifegrid — the source. It is the `app/lifegrid` route of the ourok.com project
  (`gitlab.com/bangkok1/nextjs-ourok`, cloned on the M1 Mac mini at `~/GitHub/ourok.com`, branch `main`), with its images in `public/lifegrid/`.
- https://mygrid.fyi/lifegrid — a copy, kept in this repository as `public/lifegrid/`.

**Edit the source, never the copy.** `public/lifegrid/` is written by a script and is overwritten on
the next sync.

## Keeping the copy in step

```bash
npm run sync:landing     # fetch the live source page and rewrite public/lifegrid/
npm run check:landing    # exit 1 if the copy no longer matches the live source page
```

After a change to the source page is deployed on ourok.com, run `npm run sync:landing` here, look at
the diff, and commit it. `check:landing` is the quick way to find out whether a sync is due.

`scripts/sync-landing.mjs` reads the deployed page, not the source repository, so it needs no access
to that repository and copies exactly what visitors see. It takes:

| From the source page | Written to |
|---|---|
| The `<main class="lifegrid-page">` markup, title and description | `public/lifegrid/index.html` |
| The stylesheet holding the `.lifegrid-` rules, after a short reset | `public/lifegrid/landing.css` |
| Every image under `/lifegrid/` that the page shows | `public/lifegrid/`, same paths |

The script stops with an error if the page loses its `<main class="lifegrid-page">` element or its
stylesheet starts loading other files, so a change of shape is noticed and not copied half-way.

## What differs from the source

- **The Import button.** Its behaviour is `src/landing.ts`, built to `public/lifegrid/import.js` by
  `npm run build:landing` (part of `npm run build`). It uses the app's own importer and link
  encoder, where the source page carries a separate copy of that code in `app/lifegrid/import.ts`.
  A change to the import format here therefore reaches this page on the next build; the ourok.com
  copy has to be updated by hand.
- **The head.** The copy uses this site's favicon and names https://mygrid.fyi/lifegrid as its
  canonical address.
- **Links to the app** are left as written in the source, `https://mygrid.fyi/`.
