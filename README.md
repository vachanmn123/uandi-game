# U&I · First Class

A short BabylonJS game that introduces a new volunteer to a U&I class.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # tsc --noEmit + vite build
```

## The model this game teaches

U&I classes are **one-to-one**, not lectures:

- A volunteer teaches **1–3 children**, and is responsible for those same children
  all year (June → March, ~2.5 hours a week).
- Every child is **assessed** before the academic year starts, twice mid-year and
  once at the end, and sits at one **Foundational Literacy** level with its own
  textbook:
  - **Letter Level** — letters and sounds
  - **Word Level** — Explorer / Navigator
  - **Sentence Level** — Explorer / Navigator
- **2–3 leaders** run a class. A leader is also a volunteer: they don't teach a
  batch, they walk around and help wherever it's needed.

Level textbooks and topic blurbs (`src/game/data/fl.ts`) are placeholders.

## The 30-second version

A campaign cut of the same game, for people who will not sit through twenty
minutes. It is offered as a second button on the title screen (**⏱ 30-second
version**) and on the continue menu, and it is the link you share — or print as a
QR code:

```text
https://…/?qr          # the one to print — shortest URL a phone can scan
https://…/?mode=short  # exactly the same, reads better in prose
```

`?qr` and `?short` are bare flags: no value, no tracking params, nothing to
typo when you are generating the code. All three land in the same place and skip
the title screen.

`?mode=short` skips the title entirely (default name, female/akka) and runs two
chapters instead of five:

1. **Meet Your Child** — you start at the class door and the room is already
   full of kids running around. Walk up to anyone and press `E`: **the first
   child you speak to is the one you teach.** They say hello in their own voice,
   the leader puts *their* **materials pouch** in your hands (open it, card by
   card), and they walk to the sitting corner while you look through it. Then you
   walk to the mat, sit down, and teach one trimmed sitting — recap, two concept
   beats, one worksheet question, bye.
2. **Join In** — the ask. A campaign card with **Support the campaign** (the U&I
   fundraiser), **Become a volunteer**, and **See what U&I does**, plus *Play it
   again*, which reloads `?mode=short`.

There is no Answer Dash in this cut: walking to a kid and to your mat is the
game, and a menu would have been the boring way to choose.

The short cut **never reads or writes the save file**, so it can't overwrite a
half-finished walkthrough. The campaign links live in one place:
`src/game/data/campaign.ts`.

## The five chapters

There is no chalk and no blackboard: U&I classes are taught **one-to-one** from a
book, sitting with the child. The room has a level wall showing the reading
ladder instead.

0. **Who are you?** — on the title screen you pick a **name** and **female/male**;
   that name is used when you speak, and it shapes your character.

1. **Showing Up** — the corridor outside Class 3. Meet Diya, a fellow volunteer,
   then the Class Leader, and get briefed on how a centre runs.
2. **Meeting the Kids** — 15 kids running around the room, plus three other
   volunteers you can befriend. Walk up and press `E`.
   Every kid has their **own three responses** (one that reads them right, one
   that's fine, one that costs you). The room **pauses while you talk**. `Tab` opens
   the roster you build.
3. **Kits & Seating + your first 1:1** — leaders hand out kits *per child*, and you
   **choose the child you'll teach** (only children you actually introduced
   yourself to). The room holds **10 volunteers for 15 kids**, and the child walks
   over to the sitting corner — mat, low table, book, two cushions — and sits
   down opposite you. Their FL level is read out, then you teach a real session:
   **recap → new concept → two worksheet questions → wrap**, all with content
   written uniquely for that child (`src/game/data/kid-lessons.ts`).
4. **Answer Dash** — the game beat of a session. A question on screen, four answer
   mats; run to the one you believe and press `E`. Kids run too (weighted by their
   actual FL level) — and **so do four other volunteers**, who are quicker to the
   right mat.
5. **The Debrief** — **everything at U&I starts with a good thing.** About ten
   volunteers stand in a circle and each says *"Hi, I am X. My good thing is Y.
   Class today was Z."* — including you. A small **▼ pointer** marks whoever has
   the floor, and the camera turns to them. Then the report card.

   There is no handover to anyone: once a child is assigned to you they are yours
   for the year, so next Saturday is you and them again.

Each child's session is hand-written to their assessed level and personality —
Aarav gets cricket-based syllable chunking, Gopal gets single letters and a
non-verbal way to say he's finished.

## Progress saving

Progress is stored in `localStorage` (`uandi.first-class.v1`) and saves **as you
play**, not just at chapter boundaries — including **how many kids you've met**,
which kids you've met and how you read them, your assigned child, and your Answer
Dash score.

- On launch with a save present you get a menu: **Continue** (showing `Kids met: N of 15`,
  who you're teaching, score) or **Start over**.
- **Esc** during play opens the same menu, with *Resume* and *Restart from the beginning*.
- Resuming a half-finished "Meeting the Kids" restores the kids you already met —
  they come back green-checked, already attached to you.

## Deploying to Vercel

Fully static — no server, no database, no environment variables required.
Progress is kept in the browser's `localStorage`, so nothing needs a backend.

**Option A — CLI (fastest, no git needed):**

```bash
npm i -g vercel
vercel login
vercel          # preview deployment
vercel --prod   # production
```

**Option B — Git:**

1. Push this folder to GitHub/GitLab/Bitbucket.
2. In Vercel: **Add New → Project → import the repo**.
3. Settings are picked up from `vercel.json` (Vite, `npm run build`, output `dist`).
   Otherwise Vercel's Vite preset gives the same values. Node 18+.

### What's already configured

| File | Purpose |
| --- | --- |
| `vercel.json` | framework + build command + output dir, long-cache headers for `/assets` and `/audio` |
| `vite.config.ts` | splits Babylon into its own chunk so app code stays small and cacheable |
| `.gitignore` | keeps `node_modules`, `dist`, `.vercel` out of the repo |

### Bundle

`npm run build` produces roughly:

| file | size | gzip |
| --- | --- | --- |
| `index-*.js` (game) | ~144 kB | ~50 kB |
| `babylon-*.js` (engine) | ~5.1 MB | ~1.1 MB |
| `index-*.css` | ~15 kB | ~4 kB |
| audio | ~260 kB | — |

The engine dominates. It's split into its own immutable, long-cached chunk, so
repeat visits only re-download the small game chunk. If you need a smaller first
load, the next step would be replacing `@babylonjs/core` barrel imports with deep
per-module imports so Rollup can tree-shake it.

## Controls

| Key | Action |
| --- | --- |
| `WASD` / arrows | move |
| `Shift` | run |
| `E` | interact / advance dialogue |
| `1`–`9` | choose a dialogue option / pick a child |
| `Tab` | open/close the kid roster |
| `M` | mute |
| `Esc` | menu (resume / restart) |
| drag mouse | orbit; during dialogue the camera turns to whoever is speaking |
| mouse drag | orbit the camera |
| wheel | zoom |

Debug: `?stage=arrival|meet|seating|play|debrief|campaign` jumps straight to a chapter
(works in production too, handy for demos; it bypasses the save system and won't
overwrite it). `?mode=short` runs the 30-second cut with no title screen.

## Branding

The U&I logo lives at `public/branding/uandi-logo.png` (plus pre-resized
`uandi-64.png` / `uandi-180.png` for the favicon and apple-touch-icon). It is used
on the title screen, in the pause/continue menus, and as a sign on the classroom
wall — swap that one file to re-brand.

## Notes

- All 3D art (characters, rooms, props, chalk board) is generated procedurally at
  runtime — no model files.
- Audio is CC0 / CC-BY from OpenGameArt; see `CREDITS.md` for attribution.
- U&I facts in-game come from <https://uandi.org.in/volunteer>. This is an
  unofficial fan-made onboarding demo, not an official U&I product.
