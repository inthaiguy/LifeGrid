# Decisions

## 2026-11-09
- **Cell model:** one headline per cell, nothing stored behind it. A new suggestion replaces the old text if accepted.
- **Storage:** the URL is the shareable source of truth; the browser also keeps a local copy so a lost link doesn't lose the grid.
- **Interview:** mock up both a scripted quick-fire style and a conversational style, then choose. The scripted one must work with no backend.
- **Seed data:** a fictional sample life is the default demo; the importer is tested against the real source sheet, which stays out of the repo.
- **Order of work:** mockups → onboarding question script → web app. Mobile only after that.

## 2027-01-01
- **Name and address:** the product is called Life Grid, and it lives at https://mygrid.fyi. The domain is registered for ten years, so links and the `lifegrid.js` import can rely on it. "MyGrid" and "MyLife" were tried as names and dropped; mygrid.fyi is the address only.
- **Interview:** scripted, with no backend. Questions run by topic in `src/script.ts`, ordered so the topics that fill the most cells come first, and one answer may fill many cells (a yearly tradition fills that month in every year). This closes the scripted-or-conversational and tone questions.
- **Local copy:** the browser keeps every grid made on the device, as separate sheets (`src/sheets.ts`). This carries out the 2026-11-09 storage decision.
- **Views after the grid:** no single alternate view was picked; all are built and unlock as the grid fills. Horizontal timeline (5%), timeline with world events (10%), vertical timeline, spiral and tech timeline (20%), birth car (30%), tree (35%), voyager (50%).
- **Parallel timeline:** world events came first. Setting a life beside another person's grid is still open; see "Comparing two lives" in [open-questions.md](open-questions.md).
- **World events data:** a hand-picked list of widely remembered moments in `src/world.ts`, not an outside dataset.
